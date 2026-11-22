<script lang='ts'>
  import RepoBadge from '$lib/components/element/RepoBadge.svelte';

  interface SSGButton {
    url: string;
    repo: string;
    imgSrc: string;
    alt: string;
  }

  export let ssgs: SSGButton[];
</script>

<div class="ssg">
  {#each ssgs as button}
    <span class="ssg-item">
      <RepoBadge repo={button.repo}>
        <a href={button.url}>
          <img class="ssg-logo img-btn" src={button.imgSrc} alt={button.alt}/>
        </a>
      </RepoBadge>
    </span>
  {/each}
</div>

<style>
  .ssg {
    align-self: center;
    display: flex;
    justify-content: space-between;
    align-items: center;
    /* small */
    padding: 2rem 0;
  }

  .ssg-item {
    /* small */
    margin: 0.5rem;
  }

  .ssg-logo {
    display: block;
    /* small */
    height: 90px;
    width: 90px;
  }

  @media (min-width: 768px) {
    .ssg {
      padding: 2rem;
    }

    .ssg-item {
      margin: 2rem;
    }

    .ssg-logo {
      height: 150px;
      width: 150px;
    }
  }
</style>
