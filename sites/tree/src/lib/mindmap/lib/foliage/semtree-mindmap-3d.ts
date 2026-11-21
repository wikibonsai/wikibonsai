// copied from memory-den src/den/lib/foliage/semtree-mindmap-3d.ts
/**
 * THE 3D MAP's layout (feat_mindmap-3d, `view=map&shape=3d`): the flat map
 * of semtree-mindmap.ts folded into a CAROUSEL OF PAGES round the trunk.
 *
 *  - the trunk stands upright at the origin; the root's knot, label and its
 *    own notes' spray stay on it, exactly where the flat map has them (the
 *    view turns that spray to face the camera, round the trunk)
 *  - each top level branch (a depth 1 index file and all under it) is its
 *    own PAGE: a vertical half plane out of the trunk's axis at the bearing
 *    its wedge has in the radial sunburst (the middle of topSectors' wedge,
 *    crownWedges' first ring), so a branch's colour and direction agree in
 *    both views, and the pages come in the bands' order
 *  - on its page a branch is laid out by today's flat layout, alone
 *    (mindmapLayout of the subtree, its label widths the garden's own per
 *    depth, so equal branches get identical pages whatever their names),
 *    shifted out along the page (`du`) and up to the root's stalk top and a
 *    link's rise (`dy`): a page's in plane (u, y) IS its flat layout
 *
 * PAGES NEVER MEET (the choice, and why): pages are half planes through one
 * axis, so two neighbours are closest at the axis and part linearly outward;
 * two slabs `half` thick (the page's depth: wood, knots, leaves, labels)
 * `gap` apart in bearing can only meet within half / tan(gap / 2) of the
 * axis, however wide either branch is. So a page is PUSHED OUT FROM THE
 * TRUNK: it starts at the least radius that clears both its neighbours
 * (pageRadii, with the flat map's `sep` as margin), and nothing on it
 * reaches in past that. The other way, an angular share proportional to
 * each page's width, would move the pages off their sunburst bearings, and
 * the two views would no longer agree. A radius from the bearings alone
 * keeps a balanced garden rotationally balanced (equal wedges, equal gaps,
 * equal radii, identical pages), and a fold on one page moves no other.
 * (The cost: two thin wedges side by side push both their pages out, a
 * long first link from the trunk; only those two.)
 *
 * The trunk's own spray stands under every page (the pages hang a link's
 * rise above the root's stalk top), so it never meets one as it turns.
 *
 * Pure and deterministic, in leaf lengths, as the flat layout; facing and
 * the page frame are plain trigonometry here, the view draws.
 */
import type { GardenNode } from '../../adapter';
import { topSectors, type TagInfo } from './semtree-demo';
import {
  mindmapLayout, mapFolds, mapDepthWidths, MAP_METRICS, MAP_FOLD_WIDTH,
  type MindmapLayout, type MapTag, type MapNote, type MapMetrics,
} from './semtree-mindmap';

/** a page's depth (half, each side of its plane) and the least radius it starts at, in leaf lengths */
export const MAP_PAGE = { half: 0.7, r0: 1.5 };

/** a top level branch's wedge of the sunburst (radians, a0 < a1, theta from +x toward +z) */
export interface PageSector { ref: string; a0: number; a1: number }
/** a top level branch's page */
export interface MapPage {
  ref: string; index: number;
  /** its bearing (its wedge's middle) and its wedge */
  theta: number; a0: number; a1: number;
  /** where it starts, out from the trunk's axis (pageRadii) */
  radius: number;
  /** a point (x, y) of its own flat layout stands at u = x + du out along the page, y + dy up */
  du: number; dy: number;
  /** the branch's own flat layout (its top file the root, at depth 0) */
  lay: MindmapLayout;
}
/** the carousel: every file and note in the page's frame (x: out along its
    page, or across the trunk for the root's own), the pages, and which page
    each file and note is on (absent: the trunk's own) */
export interface Mindmap3dLayout extends MindmapLayout {
  pages: MapPage[];
  page: Map<string, number>;
}

const TAU: number = Math.PI * 2;
const finite = (a: number, what: string): void => {
  if (!Number.isFinite(a)) { throw new Error(`mindmap-3d: ${what} must be a finite bearing (got ${a})`); }
};

/** the camera bearing a page reads flat from (its outward run to the reader's right) */
export function pageBearing(theta: number): number {
  finite(theta, 'a page bearing');
  return theta + Math.PI / 2;
}
/** how far a page faces a camera at bearing `cam` round the trunk: 1 flat on, 0 edge on, -1 from behind */
export function pageFacing(theta: number, cam: number): number {
  finite(theta, 'a page bearing'); finite(cam, 'a camera bearing');
  return Math.sin(cam - theta);
}
/** a point of a page's frame (u out along it, y up, z toward its reader) in the map's own frame */
export function pageToWorld(theta: number, u: number, y: number, z: number): [number, number, number] {
  const c: number = Math.cos(theta), s: number = Math.sin(theta);
  return [u * c - z * s, y, u * s + z * c];
}
/** each page's start, out from the trunk: the least that clears both its
    neighbours (a pair whose wedges' middles are `gap` apart can only meet
    within (half + sep / 2) / tan(gap / 2) of the axis), never under the
    trunk's own clearance; one page, or a gap of half a turn, needs only that */
export function pageRadii(thetas: number[], mt: MapMetrics = MAP_METRICS): number[] {
  thetas.forEach((t: number) => finite(t, 'a page bearing'));
  const n: number = thetas.length;
  if (n < 2) { return thetas.map((): number => MAP_PAGE.r0); }
  const need = (gap: number): number => {
    if (gap <= 1e-9) { throw new Error('mindmap-3d: two pages share one bearing'); }
    return gap >= Math.PI ? MAP_PAGE.r0 : Math.max(MAP_PAGE.r0, (MAP_PAGE.half + mt.sep / 2) / Math.tan(gap / 2));
  };
  const a: number[] = thetas.map((t: number) => ((t % TAU) + TAU) % TAU);
  const order: number[] = a.map((_: number, i: number) => i).sort((i: number, j: number) => a[i] - a[j]);
  const out: number[] = new Array(n).fill(MAP_PAGE.r0);
  for (let k = 0; k < n; k++) {
    const i: number = order[k], j: number = order[(k + 1) % n];
    const r: number = need(k + 1 < n ? a[j] - a[i] : a[j] + TAU - a[i]);
    out[i] = Math.max(out[i], r); out[j] = Math.max(out[j], r);
  }
  return out;
}
/** the page that faces a camera at bearing `cam` the most (-1: no pages) */
export function facingPage(lay: Mindmap3dLayout, cam: number): number {
  let best: number = -1, bf: number = -Infinity;
  for (const p of lay.pages) { const f: number = pageFacing(p.theta, cam); if (f > bf + 1e-12) { bf = f; best = p.index; } }
  return best;
}
/** the widest page (the flat map's width for one page: what a screen must hold) */
export function pageWidth(lay: Mindmap3dLayout): number {
  if (lay.pages.length === 0) { return lay.bounds.x1 - lay.bounds.x0; }
  return Math.max(...lay.pages.map((p: MapPage) => p.lay.bounds.x1 - p.lay.bounds.x0));
}

/** the sunburst's first ring, as the pages' sectors */
export function mapPageSectors(garden: GardenNode): PageSector[] {
  return topSectors(garden).map((s) => ({ ref: s.ref, a0: s.a0, a1: s.a1 }));
}

const refsOf = (g: GardenNode, out: Set<string>): Set<string> => { out.add(g.ref); for (const c of g.children) { if (c.children.length > 0) { refsOf(c, out); } } return out; };

/**
 * THE CAROUSEL'S LAYOUT: the flat map's files and notes, each top level
 * branch on its own page. `open` as mindmapLayout's (null: every file);
 * `sectors` the branches' sunburst wedges in list order (by default the
 * sunburst's own, mapPageSectors). Throws on a malformed garden, an open
 * file the garden lacks, or sectors that miss or add a branch.
 */
export function mindmap3dLayout(garden: GardenNode, open: ReadonlySet<string> | null = null, mt: MapMetrics = MAP_METRICS, sectors?: PageSector[]): Mindmap3dLayout {
  // (the flat layout reads and checks the garden, the open files and the metrics)
  const whole: MindmapLayout = mindmapLayout(garden, open, mt);
  const files: GardenNode[] = garden.children.filter((c: GardenNode) => c.children.length > 0);
  const sec: PageSector[] = sectors ?? (files.length > 0 ? mapPageSectors(garden) : []);
  const fileRefs: string[] = files.map((f: GardenNode) => f.ref);
  for (const s of sec) {
    if (!fileRefs.includes(s.ref)) { throw new Error(`mindmap-3d: a sector names '${s.ref}', which is no top level branch of the garden`); }
    if (!Number.isFinite(s.a0) || !Number.isFinite(s.a1) || !(s.a1 > s.a0)) { throw new Error(`mindmap-3d: '${s.ref}' has no wedge (${s.a0}..${s.a1})`); }
  }
  if (sec.length !== files.length || sec.some((s: PageSector, i: number) => s.ref !== fileRefs[i])) {
    throw new Error(`mindmap-3d: the sectors (${sec.map((s: PageSector) => s.ref).join(', ')}) are not the garden's ${files.length} top level branches in list order`);
  }
  const rootOpen: boolean = open === null || open.has(garden.ref);
  if (files.length === 0 || !rootOpen) {
    return { ...whole, pages: [], page: new Map() };
  }
  const widths: number[] = mapDepthWidths(garden, mt);
  // the trunk's own: the root, its label and its notes' spray, exactly as the flat map has them
  const rootT: MapTag = { ...whole.tags[0], kids: [...fileRefs] };
  const trunkNotes: MapNote[] = whole.notes.filter((n: MapNote) => n.tag === rootT.ref);
  const half: number = Math.max(rootT.labelW / 2, mt.knot);
  const trunk = { bounds: { x0: -half, x1: half, y0: -mt.knot, y1: rootT.labelTop } };
  for (const n of trunkNotes) {
    trunk.bounds.x0 = Math.min(trunk.bounds.x0, n.x - mt.col / 2); trunk.bounds.x1 = Math.max(trunk.bounds.x1, n.x + mt.col / 2);
    trunk.bounds.y1 = Math.max(trunk.bounds.y1, n.y + mt.leaf);
  }
  const radii: number[] = pageRadii(sec.map((s: PageSector) => (s.a0 + s.a1) / 2), mt);
  const dy: number = rootT.stalkTop + mt.level;
  const tags: MapTag[] = [rootT], notes: MapNote[] = [...trunkNotes];
  const tag: Map<string, MapTag> = new Map([[rootT.ref, rootT]]), note: Map<string, MapNote> = new Map(trunkNotes.map((n: MapNote) => [n.ref, n]));
  const page: Map<string, number> = new Map();
  const bounds = { ...trunk.bounds };
  const pages: MapPage[] = files.map((f: GardenNode, i: number): MapPage => {
    const inSub: Set<string> = refsOf(f, new Set());
    const lay: MindmapLayout = mindmapLayout(f, open === null ? null : new Set([...open].filter((r: string) => inSub.has(r))), mt, { depthW: widths.slice(1) });
    const radius: number = radii[i];
    const du: number = radius - lay.bounds.x0;
    for (const t of lay.tags) {
      const u: MapTag = {
        ...t, x: t.x + du, y: t.y + dy, labelBottom: t.labelBottom + dy, labelTop: t.labelTop + dy, stalkTop: t.stalkTop + dy,
        depth: t.depth + 1, parent: t.parent ?? garden.ref, top: f.ref, kids: [...t.kids], notes: [...t.notes],
      };
      tags.push(u); tag.set(u.ref, u); page.set(u.ref, i);
    }
    for (const n of lay.notes) {
      const u: MapNote = { ...n, x: n.x + du, y: n.y + dy };
      notes.push(u); note.set(u.ref, u); page.set(u.ref, i);
    }
    bounds.x1 = Math.max(bounds.x1, lay.bounds.x1 + du);
    bounds.y1 = Math.max(bounds.y1, lay.bounds.y1 + dy);
    const s: PageSector = sec[i];
    return { ref: f.ref, index: i, theta: (s.a0 + s.a1) / 2, a0: s.a0, a1: s.a1, radius, du, dy, lay };
  });
  bounds.x0 = Math.min(bounds.x0, 0);
  return { tags, notes, tag, note, bounds, metrics: mt, pages, page };
}

/** THE 3D DEFAULT FOLDS: mapFolds' rule, its width the widest page's (a
    screen holds one page flat on, not the whole carousel) */
export function mapFolds3d(idx: Map<string, TagInfo>, garden: GardenNode, focus: string | null, budget: number, opts: { maxWidth?: number; metrics?: MapMetrics; sectors?: PageSector[] } = {}): Set<string> {
  const mt: MapMetrics = opts.metrics ?? MAP_METRICS;
  const files: boolean = garden.children.some((c: GardenNode) => c.children.length > 0);
  const sec: PageSector[] = opts.sectors ?? (files ? mapPageSectors(garden) : []);
  return mapFolds(idx, focus, budget, { maxWidth: opts.maxWidth ?? MAP_FOLD_WIDTH, metrics: mt, width: (open: Set<string>) => pageWidth(mindmap3dLayout(garden, open, mt, sec)) });
}
