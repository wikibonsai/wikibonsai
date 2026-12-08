: title    :: Settings
: tldr     :: "app preferences, organized by area, persisted per vault."
: hypernym :: [[app]]

Settings is where you tune the app to your taste: how it looks, how links and search behave, which tools are on, and how files are handled. Open it with `Cmd+,`, from the activity bar, or from the gear in the status bar. A sidebar lists the pages; each page covers one area.

Most settings are app preferences and persist per vault. A few pages (grouped under Vault) edit the vault's `config.toml` instead, so that behavior travels with the vault across every WikiBonsai tool (see [[config]]).

## Pages

- **General**: the Debug toggle, which turns on the developer console (see [[dev-panel]]).
- **Appearance**: theme (light, dark, or auto) and an accent color picker.
- **Tools**: enable or disable each tool. A disabled tool is hidden from the sidebar and its commands stop working.
- **Per-tool pages**: each enabled tool has its own page with that tool's settings, a hover-preview toggle for its view, and its [[hotkeys]] section.
- **Links**: how wikirefs render and behave, including hover preview, always-open-in-new-tab, link display (title or filename), and unlinked-mention matching. See [[links]].
- **Search**: fuzziness, result limits, and boost weights for filename, body, and metadata. See [[search]].
- **Files**: the default name for untitled docs, automatic tab opening and closing, confirmation prompts, and what to do when a name is already in use. See below.
- **Vault**: the vault name, which files belong to the vault, and the shared `config.toml` settings. See below.
- **Multiplex**: pane and layout behavior, including the focus animation.
- **Hotkeys**: view and rebind every keyboard shortcut. See [[hotkeys]].

## Files

The Files page covers how documents are handled:

- **Name for untitled docs**: when you create a doc without a name (and its [[doctypes]] has no name pattern), generate either a zettel id (a timestamp, always unique) or a deduped `untitled` name.
- **Automatic tabs**: open a file when you create it, open the note a `jot` lands in, and close a tab when its file is deleted.
- **Confirmations**: a master switch plus a per-action list of which actions ask before they run. Choosing "don't show this again" on a prompt turns that action off here.
- **When a name is already in use**: the default policy, on create or rename, for a name another file already has. The choices are to ask, or to apply a fixed answer every time.

## Vault

The Vault page edits the vault's `config.toml`, which is shared across every WikiBonsai tool and saved live:

- **Vault name**: the display name for the vault.
- **Membership**: which files belong to the vault for indexing, links, the tree, and search. You list include and exclude patterns, one per line. A pattern can be an exact path, a folder, or a glob like `*.tmp.md`. An include pattern re-admits a file that an exclude pattern would drop. Leave both empty to keep everything.
- **Shared config**: lint, attribute, and knowtree settings that also live in `config.toml`.

Settings persist in the vault's `.tendr/` directory, so each vault keeps its own preferences.
