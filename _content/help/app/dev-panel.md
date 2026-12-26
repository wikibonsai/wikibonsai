: title    :: Developer Console
: tldr     :: "an in-app log console for debugging, gated behind the Debug setting."
: hypernym :: [[app]]

The developer console is a panel that shows the app's own log output inside the app. It is a debugging aid, not an everyday tool. You would open it to see what the app is doing when something goes wrong, or to gather logs to attach to a bug report. Most people never need it.

The console is off by default. Turn it on with the Debug toggle on the General page of [[settings]]. With Debug on, a console button appears at the bottom of the left activity bar, and `Cmd+Alt+D` or `Ctrl+Alt+D` (either works on every platform) opens and closes the console. Both work in release builds too. The panel docks along the bottom of the window, below the main pane and between the sidebars. Drag its top edge to resize it.

## Controls

A bar across the top of the panel holds its controls:

- **level**: a selector for the minimum log level to show (`debug`, `info`, `warn`, or `error`). Raise it to cut noise, lower it to see more detail. It starts at `info`.
- **perf**: a toggle that adds performance timing to the logs. It starts on.
- **filter…**: a text box that narrows the visible lines to those matching what you type.
- **clear**: empties the panel so you can watch for new output from a clean slate.
- **copy**: copies the lines the panel shows to the clipboard, ready to paste into a bug report.
- `✕`: hides the panel, as `Cmd+Alt+D` does.

The app remembers the level and the perf toggle across launches, for every vault. The panel's height is not remembered.

For other default bindings, see [[hotkeys]].
