<script lang='ts'>
  // the graph view as treehouze-viz draws it in 2d (treehouze-viz render/paint2d.js,
  // render/stripes.js, graph/layouts.js), over the whole vault (lib/data/app-graph.ts):
  //   nodes: radius 6, doctype color, a band stroke of 2/5 r, zombies grey
  //   current node: a radial glow of 2.5 r at 0.4 alpha
  //   hybrid: fam links solid (width 1), ref links dashed [2, 4], curved 0.2, width 0.5
  //   labels: drawn at 0.25 alpha once zoomed to 1 or closer; hover shows the neighbors'
  //   the control pane: treehouze-viz's popover, closed to its sliders button by default
  import type { VaultNode } from '$lib/data/app-graph';
  import { FAM_LINKS, REF_LINKS, VAULT_NODES } from '$lib/data/app-graph';
  import { NOTE_NAME } from '$lib/data/app-sample';
  import Graph3D from './Graph3D.svelte';

  type GraphKind = 'tree' | 'hybrid' | 'web';

  interface Point {
    x: number;
    y: number;
  }

  interface Edge {
    from: string;
    to: string;
    fam: boolean;
  }

  const RADIUS: number = 6;
  // the nominal viewport the camera fits into (px)
  const W: number = 600;
  const H: number = 360;
  const FIT_PADDING: number = 40;

  export let kind: GraphKind = 'hybrid';
  // null: zoom to fit; a number: zoom level centered on the current node
  export let zoom: number | null = null;
  export let paneOpen: boolean = false;
  // 2d draws the canvas view; 3d the relief layout in perspective (./Graph3D.svelte).
  // vr and ar need a device: shown disabled.
  export let dim: '2d' | '3d' = '2d';
  // the kind radio and node hover respond when true
  export let interactive: boolean = true;

  let hovered: string | null = null;

  function posOf(node: VaultNode, k: GraphKind): Point {
    const [x, y]: [number, number] = node[k];
    return { x, y };
  }

  let pos: Map<string, Point>;
  $: pos = new Map(VAULT_NODES.map((n: VaultNode): [string, Point] => [n.id, posOf(n, kind)]));

  // template helpers take their state as arguments so svelte re-renders when it changes
  function at(positions: Map<string, Point>, id: string): Point {
    const p: Point | undefined = positions.get(id);
    if (!p) throw new Error(`GraphView: link names unknown node '${id}'`);
    return p;
  }

  // tree draws fam links, web ref links, hybrid both
  let edges: Edge[];
  $: edges = [
    ...(kind === 'web' ? [] : FAM_LINKS.map(([from, to]: [string, string]): Edge => ({ from, to, fam: true }))),
    ...(kind === 'tree' ? [] : REF_LINKS.map(([from, to]: [string, string]): Edge => ({ from, to, fam: false }))),
  ];

  // camera: fit the whole graph, or center the current node at a zoom level
  let view: { x: number; y: number; w: number; h: number; k: number };
  $: view = (() => {
    const xs: number[] = [...pos.values()].map((p: Point) => p.x);
    const ys: number[] = [...pos.values()].map((p: Point) => p.y);
    const minX: number = Math.min(...xs);
    const minY: number = Math.min(...ys);
    const bw: number = Math.max(...xs) - minX;
    const bh: number = Math.max(...ys) - minY;
    const k: number = zoom ?? Math.min((W - 2 * FIT_PADDING) / bw, (H - 2 * FIT_PADDING) / bh);
    const center: Point = (zoom === null) ? { x: minX + bw / 2, y: minY + bh / 2 } : at(pos, NOTE_NAME);
    return { x: center.x - W / (2 * k), y: center.y - H / (2 * k), w: W / k, h: H / k, k };
  })();

  // hover: the hovered node's links and neighbors stay lit, the rest fade
  let lit: Set<string>;
  $: lit = new Set(hovered === null ? [] : edges
    .filter((e: Edge) => e.from === hovered || e.to === hovered)
    .flatMap((e: Edge) => [e.from, e.to]));

  function edgeLit(e: Edge, hov: string | null): boolean {
    return hov !== null && (e.from === hov || e.to === hov);
  }

  // ref links bow out to the left of their direction by 0.2 of their length
  function curve(e: Edge, positions: Map<string, Point>, k: GraphKind): string {
    const a: Point = at(positions, e.from);
    const b: Point = at(positions, e.to);
    if (e.fam || k !== 'hybrid') return `M${a.x},${a.y}L${b.x},${b.y}`;
    const dx: number = b.x - a.x;
    const dy: number = b.y - a.y;
    const d: number = Math.hypot(dx, dy) * 0.2;
    const angle: number = Math.atan2(dy, dx) - Math.PI / 2;
    return `M${a.x},${a.y}Q${(a.x + b.x) / 2 + d * Math.cos(angle)},${(a.y + b.y) / 2 + d * Math.sin(angle)} ${b.x},${b.y}`;
  }

  function nodeAlpha(id: string, hov: string | null, litIds: Set<string>): number {
    if (hov === null || id === hov || litIds.has(id)) return 1;
    return 0.25;
  }

  function labelAlpha(id: string, hov: string | null, litIds: Set<string>, zoomK: number): number {
    if (hov !== null) return (litIds.has(id) && id !== hov) ? 1 : 0;
    return zoomK >= 1 ? 0.25 : 0;
  }

  function hover(id: string | null): void {
    if (interactive) hovered = id;
  }
</script>

<div class="graph">
  {#if dim === '3d'}
    <Graph3D {kind}></Graph3D>
  {:else}
  <svg viewBox="{view.x} {view.y} {view.w} {view.h}" role="img" aria-label="{kind} graph of the vault, centered on {NOTE_NAME}" preserveAspectRatio="xMidYMid meet">
    <defs>
      <radialGradient id="glow">
        <stop offset="20%" style="stop-color: var(--dt-entry)"></stop>
        <stop offset="100%" style="stop-color: var(--dt-entry); stop-opacity: 0"></stop>
      </radialGradient>
    </defs>
    {#each edges as e (e.from + '>' + e.to + e.fam)}
      <path class="link" class:ref={!e.fam && kind === 'hybrid'} class:lit={edgeLit(e, hovered)} class:dim={hovered !== null && !edgeLit(e, hovered)}
            class:web={kind === 'web'}
            d={curve(e, pos, kind)}></path>
    {/each}
    {#each VAULT_NODES as n (n.id)}
      {@const p = at(pos, n.id)}
      {#if n.id === NOTE_NAME}
        <circle cx={p.x} cy={p.y} r={RADIUS * 2.5} fill="url(#glow)" opacity="0.4"></circle>
        <!-- a radar blip: rings spread from the note on each pulse of the "many views" grid -->
        {#each [0, 1, 2] as ring (ring)}
          <circle class="blip-ring" cx={p.x} cy={p.y} r={RADIUS} style="--ring: {ring}"></circle>
        {/each}
      {/if}
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <g class="node" class:note-focus-node={n.id === NOTE_NAME} opacity={nodeAlpha(n.id, hovered, lit)}
         on:mouseenter={() => hover(n.id)} on:mouseleave={() => hover(null)}>
        <title>{n.id}</title>
        <circle cx={p.x} cy={p.y} r={hovered === n.id ? RADIUS * 2 : RADIUS}
                stroke-width={RADIUS * 0.4} style="--c: var(--dt-{n.type})"></circle>
        <text x={p.x + RADIUS + 1} y={p.y + RADIUS + 1} opacity={labelAlpha(n.id, hovered, lit, view.k)}>{n.id}</text>
      </g>
    {/each}
  </svg>
  {/if}

  <div class="th-pane th-pane-popover" class:th-pane-open={paneOpen}>
    {#if paneOpen}
      <div class="th-pane-panel">
        <div class="th-pane-header">
          <span class="th-pane-title">controls</span>
          <button class="th-pane-close" aria-label="close controls" on:click={() => (paneOpen = false)}>
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><line x1="2" y1="4" x2="14" y2="4"/><circle cx="10" cy="4" r="1.7" fill="currentColor" stroke="none"/><line x1="2" y1="8" x2="14" y2="8"/><circle cx="5" cy="8" r="1.7" fill="currentColor" stroke="none"/><line x1="2" y1="12" x2="14" y2="12"/><circle cx="11.5" cy="12" r="1.7" fill="currentColor" stroke="none"/></svg>
          </button>
        </div>
        <div class="th-tab-bar">
          <span class="th-tab-btn th-tab-active">properties</span>
          {#each ['filter', 'behavior', 'actions'] as tab (tab)}
            <span class="th-tab-btn demo-off" aria-disabled="true" title="not in this demo">{tab}</span>
          {/each}
        </div>
        <div class="th-tab-content">
          <div class="th-row">
            <span class="th-label">kind</span>
            <div class="th-radio-group">
              {#each ['tree', 'hybrid', 'web'] as k (k)}
                <button class="th-radio-label" class:checked={kind === k} class:demo-off={!interactive && kind !== k} disabled={!interactive} aria-disabled={!interactive}
                        on:click={() => (kind = k === 'tree' ? 'tree' : k === 'web' ? 'web' : 'hybrid')}>{k}</button>
              {/each}
            </div>
          </div>
          <div class="th-row">
            <span class="th-label">dim</span>
            <div class="th-radio-group">
              <button class="th-radio-label" class:checked={dim === '2d'} class:demo-off={!interactive && dim !== '2d'} disabled={!interactive} aria-disabled={!interactive} on:click={() => (dim = '2d')}>2D</button>
              <button class="th-radio-label" class:checked={dim === '3d'} class:demo-off={!interactive && dim !== '3d'} disabled={!interactive} aria-disabled={!interactive} on:click={() => (dim = '3d')}>3D</button>
              <span class="th-radio-label demo-off" aria-disabled="true" title="needs a headset">VR</span>
              <span class="th-radio-label demo-off" aria-disabled="true" title="needs a headset">AR</span>
            </div>
          </div>
        </div>
      </div>
    {:else}
      <button class="th-pane-toggle" title="controls" aria-label="controls" on:click={() => (paneOpen = true)}>
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><line x1="2" y1="4" x2="14" y2="4"/><circle cx="10" cy="4" r="1.7" fill="currentColor" stroke="none"/><line x1="2" y1="8" x2="14" y2="8"/><circle cx="5" cy="8" r="1.7" fill="currentColor" stroke="none"/><line x1="2" y1="12" x2="14" y2="12"/><circle cx="11.5" cy="12" r="1.7" fill="currentColor" stroke="none"/></svg>
      </button>
    {/if}
  </div>
</div>

<style>
  .graph {
    position: relative;
    flex: 1;
    min-height: 0;
    background: var(--wb-editor-content-bg);
  }

  svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  /* link widths and dashes are screen px (non-scaling), the line color --wb-accent-color-light */
  .link {
    fill: none;
    stroke: var(--wb-accent-color-light);
    stroke-width: 1px;
    vector-effect: non-scaling-stroke;
  }

  .link.ref {
    stroke-width: 0.5px;
    stroke-dasharray: 2 4;
  }

  .link.web {
    opacity: 0.53;
  }

  .link.dim {
    stroke-opacity: 0.125;
  }

  .link.lit {
    stroke-width: 2px;
    opacity: 1;
  }

  .node circle {
    fill: var(--c);
    stroke: var(--wb-node-band-fixed, color-mix(in srgb, var(--c) 70%, black));
  }

  .node text {
    fill: var(--wb-text-color);
    font-family: sans-serif;
    font-size: 10px;
    pointer-events: none;
  }

  .graph {
    overflow: hidden;
  }

  /* treehouze-viz control pane (assets/treehouze.css) */
  .th-pane {
    position: absolute;
    top: 12px;
    right: 12px;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    color: var(--th-text-secondary);
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 12px;
    user-select: none;
  }

  .th-pane-toggle,
  .th-pane-close {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    line-height: 0;
    cursor: pointer;
  }

  .th-pane-toggle {
    width: 26px;
    height: 26px;
    border: 1px solid var(--th-border);
    border-radius: 6px;
    background: var(--th-bg);
    color: var(--th-text-secondary);
  }

  .th-pane-toggle:hover {
    background: var(--th-bg-hover);
    color: var(--th-text);
  }

  .th-pane-panel {
    min-width: 255px;
    overflow: hidden;
    border: 1px solid var(--th-border);
    border-radius: 6px;
    background: var(--th-bg);
    transform-origin: top right;
    animation: th-pane-unfurl 0.18s ease-out;
  }

  @keyframes th-pane-unfurl {
    from { transform: scale(0.3); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
  }

  .th-pane-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 6px 8px 6px 13px;
    border-bottom: 1px solid var(--th-border-subtle);
  }

  .th-pane-title {
    color: var(--th-text);
    font-size: 13px;
    font-weight: 600;
    text-transform: lowercase;
  }

  .th-pane-close {
    width: 22px;
    height: 22px;
    border: none;
    border-radius: 4px;
    background: none;
    color: var(--th-text-secondary);
  }

  .th-tab-bar {
    display: flex;
    justify-content: space-between;
    padding: 0 10px;
    border-bottom: 1px solid var(--th-border-subtle);
  }

  .th-tab-btn {
    padding: 6px 0;
    border-bottom: 2px solid transparent;
    color: var(--th-text-muted);
    font-size: 10px;
    font-weight: 500;
  }

  .th-tab-btn.th-tab-active {
    border-bottom-color: var(--th-text);
    color: var(--th-text);
  }

  .th-tab-content {
    padding: 6px 0;
  }

  .th-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 26px;
    padding: 3px 13px;
  }

  .th-label {
    flex-shrink: 0;
    margin-right: 8px;
    color: var(--th-text-secondary);
    font-size: 11px;
  }

  .th-radio-group {
    display: flex;
    gap: 2px;
  }

  .th-radio-label {
    padding: 2px 6px;
    border: 1px solid transparent;
    border-radius: 3px;
    background: none;
    color: var(--th-text-secondary);
    font: inherit;
    font-size: 10px;
    cursor: pointer;
  }

  .th-radio-label:hover {
    background: var(--th-bg-hover);
  }

  .th-radio-label:disabled {
    cursor: default;
  }

  .th-radio-label.checked {
    border-color: var(--th-border);
    background: var(--th-bg-input);
    color: var(--th-text);
  }

  :global(.views-pulse) .note-focus-node circle {
    animation: node-pulse 1.6s ease-in-out;
  }

  @keyframes node-pulse {
    35% { stroke: var(--wb-accent); stroke-width: 6px; }
  }

  .blip-ring {
    fill: none;
    stroke: var(--wb-accent);
    stroke-width: 2px;
    vector-effect: non-scaling-stroke;
    opacity: 0;
    pointer-events: none;
    transform-box: fill-box;
    transform-origin: center;
  }

  :global(.views-pulse) .blip-ring {
    animation: blip-ring 1.8s ease-out calc(var(--ring) * 0.35s) both;
  }

  @keyframes blip-ring {
    0% { opacity: 0.95; transform: scale(1); }
    100% { opacity: 0; transform: scale(14); }
  }

  @media (prefers-reduced-motion: reduce) {
    .th-pane-panel {
      animation: none;
    }

    :global(.views-pulse) .blip-ring {
      animation: none;
    }
  }
</style>
