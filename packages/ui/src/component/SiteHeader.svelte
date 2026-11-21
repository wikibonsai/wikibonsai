<script context="module" lang="ts">
  export interface NavLink {
    label: string;
    href: string;
  }

  export interface Brand {
    label: string;
    href: string;
    // image url
    src: string;
  }
</script>

<script lang='ts'>
  // the sites' sticky navbar: the WikiBonsai logo (or a site's own brand), the nav links, an optional call
  // to action, and the theme toggle. below 768px the links fold into a hamburger
  // menu (which also carries the theme toggle).
  import Logo from '../element/Logo.svelte';
  import Theme from '../element/Theme.svelte';

  export let links: NavLink[];
  export let logoHref: string = '/';
  export let cta: NavLink | null = null;
  // a site's own brand in place of the WikiBonsai logo
  export let brand: Brand | null = null;

  let isMenuOpen: boolean = false;
  let navContainer: HTMLElement;

  function toggleMenu(): void {
    isMenuOpen = !isMenuOpen;
  }

  function closeMenu(): void {
    isMenuOpen = false;
  }

  function handleWindowClick(event: MouseEvent): void {
    if (isMenuOpen && !navContainer.contains(event.target as Node)) closeMenu();
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') closeMenu();
  }
</script>

<svelte:window on:click={handleWindowClick} on:keydown={handleKeydown} />

<header class="header" class:has-cta={cta !== null}>
  {#if brand}
    <a class="brand" href={brand.href}><img src={brand.src} alt="" width="32" height="32" /><span>{brand.label}</span></a>
  {:else}
    <Logo size={'small'} wTxt={false} href={logoHref}></Logo>
  {/if}
  <div class="nav-container" bind:this={navContainer}>
    <button class="hamburger" aria-label="Menu" aria-expanded={isMenuOpen} aria-controls="site-nav" on:click={toggleMenu}>
      <div class="line"></div>
      <div class="line"></div>
      <div class="line"></div>
    </button>
    <nav id="site-nav" class={isMenuOpen ? 'nav open' : 'nav'}>
      <div class="nav-items">
        <span class="theme-mobile"><Theme /></span>
        {#each links as link (link.href + link.label)}
          <a href={link.href} class="nav-link" on:click={closeMenu}>{link.label}</a>
        {/each}
      </div>
    </nav>
  </div>
  {#if cta}
    <a class="cta" href={cta.href}>{cta.label}</a>
  {/if}
  <span class="theme-desktop"><Theme /></span>
</header>

<style>
  .hamburger {
    display: block;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
  }

  .header {
    position: sticky;
    top: 0;
    z-index: var(--header-z);
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 10vh;
    padding: 1rem;
    border-bottom: 1px solid var(--border-subtle);
    background: color-mix(in srgb, var(--surface-card-strong) 82%, transparent);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
  }

  .line {
    width: 25px;
    height: 3px;
    margin: 4px 0;
    background-color: var(--text-color);
  }

  .nav {
    display: none;
  }

  .nav.open {
    position: absolute;
    top: 60px;
    right: 0;
    display: flex;
    flex-direction: column;
    padding: 1rem;
    border: 1px solid var(--border-subtle);
    border-radius: 0.75rem;
    background: var(--surface-card-strong);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    box-shadow: 0 12px 40px var(--shadow-accent-soft), inset 0 1px 0 var(--surface-inset-highlight);
  }

  .nav-container {
    flex-direction: column;
    margin-left: auto;
    padding: 0em 1em;
  }

  .theme-mobile {
    display: block;
  }

  .theme-desktop {
    display: none;
  }

  .nav-items {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    padding: 0.5rem;
    padding-bottom: 1rem;
  }

  .nav-link {
    color: var(--text-color);
    font-size: 1.0625rem;
  }

  .nav-link:hover {
    color: var(--hover-color);
  }

  .cta {
    order: -1;
    margin-left: auto;
    padding: 0.4rem 1rem;
    border-radius: 999px;
    background: linear-gradient(135deg, var(--btn-color) 0%, #0d5c56 100%);
    box-shadow: 0 4px 14px var(--shadow-accent-soft);
    color: white;
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
  }

  .cta:hover {
    background: var(--btn-color--hover);
    color: white;
  }

  .has-cta .nav-container {
    margin-left: 0;
    padding-right: 0;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--text-color);
    font-size: 1.4rem;
    font-weight: 600;
    text-decoration: none;
  }

  /* small: logo, cta, hamburger */
  .header > :global(.logo-container),
  .brand {
    order: -2;
  }

  @media (min-width: 768px) {
    .hamburger {
      display: none;
    }

    .header {
      flex-direction: row;
      justify-content: space-between;
    }

    .nav {
      display: flex;
      justify-content: space-between;
      width: 100%;
    }

    .nav-container {
      flex-grow: 1;
      align-items: center;
      justify-content: space-between;
      margin-left: 0;
    }

    .nav-items {
      flex-direction: row;
      padding: 0;
    }

    .cta {
      order: 0;
      margin: 0 1rem 0 0;
    }

    .theme-mobile {
      display: none;
    }

    .theme-desktop {
      display: block;
    }
  }
</style>
