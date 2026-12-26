: title    :: Graph
: tldr     :: "your vault as a force-directed map, with tree edges and link edges, in 2d or 3d."
: hypernym :: [[tools]]

The graph shows your whole vault as an interactive map of nodes and edges, powered by [treehouze-viz](https://github.com/wikibonsai/treehouze-viz). Use it when you want to see how your notes connect overall, rather than one note at a time. Two kinds of edge share the picture: tree edges from the [[knowledge-tree]] and link edges from [[links]], each drawn in its own style so the two stay easy to tell apart.

## Reading the Graph

- Nodes are colored by doctype (see [[doctypes]]); unresolved references render in the zombie style.
- A note with no links and no place in the tree has no edges, so it floats apart from the rest. Gaps in connectivity are visible at a glance.

## Interacting

- **Hover** a node to highlight it and everything it connects to. The hover, click, drag, and select toggles on the panel's actions tab turn each interaction off.
- **Click** a node to center it and open its document. `Cmd+Click` opens it in the current tab rather than a new one (see [[links]]).
- **Drag** nodes to arrange them. **Scroll** to zoom. Drag the background to pan.
- In VR, move through the map with the WASD keys.

## Controls

The control panel sets how the graph is drawn, in four tabs: properties, filter, behavior, and actions. The main options:

- **Dimensions**: switch between `2D` and `3D`. The panel also lists `VR` and `AR`. The choice carries over into [[zen-mode]], so a 2d graph stays 2d in fullscreen.
- **Edge kinds**: choose which edges to show. `tree` shows only the hierarchy edges, `web` shows only the link edges, and `hybrid` shows both at once. `hybrid` is the default.
- **Background**: none, light, or dark, with **redraw** and **recenter** buttons beside it.
- **Filters**: show or hide nodes by kind (doc or media), doctype, state (live or zombie), and phase (integrated, spur, orphan, isolate; see [[context]]), and link edges by kind (attr, link, embed) and attribute type. The link filters are off while only tree edges show.

Named toggles tune how nodes look and behave:

- **Follow**: keep the active note centered. When on, opening or switching notes recenters the graph on that note. When off, navigation stays fully responsive and the graph does not move on its own.
- **Autosync**: redraw the graph automatically as the vault changes. When off, the graph freezes on edits until you press **sync**, under data on the actions tab. On by default.
- **Glow**: make the centered note glow so it is easy to spot.
- **Fix**: pin nodes in place. The force simulation stops moving them, so the layout holds still instead of settling on its own.
- **Preview**: show a preview card when you hover a node. It is the same switch as **Hover preview** on the Graph page of [[settings]].

Your control panel choices persist across sessions.

## Behavior

The graph redraws as the vault changes. It pauses its simulation whenever it is neither the focused view nor under the pointer, so it does not use CPU in the background. A zen button expands it to a distraction-free fullscreen (see [[zen-mode]]).

If the [[knowledge-tree]] fails to build, a banner says that tree edges are unavailable and the graph shows link edges only. If a redraw fails, a toast (**Could not draw the graph**) says so. An attribute `color` in `t.attr.toml` that is not a valid color is reported in a toast that offers to open the file; those links draw in the default color (see [[attrs]]).

The graph stays at file granularity by design. [[header-links]] are drawn as edges between documents, not as separate sub-file nodes.
