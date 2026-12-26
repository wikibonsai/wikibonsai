: title    :: Context Views
: tldr     :: "what points at the active note, what it points to, and what is disconnected."
: hypernym :: [[tools]]

The context views answer the standing questions about where the active document sits in your vault: what it points to, what points at it, and what is not connected yet. Rows are accordion-style. Expand one to see each occurrence with a snippet of surrounding text, and click an occurrence to jump straight to that line in the [[editor]]. `Cmd+Click` opens it in the current tab rather than a new one (see [[links]]).

Each view has a filter box and expand-all and collapse-all toggles. Its sections can be collapsed or dragged into a new order, and the arrangement persists.

## Context (Fore)

Forward references: everything the active document points to. **Linked Mentions** lists its wikiattrs (grouped by reftype), wikilinks, and embeds, each under its own sigil (`::`, `[[]]`, `!`). **Unlinked Mentions** lists other notes whose names appear in the active document as plain text and could become a `[[wikiref]]`.

## Context (Back)

Backward references: everything pointing at the active document. **Linked Mentions** lists inbound attrs, links, and embeds. **Unlinked Mentions** lists places where the document's name appears as plain text in other notes and could become a `[[wikiref]]`. How names match is set under Unlinked mentions on the Links page of [[settings]]. Unlinked mentions are rescanned when you navigate or change those settings, not on every keystroke.

## Context (Phase)

Vault health: a vault-wide view of what still needs connecting, in reorderable sections:

- **Zombies**: references with no document behind them. Click one to create its note.
- **Isolates**: documents with no links in or out and no place in the [[knowledge-tree]].
- **Orphans**: documents with links but no place in the knowledge tree.
- **Spurs**: documents in the knowledge tree with no links in or out.

A document with both links and a place in the tree is integrated, and leaves this view. Section order and collapse state persist, so the view stays arranged the way you work through it.

Hover previews on rows follow the global setting, with a per-view override (see [[links]]).
