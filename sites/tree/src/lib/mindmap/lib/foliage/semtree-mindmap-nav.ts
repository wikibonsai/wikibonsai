// copied from memory-den src/den/lib/foliage/semtree-mindmap-nav.ts
/**
 * THE MAP'S NAVIGATION (feat_den-radial-map), shared by the tree demo
 * (tree-demo.ts) and the den's tree view (scene/tree-map.ts), so the two
 * read one rule set:
 *
 *  - MAP_SCALE: the map's leaf length in the world, the organic tree's own
 *    scale (both stand in the same units, so the map is never scaled down
 *    to fit a garden)
 *  - the default folds round an anchor file, as the map's shape measures them
 *  - THE CLICK on a turning map (the radial tree, the carousel): a leaf picks
 *    its note; a file's first click orbits it (the pivot), a click on the
 *    file already orbited (no note open) folds or unfolds it
 *  - THE FOLD KEYS: `]` expand all, `[` collapse all, `r` reset (never with
 *    cmd or ctrl, which reload)
 *  - the pointer's pick: a label (the overlay's, feat_map-labels: what it
 *    names), a leaf, or a file's knot, under a point on screen
 *  - THE HOVER is a label (feat_map-labels): on the map no pointer chip,
 *    no lens of nearby names, no hover card (mapHoverAids)
 *
 * Read only: every fold is view state; nothing here writes a note.
 */
import * as THREE from 'three';
import type { GardenNode } from '../../adapter';
import type { TagInfo } from './semtree-demo';
import { mapFolds, mindmapLayout, MAP_METRICS, type MapShape2d } from './semtree-mindmap';
import { mapFolds3d } from './semtree-mindmap-3d';
import { mapFoldsRadial, type RadialWedges } from './semtree-mindmap-radial';
import { mapScreenFiles, mapScreenLeaves, mapPickAt, type ScreenFile } from './semtree-mindmap-pick';
import type { MapFoldAction } from './semtree-mindmap-folds';
import type { MindmapView, MapShape } from './semtree-mindmap-view';
import { mapLabelHit } from './semtree-mindmap-labels';
import { flatBounds } from './semtree-flatmap';

/** the map's leaf length in world units (the organic tree's scale) */
export const MAP_SCALE: number = 10;
/** a leaf's magnet reach on screen, px (the demo's MAGNET_PX) */
export const MAP_MAGNET_PX: number = 22;

/** THE DEMO'S TWO MAP SHAPES (fix_flat-map-original), the canonical 2D and
    3D tree map views: the url's `shape=` read, `2d` (its alias `flat`, and
    the default) the flat map, the original mindmap; `3d` (its alias
    `radial`) the radial tree. The carousel the demo once called `3d` is
    offered no more: its old links land on the radial tree */
export type DemoMapShape = 'flat' | 'radial';
export function mapShapeOfParam(p: string | null): DemoMapShape {
  const v: string = (p ?? '').toLowerCase();
  return v === '3d' || v === 'radial' ? 'radial' : 'flat';
}
/** the url's `shape=` for a shape: `3d` for the radial tree, none for the flat map (the default) */
export function mapShapeParam(s: DemoMapShape): '3d' | null {
  return s === 'radial' ? '3d' : null;
}

/** THE CORNER SUNBURST (the radial map in the demo's corner): drawn on
    the organic tree and the 3d map (the radial tree it echoes), never on
    the 2d map (fix_flat-map-original); and only while the map flag
    (`map=0` hides it) and the aids allow */
export function demoSunburstShown(s: { view: string; shape: DemoMapShape; map: boolean; aids: boolean }): boolean {
  if (!s.map || !s.aids) { return false; }
  return !(s.view === 'map' && s.shape === 'flat');
}

/** the default folds round `anchor` (null: the root), as `shape` measures
    them (the radial shape on the wedges it was built on) */
/** THE 2D MAP's default folds fit the pane: the fitted tree no wider than
    this many times the pane's own aspect (feat_map-labels; expand all may go wider) */
export const MAP_FOLD_ASPECT: number = 2.5;
/** the pane's aspect when none is given (the demo's map pane, about) */
export const MAP_PANE_ASPECT: number = 1.4;

export function mapDefaultFolds(shape: MapShape, idx: Map<string, TagInfo>, garden: GardenNode, anchor: string | null, budget: number, opts: { wedges?: RadialWedges; aspect?: number; layout?: MapShape2d } = {}): Set<string> {
  if (shape === '3d') { return mapFolds3d(idx, garden, anchor, budget); }
  if (shape === 'radial') { return mapFoldsRadial(idx, garden, anchor, budget, opts.wedges !== undefined ? { wedges: opts.wedges } : {}); }
  // (the 2d map, the flat drawing: its compact footprint, labels on hover,
  // measures its width; and its fit's aspect, held to the pane's)
  const pane: number = opts.aspect !== undefined && Number.isFinite(opts.aspect) && opts.aspect > 0 ? opts.aspect : MAP_PANE_ASPECT;
  // (laid out for the pane, feat_wide-trees: a fan too wide for it grows a spine)
  // (in its own shape: the arch, the 2d map's default, unless another is asked for)
  // (each open set laid out once: the width and the aspect ask of the same one)
  const lays: Map<string, ReturnType<typeof mindmapLayout>> = new Map();
  const lay = (open: Set<string>) => {
    const key: string = [...open].sort().join('\n');
    let l = lays.get(key);
    if (l === undefined) { l = mindmapLayout(garden, open, MAP_METRICS, { labels: 'none', aspect: pane, layout: opts.layout ?? 'arch' }); lays.set(key, l); }
    return l;
  };
  // (the width it needs in the pane: its own, or its height's at the pane's aspect, so the fold width bounds the fit's scale)
  const width = (open: Set<string>): number => { const l = lay(open), b = flatBounds(l); return Math.max(l.bounds.x1 - l.bounds.x0, (b.y1 - b.y0) * pane); };
  const of = (open: Set<string>): number => { const b = flatBounds(lay(open)); return (b.x1 - b.x0) / Math.max(1e-6, b.y1 - b.y0); };
  // (siblings of one shape open together, and cousins: a balanced garden folds balanced)
  const shapeKey: Map<string, string> = new Map();
  const together = (r: string): string => {
    const got: string | undefined = shapeKey.get(r);
    if (got !== undefined) { return got; }
    const t: TagInfo = idx.get(r) as TagInfo;
    const k: string = `${t.notes.length}(${t.kids.map(together).join(',')})`;
    shapeKey.set(r, k);
    return k;
  };
  return mapFolds(idx, anchor, budget, { width, together, aspect: { of, max: MAP_FOLD_ASPECT * pane } });
}

/** what a click on a turning map does */
export type MapClick = { kind: 'note'; ref: string } | { kind: 'pivot'; tag: string } | { kind: 'fold'; tag: string };

/** THE CLICK: a leaf picks its note; a file orbits, or (already orbited, no
    note open) folds; nothing under the pointer is null */
export function mapClickAction(at: { note: string | null; tag: string | null }, st: { focus: string | null; note: string | null }): MapClick | null {
  if (at.note !== null) { return { kind: 'note', ref: at.note }; }
  if (at.tag === null) { return null; }
  if (st.focus === at.tag && st.note === null) { return { kind: 'fold', tag: at.tag }; }
  return { kind: 'pivot', tag: at.tag };
}

/** A BRANCH CLICK on the demo's maps (feat_map-labels, the user's): it folds
    or unfolds the branch, on the 2d map and the 3d tree alike; no focus, no
    camera flight (a double click orbits it on the 3d tree; `f` and Esc go
    back to the trunk) */
export function mapBranchClick(_shape: 'flat' | 'radial'): 'fold' {
  return 'fold';
}
/** THE CLICK GRAMMAR on the maps (feat_map-labels; feat_den-map-port, the
    user's "click a name to open it, click a knot to fold it"), one for the
    2d map and the 3d tree, the demo's, the den's and the plugin's:
    - a click selects, the camera still (but for a nudge to keep it in
      view): a leaf, or its name, picked; a branch's KNOT folds or unfolds
      it; its NAME (a label's text) opens its index file and focuses it
    - a double click flies the camera to it (the 3d tree orbits it; the 2d
      map frames it), a leaf picked too, a branch left as the two clicks
      before it left it
    The pick tells a name from a knot (mapLabelHit's `name`): a label's text
    wins the geometry under it, so a name click never folds and a knot click
    never opens */
export type MapClickAct = 'pick' | 'fold' | 'open' | 'none';
export function mapClickGrammar(_shape: 'flat' | 'radial', what: 'leaf' | 'branch', clicks: 1 | 2, on: 'knot' | 'name' = 'knot'): { act: MapClickAct; camera: 'keep' | 'fly' } {
  if (clicks === 2) { return { act: what === 'leaf' ? 'pick' : 'none', camera: 'fly' }; }
  if (what === 'leaf') { return { act: 'pick', camera: 'keep' }; }
  return { act: on === 'name' ? 'open' : 'fold', camera: 'keep' };
}
/** THE HINT for what the pointer is over: a branch's two targets, a leaf's one; null for nothing */
export function mapHoverHint(at: { note: string | null; tag: string | null }): string | null {
  if (at.note !== null) { return 'click to open'; }
  return at.tag !== null ? 'click the name to open · click the knot to fold' : null;
}
/** THE NODE KEYS (the hovered node, else the walk's): `Enter` opens it, `Space` folds or unfolds it; never with a modifier */
export function mapNodeKey(e: { key: string; metaKey?: boolean; ctrlKey?: boolean; altKey?: boolean }): 'open' | 'fold' | null {
  if (e.metaKey === true || e.ctrlKey === true || e.altKey === true) { return null; }
  if (e.key === 'Enter') { return 'open'; }
  return e.key === ' ' || e.key === 'Spacebar' ? 'fold' : null;
}
/** how far in from the screen's edge (NDC) a clicked knot is kept after its fold */
export const MAP_KEEP_NDC: number = 0.85;
/** KEEP A KNOT IN VIEW after a fold: where (NDC) to bring it, just inside
    the margin, or null when it is in view (the camera stays put) */
export function mapKeepInView(x: number, y: number, k: number = MAP_KEEP_NDC): [number, number] | null {
  if (Math.abs(x) <= k && Math.abs(y) <= k) { return null; }
  return [Math.max(-k, Math.min(k, x)), Math.max(-k, Math.min(k, y))];
}

/** THE FOLD KEYS: the action a key asks for, or null */
export function mapFoldKey(e: { key: string; metaKey?: boolean; ctrlKey?: boolean }): MapFoldAction | null {
  if (e.metaKey === true || e.ctrlKey === true) { return null; }
  if (e.key === ']') { return 'expand'; }
  if (e.key === '[') { return 'collapse'; }
  if (e.key === 'r' || e.key === 'R') { return 'reset'; }
  return null;
}

/** THE HOVER'S AIDS in the demo (feat_map-labels): on the map a hovered
    leaf or branch is named by its own label (semtree-mindmap-labels.ts),
    so neither the excentric lens (the nearby notes' names beside the
    pointer) nor the hover card rides the pointer there; the organic tree,
    which labels nothing of its own, keeps both */
export function mapHoverAids(view: 'tree' | 'grid' | 'map'): { lens: boolean; card: boolean; numbers: boolean } {
  const map: boolean = view === 'map';
  // (numbers: the sibling ordering cue on a picked leaf's twig, the organic tree's alone)
  return { lens: !map, card: !map, numbers: !map };
}

/** the pointer's pick at (x, y) px of a w x h screen: a note's leaf, or a
    file's knot (semtree-mindmap-pick.ts), from `camera` orbiting `target` */
export function mapPointerPick(view: MindmapView, camera: THREE.Camera, target: THREE.Vector3, w: number, h: number, x: number, y: number, reach: number = MAP_MAGNET_PX, labels: boolean = true): { note: string | null; tag: string | null; name?: true } {
  const refs: string[] = view.shownNotes();
  const files: ScreenFile[] = mapScreenFiles(view, camera, target, w, h);
  // (feat_tree-morph: what is DRAWN under the pointer answers first, so the
  // clickable tree is the tree you see: a label shown over the pointer (it
  // draws over everything), then the leaf or knot a ray meets first (a leaf
  // faded behind the pivot is drawn, so it is met, where the screen's magnet
  // below skips it), then the magnet's near miss)
  // (the radial tree's labels are the overlay's, placed in px: one under the pointer names what it picks)
  const lab: { note: string | null; tag: string | null; name: true } | null = labels && view.labelLayer === 'overlay' ? mapLabelHit(view.labelBoxes(), (k: string) => view.labelKeyAlpha(k), x, y) : null;
  if (lab !== null) { return lab; }
  for (const f of files) {
    if (view.labelLayer === 'scene' && view.labelAlpha(f.ref) >= 0.5 && x >= f.x0 && x <= f.x1 && y >= f.y0 && y <= f.y1) { return { note: null, tag: f.ref }; }
  }
  if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera === true || (camera as THREE.OrthographicCamera).isOrthographicCamera === true) {
    RAY.setFromCamera(NDC.set((x / Math.max(1, w)) * 2 - 1, -((y / Math.max(1, h)) * 2 - 1)), camera);
    const hit: { note: string | null; tag: string | null } | null = view.rayPick(RAY);
    if (hit !== null) { return hit; }
  }
  const at: { leaf: number; tag: string | null } = mapPickAt(files, mapScreenLeaves(view, camera, w, h, refs), x, y, reach);
  return { note: at.leaf >= 0 ? refs[at.leaf] : null, tag: at.tag };
}
const RAY: THREE.Raycaster = new THREE.Raycaster();
const NDC: THREE.Vector2 = new THREE.Vector2();
