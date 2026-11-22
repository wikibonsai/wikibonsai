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
import type { Backref, CollectionConfig, Doc, DocMeta, ExternalLink, NavGroup, NavNode, ThreadMeta, TocItem } from './types';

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
function externalLink(cfg: CollectionConfig, data: Record<string, string>, fname: string, slug: string, group: string): ExternalLink | null {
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
  const sub: string = group ? `${group}/` : '';
  const file: string = `${sub}${id}${host.ext ?? ''}`;
  return { href: `${host.base}/${file}`, label };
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
        // a publication's landing (same name as its dir); in docs it is the group's own page
        if (cfg.kind !== 'doc' && e.name.slice(0, -3) === dirname) continue;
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
  group: string;                       // subdir under the collection dir ('' = root)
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
    const rel: string = path.dirname(path.relative(cfg.dir, file));
    const group: string = rel === '.' ? '' : rel.split(path.sep)[0];
    rawDocs.push({
      cfg,
      fname,
      slug,
      route: `${cfg.route}/${slug}`,
      group,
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

// glossary fallback: TERMS.md defines each concept as a heading, so a bare [[term]]
// that matches no doc (e.g. the i.bonsai index) resolves to that term's section.
const termAnchor: Map<string, string> = new Map();
const termsDoc: RawDoc | undefined = rawDocs.find((d) => d.fname === 'TERMS');
if (termsDoc) {
  for (const m of termsDoc.body.matchAll(/^#{1,6}[ \t]+(.+?)[ \t]*$/gm)) {
    const k: string = slugify(m[1]);
    if (k && !termAnchor.has(k)) termAnchor.set(k, `${termsDoc.route}#${k}`);
  }
  // concept names in i.bonsai that differ from the heading that defines them:
  // plurals, and sub-terms defined inside a section rather than as their own heading.
  const alias: Record<string, string> = {
    entity: 'entities', dockind: 'dockinds', relkind: 'relkinds', color: 'colors',
    rel: 'relationships', document: 'doc', doctype: 'doc', docstate: 'state',
    lineage: 'fam', ancestor: 'fam', sibling: 'fam', descendent: 'fam',
  };
  for (const [from, to] of Object.entries(alias)) {
    const target: string | undefined = termAnchor.get(to);
    if (target && !termAnchor.has(from)) termAnchor.set(from, target);
  }
}

const resolveHref = (fname: string): string | null =>
  isMediaName(fname) ? mediaUrl(fname) : (routeBySlug.get(slugify(fname)) ?? termAnchor.get(slugify(fname)) ?? null);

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
const threadRenderer = createRenderer(resolveHref, resolveText, { footnotes: false }); // threads parse per-chunk; footnotes can't span chunks
const tw = { name: twitter.name, user: twitter.user };
// repo-relative static paths (./static/, ../static/, or the README's ./sites/main/static/) -> site root, where static/ is served
const rootStaticPaths = (html: string): string => html.replace(/\.\.?\/(?:sites\/main\/)?static\//g, '/');
const allDocs: Doc[] = [];
for (const d of rawDocs) {
  const selfSlugs = new Set<string>([slugify(d.fname), d.slug]);
  const body: string = stripSelfRefs(d.body, selfSlugs); // drop self-referential distribution links
  const isThread: boolean = d.cfg.kind === 'thread';
  const chunks: string[] = isThread ? splitTweets(body) : [];
  beginDoc(); // reset heading-id / outline capture for this doc
  const rawTweets: string[] = isThread
    ? await Promise.all(chunks.map((c) => Promise.resolve(threadRenderer.parse(c)) as Promise<string>))
    : [];
  const tweets: string[] = rawTweets.map((t) => embedThreadLinks(t, tw)); // quote-tweet embeds
  const html: string = isThread
    ? tweets.join('\n')
    : rootStaticPaths(embedThreadLinks((await Promise.resolve(renderer.parse(body))) as string, tw));
  const toc: TocItem[] = d.cfg.kind === 'doc' ? getDocToc() : [];
  allDocs.push({
    collection: d.cfg.name,
    kind: d.cfg.kind,
    group: d.group,
    fname: d.fname,
    slug: d.slug,
    title: d.title,
    route: d.route,
    date: d.date,
    summary: excerpt(body),
    concepts: wikirefTargets(body),
    external: externalLink(d.cfg, d.data, d.fname, d.slug, d.group),
    thread: threadMeta(d.cfg, d.data),
    toc,
    markdown: body,
    frontmatter: d.data,
    html,
    tweets,
    backrefs: [],
    hasH1: /^#[ \t]/m.test(body),
  });
}

// ---- backrefs: invert each doc's body wikirefs into "links to this page" ----
// sources are docs-collection pages only (posts/threads have no routes to link
// back to). Index docs (i.*) are excluded too: they reference everything by
// design, and the sidebar already shows tree placement. Frontmatter attrs
// (hypernym etc.) never count: concepts come from the body only.
const docByKey: Map<string, Doc> = new Map();
for (const d of allDocs) {
  for (const key of [slugify(d.fname), d.slug]) {
    if (key && !docByKey.has(key)) docByKey.set(key, d);
  }
}
for (const src of allDocs) {
  if (src.collection !== 'docs' || src.fname.startsWith('i.')) continue;
  for (const key of new Set(src.concepts.map(slugify))) {
    const target: Doc | undefined = docByKey.get(key);
    if (!target || target === src) continue;
    target.backrefs.push({ title: src.title, route: src.route });
  }
}
for (const d of allDocs) d.backrefs.sort((a: Backref, b: Backref) => a.title.localeCompare(b.title));

// ---- project README, rendered for the /doc landing ----
let readmeHtml = '';
let readmeToc: TocItem[] = [];
try {
  const readmeRaw: string = fs.readFileSync(process.env.WB_README ?? '../../README.md', 'utf-8');
  beginDoc();
  readmeHtml = rootStaticPaths(embedThreadLinks((await Promise.resolve(renderer.parse(readmeRaw))) as string, tw));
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

// ---- docs sidebar nav: groups ordered + nested by each group's index semtree ----
// a group headed by an index doc (fname 'i.*') whose semtree entries name docs in
// the group takes that tree's order and nesting; otherwise it lists alphabetically
// (e.g. i.bonsai's tree names TERMS concepts, not docs, so the root group falls back).
const NAV_GROUP_LABEL: Record<string, string> = { '': 'Philosophy' };
const NAV_GROUP_ORDER: string[] = ['', 'app'];

/** the indented `- [[wikilink]]` list entries of a semtree index body */
function semtreeEntries(md: string): { depth: number; fname: string }[] {
  const entries: { depth: number; fname: string }[] = [];
  for (const line of md.split(/\r?\n/)) {
    const m: RegExpExecArray | null = /^([ \t]*)- \[\[([^\]#|]+)\]\][ \t]*$/.exec(line);
    if (m) entries.push({ depth: Math.floor(m[1].replace(/\t/g, '  ').length / 2), fname: m[2].trim() });
  }
  return entries;
}

const navNode = (d: Doc): NavNode => ({ slug: d.slug, title: d.title, route: d.route, children: [] });

function groupNav(group: Doc[], index: Doc | null): NavNode[] {
  const rest: Doc[] = group.filter((d) => d !== index);
  const alphabetical = (): NavNode[] => rest.map(navNode).sort((a, b) => a.title.localeCompare(b.title));
  if (!index) return alphabetical();
  const docBySlug: Map<string, Doc> = new Map();
  for (const d of rest) { docBySlug.set(slugify(d.fname), d); docBySlug.set(d.slug, d); }
  const roots: NavNode[] = [];
  const stack: { depth: number; node: NavNode }[] = [];
  const placed: Set<Doc> = new Set();
  for (const e of semtreeEntries(index.markdown)) {
    const doc: Doc | undefined = docBySlug.get(slugify(e.fname));
    if (!doc || placed.has(doc)) continue; // entries naming non-docs (terms, trees) don't nav
    placed.add(doc);
    const node: NavNode = navNode(doc);
    while (stack.length && stack[stack.length - 1].depth >= e.depth) stack.pop();
    (stack.length ? stack[stack.length - 1].node.children : roots).push(node);
    stack.push({ depth: e.depth, node });
  }
  if (placed.size === 0) return alphabetical(); // the index's tree is conceptual, not a doc map
  for (const d of rest) {
    if (placed.has(d)) continue;
    // a doc missing from its index's tree still gets a nav entry, flagged and never dropped
    console.warn(`[content] docs nav: '${d.fname}' is not in ${index.fname}'s tree; appended to '${index.fname}' group`);
    roots.push(navNode(d));
  }
  return roots;
}

export const toMeta = (d: Doc): DocMeta => ({
  collection: d.collection,
  kind: d.kind,
  group: d.group,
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

export const docsNav: NavGroup[] = (() => {
  const keys: string[] = Array.from(new Set(docs.map((d) => d.group)));
  const ordered: string[] = [
    ...NAV_GROUP_ORDER.filter((k) => keys.includes(k)),
    ...keys.filter((k) => !NAV_GROUP_ORDER.includes(k)).sort(),
  ];
  return ordered.map((key): NavGroup => {
    const group: Doc[] = docs.filter((d) => d.group === key);
    const index: Doc | null = group.find((d) => d.fname.startsWith('i.')) ?? null;
    return {
      key,
      label: NAV_GROUP_LABEL[key] ?? (key || 'Docs'),
      index: index ? toMeta(index) : null,
      nodes: groupNav(group, index),
    };
  });
})();
