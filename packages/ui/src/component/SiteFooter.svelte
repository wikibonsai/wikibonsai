<script context="module" lang="ts">
  import type { NavLink } from './SiteHeader.svelte';

  interface FooterColumn {
    title: string;
    links: NavLink[];
  }

  // (`yarn dev` at the repo root points this at the local tend dev server)
  const URL_TEND: string = import.meta.env.VITE_URL_TEND ?? 'https://tend.wikibonsai.io';

  // the WikiBonsai columns, the same on every site
  const WIKIBONSAI_COLUMNS: FooterColumn[] = [
    {
      title: 'tendr',
      links: [
        { label: 'App', href: `${URL_TEND}/#app` },
        { label: 'CLI', href: `${URL_TEND}/#cli` },
        { label: 'Download', href: `${URL_TEND}/download` },
        { label: 'GitHub', href: 'https://github.com/wikibonsai/tendr-app' },
      ],
    },
    { title: 'How To', links: [{ label: 'Get Started', href: 'https://github.com/wikibonsai/wikibonsai/tree/main/docs/USE.md' }] },
    {
      title: 'About',
      links: [
        { label: 'Philosophy', href: 'https://github.com/wikibonsai/wikibonsai/tree/main/docs/PHILOSOPHY.md' },
        { label: 'Design', href: 'https://github.com/wikibonsai/wikibonsai/tree/main/docs/DESIGN.md' },
        { label: 'Influences', href: 'https://github.com/wikibonsai/wikibonsai/tree/main/docs/CITE.md' },
      ],
    },
  ];
</script>

<script lang='ts'>
  // the sites' footer, identical on every site: the WikiBonsai logo and social bar,
  // the WikiBonsai link columns, and the copyright line
  import Logo from '../element/Logo.svelte';
  import SocialBar from './SocialBar.svelte';

  export let logoHref: string = '/';
  export let copyright: string = '© 2026 WikiBonsai';
</script>

<footer class="footer">
  <div class="footer-content">
    <div class="footer-column">
      <Logo size={'small'} wTxt={true} href={logoHref}></Logo>
      <SocialBar></SocialBar>
    </div>
    <div class="footer-column links">
      {#each WIKIBONSAI_COLUMNS as column (column.title)}
        <div class="footer-column">
          <span class="footer-title">{column.title}</span>
          {#each column.links as link (link.href + link.label)}
            <a href={link.href}>{link.label}</a>
          {/each}
        </div>
      {/each}
    </div>
  </div>
  <div class="copyright">
    {copyright}
  </div>
</footer>

<style>
  .copyright {
    width: 100%;
    color: var(--accent-text-color);
    font-size: 0.75rem;
    text-align: center;
  }

  .footer {
    z-index: var(--footer-z);
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    padding: 1rem 0;
    border-top: 1px solid var(--border-subtle);
    background: color-mix(in srgb, var(--surface-card-strong) 75%, transparent);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
  }

  .footer-column {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 1rem;
    padding: 1rem 1.5rem;
  }

  .footer-column a {
    margin-bottom: 0;
    padding: 0.25rem 0;
    color: var(--text-color);
    text-decoration: none;
  }

  .footer-column a:hover {
    color: var(--hover-color);
  }

  /* small: stack the logo at the bottom */
  .footer-content {
    display: flex;
    flex-direction: column-reverse;
    align-items: center;
    justify-content: center;
    width: 100%;
  }

  .footer-title {
    margin-bottom: 0.5rem;
    color: var(--accent-text-color);
    font-weight: 600;
  }

  @media (min-width: 768px) {
    .copyright {
      justify-content: start;
      padding: 0 4rem;
      text-align: left;
    }

    .footer {
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
      padding: 2rem 0;
    }

    .footer-column {
      align-items: flex-start;
      margin-bottom: 0;
    }

    .footer-content {
      flex-direction: row;
      justify-content: space-between;
      align-items: flex-start;
      padding: 0 2rem;
    }

    .links {
      flex-direction: row;
      justify-content: flex-end;
      width: 50%;
    }
  }
</style>
