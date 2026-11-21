<script lang='ts'>
  // a terminal window. the full text renders on the server; once mounted it
  // retypes the command the first time it scrolls into view. output may carry
  // ansi sgr colors (see lib/util/ansi.ts).
  import { onMount } from 'svelte';
  import type { AnsiSpan } from '$lib/util/ansi';
  import { parseAnsi } from '$lib/util/ansi';

  export let command: string;
  export let output: string = '';
  export let title: string = '~/garden';
  // long output: scrolls only after a click or focus, so the wheel keeps scrolling the
  // page until the reader asks; leaving the terminal or Escape releases it
  export let clickToScroll: boolean = false;

  let scrolling: boolean = false;

  function release(): void {
    scrolling = false;
  }

  function keydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') release();
  }

  const TYPE_MS: number = 32;

  let spans: AnsiSpan[];
  $: spans = parseAnsi(output);

  let el: HTMLElement;
  let typed: string = command;
  let showOutput: boolean = true;
  let typing: boolean = false;

  onMount(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;
    typed = '';
    showOutput = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const observer: IntersectionObserver = new IntersectionObserver((entries: IntersectionObserverEntry[]) => {
      if (!entries.some((e: IntersectionObserverEntry) => e.isIntersecting)) return;
      observer.disconnect();
      typing = true;
      let i: number = 0;
      timer = setInterval(() => {
        i += 1;
        typed = command.slice(0, i);
        if (i >= command.length) {
          clearInterval(timer);
          typing = false;
          showOutput = true;
        }
      }, TYPE_MS);
    }, { threshold: 0.25 });
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer) clearInterval(timer);
    };
  });
</script>

<div class="terminal" class:click-scroll={clickToScroll} class:scrolling role="group" aria-label={title} bind:this={el} on:mouseleave={release}>
  <div class="titlebar">
    <span class="dot red"></span>
    <span class="dot yellow"></span>
    <span class="dot green"></span>
    <span class="title">{title}</span>
  </div>
  {#if clickToScroll}
    <!-- a focusable scroll region: click or focus turns scrolling on -->
    <!-- svelte-ignore a11y-no-noninteractive-tabindex a11y-no-noninteractive-element-interactions -->
    <pre tabindex="0" aria-label="{title} output; click or focus to scroll" on:click={() => (scrolling = true)} on:focus={() => (scrolling = true)} on:blur={release} on:keydown={keydown}><code><span class="prompt">$</span> {typed}{#if typing}<span class="cursor"></span>{/if}{#if output}<span class="output" class:hidden={!showOutput}>
{#each spans as span}<span class:ansi={span.color !== null} class:bold={span.bold} class:dim={span.dim} style:--c={span.color}>{span.text}</span>{/each}</span>{/if}</code></pre>
    {#if !scrolling}<span class="scroll-hint" aria-hidden="true">click to scroll</span>{/if}
  {:else}
    <pre><code><span class="prompt">$</span> {typed}{#if typing}<span class="cursor"></span>{/if}{#if output}<span class="output" class:hidden={!showOutput}>
{#each spans as span}<span class:ansi={span.color !== null} class:bold={span.bold} class:dim={span.dim} style:--c={span.color}>{span.text}</span>{/each}</span>{/if}</code></pre>
  {/if}
</div>

<style>
  .terminal {
    max-width: 100%;
    min-width: 0;
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    --term-bg: #0c1416;
    --term-bar: #132224;
    --term-line: rgba(148, 210, 196, 0.14);
    --term-text: #d6e2dc;
    --term-output: #b9cdc6;
    --term-dim: #7f9c95;
    --term-hint: #8fb0a8;
    --term-prompt: #3dbd3d;
    --term-shadow: rgba(0, 0, 0, 0.3);
    border: 1px solid var(--term-line);
    border-radius: 12px;
    background: var(--term-bg);
    box-shadow: 0 18px 50px var(--term-shadow);
  }

  .titlebar {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.55rem 0.8rem;
    background: var(--term-bar);
    border-bottom: 1px solid var(--term-line);
  }

  .dot {
    width: 0.65rem;
    height: 0.65rem;
    border-radius: 50%;
  }

  .red { background: #ff5f57; }
  .yellow { background: #febc2e; }
  .green { background: #28c840; }

  .title {
    flex: 1;
    margin-right: 2.3rem;
    color: var(--term-dim);
    font-size: 0.72rem;
    text-align: center;
  }

  pre {
    flex: 1;
    min-width: 0;
    min-height: 0;
    margin: 0;
    overflow: auto;
    scrollbar-color: var(--term-line) transparent;
    scrollbar-width: thin;
    padding: 1rem 1.25rem 1.2rem;
    color: var(--term-text);
    font-size: 0.82rem;
    line-height: 1.5;
  }

  code {
    padding: 0;
    border: none;
    background: none;
  }

  .prompt {
    color: var(--term-prompt);
  }

  .output {
    color: var(--term-output);
  }

  .click-scroll {
    position: relative;
  }

  .click-scroll pre {
    overflow: hidden;
    cursor: pointer;
  }

  .click-scroll.scrolling pre {
    overflow: auto;
    cursor: auto;
  }

  .scroll-hint {
    position: absolute;
    top: 0.4rem;
    right: 0.8rem;
    z-index: 1;
    padding: 0.2rem 0.6rem;
    border: 1px solid var(--term-line);
    border-radius: 999px;
    background: var(--term-bg);
    color: var(--term-hint);
    font-family: inherit;
    font-size: 0.72rem;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s ease;
  }

  .click-scroll:hover .scroll-hint {
    opacity: 1;
  }

  /* light: a light terminal; ansi colors nudged 15% toward black for contrast, the
     same rule the app uses for doctype colors on light */
  :global(:root[data-theme='light']) .terminal {
    --term-bg: #f7f9f8;
    --term-bar: #e8efec;
    --term-line: rgba(20, 90, 80, 0.16);
    --term-text: #1f2a27;
    --term-output: #33413d;
    --term-dim: #5f6f6a;
    --term-hint: #3d5a53;
    --term-prompt: #1f8f3a;
    --term-shadow: rgba(20, 60, 50, 0.12);
  }

  .ansi {
    color: var(--c);
  }

  :global(:root[data-theme='light']) .ansi {
    color: color-mix(in srgb, var(--c) 85%, black);
  }

  .bold {
    font-weight: 700;
  }

  .dim {
    opacity: 0.55;
  }

  .hidden {
    visibility: hidden;
  }

  .cursor {
    display: inline-block;
    width: 0.55em;
    height: 1.1em;
    vertical-align: text-bottom;
    background: var(--term-prompt);
  }
</style>
