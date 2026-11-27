<script lang='ts'>
  // a css-drawn tendr app window open on one note, in the islands look: topbar,
  // activity rail, left sidebar, tabbed main pane, right sidebar, status bar
  // (tendr-app routes/+page.svelte layout).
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

  type RailAction = 'zen' | 'graph' | 'wizard' | 'jot' | 'daily';

  // the default rails (tendr-app widget/activity-bar.ts DEFAULT_RAILS)
  const RAIL_LEFT: Tab<RailAction>[] = [
    { id: 'zen', icon: 'zen', label: 'Zen mode' },
    { id: 'graph', icon: 'graph', label: 'Graph' },
  ];

  const RAIL_RIGHT: Tab<RailAction>[] = [
    { id: 'wizard', icon: 'wand', label: 'Wizard' },
    { id: 'jot', icon: 'jot', label: 'Jot' },
    { id: 'daily', icon: 'daily', label: 'Daily note' },
  ];

  export let left: LeftView = 'semtree';
  export let right: RightView = 'back';
  export let mode: EditorMode = 'live';
  export let mainTab: MainTab = 'note';
  export let graphKind: GraphKind = 'hybrid';
  // when set, the rail's Zen button works (and is highlighted) and calls this
  export let onZen: (() => void) | null = null;

  // the corner toggles collapse and reopen each sidebar (routes/+page.svelte toggleSidebar)
  let leftOpen: boolean = true;
  let rightOpen: boolean = true;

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

  function runAction(id: RailAction): void {
    if (id === 'zen') {
      if (onZen) onZen();
      else zenOn = true;
    } else if (id === 'graph') {
      openGraph();
    } else if (id === 'daily') {
      openDaily();
    } else {
      overlay = id;
    }
  }

  // zen is lit only when it hands off to the page (onZen); the others while their view is up
  function actionOn(id: RailAction, tab: MainTab, open: Overlay): boolean {
    if (id === 'zen') return onZen !== null;
    if (id === 'graph' || id === 'daily') return tab === id;
    return open === id;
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

<div class="window tendr-app" class:left-closed={!leftOpen} class:right-closed={!rightOpen} role="group" aria-label="tendr app window showing the note {NOTE_NAME}">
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
  <!-- the frame's top edge: each sidebar's toggle sits in the corner over its rail, its icon strip above the sidebar -->
  <div class="topbar">
    <button class="strip-btn toggle-left" title="Toggle left sidebar" aria-label="Toggle left sidebar" aria-pressed={leftOpen} on:click={() => (leftOpen = !leftOpen)}>{@html leftOpen ? APP_ICONS.leftBarOpen : APP_ICONS.leftBarClosed}</button>
    <div class="top-left">
      {#each LEFT_TABS as tab (tab.id)}
        <button class="strip-btn" class:on={left === tab.id} title={tab.label} aria-label={tab.label} aria-pressed={left === tab.id} on:click={() => (left = tab.id)}>{@html APP_ICONS[tab.icon]}</button>
      {/each}
    </div>
    <div class="top-right">
      {#each RIGHT_TABS as tab (tab.id)}
        <button class="strip-btn" class:on={right === tab.id} title={tab.label} aria-label={tab.label} aria-pressed={right === tab.id} on:click={() => (right = tab.id)}>{@html APP_ICONS[tab.icon]}</button>
      {/each}
    </div>
    <button class="strip-btn toggle-right" title="Toggle right sidebar" aria-label="Toggle right sidebar" aria-pressed={rightOpen} on:click={() => (rightOpen = !rightOpen)}>{@html rightOpen ? APP_ICONS.rightBarOpen : APP_ICONS.rightBarClosed}</button>
  </div>
  <div class="body">
    <nav class="rail" aria-label="left activity rail">
      {#each RAIL_LEFT as item (item.id)}
        <button class="rail-btn" class:on={actionOn(item.id, mainTab, overlay)} title={item.label} aria-label={item.label} on:click={() => runAction(item.id)}>{@html APP_ICONS[item.icon]}</button>
      {/each}
      <span class="gap"></span>
      <button class="rail-btn" class:on={overlay === 'info'} title="Info" aria-label="Info" on:click={() => (overlay = 'info')}>{@html APP_ICONS.info}</button>
      <span class="rail-btn demo-off" aria-disabled="true" title="Settings (not in this demo)">{@html APP_ICONS.settings}</span>
    </nav>

    <aside class="side left-side">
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

    <div class="left-split" aria-hidden="true"></div>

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

    <div class="right-split" aria-hidden="true"></div>

    <aside class="side right-side">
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

    <nav class="rail rail-right" aria-label="right activity rail">
      {#each RAIL_RIGHT as item (item.id)}
        <button class="rail-btn" class:on={actionOn(item.id, mainTab, overlay)} title={item.label} aria-label={item.label} on:click={() => runAction(item.id)}>{@html APP_ICONS[item.icon]}</button>
      {/each}
    </nav>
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
  /* the islands look (tendr-app gui/state/chrome.ts): a frame of rail-width edges on
     all four sides, and panes that float on it as rounded islands split by gaps */
  .window {
    --frame-edge: 34px;
    --island-gap: 6px;
    --island-radius: 8px;
    --left-col: minmax(0, 20fr);
    --left-gap: var(--island-gap);
    --right-col: minmax(0, 20fr);
    --right-gap: var(--island-gap);
    --cols: var(--frame-edge) var(--left-col) var(--left-gap) minmax(0, 60fr) var(--right-gap) var(--right-col) var(--frame-edge);
    overflow: hidden;
    border: 1px solid var(--wb-accent-color-light);
    border-radius: 12px;
    background: var(--wb-background-accent-color);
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
    padding: 0.5rem 0.85rem 0.15rem;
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

  /* zen fills the topbar, the panes, and the status bar */
  .zen-body {
    display: flex;
    height: calc(26rem + 2 * var(--frame-edge));
    margin: 0 var(--island-gap) var(--island-gap);
    overflow: hidden;
    border-radius: var(--island-radius);
  }

  /* the topbar shares the body's columns, so each strip sits over its sidebar */
  .topbar {
    display: grid;
    grid-template-columns: var(--cols);
    align-items: center;
    height: var(--frame-edge);
  }

  /* every icon sits in a 34px square like the corner toggle's cell, so strips,
     rails, and toggles all space 8px apart (34 - 26) */
  .top-left,
  .top-right {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .top-left {
    padding-left: 4px;
  }

  .top-right {
    padding-right: 4px;
  }

  /* the toggles sit in the corner cells, centered over the rails */
  .toggle-left,
  .toggle-right {
    justify-self: center;
  }

  .toggle-left {
    grid-column: 1;
  }

  .toggle-right {
    grid-column: -2;
  }

  .top-left {
    grid-column: 2;
  }

  .top-right {
    grid-column: 6;
    justify-content: flex-end;
  }

  /* a collapsed sidebar's strip is put away into its toggle */
  .top-left,
  .top-right {
    clip-path: inset(0);
    transition: transform 0.2s ease-out, clip-path 0.2s ease-out;
  }

  .left-closed .top-left {
    clip-path: inset(0 0 0 100%);
    transform: translateX(-100%);
    pointer-events: none;
  }

  .right-closed .top-right {
    clip-path: inset(0 100% 0 0);
    transform: translateX(100%);
    pointer-events: none;
  }

  /* a collapsed sidebar and its gap close to nothing (tendr-app's 0.2s pane width) */
  .window.left-closed {
    --left-col: minmax(0, 0fr);
    --left-gap: 0px;
  }

  .window.right-closed {
    --right-col: minmax(0, 0fr);
    --right-gap: 0px;
  }

  .topbar,
  .body {
    transition: grid-template-columns 0.2s ease-out;
  }

  .body {
    display: grid;
    grid-template-columns: var(--cols);
    height: 26rem;
  }

  /* activity rails: the frame's left and right edges */

  .rail {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 4px 0;
  }

  .rail-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 6px;
    color: var(--wb-accent-text-color);
    font-size: 17px;
  }

  button.rail-btn:hover,
  .rail-btn.on {
    background: var(--wb-accent-color-light);
    color: var(--wb-text-color);
  }

  /* sidebars: islands holding the active view */

  .side {
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    border-radius: var(--island-radius);
    background: var(--wb-background-color);
  }

  .strip-btn {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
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

  /* main: one island, pill tabs over the active view */

  .main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    border-radius: var(--island-radius);
    background: var(--wb-dirt);
  }

  .tabs {
    display: flex;
    align-items: center;
    padding-right: 6px;
    background: var(--wb-background-color);
  }

  .tab {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    max-width: 12rem;
    margin: 4px 0 4px 4px;
    padding: 4px 10px;
    border-radius: 6px;
    color: var(--wb-accent-text-color);
  }

  .tab:hover {
    background: color-mix(in srgb, var(--wb-accent-color-light) 55%, transparent);
  }

  .tab.on {
    background: var(--wb-accent-color-light);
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
    padding: 0 6px;
    color: var(--wb-accent-text-color);
  }

  .graph-loading {
    flex: 1;
    background: var(--wb-editor-content-bg);
  }

  /* status bar (widget/WindowStatusBar.svelte): the frame's bottom edge */

  .status-bar {
    display: flex;
    align-items: center;
    gap: 12px;
    height: var(--frame-edge);
    padding: 0 10px;
    color: var(--wb-accent-text-color);
    font-size: 0.8em;
    white-space: nowrap;
  }

  /* a rounded badge centered in the frame's corner */
  .save-indicator {
    display: flex;
    align-items: center;
    height: 22px;
    margin-left: -4px;
    padding: 0 8px;
    border-radius: 4px;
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
    .window {
      --left-col: minmax(0, 1fr);
      --cols: var(--frame-edge) var(--left-col) var(--left-gap) minmax(0, 2fr) var(--frame-edge);
    }

    .right-split,
    .right-side,
    .top-right,
    .toggle-right,
    .extra {
      display: none;
    }
  }

  @media (max-width: 600px) {
    .window {
      --cols: var(--frame-edge) minmax(0, 1fr) var(--frame-edge);
    }

    .body {
      height: 22rem;
    }

    .left-split,
    .left-side,
    .top-left,
    .toggle-left,
    .filepath {
      display: none;
    }
  }
</style>
