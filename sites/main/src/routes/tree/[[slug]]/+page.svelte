<script lang='ts'>
  import type { PageData } from './$types'
  import { page } from '$app/stores';
  import type { Encyclopedia } from '$lib/util/encyclopedia';
  import { ROUTE_ROOT, ROUTE_TREE, URL_GERMINATOR } from '$lib/util/const';
  import { TREE_ENCYCLOPEDIAS } from '$lib/data/tree-encyclopedias';
  import { ENCYCLOPEDIAS, decorateCoverage } from '$lib/util/encyclopedia';
  import { goTo } from '$lib/util/url';
  import { resultMkmp } from '$lib/util/store';
  import HamburgerMenu from '$lib/components/component/HamburgerMenu.svelte';
  import MarkMap from '$lib/components/component/MarkMap.svelte';
  import Theme from '$lib/components/element/Theme.svelte';
  import ConceptCard from './ConceptCard.svelte';
  import PreviewWindow from './PreviewWindow.svelte';

  export let data: PageData;
  let windowComponent: any ;

  // coverage-dotted markdown for the markmap; dots legend shows mapped layers only
  const legendEncyclopedias: Encyclopedia[] = ENCYCLOPEDIAS.filter((encyclopedia: Encyclopedia): boolean => encyclopedia.mapped);
  $: treeMarkdown = decorateCoverage(data.tree.markdown);
</script>

<div class="main">
  <div class="tree-toolbar">
    <div class="ctrl-panel">
      <HamburgerMenu tree={data.tree}></HamburgerMenu>
      <button on:click={goTo(($page.url.pathname === ROUTE_TREE) ? ROUTE_ROOT : ROUTE_TREE)}
              class="back-btn img-btn"
              title="Back">
        ←
      </button>
    </div>
    <span class="cvg-legend">
      {#each legendEncyclopedias as encyclopedia (encyclopedia.id)}
        <a class="cvg-legend-item"
           href={encyclopedia.home}
           target="_blank"
           rel="noopener"
           title={encyclopedia.label}>
          <i class="cvg-dot cvg-{encyclopedia.id}"></i>{encyclopedia.short}
        </a>
      {/each}
      <span class="cvg-legend-note">wikipedia + grokipedia<br/>attempted for all concepts</span>
    </span>
    <Theme pin={true}></Theme>
  </div>
  <MarkMap markdown={treeMarkdown}
         bind:markmap={$resultMkmp}
         on:externalLinkClicked={(event) => {
          windowComponent.show = true;
          windowComponent.url = event.detail.url;
        }}
         height={100}
         width={100} />
  <ConceptCard boundEncyclopediaId={TREE_ENCYCLOPEDIAS[data.tree.fname]} />
  <PreviewWindow bind:this={windowComponent}
          on:close={() => (windowComponent.show = false)} />
  <span class="grow-your-own">
    Grow your own with <a href={URL_GERMINATOR}>The Germinator!</a>
  </span>
</div>

<style>
  .back-btn {
    color: var(--text-color);
    padding: 0.5rem;
    font-size: 2rem;
  }

  .ctrl-panel {
    display: flex;
    align-items: center;
    justify-content: center;
    /* small */
    max-width: 45vw;
  }

  /* coverage dots render inside markmap-injected nodes, so :global */
  :global(.cvg) {
    margin-left: 0.15rem;
    white-space: nowrap;
  }

  :global(.cvg-dot) {
    border-radius: 50%;
    display: inline-block;
    height: 5px;
    margin-right: 2px;
    width: 5px;
  }

  :global(.cvg-simple-wikipedia) { background-color: #EEC746; }
  :global(.cvg-encyclopedia-of-mathematics) { background-color: #31AF31; }
  :global(.cvg-mathworld) { background-color: #EDA02E; }
  :global(.cvg-britannica) { background-color: #4A90D9; }
  :global(.cvg-sep) { background-color: #DA3434; }

  .cvg-legend {
    /* small: markmap already crowds the viewport */
    display: none;
  }

  .cvg-legend-item {
    align-items: center;
    color: var(--text-color);
    display: flex;
    gap: 3px;
    text-decoration: none;
  }

  .cvg-legend-item:hover {
    color: var(--accent-text-color);
  }

  .cvg-legend-note {
    color: var(--accent-text-color);
    font-size: 0.65rem;
    font-style: italic;
    margin-top: 0.2rem;
  }

  .grow-your-own {
    position: absolute;
    bottom: 0;
    right: 0;
    z-index: var(--germinator-ad-z);
    color: var(--accent-text-color);
    font-size: 0.75rem;
    align-self: center;
    padding: 0.5rem;
  }

  .main {
    height: 100vh;
    width: 100vw;
    font-family: sans-serif;
  }

  .tree-toolbar {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: space-between;
    top: 0;
    left: 0;
    right: 0;
    z-index: var(--tree-toolbar-z);
    padding: 1rem;
  }

  @media(min-width: 768px) {

    .ctrl-panel {
      max-width: 20vw;
    }

    .cvg-legend {
      align-items: flex-start;
      color: var(--text-color);
      display: flex;
      flex-direction: column;
      font-size: 0.7rem;
      gap: 0.4rem;
      /* stacked beneath the pinned theme icon (top 20px right 20px) */
      position: absolute;
      right: 20px;
      top: 60px;
    }
  }
</style>
