import { docs, toMeta, readmeHtml, readmeToc } from '$lib/content';

// /doc landing = the project README
export const load = () => ({ metas: docs.map(toMeta), html: readmeHtml, toc: readmeToc });
