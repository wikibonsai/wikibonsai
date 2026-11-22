<script lang='ts'>
  // a sample note shown twice side by side: its markdown source on the left,
  // and on the right the page a renderer draws from it (attribute box, linked
  // prose, embedded note).
  import type { SyntaxSample } from './data';
  import { SAMPLE_EMBED, SAMPLE_NOTE_ATTRS } from './data';
  import SyntaxNote from './SyntaxNote.svelte';

  export let sample: SyntaxSample;
</script>

<figure class="split">
  <figcaption class="split-filename">
    <span class="split-dot" aria-hidden="true"></span>
    {sample.filename}
    <span class="split-modes"><span>source</span><span>rendered</span></span>
  </figcaption>
  <div class="split-panes">
    <div class="split-pane split-source">
      <SyntaxNote lines={sample.lines} bare={true} />
    </div>
    <div class="split-pane split-rendered">
      <h4 class="r-title">active reading</h4>
      <dl class="r-attrs">
        {#each SAMPLE_NOTE_ATTRS as attr}
          <dt>{attr.key}</dt>
          <dd>{#if attr.ref}<span class="r-link">{attr.value}</span>{:else}{attr.value}{/if}</dd>
        {/each}
      </dl>
      <p class="r-prose">
        Reading well takes effort. It is closer to <span class="r-link">aided-discovery</span> than to skimming a feed.
      </p>
      <div class="r-embed">
        <span class="r-embed-title">{SAMPLE_EMBED.title}</span>
        <span class="r-embed-text">{SAMPLE_EMBED.text}</span>
      </div>
    </div>
  </div>
  {#if sample.caption}
    <p class="split-caption">{sample.caption}</p>
  {/if}
</figure>

<style>
  .split {
    display: flex;
    flex-direction: column;
    margin: 0;
    min-width: 0;
    text-align: left;
    border: 1px solid var(--border-subtle);
    border-radius: 0.875rem;
    background: var(--surface-card-strong);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.06);
    overflow: hidden;
  }

  .split-filename {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.9rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.75rem;
    letter-spacing: 0.02em;
    color: var(--accent-text-color);
    border-bottom: 1px solid var(--border-subtle);
  }

  .split-dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--leaf);
  }

  .split-modes {
    display: none;
    margin-left: auto;
    gap: 0.75rem;
    opacity: 0.75;
  }

  .split-panes {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  .split-pane {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  /* the source pane is half width: long lines wrap instead of scrolling */
  .split-source :global(.note-code) {
    overflow-x: visible;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .split-rendered {
    gap: 0.6rem;
    padding: 0.9rem 1rem;
    border-top: 1px solid var(--border-subtle);
    font-size: 0.85rem;
    line-height: 1.5;
    color: var(--text-color);
  }

  .r-title {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 700;
  }

  .r-attrs {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 0.2rem 0.75rem;
    margin: 0;
    padding: 0.5rem 0.7rem;
    border: 1px solid var(--border-subtle);
    border-radius: 0.5rem;
    font-size: 0.78rem;
  }

  .r-attrs dt {
    color: var(--btn-color);
  }

  .r-attrs dd {
    margin: 0;
  }

  .r-prose {
    margin: 0;
  }

  .r-link {
    color: var(--link-color);
    font-weight: 600;
    text-decoration: underline;
    text-decoration-style: dotted;
    text-underline-offset: 0.2em;
  }

  .r-embed {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    padding: 0.45rem 0.7rem;
    border-left: 3px solid var(--leaf);
    border-radius: 0.25rem;
    background: var(--surface-card);
    font-size: 0.78rem;
  }

  .r-embed-title {
    font-weight: 600;
    color: var(--accent-text-color);
  }

  .split-caption {
    margin: 0;
    padding: 0.5rem 0.9rem 0.65rem;
    font-size: 0.78rem;
    color: var(--accent-text-color);
    border-top: 1px solid var(--border-subtle);
  }

  @media (min-width: 640px) {
    .split-modes {
      display: inline-flex;
    }

    .split-panes {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .split-rendered {
      border-top: 0;
      border-left: 1px solid var(--border-subtle);
    }
  }
</style>
