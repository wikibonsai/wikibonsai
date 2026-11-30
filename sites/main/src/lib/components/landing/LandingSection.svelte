<script lang='ts'>
  // a landing section: a small kicker line, the heading, a lede paragraph (with
  // an optional bold lead-in), and the section body in the slot. `id` is the in-page anchor target.
  // The `side` slot sets a figure beside the text: the heading and body stay
  // together in one column, centered against it on wide screens.
  export let id: string;
  export let kicker: string = '';
  export let title: string;
  export let lede: string = '';
  export let ledeLead: string = '';
  export let linkHref: string | undefined = undefined;
  export let linkLabel: string | undefined = undefined;
</script>

<section {id} class="landing-section" class:has-side={$$slots.side} aria-labelledby={`${id}-title`}>
  <div class="section-text">
  <header class="section-head">
    {#if kicker}
      <p class="kicker">{kicker}</p>
    {/if}
    <h2 id={`${id}-title`} class="section-title">
      <span class="section-accent" aria-hidden="true">⟩</span>
      <span>{title}</span>
    </h2>
    {#if lede}
      <p class="lede">
        {#if ledeLead}<strong>{ledeLead}</strong>{/if}
        {lede}
        {#if linkHref && linkLabel}
          <a class="lede-link" href={linkHref}>{linkLabel}<span aria-hidden="true"> →</span></a>
        {/if}
      </p>
    {/if}
  </header>
  <div class="section-body">
    <slot />
  </div>
  </div>
  {#if $$slots.side}
    <div class="section-side">
      <slot name="side" />
    </div>
  {/if}
</section>

<style>
  .landing-section {
    padding: 2.5rem 0;
    border-top: 1px solid var(--border-subtle);
  }

  .has-side {
    display: grid;
    gap: 2rem;
  }

  .section-side {
    justify-self: center;
  }

  @media (min-width: 1024px) {
    .has-side {
      grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
      gap: 3rem;
      align-items: center;
    }
  }

  .section-head {
    max-width: 46rem;
    margin-bottom: 1.5rem;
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

  .lede {
    margin: 0;
    font-size: 1.05rem;
    line-height: 1.6;
    color: var(--accent-text-color);
  }

  .lede-link {
    color: var(--link-color);
    white-space: nowrap;
  }

  .lede-link:hover {
    color: var(--hover-color);
  }

  @media (min-width: 768px) {
    .landing-section {
      padding: 4rem 0;
    }

    .section-title {
      font-size: 2rem;
    }

    .lede {
      font-size: 1.15rem;
    }
  }
</style>
