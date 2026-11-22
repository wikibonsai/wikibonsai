// tend's brand and links for the shared $ui SiteHeader

import type { Brand, NavLink } from '$ui/component/SiteHeader.svelte';
import { ROUTE_HELP } from '$ui/data/sites';
import { ROUTE_DOWNLOAD, ROUTE_ROOT } from '$lib/util/const';

export const BRAND: Brand = { label: 'tendr', href: ROUTE_ROOT, src: '/img/tendr.svg' };

export const NAV_LINKS: NavLink[] = [
  { label: 'App', href: `${ROUTE_ROOT}#app` },
  { label: 'CLI', href: `${ROUTE_ROOT}#cli` },
  { label: 'Agents', href: `${ROUTE_ROOT}#agents` },
  { label: 'Devs', href: `${ROUTE_ROOT}#devs` },
  { label: 'Help', href: ROUTE_HELP },
];

export const NAV_CTA: NavLink = { label: 'Download', href: ROUTE_DOWNLOAD };
