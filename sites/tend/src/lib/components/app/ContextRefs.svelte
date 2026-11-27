<script lang='ts'>
  // Context Back / Context Fore (tendr-app tools/context/views/ContextRefs.svelte):
  // a Linked Mentions pane (:: attrs grouped by attr type, [[]] links, ! embeds)
  // followed by its Unlinked Mentions pane.
  import type { RefGroup } from '$lib/data/app-sample';
  import { BACK, FORE } from '$lib/data/app-sample';
  import Chevron from './Chevron.svelte';
  import ContextPane from './ContextPane.svelte';
  import ContextRow from './ContextRow.svelte';
  import ContextShell from './ContextShell.svelte';
  import SigilDivider from './SigilDivider.svelte';

  export let lens: 'back' | 'fore' = 'back';
  // each linked mention pulses with the note wherever it shows (ManyViews): every
  // backlink describes the note, so each one is a view of it
  export let focus: boolean = false;

  let group: RefGroup;
  $: group = (lens === 'back') ? BACK : FORE;
  let attrTypes: [string, string[]][];
  $: attrTypes = Object.entries(group.attrs);
  // attr type groups folded by the reader
  let folded: Set<string> = new Set();

  function toggleGroup(type: string): void {
    folded = new Set(folded.has(type) ? [...folded].filter((t: string) => t !== type) : [...folded, type]);
  }

  let count: number;
  $: count = attrTypes.reduce((sum: number, [, names]: [string, string[]]) => sum + names.length, 0) + group.links.length;
</script>

<ContextShell>
  <ContextPane title="Linked Mentions" {count}>
    <svg slot="icon" width="10" height="10" viewBox="0 0 10 10"><circle cx="2" cy="5" r="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="5" r="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/><line x1="3.5" y1="5" x2="6.5" y2="5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>
    <SigilDivider sigil="::" title="attrs"></SigilDivider>
    {#each attrTypes as [type, names] (type)}
      <button class="attr-key-header" aria-expanded={!folded.has(type)} on:click={() => toggleGroup(type)}>
        <Chevron open={!folded.has(type)}></Chevron>
        <span class="edge" aria-hidden="true"><svg width="10" height="10" viewBox="0 0 10 10"><circle cx="2" cy="8" r="1.4" style="fill: var(--wb-node-band-fixed, color-mix(in srgb, var(--wb-accent-color-light), black 30%))"/><circle cx="8" cy="2" r="1.4" style="fill: var(--wb-node-band-fixed, color-mix(in srgb, var(--wb-accent-color-light), black 30%))"/><path d="M2.9 7.1L7.1 2.9" stroke="var(--wb-accent-color-light)" stroke-width="1.5" stroke-linecap="round"/></svg></span>
        <span class="attr-type">{type}</span>
        <span class="attr-count">{names.length}</span>
      </button>
      {#if !folded.has(type)}
        <div class="attr-children">
          {#each names as name (name)}
            <ContextRow {name} {focus}></ContextRow>
          {/each}
        </div>
      {/if}
    {/each}
    <SigilDivider sigil="[[]]" title="links"></SigilDivider>
    {#each group.links as name (name)}
      <ContextRow {name} refs={1} {focus}></ContextRow>
    {/each}
    <SigilDivider sigil="!" title="embeds"></SigilDivider>
    <p class="sub-empty">none</p>
  </ContextPane>
  <ContextPane title="Unlinked Mentions">
    <svg slot="icon" width="10" height="10" viewBox="0 0 10 10"><circle cx="2" cy="5" r="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="5" r="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>
    <p class="placeholder">No unlinked mentions</p>
  </ContextPane>
</ContextShell>

<style>
  .attr-key-header {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 3px 10px 3px 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  .attr-key-header:hover {
    background-color: var(--wb-hover-bg);
  }

  .edge {
    display: inline-flex;
    flex-shrink: 0;
    margin-right: 6px;
  }

  .attr-type {
    color: var(--wb-text-color);
    font-size: 0.75em;
    font-weight: 600;
  }

  .attr-count {
    margin-left: auto;
    padding-right: 2px;
    color: var(--wb-accent-text-color);
    font-size: 0.7em;
    opacity: 0.7;
  }

  .attr-children {
    padding-left: 14px;
  }

  .sub-empty {
    margin: 2px 0 4px;
    padding-left: 26px;
    color: var(--wb-accent-text-color);
    font-size: 0.75em;
    font-style: italic;
    opacity: 0.6;
  }

  .placeholder {
    margin: 0;
    padding: 4px 10px;
    color: var(--wb-accent-text-color);
    font-size: 0.8em;
    font-style: italic;
  }
</style>
