# WikiBonsai graph

The ambient 3D graph for the wikibonsai.io landing page: a hierarchical cone (the tree)
that melts into a network (the web), frays into loose threads, and dissolves into a star
field. Twinkles, orbits slowly, and can be grabbed and turned.

```
wikibonsai-graph.json     frozen layout — every coordinate, link and dot count (60 KB)
wikibonsai-graph.js       runtime — createWikiBonsaiGraph(el, layout, options)
WikiBonsaiGraph.svelte    SvelteKit component wrapping the runtime
generate-layout.mjs       regenerates the JSON (deterministic; only run to change the shape)
build-demo.mjs            assembles the standalone demo page from the runtime + JSON
wikibonsai-graph-bg.html  the standalone demo (open in any browser)
```

## Using it in the SvelteKit site

```
npm i 3d-force-graph three
```

Copy `wikibonsai-graph.json`, `wikibonsai-graph.js` and `WikiBonsaiGraph.svelte` into
`src/lib/components/section/` (next to `BonsaiJungleGymSVG.svelte`), then in `+page.svelte`
swap the SVG for the graph:

```svelte
<script lang="ts">
  import WikiBonsaiGraph from '$lib/components/section/WikiBonsaiGraph.svelte';
</script>

<section class="intro hero"> … </section>
<WikiBonsaiGraph />
<DescriptionSection title={'✨ Guiding Lights'} … />
```

The component is self-contained — this file plus `wikibonsai-graph.js` and
`wikibonsai-graph.json`, and the two npm packages. It renders in two parts:

- **An in-flow slot** where the SVG was, `height` tall (default `120vh`). The connected
  graph (tree → web → threads) is fitted into that box: root at its top, just under the hero
  buttons; base of the network at its bottom. This is also the only area that catches the
  pointer, for grab-to-orbit.
- **A fixed, viewport-sized canvas** behind the whole page (`z-index: -1`). Its camera
  scrolls with the document, so the graph stays pinned to the slot, and the star field is
  tiled downward at constant density until it reaches the bottom of the page — every section
  sits on the same starry backdrop, and the hero gets a few stars too. Being viewport-sized,
  it costs the same to render on a ten-screen page as on a one-screen page.

Props: `height` (the slot), `options` (runtime options — see `DEFAULTS` in
`wikibonsai-graph.js`: `orbitSpeed`, `dragSens`, `tiltMax`, `inertia`, `bobAmp`,
`swayAmp`, `parallax`, `twinkle`, `sparklesPerSec`, `starSparklesPerSec`, `ambient`,
`starScale`, `coverPage` — set `false` to stop the stars one field-depth below the slot
instead of covering the page).

Two things the page needs:

- `<main class="main-content">` keeps `background: transparent` (it already does) and no
  ancestor between `<html>` and the component paints an opaque background, or the
  `z-index: -1` layer would disappear behind it.
- Colours are read from CSS custom properties on `<html>` — the site's own tokens
  (`--bg-deep`, `--link-color`, `--external-link-color`, `--leaf`, `--accent-text-color`,
  `--branch-light`) — and re-read whenever `data-theme` changes. Add these to the light
  theme's variables for the yellow → green → blue palette (without them light mode falls
  back to the site tokens, like dark mode does):

  ```css
  --graph-root: #d9a606;        /* yellow — the root only */
  --graph-mid: #4fb244;         /* green — the body of the tree */
  --graph-deep: #159a8e;        /* green-teal — the web */
  --graph-star: #5cc4f5;        /* sky-blue isolates */
  --graph-loose: #3fb0e6;       /* loose threads + chained nodes under the web */
  --graph-root-falloff: 0.3;    /* <1 = the root colour gives way within the first level */
  ```

## What the optimisations changed

- **Frozen layout.** The generator no longer ships to the client; the JSON is the shape.
  Same bytes every load, on every browser, and a natural place to swap in real vault data
  later (same node/link fields).
- **Stars are one draw call.** The isolates were a mesh + a halo sprite each; 900 of them are now
  a single `Points` cloud with twinkle and sparkles computed in the vertex shader.
- **Link dots are one draw call.** The ~3,600 dots on the dotted (web/spur) links were each
  a mesh from the particle system; they're now a second static point cloud sampled along
  each link's curve once.
- **Sparkle halos are pooled.** Six shared sprites instead of one per node.
- **Shared sphere geometry** per (quantised) radius instead of one geometry per node.
- **Viewport-sized canvas.** The drawing layer is fixed to the viewport and the camera
  follows the scroll, so a page-long backdrop never needs a page-sized framebuffer.
- **Rendering pauses** while the tab is hidden, and `destroy()` tears everything down for
  client-side navigation.

Net: ~4,400 draw calls → ~690 per frame, ~900 objects → ~460, and no per-frame work for
the stars.

## Regenerating the layout

Edit `SEED` or `LAYOUT` in `generate-layout.mjs`, then:

```
node generate-layout.mjs > wikibonsai-graph.json
node build-demo.mjs > wikibonsai-graph-bg.html     # refresh the demo too
```
