<script lang='ts'>
  import { onMount } from 'svelte';
  import { isDark, theme } from '../util/store';
  import ThemeMoonIcon from '../icons/ThemeMoonIcon.svelte';
  import ThemeSunIcon from '../icons/ThemeSunIcon.svelte';

  export let pin: boolean = false;

  $: if (typeof window !== 'undefined') { // wrapper to ensure this only runs client-side
    if ($isDark) {
      $theme = 'dark';
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      $theme = 'light';
      document.documentElement.setAttribute('data-theme', 'light');
    }
  }
  $: if (typeof window !== 'undefined') { // wrapper to ensure this only runs client-side
    const link: HTMLLinkElement = document.querySelector("[rel='icon']") || createFaviconLink();
    // an icon marked data-fixed in a site's app.html is the same in both themes
    if (link.dataset.fixed === undefined) link.href = favicon;
  }
  $: favicon          = `/favicon-${$theme}.png`;

  onMount(() => {
    const prefersDarkScheme: boolean = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const storedIsDark: string | null = localStorage.getItem('is-dark');
    $isDark = (storedIsDark !== null) ? (storedIsDark === 'true') : prefersDarkScheme;
  });

  function createFaviconLink(): HTMLLinkElement {
    const link: HTMLLinkElement = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
    return link;
  }

  function toggleTheme(): void {
    $isDark = !$isDark;
    localStorage.setItem('is-dark', String($isDark));
  }
</script>

<button id="colorsButton"
        class="colors-button img-btn {pin ? 'absolute-position' : 'flex-friendly'}"
        aria-label="Toggle theme"
        on:click={toggleTheme}>
  {#if $isDark}<ThemeMoonIcon />{:else}<ThemeSunIcon />{/if}
</button>

<style>
  .absolute-position {
    position: absolute;
    top: 20px;
    right: 20px;
  }

  .colors-button {
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: none;
    border: none;
    padding: 0;
    font-size: 1.3rem;                    /* sizes the 1em icon */
    line-height: 0;
    color: var(--accent-text-color);
    transition: color 0.2s ease;
  }

  .colors-button:hover { color: var(--hover-color); }

  .flex-friendly {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
  }
</style>
