<script lang='ts'>
  import type { PageData } from './$types'
  import { page } from '$app/stores';
  import type { Encyclopedia } from '$lib/util/encyclopedia';
  import { ROUTE_ROOT, URL_GERMINATOR, URL_ROOT } from '$lib/util/const';
  import { TREE_ENCYCLOPEDIAS } from '$lib/data/tree-encyclopedias';
  import { ENCYCLOPEDIAS } from '$lib/util/encyclopedia';
  import { goTo } from '$ui/util/url';
  import TreeMindmap from '$lib/components/component/TreeMindmap.svelte';
  import Theme from '$ui/element/Theme.svelte';
  import ConceptCard from './ConceptCard.svelte';
  import PreviewWindow from './PreviewWindow.svelte';

  export let data: PageData;
  let windowComponent: any ;
  let mindmap: TreeMindmap;
  let card: ConceptCard;

  // the dots legend shows mapped layers only
  const legendEncyclopedias: Encyclopedia[] = ENCYCLOPEDIAS.filter((encyclopedia: Encyclopedia): boolean => encyclopedia.mapped);
</script>

<div class="main">
  <button on:click={goTo(($page.url.pathname === ROUTE_ROOT) ? URL_ROOT : ROUTE_ROOT)}
          class="back-btn img-btn"
          title="Back"
          aria-label="Back">
    ←
  </button>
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
  <TreeMindmap bind:this={mindmap} markdown={data.tree.markdown} on:unpick={() => card.closeCard()}>
    <Theme slot="corner"></Theme>
  </TreeMindmap>
  <ConceptCard bind:this={card} boundEncyclopediaId={TREE_ENCYCLOPEDIAS[data.tree.fname]} on:close={() => mindmap.unpick()} />
  <PreviewWindow bind:this={windowComponent}
          on:close={() => (windowComponent.show = false)} />
  <span class="grow-your-own">
    Grow your own with <a href={URL_GERMINATOR}>The Germinator!</a>
  </span>
</div>

<style>
  .back-btn {
    color: var(--text-color);
    font-size: 2rem;
    left: 1rem;
    padding: 0.5rem;
    position: absolute;
    top: 0.5rem;
    z-index: 3;
  }

  /* coverage dots render inside the mind map's chips, so :global */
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
    /* small: the mind map already crowds the viewport */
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
    font-family: sans-serif;
    height: 100vh;
    height: 100dvh;
    position: relative;
    width: 100vw;
  }

  @media(min-width: 768px) {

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
      z-index: 3;
    }
  }
</style>
