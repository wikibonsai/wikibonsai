<script context="module" lang="ts">
  export type DemoKind = 'context' | 'semtree' | 'doctypes' | 'rename' | 'modes' | 'zen' | 'graph' | 'capture';
</script>

<script lang='ts'>
  // a focused, css-drawn slice of the app for one landing feature, built from the
  // same pane pieces as AppWindow (./app/) over the same vault and note.
  import type { RefLine } from '$lib/data/app-sample';
  import { NOTE_NAME, REFS_TO_NOTE, SEM_TREE, WIZARD_HITS, WIZARD_QUERY } from '$lib/data/app-sample';
  import type { DoctypeChoice, TomlLine } from '$lib/data/app-doctypes';
  import { ATTR_TOML, CREATE_NAME, DOCTYPE_CHOICES, DOCTYPE_TOML, TOML_CLASS, createTarget } from '$lib/data/app-doctypes';
  import { INDEX_NOTE_SOURCE, TAGGED_NOTE_SOURCE } from '$lib/data/app-tokens';
  import type { SourceLine } from '$lib/data/app-tokens';
  import AppFrame from './app/AppFrame.svelte';
  import Chevron from './app/Chevron.svelte';
  import ContextPhase from './app/ContextPhase.svelte';
  import ContextRefs from './app/ContextRefs.svelte';
  import ContextRow from './app/ContextRow.svelte';
  import GraphView from './app/GraphView.svelte';
  import NodeDot from './app/NodeDot.svelte';
  import NoteEditor from './app/NoteEditor.svelte';
  import SemTree from './app/SemTree.svelte';
  import WizardPanel from './app/WizardPanel.svelte';
  import AppWindow from './AppWindow.svelte';

  export let kind: DemoKind;
  export let label: string;

  // the tag tree demo fits three panes side by side: its notes drop their timestamps
  const RGX_TIME_ATTR: RegExp = /^: [cmv]time /;
  const untimed = (lines: SourceLine[]): SourceLine[] => lines.filter((line: SourceLine): boolean => !RGX_TIME_ATTR.test(line.text));

  // the zen demo: zen editor first, the default layout one click away
  let zenOn: boolean = true;

  const RENAMED: string = 'deep-reading';
  let renamed: boolean = true;

  // the rename state is an argument so the template re-renders when it flips
  function refText(ref: RefLine, isRenamed: boolean): string {
    const name: string = isRenamed ? RENAMED : NOTE_NAME;
    const header: string = ref.header ? `#${ref.header}` : '';
    const label: string = ref.label ? `|${ref.label}` : '';
    return `${ref.embed ? '!' : ''}[[${name}${header}${label}]]`;
  }
</script>

{#if kind === 'context'}
  <AppFrame {label} height="22rem" stack={true}>
    <div class="cols two">
      <div class="col side"><ContextRefs lens="back"></ContextRefs></div>
      <div class="col side"><ContextPhase></ContextPhase></div>
    </div>
  </AppFrame>
{:else if kind === 'semtree'}
  <AppFrame {label} height="22rem" stack={true}>
    <!-- the tree, the index whose bullets grow it, and a note tagged with one of its branches -->
    <div class="cols tag-split">
      <div class="col side"><SemTree rows={SEM_TREE.slice(2, 9)}></SemTree></div>
      <div class="col main">
        <NoteEditor mode="edit" lines={untimed(INDEX_NOTE_SOURCE)} title="reading index" ancestors={['i.root']} foldable={[6, 7]} cursorLine={10} interactive={false}></NoteEditor>
      </div>
      <div class="col main">
        <NoteEditor mode="edit" lines={TAGGED_NOTE_SOURCE} title="2026-08-11" ancestors={[]} foldable={[]} cursorLine={1} interactive={false}></NoteEditor>
      </div>
    </div>
  </AppFrame>
{:else if kind === 'doctypes'}
  <AppFrame {label} height="24rem" stack={true}>
    <div class="cols split-even">
      <div class="col main">
        <div class="file-tab"><span class="tab-name">t.doc.toml</span></div>
        <div class="toml">
          {#each DOCTYPE_TOML as line (line.n)}
            <div class="toml-row"><span class="toml-ln">{line.n}</span><span class="toml-line">{#each line.tokens as [text, type]}<span class={TOML_CLASS[type]}>{text}</span>{/each}&#8203;</span></div>
          {/each}
        </div>
      </div>
      <div class="col side">
        <div class="create-picker">
          <p class="wizard-create-title">Create “{CREATE_NAME}” as…</p>
          {#each DOCTYPE_CHOICES as choice, i (choice.name)}
            <div class="wizard-item" class:highlighted={choice.name === 'book'}>
              <span class="wizard-item-dot"><span class="dt-dot" style="--dot: {choice.color ?? 'var(--wb-syntax-wiki)'}"></span></span>
              {#if choice.icon}<span class="wizard-item-icon">{choice.icon}</span>{/if}
              <span class="wizard-item-filename">{choice.name}</span>
              <span class="wizard-item-preview">{createTarget(choice, CREATE_NAME)}</span>
            </div>
          {/each}
        </div>
        <div class="file-tab"><span class="tab-name">t.attr.toml</span></div>
        <div class="toml attr-toml">
          {#each ATTR_TOML as line (line.n)}
            <div class="toml-row"><span class="toml-ln">{line.n}</span><span class="toml-line">{#each line.tokens as [text, type]}<span class={TOML_CLASS[type]}>{text}</span>{/each}&#8203;</span></div>
          {/each}
        </div>
      </div>
    </div>
  </AppFrame>
{:else if kind === 'rename'}
  <div class="with-control">
  <AppFrame {label} height="28rem" stack={true}>
    <div class="cols tree-split">
      <div class="col side rename-tree">
        <div class="tree-cell"><span class="indent"></span><span class="demo-off" style="display: inline-flex" aria-disabled="true"><Chevron open={true}></Chevron></span><NodeDot doctype="entry"></NodeDot><span class="tree-name">read</span></div>
        <div class="tree-cell"><span class="indent deeper"></span><span class="demo-off" style="display: inline-flex" aria-disabled="true"><Chevron></Chevron></span><NodeDot doctype="entry"></NodeDot><span class="tree-name">Demanding Reader</span></div>
        <div class="tree-cell"><span class="indent deeper"></span><span class="leaf">–</span><NodeDot doctype="entry"></NodeDot>
          <span class="tree-rename-input">{renamed ? RENAMED : NOTE_NAME}</span><span class="tree-rename-suffix">.md</span>
        </div>
        <div class="tree-cell"><span class="indent deeper"></span><span class="leaf">–</span><NodeDot doctype="entry"></NodeDot><span class="tree-name">reading goals</span></div>
      </div>
      <div class="col main snippets">
        {#each REFS_TO_NOTE as group (group.name)}
          <ContextRow name={group.name} refs={group.lines.length} open={true}></ContextRow>
          <div class="ref-snippets">
            {#each group.lines as ref (ref.line)}
              <div class="ref-snippet">
                <div class="ctx-line"><span class="ctx-line-num">{ref.line}</span><span class="ctx-line-text">{ref.before}<mark class="ref-mark">{refText(ref, renamed)}</mark>{ref.after}</span></div>
              </div>
            {/each}
          </div>
        {/each}
      </div>
    </div>
  </AppFrame>
  <p class="demo-control">
    <button class="replay" on:click={() => (renamed = !renamed)}>↺ {renamed ? 'Reset demo' : 'Replay rename'}</button>
    <span>demo control</span>
  </p>
  </div>
{:else if kind === 'modes'}
  <AppFrame {label} height="22rem" stack={true}>
    <div class="cols three">
      <div class="col"><NoteEditor mode="edit" interactive={false}></NoteEditor></div>
      <div class="col"><NoteEditor mode="live" interactive={false}></NoteEditor></div>
      <div class="col"><NoteEditor mode="preview" interactive={false} attrsCollapsed={true}></NoteEditor></div>
    </div>
  </AppFrame>
{:else if kind === 'zen'}
  <!-- the big view and a thumbnail of the other; exit zen and the rail's Zen button swap them -->
  <div class="zen-pair" aria-label={label} role="group">
    {#if zenOn}
      <AppFrame {label} height="17rem">
        <NoteEditor mode="live" zen={true} interactive={false} exitZen={() => (zenOn = false)}></NoteEditor>
      </AppFrame>
      <div class="thumb" aria-hidden="true">
        <div class="thumb-inner"><AppWindow></AppWindow></div>
      </div>
    {:else}
      <AppWindow onZen={() => (zenOn = true)}></AppWindow>
      <div class="thumb" aria-hidden="true">
        <div class="thumb-inner"><AppFrame label="zen" height="34rem"><NoteEditor mode="live" zen={true} interactive={false}></NoteEditor></AppFrame></div>
      </div>
    {/if}
  </div>
{:else if kind === 'graph'}
  <AppFrame {label} height="22rem">
    <GraphView zoom={1} paneOpen={true}></GraphView>
  </AppFrame>
{:else}
  <AppFrame {label} height="22rem">
    <div class="capture">
      <NoteEditor mode="live" interactive={false}></NoteEditor>
      <WizardPanel query={WIZARD_QUERY} hits={WIZARD_HITS}></WizardPanel>
    </div>
  </AppFrame>
{/if}

<style>
  .cols {
    display: grid;
    flex: 1;
    min-width: 0;
  }

  .cols.two {
    grid-template-columns: 1fr 1fr;
  }

  .cols.three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .cols.tree-split {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  }

  .cols.tag-split {
    grid-template-columns: minmax(0, 2.3fr) minmax(0, 2.9fr) minmax(0, 2.8fr);
    font-size: 0.9em;
  }

  .col {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    border-left: 1px solid var(--wb-accent-color-light);
  }

  .col:first-child {
    border-left: none;
  }

  .col.side {
    background: var(--wb-background-color);
  }

  .col.main {
    background: var(--wb-editor-content-bg);
  }

  .three .col {
    font-size: 0.85em;
  }

  /* doctypes: t.doc.toml beside the wizard's create-as list */
  .cols.split-even {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .file-tab {
    padding: 5px 10px;
    border-bottom: 1px solid color-mix(in srgb, var(--wb-accent-color-light) 35%, transparent);
    background: var(--wb-editor-banner-bg);
    color: var(--wb-text-color);
    font-size: 0.78em;
  }

  .toml {
    padding: 0.6rem 0;
    overflow: hidden;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.72em;
    line-height: 1.3;
    mask-image: var(--clip-fade);
  }

  /* a few short rows: nothing to clip, so no fade */
  .toml.attr-toml {
    mask-image: none;
  }

  .toml-row {
    display: flex;
  }

  .toml-ln {
    flex: none;
    box-sizing: content-box;
    width: 2.4em;
    padding: 0 8px 0 5px;
    color: var(--wb-accent-text-color);
    text-align: right;
  }

  .toml-line {
    white-space: pre-wrap;
    color: var(--wb-text-color);
  }

  .create-picker {
    padding: 6px 4px;
    border-bottom: 1px solid var(--wb-accent-color-light);
  }

  .wizard-create-title {
    margin: 0;
    padding: 4px 12px 6px;
    color: var(--wb-accent-text-color);
    font-size: 0.75em;
  }

  .wizard-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border-radius: 6px;
    color: var(--wb-text-color);
    font-size: 0.85em;
  }

  .wizard-item.highlighted {
    background-color: var(--wb-hover-bg);
  }

  .wizard-item-dot {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  .wizard-item-icon {
    flex-shrink: 0;
    font-size: 0.9em;
  }

  .wizard-item-filename {
    flex-shrink: 0;
  }

  .wizard-item-preview {
    min-width: 0;
    margin-left: auto;
    overflow: hidden;
    color: var(--wb-accent-text-color);
    font-size: 0.85em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .dt-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--dot);
  }

  /* rename */

  .rename-tree {
    padding-top: 6px;
  }

  .tree-cell {
    display: flex;
    align-items: center;
    padding: 2px 4px 2px 10px;
  }

  .tree-cell :global(.node-dot) {
    margin: 0 6px;
  }

  .indent.deeper {
    width: 14px;
    flex-shrink: 0;
  }

  .leaf {
    display: inline-flex;
    justify-content: flex-end;
    width: 20px;
    color: var(--wb-accent-text-color);
    font-size: 0.7em;
    opacity: 0.3;
  }

  .tree-name {
    overflow: hidden;
    color: var(--wb-view-link);
    font-size: 0.85em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .tree-rename-input {
    min-width: 0;
    padding: 2px 6px;
    overflow: hidden;
    border: 1px solid var(--wb-hover-color);
    border-radius: 3px;
    background: var(--wb-textbox-color);
    box-shadow: 0 0 0 1px var(--wb-hover-color);
    color: var(--wb-text-color);
    font-size: 0.85em;
    white-space: nowrap;
  }

  .tree-rename-suffix {
    flex-shrink: 0;
    margin-left: 0.25em;
    color: var(--wb-text-color);
    font-size: 0.85em;
    opacity: 0.5;
  }

  /* site control below the window: not part of the app */
  .demo-control {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    margin: 0.9rem 0 0;
    color: var(--accent-text-color);
    font-size: 0.8rem;
  }

  .replay {
    padding: 0.3rem 0.9rem;
    border: 1px solid var(--border-accent);
    border-radius: 999px;
    background: var(--surface-card);
    color: var(--btn-color);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .replay:hover {
    color: var(--btn-color--hover);
  }

  .snippets {
    padding: 4px 0;
    overflow: hidden;
    mask-image: var(--clip-fade);
  }

  /* the expanded rows' snippets (widget/ContextItem.svelte .ref-snippets) */
  .ref-snippets {
    display: flex;
    flex-direction: column;
    gap: 3px;
    margin: 1px 0 3px 23px;
    border-left: 1px solid color-mix(in srgb, var(--wb-accent-text-color) 55%, transparent);
    padding-left: 7px;
  }

  .ref-snippet > .ctx-line {
    padding: 3px 6px;
    border-radius: 4px;
    background: var(--wb-context-box-bg);
  }

  .ctx-line {
    display: flex;
    gap: 6px;
    font-size: 0.78em;
    line-height: 1.45;
  }

  .ctx-line-num {
    flex-shrink: 0;
    min-width: 3ch;
    color: var(--wb-accent-text-color);
    font-family: monospace;
    font-size: 0.85em;
    text-align: right;
    opacity: 0.7;
  }

  .ctx-line-text {
    flex: 1;
    min-width: 0;
    color: var(--wb-snippet-text);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .ref-mark {
    padding: 0 1px;
    border-radius: 3px;
    background: color-mix(in srgb, var(--wb-accent) 22%, transparent);
    color: var(--wb-accent);
  }

  /* zen beside the default layout */

  .zen-pair {
    display: grid;
    gap: 1rem;
  }

  .zen-pair :global(.cm-scroller) {
    font-size: 0.85em;
  }

  .thumb {
    height: 15rem;
    overflow: hidden;
    pointer-events: none;
  }

  .thumb-inner {
    width: 200%;
    transform: scale(0.5);
    transform-origin: top left;
  }

  /* wizard */

  .capture {
    position: relative;
    display: flex;
    flex: 1;
    min-width: 0;
  }

  @media (max-width: 700px) {
    .cols.two,
    .cols.three,
    .cols.tree-split,
    .cols.tag-split,
    .cols.split-even {
      grid-template-columns: 1fr;
    }

    /* the tagged note is short: it takes only the room its lines need */
    .cols.tag-split .col:last-child {
      height: 9rem;
    }

    /* the create picker and the t.attr.toml rows take the room they need */
    .cols.split-even .col.side {
      height: auto;
    }

    .col {
      height: 15rem;
      border-left: none;
      border-top: 1px solid var(--wb-accent-color-light);
    }

    .col:first-child {
      border-top: none;
    }
  }
</style>
