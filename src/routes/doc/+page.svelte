<script lang="ts">
  import type { PageData } from './$types';
  import DocShell from '$lib/components/content/DocShell.svelte';

  export let data: PageData;
</script>

<svelte:head><title>Docs · WikiBonsai</title></svelte:head>

<DocShell items={data.metas} label="Docs" toc={data.toc}>
  {#if data.html}
    {@html data.html}
  {:else}
    <h1>Documentation</h1>
    <p>Guides and references for the WikiBonsai project. Pick a page from the sidebar.</p>
    <ul>
      {#each data.metas as m (m.slug)}
        <li><a href={m.route}>{m.title}</a>{#if m.summary} — {m.summary}{/if}</li>
      {/each}
    </ul>
  {/if}
</DocShell>
