// copied from memory-den src/den/lib/foliage/semtree-mindmap-orbit.ts
/**
 * THE PIVOT (feat_map-radial): the map's turntable camera, orbiting what you
 * clicked. The user's words: "if clicking on a branch or leaf, the camera
 * should orbit the clicked entity".
 *
 * An orbit is a target (the pivot) and a place on a sphere round it: a
 * bearing (theta from +x toward +z, as the sunburst's), an elevation and a
 * distance. Dragging turns it (orbitTurn: the target and the distance kept);
 * a pick eases the pivot to the picked thing (mapPivot):
 *  - a file: the pivot is its knot as its fold lands; the camera turns so
 *    the branch faces you (the radial tree: out past the knot, seen from the
 *    trunk; the carousel: its page's own bearing) and stands back far enough
 *    to hold its whole subtree
 *  - a leaf: the pivot is the leaf; the camera comes in close enough to read
 *    its label, its bearing kept unless asked
 *  - nothing (Esc, fit): the pivot goes back on the trunk's axis, the whole
 *    tree framed, the bearing kept
 *
 * The trunk's axis is the map's own origin in the world, wherever its group
 * stands (the demo's at the world's origin, the den's out in its garden).
 *
 * Pure: three's maths only; the page eases between orbits (orbitLerp) or
 * jumps under reduced motion.
 */
import * as THREE from 'three';
import { MAP_METRICS } from './semtree-mindmap';

export type V3 = [number, number, number];
/** the camera round its pivot (lat: the carousel's sideways shift, in world units) */
export interface MapOrbit { tx: number; ty: number; tz: number; b: number; el: number; d: number; lat?: number }
/** what the pivot reads off a map view */
export interface PivotView {
  shape: string;
  group: THREE.Object3D;
  landedPos(ref: string, out: THREE.Vector3): THREE.Vector3 | null;
  bounds(ref?: string | null): THREE.Box3;
  /** (the points that hold a subtree, tighter than its box, where a shape has them) */
  framePoints?(ref?: string | null): THREE.Vector3[] | null;
  pageFrame(ref: string | null): { bearing: number | null };
}

export const MAP_PIVOT = {
  /** the look down on a picked branch, and on the whole tree */
  el: 0.32, fitEl: 0.36,
  /** a leaf framed this many leaf lengths round it */
  leafD: 8,
  /** room round a framed box */
  margin: 1.08,
};

/** the orbit a camera at `pos` looking at `target` is on */
export function orbitOf(pos: V3, target: V3, lat = 0): MapOrbit {
  const x: number = pos[0] - target[0], y: number = pos[1] - target[1], z: number = pos[2] - target[2];
  const d: number = Math.hypot(x, y, z);
  return { tx: target[0], ty: target[1], tz: target[2], b: Math.atan2(z, x), el: d > 1e-12 ? Math.asin(Math.max(-1, Math.min(1, y / d))) : 0, d, lat };
}
/** an orbit's camera place and target */
export function orbitPose(o: MapOrbit): { pos: V3; target: V3 } {
  const c: number = Math.cos(o.el);
  return { pos: [o.tx + c * Math.cos(o.b) * o.d, o.ty + Math.sin(o.el) * o.d, o.tz + c * Math.sin(o.b) * o.d], target: [o.tx, o.ty, o.tz] };
}
/** turned round its pivot: the target and the distance kept */
export function orbitTurn(o: MapOrbit, db: number, del: number, elRange: [number, number] = [-Math.PI / 2 + 1e-3, Math.PI / 2 - 1e-3]): MapOrbit {
  return { ...o, b: o.b + db, el: Math.max(elRange[0], Math.min(elRange[1], o.el + del)) };
}
/** between two orbits at k in [0, 1] (the caller eases k), the short way round */
export function orbitLerp(a: MapOrbit, b: MapOrbit, k: number): MapOrbit {
  let db: number = (b.b - a.b) % (Math.PI * 2);
  if (db > Math.PI) { db -= Math.PI * 2; } else if (db < -Math.PI) { db += Math.PI * 2; }
  const l = (x: number, y: number): number => x + (y - x) * k;
  return { tx: l(a.tx, b.tx), ty: l(a.ty, b.ty), tz: l(a.tz, b.tz), b: a.b + db * k, el: l(a.el, b.el), d: l(a.d, b.d), lat: l(a.lat ?? 0, b.lat ?? 0) };
}

/** a box's eight corners */
const cornersOf = (box: THREE.Box3): THREE.Vector3[] => {
  const out: THREE.Vector3[] = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) { out.push(new THREE.Vector3(x, y, z)); }
  return out;
};
/** what holds a file's subtree (null: the whole tree): the view's points where it has them, else its box's corners */
const holdOf = (view: PivotView, ref: string | null): THREE.Vector3[] => view.framePoints?.(ref) ?? cornersOf(view.bounds(ref));
/** how far back to stand from `at`, looking along the orbit's bearing and elevation, so every point is in frame */
function distanceFor(pts: THREE.Vector3[], at: THREE.Vector3, b: number, el: number, cam: { fov: number; aspect: number }, least: number): number {
  const tv: number = Math.tan((cam.fov * Math.PI) / 360), th: number = tv * cam.aspect;
  // the camera's frame: it looks back along `back` (from the camera to the target is -back)
  const back: THREE.Vector3 = new THREE.Vector3(Math.cos(el) * Math.cos(b), Math.sin(el), Math.cos(el) * Math.sin(b));
  const right: THREE.Vector3 = new THREE.Vector3(-Math.sin(b), 0, Math.cos(b));
  const up: THREE.Vector3 = back.clone().cross(right).negate().normalize();
  let d: number = least;
  const p: THREE.Vector3 = new THREE.Vector3();
  for (const q of pts) {
    p.copy(q).sub(at);
    const toward: number = p.dot(back), across: number = Math.abs(p.dot(right)), high: number = Math.abs(p.dot(up));
    // (a corner at depth `toward` toward the camera fits once d - toward holds it)
    d = Math.max(d, toward + (across * MAP_PIVOT.margin) / th, toward + (high * MAP_PIVOT.margin) / tv);
  }
  return d;
}

/**
 * THE PIVOT for a pick on a map view (null: the trunk, the whole tree):
 * the orbit to ease to from `cur`. Throws on a file or note not shown.
 */
export function mapPivot(view: PivotView, pick: { tag: string } | { note: string } | null, cur: MapOrbit, cam: { fov: number; aspect: number }, opts: { bearing?: number | null } = {}): MapOrbit {
  const S: number = view.group.scale.x;
  // (the trunk's axis in the world: the map's own origin, wherever it stands; the den's garden puts it out by the house)
  view.group.updateMatrixWorld();
  const o: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(view.group.matrixWorld);
  if (pick === null) {
    const box: THREE.Box3 = view.bounds(null);
    const at: THREE.Vector3 = new THREE.Vector3(o.x, (box.min.y + box.max.y) / 2, o.z);
    const b: number = opts.bearing ?? cur.b;
    return { tx: at.x, ty: at.y, tz: at.z, b, el: MAP_PIVOT.fitEl, d: distanceFor(holdOf(view, null), at, b, MAP_PIVOT.fitEl, cam, S * 4), lat: 0 };
  }
  const ref: string = 'tag' in pick ? pick.tag : pick.note;
  const at: THREE.Vector3 | null = view.landedPos(ref, new THREE.Vector3());
  if (at === null) { throw new Error(`mindmap-orbit: no shown ${'tag' in pick ? 'file' : 'note'} '${ref}' to pivot on`); }
  if ('note' in pick) {
    const d: number = S * MAP_METRICS.leaf * MAP_PIVOT.leafD;
    return { tx: at.x, ty: at.y, tz: at.z, b: opts.bearing ?? cur.b, el: cur.el, d, lat: 0 };
  }
  // a branch faces you: the carousel's page bearing, the radial tree's own (seen from the trunk)
  let b: number = cur.b;
  if (opts.bearing !== undefined && opts.bearing !== null) { b = opts.bearing; }
  else if (view.shape === '3d') { b = view.pageFrame(ref).bearing ?? cur.b; }
  else if (Math.hypot(at.x - o.x, at.z - o.z) > S * 0.5) { b = Math.atan2(at.z - o.z, at.x - o.x); }
  return { tx: at.x, ty: at.y, tz: at.z, b, el: MAP_PIVOT.el, d: distanceFor(holdOf(view, ref), at, b, MAP_PIVOT.el, cam, S * 3), lat: 0 };
}
