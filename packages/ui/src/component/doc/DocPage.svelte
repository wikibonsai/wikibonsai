<script lang="ts">
  // one doc in its DocShell: the title (when the body has no h1), the body, and
  // the pages that link to it
  import type { Doc, NavGroup } from '../../content/types';
  import DocShell from './DocShell.svelte';

  export let doc: Doc;
  export let nav: NavGroup[];
  export let base: string;   // the collection's route, e.g. '/lore'
  export let label: string;  // the collection's name in the sidebar
</script>

<DocShell {nav} {base} {label} current={doc.slug} toc={doc.toc}>
  {#if !doc.hasH1}
    <h1>{doc.title}</h1>
  {/if}
  {@html doc.html}
  {#if doc.backrefs.length}
    <section class="backrefs">
      <h2>Links to this page</h2>
      <ul>
        {#each doc.backrefs as b (b.route)}
          <li><a class="wiki link" href={b.route}>{b.title}</a></li>
        {/each}
      </ul>
    </section>
  {/if}
</DocShell>

<style>
  .backrefs { margin-top: 3rem; }
  /* visually quieter than a prose h2: no underline rule, smaller, muted */
  .backrefs h2 { font-size: 0.8rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent-text-color); border-bottom: none; margin-bottom: 0.5rem; }
  .backrefs ul { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 0.4rem 1.25rem; }
  .backrefs li { margin: 0; }
</style>
