: title    :: Links
: tldr     :: "wikirefs are live in the app: follow, preview, create from, and rename through them."
: hypernym :: [[primitives]]

A `[[wikiref]]` is a link from one note to another, written with double brackets around the target's name. The app treats these [wikirefs](https://github.com/wikibonsai/wikirefs) as live connections, not just text. You can click them to navigate, hover them for a preview, create new notes through them, and rename a target everywhere at once.

## Following

- Click a wikilink to open its target. By default it opens in a new tab, or brings the target's tab forward if it is already open. `Cmd+Click` opens it in the current tab instead. Turn off "Always open links in a new tab" in [[settings]] to swap the two. The setting is read at each click, and it governs every way of opening a note: links, the [[file-tree]], the [[knowledge-tree]], the [[wizard]], and the views.
- Clicking a zombie link (a `[[wikiref]]` with no file behind it) creates the file from its text. If the text carries a doctype `prefix` (like `e.new-idea`), the new file is created from that doctype's template (see [[doctypes]]).

## Hover Preview

Hovering a link pops a preview card: the target's place in the [[knowledge-tree]], its rendered content, and its children. Hovering a zombie link shows that a click creates it. The preview has a global toggle in [[settings]] and a per-view override, so you can keep it on in the editor but off in the [[context]] lists (or vice versa).

## Display

Links can show their target's title or its raw filename (a [[settings]] choice). They color by the target's doctype everywhere a reference appears: editor tokens, tree rows, context rows, graph nodes. Zombies render in the zombie style, so broken links are visible at a glance.

## Renaming

Right-click a link, a heading, or an attribute key for its rename action. Each one updates every matching reference across the whole vault:

- **Rename Filename** (on a link): renames the target file and rewrites every `[[reference]]` to it.
- **Rename Header** (on a link's `#header`, or on a heading line): renames the heading and rewrites every `[[file#header]]` reference to it (see [[header-links]]).
- **Rename Attribute** (on an attribute key): renames the key (`: related ::` to `: linked ::`) across every document that uses it. If some documents already have the new key, the app lists them and asks before merging the two (**Attribute exists**: **Continue** or **Cancel**).

A rename that fails shows an error.

## Web Links

Clicking a plain web link in the [[editor]]'s live or preview mode, or in a hover card, opens it in your browser, never inside the app. Only `http`, `https`, and `mailto` links open. Links to files, folders, and apps never do. Turn on "HTTPS only" in [[settings]] to refuse plain `http` links as well.
