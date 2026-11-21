// content collection config
//
// Jekyll-collections inspired: a base content dir, each collection identified by
// the wikibonsai doctype prefix on its files (pst.* posts, twt.*/ls.* threads),
// docs in a docs/ subdir. Content lives under _content/ with doctype-prefixed
// publication dirs (blg.mind-the-gap/, twt.wibomd/) and _drafts/ excluded.
// The base + each dir are env-overridable so content can live elsewhere.
//
//   WB_CONTENT_DIR   base dir for all collections   (default '_content')
//   WB_POSTS_DIR     posts source dir override       (default <base>, recursive, pst.*.md)
//   WB_THREADS_DIR   threads source dir override     (default <base>, recursive, twt.*/ls.*.md)
//   WB_DOCS_DIR      docs source dir override        (default <base>/docs, *.md)
//
// e.g. WB_CONTENT_DIR=~/vault yarn build

import path from 'path';
import type { CollectionConfig } from './types';

const base: string = process.env.WB_CONTENT_DIR ?? '_content';

// twitter / X account for threads: handle, profile pic, and emoji fallback.
export const twitter = {
  user: process.env.WB_TWITTER_USER ?? 'wibomd',
  name: process.env.WB_TWITTER_NAME ?? 'WikiBonsai',
  avatar: process.env.WB_TWITTER_AVATAR ?? '/img/x-avatar.jpg',
  emoji: process.env.WB_TWITTER_EMOJI ?? '🎋',
};

export const xUserUrl = (user: string = twitter.user): string => `https://x.com/${user}`;
export const xStatusUrl = (id: string, user: string = twitter.user): string =>
  `https://x.com/${user}/status/${id}`;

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
    external: host(process.env.WB_THREADS_EXT_URL, xUserUrl(), process.env.WB_THREADS_EXT_LABEL ?? 'X'),
  },
  {
    name: 'docs', kind: 'doc', route: '/doc', label: 'Docs',
    dir: process.env.WB_DOCS_DIR ?? path.join(base, 'docs'),
    match: /\.md$/,
    external: host(process.env.WB_DOCS_EXT_URL, 'https://github.com/wikibonsai/wikibonsai/blob/main/docs', process.env.WB_DOCS_EXT_LABEL ?? 'GitHub', { path: 'fname', ext: '.md' }),
  },
];

export const collectionByName = (name: string): CollectionConfig | undefined =>
  collections.find((c) => c.name === name);
