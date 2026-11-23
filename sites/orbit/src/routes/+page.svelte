<script lang='ts'>
  import FeatureGlyph from '$lib/components/FeatureGlyph.svelte';
  import SiteFooter from '$ui/component/SiteFooter.svelte';
  import { URL_SOCIAL_SUBSTACK } from '$ui/data/social';
  import { isDark, theme } from '$ui/util/store';
  import { URL_ROOT } from '$lib/util/const';

  // the page is dark only: the shared logo reads the theme from here
  $isDark = true;
  $theme = 'dark';

  interface Feature {
    glyph: 'trail' | 'orbit' | 'group' | 'sleep' | 'search' | 'card';
    title: string;
    body: string;
  }

  const FEATURES: Feature[] = [
    { glyph: 'trail', title: 'Trails That Stay', body: 'Open a link with ⌘⇧click and it becomes a new star, joined to the page it came from. An afternoon of reading turns into a tree you can look back over.' },
    { glyph: 'orbit', title: 'Tabs in Orbit', body: 'Drop one star on another and they merge. Hover to see the tabs circle it, and drag one out when it deserves its own spot.' },
    { glyph: 'group', title: 'Groups Inside Groups', body: 'Gather stars into a named, colored group, and put groups inside groups. Make as many as the subject needs. Drag a star in to add it, or out to let it go.' },
    { glyph: 'sleep', title: 'Sleeping Costs Little', body: 'The eight stars you touched last stay live. The rest sleep: the page is unloaded, while its place and history stay. Click one to wake it.' },
    { glyph: 'search', title: 'Find It on the Map', body: 'Search by address or by title. Matches light up where you left them.' },
    { glyph: 'card', title: 'Star or Full Page', body: 'Preview a star in the sidebar, open it as a card on the canvas, or go full screen. Zoom out and you are back on the map.' },
  ];

  interface Question {
    q: string;
    a: string;
  }

  const QUESTIONS: Question[] = [
    { q: 'Can I download it?', a: 'Not yet. orbitr runs today as a development build. The newsletter is where the first release will be announced.' },
    { q: 'What does it run on?', a: 'macOS first. Pages load in Chromium, through Electron.' },
    { q: 'Is it an ad blocker?', a: 'No. It checks where a page is about to go, and that is all. It does not filter ads or trackers inside a page.' },
    { q: 'Is it open source?', a: 'No. orbitr is proprietary. The WikiBonsai syntax and libraries are separate projects with their own licenses.' },
    { q: 'Will there be an extension?', a: 'A version for Chromium browsers is being built, as a lighter map that lives in a tab.' },
    { q: 'What does it have to do with WikiBonsai?', a: 'WikiBonsai is for growing what you know. orbitr is for the exploring that comes first. Bringing the two together inside tendr is in progress.' },
  ];
</script>

<svelte:head>
  <title>orbitr: a spatial browser</title>
  <meta name="description" content="orbitr is a spatial browser. Sites and pages are like stars in the void of the internet, so navigate them that way: explore an open canvas instead of a row of tabs, where the trails between pages stay drawn." />
</svelte:head>

<header class="top">
  <a class="brand" href="/">
    <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="#7f9cf5" stroke-width="1.6" /><circle cx="25.2" cy="6.8" r="2.6" fill="#7f9cf5" /><path d="M16 7.5c.8 5.2 3.3 7.7 8.5 8.5-5.2.8-7.7 3.3-8.5 8.5-.8-5.2-3.3-7.7-8.5-8.5 5.2-.8 7.7-3.3 8.5-8.5z" /></svg>
    orbitr
  </a>
  <nav aria-label="page">
    <a class="wide" href="#features">Features</a>
    <a class="wide" href="#safety">Safety</a>
    <a class="wide" href="#questions">Questions</a>
    <a class="button small" href={URL_SOCIAL_SUBSTACK}>Get updates</a>
  </nav>
</header>

<main>
  <section class="hero">
    <h1>Browse in Constellations</h1>
    <p class="lede">
      orbitr is a spatial browser. Sites and pages are like stars in the void of the internet,
      so navigate them that way: explore an open canvas instead of a row of tabs,
      where the trails between pages stay drawn.
    </p>
    <div class="actions">
      <a class="button" href={URL_SOCIAL_SUBSTACK}>Get release updates</a>
      <a class="button quiet" href="#features">See how it works</a>
    </div>
    <p class="status">In development. macOS first.</p>
    <figure class="shot">
      <picture>
        <source media="(max-width: 640px)" srcset="/img/shots/app-map.webp" width="1000" height="980" />
        <img src="/img/shots/app.webp" width="2240" height="1396"
             alt="orbitr's map: pages joined by dashed trails, and groups named science and the trip, each holding a smaller group." />
      </picture>
      <figcaption>The app today: trails between pages, and groups inside groups.</figcaption>
    </figure>
  </section>

  <section class="contrast" aria-labelledby="contrast-title">
    <div>
      <h2 id="contrast-title">A Tab Row Forgets How You Got There</h2>
      <p>
        Twenty pages in, a row of tabs is a line of shrinking icons. It can't tell you which page led to which,
        what belongs together, or why you opened any of it.
      </p>
      <p>
        On a map, the answer is where you left it. A page has a place, a path that led to it, and neighbors.
        You find it again the way you find a book on your own shelf.
      </p>
    </div>
    <div class="tabs" aria-hidden="true">
      {#each Array(18) as _, i}
        <span class:active={i === 12}></span>
      {/each}
    </div>
  </section>

  <section id="features" aria-labelledby="features-title">
    <h2 id="features-title">For Thinking That Wanders</h2>
    <p class="section-lede">Made for research, planning, and the questions that open six more questions.</p>
    <div class="features">
      {#each FEATURES as feature (feature.title)}
        <article>
          <FeatureGlyph kind={feature.glyph} />
          <h3>{feature.title}</h3>
          <p>{feature.body}</p>
        </article>
      {/each}
    </div>
  </section>

  <section id="safety" class="safety" aria-labelledby="safety-title">
    <div>
      <h2 id="safety-title">It Looks Before It Leaps</h2>
      <p class="section-lede">Every navigation is checked before it happens. When something is stopped, orbitr tells you. Nothing is blocked in silence.</p>
    </div>
    <dl>
      <div><dt>Secure by default</dt><dd>Connections use https.</dd></div>
      <div><dt>Lookalike addresses</dt><dd>Names that imitate another site with lookalike letters are flagged.</dd></div>
      <div><dt>Known bad domains</dt><dd>A list of about 20,000 malware and tracker domains is blocked.</dd></div>
      <div><dt>Your layout, your file</dt><dd>The map is saved as a JSON file on your machine. You can copy it to another one.</dd></div>
    </dl>
  </section>

  <section id="questions" aria-labelledby="questions-title">
    <h2 id="questions-title">Questions</h2>
    <dl class="questions">
      {#each QUESTIONS as item (item.q)}
        <div><dt>{item.q}</dt><dd>{item.a}</dd></div>
      {/each}
    </dl>
  </section>

  <section class="close" aria-labelledby="close-title">
    <h2 id="close-title">Leave a Trail Worth Following</h2>
    <p class="section-lede">Hear about the first release when it's ready.</p>
    <a class="button" href={URL_SOCIAL_SUBSTACK}>Get release updates</a>
  </section>
</main>

<SiteFooter logoHref={URL_ROOT}></SiteFooter>

<style>
  .top {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.8rem max(1.25rem, calc((100vw - 70rem) / 2));
    border-bottom: 1px solid var(--star-border);
    background: rgba(10, 16, 32, 0.88);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    color: var(--star-text);
    font-size: 1.1rem;
    font-weight: 600;
    text-decoration: none;
  }

  .brand svg { width: 1.4rem; fill: var(--star-yellow); }

  nav { display: flex; align-items: center; gap: 1.5rem; }
  nav .wide { color: var(--star-dim); font-size: 0.95rem; text-decoration: none; }
  nav .wide:hover { color: var(--star-yellow); }

  main { max-width: 70rem; margin: 0 auto; padding: 0 1.25rem; color: var(--star-text); }

  section { padding: 4.5rem 0; }

  h1, h2, h3, p { margin: 0; }

  h1 {
    font-size: clamp(2.6rem, 7.5vw, 5.2rem);
    font-weight: 700;
    line-height: 1.02;
    letter-spacing: -0.04em;
    text-wrap: balance;
  }

  h2 { font-size: clamp(1.7rem, 3.6vw, 2.5rem); font-weight: 650; line-height: 1.15; letter-spacing: -0.025em; text-wrap: balance; }
  h3 { margin-top: 1rem; font-size: 1.15rem; font-weight: 600; }

  .hero { padding-top: clamp(3rem, 7vw, 5.5rem); text-align: center; }
  .hero .lede { max-width: 36rem; margin: 1.4rem auto 0; font-size: 1.2rem; line-height: 1.6; color: var(--star-dim); }
  .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.8rem; margin-top: 2rem; }
  .status { margin: 1rem 0 3rem; font-size: 0.9rem; color: var(--star-dim); }

  .shot { margin: 0; }
  .shot img {
    display: block;
    width: 100%;
    height: auto;
    border: 1px solid var(--star-border);
    border-radius: 14px;
    box-shadow: 0 30px 90px rgba(59, 130, 246, 0.16);
  }
  .shot figcaption { margin-top: 0.9rem; font-size: 0.9rem; color: var(--star-dim); }

  .button {
    display: inline-block;
    padding: 0.8rem 1.4rem;
    border: 1px solid var(--star-yellow);
    border-radius: 999px;
    background: var(--star-yellow);
    color: var(--star-bg);
    font-weight: 600;
    text-decoration: none;
  }

  .button:hover { background: var(--star-link); color: var(--star-bg); }
  .button.small { padding: 0.45rem 1rem; font-size: 0.9rem; }
  .button.quiet { border-color: var(--star-border); background: transparent; color: var(--star-text); }
  .button.quiet:hover { border-color: var(--star-yellow); color: var(--star-yellow); }

  .section-lede { max-width: 38rem; margin-top: 0.8rem; font-size: 1.1rem; line-height: 1.6; color: var(--star-dim); }

  .contrast { display: grid; gap: 2.5rem; align-items: center; }
  .contrast p { max-width: 36rem; margin-top: 1rem; font-size: 1.05rem; line-height: 1.65; color: var(--star-dim); }

  /* a crowded tab row */
  .tabs { display: flex; gap: 2px; min-width: 0; padding: 0.5rem 0.5rem 0; border-bottom: 2px solid var(--star-border); }
  .tabs span { flex: 1; height: 2.4rem; border-radius: 6px 6px 0 0; background: var(--star-surface); border: 1px solid var(--star-border); border-bottom: 0; opacity: 0.7; }
  .tabs span.active { background: var(--star-border); opacity: 1; }

  .features { display: grid; gap: 2.5rem 2rem; margin-top: 2.75rem; }
  .features p { margin-top: 0.5rem; line-height: 1.6; color: var(--star-dim); }

  .safety { display: grid; gap: 2rem; }
  dl { margin: 0; }
  dt { font-weight: 600; }
  dd { margin: 0.35rem 0 0; line-height: 1.6; color: var(--star-dim); }
  .safety dl > div { padding: 1.1rem 0; border-top: 1px solid var(--star-border); }

  .questions { display: grid; gap: 2rem; margin-top: 2rem; }

  .close { padding-bottom: 6rem; text-align: center; }
  .close .section-lede { margin: 0.8rem auto 1.8rem; }

  a:focus-visible { outline: 2px solid var(--star-yellow); outline-offset: 3px; }

  @media (max-width: 640px) {
    nav .wide { display: none; }
    section { padding: 3rem 0; }
  }

  @media (min-width: 640px) {
    .features, .questions { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }

  @media (min-width: 900px) {
    .features { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .contrast, .safety { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4rem; }
  }
</style>
