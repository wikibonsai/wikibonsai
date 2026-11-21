<script lang='ts'>
  // simple line icons per platform: a laptop, a four-pane window, a terminal.
  import type { OS } from '$lib/data/release';

  export let os: OS;
  export let size: number = 40;
</script>

<svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor"
     stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#if os === 'macos'}
    <rect x="9" y="10" width="30" height="20" rx="2.5" />
    <path d="M4 36h40l-3 3H7z" />
  {:else if os === 'windows'}
    <rect x="8" y="8" width="14" height="14" rx="1.5" />
    <rect x="26" y="8" width="14" height="14" rx="1.5" />
    <rect x="8" y="26" width="14" height="14" rx="1.5" />
    <rect x="26" y="26" width="14" height="14" rx="1.5" />
  {:else}
    <rect x="6" y="9" width="36" height="30" rx="3" />
    <path d="M13 19l6 5-6 5M23 30h11" />
  {/if}
</svg>
