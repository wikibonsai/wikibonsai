<script lang='ts'>
  // a framed product shot in window chrome; with no src it shows a labeled
  // placeholder describing the capture that belongs there.
  export let alt: string;
  export let src: string | undefined = undefined;
</script>

<figure class="shot">
  <div class="titlebar">
    <span class="dot"></span>
    <span class="dot"></span>
    <span class="dot"></span>
  </div>
  {#if src}
    <img {src} {alt} />
  {:else}
    <div class="placeholder">
      <span class="tag">screenshot</span>
      <span class="desc">{alt}</span>
    </div>
  {/if}
</figure>

<style>
  .shot {
    margin: 0;
    overflow: hidden;
    border: 1px solid var(--border-accent);
    border-radius: 14px;
    background: var(--surface-card-strong);
    box-shadow: 0 20px 50px var(--shadow-accent-soft);
  }

  .titlebar {
    display: flex;
    gap: 0.35rem;
    padding: 0.55rem 0.75rem;
    border-bottom: 1px solid var(--border-subtle);
  }

  .dot {
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 50%;
    background: var(--border-accent);
  }

  img {
    display: block;
    width: 100%;
  }

  .placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
    aspect-ratio: 16 / 10;
    padding: 1.5rem;
    background:
      radial-gradient(ellipse 70% 60% at 30% 30%, var(--glow-teal), transparent 70%),
      radial-gradient(ellipse 60% 60% at 80% 80%, var(--glow-blue), transparent 70%),
      repeating-linear-gradient(0deg, transparent 0 23px, var(--border-subtle) 23px 24px),
      repeating-linear-gradient(90deg, transparent 0 23px, var(--border-subtle) 23px 24px);
    color: var(--accent-text-color);
    text-align: center;
  }

  .tag {
    padding: 0.2rem 0.6rem;
    border: 1px solid var(--border-accent);
    border-radius: 999px;
    background: var(--surface-card);
    font-size: 0.7rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .desc {
    max-width: 22rem;
    font-family: 'Caveat', cursive;
    font-size: 1.35rem;
    color: var(--text-color);
  }
</style>
