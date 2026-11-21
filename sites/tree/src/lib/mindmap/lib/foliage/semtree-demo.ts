// copied from memory-den src/den/lib/foliage/semtree-demo.ts
/**
 * The SEMTREE LEAF DEMO: exploration for the one leaf per note build. Not
 * production: the den still grows `semtree.ts`.
 *
 * PRIOR ART: docs/prior-art.md (small-world, ez-tree, proctree, Florasynth),
 * with credits in comments where an idea was adapted.
 *
 * ONE TREE, ONE FORM (round 14, the memory palace rule). A vault grows exactly
 * one CANONICAL skeleton and one FORM over it (formOf), and every theme is a
 * style spec over that form, so a note's leaf sits on the same anchor in
 * every skin and spatial memory carries across them. (Rounds 10 to 13 gave
 * each theme its own species; that matched notes across skins only in a
 * statistical sense, and round 14 retired it.)
 *
 *   layoutCanonical(tree) is pure math, deterministic from the garden: every
 *     tag is a limb in a sector of its parent (shares by the subtree's TAG
 *     count, with a gap between sectors), and every note a leaf in a fixed
 *     SLOT on a twig off its own tag's limb, slots filled in the index
 *     note's list order. Nothing in the skeleton reads note counts, so a new
 *     note fills the next slot and the others stay put. Round 3 makes it a
 *     MAP: the top level categories take ORDERED wedges (topSectors: index
 *     order, clockwise from the front), every limb and twig below one is
 *     kept inside its wedge, and seats climb the trunk in list order, so
 *     where a note lives can be predicted, not hunted.
 *
 *   ROUND 9, THE ADDRESS: every note's leaf lies ON the crown's shell at the
 *     place its address names (crownChart): its category round the crown
 *     clockwise from the front, its sub tags down and round in turn, its
 *     list place in reading order, each twig from its seat outward. Regions
 *     share the shell by notes, so the leaves lie evenly and none is buried;
 *     limbs grow toward their regions and ease apart (clean wood), twigs
 *     run from them to their strips of leaves.
 *
 *   ROUND 10, EACH SPECIES ITS OWN SHAPE: a shaped species (Species.surface)
 *     takes the same address onto its own crown, a profile of revolution
 *     filled by area: bearing stays bearing, a note's share of the address
 *     down the shell is its share down the profile (height ranks hold), and
 *     each twig lays its notes out in its own chart slot. The willow's
 *     CURTAINS, the palm's FRONDS, the cedar's TIERS (round 11: plates), the
 *     bonsai's PADS (a branch's cloud on the shell), the daisy's HEADS. The
 *     wood follows the leaves out (followWood), twigs curve out and along
 *     their strips, tapering (DemoTwig.path), and every leaf turns, droops
 *     and sizes a little on its own seed, its blade left at its address.
 *
 *   ROUND 11, THE PALM'S FRONDS ARE ITS CATEGORIES', THE CEDAR A TRUE CEDAR:
 *     each category's wedge holds its own fronds (frondWedges), so a frond
 *     carries one category and its number, the map's wedges are the fronds',
 *     and a note keeps its frond as notes arrive. The cedar is a stack of
 *     broad flat TIERS with sky between them (plateProfile, CEDAR_PLATES) on
 *     a stout trunk with a nodding leader: a twig lies on the one tier its
 *     height band falls in, its notes out from the trunk in list order, and
 *     a few strong level BOUGHS under each tier carry them (cedarWood), each
 *     forking only into its own half of the gap to the next, so the wood
 *     never crosses; the tag limbs rest inside the trunk.
 *
 *   ROUND 14, ONE FORM: formOf(canon) maps the skeleton through the form's
 *     scaffold (a limb per category, each its own reach and height) and its
 *     smooth crown map, grows the round 13 wood once, and fixes every note's
 *     ANCHOR. themeLayout(canon, theme) dresses it: leaf, palette, bark,
 *     density, ornaments, and a posture that turns leaves about their
 *     anchors. anchorIdentity and sameSkeleton measure that nothing more
 *     moves; leafDrift and growthStability measure growth.
 *
 *   growDemoTree(layout, leaf, palette) is geometry: one merged wood mesh of
 *     smooth tubes (vertex colored, so a candy trunk can stripe), one
 *     instanced draw of twigs, and a three tier leaf LOD (a 10..30 triangle
 *     card per note near, a two triangle card per note mid, one cluster per
 *     tag far). Every leaf instance maps to its note's ref. Under the note
 *     leaves, a canopy clump per twig fills the crown (round 3: a full,
 *     healthy crown instead of sticks and sky).
 *
 *   The map aids are pure too: regionBands and bandTone (semantic zoom's
 *     bands), sunburst (the 2D map), placeLabels (leaf numbers without
 *     clutter).
 *
 * Per note variation is fake data on a real mechanism: noteTraits(ref)
 * hashes a word count (leaf size) and an age (hue drift, young to old).
 *
 * Builders branch on leaf shape only, never on a theme or skin id. Skins meet
 * the demo only through the SKIN_THEME table (data), read by peek and the page.
 */
import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { shared } from '../scene/dispose';
import type { GardenNode } from '../../adapter';
import { hash01, hashString, hashU32 } from '../util/rng';
import { blockFace } from '../skins/textures';
import { semtreeAge, FOLIAGE_TIER_D } from './semtree';

/* --- the menu ------------------------------------------------------------------- */

/** ROUND 14, ONE FORM: every theme grows the SAME tree. A theme is a style
    spec over the one canonical form (formOf): it may change the leaf, the
    palette, the bark, the leaves' size and the canopy's density, a few
    ornaments, and a small POSTURE (sprays that droop or lean), never the
    limbs, the forks, or a note's anchor. Skins pick a theme (SKIN_THEME,
    data the viewers read); no builder ever branches on a theme or skin id */
export type DemoTheme =
  | 'castle' | 'garage' | 'cabana' | 'cabin' | 'bonsai' | 'garden' | 'jungle'
  | 'library' | 'pirate' | 'spaceship' | 'fine' | 'unbearable' | 'zen' | 'zombie' | 'voxel';
/** the demo round this build is (the page prints it); bump it with each
    round's README section (test/demo-round.test.mjs holds them together) */
export const DEMO_ROUND: number = 18;

export const DEMO_THEMES: DemoTheme[] = ['castle', 'garage', 'cabana', 'cabin', 'bonsai', 'garden', 'jungle', 'library', 'pirate', 'spaceship', 'fine', 'unbearable', 'zen', 'zombie', 'voxel'];
/** themes the demo shows before any skin wears them; none today (the voxel
    theme was the last, until its skin came in round 2) */
export const DEMO_ONLY_THEMES: DemoTheme[] = [];

export type DemoLeaf = 'ovate' | 'lobed' | 'needle' | 'coin' | 'crystal' | 'petal' | 'leaflet' | 'heart' | 'ember' | 'puff' | 'ray' | 'cube';
export const DEMO_LEAVES: DemoLeaf[] = ['ovate', 'lobed', 'needle', 'coin', 'crystal', 'petal', 'leaflet', 'heart', 'ember', 'puff', 'ray', 'cube'];
/** VOXEL LEAVES: a kind drawn square to the world's grid (never turned to
    its spray's pose), its stalk run to its middle, with no clump body; the
    veil's carpet under it is flat tiles on the grid, never more of it */
export const GRID_LEAVES: ReadonlySet<DemoLeaf> = new Set<DemoLeaf>(['cube']);

export type DemoPaletteId =
  | 'spring' | 'lawn' | 'autumn' | 'gilded' | 'momiji' | 'evergreen' | 'juniper' | 'olive'
  | 'silver' | 'glade' | 'frost' | 'sakura' | 'palm' | 'ember' | 'blight' | 'rainbow' | 'daisy' | 'banyan' | 'fir' | 'meadow' | 'meringue' | 'moss';

/** a leaf palette: young notes wear `young`, old ones drift to `old`; a few
    take an accent; `glow` > 0 makes the leaves emissive in their own color */
export interface DemoPalette { young: number; old: number; accent: number[]; accentRate: number; glow: number; bark?: number }

export const DEMO_PALETTES: Record<DemoPaletteId, DemoPalette> = {
  spring: { young: 0xb8e25c, old: 0x4c9a3a, accent: [0x8ccf48, 0xd6e86a], accentRate: 0.16, glow: 0 },
  lawn: { young: 0xc6e676, old: 0x58a440, accent: [0x96d05a], accentRate: 0.14, glow: 0 },
  autumn: { young: 0xffc947, old: 0xe2522a, accent: [0xf58a2e, 0xd63a26, 0xffe07a], accentRate: 0.3, glow: 0 },
  gilded: { young: 0xffdb6e, old: 0xe27a30, accent: [0xf5a83a, 0xd6582c], accentRate: 0.25, glow: 0 },
  momiji: { young: 0xff8a48, old: 0xd42a2a, accent: [0xea4a2c, 0xffbf3d], accentRate: 0.2, glow: 0 },
  evergreen: { young: 0x9ed86e, old: 0x2f7448, accent: [0x58a05a, 0xc2e07a], accentRate: 0.15, glow: 0 },
  juniper: { young: 0xb2dc7c, old: 0x3a8050, accent: [0x7cba5e], accentRate: 0.15, glow: 0 },
  olive: { young: 0xd3dcae, old: 0x7f9466, accent: [0xb4c49a], accentRate: 0.2, glow: 0, bark: 0x7a6a58 },
  silver: { young: 0xd2e2b6, old: 0x6f9878, accent: [0xa9c49a], accentRate: 0.15, glow: 0 },
  glade: { young: 0x7ff5e0, old: 0x14a094, accent: [0xa78bfa, 0xe8a562], accentRate: 0.1, glow: 0.9, bark: 0x16292a },
  frost: { young: 0xc4ecff, old: 0x5c7cff, accent: [0xd8b8ff], accentRate: 0.15, glow: 0.7, bark: 0x4a5266 },
  sakura: { young: 0xffe4ef, old: 0xff86b6, accent: [0xffb0d0, 0xfff6fa, 0xff6fa6], accentRate: 0.35, glow: 0 },
  palm: { young: 0xbfe866, old: 0x3c9a4c, accent: [0x8cc84a, 0xd8ec70], accentRate: 0.15, glow: 0 },
  ember: { young: 0xffdc72, old: 0xe8502a, accent: [0xff8a2a, 0xffb43a], accentRate: 0.35, glow: 1.3, bark: 0x2a1c16 },
  blight: { young: 0xb9c06a, old: 0x4f4a2c, accent: [0x7d8a3c, 0x6a4a2c], accentRate: 0.3, glow: 0, bark: 0x3a3430 },
  daisy: { young: 0xffffff, old: 0xffeaf2, accent: [0xfff4c8, 0xffd6e6, 0xffffff], accentRate: 0.3, glow: 0, bark: 0x7aa04a },
  /** round 20: the sky isle's fresh green, a few pastel blossoms through it */
  meadow: { young: 0xc8ee8c, old: 0x5aa85a, accent: [0xffc4dc, 0xfff0a8, 0xd8c8ff], accentRate: 0.12, glow: 0 },
  /** round 20: the sky isle's lemon meringue: butter yellow ripening to apricot */
  meringue: { young: 0xfff1a0, old: 0xffc46a, accent: [0xffffff, 0xffa8c4, 0xffe14d], accentRate: 0.2, glow: 0 },
  rainbow: { young: 0xffb0dc, old: 0xb39aff, accent: [0x8eeaff, 0xfff08a, 0xa6f7b8, 0xffbf94, 0xff86c4], accentRate: 0.6, glow: 0 },
  // round 12: a banyan's leathery leaves, a deep glossy green, its bark a pale grey brown
  banyan: { young: 0xa6d46a, old: 0x2f6e3c, accent: [0x6fae4c, 0xc9de7a], accentRate: 0.14, glow: 0, bark: 0x8a7c6a },
  // round 14: a fir's dark blue green needles, so the cabin's evergreen reads apart from the broadleaves
  fir: { young: 0x6fa88a, old: 0x173f3a, accent: [0x2f6a5a, 0x8cb89a], accentRate: 0.15, glow: 0 },
  // the voxel tree's own: soft pistachio to a sage teal, a few painted
  // blocks of peach, butter and lilac through it (chalky, never neon)
  moss: { young: 0xd4f0ae, old: 0x8ccaa6, accent: [0xf8c8a6, 0xf8e8a6, 0xd4c6f2], accentRate: 0.12, glow: 0 },
};
export const DEMO_PALETTE_IDS: DemoPaletteId[] = Object.keys(DEMO_PALETTES) as DemoPaletteId[];

/** each leaf's own palette (used when a leaf is picked without a palette) */
export const LEAF_PALETTE: Record<DemoLeaf, DemoPaletteId> = {
  ovate: 'spring', lobed: 'autumn', needle: 'evergreen', coin: 'silver', crystal: 'glade',
  petal: 'sakura', leaflet: 'palm', heart: 'glade', ember: 'ember', puff: 'rainbow', ray: 'daisy', cube: 'moss',
};

/** ROUND 15, BARK: each theme's bark texture. `furrowed` deep vertical
    furrows and ridges broken into slight plates (an oak's); `smooth` a
    smooth skin with a few lenticels (a beech's, a cherry's); `fibrous`
    fine stringy fibres (a cedar's, a juniper's); `driftwood` (round 16)
    weathered, twisting grain split by long cracks, a sea worn bole; `plain`
    none (a candy cane's paint) */
export type BarkKind = 'furrowed' | 'smooth' | 'fibrous' | 'driftwood' | 'plain';
export const BARK_KINDS: BarkKind[] = ['furrowed', 'smooth', 'fibrous', 'driftwood', 'plain'];

/** a tag marker's look, themed, shown only on hover or focus */
export type MarkerStyle = 'sign' | 'ribbon' | 'tag' | 'lantern' | 'candy';

/** A THEME'S STYLE SPEC (round 14). Every number is bounded (THEME_BOUNDS,
    checked by themeStyle) so no theme can move a leaf off its anchor or
    the wood off the one form:
     posture.droop  the sprays hang toward the ground (0 none, 1 a weeping
                    hint), turning each leaf about its anchor
     posture.lean   the sprays lean downwind (a sea wind), the same way
     leafScale      the leaves' size over the form's (density: bigger reads fuller)
     mass, massShape, massAcross, massColor  the canopy tufts under the leaves
     vary           how much each leaf turns and sizes on its own seed
     leafLift       how far a leaf's face turns to the sky
     twigGreen      how far the twigs take the leaves' deep tone
     ornaments: a candy stripe, a bonsai's wire, shari and hang tags (its
     nebari shows the form's own roots more), a banyan's prop roots, a
     palm's leaf scar rings. Ornaments are dress on the one wood: none
     moves a limb, and none adds a root */
export interface ThemeStyle {
  leaf: DemoLeaf; palette: DemoPaletteId;
  bark: number; stripe: number | null; marker: MarkerStyle;
  leafScale: number; leafLift: number; vary: number;
  mass: number; massShape: V3; massAcross?: number; massColor?: number;
  twigGreen: number;
  posture: { droop: number; lean: number };
  wire?: number; shari?: number; nebari?: number; hangTags?: boolean;
  props?: number; rings?: number;
  /** round 18: how old the theme's wood reads at the least, 0 .. 1 (as
      growthOf's age): a bonsai is an old tree in little, so a garden of a
      few dozen notes still stands on a stout, tapered trunk with its pads
      and its nebari. Only girth, tufts and roots: no anchor moves */
  aged?: number;
  /** round 18: the canopy masses lie level, as a bonsai's pads do */
  massLevel?: boolean;
  /** round 15: the bark's texture (its furrows, plates, fibres or bands) */
  barkKind: BarkKind;
  /** VOXEL WOOD: the trunk, limbs and roots drawn as stacked blocks this
      many leaf cells across, on a grid from the trunk's foot (the form's
      own paths and radii, rasterised; nothing moves). A grid leaf's cube
      snaps to the half block, so it lies within ANCHOR_TOL of its anchor
      while the block is at most VOXEL.maxBlock. A MATURE tree's block: a
      young tree's lattice is finer, its block the trunk's radius (VOXEL) */
  blocks?: number;
  why: string;
}

/** THE VOXEL GRID: a block's bounds in leaf cells (a grid leaf snaps to the
    half block, so its worst snap, sqrt(3)/4 of a block, stays inside
    ANCHOR_TOL up to maxBlock); a grid leaf's cube edge in leaf cells (a
    little under the anchors' closest spacing, so neighbours stay apart);
    and the lattice step for a cube leaf on a theme without block wood.
    THE WOOD'S WIDTH (round 21): a limb is as many blocks across as its own
    diameter rounds to (`round` added first: a column of blocks must carry
    its crown, so the half cases round up), one at the least, so a thin limb
    is a single run of blocks and a sapling's trunk one column, as a
    sapling's trunk is a leaf wide; `bole` is where up the trunk its width
    is read to set the lattice's parity (an even trunk stands on a block
    corner, a 2 x 2 column). Before round 21 the trunk was never under a
    block's radius (three blocks across) nor a limb under half a one (two),
    and a garden of thirty notes stood on a pillar three leaves wide.
    THE SMALL TREE'S LATTICE (2026-11-14, the user: "voxel semtree still
    has leaves that are too small and trunk/branches that are too big on
    smaller trees"): the theme's `blocks` is a MATURE tree's block; a young
    tree's lattice is finer, its block the trunk's own radius at the bole
    (the trunk two blocks across, so every limb, thinner than its trunk,
    can be drawn thinner than it: on a lattice coarse enough that the trunk
    is a single column every limb was as thick as the trunk), never under
    minBlock leaf cells. And a grid leaf's cube is drawn at the leaf's LOOK
    (DemoLayout.look, CanonLayout.leafBoost, as every other theme's card
    is), so a sapling's cubes grow as its neighbours' cards do: before, a
    cube was `cube` leaf cells on every garden, a speck beside a sapling's
    blocks (a 30 note garden's cube 0.84 of its one block trunk, its twigs'
    sticks a third of a cube; now three cubes to the trunk, six to a
    stick). A mature tree (150 notes and up) draws as before: its trunk
    was two blocks or more already, its look near one; its veil's lattice
    is a leaf cell (two mature blocks) whatever the wood's block. `meet`:
    how deep one cube may sink into another (gridCubes) */
export const VOXEL = {
  minBlock: 0.25, maxBlock: 0.55, cube: 0.42, meet: 0.2, step: 0.25, round: 0.25, bole: 0.3, twig: 0.16, veil: 2,
  /** round 22, a SPROUT's cubes (under SPROUT_NOTES): drawn up to sproutCube
      leaf cells of its look, and nesting as a block cluster, each middle at
      least `nest` of an edge from the next (the user: a sprout's cubes
      stayed small, a tenth of a card, held apart by VOXEL.meet on anchors a
      sixth of a cell apart) */
  sproutCube: 0.6, nest: 0.3,
};

/** the bounds every theme stays inside (posture and size are the ones that
    could move a leaf; the rest only dress it) */
export const THEME_BOUNDS = { droop: [0, 1], lean: [0, 1], leafScale: [0.6, 1.6], mass: [0, 1], vary: [0, 1], leafLift: [0, 1], twigGreen: [0, 1], props: [0, 20] } as const;

export const THEME_STYLES: Record<DemoTheme, ThemeStyle> = {
  castle: {
    barkKind: 'furrowed',
    leaf: 'ovate', palette: 'spring', bark: 0x6a4a32, stripe: null, marker: 'sign',
    leafScale: 1, leafLift: 0.85, vary: 1, mass: 1, massShape: [0.54, 0.4, 0.58], twigGreen: 0.3,
    posture: { droop: 0, lean: 0 }, why: 'the great oak of the keep',
  },
  garage: {
    barkKind: 'smooth',
    leaf: 'coin', palette: 'silver', bark: 0x7c766c, stripe: null, marker: 'sign',
    leafScale: 0.95, leafLift: 0.9, vary: 0.8, mass: 0.9, massShape: [0.5, 0.36, 0.54], twigGreen: 0.25,
    posture: { droop: 0, lean: 0 }, why: 'a silver leafed street tree on the lawn',
  },
  cabana: {
    barkKind: 'smooth',
    leaf: 'ovate', palette: 'banyan', bark: 0x8a7c6a, stripe: null, marker: 'lantern',
    leafScale: 0.88, leafLift: 0.85, vary: 0.9, mass: 1, massShape: [0.46, 0.34, 0.5], twigGreen: 0.25,
    posture: { droop: 0.1, lean: 0 }, props: 16,
    why: 'a beach banyan over the cabana: the one tree, its limbs dropping prop roots to the sand as pillars',
  },
  cabin: {
    barkKind: 'fibrous',
    leaf: 'needle', palette: 'fir', bark: 0x7a3e26, stripe: null, marker: 'tag',
    leafScale: 1, leafLift: 0.6, vary: 0.7, mass: 1, massShape: [0.52, 0.3, 0.58], twigGreen: 0.8,
    posture: { droop: 0.6, lean: 0 }, why: 'the one tree as a red barked, dark needled evergreen from the sea of pines, its sprays drooping',
  },
  bonsai: {
    barkKind: 'fibrous',
    leaf: 'coin', palette: 'juniper', bark: 0x4e3d30, stripe: null, marker: 'tag',
    leafScale: 0.9, leafLift: 0.95, vary: 0.6, mass: 1, massShape: [0.56, 0.28, 0.6], twigGreen: 0.25,
    posture: { droop: 0, lean: 0 }, wire: 1, shari: 1, nebari: 1, hangTags: false, aged: 1, massLevel: true,
    why: 'the literal WikiBonsai overhead: the one tree wired, a silvered shari (no hang tags: paper on twine read as real notes)',
  },
  garden: {
    barkKind: 'smooth',
    leaf: 'ray', palette: 'daisy', bark: 0x7aa04a, stripe: null, marker: 'ribbon',
    leafScale: 1.45, leafLift: 0.6, vary: 0.4, mass: 0.85, massShape: [0.34, 0.34, 0.34], massColor: 0xf2bf2c, twigGreen: 0.6,
    posture: { droop: 0, lean: 0 }, why: 'a towering flower tree over a borrower\'s garden: every note a white ray petal on golden hearts',
  },
  jungle: {
    barkKind: 'furrowed',
    leaf: 'heart', palette: 'glade', bark: 0x4a4636, stripe: null, marker: 'lantern',
    leafScale: 1.05, leafLift: 0.75, vary: 0.5, mass: 1, massShape: [0.48, 0.3, 0.54], twigGreen: 0.4,
    posture: { droop: 0.2, lean: 0 }, why: 'the glowing jungle giant of the glade',
  },
  library: {
    barkKind: 'furrowed',
    leaf: 'lobed', palette: 'gilded', bark: 0x5e4a3e, stripe: null, marker: 'sign',
    leafScale: 1, leafLift: 0.8, vary: 1, mass: 1, massShape: [0.5, 0.4, 0.54], twigGreen: 0.2,
    posture: { droop: 0, lean: 0 }, why: 'an amber maple among the abbey ruins',
  },
  pirate: {
    barkKind: 'driftwood',
    leaf: 'leaflet', palette: 'palm', bark: 0x9a8058, stripe: null, marker: 'sign',
    leafScale: 1.45, leafLift: 0.5, vary: 0.6, mass: 0.7, massShape: [0.3, 0.2, 0.7], twigGreen: 0.55,
    posture: { droop: 0.25, lean: 0.85 }, rings: 0.3,
    why: 'the one tree on the deck, windswept: long leaflets streaming downwind off a ringed, sea worn bole',
  },
  spaceship: {
    barkKind: 'smooth',
    leaf: 'crystal', palette: 'frost', bark: 0x4a5266, stripe: null, marker: 'tag',
    leafScale: 1.1, leafLift: 0.8, vary: 0.5, mass: 0.8, massShape: [0.5, 0.4, 0.54], twigGreen: 0.1,
    posture: { droop: 0, lean: 0 }, why: 'a crystal tree grown under the dome',
  },
  fine: {
    barkKind: 'furrowed',
    leaf: 'ember', palette: 'ember', bark: 0x2e221c, stripe: null, marker: 'lantern',
    leafScale: 0.85, leafLift: 0.6, vary: 1, mass: 0.5, massShape: [0.32, 0.26, 0.4], twigGreen: 0,
    posture: { droop: 0.1, lean: 0 }, why: 'the one tree charred, every note a live ember',
  },
  unbearable: {
    barkKind: 'plain',
    // (round 20, the user: no candy cane and cotton candy: a fresh round
    // green tree on soft maple bark, a few pastel blossoms through it)
    // (a designer's pick: the one warm yellow crown in a pink, lilac and blue
    // world, echoing the cartoon sun; hearts read one note each; cream bark
    // the opposite of zen's dark; the veil averages to a clean buttercream)
    leaf: 'heart', palette: 'meringue', bark: 0xf2e4d4, stripe: null, marker: 'candy',
    leafScale: 1.15, leafLift: 0.75, vary: 0.7, mass: 1, massShape: [0.5, 0.42, 0.54], twigGreen: 0.1,
    posture: { droop: 0.05, lean: 0 }, why: 'the sky isle\'s sweetheart: a lemon-meringue tree of butter-yellow hearts on cream bark, the one sunny crown in a pink grove',
  },
  zen: {
    barkKind: 'smooth',
    leaf: 'petal', palette: 'sakura', bark: 0x5a3a3e, stripe: null, marker: 'ribbon',
    leafScale: 1.1, leafLift: 0.85, vary: 1, mass: 0.7, massShape: [0.5, 0.4, 0.54], twigGreen: 0.15,
    posture: { droop: 0.15, lean: 0 }, why: 'a pink cherry in bloom over the raked court',
  },
  zombie: {
    barkKind: 'furrowed',
    leaf: 'leaflet', palette: 'blight', bark: 0x3a3430, stripe: null, marker: 'ribbon',
    leafScale: 1.3, leafLift: 0, vary: 0.8, mass: 0.85, massShape: [0.2, 0.14, 0.55], massAcross: 0.6, twigGreen: 0.75,
    posture: { droop: 0.9, lean: 0 }, why: 'the one tree blighted over the dead corn, its sprays weeping like a willow\'s',
  },
  voxel: {
    // (our own blocky dialect: chalky pastel cubes on soft cocoa blocks,
    // each face painted and its edges shaded in, cozy, never pixel gritty)
    barkKind: 'plain', blocks: 0.5,
    leaf: 'cube', palette: 'moss', bark: 0xa98260, stripe: null, marker: 'sign',
    leafScale: 1, leafLift: 0.8, vary: 0, mass: 0, massShape: [0.5, 0.4, 0.5], twigGreen: 0.15,
    posture: { droop: 0, lean: 0 }, why: 'the one tree in blocks: stacked block columns and stepped limbs, every note one bevelled cube on the grid',
  },
};

/** each skin's theme: DATA the viewers read, never a builder branch */
export const SKIN_THEME: Record<string, DemoTheme> = {
  cabana: 'cabana', cabin: 'cabin', castle: 'castle', garage: 'garage', bonsai: 'bonsai', garden: 'garden',
  jungle: 'jungle', library: 'library', pirate: 'pirate', spaceship: 'spaceship',
  'this is fine': 'fine', 'this is unbearable': 'unbearable', voxel: 'voxel', zen: 'zen', zombie: 'zombie',
};

/** ROUND 20, HOW THE SKELETON GROWS: 'chart', the round 9 address on the
    crown shell (layoutCanonical, the default); 'vigor', the bottom up
    growth by the notes each file carries (semtree-vigor.ts, a prototype
    beside it, chosen with `grow=vigor`). Both grow a CanonLayout and its
    FormBase, so every theme, the renderer and the measures read either */
export type DemoGrow = 'chart' | 'vigor';
export const DEMO_GROWS: DemoGrow[] = ['chart', 'vigor'];
export interface DemoTreeOpts {
  theme: DemoTheme; leaf?: DemoLeaf; palette?: DemoPaletteId; grow?: DemoGrow;
  /** round 20: each note drawn as a CLUMP, its leaf (the hero) on a foliage
      body (visual only, never picked); the page folds the bodies on hover
      and focus (CLUMP_FOLD). Any count above 0 turns it on */
  clump?: number;
  /** round 20: a cartoon CANOPY VEIL, one see-through cloud over the crown (veilOf) */
  veil?: boolean;
  /** the ground the roots may cover, from the trunk's foot (reinRoots): a
      world's border; absent, they run as far as they grow */
  rootReach?: number;
}

/** a skin's theme, or a loud failure naming the skins that have one */
export function demoThemeFor(skinId: string): DemoTheme {
  const t: DemoTheme | undefined = SKIN_THEME[skinId];
  if (t === undefined) { throw new Error(`semtree-demo: no theme for skin '${skinId}' (have: ${Object.keys(SKIN_THEME).join(', ')})`); }
  return t;
}

/** a theme's style spec, checked against THEME_BOUNDS (a spec out of
    bounds could move the anchors, so it fails loudly instead) */
export function themeStyle(theme: DemoTheme): ThemeStyle {
  const s: ThemeStyle | undefined = THEME_STYLES[theme];
  if (s === undefined) { throw new Error(`semtree-demo: unknown theme '${String(theme)}' (have: ${DEMO_THEMES.join(', ')})`); }
  checkStyle(s, theme);
  return s;
}
export function checkStyle(s: ThemeStyle, name: string): void {
  const inside = (k: string, v: number, [lo, hi]: readonly [number, number]): void => {
    if (!(Number.isFinite(v) && v >= lo && v <= hi)) { throw new Error(`semtree-demo: theme '${name}' ${k} ${v} is outside [${lo}, ${hi}]`); }
  };
  inside('posture.droop', s.posture.droop, THEME_BOUNDS.droop);
  inside('posture.lean', s.posture.lean, THEME_BOUNDS.lean);
  inside('leafScale', s.leafScale, THEME_BOUNDS.leafScale);
  inside('mass', s.mass, THEME_BOUNDS.mass);
  inside('vary', s.vary, THEME_BOUNDS.vary);
  inside('leafLift', s.leafLift, THEME_BOUNDS.leafLift);
  inside('twigGreen', s.twigGreen, THEME_BOUNDS.twigGreen);
  if (s.props !== undefined) { inside('props', s.props, THEME_BOUNDS.props); }
  if (s.aged !== undefined) { inside('aged', s.aged, [0, 1]); }
  if (s.blocks !== undefined) { inside('blocks', s.blocks, [VOXEL.minBlock, VOXEL.maxBlock]); }
  if (!DEMO_LEAVES.includes(s.leaf)) { throw new Error(`semtree-demo: theme '${name}' names unknown leaf '${String(s.leaf)}'`); }
  if (!(s.palette in DEMO_PALETTES)) { throw new Error(`semtree-demo: theme '${name}' names unknown palette '${String(s.palette)}'`); }
  if (!BARK_KINDS.includes(s.barkKind)) { throw new Error(`semtree-demo: theme '${name}' names unknown bark '${String(s.barkKind)}' (have: ${BARK_KINDS.join(', ')})`); }
}

/** the options made whole: a theme's own leaf and palette fill the gaps */
export function resolveDemoOpts(opts: DemoTreeOpts): { theme: DemoTheme; leaf: DemoLeaf; palette: DemoPaletteId } {
  if (!DEMO_THEMES.includes(opts.theme)) { throw new Error(`semtree-demo: unknown theme '${String(opts.theme)}' (have: ${DEMO_THEMES.join(', ')})`); }
  if (opts.leaf !== undefined && !DEMO_LEAVES.includes(opts.leaf)) {
    throw new Error(`semtree-demo: unknown leaf '${String(opts.leaf)}' (have: ${DEMO_LEAVES.join(', ')})`);
  }
  if (opts.palette !== undefined && !(opts.palette in DEMO_PALETTES)) {
    throw new Error(`semtree-demo: unknown palette '${String(opts.palette)}' (have: ${DEMO_PALETTE_IDS.join(', ')})`);
  }
  const st: ThemeStyle = themeStyle(opts.theme);
  const leaf: DemoLeaf = opts.leaf ?? st.leaf;
  const palette: DemoPaletteId = opts.palette ?? (opts.leaf !== undefined ? LEAF_PALETTE[opts.leaf] : st.palette);
  return { theme: opts.theme, leaf, palette };
}

/* --- per note traits (fake data, real mechanism) ---------------------------------- */

export interface NoteTraits { words: number; age: number }

/** a stand in for a note's length and age: a heavy tailed word count (most
    notes short, a few long) and an age in [0, 1) (0 fresh, 1 old) */
export function noteTraits(ref: string): NoteTraits {
  const h: number = hashString(ref);
  const u: number = hash01(h, 0x3d1);
  return { words: Math.round(60 + 3000 * u * u * u), age: hash01(h, 0x3d2) };
}

/** a leaf's size multiplier from its note's word count: 0.72 .. 1.32 */
export function leafScaleFor(words: number): number {
  if (!(words > 0)) { throw new Error(`semtree-demo: a note's word count must be positive (got ${words})`); }
  const k: number = Math.min(1, Math.max(0, Math.log(words / 60) / Math.log(51)));
  return 0.72 + 0.6 * k;
}

/* --- shared types and vector helpers ------------------------------------------------ */

export type V3 = [number, number, number];
type TwigMode = 'spray' | 'hang' | 'pad' | 'cling' | 'frond' | 'head';

/** a limb: its tag, depth, path, radii, root flare; `parent` the index of
    the limb it grows from (round 9; -1 for the trunk) */
export interface DemoLimb {
  ref: string; depth: number; path: V3[]; r0: number; r1: number; flare: number; parent?: number;
  /** round 13: the radius at each path point (the pipe model, limbRadii),
      else r0 to r1 */
  rr?: number[];
  /** round 18: a LEADER, a lone child index file carrying its parent's axis
      on (growKids): it runs on up, its own children branch from it, and the
      passes that give a limb its departure angle leave it be */
  axis?: boolean;
  /** round 18: the share of its length a limb kept when trimmed to its last
      seat (trimLimbs); a twig's canonical share along it reads through it */
  kept?: number;
  /** round 14b: a scaffold limb's LEADER, shared with the others of group
      `g` for the first `s` of its length (by length), where they run as one */
  lead?: { g: number; s: number };
}

/** a limb's radius at s in [0, 1] along it (no root flare): its own
    radius per point when it has them (round 13), else r0 easing to r1 */
export function limbR(b: DemoLimb, s: number): number {
  const t: number = clamp01(s);
  if (b.rr !== undefined && b.rr.length === b.path.length && b.rr.length > 1) {
    const x: number = t * (b.rr.length - 1);
    const k: number = Math.min(b.rr.length - 2, Math.floor(x));
    return b.rr[k] + (b.rr[k + 1] - b.rr[k]) * (x - k);
  }
  return b.r0 + (b.r1 - b.r0) * Math.pow(t, 0.8);
}
/** a twig from its seat `a` toward `b`; `sag` > 0 makes it an arching
    frond: its tip falls `sag` of its length below the straight line */
export interface DemoTwig {
  ref: string; a: V3; b: V3; r: number; sag: number; span: number;
  /** round 10: the twig as drawn, a smooth curve from its seat `a` to its
      end `b` (a straight stick when absent), and its radius at the end:
      it tapers from `r` to `r1` */
  path?: V3[]; r1?: number;
}
export interface DemoLeafRow {
  ref: string;      // the note
  tag: string;      // the tag whose limb carries it
  cat: string;      // its top level category (a faint shared hue)
  twig: number;     // index into the layout's twigs
  pos: V3; fwd: V3; up: V3;
  /** the crown shell's outward normal at the leaf (round 9): a leaf facing
      away from the camera is on the far side of the crown */
  nrm: V3;
  size: number; age: number; words: number;
  /** round 21: where its stalk leaves its twig, when the layout set it (a
      sprout's leaf runs straight out from here); else the twig's point
      nearest the leaf */
  seat?: V3;
}
export interface DemoLayout {
  /** round 14: the theme this is the one form in */
  theme: DemoTheme;
  /** round 18: the theme's floor on its wood's age (ThemeStyle.aged) */
  aged?: number;
  /** round 18: its canopy masses lie level, as pads (ThemeStyle.massLevel) */
  massLevel?: boolean;
  limbs: DemoLimb[];
  twigs: DemoTwig[];
  leaves: DemoLeafRow[];
  notes: number;
  tags: number;
  leafSize: number;
  /** round 14: the leaf card's stem, in leaf lengths: the card hangs from
      its stem's end so its blade middle lies on the note's anchor */
  stem: number;
  bark: number;
  stripe: number | null;   // a candy cane trunk's second color
  marker: MarkerStyle;
  /** the canopy clumps under the leaves: strength and half extents */
  mass: number;
  massShape: V3;
  massColor: number | null;
  wire: number; shari: number; nebari: number; hangTags: boolean;
  twigGreen: number;
  /** round 14b: the form's few surface roots, part of its one wood */
  roots: DemoRoot[];
  /** round 15: the bark's texture */
  barkKind: BarkKind;
  /** the form's trunk axis through the crown (the canonical axis mapped),
      bottom to top: bearings are read about it (see bearingOf) */
  axis: V3[];
  /** round 20: how its skeleton grew (absent: the chart's) */
  grow?: DemoGrow;
  /** round 12, a banyan's PROP ROOTS: aerial roots dropped from its limbs to
      the ground and thickened into pillars, each from a point on its host
      limb (an index into `limbs`) nearly plumb down to y 0 */
  props?: DemoProp[];
  /** round 12: the trunk's leaf scar rings, 0..1 (a palm's bole) */
  rings?: number;
  /** round 20: every leaf draws its stalk, a stemless kind too (a VIGOR tree's) */
  stalks?: boolean;
  /** round 13: a banyan's young aerial roots, hanging part way down (thin,
      tapering to a tip, not reaching the ground) */
  aerial?: DemoProp[];
  /** round 12: a twig tuft's cap across and thick, in leaf sizes */
  massAcross?: number;
  /** the canonical leaf cell (ANCHOR_TOL's unit), for what snaps to a grid */
  cell?: number;
  /** how much larger a leaf LOOKS than its cell (CanonLayout.leafBoost): a
      grid leaf's cube is drawn at the look, as every card is (VOXEL) */
  look?: number;
  /** VOXEL WOOD (ThemeStyle.blocks): a mature tree's block edge, world
      units; the lattice drawn is voxelGrid's, finer on a young tree */
  blocks?: number;
}
/** a prop root (round 12): from its host limb down to the ground, r0 at the
    limb, r1 (thicker) at its foot */
export interface DemoProp { host: number; path: V3[]; r0: number; r1: number }

const UP: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
const DOWN: THREE.Vector3 = new THREE.Vector3(0, -1, 0);
const tup = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
const vec = (p: V3): THREE.Vector3 => new THREE.Vector3(p[0], p[1], p[2]);
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const smoothstep = (a: number, b: number, x: number): number => { const t: number = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

interface Tally { notes: number; tags: number }

/** notes and tags under each node (validated first by semtreeAge; a node
    cited twice is counted at each citation) */
export function tallyOf(root: GardenNode): Map<GardenNode, Tally> {
  const t: Map<GardenNode, Tally> = new Map();
  const visit = (n: GardenNode): Tally => {
    const done: Tally | undefined = t.get(n);
    if (done !== undefined) { return done; }
    const k: Tally = n.children.length === 0 ? { notes: 1, tags: 0 } : { notes: 0, tags: 1 };
    for (const c of n.children) { const s: Tally = visit(c); k.notes += s.notes; k.tags += s.tags; }
    t.set(n, k);
    return k;
  };
  visit(root);
  return t;
}

/** a point and tangent along a polyline at t in [0, 1] (by length) */
function along(path: V3[], t: number): { p: THREE.Vector3; d: THREE.Vector3 } {
  const lens: number[] = [];
  let total: number = 0;
  for (let i = 1; i < path.length; i++) {
    const l: number = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]);
    lens.push(l);
    total += l;
  }
  let want: number = clamp01(t) * total;
  for (let i = 0; i < lens.length; i++) {
    if (want <= lens[i] || i === lens.length - 1) {
      const f: number = lens[i] > 0 ? Math.min(1, want / lens[i]) : 0;
      const a: THREE.Vector3 = vec(path[i]), b: THREE.Vector3 = vec(path[i + 1]);
      const d: THREE.Vector3 = b.clone().sub(a);
      if (d.lengthSq() === 0) { d.copy(UP); }
      return { p: a.lerp(b, f), d: d.normalize() };
    }
    want -= lens[i];
  }
  throw new Error('semtree-demo: a limb path needs two points');
}

const pathLength = (path: V3[]): number => {
  let s: number = 0;
  for (let i = 1; i < path.length; i++) { s += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]); }
  return s;
};

/** two unit vectors perpendicular to `ax` */
function basisAround(ax: THREE.Vector3): [THREE.Vector3, THREE.Vector3] {
  const ref: THREE.Vector3 = Math.abs(ax.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0);
  const u: THREE.Vector3 = new THREE.Vector3().crossVectors(ref, ax).normalize();
  const v: THREE.Vector3 = new THREE.Vector3().crossVectors(ax, u).normalize();
  return [u, v];
}

/** a leaf's face: `want` made perpendicular to `fwd`, then rolled a little */
function faceOf(fwd: THREE.Vector3, want: THREE.Vector3, roll: number): THREE.Vector3 {
  const n: THREE.Vector3 = want.clone().addScaledVector(fwd, -want.dot(fwd));
  if (n.lengthSq() < 1e-6) { n.copy(basisAround(fwd)[0]); }
  n.normalize();
  return n.applyAxisAngle(fwd, roll);
}

/* --- the canonical skeleton (one per vault) ------------------------------------------ */

/** a twig in the canonical tree: its seat on its tag's limb, heading, and
    length; it ends at its HEAD, just under its leaves on the crown shell */
export interface CanonTwig {
  ref: string; a: V3; dir: V3; len: number;
  /** round 10: the chart slot the twig owns, [t0, t1, u0, u1] (bearing and
      shell height): every note of the twig lies inside it */
  box: [number, number, number, number];
  /** round 10: the limb it is seated on, and where along it (0..1, by length) */
  limb: number; t: number;
}
/** a note's leaf in the canonical tree. Round 9: every leaf sits ON the
    crown's shell, at the place its ADDRESS names (see crownChart): `p` its
    blade, `n` the shell's outward normal there, `al` the way down its twig
    (the strip its twig's notes follow, seat outward), `side` which side of
    the twig it hangs on, `th` and `u` its chart coordinates (bearing, and
    height on the shell) */
export interface CanonLeaf {
  ref: string; tag: string; cat: string;
  twig: number;     // index into twigs
  j: number;        // slot along the twig (0 nearest the seat)
  size: number; age: number; words: number;
  p: V3; n: V3; al: V3; side: number; th: number; u: number;
  /** round 10: how far its lobes bulge it out of the shell (share of the radii) */
  bump: number;
  /** round 19: the recess its file sets (rhoOf; 1, or absent, for none) */
  rho?: number;
  /** round 20: a lone leaf standing up off its stem's tip (a one note sprout) */
  upright?: boolean;
}
export interface CanonLayout {
  limbs: DemoLimb[];
  twigs: CanonTwig[];
  leaves: CanonLeaf[];
  notes: number;
  tags: number;
  leafSize: number;
  /** round 18: a leaf card's size over leafSize (1 where the cell, not the
      cap, sizes the leaves: every garden but a small one) */
  leafBoost?: number;
  /** the crown, from the tag count alone (never the notes, so a new note
      cannot move it): centre height, half height, reach, and the crown
      space height where the first limb leaves the trunk */
  frame: { cy: number; ry: number; r: number; base: number };
  /** every tag's region of the crown chart, and each tag's own notes' block */
  chart: ChartRect[];
  /** round 20: how it grew (absent: the chart's, layoutCanonical). A
      'vigor' layout brings its own form (adoptForm), and no size of it is
      dressed as a sprout: its one rule set grows the sprout too */
  grow?: DemoGrow;
}

/** THE CROWN SHELL (round 9): the canonical crown is a dome, and every leaf
    lies on it, so no note is buried inside the crown. In crown units (the
    frame): its reach and half height in L0, its centre in L0, and the band
    of heights u (= cos of the angle from the crown's top) it covers, top
    to the lower rim. Equal area in (bearing, u): a region's area is its
    bearing span times its u span */
export const SHELL = {
  rh: 1.0, rv: 0.85, cy: 1.3, trunkTop: -0.25,
  uTop: Math.cos((5 * Math.PI) / 180), uBot: Math.cos((108 * Math.PI) / 180),
  /** a tag's own share of the crown over and above its notes, in notes: room
      for its wood (a branch of a few notes still reads as a branch) */
  tagW: 2,
  /** clumps: each region (to depth 3) and each block of notes bulges out of
      the shell, this share of the reach by depth (0: a block), so the crown
      reads as lobes of lobes, never a smooth ball */
  bump: [0.045, 0.05, 0.04, 0.03] as number[],
  /** a twig's head sits this share of the reach under its leaves */
  under: 0.07,
  /** the trunk's span where the first limbs leave it */
  seat0: [0.5, 0.97] as [number, number], seat: [0.3, 0.92] as [number, number],
};

/** a region of the crown chart: bearing t0..t1 (radians, increasing
    clockwise from above, the first category centred on the front) and
    height u0..u1 on the shell (u1 the top). `own`: the block of a tag's
    own notes; else the tag's whole region (its notes and its sub tags) */
export interface ChartRect {
  ref: string; depth: number; t0: number; t1: number; u0: number; u1: number; own: boolean; split: 'theta' | 'height';
  /** round 22: the tag's place among its parent's children (a tag's own
      block takes the tag's): the sway reads it (fillBlock) */
  index?: number;
}

/** the shell in world units, from the frame */
interface Shell { rh: number; rv: number; cy: number }
/** a point on the shell at bearing th, height u, pushed out by `out` (share of the radii) */
function shellPoint(sh: Shell, th: number, u: number, out = 0): THREE.Vector3 {
  const sp: number = Math.sqrt(Math.max(0, 1 - u * u));
  const k: number = 1 + out;
  return new THREE.Vector3(sh.rh * k * sp * Math.cos(th), sh.cy + sh.rv * k * u, sh.rh * k * sp * Math.sin(th));
}
function shellNormal(sh: Shell, th: number, u: number): THREE.Vector3 {
  const p: THREE.Vector3 = shellPoint(sh, th, u);
  return new THREE.Vector3(p.x / (sh.rh * sh.rh), (p.y - sh.cy) / (sh.rv * sh.rv), p.z / (sh.rh * sh.rh)).normalize();
}
/** the way DOWN the shell at (th, u): toward the lower rim along the meridian */
function shellDown(sh: Shell, th: number, u: number): THREE.Vector3 {
  const e: number = 1e-3;
  const a: THREE.Vector3 = shellPoint(sh, th, Math.min(1, u + e)), b: THREE.Vector3 = shellPoint(sh, th, Math.max(-1, u - e));
  return b.sub(a).normalize();
}
/** a direction on the shell at (th, u) from its local east (clockwise) and
    down parts */
function shellAlong(sh: Shell, th: number, u: number, d: [number, number]): THREE.Vector3 {
  const down: THREE.Vector3 = shellDown(sh, th, u);
  const east: THREE.Vector3 = new THREE.Vector3(-Math.sin(th), 0, Math.cos(th));
  return east.multiplyScalar(d[0]).addScaledVector(down, d[1]).normalize();
}
/** the shell's length per unit u, and per unit bearing, at height u */
const perU = (sh: Shell, u: number): number => {
  const sp: number = Math.max(0.05, Math.sqrt(Math.max(0, 1 - u * u)));
  // ds/du = sqrt((rh cos psi)^2 + (rv sin psi)^2) / sin psi
  return Math.sqrt((sh.rh * u) ** 2 + (sh.rv * sp) ** 2) / sp;
};
const perTh = (sh: Shell, u: number): number => sh.rh * Math.sqrt(Math.max(0, 1 - u * u));
/** a rect's physical size: its width at mid height, and its height */
function rectSize(sh: Shell, r: { t0: number; t1: number; u0: number; u1: number }): { w: number; h: number } {
  let h: number = 0;
  const n: number = 6;
  for (let k = 0; k < n; k++) { const u: number = r.u0 + ((r.u1 - r.u0) * (k + 0.5)) / n; h += perU(sh, u) * ((r.u1 - r.u0) / n); }
  return { w: perTh(sh, (r.u0 + r.u1) / 2) * (r.t1 - r.t0), h };
}

/** a node's weight in the chart: its notes plus a little per tag */
const chartWeight = (t: Tally): number => t.notes + SHELL.tagW * t.tags;

/** THE CROWN CHART: the memory palace's address, as regions of the shell.
    The categories take bearings round the crown in index order, clockwise
    from the front (the first centred on it), each in proportion to its
    notes (plus a little per tag). Inside a region, its own notes come
    first, then its sub tags in index order, splitting the region along its
    longer side: across (clockwise) or down (top to bottom). A region's area
    is its share of the notes, so the leaves lie evenly over the crown */
/** round 19: a region spanning this much bearing splits round the crown */
const WIDE_REGION: number = 1.5 * Math.PI;
export function chartOf(tree: GardenNode, tally: Map<GardenNode, Tally>, sh: Shell): { rects: ChartRect[]; region: Map<GardenNode, ChartRect>; block: Map<GardenNode, ChartRect> } {
  const rects: ChartRect[] = [];
  const region: Map<GardenNode, ChartRect> = new Map();
  const block: Map<GardenNode, ChartRect> = new Map();
  const visit = (node: GardenNode, r: ChartRect, above: 'theta' | 'height' | null = null): void => {
    region.set(node, r);
    rects.push(r);
    const notes: GardenNode[] = node.children.length === 0 ? [node] : node.children.filter((k: GardenNode) => k.children.length === 0);
    const kids: GardenNode[] = node.children.filter((k: GardenNode) => k.children.length > 0);
    const items: Array<{ node: GardenNode | null; w: number }> = [];
    for (const k of kids) { items.push({ node: k, w: chartWeight(tally.get(k) as Tally) }); }
    // a tag's own notes come first; the ROOT's come last (behind), so the
    // first category always faces the front, even once loose notes arrive
    if (notes.length > 0) { const own: { node: GardenNode | null; w: number } = { node: null, w: notes.length }; if (r.depth === 0 && kids.length > 0) { items.push(own); } else { items.unshift(own); } }
    const sum: number = items.reduce((s: number, it: { node: GardenNode | null; w: number }) => s + it.w, 0);
    const size: { w: number; h: number } = rectSize(sh, r);
    // alternation, read from the tree alone (a split that followed the
    // rect's shape could flip as notes arrive and swing a whole region).
    // Round 18 (19a): a region that wraps most of the crown (a vault wrapped
    // in one top note, its lone child inheriting the whole circle) splits ROUND
    // the crown, never into full height rings (each file a ring wrapping the
    // tree, its last near the ground); otherwise each level turns the other
    // way from the level above it
    const split: 'theta' | 'height' = r.depth === 0 || r.t1 - r.t0 >= WIDE_REGION ? 'theta' : above === 'theta' ? 'height' : 'theta';
    void size;
    r.split = split;
    let at: number = 0;
    items.forEach((it: { node: GardenNode | null; w: number }, k: number) => {
      const f0: number = at / sum, f1: number = (at + it.w) / sum;
      at += it.w;
      const sub: ChartRect = split === 'theta'
        ? { ref: '', depth: r.depth + 1, t0: r.t0 + (r.t1 - r.t0) * f0, t1: r.t0 + (r.t1 - r.t0) * f1, u0: r.u0, u1: r.u1, own: false, split: 'theta' }
        : { ref: '', depth: r.depth + 1, t0: r.t0, t1: r.t1, u0: r.u1 - (r.u1 - r.u0) * f1, u1: r.u1 - (r.u1 - r.u0) * f0, own: false, split: 'theta' };
      if (it.node === null) {
        const b: ChartRect = { ...sub, ref: node.ref, depth: r.depth, own: true, index: r.index ?? 0 };
        block.set(node, b);
        rects.push(b);
      } else {
        visit(it.node, { ...sub, ref: it.node.ref, index: k }, split);
      }
    });
  };
  const cats: GardenNode[] = tree.children.filter((k: GardenNode) => k.children.length > 0);
  const ownN: number = tree.children.length === 0 ? 1 : tree.children.length - cats.length;
  // the first category (or, in a garden of loose notes, the notes) is centred on the front
  const first: number = cats.length > 0 ? chartWeight(tally.get(cats[0]) as Tally) : ownN;
  const total: number = ownN + cats.reduce((s: number, k: GardenNode) => s + chartWeight(tally.get(k) as Tally), 0);
  const t0: number = FRONT_THETA - (Math.PI * first) / Math.max(1, total);
  visit(tree, { ref: tree.ref, depth: 0, t0, t1: t0 + Math.PI * 2, u0: SHELL.uBot, u1: SHELL.uTop, own: false, split: 'theta' });
  return { rects, region, block };
}

/** one note's seat in its block: its chart place, its twig and slot, the
    side of the strip it hangs on, its twig's head and the way along the
    strip (both in chart terms), and (round 10) its twig's SLOT, the chart
    box [t0, t1, u0, u1] the twig owns, so a species can lay the twig's
    notes out in its own way inside it */
interface BlockSeat {
  th: number; u: number; twig: number; j: number; side: number; head: [number, number]; al: [number, number]; box: [number, number, number, number];
  /** round 22: a seedling spray's leaf is drawn in by this (a share of the
      shell's radii; absent: on the shell) */
  rho?: number;
}

/** a block's leaf seats: twigs of CANON.per notes in reading order (rows
    top to bottom, each row clockwise), as many to a row as its width holds
    at that height; each twig a short strip down the shell, its notes
    alternating sides from the seat outward. Rows alternate direction, so
    a note pushed along by new ones slides, never jumps. Returns chart positions */
/** how hard a tall block's rows lift toward the top (round 18): the
    exponent on a row's place down the block, 1 + ROW_LIFT */
const ROW_LIFT: number = 0.3;
/** and how hard a seedling's (GrowthSize.seed) */
const SEED_LIFT: number = 4;
/** round 21: how far a tall sliver block's few rows sway from their even
    places, in rows (see fillBlock) */
const ROW_SWAY: number = 0.4;
/** ROUND 22, A SEEDLING'S SPRAY (the user: "8 notes, one file could stand
    to fan out"; it was a cabbage at the stem's tip): a sprout's block lays
    its notes one by one down the dome from `top` degrees off the apex to
    `bottom` (by the count: three notes stay a tuft, eight open to a spray),
    round it by the golden angle (a wedge zigzags its own span by the same
    sequence), each drawn in by `rho` so the lower stalks stay in reach */
const SPRAY = { top: 8, bottom: [20, 75] as [number, number], perNote: 8.5, rho: 0.85 };
function sprayBlock(b: ChartRect, n: number): BlockSeat[] {
  const out: BlockSeat[] = [];
  const mid: number = (b.t0 + b.t1) / 2, span: number = b.t1 - b.t0;
  const whole: boolean = span >= Math.PI * 1.99;
  const bottom: number = Math.min(SPRAY.bottom[1], Math.max(SPRAY.bottom[0], SPRAY.top + SPRAY.perNote * n));
  const eU: number = (b.u1 - b.u0) * 0.02, eT: number = span * 0.02;
  for (let q = 0; q < n; q++) {
    const polar: number = ((SPRAY.top + (bottom - SPRAY.top) * ((q + 0.5) / n)) * Math.PI) / 180;
    const u: number = Math.min(b.u1 - eU, Math.max(b.u0 + eU, Math.cos(polar)));
    const th: number = whole ? mid + q * GOLDEN : Math.min(b.t1 - eT, Math.max(b.t0 + eT, mid + span * 0.4 * (2 * ((q * 0.618034 + 0.25) % 1) - 1)));
    out.push({ th, u, twig: Math.floor(q / CANON.per), j: q % CANON.per, side: q % 2 === 0 ? -1 : 1, head: [mid, b.u1 - eU], al: [0, 1], box: [b.t0, b.t1, b.u0, b.u1], rho: SPRAY.rho });
  }
  return out;
}
function fillBlock(sh: Shell, b: ChartRect, n: number, s: number, leaf: number = s, seed: number = 0): BlockSeat[] {
  if (seed >= 0.5 && n > 1) { return sprayBlock(b, n); }
  // round 18: a strip's leaves sit a LEAF apart (`leaf`), its slots a cell
  // (`s`): in a small garden a cell is far wider than a leaf, and a twig's
  // few leaves spread over it floated apart in the air
  const lf: number = Math.min(s, leaf);
  const per: number = CANON.per;
  const m: number = Math.ceil(n / per);
  const { h } = rectSize(sh, b);
  // the fewest rows whose room holds the twigs (rows span the block's
  // height evenly); each row a fixed number of SLOTS by its width, filled in
  // order, so a new twig takes the next slot and the others stay put
  // ROUND 18: a block that is a tall sliver of the whole crown (a small
  // garden's index file, a wedge from top to bottom with two twigs in it)
  // pulls its rows up toward the top, as a young tree's leaves crowd to the
  // light: spaced evenly, its two rows sat a quarter and three quarters
  // down, and no leaf in the garden came within 20 degrees of the top (a
  // bald ring). A small block in a large garden is untouched
  // (only a block of a row or two: a large garden's tall blocks hold many
  // rows, and lifting them moved every note in them as the garden grew)
  const tall: number = smoothstep(0.5, 0.9, (b.u1 - b.u0) / (SHELL.uTop - SHELL.uBot));
  // (a seedling's few leaves lift right to the crown's top, onto its stem's
  // tip, never part way down its side)
  const lift = (R: number): number => 1 + ROW_LIFT * tall * clamp01((4 - R) / 2) + SEED_LIFT * seed;
  // ROUND 21, THE SWAY: a tall sliver block of a row or two sits its rows a
  // share of a row up or down from their even places (fading as it fills
  // with rows like the lift). Every such block in a garden of many small
  // files (twenty five files of four, twelve of one) put its one twig at the
  // same height, and the crown was a RING of tufts round a bare top, its
  // limbs spokes at one level; now they fill the dome from its top to its
  // sides, and the limbs leave the trunk at their own heights. A seedling
  // keeps its lift to the tip.
  // ROUND 22: the share is the golden sequence of the tag's place among its
  // siblings (ChartRect.index), not a hash of its ref: the first sibling's
  // rows sway right up (the top cap always holds a tuft), and every count
  // of siblings spreads its tufts evenly from the top to the sides, so a
  // balanced garden's crown is full and balanced; by its own index, a
  // block's sway still holds as files are appended after it
  // (a block wrapping the whole crown, a flat garden's, rows round the top
  // already and keeps still)
  const sway: number = b.t1 - b.t0 >= Math.PI * 1.99 ? 0 : ROW_SWAY * tall * (1 - seed) * (((b.index ?? 0) * 0.618034) % 1 - 0.5) * 2;
  // (a row swayed UP keeps room over it for its strips' upper leaves: at
  // the dome's pole they were clamped onto the block's top edge in a pile,
  // three notes a sixth of a cell apart)
  const roomed = (u: number): number => { let v: number = u; for (let k = 0; k < 4; k++) { v = Math.min(v, b.u1 - (b.u1 - b.u0) * 0.02 - (1.3 * lf) / perU(sh, v)); } return v; };
  const rowAt = (r: number, R: number): number => {
    const u: number = b.u1 - (b.u1 - b.u0) * Math.pow((r + 0.5 + sway * clamp01((4 - R) / 2)) / R, lift(R));
    return sway < 0 ? roomed(u) : u;
  };
  const capAt = (R: number): number[] => {
    const caps: number[] = [];
    for (let r = 0; r < R; r++) {
      const u: number = rowAt(r, R);
      caps.push(Math.max(1, Math.floor((perTh(sh, u) * (b.t1 - b.t0)) / (2 * s) + 0.1)));
    }
    return caps;
  };
  let R: number = 1;
  while (R < m && capAt(R).reduce((x: number, y: number) => x + y, 0) < m) { R++; }
  // never rows so tall a strip floats alone in them
  R = Math.max(R, Math.min(m, Math.floor(h / (4.5 * s))));
  const caps: number[] = capAt(R);
  const counts: number[] = [];
  let todo: number = m;
  for (let r = 0; r < R; r++) { const c: number = Math.min(caps[r], todo); counts.push(c); todo -= c; }
  if (todo > 0) { throw new Error(`semtree-demo: block '${b.ref}' has no room for ${todo} twigs`); }
  const out: BlockSeat[] = [];
  let k: number = 0;
  for (let r = 0; r < R; r++) {
    const uc: number = rowAt(r, R);
    // (a row's height: from its own edge above to the next's below)
    const edge = (x: number): number => b.u1 - (b.u1 - b.u0) * Math.pow(Math.max(0, Math.min(1, x / R)), lift(R));
    const du: number = edge(r) - edge(r + 1);
    // (round 18: a row under half full spreads its twigs evenly round it: a
    // small garden's index file wrapping the whole crown packed its few
    // twigs from the row's start, every note on one side of the tree. A row
    // half full or more fills slot by slot, so a growing garden holds still)
    const sparse: boolean = counts[r] * 2 <= caps[r];
    const slots: number = sparse ? Math.max(1, counts[r]) : Math.max(1, caps[r]);
    const dth: number = (b.t1 - b.t0) / slots;
    // a strip's box in shell lengths; the strip runs DOWN the shell, or
    // ACROSS (clockwise) where its box is wide and low, whichever keeps its
    // leaves further apart; never more than a cell apart
    const ptc: number = perTh(sh, uc), puc: number = perU(sh, uc);
    const W: number = dth * ptc, H: number = du * puc;
    const downScore: number = Math.min(Math.min(s, W / 2.2), Math.min(s, H / 3.2));
    const acrossScore: number = Math.min(Math.min(s, H / 2.2), Math.min(s, W / 3.2));
    const across: boolean = acrossScore > downScore * 1.15;
    const sx: number = across ? Math.min(lf, H / 2.2) : Math.min(lf, W / 2.2);
    const L: number = across ? Math.min(lf, W / 3.2) : Math.min(lf, H / 3.2);
    for (let c = 0; c < counts[r] && k < m; c++, k++) {
      // rows run back and forth (a plough's path): a twig pushed on by one
      // more note goes to the next row's near end, never across the block
      const tc: number = b.t0 + dth * ((r % 2 === 0 ? c : slots - 1 - c) + 0.5);
      // a little life: each strip turned and nudged in its slot (by its
      // block and index, so it holds as notes arrive elsewhere)
      const hk: number = hashU32(hashString(b.ref), k);
      const rot: number = (across ? -Math.PI / 2 : 0) + (hash01(hk, 1) - 0.5) * 0.4;
      const t1: number = tc + (hash01(hk, 2) - 0.5) * 0.15 * dth, u1c: number = uc + (hash01(hk, 3) - 0.5) * 0.12 * du;
      // local frame: x east (clockwise), y down; the strip's along and side
      const al: [number, number] = [-Math.sin(rot), Math.cos(rot)], sd: [number, number] = [Math.cos(rot), Math.sin(rot)];
      const eT: number = Math.min(0.25 * s / ptc, (b.t1 - b.t0) * 0.02), eU: number = Math.min(0.25 * s / puc, (b.u1 - b.u0) * 0.02);
      // the twig's slot: its column of the row, inside the block
      const box: [number, number, number, number] = [Math.max(b.t0, tc - dth / 2), Math.min(b.t1, tc + dth / 2), Math.max(b.u0, uc - du / 2), Math.min(b.u1, uc + du / 2)];
      for (let j = 0; j < per; j++) {
        const q: number = k * per + j;
        if (q >= n) { break; }
        const side: number = j % 2 === 0 ? -1 : 1;
        // along the strip: alternate sides, half a step along each, from
        // the seat outward
        const a: number = (j + 0.5 - per / 2) * 0.5 * L, w: number = side * 0.5 * sx;
        const x: number = al[0] * a + sd[0] * w, y: number = al[1] * a + sd[1] * w;
        const ha: number = -1.6 * L;
        out.push({
          th: Math.min(b.t1 - eT, Math.max(b.t0 + eT, t1 + x / ptc)), u: Math.min(b.u1 - eU, Math.max(b.u0 + eU, u1c - y / puc)), twig: k, j, side,
          head: [t1 + (al[0] * ha) / ptc, u1c - (al[1] * ha) / puc], al, box,
        });
      }
    }
  }
  return out;
}

/** the one canonical shape. Constants, not a form */
const CANON = {
  trunk: 0.8, girth: 1.2,
  /** limb bend and wiggle, and how far out each depth's limb reaches
      toward its region (share of the way to the shell) */
  bend: 0.12, kink: 0.04,
  /** leaves per twig */
  per: 6,
};
const GOLDEN: number = 2.39996;

interface Ctx {
  /** round 18: how much a seedling this garden is (0..1, GrowthSize.seed) */
  seed: number;
  out: CanonLayout;
  tally: Map<GardenNode, Tally>;
  L0: number;
  R0: number;
  N: number;
  leafSize: number;
  sh: Shell;
  region: Map<GardenNode, ChartRect>;
  block: Map<GardenNode, ChartRect>;
  s: number;
  /** each limb's parent limb (-1 for the trunk) */
  parent: number[];
  /** each twig's limb and head: seated once the wood has settled */
  pending: Array<{ twig: number; limb: number; head: THREE.Vector3 }>;
}

/** ROUND 18, THE SIZE MODEL: how big the tree has grown, read from its
    chart weight W (notes plus a little per tag). A real tree ages: a
    sapling is slim with a low, light crown; a mature tree stands on a tall,
    thick bole under a broad, domed crown. So every measure is a smooth
    function of W, steeper than before round 18 (10,000 notes now stand
    nearly four times the reach of 100):
     - `age` 0 (a dozen notes) .. 1 (ten thousand), by log W;
     - `L0` the crown's reach, a power of W (GROWTH.exp);
     - `R0` the trunk's canonical girth, a share of the reach that grows
       with age (a sapling's stem is slim, an old bole stout);
     - `cy`, `rv` the crown's centre height and half height in reaches:
       the bole stands taller and the crown domes as the tree ages;
     - `leaf` the bound on a leaf's size, a share of the reach: a small
       garden's few notes would otherwise each claim a huge cell, and
       its leaves would drown the tree. Leaves stay a real size, the
       crown open between them, as a sapling's is.
    Notes move the frame a little as they arrive (growth), within the drift
    bounds (`growthStability`) */
export const GROWTH = {
  /** the reach: base x W^exp */
  base: 30, exp: 0.27,
  /** age runs from W = w0 (0) to W = w1 (1), by log W */
  w0: 12, w1: 10000,
  /** the trunk's canonical girth over the reach, sapling and mature */
  girth: [0.022, 0.05] as [number, number],
  /** the crown's centre height and half height, in reaches, sapling and mature */
  cy: [0.75, 1.55] as [number, number], rv: [0.85, 0.97] as [number, number],
  /** a leaf's size, the layout's own unit, is at most this share of the reach */
  leaf: 0.2,
  /** a leaf as SEEN may grow to this share of the reach (round 18: at 0.2 a
      sapling's few leaves read as specks on its wood, the health sweep's
      sad trees). Only the leaf cards grow (CanonLayout.leafBoost): the wood,
      built in the layout's unit, keeps its girths and clearances */
  leafLook: 0.4,
  /** round 18, THE SEEDLING (round 19: a SPROUT, every garden of fewer
      than 10 notes, the user's call): a garden of at most seedling[0] notes is one
      (fading out by seedling[1]): its leaves look seedLook of the reach, and
      its crown's centre stands seedCy reaches up (health: a stem a few
      leaves tall, not a pole) */
  seedling: [9, 10] as [number, number], seedLook: 0.9, seedCy: 0.7,
  /** round 19, the recess (rhoOf): A and k shape it, kappa leaves to a cell
      turn it off, floor bounds it */
  recess: { A: 1.6, k: 0.4, kappa: 1.3, floor: 0.3 },
};
export interface GrowthSize { age: number; seed: number; L0: number; R0: number; cy: number; rv: number; leafMax: number; leafLook: number }
export function growthOf(notes: number, tags: number): GrowthSize {
  if (!Number.isInteger(notes) || notes < 0 || !Number.isInteger(tags) || tags < 0 || notes + tags === 0) {
    throw new Error(`semtree-demo: growthOf needs whole counts of notes and tags, not both zero (got ${notes}, ${tags})`);
  }
  const W: number = notes + SHELL.tagW * tags;
  const age: number = clamp01(Math.log(W / GROWTH.w0) / Math.log(GROWTH.w1 / GROWTH.w0));
  // eased at both ends, so the young and the old change gently
  const e: number = age * age * (3 - 2 * age);
  const L0: number = GROWTH.base * Math.pow(W, GROWTH.exp);
  const mix = (r: [number, number]): number => r[0] + (r[1] - r[0]) * e;
  // (round 18: a garden of a few notes is a SEEDLING, a slender stem with its
  // leaves at the tip: its leaves look as big as its crown, its crown sits
  // on its stem; it fades into the sapling by GROWTH.seedling's upper count)
  const sd: number = smoothstep(GROWTH.seedling[1], GROWTH.seedling[0], notes);
  const cy: number = mix(GROWTH.cy) + (GROWTH.seedCy - mix(GROWTH.cy)) * sd;
  const look: number = GROWTH.leafLook + (GROWTH.seedLook - GROWTH.leafLook) * sd;
  // (a seedling's stem is slender: half a sapling's girth)
  return { age, seed: sd, L0, R0: L0 * mix(GROWTH.girth) * (1 - 0.5 * sd), cy, rv: mix(GROWTH.rv), leafMax: GROWTH.leaf * L0, leafLook: look * L0 };
}
/** a smooth minimum of a cell and its bound (the fourth power norm): the
    cell itself well under the bound, the bound well over it */
const softMin = (x: number, cap: number): number => x / Math.pow(1 + Math.pow(x / cap, 4), 0.25);

/** the vault's one skeleton, grown from its ADDRESS (round 9): the crown
    chart places every tag's region on the shell and every note's leaf in
    its block (see crownChart); then each tag's limb grows from its parent
    toward its region, and each twig from its tag's limb to its strip of
    leaves. The frame reads only the tag count; a note's place moves only
    as the notes' shares shift, a little */
export function layoutCanonical(tree: GardenNode): CanonLayout {
  semtreeAge(tree);   // validates: refs, children arrays, cycles (fails loudly)
  const tally: Map<GardenNode, Tally> = tallyOf(tree);
  const all: Tally = tally.get(tree) as Tally;
  // round 18: the size model (growthOf), from the notes and the tags
  const gr: GrowthSize = growthOf(all.notes, all.tags);
  const L0: number = gr.L0;
  const R0: number = gr.R0;
  const sh: Shell = { rh: SHELL.rh * L0, rv: gr.rv * L0, cy: gr.cy * L0 };
  // the leaf cell: the shell's area over the chart's weight
  const area: number = (() => {
    let a: number = 0;
    const n: number = 24;
    for (let k = 0; k < n; k++) { const u: number = SHELL.uBot + ((SHELL.uTop - SHELL.uBot) * (k + 0.5)) / n; a += perU(sh, u) * perTh(sh, u) * 2 * Math.PI * ((SHELL.uTop - SHELL.uBot) / n); }
    return a;
  })();
  const s: number = Math.sqrt(area / Math.max(1, chartWeight(all) + (tree.children.length === 0 ? 1 : 0)));
  // round 18: a leaf is at most its bound (a small garden's cells are huge)
  const leafSize: number = softMin(s, gr.leafMax);
  const ch: { rects: ChartRect[]; region: Map<GardenNode, ChartRect>; block: Map<GardenNode, ChartRect> } = chartOf(tree, tally, sh);
  // (round 18: how much larger a leaf may LOOK than the unit, where the cap binds)
  const leafBoost: number = softMin(s, gr.leafLook) / leafSize;
  const out: CanonLayout = { limbs: [], twigs: [], leaves: [], notes: all.notes, tags: all.tags, leafSize, leafBoost, frame: { cy: sh.cy, ry: sh.rv, r: sh.rh, base: -1 }, chart: ch.rects };
  const c: Ctx = { seed: gr.seed, out, tally, L0, R0, N: all.notes, leafSize, sh, region: ch.region, block: ch.block, s, parent: [-1], pending: [] };
  const T: number = sh.cy + SHELL.trunkTop * sh.rv;
  const path: V3[] = [];
  for (let i = 0; i <= 7; i++) { path.push([0, -4 + (T + 4) * (i / 7), 0]); }
  const R: number = R0 * CANON.girth;
  out.limbs.push({ ref: tree.ref, depth: 0, path, r0: R, r1: R * 0.42, flare: 1 });
  growKids(tree, path, 0, 0, R, R * 0.42, tree.ref, c);
  // CLEAN WOOD (round 9): limbs that graze ease apart, seats held; then
  // each twig takes its seat on its limb as the limb now lies
  relaxLimbs(out.limbs, c.parent, leafSize);
  out.limbs.forEach((l: DemoLimb, i: number) => { l.parent = c.parent[i]; });
  for (const p of c.pending) {
    const lp: V3[] = out.limbs[p.limb].path;
    const t: number = nearestT(lp, p.head, lp.length > 8 ? 0.6 : 0.4, 1);
    const seat: THREE.Vector3 = along(lp, t).p;
    const v: THREE.Vector3 = p.head.clone().sub(seat);
    const tw: CanonTwig = out.twigs[p.twig];
    tw.a = tup(seat); tw.len = Math.max(leafSize * 0.3, v.length()); tw.dir = tup(v.lengthSq() > 1e-12 ? v.normalize() : UP.clone());
    tw.limb = p.limb; tw.t = t;
  }
  if (out.leaves.length !== all.notes) { throw new Error(`semtree-demo: placed ${out.leaves.length} leaves for ${all.notes} notes`); }
  const seatY: number = along(path, SHELL.seat0[0]).p.y;
  out.frame = { cy: sh.cy, ry: sh.rv, r: sh.rh, base: (seatY - sh.cy) / sh.rv };
  return out;
}

/* --- the map: ordered sectors, region hues, a sunburst, leaf labels -------------- */

/** the bearing of the FRONT of the tree (theta, from +x toward +z): where the
    demo's home camera stands, so the first category faces the viewer */
export const FRONT_THETA: number = Math.PI / 2 - 0.65;

/** one top level category's wedge of the crown, seen from above. a0 < a1;
    the wedges tile the circle with no overlap, starting at the front */
export interface Sector { ref: string; index: number; a0: number; a1: number; mid: number }

const wrapPi = (x: number): number => { let y: number = x % (Math.PI * 2); if (y > Math.PI) { y -= Math.PI * 2; } if (y < -Math.PI) { y += Math.PI * 2; } return y; };

/** the top level categories' wedges, in the root's list order, clockwise
    from the front (seen from above): exactly the crown chart's category
    regions (round 9: each a share of the NOTES, plus a little per tag, so
    the leaves lie evenly; a new note moves a region only a little) */
export function topSectors(tree: GardenNode): Sector[] {
  semtreeAge(tree);
  const cats: Set<string> = new Set(tree.children.filter((k: GardenNode) => k.children.length > 0).map((k: GardenNode) => k.ref));
  return canonicalFor(tree).chart.filter((r: ChartRect) => !r.own && r.depth === 1 && cats.has(r.ref))
    .map((r: ChartRect, i: number): Sector => ({ ref: r.ref, index: i, a0: r.t0, a1: r.t1, mid: (r.t0 + r.t1) / 2 }));
}

/** a point's bearing (theta, from +x toward +z) about a species' own axis
    at the point's height: a leaning or windswept crown keeps its regions */
export function bearingOf(axis: V3[], p: V3): number {
  if (axis.length === 0) { throw new Error('semtree-demo: bearingOf needs an axis'); }
  let best: V3 = axis[0], bd: number = Infinity;
  for (const q of axis) { const d: number = Math.abs(q[1] - p[1]); if (d < bd) { bd = d; best = q; } }
  return Math.atan2(p[2] - best[2], p[0] - best[0]);
}

/** which sector a bearing falls in (or -1 past every wedge's gap trim) */
export function sectorAt(sectors: Sector[], theta: number, gap = 0): number {
  for (const s of sectors) {
    const half: number = ((s.a1 - s.a0) / 2) * (1 - gap);
    if (Math.abs(wrapPi(theta - s.mid)) <= half) { return s.index; }
  }
  return -1;
}

/** SEMANTIC ZOOM's bands: under a focus (null: the whole tree), each child
    tag is one band, in list order, and every tag below it rides its band.
    Drilling into a band makes ITS children the bands in turn */
export function regionBands(idx: Map<string, TagInfo>, focus: string | null, bigShare = 0.25): { order: string[]; band: Map<string, number>; sub: Map<string, number> } {
  let top: TagInfo | undefined;
  if (focus === null) {
    top = [...idx.values()].find((t: TagInfo) => t.parent === null);
    if (top === undefined) { throw new Error('semtree-demo: regionBands found no root tag'); }
  } else {
    top = idx.get(focus);
    if (top === undefined) { throw new Error(`semtree-demo: regionBands has no tag '${focus}'`); }
  }
  const band: Map<string, number> = new Map();
  const visit = (t: string, b: number): void => {
    band.set(t, b);
    for (const k of idx.get(t)?.kids ?? []) { visit(k, b); }
  };
  top.kids.forEach((k: string, i: number) => visit(k, i));
  // SUB BANDS: a band holding more than `bigShare` of the notes under the
  // focus would swallow a whole side, so its own children step in tone
  const sub: Map<string, number> = new Map();
  const sum: number = top.kids.reduce((x: number, k: string) => x + (idx.get(k)?.total ?? 0), 0);
  for (const k of top.kids) {
    const info: TagInfo | undefined = idx.get(k);
    if (info === undefined || sum <= 0 || info.total / sum <= bigShare) { continue; }
    info.kids.forEach((c: string, j: number) => {
      const mark = (t: string): void => { sub.set(t, j); for (const g of idx.get(t)?.kids ?? []) { mark(g); } };
      mark(c);
    });
  }
  return { order: [...top.kids], band, sub };
}

/** a band's hue: evenly round the wheel in list order, starting at a warm
    red, so the regions read as one learnable rainbow round the crown */
export function regionHue(i: number, n: number): number {
  if (!Number.isInteger(i) || !Number.isInteger(n) || i < 0 || i >= n) { throw new Error(`semtree-demo: no region ${i} of ${n}`); }
  return (0.02 + i / n) % 1;
}

/** a band's TONE over a palette: a gentle hue drift in list order (so one
    side of the crown reads warmer, the other cooler) and a lightness that
    alternates, so neighbours always read apart even where hues are close.
    Analogous, never a rainbow over the leaves (a green drawn toward magenta
    is mud) */
export function bandTone(i: number, n: number): { dh: number; dl: number } {
  if (!Number.isInteger(i) || !Number.isInteger(n) || i < 0 || i >= n) { throw new Error(`semtree-demo: no region ${i} of ${n}`); }
  if (n === 1) { return { dh: 0, dl: 0 }; }
  // a narrow drift (round 4): a pink drawn far round the wheel reads brown
  const dh: number = -0.06 + (0.12 * i) / (n - 1);
  // odd counts close the circle on two evens: the last band sits between
  const dl: number = n % 2 === 1 && i === n - 1 ? 0 : i % 2 === 0 ? 0.07 : -0.07;
  return { dh, dl };
}

/** a color worn in a band: its hue drifted and lightness stepped (bandTone) */
export function bandColor(hex: number, i: number, n: number, k = 1): number {
  const t: { dh: number; dl: number } = bandTone(i, n);
  const c: THREE.Color = new THREE.Color(hex);
  const hsl: { h: number; s: number; l: number } = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL((hsl.h + t.dh * k + 1) % 1, Math.min(1, hsl.s + 0.08 * k), Math.min(0.9, Math.max(0.1, hsl.l + t.dl * k)));
  return c.getHex();
}

/** one ring segment of the 2D map */
export interface Wedge { ref: string; depth: number; a0: number; a1: number }

/** the SUNBURST: the tag tree as rings round the trunk seen from above.
    Ring one is exactly the 3D regions (topSectors), so the map and the
    crown agree on bearings; deeper rings split their parent's wedge by the
    root of each child's tag count (stable as notes arrive), in list order */
export function sunburst(idx: Map<string, TagInfo>, sectors: Sector[]): Wedge[] {
  const root: TagInfo | undefined = [...idx.values()].find((t: TagInfo) => t.parent === null);
  if (root === undefined) { throw new Error('semtree-demo: sunburst found no root tag'); }
  if (sectors.length !== root.kids.length || sectors.some((s: Sector, i: number) => s.ref !== root.kids[i])) {
    throw new Error(`semtree-demo: sunburst needs the root's ${root.kids.length} sectors in list order (got ${sectors.length})`);
  }
  const tagsUnder: Map<string, number> = new Map();
  const count = (t: string): number => {
    const k: number | undefined = tagsUnder.get(t);
    if (k !== undefined) { return k; }
    const n: number = 1 + (idx.get(t)?.kids ?? []).reduce((s: number, c: string) => s + count(c), 0);
    tagsUnder.set(t, n);
    return n;
  };
  const out: Wedge[] = [];
  const split = (t: string, a0: number, a1: number, depth: number): void => {
    const kids: string[] = idx.get(t)?.kids ?? [];
    const w: number[] = kids.map((k: string) => Math.sqrt(count(k)));
    const sum: number = w.reduce((x: number, y: number) => x + y, 0);
    let a: number = a0;
    kids.forEach((k: string, i: number) => {
      const b: number = i === kids.length - 1 ? a1 : a + ((a1 - a0) * w[i]) / sum;
      out.push({ ref: k, depth, a0: a, a1: b });
      split(k, a, b, depth + 1);
      a = b;
    });
  };
  for (const s of sectors) {
    out.push({ ref: s.ref, depth: 1, a0: s.a0, a1: s.a1 });
    split(s.ref, s.a0, s.a1, 2);
  }
  return out;
}

/** a label to place: its anchor on screen, its card's size, and its rank
    (lower places first: the nearest or first listed note) */
export interface LabelItem { key: string; x: number; y: number; w: number; h: number; rank: number }
export interface PlacedLabel extends LabelItem { left: number; top: number }

/** LEAF LABELS without clutter: greedy, rank first, each card tried right,
    left, above, then below its anchor; a card that cannot sit clear of
    every placed one (and inside the frame) is left out */
export function placeLabels(items: LabelItem[], frame: { w: number; h: number }): PlacedLabel[] {
  if (!(frame.w > 0) || !(frame.h > 0)) { throw new Error(`semtree-demo: placeLabels needs a frame with size (got ${frame.w} x ${frame.h})`); }
  for (const it of items) {
    if (![it.x, it.y, it.w, it.h, it.rank].every(Number.isFinite)) { throw new Error(`semtree-demo: label '${it.key}' has a non finite anchor, size, or rank`); }
  }
  const order: LabelItem[] = [...items].sort((a: LabelItem, b: LabelItem) => a.rank - b.rank || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const placed: PlacedLabel[] = [];
  const gap: number = 6;
  for (const it of order) {
    if (it.x < 0 || it.y < 0 || it.x > frame.w || it.y > frame.h) { continue; }
    const tries: Array<[number, number]> = [
      [it.x + gap, it.y - it.h / 2], [it.x - gap - it.w, it.y - it.h / 2],
      [it.x - it.w / 2, it.y - gap - it.h], [it.x - it.w / 2, it.y + gap],
    ];
    for (const [left, top] of tries) {
      if (left < 0 || top < 0 || left + it.w > frame.w || top + it.h > frame.h) { continue; }
      const clear: boolean = placed.every((p: PlacedLabel) =>
        left + it.w <= p.left || p.left + p.w <= left || top + it.h <= p.top || p.top + p.h <= top);
      if (clear) { placed.push({ ...it, left, top }); break; }
    }
  }
  return placed;
}

/** pipe model girth: a limb is as thick as the notes it carries (girth
    never moves a leaf, so it may read notes) */
function pipe(c: Ctx, notes: number): number {
  return Math.max(c.leafSize * 0.09, c.R0 * CANON.girth * Math.pow(notes / Math.max(1, c.N), 0.5));
}

/** how far toward its region a limb at `depth` reaches: a share of the way
    from the crown's centre out to the shell (a tag of notes alone reaches
    further, so its twigs stay short) */
function reachOf(depth: number, leafTag: boolean): number {
  const k: number = 0.88 - 0.5 * Math.pow(0.6, depth);
  return leafTag ? Math.max(k, 0.8) : k;
}

/** the centre of a chart rect on the shell */
function rectCentre(sh: Shell, r: ChartRect): THREE.Vector3 {
  return shellPoint(sh, (r.t0 + r.t1) / 2, (r.u0 + r.u1) / 2);
}
/** ROUND 19, THE RECESS: a file's leaves, its twigs' heads and its limb's
    aim sit on the crown's shell scaled in by rho, which grows with what the
    file carries (A (n+1)^k leaves, GROWTH.recess): a file of one or two
    notes stays near the trunk on a short limb, as a young tree's are, never
    reaching out as far as a file of fifty (it read as a big tree dying). It
    is 1 (no recess) wherever the cells are already tight (kappa leaves to a
    cell), so a large garden is untouched, and a seedling (GrowthSize.seed)
    keeps its own form. Bearings never change: only the distance in */
function rhoOf(c: Ctx, node: GardenNode): number {
  const n: number = (c.tally.get(node) as Tally | undefined)?.notes ?? 1;
  const rc = GROWTH.recess;
  const rho: number = Math.min(1, Math.max(rc.floor, rc.A * Math.pow(n + 1, rc.k) * c.leafSize / c.sh.rh, rc.kappa * c.leafSize / c.s));
  return rho + (1 - rho) * c.seed;
}
/** a shell offset (`out`, a share of the radii) on the shell scaled by rho */
const rin = (rho: number, out: number): number => (1 + out) * rho - 1;

/** the parameter along a path nearest a point, searched in [lo, hi] */
function nearestT(path: V3[], p: THREE.Vector3, lo: number, hi: number): number {
  let best: number = lo, bd: number = Infinity;
  for (let k = 0; k <= 32; k++) {
    const t: number = lo + ((hi - lo) * k) / 32;
    const d: number = along(path, t).p.distanceToSquared(p);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}

/** a limb from its seat S (leaving along the parent's direction D) to its
    end E: a smooth quadratic arc, a breath of wiggle, so the junction reads
    as one grown piece and the limb never doubles back through its parent */
function arcPath(S: THREE.Vector3, D: THREE.Vector3, E: THREE.Vector3, h: number, steps: number): V3[] {
  const V: THREE.Vector3 = E.clone().sub(S);
  const L: number = V.length();
  const ctrl: THREE.Vector3 = S.clone().addScaledVector(D, L * CANON.bend).addScaledVector(V, 0.45);
  const [u, v] = basisAround(V.lengthSq() > 1e-9 ? V.clone().normalize() : UP.clone());
  const pts: V3[] = [];
  for (let k = 0; k <= steps; k++) {
    const t: number = k / steps;
    const p: THREE.Vector3 = S.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(ctrl, 2 * t * (1 - t)).addScaledVector(E, t * t);
    const w: number = Math.sin(Math.PI * t) * L * CANON.kink;
    p.addScaledVector(u, (hash01(h, 10 + k) - 0.5) * w).addScaledVector(v, (hash01(h, 20 + k) - 0.5) * w);
    if (p.y < 12) { p.y = 12; }
    pts.push(tup(p));
  }
  return pts;
}

/** round 18: a lone child is a LEADER when it carries this share of its
    parent's notes; it rises this share of the crown's half height (less
    the deeper it is) */
const LEADER_SHARE: number = 0.75;
const LEADER_RISE: number = 0.35;
/** round 22: how far a leader's way turns toward up from its parent's */
const LEADER_LIFT: number = 0.6;
function growKids(node: GardenNode, path: V3[], self: number, depth: number, rad: number, radEnd: number, cat: string, c: Ctx): void {
  const tagKids: GardenNode[] = node.children.filter((k: GardenNode) => k.children.length > 0);
  const centre: THREE.Vector3 = new THREE.Vector3(0, c.sh.cy, 0);
  const L: number = Math.max(1e-6, pathLength(path));
  const [lo, hi] = depth === 0 ? SHELL.seat0 : SHELL.seat;
  // (round 18: a LEADER: a lone child index file carrying most of its
  // parent's notes (a vault wrapped in one top note, a chain of files) runs
  // on up its parent's axis from its top, and branches from there; a side
  // limb, the whole crown grew off to one side of a bare trunk)
  const mine: number = (c.tally.get(node) as Tally).notes;
  const leader: boolean = tagKids.length === 1 && (c.tally.get(tagKids[0]) as Tally).notes >= LEADER_SHARE * mine;
  // each child's end: out toward its region's centre on the shell
  // (round 22: a leader carries its parent's way on, turned toward up by
  // LEADER_LIFT, not straight up off a parent that leans: the chain of one
  // child per file turned sideways then up, a zigzag)
  const lead: THREE.Vector3 = along(path, 1).d.addScaledVector(UP, LEADER_LIFT).normalize();
  const ends: THREE.Vector3[] = leader ? [vec(path[path.length - 1]).addScaledVector(lead, c.sh.rv * LEADER_RISE / (1 + depth * 0.5))] : tagKids.map((kid: GardenNode): THREE.Vector3 => {
    const r: ChartRect = c.region.get(kid) as ChartRect;
    const leafTag: boolean = kid.children.every((k: GardenNode) => k.children.length === 0);
    // round 18: a tag of notes alone heads for where its twigs' heads lie
    // (its block's slots fill from one end, so in a small garden the
    // region's middle may be bare sky, and the twigs ran long to their leaves)
    const b: ChartRect | undefined = c.block.get(kid);
    if (leafTag && b !== undefined) {
      const heads: THREE.Vector3 = new THREE.Vector3();
      const seats: BlockSeat[] = fillBlock(c.sh, b, kid.children.length, c.s, c.leafSize, c.seed);
      for (const at of seats) { heads.add(shellPoint(c.sh, at.head[0], at.head[1], rin(rhoOf(c, kid), -SHELL.under))); }
      return centre.clone().lerp(heads.divideScalar(Math.max(1, seats.length)), reachOf(depth + 1, leafTag));
    }
    return centre.clone().lerp(shellPoint(c.sh, (r.t0 + r.t1) / 2, (r.u0 + r.u1) / 2, rin(rhoOf(c, kid), 0)), reachOf(depth + 1, leafTag));
  });
  // SEATS: each child where its parent passes nearest its end, then eased
  // apart along the parent (never two at one spot) in that order, so
  // siblings leave in the order they head off and never cross at the seat
  const want: number[] = leader ? [1] : ends.map((e: THREE.Vector3) => nearestT(path, e, lo, hi));
  const order: number[] = tagKids.map((_: GardenNode, i: number) => i).sort((a: number, b: number) => want[a] - want[b] || a - b);
  const r0s: number[] = tagKids.map((kid: GardenNode) => Math.max(c.leafSize * 0.06, Math.min(rad * 0.8, pipe(c, (c.tally.get(kid) as Tally).notes))));
  const seats: number[] = new Array(tagKids.length).fill(0);
  if (order.length > 0) {
    const gapT = (a: number, b: number): number => Math.min((hi - lo) / order.length, ((r0s[a] + r0s[b]) * 2.6) / L);
    let prev: number = -Infinity, prevK: number = -1;
    for (const k of order) { const t: number = prevK < 0 ? want[k] : Math.max(want[k], prev + gapT(prevK, k)); seats[k] = t; prev = t; prevK = k; }
    let next: number = Infinity, nextK: number = -1;
    for (let q = order.length - 1; q >= 0; q--) { const k: number = order[q]; seats[k] = nextK < 0 ? Math.min(seats[k], hi) : Math.min(seats[k], next - gapT(k, nextK)); next = seats[k]; nextK = k; }
    for (const k of order) { seats[k] = Math.max(lo * 0.6, seats[k]); }
  }
  if (leader) { seats[0] = 1; }
  tagKids.forEach((kid: GardenNode, i: number) => {
    const t: number = seats[i];
    const at: { p: THREE.Vector3; d: THREE.Vector3 } = along(path, t);
    const here: number = rad + (radEnd - rad) * Math.pow(t, 0.8);
    const r0: number = Math.min(here * 0.8, r0s[i]);
    const r1: number = Math.max(c.leafSize * 0.05, r0 * 0.45);
    // a first limb leaves the trunk half up, half out toward its region
    const leave: THREE.Vector3 = depth === 0 && !leader ? at.d.clone().add(new THREE.Vector3(ends[i].x, 0, ends[i].z).normalize()).normalize() : at.d;
    const kidPath: V3[] = arcPath(at.p, leave, ends[i], hashString(kid.ref), 6);
    c.out.limbs.push({ ref: kid.ref, depth: depth + 1, path: kidPath, r0: leader ? Math.max(r0, radEnd) : r0, r1, flare: 0, ...(leader ? { axis: true } : {}) });
    c.parent.push(self);
    growKids(kid, kidPath, c.out.limbs.length - 1, depth + 1, r0, r1, depth === 0 ? kid.ref : cat, c);
  });
  const notes: GardenNode[] = node.children.length === 0 ? [node] : node.children.filter((k: GardenNode) => k.children.length === 0);
  if (notes.length > 0) { placeNotes(node, notes, self, cat, c); }
}

/** CLEAN WOOD (round 9): limbs that graze or cross ease apart, a few
    smooth rounds of push on their inner points. A limb's seat stays on its
    parent (it rides along if the parent moves), the trunk never moves, a
    parent and child are left to meet at their seat. The clearance holds
    for the thickest species (girth and scale up to RELAX_GIRTH) */
const RELAX_GIRTH: number = 1.8;
export function relaxLimbs(limbs: DemoLimb[], parent: number[], ls: number, iters = 60, hold: number = 1): void {
  if (parent.length !== limbs.length) { throw new Error(`semtree-demo: relaxLimbs needs a parent per limb (${parent.length} vs ${limbs.length})`); }
  const radiusAt = (b: DemoLimb, s: number): number => limbR(b, s);
  // each child's seat along its parent, kept as the parent moves
  const seatT: number[] = limbs.map((b: DemoLimb, i: number): number => (parent[i] < 0 ? 0 : nearestT(limbs[parent[i]].path, vec(b.path[0]), 0, 1)));
  const pad: number = ls * 0.12;
  const capStep: number = ls * 0.3;
  for (let it = 0; it < iters; it++) {
    const moves: number[][] = limbs.map((b: DemoLimb): number[] => new Array(b.path.length * 3).fill(0));
    const arc: number[][] = limbs.map((b: DemoLimb): number[] => {
      const a: number[] = [0];
      for (let k = 1; k < b.path.length; k++) { a.push(a[k - 1] + Math.hypot(b.path[k][0] - b.path[k - 1][0], b.path[k][1] - b.path[k - 1][1], b.path[k][2] - b.path[k - 1][2])); }
      const L: number = Math.max(1e-9, a[a.length - 1]);
      return a.map((x: number) => x / L);
    });
    const ball: Array<{ c: THREE.Vector3; r: number }> = limbs.map((b: DemoLimb) => {
      const bx: THREE.Box3 = new THREE.Box3();
      for (const p of b.path) { bx.expandByPoint(vec(p)); }
      const s: THREE.Sphere = bx.getBoundingSphere(new THREE.Sphere());
      return { c: s.center, r: s.radius + Math.max(b.r0, b.r1) * RELAX_GIRTH };
    });
    let worst: number = 0;
    // round 17: the pairs that can touch, from a grid of the limbs' balls
    // (every pair whose balls meet shares a cell), not every pair
    const rs: number[] = ball.map((x: { r: number }) => x.r).sort((x: number, y: number) => x - y);
    const cs: number = Math.max(1e-6, 2 * rs[Math.floor(rs.length * 0.75)] + pad);
    const grid: Map<string, number[]> = new Map();
    ball.forEach((bb: { c: THREE.Vector3; r: number }, i: number) => {
      const lo: number[] = [bb.c.x - bb.r, bb.c.y - bb.r, bb.c.z - bb.r].map((v: number) => Math.floor(v / cs));
      const hi: number[] = [bb.c.x + bb.r, bb.c.y + bb.r, bb.c.z + bb.r].map((v: number) => Math.floor(v / cs));
      for (let x = lo[0]; x <= hi[0]; x++) { for (let y = lo[1]; y <= hi[1]; y++) { for (let z = lo[2]; z <= hi[2]; z++) {
        const k: string = `${x},${y},${z}`; const a: number[] | undefined = grid.get(k); if (a === undefined) { grid.set(k, [i]); } else { a.push(i); }
      } } }
    });
    const near: number[][] = limbs.map((): number[] => []);
    const seen: Set<number> = new Set();
    for (const a of grid.values()) {
      for (let x = 0; x < a.length; x++) { for (let y = x + 1; y < a.length; y++) {
        const i: number = Math.min(a[x], a[y]), j: number = Math.max(a[x], a[y]);
        const key: number = i * limbs.length + j;
        if (seen.has(key)) { continue; }
        seen.add(key); near[i].push(j);
      } }
    }
    for (let i = 0; i < limbs.length; i++) {
      for (const j of near[i].sort((x: number, y: number) => x - y)) {
        // round 13: a child and its parent meet at the seat by design, but
        // past its seat zone a child that runs inside its parent is pushed
        // off it (the child moves, the parent holds)
        const kin: number = parent[j] === i ? j : parent[i] === j ? i : -1;
        if (ball[i].c.distanceTo(ball[j].c) > ball[i].r + ball[j].r + pad) { continue; }
        const A: DemoLimb = limbs[i], B: DemoLimb = limbs[j];
        // (round 17: a child keeps its own departure near its seat: a wider zone)
        const kinZone: number = kin < 0 ? 0 : ((limbs[kin === i ? j : i].r0 + limbs[kin].r0) * 3.5) / Math.max(1e-6, pathLength(limbs[kin].path));
        // (round 17: a segment pair whose middles lie further apart than
        // their half lengths and the widest clearance cannot touch: skipped)
        const reach: number = (Math.max(A.r0, A.r1) + Math.max(B.r0, B.r1)) * RELAX_GIRTH + pad;
        for (let p = 1; p < A.path.length; p++) {
          const a0: V3 = A.path[p - 1], a1: V3 = A.path[p];
          const am: number[] = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2, (a0[2] + a1[2]) / 2];
          const ah: number = Math.hypot(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]) / 2;
          for (let q = 1; q < B.path.length; q++) {
            const b0: V3 = B.path[q - 1], b1: V3 = B.path[q];
            const bh: number = Math.hypot(b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]) / 2;
            if (Math.hypot(am[0] - (b0[0] + b1[0]) / 2, am[1] - (b0[1] + b1[1]) / 2, am[2] - (b0[2] + b1[2]) / 2) > ah + bh + reach) { continue; }
            const h: { d: number; s: number; t: number } = segmentGap(a0, a1, b0, b1);
            const si: number = arc[i][p - 1] + (arc[i][p] - arc[i][p - 1]) * h.s, sj: number = arc[j][q - 1] + (arc[j][q] - arc[j][q - 1]) * h.t;
            if (kin >= 0 && (kin === i ? si : sj) <= kinZone) { continue; }
            // (round 14b: leader mates run as one until they divide)
            if (A.lead !== undefined && B.lead !== undefined && A.lead.g === B.lead.g && A.lead.s > 0 && (si <= A.lead.s * 1.2 + 0.04 || sj <= B.lead.s * 1.2 + 0.04)) { continue; }
            const need: number = kin >= 0 ? radiusAt(A, si) + radiusAt(B, sj) + pad : (radiusAt(A, si) + radiusAt(B, sj)) * RELAX_GIRTH + pad;
            if (h.d >= need) { continue; }
            worst = Math.max(worst, need - h.d);
            const P: THREE.Vector3 = vec(A.path[p - 1]).lerp(vec(A.path[p]), h.s), Q: THREE.Vector3 = vec(B.path[q - 1]).lerp(vec(B.path[q]), h.t);
            const dir: THREE.Vector3 = P.sub(Q);
            if (dir.lengthSq() < 1e-12) { dir.copy(basisAround(vec(A.path[p]).sub(vec(A.path[p - 1])).normalize())[0]); }
            dir.normalize();
            // the trunk holds: the other limb takes the whole push
            const wi: number = kin === i ? 1 : kin === j ? 0 : A.depth === 0 ? 0 : B.depth === 0 ? 1 : 0.5, wj: number = 1 - wi;
            const push: number = (need - h.d) * 0.6;
            const add = (mv: number[], k: number, w: number, sgn: number): void => { if (k === 0) { return; } for (let a = 0; a < 3; a++) { mv[k * 3 + a] += dir.getComponent(a) * push * w * sgn; } };
            add(moves[i], p - 1, wi * (1 - h.s), 1); add(moves[i], p, wi * h.s, 1);
            add(moves[j], q - 1, wj * (1 - h.t), -1); add(moves[j], q, wj * h.t, -1);
          }
        }
      }
    }
    if (worst === 0) { break; }
    limbs.forEach((b: DemoLimb, i: number) => {
      if (b.depth === 0) { return; }
      // (round 18: the last pass holds each limb's first `hold` points, so
      // its departure off its parent stays the shape's own)
      for (let k = hold; k < b.path.length; k++) {
        const m: number[] = moves[i].slice(k * 3, k * 3 + 3);
        const l: number = Math.hypot(m[0], m[1], m[2]);
        const f: number = l > capStep ? capStep / l : 1;
        b.path[k] = [b.path[k][0] + m[0] * f, Math.max(12, b.path[k][1] + m[1] * f), b.path[k][2] + m[2] * f];
      }
      // a light smoothing keeps the limb a limb, not a zigzag
      for (let k = hold; k < b.path.length - 1; k++) {
        const a: V3 = b.path[k - 1], c: V3 = b.path[k + 1], p: V3 = b.path[k];
        b.path[k] = [p[0] + 0.15 * ((a[0] + c[0]) / 2 - p[0]), p[1] + 0.15 * ((a[1] + c[1]) / 2 - p[1]), p[2] + 0.15 * ((a[2] + c[2]) / 2 - p[2])];
      }
    });
    // seats ride their parents (parents come first in the list)
    limbs.forEach((b: DemoLimb, i: number) => { if (parent[i] >= 0) { b.path[0] = tup(along(limbs[parent[i]].path, seatT[i]).p); } });
  }
}

/** twigs per spur, and how far (in leaf cells) a group of twigs may sit
    from its limb's end before it gets a spur of its own */
const SPUR_TWIGS: number = 4;
const SPUR_REACH: number = 4;

/** a tag's own notes into its block (fillBlock), in list order; each twig
    from the nearest point of the tag's limb (its outer part) to its head,
    just under its strip of leaves */
function placeNotes(node: GardenNode, notes: GardenNode[], limb: number, cat: string, c: Ctx): void {
  const b: ChartRect | undefined = c.block.get(node);
  if (b === undefined) { throw new Error(`semtree-demo: tag '${node.ref}' has notes but no block in the crown chart`); }
  const seats = fillBlock(c.sh, b, notes.length, c.s, c.leafSize, c.seed);
  const base: number = c.out.twigs.length;
  // the lobes over this block: its own, and its regions down from the categories
  const lobes: ChartRect[] = c.out.chart.filter((r: ChartRect) => r === b || (!r.own && r.depth >= 1 && r.depth <= 3 && r.t0 <= b.t1 && r.t1 >= b.t0 && r.u0 <= b.u1 && r.u1 >= b.u0));
  // SPURS: a block too wide for one limb end to reach gets a short spur of
  // its tag's wood toward each few twigs (SPUR_TWIGS, in reading order, so
  // spatially together), so no twig is a long stick across the crown
  const heads: Map<number, THREE.Vector3> = new Map();
  for (const at of seats) { if (!heads.has(at.twig)) { heads.set(at.twig, shellPoint(c.sh, at.head[0], at.head[1], rin(rhoOf(c, node), -SHELL.under))); } }
  const host: Map<number, number> = new Map();
  const lp: V3[] = c.out.limbs[limb].path;
  const tip: THREE.Vector3 = vec(lp[lp.length - 1]);
  const centre: THREE.Vector3 = new THREE.Vector3(0, c.sh.cy, 0);
  const own: DemoLimb = c.out.limbs[limb];
  const groups: Array<{ ks: number[]; mid: THREE.Vector3; want: number; r0: number; t: number }> = [];
  // a big block's spurs carry more twigs each (about the root of its count), so
  // a limb never bristles with spurs
  const per: number = Math.max(SPUR_TWIGS, Math.ceil(Math.sqrt(heads.size)));
  for (let gi = 0; gi < Math.ceil(heads.size / per); gi++) {
    const ks: number[] = [...heads.keys()].filter((k: number) => Math.floor(k / per) === gi);
    const mid: THREE.Vector3 = new THREE.Vector3();
    for (const k of ks) { mid.add(heads.get(k) as THREE.Vector3); }
    mid.divideScalar(ks.length);
    // (round 18: a FLAT garden's trunk never holds all its twigs itself: the
    // root's many notes ramify into limbs by position, as a long branch
    // does, never a lollipop of twigs round the bole's top. A root with
    // categories keeps its few loose notes' twigs as before)
    const ramify: boolean = own.depth === 0 && heads.size > 2 && !node.children.some((k: GardenNode) => k.children.length > 0);
    // (round 19: the reach in the smaller of a cell and two leaves: a small
    // garden's cells are many leaves wide, and its files' own twigs ran
    // long from the limb's tip instead of off a short spur)
    if (!ramify && mid.distanceTo(tip) <= Math.min(c.s, 2 * c.leafSize) * SPUR_REACH) { for (const k of ks) { host.set(k, limb); } continue; }
    const want: number = nearestT(lp, mid, 0.45, 1);
    const rHere: number = own.r0 + (own.r1 - own.r0) * Math.pow(want, 0.8);
    groups.push({ ks, mid, want, r0: Math.max(c.leafSize * 0.05, Math.min(rHere * 0.7, pipe(c, ks.length * CANON.per))), t: want });
  }
  // spur seats eased apart along the limb, like sibling limbs' (growKids)
  const L: number = Math.max(1e-6, pathLength(lp));
  const order: number[] = groups.map((_: unknown, i: number) => i).sort((a: number, b: number) => groups[a].want - groups[b].want || a - b);
  // the tag's sub limbs already seated on this limb: spurs keep clear of them too
  const kids: Array<{ t: number; r: number }> = [];
  c.parent.forEach((p: number, i: number) => { if (p === limb && c.out.limbs[i].ref !== node.ref) { kids.push({ t: nearestT(lp, vec(c.out.limbs[i].path[0]), 0, 1), r: c.out.limbs[i].r0 }); } });
  const clear = (tt: number, r0: number): number => {
    let x: number = tt;
    for (let pass = 0; pass < 3; pass++) { for (const kd of kids) { const g: number = ((r0 + kd.r) * 2.6) / L; if (Math.abs(x - kd.t) < g) { x = kd.t + g; } } }
    return x;
  };
  let prev: number = -Infinity, prevK: number = -1;
  for (const k of order) { const gap: number = prevK < 0 ? 0 : Math.min(0.55 / order.length, ((groups[k].r0 + groups[prevK].r0) * 2.6) / L); groups[k].t = clear(Math.max(groups[k].want, prev + gap), groups[k].r0); prev = groups[k].t; prevK = k; }
  let next: number = Infinity, nextK: number = -1;
  for (let q = order.length - 1; q >= 0; q--) { const k: number = order[q]; const gap: number = nextK < 0 ? 0 : Math.min(0.55 / order.length, ((groups[k].r0 + groups[nextK].r0) * 2.6) / L); groups[k].t = Math.min(groups[k].t, nextK < 0 ? 1 : next - gap); next = groups[k].t; nextK = k; }
  groups.forEach((gr: { ks: number[]; mid: THREE.Vector3; want: number; r0: number; t: number }, gi: number) => {
    const mid: THREE.Vector3 = gr.mid;
    const ks: number[] = gr.ks;
    let at: number = limb;
    {
      const t: number = Math.max(0.4, gr.t);
      const S: { p: THREE.Vector3; d: THREE.Vector3 } = along(lp, t);
      const E: THREE.Vector3 = centre.clone().lerp(mid, 0.93);
      const r0: number = gr.r0;
      c.out.limbs.push({ ref: node.ref, depth: own.depth + 1, path: arcPath(S.p, S.d, E, hashU32(hashString(node.ref), gi), 4), r0, r1: Math.max(c.leafSize * 0.04, r0 * 0.5), flare: 0 });
      c.parent.push(limb);
      at = c.out.limbs.length - 1;
    }
    for (const k of ks) { host.set(k, at); }
  });
  let made: number = -1;
  notes.forEach((note: GardenNode, q: number) => {
    const at: BlockSeat = seats[q];
    if (at.twig !== made) {
      made = at.twig;
      // seated once the wood settles (layoutCanonical)
      c.pending.push({ twig: c.out.twigs.length, limb: host.get(at.twig) as number, head: heads.get(at.twig) as THREE.Vector3 });
      c.out.twigs.push({ ref: node.ref, a: tup(heads.get(at.twig) as THREE.Vector3), dir: [0, 1, 0], len: 0, box: at.box, limb: -1, t: 0 });
    }
    // a clump: the block bulges gently out of the shell, highest in its middle
    let bump: number = 0;
    for (const r of lobes) {
      const fx: number = (at.th - r.t0) / Math.max(1e-9, r.t1 - r.t0), fy: number = (at.u - r.u0) / Math.max(1e-9, r.u1 - r.u0);
      const amp: number = r.own ? SHELL.bump[0] : SHELL.bump[Math.min(3, r.depth)] ?? 0;
      bump += amp * Math.sin(Math.PI * clamp01(fx)) * Math.sin(Math.PI * clamp01(fy)) * (0.75 + 0.25 * hash01(hashString(r.ref), r.own ? 0xb0 : 0xb1));
    }
    const rho: number = rhoOf(c, node) * (at.rho ?? 1);
    const p: THREE.Vector3 = shellPoint(c.sh, at.th, at.u, rin(rho, bump));
    const tr: NoteTraits = noteTraits(note.ref);
    c.out.leaves.push({
      ref: note.ref, tag: node.ref, cat, twig: base + at.twig, j: at.j,
      size: c.leafSize * leafScaleFor(tr.words), age: tr.age, words: tr.words,
      p: tup(p), n: tup(shellNormal(c.sh, at.th, at.u)), al: tup(shellAlong(c.sh, at.th, at.u, at.al)), side: at.side, th: at.th, u: at.u, bump, rho,
    });
  });
}

/* --- species: a style layer over the canonical skeleton --------------------------------- */

/** THE ONE FORM's shape (round 14): a smooth crown map over the canonical
    skeleton, the broad spreading crown the oak and the banyan had (the best
    looks and picks of rounds 10 to 13). Every number is bounded so the map
    stays monotone per axis. There is exactly one: themes never change it */
interface FormSpec {
  width: number;      // crown reach, x canonical
  tall: number;       // crown half height, x canonical
  trunk: number;      // the trunk zone's stretch (below the first limbs)
  cone: number;       // + narrower toward the top, - a vase
  droop: number;      // the outer crown sinks, in crown heights
  sphere: number;     // pull toward a round shell, 0..0.7
  lean: number;       // the trunk's lean, in crown reaches
  sway: number;       // the trunk's S curve, in crown reaches
  gnarl: number;      // a smooth twisting warp, in crown reaches
  gnarlF: number;     // its frequency, per crown reach
  girth: number;
  flare: number;
  leaf: number;       // leaf size, x canonical (a theme scales it)
  /** how far its crown is drawn back to the canonical crown's height, and
      over its root */
  hold: number; holdSide: number;
  /** how far the canonical lobes bulge (x the canonical bump), and a seeded
      irregular swell (share of the radius) */
  lobe: number; rough: number;
  /** the CROTCH (round 13), where the bole divides */
  crotch: number;
  /** THE SCAFFOLD (round 14): how strongly each top level category's limb
      is its own (reach, height), 0 an even dome */
  scaffold: number;
}

export const ONE_FORM: FormSpec = {
  width: 1.2, tall: 1.0, trunk: 0.85, cone: 0, droop: -0.02, sphere: 0.4, lean: 0.02, sway: 0.035,
  gnarl: 0.03, gnarlF: 2.2, girth: 2.2, flare: 0.9, leaf: 1.3,
  hold: 0.52, holdSide: 0.5, lobe: 1.6, rough: 0.06, crotch: 0.58, scaffold: 1,
};

/** the form's own seed (its swell, its prop roots' picks): fixed, so every
    theme sees the same form */
const FORM_SEED: number = 0x0f0e1;

/** THE SCAFFOLD LIMBS (round 14): the one form's crown is no even dome.
    Each top level category's region reaches out to its own distance and
    sits at its own height, read from its share of the notes and its place
    in the index, so its scaffold limb reads as a distinct, memorable limb:
    a big category a long, low, heavy limb, the small ones shorter, their
    heights stepping up and down round the crown in index order. Between
    two categories the crown dips a little, so the limbs read apart. A
    smooth function of bearing (no seams), applied in canonical space
    before the crown map, fading to nothing toward the trunk, so the bole
    and the crotch hold */
export interface ScaffoldLimb { ref: string; index: number; t0: number; t1: number; mid: number; reach: number; lift: number }
export function scaffoldLimbs(canon: CanonLayout, k: number = ONE_FORM.scaffold): ScaffoldLimb[] {
  const cats: ChartRect[] = canon.chart.filter((r: ChartRect) => r.depth === 1 && !r.own);
  if (cats.length === 0) { return []; }
  const maxSpan: number = Math.max(...cats.map((r: ChartRect) => r.t1 - r.t0));
  return cats.map((r: ChartRect, i: number): ScaffoldLimb => {
    const s: number = (r.t1 - r.t0) / maxSpan;
    // reach: the biggest category the longest limb; a breath of order so
    // two equal ones still differ
    const reach: number = 1 + k * (-0.16 + 0.34 * Math.sqrt(s) + 0.07 * Math.cos(i * GOLDEN * 1.7));
    // height: stepping up and down round the crown in index order (the
    // golden angle never repeats a neighbour's), a big limb a little lower
    const lift: number = k * (0.24 * Math.cos(i * GOLDEN + 0.9) - 0.14 * (s - 0.5));
    return { ref: r.ref, index: i, t0: r.t0, t1: r.t1, mid: (r.t0 + r.t1) / 2, reach, lift };
  });
}
/** the scaffold's reach and lift at a bearing: each category's own across
    its wedge, blending smoothly into its neighbour's over the boundary,
    with a dip at the boundary itself */
const SCAFFOLD_DIP: number = 0.12;
function scaffoldAt(sl: ScaffoldLimb[], th: number): { reach: number; lift: number } {
  if (sl.length === 0) { return { reach: 1, lift: 0 }; }
  if (sl.length === 1) { return { reach: sl[0].reach, lift: sl[0].lift }; }
  const n: number = sl.length;
  const t0: number = sl[0].t0;
  const x: number = t0 + ((((th - t0) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
  let k: number = n - 1;
  for (let i = 0; i < n; i++) { if (x < sl[i].t1) { k = i; break; } }
  const me: ScaffoldLimb = sl[k];
  const left: ScaffoldLimb = sl[(k + n - 1) % n], right: ScaffoldLimb = sl[(k + 1) % n];
  const span: number = me.t1 - me.t0;
  // each boundary eases over a band shared by both its sides (so the two
  // wedges agree on it), at most a third of the narrower wedge
  const bandL: number = Math.max(1e-6, Math.min(0.32, 0.33 * Math.min(span, left.t1 - left.t0)));
  const bandR: number = Math.max(1e-6, Math.min(0.32, 0.33 * Math.min(span, right.t1 - right.t0)));
  const dl: number = x - me.t0, dr: number = me.t1 - x;
  let reach: number = me.reach, lift: number = me.lift, dip: number = 0;
  if (dl < bandL) {
    const w: number = 0.5 + 0.5 * smoothstep(0, bandL, dl);
    reach = left.reach + (me.reach - left.reach) * w; lift = left.lift + (me.lift - left.lift) * w;
    dip = Math.max(dip, 1 - smoothstep(0, bandL, dl));
  } else if (dr < bandR) {
    const w: number = 0.5 + 0.5 * smoothstep(0, bandR, dr);
    reach = right.reach + (me.reach - right.reach) * w; lift = right.lift + (me.lift - right.lift) * w;
    dip = Math.max(dip, 1 - smoothstep(0, bandR, dr));
  }
  return { reach: reach * (1 - SCAFFOLD_DIP * dip), lift };
}
function scaffoldMap(f: CanonLayout['frame'], sl: ScaffoldLimb[]): (p: V3) => V3 {
  return (p: V3): V3 => {
    const rho: number = Math.hypot(p[0], p[2]);
    if (rho < 1e-9) { return p; }
    const cy: number = (p[1] - f.cy) / f.ry;
    // the crown only: nothing near the axis, nothing below the first limbs
    const w: number = smoothstep(0.12, 0.7, rho / f.r) * smoothstep(f.base - 0.2, f.base + 0.3, cy);
    if (w <= 0) { return p; }
    const at: { reach: number; lift: number } = scaffoldAt(sl, Math.atan2(p[2], p[0]));
    const k: number = 1 + (at.reach - 1) * w;
    return [p[0] * k, p[1] + at.lift * f.ry * w * Math.min(1, rho / f.r), p[2] * k];
  };
}

/** the form's crown map: canonical world -> the form's world. Smooth, and
    monotone per axis for every bounded parameter, so above stays above and
    left stays left */
function crownMap(f: CanonLayout['frame'], s: FormSpec): (p: V3) => V3 {
  const ground: number = (-4 - f.cy) / f.ry;
  const stretch = (cy: number): number => (cy < f.base ? f.base + (cy - f.base) * s.trunk : cy);
  const gy: number = stretch(ground);
  const lift: number = -f.ry * s.tall * gy;   // the ground maps to y = 0
  const native = (p: V3): V3 => {
    const cx: number = p[0] / f.r, cz: number = p[2] / f.r;
    const cy: number = (p[1] - f.cy) / f.ry;
    let u: number = stretch(cy);
    const inCrown: number = smoothstep(f.base - 0.15, f.base + 0.35, cy);
    // a round shell: pull crown points toward radius 1
    let x: number = cx, z: number = cz;
    if (s.sphere > 0) {
      const rr: number = Math.hypot(cx, cy, cz);
      if (rr > 1e-6) {
        const k: number = s.sphere * inCrown;
        const m: number = (1 - k) + k / Math.sqrt(Math.max(0.25, rr));
        x *= m; z *= m; u = u + (cy * m - cy) * inCrown;
      }
    }
    const r2: number = x * x + z * z;
    const top: number = clamp01((cy + 1) / 2);
    const hs: number = Math.max(0.2, 1 - s.cone * (top - 0.5) * 2 * inCrown);
    const ht: number = clamp01((cy - ground) / (f.base - ground));   // 0 at the foot, 1 at the first limb
    const lat: number = f.r * (s.lean * ht * ht + s.sway * 0.75 * (1 - Math.cos(1.6 * Math.PI * ht)));
    let X: number = f.r * s.width * hs * x + lat;
    let Y: number = f.ry * s.tall * u + lift - f.ry * s.tall * s.droop * r2 * inCrown;
    let Z: number = f.r * s.width * hs * z;
    if (s.gnarl > 0) {
      const g: number = s.gnarl * f.r * ht;
      const k: number = s.gnarlF;
      X += g * Math.sin(k * cy * 2.1 + 1.3) * Math.cos(k * cz * 1.7);
      Z += g * Math.sin(k * cx * 1.9 + 0.4) * Math.cos(k * cy * 1.3);
      Y += g * 0.35 * Math.sin(k * (cx + cz) * 1.5 + 2.2);
    }
    return [X, Y, Z];
  };
  // CROWN HOLD (round 9): the crown is drawn most of the way back to the
  // canonical crown's height (its trunk takes up the difference), so the
  // home view frames it as it frames the canonical crown
  let dx: number = 0, dy: number = 0, dz: number = 0, n: number = 0;
  for (let i = 0; i < 8; i++) {
    for (let k = 0; k < 5; k++) {
      const th: number = (i / 8) * Math.PI * 2, u: number = SHELL.uBot + ((SHELL.uTop - SHELL.uBot) * (k + 0.5)) / 5;
      const sp: number = Math.sqrt(1 - u * u);
      const q: V3 = [f.r * sp * Math.cos(th), f.cy + f.ry * u, f.r * sp * Math.sin(th)];
      const w: V3 = native(q);
      dx += q[0] - w[0]; dy += q[1] - w[1]; dz += q[2] - w[2]; n++;
    }
  }
  const hold: number = s.hold * (dy / n);
  const holdX: number = s.holdSide * (dx / n), holdZ: number = s.holdSide * (dz / n);
  return (p: V3): V3 => {
    const q: V3 = native(p);
    const cy: number = (p[1] - f.cy) / f.ry;
    // full above the first limbs, easing to none at the foot (the ground holds)
    const w: number = cy >= f.base ? 1 : clamp01((cy - ground) / (f.base - ground));
    return [q[0] + holdX * w * w, q[1] + hold * w, q[2] + holdZ * w * w];
  };
}

/** THE PIPE MODEL (round 13): a limb is as thick as what it still carries.
    Its radius at a point goes as a root of the notes it holds beyond
    that point (its own twigs' and every child limb's seated further out),
    so it tapers continuously from the root flare to the twig, and at each
    fork the parent hands the child its share: parent squared is about the
    child squared plus what runs on (da Vinci's rule). The trunk keeps the
    species' girth at its foot; nothing ends thinner than a twig (`rMin`) */
const PIPE_TAPER: number = 0.3;
/** the pipe model's exponent: radius as notes carried to this power (0.5
    is da Vinci's area rule; real wood sits nearer 0.4, so small limbs stay
    sturdy instead of spaghetti thin) */
const PIPE_EXP: number = 0.42;

/** THE CROTCH (round 13): first limbs seated low on the bole ran up beside
    it in parallel, so the trunk read as a bundle of fingers. A tree's bole
    is clean to the crotch, where its scaffold limbs divide: each of the
    trunk's limbs is seated again in the band from `crotch` of its length to
    near its top, in the order they grew, and joins its own course where
    that course is clear of the trunk */
const CROTCH: number = 0.6;
/** ROUND 18, A DECURRENT TRUNK: the round 13 crotch seated every scaffold
    limb in one cup at the bole's top, so a garden of a dozen categories grew
    a broom (a fan of straight rods out of one point) and its leaders swelled
    the crotch into a hunch. A real broadleaf's trunk runs on up into its
    crown and its scaffold limbs leave it one by one, spiralling up it (a
    decurrent form, as an oak's or a maple's). So the trunk runs on up into
    the crown (TRUNK.top of the way to its limbs' mean end height), and each of its limbs leaves at its own height in the band
    from `crotch` up to that top, in order of how high its own end lies (a
    low region leaves low, the highest limb takes the top and carries the
    trunk on), each at TRUNK.angle off the trunk (wide below, narrower above,
    as a crown's lower limbs spread and its upper ones climb), arcing out to
    its own end, which holds. What grows from a limb is carried with it */
export const TRUNK: { top: number; angle: [number, number]; bow: number } = { top: 0.6, angle: [72, 40], bow: 0.5 };
function crotchWood(out: DemoLayout, crotch: number): void {
  if (!(crotch > 0)) { return; }
  if (!(crotch < 1)) { throw new Error(`semtree-demo: a crotch must lie inside the trunk (got ${crotch})`); }
  const ti: number = out.limbs.findIndex((b: DemoLimb) => b.depth === 0);
  if (ti < 0) { return; }
  const trunk: DemoLimb = out.limbs[ti];
  const kids: number[] = out.limbs.map((_b: DemoLimb, i: number) => i).filter((i: number) => out.limbs[i].parent === ti);
  if (kids.length === 0) { return; }
  // (round 18: a trunk whose one child is its LEADER runs on as that leader;
  // the scaffold leaves from the leader, not the trunk)
  if (kids.length === 1 && out.limbs[kids[0]].axis === true) { return; }
  const old: V3[] = trunk.path.map((q: V3): V3 => [q[0], q[1], q[2]]);
  // the trunk runs on past the old crotch up INTO the crown, TRUNK.top of
  // the way from the crotch to its limbs' mean end height, easing from its
  // own way toward plumb (the same count of points, so its radii fit)
  const C: { p: THREE.Vector3; d: THREE.Vector3 } = along(old, crotch);
  const meanEnd: number = kids.reduce((a: number, i: number) => a + out.limbs[i].path[out.limbs[i].path.length - 1][1], 0) / kids.length;
  const rise: number = Math.max(vec(old[old.length - 1]).y - C.p.y, (meanEnd - C.p.y) * TRUNK.top);
  const lead: THREE.Vector3 = C.d.clone().normalize().lerp(UP, 0.5).normalize();
  const top: THREE.Vector3 = C.p.clone().addScaledVector(lead, rise / Math.max(0.3, lead.y));
  const ext: V3[] = [];
  const nB: number = Math.max(3, Math.round((old.length - 1) * 0.55));
  for (let k = 0; k <= nB; k++) { ext.push(tup(along(old, (crotch * k) / nB).p)); }
  const nU: number = old.length - 1 - nB;
  for (let k = 1; k <= nU; k++) { const u: number = k / nU; ext.push(tup(C.p.clone().addScaledVector(C.d.clone().normalize(), (1 - u) * u * rise * 0.4).lerp(top, u))); }
  trunk.path = ext;
  const tTop: number = 1;
  const crotchT: number = nearestT(trunk.path, C.p, 0, 1);
  const kidsOf: number[][] = out.limbs.map((): number[] => []);
  out.limbs.forEach((b: DemoLimb, i: number) => { const p: number = b.parent ?? -1; if (p >= 0) { kidsOf[p].push(i); } });
  const carry = (i: number, before: V3[]): void => {
    for (const c of kidsOf[i]) {
      const cb: DemoLimb = out.limbs[c];
      const t: number = nearestT(before, vec(cb.path[0]), 0, 1);
      const delta: THREE.Vector3 = along(out.limbs[i].path, t).p.sub(along(before, t).p);
      const was: V3[] = cb.path.map((q: V3): V3 => [q[0], q[1], q[2]]);
      const n: number = cb.path.length - 1;
      cb.path = cb.path.map((q: V3, k: number): V3 => { const w: number = Math.pow(1 - k / n, 1.5); return [q[0] + delta.x * w, q[1] + delta.y * w, q[2] + delta.z * w]; });
      carry(c, was);
    }
  };
  interface Kid { i: number; E: THREE.Vector3; before: V3[] }
  const ks: Kid[] = kids.map((i: number): Kid => {
    const b: DemoLimb = out.limbs[i];
    return { i, E: vec(b.path[b.path.length - 1]), before: b.path.map((q: V3): V3 => [q[0], q[1], q[2]]) };
  });
  // low ends leave low; the highest end takes the top
  ks.sort((x: Kid, y: Kid) => x.E.y - y.E.y || x.i - y.i);
  // (round 18: but the top is the trunk carried on, so of the highest
  // ends it goes to the thickest limb: a thin one there stood on the bole
  // like a straw, its end the trunk's)
  if (ks.length > 2) {
    const from: number = Math.floor(ks.length * 0.7);
    let best: number = ks.length - 1;
    for (let k = from; k < ks.length; k++) { if (out.limbs[ks[k].i].r0 > out.limbs[ks[best].i].r0) { best = k; } }
    ks.push(...ks.splice(best, 1));
  }
  const n: number = ks.length;
  ks.forEach((kd: Kid, k: number) => {
    const b: DemoLimb = out.limbs[kd.i];
    const f: number = n === 1 ? 1 : k / (n - 1);
    const t: number = n === 1 ? tTop : crotchT + (tTop - crotchT) * f;
    const at: { p: THREE.Vector3; d: THREE.Vector3 } = along(trunk.path, t);
    const S: THREE.Vector3 = at.p;
    const T: THREE.Vector3 = at.d.clone().normalize();
    const outw: THREE.Vector3 = kd.E.clone().sub(S);
    outw.addScaledVector(T, -outw.dot(T));
    // (an end straight over its seat: out along the golden spiral)
    if (outw.lengthSq() < 1e-6) { outw.copy(basisAround(T)[0]).applyAxisAngle(T, k * GOLDEN); }
    outw.normalize();
    const th: number = ((TRUNK.angle[0] + (TRUNK.angle[1] - TRUNK.angle[0]) * f) * Math.PI) / 180;
    const D0: THREE.Vector3 = T.clone().multiplyScalar(Math.cos(th)).addScaledVector(outw, Math.sin(th)).normalize();
    const L2: number = S.distanceTo(kd.E);
    const endDir: THREE.Vector3 = along(kd.before, 1).d.clone().normalize();
    const m: number = Math.max(7, b.path.length - 1);
    const C1: THREE.Vector3 = S.clone().addScaledVector(D0, L2 * TRUNK.bow), C2: THREE.Vector3 = kd.E.clone().addScaledVector(endDir, -L2 * 0.3);
    b.path = [tup(S), ...cubicPts(S, C1, C2, kd.E, m - 1).map(tup), tup(kd.E)];
    delete b.lead;
    carry(kd.i, kd.before);
  });
}
/** ROUND 18, THE LEADER: a tree with no scaffold limbs (a garden of loose
    notes in one index file) has no crotch to carry its trunk up into the
    crown, so its trunk stopped short and one long thin twig climbed from its
    top to the leaves, a whip on a stump. Its trunk runs on up instead, to
    LEADER_UP of the way to its twigs' heads, easing toward plumb; the twigs
    seated near its top (by their share along it) rise with it, and the
    anchors never move */
const LEADER_UP: number = 0.8;
function leaderWood(out: DemoLayout, canon: CanonLayout, map: (p: V3) => V3): void {
  const ti: number = out.limbs.findIndex((b: DemoLimb) => b.depth === 0);
  if (ti < 0 || out.limbs.some((b: DemoLimb) => b.parent === ti)) { return; }
  const heads: CanonTwig[] = canon.twigs.filter((t: CanonTwig) => t.limb === ti);
  if (heads.length === 0) { return; }
  let y: number = 0;
  for (const t of heads) { y += map([t.a[0] + t.dir[0] * t.len, t.a[1] + t.dir[1] * t.len, t.a[2] + t.dir[2] * t.len])[1]; }
  y /= heads.length;
  const trunk: DemoLimb = out.limbs[ti];
  const old: V3[] = trunk.path.map((q: V3): V3 => [q[0], q[1], q[2]]);
  const top: THREE.Vector3 = vec(old[old.length - 1]);
  const want: number = top.y + (y - top.y) * LEADER_UP;
  if (!(want > top.y + 1)) { return; }
  // the old trunk, then on up, plumb, to the leader's height
  const ext: V3[] = [...old, tup(top.clone().setY((top.y + want) / 2)), tup(top.clone().setY(want))];
  const n: number = old.length - 1;
  trunk.path = old.map((_q: V3, k: number): V3 => tup(along(ext, k / n).p));
}

function limbRadii(canon: CanonLayout, out: DemoLayout, rMin: number): void {
  const L: number = out.limbs.length;
  if (L !== canon.limbs.length) { throw new Error(`semtree-demo: limbRadii needs the species' limbs one to one (${L} vs ${canon.limbs.length})`); }
  if (!(rMin > 0)) { throw new Error(`semtree-demo: limbRadii needs a positive twig radius (got ${rMin})`); }
  // what each limb carries, as (seat along it, notes) events
  const ev: Array<Array<[number, number]>> = Array.from({ length: L }, (): Array<[number, number]> => []);
  const perTwig: number[] = canon.twigs.map((): number => 0);
  for (const lf of canon.leaves) { perTwig[lf.twig]++; }
  canon.twigs.forEach((t: CanonTwig, k: number) => { if (t.limb >= 0 && t.limb < L && perTwig[k] > 0) { ev[t.limb].push([t.t, perTwig[k]]); } });
  const total: number[] = new Array(L).fill(0);
  for (let i = L - 1; i >= 0; i--) {
    total[i] += ev[i].reduce((a: number, e: [number, number]) => a + e[1], 0);
    const p: number = canon.limbs[i].parent ?? -1;
    if (p >= 0) {
      ev[p].push([nearestT(out.limbs[p].path, vec(out.limbs[i].path[0]), 0, 1), total[i]]);
      total[p] += total[i];
    }
  }
  const trunk: number = out.limbs.findIndex((b: DemoLimb) => b.depth === 0);
  if (trunk < 0 || !(total[trunk] > 0)) { return; }
  const a: number = out.limbs[trunk].r0 / Math.pow(total[trunk], PIPE_EXP);
  out.limbs.forEach((b: DemoLimb, i: number) => {
    const n: number = b.path.length - 1;
    b.rr = b.path.map((_q: V3, k: number): number => {
      const t: number = k / n;
      // round 15: a fork hands each share off GRADUALLY, over a stretch just
      // past its seat, so the parent narrows smoothly where it divides
      const beyond: number = ev[i].reduce((acc: number, e: [number, number]) => acc + e[1] * (1 - smoothstep(e[0] - 0.01, e[0] + 0.12, t)), 0);
      // (and a breath of taper of its own between forks, as wood has)
      return Math.max(rMin, a * Math.pow(beyond, PIPE_EXP) * (1 - PIPE_TAPER * t));
    });
    // a fork's hand off eased over its neighbours (no shoulder in the bark)
    const raw: number[] = [...b.rr];
    for (let k = 1; k < n; k++) { b.rr[k] = 0.25 * raw[k - 1] + 0.5 * raw[k] + 0.25 * raw[k + 1]; }
    b.r0 = b.rr[0]; b.r1 = b.rr[n];
  });
  capKids(out, rMin * 0.8);
  forkHandoff(out);
  // (round 18: a limb seated at its parent's very tip carries the parent
  // on, so the parent's last stretch is never thinner than it: the decurrent
  // trunk's top is its thickest high limb, and the trunk's own taper had
  // left that limb fatter than the trunk it continues)
  out.limbs.forEach((b: DemoLimb) => {
    const p: number = b.parent ?? -1;
    if (p < 0) { return; }
    const host: DemoLimb = out.limbs[p];
    if (host.rr === undefined) { return; }
    const t: number = nearestT(host.path, vec(b.path[0]), 0, 1);
    if (t < 0.9) { return; }
    const n: number = host.rr.length - 1;
    host.rr = host.rr.map((r: number, k: number): number => Math.max(r, b.r0 * smoothstep(0.75, 1, k / n) * 1.02));
    host.r1 = host.rr[n];
  });
}

/** ROUND 15, THE HAND OFF: a child leaves its parent near the parent's own
    girth (up to twice its own, at most HANDOFF of the parent's there) and
    eases to its own over its first few parent radii, so thickness steps
    down from trunk to leader to limb to branch to twig with no sudden jump.
    In the radii themselves, so the blends and the tubes agree */
export const HANDOFF: { share: number; own: number } = { share: 0.8, own: 2 };
function forkHandoff(out: DemoLayout): void {
  // each parent's CONTINUATION, its thickest child: it carries the parent on,
  // so it starts at the parent's girth (the others at up to twice their own)
  const thick: Map<number, number> = new Map();
  out.limbs.forEach((b: DemoLimb, i: number) => {
    const p: number = b.parent ?? -1;
    if (p < 0 || b.lead !== undefined) { return; }
    const k: number | undefined = thick.get(p);
    if (k === undefined || limbR(b, 0) > limbR(out.limbs[k], 0)) { thick.set(p, i); }
  });
  out.limbs.forEach((b: DemoLimb, i: number) => {
    const p: number = b.parent ?? -1;
    if (p < 0 || b.rr === undefined || b.depth === 0 || b.lead !== undefined) { return; }
    const host: DemoLimb = out.limbs[p];
    // (round 18: a scaffold limb leaves the decurrent trunk in the crotch
    // blend's fillet, at its own girth: handed the trunk's, it swelled it)
    if (host.depth === 0) { return; }
    const Rp: number = limbR(host, nearestT(host.path, vec(b.path[0]), 0, 1));
    const own: number = b.rr[0];
    const start: number = thick.get(p) === i ? Rp * HANDOFF.share : Math.min(Rp * HANDOFF.share, own * HANDOFF.own);
    if (!(start > own)) { return; }
    const len: number = Math.max(1e-6, pathLength(b.path));
    const reach: number = Math.min(0.4, Math.max(0.08, (Rp * 3) / len));
    const n: number = b.rr.length - 1;
    const rr: number[] = b.rr;
    b.rr = rr.map((r: number, k: number): number => { const w: number = Math.pow(1 - smoothstep(0, reach, k / n), 1.5); return r + (Math.max(r, start * (1 - 0.15 * (k / n) / reach)) - r) * w; });
    b.r0 = b.rr[0];
  });
}

/** a child is never thicker than its parent where it leaves it (parents
    come first, so a child's own children are measured against it capped) */
/** where a point sits along a path, BY POINT INDEX (0 .. 1), as limbR reads
    its radii (round 18: nearestT's share of the length differs where the
    points are unevenly spaced, as the decurrent trunk's are) */
function seatByIndex(path: V3[], q: V3): number {
  let best: number = Infinity, at: number = 0;
  for (let k = 1; k < path.length; k++) {
    const g: { d: number; s: number; t: number } = segmentGap(q, q, path[k - 1], path[k]);
    if (g.d < best) { best = g.d; at = (k - 1 + g.t) / (path.length - 1); }
  }
  return at;
}
function capKids(out: DemoLayout, floor: number): void {
  out.limbs.forEach((b: DemoLimb) => {
    const p: number = b.parent ?? -1;
    if (p < 0 || b.rr === undefined) { return; }
    const host: DemoLimb = out.limbs[p];
    const cap: number = limbR(host, seatByIndex(host.path, b.path[0])) * 0.88;
    if (b.rr[0] <= cap) { return; }
    const f: number = cap / b.rr[0];
    b.rr = b.rr.map((r: number) => Math.max(Math.min(floor, cap), r * f));
    b.r0 = b.rr[0]; b.r1 = b.rr[b.rr.length - 1];
  });
}

/** THE WOOD'S SHAPE, measured (round 17): the worst knee along any limb
    (degrees between two pieces, a leader's division left out), the share
    of long level limbs whose ends droop below their chords, the share of
    thin limbs whose tips lift above them, the share of sibling pairs
    seated close together that leave 15 degrees apart or more, and the
    departure angle per order (mean and spread, degrees) */
export interface WoodShape { knee: number; droop: number; lift: number; sibling: number; orders: Array<{ order: number; n: number; mean: number; sd: number }> }
export function woodShape(layout: DemoLayout): WoodShape {
  const ti: number = layout.limbs.findIndex((b: DemoLimb) => b.depth === 0);
  if (ti < 0) { throw new Error('semtree-demo: woodShape needs a layout with a trunk'); }
  const Rt: number = limbR(layout.limbs[ti], 0.5);
  let knee: number = 0;
  let lvl: number = 0, drooped: number = 0, tips: number = 0, lifted: number = 0;
  const ang: Map<number, number[]> = new Map();
  const dirs: Map<number, Array<{ t: number; d: THREE.Vector3 }>> = new Map();
  layout.limbs.forEach((b: DemoLimb, i: number) => {
    if (b.depth === 0 || b.path.length < 3) { return; }
    const P: THREE.Vector3[] = b.path.map(vec);
    const L: number = pathLength(b.path);
    const skip: number = b.lead !== undefined && b.lead.s > 0 ? b.lead.s : -1;
    let acc: number = 0;
    for (let k = 2; k < P.length; k++) {
      acc += P[k - 1].distanceTo(P[k - 2]);
      if (skip >= 0 && Math.abs(acc / L - skip) < 0.12) { continue; }
      const a: THREE.Vector3 = P[k - 1].clone().sub(P[k - 2]), c: THREE.Vector3 = P[k].clone().sub(P[k - 1]);
      if (a.lengthSq() > 1e-12 && c.lengthSq() > 1e-12) { knee = Math.max(knee, (a.angleTo(c) * 180) / Math.PI); }
    }
    const S: THREE.Vector3 = P[0], E: THREE.Vector3 = P[P.length - 1];
    const ch: THREE.Vector3 = E.clone().sub(S);
    const Lc: number = ch.length();
    if (Lc < 1e-6) { return; }
    const cd: THREE.Vector3 = ch.clone().divideScalar(Lc);
    const r: number = limbR(b, 0.5);
    const endDir: THREE.Vector3 = E.clone().sub(P[P.length - 2]).normalize();
    if (Math.abs(cd.y) < 0.35 && Lc / Math.max(1e-6, r) > 30) { lvl++; if (endDir.y < cd.y - 0.02) { drooped++; } }
    if (b.depth >= 2 && r < Rt * 0.05) { tips++; if (endDir.y > cd.y) { lifted++; } }
    const p: number = b.parent ?? -1;
    if (b.depth >= 2 && p >= 0 && b.lead === undefined && b.axis !== true) {
      const host: DemoLimb = layout.limbs[p];
      const tS: number = nearestT(host.path, S, 0, 1);
      const Tp: THREE.Vector3 = along(host.path, tS).d.normalize();
      const D: THREE.Vector3 = P[1].clone().sub(S).normalize();
      const o: number[] = ang.get(b.depth) ?? []; o.push((Tp.angleTo(D) * 180) / Math.PI); ang.set(b.depth, o);
      const s: Array<{ t: number; d: THREE.Vector3 }> = dirs.get(p) ?? []; s.push({ t: tS, d: D }); dirs.set(p, s);
    }
  });
  let pairs: number = 0, apart: number = 0;
  for (const s of dirs.values()) {
    for (let x = 0; x < s.length; x++) { for (let y = x + 1; y < s.length; y++) {
      if (Math.abs(s[x].t - s[y].t) > 0.1) { continue; }
      pairs++;
      if ((s[x].d.angleTo(s[y].d) * 180) / Math.PI >= 15) { apart++; }
    } }
  }
  const mean = (xs: number[]): number => (xs.length === 0 ? 0 : xs.reduce((a: number, b: number) => a + b, 0) / xs.length);
  return {
    knee, droop: lvl === 0 ? 1 : drooped / lvl, lift: tips === 0 ? 1 : lifted / tips, sibling: pairs === 0 ? 1 : apart / pairs,
    orders: [...ang.entries()].sort((a: [number, number[]], b: [number, number[]]) => a[0] - b[0]).map(([order, xs]: [number, number[]]) => { const mu: number = mean(xs); return { order, n: xs.length, mean: mu, sd: Math.sqrt(mean(xs.map((x: number) => (x - mu) ** 2))) }; }),
  };
}

/** ROUND 17, NO KNEES: the easing of crossing limbs can fold a limb near
    its seat. Every limb's knees over KNEE_MAX degrees are eased (its ends
    held: easeKnees), and each child is re-seated on its eased parent
    (parents first), so a limb is one smooth curve and still grows from its
    parent */
export const KNEE_MAX: number = 32;
function smoothWood(out: DemoLayout): void {
  out.limbs.forEach((b: DemoLimb) => {
    if (b.depth === 0 || b.path.length < 3) { return; }
    // a leader's limb keeps its leader's start (eased from there on)
    b.path = easeKnees(b.path, KNEE_MAX, 24);
  });
  out.limbs.forEach((b: DemoLimb) => {
    const p: number = b.parent ?? -1;
    if (p < 0 || b.depth === 0) { return; }
    const host: DemoLimb = out.limbs[p];
    const q: THREE.Vector3 = along(host.path, nearestT(host.path, vec(b.path[0]), 0, 1)).p;
    const d: THREE.Vector3 = q.clone().sub(vec(b.path[0]));
    const n: number = b.path.length - 1;
    // the shift fades along the child, so its end holds (round 18: its
    // first stretch moves whole, so its departure off its parent holds too)
    b.path = b.path.map((x: V3, k: number): V3 => { const w: number = k / n <= 0.2 ? 1 : Math.pow(1 - (k / n - 0.2) / 0.8, 2); return [x[0] + d.x * w, x[1] + d.y * w, x[2] + d.z * w]; });
  });
}

/** ROUND 18, THE DEPARTURE HELD: the passes after shapeWood (clean wood's
    pushes, the knees eased, the re-seats) turned thin limbs' first pieces
    a little further off their parents at every order, so the deeper orders
    left wider. Each limb's first piece is aimed once more at its own
    departure (SHAPE.angle, its seeded spread), turned about its parent's
    axis as it lies, and the rest of it eased from there (its end held) */
const RE_AIM: number = 0.45;
const AIM_SLACK: number = 10;
function aimDepartures(out: DemoLayout): void {
  const kidsOf: number[][] = out.limbs.map((): number[] => []);
  out.limbs.forEach((b: DemoLimb, i: number) => { const p: number = b.parent ?? -1; if (p >= 0) { kidsOf[p].push(i); } });
  // a limb's children ride its new course (parents come first)
  const reseat = (i: number, before: V3[]): void => {
    for (const c of kidsOf[i]) {
      const cb: DemoLimb = out.limbs[c];
      const t: number = nearestT(before, vec(cb.path[0]), 0, 1);
      const d: THREE.Vector3 = along(out.limbs[i].path, t).p.sub(along(before, t).p);
      if (d.lengthSq() < 1e-12) { continue; }
      const n: number = cb.path.length - 1;
      cb.path = cb.path.map((x: V3, k: number): V3 => { const w: number = k / n <= 0.2 ? 1 : Math.pow(1 - (k / n - 0.2) / 0.8, 2); return [x[0] + d.x * w, x[1] + d.y * w, x[2] + d.z * w]; });
    }
  };
  // (round 18: each parent's children as aimed so far: where along it they
  // leave, and which way, so siblings seated together never leave as one)
  const went: Map<number, Array<{ t: number; d: THREE.Vector3 }>> = new Map();
  const SIB_T: number = 0.1, SIB_DEG: number = 15;
  out.limbs.forEach((b: DemoLimb, i: number) => {
    const p: number = b.parent ?? -1;
    if (b.depth < 2 || p < 0 || b.lead !== undefined || b.axis === true || b.path.length < 4) { return; }
    const host: DemoLimb = out.limbs[p];
    const S: THREE.Vector3 = vec(b.path[0]);
    const tS: number = nearestT(host.path, S, 0, 1);
    const sibs: Array<{ t: number; d: THREE.Vector3 }> = went.get(p) ?? [];
    went.set(p, sibs);
    const crowds = (d: THREE.Vector3): boolean => sibs.some((o) => Math.abs(o.t - tS) <= SIB_T && (o.d.angleTo(d) * 180) / Math.PI < SIB_DEG);
    const before: V3[] = b.path.map((q: V3): V3 => [q[0], q[1], q[2]]);
    const Tp: THREE.Vector3 = along(host.path, tS).d.normalize();
    const P1: THREE.Vector3 = vec(b.path[1]);
    const seg: THREE.Vector3 = P1.clone().sub(S);
    const len: number = seg.length();
    if (len < 1e-9) { return; }
    const D: THREE.Vector3 = seg.clone().divideScalar(len);
    const away: THREE.Vector3 = seg.clone().addScaledVector(Tp, -seg.dot(Tp));
    if (away.lengthSq() < 1e-12) { return; }
    away.normalize();
    const th: number = ((SHAPE.angle + (hash01(hashString(`${b.ref}#${i}`), 1) - 0.5) * 2 * SHAPE.angleVar) * Math.PI) / 180;
    // (only a limb turned well off its own angle, or leaving as one with a
    // sibling seated beside it: the rest stand as they are)
    if (Math.abs(Math.acos(Math.max(-1, Math.min(1, seg.dot(Tp) / len))) - th) < (AIM_SLACK * Math.PI) / 180 && !crowds(D)) { sibs.push({ t: tS, d: D }); return; }
    let want: THREE.Vector3 = Tp.clone().multiplyScalar(Math.cos(th)).addScaledVector(away, Math.sin(th)).normalize();
    // a sibling beside it already leaves this way: turned about the parent,
    // to either side in turn, until it leaves its own way
    for (let k = 1; k <= 6 && crowds(want); k++) {
      const turn: number = (k % 2 === 1 ? 1 : -1) * Math.ceil(k / 2) * (SIB_DEG + 5) * (Math.PI / 180);
      want = Tp.clone().multiplyScalar(Math.cos(th)).addScaledVector(away.clone().applyAxisAngle(Tp, turn), Math.sin(th)).normalize();
    }
    sibs.push({ t: tS, d: want.clone() });
    // the early stretch turns about the seat, all of it at the first piece,
    // fading to none by RE_AIM of the limb's length (its end holds)
    const q: THREE.Quaternion = new THREE.Quaternion().setFromUnitVectors(seg.clone().divideScalar(len), want);
    const id: THREE.Quaternion = new THREE.Quaternion();
    const L: number = Math.max(1e-6, pathLength(b.path));
    const a1: number = len / L;
    let acc: number = 0;
    b.path = b.path.map((x: V3, k: number): V3 => {
      if (k > 0) { acc += Math.hypot(x[0] - b.path[k - 1][0], x[1] - b.path[k - 1][1], x[2] - b.path[k - 1][2]); }
      if (k === 0) { return x; }
      const w: number = 1 - smoothstep(a1, Math.max(a1 + 0.05, RE_AIM), acc / L);
      if (w <= 0) { return x; }
      const r: THREE.Vector3 = vec(x).sub(S).applyQuaternion(id.clone().slerp(q, w));
      return tup(S.clone().add(r));
    });
    // (round 18: its knees eased with the aimed first piece held: eased
    // whole, the easing turned that piece straight back off its aim)
    b.path = b.path.length >= 4 ? [b.path[0], ...easeKnees(b.path.slice(1), KNEE_MAX, 24)] : easeKnees(b.path, KNEE_MAX, 24);
    reseat(i, before);
  });
}

/** ROUND 17, THE WOOD'S SHAPE: self similar, calm thick and gnarly thin,
    bent by growth (after Honda's model, Leonardo's rule, ez-tree's levels
    and gnarliness, small-world's bend and twist, Florasynth's tropisms).
    Every limb is redrawn as one smooth curve (a cubic Hermite, so it never
    kinks) from its SEAT on its parent (re-seated as the parent is redrawn,
    parents first) to its END, which holds: the twigs and every anchor stay
    where the address put them.
     - it LEAVES its parent at the same angle at every order: ANGLE degrees
       about a stable mean, a little either way on its own seed, and
       siblings seated close together alternate sides (each turned about
       the parent's axis by the golden angle's share), so no two leave alike;
     - GRAVITY: a long limb that runs level droops toward its end (its end
       tangent turned down by SAG, more as its length over its girth grows),
       so a scaffold limb arcs and droops like an oak's; PHOTOTROPISM: a thin
       limb's tip turns up toward the light;
     - WANDER: a bridge shaped meander, nothing at either end, that grows as
       the girth shrinks (calm trunk, gnarly twigs) and TWISTS along the
       limb. A leader's limbs keep their shared leader, reshaped from where
       they divide. The radii follow by their share of the length */
export const SHAPE = {
  /** the departure angle's mean and its spread, in degrees */
  angle: 52, angleVar: 6,
  /** the sibling turn about the parent's axis (a share of the golden angle), degrees */
  alternate: 16,
  /** gravity's droop of a level limb's end, radians at a length over girth of 30 */
  sag: 0.26,
  /** phototropism: a thin limb's tip lift, radians */
  photo: 0.22,
  /** the wander's amplitude, a share of the limb's length: its calm (thick) and gnarly (thin) ends */
  wander: [0.006, 0.045] as [number, number],
  /** turns of the wander's twist along a limb */
  twist: 0.6,
};
/** how far a limb wanders off its smooth curve, a share of its length:
    calm thick, gnarly thin (it grows as the girth r shrinks against the
    trunk's Rt, held in SHAPE.wander) */
export function wanderShare(r: number, Rt: number): number {
  if (!(r > 0) || !(Rt > 0)) { throw new Error(`semtree-demo: wanderShare needs girths over 0 (r ${r}, trunk ${Rt})`); }
  return Math.min(SHAPE.wander[1], Math.max(SHAPE.wander[0], 0.012 * Math.pow(Rt / r, 0.45)));
}
function shapeWood(out: DemoLayout): void {
  const ti: number = out.limbs.findIndex((b: DemoLimb) => b.depth === 0);
  if (ti < 0) { return; }
  const Rt: number = limbR(out.limbs[ti], 0.5);
  const old: DemoLimb[] = out.limbs.map((b: DemoLimb): DemoLimb => ({ ...b, path: b.path.map((q: V3): V3 => [q[0], q[1], q[2]]), rr: b.rr === undefined ? undefined : [...b.rr] }));
  // each parent's children in seat order, for the alternation
  const order: Map<number, number[]> = new Map();
  out.limbs.forEach((b: DemoLimb, i: number) => {
    const p: number = b.parent ?? -1;
    if (p < 0) { return; }
    const a: number[] = order.get(p) ?? []; a.push(i); order.set(p, a);
  });
  for (const [p, ks] of order) { ks.sort((x: number, y: number) => nearestT(old[p].path, vec(old[x].path[0]), 0, 1) - nearestT(old[p].path, vec(old[y].path[0]), 0, 1)); }
  const N: number = 9;
  out.limbs.forEach((b: DemoLimb, i: number) => {
    const p: number = b.parent ?? -1;
    if (b.depth === 0 || p < 0 || b.axis === true) { return; }   // (round 18: a leader keeps its course)
    const o: DemoLimb = old[i];
    const h: number = hashString(`${b.ref}#${i}`);
    // where the new curve starts, and the way it leaves
    let sFrom: number = 0;
    let S: THREE.Vector3, D0: THREE.Vector3;
    const keep: V3[] = [];
    if (b.lead !== undefined && b.lead.s > 0) {
      // a leader's limb: its shared leader holds (it is the leader's own course)
      sFrom = b.lead.s;
      const nk: number = Math.max(2, Math.round(N * sFrom));
      for (let k = 0; k < nk; k++) { keep.push(tup(along(o.path, (sFrom * k) / nk).p)); }
      const at: { p: THREE.Vector3; d: THREE.Vector3 } = along(o.path, sFrom);
      S = at.p; D0 = at.d.clone().normalize();
    } else if (b.depth === 1) {
      // a scaffold limb leaves the crotch as the crotch set it
      S = vec(o.path[0]); D0 = along(o.path, 0.02).d.clone().normalize();
    } else {
      const tS: number = nearestT(old[p].path, vec(o.path[0]), 0, 1);
      const at: { p: THREE.Vector3; d: THREE.Vector3 } = along(out.limbs[p].path, tS);
      S = at.p;
      const Tp: THREE.Vector3 = at.d.clone().normalize();
      const E0: THREE.Vector3 = vec(o.path[o.path.length - 1]);
      const away: THREE.Vector3 = E0.clone().sub(S).addScaledVector(Tp, -E0.clone().sub(S).dot(Tp));
      if (away.lengthSq() < 1e-9) { away.copy(basisAround(Tp)[0]); }
      away.normalize();
      // siblings alternate sides: each turned about the parent's axis
      const sib: number[] = order.get(p) ?? [i];
      const k: number = sib.indexOf(i);
      away.applyAxisAngle(Tp, ((k % 2 === 0 ? 1 : -1) * SHAPE.alternate * Math.PI) / 180);
      const th: number = ((SHAPE.angle + (hash01(h, 1) - 0.5) * 2 * SHAPE.angleVar) * Math.PI) / 180;
      D0 = Tp.clone().multiplyScalar(Math.cos(th)).addScaledVector(away, Math.sin(th)).normalize();
    }
    const E: THREE.Vector3 = vec(o.path[o.path.length - 1]);
    const chord: THREE.Vector3 = E.clone().sub(S);
    const L: number = chord.length();
    if (L < 1e-6) { return; }
    const cd: THREE.Vector3 = chord.clone().divideScalar(L);
    const r: number = Math.max(1e-6, limbR(o, 0.5));
    // growth: gravity droops a long level limb's end, light lifts a thin tip
    const level: number = 1 - Math.abs(cd.y);
    const sag: number = SHAPE.sag * level * Math.min(1.6, L / r / 30);
    const photo: number = SHAPE.photo * (1 - clamp01(r / (Rt * 0.18)));
    const D1: THREE.Vector3 = cd.clone().addScaledVector(UP, photo - sag).normalize();
    // the wander: calm thick, gnarly thin, a bridge (nothing at the ends), twisting
    const A: number = L * wanderShare(r, Rt);
    const f1: number = 1.1 + 0.9 * hash01(h, 2), f2: number = 2.3 + 1.4 * hash01(h, 3);
    const p1: number = hash01(h, 4) * Math.PI * 2, p2: number = hash01(h, 5) * Math.PI * 2, tw0: number = hash01(h, 6) * Math.PI * 2;
    const T0: THREE.Vector3 = D0.clone().multiplyScalar(L * 0.9), T1: THREE.Vector3 = D1.clone().multiplyScalar(L * 0.9);
    const pts: V3[] = [];
    const n: number = Math.max(N - keep.length, 5);
    for (let k = 0; k <= n; k++) {
      const u: number = k / n;
      const u2: number = u * u, u3: number = u2 * u;
      const q: THREE.Vector3 = S.clone().multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(T0, u3 - 2 * u2 + u).addScaledVector(E, -2 * u3 + 3 * u2).addScaledVector(T1, u3 - u2);
      const tan: THREE.Vector3 = S.clone().multiplyScalar(6 * u2 - 6 * u).addScaledVector(T0, 3 * u2 - 4 * u + 1).addScaledVector(E, -6 * u2 + 6 * u).addScaledVector(T1, 3 * u2 - 2 * u);
      if (tan.lengthSq() < 1e-12) { tan.copy(cd); }
      tan.normalize();
      const [bu, bv] = basisAround(tan);
      const env: number = Math.pow(Math.sin(Math.PI * u), 1.3);
      const amp: number = A * env * (Math.sin(Math.PI * 2 * f1 * u + p1) + 0.45 * Math.sin(Math.PI * 2 * f2 * u + p2));
      const tw: number = tw0 + Math.PI * 2 * SHAPE.twist * u;
      q.addScaledVector(bu, Math.cos(tw) * amp).addScaledVector(bv, Math.sin(tw) * amp);
      pts.push(tup(q));
    }
    b.path = [...keep, ...pts];
    if (b.path.length < 3) { b.path.splice(1, 0, tup(S.clone().lerp(E, 0.5))); }
    // its radii by their share of the length, from the old ones
    if (o.rr !== undefined) {
      const M: number = b.path.length - 1;
      const Lnew: number = pathLength(b.path);
      let acc: number = 0;
      b.rr = b.path.map((q: V3, k: number): number => {
        if (k > 0) { acc += Math.hypot(q[0] - b.path[k - 1][0], q[1] - b.path[k - 1][1], q[2] - b.path[k - 1][2]); }
        return limbR(o, M === 0 ? 0 : acc / Math.max(1e-6, Lnew));
      });
      b.r0 = b.rr[0]; b.r1 = b.rr[M];
    }
  });
}

/** JOINTS (round 13): a child that leaves its parent at a narrow angle ran
    along the parent's surface like a stick laid on a post. It now leaves at
    `JOINT.minDeg` at least, bending out near its seat and easing back to
    its own course. (It starts on the parent's axis, inside the collar the
    render swells round it, so its start ring never shows as a stub) */
const JOINT: { minDeg: number } = { minDeg: 40 };
function jointWood(out: DemoLayout): void {
  const min: number = (JOINT.minDeg * Math.PI) / 180;
  out.limbs.forEach((b: DemoLimb) => {
    const p: number = b.parent ?? -1;
    if (b.depth === 0 || p < 0 || p >= out.limbs.length || b.path.length < 3) { return; }
    // (round 14b: a scaffold limb on a leader already leaves at the
    // scaffold's angle, and the crotch blend is its joint; pushing each one
    // off the bole its own way would split the leader it shares)
    if (b.lead !== undefined) { return; }
    const host: DemoLimb = out.limbs[p];
    const tS: number = nearestT(host.path, vec(b.path[0]), 0, 1);
    const at: { p: THREE.Vector3; d: THREE.Vector3 } = along(host.path, tS);
    const T: THREE.Vector3 = at.d.clone().normalize();
    const P0: THREE.Vector3 = vec(b.path[0]);
    const D: THREE.Vector3 = vec(b.path[1]).sub(P0);
    if (D.lengthSq() < 1e-9) { return; }
    D.normalize();
    const cosA: number = D.dot(T);
    const Rp: number = limbR(host, tS);
    // the way out: D's part off the parent's axis (or out toward its tip)
    const O: THREE.Vector3 = D.clone().addScaledVector(T, -cosA);
    if (O.lengthSq() < 1e-6) { O.copy(vec(b.path[b.path.length - 1]).sub(P0)).addScaledVector(T, -vec(b.path[b.path.length - 1]).sub(P0).dot(T)); }
    if (O.lengthSq() < 1e-9) { O.copy(basisAround(T)[0]); }
    O.normalize();
    const ang: number = Math.acos(clamp01(Math.abs(cosA)));
    if (cosA > 0 && ang < min) {
      // bend out: each point near the seat pushed off the parent's axis by
      // what the narrow angle lacks, fading to nothing over the blend
      const len: number = pathLength(b.path);
      const blend: number = Math.max(Rp * 3, len * 0.3);
      let arc: number = 0;
      for (let k = 1; k < b.path.length; k++) {
        arc += Math.hypot(b.path[k][0] - b.path[k - 1][0], b.path[k][1] - b.path[k - 1][1], b.path[k][2] - b.path[k - 1][2]);
        const w: number = 1 - smoothstep(blend * 0.5, blend * 1.4, arc);
        if (w <= 0) { break; }
        const lack: number = Math.min(arc, blend * 0.7) * (Math.sin(min) - Math.sin(ang));
        const q: THREE.Vector3 = vec(b.path[k]).addScaledVector(O, lack * w);
        b.path[k] = tup(q);
      }
    }
    // clearance: past its seat zone, a point of the child still inside its
    // parent (a parent that curves back into it) is set just clear of it
    const zone: number = (host.r0 + b.r0) * 1.5;
    const clearOf = (q: THREE.Vector3, rc: number): THREE.Vector3 | null => {
      const tq: number = nearestT(host.path, q, 0, 1);
      const on: THREE.Vector3 = along(host.path, tq).p;
      const need: number = (limbR(host, tq) * (host.flare > 0 ? flareAt(host.flare, tq) : 1) + rc) * 1.15;
      const off: THREE.Vector3 = q.clone().sub(on);
      const d: number = off.length();
      if (d >= need) { return null; }
      if (d < 1e-6) { off.copy(O); } else { off.divideScalar(d); }
      return on.addScaledVector(off, need);
    };
    // the first chord, sampled: where it is still inside past the seat
    // zone, a cleared point goes in (the exit is made a little steeper)
    {
      const A: THREE.Vector3 = vec(b.path[0]), Bq: THREE.Vector3 = vec(b.path[1]);
      const seg: number = A.distanceTo(Bq);
      for (const f of [0.3, 0.45, 0.6, 0.75]) {
        if (seg * f <= zone * 0.6) { continue; }
        const fixed: THREE.Vector3 | null = clearOf(A.clone().lerp(Bq, f), limbR(b, 0));
        if (fixed !== null) {
          b.path.splice(1, 0, tup(fixed));
          if (b.rr !== undefined) { b.rr.splice(1, 0, b.rr[0] + (b.rr[1] - b.rr[0]) * f); }
          break;
        }
      }
    }
    const pl: number = pathLength(b.path);
    let arc: number = 0;
    for (let k = 1; k < Math.min(b.path.length, 5); k++) {
      arc += Math.hypot(b.path[k][0] - b.path[k - 1][0], b.path[k][1] - b.path[k - 1][1], b.path[k][2] - b.path[k - 1][2]);
      const q: THREE.Vector3 = vec(b.path[k]);
      const tq: number = nearestT(host.path, q, 0, 1);
      const on: THREE.Vector3 = along(host.path, tq).p;
      const need: number = (limbR(host, tq) * (host.flare > 0 ? flareAt(host.flare, tq) : 1) + limbR(b, arc / Math.max(1e-6, pl))) * 1.15;
      const off: THREE.Vector3 = q.clone().sub(on);
      const d: number = off.length();
      if (arc > zone * 0.6 && d < need) {
        if (d < 1e-6) { off.copy(O); } else { off.divideScalar(d); }
        b.path[k] = tup(on.addScaledVector(off, need));
      }
    }
  });
}

/** THE ONE FORM (round 14), grown once per canonical skeleton: the wood
    (the crotch, the pipe model's radii, the joints, clean wood), the
    form's axis, and every note's ANCHOR (its leaf's blade middle on the
    crown), the separation every leaf needs to own its pick folded in. A
    theme reads it and never writes it: it gets its own copy of the wood */
export interface FormBase {
  limbs: DemoLimb[];
  axis: V3[];
  /** the form's size over the canonical crown's */
  scale: number;
  /** the form's own leaf size, before a theme scales it */
  leafSize: number;
  /** per canonical leaf: its anchor, the crown's outward normal there, and
      the way down its strip */
  anchors: V3[]; nrm: V3[]; down: V3[];
  scaffold: ScaffoldLimb[];
  map: (p: V3) => V3;
  /** round 14b: its surface roots (formRoots, from the form's seed) */
  roots: DemoRoot[];
}
const FORM_C: WeakMap<CanonLayout, FormBase> = new WeakMap();

/** ROUND 20: a skeleton grown some other way (CanonLayout.grow) hands in
    its own form, built whole; formOf then returns it as it would its own */
export function adoptForm(canon: CanonLayout, base: FormBase): void {
  if (canon.grow === undefined || canon.grow === 'chart') { throw new Error('semtree-demo: only a skeleton grown another way brings its own form'); }
  FORM_C.set(canon, base);
}
export function formOf(canon: CanonLayout): FormBase {
  const hit: FormBase | undefined = FORM_C.get(canon);
  if (hit !== undefined) { return hit; }
  if (canon.grow !== undefined && canon.grow !== 'chart') { throw new Error(`semtree-demo: a '${canon.grow}' skeleton came without its form (adoptForm)`); }
  const s: FormSpec = ONE_FORM;
  const f: CanonLayout['frame'] = canon.frame;
  const sl: ScaffoldLimb[] = scaffoldLimbs(canon, s.scaffold);
  const warp: (p: V3) => V3 = scaffoldMap(f, sl);
  const crown: (p: V3) => V3 = crownMap(f, s);
  const map = (p: V3): V3 => crown(warp(p));
  const scale: number = (s.width + s.tall) / 2;
  // the wood: a scratch layout the round 13 passes work on
  const out: DemoLayout = blankLayout('castle', canon, canon.leafSize * s.leaf * scale * LEAF_ON_SHELL);
  for (let i = 0; i <= 24; i++) { out.axis.push(map([0, f.cy + f.ry * (f.base + (1.4 - f.base) * (i / 24)) - f.ry * 0.4, 0])); }
  for (const l of canon.limbs) {
    // a mapped path, resampled denser so the map's curvature shows
    const dense: V3[] = [];
    const n: number = l.depth === 0 ? 12 : 6;
    for (let i = 0; i <= n; i++) { dense.push(tup(along(l.path, i / n).p)); }
    const g: number = l.depth === 0 ? s.girth : Math.sqrt(s.girth);
    out.limbs.push({ ref: l.ref, depth: l.depth, path: dense.map(map), r0: l.r0 * g * scale, r1: l.r1 * g * scale, flare: l.depth === 0 ? s.flare : 0, parent: l.parent, ...(l.axis === true ? { axis: true } : {}) });
  }
  // round 13: the bole's own bends eased (the crown map's warp left kinks
  // in it that the bark folded at), its foot and top held
  for (const b of out.limbs) {
    if (b.depth !== 0 || b.path.length < 4) { continue; }
    for (let it = 0; it < 8; it++) {
      const P: V3[] = b.path.map((q: V3): V3 => [q[0], q[1], q[2]]);
      for (let k = 1; k < P.length - 1; k++) { b.path[k] = [P[k][0] + 0.5 * ((P[k - 1][0] + P[k + 1][0]) / 2 - P[k][0]), P[k][1] + 0.5 * ((P[k - 1][1] + P[k + 1][1]) / 2 - P[k][1]), P[k][2] + 0.5 * ((P[k - 1][2] + P[k + 1][2]) / 2 - P[k][2])]; }
    }
  }
  crotchWood(out, s.crotch);
  leaderWood(out, canon, map);
  limbRadii(canon, out, canon.leafSize * 0.07 * scale * 1.4);
  jointWood(out);
  // every limb as thick as it carries, so all of them ease apart before
  // the twigs seat on them
  relaxLimbs(out.limbs, out.limbs.map((b: DemoLimb) => b.parent ?? -1), canon.leafSize * scale, 120);
  // round 17: the wood's own organic, self similar shape (shapeWood), on
  // the settled wood, then a short easing of any limbs its wander brought
  // together
  shapeWood(out);
  relaxLimbs(out.limbs, out.limbs.map((b: DemoLimb) => b.parent ?? -1), canon.leafSize * scale, 10, 2);
  smoothWood(out);
  aimDepartures(out);
  // (and a last short easing of what the aim brought together, each limb's
  // first piece held, so its departure stands)
  relaxLimbs(out.limbs, out.limbs.map((b: DemoLimb) => b.parent ?? -1), canon.leafSize * scale, 40, 2);
  for (const b of out.limbs) { if (b.depth > 0 && b.path.length >= 3) { b.path = easeKnees(b.path, KNEE_MAX, 24); } }
  // (round 18: the knee easing turns a thin limb's first piece, so the
  // deeper orders left wider again: aimed once more, and a short easing of
  // what that brought together, the first piece held)
  aimDepartures(out);
  relaxLimbs(out.limbs, out.limbs.map((b: DemoLimb) => b.parent ?? -1), canon.leafSize * scale, 30, 2);
  // (round 21: the last easing moves a parent's knees, and its children's
  // seats ride with them (reseatLimbs). No easing after it carried them,
  // and with limbs bent up to tufts at their own heights (the sway) a few
  // deeper limbs were left seated a radius off their parents)
  const seatT: number[] = out.limbs.map((b: DemoLimb): number => (b.parent === undefined || b.parent < 0 ? 0 : nearestT(out.limbs[b.parent].path, vec(b.path[0]), 0, 1)));
  for (const b of out.limbs) { if (b.depth > 0 && b.path.length >= 3) { b.path = easeKnees(b.path, KNEE_MAX, 4); } }
  reseatLimbs(out.limbs, seatT);
  // (round 18: the passes since the radii slid seats along their parents,
  // some onto a stretch already narrowed by the hand off below: each child
  // is capped again to its parent where it now leaves it)
  capKids(out, canon.leafSize * 0.07 * scale * 1.4 * 0.8);
  trimLimbs(out, canon);
  if (isSprout(canon)) { sproutWood(out); }
  // the anchors: each blade at its mapped place on the shell, its lobes
  // bulged and swelled on the form's own seed
  const sh: Shell = { rh: f.r, rv: f.ry, cy: f.cy };
  const eps: number = canon.leafSize * 0.25;
  const mapDir = (p: V3, d: V3, fallback: THREE.Vector3): THREE.Vector3 => {
    const a: THREE.Vector3 = vec(map(p));
    const b: THREE.Vector3 = vec(map([p[0] + d[0] * eps, p[1] + d[1] * eps, p[2] + d[2] * eps]));
    const v: THREE.Vector3 = b.sub(a);
    return v.lengthSq() > 1e-12 ? v.normalize() : fallback.clone();
  };
  const anchors: V3[] = [], nrm: V3[] = [], down: V3[] = [];
  // round 18: the leaf cell as a share of the crown's reach (the clumps' scale)
  const cellShare: number = canon.leafSize / Math.max(1e-6, f.r);
  for (const lf of canon.leaves) {
    const out: number = lf.bump * s.lobe + s.rough * swell(FORM_SEED, lf.th, lf.u) + clumpAt(lf.th, lf.u, cellShare);
    // (round 19: a recessed leaf is mapped where it would sit unrecessed,
    // then drawn in by its rho toward the crown's mapped centre: the map's
    // sphere pull, point by point, would push it back out to the shell.
    // With no recess this is the map exactly, so a large garden is unchanged)
    const rho: number = lf.rho ?? 1;
    const p0: V3 = tup(shellPoint(sh, lf.th, lf.u, out));
    const N: THREE.Vector3 = mapDir(p0, lf.n, UP);
    const A: THREE.Vector3 = mapDir(p0, lf.al, DOWN);
    A.addScaledVector(N, -A.dot(N));
    if (A.lengthSq() < 1e-9) { A.copy(basisAround(N)[0]); }
    A.normalize();
    const at: V3 = map(p0);
    if (rho < 1) { const mc: V3 = map([0, sh.cy, 0]); for (let k = 0; k < 3; k++) { at[k] = mc[k] + (at[k] - mc[k]) * rho; } }
    anchors.push(at); nrm.push(tup(N)); down.push(tup(A));
  }
  // THE PICK GUARANTEE (round 9), made once for every theme: the anchors
  // themselves ease apart where no home orbit can pick a leaf (a probe of
  // bare blades: no stem, no card, the anchor is the blade)
  const probe: DemoLayout = { ...out, leaves: canon.leaves.map((lf: CanonLeaf, i: number): DemoLeafRow => ({
    ref: lf.ref, tag: lf.tag, cat: lf.cat, twig: lf.twig, pos: [...anchors[i]] as V3, fwd: [0, 0, 1], up: [0, 1, 0], nrm: nrm[i], size: 0, age: lf.age, words: lf.words,
  })) };
  separateForPick(probe, canon, out.leafSize, 0);
  const base: FormBase = {
    limbs: out.limbs, axis: out.axis, scale, leafSize: out.leafSize,
    anchors: probe.leaves.map((r: DemoLeafRow) => r.pos), nrm, down, scaffold: sl, map,
    roots: formRoots(out.limbs.find((b: DemoLimb) => b.depth === 0) as DemoLimb, FORM_SEED, 1, growthOf(canon.notes, canon.tags).age),
  };
  FORM_C.set(canon, base);
  return base;
}

/** an empty layout of a theme, the form's size */
function blankLayout(theme: DemoTheme, canon: CanonLayout, leafSize: number): DemoLayout {
  return {
    theme, limbs: [], twigs: [], leaves: [], notes: canon.notes, tags: canon.tags, leafSize, stem: 0,
    bark: 0, stripe: null, marker: 'sign', mass: 0, massShape: [0.5, 0.4, 0.5], massColor: null,
    wire: 0, shari: 0, nebari: 0, hangTags: false, twigGreen: 0, axis: [], roots: [], barkKind: 'plain',
  };
}

/** how far a posture may carry a blade off its anchor, in leaf cells, at
    full droop or full lean (well inside ANCHOR_TOL) */
export const POSTURE_SHIFT: number = 0.1;
/** the sea wind a leaning posture streams downwind with: across the home
    view, so the lean reads from the front */
export const WIND_THETA: number = FRONT_THETA - Math.PI / 2;

/** THE ONE FORM STYLED (round 14): the form's own wood, every note's leaf
    at its anchor, posed and sized as the theme says, the twigs grown out
    to them, the theme's ornaments hung on the wood. `leaf` overrides the
    theme's (its stem sets where the leaf card hangs from its anchor) */
export function themeLayout(canon: CanonLayout, theme: DemoTheme, leaf?: DemoLeaf): DemoLayout {
  const st: ThemeStyle = themeStyle(theme);
  const lf0: DemoLeaf = leaf ?? st.leaf;
  if (!DEMO_LEAVES.includes(lf0)) { throw new Error(`semtree-demo: unknown leaf '${String(lf0)}' (have: ${DEMO_LEAVES.join(', ')})`); }
  return styleForm(canon, theme, st, LEAF_STEM[lf0]);
}

/** ROUND 18, AGED WOOD: the girth the size model gives a tree of `age`
    raised to that of `aged` (GROWTH.girth), most at the trunk and less at
    each order out (a bonsai's hard taper: a stout bole, fine tips), never
    past RELAX_GIRTH, the thickest the clean wood was eased for */
function ageWood(limbs: DemoLimb[], age: number, aged: number): void {
  const ease = (a: number): number => a * a * (3 - 2 * a);
  const g = (a: number): number => GROWTH.girth[0] + (GROWTH.girth[1] - GROWTH.girth[0]) * ease(a);
  const k: number = Math.min(RELAX_GIRTH, g(aged) / g(age));
  for (const b of limbs) {
    const kb: number = Math.pow(k, Math.pow(0.55, b.depth));
    b.r0 *= kb; b.r1 *= kb;
    if (b.rr !== undefined) { b.rr = b.rr.map((r: number) => r * kb); }
  }
}

/** the one form dressed in a style spec (checked first). Exported for the
    anchor identity tests: a spec out of bounds fails loudly */
export function styleForm(canon: CanonLayout, theme: DemoTheme, st: ThemeStyle, stem: number): DemoLayout {
  checkStyle(st, theme);
  if (!(stem >= 0 && stem < 1)) { throw new Error(`semtree-demo: a leaf stem must be in [0, 1) leaf lengths (got ${stem})`); }
  const F: FormBase = formOf(canon);
  const out: DemoLayout = blankLayout(theme, canon, F.leafSize * st.leafScale);
  if (canon.grow !== undefined) { out.grow = canon.grow; }
  out.limbs = structuredClone(F.limbs);
  out.axis = F.axis.map((q: V3): V3 => [q[0], q[1], q[2]]);
  out.stem = stem;
  out.bark = st.bark; out.stripe = st.stripe; out.marker = st.marker;
  out.mass = st.mass; out.massShape = [...st.massShape] as V3; out.massColor = st.massColor ?? null;
  out.wire = st.wire ?? 0; out.shari = st.shari ?? 0; out.nebari = st.nebari ?? 0; out.hangTags = st.hangTags ?? false;
  // (a VIGOR shoot is a branch, so it wears the bark, only a little green)
  if (canon.grow === 'vigor') { out.stalks = true; }
  out.twigGreen = canon.grow === 'vigor' ? st.twigGreen * SHOOT_GREEN : st.twigGreen;
  out.barkKind = st.barkKind;
  out.cell = canon.leafSize;
  out.look = canon.leafBoost ?? 1;
  if (st.blocks !== undefined) { out.blocks = canon.leafSize * st.blocks; }
  // the roots are the form's; a bonsai shows them more, as its nebari
  // (round 18: an aged theme's wood reads old whatever the garden's size)
  const age: number = growthOf(canon.notes, canon.tags).age;
  if (st.aged !== undefined && st.aged > age && !isSprout(canon)) { out.aged = st.aged; ageWood(out.limbs, age, st.aged); }
  const woodAge: number = Math.max(age, st.aged ?? 0);
  out.roots = (st.nebari ?? 0) > 0 || woodAge > age ? formRoots(out.limbs.find((b: DemoLimb) => b.depth === 0) as DemoLimb, FORM_SEED, 1 + 0.35 * (st.nebari ?? 0), woodAge) : structuredClone(F.roots);
  if (st.massAcross !== undefined) { out.massAcross = st.massAcross; }
  if (st.massLevel === true) { out.massLevel = true; }
  if ((st.rings ?? 0) > 0) { out.rings = st.rings; }
  const W: THREE.Vector3 = new THREE.Vector3(Math.cos(WIND_THETA), 0, Math.sin(WIND_THETA));
  canon.leaves.forEach((lf: CanonLeaf, i: number) => {
    out.leaves.push(leafPose(lf, vec(F.anchors[i]), vec(F.nrm[i]), vec(F.down[i]), st, F, stem, W, canon.leafSize, canon.leafBoost ?? 1));
  });
  // twigs (round 10): from the seat, a gentle curve out to the strip and
  // along its leaves' stems, tapering (no straight rail, no hard bend)
  const rows: DemoLeafRow[][] = rowsByTwig(out.leaves, canon.twigs.length);
  canon.twigs.forEach((t: CanonTwig, k: number) => {
    const seat: THREE.Vector3 = seatOf(t, out, F.map);
    const lv: DemoLeafRow[] = rows[k];
    const r: number = canon.leafSize * 0.07 * F.scale;
    if (lv.length === 0) { out.twigs.push(twigOf(t.ref, [tup(seat), tup(seat.clone().add(new THREE.Vector3(0, canon.leafSize * 0.3, 0)))], r, 0.45, 0)); return; }
    if (canon.grow === 'vigor') {
      // (round 20: a VIGOR shoot is its own wood, straight to slightly
      // curved as it grew, its leaves out on their stalks to either side;
      // a twig run through the leaves would zigzag)
      // (and it is a branch of its own, its leaves' wood: thick as the pipe
      // model gives their count, never thinner than a twig)
      const D: THREE.Vector3 = vec(t.dir), P: V3[] = [];
      for (let i = 0; i <= 6; i++) { const s: number = (t.len * i) / 6; P.push(F.map(tup(vec(t.a).addScaledVector(D, s).add(new THREE.Vector3(0, (0.05 * s * s) / (canon.leafSize * 3), 0))))); }
      out.twigs.push(twigOf(t.ref, P, Math.max(r, r * SHOOT_GIRTH * Math.sqrt(lv.length)), 0.4, 0));
      return;
    }
    const nOut: THREE.Vector3 = lv.reduce((a: THREE.Vector3, g: DemoLeafRow) => a.add(vec(g.nrm)), new THREE.Vector3()).normalize();
    out.twigs.push(twigOf(t.ref, twigCurve(seat, spineOf(lv, lv[0].size * 0.12), nOut, canon.leafSize), r, 0.45, 0));
  });
  relaxTwigs(out.twigs, canon.leafSize);
  trimTwigs(out);
  if (isSprout(canon)) {
    // (round 19: the sprout, in every theme: green, smooth, straight twigs,
    // no roots, wire, jin, tags, tufts or prop roots)
    out.bark = SPROUT_GREEN; out.barkKind = 'smooth'; out.twigGreen = 0;
    out.wire = 0; out.shari = 0; out.nebari = 0; out.hangTags = false; out.mass = 0;
    out.roots = []; delete out.aged; delete out.rings;
    // (round 20: a VIGOR sprout already holds its leaves out on their stalks
    // up a straight shoot: only the dressing)
    if (canon.grow === 'vigor') { straightSprout(out, stem, canon.leafSize); return out; }
    out.twigs = out.twigs.map((t: DemoTwig): DemoTwig => { const p: V3[] = t.path ?? [t.a, t.b]; return twigOf(t.ref, [p[0], p[p.length - 1]], t.r, (t.r1 ?? t.r) / t.r, 0); });
    // its leaves rise up and out from the stem (SPROUT_RISE above the
    // level), each blade held on its anchor: the card turns about its blade
    const trunk: DemoLimb | undefined = out.limbs.find((b: DemoLimb) => b.depth === 0);
    const ax: V3 = trunk !== undefined ? trunk.path[0] : [0, 0, 0];
    const rise: number = (SPROUT_RISE * Math.PI) / 180;
    out.leaves = out.leaves.map((f: DemoLeafRow): DemoLeafRow => {
      const k: number = f.size * (0.55 + stem);
      const blade: THREE.Vector3 = vec(f.pos).addScaledVector(vec(f.fwd), k);
      const outH: THREE.Vector3 = new THREE.Vector3(blade.x - ax[0], 0, blade.z - ax[2]);
      if (outH.lengthSq() < 1e-9) { outH.set(vec(f.fwd).x, 0, vec(f.fwd).z); }
      if (outH.lengthSq() < 1e-9) { outH.set(1, 0, 0); }
      outH.normalize();
      const fwd: THREE.Vector3 = outH.clone().multiplyScalar(Math.cos(rise)).add(new THREE.Vector3(0, Math.sin(rise), 0)).normalize();
      const up: THREE.Vector3 = outH.clone().multiplyScalar(-Math.sin(rise)).add(new THREE.Vector3(0, Math.cos(rise), 0)).normalize();
      return { ...f, pos: tup(blade.clone().addScaledVector(fwd, -k)), fwd: tup(fwd), up: tup(up) };
    });
    // and each twig runs straight from its seat to its leaves' new stalks
    out.twigs = out.twigs.map((t: DemoTwig, i: number): DemoTwig => {
      const lv: DemoLeafRow[] = out.leaves.filter((f: DemoLeafRow) => f.twig === i);
      if (lv.length === 0) { return t; }
      const end: THREE.Vector3 = lv.reduce((a: THREE.Vector3, f: DemoLeafRow) => a.add(vec(f.pos)), new THREE.Vector3()).divideScalar(lv.length);
      return twigOf(t.ref, [t.a, tup(end)], t.r, (t.r1 ?? t.r) / t.r, 0);
    });
    straightSprout(out, stem, canon.leafSize);
    return out;
  }
  if ((st.props ?? 0) > 0) { out.props = propRoots(out, st.props as number, FORM_SEED); }
  return out;
}

/** THE BANYAN'S PROP ROOTS (round 12): aerial roots dropped from its limbs,
    thickened into pillars down to the ground. A root drops from a point on
    a limb, out from the trunk and inside the crown's rim, nearly plumb to
    y 0, and only where its whole fall is clear: of the trunk and every
    other limb, of the twigs and the leaves, and of the roots already
    dropped (spaced round the crown, the farthest first). So no root ever
    crosses the wood, and the crown's notes never sit on one */
function propRoots(out: DemoLayout, want: number, seed: number): DemoProp[] {
  if (!(Number.isInteger(want) && want > 0)) { throw new Error(`semtree-demo: prop roots need a whole positive count (got ${want})`); }
  const trunk: DemoLimb | undefined = out.limbs.find((b: DemoLimb) => b.depth === 0);
  if (trunk === undefined) { throw new Error('semtree-demo: prop roots need a trunk'); }
  const foot: V3 = trunk.path[0];
  const ls: number = out.leafSize;
  const rhoOf = (p: { x: number; z: number }): number => Math.hypot(p.x - foot[0], p.z - foot[2]);
  let rim: number = 0;
  for (const f of out.leaves) { rim = Math.max(rim, Math.hypot(f.pos[0] - foot[0], f.pos[2] - foot[2])); }
  // every piece of wood as segments with its radius (the trunk flared)
  interface Piece { a: V3; b: V3; r: number; limb: number }
  const wood: Piece[] = [];
  out.limbs.forEach((b: DemoLimb, i: number) => {
    const n: number = b.path.length - 1;
    for (let k = 1; k <= n; k++) {
      const sm: number = (k - 0.5) / n;
      const r: number = limbR(b, sm) * (b.flare > 0 ? flareAt(b.flare, (k - 1) / n) : 1);
      wood.push({ a: b.path[k - 1], b: b.path[k], r, limb: i });
    }
  });
  // (round 15: and the surface roots: a pillar never stands on one)
  for (const r of out.roots) { for (let k = 1; k < r.path.length; k++) { wood.push({ a: r.path[k - 1], b: r.path[k], r: r.rr[k - 1], limb: -1 }); } }
  // the twigs and leaves on a coarse grid over the ground plan: a fall only
  // meets what lies near its own column
  const cellW: number = ls * 4;
  const twigGrid: Map<string, Piece[]> = new Map(), leafGrid: Map<string, DemoLeafRow[]> = new Map();
  const put = <T>(grid: Map<string, T[]>, x0: number, z0: number, x1: number, z1: number, v: T): void => {
    for (let i = Math.floor((Math.min(x0, x1) - foot[0]) / cellW); i <= Math.floor((Math.max(x0, x1) - foot[0]) / cellW); i++) {
      for (let j = Math.floor((Math.min(z0, z1) - foot[2]) / cellW); j <= Math.floor((Math.max(z0, z1) - foot[2]) / cellW); j++) {
        const k: string = `${i},${j}`;
        const a: T[] | undefined = grid.get(k);
        if (a === undefined) { grid.set(k, [v]); } else { a.push(v); }
      }
    }
  };
  for (const t of out.twigs) {
    const P: V3[] = t.path ?? [t.a, t.b];
    for (let k = 1; k < P.length; k++) { put(twigGrid, P[k - 1][0], P[k - 1][2], P[k][0], P[k][2], { a: P[k - 1], b: P[k], r: Math.max(t.r, t.r1 ?? t.r), limb: -1 }); }
  }
  for (const f of out.leaves) { put(leafGrid, f.pos[0] - f.size * 1.6, f.pos[2] - f.size * 1.6, f.pos[0] + f.size * 1.6, f.pos[2] + f.size * 1.6, f); }
  const near = <T>(grid: Map<string, T[]>, x: number, z: number): T[] => {
    const out2: T[] = [];
    const i0: number = Math.floor((x - foot[0]) / cellW), j0: number = Math.floor((z - foot[2]) / cellW);
    for (let i = i0 - 1; i <= i0 + 1; i++) { for (let j = j0 - 1; j <= j0 + 1; j++) { for (const v of grid.get(`${i},${j}`) ?? []) { out2.push(v); } } }
    return out2;
  };
  interface Cand { host: number; top: THREE.Vector3; r0: number; r1: number; score: number }
  const cands: Cand[] = [];
  out.limbs.forEach((b: DemoLimb, i: number) => {
    if (b.depth < 1 || b.depth > 5) { return; }
    for (let k = 1; k <= 18; k++) {
      const t: number = k / 19;
      const P: THREE.Vector3 = along(b.path, t).p;
      const rho: number = rhoOf(P);
      // (round 15: out from just past the trunk's girth to near the rim,
      // so the grove fills the whole floor under the crown)
      if (rho < trunk.r0 * 1.9 + ls || rho > rim * 0.93 || P.y < ls * 4) { continue; }
      const hostR: number = limbR(b, t);
      // round 13: only a real limb drops a pillar, and a pillar is wood: as
      // thick as its limb or more, unevenly, thickening a good deal to its foot
      if (hostR < ls * 0.16) { continue; }
      const hv: number = hash01(seed, 0x9c0 + i * 32 + k);
      const r0: number = Math.min(trunk.r0 * 0.32, Math.max(ls * 0.25, hostR * (0.6 + 0.45 * hv)));
      const r1: number = r0 * (1.4 + 0.7 * hash01(seed, 0x9d0 + i * 32 + k));
      // the fall: from just under the limb to the ground
      const a: V3 = [P.x, P.y - hostR - r0, P.z], g: V3 = [P.x, 0, P.z];
      // (the twigs and leaves hang high, where the pillar is still slim: they
      // are cleared against its upper girth; the wood against its thickest)
      const rUp: number = r0 + (r1 - r0) * 0.35;
      const clear: boolean = wood.every((w: Piece) => w.limb === i || segmentGap(a, g, w.a, w.b).d > w.r + r1 + ls * 0.2)
        && near(twigGrid, P.x, P.z).every((w: Piece) => segmentGap(a, g, w.a, w.b).d > w.r + rUp + ls * 0.15)
        && near(leafGrid, P.x, P.z).every((f: DemoLeafRow) => f.pos[1] > a[1] + f.size || Math.hypot(f.pos[0] - P.x, f.pos[2] - P.z) > rUp + f.size * 1.4);
      if (!clear) { continue; }
      // the best fall from the mid crown out, low on a strong limb
      // (round 15: from the mid crown out to near its rim, so they stand
      // under the whole canopy, not only round the trunk)
      const mid: number = 1 - Math.abs(rho / rim - 0.62) * 1.2;
      cands.push({ host: i, top: P, r0, r1, score: mid + hostR / trunk.r0 + 0.25 * hash01(seed, 0x9a0 + cands.length) });
    }
  });
  const shapeOf = (c: Cand, j: number): DemoProp => {
    // ROUND 16: no two alike. A mature pillar's girth varies widely; a
    // young one (about a third) is thin; each LEANS a little its own way
    // and WAVERS as it falls (a young one more), its foot near under its top
    const h: number = hashU32(seed, 0x9b0 + j);
    const young: boolean = j % 3 === 2 || hash01(h, 5) < 0.12;
    const girth: number = young ? 0.3 + 0.25 * hash01(h, 6) : 0.75 + 0.6 * hash01(h, 6);
    const drop: number = c.top.y;
    const la: number = hash01(h, 1) * Math.PI * 2, lean: number = drop * (0.015 + 0.035 * hash01(h, 2));
    const wa: number = ls * (young ? 0.5 + 0.4 * hash01(h, 3) : 0.12 + 0.2 * hash01(h, 3)), ph: number = hash01(h, 4) * Math.PI * 2;
    const cyc: number = young ? 2.2 : 1.3;
    const path: V3[] = [];
    for (let k = 0; k <= 14; k++) {
      const t: number = k / 14;
      const w: number = Math.sin(Math.PI * t * cyc + ph) * Math.sin(Math.PI * t) * wa;
      path.push([c.top.x + Math.cos(la) * lean * t + Math.cos(la + 1.4) * w, drop * (1 - t), c.top.z + Math.sin(la) * lean * t + Math.sin(la + 1.4) * w]);
    }
    return { host: c.host, path, r0: c.r0 * girth, r1: c.r1 * girth * (young ? 0.9 : 1.1) };
  };
  // spaced round the crown: the best first, then the farthest from those
  // already dropped (feet at least a few leaves apart)
  // (round 15: a grove of them under the whole crown, closer set)
  // (round 18: the wood grew stouter, and the grove thinned to ten; its
  // pillars are a little slimmer (r0 above) and set a little closer)
  const gap: number = Math.max(ls * 2.2, rim * 0.08);
  // (round 18: each pillar leans and wavers its own way, so two whose tops
  // were spaced may still converge on the way down, or a foot come down on
  // a surface root: such a pillar is passed over for the next best)
  const surface: Array<{ a: V3; b: V3; r: number }> = [];
  for (const r of out.roots) { for (let k = 1; k < r.path.length; k++) { surface.push({ a: r.path[k - 1], b: r.path[k], r: r.rr[k - 1] }); } }
  // (each piece at its own girth: a pillar thickens from r0 to r1 at its foot)
  const rAt = (pr: DemoProp, k: number): number => pr.r0 + (pr.r1 - pr.r0) * (k / Math.max(1, pr.path.length - 1));
  const touches = (pr: DemoProp, kept: DemoProp[]): boolean => {
    for (let k = 1; k < pr.path.length; k++) {
      const rk: number = rAt(pr, k);
      if (surface.some((w) => segmentGap(pr.path[k - 1], pr.path[k], w.a, w.b).d < rk + w.r + ls * 0.2)) { return true; }
      for (const q of kept) {
        for (let j = 1; j < q.path.length; j++) {
          if (segmentGap(pr.path[k - 1], pr.path[k], q.path[j - 1], q.path[j]).d < rk + rAt(q, j) + ls * 0.2) { return true; }
        }
      }
    }
    return false;
  };
  const picked: Cand[] = [];
  const shaped: DemoProp[] = [];
  const left: Cand[] = [...cands].sort((p: Cand, q: Cand) => q.score - p.score);
  while (picked.length < want && left.length > 0) {
    let best: number = -1, bd: number = -Infinity;
    left.forEach((c: Cand, j: number) => {
      const d: number = picked.length === 0 ? c.score : Math.min(...picked.map((p: Cand) => Math.hypot(p.top.x - c.top.x, p.top.z - c.top.z))) + c.score * ls;
      if (d > bd) { bd = d; best = j; }
    });
    const c: Cand = left.splice(best, 1)[0];
    if (picked.some((p: Cand) => Math.hypot(p.top.x - c.top.x, p.top.z - c.top.z) < gap + p.r1 + c.r1)) { continue; }
    const pr: DemoProp = shapeOf(c, picked.length);
    if (touches(pr, shaped)) { continue; }
    picked.push(c);
    shaped.push(pr);
  }
  // round 13: a few young AERIAL roots still hanging, thin, part way down,
  // from clear falls no pillar took (far from every pillar)
  out.aerial = [];
  for (const c of cands) {
    if (out.aerial.length >= AERIAL) { break; }
    if (picked.includes(c) || picked.some((p: Cand) => Math.hypot(p.top.x - c.top.x, p.top.z - c.top.z) < gap * 0.6 + p.r1)) { continue; }
    if (out.aerial.some((q: DemoProp) => Math.hypot(q.path[0][0] - c.top.x, q.path[0][2] - c.top.z) < gap * 0.5)) { continue; }
    const fall: number = c.top.y * (0.35 + 0.45 * hash01(seed, 0x9e0 + out.aerial.length));
    const rr: number = ls * (0.07 + 0.06 * hash01(seed, 0x9f0 + out.aerial.length));
    // (round 16: a young root wavers as it hangs)
    const ha: number = hashU32(seed, 0x9f8 + out.aerial.length);
    const wa: number = ls * (0.3 + 0.4 * hash01(ha, 1)), ph: number = hash01(ha, 2) * Math.PI * 2;
    out.aerial.push({ host: c.host, path: Array.from({ length: 9 }, (_: unknown, k: number): V3 => { const s: number = k / 8; return [c.top.x + wa * Math.sin(s * Math.PI * 2.4 + ph) * s, c.top.y - fall * s, c.top.z + wa * Math.cos(s * Math.PI * 1.7 + ph) * s]; }), r0: rr, r1: rr * 0.3 });
  }
  return shaped;
}

/** round 9: on the shell a leaf is a cell wide, so the form's leaf scale
    (tuned when leaves crowded twigs inside the crown) comes down by this */
const LEAF_ON_SHELL: number = 0.75;

/** a leaf's pose (round 14): its blade middle lands on its ANCHOR (moved
    at most POSTURE_SHIFT cells by the posture), its stem reaching back
    toward its twig. N the crown's outward normal, A the way down its strip.
    The spray: down and out along the strip, alternating sides, the face
    turned out to the open air; a theme's posture then droops it toward
    the ground (a weeping hint) or streams it downwind (W), about its anchor */
function leafPose(lf: CanonLeaf, B: THREE.Vector3, N: THREE.Vector3, A: THREE.Vector3, st: ThemeStyle, F: FormBase, stem: number, W: THREE.Vector3, cell: number, boost: number = 1): DemoLeafRow {
  const h: number = hashString(lf.ref);
  const size: number = combed(lf) * ONE_FORM.leaf * F.scale * LEAF_ON_SHELL * st.leafScale * boost;
  const Sd: THREE.Vector3 = new THREE.Vector3().crossVectors(N, A).normalize();
  // (round 18: the chart's side runs against Sd, so a leaf's own side out
  // from its twig is -side: before, nine leaves in ten reached back across
  // their twig, their stems' ends out on the far side)
  const sgn: number = -lf.side;
  // (a lone upright leaf carries on up its stem, a breath to its side)
  const fwd: THREE.Vector3 = lf.upright === true
    ? A.clone().addScaledVector(Sd, sgn * 0.18).addScaledVector(N, 0.12).normalize()
    : A.clone().multiplyScalar(0.45).addScaledVector(Sd, sgn * 0.75).addScaledVector(N, 0.5).normalize();
  const want: THREE.Vector3 = N.clone().addScaledVector(UP, st.leafLift * 0.6);
  const d: number = st.posture.droop, l: number = st.posture.lean;
  if (d > 0) {
    // a hanging spray: the leaf falls from its stem, still a little out and
    // to its own side, its face turned out to the air
    const hang: THREE.Vector3 = DOWN.clone().multiplyScalar(0.8).addScaledVector(N, 0.35).addScaledVector(Sd, sgn * 0.3).normalize();
    fwd.lerp(hang, d * 0.85).normalize();
    want.lerp(N, d);
  }
  if (l > 0) {
    // downwind: the wind's part along the crown leans the spray hardest,
    // a little of it into or out of the crown
    const w: THREE.Vector3 = W.clone().addScaledVector(N, -W.dot(N) * 0.5);
    fwd.addScaledVector(w, l * 1.8).normalize();
  }
  const o: { fwd: THREE.Vector3; up: THREE.Vector3; k: number } = organicPose(fwd, want, N, h, st.vary);
  const blade: THREE.Vector3 = B.clone().addScaledVector(DOWN, d * POSTURE_SHIFT * cell).addScaledVector(W, l * POSTURE_SHIFT * cell);
  // the blade's middle sits 0.55 of the card out from the stem's end
  const pos: THREE.Vector3 = blade.addScaledVector(o.fwd, -size * o.k * (0.55 + stem));
  return {
    ref: lf.ref, tag: lf.tag, cat: lf.cat, twig: lf.twig, pos: tup(pos), fwd: tup(o.fwd), up: tup(o.up), nrm: tup(N),
    size: size * o.k, age: lf.age, words: lf.words,
  };
}

/** COMBED SIZES (round 6): a note's length still shows, but in a quiet
    range (0.9 .. 1.1 of the tree's leaf, from leafScaleFor's 0.72 .. 1.32),
    so a twig's leaves read as one even row */
export function combedScale(words: number): number {
  return 0.9 + 0.2 * ((leafScaleFor(words) - 0.72) / 0.6);
}
const combed = (lf: CanonLeaf): number => (lf.size / leafScaleFor(lf.words)) * combedScale(lf.words);

/** a twig's seat: on its limb as the species drew it, where the canonical
    twig sat (else the canonical seat, mapped). Given `near` (a shaped
    crown's strip), the point of the limb's outer part nearest it, so the
    twig takes the short way out to where its leaves now lie */
function seatOf(t: CanonTwig, out: DemoLayout, map: (p: V3) => V3, near: THREE.Vector3 | null = null): THREE.Vector3 {
  const l: DemoLimb | undefined = t.limb >= 0 ? out.limbs[t.limb] : undefined;
  if (l === undefined) { return vec(map(t.a)); }
  // (round 18: a limb trimmed to its last seat kept `kept` of its length)
  const at: number = Math.min(1, t.t / (l.kept ?? 1));
  return along(l.path, near === null ? at : nearestT(l.path, near, Math.min(at, 0.4), 1)).p;
}


/** ROUND 18, CLUMPS: a mature crown is no combed shell of even rows; its
    leaves gather in clumps with gaps between (small-world's leafball
    clusters, Florasynth's shaded shoots shed). A seeded smooth noise over
    the crown's directions (value noise, two octaves) bulges each anchor out
    of the shell or sinks it in, at the scale of a few leaf cells (CLUMP.cells
    across a clump) and a broader one, by up to CLUMP.depth cells; so rows
    of twigs wave in and out and the silhouette breaks into lobes. Its
    scale is in leaf cells (`cell`, a share of the reach): a sapling's few
    leaves barely move, a large crown's thousands clump. A function of the
    address and the size alone, the same in every theme */
export const CLUMP: { cells: number; depth: number; broad: number } = { cells: 6, depth: 1.6, broad: 0.05 };
function valueNoise3(x: number, y: number, z: number, seed: number): number {
  const xi: number = Math.floor(x), yi: number = Math.floor(y), zi: number = Math.floor(z);
  const fx: number = x - xi, fy: number = y - yi, fz: number = z - zi;
  const sm = (t: number): number => t * t * (3 - 2 * t);
  const ux: number = sm(fx), uy: number = sm(fy), uz: number = sm(fz);
  const h = (i: number, j: number, k: number): number => hash01(hashU32(hashU32(seed, (xi + i) | 0), hashU32((yi + j) | 0, (zi + k) | 0)), 7) * 2 - 1;
  const lx = (j: number, k: number): number => h(0, j, k) + (h(1, j, k) - h(0, j, k)) * ux;
  const ly = (k: number): number => lx(0, k) + (lx(1, k) - lx(0, k)) * uy;
  return ly(0) + (ly(1) - ly(0)) * uz;
}
function clumpAt(th: number, u: number, cell: number): number {
  const sp: number = Math.sqrt(Math.max(0, 1 - u * u));
  const d: [number, number, number] = [sp * Math.cos(th), u, sp * Math.sin(th)];
  // fine: a clump about CLUMP.cells leaf cells across, by up to CLUMP.depth cells
  const kf: number = 1 / Math.max(1e-6, CLUMP.cells * cell);
  const fine: number = valueNoise3(d[0] * kf, d[1] * kf, d[2] * kf, FORM_SEED ^ 0xc1);
  // broad: a few lobes round the crown
  const broad: number = valueNoise3(d[0] * 1.6 + 7.1, d[1] * 1.6, d[2] * 1.6, FORM_SEED ^ 0xc2);
  // (only where the cells are small: a crown of few leaves keeps its shape)
  const fade: number = smoothstep(0.08, 0.04, cell);
  return fade * (CLUMP.depth * cell * fine + CLUMP.broad * broad);
}

/** a seeded smooth swell over the crown chart, about -1 .. 1: a few broad
    lobes that read as an irregular crown (a function of the address alone,
    so it holds as notes arrive) */
function swell(seed: number, th: number, u: number): number {
  let v: number = 0;
  const waves: Array<[number, number, number]> = [[2, 1.3, 0.5], [3, 2.1, 0.32], [5, 3.4, 0.18]];
  waves.forEach(([n, m, a]: [number, number, number], k: number) => {
    v += a * Math.sin(n * th + hash01(seed, 0x51 + k) * Math.PI * 2) * Math.cos(m * u * Math.PI + hash01(seed, 0x61 + k) * Math.PI * 2);
  });
  return v;
}

/** a smooth curve through control points, evenly spaced, a piece about
    every `step` of its length (5 to `most` points), so a bend is spread over
    several pieces (a centripetal Catmull Rom: no loops or cusps) */
function smoothPath(ctrl: THREE.Vector3[], step: number, most = 8): V3[] {
  const pts: THREE.Vector3[] = [ctrl[0]];
  for (const c of ctrl.slice(1)) { if (c.distanceTo(pts[pts.length - 1]) > 1e-6) { pts.push(c); } }
  if (pts.length < 2) { return [tup(ctrl[0]), tup(ctrl[0].clone().add(new THREE.Vector3(0, 1e-3, 0)))]; }
  let len: number = 0;
  for (let k = 1; k < pts.length; k++) { len += pts[k].distanceTo(pts[k - 1]); }
  const n: number = Math.max(5, Math.min(most, Math.round(len / Math.max(1e-6, step)) + 1));
  if (pts.length === 2) { return Array.from({ length: n }, (_: unknown, k: number) => tup(pts[0].clone().lerp(pts[1], k / (n - 1)))); }
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal').getSpacedPoints(n - 1).map(tup);
}

/** ORGANIC LEAVES (round 10): a leaf's own seeded turn about the crown's
    normal, a droop, a roll and a size within a few percent, so a twig
    stops reading as a row of tiles. Its BLADE stays at its address: the
    caller seats the stem behind the blade along the turned heading */
function organicPose(fwd: THREE.Vector3, want: THREE.Vector3, N: THREE.Vector3, h: number, vary: number): { fwd: THREE.Vector3; up: THREE.Vector3; k: number } {
  fwd.applyAxisAngle(N, (hash01(h, 11) - 0.5) * 0.5 * vary);
  fwd.addScaledVector(DOWN, hash01(h, 12) * 0.22 * vary).addScaledVector(UP, (hash01(h, 8) - 0.5) * 0.06).normalize();
  const up: THREE.Vector3 = faceOf(fwd, want, (hash01(h, 7) - 0.5) * (0.15 + 0.5 * vary));
  return { fwd, up, k: 1 + (hash01(h, 13) - 0.5) * 0.1 * vary };
}

/** a twig's spine down its strip's middle, just under the leaves' stems:
    from the first pair's middle to the last pair's, through the middle of
    them all (the leaves alternate sides of it, so it never zigzags) */
function spineOf(rows: DemoLeafRow[], under: number): THREE.Vector3[] {
  const P: THREE.Vector3[] = rows.map((f: DemoLeafRow) => vec(f.pos).addScaledVector(vec(f.nrm), -under));
  if (P.length < 3) { return P; }
  const mean = (ps: THREE.Vector3[]): THREE.Vector3 => ps.reduce((a: THREE.Vector3, b: THREE.Vector3) => a.add(b), new THREE.Vector3()).divideScalar(ps.length);
  const a: THREE.Vector3 = mean(P.slice(0, 2)), b: THREE.Vector3 = mean(P.slice(-2)), m: THREE.Vector3 = mean(P);
  // the middle point bows toward the leaves' mean, half way
  const mid: THREE.Vector3 = a.clone().lerp(b, 0.5).lerp(m, 0.5);
  return [a, mid, b];
}

/** a twig from its seat out to its spine: a gentle bow away from the
    crown's inside, arriving in line with the spine, then along it */
function twigCurve(seat: THREE.Vector3, spine0: THREE.Vector3[], nOut: THREE.Vector3, cell: number): V3[] {
  // the twig enters its strip at the end nearer its seat (never a U turn)
  const spine: THREE.Vector3[] = spine0.length > 1 && seat.distanceTo(spine0[spine0.length - 1]) < seat.distanceTo(spine0[0]) ? [...spine0].reverse() : spine0;
  const s0: THREE.Vector3 = spine[0];
  const dir: THREE.Vector3 = spine.length > 1 ? spine[spine.length - 1].clone().sub(s0) : s0.clone().sub(seat);
  if (dir.lengthSq() < 1e-9) { dir.copy(nOut); }
  dir.normalize();
  const dist: number = seat.distanceTo(s0);
  const ctrl: THREE.Vector3[] = [seat];
  if (dist > cell * 0.6) {
    // the way out: a quadratic arc from the seat whose last leg already
    // runs along the strip (its corner set back along it), so the turn
    // from the limb's way to the strip's is spread over the whole reach
    // and arrives in line, never as a knee at the strip
    const C: THREE.Vector3 = s0.clone().addScaledVector(dir, -Math.min(cell * 3, Math.max(cell * 0.5, dist * 0.5))).addScaledVector(UP, dist * 0.04);
    for (let k = 1; k < 6; k++) {
      const t: number = k / 6;
      ctrl.push(seat.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(C, 2 * t * (1 - t)).addScaledVector(s0, t * t));
    }
  }
  ctrl.push(...spine);
  ctrl.push(spine[spine.length - 1].clone().addScaledVector(dir, cell * 0.25));
  return smoothPath(ctrl, cell * 0.9);
}

/** ROUND 12: a path's sharp corners eased: an inner point where the path
    turns more than `maxDeg` slides toward its neighbours' middle, a few
    rounds, its ends held (a willow strand that climbs over its crest and
    falls away rounds the crest instead of kinking there) */
export function easeKnees(path: V3[], maxDeg: number, rounds: number = 12): V3[] {
  if (!(maxDeg > 0 && maxDeg < 180)) { throw new Error(`semtree-demo: easeKnees needs a knee bound in (0, 180) degrees, not ${maxDeg}`); }
  if (path.length < 2 || !path.every(finite3)) { throw new Error('semtree-demo: easeKnees needs a finite path of two points or more'); }
  const P: V3[] = path.map((q: V3): V3 => [q[0], q[1], q[2]]);
  const cosMax: number = Math.cos((maxDeg * Math.PI) / 180);
  for (let r = 0; r < rounds; r++) {
    let moved: boolean = false;
    for (let k = 1; k < P.length - 1; k++) {
      const a: V3 = P[k - 1], b: V3 = P[k], c: V3 = P[k + 1];
      const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: V3 = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
      const lu: number = Math.hypot(u[0], u[1], u[2]), lv: number = Math.hypot(v[0], v[1], v[2]);
      if (lu < 1e-9 || lv < 1e-9) { continue; }
      if ((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (lu * lv) >= cosMax) { continue; }
      P[k] = [b[0] + 0.5 * ((a[0] + c[0]) / 2 - b[0]), b[1] + 0.5 * ((a[1] + c[1]) / 2 - b[1]), b[2] + 0.5 * ((a[2] + c[2]) / 2 - b[2])];
      moved = true;
    }
    if (!moved) { break; }
  }
  return P;
}

/** round 21: each child limb carried whole onto its parent where it was
    seated (`seatT`, its seat's share along the parent before the parent
    moved), parents before children, so a pass that bends a parent's
    knees leaves no seat hanging off it */
function reseatLimbs(limbs: DemoLimb[], seatT: number[]): void {
  if (seatT.length !== limbs.length) { throw new Error(`semtree-demo: reseatLimbs needs a seat per limb (${seatT.length} vs ${limbs.length})`); }
  const order: number[] = limbs.map((_b: DemoLimb, i: number) => i).sort((a: number, b: number) => limbs[a].depth - limbs[b].depth || a - b);
  for (const i of order) {
    const b: DemoLimb = limbs[i];
    const p: number = b.parent ?? -1;
    if (p < 0) { continue; }
    const to: THREE.Vector3 = along(limbs[p].path, seatT[i]).p;
    const d: V3 = [to.x - b.path[0][0], to.y - b.path[0][1], to.z - b.path[0][2]];
    if (Math.hypot(d[0], d[1], d[2]) < 1e-9) { continue; }
    b.path = b.path.map((q: V3): V3 => [q[0] + d[0], q[1] + d[1], q[2] + d[2]]);
  }
}

/** points along a cubic Bezier, its ends left out (`n` inner points) */
function cubicPts(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, n: number): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (let k = 1; k <= n; k++) {
    const t: number = k / (n + 1), u: number = 1 - t;
    out.push(a.clone().multiplyScalar(u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t));
  }
  return out;
}

/** a twig dressed from its path: endpoints, span, taper */
function twigOf(ref: string, path: V3[], r: number, taper: number, sag: number): DemoTwig {
  let span: number = 0;
  for (let k = 1; k < path.length; k++) { span += Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1], path[k][2] - path[k - 1][2]); }
  return { ref, a: path[0], b: path[path.length - 1], r, r1: r * taper, sag, span: Math.max(1e-3, span), path };
}

/** ROUND 18, NO BARE TIPS: each twig ends TWIG_TIP leaves past the
    farthest of its own leaves' stems along it, never running on bare (its
    radii and the leaves' anchors untouched) */
const TWIG_TIP: number = 0.3;
function trimTwigs(out: DemoLayout): void {
  const far: number[] = out.twigs.map((): number => -1);
  for (const f of out.leaves) {
    const t: DemoTwig = out.twigs[f.twig];
    if (t.path === undefined) { continue; }
    far[f.twig] = Math.max(far[f.twig], nearestT(t.path, vec(f.pos), 0, 1));
  }
  out.twigs.forEach((t: DemoTwig, i: number) => {
    if (t.path === undefined || far[i] < 0) { return; }
    const end: number = Math.min(1, far[i] + (TWIG_TIP * out.leafSize) / Math.max(1e-6, t.span));
    if (end >= 0.999) { return; }
    const n: number = Math.max(2, t.path.length - 1);
    const old: V3[] = t.path;
    const cut: V3[] = Array.from({ length: n + 1 }, (_: unknown, k: number): V3 => tup(along(old, (end * k) / n).p));
    out.twigs[i] = twigOf(t.ref, cut, t.r, (t.r1 ?? t.r) / t.r, t.sag);
  });
}

/** ROUND 19, THE SPROUT: a garden of fewer than SPROUT_NOTES notes is a
    green sprout, not a tiny tree (the user's call): its stem stands plumb
    and every shoot runs dead straight from its seat to its end, no bend
    anywhere; styleForm dresses it green and smooth with no roots, wire,
    tags or tufts, its twigs straight too */
export const SPROUT_NOTES: number = 10;
const isSprout = (canon: CanonLayout): boolean => canon.notes < SPROUT_NOTES;
function sproutWood(out: DemoLayout): void {
  const olds: V3[][] = out.limbs.map((b: DemoLimb): V3[] => b.path.map((q: V3): V3 => [q[0], q[1], q[2]]));
  const kidsOf: number[] = out.limbs.map((): number => 0);
  for (const b of out.limbs) { if (b.parent !== undefined && b.parent >= 0) { kidsOf[b.parent]++; } }
  out.limbs.forEach((b: DemoLimb) => {
    const n: number = b.path.length - 1;
    const E: V3 = b.path[n];
    let S: V3 = b.path[0];
    if (b.depth === 0) {
      // the stem: plumb over its foot, to its own top's height
      const top: V3 = [S[0], E[1], S[2]];
      b.path = b.path.map((_q: V3, k: number): V3 => [S[0] + (top[0] - S[0]) * (k / n), S[1] + (top[1] - S[1]) * (k / n), S[2] + (top[2] - S[2]) * (k / n)]);
      return;
    }
    // a shoot: re-seated where its parent, straightened, now passes its old
    // seat; a first shoot leaves from the stem's TIP, where a sprout's
    // leaves are (from low on the stem it ran up beside it, or through it)
    const p: number = b.parent ?? -1;
    if (p >= 0) { S = b.depth === 1 ? out.limbs[p].path[out.limbs[p].path.length - 1] : tup(along(out.limbs[p].path, nearestT(olds[p], vec(b.path[0]), 0, 1)).p); }
    // (round 22: a parent's ONLY limb child carries the parent straight on
    // from its tip, as far along that line as its old end reached: one
    // child per file, five deep, is one straight shoot, not a zigzag of
    // five sticks, and no taller than the bent chain was)
    if (p >= 0 && kidsOf[p] === 1) {
      const pp: V3[] = out.limbs[p].path;
      const T: V3 = pp[pp.length - 1], D: THREE.Vector3 = vec(T).sub(vec(pp[0]));
      if (D.lengthSq() > 1e-12) { D.normalize(); }
      const L: number = Math.max(out.leafSize * 0.3, vec(E).sub(vec(T)).dot(D));
      if (D.lengthSq() > 1e-12 && L > 0) {
        b.path = b.path.map((_q: V3, k: number): V3 => [T[0] + D.x * L * (k / n), T[1] + D.y * L * (k / n), T[2] + D.z * L * (k / n)]);
        return;
      }
    }
    b.path = b.path.map((_q: V3, k: number): V3 => [S[0] + (E[0] - S[0]) * (k / n), S[1] + (E[1] - S[1]) * (k / n), S[2] + (E[2] - S[2]) * (k / n)]);
  });
}

/** ROUND 21, A STRAIGHT SPROUT (the user's call: "keep it straight"): a
    sprout's leaf runs straight out from its seat on its shoot, stalk, stem
    and blade on one line, the blade's middle kept on its anchor; before,
    the stalk left the shoot at its nearest point, square to it, and the
    blade turned up from the stalk's end, a bend at each end. The seat
    drops down the shoot so the stalk rises SPROUT_STALK_RISE off square.
    A lone note's leaf carries its shoot straight on up from the tip */
const SPROUT_STALK_RISE: number = 35;
function straightSprout(out: DemoLayout, stem: number, cell: number): void {
  out.stalks = true;
  const pathOf = (t: DemoTwig): V3[] => t.path ?? [t.a, t.b];
  if (out.leaves.length === 1) {
    const f: DemoLeafRow = out.leaves[0];
    const t: DemoTwig = out.twigs[f.twig];
    const p: V3[] = pathOf(t);
    // (its blade's middle stays at its anchor's height, so the frame still
    // holds it: the stem stands plumb up to under it, the twig its last
    // stretch; a chart sprout's twig ran back down the stem to the leaf)
    const midY: number = f.pos[1] + f.fwd[1] * f.size * (0.55 + stem);
    const trunk: DemoLimb | undefined = out.limbs.find((l: DemoLimb) => l.depth === 0);
    const tipY: number = midY - f.size * (0.55 + stem);
    const stub: number = Math.max(cell * 0.3, vec(p[p.length - 1]).y - p[0][1]);
    if (trunk !== undefined && out.limbs.length === 1 && tipY - stub > trunk.path[0][1] + cell) {
      const S: V3 = trunk.path[0], top: number = tipY - stub, n: number = trunk.path.length - 1;
      trunk.path = trunk.path.map((_q: V3, k: number): V3 => [S[0], S[1] + ((top - S[1]) * k) / n, S[2]]);
    }
    const lone: boolean = trunk !== undefined && out.limbs.length === 1;
    const top: THREE.Vector3 = lone ? vec((trunk as DemoLimb).path[(trunk as DemoLimb).path.length - 1]) : vec(p[0]);
    const tip: THREE.Vector3 = top.clone().addScaledVector(UP, stub);
    // (the twig takes over a fifth of the way down the stem, over the
    // stem's own tapered point, so the wood runs on into the leaf unbroken)
    const a: THREE.Vector3 = lone ? along((trunk as DemoLimb).path, 0.8).p : top;
    // (the stem narrows only to its leaf's stalk, never to a point under it)
    const stalk: number = Math.max(f.size * 0.022, 0.3);
    out.twigs[f.twig] = twigOf(t.ref, [tup(a), tup(tip)], t.r, Math.min(1, Math.max((t.r1 ?? t.r) / t.r, stalk / t.r)), 0);
    const front: THREE.Vector3 = new THREE.Vector3(Math.cos(FRONT_THETA), 0, Math.sin(FRONT_THETA));
    out.leaves[0] = { ...f, pos: tup(tip), fwd: [0, 1, 0], up: tup(faceOf(UP.clone(), front, 0)), seat: tup(tip) };
    return;
  }
  // (a twig that ran back down its wood to its leaves, as a chart sprout's
  // did, becomes that wood's own tip, and its leaves sit along the wood:
  // the limb its seat is on)
  const woodOf = (p: V3): V3[] | null => {
    let best: V3[] | null = null, bd: number = Infinity;
    for (const l of out.limbs) { const d: number = along(l.path, nearestT(l.path, vec(p), 0, 1)).p.distanceTo(vec(p)); if (d < bd) { bd = d; best = l.path; } }
    return best;
  };
  const wood: (V3[] | null)[] = out.twigs.map((t: DemoTwig): V3[] | null => {
    const p: V3[] = pathOf(t);
    return p[p.length - 1][1] < p[0][1] ? woodOf(p[0]) : null;
  });
  const onStem: boolean[] = wood.map((w: V3[] | null): boolean => w !== null);
  out.twigs = out.twigs.map((t: DemoTwig, i: number): DemoTwig => {
    if (!onStem[i]) { return t; }
    const a: THREE.Vector3 = vec(pathOf(t)[0]);
    return twigOf(t.ref, [tup(a), tup(a.clone().addScaledVector(UP, cell * 0.3))], t.r, (t.r1 ?? t.r) / t.r, 0);
  });
  // (round 22, a chart sprout's SPRAY: twigs that leave one seat become one
  // stick carrying their wood's way on from it, up to the highest of their
  // leaves; the others stubs, and every one of their leaves' stalks seats
  // on the stick, so eight notes step round and up one stem)
  if (out.grow !== 'vigor') {
    const bySeat: Map<string, number[]> = new Map();
    out.twigs.forEach((t: DemoTwig, i: number) => { const k: string = pathOf(t)[0].map((v: number) => v.toFixed(3)).join(','); const a: number[] | undefined = bySeat.get(k); if (a === undefined) { bySeat.set(k, [i]); } else { a.push(i); } });
    for (const ids of bySeat.values()) {
      if (ids.length < 2) { continue; }
      const seat: THREE.Vector3 = vec(pathOf(out.twigs[ids[0]])[0]);
      const host: V3[] | null = woodOf(tup(seat));
      const D: THREE.Vector3 = host !== null && host.length >= 2 ? vec(host[host.length - 1]).sub(vec(host[host.length - 2])) : UP.clone();
      if (D.lengthSq() < 1e-12) { D.copy(UP); }
      D.normalize();
      let L: number = cell * 0.3;
      for (const f of out.leaves) { if (ids.includes(f.twig)) { L = Math.max(L, vec(f.pos).addScaledVector(vec(f.fwd), f.size * (0.55 + stem)).sub(seat).dot(D)); } }
      const stick: V3[] = [tup(seat), tup(seat.clone().addScaledVector(D, L))];
      ids.forEach((i: number, k: number) => {
        const t: DemoTwig = out.twigs[i];
        out.twigs[i] = twigOf(t.ref, k === 0 ? stick : [tup(seat), tup(seat.clone().addScaledVector(D, cell * 0.3))], t.r, (t.r1 ?? t.r) / t.r, 0);
        wood[i] = stick;
      });
    }
  }
  const lift: number = Math.tan((SPROUT_STALK_RISE * Math.PI) / 180);
  out.leaves = out.leaves.map((f: DemoLeafRow): DemoLeafRow => {
    const reach: number = f.size * (0.55 + stem);
    const mid: THREE.Vector3 = vec(f.pos).addScaledVector(vec(f.fwd), reach);
    const tp: V3[] = wood[f.twig] ?? pathOf(out.twigs[f.twig]);
    const t0: number = nearestT(tp, mid, 0, 1);
    const len: number = tp.slice(1).reduce((n: number, q: V3, k: number) => n + vec(q).distanceTo(vec(tp[k])), 0);
    const foot: THREE.Vector3 = along(tp, t0).p;
    const off: number = mid.distanceTo(foot);
    let seat: THREE.Vector3 = along(tp, len > 0 ? t0 - (off * lift) / len : t0).p;
    // (round 22: a blade nearer its wood than its own stem is long seats
    // its stalk further DOWN the wood instead, as far as keeps the stalk
    // its length, on the limb under the wood's foot if need be, so the
    // blade keeps its anchor in every theme: a spray's top leaves sit
    // close round the stem)
    if (mid.distanceTo(seat) < reach && len > 0) {
      // (the seat `reach` from the blade, down the wood from the blade's foot on it)
      const down = (path: V3[]): THREE.Vector3 => {
        const n: number = pathLength(path);
        const tf: number = nearestT(path, mid, 0, 1);
        const o: number = mid.distanceTo(along(path, tf).p);
        return along(path, n > 0 ? Math.max(0, tf - Math.sqrt(Math.max(0, reach * reach - o * o)) / n) : tf).p;
      };
      seat = down(tp);
      // (and on down the wood under it, the limb the stick stands on, then
      // its parent and its parent's, till the stalk fits)
      let on: V3[] = tp;
      for (let k = 0; k < 6 && mid.distanceTo(seat) < reach - 1e-6; k++) {
        const li: number = out.limbs.findIndex((l: DemoLimb) => l.path === on);
        const under: V3[] | null = li < 0 ? woodOf(on[0]) : (out.limbs[li].parent ?? -1) >= 0 ? out.limbs[out.limbs[li].parent as number].path : null;
        if (under === null || under === on) { break; }
        on = under;
        seat = down(on);
      }
    }
    const d: THREE.Vector3 = mid.clone().sub(seat);
    const L: number = d.length();
    if (L < 1e-6) { return { ...f, seat: tup(seat) }; }
    const fwd: THREE.Vector3 = d.divideScalar(L);
    // (a blade still nearer its seat than its own stem is long sits out on the seat)
    const pos: THREE.Vector3 = L >= reach - 1e-6 ? mid.clone().addScaledVector(fwd, -reach) : seat.clone();
    return { ...f, pos: tup(pos), fwd: tup(fwd), up: tup(faceOf(fwd, vec(f.up), 0)), seat: tup(seat) };
  });
}

/** ROUND 18, NO BARE LIMB ENDS: every limb, the trunk too, ends LIMB_TIP
    past the last thing seated on it (its last twig, its last child limb):
    a limb ran on bare to the end of its reach, and the trunk of a garden of
    a few loose notes rose on past their twigs as a thin whip. The path keeps
    its count of points and its radii are read again along the cut, so the
    taper ends where the wood now does; nothing seated on it moves (a twig's
    canonical share along it is read through `kept`, seatOf) */
const LIMB_TIP: number = 0.6;
function trimLimbs(out: DemoLayout, canon: CanonLayout): void {
  const last: number[] = out.limbs.map((): number => 0);
  const seat = (li: number, p: V3): void => {
    const b: DemoLimb | undefined = out.limbs[li];
    if (b !== undefined) { last[li] = Math.max(last[li], nearestT(b.path, vec(p), 0, 1)); }
  };
  // (in the one form, so every theme's wood is the same: a twig's seat is
  // its canonical share along its limb, as seatOf reads it)
  for (const t of canon.twigs) { if (t.limb >= 0 && t.limb < last.length) { last[t.limb] = Math.max(last[t.limb], t.t); } }
  out.limbs.forEach((b: DemoLimb) => { if (b.parent !== undefined && b.parent >= 0) { seat(b.parent, b.path[0]); } });
  out.limbs.forEach((b: DemoLimb, i: number) => {
    const L: number = pathLength(b.path);
    if (!(L > 0) || !(last[i] > 0)) { return; }
    const end: number = Math.min(1, last[i] + (LIMB_TIP * out.leafSize) / L);
    if (end >= 0.995) { return; }
    const n: number = b.path.length - 1;
    const old: DemoLimb = { ...b, path: b.path.map((q: V3): V3 => [q[0], q[1], q[2]]), rr: b.rr === undefined ? undefined : [...b.rr] };
    b.path = b.path.map((_q: V3, k: number): V3 => tup(along(old.path, (end * k) / n).p));
    // the radii, read along the cut (limbR takes its share by point index)
    const byIndex = (t: number): number => {
      // a length share along the old path, as an index share
      const lens: number[] = [0];
      for (let k = 1; k <= n; k++) { lens.push(lens[k - 1] + Math.hypot(old.path[k][0] - old.path[k - 1][0], old.path[k][1] - old.path[k - 1][1], old.path[k][2] - old.path[k - 1][2])); }
      const want: number = t * lens[n];
      let k: number = 1;
      while (k < n && lens[k] < want) { k++; }
      const f: number = lens[k] > lens[k - 1] ? (want - lens[k - 1]) / (lens[k] - lens[k - 1]) : 0;
      return (k - 1 + f) / n;
    };
    if (old.rr !== undefined) { b.rr = b.path.map((_q: V3, k: number): number => limbR(old, byIndex((end * k) / n))); }
    b.r0 = limbR(b, 0);
    b.r1 = limbR(b, 1);
    b.kept = end;
  });
}

/** CLEAN TWIGS (round 10): twigs of one tag that run closer than their
    girth past their seats ease apart, a few smooth rounds of push on their
    inner points (the seat holds; the push fades toward the leaves, so a
    twig stays under its strip). Twigs that leave one seat fan out */
function relaxTwigs(twigs: DemoTwig[], cell: number, iters = 80): void {
  const byTag: Map<string, number[]> = new Map();
  twigs.forEach((t: DemoTwig, i: number) => { const a: number[] | undefined = byTag.get(t.ref); if (a === undefined) { byTag.set(t.ref, [i]); } else { a.push(i); } });
  const seatZone: number = cell * 0.6;
  for (const ids of byTag.values()) {
    if (ids.length < 2) { continue; }
    for (let it = 0; it < iters; it++) {
      const P: V3[][] = ids.map((i: number) => twigs[i].path as V3[]);
      const arc: number[][] = P.map((pts: V3[]) => { const a: number[] = [0]; for (let k = 1; k < pts.length; k++) { a.push(a[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1], pts[k][2] - pts[k - 1][2])); } return a; });
      const box: THREE.Box3[] = P.map((pts: V3[]) => { const b: THREE.Box3 = new THREE.Box3(); for (const q of pts) { b.expandByPoint(vec(q)); } return b; });
      const moves: number[][] = P.map((pts: V3[]) => new Array(pts.length * 3).fill(0));
      let worst: number = 0;
      for (let x = 0; x < ids.length; x++) {
        for (let y = x + 1; y < ids.length; y++) {
          const A: DemoTwig = twigs[ids[x]], B: DemoTwig = twigs[ids[y]];
          const need: number = (Math.max(A.r, A.r1 ?? A.r) + Math.max(B.r, B.r1 ?? B.r)) * 1.6 + cell * 0.04;
          if (!box[x].clone().expandByScalar(need).intersectsBox(box[y])) { continue; }
          for (let p = 1; p < P[x].length; p++) {
            for (let q = 1; q < P[y].length; q++) {
              const h: { d: number; s: number; t: number } = segmentGap(P[x][p - 1], P[x][p], P[y][q - 1], P[y][q]);
              if (h.d >= need) { continue; }
              const sa: number = arc[x][p - 1] + (arc[x][p] - arc[x][p - 1]) * h.s, sb: number = arc[y][q - 1] + (arc[y][q] - arc[y][q - 1]) * h.t;
              if (sa <= seatZone * 0.7 || sb <= seatZone * 0.7) { continue; }
              worst = Math.max(worst, need - h.d);
              const pa: THREE.Vector3 = vec(P[x][p - 1]).lerp(vec(P[x][p]), h.s), pb: THREE.Vector3 = vec(P[y][q - 1]).lerp(vec(P[y][q]), h.t);
              const dir: THREE.Vector3 = pa.sub(pb);
              if (dir.lengthSq() < 1e-12) { dir.copy(basisAround(vec(P[x][p]).sub(vec(P[x][p - 1])).normalize())[0]).multiplyScalar(x % 2 === 0 ? 1 : -1); }
              dir.normalize();
              const push: number = (need - h.d) * 0.9;
              const add = (mv: number[], k: number, w: number, sgn: number): void => { if (k === 0) { return; } for (let a = 0; a < 3; a++) { mv[k * 3 + a] += dir.getComponent(a) * push * w * sgn; } };
              add(moves[x], p - 1, 1 - h.s, 1); add(moves[x], p, h.s, 1);
              add(moves[y], q - 1, 1 - h.t, -1); add(moves[y], q, h.t, -1);
            }
          }
        }
      }
      if (worst === 0) { break; }
      ids.forEach((i: number, x: number) => {
        const pts: V3[] = P[x];
        const n: number = pts.length;
        for (let k = 1; k < n; k++) {
          // full near the seat, fading toward the leaves at the far end
          const w: number = 1 - 0.6 * (k / (n - 1));
          const m: number[] = moves[x].slice(k * 3, k * 3 + 3);
          const l: number = Math.hypot(m[0], m[1], m[2]);
          const f: number = (l > cell * 0.3 ? (cell * 0.3) / l : 1) * w;
          pts[k] = [pts[k][0] + m[0] * f, pts[k][1] + m[1] * f, pts[k][2] + m[2] * f];
        }
        // a light smoothing keeps it a curve
        for (let k = 1; k < n - 1; k++) {
          const a: V3 = pts[k - 1], c: V3 = pts[k + 1], q: V3 = pts[k];
          pts[k] = [q[0] + 0.1 * ((a[0] + c[0]) / 2 - q[0]), q[1] + 0.1 * ((a[1] + c[1]) / 2 - q[1]), q[2] + 0.1 * ((a[2] + c[2]) / 2 - q[2])];
        }
        const t: DemoTwig = twigs[i];
        t.a = pts[0]; t.b = pts[n - 1];
      });
    }
  }
}

/** the leaves of a layout by twig, in slot order */
function rowsByTwig(leaves: DemoLeafRow[], n: number): DemoLeafRow[][] {
  const rows: DemoLeafRow[][] = Array.from({ length: n }, (): DemoLeafRow[] => []);
  for (const f of leaves) { rows[f.twig].push(f); }
  return rows;
}

/* --- doctypes, hover, signs, the drill camera (round 4) ------------------------------- */

/** a FAKE doctype per note (a stand in for almanac-types): the leaf's own
    color channel is kept free for it, the region bands ride the twigs and
    the canopy instead */
export interface DemoDoctype { id: string; color: number; share: number }
export const DEMO_DOCTYPES: DemoDoctype[] = [
  { id: 'entry', color: 0xf2c14e, share: 0.46 },
  { id: 'reference', color: 0x5ea8e8, share: 0.2 },
  { id: 'person', color: 0xef7f96, share: 0.14 },
  { id: 'place', color: 0x3fc1a6, share: 0.11 },
  { id: 'project', color: 0xa88cf0, share: 0.09 },
];

/** a note's fake doctype: a seeded, weighted pick (deterministic per ref) */
export function noteDoctype(ref: string): DemoDoctype {
  if (typeof ref !== 'string' || ref.length === 0) { throw new Error(`semtree-demo: noteDoctype needs a ref (got '${String(ref)}')`); }
  let u: number = hash01(hashString(ref), 0xd0c);
  for (const d of DEMO_DOCTYPES) { if (u < d.share) { return d; } u -= d.share; }
  return DEMO_DOCTYPES[DEMO_DOCTYPES.length - 1];
}

/** a note's fake age as words for the hover card: days, months, or years */
export function noteAgeLabel(age: number): string {
  if (!(age >= 0 && age < 1)) { throw new Error(`semtree-demo: a note's age is in [0, 1) (got ${age})`); }
  const days: number = Math.round(1 + age * age * 1500);
  if (days < 45) { return `${days} days ago`; }
  if (days < 540) { return `${Math.round(days / 30)} months ago`; }
  return `${(days / 365).toFixed(1)} years ago`;
}

/** HOVER: how far a hovered leaf turns its face toward the camera, as an
    axis and angle: `k` of the way from its face normal `up` to `toCam` */
export function hoverTurn(up: V3, toCam: V3, k: number): { axis: V3; angle: number } {
  const u: THREE.Vector3 = vec(up), c: THREE.Vector3 = vec(toCam);
  if (!(u.length() > 1e-9) || !(c.length() > 1e-9) || !Number.isFinite(k) || k < 0 || k > 1) {
    throw new Error('semtree-demo: hoverTurn needs two non zero directions and k in [0, 1]');
  }
  u.normalize(); c.normalize();
  // a card is two faced: turn whichever face is nearer the camera
  if (u.dot(c) < 0) { u.negate(); }
  const axis: THREE.Vector3 = new THREE.Vector3().crossVectors(u, c);
  if (axis.length() < 1e-9) { return { axis: [1, 0, 0], angle: 0 }; }
  const angle: number = Math.acos(Math.min(1, Math.max(-1, u.dot(c)))) * k;
  return { axis: tup(axis.normalize()), angle };
}

/** THE HOVER RIM: the card-space matrix that grows a leaf card's box by
    `pad` on every side about its own centre, so the halo drawn behind the
    hovered leaf traces its outline evenly. The face (x by z) is grown; the
    depth (y, a blade's curl) only on a solid card, or the curl deepens and
    the rim slides off the blade when seen at a slant */
export function rimMatrix(box: THREE.Box3, pad: number): THREE.Matrix4 {
  if (!(pad > 0)) { throw new Error(`semtree-demo: rimMatrix needs a pad > 0 (got ${pad})`); }
  const c: THREE.Vector3 = box.getCenter(new THREE.Vector3()), e: THREE.Vector3 = box.getSize(new THREE.Vector3());
  const k = (x: number): number => x < 1e-3 ? 1 : (x + 2 * pad) / x;
  const solid: boolean = e.y >= 0.75 * e.x;
  return new THREE.Matrix4().makeTranslation(c.x, c.y, c.z)
    .multiply(new THREE.Matrix4().makeScale(k(e.x), solid ? k(e.y) : 1, k(e.z)))
    .multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
}

/** THE REVEAL'S PARTS (round 5): the hovered or picked leaf drawn again
    over everything (no depth test), on a warm rim a little larger. Both are
    transparent, so they share three's transparent pass and the renderOrder
    holds: the rim first, the leaf over it (an opaque leaf would be drawn in
    the opaque pass, before the rim, and the rim would wash over it) */
export function revealParts(): { body: THREE.Mesh; rim: THREE.Mesh } {
  const body: THREE.Mesh = new THREE.Mesh(new THREE.BufferGeometry(),
    new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, depthTest: false, roughness: 0.8, transparent: true }));
  const rim: THREE.Mesh = new THREE.Mesh(new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({ color: 0xfff2a8, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.85 }));
  body.renderOrder = 1001; rim.renderOrder = 1000;
  for (const o of [body, rim]) { o.matrixAutoUpdate = false; o.visible = false; }
  return { body, rim };
}

/** WHICH SIGNS at a zoom level: the `n` largest regions, the hovered one,
    and its list neighbours (the ones the pointer is about to reach) */
export function signsToShow(order: string[], totals: number[], hovered: string | null, n: number): string[] {
  if (order.length !== totals.length) { throw new Error(`semtree-demo: signsToShow needs a total per region (${order.length} vs ${totals.length})`); }
  if (!Number.isInteger(n) || n < 0) { throw new Error(`semtree-demo: signsToShow needs a whole count (got ${n})`); }
  const pick: Set<string> = new Set();
  [...order.keys()].sort((a: number, b: number) => totals[b] - totals[a] || a - b).slice(0, n).forEach((i: number) => pick.add(order[i]));
  const at: number = hovered === null ? -1 : order.indexOf(hovered);
  if (at >= 0) {
    for (const k of [at - 1, at, at + 1]) { pick.add(order[(k + order.length) % order.length]); }
  }
  return order.filter((r: string) => pick.has(r));
}

/** THE DRILL CAMERA: where to stand to frame a sphere (centre `mid`,
    radius `r`) from OUTSIDE the crown: out along the target's bearing from
    the trunk (or `from`'s, when the target sits on the axis), a little
    above it, never inside the crown's reach plus a margin, never below
    the target */
export function approachCamera(mid: V3, r: number, crownR: number, fovDeg: number, from: V3): V3 {
  if (![...mid, r, crownR, fovDeg, ...from].every(Number.isFinite) || !(r > 0) || !(crownR >= 0) || !(fovDeg > 0 && fovDeg < 180)) {
    throw new Error('semtree-demo: approachCamera needs a finite target, radius, crown, fov, and bearing');
  }
  const m: THREE.Vector3 = vec(mid);
  const dir: THREE.Vector3 = new THREE.Vector3(m.x, 0, m.z);
  if (dir.length() < r * 0.25) { dir.set(from[0], 0, from[2]); }
  if (dir.lengthSq() < 1e-9) { dir.set(0.6, 0, 0.78); }
  dir.normalize().setY(0.4).normalize();
  let dist: number = (r / Math.sin((fovDeg * Math.PI) / 360)) * 1.25;
  const at = (d: number): THREE.Vector3 => m.clone().addScaledVector(dir, d);
  // step out until the camera stands clear of the crown
  for (let k = 0; k < 200 && Math.hypot(at(dist).x, at(dist).z) < crownR * 1.12; k++) { dist *= 1.05; }
  return tup(at(dist));
}

/** canonical then styled: the one form in a theme */
export function layoutDemoTree(tree: GardenNode, theme: DemoTheme): DemoLayout {
  if (!DEMO_THEMES.includes(theme)) { throw new Error(`semtree-demo: unknown theme '${String(theme)}' (have: ${DEMO_THEMES.join(', ')})`); }
  return themeLayout(canonicalFor(tree), theme);
}

/* --- the memory palace, measured ------------------------------------------------------- */


export interface DeltaStats { median: number; p95: number; max: number; n: number }

function quantiles(d: number[]): DeltaStats {
  if (d.length === 0) { throw new Error('semtree-demo: no shared leaves to compare'); }
  const s: number[] = [...d].sort((a: number, b: number) => a - b);
  const q = (p: number): number => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
  return { median: q(0.5), p95: q(0.95), max: s[s.length - 1], n: s.length };
}


/** how far the notes `before` already had move once the garden grows, in
    radii of the earlier crown (absolute, not renormalized: growth that
    shifts the whole crown counts) */
export function leafDrift(before: DemoLayout, after: DemoLayout): DeltaStats {
  const at: Map<string, V3> = new Map(after.leaves.map((f: DemoLeafRow) => [`${f.tag}\u0000${f.ref}`, f.pos]));
  let reach: number = 0;
  for (const f of before.leaves) { reach = Math.max(reach, Math.hypot(f.pos[0], f.pos[2])); }
  const d: number[] = [];
  for (const f of before.leaves) {
    const q: V3 | undefined = at.get(`${f.tag}\u0000${f.ref}`);
    if (q === undefined) { throw new Error(`semtree-demo: note ${f.ref} vanished as the garden grew`); }
    d.push(Math.hypot(f.pos[0] - q[0], f.pos[1] - q[1], f.pos[2] - q[2]) / Math.max(1e-6, reach));
  }
  return quantiles(d);
}

/** a garden that has gained `k` notes, as a writer gains them: each new
    note APPENDED to the end of an existing tag's list (a hashed pick, tags
    with more notes picked more often). The input is not touched */
export function growGarden(tree: GardenNode, k: number, seed = 0x6a7d): GardenNode {
  if (!Number.isInteger(k) || k < 0) { throw new Error(`semtree-demo: growGarden needs a whole number of notes >= 0 (got ${k})`); }
  const copy = (n: GardenNode): GardenNode => ({ ref: n.ref, children: n.children.map(copy) });
  const root: GardenNode = copy(tree);
  const tags: GardenNode[] = [];
  const walk = (n: GardenNode): void => { if (n.children.length > 0) { tags.push(n); n.children.forEach(walk); } };
  walk(root);
  if (tags.length === 0) { throw new Error('semtree-demo: a garden with no tags cannot gain notes'); }
  const weights: number[] = tags.map((t: GardenNode) => 1 + t.children.filter((c: GardenNode) => c.children.length === 0).length);
  const sum: number = weights.reduce((a: number, b: number) => a + b, 0);
  for (let i = 0; i < k; i++) {
    let r: number = hash01(hashU32(i, 0x9e1), seed) * sum;
    let t: number = 0;
    while (r > weights[t] && t < tags.length - 1) { r -= weights[t]; t++; }
    tags[t].children.push({ ref: `new-note-${seed}-${i}`, children: [] });
  }
  return root;
}

/** a note worth pointing at in every species: the middle note of a second
    level tag holding about a dozen notes (deterministic) */
export function demoShowcaseNote(tree: GardenNode): { note: string; tag: string } {
  let best: { note: string; tag: string; score: number } | null = null;
  const visit = (n: GardenNode, depth: number): void => {
    if (n.children.length === 0) { return; }
    const notes: GardenNode[] = n.children.filter((c: GardenNode) => c.children.length === 0);
    if (notes.length > 0) {
      const score: number = Math.abs(notes.length - 12) + Math.abs(depth - 2) * 4;
      if (best === null || score < best.score) { best = { note: notes[Math.floor(notes.length / 2)].ref, tag: n.ref, score }; }
    }
    n.children.forEach((c: GardenNode) => visit(c, depth + 1));
  };
  visit(tree, 0);
  if (best === null) { return { note: tree.ref, tag: tree.ref }; }
  const b: { note: string; tag: string; score: number } = best;
  return { note: b.note, tag: b.tag };
}

/** the tag tree for navigation: each tag's parent, child tags, and notes
    (in list order), from the garden itself */
export interface TagInfo { ref: string; parent: string | null; kids: string[]; notes: string[]; depth: number; total: number }
export function tagIndex(tree: GardenNode): Map<string, TagInfo> {
  semtreeAge(tree);
  const m: Map<string, TagInfo> = new Map();
  const visit = (n: GardenNode, parent: string | null, depth: number): number => {
    if (n.children.length === 0) { return 1; }
    const info: TagInfo = { ref: n.ref, parent, kids: [], notes: [], depth, total: 0 };
    if (!m.has(n.ref)) { m.set(n.ref, info); }
    for (const c of n.children) {
      if (c.children.length === 0) { info.notes.push(c.ref); info.total++; } else { info.kids.push(c.ref); info.total += visit(c, n.ref, depth + 1); }
    }
    return info.total;
  };
  if (tree.children.length === 0) { m.set(tree.ref, { ref: tree.ref, parent: null, kids: [], notes: [tree.ref], depth: 0, total: 1 }); return m; }
  visit(tree, null, 0);
  return m;
}

/* --- leaf cards (unit length along +z, base at the origin, face up +y) ------------ */

class Card {
  pos: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  v(x: number, y: number, z: number, shade: number): number {
    this.pos.push(x, y, z);
    this.col.push(shade, shade, shade);
    return this.pos.length / 3 - 1;
  }
  t(a: number, b: number, c: number): void { this.idx.push(a, b, c); }
  /** 'up': every face turned toward +y (a card); 'out': away from the z axis (a gem) */
  geo(orient: 'up' | 'out'): THREE.BufferGeometry {
    const P = (i: number): THREE.Vector3 => new THREE.Vector3(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
    for (let f = 0; f < this.idx.length; f += 3) {
      const a: THREE.Vector3 = P(this.idx[f]), b: THREE.Vector3 = P(this.idx[f + 1]), c: THREE.Vector3 = P(this.idx[f + 2]);
      const n: THREE.Vector3 = b.clone().sub(a).cross(c.clone().sub(a));
      const cen: THREE.Vector3 = a.clone().add(b).add(c).divideScalar(3);
      const want: THREE.Vector3 = orient === 'up' ? UP : new THREE.Vector3(cen.x, cen.y, 0);
      if (n.dot(want) < 0) { const s: number = this.idx[f + 1]; this.idx[f + 1] = this.idx[f + 2]; this.idx[f + 2] = s; }
    }
    const g: THREE.BufferGeometry = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

/** a blade from stations: width half(v), fold (edges rise), arch (tip droops) */
function bladeCard(stations: number[], half: (v: number) => number, z0: number, fold: number, arch: number, petiole: number, back = 0): THREE.BufferGeometry {
  const c: Card = new Card();
  if (petiole > 0) {
    const p0: number = c.v(-0.018, 0, 0, 0.6), p1: number = c.v(0.018, 0, 0, 0.6);
    const p2: number = c.v(0.0, 0.004, z0 + 0.02, 0.7);
    c.t(p0, p2, p1);
  }
  const rows: number[][] = [];
  stations.forEach((v: number) => {
    const z: number = z0 + v * (1 - z0);
    const w: number = half(v);
    const y: number = -v * v * arch;
    if (w < 1e-4) {
      rows.push([c.v(0, y, z, v === 0 ? 0.72 : 0.95)]);
    } else {
      // heart lobes swing back past the stalk
      const zb: number = z - back * Math.pow(1 - v, 5);
      rows.push([
        c.v(-w, y + fold * w, zb, 0.86),
        c.v(0, y, z, 1.1 - 0.15 * v),
        c.v(w, y + fold * w, zb, 0.86),
      ]);
    }
  });
  for (let i = 0; i + 1 < rows.length; i++) {
    const A: number[] = rows[i], B: number[] = rows[i + 1];
    if (A.length === 1 && B.length === 3) { c.t(A[0], B[0], B[1]); c.t(A[0], B[1], B[2]); }
    else if (A.length === 3 && B.length === 1) { c.t(A[0], B[0], A[1]); c.t(A[1], B[0], A[2]); }
    else if (A.length === 3 && B.length === 3) {
      c.t(A[0], B[0], B[1]); c.t(A[0], B[1], A[1]);
      c.t(A[1], B[1], B[2]); c.t(A[1], B[2], A[2]);
    }
  }
  return c.geo('up');
}

function lobedCard(): THREE.BufferGeometry {
  const c: Card = new Card();
  const p0: number = c.v(-0.02, 0, 0, 0.6), p1: number = c.v(0.02, 0, 0, 0.6);
  const cz: number = 0.46;
  const ctr: number = c.v(0, 0.035, cz, 1.12);
  c.t(p0, ctr, p1);
  const lobes: number[] = [-1.95, -0.98, 0, 0.98, 1.95];
  const lobeR: number[] = [0.3, 0.46, 0.54, 0.46, 0.3];
  const ring: Array<[number, number, number]> = [[-2.6, 0.13, 0.8]];
  lobes.forEach((a: number, i: number) => {
    const r: number = lobeR[i];
    ring.push([a - 0.2, r * 0.72, 0.9], [a, r, 0.98], [a + 0.2, r * 0.72, 0.9]);
    if (i < lobes.length - 1) { ring.push([(a + lobes[i + 1]) / 2, 0.21, 0.78]); }
  });
  ring.push([2.6, 0.13, 0.8]);
  const ids: number[] = ring.map(([a, r, s]: [number, number, number]) => c.v(Math.sin(a) * r, -0.07 * r + 0.02 * Math.cos(a * 2.5), cz + Math.cos(a) * r, s));
  for (let i = 0; i + 1 < ids.length; i++) { c.t(ctr, ids[i], ids[i + 1]); }
  return c.geo('up');
}

function needleCard(): THREE.BufferGeometry {
  const c: Card = new Card();
  const n: number = 10;
  for (let i = 0; i < n; i++) {
    const phi: number = (i / n) * Math.PI * 2 + 0.3;
    const cone: number = 0.32 + 0.22 * ((i * 7) % 3) / 2;
    const len: number = 0.78 + 0.22 * (((i * 5) % 4) / 3);
    const d: THREE.Vector3 = new THREE.Vector3(Math.cos(phi) * Math.sin(cone), Math.sin(phi) * Math.sin(cone) * 0.7 + 0.18, Math.cos(cone)).normalize();
    let side: THREE.Vector3 = new THREE.Vector3().crossVectors(d, UP);
    if (side.lengthSq() < 1e-6) { side = new THREE.Vector3(1, 0, 0); }
    side.normalize();
    const lowr: THREE.Vector3 = new THREE.Vector3().crossVectors(side, d).normalize().multiplyScalar(-0.012);
    const w: number = 0.034;
    const b: number = c.v(0, 0, 0, 0.62);
    const mid: THREE.Vector3 = d.clone().multiplyScalar(len * 0.42);
    const l: number = c.v(mid.x - side.x * w + lowr.x, mid.y - side.y * w + lowr.y, mid.z - side.z * w + lowr.z, 0.9);
    const r: number = c.v(mid.x + side.x * w + lowr.x, mid.y + side.y * w + lowr.y, mid.z + side.z * w + lowr.z, 0.9);
    const tp: THREE.Vector3 = d.clone().multiplyScalar(len);
    const t: number = c.v(tp.x, tp.y, tp.z, 1.12);
    c.t(b, l, t); c.t(b, t, r);
  }
  return c.geo('up');
}

function coinCard(): THREE.BufferGeometry {
  const c: Card = new Card();
  const p0: number = c.v(-0.02, 0, 0, 0.6), p1: number = c.v(0.02, 0, 0, 0.6);
  const cz: number = 0.52;
  const ctr: number = c.v(0, 0.06, cz, 1.1);
  c.t(p0, ctr, p1);
  const n: number = 12;
  const ids: number[] = [];
  for (let i = 0; i < n; i++) {
    const a: number = (i / n) * Math.PI * 2;
    ids.push(c.v(Math.sin(a) * 0.4, -0.03 + 0.02 * Math.cos(a * 2), cz + Math.cos(a) * 0.45, 0.86));
  }
  for (let i = 0; i < n; i++) { c.t(ctr, ids[i], ids[(i + 1) % n]); }
  return c.geo('up');
}

function crystalCard(): THREE.BufferGeometry {
  const c: Card = new Card();
  const base: number = c.v(0, 0, 0, 0.55);
  const tip: number = c.v(0, 0, 1, 1.25);
  const ringA: number[] = [], ringB: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a: number = (i / 6) * Math.PI * 2;
    ringA.push(c.v(Math.cos(a) * 0.19, Math.sin(a) * 0.17 + 0.06, 0.26, 0.8));
    const b: number = a + Math.PI / 6;
    ringB.push(c.v(Math.cos(b) * 0.15, Math.sin(b) * 0.13 + 0.06, 0.58, 1.0));
  }
  for (let i = 0; i < 6; i++) {
    const j: number = (i + 1) % 6;
    c.t(base, ringA[i], ringA[j]);
    c.t(ringA[i], ringB[i], ringA[j]);
    c.t(ringA[j], ringB[i], ringB[j]);
    c.t(ringB[i], tip, ringB[j]);
  }
  return c.geo('out');
}

function petalCard(): THREE.BufferGeometry {
  const c: Card = new Card();
  const p0: number = c.v(-0.02, 0, 0, 0.6), p1: number = c.v(0.02, 0, 0, 0.6);
  const cz: number = 0.48;
  const ctr: number = c.v(0, 0.05, cz, 0.62);
  c.t(p0, ctr, p1);
  for (let k = 0; k < 5; k++) {
    const a: number = (k / 5) * Math.PI * 2;
    const pt = (rad: number, off: number, shade: number): number => {
      const b: number = a + off;
      return c.v(Math.sin(b) * rad, 0.05 + 0.16 * Math.pow(rad / 0.46, 1.6), cz + Math.cos(b) * rad, shade);
    };
    const l: number = pt(0.24, -0.42, 0.95), tl: number = pt(0.45, -0.15, 1.05), tn: number = pt(0.39, 0, 1.0);
    const tr: number = pt(0.45, 0.15, 1.05), r: number = pt(0.24, 0.42, 0.95);
    c.t(ctr, l, tl); c.t(ctr, tl, tn); c.t(ctr, tn, tr); c.t(ctr, tr, r);
  }
  return c.geo('up');
}

function emberCard(): THREE.BufferGeometry {
  const c: Card = new Card();
  const cz: number = 0.42;
  const ctr: number = c.v(0, 0.04, cz, 1.2);
  const radii: number[] = [0.36, 0.3, 0.4, 0.33, 0.29, 0.38, 0.26, 0.34, 0.31, 0.37, 0.28, 0.35];
  const ids: number[] = radii.map((r: number, i: number) => {
    const a: number = (i / radii.length) * Math.PI * 2;
    const x: number = Math.sin(a) * r * 0.9;
    return c.v(x, 0.16 * x * x * 6 - 0.02, cz + Math.cos(a) * r, 0.75);
  });
  for (let i = 0; i < ids.length; i++) { c.t(ctr, ids[i], ids[(i + 1) % ids.length]); }
  return c.geo('up');
}

/** a cotton candy puff: a soft low dome, two rings round a crown point */
function puffCard(): THREE.BufferGeometry {
  const c: Card = new Card();
  const cz: number = 0.5;
  const top: number = c.v(0, 0.3, cz, 1.12);
  const inner: number[] = [], outer: number[] = [];
  for (let i = 0; i < 8; i++) {
    const a: number = (i / 8) * Math.PI * 2;
    const b: number = a + Math.PI / 8;
    inner.push(c.v(Math.sin(a) * 0.3, 0.22, cz + Math.cos(a) * 0.3, 1.0));
    outer.push(c.v(Math.sin(b) * 0.48, 0.0, cz + Math.cos(b) * 0.48, 0.78));
  }
  for (let i = 0; i < 8; i++) {
    const j: number = (i + 1) % 8;
    c.t(top, inner[i], inner[j]);
    c.t(inner[i], outer[i], inner[j]);
    c.t(inner[j], outer[i], outer[j]);
  }
  return c.geo('up');
}

const sinPow = (p: number) => (v: number): number => Math.pow(Math.max(0, Math.sin(Math.PI * v)), p);

/** THE VOXEL LEAF: a small cube, square to the world (GRID_LEAVES), its top
    face's middle a breath from the note's ANCHOR (card z 0.55). In card
    units: half edge `h`, its top at `top`, its middle `z` along. 24 triangles: each face a soft pillow (its middle a
    touch proud, its normals easing round the edges, so it shades as a
    bevelled block) painted lighter on top, shaded in toward its rim */
export const CUBE = { h: 0.3, top: 0.03, z: 0.5, pillow: 0.035, bevel: 0.45, rim: 0.86 };
/** a grid leaf's cube middle from its anchor, in leaf sizes (the cube's
    own frame is the world's) */
export const cubeOffset = (): V3 => [0, CUBE.top - CUBE.h, CUBE.z - 0.55];
const CUBE_FACES: Array<[V3, V3, V3]> = [
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
];
function cubeCard(): THREE.BufferGeometry {
  const pos: number[] = [], nrm: number[] = [], col: number[] = [], idx: number[] = [];
  const c: V3 = [0, CUBE.top - CUBE.h, CUBE.z], h: number = CUBE.h;
  for (const [n, u, v] of CUBE_FACES) {
    // painted faces: a light top, mid sides, a shaded underside
    const tone: number = n[1] > 0 ? 1.1 : n[1] < 0 ? 0.8 : 1;
    const base: number = pos.length / 3;
    pos.push(c[0] + n[0] * (h + CUBE.pillow), c[1] + n[1] * (h + CUBE.pillow), c[2] + n[2] * (h + CUBE.pillow));
    nrm.push(n[0], n[1], n[2]);
    col.push(tone, tone, tone);
    for (const [su, sv] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      const p: V3 = [0, 1, 2].map((k: number) => c[k] + (n[k] + su * u[k] + sv * v[k]) * h) as V3;
      pos.push(p[0], p[1], p[2]);
      const e: THREE.Vector3 = new THREE.Vector3(n[0] + CUBE.bevel * (su * u[0] + sv * v[0]), n[1] + CUBE.bevel * (su * u[1] + sv * v[1]), n[2] + CUBE.bevel * (su * u[2] + sv * v[2])).normalize();
      nrm.push(e.x, e.y, e.z);
      col.push(tone * CUBE.rim, tone * CUBE.rim, tone * CUBE.rim);
    }
    for (let k = 0; k < 4; k++) { idx.push(base, base + 1 + k, base + 1 + ((k + 1) % 4)); }
  }
  const g: THREE.BufferGeometry = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
/** the cube's mid card: two upright triangles crossed through its middle,
    so it reads from any bearing at two triangles */
function cubeMid(): THREE.BufferGeometry {
  const h: number = CUBE.h, y0: number = CUBE.top - 2 * h, y1: number = CUBE.top + 0.15 * h, zc: number = CUBE.z;
  const pos: number[] = [0, y0, zc - 1.1 * h, 0, y0, zc + 1.1 * h, 0, y1, zc, -1.1 * h, y0, zc, 1.1 * h, y0, zc, 0, y1, zc];
  const g: THREE.BufferGeometry = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute([0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 1, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 1, 1], 3));
  g.computeVertexNormals();
  return g;
}

/** the voxel carpet's tile (the veil under grid leaves): a thin flat slab,
    its face up (+y), a little under a cube's face across */
function carpetTile(): THREE.BufferGeometry {
  const g: THREE.BufferGeometry = new THREE.BoxGeometry(0.62, 0.08, 0.62);
  g.translate(0, 0.04, 0);
  const n: THREE.BufferAttribute = g.attributes.normal as THREE.BufferAttribute;
  const col: number[] = [];
  for (let i = 0; i < n.count; i++) { const k: number = n.getY(i) > 0.5 ? 1 : 0.8; col.push(k, k, k); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** the near tier card for a leaf style (~10..30 triangles) */
export function leafGeometry(leaf: DemoLeaf): THREE.BufferGeometry {
  switch (leaf) {
    case 'ovate': return bladeCard([0, 0.16, 0.36, 0.58, 0.8, 1], (v: number) => 0.34 * sinPow(0.75)(v) * (1 - 0.18 * v), 0.12, 0.16, 0.14, 1);
    case 'lobed': return lobedCard();
    case 'needle': return needleCard();
    case 'coin': return coinCard();
    case 'crystal': return crystalCard();
    case 'petal': return petalCard();
    case 'leaflet': return bladeCard([0, 0.2, 0.45, 0.72, 1], (v: number) => 0.075 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, v * 0.95 + 0.05))), 0.45), 0.04, 0.55, 0.12, 0);
    case 'heart': return bladeCard([0, 0.1, 0.26, 0.46, 0.66, 0.85, 1],
      (v: number) => 0.42 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, (v + 0.14) / 1.14))), 0.55) * (1 - 0.5 * v), 0.1, 0.14, 0.18, 1, 0.16);
    case 'ember': return emberCard();
    case 'puff': return puffCard();
    // a daisy's ray floret: long, narrow, a rounded tip, a soft centre crease
    case 'ray': return bladeCard([0, 0.12, 0.35, 0.6, 0.82, 0.95, 1], (v: number) => 0.105 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, v * 0.82 + 0.12))), 0.4), 0.04, 0.22, 0.08, 0);
    case 'cube': return cubeCard();
    default: throw new Error(`semtree-demo: no leaf card '${String(leaf)}'`);
  }
}

/** each leaf style's stem, in leaf lengths: a broadleaf hangs on a petiole,
    a needle tuft or a palm leaflet or an ember sits right on its twig */
export const LEAF_STEM: Record<DemoLeaf, number> = {
  ovate: 0.32, lobed: 0.38, needle: 0.12, coin: 0.3, crystal: 0.14, petal: 0.24, leaflet: 0.06, heart: 0.34, ember: 0.08, puff: 0.18, ray: 0, cube: 0,
};

/** ROUND 20, CLUMPS (docs/semtree-clump-note.md): each note is a HERO on
    a BODY. The hero is the note's own leaf card, the one thing shaped like
    a leaf and the brightest; the body is one fused cushion behind it, about
    1.6 leaves across, domed and lit as one, darker to its rim, its edge the
    OPPOSITE of the leaf's (round scallops behind a pointed leaf, fine teeth
    behind a round one), so nothing in a clump reads as another note. The
    body is never picked; the page folds it toward the stalk on hover and
    away on focus (by scaling it about the card's base), so no anchor moves */
type ClumpEdge = { kind: 'round' | 'teeth' | 'smooth'; n: number; depth: number; across?: number; at?: number };
const CLUMP_EDGE: Record<DemoLeaf, ClumpEdge> = {
  ovate: { kind: 'round', n: 8, depth: 0.09 }, lobed: { kind: 'round', n: 9, depth: 0.09 }, needle: { kind: 'smooth', n: 0, depth: 0 },
  coin: { kind: 'teeth', n: 14, depth: 0.07 }, crystal: { kind: 'round', n: 7, depth: 0.08 }, petal: { kind: 'teeth', n: 14, depth: 0.07 },
  leaflet: { kind: 'round', n: 10, depth: 0.06 }, heart: { kind: 'round', n: 8, depth: 0.09 }, ember: { kind: 'smooth', n: 0, depth: 0 },
  puff: { kind: 'teeth', n: 14, depth: 0.07 },
  // (a daisy: a small gold heart at the petal's base, the petal its one ray)
  ray: { kind: 'round', n: 22, depth: 0.04, across: 0.62, at: 0.02 },
  // (a grid leaf grows no clump body: see GRID_LEAVES)
  cube: { kind: 'smooth', n: 0, depth: 0 },
};
/** the body's size in leaves, its sink behind the hero's face, its dome,
    its rim's shade, and how much darker than the hero it sits */
export const CLUMP_BODY = { across: 1.6, behind: 0.05, dome: 0.16, rim: 0.8, soften: { sat: 0.6, val: 0.74, old: 0.3 }, parity: 0.05 };
/** the body's fold: rest, its own note hovered, its file hovered, focused */
export const CLUMP_FOLD = { rest: 1, note: 0.55, file: 0.85, focus: 0 };
function clumpBodyGeometry(leaf: DemoLeaf, segs: number): THREE.BufferGeometry {
  const e: ClumpEdge = CLUMP_EDGE[leaf];
  const R: number = (e.across ?? CLUMP_BODY.across) / 2;
  // (the card's frame: y its face, z along its blade from the base at 0)
  const cz: number = e.at ?? 0.5;
  const edge = (t: number): number => {
    if (e.kind === 'smooth') { return 1; }
    const f: number = (t * e.n) / (Math.PI * 2);
    const u: number = f - Math.floor(f);
    // round scallops: domes joined at shallow valleys; teeth: sharp points
    return e.kind === 'round' ? 1 - e.depth + e.depth * Math.sqrt(Math.sin(Math.PI * u)) : 1 - e.depth + e.depth * (1 - Math.abs(2 * u - 1));
  };
  const n: number = e.kind === 'smooth' ? segs : Math.max(segs, e.n * 3);
  const pos: number[] = [], nrm: number[] = [], col: number[] = [], idx: number[] = [];
  const C: THREE.Vector3 = new THREE.Vector3(0, -R * 1.6, cz);
  const push = (x: number, y: number, z: number, shade: number): void => {
    pos.push(x, y, z);
    const v: THREE.Vector3 = new THREE.Vector3(x, y, z).sub(C).normalize();
    nrm.push(v.x, v.y, v.z);
    col.push(shade, shade, shade);
  };
  // (domed BACK from the hero's face: its crown just under the hero, its
  // rim falling away behind, so it never pokes through the note's leaf)
  push(0, -CLUMP_BODY.behind, cz, 1);
  const rings: number[] = [0.55, 1];
  for (const r of rings) {
    for (let i = 0; i < n; i++) {
      const t: number = (i / n) * Math.PI * 2;
      const rr: number = R * r * (r === 1 ? edge(t) : 1);
      const h: number = -CLUMP_BODY.behind - CLUMP_BODY.dome * R * r * r;
      push(Math.cos(t) * rr, h, cz + Math.sin(t) * rr, r === 1 ? CLUMP_BODY.rim : 1 - (1 - CLUMP_BODY.rim) * 0.35);
    }
  }
  for (let i = 0; i < n; i++) { idx.push(0, 1 + ((i + 1) % n), 1 + i); }
  for (let i = 0; i < n; i++) {
    const a0: number = 1 + i, a1: number = 1 + ((i + 1) % n), b0: number = 1 + n + i, b1: number = 1 + n + ((i + 1) % n);
    idx.push(a0, a1, b1, a0, b1, b0);
  }
  const g: THREE.BufferGeometry = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
/** a body's tone from its hero's: the band softened, a little of the
    palette's deep tone, a step by list parity so neighbours read apart */
export function clumpTone(hero: THREE.Color, old: number, parity: number, out: THREE.Color, own: number | null = null): THREE.Color {
  const hsl: { h: number; s: number; l: number } = { h: 0, s: 0, l: 0 };
  // (a flower's body is its own heart, the daisy's gold: the petal is the note)
  if (own !== null) { out.setHex(own).getHSL(hsl); out.setHSL(hsl.h, hsl.s, hsl.l * (1 + (parity % 2 === 0 ? CLUMP_BODY.parity : -CLUMP_BODY.parity))); return out; }
  hero.getHSL(hsl);
  out.setHSL(hsl.h, hsl.s * CLUMP_BODY.soften.sat, Math.min(0.9, hsl.l * CLUMP_BODY.soften.val * (1 + (parity % 2 === 0 ? CLUMP_BODY.parity : -CLUMP_BODY.parity))));
  return out.lerp(new THREE.Color(old), CLUMP_BODY.soften.old);
}
function clumpOf(near: THREE.InstancedMesh, mid: THREE.InstancedMesh, leaf: DemoLeaf, pal: DemoPalette, glow: number, own: number | null): { near: THREE.InstancedMesh; mid: THREE.InstancedMesh } {
  const n: number = near.count;
  const m: THREE.Matrix4 = new THREE.Matrix4();
  const c: THREE.Color = new THREE.Color(), b: THREE.Color = new THREE.Color();
  const make = (src: THREE.InstancedMesh, tier: number, segs: number): THREE.InstancedMesh => {
    const im: THREE.InstancedMesh = new THREE.InstancedMesh(cachedGeo(`body:${leaf}:${segs}`, () => clumpBodyGeometry(leaf, segs)), leafMaterial(glow, THREE.DoubleSide), Math.max(1, n));
    for (let i = 0; i < n; i++) {
      src.getMatrixAt(i, m);
      im.setMatrixAt(i, m);
      if (src.instanceColor !== null) { src.getColorAt(i, c); im.setColorAt(i, clumpTone(c, pal.old, i, b, own)); }
    }
    im.userData = { semtreePart: 'clump', tier, refs: [...(src.userData.refs as string[])], own };
    im.raycast = (): void => {};
    im.computeBoundingSphere();
    return im;
  };
  return { near: make(near, 0, 18), mid: make(mid, 1, 8) };
}

/** ROUND 20, THE CANOPY VEIL: the cartoon tree's crown (one puffy cloud,
    a scalloped edge, darker beneath) drawn over the tree exactly as it is,
    see through, so every leaf still shows and still picks. The cloud is a
    METABALL field (marching cubes), one ball per run of VEIL.run leaves
    along a file's list, so the puffs MELT into one surface (round 20b: as
    separate spheres they read as balloons); toon shaded in a few flat
    steps, and drawn in two passes so only its outer skin shows (a depth
    pass, then the colour where the depth is the skin's own). Each ball
    knows its file: rebuild(open) melts the cloud again without the files
    in `open`, so a hovered or focused file stands clear of it */
/** (round 20d, the user: at rest the veil is the rest of the foliage, all
    but indistinguishable from the note leaves, the leaves' own tones; it
    goes see through when the tree is hovered, to show the notes inside.
    The shape at two scales (docs/semtree-veil-note.md): a scalloping ball
    per twig's run of notes and a broad soft fill per file, so a file lights
    as one cushion, never coral round its branches; lit from the sky in
    three flat steps with a dark rim, the cartoon crown's read) */
export const VEIL = {
  run: 3, min: 1.6, max: 2.2, fill: 0.5, fillK: 0.25, fillSub: 10,
  /** the body's lobes: about sqrt(leaves)/lobePer of them, at most lobeMax, each lobeR of its members' p80 spread, at strength lobeK */
  lobePer: 2.6, lobeMax: 9, lobeR: 0.82, lobeK: 0.55,
  // (round 20n, the user: see the notes when not interacting too: the veil
  // is see through at rest, clearer still while the tree is hovered)
  meet: 0.85, rest: 0.55, hover: 0.22, sat: 1, val: 0.9, res: 88, sub: 90, iso: 80, from: 120,
  /** the CARPET (round 20e, the user: a carpet of leaves, not bubbles): the
      tree's own leaf kind scattered over the skin, per leaf size squared,
      a little smaller than a note's, tilted off the skin, at most `cap` */
  carpet: 1.1, carpetSize: 0.85, tilt: 0.5, cap: 16000, carpetHover: 0.08, carpetRest: 0.5, carpetVal: 0.92, under: 1.7,
  /** the voxel SHELL (round 4 of the voxel skin, the user: from the fence
      it read as soft green lumps): its tiles all but solid at rest, each a
      painted block face, so the canopy reads as crisp blocks; as see
      through as the carpet while the tree is hovered */
  shellRest: 0.92,
};
export interface Veil { meshes: THREE.Mesh[]; rebuild: (open: Set<string>) => void; opacity: (o: number) => void; parts: number; aim: (on: boolean) => void }
/** a veil's ball: a metaball of the canopy's field, its file and tone */
export interface VeilBall { c: THREE.Vector3; r: number; tag: string; col: THREE.Color; k: number; sub: number }
/** the canopy's field at p (relative to the tree's centre), as the cubes
    march it: each ball's falloff, squashed by the species' height `sy` */
export function veilField(balls: VeilBall[], sy: number, p: THREE.Vector3): number {
  let s: number = 0;
  for (const b of balls) {
    const dx: number = p.x - b.c.x, dy: number = (p.y - b.c.y) / sy, dz: number = p.z - b.c.z;
    const v: number = ((b.r * b.r) / Math.max(1e-9, dx * dx + dy * dy + dz * dz)) * (VEIL.iso + b.sub) * b.k - b.sub;
    if (v > 0) { s += v; }
  }
  return s;
}
/** the species' squash of the canopy (height over width), from its mass shape */
export const veilSquash = (ms: V3): number => Math.min(1.15, Math.max(0.5, ms[1] / ((ms[0] + ms[2]) / 2) * 1.25));
/** the canopy's balls for a layout (round 21: split out of veilOf so the
    shape can be tested without marching it): every file's fill and runs,
    the body's lobes, a ball for any blade left outside, kept off the bole,
    bridged into one mass; and how many masses that makes */
export function veilBalls(layout: DemoLayout, pal: DemoPalette, centre: THREE.Vector3): { balls: VeilBall[]; parts: number } {
  const byTag: Map<string, DemoLeafRow[]> = new Map();
  for (const f of layout.leaves) { const a: DemoLeafRow[] | undefined = byTag.get(f.tag); if (a === undefined) { byTag.set(f.tag, [f]); } else { a.push(f); } }
  const balls: VeilBall[] = [];
  const ls0: number = layout.leaves.reduce((a: number, f: DemoLeafRow) => a + f.size, 0) / Math.max(1, layout.leaves.length);
  const col: THREE.Color = new THREE.Color();
  const hsl: { h: number; s: number; l: number } = { h: 0, s: 0, l: 0 };
  // (round 20f, the user: the notes must show at rest too: the veil is an
  // UNDER canopy, each ball drawn in behind its leaves along their faces'
  // normals, so its skin (and its carpet) lies just under the note leaves)
  const midOf = (f: DemoLeafRow): THREE.Vector3 => vec(f.pos).addScaledVector(vec(f.fwd), f.size * 0.5).addScaledVector(vec(f.nrm), -f.size * VEIL.under).sub(centre);
  const toneOf = (rows: DemoLeafRow[]): THREE.Color => {
    const t: THREE.Color = new THREE.Color(0, 0, 0);
    for (const f of rows) { t.add(leafColor(f, pal, col)); }
    t.multiplyScalar(1 / rows.length).getHSL(hsl);
    return t.setHSL(hsl.h, Math.min(1, hsl.s * VEIL.sat), hsl.l * VEIL.val);
  };
  for (const [tag, rows] of byTag) {
    const size: number = rows[0].size;
    // the file's own soft fill: one broad ball round all its leaves
    const fc: THREE.Vector3 = rows.reduce((a: THREE.Vector3, f: DemoLeafRow) => a.add(midOf(f)), new THREE.Vector3()).divideScalar(rows.length);
    const fs: number = rows.reduce((m: number, f: DemoLeafRow) => Math.max(m, midOf(f).distanceTo(fc)), 0);
    const fileTone: THREE.Color = toneOf(rows);
    balls.push({ c: fc, r: Math.max(size * VEIL.min, fs * VEIL.fill), tag, col: fileTone, k: VEIL.fillK, sub: VEIL.fillSub });
    for (let i = 0; i < rows.length; i += VEIL.run) {
      const run: DemoLeafRow[] = rows.slice(i, i + VEIL.run);
      const c: THREE.Vector3 = run.reduce((a: THREE.Vector3, f: DemoLeafRow) => a.add(midOf(f)), new THREE.Vector3()).divideScalar(run.length);
      const spread: number = run.reduce((m: number, f: DemoLeafRow) => Math.max(m, midOf(f).distanceTo(c)), 0);
      // (one tone per file, round 20i: a tone per run blotched the crown)
      balls.push({ c, r: Math.min(size * VEIL.max, Math.max(size * VEIL.min, spread + size * 0.3)), tag, col: fileTone, k: 1, sub: VEIL.sub });
    }
  }
  // THE BODY (round 20k, the user: whole bodied, not a chain of lumps): the
  // cartoon crown's few big lobes, the leaves gathered into VEIL.lobes(n)
  // clusters (k-means from the farthest points, seeded, so the same garden
  // grows the same lobes), each a broad soft ball round its members; the
  // twig balls above only scallop its skin
  {
    const pts: { p: THREE.Vector3; f: DemoLeafRow }[] = layout.leaves.map((f: DemoLeafRow) => ({ p: midOf(f), f }));
    const k: number = Math.max(1, Math.min(VEIL.lobeMax, Math.round(Math.sqrt(pts.length) / VEIL.lobePer)));
    const cs: THREE.Vector3[] = [pts.reduce((a, q) => a.add(q.p), new THREE.Vector3()).divideScalar(pts.length)];
    while (cs.length < k) {
      let far: number = -1, at: THREE.Vector3 = cs[0];
      for (const q of pts) { const d: number = Math.min(...cs.map((c: THREE.Vector3) => c.distanceTo(q.p))); if (d > far) { far = d; at = q.p; } }
      cs.push(at.clone());
    }
    let own: number[] = [];
    for (let it = 0; it < 8; it++) {
      own = pts.map((q) => { let bi: number = 0; cs.forEach((c: THREE.Vector3, i: number) => { if (c.distanceToSquared(q.p) < cs[bi].distanceToSquared(q.p)) { bi = i; } }); return bi; });
      cs.forEach((c: THREE.Vector3, i: number) => { const m: { p: THREE.Vector3 }[] = pts.filter((_q, j: number) => own[j] === i); if (m.length > 0) { c.copy(m.reduce((a, q) => a.add(q.p), new THREE.Vector3()).divideScalar(m.length)); } });
    }
    cs.forEach((c: THREE.Vector3, i: number) => {
      const m: { p: THREE.Vector3; f: DemoLeafRow }[] = pts.filter((_q, j: number) => own[j] === i);
      if (m.length === 0) { return; }
      const ds: number[] = m.map((q) => q.p.distanceTo(c)).sort((a: number, b: number) => a - b);
      // (inside its leaves, never past them: the notes stay on its skin)
      const r: number = ds[Math.floor((ds.length - 1) * 0.8)] * VEIL.lobeR;
      // (the lobe's tone: its members' most common file's, so bands hold)
      const tally: Map<string, number> = new Map();
      for (const q of m) { tally.set(q.f.tag, (tally.get(q.f.tag) ?? 0) + 1); }
      const tag: string = [...tally.entries()].sort((a, b) => b[1] - a[1])[0][0];
      balls.push({ c: c.clone(), r, tag, col: toneOf(m.map((q) => q.f)), k: VEIL.lobeK, sub: VEIL.fillSub });
    });
  }
  // (round 20h, the user: the veil never swallows the trunk: below the
  // trunk's top a ball keeps clear of the bole, shrunk to the room it has
  // beside it, or dropped where none is left)
  const trunk: DemoLimb | undefined = layout.limbs.find((b: DemoLimb) => b.depth === 0);
  const clear: ((c: THREE.Vector3) => number) | null = trunk === undefined ? null : (c: THREE.Vector3): number => {
    const top: number = trunk.path[trunk.path.length - 1][1] - centre.y;
    if (c.y > top) { return Infinity; }
    const foot: V3 = trunk.path[0];
    return Math.hypot(c.x - (foot[0] - centre.x), c.z - (foot[2] - centre.z)) - Math.max(trunk.r0, trunk.r1) * 1.2;
  };
  if (clear !== null) {
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      const room: number = clear(b.c);
      if (room < b.r) { if (room < ls0 * 0.6) { balls.splice(i, 1); } else { b.r = room; } }
    }
  }
  // (round 21, the user: the canopy encases every leaf: a blade whose middle
  // the field leaves out, a tree's apex leaf standing on its tip or a
  // spray's far blade, gets a run ball of its own round it in its file's
  // tone; the field read here is the one the cubes march, squash and all;
  // after the bole's clearing, so a blade beside the trunk stays covered)
  {
    const sy0: number = veilSquash(layout.massShape);
    const field = (p: THREE.Vector3): number => veilField(balls, sy0, p);
    const tones: Map<string, THREE.Color> = new Map();
    for (const f of layout.leaves) {
      const m: THREE.Vector3 = vec(f.pos).addScaledVector(vec(f.fwd), f.size * (0.55 + layout.stem)).sub(centre);
      if (field(m) >= VEIL.iso) { continue; }
      let tone: THREE.Color | undefined = tones.get(f.tag);
      if (tone === undefined) { tone = toneOf(byTag.get(f.tag) ?? [f]); tones.set(f.tag, tone); }
      balls.push({ c: m, r: f.size * VEIL.min, tag: f.tag, col: tone, k: 1, sub: VEIL.sub });
    }
  }
  // ONE UNIT (round 20j, the user: the veil is a single mass, never islands):
  // the balls are joined by their minimum spanning tree, and where an edge's
  // balls don't meet, bridge balls run along it (kept off the bole as above)
  const meets = (a: { c: THREE.Vector3; r: number }, b: { c: THREE.Vector3; r: number }): boolean => a.c.distanceTo(b.c) < (a.r + b.r) * VEIL.meet;
  {
    const n: number = balls.length;
    const inTree: boolean[] = balls.map((): boolean => false);
    const best: number[] = balls.map((): number => Infinity), from: number[] = balls.map((): number => -1);
    const gap = (i: number, j: number): number => Math.max(0, balls[i].c.distanceTo(balls[j].c) - (balls[i].r + balls[j].r) * VEIL.meet);
    const bridges: typeof balls = [];
    if (n > 0) { best[0] = 0; }
    for (let it = 0; it < n; it++) {
      let u: number = -1;
      for (let i = 0; i < n; i++) { if (!inTree[i] && (u < 0 || best[i] < best[u])) { u = i; } }
      inTree[u] = true;
      if (from[u] >= 0 && best[u] > 0) {
        const a = balls[from[u]], b = balls[u];
        const rb: number = Math.max(ls0 * VEIL.min * 0.8, Math.min(a.r, b.r) * 0.75);
        const d: number = a.c.distanceTo(b.c);
        const steps: number = Math.ceil(d / (rb * 1.2));
        for (let k = 1; k < steps; k++) {
          const c: THREE.Vector3 = a.c.clone().lerp(b.c, k / steps);
          // (a bridge by the bole steps OUT round it, full size, never into it)
          if (clear !== null && trunk !== undefined) {
            const room: number = clear(c);
            if (room < rb) {
              const out: THREE.Vector3 = new THREE.Vector3(c.x - (trunk.path[0][0] - centre.x), 0, c.z - (trunk.path[0][2] - centre.z));
              if (out.lengthSq() < 1e-9) { out.set(1, 0, 0); }
              c.addScaledVector(out.normalize(), rb - room);
            }
          }
          const r: number = rb;
          bridges.push({ c, r, tag: k / steps < 0.5 ? a.tag : b.tag, col: (k / steps < 0.5 ? a.col : b.col).clone(), k: 1, sub: VEIL.sub });
        }
      }
      for (let i = 0; i < n; i++) { if (!inTree[i]) { const g0: number = gap(u, i); if (g0 < best[i]) { best[i] = g0; from[i] = u; } } }
    }
    balls.push(...bridges);
  }
  // (the count of separate masses the balls make, for the sweep: 1 is one unit)
  const parts: number = (() => {
    const par: number[] = balls.map((_b, i: number) => i);
    const find = (i: number): number => (par[i] === i ? i : (par[i] = find(par[i])));
    for (let i = 0; i < balls.length; i++) { for (let j = i + 1; j < balls.length; j++) { if (meets(balls[i], balls[j])) { par[find(i)] = find(j); } } }
    return new Set(balls.map((_b, i: number) => find(i))).size;
  })();
  return { balls, parts };
}
function veilOf(layout: DemoLayout, pal: DemoPalette, centre: THREE.Vector3, leaf: DemoLeaf): Veil {
  const { balls, parts }: { balls: VeilBall[]; parts: number } = veilBalls(layout, pal, centre);
  // the field's cube: round every ball, with room for its falloff
  const lo: THREE.Vector3 = new THREE.Vector3(Infinity, Infinity, Infinity), hi: THREE.Vector3 = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (const b of balls) { lo.min(b.c.clone().subScalar(b.r * 2)); hi.max(b.c.clone().addScalar(b.r * 2)); }
  const mid: THREE.Vector3 = lo.clone().add(hi).multiplyScalar(0.5);
  // THE SPECIES' CROWN (round 20i): the theme's own mass proportions squash
  // or stretch every puff, flat pads for a bonsai or a palm, round heads
  // for the garden's flower tree (sy, height over width)
  const sy: number = veilSquash(layout.massShape);
  const H: number = Math.max(1e-3, Math.max(hi.x - lo.x, (hi.y - lo.y) / sy, hi.z - lo.z) / 2) * 1.08;
  // lit from the SKY, not the camera: three flat steps by the skin's world
  // up, and a dark rim where it turns from the eye (the cartoon outline)
  const skinMat: THREE.ShaderMaterial = new THREE.ShaderMaterial({
    vertexColors: true, transparent: true, depthWrite: false, depthFunc: THREE.EqualDepth,
    uniforms: { opacity: { value: VEIL.rest }, lift: { value: 0 } },
    vertexShader: `varying vec3 vCol; varying float vUp; varying float vFacing;
      void main() {
        vCol = color;
        vUp = normalize(mat3(modelMatrix) * normal).y;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform float opacity; uniform float lift; varying vec3 vCol; varying float vUp; varying float vFacing;
      void main() {
        float s = 0.8 * (vUp > 0.3 ? 1.0 : (vUp > -0.3 ? 0.88 : 0.72));
        float rim = vFacing < 0.25 ? 0.82 : 1.0;
        gl_FragColor = vec4(vCol * s * rim + lift * vec3(1.0, 0.945, 0.784), opacity);
        #include <colorspace_fragment>
      }`,
  });
  const mc: MarchingCubes = new MarchingCubes(VEIL.res, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }), false, true, 120000);
  mc.isolation = VEIL.iso;
  mc.position.copy(mid).add(centre);
  mc.scale.set(H, H * sy, H);
  const skin: THREE.Mesh = new THREE.Mesh(mc.geometry, skinMat);
  skin.position.copy(mc.position); skin.scale.copy(mc.scale);
  mc.renderOrder = 10; skin.renderOrder = 11;
  for (const m of [mc, skin]) { m.raycast = (): void => {}; m.frustumCulled = false; m.userData = { semtreePart: 'veil' }; }
  const rebuild = (open: Set<string>): void => {
    mc.reset();
    for (const b of balls) {
      if (open.has(b.tag)) { continue; }
      const rho: number = b.r / (2 * H);
      const q: THREE.Vector3 = b.c.clone().sub(mid).divide(new THREE.Vector3(2 * H, 2 * H * sy, 2 * H)).addScalar(0.5);
      mc.addBall(q.x, q.y, q.z, rho * rho * (VEIL.iso + b.sub) * b.k, b.sub, b.col);
    }
    mc.update();
    scatter();
  };
  // THE CARPET: leaves of the tree's own kind laid over the skin, area for
  // area, each its skin's tone stepped by the sky and a little by chance,
  // tilted off the surface so the edge reads leafy, never smooth. They are
  // the rest of the foliage: never picked, gone see through with the veil
  const ls: number = layout.leaves.reduce((a: number, f: DemoLeafRow) => a + f.size, 0) / Math.max(1, layout.leaves.length);
  // (lit as the skin is, flat by the sky's steps: lit by the scene, its
  // shaded cards read as dark specks, round 20i)
  // (under GRID leaves the carpet is the voxel shell's flat tiles: see shell;
  // each wears the painted block face, round 4)
  const grid: boolean = GRID_LEAVES.has(leaf);
  const carpetMat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, map: grid ? blockFace() : null });
  const G: VoxelGrid | null = grid ? voxelGrid(layout) : null;
  const carpet: THREE.InstancedMesh = new THREE.InstancedMesh(grid ? cachedGeo('carpet:tile', carpetTile) : cachedGeo(`near:${leaf}`, () => leafGeometry(leaf)), carpetMat, VEIL.cap);
  carpet.raycast = (): void => {};
  carpet.frustumCulled = false;
  carpet.userData = { semtreePart: 'veil' };
  carpet.position.copy(centre);
  // VOXEL VEIL (under GRID leaves): no smooth skin; the cloud's field is
  // sampled on a coarse block lattice (VOXEL.veil blocks) and only its
  // open faces are laid, as flat translucent tiles that join into one
  // blocky shell, its tone the field's and stepped by the sky. Faces, not
  // cubes, so nothing in it reads as another note
  function shell(Gr: VoxelGrid): void {
    // (VOXEL.veil blocks of a MATURE tree's lattice, a leaf cell, whatever
    // the wood's finer block on a young tree: the shell never changes grain)
    const VB: number = Gr.cell * 2 * VOXEL.step * VOXEL.veil, n: number = mc.size;
    const lo: THREE.Vector3 = mid.clone().sub(new THREE.Vector3(H, H * sy, H)).add(centre), hi: THREE.Vector3 = mid.clone().add(new THREE.Vector3(H, H * sy, H)).add(centre);
    const at = (i: number, j: number, k: number): number => {
      const x: number = (Gr.origin[0] + i * VB - centre.x - mid.x) / (2 * H) + 0.5, y: number = (Gr.origin[1] + (j + 0.5) * VB - centre.y - mid.y) / (2 * H * sy) + 0.5, z: number = (Gr.origin[2] + k * VB - centre.z - mid.z) / (2 * H) + 0.5;
      const fx: number = Math.round(x * n), fy: number = Math.round(y * n), fz: number = Math.round(z * n);
      if (fx < 0 || fy < 0 || fz < 0 || fx >= n || fy >= n || fz >= n) { return -1; }
      return fx + fy * n + fz * n * n;
    };
    const inside = (i: number, j: number, k: number): boolean => { const f: number = at(i, j, k); return f >= 0 && mc.field[f] > VEIL.iso; };
    const i0: number = Math.floor((lo.x - Gr.origin[0]) / VB), i1: number = Math.ceil((hi.x - Gr.origin[0]) / VB);
    const j0: number = Math.floor((lo.y - Gr.origin[1]) / VB), j1: number = Math.ceil((hi.y - Gr.origin[1]) / VB);
    const k0: number = Math.floor((lo.z - Gr.origin[2]) / VB), k1: number = Math.ceil((hi.z - Gr.origin[2]) / VB);
    const m4: THREE.Matrix4 = new THREE.Matrix4(), q: THREE.Quaternion = new THREE.Quaternion(), sc: THREE.Vector3 = new THREE.Vector3(VB / 0.62, VB / 0.62, VB / 0.62), rot: THREE.Matrix4 = new THREE.Matrix4();
    const tone: THREE.Color = new THREE.Color(), p: THREE.Vector3 = new THREE.Vector3();
    // (the field's colour is a weighted sum: kept to the balls' own brightness)
    const lum: number = balls.reduce((a: number, b) => a + (b.col.r + b.col.g + b.col.b) / 3, 0) / Math.max(1, balls.length);
    let k: number = 0;
    for (let i = i0; i <= i1 && k < VEIL.cap; i++) { for (let j = Math.max(0, j0); j <= j1 && k < VEIL.cap; j++) { for (let kk = k0; kk <= k1 && k < VEIL.cap; kk++) {
      if (!inside(i, j, kk)) { continue; }
      const f: number = at(i, j, kk);
      for (const [nv, u] of CUBE_FACES) {
        if (k >= VEIL.cap || inside(i + nv[0], j + nv[1], kk + nv[2])) { continue; }
        const face: THREE.Vector3 = new THREE.Vector3(...nv), fz: THREE.Vector3 = new THREE.Vector3(...u);
        rot.makeBasis(new THREE.Vector3().crossVectors(face, fz), face, fz);
        q.setFromRotationMatrix(rot);
        p.set(Gr.origin[0] + i * VB, Gr.origin[1] + (j + 0.5) * VB, Gr.origin[2] + kk * VB).addScaledVector(face, VB / 2 - (0.08 / 0.62) * VB).sub(centre);
        m4.compose(p, q, sc);
        carpet.setMatrixAt(k, m4);
        tone.setRGB(mc.palette[f * 3], mc.palette[f * 3 + 1], mc.palette[f * 3 + 2]);
        const l: number = (tone.r + tone.g + tone.b) / 3;
        if (l > 1e-6) { tone.multiplyScalar(lum / l); } else { tone.copy(balls[0].col); }
        const sky: number = nv[1] > 0 ? 1.05 : nv[1] < 0 ? 0.72 : 0.9;
        tone.multiplyScalar(VEIL.carpetVal * sky * (0.96 + 0.08 * hash01(hashU32(i * 7 + kk, j), 11)));
        carpet.setColorAt(k, tone);
        k++;
      }
    } } }
    carpet.count = k;
    carpet.instanceMatrix.needsUpdate = true;
    if (carpet.instanceColor !== null) { carpet.instanceColor.needsUpdate = true; }
  }
  function scatter(): void {
    if (G !== null) { shell(G); return; }
    const P = mc.geometry.getAttribute('position') as THREE.BufferAttribute, N = mc.geometry.getAttribute('normal') as THREE.BufferAttribute, C = mc.geometry.getAttribute('color') as THREE.BufferAttribute;
    const nv: number = mc.count - (mc.count % 3);
    const a: THREE.Vector3 = new THREE.Vector3(), b: THREE.Vector3 = new THREE.Vector3(), c: THREE.Vector3 = new THREE.Vector3();
    const n: THREE.Vector3 = new THREE.Vector3(), t: THREE.Vector3 = new THREE.Vector3(), x: THREE.Vector3 = new THREE.Vector3();
    const m4: THREE.Matrix4 = new THREE.Matrix4(), q: THREE.Quaternion = new THREE.Quaternion(), sc: THREE.Vector3 = new THREE.Vector3(), rot: THREE.Matrix4 = new THREE.Matrix4();
    const tone: THREE.Color = new THREE.Color();
    const per: number = VEIL.carpet / (ls * ls);
    const toWorld = (v: THREE.Vector3): THREE.Vector3 => v.multiply(new THREE.Vector3(H, H * sy, H)).add(mid);
    let k: number = 0, debt: number = 0;
    for (let i = 0; i < nv && k < VEIL.cap; i += 3) {
      toWorld(a.fromBufferAttribute(P, i)); toWorld(b.fromBufferAttribute(P, i + 1)); toWorld(c.fromBufferAttribute(P, i + 2));
      const area: number = x.subVectors(b, a).cross(t.subVectors(c, a)).length() / 2;
      debt += area * per;
      while (debt >= 1 && k < VEIL.cap) {
        debt -= 1;
        // a point on the triangle, and the skin's normal and tone there
        let u: number = hash01(0xc4e7, k * 2), v: number = hash01(0xc4e7, k * 2 + 1);
        if (u + v > 1) { u = 1 - u; v = 1 - v; }
        const p: THREE.Vector3 = a.clone().addScaledVector(t.subVectors(b, a), u).addScaledVector(x.subVectors(c, a), v);
        n.fromBufferAttribute(N, i).add(t.fromBufferAttribute(N, i + 1)).add(x.fromBufferAttribute(N, i + 2)).normalize();
        // the face mostly out, tilted by chance; the blade any way round it
        const face: THREE.Vector3 = n.clone().add(new THREE.Vector3(hash01(k, 3) - 0.5, hash01(k, 4) - 0.5, hash01(k, 5) - 0.5).multiplyScalar(VEIL.tilt * 2)).normalize();
        const spin: THREE.Vector3 = new THREE.Vector3(hash01(k, 6) - 0.5, hash01(k, 7) - 0.6, hash01(k, 8) - 0.5);
        const fz: THREE.Vector3 = spin.addScaledVector(face, -spin.dot(face));
        if (fz.lengthSq() < 1e-6) { fz.set(1, 0, 0).addScaledVector(face, -face.x); }
        fz.normalize();
        const fx: THREE.Vector3 = new THREE.Vector3().crossVectors(face, fz).normalize();
        rot.makeBasis(fx, face, fz);
        q.setFromRotationMatrix(rot);
        const s: number = ls * VEIL.carpetSize * (0.8 + 0.4 * hash01(k, 9));
        // (its stalk end tucked into the skin, the blade lying out over it)
        m4.compose(p.addScaledVector(fz, -s * 0.35).addScaledVector(n, ls * 0.04), q, sc.setScalar(s));
        carpet.setMatrixAt(k, m4);
        const sky: number = n.y > 0.3 ? 1 : n.y > -0.3 ? 0.88 : 0.72;
        tone.fromBufferAttribute(C, i).multiplyScalar(VEIL.carpetVal * sky * (0.93 + 0.14 * hash01(k, 10)));
        carpet.setColorAt(k, tone);
        k++;
      }
    }
    carpet.count = k;
    carpet.instanceMatrix.needsUpdate = true;
    if (carpet.instanceColor !== null) { carpet.instanceColor.needsUpdate = true; }
  }
  rebuild(new Set());
  const opacity = (o: number): void => {
    skinMat.uniforms.opacity.value = o;
    // (the carpet half there at rest, all but gone while hovered: the notes show)
    if (!carpetMat.transparent) { carpetMat.transparent = true; carpetMat.depthWrite = false; carpetMat.needsUpdate = true; }
    carpetMat.opacity = o < VEIL.rest - 1e-6 ? VEIL.carpetHover : grid ? VEIL.shellRest : VEIL.carpetRest;
  };
  opacity(VEIL.rest);
  // (round 20: an aimed tree's veil warms with its wood and leaves)
  const aim = (on: boolean): void => { skinMat.uniforms.lift.value = on ? 0.1 : 0; carpetMat.color.setScalar(on ? 1.18 : 1); };
  return { meshes: grid ? [carpet] : [mc, skin, carpet], rebuild, opacity, parts, aim };
}

/** the mid tier: a two triangle diamond in the style's proportions */
const CARD_W: Record<DemoLeaf, number> = {
  ovate: 0.32, lobed: 0.46, needle: 0.26, coin: 0.4, crystal: 0.15, petal: 0.44, leaflet: 0.075, heart: 0.4, ember: 0.32, puff: 0.46, ray: 0.1, cube: 0.3,
};
export function cardGeometry(leaf: DemoLeaf): THREE.BufferGeometry {
  const w: number | undefined = CARD_W[leaf];
  if (w === undefined) { throw new Error(`semtree-demo: no mid card '${String(leaf)}'`); }
  if (GRID_LEAVES.has(leaf)) { return cubeMid(); }
  const c: Card = new Card();
  const b: number = c.v(0, 0, 0, 0.8), l: number = c.v(-w, 0.02, 0.5, 0.95), t: number = c.v(0, 0, 1, 1), r: number = c.v(w, 0.02, 0.5, 0.95);
  c.t(b, l, t); c.t(b, t, r);
  return c.geo('up');
}

/** the far tier: one soft lumpy blob per tag (36 triangles), lit from above
    in its vertex colors so a crown far off still has a shaded underside */
function farBlob(): THREE.BufferGeometry {
  const g: THREE.BufferGeometry = new THREE.SphereGeometry(1, 6, 4);
  const p: THREE.BufferAttribute = g.attributes.position as THREE.BufferAttribute;
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const x: number = p.getX(i), y: number = p.getY(i), z: number = p.getZ(i);
    const k: number = 1 + 0.08 * Math.sin(x * 3.1 + 1) * Math.sin(z * 2.7 + 2);
    p.setXYZ(i, x * k, y * k, z * k);
    const s: number = 0.62 + 0.4 * (y + 1) / 2;
    col.push(s, s, s);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export const triCount = (g: THREE.BufferGeometry): number =>
  (g.index !== null ? g.index.count : (g.attributes.position as THREE.BufferAttribute).count) / 3;

/* --- geometry -------------------------------------------------------------------- */

const LEAF_GEO_C: Map<string, THREE.BufferGeometry> = new Map();
function cachedGeo(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g: THREE.BufferGeometry | undefined = LEAF_GEO_C.get(key);
  if (g === undefined) { g = shared(make()); LEAF_GEO_C.set(key, g); }
  return g;
}
const MAT_C: Map<string, THREE.MeshStandardMaterial> = new Map();

/** one leaf material per (style, glow): vertex AO times the instance color;
    a glowing palette lights each leaf in its own hue (the living layer's
    one shader passenger, as gladeSemtreeStyle does) */
export function leafMaterial(glow: number, side: THREE.Side): THREE.MeshStandardMaterial {
  const key: string = `${glow}|${side}`;
  let m: THREE.MeshStandardMaterial | undefined = MAT_C.get(key);
  if (m !== undefined) { return m; }
  m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.82, metalness: 0, side });
  if (glow > 0) {
    m.emissive.setHex(0xffffff);
    m.emissiveIntensity = glow;
    m.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms): void => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb * vColor.rgb;');
    };
    m.customProgramCacheKey = (): string => 'semtree-demo-glow';
  }
  MAT_C.set(key, shared(m));
  return m;
}

/** THE BARK TEXTURE (round 15; round 16 after small-world's pbr.js, MIT,
    Paul Robello: bark as RELIEF and ROUGHNESS, colour left soft). One tile,
    256 square, deterministic and seamless (every wave and the value noise's
    lattice a whole number of times across it): `barkPattern` is the
    relief (0 deep, 1 high); `barkTextures` packs it as the bump map's red,
    roughness in green (rough in the furrows, a faint sheen on the ridges),
    and a soft colour map from it. Made as data, so it needs no canvas */
const BARK_TEX: Map<BarkKind, { color: THREE.DataTexture; relief: THREE.DataTexture }> = new Map();
/** tileable value noise: a hashed lattice of `period` cells a tile, eased */
function tileNoise(x: number, y: number, period: number, seed: number): number {
  const fx: number = x * period, fy: number = y * period;
  const ix: number = Math.floor(fx), iy: number = Math.floor(fy);
  const tx: number = fx - ix, ty: number = fy - iy;
  const sx: number = tx * tx * (3 - 2 * tx), sy: number = ty * ty * (3 - 2 * ty);
  const h = (a: number, b: number): number => hash01(hashU32(((a % period) + period) % period, ((b % period) + period) % period), seed);
  const a: number = h(ix, iy), b: number = h(ix + 1, iy), c: number = h(ix, iy + 1), d: number = h(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
export function barkPattern(kind: BarkKind, x: number, y: number): number {
  const TAU: number = Math.PI * 2;
  const c = (f: number): number => 0.5 + 0.5 * Math.cos(TAU * f);
  switch (kind) {
    case 'furrowed': {
      // long ridges of uneven width, wandering gently, broken by a few cross
      // cracks into slight plates
      const warp: number = 0.03 * (tileNoise(x, y, 4, 0xb1) - 0.5) + 0.01 * Math.sin(TAU * (y + 0.13));
      const width: number = 0.35 + 0.4 * tileNoise(x, y, 6, 0xb2);
      const ridge: number = Math.pow(c(5 * (x + warp)), width);
      const crack: number = smoothstep(0.88, 1, c(4 * y + 0.3 * Math.sin(TAU * (5 * x + 0.3)))) * (1 - Math.pow(c(5 * (x + warp)), 3));
      return clamp01(0.3 + 0.7 * ridge * (0.85 + 0.15 * tileNoise(x, y, 16, 0xb3)) - 0.3 * crack);
    }
    case 'smooth': {
      const len: number = smoothstep(0.86, 1, c(14 * y + 0.2 * Math.sin(TAU * 3 * x)) * c(9 * x + 0.4 * Math.sin(TAU * 2 * y)));
      return clamp01(0.88 + 0.08 * tileNoise(x, y, 8, 0xb4) - 0.25 * len);
    }
    case 'fibrous': {
      const w: number = 0.04 * (tileNoise(x, y, 4, 0xb5) - 0.5);
      const f: number = c(23 * (x + w) + 0.5 * Math.sin(TAU * (2 * y + 5 * x)));
      return clamp01(0.5 + 0.34 * Math.pow(f, 0.7) + 0.16 * tileNoise(x * 3, y, 8, 0xb6));
    }
    case 'driftwood': {
      // after small-world's dead tree bark: the grain twisted by noise, split
      // by long vertical cracks and shorter checks, with dry pits
      const twist: number = Math.sin(TAU * (y + tileNoise(x, y, 3, 0xb7) * 0.4)) * 0.035;
      const u: number = x + twist;
      // (every wave a whole number of times across the tile: |sin(pi n u)|
      // repeats each 1/n, so it tiles for a whole n)
      const split: number = Math.max(0, 1 - Math.abs(Math.sin(Math.PI * 9 * u)) * 5) * (0.45 + 0.55 * tileNoise(u, y, 12, 0xb8));
      const check: number = Math.max(0, 1 - Math.abs(Math.sin(Math.PI * (17 * u - 3 * y))) * 7) * Math.max(0, tileNoise(u, y, 8, 0xb9) - 0.3) * 1.5;
      const grain: number = 0.5 + 0.15 * Math.sin(TAU * (19 * u + 5 * y)) + 0.2 * (tileNoise(u, y, 32, 0xba) - 0.5);
      const pits: number = Math.max(0, 0.42 - tileNoise(x, y, 24, 0xbb)) * 0.8;
      return clamp01(0.45 + 0.5 * grain - 0.8 * (split + check * 0.8) - 0.25 * pits);
    }
    case 'plain': return 1;
    default: throw new Error(`semtree-demo: no bark '${String(kind)}'`);
  }
}
export function barkTextures(kind: BarkKind): { color: THREE.DataTexture; relief: THREE.DataTexture } {
  const hit: { color: THREE.DataTexture; relief: THREE.DataTexture } | undefined = BARK_TEX.get(kind);
  if (hit !== undefined) { return hit; }
  const N: number = 256;
  const col: Uint8Array = new Uint8Array(N * N * 4), rel: Uint8Array = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const v: number = barkPattern(kind, i / N, j / N);
      const q: number = (j * N + i) * 4;
      // the colour only a breath of the relief (the light does the rest)
      const k: number = Math.round(255 * (0.8 + 0.2 * v));
      col[q] = k; col[q + 1] = k; col[q + 2] = k; col[q + 3] = 255;
      rel[q] = Math.round(255 * v); rel[q + 1] = Math.round(255 * clamp01(0.98 - 0.22 * v)); rel[q + 2] = 0; rel[q + 3] = 255;
    }
  }
  const make = (data: Uint8Array): THREE.DataTexture => {
    const tx: THREE.DataTexture = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    tx.wrapS = THREE.RepeatWrapping; tx.wrapT = THREE.RepeatWrapping;
    tx.magFilter = THREE.LinearFilter; tx.minFilter = THREE.LinearMipmapLinearFilter;
    tx.generateMipmaps = true;
    tx.needsUpdate = true;
    return tx;
  };
  const out: { color: THREE.DataTexture; relief: THREE.DataTexture } = { color: shared(make(col)), relief: shared(make(rel)) };
  BARK_TEX.set(kind, out);
  return out;
}
/** how deep a bark's relief reads, per kind */
const BARK_BUMP: Record<BarkKind, number> = { furrowed: 2.6, smooth: 0.6, fibrous: 1.5, driftwood: 2.2, plain: 0 };

/** bark: a plain color (twigs), or white times the tube's vertex colors
    (the merged wood, so a candy trunk can carry its stripes); round 15:
    the merged wood wears its theme's bark texture, colour and relief */
export function woodMaterial(bark: number, ember: boolean, painted = false, kind: BarkKind = 'plain'): THREE.MeshStandardMaterial {
  const key: string = `wood|${painted ? 'painted' : bark}|${ember}|${painted ? kind : ''}`;
  let m: THREE.MeshStandardMaterial | undefined = MAT_C.get(key);
  if (m === undefined) {
    m = new THREE.MeshStandardMaterial({ color: painted ? 0xffffff : bark, vertexColors: painted, roughness: 0.95, metalness: 0 });
    if (painted && kind !== 'plain') {
      const tx: { color: THREE.DataTexture; relief: THREE.DataTexture } = barkTextures(kind);
      m.map = tx.color; m.bumpMap = tx.relief; m.bumpScale = BARK_BUMP[kind]; m.roughnessMap = tx.relief; m.roughness = 1;
    }
    if (ember) { m.emissive.setHex(0x5a1a06); m.emissiveIntensity = 0.35; }
    MAT_C.set(key, shared(m));
  }
  return m;
}

/** round 13: how many young aerial roots a banyan hangs */
const AERIAL: number = 7;

/** the trunk's ROOT FLARE: its radius scale at s (0 the foot), a quick
    swell into the soil (round 9: a gentler one; with the bark now facing
    out, round 8's read as a disc on the ground) */
export const flareAt = (flare: number, s: number): number => 1 + 0.4 * flare * Math.pow(Math.max(0, 1 - s / 0.08), 3);

/** frames along a curve that never twist: each normal is the last one
    turned by the least rotation that carries the last tangent to this one */
function transportFrames(curve: THREE.Curve<THREE.Vector3>, rows: number, warp: (u: number) => number): { tangents: THREE.Vector3[]; normals: THREE.Vector3[]; binormals: THREE.Vector3[] } {
  const tangents: THREE.Vector3[] = [], normals: THREE.Vector3[] = [], binormals: THREE.Vector3[] = [];
  for (let i = 0; i <= rows; i++) { tangents.push(curve.getTangentAt(warp(i / rows), new THREE.Vector3()).normalize()); }
  const n0: THREE.Vector3 = basisAround(tangents[0])[0].clone();
  normals.push(n0);
  binormals.push(new THREE.Vector3().crossVectors(tangents[0], n0).normalize());
  const q: THREE.Quaternion = new THREE.Quaternion();
  for (let i = 1; i <= rows; i++) {
    q.setFromUnitVectors(tangents[i - 1], tangents[i]);
    const n: THREE.Vector3 = normals[i - 1].clone().applyQuaternion(q);
    n.addScaledVector(tangents[i], -n.dot(tangents[i])).normalize();
    normals.push(n);
    binormals.push(new THREE.Vector3().crossVectors(tangents[i], n).normalize());
  }
  return { tangents, normals, binormals };
}

/** BARK UVS ON A BLEND (round 15): a cylinder about the blend's frame,
    u round its axis (`nu` tiles), v along it in tiles of `T`, matching the
    tubes that carry on from it; a triangle across the cylinder's seam takes
    its own copies of the vertices short of it, a tile on, so the bark never
    smears back across the whole tile there */
export function blendUVs(m: BlendMesh, col: number[], fr: BarkFrame, T: number): { pos: number[]; nrm: number[]; col: number[]; uv: number[]; idx: number[] } {
  if (!(T > 0) || !(fr.nu >= 1) || !finite3(fr.c) || !finite3(fr.axis)) { throw new Error('semtree-demo: blendUVs needs a tile > 0, a whole tile count >= 1, and a finite frame'); }
  const A: THREE.Vector3 = vec(fr.axis).normalize();
  const [n1, n2] = fr.n1 !== undefined && fr.n2 !== undefined ? [vec(fr.n1), vec(fr.n2)] : basisAround(A);
  const pos: number[] = Array.from(m.pos), nrm: number[] = Array.from(m.nrm), cl: number[] = [...col], uv: number[] = [];
  const nv: number = m.pos.length / 3;
  for (let v = 0; v < nv; v++) {
    const d: THREE.Vector3 = new THREE.Vector3(m.pos[v * 3] - fr.c[0], m.pos[v * 3 + 1] - fr.c[1], m.pos[v * 3 + 2] - fr.c[2]);
    const ang: number = Math.atan2(d.dot(n2), d.dot(n1));
    // (as the tube's own u: the turn from n1 toward n2, a whole turn a tile)
    uv.push(((((ang / (Math.PI * 2)) % 1) + 1) % 1) * fr.nu, fr.v0 + d.dot(A) / T);
  }
  const idx: number[] = [];
  const twin: Map<number, number> = new Map();
  for (let q = 0; q < m.idx.length; q += 3) {
    const tri: number[] = [m.idx[q], m.idx[q + 1], m.idx[q + 2]];
    const us: number[] = tri.map((v: number) => uv[v * 2]);
    if (Math.max(...us) - Math.min(...us) > fr.nu / 2) {
      const hi: number = Math.max(...us);
      for (let e = 0; e < 3; e++) {
        const v: number = tri[e];
        if (uv[v * 2] >= hi - fr.nu / 2) { continue; }
        let w: number | undefined = twin.get(v);
        if (w === undefined) {
          w = pos.length / 3;
          pos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); nrm.push(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]); cl.push(cl[v * 3], cl[v * 3 + 1], cl[v * 3 + 2]);
          uv.push(uv[v * 2] + fr.nu, uv[v * 2 + 1]);
          twin.set(v, w);
        }
        tri[e] = w;
      }
    }
    idx.push(...tri);
  }
  return { pos, nrm, col: cl, uv, idx };
}

/** a smooth tube along a Catmull Rom through `pts`, radius by s in [0, 1].
    Round 15: it carries bark UVs (u round it, `uv.nu` tiles; v along it,
    in tiles of `uv.T` world units from `uv.v0`), a seam column so the bark
    wraps without a jump, and normals straight out of its axis (no shading
    seam where the ring closes) */
function tube(pts: V3[], radius: (s: number, th: number) => number, rows: number, radial: number, paint: (s: number, th: number, out: THREE.Color) => THREE.Color, warp: (u: number) => number = (u: number): number => u, uv: { T: number; nu: number; v0?: number } = { T: 1e9, nu: 0 }, bendNormal?: (p: THREE.Vector3, n: THREE.Vector3) => void): THREE.BufferGeometry {
  const curve: THREE.CatmullRomCurve3 = new THREE.CatmullRomCurve3(pts.map(vec), false, 'centripetal');
  // round 13: rotation minimizing frames (parallel transport), not Frenet:
  // Frenet's normal flips at every inflection, so an S bend or a root flare
  // twisted the rings and folded the bark into creases
  const fr: { tangents: THREE.Vector3[]; normals: THREE.Vector3[]; binormals: THREE.Vector3[] } = transportFrames(curve, rows, warp);
  const len: number = curve.getLength();
  const pos: number[] = [], idx: number[] = [], col: number[] = [], nrm: number[] = [], uvs: number[] = [];
  const cc: THREE.Color = new THREE.Color();
  const p: THREE.Vector3 = new THREE.Vector3();
  const cols: number = radial + 1;
  for (let i = 0; i <= rows; i++) {
    const s: number = warp(i / rows);
    curve.getPointAt(s, p);
    // the radius's slope along the tube tilts the normal (a taper faces a
    // little forward)
    const ds: number = 1e-3;
    for (let j = 0; j < cols; j++) {
      const th: number = ((j % radial) / radial) * Math.PI * 2;
      const r: number = radius(s, th);
      const slope: number = (radius(Math.min(1, s + ds), th) - radius(Math.max(0, s - ds), th)) / (Math.max(1e-6, len) * (Math.min(1, s + ds) - Math.max(0, s - ds)));
      const ox: number = fr.normals[i].x * Math.cos(th) + fr.binormals[i].x * Math.sin(th);
      const oy: number = fr.normals[i].y * Math.cos(th) + fr.binormals[i].y * Math.sin(th);
      const oz: number = fr.normals[i].z * Math.cos(th) + fr.binormals[i].z * Math.sin(th);
      pos.push(p.x + ox * r, p.y + oy * r, p.z + oz * r);
      const nx: number = ox - fr.tangents[i].x * slope, ny: number = oy - fr.tangents[i].y * slope, nz: number = oz - fr.tangents[i].z * slope;
      const nl: number = Math.hypot(nx, ny, nz) || 1;
      if (bendNormal !== undefined) {
        const nv: THREE.Vector3 = new THREE.Vector3(nx / nl, ny / nl, nz / nl);
        bendNormal(new THREE.Vector3(p.x + ox * r, p.y + oy * r, p.z + oz * r), nv);
        nrm.push(nv.x, nv.y, nv.z);
      } else { nrm.push(nx / nl, ny / nl, nz / nl); }
      uvs.push((j / radial) * uv.nu, (uv.v0 ?? 0) + (s * len) / uv.T);
      paint(s, th, cc);
      col.push(cc.r, cc.g, cc.b);
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < radial; j++) {
      const a: number = i * cols + j, b: number = a + 1;
      const c: number = a + cols, d: number = b + cols;
      // wound so the faces look OUT of the tube (round 9: they looked in,
      // so the bark was lit from inside and its junctions showed through)
      idx.push(a, b, c, b, d, c);
    }
  }
  const g: THREE.BufferGeometry = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

/* --- round 14b: the wood as ONE surface where it divides -------------------------------- */

/** A BLEND GROUP: a chain of round cones (points and a radius at each), and
    how wide a fillet it makes where it meets the groups before it (`k`,
    world units: the polynomial smooth union's reach) */
export interface BlendGroup {
  pts: V3[]; rr: number[]; k: number;
  /** round 16: a flattened group (a root): heights about `ground` count
      `flat` times over, so its section is `flat` times wider than tall */
  flat?: number; ground?: number;
}
/** a group's points as its field sees them (a flat group squashed in y) */
function fieldPts(g: BlendGroup): V3[] {
  const f: number = g.flat ?? 1, y0: number = g.ground ?? 0;
  return f === 1 ? g.pts : g.pts.map((q: V3): V3 => [q[0], y0 + (q[1] - y0) * f, q[2]]);
}
/** a polygonized blend: positions, outward normals (from the field's own
    gradient, so the bark shades smooth and continuous), and the triangles */
export interface BlendMesh {
  pos: Float32Array; nrm: Float32Array; idx: Uint32Array;
  /** round 16: how deep in a saddle each vertex lies, 0 none to 1 the
      deepest (how far the smooth union dips under the plain one there):
      the crease shading's weight */
  crease?: Float32Array;
}

/** the polynomial smooth union of two distances: min(a, b) where they are
    far apart, a rounded saddle of reach k where they meet */
export function smin(a: number, b: number, k: number): number {
  if (!(k > 0)) { return Math.min(a, b); }
  const h: number = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** a point's distance to a round cone (segment a..b, radius ra..rb) */
function coneDist(px: number, py: number, pz: number, a: V3, b: V3, ra: number, rb: number): number {
  const dx: number = b[0] - a[0], dy: number = b[1] - a[1], dz: number = b[2] - a[2];
  const L2: number = dx * dx + dy * dy + dz * dz;
  let t: number = L2 > 1e-12 ? ((px - a[0]) * dx + (py - a[1]) * dy + (pz - a[2]) * dz) / L2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx: number = a[0] + dx * t - px, qy: number = a[1] + dy * t - py, qz: number = a[2] + dz * t - pz;
  return Math.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * t);
}

/** THE FIELD of a set of groups at a point: each group's own distance
    (its nearest round cone), smooth unioned in order */
export function blendField(groups: BlendGroup[], p: V3): number {
  let acc: number = Infinity;
  for (const g of groups) {
    let d: number = Infinity;
    const P: V3[] = fieldPts(g);
    const py: number = (g.ground ?? 0) + (p[1] - (g.ground ?? 0)) * (g.flat ?? 1);
    for (let k = 1; k < P.length; k++) { d = Math.min(d, coneDist(p[0], py, p[2], P[k - 1], P[k], g.rr[k - 1], g.rr[k])); }
    acc = acc === Infinity ? d : smin(acc, d, g.k);
  }
  return acc;
}

/** THE BLEND, polygonized once (round 14b): the groups' smooth union
    sampled on a grid of `cell` over the box, each group splatted only
    where its cones reach, then NAIVE SURFACE NETS (a vertex per cell the
    surface crosses, at the mean of its edge crossings, a quad per grid
    edge it crosses), its normals from the field's gradient. Deterministic.
    The surface is left open where it meets the box: what crosses the box's
    walls carries on as tubes that cover it */
export function blendSurface(groups: BlendGroup[], box: { min: V3; max: V3 }, cell: number): BlendMesh {
  if (!(cell > 0)) { throw new Error(`semtree-demo: a blend needs a cell > 0 (got ${cell})`); }
  if (groups.length === 0) { throw new Error('semtree-demo: a blend needs at least one group of wood'); }
  for (const g of groups) {
    if (g.pts.length < 2 || g.pts.length !== g.rr.length || !g.pts.every(finite3) || !g.rr.every((r: number) => Number.isFinite(r) && r >= 0) || !(g.k >= 0)) {
      throw new Error('semtree-demo: a blend group needs two or more finite points, a radius >= 0 at each, and a fillet k >= 0');
    }
    if (g.flat !== undefined && !(g.flat >= 1 && g.flat <= 4 && Number.isFinite(g.ground ?? NaN))) { throw new Error('semtree-demo: a flat blend group needs flat in [1, 4] and a finite ground'); }
  }
  if (!finite3(box.min) || !finite3(box.max)) { throw new Error('semtree-demo: a blend needs a finite box'); }
  const nx: number = Math.max(2, Math.ceil((box.max[0] - box.min[0]) / cell) + 1);
  const ny: number = Math.max(2, Math.ceil((box.max[1] - box.min[1]) / cell) + 1);
  const nz: number = Math.max(2, Math.ceil((box.max[2] - box.min[2]) / cell) + 1);
  if (nx * ny * nz > 4e6) { throw new Error(`semtree-demo: a blend grid of ${nx}x${ny}x${nz} is too fine (cell ${cell})`); }
  const N: number = nx * ny * nz;
  const at = (i: number, j: number, k: number): number => i + nx * (j + ny * k);
  const X = (i: number): number => box.min[0] + i * cell, Y = (j: number): number => box.min[1] + j * cell, Z = (k: number): number => box.min[2] + k * cell;
  // each group's distance, splatted cone by cone over the grid points its
  // cone (and its fillet) can reach; elsewhere it stays far
  const FAR: number = 1e9;
  const field: Float32Array = new Float32Array(N).fill(FAR);
  const plain: Float32Array = new Float32Array(N).fill(FAR);
  const gd: Float32Array = new Float32Array(N);
  let kMax: number = 0;
  groups.forEach((g: BlendGroup, gi: number) => {
    gd.fill(FAR);
    const P: V3[] = fieldPts(g);
    const fl: number = g.flat ?? 1, y0: number = g.ground ?? 0;
    for (let s = 1; s < g.pts.length; s++) {
      const a: V3 = g.pts[s - 1], b: V3 = g.pts[s];
      const fa: V3 = P[s - 1], fb: V3 = P[s];
      const pad: number = Math.max(g.rr[s - 1], g.rr[s]) + g.k + cell * 2;
      const i0: number = Math.max(0, Math.floor((Math.min(a[0], b[0]) - pad - box.min[0]) / cell)), i1: number = Math.min(nx - 1, Math.ceil((Math.max(a[0], b[0]) + pad - box.min[0]) / cell));
      const j0: number = Math.max(0, Math.floor((Math.min(a[1], b[1]) - pad - box.min[1]) / cell)), j1: number = Math.min(ny - 1, Math.ceil((Math.max(a[1], b[1]) + pad - box.min[1]) / cell));
      const k0: number = Math.max(0, Math.floor((Math.min(a[2], b[2]) - pad - box.min[2]) / cell)), k1: number = Math.min(nz - 1, Math.ceil((Math.max(a[2], b[2]) + pad - box.min[2]) / cell));
      for (let k = k0; k <= k1; k++) { for (let j = j0; j <= j1; j++) { for (let i = i0; i <= i1; i++) {
        const d: number = coneDist(X(i), y0 + (Y(j) - y0) * fl, Z(k), fa, fb, g.rr[s - 1], g.rr[s]);
        const q: number = at(i, j, k);
        if (d < gd[q]) { gd[q] = d; }
      } } }
    }
    kMax = Math.max(kMax, g.k);
    for (let q = 0; q < N; q++) {
      if (gd[q] >= FAR) { continue; }
      field[q] = gi === 0 || field[q] >= FAR ? Math.min(field[q], gd[q]) : smin(field[q], gd[q], g.k);
      plain[q] = Math.min(plain[q], gd[q]);
    }
  });
  // SURFACE NETS: a vertex in each cell the surface crosses
  const EDGES: Array<[number, number]> = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cx: number = nx - 1, cy: number = ny - 1;
  const vid: Int32Array = new Int32Array(cx * cy * (nz - 1)).fill(-1);
  const pos: number[] = [];
  const corner: number[] = new Array(8).fill(0);
  for (let k = 0; k < nz - 1; k++) { for (let j = 0; j < ny - 1; j++) { for (let i = 0; i < nx - 1; i++) {
    let inside: number = 0;
    for (let c = 0; c < 8; c++) { const v: number = field[at(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))]; corner[c] = v; if (v < 0) { inside++; } }
    if (inside === 0 || inside === 8) { continue; }
    let sx: number = 0, sy: number = 0, sz: number = 0, n: number = 0;
    for (const [e0, e1] of EDGES) {
      const v0: number = corner[e0], v1: number = corner[e1];
      if ((v0 < 0) === (v1 < 0)) { continue; }
      const t: number = v0 / (v0 - v1);
      sx += (e0 & 1) + ((e1 & 1) - (e0 & 1)) * t; sy += ((e0 >> 1) & 1) + (((e1 >> 1) & 1) - ((e0 >> 1) & 1)) * t; sz += ((e0 >> 2) & 1) + (((e1 >> 2) & 1) - ((e0 >> 2) & 1)) * t;
      n++;
    }
    vid[i + cx * (j + cy * k)] = pos.length / 3;
    pos.push(X(i) + (sx / n) * cell, Y(j) + (sy / n) * cell, Z(k) + (sz / n) * cell);
  } } }
  // a quad round each grid edge the surface crosses (inner edges only)
  const idx: number[] = [];
  const cellAt = (i: number, j: number, k: number): number => vid[i + cx * (j + cy * k)];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean): void => {
    if (a < 0 || b < 0 || c < 0 || d < 0) { return; }
    // (wound so the faces look OUT of the wood, as the tubes' do)
    if (flip) { idx.push(a, b, c, a, c, d); } else { idx.push(a, c, b, a, d, c); }
  };
  for (let k = 1; k < nz - 1; k++) { for (let j = 1; j < ny - 1; j++) { for (let i = 0; i < nx - 1; i++) {
    const v0: number = field[at(i, j, k)], v1: number = field[at(i + 1, j, k)];
    if ((v0 < 0) === (v1 < 0)) { continue; }
    quad(cellAt(i, j - 1, k - 1), cellAt(i, j, k - 1), cellAt(i, j, k), cellAt(i, j - 1, k), v0 < 0);
  } } }
  for (let k = 1; k < nz - 1; k++) { for (let j = 0; j < ny - 1; j++) { for (let i = 1; i < nx - 1; i++) {
    const v0: number = field[at(i, j, k)], v1: number = field[at(i, j + 1, k)];
    if ((v0 < 0) === (v1 < 0)) { continue; }
    quad(cellAt(i - 1, j, k - 1), cellAt(i - 1, j, k), cellAt(i, j, k), cellAt(i, j, k - 1), v0 < 0);
  } } }
  for (let k = 0; k < nz - 1; k++) { for (let j = 1; j < ny - 1; j++) { for (let i = 1; i < nx - 1; i++) {
    const v0: number = field[at(i, j, k)], v1: number = field[at(i, j, k + 1)];
    if ((v0 < 0) === (v1 < 0)) { continue; }
    quad(cellAt(i - 1, j - 1, k), cellAt(i, j - 1, k), cellAt(i, j, k), cellAt(i - 1, j, k), v0 < 0);
  } } }
  // ROUND 15, NO STAIR STEPS: a few rounds of Taubin smoothing (a step in,
  // a step back out, so the wood never shrinks), each vertex toward its
  // neighbours' middle; vertices near the box's walls hold, where the tubes
  // that carry on outside meet the blend
  {
    const nv: number = pos.length / 3;
    const nb: number[][] = Array.from({ length: nv }, (): number[] => []);
    for (let q = 0; q < idx.length; q += 3) {
      for (let e = 0; e < 3; e++) { const a: number = idx[q + e], b: number = idx[q + (e + 1) % 3]; if (!nb[a].includes(b)) { nb[a].push(b); } if (!nb[b].includes(a)) { nb[b].push(a); } }
    }
    const hold: boolean[] = Array.from({ length: nv }, (_: unknown, v: number): boolean => {
      for (let a = 0; a < 3; a++) { const x: number = pos[v * 3 + a]; if (x - box.min[a] < cell * 1.6 || box.max[a] - x < cell * 1.6) { return true; } }
      return false;
    });
    const tmp: Float64Array = new Float64Array(pos.length);
    for (let round = 0; round < 3; round++) {
      for (const lam of [0.55, -0.58]) {
        for (let v = 0; v < nv; v++) {
          if (hold[v] || nb[v].length === 0) { for (let a = 0; a < 3; a++) { tmp[v * 3 + a] = pos[v * 3 + a]; } continue; }
          for (let a = 0; a < 3; a++) {
            let s: number = 0;
            for (const u of nb[v]) { s += pos[u * 3 + a]; }
            tmp[v * 3 + a] = pos[v * 3 + a] + lam * (s / nb[v].length - pos[v * 3 + a]);
          }
        }
        for (let q = 0; q < pos.length; q++) { pos[q] = tmp[q]; }
      }
    }
  }
  // normals: the field's gradient, trilinear over the grid (smooth shading)
  const grad = (i: number, j: number, k: number, axis: number): number => {
    const ci: number = Math.min(nx - 1, Math.max(0, i)), cj: number = Math.min(ny - 1, Math.max(0, j)), ck: number = Math.min(nz - 1, Math.max(0, k));
    const lo: number[] = [ci, cj, ck], hi: number[] = [ci, cj, ck];
    const n: number = [nx, ny, nz][axis];
    lo[axis] = Math.max(0, lo[axis] - 1); hi[axis] = Math.min(n - 1, hi[axis] + 1);
    const a: number = Math.min(field[at(lo[0], lo[1], lo[2])], 4 * cell), b: number = Math.min(field[at(hi[0], hi[1], hi[2])], 4 * cell);
    return (b - a) / Math.max(1, hi[axis] - lo[axis]);
  };
  const nrm: Float32Array = new Float32Array(pos.length);
  for (let v = 0; v < pos.length / 3; v++) {
    const fx: number = (pos[v * 3] - box.min[0]) / cell, fy: number = (pos[v * 3 + 1] - box.min[1]) / cell, fz: number = (pos[v * 3 + 2] - box.min[2]) / cell;
    const i: number = Math.min(nx - 2, Math.floor(fx)), j: number = Math.min(ny - 2, Math.floor(fy)), k: number = Math.min(nz - 2, Math.floor(fz));
    const tx: number = fx - i, ty: number = fy - j, tz: number = fz - k;
    const g: number[] = [0, 0, 0];
    for (let c = 0; c < 8; c++) {
      const di: number = c & 1, dj: number = (c >> 1) & 1, dk: number = (c >> 2) & 1;
      const w: number = (di ? tx : 1 - tx) * (dj ? ty : 1 - ty) * (dk ? tz : 1 - tz);
      for (let a = 0; a < 3; a++) { g[a] += w * grad(i + di, j + dj, k + dk, a); }
    }
    const l: number = Math.hypot(g[0], g[1], g[2]) || 1;
    nrm[v * 3] = g[0] / l; nrm[v * 3 + 1] = g[1] / l; nrm[v * 3 + 2] = g[2] / l;
  }
  // the crease: where the smooth union fills a saddle, the plain union lies
  // further out; their gap (of the deepest a fillet can fill, k / 4)
  const crease: Float32Array = new Float32Array(pos.length / 3);
  if (kMax > 0) {
    for (let v = 0; v < crease.length; v++) {
      const i: number = Math.min(nx - 1, Math.max(0, Math.round((pos[v * 3] - box.min[0]) / cell)));
      const j: number = Math.min(ny - 1, Math.max(0, Math.round((pos[v * 3 + 1] - box.min[1]) / cell)));
      const k: number = Math.min(nz - 1, Math.max(0, Math.round((pos[v * 3 + 2] - box.min[2]) / cell)));
      const q: number = at(i, j, k);
      crease[v] = plain[q] >= FAR || field[q] >= FAR ? 0 : clamp01((plain[q] - field[q]) / (kMax * 0.25));
    }
  }
  return { pos: Float32Array.from(pos), nrm, idx: Uint32Array.from(idx), crease };
}

/** A SURFACE ROOT (round 14b): from inside the trunk's foot out over the
    ground, a radius at each point; it flares where it leaves the trunk,
    tapers as it snakes a short way, and dives under the ground at its end */
export interface DemoRoot {
  path: V3[]; rr: number[];
  /** round 15: a small fork off another root (the index of the root it
      leaves), seated on that root's body */
  of?: number;
}

/** THE ROOTS (round 14b; round 15: longer). Three to five from the form's
    seed, uneven in length, girth and spacing, each with a slight wander:
    each runs out over the ground one to two of the trunk's base diameters
    past its foot, a visible tapering body, before it dives under; the
    longest carries one small fork. `scale` makes them more pronounced (a
    bonsai's exposed nebari), never more of them. `age` (growthOf, round 18)
    grows them with the tree beyond its girth: a sapling's roots barely
    show past its foot, a mature tree's reach out and stand thick
    (ROOT_AGE); absent, they keep their round 15 size */
export const ROOT_AGE: { len: [number, number]; girth: [number, number] } = { len: [0.7, 1.8], girth: [0.85, 1.3] };
export function formRoots(trunk: DemoLimb, seed: number, scale: number = 1, age: number | null = null): DemoRoot[] {
  if (!(scale >= 1 && scale <= 1.6)) { throw new Error(`semtree-demo: a root scale is in [1, 1.6] (got ${scale})`); }
  if (age !== null && !(age >= 0 && age <= 1)) { throw new Error(`semtree-demo: a root age is in [0, 1] (got ${age})`); }
  const e: number = age === null ? -1 : age * age * (3 - 2 * age);
  const grow = (r: [number, number]): number => (e < 0 ? 1 : r[0] + (r[1] - r[0]) * e);
  const lenK: number = grow(ROOT_AGE.len), girthK: number = grow(ROOT_AGE.girth);
  const foot: V3 = trunk.path[0];
  const Rb: number = limbR(trunk, 0);
  if (!(Rb > 0) || !finite3(foot)) { throw new Error('semtree-demo: roots need a trunk with a finite foot and girth'); }
  const n: number = 3 + Math.floor(hash01(seed, 0x700) * 3);
  // uneven spacing: weighted gaps round the trunk, never closer than a root's width
  const w: number[] = Array.from({ length: n }, (_: unknown, i: number) => 0.65 + 0.7 * hash01(seed, 0x710 + i));
  const sum: number = w.reduce((a: number, b: number) => a + b, 0);
  let th: number = hash01(seed, 0x720) * Math.PI * 2;
  const out: DemoRoot[] = [];
  const steps: number = 16;
  /** a root's course (round 16): out from `start` along bearing `a0`,
      `len` long; it ARCHES up out of the soil near the trunk, runs as a low
      ridge half sunk in the ground, wanders in plan, and dives under,
      tapering to a point */
  const course = (start: V3, a0: number, len: number, r0: number, h: number, up: number, fromTrunk: boolean): DemoRoot => {
    const wander: number = 0.16 + 0.2 * hash01(h, 3), ph: number = hash01(h, 4) * Math.PI * 2, ph2: number = hash01(h, 5) * Math.PI * 2;
    const arch: number = 0.35 + 0.45 * hash01(h, 6);
    const path: V3[] = [], rr: number[] = [];
    let x: number = start[0], z: number = start[2];
    for (let k = 0; k <= steps; k++) {
      const t: number = k / steps;
      const a: number = a0 + (wander * Math.sin(t * Math.PI * 2.2 + ph) + wander * 0.5 * Math.sin(t * Math.PI * 4.6 + ph2)) * Math.min(1, t * 2.5);
      // thick where it leaves the trunk (its buttress), tapering to a point
      const rad: number = r0 * (1 - 0.72 * Math.pow(t, 1.3)) * (1 + (fromTrunk ? 0.55 : 0) * (1 - smoothstep(0, 0.2, t)));
      if (k > 0) { x += Math.cos(a) * len / steps; z += Math.sin(a) * len / steps; }
      // up the trunk where it leaves, an arch over the soil, then half sunk
      // (its axis just above the ground), diving under at its end
      // (the arch and the dive by the root's own girth at its foot, so the arch
      // shows and the tip goes under, whatever the taper)
      const y: number = foot[1] + up * (1 - smoothstep(0, 0.22, t)) + r0 * (0.22 + arch * 0.75 * Math.sin(Math.PI * clamp01((t - 0.1) / 0.5))) * smoothstep(0.05, 0.22, t) - r0 * 1.7 * smoothstep(0.72, 1, t);
      path.push([x, y, z]);
      rr.push(Math.max(rad, r0 * 0.06));
    }
    return { path, rr };
  };
  const lens: number[] = [];
  for (let i = 0; i < n; i++) {
    const h: number = hashU32(seed, 0x730 + i);
    // one to two base diameters past the trunk's foot, unevenly
    const len: number = Rb * (3.3 + 2.2 * hash01(h, 1)) * scale * lenK;
    lens.push(len);
    const r0: number = Rb * (0.32 + 0.16 * hash01(h, 2)) * Math.sqrt(scale) * girthK;
    const start: V3 = [foot[0] + Math.cos(th) * Rb * 0.3, 0, foot[2] + Math.sin(th) * Rb * 0.3];
    out.push(course(start, th, len, r0, h, Rb * 0.7, true));
    th += (w[i] / sum) * Math.PI * 2;
  }
  // the longest root FORKS half way out: a branch nearly its own girth
  // there, leaving at an angle and running on as a root of its own
  const L: number = lens.indexOf(Math.max(...lens));
  const host: DemoRoot = out[L];
  const k0: number = Math.round(steps * 0.45);
  const hf: number = hashU32(seed, 0x7f0);
  const side: number = hash01(hf, 1) < 0.5 ? -1 : 1;
  const dir: number = Math.atan2(host.path[k0 + 1][2] - host.path[k0][2], host.path[k0 + 1][0] - host.path[k0][0]) + side * 0.7;
  const fk: DemoRoot = course([host.path[k0][0], 0, host.path[k0][2]], dir, lens[L] * 0.5, host.rr[k0] * 0.85, hf, host.path[k0][1] - foot[1], false);
  out.push({ ...fk, of: L });
  return out;
}

/** ROOTS IN THEIR GROUND (2026-11-15): the roots grow with the trunk's
    girth, so a big tree's ran out past any garden's border. Reined, the
    whole system is drawn in toward the trunk's foot by one factor (so a
    fork stays on its host), until every point and its girth lies within
    `reach` of the foot; a root as thick as the reach is first thinned to
    half of it. Heights are kept: they still arch and dive. Roots already
    inside are returned as they are */
export function reinRoots(roots: DemoRoot[], foot: V3, reach: number): DemoRoot[] {
  if (!(reach > 0)) { throw new Error(`semtree-demo: a root reach is > 0 (got ${reach})`); }
  const flat = (q: V3): number => Math.hypot(q[0] - foot[0], q[2] - foot[2]);
  const far: number = Math.max(0, ...roots.flatMap((r: DemoRoot) => r.path.map((q: V3, k: number) => flat(q) + r.rr[k])));
  if (far <= reach) { return roots; }
  const thick: number = Math.max(...roots.flatMap((r: DemoRoot) => r.rr));
  const g: number = Math.min(1, (reach * 0.5) / thick);
  let k: number = 1;
  for (const r of roots) {
    r.path.forEach((q: V3, i: number) => { const d: number = flat(q); if (d > 1e-9) { k = Math.min(k, (reach - r.rr[i] * g) / d); } });
  }
  return roots.map((r: DemoRoot): DemoRoot => ({
    ...r,
    path: r.path.map((q: V3): V3 => [foot[0] + (q[0] - foot[0]) * k, q[1], foot[2] + (q[2] - foot[2]) * k]),
    rr: r.rr.map((x: number) => x * g),
  }));
}

/** a curve's points, evenly by length, `n` pieces (the tubes' own Catmull
    Rom, so a blend group lies exactly where its tube runs) */
function curvePts(path: V3[], n: number): V3[] {
  const c: THREE.CatmullRomCurve3 = new THREE.CatmullRomCurve3(path.map(vec), false, 'centripetal');
  return Array.from({ length: n + 1 }, (_: unknown, k: number): V3 => tup(c.getPointAt(k / n)));
}

/** ONE BLENDED PIECE OF WOOD (round 14b): its mesh, the limb it picks as,
    the children whose seats it holds (their tubes take no junction flare:
    the blend is their fillet), its groups, and (round 15) the frame its
    bark is mapped in: a cylinder about `axis` through `c`, `nu` bark tiles
    round it, `v0` the bark's own length along that axis at `c` */
export interface WoodBlend {
  mesh: BlendMesh; ref: string; host: number; kids: number[]; crotch: boolean; groups: BlendGroup[];
  frame: BarkFrame;
}
/** a cylinder the bark is mapped on: about `axis` through `c`, measured
    round from `n1` toward `n2` (round 16: a fork's, the parent tube's own
    ring frame there), `nu` tiles round, `v0` the bark's length at `c` */
export interface BarkFrame { c: V3; axis: V3; nu: number; v0: number; n1?: V3; n2?: V3 }

/** ROUND 16, THE BARK CARRIES ACROSS A FORK (after proctree's matched fork
    rings, BSD, Paul Brunt): the parent limb's tube, made as the drawing
    makes it, its ring frame, wraps and bark length at `t` along its path,
    so a fork blend's bark lines up with the tube it grows from */
export function tubeFrameAt(layout: DemoLayout, li: number, leads: Map<number, { kids: number[]; girth: number; primary: number; s: number }>, T: number, t: number): BarkFrame {
  const spec: TubeSpec = limbTubeSpec(layout, li, leads, T);
  const curve: THREE.CatmullRomCurve3 = new THREE.CatmullRomCurve3(spec.pts.map(vec), false, 'centripetal');
  const fr: { tangents: THREE.Vector3[]; normals: THREE.Vector3[]; binormals: THREE.Vector3[] } = transportFrames(curve, spec.rows, TUBE_WARP);
  const s: number = clamp01((t - spec.dr.s0) / Math.max(1e-6, 1 - spec.dr.s0));
  let best: number = 0, bd: number = Infinity;
  for (let i = 0; i <= spec.rows; i++) { const d: number = Math.abs(TUBE_WARP(i / spec.rows) - s); if (d < bd) { bd = d; best = i; } }
  return {
    c: tup(curve.getPointAt(s)), axis: tup(fr.tangents[best]), n1: tup(fr.normals[best]), n2: tup(fr.binormals[best]),
    nu: spec.nu, v0: spec.v0 + (s * curve.getLength()) / T,
  };
}
/** round 16: a root's section is this many times wider than tall */
export const ROOT_FLAT: number = 1.4;
/** a blend limb's radius inside its tube (its tube covers it away from the
    fillet, so where the two meet there is no seam) */
const BLEND_INSET: number = 0.96;
/** ROUND 15: every fork is a blend, the thickest first, until the forks'
    blends hold this many triangles; the thinner rest take a junction flare
    (drawnRadius), a short lofted fillet in their own tube */
export const FORK_TRI_BUDGET: number = 30000;
const BLEND_C: Map<string, WoodBlend[]> = new Map();

/** the bark's tile, in world units, for a tree (round 15): a fifth of the
    bole's girth at its crotch, so a trunk wears a few tiles round it and a
    thin limb one, its grain the finer for it */
export function barkTile(layout: DemoLayout): number {
  const trunk: DemoLimb | undefined = layout.limbs.find((b: DemoLimb) => b.depth === 0);
  if (trunk === undefined) { throw new Error('semtree-demo: barkTile needs a trunk'); }
  return Math.max(1, limbR(trunk, 0.4) * 1.25);
}

/** the leaders of a layout's bole: per leader group, its limbs and its
    girth (the pipe model's sum of its limbs' areas), and its PRIMARY limb
    (the thickest), the one that draws the shared leader */
export function leaderGroups(layout: DemoLayout): Map<number, { kids: number[]; girth: number; primary: number; s: number }> {
  const out: Map<number, { kids: number[]; girth: number; primary: number; s: number }> = new Map();
  layout.limbs.forEach((b: DemoLimb, i: number) => {
    if (b.lead === undefined) { return; }
    const g: { kids: number[]; girth: number; primary: number; s: number } = out.get(b.lead.g) ?? { kids: [], girth: 0, primary: i, s: b.lead.s };
    g.kids.push(i);
    g.girth += limbR(b, 0) ** 2;
    if (limbR(b, 0) > limbR(layout.limbs[g.primary], 0)) { g.primary = i; }
    out.set(b.lead.g, g);
  });
  for (const g of out.values()) { g.girth = Math.sqrt(g.girth); }
  return out;
}

/** THE BLENDS of a layout's wood: the CROTCH (the trunk, its roots, and its
    LEADERS: each drawn once at its limbs' combined girth, its limbs leaving
    it where they divide each with a fillet of its own size, so no thin limb
    is swallowed), and (round 15) a FORK blend at every fork above it, the
    thickest first, within FORK_TRI_BUDGET. Cached per wood */
export function woodBlends(layout: DemoLayout): WoodBlend[] {
  const ti: number = layout.limbs.findIndex((b: DemoLimb) => b.depth === 0);
  if (ti < 0) { throw new Error('semtree-demo: woodBlends needs a trunk'); }
  const trunk: DemoLimb = layout.limbs[ti];
  const key: string = String(hashString(JSON.stringify([layout.limbs.map((b: DemoLimb) => [b.path[0], b.path[b.path.length - 1], b.r0, b.parent]), layout.roots, layout.props ?? []])));
  const hit: WoodBlend[] | undefined = BLEND_C.get(key);
  if (hit !== undefined) { return hit; }
  const out: WoodBlend[] = [];
  const T: number = barkTile(layout);
  // the bole's girth at its foot, and at the crotch (just under its lowest
  // fork: past its forks the pipe model thins it to a stub)
  const kids0: number[] = layout.limbs.map((_b: DemoLimb, i: number) => i).filter((i: number) => layout.limbs[i].parent === ti);
  const tLow: number = kids0.length === 0 ? 0.9 : Math.min(...kids0.map((i: number) => nearestT(trunk.path, vec(layout.limbs[i].path[0]), 0, 1)));
  const Rb: number = limbR(trunk, 0), Rtop: number = limbR(trunk, Math.max(0, tLow - 0.04));
  const top: V3 = trunk.path[trunk.path.length - 1];
  const tp: V3[] = curvePts(trunk.path, 24);
  const trunkG: BlendGroup = {
    // (round 18: the foot sinks only a little under the ground, its own
    // girth: a ball a girth deep under it read as a mound below the soil)
    pts: [[tp[0][0], tp[0][1] - Rb * BASE.sink, tp[0][2]], ...tp],
    rr: [Rb, ...tp.map((_q: V3, k: number): number => { const s: number = k / 24; return limbR(trunk, s) * (1 + 0.1 * (1 - smoothstep(0, 0.2, s))); })],
    k: 0,
  };
  const groups: BlendGroup[] = [trunkG];
  const leads: Map<number, { kids: number[]; girth: number; primary: number; s: number }> = leaderGroups(layout);
  const D: number = Rtop * 2.6 + Math.max(0, ...kids0.map((i: number) => (layout.limbs[i].lead?.s ?? 0) * pathLength(layout.limbs[i].path)));
  const box: THREE.Box3 = new THREE.Box3();
  for (const q of trunkG.pts) { box.expandByPoint(vec(q)); }
  box.expandByScalar(Rb * 1.4);
  const grow = (q: V3, e: number): void => { box.expandByPoint(vec(q).addScalar(e)); box.expandByPoint(vec(q).addScalar(-e)); };
  for (const i of kids0) {
    const b: DemoLimb = layout.limbs[i];
    const ld: { kids: number[]; girth: number; primary: number; s: number } | undefined = b.lead !== undefined ? leads.get(b.lead.g) : undefined;
    const shared: boolean = ld !== undefined && ld.kids.length > 1 && ld.s > 0;
    const primary: boolean = !shared || (ld as { primary: number }).primary === i;
    const sL: number = shared ? (ld as { s: number }).s : 0;
    const pts: V3[] = curvePts(b.path, 30);
    const keep: V3[] = [], rr: number[] = [];
    const seat0: V3 = b.path[0];
    const Rs: number = limbR(trunk, nearestT(trunk.path, vec(seat0), 0, 1));
    const Dk: number = D - Rtop * 2.6 + Rs * 2.6 + limbR(b, 0) * 2;
    for (let k = 0; k < pts.length; k++) {
      const s: number = k / 30;
      // a leader's mate joins it where they divide (the leader is drawn once)
      if (!primary && s < sL * 0.8) { continue; }
      const own: number = limbR(b, s);
      const G: number = shared ? (ld as { girth: number }).girth : own;
      const r: number = primary && shared ? G + (own - G) * smoothstep(sL * 0.7, sL * 1.25, s) : own;
      keep.push(pts[k]); rr.push(r * BLEND_INSET);
      // (round 18: each limb is blended near its own seat up the trunk)
      const d: number = Math.hypot(pts[k][0] - seat0[0], pts[k][1] - seat0[1], pts[k][2] - seat0[2]);
      if (d <= Dk) { grow(pts[k], r); }
      if (d > Dk + Rs * 3) { break; }
    }
    // the leader meets the bole in a broad fillet; a mate meets its leader in
    // one of its own size, so a thin limb leaves as a thin limb
    const kk: number = primary ? Math.min(Rs * 1.1, (shared ? (ld as { girth: number }).girth : limbR(b, 0)) * 1.6) : limbR(b, sL) * 1.7;
    if (keep.length >= 2) { groups.push({ pts: keep, rr, k: kk }); }
  }
  for (const r of layout.roots) {
    groups.push({ pts: r.path, rr: r.rr, k: r.of === undefined ? Rb * 0.45 : r.rr[0] * 1.2, flat: ROOT_FLAT, ground: trunk.path[0][1] });
    // (the box holds each root whole, its girth and fillet too: a root cut
    // by the box's wall would show as an open shard)
    r.path.forEach((q: V3, k: number) => grow(q, r.rr[k] + Rb * 0.45));
  }
  box.expandByScalar(Rtop * 0.4);
  // (the box's floor lies under every root's tip and the bole's foot, so
  // nothing is cut open there: each closes underground)
  box.min.y = Math.min(...groups.flatMap((g: BlendGroup) => g.pts.map((q: V3, k: number) => q[1] - g.rr[k]))) - Rtop * 0.3;
  // (round 18: but never deeper than BASE.floor girths: what lies under the
  // soil is never seen, and a deep bulb showed through at the ground's edge)
  box.min.y = Math.max(box.min.y, trunk.path[0][1] - Rb * BASE.floor);
  const size: THREE.Vector3 = box.getSize(new THREE.Vector3());
  // about four cells across the bole's crotch radius, never a grid over 400k
  // points (the gradient normals and the smoothing keep the shading smooth)
  const cell: number = Math.max(Rtop / 4.2, Math.cbrt((size.x * size.y * size.z) / 4e5));
  const foot: V3 = trunk.path[0];
  const crotchMesh: BlendMesh = blendSurface(groups, { min: tup(box.min), max: tup(box.max) }, cell);
  // (round 18: the bole's character fades out under its lowest limb's seat)
  const seatY: number = kids0.length === 0 ? top[1] : Math.min(...kids0.map((i: number) => layout.limbs[i].path[0][1]));
  boleCharacter(crotchMesh, foot, seatY, Rb, Rtop, { min: tup(box.min), max: tup(box.max) }, cell);
  out.push({
    mesh: crotchMesh, ref: trunk.ref, host: ti, kids: kids0, crotch: true, groups,
    frame: { c: foot, axis: [0, 1, 0], nu: Math.max(1, Math.round((2 * Math.PI * Rtop) / T)), v0: 0 },
  });
  // ROUND 15: EVERY FORK above the crotch, the thickest first, while the
  // forks' blends stay inside their budget
  const forks: Array<{ i: number; p: number; r: number }> = [];
  layout.limbs.forEach((b: DemoLimb, i: number) => {
    const p: number = b.parent ?? -1;
    if (p < 0 || p === ti || b.depth < 2) { return; }
    forks.push({ i, p, r: limbR(b, 0) });
  });
  forks.sort((a: { r: number; i: number }, b: { r: number; i: number }) => b.r - a.r || a.i - b.i);
  let spent: number = 0;
  for (const fk of forks) {
    if (spent >= FORK_TRI_BUDGET) { break; }
    const host: DemoLimb = layout.limbs[fk.p], kid: DemoLimb = layout.limbs[fk.i];
    const tS: number = nearestT(host.path, vec(kid.path[0]), 0, 1);
    const seatAt: { p: THREE.Vector3; d: THREE.Vector3 } = along(host.path, tS);
    const seat: THREE.Vector3 = seatAt.p;
    const Rp: number = limbR(host, tS);
    const half: number = Rp * 2.2 + fk.r * 1.2;
    const W: number = half * 1.9 + Rp * 2;
    const win = (b: DemoLimb, n: number, k: number): BlendGroup | null => {
      const pts: V3[] = curvePts(b.path, n);
      const keep: V3[] = [], rr: number[] = [];
      pts.forEach((q: V3, j: number) => { if (Math.hypot(q[0] - seat.x, q[1] - seat.y, q[2] - seat.z) <= W) { keep.push(q); rr.push(limbR(b, j / n) * BLEND_INSET); } });
      return keep.length >= 2 ? { pts: keep, rr, k } : null;
    };
    const hn: number = Math.max(24, Math.min(160, Math.ceil(pathLength(host.path) / Math.max(1e-6, Rp * 0.8))));
    const kn: number = Math.max(12, Math.min(80, Math.ceil(pathLength(kid.path) / Math.max(1e-6, fk.r * 0.8))));
    const hg: BlendGroup | null = win(host, hn, 0), kg: BlendGroup | null = win(kid, kn, fk.r * 1.3);
    if (hg === null || kg === null) { continue; }
    const fb: { min: V3; max: V3 } = { min: [seat.x - half, seat.y - half, seat.z - half], max: [seat.x + half, seat.y + half, seat.z + half] };
    // about four cells across the child's girth, two across the parent's
    // radius (the smoothing and the gradient normals keep it round)
    const mesh: BlendMesh = blendSurface([hg, kg], fb, Math.max(Rp / 2.4, fk.r / 1.9, half / 9));
    spent += mesh.idx.length / 3;
    out.push({ mesh, ref: kid.ref, host: fk.p, kids: [fk.i], crotch: false, groups: [hg, kg], frame: tubeFrameAt(layout, fk.p, leads, T, tS) });
  }
  // ROUND 15: each prop root (a theme's dress) joins its limb in a fork
  // blend of its own: the pillar grows out of the limb's underside
  for (const pr of layout.props ?? []) {
    const host: DemoLimb | undefined = layout.limbs[pr.host];
    if (host === undefined) { continue; }
    const tS: number = nearestT(host.path, vec(pr.path[0]), 0, 1);
    const at: THREE.Vector3 = along(host.path, tS).p;
    const Rp: number = limbR(host, tS);
    const half: number = Rp * 2 + pr.r0 * 1.6;
    const W: number = half * 1.9 + Rp * 2;
    const hn: number = Math.max(24, Math.min(160, Math.ceil(pathLength(host.path) / Math.max(1e-6, Rp * 0.8))));
    const hp: V3[] = curvePts(host.path, hn);
    const hk: V3[] = [], hr: number[] = [];
    hp.forEach((q: V3, j: number) => { if (Math.hypot(q[0] - at.x, q[1] - at.y, q[2] - at.z) <= W) { hk.push(q); hr.push(limbR(host, j / hn) * BLEND_INSET); } });
    const pk: V3[] = [tup(at)], prr: number[] = [pr.r0 * BLEND_INSET];
    pr.path.forEach((q: V3, j: number) => { if (Math.hypot(q[0] - at.x, q[1] - at.y, q[2] - at.z) <= W) { pk.push(q); prr.push((pr.r0 + (pr.r1 - pr.r0) * Math.pow(j / (pr.path.length - 1), 1.6)) * BLEND_INSET); } });
    if (hk.length < 2 || pk.length < 2) { continue; }
    const groupsP: BlendGroup[] = [{ pts: hk, rr: hr, k: 0 }, { pts: pk, rr: prr, k: pr.r0 * 1.4 }];
    const fb: { min: V3; max: V3 } = { min: [at.x - half, at.y - half, at.z - half], max: [at.x + half, at.y + half, at.z + half] };
    out.push({ mesh: blendSurface(groupsP, fb, Math.max(Rp / 3, pr.r0 / 2.4, half / 14)), ref: host.ref, host: pr.host, kids: [], crotch: false, groups: groupsP, frame: { c: tup(at), axis: [0, 1, 0], nu: Math.max(1, Math.round((2 * Math.PI * pr.r0) / T)), v0: 0 } });
  }
  if (BLEND_C.size > 32) { BLEND_C.delete(BLEND_C.keys().next().value as string); }
  BLEND_C.set(key, out);
  return out;
}

/** ROUND 18, THE TRUNK FLOWS: no hunch where the limbs leave it. The bole's
    width up its height (about its own axis, the median of 16 bearings'
    widest wood, so a limb leaving on a few bearings does not count), from
    past its roots to just over its lowest limb's seat; `swell` the widest
    over the width where it starts. A trunk that tapers stays near 1; a
    crotch that swells into a mass, as round 17's leaders did, reads well
    over it */
export interface CrotchFlow { swell: number; profile: number[] }
export function crotchFlow(layout: DemoLayout): CrotchFlow {
  const ti: number = layout.limbs.findIndex((b: DemoLimb) => b.depth === 0);
  if (ti < 0) { throw new Error('semtree-demo: crotchFlow needs a layout with a trunk'); }
  const trunk: DemoLimb = layout.limbs[ti];
  const crotch: WoodBlend | undefined = woodBlends(layout).find((b: WoodBlend) => b.crotch);
  if (crotch === undefined) { throw new Error('semtree-demo: crotchFlow needs the crotch blend'); }
  const kids: DemoLimb[] = layout.limbs.filter((b: DemoLimb) => b.parent === ti);
  const Rb: number = limbR(trunk, 0);
  const y0: number = trunk.path[0][1] + Rb * 1.5;
  const seatY: number = kids.length === 0 ? trunk.path[trunk.path.length - 1][1] : Math.min(...kids.map((b: DemoLimb) => b.path[0][1]));
  const y1: number = Math.max(y0 + Rb, seatY + limbR(trunk, 0.5));
  // the trunk's axis at a height
  const axisAt = (y: number): [number, number] => {
    const P: V3[] = trunk.path;
    for (let k = 1; k < P.length; k++) { if (P[k][1] >= y) { const u: number = (y - P[k - 1][1]) / Math.max(1e-9, P[k][1] - P[k - 1][1]); return [P[k - 1][0] + (P[k][0] - P[k - 1][0]) * u, P[k - 1][2] + (P[k][2] - P[k - 1][2]) * u]; } }
    return [P[P.length - 1][0], P[P.length - 1][2]];
  };
  const M: Float32Array = crotch.mesh.pos;
  const steps: number = 12;
  const profile: number[] = [];
  for (let k = 0; k <= steps; k++) {
    const y: number = y0 + ((y1 - y0) * k) / steps;
    const ax: [number, number] = axisAt(y);
    const bins: number[] = new Array(16).fill(0);
    const slab: number = Math.max(Rb * 0.12, (y1 - y0) / (steps * 2));
    for (let v = 0; v < M.length / 3; v++) {
      if (Math.abs(M[v * 3 + 1] - y) > slab) { continue; }
      const dx: number = M[v * 3] - ax[0], dz: number = M[v * 3 + 2] - ax[1];
      const i: number = Math.floor(((Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI)) * 16) % 16;
      bins[i] = Math.max(bins[i], Math.hypot(dx, dz));
    }
    const sorted: number[] = [...bins].sort((a: number, b: number) => a - b);
    profile.push(sorted[8]);
  }
  if (!(profile[0] > 0)) { throw new Error('semtree-demo: crotchFlow found no bole above the roots'); }
  return { swell: Math.max(...profile) / profile[0], profile: profile.map((w: number) => w / profile[0]) };
}

/** ROUND 18, BARE WOOD: every piece of drawn wood carries leaves. `leafless`
    counts twigs with no leaf; `twigTip` is the farthest a twig runs past
    the nearest of its own leaves' stems, and `limbTip` the longest bare tip
    of a limb past the last twig or limb seated on it, both in leaf sizes */
export interface BareWood { leafless: number; twigTip: number; limbTip: number; worst: string[] }
export function bareWood(layout: DemoLayout): BareWood {
  if (!(layout.leafSize > 0) || layout.twigs.length === 0) { throw new Error('semtree-demo: bareWood needs a layout with twigs and a leaf size'); }
  const rows: DemoLeafRow[][] = rowsByTwig(layout.leaves, layout.twigs.length);
  const worst: Array<[number, string]> = [];
  let leafless: number = 0, twigTip: number = 0, limbTip: number = 0;
  layout.twigs.forEach((t: DemoTwig, k: number) => {
    const lv: DemoLeafRow[] = rows[k];
    if (lv.length === 0) { leafless++; worst.push([Infinity, `twig ${k} of ${t.ref} has no leaf`]); return; }
    const end: V3 = (t.path ?? [t.a, t.b])[(t.path ?? [t.a, t.b]).length - 1];
    // (round 18: in each leaf's own size, as a seedling's leaves are drawn
    // far larger than the layout's unit, their stalks reaching as far)
    const d: number = Math.min(...lv.map((f: DemoLeafRow) => Math.hypot(f.pos[0] - end[0], f.pos[1] - end[1], f.pos[2] - end[2]) / Math.max(layout.leafSize, f.size)));
    if (d > twigTip) { twigTip = d; worst.push([d, `twig ${k} of ${t.ref} runs ${d.toFixed(2)} leaves past its leaves`]); }
  });
  // where each limb's last seat lies along it (its twigs' seats and its children's)
  const last: number[] = layout.limbs.map((): number => 0);
  const seatOn = (li: number, p: V3): void => {
    const b: DemoLimb | undefined = layout.limbs[li];
    if (b === undefined) { return; }
    last[li] = Math.max(last[li], nearestT(b.path, vec(p), 0, 1));
  };
  for (const t of layout.twigs) {
    const a: THREE.Vector3 = vec(t.a);
    let best: number = -1, bd: number = Infinity;
    layout.limbs.forEach((b: DemoLimb, i: number) => { if (b.ref !== t.ref) { return; } const d: number = along(b.path, nearestT(b.path, a, 0, 1)).p.distanceTo(a); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { seatOn(best, t.a); }
  }
  layout.limbs.forEach((b: DemoLimb) => { const p: number = b.parent ?? -1; if (p >= 0) { seatOn(p, b.path[0]); } });
  layout.limbs.forEach((b: DemoLimb, i: number) => {
    if (b.depth === 0) { return; }
    const tip: number = pathLength(b.path) * (1 - last[i]) / layout.leafSize;
    if (tip > limbTip) { limbTip = tip; worst.push([tip, `${b.ref} ends ${tip.toFixed(2)} leaves past its last seat`]); }
  });
  return { leafless, twigTip, limbTip, worst: worst.sort((x: [number, string], y: [number, string]) => y[0] - x[0]).slice(0, 4).map((w: [number, string]) => w[1]) };
}

/** the base's shape: how deep the foot sinks, and the blend's floor, in
    foot girths under the ground */
export const BASE: { sink: number; floor: number } = { sink: 0.3, floor: 0.75 };
/** ROUND 18, THE BASE: the bole meets the ground in a modest flare and its
    roots, never a mound. `depth` is how far the wood reaches under the
    ground (in the bole's foot girths), `flare` the bole's own width at the
    ground over its girth (the lower quartile of 32 bearings' widest wood,
    so the roots running out, half the bearings at most, do not count) */
export interface BaseCheck { depth: number; flare: number }
export function baseCheck(layout: DemoLayout): BaseCheck {
  const trunk: DemoLimb | undefined = layout.limbs.find((b: DemoLimb) => b.depth === 0);
  if (trunk === undefined) { throw new Error('semtree-demo: baseCheck needs a layout with a trunk'); }
  const crotch: WoodBlend | undefined = woodBlends(layout).find((b: WoodBlend) => b.crotch);
  if (crotch === undefined) { throw new Error('semtree-demo: baseCheck needs the crotch blend'); }
  const foot: V3 = trunk.path[0];
  const Rb: number = limbR(trunk, 0);
  const P: Float32Array = crotch.mesh.pos;
  // (the ground is y 0: the crown map stands the foot on it)
  let low: number = Infinity;
  const bins: number[] = new Array(32).fill(0);
  for (let v = 0; v < P.length / 3; v++) {
    const x: number = P[v * 3] - foot[0], y: number = P[v * 3 + 1] - foot[1], z: number = P[v * 3 + 2] - foot[2];
    low = Math.min(low, P[v * 3 + 1]);
    if (y < 0 || y > Rb * 0.5) { continue; }
    const i: number = Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * 32) % 32;
    bins[i] = Math.max(bins[i], Math.hypot(x, z));
  }
  const sorted: number[] = [...bins].sort((a: number, b: number) => a - b);
  if (!(sorted[8] > 0)) { throw new Error('semtree-demo: baseCheck found no wood at the ground'); }
  // (the bole's own tube flares at its foot too, where it shows past the blend)
  return { depth: Math.max(0, -low) / Rb, flare: Math.max(sorted[8] / Rb, trunk.flare > 0 ? flareAt(trunk.flare, 0) : 1) };
}

/** ROUND 17, A BOLE WITH CHARACTER (after small-world's jitterGeo, MIT,
    Paul Robello): no perfect cylinder. The bole's section is a little OVAL
    and swells in gentle LUMPS, a smooth deterministic displacement out
    from its axis; it fades away toward the crotch (the leaders keep their
    own round wood), out along the roots, and near the blend's walls, where
    the tubes carry on, so no seam comes back */
export const BOLE: { oval: number; lump: number } = { oval: 0.07, lump: 0.05 };
function boleCharacter(m: BlendMesh, foot: V3, topY: number, Rb: number, Rtop: number, box: { min: V3; max: V3 }, cell: number): void {
  const ph: number = hash01(FORM_SEED, 0x51e) * Math.PI;
  for (let v = 0; v < m.pos.length / 3; v++) {
    const x: number = m.pos[v * 3], y: number = m.pos[v * 3 + 1], z: number = m.pos[v * 3 + 2];
    let wall: boolean = false;
    for (let a = 0; a < 3; a++) { const q: number = m.pos[v * 3 + a]; if (q - box.min[a] < cell * 1.6 || box.max[a] - q < cell * 1.6) { wall = true; } }
    if (wall) { continue; }
    const dx: number = x - foot[0], dz: number = z - foot[2];
    const rho: number = Math.hypot(dx, dz);
    if (rho < 1e-6) { continue; }
    const w: number = (1 - smoothstep(topY - Rtop * 2, topY - Rtop * 0.3, y)) * (1 - smoothstep(Rb * 1.15, Rb * 1.7, rho)) * smoothstep(foot[1] - Rb * 0.3, foot[1] + Rb * 0.2, y);
    if (w <= 0) { continue; }
    const phi: number = Math.atan2(dz, dx), hy: number = (y - foot[1]) / Math.max(1e-6, Rb);
    const lump: number = Math.sin(3 * phi + 0.7 + 0.4 * hy) * Math.sin(1.3 * hy + 0.4) * 0.6 + Math.sin(5 * phi + 2.1 * hy + 1.9) * 0.4;
    const k: number = 1 + w * (BOLE.oval * Math.cos(2 * (phi - ph)) + BOLE.lump * lump);
    m.pos[v * 3] = foot[0] + dx * k;
    m.pos[v * 3 + 2] = foot[2] + dz * k;
  }
}

/** BARK GRAIN (round 14b): a gentle vertical grain, a few percent of light
    and dark running along the wood, never patches */
const grain = (th: number, along: number): number => 0.975 + 0.025 * Math.sin(th * 14 + 0.5 * Math.sin(along * 0.015));

/** where a tag's leaves gather (in the tree's frame): what a near camera aims at */
export interface DemoSpot { tag: string; c: V3; r: number; n: number; leaf: number }

export interface DemoTreeStats {
  theme: DemoTheme; leaf: DemoLeaf; palette: DemoPaletteId;
  notes: number; tags: number; leaves: number; limbs: number; twigs: number;
  leafTris: number;                                  // one near card
  tris: { wood: number; twigs: number; canopy: number; near: number; mid: number; far: number };
  draws: { near: number; mid: number; far: number }; // per LOD tier, wood included
  layoutMs: number; buildMs: number;
}

const finite3 = (v: V3): boolean => Array.isArray(v) && v.length === 3 && v.every((x: number) => Number.isFinite(x));

/** fail fast on a malformed layout: a NaN would draw nothing, silently */
function checkLayout(l: DemoLayout): void {
  if (l.leaves.length === 0) { throw new Error('semtree-demo: a layout with no leaves'); }
  if (l.limbs.length === 0) { throw new Error('semtree-demo: a layout with no wood'); }
  for (const b of l.limbs) {
    if (b.path.length < 2 || !b.path.every(finite3) || !Number.isFinite(b.r0) || !Number.isFinite(b.r1)) {
      throw new Error(`semtree-demo: limb "${b.ref}" has a non finite path or radius`);
    }
  }
  for (const t of l.twigs) {
    if (!finite3(t.a) || !finite3(t.b) || !Number.isFinite(t.r) || (t.path !== undefined && (t.path.length < 2 || !t.path.every(finite3))) || (t.r1 !== undefined && !Number.isFinite(t.r1))) {
      throw new Error(`semtree-demo: twig on "${t.ref}" is non finite`);
    }
  }
  (l.props ?? []).forEach((pr: DemoProp, k: number) => {
    if (!Number.isInteger(pr.host) || pr.host < 0 || pr.host >= l.limbs.length) { throw new Error(`semtree-demo: prop root ${k} hangs from limb ${pr.host}, of ${l.limbs.length}`); }
    if (pr.path.length < 2 || !pr.path.every(finite3) || !(pr.r0 > 0) || !(pr.r1 > 0)) { throw new Error(`semtree-demo: prop root ${k} has a non finite path or radius`); }
  });
  (l.roots ?? []).forEach((r: DemoRoot, k: number) => {
    if (r.path.length < 2 || r.path.length !== r.rr.length || !r.path.every(finite3) || !r.rr.every((x: number) => x > 0)) { throw new Error(`semtree-demo: root ${k} has a non finite path or radius`); }
  });
  for (const f of l.leaves) {
    if (!finite3(f.pos) || !finite3(f.fwd) || !finite3(f.up) || !(f.size > 0) || !Number.isFinite(f.age)) {
      throw new Error(`semtree-demo: leaf "${f.ref}" has a non finite pose, size, or age`);
    }
  }
}

/** the color a note's leaf wears: young to old by age, an accent for a few,
    a faint shared hue per category, and a lightness jitter */
export function leafColor(row: Pick<DemoLeafRow, 'ref' | 'cat' | 'age'>, pal: DemoPalette, out: THREE.Color): THREE.Color {
  const h: number = hashString(row.ref);
  out.setHex(pal.young).lerp(new THREE.Color(pal.old), Math.pow(row.age, 0.85));
  if (pal.accent.length > 0 && hash01(h, 0x51) < pal.accentRate) {
    out.lerp(new THREE.Color(pal.accent[Math.floor(hash01(h, 0x52) * pal.accent.length)]), 0.65);
  }
  const hsl: { h: number; s: number; l: number } = { h: 0, s: 0, l: 0 };
  out.getHSL(hsl);
  const catShift: number = (hash01(hashString(row.cat), 0x53) - 0.5) * 0.05;
  out.setHSL((hsl.h + catShift + 1) % 1, hsl.s, Math.min(1, hsl.l * (0.88 + 0.24 * hash01(h, 0x54))));
  return out;
}

/** the canopy mass, under the note leaves, so a crown reads full (no sky
    through it) while every leaf still sits on the surface. ROUND 18: ONE
    CLUMP PER INDEX FILE (per tag, TUFT_TWIGS twigs to a clump in a large
    one), not per twig: a clump is that branch's
    foliage, so the masses follow the tree's structure instead of standing
    as more countable things among the notes. Each is fitted to its tag's
    leaves (across and along their spread, in their crown frame), sunk a
    leaf behind them, a shade darker, and knows its tag so focus can dim and
    shrink it with them. A fixed colour heart (a daisy's) stays one per twig,
    at its flower head; a theme with level pads (`massLevel`, the bonsai)
    lays each flat, as a pad of foliage lies. Null when the species has none */
function canopyOf(layout: DemoLayout, pal: DemoPalette, centre: THREE.Vector3): { near: THREE.InstancedMesh; mid: THREE.InstancedMesh } | null {
  if (!(layout.mass > 0) || layout.twigs.length === 0) { return null; }
  // round 18: the mass grows in with the tree's age (TUFT_AGE): a young
  // crown is open, its structure and its note leaves plain; an old one fills
  const grownIn: number = smoothstep(TUFT_AGE[0], TUFT_AGE[1], Math.max(growthOf(layout.notes, layout.tags).age, layout.aged ?? 0));
  if (!(grownIn > 0) || (layout.notes < SPROUT_NOTES && layout.grow !== 'vigor')) { return null; }
  const hearts: boolean = layout.massColor !== null;
  // a tag's twigs in order, TUFT_TWIGS to a clump (a tag of a hundred notes
  // spans a curved patch of the crown no one clump can fit)
  const nth: Map<number, number> = new Map(), seen: Map<string, number> = new Map();
  for (const f of layout.leaves) {
    if (nth.has(f.twig)) { continue; }
    const k: number = seen.get(f.tag) ?? 0;
    nth.set(f.twig, k);
    seen.set(f.tag, k + 1);
  }
  const groups: Map<string, DemoLeafRow[]> = new Map();
  for (const f of layout.leaves) {
    if (layout.twigs[f.twig] === undefined) { throw new Error(`semtree-demo: leaf "${f.ref}" names twig ${f.twig}, of ${layout.twigs.length}`); }
    const key: string = hearts ? `${f.twig}` : `${f.tag}#${Math.floor((nth.get(f.twig) ?? 0) / TUFT_TWIGS)}`;
    const g: DemoLeafRow[] | undefined = groups.get(key);
    if (g === undefined) { groups.set(key, [f]); } else { g.push(f); }
  }
  const geo: THREE.BufferGeometry = cachedGeo('canopy', canopyTuft);
  const mat: THREE.MeshStandardMaterial = leafMaterial(pal.glow * 0.5, THREE.FrontSide);
  const near: THREE.InstancedMesh = new THREE.InstancedMesh(geo, mat, groups.size);
  const mid: THREE.InstancedMesh = new THREE.InstancedMesh(geo, mat, groups.size);
  const [ax, ay, az] = layout.massShape;
  const m4: THREE.Matrix4 = new THREE.Matrix4(), rot: THREE.Matrix4 = new THREE.Matrix4();
  const q: THREE.Quaternion = new THREE.Quaternion();
  const a: THREE.Vector3 = new THREE.Vector3(), b: THREE.Vector3 = new THREE.Vector3(), c: THREE.Vector3 = new THREE.Vector3();
  const col: THREE.Color = new THREE.Color(), sum: THREE.Color = new THREE.Color();
  const tags: string[] = [];
  const hsl: { h: number; s: number; l: number } = { h: 0, s: 0, l: 0 };
  const deep: THREE.Color = new THREE.Color(pal.old);
  let n: number = 0;
  for (const lv of groups.values()) {
    const nrm: THREE.Vector3 = new THREE.Vector3();
    c.set(0, 0, 0);
    sum.setRGB(0, 0, 0);
    let size: number = 0;
    for (const f of lv) { c.add(a.fromArray(f.pos)); nrm.add(b.fromArray(f.nrm)); sum.add(leafColor(f, pal, col)); size += f.size; }
    c.divideScalar(lv.length);
    size /= lv.length;
    if (nrm.lengthSq() < 1e-9) { nrm.copy(UP); }
    nrm.normalize();
    // a level pad lies flat, its thin side up
    const up: THREE.Vector3 = layout.massLevel === true ? UP.clone() : nrm;
    // its long way: the leaves' farthest pair, across the crown
    let far: number = 0;
    const dir: THREE.Vector3 = new THREE.Vector3();
    for (const f of lv) { a.fromArray(f.pos).sub(c); if (a.lengthSq() > far) { far = a.lengthSq(); dir.copy(a); } }
    if (lv.length < 2) { dir.copy(vec(layout.twigs[lv[0].twig].b)).sub(vec(layout.twigs[lv[0].twig].a)); }
    dir.addScaledVector(up, -dir.dot(up));
    if (dir.lengthSq() < 1e-9) { dir.copy(basisAround(up)[0]); }
    dir.normalize();
    const side: THREE.Vector3 = new THREE.Vector3().crossVectors(up, dir).normalize();
    let ex: number = 0, es: number = 0;
    for (const f of lv) { a.fromArray(f.pos).sub(c); ex = Math.max(ex, Math.abs(a.dot(dir))); es = Math.max(es, Math.abs(a.dot(side))); }
    // (a fixed colour heart, a daisy's, sits right at its flower head; the
    // rest sink a leaf behind their notes, so the notes ride the mass)
    if (!hearts) { c.addScaledVector(nrm, -size * 1.3); }
    const k: number = 1.5 * layout.mass * grownIn;
    rot.makeBasis(side, up, dir);
    q.setFromRotationMatrix(rot);
    const cap: number = layout.massAcross === undefined ? Infinity : layout.massAcross * size;
    const sx: number = Math.min(cap, (es + size * 0.9) * ax * k), sz: number = Math.min(cap, (ex + size * 0.9) * az * k);
    const sy: number = Math.min(cap, Math.max(size * 0.45, Math.min(sx, sz) * (ay / Math.max(ax, az))));
    m4.compose(c.sub(centre), q, new THREE.Vector3(sx, sy, sz));
    near.setMatrixAt(n, m4);
    mid.setMatrixAt(n, m4);
    sum.multiplyScalar(1 / lv.length);
    // a clump is the leaves' own mean drawn toward the palette's deep
    // tone, so the leaves ride it as highlights (a plain average of greens
    // drifts toward olive)
    sum.lerp(deep, TUFT_DEEP);
    sum.getHSL(hsl);
    sum.setHSL(hsl.h, Math.min(1, hsl.s * TUFT_SAT), hsl.l * TUFT_VALUE);
    if (hearts) { sum.setHex(layout.massColor as number); }
    near.setColorAt(n, sum);
    mid.setColorAt(n, sum);
    tags.push(lv[0].tag);
    n++;
  }
  for (const im of [near, mid]) {
    im.count = n;
    im.castShadow = im === near;
    im.receiveShadow = true;
    im.userData = { semtreePart: 'canopy', tags };
    im.computeBoundingSphere();
  }
  // its own tier key: a canopy clump is no note, so a pick by tier never lands on one
  near.userData.canopyTier = 0;
  mid.userData.canopyTier = 1;
  return { near, mid };
}

/** ROUND 12: the canopy mass sits a clear step darker than the leaves riding
    it (drawn further toward the palette's deep tone, and lower in value),
    so the crown reads as one closed mass while every note leaf stands out
    on it as its own shape, never smeared into it */
const TUFT_DEEP: number = 0.72;
/** (round 18: the mass reads as shade, not as a leaf or a fruit: lower
    in value and a little greyer than its leaves) */
const TUFT_VALUE: number = 0.55;
/** round 18: a clump gathers at most this many of one tag's twigs */
const TUFT_TWIGS: number = 3;
const TUFT_SAT: number = 0.8;
/** round 18: the mass grows in between these ages (growthOf): none in a
    sapling (a dozen to a hundred notes), full by a mature crown */
const TUFT_AGE: [number, number] = [0.3, 0.65];

/** a canopy TUFT (round 18, replacing round 4's leaf cards): a CLOUD of
    soft rounded bumps, no leaf shapes on it. Round 4's tuft was a ball of
    small leaf cards; once round 18 bounded the tufts those cards grew as big
    as the note leaves, and in a small crown they read as notes. A single
    smooth egg then read as one more giant leaf. So the mass is a cumulus:
    a core and a ring of smaller bumps round it, flattened, lighter on top,
    each bump smooth shaded. The NOTE LEAVES ARE THE ONLY LEAVES. 560
    triangles */
function canopyTuft(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const bumps: Array<[number, number, number, number]> = [[0, 0.05, 0, 0.6]];
  for (let i = 0; i < 6; i++) {
    const th: number = i * GOLDEN * 1.31 + 0.4;
    const out: number = 0.48 + 0.1 * Math.sin(i * 2.7);
    bumps.push([Math.cos(th) * out, 0.12 * Math.sin(i * 1.9), Math.sin(th) * out, 0.38 + 0.08 * Math.cos(i * 1.3)]);
  }
  for (const [x, y, z, r] of bumps) {
    const g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(r, 1);
    g.deleteAttribute('uv');
    g.translate(x, y, z);
    parts.push(g);
  }
  const g: THREE.BufferGeometry = mergeGeometries(parts) as THREE.BufferGeometry;
  for (const q of parts) { q.dispose(); }
  const p: THREE.BufferAttribute = g.attributes.position as THREE.BufferAttribute;
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    // flattened, the underside drawn in so the mass hangs from its leaves
    const y: number = p.getY(i);
    p.setY(i, (y < 0 ? y * 0.7 : y) * 0.8);
    const sh: number = 0.55 + 0.4 * clamp01((y + 0.6) / 1.2);
    col.push(sh, sh, sh);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** round 19: a sprout's stem and shoots, its leaves' rise (degrees above
    the level) and its palette, fresh green whatever the theme */
const SPROUT_GREEN: number = 0x6f9a3c;
const SPROUT_RISE: number = 60;
/** round 20: a VIGOR shoot's girth over a twig's per root of its leaves, and its share of the twig green */
const SHOOT_GIRTH: number = 0.6;
const SHOOT_GREEN: number = 0.3;
export const SPROUT_PALETTE: DemoPaletteId = 'spring';
const SHARI: THREE.Color = new THREE.Color(0xcfc6b4);
const COPPER: THREE.Color = new THREE.Color(0xb8743c);

/** a box or cylinder made a wood piece: no uv (the tubes have none), one
    vertex colour, so it merges with the limbs */
function woodPiece(g: THREE.BufferGeometry, color: THREE.Color): THREE.BufferGeometry {
  // (round 15: the wood carries bark UVs; a paper tag or a cord a flat one)
  const nuv: number = (g.attributes.position as THREE.BufferAttribute).count;
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(nuv * 2).fill(0), 2));
  const n: number = (g.attributes.position as THREE.BufferAttribute).count;
  const col: number[] = [];
  for (let i = 0; i < n; i++) { col.push(color.r, color.g, color.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** THE BONSAI'S DRESS (round 7), each piece only where the species asks:
    copper WIRE spiralling the trunk and the first limbs (it follows the
    bark at the bark's own radius), two silvered JIN stubs off the trunk, a
    NEBARI of surface roots flaring from its foot, and paper HANG TAGS on
    twine from the tag sites (the first two levels), each facing out */
function bonsaiDress(layout: DemoLayout, bark: number): Array<{ geo: THREE.BufferGeometry; ref: string }> {
  const out: Array<{ geo: THREE.BufferGeometry; ref: string }> = [];
  const trunk: DemoLimb | undefined = layout.limbs.find((l: DemoLimb) => l.depth === 0);
  if (trunk === undefined) { return out; }
  const R: number = trunk.r0;
  const ls: number = layout.leafSize;
  const radiusAt = (l: DemoLimb, s: number): number => limbR(l, s);
  if (layout.wire > 0) {
    for (const l of layout.limbs) {
      // only wood thick enough to be wired: on a thin limb a coil reads as a sleeve
      // (round 13: the strong first limbs only: the trunk's coil stood off
      // its swelling bark, and a thin limb's read as a sleeve)
      if (l.depth !== 1 || l.r0 < ls * 0.5) { continue; }
      const len: number = pathLength(l.path);
      const turns: number = Math.max(4, Math.min(14, len / (Math.max(l.r0, ls * 0.1) * 2.6)));
      const s0: number = 0.12, s1: number = 0.6;
      const pts: V3[] = [];
      // enough points a turn that a fat trunk's coil reads round, never a zigzag
      const steps: number = Math.ceil(turns * 24);
      for (let k = 0; k <= steps; k++) {
        const s: number = s0 + (s1 - s0) * (k / steps);
        const at: { p: THREE.Vector3; d: THREE.Vector3 } = along(l.path, s);
        const [u, v] = basisAround(at.d);
        const th: number = (k / steps) * turns * Math.PI * 2;
        const w: THREE.Vector3 = at.p.addScaledVector(u, Math.cos(th) * radiusAt(l, s) * 1.08).addScaledVector(v, Math.sin(th) * radiusAt(l, s) * 1.08);
        w.y = Math.max(1, w.y);
        pts.push(tup(w));
      }
      const wr: number = Math.min(l.r0 * 0.12, Math.max(ls * 0.015, l.r0 * 0.04));
      out.push({ geo: tube(pts, (): number => wr, steps, 4, (_s: number, _t: number, o: THREE.Color): THREE.Color => o.copy(COPPER)), ref: l.ref });
    }
  }
  if (layout.shari > 0) {
    // JIN: two stubs of bleached deadwood, thinning to a point
    [0.58, 0.76].forEach((s: number, k: number) => {
      const at: { p: THREE.Vector3; d: THREE.Vector3 } = along(trunk.path, s);
      const th: number = Math.PI * 0.85 + (k === 0 ? 0.5 : -0.4);
      const dir: THREE.Vector3 = new THREE.Vector3(Math.cos(th), 0.7, Math.sin(th)).normalize();
      const a: THREE.Vector3 = at.p.clone().addScaledVector(dir, radiusAt(trunk, s) * 0.6);
      const pts: V3[] = [0, 0.35, 0.7, 1].map((f: number): V3 => tup(a.clone().addScaledVector(dir, R * 3.2 * f).add(new THREE.Vector3(0, R * 0.4 * f * f, 0))));
      out.push({ geo: tube(pts, (f: number): number => Math.max(0.2, radiusAt(trunk, s) * 0.22 * (1 - f)), 6, 5, (_s: number, _t: number, o: THREE.Color): THREE.Color => o.copy(SHARI)), ref: trunk.ref });
    });
  }
  // (round 14b: the NEBARI is the form's own roots, shown more: no spikes)
  if (layout.hangTags) {
    // HANG TAGS on twine from each tag site of the first two levels
    const twine: THREE.Color = new THREE.Color(0xc8ad7f), paper: THREE.Color = new THREE.Color(0xf3e7c9);
    for (const l of layout.limbs) {
      if (l.depth < 1 || l.depth > 2) { continue; }
      const at: { p: THREE.Vector3; d: THREE.Vector3 } = along(l.path, 0.32);
      const drop: number = ls * 0.8;
      if (at.p.y - drop - ls * 0.4 < 2) { continue; }
      const top: THREE.Vector3 = at.p.clone().add(new THREE.Vector3(0, -radiusAt(l, 0.32), 0));
      const cord: THREE.BufferGeometry = woodPiece(new THREE.CylinderGeometry(ls * 0.012, ls * 0.012, drop, 4, 1, true), twine);
      cord.translate(top.x, top.y - drop / 2, top.z);
      out.push({ geo: cord, ref: l.ref });
      const card: THREE.BufferGeometry = woodPiece(new THREE.BoxGeometry(ls * 0.34, ls * 0.48, ls * 0.025), paper);
      card.rotateY(Math.atan2(top.x, top.z));
      card.translate(top.x, top.y - drop - ls * 0.22, top.z);
      out.push({ geo: card, ref: l.ref });
    }
  }
  return out;
}

/* --- VOXEL: the grid, its cubes, its block wood ------------------------------------ */

/** a layout's voxel grid: from the trunk's foot, `block` its wood's block
    edge, `step` the lattice a grid leaf's cube snaps to (the half block;
    VOXEL.step leaf cells on a theme without block wood). Round 21: `even`
    when the bole is an even number of blocks across (blockWidth): the
    lattice then stands half a block over from the trunk's foot, so the
    trunk's axis runs up a corner between its blocks and a 2 x 2 column can
    be drawn (a lattice centred on the axis only ever draws odd widths).
    The leaves' lattice (the half block) is the same either way */
export interface VoxelGrid { origin: V3; block: number; step: number; cell: number; even: boolean }
export function voxelGrid(layout: DemoLayout): VoxelGrid {
  const trunk: DemoLimb | undefined = layout.limbs.find((b: DemoLimb) => b.depth === 0);
  const foot: V3 = trunk !== undefined ? [trunk.path[0][0], trunk.path[0][1], trunk.path[0][2]] : [0, 0, 0];
  const cell: number = layout.cell ?? layout.leafSize;
  // (the theme's block is a mature tree's; a young tree's is its trunk's
  // radius at the bole, so the trunk is two blocks across and its limbs
  // thinner than it, never under VOXEL.minBlock cells; see VOXEL)
  const mature: number = layout.blocks ?? cell * 2 * VOXEL.step;
  const block: number = layout.blocks !== undefined && trunk !== undefined ? Math.min(mature, Math.max(VOXEL.minBlock * cell, limbR(trunk, VOXEL.bole))) : mature;
  const even: boolean = trunk !== undefined && blockWidth(limbR(trunk, VOXEL.bole), block) % 2 === 0;
  const origin: V3 = even ? [foot[0] + block / 2, foot[1], foot[2] + block / 2] : foot;
  return { origin, block, step: block / 2, cell, even };
}
/** how many blocks across a limb of radius r is drawn (VOXEL.round) */
export function blockWidth(r: number, block: number): number {
  return Math.max(1, Math.round((2 * r) / block + VOXEL.round));
}

/** THE GRID LEAVES' CUBES (the drawn cube only; the layout's anchor, the
    canonical one, is left alone): each note's cube middle on the grid's
    lattice, as near its anchor as the lattice allows (at most sqrt(3)/2 of
    a step, inside ANCHOR_TOL), taking a free spot within the tolerance if
    a neighbour's cube already holds the nearest one, so no two notes share
    a cube. `anchor` is each drawn cube's anchor (its top face's middle), the
    blade the page points at; `size` the one leaf size every cube is drawn
    at: an edge of VOXEL.cube leaf cells, grown toward the leaf's LOOK
    (DemoLayout.look, 2026-11-14) as far as the anchors allow: the largest
    edge up to the look's at which no more cubes MEET a neighbour (sink
    more than VOXEL.meet of an edge into one; a shallower touch is two
    blocks of one blocky crown) than at VOXEL.cube, found by halving. A
    sprout's three notes sit a sixth of a cell apart, so its cubes stay as
    they were; a 30 note garden's, a half cell apart on their twigs, grow
    to most of their look */
export function gridCubes(layout: DemoLayout, stem: number = layout.stem): { centre: V3[]; anchor: V3[]; size: number } {
  const G: VoxelGrid = voxelGrid(layout);
  const tol: number = ANCHOR_TOL * G.cell;
  const reach: number = Math.ceil(tol / G.step);
  const anchors: V3[] = layout.leaves.map((f: DemoLeafRow): V3 => anchorOf(f, stem));
  // (a sprout's cubes nest as a cluster: VOXEL.nest apart, not VOXEL.meet)
  const sprout: boolean = layout.notes < SPROUT_NOTES;
  const touch: number = sprout ? VOXEL.nest : 1 - VOXEL.meet;
  // the cubes laid at one edge: their middles, and how many met a neighbour
  const lay = (edge: number): { centre: V3[]; met: number } => {
    const size: number = edge / (2 * CUBE.h);
    const off: V3 = cubeOffset().map((v: number) => v * size) as V3;
    const taken: Map<string, V3[]> = new Map();
    const bin = (p: V3): number[] => p.map((v: number) => Math.floor(v / edge));
    const sep = (p: V3): number => {
      const b: number[] = bin(p);
      let best: number = Infinity;
      for (let x = -1; x <= 1; x++) { for (let y = -1; y <= 1; y++) { for (let z = -1; z <= 1; z++) {
        for (const q of taken.get(`${b[0] + x},${b[1] + y},${b[2] + z}`) ?? []) { best = Math.min(best, Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2]))); }
      } } }
      return best;
    };
    const put = (p: V3): void => { const k: string = bin(p).join(','); const a: V3[] | undefined = taken.get(k); if (a === undefined) { taken.set(k, [p]); } else { a.push(p); } };
    const pull = (p: V3): void => { const a: V3[] | undefined = taken.get(bin(p).join(',')); if (a !== undefined) { a.splice(a.indexOf(p), 1); } };
    const spots: V3[][] = anchors.map((A: V3): V3[] => {
      const want: V3 = [A[0] + off[0], A[1] + off[1], A[2] + off[2]];
      const L: number[] = want.map((v: number, k: number) => Math.round((v - G.origin[k]) / G.step));
      const cands: Array<{ p: V3; d: number }> = [];
      for (let x = -reach; x <= reach; x++) { for (let y = -reach; y <= reach; y++) { for (let z = -reach; z <= reach; z++) {
        const p: V3 = [G.origin[0] + (L[0] + x) * G.step, G.origin[1] + (L[1] + y) * G.step, G.origin[2] + (L[2] + z) * G.step];
        const d: number = Math.hypot(p[0] - want[0], p[1] - want[1], p[2] - want[2]);
        if (d <= tol || (x === 0 && y === 0 && z === 0)) { cands.push({ p, d }); }
      } } }
      return cands.sort((a, b) => a.d - b.d).map((c) => c.p);
    });
    // the nearest spot clear of every cube laid, else the clearest one
    const pick = (cands: V3[]): { p: V3; clear: number } => {
      let p: V3 = cands[0], clear: number = -1;
      for (const c of cands) {
        const s: number = sep(c);
        if (s >= edge * 0.999) { return { p: c, clear: s }; }
        if (s > clear + 1e-9) { clear = s; p = c; }
      }
      return { p, clear };
    };
    const centre: V3[] = [], clear: number[] = [];
    spots.forEach((cands: V3[]) => { const c = pick(cands); put(c.p); centre.push(c.p); clear.push(c.clear); });
    // (round 22: a cube that met a neighbour is picked again with every
    // other cube laid: the first pass knew only the earlier ones, and had
    // parked one in the way of the next; two rounds settle the few)
    for (let round = 0; round < 2; round++) {
      let moved: boolean = false;
      // (each cube's clearance as every cube now lies, not as it was laid)
      centre.forEach((p: V3, i: number) => { pull(p); clear[i] = sep(p); put(p); });
      centre.forEach((p: V3, i: number) => {
        if (clear[i] >= edge * touch) { return; }
        pull(p);
        const c = pick(spots[i]);
        put(c.p);
        if (c.p !== p) { moved = true; }
        centre[i] = c.p; clear[i] = c.clear;
      });
      if (!moved) { break; }
    }
    let met: number = 0;
    centre.forEach((p: V3) => { pull(p); if (sep(p) < edge * touch) { met++; } put(p); });
    return { centre, met };
  };
  const floor: number = VOXEL.cube * G.cell, top: number = floor * Math.max(1, layout.look ?? 1) * (sprout ? VOXEL.sproutCube / VOXEL.cube : 1);
  let edge: number = floor, best: { centre: V3[]; met: number } = lay(floor);
  if (top > floor * (1 + 1e-6)) {
    const atTop: { centre: V3[]; met: number } = lay(top);
    if (atTop.met <= best.met) { edge = top; best = atTop; } else {
      let lo: number = floor, hi: number = top;
      for (let i = 0; i < 6; i++) {
        const mid: number = (lo + hi) / 2;
        const t: { centre: V3[]; met: number } = lay(mid);
        if (t.met <= best.met) { lo = mid; edge = mid; best = t; } else { hi = mid; }
      }
    }
  }
  const size: number = edge / (2 * CUBE.h);
  const off: V3 = cubeOffset().map((v: number) => v * size) as V3;
  return { centre: best.centre, anchor: best.centre.map((p: V3): V3 => [p[0] - off[0], p[1] - off[1], p[2] - off[2]]), size };
}

/** a path STEPPED on the grid's lattice: each point snapped to it, and
    each run between them walked one axis at a time (across, then along,
    then up), so a twig climbs as a stair of square sticks */
export function stairs(path: V3[], G: VoxelGrid): V3[] {
  const snap = (p: V3): V3 => p.map((v: number, k: number) => G.origin[k] + Math.round((v - G.origin[k]) / G.step) * G.step) as V3;
  const out: V3[] = [snap(path[0])];
  for (let i = 1; i < path.length; i++) {
    const q: V3 = snap(path[i]);
    for (const k of [0, 2, 1]) {
      const last: V3 = out[out.length - 1];
      if (Math.abs(last[k] - q[k]) < 1e-9) { continue; }
      const n: V3 = [last[0], last[1], last[2]];
      n[k] = q[k];
      out.push(n);
    }
  }
  if (out.length === 1) { out.push([out[0][0], out[0][1] + G.step, out[0][2]]); }
  return out;
}

/** VOXEL WOOD: the form's own trunk, limbs and roots, rasterised onto the
    grid (round 21: a limb is blockWidth blocks across, the blocks within
    that square of the limb's line, always the block it runs through, so a
    fine limb is a single run stepping block by block; the trunk's width
    takes the lattice's parity, so it is one column, or 2 x 2, or 3 x 3),
    and only the open faces drawn. Each face painted (a light cut top, warm
    sides lighter at the top edge, a shaded underside, each block a touch
    its own), its corners shaded in by the blocks round them (ambient
    occlusion), so the edges read soft. ONE indexed mesh, the trunk's span
    first (its roots with it), one span per limb, for picking and the dress */
export function blockWood(layout: DemoLayout, bark: THREE.Color): { geo: THREE.BufferGeometry; ranges: Array<{ start: number; ref: string }>; blocks: number } {
  const G: VoxelGrid = voxelGrid(layout);
  const B: number = G.block, O: V3 = G.origin;
  const K = (i: number, j: number, k: number): number => ((i + 1024) * 2048 + (j + 1024)) * 2048 + (k + 1024);
  const own: Map<number, number> = new Map();
  const order: number[][] = [];
  // (the trunk's width keeps the lattice's parity: thinner by one where its
  // own would break it, so a 2 x 2 bole never grows a 3 x 3 collar)
  const parity = (w: number): number => (G.even ? (w % 2 === 1 ? Math.max(2, w - 1) : w) : (w % 2 === 0 ? Math.max(1, w - 1) : w));
  const fill = (o: number, path: V3[], radius: (s: number) => number, trunk: boolean): void => {
    const len: number = pathLength(path);
    const n: number = Math.max(2, Math.ceil(len / (B / 3)));
    const list: number[] = order[o] ?? (order[o] = []);
    for (let q = 0; q <= n; q++) {
      const s: number = q / n;
      const p: THREE.Vector3 = along(path, s).p;
      const w: number = trunk ? parity(blockWidth(radius(s), B)) : blockWidth(radius(s), B);
      // the blocks whose middles lie within the width's square of the line
      // (a width of one: the block the line runs through, and no other)
      const re: number = ((w - 1) * B) / 2 + 1e-6;
      const i0: number = Math.round((p.x - re - O[0]) / B), i1: number = Math.round((p.x + re - O[0]) / B);
      const j0: number = Math.floor((p.y - re - O[1]) / B), j1: number = Math.floor((p.y + re - O[1]) / B);
      const k0: number = Math.round((p.z - re - O[2]) / B), k1: number = Math.round((p.z + re - O[2]) / B);
      const ip: number = Math.round((p.x - O[0]) / B), jp: number = Math.floor((p.y - O[1]) / B), kp: number = Math.round((p.z - O[2]) / B);
      for (let i = i0; i <= i1; i++) { for (let j = Math.max(0, j0); j <= j1; j++) { for (let k = k0; k <= k1; k++) {
        const inside: boolean = (i === ip && j === jp && k === kp)
          || Math.max(Math.abs(O[0] + i * B - p.x), Math.abs(O[1] + (j + 0.5) * B - p.y), Math.abs(O[2] + k * B - p.z)) <= re;
        if (!inside) { continue; }
        const key: number = K(i, j, k);
        if (!own.has(key)) { own.set(key, o); list.push(i, j, k); }
      } } }
    }
  };
  const ti: number = layout.limbs.findIndex((b: DemoLimb) => b.depth === 0);
  const seq: number[] = [ti, ...layout.limbs.map((_b: DemoLimb, i: number) => i).filter((i: number) => i !== ti)];
  seq.forEach((li: number, o: number) => {
    const b: DemoLimb = layout.limbs[li];
    fill(o, b.path, (s: number): number => limbR(b, s) * (b.depth === 0 ? flareAt(b.flare, s) : 1), b.depth === 0);
    if (o === 0) {
      for (const r of layout.roots) { fill(0, r.path, (s: number): number => { const x: number = s * (r.rr.length - 1), k: number = Math.min(r.rr.length - 2, Math.floor(x)); return r.rr[k] + (r.rr[k + 1] - r.rr[k]) * (x - k); }, false); }
    }
  });
  const has = (i: number, j: number, k: number): number => (j >= 0 && own.has(K(i, j, k)) ? 1 : 0);
  const pos: number[] = [], nrm: number[] = [], col: number[] = [], idx: number[] = [];
  const ranges: Array<{ start: number; ref: string }> = [];
  const cut: THREE.Color = bark.clone().lerp(new THREE.Color(0xf0d6ae), 0.4);
  const cc: THREE.Color = new THREE.Color();
  const AO: number[] = [0.56, 0.72, 0.87, 1];
  let blocks: number = 0;
  order.forEach((list: number[] | undefined, o: number) => {
    if (list === undefined || list.length === 0) { return; }
    ranges.push({ start: idx.length / 3, ref: layout.limbs[seq[o]].ref });
    for (let q = 0; q < list.length; q += 3) {
      const i: number = list[q], j: number = list[q + 1], k: number = list[q + 2];
      blocks++;
      const c: V3 = [O[0] + i * B, O[1] + (j + 0.5) * B, O[2] + k * B];
      const jit: number = 0.92 + 0.14 * hash01(hashU32(i * 73856093 ^ j * 19349663, k * 83492791), 0x7b);
      for (const [n, u, v] of CUBE_FACES) {
        if (has(i + n[0], j + n[1], k + n[2]) === 1) { continue; }
        const base: number = pos.length / 3;
        const ao: number[] = [];
        for (const [su, sv] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
          pos.push(c[0] + (n[0] + su * u[0] + sv * v[0]) * B / 2, c[1] + (n[1] + su * u[1] + sv * v[1]) * B / 2, c[2] + (n[2] + su * u[2] + sv * v[2]) * B / 2);
          nrm.push(n[0], n[1], n[2]);
          const s1: number = has(i + n[0] + su * u[0], j + n[1] + su * u[1], k + n[2] + su * u[2]);
          const s2: number = has(i + n[0] + sv * v[0], j + n[1] + sv * v[1], k + n[2] + sv * v[2]);
          const s3: number = has(i + n[0] + su * u[0] + sv * v[0], j + n[1] + su * u[1] + sv * v[1], k + n[2] + su * u[2] + sv * v[2]);
          const a: number = s1 === 1 && s2 === 1 ? 0 : 3 - (s1 + s2 + s3);
          ao.push(a);
          // painted: a light cut top, a shaded underside, the sides lighter
          // toward their top edge
          const upEdge: number = su * u[1] + sv * v[1];
          if (n[1] > 0) { cc.copy(cut); } else if (n[1] < 0) { cc.copy(bark).multiplyScalar(0.72); } else { cc.copy(bark).multiplyScalar(upEdge > 0 ? 1.04 : 0.92); }
          cc.multiplyScalar(jit * AO[a]);
          col.push(cc.r, cc.g, cc.b);
        }
        // (the quad split along its lighter diagonal, so the shading runs smooth)
        if (ao[0] + ao[2] >= ao[1] + ao[3]) { idx.push(base, base + 1, base + 2, base, base + 2, base + 3); }
        else { idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base); }
      }
    }
  });
  const geo: THREE.BufferGeometry = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  return { geo, ranges, blocks };
}

/** the layout made flesh: wood, twigs, and a three tier leaf LOD */
/** the rings of a limb's tube pack toward its seat */
const TUBE_WARP = (u: number): number => Math.pow(u, 1.35);
/** HOW A LIMB'S TUBE IS MADE (round 16, ez-tree's LOD by detail: MIT,
    Daniel Greenheck): its drawn path (a leader's mate from where it
    divides), its RADIAL segments by its girth (about one per bark tile's
    width, 4 to 16: a twig is a few sides, a scaffold limb many), its RINGS
    by its length over its girth and by how much it bends (a straight run
    needs few), and its bark's wraps and start. Shared by the drawing and the
    fork blends (which map their bark in the parent tube's own frame) */
export interface TubeSpec { pts: V3[]; rows: number; radial: number; nu: number; v0: number; dr: DrawnLimb }
export function limbTubeSpec(layout: DemoLayout, li: number, leads: Map<number, { kids: number[]; girth: number; primary: number; s: number }>, barkT: number): TubeSpec {
  const l: DemoLimb | undefined = layout.limbs[li];
  if (l === undefined) { throw new Error(`semtree-demo: limbTubeSpec has no limb ${li}`); }
  if (!(barkT > 0)) { throw new Error(`semtree-demo: limbTubeSpec needs a bark tile > 0 (got ${barkT})`); }
  const dr: DrawnLimb = drawnLimb(layout, li, leads);
  const nSub: number = Math.max(4, l.path.length);
  const pts: V3[] = dr.s0 > 0 ? Array.from({ length: nSub }, (_: unknown, k: number): V3 => tup(along(l.path, dr.s0 + (1 - dr.s0) * (k / (nSub - 1))).p)) : l.path;
  const rRef: number = Math.max(dr.radius(Math.max(dr.s0, 0.1)), 1e-3);
  const len: number = pathLength(pts);
  let turn: number = 0;
  for (let k = 2; k < pts.length; k++) {
    const a: THREE.Vector3 = vec(pts[k - 1]).sub(vec(pts[k - 2])), b: THREE.Vector3 = vec(pts[k]).sub(vec(pts[k - 1]));
    if (a.lengthSq() > 1e-12 && b.lengthSq() > 1e-12) { turn += a.angleTo(b); }
  }
  const radial: number = Math.max(l.depth === 1 ? 10 : 4, Math.min(16, Math.round((2 * Math.PI * rRef) / (barkT * 0.45))));
  const rows: number = Math.max(3, Math.min(22, Math.ceil(len / Math.max(rRef * 8, barkT * 1.2)) + Math.ceil(turn / 0.34) + (l.depth === 1 ? 6 : 0)));
  return { pts, rows, radial, nu: Math.max(1, Math.round((2 * Math.PI * limbR(l, Math.max(dr.s0, 0.1))) / barkT)), v0: (dr.s0 * pathLength(l.path)) / barkT, dr };
}

/** HOW A LIMB IS DRAWN (round 15), one taper rule for all the wood: its
    radius along its path is the pipe model's (limbRadii: as thick as what
    it still carries, tapering on between forks, a child handed off from
    near its parent's girth, forkHandoff), closing in a dome at its tip. A
    leader's primary limb is drawn at the leader's girth until the leader
    divides; a leader's mate is drawn only from there (`s0`). No collars,
    no swells: where a fork has a blend, the blend is its fillet */
export interface DrawnLimb { s0: number; radius: (s: number) => number }
export function drawnLimb(layout: DemoLayout, li: number, leads: Map<number, { kids: number[]; girth: number; primary: number; s: number }>): DrawnLimb {
  const l: DemoLimb | undefined = layout.limbs[li];
  if (l === undefined) { throw new Error(`semtree-demo: drawnLimb has no limb ${li}`); }
  const len: number = pathLength(l.path);
  const capLen: number = Math.min(len * 0.35, limbR(l, 0.85) * 1.4);
  const sCap: number = 1 - capLen / Math.max(1e-6, len);
  const ld: { kids: number[]; girth: number; primary: number; s: number } | undefined = l.lead !== undefined ? leads.get(l.lead.g) : undefined;
  const shared: boolean = ld !== undefined && ld.kids.length > 1 && ld.s > 0;
  const primary: boolean = shared && (ld as { primary: number }).primary === li;
  const sL: number = shared ? (ld as { s: number }).s : 0;
  return {
    s0: shared && !primary ? sL * 0.8 : 0,
    radius: (s: number): number => {
      let r: number = limbR(l, Math.min(s, sCap));
      if (primary) { const G: number = (ld as { girth: number }).girth; r = Math.max(r, G + (r - G) * smoothstep(sL * 0.7, sL * 1.25, s)); }
      if (s > sCap) { const x: number = (s - sCap) / Math.max(1e-6, 1 - sCap); r *= Math.sqrt(Math.max(0.0025, 1 - x * x)); }
      return r;
    },
  };
}

/** THE TAPER, measured (round 15): along every drawn limb (short of its
    tip's dome), the worst ratio between two radii 1/100 of its length
    apart (`step`) and the worst change of radius per unit of length
    (`slope`); and at every fork the CONTINUATION, the parent's radius just
    before its thickest child leaves over that child's start (`carry`): a
    thick limb never ends in a much thinner one */
export interface TaperCheck { step: number; slope: number; carry: number; worst: string[] }
export function taperCheck(layout: DemoLayout): TaperCheck {
  if (!Array.isArray(layout.limbs) || layout.limbs.length === 0) { throw new Error('semtree-demo: taperCheck needs a layout with wood'); }
  const leads: Map<number, { kids: number[]; girth: number; primary: number; s: number }> = leaderGroups(layout);
  let step: number = 1, slope: number = 0, carry: number = 1;
  const worst: string[] = [];
  let worstCarry: string = '';
  layout.limbs.forEach((b: DemoLimb, i: number) => {
    if (b.depth === 0) { return; }
    const d: DrawnLimb = drawnLimb(layout, i, leads);
    const L: number = Math.max(1e-6, pathLength(b.path));
    let prev: number = d.radius(d.s0);
    for (let k = 1; k <= 100; k++) {
      const s: number = d.s0 + (1 - d.s0) * (k / 100);
      if (s > 0.85) { break; }
      const r: number = d.radius(s);
      if (!(r > 0) || !Number.isFinite(r)) { throw new Error(`semtree-demo: limb "${b.ref}" has no finite radius at ${s.toFixed(2)}`); }
      const st: number = Math.max(r, prev) / Math.min(r, prev);
      const sl: number = Math.abs(r - prev) / (((1 - d.s0) / 100) * L);
      if (st > step) { step = st; if (worst.length < 3) { worst.push(`${b.ref} steps ${prev.toFixed(2)} to ${r.toFixed(2)} at ${s.toFixed(2)}`); } }
      slope = Math.max(slope, sl);
      prev = r;
    }
  });
  layout.limbs.forEach((p: DemoLimb, pi: number) => {
    if (p.depth === 0) { return; }
    const kids: number[] = layout.limbs.map((_b: DemoLimb, i: number) => i).filter((i: number) => layout.limbs[i].parent === pi && layout.limbs[i].lead === undefined);
    if (kids.length === 0) { return; }
    const c: DemoLimb = layout.limbs[kids.reduce((a: number, i: number) => (limbR(layout.limbs[i], 0) > limbR(layout.limbs[a], 0) ? i : a), kids[0])];
    const t0: number = nearestT(p.path, vec(c.path[0]), 0, 1);
    const ratio: number = limbR(p, Math.max(0, t0 - 0.04)) / Math.max(1e-9, limbR(c, 0));
    if (ratio > carry) { carry = ratio; worstCarry = `${p.ref} ${limbR(p, Math.max(0, t0 - 0.04)).toFixed(2)} carries on into ${c.ref} at ${limbR(c, 0).toFixed(2)}`; }
  });
  if (worstCarry !== '') { worst.push(worstCarry); }
  return { step, slope, carry, worst };
}

export function growDemoTree(layout: DemoLayout, leaf: DemoLeaf, paletteId: DemoPaletteId, clump: number = 0, veil: boolean = false): THREE.Group {
  if (!DEMO_LEAVES.includes(leaf)) { throw new Error(`semtree-demo: unknown leaf '${String(leaf)}'`); }
  const pal: DemoPalette | undefined = DEMO_PALETTES[paletteId];
  if (pal === undefined) { throw new Error(`semtree-demo: unknown palette '${String(paletteId)}'`); }
  checkLayout(layout);
  // round 14: the card hangs from its stem's end so its blade lies on the
  // note's anchor; drawn with another leaf's stem every anchor would shift
  if (Math.abs(LEAF_STEM[leaf] - layout.stem) > 1e-9) { throw new Error(`semtree-demo: a layout laid out for a ${layout.stem} stem drawn with the ${leaf} leaf (stem ${LEAF_STEM[leaf]}) would move every anchor`); }
  const g: THREE.Group = new THREE.Group();
  const m4: THREE.Matrix4 = new THREE.Matrix4();
  const q: THREE.Quaternion = new THREE.Quaternion();
  const sc: THREE.Vector3 = new THREE.Vector3();
  const a: THREE.Vector3 = new THREE.Vector3(), b: THREE.Vector3 = new THREE.Vector3();

  // wood: every limb a smooth tube, merged into ONE draw; face ranges map
  // triangles back to their tag for picking
  const tubes: THREE.BufferGeometry[] = [];
  const ranges: Array<{ start: number; ref: string; dress?: boolean; prop?: boolean }> = [];
  let tri: number = 0;
  const bark: number = pal.bark ?? layout.bark;
  const barkC: THREE.Color = new THREE.Color(bark);
  const stripeC: THREE.Color | null = layout.stripe === null ? null : new THREE.Color(layout.stripe);
  // ROUND 14b: the crotch (the bole, its roots, the foot of each scaffold
  // limb) and the strong forks are BLENDS, each one smooth surface; the
  // tubes they hold lose their collars and swells (the blend is the fillet)
  // (VOXEL WOOD: the trunk, limbs and roots are blocks, so no blends, no tubes)
  const voxel: boolean = layout.blocks !== undefined;
  const blends: WoodBlend[] = voxel ? [] : woodBlends(layout);
  const blended: Set<number> = new Set(blends.flatMap((b: WoodBlend) => b.kids));
  const leads: Map<number, { kids: number[]; girth: number; primary: number; s: number }> = leaderGroups(layout);
  const barkT: number = barkTile(layout);
  const trunkL: DemoLimb = layout.limbs.find((b: DemoLimb) => b.depth === 0) as DemoLimb;
  const foot: V3 = trunkL.path[0], crown0: number = trunkL.path[trunkL.path.length - 1][1];
  const RbF: number = limbR(trunkL, 0);
  const blendGeo = (wb: WoodBlend): THREE.BufferGeometry => {
    const col: number[] = [];
    const cc: THREE.Color = new THREE.Color();
    for (let v = 0; v < wb.mesh.pos.length / 3; v++) {
      const x: number = wb.mesh.pos[v * 3], y: number = wb.mesh.pos[v * 3 + 1], z: number = wb.mesh.pos[v * 3 + 2];
      const th: number = Math.atan2(z - foot[2], x - foot[0]);
      const s: number = clamp01((y - foot[1]) / Math.max(1e-6, crown0 - foot[1]));
      if (stripeC !== null) {
        const turn: number = (y - foot[1]) / Math.max(1, RbF * 5) + th / (Math.PI * 2);
        cc.copy((((turn % 1) + 1) % 1) < 0.42 ? stripeC : barkC);
      } else if (wb.crotch && layout.shari > 0 && s > 0.14 && s < 0.82 && Math.hypot(x - foot[0], z - foot[2]) < RbF * 1.02 && Math.abs(((th - (Math.PI * 0.85 + 0.35 * Math.sin(s * 7.5)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.38 * layout.shari) {
        cc.copy(SHARI);
      } else {
        let k: number = (wb.crotch ? 0.84 + 0.16 * smoothstep(0, 0.5, s) : 1) * grain(th, y - foot[1]);
        if (wb.crotch && (layout.rings ?? 0) > 0) { k *= 1 - 0.28 * (layout.rings as number) * Math.pow(Math.abs(Math.sin((y - foot[1]) / Math.max(1, RbF * 0.9))), 6) * smoothstep(0.1, 0.3, s); }
        cc.copy(barkC).multiplyScalar(k);
      }
      // round 16: a saddle darkens softly, as wood shades into a fork
      if (wb.mesh.crease !== undefined) { cc.multiplyScalar(1 - 0.3 * Math.pow(wb.mesh.crease[v], 0.8)); }
      col.push(cc.r, cc.g, cc.b);
    }
    const m: BlendMesh = wb.mesh;
    const u: { pos: number[]; nrm: number[]; col: number[]; uv: number[]; idx: number[] } = blendUVs(m, col, wb.frame, barkT);
    const g: THREE.BufferGeometry = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(u.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(u.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(u.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u.uv, 2));
    g.setIndex(u.idx);
    return g;
  };
  if (voxel) {
    const bw: { geo: THREE.BufferGeometry; ranges: Array<{ start: number; ref: string }>; blocks: number } = blockWood(layout, barkC);
    ranges.push(...bw.ranges);
    tri += triCount(bw.geo);
    tubes.push(bw.geo);
  }
  for (const wb of blends.filter((b: WoodBlend) => b.crotch)) {
    const geo: THREE.BufferGeometry = blendGeo(wb);
    ranges.push({ start: tri, ref: wb.ref });
    tri += triCount(geo);
    tubes.push(geo);
  }
  for (const l of layout.limbs) {
    // (the bole is the crotch blend's; voxel wood is all blocks)
    if (l.depth === 0 || voxel) { continue; }
    const li: number = layout.limbs.indexOf(l);
    const inBlend: boolean = blended.has(li);
    const spec: TubeSpec = limbTubeSpec(layout, li, leads, barkT);
    const dr: DrawnLimb = spec.dr;
    const sub: V3[] = spec.pts;
    const len: number = pathLength(sub);
    const S = (s: number): number => dr.s0 + (1 - dr.s0) * s;
    // ROUND 16 (after proctree's shared fork rings): a thin child whose fork
    // has no blend shades as ONE piece with its parent: near its seat its
    // normals bend toward the parent's own surface, so no crease shows
    const host: DemoLimb | undefined = l.parent !== undefined && l.parent >= 0 && !inBlend && l.lead === undefined ? layout.limbs[l.parent] : undefined;
    let bend: ((p: THREE.Vector3, n: THREE.Vector3) => void) | undefined;
    if (host !== undefined) {
      const tS: number = nearestT(host.path, vec(l.path[0]), 0, 1);
      const at: { p: THREE.Vector3; d: THREE.Vector3 } = along(host.path, tS);
      const Tn: THREE.Vector3 = at.d.clone().normalize();
      const Rp: number = limbR(host, tS), rc: number = limbR(l, 0);
      bend = (p: THREE.Vector3, n: THREE.Vector3): void => {
        const d: THREE.Vector3 = p.clone().sub(at.p);
        d.addScaledVector(Tn, -d.dot(Tn));
        const off: number = d.length();
        const w: number = 1 - smoothstep(Rp * 0.9, Rp + rc * 3, off);
        if (w > 0 && off > 1e-6) { n.lerp(d.divideScalar(off), w * 0.75).normalize(); }
      };
    }
    const geo: THREE.BufferGeometry = tube(sub, (s: number): number => dr.radius(S(s)), spec.rows, spec.radial, (s: number, th: number, out: THREE.Color): THREE.Color => {
      // a candy cane: a helical stripe wound along the limb; plain bark
      // otherwise, a touch darker at a free limb's seat
      if (stripeC !== null) {
        const turn: number = (s * len) / Math.max(1, l.r0 * 5) + th / (Math.PI * 2);
        return out.copy((turn % 1) < 0.42 ? stripeC : barkC);
      }
      return out.copy(barkC).multiplyScalar((inBlend || dr.s0 > 0 ? 1 : 0.86 + 0.14 * Math.min(1, s * 3)) * grain(th, s * len));
    }, TUBE_WARP, { T: barkT, nu: spec.nu, v0: spec.v0 }, bend);
    ranges.push({ start: tri, ref: l.ref });
    tri += triCount(geo);
    tubes.push(geo);
  }
  for (const wb of blends.filter((b: WoodBlend) => !b.crotch)) {
    const geo: THREE.BufferGeometry = blendGeo(wb);
    ranges.push({ start: tri, ref: wb.ref });
    tri += triCount(geo);
    tubes.push(geo);
  }
  // the bonsai's dress (wire, jin, hang tags), merged into the wood:
  // no extra draw, and each piece picks as the limb it belongs to
  for (const x of voxel ? [] : bonsaiDress(layout, bark)) {
    ranges.push({ start: tri, ref: x.ref, dress: true });
    tri += triCount(x.geo);
    tubes.push(x.geo);
  }
  // round 12: a banyan's prop roots, each picking as the limb it drops from
  (layout.props ?? []).forEach((pr: DemoProp, j: number) => {
    // round 13: it swells unevenly down its length and spreads into the
    // ground in a few lobes; round 15: it joins its limb in a fork blend
    // (woodBlends), no collar
    const host: DemoLimb = layout.limbs[pr.host];
    const hostR: number = limbR(host, nearestT(host.path, vec(pr.path[0]), 0, 1));
    const ph: number = hashString(`${host.ref}#${j}`) % 97;
    const radius = (s: number, th: number): number => {
      let r: number = pr.r0 + (pr.r1 - pr.r0) * Math.pow(s, 1.6);
      r *= 1 + 0.12 * Math.sin(s * 9 + ph) * Math.sin(th * 2 + ph);
      void hostR;
      const foot: number = smoothstep(0.8, 1, s);
      return r * (1 + 0.9 * foot * foot * (0.6 + 0.4 * Math.cos(3 * th + ph)));
    };
    const geo: THREE.BufferGeometry = tube(pr.path, radius, 24, pr.r1 > 4 ? 14 : 9,
      (s: number, th: number, out: THREE.Color): THREE.Color => out.copy(barkC).multiplyScalar((0.9 + 0.1 * s) * grain(th, s * pathLength(pr.path))), undefined,
      { T: barkT, nu: Math.max(1, Math.round((2 * Math.PI * (pr.r0 + pr.r1) * 0.5) / barkT)) });
    ranges.push({ start: tri, ref: host.ref, dress: true, prop: true });
    tri += triCount(geo);
    tubes.push(geo);
    // ROUND 16: a mature pillar's FOOT spreads a few root fingers over the
    // ground, each from inside the flare, tapering, sinking at its tip
    if (pr.r1 >= layout.leafSize * 0.35) {
      const foot: V3 = pr.path[pr.path.length - 1];
      const nf: number = 3 + (hashString(`${host.ref}#f${j}`) % 2);
      for (let f = 0; f < nf; f++) {
        const hf: number = hashU32(hashString(`${host.ref}#f${j}`), f);
        const a: number = ((f + 0.35 * hash01(hf, 1)) / nf) * Math.PI * 2;
        const L: number = pr.r1 * (2.2 + 1.6 * hash01(hf, 2));
        const fp: V3[] = [0, 0.33, 0.66, 1].map((s: number): V3 => [foot[0] + Math.cos(a + 0.25 * s * (hash01(hf, 3) - 0.5)) * (pr.r1 * 0.4 + L * s), foot[1] + pr.r1 * (0.35 * (1 - s) * (1 - s) + 0.12 * Math.sin(Math.PI * s)) - pr.r1 * 0.45 * s * s, foot[2] + Math.sin(a + 0.25 * s * (hash01(hf, 3) - 0.5)) * (pr.r1 * 0.4 + L * s)]);
        const fg: THREE.BufferGeometry = tube(fp, (s: number): number => pr.r1 * (0.46 - 0.22 * s) * Math.sqrt(Math.max(0.05, 1 - Math.pow(Math.max(0, s - 0.8) / 0.2, 2))), 8, 7, (s: number, th: number, out: THREE.Color): THREE.Color => out.copy(barkC).multiplyScalar(0.92 * grain(th, s)), undefined, { T: barkT, nu: 1 });
        ranges.push({ start: tri, ref: host.ref, dress: true });
        tri += triCount(fg);
        tubes.push(fg);
      }
    }
    // two of them FUSED: a younger strand braided round the pillar
    if (j % 4 === 1) {
      const braid: V3[] = [];
      for (let k = 0; k <= 40; k++) {
        const s: number = k / 40;
        const at: { p: THREE.Vector3; d: THREE.Vector3 } = along(pr.path, s);
        const [u, v] = basisAround(at.d);
        const a: number = s * Math.PI * 2 * 1.4 + ph;
        const off: number = (pr.r0 + (pr.r1 - pr.r0) * Math.pow(s, 1.6)) * 0.9;
        braid.push(tup(at.p.addScaledVector(u, Math.cos(a) * off).addScaledVector(v, Math.sin(a) * off)));
      }
      const bg: THREE.BufferGeometry = tube(braid, (s: number): number => (pr.r0 * 0.42 + pr.r0 * 0.3 * s), 40, 7,
        (_s: number, _th: number, out: THREE.Color): THREE.Color => out.copy(barkC).multiplyScalar(0.8), undefined, { T: barkT, nu: 1 });
      ranges.push({ start: tri, ref: host.ref, dress: true });
      tri += triCount(bg);
      tubes.push(bg);
    }
  });
  for (const ar of layout.aerial ?? []) {
    const geo: THREE.BufferGeometry = tube(ar.path, (s: number): number => ar.r0 + (ar.r1 - ar.r0) * s, 8, 5,
      (_s: number, _th: number, out: THREE.Color): THREE.Color => out.copy(barkC).multiplyScalar(0.92));
    ranges.push({ start: tri, ref: layout.limbs[ar.host].ref, dress: true });
    tri += triCount(geo);
    tubes.push(geo);
  }
  const woodGeo: THREE.BufferGeometry | null = mergeGeometries(tubes, false);
  if (woodGeo === null) { throw new Error('semtree-demo: the wood merge failed'); }
  for (const t of tubes) { t.dispose(); }
  const wood: THREE.Mesh = new THREE.Mesh(woodGeo, woodMaterial(bark, leaf === 'ember', true, layout.barkKind));
  wood.castShadow = true;
  wood.receiveShadow = true;
  wood.userData = { semtreePart: 'limb', ranges };
  g.add(wood);

  // the leaf LOD sits at the crown's centre, so its distance is the crown's
  const centre: THREE.Vector3 = new THREE.Vector3();
  for (const f of layout.leaves) { centre.add(a.fromArray(f.pos)); }
  centre.divideScalar(layout.leaves.length);
  const lod: THREE.LOD = new THREE.LOD();
  lod.position.copy(centre);

  // twigs: one instanced draw, near tier only
  // (round 10: four sided, a twig now being several pieces along its curve)
  // (voxel wood: square sticks, each twig STEPPED along the grid's half
  // block lattice, one axis at a time, as its limbs step block by block)
  const twigGeo: THREE.BufferGeometry = voxel ? cachedGeo('twigBox', () => new THREE.BoxGeometry(1.6, 1, 1.6)) : cachedGeo('twig4', () => new THREE.CylinderGeometry(0.6, 1, 1, 4, 1, true));
  const VG: VoxelGrid | null = voxel ? voxelGrid(layout) : null;
  const twigPath = (t: DemoTwig): V3[] | undefined => (VG !== null ? stairs(t.path ?? [t.a, t.b], VG) : t.path);
  const twigBark: number = new THREE.Color(bark).lerp(new THREE.Color(pal.old), layout.twigGreen).getHex();
  // the twig mesh also carries every leaf's STEM (one draw), and an arching
  // frond as a few segments; each instance is colored (white material), so
  // the region bands can tint twigs and stems and leave the leaves alone
  const stem: number = LEAF_STEM[leaf];
  // round 10: a twig with a path is drawn along it, piece by piece, tapering
  const segs: (t: DemoTwig) => number = (t: DemoTwig): number => { const p: V3[] | undefined = twigPath(t); return p !== undefined ? p.length - 1 : t.sag > 0 ? 4 : 1; };
  // (round 20: a VIGOR leaf holds out on its stalk, so even a stemless
  // kind draws it: its blade never floats off its shoot)
  // (a GRID leaf, square to the world on its lattice spot, holds out on a
  // stalk run to its cube's middle, so every cube is seen to hang on its twig)
  const grid: boolean = GRID_LEAVES.has(leaf);
  const cubes: { centre: V3[]; anchor: V3[]; size: number } | null = grid ? gridCubes(layout, stem) : null;
  const stalks: boolean = stem > 0 || layout.stalks === true || grid;
  // each leaf's stalk: from its twig's nearest point (round 18: the leaves
  // alternate sides of the twig's spine, so a stem drawn from the leaf's own
  // seat along its heading hung beside the twig, never meeting it) to where
  // the card hangs. On voxel wood it STEPS as the twigs do: its last leg is
  // the leaf's one stem (below), the legs before it ride with the twigs
  // (round 21: a sprout's stalk runs on into its blade, to where the card's
  // own shape begins, plus a breath: a ray's or an ember's blade starts a
  // little out along its card, and a lone leaf hung visibly off its stem)
  const nearGeo: THREE.BufferGeometry = cachedGeo(`near:${leaf}`, () => leafGeometry(leaf));
  if (nearGeo.boundingBox === null) { nearGeo.computeBoundingBox(); }
  const bladeBase: number = Math.max(0, (nearGeo.boundingBox as THREE.Box3).min.z) + 0.03;
  const stalkPaths: V3[][] = !stalks ? [] : layout.leaves.map((f: DemoLeafRow, i: number): V3[] => {
    const end: THREE.Vector3 = cubes !== null ? vec(cubes.centre[i]) : vec(f.pos).addScaledVector(vec(f.fwd), f.size * (stem + (f.seat !== undefined ? bladeBase : 0)));
    const tw: DemoTwig = layout.twigs[f.twig];
    const tp: V3[] = (VG !== null ? twigPath(tw) : undefined) ?? tw.path ?? [tw.a, tw.b];
    const start: V3 = f.seat ?? tup(along(tp, nearestT(tp, vec(f.pos), 0, 1)).p);
    return VG !== null ? stairs([start, tup(end)], VG) : [start, tup(end)];
  });
  const total: number = layout.twigs.reduce((n: number, t: DemoTwig) => n + segs(t), 0) + stalkPaths.reduce((n: number, sp: V3[]) => n + sp.length - 1, 0);
  const twigs: THREE.InstancedMesh = new THREE.InstancedMesh(twigGeo, woodMaterial(0xffffff, leaf === 'ember'), Math.max(1, total));
  const twigRefs: string[] = [];
  const barkCol: THREE.Color = new THREE.Color(twigBark);
  const piece = (p0: THREE.Vector3, p1: THREE.Vector3, r: number, ref: string): void => {
    const d: THREE.Vector3 = p1.clone().sub(p0);
    const len: number = Math.max(1e-3, d.length());
    q.setFromUnitVectors(UP, d.normalize());
    m4.compose(p0.clone().add(p1).multiplyScalar(0.5).sub(centre), q, sc.set(r, len, r));
    twigs.setMatrixAt(twigRefs.length, m4);
    twigs.setColorAt(twigRefs.length, barkCol);
    twigRefs.push(ref);
  };
  for (const t of layout.twigs) {
    const n: number = segs(t);
    const tp: V3[] | undefined = twigPath(t);
    if (tp !== undefined) {
      const r1: number = t.r1 ?? t.r;
      const rMin: number = VG !== null ? VG.step * VOXEL.twig : 0;
      for (let k = 1; k < tp.length; k++) { piece(vec(tp[k - 1]), vec(tp[k]), Math.max(rMin, t.r + (r1 - t.r) * ((k - 0.5) / (tp.length - 1))), t.ref); }
      continue;
    }
    if (n === 1) { piece(vec(t.a), vec(t.b), t.r, t.ref); continue; }
  }
  const stalkR = (f: DemoLeafRow): number => Math.max(f.size * 0.022, 0.3, VG !== null ? VG.step * VOXEL.twig * 0.75 : 0);
  stalkPaths.forEach((sp: V3[], i: number) => {
    for (let k = 1; k < sp.length - 1; k++) { piece(vec(sp[k - 1]), vec(sp[k]), stalkR(layout.leaves[i]), layout.leaves[i].tag); }
  });
  // the stems ride last, one per leaf in leaf order, so the page can carry a
  // nudged leaf's stem with it (-1: this leaf has none)
  const stemStart: number = stalks ? twigRefs.length : -1;
  if (stalks) {
    layout.leaves.forEach((f: DemoLeafRow, i: number) => {
      const sp: V3[] = stalkPaths[i];
      piece(vec(sp[sp.length - 2]), vec(sp[sp.length - 1]), stalkR(f), f.tag);
    });
  }
  twigs.count = twigRefs.length;
  twigs.userData = { semtreePart: 'twig', refs: twigRefs, stemStart };
  twigs.computeBoundingSphere();

  // near and mid: one instance per note, the same pose, two cards
  const refs: string[] = layout.leaves.map((f: DemoLeafRow) => f.ref);
  const near: THREE.InstancedMesh = new THREE.InstancedMesh(cachedGeo(`near:${leaf}`, () => leafGeometry(leaf)), leafMaterial(pal.glow, THREE.DoubleSide), layout.leaves.length);
  const mid: THREE.InstancedMesh = new THREE.InstancedMesh(cachedGeo(`mid:${leaf}`, () => cardGeometry(leaf)), leafMaterial(pal.glow, THREE.DoubleSide), layout.leaves.length);
  const col: THREE.Color = new THREE.Color();
  const fx: THREE.Vector3 = new THREE.Vector3(), fy: THREE.Vector3 = new THREE.Vector3(), fz: THREE.Vector3 = new THREE.Vector3();
  const rot: THREE.Matrix4 = new THREE.Matrix4();
  layout.leaves.forEach((f: DemoLeafRow, i: number) => {
    if (cubes !== null) {
      // a grid leaf: square to the world, its anchor on its cube's spot
      m4.compose(a.fromArray(cubes.anchor[i]).add(b.set(0, 0, -0.55 * cubes.size)).sub(centre), q.identity(), sc.setScalar(cubes.size));
      near.setMatrixAt(i, m4);
      mid.setMatrixAt(i, m4);
      leafColor(f, pal, col);
      near.setColorAt(i, col);
      mid.setColorAt(i, col);
      return;
    }
    fz.fromArray(f.fwd).normalize();
    fy.fromArray(f.up).normalize();
    fx.crossVectors(fy, fz).normalize();
    fy.crossVectors(fz, fx).normalize();
    rot.makeBasis(fx, fy, fz);
    q.setFromRotationMatrix(rot);
    // the card rides out at the end of its stem
    m4.compose(a.fromArray(f.pos).addScaledVector(fz, f.size * stem).sub(centre), q, sc.setScalar(f.size));
    near.setMatrixAt(i, m4);
    mid.setMatrixAt(i, m4);
    leafColor(f, pal, col);
    near.setColorAt(i, col);
    mid.setColorAt(i, col);
  });
  near.castShadow = true;
  for (const im of [near, mid]) {
    im.userData = { semtreePart: 'leaf', refs };
    im.computeBoundingSphere();
  }
  near.userData.tier = 0;
  mid.userData.tier = 1;
  const canopy: { near: THREE.InstancedMesh; mid: THREE.InstancedMesh } | null = canopyOf(layout, pal, centre);
  const nearG: THREE.Group = new THREE.Group();
  nearG.add(twigs, near);
  const midG: THREE.Group = new THREE.Group();
  midG.add(mid);
  if (clump > 0 && layout.notes >= SPROUT_NOTES && !grid) {
    const cl: { near: THREE.InstancedMesh; mid: THREE.InstancedMesh } = clumpOf(near, mid, leaf, pal, pal.glow, leaf === 'ray' ? layout.massColor : null);
    nearG.add(cl.near); midG.add(cl.mid);
  }
  // (the veil rides the leaves' own frame, the LOD's, so it sits round them)
  if (veil && layout.notes >= VEIL.from) { const v: Veil = veilOf(layout, pal, centre, leaf); g.add(...v.meshes); g.userData.veil = v; }
  if (canopy !== null) { nearG.add(canopy.near); midG.add(canopy.mid); }

  // far: one cluster per tag, at its leaves' centroid, the mean of their colors
  const byTag: Map<string, DemoLeafRow[]> = new Map();
  for (const f of layout.leaves) {
    const arr: DemoLeafRow[] | undefined = byTag.get(f.tag);
    if (arr === undefined) { byTag.set(f.tag, [f]); } else { arr.push(f); }
  }
  const tags: string[] = [...byTag.keys()];
  const far: THREE.InstancedMesh = new THREE.InstancedMesh(cachedGeo('far', farBlob), leafMaterial(pal.glow, THREE.FrontSide), tags.length);
  const sum: THREE.Color = new THREE.Color();
  const spots: DemoSpot[] = [];
  tags.forEach((tag: string, i: number) => {
    const rows: DemoLeafRow[] = byTag.get(tag) as DemoLeafRow[];
    const c: THREE.Vector3 = new THREE.Vector3();
    sum.setRGB(0, 0, 0);
    for (const f of rows) { c.add(a.fromArray(f.pos)); sum.add(leafColor(f, pal, col)); }
    c.divideScalar(rows.length);
    sum.multiplyScalar(1 / rows.length);
    let spread: number = 0;
    for (const f of rows) { spread += a.fromArray(f.pos).distanceToSquared(c); }
    const rad: number = Math.sqrt(spread / rows.length) * 1.05 + rows[0].size * 0.6;
    const leafMean: number = rows.reduce((s: number, f: DemoLeafRow) => s + f.size, 0) / rows.length;
    spots.push({ tag, c: [c.x, c.y, c.z], r: Math.sqrt(spread / rows.length), n: rows.length, leaf: leafMean });
    m4.compose(c.sub(centre), q.identity(), sc.set(rad, rad * 0.85, rad));
    far.setMatrixAt(i, m4);
    far.setColorAt(i, sum);
  });
  far.userData = { semtreePart: 'leaf', tier: 2, refs: tags, counts: tags.map((t: string) => (byTag.get(t) as DemoLeafRow[]).length) };
  far.computeBoundingSphere();

  lod.addLevel(nearG, 0);
  lod.addLevel(midG, FOLIAGE_TIER_D[0]);
  lod.addLevel(far, FOLIAGE_TIER_D[1]);
  g.add(lod);

  const refCounts: Record<string, number> = {};
  for (const f of layout.leaves) { refCounts[f.ref] = (refCounts[f.ref] ?? 0) + 1; }
  for (const t of tags) { refCounts[t] = (refCounts[t] ?? 0) + (byTag.get(t) as DemoLeafRow[]).length; }
  const leafTris: number = triCount(near.geometry);
  const stats: DemoTreeStats = {
    theme: layout.theme, leaf, palette: paletteId,
    notes: layout.notes, tags: layout.tags, leaves: layout.leaves.length, limbs: layout.limbs.length, twigs: layout.twigs.length,
    leafTris,
    tris: {
      wood: tri, twigs: triCount(twigGeo) * layout.twigs.reduce((n: number, t: DemoTwig) => n + segs(t), 0), canopy: canopy === null ? 0 : triCount(canopy.near.geometry) * canopy.near.count,
      near: leafTris * layout.leaves.length, mid: triCount(mid.geometry) * layout.leaves.length, far: triCount(far.geometry) * tags.length,
    },
    draws: canopy === null ? { near: 3, mid: 2, far: 2 } : { near: 4, mid: 3, far: 2 },
    layoutMs: 0, buildMs: 0,
  };
  g.userData.noMerge = true;
  g.userData.refCounts = refCounts;
  g.userData.demoStats = stats;
  g.userData.demoSpots = spots;
  // (the trunk's girth at its foot, its flare aside: the radial map's trunk stands in it, fix_tree-morph)
  g.userData.trunkR = limbR(trunkL, 0);
  // navigation: each instance's note, tag, and leaf position (tree frame);
  // each tag limb's seat (where a tag marker stands), the leaf LOD's centre
  const nav: DemoNav = {
    refs, tags: layout.leaves.map((f: DemoLeafRow) => f.tag),
    pos: layout.leaves.map((f: DemoLeafRow) => f.pos), size: layout.leaves.map((f: DemoLeafRow) => (cubes !== null ? cubes.size : f.size)),
    nrm: layout.leaves.map((f: DemoLeafRow) => f.nrm),
    blade: cubes !== null ? cubes.anchor.map((p: V3): V3 => [p[0], p[1], p[2]]) : layout.leaves.map((f: DemoLeafRow): V3 => {
      const k: number = f.size * (0.55 + LEAF_STEM[leaf]);
      return [f.pos[0] + f.fwd[0] * k, f.pos[1] + f.fwd[1] * k, f.pos[2] + f.fwd[2] * k];
    }),
    stem: LEAF_STEM[leaf],
    seats: Object.fromEntries(layout.limbs.map((l: DemoLimb) => [l.ref, along(l.path, l.depth === 0 ? 0.92 : 0.5).p.toArray() as V3])),
    forks: Object.fromEntries(layout.limbs.map((l: DemoLimb) => [l.ref, along(l.path, l.depth === 0 ? FORK_AT.trunk : FORK_AT.limb).p.toArray() as V3])),
    centre: [centre.x, centre.y, centre.z], marker: layout.marker, leafSize: layout.leafSize,
  };
  g.userData.demoNav = nav;
  return g;
}

/** what the page and peek need to find their way round a grown tree */
export interface DemoNav {
  refs: string[]; tags: string[]; pos: V3[]; size: number[];
  /** each leaf's blade middle (where a pointer or a label meets it) */
  blade: V3[];
  /** each leaf's crown normal (round 9): a leaf facing away from the camera
      is on the crown's far side, and no pick target from here */
  nrm: V3[];
  /** the stem's length in leaf sizes (the card sits out at its end) */
  stem: number;
  seats: Record<string, V3>; centre: V3; marker: MarkerStyle; leafSize: number;
  /** round 18: each index file's FORK, just out from where its limb leaves
      its parent (the trunk's low on the bole): where its label stands and
      where a pointer picks it, as a leaf's blade is a note's */
  forks: Record<string, V3>;
}
/** how far along its limb an index file's fork point lies (round 18) */
export const FORK_AT: { limb: number; trunk: number } = { limb: 0.12, trunk: 0.3 };

/** paint one note and its tag's other leaves, and stand a pole over the
    note so it can be found from far off: the same note across species */
export function markDemoTree(g: THREE.Group, note: string, tagColor = 0xffd23f, noteColor = 0xff2fb3): THREE.Object3D {
  const nav: DemoNav | undefined = g.userData.demoNav as DemoNav | undefined;
  if (nav === undefined) { throw new Error('semtree-demo: markDemoTree needs a tree from growDemoTree'); }
  const i: number = nav.refs.indexOf(note);
  if (i < 0) { throw new Error(`semtree-demo: no leaf for note '${note}'`); }
  const tag: string = nav.tags[i];
  const tc: THREE.Color = new THREE.Color(tagColor), nc: THREE.Color = new THREE.Color(noteColor);
  g.traverse((o: THREE.Object3D) => {
    const im: THREE.InstancedMesh = o as THREE.InstancedMesh;
    if (!im.isInstancedMesh || im.userData.semtreePart !== 'leaf' || im.userData.tier === 2) { return; }
    nav.tags.forEach((t: string, k: number) => { if (t === tag) { im.setColorAt(k, tc); } });
    im.setColorAt(i, nc);
    if (im.instanceColor !== null) { im.instanceColor.needsUpdate = true; }
  });
  const box: THREE.Box3 = new THREE.Box3();
  for (const p of nav.pos) { box.expandByPoint(vec(p)); }
  const p: THREE.Vector3 = vec(nav.pos[i]);
  const top: number = box.max.y + nav.leafSize * 2;
  const mark: THREE.Group = new THREE.Group();
  const mat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ color: noteColor });
  const ball: THREE.Mesh = new THREE.Mesh(new THREE.SphereGeometry(nav.size[i] * 0.9, 16, 12), mat);
  ball.position.copy(p);
  const pole: THREE.Mesh = new THREE.Mesh(new THREE.CylinderGeometry(nav.leafSize * 0.06, nav.leafSize * 0.06, Math.max(1, top - p.y), 6), mat);
  pole.position.set(p.x, (p.y + top) / 2, p.z);
  const cap: THREE.Mesh = new THREE.Mesh(new THREE.SphereGeometry(nav.leafSize * 0.5, 12, 8), mat);
  cap.position.set(p.x, top, p.z);
  mark.add(ball, pole, cap);
  mark.userData.semtreeHalo = true;
  g.add(mark);
  return mark;
}

/** one canonical skeleton per garden object, so switching species is a
    restyle, never a regrow (and provably the same skeleton) */
const CANON_C: WeakMap<GardenNode, Map<DemoGrow, CanonLayout>> = new WeakMap();
/** round 20: the ways a skeleton can grow, by name. The chart's is built in;
    another registers itself when its module loads (semtree-vigor.ts), so
    this module never imports it back */
const GROWERS: Map<DemoGrow, (tree: GardenNode) => CanonLayout> = new Map([['chart', layoutCanonical]]);
export function registerGrower(grow: DemoGrow, fn: (tree: GardenNode) => CanonLayout): void {
  if (grow === 'chart') { throw new Error("semtree-demo: the chart's skeleton is built in"); }
  GROWERS.set(grow, fn);
}
export function canonicalFor(tree: GardenNode, grow: DemoGrow = 'chart'): CanonLayout {
  const fn: ((t: GardenNode) => CanonLayout) | undefined = GROWERS.get(grow);
  if (fn === undefined) { throw new Error(`semtree-demo: no '${String(grow)}' skeleton (have: ${[...GROWERS.keys()].join(', ')}; import semtree-vigor for 'vigor')`); }
  let m: Map<DemoGrow, CanonLayout> | undefined = CANON_C.get(tree);
  if (m === undefined) { m = new Map(); CANON_C.set(tree, m); }
  let c: CanonLayout | undefined = m.get(grow);
  if (c === undefined) { c = fn(tree); m.set(grow, c); }
  return c;
}

/** layout and geometry in one call, timed */
/** a layout with its roots reined to `reach` (a copy: layouts are cached
    and shared); as it is without a reach */
export function rootsIn(layout: DemoLayout, reach: number | undefined): DemoLayout {
  if (reach === undefined || layout.roots.length === 0) { return layout; }
  const foot: V3 = layout.limbs.find((b: DemoLimb) => b.depth === 0)?.path[0] ?? [0, 0, 0];
  const roots: DemoRoot[] = reinRoots(layout.roots, foot, reach);
  return roots === layout.roots ? layout : { ...layout, roots };
}

export function buildDemoTree(tree: GardenNode, opts: DemoTreeOpts): THREE.Group {
  const o: { theme: DemoTheme; leaf: DemoLeaf; palette: DemoPaletteId } = resolveDemoOpts(opts);
  const t0: number = performance.now();
  // (the pick guarantee is the form's own: formOf eased the anchors once)
  const layout: DemoLayout = rootsIn(themeLayout(canonicalFor(tree, opts.grow ?? 'chart'), o.theme, o.leaf), opts.rootReach);
  const t1: number = performance.now();
  // (round 19: a sprout is fresh green in every theme; round 20: not a
  // vigor tree, whose young are the same tree, smaller)
  const g: THREE.Group = growDemoTree(layout, o.leaf, layout.notes < SPROUT_NOTES && layout.grow !== 'vigor' ? SPROUT_PALETTE : o.palette, opts.clump ?? 0, opts.veil ?? false);
  const t2: number = performance.now();
  const s: DemoTreeStats = g.userData.demoStats as DemoTreeStats;
  s.layoutMs = Math.round(t1 - t0);
  s.buildMs = Math.round(t2 - t1);
  return g;
}

/** a hit on a demo tree, as the file it names: a leaf instance is its note,
    a far cluster or a twig its tag, a wood face its limb's tag */
export function demoPick(hit: { object: THREE.Object3D; instanceId?: number; faceIndex?: number | null }): string | null {
  const ud: Record<string, unknown> = hit.object.userData;
  const refs: string[] | undefined = ud.refs as string[] | undefined;
  if (refs !== undefined && hit.instanceId !== undefined) { return refs[hit.instanceId] ?? null; }
  const ranges: Array<{ start: number; ref: string }> | undefined = ud.ranges as Array<{ start: number; ref: string }> | undefined;
  if (ranges !== undefined && typeof hit.faceIndex === 'number') {
    let ref: string | null = null;
    for (const r of ranges) { if (r.start <= hit.faceIndex) { ref = r.ref; } else { break; } }
    return ref;
  }
  return null;
}

/* --- leaf reach (round 5): can each note be seen, and picked? -------------------------- */

/** SEMANTIC ZOOM's scales, shared by the page and the reach tests: a leaf or
    a canopy tuft on tag `t`, under a focus (`inFocus` its tags, or null for
    the whole tree; `last`: the focus holds notes, the final drill). Outside
    the focus both shrink away; inside, leaves swell and the tufts shrink
    (the inverse), so the notes come forward */
export function focusZoom(t: string, inFocus: Set<string> | null, last: boolean): { leaf: number; tuft: number } {
  if (inFocus === null) { return { leaf: 1, tuft: 1 }; }
  if (!inFocus.has(t)) { return { leaf: 0.35, tuft: 0.2 }; }
  return last ? { leaf: 1, tuft: 0.3 } : { leaf: 1.15, tuft: 0.55 };
}

/** at the last drill the focused twig's leaves UNFOLD: each card slides
    this far (in leaf lengths) out along its own length, so a bunch of notes
    fans apart like a hand of cards instead of stacking */
export const FOCUS_SPREAD: number = 0.45;

/** a leaf on screen: its blade's pixel and its depth (NDC z, smaller nearer) */
export interface ScreenLeaf { x: number; y: number; z: number }

/** PICKING among note leaves only (wood and tufts never block it):
    'nearest' takes the leaf whose blade is nearest the pointer within
    `reach` px (ties to the nearer one), so every leaf whose blade has its
    own pixel can be picked; 'front' (round 4) took the frontmost within
    half the reach, so a leaf behind a neighbour could not be reached.
    Returns the index, or -1 */
export function pickLeaf(pts: ScreenLeaf[], x: number, y: number, reach: number, rule: 'nearest' | 'front' = 'nearest'): number {
  if (![x, y, reach].every(Number.isFinite) || !(reach > 0)) { throw new Error(`semtree-demo: pickLeaf needs a finite pointer and a reach > 0 (got ${x}, ${y}, ${reach})`); }
  let best: number = -1, bestD: number = Infinity, bestZ: number = Infinity, front: number = -1, frontZ: number = Infinity;
  pts.forEach((p: ScreenLeaf, i: number) => {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z) || p.z > 1) { return; }
    const d: number = Math.hypot(p.x - x, p.y - y);
    if (d >= reach) { return; }
    if (d < bestD - 1e-9 || (Math.abs(d - bestD) <= 1e-9 && p.z < bestZ)) { bestD = d; bestZ = p.z; best = i; }
    if (d < reach * 0.5 && p.z < frontZ) { frontZ = p.z; front = i; }
  });
  return rule === 'front' ? (front >= 0 ? front : best) : best;
}

/** the share of leaves (of `which`, or all) a hand can pick: the pick
    rule returns the leaf at its own blade AND at all four points `slack`
    px off it (a pointer never lands exactly), under a pick rule */
export function pickableShare(pts: ScreenLeaf[], reach: number, rule: 'nearest' | 'front', which: number[] | null = null, slack = 3): number {
  if (!(slack >= 0) || !Number.isFinite(slack)) { throw new Error(`semtree-demo: pickableShare needs a slack >= 0 (got ${slack})`); }
  const idx: number[] = which ?? pts.map((_: ScreenLeaf, i: number) => i);
  const on: number[] = idx.filter((i: number) => { const p: ScreenLeaf | undefined = pts[i]; return p !== undefined && p.z <= 1 && Number.isFinite(p.x); });
  if (on.length === 0) { return 0; }
  const offs: Array<[number, number]> = [[0, 0], [slack, 0], [-slack, 0], [0, slack], [0, -slack]];
  return on.filter((i: number) => offs.every(([dx, dy]: [number, number]) => pickLeaf(pts, pts[i].x + dx, pts[i].y + dy, reach, rule) === i)).length / on.length;
}

/** VISIBILITY of note leaves from a camera: rays from the camera to three
    points down each leaf card (as drawn, after any focus scaling); the leaf
    is seen when, for any of them, the first thing the ray meets is that
    leaf (or nothing before it) inside the frame: some of it shows. Occluders: the wood, the twigs and stems,
    the canopy tufts, and the other leaves. `only`: count just leaves on
    these tags (the focused region). Needs the near tier's meshes */
export function leafVisibility(g: THREE.Group, camera: THREE.Camera, only: Set<string> | null = null): { total: number; visible: number; hidden: string[] } {
  const nav: DemoNav | undefined = g.userData.demoNav as DemoNav | undefined;
  if (nav === undefined) { throw new Error('semtree-demo: leafVisibility needs a tree from growDemoTree'); }
  const seen: Array<boolean | null> = leavesSeen(g, camera, (i: number) => only === null || only.has(nav.tags[i]));
  let total: number = 0, visible: number = 0;
  const hidden: string[] = [];
  seen.forEach((v: boolean | null, i: number) => {
    if (v === null) { return; }
    total++;
    if (v) { visible++; } else { hidden.push(nav.refs[i]); }
  });
  return { total, visible, hidden };
}

/** each asked leaf seen from a camera (leafVisibility's rule), null for the
    leaves not asked about */
function leavesSeen(g: THREE.Group, camera: THREE.Camera, ask: (i: number) => boolean): Array<boolean | null> {
  const nav: DemoNav | undefined = g.userData.demoNav as DemoNav | undefined;
  if (nav === undefined) { throw new Error('semtree-demo: leafVisibility needs a tree from growDemoTree'); }
  let leaves: THREE.InstancedMesh | null = null;
  const occluders: THREE.Object3D[] = [];
  g.traverse((o: THREE.Object3D) => {
    const im: THREE.InstancedMesh = o as THREE.InstancedMesh;
    if (im.isInstancedMesh && im.userData.semtreePart === 'leaf' && im.userData.tier === 0) { leaves = im; }
    // a canopy mesh switched off (the page's tufts toggle) occludes nothing
    else if (im.isInstancedMesh && (im.userData.semtreePart === 'twig' || (im.userData.semtreePart === 'canopy' && im.userData.canopyTier === 0 && im.visible))) { occluders.push(im); }
    else if ((o as THREE.Mesh).isMesh && o.userData.semtreePart === 'limb') { occluders.push(o); }
  });
  if (leaves === null) { throw new Error('semtree-demo: leafVisibility found no near tier leaves'); }
  const near: THREE.InstancedMesh = leaves;
  g.updateMatrixWorld(true);
  camera.updateMatrixWorld();
  near.computeBoundingSphere();
  for (const o of occluders) { if ((o as THREE.InstancedMesh).isInstancedMesh) { (o as THREE.InstancedMesh).computeBoundingSphere(); } }
  const targets: THREE.Object3D[] = [near, ...occluders];
  const ray: THREE.Raycaster = new THREE.Raycaster();
  const cam: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
  const m: THREE.Matrix4 = new THREE.Matrix4();
  const p: THREE.Vector3 = new THREE.Vector3(), ndc: THREE.Vector3 = new THREE.Vector3();
  const out: Array<boolean | null> = nav.refs.map((): null => null);
  for (let i = 0; i < nav.refs.length; i++) {
    if (!ask(i)) { continue; }
    near.getMatrixAt(i, m);
    const size: number = nav.size[i] ?? 1;
    const seen: boolean = [0.3, 0.55, 0.8].some((z: number): boolean => {
      p.set(0, 0.03, z).applyMatrix4(m).applyMatrix4(near.matrixWorld);
      ndc.copy(p).project(camera);
      if (ndc.z > 1 || Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1) { return false; }
      const dir: THREE.Vector3 = p.clone().sub(cam);
      const dist: number = dir.length();
      ray.set(cam, dir.normalize());
      ray.far = dist + 1e-3;
      const hit: THREE.Intersection | undefined = ray.intersectObjects(targets, false)[0];
      return hit === undefined || (hit.object === near && hit.instanceId === i) || hit.distance >= dist - size * 0.08;
    });
    out[i] = seen;
  }
  return out;
}

/** THE REACH, measured as the page's measure=1 measures it (round 10, in
    node): the share of notes SEEN (a ray reaches some of the card, as
    leafVisibility rules) and PICKABLE (facing the camera, owning its pick)
    from at least one of the 8 home orbits, and from the home view alone.
    Each orbit casts rays only for the leaves that own their pick there and
    are not yet reached, so a whole garden stays cheap */
export function orbitReach(g: THREE.Group, canon: CanonLayout, vp: { w: number; h: number; fov: number; reach: number; slack: number } = PICK_VIEW): { any: number; home: number; missing: string[] } {
  const nav: DemoNav | undefined = g.userData.demoNav as DemoNav | undefined;
  if (nav === undefined) { throw new Error('semtree-demo: orbitReach needs a tree from growDemoTree'); }
  const got: boolean[] = nav.refs.map((): boolean => false);
  let home: number = 0;
  for (let k = 0; k < 8; k++) {
    const v: { pos: V3; target: V3 } = demoHomeView(canon, vp.fov, vp.w / vp.h, k);
    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(vp.fov, vp.w / vp.h, 2, 1e6);
    cam.position.set(...v.pos); cam.lookAt(new THREE.Vector3(...v.target)); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const own: boolean[] = pickOwners(screenPoints(nav.blade, nav.nrm, v, vp), vp.reach, null, vp.slack);
    const seen: Array<boolean | null> = leavesSeen(g, cam, (i: number) => own[i] && (k === 0 || !got[i]));
    seen.forEach((x: boolean | null, i: number) => {
      if (x !== true) { return; }
      if (k === 0) { home++; }
      got[i] = true;
    });
  }
  const n: number = Math.max(1, nav.refs.length);
  return { any: got.filter(Boolean).length / n, home: home / n, missing: nav.refs.filter((_r: string, i: number) => !got[i]) };
}

/* --- the espalier (round 6): a focused branch trained flat, as rows ------------------- */

/** one tier of an espalier: a child tag of the focus (or the focus's own
    notes, first), its notes in list order, wrapped into rows */
export interface EspalierTier { tag: string; notes: string[]; row: number; rows: number }
export interface EspalierSlot { tier: number; row: number; col: number; x: number; y: number }
export interface Espalier { focus: string; tiers: EspalierTier[]; slots: Map<string, EspalierSlot>; width: number; height: number }

/** THE ESPALIER: the focused tag's branch as a trained, flat grid. One tier
    per child tag in index order, top to bottom (the focus's own notes, if
    any, take the first tier); a tier's notes are every note under that
    child, its own first then its children's, in list order, evenly spaced
    along the row (`perRow` to a row, wrapping). Units: one slot is 1 wide,
    a row 1 high, and tiers sit `tierGap` apart. x grows right from 0, y
    falls from 0 at the top row. A view, not the palace: the at rest tree
    keeps every note's place; this only lays out what the focus shows */
export function espalierLayout(idx: Map<string, TagInfo>, focus: string, perRow = 12, tierGap = 0.6): Espalier {
  const info: TagInfo | undefined = idx.get(focus);
  if (info === undefined) { throw new Error(`semtree-demo: espalierLayout has no tag '${focus}'`); }
  if (!Number.isInteger(perRow) || perRow < 1) { throw new Error(`semtree-demo: espalierLayout needs a whole perRow >= 1 (got ${perRow})`); }
  if (!(tierGap >= 0)) { throw new Error(`semtree-demo: espalierLayout needs a tierGap >= 0 (got ${tierGap})`); }
  const under = (t: string, out: string[], seen: Set<string>): string[] => {
    const ti: TagInfo | undefined = idx.get(t);
    if (ti === undefined) { return out; }
    for (const n of ti.notes) { if (!seen.has(n)) { seen.add(n); out.push(n); } }
    for (const k of ti.kids) { under(k, out, seen); }
    return out;
  };
  const seen: Set<string> = new Set();
  const groups: Array<{ tag: string; notes: string[] }> = [];
  if (info.notes.length > 0) { groups.push({ tag: focus, notes: info.notes.filter((n: string) => { const fresh: boolean = !seen.has(n); seen.add(n); return fresh; }) }); }
  for (const k of info.kids) { groups.push({ tag: k, notes: under(k, [], seen) }); }
  const tiers: EspalierTier[] = [];
  const slots: Map<string, EspalierSlot> = new Map();
  let row: number = 0, y: number = 0, width: number = 0;
  groups.forEach((g: { tag: string; notes: string[] }, ti: number) => {
    const rows: number = Math.max(1, Math.ceil(g.notes.length / perRow));
    tiers.push({ tag: g.tag, notes: g.notes, row, rows });
    g.notes.forEach((n: string, j: number) => {
      const r: number = Math.floor(j / perRow), col: number = j % perRow;
      slots.set(n, { tier: ti, row: row + r, col, x: col, y: y - r });
      width = Math.max(width, col + 1);
    });
    row += rows;
    y -= rows + tierGap;
  });
  return { focus, tiers, slots, width, height: -y - tierGap };
}

/* --- round 8: the focus highlights the shape that is there ------------------------------ */

/** Round 8's rule: a click never rearranges the tree. The espalier (round 6)
    stays for comparison behind `espalier=1`, off by default */
export const ESPALIER_BY_DEFAULT: boolean = false;

/** DEGREE OF INTEREST (Furnas): each tag's tier under a focus. 'focus' is
    the focused subtree, 'path' its ancestors to the trunk, then the rest by
    DOI = -depth - treeDistance(tag, focus) (closest kin first on a tie): a
    tag is 'near' while the notes it holds fit the `budget`, else 'far'.
    With no focus every tag is the focus (the tree at rest) */
export type DoiTier = 'focus' | 'path' | 'near' | 'far';
export function doiTiers(idx: Map<string, TagInfo>, focus: string | null, budget: number): Map<string, DoiTier> {
  if (Number.isNaN(budget) || !(budget >= 0)) { throw new Error(`semtree-demo: doiTiers needs a budget >= 0 (got ${budget})`); }
  const out: Map<string, DoiTier> = new Map();
  if (focus === null) { for (const k of idx.keys()) { out.set(k, 'focus'); } return out; }
  const f: TagInfo | undefined = idx.get(focus);
  if (f === undefined) { throw new Error(`semtree-demo: doiTiers has no tag '${focus}'`); }
  const stack: string[] = [focus];
  while (stack.length > 0) {
    const t: string = stack.pop() as string;
    out.set(t, 'focus');
    for (const k of idx.get(t)?.kids ?? []) { stack.push(k); }
  }
  for (let p: string | null = f.parent; p !== null; p = idx.get(p)?.parent ?? null) { out.set(p, 'path'); }
  const order: Map<string, number> = new Map([...idx.keys()].map((k: string, i: number) => [k, i]));
  const rest: Array<{ ref: string; doi: number; dist: number; notes: number }> = [];
  for (const info of idx.values()) {
    if (out.has(info.ref)) { continue; }
    // the lowest common ancestor is the first ancestor on the path
    let a: string | null = info.parent;
    while (a !== null && out.get(a) !== 'path') { a = idx.get(a)?.parent ?? null; }
    const lcaDepth: number = a === null ? 0 : (idx.get(a) as TagInfo).depth;
    const dist: number = info.depth + f.depth - 2 * lcaDepth;
    rest.push({ ref: info.ref, doi: -info.depth - dist, dist, notes: info.notes.length });
  }
  rest.sort((x, y) => y.doi - x.doi || x.dist - y.dist || (order.get(x.ref) as number) - (order.get(y.ref) as number));
  let spent: number = 0;
  for (const r of rest) {
    if (spent + r.notes <= budget) { spent += r.notes; out.set(r.ref, 'near'); } else { out.set(r.ref, 'far'); }
  }
  return out;
}

/** what a tier wears: leaf scale, canopy tuft scale, and how much the
    limbs inside thicken (in leaf sizes, out along the bark's normals).
    `last`: the focus is a tag of notes (the final drill). `rest`: no focus,
    the tree untouched */
export function doiZoom(tier: DoiTier, last: boolean, rest = false): { leaf: number; tuft: number; wood: number } {
  if (rest) { return { leaf: 1, tuft: 1, wood: 0 }; }
  switch (tier) {
    case 'focus': return last ? { leaf: 1.4, tuft: 0.3, wood: 0.06 } : { leaf: 1.3, tuft: 0.55, wood: 0.06 };
    case 'path': return { leaf: 0.7, tuft: 0.5, wood: 0 };
    case 'near': return { leaf: 0.55, tuft: 0.35, wood: 0 };
    case 'far': return { leaf: 0.32, tuft: 0.18, wood: 0 };
    default: throw new Error(`semtree-demo: doiZoom has no unknown tier '${String(tier)}'`);
  }
}

/** GENTLE SEPARATION: leaves that overlap on screen ease apart across the
    view (offsets perpendicular to `view`), each by at most `maxShift`, so a
    leaf stays where it was and only stops covering its neighbour. A few
    rounds of pairwise push on a grid; deterministic. Returns one offset per
    point (exact zeros where nothing overlapped) */
export function separateInPlace(pts: V3[], radii: number[], view: V3, maxShift: number, iters = pts.length > 1500 ? 6 : 16): V3[] {
  if (radii.length !== pts.length) { throw new Error(`semtree-demo: separateInPlace needs one radius per point (${pts.length} points, ${radii.length} radii)`); }
  if (!view.every(Number.isFinite) || Math.hypot(...view) < 1e-9) { throw new Error('semtree-demo: separateInPlace needs a finite, nonzero view'); }
  if (!Number.isFinite(maxShift) || maxShift < 0) { throw new Error(`semtree-demo: separateInPlace needs a maxShift >= 0 (got ${maxShift})`); }
  for (let i = 0; i < pts.length; i++) {
    if (!pts[i].every(Number.isFinite) || !Number.isFinite(radii[i]) || radii[i] < 0) { throw new Error(`semtree-demo: separateInPlace needs finite points and radii (point ${i})`); }
  }
  const n: THREE.Vector3 = vec(view).normalize();
  const u: THREE.Vector3 = new THREE.Vector3().crossVectors(n, Math.abs(n.y) < 0.95 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
  const w: THREE.Vector3 = new THREE.Vector3().crossVectors(u, n).normalize();
  const N: number = pts.length;
  const px: Float64Array = new Float64Array(N), py: Float64Array = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const p: V3 = pts[i];
    px[i] = p[0] * u.x + p[1] * u.y + p[2] * u.z;
    py[i] = p[0] * w.x + p[1] * w.y + p[2] * w.z;
  }
  const ox: Float64Array = new Float64Array(N), oy: Float64Array = new Float64Array(N);
  const rMax: number = radii.reduce((m: number, r: number) => Math.max(m, r), 0);
  if (N > 1 && rMax > 0 && maxShift > 0) {
    const cell: number = rMax * 2;
    const dx: Float64Array = new Float64Array(N), dy: Float64Array = new Float64Array(N);
    for (let it = 0; it < iters; it++) {
      // a cell's key packs its two grid coordinates into one number
      const key = (gx: number, gy: number): number => gx * 1048576 + gy;
      const grid: Map<number, number[]> = new Map();
      for (let i = 0; i < N; i++) {
        const k: number = key(Math.floor((px[i] + ox[i]) / cell), Math.floor((py[i] + oy[i]) / cell));
        const b: number[] | undefined = grid.get(k);
        if (b === undefined) { grid.set(k, [i]); } else { b.push(i); }
      }
      dx.fill(0); dy.fill(0);
      let any: boolean = false;
      for (let i = 0; i < N; i++) {
        const xi: number = px[i] + ox[i], yi: number = py[i] + oy[i];
        const cx: number = Math.floor(xi / cell), cy: number = Math.floor(yi / cell);
        for (let gx = cx - 1; gx <= cx + 1; gx++) {
          for (let gy = cy - 1; gy <= cy + 1; gy++) {
            const bucket: number[] | undefined = grid.get(key(gx, gy));
            if (bucket === undefined) { continue; }
            for (const j of bucket) {
              if (j <= i) { continue; }
              let ex: number = px[j] + ox[j] - xi, ey: number = py[j] + oy[j] - yi;
              const d: number = Math.hypot(ex, ey);
              const over: number = radii[i] + radii[j] - d;
              if (over <= 0) { continue; }
              if (d < 1e-9) {
                // one sightline: part them along a seeded bearing
                const a: number = (((i * 7919 + j * 104729) % 360) * Math.PI) / 180;
                ex = Math.cos(a); ey = Math.sin(a);
              } else { ex /= d; ey /= d; }
              const push: number = over * 0.25;
              dx[i] -= ex * push; dy[i] -= ey * push;
              dx[j] += ex * push; dy[j] += ey * push;
              any = true;
            }
          }
        }
      }
      if (!any) { break; }
      // settled: the leaves already at their nudge's end push in vain
      let moved: number = 0;
      for (let i = 0; i < N; i++) {
        const x0: number = ox[i], y0: number = oy[i];
        ox[i] += dx[i]; oy[i] += dy[i];
        const l: number = Math.hypot(ox[i], oy[i]);
        if (l > maxShift) { ox[i] *= maxShift / l; oy[i] *= maxShift / l; }
        moved = Math.max(moved, Math.hypot(ox[i] - x0, oy[i] - y0));
      }
      if (moved < maxShift * 0.02) { break; }
    }
  }
  const out: V3[] = [];
  for (let i = 0; i < N; i++) {
    if (ox[i] === 0 && oy[i] === 0) { out.push([0, 0, 0]); continue; }
    out.push([u.x * ox[i] + w.x * oy[i], u.y * ox[i] + w.y * oy[i], u.z * ox[i] + w.z * oy[i]]);
  }
  return out;
}

/** how far a focused leaf may ease from its place, in leaf sizes */
export const FOCUS_NUDGE: number = 0.35;

/** THE FOCUS DRESS, in place: each leaf's scale by its tier (doiZoom, grown
    about the end of its stem, so it stays on its twig) and, for the leaves in
    the focus, a small offset across the view so the grown leaves stop
    covering one another (separateInPlace, at most FOCUS_NUDGE leaf sizes).
    Nothing outside the focus moves; nothing is reordered or regrouped */
export function focusDress(nav: DemoNav, tiers: Map<string, DoiTier>, last: boolean, view: V3, rest = false): { scale: number[]; offset: V3[] } {
  const scale: number[] = [];
  const offset: V3[] = nav.refs.map((): V3 => [0, 0, 0]);
  const ids: number[] = [], pts: V3[] = [], radii: number[] = [];
  for (let i = 0; i < nav.refs.length; i++) {
    const tier: DoiTier | undefined = tiers.get(nav.tags[i]);
    if (tier === undefined) { throw new Error(`semtree-demo: focusDress has no tier for tag '${nav.tags[i]}'`); }
    const z: number = doiZoom(tier, last, rest).leaf;
    scale.push(z);
    if (rest || tier !== 'focus') { continue; }
    const p: V3 = nav.pos[i], b: V3 = nav.blade[i], s: number = nav.size[i];
    const f: V3 = [b[0] - p[0], b[1] - p[1], b[2] - p[2]];
    const fl: number = Math.hypot(...f) || 1;
    const o: V3 = [p[0] + (f[0] / fl) * s * nav.stem, p[1] + (f[1] / fl) * s * nav.stem, p[2] + (f[2] / fl) * s * nav.stem];
    ids.push(i);
    pts.push([o[0] + (b[0] - o[0]) * z, o[1] + (b[1] - o[1]) * z, o[2] + (b[2] - o[2]) * z]);
    radii.push(0.42 * s * z);
  }
  if (ids.length > 1) {
    const off: V3[] = separateInPlace(pts, radii, view, FOCUS_NUDGE * nav.leafSize);
    ids.forEach((i: number, k: number) => { offset[i] = off[k]; });
  }
  return { scale, offset };
}

/** EXCENTRIC LABELING (Fekete and Plaisant): the leaves within `radius` px
    of the pointer, the nearest `max` of them, listed in two columns beside
    the lens (left of the pointer on the left), each column in the leaves'
    own height order so no two leader lines cross. `more`: in the lens but
    not listed. `which`: only these leaves (the focus) */
export interface ExcentricItem { i: number; side: 'left' | 'right'; lx: number; ly: number }
export function excentricLabels(pts: ScreenLeaf[], x: number, y: number, radius: number, max: number, rowH: number, which: number[] | null = null): { items: ExcentricItem[]; more: number } {
  if (!Number.isFinite(x) || !Number.isFinite(y)) { throw new Error(`semtree-demo: excentricLabels needs a finite pointer (got ${x}, ${y})`); }
  if (!(radius > 0) || !Number.isFinite(radius)) { throw new Error(`semtree-demo: excentricLabels needs a radius > 0 (got ${radius})`); }
  if (!Number.isInteger(max) || max < 1) { throw new Error(`semtree-demo: excentricLabels needs a whole max >= 1 (got ${max})`); }
  if (!(rowH > 0)) { throw new Error(`semtree-demo: excentricLabels needs a row height > 0 (got ${rowH})`); }
  const idx: number[] = which ?? pts.map((_: ScreenLeaf, i: number) => i);
  const inLens: Array<{ i: number; d: number; z: number }> = [];
  for (const i of idx) {
    const p: ScreenLeaf | undefined = pts[i];
    if (p === undefined || !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z) || p.z > 1) { continue; }
    const d: number = Math.hypot(p.x - x, p.y - y);
    if (d <= radius) { inLens.push({ i, d, z: p.z }); }
  }
  inLens.sort((a, b) => a.d - b.d || a.z - b.z || a.i - b.i);
  const chosen: number[] = inLens.slice(0, max).map((c) => c.i);
  const items: ExcentricItem[] = [];
  for (const side of ['left', 'right'] as const) {
    const col: number[] = chosen.filter((i: number) => (pts[i].x < x) === (side === 'left'))
      .sort((a: number, b: number) => pts[a].y - pts[b].y || pts[a].x - pts[b].x || a - b);
    col.forEach((i: number, k: number) => {
      items.push({ i, side, lx: side === 'left' ? x - radius - 14 : x + radius + 14, ly: y + (k - (col.length - 1) / 2) * rowH });
    });
  }
  return { items, more: inLens.length - chosen.length };
}

/** the share of leaves (of `which`, or all) a hand can REACH: picked
    outright (pickableShare's test), or listed by the excentric lens with
    the pointer resting anywhere within `lensSlack` px of its blade (all
    four points off it, and on it) */
export function lensReachShare(pts: ScreenLeaf[], reach: number, rule: 'nearest' | 'front', lensR: number, max: number, which: number[] | null = null, slack = 3, lensSlack = 8): number {
  if (!(lensR > 0)) { throw new Error(`semtree-demo: lensReachShare needs a lens radius > 0 (got ${lensR})`); }
  const idx: number[] = which ?? pts.map((_: ScreenLeaf, i: number) => i);
  const on: number[] = idx.filter((i: number) => { const p: ScreenLeaf | undefined = pts[i]; return p !== undefined && p.z <= 1 && Number.isFinite(p.x); });
  if (on.length === 0) { return 0; }
  const offs: Array<[number, number]> = [[0, 0], [slack, 0], [-slack, 0], [0, slack], [0, -slack]];
  return on.filter((i: number) =>
    offs.every(([dx, dy]: [number, number]) => pickLeaf(pts, pts[i].x + dx, pts[i].y + dy, reach, rule) === i)
    || [[0, 0], [lensSlack, 0], [-lensSlack, 0], [0, lensSlack], [0, -lensSlack]].every(([dx, dy]: number[]) =>
      excentricLabels(pts, pts[i].x + dx, pts[i].y + dy, lensR, max, 18, which).items.some((it: ExcentricItem) => it.i === i))).length / on.length;
}

/** SEMANTIC ZOOM: a leaf's span in pixels at a distance, and what the view
    shows at that span: 'crown' (regions: bands, signs, the map), 'branch'
    (and the counts of distant clumps), 'leaf' (and each leaf's marks) */
/** thresholds on `leafPixels` of the leaf size (a card spans about half of
    it on screen), set from the medium garden: the whole tree sits near 30 */
export const SEMANTIC_PX: { branch: number; leaf: number } = { branch: 40, leaf: 90 };
export type SemanticTier = 'crown' | 'branch' | 'leaf';
export function leafPixels(leafSize: number, dist: number, fovDeg: number, viewH: number): number {
  if (![leafSize, dist, fovDeg, viewH].every((v: number) => Number.isFinite(v) && v > 0) || fovDeg >= 180) {
    throw new Error(`semtree-demo: leafPixels needs a positive size, distance, fov under 180, and view height (got ${leafSize}, ${dist}, ${fovDeg}, ${viewH})`);
  }
  return (leafSize / (2 * dist * Math.tan((fovDeg * Math.PI) / 360))) * viewH;
}
export function semanticTier(px: number): SemanticTier {
  if (!Number.isFinite(px) || px < 0) { throw new Error(`semtree-demo: semanticTier needs a pixel span >= 0 (got ${px})`); }
  return px < SEMANTIC_PX.branch ? 'crown' : px < SEMANTIC_PX.leaf ? 'branch' : 'leaf';
}

/** the merged wood's runs: each limb's triangles [t0, t1) and the vertices
    they use [v0, v1), so a limb can be thickened or tinted in place */
export interface WoodSpan { ref: string; t0: number; t1: number; v0: number; v1: number; dress: boolean }
export function woodSpans(wood: THREE.Mesh): WoodSpan[] {
  const ranges: Array<{ start: number; ref: string; dress?: boolean }> | undefined = wood.userData.ranges as Array<{ start: number; ref: string; dress?: boolean }> | undefined;
  if (!Array.isArray(ranges)) { throw new Error('semtree-demo: woodSpans found no face ranges (not a demo tree\'s wood)'); }
  const index: THREE.BufferAttribute | null = wood.geometry.index;
  if (index === null) { throw new Error('semtree-demo: woodSpans needs indexed wood'); }
  const tris: number = index.count / 3;
  return ranges.map((r: { start: number; ref: string; dress?: boolean }, k: number): WoodSpan => {
    const t1: number = k + 1 < ranges.length ? ranges[k + 1].start : tris;
    let v0: number = Infinity, v1: number = -1;
    for (let q = r.start * 3; q < t1 * 3; q++) { const v: number = index.getX(q); if (v < v0) { v0 = v; } if (v > v1) { v1 = v; } }
    return { ref: r.ref, t0: r.start, t1, v0: v0 === Infinity ? 0 : v0, v1: v1 + 1, dress: r.dress === true };
  });
}

/** which way the bark's normals face: 1 if out of the wood, -1 if in (round
    8's tubes wound inside out; round 9 winds them out, so it is 1). Measured on the trunk,
    the first span: its normals against the spread of its vertices about
    their middle, across the height */
export function woodOutward(wood: THREE.Mesh, spans: WoodSpan[]): 1 | -1 {
  if (spans.length === 0) { throw new Error('semtree-demo: woodOutward has no spans to measure'); }
  const pos: THREE.BufferAttribute = wood.geometry.getAttribute('position') as THREE.BufferAttribute;
  const nrm: THREE.BufferAttribute | undefined = wood.geometry.getAttribute('normal') as THREE.BufferAttribute | undefined;
  if (nrm === undefined) { throw new Error('semtree-demo: woodOutward needs wood with normals'); }
  const s: WoodSpan = spans[0];
  let cx: number = 0, cz: number = 0;
  for (let v = s.v0; v < s.v1; v++) { cx += pos.getX(v); cz += pos.getZ(v); }
  cx /= Math.max(1, s.v1 - s.v0); cz /= Math.max(1, s.v1 - s.v0);
  let sum: number = 0;
  for (let v = s.v0; v < s.v1; v++) { sum += (pos.getX(v) - cx) * nrm.getX(v) + (pos.getZ(v) - cz) * nrm.getZ(v); }
  return sum >= 0 ? 1 : -1;
}

/** THE FIND HARNESS: a seeded target note for trial k, and a plain summary
    (medians) of the trials timed so far */
export function findTarget(refs: string[], k: number): string {
  if (refs.length === 0) { throw new Error('semtree-demo: findTarget has no notes to pick from'); }
  return refs[(hashString(`find:${k}`) >>> 0) % refs.length];
}
export function findStats(trials: Array<{ ms: number; clicks: number }>): { n: number; medianMs: number; medianClicks: number } {
  for (const t of trials) {
    if (!Number.isFinite(t.ms) || t.ms < 0 || !Number.isInteger(t.clicks) || t.clicks < 0) { throw new Error(`semtree-demo: findStats got a bad trial (${t.ms} ms, ${t.clicks} clicks)`); }
  }
  const med = (xs: number[]): number => {
    if (xs.length === 0) { return 0; }
    const s: number[] = [...xs].sort((a: number, b: number) => a - b);
    const h: number = Math.floor(s.length / 2);
    return s.length % 2 === 1 ? s[h] : (s[h - 1] + s[h]) / 2;
  };
  return { n: trials.length, medianMs: med(trials.map((t) => t.ms)), medianClicks: med(trials.map((t) => t.clicks)) };
}

/* --- round 9: the palace, measured across species; clean wood; a pick guarantee -------- */

/** Spearman's rank correlation of two equal length samples (ties take their
    mean rank). Throws on unequal or empty input, or a non finite value */
export function spearman(a: number[], b: number[]): number {
  if (a.length !== b.length) { throw new Error(`semtree-demo: spearman needs equal samples (${a.length} vs ${b.length})`); }
  if (a.length < 2) { throw new Error('semtree-demo: spearman needs at least two pairs'); }
  if (!a.every(Number.isFinite) || !b.every(Number.isFinite)) { throw new Error('semtree-demo: spearman needs finite values'); }
  const ranks = (x: number[]): number[] => {
    const o: number[] = x.map((_: number, i: number) => i).sort((i: number, j: number) => x[i] - x[j]);
    const r: number[] = new Array(x.length).fill(0);
    for (let k = 0; k < o.length;) {
      let e: number = k;
      while (e + 1 < o.length && x[o[e + 1]] === x[o[k]]) { e++; }
      for (let q = k; q <= e; q++) { r[o[q]] = (k + e) / 2; }
      k = e + 1;
    }
    return r;
  };
  const ra: number[] = ranks(a), rb: number[] = ranks(b);
  const ma: number = ra.reduce((s: number, v: number) => s + v, 0) / ra.length, mb: number = rb.reduce((s: number, v: number) => s + v, 0) / rb.length;
  let num: number = 0, da: number = 0, db: number = 0;
  for (let i = 0; i < ra.length; i++) { num += (ra[i] - ma) * (rb[i] - mb); da += (ra[i] - ma) ** 2; db += (rb[i] - mb) ** 2; }
  // a constant sample has no order to agree with: perfect only if both are constant
  if (da === 0 || db === 0) { return da === db ? 1 : 0; }
  return num / Math.sqrt(da * db);
}

/** a leaf's ANCHOR as drawn (round 14): its blade middle, the card riding
    out at the end of its stem. Where it is seen and clicked */
export const anchorOf = (f: DemoLeafRow, stem: number): V3 => {
  const k: number = f.size * (0.55 + stem);
  return [f.pos[0] + f.fwd[0] * k, f.pos[1] + f.fwd[1] * k, f.pos[2] + f.fwd[2] * k];
};

/** ANCHOR IDENTITY (round 14): a note's leaf lies at the same anchor in
    every theme. The tolerance is in LEAF CELLS (the canonical leaf's size):
    a quarter of a cell, half the closest spacing of the anchors themselves
    (anchorSpacing: the nearest neighbour sits at 0.48 cells or more for 95%
    of the notes, at 0.82 to 0.91 for the median, small to large). Kept
    within it, an anchor is always nearer its own place than any
    neighbour's, so no note can be mistaken for another across themes. A
    quarter cell is under 0.9% of the crown's radius at medium and 0.45% at
    large. A full posture moves a blade at most POSTURE_SHIFT * sqrt(2) */
export const ANCHOR_TOL: number = 0.25;
export interface AnchorIdentity {
  /** each leaf's distance from its canonical anchor, in leaf cells */
  median: number; p95: number; max: number;
  /** the share of leaves whose nearest canonical anchor is their own */
  own: number;
  n: number; worst: string;
  /** one leaf cell in crown radii (to read the tolerance as a share of the crown) */
  cellInCrown: number;
}
export function anchorIdentity(canon: CanonLayout, l: DemoLayout): AnchorIdentity {
  const F: FormBase = formOf(canon);
  if (l.leaves.length !== canon.leaves.length) { throw new Error(`semtree-demo: anchorIdentity compares one garden (${l.leaves.length} vs ${canon.leaves.length} leaves)`); }
  if (l.leaves.length === 0) { throw new Error('semtree-demo: anchorIdentity has no leaves to compare'); }
  const cell: number = canon.leafSize;
  // the canonical anchors on a grid a cell wide, for the nearest one
  const grid: Map<string, number[]> = new Map();
  const key = (p: V3): string => `${Math.floor(p[0] / cell)},${Math.floor(p[1] / cell)},${Math.floor(p[2] / cell)}`;
  F.anchors.forEach((p: V3, i: number) => { const k: string = key(p); const a: number[] | undefined = grid.get(k); if (a === undefined) { grid.set(k, [i]); } else { a.push(i); } });
  const d: number[] = [];
  let own: number = 0, worst: string = '', wd: number = -1;
  l.leaves.forEach((f: DemoLeafRow, i: number) => {
    if (f.ref !== canon.leaves[i].ref) { throw new Error(`semtree-demo: anchorIdentity leaf ${i} is ${f.ref}, the form's is ${canon.leaves[i].ref}`); }
    const a: V3 = anchorOf(f, l.stem), b: V3 = F.anchors[i];
    const di: number = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / cell;
    d.push(di);
    if (di > wd) { wd = di; worst = f.ref; }
    // its nearest canonical anchor (a few cells round it)
    const c: number[] = [Math.floor(a[0] / cell), Math.floor(a[1] / cell), Math.floor(a[2] / cell)];
    let best: number = -1, bd: number = Infinity;
    for (let x = -1; x <= 1; x++) { for (let y = -1; y <= 1; y++) { for (let z = -1; z <= 1; z++) {
      for (const j of grid.get(`${c[0] + x},${c[1] + y},${c[2] + z}`) ?? []) {
        const q: V3 = F.anchors[j];
        const dd: number = (a[0] - q[0]) ** 2 + (a[1] - q[1]) ** 2 + (a[2] - q[2]) ** 2;
        if (dd < bd) { bd = dd; best = j; }
      }
    } } }
    if (best === i) { own++; }
  });
  const q: DeltaStats = quantiles(d);
  let reach: number = 0;
  for (const p of F.anchors) { reach = Math.max(reach, Math.hypot(p[0] - F.axis[0][0], p[2] - F.axis[0][2])); }
  return { median: q.median, p95: q.p95, max: q.max, own: own / l.leaves.length, n: d.length, worst, cellInCrown: cell / Math.max(1e-6, reach) };
}

/** the spacing of the canonical anchors: each one's nearest neighbour, in
    leaf cells (ANCHOR_TOL stays well under half its low end) */
export function anchorSpacing(canon: CanonLayout): { p05: number; median: number; n: number } {
  const F: FormBase = formOf(canon);
  const cell: number = canon.leafSize;
  const grid: Map<string, number[]> = new Map();
  const at = (p: V3): number[] => [Math.floor(p[0] / cell), Math.floor(p[1] / cell), Math.floor(p[2] / cell)];
  F.anchors.forEach((p: V3, i: number) => { const k: string = at(p).join(','); const a: number[] | undefined = grid.get(k); if (a === undefined) { grid.set(k, [i]); } else { a.push(i); } });
  const nn: number[] = F.anchors.map((p: V3, i: number): number => {
    const c: number[] = at(p);
    let bd: number = Infinity;
    for (let r = 1; r <= 3 && !Number.isFinite(bd); r++) {
      for (let x = -r; x <= r; x++) { for (let y = -r; y <= r; y++) { for (let z = -r; z <= r; z++) {
        for (const j of grid.get(`${c[0] + x},${c[1] + y},${c[2] + z}`) ?? []) { if (j !== i) { bd = Math.min(bd, Math.hypot(p[0] - F.anchors[j][0], p[1] - F.anchors[j][1], p[2] - F.anchors[j][2])); } }
      } } }
    }
    return bd / cell;
  }).filter((x: number) => Number.isFinite(x)).sort((a: number, b: number) => a - b);
  if (nn.length === 0) { return { p05: Infinity, median: Infinity, n: 0 }; }
  return { p05: nn[Math.floor(0.05 * (nn.length - 1))], median: nn[Math.floor(0.5 * (nn.length - 1))], n: nn.length };
}

/** THE SAME SKELETON (round 14): a theme's wood is the form's, limb for
    limb (the same tags, depths, parents) and point for point (`moved`, the
    largest gap in leaf cells). A theme that adds, drops, or moves a limb
    is caught here */
export interface SkeletonMatch { same: boolean; limbs: number; form: number; moved: number; worst: string }
export function sameSkeleton(canon: CanonLayout, l: DemoLayout): SkeletonMatch {
  const F: FormBase = formOf(canon);
  if (!Array.isArray(l.limbs) || l.limbs.length === 0) { throw new Error('semtree-demo: sameSkeleton needs a layout with wood'); }
  let moved: number = 0, worst: string = '';
  const n: number = Math.min(l.limbs.length, F.limbs.length);
  let topo: boolean = l.limbs.length === F.limbs.length;
  for (let i = 0; i < n; i++) {
    const a: DemoLimb = l.limbs[i], b: DemoLimb = F.limbs[i];
    if (a.ref !== b.ref || a.depth !== b.depth || (a.parent ?? -1) !== (b.parent ?? -1) || a.path.length !== b.path.length) { topo = false; if (worst === '') { worst = `limb ${i} is ${a.ref}@${a.depth}, the form's ${b.ref}@${b.depth}`; } continue; }
    a.path.forEach((p: V3, k: number) => {
      const q: V3 = b.path[k];
      const dd: number = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / canon.leafSize;
      if (dd > moved) { moved = dd; if (dd > 1e-6) { worst = `${a.ref} point ${k} moved ${dd.toFixed(3)} cells`; } }
    });
  }
  if (!topo && worst === '') { worst = `${l.limbs.length} limbs, the form has ${F.limbs.length}`; }
  return { same: topo && moved <= 1e-6, limbs: l.limbs.length, form: F.limbs.length, moved, worst };
}

/** GROWTH STABILITY: how the notes a garden had move once it gains notes,
    in radii of the earlier crown (leafDrift) and in degrees of bearing */
export interface GrowthStability { drift: DeltaStats; bearing: DeltaStats; elsewhere: DeltaStats }
export function growthStability(before: DemoLayout, after: DemoLayout): GrowthStability {
  const at: Map<string, DemoLeafRow> = new Map(after.leaves.map((f: DemoLeafRow) => [`${f.tag}\u0000${f.ref}`, f]));
  const deg: number[] = [];
  for (const f of before.leaves) {
    const g: DemoLeafRow | undefined = at.get(`${f.tag}\u0000${f.ref}`);
    if (g === undefined) { throw new Error(`semtree-demo: note ${f.ref} vanished as the garden grew`); }
    deg.push(Math.abs(wrapPi(bearingOf(before.axis, f.pos) - bearingOf(after.axis, g.pos))) * 180 / Math.PI);
  }
  // ELSEWHERE: notes on tags that gained no notes (the promise: notes added
  // elsewhere move a note only a little; a tag that grows may reflow its own)
  const count = (l: DemoLayout): Map<string, number> => { const m: Map<string, number> = new Map(); for (const f of l.leaves) { m.set(f.tag, (m.get(f.tag) ?? 0) + 1); } return m; };
  const nb: Map<string, number> = count(before), na: Map<string, number> = count(after);
  let reach: number = 0;
  for (const f of before.leaves) { reach = Math.max(reach, Math.hypot(f.pos[0], f.pos[2])); }
  const far: number[] = [];
  for (const f of before.leaves) {
    if (na.get(f.tag) !== nb.get(f.tag)) { continue; }
    const g: DemoLeafRow = at.get(`${f.tag}\u0000${f.ref}`) as DemoLeafRow;
    far.push(Math.hypot(f.pos[0] - g.pos[0], f.pos[1] - g.pos[1], f.pos[2] - g.pos[2]) / Math.max(1e-6, reach));
  }
  return { drift: leafDrift(before, after), bearing: quantiles(deg), elsewhere: far.length > 0 ? quantiles(far) : { median: 0, p95: 0, max: 0, n: 0 } };
}

/** the closest approach of two segments [p0, p1] and [q0, q1]: the distance
    and where it falls on each (0..1) */
export function segmentGap(p0: V3, p1: V3, q0: V3, q1: V3): { d: number; s: number; t: number } {
  const d1: V3 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], d2: V3 = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]];
  const r: V3 = [p0[0] - q0[0], p0[1] - q0[1], p0[2] - q0[2]];
  const dot = (x: V3, y: V3): number => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const a: number = dot(d1, d1), e: number = dot(d2, d2), f: number = dot(d2, r);
  let s: number, t: number;
  if (a <= 1e-12 && e <= 1e-12) { s = 0; t = 0; }
  else if (a <= 1e-12) { s = 0; t = clamp01(f / e); }
  else {
    const c: number = dot(d1, r);
    if (e <= 1e-12) { t = 0; s = clamp01(-c / a); }
    else {
      const b: number = dot(d1, d2), den: number = a * e - b * b;
      s = den > 1e-12 ? clamp01((b * f - c * e) / den) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp01(-c / a); } else if (t > 1) { t = 1; s = clamp01((b - c) / a); }
    }
  }
  const P: V3 = [p0[0] + d1[0] * s, p0[1] + d1[1] * s, p0[2] + d1[2] * s], Q: V3 = [q0[0] + d2[0] * t, q0[1] + d2[1] * t, q0[2] + d2[2] * t];
  return { d: Math.hypot(P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]), s, t };
}

/** JOINTS (round 13), measured on a styled layout: `fat` counts children
    thicker than their parent where they leave it (a stub's end would show
    out of the parent's bark; two limbs both at the twig floor are equal,
    not fat), `offSeat` children whose seat lies off their parent's axis by
    more than 0.6 of its radius (a limb floating beside its parent) */
export interface WoodJoints { fat: number; offSeat: number; n: number; worst: string[] }
export function woodJoints(layout: DemoLayout): WoodJoints {
  if (!Array.isArray(layout.limbs) || layout.limbs.length === 0) { throw new Error('semtree-demo: woodJoints needs a layout with wood'); }
  let fat: number = 0, offSeat: number = 0, n: number = 0;
  const worst: string[] = [];
  layout.limbs.forEach((b: DemoLimb) => {
    const p: number = b.parent ?? -1;
    if (b.depth === 0 || p < 0) { return; }
    const host: DemoLimb | undefined = layout.limbs[p];
    if (host === undefined) { throw new Error(`semtree-demo: limb "${b.ref}" names parent ${p}, of ${layout.limbs.length}`); }
    n++;
    let best: number = Infinity, bs: number = 0;
    for (let k = 1; k < host.path.length; k++) {
      const g: { d: number; s: number; t: number } = segmentGap(b.path[0], b.path[0], host.path[k - 1], host.path[k]);
      if (g.d < best) { best = g.d; bs = (k - 1 + g.t) / (host.path.length - 1); }
    }
    const Rp: number = limbR(host, bs), rc: number = limbR(b, 0);
    if (rc > Rp * 1.02) { fat++; if (worst.length < 6) { worst.push(`${b.ref} r ${rc.toFixed(2)} > parent ${Rp.toFixed(2)}`); } }
    if (best > Rp * 0.6) { offSeat++; if (worst.length < 6) { worst.push(`${b.ref} seat ${best.toFixed(2)} off its parent (r ${Rp.toFixed(2)})`); } }
  });
  return { fat, offSeat, n, worst };
}

/** CLEAN WOOD, measured on a styled layout (every limb a tube of radius
    r0..r1, the trunk flared as growDemoTree draws it):
     limbTrunk: limbs that pass through the trunk past their own seat
     limbLimb:  pairs of limbs (neither the other's parent) whose tubes meet
     sibGap:    the smallest clear gap between sibling limbs past their
                seats, in leaf sizes (negative: they meet)
     twigKnots: pairs of twigs on one tag that cross past their seats
    Parent and child meet at the seat by design and are not counted */
export interface WoodClean { limbTrunk: number; limbLimb: number; sibGap: number; twigKnots: number; worst: string[] }
export function woodClean(layout: DemoLayout): WoodClean {
  const l0: DemoLayout = layout;
  // round 12: a banyan's prop roots are wood too, each a limb off its host
  // round 14b: the surface roots are wood too, each a limb off the trunk
  const ti0: number = layout.limbs.findIndex((b: DemoLimb) => b.depth === 0);
  // (a root's small fork is a child of its root, which stands among the
  // pseudo limbs after the props and aerial roots)
  const rootBase: number = layout.limbs.length + (layout.props ?? []).length + (layout.aerial ?? []).length;
  const surface: DemoProp[] = ti0 < 0 ? [] : (layout.roots ?? []).map((r: DemoRoot): DemoProp => ({ host: r.of !== undefined ? rootBase + r.of : ti0, path: r.path, r0: r.rr[0], r1: r.rr[r.rr.length - 1] }));
  const roots: DemoProp[] = [...(layout.props ?? []), ...(layout.aerial ?? []), ...surface];
  const l: DemoLayout = roots.length === 0 ? l0 : {
    ...l0,
    limbs: [...l0.limbs, ...roots.map((pr: DemoProp): DemoLimb => ({ ref: `${layout.limbs[pr.host]?.ref ?? pr.host}~prop`, depth: (layout.limbs[pr.host]?.depth ?? 0) + 1, path: pr.path, r0: pr.r0, r1: pr.r1, flare: 0, parent: pr.host }))],
  };
  const parent: Map<number, number> = new Map();
  const radiusAt = (b: DemoLimb, s: number): number => {
    const r: number = limbR(b, s);
    return b.flare > 0 ? r * flareAt(b.flare, s) : r;
  };
  // a limb's parent: as the layout says, else the nearest shallower limb to its seat
  l.limbs.forEach((b: DemoLimb, i: number) => {
    if (b.depth === 0) { return; }
    if (b.parent !== undefined) { parent.set(i, b.parent); return; }
    let best: number = -1, bd: number = Infinity;
    l.limbs.forEach((p: DemoLimb, j: number) => {
      if (p.depth !== b.depth - 1) { return; }
      for (let k = 1; k < p.path.length; k++) { const g: number = segmentGap(b.path[0], b.path[0], p.path[k - 1], p.path[k]).d; if (g < bd) { bd = g; best = j; } }
    });
    parent.set(i, best);
  });
  // each limb as segments with their arc fraction, past its seat zone (a
  // seat zone is the parent's radius there plus the limb's own)
  interface Seg { a: V3; b: V3; s0: number; s1: number; limb: number }
  const segs: Seg[][] = l.limbs.map((b: DemoLimb, i: number): Seg[] => {
    const lens: number[] = [0];
    for (let k = 1; k < b.path.length; k++) { lens.push(lens[k - 1] + Math.hypot(b.path[k][0] - b.path[k - 1][0], b.path[k][1] - b.path[k - 1][1], b.path[k][2] - b.path[k - 1][2])); }
    const L: number = Math.max(1e-6, lens[lens.length - 1]);
    const p: number | undefined = parent.get(i);
    // (round 14b: a scaffold limb's shared leader is one piece with its
    // mates', measured from where it divides)
    const skip: number = Math.max(b.depth === 0 ? 0 : ((p !== undefined && p >= 0 ? l.limbs[p].r0 : 0) + b.r0) * 1.5 / L, b.lead !== undefined && b.lead.s > 0 ? b.lead.s + (b.r0 * 2.5) / L : 0);
    const out: Seg[] = [];
    for (let k = 1; k < b.path.length; k++) {
      const s0: number = lens[k - 1] / L, s1: number = lens[k] / L;
      if (s1 <= skip) { continue; }
      const f: number = s0 < skip ? (skip - s0) / (s1 - s0) : 0;
      const a: V3 = [b.path[k - 1][0] + (b.path[k][0] - b.path[k - 1][0]) * f, b.path[k - 1][1] + (b.path[k][1] - b.path[k - 1][1]) * f, b.path[k - 1][2] + (b.path[k][2] - b.path[k - 1][2]) * f];
      out.push({ a, b: b.path[k], s0: Math.max(s0, skip), s1, limb: i });
    }
    return out;
  });
  const gapOf = (i: number, j: number): number => {
    let g: number = Infinity;
    for (const x of segs[i]) {
      for (const y of segs[j]) {
        const h: { d: number; s: number; t: number } = segmentGap(x.a, x.b, y.a, y.b);
        const ri: number = radiusAt(l.limbs[i], x.s0 + (x.s1 - x.s0) * h.s), rj: number = radiusAt(l.limbs[j], y.s0 + (y.s1 - y.s0) * h.t);
        g = Math.min(g, h.d - ri - rj);
      }
    }
    return g;
  };
  let limbTrunk: number = 0, limbLimb: number = 0, sibGap: number = Infinity;
  const worst: Array<{ k: string; g: number }> = [];
  const trunk: number = l.limbs.findIndex((b: DemoLimb) => b.depth === 0);
  // the trunk: whole, from its foot (a first limb leaves it at its seat)
  const trunkSegs: Seg[] = trunk >= 0 ? l.limbs[trunk].path.slice(1).map((q: V3, k: number): Seg => ({ a: l.limbs[trunk].path[k], b: q, s0: k / (l.limbs[trunk].path.length - 1), s1: (k + 1) / (l.limbs[trunk].path.length - 1), limb: trunk })) : [];
  for (let i = 0; i < l.limbs.length; i++) {
    if (i === trunk) { continue; }
    if (trunk >= 0) {
      let g: number = Infinity;
      for (const x of segs[i]) {
        for (const y of trunkSegs) {
          const h: { d: number; s: number; t: number } = segmentGap(x.a, x.b, y.a, y.b);
          g = Math.min(g, h.d - radiusAt(l.limbs[i], x.s0 + (x.s1 - x.s0) * h.s) - radiusAt(l.limbs[trunk], y.s0 + (y.s1 - y.s0) * h.t));
        }
      }
      if (g < 0) { limbTrunk++; worst.push({ k: `${l.limbs[i].ref} x trunk`, g }); }
    }
    for (let j = i + 1; j < l.limbs.length; j++) {
      if (j === trunk || parent.get(i) === j || parent.get(j) === i) { continue; }
      const g: number = gapOf(i, j);
      if (parent.get(i) === parent.get(j)) { sibGap = Math.min(sibGap, g / l.leafSize); }
      if (g < 0) { limbLimb++; worst.push({ k: `${l.limbs[i].ref} x ${l.limbs[j].ref}`, g }); }
    }
  }
  // twigs: pairs on one tag whose sticks cross past their seats
  let twigKnots: number = 0;
  const byTag: Map<string, number[]> = new Map();
  l.twigs.forEach((t: DemoTwig, i: number) => { const a: number[] | undefined = byTag.get(t.ref); if (a === undefined) { byTag.set(t.ref, [i]); } else { a.push(i); } });
  // round 10: a twig is its path (a straight stick when it has none); the
  // gap is measured piece by piece, each piece's place by arc length
  interface TwigLine { pts: V3[]; arc: number[]; box: THREE.Box3; r: number }
  const lineOf = (t: DemoTwig): TwigLine => {
    const pts: V3[] = t.path ?? [t.a, t.b];
    const arc: number[] = [0];
    const box: THREE.Box3 = new THREE.Box3();
    for (let k = 0; k < pts.length; k++) {
      box.expandByPoint(vec(pts[k]));
      if (k > 0) { arc.push(arc[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1], pts[k][2] - pts[k - 1][2])); }
    }
    return { pts, arc, box, r: Math.max(t.r, t.r1 ?? t.r) };
  };
  const seatZone: number = l.leafSize * 0.6;
  for (const ids of byTag.values()) {
    const lines: TwigLine[] = ids.map((i: number) => lineOf(l.twigs[i]));
    for (let x = 0; x < ids.length; x++) {
      for (let y = x + 1; y < ids.length; y++) {
        const A: TwigLine = lines[x], B: TwigLine = lines[y];
        const reach: number = A.r + B.r;
        if (A.box.clone().expandByScalar(reach).intersectsBox(B.box) === false) { continue; }
        let knot: boolean = false;
        for (let p = 1; p < A.pts.length && !knot; p++) {
          for (let q = 1; q < B.pts.length && !knot; q++) {
            const h: { d: number; s: number; t: number } = segmentGap(A.pts[p - 1], A.pts[p], B.pts[q - 1], B.pts[q]);
            const sa: number = A.arc[p - 1] + (A.arc[p] - A.arc[p - 1]) * h.s, sb: number = B.arc[q - 1] + (B.arc[q] - B.arc[q - 1]) * h.t;
            if (h.d < reach && sa > seatZone && sb > seatZone) { knot = true; }
          }
        }
        if (knot) { twigKnots++; }
      }
    }
  }
  worst.sort((p, q) => p.g - q.g);
  return { limbTrunk, limbLimb, sibGap: sibGap === Infinity ? 0 : sibGap, twigKnots, worst: worst.slice(0, 8).map((w) => `${w.k} (${(w.g / l.leafSize).toFixed(2)} leaf)`) };
}

/** PICK OWNERSHIP, fast: which leaves (of `which`, or all) a hand can pick
    by the nearest rule, the same answer as pickableShare(.., 'nearest')
    but on a grid, so ten thousand leaves are cheap. A leaf owns its pick
    when, at its blade and at the four points `slack` px off it, no other
    leaf is nearer (a tie goes to the nearer in depth). Only leaves within
    2 x slack can steal one, so only those are checked */
export function pickOwners(pts: ScreenLeaf[], reach: number, which: number[] | null = null, slack = 3): boolean[] {
  if (!(reach > 0) || !Number.isFinite(reach)) { throw new Error(`semtree-demo: pickOwners needs a reach > 0 (got ${reach})`); }
  if (!(slack >= 0) || !Number.isFinite(slack)) { throw new Error(`semtree-demo: pickOwners needs a slack >= 0 (got ${slack})`); }
  const live = (p: ScreenLeaf | undefined): boolean => p !== undefined && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z) && p.z <= 1;
  const cell: number = Math.max(1, slack * 2 + 1e-6);
  const grid: Map<number, number[]> = new Map();
  const key = (gx: number, gy: number): number => gx * 1048576 + gy;
  pts.forEach((p: ScreenLeaf, i: number) => {
    if (!live(p)) { return; }
    const k: number = key(Math.floor(p.x / cell), Math.floor(p.y / cell));
    const b: number[] | undefined = grid.get(k);
    if (b === undefined) { grid.set(k, [i]); } else { b.push(i); }
  });
  const out: boolean[] = pts.map((): boolean => false);
  const idx: number[] = which ?? pts.map((_: ScreenLeaf, i: number) => i);
  const offs: Array<[number, number]> = [[0, 0], [slack, 0], [-slack, 0], [0, slack], [0, -slack]];
  for (const i of idx) {
    const p: ScreenLeaf | undefined = pts[i];
    if (!live(p) || p === undefined) { continue; }
    if (slack >= reach) { continue; }
    const gx: number = Math.floor(p.x / cell), gy: number = Math.floor(p.y / cell);
    let ok: boolean = true;
    for (let x = gx - 1; x <= gx + 1 && ok; x++) {
      for (let y = gy - 1; y <= gy + 1 && ok; y++) {
        for (const j of grid.get(key(x, y)) ?? []) {
          if (j === i) { continue; }
          const q: ScreenLeaf = pts[j];
          for (const [dx, dy] of offs) {
            const di: number = Math.hypot(dx, dy), dj: number = Math.hypot(q.x - p.x - dx, q.y - p.y - dy);
            if (dj < di - 1e-9 || (Math.abs(dj - di) <= 1e-9 && (q.z < p.z || (q.z === p.z && j < i)))) { ok = false; break; }
          }
          if (!ok) { break; }
        }
      }
    }
    out[i] = ok;
  }
  return out;
}

/** THE HOME VIEW (round 9): framed from the canonical crown, never from a
    species' own bounds, so flipping species keeps every note under the same
    part of the view. The camera stands at the FRONT (the first category's
    bearing), a little above the crown's middle, the whole tree in frame;
    orbit `k` of 8 turns it k x 45 degrees round the trunk, the odd ones
    from higher up (ORBIT_HIGH), so the crown's top is in some view */
export const HOME_ELEVATION: number = (16 * Math.PI) / 180;
export const ORBIT_HIGH: number = (40 * Math.PI) / 180;
export function demoHomeView(canon: CanonLayout, fovDeg: number, aspect: number, k = 0): { pos: V3; target: V3 } {
  if (!(fovDeg > 0 && fovDeg < 180) || !(aspect > 0) || !Number.isInteger(k)) {
    throw new Error(`semtree-demo: demoHomeView needs a fov in (0, 180), an aspect > 0, and a whole orbit (got ${fovDeg}, ${aspect}, ${k})`);
  }
  const f: CanonLayout['frame'] = canon.frame;
  const top: number = f.cy + f.ry * 1.08;
  const target: V3 = [0, top * 0.5, 0];
  // room for the widest species' crown and its lobes
  const radius: number = Math.max(top * 0.56, f.r * 1.32);
  const half: number = Math.min((fovDeg * Math.PI) / 360, Math.atan(Math.tan((fovDeg * Math.PI) / 360) * aspect));
  const dist: number = radius / Math.sin(half);
  const th: number = FRONT_THETA + (k * Math.PI) / 4;
  const el: number = ((k % 2) + 2) % 2 === 1 ? ORBIT_HIGH : HOME_ELEVATION;
  return {
    pos: [target[0] + Math.cos(th) * Math.cos(el) * dist, target[1] + Math.sin(el) * dist, target[2] + Math.sin(th) * Math.cos(el) * dist],
    target,
  };
}

/** THE MAP of the crown (round 9): every tag's region of the crown chart as
    an annular wedge seen from above, the crown's top at the centre and its
    lower rim at the edge (r0 < r1 in [0, 1]), its bearing the chart's.
    The minimap draws exactly where each region lies on the tree */
export interface CrownWedge extends Wedge { r0: number; r1: number }
export function crownWedges(canon: CanonLayout): CrownWedge[] {
  if (!Array.isArray(canon.chart) || canon.chart.length === 0) { throw new Error('semtree-demo: crownWedges needs a canonical layout with its chart'); }
  const span: number = SHELL.uTop - SHELL.uBot;
  return canon.chart.filter((r: ChartRect) => !r.own && r.depth >= 1).map((r: ChartRect): CrownWedge => ({
    ref: r.ref, depth: r.depth, a0: r.t0, a1: r.t1, r0: (SHELL.uTop - r.u1) / span, r1: (SHELL.uTop - r.u0) / span,
  }));
}

/** the deepest crown wedge holding a bearing and a map radius (0..1), or null */
export function crownWedgeAt(ws: CrownWedge[], theta: number, r: number): string | null {
  if (!Number.isFinite(theta) || !Number.isFinite(r)) { throw new Error(`semtree-demo: crownWedgeAt needs a finite bearing and radius (got ${theta}, ${r})`); }
  let best: CrownWedge | null = null;
  for (const w of ws) {
    if (r < w.r0 || r > w.r1) { continue; }
    const a: number = w.a0 + ((((theta - w.a0) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
    if (a > w.a1) { continue; }
    if (best === null || w.depth > best.depth) { best = w; }
  }
  return best === null ? null : best.ref;
}

/** THE MAP'S LEAVES (map hover): every note a point of the crown map, in
    the wedges' frame (bearing the chart's, r in [0, 1] from the top), so a
    pointer over a leaf can name the note. A chart grown leaf's own (th, u)
    IS its chart address (its block's seat), mapped by the wedges' rule. A
    vigor leaf's (th, u) are not: its bearing is where its wood went and its
    u a height in the measured frame (-1..1), so it would fall outside its
    file's wedge (38 of the medium garden's 2000 inside). There the map lays
    each file's notes in its own block of the chart instead, a grid in list
    order, so the map stays the address the wedges draw: a note's point lies
    inside its file's wedge (the root's own notes in its own block, which no
    wedge covers). `tag` the file carrying it */
export interface CrownLeaf { ref: string; tag: string; th: number; r: number }
export function crownLeaves(canon: CanonLayout): CrownLeaf[] {
  if (!Array.isArray(canon.chart) || canon.chart.length === 0) { throw new Error('semtree-demo: crownLeaves needs a canonical layout with its chart'); }
  if (!Array.isArray(canon.leaves)) { throw new Error('semtree-demo: crownLeaves needs a canonical layout with its leaves'); }
  const span: number = SHELL.uTop - SHELL.uBot;
  const block: Map<string, ChartRect> = new Map();
  for (const r of canon.chart) { if (r.own) { block.set(r.ref, r); } }
  const blockOf = (lf: CanonLeaf): ChartRect => {
    const b: ChartRect | undefined = block.get(lf.tag);
    if (b === undefined) { throw new Error(`semtree-demo: crownLeaves found no chart block for '${lf.tag}' (leaf '${lf.ref}')`); }
    return b;
  };
  if (canon.grow === undefined || canon.grow === 'chart') {
    return canon.leaves.map((lf: CanonLeaf): CrownLeaf => { blockOf(lf); return { ref: lf.ref, tag: lf.tag, th: lf.th, r: (SHELL.uTop - lf.u) / span }; });
  }
  // each file's notes in list order
  const byTag: Map<string, number[]> = new Map();
  canon.leaves.forEach((lf: CanonLeaf, i: number): void => { blockOf(lf); const a: number[] = byTag.get(lf.tag) ?? []; a.push(i); byTag.set(lf.tag, a); });
  const out: CrownLeaf[] = new Array(canon.leaves.length);
  for (const [tag, idx] of byTag) {
    const b: ChartRect = block.get(tag) as ChartRect;
    const r0: number = (SHELL.uTop - b.u1) / span, r1: number = (SHELL.uTop - b.u0) / span;
    // a grid of cells about square on the map: its width there the bearing
    // span at the block's middle radius (never under a tenth: near the top
    // the map's trunk hole holds the wedges open), its depth the radii's
    const n: number = idx.length;
    const w: number = (b.t1 - b.t0) * Math.max(0.1, (r0 + r1) / 2), h: number = r1 - r0;
    const cols: number = Math.min(n, Math.max(1, Math.round(Math.sqrt((n * w) / h))));
    const rows: number = Math.ceil(n / cols);
    idx.forEach((i: number, k: number): void => {
      const row: number = Math.floor(k / cols), col: number = k % cols;
      // (the last row's few notes spread across the block)
      const inRow: number = row === rows - 1 ? n - row * cols : cols;
      out[i] = { ref: canon.leaves[i].ref, tag, th: b.t0 + ((b.t1 - b.t0) * (col + 0.5)) / inRow, r: r0 + (h * (row + 0.5)) / rows };
    });
  }
  return out;
}

/** the map leaf nearest a bearing and map radius (0..1), within `tol`
    (in rim radii), or null. Distance is the map's own, in the plane: the
    map draws radius r at hole + (1 - hole) r of its rim (`hole` the share
    the trunk's disc takes; 0 for none), so the pointer's reach is the same
    everywhere on it */
export function crownLeafAt(ls: CrownLeaf[], theta: number, r: number, tol: number, hole: number = 0): CrownLeaf | null {
  if (!Number.isFinite(theta) || !Number.isFinite(r)) { throw new Error(`semtree-demo: crownLeafAt needs a finite bearing and radius (got ${theta}, ${r})`); }
  if (!(tol >= 0) || !Number.isFinite(tol)) { throw new Error(`semtree-demo: crownLeafAt needs a tolerance >= 0 (got ${tol})`); }
  if (!(hole >= 0 && hole < 1)) { throw new Error(`semtree-demo: crownLeafAt needs a hole in [0, 1) (got ${hole})`); }
  const rho: number = hole + (1 - hole) * r;
  const x: number = rho * Math.cos(theta), y: number = rho * Math.sin(theta);
  let best: CrownLeaf | null = null, bd: number = tol * tol;
  for (const l of ls) {
    const lr: number = hole + (1 - hole) * l.r;
    const d: number = (lr * Math.cos(l.th) - x) ** 2 + (lr * Math.sin(l.th) - y) ** 2;
    if (d <= bd) { best = l; bd = d; }
  }
  return best;
}

/** every file's name in a garden, by its ref: its path's last part (the
    file as it is called on disk), else (a garden grown without files) the
    ref's own markdown file. The map's hover names the file this way */
export function gardenFileNames(tree: GardenNode): Map<string, string> {
  const out: Map<string, string> = new Map();
  const visit = (n: GardenNode): void => {
    if (!Array.isArray(n.children)) { throw new Error(`semtree-demo: gardenFileNames needs children on every node ('${String(n.ref)}' has none)`); }
    if (!out.has(n.ref)) { out.set(n.ref, n.path !== undefined && n.path !== '' ? (n.path.split('/').pop() as string) : `${n.ref}.md`); }
    for (const c of n.children) { visit(c); }
  };
  visit(tree);
  return out;
}

/** a leaf faces a camera: its crown normal turns toward it (a leaf on the
    crown's far side is no pick target from here) */
export function facesCamera(nrm: V3, blade: V3, cam: V3): boolean {
  return nrm[0] * (cam[0] - blade[0]) + nrm[1] * (cam[1] - blade[1]) + nrm[2] * (cam[2] - blade[2]) > 0;
}

/** THE PICK GUARANTEE's view: the page's view port, its pick reach and the
    pointer's slack (px). The guarantee is made for these */
export const PICK_VIEW: { w: number; h: number; fov: number; reach: number; slack: number } = { w: 1160, h: 878, fov: 45, reach: 22, slack: 3 };

/** the screen points of a layout's leaves from one camera, by the page's
    rule: a leaf facing away is no target (NaN). `blades` the blade middles */
export function screenPoints(blades: V3[], nrm: V3[], view: { pos: V3; target: V3 }, vp: { w: number; h: number; fov: number } = PICK_VIEW): ScreenLeaf[] {
  if (blades.length !== nrm.length) { throw new Error(`semtree-demo: screenPoints needs a normal per blade (${blades.length} vs ${nrm.length})`); }
  const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(vp.fov, vp.w / vp.h, 2, 1e6);
  cam.position.set(...view.pos); cam.lookAt(new THREE.Vector3(...view.target)); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const v: THREE.Vector3 = new THREE.Vector3();
  return blades.map((b: V3, i: number): ScreenLeaf => {
    if (!facesCamera(nrm[i], b, view.pos)) { return { x: NaN, y: NaN, z: 2 }; }
    v.set(...b).project(cam);
    return { x: ((v.x + 1) / 2) * vp.w, y: ((1 - v.y) / 2) * vp.h, z: v.z };
  });
}

/** which leaves own their pick from at least one of the 8 home orbits
    (projection only: occlusion is the page's measure) */
export function orbitOwners(canon: CanonLayout, blades: V3[], nrm: V3[], vp: { w: number; h: number; fov: number; reach: number; slack: number } = PICK_VIEW): { any: boolean[]; home: boolean[] } {
  const any: boolean[] = blades.map((): boolean => false);
  let home: boolean[] = any.slice();
  for (let k = 0; k < 8; k++) {
    const own: boolean[] = pickOwners(screenPoints(blades, nrm, demoHomeView(canon, vp.fov, vp.w / vp.h, k), vp), vp.reach, null, vp.slack);
    if (k === 0) { home = own; }
    own.forEach((o: boolean, i: number) => { if (o) { any[i] = true; } });
  }
  return { any, home };
}

/** THE PICK GUARANTEE, made (round 9): a leaf that owns its pick from none
    of the 8 home orbits eases a little across the shell, away from the
    leaf that steals it, in the view that sees it squarest, until it owns
    one (at most PICK_NUDGE leaf cells in all, so its place holds). The
    leaf's pose is kept; it moves as a whole. Deterministic */
export const PICK_NUDGE: number = 1.0;
export function separateForPick(out: DemoLayout, canon: CanonLayout, cell: number, stem: number): void {
  if (!(cell > 0) || !(stem >= 0)) { throw new Error(`semtree-demo: separateForPick needs a cell > 0 and a stem >= 0 (got ${cell}, ${stem})`); }
  // the blade as the page draws it: the card rides out at its stem's end
  const bladeAt = (f: DemoLeafRow): V3 => { const k: number = f.size * (0.55 + stem); return [f.pos[0] + f.fwd[0] * k, f.pos[1] + f.fwd[1] * k, f.pos[2] + f.fwd[2] * k]; };
  const vp: typeof PICK_VIEW = PICK_VIEW;
  const views: Array<{ pos: V3; target: V3 }> = [0, 1, 2, 3, 4, 5, 6, 7].map((k: number) => demoHomeView(canon, vp.fov, vp.w / vp.h, k));
  const moved: number[] = out.leaves.map((): number => 0);
  const cap: number = PICK_NUDGE * cell;
  for (let it = 0; it < 30; it++) {
    const blades: V3[] = out.leaves.map(bladeAt);
    const nrm: V3[] = out.leaves.map((f: DemoLeafRow) => f.nrm);
    const pts: ScreenLeaf[][] = views.map((v: { pos: V3; target: V3 }) => screenPoints(blades, nrm, v, vp));
    const any: boolean[] = blades.map((): boolean => false);
    pts.forEach((p: ScreenLeaf[]) => { pickOwners(p, vp.reach, null, vp.slack).forEach((o: boolean, i: number) => { if (o) { any[i] = true; } }); });
    const lost: number[] = any.map((o: boolean, i: number) => (o ? -1 : i)).filter((i: number) => i >= 0);
    if (lost.length === 0) { return; }
    for (const i of lost) {
      if (moved[i] >= cap - 1e-9) { continue; }
      // the squarest view of this leaf
      let best: number = -1, bd: number = -Infinity;
      views.forEach((v: { pos: V3; target: V3 }, k: number) => {
        const b: V3 = blades[i];
        const t: V3 = [v.pos[0] - b[0], v.pos[1] - b[1], v.pos[2] - b[2]];
        const d: number = (nrm[i][0] * t[0] + nrm[i][1] * t[1] + nrm[i][2] * t[2]) / Math.hypot(...t);
        if (Number.isFinite(pts[k][i].x) && d > bd) { bd = d; best = k; }
      });
      // stuck in its squarest view: every third round try the next squarest
      if (it % 3 === 2) {
        let b2: number = -1, d2: number = -Infinity;
        views.forEach((v: { pos: V3; target: V3 }, k: number) => {
          if (k === best) { return; }
          const b: V3 = blades[i];
          const tt: V3 = [v.pos[0] - b[0], v.pos[1] - b[1], v.pos[2] - b[2]];
          const dd: number = (nrm[i][0] * tt[0] + nrm[i][1] * tt[1] + nrm[i][2] * tt[2]) / Math.hypot(...tt);
          if (Number.isFinite(pts[k][i].x) && dd > d2) { d2 = dd; b2 = k; }
        });
        if (b2 >= 0) { best = b2; }
      }
      if (best < 0) { continue; }
      const P: ScreenLeaf[] = pts[best], p: ScreenLeaf = P[i];
      // its nearest rival there
      let j: number = -1, dj: number = Infinity;
      P.forEach((q: ScreenLeaf, k: number) => { if (k !== i && Number.isFinite(q.x)) { const d: number = Math.hypot(q.x - p.x, q.y - p.y); if (d < dj) { dj = d; j = k; } } });
      if (j < 0) { continue; }
      const need: number = vp.slack * 2 + 1.5 - dj;
      if (need <= 0) { continue; }
      const v: { pos: V3; target: V3 } = views[best];
      const fwd: THREE.Vector3 = vec(v.target).sub(vec(v.pos)).normalize();
      const right: THREE.Vector3 = new THREE.Vector3().crossVectors(fwd, UP).normalize();
      const up: THREE.Vector3 = new THREE.Vector3().crossVectors(right, fwd).normalize();
      let sx: number = p.x - P[j].x, sy: number = p.y - P[j].y;
      const sl: number = Math.hypot(sx, sy);
      if (sl < 1e-9) { const a: number = (i * 2.39996) % (Math.PI * 2); sx = Math.cos(a); sy = Math.sin(a); } else { sx /= sl; sy /= sl; }
      const dist: number = Math.hypot(blades[i][0] - v.pos[0], blades[i][1] - v.pos[1], blades[i][2] - v.pos[2]);
      const perPx: number = (2 * dist * Math.tan((vp.fov * Math.PI) / 360)) / vp.h;
      const d: THREE.Vector3 = right.multiplyScalar(sx).addScaledVector(up, -sy);
      const n: THREE.Vector3 = vec(nrm[i]);
      d.addScaledVector(n, -d.dot(n));
      if (d.lengthSq() < 1e-12) { continue; }
      d.normalize().multiplyScalar(Math.min(cap - moved[i], need * perPx * 1.1));
      const f: DemoLeafRow = out.leaves[i];
      f.pos = [f.pos[0] + d.x, f.pos[1] + d.y, f.pos[2] + d.z];
      moved[i] += d.length();
    }
  }
}
