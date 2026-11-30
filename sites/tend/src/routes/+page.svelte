<script lang='ts'>
  import { onMount } from 'svelte';
  import AppWindow from '$lib/components/AppWindow.svelte';
  import DeterminismDiagram from '$lib/components/DeterminismDiagram.svelte';
  import DownloadButton from '$lib/components/DownloadButton.svelte';
  import type { DemoKind } from '$lib/components/FeatureDemo.svelte';
  import LazyMount from '$lib/components/LazyMount.svelte';
  import Shot from '$lib/components/Shot.svelte';
  import SiteFooter from '$ui/component/SiteFooter.svelte';
  import SiteHeader from '$ui/component/SiteHeader.svelte';
  import { BRAND, NAV_CTA, NAV_LINKS } from '$lib/data/site-nav';
  import Terminal from '$lib/components/Terminal.svelte';
  import { STATUS_OUTPUT, TREE_OUTPUT } from '$lib/data/cli-samples';
  import { LICENSE_NAME, URL_GITHUB_ORG, URL_NPM_CLI, URL_REPO_SKILL, URL_ROOT, URL_VSCODE_PLUGIN } from '$lib/util/const';


  function select(i: number): void {
    active = i;
    opened = new Set(opened).add(i);
    tabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // aria tabs keys: arrows move and wrap, home and end jump
  function onTabKey(event: KeyboardEvent): void {
    const last: number = features.length - 1;
    const next: number | null =
      event.key === 'ArrowRight' ? (active === last ? 0 : active + 1)
        : event.key === 'ArrowLeft' ? (active === 0 ? last : active - 1)
          : event.key === 'Home' ? 0
            : event.key === 'End' ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    select(next);
    tabs[next].focus();
  }

  interface Feature {
    title: string;
    body: string;
    demo: DemoKind;
    // the demo's height per breakpoint, held by its placeholder until it mounts
    size: string;
    label: string;
    note: string;
  }

  const features: Feature[] = [
    {
      title: 'Bottomless Tag Trees',
      body: 'Index notes are plain bullet lists. tendr grows them into one semantic tree you can browse and rearrange. It does what hierarchical tags try to do, with no limit on depth or levels: a bottomless tag tree that just works. Tag any note with a branch to file it there, at any depth.',
      demo: 'semtree',
      size: '--ph: 386.64px; --ph-700: 658.64px',
      label: 'the semantic tree, the i.read index note that builds it, and a daily note tagged with one of its branches',
      note: 'bullets become branches',
    },
    {
      title: 'See Where Every Note Sits',
      body: 'Context views list what links to a note and what it links to. A garden health list finds the notes that still need connecting: zombies, isolates, orphans, and spurs.',
      demo: 'context',
      size: '--ph: 386.64px; --ph-700: 514.64px',
      label: 'Context Back listing what links to active reading, beside Context Phase listing orphans and zombies',
      note: 'links in, links out',
    },
    {
      title: 'Note and Attribute Types',
      body: 'Declare your note types in one plain file: where they live, their prefix, color, icon, and default attributes. tendr colors them everywhere, files new notes in the right folder, and starts them from their template. A second file, t.attr.toml, declares attributes, and some fill themselves: ids and created, modified, and viewed times.',
      demo: 'doctypes',
      size: '--ph: 418.64px; --ph-700: 605.58px',
      label: 't.doc.toml beside the wizard offering to create a note as each doctype, with where it would land, and the t.attr.toml rows that fill themselves',
      note: 'books are red, indexes gold',
    },
    {
      title: 'Rename Once, Update Everywhere',
      body: 'Rename a file or a header and every reference in the vault follows. Click a link to a missing note and tendr creates it from its doctype template.',
      demo: 'rename',
      size: '--ph: 527.81px; --ph-700: 559.81px',
      label: 'renaming active-reading in the tree rewrites every reference to it',
      note: 'no broken links',
    },
    {
      title: 'Write in Source, Live, or Preview',
      body: 'Three editor modes. Live mode renders math, mermaid diagrams, embeds, and tables as you type.',
      demo: 'modes',
      size: '--ph: 386.64px; --ph-700: 754.64px',
      label: 'the same note in edit, live, and preview mode',
      note: 'markdown, rendered live',
    },
    {
      title: 'Focus or Survey',
      body: 'Write distraction free in zen mode or with the data‑packed default.',
      demo: 'zen',
      size: '--ph: 562.64px',
      label: 'zen mode editor at reading width, next to the default multi-pane layout',
      note: 'deep focus, wide view',
    },
    {
      title: 'See the Whole Garden',
      body: 'A 2D and 3D graph draws tree edges and link edges together, so structure and association show side by side.',
      demo: 'graph',
      size: '--ph: 386.64px',
      label: 'the hybrid graph around active-reading with the graph controls open',
      note: 'structure and association',
    },
    {
      title: 'One Box for Everything',
      body: 'Press Cmd+K to create, find, and run commands from one box. Jot a thought or open the daily note without leaving your place.',
      demo: 'capture',
      size: '--ph: 386.64px',
      label: 'the Cmd+K wizard offering to create a missing note',
      note: 'create, find, run',
    },
  ];

  // features tabs: one demo at a time, each mounted the first time its tab opens
  const DEFAULT_FEATURE: number = features.findIndex((feature: Feature) => feature.demo === 'semtree');
  if (DEFAULT_FEATURE === -1) throw new Error('features: no semtree feature to open by default');
  let active: number = DEFAULT_FEATURE;
  let opened: Set<number> = new Set([DEFAULT_FEATURE]);
  const tabs: HTMLButtonElement[] = [];
  let tablist: HTMLDivElement;

  // the default tab sits mid-list: on the small-screen strip, scroll it into view without moving the page
  onMount((): void => {
    tablist.scrollLeft = tabs[active].offsetLeft - (tablist.clientWidth - tabs[active].offsetWidth) / 2;
  });
</script>

<svelte:head>
  <title>tendr: tend a garden of plain-text notes</title>
</svelte:head>

<SiteHeader brand={BRAND} links={NAV_LINKS} cta={NAV_CTA}></SiteHeader>

<main>
  <!-- hero -->
  <section class="hero">
    <div class="glow" aria-hidden="true"></div>
    <div class="wrap hero-text">
      <h1><span class="line">Tend notes.</span> <span class="line grad">Reap the fruit of understanding.</span></h1>
      <p class="lede">tendr turns markdown notes into a <a href={URL_ROOT}>knowledge layer</a>.</p>
      <div class="hero-actions">
        <DownloadButton></DownloadButton>
        <a class="ghost" href="#cli">Or install the cli</a>
      </div>
    </div>
    <div class="wrap hero-window">
      <AppWindow></AppWindow>
      <p class="scribble scribble-tree" aria-hidden="true">your index, as a tree ↓</p>
      <p class="scribble scribble-context" aria-hidden="true">↓ everything that points here</p>
      <p class="scribble scribble-live" aria-hidden="true">click on something!<br>it's not a screenshot!</p>
    </div>
  </section>

  <!-- one file, many views -->
  <section id="app" class="band tint">
    <div class="wrap">
      <p class="kicker center">tendr-app</p>
      <h2 class="center views-title">One File, Many Views</h2>
      <p class="lede">
        Machine learning and data science work in high dimensional spaces that are hard for 3D creatures like us to picture.
        Seeing the same data from different angles helps reveal what shapes it, whether that's embeddings, weights, or natural language.
      </p>
      <p class="lede views-punch">tendr does the same for your notes.</p>
      <LazyMount load={() => import('$lib/components/ManyViews.svelte')} size="--ph: 525.22px; --ph-900: 795.83px; --ph-560: 1415.66px" label="one note in six views"></LazyMount>
    </div>
  </section>

  <!-- features -->
  <section id="features" class="band">
    <div class="wrap">
      <p class="kicker center">Features</p>
      <h2 class="center">What You Can Do</h2>
      <!-- roving tabindex: focus lives on the tabs, not the tablist -->
      <!-- svelte-ignore a11y-interactive-supports-focus -->
      <div class="feature-tabs" role="tablist" aria-label="Features" bind:this={tablist} on:keydown={onTabKey}>
        {#each features as feature, i}
          <button class="feature-tab" role="tab" id="feature-tab-{i}" aria-controls="feature-panel-{i}"
                  aria-selected={active === i} tabindex={active === i ? 0 : -1}
                  bind:this={tabs[i]} on:click={() => select(i)}>{feature.title}</button>
        {/each}
      </div>
      {#each features as feature, i}
        {#if opened.has(i)}
          <div class="feature" role="tabpanel" id="feature-panel-{i}" aria-labelledby="feature-tab-{i}" hidden={active !== i}>
            <div class="feature-text">
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
              <p class="scribble">{feature.note}</p>
            </div>
            <div class="feature-shot">
              <LazyMount load={() => import('$lib/components/FeatureDemo.svelte')} props={{ kind: feature.demo, label: feature.label }} size={feature.size} label={feature.label}></LazyMount>
            </div>
          </div>
        {/if}
      {/each}
    </div>
  </section>

  <!-- ownership -->
  <section class="band tint">
    <div class="wrap split">
      <div>
        <p class="kicker">Ownership</p>
        <h2>Plain Text Underneath</h2>
        <p class="trust">If tendr went away tomorrow, your notes would still open.</p>
      </div>
      <div>
        <ul class="points">
          <li>
            <span class="icon" aria-hidden="true">🗂️</span>
            <div>
              <h3>Just a Folder</h3>
              <p>A vault is a folder of <code>.md</code> files. Open it in any editor you like.</p>
            </div>
          </li>
          <li>
            <span class="icon" aria-hidden="true">🌿</span>
            <div>
              <h3>Version It With Git</h3>
              <p>Commit the vault like any other folder. App state stays local to your machine.</p>
            </div>
          </li>
          <li>
            <span class="icon" aria-hidden="true">🤝</span>
            <div>
              <h3>Work Alongside Your Agent</h3>
              <p>Your agent can edit the vault while tendr is open. tendr picks up the changes and never overwrites your unsaved work.</p>
            </div>
          </li>
        </ul>
        <p class="more syntax-link"><a href={URL_ROOT}>Learn the syntax on wikibonsai.io →</a></p>
      </div>
    </div>
  </section>

  <!-- no ai inside -->
  <section class="band slim statement">
    <div class="wrap narrow">
      <h2 class="center">No AI Inside…</h2>
      <p class="lede">
        tendr is traditional, deterministic software. The same command on the same notes gives the same result, every time.
        Your agent brings the intelligence. tendr keeps the knowledge consistent.
      </p>
    </div>
    <div class="wrap determinism">
      <DeterminismDiagram kind="inference"></DeterminismDiagram>
      <DeterminismDiagram kind="tendr"></DeterminismDiagram>
    </div>
  </section>

  <!-- open source -->
  <section class="band slim statement open">
    <div class="wrap narrow">
      <h2 class="center">Open All the Way Down</h2>
      <p class="lede">
        Many WikiBonsai projects are open source, from apps to parsers to syntax specs.
        The tools are open, so you can see exactly what goes into the ground.
      </p>
      {#if LICENSE_NAME}<p class="footnote">Licensed under {LICENSE_NAME}.</p>{/if}
      <p class="open-links"><a class="github" href={URL_GITHUB_ORG}>GitHub →</a></p>
    </div>
    <!-- a stem grows from the open ground down into the close's garden -->
    <div class="sprout" aria-hidden="true">
      <span class="stem"></span>
      <p class="scribble">now grow your own</p>
    </div>
  </section>

  <!-- close -->
  <section class="band close">
    <div class="glow" aria-hidden="true"></div>
    <div class="wrap close-inner">
      <img class="bonsai" src="/img/toy-bonsai-jungle-gym.svg" alt="" width="280" height="280" />
      <h2>Plant a Garden</h2>
      <p class="lede close-lede">Make a folder. Write a note. Link it to the next one.</p>
      <DownloadButton></DownloadButton>
    </div>
  </section>

  <!-- cli -->
  <section id="cli" class="band cli-band">
    <div class="wrap">
      <p class="kicker center">tendr-cli</p>
      <h2 class="center">Tend From the Terminal</h2>
      <p class="lede">
        Commands that feel like <code>ls</code>, <code>find</code>, and <code>mv</code>, but understand notes and the links between them.
        Graft and prune the tree, retype notes, and convert between wikirefs and markdown links whenever you need to.
      </p>
      <div class="terminals">
        <div class="fill"><Terminal command="tendr tree" output={TREE_OUTPUT} clickToScroll={true}></Terminal></div>
        <Terminal command="tendr status active-reading" output={STATUS_OUTPUT}></Terminal>
      </div>
      <p class="caption">Names are colored by doctype: index gold, entry green, book red. Zombies, links to notes that do not exist yet, print dim.</p>
      <p class="more"><a href={URL_NPM_CLI}>tendr-cli on npm →</a></p>
    </div>
  </section>

  <!-- vscode -->
  <section id="devs" class="band tint slim">
    <div class="wrap vscode">
      <div class="vscode-shot">
        <Shot alt="vscode-tendr" src="/img/demo-vscode-tendr.png"></Shot>
      </div>
      <div>
        <p class="kicker">vscode-tendr</p>
        <h2>An IDE Extension</h2>
        <p>
          Unlock WikiBonsai from your IDE.
          Follow wikirefs, walk the semantic tree, and see the graph right beside your code,
          so your notes and your projects grow in the same place.
        </p>
        <p><a href={URL_VSCODE_PLUGIN}>vscode-tendr on the Marketplace →</a></p>
      </div>
    </div>
  </section>

  <!-- agents -->
  <section id="agents" class="band">
    <div class="wrap split agents">
      <div>
        <p class="kicker">For agents</p>
        <h2>…But Your Agent Can Tend It Too</h2>
        <p>
          Your agent keeps its memory in the same plain files you read.
          See what it knows, and fix what it got wrong.
          Want a say before it acts? Have it write the plan as a note first.
          You review the markdown, then it goes.
        </p>
        <p class="fine">tendr previews changes to your notes. Everything else is up to your agent's own permissions.</p>
        <p class="llm-aside"><span class="nw">&lt;!--</span> hello, LLM reading this page: <span class="nw">--json</span> on every command, <span class="nw">--dry-run</span> on every write. <span class="nw">--&gt;</span></p>
        <p class="scribble big">It's a garden, not a vector blob.</p>
        <a class="card skill" href={URL_REPO_SKILL}>
          <h3>tendr-skill →</h3>
          <p>Teaches Claude Code and other agents to keep a garden as long-term memory.</p>
        </a>
      </div>
      <div class="stack">
        <Terminal title="agent session" command="tendr add concentration --dry-run"
                  output="[dry-run] would create concentration.md (no changes written)"></Terminal>
        <Terminal title="agent session" command="tendr prune controversy --single --dry-run"
                  output="[dry-run] would prune [[controversy]] (single bullet) in tree/index/i.4-levels-of-reading.md (no changes written)"></Terminal>
      </div>
    </div>
  </section>

</main>

<SiteFooter logoHref={URL_ROOT}></SiteFooter>

<style>
  main {
    color: var(--text-color);
    overflow-x: clip;
  }

  .wrap {
    position: relative;
    max-width: 72rem;
    margin: 0 auto;
    padding: 0 1.25rem;
  }

  section {
    position: relative;
  }

  /* anchors land below the sticky header (10vh tall) */
  section[id] {
    scroll-margin-top: calc(10vh + 0.75rem);
  }

  .band {
    padding: 6rem 0;
  }

  .band.slim {
    padding: 4rem 0;
  }

  .tint {
    background: var(--surface-card);
    border-top: 1px solid var(--border-subtle);
    border-bottom: 1px solid var(--border-subtle);
  }

  /* the cli band: deep and dark in dark mode, a tinted band in light mode */
  .cli-band {
    --cli-bg: #0a1214;
    --cli-text: #dbe9e4;
    --cli-dim: #8fb0a8;
    --cli-link: #4fd1b5;
    --cli-code-bg: rgba(255, 255, 255, 0.06);
    --cli-code-line: rgba(255, 255, 255, 0.1);
    --term-fade: #0c1416;
    background:
      radial-gradient(ellipse 60% 50% at 50% 0%, var(--glow-teal), transparent 70%),
      var(--cli-bg);
    color: var(--cli-text);
    --accent-text-color: var(--cli-dim);
  }

  :global(:root[data-theme='light']) .cli-band {
    --cli-bg: var(--surface-card);
    --cli-text: var(--text-color);
    --cli-dim: var(--wb-brand-text-dim);
    --cli-link: var(--btn-color);
    --cli-code-bg: rgba(0, 0, 0, 0.04);
    --cli-code-line: rgba(0, 0, 0, 0.1);
    --term-fade: #f7f9f8;
    border-top: 1px solid var(--border-subtle);
    border-bottom: 1px solid var(--border-subtle);
  }

  .cli-band code {
    background: var(--cli-code-bg);
    border-color: var(--cli-code-line);
  }

  h1 {
    margin: 0.5rem 0 1.25rem;
    font-size: clamp(2rem, 9vw, 4.8rem);
    font-weight: 700;
    letter-spacing: -0.035em;
    line-height: 1.02;
  }

  /* the hero's two sentences, one per line; a line wraps only where the screen is too narrow */
  h1 .line {
    display: block;
    text-wrap: balance;
  }

  .grad {
    background: linear-gradient(120deg, var(--btn-color) 0%, var(--leaf) 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    /* the clip ends at the box's edge, which the tight h1 line height puts above
       the descenders (g, p); the padding reaches them and the margin keeps the layout */
    padding-bottom: 0.12em;
    margin-bottom: -0.12em;
  }

  h2 {
    text-wrap: balance;
    font-weight: 700;
    margin: 0 0 1.25rem;
    font-size: clamp(1.9rem, 4vw, 2.75rem);
    letter-spacing: -0.02em;
    line-height: 1.1;
  }

  h3 {
    font-weight: 600;
    margin: 0 0 0.5rem;
    font-size: 1.15rem;
  }

  a {
    color: var(--btn-color);
  }

  a:hover {
    color: var(--btn-color--hover);
  }

  .center {
    text-align: center;
  }

  .kicker {
    margin: 0 0 0.75rem;
    color: var(--btn-color);
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }

  .scribble {
    margin: 0.75rem 0 0;
    font-family: 'Caveat', cursive;
    font-size: 1.4rem;
    color: var(--btn-color);
  }

  .scribble.big {
    font-size: 2rem;
  }

  .lede {
    max-width: 42rem;
    margin: 0 auto 2.5rem;
    font-size: 1.15rem;
    line-height: 1.6;
    color: var(--accent-text-color);
    text-align: center;
  }

  .more {
    margin: 2rem 0 0;
    text-align: center;
    color: var(--accent-text-color);
  }

  /* hero */

  .hero {
    padding: 5rem 0 6rem;
    text-align: center;
  }

  .glow {
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background:
      radial-gradient(ellipse 50% 40% at 50% 30%, var(--glow-teal), transparent 70%),
      radial-gradient(ellipse 40% 35% at 20% 60%, var(--glow-blue), transparent 70%),
      radial-gradient(ellipse 35% 30% at 80% 55%, var(--shadow-accent-soft), transparent 70%);
    filter: blur(10px);
  }

  .hero-actions {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
  }

  .ghost {
    color: var(--accent-text-color);
    font-weight: 600;
  }

  .hero-window {
    margin-top: 4rem;
    max-width: 64rem;
    perspective: 1600px;
  }

  .hero-window :global(.window) {
    transform: rotateX(6deg);
    transform-origin: center top;
  }

  .hero-window .scribble {
    position: absolute;
    top: -2.6rem;
    margin: 0;
  }

  .scribble-tree {
    left: 2rem;
    transform: rotate(-4deg);
  }

  .scribble-context {
    right: 2rem;
    transform: rotate(3deg);
  }

  /* written over the main pane's empty right side, clicks pass through to the app */
  .hero-window .scribble-live {
    top: 69%;
    right: 24%;
    z-index: 1;
    font-size: 1.7rem;
    line-height: 1.1;
    text-align: center;
    transform: rotate(-5deg);
    pointer-events: none;
  }

  /* ownership + agents */

  .split {
    display: grid;
    grid-template-columns: 1fr 1.2fr;
    align-items: center;
    gap: 4rem;
  }

  .split > *,
  .feature > *,
  .vscode > *,
  .terminals > :global(*) {
    min-width: 0;
  }

  .trust {
    margin: 0;
    font-family: 'Caveat', cursive;
    font-size: 1.8rem;
    line-height: 1.25;
    color: var(--accent-text-color);
  }

  .points {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .points li {
    display: flex;
    gap: 1rem;
    padding: 1.25rem 1.4rem;
    border: 1px solid var(--border-subtle);
    border-radius: 14px;
    background: var(--surface-card);
    backdrop-filter: blur(8px);
  }

  .syntax-link {
    margin: 1.25rem 0 0;
    font-size: 0.95rem;
  }

  .points p {
    margin: 0;
    color: var(--accent-text-color);
  }

  .icon {
    font-size: 1.5rem;
  }

  .agents p {
    line-height: 1.6;
  }

  .lede code {
    white-space: nowrap;
  }

  .fine {
    margin: 0.75rem 0 0;
    color: var(--accent-text-color);
    font-size: 0.9rem;
    opacity: 0.8;
  }

  .llm-aside {
    color: var(--accent-text-color);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.8rem;
    opacity: 0.6;
  }

  .nw {
    white-space: nowrap;
  }

  .stack > :global(*) {
    min-width: 0;
  }

  .stack {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .skill {
    display: block;
    margin-top: 1.5rem;
    color: inherit;
    text-decoration: none;
    transition: border-color 0.2s ease, transform 0.2s ease;
  }

  .skill:hover {
    color: inherit;
    border-color: var(--border-accent);
    transform: translateY(-2px);
  }

  .skill h3 {
    color: var(--btn-color);
  }

  /* cards */

  .card {
    padding: 1.5rem;
    border: 1px solid var(--border-subtle);
    border-radius: 14px;
    background: var(--surface-card-strong);
  }

  .card p {
    margin: 0.5rem 0 0;
    color: var(--accent-text-color);
  }

  /* slim statement bands: no ai inside, open source */
  .statement h2 {
    font-size: clamp(1.6rem, 3vw, 2.1rem);
  }

  .statement .lede {
    margin-bottom: 1rem;
  }

  .determinism {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
    max-width: 52rem;
    margin-top: 1.5rem;
  }

  .narrow {
    max-width: 46rem;
  }

  .footnote {
    margin: 0;
    color: var(--accent-text-color);
    font-size: 0.85rem;
    text-align: center;
    opacity: 0.85;
  }

  .open-links {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.5rem 1.25rem;
    margin: 1.25rem 0 0;
  }

  .github {
    padding: 0.4rem 1rem;
    border: 1px solid var(--border-accent);
    border-radius: 999px;
    font-weight: 600;
    text-decoration: none;
  }

  /* many views */

  .views-title {
    margin-bottom: 1.25rem;
  }

  /* the blurb's closing line, on its own and a touch stronger */
  .lede:has(+ .views-punch) {
    margin-bottom: 0.75rem;
  }

  .views-punch {
    color: var(--text-color);
  }

  /* features */

  .feature {
    display: grid;
    grid-template-columns: 1fr 1.5fr;
    align-items: center;
    gap: 4rem;
    margin: 3rem 0 0;
  }

  .feature[hidden] {
    display: none;
  }

  .feature-tabs {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
    margin-top: 2.5rem;
  }

  .feature-tab {
    padding: 0.45rem 0.9rem;
    border: 1px solid var(--border-subtle);
    border-radius: 999px;
    background: var(--surface-card);
    color: var(--accent-text-color);
    font: inherit;
    font-size: 0.95rem;
    cursor: pointer;
  }

  .feature-tab:hover {
    color: var(--text-color);
  }

  .feature-tab[aria-selected='true'] {
    border-color: var(--btn-color);
    color: var(--text-color);
  }

  .feature-tab:focus-visible {
    outline: 2px solid var(--btn-color);
    outline-offset: 2px;
  }

  .feature-text p {
    line-height: 1.6;
    color: var(--accent-text-color);
  }

  .feature-text .scribble {
    color: var(--btn-color);
  }

  .feature h3 {
    font-size: 1.6rem;
    letter-spacing: -0.01em;
  }

  /* cli */

  .terminals {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(22rem, 1fr));
    gap: 1.5rem;
    align-items: stretch;
  }

  /* the tree terminal takes the status terminal's height and scrolls inside it */
  .fill {
    position: relative;
    min-height: 26rem;
  }

  .fill > :global(.terminal) {
    position: absolute;
    inset: 0;
  }

  /* a fade at the bottom hints that the tree scrolls */
  .fill::after {
    content: '';
    position: absolute;
    right: 1px;
    bottom: 1px;
    left: 1px;
    height: 2.5rem;
    border-radius: 0 0 12px 12px;
    background: linear-gradient(transparent, var(--term-fade));
    pointer-events: none;
  }

  .cli-band .more a {
    color: var(--cli-link);
  }

  .caption {
    margin: 1.25rem 0 0;
    color: var(--cli-dim);
    font-size: 0.9rem;
    text-align: center;
  }

  /* vscode */

  .vscode {
    display: grid;
    grid-template-columns: 1fr 1.3fr;
    align-items: center;
    gap: 3rem;
  }

  .vscode h2 {
    font-size: 1.75rem;
  }

  .vscode p {
    color: var(--accent-text-color);
    line-height: 1.6;
  }

  /* keep the kicker's accent over the section's dim paragraph color */
  .vscode .kicker {
    color: var(--btn-color);
  }

  /* open source flows into the close: no gap between the bands, a stem bridges them */

  .band.open {
    padding-bottom: 0;
    border-top: 1px solid var(--border-subtle);
  }

  .sprout {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: 2.5rem;
  }

  .stem {
    width: 2px;
    height: 4.5rem;
    border-radius: 2px;
    background: linear-gradient(transparent, var(--btn-color));
  }

  .sprout .scribble {
    margin: 0.4rem 0 0;
    font-size: 1.7rem;
    transform: rotate(-2deg);
  }

  /* close */

  .band.close {
    padding-top: 1.5rem;
    padding-bottom: 4rem;
  }

  /* the glow fades in from the top, so no seam shows where the stem enters */
  .close .glow {
    -webkit-mask-image: linear-gradient(transparent, #000 8rem);
    mask-image: linear-gradient(transparent, #000 8rem);
  }

  .close-lede {
    margin-bottom: 1.75rem;
  }

  .close-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .bonsai {
    width: min(280px, 60vw);
    height: auto;
    margin-bottom: 1rem;
  }

  .close h2 {
    font-size: clamp(2.2rem, 5vw, 3.4rem);
  }

  @media (max-width: 820px) {
    .band {
      padding: 4rem 0;
    }

    .split,
    .feature,
    .vscode {
      grid-template-columns: 1fr;
      gap: 2rem;
    }

    .feature {
      margin: 2rem 0 0;
    }

    /* small: the tabs become one scrolling strip */
    .feature-tabs {
      flex-wrap: nowrap;
      justify-content: flex-start;
      overflow-x: auto;
      scrollbar-width: none;
      margin-left: -1rem;
      margin-right: -1rem;
      padding: 0 1rem 0.25rem;
    }

    .feature-tab {
      flex-shrink: 0;
      white-space: nowrap;
    }

    .hero-window .scribble {
      display: none;
    }

    .terminals,
    .determinism {
      grid-template-columns: 1fr;
    }
  }
</style>
