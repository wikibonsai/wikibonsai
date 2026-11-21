// ansi sgr parsing for captured cli output: text runs with their color and weight.
// supported: 0 reset, 1 bold, 2 dim, 22 normal weight, 30-37 / 90-97 basic fg,
// 38;2;r;g;b truecolor fg (malformed values throw), 39 default fg. other sgr codes are skipped.

export interface AnsiStyle {
  color: string | null;
  bold: boolean;
  dim: boolean;
}

export interface AnsiSpan extends AnsiStyle {
  text: string;
}

// basic foreground palette (index 0-7 normal, 8-15 bright)
const BASIC: string[] = [
  '#3b3b3b', '#e05555', '#3dbd3d', '#e0b84a', '#6c9bd8', '#c678dd', '#4fc1c1', '#d6e2dc',
  '#7f7f7f', '#ff6e6e', '#6fe06f', '#f5d76e', '#8fb8f0', '#e09ef0', '#7ee0e0', '#ffffff',
];

// matches ESC [ params m
const SGR: RegExp = /\x1b\[([0-9;]*)m/g;

function applyCodes(style: AnsiStyle, params: string): AnsiStyle {
  const codes: number[] = (params === '') ? [0] : params.split(';').map((p: string) => Number(p));
  const next: AnsiStyle = { ...style };
  for (let i: number = 0; i < codes.length; i++) {
    const code: number = codes[i];
    if (code === 0) {
      next.color = null;
      next.bold = false;
      next.dim = false;
    } else if (code === 1) {
      next.bold = true;
    } else if (code === 2) {
      next.dim = true;
    } else if (code === 22) {
      next.bold = false;
      next.dim = false;
    } else if (code >= 30 && code <= 37) {
      next.color = BASIC[code - 30];
    } else if (code >= 90 && code <= 97) {
      next.color = BASIC[code - 90 + 8];
    } else if (code === 39) {
      next.color = null;
    } else if (code === 38 && codes[i + 1] === 2) {
      const [r, g, b]: number[] = codes.slice(i + 2, i + 5);
      if (![r, g, b].every((c: number) => Number.isInteger(c) && c >= 0 && c <= 255)) {
        throw new Error(`ansi: malformed truecolor sequence '${params}'`);
      }
      next.color = `rgb(${r}, ${g}, ${b})`;
      i += 4;
    }
  }
  return next;
}

/** split ansi-colored text into styled spans; escape sequences are dropped. */
export function parseAnsi(input: string): AnsiSpan[] {
  const spans: AnsiSpan[] = [];
  let style: AnsiStyle = { color: null, bold: false, dim: false };
  let last: number = 0;
  const push = (text: string): void => {
    if (text.length > 0) spans.push({ text, ...style });
  };
  for (const match of input.matchAll(SGR)) {
    if (match.index === undefined) throw new Error('ansi: sgr match without an index');
    const at: number = match.index;
    push(input.slice(last, at));
    style = applyCodes(style, match[1]);
    last = at + match[0].length;
  }
  push(input.slice(last));
  return spans;
}

/** the text with every sgr sequence removed. */
export function stripAnsi(input: string): string {
  return input.replace(SGR, '');
}
