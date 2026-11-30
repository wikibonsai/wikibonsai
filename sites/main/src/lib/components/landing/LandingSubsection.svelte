<script lang='ts'>
  // a subsection of a landing section: a small heading, its description in the
  // `lede` slot, and the body in the default slot.
  export let title: string;
</script>

<h3 class="subhead">{title}</h3>
{#if $$slots.lede}
  <p class="subhead-lede">
    <slot name="lede" />
  </p>
{/if}
<div class="sub-body">
  <slot />
</div>

<style>
  .subhead {
    margin: 2.5rem 0 0;
    font-size: 1.2rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--text-color);
  }

  .subhead-lede {
    margin: 0.5rem 0 0;
    max-width: 46rem;
    font-size: 1rem;
    line-height: 1.6;
    color: var(--accent-text-color);
  }

  .sub-body {
    margin-top: 1rem;
  }
</style>
