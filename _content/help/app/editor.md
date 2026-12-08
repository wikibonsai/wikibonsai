: title    :: Editor
: tldr     :: "a markdown editor with three modes: raw edit, live render-as-you-type, and full preview."
: hypernym :: [[tools]]

The editor is where you write your notes. It is a plain markdown editor, so what you type is just markdown text. It also understands WikiBonsai syntax while you write: `[[wikirefs]]`, `:caml::attributes`, and `#tags` are recognized as you type and colored by the target's doctype (see [[links]]). You use it to draft notes, follow links, and switch between editing the source and seeing it rendered.

The editor is built on CodeMirror.

## Modes

Each note opens in one of three modes:

- **Edit**: the raw markdown source with syntax highlighting. Nothing is hidden.
- **Live**: the source stays editable, but each piece of syntax renders in place as you type. Wikilinks show their target's title with a doctype color dot, embeds render inline, and callouts, tables, math (KaTeX), mermaid diagrams, CriticMarkup, and the attribute box all render where they sit.
- **Preview**: the fully rendered markdown, with no editable source. The preview scrolls in sync with the source.

Each tab can set its own mode from the toolbar. The status bar toggle sets the mode for every tab at once. See [[markdown]] for what renders in live and preview mode.

## Formatting

Three hotkeys toggle inline formatting around the current selection:

- `Cmd+B` toggles bold.
- `Cmd+I` toggles italic.
- `Cmd+E` toggles inline code.

Each key wraps the selection if it is not already wrapped, and removes the markers if it is. With no selection, the key drops an empty pair and places the cursor between the markers so you can type inside.

You can also wrap a selection by typing an emphasis marker over it. With text selected, typing `*`, `_`, `` ` ``, or `~` wraps the selection in that marker instead of replacing it. The wrapped text stays selected, so a second keypress nests: `*word*` becomes `**word**` (bold). This fires only when text is selected, so typing a lone `*` for a list or an emphasis start is left alone. It is separate from bracket auto-closing.

## Folding

You can collapse sections of a note using the fold chevrons in the gutter, or the standard fold keybindings. Headings, code fences, blockquotes, and tables fold. List items fold too, so the outline in an index file collapses like a subtree, matching the [[knowledge-tree]] view.

## Completion

- `[[` completes filenames across the vault, including zombies (referenced names with no file yet).
- `[[file#` completes that file's headers (see [[header-links]]).
- `: ` at the start of a line completes known attribute keys.

## Navigating

- Ancestor breadcrumbs along the top show the note's path through the [[knowledge-tree]]. Its children list along the bottom. Both are clickable.
- `Cmd+[` / `Cmd+]` walk back and forward through your navigation history.

## Finding

`Cmd+F` finds in the file, `Cmd+Alt+F` finds and replaces, with case, regex, and whole-word toggles. `Cmd+G` / `Cmd+Shift+G` step through matches. Matches picked in the [[search]], [[tags]], or [[context]] views carry their highlights into the editor when you jump to them.

## Writing Helpers

Brackets auto-close, `Tab` / `Shift+Tab` indent and outdent list items, and format-on-save is available in [[settings]]. Edits autosave to disk; `Cmd+S` saves on demand.
