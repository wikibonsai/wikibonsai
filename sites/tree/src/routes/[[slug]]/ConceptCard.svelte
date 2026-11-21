<script lang="ts">
  import type { ConceptLink } from '$lib/util/encyclopedia';
  import { DEFAULT_ENCYCLOPEDIA_ID, coverage, wikipediaToken } from '$lib/util/encyclopedia';
  import { createEventDispatcher } from 'svelte';
  import { openPopover } from './popover';
  import Loader from '$lib/components/element/Loader.svelte';

  export let boundEncyclopediaId: string | undefined = undefined;

  interface ConceptSummary {
    extract: string;
    description: string;
    thumbnail: string;
  }

  // `close`: the card was dismissed (its X, Esc, or a click outside it)
  const dispatch = createEventDispatcher<{ close: null }>();

  let isVisible: boolean = false;
  let isLoading: boolean = false;
  let displayTitle: string = '';
  let summary: ConceptSummary | null = null;
  let summaryError: string = '';
  let links: ConceptLink[] = [];

  // yield to the other popover (see ./popover)
  $: if (isVisible && $openPopover !== 'concept') { isVisible = false; }

  function handleLinkClick(event: MouseEvent): void {
    const link: HTMLAnchorElement | null = (event.target as HTMLElement).closest('a');
    // a click outside the card closes it, but not one inside an element that handles its own (the map)
    if (!link) {
      if (isVisible && (event.target as HTMLElement).closest('[data-popover-keep]') === null) { closeCard(); }
      return;
    }
    const token: string | undefined = wikipediaToken(link.href);
    if (token === undefined) { return; }
    event.preventDefault();
    openCard(token).catch((err: Error): void => {
      isLoading = false;
      summaryError = err.message;
    });
  }

  async function openCard(token: string): Promise<void> {
    displayTitle = decodeURIComponent(token).replace(/_/g, ' ');
    links = coverage(token, boundEncyclopediaId);
    summary = null;
    summaryError = '';
    $openPopover = 'concept';
    isVisible = true;
    isLoading = true;
    const res: Response = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${token}`);
    if (!res.ok) {
      throw new Error(`summary unavailable (${res.status})`);
    }
    const data: Record<string, any> = await res.json();
    summary = {
      extract: data.extract ?? '',
      description: data.description ?? '',
      thumbnail: data.thumbnail?.source ?? '',
    };
    isLoading = false;
  }

  export function closeCard(): void {
    if (isVisible) { dispatch('close', null); }
    isVisible = false;
    if ($openPopover === 'concept') { $openPopover = null; }
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') { closeCard(); }
  }
</script>

<svelte:window on:click={handleLinkClick} />

{#if isVisible}
  <!-- stopPropagation keeps in-card link clicks (chips) out of the window handler -->
  <div class="concept-card"
       role="dialog"
       aria-label="concept card"
       tabindex="-1"
       on:click|stopPropagation
       on:keydown={handleKeydown}>
    <div class="card-header invext">
      <button class="modal-close" on:click={closeCard}>
        <svg class="btn-close" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18">
          <path d="M16.292 2.292l-1.584-1.584-6.708 6.708-6.708-6.708-1.584 1.584 6.708 6.708-6.708 6.708 1.584 1.584 6.708-6.708 6.708 6.708 1.584-1.584-6.708-6.708z"></path>
        </svg>
      </button>
      <span class="chips">
        {#each links as conceptLink (conceptLink.encyclopedia.id)}
          <a class="chip"
             class:bound={conceptLink.encyclopedia.id === boundEncyclopediaId}
             href={conceptLink.url}
             target="_blank"
             rel="noopener"
             title={conceptLink.encyclopedia.mapped ? conceptLink.encyclopedia.label : `${conceptLink.encyclopedia.label} (coverage unverified)`}>
            {#if conceptLink.encyclopedia.mapped}<i class="cvg-dot" style:background-color={conceptLink.encyclopedia.dot}></i>{/if}
            {conceptLink.encyclopedia.short}
          </a>
        {/each}
      </span>
    </div>
    <div class="card-body">
      <span class="title">{displayTitle}</span>
      {#if isLoading}
        <span class="card-loader"><Loader /></span>
      {:else if summaryError}
        <p class="summary-error">{summaryError}</p>
      {:else if summary}
        {#if summary.thumbnail}
          <img class="thumb" src={summary.thumbnail} alt={displayTitle} />
        {/if}
        {#if summary.description}
          <p class="description">{summary.description}</p>
        {/if}
        <p class="extract">{summary.extract}</p>
      {/if}
      <!-- wikipedia-led coverage needs no cta: the summary above is already wikipedia's -->
      {#if links.length > 0 && links[0].encyclopedia.id !== DEFAULT_ENCYCLOPEDIA_ID}
        <a class="continue" href={links[0].url} target="_blank" rel="noopener">
          Continue reading at {links[0].encyclopedia.label} ↗
        </a>
      {/if}
    </div>
  </div>
{/if}

<style>
  .concept-card {
    position: fixed;
    z-index: var(--popover-z);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    background-color: var(--box-background);
    border-radius: 10px;
    padding: 10px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
    display: flex;
    flex-direction: column;
    /* small */
    bottom: 10px;
    left: 10px;
    width: 95%;
    max-height: 70vh;
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 10px;
  }

  .card-body {
    overflow-y: auto;
    padding: 0 5px 5px 5px;
  }

  .card-loader {
    display: block;
    text-align: center;
    padding: 1rem;
  }

  .chip {
    align-items: center;
    border: 1px solid color-mix(in srgb, var(--text-color) 25%, transparent);
    border-radius: 10px;
    color: var(--text-color);
    display: inline-flex;
    font-size: 0.7rem;
    gap: 3px;
    padding: 0.15rem 0.45rem;
    text-decoration: none;
    white-space: nowrap;
  }

  .chip:hover {
    color: var(--accent-text-color);
    border-color: var(--accent-text-color);
  }

  .chip.bound {
    border-color: var(--external-link-color);
    color: var(--external-link-color);
    font-weight: bold;
  }

  .chips {
    display: flex;
    flex-grow: 1;
    flex-wrap: wrap;
    gap: 0.3rem;
    justify-content: flex-end;
  }

  .continue {
    color: var(--external-link-color);
    display: inline-block;
    font-size: 0.85rem;
    margin-top: 0.75rem;
  }

  .description {
    color: var(--accent-text-color);
    font-size: 0.8rem;
    font-style: italic;
    margin: 0.25rem 0;
  }

  .extract {
    font-size: 0.9rem;
    line-height: 1.4;
    margin: 0.5rem 0 0 0;
  }

  .summary-error {
    color: var(--accent-text-color);
    font-size: 0.85rem;
    font-style: italic;
  }

  .thumb {
    border-radius: 6px;
    float: right;
    margin: 0 0 0.5rem 0.75rem;
    max-height: 96px;
    max-width: 96px;
  }

  .title {
    font-size: 1.1rem;
    font-weight: bold;
  }

  @media (min-width: 768px) {

    .concept-card {
      width: 26rem;
      max-height: 85vh;
    }
  }
</style>
