import type { GardenNode } from './adapter';
import { tagIndex, type TagInfo } from './lib/foliage/semtree-demo';
import { MAP_BUDGET } from './lib/foliage/semtree-mindmap-view';
import { mapDefaultFolds } from './lib/foliage/semtree-mindmap-nav';
import { foldBase, mapFoldAction, withHandFolds, handFoldsOf, type MapAll, type MapFoldAction } from './lib/foliage/semtree-mindmap-folds';
import { mountFlatMap, type FlatMap } from './lib/foliage/semtree-flatmap-draw';
import { setMapLabelDots } from './lib/foliage/semtree-mindmap-labels-draw';
import { flatTheme, type FlatPaperId, type FlatTheme } from './lib/foliage/semtree-flatmap-look';
import type { FlatHit } from './lib/foliage/semtree-flatmap';
import { gardenTreeTone } from './lib/foliage/semtree-world';
import { treeViewKey, type TreeViewKey } from './lib/room/tree-view';
import type { MindmapHover, MindmapMount, MindmapMountOpts } from './mount';


// one `=` or `-` press
const KEY_ZOOM: number = 1.25;

// memory-den's 2D map: the flat drawing on a 2D canvas (no WebGL), markmap's look and feel
export function mountFlatMindmap(host: HTMLElement, garden: GardenNode, opts: MindmapMountOpts): MindmapMount {
  const reducedMotion: boolean = opts.reducedMotion;
  const idx: Map<string, TagInfo> = tagIndex(garden);
  setMapLabelDots(opts.labelDots);
  const paper: FlatPaperId = opts.paper;
  const th: FlatTheme = flatTheme(idx, { theme: opts.theme, tone: gardenTreeTone(opts.skin), paper });
  // memory-den's default folds at first (the top levels open, the rest folded with their "+N"), so a wide tree reads at fit
  let all: MapAll | null = null;
  let hand: string[] = [];
  // the default folds laid out for the pane's shape
  const aspect = (): number => (host.clientWidth > 0 && host.clientHeight > 0) ? host.clientWidth / host.clientHeight : 1.4;
  const base = (): Set<string> => foldBase(all, idx, (): Set<string> => mapDefaultFolds('flat', idx, garden, null, MAP_BUDGET, { aspect: aspect() }));

  let hover: { tag: string | null; note: string | null } = { tag: null, note: null };
  // memory-den's demo look: the focus (a picked leaf's file, or a named branch) keeps its path labelled, the
  // picked leaf gilded, the recent picks touched; Esc clears it
  let focus: string | null = null;
  let picked: string | null = null;
  let touched: string[] = [];
  const parentOf: Map<string, string> = new Map();
  for (const t of idx.values()) { for (const n of t.notes) { parentOf.set(n, t.ref); } }
  const wear = (): void => { flat.look({ focus, hoverTag: hover.tag, hoverNote: hover.note, note: picked, bands: true, touched }); };
  // a leaf picked where it hangs: the view moves only when the leaf sits at the pane's edge, to its file's parent's subtree
  const selectNote = (ref: string): void => {
    const file: string | null = parentOf.get(ref) ?? null;
    focus = file;
    picked = ref;
    touched = [ref, ...touched.filter((r: string): boolean => r !== ref)].slice(0, 8);
    const had: boolean = flat.layout().note.has(ref);
    flat.reveal(ref);
    hand = handFoldsOf(base(), flat.openSet(), idx);
    wear();
    const at: [number, number] | null = had ? flat.notePoint(ref) : null;
    const w: number = host.clientWidth, h: number = host.clientHeight;
    if (file !== null && (at === null || at[0] < w * 0.07 || at[0] > w * 0.93 || at[1] < h * 0.07 || at[1] > h * 0.93)) {
      flat.fit(idx.get(file)?.parent ?? file, reducedMotion);
    }
  };
  const flat: FlatMap = mountFlatMap(host, {
    garden,
    open: base(),
    leafKind: th.leafKind,
    colors: th.colors,
    // every branch named where it fits, so the map reads at a glance; a leaf named on hover
    labelMode: 'branches',
    reducedMotion,
    foldsRound: (ref: string | null): Set<string> => mapDefaultFolds('flat', idx, garden, ref, MAP_BUDGET, { aspect: aspect() }),
    onHover: (at: FlatHit, x: number, y: number): void => {
      const h: string | null = at.note ?? at.tag;
      if (h !== (hover.note ?? hover.tag)) {
        hover = { tag: at.tag, note: at.note };
        wear();
      }
      const next: MindmapHover | null = (h === null) ? null : { ref: h, kind: at.note !== null ? 'note' : 'tag', x, y };
      opts.onHover(next);
    },
    onClick: (at: FlatHit): void => {
      if (at.note !== null) { selectNote(at.note); opts.onPick(at.note); return; }
      // off the leaf: the pick drops and the card closes (bare space clears the focus too)
      picked = null;
      opts.onUnpick();
      if (at.tag === null) { focus = null; wear(); return; }
      // a branch's name focuses it (its path labelled); its knot folds or unfolds it, as markmap's circle does
      if (at.name === true) { focus = at.tag; wear(); return; }
      wear();
      flat.toggle(at.tag);
      hand = handFoldsOf(base(), flat.openSet(), idx);
    },
  });
  const canvas: HTMLCanvasElement = flat.canvas;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'the semantic tree, flat: drag to pan, the wheel zooms, click a branch name to focus it and its knot to fold it, click a leaf to open it, double click to frame; ] expands all, [ collapses all, r resets, f fits');

  // the whole tree again: the focus and the pick drop, and the card closes (as the 3D map's)
  const fit = (): void => { focus = null; picked = null; wear(); flat.fit(null, reducedMotion); opts.onUnpick(); };
  const fold = (action: MapFoldAction): void => {
    ({ all, folds: hand } = mapFoldAction({ all, folds: hand }, action));
    flat.setOpen(withHandFolds(base(), hand, idx), reducedMotion);
    fit();
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') { e.preventDefault(); fit(); return; }
    const k: TreeViewKey | null = treeViewKey(e, 'radial');
    if (k === null) { return; }
    e.preventDefault();
    if (k === 'expand' || k === 'collapse' || k === 'reset') { fold(k); return; }
    if (k === 'trunk') { fit(); return; }
    flat.zoomBy(k === 'in' ? KEY_ZOOM : 1 / KEY_ZOOM);
  };
  const onLeave = (): void => {
    if (hover.tag !== null || hover.note !== null) {
      hover = { tag: null, note: null };
      wear();
    }
    opts.onHover(null);
  };
  // a double click frames a leaf's file or a branch's subtree
  const onDouble = (e: MouseEvent): void => {
    const r: DOMRect = flat.el.getBoundingClientRect();
    const at: FlatHit = flat.pickAt(e.clientX - r.left, e.clientY - r.top);
    if (at.note !== null) { selectNote(at.note); flat.fit(parentOf.get(at.note) ?? null, reducedMotion); return; }
    if (at.tag !== null) { flat.fit(at.tag, reducedMotion); }
  };
  canvas.addEventListener('keydown', onKey);
  flat.el.addEventListener('dblclick', onDouble);
  flat.el.addEventListener('pointerleave', onLeave);

  const sizer: ResizeObserver = new ResizeObserver((): void => { flat.resize(); });
  sizer.observe(host);
  wear();
  flat.fit(null, true);
  // (the canvas paints on its next frame: the page fades it in then)
  requestAnimationFrame((): void => { opts.onReady(); });

  return {
    fit,
    fold,
    unpick: (): void => { focus = null; picked = null; wear(); },
    dispose: (): void => {
      sizer.disconnect();
      canvas.removeEventListener('keydown', onKey);
      flat.el.removeEventListener('pointerleave', onLeave);
      flat.el.removeEventListener('dblclick', onDouble);
      flat.dispose();
    },
  };
}
