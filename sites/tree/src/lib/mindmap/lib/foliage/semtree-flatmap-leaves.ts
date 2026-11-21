// copied from memory-den src/den/lib/foliage/semtree-flatmap-leaves.ts
/**
 * THE 2D MAP's LEAVES (feat_flat-2d-drawing): each species' leaf as a flat
 * silhouette, a path in the leaf's own unit frame (its base at (0, 0), its
 * tip at (0, 1), y up, at most 0.45 to a side), so a canvas (Path2D) or an
 * SVG <path> draws it the same. Absolute M, L, C, Q and Z only. A shape may
 * carry an ACCENT (a blossom's heart, a crystal's facet, a flame's core, a
 * block's lit face), drawn over it in its leaf colour mixed toward `to`, and
 * a VEIN (a midrib line, drawn close up).
 *
 * Pure data: no three.js, no DOM.
 */
import type { DemoLeaf } from './semtree-demo';
import { FLAT } from './semtree-flatmap';

export interface FlatLeafShape {
  d: string;
  accent?: string;
  /** the accent's colour: the leaf's, mixed `t` toward `to` */
  accentMix?: { to: number; t: number };
  vein?: boolean;
  /** the least scale (px per leaf length) it is drawn as itself at; a dot
      under it (a thin silhouette's strokes would be under a pixel) */
  minPx?: number;
}

const f = (n: number): string => (Math.abs(n) < 5e-4 ? '0' : n.toFixed(3).replace(/\.?0+$/, ''));
/** a closed circle of four cubics */
function circle(cx: number, cy: number, r: number): string {
  const k: number = 0.5523 * r;
  return `M${f(cx)} ${f(cy - r)} C${f(cx + k)} ${f(cy - r)} ${f(cx + r)} ${f(cy - k)} ${f(cx + r)} ${f(cy)} C${f(cx + r)} ${f(cy + k)} ${f(cx + k)} ${f(cy + r)} ${f(cx)} ${f(cy + r)} C${f(cx - k)} ${f(cy + r)} ${f(cx - r)} ${f(cy + k)} ${f(cx - r)} ${f(cy)} C${f(cx - r)} ${f(cy - k)} ${f(cx - k)} ${f(cy - r)} ${f(cx)} ${f(cy - r)} Z`;
}
/** n petals round (cx, cy), each `r` long and `w` wide at its widest, the first straight up; `notch` cuts its tip (a cherry's) */
function petals(cx: number, cy: number, n: number, r: number, w: number, notch: boolean): string {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const a: number = Math.PI / 2 + (2 * Math.PI * i) / n;
    const P = (u: number, v: number): string => `${f(cx + Math.cos(a) * u - Math.sin(a) * v)} ${f(cy + Math.sin(a) * u + Math.cos(a) * v)}`;
    const tip: string = notch ? ` L${P(r * 0.88, 0)} L${P(r, -w * 0.25)}` : '';
    out.push(`M${P(0, 0)} C${P(r * 0.35, w * 0.9)} ${P(r * 0.95, w)} ${P(r, notch ? w * 0.25 : 0)}${tip} C${P(r * 0.95, -w)} ${P(r * 0.35, -w * 0.9)} ${P(0, 0)} Z`);
  }
  return out.join(' ');
}
/** a polygon, its right side given bottom up, mirrored for its left */
function mirrored(right: Array<[number, number]>): string {
  const pts: Array<[number, number]> = [...right, ...[...right].reverse().slice(1).map(([x, y]): [number, number] => [-x, y])];
  return `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')} Z`;
}

export const FLAT_LEAVES: Record<DemoLeaf, FlatLeafShape> = {
  /** a beech's: an almond, its midrib */
  ovate: { d: 'M0 0 C0.3 0.18 0.34 0.62 0 1 C-0.34 0.62 -0.3 0.18 0 0 Z', vein: true },
  /** a maple's: five pointed lobes */
  lobed: {
    d: mirrored([[0, 0.06], [0.1, 0.2], [0.34, 0.14], [0.28, 0.34], [0.44, 0.48], [0.25, 0.54], [0.3, 0.78], [0.11, 0.67], [0, 1]]),
    vein: true,
  },
  /** a fir's: a fan of three needles */
  needle: { d: 'M0 0 Q0.06 0.5 0 1 Q-0.06 0.5 0 0 Z M0 0 Q0.23 0.41 0.33 0.86 Q0.12 0.48 0 0 Z M0 0 Q-0.12 0.48 -0.33 0.86 Q-0.23 0.41 0 0 Z', minPx: 11 },
  /** a juniper's or a silver dollar's: a round coin on a short stalk */
  coin: { d: `${circle(0, 0.58, 0.34)} M0.03 0 L0.03 0.26 L-0.03 0.26 L-0.03 0 Z` },
  /** a crystal: a six sided shard, one facet lit */
  crystal: { d: 'M0 0 L0.22 0.22 L0.18 0.78 L0 1 L-0.18 0.78 L-0.22 0.22 Z', accent: 'M0 0.06 L0.12 0.24 L0.08 0.78 L0 0.9 Z', accentMix: { to: 0xffffff, t: 0.35 } },
  /** a cherry's: a five petalled blossom, notched, its heart deeper */
  petal: { d: petals(0, 0.55, 5, 0.4, 0.17, true), accent: circle(0, 0.55, 0.08), accentMix: { to: 0xc0305a, t: 0.55 } },
  /** a palm's: a frond of leaflets off its rib */
  leaflet: {
    minPx: 10,
    d: mirrored([[0.025, 0], [0.04, 0.12], [0.3, 0.2], [0.07, 0.27], [0.33, 0.4], [0.07, 0.46], [0.3, 0.6], [0.06, 0.65], [0.22, 0.8], [0.03, 0.85], [0, 1]]),
  },
  /** a philodendron's: a heart, lobed at its stalk, pointed at its tip */
  heart: { d: 'M0 0.12 C0.12 -0.02 0.42 0.04 0.4 0.34 C0.38 0.6 0.14 0.8 0 1 C-0.14 0.8 -0.38 0.6 -0.4 0.34 C-0.42 0.04 -0.12 -0.02 0 0.12 Z', vein: true },
  /** an ember: a flame, its core bright */
  ember: {
    d: 'M0 0 C0.3 0.05 0.36 0.4 0.16 0.62 C0.22 0.48 0.12 0.42 0.1 0.52 C0.1 0.72 0 0.82 0 1 C-0.2 0.8 -0.36 0.6 -0.3 0.34 C-0.26 0.14 -0.14 0.02 0 0 Z',
    accent: 'M0 0.06 C0.16 0.1 0.18 0.34 0.04 0.5 C-0.1 0.4 -0.14 0.2 0 0.06 Z', accentMix: { to: 0xfff2b0, t: 0.6 },
  },
  /** a puff: a cloud of three rounds */
  puff: { d: `${circle(0, 0.66, 0.26)} ${circle(-0.19, 0.42, 0.2)} ${circle(0.19, 0.42, 0.2)}` },
  /** a daisy's: ten rays round a golden heart */
  ray: { minPx: 10, d: petals(0, 0.55, 10, 0.42, 0.065, false), accent: circle(0, 0.55, 0.11), accentMix: { to: 0xf2b928, t: 0.85 } },
  /** a voxel: a flat block, its top face lit */
  cube: { d: 'M-0.3 0.18 L0.3 0.18 L0.3 0.82 L-0.3 0.82 Z', accent: 'M-0.3 0.66 L0.3 0.66 L0.3 0.82 L-0.3 0.82 Z', accentMix: { to: 0xffffff, t: 0.3 } },
};

/** the least scale (px per leaf length) a species' leaf is drawn as itself at */
export function flatLeafPx(kind: DemoLeaf): number {
  return Math.max(FLAT.lod.leafShape, FLAT_LEAVES[kind]?.minPx ?? 0);
}
