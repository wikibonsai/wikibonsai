<script lang='ts'>
  import { URL_SOCIAL_GITHUB, URL_SOCIAL_SUBSTACK, URL_SOCIAL_X } from '../data/social';
  import { theme } from '../util/store';
  // icons ship with the package, so every site renders them without its own static copies
  import githubDark from '../img/social/github-mark-dark.svg';
  import githubLight from '../img/social/github-mark-light.svg';
  import substackDark from '../img/social/substack-dark.svg';
  import substackLight from '../img/social/substack-light.svg';
  import xDark from '../img/social/x-dark.png';
  import xLight from '../img/social/x-light.png';

  export let github: string = URL_SOCIAL_GITHUB;
  export let substack: string = URL_SOCIAL_SUBSTACK;
  export let x: string = URL_SOCIAL_X;

  $: logoGitHub = $theme === 'dark' ? githubDark : githubLight;
  $: logoSubstack = $theme === 'dark' ? substackDark : substackLight;
  $: logoX = $theme === 'dark' ? xDark : xLight;
</script>

<div class="social-bar-container">
  <div class="social-links">
    <a href={github} class="social-link img-btn" aria-label="GitHub">
      <img src={logoGitHub} class="social-icon" alt="GitHub">
    </a>
    <a href={substack} class="social-link img-btn" aria-label="Substack">
      <img src={logoSubstack} class="social-icon" alt="Substack">
    </a>
    <a href={x} class="social-link img-btn" aria-label="X">
      <img src={logoX} class="social-icon" alt="X">
    </a>
  </div>
</div>

<style>
  .social-bar-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 1rem;
  }

  .social-icon {
    height: 20px;
    width: 20px;
  }

  .social-link {
    display: flex;
    justify-content: center;
    align-items: center;
    margin: 0.5rem 0;
  }

  .social-link img {
    height: 20px;
    width: 20px;
  }

  .social-links {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 1rem;
  }
</style>
