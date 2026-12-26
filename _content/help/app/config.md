: title    :: Config
: tldr     :: "config.toml configures the vault; doctype and attribute declarations live beside it."
: hypernym :: [[i.app]]

Config files tell tendr how a vault should behave. They are plain files at the root of the vault, so the same vault works the same way in the app, in the CLI, and in any other WikiBonsai tool. Edit them when you want to change how notes are typed, how metadata is handled, or how the hierarchy is anchored.

## `config.toml`

This is the main config file. `config.toml`, `config.yaml`, and `config.yml` are all accepted (the first one found wins). If none exists, tendr uses defaults. It covers vault basics such as:

- the vault's name and which files belong to it (see [[settings]]),
- which attribute engine handles metadata ([`caml`](https://github.com/wikibonsai/caml) or yaml frontmatter; see [[attrs]]),
- which note is the root of the [[knowledge-tree]],
- where [[jot]] captures land,
- formatting preferences for generated text.

## Type Declarations

Two files sit next to `config.toml` and declare the vault's type system:

- `t.doc.toml` declares [[doctypes]]: what kinds of documents exist, where they live, and how they look.
- `t.attr.toml` declares [[attrs]]: which metadata attributes are computed and how they behave.

Both accept `.yaml` and `.yml` in place of `.toml`.

## Live Reload

The app watches these config files while it runs. Edit `config.toml`, `t.doc.toml`, or `t.attr.toml` in any editor and the app picks up the change within a couple of seconds. Doctype colors, icons, and type resolution update everywhere without a restart. If a config file cannot be read, a "config error" notice says what went wrong and, when it can name the file, offers to open it (**Open config.toml**, for example).

App-side preferences such as theme and hotkeys are separate from vault config. Those live in [[settings]], and the panel layout lives in the [[workspace]].
