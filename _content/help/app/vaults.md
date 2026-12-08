: title    :: Vaults
: tldr     :: "open, create, and manage the folders that hold your vaults."
: hypernym :: [[i.app]]

A vault is a folder on disk that holds your markdown files, media, and [[config]] files. The app opens one vault at a time. Everything you do in the app reads and writes files inside that folder.

## The Vault Picker

On launch the app shows the vault picker, or reopens your last vault directly. From the picker you can:

- **Open** a vault from the recent list, or browse for a new folder.
- **Rename** a vault's display name inline. The folder itself is untouched.
- **Remove** a vault from the list. The folder itself is untouched.
- **Reveal** a vault in Finder.

The recent list and the last opened vault persist across app restarts.

## Setting Up a Vault

A folder becomes a vault when it holds a `.tendr/` folder at its root. That folder is the vault marker. When you point the app at a plain folder, you can set it up two ways:

- **Fresh**: writes just the marker (`.tendr/` and its `.gitignore`), nothing else. You bring your own structure.
- **From a starter**: seed the vault from a [transplant-starter](https://github.com/wikibonsai/transplant-starters) template. Starters are fetched from the registry. If you are offline, the app falls back to starters bundled with the build. Either way the setup is atomic, so you never get a half-written vault, and its provenance (starter name, version, time) is recorded in `.tendr/starter.json`.

## External Edits

The vault stays yours: edit it with any tool while the app is open. A file watcher picks up outside changes and keeps the app in sync.

- Created, modified, and removed files update the [[caudex-index]] and every affected view.
- An open tab refreshes with outside edits when it has no unsaved changes. If it does have unsaved changes, the conflict is surfaced instead of overwriting either side.
- Editing a [[config]] file reloads the config live.

The app recognizes its own writes and ignores them, so saving in the app never bounces back as a phantom external change.

## The `.tendr/` Directory

`.tendr/` at the vault root is the vault marker. It also holds app-local state: [[workspace]] layout and [[settings]]. Its `.gitignore` and a starter's `starter.json` are meant to be committed. The rest stays local to your machine.
