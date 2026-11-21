<script lang='ts'>
  // a note's status dot: doctype color with a 2px band (tendr-app element/Node.svelte)
  import type { Doctype } from '$lib/data/app-sample';

  export let doctype: Doctype;
</script>

<span class="node-dot" style="--dot: var(--dt-{doctype})"></span>

<style>
  .node-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex-shrink: 0;
    background-color: var(--dot);
    box-shadow: 0 0 0 2px var(--wb-node-band-fixed, color-mix(in srgb, var(--dot), black 30%));
  }
</style>
