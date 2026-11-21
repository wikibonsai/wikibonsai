// copied from memory-den src/den/lib/room/tree-view.ts
/**
 * THE TREE VIEW's settings, keys and routes (feat_den-radial-map). The tree
 * view mode (Den.svelte: click the garden's tree, orbit it, read its notes)
 * shows the semtree one of two ways, the player's choice:
 *
 *  - 'radial' (the default): the radial map, the semtree to interact with
 *    and navigate (scene/tree-map.ts: the tree demo's map, in the skin's
 *    theme, standing where the organic tree stands)
 *  - 'organic': the organic tree itself, as the garden grows it
 *
 * The choice is a VIEW SETTING (the machine's storage, beside the HUD's
 * panels, `den.treeHud`), never written to the vault. Pure: Den.svelte keeps
 * the state and hands in its storage.
 */
import { mapClickGrammar, mapFoldKey, mapNodeKey, type MapClick } from '../foliage/semtree-mindmap-nav';
import { isMapLabelKey } from '../foliage/semtree-mindmap-labels';

export type TreeShape = 'radial' | 'organic';
export const TREE_SHAPES: TreeShape[] = ['radial', 'organic'];
export const TREE_SHAPE_DEFAULT: TreeShape = 'radial';
/** where the choice is kept (a view setting, as den.treeHud) */
export const TREE_SHAPE_KEY: string = 'den.treeShape';

/** the storage the settings live in (localStorage's shape; null for none) */
export type ViewStore = Pick<Storage, 'getItem' | 'setItem'> | null | undefined;

/** the tree view's shape as kept (the default when nothing, or something
    else, is kept, or the storage refuses) */
export function readTreeShape(store: ViewStore): TreeShape {
  try {
    const v: string | null = store?.getItem(TREE_SHAPE_KEY) ?? null;
    return (TREE_SHAPES as string[]).includes(v ?? '') ? (v as TreeShape) : TREE_SHAPE_DEFAULT;
  } catch {
    return TREE_SHAPE_DEFAULT;
  }
}

/** keep the choice (a refusing storage keeps it for this visit only) */
export function writeTreeShape(store: ViewStore, shape: TreeShape): void {
  try { store?.setItem(TREE_SHAPE_KEY, shape); } catch { /* storage off: the toggle still holds for this visit */ }
}

export const otherTreeShape = (s: TreeShape): TreeShape => (s === 'radial' ? 'organic' : 'radial');

/** THE GARDEN'S TREE (feat_garden-map-tree, an experiment): what stands in
    the garden while walking: the radial map, expanded whole (within expand
    all's cap), its labels hidden ('map'), or the organic tree ('organic').
    A view setting beside den.treeShape, never the vault. Out of the tree
    view the garden always shows this, whichever face the tree view was
    left on (the tree view's toggle is the tree view's own) */
export type GardenFace = 'map' | 'organic';
export const GARDEN_FACES: GardenFace[] = ['map', 'organic'];
/** everyone starts on the organic tree; the map is the option the nav's tree button flips to */
export const GARDEN_FACE_DEFAULT: GardenFace = 'organic';
export const GARDEN_FACE_KEY: string = 'den.gardenTree';

/** the garden's tree as kept (the default when nothing, or something else, is kept, or the storage refuses) */
export function readGardenFace(store: ViewStore): GardenFace {
  try {
    const v: string | null = store?.getItem(GARDEN_FACE_KEY) ?? null;
    return (GARDEN_FACES as string[]).includes(v ?? '') ? (v as GardenFace) : GARDEN_FACE_DEFAULT;
  } catch {
    return GARDEN_FACE_DEFAULT;
  }
}

/** keep the garden's tree (a refusing storage keeps it for this visit only) */
export function writeGardenFace(store: ViewStore, face: GardenFace): void {
  try { store?.setItem(GARDEN_FACE_KEY, face); } catch { /* storage off: the choice still holds for this visit */ }
}

export const otherGardenFace = (f: GardenFace): GardenFace => (f === 'map' ? 'organic' : 'map');

/** the keys the den walks and turns with (held-key walking, Den.svelte) */
export const DEN_MOVE_KEYS: Set<string> = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 's', 'a', 'd', 'W', 'S', 'A', 'D']);

/** what a key does in the tree view (Esc and the walking keys are the den's own, handled before) */
export type TreeViewKey = 'expand' | 'collapse' | 'reset' | 'trunk' | 'in' | 'out' | 'labels' | 'open' | 'fold';

/** THE FOLDS' CONTROLS (feat_tree-morph): expand, collapse and reset are
    the map's own, a group of their own beside the face's toggle: shown on
    the map only, and held (shown, disabled) while the morph runs */
export function treeFoldControls(shape: TreeShape, morphing: boolean = false): { shown: boolean; enabled: boolean } {
  return { shown: shape === 'radial', enabled: shape === 'radial' && !morphing };
}

/** a key in the tree view: the radial map's folds (`]` `[` `r`) and its
    labels setting (`l`, feat_den-map-port), on the map only and never mid
    morph; back to the trunk (`f`), the camera in and out (`=` `+`, `-`);
    null for none */
export function treeViewKey(e: { key: string; metaKey?: boolean; ctrlKey?: boolean }, shape: TreeShape, morphing: boolean = false): TreeViewKey | null {
  if (e.metaKey === true || e.ctrlKey === true) { return null; }
  const k: string = e.key;
  if (k === 'f' || k === 'F') { return 'trunk'; }
  if (k === '=' || k === '+') { return 'in'; }
  if (k === '-') { return 'out'; }
  if (!treeFoldControls(shape, morphing).enabled) { return null; }
  // (feat_den-map-port: Enter opens the hovered node, Space folds it)
  return isMapLabelKey(e) ? 'labels' : mapNodeKey(e) ?? mapFoldKey(e);
}

/** a node's name as the tree view says it (its hover chip, the leaf note
    view's title): the ref, a short lowercase type prefix (`bk.`, `i.`)
    dropped and its dashes as spaces */
export function treeNodeLabel(ref: string): string {
  return ref.replace(/^[a-z]{1,3}\./, '').replace(/-/g, ' ');
}

/** where a click on the radial map takes the den */
export type TreeRoute = { kind: 'open-note'; ref: string } | { kind: 'orbit'; ref: string } | { kind: 'fold'; ref: string };

/** a map click's route: a leaf opens its note in the leaf note view (the
    den's reader, as a picked leaf of the organic tree does), a file orbits,
    or folds */
export function treeMapRoute(c: MapClick | null): TreeRoute | null {
  if (c === null) { return null; }
  if (c.kind === 'note') { return { kind: 'open-note', ref: c.ref }; }
  return c.kind === 'pivot' ? { kind: 'orbit', ref: c.tag } : { kind: 'fold', ref: c.tag };
}

/** a gesture on the radial map (feat_den-map-port): what it does and whether the eye flies */
export type TreeGesture = { kind: 'open-note' | 'open-index' | 'fold' | 'orbit'; ref: string; camera: 'keep' | 'fly' };
/** THE CLICK GRAMMAR on the den's map, the demo's (mapClickGrammar): a
    click selects, the eye still but for a nudge to keep it in view (a leaf,
    or its name, opens its note in the leaf note view; a branch's knot folds
    or unfolds it; its name opens its index file, focused); a double click
    flies (a leaf's note opened, the eye in on it; a branch orbited);
    nothing under the pointer is null */
export function treeMapGesture(at: { note: string | null; tag: string | null; name?: boolean }, clicks: 1 | 2): TreeGesture | null {
  const ref: string | null = at.note ?? at.tag;
  if (ref === null) { return null; }
  const g = mapClickGrammar('radial', at.note !== null ? 'leaf' : 'branch', clicks, at.name === true ? 'name' : 'knot');
  if (g.act === 'pick') { return { kind: 'open-note', ref, camera: g.camera }; }
  if (g.act === 'open') { return { kind: 'open-index', ref, camera: g.camera }; }
  if (g.act === 'fold') { return { kind: 'fold', ref, camera: g.camera }; }
  return { kind: 'orbit', ref, camera: g.camera };
}
