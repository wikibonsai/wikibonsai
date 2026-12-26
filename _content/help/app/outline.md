: title    :: Outline
: tldr     :: "the active document's heading structure, clickable and collapsible."
: hypernym :: [[tools]]

The outline view shows the headings of the active document as a nested, collapsible list. Use it to see a long note's structure at a glance and to jump between its sections.

- Click a heading to jump the [[editor]] to that line. With more than one pane open, it targets the focused pane's editor.
- Collapse sections individually. The outline remembers which headings are collapsed per document, by heading text, so the state survives moved lines and switching documents. Collapsed headings and the scroll position persist across restarts.

For `.toml` and `.yaml` files, the outline shows the key and table structure instead of markdown headings, which makes it useful for navigating [[config]] files too.
