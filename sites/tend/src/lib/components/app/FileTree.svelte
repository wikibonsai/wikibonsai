<script lang='ts'>
  // the file tree view (tendr-app tools/tree/file/FileTreeNode.svelte): 16px indent,
  // carets on folders, material filetype icons on files, guides at 29 + 16k.
  import type { FileRow } from '$lib/data/app-sample';
  import { VAULT_NAME } from '$lib/data/app-sample';
  import Chevron from './Chevron.svelte';

  export let rows: FileRow[];

  // open folders the reader folded; rows below a folded folder are hidden
  let folded: Set<string> = new Set();

  function keyOf(row: FileRow): string {
    return `${row.depth}/${row.name}`;
  }

  function toggle(row: FileRow): void {
    const key: string = keyOf(row);
    folded = new Set(folded.has(key) ? [...folded].filter((k: string) => k !== key) : [...folded, key]);
  }

  function visibleRows(all: FileRow[], closed: Set<string>): FileRow[] {
    const out: FileRow[] = [];
    let hiddenBelow: number | null = null;
    for (const row of all) {
      if (hiddenBelow !== null && row.depth > hiddenBelow) continue;
      hiddenBelow = closed.has(keyOf(row)) ? row.depth : null;
      out.push(row);
    }
    return out;
  }

  let visible: FileRow[];
  $: visible = visibleRows(rows, folded);
</script>

<p class="vault">{VAULT_NAME}</p>
<ul>
  {#each visible as row (keyOf(row))}
    <li class="node" class:active={row.active} class:note-focus={row.active}>
      {#each { length: row.depth } as _, k}<span class="tree-guide" style="left: {29 + k * 16}px"></span>{/each}
      <div class="node-content" style="padding-left: {row.depth * 16 + 10}px">
        <span class="label">
          {#if row.dir && row.open}
            <button class="caret-btn" aria-expanded={!folded.has(keyOf(row))} aria-label="Collapse" on:click={() => toggle(row)}><Chevron open={!folded.has(keyOf(row))}></Chevron></button>
          {:else if row.dir}
            <span class="demo-off" style="display: inline-flex" aria-disabled="true" title="expand (not in this demo)"><Chevron open={false}></Chevron></span>
          {:else if row.name.endsWith('.md')}
            <span class="tree-icon"><svg width="1em" height="1em" viewBox="0 0 32 32"><path fill="#42a5f5" d="m14 10-4 3.5L6 10H4v12h4v-6l2 2 2-2v6h4V10zm12 6v-6h-4v6h-4l6 8 6-8z"/></svg></span>
          {:else}
            <span class="tree-icon"><svg width="1em" height="1em" viewBox="0 0 16 16"><path fill="#78909c" d="M4 6V4h8v2H9v7H7V6z"/><path fill="#ef5350" d="M4 1v1H2v12h2v1H1V1zm8 0v1h2v12h-2v1h3V1z"/></svg></span>
          {/if}
          <span class="name">{row.name}</span>
        </span>
      </div>
    </li>
  {/each}
</ul>

<style>
  ul {
    margin: 0;
    padding: 0 0 4px;
    list-style: none;
  }

  .vault {
    margin: 0;
    padding: 6px 12px 4px;
    color: var(--wb-text-color);
    font-size: 0.8em;
    font-weight: 600;
  }

  .node {
    position: relative;
    font-size: 0.85em;
  }

  .node.active {
    background-color: var(--wb-hover-bg);
  }

  .tree-guide {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    background-color: var(--wb-accent-color-light);
  }

  .node-content {
    display: flex;
    align-items: center;
    padding-right: 4px;
  }

  .label {
    display: flex;
    align-items: center;
    flex: 1 1 auto;
    min-width: 0;
    padding: 2px 4px;
    overflow: hidden;
    white-space: nowrap;
  }

  .caret-btn {
    display: inline-flex;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
  }

  .tree-icon {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    width: 20px;
    height: 16px;
    flex-shrink: 0;
    font-size: 14px;
  }

  .name {
    flex-grow: 1;
    margin-left: 0.5em;
    overflow: hidden;
    color: var(--wb-view-link);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
</style>
