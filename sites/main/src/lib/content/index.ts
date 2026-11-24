// main's content: posts, threads, and the lore docs, rendered by the shared
// loader ($ui/content/load). Wikirefs also resolve to tend's help docs and the
// tree site's trees, as absolute urls.

import type { Tree } from '$ui/data/trees';
import { loadTrees } from '$ui/data/trees';
import type { Content } from '$ui/content/load';
import { loadContent } from '$ui/content/load';
import type { Doc, NavGroup, TocItem } from '$ui/content/types';
import { URL_TREE } from '$lib/util/const';
import { collections, twitter } from './config';

// the trees live with the tree site; wikirefs to them resolve to absolute tree site urls
const trees: Tree[] = loadTrees('../../_content/tree', URL_TREE);

const content: Content = await loadContent({
  collections,
  trees,
  x: twitter,
  readme: process.env.WB_README ?? '../../README.md',
});

export const posts: Doc[] = content.collection('posts');
export const threads: Doc[] = content.collection('threads');
export const lore: Doc[] = content.collection('lore');
export const loreNav: NavGroup[] = content.nav('lore');
// the project README, rendered for the /lore landing
export const readmeHtml: string = content.readmeHtml;
export const readmeToc: TocItem[] = content.readmeToc;
