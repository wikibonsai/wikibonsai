<script lang='ts'>
  // Context Phase (tendr-app tools/context/views/ContextPhase.svelte): panes for spurs,
  // orphans, isolates, and zombies; a pane with nothing in it is not shown, so this
  // vault shows Orphans and Zombies.
  import { ORPHANS, ZOMBIES } from '$lib/data/app-sample';
  import ContextPane from './ContextPane.svelte';
  import ContextRow from './ContextRow.svelte';
  import ContextShell from './ContextShell.svelte';
</script>

<ContextShell>
  <ContextPane title="Orphans" count={ORPHANS.length}>
    <svg slot="icon" width="12" height="12" viewBox="0 0 14 12">
      <path d="M1 11 Q2 7 4 4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M2.5 7.5 Q2 6.5 1 6" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/>
      <path d="M9 4 Q11 7 13 11" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>
      <path d="M11 7.5 Q11.5 6.5 12.5 6" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" opacity="0.5"/>
      <line x1="5.8" y1="2.2" x2="4.8" y2="0.5" stroke="currentColor" stroke-width="0.7" stroke-linecap="round"/>
      <line x1="8.2" y1="2.2" x2="9.2" y2="0.5" stroke="currentColor" stroke-width="0.7" stroke-linecap="round"/>
      <line x1="7" y1="4.2" x2="7" y2="6.2" stroke="currentColor" stroke-width="0.7" stroke-linecap="round"/>
    </svg>
    {#each ORPHANS as name (name)}
      <ContextRow {name}></ContextRow>
    {/each}
  </ContextPane>
  <ContextPane title="Zombies" count={ZOMBIES.length}>
    <svg slot="icon" width="16" height="12" viewBox="0 0 16 12">
      <path d="M0 10 Q2 9.5 3 10 Q5 10.5 8 10 Q10 9.5 13 10 L16 10" fill="none" stroke="currentColor" stroke-width="0.8" opacity="0.4"/>
      <path d="M1 10 V6 Q1 4 3.2 4 Q5.4 4 5.4 6 V10" fill="none" stroke="currentColor" stroke-width="0.9"/>
      <line x1="3.2" y1="5.2" x2="3.2" y2="7.8" stroke="currentColor" stroke-width="0.7"/>
      <line x1="2.2" y1="6.3" x2="4.2" y2="6.3" stroke="currentColor" stroke-width="0.7"/>
      <g transform="translate(7.5, 2.5) rotate(10)">
        <path d="M0 0 V5.5 M0 0 H1 M0 5.5 H1" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/>
        <path d="M1.8 0 V5.5 M1.8 0 H2.8 M1.8 5.5 H2.8" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/>
        <path d="M5.4 0 V5.5 M5.4 0 H4.4 M5.4 5.5 H4.4" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/>
        <path d="M7.2 0 V5.5 M7.2 0 H6.2 M7.2 5.5 H6.2" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/>
      </g>
    </svg>
    {#each ZOMBIES as name (name)}
      <ContextRow {name}></ContextRow>
    {/each}
  </ContextPane>
</ContextShell>
