// the vault the app recreations show: the bk.how-to-read-a-book transplant starter
// (how-to/transplant-starters), open on the note `active-reading`. same vault and note
// as the cli samples in cli-samples.ts. the vault's `test.md` syntax fixture is left out.

export type Doctype = 'index' | 'entry' | 'book' | 'doc' | 'zombie';

export interface FileRow {
  depth: number;
  name: string;
  dir: boolean;
  open?: boolean;
  active?: boolean;
}

export interface KnowtreeRow {
  depth: number;
  name: string;
  doctype: Doctype;
  // undefined: a leaf
  open?: boolean;
  active?: boolean;
}

export interface RefGroup {
  attrs: Record<string, string[]>;
  links: string[];
}

export interface SearchHit {
  name: string;
  line: number;
  before: string;
  match: string;
  after: string;
}

export const VAULT_NAME: string = 'bk.how-to-read-a-book';
export const NOTE_NAME: string = 'active-reading';
export const NOTE_PATH: string[] = ['tree', 'entries', 'active-reading.md'];

// each note's `: title ::` (labels follow the app's default title display)
export const TITLES: Record<string, string> = {
  '4-levels-of-reading': '4 Levels Of Reading',
  'active-reading': 'Active Reading',
  'analytical-reading': 'Analytical Reading',
  'analyze-discussion': 'Analyze Discussion',
  'bk.how-to-read-a-book': 'How To Read A Book',
  'clarify-qs--est-neutral-propositions': 'Establish Neutral Propositions',
  'controversy': 'Controversy',
  'criticize': 'Criticize',
  'demanding-reader': 'Demanding Reader',
  'elementary-reading': 'Elementary Reading',
  'est-neutral-terms--bring-authors': 'Establish Neutral Terms, Bring Authors To Them',
  'how-to-read-kind': 'How To Read',
  'i.4-levels-of-reading': '4 Levels Of Reading',
  'i.read': 'Reading Index',
  'i.root': 'Root Index',
  'identify-controversial-issues': 'Identify Controversial Issues',
  'inspectional-reading': 'Inspectional Reading',
  'interpret': 'Interpret',
  'objective': 'Objective',
  'outline': 'Outline',
  'read': 'Read',
  'reading-comprehension': 'Reading Comprehension',
  'reading-goals': 'Reading Goals',
  'syntopical-reading': 'Syntopical Reading',
  'reading-log': 'Reading Log',
  'the-art-of-reading': 'The Art Of Reading',
  // zombies have no title; the tree and context rows show their names in title case
  'argument': 'Argument',
  'bonsai': 'Bonsai',
  'claim': 'Claim',
  'common-knowledge': 'Common Knowledge',
  'concentration': 'Concentration',
  'conclusion': 'Conclusion',
  'descriptive-argument': 'Descriptive Argument',
  'dialectic': 'Dialectic',
  'disciple': 'Disciple',
  'evidence': 'Evidence',
  'inspect-pass': 'Inspect Pass',
  'master': 'Master',
  'mature': 'Mature',
  'premise': 'Premise',
  'prescriptive-argument': 'Prescriptive Argument',
  'steel-man': 'Steel Man',
  'truth': 'Truth',
};

// every dangling wikiref in the vault (zombies carry no title)
export const ZOMBIES: string[] = [
  'argument', 'bonsai', 'claim', 'common-knowledge', 'concentration', 'conclusion',
  'descriptive-argument', 'dialectic', 'disciple', 'evidence', 'habit', 'inspect-pass',
  'master', 'mature', 'premise', 'prescriptive-argument', 'steel-man', 'truth',
];

export function doctypeOf(name: string): Doctype {
  if (ZOMBIES.includes(name)) return 'zombie';
  if (name.startsWith('i.')) return 'index';
  if (name.startsWith('bk.')) return 'book';
  return 'entry';
}

export function titleOf(name: string): string {
  return TITLES[name] ?? name;
}

export const FILE_TREE: FileRow[] = [
  { depth: 0, name: '_media', dir: true },
  { depth: 0, name: 'books', dir: true },
  { depth: 0, name: 'daily-note', dir: true },
  { depth: 0, name: 'template', dir: true },
  { depth: 0, name: 'tree', dir: true, open: true },
  { depth: 1, name: 'entries', dir: true, open: true },
  { depth: 2, name: '4-levels-of-reading.md', dir: false },
  { depth: 2, name: 'active-reading.md', dir: false, active: true },
  { depth: 2, name: 'analytical-reading.md', dir: false },
  { depth: 2, name: 'analyze-discussion.md', dir: false },
  { depth: 2, name: 'authors-problem.md', dir: false },
  { depth: 2, name: 'authors-solution.md', dir: false },
  { depth: 2, name: 'classify-kind.md', dir: false },
  { depth: 2, name: 'come-to-terms.md', dir: false },
  { depth: 2, name: 'compose-argument.md', dir: false },
  { depth: 1, name: 'index', dir: true },
  { depth: 0, name: 'config.toml', dir: false },
  { depth: 0, name: 't.doc.toml', dir: false },
];

// `tendr tree`, from the root index down through i.read
export const KNOWTREE: KnowtreeRow[] = [
  { depth: 0, name: 'i.root', doctype: 'index', open: true },
  { depth: 1, name: 'bonsai', doctype: 'zombie' },
  { depth: 1, name: 'i.read', doctype: 'index', open: true },
  { depth: 2, name: 'read', doctype: 'entry', open: true },
  { depth: 3, name: 'demanding-reader', doctype: 'entry', open: true },
  { depth: 4, name: 'the-art-of-reading', doctype: 'entry' },
  { depth: 4, name: 'reading-comprehension', doctype: 'entry' },
  { depth: 3, name: 'active-reading', doctype: 'entry', active: true },
  { depth: 3, name: 'reading-goals', doctype: 'entry' },
  { depth: 2, name: 'i.4-levels-of-reading', doctype: 'index', open: true },
  { depth: 3, name: '4-levels-of-reading', doctype: 'entry', open: true },
  { depth: 4, name: 'elementary-reading', doctype: 'entry', open: false },
  { depth: 4, name: 'inspectional-reading', doctype: 'entry', open: false },
  { depth: 4, name: 'analytical-reading', doctype: 'entry', open: false },
  { depth: 4, name: 'syntopical-reading', doctype: 'entry', open: false },
];

export const ANCESTORS: string[] = ['i.root', 'i.read', 'read'];

// lines that open a fold (list items with nested children), 1-indexed
export const FOLDABLE: number[] = [12, 13, 16, 20, 23, 28];

// the cursor sits at the end of the last line; status bar stats from `wc`
export const CURSOR_LINE: number = 30;
export const NOTE_STATS: string[] = ['Ln 30, Col 31', '30 lines', '128 words', '918 chars', 'UTF-8'];

// `tendr status active-reading --json`; each ref occurs once in its source
export const BACK: RefGroup = {
  attrs: { habit: ['demanding-reader'] },
  links: ['bk.how-to-read-a-book', 'syntopical-reading', 'the-art-of-reading', 'i.read'],
};

export const FORE: RefGroup = {
  attrs: { require: ['concentration'] },
  links: [
    'outline', 'inspect-pass', 'interpret', 'est-neutral-terms--bring-authors',
    'clarify-qs--est-neutral-propositions', 'criticize', 'identify-controversial-issues',
    'analyze-discussion', 'habit', 'demanding-reader',
  ],
};

// context phase: in the web but not the tree (spurs and isolates are empty, so hidden)
export const ORPHANS: string[] = ['bk.how-to-read-a-book', 'controversy', 'how-to-read-kind', 'objective'];

// `tendr search habit`
export const SEARCH_QUERY: string = 'habit';
export const SEARCH_HITS: SearchHit[] = [
  { name: 'active-reading', line: 26, before: '- Once it\'s a [[', match: 'habit', after: ']], you are now a [[demanding-reader]].' },
  { name: 'demanding-reader', line: 7, before: ': tldr :: "A reader who has established a ', match: 'habit', after: ' of active reading."' },
  { name: 'demanding-reader', line: 9, before: ': ', match: 'habit', after: ' :: [[active-reading]]' },
  { name: '4-levels-of-reading', line: 6, before: '...which are to be ', match: 'habit', after: 'uated by any skilled, demanding reader...' },
];

// every reference to active-reading, grouped by referencing note (the rename demo rewrites
// these). the starter's own references come first; reading-log is an extra note that holds
// the kinds the starter does not use (list attr, header link, embeds). `tendr rename` was
// checked against every kind shown here, in a scratch copy of the vault.
export interface RefLine {
  line: number;
  // the source text around the reference
  before: string;
  after: string;
  embed?: boolean;
  header?: string;
  label?: string;
}

export interface RefSource {
  name: string;
  lines: RefLine[];
}

export const REFS_TO_NOTE: RefSource[] = [
  { name: 'i.read', lines: [{ line: 13, before: '  - ', after: '' }] },
  { name: 'bk.how-to-read-a-book', lines: [{ line: 18, before: '- ', after: '' }] },
  { name: 'the-art-of-reading', lines: [{ line: 11, before: '- ', after: '' }] },
  { name: 'demanding-reader', lines: [{ line: 9, before: ': habit :: ', after: '' }] },
  { name: 'syntopical-reading', lines: [{ line: 22, before: '- This is the _most_ ', label: 'active', after: ' form of reading.' }] },
  {
    name: 'reading-log',
    lines: [
      { line: 3, before: ': related :: ', after: ', [[outline]]' },
      { line: 7, before: '- The ', header: 'characteristics', after: ' list' },
      { line: 8, before: '- ', embed: true, after: '' },
      { line: 9, before: '- ', embed: true, header: 'characteristics', after: '' },
    ],
  },
];

// wizard (Cmd+K) sample: typing `conc` lists the matching note and zombie
export const WIZARD_QUERY: string = 'conc';
export const WIZARD_HITS: string[] = ['concentration', 'conclusion'];
