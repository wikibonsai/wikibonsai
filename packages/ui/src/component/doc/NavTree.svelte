<script lang="ts">
  import type { NavNode } from '../../content/types';

  export let nodes: NavNode[];
  export let current: string = ''; // active slug
</script>

<ul>
  {#each nodes as n (n.slug)}
    <li>
      <a class="nav-link" class:active={n.slug === current} href={n.route}>{n.title}</a>
      {#if n.children.length}
        <svelte:self nodes={n.children} {current} />
      {/if}
    </li>
  {/each}
</ul>

<!-- link styling (.nav-link) lives in DocShell so the Overview link and tree
     entries share one rule home; this component only shapes the nesting -->
<style>
  ul { list-style: none; margin: 0; padding: 0; }
  /* one indent step per knowtree level: the nested ul belongs to a recursive child
     instance, which scoped `ul ul` can't see (svelte prunes it as unused) */
  li > :global(ul) { padding-left: 0.85rem; }
  li { margin: 0; }
</style>
