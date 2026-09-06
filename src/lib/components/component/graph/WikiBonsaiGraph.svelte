<script>
  // WikiBonsaiGraph.svelte — drop-in replacement for <BonsaiJungleGymSVG />.
  //
  //   <WikiBonsaiGraph />
  //
  // Self-contained: this file + wikibonsai-graph.js + wikibonsai-graph.json (and the two
  // npm packages, 3d-force-graph + three). Mount it where the SVG was. It takes `height`
  // of in-flow space — the connected graph (tree → web → threads) is fitted into that box —
  // while the drawing itself happens on a fixed, viewport-sized canvas behind the whole
  // page (z-index -1) whose camera scrolls with the document. The star field is tiled down
  // to the bottom of the page, so every section sits on the same starry backdrop, and the
  // hero above gets a few stars too. Only the slot catches the pointer (grab-to-orbit);
  // everything else on the page stays fully clickable.
  import { onMount } from 'svelte';
  import layout from './wikibonsai-graph.json';

  /** in-flow height of the slot the connected graph is fitted into */
  export let height = '120vh';
  /** runtime options — see DEFAULTS in wikibonsai-graph.js (e.g. { coverPage: false } to stop the stars at the slot) */
  export let options = {};

  let canvas, fitEl, grabEl;

  onMount(() => {
    let instance;
    // three.js / 3d-force-graph touch `window` at import time → client-only import
    import('./wikibonsai-graph.js').then(({ createWikiBonsaiGraph }) => {
      if (canvas) instance = createWikiBonsaiGraph(canvas, layout, { fitEl, grabEl, ...options });
    });
    return () => instance && instance.destroy();
  });
</script>

<div bind:this={canvas} class="wbg-canvas" aria-hidden="true"></div>
<div bind:this={fitEl} class="wbg-slot" style="height: {height}">
  <div bind:this={grabEl} class="wbg-grab" aria-hidden="true"></div>
</div>

<style>
  /* the drawing layer: fixed to the viewport, behind the page, never catches the pointer */
  .wbg-canvas { position: fixed; inset: 0; z-index: -1; pointer-events: none; }
  .wbg-canvas :global(canvas) { display: block; }
  /* the in-flow slot: the connected graph is fitted into this box */
  .wbg-slot { position: relative; width: 100%; }
  /* the grab pad: only the slot takes pointer events */
  .wbg-grab {
    position: absolute; inset: 0;
    cursor: grab;
    touch-action: pan-y;   /* horizontal drag orbits; vertical swipe still scrolls the page */
    user-select: none;
  }
  .wbg-grab:global(.grabbing) { cursor: grabbing; }
</style>
