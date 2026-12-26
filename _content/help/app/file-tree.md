: title    :: File Tree
: tldr     :: "the plain folder view of the vault, with vault-aware file operations."
: hypernym :: [[tools]]

The file tree shows the vault as it is on disk: folders, markdown, and media. It is the file layout. This is different from the [[knowledge-tree]], which shows how your topics relate in concept rather than where files sit on disk.

File operations in the tree are vault-aware. Renaming a note rewrites the links to it, every change keeps the [[caudex-index]] in sync, and a delete follows your delete setting.

## The Vault Row

The vault's name sits at the top of the tree. Click it to select the vault root, so a new file or folder lands at the top level. Right-click it for **New File**, **New Folder**, and **Reveal in Finder**: the same menu as the empty space below the rows. The vault root itself has no **Rename** or **Delete**.

The caret before the name opens the vault switcher: a menu of your other vaults, plus **Create new vault**. Pick a vault to switch to it. With Auto save off, each note with unsaved edits asks first whether to save it. A vault that cannot open stays in the menu, greyed out, and its hover text says why. See [[vaults]] for creating, opening, and switching vaults.

The right end of the row shows the index state. A small loader spins while the index builds. Links find notes by filename, so the index refuses to build while two files share a filename (see [[caudex-index]]). When that happens, a badge on the row counts the files involved, each copy's row gets an error border, and a toast offers **Show in file tree**. Click the badge to list each shared filename with its paths, and click a path to reveal that file in the tree. Rename or delete one of the copies to fix it.

## Toolbar

- **New file** and **New folder** create in the selected location (see Creating below).
- **Follow** keeps the tree on the active note: opening a note expands its folders and moves the cursor onto its row. It is on by default.
- **Expand all** and **Collapse all** open or close every folder.

Expanded folders and the follow toggle persist per pane.

## Opening and Selecting

- Click a file to open it in a new tab, or bring its tab forward if it is already open. `Cmd+Click` opens it in the current tab instead; the new-tab setting under [[links]] swaps the two. Media opens in the [[file-viewer]]; every other file opens in the [[editor]].
- Click a folder to expand or collapse it.
- `Shift+Click` selects a range of rows. `Cmd+Click` on a folder adds it to the selection, and once a selection is started, `Cmd+Click` on a file adds it too.
- Hovering a row reveals a `⠿` handle. Click it to select the row without opening it. Drag it to move the row.
- Right-click a row for **Rename**, **Delete**, and **Reveal in Finder** (named for your OS: **Reveal in File Explorer** on Windows, **Open Containing Folder** on Linux). Folders and the empty space also offer **New File** and **New Folder**.

Rows show an icon for each file type, picked by extension. Hovering a markdown row can show a preview of the note: turn on **Hover preview** on the File Tree page of [[settings]] (it is off by default). The view is virtualized, so very large vaults scroll smoothly.

## Keyboard

When the tree's pane has focus:

- `ArrowUp` and `ArrowDown` move the cursor. Hold `Shift` to extend the selection.
- `ArrowRight` expands a folder. `ArrowLeft` collapses a folder, or moves from a file to its parent folder.
- `Space` opens a file as a click does (`Shift+Space` as `Cmd+Click` does) or expands and collapses a folder.
- `Enter` or `F2` renames the row.
- `Escape` cancels a drag in progress.

## Creating

Use the toolbar buttons, or right-click a folder or the empty space and choose **New File** or **New Folder**. A name field opens at the top of the selected location: the selected folder, the folder of the selected file, or the vault root. It starts out holding a placeholder name such as `untitled.md` or `New Folder` (a taken placeholder gets a counter, like `untitled1.md`). For a file, the part before `.md` is selected, so typing replaces just the name. Type a name and press `Enter`. `Escape` or clicking away cancels.

- A file name with no extension becomes a markdown note: `ideas` creates `ideas.md`.
- A note whose name matches a doctype prefix is scaffolded from that doctype's template, in the folder you chose (see [[doctypes]]).
- With **Auto-open created files** on (the default), a new file opens right away. The setting is on the Files page of [[settings]].

## Renaming

Double-click a row, press `Enter` or `F2`, or choose **Rename** from the context menu. The row turns into a name field holding the current name, with the part before the extension selected. Press `Enter` to rename. `Escape` or clicking away cancels. The row keeps its old name until the rename lands, and a slow rename shows "renaming…" in the status bar.

- Renaming a note rewrites every `[[wikiref]]` to it across the vault.
- A note renamed to a bare name stays a markdown note: `ideas` becomes `ideas.md`.
- A new extension changes the file's type, so the app asks first (**Change file extension?**).
- Renaming a folder changes no links: the notes inside keep their names, so links to them still resolve.
- A media file or any other non-markdown file renames on disk only. Links and embeds that name it are not rewritten.

While the index is refused because two files share a filename, a link cannot say which copy it means. So a rename of one of those copies renames the file alone, and a notice says the links to its old name stayed as they were. Renaming any other note is refused until the duplicate is fixed, and a toast says why.

## Moving

Drag a row by its `⠿` handle onto a folder to move it there, or onto the empty space below the rows to move it to the vault root. Dropping onto a file does nothing. Dragging a selected row moves every selected row with it, each settled in turn. A folder cannot move into its own subfolder: a toast (**Move refused**) says so and the folder stays where it was.

A drop into a folder that already holds that name opens the **Name already in use** dialog (see Taken Names below). The same happens when another folder in the vault holds a note of that name, since note names are unique across the vault.

A move keeps the file's name, so links to a moved note still resolve. A doctype can come from the folder a note sits in, so moving a note can change its type (see [[doctypes]]).

## Deleting

Choose **Delete** from the context menu. If several rows are selected and you right-click one of them, the delete covers them all. The app asks first, and the question follows the **When a file is deleted** setting on the Files page of [[settings]]:

- **Move to the trash** (the default) asks "Move "ideas.md" to the trash?" with a **Move to trash** button. The file goes to the system trash, where you can restore it.
- **Delete permanently** asks "Delete "ideas.md" permanently? This cannot be undone." with a **Delete** button.

A folder gets its own question, which names the folder "and all its contents". Several selected rows get one question that counts them ("N items"). If a note you are deleting has unsaved edits, the question names it too: the edits stay in its tab, so you can still save a copy. A deleted note's open tab shows **File deleted from disk** in the [[editor]]. With **Auto-close deleted files** on, the tab closes instead, unless it holds unsaved edits.

File and folder deletion each have a toggle under Confirmations on the Files page of [[settings]]. Turn one off to delete without being asked.

## Taken Names

Links find notes by name, so a note's name must be unique across the whole vault, ignoring letter case. The same goes for media files. When a name you give a file is one another file already has, the **Name already in use** dialog says where that file is and offers:

- **Open existing**: open the other file instead. Nothing is created, renamed, or moved.
- **Pick another name**: a name field opens so you can type a different name. This is the default button, so `Enter` picks it. A name that is taken too asks again. The dialog and this name field ask even with the confirmation master switch in [[settings]] off.
- **Overwrite**: remove the other file, then create, rename, or move. The other file goes where the delete setting says, and the dialog tells you which: "Overwrite moves that file to the trash." or "Overwrite deletes that file permanently. This cannot be undone."
- **Abort**: do nothing. Closing the dialog does the same.

The dialog opens from every path that names a file: **New File**, **Rename**, a drag onto a folder, a file dropped from Finder, a note created from a link in the [[editor]], and a create or rename in the [[knowledge-tree]]. After **Pick another name**, the name field's button says what the name does: **Move** for a drag, **Save** for a Finder drop, **Create** for a link.

When a folder holds the name, the dialog speaks of a folder and offers only **Pick another name**, **Overwrite**, and **Abort**. Overwrite then removes that folder with everything in it, and the dialog says so.

To skip the dialog, set **When a name is already in use** on the Files page of [[settings]] to one fixed answer. With **Pick another name** or **Abort** as the fixed answer, a short note beside the row says why nothing happened: "name exists, try another", "name exists, not created", "name exists, not renamed", "name exists, not moved", or "name exists, not copied".

## Dropping Files from Finder

Files dragged from Finder onto the tree are copied into the vault. They land in the folder under the pointer: a folder row is that folder, a file row is its folder, and the empty space below the rows is the vault root. A collapsed folder opens to show the new file. The original in Finder never changes.

A folder in the drop is not copied: a notice (**Folder not copied**) names it and asks you to drop the files inside it instead. The files beside it still land. A dropped file whose name the vault already holds opens the **Name already in use** dialog, once per file; there, **Pick another name** asks for a new name with a **Save** button. A copy that fails shows a toast that names the file.

## What the Tree Shows

The tree lists the files and folders in the vault folder that belong to the vault. The `[vault]` include and exclude patterns in your [[config]] decide which those are (edit them on the Vault page of [[settings]]). By default they leave out dotfiles, dot folders, and `node_modules`. The `.tendr/` folder is always left out, and symbolic links are never listed. Folders sort first, then files, each alphabetically.

To see everything, turn on **Show files outside the vault** on the File Tree page of [[settings]]. Files and folders outside the vault then appear faded.

A create, rename, move, copy, or delete shows in the tree the moment it lands. The tree also refreshes as files change on disk and whenever the app window regains focus.
