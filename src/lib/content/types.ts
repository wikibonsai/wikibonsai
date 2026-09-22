// content collections — shared types (Jekyll-collections inspired)

export type CollectionKind = 'post' | 'thread' | 'doc';

/** a content collection: a named, relocatable dir of markdown rendered to a route */
export interface CollectionConfig {
  name: string;          // machine name, e.g. 'posts'
  kind: CollectionKind;  // drives rendering + page style
  dir: string;           // source dir (repo-relative or absolute; env-overridable)
  route: string;         // route base, e.g. '/posts'
  label: string;         // human label for indexes / nav
  recursive?: boolean;   // walk subdirs (e.g. blog/<pub>/pst.*.md)
  match?: RegExp;        // only include files whose basename matches
  external?: ExternalHost; // where this content is cross-posted (substack, x, ...)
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

/** a fully rendered doc */
export interface Doc extends DocMeta {
  markdown: string;                    // body (frontmatter stripped)
  frontmatter: Record<string, string>;
  html: string;                        // rendered prose (post/doc); thread = joined fallback
  tweets: string[];                    // rendered html chunks (threads only; else [])
  toc: TocItem[];                      // heading outline (docs; else [])
}
