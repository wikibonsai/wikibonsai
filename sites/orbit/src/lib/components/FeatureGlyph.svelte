<script lang='ts'>
  // the line drawing beside each feature, in the canvas's own shapes: stars, dashed trails, areas
  export let kind: 'trail' | 'orbit' | 'group' | 'sleep' | 'search' | 'card';
</script>

<svg viewBox="0 0 160 90" aria-hidden="true">
  {#if kind === 'trail'}
    <path class="edge" d="M24 62 L66 34 L104 56 L138 24 M66 34 L84 12" />
    <circle class="on" cx="24" cy="62" r="9" /><circle class="on" cx="66" cy="34" r="7" /><circle class="on" cx="104" cy="56" r="7" /><circle class="on" cx="138" cy="24" r="6" /><circle class="off" cx="84" cy="12" r="5" />
  {:else if kind === 'orbit'}
    <circle class="ring" cx="80" cy="45" r="32" />
    <circle class="on" cx="80" cy="45" r="13" /><circle class="chip" cx="80" cy="13" r="8" /><circle class="chip" cx="108" cy="61" r="8" /><circle class="chip" cx="52" cy="61" r="8" />
  {:else if kind === 'group'}
    <rect class="area blue" x="8" y="6" width="100" height="78" rx="12" /><rect class="area" x="48" y="18" width="52" height="56" rx="9" /><rect class="area blue" x="118" y="26" width="36" height="42" rx="9" />
    <path class="edge" d="M28 45 L64 36 L82 58" />
    <circle class="on" cx="28" cy="45" r="7" /><circle class="on" cx="64" cy="36" r="6" /><circle class="on" cx="82" cy="58" r="6" /><circle class="chip" cx="136" cy="47" r="6" />
  {:else if kind === 'sleep'}
    <circle class="on" cx="36" cy="45" r="12" /><circle class="off" cx="76" cy="45" r="11" /><circle class="off" cx="108" cy="45" r="9" /><circle class="off" cx="134" cy="45" r="7" />
  {:else if kind === 'search'}
    <circle class="off" cx="26" cy="28" r="8" /><circle class="off" cx="54" cy="64" r="8" /><circle class="on" cx="92" cy="40" r="10" /><circle class="off" cx="134" cy="66" r="8" /><circle class="off" cx="138" cy="20" r="7" />
    <circle class="ring lit" cx="92" cy="40" r="23" /><path class="handle" d="M108 57 L122 73" />
  {:else}
    <circle class="on" cx="32" cy="45" r="11" /><path class="edge" d="M48 45 L70 45" />
    <rect class="card" x="76" y="14" width="70" height="62" rx="7" /><path class="lines" d="M76 28 H146 M86 42 H134 M86 52 H126 M86 62 H130" />
  {/if}
</svg>

<style>
  svg { display: block; width: 100%; max-width: 12rem; }
  svg * { fill: none; stroke-width: 2; vector-effect: non-scaling-stroke; }
  .on { fill: var(--star-yellow); }
  .off { fill: var(--star-surface); stroke: var(--star-dim); stroke-dasharray: 4 3; }
  .chip { fill: #22305c; stroke: #7f9cf5; }
  .edge { stroke: #56659a; stroke-dasharray: 6 4; }
  .ring { stroke: #56659a; }
  .ring.lit, .handle { stroke: var(--star-link); }
  .handle { stroke-width: 4; stroke-linecap: round; }
  .area { fill: rgba(255, 212, 59, 0.07); stroke: rgba(255, 212, 59, 0.5); }
  .area.blue { fill: rgba(127, 156, 245, 0.1); stroke: rgba(127, 156, 245, 0.6); }
  .card { fill: var(--star-surface); stroke: var(--star-yellow); }
  .lines { stroke: var(--star-border); }
</style>
