<script lang="ts">
  import type { PageData } from './$types';
  import DocPage from '$ui/component/doc/DocPage.svelte';
  import { ROUTE_LORE } from '$ui/data/sites';

  export let data: PageData;
</script>

<svelte:head><title>{data.doc.title} · WikiBonsai Lore</title></svelte:head>

<DocPage doc={data.doc} nav={data.nav} base={ROUTE_LORE} label="Lore" />
