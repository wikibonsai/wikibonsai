// content collections loader (server-only)
//
// Mirrors the trees loader's build-time approach ($ui/data/trees): read each
// collection's markdown dir with `fs` at build/prerender time, parse CAML
// frontmatter, and render to HTML. Two passes so wikirefs resolve across every
// collection (posts, threads, docs, then trees; first match wins).

import fs from 'fs';
import path from 'path';
import { browser } from '$app/environment';

if (browser) {
  throw new Error('content collections can only be imported server-side');
}

import { collections, twitter, xUserUrl, xStatusUrl } from './config';
import type { Tree } from '$ui/data/trees';
import { loadTrees } from '$ui/data/trees';
import { URL_TREE } from '$lib/util/const';
import { createRenderer, beginDoc, getDocToc } from './markdown';
import {
  slugify, humanize, parseDoc, deriveSlug, deriveDate,
  splitTweets, stripSelfRefs, firstHeading, wikirefTargets, excerpt, tweetId,
  embedThreadLinks,
} from './render-rules';
import { mediaUrl, isMediaName } from './media';
import type { CollectionConfig, Doc, DocMeta, ExternalLink, ThreadMeta, TocItem } from './types';

// the trees live with the tree site; wikirefs to them resolve to absolute tree site urls
const trees: Tree[] = loadTrees('../tree/trees', URL_TREE);

/** twitter/X info for a thread doc (null for non-threads) */
function threadMeta(cfg: CollectionConfig, data: Record<string, string>): ThreadMeta | null {
  if (cfg.kind !== 'thread') return null;
  const user: string = (data.author || twitter.user).replace(/^@/, '');
  return {
    name: data.name || twitter.name,
    user,
    userUrl: xUserUrl(user),
    avatar: twitter.avatar,
    emoji: twitter.emoji,
  };
}

/** the doc's canonical copy on its hosting service: exact CAML `: url ::` if
 *  present, else <host base>/<slug|fname><ext> so the path matches across hosts */
function externalLink(cfg: CollectionConfig, data: Record<string, string>, fname: string, slug: string): ExternalLink | null {
  const label: string = cfg.external?.label ?? 'source';
  if (cfg.kind === 'thread') {
    const id: string | null = tweetId(fname); // prefer the clean x.com url rebuilt from the tweet id
    if (id) return { href: xStatusUrl(id), label };
  }
  const camlUrl: string = (data.url ?? '').replace(/^<|>$/g, '').trim();
  if (camlUrl) return { href: camlUrl, label };
  const host = cfg.external;
  if (!host) return null;
  const id: string = host.path === 'fname' ? fname : slug;
  return { href: `${host.base}/${id}${host.ext ?? ''}`, label };
}

/** count item markdown files directly inside a dir */
function countItems(dir: string, isItem: (name: string) => boolean): number {
  try {
    return fs.readdirSync(dir).filter((n) => n.endsWith('.md') && isItem(n)).length;
  } catch {
    return 0;
  }
}

/** collect item markdown paths for a collection, supporting two layouts:
 *   - flat:   <dir>/<item>.md            (media in a sibling _media/)
 *   - bundle: <dir>/<item>/<item>.md     (media colocated in the bundle dir)
 *  Publication/account containers (blg.<pub>/, twt.<acct>/) are recursed into; a
 *  container's same-named landing file is skipped, a bundle's is the item. */
function discover(cfg: CollectionConfig): string[] {
  const items: string[] = [];
  const isItem = (name: string): boolean => !cfg.match || cfg.match.test(name);

  const walk = (dir: string): void => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    const dirname: string = path.basename(dir);
    for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name.startsWith('.') || e.name.startsWith('_')) continue; // hidden, _media, _drafts
      const full: string = path.join(dir, e.name);
      if (e.isDirectory()) {
        const entryMd: string = path.join(full, `${e.name}.md`);
        if (isItem(`${e.name}.md`) && fs.existsSync(entryMd) && countItems(full, isItem) <= 1) {
          items.push(entryMd); // bundle dir -> single item
        } else if (cfg.recursive) {
          walk(full); // publication / account container
        }
      } else if (e.name.endsWith('.md') && isItem(e.name)) {
        if (e.name.slice(0, -3) === dirname) continue; // container landing (same name as its dir)
        items.push(full); // flat item
      }
    }
  };
  walk(cfg.dir);
  return items;
}

interface RawDoc {
  cfg: CollectionConfig;
  fname: string;                       // basename without .md (full, wikiref identity)
  slug: string;                        // clean url slug
  route: string;
  title: string;
  date: string | null;
  data: Record<string, string>;
  body: string;
}

// ---- pass 1: discover raw docs across every collection ----
const rawDocs: RawDoc[] = [];
for (const cfg of collections) {
  for (const file of discover(cfg)) {
    const fname: string = path.basename(file, '.md');
    const { data, body } = parseDoc(fs.readFileSync(file, 'utf-8'));
    const slug: string = deriveSlug(fname, cfg.kind);
    rawDocs.push({
      cfg,
      fname,
      slug,
      route: `${cfg.route}/${slug}`,
      title: data.title || firstHeading(body) || humanize(slug),
      date: deriveDate(fname, data),
      data,
      body,
    });
  }
}

// ---- wikiref resolver: full-fname + clean-slug -> route (posts, threads, docs, then trees) ----
const routeBySlug = new Map<string, string>();
const remember = (key: string, route: string): void => {
  const k = slugify(key);
  if (k && !routeBySlug.has(k)) routeBySlug.set(k, route);
};
for (const d of rawDocs) { remember(d.fname, d.route); remember(d.slug, d.route); }
for (const t of trees) remember(t.fname, t.route);
const resolveHref = (fname: string): string | null =>
  isMediaName(fname) ? mediaUrl(fname) : routeBySlug.get(slugify(fname)) ?? null;

// wikiref display text: the target doc's title (not its filename), else humanized
const titleBySlug = new Map<string, string>();
const rememberTitle = (key: string, title: string): void => {
  const k: string = slugify(key);
  if (k && !titleBySlug.has(k)) titleBySlug.set(k, title);
};
for (const d of rawDocs) { rememberTitle(d.fname, d.title); rememberTitle(d.slug, d.title); }
for (const t of trees) rememberTitle(t.fname, t.title);
const resolveText = (fname: string): string => titleBySlug.get(slugify(fname)) ?? humanize(slugify(fname));

// ---- pass 2: render ----
const renderer = createRenderer(resolveHref, resolveText);
const tw = { name: twitter.name, user: twitter.user };
const allDocs: Doc[] = [];
for (const d of rawDocs) {
  const selfSlugs = new Set<string>([slugify(d.fname), d.slug]);
  const body: string = stripSelfRefs(d.body, selfSlugs); // drop self-referential distribution links
  const isThread: boolean = d.cfg.kind === 'thread';
  const chunks: string[] = isThread ? splitTweets(body) : [];
  beginDoc(); // reset heading-id / outline capture for this doc
  const rawTweets: string[] = isThread
    ? await Promise.all(chunks.map((c) => Promise.resolve(renderer.parse(c)) as Promise<string>))
    : [];
  const tweets: string[] = rawTweets.map((t) => embedThreadLinks(t, tw)); // quote-tweet embeds
  const html: string = isThread
    ? tweets.join('\n')
    : embedThreadLinks((await Promise.resolve(renderer.parse(body))) as string, tw);
  const toc: TocItem[] = d.cfg.kind === 'doc' ? getDocToc() : [];
  allDocs.push({
    collection: d.cfg.name,
    kind: d.cfg.kind,
    fname: d.fname,
    slug: d.slug,
    title: d.title,
    route: d.route,
    date: d.date,
    summary: excerpt(body),
    concepts: wikirefTargets(body),
    external: externalLink(d.cfg, d.data, d.fname, d.slug),
    thread: threadMeta(d.cfg, d.data),
    toc,
    markdown: body,
    frontmatter: d.data,
    html,
    tweets,
  });
}

// ---- project README, rendered for the /doc landing ----
let readmeHtml = '';
let readmeToc: TocItem[] = [];
try {
  const readmeRaw: string = fs.readFileSync(process.env.WB_README ?? '../../README.md', 'utf-8');
  beginDoc();
  readmeHtml = embedThreadLinks((await Promise.resolve(renderer.parse(readmeRaw))) as string, tw)
    .replace(/\.\/sites\/main\/static\//g, '/'); // README paths are repo-relative; sites/main/static/ is served at root
  readmeToc = getDocToc();
} catch {
  /* no README -> empty landing */
}
export { readmeHtml, readmeToc };

// ---- exports ----
function byCollection(name: string): Doc[] {
  return allDocs
    .filter((d) => d.collection === name)
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.title.localeCompare(b.title));
}

export const posts: Doc[] = byCollection('posts');
export const threads: Doc[] = byCollection('threads');
export const docs: Doc[] = byCollection('docs');
export { allDocs };

export const toMeta = (d: Doc): DocMeta => ({
  collection: d.collection,
  kind: d.kind,
  fname: d.fname,
  slug: d.slug,
  title: d.title,
  route: d.route,
  date: d.date,
  summary: d.summary,
  concepts: d.concepts,
  external: d.external,
  thread: d.thread,
});
