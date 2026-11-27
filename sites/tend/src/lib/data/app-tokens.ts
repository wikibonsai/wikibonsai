// token spans for the recreated editor, produced offline by the real scanners:
// @wikibonsai/caml scan() (keys, values) and @wikibonsai/wikirefs scan() (attr types,
// filenames, brackets); list marks follow markdown. a span is [start, end, type] within
// its line. regenerate from the starter when its notes change.

export type TokenType = 'plain' | 'mark' | 'key' | 'val' | 'ref' | 'label' | 'listmark' | 'list';

export interface SourceLine {
  text: string;
  kind: 'blank' | 'caml' | 'list' | 'plain';
  depth: number;
  tokens: [number, number, TokenType][];
}

// tree/entries/active-reading.md
export const NOTE_SOURCE: SourceLine[] = [
  { text: ': id    :: U76a8tzPOFqQspKmazUSk', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 4, 'key'], [4, 11, 'mark'], [11, 32, 'val']] },
  { text: ': ctime :: 2023-02-16 10:51:37 -05:00', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 7, 'key'], [7, 11, 'mark'], [11, 37, 'val']] },
  { text: ': mtime :: 2026-11-09 12:46:11 -05:00', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 7, 'key'], [7, 11, 'mark'], [11, 37, 'val']] },
  { text: ': vtime :: 2026-11-09 19:09:45 -05:00', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 7, 'key'], [7, 11, 'mark'], [11, 37, 'val']] },
  { text: ': title :: Active Reading', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 7, 'key'], [7, 11, 'mark'], [11, 25, 'val']] },
  { text: ': alias :: Demanding Reading', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 7, 'key'], [7, 11, 'mark'], [11, 28, 'val']] },
  { text: ': tldr  :: "An effortful activity of cooperation between reader/writer; to continually ask questions as you read and search for their corresponding answers."', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 6, 'key'], [6, 11, 'mark'], [11, 157, 'val']] },
  { text: '', kind: 'blank', depth: 0, tokens: [] },
  { text: ': require :: [[concentration]]', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 9, 'key'], [9, 15, 'mark'], [15, 28, 'ref'], [28, 30, 'mark']] },
  { text: '', kind: 'blank', depth: 0, tokens: [] },
  { text: '', kind: 'blank', depth: 0, tokens: [] },
  { text: '- 4 questions:', kind: 'list', depth: 0, tokens: [[0, 1, 'listmark'], [1, 2, 'plain'], [2, 14, 'list']] },
  { text: '  - What is the book about as a whole?', kind: 'list', depth: 1, tokens: [[0, 2, 'plain'], [2, 3, 'listmark'], [3, 4, 'plain'], [4, 38, 'list']] },
  { text: '    - [[outline]]', kind: 'list', depth: 2, tokens: [[0, 4, 'plain'], [4, 5, 'listmark'], [5, 6, 'plain'], [6, 8, 'mark'], [8, 15, 'ref'], [15, 17, 'mark']] },
  { text: '    - [[inspect-pass]]', kind: 'list', depth: 2, tokens: [[0, 4, 'plain'], [4, 5, 'listmark'], [5, 6, 'plain'], [6, 8, 'mark'], [8, 20, 'ref'], [20, 22, 'mark']] },
  { text: '  - What is being said in detail, and how? ', kind: 'list', depth: 1, tokens: [[0, 2, 'plain'], [2, 3, 'listmark'], [3, 4, 'plain'], [4, 43, 'list']] },
  { text: '    - [[interpret]]', kind: 'list', depth: 2, tokens: [[0, 4, 'plain'], [4, 5, 'listmark'], [5, 6, 'plain'], [6, 8, 'mark'], [8, 17, 'ref'], [17, 19, 'mark']] },
  { text: '    - [[est-neutral-terms--bring-authors]]', kind: 'list', depth: 2, tokens: [[0, 4, 'plain'], [4, 5, 'listmark'], [5, 6, 'plain'], [6, 8, 'mark'], [8, 40, 'ref'], [40, 42, 'mark']] },
  { text: '    - [[clarify-qs--est-neutral-propositions]]', kind: 'list', depth: 2, tokens: [[0, 4, 'plain'], [4, 5, 'listmark'], [5, 6, 'plain'], [6, 8, 'mark'], [8, 44, 'ref'], [44, 46, 'mark']] },
  { text: '  - Is the book true, in whole or part? ', kind: 'list', depth: 1, tokens: [[0, 2, 'plain'], [2, 3, 'listmark'], [3, 4, 'plain'], [4, 40, 'list']] },
  { text: '    - [[criticize]]', kind: 'list', depth: 2, tokens: [[0, 4, 'plain'], [4, 5, 'listmark'], [5, 6, 'plain'], [6, 8, 'mark'], [8, 17, 'ref'], [17, 19, 'mark']] },
  { text: '    - [[identify-controversial-issues]]', kind: 'list', depth: 2, tokens: [[0, 4, 'plain'], [4, 5, 'listmark'], [5, 6, 'plain'], [6, 8, 'mark'], [8, 37, 'ref'], [37, 39, 'mark']] },
  { text: '  - What of it? ', kind: 'list', depth: 1, tokens: [[0, 2, 'plain'], [2, 3, 'listmark'], [3, 4, 'plain'], [4, 16, 'list']] },
  { text: '    - [[analyze-discussion]]', kind: 'list', depth: 2, tokens: [[0, 4, 'plain'], [4, 5, 'listmark'], [5, 6, 'plain'], [6, 8, 'mark'], [8, 26, 'ref'], [26, 28, 'mark']] },
  { text: '', kind: 'blank', depth: 0, tokens: [] },
  { text: '- Once it\'s a [[habit]], you are now a [[demanding-reader]].', kind: 'list', depth: 0, tokens: [[0, 1, 'listmark'], [1, 2, 'plain'], [2, 14, 'list'], [14, 16, 'mark'], [16, 21, 'ref'], [21, 23, 'mark'], [23, 39, 'list'], [39, 41, 'mark'], [41, 57, 'ref'], [57, 59, 'mark'], [59, 60, 'list']] },
  { text: '', kind: 'blank', depth: 0, tokens: [] },
  { text: '- Characteristics:', kind: 'list', depth: 0, tokens: [[0, 1, 'listmark'], [1, 2, 'plain'], [2, 18, 'list']] },
  { text: '  - Effortful.', kind: 'list', depth: 1, tokens: [[0, 2, 'plain'], [2, 3, 'listmark'], [3, 4, 'plain'], [4, 14, 'list']] },
  { text: '  - Author / reader cooperate.', kind: 'list', depth: 1, tokens: [[0, 2, 'plain'], [2, 3, 'listmark'], [3, 4, 'plain'], [4, 30, 'list']] },
];

// tree/index/i.read.md
export const INDEX_NOTE_SOURCE: SourceLine[] = [
  { text: ': id    :: DzrLdsx0ifAjcxEXI2Mlf', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 4, 'key'], [4, 11, 'mark'], [11, 32, 'val']] },
  { text: ': ctime :: 2023-02-15 23:01:28 -05:00', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 7, 'key'], [7, 11, 'mark'], [11, 37, 'val']] },
  { text: ': mtime :: 2026-11-20 17:23:08 -05:00', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 7, 'key'], [7, 11, 'mark'], [11, 37, 'val']] },
  { text: ': vtime :: 2026-11-20 17:05:42 -05:00', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 7, 'key'], [7, 11, 'mark'], [11, 37, 'val']] },
  { text: ': title :: Reading Index', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 7, 'key'], [7, 11, 'mark'], [11, 24, 'val']] },
  { text: ': tldr  :: ""', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 6, 'key'], [6, 11, 'mark'], [11, 13, 'val']] },
  { text: '', kind: 'blank', depth: 0, tokens: [] },
  { text: '', kind: 'blank', depth: 0, tokens: [] },
  { text: '- [[read]]', kind: 'list', depth: 0, tokens: [[0, 1, 'listmark'], [1, 2, 'plain'], [2, 4, 'mark'], [4, 8, 'ref'], [8, 10, 'mark']] },
  { text: '  - [[demanding-reader]]', kind: 'list', depth: 1, tokens: [[0, 2, 'plain'], [2, 3, 'listmark'], [3, 4, 'plain'], [4, 6, 'mark'], [6, 22, 'ref'], [22, 24, 'mark']] },
  { text: '    - [[the-art-of-reading]]', kind: 'list', depth: 2, tokens: [[0, 4, 'plain'], [4, 5, 'listmark'], [5, 6, 'plain'], [6, 8, 'mark'], [8, 26, 'ref'], [26, 28, 'mark']] },
  { text: '    - [[reading-comprehension]]', kind: 'list', depth: 2, tokens: [[0, 4, 'plain'], [4, 5, 'listmark'], [5, 6, 'plain'], [6, 8, 'mark'], [8, 29, 'ref'], [29, 31, 'mark']] },
  { text: '  - [[active-reading]]', kind: 'list', depth: 1, tokens: [[0, 2, 'plain'], [2, 3, 'listmark'], [3, 4, 'plain'], [4, 6, 'mark'], [6, 20, 'ref'], [20, 22, 'mark']] },
  { text: '  - [[reading-goals]]', kind: 'list', depth: 1, tokens: [[0, 2, 'plain'], [2, 3, 'listmark'], [3, 4, 'plain'], [4, 6, 'mark'], [6, 19, 'ref'], [19, 21, 'mark']] },
  { text: '- [[i.4-levels-of-reading]]', kind: 'list', depth: 0, tokens: [[0, 1, 'listmark'], [1, 2, 'plain'], [2, 4, 'mark'], [4, 25, 'ref'], [25, 27, 'mark']] },
];

// daily-note/2026-08-11.md (the starter at HEAD)
export const DAILY_NOTE_SOURCE: SourceLine[] = [
  { text: ': id    :: PnrWvfX7uznDmAXZVuyOE', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 4, 'key'], [4, 11, 'mark'], [11, 32, 'val']] },
  { text: ': ctime :: 2026-08-11 12:23:11 -04:00', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 7, 'key'], [7, 11, 'mark'], [11, 37, 'val']] },
  { text: ': mtime :: 2026-08-11 12:25:21 -04:00', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 7, 'key'], [7, 11, 'mark'], [11, 37, 'val']] },
  { text: ': vtime :: 2026-08-11 12:25:19 -04:00', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 7, 'key'], [7, 11, 'mark'], [11, 37, 'val']] },
  { text: '', kind: 'blank', depth: 0, tokens: [] },
];

// a daily note tagged with a branch of the tree (the tag tree demo; hand written, not in the starter)
export const TAGGED_NOTE_SOURCE: SourceLine[] = [
  { text: ': tag :: [[active-reading]]', kind: 'caml', depth: 0, tokens: [[0, 2, 'mark'], [2, 5, 'key'], [5, 11, 'mark'], [11, 25, 'ref'], [25, 27, 'mark']] },
  { text: '', kind: 'blank', depth: 0, tokens: [] },
  { text: '- Read chapter 2 of [[how-to-read-a-book]] with the 4 questions in hand.', kind: 'list', depth: 0, tokens: [[0, 1, 'listmark'], [1, 2, 'plain'], [2, 20, 'list'], [20, 22, 'mark'], [22, 40, 'ref'], [40, 42, 'mark'], [42, 72, 'list']] },
];
