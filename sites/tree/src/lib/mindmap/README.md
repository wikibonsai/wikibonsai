# mindmap

The tree site's two map views, copied from memory-den (`game/memory-den/src/den/`) until they move into a shared package.

- **2D**: memory-den's flat drawing (`semtree-flatmap-draw.ts`, a 2D canvas) mounted by `mount-flat.ts`, in its arch layout: subjects stand upright on an arch round the trunk, the wood thickening toward the root. It opens at memory-den's default folds for the pane's shape, every branch labelled where it fits (`labelMode: 'branches'`), on the paper of the page's theme. Drag pans; the wheel or a pinch zooms at the pointer; a double click frames a leaf's file.
- **3D** (the page opens here, as the landing page's graph does): memory-den's radial mind map (`semtree-mindmap-view.ts`, shape `'radial'`) on a WebGL stage (`mount.ts`), in the 2D map's colours (`flatTheme().colors`). Its labels are painted on a canvas over the WebGL one (`MapLabelOverlay`), always whole and on top. Drag turns it; a double click orbits a leaf.

Both follow memory-den's demo click grammar, without its sidebar:

- A leaf's click picks it where it hangs and opens its concept card. Its file becomes the focus: the path to the root stays lit and labelled, the labels off it fade (`MAP_LABEL_OUT_ALPHA`), and the last eight picks stay touched. The 2D view moves only when the leaf sits at the pane's edge; the 3D camera nudges just enough to keep it in view.
- A branch's click focuses it and opens its concept card, as a leaf's does. A double click folds or unfolds it in place; a hint says so while the pointer is over a branch.
- Labels take no clicks or hovers: the knot or leaf under one answers.
- A click on bare space drops the pick and the focus and closes the card. So do fit, the fold buttons and Esc. Closing the card (its X, Esc, or a click outside it) drops the pick as well.
- The reset button (or `r`) returns the map to how it opened: its default folds, no picks touched, the 3D camera at the front.
- Keys while a map's canvas has focus: `]` expand all, `[` collapse all, `r` reset, `f` fit, Esc clears the pick, closes the card and fits, `=` and `-` zoom.

The 2D map is a 2D canvas, the 3D one a WebGL stage. Both load on the client only (dynamic `import()` from `TreeMindmap.svelte`), so prerender never touches `three` or the DOM. One stage runs at a time; switching frees the other's resources.

## Arrival with `?sprout`

The landing page's root node links here with `?sprout` and dives its camera into the root as the page fades under a bloom (the root's colour, `--graph-root` where the theme sets it, else `--external-link-color`, at the screen's centre on the html ground). This page picks the picture up: an inline script in `app.html` sets `html.sprouting` before the first paint, which shows the same bloom (`.mindmap-bloom` in `TreeMindmap.svelte`) in place of the loader and the face's fade in. `mount.ts` builds the 3D map at its default folds, poses the camera close on the root's knot (`SPROUT`) with the tree ungrown (the view's `grow(0)`), and on the first frame cranes back, down and round to the whole tree on one ease from rest while the tree waterfalls out of the root (each depth grows out of the one above in its own window, the next starting part way through it, down to the leaves); the bloom fades as the pull back begins, the labels fade in over its last part. One layout serves the whole motion, so no frame relays the tree out. Any fold stops the sprout where it is. Under `prefers-reduced-motion` the script sets no class and the map opens whole.

## Layout

The copied files keep memory-den's paths under `src/den/` so their relative imports work unchanged. Each starts with a one line comment naming its origin.

| here | memory-den |
| --- | --- |
| `lib/foliage/semtree-mindmap*.ts`, `semtree-demo.ts` | `src/den/lib/foliage/` (whole files) |
| `lib/room/tree-view.ts`, `lib/scene/dispose.ts`, `lib/util/rng.ts` | same paths (whole files) |
| `adapter.ts` | `src/den/adapter.ts`, trimmed to `GardenNode` |
| `lib/foliage/semtree.ts` | trimmed to `semtreeAge` (the garden's validation) and `FOLIAGE_TIER_D` |
| `lib/foliage/semtree-world.ts` | trimmed to `gardenTheme` and `gardenTreeTone` |
| `lib/skins/textures.ts` | trimmed to `blockFace` and the helpers it paints with |

Seven edits are the site's own, marked `(tree site only)`; carry them over on a re-copy:

- A label off the focus fades whole (`MAP_LABEL_OUT_ALPHA` in `semtree-mindmap-labels.ts`, applied in `semtree-flatmap-draw.ts` and `semtree-mindmap-view.ts`).
- A label carries its concept's coverage dots in a row under its chip (`setMapLabelDots` in `semtree-mindmap-labels-draw.ts`; the mounts pass the colours, from `$lib/util/encyclopedia.ts`).
- The 3D tree's labels sit in layers (`MAP_LABEL_LAYER` in `semtree-mindmap-labels.ts`, applied in `semtree-mindmap-view.ts`). At rest a label's strength follows its depth along the camera's look: the nearest show whole, the middle at mid strength, the farthest almost gone, so turning the tree changes which read. Hovered or focused, only the hovered and focused paths and the focus's children show. The nearer labels place first.
- Labels take no pointer (`flatPickAt` in `semtree-flatmap.ts`; `mount.ts` passes `labels: false` to `mapPointerPick`).
- A label's text is measured at the size it is painted (`labelTextWidth` in `semtree-mindmap-labels-draw.ts`), since the system sans changes its spacing with its size.
- The light paper's chip is the paper's own colour, see through, with dark ink (`FLAT_PAPER.light.chip` in `semtree-flatmap-look.ts`).
- Both papers take the site's own background colours (`FLAT_PAPER` in `semtree-flatmap-look.ts`), and the 2D map clears its canvas instead of painting the paper (`semtree-flatmap-draw.ts`), so the page's background shows through both maps.

Site code: `garden.ts` (a tree file's nested list as a `GardenNode`), `mount-flat.ts` (the 2D stage), `mount.ts` (the 3D stage). The index tree arrives with every tree it links to grafted in (`$lib/data/trees.ts`).

## Constraints

- A concept cited twice in one tree keeps its name; `garden.ts` appends zero width spaces to its ref after the first citation, since both maps key and label by ref.
- The tree page never scrolls (the map fills the window), so wheel and pinch zoom are always on.
- Under `prefers-reduced-motion` folds and camera moves land at once, the fade in is skipped and `?sprout` opens the map whole.
