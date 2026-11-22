<script lang='ts'>
  // the landing: the hero and the ambient graph, sample notes, then the
  // standard and the tooling that supports it, explained by the hybrid graph.
  import { URL_DOCS_PHIL_GYM, URL_TREE } from '$lib/util/const';
  import WikiBonsaiGraph from '$lib/components/component/graph/WikiBonsaiGraph.svelte';
  import Footer from '$lib/components/section/Footer.svelte';
  import Header from '$lib/components/section/Header.svelte';
  import CtaRow from '$lib/components/landing/CtaRow.svelte';
  import type { CtaButton } from '$lib/components/landing/CtaRow.svelte';
  import LinkCard from '$lib/components/landing/LinkCard.svelte';
  import LandingSection from '$lib/components/landing/LandingSection.svelte';
  import FunnelGraph from '$lib/components/landing/FunnelGraph.svelte';
  import SplitNote from '$lib/components/landing/SplitNote.svelte';
  import SyntaxNote from '$lib/components/landing/SyntaxNote.svelte';
  import type { Cta } from '$lib/components/landing/data';
  import {
    CTAS,
    HOSTS,
    PRIMITIVES,
    SAMPLE_INDEX,
    SAMPLE_NOTE,
    USE_IT,
    URL_BEDROCK,
    URL_MODULAR,
    URL_PHILOSOPHY,
    URL_SYNTAX,
    URL_TREE_SITE,
    repo,
    spec,
  } from '$lib/components/landing/data';

  // the tree page opens folded to the root and unfolds when it arrives with ?sprout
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
        Organize what you know in a format that you can read, edit, version, and verify.
        <br />
        Tend it yourself or let it be your AI agent's memory.
        <br />
        Cultivate knowledge that is truly yours.
      </p>
    </div>
  </section>
  <WikiBonsaiGraph height="min(120vh, 100vw)" rootHref={URL_TREE_SPROUT} />

  <!-- the problem -->
  <LandingSection
    id="problem"
    kicker="The gap"
    title="Markdown holds the notes. Not the graph."
    lede={
        'Markdown is a common default for notes and AI agent memory: plain, readable, and easy to version, '
      + 'but it lacks a standardized syntax to structure the files into an intelligible graph.'
    }>
  </LandingSection>

  <!-- sample notes: the index file, and a note beside its render -->
  <section class="samples" aria-label="sample notes">
    <SyntaxNote filename={SAMPLE_INDEX.filename} caption={SAMPLE_INDEX.caption} lines={SAMPLE_INDEX.lines} />
    <SplitNote sample={SAMPLE_NOTE} />
  </section>

  <!-- the standard -->
  <LandingSection
    id="standard"
    kicker="The standard"
    title="Three primitives. Plain markdown."
    lede={
        'WikiBonsai answers one question: what has to be built for markdown to work as a graph, everywhere? '
      + 'It formalizes three conventions in markdown. '
      + 'Each is legible without any tool, each is small enough to specify, and each has a library that parses and edits it.'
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
      A graph view is not a primitive. Tools draw one from the links, attributes, and tree above.
      <a href={URL_TREE_SITE}>Explore the tree<span aria-hidden="true"> →</span></a>
    </p>
    <FunnelGraph />
  </LandingSection>

  <!-- use it -->
  <LandingSection
    id="use-it"
    kicker="For note-takers"
    title="Use it."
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

  <!-- support it -->
  <LandingSection
    id="support-it"
    kicker="For tool builders"
    title="Support it."
    lede={
        'Add the syntax to the markdown stack you already ship. '
      + 'Each library is a small TypeScript module; take one primitive or all three.'
    }
    linkHref={URL_MODULAR}
    linkLabel="Why so modular">
    <div class="grid grid-3">
      {#each HOSTS as host}
        <LinkCard title={host.host} href={host.repos[0].href} summary={host.summary} links={host.repos} />
      {/each}
    </div>
  </LandingSection>

  <!-- open source close -->
  <LandingSection
    id="bedrock"
    kicker="Open source"
    title="Built on standardization bedrock."
    lede={
        'The goal is knowledge layers that travel freely between open source tools, people, and agents, built on standardization bedrock. '
    }
    linkHref={URL_BEDROCK}
    linkLabel="Design">
    <p class="prose">
      Plain text in markdown is the layer most tools already agree on, so that is where the standard sits.
      WikiBonsai as a whole is opinionated, but each piece is only as opinionated as it needs to be:
      small modules in the Unix spirit, each doing one job, each usable alone.
      Take <code>[[wikirefs]]</code> by itself, or grow the whole garden.
      <a href={URL_PHILOSOPHY}>Philosophy<span aria-hidden="true"> →</span></a>
    </p>
  </LandingSection>

  <!-- final call to action -->
  <section id="go" class="final" aria-labelledby="final-title">
    <h2 id="final-title" class="final-title">So go tend and tinker.</h2>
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

  .samples {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    align-items: stretch;
    padding: 1rem 0 2rem;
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
  .prose a {
    color: var(--link-color);
    white-space: nowrap;
  }

  .aside a:hover,
  .prose a:hover {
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
    .samples {
      grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    }

    .grid-3 {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }


  }

  @media (min-width: 768px) {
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
