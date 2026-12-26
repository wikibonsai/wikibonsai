// urls

import { ROUTE_LORE } from '$ui/data/sites';

////
// local routes
export const ROUTE_CONSULT       : string = '/consult';
////
// external urls
// sites
// (`yarn dev` at the repo root points these at the local dev servers)
export const URL_TREE            : string = import.meta.env.VITE_URL_TREE ?? 'https://tree.wikibonsai.io';
// apps
export const URL_GERMINATOR      : string = 'https://germ-inator.netlify.app/';
// lore docs
export const URL_DOCS_DESIGN     : string = `${ROUTE_LORE}/design`;
export const URL_DOCS_PHIL       : string = `${ROUTE_LORE}/philosophy`;
export const URL_DOCS_PHIL_GYM   : string = `${ROUTE_LORE}/philosophy#a-jungle-gym-for-thought`;
export const URL_DOCS_STD_BED    : string = `${ROUTE_LORE}/design#drilling-down-to-standardization-bedrock`;
export const URL_DOCS_USE        : string = `${ROUTE_LORE}/use`;
////
// repos
export const URL_REPO_GERMINATOR : string = 'https://github.com/wikibonsai/germinator';
// social
export { URL_SOCIAL_GITHUB, URL_SOCIAL_SUBSTACK } from '$ui/data/social';
// ssg
export const URL_SSG_ASTRO       : string = 'https://astro-bloomz.netlify.app';
export const URL_SSG_ELEVENTY    : string = 'https://eleventy-bloomz.netlify.app';
export const URL_SSG_JEKYLL      : string = 'https://jekyll-bloomz.netlify.app';
export const URL_SSG_JEKYLL_PLUS : string = 'https://jekyll-garden.netlify.app';
