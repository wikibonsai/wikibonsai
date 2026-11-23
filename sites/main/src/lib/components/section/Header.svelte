<script lang='ts'>
  // main's navbar: the shared $ui SiteHeader with main's links
  import type { NavLink } from '$ui/component/SiteHeader.svelte';
  import SiteHeader from '$ui/component/SiteHeader.svelte';
  import { ROUTE_CONSULT, URL_SOCIAL_GITHUB, URL_SOCIAL_SUBSTACK } from '$lib/util/const';

  const LINKS: NavLink[] = [
    { label: 'Source', href: URL_SOCIAL_GITHUB },
    { label: 'Newsletter', href: URL_SOCIAL_SUBSTACK },
    { label: 'Consult', href: ROUTE_CONSULT },
  ];
</script>

<SiteHeader links={LINKS}></SiteHeader>
