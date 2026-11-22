<script lang='ts'>
  import { DEMO_MKDN, URL_GERMINATOR, URL_REPO_GERMINATOR } from '$lib/util/const';
  import MarkMap from '$ui/component/MarkMap.svelte';
  import RepoBadge from '$lib/components/element/RepoBadge.svelte';


  let temp: SVGSVGElement | null;
  const logoImgSrcGerminator: string = '/img/logo/germinator.svg';
</script>

<div class="ai-container">
  <!-- germinator: its robot and a sample map link to it; the robot's corner mark to its repo -->
  <div class="germ-viz">
    <RepoBadge repo={URL_REPO_GERMINATOR}>
      <a class="germ-robot" href={URL_GERMINATOR} title="the Germinator">
        <img src={logoImgSrcGerminator} alt="germinator" />
      </a>
    </RepoBadge>
    <a class="germ-map" href={URL_GERMINATOR} title="the Germinator" tabindex="-1">
      <MarkMap markdown={DEMO_MKDN}
               markmap={temp}
               move={false}
               height={25}
               width={30} />
    </a>
  </div>
</div>

<style>
  .ai-container {
    display: flex;
    justify-content: center;
  }

  .germ-viz {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 1rem;
    padding: 2rem;
  }

  .germ-robot,
  .germ-map {
    display: block;
    color: inherit;
    text-decoration: none;
  }

  /* the map is a picture here: clicks fall through to the link */
  .germ-map :global(svg) {
    pointer-events: none;
  }

  .germ-robot img {
    display: block;
    object-fit: contain;
    height: 5rem;
    width: 5rem;
    transition: transform 0.2s ease;
  }

  .germ-viz:has(a:hover) .germ-robot img {
    transform: scale(1.05);
  }
</style>
