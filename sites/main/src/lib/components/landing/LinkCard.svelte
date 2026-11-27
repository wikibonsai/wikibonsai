<script lang='ts'>
  // a card with a title that links out, a summary, and a row of small repo
  // links underneath. The slot renders above the summary (a code sample, a logo);
  // the footer slot renders last (custom link rows).
  import type { RepoLink } from './data';
  import { GITHUB_MARK } from './data';

  export let title: string;
  /** where the title links; '' leaves it plain text */
  export let href: string = '';
  export let summary: string = '';
  export let links: RepoLink[] = [];
  export let mono: boolean = false;
</script>

<article class="card">
  <h3 class="card-title" class:card-title-mono={mono}>
    {#if href}<a href={href}>{title}</a>{:else}{title}{/if}
  </h3>
  <slot />
  {#if summary}
    <p class="card-summary">{summary}</p>
  {/if}
  {#if links.length > 0}
    <ul class="card-links">
      {#each links as link}
        <li>
          {#if !link.href}
            <span class="repo-link repo-status">{link.label}</span>
          {:else if link.site}
            <span class="repo-pill">
              <a class="repo-link repo-pill-repo" href={link.href} title={`${link.label} on GitHub`}>
                <svg class="repo-mark" viewBox="0 0 98 96" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d={GITHUB_MARK} /></svg>
                {link.label}
              </a>
              <a class="repo-pill-site" href={link.site.href} title={link.site.label} aria-label={link.site.label}>
                <img src={link.site.imgSrc} alt="" />
              </a>
            </span>
          {:else}
            <a class="repo-link" href={link.href}>
              <svg class="repo-mark" viewBox="0 0 98 96" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d={GITHUB_MARK} /></svg>
              {link.label}
            </a>
          {/if}
          {#if link.note}
            <span class="repo-note">{link.note}</span>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
  <slot name="footer" />
</article>

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    min-width: 0;
    padding: 1.25rem;
    border: 1px solid var(--border-subtle);
    border-radius: 0.875rem;
    background: var(--surface-card);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.04);
    transition: border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
  }

  .card:hover {
    border-color: var(--border-accent);
    background: var(--surface-card-strong);
    box-shadow: 0 12px 40px var(--shadow-accent-soft);
  }

  .card-title {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.3;
  }

  .card-title-mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 1.05rem;
  }

  .card-title a {
    color: var(--text-color);
  }

  .card-title a:hover {
    color: var(--hover-color);
  }

  .card-summary {
    margin: 0;
    font-size: 0.95rem;
    line-height: 1.55;
    color: var(--accent-text-color);
  }

  /* pinned to the card's bottom, so pills line up across a row */
  .card-links {
    list-style: none;
    margin: auto 0 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 0.6rem;
  }

  .card-links li {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
  }

  .repo-link {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.2rem 0.6rem;
    border: 1px solid var(--border-subtle);
    border-radius: 999px;
    background: var(--surface-card-strong);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.78rem;
    white-space: nowrap;
    color: var(--text-color);
    transition: border-color 0.15s ease, color 0.15s ease;
  }

  .repo-link:hover {
    border-color: var(--border-accent);
    color: var(--hover-color);
  }

  /* a link with no href: a status, not a destination */
  .repo-status {
    opacity: 0.55;
    font-style: italic;
  }

  /* a two-part pill: the repo on the left, the thing itself on the right */
  .repo-pill {
    display: inline-flex;
    align-items: stretch;
    border: 1px solid var(--border-subtle);
    border-radius: 999px;
    background: var(--surface-card-strong);
    overflow: hidden;
    transition: border-color 0.15s ease;
  }

  .repo-pill:hover {
    border-color: var(--border-accent);
  }

  .repo-pill .repo-pill-repo {
    border: 0;
    border-radius: 0;
    background: transparent;
  }

  .repo-pill-site {
    display: inline-flex;
    align-items: center;
    padding: 0.2rem 0.55rem 0.2rem 0.45rem;
    border-left: 1px solid var(--border-subtle);
    transition: background 0.15s ease;
  }

  .repo-pill-repo:hover,
  .repo-pill-site:hover {
    background: var(--surface-card);
  }

  .repo-pill-site img {
    display: block;
    width: 1rem;
    height: 1rem;
    object-fit: contain;
    transition: transform 0.15s ease;
  }

  .repo-pill-site:hover img,
  .repo-pill-site:focus-visible img {
    transform: scale(1.3);
  }

  .repo-mark {
    width: 0.8rem;
    height: 0.8rem;
    fill: currentColor;
  }

  .repo-note {
    font-size: 0.72rem;
    color: var(--accent-text-color);
  }
</style>
