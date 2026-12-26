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
    forceCollide,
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
  let setMode: (m: 'tree' | 'web' | 'hybrid' | 'none', tree: boolean, web: boolean) => void = () => {};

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

  // the toggles pick the layout, as treehouze-viz's graph kinds do: tree alone is
  // the layered tree, web alone is the clustered web, both is the hybrid funnel,
  // and neither leaves every note an isolate, pulled together by gravity
  type Mode = 'tree' | 'web' | 'hybrid' | 'none';
  type Positions = Map<string, [number, number]>;

  const MODE_TITLE: Record<Mode, string> = { tree: 'tree graph', web: 'web graph', hybrid: 'hybrid graph', none: 'no links' };
  // a morph runs in two beats: the links that change fade in or out where the
  // nodes stand, then the nodes move. Toward more hierarchy the graph grows,
  // root first and then each depth; toward less it falls, crumbling and landing
  const LINK_MS: number = 500;
  const MOVE_MS: number = 1300;
  // how much of the move the last nodes wait before they start
  const MOVE_STAGGER: number = 0.35;
  const HIERARCHY: Record<Mode, number> = { none: -1, web: 0, hybrid: 1, tree: 2 };

  function modeOf(tree: boolean, web: boolean): Mode {
    if (tree && web) return 'hybrid';
    if (tree) return 'tree';
    if (web) return 'web';
    return 'none';
  }

  type Role = 'tree' | 'orphan' | 'isolate';

  /** what a node reads as under the links a mode shows: in the tree, linked
   *  only outside it (an orphan), or with no shown links at all (an isolate) */
  function roleIn(n: FunnelNode, m: Mode): Role {
    const inTree: boolean = !n.isOrphan && !n.isIsolate;
    const hasWeb: boolean = n.webLinkCount > 0;
    if (m === 'hybrid') return inTree ? 'tree' : hasWeb ? 'orphan' : 'isolate';
    if (m === 'tree') return inTree ? 'tree' : 'isolate';
    if (m === 'web') return hasWeb ? 'orphan' : 'isolate';
    return 'isolate';
  }

  /** a node's dot radius in layout units, before hover or screen scaling */
  function nodeRadius(n: FunnelNode): number {
    if (n.treeDepth === 0) return 6;
    if (n.isIsolate || n.isOrphan) return 2.5;
    return 2 + Math.min(n.webLinkCount * 0.3, 3);
  }
  // the gap gravity leaves between unlinked nodes, scaled by their size
  const collideRadius = (n: FunnelNode): number => nodeRadius(n) * 1.6 + 2;

  let mode: Mode = 'hybrid';

  const nodeId = (e: string | FunnelNode): string => (typeof e === 'object' ? e.id : e);
  const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  // springs a little past the end and settles back, like a shoot straightening
  const easeOutBack = (t: number): number => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
  // drops with gravity and bounces as it lands
  function easeOutBounce(t: number): number {
    const n: number = 7.5625;
    const d: number = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  }

  /** runs a stopped simulation until it would have cooled on its own */
  function settle(sim: Simulation<FunnelNode, FunnelLink>): void {
    sim.stop();
    const ticks: number = Math.ceil(Math.log(sim.alphaMin()) / Math.log(1 - sim.alphaDecay()));
    for (let i: number = 0; i < ticks; i++) sim.tick();
  }

  /** copies the nodes and links so a layout can run without moving the live ones */
  function cloneGraph(nodes: FunnelNode[], links: FunnelLink[]): { nodes: FunnelNode[]; links: FunnelLink[] } {
    return {
      nodes: nodes.map((n: FunnelNode): FunnelNode => ({ ...n, vx: 0, vy: 0, fx: null, fy: null })),
      links: links.map((l: FunnelLink): FunnelLink => ({ source: nodeId(l.source), target: nodeId(l.target), type: l.type })),
    };
  }

  function positionsOf(nodes: FunnelNode[]): Positions {
    return new Map(nodes.map((n: FunnelNode): [string, [number, number]] => [n.id, [n.x ?? 0, n.y ?? 0]]));
  }

  /** centers positions in the box; grow lets a small layout scale up to fill it */
  function fit(pos: Positions, grow: boolean): Positions {
    const pad: number = 24;
    let minX: number = Infinity, maxX: number = -Infinity, minY: number = Infinity, maxY: number = -Infinity;
    for (const [x, y] of pos.values()) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    const fitScale: number = Math.min((VW - 2 * pad) / Math.max(maxX - minX, 1), (VH - 2 * pad) / Math.max(maxY - minY, 1));
    const s: number = grow ? fitScale : Math.min(1, fitScale);
    const cx: number = (minX + maxX) / 2;
    const cy: number = (minY + maxY) / 2;
    const out: Positions = new Map();
    for (const [id, [x, y]] of pos) out.set(id, [VW / 2 + (x - cx) * s, VH / 2 + (y - cy) * s]);
    return out;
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
    const reduceMotion: boolean = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    /** screen px per layout unit */
    let scale: number = 1;
    let hovered: FunnelNode | null = null;
    let lit: Set<string> = new Set();
    let litLinks: Set<FunnelLink> = new Set();
    let dragged: FunnelNode | null = null;
    // link visibility by type, eased during a morph so links fade rather than pop
    let treeAlpha: number = 1;
    let webAlpha: number = 1;
    // how far each node is drawn as an orphan or an isolate (0 to 1 each, the
    // rest is its tree colour), eased during a morph like the links
    const orphanMix: Map<string, number> = new Map();
    const isolateMix: Map<string, number> = new Map();
    for (const n of nodes) {
      const role: Role = roleIn(n, 'hybrid');
      orphanMix.set(n.id, role === 'orphan' ? 1 : 0);
      isolateMix.set(n.id, role === 'isolate' ? 1 : 0);
    }
    let morphFrame: number = 0;
    const layouts: Map<Mode, Positions> = new Map();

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

    function seedFunnel(graph: FunnelNode[], rand: () => number): void {
      const ids: Map<string, FunnelNode> = new Map(graph.map((n: FunnelNode): [string, FunnelNode] => [n.id, n]));
      for (const n of graph) {
        const parent: FunnelNode | undefined = n.treeParent ? ids.get(n.treeParent) : undefined;
        n.x = parent ? (parent.x ?? W / 2) + (rand() - 0.5) * 30 : W / 2 + (n.treeDepth > 0 ? (rand() - 0.5) * halfWidth(n.treeDepth) * 1.5 : 0);
        n.y = (n.treeDepth + 1) * band;
      }
    }

    // hybrid: the tree held in a funnel by depth, web links pulling gently across it
    function hybridSim(graph: FunnelNode[], graphLinks: FunnelLink[]): Simulation<FunnelNode, FunnelLink> {
      return forceSimulation<FunnelNode>(graph)
        .force('link', forceLink<FunnelNode, FunnelLink>(graphLinks).id((d: FunnelNode): string => d.id)
          .distance((l: FunnelLink): number => (l.type === 'tree' ? band * 0.7 : band * 1.5))
          .strength((l: FunnelLink): number => (l.type === 'tree' ? 0.7 : 0.15)))
        .force('charge', forceManyBody<FunnelNode>().strength(-25))
        .force('x', forceX<FunnelNode>(W / 2).strength(0.03))
        .force('y', forceY<FunnelNode>((d: FunnelNode): number => (d.treeDepth + 1) * band).strength(0.85))
        .force('funnel', (alpha: number): void => {
          for (const n of graph) {
            const hw: number = halfWidth(n.treeDepth);
            const dx: number = (n.x ?? 0) - W / 2;
            if (Math.abs(dx) > hw) n.vx = (n.vx ?? 0) - (dx - Math.sign(dx) * hw) * 0.15 * alpha;
          }
        })
        .alphaDecay(0.02)
        .velocityDecay(0.3);
    }

    // tree: one row per depth with a little sibling jitter, everything outside
    // the tree parked on a row below the leaves (treehouze-viz's treeLayout)
    function treeLayout(): Positions {
      const graph: { nodes: FunnelNode[]; links: FunnelLink[] } = cloneGraph(nodes, links);
      seedFunnel(graph.nodes, seeded(11));
      const siblings: Map<string, string[]> = new Map();
      for (const n of graph.nodes) {
        if (n.treeParent) siblings.set(n.treeParent, [...(siblings.get(n.treeParent) ?? []), n.id]);
      }
      const jitter: Map<string, number> = new Map();
      for (const ids of siblings.values()) {
        if (ids.length <= 1) continue;
        ids.forEach((id: string, i: number): void => {
          jitter.set(id, (i % 2 === 0 ? 1 : -1) * (Math.ceil(i / 2) / ids.length) * band * 0.3);
        });
      }
      const parkedRow: number = (MAX_DEPTH + 2) * band;
      for (const n of graph.nodes) {
        const inTree: boolean = !n.isOrphan && !n.isIsolate;
        n.fy = inTree ? (n.treeDepth + 1) * band + (jitter.get(n.id) ?? 0) : parkedRow;
        n.y = n.fy;
      }
      const treeLinks: FunnelLink[] = graph.links.filter((l: FunnelLink): boolean => l.type === 'tree');
      settle(forceSimulation<FunnelNode>(graph.nodes)
        .force('link', forceLink<FunnelNode, FunnelLink>(treeLinks).id((d: FunnelNode): string => d.id).distance(band * 0.7))
        .force('charge', forceManyBody<FunnelNode>().strength(-30))
        .force('x', forceX<FunnelNode>(W / 2).strength(0.02)));
      return fit(positionsOf(graph.nodes), false);
    }

    // web: short stiff links ball each community up, bounded repulsion pushes
    // the knots apart, and unlinked nodes ring the outside (treehouze-viz's webLayout)
    function webLayout(): Positions {
      const graph: { nodes: FunnelNode[]; links: FunnelLink[] } = cloneGraph(nodes, links);
      const webLinks: FunnelLink[] = graph.links.filter((l: FunnelLink): boolean => l.type === 'web');
      const rand: () => number = seeded(13);
      for (const n of graph.nodes) {
        const a: number = rand() * Math.PI * 2;
        const r: number = Math.sqrt(rand()) * 300;
        n.x = Math.cos(a) * r;
        n.y = Math.sin(a) * r;
      }
      const linked: Set<string> = new Set();
      for (const l of webLinks) { linked.add(nodeId(l.source)); linked.add(nodeId(l.target)); }
      const grav = (n: FunnelNode): number => (linked.has(n.id) ? 0.0015 : 0);
      settle(forceSimulation<FunnelNode>(graph.nodes)
        .force('charge', forceManyBody<FunnelNode>().strength(-170).distanceMax(480).theta(0.9))
        .force('link', forceLink<FunnelNode, FunnelLink>(webLinks).id((d: FunnelNode): string => d.id).distance(20).strength(0.5))
        .force('collide', forceCollide<FunnelNode>(9).strength(0.9))
        .force('x', forceX<FunnelNode>(0).strength(grav))
        .force('y', forceY<FunnelNode>(0).strength(grav))
        .force('ring', (alpha: number): void => {
          let maxR: number = 0;
          for (const n of graph.nodes) {
            if (linked.has(n.id)) maxR = Math.max(maxR, Math.hypot(n.x ?? 0, n.y ?? 0));
          }
          const ringR: number = Math.max(maxR * 1.12 + 45, 80);
          const k: number = 0.35 * alpha + 0.04;
          for (const n of graph.nodes) {
            if (linked.has(n.id)) continue;
            const ang: number = Math.atan2(n.y ?? 0, n.x ?? 0);
            n.vx = (n.vx ?? 0) + (ringR * Math.cos(ang) - (n.x ?? 0)) * k;
            n.vy = (n.vy ?? 0) + (ringR * Math.sin(ang) - (n.y ?? 0)) * k;
          }
        })
        .velocityDecay(0.4));
      // small linked pairs drift far from the knot and would shrink the fitted
      // picture, so the ring sits just past most of the knot and anything beyond
      // it comes in to the ring's inner edge; unlinked nodes sit on the ring
      const radii: number[] = graph.nodes
        .filter((n: FunnelNode): boolean => linked.has(n.id))
        .map((n: FunnelNode): number => Math.hypot(n.x ?? 0, n.y ?? 0))
        .sort((a: number, b: number): number => a - b);
      const knotR: number = radii[Math.floor(radii.length * 0.97)] ?? 0;
      const ringR: number = knotR * 1.12 + 45;
      for (const n of graph.nodes) {
        const r: number = Math.hypot(n.x ?? 0, n.y ?? 0);
        const to: number = linked.has(n.id) ? Math.min(r, knotR * 1.05) : ringR;
        if (r === 0 || to === r) continue;
        n.x = ((n.x ?? 0) / r) * to;
        n.y = ((n.y ?? 0) / r) * to;
      }
      return fit(positionsOf(graph.nodes), true);
    }

    function hybridLayout(): Positions {
      const graph: { nodes: FunnelNode[]; links: FunnelLink[] } = cloneGraph(nodes, links);
      seedFunnel(graph.nodes, seeded(11));
      settle(hybridSim(graph.nodes, graph.links));
      return positionsOf(graph.nodes);
    }

    // none: no links left, so gravity draws every node to the center and each
    // keeps a gap set by its size
    function noneLayout(): Positions {
      const graph: { nodes: FunnelNode[]; links: FunnelLink[] } = cloneGraph(nodes, links);
      seedFunnel(graph.nodes, seeded(11));
      settle(forceSimulation<FunnelNode>(graph.nodes)
        .force('x', forceX<FunnelNode>(W / 2).strength(0.06))
        .force('y', forceY<FunnelNode>(H / 2).strength(0.06))
        .force('collide', forceCollide<FunnelNode>(collideRadius).strength(1)));
      return fit(positionsOf(graph.nodes), false);
    }

    function layout(m: Mode): Positions {
      const cached: Positions | undefined = layouts.get(m);
      if (cached) return cached;
      const pos: Positions = m === 'tree' ? treeLayout()
        : m === 'web' ? webLayout()
          : m === 'none' ? noneLayout()
            : hybridLayout();
      layouts.set(m, pos);
      return pos;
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
        const shown: number = tree ? treeAlpha : webAlpha;
        if (shown <= 0) continue;
        const hl: boolean = litLinks.has(l);
        const dim: boolean = hovered !== null && !hl;
        ctx.beginPath();
        if (tree) {
          ctx.setLineDash([]);
          ctx.moveTo(s.x ?? 0, s.y ?? 0);
          ctx.lineTo(t.x ?? 0, t.y ?? 0);
          ctx.strokeStyle = dim ? rgba(palette.loose, 0.1 * shown) : rgba(depthRgb(Math.min(s.treeDepth, t.treeDepth)), (hl ? 0.9 : 0.4) * shown);
          ctx.lineWidth = (hl ? 1.8 : 1) * ink;
        } else {
          const fade: number = Math.max(0.08, 0.45 - Math.abs(s.treeDepth - t.treeDepth) * 0.06);
          ctx.setLineDash([2, 4]);
          ctx.moveTo(s.x ?? 0, s.y ?? 0);
          const mx: number = ((s.x ?? 0) + (t.x ?? 0)) / 2 + ((s.y ?? 0) - (t.y ?? 0)) * 0.1;
          const my: number = ((s.y ?? 0) + (t.y ?? 0)) / 2 + ((t.x ?? 0) - (s.x ?? 0)) * 0.1;
          ctx.quadraticCurveTo(mx, my, t.x ?? 0, t.y ?? 0);
          ctx.strokeStyle = rgba(palette.loose, (dim ? 0.05 : hl ? Math.min(fade * 2, 0.85) : fade) * shown);
          ctx.lineWidth = (hl ? 1 : 0.6) * ink;
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      for (const n of nodes) {
        const root: boolean = n.treeDepth === 0;
        const hov: boolean = hovered === n;
        const dim: boolean = hovered !== null && !hov && !lit.has(n.id);
        const base: number = nodeRadius(n);
        const r: number = (hov ? base * 1.5 : base) * ink;
        const ring: number = isolateMix.get(n.id) ?? 0;
        const orphan: number = orphanMix.get(n.id) ?? 0;
        if ((root || hov) && ring < 1) {
          const g: CanvasGradient = ctx.createRadialGradient(n.x ?? 0, n.y ?? 0, r, n.x ?? 0, n.y ?? 0, r * 4);
          const glow: Rgb = mix(depthRgb(n.treeDepth), palette.loose, orphan);
          g.addColorStop(0, rgba(glow, 0.4 * (1 - ring)));
          g.addColorStop(1, rgba(glow, 0));
          ctx.beginPath();
          ctx.fillStyle = g;
          ctx.arc(n.x ?? 0, n.y ?? 0, r * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(n.x ?? 0, n.y ?? 0, r, 0, Math.PI * 2);
        // isolates: hollow rings, nothing attached
        if (ring > 0) {
          ctx.strokeStyle = rgba(palette.loose, (dim ? 0.3 : 0.8) * ring);
          ctx.lineWidth = 1.2 * ink;
          ctx.stroke();
        }
        if (ring < 1) {
          ctx.fillStyle = dim ? rgba(palette.loose, 0.3 * (1 - ring))
            : rgba(mix(depthRgb(n.treeDepth), palette.loose, orphan), (1 - orphan * 0.2) * (1 - ring));
          ctx.fill();
        }
      }
    }

    // first paint: the hybrid settles live, from the same seed its cached layout uses
    seedFunnel(nodes, seeded(11));
    const sim: Simulation<FunnelNode, FunnelLink> = hybridSim(nodes, links).on('tick', draw);
    redraw = (): void => { if (morphFrame === 0 && sim.alpha() < 0.05) draw(); };

    // after a morph the live forces hold each node to its spot in the layout, so
    // a dragged node springs back and its visible neighbours follow it a little
    function holdLayout(pos: Positions, m: Mode): void {
      const at = (n: FunnelNode): [number, number] => pos.get(n.id) ?? [n.x ?? 0, n.y ?? 0];
      const span = (l: FunnelLink): number => {
        const [sx, sy]: [number, number] = at(l.source as FunnelNode);
        const [tx, ty]: [number, number] = at(l.target as FunnelNode);
        return Math.hypot(tx - sx, ty - sy);
      };
      const held = (l: FunnelLink): boolean => m === 'hybrid' || l.type === m;
      sim
        .force('funnel', null)
        .force('charge', null)
        .force('x', forceX<FunnelNode>((n: FunnelNode): number => at(n)[0]).strength(0.12))
        .force('y', forceY<FunnelNode>((n: FunnelNode): number => at(n)[1]).strength(0.12))
        .force('link', forceLink<FunnelNode, FunnelLink>(links).id((d: FunnelNode): string => d.id)
          .distance(span)
          .strength((l: FunnelLink): number => (held(l) ? 0.3 : 0)))
        .force('collide', m === 'none' ? forceCollide<FunnelNode>(collideRadius) : null);
    }

    // the layout on screen, so a morph knows whether it grows or falls
    let shown: Mode = 'hybrid';
    // a fixed shuffle so a fall crumbles in the same order every time
    const crumble: Map<string, number> = ((): Map<string, number> => {
      const rand: () => number = seeded(17);
      return new Map(nodes.map((n: FunnelNode): [string, number] => [n.id, rand()]));
    })();

    function morph(m: Mode, tree: boolean, web: boolean): void {
      sim.stop();
      sim.alpha(0);
      cancelAnimationFrame(morphFrame);
      const target: Positions = layout(m);
      const from: Positions = positionsOf(nodes);
      const grows: boolean = HIERARCHY[m] > HIERARCHY[shown];
      const falls: boolean = HIERARCHY[m] < HIERARCHY[shown];
      shown = m;
      const fromTree: number = treeAlpha;
      const fromWeb: number = webAlpha;
      const toTree: number = tree ? 1 : 0;
      const toWeb: number = web ? 1 : 0;
      const fromOrphan: Map<string, number> = new Map(orphanMix);
      const fromIsolate: Map<string, number> = new Map(isolateMix);
      const toRole: Map<string, Role> = new Map(nodes.map((n: FunnelNode): [string, Role] => [n.id, roleIn(n, m)]));
      const linkMs: number = reduceMotion ? 0 : LINK_MS;
      const moveMs: number = reduceMotion ? 0 : MOVE_MS;
      const start: number = performance.now();
      const progress = (elapsed: number, ms: number): number => (ms === 0 ? 1 : Math.min(1, Math.max(0, elapsed / ms)));
      const step = (now: number): void => {
        const fade: number = easeInOut(progress(now - start, linkMs));
        treeAlpha = fromTree + (toTree - fromTree) * fade;
        webAlpha = fromWeb + (toWeb - fromWeb) * fade;
        for (const n of nodes) {
          const role: Role | undefined = toRole.get(n.id);
          const o0: number = fromOrphan.get(n.id) ?? 0;
          const i0: number = fromIsolate.get(n.id) ?? 0;
          orphanMix.set(n.id, o0 + ((role === 'orphan' ? 1 : 0) - o0) * fade);
          isolateMix.set(n.id, i0 + ((role === 'isolate' ? 1 : 0) - i0) * fade);
        }
        const t: number = progress(now - start - linkMs, moveMs);
        for (const n of nodes) {
          const [x0, y0]: [number, number] = from.get(n.id) ?? [n.x ?? 0, n.y ?? 0];
          const [x1, y1]: [number, number] = target.get(n.id) ?? [x0, y0];
          const order: number = grows
            ? Math.min(n.treeDepth, MAX_DEPTH + 2) / (MAX_DEPTH + 2)
            : falls ? (crumble.get(n.id) ?? 0) : 0;
          const local: number = Math.min(1, Math.max(0, (t - order * MOVE_STAGGER) / (1 - MOVE_STAGGER)));
          const ex: number = grows ? easeOutBack(local) : easeInOut(local);
          const ey: number = grows ? easeOutBack(local)
            : falls && y1 > y0 ? easeOutBounce(local)
              : easeInOut(local);
          n.x = x0 + (x1 - x0) * ex;
          n.y = y0 + (y1 - y0) * ey;
          n.vx = 0;
          n.vy = 0;
        }
        draw();
        if (now - start < linkMs + moveMs) {
          morphFrame = requestAnimationFrame(step);
          return;
        }
        morphFrame = 0;
        holdLayout(target, m);
      };
      morphFrame = requestAnimationFrame(step);
    }
    setMode = morph;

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
      if (morphFrame !== 0) return;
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
      cancelAnimationFrame(morphFrame);
      setMode = (): void => {};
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
    mode = modeOf(showTree, showWeb);
    setMode(mode, showTree, showWeb);
  }
</script>

<figure class="funnel">
  <div class="funnel-bar">
    <span class="funnel-title">{MODE_TITLE[mode]}</span>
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
