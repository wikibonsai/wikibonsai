: title    :: Index (Caudex)
: tldr     :: "the in-memory knowledge index that makes backlinks, zombies, and the tree instant."
: hypernym :: [[i.app]]

The index is tendr's running model of everything in your vault: which notes exist, how they link to each other, and where they sit in the hierarchy. It is what makes backlinks, orphan detection, and the tree appear instantly instead of being recomputed from files every time. You never edit the index directly. It is built and kept up to date for you, using [caudex-index](https://github.com/wikibonsai/caudex-index).

When a vault opens, the app scans and parses every markdown file (off the main thread, so the interface stays responsive) and builds a graph of nodes and edges that every view reads from.

## What the Index Knows

- **Nodes** for every document, media file, and referenced name. Each node is in one of three states: **live** (the file exists), **zombie** (referenced but no file exists yet), or **void** (a query that matched nothing).
- **Edges** for every reference: typed wikiattrs, wikilinks, and embeds, in both directions. This is what makes [[context]] backlinks, forward references, and unlinked mentions instant.
- **Tree state** from the [[knowledge-tree]], including orphans and structure warnings.
- **Connectivity**: isolates, orphans, and spurs for the phase view and the [[graph]].

## Durable Identity

Documents are tracked by their `id` attribute (see [[attrs]]), not their filename. Identity survives renames and moves. Let the app manage `id` values. Hand-editing them can confuse relationship tracking until the index rebuilds.

## Staying Current

After the first scan, the index updates incrementally. Saving a file re-indexes just that file. A rename that updates references across the vault applies as one batch. Changes made outside the app arrive through the file watcher. Views re-derive only when the relationships they show actually change, which is what keeps large vaults fast.

## When the Index Refuses

Wikirefs find notes by filename, so each filename can belong to only one file in the vault. When two files share a filename, or a build fails, the index refuses. A toast (**index refused**) says so, and its **Show in file tree** button opens the [[file-tree]]'s status popover, which lists the files involved. While the refusal stands, most commands that need the index refuse too. Renaming one of the copies in the file tree still works, and the refusal clears once no filename is shared; links to the old name stay as they were. Renaming any other note waits until then. While the index builds, the file tree shows a small loader in the same spot.
