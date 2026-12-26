: title    :: Settings
: tldr     :: "app preferences, organized by area, persisted per vault."
: hypernym :: [[app]]

Settings is where you tune the app to your taste: how it looks, how links and search behave, which tools are on, and how files are handled. Open it with `Cmd+,` or the gear at the bottom of the left activity bar. A sidebar lists the pages in two groups, General and Tools; each page covers one area. The filter box at the top of the sidebar narrows the list to the pages whose name or text matches what you type, including the text on each tool's page. Changes apply and save as you make them.

Most settings are app preferences and persist per vault. The Vault and Jot pages, and part of the Knowledge Tree page, edit the vault's `config.toml` instead, so that behavior travels with the vault across every WikiBonsai tool (see [[config]]).

## Pages

- **General**: a short overview and the Debug toggle, which shows the developer console (see [[dev-panel]]).
- **Vault**: the vault name, which files belong to the vault, and the shared `config.toml` settings. See below.
- **Multiplex**: the focus runner, the light that runs along a pane's border when it takes focus (and pulses graph edges). Turn it off to stop the animation.
- **Files**: untitled names, automatic tabs, confirmation prompts, and what happens when a name is taken or a file is deleted. See below.
- **Links**: how wikirefs render and behave, including link display (title or filename), always-open-in-new-tab, unlinked-mention matching, hover preview for every view, and an HTTPS-only switch for web links. See [[links]].
- **Search**: boost weights for filename, body, and metadata, fuzzy tolerance, and the result limit. See [[search]].
- **Appearance**: the theme (Light, Dark, Day Garden, or Dark Forest), the look (Islands or Classic, see [[workspace]]), and an accent color picker with a Reset button once you pick a color. Until you pick a theme, the app follows your system's light or dark setting.
- **Hotkeys**: view, filter, and rebind keyboard shortcuts. See [[hotkeys]].
- **Tools**: enable or disable each tool. A disabled tool is hidden from the sidebar and its commands stop working.
- **Per-tool pages**: each tool has its own page under Tools with that tool's settings, a hover-preview toggle where its view supports one, and its [[hotkeys]] section. The Editor page holds Auto save (see [[editor]]).

## Files

The Files page covers how documents are handled:

- **Name for untitled docs**: when you create a doc without a name (and its [[doctypes]] has no name pattern), generate either a zettel id (a timestamp, always unique) or a deduped `untitled` name.
- **Automatic tabs**: open a file when you create it, open the note a `jot` lands in, and close a tab when its file is deleted. A deleted file's tab with unsaved edits stays open so you can save a copy.
- **Confirmations**: a master switch plus a per-action list of which actions ask before they run, grouped into file operations and knowledge base operations. Choosing "don't show this again" on a prompt turns that action off here. The **Name already in use** dialog and its name field always ask; the master switch does not change them.
- **When a name is already in use**: the default policy, on create or rename, for a name another file already has. The choices are Ask every time (the default), Open existing, Pick another name, Overwrite (the other file is deleted), and Abort.
- **When a file is deleted**: Move to the trash (the default) or Delete permanently. This applies to every delete, including the file an overwrite replaces. The trash can be undone; a permanent delete cannot.

## Vault

The Vault page edits the vault's `config.toml`, which is shared across every WikiBonsai tool and saved live:

- **Vault name**: the vault's name as `config.toml` records it (`[vault].name`). The name in the vault list is separate (see [[vaults]]).
- **Membership**: which files belong to the vault for indexing, links, the tree, and search. You list include and exclude patterns, one per line. A pattern can be an exact path, a folder, or a glob like `*.tmp.md`. An include pattern re-admits a file that an exclude pattern would drop. Leave both empty to keep everything.
- **Shared config**: lint, attribute, knowledge tree, and jot settings that also live in `config.toml`.
- **Change vault**: shows the open vault's path, with a **Select Vault** button that returns to the vault picker.

Settings persist in the vault's `.tendr/` directory, so each vault keeps its own preferences.
