import { lore, loreNav, readmeHtml, readmeToc } from '$lib/content';
import { toMeta } from '$ui/content/load';

// /lore landing = the project README
export const load = () => ({ nav: loreNav, metas: lore.map(toMeta), html: readmeHtml, toc: readmeToc });
