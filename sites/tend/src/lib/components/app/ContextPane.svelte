<script lang='ts'>
  // a collapsible context pane (tendr-app tools/context/ContextPane.svelte): icon,
  // uppercase title, count pill, drag handle.
  export let title: string;
  export let count: number = 0;
  export let collapsed: boolean = false;
</script>

<div class="context-pane">
  <button class="pane-header" aria-expanded={!collapsed} on:click={() => (collapsed = !collapsed)}>
    <span class="pane-icon" class:closed={collapsed}><slot name="icon"></slot></span>
    <span class="pane-title">{title}</span>
    <span class="pane-spacer"></span>
    {#if count > 0}<span class="pane-count">{count}</span>{/if}
    <span class="drag-handle demo-off" aria-disabled="true" title="reorder (not in this demo)">⠿</span>
  </button>
  {#if !collapsed}
    <div class="pane-body"><slot></slot></div>
  {/if}
</div>

<style>
  .pane-header {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 6px 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .pane-header:hover {
    background-color: var(--wb-hover-bg);
  }

  .pane-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    margin: 0 6px;
    color: var(--wb-accent, var(--wb-text-color));
  }

  .pane-icon :global(svg) {
    max-width: 14px;
    max-height: 14px;
  }

  .pane-icon.closed {
    color: var(--wb-accent-text-color);
  }

  .pane-title {
    color: var(--wb-text-color);
    font-size: 0.8em;
    font-weight: 600;
    letter-spacing: 0.03em;
    text-transform: uppercase;
  }

  .pane-spacer {
    flex: 1;
  }

  .pane-count {
    margin-left: 8px;
    padding: 1px 6px;
    border-radius: 10px;
    background-color: var(--wb-accent-color-light);
    color: var(--wb-accent-text-color);
    font-size: 0.7em;
  }

  .drag-handle {
    flex-shrink: 0;
    margin-left: 6px;
    padding: 0 4px;
    color: var(--wb-accent-text-color);
    font-size: 0.7em;
    opacity: 0.5;
  }

  .pane-body {
    padding: 2px 0 6px;
  }
</style>
