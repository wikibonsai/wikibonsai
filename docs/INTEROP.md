# Interoperability

How WikiBonsai's primitives map onto other plain-text knowledge tools, and which assumptions carry over when arriving from one of them.

The syntax-level comparisons live with each primitive:

- [wikirefs comparisons](https://github.com/wikibonsai/wikirefs/tree/main/INTEROP.md)
- [caml comparisons](https://github.com/wikibonsai/caml/tree/main/INTEROP.md)
- [knowtree comparisons](https://github.com/wikibonsai/knowtree/tree/main/INTEROP.md)

This doc covers the app-level view, which no single package owns: apps bundle links, metadata, hierarchy, and graphs differently, so one app maps to several WikiBonsai packages (and sometimes to a gap).

## At A Glance

|                    | links            | typed relations        | attributes                    | hierarchy                    | embeds              |
| ------------------ | ---------------- | ---------------------- | ----------------------------- | ---------------------------- | ------------------- |
| **WikiBonsai**     | `[[wikirefs]]`   | `:reftype::[[target]]` | caml `:key::value`            | knowtree index docs           | `![[embeds]]`       |
| **Obsidian**       | `[[wikilinks]]`  | (via Dataview fields)  | frontmatter / Dataview fields | folders, MOCs (convention)   | `![[embeds]]`       |
| **Roam Research**  | `[[page refs]]`  | `attr::`               | `attr::`                      | outline                      | block refs `((...))`|
| **Logseq**         | `[[page refs]]`  | `key::`                | `key::` properties            | namespaces `a/b` + outline   | block refs          |
| **SilverBullet**   | `[[links]]`      | (via queries)          | frontmatter + inline attrs    | folders                      | transclusion        |
| **TiddlyWiki**     | `[[links]]`      | (via fields + filters) | tiddler fields                | tags + TOC macros            | transclusion `{{...}}` |
| **Dendron**        | `[[wikilinks]]`  | (untyped)              | frontmatter                   | dot-notation names `a.b.c`   | note refs           |

## Assumptions To Unlearn

Arriving from the tools above, these defaults do not transfer:

1. **Links inside frontmatter are not references.** In core WikiBonsai, a `[[wikiref]]` inside YAML frontmatter is not scanned as a reference. Interop with frontmatter-link conventions is the job of the obsmd layer, not the core scanners.
2. **Folders do not define hierarchy.** The knowledge tree is built from lists of wikirefs inside index docs; a doc's position in the tree is independent of its filesystem location. (Compare Dendron, which encodes hierarchy in filenames, and folder conventions in Obsidian.)
3. **`attr:: value` is not just query metadata.** The surface syntax matches Roam attributes, Dataview inline fields, and Logseq properties, and caml supports the prefix-colon-free form. But an attribute whose value is a `[[wikiref]]` becomes a typed edge between documents in the index, carrying reftype semantics; it is reference structure, not only key-value metadata.
4. **Documents, not blocks.** Wikirefs address documents by filename (optionally down to headers); there are no Roam/Logseq-style block references in authored gardens.
5. **The grammar's source of truth is executable.** Exact syntax questions are answered by the spec suites ([wikirefs-spec](https://github.com/wikibonsai/wikirefs/tree/main/spec), [caml-spec](https://github.com/wikibonsai/caml/tree/main/spec)), not prose docs.
6. **Vocabulary is redefined.** Words like doc, zombie, orphan, reftype, and doctype are terms of art here; see [TERMS.md](../_content/lore/TERMS.md) before assuming the usual meanings.

## Per-App Notes

### Obsidian (and Dataview)

Closest surface match, and therefore the richest source of false friends.

- Link surface is the same: `[[fname]]`, `[[fname|label]]`, `![[embed]]`.
- Obsidian properties live in YAML frontmatter; caml attributes live in the document body, no `---` fences required. Frontmatter-link interop is obsmd's territory (see above).
- Dataview inline fields map to caml; see [caml comparisons](https://github.com/wikibonsai/caml/tree/main/INTEROP.md) for where the equivalence ends.
- Obsidian has no native hierarchy beyond folders; MOCs and plugins like Breadcrumbs fill the gap by convention. Knowtree is the first-class answer to that gap.
- The Obsidian graph is untyped; treehouze renders typed edges and the knowledge tree.

### Roam Research

- Origin of the `attr::` syntax that caml inherits.
- Outline-based: the block is the unit of thought, and block references and embeds follow from that. WikiBonsai gardens are document-based; there is no authored-garden equivalent of `((block refs))`.
- Roam attributes serve page metadata and queries; caml adds wikiref values that become typed edges.

### Logseq

- `key:: value` properties match caml's prefix-colon-free form.
- Hierarchy comes from namespaces (`parent/child`), which require spelling out the full branch per page; see [knowtree comparisons](https://github.com/wikibonsai/knowtree/tree/main/INTEROP.md) for why knowtree takes a different approach.
- Outline-based, with block references, like Roam.

### SilverBullet

- Closest in spirit as a hackable plain-text platform: `[[links]]`, attributes, and a query language over them.
- WikiBonsai factors the same ideas into reusable packages (parsers, index, tree, viz) rather than one extensible app.

### TiddlyWiki

- The unit is the tiddler (a card-sized chunk), not a markdown file; WikiBonsai gardens are file-based documents on disk.
- Same `[[double bracket]]` link surface, but with a reversed alias order: TiddlyWiki writes `[[label|target]]` where wikirefs write `[[target|label]]`.
- Tiddler fields are per-tiddler key/value metadata, caml's closest relative here; caml lives in the document body as markup rather than in a metadata store.
- Hierarchy is assembled from tags via table-of-contents macros, one of the prior-art approaches knowtree responds to; see [knowtree comparisons](https://github.com/wikibonsai/knowtree/tree/main/INTEROP.md).
- The transclusion pioneer (`{{tiddler}}`); wikirefs cover this ground with `![[embeds]]`.

### Dendron

- Nearest relative for hierarchy: Dendron encodes one unified tree in dot-notation filenames (`a.b.c.md`); knowtree encodes it in the content of index docs, so filenames stay flat and reorganizing the tree edits lists instead of renaming files.
- Dendron schemas play a role similar to doctypes in WikiBonsai's type system (almanac).

### MediaWiki

- Ancestor of the `[[internal link]]` surface syntax.
- Infoboxes are the render-side ancestor of caml's wikipedia-style infobox rendering.
