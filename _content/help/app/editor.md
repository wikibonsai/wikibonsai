: title    :: Editor
: tldr     :: "a markdown editor with three modes: raw edit, live render-as-you-type, and full preview."
: hypernym :: [[tools]]

The editor is where you write your notes. It is a plain markdown editor, so what you type is just markdown text. It also understands WikiBonsai syntax while you write: `[[wikirefs]]`, `:caml::attributes`, and `#tags` are recognized as you type, and links are colored by their target's doctype (see [[links]]). You use it to draft notes, follow links, and switch between editing the source and seeing it rendered.

The editor is built on CodeMirror.

## Modes

Each note opens in one of three modes:

- **Edit**: the raw markdown source with syntax highlighting. Nothing is hidden.
- **Live**: the source stays editable, but each piece of syntax renders in place as you type, and the line under the cursor shows its raw source. Wikilinks show their target's title or filename (a [[links]] display choice) in the target's doctype color, embeds render inline, and callouts, tables, math (KaTeX), mermaid diagrams, and CriticMarkup all render where they sit. Attributes fold into a dim `::` marker, and yaml frontmatter into a `⋯` marker, until the cursor enters them.
- **Preview**: the fully rendered markdown, with no editable source. Switching between preview and the source keeps your place in the note.

Each tab can set its own mode from the toolbar, and keeps it across restarts. Double-click a mode button to make that mode the default: every open tab switches to it, and new tabs open in it. See [[markdown]] for what renders in live and preview mode.

## Formatting

Three hotkeys toggle inline formatting around the current selection:

- `Cmd+B` toggles bold.
- `Cmd+I` toggles italic.
- `Cmd+E` toggles inline code.

Each key wraps the selection if it is not already wrapped, and removes the markers if it is. With no selection, the key drops an empty pair and places the cursor between the markers so you can type inside. Whether bold and italic use asterisks or underscores is an editor setting in [[settings]].

You can also wrap a selection by typing an emphasis marker over it. With text selected, typing `*`, `_`, `` ` ``, or `~` wraps the selection in that marker instead of replacing it. The wrapped text stays selected, so a second keypress nests: `*word*` becomes `**word**` (bold). This fires only when text is selected, so typing a lone `*` for a list or an emphasis start is left alone. It is separate from bracket auto-closing.

## Folding

You can collapse sections of a note using the fold chevrons in the gutter, or the standard fold keybindings. Headings, code fences, blockquotes, and tables fold. List items fold too, so the outline in an index file collapses like a subtree, matching the [[knowledge-tree]] view. Hiding the fold gutter in [[settings]] turns folding off.

## Completion

- `[[` completes filenames across the vault.
- `[[file#` completes that file's headers (see [[header-links]]).
- `: ` at the start of a line completes the attribute keys that hold links elsewhere in the vault (see [[attrs]]).

## Navigating

- Ancestor breadcrumbs along the top show the note's path through the [[knowledge-tree]], ending in the note in the tab. Its children list along the bottom. Both are clickable. A tab whose file is gone takes its title from its own text (the title attribute, else the filename).
- `Cmd+[` / `Cmd+]`, or the arrows in the editor toolbar, walk back and forward through your navigation history.

## Finding

`Cmd+F` finds in the file and `Cmd+Alt+F` finds and replaces, with a match-case toggle and a match count. `Cmd+G` / `Cmd+Shift+G` step through matches. In preview mode, `Cmd+F` opens a find bar over the rendered text; it ignores case. Matches picked in the [[search]] or [[tags]] views carry their highlights into the editor when you jump to them, and an occurrence picked in the [[context]] views opens its note at that line.

## Writing Helpers

Brackets auto-close (a toggle in [[settings]]), and `Tab` / `Shift+Tab` indent and outdent lines; `Tab` accepts an open completion first.

Dropping a file from Finder onto the editor leaves the note as it is: a notice points you to the [[file-tree]], where a drop copies the file into the vault. Dragged text still drops as text.

## Saving

An edit stays in its tab until it is written to disk. **Auto save**, on the Editor page of [[settings]] (on by default), decides when that happens:

- **On**: the app writes an edit about two seconds after your last keystroke, when you switch tabs, when the tab or its pane closes, and before a rename or move rewrites files.
- **Off**: nothing writes an edit for you. It stays in the tab, marked unsaved, until you save it, choose **Keep yours** on a conflict banner, or save a copy.

`Cmd+S`, the view menu's **Save**, and the **unsaved** button in the status bar save the note. A save that fails shows an error and leaves the edit in the tab. A tab whose text matches the saved file counts as clean, so undoing back to the saved text clears **unsaved** without writing anything.

With Auto save off, closing a tab with unsaved edits, or switching [[vaults]], asks about each unsaved note: **Save**, **Discard**, **Save a copy…** or **Cancel**. The pane menu's **Close View** asks once for all of its unsaved tabs: **Save and close**, **Close without saving**, or **Cancel**. Cancel keeps every tab as it was.

If a note changes on disk while its tab holds unsaved edits, a banner offers **Reload from disk** or **Keep yours**, and no save lands until you choose.

If the file is deleted on disk, the tab shows **File deleted from disk** and the status bar reads **deleted**. No save recreates the file. Instead, `Cmd+S` and the view menu's **Save** open a Save As picker for a copy, named after the file and opened in the note's own folder; a copy saved inside the vault becomes a new note, and the tab switches to it: from then on the tab is that note, clean, saved like any other. A copy saved outside the vault is a plain file: the tab stays on the deleted file, turns clean and closes without asking, and typing in it again makes closing ask again (**File deleted**: **Cancel**, **Save As…**, or **Close**). A copy that cannot land shows a toast. With **Auto-close deleted files** on (Files page of [[settings]]), a deleted tab with no unsaved edits closes by itself, and `Cmd+Shift+T` does not bring it back.

When a file is overwritten through the **Name already in use** dialog (see [[file-tree]]), the tabs on the replaced note are flagged deleted the same way. A tab with no unsaved edits then shows the note that lands at that path, or closes when that note already has a tab, in which case focus moves there. A tab with unsaved edits keeps them, flagged deleted. An overwritten folder carries the clean tabs inside it to the same paths under the folder that lands.

Quitting with `Cmd+Q` or the app menu's **Quit**, or closing the window, saves before the app exits. With Auto save on, unsaved edits are written to their notes. With it off, they are kept in the vault's session file and come back, still unsaved, the next time the vault opens (see [[workspace]]).

Quitting from the Dock, logging out, or shutting down closes the app without that step. The session file is written about a second after each edit, so at most about the last second of typing can be lost. Earlier unsaved edits come back on the next launch, and with Auto save on they are saved about two seconds after launch. If a note changed on disk while the app was closed, its restored edits stop at the conflict banner instead.
