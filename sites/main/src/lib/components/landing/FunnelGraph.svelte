<script lang='ts'>
  // the hybrid graph, boxed: a knowledge tree held in a funnel by depth, with
  // free web links strung across it, orphans (linked but outside the tree) and
  // isolates (unlinked) settling below. Ported from treehouze-viz's
  // _proto/hybrid-graph.html, the prototype the hybrid layout grew from.
  // The data is synthetic and seeded, so every visit draws the same garden.
  // Colours follow the site theme with the landing graph's palette roles
  // (WikiBonsaiGraph): --graph-root/-mid/-deep/-loose, else the site tokens.
  import { onMount } from 'svelte';
  import {
    forceLink,
    forceManyBody,
    forceSimulation,
    forceX,
    forceY,
  } from 'd3-force';
  import type { Simulation, SimulationLinkDatum, SimulationNodeDatum } from 'd3-force';

  interface FunnelNode extends SimulationNodeDatum {
    id: string;
    name: string;
    treeDepth: number;
    treeParent: string | null;
    isOrphan: boolean;
    isIsolate: boolean;
    webLinkCount: number;
  }

  interface FunnelLink extends SimulationLinkDatum<FunnelNode> {
    source: string | FunnelNode;
    target: string | FunnelNode;
    type: 'tree' | 'web';
  }

  const MAX_DEPTH: number = 6;
  // the layout runs in one fixed space and the drawing scales to the box, so a
  // narrow screen shows the same picture smaller rather than a squeezed layout
  const VW: number = 1100;
  const VH: number = 500;

  let box: HTMLDivElement;
  let canvas: HTMLCanvasElement;
  let showTree: boolean = true;
  let showWeb: boolean = true;
  let redraw: () => void = () => {};

  // mulberry32: a small seeded generator
  function seeded(seed: number): () => number {
    let a: number = seed;
    return (): number => {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t: number = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generate(rand: () => number): { nodes: FunnelNode[]; links: FunnelLink[] } {
    const nodes: FunnelNode[] = [];
    const links: FunnelLink[] = [];
    const total: number = 250;
    const webRatio: number = 0.06;
    let idc: number = 0;
    const mk = (name: string, depth: number, parent: string | null, orphan: boolean, isolate: boolean): FunnelNode => ({
      id: 'n' + idc++, name, treeDepth: depth, treeParent: parent, isOrphan: orphan, isIsolate: isolate, webLinkCount: 0,
    });
    const root: FunnelNode = mk('root', 0, null, false, false);
    nodes.push(root);
    const queue: FunnelNode[] = [root];
    while (queue.length > 0 && nodes.length < total) {
      const parent: FunnelNode = queue.shift() as FunnelNode;
      if (parent.treeDepth >= MAX_DEPTH) continue;
      const num: number = Math.floor(rand() * 3 + 2);
      const eff: number = Math.max(1, Math.round(num * (1 - parent.treeDepth / (MAX_DEPTH * 1.5))));
      for (let i: number = 0; i < eff && nodes.length < total; i++) {
        const child: FunnelNode = mk('node_' + (idc + 1), parent.treeDepth + 1, parent.id, false, false);
        nodes.push(child);
        links.push({ source: parent.id, target: child.id, type: 'tree' });
        queue.push(child);
      }
    }
    for (let i: number = 0; i < nodes.length; i++) {
      for (let j: number = i + 1; j < nodes.length; j++) {
        const diff: number = Math.abs(nodes[i].treeDepth - nodes[j].treeDepth);
        if (rand() < webRatio / (1 + diff * 0.8)) links.push({ source: nodes[i].id, target: nodes[j].id, type: 'web' });
      }
    }
    const treeIds: string[] = nodes.map((n: FunnelNode): string => n.id);
    for (let oi: number = 0; oi < 40; oi++) {
      const orphan: FunnelNode = mk('orphan_' + oi, MAX_DEPTH + 1, null, true, false);
      nodes.push(orphan);
      const num: number = 1 + Math.floor(rand() * 2);
      for (let li: number = 0; li < num; li++) {
        links.push({ source: orphan.id, target: treeIds[Math.floor(rand() * treeIds.length)], type: 'web' });
      }
    }
    for (let ii: number = 0; ii < 10; ii++) nodes.push(mk('isolate_' + ii, MAX_DEPTH + 2, null, false, true));
    const count: Map<string, number> = new Map();
    for (const l of links) {
      if (l.type !== 'web') continue;
      count.set(l.source as string, (count.get(l.source as string) ?? 0) + 1);
      count.set(l.target as string, (count.get(l.target as string) ?? 0) + 1);
    }
    for (const n of nodes) n.webLinkCount = count.get(n.id) ?? 0;
    return { nodes, links };
  }

  type Rgb = [number, number, number];

  interface Palette {
    root: Rgb;
    mid: Rgb;
    deep: Rgb;
    loose: Rgb;
  }

  const rgba = (c: Rgb, a: number): string => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i: number): number => Math.round(a[i] + (b[i] - a[i]) * t)) as Rgb;

  // resolves a css custom property to rgb through a hidden probe element
  function readPalette(probe: HTMLElement): Palette {
    const css: CSSStyleDeclaration = getComputedStyle(document.documentElement);
    const color = (names: string[]): Rgb => {
      const value: string = names.map((n: string): string => css.getPropertyValue(n).trim()).find((v: string): boolean => v !== '') ?? '';
      probe.style.color = '';
      probe.style.color = value;
      const m: RegExpExecArray | null = /rgba?\(([^)]+)\)/.exec(getComputedStyle(probe).color);
      if (!m) throw new Error(`FunnelGraph: cannot resolve color from ${names.join(', ')}`);
      return m[1].split(',').slice(0, 3).map(parseFloat) as Rgb;
    };
    return {
      root: color(['--graph-root', '--external-link-color']),
      mid: color(['--graph-mid', '--link-color']),
      deep: color(['--graph-deep', '--leaf']),
      loose: color(['--graph-loose', '--accent-text-color']),
    };
  }

  let palette: Palette = { root: [0, 0, 0], mid: [0, 0, 0], deep: [0, 0, 0], loose: [0, 0, 0] };

  function depthRgb(d: number): Rgb {
    const t: number = Math.min(d, MAX_DEPTH) / MAX_DEPTH;
    return t < 0.5 ? mix(palette.root, palette.mid, t * 2) : mix(palette.mid, palette.deep, (t - 0.5) * 2);
  }

  onMount((): (() => void) => {
    const ctx: CanvasRenderingContext2D | null = canvas.getContext('2d');
    if (!ctx) throw new Error('FunnelGraph: no 2d canvas context');
    const probe: HTMLSpanElement = document.createElement('span');
    probe.style.display = 'none';
    box.appendChild(probe);
    palette = readPalette(probe);
    const { nodes, links } = generate(seeded(7));
    const byId: Map<string, FunnelNode> = new Map(nodes.map((n: FunnelNode): [string, FunnelNode] => [n.id, n]));
    const dpr: number = window.devicePixelRatio || 1;
    const W: number = VW;
    const H: number = VH;
    const band: number = H / (MAX_DEPTH + 4);
    /** screen px per layout unit */
    let scale: number = 1;
    let hovered: FunnelNode | null = null;
    let lit: Set<string> = new Set();
    let litLinks: Set<FunnelLink> = new Set();
    let dragged: FunnelNode | null = null;

    const halfWidth = (depth: number): number => 10 + (W * 0.42 - 10) * Math.pow(depth / MAX_DEPTH, 1.0);

    function resize(): void {
      const bw: number = box.clientWidth;
      const bh: number = box.clientHeight;
      scale = bw / VW;
      canvas.width = bw * dpr;
      canvas.height = bh * dpr;
      canvas.style.width = bw + 'px';
      canvas.style.height = bh + 'px';
    }
    resize();

    for (const n of nodes) {
      const parent: FunnelNode | undefined = n.treeParent ? byId.get(n.treeParent) : undefined;
      n.x = parent ? (parent.x ?? W / 2) + (Math.random() - 0.5) * 30 : W / 2 + (n.treeDepth > 0 ? (Math.random() - 0.5) * halfWidth(n.treeDepth) * 1.5 : 0);
      n.y = (n.treeDepth + 1) * band;
    }

    function draw(): void {
      if (!ctx) return;
      // lines and dots shrink with the box, but never below half their size on screen
      const ink: number = 1 / Math.max(scale, 0.5);
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (const l of links) {
        const s: FunnelNode = l.source as FunnelNode;
        const t: FunnelNode = l.target as FunnelNode;
        const tree: boolean = l.type === 'tree';
        if ((tree && !showTree) || (!tree && !showWeb)) continue;
        const hl: boolean = litLinks.has(l);
        const dim: boolean = hovered !== null && !hl;
        ctx.beginPath();
        if (tree) {
          ctx.setLineDash([]);
          ctx.moveTo(s.x ?? 0, s.y ?? 0);
          ctx.lineTo(t.x ?? 0, t.y ?? 0);
          ctx.strokeStyle = dim ? rgba(palette.loose, 0.1) : rgba(depthRgb(Math.min(s.treeDepth, t.treeDepth)), hl ? 0.9 : 0.4);
          ctx.lineWidth = (hl ? 1.8 : 1) * ink;
        } else {
          const fade: number = Math.max(0.08, 0.45 - Math.abs(s.treeDepth - t.treeDepth) * 0.06);
          ctx.setLineDash([2, 4]);
          ctx.moveTo(s.x ?? 0, s.y ?? 0);
          const mx: number = ((s.x ?? 0) + (t.x ?? 0)) / 2 + ((s.y ?? 0) - (t.y ?? 0)) * 0.1;
          const my: number = ((s.y ?? 0) + (t.y ?? 0)) / 2 + ((t.x ?? 0) - (s.x ?? 0)) * 0.1;
          ctx.quadraticCurveTo(mx, my, t.x ?? 0, t.y ?? 0);
          ctx.strokeStyle = rgba(palette.loose, dim ? 0.05 : hl ? Math.min(fade * 2, 0.85) : fade);
          ctx.lineWidth = (hl ? 1 : 0.6) * ink;
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      for (const n of nodes) {
        const root: boolean = n.treeDepth === 0;
        const hov: boolean = hovered === n;
        const dim: boolean = hovered !== null && !hov && !lit.has(n.id);
        const base: number = root ? 6 : n.isIsolate ? 2.5 : n.isOrphan ? 2.5 : 2 + Math.min(n.webLinkCount * 0.3, 3);
        const r: number = (hov ? base * 1.5 : base) * ink;
        if (root || hov) {
          const g: CanvasGradient = ctx.createRadialGradient(n.x ?? 0, n.y ?? 0, r, n.x ?? 0, n.y ?? 0, r * 4);
          g.addColorStop(0, rgba(depthRgb(n.treeDepth), 0.4));
          g.addColorStop(1, rgba(depthRgb(n.treeDepth), 0));
          ctx.beginPath();
          ctx.fillStyle = g;
          ctx.arc(n.x ?? 0, n.y ?? 0, r * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(n.x ?? 0, n.y ?? 0, r, 0, Math.PI * 2);
        // isolates: hollow rings, nothing attached
        if (n.isIsolate) {
          ctx.strokeStyle = rgba(palette.loose, dim ? 0.3 : 0.8);
          ctx.lineWidth = 1.2 * ink;
          ctx.stroke();
          continue;
        }
        ctx.fillStyle = dim ? rgba(palette.loose, 0.3)
          : n.isOrphan ? rgba(palette.loose, 0.8)
            : rgba(depthRgb(n.treeDepth), 1);
        ctx.fill();
      }
    }
    redraw = (): void => { if (sim.alpha() < 0.05) draw(); };

    const sim: Simulation<FunnelNode, FunnelLink> = forceSimulation<FunnelNode>(nodes)
      .force('link', forceLink<FunnelNode, FunnelLink>(links).id((d: FunnelNode): string => d.id)
        .distance((l: FunnelLink): number => (l.type === 'tree' ? band * 0.7 : band * 1.5))
        .strength((l: FunnelLink): number => (l.type === 'tree' ? 0.7 : 0.15)))
      .force('charge', forceManyBody<FunnelNode>().strength(-25))
      .force('x', forceX<FunnelNode>(W / 2).strength(0.03))
      .force('y', forceY<FunnelNode>((d: FunnelNode): number => (d.treeDepth + 1) * band).strength(0.85))
      .force('funnel', (alpha: number): void => {
        for (const n of nodes) {
          const hw: number = halfWidth(n.treeDepth);
          const dx: number = (n.x ?? 0) - W / 2;
          if (Math.abs(dx) > hw) n.vx = (n.vx ?? 0) - (dx - Math.sign(dx) * hw) * 0.15 * alpha;
        }
      })
      .alphaDecay(0.02)
      .velocityDecay(0.3)
      .on('tick', draw);

    function find(mx: number, my: number): FunnelNode | null {
      let best: FunnelNode | null = null;
      // the hit radius stays 8 screen px at any scale
      let bestD: number = 8 / scale;
      for (const n of nodes) {
        const d: number = Math.hypot((n.x ?? 0) - mx, (n.y ?? 0) - my);
        if (d < bestD) { best = n; bestD = d; }
      }
      return best;
    }
    const local = (e: PointerEvent): [number, number] => {
      const rect: DOMRect = canvas.getBoundingClientRect();
      return [(e.clientX - rect.left) / scale, (e.clientY - rect.top) / scale];
    };

    function onMove(e: PointerEvent): void {
      const [mx, my]: [number, number] = local(e);
      if (dragged) { dragged.fx = mx; dragged.fy = my; return; }
      const n: FunnelNode | null = find(mx, my);
      hovered = n;
      lit = new Set();
      litLinks = new Set();
      if (n) {
        let cur: string | null = n.id;
        const ancestry: Set<string> = new Set();
        while (cur) { ancestry.add(cur); cur = byId.get(cur)?.treeParent ?? null; }
        ancestry.forEach((id: string): void => { lit.add(id); });
        for (const l of links) {
          const s: FunnelNode = l.source as FunnelNode;
          const t: FunnelNode = l.target as FunnelNode;
          if (s === n || t === n) { lit.add(s.id); lit.add(t.id); litLinks.add(l); }
          if (l.type === 'tree' && ancestry.has(s.id) && ancestry.has(t.id)) litLinks.add(l);
        }
      }
      canvas.style.cursor = n ? 'pointer' : 'default';
      redraw();
    }
    function onDown(e: PointerEvent): void {
      const [mx, my]: [number, number] = local(e);
      const n: FunnelNode | null = find(mx, my);
      if (!n) return;
      dragged = n;
      n.fx = n.x;
      n.fy = n.y;
      canvas.setPointerCapture(e.pointerId);
      sim.alphaTarget(0.3).restart();
    }
    function onUp(): void {
      if (!dragged) return;
      dragged.fx = null;
      dragged.fy = null;
      dragged = null;
      sim.alphaTarget(0);
    }
    function onLeave(): void {
      if (dragged) return;
      hovered = null;
      lit = new Set();
      litLinks = new Set();
      redraw();
    }

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointerleave', onLeave);
    const ro: ResizeObserver = new ResizeObserver((): void => {
      resize();
      draw();
    });
    ro.observe(box);
    // repaint when the theme changes: the toggle sets data-theme, the os sets the scheme
    const retheme = (): void => { palette = readPalette(probe); draw(); };
    const mo: MutationObserver = new MutationObserver(retheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
    const scheme: MediaQueryList = window.matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change', retheme);

    return (): void => {
      sim.stop();
      ro.disconnect();
      mo.disconnect();
      scheme.removeEventListener('change', retheme);
      probe.remove();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  });

  function toggle(which: 'tree' | 'web'): void {
    if (which === 'tree') showTree = !showTree;
    else showWeb = !showWeb;
    redraw();
  }
</script>

<figure class="funnel">
  <div class="funnel-bar">
    <span class="funnel-title">hybrid graph</span>
    <div class="funnel-toggles">
      <button type="button" class="toggle" class:active={showTree} aria-pressed={showTree} on:click={() => toggle('tree')}>Tree</button>
      <button type="button" class="toggle" class:active={showWeb} aria-pressed={showWeb} on:click={() => toggle('web')}>Web</button>
    </div>
  </div>
  <div class="funnel-canvas" bind:this={box}>
    <canvas bind:this={canvas} aria-label="a knowledge tree held in a funnel by depth, with web links across it"></canvas>
  </div>
  <figcaption class="funnel-legend">
    <span><i class="key key-tree"></i>tree: the hierarchy from index files</span>
    <span><i class="key key-web"></i>web: wikirefs between notes</span>
    <span><i class="key key-orphan"></i>orphans: linked, outside the tree</span>
    <span><i class="key key-isolate"></i>isolates: no links yet</span>
  </figcaption>
</figure>

<style>
  .funnel {
    margin: 1.5rem 0 0;
    border: 1px solid var(--border-subtle);
    border-radius: 0.875rem;
    background: var(--surface-card);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    overflow: hidden;
  }

  .funnel-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.9rem;
    border-bottom: 1px solid var(--border-subtle);
  }

  .funnel-title {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.75rem;
    color: var(--accent-text-color);
  }

  .funnel-toggles {
    display: flex;
    gap: 0.4rem;
  }

  .toggle {
    padding: 0.15rem 0.6rem;
    border: 1px solid var(--border-subtle);
    border-radius: 999px;
    background: transparent;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.72rem;
    color: var(--accent-text-color);
    cursor: pointer;
  }

  .toggle.active {
    border-color: var(--graph-root, var(--external-link-color));
    color: var(--graph-root, var(--external-link-color));
  }

  /* the box keeps the layout space's proportions */
  .funnel-canvas {
    position: relative;
    width: 100%;
    aspect-ratio: 1100 / 500;
  }

  .funnel-canvas canvas {
    display: block;
    touch-action: pan-y;
  }

  .funnel-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1.25rem;
    padding: 0.6rem 0.9rem;
    border-top: 1px solid var(--border-subtle);
    font-size: 0.75rem;
    color: var(--accent-text-color);
  }

  .funnel-legend span {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
  }

  .key {
    display: inline-block;
  }

  .key-tree {
    width: 1.25rem;
    height: 2px;
    background: linear-gradient(90deg, var(--graph-root, var(--external-link-color)), var(--graph-deep, var(--leaf)));
  }

  .key-web {
    width: 1.25rem;
    height: 1px;
    background: repeating-linear-gradient(90deg, var(--graph-loose, var(--accent-text-color)) 0 3px, transparent 3px 7px);
  }

  .key-orphan,
  .key-isolate {
    border-radius: 50%;
  }

  .key-orphan {
    width: 0.5rem;
    height: 0.5rem;
    background: var(--graph-loose, var(--accent-text-color));
    opacity: 0.8;
  }

  .key-isolate {
    width: 0.5rem;
    height: 0.5rem;
    border: 1.2px solid var(--graph-loose, var(--accent-text-color));
    box-sizing: border-box;
  }
</style>
