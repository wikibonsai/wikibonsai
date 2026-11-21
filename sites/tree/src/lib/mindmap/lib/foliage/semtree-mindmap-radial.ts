// copied from memory-den src/den/lib/foliage/semtree-mindmap-radial.ts
/**
 * THE RADIAL MAP's layout (feat_map-radial, `view=map&shape=radial`): the
 * semtree as a 3D tree that branches the way the radial sunburst does. The
 * user's words: "branch out similarly to the radial diagram ... keep
 * children circular above the parent point".
 *
 *  - the root is the trunk, upright at the origin; every index file is a
 *    knot with its label over it and its stalk rising through its spray
 *  - EACH FILE'S CHILDREN RING A CIRCLE CENTRED STRAIGHT ABOVE IT: every
 *    child stands the same horizontal distance (the file's `ring`) from the
 *    file's own vertical axis, a link's rise above its stalk top
 *  - A CHILD'S BEARING round that circle is the middle of its own sunburst
 *    wedge (crownWedges: a child's wedge subdivides its parent's), so the
 *    tree seen from above echoes the sunburst, unless SOFT BEARINGS bend it
 *  - links are rising curves out of the parent's stalk top up and out to
 *    each child's knot (upright at both ends), as real branches leave a limb
 *  - a file's own notes ring its stalk on short petioles, a ring a row
 *    (the flat map's rows: up to four a row, then about a square), each ring
 *    evenly round, its first leaf at the file's own bearing, odd rows half a
 *    step on so the rows interleave
 *
 * Everything per file (label boxes, rows, the stalk's height, the folds'
 * counts) is the flat map's (mindmapLayout); only the places are new.
 *
 * HOW WIDE A RING (the subtree's room): laid out bottom up, each subtree is
 * a FOOTPRINT seen from above, a disc round every file's axis in it (its
 * knot, its leaf rings, and half a folded bud's "+N" badge, padded by
 * `pad`; feat_map-radial-3: no label box, since labels show on hover over
 * the tree, `labelK` 0), in its
 * own frame (its bearing along +x), so a subtree turns as one. Seen from the
 * parent's axis, a child's footprint covers an angular SECTOR round its
 * bearing. Sectors nest: two subtrees whose sectors never meet never meet
 * at any depth.
 *
 * THE RING RULE (feat_map-radial-2: compact, every link a modest step out
 * and up, no leader): a file's children spread round an ARC, the whole
 * turn (`fan`, a whorl round its stalk; a wider wedge, if one), and its
 * ring is the least that leaves its axis clear and holds them side by side
 * in `fill` of that arc (all of it, feat_map-radial-3); less, if their wedge
 * middles already fit there. Every child's link leaves the stalk top: there
 * are no tiers. THE DEFAULT FOLDS keep every link within `foldLink` and the
 * trunk's own within `foldRootLink`, and open siblings of one shape
 * together, so a balanced garden folds balanced.
 *
 * SOFT BEARINGS (where the wedge middles will not fit at that ring: thin
 * wedges, a light file between heavy ones): the children keep the
 * sunburst's order round their parent (cyclic round the trunk) and take the
 * bearings nearest their wedge middles, in least squares, at which no two
 * sectors meet and all lie in the arc (round the trunk, the circle is cut in
 * the middle of its widest free gap). A child's subtree turns with it.
 * Compactness wins over the sunburst's exact bearings; its order is kept.
 *
 * THE BALANCE RULE: a balanced garden lays out rotationally symmetric. A
 * child's place depends only on its wedge and its own subtree, and equal
 * subtrees get equal wedges (topSectors' shares); bent, equal siblings
 * spread evenly about their cluster's middle; so each equal subtree is a
 * turned copy of the others.
 *
 * Pure and deterministic, in leaf lengths (a leaf is 1 long); theta from +x
 * toward +z, as the sunburst's.
 */
import type { GardenNode } from '../../adapter';
import { canonicalFor, type DemoGrow, type TagInfo } from './semtree-demo';
import {
  mindmapLayout, mapFolds, linkAt, foldCountWidth, MAP_METRICS,
  type MindmapLayout, type MapTag, type MapNote, type MapMetrics,
} from './semtree-mindmap';

/** the radial map's measures, in leaf lengths */
export const MAP_RADIAL = {
  /** the least ring (a lone child still steps out from its parent) */
  r0: 1.6,
  /** SOFT BEARINGS: the share of its arc a ring's children may fill side by
      side before it grows (the rest is room to stay near their wedges) */
  fill: 1,
  /** the least arc a file's children spread round, centred on its own
      bearing (its wedge, if wider): the whole turn, a whorl round its stalk */
  fan: Math.PI * 2,
  /** how much of its label's half width a file's footprint holds: none
      (feat_map-radial-3: labels show on hover, over the tree, and may brush) */
  labelK: 0,
  /** how much of a folded bud's "+N" badge (beside its knot) the footprint holds */
  badgeK: 0.5,
  /** a footprint's padding round each file's column */
  pad: 0.15,
  /** a link rises a level and this much of its run */
  riseK: 0.15,
  /** a leaf ring: its least radius, leaf bases this far apart round it, a leaf's lean out */
  leafRing: { r0: 0.42, gap: 0.8, tilt: 0.5 },
  /** the axis a ring leaves clear (the parent's stalk) */
  clear: 0.35,
  /** the width the default folds hold (a diameter, seen from above) */
  foldWidth: 90,
  /** the longest link the default folds open to (a file whose opening would
      stretch a link past it stays folded) */
  foldLink: 12,
  /** the longest of the trunk's own links the default folds open to (the
      first branches, the tree's first read) */
  foldRootLink: 8,
};

/** a file on the radial map: the flat map's file, placed in 3D */
export interface RadialTag extends MapTag {
  /** (x, y, z): its knot; x and z the world's, y up */
  z: number;
  /** its wedge (radialShares: the sunburst's, or its share of a shared
      one), s0..s1 the sunburst's own; and its bearing, where it stands seen
      from its parent's axis (its wedge's middle, unless SOFT BEARINGS bent
      it or a subtree above it) */
  theta: number; a0: number; a1: number; s0: number; s1: number;
  /** its children's circle: their distance from its axis */
  ring: number;
  /** where its link leaves its parent's axis (the parent's stalk top) */
  from: number;
}
/** a note's leaf: its base on its file's leaf ring, at bearing phi, rr from the stalk */
export interface RadialNote extends MapNote { z: number; phi: number; rr: number }
export interface RadialLayout extends MindmapLayout {
  tags: RadialTag[]; notes: RadialNote[];
  tag: Map<string, RadialTag>; note: Map<string, RadialNote>;
  bounds: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
}
/** each file's sunburst wedge, [a0, a1] (radians, theta from +x toward +z) */
export type RadialWedges = Map<string, [number, number]>;

const TAU: number = Math.PI * 2;
const wrapPi = (x: number): number => { let y: number = x % TAU; if (y > Math.PI) { y -= TAU; } if (y < -Math.PI) { y += TAU; } return y; };

/** the sunburst's wedges for every file (the root's whole turn): the
    chart's by default, or the sunburst of the skeleton `grow` grows (the
    den's tree grows by vigor, its sunburst and organic tree cached on it) */
export function radialWedges(garden: GardenNode, grow: DemoGrow = 'chart'): RadialWedges {
  const out: RadialWedges = new Map();
  for (const r of canonicalFor(garden, grow).chart) { if (!r.own && !out.has(r.ref)) { out.set(r.ref, [r.t0, r.t1]); } }
  if (!out.has(garden.ref)) { out.set(garden.ref, [0, TAU]); }
  return out;
}

/**
 * THE SHARED WEDGE: each file's wedge on the map, from the sunburst's.
 * The sunburst splits a file's wedge among its child files either by ANGLE
 * (each child its own slice) or by HEIGHT (every child the whole wedge, in
 * bands one inside the next). A height split gives the children no bearing
 * of their own, and they would stand in a line; so siblings the sunburst
 * stacks in one wedge share it out, in list order, each by its notes (and one
 * for itself), and every wedge under a share is the sunburst's carried into
 * it (the same affine map). With no shared wedge above it a file's wedge is
 * exactly the sunburst's. Throws on a file with no wedge, or a bad one.
 */
export function radialShares(garden: GardenNode, wedges: RadialWedges): Map<string, { a0: number; a1: number; s0: number; s1: number }> {
  const out: Map<string, { a0: number; a1: number; s0: number; s1: number }> = new Map();
  const wedgeOf = (ref: string): [number, number] => {
    const w: [number, number] | undefined = wedges.get(ref);
    if (w === undefined) { throw new Error(`mindmap-radial: the file '${ref}' has no wedge of the sunburst`); }
    if (!Number.isFinite(w[0]) || !Number.isFinite(w[1]) || !(w[1] > w[0])) { throw new Error(`mindmap-radial: '${ref}' has no wedge (${w[0]}..${w[1]})`); }
    return w;
  };
  const total = (g: GardenNode): number => (g.children.length === 0 ? 1 : g.children.reduce((a: number, c: GardenNode) => a + total(c), 0));
  const files = (g: GardenNode): GardenNode[] => g.children.filter((c: GardenNode) => c.children.length > 0);
  const walk = (g: GardenNode, a0: number, a1: number, s0: number, s1: number): void => {
    out.set(g.ref, { a0, a1, s0, s1 });
    const kids: GardenNode[] = files(g);
    const sw: Array<[number, number]> = kids.map((k: GardenNode) => wedgeOf(k.ref));
    const k: number = (a1 - a0) / (s1 - s0);
    const stacked: boolean = kids.length > 1 && sw.every((w: [number, number]) => Math.abs(w[0] - sw[0][0]) < 1e-12 && Math.abs(w[1] - sw[0][1]) < 1e-12);
    if (stacked) {
      // (the shared wedge, carried, shared out by weight)
      const c0: number = a0 + (sw[0][0] - s0) * k, c1: number = a0 + (sw[0][1] - s0) * k;
      const wt: number[] = kids.map((c: GardenNode) => total(c) + 1);
      const sum: number = wt.reduce((a: number, b: number) => a + b, 0);
      let at: number = 0;
      kids.forEach((c: GardenNode, i: number) => {
        const e0: number = c0 + ((c1 - c0) * at) / sum;
        at += wt[i];
        walk(c, e0, c0 + ((c1 - c0) * at) / sum, sw[i][0], sw[i][1]);
      });
      return;
    }
    kids.forEach((c: GardenNode, i: number) => walk(c, a0 + (sw[i][0] - s0) * k, a0 + (sw[i][1] - s0) * k, sw[i][0], sw[i][1]));
  };
  if (garden.children.length === 0) { return out; }
  const [r0, r1] = wedgeOf(garden.ref);
  walk(garden, r0, r1, r0, r1);
  return out;
}

/** a leaf ring's radius for m leaves */
export function leafRingR(m: number, mt: MapMetrics = MAP_METRICS): number {
  return Math.max(MAP_RADIAL.leafRing.r0, (MAP_RADIAL.leafRing.gap * m * mt.col) / TAU);
}
/** how far out a ring of m leaves reaches (its leaves lean out) */
const ringOuter = (m: number, mt: MapMetrics): number => leafRingR(m, mt) + mt.leaf * Math.sin(MAP_RADIAL.leafRing.tilt) + mt.col * 0.3;

/** a file's own column's radius: its knot, label box and leaf rings */
function ownRadius(t: MapTag, rowCounts: number[], mt: MapMetrics): number {
  let r: number = Math.max((MAP_RADIAL.labelK * t.labelW) / 2, mt.knot);
  if (!t.open && t.hidden > 0) { r = Math.max(r, MAP_RADIAL.badgeK * (mt.knot * 1.25 + 0.08 + foldCountWidth(t.hidden, mt))); }
  for (const n of rowCounts) { if (n > 0) { r = Math.max(r, ringOuter(n, mt)); } }
  return r;
}

/** a subtree laid out relative to its root's knot, in its own frame: its bearing along +x */
interface Rel {
  t: MapTag; a0: number; a1: number; s0: number; s1: number; own: number;
  ring: number;
  /** its children, each at bearing phi in this frame */
  kids: Array<{ rel: Rel; phi: number; dy: number }>;
  /** its footprint: x, z, r triples relative to its axis (r padded by sep / 2) */
  discs: number[];
  /** its top, relative to its knot */
  top: number;
}
/** a child's sector seen from its parent's axis, the child at bearing 0 and ring R: angles round its bearing (null: it covers the axis) */
function sectorAt(k: Rel, R: number): { lo: number; hi: number } | null {
  let lo: number = 0, hi: number = 0;
  const d: number[] = k.discs;
  for (let i = 0; i < d.length; i += 3) {
    const x: number = R + d[i], z: number = d[i + 1], r: number = d[i + 2];
    const q: number = Math.hypot(x, z);
    if (q <= r + MAP_RADIAL.clear) { return null; }
    const a: number = Math.atan2(z, x), h: number = Math.asin(r / q);
    if (a - h < lo) { lo = a - h; }
    if (a + h > hi) { hi = a + h; }
  }
  return { lo, hi };
}
const meet = (ta: number, a: { lo: number; hi: number }, tb: number, b: { lo: number; hi: number }): boolean => {
  if (a.hi - a.lo >= TAU || b.hi - b.lo >= TAU) { return true; }
  const d: number = wrapPi(tb - ta);
  return [-TAU, 0, TAU].some((k: number) => d + k + b.lo < a.hi + 1e-7 && d + k + b.hi > a.lo - 1e-7);
};
/** the least x in [lo, ..) where ok holds (ok monotone: false, then true) */
function least(ok: (x: number) => boolean, lo: number): number {
  if (ok(lo)) { return lo; }
  let hi: number = lo * 2;
  while (!ok(hi)) { lo = hi; hi *= 2; }
  for (let i = 0; i < 48 && hi - lo > 1e-7; i++) { const mid: number = (lo + hi) / 2; if (ok(mid)) { hi = mid; } else { lo = mid; } }
  return hi;
}
/** isotonic regression (pool adjacent violators): the non-decreasing sequence nearest y */
function isotonic(y: number[]): number[] {
  const v: number[] = [], w: number[] = [];
  for (const x of y) {
    v.push(x); w.push(1);
    while (v.length > 1 && v[v.length - 2] > v[v.length - 1]) {
      const b: number = w.pop() as number, bv: number = v.pop() as number;
      const a: number = w[w.length - 1];
      v[v.length - 1] = (v[v.length - 1] * a + bv * b) / (a + b); w[w.length - 1] = a + b;
    }
  }
  const out: number[] = [];
  v.forEach((x: number, i: number) => { for (let k = 0; k < w[i]; k++) { out.push(x); } });
  return out;
}
/**
 * SOFT BEARINGS' packing: siblings in order, wanted at bearings d, each
 * covering [phi + lo, phi + hi]; the bearings nearest d (least squares)
 * that keep the order, no two sectors meeting, every sector inside
 * [L, L + span]. (Shifted by the least room each needs before it, the
 * bearings must be non-decreasing: isotonic regression, clamped.)
 */
function softBearings(d: number[], s: Array<{ lo: number; hi: number }>, L: number, span: number): number[] {
  const n: number = d.length, c: number[] = [0];
  for (let j = 1; j < n; j++) { c.push(c[j - 1] + s[j - 1].hi - s[j].lo + 1e-6); }
  const lo: number = L - s[0].lo, hi: number = L + span - s[n - 1].hi - c[n - 1];
  return isotonic(d.map((x: number, j: number) => x - c[j])).map((x: number, j: number) => Math.min(hi, Math.max(lo, x)) + c[j]);
}

/**
 * THE RADIAL MAP's LAYOUT: every shown file and note placed in 3D. `open`
 * as mindmapLayout's (null: every file); `wedges` every file's sunburst
 * wedge (by default the sunburst's own, radialWedges). Throws on a
 * malformed garden, an open file the garden lacks, or a file with no wedge.
 */
export function radialLayout(garden: GardenNode, open: ReadonlySet<string> | null = null, mt: MapMetrics = MAP_METRICS, wedges?: RadialWedges): RadialLayout {
  const flat: MindmapLayout = mindmapLayout(garden, open, mt);
  const shares = radialShares(garden, wedges ?? radialWedges(garden));
  const wedgeOf = (ref: string): { a0: number; a1: number; s0: number; s1: number } => shares.get(ref) ?? { a0: 0, a1: TAU, s0: 0, s1: TAU };
  // each file's rows of notes, from the flat layout
  const rowsOf: Map<string, number[]> = new Map();
  for (const n of flat.notes) {
    const r: number[] = rowsOf.get(n.tag) ?? [];
    r[n.row] = n.cols;
    rowsOf.set(n.tag, r);
  }
  const half: number = MAP_RADIAL.pad;
  // BOTTOM UP: each subtree relative to its knot, in its own frame
  const build = (t: MapTag): Rel => {
    const { a0, a1, s0, s1 } = wedgeOf(t.ref);
    const own: number = ownRadius(t, rowsOf.get(t.ref) ?? [], mt);
    const rel: Rel = { t, a0, a1, s0, s1, own, ring: MAP_RADIAL.r0, kids: [], discs: [0, 0, own + half], top: Math.max(t.labelTop, t.stalkTop) - t.y };
    if (t.kids.length === 0) { return rel; }
    // the children in order round this file, each wanted at its wedge's middle (from this file's own)
    const mid: number = (a0 + a1) / 2;
    const kids: Array<{ rel: Rel; d: number; i: number }> = t.kids.map((k: string) => {
      const r: Rel = build(flat.tag.get(k) as MapTag);
      return { rel: r, d: wrapPi((r.a0 + r.a1) / 2 - mid) };
    }).map((k, i: number) => ({ ...k, i })).sort((x, y) => x.d - y.d || x.i - y.i);
    const n: number = kids.length;
    const sectors = (R: number): Array<{ lo: number; hi: number } | null> => kids.map((k) => sectorAt(k.rel, R));
    const clearAt = (R: number): boolean => sectors(R).every((x) => x !== null);
    const strictAt = (R: number): boolean => {
      const s = sectors(R);
      if (s.some((x) => x === null)) { return false; }
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) { if (meet(kids[i].d, s[i] as { lo: number; hi: number }, kids[j].d, s[j] as { lo: number; hi: number })) { return false; } }
      }
      return true;
    };
    // the arc they spread round: the whole turn round the trunk; else at least
    // the fan, centred on this file's bearing
    const root: boolean = t.parent === null;
    const span: number = root ? TAU : Math.min(TAU, Math.max(a1 - a0, MAP_RADIAL.fan));
    const fillsAt = (R: number): boolean => {
      const s = sectors(R);
      return s.every((x) => x !== null) && s.reduce((a: number, x) => a + (x as { lo: number; hi: number }).hi - (x as { lo: number; hi: number }).lo + 1e-6, 0) <= MAP_RADIAL.fill * span;
    };
    // THE RING: the least that leaves the axis clear and holds the children
    // side by side in `fill` of the arc; less, if their wedge middles fit there
    const Rc: number = least(clearAt, MAP_RADIAL.r0);
    const Rf: number = n > 1 ? least(fillsAt, Rc) : Rc;
    let R: number = Rf;
    let phi: number[] = kids.map((k) => k.d);
    if (n > 1 && strictAt(Rf)) { R = least(strictAt, Rc); if (R > Rf) { R = Rf; } }
    else if (n > 1) {
      // SOFT BEARINGS: bend off the wedge middles, the least, in order
      const s = sectors(R) as Array<{ lo: number; hi: number }>;
      if (root) {
        // (cut the circle in the middle of the widest free gap between neighbours)
        let cutJ: number = 0, best: number = -Infinity;
        for (let j = 0; j < n; j++) {
          const k: number = (j + 1) % n;
          const gap: number = (((kids[k].d - kids[j].d) % TAU) + TAU) % TAU + (n === 1 ? TAU : 0) - (s[j].hi - s[k].lo);
          if (gap > best + 1e-9) { best = gap; cutJ = j; }
        }
        const cut: number = kids[cutJ].d + s[cutJ].hi + best / 2;
        const ord: number[] = kids.map((_, j: number) => (cutJ + 1 + j) % n);
        const d: number[] = ord.map((j: number) => cut + ((((kids[j].d - cut) % TAU) + TAU) % TAU));
        const p: number[] = softBearings(d, ord.map((j: number) => s[j]), cut, TAU);
        ord.forEach((j: number, q: number) => { phi[j] = wrapPi(p[q]); });
      } else {
        phi = softBearings(kids.map((k) => k.d), s, -span / 2, span);
      }
    }
    rel.ring = R;
    const rise: number = mt.level + MAP_RADIAL.riseK * R;
    const base: number = t.stalkTop - t.y;
    // (back in the garden's order)
    const placed = kids.map((k, j: number) => ({ rel: k.rel, phi: phi[j], dy: base + rise, i: k.i })).sort((x, y) => x.i - y.i);
    rel.kids = placed.map(({ rel: r, phi: f, dy }) => ({ rel: r, phi: f, dy }));
    for (const pk of rel.kids) {
      const c: number = Math.cos(pk.phi), sn: number = Math.sin(pk.phi);
      const d: number[] = pk.rel.discs;
      for (let i = 0; i < d.length; i += 3) { rel.discs.push(R * c + d[i] * c - d[i + 1] * sn, R * sn + d[i] * sn + d[i + 1] * c, d[i + 2]); }
      rel.top = Math.max(rel.top, pk.dy + pk.rel.top);
    }
    return rel;
  };
  const root: Rel = build(flat.tags[0]);
  // TOP DOWN: the places
  const tags: RadialTag[] = [], notes: RadialNote[] = [];
  const tag: Map<string, RadialTag> = new Map(), note: Map<string, RadialNote> = new Map();
  const notesOf: Map<string, MapNote[]> = new Map();
  for (const n of flat.notes) { const l: MapNote[] = notesOf.get(n.tag) ?? []; l.push(n); notesOf.set(n.tag, l); }
  const b = { x0: Infinity, x1: -Infinity, y0: -mt.knot, y1: -Infinity, z0: Infinity, z1: -Infinity };
  const place = (r: Rel, x: number, y: number, z: number, theta: number, from: number): void => {
    const t: MapTag = r.t, dy: number = y - t.y;
    const out: RadialTag = {
      ...t, kids: [...t.kids], notes: [...t.notes], x, y, z, labelBottom: t.labelBottom + dy, labelTop: t.labelTop + dy, stalkTop: t.stalkTop + dy,
      theta, a0: r.a0, a1: r.a1, s0: r.s0, s1: r.s1, ring: r.ring, from,
    };
    tags.push(out); tag.set(out.ref, out);
    b.x0 = Math.min(b.x0, x - r.own); b.x1 = Math.max(b.x1, x + r.own); b.z0 = Math.min(b.z0, z - r.own); b.z1 = Math.max(b.z1, z + r.own);
    b.y1 = Math.max(b.y1, out.labelTop, out.stalkTop);
    for (const n of notesOf.get(t.ref) ?? []) {
      const rr: number = leafRingR(n.cols, mt);
      const phi: number = theta + (TAU * (n.col + (n.row % 2 === 1 ? 0.5 : 0))) / n.cols;
      const u: RadialNote = { ...n, x: x + rr * Math.cos(phi), y: n.y + dy, z: z + rr * Math.sin(phi), phi, rr };
      notes.push(u); note.set(u.ref, u);
    }
    for (const k of r.kids) {
      const th: number = wrapPi(theta + k.phi);
      place(k.rel, x + r.ring * Math.cos(th), y + k.dy, z + r.ring * Math.sin(th), th, out.stalkTop);
    }
  };
  place(root, 0, 0, 0, (root.a0 + root.a1) / 2, 0);
  return { tags, notes, tag, note, bounds: b, metrics: mt, };
}

/** a file's column: its knot, label box and leaf rings round its axis, from its knot's foot to its stalk top */
export interface RadialColumn { ref: string; x: number; z: number; r: number; y0: number; y1: number }
export function radialColumns(lay: RadialLayout): RadialColumn[] {
  const mt: MapMetrics = lay.metrics;
  const rows: Map<string, number[]> = new Map();
  for (const n of lay.notes) { const r: number[] = rows.get(n.tag) ?? []; r[n.row] = n.cols; rows.set(n.tag, r); }
  return lay.tags.map((t: RadialTag): RadialColumn => ({ ref: t.ref, x: t.x, z: t.z, r: ownRadius(t, rows.get(t.ref) ?? [], mt), y0: t.y - mt.knot, y1: Math.max(t.labelTop, t.stalkTop) }));
}

/** a point of the link from a file's axis (its stalk top) up to the child's knot, at s in [0, 1] */
export function radialLinkAt(p: RadialTag, c: RadialTag, s: number, mt: MapMetrics = MAP_METRICS): [number, number, number] {
  const [u, y] = linkAt(0, c.from, 1, c.y - mt.knot, s);
  return [p.x + (c.x - p.x) * u, y, p.z + (c.z - p.z) * u];
}

/** a shown file's sector seen from its parent's axis: its bearing, and the
    angular hull of its subtree's columns (padded by sep / 2) round it */
export function radialSector(lay: RadialLayout, ref: string): { mid: number; lo: number; hi: number } {
  const t: RadialTag | undefined = lay.tag.get(ref);
  if (t === undefined || t.parent === null) { throw new Error(`mindmap-radial: no shown child file '${ref}' to take the sector of`); }
  const p: RadialTag = lay.tag.get(t.parent) as RadialTag;
  const cols: Map<string, RadialColumn> = new Map(radialColumns(lay).map((c: RadialColumn) => [c.ref, c]));
  let lo: number = 0, hi: number = 0;
  const st: string[] = [ref];
  while (st.length > 0) {
    const r: string = st.pop() as string;
    const c: RadialColumn = cols.get(r) as RadialColumn;
    const x: number = c.x - p.x, z: number = c.z - p.z, q: number = Math.hypot(x, z), rad: number = c.r + lay.metrics.sep / 2;
    const a: number = wrapPi(Math.atan2(z, x) - t.theta), h: number = q > rad ? Math.asin(rad / q) : Math.PI;
    lo = Math.min(lo, a - h); hi = Math.max(hi, a + h);
    st.push(...(lay.tag.get(r) as RadialTag).kids);
  }
  return { mid: t.theta, lo, hi };
}

/** the map's width seen from above (its wider span) */
export function radialWidth(lay: RadialLayout): number {
  return Math.max(lay.bounds.x1 - lay.bounds.x0, lay.bounds.z1 - lay.bounds.z0);
}

/** the longest link: from where it leaves its parent's axis to its child's knot */
export function radialLongestLink(lay: RadialLayout, from?: string): number {
  let l: number = 0;
  for (const t of lay.tags) {
    if (t.parent === null || (from !== undefined && t.parent !== from)) { continue; }
    const p: RadialTag = lay.tag.get(t.parent) as RadialTag;
    l = Math.max(l, Math.hypot(t.x - p.x, t.z - p.z, t.y - lay.metrics.knot - t.from));
  }
  return l;
}

/** THE RADIAL DEFAULT FOLDS: mapFolds' rule, its width the radial map's span
    seen from above; and a file opens only while every link stays within
    `maxLink` (the path and the focus open whatever they cost) */
export function mapFoldsRadial(idx: Map<string, TagInfo>, garden: GardenNode, focus: string | null, budget: number, opts: { maxWidth?: number; maxLink?: number; metrics?: MapMetrics; wedges?: RadialWedges } = {}): Set<string> {
  const mt: MapMetrics = opts.metrics ?? MAP_METRICS;
  const ws: RadialWedges = opts.wedges ?? radialWedges(garden);
  const maxLink: number = opts.maxLink ?? MAP_RADIAL.foldLink;
  const width = (open: Set<string>): number => {
    const lay: RadialLayout = radialLayout(garden, open, mt, ws);
    return radialLongestLink(lay) > maxLink || radialLongestLink(lay, lay.tags[0].ref) > MAP_RADIAL.foldRootLink ? Infinity : radialWidth(lay);
  };
  // (siblings of one shape open together: a balanced garden folds balanced)
  const shape: Map<string, string> = new Map();
  const shapeOf = (r: string): string => {
    const got: string | undefined = shape.get(r);
    if (got !== undefined) { return got; }
    const t: TagInfo = idx.get(r) as TagInfo;
    const k: string = `${t.notes.length}(${t.kids.map(shapeOf).join(',')})`;
    shape.set(r, k);
    return k;
  };
  return mapFolds(idx, focus, budget, { maxWidth: opts.maxWidth ?? MAP_RADIAL.foldWidth, metrics: mt, width, together: shapeOf });
}
