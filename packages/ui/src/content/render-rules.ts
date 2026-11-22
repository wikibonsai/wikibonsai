// ============================================================================
// content render rules — every special transform we apply to markdown, EXCEPT
// the marked instance setup itself (that lives in markdown.ts). All parsing goes
// through our packages (@wikibonsai/caml, @wikibonsai/wikirefs).
//
// parsing (via our packages):
//   • CAML frontmatter    — camlMkdn.load       (parseDoc)
//   • wikiref extraction  — wikirefs.scan       (wikirefTargets)
//   • slugify             — twine-utils slugify (slugify)
// filename conventions:
//   • deriveSlug, deriveDate, tweetId
// thread text cleanup (splitTweets → cleanTweet):
//   • split tweets on `---`
//   • strip position markers (1/n, fi/n, (n+1/n), <6/n>)
//   • strip bare <url> permalink lines
// whole-doc cleanup:
//   • strip self-referential distribution links  (stripSelfRefs)
//
// (rendering — wikirefs/caml/mention/mermaid — is in markdown.ts; the wikiref
//  href/title resolver MAPS are built in load.ts; zombie-link styling lives in
//  the content components' prose CSS.)
// ============================================================================

import * as camlMkdn from '@wikibonsai/caml';
import * as wikirefs from '@wikibonsai/wikirefs';
import { slugify as twineSlugify } from '@wikibonsai/twine-utils';
import type { CollectionKind } from './types';

const camlLoad: (raw: string) => { data?: Record<string, unknown>; content?: string } =
  camlMkdn.load;

interface WikiRef {
  match: string;
  filename?: { text: string };
  label?: { text: string };
}
export const scanWikiRefs = (md: string): WikiRef[] =>
  (wikirefs.scan(md) as { wikirefs?: WikiRef[] }).wikirefs ?? [];

/** filename / wikiref target -> url-safe slug (twine-utils' canonical slugifier) */
export function slugify(name: string): string {
  return twineSlugify(name);
}

/** humanize a slug into a title ('hello-world' -> 'Hello World') */
export function humanize(name: string): string {
  return name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/** parse CAML frontmatter (`: key :: value`) into metadata + body */
export function parseDoc(raw: string): { data: Record<string, string>; body: string } {
  let parsed: { data?: Record<string, unknown>; content?: string };
  try {
    parsed = camlLoad(raw) ?? {};
  } catch {
    parsed = { data: {}, content: raw };
  }
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed.data ?? {})) {
    data[k] = Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v);
  }
  return { data, body: parsed.content ?? raw };
}

/** derive a clean url slug from the wikibonsai filename convention */
export function deriveSlug(fname: string, kind: CollectionKind): string {
  let s: string = fname;
  if (kind === 'post') {
    // pst.<date|_>.<slug>
    s = s.replace(/^pst\./, '').replace(/^(?:\d{4}-\d{2}-\d{2}|_)\./, '');
  } else if (kind === 'thread') {
    // twt.<account>-<slug>-<tweetid> / ls.<account>-<slug> (account-agnostic)
    s = s.replace(/^(?:twt|ls)\./, '').replace(/^[^-]+-/, '').replace(/-\d{6,}$/, '');
  }
  return slugify(s);
}

/** the twitter status id at the end of a twt filename (twt.<user>-<name>-<id>) */
export function tweetId(fname: string): string | null {
  const m = /-(\d{6,})$/.exec(fname);
  return m ? m[1] : null;
}

/** derive an ISO-ish date: filename date segment, else published/created CAML time */
export function deriveDate(fname: string, data: Record<string, string>): string | null {
  const fromName = /(?:^|\.)(\d{4}-\d{2}-\d{2})\./.exec(fname);
  if (fromName) return fromName[1];
  return data.ptime || data.ctime || data.date || null;
}

// authoring markers threaded through tweets: `1/n`, `fi/n`, `(n+1/n)`, `<6/n>`
const TWEET_MARKER_RE = /^\s*<?\(?(?:\d+|fi|n\+1)\/n\)?>?\s*$/;
// a bare autolinked url on its own line (the quoted-tweet permalink under a [[link]])
const BARE_URL_RE = /^\s*<https?:\/\/[^>]+>\s*$/;
// a `---` separator line (tweet boundary; must never survive into rendered output)
const HR_LINE_RE = /^\s*-{3,}\s*$/;

/** strip a thread's position markers, bare permalink lines, and `---` separators */
export function cleanTweet(chunk: string): string {
  return chunk
    .split(/\r?\n/)
    .filter((line) => !TWEET_MARKER_RE.test(line) && !BARE_URL_RE.test(line) && !HR_LINE_RE.test(line))
    .join('\n')
    .trim();
}

/** strip self-referential (distribution / "retweet this") wikilinks — where a
 *  doc links to itself — matched against the doc's own slugs (via wikirefs.scan) */
export function stripSelfRefs(text: string, selfSlugs: Set<string>): string {
  let out: string = text;
  for (const ref of scanWikiRefs(text)) {
    if (ref.filename && selfSlugs.has(slugify(ref.filename.text))) {
      out = out.split(ref.match).join('');
    }
  }
  return out;
}

/** split a thread body into tweet chunks on `---` separator lines */
export function splitTweets(body: string): string[] {
  return body
    .split(/^[ \t]*---[ \t]*$/m)
    .map((s) => cleanTweet(s))
    .filter((s) => s.length > 0);
}

/** first H1/H2 heading text, if any */
export function firstHeading(md: string): string | null {
  const m = /^#{1,2}\s+(.+)$/m.exec(md);
  return m ? m[1].replace(/\[\^[^\]\n]+\]/g, '').trim() : null; // drop footnote refs from the title
}

/** all wikiref targets referenced in a body (via wikirefs.scan) */
export function wikirefTargets(md: string): string[] {
  const out = new Set<string>();
  for (const ref of scanWikiRefs(md)) if (ref.filename?.text) out.add(ref.filename.text);
  return [...out];
}

export const xUserUrl = (user: string): string => `https://x.com/${user}`;
export const xStatusUrl = (id: string, user: string): string => `https://x.com/${user}/status/${id}`;

/** style resolved wikilinks that point at a thread as quote-tweet embed cards,
 *  mirroring the tweet cell (avatar · name @handle · linked title) */
export function embedThreadLinks(
  html: string,
  tw: { name: string; user: string },
): string {
  return html.replace(
    /<a class="wiki link" href="(\/thread\/[^"]+)"[^>]*>(.*?)<\/a>/g,
    (_m, href: string, text: string) =>
      `<a class="tweet-embed" href="${href}">` +
        `<span class="tweet-embed-avatar" aria-hidden="true"></span>` +
        `<span class="tweet-embed-body">` +
          `<span class="tweet-embed-meta"><b>${tw.name}</b> @${tw.user}</span>` +
          `<span class="tweet-embed-text">${text}</span>` +
        `</span>` +
      `</a>`,
  );
}

/** plain-text excerpt: first prose paragraph, wikirefs reduced to their text */
export function excerpt(body: string, max = 200): string {
  let para = body
    .split(/\n{2,}/)
    .map((p) => cleanTweet(p).trim())
    .find((p) => p && !p.startsWith('#') && !p.startsWith(':') && !/^-{3,}$/.test(p) && !/^!?\[\[/.test(p) && !/^</.test(p)) ?? '';
  for (const ref of scanWikiRefs(para)) {
    para = para.split(ref.match).join(ref.label?.text ?? ref.filename?.text ?? '');
  }
  const clean = para
    .replace(/<https?:[^>]+>/g, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1') // markdown links and images -> their text
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length > max ? clean.slice(0, max).trimEnd() + '…' : clean;
}
