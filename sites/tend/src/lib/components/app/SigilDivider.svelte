<script lang='ts'>
  // a kind divider under its syntax sigil (tendr-app element/SigilDivider.svelte)
  export let sigil: string;
  export let title: string;
</script>

<div class="sigil-divider" {title}><span>{sigil}</span></div>

<style>
  .sigil-divider {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 6px 10px 2px;
    color: var(--wb-accent-text-color);
    font-size: 0.7em;
    opacity: 0.7;
  }

  .sigil-divider span {
    color: var(--wb-snippet-mark, var(--wb-syntax-wiki));
  }

  .sigil-divider::before,
  .sigil-divider::after {
    content: '';
    flex: 1;
    border-top: 1px solid color-mix(in srgb, var(--wb-accent-text-color) 35%, transparent);
  }
</style>
