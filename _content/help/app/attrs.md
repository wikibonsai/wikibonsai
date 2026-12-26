: title    :: Attributes
: tldr     :: "document metadata in caml or yaml, with computed attrs declared in t.attr.toml."
: hypernym :: [[primitives]]

Attributes are metadata attached to a document: its id, its title, when it was created, and anything else you want to record. Every document can carry them. You use attributes to give notes structured facts that tendr and other tools can read. The attribute engine is set in [[config]]: [`caml`](https://github.com/wikibonsai/caml) (the default, which also supports `:attrtype::[[wikiattrs]]`) or yaml frontmatter.

```caml
: id    :: 8h3Fkd92LqzR7YwT4mXbN
: ctime :: 2026-10-01 09:30:00 -07:00
: title :: Physics
: tldr  :: ""
```

## Computed Attributes

`t.attr.toml` declares which attribute names bind to built-in behavior, through a `compute` field:

- `id`: a durable identifier, created with the file. It survives renames and is what keeps the [[caudex-index]] stable. The nanoid alphabet and size are configurable.
- `ctime` / `mtime` / `vtime`: lifecycle timestamps. Creation attributes are stamped when a file is created. Modification time tracks saves, and view time updates when the note becomes the active tab, unless that tab holds unsaved edits. A save or a view only updates a timestamp the note already carries.
- `title`: the human-readable name. On rename, a title that matches the old filename re-syncs from the new one, with casing applied per the declared `case` rule (Title Case by default). Any other title counts as custom, and rename leaves it alone.

Attributes scaffold in at creation time from the doctype's template and declarations (see [[doctypes]]). The id and the creation time are stamped once when the file is created, rather than re-derived behind your back.

## WikiAttrs

An attribute whose value is a `[[wikiref]]` is a typed link. For example, `: related :: [[momentum]]` both sets metadata and draws a typed edge between the two notes. These show up in the [[context]] views and the [[graph]].

A `color` on an attribute's row in `t.attr.toml` colors that attribute everywhere it appears: its key in the [[editor]] and the preview, its edges in the graph, and its chips in the context views. Right-click an attribute key in the editor to rename it across the vault (see [[links]]).
