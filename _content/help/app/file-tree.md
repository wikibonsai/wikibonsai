: title    :: File Tree
: tldr     :: "the plain folder view of the vault, with vault-aware file operations."
: hypernym :: [[tools]]

The file tree shows the vault as it is on disk: folders, markdown, and media. It is the file layout. This is different from the [[knowledge-tree]], which shows how your topics relate in concept rather than where files sit on disk.

- **Open**: click a file to open it (`Cmd+Click` for a new tab). Markdown opens in the [[editor]]; media opens in the [[file-viewer]].
- **Create**: add files and folders inline from the toolbar or context menu. New markdown files scaffold by doctype, and name conflicts prompt you to open the existing file, adjust the name, or cancel.
- **Rename**: inline (double-click or F2). Renames update links: every `[[wikiref]]` to the file rewrites to the new name.
- **Move**: drag files or folders to relocate them. Doctype is resolved by path, so moving a doc can change its type (see [[doctypes]]).
- **Delete**: with confirmation, and a stronger confirmation for folders (contents included). Multi-select with `Cmd+Click` to act on several files at once.
- **Context menu**: open, create, rename, reveal in Finder, delete.

Rows show file type icons and doctype styling. Toolbar settings toggle icons and counts. The view is virtualized, so very large vaults scroll smoothly.
