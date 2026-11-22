<script lang="ts">
  import type { PageData } from './$types';
  import DocShell from '$ui/component/doc/DocShell.svelte';
  import { ROUTE_LORE } from '$ui/data/sites';

  export let data: PageData;
</script>

<svelte:head><title>Lore · WikiBonsai</title></svelte:head>

<DocShell nav={data.nav} base={ROUTE_LORE} label="Lore" toc={data.toc}>
  {#if data.html}
    {@html data.html}
  {:else}
    <h1>Lore</h1>
    <p>The ideas behind WikiBonsai. Pick a page from the sidebar.</p>
    <ul>
      {#each data.metas as m (m.slug)}
        <li><a href={m.route}>{m.title}</a>{#if m.summary} — {m.summary}{/if}</li>
      {/each}
    </ul>
  {/if}
</DocShell>
