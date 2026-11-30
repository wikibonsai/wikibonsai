<script lang='ts'>
  // the landing: the hero and the ambient graph, sample notes, then the
  // standard and the tooling that supports it, explained by the hybrid graph:
  // tools to use, then the prompt, core packages, and parsers to make an app with.
  import { URL_DOCS_PHIL_GYM, URL_TREE } from '$lib/util/const';
  import WikiBonsaiGraph from '$lib/components/component/graph/WikiBonsaiGraph.svelte';
  import Footer from '$lib/components/section/Footer.svelte';
  import Header from '$lib/components/section/Header.svelte';
  import CtaRow from '$lib/components/landing/CtaRow.svelte';
  import type { CtaButton } from '$lib/components/landing/CtaRow.svelte';
  import LinkCard from '$lib/components/landing/LinkCard.svelte';
  import LandingSection from '$lib/components/landing/LandingSection.svelte';
  import PromptBlock from '$lib/components/landing/PromptBlock.svelte';
  import FunnelGraph from '$lib/components/landing/FunnelGraph.svelte';
  import SyntaxNote from '$lib/components/landing/SyntaxNote.svelte';
  import type { Cta } from '$lib/components/landing/data';
  import {
    CTAS,
    HOSTS,
    MAKE_IT_ENGINE,
    MAKE_IT_GRAPHS,
    MAKE_IT_PARTS,
    MAKE_IT_PROMPT,
    PRIMITIVES,
    USE_IT,
    URL_BEDROCK,
    URL_MODULAR,
    URL_PHILOSOPHY,
    URL_SYNTAX,
    URL_HYBRID,
    URL_TREE_SITE,
    URL_TWO_HARD,
    repo,
    spec,
  } from '$lib/components/landing/data';

  // the tree page plays its arrival when it is opened with ?sprout
  const URL_TREE_SPROUT: string = ((): string => {
    const u: URL = new URL(URL_TREE);
    u.search = u.search ? `${u.search}&sprout` : '?sprout';
    return u.toString();
  })();

  const FINAL_CTAS: CtaButton[] = CTAS.map((cta: Cta): CtaButton => ({ label: cta.label, href: cta.href, summary: cta.summary }));
</script>

<svelte:head>
  <title>WikiBonsai: a structured knowledge layer in plain text</title>
  <meta name="description" content="A markdown syntax standard for links, attributes, and knowledge trees, with open source tooling across the markdown ecosystem." />
</svelte:head>

<Header />
<main class="main-content">

  <!-- hero -->
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <h1 id="hero-title" class="title">
        <span class="title-main">WikiBonsai</span>
      </h1>
      <p class="tagline">
        <a href={URL_DOCS_PHIL_GYM}>A structured knowledge layer in plain text</a>
      </p>
      <p class="hero-description">
        Tend your thoughts in a medium that mirrors the mind.
        <br />
        Cultivate knowledge that is truly yours.
      </p>
    </div>
  </section>
  <WikiBonsaiGraph height="min(120vh, 100vw)" rootHref={URL_TREE_SPROUT} />

  <!-- the standard: the problem and the primitives -->
  <LandingSection
    id="standard"
    kicker="Why WikiBonsai"
    title="Problem: Markdown Is Text, Not A Graph"
    ledeLead="Solution:"
    lede={
        'Formalize syntax standards in markdown that can build a graph. '
      + 'The primitives below supply its links, attributes, and hierarchy, each in plain text. '
      + 'The result is light, legible, editable, and checkable.'
    }
    linkHref={URL_SYNTAX}
    linkLabel="Terms">
    <div class="grid grid-3">
      {#each PRIMITIVES as primitive}
        <LinkCard
          title={primitive.name}
          href={repo(primitive.repoName)}
          summary={primitive.summary}
          links={[{ label: primitive.repoName, href: repo(primitive.repoName) }, { label: 'spec', href: spec(primitive.repoName) }]}
          mono={true}>
          <SyntaxNote lines={primitive.sample} size="inline" />
        </LinkCard>
      {/each}
    </div>
    <p class="aside">
      WikiBonsai-style markdown unlocks graph-building from plain text.
      And the graph's shape is engineered to remain true to how knowledge and learning actually <a href={URL_HYBRID}>work</a>.
      <a href={URL_TREE_SITE}>Explore the tree<span aria-hidden="true"> →</span></a>
    </p>
    <FunnelGraph />
  </LandingSection>

  <!-- use it -->
  <LandingSection
    id="use-it"
    kicker="For note-takers"
    title="Use It"
    lede={
        'Tend a garden in the editor you already like. '
      + 'The text stays yours while the tools come and go.'
    }>
    <div class="grid grid-3">
      {#each USE_IT as tool}
        <LinkCard title={tool.title} href={tool.href} summary={tool.summary} links={tool.links} />
      {/each}
    </div>
  </LandingSection>

  <!-- make it -->
  <LandingSection
    id="make-it"
    kicker="For app makers"
    title="Make Your Own">
    <div class="intro">
      <div class="intro-text">
        <p class="intro-lede">
          You might want to make your own app. That's great!
          But you probably don't want to sweat the details or spend the tokens on things like file operations, parsing, or
          <span class="quip">
            <a href={URL_TWO_HARD} aria-describedby="quip-karlton">cache invalidation</a><span id="quip-karlton" class="quip-pop" role="tooltip">There are only two hard things in Computer Science: cache invalidation and naming things.<br />~ Phil Karlton</span></span>.
        </p>
        <p class="prose why">
          For example, you probably want <code>[[wikilinks]]</code> to just work:
          You want them to be parsed and highlighted, and if you rename a file you probably want the [[links]] pointing to that file to be renamed too.
        </p>
        <p class="prose why">
          These are the parts you just want to work.
          So point your agent to these packages and reuse them instead of re-inventing the wheel.
        </p>
      </div>
      <div class="intro-prompt">
        <h3 class="subhead">Prompt</h3>
        <p class="subhead-lede">Paste this into your agent when you start.</p>
        <div class="sub-body">
          <PromptBlock lines={MAKE_IT_PROMPT} />
        </div>
      </div>
    </div>
    <h3 class="subhead">Core packages</h3>
    <p class="subhead-lede">The engine and its parts. Take the whole engine, or only the parts you need.</p>
    <div class="grid sub-body">
      <LinkCard title={MAKE_IT_ENGINE.title} href={MAKE_IT_ENGINE.href} summary={MAKE_IT_ENGINE.summary} links={MAKE_IT_ENGINE.links} mono={true} />
      <div class="grid grid-3">
        {#each MAKE_IT_PARTS as pkg}
          <LinkCard title={pkg.title} href={pkg.href} summary={pkg.summary} links={pkg.links} mono={true} />
        {/each}
      </div>
      <LinkCard title={MAKE_IT_GRAPHS.title} href={MAKE_IT_GRAPHS.href} summary={MAKE_IT_GRAPHS.summary} links={MAKE_IT_GRAPHS.links} mono={true} />
    </div>
    <h3 class="subhead">Parser packages</h3>
    <p class="subhead-lede">
      Underneath the core packages, the parsing is its own layer.
      If your app already renders markdown, add the syntax to the stack you ship.
      Each library is a small TypeScript module. Take one primitive or all three.
      <a href={URL_MODULAR}>Why so modular<span aria-hidden="true"> →</span></a>
    </p>
    <div class="grid grid-3 sub-body">
      {#each HOSTS as host}
        <LinkCard title={host.host} href={host.repos[0].href} summary={host.summary} links={host.repos} />
      {/each}
    </div>
  </LandingSection>

  <!-- open source close -->
  <LandingSection
    id="bedrock"
    kicker="Open source"
    title="Build on Bedrock"
    lede={
        'The goal is a knowledge layer that travels freely between open source tools, people, and agents, built on the bedrock of shared standards.'
    }
    linkHref={URL_BEDROCK}
    linkLabel="Design">
    <div class="bedrock">
      <p class="prose">
        Plain text in markdown is the layer most tools already agree on, so that is where the standard starts.
        WikiBonsai formalizes syntaxes and workflows that have already begun to grow.
        And, as a whole, it's somewhat opinionated.
        But each piece is only as opinionated as it needs to be: It's small modules in the Unix spirit, each doing one job, each usable in isolation.
        Yet each piece builds toward a synthesized unity that works in harmony together.
        Take <code>[[wikirefs]]</code> by itself, or grow the whole garden.
        <a href={URL_PHILOSOPHY}>Philosophy<span aria-hidden="true"> →</span></a>
      </p>
      <figure class="paper">
        <div class="paper-stack" aria-label="three printed notes">
          <pre class="paper-sheet sheet-1"><span class="sheet-name">i.root.md</span>
- [[root]]
  - [[connecting]]
  - [[pruning]]</pre>
          <pre class="paper-sheet sheet-2"><span class="sheet-name">pruning.md</span>
<span class="ink-attr">: type :: [[technique]]</span>
# Pruning

Cut back growth to shape the [[tree]].</pre>
          <pre class="paper-sheet sheet-3"><span class="sheet-name">connecting.md</span>
<span class="ink-attr">: type :: [[technique]]</span>
# Connecting

Link notes across the [[tree]].
Pairs with [[pruning]].</pre>
        </div>
        <figcaption class="paper-caption">
          <strong>Print it, and it still works.</strong>
          On paper, the links still name their notes, the attributes still read as plain lines, and the index lists still lay out the tree.
        </figcaption>
      </figure>
    </div>
  </LandingSection>

  <!-- final call to action -->
  <section id="go" class="final" aria-labelledby="final-title">
    <h2 id="final-title" class="final-title">So Go Tend and Tinker</h2>
    <CtaRow buttons={FINAL_CTAS} primary={0} />
  </section>
</main>
<Footer />

<style>
  .main-content {
    background: transparent;
    padding: 1rem;
  }

  /* hero */

  .hero {
    display: flex;
    flex-direction: column;
    gap: 2rem;
    padding: 1.5rem 0 2.5rem;
  }

  .hero-copy {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .title {
    margin: 0 0 0.75rem;
    padding: 0;
    line-height: 1;
  }

  .title-main {
    display: inline-block;
    font-size: clamp(2.75rem, 10vw, 4.5rem);
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.05;
    background: linear-gradient(
      135deg,
      var(--text-color) 0%,
      var(--btn-color) 42%,
      var(--leaf) 100%
    );
    background-size: 200% 200%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: heroTitleGradient 10s ease infinite;
  }

  @keyframes heroTitleGradient {
    0%,
    100% {
      background-position: 0% 50%;
    }
    50% {
      background-position: 100% 50%;
    }
  }

  .tagline {
    margin: 0 0 1rem;
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }

  .tagline a {
    color: var(--link-color);
    transition: color 0.2s ease;
  }

  .tagline a:hover {
    color: var(--hover-color);
  }

  .hero-description {
    margin: 0 0 1.5rem;
    max-width: 32rem;
    font-size: 1rem;
    line-height: 1.55;
    color: var(--accent-text-color);
  }

  /* section bodies */

  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  .aside,
  .prose,
  .subhead-lede {
    margin: 1.5rem 0 0;
    max-width: 46rem;
    font-size: 1rem;
    line-height: 1.6;
    color: var(--accent-text-color);
  }

  .prose {
    margin-top: 0;
    font-size: 1.05rem;
  }

  .prose code {
    font-size: 0.9em;
  }

  .aside a,
  .prose a,
  .subhead-lede a {
    color: var(--link-color);
    white-space: nowrap;
  }

  .aside a:hover,
  .prose a:hover,
  .subhead-lede a:hover {
    color: var(--hover-color);
  }

  .subhead {
    margin: 2.5rem 0 0;
    font-size: 1.2rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--text-color);
  }

  .subhead-lede {
    margin-top: 0.5rem;
  }

  /* make it */

  .why {
    margin-bottom: 1rem;
  }

  .sub-body {
    margin-top: 1rem;
  }

  .intro-lede {
    margin: 0 0 1rem;
    max-width: 46rem;
    font-size: 1.05rem;
    line-height: 1.6;
    color: var(--accent-text-color);
  }

  /* a link with a quote that pops up on hover or focus */
  .quip {
    position: relative;
  }

  .quip a {
    color: var(--link-color);
    text-decoration: underline dotted;
    text-underline-offset: 0.2em;
  }

  .quip a:hover {
    color: var(--hover-color);
  }

  .quip-pop {
    position: absolute;
    left: 50%;
    bottom: calc(100% + 0.5rem);
    z-index: 5;
    width: max-content;
    max-width: min(20rem, 80vw);
    padding: 0.6rem 0.8rem;
    border: 1px solid var(--border-subtle);
    border-radius: 0.6rem;
    background: var(--surface-card-strong);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
    font-size: 0.85rem;
    line-height: 1.45;
    color: var(--text-color);
    opacity: 0;
    visibility: hidden;
    transform: translate(-50%, 0.25rem);
    transition: opacity 0.15s ease, transform 0.15s ease, visibility 0.15s;
    pointer-events: none;
  }

  .quip:hover .quip-pop,
  .quip:focus-within .quip-pop {
    opacity: 1;
    visibility: visible;
    transform: translate(-50%, 0);
  }

  .intro-text > :last-child {
    margin-bottom: 0;
  }

  /* bedrock: the prose beside a printed note */

  .bedrock {
    display: grid;
    gap: 2rem;
    align-items: start;
  }

  .paper {
    margin: 0;
    max-width: 26rem;
    justify-self: center;
  }

  /* index cards (5:3), loosely piled, each a little turned */
  .paper-stack {
    --card: min(15rem, 78vw);
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0.5rem 0;
  }

  .paper-sheet {
    box-sizing: border-box;
    width: var(--card);
    aspect-ratio: 5 / 3;
    overflow: hidden;
    margin: 0;
    padding: 0.8rem 1rem;
    border: 1px solid var(--border-subtle);
    border-radius: 0.25rem;
    background: var(--surface-card-strong);
    box-shadow: 0 10px 30px var(--shadow-accent-soft);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.72rem;
    line-height: 1.5;
    white-space: pre-wrap;
    color: var(--text-color);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }

  .sheet-1 {
    transform: translateX(-2.5rem) rotate(-4deg);
  }

  .sheet-2 {
    margin-top: -1.5rem;
    transform: translateX(2.5rem) rotate(3deg);
  }

  .sheet-3 {
    margin-top: -1.5rem;
    transform: rotate(-1deg);
  }

  .sheet-name {
    font-size: 0.7rem;
    letter-spacing: 0.04em;
    color: var(--link-color);
  }

  .ink-attr {
    color: var(--accent-text-color);
  }

  .paper-caption {
    margin-top: 1.25rem;
    font-size: 0.95rem;
    line-height: 1.55;
    color: var(--accent-text-color);
  }

  .paper-caption strong {
    display: block;
    margin-bottom: 0.25rem;
    font-size: 1.05rem;
    color: var(--text-color);
  }

  /* final call to action */

  .final {
    padding: 3rem 0 2rem;
    border-top: 1px solid var(--border-subtle);
    text-align: center;
  }

  .final-title {
    margin: 0 0 1.5rem;
    font-size: 1.6rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: var(--text-color);
  }





  @media (min-width: 640px) {
    .grid-3 {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }


  }

  @media (min-width: 768px) {
    .intro-lede {
      font-size: 1.15rem;
    }

    .main-content {
      margin: auto;
      max-width: 1200px;
      padding: 1rem 2rem;
    }

    .hero {
      padding: 4rem 0 3rem;
      gap: 2.5rem;
    }

    .tagline {
      font-size: 0.95rem;
      margin-bottom: 1.25rem;
    }

    .hero-description {
      font-size: 1.125rem;
      max-width: 46rem;
    }

    .final-title {
      font-size: 2rem;
    }
  }

  @media (min-width: 1024px) {
    .bedrock {
      grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
      gap: 3rem;
    }

    /* the sheet rises into the empty space beside the section's lede */
    .paper {
      margin-top: -8rem;
    }

    .intro {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 3rem;
      align-items: start;
    }

    .intro-prompt .subhead {
      margin-top: 0;
    }

    .grid-3 {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
</style>
