<script lang='ts'>
  // one note in six app views at once. hovering or focusing a pane, or a slow
  // auto-cycle while the grid is on screen, pulses the note in every pane
  // (the .note-focus rules in lib/styles/tendr-app.css).
  import { onMount } from 'svelte';
  import type { AppIconName } from '$lib/data/app-icons';
  import { APP_ICONS } from '$lib/data/app-icons';
  import { FILE_TREE, NOTE_NAME, KNOWTREE, titleOf } from '$lib/data/app-sample';
  import ContextRefs from './app/ContextRefs.svelte';
  import FileTree from './app/FileTree.svelte';
  import GraphView from './app/GraphView.svelte';
  import NoteEditor from './app/NoteEditor.svelte';
  import Knowtree from './app/Knowtree.svelte';
  import TypesView from './app/TypesView.svelte';

  type ViewId = 'files' | 'knowtree' | 'graph' | 'back' | 'zen' | 'types';

  interface View {
    id: ViewId;
    icon: AppIconName;
    label: string;
  }

  // row 1: File Tree, Zen (in preview mode), Graph; row 2: Knowledge Tree, the note's doctype
  // (its type files, not an app view), Context Back
  const VIEWS: View[] = [
    { id: 'files', icon: 'fileTree', label: 'File Tree' },
    { id: 'zen', icon: 'zen', label: 'Zen' },
    { id: 'graph', icon: 'graph', label: 'Graph' },
    { id: 'knowtree', icon: 'knowtree', label: 'Knowledge Tree' },
    { id: 'types', icon: 'file', label: 'Doctype' },
    { id: 'back', icon: 'linkBack', label: 'Context Back' },
  ];

  const CYCLE_MS: number = 4000;

  let grid: HTMLElement;
  let pulsing: boolean = false;

  // drop the class for a frame so the animation restarts
  function pulse(): void {
    pulsing = false;
    requestAnimationFrame(() => { pulsing = true; });
  }

  onMount(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const observer: IntersectionObserver = new IntersectionObserver((entries: IntersectionObserverEntry[]) => {
      const visible: boolean = entries.some((e: IntersectionObserverEntry) => e.isIntersecting);
      if (visible && !timer) {
        pulse();
        timer = setInterval(pulse, CYCLE_MS);
      } else if (!visible && timer) {
        clearInterval(timer);
        timer = undefined;
      }
    }, { threshold: 0.3 });
    observer.observe(grid);
    return () => {
      observer.disconnect();
      if (timer) clearInterval(timer);
    };
  });
</script>

<div class="views" class:views-pulse={pulsing} bind:this={grid}>
  {#each VIEWS as view (view.id)}
    <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
    <figure class="view tendr-app" class:view-zen={view.id === 'zen'} tabindex="0" aria-label="{view.label} showing {NOTE_NAME}"
            on:mouseenter={pulse} on:focus={pulse}>
      <figcaption class="strip">
        <span class="strip-icon">{@html APP_ICONS[view.icon]}</span>
        <span>{view.label}</span>
        {#if view.id === 'back' || view.id === 'zen' || view.id === 'types'}<span class="subject note-focus">{titleOf(NOTE_NAME)}</span>{/if}
      </figcaption>
      <div class="body">
        {#if view.id === 'files'}
          <div class="scroll"><FileTree rows={FILE_TREE.slice(4)}></FileTree></div>
        {:else if view.id === 'knowtree'}
          <div class="scroll"><Knowtree rows={KNOWTREE.slice(0, 10)}></Knowtree></div>
        {:else if view.id === 'graph'}
          <GraphView zoom={1} interactive={false}></GraphView>
        {:else if view.id === 'back'}
          <ContextRefs lens="back" focus={true}></ContextRefs>
        {:else if view.id === 'types'}
          <TypesView></TypesView>
        {:else}
          <NoteEditor mode="preview" zen={true} interactive={false} attrsCollapsed={true}></NoteEditor>
        {/if}
      </div>
    </figure>
  {/each}
</div>

<style>
  .views {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1rem;
  }

  .view {
    display: flex;
    flex-direction: column;
    margin: 0;
    overflow: hidden;
    border: 1px solid var(--wb-accent-color-light);
    border-radius: 10px;
    background: var(--wb-background-color);
    font-size: 13px;
    text-align: left;
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.25);
    transition: transform 0.2s ease, border-color 0.2s ease;
  }

  .view:hover,
  .view:focus-visible {
    border-color: var(--wb-accent);
    outline: none;
    transform: translateY(-2px);
  }

  /* the zen pane is the note itself: its whole border pulses with the note */
  :global(.views-pulse) .view-zen {
    animation: zen-pulse 1.6s ease-in-out;
  }

  @keyframes zen-pulse {
    0%, 100% { border-color: var(--wb-accent-color-light); box-shadow: 0 14px 36px rgba(0, 0, 0, 0.25); }
    35% {
      border-color: var(--wb-accent);
      box-shadow: 0 0 0 2px var(--wb-accent), 0 0 22px 4px color-mix(in srgb, var(--wb-accent) 55%, transparent), 0 14px 36px rgba(0, 0, 0, 0.25);
    }
  }

  .strip {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--wb-accent-color-light);
    background: var(--wb-background-accent-color);
    color: var(--wb-accent-text-color);
    font-size: 0.8em;
    white-space: nowrap;
  }

  .strip-icon {
    display: flex;
    font-size: 14px;
  }

  .subject {
    margin-left: auto;
    padding: 0 4px;
    overflow: hidden;
    color: var(--wb-text-color);
    text-overflow: ellipsis;
  }

  .body {
    display: flex;
    flex-direction: column;
    height: 14rem;
    min-height: 0;
    overflow: hidden;
    background: var(--wb-editor-content-bg);
  }

  .scroll {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    background: var(--wb-background-color);
  }

  @media (max-width: 900px) {
    .views {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 560px) {
    .views {
      grid-template-columns: 1fr;
    }

    .body {
      height: 12rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .view {
      transition: none;
    }

    :global(.views-pulse) .view-zen {
      animation: none;
      border-color: var(--wb-accent);
    }
  }
</style>
