<script lang='ts'>
  import { createEventDispatcher, onDestroy, onMount, tick } from 'svelte';
  import { replaceState } from '$app/navigation';
  import type { MindmapHover, MindmapMount, MindmapMountOpts } from '$lib/mindmap/mount';
  import type { TreeGarden, TreeItem } from '$lib/mindmap/garden';
  import type { ConceptLink } from '$lib/util/encyclopedia';
  import { treeGarden } from '$lib/mindmap/garden';
  import { coverageDots } from '$lib/util/encyclopedia';
  import { theme } from '$ui/util/store';
  import CollapseAllIcon from '$lib/components/icons/CollapseAllIcon.svelte';
  import ExpandAllIcon from '$lib/components/icons/ExpandAllIcon.svelte';
  import ResetIcon from '$lib/components/icons/ResetIcon.svelte';
  import FitIcon from '$lib/components/icons/FitIcon.svelte';
  import Loader from '$lib/components/element/Loader.svelte';

  export let markdown: string;

  // `unpick`: a map click off the picked leaf dropped it
  const dispatch = createEventDispatcher<{ unpick: null }>();

  // the page's card closed: the map drops its picked leaf
  export function unpick(): void { picked = null; stage?.unpick(); }

  type Dim = '2d' | '3d';
  const DIMS: Dim[] = ['2d', '3d'];
  // memory-den's tree theme the maps wear
  const SKIN: string = 'bonsai';

  let host: HTMLDivElement;
  let link: HTMLAnchorElement;
  // 3D first, as the landing page's graph the visitor arrives from
  let dim: Dim = '3d';
  let reducedMotion: boolean = false;
  // arrived by the landing page's dive (`?sprout`): the first 3D map grows from its root. `html.sprouting` (set by
  // app.html's inline script before the first paint) holds the root's glow (.mindmap-bloom, the dive's own bloom
  // over the same ground) in place of the loader and the face's fade in, until the sprout's first frame lets it go
  let sprout: boolean = false;
  const SPROUTING: string = 'sprouting';
  function letBloomGo(): void { document.documentElement.classList.remove(SPROUTING); }
  let mounted: boolean = false;
  let destroyed: boolean = false;
  let ready: boolean = false;
  let failure: string = '';
  let picked: TreeItem | null = null;
  let stage: MindmapMount | null = null;
  // the branch under the pointer: the hint beside it says a double click folds it
  let branchHover: MindmapHover | null = null;

  let tree: TreeGarden;
  $: tree = treeGarden(markdown);
  // the 2D drawing paints its own paper, so a theme flip redraws it
  $: if (mounted) { start(tree, dim, $theme); }

  function dotsOf(item: TreeItem | null): ConceptLink[] {
    return (item === null || item.url === null) ? [] : coverageDots(item.url);
  }

  function isExternal(item: TreeItem): boolean {
    return item.url !== null && /^https?:\/\//.test(item.url);
  }

  function fail(err: Error): void {
    failure = err.message;
    letBloomGo();
    console.error(err);
  }

  // a leaf opens through a real anchor, so the concept card and the router see an ordinary link click
  async function open(ref: string): Promise<void> {
    const item: TreeItem | undefined = tree.items.get(ref);
    if (item === undefined) { throw new Error(`tree mindmap: picked '${ref}', which the tree does not hold`); }
    picked = item;
    if (item.url === null) { return; }
    await tick();
    link.click();
  }

  // one stage at a time, each torn down (its GPU context freed) before the next: 2D is memory-den's flat mind map, 3D its radial tree
  function start(garden: TreeGarden, face: Dim, _theme: string): void {
    stage?.dispose();
    stage = null;
    branchHover = null;
    ready = false;
    failure = '';
    const load: Promise<void> = (face === '2d')
      ? import('$lib/mindmap/mount-flat').then(async (m: typeof import('$lib/mindmap/mount-flat')): Promise<void> => {
        await tick();
        if (destroyed || garden !== tree || face !== dim) { return; }
        stage = m.mountFlatMindmap(host, garden.garden, stageOpts());
      })
      : import('$lib/mindmap/mount').then(async (m: typeof import('$lib/mindmap/mount')): Promise<void> => {
        await tick();
        if (destroyed || garden !== tree || face !== dim) { return; }
        stage = m.mountMindmap(host, garden.garden, stageOpts());
        sprout = false;
      });
    load.catch((err: Error): void => fail(new Error(`the ${face.toUpperCase()} map could not start: ${err.message}`)));
  }

  function stageOpts(): MindmapMountOpts {
    return {
      skin: SKIN,
      theme: 'bonsai',
      reducedMotion,
      paper: ($theme === 'light') ? 'light' : 'dark',
      // the map names what the pointer is over itself; over a branch, the hint
      onHover: (h: MindmapHover | null): void => { branchHover = (h !== null && h.kind === 'tag') ? h : null; },
      onPick: (ref: string): void => { open(ref).catch(fail); },
      onUnpick: (): void => { picked = null; dispatch('unpick', null); },
      onReady: (): void => { ready = true; },
      // (after the flush that marks the face ready, so the face is whole before the bloom goes)
      onGrow: (): void => { tick().then(letBloomGo).catch(fail); },
      sprout,
      labelDots: (ref: string): string[] => dotsOf(tree.items.get(ref) ?? null).map((l: ConceptLink): string => l.encyclopedia.dot ?? '').filter((c: string): boolean => c !== ''),
    };
  }

  function onDimKey(e: KeyboardEvent): void {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') { return; }
    e.preventDefault();
    dim = (dim === '2d') ? '3d' : '2d';
  }

  onMount((): void => {
    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const url: URL = new URL(window.location.href);
    if (url.searchParams.has('sprout')) {
      sprout = !reducedMotion;
      url.searchParams.delete('sprout');
      // (after the mount: the router's root takes no state change while it is still mounting)
      tick().then((): void => { replaceState(url, {}); }).catch(fail);
    }
    if (!sprout) { letBloomGo(); }
    mounted = true;
  });

  onDestroy((): void => {
    destroyed = true;
    stage?.dispose();
    stage = null;
    // (onDestroy runs on the server too: no document there)
    if (mounted) { letBloomGo(); }
  });
</script>

<div class="mindmap" class:still={reducedMotion}>
  <div class="mindmap-face" class:ready>
    {#key dim}
      <!-- the map handles its own clicks: the page card ignores them -->
      <div class="mindmap-stage" bind:this={host} data-popover-keep></div>
    {/key}
  </div>

  <!-- the root's glow a sprout arrives under: the landing page's dive ends on this same bloom -->
  <div class="mindmap-bloom" aria-hidden="true"></div>
  {#if !ready && failure === ''}
    <div class="mindmap-loader" role="status" aria-label="growing the tree"><Loader /></div>
  {/if}
  {#if failure !== ''}
    <p class="mindmap-status" role="alert">{failure}</p>
  {/if}


  <!-- the control panel: the folds, the view toggle, then whatever the page adds (its theme toggle), one row so none covers another -->
  <div class="mindmap-corner" role="toolbar" aria-label="map controls">
    {#if ready}
      <div class="mindmap-folds" role="group" aria-label="the map's folds">
        <button class="mindmap-btn" title="the whole tree (f)" aria-label="fit the whole tree" on:click={() => stage?.fit()}><FitIcon /></button>
        <button class="mindmap-btn" title="expand all (])" aria-label="expand all" on:click={() => stage?.fold('expand')}><ExpandAllIcon /></button>
        <button class="mindmap-btn" title="the tree as it opened (r)" aria-label="reset the tree" on:click={() => stage?.fold('reset')}><ResetIcon /></button>
        <button class="mindmap-btn" title="collapse all ([)" aria-label="collapse all" on:click={() => stage?.fold('collapse')}><CollapseAllIcon /></button>
      </div>
      <span class="mindmap-sep" aria-hidden="true"></span>
    {/if}
    <div class="mindmap-dims" role="radiogroup" aria-label="map view">
      {#each DIMS as d (d)}
        <button role="radio"
                class="mindmap-dim"
                class:on={dim === d}
                aria-checked={dim === d}
                tabindex={dim === d ? 0 : -1}
                on:keydown={onDimKey}
                on:click={() => (dim = d)}>{d.toUpperCase()}</button>
      {/each}
    </div>
    <span class="mindmap-sep" aria-hidden="true"></span>
    <slot name="corner" />
  </div>

  {#if branchHover !== null}
    <p class="mindmap-hint" style:left="{branchHover.x + 14}px" style:top="{branchHover.y + 28}px">double click to fold or unfold</p>
  {/if}

  {#if picked !== null && picked.url !== null}
    <a class="mindmap-picked"
       bind:this={link}
       href={picked.url}
       target={isExternal(picked) ? '_blank' : undefined}
       rel={isExternal(picked) ? 'noopener' : undefined}>
      {picked.name}
      {#each dotsOf(picked) as layer (layer.encyclopedia.id)}<i class="cvg-dot" style:background-color={layer.encyclopedia.dot}></i>{/each}
    </a>
  {/if}
</div>

<style>
  .mindmap {
    /* the overlays' frosted ground: the control panel's and the hint's */
    --mindmap-overlay-bg: color-mix(in srgb, var(--background-color, transparent) 85%, transparent);
    /* a button under the pointer: a tint of the ink, as tendr-app's toolbars */
    --mindmap-btn-hover: color-mix(in srgb, var(--text-color) 10%, transparent);
    height: 100%;
    overflow: hidden;
    position: relative;
    width: 100%;
  }

  .mindmap-face {
    height: 100%;
    opacity: 0;
    transition: opacity 0.4s ease-out;
    width: 100%;
  }

  .mindmap-face.ready {
    opacity: 1;
  }

  .still .mindmap-face {
    transition: none;
  }

  /* the sprout's bloom: the same gradient as the landing page's dive overlay (.wbg-dive in sites/main
     WikiBonsaiGraph.svelte), so the two pages' swap frame is one picture. It stands whole under html.sprouting
     and fades once the sprout's first frame is drawn, the knot coming through as the camera draws back */
  .mindmap-bloom {
    /* (the landing graph's root colour: --graph-root where the theme sets it, else the external link colour) */
    --bloom: var(--graph-root, var(--external-link-color));
    background: radial-gradient(circle closest-side at 50% 50%, var(--bloom) 0%, color-mix(in srgb, var(--bloom) 75%, transparent) 12%, color-mix(in srgb, var(--bloom) 40%, transparent) 28%, color-mix(in srgb, var(--bloom) 10%, transparent) 55%, transparent 100%);
    inset: 0;
    opacity: 0;
    pointer-events: none;
    position: absolute;
    transition: opacity 0.9s ease-out;
    z-index: 1;
  }

  :global(html.sprouting) .mindmap-bloom {
    opacity: 1;
    transition: none;
  }

  :global(html.sprouting) .mindmap-loader {
    display: none;
  }

  :global(html.sprouting) .mindmap-face {
    transition: none;
  }

  .mindmap-stage {
    height: 100%;
    width: 100%;
  }

  .mindmap-stage :global(canvas) {
    display: block;
    outline: none;
  }

  .mindmap-status {
    color: var(--accent-text-color);
    font-family: Georgia, 'Times New Roman', serif;
    font-style: italic;
    left: 50%;
    margin: 0;
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
    z-index: 2;
  }

  .mindmap-corner {
    align-items: center;
    background-color: var(--mindmap-overlay-bg);
    border: 1px solid var(--border-subtle);
    border-radius: 8px;
    display: flex;
    gap: 0.35rem;
    padding: 3px 6px;
    position: absolute;
    right: 20px;
    top: 18px;
    z-index: 3;
  }

  .mindmap-sep {
    align-self: stretch;
    background-color: var(--border-subtle);
    margin: 4px 0.1rem;
    width: 1px;
  }

  .mindmap-dims {
    display: inline-flex;
    gap: 2px;
  }

  /* every button one square, its glyph or its label centred */
  .mindmap-dim,
  .mindmap-btn {
    align-items: center;
    background: none;
    border: none;
    color: var(--accent-text-color);
    cursor: pointer;
    display: inline-flex;
    font-size: 1.05rem;
    height: 2rem;
    justify-content: center;
    padding: 0;
    width: 2rem;
  }

  /* (the label's ink sits high in its line box: a touch of top padding centres it) */
  .mindmap-dim {
    border-radius: 4px;
    padding-top: 2px;
    transition: background-color 0.15s ease, color 0.15s ease;
  }

  .mindmap-dim:not(.on):hover,
  .mindmap-btn:hover {
    background-color: var(--mindmap-btn-hover);
    color: var(--text-color);
  }

  /* the selected view: the brand green, white text */
  .mindmap-dim.on {
    background-color: var(--btn-color);
    color: #fff;
    cursor: default;
    font-weight: bold;
  }

  .mindmap-dim:focus-visible,
  .mindmap-btn:focus-visible {
    outline: 2px solid var(--btn-color);
    outline-offset: 1px;
  }

  .still .mindmap-dim,
  .still .mindmap-btn {
    transition: none;
  }

  .mindmap-folds {
    display: flex;
    gap: 2px;
  }

  .mindmap-btn {
    border-radius: 6px;
    color: var(--text-color);
    transition: background-color 0.15s ease;
  }

  .mindmap-hint {
    background-color: var(--mindmap-overlay-bg);
    border: 1px solid var(--border-subtle);
    border-radius: 4px;
    color: var(--accent-text-color);
    font-size: 0.72rem;
    margin: 0;
    padding: 2px 6px;
    pointer-events: none;
    position: absolute;
    white-space: nowrap;
    z-index: 2;
  }

  .mindmap-picked {
    bottom: 2.6rem;
    color: var(--text-color);
    font-size: 0.8rem;
    left: 0.75rem;
    position: absolute;
    z-index: 3;
  }
</style>
