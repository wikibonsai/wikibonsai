<script lang='ts'>
  import Logo from '../element/Logo.svelte';
  import Theme from '../element/Theme.svelte';
  import SiteFooter from './SiteFooter.svelte';

  // placeholder page for a wikibonsai.io subdomain whose site is not built yet
  export let name: string;
  export let tagline: string;
  export let rootUrl: string;
  // where the project lives today, if it already exists elsewhere
  export let linkUrl: string | undefined = undefined;
  export let linkText: string | undefined = undefined;
</script>

<Theme pin={true}></Theme>
<div class="page">
  <main class="coming-soon">
    <Logo href={rootUrl} size="large"></Logo>
    <h1>{name}</h1>
    <p class="tagline">{tagline}</p>
    <p class="status">coming soon</p>
    {#if linkUrl}
      <a class="link" href={linkUrl}>{linkText ?? linkUrl}</a>
    {/if}
    <a class="link" href={rootUrl}>wikibonsai.io</a>
  </main>
  <SiteFooter logoHref={rootUrl}></SiteFooter>
</div>

<style>
  /* one screen: the placeholder fills it and the footer sits at its bottom */
  .page {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    min-height: 100dvh;
  }

  .coming-soon {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 0 1rem;
    text-align: center;
    color: var(--text-color);
  }

  h1 {
    margin: 0.5rem 0 0;
  }

  .tagline {
    margin: 0;
    max-width: 32rem;
  }

  .status {
    margin: 0.5rem 0;
    font-family: 'Caveat', cursive;
    font-size: 1.5rem;
    color: var(--accent-text-color);
  }

  .link {
    color: var(--btn-color);
  }

  .link:hover {
    color: var(--btn-color--hover);
  }
</style>
