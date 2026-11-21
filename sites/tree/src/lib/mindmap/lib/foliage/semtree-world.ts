// trimmed copy of memory-den src/den/lib/foliage/semtree-world.ts: a skin's tree theme and its tone
import { themeStyle, DEMO_PALETTES, SKIN_THEME, type DemoTheme, type DemoPalette } from './semtree-demo';

/** a skin's tree theme: its own, else the library's */
export function gardenTheme(skinId: string): DemoTheme {
  return SKIN_THEME[skinId] ?? 'library';
}


/** THE TREE'S TONE in a skin: between its theme palette's young and old
    leaves, the base the tree view's maps wear (the sunburst's wedges, the
    radial map's bands) */
export function gardenTreeTone(skinId: string): number {
  const p: DemoPalette = DEMO_PALETTES[themeStyle(gardenTheme(skinId)).palette];
  const mid = (sh: number): number => ((((p.young >> sh) & 255) + ((p.old >> sh) & 255)) >> 1) << sh;
  return mid(16) | mid(8) | mid(0);
}
