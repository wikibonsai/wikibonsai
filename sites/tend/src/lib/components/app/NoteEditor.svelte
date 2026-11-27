<script lang='ts'>
  // the editor pane in its three modes, rendering one note's real source:
  //   edit: CodeMirror with the wikibonsai highlight style (codemirror/cm-theme.ts)
  //   live: caml runs fold to a centred `::`, wikiref brackets conceal to the title,
  //         list marks become bullets; the cursor line stays raw (live/constructs/)
  //   preview: markdown-it render, the attrbox floated right (preview/MarkdownPreview.svelte)
  import type { AppIconName } from '$lib/data/app-icons';
  import type { SourceLine, TokenType } from '$lib/data/app-tokens';
  import { APP_ICONS } from '$lib/data/app-icons';
  import { ANCESTORS, FOLDABLE, ZOMBIES, titleOf } from '$lib/data/app-sample';
  import { NOTE_SOURCE } from '$lib/data/app-tokens';

  type EditorMode = 'edit' | 'live' | 'preview';

  interface Mode {
    id: EditorMode;
    icon: AppIconName;
  }

  const MODES: Mode[] = [
    { id: 'edit', icon: 'edit' },
    { id: 'live', icon: 'live' },
    { id: 'preview', icon: 'preview' },
  ];

  export let mode: EditorMode = 'live';
  // the note's lines with their parser token spans (lib/data/app-tokens.ts)
  export let lines: SourceLine[] = NOTE_SOURCE;
  export let title: string = 'Active Reading';
  export let ancestors: string[] = ANCESTORS;
  export let foldable: number[] = FOLDABLE;
  export let cursorLine: number = lines.length;
  // the editor toolbar (nav + mode toggle) and ancestor bar
  export let chrome: boolean = true;
  // zen: no toolbar or ancestor bar, the mode toggle floats top right
  export let zen: boolean = false;
  // the mode toggle switches modes when true
  export let interactive: boolean = true;
  // zen: the exit control (routes/zen window-app-icon); null shows it disabled
  export let exitZen: (() => void) | null = null;
  // the preview attrbox folded to its toggle (preview/MarkdownPreview.svelte attrsCollapsed)
  export let attrsCollapsed: boolean = false;

  function isZombie(name: string): boolean {
    return ZOMBIES.includes(name);
  }

  // a rendered run of a line: its text and highlight class
  interface Piece {
    text: string;
    cls: string;
  }

  // edit-mode classes per token (the cm-theme.ts highlight style)
  const EDIT_CLASS: Record<TokenType, string> = {
    plain: '',
    mark: 'pi',
    key: 'key',
    val: 'val',
    ref: 'label',
    label: 'label',
    listmark: 'pi',
    list: 'list',
  };

  function refLabel(name: string): string {
    return isZombie(name) ? name : titleOf(name);
  }

  function tokensOf(line: SourceLine): [string, TokenType][] {
    return line.tokens.map(([start, end, type]: [number, number, TokenType]): [string, TokenType] => [line.text.slice(start, end), type]);
  }

  // edit (and the live cursor line): every token as written
  function rawPieces(line: SourceLine): Piece[] {
    return tokensOf(line).map(([text, type]: [string, TokenType]): Piece => ({
      text,
      cls: (type === 'ref' && isZombie(text)) ? 'zombie' : EDIT_CLASS[type],
    }));
  }

  // live: wikiref brackets conceal to the target's title, the list mark (and the
  // space after it) becomes the bullet widget
  function livePieces(line: SourceLine): Piece[] {
    const out: Piece[] = [];
    let afterMark: boolean = false;
    for (const [text, type] of tokensOf(line)) {
      if (type === 'mark') continue;
      if (type === 'listmark') {
        out.push({ text: '•', cls: 'bullet' });
        afterMark = true;
        continue;
      }
      if (afterMark && type === 'plain') {
        afterMark = false;
        const rest: string = text.slice(1);
        if (rest) out.push({ text: rest, cls: '' });
        continue;
      }
      afterMark = false;
      if (type === 'ref') out.push({ text: refLabel(text), cls: isZombie(text) ? 'zombie' : 'wikilink' });
      else out.push({ text, cls: EDIT_CLASS[type] });
    }
    return out;
  }

  // preview: the rendered text after the list mark, with refs as wiki links
  function previewPieces(line: SourceLine): Piece[] {
    const pieces: [string, TokenType][] = tokensOf(line);
    const markAt: number = pieces.findIndex(([, type]: [string, TokenType]) => type === 'listmark');
    return pieces.slice(markAt + 2)
      .filter(([, type]: [string, TokenType]) => type !== 'mark')
      .map(([text, type]: [string, TokenType]): Piece => (type === 'ref')
        ? { text: refLabel(text), cls: isZombie(text) ? 'wiki invalid' : 'wiki' }
        : { text, cls: '' });
  }

  interface Attr {
    key: string;
    value: Piece[];
  }

  function attrOf(line: SourceLine): Attr {
    const pieces: [string, TokenType][] = tokensOf(line);
    const key: [string, TokenType] | undefined = pieces.find(([, type]: [string, TokenType]) => type === 'key');
    if (!key) throw new Error(`NoteEditor: caml line without a key token: '${line.text}'`);
    return {
      key: key[0],
      value: pieces
        .filter(([, type]: [string, TokenType]) => type === 'val' || type === 'ref')
        .map(([text, type]: [string, TokenType]): Piece => (type === 'ref')
          ? { text: refLabel(text), cls: isZombie(text) ? 'wiki invalid' : 'wiki' }
          : { text: unquote(text), cls: '' }),
    };
  }

  // one rendered row per source line, except each folded caml run (live mode)
  interface Row {
    n: number;
    line: SourceLine;
    fold: boolean;
  }

  let rows: Row[];
  $: rows = lines.reduce((out: Row[], line: SourceLine, i: number): Row[] => {
    const prev: SourceLine | undefined = lines[i - 1];
    if (mode === 'live' && line.kind === 'caml' && i + 1 !== cursorLine) {
      if (prev === undefined || prev.kind !== 'caml') out.push({ n: i + 1, line, fold: true });
      return out;
    }
    out.push({ n: i + 1, line, fold: false });
    return out;
  }, []);

  // the attrbox lists every caml attr in the note, in order
  let attrs: Attr[];
  $: attrs = lines.filter((line: SourceLine) => line.kind === 'caml').map(attrOf);
  let items: SourceLine[];
  $: items = lines.filter((line: SourceLine) => line.kind === 'list');

  function unquote(text: string): string {
    return text.replace(/^"(.*)"$/, '$1');
  }
</script>

<div class="editor" class:zen>
  {#if chrome && !zen}
    <div class="editor-toolbar">
      <span class="nav-btn demo-off" aria-disabled="true" title="Back (not in this demo)">{@html APP_ICONS.back}</span>
      <span class="nav-btn demo-off" aria-disabled="true" title="Forward (not in this demo)">{@html APP_ICONS.forward}</span>
      <span class="toolbar-gap"></span>
      <div class="mode-toggle" role="group" aria-label="editor mode">
        {#each MODES as m (m.id)}
          {#if interactive}
            <button class="toolbar-btn" class:mode-active={mode === m.id} title={m.id} aria-label={m.id} aria-pressed={mode === m.id} on:click={() => (mode = m.id)}>{@html APP_ICONS[m.icon]}</button>
          {:else}
            <span class="toolbar-btn" class:mode-active={mode === m.id} class:demo-off={mode !== m.id} aria-disabled="true" title={m.id}>{@html APP_ICONS[m.icon]}</span>
          {/if}
        {/each}
      </div>
    </div>
    <div class="editor-ancestor-bar">
      {#each ancestors as name (name)}<span class="bar-link">{titleOf(name)}</span><span class="breadcrumb-sep">&gt;</span>{/each}<span class="breadcrumb-current note-focus">{title}</span>
    </div>
  {/if}
  {#if zen}
    {#if exitZen}
      <button class="window-app-icon" title="Exit zen mode" aria-label="Exit zen mode" on:click={exitZen}>{@html APP_ICONS.windowApp}</button>
    {:else}
      <span class="window-app-icon demo-off" aria-disabled="true" title="Exit zen mode (not in this demo)">{@html APP_ICONS.windowApp}</span>
    {/if}
    <div class="zen-toolbar mode-toggle">
      {#each MODES as m (m.id)}
        <span class="toolbar-btn" class:mode-active={mode === m.id} class:demo-off={mode !== m.id} aria-disabled="true" title={m.id}>{@html APP_ICONS[m.icon]}</span>
      {/each}
    </div>
  {/if}

  {#if mode === 'preview'}
    <div class="preview-content">
      {#if attrs.length > 0}
        <aside class="attrbox" class:collapsed={attrsCollapsed}>
          <button class="attrbox-toggle" title="Toggle attributes" aria-label="Toggle attributes" on:click={() => (attrsCollapsed = !attrsCollapsed)}></button>
          <dl>
            {#each attrs as attr, i (i)}
              <div class="attr-item">
                <dt>{attr.key}</dt>
                <dd>{#each attr.value as piece}<span class={piece.cls}>{piece.text}</span>{/each}</dd>
              </div>
            {/each}
          </dl>
        </aside>
      {/if}
      {#each items as line, i (i)}
        <p class="li" style="--depth: {line.depth}">{#each previewPieces(line) as piece}<span class={piece.cls}>{piece.text}</span>{/each}</p>
      {/each}
    </div>
  {:else}
    <div class="cm-scroller" class:live={mode === 'live'}>
      <div class="cm-content">
        {#each rows as row (row.n)}
          {@const raw = mode === 'edit' || row.n === cursorLine}
          <div class="cm-row" class:fold-row={row.fold}>
            <span class="cm-gutter" class:active={row.n === cursorLine} aria-hidden="true"><span class="ln">{row.n}</span><span class="fold">{foldable.includes(row.n) ? '⌄' : ''}</span></span>
            {#if row.fold}
              <div class="cm-line fold-line"><div class="cm-live-caml-fold">::</div></div>
            {:else if row.line.kind === 'blank'}
              <div class="cm-line">&#8203;</div>
            {:else}
              <div class="cm-line">{#each raw ? rawPieces(row.line) : livePieces(row.line) as piece}<span class={piece.cls}>{piece.text}</span>{/each}{#if row.n === cursorLine}<span class="cm-cursor"></span>{/if}</div>
            {/if}
          </div>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  .editor {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    background: var(--wb-editor-content-bg);
  }

  .editor-toolbar {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    min-height: 24px;
    padding: 2px 8px;
    border-bottom: 1px solid color-mix(in srgb, var(--wb-accent-color-light) 35%, transparent);
    background-color: var(--wb-editor-banner-bg);
  }

  .nav-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    color: var(--wb-accent-text-color);
    font-size: 14px;
  }

  .toolbar-gap {
    flex: 1;
  }

  .mode-toggle {
    display: flex;
    align-items: center;
    gap: 1px;
  }

  .toolbar-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    padding: 0;
    border: none;
    border-radius: 3px;
    background: none;
    color: var(--wb-accent-text-color);
    font-size: 14px;
    cursor: pointer;
  }

  span.toolbar-btn {
    cursor: default;
  }

  .toolbar-btn.mode-active,
  button.toolbar-btn:hover {
    background-color: var(--wb-accent-color-light);
    color: var(--wb-text-color);
  }

  /* routes/zen: a 16px window icon pinned top left, 0.5rem padding */
  .window-app-icon {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 2;
    display: flex;
    width: 16px;
    height: 16px;
    padding: 0.5rem;
    box-sizing: content-box;
    border: none;
    background: none;
    color: var(--wb-text-color);
    font-size: 16px;
    transition: transform 0.3s ease;
  }

  button.window-app-icon {
    cursor: pointer;
  }

  button.window-app-icon:hover {
    transform: scale(1.15);
  }

  .zen-toolbar {
    position: absolute;
    top: 0;
    right: 0;
    z-index: 1;
    padding: 6px 8px;
  }

  .editor-ancestor-bar {
    flex-shrink: 0;
    padding: 2px 8px;
    overflow: hidden;
    border-bottom: 1px solid color-mix(in srgb, var(--wb-accent-color-light) 35%, transparent);
    background-color: var(--wb-editor-banner-bg);
    font-size: 0.8em;
    line-height: 1.5;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .bar-link {
    color: var(--wb-view-link);
  }

  .breadcrumb-sep {
    margin: 0 3px;
    color: var(--wb-accent-text-color);
    opacity: 0.5;
  }

  .breadcrumb-current {
    color: var(--wb-text-color);
    font-weight: 600;
  }

  /* codemirror */

  .cm-scroller {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    mask-image: var(--clip-fade);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.75em;
    line-height: 1.3;
  }

  .zen .cm-scroller {
    justify-content: center;
  }

  .cm-row {
    display: flex;
    align-items: flex-start;
  }

  .cm-gutter {
    display: flex;
    flex-shrink: 0;
    padding-right: 4px;
    background-color: var(--wb-editor-content-bg);
    color: var(--wb-accent-text-color);
    white-space: nowrap;
  }

  .fold-row .cm-gutter {
    padding-top: 3px;
    line-height: 1;
  }

  .zen .cm-gutter {
    display: none;
  }

  .cm-gutter.active {
    color: var(--wb-text-color);
  }

  .ln {
    min-width: 2.4ch;
    padding: 0 3px 0 5px;
    text-align: right;
  }

  .fold {
    width: 1.2ch;
    text-align: center;
  }

  .cm-content {
    flex: 1;
    min-width: 0;
    padding: 1rem 0;
    color: var(--wb-text-color);
  }

  .zen .cm-content {
    max-width: 44em;
    padding-top: 2.5rem;
  }

  .cm-line {
    flex: 1;
    min-width: 0;
    padding: 0 8px;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .fold-line {
    padding-top: 0;
    padding-bottom: 0;
  }

  .cm-live-caml-fold {
    padding: 3px 0;
    border-radius: 6px;
    background-color: var(--wb-accent-color-light);
    color: var(--wb-accent-text-color);
    line-height: 1;
    text-align: center;
    opacity: 0.75;
  }

  /* highlight style: list content in the text color, marks accent text, keys caml-key,
     caml values caml-val (only caml value tokens carry .val), targets wiki green */
  .list {
    color: var(--wb-text-color);
  }

  .pi {
    color: var(--wb-accent-text-color);
  }

  .key {
    color: var(--wb-syntax-caml-key);
  }

  .val {
    color: var(--wb-syntax-caml-val);
  }

  .label,
  .wikilink {
    color: var(--wb-syntax-wiki);
  }

  .zombie {
    color: var(--wb-syntax-invalid);
  }

  .bullet {
    display: inline-block;
    width: 0.9em;
    margin-right: 0.3em;
    color: var(--wb-accent-text-color);
    font-weight: 700;
    text-align: right;
  }

  .cm-cursor {
    display: inline-block;
    width: 0;
    height: 1.2em;
    margin-left: -1px;
    border-left: 1.2px solid var(--wb-hover-color);
    vertical-align: text-bottom;
    animation: blink 1.2s steps(1) infinite;
  }

  @keyframes blink {
    50% { opacity: 0; }
  }

  /* preview */

  .preview-content {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    mask-image: var(--clip-fade);
    padding: 1.4rem 2rem;
    color: var(--wb-text-color);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 0.85em;
    line-height: 1.7;
    container-type: inline-size;
  }

  /* zen: the preview at reading width, centered, clear of the window icon */
  .zen .preview-content {
    width: 100%;
    max-width: 44em;
    margin: 0 auto;
    padding-top: 2.5rem;
  }

  .attrbox {
    --attrbox-key-width: 100px;
    float: right;
    clear: right;
    max-width: 40%;
    margin: 0.5em;
    padding: 0.75em 1em;
    border: 1px double var(--wb-syntax-bracket);
    border-radius: 25px;
    color: var(--wb-accent-text-color);
  }

  @container (max-width: 500px) {
    .attrbox {
      float: none;
      max-width: 100%;
      margin: 0.5em 0;
    }
  }

  dl {
    margin: 0;
    padding-right: 1.6em;
    text-align: left;
  }

  /* contract/attrbox.css: the fold toggle and the folded box */
  .attrbox {
    position: relative;
  }

  .attrbox-toggle {
    position: absolute;
    top: 0.6em;
    right: 1em;
    padding: 0 2px;
    border: none;
    background: none;
    color: var(--wb-syntax-bracket);
    font-size: 15px;
    line-height: 1;
    cursor: pointer;
  }

  .attrbox-toggle::before {
    content: '▾';
  }

  .attrbox.collapsed {
    min-height: 1.9em;
  }

  .attrbox.collapsed .attrbox-toggle {
    top: 50%;
    transform: translateY(-50%);
  }

  .attrbox.collapsed .attrbox-toggle::before {
    content: '◂';
  }

  .attrbox.collapsed dl {
    display: none;
  }

  .attr-item {
    display: grid;
    grid-template-columns: var(--attrbox-key-width) 1fr;
    margin-bottom: 0.3em;
  }

  dt {
    align-self: start;
    font-weight: bold;
    text-align: right;
  }

  dt::after {
    content: ':';
  }

  dd {
    min-width: 0;
    margin: 0;
    padding-left: 0.5em;
    overflow-wrap: break-word;
    word-break: break-word;
  }

  .li {
    position: relative;
    margin: 0.2em 0;
    padding-left: calc(1.5em + var(--depth) * 1.5em);
  }

  .li::before {
    content: '•';
    position: absolute;
    left: calc(0.6em + var(--depth) * 1.5em);
  }

  .wiki {
    color: var(--wb-syntax-wiki);
    text-decoration: underline;
  }

  .wiki.invalid {
    color: var(--wb-syntax-invalid);
    text-decoration: none;
    opacity: 0.7;
  }

  @media (prefers-reduced-motion: reduce) {
    .cm-cursor {
      animation: none;
    }
  }
</style>
