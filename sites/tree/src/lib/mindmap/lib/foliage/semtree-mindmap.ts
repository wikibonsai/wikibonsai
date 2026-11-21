// copied from memory-den src/den/lib/foliage/semtree-mindmap.ts
/**
 * THE MAP VIEW's layout (feat_semtree-mindmap): the semtree as a markmap
 * style mindmap, stood up vertically. The root is the trunk at the bottom,
 * depth goes up, siblings spread sideways. Every index file is a KNOT with
 * its label above it; its own notes are a SPRAY of leaves on the stalk
 * rising from the label (rows in list order, bottom up, left to right);
 * the stalk's top is where its child files' links fan out. A folded file
 * shows no stalk, only its knot and a label with a "+N" count of every
 * note under it.
 *
 * Pure and deterministic: a garden (and which files are open) in, places
 * out, in leaf lengths (a leaf is 1 long). Nothing here knows three.js, a
 * theme, or the screen; semtree-mindmap-view.ts draws it.
 *
 * THE TIDY LAYOUT, non layered (each file's children stand above its own
 * stalk, however tall its spray), after Reingold and Tilford: bottom up,
 * each file's subtree is a CONTOUR (its left and right extent in every
 * slot of height, the knots, labels, sprays and links in it), and its child
 * subtrees are packed side by side as close as their contours allow (`sep`
 * apart), the file centred over its first and last child. Links count in
 * the contour, so no knot, label or leaf of another subtree sits on one.
 *
 * THE SYMMETRY RULE (the user's: a balanced note structure must lay out
 * balanced, mirror symmetric; an unbalanced one may lean): packing left to
 * right leans every small subtree between two big ones to the left, so a
 * balanced garden would lay out lopsided. The layout packs twice, left to
 * right and right to left (the mirrored garden's packing, mirrored back),
 * and takes the mean of the two. Every rule a packing keeps is linear in
 * the places (two boxes at one height at least their half widths and `sep`
 * apart, in the order the tree gives them; a parent at its children's
 * middle), so the mean keeps them all, and the mean of a garden's two
 * packings is exactly the mirror of its mirror's: a garden that reads the
 * same either way round lays out exactly symmetric. A subtree's shape comes
 * from its own files only, so one more note moves its own subtree and only
 * spaces the rest (each other subtree shifts whole).
 *
 * THE COMPACT FOOTPRINT (`labels: 'none'`, feat_flat-2d-drawing): the 2d
 * drawing shows labels on hover beside the knot (the 3d map's rule), so its
 * layout holds no label box: a file is its knot (and a share of a folded
 * bud's "+N", both sides), its spray right over it. Every rule above holds
 * the same; the boxed layout (the default) stays the 3D shapes' input.
 * Its sprays are at most four columns (a very big one a wider block), and
 * the 2d map stands its top-level subjects on an ARCH (feat_wide-trees, archLayout).
 *
 * THE FOLDS (mapFolds): a 10,000 note garden opens readable: round the focus
 * (doiTiers' tiers), the path and the focus open whatever they cost, then
 * the focus's own subtree breadth first, then its kin nearest first, each
 * file opening while the notes and labels it would show fit the budget.
 */
import type { GardenNode } from '../../adapter';
import { doiTiers, type TagInfo, type DoiTier } from './semtree-demo';

/** the map's measures, in leaf lengths */
export interface MapMetrics {
  /** the contour's resolution in height */
  slot: number;
  /** a link's rise, from its parent's stalk top to its child's knot */
  level: number;
  /** the knot's radius */
  knot: number;
  /** the label: its foot over the knot, its height, a character's width, its padding */
  labelLift: number; labelH: number; charW: number; labelPad: number;
  /** the spray: from the label's top to the first row, a row's rise, a leaf's column, a leaf's length */
  sprayGap: number; row: number; col: number; leaf: number;
  /** the least gap between two neighbouring subtrees */
  sep: number;
  /** a link's half width in the contour */
  link: number;
  /** what a file's label costs the fold budget, in notes */
  kidCost: number;
}
export const MAP_METRICS: MapMetrics = {
  slot: 0.1, level: 3.6, knot: 0.3,
  labelLift: 0.4, labelH: 0.8, charW: 0.27, labelPad: 0.5,
  sprayGap: 0.35, row: 1.05, col: 1, leaf: 0.85,
  sep: 0.6, link: 0.14, kidCost: 2,
};

/** a file on the map: its knot at (x, y); its label from labelBottom to
    labelTop, labelW wide; its stalk up to stalkTop, where its children's
    links leave; `hidden` the notes under it when folded */
export interface MapTag {
  ref: string; label: string; parent: string | null; depth: number;
  /** labelW: the box the label holds, one width for every file at its depth
      (the widest name, or knot and count, there), so names of different
      lengths never tip a balanced garden; textW: its own pill's width */
  x: number; y: number; labelW: number; textW: number; labelBottom: number; labelTop: number; stalkTop: number;
  open: boolean; hidden: number;
  /** the child files shown, in list order */
  kids: string[];
  /** the notes shown on its spray, in list order */
  notes: string[];
  /** the spray's rows */
  rows: number;
  /** the top level file this file is under (itself at depth 1), null for the root */
  top: string | null;
}
/** a note's leaf: its base at (x, y), the leaf rising `leaf` above it; row and column on its spray */
export interface MapNote { ref: string; tag: string; x: number; y: number; row: number; col: number; cols: number }
export interface MindmapLayout {
  /** every file shown, root first, parents before children (list order, depth first) */
  tags: MapTag[];
  notes: MapNote[];
  tag: Map<string, MapTag>;
  note: Map<string, MapNote>;
  bounds: { x0: number; x1: number; y0: number; y1: number };
  metrics: MapMetrics;
}

/** a file's label: its name as the demo shows it (no `i.` prefix) */
export const mapLabel = (ref: string): string => ref.replace(/^i\./, '');
/** a folded file's count */
export const foldCount = (hidden: number): string => `+${hidden.toLocaleString('en-US')}`;
/** a label pill's width, its text and padding */
export function mapLabelWidth(text: string, mt: MapMetrics = MAP_METRICS): number {
  return text.length * mt.charW + mt.labelPad;
}
/** a folded file's count badge's width (it sits beside the knot, inside the label's box) */
export function foldCountWidth(hidden: number, mt: MapMetrics = MAP_METRICS): number {
  return foldCount(hidden).length * mt.charW * 0.8 + mt.labelPad * 0.5;
}
/** a spray's columns: up to four notes in one row, then about a square
    (the map stands taller than wide, as a screen is wide but a tree tall),
    never more than `cap` (the 2d map's stacks its rows up) */
export function sprayCols(n: number, cap: number = Infinity, grow: number = 0): number {
  if (!Number.isInteger(n) || n < 0) { throw new Error(`mindmap: a spray needs a whole count of notes (got ${n})`); }
  if (n <= 4) { return n; }
  // (but a very big spray widens past the cap, `grow` of its square, a block not a tower: feat_wide-trees)
  return Math.max(Math.min(cap, Math.ceil(Math.sqrt(n))), Math.ceil(Math.sqrt(n) * grow));
}

function checkMetrics(mt: MapMetrics): void {
  for (const [k, v] of Object.entries(mt)) {
    if (!Number.isFinite(v) || v < 0 || (k !== 'kidCost' && v === 0)) { throw new Error(`mindmap: metric ${k} must be a finite positive number (got ${v})`); }
  }
  if (mt.leaf > mt.row) { throw new Error(`mindmap: a leaf (${mt.leaf}) must fit its row (${mt.row})`); }
}

/** the garden as files: each index file's child files and notes, in list order */
interface Node { ref: string; parent: Node | null; depth: number; kids: Node[]; notes: string[]; total: number }
function readGarden(g: GardenNode): Node {
  if (g === null || g === undefined || typeof g !== 'object') { throw new Error('mindmap: no garden to lay out'); }
  const tagSeen: Set<string> = new Set(), noteSeen: Set<string> = new Set();
  const refOf = (n: GardenNode): string => {
    if (typeof n?.ref !== 'string' || n.ref.length === 0) { throw new Error('mindmap: a garden node has no ref'); }
    if (!Array.isArray(n.children)) { throw new Error(`mindmap: '${n.ref}' has no children list`); }
    return n.ref;
  };
  const visit = (n: GardenNode, parent: Node | null, depth: number): Node => {
    const ref: string = refOf(n);
    if (tagSeen.has(ref)) { throw new Error(`mindmap: the garden holds the index file '${ref}' twice`); }
    tagSeen.add(ref);
    const out: Node = { ref, parent, depth, kids: [], notes: [], total: 0 };
    for (const c of n.children) {
      const r: string = refOf(c);
      if (c.children.length === 0) {
        if (noteSeen.has(r)) { throw new Error(`mindmap: the garden holds the note '${r}' twice`); }
        noteSeen.add(r);
        out.notes.push(r);
        out.total++;
      } else {
        const k: Node = visit(c, out, depth + 1);
        out.kids.push(k);
        out.total += k.total;
      }
    }
    return out;
  };
  refOf(g);
  // (a garden of one note: the note is its own file, as tagIndex reads it)
  if (g.children.length === 0) { return { ref: g.ref, parent: null, depth: 0, kids: [], notes: [g.ref], total: 1 }; }
  return visit(g, null, 0);
}

/** a subtree's contour: its left and right extent in each slot of height
    (slot lo + i), relative to its root's x */
class Contour {
  l: number[] = []; r: number[] = [];
  constructor(public lo: number) {}
  box(s0: number, s1: number, x0: number, x1: number): void {
    if (s0 < this.lo) {
      const k: number = this.lo - s0;
      this.l.unshift(...new Array(k).fill(Infinity)); this.r.unshift(...new Array(k).fill(-Infinity));
      this.lo = s0;
    }
    for (let s = s0; s < s1; s++) {
      const i: number = s - this.lo;
      while (this.l.length <= i) { this.l.push(Infinity); this.r.push(-Infinity); }
      if (x0 < this.l[i]) { this.l[i] = x0; }
      if (x1 > this.r[i]) { this.r[i] = x1; }
    }
  }
  merge(c: Contour, dx: number): void {
    for (let i = 0; i < c.l.length; i++) {
      if (c.l[i] === Infinity) { continue; }
      const s: number = c.lo + i;
      this.box(s, s + 1, c.l[i] + dx, c.r[i] + dx);
    }
  }
}

/** a cubic link from (x0, y0) to (x1, y1), its tangents upright: x and y at t */
export function linkAt(x0: number, y0: number, x1: number, y1: number, t: number): [number, number] {
  const h: number = y1 - y0;
  return [x0 + (x1 - x0) * (3 * t * t - 2 * t * t * t), y0 + h * (1.5 * t - 1.5 * t * t + t * t * t)];
}
/** the link's x at height y (its y rises monotonically in t) */
function linkXAt(x0: number, y0: number, x1: number, y1: number, y: number): number {
  const h: number = y1 - y0;
  const u: number = Math.min(1, Math.max(0, (y - y0) / h));
  let t: number = u;
  for (let k = 0; k < 8; k++) {
    const f: number = 1.5 * t - 1.5 * t * t + t * t * t - u;
    t = Math.min(1, Math.max(0, t - f / (1.5 - 3 * t + 3 * t * t)));
  }
  return x0 + (x1 - x0) * (3 * t * t - 2 * t * t * t);
}

/** each depth's label box: its widest name, or knot and the count it would show folded */
function depthWidths(root: Node, mt: MapMetrics): Map<number, number> {
  const depthW: Map<number, number> = new Map();
  const walk = (n: Node): void => {
    const w: number = Math.max(mapLabelWidth(mapLabel(n.ref), mt), 2 * (mt.knot + 0.1 + foldCountWidth(n.total, mt)));
    depthW.set(n.depth, Math.max(depthW.get(n.depth) ?? 0, w));
    n.kids.forEach(walk);
  };
  walk(root);
  return depthW;
}
/** a garden's label box per depth, root first (what a page laid out alone borrows) */
export function mapDepthWidths(garden: GardenNode, mt: MapMetrics = MAP_METRICS): number[] {
  const m: Map<number, number> = depthWidths(readGarden(garden), mt);
  return Array.from({ length: m.size }, (_: unknown, d: number) => m.get(d) as number);
}
/** how a layout reads its labels: each depth's box (by default the garden's
    own widest); `labels: 'none'` (feat_flat-2d-drawing, the 2d drawing,
    whose labels show on hover beside the knot, as the radial map's
    footprint has none since 4a706b4): a COMPACT footprint, no label box,
    each file only its knot and `MAP_COMPACT.badgeK` of a folded bud's "+N"
    (either side, so a balanced garden stays mirror symmetric), its spray
    right over its knot */
export interface MapLayoutOpts {
  depthW?: ReadonlyArray<number>; labels?: 'box' | 'none';
  /** the compact footprint's (feat_wide-trees): a spray's most columns
      (MAP_COMPACT.cols), and the pane's aspect, w / h, the arch grows toward
      (MAP_COMPACT.aspect) */
  cols?: number; aspect?: number;
  /** the 2d map's shape: 'arch' (archLayout) or 'rows' (compactLayout, the tidy layout's own, the default) */
  layout?: MapShape2d;
  /** compact: a lone child's rise over a file with no notes (the arch's MAP_ARCH.twin; else a level) */
  lone?: number;
}
export type MapShape2d = 'arch' | 'rows';
export const MAP_SHAPES_2D: ReadonlyArray<MapShape2d> = ['arch', 'rows'];
/** THE COMPACT FOOTPRINT: `badgeK`, its room for a folded bud's "+N" badge
    (beside its knot), in shares of the badge's reach, held on both sides; a
    spray's most `cols` (its notes stacked up in rows), but a very big one's
    `grow` of its square root (300 notes eleven across: a block, not a
    tower); the pane's `aspect` when none is given; and the flat drawing's
    `foot` of trunk under the root (feat_wide-trees) */
export const MAP_COMPACT = { badgeK: 0.6, cols: 4, aspect: 1.6, foot: 3, grow: 0.6 };
/** a file's half width in the compact footprint: its knot, or a share of its badge */
export function compactHalf(hidden: number, open: boolean, mt: MapMetrics = MAP_METRICS): number {
  if (open || hidden <= 0) { return mt.knot; }
  return Math.max(mt.knot, MAP_COMPACT.badgeK * (mt.knot * 1.25 + 0.08 + foldCountWidth(hidden, mt)));
}

/** the vertical places of every file (they depend on depth and sprays only) */
interface Place { node: Node; open: boolean; y: number; labelW: number; textW: number; labelBottom: number; labelTop: number; stalkTop: number; rows: number; cols: number; kids: Place[]; hidden: number }

/**
 * THE MAP'S LAYOUT: every shown file and note placed. `open` is the set of
 * files whose children show (null: every file); a file outside it is
 * folded. Throws on a malformed garden, an open file the garden lacks, or a
 * bad metric.
 */
export function mindmapLayout(garden: GardenNode, open: ReadonlySet<string> | null = null, mt: MapMetrics = MAP_METRICS, opts: MapLayoutOpts = {}): MindmapLayout {
  checkMetrics(mt);
  const root: Node = readGarden(garden);
  if (open !== null) {
    const all: Set<string> = new Set();
    const walk = (n: Node): void => { all.add(n.ref); n.kids.forEach(walk); };
    walk(root);
    for (const r of open) { if (!all.has(r)) { throw new Error(`mindmap: the open files name '${r}', which the garden lacks`); } }
  }
  // every file's box at a depth is that depth's widest (its name, or its knot
  // and the count it would show folded), whatever is open
  const depthW: Map<number, number> = depthWidths(root, mt);
  // (a subtree laid out alone takes its garden's widths, so its page matches)
  if (opts.depthW !== undefined) {
    for (const [d, w] of depthW) {
      const g: number | undefined = opts.depthW[d];
      if (g === undefined || !Number.isFinite(g) || g < w) { throw new Error(`mindmap: depth ${d}'s label width ${g} is under its own widest, ${w}`); }
      depthW.set(d, g);
    }
  }
  const compact: boolean = opts.labels === 'none';
  if (compact) {
    if (opts.layout === 'arch') { return archLayout(root, open, mt, opts); }
    return compactLayout(root, open, mt, opts);
  }
  const S = (y: number): number => Math.floor(y / mt.slot + 1e-9);
  const Sup = (y: number): number => Math.ceil(y / mt.slot - 1e-9);
  // top down: heights
  const place = (n: Node, y: number): Place => {
    const isOpen: boolean = open === null || open.has(n.ref);
    const hidden: number = isOpen ? 0 : n.total;
    const labelW: number = compact ? 2 * compactHalf(n.total, isOpen, mt) : depthW.get(n.depth) as number;
    const textW: number = mapLabelWidth(mapLabel(n.ref), mt);
    // (compact: no label's height; the spray starts over the knot)
    const labelBottom: number = compact ? y : y + mt.labelLift, labelTop: number = compact ? y + mt.knot : labelBottom + mt.labelH;
    const cols: number = isOpen ? sprayCols(n.notes.length) : 0;
    const rows: number = cols > 0 ? Math.ceil(n.notes.length / cols) : 0;
    const stalkTop: number = rows > 0 ? labelTop + mt.sprayGap + rows * mt.row : labelTop;
    const p: Place = { node: n, open: isOpen, y, labelW, textW, labelBottom, labelTop, stalkTop, rows, cols, kids: [], hidden };
    if (isOpen) { p.kids = n.kids.map((k: Node) => place(k, stalkTop + mt.level)); }
    return p;
  };
  const top: Place = place(root, 0);
  // the spray's rows: row j's base, and how many leaves it holds (the last, the top, may be short)
  const rowBase = (p: Place, j: number): number => p.labelTop + mt.sprayGap + j * mt.row;
  const rowCount = (p: Place, j: number): number => (j < p.rows - 1 ? p.cols : p.node.notes.length - p.cols * (p.rows - 1));
  /** a file's own boxes in its contour: knot and label, stalk, spray rows */
  const own = (p: Place): Contour => {
    const c: Contour = new Contour(S(p.y - mt.knot));
    const half: number = Math.max(p.labelW / 2, mt.knot);
    c.box(S(p.y - mt.knot), Sup(p.labelTop), -half, half);
    if (p.kids.length > 0 || p.rows > 0) { c.box(S(p.labelTop), Sup(p.stalkTop), -mt.link, mt.link); }
    for (let j = 0; j < p.rows; j++) {
      const w: number = (rowCount(p, j) * mt.col) / 2;
      c.box(S(rowBase(p, j)), Sup(rowBase(p, j) + mt.leaf), -w, w);
    }
    return c;
  };
  /** one packing: each file's x relative to its parent, children packed in
      the given order ('fwd' list order left to right, 'rev' the mirror) */
  const pack = (dir: 'fwd' | 'rev'): Map<Node, number> => {
    const rel: Map<Node, number> = new Map();
    const visit = (p: Place): Contour => {
      const c: Contour = own(p);
      if (p.kids.length === 0) { return c; }
      const kids: Place[] = dir === 'fwd' ? p.kids : [...p.kids].reverse();
      const cs: Contour[] = kids.map(visit);
      const off: number[] = [0];
      const acc: Contour = new Contour(cs[0].lo);
      acc.merge(cs[0], 0);
      for (let k = 1; k < cs.length; k++) {
        const b: Contour = cs[k];
        let shift: number = -Infinity;
        for (let i = 0; i < b.l.length; i++) {
          const ai: number = b.lo + i - acc.lo;
          if (ai < 0 || ai >= acc.r.length || b.l[i] === Infinity || acc.r[ai] === -Infinity) { continue; }
          shift = Math.max(shift, acc.r[ai] - b.l[i]);
        }
        if (shift === -Infinity) { shift = Math.max(...acc.r.filter(Number.isFinite)) - Math.min(...b.l.filter(Number.isFinite)); }
        off.push(shift + mt.sep);
        acc.merge(b, shift + mt.sep);
      }
      const mid: number = (off[0] + off[off.length - 1]) / 2;
      kids.forEach((k: Place, i: number) => {
        const dx: number = off[i] - mid;
        rel.set(k.node, dx);
        c.merge(cs[i], dx);
        // the link from the stalk's top to the child's knot, in every slot it crosses
        const y0: number = p.stalkTop, y1: number = k.y - mt.knot;
        for (let s = S(y0); s < Sup(y1); s++) {
          const xa: number = linkXAt(0, y0, dx, y1, s * mt.slot), xb: number = linkXAt(0, y0, dx, y1, (s + 1) * mt.slot);
          c.box(s, s + 1, Math.min(xa, xb) - mt.link, Math.max(xa, xb) + mt.link);
        }
      });
      return c;
    };
    visit(top);
    return rel;
  };
  const fwd: Map<Node, number> = pack('fwd'), rev: Map<Node, number> = pack('rev');
  // the mean of the two packings, absolute, root on the trunk
  const tags: MapTag[] = [], notes: MapNote[] = [];
  const tag: Map<string, MapTag> = new Map(), note: Map<string, MapNote> = new Map();
  const bounds = { x0: Infinity, x1: -Infinity, y0: -mt.knot, y1: -Infinity };
  const grow = (x0: number, x1: number, y1: number): void => {
    bounds.x0 = Math.min(bounds.x0, x0); bounds.x1 = Math.max(bounds.x1, x1); bounds.y1 = Math.max(bounds.y1, y1);
  };
  const emit = (p: Place, xf: number, xr: number, topRef: string | null): void => {
    const x: number = (xf - xr) / 2;
    const t: MapTag = {
      ref: p.node.ref, label: mapLabel(p.node.ref), parent: p.node.parent?.ref ?? null, depth: p.node.depth,
      x, y: p.y, labelW: p.labelW, textW: p.textW, labelBottom: p.labelBottom, labelTop: p.labelTop, stalkTop: p.stalkTop,
      open: p.open, hidden: p.hidden, kids: p.kids.map((k: Place) => k.node.ref), notes: [], rows: p.rows, top: topRef,
    };
    tags.push(t);
    tag.set(t.ref, t);
    grow(x - Math.max(p.labelW / 2, mt.knot), x + Math.max(p.labelW / 2, mt.knot), p.labelTop);
    if (p.rows > 0) {
      let i: number = 0;
      for (let j = 0; j < p.rows; j++) {
        const m: number = rowCount(p, j);
        for (let c = 0; c < m; c++) {
          const ref: string = p.node.notes[i++];
          const n: MapNote = { ref, tag: t.ref, x: x + (c - (m - 1) / 2) * mt.col, y: rowBase(p, j), row: j, col: c, cols: m };
          notes.push(n); note.set(ref, n); t.notes.push(ref);
        }
        grow(x - (m * mt.col) / 2, x + (m * mt.col) / 2, rowBase(p, j) + mt.leaf);
      }
    }
    for (const k of p.kids) { emit(k, xf + (fwd.get(k.node) as number), xr + (rev.get(k.node) as number), topRef ?? k.node.ref); }
  };
  emit(top, 0, 0, null);
  // (the root has no top file; its children are each their own)
  for (const t of tags) { if (t.depth === 1) { t.top = t.ref; } }
  return { tags, notes, tag, note, bounds, metrics: mt };
}

/**
 * THE COMPACT LAYOUT (`labels: 'none'`, as above: a file is its knot, its
 * spray right over it), built bottom up, each subtree a contour about its own
 * knot; a spray at most `cols` across (a very big one wider, MAP_COMPACT.grow);
 * a fan of children side by side, as the tidy layout packs it (left to right
 * and right to left, the mean, so a balanced fan stays mirror symmetric).
 * The 2d map's 'rows', and each subject of its arch (feat_wide-trees).
 */
function compactLayout(root: Node, open: ReadonlySet<string> | null, mt: MapMetrics, opts: MapLayoutOpts): MindmapLayout {
  const cap: number = opts.cols ?? MAP_COMPACT.cols;
  if (!(cap >= 1)) { throw new Error(`mindmap: a spray needs at least one column (got ${cap})`); }
  const sl: number = mt.slot;
  const S = (y: number): number => Math.floor(y / sl + 1e-9);
  const Sup = (y: number): number => Math.ceil(y / sl - 1e-9);
  const isOpen = (n: Node): boolean => open === null || open.has(n.ref);
  interface Kid { sub: Sub; dx: number; dyS: number }
  interface Sub { node: Node; open: boolean; half: number; rows: number; cols: number; top: number; kids: Kid[]; c: Contour }
  const rowBase = (j: number): number => mt.knot + mt.sprayGap + j * mt.row;
  const rowCount = (b: Sub, j: number): number => (j < b.rows - 1 ? b.cols : b.node.notes.length - b.cols * (b.rows - 1));
  /** src's slots into dst, dx across and ds slots up */
  const mergeAt = (dst: Contour, src: Contour, dx: number, ds: number): void => {
    for (let i = 0; i < src.l.length; i++) { if (src.l[i] !== Infinity) { dst.box(src.lo + i + ds, src.lo + i + ds + 1, src.l[i] + dx, src.r[i] + dx); } }
  };
  const mirror = (c: Contour): Contour => { const o: Contour = new Contour(c.lo); o.l = c.r.map((v: number) => -v); o.r = c.l.map((v: number) => -v); return o; };
  /** a link's boxes, (x0, y0) to (x1, y1) */
  const linkInto = (c: Contour, x0: number, y0: number, x1: number, y1: number): void => {
    for (let s = S(y0); s < Sup(y1); s++) {
      const xa: number = linkXAt(x0, y0, x1, y1, s * sl), xb: number = linkXAt(x0, y0, x1, y1, (s + 1) * sl);
      c.box(s, s + 1, Math.min(xa, xb) - mt.link, Math.max(xa, xb) + mt.link);
    }
  };
  /** a row of contours packed left to right, centred: each one's offset */
  const packRow = (cs: Contour[]): number[] => {
    const off: number[] = [0];
    const acc: Contour = new Contour(cs[0].lo);
    acc.merge(cs[0], 0);
    for (let k = 1; k < cs.length; k++) {
      const b: Contour = cs[k];
      let shift: number = -Infinity;
      for (let i = 0; i < b.l.length; i++) {
        const ai: number = b.lo + i - acc.lo;
        if (ai < 0 || ai >= acc.r.length || b.l[i] === Infinity || acc.r[ai] === -Infinity) { continue; }
        shift = Math.max(shift, acc.r[ai] - b.l[i]);
      }
      if (shift === -Infinity) { shift = Math.max(...acc.r.filter(Number.isFinite)) - Math.min(...b.l.filter(Number.isFinite)); }
      off.push(shift + mt.sep);
      acc.merge(b, shift + mt.sep);
    }
    const mid: number = (off[0] + off[off.length - 1]) / 2;
    return off.map((o: number) => o - mid);
  };
  const shifted = (c: Contour, ds: number): Contour => { const o: Contour = new Contour(c.lo + ds); o.l = c.l.slice(); o.r = c.r.slice(); return o; };

  const build = (n: Node): Sub => {
    const op: boolean = isOpen(n);
    const half: number = compactHalf(n.total, op, mt);
    const cols: number = op ? sprayCols(n.notes.length, cap, MAP_COMPACT.grow) : 0;
    const rows: number = cols > 0 ? Math.ceil(n.notes.length / cols) : 0;
    const top0: number = rows > 0 ? mt.knot + mt.sprayGap + rows * mt.row : mt.knot;
    const showKids: boolean = op && n.kids.length > 0;
    const own = (top: number): Contour => {
      const c: Contour = new Contour(S(-mt.knot));
      c.box(S(-mt.knot), Sup(mt.knot), -half, half);
      if (showKids || rows > 0) { c.box(S(mt.knot), Sup(top), -mt.link, mt.link); }
      const b: Sub = { node: n, open: op, half, rows, cols, top, kids: [], c };
      for (let j = 0; j < rows; j++) { const w: number = (rowCount(b, j) * mt.col) / 2; c.box(S(rowBase(j)), Sup(rowBase(j) + mt.leaf), -w, w); }
      return c;
    };
    if (!showKids) { return { node: n, open: op, half, rows, cols, top: top0, kids: [], c: own(top0) }; }
    const subs: Sub[] = n.kids.map(build);
    // SIDE BY SIDE: every child a level over the stalk's top
    const sideBySide = (): Sub => {
      // (a lone child over a file with no notes, `lone` asks: close up its stem, an index file and its concept as one limb)
      const dyS: number = Sup(top0 + (opts.lone !== undefined && subs.length === 1 && rows === 0 ? opts.lone : mt.level));
      const cs: Contour[] = subs.map((b: Sub) => shifted(b.c, dyS));
      const f: number[] = packRow(cs);
      const r: number[] = packRow([...cs].reverse().map(mirror)).reverse();
      const c: Contour = own(top0);
      const kids: Kid[] = subs.map((b: Sub, i: number): Kid => {
        const dx: number = (f[i] - r[i]) / 2;
        mergeAt(c, b.c, dx, dyS);
        linkInto(c, 0, top0, dx, dyS * sl - mt.knot);
        return { sub: b, dx, dyS };
      });
      return { node: n, open: op, half, rows, cols, top: top0, kids, c };
    };
    return sideBySide();
  };
  const top: Sub = build(root);
  // top down: places, root on the trunk
  const tags: MapTag[] = [], notes: MapNote[] = [];
  const tag: Map<string, MapTag> = new Map(), note: Map<string, MapNote> = new Map();
  const bounds = { x0: Infinity, x1: -Infinity, y0: -mt.knot, y1: -Infinity };
  const grow = (x0: number, x1: number, y1: number): void => { bounds.x0 = Math.min(bounds.x0, x0); bounds.x1 = Math.max(bounds.x1, x1); bounds.y1 = Math.max(bounds.y1, y1); };
  const emit = (b: Sub, x: number, y: number, topRef: string | null): void => {
    const t: MapTag = {
      ref: b.node.ref, label: mapLabel(b.node.ref), parent: b.node.parent?.ref ?? null, depth: b.node.depth,
      x, y, labelW: 2 * b.half, textW: mapLabelWidth(mapLabel(b.node.ref), mt), labelBottom: y, labelTop: y + mt.knot, stalkTop: y + b.top,
      open: b.open, hidden: b.open ? 0 : b.node.total, kids: b.kids.map((k: Kid) => k.sub.node.ref), notes: [], rows: b.rows, top: topRef,
    };
    tags.push(t); tag.set(t.ref, t);
    grow(x - Math.max(b.half, mt.knot), x + Math.max(b.half, mt.knot), y + mt.knot);
    let i: number = 0;
    for (let j = 0; j < b.rows; j++) {
      const m: number = rowCount(b, j);
      for (let c = 0; c < m; c++) {
        const ref: string = b.node.notes[i++];
        const nn: MapNote = { ref, tag: t.ref, x: x + (c - (m - 1) / 2) * mt.col, y: y + rowBase(j), row: j, col: c, cols: m };
        notes.push(nn); note.set(ref, nn); t.notes.push(ref);
      }
      grow(x - (m * mt.col) / 2, x + (m * mt.col) / 2, y + rowBase(j) + mt.leaf);
    }
    for (const k of b.kids) { emit(k.sub, x + k.dx, y + k.dyS * sl, topRef ?? k.sub.node.ref); }
  };
  emit(top, 0, 0, null);
  for (const t of tags) { if (t.depth === 1) { t.top = t.ref; } }
  return { tags, notes, tag, note, bounds, metrics: mt };
}

/** THE ARCH's measures, in leaf lengths (feat_wide-trees): each trunk file's
    rise (and, up a subject, a lone file's over its parent: `twin`), the least rise from the centre's stalk top to the lowest subject's
    knot, and the drops tried between neighbouring subjects' bases (the one
    the pane holds largest is drawn) */
export const MAP_ARCH = { twin: 0.9, trunk: 2.6, rise: 3.6, drops: [0, 1, 2, 3, 4, 5, 6.5, 8, 10, 12, 15, 18, 22, 27, 33, 40, 50, 62] };

/**
 * THE ARCH (feat_wide-trees, the user's: "upright subjects on an arch"):
 * the root on its trunk, each lone open file over it, up to the CENTRE (the
 * trunk's top); each TOP-LEVEL SUBJECT (the centre's children) laid out
 * upright, the tidy rows layout's own (vertical stems, level rows, sprays at
 * most `cols` across); the subjects' bases on an ARCH round the trunk's top:
 * in list order left to right, the middle highest, each further out a drop
 * lower, so the fan curls up instead of spreading flat. Packed from the
 * middle out by their contours, a lower outer subject tucks under the edge
 * of the higher inner one (where the width is saved); the two sides alike
 * (from the ends inward, so a balanced garden stays mirror symmetric),
 * pushed apart evenly where they meet. Only the trunk's links to the
 * subjects slant, each a markmap link from the centre's stalk top up to its
 * subject's knot. The drop is the one, of MAP_ARCH.drops, the pane holds
 * largest. Nothing below the root.
 */
function archLayout(root: Node, open: ReadonlySet<string> | null, mt: MapMetrics, opts: MapLayoutOpts, nest: number = 0): MindmapLayout {
  const cap: number = opts.cols ?? MAP_COMPACT.cols;
  const A: number = opts.aspect !== undefined && Number.isFinite(opts.aspect) && opts.aspect > 0 ? opts.aspect : MAP_COMPACT.aspect;
  const isOpen = (n: Node): boolean => open === null || open.has(n.ref);
  const chain: Node[] = [root];
  let C: Node = root;
  while (isOpen(C) && C.kids.length === 1 && C.notes.length === 0 && isOpen(C.kids[0])) { C = C.kids[0]; chain.push(C); }
  const subs: Node[] = isOpen(C) ? C.kids : [];
  const sl: number = mt.slot;
  const S = (y: number): number => Math.floor(y / sl + 1e-9);
  const Sup = (y: number): number => Math.ceil(y / sl - 1e-9);
  // the centre: its knot and its spray up its stalk, as the rows lay it
  // (one level down, a subject's own lone files close up its limb)
  const cy: number = (chain.length - 1) * (nest > 0 ? MAP_ARCH.twin : MAP_ARCH.trunk);
  const cCols: number = isOpen(C) ? sprayCols(C.notes.length, cap, MAP_COMPACT.grow) : 0;
  const cRows: number = cCols > 0 ? Math.ceil(C.notes.length / cCols) : 0;
  const cTop: number = cRows > 0 ? mt.knot + mt.sprayGap + cRows * mt.row : mt.knot;
  const cHalf: number = compactHalf(C.total, isOpen(C), mt);
  // each subject upright, its knot at (0, 0), and its contour
  // (a subject itself too wide for the pane, its children many: an arch of its own, one level down only)
  const needOf = (l: MindmapLayout): number => Math.max(l.bounds.x1 - l.bounds.x0, (l.bounds.y1 - l.bounds.y0) * A);
  const lays: MindmapLayout[] = subs.map((s: Node) => {
    const rows: MindmapLayout = compactLayout(s, open, mt, { ...opts, lone: MAP_ARCH.twin });
    if (nest > 0 || rows.bounds.x1 - rows.bounds.x0 <= A * (rows.bounds.y1 - rows.bounds.y0)) { return rows; }
    const ar: MindmapLayout = archLayout(s, open, mt, opts, nest + 1);
    return needOf(ar) < needOf(rows) - 1e-9 ? ar : rows;
  });
  const contourOf = (l: MindmapLayout): Contour => {
    const c: Contour = new Contour(S(-mt.knot));
    for (const t of l.tags) {
      const h: number = Math.max(t.labelW / 2, mt.knot);
      c.box(S(t.y - mt.knot), Sup(t.labelTop), t.x - h, t.x + h);
      if (t.stalkTop > t.labelTop) { c.box(S(t.labelTop), Sup(t.stalkTop), t.x - mt.link, t.x + mt.link); }
      const p: MapTag | undefined = t.parent !== null ? l.tag.get(t.parent) : undefined;
      if (p !== undefined) {
        const y0: number = p.stalkTop, y1: number = t.y - mt.knot;
        for (let s = S(y0); s < Sup(y1); s++) {
          const xa: number = linkXAt(p.x, y0, t.x, y1, s * sl), xb: number = linkXAt(p.x, y0, t.x, y1, (s + 1) * sl);
          c.box(s, s + 1, Math.min(xa, xb) - mt.link, Math.max(xa, xb) + mt.link);
        }
      }
    }
    for (const n of l.notes) { c.box(S(n.y), Sup(n.y + mt.leaf), n.x - mt.col / 2, n.x + mt.col / 2); }
    return c;
  };
  const cs: Contour[] = lays.map(contourOf);
  const mirrorC = (c: Contour): Contour => { const o: Contour = new Contour(c.lo); o.l = c.r.map((v: number) => -v); o.r = c.l.map((v: number) => -v); return o; };
  /** the centre's own contour, its stalk to the top */
  const own: Contour = new Contour(S(cy - mt.knot));
  own.box(S(cy - mt.knot), Sup(cy + mt.knot), -cHalf, cHalf);
  if (cRows > 0 || subs.length > 0) { own.box(S(cy + mt.knot), Sup(cy + cTop), -mt.link, mt.link); }
  for (let j = 0; j < cRows; j++) {
    const w: number = ((j < cRows - 1 ? cCols : C.notes.length - cCols * (cRows - 1)) * mt.col) / 2;
    const yb: number = cy + mt.knot + mt.sprayGap + j * mt.row;
    own.box(S(yb), Sup(yb + mt.leaf), -w, w);
  }
  const n: number = subs.length;
  const mid: number = (n - 1) / 2;
  /** the arch at a drop d: each subject's base (its knot's height, in slots) and its x */
  const arch = (d: number): { base: number[]; x: number[] } => {
    const ring: number[] = subs.map((_: Node, i: number) => (n % 2 === 1 ? Math.abs(i - mid) : i < n / 2 ? n / 2 - 1 - i : i - n / 2));
    const most: number = Math.max(0, ...ring);
    const base: number[] = ring.map((r: number) => Sup(cy + cTop + MAP_ARCH.rise + (most - r) * d));
    const x: number[] = new Array(n).fill(0);
    /** one side, inner first, packed outward to the right (the left mirrored in and out) */
    const side = (idx: number[], left: boolean): Contour => {
      // (acc: what a subject packs against, links and all; firm: what a link must clear, the links all leaving one point and never crossing, in order)
      const acc: Contour = new Contour(own.lo); acc.merge(left ? mirrorC(own) : own, 0);
      const firm: Contour = new Contour(own.lo); firm.merge(left ? mirrorC(own) : own, 0);
      const solid: Contour = new Contour(own.lo);
      let last: number = n % 2 === 1 ? 0 : -Infinity;
      if (n % 2 === 1) { const c: Contour = cs[Math.round(mid)]; const sh: Contour = new Contour(c.lo + base[Math.round(mid)]); sh.l = c.l.slice(); sh.r = c.r.slice(); acc.merge(left ? mirrorC(sh) : sh, 0); firm.merge(left ? mirrorC(sh) : sh, 0);
        // (and its link, straight up the trunk's line from the centre's stalk top)
        acc.box(S(cy + cTop), Sup(base[Math.round(mid)] * sl - mt.knot), -mt.link, mt.link);
      }
      for (const i of idx) {
        const c0: Contour = left ? mirrorC(cs[i]) : cs[i];
        const c: Contour = new Contour(c0.lo + base[i]); c.l = c0.l.slice(); c.r = c0.r.slice();
        let off: number = -Infinity;
        for (let k = 0; k < c.l.length; k++) {
          const ai: number = c.lo + k - acc.lo;
          if (c.l[k] === Infinity || ai < 0 || ai >= acc.l.length || acc.l[ai] === Infinity) { continue; }
          off = Math.max(off, acc.r[ai] - c.l[k] + mt.sep);
        }
        // (its link, from the centre's stalk top up to its knot, clear of what is packed: pushed out a little at a time)
        const y0: number = cy + cTop, y1: number = base[i] * sl - mt.knot;
        const linkMeets = (o: number): boolean => {
          for (let s = S(y0) + 1; s < Sup(y1); s++) {
            const ai: number = s - firm.lo;
            if (ai < 0 || ai >= firm.l.length || firm.l[ai] === Infinity) { continue; }
            const xa: number = linkXAt(0, y0, o, y1, s * sl), xb: number = linkXAt(0, y0, o, y1, (s + 1) * sl);
            if (Math.min(xa, xb) - mt.link < firm.r[ai] + mt.sep * 0.5 && Math.max(xa, xb) + mt.link > firm.l[ai] - mt.sep * 0.5) { return true; }
          }
          return false;
        };
        // (its knot past its inner neighbour's, so the subjects read in list order)
        off = Math.max(off, mt.knot + mt.sep, last + 2 * mt.knot + mt.sep);
        for (let it = 0; it < 400 && linkMeets(off); it++) { off += mt.sep / 2; }
        x[i] = left ? -off : off;
        last = off;
        acc.merge(c, off); solid.merge(c, off); firm.merge(c, off);
        for (let s = S(y0); s < Sup(y1); s++) {
          const xa: number = linkXAt(0, y0, off, y1, s * sl), xb: number = linkXAt(0, y0, off, y1, (s + 1) * sl);
          if (s > S(y0) + 1) { acc.box(s, s + 1, Math.min(xa, xb) - mt.link, Math.max(xa, xb) + mt.link); }
        }
      }
      return solid;
    };
    const right: number[] = [], leftIdx: number[] = [];
    for (let i = 0; i < n; i++) { if (i > mid) { right.push(i); } else if (i < mid) { leftIdx.unshift(i); } }
    const R: Contour = side(right, false), L: Contour = side(leftIdx, true);
    // (the two sides pushed apart alike where they meet: L is the left's mirror)
    let push: number = 0;
    for (let k = 0; k < R.l.length; k++) {
      const ai: number = R.lo + k - L.lo;
      if (R.l[k] === Infinity || ai < 0 || ai >= L.l.length || L.l[ai] === Infinity) { continue; }
      push = Math.max(push, -L.l[ai] - R.l[k] + mt.sep);
    }
    if (push > 0) { for (let i = 0; i < n; i++) { if (i > mid) { x[i] += push / 2; } else if (i < mid) { x[i] -= push / 2; } } }
    return { base, x };
  };
  /** the whole layout for an arch */
  const emit = (a: { base: number[]; x: number[] }): MindmapLayout => {
    const tags: MapTag[] = [], notes: MapNote[] = [];
    const tag: Map<string, MapTag> = new Map(), note: Map<string, MapNote> = new Map();
    const bounds = { x0: Infinity, x1: -Infinity, y0: -mt.knot, y1: -Infinity };
    const grow = (x0: number, x1: number, y1: number): void => { bounds.x0 = Math.min(bounds.x0, x0); bounds.x1 = Math.max(bounds.x1, x1); bounds.y1 = Math.max(bounds.y1, y1); };
    chain.forEach((c: Node, i: number) => {
      const y: number = chain.length > 1 ? (i * cy) / (chain.length - 1) : 0, isC: boolean = c === C;
      const op: boolean = isOpen(c), half: number = compactHalf(c.total, op, mt);
      const t: MapTag = {
        ref: c.ref, label: mapLabel(c.ref), parent: c.parent?.ref ?? null, depth: c.depth,
        x: 0, y, labelW: 2 * half, textW: mapLabelWidth(mapLabel(c.ref), mt), labelBottom: y, labelTop: y + mt.knot, stalkTop: isC ? y + cTop : y + mt.knot,
        open: op, hidden: op ? 0 : c.total, kids: isC ? subs.map((s: Node) => s.ref) : (op ? c.kids.map((k: Node) => k.ref) : []), notes: [], rows: isC ? cRows : 0, top: null,
      };
      tags.push(t); tag.set(t.ref, t);
      grow(-Math.max(half, mt.knot), Math.max(half, mt.knot), y + mt.knot);
      if (isC) {
        let ni: number = 0;
        for (let j = 0; j < cRows; j++) {
          const cnt: number = j < cRows - 1 ? cCols : C.notes.length - cCols * (cRows - 1), yb: number = y + mt.knot + mt.sprayGap + j * mt.row;
          for (let k = 0; k < cnt; k++) {
            const ref: string = C.notes[ni++];
            const nn: MapNote = { ref, tag: C.ref, x: (k - (cnt - 1) / 2) * mt.col, y: yb, row: j, col: k, cols: cnt };
            notes.push(nn); note.set(ref, nn); t.notes.push(ref);
          }
          grow((-cnt * mt.col) / 2, (cnt * mt.col) / 2, yb + mt.leaf);
        }
      }
    });
    lays.forEach((l: MindmapLayout, i: number) => {
      const dx: number = a.x[i], dy: number = a.base[i] * sl;
      for (const t0 of l.tags) {
        const t: MapTag = { ...t0, kids: [...t0.kids], notes: [...t0.notes], x: t0.x + dx, y: t0.y + dy, labelBottom: t0.labelBottom + dy, labelTop: t0.labelTop + dy, stalkTop: t0.stalkTop + dy };
        tags.push(t); tag.set(t.ref, t);
        grow(t.x - Math.max(t.labelW / 2, mt.knot), t.x + Math.max(t.labelW / 2, mt.knot), t.labelTop);
      }
      for (const n0 of l.notes) {
        const nn: MapNote = { ...n0, x: n0.x + dx, y: n0.y + dy };
        notes.push(nn); note.set(nn.ref, nn);
        grow(nn.x - mt.col / 2, nn.x + mt.col / 2, nn.y + mt.leaf);
      }
    });
    // (each file's top level file: the depth 1 one over it)
    for (const t of tags) { let u: MapTag = t; while (u.depth > 1 && u.parent !== null && tag.has(u.parent)) { u = tag.get(u.parent) as MapTag; } t.top = t.depth === 0 ? null : u.ref; }
    return { tags, notes, tag, note, bounds, metrics: mt };
  };
  if (n === 0) { return emit({ base: [], x: [] }); }
  // (the drop the pane holds largest, of those no wider than the pane; else the narrowest; the flat trunk's foot counted)
  const foot: number = nest > 0 ? 0 : MAP_COMPACT.foot;
  const need = (l: MindmapLayout): number => Math.max(l.bounds.x1 - l.bounds.x0, (l.bounds.y1 - Math.min(l.bounds.y0, -foot)) * A);
  const aspect = (l: MindmapLayout): number => (l.bounds.x1 - l.bounds.x0) / (l.bounds.y1 - Math.min(l.bounds.y0, -foot));
  const fits = (l: MindmapLayout): boolean => aspect(l) <= A * 1.005;
  let best: MindmapLayout | null = null, bestD: number = 0;
  const better = (l: MindmapLayout, b: MindmapLayout | null): boolean => b === null || (fits(l) && !fits(b)) || (fits(l) === fits(b) && (fits(l) ? need(l) < need(b) * 0.995 : aspect(l) < aspect(b) - 1e-9));
  for (const d of MAP_ARCH.drops) {
    const l: MindmapLayout = emit(arch(d));
    if (better(l, best)) { best = l; bestD = d; }
  }
  // (the least drop that fits: between the drop chosen and the one under it, which did not)
  const i: number = MAP_ARCH.drops.indexOf(bestD);
  if (best !== null && fits(best) && i > 0) {
    let lo: number = MAP_ARCH.drops[i - 1], hi: number = bestD;
    for (let it = 0; it < 6; it++) {
      const md: number = (lo + hi) / 2, l: MindmapLayout = emit(arch(md));
      if (fits(l)) { hi = md; if (better(l, best)) { best = l; } } else { lo = md; }
    }
  }
  return best as MindmapLayout;
}

/** the boxes no two of which may overlap: each file's knot and label, each note's leaf */
export interface MapBox { kind: 'tag' | 'note'; ref: string; x0: number; x1: number; y0: number; y1: number }
export function mapBoxes(lay: MindmapLayout): MapBox[] {
  const mt: MapMetrics = lay.metrics;
  const out: MapBox[] = [];
  for (const t of lay.tags) {
    const h: number = Math.max(t.labelW / 2, mt.knot);
    out.push({ kind: 'tag', ref: t.ref, x0: t.x - h, x1: t.x + h, y0: t.y - mt.knot, y1: t.labelTop });
  }
  for (const n of lay.notes) {
    out.push({ kind: 'note', ref: n.ref, x0: n.x - mt.col * 0.45, x1: n.x + mt.col * 0.45, y0: n.y, y1: n.y + mt.leaf });
  }
  return out;
}

/** each link from a file's stalk top to a child's knot, as points every
    tenth of its run, that lie inside a box other than its two ends' */
export function mapLinkHits(lay: MindmapLayout, steps: number = 24): string[] {
  const mt: MapMetrics = lay.metrics;
  const boxes: MapBox[] = mapBoxes(lay);
  const cell: number = 4;
  const grid: Map<string, MapBox[]> = new Map();
  for (const b of boxes) {
    for (let cx = Math.floor(b.x0 / cell); cx <= Math.floor(b.x1 / cell); cx++) {
      for (let cy = Math.floor(b.y0 / cell); cy <= Math.floor(b.y1 / cell); cy++) {
        const k: string = `${cx},${cy}`;
        const l: MapBox[] | undefined = grid.get(k);
        if (l === undefined) { grid.set(k, [b]); } else { l.push(b); }
      }
    }
  }
  const hits: string[] = [];
  for (const t of lay.tags) {
    for (const k of t.kids) {
      const c: MapTag = lay.tag.get(k) as MapTag;
      for (let s = 1; s < steps; s++) {
        const [x, y] = linkAt(t.x, t.stalkTop, c.x, c.y - mt.knot, s / steps);
        for (const b of grid.get(`${Math.floor(x / cell)},${Math.floor(y / cell)}`) ?? []) {
          if (b.kind === 'tag' && (b.ref === t.ref || b.ref === k)) { continue; }
          if (x > b.x0 + 1e-6 && x < b.x1 - 1e-6 && y > b.y0 + 1e-6 && y < b.y1 - 1e-6) { hits.push(`${t.ref} -> ${k} through ${b.kind} ${b.ref}`); break; }
        }
      }
    }
  }
  return hits;
}

/** the garden read right to left: every child list reversed */
export function mirrorGarden(g: GardenNode): GardenNode {
  return { ...g, ref: g.ref, children: [...g.children].reverse().map(mirrorGarden) };
}

/** the widest a default fold lets the map grow, in leaf lengths (a screen's
    width of labels and leaves still big enough to read) */
export const MAP_FOLD_WIDTH: number = 64;

/** the garden a tag index describes (each file's notes, then its child files) */
function gardenOfIndex(idx: Map<string, TagInfo>, root: TagInfo): GardenNode {
  const build = (t: TagInfo): GardenNode => ({
    ref: t.ref,
    children: [...t.notes.map((n: string): GardenNode => ({ ref: n, children: [] })), ...t.kids.map((k: string) => build(idx.get(k) as TagInfo))],
  });
  return build(root);
}

/**
 * THE DEFAULT FOLDS: which files open round `focus` (null: the root) for a
 * map of at most `budget` notes (a file's label costs kidCost notes) and at
 * most `maxWidth` leaf lengths across. The path from the root and the focus
 * always open; then the focus's subtree, breadth first in list order; then
 * the kin doiTiers keeps near, nearest first, each only under an open parent
 * and only while the notes and the width still fit; a far file stays folded.
 */
export function mapFolds(idx: Map<string, TagInfo>, focus: string | null, budget: number, opts: { maxWidth?: number; metrics?: MapMetrics; width?: (open: Set<string>) => number; together?: (ref: string) => string; aspect?: { of: (open: Set<string>) => number; max: number } } = {}): Set<string> {
  const mt: MapMetrics = opts.metrics ?? MAP_METRICS;
  const maxWidth: number = opts.maxWidth ?? MAP_FOLD_WIDTH;
  if (!Number.isFinite(budget) || budget < 0) { throw new Error(`mindmap: the fold budget must be a finite count >= 0 (got ${budget})`); }
  if (!Number.isFinite(maxWidth) || maxWidth <= 0) { throw new Error(`mindmap: the fold width must be a positive length (got ${maxWidth})`); }
  const root: TagInfo | undefined = [...idx.values()].find((t: TagInfo) => t.parent === null);
  if (root === undefined) { throw new Error('mindmap: the tag index has no root'); }
  if (focus !== null && !idx.has(focus)) { throw new Error(`mindmap: no index file '${focus}' to fold round`); }
  const f: string = focus ?? root.ref;
  const tiers: Map<string, DoiTier> = doiTiers(idx, focus, budget);
  const cost = (t: TagInfo): number => t.notes.length + mt.kidCost * t.kids.length;
  const open: Set<string> = new Set();
  let spent: number = 0;
  const path: string[] = [];
  for (let c: string | null = f; c !== null; c = idx.get(c)?.parent ?? null) { path.unshift(c); }
  for (const p of path) { open.add(p); spent += cost(idx.get(p) as TagInfo); }
  // distance from the focus through the tree, and its own subtree
  const inFocus: Set<string> = new Set();
  const stack: string[] = [f];
  while (stack.length > 0) { const t: string = stack.pop() as string; inFocus.add(t); stack.push(...(idx.get(t)?.kids ?? [])); }
  const fDepth: number = (idx.get(f) as TagInfo).depth;
  const order: Map<string, number> = new Map([...idx.keys()].map((k: string, i: number) => [k, i]));
  const lca = (t: TagInfo): number => {
    let a: string | null = t.parent;
    while (a !== null && !path.includes(a)) { a = idx.get(a)?.parent ?? null; }
    return a === null ? 0 : (idx.get(a) as TagInfo).depth;
  };
  const rank: Array<{ t: TagInfo; k: [number, number, number] }> = [];
  for (const t of idx.values()) {
    if (open.has(t.ref)) { continue; }
    const tier: DoiTier = tiers.get(t.ref) ?? 'far';
    if (tier === 'far') { continue; }
    rank.push({ t, k: inFocus.has(t.ref) ? [0, t.depth - fDepth, order.get(t.ref) as number] : [1, t.depth + fDepth - 2 * lca(t), order.get(t.ref) as number] });
  }
  rank.sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2]);
  // (opening a file only ever widens the map, so each is tried once, laid out)
  const garden: GardenNode = gardenOfIndex(idx, root);
  // (a shape of the map measures its own width: the 3D map its widest page)
  const width = (): number => {
    if (opts.width !== undefined) { return opts.width(open); }
    const b = mindmapLayout(garden, open, mt).bounds;
    return b.x1 - b.x0;
  };
  // (TOGETHER, when asked: siblings of one key open as one, or stay folded
  // as one, so equal siblings fold alike and a balanced garden stays
  // balanced; and so do COUSINS (feat_semtree-plugin): files of one key,
  // equally far from the focus, under open parents of one key, so a budget
  // spent before the last of them leaves none open rather than the first)
  const tried: Set<string> = new Set();
  // (THE PANE, feat_map-labels: a fold that leaves the fitted map wider than
  // `aspect.max` is undone, unless it makes it no wider than it was)
  let asp: number = opts.aspect !== undefined ? opts.aspect.of(open) : 0;
  const rankOf: Map<string, [number, number, number]> = new Map(rank.map((x) => [x.t.ref, x.k]));
  for (const { t, k } of rank) {
    if (t.parent === null || !open.has(t.parent) || tried.has(t.ref)) { continue; }
    const together: ((r: string) => string) | undefined = opts.together;
    const key: string | null = together !== undefined ? together(t.ref) : null;
    const pkey: string | null = together !== undefined ? together(t.parent) : null;
    const alike = (x: TagInfo): boolean => {
      const xk: [number, number, number] = rankOf.get(x.ref) as [number, number, number];
      return x.parent !== null && open.has(x.parent) && !open.has(x.ref) && !tried.has(x.ref) && xk[0] === k[0] && xk[1] === k[1]
        && (together as (r: string) => string)(x.ref) === key && (x.parent === t.parent || (together as (r: string) => string)(x.parent) === pkey);
    };
    const group: TagInfo[] = key === null ? [t] : rank.map((x) => x.t).filter(alike);
    for (const x of group) { tried.add(x.ref); }
    const c: number = group.reduce((a: number, x: TagInfo) => a + cost(x), 0);
    if (spent + c > budget) { continue; }
    for (const x of group) { open.add(x.ref); }
    if (width() > maxWidth) { for (const x of group) { open.delete(x.ref); } continue; }
    if (opts.aspect !== undefined) {
      const a: number = opts.aspect.of(open);
      if (a > opts.aspect.max && a > asp + 1e-9) { for (const x of group) { open.delete(x.ref); } continue; }
      asp = a;
    }
    spent += c;
  }
  return open;
}

/** one item's move in a fold: from (x, y, scale) to (x, y, scale) */
export interface MapTweenItem { id: string; kind: 'tag' | 'note'; from: [number, number, number]; to: [number, number, number] }

/**
 * THE FOLD TWEEN's plan between two layouts of one garden: an item in both
 * moves from its old place to its new one; an item that appears grows out
 * of its nearest ancestor the old layout showed (from scale 0 at its knot);
 * an item that goes shrinks into its nearest ancestor the new layout shows.
 */
export function foldTween(before: MindmapLayout | null, after: MindmapLayout): MapTweenItem[] {
  const out: MapTweenItem[] = [];
  const knot = (lay: MindmapLayout | null, start: string | null): [number, number, number] => {
    for (let c: string | null = start; c !== null; c = (after.tag.get(c) ?? before?.tag.get(c))?.parent ?? null) {
      const t: MapTag | undefined = lay?.tag.get(c);
      if (t !== undefined) { return [t.x, t.y, 0]; }
    }
    const r: MapTag = (lay ?? after).tags[0];
    return [r.x, r.y, 0];
  };
  for (const t of after.tags) {
    const b: MapTag | undefined = before?.tag.get(t.ref);
    out.push({ id: t.ref, kind: 'tag', from: b !== undefined ? [b.x, b.y, 1] : knot(before, t.parent), to: [t.x, t.y, 1] });
  }
  for (const n of after.notes) {
    const b: MapNote | undefined = before?.note.get(n.ref);
    out.push({ id: n.ref, kind: 'note', from: b !== undefined ? [b.x, b.y, 1] : knot(before, n.tag), to: [n.x, n.y, 1] });
  }
  if (before !== null) {
    for (const t of before.tags) { if (!after.tag.has(t.ref)) { out.push({ id: t.ref, kind: 'tag', from: [t.x, t.y, 1], to: knot(after, t.parent) }); } }
    for (const n of before.notes) { if (!after.note.has(n.ref)) { out.push({ id: n.ref, kind: 'note', from: [n.x, n.y, 1], to: knot(after, n.tag) }); } }
  }
  return out;
}
