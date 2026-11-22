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
import type { MapLabelPaint } from './lib/foliage/semtree-mindmap-labels';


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
  // the 3D tree grows from its root on arrival, a depth at a time (the 2D map ignores it)
  sprout: boolean;
  // the sprout's first frame is drawn and its pull back begins: the glow the page holds over the root may fade
  onGrow: () => void;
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

type Ease = (k: number) => number;
// the sprout's growth at a moment: each file's or leaf's share grown, or null once all have
type Growth = (now: number) => ((ref: string) => number) | null;
const smoothstep: Ease = (k: number): number => k * k * (3 - 2 * k);
// slow out of rest, quick through the middle, a long settle
const easeInOutCubic: Ease = (k: number): number => (k < 0.5) ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2;

// THE SPROUT (`?sprout`, the landing page's dive landing here): the camera opens close on the root's knot, under
// the glow the page holds (TreeMindmap's bloom), as the landing page's dive left it: the root at the screen's
// centre. From the first frame it cranes back, down and round to the whole tree on one ease from rest, so the
// dive's stop and the pull back's start are one turn. The tree waterfalls out of the root as it goes (the view's
// morph, `grow`: each depth out of its parent in its own window, the next depth's window starting part way
// through the one above, down to the leaves), one layout the whole way, so no frame relays it out; the labels
// come in over the last part. Any fold stops it.
const SPROUT = {
  // the opening pose: this share of the whole tree's distance, at this elevation, this far round from the front
  close: 0.16, el: 0.75, turn: 0.15,
  // the pull back and its ease
  pullMs: 2200, ease: easeInOutCubic,
  // the cascade: the first depth starts at growFrom of the pull back (the camera a little back by then), each depth
  // starts when the one above is `stagger` through its window, and the last lands at growShare (so a window's
  // length follows from how many depths there are)
  growFrom: 0.2, stagger: 0.5, growShare: 0.92,
  // the labels fade in over the pull back from this share of it
  labelsFrom: 0.55,
};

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
  let glide: { from: MapOrbit; to: MapOrbit; t0: number; ms: number; ease: Ease } | null = null;
  let standing: boolean = true;
  let ready: boolean = false;
  // the sprout: set up before the first frame, begun on it, done when its pull back lands
  let sproutStart: ((now: number) => void) | null = null;
  let sprouting: { t0: number; growth: Growth } | null = null;

  const base = (): Set<string> => foldBase(all, idx, (): Set<string> => mapDefaultFolds('radial', idx, garden, null, MAP_BUDGET));

  // the frame: drawn on demand, a frame at a time while a glide, a fold, damping or a label's fade runs

  const schedule = (): void => { if (raf === 0) { raf = requestAnimationFrame(frame); } };
  const frame = (): void => {
    raf = 0;
    if (mind === null) { return; }
    const now: number = performance.now();
    if (sprouting !== null) {
      const per: ((ref: string) => number) | null = sprouting.growth(now);
      if (per === null) { sprouting = null; mind.grow(null); } else { mind.grow(1, per); }
    }
    let more: boolean = mind.tick(now);
    if (glide !== null) { more = stepGlide(now) || more; }
    if (controls.update()) { more = true; }
    mind.orient(camera, controls.target);
    renderer.render(scene, camera);
    // (the sprout's labels are neither placed nor painted until they come in)
    const gain: number = labelGain(now);
    const ps: MapLabelPaint[] = gain > 0 ? mind.screenLabels(camera, canvas.clientWidth, canvas.clientHeight) : [];
    labels.paint(gain < 1 ? ps.map((p: MapLabelPaint): MapLabelPaint => ({ ...p, alpha: p.alpha * gain })) : ps, canvas.clientWidth, canvas.clientHeight);
    if (!ready) {
      ready = true;
      opts.onReady();
      if (sproutStart !== null) { const start: (now: number) => void = sproutStart; sproutStart = null; start(now); }
    }
    if (more || mind.animating()) { schedule(); }
  };
  // the sprout's labels: none until its pull back is part way, whole as it lands
  const labelGain = (now: number): number => {
    if (sprouting === null) { return sproutStart === null ? 1 : 0; }
    const from: number = sprouting.t0 + SPROUT.pullMs * SPROUT.labelsFrom;
    return smoothstep(Math.min(1, Math.max(0, (now - from) / (SPROUT.pullMs * (1 - SPROUT.labelsFrom)))));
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
    // (a glide may start ahead: it holds its first pose until then)
    const k: number = Math.min(1, Math.max(0, (now - glide.t0) / glide.ms));
    pose(orbitLerp(glide.from, glide.to, glide.ease(k)));
    if (k >= 1) { glide = null; return false; }
    return true;
  };
  const glideTo = (to: MapOrbit, t0: number, ms: number = MAP_CAMR.ms, ease: Ease = smoothstep): void => {
    glide = { from: orbitNow(), to, t0, ms, ease };
  };
  // `home`: from the front, level, as the map opened
  const goTo = (pick: { tag: string } | { note: string } | null, instant: boolean = false, home: boolean = false): void => {
    if (mind === null) { return; }
    const cur: MapOrbit = home ? { ...orbitNow(), b: FRONT_THETA, el: 0 } : orbitNow();
    const to: MapOrbit = mapPivot(mind, pick, cur, { fov: camera.fov, aspect: Math.max(0.6, camera.aspect) }, home ? { bearing: FRONT_THETA } : {});
    if (instant || reducedMotion) { glide = null; pose(to); } else { glideTo(to, performance.now()); }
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
  // the sprout (SPROUT above): posed and ungrown before the first frame, begun on it
  const sproutFrom = (): void => {
    if (mind === null) { return; }
    // a file's depth, a leaf's its file's and one
    const depthOf = (ref: string): number => idx.get(ref)?.depth ?? (idx.get(parentOf.get(ref) ?? '')?.depth ?? 0) + 1;
    const deepest: number = Math.max(1, ...[...mind.openSet()].map((t: string): number => depthOf(t) + 1));
    // (the whole tree's frame, as fit stands)
    const whole: MapOrbit = orbitNow();
    const root: TagInfo | undefined = [...idx.values()].find((t: TagInfo): boolean => t.parent === null);
    const knot: THREE.Vector3 | null = (root === undefined) ? null : mind.landedPos(root.ref, new THREE.Vector3());
    if (knot === null) { return; }
    pose({ ...whole, tx: knot.x, ty: knot.y, tz: knot.z, b: whole.b - SPROUT.turn, el: SPROUT.el, d: whole.d * SPROUT.close });
    mind.grow(0);
    // a depth's window and when depth d (1..deepest) starts to grow
    const from: number = SPROUT.pullMs * SPROUT.growFrom;
    const growMs: number = (SPROUT.pullMs * SPROUT.growShare - from) / (1 + (deepest - 1) * SPROUT.stagger);
    const startOf = (d: number): number => from + (d - 1) * growMs * SPROUT.stagger;
    // each ref's growth at `now` (null once every depth has landed)
    const growth = (t0: number): Growth => (now: number): ((ref: string) => number) | null => {
      if (now - t0 >= startOf(deepest) + growMs) { return null; }
      return (ref: string): number => smoothstep(Math.min(1, Math.max(0, (now - t0 - startOf(depthOf(ref))) / growMs)));
    };
    sproutStart = (now: number): void => {
      sprouting = { t0: now, growth: growth(now) };
      glideTo(whole, now, SPROUT.pullMs, SPROUT.ease);
      opts.onGrow();
    };
  };
  const sproutOn = (): boolean => sproutStart !== null || sprouting !== null;
  // a fold or a dispose: the sprout stops, the tree landed where it was going (the page's glow let go, had it not been)
  const stopSprout = (): void => {
    if (sproutStart !== null) { sproutStart = null; opts.onGrow(); }
    if (sprouting !== null) { sprouting = null; mind?.grow(null); }
  };
  const toggle = (tag: string): void => {
    if (mind === null) { return; }
    stopSprout();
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
    stopSprout();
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
    glideTo({ ...o, d: o.d * (k === 'in' ? 0.8 : 1.25) }, reducedMotion ? -Infinity : performance.now());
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
    // (a sprout keeps the frame of the tree it grows into)
    if (standing && mind !== null && !sproutOn()) { goTo(null, true); }
    schedule();
  });

  resize();
  build();
  fit(true);
  if (opts.sprout && !reducedMotion) { sproutFrom(); }
  sizer.observe(host);

  return {
    fit: (): void => fit(),
    fold,
    unpick: (): void => { focus = null; picked = null; wear(); },
    dispose: (): void => {
      stopSprout();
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
