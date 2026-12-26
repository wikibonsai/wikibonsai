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

Each link becomes a node in the tree, and the indentation decides what sits under what. You pick the starting note (the root) in [[config]]. The Knowledge Tree page of [[settings]] edits the same values: the root filename, the doctype whose docs build the tree (the branch doctype, `index` by default), and the doctype for entries (the leaf doctype, `entry` by default). One tree can span several index docs: link one index doc from inside another, and its list nests in beneath that link. Keep the indentation even within a file (the same number of spaces per level, or single tabs).

## The Tree View

The Knowledge Tree view renders the whole tree (virtualized, so even large vaults stay fast):

- **Navigate**: click a node to open its document (`Cmd+Click` opens it in the current tab rather than a new one, see [[links]]); arrow keys walk the tree, and `Space` opens the selected node (`Shift+Space` as `Cmd+Click` does); chevrons collapse and expand (collapse state persists, and a tree you open for the first time shows only its top level). `Shift+Click` selects a range, the `⠿` handle on each row selects it without opening, and `Escape` clears the selection. Hovering a row can show a preview of the note: turn on **Hover preview** on the Knowledge Tree page of [[settings]] (it is off by default).
- **Create**: use the **New entry** and **New index branch** toolbar buttons, or right-click a node for **New index branch here** and **New entry here**. The new node goes under the right-clicked node, else the selected one, else the note active in the [[editor]], else the root. Click the root row to select it and add at the top level, or click the root's name to open its index doc. Names are lowercased, with spaces turned into hyphens, and an index branch gets the `i.` prefix.
- **New nodes**: a create writes the new `[[wikilink]]` into the index outline and creates no file. The node stays a zombie until you open it, which creates the note from its doctype. If the parent node has no index doc yet, the app offers to create it first (**Create Index File**). A name already in the tree opens the taken-name dialog of the [[file-tree]], where Overwrite moves the existing node here with its children.
- **Restructure**: drag a node by its `⠿` handle onto another node. The top of a row places it before that node, the middle nests it inside, and the bottom places it after. Dropping on the root row makes it the root's last child. A node cannot move under itself. The edit writes back to the underlying index files, so the markdown stays the source of truth.
- **Rename**: rename inline (double-click, `Enter`, or `F2`); references ripple across the vault. When the row shows a title, a note beside the field says what the rename does to it. A taken name opens the same dialog as in the [[file-tree]].
- **Remove**: **Delete from tree**, in the context menu, removes the node's link from the index outline. It asks first (**Remove from Tree**); the question says that the children move up one level and that no file is deleted. The toggle for this question sits under Knowledge base on the Files page of [[settings]].
- **Show location**: opens the index doc that holds the node's link.
- **Follow mode**: a toolbar toggle keeps the tree scrolled to whatever document is active in the [[editor]].

## Tree Health

The root row shows the state of the last build. A small loader spins while a build is pending. If your index files describe a tree with structure problems, a warning badge counts them; click it for the list. If the build fails, an error badge shows over the last good tree, and a **knowtree build failed** toast offers **Show in knowtree**, which opens the message. With no good tree to fall back on, the view shows the error in place of the tree. When the index itself is refused because two files share a filename, the view says so and offers **Show in file tree**, where the [[file-tree]] lists the copies.

Documents that link to other notes but never appear in any index outline show up as orphans in the [[context]] phase view.
