// ============================================================================
// marked setup: builds the Marked instance and installs our plugins:
//   • marked-wikirefs:  [[wikilinks]] / ![[embeds]] / :wikiattrs::
//   • marked-caml:      `: key :: value` metadata (render off; used for parsing)
//   • @mention:         link to x.com/<user>
//   • mermaid fences:   ```mermaid -> <pre class="mermaid"> (rendered client-side)
//   • code fences:      shiki highlighting (github light/dark; custom caml grammar)
//   • footnotes:        [^ref] / [^ref]: def -> superscript links + notes section
//
// The content transformation rules (parsing, slugs, tweet/thread cleanup, etc.)
// live in render-rules.ts; the wikiref href/title resolver maps are in index.ts.
// ============================================================================

import { Marked } from 'marked';
import markedFootnote from 'marked-footnote';
import wikirefsExtension from '@wikibonsai/marked-wikirefs';
import camlExtension from '@wikibonsai/marked-caml';
import { createHighlighter, type Highlighter } from 'shiki';
import { camlGrammar } from './caml-grammar';
import { slugify, humanize } from './render-rules';
import type { TocItem } from './types';

// build-time highlighter (this module is server-only, imported by content/index.ts)
const highlighter: Highlighter = await createHighlighter({
  themes: ['github-light', 'github-dark'],
  langs: ['markdown', 'toml', 'yaml', 'json', 'shellscript', 'typescript', 'javascript', camlGrammar],
});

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

// code fences: ```mermaid -> <pre class="mermaid"> (rendered client-side; see the
// `mermaid` action); known languages -> shiki dual-theme html (dark colors apply
// via the html[data-theme='dark'] css override in the doc prose styles); unknown
// or untagged fences fall through to marked's default escaped <pre>.
const FENCE_ALIAS: Record<string, string> = { bash: 'shellscript', sh: 'shellscript', shell: 'shellscript', zsh: 'shellscript', js: 'javascript', ts: 'typescript', yml: 'yaml', md: 'markdown' };
const codeRenderer = {
  renderer: {
    code(token: { lang?: string; text: string }): string | false {
      if (token.lang === 'mermaid') return `<pre class="mermaid">${escapeHtml(token.text)}</pre>\n`;
      const tag: string = (token.lang ?? '').trim().toLowerCase();
      const lang: string = FENCE_ALIAS[tag] ?? tag;
      if (!lang || !highlighter.getLoadedLanguages().includes(lang)) return false;
      return highlighter.codeToHtml(token.text, {
        lang,
        themes: { light: 'github-light', dark: 'github-dark' },
        defaultColor: 'light',
      }) + '\n';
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
export function createRenderer(resolveHref: HrefResolver, resolveText?: (fname: string) => string, opts?: { footnotes?: boolean }): Marked {
  const marked: Marked = new Marked({ gfm: true, breaks: true });
  marked.use(camlExtension({ attrs: { render: false } }));
  marked.use(wikirefsExtension({
    resolveHtmlHref: (fname: string): string | undefined => resolveHref(fname) ?? undefined,
    resolveHtmlText: (fname: string): string => (resolveText ? resolveText(fname) : humanize(slugify(fname))),
  }));
  marked.use(mentionExtension);
  marked.use(codeRenderer);
  marked.use(headingRenderer);
  // footnotes need the ref and its definition in one parse; skip for threads,
  // which split a doc into per-tweet chunks (a lone [^ref] chunk would throw).
  if (opts?.footnotes !== false) marked.use(markedFootnote());
  // trusted content (own repo): pass raw html through so README/doc layout blocks
  // (centered logo, etc.) render. overrides marked-wikirefs' spec-escaping of html.
  marked.use({ renderer: { html(token: string | { text: string }): string { return typeof token === 'string' ? token : token.text; } } });
  return marked;
}
