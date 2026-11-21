<script lang='ts'>
  // one input, run twice: inference returns different outputs, tendr returns the same one
  import { onMount } from 'svelte';

  export let kind: 'inference' | 'tendr';

  const WIRES: string[] = ['M202 76 C219 76 219 36 236 36', 'M202 76 C219 76 219 116 236 116'];

  // the loop only runs on screen; off screen the figure shows its static end state
  let figure: HTMLElement;
  let live: boolean = false;
  onMount(() => {
    const observer: IntersectionObserver = new IntersectionObserver((entries: IntersectionObserverEntry[]) => {
      live = entries.some((e: IntersectionObserverEntry) => e.isIntersecting);
    });
    observer.observe(figure);
    return () => observer.disconnect();
  });

  const LABEL: Record<'inference' | 'tendr', string> = {
    inference: 'Crossed out: the same notes go through ai-powered notes twice and come out as two different results.',
    tendr: 'Checked: the same notes go into tendr twice and come out as the same result both times.',
  };
  const CAPTION: Record<'inference' | 'tendr', string> = {
    inference: 'inference: same input, different output',
    tendr: 'tendr: same input, same output',
  };

  // output bar widths per run: inference drifts, tendr repeats
  const RUNS: Record<'inference' | 'tendr', number[][]> = {
    inference: [[30, 22, 26], [18, 30, 12]],
    tendr: [[30, 22, 26], [30, 22, 26]],
  };
</script>

<figure class="gigo {kind}" class:live bind:this={figure}>
  <svg viewBox="0 0 320 150" role="img" aria-label={LABEL[kind]}>
    <!-- input: one note -->
    <g class="note">
      <path d="M14 52 h26 l10 10 v38 h-36 z" />
      <path class="fold" d="M40 52 v10 h10" />
      <line x1="20" y1="72" x2="42" y2="72" />
      <line x1="20" y1="80" x2="38" y2="80" />
      <line x1="20" y1="88" x2="42" y2="88" />
    </g>
    <line class="wire" x1="58" y1="76" x2="98" y2="76" />
    <circle class="flow" cx="62" cy="76" r="3.5" />

    <!-- the process -->
    {#if kind === 'inference'}
      <rect class="box fuzzy" x="102" y="46" width="96" height="60" rx="18" />
      <text class="name fuzzy-name" x="150" y="73">ai-powered<tspan x="150" dy="17">notes</tspan></text>
    {:else}
      <rect class="box crisp" x="102" y="46" width="96" height="60" rx="6" />
      <text class="name" x="150" y="81">tendr</text>
    {/if}

    <!-- two runs, two outputs -->
    <!-- each output's wire draws in as that run's output is made -->
    <defs>
      {#each WIRES as d, run (run)}
        <mask id="wire-{kind}-{run}" maskUnits="userSpaceOnUse">
          <path class="reveal reveal-{run}" {d} pathLength="1" />
        </mask>
      {/each}
    </defs>
    {#each WIRES as d, run (run)}
      <path class="wire" {d} mask="url(#wire-{kind}-{run})" />
    {/each}
    {#each RUNS[kind] as bars, run (run)}
      <g transform="translate(240 {run === 0 ? 18 : 98})">
        <g class="out out-{run}">
          <rect class="halo" x="-3" y="-3" width="54" height="42" rx="6" />
          <rect class="sheet" width="48" height="36" rx="4" />
          {#each bars as w, i (i)}
            <line x1="8" y1={10 + i * 8} x2={8 + w} y2={10 + i * 8} />
          {/each}
        </g>
      </g>
    {/each}
    <text class="rel" x="264" y="83">{kind === 'inference' ? '≠' : '='}</text>
    <text class="run" x="300" y="40">1</text>
    <text class="run" x="300" y="120">2</text>

    <!-- verdict -->
    <g class="badge" transform="translate(150 18)">
      <circle r="12" />
      {#if kind === 'inference'}
        <path d="M-5 -5 L5 5 M5 -5 L-5 5" />
      {:else}
        <path d="M-5 0 L-1.5 4 L5.5 -4" />
      {/if}
    </g>
  </svg>
  <figcaption>{CAPTION[kind]}</figcaption>
</figure>

<style>
  .gigo {
    --warn: #e07a6a;
    --mark: var(--warn);
    margin: 0;
    padding: 1rem 1rem 0.75rem;
    border: 1px solid var(--border-subtle);
    border-radius: 14px;
    background: var(--surface-card);
    text-align: center;
  }

  :global(:root[data-theme='light']) .gigo {
    --warn: #b8483a;
  }

  .gigo.tendr {
    --mark: var(--btn-color);
  }

  svg {
    display: block;
    width: 100%;
    height: auto;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .note path,
  .note line {
    stroke: var(--text-color);
    stroke-width: 2;
  }

  .note .fold {
    stroke-width: 1.5;
  }

  .wire {
    stroke: var(--accent-text-color);
    stroke-width: 1.5;
    stroke-dasharray: 3 4;
  }

  .box {
    stroke-width: 2;
  }

  .fuzzy {
    stroke: var(--accent-text-color);
    stroke-dasharray: 5 4;
    fill: color-mix(in srgb, var(--accent-text-color) 8%, transparent);
  }

  .crisp {
    stroke: var(--btn-color);
    fill: color-mix(in srgb, var(--btn-color) 10%, transparent);
  }

  text {
    fill: var(--text-color);
    text-anchor: middle;
    stroke: none;
  }

  .name {
    font-size: 17px;
    font-weight: 600;
    fill: var(--btn-color);
  }

  .fuzzy-name {
    font-size: 14px;
    fill: var(--accent-text-color);
  }

  .sheet {
    stroke: var(--text-color);
    stroke-width: 1.5;
  }

  /* a pre-drawn glow, faded in and out by opacity alone */
  .halo {
    stroke: var(--mark);
    stroke-width: 4;
    stroke-opacity: 0.35;
    opacity: 0;
  }

  /* wire masks: fully drawn unless the loop is running */
  .reveal {
    stroke: #fff;
    stroke-width: 6;
    stroke-linecap: butt;
    stroke-dasharray: 1;
    stroke-dashoffset: 0;
  }

  .out line {
    stroke: var(--mark);
    stroke-width: 3;
  }

  .rel {
    font-size: 20px;
    font-weight: 700;
    fill: var(--mark);
  }

  .run {
    font-size: 11px;
    fill: var(--accent-text-color);
  }

  .badge circle {
    fill: var(--mark);
  }

  /* static (prerender, reduced motion, off screen): the end state, both runs and the verdict, no dot */
  .flow {
    fill: var(--mark);
    opacity: 0;
  }

  .badge path {
    stroke: var(--bg-deep);
    stroke-width: 2.5;
  }

  figcaption {
    margin-top: 0.5rem;
    font-size: 0.9rem;
    color: var(--accent-text-color);
  }

  /* one 6.5s pass, only while on screen: inference plays its two runs and verdict, then tendr, then a rest */
  @media (prefers-reduced-motion: no-preference) {
    .live .flow,
    .live .reveal,
    .live .halo {
      animation: 6.5s ease-in-out infinite;
    }

    .live .out,
    .live .rel,
    .live .badge circle {
      transform-box: fill-box;
      transform-origin: center;
    }

    .live .out,
    .live .rel,
    .live .badge,
    .live .badge circle {
      animation: 6.5s ease-out infinite;
    }

    .live.inference .flow { animation-name: flow-a; }
    .live.inference .reveal-0 { animation-name: reveal-a0; }
    .live.inference .reveal-1 { animation-name: reveal-a1; }
    .live.inference .out-0 { animation-name: out-a0; }
    .live.inference .out-1 { animation-name: out-a1; }
    .live.inference .out-0 .halo { animation-name: halo-a0; }
    .live.inference .out-1 .halo { animation-name: halo-a1; }
    .live.inference .rel,
    .live.inference .badge circle { animation-name: verdict-a; }
    .live.inference .badge { animation-name: show-a; }

    .live.tendr .flow { animation-name: flow-b; }
    .live.tendr .reveal-0 { animation-name: reveal-b0; }
    .live.tendr .reveal-1 { animation-name: reveal-b1; }
    .live.tendr .out-0 { animation-name: out-b0; }
    .live.tendr .out-1 { animation-name: out-b1; }
    .live.tendr .out-0 .halo { animation-name: halo-b0; }
    .live.tendr .out-1 .halo { animation-name: halo-b1; }
    .live.tendr .rel,
    .live.tendr .badge circle { animation-name: verdict-b; }
    .live.tendr .badge { animation-name: show-b; }
  }

  /* inference */

  @keyframes flow-a {
    0% { transform: translateX(0); opacity: 0; }
    1% { transform: translateX(0); opacity: 1; }
    8% { transform: translateX(40px); opacity: 1; }
    10%, 13.9% { transform: translateX(40px); opacity: 0; }
    14% { transform: translateX(0); opacity: 0; }
    15% { transform: translateX(0); opacity: 1; }
    22% { transform: translateX(40px); opacity: 1; }
    24%, 100% { transform: translateX(40px); opacity: 0; }
  }

  @keyframes reveal-a0 {
    0%, 8% { stroke-dashoffset: 1; }
    10%, 100% { stroke-dashoffset: 0; }
  }

  @keyframes reveal-a1 {
    0%, 22% { stroke-dashoffset: 1; }
    24%, 100% { stroke-dashoffset: 0; }
  }

  @keyframes out-a0 {
    0%, 8% { opacity: 0; transform: scale(0.85); }
    10% { opacity: 1; transform: scale(1.06); }
    12%, 29% { opacity: 1; transform: none; }
    31% { transform: translateY(3px) rotate(2deg); }
    33% { transform: translateY(-1.5px) rotate(-1deg); }
    35% { transform: translateY(0.75px) rotate(0.5deg); }
    38%, 100% { opacity: 1; transform: none; }
  }

  @keyframes out-a1 {
    0%, 22% { opacity: 0; transform: scale(0.85); }
    24% { opacity: 1; transform: scale(1.06); }
    26%, 29% { opacity: 1; transform: none; }
    31% { transform: translateY(-3px) rotate(-2deg); }
    33% { transform: translateY(1.5px) rotate(1deg); }
    35% { transform: translateY(-0.75px) rotate(-0.5deg); }
    38%, 100% { opacity: 1; transform: none; }
  }

  @keyframes halo-a0 {
    0%, 8%, 14%, 100% { opacity: 0; }
    10% { opacity: 1; }
  }

  @keyframes halo-a1 {
    0%, 22%, 28%, 100% { opacity: 0; }
    24% { opacity: 1; }
  }

  @keyframes verdict-a {
    0%, 29% { opacity: 0; transform: scale(0.6); }
    32% { opacity: 1; transform: scale(1.15); }
    35%, 100% { opacity: 1; transform: none; }
  }

  @keyframes show-a {
    0%, 29% { opacity: 0; }
    31%, 100% { opacity: 1; }
  }

  /* tendr */

  @keyframes flow-b {
    0%, 40% { transform: translateX(0); opacity: 0; }
    41% { transform: translateX(0); opacity: 1; }
    48% { transform: translateX(40px); opacity: 1; }
    50%, 53.9% { transform: translateX(40px); opacity: 0; }
    54% { transform: translateX(0); opacity: 0; }
    55% { transform: translateX(0); opacity: 1; }
    62% { transform: translateX(40px); opacity: 1; }
    64%, 100% { transform: translateX(40px); opacity: 0; }
  }

  @keyframes reveal-b0 {
    0%, 48% { stroke-dashoffset: 1; }
    50%, 100% { stroke-dashoffset: 0; }
  }

  @keyframes reveal-b1 {
    0%, 62% { stroke-dashoffset: 1; }
    64%, 100% { stroke-dashoffset: 0; }
  }

  @keyframes out-b0 {
    0%, 48% { opacity: 0; transform: scale(0.85); }
    50% { opacity: 1; transform: scale(1.06); }
    52%, 69% { opacity: 1; transform: none; }
    73% { transform: scale(1.04); }
    78%, 100% { opacity: 1; transform: none; }
  }

  @keyframes out-b1 {
    0%, 62% { opacity: 0; transform: scale(0.85); }
    64% { opacity: 1; transform: scale(1.06); }
    66%, 69% { opacity: 1; transform: none; }
    73% { transform: scale(1.04); }
    78%, 100% { opacity: 1; transform: none; }
  }

  @keyframes halo-b0 {
    0%, 48%, 54%, 69%, 78%, 100% { opacity: 0; }
    50%, 73% { opacity: 1; }
  }

  @keyframes halo-b1 {
    0%, 62%, 68%, 69%, 78%, 100% { opacity: 0; }
    64%, 73% { opacity: 1; }
  }

  @keyframes verdict-b {
    0%, 69% { opacity: 0; transform: scale(0.6); }
    72% { opacity: 1; transform: scale(1.15); }
    76%, 100% { opacity: 1; transform: none; }
  }

  @keyframes show-b {
    0%, 69% { opacity: 0; }
    71%, 100% { opacity: 1; }
  }
</style>
