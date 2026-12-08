<script lang='ts'>
  // the knowledge tree view (tendr-app tools/tree/knowledge/KnowtreeNode.svelte + TreeGuides):
  // 14px indent per level, caret or faint leaf dash, doctype dot, title label.
  import type { KnowtreeRow } from '$lib/data/app-sample';
  import { titleOf } from '$lib/data/app-sample';
  import Chevron from './Chevron.svelte';
  import NodeDot from './NodeDot.svelte';

  export let rows: KnowtreeRow[];

  // open branches the reader folded; rows below a folded branch are hidden
  let folded: Set<string> = new Set();

  function toggle(name: string): void {
    folded = new Set(folded.has(name) ? [...folded].filter((n: string) => n !== name) : [...folded, name]);
  }

  function visibleRows(all: KnowtreeRow[], closed: Set<string>): KnowtreeRow[] {
    const out: KnowtreeRow[] = [];
    let hiddenBelow: number | null = null;
    for (const row of all) {
      if (hiddenBelow !== null && row.depth > hiddenBelow) continue;
      hiddenBelow = closed.has(row.name) ? row.depth : null;
      out.push(row);
    }
    return out;
  }

  let visible: KnowtreeRow[];
  $: visible = visibleRows(rows, folded);
</script>

<ul class="knowtree">
  {#each visible as row (row.name)}
    <li class="tree-node">
      {#each { length: row.depth } as _, k}<span class="tree-guide" style="left: {25 + k * 14}px"></span>{/each}
      <div class="tree-cell" class:active={row.active} class:note-focus={row.active}>
        <span class="tree-indent" style="width: {row.depth * 14}px"></span>
        {#if row.open === undefined}
          <span class="tree-leaf-dash">–</span>
        {:else if row.open}
          <button class="caret-btn" aria-expanded={!folded.has(row.name)} aria-label="Collapse" on:click={() => toggle(row.name)}><Chevron open={!folded.has(row.name)}></Chevron></button>
        {:else}
          <span class="demo-off" style="display: inline-flex" aria-disabled="true" title="expand (not in this demo)"><Chevron open={false}></Chevron></span>
        {/if}
        <NodeDot doctype={row.doctype}></NodeDot>
        <span class="tree-name" class:zombie={row.doctype === 'zombie'}>{titleOf(row.name)}</span>
      </div>
    </li>
  {/each}
</ul>

<style>
  ul {
    margin: 0;
    padding: 4px 0;
    list-style: none;
  }

  .tree-node {
    position: relative;
  }

  .tree-guide {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    background-color: var(--wb-accent-color-light);
  }

  .tree-cell {
    display: flex;
    align-items: center;
    padding: 2px 4px 2px 10px;
  }

  .tree-cell.active {
    background-color: var(--wb-hover-bg);
  }

  .tree-cell :global(.node-dot) {
    margin: 0 6px;
  }

  .caret-btn {
    display: inline-flex;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
  }

  .tree-indent {
    flex-shrink: 0;
  }

  .tree-leaf-dash {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    color: var(--wb-accent-text-color);
    opacity: 0.3;
    font-size: 0.7em;
  }

  .tree-name {
    min-width: 0;
    padding: 1px 0;
    overflow: hidden;
    color: var(--wb-view-link);
    font-size: 0.85em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .tree-name.zombie {
    color: var(--wb-view-zombie);
  }
</style>
