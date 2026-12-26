<script lang='ts'>
  // the landing: the hero and the ambient graph, sample notes, then the
  // standard and the tooling that supports it, explained by the hybrid graph:
  // tools to use, then the prompt, core packages, and parsers to make an app with.
  import { URL_DOCS_PHIL_GYM, URL_DOCS_USE, URL_TREE } from '$lib/util/const';
  import WikiBonsaiGraph from '$lib/components/component/graph/WikiBonsaiGraph.svelte';
  import Footer from '$lib/components/section/Footer.svelte';
  import Header from '$lib/components/section/Header.svelte';
  import CtaRow from '$lib/components/landing/CtaRow.svelte';
  import type { CtaButton } from '$lib/components/landing/CtaRow.svelte';
  import LinkCard from '$lib/components/landing/LinkCard.svelte';
  import LandingSection from '$lib/components/landing/LandingSection.svelte';
  import LandingSubsection from '$lib/components/landing/LandingSubsection.svelte';
  import PromptBlock from '$lib/components/landing/PromptBlock.svelte';
  import FunnelGraph from '$lib/components/landing/FunnelGraph.svelte';
  import SyntaxNote from '$lib/components/landing/SyntaxNote.svelte';
  import type { Cta } from '$lib/components/landing/data';
  import {
    CTAS,
    HOSTS,
    MAKE_IT_ENGINE,
    MAKE_IT_GROUPS,
    MAKE_IT_PROMPT,
    PRIMITIVES,
    USE_IT,
    URL_HYBRID,
    URL_LEARNING,
    URL_SENSEMAKING,
    URL_TWO_HARD,
    URL_WORKING,
    repo,
    spec,
  } from '$lib/components/landing/data';

  // the hero's buttons: get started with the lore, or see the k-12 tree
  const HERO_CTAS: CtaButton[] = [
    { label: 'Get Started', href: URL_DOCS_USE },
    { label: 'View Wikipedia\'s Missing Feature', href: URL_TREE },
  ];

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
      <CtaRow buttons={HERO_CTAS} />
    </div>
  </section>
  <WikiBonsaiGraph height="min(120vh, 100vw)" />

  <!-- the standard: the problem and the primitives -->
  <LandingSection
    id="standard"
    kicker="Why WikiBonsai"
    title="Problem: Files Pile Up, But Don't Add Up">
    <p class="lede" slot="lede">
      <strong>Solution:</strong>
      Embed meaning directly in the markdown.
      The syntaxes below let each note say what it links to, what it is, and where it belongs.
      From these syntaxes, a graph can naturally emerge and function as a database that's light, legible, editable, and checkable.
      No external database required, though you can still connect one.
    </p>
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
      And the graph's shape is engineered to remain true to how <a href={URL_HYBRID} target="_blank" rel="noopener noreferrer">knowledge</a> and <a href={URL_LEARNING} target="_blank" rel="noopener noreferrer">learning</a> actually <a href={URL_WORKING} target="_blank" rel="noopener noreferrer">work</a>.
    </p>
    <p class="thread"><a href={URL_SENSEMAKING} target="_blank" rel="noopener noreferrer">Sensemaking, the WikiBonsai way →</a></p>
    <FunnelGraph />
  </LandingSection>

  <!-- use it -->
  <LandingSection
    id="use-it"
    kicker="For App Users"
    title="Use It">
    <p class="lede" slot="lede">
      Tend your thoughts in the manner you like.
      The text stays yours while the tools come and go.
    </p>
    <div class="grid grid-3">
      {#each USE_IT as tool}
        <LinkCard {...tool} />
      {/each}
    </div>
  </LandingSection>

  <!-- make it -->
  <LandingSection
    id="make-it"
    kicker="For app makers"
    title="Make Your Own"
    sideLayout="column">
    <svelte:fragment slot="lede">
      <p class="lede">
        You might want to make your own app. That's great!
        But you probably don't want to sweat the details or spend the tokens on things like file operations, parsing, or
        <span class="quip">
          <a href={URL_TWO_HARD} target="_blank" rel="noopener noreferrer" aria-describedby="quip-karlton">cache invalidation</a><span id="quip-karlton" class="quip-pop" role="tooltip">There are only two hard things in Computer Science: cache invalidation and naming things.<br />~ Phil Karlton</span></span>.
      </p>
      <p class="prose why">
        For example, you probably want <code>[[wikilinks]]</code> to just work:
        You want them to be parsed and highlighted, and if you rename a file you probably want the [[links]] pointing to that file to be renamed too.
      </p>
      <p class="prose why">
        These are the parts you just want to work.
        So point your agent to these packages and reuse them instead of re-inventing the wheel.
      </p>
    </svelte:fragment>
    <PromptBlock slot="side" lines={MAKE_IT_PROMPT} />
    <LandingSubsection title="Core packages">
      <svelte:fragment slot="lede">The system and its parts. Depend on the whole engine or only the components you need.</svelte:fragment>
      <div class="grid">
        <LinkCard {...MAKE_IT_ENGINE} mono={true} />
        <div class="grid grid-3">
          {#each MAKE_IT_GROUPS as group}
            <LinkCard {...group} mono={true} />
          {/each}
        </div>
      </div>
    </LandingSubsection>
    <LandingSubsection title="Parser packages">
      <svelte:fragment slot="lede">
        Underneath the core packages, the parsing is its own layer.
        If your app already renders markdown, add the syntax to the stack you ship.
        Each library is a small TypeScript module. Take one primitive or all three.
      </svelte:fragment>
      <div class="grid grid-3">
        {#each HOSTS as host}
          <LinkCard title={host.host} href={host.repos[0].href} summary={host.summary} links={host.repos} />
        {/each}
      </div>
    </LandingSubsection>
  </LandingSection>

  <!-- open source close -->
  <LandingSection
    id="bedrock"
    kicker="Open source"
    title="Build on Bedrock">
    <svelte:fragment slot="lede">
      <p class="lede">
        The goal is a knowledge layer that travels freely between tools, people, and agents, built on the bedrock of shared standards.
      </p>
      <p class="prose">
        Plain text in markdown is the layer most tools already agree on, so that is where the standard starts.
        WikiBonsai formalizes syntaxes and workflows that have already begun to grow:
        <code>[[wikilinks]]</code> have become a de facto standard.
        <code>:attributes::</code> are sprinkled across implementations in various forms.
        And many different kinds of <code>- outlines</code> exist. This project provides tooling for these specific syntaxes and structures.
      </p>
      <p class="prose why">
        So each piece of the project was made in the Unix spirit: It does one job and works on its own.
        Yet the pieces build toward a synthesized unity that works in harmony.
        Take <code>[[wikirefs]]</code> by itself or grow the whole garden.
      </p>
    </svelte:fragment>
    <figure class="paper" slot="side">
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
        <strong>A Printable Ontology</strong>
        You can even print it! On paper, the links still name their notes, the attributes still read as plain lines, and the index lists still lay out the tree.
      </figcaption>
    </figure>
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

  /* section ledes: the first paragraph under a section title */

  .lede {
    margin: 0;
    font-size: 1.05rem;
    line-height: 1.6;
    color: var(--accent-text-color);
  }

  /* section bodies */

  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  .aside,
  .prose {
    margin: 1.5rem 0 0;
    max-width: 46rem;
    font-size: 1rem;
    line-height: 1.6;
    color: var(--accent-text-color);
  }

  .prose {
    font-size: 1.05rem;
  }

  .prose code {
    font-size: 0.9em;
  }

  .aside a {
    color: var(--link-color);
    white-space: nowrap;
  }

  .aside a:hover {
    color: var(--hover-color);
  }

  /* the thread behind the aside's claim, set apart and heavier than its inline links */
  .thread {
    margin: 1rem 0 0;
    font-weight: 600;
  }

  .thread a {
    color: var(--link-color);
  }

  .thread a:hover {
    color: var(--hover-color);
  }

  /* make it */

  .why {
    margin-top: 1rem;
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

  /* bedrock: printed notes beside the section text */

  .paper {
    margin: 0;
    max-width: 26rem;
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

    /* an odd card out spans the row, so two columns stay even */
    .grid-3 > :global(:last-child:nth-child(odd)) {
      grid-column: 1 / -1;
    }
  }

  @media (min-width: 1024px) {
    .grid-3 > :global(:last-child:nth-child(odd)) {
      grid-column: auto;
    }
  }

  @media (min-width: 768px) {
    .lede {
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
    .grid-3 {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
</style>
