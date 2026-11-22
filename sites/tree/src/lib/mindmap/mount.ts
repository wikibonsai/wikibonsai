import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { GardenNode } from './adapter';
import { tagIndex, FRONT_THETA, type DemoTheme, type TagInfo } from './lib/foliage/semtree-demo';
import { buildMindmap, MAP_BUDGET, type MindmapView } from './lib/foliage/semtree-mindmap-view';
import { mapDefaultFolds, mapKeepInView, mapPointerPick, MAP_MAGNET_PX, MAP_SCALE } from './lib/foliage/semtree-mindmap-nav';
import { mapPivot, orbitLerp, orbitOf, orbitPose, type MapOrbit, type V3 } from './lib/foliage/semtree-mindmap-orbit';
import { foldBase, handFoldsOf, mapFoldAction, withHandFolds, withPath, type MapAll, type MapFoldAction } from './lib/foliage/semtree-mindmap-folds';
import { gardenTreeTone } from './lib/foliage/semtree-world';
import { treeViewKey, type TreeViewKey } from './lib/room/tree-view';
import { flatTheme, type FlatPaperId, type FlatTheme } from './lib/foliage/semtree-flatmap-look';
import { MapLabelOverlay, mapLabelTokens, setMapLabelDots } from './lib/foliage/semtree-mindmap-labels-draw';


export interface MindmapHover { ref: string; kind: 'tag' | 'note'; x: number; y: number }

export interface MindmapMountOpts {
  skin: string;
  theme: DemoTheme;
  reducedMotion: boolean;
  // the 2D drawing's paper, the page's theme
  paper: FlatPaperId;
  onHover: (hover: MindmapHover | null) => void;
  // a leaf or a branch clicked (the page opens its card)
  onPick: (ref: string) => void;
  // a map click off any leaf or branch: the pick dropped (the page closes its card)
  onUnpick: () => void;
  // the first frame is drawn (the page fades the map in)
  onReady: () => void;
  // the coverage dots a node's label carries (its encyclopedias' colours)
  labelDots: (ref: string) => readonly string[];
}

export interface MindmapMount {
  fit(): void;
  fold(action: MapFoldAction): void;
  // drop the picked leaf and the focus (the card closed)
  unpick(): void;
  dispose(): void;
}

// the turntable round the pivot: down to a look from straight above, where the tree echoes the 2D map
const MAP_CAMR = { polar: [0.06, Math.PI / 2 + 0.2] as [number, number], ms: 900, fov: 55 };
const CLICK_SLOP_PX: number = 5;
// a second click this soon after the first is a double click's
const DOUBLE_MS: number = 450;

// memory-den's radial map (shape 'radial') in `host`: renderer, turntable, folds, pivot, picks (client only)
export function mountMindmap(host: HTMLElement, garden: GardenNode, opts: MindmapMountOpts): MindmapMount {
  const reducedMotion: boolean = opts.reducedMotion;
  const idx: Map<string, TagInfo> = tagIndex(garden);
  setMapLabelDots(opts.labelDots);
  const parentOf: Map<string, string> = new Map();
  for (const t of idx.values()) { for (const n of t.notes) { parentOf.set(n, t.ref); } }

  // (throws without WebGL: the page says so)
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  const canvas: HTMLCanvasElement = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'the semantic tree in 3D: drag to turn it, click a branch or a leaf to open it, double click a branch to fold or unfold it and a leaf to orbit it; ] expands all, [ collapses all, r resets, f fits');
  host.appendChild(canvas);
  // the labels: painted on a canvas over the WebGL one, always whole and on top
  const labels: MapLabelOverlay = new MapLabelOverlay(canvas);

  const scene: THREE.Scene = new THREE.Scene();
  const hemi: THREE.HemisphereLight = new THREE.HemisphereLight(0xfff6ea, 0x7d7a6c, 1.0);
  const key: THREE.DirectionalLight = new THREE.DirectionalLight(0xfff0dc, 1.6);
  key.position.set(-500, 900, 700);
  const rim: THREE.DirectionalLight = new THREE.DirectionalLight(0xc8dcff, 0.55);
  rim.position.set(600, 300, -800);
  scene.add(hemi, key, rim);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(MAP_CAMR.fov, 1, 1, 200000);
  const controls: OrbitControls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minPolarAngle = MAP_CAMR.polar[0];
  controls.maxPolarAngle = MAP_CAMR.polar[1];
  controls.enableDamping = !reducedMotion;
  controls.dampingFactor = 0.12;

  let mind: MindmapView | null = null;
  let all: MapAll | null = null;
  let hand: string[] = [];
  // memory-den's demo look: the focus (a picked leaf's file, or a named or orbited branch) keeps its path
  // labelled, the picked leaf gilded, the recent picks touched; a fit or Esc clears it
  let focus: string | null = null;
  let picked: string | null = null;
  let touched: string[] = [];
  let hover: string | null = null;
  let raf: number = 0;
  let glide: { from: MapOrbit; to: MapOrbit; t0: number } | null = null;
  let standing: boolean = true;
  let ready: boolean = false;

  const base = (): Set<string> => foldBase(all, idx, (): Set<string> => mapDefaultFolds('radial', idx, garden, null, MAP_BUDGET));

  // the frame: drawn on demand, a frame at a time while a glide, a fold, damping or a label's fade runs

  const schedule = (): void => { if (raf === 0) { raf = requestAnimationFrame(frame); } };
  const frame = (): void => {
    raf = 0;
    if (mind === null) { return; }
    const now: number = performance.now();
    let more: boolean = mind.tick(now);
    if (glide !== null) { more = stepGlide(now) || more; }
    if (controls.update()) { more = true; }
    mind.orient(camera, controls.target);
    renderer.render(scene, camera);
    labels.paint(mind.screenLabels(camera, canvas.clientWidth, canvas.clientHeight), canvas.clientWidth, canvas.clientHeight);
    if (!ready) { ready = true; opts.onReady(); }
    if (more || mind.animating()) { schedule(); }
  };

  // the pivot: ease the turntable to a picked file or leaf, or back to the trunk

  const orbitNow = (): MapOrbit => orbitOf(camera.position.toArray() as V3, controls.target.toArray() as V3);
  const pose = (o: MapOrbit): void => {
    const p: { pos: V3; target: V3 } = orbitPose(o);
    camera.position.set(p.pos[0], p.pos[1], p.pos[2]);
    controls.target.set(p.target[0], p.target[1], p.target[2]);
  };
  const stepGlide = (now: number): boolean => {
    if (glide === null) { return false; }
    const k: number = Math.min(1, (now - glide.t0) / MAP_CAMR.ms);
    pose(orbitLerp(glide.from, glide.to, k * k * (3 - 2 * k)));
    if (k >= 1) { glide = null; return false; }
    return true;
  };
  // `home`: from the front, level, as the map opened
  const goTo = (pick: { tag: string } | { note: string } | null, instant: boolean = false, home: boolean = false): void => {
    if (mind === null) { return; }
    const cur: MapOrbit = home ? { ...orbitNow(), b: FRONT_THETA, el: 0 } : orbitNow();
    const to: MapOrbit = mapPivot(mind, pick, cur, { fov: camera.fov, aspect: Math.max(0.6, camera.aspect) }, home ? { bearing: FRONT_THETA } : {});
    if (instant || reducedMotion) { glide = null; pose(to); } else { glide = { from: orbitNow(), to, t0: performance.now() }; }
    schedule();
  };
  // the whole tree again: the focus and the pick drop, and the card closes
  const fit = (instant: boolean = false, home: boolean = false): void => {
    focus = null;
    picked = null;
    standing = true;
    wear();
    goTo(null, instant, home);
    opts.onUnpick();
  };

  // the map

  const wear = (): void => {
    if (mind === null) { return; }
    const file: boolean = hover !== null && idx.has(hover);
    mind.look({ focus, hoverTag: file ? hover : hover !== null ? parentOf.get(hover) ?? null : null, hoverNote: file ? null : hover, note: picked, bands: true, touched });
    schedule();
  };
  const build = (): void => {
    const tone: number = gardenTreeTone(opts.skin);
    // the 2D map's colours, so a category's branches and leaves are the same hex in both views
    const colors: FlatTheme['colors'] = flatTheme(idx, { theme: opts.theme, tone, paper: opts.paper }).colors;
    labels.setTokens(mapLabelTokens(colors(null, true, false)));
    // every branch named where it fits, as on the 2D map; a leaf named on hover
    mind = buildMindmap(garden, { theme: opts.theme, tone, colors, reducedMotion, open: withHandFolds(base(), hand, idx), shape: 'radial', budget: MAP_BUDGET, labelMode: 'branches', labelLayer: 'overlay' });
    mind.group.scale.setScalar(MAP_SCALE);
    mind.group.updateMatrixWorld(true);
    mind.tick(Infinity);
    scene.add(mind.group);
    // (from the front, as memory-den's tree view stands)
    camera.position.set(Math.cos(FRONT_THETA), 0, Math.sin(FRONT_THETA));
    controls.target.set(0, 0, 0);
  };
  const toggle = (tag: string): void => {
    if (mind === null) { return; }
    mind.toggle(tag, reducedMotion ? -Infinity : performance.now());
    hand = handFoldsOf(base(), mind.openSet(), idx);
    if (reducedMotion) { mind.tick(Infinity); }
    schedule();
  };
  // the camera moved sideways just enough that a knot or a leaf, where its fold lands, stands in view
  const keepInView = (ref: string): void => {
    const p: THREE.Vector3 | null = mind?.landedPos(ref, new THREE.Vector3()) ?? null;
    if (p === null) { return; }
    const q: THREE.Vector3 = p.clone().project(camera);
    if (q.z > 1) { return; }
    const to: [number, number] | null = mapKeepInView(q.x, q.y);
    if (to === null) { return; }
    const d: THREE.Vector3 = p.clone().sub(new THREE.Vector3(to[0], to[1], q.z).unproject(camera));
    camera.position.add(d);
    controls.target.add(d);
    schedule();
  };
  const fold = (action: MapFoldAction): void => {
    if (mind === null) { return; }
    ({ all, folds: hand } = mapFoldAction({ all, folds: hand }, action));
    mind.setOpen(withHandFolds(base(), hand, idx), reducedMotion ? -Infinity : performance.now());
    if (reducedMotion) { mind.tick(Infinity); }
    // a reset is the map as it opened: its default folds, no picks touched, seen from the front
    if (action === 'reset') { touched = []; }
    fit(false, action === 'reset');
  };
  // a leaf picked where it hangs (its path opened if folded), the camera still but for a nudge; `orbit` flies to it
  const selectNote = (ref: string, orbit: boolean): void => {
    if (mind === null) { return; }
    mind.setOpen(withPath(mind.openSet(), idx, parentOf.get(ref) ?? null), reducedMotion ? -Infinity : performance.now());
    if (reducedMotion) { mind.tick(Infinity); }
    hand = handFoldsOf(base(), mind.openSet(), idx);
    focus = parentOf.get(ref) ?? null;
    picked = ref;
    touched = [ref, ...touched.filter((r: string): boolean => r !== ref)].slice(0, 8);
    standing = false;
    wear();
    if (orbit) { goTo({ note: ref }); } else { keepInView(ref); }
  };
  // a branch focused (its path labelled) where it stands; `orbit` turns the camera round it
  const focusOn = (tag: string, orbit: boolean): void => {
    focus = tag;
    picked = null;
    standing = false;
    wear();
    if (orbit) { goTo({ tag }); } else { keepInView(tag); }
  };

  // pointer and keys

  const local = (e: MouseEvent): { x: number; y: number } => {
    const r: DOMRect = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const pickAt = (x: number, y: number): { note: string | null; tag: string | null; name?: true } =>
    (mind === null) ? { note: null, tag: null } : mapPointerPick(mind, camera, controls.target, host.clientWidth, host.clientHeight, x, y, MAP_MAGNET_PX, false);
  let down: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent): void => {
    down = local(e);
    glide = null;
  };
  let lastClick: { at: { note: string | null; tag: string | null }; t: number } = { at: { note: null, tag: null }, t: -Infinity };
  const onUp = (e: PointerEvent): void => {
    const p: { x: number; y: number } = local(e);
    if (down === null || Math.hypot(p.x - down.x, p.y - down.y) > CLICK_SLOP_PX) { down = null; return; }
    down = null;
    // a double click's second click picks nothing: the double click acts on what the first one picked
    const now: number = performance.now();
    if (now - lastClick.t < DOUBLE_MS) { return; }
    // memory-den's click grammar: a click picks in place, a double click orbits
    const at: { note: string | null; tag: string | null; name?: true } = pickAt(p.x, p.y);
    lastClick = { at, t: now };
    if (at.note !== null) { selectNote(at.note, false); opts.onPick(at.note); return; }
    picked = null;
    // a branch's click focuses it and opens its card, as a leaf's does
    if (at.tag !== null) { focusOn(at.tag, false); opts.onPick(at.tag); return; }
    // bare space drops the pick and the focus, and the card closes
    focus = null;
    wear();
    opts.onUnpick();
  };
  const onDouble = (): void => {
    const at: { note: string | null; tag: string | null } = lastClick.at;
    lastClick = { at: { note: null, tag: null }, t: -Infinity };
    if (at.note !== null) { selectNote(at.note, true); return; }
    // a branch's double click folds or unfolds it
    if (at.tag !== null) { toggle(at.tag); }
  };
  const onMove = (e: PointerEvent): void => {
    if (e.buttons !== 0 || mind === null) { return; }
    const p: { x: number; y: number } = local(e);
    const at: { note: string | null; tag: string | null } = pickAt(p.x, p.y);
    const h: string | null = at.note ?? at.tag;
    canvas.style.cursor = (h === null) ? 'grab' : 'pointer';
    if (h !== hover) { hover = h; wear(); }
    opts.onHover(h === null ? null : { ref: h, kind: at.note !== null ? 'note' : 'tag', x: p.x, y: p.y });
  };
  const onLeave = (): void => {
    if (hover !== null) { hover = null; wear(); }
    opts.onHover(null);
  };
  const onKey = (e: KeyboardEvent): void => {
    if (mind === null) { return; }
    if (e.key === 'Escape') { e.preventDefault(); fit(); return; }
    const k: TreeViewKey | null = treeViewKey(e, 'radial');
    if (k === null) { return; }
    e.preventDefault();
    if (k === 'expand' || k === 'collapse' || k === 'reset') { fold(k); return; }
    if (k === 'trunk') { fit(); return; }
    const o: MapOrbit = orbitNow();
    glide = { from: o, to: { ...o, d: o.d * (k === 'in' ? 0.8 : 1.25) }, t0: reducedMotion ? -Infinity : performance.now() };
    schedule();
  };
  const onStart = (): void => { glide = null; standing = false; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('dblclick', onDouble);
  controls.addEventListener('change', schedule);
  controls.addEventListener('start', onStart);

  // size

  const resize = (): void => {
    const w: number = Math.max(1, host.clientWidth), h: number = Math.max(1, host.clientHeight);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const sizer: ResizeObserver = new ResizeObserver((): void => {
    resize();
    if (standing && mind !== null) { goTo(null, true); }
    schedule();
  });

  resize();
  build();
  fit(true);
  sizer.observe(host);

  return {
    fit: (): void => fit(),
    fold,
    unpick: (): void => { focus = null; picked = null; wear(); },
    dispose: (): void => {
      if (raf !== 0) { cancelAnimationFrame(raf); raf = 0; }
      sizer.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('keydown', onKey);
      canvas.removeEventListener('dblclick', onDouble);
      controls.removeEventListener('change', schedule);
      controls.removeEventListener('start', onStart);
      controls.dispose();
      if (mind !== null) { scene.remove(mind.group); mind.dispose(); mind = null; }
      scene.clear();
      renderer.renderLists.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      labels.dispose();
      canvas.remove();
    },
  };
}
