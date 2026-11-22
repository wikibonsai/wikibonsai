<script context="module" lang="ts">
  /** one button in the row */
  export interface CtaButton {
    label: string;
    href: string;
    /** a short line under the label, inside the button */
    summary?: string;
  }
</script>

<script lang='ts'>
  // a row of call-to-action buttons. The first `primary` entries are filled;
  // the rest are outlined. A button with a summary shows it under its label.
  export let buttons: CtaButton[];
  export let primary: number = 1;
  export let align: 'center' | 'start' = 'center';
</script>

<nav class="cta-row" class:cta-row-start={align === 'start'} aria-label="calls to action">
  {#each buttons as button, i}
    <a class="cta" class:cta-primary={i < primary} class:cta-described={!!button.summary} href={button.href}>
      {#if button.summary}
        <span class="cta-label">{button.label}</span>
        <span class="cta-summary">{button.summary}</span>
      {:else}
        {button.label}
      {/if}
    </a>
  {/each}
</nav>

<style>
  .cta-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.6rem;
  }

  .cta-row-start {
    justify-content: flex-start;
  }

  .cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 2.6rem;
    padding: 0.5rem 1.15rem;
    border-radius: 0.75rem;
    border: 1px solid var(--border-accent);
    background: var(--surface-card);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    color: var(--text-color);
    font-size: 0.95rem;
    font-weight: 600;
    letter-spacing: 0.01em;
    white-space: nowrap;
    transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s ease, border-color 0.2s ease;
  }

  /* a described button: label over summary, wrapping to a fixed width */
  .cta-described {
    flex-direction: column;
    justify-content: flex-start;
    gap: 0.2rem;
    width: 14rem;
    padding: 0.75rem 1rem;
    white-space: normal;
    text-align: center;
  }

  .cta-summary {
    font-size: 0.8rem;
    font-weight: 400;
    line-height: 1.4;
    letter-spacing: 0;
    color: var(--accent-text-color);
  }

  .cta:hover {
    transform: translateY(-1px);
    border-color: var(--btn-color);
    box-shadow: 0 8px 26px var(--shadow-accent-soft);
    color: var(--text-color);
  }

  .cta-primary {
    background: linear-gradient(135deg, var(--btn-color) 0%, #0d5c56 100%);
    color: #fff;
    box-shadow: 0 4px 18px var(--shadow-accent-mid);
  }

  .cta-primary:hover {
    background: linear-gradient(135deg, var(--btn-color--hover) 0%, var(--btn-color) 100%);
    color: #fff;
  }
</style>
