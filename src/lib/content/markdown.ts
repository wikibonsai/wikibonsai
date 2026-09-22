// ============================================================================
// marked setup — builds the Marked instance and installs our plugins:
//   • marked-wikirefs  — [[wikilinks]] / ![[embeds]] / :wikiattrs::
//   • marked-caml      — `: key :: value` metadata (render off; used for parsing)
//   • @mention         — link to x.com/<user>
//   • mermaid fences   — ```mermaid -> <pre class="mermaid"> (rendered client-side)
//
// The content transformation rules (parsing, slugs, tweet/thread cleanup, etc.)
// live in render-rules.ts; the wikiref href/title resolver maps are in index.ts.
// ============================================================================

import { Marked } from 'marked';
import wikirefsExtension from 'marked-wikirefs';
import camlExtension from 'marked-caml';
import { slugify, humanize } from './render-rules';
import type { TocItem } from './types';

export type HrefResolver = (fname: string) => string | null;

// heading anchors + "on this page" outline are captured DURING rendering so the
// outline ids exactly match the rendered heading ids (and are deduped uniquely).
// Bracket each document's render with beginDoc() / getDocToc().
let headingIds = new Set<string>();
let docToc: TocItem[] = [];
export function beginDoc(): void { headingIds = new Set(); docToc = []; }
export function getDocToc(): TocItem[] { return docToc; }

// @mention -> link to the X account
const mentionExtension = {
  extensions: [{
    name: 'xmention',
    level: 'inline' as const,
    start(src: string): number | undefined {
      const i = src.search(/@\w/);
      return i < 0 ? undefined : i;
    },
    tokenizer(src: string): { type: string; raw: string; user: string } | undefined {
      const m = /^@(\w{1,15})/.exec(src);
      return m ? { type: 'xmention', raw: m[0], user: m[1] } : undefined;
    },
    renderer(token: { user: string }): string {
      return `<a class="x-mention" href="https://x.com/${token.user}">@${token.user}</a>`;
    },
  }],
};

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ```mermaid fences -> <pre class="mermaid"> (rendered client-side; see the
// `mermaid` action). Other code fences fall through to marked's default.
const mermaidRenderer = {
  renderer: {
    code(token: { lang?: string; text: string }): string | false {
      if (token.lang === 'mermaid') return `<pre class="mermaid">${escapeHtml(token.text)}</pre>\n`;
      return false;
    },
  },
};

// headings get unique slugified `id`s + feed the outline (see beginDoc/getDocToc)
const headingRenderer = {
  renderer: {
    heading(
      this: { parser: { parseInline: (tokens: unknown) => string } },
      token: { depth: number; text: string; tokens: unknown },
    ): string {
      let id: string = slugify(token.text);
      if (headingIds.has(id)) { let n = 1; while (headingIds.has(`${id}-${n}`)) n++; id = `${id}-${n}`; }
      headingIds.add(id);
      if (token.depth === 2 || token.depth === 3) {
        docToc.push({ depth: token.depth, text: token.text.replace(/[*_`~]/g, ''), id });
      }
      const inner: string = this.parser.parseInline(token.tokens);
      return `<h${token.depth} id="${id}">${inner}</h${token.depth}>\n`;
    },
  },
};

/** build a marked instance with the wikibonsai extensions, an href resolver, and
 *  an optional text resolver (so wikirefs display the target's title, not filename) */
export function createRenderer(resolveHref: HrefResolver, resolveText?: (fname: string) => string): Marked {
  const marked = new Marked({ gfm: true, breaks: true });
  marked.use(camlExtension({ attrs: { render: false } }));
  marked.use(wikirefsExtension({
    resolveHtmlHref: (fname: string): string | null => resolveHref(fname),
    resolveHtmlText: (fname: string): string => (resolveText ? resolveText(fname) : humanize(slugify(fname))),
  }));
  marked.use(mentionExtension);
  marked.use(mermaidRenderer);
  marked.use(headingRenderer);
  return marked;
}
