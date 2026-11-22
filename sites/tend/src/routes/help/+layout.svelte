<script lang="ts">
  import SiteHeader from '$ui/component/SiteHeader.svelte';
  import { BRAND, NAV_CTA, NAV_LINKS } from '$lib/data/site-nav';
</script>

<div class="layout">
  <SiteHeader brand={BRAND} links={NAV_LINKS} cta={NAV_CTA}></SiteHeader>
  <div class="body"><slot /></div>
</div>

<style>
  /* doc pages end in DocShell's own footer, not the site footer */
  .layout { display: flex; flex-direction: column; min-height: 100vh; }
  .body { flex: 1 0 auto; }
</style>
