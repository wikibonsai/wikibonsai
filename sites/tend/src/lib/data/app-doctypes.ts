// the starter's t.doc.toml (bk.how-to-read-a-book), trimmed to its doc, index, entry, and
// book tables, tokenized offline with a port of the app's toml highlighter
// (tools/editor/codemirror/lang/toml.ts). line numbers are the file's own.

export type TomlToken = 'plain' | 'comment' | 'heading' | 'key' | 'string' | 'operator' | 'punct' | 'bool' | 'number';

export interface TomlLine {
  n: number;
  tokens: [string, TomlToken][];
}

export const DOCTYPE_TOML: TomlLine[] = [
  { n: 1, tokens: [['# doctypes', 'comment']] },
  { n: 2, tokens: [] },
  { n: 3, tokens: [['[doc]', 'heading']] },
  { n: 4, tokens: [['path', 'key'], ['   ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"/"', 'string']] },
  { n: 5, tokens: [['color', 'key'], ['  ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"#31AF31"', 'string']] },
  { n: 6, tokens: [['attrs', 'key'], ['  ', 'plain'], ['=', 'operator'], [' ', 'plain'], ["['title', 'id', 'ctime', 'mtime', 'vtime']", 'heading']] },
  { n: 7, tokens: [] },
  { n: 8, tokens: [['[index]', 'heading']] },
  { n: 9, tokens: [['# icon   = "🪵" ; bonsai.trunk', 'comment']] },
  { n: 10, tokens: [['icon', 'key'], ['   ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"🗄"', 'string']] },
  { n: 11, tokens: [['color', 'key'], ['  ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"#F0C61F"', 'string']] },
  { n: 12, tokens: [['path', 'key'], ['   ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"/tree/index/"', 'string']] },
  { n: 13, tokens: [['prefix', 'key'], [' ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"i."', 'string']] },
  { n: 14, tokens: [] },
  { n: 15, tokens: [['[entry]', 'heading']] },
  { n: 16, tokens: [['# icon   = "🍃"; bonsai.leaf', 'comment']] },
  { n: 17, tokens: [['icon', 'key'], ['   ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"🏷"', 'string']] },
  { n: 18, tokens: [['color', 'key'], ['  ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"#31AF31"', 'string']] },
  { n: 19, tokens: [['path', 'key'], ['   ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"/tree/entries/"', 'string']] },
  { n: 20, tokens: [] },
  { n: 30, tokens: [['[book]', 'heading']] },
  { n: 31, tokens: [['color', 'key'], ['  ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"#fb3f2b"', 'string']] },
  { n: 32, tokens: [['icon', 'key'], ['   ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"📚"', 'string']] },
  { n: 33, tokens: [['path', 'key'], ['   ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"/books/"', 'string']] },
  { n: 34, tokens: [['prefix', 'key'], [' ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"bk."', 'string']] },
  { n: 35, tokens: [['attrs', 'key'], ['  ', 'plain'], ['=', 'operator'], [' ', 'plain'], ["['title', 'subtitle', 'author', 'pdate']", 'heading']] },
];

// the wizard's create-as list for a typed name (wizard/Wizard.svelte create picker): every
// doctype in t.doc.toml, its icon and color as declared, and where the note would land
export interface DoctypeChoice {
  name: string;
  icon: string | null;
  // as declared; null falls back to the doc node color
  color: string | null;
  path: string;
  prefix: string;
}

export const DOCTYPE_CHOICES: DoctypeChoice[] = [
  { name: 'doc', icon: null, color: '#31AF31', path: '/', prefix: '' },
  { name: 'index', icon: '🗄', color: '#F0C61F', path: '/tree/index/', prefix: 'i.' },
  { name: 'entry', icon: '🏷', color: '#31AF31', path: '/tree/entries/', prefix: '' },
  { name: 'daily-parent', icon: null, color: null, path: '/', prefix: '' },
  { name: 'daily-note', icon: '📓', color: null, path: '/daily-note/', prefix: '' },
  { name: 'book', icon: '📚', color: '#fb3f2b', path: '/books/', prefix: 'bk.' },
];

export const CREATE_NAME: string = 'syntopicon';

// wizard.createTarget: <path without trailing slash>/<prefix><name>.md
export function createTarget(choice: DoctypeChoice, name: string): string {
  return `${choice.path.replace(/\/+$/, '')}/${choice.prefix}${name}.md`;
}

// toml highlight classes (cm-theme.ts tags for the toml stream parser's token names); the
// .t-* colors live in styles/tendr-app.css
export const TOML_CLASS: Record<TomlToken, string> = {
  plain: '',
  comment: 't-comment',
  heading: 't-heading',
  key: 't-key',
  string: 't-string',
  operator: '',
  punct: 't-punct',
  bool: 't-string',
  number: 't-string',
};

// the many views doctype pane: the type file lines behind active-reading, an entry. the
// [doc] attrs list templates every note's attrs; the compute rows fill some of them.
// focus lines pulse with the note. line numbers are the starter files' own.
export interface TypeFileLine extends TomlLine {
  focus: boolean;
}

export interface TypeFile {
  name: string;
  lines: TypeFileLine[];
}

// the starter's t.attr.toml rows for the attrs every note starts with: the compute rows
// fill themselves; title is declared with nothing to compute
export const ATTR_TOML: TypeFileLine[] = [
  { n: 6, focus: true, tokens: [['ctime', 'key'], [' ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['{ compute = "created" }', 'string']] },
  { n: 10, focus: true, tokens: [['id', 'key'], ['    ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['{ compute = "id" }', 'string']] },
  { n: 15, focus: true, tokens: [['mtime', 'key'], [' ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['{ compute = "modified" }', 'string']] },
  { n: 28, focus: false, tokens: [['title', 'key'], [' ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['{}', 'string']] },
  { n: 31, focus: true, tokens: [['vtime', 'key'], [' ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['{ compute = "viewed" }', 'string']] },
];

export const ENTRY_TYPE_FILES: TypeFile[] = [
  {
    name: 't.doc.toml',
    lines: [
      { n: 3, focus: false, tokens: [['[doc]', 'heading']] },
      { n: 6, focus: true, tokens: [['attrs', 'key'], ['  ', 'plain'], ['=', 'operator'], [' ', 'plain'], ["['title', 'id', 'ctime', 'mtime', 'vtime']", 'string']] },
      { n: 15, focus: false, tokens: [['[entry]', 'heading']] },
      { n: 19, focus: false, tokens: [['path', 'key'], ['   ', 'plain'], ['=', 'operator'], [' ', 'plain'], ['"/tree/entries/"', 'string']] },
    ],
  },
  { name: 't.attr.toml', lines: ATTR_TOML },
];
