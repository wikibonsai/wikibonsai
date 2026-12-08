: title    :: Workspace
: tldr     :: "panes, tabs, sidebars, and the session state that puts everything back where you left it."
: hypernym :: [[app]]

The workspace is the overall layout of the app: the panes, tabs, and sidebars that hold your views. Any tool can live in any pane, and you can split and arrange them however you like, so you can read one note while editing another, or watch the graph beside the [[editor]]. The workspace also remembers how you had everything set up and restores it the next time you open the vault.

## Panes and Splits

- Split the focused pane left and right (`Cmd+Shift+D`) or top and bottom (`Cmd+Shift+E`).
- Resize a split by dragging the divider between panes.
- Move focus between panes by direction with `Cmd+Alt+Shift+Arrow`.
- Each pane has its own menu for switching the tool it shows and adjusting that tool's settings.

## Tabs

- Each pane holds a row of tabs. Cycle through them with `Cmd+Alt+ArrowLeft` and `Cmd+Alt+ArrowRight` (this wraps around).
- Close a tab with `Cmd+W`, and reopen the last closed tab with `Cmd+Shift+T`.
- Drag a tab from one pane to another to move that document across the layout.

## Chrome

- **Activity bar**: the icon rail on the left edge opens each tool. Drag icons to reorder them, or right-click an icon for that tool's settings.
- **Sidebars**: the left sidebar holds the file and knowledge trees, the right sidebar holds the [[context]] views. Toggle them with `Cmd+Shift+-` and `Cmd+Shift++`.
- **Status bar**: shows the editor mode (see [[editor]]), cursor position, character and word counts, an unsaved-changes indicator, and the zoom level.
- **Zoom**: `Cmd++`, `Cmd+-`, and `Cmd+0` scale the whole interface.

## Session Persistence

The workspace saves its state per vault: the pane layout, open tabs, window size and fullscreen state, and per-view state like scroll positions, collapsed nodes, search queries, and follow toggles. Close the app in the middle of something and it reopens exactly where you were. This state lives in the vault's `.tendr/` directory (see [[vaults]]).
