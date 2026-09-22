<script lang="ts">
  import type { PageData } from './$types';
  import DocShell from '$lib/components/content/DocShell.svelte';

  export let data: PageData;
</script>

<svelte:head><title>{data.doc.title} · WikiBonsai Docs</title></svelte:head>

<DocShell items={data.metas} current={data.doc.slug} label="Docs" toc={data.doc.toc}>
  {#if data.doc.external}
    <a class="doc-external" href={data.doc.external.href} target="_blank" rel="noopener">View on {data.doc.external.label} ↗</a>
  {/if}
  {@html data.doc.html}
</DocShell>

<style>
  .doc-external { float: right; margin-left: 1rem; font-size: 0.85rem; color: var(--link-color); text-decoration: none; }
  .doc-external:hover { color: var(--hover-color); }
</style>
