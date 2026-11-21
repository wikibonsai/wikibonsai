// trimmed copy of memory-den src/den/lib/skins/textures.ts: blockFace and the helpers it paints with
import * as THREE from 'three';
import { shared } from '../scene/dispose';

const texCache: Map<string, THREE.CanvasTexture> = new Map();

export function makeTex(key: string, size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const hit: THREE.CanvasTexture | undefined = texCache.get(key);
  if (hit) { return hit; }
  const canvas: HTMLCanvasElement = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx: CanvasRenderingContext2D = canvas.getContext('2d') as CanvasRenderingContext2D;
  draw(ctx, size);
  const tex: THREE.CanvasTexture = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, shared(tex));
  return tex;
}

/** deterministic pseudo-random (skins must render identically every time) */
export function prng(seed: number): () => number {
  let s: number = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/** one painted block face at (x, y, w, h): a flat fill, a soft bevel (light
    along its top and left, shade along its bottom and right), a seam round
    it, and a few chalky dabs, so a wall of them reads hand painted, never
    pixel gritty. `rnd` draws the dabs; `seam` is the gap's color */
export function paintedBlock(ctx: CanvasRenderingContext2D, rnd: () => number, x: number, y: number, w: number, h: number, fill: string, seam: string, bevel: number, light: number, dark: number): void {
  const inset: number = Math.max(1, Math.min(w, h) * 0.035);
  ctx.fillStyle = seam;
  ctx.fillRect(x, y, w, h);
  const bx: number = x + inset, by: number = y + inset, bw: number = w - inset * 2, bh: number = h - inset * 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, Math.min(bw, bh) * 0.08);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.clip();
  // a few chalky dabs, the brush not quite even
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = 0.025 + rnd() * 0.035;
    ctx.fillStyle = rnd() > 0.5 ? '#ffffff' : '#000000';
    ctx.beginPath();
    ctx.ellipse(bx + rnd() * bw, by + rnd() * bh, bw * (0.12 + rnd() * 0.2), bh * (0.08 + rnd() * 0.14), rnd() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const d: number = Math.min(bw, bh) * bevel;
  const band = (x0: number, y0: number, x1: number, y1: number, c: string, a: number): void => {
    const g: CanvasGradient = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(${c}, ${a})`);
    g.addColorStop(1, `rgba(${c}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(bx, by, bw, bh);
  };
  band(bx, by, bx, by + d, '255, 255, 255', light);
  band(bx, by, bx + d, by, '255, 255, 255', light * 0.55);
  band(bx, by + bh, bx, by + bh - d, '30, 20, 30', dark);
  band(bx + bw, by, bx + bw - d, by, '30, 20, 30', dark * 0.6);
  ctx.restore();
}

/** a tiling grid of painted blocks, `cols` across and down, each face a tone
    drawn from `tones` by seed (an exterior wall or roof of blocks; the voxel

/** ONE block face, near white, for geometry that carries its own color in
    its vertices (the voxel world's terraces, trees and props): the seam, the
    bevel and the dabs multiply over the vertex color, one tile a block */
export function blockFace(): THREE.Texture {
  return makeTex('voxel-block-face', 128, (ctx: CanvasRenderingContext2D, s: number): void => {
    const rnd: () => number = prng(917);
    paintedBlock(ctx, rnd, 0, 0, s, s, '#ffffff', '#c9c4bd', 0.14, 0.2, 0.26);
  });
}
