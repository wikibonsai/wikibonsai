: title    :: Context Views
: tldr     :: "what points at the active note, what it points to, and what is disconnected."
: hypernym :: [[tools]]

The context views answer the standing questions about where the active document sits in your vault: what it points to, what points at it, and what is not connected yet. Rows are accordion-style. Expand one to see each occurrence with a snippet of surrounding text, and click an occurrence to jump straight to that line with the match highlighted in the [[editor]].

## ContextFore (forward references)

Everything the active document points to: its wikiattrs (grouped by reftype), wikilinks, and embeds. Unresolved references (zombies) are listed separately, so you can see which of your links do not lead anywhere yet.

## ContextBack (backward references)

Everything pointing at the active document: inbound attrs, links, and embeds. It also lists **unlinked mentions**: places where the document's name appears as plain text and could become a `[[wikiref]]`.

## ContextPhase (vault health)

A vault-wide view of what still needs connecting, in reorderable sections:

- **Zombies**: references with no document behind them.
- **Isolates**: documents with no link references in or out.
- **Orphans**: documents with no place in the [[knowledge-tree]].
- **Spurs**: tree nodes with no children.

Section order and collapse state persist, so the view stays arranged the way you work through it.

Hover previews on rows follow the global setting, with a per-view override (see [[links]]).
