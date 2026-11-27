<script lang='ts'>
  // one context row (tendr-app widget/ContextItem.svelte + DocItem.svelte): caret slot,
  // doctype dot, title label, reference count pill.
  import { doctypeOf, titleOf } from '$lib/data/app-sample';
  import Chevron from './Chevron.svelte';
  import NodeDot from './NodeDot.svelte';

  export let name: string;
  // reference count; 0 hides the pill
  export let refs: number = 0;
  export let expandable: boolean = true;
  export let open: boolean = false;
  // pulses with the note wherever it shows (ManyViews .note-focus)
  export let focus: boolean = false;
</script>

<div class="acc-row">
  {#if expandable}<span class="demo-off" style="display: inline-flex" aria-disabled="true" title="show references (not in this demo)"><Chevron {open}></Chevron></span>{:else}<span class="acc-toggle-spacer"></span>{/if}
  <div class="acc-cell">
    <div class="context-item" class:zombie={doctypeOf(name) === 'zombie'} class:note-focus={focus}>
      <NodeDot doctype={doctypeOf(name)}></NodeDot>
      <span class="item-name">{titleOf(name)}</span>
    </div>
  </div>
  {#if refs > 0}<span class="acc-count">{refs}</span>{/if}
</div>

<style>
  .acc-row {
    display: flex;
    align-items: center;
    min-width: 0;
  }

  .acc-toggle-spacer {
    flex-shrink: 0;
    width: 20px;
  }

  .acc-cell {
    flex: 1;
    min-width: 0;
  }

  .acc-count {
    flex-shrink: 0;
    margin-left: 6px;
    margin-right: 6px;
    padding: 0 5px;
    border-radius: 7px;
    background: var(--wb-accent-color-dark);
    color: var(--wb-accent-text-color);
    font-size: 0.7em;
    line-height: 1.6;
  }

  .context-item {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 1px 0;
    padding: 5px 6px;
    border-radius: 6px;
    color: var(--wb-view-link);
    font-size: 0.85em;
  }

  .context-item.zombie {
    color: var(--wb-view-zombie);
  }

  .item-name {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
</style>
