<script lang='ts'>
  // a markdown sample rendered as a small file card: a filename tab, hand
  // highlighted lines, and an optional caption under the code.
  import type { SyntaxLine } from './data';

  export let filename: string = '';
  export let caption: string = '';
  export let lines: SyntaxLine[];
  export let size: 'hero' | 'inline' = 'hero';
  /** drop the card frame, for a note nested inside another card */
  export let bare: boolean = false;
</script>

<figure class="note" class:note-inline={size === 'inline'} class:note-bare={bare}>
  {#if filename}
    <figcaption class="note-filename">
      <span class="note-dot" aria-hidden="true"></span>
      {filename}
    </figcaption>
  {/if}
  <pre class="note-code"><code>{#each lines as line}<span class="line">{#each line as token}<span class={`tok tok-${token.kind}`}>{token.text}</span>{/each}</span>{'\n'}{/each}</code></pre>
  {#if caption}
    <p class="note-caption">{caption}</p>
  {/if}
</figure>

<style>
  .note {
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
    display: flex;
    flex-direction: column;
  }

  .note-bare {
    border: 0;
    border-radius: 0;
    background: transparent;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    box-shadow: none;
  }

  .note-filename {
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

  .note-dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--leaf);
  }

  .note-code {
    flex: 1;
    margin: 0;
    padding: 0.9rem 1rem;
    overflow-x: auto;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.8rem;
    line-height: 1.6;
    color: var(--text-color);
    background: transparent;
  }

  .note-code code {
    display: block;
    padding: 0;
    border: 0;
    background: transparent;
    border-radius: 0;
  }

  .note-inline .note-code {
    padding: 0.7rem 0.9rem;
    font-size: 0.78rem;
  }

  .tok-sep,
  .tok-bullet {
    color: var(--accent-text-color);
    opacity: 0.8;
  }

  .tok-key {
    color: var(--btn-color);
  }

  .tok-value {
    color: var(--text-color);
  }

  .tok-reftype {
    color: var(--btn-color);
    font-style: italic;
  }

  .tok-wikiref {
    color: var(--link-color);
    font-weight: 600;
  }

  .tok-embed {
    color: var(--leaf);
    font-weight: 600;
  }

  .tok-text {
    color: var(--text-color);
  }

  .note-caption {
    margin: 0;
    padding: 0.5rem 0.9rem 0.65rem;
    font-size: 0.78rem;
    color: var(--accent-text-color);
    border-top: 1px solid var(--border-subtle);
  }

  @media (min-width: 768px) {
    .note-code {
      font-size: 0.85rem;
    }
  }
</style>
