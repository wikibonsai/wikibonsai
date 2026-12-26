: title    :: Header Links
: tldr     :: "[[file#header]] links point at a section of a document, not just the document."
: hypernym :: [[links]]

A header link points at one section inside a note, not the whole note. You write it by adding `#` and a heading name to a [[links|wikiref]]: `[[filename#header]]` links to that section. Use them when you want to reference a specific part of a long note instead of sending readers to the top of the file.

Header links work like regular [[links]] across the app:

- **Follow**: clicking `[[file#header]]` opens the document and lands on that section.
- **Missing headers**: a `#header` the target does not have shows in the invalid style. Click the `#header` to add that heading to the end of the target note and land on it. The heading is written to the note (into its tab when that tab holds unsaved edits, otherwise to disk), and other tabs on the note without unsaved edits take the written text.
- **Hover preview**: hovering scrolls the preview card to the referenced section.
- **Syntax highlights**: the `#header` fragment renders as part of the link token, with the same doctype-aware styling.
- **Tab completion**: typing `[[file#` in the [[editor]] completes from that file's actual headers.
- **Rename sync**: rename a header through the rename action and every `[[file#old-header]]` across the vault rewrites to the new header. Right-click the reference or the heading itself, or click the marker beside a heading that links point to.
- **Context detail**: [[context]] rows show the `#header` fragment on references that carry one.

## Scope

The [[graph]] stays at file granularity: a header link draws as an edge between documents, not as a sub-file node.

Editing a heading's text by hand does not update the links that point at it. Use the rename action instead.
