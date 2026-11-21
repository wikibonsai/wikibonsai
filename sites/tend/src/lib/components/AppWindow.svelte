<script lang='ts'>
  // a css-drawn tendr app window open on one note: activity rail, left sidebar,
  // tabbed main pane, right sidebar, status bar (tendr-app routes/+page.svelte layout).
  // the sidebar tabs, the rail's graph button, and the editor mode toggle switch
  // views of that same note. pane contents live in ./app/.
  import type { AppIconName } from '$lib/data/app-icons';
  import { APP_ICONS } from '$lib/data/app-icons';
  import { FILE_TREE, NOTE_NAME, NOTE_PATH, NOTE_STATS, SEARCH_HITS, SEARCH_QUERY, SEM_TREE, VAULT_NAME } from '$lib/data/app-sample';
  import ContextPhase from './app/ContextPhase.svelte';
  import ContextRefs from './app/ContextRefs.svelte';
  import FileTree from './app/FileTree.svelte';
  import NoteEditor from './app/NoteEditor.svelte';
  import SemTree from './app/SemTree.svelte';
  import InfoModal from './app/InfoModal.svelte';
  import WizardPanel from './app/WizardPanel.svelte';
  import { DAILY_NOTE_SOURCE } from '$lib/data/app-tokens';

  type LeftView = 'files' | 'semtree' | 'search';
  type RightView = 'outline' | 'tags' | 'back' | 'fore' | 'phase';
  type EditorMode = 'edit' | 'live' | 'preview';
  type GraphKind = 'tree' | 'hybrid' | 'web';
  type MainTab = 'note' | 'graph' | 'daily';
  type Overlay = 'none' | 'wizard' | 'jot' | 'info';

  interface Tab<T extends string> {
    id: T;
    icon: AppIconName;
    label: string;
  }

  const LEFT_TABS: Tab<LeftView>[] = [
    { id: 'files', icon: 'fileTree', label: 'File Tree' },
    { id: 'semtree', icon: 'semtree', label: 'Semantic Tree' },
    { id: 'search', icon: 'search', label: 'Search' },
  ];

  const RIGHT_TABS: Tab<RightView>[] = [
    { id: 'outline', icon: 'outline', label: 'Outline' },
    { id: 'tags', icon: 'tags', label: 'Tags' },
    { id: 'back', icon: 'linkBack', label: 'Context Back' },
    { id: 'fore', icon: 'linkFore', label: 'Context Fore' },
    { id: 'phase', icon: 'linkHybrid', label: 'Context Phase' },
  ];

  const RAIL_TOP: Tab<string>[] = [
    { id: 'zen', icon: 'zen', label: 'Zen' },
    { id: 'graph', icon: 'graph', label: 'Graph' },
    { id: 'daily', icon: 'daily', label: 'Daily note' },
    { id: 'jot', icon: 'jot', label: 'Jot' },
    { id: 'wizard', icon: 'wand', label: 'Wizard' },
  ];

  export let left: LeftView = 'semtree';
  export let right: RightView = 'back';
  export let mode: EditorMode = 'live';
  export let mainTab: MainTab = 'note';
  export let graphKind: GraphKind = 'hybrid';
  // when set, the rail's Zen button works (and is highlighted) and calls this
  export let onZen: (() => void) | null = null;

  let graphOpen: boolean = mainTab === 'graph';

  function openGraph(): void {
    graphOpen = true;
    mainTab = 'graph';
  }

  function closeGraph(): void {
    graphOpen = false;
    mainTab = 'note';
  }

  // the rail's tools (routes/+page.svelte ACTIVITY_ACTIONS): zen swaps the window for the
  // zen view, daily opens the daily note in a tab, jot and wizard open the wizard (jot
  // seeded with `>jot `), info opens the about modal
  let zenOn: boolean = false;
  let dailyOpen: boolean = false;
  let overlay: Overlay = 'none';

  const DAILY_NAME: string = '2026-08-11';
  const DAILY_PATH: string[] = ['daily-note', '2026-08-11.md'];
  const DAILY_STATS: string[] = ['Ln 5, Col 1', '5 lines', '22 words', '148 chars', 'UTF-8'];

  function openDaily(): void {
    dailyOpen = true;
    mainTab = 'daily';
  }

  function closeDaily(): void {
    dailyOpen = false;
    mainTab = 'note';
  }

  function closeOverlay(): void {
    overlay = 'none';
  }

  function keydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && overlay !== 'none') closeOverlay();
  }

  let statusPath: string[];
  $: statusPath = mainTab === 'daily' ? DAILY_PATH : NOTE_PATH;
  let statusStats: string[];
  $: statusStats = mainTab === 'daily' ? DAILY_STATS : NOTE_STATS;
</script>

<svelte:window on:keydown={keydown} />

<div class="window tendr-app" role="group" aria-label="tendr app window showing the note {NOTE_NAME}">
  <div class="titlebar">
    <span class="dot red"></span>
    <span class="dot yellow"></span>
    <span class="dot green"></span>
    <span class="title">{NOTE_NAME} · {VAULT_NAME}</span>
  </div>

  <div class="stage">
  {#if zenOn}
    <div class="zen-body">
      <NoteEditor bind:mode zen={true} lines={mainTab === 'daily' ? DAILY_NOTE_SOURCE : undefined} cursorLine={mainTab === 'daily' ? 5 : undefined} exitZen={() => (zenOn = false)}></NoteEditor>
    </div>
  {:else}
  <div class="body">
    <nav class="rail" aria-label="activity rail">
      {#each RAIL_TOP as item (item.id)}
        {#if item.id === 'zen'}
          <button class="rail-btn" class:on={onZen !== null} title="Zen mode" aria-label="Zen mode" on:click={() => (onZen ? onZen() : (zenOn = true))}>{@html APP_ICONS.zen}</button>
        {:else if item.id === 'graph'}
          <button class="rail-btn" class:on={graphOpen && mainTab === 'graph'} title={item.label} aria-label={item.label} on:click={openGraph}>{@html APP_ICONS[item.icon]}</button>
        {:else if item.id === 'daily'}
          <button class="rail-btn" class:on={mainTab === 'daily'} title={item.label} aria-label={item.label} on:click={openDaily}>{@html APP_ICONS[item.icon]}</button>
        {:else if item.id === 'jot' || item.id === 'wizard'}
          <button class="rail-btn" class:on={overlay === item.id} title={item.label} aria-label={item.label} on:click={() => (overlay = item.id === 'jot' ? 'jot' : 'wizard')}>{@html APP_ICONS[item.icon]}</button>
        {/if}
      {/each}
      <span class="gap"></span>
      <button class="rail-btn" class:on={overlay === 'info'} title="Info" aria-label="Info" on:click={() => (overlay = 'info')}>{@html APP_ICONS.info}</button>
      <span class="rail-btn demo-off" aria-disabled="true" title="Settings (not in this demo)">{@html APP_ICONS.settings}</span>
    </nav>

    <aside class="side left-side">
      <span class="strip-btn corner-toggle left demo-off" aria-disabled="true" title="Toggle left sidebar (not in this demo)">{@html APP_ICONS.leftBarOpen}</span>
      <div class="strip pad-left">
        {#each LEFT_TABS as tab (tab.id)}
          <button class="strip-btn" class:on={left === tab.id} title={tab.label} aria-label={tab.label} aria-pressed={left === tab.id} on:click={() => (left = tab.id)}>{@html APP_ICONS[tab.icon]}</button>
        {/each}
      </div>
      <div class="pane-body">
        {#if left === 'semtree'}
          <SemTree rows={SEM_TREE}></SemTree>
        {:else if left === 'files'}
          <FileTree rows={FILE_TREE}></FileTree>
        {:else}
          <p class="search-box demo-off" aria-disabled="true" title="search (not in this demo)">{SEARCH_QUERY}</p>
          {#each SEARCH_HITS as hit (hit.name + hit.line)}
            <div class="hit">
              <p class="hit-name">{hit.name}<span class="hit-line">:{hit.line}</span></p>
              <p class="hit-text">{hit.before}<mark>{hit.match}</mark>{hit.after}</p>
            </div>
          {/each}
        {/if}
      </div>
    </aside>

    <div class="splitter left-split" aria-hidden="true"></div>

    <section class="main">
      <div class="tabs">
        <div class="tab" class:on={mainTab === 'note'}>
          <button class="tab-main" on:click={() => (mainTab = 'note')}>
            <span class="tab-icon">{@html APP_ICONS.file}</span>
            <span class="tab-title">{NOTE_NAME}</span>
          </button>
          <span class="tab-x demo-off" aria-disabled="true" title="Close (not in this demo)">{@html APP_ICONS.close}</span>
        </div>
        {#if graphOpen}
          <div class="tab" class:on={mainTab === 'graph'}>
            <button class="tab-main" on:click={() => (mainTab = 'graph')}>
              <span class="tab-icon">{@html APP_ICONS.graph}</span>
              <span class="tab-title">graph</span>
            </button>
            <button class="tab-x" aria-label="Close graph" on:click={closeGraph}>{@html APP_ICONS.close}</button>
          </div>
        {/if}
        {#if dailyOpen}
          <div class="tab" class:on={mainTab === 'daily'}>
            <button class="tab-main" on:click={() => (mainTab = 'daily')}>
              <span class="tab-icon">{@html APP_ICONS.file}</span>
              <span class="tab-title">{DAILY_NAME}</span>
            </button>
            <button class="tab-x" aria-label="Close daily note" on:click={closeDaily}>{@html APP_ICONS.close}</button>
          </div>
        {/if}
        <span class="tab-tool demo-off" aria-disabled="true" title="New tab (not in this demo)">{@html APP_ICONS.add}</span>
        <span class="gap"></span>
        <span class="tab-tool demo-off" aria-disabled="true" title="Tab menu (not in this demo)">{@html APP_ICONS.menu}</span>
      </div>
      {#if mainTab === 'note'}
        <NoteEditor bind:mode></NoteEditor>
      {:else if mainTab === 'daily'}
        <NoteEditor bind:mode lines={DAILY_NOTE_SOURCE} title={DAILY_NAME} ancestors={[]} foldable={[]} cursorLine={5}></NoteEditor>
      {:else}
        <!-- the graph's code loads the first time the graph tab opens -->
        {#await import('./app/GraphView.svelte')}
          <div class="graph-loading"></div>
        {:then graph}
          <svelte:component this={graph.default} bind:kind={graphKind}></svelte:component>
        {:catch e}
          <p class="placeholder" role="status">The graph could not load: {e instanceof Error ? e.message : String(e)}</p>
        {/await}
      {/if}
    </section>

    <div class="splitter right-split" aria-hidden="true"></div>

    <aside class="side right-side">
      <span class="strip-btn corner-toggle right demo-off" aria-disabled="true" title="Toggle right sidebar (not in this demo)">{@html APP_ICONS.rightBarOpen}</span>
      <div class="strip pad-right">
        {#each RIGHT_TABS as tab (tab.id)}
          <button class="strip-btn" class:on={right === tab.id} title={tab.label} aria-label={tab.label} aria-pressed={right === tab.id} on:click={() => (right = tab.id)}>{@html APP_ICONS[tab.icon]}</button>
        {/each}
      </div>
      <div class="pane-body">
        {#if right === 'back' || right === 'fore'}
          <ContextRefs lens={right}></ContextRefs>
        {:else if right === 'phase'}
          <ContextPhase></ContextPhase>
        {:else if right === 'outline'}
          <p class="placeholder">No headings</p>
        {:else}
          <p class="placeholder">No tags</p>
        {/if}
      </div>
    </aside>
  </div>
  {/if}
  {#if overlay === 'wizard'}
    <WizardPanel onclose={closeOverlay}></WizardPanel>
  {:else if overlay === 'jot'}
    <WizardPanel mode="command" query=">jot " commands={[{ title: 'jot', preview: 'jot <text> or jot <file> <text>' }]} onclose={closeOverlay}></WizardPanel>
  {:else if overlay === 'info'}
    <InfoModal onclose={closeOverlay}></InfoModal>
  {/if}
  </div>

  {#if !zenOn}
    <footer class="status-bar">
      <span class="save-indicator">saved</span>
      <span class="filepath">
        {#each statusPath as seg, i (seg)}{#if i > 0}<span class="path-sep">/</span>{/if}<span class={i === statusPath.length - 1 ? 'path-filename' : 'path-dir'}>{seg}</span>{/each}
      </span>
      <span class="gap"></span>
      {#each statusStats as stat, i (stat)}<span class="stat" class:extra={i > 0}>{stat}</span>{/each}
    </footer>
  {/if}
</div>

<style>
  .window {
    --app-strip: var(--wb-background-color);
    overflow: hidden;
    border: 1px solid var(--wb-accent-color-light);
    border-radius: 12px;
    background: var(--wb-background-color);
    font-size: 15px;
    text-align: left;
    box-shadow:
      0 30px 80px rgba(0, 0, 0, 0.35),
      0 0 0 1px rgba(255, 255, 255, 0.03) inset,
      0 0 120px var(--glow-teal);
  }

  button {
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  p {
    margin: 0;
  }

  .gap {
    flex: 1;
  }

  .titlebar {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.5rem 0.85rem;
    border-bottom: 1px solid var(--wb-accent-color-light);
    background: var(--wb-background-accent-color);
  }

  .dot {
    width: 0.7rem;
    height: 0.7rem;
    border-radius: 50%;
  }

  .red { background: #ff5f57; }
  .yellow { background: #febc2e; }
  .green { background: #28c840; }

  .title {
    flex: 1;
    margin-right: 2.5rem;
    overflow: hidden;
    color: var(--wb-accent-text-color);
    font-size: 0.75rem;
    text-align: center;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* the window below its title bar: holds the panes (or zen) and any overlay */
  .stage {
    position: relative;
  }

  .zen-body {
    display: flex;
    height: calc(26rem + 20px);
  }

  .body {
    display: grid;
    grid-template-columns: 40px minmax(0, 20fr) 7px minmax(0, 60fr) 7px minmax(0, 20fr);
    height: 26rem;
  }

  /* activity rail */

  .rail {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.2rem;
    padding: 0.5rem 0;
    background: var(--wb-background-accent-color);
  }

  .rail-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 6px;
    color: var(--wb-accent-text-color);
    font-size: 18px;
  }

  button.rail-btn:hover,
  .rail-btn.on {
    background: var(--wb-accent-color-light);
    color: var(--wb-text-color);
  }

  /* sidebars: icon-only tab strip, then the active view */

  .side {
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: var(--wb-background-color);
  }

  .strip {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px 6px;
    border-bottom: 1px solid var(--wb-accent-color-light);
    background: var(--app-strip);
  }

  /* the sidebar toggle sits in the top corner; the strip pads its icons aside
     (left icons hug the right edge, right icons stay left) */
  .strip.pad-left {
    justify-content: flex-end;
    padding-left: 36px;
  }

  .strip.pad-right {
    padding-right: 36px;
  }

  .corner-toggle {
    position: absolute;
    top: 4px;
  }

  .corner-toggle.left {
    left: 4px;
  }

  .corner-toggle.right {
    right: 4px;
  }

  .strip-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 5px;
    color: var(--wb-accent-text-color);
    font-size: 16px;
  }

  button.strip-btn:hover {
    color: var(--wb-text-color);
  }

  .strip-btn.on {
    background: var(--wb-accent-color-light);
    color: var(--wb-text-color);
  }

  .pane-body {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    mask-image: var(--clip-fade);
  }

  .placeholder {
    padding: 8px 10px;
    color: var(--wb-accent-text-color);
    font-size: 0.8em;
    font-style: italic;
  }

  .search-box {
    margin: 8px 10px;
    padding: 5px 10px;
    border: 1px solid var(--wb-accent-color-light);
    border-radius: 8px;
    background: var(--wb-textbox-color);
    font-size: 0.85em;
  }

  .hit {
    padding: 3px 10px;
    font-size: 0.85em;
  }

  .hit-line {
    color: var(--wb-accent-text-color);
  }

  .hit-text {
    overflow: hidden;
    color: var(--wb-accent-text-color);
    font-size: 0.9em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  mark {
    border-radius: 3px;
    background: color-mix(in srgb, var(--wb-accent) 22%, transparent);
    color: var(--wb-accent);
  }

  .splitter {
    position: relative;
    background: var(--wb-background-color);
  }

  .splitter::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 3px;
    width: 1px;
    background: var(--wb-accent-color-light);
  }

  /* main: chrome-style tabs over the active view */

  .main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--wb-dirt);
  }

  .tabs {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    padding: 5px 6px 0;
    background: var(--wb-background-color);
  }

  .tab {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    max-width: 12rem;
    padding: 5px 8px;
    border-radius: 10px 10px 0 0;
    background: var(--wb-accent-color-light);
    color: var(--wb-accent-text-color);
  }

  .tab.on {
    background: var(--wb-editor-content-bg);
    color: var(--wb-text-color);
  }

  .tab-main {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .tab-icon,
  .tab-x,
  .tab-tool {
    display: flex;
    flex-shrink: 0;
    font-size: 14px;
  }

  .tab-title {
    overflow: hidden;
    font-size: 0.78rem;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  button.tab-x {
    opacity: 0.6;
  }

  .tab-tool {
    align-self: center;
    padding: 0 6px;
    color: var(--wb-accent-text-color);
  }

  .graph-loading {
    flex: 1;
    background: var(--wb-editor-content-bg);
  }

  /* status bar (widget/WindowStatusBar.svelte) */

  .status-bar {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 20px;
    padding: 0 10px;
    border-top: 1px solid var(--wb-accent-color-light);
    background-color: var(--wb-background-accent-color);
    color: var(--wb-accent-text-color);
    font-size: 0.7em;
    white-space: nowrap;
  }

  .save-indicator {
    display: flex;
    align-items: center;
    align-self: stretch;
    margin-left: -10px;
    padding: 0 8px;
    background-color: color-mix(in srgb, var(--wb-accent) 20%, transparent);
    color: var(--wb-syntax-wiki);
    font-size: 0.9em;
    letter-spacing: 0.02em;
  }

  .filepath {
    display: flex;
    min-width: 0;
    overflow: hidden;
  }

  .path-dir {
    opacity: 0.7;
  }

  .path-sep {
    margin: 0 3px;
    opacity: 0.4;
  }

  .path-filename {
    color: var(--wb-text-color);
  }

  @media (max-width: 900px) {
    .body {
      grid-template-columns: 40px minmax(0, 1fr) 7px minmax(0, 2fr);
    }

    .right-split,
    .right-side,
    .extra {
      display: none;
    }
  }

  @media (max-width: 600px) {
    .body {
      grid-template-columns: 36px minmax(0, 1fr);
      height: 22rem;
    }

    .left-split,
    .left-side,
    .filepath {
      display: none;
    }
  }
</style>
