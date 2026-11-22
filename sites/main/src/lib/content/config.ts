// content collection config
//
// Jekyll-collections inspired: a base content dir, each collection identified by
// the wikibonsai doctype prefix on its files (pst.* posts, twt.*/ls.* threads),
// lore docs in a lore/ subdir. Content lives in the repo's _content/ with doctype-prefixed
// publication dirs (blg.mind-the-gap/, twt.wibomd/) and _drafts/ excluded.
// The base + each dir are env-overridable so content can live elsewhere.
//
//   WB_CONTENT_DIR   base dir for all collections   (default '../../_content')
//   WB_POSTS_DIR     posts source dir override       (default <base>, recursive, pst.*.md)
//   WB_THREADS_DIR   threads source dir override     (default <base>, recursive, twt.*/ls.*.md)
//   WB_LORE_DIR      lore source dir override        (default <base>/lore, *.md)
//   WB_HELP_DIR      tend's help dir override        (default <base>/help, *.md)
//
// e.g. WB_CONTENT_DIR=~/vault yarn build

import path from 'path';
import type { CollectionConfig, XAccount } from '$ui/content/types';
import { CONTENT_DIR } from '$ui/content/dir';
import { xUserUrl } from '$ui/content/render-rules';
import { ROUTE_HELP, ROUTE_LORE, URL_TEND } from '$ui/data/sites';

const base: string = CONTENT_DIR;

// twitter / X account for threads: handle, profile pic, and emoji fallback.
export const twitter: XAccount = {
  user: process.env.WB_TWITTER_USER ?? 'wibomd',
  name: process.env.WB_TWITTER_NAME ?? 'WikiBonsai',
  avatar: process.env.WB_TWITTER_AVATAR ?? '/img/x-avatar.jpg',
  emoji: process.env.WB_TWITTER_EMOJI ?? '🎋',
};

// each collection can declare the external service that hosts the same content;
// every page then links to its canonical copy there. Base urls are env-overridable
// so the slug can match across hosts (wikibonsai.io/posts/<slug> ⇄ <host>/<slug>).
// Set an *_EXT_URL to '' to disable that collection's cross-link.
const host = (
  envUrl: string | undefined,
  defaultUrl: string,
  label: string,
  extra: { path?: 'slug' | 'fname'; ext?: string } = {},
): CollectionConfig['external'] => {
  const base = envUrl ?? defaultUrl;
  return base ? { base, label, ...extra } : undefined;
};

export const collections: CollectionConfig[] = [
  {
    name: 'posts', kind: 'post', route: '/post', label: 'Posts',
    dir: process.env.WB_POSTS_DIR ?? base,
    recursive: true,
    match: /^pst\..*\.md$/,
    external: host(process.env.WB_POSTS_EXT_URL, 'https://wibomd.substack.com/p', process.env.WB_POSTS_EXT_LABEL ?? 'Substack'),
  },
  {
    name: 'threads', kind: 'thread', route: '/thread', label: 'Threads',
    dir: process.env.WB_THREADS_DIR ?? base,
    recursive: true,
    match: /^(twt|ls)\..*\.md$/,
    external: host(process.env.WB_THREADS_EXT_URL, xUserUrl(twitter.user), process.env.WB_THREADS_EXT_LABEL ?? 'X'),
  },
  {
    name: 'lore', kind: 'doc', route: ROUTE_LORE, label: 'Lore',
    dir: process.env.WB_LORE_DIR ?? path.join(base, 'lore'),
    recursive: true,
    match: /\.md$/,
    groups: [{ key: '', label: 'Philosophy' }],
    // no external host: lore pages are the canonical copy (no view-on-github link)
  },
  {
    // tend's help docs: wikirefs to them link across to tend
    name: 'help', kind: 'doc', route: ROUTE_HELP, label: 'Help',
    dir: process.env.WB_HELP_DIR ?? path.join(base, 'help'),
    recursive: true,
    match: /\.md$/,
    origin: URL_TEND,
  },
];
