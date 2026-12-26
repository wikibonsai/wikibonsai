: title    :: Vaults
: tldr     :: "open, create, and manage the folders that hold your vaults."
: hypernym :: [[i.app]]

A vault is a folder on disk that holds your markdown files, media, and [[config]] files. The app opens one vault at a time. Everything you do in the app reads and writes files inside that folder.

## The Vault Picker

On launch the app reopens your last vault directly. When there is no last vault, or it cannot open, the app shows the vault picker instead: your vaults on the left, and **Create** and **Open** on the right. From the picker you can:

- **Open** a listed vault by clicking it.
- **Create** a new vault, or **Open** an existing folder (see below).
- **Rename vault** changes the vault's name in the list, from the vault's **More…** menu. The folder itself is untouched.
- **Remove from list** takes a vault off the list, from the same menu. The folder itself is untouched.
- **Reveal in Finder** (named for your OS) shows the folder, from the same menu.

The vault list and the last opened vault persist across app restarts. A folder joins the list only when you create or open it in the app. The home folder itself and the root of a disk cannot be vaults; pick a folder inside them.

## Missing Vaults

Opening a vault never creates its folder or its marker. If a listed vault's folder or its `.tendr/` marker has been deleted or moved, the vault stays on the list, marked missing with the reason shown under its path. Clicking it shows a toast (**Cannot open**) with that reason instead of opening it. Put the folder back, or remove the vault from the list.

## Setting Up a Vault

A folder becomes a vault when it holds a `.tendr/` folder at its root. That folder is the vault marker.

**Create** asks for a vault name, a location, and an optional starter. The new vault is a folder with that name inside the location. If that folder already holds files, you confirm before the app uses it. If it is already a vault, the app offers to open it instead.

- **No starter** (the default): writes just the marker (`.tendr/` and its `.gitignore`), nothing else. You bring your own structure, and the config stays editable once the vault is open.
- **From a starter**: seed the vault from a [transplant-starter](https://github.com/wikibonsai/transplant-starters) template, which brings its own config. Starters are fetched from the registry. If the registry cannot be reached, the app falls back to starters bundled with the build and says why. Either way the app gathers every file before it writes any, so a failed download leaves nothing behind. The vault's provenance (the starter's name, its commit, its source, and when the vault was created) is recorded in `.tendr/starter.json`.

**Open** picks an existing folder. A folder that is already a vault opens as it is. Any other folder gets the marker first, then opens.

## Switching Vaults

The caret beside the vault's name at the top of the [[file-tree]] lists your other vaults, plus **Create new vault**. A vault that cannot open is greyed out, and hovering it shows why. Before the app switches, it saves your unsaved edits or asks about each one (**Unsaved edits**), depending on the Auto save setting (see [[editor]]). The Vault page in [[settings]] also has a **Select Vault** button that returns to the vault picker; the same question is asked on the way there, and **Cancel** returns you to the open vault.

## External Edits

The vault stays yours: edit it with any tool while the app is open. A file watcher picks up outside changes and keeps the app in sync.

- Created, modified, and removed files update the [[caudex-index]] and every affected view.
- An open tab refreshes with outside edits when it has no unsaved changes. If it does have unsaved changes, a banner offers **Reload from disk** or **Keep yours** instead of overwriting either side (see [[editor]]).
- Editing a [[config]] file reloads the config live.

The app recognizes its own writes and ignores them, so saving in the app never bounces back as a phantom external change.

## The `.tendr/` Directory

`.tendr/` at the vault root is the vault marker. It also holds app-local state: the [[workspace]] layout (`multiplex.json`), unsaved edits (`documents.json`), and [[settings]] (`settings.json`). Its `.gitignore` and a starter's `starter.json` are meant to be committed. The rest stays local to your machine.
