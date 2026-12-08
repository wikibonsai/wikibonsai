<script lang="ts">
  import { onMount } from 'svelte';
  import type { NavGroup, NavNode, TocItem } from '../../content/types';
  import { ROUTE_HELP, ROUTE_LORE, URL_MAIN, URL_TEND } from '../../data/sites';
  import { URL_SOCIAL_GITHUB } from '../../data/social';
  import { mermaid } from './mermaid';
  import NavTree from './NavTree.svelte';

  // nav groups are built server-side from the content collections: each group is
  // headed by its index doc ('i.*') and nested by that index's knowtree (see
  // $ui/content/load's nav); groups without a doc-mapping tree list alphabetically.
  export let nav: NavGroup[];
  export let base: string;          // the collection's route, e.g. '/lore'; its landing is the Overview
  export let current: string = '';  // active slug
  export let label: string = 'Docs';
  export let toc: TocItem[] = [];   // current doc's heading outline

  let mainEl: HTMLElement;
  let activeId: string = '';

  interface PageLink {
    title: string;
    route: string;
  }

  // the sidebar's reading order, flattened: the Overview, then each group's
  // index and its entries depth first; prev and next step through it
  function flatten(nodes: NavNode[]): PageLink[] {
    return nodes.flatMap((n: NavNode): PageLink[] => [{ title: n.title, route: n.route }, ...flatten(n.children)]);
  }
  $: order = [
    { title: 'Overview', route: base },
    ...nav.flatMap((g: NavGroup): PageLink[] => [
      ...(g.index ? [{ title: g.index.title, route: g.index.route }] : []),
      ...flatten(g.nodes),
    ]),
  ] as PageLink[];
  $: currentRoute = current === '' ? base : (order.find((p: PageLink): boolean => p.route.endsWith(`/${current}`))?.route ?? '');
  $: at = order.findIndex((p: PageLink): boolean => p.route === currentRoute);
  $: prev = at > 0 ? order[at - 1] : null;
  $: next = at >= 0 && at < order.length - 1 ? order[at + 1] : null;

  onMount(() => {
    if (toc.length === 0 || !mainEl) return;
    const onScroll = (): void => {
      const heads = Array.from(mainEl.querySelectorAll<HTMLElement>('h2[id], h3[id]'));
      if (heads.length === 0) return;
      const threshold = 120;
      let cur: string = heads[0].id;
      for (const h of heads) {
        if (h.getBoundingClientRect().top <= threshold) cur = h.id;
        else break;
      }
      activeId = cur;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    requestAnimationFrame(onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  });
</script>

<div class="docs-shell">
  <aside class="sidebar">
    <a class="brand" href={base}>{label}</a>
    <nav>
      <ul>
        <li><a class="nav-link" class:active={current === ''} href={base}>Overview</a></li>
      </ul>
      {#each nav as g (g.key)}
        <div class="nav-group">
          {#if g.index}
            <a class="nav-group-title" class:active={g.index.slug === current} href={g.index.route}>{g.index.title}</a>
          {:else}
            <span class="nav-group-label">{g.label}</span>
          {/if}
          <NavTree nodes={g.nodes} {current} />
        </div>
      {/each}
    </nav>
  </aside>

  <main class="doc-main" bind:this={mainEl} use:mermaid>
    <!-- mobile: on-this-page accordion at top (desktop uses the right rail) -->
    {#if toc.length}
      <details class="outline-accordion">
        <summary>On this page</summary>
        <ul>
          {#each toc as t (t.id)}
            <li class="lvl-{t.depth}"><a class:active={activeId === t.id} href={`#${t.id}`}>{t.text}</a></li>
          {/each}
        </ul>
      </details>
    {/if}
    <slot />
    <!-- mobile: doc nav accordion at the bottom (desktop uses the left rail) -->
    <details class="nav-accordion">
      <summary>{label}</summary>
      <ul>
        <li><a class:active={current === ''} href={base}>Overview</a></li>
      </ul>
      {#each nav as g (g.key)}
        {#if g.index}
          <a class="nav-group-title" class:active={g.index.slug === current} href={g.index.route}>{g.index.title}</a>
        {:else}
          <span class="nav-group-label">{g.label}</span>
        {/if}
        <NavTree nodes={g.nodes} {current} />
      {/each}
    </details>
    <!-- the doc pages' footer: prev and next in reading order, then a slim link row -->
    <footer class="doc-footer">
      {#if prev || next}
        <nav class="pager" aria-label="previous and next pages">
          {#if prev}<a class="pager-link pager-prev" href={prev.route}><span>Previous</span>{prev.title}</a>{/if}
          {#if next}<a class="pager-link pager-next" href={next.route}><span>Next</span>{next.title}</a>{/if}
        </nav>
      {/if}
      <div class="doc-footer-row">
        <span>© 2026 WikiBonsai</span>
        <a href={URL_MAIN}>WikiBonsai</a>
        <a href={`${URL_MAIN}${ROUTE_LORE}`}>Lore</a>
        <a href={`${URL_TEND}${ROUTE_HELP}`}>Help</a>
        <a href={URL_SOCIAL_GITHUB}>Source</a>
      </div>
    </footer>
  </main>

  <aside class="outline-rail" class:empty={toc.length === 0}>
    {#if toc.length}
      <div class="outline-title">On this page</div>
      <ul>
        {#each toc as t (t.id)}
          <li class="lvl-{t.depth}"><a class:active={activeId === t.id} href={`#${t.id}`}>{t.text}</a></li>
        {/each}
      </ul>
    {/if}
  </aside>
</div>

<style>
  .docs-shell { display: flex; align-items: flex-start; min-height: calc(100dvh - 10vh); }

  /* left: doc nav rail (desktop); sticks below the 10vh site header */
  .sidebar {
    flex: 0 0 15rem;
    position: sticky; top: 10vh; align-self: flex-start; height: calc(100dvh - 10vh); overflow-y: auto; overscroll-behavior: contain;
    padding: 2rem 1rem; border-right: 1px solid var(--border-subtle); background: var(--surface-card);
  }
  .brand { display: block; font-weight: 800; font-size: 1.1rem; color: var(--text-color); text-decoration: none; margin-bottom: 1.25rem; padding: 0 0.75rem; }
  .sidebar ul { list-style: none; margin: 0; padding: 0; }
  .nav-group { margin-top: 1.1rem; }
  .nav-group-label { display: block; padding: 0 0.75rem; margin-bottom: 0.35rem; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent-text-color); }
  .nav-group-title { display: block; padding: 0.35rem 0.75rem; margin-bottom: 0.15rem; border-left: 2px solid transparent; color: var(--text-color); text-decoration: none; font-size: 0.8rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }
  .nav-group-title:hover { color: var(--text-color); background: var(--surface-card-strong); }
  .nav-group-title.active { color: var(--link-color); border-left-color: var(--border-accent); }
  /* entry links render inside NavTree (which carries their styles); the Overview
     link reuses the same class so it matches, so the rule is global here */
  .sidebar :global(a.nav-link), .nav-accordion :global(a.nav-link) {
    display: block; padding: 0.3rem 0.75rem; border-radius: 0.4rem; border-left: 2px solid transparent;
    color: var(--accent-text-color); text-decoration: none; font-size: 0.92rem; line-height: 1.4;
  }
  .sidebar :global(a.nav-link:hover), .nav-accordion :global(a.nav-link:hover) { color: var(--text-color); background: var(--surface-card-strong); }
  .sidebar :global(a.nav-link.active), .nav-accordion :global(a.nav-link.active) { color: var(--link-color); border-left-color: var(--border-accent); font-weight: 600; }

  /* center: content */
  .doc-main { flex: 1 1 auto; min-width: 0; max-width: 46rem; margin: 0 auto; padding: 3rem 2.5rem 2rem; }

  /* the doc footer closes the article; the site footer stays off doc pages */
  .doc-footer { margin-top: 4rem; }
  .pager { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
  .pager-link {
    display: flex; flex-direction: column; gap: 0.2rem; padding: 0.8rem 1rem;
    border: 1px solid var(--border-subtle); border-radius: 0.6rem;
    color: var(--text-color); text-decoration: none; font-weight: 600;
  }
  .pager-link:hover { border-color: var(--border-accent); text-decoration: none; }
  .pager-link span { font-size: 0.75rem; font-weight: 400; color: var(--accent-text-color); }
  .pager-next { grid-column: 2; text-align: right; }
  .doc-footer-row {
    display: flex; flex-wrap: wrap; gap: 0.4rem 1.25rem; margin-top: 2.5rem; padding-top: 1rem;
    border-top: 1px solid var(--border-subtle); font-size: 0.8rem; color: var(--accent-text-color);
  }
  .doc-footer-row a { color: var(--accent-text-color); text-decoration: none; }
  .doc-footer-row a:hover { color: var(--text-color); }

  /* right: on-this-page outline rail (desktop) */
  .outline-rail {
    flex: 0 0 15rem;
    position: sticky; top: 10vh; align-self: flex-start; height: calc(100dvh - 10vh); overflow-y: auto; overscroll-behavior: contain;
    padding: 3rem 2.5rem 3rem 1.25rem;
  }
  .outline-rail.empty { visibility: hidden; }
  .outline-title { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent-text-color); margin-bottom: 0.75rem; }
  .outline-rail ul { list-style: none; margin: 0; padding: 0; border-left: 1px solid var(--border-subtle); }
  .outline-rail li.lvl-3 { padding-left: 0.85rem; }
  .outline-rail a {
    display: block; padding: 0.25rem 0.75rem; margin-left: -1px;
    border-left: 2px solid transparent; color: var(--accent-text-color);
    text-decoration: none; font-size: 0.85rem; line-height: 1.4;
  }
  .outline-rail a:hover { color: var(--text-color); }
  .outline-rail a.active { color: var(--link-color); border-left-color: var(--border-accent); font-weight: 600; }

  /* mobile accordions (doc nav + on this page) at top of content — hidden on desktop */
  .nav-accordion, .outline-accordion { display: none; border: 1px solid var(--border-subtle); border-radius: 0.5rem; }
  .outline-accordion { margin: 0 0 1.75rem; }        /* top of the page */
  .nav-accordion { margin: 2.5rem 0 0; }             /* bottom of the page */
  .nav-accordion summary, .outline-accordion summary { cursor: pointer; padding: 0.6rem 0.9rem; font-size: 0.8rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--accent-text-color); }
  .nav-accordion ul, .outline-accordion ul { list-style: none; margin: 0; padding: 0 0.5rem 0.6rem; }
  .outline-accordion li.lvl-3 { padding-left: 0.85rem; }
  .nav-accordion a, .outline-accordion a { display: block; padding: 0.3rem 0.75rem; color: var(--accent-text-color); text-decoration: none; font-size: 0.9rem; }
  .nav-accordion a.active, .outline-accordion a.active { color: var(--link-color); font-weight: 600; }

  /* prose (Docusaurus-like docs body) */
  .doc-main :global(h1) { font-size: 2.1rem; font-weight: 800; letter-spacing: -0.02em; margin: 0 0 1.25rem; color: var(--text-color); }
  .doc-main :global(h2) { font-size: 1.5rem; font-weight: 700; margin: 2.25rem 0 0.75rem; padding-bottom: 0.3rem; border-bottom: 1px solid var(--border-subtle); scroll-margin-top: 12vh; }
  .doc-main :global(h3) { font-size: 1.2rem; font-weight: 700; margin: 1.75rem 0 0.5rem; scroll-margin-top: 12vh; }
  .doc-main :global(p) { margin: 0 0 1.1rem; line-height: 1.7; color: var(--text-color); }
  .doc-main :global(ul), .doc-main :global(ol) { margin: 0 0 1.1rem; padding-left: 1.5rem; line-height: 1.7; }
  .doc-main :global(li) { margin: 0.3rem 0; }
  .doc-main :global(blockquote) { margin: 0 0 1.1rem; padding: 0.5rem 1rem; border-left: 3px solid var(--border-accent); background: var(--surface-card); color: var(--accent-text-color); }
  .doc-main :global(code) { font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 0.85em; background: var(--surface-card); padding: 0.15em 0.4em; border-radius: 0.3rem; }
  .doc-main :global(pre) { background: var(--surface-card); padding: 1rem 1.25rem; border-radius: 0.5rem; overflow-x: auto; margin: 0 0 1.1rem; }
  .doc-main :global(pre code) { background: none; padding: 0; }
  /* shiki dual-theme fences: light colors are inline; dark theme flips to the
     --shiki-dark custom props shiki emits on every token */
  :global(html[data-theme='dark'] .doc-main pre.shiki),
  :global(html[data-theme='dark'] .doc-main pre.shiki span) {
    color: var(--shiki-dark) !important;
    background-color: var(--shiki-dark-bg) !important;
    font-style: var(--shiki-dark-font-style) !important;
    font-weight: var(--shiki-dark-font-weight) !important;
    text-decoration: var(--shiki-dark-text-decoration) !important;
  }
  .doc-main :global(a) { color: var(--link-color); text-decoration: none; }
  .doc-main :global(a:hover) { text-decoration: underline; }
  .doc-main :global(a.wiki.link) { color: var(--link-color); border-bottom: 1px solid var(--border-accent); }
  .doc-main :global(a.wiki.link.invalid), .doc-main :global(.wiki.link.invalid) { color: var(--accent-text-color); opacity: 0.5; text-decoration: none; border-bottom: none; cursor: default; }
  .doc-main :global(a.x-mention) { color: var(--link-color); font-weight: 500; text-decoration: none; }
  .doc-main :global(table) { border-collapse: collapse; margin: 0 0 1.1rem; width: 100%; }
  .doc-main :global(th), .doc-main :global(td) { border: 1px solid var(--border-subtle); padding: 0.5rem 0.75rem; text-align: left; }

  /* quote-tweet embed card (thread wikilinks) */
  .doc-main :global(a.tweet-embed) { display: flex; gap: 0.6rem; align-items: center; margin: 0.75rem 0; padding: 0.6rem 0.8rem; border: 1px solid var(--border-subtle); border-radius: 0.9rem; text-decoration: none; color: var(--text-color); }
  .doc-main :global(a.tweet-embed:hover) { border-color: var(--border-accent); background: var(--surface-card); }
  .doc-main :global(.tweet-embed-avatar) { width: 2rem; height: 2rem; flex: none; background: center / contain no-repeat; background-image: url('/img/logo/wikibonsai-light.svg'); }
  :global(html[data-theme='dark'] .tweet-embed-avatar) { background-image: url('/img/logo/wikibonsai-dark.svg'); }
  .doc-main :global(.tweet-embed-body) { display: flex; flex-direction: column; min-width: 0; }
  .doc-main :global(.tweet-embed-meta) { font-size: 0.8rem; color: var(--accent-text-color); }
  .doc-main :global(.tweet-embed-meta b) { color: var(--text-color); }
  .doc-main :global(.tweet-embed-text) { font-weight: 600; }

  /* ---- responsive ----
     >=1200px : sidebar + content + outline (full 3-col)
     768-1199 : sidebar + content (outline -> accordion)
     <768px   : all accordions (matches the header hamburger) */
  @media (max-width: 1199px) {
    .outline-rail { display: none; }
    .outline-accordion { display: block; }
  }
  @media (max-width: 767px) {
    .docs-shell { display: block; }
    .sidebar { display: none; }
    .nav-accordion { display: block; }
    .doc-main { max-width: 46rem; width: auto; padding: 2rem 1.25rem 4rem; }
  }
</style>
