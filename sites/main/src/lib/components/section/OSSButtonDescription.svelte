<script lang='ts'>
  import { URL_DOCS_STD_BED, URL_SOCIAL_GITHUB } from '$lib/util/const';
  import RepoBadge from '$lib/components/element/RepoBadge.svelte';

  const ossImgSrc: string = '/img/logo/oss.svg';
</script>

<div class="oss-logo">
  <RepoBadge repo={URL_SOCIAL_GITHUB}>
    <a href={URL_SOCIAL_GITHUB}>
      <img class="img-btn" src={ossImgSrc} alt="oss" />
    </a>
  </RepoBadge>
</div>
<div class="oss-description">
  This project follows the Unix Philosophy: Modular by design, built to work across browser, desktop, mobile, and headset. The goal is knowledge layers that travel freely between open source tools, people, and agents, built on <a href={URL_DOCS_STD_BED}>"standardization bedrock."</a>
</div>

<style>
  .oss-description {
    display: flex;
    flex-direction: column;
    justify-content: space-around;
    align-items: center;
    font-size: 1rem;
    padding: 2rem;
    /* text */
    font-size: 1.25rem;
    padding: 1rem;
    text-align: center;
  }

  .oss-logo {
    /* small */
    width: 25%;
    margin: 1rem;
  }

  @media (min-width: 768px) {
    /* the mark sits over the logo's ® (5% in from the logo's right, 7.5% up from
       its bottom); on small screens the ® is smaller than the mark, so it stays outside */
    .oss-logo :global(.repo-badged) {
      --repo-badge-right: calc(5% + 0.4rem);
      --repo-badge-bottom: calc(7.5% - 0.9rem);
      --repo-badge-opacity: 1;
    }

    .oss-logo {
      width: 100%;
      margin: 4rem;
    }

    .oss-logo img {
      display: block;
      max-width: 200px;
    }
  }
</style>
