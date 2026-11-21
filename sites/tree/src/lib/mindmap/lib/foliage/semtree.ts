// trimmed copy of memory-den src/den/lib/foliage/semtree.ts: the garden's validation (semtreeAge) and the foliage tiers semtree-demo reads
import type { GardenNode } from '../../adapter';

/** garbage in: a chain this deep is malformed, not a garden */
const SURVEY_DEPTH = 4000;

interface Tally { notes: number; tags: number }

/** validate the garden and count it: notes (childless) and tags under
    each node. Fails loudly on a cycle, a missing children array, or a
    missing ref (the fail fast rule: a malformed tree is a parse bug
    upstream, never something to draw around). A node cited twice by two
    lists (a DAG, not a cycle) is legal and counted at each citation. */
function survey(root: GardenNode): Map<GardenNode, Tally> {
  const tally: Map<GardenNode, Tally> = new Map();
  const onPath: Set<GardenNode> = new Set();
  const path: string[] = [];
  const visit = (n: GardenNode, depth: number): Tally => {
    if (n === null || typeof n !== 'object') { throw new Error(`semtree: a non node under "${path.join(' > ')}"`); }
    if (typeof n.ref !== 'string' || n.ref.length === 0) {
      throw new Error(`semtree: a node without a ref under "${path.join(' > ') || '(root)'}"`);
    }
    if (!Array.isArray(n.children)) { throw new Error(`semtree: node "${n.ref}" has no children array`); }
    if (onPath.has(n)) { throw new Error(`semtree: cycle at "${n.ref}" (${[...path, n.ref].join(' > ')})`); }
    if (depth > SURVEY_DEPTH) { throw new Error(`semtree: deeper than ${SURVEY_DEPTH} at "${n.ref}"`); }
    const done: Tally | undefined = tally.get(n);
    if (done !== undefined) { return done; }
    onPath.add(n);
    path.push(n.ref);
    let t: Tally;
    if (n.children.length === 0) {
      t = { notes: 1, tags: 0 };
    } else {
      t = { notes: 0, tags: 1 };
      for (const c of n.children) {
        const k: Tally = visit(c, depth + 1);
        t.notes += k.notes;
        t.tags += k.tags;
      }
    }
    path.pop();
    onPath.delete(n);
    tally.set(n, t);
    return t;
  };
  visit(root, 0);
  return tally;
}

/** AGE: the vault's size is the tree's years, log scaled so a handful
    of nodes is a knee high sapling, ~1,000 a stately tree, ~10,000 the
    hundred year giant */
export function semtreeAge(tree: GardenNode | null): number {
  const root: GardenNode = tree ?? { ref: 'garden', children: [] };
  const t: Tally = survey(root).get(root) as Tally;
  return Math.min(1, Math.log10(Math.max(1, t.notes + t.tags)) / 4);
}

/** LOD switch distances (camera to chunk centre): near inside the first,
    far past the second. Anywhere in the garden (the walking eye stands 300
    to 1,200 off the trunk) sees the near tier; the house's outside views,
    the lookout, and the hunt see the cheaper ones */
export const FOLIAGE_TIER_D: [number, number] = [1400, 2800];
