: title    :: Hotkeys
: tldr     :: "default key bindings, and where to rebind them."
: hypernym :: [[app]]

Every command in the table below can be rebound on the Hotkeys page in [[settings]], and each tool's page there lists its own bindings. Record a new key with the edit button, reset one binding, or reset them all; a binding that clashes with another is flagged. The [[wizard]]'s `>` mode lists all commands with their current bindings. The defaults below use `Cmd` and `Alt`: on macOS the app shows `Alt` as `Option`, and on Windows and Linux `Cmd` is `Ctrl`.

| Action | Default |
|---|---|
| Wizard (open / search / create) | `Cmd+K` |
| Search files | `Cmd+Shift+F` |
| Settings | `Cmd+,` |
| New note | `Cmd+N` |
| Save file | `Cmd+S` |
| Find in file / find and replace | `Cmd+F` / `Cmd+Alt+F` |
| Find next / previous | `Cmd+G` / `Cmd+Shift+G` |
| Close find | `Escape` |
| Undo / redo | `Cmd+Z` / `Cmd+Shift+Z` |
| Navigate back / forward | `Cmd+[` / `Cmd+]` |
| Previous / next tab | `Cmd+Alt+ArrowLeft` / `Cmd+Alt+ArrowRight` |
| Close tab / reopen closed tab | `Cmd+W` / `Cmd+Shift+T` |
| Split horizontal / vertical | `Cmd+Shift+D` / `Cmd+Shift+E` |
| Focus pane by direction | `Cmd+Alt+Shift+Arrow` |
| Toggle left / right sidebar | `Cmd+Shift+-` / `Cmd+Shift++` |
| Zoom in / out / reset | `Cmd++` / `Cmd+-` / `Cmd+0` |
| Zen mode / back to workspace | `Cmd+Shift+9` / `Cmd+Shift+0` |

View-opening commands (file tree, editor, graph, search, outline, tags, knowledge tree, context views) ship unbound; give them keys in [[settings]] if you switch views from the keyboard.

## Fixed Keys

A few keys are not in the Hotkeys list and cannot be rebound:

- In the [[editor]], `Cmd+B`, `Cmd+I`, and `Cmd+E` toggle bold, italic, and inline code. The Editor page in [[settings]] picks asterisks or underscores for bold and italic.
- `Cmd+Alt+D` or `Ctrl+Alt+D` opens and closes the [[dev-panel]] while the Debug setting is on.
- In the [[file-tree]] and the [[knowledge-tree]], `Space` opens the focused file (a folder opens or closes), `Shift+Space` opens it the other way round (new tab or current tab), and `Enter` or `F2` renames it.
