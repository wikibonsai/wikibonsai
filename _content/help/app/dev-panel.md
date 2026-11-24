: title    :: Developer Console
: tldr     :: "an in-app log console for debugging, gated behind the Debug setting."
: hypernym :: [[app]]

The developer console is a panel that shows the app's own log output inside the app. It is a debugging aid, not an everyday tool. You would open it to see what the app is doing when something goes wrong, or to gather logs to attach to a bug report. Most people never need it.

The console is off by default. Turn it on with the Debug toggle on the General page of [[settings]]. Once Debug is on, open and close the console with `Cmd+Alt+D` (use `Ctrl+Alt+D` on Windows and Linux). The panel docks along the bottom of the window, below the main pane.

## Controls

A bar across the top of the panel holds its controls:

- **Level**: a selector for the minimum log level to show (`debug`, `info`, `warn`, or `error`). Raise it to cut noise, lower it to see more detail.
- **Perf**: a toggle that adds performance timing to the logs.
- **Filter**: a text box that narrows the visible lines to those matching what you type.
- **Copy**: copies the currently visible lines to the clipboard, ready to paste into a bug report.
- **Clear**: empties the panel so you can watch for new output from a clean slate.

For the key that opens the console and other default bindings, see [[hotkeys]].
