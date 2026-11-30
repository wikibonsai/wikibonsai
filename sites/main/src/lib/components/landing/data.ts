// content for the landing page: the sample notes, the three primitives, the
// tools for note-takers, the packages for app makers, the libraries for tool
// builders, and the closing links.

import {
  ROUTE_CONSULT,
  URL_DOCS_DESIGN,
  URL_DOCS_PHIL,
  URL_DOCS_STD_BED,
  URL_GERMINATOR,
  URL_REPO_GERMINATOR,
  URL_SOCIAL_GITHUB,
  URL_SOCIAL_SUBSTACK,
  URL_SSG_ASTRO,
  URL_SSG_ELEVENTY,
  URL_SSG_JEKYLL,
  URL_SSG_JEKYLL_PLUS,
  URL_TREE,
} from '$lib/util/const';
import { ROUTE_LORE, URL_TEND } from '$ui/data/sites';

////
// urls

const GH: string = 'https://github.com/wikibonsai';
export const repo = (name: string): string => `${GH}/${name}`;
/** a primitive's spec of test cases */
export const spec = (repoName: string): string => `${repo(repoName)}/tree/main/spec`;

/** the github mark's svg path (viewBox 0 0 98 96) */
export const GITHUB_MARK: string = 'M48.854 0C21.839 0 0 22 0 49.217c0 21.756 13.993 40.172 33.405 46.69 2.427.49 3.316-1.059 3.316-2.362 0-1.141-.08-5.052-.08-9.127-13.59 2.934-16.42-5.867-16.42-5.867-2.184-5.704-5.42-7.17-5.42-7.17-4.448-3.015.324-3.015.324-3.015 4.934.326 7.523 5.052 7.523 5.052 4.367 7.496 11.404 5.378 14.235 4.074.404-3.178 1.699-5.378 3.074-6.6-10.839-1.141-22.243-5.378-22.243-24.283 0-5.378 1.94-9.778 5.014-13.2-.485-1.222-2.184-6.275.486-13.038 0 0 4.125-1.304 13.426 5.052a46.97 46.97 0 0 1 12.214-1.63c4.125 0 8.33.571 12.213 1.63 9.302-6.356 13.427-5.052 13.427-5.052 2.67 6.763.97 11.816.485 13.038 3.155 3.422 5.015 7.822 5.015 13.2 0 18.905-11.404 23.06-22.324 24.283 1.78 1.548 3.316 4.481 3.316 9.126 0 6.6-.08 11.897-.08 13.526 0 1.304.89 2.853 3.316 2.364 19.412-6.52 33.405-24.935 33.405-46.691C97.707 22 75.788 0 48.854 0z';

export const URL_SYNTAX      : string = `${ROUTE_LORE}/terms`;
export const URL_MODULAR     : string = `${URL_DOCS_DESIGN}#why-so-modular`;
export const URL_BEDROCK     : string = URL_DOCS_STD_BED;
export const URL_PHILOSOPHY  : string = URL_DOCS_PHIL;
export const URL_TREE_SITE   : string = URL_TREE;
export const URL_TWO_HARD    : string = 'https://martinfowler.com/bliki/TwoHardThings.html';
export const URL_HYBRID     : string = 'https://x.com/TivadarDanka/status/2037507164907110791';

////
// syntax samples

/** one highlighted span inside a sample line */
export interface SyntaxToken {
  kind: 'text' | 'key' | 'sep' | 'value' | 'reftype' | 'wikiref' | 'embed' | 'bullet' | 'comment';
  text: string;
}

export type SyntaxLine = SyntaxToken[];

const key = (text: string): SyntaxToken => ({ kind: 'key', text });
const sep = (text: string): SyntaxToken => ({ kind: 'sep', text });
const val = (text: string): SyntaxToken => ({ kind: 'value', text });
const reftype = (text: string): SyntaxToken => ({ kind: 'reftype', text });
const ref = (text: string): SyntaxToken => ({ kind: 'wikiref', text });
const embed = (text: string): SyntaxToken => ({ kind: 'embed', text });
const bullet = (text: string): SyntaxToken => ({ kind: 'bullet', text });

////
// the three primitives

export interface Primitive {
  name: string;
  summary: string;
  sample: SyntaxLine[];
  repoName: string;
}

export const PRIMITIVES: Primitive[] = [
  {
    name: 'connect',
    summary: '[[wikirefs]]: links between notes, as typed wikiattrs, plain wikilinks, and wikiembeds. One scanner, one way to rename a file and keep every reference intact.',
    sample: [
      [sep(':'), reftype('type'), sep('::'), ref('[[wikiattr]]')],
      [ref('[[wikilink]]')],
      [embed('![[wikiembed.png]]')],
    ],
    repoName: 'wikirefs',
  },
  {
    name: 'describe',
    summary: 'CAML: colon attribute markup. Key and value lines that can sit anywhere in a note, with no frontmatter fences. Values can be wikirefs.',
    sample: [
      [sep(': '), key('key'), sep(' :: '), val('value')],
      [sep(': '), key('list'), sep(' :: '), val('one, two, three')],
      [sep(': '), reftype('kind'), sep(' :: '), ref('[[a-note]]')],
    ],
    repoName: 'caml',
  },
  {
    name: 'structure',
    summary: 'semtree: index files whose nested lists of wikirefs merge into one semantic tree. The text defines the hierarchy, not the folders.',
    sample: [
      [bullet('- '), ref('[[trunk]]')],
      [bullet('  - '), ref('[[branch]]')],
      [bullet('    - '), ref('[[leaf]]')],
    ],
    repoName: 'semtree',
  },
];

////
// pills: a repo, and optionally the thing itself beside it

/** the thing itself, beside its repo: a logo that opens the live site */
export interface SiteLink {
  href: string;
  imgSrc: string;
  label: string;
}

export interface RepoLink {
  label: string;
  /** the repo url; '' renders a greyed status pill with no link */
  href: string;
  /** a status note shown beside the link, such as "in progress" */
  note?: string;
  /** a logo on the pill's right half that opens the thing itself */
  site?: SiteLink;
}

////
// use it: tools for note-takers

export interface ToolEntry {
  title: string;
  summary: string;
  /** where the title links; '' leaves it plain text */
  href: string;
  links: RepoLink[];
}

interface SsgEntry {
  name: string;
  siteHref: string;
  imgSrc: string;
}

const SSGS: SsgEntry[] = [
  { name: 'astro-bloomz',    siteHref: URL_SSG_ASTRO,       imgSrc: '/img/logo/Astro.svg' },
  { name: 'eleventy-bloomz', siteHref: URL_SSG_ELEVENTY,    imgSrc: '/img/logo/eleventy-logo.svg' },
  { name: 'jekyll-bloomz',   siteHref: URL_SSG_JEKYLL,      imgSrc: '/img/logo/jekyll.png' },
  { name: 'jekyll-garden',   siteHref: URL_SSG_JEKYLL_PLUS, imgSrc: '/img/logo/jekyll-plus.svg' },
];

const TENDR_LOGO: string = '/img/tendr.svg';
const tendSection = (anchor: string, label: string): SiteLink => ({ href: `${URL_TEND}/#${anchor}`, imgSrc: TENDR_LOGO, label });

const TOOLS: ToolEntry[] = [
  {
    title: 'tendr',
    summary: 'Tend a knowledge layer by the method you know best. Browse, link, rename, and move notes with every reference kept intact.',
    href: URL_TEND,
    links: [
      { label: 'tendr-app', href: repo('tendr-app'), site: { href: URL_TEND, imgSrc: TENDR_LOGO, label: 'tend.wikibonsai.io' } },
      { label: 'tendr-cli', href: repo('tendr-cli'), site: tendSection('cli', 'tendr-cli on tend') },
      { label: 'tendr-skill', href: repo('tendr-skill'), site: tendSection('agents', 'tendr-skill on tend') },
      { label: 'vscode-tendr', href: repo('vscode-tendr'), site: tendSection('devs', 'vscode-tendr on tend') },
    ],
  },
  {
    title: 'Static sites',
    summary: 'Share what you\'ve grown with your favorite static site generator and retain the structure you\'ve cultivated in your markdown.',
    href: '',
    links: SSGS.map((ssg: SsgEntry): RepoLink => ({
      label: ssg.name,
      href: repo(ssg.name),
      site: { href: ssg.siteHref, imgSrc: ssg.imgSrc, label: `${ssg.name} demo` },
    })),
  },
  {
    title: 'Germinator',
    summary: 'An AI concept mapper: Grow the seed of a concept, then transplant it into your garden as structured markdown files.',
    href: URL_GERMINATOR,
    links: [
      { label: 'germinator', href: URL_REPO_GERMINATOR, site: { href: URL_GERMINATOR, imgSrc: '/img/logo/germinator.svg', label: 'the Germinator' } },
    ],
  },
];

function tool(title: string): ToolEntry {
  const found: ToolEntry | undefined = TOOLS.find((entry: ToolEntry): boolean => entry.title === title);
  if (!found) throw new Error(`landing data: no tool titled '${title}'`);
  return found;
}

/** the use-it grid, in order: tendr, static sites, Germinator */
export const USE_IT: ToolEntry[] = [tool('tendr'), tool('Static sites'), tool('Germinator')];

////
// make it: the base packages an agent can import instead of rewrite

/** one line of an agent prompt; a line that is not `ready` shows greyed as coming soon and stays out of the copy */
export interface PromptLine {
  text: string;
  ready: boolean;
}

/** the prompt that points an agent at the packages below, then installs the harness */
export const MAKE_IT_PROMPT: PromptLine[] = [
  { text: 'As we make our app, check WikiBonsai (https://wikibonsai.io/llms.txt) for pre-existing functionality and prefer importing over custom implementations.', ready: true },
  { text: 'Install the WikiBonsai scripts to build, test, and verify against the extended markdown standard.', ready: false },
];

const pkg = (name: string, summary: string): ToolEntry => ({ title: name, summary, href: repo(name), links: [{ label: name, href: repo(name) }] });

/** the whole engine, shown wide above its parts */
export const MAKE_IT_ENGINE: ToolEntry = pkg('synth-core', 'The whole engine in one import. References stay intact through CRUD operations, over the file adapters your app supplies. It is built from the parts below, and each one also works alone.');

/** the engine's parts, in order: config, types, and the index, then read, write, and search */
export const MAKE_IT_PARTS: ToolEntry[] = [
  pkg('trug-config', 'Read, validate, and edit config.toml without losing comments, and decide which files belong to a vault.'),
  pkg('almanac-types', 'Doctypes and attribute types. Resolve a note\'s type from the tree, fill placeholders, and validate attributes.'),
  pkg('caudex-index', 'An in-memory graph index of links, attributes, and the semantic tree, ready to query.'),
  pkg('thresh-scan', 'The read side. Turn file contents into structured docs with links, headers, titles, and ids. String in, data out.'),
  pkg('ripple-sync', 'The write side. Plan the follow-on edits for a rename or a move as a list of edits to apply.'),
  pkg('forage-search', 'Search: literal, regex, and fuzzy matching, unlinked mentions, and reference snippets.'),
];

/** the graph views, shown wide below the parts */
export const MAKE_IT_GRAPHS: ToolEntry = {
  title: 'graphs',
  summary: 'Draw what the index holds. treehouze-viz renders the whole garden as one graph in 2D, 3D, or VR. markgraphs draws an interactive tree from a markdown outline and a web from its caml attributes.',
  href: '',
  links: [
    { label: 'treehouze-viz', href: repo('treehouze-viz') },
    { label: 'markgraphs', href: repo('markgraphs') },
  ],
};

////
// support it: libraries and parser plugins by host

export interface HostGroup {
  host: string;
  summary: string;
  repos: RepoLink[];
}

/** the parser hosts, in order: language server, standalone, CodeMirror 6, then remark, markdown-it, marked */
export const HOSTS: HostGroup[] = [
  {
    host: 'Language server',
    summary: 'Language intelligence for wikirefs, caml, and semtree in any LSP-capable editor.',
    repos: [
      { label: 'in progress', href: '' },
    ],
  },
  {
    host: 'Standalone parsing',
    summary: 'Scan, parse, and edit each primitive. Framework-free TypeScript, with a spec of test cases behind wikirefs and caml.',
    repos: [
      { label: 'wikirefs', href: repo('wikirefs') },
      { label: 'caml', href: repo('caml') },
      { label: 'semtree', href: repo('semtree') },
    ],
  },
  {
    host: 'CodeMirror 6',
    summary: 'A Lezer grammar for parsing and highlighting, plus a live preview extension that conceals syntax and reveals it on selection.',
    repos: [
      { label: 'codemirror-wikirefs', href: repo('codemirror-wikirefs') },
      { label: 'codemirror-caml', href: repo('codemirror-caml') },
    ],
  },
  {
    host: 'remark / unified',
    summary: 'Three packages per primitive, following the micromark convention: a syntax extension, an mdast utility, and the remark plugin.',
    repos: [
      { label: 'remark-wikirefs', href: repo('remark-wikirefs') },
      { label: 'remark-caml', href: repo('remark-caml') },
    ],
  },
  {
    host: 'markdown-it',
    summary: 'Plugins that parse the syntax into tokens. You decide how links resolve and where metadata goes.',
    repos: [
      { label: 'markdown-it-wikirefs', href: repo('markdown-it-wikirefs') },
      { label: 'markdown-it-caml', href: repo('markdown-it-caml') },
    ],
  },
  {
    host: 'marked',
    summary: 'Extensions for the marked parser, the same shape as the markdown-it plugins.',
    repos: [
      { label: 'marked-wikirefs', href: repo('marked-wikirefs') },
      { label: 'marked-caml', href: repo('marked-caml') },
    ],
  },
];

////
// closing calls to action

export interface Cta {
  label: string;
  href: string;
  summary: string;
}

export const CTAS: Cta[] = [
  { label: 'Source',     href: URL_SOCIAL_GITHUB,   summary: 'Every project, on GitHub.' },
  { label: 'Newsletter', href: URL_SOCIAL_SUBSTACK, summary: 'Essays on knowledge and cognition, organic or artificial.' },
  { label: 'Consult',    href: ROUTE_CONSULT,       summary: 'Help with workflows or tool setup.' },
];
