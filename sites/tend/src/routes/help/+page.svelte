<script lang="ts">
  import type { PageData } from './$types';
  import DocShell from '$ui/component/doc/DocShell.svelte';
  import { ROUTE_HELP } from '$ui/data/sites';
  import { URL_ISSUES_APP } from '$lib/util/const';

  export let data: PageData;
</script>

<svelte:head><title>Help · tendr</title></svelte:head>

<DocShell nav={data.nav} base={ROUTE_HELP} label="Help">
  <h1>Help</h1>
  <p>How to use tendr. Pick a tool to start, or a page from the sidebar.</p>
  <ul>
    {#each data.nav as g (g.key)}
      {#if g.index}
        <li><a href={g.index.route}>{g.index.title}</a>{#if g.index.summary}: {g.index.summary}{/if}</li>
      {/if}
    {/each}
  </ul>
  <h2>Feedback</h2>
  <p>Found a bug, have a question, or want a feature? <a href={URL_ISSUES_APP} target="_blank" rel="noopener noreferrer">Open an issue on GitHub →</a></p>
</DocShell>
