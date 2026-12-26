: title    :: DocTypes
: tldr     :: "an optional type system for your markdown files, declared in t.doc.toml."
: hypernym :: [[config]]

A doctype is a kind of document: a `daily` note, an `entry`, an `index` doc. Declaring doctypes is optional, but it lets tendr treat different notes differently. A type decides where new files of that kind land, what template they start from, and what color and icon stand for them across the app (in trees, [[links]], and the [[graph]]).

## Declaration File

Doctypes are declared in `t.doc.toml` at the vault root. A type entry can carry:

```toml
[entry]
# where docs of this type live (relative to the vault root)
path     = "/entry/"
# also match docs whose `type` attribute names this doctype
attr     = true
# filename prefix that marks (and creates) this type
prefix   = "e."
# filename suffix, generated on creation (useful for unique ids)
suffix   = "-:id"
# template to scaffold new docs from (defaults to the type name)
template = "entry"
# attributes new docs of this type start with
attrs    = ["title", "id"]
# presentation
icon     = "🏷"
color    = "#31AF31"
```

## Type Resolution

A document's type is resolved by precedence:

1. Filename `prefix`.
2. The `type` attribute (caml or yaml), for doctypes that set `attr = true`.
3. Directory `path`.

So a file named `e.physics.md` is an `entry` wherever it lives, and anything inside `/entry/` is an `entry` unless its name or metadata says otherwise. When several doctype paths contain a file, the longest match wins.

## Affix Variables

`prefix` and `suffix` values can include generated variables, such as `:id` (a fresh [nanoid](https://github.com/ai/nanoid)), `:date` (the current date), `:zettel` (a 14-digit timestamp), and the parts of the date and time (`:year`, `:month`, `:day`, `:hour`, `:minute`, `:second`). These expand when a file is created.

A `stem` sets the name of a doc you create without typing one, between its prefix and suffix. It can be literal text or a variable: `stem = ":date"` names daily notes by date. A name you type overrides it.

## Templates

A template is a skeleton document whose contents are copied into new files of that doctype, with scaffolded [[attrs]] stamped at creation. The template files themselves are left unstamped, so the skeleton lines stay literal for the notes they create.

Templates are docs of the `template` doctype: they live in its folder (`/template/` by default) and carry its prefix (`t.` by default). So `template = "entry"` reads `t.entry.md` from that folder.

## Built-In Expectations

The [[knowledge-tree]] expects two doctypes to exist: `index` docs (markdown outlines of `[[wikilinks]]` that build the hierarchy) and `entry` docs (the notes that hang off it). To use other doctypes for those two roles, set `branch` and `leaf` under `[knowtree.roles]` in `config.toml`, or pick them on the Knowledge Tree page in [[settings]]. Beyond those two, the type system is yours to shape.
