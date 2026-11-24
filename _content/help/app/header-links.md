: title    :: Header Links
: tldr     :: "[[file#header]] links point at a section of a document, not just the document."
: hypernym :: [[links]]

A header link points at one section inside a note, not the whole note. You write it by adding `#` and a heading name to a [[links|wikiref]]: `[[filename#header]]` links to that section, and `![[filename#header]]` embeds just that section inline. Use them when you want to reference a specific part of a long note instead of sending readers to the top of the file.

Header links work like regular [[links]] across the app:

- **Follow**: clicking `[[file#header]]` opens the document and lands on that section.
- **Hover preview**: hovering shows the referenced section, not the whole file.
- **Syntax highlights**: the `#header` fragment renders as part of the link token, with the same doctype-aware styling.
- **Tab completion**: typing `[[file#` in the [[editor]] completes from that file's actual headers.
- **Rename sync**: rename a header through the rename action (right-click the reference) and every `[[file#old-header]]` across the vault rewrites to the new header.
- **Context detail**: [[context]] rows show the `#header` fragment on references that carry one.

## Scope

The [[graph]] stays at file granularity: a header link draws as an edge between documents, not as a sub-file node. Section-level graph structure is intentionally out of scope for now.

⚠️ Header links are still being wired up. Some of the behaviors above are landing but not released yet. Also note that inline edits to a heading line do not yet sync references; use the rename-header action instead.
