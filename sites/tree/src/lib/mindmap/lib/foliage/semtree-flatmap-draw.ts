// copied from memory-den src/den/lib/foliage/semtree-flatmap-draw.ts
/**
 * THE 2D MAP, DRAWN (feat_flat-2d-drawing): semtree-flatmap.ts's scene on a
 * 2D canvas, mounted into any element at any size; no three.js, no WebGL
 * (the obsmd-den plugin's 2D mode and its no-WebGL fallback mount this).
 *
 *  - markmap's look: band coloured cubic branches tapering from the trunk,
 *    junction circles hollow when open and filled when folded (with "+N"),
 *    names in a clean sans on an underline in their branch's colour; the
 *    trunk a flat taper on a little soil; the notes the species' flat leaf
 *    silhouettes (semtree-flatmap-leaves.ts), outlined close up
 *  - markmap's feel: drag pans, the wheel (or a pinch) zooms at the
 *    pointer, d3-zoom's step; a fit glides; a fold eases (foldTween), at
 *    once under reduced motion
 *  - LABELS, the 3d map's (semtree-mindmap-labels.ts, feat_map-labels):
 *    one kind for a branch and a leaf, placed and culled by the one rule
 *    both maps share, painted by the one painter (-labels-draw.ts); on
 *    hover only, or every branch's where it fits (the labels setting);
 *    fading in and out (at once under reduced motion); "+N" badges always;
 *    a hovered leaf is its label, never lit or swollen
 *  - the focus (the 3d map's cue): its knot swollen and warmed, its path to
 *    the root lit warm; the open note's leaf swollen, gilded and ringed
 *  - CANVAS, not SVG (measured: see the commit and the report): every frame
 *    culls what is off screen (flatVisible) and draws less detail far out
 *    (flatLod: leaves become dots, petioles and labels go), never another
 *    layout
 *
 * Read only: folds, focus and the camera are view state; nothing here
 * writes a note. The host owns what a click means (onClick).
 */
import type { GardenNode } from '../../adapter';
import type { DemoLeaf } from './semtree-demo';
import { mindmapLayout, foldTween, MAP_METRICS, MAP_COMPACT, type MapShape2d, type MindmapLayout, type MapMetrics, type MapTweenItem } from './semtree-mindmap';
import {
  FLAT, flatFrame, flatScene, flatBounds, flatLod, flatVisible, flatPickAt, flatScreenLabels, flatSets, woodRibbon, flatWoodDrawn, leafMid,
  fitCam, flatZoomLimits, zoomAt, panBy, wheelZoom, pinch, clampCam, camBetween, toScreen,
  tintBranch, tintBud, tintLeaf, labelColors, mixHex, cssHex, isOut,
  type FlatScene, type FlatCam, type FlatHit, type FlatColors, type FlatSets, type FlatLook, type FlatZoomLimits, type FlatLod, type FlatWood,
} from './semtree-flatmap';
import { FLAT_LEAVES, flatLeafPx, type FlatLeafShape } from './semtree-flatmap-leaves';
import { mapLabelGoals, mapSelectedFocus, MapLabelFader, MAP_LABEL_MODE_DEFAULT, MAP_LABEL_OUT_ALPHA, type MapLabelMode, type MapLabelPaint, type MapLabelPlaced, type MapLabelGarden } from './semtree-mindmap-labels';
import { paintMapLabels, labelTextWidth, mapLabelTokens, MAP_LABEL_FONT } from './semtree-mindmap-labels-draw';

export interface FlatMapOpts {
  garden: GardenNode;
  /** the files open at first */
  open: Set<string>;
  /** the default folds round a file (null: the root): the host's budget */
  foldsRound: (ref: string | null) => Set<string>;
  /** the base colours for a focus, bands and doctypes (semtree-flatmap-look.ts) */
  colors: (focus: string | null, bands: boolean, doctype: boolean) => FlatColors;
  leafKind: DemoLeaf;
  metrics?: MapMetrics;
  reducedMotion?: boolean;
  /** the pointer's pick changed (x, y px in the element) */
  onHover?: (hit: FlatHit, x: number, y: number) => void;
  /** a click (not a drag) on the drawing */
  onClick?: (hit: FlatHit, x: number, y: number) => void;
  /** a hand moved the camera (a drag, the wheel, a pinch) */
  onView?: () => void;
  /** the labels setting at first (feat_map-labels): on hover only, or every branch's where it fits */
  labelMode?: MapLabelMode;
  /** the page's own overlays on the drawing, px of its element (a status line): no label goes under one */
  keepOut?: () => ReadonlyArray<{ x0: number; y0: number; x1: number; y1: number }>;
  /** the drawing's shape (feat_wide-trees): the arch (the default), or the rows */
  layout?: MapShape2d;
}
/** what the drawing wears: the page's look */
export interface FlatMapLook extends FlatLook { bands: boolean; doctype?: boolean }
export interface FlatMapStats { tags: number; notes: number; drawMs: number; drawMsMean: number; drawMsMax: number; drawn: { wood: number; leaves: number; labels: number }; lod: FlatLod; scale: number }
export interface FlatMap {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  layout(): MindmapLayout;
  openSet(): Set<string>;
  toggle(ref: string): void;
  focus(ref: string | null): void;
  reveal(note: string): void;
  setOpen(open: Set<string>, instant?: boolean): void;
  look(l: FlatMapLook): void;
  /** frame a file's subtree (null: the whole map) */
  fit(ref?: string | null, instant?: boolean): void;
  /** zoom about the middle by a factor (the `=` and `-` keys) */
  zoomBy(f: number): void;
  cam(): FlatCam;
  setCam(c: FlatCam): void;
  /** a shown note's blade middle on screen (px in the element), or null */
  notePoint(ref: string): [number, number] | null;
  pickAt(x: number, y: number): FlatHit;
  /** the labels setting (feat_map-labels) */
  labelMode(m: MapLabelMode): void;
  /** the labels as last placed, shown or culled, and as last painted */
  labelBoxes(): MapLabelPlaced[];
  labels(): MapLabelPaint[];
  animating(): boolean;
  resize(): void;
  redraw(): void;
  stats(): FlatMapStats;
  dispose(): void;
}

/** the label's sans (markmap's own stack) */
export const FLAT_FONT: string = MAP_LABEL_FONT;

export function mountFlatMap(host: HTMLElement, opts: FlatMapOpts): FlatMap {
  const mt: MapMetrics = opts.metrics ?? MAP_METRICS;
  const garden: GardenNode = opts.garden;
  const reduced: boolean = opts.reducedMotion === true;
  // the garden's shape: each file's parent and children, each note's file, each file's notes in all
  const parent: Map<string, string | null> = new Map(), kids: Map<string, string[]> = new Map(), noteTag: Map<string, string> = new Map(), total: Map<string, number> = new Map();
  const walk = (n: GardenNode, p: string | null): number => {
    parent.set(n.ref, p);
    kids.set(n.ref, []);
    if (p !== null) { (kids.get(p) as string[]).push(n.ref); }
    let t: number = 0;
    for (const c of n.children) {
      if (c.children.length === 0) { noteTag.set(c.ref, n.ref); t++; } else { t += walk(c, n.ref); }
    }
    total.set(n.ref, t);
    return t;
  };
  walk(garden, null);

  const el: HTMLDivElement = document.createElement('div');
  el.className = 'flatmap';
  el.style.cssText = 'position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none;cursor:grab;';
  const canvas: HTMLCanvasElement = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  el.appendChild(canvas);
  host.appendChild(el);
  const ctx: CanvasRenderingContext2D = canvas.getContext('2d') as CanvasRenderingContext2D;
  if (ctx === null) { throw new Error('flatmap: the canvas has no 2d context'); }

  let open: Set<string> = new Set(opts.open);
  /** the compact footprint: labels show on hover beside the knot, so the layout holds no label box */
  // (and grows toward the pane's own aspect, feat_wide-trees: a fan too wide for it grows a spine)
  const paneAspect = (): number => { const r = host.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r.width / r.height : MAP_COMPACT.aspect; };
  let layAspect: number = paneAspect();
  // (its shape: the arch by default, feat_wide-trees; the rows to compare)
  const form: MapShape2d = opts.layout ?? 'arch';
  const LAYOUT = (): { labels: 'none'; aspect: number; layout: MapShape2d } => ({ labels: 'none', aspect: layAspect, layout: form });
  let lay: MindmapLayout = mindmapLayout(garden, open, mt, LAYOUT());
  let scene: FlatScene = flatScene(flatFrame(lay), mt);
  let tw: { from: MindmapLayout; plan: MapTweenItem[]; t0: number } | null = null;
  let lk: FlatMapLook = { focus: null, hoverTag: null, hoverNote: null, note: null, bands: true };
  let colors: FlatColors = opts.colors(null, true, false);
  let sets: FlatSets = flatSets(parent, kids, lk);
  let W: number = 0, H: number = 0, dpr: number = 1;
  let cam: FlatCam = { s: 10, tx: 0, ty: 0 };
  let lim: FlatZoomLimits = { min: 0.5, max: FLAT.zoom.maxPx };
  let glide: { a: FlatCam; b: FlatCam; t0: number } | null = null;
  /** what the camera last framed (a resize frames it again, until a hand moves it) */
  let standing: { ref: string | null } | null = { ref: null };
  let raf: number = 0;
  const times: number[] = [];
  let last: FlatMapStats['drawn'] = { wood: 0, leaves: 0, labels: 0 };
  const shape: FlatLeafShape = FLAT_LEAVES[opts.leafKind] ?? FLAT_LEAVES.ovate;
  const shapePx: number = flatLeafPx(FLAT_LEAVES[opts.leafKind] !== undefined ? opts.leafKind : 'ovate');
  const leafPath: Path2D = new Path2D(shape.d);
  const accentPath: Path2D | null = shape.accent !== undefined ? new Path2D(shape.accent) : null;
  const veinPath: Path2D = new Path2D('M0 0.04 L0 0.86');
  /** THE LABELS (feat_map-labels): the setting, every label's fade by key, the fade's clock, the labels as last placed and painted */
  let labelMode: MapLabelMode = opts.labelMode ?? MAP_LABEL_MODE_DEFAULT;
  const fader: MapLabelFader = new MapLabelFader(reduced);
  let fadeAt: number | null = null;
  let placedNow: MapLabelPlaced[] = [], paintedNow: MapLabelPaint[] = [];
  const labelGarden: MapLabelGarden = { noteTag: (n: string) => noteTag.get(n), parentOf: (f: string) => parent.get(f) };
  const labelAlpha = (k: string): number => fader.alpha(k);

  const sizeNow = (): boolean => {
    const r: DOMRect = el.getBoundingClientRect();
    const w: number = Math.round(r.width), h: number = Math.round(r.height);
    const d: number = Math.min(2, (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1);
    if (w === W && h === H && d === dpr) { return false; }
    W = w; H = h; dpr = d;
    canvas.width = Math.max(1, Math.round(w * d)); canvas.height = Math.max(1, Math.round(h * d));
    return true;
  };
  const limitsNow = (): void => {
    if (W <= 0 || H <= 0) { return; }
    lim = flatZoomLimits(fitCam(flatBounds(lay), W, H).s);
  };

  /* --- drawing ---------------------------------------------------------------------- */

  const css = cssHex;
  const branchOf: Map<string | null, string> = new Map();
  const branchCss = (owner: string | null): string => {
    let c: string | undefined = branchOf.get(owner);
    if (c === undefined) { c = css(tintBranch(colors, sets, lk, owner)); branchOf.set(owner, c); }
    return c;
  };
  /** a piece of wood: a ribbon when it is wide enough to taper, else a stroke */
  const drawWood = (w0: FlatWood): void => {
    const s: number = cam.s;
    // (never thinner on screen than its floor: the structure reads fitted whole)
    const w: FlatWood = flatWoodDrawn(w0, s);
    if (Math.max(w.w0, w.w1) * s < 1.1) {
      const [x0, y0] = toScreen(cam, w.p[0], w.p[1]), [c1x, c1y] = toScreen(cam, w.p[2], w.p[3]), [c2x, c2y] = toScreen(cam, w.p[4], w.p[5]), [x1, y1] = toScreen(cam, w.p[6], w.p[7]);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x1, y1);
      ctx.lineWidth = Math.max(0.8, (w.w0 + w.w1) * s);
      ctx.strokeStyle = branchCss(w.owner);
      ctx.stroke();
      return;
    }
    const n: number = w.kind === 'stalk' ? 1 : w.kind === 'petiole' ? 4 : w.kind === 'trunk' ? 16 : Math.min(14, Math.max(4, Math.round(Math.abs(w.p[7] - w.p[1]) * s / 10)));
    const pts: Array<[number, number]> = woodRibbon(w, n);
    ctx.beginPath();
    pts.forEach(([x, y], i) => { const sx: number = x * s + cam.tx, sy: number = cam.ty - y * s; if (i === 0) { ctx.moveTo(sx, sy); } else { ctx.lineTo(sx, sy); } });
    ctx.closePath();
    ctx.fillStyle = branchCss(w.owner);
    ctx.fill();
    // (a round end where it meets the next piece: no notch at a bend)
    if (w.kind !== 'petiole') {
      const [ex, ey] = toScreen(cam, w.p[6], w.p[7]);
      ctx.beginPath(); ctx.arc(ex, ey, w.w1 * s, 0, Math.PI * 2); ctx.fill();
    }
  };
  /** the warm glow under the focus's path: its links and stalks, a soft wide stroke */
  const drawHalo = (w0: FlatWood): void => {
    const w: FlatWood = flatWoodDrawn(w0, cam.s);
    const [x0, y0] = toScreen(cam, w.p[0], w.p[1]), [c1x, c1y] = toScreen(cam, w.p[2], w.p[3]), [c2x, c2y] = toScreen(cam, w.p[4], w.p[5]), [x1, y1] = toScreen(cam, w.p[6], w.p[7]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x1, y1);
    ctx.lineWidth = (w.w0 + w.w1) * cam.s + 7;
    ctx.stroke();
  };
  const fontAt = (px: number, bold: boolean): string => `${bold ? 650 : 500} ${px.toFixed(2)}px ${FLAT_FONT}`;

  /** each drawn leaf's index in the scene */
  let leafIx: Map<string, number> = new Map();
  let leafIxFirst: string | undefined;
  const draw = (): void => {
    raf = 0;
    if (W <= 0 || H <= 0) { return; }
    const t0: number = performance.now();
    const now: number = t0;
    // (the fold's tween and the camera's glide, a frame on)
    if (tw !== null) {
      const k: number = Math.min(1, (now - tw.t0) / FLAT.tween);
      scene = flatScene(flatFrame(lay, k >= 1 ? null : tw.from, k, tw.plan), mt);
      if (k >= 1) { tw = null; }
    }
    if (glide !== null) {
      const k: number = Math.min(1, (now - glide.t0) / FLAT.tween);
      cam = camBetween(glide.a, glide.b, k, W, H);
      if (k >= 1) { glide = null; }
    }
    const s: number = cam.s;
    const lod: FlatLod = flatLod(s, mt);
    if (leafIx.size !== scene.leaves.length || scene.leaves[0]?.ref !== leafIxFirst) { leafIx = new Map(scene.leaves.map((l, i: number): [string, number] => [l.ref, i])); leafIxFirst = scene.leaves[0]?.ref; }
    const vis = flatVisible(scene, cam, W, H, 24);
    branchOf.clear();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // (tree site only) the page's own background shows through: the paper is its colour, never painted
    ctx.clearRect(0, 0, W, H);
    // the soil at the trunk's foot
    {
      const [sx, sy] = toScreen(cam, 0, -FLAT.trunk.h);
      ctx.fillStyle = css(colors.soil);
      ctx.beginPath(); ctx.ellipse(sx, sy + 0.06 * s, 2.4 * s, 0.34 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    // the focus's path, lit under its wood
    // (the focus's ancestry selected through any hover, mapSelectedFocus)
    const sel: string | null = mapSelectedFocus(lk);
    if (sel !== null && sets.focusPath.size > 0) {
      ctx.strokeStyle = css(colors.warm);
      ctx.globalAlpha = colors.dark ? 0.32 : 0.26;
      ctx.lineCap = 'round';
      for (const i of vis.wood) { const w: FlatWood = scene.wood[i]; if ((w.kind === 'link' || w.kind === 'stalk') && w.owner !== null && sets.focusPath.has(w.owner) && w.owner !== sel) { drawHalo(w); } }
      ctx.globalAlpha = 1;
    }
    // (feat_map-labels) the hovered path, lit a little under its wood: a lighter focus path
    if (lk.hoverTag !== null && sets.hoverPath.size > 0) {
      ctx.strokeStyle = css(colors.warm);
      ctx.globalAlpha = colors.dark ? 0.14 : 0.11;
      ctx.lineCap = 'round';
      for (const i of vis.wood) { const w: FlatWood = scene.wood[i]; if ((w.kind === 'link' || w.kind === 'stalk') && w.owner !== null && sets.hoverPath.has(w.owner)) { drawHalo(w); } }
      ctx.globalAlpha = 1;
    }
    // the wood: trunk, stalks, links, petioles
    ctx.lineCap = 'round';
    let woodN: number = 0;
    for (const i of vis.wood) {
      const w: FlatWood = scene.wood[i];
      if (w.kind === 'petiole' && !lod.petioles) { continue; }
      drawWood(w);
      woodN++;
    }
    // the trunk's foot flares a little into the soil
    {
      const tr: FlatWood | undefined = scene.wood[0]?.kind === 'trunk' ? scene.wood[0] : undefined;
      if (tr !== undefined) {
        const h: number = FLAT.trunk.h, r: number = FLAT.trunk.foot;
        const P = (x: number, y: number): [number, number] => toScreen(cam, x, y);
        ctx.fillStyle = branchCss(null);
        ctx.beginPath();
        ctx.moveTo(...P(-r * 2.4, -h)); ctx.quadraticCurveTo(...P(-r, -h + 0.05), ...P(-r * 0.95, -h + 0.7));
        ctx.lineTo(...P(r * 0.95, -h + 0.7)); ctx.quadraticCurveTo(...P(r, -h + 0.05), ...P(r * 2.4, -h));
        ctx.closePath(); ctx.fill();
      }
    }
    // the leaves
    let leafN: number = 0;
    const outline: boolean = lod.outline;
    for (const i of vis.leaves) {
      const l = scene.leaves[i];
      if (l.s < 0.02) { continue; }
      const c: number = tintLeaf(colors, sets, lk, l.ref, l.tag);
      leafN++;
      if (lod.leaves === 'dot' || s * l.len / mt.leaf < shapePx) {
        const [mx, my] = leafMid(l);
        const [sx, sy] = toScreen(cam, mx, my);
        const r: number = Math.max(0.9, 0.3 * l.len * s);
        ctx.fillStyle = css(c);
        if (r < 1.6) { ctx.fillRect(sx - r, sy - r, 2 * r, 2 * r); } else { ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill(); }
        if (l.ref === lk.note) { ctx.strokeStyle = css(colors.warm); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, r + 3, 0, Math.PI * 2); ctx.stroke(); }
        continue;
      }
      // (the open note's leaf swollen; a hovered one as it stands: its label names it)
      const swell: number = l.ref === lk.note ? 1.28 : 1;
      const L: number = l.len * s * swell;
      const co: number = Math.cos(l.tilt), si: number = Math.sin(l.tilt);
      const ex: number = cam.tx + l.x * s, ey: number = cam.ty - l.y * s;
      if (l.ref === lk.note) {
        const [mx, my] = leafMid(l);
        const [sx, sy] = toScreen(cam, mx, my);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = css(colors.pick); ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.arc(sx, sy, L * 0.62, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.setTransform(dpr * L * co, -dpr * L * si, -dpr * L * si, -dpr * L * co, dpr * ex, dpr * ey);
      ctx.fillStyle = css(c);
      ctx.fill(leafPath);
      if (accentPath !== null && shape.accentMix !== undefined) { ctx.fillStyle = css(mixHex(c, shape.accentMix.to, shape.accentMix.t)); ctx.fill(accentPath); }
      if (outline) {
        ctx.lineWidth = (l.ref === lk.note ? 2 : 0.8) / L;
        ctx.strokeStyle = css(l.ref === lk.note ? colors.warm : mixHex(c, colors.dark ? colors.bg : colors.ink, colors.dark ? 0.45 : 0.38));
        ctx.stroke(leafPath);
        if (lod.veins && shape.vein === true) { ctx.lineWidth = 0.7 / L; ctx.stroke(veinPath); }
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    // the junctions: hollow open, filled folded; the focus's (the keyboard
    // walk's cue, the 3d map's: no label, a glow) swollen and warmed
    for (const i of vis.knots) {
      const k = scene.knots[i];
      if (k.s < 0.02 || k.r <= 0) { continue; }
      const [sx, sy] = toScreen(cam, k.x, k.y);
      const focus: boolean = k.ref === sel;
      const r: number = Math.max(2.2, k.r * s) * (focus ? FLAT.focusKnot : 1);
      const col: string = branchCss(k.ref);
      if (focus) {
        ctx.fillStyle = css(colors.warm); ctx.globalAlpha = 0.3;
        ctx.beginPath(); ctx.arc(sx, sy, r + 4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fillStyle = focus ? css(mixHex(k.open ? colors.bg : tintBud(colors, sets, k.ref), colors.warm, 0.65)) : k.open ? css(colors.bg) : css(tintBud(colors, sets, k.ref));
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, Math.min(3, r * 0.4));
      ctx.strokeStyle = col;
      ctx.stroke();
    }
    // THE LABELS, one kind for a branch and a leaf, the 3d map's
    // (feat_map-labels): placed and culled by the rule both maps share
    // (flatScreenLabels: beside the anchor, away from the trunk, on screen,
    // the hovered over the focus over its path over the rest), each fading
    // to its goal, painted by the one painter (the den's dark chip, the
    // name in a sans over a short underline in its branch's colour)
    let labelN: number = 0;
    {
      placedNow = flatScreenLabels(scene, cam, W, H, lk, labelMode, labelGarden, labelTextWidth, { zones: opts.keepOut?.() ?? [] });
      const was: boolean = fader.moving();
      if (fader.setGoals(mapLabelGoals(placedNow), placedNow) && !was) { fadeAt = null; }
      const dt: number = fadeAt === null ? 16 : now - fadeAt;
      fadeAt = now;
      fader.step(dt);
      const at: Map<string, MapLabelPlaced> = new Map(placedNow.filter((p: MapLabelPlaced) => p.shown).map((p: MapLabelPlaced) => [p.key, p]));
      const paints: MapLabelPaint[] = [];
      for (const [k, a] of fader.vis) {
        if (a < 0.01) { continue; }
        const p: MapLabelPlaced | undefined = at.get(k) ?? fader.last.get(k);
        if (p === undefined) { continue; }
        const file: string = p.kind === 'file' ? p.ref : noteTag.get(p.ref) ?? '';
        const lc = labelColors(colors, sets, lk, p.kind, p.ref, file);
        // (tree site only) a label off the focus fades whole
        paints.push({ ...p, alpha: a * (isOut(sets, file) ? MAP_LABEL_OUT_ALPHA : 1), ink: lc.ink, line: lc.line, lead: lc.lead });
      }
      // (the better ranked painted last, on top)
      paints.sort((x: MapLabelPaint, y: MapLabelPaint) => y.prio - x.prio || y.rank - x.rank);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintMapLabels(ctx, paints, mapLabelTokens(colors));
      labelN += paints.length;
      paintedNow = paints;
    }
    // the folded files' counts, beside their circles
    if (lod.badges) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (const i of vis.labels) {
        const l = scene.labels[i];
        if (l.badge === null || l.s < 0.2) { continue; }
        const px: number = Math.max(7, Math.min(13, l.badge.h * s * 0.62));
        const [bx, by] = toScreen(cam, l.badge.x, l.badge.y);
        ctx.font = fontAt(px, true);
        ctx.fillStyle = branchCss(l.ref);
        ctx.fillText(l.badge.text, Math.max(bx, toScreen(cam, l.x, 0)[0] + Math.max(2.2, mt.knot * FLAT.knot.bud * s) + 3), by);
      }
    }
    last = { wood: woodN, leaves: leafN, labels: labelN };
    times.push(performance.now() - t0);
    if (times.length > 120) { times.shift(); }
    if (tw !== null || glide !== null || fader.moving()) { raf = requestAnimationFrame(draw); }
  };
  const redraw = (): void => { if (raf === 0) { raf = requestAnimationFrame(draw); } };
  const drawNow = (): void => { if (raf !== 0) { cancelAnimationFrame(raf); raf = 0; } draw(); };

  /* --- folds ------------------------------------------------------------------------- */

  const setOpen = (next: Set<string>, instant: boolean = false): void => {
    const from: MindmapLayout = lay;
    open = new Set(next);
    lay = mindmapLayout(garden, open, mt, LAYOUT());
    limitsNow();
    if (reduced || instant) { tw = null; scene = flatScene(flatFrame(lay), mt); redraw(); return; }
    tw = { from, plan: foldTween(from, lay), t0: performance.now() };
    redraw();
  };

  /* --- the camera -------------------------------------------------------------------- */

  const setCamNow = (c: FlatCam): void => { glide = null; cam = clampCam(c, flatBounds(lay), W, H); };
  const fit = (ref: string | null = null, instant: boolean = false): void => {
    sizeNow();
    if (W <= 0 || H <= 0) { standing = { ref }; return; }
    limitsNow();
    const own: string | null = ref !== null && lay.tag.has(ref) ? ref : null;
    const b = flatBounds(lay, own);
    // (a file's subtree in its place: its parent's junction and name in the frame too, never closer than FLAT.focusPx)
    const up = own !== null ? lay.tag.get(lay.tag.get(own)?.parent ?? '') : undefined;
    if (up !== undefined) { b.x0 = Math.min(b.x0, up.x - up.labelW / 2); b.x1 = Math.max(b.x1, up.x + up.labelW / 2); b.y0 = Math.min(b.y0, up.y - mt.knot); }
    const to: FlatCam = fitCam(b, W, H, FLAT.fitPad, own === null ? FLAT.zoom.maxPx : FLAT.focusPx);
    standing = { ref };
    if (instant || reduced) { glide = null; cam = to; redraw(); return; }
    glide = { a: { ...cam }, b: to, t0: performance.now() };
    redraw();
  };
  const handMoved = (): void => { standing = null; glide = null; opts.onView?.(); };

  /* --- the pointer -------------------------------------------------------------------- */

  const pointers: Map<number, [number, number]> = new Map();
  let drag: { x: number; y: number; cam: FlatCam; moved: boolean } | null = null;
  let pinchFrom: { a: [number, number]; b: [number, number]; cam: FlatCam } | null = null;
  let hot: string = '';
  const local = (e: PointerEvent | WheelEvent | MouseEvent): [number, number] => {
    const r: DOMRect = el.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const hover = (x: number, y: number): void => {
    const hit: FlatHit = flatPickAt(scene, cam, x, y, placedNow, labelAlpha);
    const key: string = `${hit.note ?? ''}|${hit.tag ?? ''}`;
    el.style.cursor = hit.note !== null || hit.tag !== null ? 'pointer' : 'grab';
    if (key === hot) { return; }
    hot = key;
    opts.onHover?.(hit, x, y);
  };
  const onDown = (e: PointerEvent): void => {
    el.setPointerCapture?.(e.pointerId);
    const p: [number, number] = local(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 1) { drag = { x: p[0], y: p[1], cam: { ...cam }, moved: false }; }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchFrom = { a, b, cam: { ...cam } };
      drag = null;
    }
  };
  const onMove = (e: PointerEvent): void => {
    const p: [number, number] = local(e);
    if (pointers.has(e.pointerId)) { pointers.set(e.pointerId, p); }
    if (pinchFrom !== null && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      cam = clampCam(pinch(pinchFrom.cam, pinchFrom.a, pinchFrom.b, a, b, lim), flatBounds(lay), W, H);
      redraw(); handMoved();
      return;
    }
    if (drag !== null && (e.buttons & 1) === 1) {
      const dx: number = p[0] - drag.x, dy: number = p[1] - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) { return; }
      drag.moved = true;
      el.style.cursor = 'grabbing';
      cam = clampCam(panBy(drag.cam, dx, dy), flatBounds(lay), W, H);
      redraw(); handMoved();
      return;
    }
    if (e.buttons === 0) { hover(p[0], p[1]); }
  };
  const onUp = (e: PointerEvent): void => {
    const p: [number, number] = local(e);
    const wasDrag: boolean = drag?.moved === true || pinchFrom !== null;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) { pinchFrom = null; }
    if (pointers.size === 0) {
      const d = drag;
      drag = null;
      el.style.cursor = 'grab';
      if (d !== null && !wasDrag) { opts.onClick?.(flatPickAt(scene, cam, p[0], p[1], placedNow, labelAlpha), p[0], p[1]); }
      hover(p[0], p[1]);
    }
  };
  const onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const [x, y] = local(e);
    // (a trackpad's pinch comes as a wheel with ctrl: d3-zoom's ten times)
    const f: number = wheelZoom(e.deltaY * (e.ctrlKey ? 10 : 1), e.deltaMode);
    cam = clampCam(zoomAt(cam, x, y, f, lim), flatBounds(lay), W, H);
    redraw(); handMoved();
    // (what is under the pointer now: the zoom moved the map under it)
    hover(x, y);
  };
  const onLeave = (): void => { if (hot !== '|') { hot = '|'; opts.onHover?.({ note: null, tag: null }, -1, -1); } };
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('pointerleave', onLeave);
  el.addEventListener('wheel', onWheel, { passive: false });
  const ro: ResizeObserver | null = typeof ResizeObserver === 'function' ? new ResizeObserver((): void => { resize(); }) : null;
  ro?.observe(el);

  const resize = (): void => {
    const was: [number, number] = [W, H];
    if (!sizeNow()) { return; }
    // (a pane of another shape: the tree laid out for it, at once)
    if (W > 0 && H > 0 && Math.abs(Math.log(W / H / layAspect)) > Math.log(1.15)) {
      layAspect = W / H;
      lay = mindmapLayout(garden, open, mt, LAYOUT());
      tw = null; scene = flatScene(flatFrame(lay), mt);
    }
    limitsNow();
    if (standing !== null) { fit(standing.ref, true); return; }
    // (the middle stays where it was)
    if (was[0] > 0 && was[1] > 0) { cam = panBy(cam, (W - was[0]) / 2, (H - was[1]) / 2); }
    drawNow();
  };

  sizeNow();
  limitsNow();
  if (W > 0 && H > 0) { cam = fitCam(flatBounds(lay), W, H); }
  drawNow();

  return {
    el, canvas,
    layout: () => lay,
    openSet: () => new Set(open),
    toggle: (ref: string): void => {
      if (!lay.tag.has(ref)) { throw new Error(`flatmap: no shown file '${ref}' to fold`); }
      const next: Set<string> = new Set(open);
      if (next.has(ref)) { next.delete(ref); } else { next.add(ref); }
      setOpen(next);
    },
    focus: (ref: string | null): void => {
      if (ref !== null && !parent.has(ref)) { throw new Error(`flatmap: no file '${ref}' to focus`); }
      setOpen(opts.foldsRound(ref));
    },
    reveal: (note: string): void => {
      if (lay.note.has(note)) { return; }
      const t: string | undefined = noteTag.get(note);
      if (t === undefined) { throw new Error(`flatmap: no note '${note}' to reveal`); }
      const next: Set<string> = new Set(open);
      for (let c: string | null = t; c !== null; c = parent.get(c) ?? null) { next.add(c); }
      setOpen(next);
    },
    setOpen,
    look: (l: FlatMapLook): void => {
      const baseChanged: boolean = l.focus !== lk.focus || l.bands !== lk.bands || (l.doctype ?? false) !== (lk.doctype ?? false);
      lk = { ...l, touched: [...(l.touched ?? [])] };
      if (baseChanged) { colors = opts.colors(lk.focus, lk.bands, lk.doctype ?? false); }
      sets = flatSets(parent, kids, lk);
      redraw();
    },
    fit,
    zoomBy: (f: number): void => {
      const to: FlatCam = clampCam(zoomAt(cam, W / 2, H / 2, f, lim), flatBounds(lay), W, H);
      standing = null;
      if (reduced) { cam = to; redraw(); return; }
      glide = { a: { ...cam }, b: to, t0: performance.now() };
      redraw();
    },
    cam: () => ({ ...cam }),
    setCam: (c: FlatCam): void => { standing = null; setCamNow(c); redraw(); },
    notePoint: (ref: string): [number, number] | null => {
      const n = lay.note.get(ref);
      if (n === undefined) { return null; }
      return toScreen(cam, n.x, n.y + mt.leaf * 0.5);
    },
    pickAt: (x: number, y: number): FlatHit => flatPickAt(scene, cam, x, y, placedNow, labelAlpha),
    labelMode: (m: MapLabelMode): void => { if (m !== labelMode) { labelMode = m; redraw(); } },
    labelBoxes: () => placedNow,
    labels: () => paintedNow,
    animating: () => tw !== null || glide !== null || fader.moving(),
    resize,
    redraw: drawNow,
    stats: (): FlatMapStats => {
      const sum: number = times.reduce((a: number, b: number) => a + b, 0);
      return {
        tags: lay.tags.length, notes: lay.notes.length, drawMs: times[times.length - 1] ?? 0, drawMsMean: times.length > 0 ? sum / times.length : 0,
        drawMsMax: times.length > 0 ? Math.max(...times) : 0, drawn: last, lod: flatLod(cam.s, mt), scale: cam.s,
      };
    },
    dispose: (): void => {
      if (raf !== 0) { cancelAnimationFrame(raf); raf = 0; }
      ro?.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('wheel', onWheel);
      el.remove();
    },
  };
}
