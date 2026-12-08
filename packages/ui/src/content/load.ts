// content collections loader (server-only)
//
// Mirrors the trees loader's build-time approach ($ui/data/trees): read each
// collection's markdown dir with `fs` at build/prerender time, parse CAML
// frontmatter, and render to HTML. Two passes so wikirefs resolve across every
// collection, then the trees (first match wins). A collection with an `origin`
// belongs to another site: its docs only resolve wikirefs, to absolute urls.

import fs from 'fs';
import path from 'path';
import { browser } from '$app/environment';

if (browser) {
  throw new Error('content collections can only be imported server-side');
}

import type { Tree } from '../data/trees';
import { createRenderer, beginDoc, getDocToc } from './markdown';
import {
  slugify, humanize, parseDoc, deriveSlug, deriveDate,
  splitTweets, stripSelfRefs, firstHeading, wikirefTargets, excerpt, tweetId,
  embedThreadLinks, xUserUrl, xStatusUrl,
} from './render-rules';
import { buildMediaManifest, mediaUrl, isMediaName } from './media';
import type { Backref, CollectionConfig, Doc, DocMeta, ExternalLink, NavGroup, NavNode, ThreadMeta, TocItem, XAccount } from './types';

export interface ContentOptions {
  collections: CollectionConfig[];  // rendered here, except those with an origin
  trees: Tree[];                    // wikiref targets after the collections
  x?: XAccount;                     // the account threads are posted from (required with a thread collection)
  readme?: string;                  // a markdown file rendered as the readme
}

export interface Content {
  docs: Doc[];                               // every rendered doc
  collection: (name: string) => Doc[];       // a collection's docs, newest then by title
  nav: (name: string) => NavGroup[];         // a docs collection's sidebar groups
  readmeHtml: string;                        // '' without a readme option
  readmeToc: TocItem[];
}

interface RawDoc {
  cfg: CollectionConfig;
  fname: string;                       // basename without .md (full, wikiref identity)
  slug: string;                        // clean url slug
  route: string;                       // absolute when the collection has an origin
  group: string;                       // subdir under the collection dir ('' = root)
  title: string;
  date: string | null;
  data: Record<string, string>;
  body: string;
}

/** twitter/X info for a thread doc (null for non-threads) */
function threadMeta(cfg: CollectionConfig, data: Record<string, string>, x: XAccount | undefined): ThreadMeta | null {
  if (cfg.kind !== 'thread') return null;
  if (!x) throw new Error(`[content] thread collection '${cfg.name}' needs the x option`);
  const user: string = (data.author || x.user).replace(/^@/, '');
  return {
    name: data.name || x.name,
    user,
    userUrl: xUserUrl(user),
    avatar: x.avatar,
    emoji: x.emoji,
  };
}

/** the doc's canonical copy on its hosting service: exact CAML `: url ::` if
 *  present, else <host base>/<slug|fname><ext> so the path matches across hosts */
function externalLink(cfg: CollectionConfig, data: Record<string, string>, fname: string, slug: string, group: string, x: XAccount | undefined): ExternalLink | null {
  const label: string = cfg.external?.label ?? 'source';
  if (cfg.kind === 'thread') {
    const id: string | null = tweetId(fname); // prefer the clean x.com url rebuilt from the tweet id
    if (id && x) return { href: xStatusUrl(id, x.user), label };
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

function readDir(dir: string): fs.Dirent[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    throw new Error(`[content] cannot read content dir '${dir}': ${(e as Error).message}`);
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
  const countItems = (dir: string): number =>
    readDir(dir).filter((e: fs.Dirent) => e.isFile() && e.name.endsWith('.md') && isItem(e.name)).length;

  const walk = (dir: string): void => {
    const dirname: string = path.basename(dir);
    for (const e of readDir(dir).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name.startsWith('.') || e.name.startsWith('_')) continue; // hidden, _media, _drafts
      const full: string = path.join(dir, e.name);
      if (e.isDirectory()) {
        const entryMd: string = path.join(full, `${e.name}.md`);
        if (isItem(`${e.name}.md`) && fs.existsSync(entryMd) && countItems(full) <= 1) {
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

function readCollection(cfg: CollectionConfig): RawDoc[] {
  return discover(cfg).map((file: string): RawDoc => {
    const fname: string = path.basename(file, '.md');
    const { data, body } = parseDoc(fs.readFileSync(file, 'utf-8'));
    const slug: string = deriveSlug(fname, cfg.kind);
    const rel: string = path.dirname(path.relative(cfg.dir, file));
    return {
      cfg,
      fname,
      slug,
      route: `${cfg.origin ?? ''}${cfg.route}/${slug}`,
      group: rel === '.' ? '' : rel.split(path.sep)[0],
      title: data.title || firstHeading(body) || humanize(slug),
      date: deriveDate(fname, data),
      data,
      body,
    };
  });
}

// glossary: TERMS.md defines each concept as a heading, so a bare [[term]] that
// matches no doc (e.g. the i.bonsai index) resolves to that term's section.
// Concept names in i.bonsai that differ from the heading that defines them:
// plurals, and sub-terms defined inside a section rather than as their own heading.
const GLOSSARY_FNAME: string = 'TERMS';
const GLOSSARY_ALIAS: Record<string, string> = {
  entity: 'entities', dockind: 'dockinds', relkind: 'relkinds', color: 'colors',
  rel: 'relationships', document: 'doc', doctype: 'doc', docstate: 'state',
  lineage: 'fam', ancestor: 'fam', sibling: 'fam', descendent: 'fam',
};

function glossaryAnchors(rawDocs: RawDoc[]): Map<string, string> {
  const anchors: Map<string, string> = new Map();
  const terms: RawDoc | undefined = rawDocs.find((d) => d.fname === GLOSSARY_FNAME);
  if (!terms) return anchors;
  for (const m of terms.body.matchAll(/^#{1,6}[ \t]+(.+?)[ \t]*$/gm)) {
    const k: string = slugify(m[1]);
    if (k && !anchors.has(k)) anchors.set(k, `${terms.route}#${k}`);
  }
  for (const [from, to] of Object.entries(GLOSSARY_ALIAS)) {
    const target: string | undefined = anchors.get(to);
    if (target && !anchors.has(from)) anchors.set(from, target);
  }
  return anchors;
}

// ---- docs sidebar nav: groups ordered + nested by each group's index knowtree ----
// a group headed by an index doc (fname 'i.*') whose knowtree entries name docs in
// the group takes that tree's order and nesting; otherwise it lists alphabetically
// (e.g. i.bonsai's tree names TERMS concepts, not docs, so its group falls back).

/** the indented `- [[wikilink]]` list entries of a knowtree index body */
function knowtreeEntries(md: string): { depth: number; fname: string }[] {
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
  for (const e of knowtreeEntries(index.markdown)) {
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

function buildNav(cfg: CollectionConfig, docs: Doc[]): NavGroup[] {
  const labels: Map<string, string> = new Map((cfg.groups ?? []).map((g) => [g.key, g.label]));
  const order: string[] = (cfg.groups ?? []).map((g) => g.key);
  const keys: string[] = Array.from(new Set(docs.map((d) => d.group)));
  const ordered: string[] = [
    ...order.filter((k) => keys.includes(k)),
    ...keys.filter((k) => !order.includes(k)).sort(),
  ];
  return ordered.map((key): NavGroup => {
    const group: Doc[] = docs.filter((d) => d.group === key);
    const index: Doc | null = group.find((d) => d.fname.startsWith('i.')) ?? null;
    return {
      key,
      label: labels.get(key) ?? (key || cfg.label),
      index: index ? toMeta(index) : null,
      nodes: groupNav(group, index),
    };
  });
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

export async function loadContent(opts: ContentOptions): Promise<Content> {
  const { collections, trees, x } = opts;
  const local: CollectionConfig[] = collections.filter((c) => c.origin === undefined);

  // ---- pass 1: discover raw docs across every collection ----
  const rawDocs: RawDoc[] = collections.flatMap(readCollection);

  // ---- wikiref resolver: full-fname + clean-slug -> route (collections, then trees) ----
  const routeBySlug: Map<string, string> = new Map();
  const titleBySlug: Map<string, string> = new Map();
  const remember = (key: string, route: string, title: string): void => {
    const k: string = slugify(key);
    if (!k) return;
    if (!routeBySlug.has(k)) routeBySlug.set(k, route);
    if (!titleBySlug.has(k)) titleBySlug.set(k, title);
  };
  for (const d of rawDocs) { remember(d.fname, d.route, d.title); remember(d.slug, d.route, d.title); }
  for (const t of trees) remember(t.fname, t.route, t.title);
  const termAnchor: Map<string, string> = glossaryAnchors(rawDocs);
  const media: Map<string, string> = buildMediaManifest(local.map((c) => c.dir));

  const resolveHref = (fname: string): string | null =>
    isMediaName(fname)
      ? mediaUrl(media, fname)
      : (routeBySlug.get(slugify(fname)) ?? termAnchor.get(slugify(fname)) ?? null);
  // wikiref display text: the target doc's title (not its filename), else humanized
  const resolveText = (fname: string): string => titleBySlug.get(slugify(fname)) ?? humanize(slugify(fname));

  // ---- pass 2: render the local collections ----
  const renderer = createRenderer(resolveHref, resolveText);
  const threadRenderer = createRenderer(resolveHref, resolveText, { footnotes: false }); // threads parse per-chunk; footnotes can't span chunks
  // wikiref links to threads become quote-tweet embed cards (with an x account)
  const embeds = (html: string): string => (x ? embedThreadLinks(html, { name: x.name, user: x.user }) : html);
  // repo-relative static paths (./static/, ../static/, or the README's ./sites/main/static/) -> site root, where static/ is served
  const rootStaticPaths = (html: string): string => html.replace(/\.\.?\/(?:sites\/main\/)?static\//g, '/');
  const docs: Doc[] = [];
  for (const d of rawDocs) {
    if (d.cfg.origin !== undefined) continue;
    const selfSlugs: Set<string> = new Set([slugify(d.fname), d.slug]);
    const body: string = stripSelfRefs(d.body, selfSlugs); // drop self-referential distribution links
    const isThread: boolean = d.cfg.kind === 'thread';
    const chunks: string[] = isThread ? splitTweets(body) : [];
    beginDoc(); // reset heading-id / outline capture for this doc
    const rawTweets: string[] = isThread
      ? await Promise.all(chunks.map((c) => Promise.resolve(threadRenderer.parse(c)) as Promise<string>))
      : [];
    const tweets: string[] = rawTweets.map(embeds);
    const html: string = isThread
      ? tweets.join('\n')
      : rootStaticPaths(embeds((await Promise.resolve(renderer.parse(body))) as string));
    const toc: TocItem[] = d.cfg.kind === 'doc' ? getDocToc() : [];
    docs.push({
      collection: d.cfg.name,
      kind: d.cfg.kind,
      group: d.group,
      fname: d.fname,
      slug: d.slug,
      title: d.title,
      route: d.route,
      date: d.date,
      summary: d.data.tldr?.replace(/^"(.*)"$/, '$1') || excerpt(body), // the doc's own `: tldr ::` (outer quotes dropped) when it has one
      concepts: wikirefTargets(body),
      external: externalLink(d.cfg, d.data, d.fname, d.slug, d.group, x),
      thread: threadMeta(d.cfg, d.data, x),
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
  // sources are doc pages only (posts/threads have no routes to link back to).
  // Index docs (i.*) are excluded too: they reference everything by design, and
  // the sidebar already shows tree placement. Frontmatter attrs (hypernym etc.)
  // never count: concepts come from the body only.
  const docByKey: Map<string, Doc> = new Map();
  for (const d of docs) {
    for (const key of [slugify(d.fname), d.slug]) {
      if (key && !docByKey.has(key)) docByKey.set(key, d);
    }
  }
  for (const src of docs) {
    if (src.kind !== 'doc' || src.fname.startsWith('i.')) continue;
    for (const key of new Set(src.concepts.map(slugify))) {
      const target: Doc | undefined = docByKey.get(key);
      if (!target || target === src) continue;
      target.backrefs.push({ title: src.title, route: src.route });
    }
  }
  for (const d of docs) d.backrefs.sort((a: Backref, b: Backref) => a.title.localeCompare(b.title));

  // ---- readme ----
  let readmeHtml: string = '';
  let readmeToc: TocItem[] = [];
  if (opts.readme !== undefined) {
    let readmeRaw: string;
    try {
      readmeRaw = fs.readFileSync(opts.readme, 'utf-8');
    } catch (e) {
      throw new Error(`[content] cannot read readme '${opts.readme}': ${(e as Error).message}`);
    }
    beginDoc();
    readmeHtml = rootStaticPaths(embeds((await Promise.resolve(renderer.parse(readmeRaw))) as string));
    readmeToc = getDocToc();
  }

  // ---- collections + nav ----
  const byName: Map<string, Doc[]> = new Map(local.map((c) => [
    c.name,
    docs
      .filter((d) => d.collection === c.name)
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.title.localeCompare(b.title)),
  ]));
  const navByName: Map<string, NavGroup[]> = new Map(
    local.filter((c) => c.kind === 'doc').map((c) => [c.name, buildNav(c, byName.get(c.name) ?? [])]),
  );
  const known = <T>(map: Map<string, T>, name: string, what: string): T => {
    const v: T | undefined = map.get(name);
    if (v === undefined) throw new Error(`[content] no local ${what} named '${name}'`);
    return v;
  };

  return {
    docs,
    collection: (name: string): Doc[] => known(byName, name, 'collection'),
    nav: (name: string): NavGroup[] => known(navByName, name, 'docs collection'),
    readmeHtml,
    readmeToc,
  };
}
