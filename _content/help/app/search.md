: title    :: Search
: tldr     :: "full-text search across filenames, metadata, and bodies, with regex and highlights."
: hypernym :: [[tools]]

Search finds text anywhere in your vault: in filenames, in metadata, and in the bodies of notes. Use it to locate a note when you remember a word in it but not where it lives. Open search with `Cmd+Shift+F`, or from the activity bar. Results show one row per file and expand to show every matching line with context. Click a match to open the file at that line with the match highlighted in the [[editor]].

## Scoping

Three toggles set where the query looks: filename, metadata ([[attrs]]), and body text. Turn on any mix of them.

## Query Syntax

- Wrap a query in slashes for a regular expression: `/wiki(refs|links)/`.
- Toggle case sensitivity and whole-word matching from the search bar.

## Behavior

- Search is debounced as you type, and the index builds only when you first search. Editing never pays an indexing cost.
- Relevance weights for filename, body, and metadata matches are adjustable in [[settings]], along with fuzziness and the result limit. The same engine and settings power the [[wizard]]'s search modes.
- Expanded rows and scroll position persist per query, so switching between search and a document does not lose your place.
