// copied from memory-den src/den/lib/foliage/semtree-mindmap-folds.ts
/**
 * EXPAND ALL / COLLAPSE ALL on the map (feat_map-radial-2), for every shape
 * (flat, 3d, radial): pure fold sets, the page (tree-demo.ts) wears them.
 *
 *  - COLLAPSE ALL: the root open and nothing else, so every top level file
 *    shows as a bud with the "+N" of the notes under it: the garden's
 *    categories at a glance (folding the root too would leave one bud)
 *  - EXPAND ALL: every file open, breadth first in list order, up to a HARD
 *    CAP of what shows (MAP_EXPAND_CAP, in notes, a file's label costing
 *    kidCost as the default folds count it); a file that would pass it stays
 *    folded, and the page says how many files and notes stay folded. A cap,
 *    not a warning: the medium garden and zipf-2000 (about 2,000 notes) open
 *    whole, while the large one (10,000) would build ten thousand leaves and
 *    a forest no camera frames; capped, it opens its upper levels whole and
 *    buds below, each with its count, and a click opens any of them
 *  - THE BASE AND THE HAND FOLDS: the open set is a base (the default
 *    budget folds round the focus, or expand all's, or collapse all's) with
 *    the files clicked since toggled on it; expand, collapse and reset each
 *    clear the clicks, and RESET is the default budget folds again
 *  - a focus under expand or collapse all opens its path, nothing else
 *
 * Read only: folds show and hide, they never edit a note.
 */
import type { TagInfo } from './semtree-demo';
import { MAP_METRICS } from './semtree-mindmap';

/** expand all (`open`) or collapse all (`shut`); null: the default budget folds */
export type MapAll = 'open' | 'shut';
export type MapFoldAction = 'expand' | 'collapse' | 'reset';
/** the map's fold state on the page: the base's mode and the hand folds on it */
export interface MapFoldState { all: MapAll | null; folds: string[] }

/** the most expand all shows, in notes (a file's label costs kidCost) */
export const MAP_EXPAND_CAP: number = 2500;

function rootOf(idx: Map<string, TagInfo>): TagInfo {
  const r: TagInfo | undefined = [...idx.values()].find((t: TagInfo) => t.parent === null);
  if (r === undefined) { throw new Error('mindmap-folds: the tag index has no root'); }
  return r;
}

/** COLLAPSE ALL: the root open, every top level file a bud */
export function collapseAll(idx: Map<string, TagInfo>): Set<string> {
  return new Set([rootOf(idx).ref]);
}

/** EXPAND ALL: every file open, breadth first in list order, while what
    shows stays within `cap` (the root opens whatever it costs); `folded`
    the files left folded, `hidden` the notes under them */
export function expandAll(idx: Map<string, TagInfo>, cap: number = MAP_EXPAND_CAP, kidCost: number = MAP_METRICS.kidCost): { open: Set<string>; folded: number; hidden: number } {
  if (Number.isNaN(cap) || cap < 0) { throw new Error(`mindmap-folds: the expand cap must be a count >= 0 (got ${cap})`); }
  const root: TagInfo = rootOf(idx);
  const cost = (t: TagInfo): number => t.notes.length + kidCost * t.kids.length;
  const open: Set<string> = new Set([root.ref]);
  let spent: number = cost(root), shown: number = root.notes.length;
  const queue: string[] = [...root.kids];
  for (let i = 0; i < queue.length; i++) {
    const t: TagInfo = idx.get(queue[i]) as TagInfo;
    if (spent + cost(t) > cap) { continue; }
    open.add(t.ref);
    spent += cost(t); shown += t.notes.length;
    queue.push(...t.kids);
  }
  return { open, folded: idx.size - open.size, hidden: root.total - shown };
}

/** the base the hand folds ride on: the mode's, or the defaults */
export function foldBase(mode: MapAll | null, idx: Map<string, TagInfo>, defaults: () => Set<string>, cap: number = MAP_EXPAND_CAP): Set<string> {
  if (mode === null) { return defaults(); }
  if (mode === 'open') { return expandAll(idx, cap).open; }
  if (mode === 'shut') { return collapseAll(idx); }
  throw new Error(`mindmap-folds: no fold mode '${String(mode)}'`);
}

/** the base with the hand folds toggled (a file the garden lacks is skipped) */
export function withHandFolds(base: ReadonlySet<string>, hand: ReadonlyArray<string>, idx: Map<string, TagInfo>): Set<string> {
  const open: Set<string> = new Set(base);
  for (const r of hand) {
    if (!idx.has(r)) { continue; }
    if (open.has(r)) { open.delete(r); } else { open.add(r); }
  }
  return open;
}

/** the hand folds that make `open` of `base`, in the index's order */
export function handFoldsOf(base: ReadonlySet<string>, open: ReadonlySet<string>, idx: Map<string, TagInfo>): string[] {
  return [...idx.keys()].filter((r: string) => base.has(r) !== open.has(r));
}

/** an open set with a file's path from the root opened too (null: as it is) */
export function withPath(open: ReadonlySet<string>, idx: Map<string, TagInfo>, ref: string | null): Set<string> {
  const out: Set<string> = new Set(open);
  if (ref === null) { return out; }
  if (!idx.has(ref)) { throw new Error(`mindmap-folds: no file '${ref}' to open the path to`); }
  for (let c: string | null = ref; c !== null; c = idx.get(c)?.parent ?? null) { out.add(c); }
  return out;
}

/** the page's fold state after a button: expand all, collapse all, or reset
    (the default budget folds); each clears the hand folds */
export function mapFoldAction(_st: MapFoldState, action: MapFoldAction): MapFoldState {
  if (action === 'expand') { return { all: 'open', folds: [] }; }
  if (action === 'collapse') { return { all: 'shut', folds: [] }; }
  if (action === 'reset') { return { all: null, folds: [] }; }
  throw new Error(`mindmap-folds: no fold action '${String(action)}'`);
}
