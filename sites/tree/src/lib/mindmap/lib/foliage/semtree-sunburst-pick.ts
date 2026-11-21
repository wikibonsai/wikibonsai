// copied from memory-den src/den/lib/foliage/semtree-sunburst-pick.ts
/**
 * THE SUNBURST's PICKS (feat_map-radial-3: "there needs to be a way to click
 * on both leaves and branches in the radial diagram"): the round map in the
 * demo's corner, the crown seen from above (crownWedges), takes a click on
 * either kind of item.
 *
 *  - a BRANCH: a point inside the rim, in a file's wedge, picks the deepest
 *    file there (crownWedgeAt)
 *  - a LEAF: every note is a TICK on a thin ring just outside the rim, at
 *    its own bearing on the crown (crownLeaves: where its leaf hangs, seen
 *    from above), so the ring reads as the crown's leaves round its edge
 *    and a wedge's ticks stand just outside it; a point on the ring picks
 *    the note whose tick is NEAREST BY BEARING. A dense stretch (the medium
 *    garden puts about three notes in a pixel of the ring) still picks one:
 *    the nearest, and the hover names it as the pointer slides, so a note is
 *    found by sliding along its wedge's stretch rather than by zooming
 *
 * Radii are in rim radii: 0 the trunk's edge, 1 the rim; the ring [lo, hi]
 * lies outside it. Pure: the page draws and hit tests through these.
 */
import { crownWedgeAt, type CrownLeaf, type CrownWedge } from './semtree-demo';

const TAU: number = Math.PI * 2;
const wrap = (a: number): number => ((a % TAU) + TAU) % TAU;

/** a note's tick on the ring: its bearing in [0, 2pi), and its file */
export interface SunburstTick { ref: string; tag: string; th: number }

/** every note's tick, in order round the turn (a tie in the crown's order) */
export function sunburstTicks(leaves: CrownLeaf[]): SunburstTick[] {
  return leaves.map((l: CrownLeaf, i: number) => ({ t: { ref: l.ref, tag: l.tag, th: wrap(l.th) }, i }))
    .sort((a, b) => a.t.th - b.t.th || a.i - b.i).map((x) => x.t);
}

/** what a point of the sunburst picks: a file in its wedge, a note on the
    ring (the nearest tick by bearing), or nothing */
export function sunburstPick(wedges: CrownWedge[], ticks: SunburstTick[], theta: number, r: number, ring: [number, number]): { kind: 'file' | 'note'; ref: string } | null {
  if (!Number.isFinite(theta)) { throw new Error(`sunburst-pick: the bearing must be finite (got ${theta})`); }
  if (!Number.isFinite(r)) { throw new Error(`sunburst-pick: the radius must be finite (got ${r})`); }
  if (!(ring[0] >= 1 && ring[1] > ring[0])) { throw new Error(`sunburst-pick: the ring must lie outside the rim (got ${ring[0]}..${ring[1]})`); }
  if (r >= 0 && r <= 1) {
    const f: string | null = crownWedgeAt(wedges, theta, r);
    return f === null ? null : { kind: 'file', ref: f };
  }
  if (r < ring[0] || r > ring[1] || ticks.length === 0) { return null; }
  // (the first tick at or past the bearing, and the one before, round the seam)
  const a: number = wrap(theta);
  let lo: number = 0, hi: number = ticks.length;
  while (lo < hi) { const mid: number = (lo + hi) >> 1; if (ticks[mid].th < a) { lo = mid + 1; } else { hi = mid; } }
  const next: SunburstTick = ticks[lo % ticks.length], prev: SunburstTick = ticks[(lo - 1 + ticks.length) % ticks.length];
  const dn: number = wrap(next.th - a), dp: number = wrap(a - prev.th);
  return { kind: 'note', ref: (dp < dn ? prev : next).ref };
}

/** the den's tree map (components/TreeMap.svelte), framed in px: its rim R,
    the trunk's edge R0, the pad round it, the canvas's side, and how near a
    leaf's dot must be to win the pointer from its wedge; k its scale */
export interface TreeMapFrame { R: number; R0: number; PAD: number; SIZE: number; reach: number; k: number }
/** the den's own rim, px */
export const TREE_MAP_R: number = 96;

/** the tree map at rim radius `R` px (the den's corner map by default; the
    plugin's flat view draws it at the pane's size): the same map scaled
    whole, in whole pixels. Throws on a rim too small to draw a trunk in */
export function treeMapFrame(R: number = TREE_MAP_R): TreeMapFrame {
  if (!Number.isFinite(R) || R < 24) { throw new Error(`sunburst-pick: a tree map's rim must be at least 24px (got ${R})`); }
  const r: number = Math.round(R), k: number = r / TREE_MAP_R;
  const PAD: number = Math.round(8 * k);
  return { R: r, R0: Math.round(11 * k), PAD, SIZE: (r + PAD) * 2, reach: Math.round(4 * k), k };
}

/** (fix_treemap-branch-pick) the den's map's note ring, in rim radii (0 the
    trunk's edge, 1 the rim): the dark border round the rim, from a pixel
    past it to its outer edge. The notes are picked here, as on the demo's
    sunburst, so the regions inside are the branches' alone */
export function treeMapRing(f: TreeMapFrame): [number, number] {
  const span: number = f.R - f.R0;
  return [(f.R + f.k - f.R0) / span, (f.R + 6 * f.k - f.R0) / span];
}

/** what a point of the den's map picks, (dx, dy) px from its centre with
    the camera's bearing at the bottom: inside the rim the BRANCH under it
    (its notes' dots are drawn there, never picked: at a few thousand notes
    a dot lies within reach of nearly every point, so a dot that won would
    leave the regions unclickable); on the ring round the rim the note
    nearest by bearing; else null */
export function treeMapPick(f: TreeMapFrame, wedges: CrownWedge[], ticks: SunburstTick[], dx: number, dy: number, bearing: number): { ref: string; leaf: boolean } | null {
  const r: number = Math.hypot(dx, dy);
  if (r < f.R0) { return null; }
  const hit: { kind: 'file' | 'note'; ref: string } | null =
    sunburstPick(wedges, ticks, bearing - Math.atan2(dx, dy), (r - f.R0) / (f.R - f.R0), treeMapRing(f));
  return hit === null ? null : { ref: hit.ref, leaf: hit.kind === 'note' };
}
