<script lang='ts'>
  import { onMount } from 'svelte';
  import { detectOS, downloadHref, release } from '$lib/data/release';
  import type { OS, Platform } from '$lib/data/release';
  import { ROUTE_DOWNLOAD } from '$lib/util/const';

  let platform: Platform | null = null;

  onMount(() => {
    const os: OS | null = detectOS(navigator.userAgent);
    platform = release.platforms.find((p: Platform) => p.os === os) ?? null;
  });
</script>

<div class="download">
  {#if platform && platform.installers.length > 0}
    <a class="button" href={downloadHref(platform.installers[0])}>Download for {platform.name}</a>
    <p class="meta">
      {release.version ? `v${release.version}` : ''}
      {#if release.notesUrl}· <a href={release.notesUrl}>Release notes</a>{/if}
      · <a href={ROUTE_DOWNLOAD}>Other platforms</a>
    </p>
  {:else}
    <span class="button disabled" aria-disabled="true">
      {platform ? `tendr for ${platform.name}: coming soon` : 'tendr app: coming soon'}
    </span>
    <p class="meta"><a href={ROUTE_DOWNLOAD}>All platforms</a></p>
  {/if}
</div>

<style>
  .download {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }

  .button {
    display: inline-block;
    padding: 0.9rem 1.9rem;
    border: 1px solid var(--border-accent);
    border-radius: 999px;
    background: linear-gradient(135deg, var(--btn-color) 0%, #0d5c56 100%);
    color: white;
    font-size: 1.05rem;
    font-weight: 600;
    text-decoration: none;
    box-shadow: 0 6px 24px var(--shadow-accent-mid);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  .button:hover {
    transform: translateY(-1px);
    box-shadow: 0 10px 30px var(--shadow-accent-mid);
  }

  .button.disabled {
    background: var(--surface-card-strong);
    color: var(--accent-text-color);
    border: 1px dashed var(--border-accent);
    box-shadow: none;
    cursor: default;
    transform: none;
  }

  .meta {
    margin: 0;
    font-size: 0.85rem;
    color: var(--accent-text-color);
  }

  .meta a {
    color: var(--accent-text-color);
  }
</style>
