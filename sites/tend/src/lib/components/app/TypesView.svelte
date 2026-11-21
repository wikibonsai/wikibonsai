<script lang='ts'>
  // the type file lines behind one note (not an app view): active-reading is an entry, the
  // [doc] attrs list templates its attrs, and the compute rows fill some of them. the
  // focus lines pulse with the note in every other pane.
  import { ENTRY_TYPE_FILES, TOML_CLASS } from '$lib/data/app-doctypes';
</script>

<div class="types">
  {#each ENTRY_TYPE_FILES as file (file.name)}
    <div class="file-tab">{file.name}</div>
    <div class="toml">
      {#each file.lines as line (line.n)}
        <div class="toml-row">
          <span class="toml-ln">{line.n}</span>
          <span class="toml-line" class:note-focus={line.focus}>{#each line.tokens as [text, type]}<span class={TOML_CLASS[type]}>{text}</span>{/each}</span>
        </div>
      {/each}
    </div>
  {/each}
</div>

<style>
  .types {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    background: var(--wb-background-color);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.78em;
  }

  .file-tab {
    padding: 4px 10px;
    border-bottom: 1px solid var(--wb-accent-color-light);
    color: var(--wb-accent-text-color);
    font-size: 0.9em;
  }

  .file-tab:not(:first-child) {
    border-top: 1px solid var(--wb-accent-color-light);
  }

  .toml {
    padding: 2px 0;
    line-height: 1.45;
  }

  .toml-row {
    display: flex;
  }

  .toml-ln {
    flex: none;
    width: 2em;
    padding: 0 8px 0 4px;
    color: var(--wb-accent-text-color);
    text-align: right;
  }

  .toml-line {
    padding: 0 3px;
    overflow: hidden;
    color: var(--wb-text-color);
    text-overflow: ellipsis;
    white-space: pre;
  }
</style>
