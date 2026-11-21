<script lang='ts'>
  // the Info modal (tendr-app components/widget/AbtModal.svelte on element/Modal.svelte):
  // logo, app name, version, the project link, and three outbound links
  import { APP_ICONS } from '$lib/data/app-icons';

  export let onclose: () => void;

  const APP_NAME: string = 'tendr-app';
  const APP_VERSION: string = '0.0.1';
  const URL_SITE_WIKIBONSAI: string = 'https://wikibonsai.io';
  const URL_DOCS_WIKIBONSAI: string = 'https://wikibonsai.io/docs';
  const URL_REPO_WIKIBONSAI: string = 'https://github.com/wikibonsai/wikibonsai';
  const URL_REPO_TRANSPLANT_STARTERS: string = 'https://github.com/wikibonsai/transplant-starters';
</script>

<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
<div class="modal-backdrop" on:click={onclose}></div>
<div class="modal-shell" role="dialog" aria-label="About tendr">
  <div class="modal-lane">
    <button class="close-x" on:click={onclose} aria-label="Close">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 18 18" aria-hidden="true"><path fill="currentColor" d="M16.292 2.292l-1.584-1.584-6.708 6.708-6.708-6.708-1.584 1.584 6.708 6.708-6.708 6.708 1.584 1.584 6.708-6.708 6.708 6.708 1.584-1.584-6.708-6.708z"></path></svg>
    </button>
  </div>
  <div class="abt">
    <img class="abt-logo" src="/img/tendr.svg" alt="tendr logo" />
    <p class="abt-name">{APP_NAME}</p>
    <span class="abt-version demo-off" aria-disabled="true" title="copy version (not in this demo)">v{APP_VERSION}</span>
    <a class="abt-project" href={URL_SITE_WIKIBONSAI}>a WikiBonsai project</a>
    <div class="abt-links">
      <a class="abt-link" href={URL_DOCS_WIKIBONSAI}>
        <span class="abt-link-icon" aria-hidden="true">{@html APP_ICONS.preview}</span>
        <span>Help &amp; docs</span>
        <span class="abt-link-ext" aria-hidden="true">↗</span>
      </a>
      <a class="abt-link" href={URL_REPO_WIKIBONSAI}>
        <span class="abt-link-icon" aria-hidden="true">{@html APP_ICONS.github}</span>
        <span>GitHub</span>
        <span class="abt-link-ext" aria-hidden="true">↗</span>
      </a>
      <a class="abt-link" href={URL_REPO_TRANSPLANT_STARTERS}>
        <span class="abt-link-icon" aria-hidden="true">{@html APP_ICONS.sprout}</span>
        <span>Starter gardens</span>
        <span class="abt-link-ext" aria-hidden="true">↗</span>
      </a>
    </div>
  </div>
</div>

<style>
  .modal-backdrop {
    position: absolute;
    inset: 0;
    z-index: 5;
    background-color: rgba(0, 0, 0, 0.3);
  }

  .modal-shell {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 6;
    width: 28rem;
    max-width: 92%;
    max-height: 86%;
    overflow: hidden;
    padding: 2rem;
    border: 1px solid var(--wb-accent-color-light);
    border-radius: 8px;
    background-color: var(--wb-background-color);
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.35);
    transform: translate(-50%, -50%);
  }

  .modal-lane {
    position: absolute;
    top: 0.75rem;
    left: 0.75rem;
    display: flex;
  }

  .close-x {
    display: inline-flex;
    padding: 0;
    border: none;
    background: transparent;
    color: var(--wb-accent-text-color);
    cursor: pointer;
  }

  .close-x:hover {
    color: var(--wb-text-color);
  }

  .abt {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }

  .abt-logo {
    width: 64px;
    height: 64px;
  }

  .abt-name {
    margin: 0.25rem 0 0;
    font-size: 1.25rem;
    font-weight: 700;
  }

  .abt-version,
  .abt-project {
    color: var(--wb-accent-text-color);
    font-size: 0.85rem;
    text-decoration: none;
  }

  .abt-project:hover {
    color: var(--wb-text-color);
  }

  .abt-links {
    display: flex;
    flex-direction: column;
    align-self: stretch;
    gap: 2px;
    margin-top: 1rem;
  }

  .abt-link {
    display: flex;
    align-items: center;
    gap: 0.6em;
    padding: 0.45em 0.75em;
    border-radius: 6px;
    color: var(--wb-text-color);
    text-decoration: none;
  }

  .abt-link:hover {
    background: var(--wb-accent-color-light);
  }

  .abt-link-icon {
    display: inline-flex;
    color: var(--wb-accent-text-color);
    font-size: 1.05em;
  }

  .abt-link-ext {
    margin-left: auto;
    color: var(--wb-accent-text-color);
    font-size: 0.85em;
  }
</style>
