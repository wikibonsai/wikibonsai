<script lang='ts'>
  // the tending tools live on tend's own site: its logo links there, and its
  // corner mark to the app's repo
  import { URL_TEND } from '$ui/data/sites';
  import RepoBadge from '$lib/components/element/RepoBadge.svelte';

  const URL_REPO_TENDR_APP: string = 'https://github.com/wikibonsai/tendr-app';
</script>

<div class="tend-link">
  <RepoBadge repo={URL_REPO_TENDR_APP}>
    <a href={URL_TEND}>
      <img src="/img/tendr.svg" alt="tendr" title="tend.wikibonsai.io" />
    </a>
  </RepoBadge>
</div>

<style>
  /* the same size and spacing as the ssg logos (SSGButtons) */
  .tend-link {
    display: flex;
    justify-content: center;
    padding: 2rem 0;
  }

  .tend-link :global(.repo-badged) {
    margin: 0.5rem;
    /* clear of the spade's handle */
    --repo-badge-right: 0;
    --repo-badge-bottom: -0.8rem;
  }

  .tend-link img {
    display: block;
    width: 90px;
    height: 90px;
    transition: transform 0.2s ease;
  }

  @media (min-width: 768px) {
    .tend-link :global(.repo-badged) {
      margin: 2rem;
    }

    .tend-link img {
      width: 150px;
      height: 150px;
    }
  }

  .tend-link a:hover img {
    transform: scale(1.05);
  }
</style>
