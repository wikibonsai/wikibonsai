: title    :: Tags
: tldr     :: "#tags are lightweight string labels; the tags view gathers them across the vault."
: hypernym :: [[tools]]

A `#tag` is a plain string label. It is a quick way to mark and gather notes without creating a document or a typed relationship. You write a tag inline in a note, like `#todo`, and tendr collects every note that uses it. If you want a label that is a first-class concept with its own place in the hierarchy, make it a `[[wikiref]]` and add it to the [[knowledge-tree]] instead.

The tags view lists every tag in the vault:

- Each tag row shows its total occurrence count and expands to the files that carry it, with per-file counts.
- Click a file to open it at the tag's first occurrence, highlighted in the [[editor]].
- Filter the list as you type; expand or collapse everything with the bulk toggles.
- Filter text, expanded rows, and scroll position persist with the [[workspace]].
