// copied from memory-den src/den/lib/foliage/semtree-treemap-look.ts
/**
 * THE TREE MAP's LOOK (feat_minimap-pass): how the den's round map
 * (components/TreeMap.svelte) draws, so it reads at 30 notes and at 10,000,
 * in the den's corner and at the plugin's pane size. Pure: the component
 * draws through these.
 *
 *  - SHADES: depth is a VALUE step (deeper lighter, the same clear step
 *    however deep the tree goes), and neighbouring bands step in value too,
 *    so the regions never part by hue alone. Outside the focus a grey that
 *    keeps the steps, darker; a hovered region lifts
 *  - WHAT IS DRAWN: a region too thin to see (under TREE_MAP_MIN_PX across
 *    or along) rides its parent's fill, and so does all below it: at 2,000
 *    notes the corner map was a ruler of hairline rings. The bigger pane
 *    shows more (a view, never the tree scaled down); the pointer still
 *    picks the deepest file, and its hover outlines it
 *  - THE DOT FIELD: a dot a note while they stand apart, fainter and finer
 *    as they crowd; past a few pixels apart, none (a speckle says nothing
 *    the regions' sizes don't)
 *  - THE NOTE RING: a tick a note while they stand apart, past that a
 *    DENSITY BAND (bins round the ring, brighter where notes are thick)
 *  - THE CATEGORY NUMBERS: only where one fits its wedge's arc
 *  - THE FOCUS CRUMB: the focused file and its parent, named
 */
import * as THREE from 'three';
import { bandTone, type CrownWedge } from './semtree-demo';
import type { SunburstTick, TreeMapFrame } from './semtree-sunburst-pick';

const TAU: number = Math.PI * 2;
const SRGB: THREE.ColorSpace = THREE.SRGBColorSpace;

/** a region's state on the map: at rest, under the hover, or outside the focus */
export type ShadeState = 'rest' | 'hover' | 'out';

/** the value ladder: the categories' lightness, and the deepest's ceiling */
const L_TOP: number = 0.36, L_DEEP: number = 0.74;
/** neighbouring bands' value step */
const L_BAND: number = 0.06;

/** a region's fill: the tone drifted in hue by its band (bandTone, the
    demo's), its lightness a step a level (deeper lighter), stepped again
    on every other band; outside the focus a grey that keeps the steps; a
    hovered region lifted. `band` null for the tone undrifted */
export function treeMapShade(tone: number, band: number | null, bands: number, depth: number, maxDepth: number, state: ShadeState = 'rest'): number {
  if (!Number.isInteger(maxDepth) || maxDepth < 1 || !Number.isInteger(depth) || depth < 1 || depth > maxDepth) {
    throw new Error(`treemap-look: a shade needs a depth in 1..${maxDepth} (got ${depth})`);
  }
  if (band !== null && (!Number.isInteger(band) || !Number.isInteger(bands) || band < 0 || band >= bands)) {
    throw new Error(`treemap-look: no band ${band} of ${bands}`);
  }
  if (state !== 'rest' && state !== 'hover' && state !== 'out') { throw new Error(`treemap-look: no shade state '${String(state)}'`); }
  const c: THREE.Color = new THREE.Color(tone);
  const hsl: { h: number; s: number; l: number } = { h: 0, s: 0, l: 0 };
  // (in sRGB: three's working space is linear, where a lightness step is
  // no step the eye sees; the old map's 'deeper lighter' washed out so)
  c.getHSL(hsl, SRGB);
  const t: { dh: number; dl: number } = band === null ? { dh: 0, dl: 0 } : bandTone(band, bands);
  const step: number = maxDepth === 1 ? 0 : Math.min(0.09, (L_DEEP - L_TOP) / (maxDepth - 1));
  // (the lighter band of a pair sits a step up; bandTone's alternation, made a value step)
  const l: number = L_TOP + step * (depth - 1) + (t.dl > 0 ? L_BAND : 0);
  const h: number = (hsl.h + t.dh + 1) % 1;
  // (deeper a little paler, never a neon: the den's leaves, not a chart)
  const s: number = Math.min(0.62, Math.max(0.22, hsl.s)) * (1 - (0.3 * (depth - 1)) / Math.max(1, maxDepth));
  if (state === 'out') { return c.setHSL(h, 0.06, 0.17 + (l - L_TOP) * 0.45, SRGB).getHex(); }
  if (state === 'hover') { return c.setHSL(h, Math.min(1, s + 0.08), Math.min(0.92, l + 0.1), SRGB).getHex(); }
  return c.setHSL(h, s, l, SRGB).getHex();
}

/** a region drawn on the map is at least this many pixels across and along */
export const TREE_MAP_MIN_PX: number = 3;

/** the regions the map draws at this frame: every category, and every
    region at least TREE_MAP_MIN_PX thick and long whose parent is drawn
    (a smaller one rides its parent's fill, and so does all below it) */
export function treeMapDrawn(f: TreeMapFrame, wedges: CrownWedge[]): Set<string> {
  const span: number = f.R - f.R0;
  const big = (w: CrownWedge): boolean =>
    (w.r1 - w.r0) * span >= TREE_MAP_MIN_PX && (w.a1 - w.a0) * (f.R0 + span * w.r1) >= TREE_MAP_MIN_PX;
  // (shallow first: a region's parent is decided before it)
  const order: CrownWedge[] = [...wedges].sort((a: CrownWedge, b: CrownWedge) => a.depth - b.depth);
  const out: Set<string> = new Set();
  const kept: CrownWedge[] = [];
  for (const w of order) {
    if (w.depth === 1) { out.add(w.ref); kept.push(w); continue; }
    if (!big(w)) { continue; }
    // its parent: the deepest drawn region holding it (one level up, when drawn)
    const parent: CrownWedge | undefined = wedges.find((p: CrownWedge) => p.depth === w.depth - 1 &&
      w.a0 >= p.a0 - 1e-9 && w.a1 <= p.a1 + 1e-9 && w.r0 >= p.r0 - 1e-9 && w.r1 <= p.r1 + 1e-9);
    if (parent !== undefined && !out.has(parent.ref)) { continue; }
    out.add(w.ref); kept.push(w);
  }
  return out;
}

/** the mean spacing of `n` points over the map's disc, px */
const spacingOf = (f: TreeMapFrame, n: number): number => Math.sqrt((Math.PI * (f.R * f.R - f.R0 * f.R0)) / n);

/** the dot field: each note's dot's alpha and side (px), fainter and finer
    as the notes crowd; null (no dots) once they stand under 4px apart */
export function treeMapDots(f: TreeMapFrame, n: number): { a: number; s: number } | null {
  if (!Number.isFinite(n) || n < 0) { throw new Error(`treemap-look: dots need a count of notes >= 0 (got ${n})`); }
  if (n === 0) { return null; }
  const gap: number = spacingOf(f, n);
  if (gap < 4) { return null; }
  const k: number = Math.min(1, (gap - 4) / 10);
  return { a: 0.14 + 0.36 * k, s: Math.max(1, Math.min(2 * Math.sqrt(f.k), gap * 0.16)) };
}

/** the note ring's mid radius, px */
const ringMid = (f: TreeMapFrame): number => f.R + 3.5 * f.k;

/** the note ring: a tick a note while they stand at least 3px apart round
    it, else a density band */
export function treeMapRingMode(f: TreeMapFrame, n: number): 'ticks' | 'band' {
  if (!Number.isFinite(n) || n < 0) { throw new Error(`treemap-look: a ring needs a count of notes >= 0 (got ${n})`); }
  return n === 0 || (TAU * ringMid(f)) / n >= 3 ? 'ticks' : 'band';
}

/** the density band's bins: `bins` equal arcs round the turn from bearing
    0, each counting the ticks in it (those `keep` passes) */
export function treeMapRingBins(ticks: SunburstTick[], bins: number, keep?: (t: SunburstTick) => boolean): number[] {
  if (!Number.isInteger(bins) || bins < 1) { throw new Error(`treemap-look: a ring needs a whole number of bins >= 1 (got ${bins})`); }
  const out: number[] = new Array(bins).fill(0);
  for (const t of ticks) {
    if (keep !== undefined && !keep(t)) { continue; }
    const a: number = ((t.th % TAU) + TAU) % TAU;
    out[Math.min(bins - 1, Math.floor((a / TAU) * bins))]++;
  }
  return out;
}

/** the density band eased: each bin a quarter of each neighbour's and half
    its own, round the turn (so the band reads as a density, never as
    dashes of single bins); no note is lost */
export function treeMapRingEase(bins: number[]): number[] {
  const n: number = bins.length;
  if (n < 3) { return [...bins]; }
  return bins.map((b: number, i: number) => b / 2 + (bins[(i + n - 1) % n] + bins[(i + 1) % n]) / 4);
}

/** the density band's bin count at this frame: about 3px of ring each
    (finer reads as a barcode of single notes, not a density) */
export function treeMapRingBinCount(f: TreeMapFrame): number {
  return Math.max(60, Math.round((TAU * ringMid(f)) / 3));
}

/** the category numbers' size, px */
export function treeMapLabelPx(f: TreeMapFrame): number {
  return Math.max(11, Math.round(12 * Math.sqrt(f.k)));
}

/** where a category's number sits, px from the centre: the nearest radius
    to the trunk where its wedge's arc holds it, or null where none in the
    inner part of the map does (a sliver of a category goes unnumbered; its
    hover still names it) */
export function treeMapLabelR(f: TreeMapFrame, w: CrownWedge): number | null {
  const span: number = w.a1 - w.a0;
  if (!(span > 0) || !Number.isFinite(span)) { throw new Error(`treemap-look: a number needs a wedge with a span (got ${w.a0}..${w.a1})`); }
  const px: number = treeMapLabelPx(f);
  const r: number = Math.max(f.R0 + px * 0.6, (px * 1.4) / span);
  return r <= f.R0 + (f.R - f.R0) * 0.6 ? r : null;
}

/** the focus named for the map's crumb: the focused file and its parent by
    their file names (the root, the whole tree, left out; a longer path
    elided); null for no focus or the root's. `path` is the focus first,
    the root last */
export function focusCrumb(path: string[], names: Map<string, string>): string | null {
  if (path.length < 2) { return null; }
  const name = (ref: string): string => (names.get(ref) ?? ref).replace(/\.md$/, '');
  const shown: string[] = path.slice(0, Math.min(2, path.length - 1)).reverse().map(name);
  return (path.length > 3 ? '… › ' : '') + shown.join(' › ');
}
