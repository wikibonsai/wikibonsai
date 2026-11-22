// copied from memory-den src/den/lib/foliage/semtree-flatmap.ts
/**
 * THE FLAT MAP, AS A 2D DRAWING (feat_flat-2d-drawing): the semtree's 2d map
 * as a real flat drawing in markmap's visual language, not a flat-on view of
 * a 3D model. This module is the pure part: a scene description from the
 * map's layout (semtree-mindmap.ts, reused unchanged, so 2d and 3d keep
 * every note's place and a balanced garden still draws mirror symmetric),
 * the fold tween's frames, the pan and zoom maths, the level of detail, the
 * cull, the pick and the tints. No three.js, no WebGL, no DOM:
 * semtree-flatmap-draw.ts draws it on a canvas, semtree-flatmap-leaves.ts
 * holds the leaf silhouettes, semtree-flatmap-look.ts the theme's colours.
 *
 * THE LOOK (the user's: "very reminiscent of markmap"): smooth cubic links,
 * each top level branch in its own clear colour (the category bands, made
 * bold), tapered toward the trunk; a small circle at each file's junction,
 * hollow when open and filled when folded (with its "+N"); its label in a
 * clean sans on an underline in its branch's colour; a lot of room. On the
 * demo's own dark for now (markmap's dark mode: bright branches, a light
 * ink; the paper's tokens live in semtree-flatmap-look.ts, a light one
 * with them). Ours on top: the trunk a flat tapered shape at the foot,
 * notes as flat species leaf silhouettes, the cosy palette.
 *
 * Units are the layout's (a leaf is 1 long), y up; a camera maps them to
 * screen pixels (y down). Read only: folds, focus and the camera are view
 * state, nothing here writes a note.
 */
import {
  foldTween, foldCount, mapLabelWidth, MAP_METRICS,
  type MindmapLayout, type MapMetrics, type MapTag, type MapNote, type MapTweenItem,
} from './semtree-mindmap';
import {
  mapLabelShown, mapLabelWants, mapLabelPlace, mapLabelPx, mapLabelSide, mapLabelHit, mixHex, mapPickedLeaf, mapSelectedFocus, chipOver, cssColor, liftHex, farOf, mapHoverPathWarm, MAP_FOCUS_PATH_WARM,
  type MapLabelLook, type MapRect, type MapLabelMode, type MapLabelGarden, type MapLabelBox, type MapLabelPlaced,
} from './semtree-mindmap-labels';

/** the drawing's measures (layout units unless named px) */
export const FLAT = {
  /** the trunk: its height under the root's knot, its half width at the foot and at the root */
  trunk: { h: 3, foot: 0.34, top: 0.2 },
  /** a branch's half width out of a file at depth d: r0 * fall^d, never under rMin */
  wood: { r0: 0.17, fall: 0.72, rMin: 0.04 },
  /** a petiole's half width, off its file's stalk to a leaf */
  petiole: 0.025,
  /** the junction circle's radius, open and folded, over the layout's knot */
  knot: { open: 0.62, bud: 0.78 },
  /** a label's text size over labelH (a shown label's, beside its knot,
      held between previewPx and labelMaxPx) */
  text: 0.95,
  /** a fold's tween, ms (markmap's is 500) */
  tween: 500,
  /** LEVEL OF DETAIL, in px per leaf length (the camera's scale): leaves draw
      as silhouettes at or over `leafShape` (else dots), petioles and the
      leaves' outline at `petiole`, veins at `vein`; a label shows while its
      text is at least `labelPx` tall, a badge from `badge` */
  lod: { leafShape: 7, petiole: 10, vein: 30, labelPx: 5.5, badge: 7, woodPx: [1, 3.6] as [number, number] },
  /** ZOOM BOUNDS: out to `minOfFit` of the fit's scale (never under `minPx`),
      in to `maxPx` px per leaf length; markmap's wheel step */
  zoom: { minOfFit: 0.4, minPx: 0.5, maxPx: 260, wheel: 0.002 },
  /** the fit's margin, px, and the least of the map kept on screen while panning;
      a file's fit never closer than focusPx px per leaf length */
  fitPad: 36, keep: 48, focusPx: 32,
  /** a hovered label's least text size, px (a preview reads at any zoom);
      the focused knot's swell (the 3d map's MAP_LOOK.focusKnot) */
  previewPx: 11, labelMaxPx: 15, focusKnot: 1.35,
  /** the pick's reach, px: a leaf's magnet, a file's box; a file with its
      label hidden is hit within knotHit knot radii of its knot (the 3d map's) */
  pick: { leaf: 22, file: 6 }, knotHit: 2,
};

/** a branch's half width out of a file at depth d */
export const flatWoodR = (d: number): number => Math.max(FLAT.wood.rMin, FLAT.wood.r0 * Math.pow(FLAT.wood.fall, d));
/**
 * LIMBS (feat_wide-trees, the user's: the trunk should visibly split into
 * limbs): a stem as thick as what grows above it, Leonardo's rule (its area
 * the sum of its branches'): a file's half width goes as the square root of
 * its weight (itself, its shown notes, its shown children's), the root's
 * FLAT.wood.r0, a lone twig's no thinner than rMin. Each file's at its knot
 * (wr) and where its children leave its stalk (wk, their weight only).
 */
export function flatLimbs(lay: MindmapLayout): Map<string, { wr: number; wk: number }> {
  const w: Map<string, number> = new Map();
  for (let i = lay.tags.length - 1; i >= 0; i--) {
    const t: MapTag = lay.tags[i];
    w.set(t.ref, 1 + t.notes.length + t.kids.reduce((a: number, k: string) => a + (w.get(k) ?? 1), 0));
  }
  const top: number = lay.tags.length > 0 ? (w.get(lay.tags[0].ref) as number) : 1;
  const r = (x: number): number => FLAT.wood.rMin + (FLAT.wood.r0 - FLAT.wood.rMin) * Math.sqrt(Math.min(1, x / top));
  const out: Map<string, { wr: number; wk: number }> = new Map();
  for (const t of lay.tags) {
    const kids: number = t.kids.reduce((a: number, k: string) => a + (w.get(k) ?? 1), 0);
    out.set(t.ref, { wr: r(w.get(t.ref) as number), wk: r(Math.max(1, kids)) });
  }
  return out;
}
/** a leaf's lean on its spray row: the outer ones fan out (as the 3D flat map stood them) */
export const flatTilt = (n: Pick<MapNote, 'col' | 'cols'>): number => (n.cols > 1 ? -((n.col - (n.cols - 1) / 2) / ((n.cols - 1) / 2)) * 0.32 : 0);
/** the tween's ease */
export const flatEase = (k: number): number => { const c: number = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

/* --- THE FRAME: the layout, or a fold's tween between two ----------------------------- */

/** a file as drawn this frame: its knot at (x, y), its stalk's top, its growth s (0 .. 1) */
export interface FlatTag {
  ref: string; parent: string | null; depth: number; x: number; y: number; top: number; s: number;
  open: boolean; hidden: number; kids: boolean; spray: boolean; label: string; textW: number; labelW: number;
  /** its layout's label box over its knot (labelBottom and labelTop less y; compact: the knot's own) */
  lab0: number; lab1: number;
  /** LIMBS (feat_wide-trees): its stem's half width at its knot, and where its children leave (what grows above each, Leonardo's rule) */
  wr: number; wk: number;
}
/** a note's leaf as drawn this frame: its base at (x, y), its lean, its growth */
export interface FlatNote { ref: string; tag: string; x: number; y: number; s: number; tilt: number }
export interface FlatFrame { tags: FlatTag[]; notes: FlatNote[]; tag: Map<string, FlatTag>; note: Map<string, FlatNote> }

/**
 * THE FRAME at tween time k (0 the layout before, 1 the layout after; no
 * before: the layout as it lands). The plan is foldTween's: an item in both
 * moves, one that appears grows out of its nearest shown ancestor's knot,
 * one that goes shrinks into it. Pass the plan to reuse it frame to frame.
 */
export function flatFrame(after: MindmapLayout, before: MindmapLayout | null = null, k: number = 1, plan: MapTweenItem[] | null = null): FlatFrame {
  const mt: MapMetrics = after.metrics;
  const out: FlatFrame = { tags: [], notes: [], tag: new Map(), note: new Map() };
  const limbA: Map<string, { wr: number; wk: number }> = flatLimbs(after), limbB: Map<string, { wr: number; wk: number }> | null = before === null ? null : flatLimbs(before);
  const kLimb: number = before === null || k >= 1 ? 1 : flatEase(k);
  /** a file's limb this frame: the layout's, or between the two (a fold's tween thickens and thins it smoothly) */
  const limbOf = (ref: string): { wr: number; wk: number } => {
    const a = limbA.get(ref), b = limbB?.get(ref);
    const x = b ?? a ?? { wr: FLAT.wood.rMin, wk: FLAT.wood.rMin }, y = a ?? b ?? x;
    return { wr: x.wr + (y.wr - x.wr) * kLimb, wk: x.wk + (y.wk - x.wk) * kLimb };
  };
  const addTag = (t: MapTag, x: number, y: number, s: number, top: number, other?: MapTag): void => {
    const f: FlatTag = { ...limbOf(t.ref),
      ref: t.ref, parent: t.parent, depth: t.depth, x, y, top, s, open: t.open, hidden: t.hidden,
      kids: t.kids.length + (other?.kids.length ?? 0) > 0, spray: t.rows > 0 || (other?.rows ?? 0) > 0,
      label: t.label, textW: t.textW, labelW: t.labelW, lab0: t.labelBottom - t.y, lab1: t.labelTop - t.y,
    };
    out.tags.push(f); out.tag.set(f.ref, f);
  };
  const addNote = (n: MapNote, x: number, y: number, s: number): void => {
    const f: FlatNote = { ref: n.ref, tag: n.tag, x, y, s, tilt: flatTilt(n) * s };
    out.notes.push(f); out.note.set(f.ref, f);
  };
  if (before === null || k >= 1) {
    for (const t of after.tags) { addTag(t, t.x, t.y, 1, t.stalkTop); }
    for (const n of after.notes) { addNote(n, n.x, n.y, 1); }
    return out;
  }
  const e: number = flatEase(k);
  const P: MapTweenItem[] = plan ?? foldTween(before, after);
  for (const it of P) {
    const x: number = it.from[0] + (it.to[0] - it.from[0]) * e, y: number = it.from[1] + (it.to[1] - it.from[1]) * e, s: number = it.from[2] + (it.to[2] - it.from[2]) * e;
    if (it.kind === 'tag') {
      const a: MapTag | undefined = after.tag.get(it.id), b: MapTag | undefined = before.tag.get(it.id);
      const t: MapTag = (a ?? b) as MapTag;
      // (a folded file's stalk stops at its label box's top: the layout's own)
      const top0: number = b !== undefined ? b.stalkTop - b.y : t.labelTop - t.y, top1: number = a !== undefined ? a.stalkTop - a.y : t.labelTop - t.y;
      addTag(t, x, y, s, y + top0 + (top1 - top0) * e, a !== undefined ? b : a);
    } else {
      addNote((after.note.get(it.id) ?? before.note.get(it.id)) as MapNote, x, y, s);
    }
  }
  return out;
}

/* --- THE SCENE: what is drawn, in layout units ------------------------------------------ */

/** a piece of wood: a cubic from (x0, y0) to (x1, y1) through two controls, its half width easing w0 to w1 */
export interface FlatWood {
  kind: 'trunk' | 'stalk' | 'link' | 'petiole';
  /** the file whose branch colour it wears (null: the trunk's bark) */
  owner: string | null;
  depth: number;
  p: [number, number, number, number, number, number, number, number];
  w0: number; w1: number;
}
/** a file's junction circle */
export interface FlatKnot { ref: string; x: number; y: number; r: number; open: boolean; s: number }
/** a file's label: its text centred at x over the underline at y0 (y0 .. y1 its box), w its own text's width, box its depth's */
export interface FlatLabel {
  /** ky: its knot's height (a label shown stands beside it, flatLabelPlace) */
  ref: string; x: number; ky: number; y0: number; y1: number; w: number; box: number; text: string; s: number; depth: number;
  /** a folded file's "+N", beside its knot */
  badge: { x: number; y: number; h: number; text: string } | null;
}
/** a note's leaf: its base at (x, y), its length, its lean (radians, counterclockwise) */
export interface FlatLeaf { ref: string; tag: string; x: number; y: number; len: number; tilt: number; s: number }
export interface FlatBox { x0: number; x1: number; y0: number; y1: number }
export interface FlatScene { wood: FlatWood[]; knots: FlatKnot[]; labels: FlatLabel[]; leaves: FlatLeaf[]; bounds: FlatBox; metrics: MapMetrics }

/** the layout's link as a cubic: its tangents upright (linkAt's curve) */
const link = (x0: number, y0: number, x1: number, y1: number): FlatWood['p'] => {
  const h: number = y1 - y0;
  return [x0, y0, x0, y0 + h / 2, x1, y1 - h / 2, x1, y1];
};
const line = (x0: number, y0: number, x1: number, y1: number): FlatWood['p'] => [x0, y0, x0 + (x1 - x0) / 3, y0 + (y1 - y0) / 3, x0 + (2 * (x1 - x0)) / 3, y0 + (2 * (y1 - y0)) / 3, x1, y1];

/**
 * THE SCENE of a frame: the trunk, each file's stalk (from over its label up
 * through its spray), a link from its parent's stalk top down to its
 * junction circle, a petiole off the stalk to each leaf; each file's circle
 * and label; each note's leaf. Positions are the layout's own.
 */
export function flatScene(frame: FlatFrame, mt: MapMetrics = MAP_METRICS): FlatScene {
  const wood: FlatWood[] = [], knots: FlatKnot[] = [], labels: FlatLabel[] = [], leaves: FlatLeaf[] = [];
  const root: FlatTag | undefined = frame.tags.find((t: FlatTag) => t.parent === null);
  if (root !== undefined) {
    const h: number = FLAT.trunk.h;
    wood.push({ kind: 'trunk', owner: null, depth: -1, p: [0, -h, 0, -h * 0.45, root.x, root.y - h * 0.4, root.x, root.y], w0: FLAT.trunk.foot, w1: FLAT.trunk.top });
  }
  for (const t of frame.tags) {
    const kr: number = mt.knot * (t.open ? FLAT.knot.open : FLAT.knot.bud) * t.s;
    // the stalk: UNBROKEN from the knot (its circle drawn over its foot) up
    // through the spray to where the children's links leave; no gap for a
    // label (labels show on hover, beside the knot)
    const foot: number = t.y;
    const hasSpray: boolean = t.spray && t.top > t.y + t.lab1 + 1e-3;
    const end: number = t.kids || !hasSpray ? t.top : t.top - mt.row + 0.12;
    if ((hasSpray || t.kids) && end > foot + 1e-6) {
      wood.push({ kind: 'stalk', owner: t.ref, depth: t.depth, p: line(t.x, foot, t.x, end), w0: t.wr * t.s, w1: (t.kids ? t.wk : FLAT.wood.rMin) * t.s });
    }
    if (t.parent !== null) {
      const p: FlatTag | undefined = frame.tag.get(t.parent);
      if (p !== undefined) {
        // (leaving its parent as thick as all its parent's children are there, thinning to its own)
        wood.push({ kind: 'link', owner: t.ref, depth: t.depth, p: link(p.x, p.top, t.x, t.y - kr), w0: Math.max(t.wr, Math.min(p.wk, t.wr * 1.6)) * Math.max(0.2, t.s), w1: t.wr * t.s });
      }
    }
    knots.push({ ref: t.ref, x: t.x, y: t.y, r: kr, open: t.open, s: t.s });
    const bh: number = mt.knot * 1.5 * t.s;
    labels.push({
      ref: t.ref, x: t.x, ky: t.y, y0: t.y + t.lab0 * t.s, y1: t.y + t.lab1 * t.s, w: t.textW * t.s, box: t.labelW * t.s, text: t.label, s: t.s, depth: t.depth,
      badge: t.open ? null : { x: t.x + (mt.knot * 1.25 + 0.08) * t.s, y: t.y, h: bh, text: foldCount(t.hidden) },
    });
  }
  for (const n of frame.notes) {
    const p: FlatTag | undefined = frame.tag.get(n.tag);
    if (p !== undefined && n.s > 0.02 && Math.abs(n.x - p.x) > 1e-3) {
      wood.push({ kind: 'petiole', owner: n.tag, depth: p.depth + 1, p: link(p.x, n.y - 0.1, n.x, n.y + 0.06), w0: FLAT.petiole * n.s, w1: FLAT.petiole * 0.8 * n.s });
    }
    leaves.push({ ref: n.ref, tag: n.tag, x: n.x, y: n.y, len: mt.leaf * n.s, tilt: n.tilt, s: n.s });
  }
  const b: FlatBox = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  const grow = (x: FlatBox): void => { b.x0 = Math.min(b.x0, x.x0); b.x1 = Math.max(b.x1, x.x1); b.y0 = Math.min(b.y0, x.y0); b.y1 = Math.max(b.y1, x.y1); };
  for (const w of wood) { grow(woodBox(w)); }
  for (const l of labels) { grow(labelBox(l, mt)); }
  for (const l of leaves) { grow(leafBox(l)); }
  if (!Number.isFinite(b.x0)) { b.x0 = -1; b.x1 = 1; b.y0 = -1; b.y1 = 1; }
  return { wood, knots, labels, leaves, bounds: b, metrics: mt };
}

/** a cubic's point at t */
export function cubicAt(p: FlatWood['p'], t: number): [number, number] {
  const u: number = 1 - t, a: number = u * u * u, b: number = 3 * u * u * t, c: number = 3 * u * t * t, d: number = t * t * t;
  return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]];
}
/** a piece of wood as a flat tapered ribbon: its outline, n + 1 points down
    each side (left up, right back), in layout units */
/**
 * WOOD AS DRAWN at a scale s px per leaf length (feat_wide-trees): its
 * widths no thinner on screen than a floor, FLAT.lod.woodPx's (a twig's to
 * the root's limbs', full widths, px) as its own width goes, so the tree's
 * structure still reads fitted whole; the floor rises with the wood's width,
 * so drawn wood still never thickens outward. Petioles as they are.
 */
export function flatWoodDrawn(w: FlatWood, s: number): FlatWood {
  if (w.kind === 'petiole' || !(s > 0)) { return w; }
  const [a, b] = FLAT.lod.woodPx;
  const floor = (r: number): number => {
    // (eased up: a limb a fraction as heavy as the root still reads as a limb)
    const k: number = Math.pow(Math.min(1, Math.max(0, (r - FLAT.wood.rMin) / (FLAT.wood.r0 - FLAT.wood.rMin))), 0.3);
    return (a + (b - a) * k) / 2 / s;
  };
  return { ...w, w0: Math.max(w.w0, floor(w.w0)), w1: Math.max(w.w1, floor(w.w1)) };
}
export function woodRibbon(w: FlatWood, n: number = 12): Array<[number, number]> {
  const L: Array<[number, number]> = [], R: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const t: number = i / n;
    const [x, y] = cubicAt(w.p, t);
    const [xa, ya] = cubicAt(w.p, Math.max(0, t - 0.01)), [xb, yb] = cubicAt(w.p, Math.min(1, t + 0.01));
    let dx: number = xb - xa, dy: number = yb - ya;
    const len: number = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    const r: number = w.w0 + (w.w1 - w.w0) * t;
    L.push([x - dy * r, y + dx * r]);
    R.push([x + dy * r, y - dx * r]);
  }
  return [...L, ...R.reverse()];
}

/* --- boxes, for the fit, the cull and the pick ------------------------------------------- */

export function woodBox(w: FlatWood): FlatBox {
  const r: number = Math.max(w.w0, w.w1);
  const xs: number[] = [w.p[0], w.p[2], w.p[4], w.p[6]], ys: number[] = [w.p[1], w.p[3], w.p[5], w.p[7]];
  return { x0: Math.min(...xs) - r, x1: Math.max(...xs) + r, y0: Math.min(...ys) - r, y1: Math.max(...ys) + r };
}
/** a label's box: its knot, its text (its depth's box at the widest), its badge */
export function labelBox(l: FlatLabel, mt: MapMetrics = MAP_METRICS): FlatBox {
  // (a shown label stands beside its knot, either side: room for it both ways)
  const h: number = Math.max(Math.max(l.w, l.box) / 2, mt.knot * l.s) + l.w + (mt.knot + 0.4) * l.s;
  return { x0: l.x - h, x1: l.x + h, y0: Math.min(l.y0, l.ky - mt.labelH * l.s), y1: Math.max(l.y1, l.ky + mt.labelH * l.s) };
}

/** a shown label's place: which side of its anchor (1 right, -1 left), its
    box (layout units), its text's anchor */
export interface FlatLabelPlace { side: 1 | -1; x0: number; x1: number; y0: number; y1: number; tx: number }
/** A HOVER LABEL, the one kind the 2d map shows (the user's: "hover labels
    behave the same way between branches/leaves"): a branch's (its file's
    name) and a leaf's (its note's name) alike, one style, one placing rule,
    one fade; only the text and the anchor differ */
export interface FlatHoverLabel extends FlatLabelPlace {
  key: string; kind: 'file' | 'note'; ref: string; text: string;
  /** the look: a small dark chip beside its anchor, the name over a short underline in its branch's colour */
  style: 'chip-beside';
  /** its height (layout units, at its anchor's growth), and the share of it its text is */
  h: number; textK: number;
  ty: number;
}
/** THE PLACING RULE (labels off the stem, the user's): beside its anchor,
    level with it, toward the outside of the tree (right of the trunk,
    right; left of it, left; on it, right), `clear` from it, `w` wide */
export function flatBeside(ax: number, ay: number, clear: number, w: number, h: number, rootX: number): FlatLabelPlace {
  const side: 1 | -1 = ax < rootX - 1e-6 ? -1 : 1;
  const x0: number = side === 1 ? ax + clear : ax - clear - w;
  return { side, x0, x1: x0 + w, y0: ay - h / 2, y1: ay + h / 2, tx: side === 1 ? x0 : x0 + w };
}
/** a shown file's label place: beside its knot, clear of the knot, its stem and (right) its badge */
export function flatLabelPlace(l: FlatLabel, rootX: number, mt: MapMetrics = MAP_METRICS): FlatLabelPlace {
  let clear: number = (mt.knot + flatWoodR(l.depth) * 1.2 + 0.12) * l.s;
  if (l.badge !== null && l.x >= rootX - 1e-6) { clear = Math.max(clear, l.badge.x - l.x + l.badge.h * (0.35 + 0.42 * l.badge.text.length) + 0.1 * l.s); }
  return flatBeside(l.x, l.ky, clear, Math.max(l.w, mt.knot * l.s), mt.labelH * l.s, rootX);
}
const hoverLabel = (kind: 'file' | 'note', ref: string, text: string, p: FlatLabelPlace, h: number, ay: number): FlatHoverLabel => ({
  ...p, key: `${kind}:${ref}`, kind, ref, text, style: 'chip-beside', h, textK: FLAT.text, ty: ay,
});
/** a hovered branch's label: its file's name beside its knot */
export function flatFileLabel(l: FlatLabel, rootX: number, mt: MapMetrics = MAP_METRICS): FlatHoverLabel {
  return hoverLabel('file', l.ref, l.text, flatLabelPlace(l, rootX, mt), mt.labelH * l.s, l.ky);
}
/** a hovered leaf's label: its note's name beside its blade, clear of it, by the same rule */
export function flatLeafLabel(n: FlatLeaf, rootX: number, mt: MapMetrics = MAP_METRICS): FlatHoverLabel {
  const [ax, ay] = leafMid(n);
  const s: number = n.len / mt.leaf;
  const p: FlatLabelPlace = flatBeside(ax, ay, n.len * 0.36 + 0.12 * s, mapLabelWidth(n.ref, mt) * s, mt.labelH * s, rootX);
  return hoverLabel('note', n.ref, n.ref, p, mt.labelH * s, ay);
}
/** a leaf's box: its blade at any lean */
export function leafBox(l: FlatLeaf): FlatBox {
  return { x0: l.x - l.len * 0.6, x1: l.x + l.len * 0.6, y0: l.y - l.len * 0.1, y1: l.y + l.len * 1.05 };
}
/** a leaf's blade middle */
export function leafMid(l: FlatLeaf): [number, number] {
  return [l.x - Math.sin(l.tilt) * l.len * 0.5, l.y + Math.cos(l.tilt) * l.len * 0.5];
}

/** THE FIT'S BOX: where a fold lands (not its tween): every file's knot and
    label box and every leaf of `ref`'s subtree (null: the whole map, with
    its trunk) */
export function flatBounds(lay: MindmapLayout, ref: string | null = null): FlatBox {
  const mt: MapMetrics = lay.metrics;
  let set: Set<string> | null = null;
  if (ref !== null && lay.tag.has(ref)) {
    set = new Set([ref]);
    for (const t of lay.tags) { if (t.parent !== null && set.has(t.parent)) { set.add(t.ref); } }
  }
  const b: FlatBox = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  const grow = (x0: number, x1: number, y0: number, y1: number): void => { b.x0 = Math.min(b.x0, x0); b.x1 = Math.max(b.x1, x1); b.y0 = Math.min(b.y0, y0); b.y1 = Math.max(b.y1, y1); };
  for (const t of lay.tags) {
    if (set !== null && !set.has(t.ref)) { continue; }
    const h: number = Math.max(t.labelW / 2, mt.knot);
    grow(t.x - h, t.x + h, t.y - mt.knot, t.labelTop);
  }
  for (const n of lay.notes) {
    if (set !== null && !set.has(n.tag)) { continue; }
    grow(n.x - mt.col / 2, n.x + mt.col / 2, n.y, n.y + mt.leaf);
  }
  if (set === null) { grow(-FLAT.trunk.foot * 2, FLAT.trunk.foot * 2, -FLAT.trunk.h, 0); }
  if (!Number.isFinite(b.x0)) { return { x0: -1, x1: 1, y0: -1, y1: 1 }; }
  return b;
}

/* --- THE CAMERA: pan and zoom ------------------------------------------------------------- */

/** a 2D camera: a point (x, y) of the map is drawn at (x * s + tx, ty - y * s) px */
export interface FlatCam { s: number; tx: number; ty: number }
export interface FlatZoomLimits { min: number; max: number }

export const toScreen = (c: FlatCam, x: number, y: number): [number, number] => [x * c.s + c.tx, c.ty - y * c.s];
export const toWorld = (c: FlatCam, sx: number, sy: number): [number, number] => [(sx - c.tx) / c.s, (c.ty - sy) / c.s];

/** the camera that holds a box in a w x h screen, `pad` px round it, centred (no closer than maxS) */
export function fitCam(b: FlatBox, w: number, h: number, pad: number = FLAT.fitPad, maxS: number = FLAT.zoom.maxPx): FlatCam {
  if (!(w > 0) || !(h > 0)) { throw new Error(`flatmap: a fit needs a screen (got ${w} x ${h})`); }
  const bw: number = Math.max(1e-6, b.x1 - b.x0), bh: number = Math.max(1e-6, b.y1 - b.y0);
  const s: number = Math.min(maxS, Math.max(1e-6, (w - 2 * pad)) / bw, Math.max(1e-6, (h - 2 * pad)) / bh);
  const cx: number = (b.x0 + b.x1) / 2, cy: number = (b.y0 + b.y1) / 2;
  return { s, tx: w / 2 - cx * s, ty: h / 2 + cy * s };
}
/** the zoom's bounds round a fit: out to minOfFit of it, in to maxPx px per leaf */
export function flatZoomLimits(fitS: number): FlatZoomLimits {
  const min: number = Math.max(FLAT.zoom.minPx, Math.min(fitS * FLAT.zoom.minOfFit, FLAT.zoom.maxPx));
  return { min: Math.min(min, fitS), max: Math.max(FLAT.zoom.maxPx, fitS) };
}
/** ZOOM AT A POINT: scale by f about the screen point (sx, sy), which keeps
    the map's point under it; the scale held within the limits */
export function zoomAt(c: FlatCam, sx: number, sy: number, f: number, lim: FlatZoomLimits): FlatCam {
  if (!Number.isFinite(f) || f <= 0) { throw new Error(`flatmap: a zoom factor must be a positive number (got ${f})`); }
  const s: number = Math.min(lim.max, Math.max(lim.min, c.s * f));
  const [x, y] = toWorld(c, sx, sy);
  return { s, tx: sx - x * s, ty: sy + y * s };
}
export const panBy = (c: FlatCam, dx: number, dy: number): FlatCam => ({ s: c.s, tx: c.tx + dx, ty: c.ty + dy });
/** the wheel's zoom factor (d3-zoom's, as markmap's: a line is 0.05 of a step, a page 1) */
export function wheelZoom(deltaY: number, deltaMode: number = 0): number {
  const k: number = deltaMode === 1 ? 0.05 : deltaMode === 2 ? 1 : FLAT.zoom.wheel;
  return Math.pow(2, -deltaY * k);
}
/** PINCH: two fingers from (a0, b0) to (a1, b1): the map's point under their
    middle follows the middle, scaled by how far they spread */
export function pinch(c: FlatCam, a0: [number, number], b0: [number, number], a1: [number, number], b1: [number, number], lim: FlatZoomLimits): FlatCam {
  const d0: number = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), d1: number = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]);
  const m0: [number, number] = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2], m1: [number, number] = [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2];
  const z: FlatCam = d0 > 1 && d1 > 1 ? zoomAt(c, m0[0], m0[1], d1 / d0, lim) : c;
  return panBy(z, m1[0] - m0[0], m1[1] - m0[1]);
}
/** keep at least `keep` px of the map's box on a w x h screen (a pan never loses it) */
export function clampCam(c: FlatCam, b: FlatBox, w: number, h: number, keep: number = FLAT.keep): FlatCam {
  const [x0, y1] = toScreen(c, b.x0, b.y0), [x1, y0] = toScreen(c, b.x1, b.y1);
  const kx: number = Math.min(keep, (x1 - x0) / 2), ky: number = Math.min(keep, (y1 - y0) / 2);
  let dx: number = 0, dy: number = 0;
  if (x1 < kx) { dx = kx - x1; } else if (x0 > w - kx) { dx = w - kx - x0; }
  if (y1 < ky) { dy = ky - y1; } else if (y0 > h - ky) { dy = h - ky - y0; }
  return dx === 0 && dy === 0 ? c : panBy(c, dx, dy);
}
/** the camera between two, at eased share k (the scale eased in log, as d3's zoom glides) */
export function camBetween(a: FlatCam, b: FlatCam, k: number, w: number, h: number): FlatCam {
  const e: number = flatEase(k);
  const s: number = Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * e);
  const [ax, ay] = toWorld(a, w / 2, h / 2), [bx, by] = toWorld(b, w / 2, h / 2);
  const x: number = ax + (bx - ax) * e, y: number = ay + (by - ay) * e;
  return { s, tx: w / 2 - x * s, ty: h / 2 + y * s };
}

/* --- LEVEL OF DETAIL and THE CULL ----------------------------------------------------------- */

export interface FlatLod { leaves: 'shape' | 'dot'; petioles: boolean; outline: boolean; veins: boolean; labels: boolean; badges: boolean; textPx: number }
/** what a scale draws: never a different layout, only less of its detail */
export function flatLod(s: number, mt: MapMetrics = MAP_METRICS): FlatLod {
  if (!Number.isFinite(s) || s <= 0) { throw new Error(`flatmap: a scale must be a positive number (got ${s})`); }
  const textPx: number = mt.labelH * FLAT.text * s;
  return {
    leaves: s >= FLAT.lod.leafShape ? 'shape' : 'dot', petioles: s >= FLAT.lod.petiole, outline: s >= FLAT.lod.petiole, veins: s >= FLAT.lod.vein,
    labels: textPx >= FLAT.lod.labelPx, badges: s >= FLAT.lod.badge, textPx,
  };
}

const meets = (a: FlatBox, b: FlatBox): boolean => a.x0 <= b.x1 && a.x1 >= b.x0 && a.y0 <= b.y1 && a.y1 >= b.y0;
/** the map's box a w x h screen shows, `margin` px round it */
export function viewBox(c: FlatCam, w: number, h: number, margin: number = 0): FlatBox {
  const [x0, y1] = toWorld(c, -margin, -margin), [x1, y0] = toWorld(c, w + margin, h + margin);
  return { x0, x1, y0, y1 };
}
/** THE CULL: the indices of the scene's pieces a w x h screen shows */
export function flatVisible(sc: FlatScene, c: FlatCam, w: number, h: number, margin: number = 16): { wood: number[]; knots: number[]; labels: number[]; leaves: number[] } {
  const v: FlatBox = viewBox(c, w, h, margin);
  const pick = <T>(xs: T[], box: (x: T) => FlatBox): number[] => {
    const out: number[] = [];
    xs.forEach((x: T, i: number) => { if (meets(box(x), v)) { out.push(i); } });
    return out;
  };
  return {
    wood: pick(sc.wood, woodBox),
    knots: pick(sc.knots, (k: FlatKnot) => ({ x0: k.x - k.r, x1: k.x + k.r, y0: k.y - k.r, y1: k.y + k.r })),
    labels: pick(sc.labels, (l: FlatLabel) => labelBox(l, sc.metrics)),
    leaves: pick(sc.leaves, leafBox),
  };
}

/* --- THE PICK -------------------------------------------------------------------------------- */

/** what a pointer picks: a note, a file, and whether it was a NAME (a label's text) rather than the drawing */
export interface FlatHit { note: string | null; tag: string | null; name?: true }
/** a file's target: its knot, its label's box (its name is drawn to fill
    it) and its badge; its label hidden, its knot and a little round it
    (FLAT.knotHit radii, the 3d map's MAP_LOOK.knotHit) and its badge */
export function fileTarget(l: FlatLabel, mt: MapMetrics = MAP_METRICS, shown: boolean = true, rootX: number = 0): FlatBox {
  if (!shown) {
    const r: number = mt.knot * FLAT.knotHit * l.s;
    const x1: number = l.badge !== null ? Math.max(l.x + r, l.badge.x + l.badge.h * (0.35 + 0.42 * l.badge.text.length)) : l.x + r;
    return { x0: l.x - r, x1, y0: l.ky - r, y1: l.ky + r };
  }
  // (its knot and badge, and the label's place beside it)
  const k: FlatBox = fileTarget(l, mt, false);
  const p: FlatLabelPlace = flatLabelPlace(l, rootX, mt);
  return { x0: Math.min(k.x0, p.x0), x1: Math.max(k.x1, p.x1), y0: Math.min(k.y0, p.y0), y1: Math.max(k.y1, p.y1) };
}
/** is (x, y) on a leaf's blade (its silhouette's hull: an oval along it) */
export function onBlade(l: FlatLeaf, x: number, y: number): boolean {
  const dx: number = x - l.x, dy: number = y - l.y;
  const c: number = Math.cos(l.tilt), s: number = Math.sin(l.tilt);
  const u: number = dx * c + dy * s, v: number = -dx * s + dy * c;
  if (l.len <= 0) { return false; }
  const a: number = (v - l.len * 0.5) / (l.len * 0.5), b: number = u / (l.len * 0.36);
  return a * a + b * b <= 1;
}
/**
 * WHAT A POINTER PICKS at (sx, sy) px: a file whose label or knot is under
 * it; else a leaf whose blade is; else the nearer of the nearest leaf
 * (within the magnet's reach of its blade's middle) and file (within its
 * reach of its box), the file only when nearer than 0.8 of the leaf (a leaf
 * wins a near tie: there are many more of them, as mapPickAt rules).
 */
export function flatPick(sc: FlatScene, c: FlatCam, sx: number, sy: number, reach: { leaf: number; file: number } = FLAT.pick, shown: (ref: string) => boolean = () => true): FlatHit {
  const [x, y] = toWorld(c, sx, sy);
  const rootX: number = sc.knots[0]?.x ?? 0;
  let bestTag: string | null = null, dTag: number = Infinity, bestMid: number = Infinity;
  for (const l of sc.labels) {
    if (l.s < 0.05) { continue; }
    const b: FlatBox = fileTarget(l, sc.metrics, shown(l.ref), rootX);
    const d: number = Math.hypot(Math.max(0, b.x0 - x, x - b.x1), Math.max(0, b.y0 - y, y - b.y1)) * c.s;
    if (d === 0) {
      // (boxes overlapping: the one whose middle is nearer)
      const m: number = Math.hypot((b.x0 + b.x1) / 2 - x, (b.y0 + b.y1) / 2 - y) * c.s;
      if (dTag > 0 || m < bestMid) { bestTag = l.ref; dTag = 0; bestMid = m; }
      continue;
    }
    if (d <= reach.file && d < dTag) { bestTag = l.ref; dTag = d; }
  }
  if (bestTag !== null && dTag === 0) { return { note: null, tag: bestTag }; }
  let bestLeaf: string | null = null, dLeaf: number = Infinity, leafMidBest: number = Infinity;
  for (const l of sc.leaves) {
    if (l.s < 0.05) { continue; }
    if (onBlade(l, x, y)) {
      const [mx, my] = leafMid(l);
      const d: number = Math.hypot(mx - x, my - y) * c.s;
      if (dLeaf > 0 || d < leafMidBest) { bestLeaf = l.ref; dLeaf = 0; leafMidBest = d; }
      continue;
    }
    if (dLeaf === 0) { continue; }
    const [mx, my] = leafMid(l);
    const d: number = Math.hypot(mx - x, my - y) * c.s;
    if (d <= reach.leaf && d < dLeaf) { bestLeaf = l.ref; dLeaf = d; }
  }
  if (bestLeaf !== null && dLeaf === 0) { return { note: bestLeaf, tag: null }; }
  if (bestTag !== null && dTag < dLeaf * 0.8) { return { note: null, tag: bestTag }; }
  if (bestLeaf !== null) { return { note: bestLeaf, tag: null }; }
  return { note: null, tag: null };
}

/* --- THE TINTS: focus, hover, the open note --------------------------------------------------- */

/** two colours mixed in linear light (the shared one, semtree-mindmap-labels.ts) */
export { mixHex };
export const cssHex = (h: number): string => `#${(h & 0xffffff).toString(16).padStart(6, '0')}`;

/** the base colours a theme gives the drawing (semtree-flatmap-look.ts makes them) */
export interface FlatColors {
  /** the paper, the text's ink, the trunk's bark and the soil */
  bg: number; ink: number; bark: number; soil: number;
  /** a glowing palette (a hovered or picked leaf brightens) */
  glow: boolean;
  /** the paper is dark (outlines and the marker read against it so) */
  dark: boolean;
  /** the focus's marker: the warm laid this far over the paper */
  marker: number;
  /** the label chip's background and ink (css), one pair: the label's text
      is the chip's ink, never the paper's; the leader's halo on the paper (css) */
  chip: { bg: string; ink: string; leaderHalo?: string };
  /** each file's branch colour (its band, bold), each folded file's bud, each note's leaf */
  branch: Map<string, number>; bud: Map<string, number>; leaf: Map<string, number>;
  /** the warm of a focus and a path, the gold of a picked note */
  warm: number; pick: number;
}
/** what the drawing wears now */
export interface FlatLook { focus: string | null; hoverTag: string | null; hoverNote: string | null; note: string | null; touched?: string[] }

/** the files a look singles out: the focus's subtree and path, the hovered file's */
export interface FlatSets { inFocus: Set<string> | null; focusPath: Set<string>; hoverSub: Set<string> | null; hoverPath: Set<string>; touched: Set<string> }
export function flatSets(parent: Map<string, string | null>, kids: Map<string, string[]>, lk: FlatLook): FlatSets {
  const sub = (r: string | null): Set<string> | null => {
    if (r === null || !parent.has(r)) { return null; }
    const s: Set<string> = new Set([r]);
    const st: string[] = [r];
    while (st.length > 0) { for (const k of kids.get(st.pop() as string) ?? []) { s.add(k); st.push(k); } }
    return s;
  };
  const path = (r: string | null): Set<string> => {
    const s: Set<string> = new Set();
    for (let c: string | null = r !== null && parent.has(r) ? r : null; c !== null; c = parent.get(c) ?? null) { s.add(c); }
    return s;
  };
  return { inFocus: sub(lk.focus), focusPath: path(lk.focus), hoverSub: sub(lk.hoverTag), hoverPath: path(lk.hoverTag), touched: new Set(lk.touched ?? []) };
}
/** out of the focus: neither in its subtree nor on its path */
export const isOut = (z: FlatSets, ref: string): boolean => z.inFocus !== null && !z.inFocus.has(ref) && !z.focusPath.has(ref);

/** a file's branch colour now: faded to the paper out of the focus, warmed on the focus's path or the hovered one's */
export function tintBranch(c: FlatColors, z: FlatSets, lk: FlatLook, ref: string | null): number {
  if (ref === null) { return c.bark; }
  let w: number = c.branch.get(ref) ?? c.bark;
  if (isOut(z, ref)) { w = mixHex(w, c.bg, 0.6); }
  // (feat_map-labels: the hovered path a lighter warm than the focus path's)
  // (the focus's ancestry selected through any hover; the hovered path lit, faintly when focused)
  const sel: string | null = mapSelectedFocus(lk);
  if (sel !== null && z.focusPath.has(ref) && ref !== sel) { w = mixHex(w, c.warm, MAP_FOCUS_PATH_WARM); } else if (z.hoverPath.has(ref)) { w = mixHex(w, c.warm, mapHoverPathWarm(lk)); }
  return w;
}
/** a label's ink now: faded out of the focus, warmed on the focus */
export function tintInk(c: FlatColors, z: FlatSets, lk: FlatLook, ref: string): number {
  let k: number = c.ink;
  if (isOut(z, ref)) { k = mixHex(k, c.bg, 0.6); }
  // (the focus's name warmed: toward the warm, but only so far as it still reads on its marker)
  if (ref === mapSelectedFocus(lk)) { k = mixHex(k, c.warm, c.dark ? 0.45 : 0.55); }
  return k;
}
/** a folded file's bud now */
export function tintBud(c: FlatColors, z: FlatSets, ref: string): number {
  const b: number = c.bud.get(ref) ?? c.branch.get(ref) ?? c.bark;
  return isOut(z, ref) ? mixHex(b, c.bg, 0.6) : b;
}
/** a note's leaf now: faded out of the focus, lit when open, gilded when
    open or lately touched; a hovered one as it stands (feat_map-labels: a
    hover is its label, no glow) */
export function tintLeaf(c: FlatColors, z: FlatSets, lk: FlatLook, ref: string, tag: string): number {
  let v: number = c.leaf.get(ref) ?? 0x88aa66;
  if (isOut(z, tag) || (z.inFocus !== null && !z.inFocus.has(tag))) { v = mixHex(v, c.bg, 0.55); }
  // (the picked leaf: the one tint both maps wear, semtree-mindmap-labels.ts)
  if (ref === lk.note) { v = mapPickedLeaf(v, c.glow); } else if (z.touched.has(ref)) { v = mixHex(v, c.pick, 0.25); }
  return v;
}

/** A LABEL'S COLOURS, from the chip's token pair (fix: on light paper the
    paper's dark ink stood on the dark chip): its ink the chip's own, faded
    toward the chip out of the focus, warmed on the focus, held to 4.5:1 on
    the chip as it stands over the paper; its underline its branch's (the
    path's warm with it), held to 3:1 on the chip; its leader its branch's,
    held to 3:1 on the paper. Both maps paint with these */
export function labelColors(c: FlatColors, z: FlatSets, lk: FlatLook, kind: 'file' | 'note', ref: string, file: string): { ink: number; line: number; lead: number } {
  const chip: number = chipOver(c.chip.bg, c.bg);
  const base: number = cssColor(c.chip.ink).hex;
  let ink: number = base;
  if (kind === 'file') {
    if (isOut(z, ref)) { ink = mixHex(ink, chip, 0.4); }
    if (ref === mapSelectedFocus(lk)) { ink = mixHex(ink, c.warm, 0.5); }
  }
  const branch: number = tintBranch(c, z, lk, file);
  return {
    ink: liftHex(liftHex(ink, chip, 4.5, base), chip, 4.5, farOf(chip)),
    line: liftHex(branch, chip, 3, farOf(chip)),
    lead: liftHex(branch, c.bg, 3, farOf(c.bg)),
  };
}

/* --- THE LABELS: the 3d map's rule ------------------------------------------------------ */

/** each drawn file's label goal (1 shown, 0 hidden) for a look: the one
    rule the 3d radial map wears (semtree-mindmap-labels.ts): the hovered
    file's, or the hovered leaf's file's; none at rest */
export function flatLabelGoals(sc: FlatScene, lk: MapLabelLook, noteTag: (note: string) => string | undefined): Map<string, number> {
  const out: Map<string, number> = new Map();
  for (const l of sc.labels) { out.set(l.ref, mapLabelShown(l.ref, lk, noteTag) ? 1 : 0); }
  return out;
}

/**
 * THE LABELS ON SCREEN (feat_map-labels): what a look and the labels
 * setting show on a W x H screen from camera `c`, each placed by the one
 * rule both maps share (mapLabelPlace): a file's beside its knot, clear of
 * its stem and badge; a hovered leaf's beside its blade; each on the side
 * away from the trunk, its text's size the zoom's held to MAP_LABEL_PX.
 * `measure` gives a text's width at px (labelTextWidth, the 3d tree's too).
 */
/** THE STEMS on screen, px: each trunk, stalk and link as small boxes along it (the labels' soft obstacle) */
export function flatStemRects(sc: FlatScene, c: FlatCam, W: number = Infinity, H: number = Infinity): MapRect[] {
  const out: MapRect[] = [];
  for (const w of sc.wood) {
    if (w.kind === 'petiole') { continue; }
    const r: number = Math.max(2, Math.max(w.w0, w.w1) * c.s);
    const n: number = 8;
    let [px, py] = toScreen(c, w.p[0], w.p[1]);
    for (let i = 1; i <= n; i++) {
      const [x, y] = cubicAt(w.p, i / n);
      const [sx, sy] = toScreen(c, x, y);
      const b: MapRect = { x0: Math.min(px, sx) - r, x1: Math.max(px, sx) + r, y0: Math.min(py, sy) - r, y1: Math.max(py, sy) + r };
      if (b.x1 >= 0 && b.x0 <= W && b.y1 >= 0 && b.y0 <= H) { out.push(b); }
      px = sx; py = sy;
    }
  }
  return out;
}
/** THE LEAF ROWS on screen, px: each drawn leaf's blade box (a dot's, far out), a soft obstacle for the labels */
export function flatLeafRects(sc: FlatScene, c: FlatCam, W: number = Infinity, H: number = Infinity): MapRect[] {
  const out: MapRect[] = [];
  for (const l of sc.leaves) {
    if (l.s < 0.2) { continue; }
    const b: FlatBox = leafBox(l);
    const [ax, ay] = toScreen(c, b.x0, b.y1), [bx, by] = toScreen(c, b.x1, b.y0);
    const r: MapRect = { x0: Math.min(ax, bx) - 1, x1: Math.max(ax, bx) + 1, y0: Math.min(ay, by) - 1, y1: Math.max(ay, by) + 1 };
    if (r.x1 - r.x0 < 3) { const m: number = (r.x0 + r.x1) / 2; r.x0 = m - 1.5; r.x1 = m + 1.5; }
    if (r.y1 - r.y0 < 3) { const m: number = (r.y0 + r.y1) / 2; r.y0 = m - 1.5; r.y1 = m + 1.5; }
    if (r.x1 >= 0 && r.x0 <= W && r.y1 >= 0 && r.y0 <= H) { out.push(r); }
  }
  return out;
}
export function flatScreenLabels(sc: FlatScene, c: FlatCam, W: number, H: number, lk: MapLabelLook, mode: MapLabelMode, g: MapLabelGarden, measure: (text: string, px: number, bold: boolean) => number, avoid: { stems?: boolean; leaves?: boolean; zones?: ReadonlyArray<MapRect> } = {}): MapLabelPlaced[] {
  const mt: MapMetrics = sc.metrics;
  const rootX: number = sc.knots[0]?.x ?? 0;
  const files: Map<string, FlatLabel> = new Map(), leaves: Map<string, FlatLeaf> = new Map();
  for (const l of sc.labels) { if (l.s >= 0.2) { files.set(l.ref, l); } }
  for (const n of sc.leaves) { if (n.s >= 0.2) { leaves.set(n.ref, n); } }
  const wants = mapLabelWants(files.keys(), (r: string) => leaves.has(r), lk, mode, g, (r: string) => files.get(r)?.depth ?? 0);
  const textPx: number = mt.labelH * FLAT.text * c.s;
  const [trunkX] = toScreen(c, rootX, 0);
  const boxes: MapLabelBox[] = wants.map((w): MapLabelBox => {
    let hl: FlatHoverLabel, x: number, y: number;
    if (w.kind === 'file') {
      const l: FlatLabel = files.get(w.ref) as FlatLabel;
      hl = flatFileLabel(l, rootX, mt); x = l.x; y = l.ky;
    } else {
      const n: FlatLeaf = leaves.get(w.ref) as FlatLeaf;
      hl = flatLeafLabel(n, rootX, mt); [x, y] = leafMid(n);
    }
    const [ax, ay] = toScreen(c, x, y);
    const clear: number = (hl.side === 1 ? hl.x0 - x : x - hl.x1) * c.s;
    const px: number = mapLabelPx(textPx * (hl.h / mt.labelH));
    const bold: boolean = w.kind === 'file' && w.ref === mapSelectedFocus(lk);
    return { ...w, ax, ay, clear, side: mapLabelSide(ax, trunkX), px, textW: measure(w.text, px, bold), onScreen: ax >= 0 && ax <= W && ay >= 0 && ay <= H, bold };
  });
  // (the "+N" badges: a label stands clear of them)
  const badges: MapRect[] = [];
  if (flatLod(c.s, mt).badges) {
    for (const l of files.values()) {
      if (l.badge === null) { continue; }
      const [bx, by] = toScreen(c, l.badge.x, l.badge.y);
      const bpx: number = Math.max(7, Math.min(13, l.badge.h * c.s * 0.62));
      badges.push({ x0: bx, x1: bx + bpx * 0.62 * l.badge.text.length, y0: by - bpx / 2, y1: by + bpx / 2 });
    }
  }
  return mapLabelPlace(boxes, W, H, badges, { soft: avoid.stems === false ? [] : flatStemRects(sc, c, W, H), leaves: avoid.leaves === false ? [] : flatLeafRects(sc, c, W, H), zones: avoid.zones ?? [] });
}
/** WHAT A POINTER PICKS with the labels shown: a label it is on first (what
    the label names; drawn over everything), else the drawing's pick */
export function flatPickAt(sc: FlatScene, c: FlatCam, x: number, y: number, placed: ReadonlyArray<MapLabelPlaced>, alpha: (key: string) => number, shown: (ref: string) => boolean = () => false): FlatHit {
  // (tree site only) a label takes no pointer: the knot or the leaf under it answers
  return flatPick(sc, c, x, y, FLAT.pick, shown);
}
