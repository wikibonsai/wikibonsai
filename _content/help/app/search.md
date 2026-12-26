: title    :: Search
: tldr     :: "full-text search across filenames, metadata, and bodies, with regex and highlights."
: hypernym :: [[tools]]

Search finds text anywhere in your vault: in filenames, in metadata, and in the bodies of notes. Use it to locate a note when you remember a word in it but not where it lives. Open search with `Cmd+Shift+F`, or from its tab in the left sidebar. Results show one row per file and expand to show every matching line with context. Click a match to open the file at that line with the match highlighted in the [[editor]]; `Cmd+Click` opens it in the current tab rather than a new one (see [[links]]).

## Scoping

Three toggles set where the query looks: **filenames**, **metadata** ([[attrs]]), and **content**. Turn on any mix of them.

## Query Syntax

- Wrap a query in slashes for a regular expression: `/wiki(refs|links)/`. A pattern that is not valid shows an error instead of an empty result.
- Wrap a query in double quotes to match an exact phrase: `"knowledge tree"`.
- A query of several words finds notes that contain every word, each as a whole word.
- Put a space before and after a single word to match it as a whole word.
- The `Aa` button in the search bar toggles case sensitivity.

## Behavior

- Search is debounced as you type. Results update as files change: an open search re-runs so its results stay current.
- Buttons beside the search bar expand or collapse every result at once.
- Relevance weights for filename, body, and metadata matches are adjustable in [[settings]], along with fuzziness and the result limit. The same engine and settings power the [[wizard]]'s search modes.
- Expanded rows and scroll position persist per query, so switching between search and a document does not lose your place.
