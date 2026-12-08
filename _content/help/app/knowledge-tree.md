: title    :: Knowledge Tree
: tldr     :: "a hierarchy of your notes, built by writing outlines, that you can browse and rearrange as a tree."
: hypernym :: [[primitives]]

The knowledge tree is a top-to-bottom hierarchy of the ideas in your notes. It is not your folder layout. It is a separate map of how topics relate: which are broad, which are sub-topics, which are details. You build it by writing plain bulleted lists of links, and tendr assembles those lists into one tree you can browse and rearrange, using [knowtree](https://github.com/wikibonsai/knowtree).

## How the Tree Is Built

Notes of the `index` doctype hold a markdown bullet list of `[[wikilinks]]`:

```markdown
: title :: knowledge map

- [[topic-a]]
- [[topic-b]]
  - [[subtopic-b1]]
- [[i.topic-c]]
```

Each link becomes a node in the tree, and the indentation decides what sits under what. You pick the starting note (the root) in [[config]]. One tree can span several index docs: link one index doc from inside another, and its list nests in beneath that link. Keep the indentation even within a file (the same number of spaces per level, or single tabs).

## The Tree View

The Knowledge Tree view renders the whole tree (virtualized, so even large vaults stay fast):

- **Navigate**: click a node to open its document; arrow keys walk the tree; chevrons collapse and expand (collapse state persists).
- **Create**: hover a node for the add button, or use the New Index / New Entry toolbar buttons to create a child under the selected node. New docs scaffold from their doctype and are placed into the index outline.
- **Restructure**: drag a node to reparent or reorder it. The edit writes back to the underlying index files, so the markdown stays the source of truth.
- **Rename**: rename inline (double-click or F2); references ripple across the vault.
- **Follow mode**: a toolbar toggle keeps the tree scrolled to whatever document is active in the [[editor]].

## Tree Health

If your index files describe a broken tree, the view tells you: a fatal error replaces the tree with the error message, and smaller structure warnings show in a banner you can dismiss. Documents that link to other notes but never appear in any index outline show up as orphans in the [[context]] phase view.
