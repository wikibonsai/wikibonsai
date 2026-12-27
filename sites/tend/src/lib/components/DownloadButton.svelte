<script lang='ts'>
  import { release } from '$lib/data/release';
  import type { Platform } from '$lib/data/release';
  import { ROUTE_DOWNLOAD } from '$lib/util/const';

  // the download page picks the installer; this button only leads there
  const platformNames: string = release.platforms.map((p: Platform): string => p.name).join(', ');
</script>

<div class="download">
  <a class="button" href={ROUTE_DOWNLOAD}>Download tendr</a>
  <p class="meta">
    v{release.version}
    · {platformNames}
    · <a href={release.notesUrl}>Release notes</a>
  </p>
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

  .meta {
    margin: 0;
    font-size: 0.85rem;
    color: var(--accent-text-color);
  }

  .meta a {
    color: var(--accent-text-color);
  }
</style>
