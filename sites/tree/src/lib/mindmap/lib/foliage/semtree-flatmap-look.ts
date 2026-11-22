// copied from memory-den src/den/lib/foliage/semtree-flatmap-look.ts
/**
 * THE 2D MAP's COLOURS (feat_flat-2d-drawing): a theme's palette as the flat
 * drawing wears it (semtree-flatmap.ts's FlatColors). The bridge from the
 * species (semtree-demo.ts's palettes, bands and leaf colours) to the
 * drawing: the drawing itself never reads a theme.
 *
 *  - THE PAPER: the demo's own dark (the 3d map's and the organic tree's
 *    background), as markmap's dark mode: bright branches, a light ink, the
 *    hollow circles filled with the paper, the den's dark chip. Every colour
 *    of it is a token in FLAT_PAPER; a light paper is kept there too (the
 *    `paper` option), unused by the demo for now
 *  - READABLE (WCAG AA): the label ink at least 4.5:1 on the paper (the
 *    focus's on its marker too), every branch and the trunk at least 3:1,
 *    and every leaf at least 3:1, each lifted toward the ink until it is
 *  - EACH BRANCH ITS OWN CLEAR COLOUR (the user's "very reminiscent of
 *    markmap"): each top level file's band (bandColor over the tree's tone,
 *    the radial map's own), its drift widened and its lightness held so the
 *    branches tell apart on the paper, with a share of the bark in it (a
 *    branch is still wood); every file below wears its top's band
 *  - THE ROOT'S NODE a fresh leaf green (the user's: it grows notes of its
 *    own, so it reads living, not as bark): its circle, its underline and
 *    the stalk carrying its notes; the tapered trunk below stays bark, so
 *    it still grounds the tree
 *  - the leaves: the species' own colours (leafColor), stepped in their band
 *    as the 3D map's are; the doctype dress as the organic tree's
 *
 * The colour maths borrows three's Color (pure maths, no WebGL), as the
 * palettes are written for it.
 */
import * as THREE from 'three';
import {
  bandColor, bandTone, regionBands, leafColor, noteTraits, noteDoctype, resolveDemoOpts, themeStyle,
  DEMO_PALETTES,
  type DemoTheme, type DemoLeaf, type DemoPaletteId, type DemoPalette, type ThemeStyle, type TagInfo,
} from './semtree-demo';
import type { FlatColors } from './semtree-flatmap';

export interface FlatThemeOpts {
  theme: DemoTheme; leaf?: DemoLeaf; palette?: DemoPaletteId;
  /** the bands' base colour (the demo passes the radial map's tree tone); by default the leaves' mean */
  tone?: number;
  /** the trunk's bark; by default the palette's, else the theme's */
  bark?: number;
  /** the paper (FLAT_PAPER's): dark by default, the demo's own */
  paper?: FlatPaperId;
}
/** what the drawing wears: the leaf's species and the colours for a look */
export interface FlatTheme {
  leafKind: DemoLeaf;
  glow: boolean;
  /** the base colours under a focus (the bands are the focus's children), bands on or off, doctypes on or off */
  colors(focus: string | null, bands: boolean, doctype: boolean): FlatColors;
}

export type FlatPaperId = 'dark' | 'light';
/** one paper's tokens: its colour (a glowing palette's own), the label ink,
    the soil, the focus's warm, a branch's lightness range (sRGB HSL), the
    label chip's background and its ink (css, one pair: a label's text is
    the chip's ink on either paper), the leader's halo on the paper (css) */
export interface FlatPaper { bg: number; glowBg: number; ink: number; soil: number; warm: number; light: [number, number]; chip: { bg: string; ink: string; leaderHalo: string }; marker: number; root: number }
/** THE PAPERS: every colour the drawing puts round the theme's own, in one place */
export const FLAT_PAPER = {
  /** the demo's own dark (tree-demo.ts's scene background, a glowing palette's too); (tree site only) both papers the site's own background (hue-styles brand.css), which shows through both maps */
  dark: { bg: 0x061412, glowBg: 0x061412, ink: 0xeae6da, soil: 0x1c3030, warm: 0xffc861, light: [0.6, 0.72], chip: { bg: 'rgba(16, 16, 16, 0.72)', ink: '#d6ece6', leaderHalo: 'rgba(0, 0, 0, 0.45)' }, marker: 0.14, root: 0x7fd65a } as FlatPaper,
  /** markmap's own white, made cosy (unused by the demo for now); (tree site only) its chip the paper's own, see through, its ink dark, as the dark paper's chip reads on the dark */
  light: { bg: 0xf3fcf8, glowBg: 0xf3fcf8, ink: 0x2f2a24, soil: 0xe4d6bc, warm: 0xd9861c, light: [0.34, 0.48], chip: { bg: 'rgba(243, 252, 248, 0.72)', ink: '#2f2a24', leaderHalo: 'rgba(243, 252, 248, 0.7)' }, marker: 0.2, root: 0x4f9a2e } as FlatPaper,
  /** the paper a theme draws on unless told */
  use: 'dark' as FlatPaperId,
  pick: 0xf2b84b,
  /** a band's drift widened this many times over the 3D map's (bandColor's k) */
  spread: 3.2,
  /** a branch's least saturation, and how much bark it keeps */
  sat: 0.42, bark: 0.2,
  /** WCAG: the label ink's least contrast on the paper (AA text), a branch's and the trunk's (AA non-text) */
  inkContrast: 4.5, woodContrast: 3,
};

const lumOf = (h: number): number => {
  const ch = (v: number): number => { const x: number = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
  return 0.2126 * ch((h >> 16) & 255) + 0.7152 * ch((h >> 8) & 255) + 0.0722 * ch(h & 255);
};
/** WCAG's contrast ratio of two colours */
export function flatContrast(a: number, b: number): number {
  const x: number = lumOf(a), y: number = lumOf(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** a colour lifted toward `toward` (in small steps) until it reaches `ratio` against `bg` */
export function flatLift(c: number, bg: number, ratio: number, toward: number): number {
  const a: THREE.Color = new THREE.Color(c), t: THREE.Color = new THREE.Color(toward);
  for (let i = 0; i < 40 && flatContrast(a.getHex(), bg) < ratio; i++) { a.lerp(t, 0.08); }
  return a.getHex();
}

const hslOf = (c: THREE.Color): { h: number; s: number; l: number } => c.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);

/** a band made bold for the paper: its drift widened, its lightness held in the paper's range, a little bark kept */
export function flatBranchTone(tone: number, band: number, n: number, bark: number, paper: FlatPaper = FLAT_PAPER[FLAT_PAPER.use]): number {
  const c: THREE.Color = new THREE.Color(bandColor(tone, band, n, FLAT_PAPER.spread));
  const h = hslOf(c);
  const [l0, l1] = paper.light;
  // (neighbours a step apart in value as well as hue)
  const l: number = band % 2 === 0 ? l0 + (l1 - l0) * 0.35 : l1 - (l1 - l0) * 0.15;
  c.setHSL(h.h, Math.min(0.75, Math.max(FLAT_PAPER.sat, h.s)), l, THREE.SRGBColorSpace);
  return flatLift(c.lerp(new THREE.Color(bark), FLAT_PAPER.bark).getHex(), paper.bg, FLAT_PAPER.woodContrast, paper.ink);
}

export function flatTheme(idx: Map<string, TagInfo>, opts: FlatThemeOpts): FlatTheme {
  const o = resolveDemoOpts({ theme: opts.theme, leaf: opts.leaf, palette: opts.palette });
  const st: ThemeStyle = themeStyle(opts.theme);
  const pal: DemoPalette = DEMO_PALETTES[o.palette];
  const glow: boolean = pal.glow > 0;
  const paper: FlatPaper = FLAT_PAPER[opts.paper ?? FLAT_PAPER.use];
  const bg: number = glow ? paper.glowBg : paper.bg;
  const dark: boolean = lumOf(bg) < 0.2;
  // (the bark lifted toward the ink till it reads on the paper: a dark trunk is lost in the dark)
  const bark: number = flatLift(opts.bark ?? pal.bark ?? st.bark, bg, FLAT_PAPER.woodContrast, paper.ink);
  const rootGreen: number = flatLift(paper.root, bg, FLAT_PAPER.woodContrast, paper.ink);
  const ink: number = flatLift(paper.ink, bg, FLAT_PAPER.inkContrast, dark ? 0xffffff : 0x000000);
  const root: TagInfo | undefined = [...idx.values()].find((t: TagInfo) => t.parent === null);
  // each note's own colour (its category the top level file it is under)
  const topOf: Map<string, string> = new Map();
  const walk = (t: TagInfo, top: string): void => { topOf.set(t.ref, top); for (const k of t.kids) { walk(idx.get(k) as TagInfo, t.parent === null ? k : top); } };
  if (root !== undefined) { walk(root, root.ref); }
  const leafBase: Map<string, THREE.Color> = new Map();
  const sum: THREE.Color = new THREE.Color(0, 0, 0);
  for (const t of idx.values()) {
    for (const n of t.notes) {
      const c: THREE.Color = leafColor({ ref: n, cat: topOf.get(t.ref) as string, age: noteTraits(n).age }, pal, new THREE.Color());
      leafBase.set(n, c);
      sum.add(c);
    }
  }
  const tone: number = opts.tone ?? (leafBase.size > 0 ? sum.multiplyScalar(1 / leafBase.size).getHex() : pal.old);
  const cache: Map<string, FlatColors> = new Map();
  const hsl = { h: 0, s: 0, l: 0 };
  const colors = (focus: string | null, bands: boolean, doctype: boolean): FlatColors => {
    const f: string | null = focus !== null && idx.has(focus) ? focus : null;
    const key: string = `${f ?? ''}|${bands}|${doctype}`;
    const hit: FlatColors | undefined = cache.get(key);
    if (hit !== undefined) { return hit; }
    const rb = bands && root !== undefined ? regionBands(idx, f) : null;
    const nb: number = rb?.order.length ?? 0;
    const branch: Map<string, number> = new Map(), bud: Map<string, number> = new Map(), leaf: Map<string, number> = new Map();
    // (no bands: every branch the one tone, made bold)
    const plain: number = flatBranchTone(tone, 0, 1, bark, { ...paper, bg });
    const toneOf: Map<number, number> = new Map();
    for (const t of idx.values()) {
      const b: number | undefined = rb !== null && nb > 1 ? rb.band.get(t.ref) : undefined;
      let w: number = plain;
      if (b !== undefined) {
        if (!toneOf.has(b)) { toneOf.set(b, flatBranchTone(tone, b, nb, bark, { ...paper, bg })); }
        w = toneOf.get(b) as number;
      }
      branch.set(t.ref, t.parent === null ? rootGreen : w);
      bud.set(t.ref, t.parent === null ? rootGreen : w);
      for (const n of t.notes) {
        const c: THREE.Color = (leafBase.get(n) as THREE.Color).clone();
        if (doctype) {
          const h1 = { h: 0, s: 0, l: 0 }, h2 = { h: 0, s: 0, l: 0 };
          c.getHSL(h1);
          c.setHex(noteDoctype(n).color).getHSL(h2);
          c.setHSL(h2.h, h2.s * 0.85, Math.min(0.72, Math.max(0.36, (h1.l + h2.l) / 2)));
        } else if (b !== undefined) {
          const tb = bandTone(b, nb);
          c.getHSL(hsl);
          c.setHSL((hsl.h + tb.dh + 1) % 1, Math.min(1, hsl.s + 0.12), Math.min(0.9, Math.max(0.1, hsl.l + tb.dl)));
        }
        // (held to 3:1 on the paper, lifted toward the ink: a deep needle is lost on the dark)
        leaf.set(n, flatLift(c.getHex(), bg, FLAT_PAPER.woodContrast, paper.ink));
      }
    }
    const out: FlatColors = { bg, ink, bark, soil: paper.soil, glow, dark, branch, bud, leaf, warm: paper.warm, pick: FLAT_PAPER.pick, marker: paper.marker, chip: paper.chip };
    if (cache.size > 24) { cache.clear(); }
    cache.set(key, out);
    return out;
  };
  return { leafKind: o.leaf, glow, colors };
}
