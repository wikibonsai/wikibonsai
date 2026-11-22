// copied from memory-den src/den/lib/foliage/semtree-mindmap-labels.ts
/**
 * THE MAP'S LABEL RULE, one for the 2D and 3D maps (the user's: "have the
 * same label behavior in 2d and 3d modes (so no labels by default and show
 * labels or preview on hover)"): the radial tree's rule (feat_den-radial-map,
 * 4bb6572: hover only, at every level), lifted out of semtree-mindmap-view.ts
 * so the flat drawing (semtree-flatmap*.ts) reads the very same one.
 *
 *  - a file's label shows while the pointer is over it (the trunk's too) or
 *    over one of its leaves; a hovered leaf shows its own note's label too
 *  - a folded file's "+N" badge is no label: it always shows
 *  - a label fades in or out over MAP_LABEL_FADE ms (at once under reduced
 *    motion)
 *
 * ONE KIND OF LABEL (feat_map-labels): a branch's and a leaf's alike, in
 * both views: a dark chip beside its knot or leaf, level with it, on the
 * side away from the trunk, clear of the stem and the "+N" badge, the name
 * over a short underline in its branch's colour. Both views place it here,
 * in screen pixels (mapLabelPlace), so the 2d drawing and the 3d tree's
 * overlay show the same labels the same way: kept on screen, and where two
 * would overlap the hovered wins, then the focus, then the focus's path,
 * then the rest (a forced one dimmed, a lesser one hidden).
 *
 * THE LABELS SETTING (feat_map-labels), a view setting (den.mapLabels, the
 * machine's storage beside den.treeShape, never the vault), the same in
 * both views, toggled by the "labels" button or `l`:
 *  - 'hover' (the default): the rule above, nothing else
 *  - 'branches': every shown index file's label too, where it fits at the
 *    zoom (culled where it would overlap one placed first, so more show as
 *    you zoom in); the hovered and the focused always show; note labels
 *    stay hover only
 *
 * Pure: no three.js, no DOM.
 */

/** a label's fade, end to end, ms */
export const MAP_LABEL_FADE: number = 140;

/* --- THE SETTING ------------------------------------------------------------------------- */

export type MapLabelMode = 'hover' | 'branches';
export const MAP_LABEL_MODES: MapLabelMode[] = ['hover', 'branches'];
export const MAP_LABEL_MODE_DEFAULT: MapLabelMode = 'hover';
/** where the setting is kept (a view setting, beside den.treeShape) */
export const MAP_LABEL_KEY: string = 'den.mapLabels';
/** the storage a view setting lives in (localStorage's shape; null for none) */
export type MapLabelStore = Pick<Storage, 'getItem' | 'setItem'> | null | undefined;

/** the setting as kept (the default when nothing, or something else, is kept, or the storage refuses) */
export function readMapLabels(store: MapLabelStore): MapLabelMode {
  try {
    const v: string | null = store?.getItem(MAP_LABEL_KEY) ?? null;
    return (MAP_LABEL_MODES as string[]).includes(v ?? '') ? (v as MapLabelMode) : MAP_LABEL_MODE_DEFAULT;
  } catch {
    return MAP_LABEL_MODE_DEFAULT;
  }
}
/** keep the setting (a refusing storage keeps it for this visit only) */
export function writeMapLabels(store: MapLabelStore, mode: MapLabelMode): void {
  try { store?.setItem(MAP_LABEL_KEY, mode); } catch { /* storage off: the toggle still holds for this visit */ }
}
export const otherMapLabels = (m: MapLabelMode): MapLabelMode => (m === 'hover' ? 'branches' : 'hover');
/** the toggle's key: `l` (no modifier) */
export function isMapLabelKey(e: { key: string; metaKey?: boolean; ctrlKey?: boolean; altKey?: boolean }): boolean {
  return e.metaKey !== true && e.ctrlKey !== true && e.altKey !== true && (e.key === 'l' || e.key === 'L');
}
/** the toggle's button: its text and tooltip */
export function mapLabelButton(m: MapLabelMode): { text: string; title: string } {
  return m === 'hover'
    ? { text: 'labels: hover', title: 'labels on hover only; click (or l) to show every branch\'s label where it fits' }
    : { text: 'labels: branches', title: 'every branch\'s label where it fits (zoom in for more); click (or l) for hover only' };
}

/* --- WHICH LABELS ------------------------------------------------------------------------ */

/** what of a look the rule reads */
export interface MapLabelLook { hoverTag: string | null; hoverNote: string | null; focus?: string | null; note?: string | null }

/** (the den's scene labels, until it moves over: the old hover rule) does a file's label show for this look */
export function mapLabelShown(ref: string, lk: MapLabelLook, noteTag: (note: string) => string | undefined): boolean {
  if (ref === lk.hoverTag) { return true; }
  return lk.hoverNote !== null && noteTag(lk.hoverNote) === ref;
}

/** who stands nearest its knot (lower first): the hovered item, its path
    out to the root (nearest first), the focus and the picked note, their
    ancestry at rest (nearest first), the rest ('branches') */
export const MAP_LABEL_PRIO = { hover: 0, hoverPath: 1, focus: 2, picked: 2, path: 3, other: 4 } as const;

export type MapLabelKind = 'file' | 'note';
/** a label a look asks for: its key (`file:<ref>`, `note:<ref>`), what it
    names, its text, its rank in an overlap, and whether it always asks to show */
export interface MapLabelWant {
  key: string; kind: MapLabelKind; ref: string; text: string;
  prio: number; forced: boolean;
  /** ties within a prio, lower first: on the hovered path its distance from
      the hovered item; elsewhere the views' (a file's depth, the shallow first) */
  rank: number;
}
/** a note's name as the den says it (room/tree-view.ts treeNodeLabel): a
    short lowercase type prefix (`bk.`, `i.`) dropped, its dashes as spaces */
export const mapNoteName = (ref: string): string => ref.replace(/^[a-z]{1,3}\./, '').replace(/-/g, ' ');
/** a label's text: a file's name (no `i.` prefix, as the layout and the den's map label it), a note's tidied name */
export const mapLabelText = (kind: MapLabelKind, ref: string): string => (kind === 'file' ? ref.replace(/^i\./, '') : mapNoteName(ref));
export const mapLabelKeyOf = (kind: MapLabelKind, ref: string): string => `${kind}:${ref}`;

/** the garden as the rule reads it */
export interface MapLabelGarden { noteTag(note: string): string | undefined; parentOf(file: string): string | null | undefined }

/**
 * THE LABELS A LOOK ASKS FOR, among the files and notes shown (the user's
 * three stages, feat_den-map-port):
 *  1. NOTHING FOCUSED OR PICKED: the hovered item and its path out to the
 *     root, nearest first (a hovered leaf's own label, its file next)
 *  2. FOCUSED OR PICKED: the focus path always keeps its labels (the focus,
 *     the picked note, their ancestry to the root), hover or none; a hover
 *     adds only the hovered item's own label (a hovered leaf's, never its
 *     file's; no path); the hover ended, nothing of the focus changes
 *  3. (the stems, mapHoverPathWarm) focused, the hovered path lights its
 *     stems faintly, with no labels
 * Ranks: the hovered nearest its knot, then the focus path (the picked
 * leaf first), then 'branches' mode's rest, where it fits
 */
export function mapLabelWants(files: Iterable<string>, noteShown: (ref: string) => boolean, lk: MapLabelLook, mode: MapLabelMode, g: MapLabelGarden, rank: (ref: string) => number = () => 0): MapLabelWant[] {
  const shown: Set<string> = new Set(files);
  const out: Map<string, MapLabelWant> = new Map();
  const add = (kind: MapLabelKind, ref: string, prio: number, forced: boolean, r: number): void => {
    const key: string = mapLabelKeyOf(kind, ref);
    if (out.has(key) || (kind === 'file' ? !shown.has(ref) : !noteShown(ref))) { return; }
    out.set(key, { key, kind, ref, text: mapLabelText(kind, ref), prio, forced, rank: r });
  };
  const P = MAP_LABEL_PRIO;
  const focus: string | null = lk.focus ?? null, note: string | null = lk.note ?? null;
  const focused: boolean = mapFocused(lk);
  // the hovered item's own label; with nothing focused, its path out to the root too
  let from: string | null = null, d: number = 0;
  if (lk.hoverNote !== null && noteShown(lk.hoverNote)) {
    add('note', lk.hoverNote, P.hover, true, 0);
    from = focused ? null : g.noteTag(lk.hoverNote) ?? lk.hoverTag; d = 1;
  } else if (lk.hoverTag !== null) {
    if (focused) { add('file', lk.hoverTag, P.hover, true, 0); } else { from = lk.hoverTag; }
  }
  const seen: Set<string> = new Set();
  for (let c: string | null | undefined = from; c !== null && c !== undefined && !seen.has(c); c = g.parentOf(c), d++) {
    seen.add(c);
    add('file', c, d === 0 ? P.hover : P.hoverPath, true, d);
  }
  // THE FOCUS PATH, always: the picked leaf first, the focus, their ancestry to the root
  if (note !== null) { add('note', note, P.picked, true, 0); }
  // (the picked leaf added first: on a tie in rank it is placed first)
  if (focus !== null) { add('file', focus, P.focus, true, 0); }
  const up = (start: string | null | undefined, d0: number): void => {
    const seenUp: Set<string> = new Set();
    for (let c: string | null | undefined = start, k: number = d0; c !== null && c !== undefined && !seenUp.has(c); c = g.parentOf(c), k++) { seenUp.add(c); add('file', c, P.path, true, k); }
  };
  if (focus !== null) { up(g.parentOf(focus), 1); }
  if (note !== null) { up(g.noteTag(note), 1); }
  if (mode === 'branches') { for (const f of shown) { add('file', f, P.other, false, rank(f)); } }
  return [...out.values()];
}

/** a look is FOCUSED: a focus or a picked note */
export const mapFocused = (lk: { focus?: string | null; note?: string | null }): boolean => (lk.focus ?? null) !== null || (lk.note ?? null) !== null;

/** THE SELECTION a look styles: the focus, always (feat_den-map-port, the
    user's: the focus path keeps its warmed stems, its lit and swollen knot,
    its bold warmed label, the picked leaf its gold, through any hover) */
export function mapSelectedFocus(lk: MapLabelLook): string | null {
  return lk.focus ?? null;
}

/** THE HOVERED PATH's stems, warmed a little toward the warm: a lighter
    version of the focus path's (2d and 3d) */
export const MAP_HOVER_PATH_WARM: number = 0.2;
/** (stage 3) focused, the hovered path's stems lit faintly: well under the hover's own warmth, never selected looking */
export const MAP_HOVER_PATH_FAINT: number = 0.08;
/** how warm the hovered path's stems are for a look: the hover's warmth, or (focused) the faint one */
export const mapHoverPathWarm = (lk: { focus?: string | null; note?: string | null }): number => (mapFocused(lk) ? MAP_HOVER_PATH_FAINT : MAP_HOVER_PATH_WARM);
export const MAP_FOCUS_PATH_WARM: number = 0.35;

/* --- THE PICKED LEAF --------------------------------------------------------------------- */

/** the picked (open) note's gold, the 2d map's */
export const MAP_PICK_GOLD: number = 0xf2b84b;
/** sRGB hex to linear light and back: tints mix in light */
const lin = (c: number): number => { const v: number = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const srgb = (v: number): number => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)));
/** two colours mixed, t of the way from a to b, in linear light */
export function mixHex(a: number, b: number, t: number): number {
  if (t <= 0) { return a; }
  if (t >= 1) { return b; }
  const ch = (h: number, sh: number): number => lin((h >> sh) & 255);
  const m = (sh: number): number => srgb(ch(a, sh) + (ch(b, sh) - ch(a, sh)) * t);
  return (m(16) << 16) | (m(8) << 8) | m(0);
}
/** WCAG's contrast ratio of two sRGB hex colours */
export function hexContrast(a: number, b: number): number {
  const l = (h: number): number => 0.2126 * lin((h >> 16) & 255) + 0.7152 * lin((h >> 8) & 255) + 0.0722 * lin(h & 255);
  const x: number = l(a), y: number = l(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** a colour taken toward `toward` in small steps until it reaches `ratio` against `bg` (as it is, if it already does) */
export function liftHex(c: number, bg: number, ratio: number, toward: number): number {
  let v: number = c;
  for (let i = 0; i < 40 && hexContrast(v, bg) < ratio; i++) { v = mixHex(v, toward, 0.1); }
  return hexContrast(v, bg) < ratio ? toward : v;
}
/** whichever of white and black stands further from `bg` */
export const farOf = (bg: number): number => (hexContrast(0xffffff, bg) >= hexContrast(0x000000, bg) ? 0xffffff : 0x000000);
/** a css colour ('#rrggbb' or 'rgb(a)(r, g, b[, a])') as its hex and alpha */
export function cssColor(s: string): { hex: number; a: number } {
  const h: RegExpMatchArray | null = /^#([0-9a-f]{6})$/i.exec(s.trim());
  if (h !== null) { return { hex: parseInt(h[1], 16), a: 1 }; }
  const r: RegExpMatchArray | null = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(s.trim());
  if (r === null) { throw new Error(`map labels: no colour in '${s}'`); }
  const ch = (v: string): number => Math.min(255, Math.max(0, Math.round(Number(v))));
  return { hex: (ch(r[1]) << 16) | (ch(r[2]) << 8) | ch(r[3]), a: r[4] === undefined ? 1 : Math.min(1, Math.max(0, Number(r[4]))) };
}
/** a translucent chip as it stands over the paper (its css colour laid over `bg`) */
export function chipOver(chip: string, bg: number): number {
  const c: { hex: number; a: number } = cssColor(chip);
  return mixHex(bg, c.hex, c.a);
}

/** THE PICKED LEAF's tint, one for both maps: lit (toward white on a
    glowing palette, else the gold), then gilded */
export const mapPickedLeaf = (leaf: number, glow: boolean): number => mixHex(mixHex(leaf, glow ? 0xffffff : MAP_PICK_GOLD, 0.3), MAP_PICK_GOLD, 0.4);

/* --- WHERE: beside the anchor, in screen pixels ------------------------------------------ */

/** a label's measures in px: its text's size held between min and max, the
    chip's padding and height (shares of the text's size), the least gap
    between two labels (restGap: round one of 'branches' mode's rest), the screen's margin */
export const MAP_LABEL_PX = { min: 11, max: 15, pad: 0.5, h: 1.6, gap: 2, restGap: 6, margin: 4 };
/** a label's text size, px, for its text's size at the zoom (a preview reads at any zoom) */
export const mapLabelPx = (textPx: number): number => Math.min(MAP_LABEL_PX.max, Math.max(MAP_LABEL_PX.min, Number.isFinite(textPx) ? textPx : MAP_LABEL_PX.min));
/** the side a label stands on: away from the trunk (right of it, right; left, left; on it, right) */
export const mapLabelSide = (ax: number, trunkX: number): 1 | -1 => (ax < trunkX - 1 ? -1 : 1);

/** where a label's anchor stands on screen: its point, how far clear of it
    the chip starts (px), its side, its text's size and width (px), and
    whether the anchor is on screen (in front of the camera, in the view) */
export interface MapLabelAnchor { ax: number; ay: number; clear: number; side: 1 | -1; px: number; textW: number; onScreen: boolean; bold: boolean }
export interface MapLabelBox extends MapLabelWant, MapLabelAnchor {}
/** a label placed: its chip's box (px), shown or culled, and how far a forced one overlapping a better one is dimmed (1 full) */
export interface MapLabelPlaced extends MapLabelBox {
  x0: number; y0: number; x1: number; y1: number; shown: boolean; dim: number;
  /** moved off its place beside its anchor (a row up or down, further out, held at the screen's edge): a thin leader joins it to its knot */
  leader: boolean;
}
/** a label to paint: its place, its fade now, its ink and underline (hex,
    read on the chip) and its leader's colour (read on the paper; its
    underline's when not given) */
export interface MapLabelPaint extends MapLabelPlaced { alpha: number; ink: number; line: number; lead?: number }

/** the share a forced label keeps when it overlaps a better one */
export const MAP_LABEL_DIM: number = 0.45;
/** (tree site only, not memory-den's) how far a label off the focus is faded: its whole chip, not just its ink */
export const MAP_LABEL_OUT_ALPHA: number = 0.35;
/** (tree site only) the 3d tree's label layers: at rest, by depth along the look, the nearest near, the
    middle mid, the farthest back (over `reach`, a share of the tree's reach either side of the pivot);
    hovered or focused, the hovered and focused paths and the focus's children near, the rest hushed */
export const MAP_LABEL_LAYER = { near: 1, mid: 0.4, back: 0.06, hush: 0, reach: 0.6 } as const;

const overlaps = (a: { x0: number; y0: number; x1: number; y1: number }, b: { x0: number; y0: number; x1: number; y1: number }, gap: number): boolean =>
  a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.y0 < b.y1 + gap && b.y0 < a.y1 + gap;

/** a screen rectangle, px */
export interface MapRect { x0: number; y0: number; x1: number; y1: number }
/** what the labels keep clear of: `soft` (the stems, where the screen has
    room) and `zones` (the page's own overlays on the canvas: never) */
export interface MapLabelAvoid { soft?: ReadonlyArray<MapRect>; zones?: ReadonlyArray<MapRect>; leaves?: ReadonlyArray<MapRect> }

/**
 * PLACE THE LABELS on a W x H screen (px), greedily in rank order (prio,
 * then rank, then as given), so the better ranked stands nearest its knot:
 *  - a label asked for (forced: the hovered, its path, the focus, the
 *    picked note) is NEVER LOST (the user's: "rearrange label placement
 *    instead"): beside its anchor, level with it, on its side, then the
 *    other; then a row above or below, either side, stepping outward (a
 *    column of path labels stacks beside the path); then the free spot on
 *    screen nearest its anchor. Clear of every label placed before it, and
 *    of the obstacles (the "+N" badges) wherever the screen has room. Off
 *    its place beside the anchor it carries a LEADER, a thin line back to
 *    its knot (an anchor off screen too: it waits at the edge, led)
 *  - any other ('branches' mode's rest) is THE FIT'S CULL: shown where it
 *    fits beside its anchor, level, either side, else not asked for
 * Every label held fully on screen; no two ever overlap. Returned in the
 * order given.
 */
export function mapLabelPlace(boxes: ReadonlyArray<MapLabelBox>, W: number, H: number, obstacles: ReadonlyArray<MapRect> = [], opts: MapLabelAvoid = {}): MapLabelPlaced[] {
  const P = MAP_LABEL_PX;
  const m: number = P.margin;
  const zones: ReadonlyArray<MapRect> = opts.zones ?? [];
  // (the stems, a soft obstacle: in a grid of cells, for a quick look up)
  const CELL: number = 32;
  const gridOf = (rs: ReadonlyArray<MapRect>): Map<number, MapRect[]> => {
    const grid: Map<number, MapRect[]> = new Map();
    for (const r of rs) {
      for (let gx = Math.floor(r.x0 / CELL); gx <= Math.floor(r.x1 / CELL); gx++) {
        for (let gy = Math.floor(r.y0 / CELL); gy <= Math.floor(r.y1 / CELL); gy++) {
          const k: number = gx * 100003 + gy;
          const cell: MapRect[] | undefined = grid.get(k);
          if (cell === undefined) { grid.set(k, [r]); } else { cell.push(r); }
        }
      }
    }
    return grid;
  };
  const hitIn = (grid: Map<number, MapRect[]>, p: MapRect): boolean => {
    for (let gx = Math.floor(p.x0 / CELL); gx <= Math.floor(p.x1 / CELL); gx++) {
      for (let gy = Math.floor(p.y0 / CELL); gy <= Math.floor(p.y1 / CELL); gy++) {
        for (const r of grid.get(gx * 100003 + gy) ?? []) { if (overlaps(r, p, 0)) { return true; } }
      }
    }
    return false;
  };
  // (the stems, and the leaf rows (fix: 'branches' labels sat over leaf dots), soft obstacles)
  const stemGrid: Map<number, MapRect[]> = gridOf(opts.soft ?? []), leafGrid: Map<number, MapRect[]> = gridOf(opts.leaves ?? []);
  const onStem = (p: MapRect): boolean => hitIn(stemGrid, p);
  const onLeaf = (p: MapRect): boolean => hitIn(leafGrid, p);
  const order: number[] = boxes.map((_b: MapLabelBox, i: number) => i).sort((a: number, b: number) => boxes[a].prio - boxes[b].prio || boxes[a].rank - boxes[b].rank || a - b);
  const kept: MapLabelPlaced[] = [];
  const out: MapLabelPlaced[] = new Array(boxes.length);
  const clampX = (x: number, w: number): number => Math.min(Math.max(m, x), Math.max(m, W - m - w));
  const clampY = (y: number, h: number): number => Math.min(Math.max(m, y), Math.max(m, H - m - h));
  for (const i of order) {
    const b: MapLabelBox = boxes[i];
    const w: number = b.textW + 2 * P.pad * b.px, h: number = P.h * b.px;
    // (an anchor off screen: its label waits at the nearest edge, led to it)
    const cx: number = Math.min(Math.max(m, b.ax), W - m), cy: number = Math.min(Math.max(m, b.ay), H - m);
    const off: boolean = !b.onScreen || cx !== b.ax || cy !== b.ay;
    const at = (side: 1 | -1, ex: number = 0): number => (side === 1 ? cx + b.clear + ex : cx - b.clear - w - ex);
    const fits = (x: number): boolean => x >= m && x + w <= W - m;
    const own: 1 | -1 = !fits(at(b.side)) && fits(at(b.side === 1 ? -1 : 1)) ? (b.side === 1 ? -1 : 1) : b.side;
    const other: 1 | -1 = own === 1 ? -1 : 1;
    const spot = (side: 1 | -1, dy: number): MapLabelPlaced => {
      const x0: number = clampX(at(side), w), y0: number = clampY(cy - h / 2 + dy, h);
      const beside: boolean = !off && dy === 0 && Math.abs(x0 - at(side)) <= 1 && Math.abs(y0 - (cy - h / 2)) <= h / 2;
      return { ...b, side, x0, y0, x1: x0 + w, y1: y0 + h, shown: true, dim: 1, leader: !beside };
    };
    // (hard: the labels before it and the page's own overlays; soft, where the screen has room: the badges, then the stems)
    const clearOf = (p: MapRect, obs: boolean, stems: boolean = false, leaves: boolean = false, gap: number = P.gap): boolean => !kept.some((k: MapLabelPlaced) => overlaps(k, p, gap)) && !zones.some((z: MapRect) => overlaps(z, p, 0))
      && (!obs || !obstacles.some((o: MapRect) => overlaps(o, p, P.gap))) && (!stems || !onStem(p)) && (!leaves || !onLeaf(p));
    const keep = (p: MapLabelPlaced): void => { kept.push(p); out[i] = p; };
    if (!b.forced) {
      // (the fit's cull: beside its anchor, level (or hung just below it), either side, on a clear
      // spot or not asked for: clear of the badges and the leaf rows, and a
      // breath further from the labels before it, so a crowded fit (a very
      // wide tree, zoomed out) thins until each has room; clear of the stems
      // where it can be)
      // (a knot under its own leaf rows: the label may hang just below it, a short leader to its knot)
      const hang: number = h / 2 + P.gap;
      const lv: MapLabelPlaced[] = b.onScreen ? [spot(own, 0), spot(other, 0)].filter((q: MapLabelPlaced) => !q.leader)
        .concat([spot(own, hang), spot(other, hang)].filter((q: MapLabelPlaced) => Math.abs(q.y0 - (cy - h / 2 + hang)) <= 1)) : [];
      const p: MapLabelPlaced | undefined = lv.find((q: MapLabelPlaced) => clearOf(q, true, true, true, P.restGap)) ?? lv.find((q: MapLabelPlaced) => clearOf(q, true, false, true, P.restGap));
      if (p === undefined) { out[i] = { ...spot(own, 0), shown: false }; } else { keep(p); }
      continue;
    }
    // a label asked for: the spots near its anchor, stepping outward, then the nearest free spot on screen
    const near: MapLabelPlaced[] = [spot(own, 0), spot(other, 0)];
    for (let k = 1; k <= 6; k++) { const dy: number = k * (h + P.gap); near.push(spot(own, -dy), spot(other, -dy), spot(own, dy), spot(other, dy)); }
    const scan = (obs: boolean): MapLabelPlaced | null => {
      let best: MapLabelPlaced | null = null, bd: number = Infinity;
      const stepY: number = Math.max(2, (h + P.gap) / 2);
      for (let y0 = m; y0 + h <= H - m + 1e-9; y0 += stepY) {
        for (let x0 = m; x0 + w <= W - m + 1e-9; x0 += 8) {
          const d: number = Math.hypot(x0 + w / 2 - cx, y0 + h / 2 - cy);
          if (d >= bd) { continue; }
          const r: MapRect = { x0, y0, x1: x0 + w, y1: y0 + h };
          if (clearOf(r, obs)) { bd = d; best = { ...b, side: x0 + w / 2 >= cx ? 1 : -1, ...r, shown: true, dim: 1, leader: true }; }
        }
      }
      return best;
    };
    // (the hovered keeps its place beside its knot unless something hard is there)
    const level: MapLabelPlaced[] = near.slice(0, 2);
    const got: MapLabelPlaced = (b.prio === MAP_LABEL_PRIO.hover ? level.find((q: MapLabelPlaced) => clearOf(q, false)) : undefined)
      ?? level.find((q: MapLabelPlaced) => clearOf(q, true, true, true)) ?? near.find((q: MapLabelPlaced) => clearOf(q, true, true)) ?? near.find((q: MapLabelPlaced) => clearOf(q, true)) ?? scan(true)
      ?? near.find((q: MapLabelPlaced) => clearOf(q, false)) ?? scan(false) ?? near[0];
    keep(got);
  }
  return out;
}

/** each label's goal for its fade: shown at its dim, else hidden */
export function mapLabelGoals(placed: ReadonlyArray<MapLabelPlaced>): Map<string, number> {
  const g: Map<string, number> = new Map();
  for (const p of placed) { g.set(p.key, p.shown ? p.dim : 0); }
  return g;
}

/** the label a pointer at (x, y) px is on (its text, shown, at least half faded in),
    or null; a hit on a label is a NAME (`name: true`). A hovered path's label is no target while its item is hovered
    (prio hoverPath): it would take the pointer off the very item that
    shows it */
export function mapLabelHit(placed: ReadonlyArray<MapLabelPlaced>, alpha: (key: string) => number, x: number, y: number): { note: string | null; tag: string | null; name: true } | null {
  let best: MapLabelPlaced | null = null;
  for (const p of placed) {
    // (its text's own box only: not the chip's padding, never its leader)
    const pad: number = p.px * MAP_LABEL_PX.pad, cy: number = (p.y0 + p.y1) / 2;
    if (!p.shown || p.prio === MAP_LABEL_PRIO.hoverPath || alpha(p.key) < 0.5 * p.dim || x < p.x0 + pad || x > p.x1 - pad || y < cy - p.px * 0.6 || y > cy + p.px * 0.6) { continue; }
    if (best === null || p.prio < best.prio) { best = p; }
  }
  if (best === null) { return null; }
  // (a NAME: a click on it opens what it names, never folds, feat_den-map-port)
  return best.kind === 'note' ? { note: best.ref, tag: null, name: true } : { note: null, tag: best.ref, name: true };
}

/* --- THE FADE ---------------------------------------------------------------------------- */

/** a label's showing (0 hidden .. 1 shown) a step of `dtMs` on toward its goal */
export function labelFadeStep(cur: number, goal: number, dtMs: number, fade: number = MAP_LABEL_FADE): number {
  const d: number = Math.max(0, dtMs) / fade;
  return goal > cur ? Math.min(goal, cur + d) : Math.max(goal, cur - d);
}

/** EVERY LABEL'S FADE, by key: goals set (a key not given goes to 0), a
    step on; at once under reduced motion. A label keeps its last place
    while it fades out (`last`) */
export class MapLabelFader {
  readonly vis: Map<string, number> = new Map();
  readonly goal: Map<string, number> = new Map();
  readonly last: Map<string, MapLabelPlaced> = new Map();
  constructor(public reduced: boolean = false) {}
  /** the goals now (and where each shown one stands); true while any label is on its way */
  setGoals(goals: Map<string, number>, placed: ReadonlyArray<MapLabelPlaced> = []): boolean {
    for (const p of placed) { if (p.shown) { this.last.set(p.key, p); } }
    for (const k of this.goal.keys()) { if (!goals.has(k)) { this.goal.set(k, 0); } }
    for (const [k, g] of goals) {
      this.goal.set(k, g);
      if (this.reduced) { this.vis.set(k, g); } else if (!this.vis.has(k)) { this.vis.set(k, 0); }
    }
    if (this.reduced) { this.step(Infinity); }
    return this.moving();
  }
  /** a step of dtMs on (Infinity: landed); true while any is on its way */
  step(dtMs: number): boolean {
    for (const [k, g] of [...this.goal]) {
      const c: number = dtMs === Infinity || this.reduced ? g : labelFadeStep(this.vis.get(k) ?? 0, g, dtMs);
      this.vis.set(k, c);
      if (c <= 0 && g <= 0) { this.goal.delete(k); this.vis.delete(k); this.last.delete(k); }
    }
    return this.moving();
  }
  moving(): boolean {
    for (const [k, g] of this.goal) { if ((this.vis.get(k) ?? 0) !== g) { return true; } }
    return false;
  }
  alpha(key: string): number { return this.vis.get(key) ?? 0; }
}
