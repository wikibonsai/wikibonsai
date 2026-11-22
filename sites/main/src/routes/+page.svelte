<script lang='ts'>
  import type { PageData } from './$types';
  import {
    ROUTE_CONSULT,
    URL_TREE,
    URL_DOCS,
    URL_DOCS_DESIGN_PRSRV,
    URL_DOCS_PHIL,
    URL_DOCS_PHIL_GYM,
    URL_DOCS_PHIL_LRN_LOOP,
    URL_DOCS_STD_BED,
    URL_DOCS_USE,
    URL_SOCIAL_SUBSTACK,
    URL_REPO_CAML,
    URL_REPO_SEMTREE,
    URL_REPO_TREEHOUZE,
    URL_REPO_WIKIREFS,
    URL_SSG_ASTRO,
    URL_SSG_ELEVENTY,
    URL_SSG_JEKYLL,
    URL_SSG_JEKYLL_PLUS,
    URL_GERMINATOR,
    URL_SOCIAL_GITHUB,
    URL_TENDR_CLI,
    URL_VSCODE_PLUGIN,
  } from '$lib/util/const';
  import WikiBonsaiGraph from '$lib/components/component/graph/WikiBonsaiGraph.svelte';
  import DropDown from '$lib/components/element/DropDown.svelte';
  import Footer from '$lib/components/section/Footer.svelte';
  import Header from '$lib/components/section/Header.svelte';
  // sections
  import AIShowCase from '$lib/components/section/AIShowCase.svelte';
  import DescriptionSection from '$lib/components/section/DescriptionSection.svelte';
  import OSSButtonDescription from '$lib/components/section/OSSButtonDescription.svelte';
  import SSGButtons from '$lib/components/section/SSGButtons.svelte';
  import TendNTinkerCards from '$lib/components/section/TendNTinkerCards.svelte';
  import TendLink from '$lib/components/section/TendLink.svelte';
  import WorkflowsShowCase from '$lib/components/section/WorkflowsShowCase.svelte';

  export let data: PageData;

  // the tree page opens folded to the root and unfolds when it arrives with ?sprout
  const URL_TREE_SPROUT: string = ((): string => {
    const u: URL = new URL(URL_TREE);
    u.search = u.search ? `${u.search}&sprout` : '?sprout';
    return u.toString();
  })();
</script>

<Header />
<main class="main-content">
  <section class="intro hero" aria-labelledby="hero-title">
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
  </section>
  <WikiBonsaiGraph height="min(120vh, 100vw)" rootHref={URL_TREE_SPROUT} />
  <!-- philosophy section -->
  <DescriptionSection
    title={'✨ Guiding Lights'}
    sectionLinkHref={URL_DOCS_PHIL}
    sectionLinkLabel={'Philosophy'}
    description={
        'A knowledge layer grew out of WikiBonsai by extending markdown with conventions drawn from personal knowledge management (PKM). '
      + 'These conventions transform note-taking from a process of rote recording into a practice of cultivating understanding. '
      + 'And plain text files are kept in the long-term: '
      + 'Your notes remain useful and accessible to you. '
      + 'Your AI agent\'s memory remains legible and verifiable to you. '
      + 'It\'s a garden, not a vector blob.'
    }>
  </DescriptionSection>
  <!-- workflows section -->
  <DescriptionSection
    title={'🪨 Bedrock Workflow'}
    sectionLinkHref={URL_DOCS_STD_BED}
    sectionLinkLabel={'Standardization'}
    description={'The bedrock of the WikiBonsai project relies on four components:'}>
      <WorkflowsShowCase workflows={[
        {
          title: 'Wiki Syntax',
          description: 'Link as fast as you think with `[[wikirefs]]` syntax, weaving vibrant semantic webs',
          url: URL_REPO_WIKIREFS,
        },
        {
          title: 'Link Type Support',
          description: 'Sprinkle attributes alongside your prose to create structured data, making your knowledge both readable and queryable',
          url: URL_REPO_CAML,
        },
        {
          title: 'Knowledge Tree',
          description: 'Leverage semantic hierarchy, with arbitrarily deep nesting, so your knowledge tree can keep growing with you',
          url: URL_REPO_SEMTREE,
        },
        {
          title: 'Graph View',
          description: 'Witness a visual map emerge from your notes and their connections. Then explore the meaning you didn\'t even know was there',
          url: URL_REPO_TREEHOUZE,
        },
      ]} />
  </DescriptionSection>
  <!-- tending section: one garden, tended by you and/or your AI agent -->
  <DescriptionSection
    title={'🪴 Tools for Tending'}
    sectionLinkHref={URL_DOCS_USE}
    sectionLinkLabel={'Usage'}
    description={'Tend your notes with tools built to grow your understanding, not to harvest your data or let your skills wither.'}>
      <TendLink />
  </DescriptionSection>
  <!-- ai assist section -->
  <DescriptionSection
    title={'✂️ Tools for Training'}
    sectionLinkHref={URL_DOCS_PHIL_LRN_LOOP}
    sectionLinkLabel={'Learning Loops'}
    description={'Transplant and train your knowledge with the help of AI generation.'}>
      <AIShowCase />
  </DescriptionSection>
  <!-- ssg section -->
  <DescriptionSection
    title={'💐 Tools for Touting'}
    sectionLinkHref={URL_DOCS_DESIGN_PRSRV}
    sectionLinkLabel={'Preserving Relational Integrity'}
    description={'Share what you\'ve grown with your favorite static site generator.'}>
      <SSGButtons ssgs={[
        {
          url: URL_SSG_ASTRO,
          repo: 'https://github.com/wikibonsai/astro-bloomz',
          imgSrc: '/img/logo/Astro.svg',
          alt: 'astro-bloomz'
        },
        {
          url: URL_SSG_ELEVENTY,
          repo: 'https://github.com/wikibonsai/eleventy-bloomz',
          imgSrc: '/img/logo/eleventy-logo.svg',
          alt: 'eleventy-bloomz'
        },
        {
          url: URL_SSG_JEKYLL,
          repo: 'https://github.com/wikibonsai/jekyll-bloomz',
          imgSrc: '/img/logo/jekyll.png',
          alt: 'jekyll-bloomz'
        },
        {
          url: URL_SSG_JEKYLL_PLUS,
          repo: 'https://github.com/wikibonsai/jekyll-garden',
          imgSrc: '/img/logo/jekyll-plus.svg',
          alt: 'jekyll-garden'
        }
      ]} />
  </DescriptionSection>
  <!-- open source section -->
  <DescriptionSection
    title={'🪏 Tools for Tinkering'}
    sectionLinkHref={URL_DOCS}
    sectionLinkLabel={'Documentation'}
    orientation={'row'}>
      <OSSButtonDescription />
  </DescriptionSection>
  <!-- call to action -->
  <DescriptionSection
    title={'So Go Tend\'n\'Tinker...'}
    sectionLinkHref={URL_SOCIAL_GITHUB}
    sectionLinkLabel={'GitHub'}>
    <TendNTinkerCards content={
      {
        'Source'           : [URL_SOCIAL_GITHUB    , 'Tinker with projects and code.'],
        'Newsletter'       : [URL_SOCIAL_SUBSTACK  , 'Follow along with essays on knowledge and cognition, organic or artificial.'],
        'Consult'          : [ROUTE_CONSULT        , 'Get help with workflows or tech setup.'],
      }
    } />
  </DescriptionSection>
</main>
<Footer />

<style>
  /* todo: logo img + text styles are duplicated in header/footer */
  @import url('https://fonts.cdnfonts.com/css/terminator-2');

  .intro {
    padding: 1rem;
  }

  .hero {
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
    text-decoration: none;
    transition: color 0.2s ease;
  }

  .tagline a:hover {
    color: var(--hover-color);
  }

  .hero-description {
    margin: 0;
    max-width: 32rem;
    font-size: 1rem;
    line-height: 1.55;
    color: var(--accent-text-color);
  }

  .main-content {
    background: transparent;
    padding: 1rem;
  }

  /* small screens: lower the graph a little and center the hero content */
  @media (max-width: 767px) {
    .hero {
      min-height: 60vh;
      justify-content: center;
    }
  }

  @media (min-width: 768px) {
    .intro {
      padding-top: 4rem;
    }

    .main-content {
      margin: auto;
      max-width: 1200px;
    }

    .tagline {
      font-size: 0.95rem;
      margin-bottom: 1.25rem;
    }

    .hero-description {
      font-size: 1.125rem;
      max-width: 46rem;
    }
  }
</style>
