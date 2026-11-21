<script lang='ts'>
  // mounts a demo component when it nears the viewport, loading its code on demand.
  // until then (and in the prerendered html) a placeholder holds the demo's exact
  // height, set per breakpoint through --ph, --ph-900, --ph-700, and --ph-560.
  import { onMount } from 'svelte';
  import type { ComponentType } from 'svelte';

  export let load: () => Promise<{ default: ComponentType }>;
  export let props: Record<string, unknown> = {};
  // css custom properties for the placeholder height, e.g. '--ph: 387px; --ph-700: 515px'
  export let size: string;
  export let label: string;

  const ROOT_MARGIN: string = '300px';

  let host: HTMLElement;
  let component: ComponentType | null = null;
  let failure: string | null = null;

  function mount(): void {
    load()
      .then((mod: { default: ComponentType }) => { component = mod.default; })
      .catch((e: unknown) => {
        failure = e instanceof Error ? e.message : String(e);
        console.error(`LazyMount: could not load the ${label} demo:`, e);
      });
  }

  onMount(() => {
    if (!('IntersectionObserver' in window)) {
      mount();
      return;
    }
    const observer: IntersectionObserver = new IntersectionObserver((entries: IntersectionObserverEntry[]) => {
      if (!entries.some((e: IntersectionObserverEntry) => e.isIntersecting)) return;
      observer.disconnect();
      mount();
    }, { rootMargin: ROOT_MARGIN });
    observer.observe(host);
    return () => observer.disconnect();
  });
</script>

{#if component}
  <svelte:component this={component} {...props}></svelte:component>
{:else}
  <div class="lazy-ph" style={size} bind:this={host} role="img" aria-label={label}>
    {#if failure}<p class="failure" role="status">This demo could not load: {failure}</p>{/if}
  </div>
{/if}

<style>
  .lazy-ph {
    display: flex;
    align-items: center;
    justify-content: center;
    height: var(--ph);
    border: 1px solid var(--border-subtle);
    border-radius: 12px;
    background: var(--surface-card);
  }

  @media (max-width: 900px) {
    .lazy-ph {
      height: var(--ph-900, var(--ph));
    }
  }

  @media (max-width: 700px) {
    .lazy-ph {
      height: var(--ph-700, var(--ph-900, var(--ph)));
    }
  }

  @media (max-width: 560px) {
    .lazy-ph {
      height: var(--ph-560, var(--ph-700, var(--ph-900, var(--ph))));
    }
  }

  .failure {
    margin: 0;
    padding: 1rem;
    color: var(--accent-text-color);
    font-size: 0.9rem;
  }
</style>
