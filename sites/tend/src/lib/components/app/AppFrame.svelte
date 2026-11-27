<script lang='ts'>
  // window chrome around a focused slice of the app, in the app's palette and its
  // islands look; the title bar reads like the full window's (AppWindow)
  import { NOTE_NAME, VAULT_NAME } from '$lib/data/app-sample';

  // accessible description of what the slice shows
  export let label: string;
  // body height (css length); 'auto' sizes to the content
  export let height: string = '20rem';
  // narrow screens: the body grows to fit its stacked columns
  export let stack: boolean = false;
</script>

<figure class="frame tendr-app" aria-label={label}>
  <div class="titlebar">
    <span class="dot red"></span>
    <span class="dot yellow"></span>
    <span class="dot green"></span>
    <span class="title">{NOTE_NAME} · {VAULT_NAME}</span>
  </div>
  <div class="frame-body" class:stack style="--h: {height}"><div class="island"><slot></slot></div></div>
</figure>

<style>
  .frame {
    margin: 0;
    overflow: hidden;
    border: 1px solid var(--wb-accent-color-light);
    border-radius: 12px;
    background: var(--wb-background-accent-color);
    font-size: 14px;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.3), 0 0 60px var(--shadow-accent-soft);
  }

  .titlebar {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.45rem 0.75rem;
  }

  .dot {
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 50%;
  }

  .red { background: #ff5f57; }
  .yellow { background: #febc2e; }
  .green { background: #28c840; }

  .title {
    flex: 1;
    margin-right: 2rem;
    overflow: hidden;
    color: var(--wb-accent-text-color);
    font-size: 0.72rem;
    text-align: center;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* the slice floats on the frame as one island; a multi-pane slice splits it
     into islands of its own, gap by gap */
  .frame-body {
    height: var(--h);
    display: flex;
    min-height: 0;
    padding: 0 6px 6px;
    overflow: hidden;
    text-align: left;
  }

  .island {
    display: flex;
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    border-radius: 8px;
  }

  @media (max-width: 700px) {
    .frame-body.stack {
      height: auto;
    }
  }
</style>
