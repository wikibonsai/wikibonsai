# Feature Doc Conventions

How the notes in `docs/app/` are written. This is the feature-doc counterpart to the per-package README template that `yarn doc` checks; an agreement check for these rules is planned but not yet wired up. The leading underscore keeps this file out of the published docs.

## Shape

These docs are a small WikiBonsai garden: flat files, with the hierarchy living in `i.app.md` (the knowtree index) and mirrored by each note's `hypernym` attribute. Never encode hierarchy in subdirectories.

Three kinds of note:

- **index** (`i.app.md`): intro prose + the knowtree. Every published note appears in the tree exactly once.
- **category** (`files-and-folders`, `editing`, `linking`, `views`, `user-interface`, `config`): one intro paragraph, then a bulleted child list where each bullet is `[[child]]: <the child's tldr>`.
- **feature** (everything else): one or two intro paragraphs, then `##` sections.

## Frontmatter

Every note opens with CAML attributes, keys padded so the `::` align:

```caml
: title    :: Display Title
: tldr     :: "one lowercase sentence, quoted, ending with a period."
: hypernym :: [[parent]]
```

- `title` is the display title; the page renders it as the h1, so the body never contains an `# h1` of its own.
- `tldr` doubles as the note's excerpt and as its bullet line in category notes; keep the two in sync.
- `hypernym` names the note's parent in `i.app.md`'s tree. The two must agree.

## Body

- Sections are `##` headings (they feed the "on this page" outline); `###` sparingly, never deeper.
- Section names are short noun phrases or gerunds ("Modes", "Following", "Session Persistence").
- Any mention of another feature is a `[[wikiref]]`, linked on first mention per section. No zombie links: every `[[target]]` resolves to a note in this dir (or a root project doc).
- Keyboard shortcuts are inline code: `Cmd+K`.
- Code fences always carry a language tag (`toml`, `caml`, `yaml`, `markdown`, `shell`, ...) so they highlight; `: key :: value` examples are tagged `caml`.
- Write for a newcomer in plain, standard terminology. Present tense, no marketing. Lead each note with what the feature is and why you would use it, then the mechanics.
- Do not use the garden/tending metaphor as load-bearing language. Use standard terms:
  - **vault** (not garden)
  - **note** / **markdown file** (not leaf)
  - **index doc** / **index file** (not trunk or branch)
  - **the knowledge tree** / **the hierarchy** (not "the bonsai")
  - Standard structural terms are fine: node, hierarchy, root, parent, child, orphan. Arboreal metaphor for document roles (trunk, branch, leaf, graft, prune) is not.
  - Keep a playful idiom only when it reads naturally to a general audience and is also literally true (e.g. "turn over a new leaf").
  - The garden vocabulary still lives in the project `TERMS.md`; these end-user docs deliberately speak plainer.

## Tree

Top-level order in `i.app.md`: `vaults` (getting started), the five categories, `config`, then `caudex-index` (under the hood). New features join an existing category; a new category needs a category note and a ruling.
