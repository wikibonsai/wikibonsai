<script lang='ts'>
  // the shared Caret glyph (tendr-app element/Caret.svelte + icons/ChevronIcon.svelte)
  export let open: boolean = false;
  export let size: number = 10;
</script>

<span class="caret">
  {#if open}
    <svg width={size} height={size} viewBox="0 0 10 10"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
  {:else}
    <svg width={size} height={size} viewBox="0 0 10 10"><path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
  {/if}
</span>

<style>
  .caret {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    color: var(--wb-accent-text-color);
  }
</style>
