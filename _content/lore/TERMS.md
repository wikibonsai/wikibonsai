# Terminology

This document establishes terms that recur across the WikiBonsai project's types, files, functions, and variables. These terms stem from deeper architectural and philosophical choices that drive the WikiBonsai project. So understanding them makes certain design choices clearer across the broader context when working within a narrower one.

This document is primarily meant for those developing their own software using WikiBonsai or who simply wish to develop a deeper understanding of its internals.

If you just want to take notes in markdown, head to [How To Use][wibomd-doc-use] instead.

## Entities

Individual objects in the WikiBonsai framework that generally correspond to a single markdown file.

Each entity sits on one of three tiers: the `file` on disk, the `doc` read from it, and the `node` it stands behind in the graph. Each tier has a whole, the connections between wholes, and the part of a whole:

| Tier    | Whole  | Connection    | Part       |
| ------- | ------ | ------------- | ---------- |
| source  | `file` | `wikiref`     | `header`   |
| model   | `doc`  | `fam` / `ref` | `fragment` |
| concept | `node` | `edge`        | `port`     |

### File

`File` refers to the entity on disk and a "file type" refers to the kind of file it is (markdown file, image or .png file, etc.). "File metadata", which refers to os-level file metadata such as when a file was created, etc. These are distinct from [`docs`](#doc).

A file is found by its `filename`, its `folder`, or its `uri`. Its part is a `header`: a markdown heading in the file, the `#header` that a `[[wikiref#header]]` points at.

### Doc

`Doc` or `document` refers to the abstract entity that represents a (markdown) file and its "doctype" refers to document types defined by the user in WikiBonsai. A "doctype" can have corresponding "document metadata" which takes the form of caml or yaml attributes in the doc's markdown.

A doc has a `name`, a `title`, and a `uri` for its address. It holds the `attrs` read from its metadata and the [`refs`](#relationships) written in it. Its part is a `fragment`, the doc's counterpart to a file's `header`, and a doc's fragments keep their order. A doc may also carry an `id`: a durable identifier for its node, set in its metadata.

### Node

Refers to a node in a graph and a node corresponds to a [`doc`](#doc). A node will inherit its attributes, such as color, from the corresponding "doctype" (or underlying [`dockind`](#dockinds)).

A node's `name` is a filename. It carries a [`kind`](#dockinds), a doctype as its [`type`](#type), a [`state`](#state), and a [`phase`](#phase). Its part is a `port`, the node's counterpart to a doc's `fragment`, where an [edge](#relationships) lands on it.

## Relationships

A relationship appears once on each [tier](#entities): as a `wikiref` written in a file, as a `ref` (or a `fam` relationship) held by the doc that wrote it, and as an `edge` between two nodes in the graph.

A `ref` is one wikiref as written: its `kind`, its `target`, and perhaps a `type`, a `fragment`, and a `label`. An `edge` is the resolved connection from a `source` node to a `target` node. The ref's fragment becomes the edge's `port`. The ref's kind sets the edge's `kind`, which is `link` or `embed` (an attribute edge is a formal link), and the edge's `phase`.

An edge's `phase` says how settled the connection is: `loose` for [links](#link) and [embeds](#embed), `formal` for [attributes](#attr), and `rooted` for [family](#fam) relationships in the [tree](#tree).

See [relationship kinds](#relkinds).

## Structures

[Entities](#entities) and [relationships](#relationships) together build toward larger sense-making structures.

### Hybrid

The `hybrid` is the [tree](#tree) and the [web](#web) overlaid in one structure. The tree holds [family](#fam) relationships and the web holds [references](#ref); the hybrid holds both, so a node's place in the hierarchy and its associations across it may be seen at once. Each structure is a plane a view may span: `tree`, `web`, or `hybrid`.

### Tree

The knowledge `tree` or "knowledge bonsai" is the central ordering structure. It is not like a typical computer science tree [data structure][wiki-data-structure] in that it is not mainly for fast access like a [binary tree][wiki-binary-tree] or a [red black tree][wiki-red-black-tree] might. Rather, it is a hierarchical structure whose primary aim is to hold the shape of a tree as an aid for the user as they manually design, define, and refine.

The tree expects every nodes' name to be unique and that each name is a particular [word sense][wiki-word-sense].

### Web

The (semantic) `web`[^web3.0] or "concept web" is the central associative structure. It is built from node attributes which semantically describe their relationship.

## Type Hierarchy

Both [`kind`](#kind) and [`type`](#type) refer to portions of a type hierarchy where `kind` is the base level of a type hierarchy and `type` is a large subtree under one or some of those kinds.

For example, there are different `kinds` of wikirefs: "wikiattrs", "wikilinks", and "wikiembeds". But there are any number of `type`s as defined by the end-user. For example, if there is a wikiref that looks like this:

`:attribute::[[fname-a]]`

All of this text constitutes as a "wikiref". Since it has a type defined by the colons (`:attrtype::`), a reference defined by the square brackets (`[[fname-a]]`), and ends in a newline, it is a "wikiattr" **`kind`** of wikiref. Whereas the text between the colons (`:attrtype::`) is the `type` of the wikiref. So this wikiref's `kind` is "wikiattr" and `type` is "attrtype".

### Type

`Type`s are flexible and meant to be defined by the end-user in their markdown files.

#### Template

`Template` is a [doctype](#doc) for markdown documents that are skeletons used to populate new markdown files of the same type; mostly by copying over desired attributes.

### Kind

`Kind` is the first level of the overall type hierarchy. `Kind`s are bound to WikiBonsai functionality and inform how [`entities`](#entities) should be handled. Notable `kind`s are document kinds ([`dockinds`](#dockinds)) and relationship kinds ([`relkinds`](#relkinds)).

### DocKinds

`DocKind` stands for "kind of document". In WikiBonsai, [documents](#doc) are handled differently based on the [`kind`](#kind) that they are:

```mermaid
graph TD;
  id1[doc / node]--> id2[dockind];

  id2[dockind]   --> id3[doc];
  id2[dockind]   --> id4[media];

  id3[doc]      -.-> id5[custom doctypes];

  style id5 stroke-dasharray: 5 5;
```

#### Doc

`Doc` is the default kind which tells the system "refer to user-defined doctypes". This acts as a root node for the `doctypes` defined by the user. `doctypes` are largely interchangeable with `collections` in static site generators.

#### Media

`Media` refers to the kind of media the file is (`pdf`, `audio`, `image`, or `video`) and is mainly used for wikiembeds to determine the appropriate embed method.

### RelKinds

`RelKind` stands for "kind of relationship". In WikiBonsai, [relationships](#relationships) are handled differently based on the [`kind`](#kind) that they are:

```mermaid
graph TD;
  id1[rel / link]    --> id2[relkind];

  id2[relkind]  --web--> id3[ref];
  id2[relkind] --tree--> id4[fam];

  id3[ref]           --> id5[attr];
  id3[ref]           --> id6[link];
  id3[ref]           --> id7[embed];

  id5[attr]         -.-> id8[custom attrtypes];
  id6[link]         -.-> id9[custom linktypes];

  id4[fam]           --> id10[parent];
  id4[fam]           --> id11[child];

  style id8 stroke-dasharray: 5 5;
  style id9 stroke-dasharray: 5 5;
```

```mermaid
graph TD;
  id1[custom reftypes = custom attrytypes + custom linktypes];

  style id1 stroke-dasharray: 5 5;
```

Granted it is a touch complex. But it is deliberately designed so that the [tree](#tree) and the [web](#web) structures can remain separate, yet co-exist. Each structure may be separately shaped by the user in isolation from one another.

#### Fam

- #todo
  - characteristics

`Fam` or "family relationships" are relationships that occur only in the [`tree`](#tree). `Parent` and `child` are listed here as they are the relationships directly attached to a node or document, but there are other tree relationships that may be calculated by traversing the tree too: `ancestors`, `parent`, `siblings`, `child`, `descendants`, and `lineage`.

#### Parent

A `parent` is a a [family](#fam) relationship is when an [entity](#entities) contains the current entity as a child in the [tree](#tree).

#### Child

A `child` is a [family](#fam) relationship is when the current [entity](#entities) contains other entities as a child the [tree](#tree).

#### Ref

- #todo
  - features

References or `ref`s are [entity](#entities) connections in that make up the [web](#web), are synonymous with `wikiref`, and related types are called `reftype`s.

#### Attr

An `attr` is an "attribute" [reference](#ref) relationship in the [web](#web), is synonymous with `wikiattr`, and related types are called `attrtype`s.

It is a more formal kind of [reference](#ref) [relationship](#relkinds) that is used for `doctype` validation and queries. Attributes may also be thought of as intrinsic properties of a given [entity](#entities).

#### Link

A `link` is a [reference](#ref) relationship in the [web](#web), is synonymous with `wikilink`, and related types are called `linktype`s.

It is a less formal kind of [reference](#ref) meant for casual connections that might not necessarily be a formal [attribute](#attr) yet.

#### Embed

An `embed` is a [reference](#ref) relationship in the [web](#web), and is often synonymous with `wikiembed`.

It represents the instance where content is embedded in the linked location. It is also considered an informal relationship.

## State

`State` describes the current state of a node. While [`dockinds`](#dockinds) and [`doctypes`](#doc) describe what a document _is_, a node's `state` describes if the document _exists_.

```mermaid
graph LR;
  id1[void]   --> id2[zombie]
  id2[zombie] --> id3[live];
```

#### Void

A `void` is a string with no reference or document behind it.

#### Zombie

A `zombie` is a node state where there are references to the document, but the document or file itself has not been created yet. If a doc contains a link to `[[file]]`, but `file.md` does not exist, then 'file' is considered a zombie. This allows behaviors to be filled in where a document is expected, but one does not exist. For example, all references can be listed for a zombie doc.

#### Live

A `live` document is a node whose document exists. For example, for `[[file]]`, a `file.md` exists.

### Phase

`Phase` identifies which phase a node is in its lifecycle in terms of increasing connectedness: From a bare reference to a fully-integrated:

```mermaid
graph LR;
  id1[isolate] --> id2[spur];
  id1[isolate] --> id3[orphan];
  id2[spur]    --> id4[integrated];
  id3[orphan]  --> id4[integrated];
```

#### Isolate

An `isolate` is a [document](#doc) that exists but is connected to _nothing_. It has no [`fam`](#fam) relationship in the [`tree`](#tree) **and** no [reference](#ref) relationships in the [`web`](#web). It's a lone island.

#### Orphan

An `orphan` is a [document](#doc) that has [reference](#ref) relationships in the [`web`](#web), but lacks [`fam`](#fam) relationships in the [`tree`](#tree). It is _associated_ with other notes, but has not yet been given a home in the hierarchy.

#### Spur

A `spur` is a [document](#doc) that has the [`tree`](#tree) [`fam`](#fam) relationships, but lacks [`web`](#web) [references](#ref). It exists in the tree, but lacks association with other nodes.

#### Integrated

An `integrated` document has both [`fam`](#fam) relationships in the [`tree`](#tree) and [`ref`](#ref) connections in the [`web`](#web). It is the fully-connected phase of a well-tended note.

## Colors

Colors that show up in syntax highlights or in the graph tend to remain true to the digital gardening metaphor:

### Blue

...is used for attribute syntaxes (esp. colons `:`) and traditional hyperlinks. Attribute syntaxes might be thought of as water that flows between entities in the digital garden. And external hyperlinks might be thought of as links that point to the sky, toward the wider internet.

### Green

...is typically used for existing `[[wikirefs]]`, especially `entries`, which might be thought of as the leafy green foliage of one's digital garden.

### Grey

...is used for the (un)dead `[[zombie-wikirefs]]` that do not have a corresponding file or document.

### Yellow

...is typically used for `index` document `[[i.wikirefs]]`, which might be thought of as the trunk and branches of the knowledge bonsai in one's digital garden.

## Natural Metaphors ↔️ Technical Terms

Analogy is a useful tool in cultivating understanding in new domains. As agentic coding gets better, analogies become more powerful: People won't need to rely so much on understanding the explicit internals of software, so much as understand what is going on.

Here, the gardening analogy gives newcomers a more familiar language to navigate its goings on.

| Analogy             | Term            |
| ------------------- | --------------- |
| 🪴 garden           | vault           |
| 🌰 seed             | concept(?)      |
| 🎋 tree             | knowledge tree  |
| 🕸 web              | semantic web    |
| 🪵 trunk/branch     | index (doctype) |
| 🍃 leaf             | entry (doctype) |
| 🧟 zombie           | empty ref       |
| --------------------|-----------------|
| 🌸 bloomz           | share           |
| 🔍 forage           | search          |
| 🍄 myco             | io              |
| 📦 transplant       | starters        |
| 🌱 plant            | init            |
| 💧 ripple           | sync            |
| 🫚 caudex           | index           |
| 🧺 trug             | config          |
| 📔 almanac          | types           |
| 🪢 twine            | utils           |
| 🌈 hue              | styles          |
| 🪨 soil             | kit             |
| 🏡 treehouze        | viz             |
| 🗺 markgraphs       | markdown graphs |
| --------------------|-----------------|
| 🪶 synthesis        | compose         |
| 🪺 symbiosis        | contract        |
| --------------------|-----------------|
| 🫛 bond             | ref             |


[^web3.0]: Not to be confused with the [Web 3.0 semantic web][wiki-semantic-web] (although the two could possibly interopt in future).

[wiki-binary-tree]: <https://en.wikipedia.org/wiki/Binary_tree>
[wiki-data-structure]: <https://en.wikipedia.org/wiki/Data_structure>
[wiki-red-black-tree]: <https://en.wikipedia.org/wiki/Red%E2%80%93black_tree>
[wiki-semantic-web]: <https://en.wikipedia.org/wiki/Semantic_Web>
[wiki-word-sense]: <https://en.wikipedia.org/wiki/Word_sense>

[wibomd-doc-use]: <https://github.com/wikibonsai/wikibonsai/tree/main/_content/lore/USE.md>
