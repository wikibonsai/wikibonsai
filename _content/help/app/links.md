: title    :: Links
: tldr     :: "wikirefs are live in the app: follow, preview, create from, and rename through them."
: hypernym :: [[primitives]]

A `[[wikiref]]` is a link from one note to another, written with double brackets around the target's name. The app treats these [wikirefs](https://github.com/wikibonsai/wikirefs) as live connections, not just text. You can click them to navigate, hover them for a preview, create new notes through them, and rename a target everywhere at once.

## Following

- Click a wikilink to open its target. `Cmd+Click` opens it in a new tab (or flip the "always open in new tab" setting).
- Clicking a zombie link (a `[[wikiref]]` with no file behind it) creates the file from its text. If the text carries a doctype `prefix` (like `e.new-idea`), the new file is created from that doctype's template (see [[doctypes]]).

## Hover Preview

Hovering a link pops a preview: the target's title, doctype dot, and an excerpt. The preview has a global toggle in [[settings]] and a per-view override, so you can keep it on in the editor but off in the [[context]] lists (or vice versa).

## Display

Links can show their target's title or its raw filename (a [[settings]] choice). They color by the target's doctype everywhere a reference appears: editor tokens, tree rows, context rows, graph nodes. Zombies render in the zombie style, so broken links are visible at a glance.

## Renaming Through Links

Right-click a wikiref for rename actions. Each one updates every matching reference across the whole vault:

- **Rename file**: renames the target file and rewrites every `[[reference]]` to it.
- **Rename header**: rewrites every `[[file#header]]` reference (see [[header-links]]).
- **Rename reftype**: renames an attribute key (`: related ::` to `: linked ::`) across every document that uses it.
