<script lang="ts">
  import type { PageData } from './$types';
  import DocPage from '$ui/component/doc/DocPage.svelte';
  import { ROUTE_HELP } from '$ui/data/sites';

  export let data: PageData;
</script>

<svelte:head><title>{data.doc.title} · tendr Help</title></svelte:head>

<DocPage doc={data.doc} nav={data.nav} base={ROUTE_HELP} label="Help" />
