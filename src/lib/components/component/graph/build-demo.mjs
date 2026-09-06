#!/usr/bin/env node
// build-demo.mjs — assembles the standalone demo page from the runtime module + frozen
// layout, so the demo is always the same code the Svelte component runs.
//   node build-demo.mjs > wikibonsai-graph-bg.html
import { readFileSync } from 'node:fs';

const runtime = readFileSync(new URL('./wikibonsai-graph.js', import.meta.url), 'utf8');
const layout = readFileSync(new URL('./wikibonsai-graph.json', import.meta.url), 'utf8');

// the module imports npm packages; the standalone page loads them from jsdelivr instead,
// resolving THREE from the exact module URL 3d-force-graph's build imports so both share
// one instance (a second instance can leave custom materials silently unrendered)
const LOADER = `
const FG_URL = 'https://cdn.jsdelivr.net/npm/3d-force-graph/+esm';
async function loadDeps() {
  let threeUrl = 'https://cdn.jsdelivr.net/npm/three/+esm';
  try {
    const src = await (await fetch(FG_URL)).text();
    const m = src.match(/["']([^"']*\\/npm\\/three@[^"'/]+\\/\\+esm)["']/);
    if (m) threeUrl = new URL(m[1], FG_URL).href;
  } catch (e) { /* fall back to the unpinned URL */ }
  const [fg, three] = await Promise.all([import(FG_URL), import(threeUrl)]);
  return { ForceGraph3D: fg.default, THREE: three };
}
const { ForceGraph3D, THREE } = await loadDeps();`;

const body = runtime
  .replace("import ForceGraph3D from '3d-force-graph';\nimport * as THREE from 'three';", LOADER)
  .replace(/^export /gm, '');

const html = `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>WikiBonsai</title>
<style>
  /* ------------------------------------------------------------------
     THEME — wikibonsai.io's own custom properties (dark + light), copied so
     the standalone demo matches. On the real site delete this block: the
     graph resolves every colour from getComputedStyle(document.documentElement)
     and follows <html data-theme="dark|light"> live. Keep the --graph-* lines
     in the site's light theme — they give it the yellow → green → blue palette.
     ------------------------------------------------------------------ */
  :root, :root[data-theme="dark"] {
    --bg-deep: #050b0d;
    --text-color: #e4f4ef;
    --accent-text-color: #8aa99e;
    --link-color: #5eead4;
    --external-link-color: #7dd3fc;
    --leaf: #48a882;
    --branch-light: #454038;
    --page-gradient:
      radial-gradient(120% 80% at 12% 8%, rgba(61,189,61,.09), transparent 52%),
      radial-gradient(90% 70% at 88% 18%, rgba(45,86,94,.11), transparent 48%),
      radial-gradient(100% 85% at 48% 100%, rgba(21,101,52,.08), transparent 55%),
      linear-gradient(#050b0d, #071a18 45%, #050b0d);
  }
  :root[data-theme="light"] {
    --bg-deep: #f6fffc;
    --text-color: #1a2e2a;
    --accent-text-color: #4a6670;
    --link-color: #0f766e;
    --external-link-color: #2563eb;
    --leaf: #3dbd3d;
    --branch-light: #8c6239;
    /* graph-only palette for the light theme */
    --graph-root: #d9a606;        /* yellow — the root only */
    --graph-mid: #4fb244;         /* green — the body of the tree */
    --graph-deep: #159a8e;        /* green-teal — the web */
    --graph-star: #5cc4f5;        /* sky-blue isolates */
    --graph-loose: #3fb0e6;       /* loose threads + chained nodes under the web */
    --graph-root-falloff: 0.3;    /* <1 = the root colour gives way within the first level */
    --page-gradient:
      radial-gradient(120% 80% at 12% 8%, rgba(61,189,61,.10), transparent 52%),
      radial-gradient(90% 70% at 88% 18%, rgba(45,212,191,.12), transparent 48%),
      linear-gradient(#f6fffc, #edfaf5 45%, #f6fffc);
  }

  * { box-sizing: border-box; }
  html { background: var(--bg-deep); background-image: var(--page-gradient); min-height: 100%; }
  body { margin: 0; color: var(--text-color); font-family: -apple-system, system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }

  /* THE GRAPH — mirrors WikiBonsaiGraph.svelte: a fixed drawing layer behind the whole page,
     an in-flow slot (where the SVG was) the connected graph is fitted into, a grab pad */
  .wbg-canvas { position: fixed; inset: 0; z-index: -1; pointer-events: none; }
  .wbg-canvas canvas { display: block; }
  .wbg-slot { position: relative; width: 100%; }
  .wbg-grab { position: absolute; inset: 0; cursor: grab; touch-action: pan-y; user-select: none; }
  .wbg-grab.grabbing { cursor: grabbing; }

  /* demo scaffolding standing in for the landing page */
  .main-content { padding: 1rem; margin: auto; max-width: 1200px; }
  .hero { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 6rem 1rem 1rem; }
  .hero h1 { font-size: clamp(2.75rem, 10vw, 4.5rem); margin: 0 0 .75rem; letter-spacing: -.03em; line-height: 1.05; }
  .tagline { margin: 0 0 1rem; font-size: .95rem; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; }
  .tagline a { color: var(--link-color); text-decoration: none; }
  .hero-description { margin: 0; max-width: 32rem; font-size: 1.125rem; line-height: 1.55; color: var(--accent-text-color); }
  .btn-container { display: flex; flex-direction: column; align-items: center; gap: .75rem; padding-top: 4rem; }
  .btn { padding: 10px 20px; border-radius: 8px; border: 1px solid var(--link-color); background: transparent; color: var(--link-color); font: inherit; font-weight: 600; cursor: pointer; }
  .section { max-width: 52rem; margin: 0 auto; padding: 4rem 1rem; }
  .section h2 { font-size: 1.6rem; margin: 0 0 1rem; }
  .section p { line-height: 1.6; color: var(--accent-text-color); }
  .section a { color: var(--link-color); }
  .demo-toolbar { position: fixed; top: 12px; right: 12px; z-index: 2; }
  .demo-toolbar button { background: transparent; color: var(--accent-text-color); border: 1px solid var(--accent-text-color); border-radius: 999px; padding: 6px 12px; font: inherit; font-size: 12px; cursor: pointer; opacity: .7; }
</style>
</head>
<body>

<div class="demo-toolbar"><button id="demoTheme">☾ / ☀ theme</button></div>

<main class="main-content">
  <section class="hero">
    <h1>WikiBonsai</h1>
    <p class="tagline"><a href="#">A structured knowledge layer in plain text</a></p>
    <p class="hero-description">Organize what you know in a format that's legible, editable, and truly yours.<br>Tend it yourself or let it be your AI agent's memory.</p>
    <div class="btn-container">
      <button class="btn">Get Started</button>
      <button class="btn">View Wikipedia's Missing Feature</button>
    </div>
  </section>

  <!-- ===== <WikiBonsaiGraph /> — replaces <BonsaiJungleGymSVG /> ===== -->
  <div class="wbg-canvas" id="wbg-canvas" aria-hidden="true"></div>
  <div class="wbg-slot" id="wbg-slot" style="height: 120vh">
    <div class="wbg-grab" id="wbg-grab" aria-hidden="true"></div>
  </div>

  <section class="section" id="guiding-lights">
    <h2>✨ Guiding Lights</h2>
    <p>WikiBonsai extends markdown with conventions drawn from personal knowledge management (PKM). These conventions turn a collection of plain text files into a jungle gym for thought. <a href="#">Philosophy</a></p>
  </section>
  <section class="section">
    <h2>🪨 Bedrock Workflow</h2>
    <p>The bedrock of the WikiBonsai project relies on four workflow components — all in plain text, readable by people, AI agents, and any tool. <a href="#">Standardization</a></p>
  </section>
  <section class="section">
    <h2>✂️ Tools for Tending</h2>
    <p>Tend your markdown notes with WikiBonsai workflows from your editor of choice. <a href="#">Usage</a></p>
  </section>
  <section class="section">
    <h2>💐 Tools for Showcasing</h2>
    <p>Publish your notes as a blog or wiki with your favorite static site generator. <a href="#">Preserving Relational Integrity</a></p>
  </section>
  <section class="section">
    <h2>🌱 Tools for Growing</h2>
    <p>Grow and train your knowledge with the help of AI generation. <a href="#">Learning Loops</a></p>
  </section>
</main>

<script type="application/json" id="wikibonsai-layout">${layout}</script>
<script type="module">
${body}

const layout = JSON.parse(document.getElementById('wikibonsai-layout').textContent);
const instance = createWikiBonsaiGraph(document.getElementById('wbg-canvas'), layout, {
  fitEl: document.getElementById('wbg-slot'), grabEl: document.getElementById('wbg-grab'),
});
window.wikibonsaiGraph = instance;

// demo-only theme toggle (the real site has its own)
document.getElementById('demoTheme').addEventListener('click', () => {
  const h = document.documentElement; h.setAttribute('data-theme', h.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
});
</script>
</body>
</html>
`;
process.stdout.write(html);
