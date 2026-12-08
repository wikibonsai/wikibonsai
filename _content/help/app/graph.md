: title    :: Graph
: tldr     :: "your vault as a force-directed map, with tree edges and link edges, in 2d or 3d."
: hypernym :: [[tools]]

The graph shows your whole vault as an interactive map of nodes and edges, powered by [treehouze](https://github.com/wikibonsai/treehouze). Use it when you want to see how your notes connect overall, rather than one note at a time. Two kinds of edge share the picture: tree edges from the [[knowledge-tree]] and link edges from [[links]], each drawn in its own style so the two stay easy to tell apart.

## Reading the Graph

- Nodes are colored by doctype (see [[doctypes]]); unresolved references render in the zombie style.
- Gaps in connectivity are visible at a glance. Isolated nodes, orphans with no parent in the tree, and nodes with no children all stand apart from the rest.

## Interacting

- **Hover** a node to highlight it and everything it connects to.
- **Click** a node to center it and open its document. `Cmd+Click` opens it in a new tab.
- **Drag** nodes to arrange them. **Scroll** to zoom. Drag the background to pan.
- In 3d, move through the map with the WASD keys.

## Controls

The control panel sets how the graph is drawn. The main options:

- **Dimensions**: switch between `2d` and `3d`. The choice carries over into [[zen-mode]], so a 2d graph stays 2d in fullscreen.
- **Edge kinds**: choose which edges to show. `tree` shows only the hierarchy edges, `web` shows only the link edges, and `hybrid` shows both at once. `hybrid` is the default.

Named toggles tune how nodes look and behave:

- **Follow**: keep the active note centered. When on, opening or switching notes recenters the graph on that note. When off, navigation stays fully responsive and the graph does not move on its own.
- **Autosync**: redraw the graph automatically as the vault changes. When off, the graph freezes on edits until you refresh it by hand. On by default.
- **Nodesize**: size each node by how many links it has, so well-connected notes look larger.
- **Glow**: make the centered note glow so it is easy to spot.
- **Fix**: pin nodes in place. The force simulation stops moving them, so the layout holds still instead of settling on its own.

## Behavior

The graph redraws as the vault changes and pauses its simulation when its pane loses focus, so it does not use CPU in the background. A zen button expands it to a distraction-free fullscreen (see [[zen-mode]]).

The graph stays at file granularity by design. [[header-links]] are drawn as edges between documents, not as separate sub-file nodes.
