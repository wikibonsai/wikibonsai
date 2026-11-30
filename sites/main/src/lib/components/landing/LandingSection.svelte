<script lang='ts'>
  // a landing section: a small kicker line, the heading, the description in the
  // `lede` slot, and the section body in the default slot. `id` is the in-page anchor target.
  // The `side` slot sets content beside the header, and `sideLayout` says how:
  // a `figure` is narrower and centered against the header on wide screens;
  // a `column` is as wide as the lede and starts level with it on wide screens.
  // Below the wide breakpoint the side stacks under the header, and the body always follows full width.
  export let id: string;
  export let kicker: string = '';
  export let title: string;
  export let sideLayout: 'figure' | 'column' = 'figure';
</script>

<section
  {id}
  class="landing-section"
  class:side-figure={$$slots.side && sideLayout === 'figure'}
  class:side-column={$$slots.side && sideLayout === 'column'}
  aria-labelledby={`${id}-title`}>
  <header class="section-head">
    {#if kicker}
      <p class="kicker">{kicker}</p>
    {/if}
    <h2 id={`${id}-title`} class="section-title">
      <span class="section-accent" aria-hidden="true">⟩</span>
      <span>{title}</span>
    </h2>
    {#if $$slots.lede}
      <div class="section-lede">
        <slot name="lede" />
      </div>
    {/if}
  </header>
  {#if $$slots.side}
    <div class="section-side">
      <slot name="side" />
    </div>
  {/if}
  {#if $$slots.default}
    <div class="section-body">
      <slot />
    </div>
  {/if}
</section>

<style>
  .landing-section {
    padding: 2.5rem 0;
    border-top: 1px solid var(--border-subtle);
  }

  .section-head {
    max-width: 46rem;
  }

  .kicker {
    margin: 0 0 0.5rem;
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--link-color);
  }

  .section-title {
    margin: 0 0 0.75rem;
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    font-size: 1.6rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.2;
    color: var(--text-color);
  }

  .section-accent {
    color: var(--link-color);
    font-weight: 700;
    user-select: none;
  }

  /* the body sits under the header; after a side, the body's own content sets the gap */
  .section-head + .section-body {
    margin-top: 1.5rem;
  }

  /* figure side: a grid of header and figure, the figure centered */

  .side-figure {
    display: grid;
    gap: 2rem;
  }

  .side-figure .section-side {
    justify-self: center;
  }

  /* column side: the title keeps the body gap above the lede, which reads as body text here */
  .side-column .section-title {
    margin-bottom: 1.5rem;
  }

  /* stacked, the side column sits a paragraph gap below the lede */
  .side-column .section-side {
    margin-top: 1.5rem;
  }

  @media (min-width: 768px) {
    .landing-section {
      padding: 4rem 0;
    }

    .section-title {
      font-size: 2rem;
    }
  }

  @media (min-width: 1024px) {
    .side-figure {
      grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
      column-gap: 3rem;
      align-items: center;
    }

    /* kicker and title span both columns; the lede and the side share the row below */
    .side-column {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      column-gap: 3rem;
      align-items: start;
    }

    .side-column .section-head {
      display: contents;
    }

    .side-column .kicker,
    .side-column .section-title {
      grid-column: 1 / -1;
    }

    /* the side column starts level with the lede, so it and its first block drop the top margins they keep when stacked */
    .side-column .section-side,
    .side-column .section-side > :global(:first-child) {
      margin-top: 0;
    }

    .section-body {
      grid-column: 1 / -1;
    }
  }
</style>
