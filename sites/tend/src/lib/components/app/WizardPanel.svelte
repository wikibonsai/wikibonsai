<script context="module" lang="ts">
  export interface WizardCommand {
    title: string;
    // a muted hint after the title (the jot entry's usage line)
    preview?: string;
  }
</script>

<script lang='ts'>
  // the Cmd+K wizard over its dimmed backdrop (tendr-app wizard/Wizard.svelte on the
  // app's .modal-backdrop / .modal-shell): the input row with its result counter, file
  // or `>` command rows, and the hints bar. positioned inside the nearest positioned parent.
  import { doctypeOf } from '$lib/data/app-sample';
  import NodeDot from './NodeDot.svelte';

  export let query: string = '';
  export let mode: 'file' | 'command' = 'file';
  export let hits: string[] = [];
  export let commands: WizardCommand[] = [];
  export let highlighted: number = 0;
  // backdrop click closes it; null when it can't close (a static demo)
  export let onclose: (() => void) | null = null;

  let count: number;
  $: count = mode === 'file' ? hits.length : commands.length;
</script>

<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
<div class="modal-backdrop" on:click={() => onclose?.()}></div>
<div class="wizard-container" role="dialog" aria-label="wizard">
  <div class="wizard-input-row">
    <span class="wizard-input" class:empty={query === ''}>{query === '' ? 'Open file...' : query}<span class="caret-bar"></span></span>
    {#if count > 0}<span class="wizard-count">{highlighted + 1} / {count}</span>{/if}
  </div>
  <div class="wizard-results" class:is-empty={count === 0}>
    {#if mode === 'file'}
      {#each hits as hit, i (hit)}
        <div class="wizard-item" class:highlighted={i === highlighted}>
          <span class="wizard-item-dot"><NodeDot doctype={doctypeOf(hit)}></NodeDot></span>
          <span class="wizard-item-filename">{hit}</span>
          {#if doctypeOf(hit) === 'zombie'}<span class="wizard-item-tag demo-off" aria-disabled="true" title="create (not in this demo)">＋ create</span>{/if}
        </div>
      {/each}
    {:else}
      {#each commands as cmd, i (cmd.title)}
        <div class="wizard-item" class:highlighted={i === highlighted}>
          <span class="cmd-title">{cmd.title}</span>
          {#if cmd.preview}<span class="wizard-item-preview">{cmd.preview}</span>{/if}
        </div>
      {/each}
    {/if}
  </div>
  <div class="wizard-hints">
    <span class="hint"><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
    <span class="hint-sep">·</span>
    <span class="hint"><kbd>↵</kbd> open</span>
    <span class="hint-sep">·</span>
    <span class="hint"><kbd>⌘↵</kbd> new tab</span>
    <span class="hint-sep">·</span>
    <span class="hint">content <kbd>?</kbd></span>
    <span class="hint-sep">·</span>
    <span class="hint">meta <kbd>@</kbd></span>
    <span class="hint-sep">·</span>
    <span class="hint">cmd <kbd>&gt;</kbd></span>
  </div>
</div>

<style>
  .modal-backdrop {
    position: absolute;
    inset: 0;
    z-index: 5;
    background-color: rgba(0, 0, 0, 0.3);
  }

  .wizard-container {
    position: absolute;
    top: 20%;
    left: 50%;
    z-index: 6;
    width: 500px;
    max-width: 90%;
    overflow: hidden;
    border: 1px solid var(--wb-accent-color-light);
    border-radius: 8px;
    background-color: var(--wb-background-color);
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.35);
    transform: translateX(-50%);
    animation: wizard-float-down 0.2s ease-out;
  }

  @keyframes wizard-float-down {
    from { opacity: 0; transform: translateX(-50%) translateY(-40px); }
    to { opacity: 1; transform: translateX(-50%) translateY(0); }
  }

  .wizard-input-row {
    position: relative;
  }

  .wizard-input {
    display: block;
    padding: 12px 16px;
    border-bottom: 1px solid var(--wb-accent-color-light);
    background: var(--wb-box-background);
    color: var(--wb-text-color);
  }

  .wizard-input.empty {
    color: var(--wb-accent-text-color);
  }

  .caret-bar {
    display: inline-block;
    width: 0;
    height: 1.1em;
    border-left: 1.2px solid var(--wb-hover-color);
    vertical-align: text-bottom;
  }

  .wizard-count {
    position: absolute;
    top: 50%;
    right: 16px;
    color: var(--wb-accent-text-color);
    font-size: 0.72em;
    transform: translateY(-50%);
  }

  .wizard-results {
    padding: 4px;
  }

  .wizard-results.is-empty {
    padding: 0;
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

  .cmd-title {
    flex: 1;
    min-width: 0;
  }

  .wizard-item-preview {
    flex-shrink: 0;
    color: var(--wb-accent-text-color);
    font-size: 0.85em;
  }

  .wizard-item-tag {
    flex-shrink: 0;
    margin-left: auto;
    padding: 1px 7px;
    border: 1px solid var(--wb-accent-color-light);
    border-radius: 10px;
    background-color: var(--wb-background-accent-color);
    color: var(--wb-hover-color);
    font-size: 0.72em;
    font-weight: 600;
    white-space: nowrap;
  }

  .wizard-hints {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 5px 12px;
    border-top: 1px solid var(--wb-accent-color-light);
    color: var(--wb-accent-text-color);
    font-size: 0.7em;
  }

  .hint kbd {
    padding: 0 4px;
    border-radius: 3px;
    background-color: var(--wb-accent-color-light);
    font-family: monospace;
    font-size: 1.1em;
  }

  .hint-sep {
    opacity: 0.4;
  }

  @media (prefers-reduced-motion: reduce) {
    .wizard-container {
      animation: none;
    }
  }
</style>
