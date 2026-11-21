// copied from memory-den src/den/lib/foliage/semtree-mindmap-pick.ts
/**
 * PICKING ON THE MAP (feat_map-radial-3: "there needs to be a way to click on
 * both leaves and branches"), for every shape: what a pointer at (x, y)
 * picks, a file (its knot and label's box, the label shown or not) or a
 * note (its leaf's blade), read off the view and a camera. The page
 * (tree-demo.ts) hovers and clicks through it; the tests pick through it.
 *
 *  - a FILE's target is its knot and label box on screen (a billboard on
 *    the carousel and the radial tree; with its label hidden on the radial
 *    tree, its knot and a little round it, and its badge): within `fileReach` px of it, the
 *    nearest, the one whose middle is nearer the pointer where boxes
 *    overlap, front facing first (the radial tree also weighs a file's
 *    distance against the pivot's, so the near one wins a tie)
 *  - a NOTE's target is its blade, the nearest within the magnet's reach
 *    (pickLeaf); a leaf on a page turned away, or faded behind the pivot,
 *    is none
 *  - between the two: the file, when the pointer is nearer its box than
 *    0.8 of its distance to the nearest leaf (a leaf wins a near tie: there
 *    are many more of them)
 */
import * as THREE from 'three';
import { pickLeaf, type ScreenLeaf } from './semtree-demo';
import type { MindmapView } from './semtree-mindmap-view';

/** a file's target on screen, and its bias (facing away, far behind the pivot) */
export interface ScreenFile { ref: string; x0: number; y0: number; x1: number; y1: number; bias: number }

/** how near (px) a file's box must be to take the pointer */
export const MAP_FILE_REACH: number = 6;
/** how much a box's middle's distance from the pointer counts (px for px) */
export const MAP_PICK_MID: number = 1;

/** every shown file's target on a w x h screen from `camera` (orbiting `target`) */
export function mapScreenFiles(view: MindmapView, camera: THREE.Camera, target: THREE.Vector3, w: number, h: number): ScreenFile[] {
  const out: ScreenFile[] = [];
  const v: THREE.Vector3 = new THREE.Vector3();
  const camPos: THREE.Vector3 = camera.getWorldPosition(new THREE.Vector3());
  const pivotD: number = Math.max(1e-6, target.distanceTo(camPos));
  for (const t of view.shownTags()) {
    const f: number = view.facingOf(t);
    if (f < 0.2) { continue; }
    const cs: THREE.Vector3[] | null = view.tagCorners(t, true);
    if (cs === null) { continue; }
    let x0: number = Infinity, x1: number = -Infinity, y0: number = Infinity, y1: number = -Infinity, bad: boolean = false;
    for (const c of cs) {
      v.copy(c).project(camera);
      if (v.z > 1) { bad = true; break; }
      const sx: number = ((v.x + 1) / 2) * w, sy: number = ((1 - v.y) / 2) * h;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    if (bad) { continue; }
    const near: number = view.shape === 'radial' ? Math.max(0, cs[0].distanceTo(camPos) / pivotD - 0.6) * 6 : 0;
    out.push({ ref: t, x0, y0, x1, y1, bias: (1 - f) * 12 + near });
  }
  return out;
}

/** the file a pointer takes: within reach of its box, the best scored; d its distance (0 inside) */
export function mapFileAt(files: ScreenFile[], x: number, y: number, reach: number = MAP_FILE_REACH): { t: string; d: number } | null {
  let best: { t: string; d: number; s: number } | null = null;
  for (const f of files) {
    const d: number = Math.hypot(Math.max(0, f.x0 - x, x - f.x1), Math.max(0, f.y0 - y, y - f.y1));
    // (boxes overlapping: the one whose middle is nearer the pointer, so a
    // knot half behind another is still taken at its own middle)
    const s: number = d + f.bias + Math.hypot((f.x0 + f.x1) / 2 - x, (f.y0 + f.y1) / 2 - y) * MAP_PICK_MID;
    if (d <= reach && (best === null || s < best.s)) { best = { t: f.ref, d, s }; }
  }
  return best === null ? null : { t: best.t, d: best.d };
}

/** each note's blade on screen, in the order of `refs` (off screen: NaN, z 2):
    a folded one, one on a page turned away or faded behind the pivot, or
    one `keep` refuses */
export function mapScreenLeaves(view: MindmapView, camera: THREE.Camera, w: number, h: number, refs: string[], keep: (ref: string) => boolean = () => true): ScreenLeaf[] {
  const v: THREE.Vector3 = new THREE.Vector3();
  const turn: boolean = view.shape !== 'flat';
  return refs.map((r: string): ScreenLeaf => {
    if (!keep(r) || (turn && view.facingOf(r) < 0.3) || view.notePos(r, v) === null) { return { x: NaN, y: NaN, z: 2 }; }
    v.project(camera);
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, z: v.z };
  });
}

/** what a pointer picks: a leaf (its index in the leaves), or a file */
export function mapPickAt(files: ScreenFile[], leaves: ScreenLeaf[], x: number, y: number, reach: number): { leaf: number; tag: string | null } {
  const i: number = pickLeaf(leaves, x, y, reach, 'nearest');
  const br: { t: string; d: number } | null = mapFileAt(files, x, y);
  const dl: number = i >= 0 ? Math.hypot(leaves[i].x - x, leaves[i].y - y) : Infinity;
  if (br !== null && br.d < dl * 0.8) { return { leaf: -1, tag: br.t }; }
  return { leaf: i, tag: null };
}
