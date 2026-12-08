// content collections — shared types (Jekyll-collections inspired)

export type CollectionKind = 'post' | 'thread' | 'doc';

/** a content collection: a named, relocatable dir of markdown rendered to a route */
export interface CollectionConfig {
  name: string;          // machine name, e.g. 'posts'
  kind: CollectionKind;  // drives rendering + page style
  dir: string;           // source dir (repo-relative or absolute; env-overridable)
  route: string;         // route base, e.g. '/post'
  label: string;         // human label for indexes / nav
  recursive?: boolean;   // walk subdirs (e.g. blog/<pub>/pst.*.md)
  match?: RegExp;        // only include files whose basename matches
  external?: ExternalHost; // where this content is cross-posted (substack, x, ...)
  origin?: string;       // another site's origin: its docs resolve wikirefs to absolute urls and are not rendered here
  groups?: NavGroupConfig[]; // docs sidebar groups in order (others follow alphabetically)
}

/** a docs sidebar group's place and its header fallback when it has no index doc */
export interface NavGroupConfig {
  key: string;    // '' (root docs) or a subdir name like 'app'
  label: string;
}

/** the x account that threads are posted from */
export interface XAccount {
  user: string;    // handle, without '@'
  name: string;    // display name
  avatar: string;  // profile image url
  emoji: string;   // fallback emoji when the avatar image is unavailable
}

/** an external service hosting the same content; cross-linked from each page */
export interface ExternalHost {
  base: string;                // base url, e.g. 'https://wibomd.substack.com/p'
  label: string;               // link label, e.g. 'Substack'
  path?: 'slug' | 'fname';     // which id forms the path (default 'slug' — matches across hosts)
  ext?: string;                // suffix appended to the id, e.g. '.md' for GitHub
}

/** a resolved cross-post link for a single doc */
export interface ExternalLink {
  href: string;
  label: string;
}

/** an entry in a doc's heading outline ("on this page") */
export interface TocItem {
  depth: number;  // 2 or 3
  text: string;
  id: string;     // anchor id (matches the rendered heading's id)
}

/** thread (twitter/X) rendering metadata */
export interface ThreadMeta {
  name: string;     // display name, e.g. 'WikiBonsai'
  user: string;     // handle, without '@'
  userUrl: string;  // https://x.com/<user>
  avatar: string;   // profile image url
  emoji: string;    // fallback emoji when the avatar image is unavailable
}

/** lightweight doc metadata (safe to pass to list pages) */
export interface DocMeta {
  collection: string;
  kind: CollectionKind;
  group: string;         // sidebar grouping: '' (root docs) or a subdir name like 'app'
  fname: string;         // source basename without extension
  slug: string;          // url slug
  title: string;
  route: string;         // full route, e.g. '/posts/hello'
  date: string | null;   // ISO-ish string if declared/derivable
  summary: string;       // plain-text excerpt
  concepts: string[];    // wikiref targets referenced in the body
  external: ExternalLink | null; // canonical copy on the hosting service
  thread: ThreadMeta | null;     // twitter/X info (threads only)
}

/** a node in a docs sidebar nav tree (nested when the group's index provides a knowtree) */
export interface NavNode {
  slug: string;
  title: string;
  route: string;
  children: NavNode[];
}

/** a docs sidebar nav group: its header (the group's index doc, if any) + entries */
export interface NavGroup {
  key: string;            // group key: '' (root docs) or a subdir name like 'app'
  label: string;          // header fallback when there is no index doc
  index: DocMeta | null;  // the group's index doc (fname 'i.*'); heads the group
  nodes: NavNode[];
}

/** a page that links to a doc ("links to this page") */
export interface Backref {
  title: string;
  route: string;
}

/** a fully rendered doc */
export interface Doc extends DocMeta {
  markdown: string;                    // body (frontmatter stripped)
  frontmatter: Record<string, string>;
  html: string;                        // rendered prose (post/doc); thread = joined fallback
  tweets: string[];                    // rendered html chunks (threads only; else [])
  toc: TocItem[];                      // heading outline (docs; else [])
  backrefs: Backref[];                 // pages whose body wikirefs point here
  hasH1: boolean;                      // body renders its own h1 (else the page supplies the title)
}
