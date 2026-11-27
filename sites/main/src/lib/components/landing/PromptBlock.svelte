<script lang='ts'>
  // a prompt to paste into an agent, with a copy button. Lines that are not
  // ready show greyed and stay out of the copy. A failed copy says so on the
  // button, so the reader knows to select the text by hand.
  import type { PromptLine } from './data';

  export let lines: PromptLine[];

  $: copyText = lines.filter((line: PromptLine): boolean => line.ready).map((line: PromptLine): string => line.text).join('\n');

  type CopyState = 'idle' | 'copied' | 'failed';
  let state: CopyState = 'idle';

  const LABELS: Record<CopyState, string> = { idle: 'Copy', copied: 'Copied', failed: 'Copy failed' };

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(copyText);
      state = 'copied';
    } catch (e) {
      console.error('prompt copy failed:', e);
      state = 'failed';
    }
  }

  function reset(): void {
    state = 'idle';
  }
</script>

<figure class="prompt">
  <figcaption class="prompt-label">Prompt</figcaption>
  {#each lines as line}
    <p class="prompt-text" class:prompt-soon={!line.ready}>
      {line.text}
      {#if !line.ready}<span class="soon-tag">coming soon</span>{/if}
    </p>
  {/each}
  <button class="prompt-copy" type="button" on:click={copy} on:mouseleave={reset}>
    {LABELS[state]}
  </button>
</figure>

<style>
  .prompt {
    position: relative;
    margin: 0;
    padding: 1rem 1.25rem;
    max-width: 46rem;
    border: 1px solid var(--border-subtle);
    border-left: 3px solid var(--link-color);
    border-radius: 0.875rem;
    background: var(--surface-card);
  }

  .prompt-label {
    margin: 0 0 0.4rem;
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--link-color);
  }

  .prompt-text {
    margin: 0;
    padding-right: 5.5rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.9rem;
    line-height: 1.6;
    color: var(--text-color);
  }

  .prompt-text + .prompt-text {
    margin-top: 0.6rem;
  }

  .prompt-soon {
    opacity: 0.5;
  }

  .soon-tag {
    margin-left: 0.25rem;
    padding: 0.05rem 0.45rem;
    border: 1px solid var(--border-subtle);
    border-radius: 999px;
    font-family: system-ui, sans-serif;
    font-size: 0.7rem;
    font-style: italic;
    white-space: nowrap;
  }

  .prompt-copy {
    position: absolute;
    top: 0.75rem;
    right: 0.75rem;
    padding: 0.2rem 0.6rem;
    border: 1px solid var(--border-subtle);
    border-radius: 999px;
    background: var(--surface-card-strong);
    font-size: 0.75rem;
    color: var(--text-color);
    cursor: pointer;
    transition: border-color 0.15s ease, color 0.15s ease;
  }

  .prompt-copy:hover {
    border-color: var(--border-accent);
    color: var(--hover-color);
  }

  @media (max-width: 480px) {
    .prompt-text {
      padding-right: 0;
    }

    .prompt-copy {
      position: static;
      margin-top: 0.75rem;
    }
  }
</style>
