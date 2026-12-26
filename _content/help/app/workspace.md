: title    :: Workspace
: tldr     :: "panes, tabs, sidebars, and the session state that puts everything back where you left it."
: hypernym :: [[app]]

The workspace is the overall layout of the app: the panes, tabs, and sidebars that hold your views. Any tool can live in any pane, and you can split and arrange them however you like, so you can read one note while editing another, or watch the graph beside the [[editor]]. The workspace also remembers how you had everything set up and restores it the next time you open the vault.

## Panes and Splits

- Split the focused pane top and bottom (`Cmd+Shift+D`) or left and right (`Cmd+Shift+E`).
- Drag a tab onto the edge of a pane to split that pane and move the tab into the new half.
- Resize a split by dragging the divider between panes.
- Move focus between panes by direction with `Cmd+Alt+Shift+Arrow`.
- Each pane has a `⋮` menu to split it (**Split Horizontal**, **Split Vertical**), run the actions of the view it shows (the editor offers **Save** and **Reveal in Finder**), and close it with **Close View**.

## Tabs

- Each pane holds a row of tabs. Cycle through them with `Cmd+Alt+ArrowLeft` and `Cmd+Alt+ArrowRight` (this wraps around).
- The `+` at the end of the row opens a blank, untitled tab.
- Close a tab with `Cmd+W`, and reopen the last closed tab with `Cmd+Shift+T`. `Cmd+W` closes note and media tabs, never a tool; on a pane with no tabs it closes the pane. Closing a tab hands focus to the tab beside it. A tab whose file is gone and that holds no unsaved edits is not kept for reopening.
- Drag a tab from one pane to another to move that document across the layout. `Cmd`+click or `Shift`+click selects several tabs to drag together.

## Chrome

- **Activity bars**: the icon rails on the left and right edges run app actions. By default the left rail holds [[zen-mode]] and the [[graph]], and the right rail the [[wizard]], [[jot]], and the [[daily-note]]. Drag an icon to reorder it, or drag it to the other rail to move it there. The bottom of the left rail holds the [[dev-panel]] button (with Debug on), About, and [[settings]].
- **Sidebars**: by default the left sidebar holds the file tree, the knowledge tree, and search, and the right sidebar holds the outline, tags, and the [[context]] views. Toggle them with the buttons in the top corners, or with `Cmd+Shift+-` and `Cmd+Shift++`.
- **Status bar**: shows whether the focused note is **saved**, **unsaved**, or **deleted** (click **unsaved** to save it), the note's path, the cursor position, line, word, and character counts, and the file encoding. The counts follow the focused tab and clear when no note is focused. While a slow rename or move runs it shows "renaming…". A config error you dismissed stays there as a "config error" chip; click it to show the error again.
- **Notices**: failures and warnings appear as toasts in the bottom-right corner.
- **Zoom**: `Cmd++`, `Cmd+-`, and `Cmd+0` scale the whole interface in steps of 10%. The status bar shows the zoom level briefly after each change. The zoom level is app-wide, not per vault.
- **Look**: the Appearance page in [[settings]] switches between Islands, where the sidebars, panes, and tabs float as rounded islands, and Classic, where they meet at thin separator lines.

## Session Persistence

The workspace saves its state per vault: the pane layout, open tabs, window size and fullscreen state, the order of the activity bar icons, and per-view state like scroll positions, collapsed nodes, search queries, and follow toggles. Close the app in the middle of something and it reopens exactly where you were. This state lives in the vault's `.tendr/` directory (see [[vaults]]).

Unsaved edits come back too. The app keeps them in `.tendr/documents.json`, which it updates about a second after each edit. On the next launch they return to their tabs, still unsaved. How and when they are saved from there follows the Auto save setting (see [[editor]]).
