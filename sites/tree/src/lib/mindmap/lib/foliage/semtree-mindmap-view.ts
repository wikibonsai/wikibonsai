// copied from memory-den src/den/lib/foliage/semtree-mindmap-view.ts
/**
 * THE MAP VIEW, drawn (feat_semtree-mindmap): the mindmap of
 * semtree-mindmap.ts in the theme's own species. The organic tree's second
 * view of the same semtree, read only: it shows, folds and unfolds, it
 * never edits.
 *
 *  - the trunk and links: tapered tubes along the layout's cubic links, in
 *    the theme's bark (a palette's own bark first, as the organic tree's)
 *    and its bark kind's texture; a style with BLOCK WOOD (`blocks`, a
 *    capability, never a theme id) draws stepped blocks on a grid instead
 *  - each top level branch wears its category's band (bandColor over the
 *    tree's tone, the radial map's own), carried down its subtree
 *  - an open index file is a knot of its wood; a folded one a bud of its
 *    leaves' colour with a "+N" badge beside it; every file's label stands
 *    over its knot
 *  - notes are the theme's own leaves (the demo's leaf geometry and
 *    material), on short petioles off their file's stalk; a grid leaf (a
 *    voxel cube) stands square to the world
 *
 * FIVE DRAWS whatever the garden: the wood (instanced segments or blocks),
 * the knots, the leaves (instanced), every label in one merged mesh over a
 * label atlas, and the soil at the trunk's foot.
 *
 * THE 3D SHAPE (`shape: '3d'`, feat_mindmap-3d): the same draws on a
 * CAROUSEL OF PAGES (semtree-mindmap-3d.ts lays it out): each top level
 * branch on its own vertical page at its sunburst bearing, the root's own
 * spray on the trunk turned to the camera. `orient(camera)` turns the
 * labels into billboards (still the one merged mesh, rgba: a receding
 * page's labels fade by how far it faces away) and dims a page turned away
 * toward the air; block wood steps on the world's grid in x, y and z.
 *
 * THE RADIAL SHAPE (`shape: 'radial'`, feat_map-radial): the same draws on
 * a 3D tree that branches as the radial sunburst does
 * (semtree-mindmap-radial.ts lays it out): each file's children ring a
 * circle straight above it at their sunburst bearings (bent softly where
 * they will not fit side by side), its links rising
 * curves up and out, its notes a ring of leaves round its stalk on short
 * petioles. Labels are billboards as on the carousel; `orient(camera,
 * target)` fades a file standing behind the pivot or far off (its label,
 * and its wood and leaves toward the air); block wood steps on the world's
 * grid in x, y and z.
 *
 * NAVIGATION is the page's (tree-demo.ts, later the den's): this builds,
 * folds (toggle, focus, reveal), tweens a fold (positions move, links grow
 * and shrink; instant under reduced motion), wears a look (focus, hover,
 * pick, bands) and answers where things are now (notePos, tagRect, bounds).
 */
import * as THREE from 'three';
import type { GardenNode } from '../../adapter';
import { shared } from '../scene/dispose';
import { blockFace } from '../skins/textures';
import {
  bandColor, bandTone, regionBands, leafColor, leafGeometry, leafMaterial, woodMaterial, noteTraits, noteDoctype, resolveDemoOpts, themeStyle, checkStyle, tagIndex,
  DEMO_PALETTES, GRID_LEAVES, CUBE,
  type DemoTheme, type DemoLeaf, type DemoPaletteId, type DemoPalette, type ThemeStyle, type TagInfo,
} from './semtree-demo';
import {
  mindmapLayout, mapFolds, foldTween, linkAt, foldCount, foldCountWidth, MAP_METRICS, MAP_FOLD_WIDTH,
  type MindmapLayout, type MapTag, type MapNote, type MapMetrics, type MapTweenItem,
} from './semtree-mindmap';
import {
  mindmap3dLayout, mapFolds3d, mapPageSectors, pageBearing, pageFacing, pageToWorld,
  type Mindmap3dLayout, type MapPage, type PageSector,
} from './semtree-mindmap-3d';
import {
  mapLabelWants, mapLabelPlace, mapLabelPx, mapLabelSide, mapLabelGoals, mapLabelShown, mapLabelKeyOf, mapLabelText, mapPickedLeaf, mapSelectedFocus, mapFocused, mapHoverPathWarm, MapLabelFader, MAP_LABEL_FADE, MAP_FOCUS_PATH_WARM,
  type MapLabelMode, type MapRect, type MapLabelWant, type MapLabelBox, type MapLabelPlaced, type MapLabelPaint, type MapLabelGarden,
  MAP_LABEL_OUT_ALPHA, MAP_LABEL_LAYER,
} from './semtree-mindmap-labels';
import { labelTextWidth } from './semtree-mindmap-labels-draw';
import { flatSets, tintBranch, tintBud, tintLeaf, labelColors, mixHex, type FlatColors, type FlatLook } from './semtree-flatmap';
import {
  radialLayout, mapFoldsRadial, radialWedges, radialColumns, MAP_RADIAL,
  type RadialLayout, type RadialTag, type RadialNote, type RadialWedges, type RadialColumn,
} from './semtree-mindmap-radial';

export interface MindmapOpts {
  theme: DemoTheme; leaf?: DemoLeaf; palette?: DemoPaletteId;
  /** a style spec in place of the theme's (what the builder reads: a spec's
      capabilities, never its theme's id) */
  style?: ThemeStyle;
  /** the bands' base colour (the page passes the radial map's tree tone);
      by default the mean of the leaves' own */
  tone?: number;
  /** the notes a default fold shows (mapFolds) */
  budget?: number;
  /** folds land at once (prefers-reduced-motion) */
  reducedMotion?: boolean;
  /** the files open at first (by default the folds round the root, mapFolds) */
  open?: Set<string>;
  /** the widest a default fold lets the map grow, in leaf lengths (MAP_FOLD_WIDTH) */
  maxWidth?: number;
  metrics?: MapMetrics;
  /** the map's shape: one flat page (the default), a carousel of pages
      round the trunk, each top level branch its own (semtree-mindmap-3d.ts),
      or a radial tree, children ringing above their parent (semtree-mindmap-radial.ts) */
  shape?: MapShape;
  /** THE RADIAL SHAPE's wedges (radialWedges): the sunburst it echoes; by
      default the chart's (the den passes its own garden's, grown by vigor) */
  wedges?: RadialWedges;
  /** THE RADIAL SHAPE's file labels: on hover (the default, feat_den-radial-map:
      a file's label shows only while the pointer is over it, or over one of
      its leaves, at every level, the trunk's too; a focus, its path, a
      picked note or a near camera show none, so a click's zoomed in view
      stays clear), or all */
  labels?: 'hover' | 'all';
  /** THE LABELS SETTING (feat_map-labels, semtree-mindmap-labels.ts): on
      hover only (the default), or every shown branch's where it fits */
  labelMode?: MapLabelMode;
  /** WHERE THE RADIAL SHAPE's LABELS ARE DRAWN (feat_map-labels): 'overlay'
      (the demo's, for now): the 2d map's label, beside its knot or leaf, in
      screen px (screenLabels), for the host to paint on a canvas over the
      WebGL one, always whole and on top; a hovered leaf then neither swells
      nor glows (its label names it). 'scene' (the default, the den's until
      it moves over): the billboards in the scene, as before */
  labelLayer?: 'overlay' | 'scene';
  /** ONE COLOUR SOURCE (feat_map-labels, the user's: "leaf/branch colors
      should match between 2d/3d"): the 2d map's colours for a look
      (semtree-flatmap-look.ts flatTheme().colors); given, every branch,
      bud, knot, leaf, the root's green and the trunk's bark wear them, and
      the 2d map's tints (its hovered and focus paths, its focus, its picked
      leaf), so a note's leaf and a file's branch are the same hex in both.
      By default (the den's, until it moves over) the one bark of the organic
      tree, its band a tint over it */
  colors?: (focus: string | null, bands: boolean, doctype: boolean) => FlatColors;
  /** ONE BARK (fix_tree-morph): the organic tree's own bark as it draws it
      (its foot's colour, its wood's on the whole), so the map reads as the
      same tree; by default the theme's bark */
  bark?: { foot: number; wood: number };
  /** the trunk's girth at its foot, in leaf lengths (the organic trunk's:
      the map's stands in it), easing to the map's own at its root; by
      default MAP_LOOK.trunk.r */
  trunkR?: number;
}
export type MapShape = 'flat' | '3d' | 'radial';
export const MAP_SHAPES: MapShape[] = ['flat', '3d', 'radial'];
/** what the view wears: the focus, what is hovered, the picked note, the bands */
export interface MindmapLook {
  focus: string | null; hoverTag: string | null; hoverNote: string | null; note: string | null; bands: boolean; touched?: string[];
  /** each leaf its (fake) doctype's colour, held to the palette's lightness, as the organic tree's toggle */
  doctype?: boolean;
}

/** the map's wood and dress, in leaf lengths */
export const MAP_LOOK = {
  /** a link's radius out of a file at depth d: r0 * fall^d, never under min */
  r0: 0.24, fall: 0.7, rMin: 0.045, petiole: 0.035,
  trunk: { h: 3, r: 0.36 },
  /** a stem's foot is this much wider per leaf length of stem (feat_garden-map-tree) */
  stemTaper: 0.05,
  /** segments to a link, to a petiole */
  seg: 10, pseg: 3,
  /** how far a branch's wood takes its band's hue: a tint over the bark,
      its lightness the bark's (fix_tree-morph: the wood reads as one tree) */
  band: 0.15,
  /** THE FLAT MAP's band (the original mindmap's, feat_semtree-mindmap): its
      wood the bark taken this far toward its band's own colour */
  flatBand: 0.5,
  /** z: wood, knot, leaf, label (the map's plane faces the camera, a little depth) */
  z: { wood: 0, knot: 0.06, leaf: 0.16, label: 0.38 },
  /** a fold's tween, ms */
  tween: 450,
  /** THE 3D SHAPE: how far a page turned away lerps toward the air, and its labels' least opacity */
  recede: 0.62, faded: 0.12,
  /** a block's edge per the style's `blocks` (in leaf cells) */
  block: 0.4,
  /** THE RADIAL SHAPE: a label stands this far toward the camera off its
      file's axis (its stalk behind it), and grows with its distance past
      `labelNear` (leaf lengths), up to `labelGrow` times, so the whole tree
      fitted still reads */
  toward: 0.55, labelNear: 40, labelGrow: 2.6,
  /** LABELS ON HOVER: a label fades in or out over this many ms (the 2d map's too) */
  labelFade: MAP_LABEL_FADE,
  /** THE KEYBOARD WALK's cue (no label: a glow): the focused file's knot
      swells this much and warms this far toward the pick's gold */
  focusKnot: 1.35, focusGlow: 0.65,
  /** a hidden label's file is hit within this many knot radii of its knot */
  knotHit: 2,
};
export const MAP_BUDGET: number = 240;

/** a branch's wood in its band: the bark tinted toward the band's colour,
    its lightness kept the bark's (the band a tint over the bark, never in its place) */
export function mapWoodTone(bark: number, tone: number, band: number | undefined, n: number): number {
  if (band === undefined || n <= 1) { return bark; }
  const lum = (x: THREE.Color): number => 0.2126 * x.r + 0.7152 * x.g + 0.0722 * x.b;
  const b: THREE.Color = new THREE.Color(bark), hue: THREE.Color = new THREE.Color(bandColor(tone, band, n));
  // (the band's hue at the bark's own lightness, a share of it over the bark)
  hue.multiplyScalar(lum(hue) > 1e-6 ? lum(b) / lum(hue) : 0);
  const c: THREE.Color = b.lerp(hue, MAP_LOOK.band);
  return c.setRGB(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b)).getHex();
}
/** THE FLAT MAP's wood in its band, as the original mindmap drew it
    (feat_semtree-mindmap, 1943086): the bark taken halfway to the band's
    own colour, so each branch reads as its category, a diagram's colour,
    not a tint over the organic tree's bark */
export function mapFlatWoodTone(bark: number, tone: number, band: number | undefined, n: number): number {
  if (band === undefined || n <= 1) { return bark; }
  return new THREE.Color(bark).lerp(new THREE.Color(bandColor(tone, band, n)), MAP_LOOK.flatBand).getHex();
}
/** a band's own colour, as the radial map wears it */
export const mapBandOf = (tone: number, band: number, n: number): number => bandColor(tone, band, n);
/** a link's radius out of a file at depth d */
export const mapLinkR = (d: number): number => Math.max(MAP_LOOK.rMin, MAP_LOOK.r0 * Math.pow(MAP_LOOK.fall, d));

const DIM_LIGHT: number = 0xc4ccc8, DIM_GLOW: number = 0x34414c;
const WHITE: THREE.Color = new THREE.Color(0xffffff);
const WARM: THREE.Color = new THREE.Color(0xffe2a0);
const PICK: THREE.Color = new THREE.Color(0xffe08a);
const LABEL_BASE: number = 0xece6d4;
/** (feat_map-labels) the overlay label's ink, its warm on the focus, and its chip (the 2d map's dark paper's) */
const LABEL_INK: number = 0xeae6da, INK_WARM: number = 0xffc861, CHIP_C: number = 0x101010;

/** a file or a note as drawn this frame */
/** (the radial tree's: z the world's, `lift` its link's start up its parent's stalk over the stalk top; a leaf's bearing and ring) */
interface TagFrame { ref: string; parent: string | null; depth: number; x: number; y: number; z: number; top: number; lift: number; s: number; open: boolean; kids: boolean }
interface NoteFrame { ref: string; tag: string; x: number; y: number; z: number; s: number; tilt: number; phi: number; rr: number }

/** an instanced mesh that grows its capacity as it needs */
class Inst {
  mesh: THREE.InstancedMesh;
  constructor(public group: THREE.Group, public geo: THREE.BufferGeometry, public mat: THREE.Material, cap: number, public name: string) {
    this.mesh = this.make(Math.max(1, cap));
  }
  private make(cap: number): THREE.InstancedMesh {
    const m: THREE.InstancedMesh = new THREE.InstancedMesh(this.geo, this.mat, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, WHITE);
    m.userData.mapPart = this.name;
    m.frustumCulled = false;
    m.count = 0;
    return m;
  }
  ensure(n: number): void {
    if (n <= this.mesh.instanceMatrix.count) { return; }
    const old: THREE.InstancedMesh = this.mesh;
    const ud: Record<string, unknown> = old.userData;
    this.mesh = this.make(Math.max(n, old.instanceMatrix.count * 2));
    // (what this frame wrote so far comes along)
    (this.mesh.instanceMatrix.array as Float32Array).set(old.instanceMatrix.array as Float32Array);
    if (old.instanceColor !== null && this.mesh.instanceColor !== null) { (this.mesh.instanceColor.array as Float32Array).set(old.instanceColor.array as Float32Array); }
    Object.assign(this.mesh.userData, ud);
    this.group.remove(old);
    old.dispose();
    this.group.add(this.mesh);
  }
}

/** the label atlas: every file's name and its fold count, each a pill */
interface AtlasEntry { u0: number; v0: number; u1: number; v1: number; aspect: number; text: string }
function labelAtlas(texts: string[]): { tex: THREE.CanvasTexture; entries: Map<string, AtlasEntry> } {
  const H: number = 44, FONT: number = 30, PAD: number = 12, W: number = 2048;
  const canvas: HTMLCanvasElement = document.createElement('canvas');
  const ctx: CanvasRenderingContext2D | null = canvas.getContext('2d');
  if (ctx === null) { throw new Error('mindmap: the label atlas has no 2d context'); }
  const font: string = `600 ${FONT}px Georgia, "Times New Roman", serif`;
  ctx.font = font;
  const uniq: string[] = [...new Set(texts)];
  const widthOf = (s: string): number => {
    const w: number | undefined = ctx.measureText(s)?.width;
    return Math.ceil((Number.isFinite(w) ? (w as number) : s.length * FONT * 0.55) + PAD * 2);
  };
  const place: Array<{ s: string; x: number; y: number; w: number }> = [];
  let x: number = 0, y: number = 0;
  for (const s of uniq) {
    const w: number = Math.min(W, widthOf(s));
    if (x + w > W) { x = 0; y += H; }
    place.push({ s, x, y, w });
    x += w + 2;
  }
  const height: number = Math.max(64, Math.pow(2, Math.ceil(Math.log2(y + H))));
  canvas.width = W; canvas.height = height;
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const entries: Map<string, AtlasEntry> = new Map();
  for (const p of place) {
    const r: number = (H - 6) / 2;
    // a white pill (the vertex colour tints it), its text near black
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.moveTo(p.x + r, p.y + 3);
    ctx.lineTo(p.x + p.w - r, p.y + 3);
    ctx.arc(p.x + p.w - r, p.y + 3 + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(p.x + r, p.y + 3 + 2 * r);
    ctx.arc(p.x + r, p.y + 3 + r, r, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d1a14';
    ctx.fillText(p.s, p.x + p.w / 2, p.y + H / 2 + 1);
    entries.set(p.s, { u0: p.x / W, u1: (p.x + p.w) / W, v0: 1 - (p.y + H) / height, v1: 1 - p.y / height, aspect: p.w / H, text: p.s });
  }
  const tex: THREE.CanvasTexture = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex, entries };
}

/** the wood's segment: a unit open tube from y 0 to 1, white (the instance colour paints it) */
const segGeo = (): THREE.BufferGeometry => {
  const g: THREE.BufferGeometry = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
  g.translate(0, 0.5, 0);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array((g.getAttribute('position') as THREE.BufferAttribute).count * 3).fill(1), 3));
  return g;
};
const SEG_GEO: THREE.BufferGeometry = shared(segGeo());
const BLOCK_GEO: THREE.BufferGeometry = shared(new THREE.BoxGeometry(1, 1, 1));
/** white vertex colours: the painted wood material multiplies them by the instance's */
const whiteColors = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array((g.getAttribute('position') as THREE.BufferAttribute).count * 3).fill(1), 3));
  return g;
};
const KNOT_GEO: THREE.BufferGeometry = shared(whiteColors(new THREE.IcosahedronGeometry(1, 2)));
const SOIL_GEO: THREE.BufferGeometry = shared(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2));
let BLOCK_MAT: THREE.MeshStandardMaterial | null = null;
const blockMat = (): THREE.MeshStandardMaterial => (BLOCK_MAT ??= shared(new THREE.MeshStandardMaterial({ color: 0xffffff, map: blockFace(), roughness: 0.9 })));

export interface MindmapView {
  group: THREE.Group;
  shape: MapShape;
  /** the bark the trunk wears */
  bark: number;
  /** (the 3D shape's layout carries its pages; the flat one's none) */
  layout(): Mindmap3dLayout;
  /** the open files */
  openSet(): Set<string>;
  /** fold an open file, unfold a folded one (at time `now`, ms) */
  toggle(ref: string, now?: number): void;
  /** the default folds round a file (null: the root), its path open */
  focus(ref: string | null, now?: number): void;
  /** a note's path opened, nothing else changed */
  reveal(note: string, now?: number): void;
  setOpen(open: Set<string>, now?: number): void;
  /** advance a fold's tween to `now`; true while it runs */
  tick(now: number): boolean;
  animating(): boolean;
  /** THE MORPH's growth (feat_tree-morph): the map grown out of its trunk
      to share k (0 the trunk alone .. 1 the folds it wears), each file and
      leaf grown out of its parent where its parent stands now (its link out
      of the parent's stalk, a leaf's stalk off its file's); `per` gives each
      file's or leaf's own growth (fix_tree-morph: each in its own window),
      else every one at k, eased; null lets it go (landed) */
  grow(k: number | null, per?: (ref: string) => number): void;
  look(l: MindmapLook): void;
  /** a shown note's leaf middle in the world now, or null */
  notePos(ref: string, out: THREE.Vector3): THREE.Vector3 | null;
  /** a shown file's knot and label, as a world rectangle in the map's plane, or null */
  tagRect(ref: string): { x0: number; y0: number; x1: number; y1: number; z: number } | null;
  /** the notes and files drawn now */
  shownNotes(): string[];
  shownTags(): string[];
  /** the box round the map as its fold lands (a file: its subtree's) */
  bounds(ref?: string | null): THREE.Box3;
  frameNote(ref: string): { x: number; y: number; s: number } | null;
  badgeText(ref: string): string | null;
  /** a file's wood colour now */
  woodTone(ref: string): number;
  /** a file's wood (null: the trunk's) as it is drawn now, the morph's blend in it, unfaded */
  woodNow(ref: string | null): number;
  /** THE MORPH's wood (feat_den-map-port): with the shared colours and the
      one bark both given, the wood taken k of the way from the one bark to
      the band colours (null, or 1: the bands); a no op otherwise */
  woodMix(k: number | null): void;
  stats(): { tags: number; notes: number; wood: number; blocks: boolean; meshes: number };
  /** THE 3D SHAPE: the camera the carousel faces (the root's own spray and
      every label turn to it; a page turned away recedes); THE RADIAL SHAPE:
      every label turns to it, a file behind `target` (the pivot; by default
      the trunk's middle) or far off fades; a no op flat */
  orient(camera: THREE.Camera, target?: THREE.Vector3, px?: { w: number; h: number }): void;
  /** (feat_garden-map-tree) THE RADIAL SHAPE's fading undone: no file behind
      or far off, every colour its own, as built (the garden's map, walked
      round, faces no one); orient fades it again; a no op on the others */
  unfade(): void;
  /** (feat_garden-map-tree) THE RADIAL SHAPE's STEM: the trunk runs `h` leaf
      lengths further down, tapering out to its foot (the soil with it), so
      the map stands on a trunk as tall as the organic tree's; 0 for none
      (the default); a no op on the other shapes */
  stem(h: number): void;
  /** THE RADIAL SHAPE: the points that hold a file's subtree (null: the whole tree) in the world, for a tight frame; null on the other shapes (their box frames them) */
  framePoints(ref?: string | null): THREE.Vector3[] | null;
  /** a shown file's knot or note's leaf middle in the world as its fold lands (not as its tween is), or null */
  landedPos(ref: string, out: THREE.Vector3): THREE.Vector3 | null;
  /** how far a file's or note's page faces the camera (1 flat on; the trunk's own, and the flat map, 1) */
  facingOf(ref: string): number;
  /** a file's label's opacity now */
  labelAlpha(ref: string): number;
  /** WHERE THE LABELS ARE DRAWN (feat_map-labels): the radial tree's in an
      overlay over the scene (screenLabels, painted by the host on a canvas
      laid over the WebGL one: always whole, over every leaf and branch);
      the flat map's and the carousel's in the scene */
  labelLayer: 'overlay' | 'scene';
  /** the labels setting: on hover only, or every branch's where it fits */
  labelMode(m: MapLabelMode): void;
  labelModeNow(): MapLabelMode;
  /** THE RADIAL TREE's labels for a w x h (px) screen from `camera`: placed
      by the one rule both maps share (mapLabelPlace), their fades' goals
      set; what to paint now (empty on the other shapes) */
  screenLabels(camera: THREE.Camera, w: number, h: number): MapLabelPaint[];
  /** the labels as last placed (screenLabels), shown or culled */
  labelBoxes(): MapLabelPlaced[];
  /** the "+N" badges on screen as last placed (screenLabels), px: the labels stand clear of them */
  badgeBoxes(): MapRect[];
  /** the stems on screen as last placed, px: the labels avoid them where they can */
  stemBoxes(): MapRect[];
  /** the shown leaves on screen as last placed, px: the labels avoid them where they can */
  leafBoxes(): MapRect[];
  /** what the labels keep clear of: the stems and the leaf rows (soft, on by default), the page's own overlays on the canvas (px; never) */
  labelAvoid(a: { stems?: boolean; leaves?: boolean; zones?: ReadonlyArray<MapRect> }): void;
  /** a label's fade now, by its key (`file:<ref>`, `note:<ref>`) */
  labelKeyAlpha(key: string): number;
  /** no label shown or placed, at once (the host shows none: the garden's dress, a morph) */
  clearLabels(): void;
  /** (the tests) how many file names the scene's own label mesh draws (the radial tree: none, its names are the overlay's) */
  sceneLabelQuads(): number;
  /** a folded file's "+N" badge's opacity now (0: none) */
  badgeAlpha(ref: string): number;
  /** a shown file's knot and label as four world corners (a billboard in 3D),
      or null; `hit`: its target for a pointer (on the radial tree with its
      label hidden, the knot and a little round it, and its badge) */
  tagCorners(ref: string, hit?: boolean): THREE.Vector3[] | null;
  /** where to stand to read a file (null: the whole tree), in leaf lengths:
      the bearing its page reads flat from (null: the whole tree, any
      bearing), its box on the page, and the whole tree's reach from the trunk */
  pageFrame(ref: string | null): { bearing: number | null; u0: number; u1: number; y0: number; y1: number; reach: number };
  /** THE DRAWN PICK (feat_tree-morph): what a ray meets first among the
      leaves and knots as they are drawn now (their instance matrices, mid
      fold or not; a leaf faded behind the pivot is still drawn, so still
      met), or null */
  rayPick(ray: THREE.Raycaster): { note: string | null; tag: string | null } | null;
  dispose(): void;
}

export function buildMindmap(garden: GardenNode, opts: MindmapOpts): MindmapView {
  const o: { theme: DemoTheme; leaf: DemoLeaf; palette: DemoPaletteId } = resolveDemoOpts({ theme: opts.theme, leaf: opts.leaf ?? opts.style?.leaf, palette: opts.palette ?? opts.style?.palette });
  const st: ThemeStyle = opts.style ?? themeStyle(opts.theme);
  if (opts.style !== undefined) { checkStyle(opts.style, `${opts.theme} (a style given)`); }
  const mt: MapMetrics = opts.metrics ?? MAP_METRICS;
  const budget: number = opts.budget ?? MAP_BUDGET;
  const shape: MapShape = opts.shape ?? 'flat';
  const maxWidth: number = opts.maxWidth ?? (shape === 'radial' ? MAP_RADIAL.foldWidth : MAP_FOLD_WIDTH);
  if (!Number.isFinite(budget) || budget < 0) { throw new Error(`mindmap: the budget must be a count >= 0 (got ${budget})`); }
  const pal: DemoPalette = DEMO_PALETTES[o.palette];
  const leafKind: DemoLeaf = o.leaf;
  const grid: boolean = GRID_LEAVES.has(leafKind);
  const blocks: boolean = st.blocks !== undefined;
  const block: number = (st.blocks ?? 0) * MAP_LOOK.block;
  const bark: number = opts.bark?.wood ?? pal.bark ?? st.bark;
  /** the trunk's own: the organic foot's colour, and girth */
  const footBark: number = opts.bark?.foot ?? bark;
  const trunkR: number = opts.trunkR ?? MAP_LOOK.trunk.r;
  const ember: boolean = leafKind === 'ember';
  const idx: Map<string, TagInfo> = tagIndex(garden);
  const dimC: THREE.Color = new THREE.Color(pal.glow > 0 ? DIM_GLOW : DIM_LIGHT);
  // THE SHAPE: flat, or the carousel of pages (each top level branch its own
  // page at its sunburst bearing; the layout's x is along the page)
  const is3d: boolean = shape === '3d';
  // (the radial tree: its places are the world's, its labels billboards as the carousel's)
  const isRad: boolean = shape === 'radial';
  const bill: boolean = is3d || isRad;
  /** THE FLAT MAP: the original mindmap (feat_semtree-mindmap), a 2D model
      in one plane square to the camera: its labels flat quads in it, every
      one shown, no turning to a camera, its wood halfway to its band */
  const flat: boolean = shape === 'flat';
  const rWedges: RadialWedges | null = isRad ? opts.wedges ?? radialWedges(garden) : null;
  const sectors: PageSector[] = is3d && garden.children.some((c: GardenNode) => c.children.length > 0) ? mapPageSectors(garden) : [];
  const sectorIx: Map<string, number> = new Map(sectors.map((x: PageSector, i: number) => [x.ref, i]));
  const thetas: number[] = sectors.map((x: PageSector) => (x.a0 + x.a1) / 2);
  const layOf = (o: Set<string>): Mindmap3dLayout => (is3d ? mindmap3dLayout(garden, o, mt, sectors)
    : isRad ? { ...radialLayout(garden, o, mt, rWedges as RadialWedges), pages: [], page: new Map() }
      : { ...mindmapLayout(garden, o, mt), pages: [], page: new Map() });
  const foldsRound = (ref: string | null): Set<string> => (is3d ? mapFolds3d(idx, garden, ref, budget, { metrics: mt, maxWidth, sectors })
    : isRad ? mapFoldsRadial(idx, garden, ref, budget, { metrics: mt, maxWidth, wedges: rWedges as RadialWedges })
      : mapFolds(idx, ref, budget, { metrics: mt, maxWidth }));
  /** (the radial tree's own view of the layout) */
  const radOf = (l: MindmapLayout): RadialLayout => l as unknown as RadialLayout;
  /** THE RADIAL SHAPE's fading: each file's recession toward the air, its labels' opacity, how far it faces you */
  const radFade: Map<string, number> = new Map(), radAlpha: Map<string, number> = new Map(), radFace: Map<string, number> = new Map(), radLS: Map<string, number> = new Map();
  // (tree site only) each file's depth along the look, past the pivot, in the tree's reach (-1 nearest, 1 farthest)
  const radAhead: Map<string, number> = new Map();
  /** LABELS ON HOVER (the radial shape): each file's label's showing now and
      its goal (0 hidden, 1 shown), the files the camera is near, and the fade's clock */
  const hoverLabels: boolean = isRad && (opts.labels ?? 'hover') === 'hover';
  /** (feat_map-labels) the radial tree's labels in the host's overlay, not the scene */
  const overlay: boolean = isRad && opts.labelLayer === 'overlay';
  /** (feat_map-labels) the labels setting, every label's fade by key, the fade's clock, the labels as last placed */
  let labelMode: MapLabelMode = opts.labelMode ?? 'hover';
  const fader: MapLabelFader = new MapLabelFader(opts.reducedMotion === true);
  let visAt: number | null = null;
  let placedNow: MapLabelPlaced[] = [];
  /** (feat_map-labels) the "+N" badges on screen as last placed, px; the stems; whether to avoid them; the page's keep-out zones */
  let badgesNow: MapRect[] = [], stemsNow: MapRect[] = [], leavesNow: MapRect[] = [], zonesNow: ReadonlyArray<MapRect> = [];
  let avoidStems: boolean = true, avoidLeaves: boolean = true;
  const noteTag: Map<string, string> = new Map();
  for (const t of idx.values()) { for (const n of t.notes) { noteTag.set(n, t.ref); } }
  const labelGarden: MapLabelGarden = { noteTag: (n: string) => noteTag.get(n), parentOf: (f: string) => idx.get(f)?.parent };
  /** (toward the camera: its right across its up) */
  const camBack: THREE.Vector3 = new THREE.Vector3(0, 0, 1);
  const radCam: THREE.Vector3 = new THREE.Vector3(Infinity, 0, 0), radAt: THREE.Vector3 = new THREE.Vector3();
  // the camera the carousel faces: its bearing round the trunk, its right and up
  let camB: number = thetas.length > 0 ? pageBearing(thetas[0]) : Math.PI / 2;
  const camR: THREE.Vector3 = new THREE.Vector3(1, 0, 0), camU: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
  if (is3d) { camR.set(Math.cos(camB - Math.PI / 2), 0, Math.sin(camB - Math.PI / 2)); }
  /** each page's recession (0 flat on .. 1 turned away) and its labels' opacity */
  let pageFade: number[] = thetas.map((): number => 0), pageAlpha: number[] = thetas.map((): number => 1);
  const facingNow = (): void => {
    // (by the angle a page is turned off the camera: a close neighbour of the
    // facing page already steps back; one standing between you and it, out
    // toward the camera, steps back twice as fast)
    const off: number[] = thetas.map((th: number) => Math.acos(Math.max(-1, Math.min(1, pageFacing(th, camB)))) * (Math.cos(th - camB) > 1e-9 ? 1.8 : 1));
    const ss = (a: number, b: number, x: number): number => { const k: number = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    pageFade = off.map((x: number) => ss(0.02, 0.7, x) * MAP_LOOK.recede);
    pageAlpha = off.map((x: number) => 1 - ss(0.02, 0.5, x) * (1 - MAP_LOOK.faded));
  };
  facingNow();

  const group: THREE.Group = new THREE.Group();
  group.name = 'semtree-mindmap';
  // the leaves' own colours, and the tone the bands ride on
  const leafBase: Map<string, THREE.Color> = new Map();
  const topOf: Map<string, string> = new Map();
  {
    const root: TagInfo = [...idx.values()].find((t: TagInfo) => t.parent === null) as TagInfo;
    const walk = (t: TagInfo, top: string): void => {
      topOf.set(t.ref, top);
      for (const k of t.kids) { walk(idx.get(k) as TagInfo, t.parent === null ? k : top); }
    };
    walk(root, root.ref);
    const sum: THREE.Color = new THREE.Color(0, 0, 0);
    for (const t of idx.values()) {
      for (const n of t.notes) {
        const c: THREE.Color = leafColor({ ref: n, cat: topOf.get(t.ref) as string, age: noteTraits(n).age }, pal, new THREE.Color());
        leafBase.set(n, c);
        sum.add(c);
      }
    }
    if (opts.tone === undefined && leafBase.size > 0) { sum.multiplyScalar(1 / leafBase.size); }
  }
  /** a file's page (-1: the trunk's own), a note's its file's */
  const pageOfTag = (t: string): number => sectorIx.get(topOf.get(t) ?? '') ?? -1;
  const pageTh = (pg: number): number => (pg >= 0 ? thetas[pg] : camB - Math.PI / 2);
  /** a point of a page's frame in the map's own: the flat map's own plane, or its page's */
  const P = (pg: number, x: number, y: number, z: number): [number, number, number] => (is3d ? pageToWorld(pageTh(pg), x, y, z) : [x, y, z]);
  const tone: number = opts.tone ?? (() => {
    const s: THREE.Color = new THREE.Color(0, 0, 0);
    for (const c of leafBase.values()) { s.add(c); }
    return leafBase.size > 0 ? s.multiplyScalar(1 / leafBase.size).getHex() : pal.old;
  })();

  // the meshes
  const woodMat: THREE.Material = blocks ? blockMat() : woodMaterial(0xffffff, ember, true, st.barkKind);
  const wood: Inst = new Inst(group, blocks ? BLOCK_GEO : SEG_GEO, woodMat, 256, 'wood');
  wood.mesh.userData.blocks = blocks;
  if (blocks) { wood.mesh.userData.block = block; }
  group.add(wood.mesh);
  const knots: Inst = new Inst(group, blocks ? BLOCK_GEO : KNOT_GEO, blocks ? blockMat() : woodMaterial(0xffffff, ember, true, st.barkKind), idx.size, 'knots');
  group.add(knots.mesh);
  const leafGeo: THREE.BufferGeometry = leafGeometry(leafKind);
  const leaves: Inst = new Inst(group, leafGeo, leafMaterial(pal.glow, THREE.DoubleSide), 64, 'leaves');
  group.add(leaves.mesh);
  const soil: THREE.Mesh = new THREE.Mesh(SOIL_GEO, new THREE.MeshStandardMaterial({ color: pal.glow > 0 ? 0x16303a : 0x2c4a3e, roughness: 1 }));
  soil.userData.mapPart = 'soil';
  soil.scale.set(2.2, 0.5, 1.2);
  soil.position.set(0, -MAP_LOOK.trunk.h, 0);
  group.add(soil);
  /** THE STEM (the radial shape): how much further down the trunk runs, in leaf lengths */
  let stemH: number = 0;
  /** the trunk's foot, in the map's own frame */
  const footY = (): number => -MAP_LOOK.trunk.h - stemH;

  // the labels: one merged mesh of quads over the atlas, a name and a badge a file
  const tagRefs: string[] = [...idx.keys()];
  const atlas = labelAtlas([...tagRefs.map((r: string) => r.replace(/^i\./, '')), ...tagRefs.map((r: string) => foldCount((idx.get(r) as TagInfo).total))]);
  const LQ: number = tagRefs.length * 2;
  const lPos: Float32Array = new Float32Array(LQ * 4 * 3), lUv: Float32Array = new Float32Array(LQ * 4 * 2), lCol: Float32Array = new Float32Array(LQ * 4 * 4);
  const lIdx: number[] = [];
  for (let q = 0; q < LQ; q++) { lIdx.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3); }
  const labelGeo: THREE.BufferGeometry = new THREE.BufferGeometry();
  labelGeo.setAttribute('position', new THREE.BufferAttribute(lPos, 3).setUsage(THREE.DynamicDrawUsage));
  labelGeo.setAttribute('uv', new THREE.BufferAttribute(lUv, 2));
  // (rgba: a receding page's labels fade)
  labelGeo.setAttribute('color', new THREE.BufferAttribute(lCol, 4).setUsage(THREE.DynamicDrawUsage));
  labelGeo.setIndex(lIdx);
  const labelMat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ map: atlas.tex, transparent: true, vertexColors: true, depthWrite: false, toneMapped: false });
  const labels: THREE.Mesh = new THREE.Mesh(labelGeo, labelMat);
  labels.userData.mapPart = 'labels';
  labels.frustumCulled = false;
  labels.renderOrder = 2;
  group.add(labels);
  const tagSlot: Map<string, number> = new Map(tagRefs.map((r: string, i: number) => [r, i]));

  /* --- state --------------------------------------------------------------------------- */

  let open: Set<string> = opts.open !== undefined ? new Set(opts.open) : foldsRound(null);
  let lay: Mindmap3dLayout = layOf(open);
  /** a fold's tween */
  let tw: { from: MindmapLayout; plan: MapTweenItem[]; zPlan?: MapTweenItem[]; t0: number; k: number } | null = null;
  /** THE MORPH's growth held: each file's and leaf's growth now (null: none held) */
  let growing: ((ref: string) => number) | null = null;
  let tagsNow: TagFrame[] = [];
  let notesNow: NoteFrame[] = [];
  const tagAt: Map<string, TagFrame> = new Map(), noteAt: Map<string, NoteFrame> = new Map();
  let lk: MindmapLook = { focus: null, hoverTag: null, hoverNote: null, note: null, bands: true };
  /** (feat_map-labels) each file's label's ink and underline now */
  const inkC: Map<string, THREE.Color> = new Map(), lineC: Map<string, THREE.Color> = new Map();
  /** (the shared colours) each label's leader (read on the paper), and a note label's ink and underline, by note */
  const leadC: Map<string, number> = new Map(), noteInk: Map<string, { ink: number; line: number; lead: number }> = new Map();
  const woodC: Map<string, THREE.Color> = new Map(), knotC: Map<string, THREE.Color> = new Map(), labelC: Map<string, THREE.Color> = new Map(), leafC: Map<string, THREE.Color> = new Map(), budC: Map<string, THREE.Color> = new Map();

  const tiltOf = (n: MapNote): number => (isRad ? 0 : n.cols > 1 ? -((n.col - (n.cols - 1) / 2) / ((n.cols - 1) / 2)) * 0.32 : 0);
  // (the radial tree's own fields, 0 on the flat map and the carousel)
  const zOf = (t: MapTag | MapNote): number => (isRad ? (t as RadialTag).z : 0);
  const phiOf = (n: MapNote): number => (isRad ? (n as RadialNote).phi : 0);
  const rrOf = (n: MapNote): number => (isRad ? (n as RadialNote).rr : 0);
  /** a file's link start up its parent's stalk, over the parent's stalk top (0 now the radial tree has no tiers) */
  const liftOf = (l: MindmapLayout, t: MapTag): number => {
    if (!isRad || t.parent === null) { return 0; }
    const p: MapTag | undefined = l.tag.get(t.parent);
    return p === undefined ? 0 : (t as RadialTag).from - p.stalkTop;
  };
  /** a layout read with z for x (the fold tween's plan in z) */
  const swapXZ = (l: MindmapLayout): MindmapLayout => {
    const tags: MapTag[] = l.tags.map((t: MapTag) => ({ ...t, x: (t as RadialTag).z }));
    const notes: MapNote[] = l.notes.map((n: MapNote) => ({ ...n, x: (n as RadialNote).z }));
    return { ...l, tags, notes, tag: new Map(tags.map((t: MapTag) => [t.ref, t])), note: new Map(notes.map((n: MapNote) => [n.ref, n])) };
  };
  const ease = (k: number): number => k * k * (3 - 2 * k);
  /** the frame at tween time k (0 the old layout, 1 the new) */
  const frameAt = (k: number): void => {
    tagsNow = []; notesNow = [];
    tagAt.clear(); noteAt.clear();
    const lt: number = mt.labelLift + mt.labelH;
    const add = (t: TagFrame): void => { tagsNow.push(t); tagAt.set(t.ref, t); };
    if (tw === null || k >= 1) {
      for (const t of lay.tags) { add({ ref: t.ref, parent: t.parent, depth: t.depth, x: t.x, y: t.y, z: zOf(t), top: t.stalkTop, lift: liftOf(lay, t), s: 1, open: t.open, kids: t.kids.length > 0 }); }
      for (const n of lay.notes) { const f: NoteFrame = { ref: n.ref, tag: n.tag, x: n.x, y: n.y, z: zOf(n), s: 1, tilt: tiltOf(n), phi: phiOf(n), rr: rrOf(n) }; notesNow.push(f); noteAt.set(n.ref, f); }
      return;
    }
    const e: number = ease(k);
    const B: MindmapLayout = tw.from, A: MindmapLayout = lay;
    tw.plan.forEach((it: MapTweenItem, i: number): void => {
      const x: number = it.from[0] + (it.to[0] - it.from[0]) * e, y: number = it.from[1] + (it.to[1] - it.from[1]) * e, s: number = it.from[2] + (it.to[2] - it.from[2]) * e;
      // (the radial tree's z: the same plan, read with z for x)
      const iz: MapTweenItem | undefined = tw?.zPlan?.[i];
      const z: number = iz === undefined ? 0 : iz.from[0] + (iz.to[0] - iz.from[0]) * e;
      if (it.kind === 'tag') {
        const a: MapTag | undefined = A.tag.get(it.id), b: MapTag | undefined = B.tag.get(it.id);
        const t: MapTag = (a ?? b) as MapTag;
        const top0: number = b !== undefined ? b.stalkTop - b.y : lt, top1: number = a !== undefined ? a.stalkTop - a.y : lt;
        const lift: number = a !== undefined ? liftOf(A, a) : liftOf(B, b as MapTag);
        add({ ref: it.id, parent: t.parent, depth: t.depth, x, y, z, top: y + top0 + (top1 - top0) * e, lift, s, open: a?.open ?? b?.open ?? false, kids: (a?.kids.length ?? 0) + (b?.kids.length ?? 0) > 0 });
      } else {
        const n: MapNote = (A.note.get(it.id) ?? B.note.get(it.id)) as MapNote;
        const f: NoteFrame = { ref: it.id, tag: n.tag, x, y, z, s, tilt: tiltOf(n) * s, phi: phiOf(n), rr: rrOf(n) * s };
        notesNow.push(f); noteAt.set(it.id, f);
      }
    });
  };
  /** THE MORPH's frame: the landed layout, each file and leaf grown by its
      own share e out of its parent as it stands now (a file out of where its
      link leaves its parent's stalk, a leaf off its file's knot); the trunk's
      knot stands, its stalk grows */
  const growFrame = (eOf: (ref: string) => number): void => {
    tagsNow = []; notesNow = [];
    tagAt.clear(); noteAt.clear();
    const lt: number = mt.labelLift + mt.labelH;
    const clamp = (x: number): number => Math.min(1, Math.max(0, x));
    for (const t of [...lay.tags].sort((a: MapTag, b: MapTag) => a.depth - b.depth)) {
      const e: number = clamp(eOf(t.ref));
      const p: MapTag | undefined = t.parent === null ? undefined : lay.tag.get(t.parent);
      const pf: TagFrame | undefined = t.parent === null ? undefined : tagAt.get(t.parent);
      const lift: number = liftOf(lay, t);
      let x: number = t.x, y: number = t.y, z: number = zOf(t), s: number = 1;
      if (p !== undefined && pf !== undefined) {
        // (out of where its link leaves the parent's stalk: landed, and now)
        const o1: number = (isRad ? p.stalkTop + lift : p.stalkTop), o: number = isRad ? pf.top + lift : pf.top;
        x = pf.x + (t.x - p.x) * e; y = o + (t.y - o1) * e; z = pf.z + (zOf(t) - zOf(p)) * e; s = e;
      }
      const top1: number = t.stalkTop - t.y;
      const f: TagFrame = { ref: t.ref, parent: t.parent, depth: t.depth, x, y, z, top: y + lt + (top1 - lt) * e, lift, s, open: t.open, kids: t.kids.length > 0 };
      tagsNow.push(f); tagAt.set(t.ref, f);
    }
    for (const n of lay.notes) {
      const p: MapTag | undefined = lay.tag.get(n.tag), pf: TagFrame | undefined = tagAt.get(n.tag);
      if (p === undefined || pf === undefined) { continue; }
      const e: number = clamp(eOf(n.ref));
      const f: NoteFrame = { ref: n.ref, tag: n.tag, x: pf.x + (n.x - p.x) * e, y: pf.y + (n.y - p.y) * e, z: pf.z + (zOf(n) - zOf(p)) * e, s: e, tilt: tiltOf(n) * e, phi: phiOf(n), rr: rrOf(n) * e };
      notesNow.push(f); noteAt.set(n.ref, f);
    }
  };

  /* --- colours ------------------------------------------------------------------------- */

  const hsl: { h: number; s: number; l: number } = { h: 0, s: 0, l: 0 };
  const subtree = (t: string): Set<string> => {
    const out: Set<string> = new Set();
    const stack: string[] = [t];
    while (stack.length > 0) { const c: string = stack.pop() as string; out.add(c); stack.push(...(idx.get(c)?.kids ?? [])); }
    return out;
  };
  const pathOf = (t: string | null): Set<string> => {
    const out: Set<string> = new Set();
    for (let c: string | null = t; c !== null; c = idx.get(c)?.parent ?? null) { out.add(c); }
    return out;
  };
  /** the labels a look and the setting ask for, among the files and notes shown now */
  const wantsNow = (): MapLabelWant[] => {
    const files: string[] = tagsNow.filter((t: TagFrame) => t.s >= 0.2).map((t: TagFrame) => t.ref);
    // (the den's scene labels, until it moves over: the old rule, the hovered file or the hovered leaf's file)
    if (!overlay) {
      return files.filter((f: string) => mapLabelShown(f, lk, (n: string) => noteTag.get(n)))
        .map((f: string): MapLabelWant => ({ key: mapLabelKeyOf('file', f), kind: 'file', ref: f, text: mapLabelText('file', f), prio: 0, forced: true, rank: 0 }));
    }
    const near: Set<string> = nearNow();
    return mapLabelWants(files, (r: string) => (noteAt.get(r)?.s ?? 0) >= 0.2, lk, labelMode, labelGarden,
      // (front files first: a file faded behind the pivot yields to one before it; (tree site only) the near layer, then the nearest, before the rest)
      (r: string) => (near.has(r) ? 0 : 50) + (isRad ? backOf(r) * 40 : (idx.get(r)?.depth ?? 0) + (radFade.get(r) ?? 0) * 20));
  };
  /** (tree site only) the 3d tree's near layer: focused, the focus path and the focus's children (a hover adds only its own
      label, forced); else the hovered path */
  const nearNow = (): Set<string> => {
    if (mapFocused(lk)) {
      const out: Set<string> = pathOf(lk.focus ?? (lk.note === null ? null : noteTag.get(lk.note) ?? null));
      if (lk.focus !== null) { for (const k of idx.get(lk.focus)?.kids ?? []) { out.add(k); } }
      return out;
    }
    return new Set([...pathOf(lk.hoverTag), ...pathOf(lk.hoverNote === null ? null : noteTag.get(lk.hoverNote) ?? null)]);
  };
  /** (tree site only) how far back a file stands as the camera looks now: 0 the nearest, 1 the farthest */
  const backOf = (f: string): number => {
    const k: number = Math.min(1, Math.max(0, ((radAhead.get(f) ?? 0) + MAP_LABEL_LAYER.reach) / (2 * MAP_LABEL_LAYER.reach)));
    return k * k * (3 - 2 * k);
  };
  /** the goals again (the look moved): each label asked for as last placed
      (a forced one shown until placed), the rest out; at once under
      reduced motion, else a fade */
  const updateVis = (): void => {
    if (!hoverLabels) { return; }
    const was: Map<string, MapLabelPlaced> = new Map(placedNow.map((p: MapLabelPlaced) => [p.key, p]));
    const goals: Map<string, number> = new Map();
    for (const w of wantsNow()) {
      const p: MapLabelPlaced | undefined = was.get(w.key);
      goals.set(w.key, p !== undefined ? (p.shown ? p.dim : 0) : w.forced ? 1 : 0);
    }
    const moving: boolean = fader.moving();
    if (fader.setGoals(goals) && !moving) { visAt = null; }
  };
  /** the fade a tick on: each label toward its goal, labelFade ms end to end */
  const stepVis = (now: number): void => {
    if (!fader.moving()) { return; }
    if (now === Infinity) { fader.step(Infinity); return; }
    if (visAt === null) { visAt = now; return; }
    const d: number = Math.max(0, now - visAt);
    visAt = now;
    fader.step(d);
  };
  const visOf = (ref: string): number => (hoverLabels ? fader.alpha(`file:${ref}`) : 1);
  /** (the shared colours) each file's parent and children, as the 2d map reads them */
  const parentOf2: Map<string, string | null> = new Map([...idx.values()].map((t: TagInfo): [string, string | null] => [t.ref, t.parent]));
  const kidsOf2: Map<string, string[]> = new Map([...idx.values()].map((t: TagInfo): [string, string[]] => [t.ref, t.kids]));
  /** ONE COLOUR SOURCE: the 2d map's colours and tints, as its drawing wears them */
  const paintShared = (colors: NonNullable<MindmapOpts['colors']>): void => {
    const c: FlatColors = colors(lk.focus, lk.bands, lk.doctype === true);
    const flk: FlatLook = { focus: lk.focus, hoverTag: lk.hoverTag, hoverNote: lk.hoverNote, note: lk.note, touched: lk.touched };
    const z = flatSets(parentOf2, kidsOf2, flk);
    // (the den's, the one bark given: the trunk stays the organic tree's own bark, its foot the organic foot's)
    if (opts.bark === undefined) { barkC.setHex(c.bark); footC.setHex(c.bark); }
    for (const t of idx.values()) {
      const w: number = tintBranch(c, z, flk, t.ref), bud: number = tintBud(c, z, t.ref);
      woodC.set(t.ref, new THREE.Color(w)); budC.set(t.ref, new THREE.Color(bud)); labelC.set(t.ref, new THREE.Color(c.ink));
      // (the label's colours from the chip's token pair, as the 2d map's: labelColors)
      const lc = labelColors(c, z, flk, 'file', t.ref, t.ref);
      inkC.set(t.ref, new THREE.Color(lc.ink)); lineC.set(t.ref, new THREE.Color(lc.line)); leadC.set(t.ref, lc.lead);
      // (the focus's knot warmed as the 2d map's: its wood or its bud toward the warm)
      if (t.ref === mapSelectedFocus(lk)) { knotC.set(t.ref, new THREE.Color(mixHex(w, c.warm, 0.65))); budC.set(t.ref, new THREE.Color(mixHex(bud, c.warm, 0.65))); } else { knotC.delete(t.ref); }
      for (const n of t.notes) { leafC.set(n, new THREE.Color(tintLeaf(c, z, flk, n, t.ref))); }
    }
    // (a note label's colours: only the shown labels' are asked for, a note's when it is painted)
    noteInk.clear();
    noteLabelColors = (n: string, file: string) => labelColors(c, z, flk, 'note', n, file);
  };
  let noteLabelColors: ((n: string, file: string) => { ink: number; line: number; lead: number }) | null = null;
  const paint = (): void => {
    if (opts.colors !== undefined) { paintShared(opts.colors); return; }
    const bands: { order: string[]; band: Map<string, number> } | null = lk.bands ? regionBands(idx, lk.focus) : null;
    const nb: number = bands?.order.length ?? 0;
    const inFocus: Set<string> | null = lk.focus !== null && idx.has(lk.focus) ? subtree(lk.focus) : null;
    const focusPath: Set<string> = pathOf(lk.focus);
    const hoverSub: Set<string> | null = lk.hoverTag !== null && idx.has(lk.hoverTag) ? subtree(lk.hoverTag) : null;
    const hoverPath: Set<string> = pathOf(lk.hoverTag);
    const touched: Set<string> = new Set(lk.touched ?? []);
    for (const t of idx.values()) {
      const b: number | undefined = bands !== null && nb > 1 ? bands.band.get(t.ref) : undefined;
      // (the flat map: the original mindmap's wood, halfway to its band; the 3D shapes: the one bark's tint)
      const w: THREE.Color = new THREE.Color(t.parent === null ? bark : (flat ? mapFlatWoodTone : mapWoodTone)(bark, tone, b, nb));
      const l: THREE.Color = new THREE.Color(b !== undefined ? mapBandOf(tone, b, nb) : LABEL_BASE);
      if (b !== undefined) { l.lerp(WHITE, 0.5); }
      const bud: THREE.Color = new THREE.Color(pal.young).lerp(new THREE.Color(b !== undefined ? mapBandOf(tone, b, nb) : pal.old), 0.45);
      const out: boolean = inFocus !== null && !inFocus.has(t.ref) && !focusPath.has(t.ref);
      if (out) { w.lerp(dimC, 0.45); l.lerp(dimC, 0.55); bud.lerp(dimC, 0.5); }
      if (hoverSub !== null && hoverSub.has(t.ref)) { w.lerp(WHITE, 0.22); l.lerp(WHITE, 0.3); bud.lerp(WHITE, 0.2); }
      const onFocusPath: boolean = lk.focus !== null && focusPath.has(t.ref) && t.ref !== lk.focus;
      // (feat_map-labels, the overlay's map: the hovered path a lighter warm than the focus path's, as the 2d map's)
      if (overlay) { if (onFocusPath) { w.lerp(WARM, MAP_FOCUS_PATH_WARM); } else if (hoverPath.has(t.ref)) { w.lerp(WARM, mapHoverPathWarm(lk)); } }
      else if (hoverPath.has(t.ref) || onFocusPath) { w.lerp(WARM, hoverPath.has(t.ref) ? 0.5 : 0.3); }
      if (t.ref === lk.focus) { l.lerp(WARM, 0.45); }
      woodC.set(t.ref, w); labelC.set(t.ref, l); budC.set(t.ref, bud);
      // (feat_map-labels: the overlay's label, the 2d map's: a light ink, warmed on the focus, faded out of it; its underline its band's)
      const ink: THREE.Color = new THREE.Color(LABEL_INK), line: THREE.Color = new THREE.Color(b !== undefined ? mapBandOf(tone, b, nb) : LABEL_BASE);
      if (out) { ink.lerp(new THREE.Color(CHIP_C), 0.5); line.lerp(dimC, 0.55); }
      if (t.ref === lk.focus) { ink.lerp(new THREE.Color(INK_WARM), 0.45); }
      inkC.set(t.ref, ink); lineC.set(t.ref, line);
      // (the keyboard walk's cue on the 3D shapes: the focused knot glows, its
      // wood and bud warmed toward the pick's gold; the flat map, as the
      // original, shows its focus by its label, warmed)
      if (t.ref === lk.focus && !flat) { knotC.set(t.ref, w.clone().lerp(PICK, MAP_LOOK.focusGlow)); budC.set(t.ref, bud.clone().lerp(PICK, MAP_LOOK.focusGlow)); } else { knotC.delete(t.ref); }
      for (const n of t.notes) {
        const c: THREE.Color = (leafBase.get(n) as THREE.Color).clone();
        if (lk.doctype === true) {
          // (the organic tree's doctype dress: the doctype's hue at the leaf's own lightness)
          const h1: { h: number; s: number; l: number } = { h: 0, s: 0, l: 0 }, h2: { h: number; s: number; l: number } = { h: 0, s: 0, l: 0 };
          c.getHSL(h1);
          c.setHex(noteDoctype(n).color).getHSL(h2);
          c.setHSL(h2.h, h2.s * 0.85, Math.min(0.72, Math.max(0.36, (h1.l + h2.l) / 2)));
        } else if (b !== undefined) {
          const tb: { dh: number; dl: number } = bandTone(b, nb);
          c.getHSL(hsl);
          c.setHSL((hsl.h + tb.dh + 1) % 1, Math.min(1, hsl.s + 0.12), Math.min(0.9, Math.max(0.1, hsl.l + tb.dl)));
        }
        if (out || (inFocus !== null && !inFocus.has(t.ref))) { c.lerp(dimC, 0.5); }
        else if (hoverSub !== null && hoverSub.has(t.ref)) { c.lerp(WHITE, 0.14); }
        // (feat_map-labels: a hovered leaf is named by its label, never lit or swollen; the picked one glows)
        // (the overlay's map: the picked leaf gilded by the one tint both maps wear, never swollen)
        if (overlay && n === lk.note) { c.setHex(mapPickedLeaf(c.getHex(), pal.glow > 0)); } else if (n === lk.note || (!overlay && n === lk.hoverNote)) { if (pal.glow > 0) { c.multiplyScalar(1.6); } else { c.lerp(WHITE, 0.3); } }
        if (n === lk.note) { if (!overlay) { c.lerp(PICK, 0.4); } } else if (touched.has(n)) { c.lerp(PICK, 0.28); }
        leafC.set(n, c);
      }
    }
  };

  /* --- drawing ------------------------------------------------------------------------- */

  const mm: THREE.Matrix4 = new THREE.Matrix4();
  const qq: THREE.Quaternion = new THREE.Quaternion(), qt: THREE.Quaternion = new THREE.Quaternion();
  const pv: THREE.Vector3 = new THREE.Vector3(), sv: THREE.Vector3 = new THREE.Vector3(), dv: THREE.Vector3 = new THREE.Vector3();
  const UP: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
  /** a leaf card stood up: its length (+z) up the world, its face (+y) to the camera (+z) */
  const STAND: THREE.Quaternion = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)));
  const ZAX: THREE.Vector3 = new THREE.Vector3(0, 0, 1);
  let woodN: number = 0;
  /** each wood instance's file (its colour's owner; null the trunk's bare bark) */
  let woodOwner: Array<string | null> = [];
  const barkC: THREE.Color = new THREE.Color(bark), footC: THREE.Color = new THREE.Color(footBark);
  if (opts.colors !== undefined && opts.bark === undefined) { const c0: FlatColors = opts.colors(null, true, false); barkC.setHex(c0.bark); footC.setHex(c0.bark); }
  const fadeC: THREE.Color = new THREE.Color();
  /** a colour as its file wears it now: on a page turned away, or (the radial
      tree) behind the pivot or far off, it recedes toward the air */
  const fadeOf = (tag: string): number => {
    if (isRad) { return radFade.get(tag) ?? 0; }
    const pg: number = pageOfTag(tag);
    return pg >= 0 ? pageFade[pg] : 0;
  };
  const faded = (c: THREE.Color, tag: string): THREE.Color => {
    const k: number = fadeOf(tag);
    return k > 0 ? fadeC.copy(c).lerp(dimC, k) : c;
  };
  /** THE WOOD'S BLEND (feat_den-map-port): with the shared colours and the
      one bark both given (the den's), the morph takes the wood from the one
      bark (the organic tree's, a band only a tint over it) to the band
      colours along its own progress (woodMix): 1 the bands (at rest) */
  let mixK: number = 1;
  const mixC: THREE.Color = new THREE.Color();
  const oneFoot: THREE.Color = new THREE.Color(footBark);
  let oneBark: Map<string, THREE.Color> | null = null;
  const oneBarkOf = (owner: string): THREE.Color => {
    if (oneBark === null) {
      const rb = regionBands(idx, null);
      const nb: number = rb.order.length;
      oneBark = new Map([...idx.values()].map((t: TagInfo): [string, THREE.Color] => [t.ref, new THREE.Color(t.parent === null ? bark : mapWoodTone(bark, tone, nb > 1 ? rb.band.get(t.ref) : undefined, nb))]));
    }
    return oneBark.get(owner) ?? barkC;
  };
  const woodBase = (owner: string | null): THREE.Color => {
    const c: THREE.Color = owner === null ? footC : woodC.get(owner) ?? barkC;
    if (mixK >= 1) { return c; }
    return mixC.copy(owner === null ? oneFoot : oneBarkOf(owner)).lerp(c, mixK);
  };
  const woodColor = (owner: string | null): THREE.Color => (owner === null ? woodBase(null) : faded(woodBase(owner), owner));
  const blockSet: Set<string> = new Set();
  const segment = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, owner: string | null): void => {
    dv.set(bx - ax, by - ay, bz - az);
    const len: number = dv.length();
    if (len < 1e-6 || r <= 0) { return; }
    dv.multiplyScalar(1 / len);
    qq.setFromUnitVectors(UP, dv);
    // (a touch longer at its foot, so a bend shows no notch)
    const ext: number = Math.min(r * 0.6, len * 0.5);
    pv.set(ax - dv.x * ext, ay - dv.y * ext, az - dv.z * ext);
    sv.set(r, len + ext, r);
    mm.compose(pv, qq, sv);
    wood.ensure(woodN + 1);
    wood.mesh.setMatrixAt(woodN, mm);
    wood.mesh.setColorAt(woodN, woodColor(owner));
    woodOwner[woodN] = owner;
    woodN++;
  };
  /** a block at grid cell (i, j, k) (the flat map's all at k 0) */
  const blockAt = (i: number, j: number, k: number, owner: string | null): void => {
    const key: string = `${i},${j},${k}`;
    if (blockSet.has(key)) { return; }
    blockSet.add(key);
    pv.set(i * block, j * block, k * block + MAP_LOOK.z.wood);
    sv.set(block, block, block);
    mm.compose(pv, qq.identity(), sv);
    wood.ensure(woodN + 1);
    wood.mesh.setMatrixAt(woodN, mm);
    wood.mesh.setColorAt(woodN, woodColor(owner));
    woodOwner[woodN] = owner;
    woodN++;
  };
  /** a run of wood along points of page `pg`'s frame, r0 to r1, its colour
      its file's: tubes, or stepped blocks */
  const run = (pts0: Array<[number, number, number]>, r0: number, r1: number, c: string | null, pg: number): void => {
    const pts: Array<[number, number, number]> = is3d ? pts0.map(([x, y, z]) => P(pg, x, y, z)) : pts0;
    if (!blocks) {
      for (let i = 1; i < pts.length; i++) {
        const t: number = (i - 0.5) / (pts.length - 1);
        segment(pts[i - 1][0], pts[i - 1][1], pts[i - 1][2], pts[i][0], pts[i][1], pts[i][2], r0 + (r1 - r0) * t, c);
      }
      return;
    }
    // BLOCK WOOD: the line sampled every half block, each sample's cell (and
    // its width's square, across the run's own plane) on the grid; a
    // diagonal step fills its corner, so the run steps as stacked blocks do.
    // (On the carousel the grid is the world's: a turned page steps in x and z too)
    let pi: number | null = null, pj: number | null = null, pk: number | null = null;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay, az] = pts[i - 1], [bx, by, bz] = pts[i];
      const n: number = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / (block / 2)));
      for (let k = 0; k <= n; k++) {
        const t: number = (i - 1 + k / n) / (pts.length - 1);
        const x: number = ax + ((bx - ax) * k) / n, y: number = ay + ((by - ay) * k) / n, z: number = az + ((bz - az) * k) / n;
        const ci: number = Math.round(x / block), cj: number = Math.round(y / block), ck: number = bill ? Math.round((z - MAP_LOOK.z.wood) / block) : 0;
        const w: number = Math.max(1, Math.round((2 * (r0 + (r1 - r0) * t)) / block));
        if (pi !== null && pj !== null && pk !== null) {
          if (ci !== pi && cj !== pj) { blockAt(ci, pj, pk, c); }
          if (ck !== pk && (ci !== pi || cj !== pj)) { blockAt(ci, cj, pk, c); }
        }
        const lo: number = -Math.floor((w - 1) / 2);
        for (let a = lo; a < lo + w; a++) { for (let b = lo; b < lo + w; b++) { blockAt(ci + a, cj + b, ck, c); } }
        pi = ci; pj = cj; pk = ck;
      }
    }
  };
  const curve = (x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, n: number): Array<[number, number, number]> => {
    const out: Array<[number, number, number]> = [];
    for (let i = 0; i <= n; i++) { const [x, y] = linkAt(x0, y0, x1, y1, i / n); out.push([x, y, z0 + (z1 - z0) * (i / n)]); }
    return out;
  };
  const tmpC: THREE.Color = new THREE.Color();
  const qPage: THREE.Quaternion = new THREE.Quaternion();
  const XAX: THREE.Vector3 = new THREE.Vector3(1, 0, 0);
  /** THE RADIAL TREE's leaf: its base on its ring, leaning out along its bearing (a leaf's middle at s of its length) */
  const radLeafAt = (n: { x: number; y: number; z: number; phi: number }, s: number, out: THREE.Vector3): THREE.Vector3 => {
    const k: number = mt.leaf * s * 0.5, lean: number = MAP_RADIAL.leafRing.tilt;
    return out.set(n.x + Math.cos(n.phi) * Math.sin(lean) * k, n.y + Math.cos(lean) * k, n.z + Math.sin(n.phi) * Math.sin(lean) * k);
  };
  /** a leaf's place: stood up on its row (in its page), the picked one swollen (a hovered one as it stands) */
  const placeLeaf = (i: number, n: NoteFrame): void => {
    const L: number = mt.leaf, z: number = MAP_LOOK.z.leaf;
    const pg: number = pageOfTag(n.tag);
    const swell: number = overlay ? 1 : n.ref === lk.note ? 1.3 : n.ref === lk.hoverNote ? 1.35 : 1;
    const s: number = L * n.s * swell;
    if (isRad) {
      if (grid) {
        // (a cube: square to the world, its middle where a leaf's would be)
        const k: number = s / (2 * CUBE.h + 2 * CUBE.pillow) * 0.9;
        radLeafAt(n, n.s * swell * 0.96, pv);
        pv.y -= (CUBE.top - CUBE.h) * k;
        mm.compose(pv, qq.identity(), sv.set(k, k, k));
      } else {
        // (stood up, leant out by the ring's lean, turned to face out along its bearing)
        qq.copy(STAND).premultiply(qt.setFromAxisAngle(XAX, MAP_RADIAL.leafRing.tilt)).premultiply(qPage.setFromAxisAngle(UP, Math.PI / 2 - n.phi));
        mm.compose(pv.set(n.x, n.y, n.z), qq, sv.set(s, s, s));
      }
      leaves.mesh.setMatrixAt(i, mm);
      return;
    }
    if (grid) {
      // a grid leaf (a cube): square to the world, its middle up its row
      const k: number = s / (2 * CUBE.h + 2 * CUBE.pillow) * 0.9;
      pv.set(...P(pg, n.x, n.y + L * 0.48 - (CUBE.top - CUBE.h) * k, z - CUBE.z * k));
      mm.compose(pv, qq.identity(), sv.set(k, k, k));
    } else {
      qq.copy(STAND).premultiply(qt.setFromAxisAngle(ZAX, n.tilt));
      if (is3d) { qq.premultiply(qPage.setFromAxisAngle(UP, -pageTh(pg))); }
      pv.set(...P(pg, n.x, n.y, z));
      mm.compose(pv, qq, sv.set(s, s, s));
    }
    leaves.mesh.setMatrixAt(i, mm);
  };
  /** a label's colour and opacity, written to its quad's four corners */
  const labelRGBA = (q: number, c: THREE.Color, a: number): void => {
    for (let v = 0; v < 4; v++) { const o: number = (q * 4 + v) * 4; lCol[o] = c.r; lCol[o + 1] = c.g; lCol[o + 2] = c.b; lCol[o + 3] = a; }
  };
  const knotColor = (t: TagFrame): THREE.Color => faded((t.open ? knotC.get(t.ref) ?? (woodC.has(t.ref) ? woodBase(t.ref) : undefined) : budC.get(t.ref)) ?? WHITE, t.ref);
  const leafColorNow = (n: NoteFrame): THREE.Color => faded(leafC.get(n.ref) ?? WHITE, n.tag);
  const alphaOf = (ref: string): number => { if (isRad) { return radAlpha.get(ref) ?? 1; } const pg: number = pageOfTag(ref); return pg >= 0 ? pageAlpha[pg] : 1; };
  const BADGE: THREE.Color = new THREE.Color(0xffe2a0);
  /** the look alone changed: every instance recoloured by its owner, no geometry rebuilt */
  const recolor = (): void => {
    for (let i = 0; i < woodN; i++) { wood.mesh.setColorAt(i, woodColor(woodOwner[i])); }
    if (wood.mesh.instanceColor !== null) { wood.mesh.instanceColor.needsUpdate = true; }
    tagsNow.forEach((t: TagFrame, i: number) => { knots.mesh.setColorAt(i, knotColor(t)); });
    if (knots.mesh.instanceColor !== null) { knots.mesh.instanceColor.needsUpdate = true; }
    notesNow.forEach((n: NoteFrame, i: number) => { leaves.mesh.setColorAt(i, leafColorNow(n)); });
    if (leaves.mesh.instanceColor !== null) { leaves.mesh.instanceColor.needsUpdate = true; }
    for (const t of tagsNow) {
      const q: number = (tagSlot.get(t.ref) as number) * 2;
      labelRGBA(q, labelC.get(t.ref) ?? WHITE, overlay ? 0 : alphaOf(t.ref) * visOf(t.ref));
      if (!t.open) { labelRGBA(q + 1, BADGE, alphaOf(t.ref)); }
    }
    (labelGeo.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
  };
  const cA: THREE.Vector3 = new THREE.Vector3();
  const writeLabels = (): void => {
    lPos.fill(0);
    /** a quad from (x0, y0) to (x1, y1) of page pg's frame at depth z: flat in
        the page, or (3D) a billboard round its middle, square to the camera */
    const quad = (q: number, pg: number, x0: number, y0: number, x1: number, y1: number, z: number, e: { u0: number; v0: number; u1: number; v1: number }, c: THREE.Color, a: number): void => {
      let Pq: number[];
      if (is3d) {
        cA.set(...P(pg, (x0 + x1) / 2, (y0 + y1) / 2, z));
        const hw: number = (x1 - x0) / 2, hh: number = (y1 - y0) / 2;
        Pq = [];
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          Pq.push(cA.x + camR.x * hw * sx + camU.x * hh * sy, cA.y + camR.y * hw * sx + camU.y * hh * sy, cA.z + camR.z * hw * sx + camU.z * hh * sy);
        }
      } else {
        Pq = [x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z];
      }
      const U: number[] = [e.u0, e.v0, e.u1, e.v0, e.u1, e.v1, e.u0, e.v1];
      for (let v = 0; v < 4; v++) {
        lPos[(q * 4 + v) * 3] = Pq[v * 3]; lPos[(q * 4 + v) * 3 + 1] = Pq[v * 3 + 1]; lPos[(q * 4 + v) * 3 + 2] = Pq[v * 3 + 2];
        lUv[(q * 4 + v) * 2] = U[v * 2]; lUv[(q * 4 + v) * 2 + 1] = U[v * 2 + 1];
      }
      labelRGBA(q, c, a);
    };
    /** (the radial tree: a billboard round a world point, its middle `dx` along the camera's right) */
    const bquad = (q: number, t: TagFrame, dx: number, y0: number, hw: number, hh: number, e: { u0: number; v0: number; u1: number; v1: number }, c: THREE.Color, a: number): void => {
      // (grown with its distance from its foot, stood off its stalk toward the camera)
      const ls: number = radLS.get(t.ref) ?? 1;
      hw *= ls; hh *= ls; dx *= ls;
      cA.set(t.x + camR.x * dx + camBack.x * MAP_LOOK.toward, y0 + hh + camR.y * dx + camBack.y * MAP_LOOK.toward, t.z + camR.z * dx + camBack.z * MAP_LOOK.toward);
      const Pq: number[] = [];
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        Pq.push(cA.x + camR.x * hw * sx + camU.x * hh * sy, cA.y + camR.y * hw * sx + camU.y * hh * sy, cA.z + camR.z * hw * sx + camU.z * hh * sy);
      }
      const U: number[] = [e.u0, e.v0, e.u1, e.v0, e.u1, e.v1, e.u0, e.v1];
      for (let v = 0; v < 4; v++) {
        lPos[(q * 4 + v) * 3] = Pq[v * 3]; lPos[(q * 4 + v) * 3 + 1] = Pq[v * 3 + 1]; lPos[(q * 4 + v) * 3 + 2] = Pq[v * 3 + 2];
        lUv[(q * 4 + v) * 2] = U[v * 2]; lUv[(q * 4 + v) * 2 + 1] = U[v * 2 + 1];
      }
      labelRGBA(q, c, a);
    };
    for (const t of tagsNow) {
      const slot: number = tagSlot.get(t.ref) as number;
      const pg: number = pageOfTag(t.ref);
      const e: AtlasEntry = atlas.entries.get(t.ref.replace(/^i\./, '')) as AtlasEntry;
      const h: number = mt.labelH * 0.9 * t.s;
      const lay1: MapTag | undefined = lay.tag.get(t.ref) ?? tw?.from.tag.get(t.ref);
      const box: number = lay1?.labelW ?? h * e.aspect;
      const w: number = Math.min(box, h * e.aspect);
      const yb: number = t.y + mt.labelLift + (mt.labelH - h) / 2;
      // (the radial tree's names are the overlay's, feat_map-labels: none in the scene)
      if (overlay) { labelRGBA(slot * 2, WHITE, 0); }
      else if (isRad) { bquad(slot * 2, t, 0, yb, w / 2, h / 2, e, labelC.get(t.ref) ?? WHITE, alphaOf(t.ref) * visOf(t.ref)); }
      else { quad(slot * 2, pg, t.x - w / 2, yb, t.x + w / 2, yb + h, MAP_LOOK.z.label, e, labelC.get(t.ref) ?? WHITE, alphaOf(t.ref)); }
      if (!t.open) {
        const be: AtlasEntry = atlas.entries.get(foldCount((idx.get(t.ref) as TagInfo).total)) as AtlasEntry;
        const bh: number = mt.knot * 1.5 * t.s;
        const bw: number = Math.min(foldCountWidth((idx.get(t.ref) as TagInfo).total, mt), bh * be.aspect);
        const bx: number = t.x + mt.knot * 1.25 + 0.08;
        if (isRad) { bquad(slot * 2 + 1, t, mt.knot * 1.25 + 0.08 + bw / 2, t.y - bh / 2, bw / 2, bh / 2, be, tmpC.copy(BADGE), alphaOf(t.ref)); }
        else { quad(slot * 2 + 1, pg, bx, t.y - bh / 2, bx + bw, t.y + bh / 2, MAP_LOOK.z.label + 0.01, be, tmpC.copy(BADGE), alphaOf(t.ref)); }
      }
    }
    (labelGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    (labelGeo.getAttribute('uv') as THREE.BufferAttribute).needsUpdate = true;
    (labelGeo.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
  };
  const draw = (): void => {
    woodN = 0;
    woodOwner = [];
    blockSet.clear();
    const z: typeof MAP_LOOK.z = MAP_LOOK.z;
    const root: TagFrame | undefined = tagsNow[0];
    if (isRad) { drawRadial(root); finishDraw(); return; }
    // the trunk first (instance 0 wears the bare bark)
    if (root !== undefined) {
      run([[0, -MAP_LOOK.trunk.h, z.wood], [root.x * 0.5, -MAP_LOOK.trunk.h * 0.45, z.wood], [root.x, root.y, z.wood]], MAP_LOOK.trunk.r, mapLinkR(0) * 1.15, null, -1);
    }
    for (const t of tagsNow) {
      const c: string = t.ref;
      const pg: number = pageOfTag(c);
      // its stalk, from the knot behind the label up through its spray
      if (t.top > t.y + mt.labelLift + mt.labelH + 1e-3 || t.kids) {
        const hasSpray: boolean = t.top > t.y + mt.labelLift + mt.labelH + 1e-3;
        const end: number = t.kids || !hasSpray ? t.top : t.top - mt.row + 0.12;
        run([[t.x, t.y, z.wood], [t.x, Math.max(t.y, end), z.wood]], mapLinkR(t.depth + 1) * 1.1 * t.s, mapLinkR(t.depth + 1) * t.s, c, pg);
      }
      if (t.parent === null) { continue; }
      const p: TagFrame | undefined = tagAt.get(t.parent);
      if (p === undefined) { continue; }
      // (a link runs in its child's page: out of the trunk's axis, for a top level file)
      run(curve(p.x, p.top, t.x, t.y - mt.knot * 0.5, z.wood, z.wood, blocks ? 16 : MAP_LOOK.seg), mapLinkR(t.depth) * Math.max(0.2, t.s), mapLinkR(t.depth + 1) * t.s, c, pg);
    }
    // the petioles, off the stalk to each leaf's base
    for (const n of notesNow) {
      const p: TagFrame | undefined = tagAt.get(n.tag);
      if (p === undefined || n.s < 0.02) { continue; }
      const c: string = n.tag;
      if (Math.abs(n.x - p.x) < 1e-3) { continue; }
      run(curve(p.x, n.y - 0.1, n.x, n.y + 0.06, z.wood, z.leaf * 0.6, MAP_LOOK.pseg), MAP_LOOK.petiole * n.s, MAP_LOOK.petiole * 0.8 * n.s, c, pageOfTag(c));
    }
    finishDraw();
  };
  /** THE RADIAL TREE's wood: the trunk, each file's stalk (up to its
      top), a rising link from its parent's stalk out to its knot,
      a petiole out to each leaf of its ring; all in the world's own frame */
  const drawRadial = (root: TagFrame | undefined): void => {
    if (root === undefined) { return; }
    // (the trunk: the organic foot's girth, held near the foot, easing to
    // the map's own at its root; the foot's colour, instance 0)
    const rTop: number = mapLinkR(0) * 1.15, h: number = MAP_LOOK.trunk.h, N: number = 8;
    // (feat_garden-map-tree, a stem: the trunk first runs on down to the
    // organic tree's foot, in a few lengths, at that girth, tapering out to its foot)
    if (stemH > 0) {
      const STEM_SEGS: number = 14;
      const sy = (i: number): number => footY() + (stemH * i) / STEM_SEGS;
      const sr = (i: number): number => trunkR + stemH * MAP_LOOK.stemTaper * (1 - i / STEM_SEGS);
      for (let i = 0; i < STEM_SEGS; i++) { run([[0, sy(i), 0], [0, sy(i + 1), 0]], sr(i), sr(i + 1), null, -1); }
    }
    const tp = (u: number): [number, number, number] => {
      // (the old trunk's bend: through its half way point at 0.45 h under the root)
      const a: number = 2 * (1 - u) * u, b: number = u * u;
      return [root.x * (0.5 * a + b), -h * (1 - u) * (1 - u) - 0.45 * h * a + root.y * b, root.z * (0.5 * a + b)];
    };
    const tr = (u: number): number => rTop + (trunkR - rTop) * (1 - u * u * (3 - 2 * u));
    for (let i = 0; i < N; i++) { run([tp(i / N), tp((i + 1) / N)], tr(i / N), tr((i + 1) / N), null, -1); }
    // (each file's highest link start: its stalk runs on up to it)
    const lead: Map<string, number> = new Map();
    for (const t of tagsNow) { if (t.parent !== null) { lead.set(t.parent, Math.max(lead.get(t.parent) ?? 0, t.lift)); } }
    const lt: number = mt.labelLift + mt.labelH;
    for (const t of tagsNow) {
      const hasSpray: boolean = t.top > t.y + lt + 1e-3;
      if (hasSpray || t.kids) {
        const end: number = t.kids || !hasSpray ? t.top + (lead.get(t.ref) ?? 0) : t.top - mt.row + 0.12;
        run([[t.x, t.y, t.z], [t.x, Math.max(t.y, end), t.z]], mapLinkR(t.depth + 1) * 1.1 * t.s, mapLinkR(t.depth + 1) * t.s, t.ref, -1);
      }
      if (t.parent === null) { continue; }
      const p: TagFrame | undefined = tagAt.get(t.parent);
      if (p === undefined) { continue; }
      const n: number = blocks ? 16 : MAP_LOOK.seg;
      const y0: number = p.top + t.lift, y1: number = t.y - mt.knot * 0.5;
      const pts: Array<[number, number, number]> = [];
      for (let i = 0; i <= n; i++) { const [u, y] = linkAt(0, y0, 1, y1, i / n); pts.push([p.x + (t.x - p.x) * u, y, p.z + (t.z - p.z) * u]); }
      run(pts, mapLinkR(t.depth) * Math.max(0.2, t.s), mapLinkR(t.depth + 1) * t.s, t.ref, -1);
    }
    for (const n of notesNow) {
      const p: TagFrame | undefined = tagAt.get(n.tag);
      if (p === undefined || n.s < 0.02) { continue; }
      const pts: Array<[number, number, number]> = [];
      for (let i = 0; i <= MAP_LOOK.pseg; i++) {
        const k: number = i / MAP_LOOK.pseg, u: number = k * k * (3 - 2 * k);
        pts.push([p.x + (n.x - p.x) * u, n.y - 0.1 + 0.16 * k, p.z + (n.z - p.z) * u]);
      }
      run(pts, MAP_LOOK.petiole * n.s, MAP_LOOK.petiole * 0.8 * n.s, n.tag, -1);
    }
  };
  /** a knot's place: an open file's wood, a folded one's bud (a little
      larger), the focused one swollen (the keyboard walk's cue) */
  const placeKnot = (i: number, t: TagFrame): void => {
    const z: typeof MAP_LOOK.z = MAP_LOOK.z;
    // (the overlay's map: the focus's knot swollen through any hover, mapSelectedFocus)
    const sel: string | null = overlay ? mapSelectedFocus(lk) : lk.focus;
    const r: number = (t.open ? mt.knot * 0.8 : mt.knot * 1.1) * t.s * (t.ref === sel && !flat ? MAP_LOOK.focusKnot : 1);
    const at: [number, number, number] = isRad ? [t.x, t.y, t.z] : P(pageOfTag(t.ref), t.x, t.y, z.knot);
    if (blocks) {
      const e: number = Math.max(block, Math.round((2 * r) / block) * block);
      pv.set(Math.round(at[0] / block) * block, Math.round(at[1] / block) * block, bill ? Math.round(at[2] / block) * block : z.knot);
      mm.compose(pv, qq.identity(), sv.set(e, e, e));
    } else {
      pv.set(...at);
      mm.compose(pv, qq.identity(), sv.set(r, r, r));
    }
    knots.mesh.setMatrixAt(i, mm);
  };
  const finishDraw = (): void => {
    wood.mesh.count = woodN;
    wood.mesh.instanceMatrix.needsUpdate = true;
    if (wood.mesh.instanceColor !== null) { wood.mesh.instanceColor.needsUpdate = true; }
    // the knots: an open file's wood, a folded one's bud (a little larger)
    knots.ensure(tagsNow.length);
    tagsNow.forEach((t: TagFrame, i: number) => {
      placeKnot(i, t);
      knots.mesh.setColorAt(i, knotColor(t));
    });
    knots.mesh.count = tagsNow.length;
    knots.mesh.instanceMatrix.needsUpdate = true;
    if (knots.mesh.instanceColor !== null) { knots.mesh.instanceColor.needsUpdate = true; }
    // the leaves
    leaves.ensure(notesNow.length);
    notesNow.forEach((n: NoteFrame, i: number) => {
      placeLeaf(i, n);
      leaves.mesh.setColorAt(i, leafColorNow(n));
    });
    leaves.mesh.count = notesNow.length;
    leaves.mesh.instanceMatrix.needsUpdate = true;
    if (leaves.mesh.instanceColor !== null) { leaves.mesh.instanceColor.needsUpdate = true; }
    writeLabels();
  };

  const startTween = (from: MindmapLayout, now: number): void => {
    if (opts.reducedMotion === true) { tw = null; frameAt(1); draw(); return; }
    tw = { from, plan: foldTween(from, lay), zPlan: isRad ? foldTween(swapXZ(from), swapXZ(lay)) : undefined, t0: now, k: 0 };
    frameAt(0);
    draw();
  };
  const setOpen = (next: Set<string>, now: number = performance.now()): void => {
    const from: MindmapLayout = lay;
    open = next;
    lay = layOf(open);
    startTween(from, now);
  };

  updateVis();
  paint();
  frameAt(1);
  draw();

  /** a box of the layout's own frame (where a fold lands): files' knots and
      labels, notes' leaves, those under `set` (null: all), by `fn(page, x0, x1, y0, y1)` */
  const eachBox = (set: Set<string> | null, fn: (pg: number, x0: number, x1: number, y0: number, y1: number) => void): void => {
    for (const t of lay.tags) {
      if (set !== null && !set.has(t.ref)) { continue; }
      const h: number = Math.max(t.labelW / 2, mt.knot);
      fn(pageOfTag(t.ref), t.x - h, t.x + h, t.y - mt.knot, t.labelTop);
    }
    for (const n of lay.notes) {
      if (set !== null && !set.has(n.tag)) { continue; }
      fn(pageOfTag(n.tag), n.x - mt.col / 2, n.x + mt.col / 2, n.y, n.y + mt.leaf);
    }
  };
  /** THE RADIAL TREE faces the camera: every label a billboard; a file behind
      the pivot (by its depth past it, against the tree's reach) or far off
      (past twice the pivot's distance) recedes toward the air, its label fades */
  const orientRadial = (camera: THREE.Camera, target?: THREE.Vector3): void => {
    camera.updateMatrixWorld();
    group.updateMatrixWorld();
    const at: THREE.Vector3 = group.worldToLocal(camera.getWorldPosition(new THREE.Vector3()));
    const b0 = lay.bounds;
    const tgt: THREE.Vector3 = target !== undefined ? group.worldToLocal(target.clone()) : new THREE.Vector3(0, (b0.y0 + b0.y1) / 2, 0);
    // (the camera's right and up in the map's own frame: a map in a turned garden, as the den's, still faces it)
    const e: THREE.Matrix4 = camera.matrixWorld, inv: THREE.Matrix4 = new THREE.Matrix4().copy(group.matrixWorld).invert();
    const r: THREE.Vector3 = new THREE.Vector3().setFromMatrixColumn(e, 0).transformDirection(inv);
    const u: THREE.Vector3 = new THREE.Vector3().setFromMatrixColumn(e, 1).transformDirection(inv);
    if (at.distanceToSquared(radCam) < 1e-12 && tgt.distanceToSquared(radAt) < 1e-12 && r.distanceToSquared(camR) < 1e-12 && u.distanceToSquared(camU) < 1e-12) { return; }
    radCam.copy(at); radAt.copy(tgt); camR.copy(r); camU.copy(u);
    camBack.copy(r).cross(u).normalize();
    const fwd: THREE.Vector3 = tgt.clone().sub(at);
    const dT: number = Math.max(1e-6, fwd.length());
    fwd.multiplyScalar(1 / dT);
    const rb = radOf(lay).bounds;
    const span: number = Math.max(4, Math.max(rb.x1 - rb.x0, rb.z1 - rb.z0) / 2);
    const ss = (a: number, c: number, x: number): number => { const k: number = Math.min(1, Math.max(0, (x - a) / (c - a))); return k * k * (3 - 2 * k); };
    const p: THREE.Vector3 = new THREE.Vector3();
    for (const t of lay.tags) {
      p.set(t.x, (t.y + t.labelTop) / 2, (t as RadialTag).z);
      // (behind is across the tree, not down it: a file under the pivot looked down on stands nearer, never behind;
      // the depth past the pivot along the look's level part, so from straight above nothing is behind)
      const behind: number = ss(0.12 * span, 0.85 * span, (p.x - tgt.x) * fwd.x + (p.z - tgt.z) * fwd.z);
      const far: number = ss(2 * dT, 3.5 * dT, p.distanceTo(at));
      const k: number = Math.max(behind, far);
      radFade.set(t.ref, k * MAP_LOOK.recede);
      radAlpha.set(t.ref, 1 - k * (1 - MAP_LOOK.faded));
      radFace.set(t.ref, 1 - 2 * k);
      radAhead.set(t.ref, ((p.x - tgt.x) * fwd.x + (p.z - tgt.z) * fwd.z) / span);
      radLS.set(t.ref, Math.min(MAP_LOOK.labelGrow, Math.max(1, p.distanceTo(at) / MAP_LOOK.labelNear)));
    }
    writeLabels();
    recolor();
  };
  /* --- THE LABELS, ON SCREEN (feat_map-labels) ------------------------------------------- */

  const sp: THREE.Vector3 = new THREE.Vector3(), sq: THREE.Vector3 = new THREE.Vector3(), lp: THREE.Vector3 = new THREE.Vector3();
  /** THE RADIAL TREE's labels from a camera: each asked for placed beside
      its anchor (a file's knot, a leaf's middle) in px, clear of its knot,
      its stem and its badge, on the side away from the trunk, its text the
      zoom's size held to MAP_LABEL_PX; the fades' goals set */
  const screenLabels = (camera: THREE.Camera, W: number, H: number): MapLabelPaint[] => {
    if (!overlay || !hoverLabels) { placedNow = []; return []; }
    camera.updateMatrixWorld();
    group.updateMatrixWorld();
    const M: THREE.Matrix4 = group.matrixWorld;
    const pr = (x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 => {
      out.set(x, y, z).applyMatrix4(M).project(camera);
      return out.set(((out.x + 1) / 2) * W, ((1 - out.y) / 2) * H, out.z);
    };
    const boxes: MapLabelBox[] = [];
    for (const w of wantsNow()) {
      let clearU: number, textU: number, bold: boolean = false, badge: number = 0;
      if (w.kind === 'file') {
        const t: TagFrame = tagAt.get(w.ref) as TagFrame;
        lp.set(t.x, t.y, t.z);
        const r: number = (t.open ? mt.knot * 0.8 : mt.knot * 1.1) * t.s * (t.ref === mapSelectedFocus(lk) ? MAP_LOOK.focusKnot : 1);
        clearU = r + mapLinkR(t.depth + 1) * 1.2 + 0.12;
        textU = mt.labelH * 0.95 * t.s;
        bold = t.ref === mapSelectedFocus(lk);
        if (!t.open) { badge = (mt.knot * 1.25 + 0.08 + foldCountWidth((idx.get(t.ref) as TagInfo).total, mt)) * (radLS.get(t.ref) ?? 1); }
      } else {
        const n: NoteFrame = noteAt.get(w.ref) as NoteFrame;
        radLeafAt(n, n.s, lp);
        clearU = mt.leaf * n.s * 0.36 + 0.12;
        textU = mt.labelH * 0.95 * n.s;
      }
      pr(lp.x, lp.y, lp.z, sp);
      const front: boolean = sp.z > -1 && sp.z < 1;
      // (px a leaf length, at the anchor, across the screen)
      pr(lp.x + camR.x, lp.y + camR.y, lp.z + camR.z, sq);
      const ppu: number = Math.hypot(sq.x - sp.x, sq.y - sp.y);
      const ax: number = sp.x, ay: number = sp.y;
      const trunkX: number = pr(0, lp.y, 0, sq).x;
      const side: 1 | -1 = mapLabelSide(ax, trunkX);
      let clear: number = clearU * ppu + 2;
      if (side === 1 && badge > 0) { clear = Math.max(clear, badge * ppu + 3); }
      const px: number = mapLabelPx(textU * ppu);
      boxes.push({
        ...w, forced: w.forced && front, ax, ay, clear, side, px, bold, textW: labelTextWidth(w.text, px, bold),
        onScreen: front && ax >= 0 && ax <= W && ay >= 0 && ay <= H,
      });
    }
    // (the "+N" badges, billboards in the scene: a label stands clear of them)
    badgesNow = [];
    for (const t of tagsNow) {
      if (t.open || t.s < 0.2) { continue; }
      const q: number = (tagSlot.get(t.ref) as number) * 2 + 1;
      if (lCol[q * 16 + 3] < 0.1) { continue; }
      let x0: number = Infinity, x1: number = -Infinity, y0: number = Infinity, y1: number = -Infinity, ok: boolean = true;
      for (let v = 0; v < 4; v++) {
        const o: number = (q * 4 + v) * 3;
        pr(lPos[o], lPos[o + 1], lPos[o + 2], sq);
        if (!(sq.z > -1 && sq.z < 1)) { ok = false; break; }
        x0 = Math.min(x0, sq.x); x1 = Math.max(x1, sq.x); y0 = Math.min(y0, sq.y); y1 = Math.max(y1, sq.y);
      }
      if (ok && x1 > 0 && x0 < W && y1 > 0 && y0 < H) { badgesNow.push({ x0, x1, y0, y1 }); }
    }
    // (the stems, a soft obstacle: each file's stalk and its link from its parent, along their length)
    stemsNow = [];
    if (avoidStems) {
      const seg = (ax: number, ay: number, az: number, bx: number, by: number, bz: number): void => {
        let ok0: boolean = false, x0: number = 0, y0: number = 0;
        const n: number = 16;
        for (let k = 0; k <= n; k++) {
          const u: number = k / n;
          pr(ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u, sq);
          const ok: boolean = sq.z > -1 && sq.z < 1;
          if (ok && ok0) {
            const r: MapRect = { x0: Math.min(x0, sq.x) - 3, x1: Math.max(x0, sq.x) + 3, y0: Math.min(y0, sq.y) - 3, y1: Math.max(y0, sq.y) + 3 };
            if (r.x1 >= 0 && r.x0 <= W && r.y1 >= 0 && r.y0 <= H) { stemsNow.push(r); }
          }
          ok0 = ok; x0 = sq.x; y0 = sq.y;
        }
      };
      for (const t of tagsNow) {
        if (t.s < 0.2) { continue; }
        if (t.top > t.y + 1e-3) { seg(t.x, t.y, t.z, t.x, t.top, t.z); }
        const p: TagFrame | undefined = t.parent === null ? undefined : tagAt.get(t.parent);
        if (p !== undefined) { seg(p.x, p.top + t.lift, p.z, t.x, t.y, t.z); } else { seg(0, footY(), 0, t.x, t.y, t.z); }
      }
    }
    // (the leaf rows, a soft obstacle too (fix: 'branches' labels sat over leaf dots): each shown leaf's middle, a box its blade's size on screen)
    leavesNow = [];
    if (avoidLeaves) {
      for (const n of notesNow) {
        if (n.s < 0.2) { continue; }
        radLeafAt(n, n.s, lp);
        pr(lp.x, lp.y, lp.z, sp);
        if (!(sp.z > -1 && sp.z < 1) || sp.x < -20 || sp.x > W + 20 || sp.y < -20 || sp.y > H + 20) { continue; }
        const cx: number = sp.x, cy: number = sp.y;
        pr(lp.x + camR.x, lp.y + camR.y, lp.z + camR.z, sq);
        const r: number = Math.max(1.5, Math.hypot(sq.x - cx, sq.y - cy) * mt.leaf * n.s * 0.32);
        leavesNow.push({ x0: cx - r, x1: cx + r, y0: cy - r, y1: cy + r });
      }
    }
    placedNow = mapLabelPlace(boxes, W, H, badgesNow, { soft: stemsNow, leaves: leavesNow, zones: zonesNow });
    const moving: boolean = fader.moving();
    if (fader.setGoals(mapLabelGoals(placedNow), placedNow) && !moving) { visAt = null; }
    return paintsNow();
  };
  /** what to paint now: every label fading or shown, at its last place,
      the better ranked painted last (on top); a lesser file faded behind the
      pivot fades with it */
  const paintsNow = (): MapLabelPaint[] => {
    const at: Map<string, MapLabelPlaced> = new Map(placedNow.filter((p: MapLabelPlaced) => p.shown).map((p: MapLabelPlaced) => [p.key, p]));
    const out: MapLabelPaint[] = [];
    // (tree site only) a label off the focus fades whole
    const inFocus: Set<string> | null = lk.focus !== null && idx.has(lk.focus) ? subtree(lk.focus) : null;
    const focusPath: Set<string> = pathOf(lk.focus);
    const outOf = (f: string): boolean => inFocus !== null && !inFocus.has(f) && !focusPath.has(f);
    // (tree site only) the radial tree's layers: at rest the nearest whole, the middle mid, the farthest back;
    // hovered or focused, the near layer whole and the rest hushed
    const near: Set<string> = nearNow();
    const lit: boolean = lk.focus !== null || lk.note !== null || lk.hoverTag !== null || lk.hoverNote !== null;
    const L = MAP_LABEL_LAYER;
    const layerOf = (f: string): number => {
      if (!isRad) { return alphaOf(f) * (outOf(f) ? MAP_LABEL_OUT_ALPHA : 1); }
      if (near.has(f)) { return L.near; }
      if (lit) { return L.hush; }
      const k: number = backOf(f);
      return k < 0.5 ? L.near + (L.mid - L.near) * k * 2 : L.mid + (L.back - L.mid) * (k - 0.5) * 2;
    };
    for (const [k, a] of fader.vis) {
      if (a < 0.01) { continue; }
      const p: MapLabelPlaced | undefined = at.get(k) ?? fader.last.get(k);
      if (p === undefined) { continue; }
      const file: string = p.kind === 'file' ? p.ref : noteTag.get(p.ref) ?? '';
      const nc = p.kind === 'note' && opts.colors !== undefined && noteLabelColors !== null ? noteLabelColors(p.ref, file) : null;
      const ink: number = nc !== null ? nc.ink : p.kind === 'file' ? (inkC.get(file)?.getHex() ?? LABEL_INK) : LABEL_INK;
      const line: number = nc !== null ? nc.line : lineC.get(file)?.getHex() ?? LABEL_BASE;
      const lead: number | undefined = nc !== null ? nc.lead : leadC.get(file);
      out.push({ ...p, alpha: a * (p.forced ? 1 : layerOf(file)), ink, line, ...(lead === undefined ? {} : { lead }) });
    }
    return out.sort((x: MapLabelPaint, y: MapLabelPaint) => y.prio - x.prio || y.rank - x.rank);
  };
  const view: MindmapView = {
    group, bark, shape,
    layout: () => lay,
    openSet: () => new Set(open),
    toggle: (ref: string, now?: number): void => {
      if (!lay.tag.has(ref)) { throw new Error(`mindmap: no shown file '${ref}' to fold`); }
      const next: Set<string> = new Set(open);
      if (next.has(ref)) { next.delete(ref); } else { next.add(ref); }
      setOpen(next, now);
    },
    focus: (ref: string | null, now?: number): void => {
      if (ref !== null && !idx.has(ref)) { throw new Error(`mindmap: no file '${ref}' to focus`); }
      setOpen(foldsRound(ref), now);
    },
    reveal: (note: string, now?: number): void => {
      if (lay.note.has(note)) { return; }
      const t: TagInfo | undefined = [...idx.values()].find((x: TagInfo) => x.notes.includes(note));
      if (t === undefined) { throw new Error(`mindmap: no note '${note}' to reveal`); }
      const next: Set<string> = new Set(open);
      for (let c: string | null = t.ref; c !== null; c = idx.get(c)?.parent ?? null) { next.add(c); }
      setOpen(next, now);
    },
    setOpen,
    tick: (now: number): boolean => {
      const wasFading: boolean = fader.moving();
      stepVis(now);
      if (tw === null) { if (wasFading && !overlay) { recolor(); } return fader.moving(); }
      const k: number = Math.min(1, Math.max(0, (now - tw.t0) / MAP_LOOK.tween));
      tw.k = k;
      if (k >= 1) { tw = null; }
      frameAt(k >= 1 ? 1 : k);
      draw();
      return tw !== null || fader.moving();
    },
    animating: () => tw !== null || fader.moving(),
    grow: (k: number | null, per?: (ref: string) => number): void => {
      if (k === null) {
        if (growing !== null) { growing = null; frameAt(1); draw(); }
        return;
      }
      tw = null;
      const e: number = ease(Math.min(1, Math.max(0, k)));
      growing = per ?? ((): number => e);
      growFrame(growing);
      draw();
    },
    look: (l: MindmapLook): void => {
      // (a hover is colours, and the picked leaf's swell, the one before's back)
      const was: Array<string | null> = [lk.note, overlay ? null : lk.hoverNote];
      const wasFocus: string | null = overlay ? mapSelectedFocus(lk) : lk.focus;
      lk = { ...l };
      updateVis();
      paint();
      if (tw !== null) { draw(); return; }
      recolor();
      const swell: Set<string | null> = new Set([...was, lk.note, overlay ? null : lk.hoverNote]);
      let moved: boolean = false;
      notesNow.forEach((n: NoteFrame, i: number) => { if (swell.has(n.ref)) { placeLeaf(i, n); moved = true; } });
      if (moved) { leaves.mesh.instanceMatrix.needsUpdate = true; }
      // (the focused knot swells, the one before goes back)
      const isFocus: string | null = overlay ? mapSelectedFocus(lk) : lk.focus;
      if (wasFocus !== isFocus) {
        tagsNow.forEach((t: TagFrame, i: number) => { if (t.ref === wasFocus || t.ref === isFocus) { placeKnot(i, t); } });
        knots.mesh.instanceMatrix.needsUpdate = true;
      }
    },
    notePos: (ref: string, out: THREE.Vector3): THREE.Vector3 | null => {
      const n: NoteFrame | undefined = noteAt.get(ref);
      if (n === undefined || n.s < 0.05) { return null; }
      if (isRad) { return radLeafAt(n, 1, out).applyMatrix4(group.matrixWorld); }
      out.set(...P(pageOfTag(n.tag), n.x - Math.sin(n.tilt) * mt.leaf * 0.5, n.y + Math.cos(n.tilt) * mt.leaf * 0.5, MAP_LOOK.z.leaf));
      return out.applyMatrix4(group.matrixWorld);
    },
    tagRect: (ref: string) => {
      const t: TagFrame | undefined = tagAt.get(ref);
      const m: MapTag | undefined = lay.tag.get(ref);
      if (t === undefined || m === undefined || t.s < 0.05) { return null; }
      const half: number = Math.max(m.textW, mt.knot * 2) / 2;
      return { x0: t.x - half, y0: t.y - mt.knot, x1: t.x + half + (t.open ? 0 : foldCountWidth(m.hidden, mt)), y1: t.y + mt.labelLift + mt.labelH, z: MAP_LOOK.z.label };
    },
    framePoints: (ref: string | null = null): THREE.Vector3[] | null => {
      if (!isRad) { return null; }
      const set: Set<string> | null = ref !== null && idx.has(ref) ? subtree(ref) : null;
      const out: THREE.Vector3[] = [];
      group.updateMatrixWorld();
      for (const c of radialColumns(radOf(lay))) {
        if (set !== null && !set.has(c.ref)) { continue; }
        for (const y of [c.y0, c.y1 + mt.leaf * 0.2]) {
          for (const [dx, dz] of [[c.r, 0], [-c.r, 0], [0, c.r], [0, -c.r]]) { out.push(new THREE.Vector3(c.x + dx, y, c.z + dz).applyMatrix4(group.matrixWorld)); }
        }
      }
      if (set === null) { out.push(new THREE.Vector3(0, footY(), 0).applyMatrix4(group.matrixWorld)); }
      return out;
    },
    landedPos: (ref: string, out: THREE.Vector3): THREE.Vector3 | null => {
      group.updateMatrixWorld();
      const t: MapTag | undefined = lay.tag.get(ref);
      if (t !== undefined) {
        out.set(...(isRad ? [t.x, t.y, (t as RadialTag).z] as [number, number, number] : P(pageOfTag(ref), t.x, t.y, MAP_LOOK.z.knot)));
        return out.applyMatrix4(group.matrixWorld);
      }
      const n: MapNote | undefined = lay.note.get(ref);
      if (n === undefined) { return null; }
      if (isRad) { return radLeafAt(n as RadialNote, 1, out).applyMatrix4(group.matrixWorld); }
      const tilt: number = tiltOf(n);
      out.set(...P(pageOfTag(n.tag), n.x - Math.sin(tilt) * mt.leaf * 0.5, n.y + Math.cos(tilt) * mt.leaf * 0.5, MAP_LOOK.z.leaf));
      return out.applyMatrix4(group.matrixWorld);
    },
    shownNotes: () => notesNow.map((n: NoteFrame) => n.ref),
    shownTags: () => tagsNow.map((t: TagFrame) => t.ref),
    bounds: (ref: string | null = null): THREE.Box3 => {
      const box: THREE.Box3 = new THREE.Box3();
      const set: Set<string> | null = ref !== null && idx.has(ref) ? subtree(ref) : null;
      if (isRad) {
        // (every file's column in the subtree, round its axis)
        for (const c of radialColumns(radOf(lay))) {
          if (set !== null && !set.has(c.ref)) { continue; }
          box.expandByPoint(pv.set(c.x - c.r, c.y0, c.z - c.r)).expandByPoint(pv.set(c.x + c.r, c.y1 + mt.leaf * 0.2, c.z + c.r));
        }
        if (set === null) { box.expandByPoint(pv.set(0, footY(), 0)); }
        return box.applyMatrix4(group.matrixWorld);
      }
      // (where a fold lands, not where its tween is: the camera aims ahead)
      eachBox(set, (pg: number, x0: number, x1: number, y0: number, y1: number): void => {
        box.expandByPoint(pv.set(...P(pg, x0, y0, 0))).expandByPoint(pv.set(...P(pg, x1, y1, 0)));
      });
      if (set === null) { box.expandByPoint(pv.set(0, -MAP_LOOK.trunk.h, 0)); }
      return box.applyMatrix4(group.matrixWorld);
    },
    frameNote: (ref: string) => { const n: NoteFrame | undefined = noteAt.get(ref); return n === undefined ? null : { x: n.x, y: n.y, s: n.s }; },
    badgeText: (ref: string): string | null => {
      const t: MapTag | undefined = lay.tag.get(ref);
      return t === undefined || t.open ? null : foldCount(t.hidden);
    },
    woodTone: (ref: string): number => (woodC.get(ref) ?? new THREE.Color(bark)).getHex(),
    woodNow: (ref: string | null): number => woodBase(ref).getHex(),
    woodMix: (k: number | null): void => {
      const nk: number = k === null || !(opts.colors !== undefined && opts.bark !== undefined) ? 1 : Math.min(1, Math.max(0, k));
      if (nk === mixK) { return; }
      mixK = nk;
      recolor();
    },
    stats: () => ({ tags: tagsNow.length, notes: notesNow.length, wood: woodN, blocks, meshes: group.children.length }),
    orient: (camera: THREE.Camera, target?: THREE.Vector3, _px?: { w: number; h: number }): void => {
      if (isRad) { orientRadial(camera, target); return; }
      if (!is3d) { return; }
      camera.updateMatrixWorld();
      group.updateMatrixWorld();
      const at: THREE.Vector3 = group.worldToLocal(camera.getWorldPosition(new THREE.Vector3()));
      const b: number = Math.atan2(at.z, at.x);
      // (the camera's right and up in the map's own frame: a map in a turned garden, as the den's, still faces it)
      const e: THREE.Matrix4 = camera.matrixWorld, inv: THREE.Matrix4 = new THREE.Matrix4().copy(group.matrixWorld).invert();
      const r: THREE.Vector3 = new THREE.Vector3().setFromMatrixColumn(e, 0).transformDirection(inv);
      const u: THREE.Vector3 = new THREE.Vector3().setFromMatrixColumn(e, 1).transformDirection(inv);
      if (Math.abs(b - camB) < 1e-6 && r.distanceToSquared(camR) < 1e-12 && u.distanceToSquared(camU) < 1e-12) { return; }
      camB = b; camR.copy(r); camU.copy(u);
      facingNow();
      // (the trunk's own spray turns with the camera: the wood and leaves move)
      draw();
    },
    stem: (h: number): void => {
      if (!isRad || !Number.isFinite(h)) { return; }
      const nh: number = Math.max(0, h);
      if (Math.abs(nh - stemH) < 1e-9) { return; }
      stemH = nh;
      soil.position.y = footY();
      draw();
    },
    unfade: (): void => {
      if (!isRad) { return; }
      radFade.clear(); radAlpha.clear(); radFace.clear(); radAhead.clear();
      radCam.set(Infinity, 0, 0);
      recolor();
    },
    facingOf: (ref: string): number => {
      const t: string | undefined = idx.has(ref) ? ref : (lay.note.get(ref)?.tag ?? tw?.from.note.get(ref)?.tag);
      if (isRad) { return t === undefined ? 1 : radFace.get(t) ?? 1; }
      const pg: number = t === undefined ? -1 : pageOfTag(t);
      return pg >= 0 ? pageFacing(thetas[pg], camB) : 1;
    },
    labelAlpha: (ref: string): number => {
      if (overlay) { return !tagSlot.has(ref) ? 0 : hoverLabels ? fader.alpha(`file:${ref}`) : alphaOf(ref); }
      const q: number | undefined = tagSlot.get(ref);
      return q === undefined ? 0 : lCol[q * 2 * 16 + 3];
    },
    labelLayer: overlay ? 'overlay' : 'scene',
    labelMode: (mode: MapLabelMode): void => {
      if (mode === labelMode) { return; }
      labelMode = mode;
      updateVis();
    },
    labelModeNow: () => labelMode,
    screenLabels: (camera: THREE.Camera, w: number, h: number): MapLabelPaint[] => screenLabels(camera, w, h),
    labelBoxes: () => placedNow,
    badgeBoxes: () => badgesNow,
    stemBoxes: () => stemsNow,
    leafBoxes: () => leavesNow,
    labelAvoid: (a: { stems?: boolean; leaves?: boolean; zones?: ReadonlyArray<MapRect> }): void => {
      if (a.stems !== undefined) { avoidStems = a.stems; }
      if (a.leaves !== undefined) { avoidLeaves = a.leaves; }
      if (a.zones !== undefined) { zonesNow = a.zones; }
    },
    labelKeyAlpha: (key: string): number => fader.alpha(key),
    clearLabels: (): void => {
      if (placedNow.length === 0 && !fader.moving() && fader.vis.size === 0) { return; }
      placedNow = [];
      fader.setGoals(new Map());
      fader.step(Infinity);
    },
    sceneLabelQuads: (): number => {
      let n: number = 0;
      for (let q = 0; q < tagRefs.length; q++) { if (lCol[q * 2 * 16 + 3] > 0) { n++; } }
      return n;
    },
    badgeAlpha: (ref: string): number => {
      const q: number | undefined = tagSlot.get(ref);
      const t: MapTag | undefined = lay.tag.get(ref);
      return q === undefined || t === undefined || t.open ? 0 : lCol[(q * 2 + 1) * 16 + 3];
    },
    tagCorners: (ref: string, hit?: boolean): THREE.Vector3[] | null => {
      const t: TagFrame | undefined = tagAt.get(ref);
      const mtag: MapTag | undefined = lay.tag.get(ref);
      if (t === undefined || mtag === undefined || t.s < 0.05) { return null; }
      // (a hit on the radial tree with the label hidden: the knot, a little
      // round it, and its badge; the label's box once the label shows)
      // (feat_map-labels: the radial tree's labels are the overlay's, hit there: a hit here is always the knot's)
      const bare: boolean = hit === true && isRad && (overlay || visOf(ref) < 0.5);
      const half: number = bare ? mt.knot * MAP_LOOK.knotHit : Math.max(mtag.textW, mt.knot * 2) / 2;
      const x0: number = t.x - half, x1: number = t.x + half + (t.open ? 0 : foldCountWidth(mtag.hidden, mt));
      const y0: number = t.y - (bare ? half : mt.knot), y1: number = bare ? t.y + half : t.y + mt.labelLift + mt.labelH;
      const pg: number = pageOfTag(ref);
      const out: THREE.Vector3[] = [];
      if (isRad) {
        // (a billboard round the knot's axis, the badge's width to its right)
        // (a label grows with its distance; a bare knot does not, so neither
        // does its hit (grown, it took leaves drawn clear of the knot); its
        // badge, a label, does)
        const ls: number = bare ? 1 : radLS.get(ref) ?? 1;
        const bx1: number = bare && !t.open ? t.x + half + foldCountWidth(mtag.hidden, mt) * (radLS.get(ref) ?? 1) : x1;
        const hw: number = ((bx1 - x0) / 2) * ls, hh: number = ((y1 - y0) / 2) * ls;
        const c: THREE.Vector3 = new THREE.Vector3(t.x, y0 + hh, t.z).addScaledVector(camR, ((x0 + bx1) / 2 - t.x) * ls).addScaledVector(camBack, MAP_LOOK.toward);
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { out.push(c.clone().addScaledVector(camR, hw * sx).addScaledVector(camU, hh * sy)); }
      } else if (!is3d) {
        for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) { out.push(new THREE.Vector3(x, y, MAP_LOOK.z.label)); }
      } else {
        const c: THREE.Vector3 = new THREE.Vector3(...P(pg, (x0 + x1) / 2, (y0 + y1) / 2, MAP_LOOK.z.label));
        const hw: number = (x1 - x0) / 2, hh: number = (y1 - y0) / 2;
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { out.push(c.clone().addScaledVector(camR, hw * sx).addScaledVector(camU, hh * sy)); }
      }
      return out.map((v: THREE.Vector3) => v.applyMatrix4(group.matrixWorld));
    },
    pageFrame: (ref: string | null) => {
      const pg: number = ref !== null && idx.has(ref) ? pageOfTag(ref) : -1;
      let u0: number = Infinity, u1: number = -Infinity, y0: number = Infinity, y1: number = -Infinity, reach: number = 0;
      eachBox(null, (_p: number, x0: number, x1: number, a: number, b: number): void => { reach = Math.max(reach, Math.abs(x0), Math.abs(x1)); y1 = Math.max(y1, b); });
      if (pg < 0 || !is3d) {
        // the whole tree (or the flat map's file): the box round it all, from any bearing
        const set: Set<string> | null = ref !== null && idx.has(ref) && !is3d ? subtree(ref) : null;
        y1 = -Infinity;
        eachBox(set, (_p: number, x0: number, x1: number, a: number, b: number): void => { u0 = Math.min(u0, x0); u1 = Math.max(u1, x1); y0 = Math.min(y0, a); y1 = Math.max(y1, b); });
        if (set === null) { y0 = Math.min(y0, footY()); }
        return { bearing: null, u0, u1, y0, y1, reach };
      }
      y1 = -Infinity;
      eachBox(subtree(ref as string), (_p: number, x0: number, x1: number, a: number, b: number): void => { u0 = Math.min(u0, x0); u1 = Math.max(u1, x1); y0 = Math.min(y0, a); y1 = Math.max(y1, b); });
      return { bearing: pageBearing(thetas[pg]), u0, u1, y0, y1, reach };
    },
    rayPick: (ray: THREE.Raycaster): { note: string | null; tag: string | null } | null => {
      group.updateMatrixWorld();
      const hits: THREE.Intersection[] = [];
      // (their bounds as drawn now: a fold moved them since the last pick)
      for (const im of [leaves.mesh, knots.mesh]) { if (im.count > 0) { im.boundingSphere = null; im.raycast(ray, hits); } }
      hits.sort((a: THREE.Intersection, b: THREE.Intersection) => a.distance - b.distance);
      for (const h of hits) {
        const i: number = h.instanceId ?? -1;
        // (a leaf shrunk to nothing mid fold is no target)
        if (h.object === leaves.mesh && notesNow[i] !== undefined && notesNow[i].s >= 0.05) { return { note: notesNow[i].ref, tag: null }; }
        if (h.object === knots.mesh && tagsNow[i] !== undefined && tagsNow[i].s >= 0.05) { return { note: null, tag: tagsNow[i].ref }; }
      }
      return null;
    },
    dispose: (): void => {
      for (const i of [wood, knots, leaves]) { i.mesh.dispose(); }
      labelGeo.dispose(); labelMat.dispose(); atlas.tex.dispose();
      (soil.material as THREE.Material).dispose();
      group.clear();
    },
  };
  return view;
}
