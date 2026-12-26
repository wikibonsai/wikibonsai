<script lang='ts'>
  // the graph's 3d dim as treehouze-viz draws it (treehouze-viz render/clay3d.js, render/stripes
  // hybridLinkStyle3D, graph/camera.js), over the real per-kind 3d layouts in app-graph.ts:
  //   camera: fov 50, framed per kind as camera.js does, drag to orbit
  //   nodes: flat (unlit) spheres, radius 6, color x 0.75 at 0.9 alpha, a tilted torus band
  //   current node: radius x 1.6, lightened, bloom glow
  //   fam links: solid, width 1, link color at 0x88 alpha
  //   ref links: dashed [2, 4], curvature 0.25 turned 90 degrees, 0x66 alpha, 4 particles each
  //   labels: none at rest (treehouze-viz's 0.08-alpha css2d labels do not show at the framed zoom)
  // drawn on a canvas each frame (treehouze-viz renders webgl), depth sorted far to near.
  import { onMount } from 'svelte';
  import type { VaultNode } from '$lib/data/app-graph';
  import { FAM_LINKS, REF_LINKS, VAULT_NODES } from '$lib/data/app-graph';
  import { NOTE_NAME } from '$lib/data/app-sample';

  type Kind = 'tree' | 'hybrid' | 'web';

  interface Vec {
    x: number;
    y: number;
    z: number;
  }

  interface Projected {
    x: number;
    y: number;
    depth: number;
    scale: number;
  }

  interface Link {
    from: string;
    to: string;
    fam: boolean;
  }

  export let kind: Kind = 'hybrid';

  const RADIUS: number = 6;
  const FOV: number = (50 * Math.PI) / 180;
  const CURVATURE: number = 0.25;
  const CURVE_SEGMENTS: number = 10;
  const PARTICLES: number = 4;
  const PARTICLE_SPEED: number = 0.003;
  const AUTO_ORBIT: number = 0.0012;

  let canvas: HTMLCanvasElement;

  // treehouze-viz's FNV-1a + avalanche hash (layouts.js hash01): stable per-node band tilt
  function hash01(text: string): number {
    let h: number = 2166136261;
    for (let i: number = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
    return (h >>> 0) / 4294967295;
  }

  const KEY3: Record<Kind, 'tree3' | 'web3' | 'hybrid3'> = { tree: 'tree3', web: 'web3', hybrid: 'hybrid3' };

  function positions(k: Kind): Map<string, Vec> {
    return new Map(VAULT_NODES.map((n: VaultNode): [string, Vec] => {
      const [x, y, z]: [number, number, number] = n[KEY3[k]];
      return [n.id, { x, y, z }];
    }));
  }

  let pos: Map<string, Vec>;
  $: pos = positions(kind);

  function at(id: string): Vec {
    const p: Vec | undefined = pos.get(id);
    if (!p) throw new Error(`Graph3D: link names unknown node '${id}'`);
    return p;
  }

  interface Framing {
    target: Vec;
    distance: number;
    lift: number;
  }

  // camera framing (camera.js): tree and hybrid look head-on at the centroid x/z and mid
  // height from max(1.2 x height, 400); web looks from a little below, at max(600, 60 sqrt n)
  function framing(k: Kind, p: Map<string, Vec>): Framing {
    const all: Vec[] = [...p.values()];
    const mean = (f: (v: Vec) => number): number => all.reduce((s: number, v: Vec) => s + f(v), 0) / all.length;
    const ys: number[] = all.map((v: Vec) => v.y);
    if (k === 'web') {
      const distance: number = Math.max(600, Math.sqrt(all.length) * 60);
      return { target: { x: mean((v: Vec) => v.x), y: mean((v: Vec) => v.y), z: mean((v: Vec) => v.z) }, distance, lift: -0.2 };
    }
    return {
      target: { x: mean((v: Vec) => v.x), y: (Math.min(...ys) + Math.max(...ys)) / 2, z: mean((v: Vec) => v.z) },
      distance: Math.max((Math.max(...ys) - Math.min(...ys)) * 1.2, 400),
      lift: 0,
    };
  }

  let frame3: Framing;
  $: frame3 = framing(kind, pos);

  let yaw: number = 0;
  let pitch: number = 0;
  let orbiting: boolean = true;

  const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a: Vec, b: Vec): Vec => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
  const norm = (a: Vec): Vec => { const l: number = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
  const add = (a: Vec, b: Vec, k: number = 1): Vec => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });

  interface Camera {
    eye: Vec;
    right: Vec;
    up: Vec;
    forward: Vec;
  }

  function camera(): Camera {
    const { target, distance, lift }: Framing = frame3;
    const eye: Vec = {
      x: target.x + distance * Math.sin(yaw) * Math.cos(pitch),
      y: target.y + distance * (Math.sin(pitch) + lift),
      z: target.z + distance * Math.cos(yaw) * Math.cos(pitch),
    };
    const forward: Vec = norm(sub(target, eye));
    const right: Vec = norm(cross(forward, { x: 0, y: 1, z: 0 }));
    return { eye, right, up: cross(right, forward), forward };
  }

  function project(p: Vec, cam: Camera, w: number, h: number): Projected {
    const d: Vec = sub(p, cam.eye);
    const depth: number = Math.max(dot(d, cam.forward), 1);
    const scale: number = (h / 2) / (depth * Math.tan(FOV / 2));
    return { x: w / 2 + dot(d, cam.right) * scale, y: h / 2 - dot(d, cam.up) * scale, depth, scale };
  }

  // ref links curve out of their plane: three-forcegraph's control point, turned 90 degrees
  function curvePoints(a: Vec, b: Vec): Vec[] {
    const v: Vec = sub(b, a);
    const len: number = Math.hypot(v.x, v.y, v.z);
    let perp: Vec = cross(v, { x: 0, y: 0, z: 1 });
    if (Math.hypot(perp.x, perp.y, perp.z) < 1e-6) perp = { x: 1, y: 0, z: 0 };
    const turned: Vec = norm(cross(norm(v), norm(perp)));
    const cp: Vec = add(add(a, v, 0.5), turned, len * CURVATURE);
    const pts: Vec[] = [];
    for (let i: number = 0; i <= CURVE_SEGMENTS; i++) {
      const t: number = i / CURVE_SEGMENTS;
      const u: number = 1 - t;
      pts.push({
        x: u * u * a.x + 2 * u * t * cp.x + t * t * b.x,
        y: u * u * a.y + 2 * u * t * cp.y + t * t * b.y,
        z: u * u * a.z + 2 * u * t * cp.z + t * t * b.z,
      });
    }
    return pts;
  }

  let links: Link[];
  $: links = [
    ...(kind === 'web' ? [] : FAM_LINKS.map(([from, to]: [string, string]): Link => ({ from, to, fam: true }))),
    ...(kind === 'tree' ? [] : REF_LINKS.map(([from, to]: [string, string]): Link => ({ from, to, fam: false }))),
  ];

  // hex helpers (treehouze-viz util/color.js darken / lighten)
  function rgb(color: string): [number, number, number] {
    const m: RegExpExecArray | null = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color.trim());
    if (!m) throw new Error(`Graph3D: expected a #rrggbb theme color, got '${color}'`);
    return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  }

  function rgba(color: string, alpha: number, scale: number = 1, lighten: number = 0): string {
    const [r, g, b]: [number, number, number] = rgb(color);
    const f = (c: number): number => Math.round(Math.min(255, c * scale + (255 - c * scale) * lighten));
    return `rgba(${f(r)}, ${f(g)}, ${f(b)}, ${alpha})`;
  }

  interface Palette {
    bg: string;
    link: string;
    band: string | null;
    type: Record<string, string>;
  }

  function palette(): Palette {
    const css: CSSStyleDeclaration = getComputedStyle(canvas);
    const v = (name: string): string => css.getPropertyValue(name).trim();
    const band: string = v('--wb-node-band-fixed');
    return {
      bg: v('--wb-editor-content-bg'),
      link: v('--wb-accent-color-light'),
      band: band.startsWith('#') ? band : null,
      type: { index: v('--dt-index'), entry: v('--dt-entry'), book: v('--dt-book'), doc: v('--dt-doc'), zombie: v('--wb-accent-text-color') },
    };
  }

  function draw(frame: number): void {
    const dpr: number = window.devicePixelRatio || 1;
    const w: number = canvas.clientWidth;
    const h: number = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
    if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
    const ctx: CanvasRenderingContext2D | null = canvas.getContext('2d');
    if (!ctx) throw new Error('Graph3D: no 2d canvas context');
    const pal: Palette = palette();
    const cam: Camera = camera();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    // links
    for (const link of links) {
      const a: Vec = at(link.from);
      const b: Vec = at(link.to);
      const curved: boolean = !link.fam && kind === 'hybrid';
      const pts: Projected[] = (curved ? curvePoints(a, b) : [a, b]).map((p: Vec) => project(p, cam, w, h));
      const scale: number = pts[0].scale;
      ctx.beginPath();
      pts.forEach((p: Projected, i: number) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      if (link.fam) {
        ctx.setLineDash([]);
        ctx.lineWidth = Math.max(0.6, scale);
        ctx.strokeStyle = rgba(pal.link, 0x88 / 255);
      } else {
        ctx.setLineDash(curved ? [Math.max(1, 2 * scale), Math.max(2, 4 * scale)] : []);
        ctx.lineWidth = 1;
        ctx.strokeStyle = rgba(pal.link, 0x66 / 255);
      }
      ctx.stroke();
      // directional particles along ref links
      if (!link.fam && frame >= 0) {
        const path: Vec[] = curved ? curvePoints(a, b) : [a, b];
        for (let k: number = 0; k < PARTICLES; k++) {
          const t: number = ((frame * PARTICLE_SPEED) + k / PARTICLES) % 1;
          const seg: number = t * (path.length - 1);
          const i: number = Math.min(Math.floor(seg), path.length - 2);
          const p: Projected = project(add(path[i], sub(path[i + 1], path[i]), seg - i), cam, w, h);
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.5, 0.6 * p.scale), 0, Math.PI * 2);
          ctx.fillStyle = rgba(pal.link, 1, 1, 0.25);
          ctx.fill();
        }
      }
    }
    ctx.setLineDash([]);

    // nodes, far to near
    const drawn: { node: VaultNode; p: Projected }[] = VAULT_NODES
      .map((node: VaultNode) => ({ node, p: project(at(node.id), cam, w, h) }))
      .sort((m: { p: Projected }, n: { p: Projected }) => n.p.depth - m.p.depth);
    for (const { node, p } of drawn) {
      const color: string = pal.type[node.type];
      const current: boolean = node.id === NOTE_NAME;
      const r: number = Math.max(0.8, RADIUS * (current ? 1.6 : 1) * p.scale);
      if (current) {
        const glow: CanvasGradient = ctx.createRadialGradient(p.x, p.y, r * 0.5, p.x, p.y, r * 2.5);
        glow.addColorStop(0, rgba(color, 0.4));
        glow.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // the torus band: a ring tilted by a stable per-node rotation
      const tiltX: number = hash01(node.id + 'bx') * Math.PI * 2;
      const tiltY: number = hash01(node.id + 'by') * Math.PI * 2;
      const normal: Vec = { x: Math.sin(tiltY) * Math.cos(tiltX), y: -Math.sin(tiltX), z: Math.cos(tiltY) * Math.cos(tiltX) };
      const nx: number = dot(normal, cam.right);
      const ny: number = dot(normal, cam.up);
      const nz: number = Math.abs(dot(normal, cam.forward));
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, Math.max(0.2, r * nz), Math.atan2(-ny, nx) + Math.PI / 2, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(0.5, 1.5 * 2 * p.scale);
      ctx.strokeStyle = pal.band ? rgba(pal.band, 0.9) : rgba(color, 0.9, 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = current ? rgba(color, 0.9, 1, 0.3) : rgba(color, 0.9, 0.75);
      ctx.fill();
    }

  }

  // drag to orbit (trackball controls); the slow auto-orbit stops on the first drag
  let dragging: { x: number; y: number } | null = null;

  function down(event: PointerEvent): void {
    dragging = { x: event.clientX, y: event.clientY };
    orbiting = false;
    canvas.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent): void {
    if (!dragging) return;
    yaw -= (event.clientX - dragging.x) * 0.008;
    pitch = Math.max(-1.3, Math.min(1.3, pitch + (event.clientY - dragging.y) * 0.008));
    dragging = { x: event.clientX, y: event.clientY };
  }

  function up(): void {
    dragging = null;
  }

  onMount(() => {
    const reduced: boolean = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      orbiting = false;
      draw(-1);
      // redraw on drag or resize only
      let raf: number = 0;
      const redraw = (): void => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => draw(-1)); };
      canvas.addEventListener('pointermove', redraw);
      window.addEventListener('resize', redraw);
      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointermove', redraw);
        window.removeEventListener('resize', redraw);
      };
    }
    // the orbit loop only runs while the canvas is on screen
    let frame: number = 0;
    let raf: number = 0;
    const loop = (): void => {
      if (orbiting) yaw += AUTO_ORBIT;
      draw(frame++);
      raf = requestAnimationFrame(loop);
    };
    const observer: IntersectionObserver = new IntersectionObserver((entries: IntersectionObserverEntry[]) => {
      cancelAnimationFrame(raf);
      if (entries.some((e: IntersectionObserverEntry) => e.isIntersecting)) raf = requestAnimationFrame(loop);
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  });
</script>

<canvas class="graph3d" bind:this={canvas} aria-label="{kind} graph of the vault in 3d; drag to orbit"
        on:pointerdown={down} on:pointermove={move} on:pointerup={up} on:pointercancel={up}></canvas>

<style>
  .graph3d {
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
    touch-action: pan-y;
  }

  .graph3d:active {
    cursor: grabbing;
  }
</style>
