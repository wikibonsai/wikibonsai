<script lang='ts'>
  // the context view frame (tendr-app tools/context/ContextView.svelte): the Filter...
  // box with the collapse / expand toggles, then the panes.
</script>

<div class="context-view">
  <div class="context-toolbar">
    <span class="filter demo-off" aria-disabled="true" title="filter (not in this demo)">Filter...</span>
    <span class="bulk-toggle demo-off" aria-disabled="true" title="Collapse all (not in this demo)">
      <svg width="11" height="11" viewBox="0 0 10 10"><path d="M2.5 1 L5 3.5 l2.5 -2.5 M2.5 9 L5 6.5 l2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </span>
    <span class="bulk-toggle demo-off" aria-disabled="true" title="Expand all (not in this demo)">
      <svg width="11" height="11" viewBox="0 0 10 10"><path d="M2.5 3.5 L5 1 l2.5 2.5 M2.5 6.5 L5 9 l2.5 -2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </span>
  </div>
  <div class="context-content">
    <slot></slot>
  </div>
</div>

<style>
  .context-view {
    display: flex;
    flex-direction: column;
    height: 100%;
    user-select: none;
  }

  .context-toolbar {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
    padding: 8px 10px;
    border-bottom: 1px solid var(--wb-accent-color-light);
  }

  .filter {
    flex: 1;
    min-width: 0;
    padding: 5px 10px;
    border: 1px solid var(--wb-accent-color-light);
    border-radius: 8px;
    background: var(--wb-textbox-color);
    color: var(--wb-accent-text-color);
    font-size: 0.85em;
    opacity: 0.8;
  }

  .bulk-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    color: var(--wb-accent-text-color);
  }

  .context-content {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    mask-image: var(--clip-fade);
    padding: 4px 0;
  }
</style>
