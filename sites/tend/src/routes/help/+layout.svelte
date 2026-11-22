<script lang="ts">
  import SiteFooter from '$ui/component/SiteFooter.svelte';
  import SiteHeader from '$ui/component/SiteHeader.svelte';
  import { BRAND, NAV_CTA, NAV_LINKS } from '$lib/data/site-nav';
  import { URL_ROOT } from '$lib/util/const';
</script>

<div class="layout">
  <SiteHeader brand={BRAND} links={NAV_LINKS} cta={NAV_CTA}></SiteHeader>
  <div class="body"><slot /></div>
  <SiteFooter logoHref={URL_ROOT}></SiteFooter>
</div>

<style>
  /* fill the viewport so the footer snaps to the bottom on short pages */
  .layout { display: flex; flex-direction: column; min-height: 100vh; }
  .body { flex: 1 0 auto; }
</style>
