: title    :: Markdown
: tldr     :: "the rich markdown tendr renders: callouts, math, diagrams, highlights, task lists, code, criticmarkup, and embeds."
: hypernym :: [[i.app]]

tendr renders more than plain markdown. On top of the usual headings, lists, bold, and italics, it understands callouts, math, mermaid diagrams, highlights, task lists, CriticMarkup, syntax-highlighted code, and `![[embeds]]`. You write these in plain text and tendr renders them, so you can keep rich notes without leaving markdown.

Where a construct renders depends on the [[editor]] mode. Live mode renders constructs in place as you type. Preview mode renders the whole note. Most constructs render in both. A few render only in preview mode, and those are called out below. Edit mode leaves everything as raw source.

## Callouts

A callout is a labeled, colored box for an aside, a warning, or a note. Write it as a blockquote whose first line is a bracketed type:

```markdown
> [!NOTE]
> This is a callout.
```

Callouts render in both live and preview mode.

## Math

Inline math goes between single dollar signs, and block math between double dollar signs. tendr renders it with KaTeX:

```markdown
inline $a^2 + b^2 = c^2$ and a block:

$$\int_0^1 x^2 \, dx$$
```

Math renders in both live and preview mode.

## Mermaid Diagrams

A fenced code block tagged `mermaid` renders as a diagram instead of code:

````markdown
```mermaid
graph TD
  A --> B
```
````

Mermaid renders in both live and preview mode. The diagram follows the light or dark theme. Mermaid is an optional dependency; if it is not installed, the source stays visible.

## Highlight

Wrap text in double equals signs to highlight it:

```markdown
this is ==highlighted== text.
```

Highlight renders in preview mode.

## Task Lists

A list item with a checkbox becomes a task list:

```markdown
- [ ] to do
- [x] done
```

Task lists render in preview mode.

## Code Blocks

A fenced code block tagged with a language is syntax-highlighted:

````markdown
```ts
const x: number = 1;
```
````

The highlighter recognizes the language by name or alias; an unknown tag leaves the code plain. Code highlighting uses the same colors in the live editor and the preview. It renders in both live and preview mode.

## CriticMarkup

CriticMarkup marks edits and comments inline, so you can track suggested changes in the text:

```markdown
{++inserted++} {--deleted--} {==highlighted==} {>>a comment<<} {~~old~>new~~}
```

CriticMarkup renders in both live and preview mode.

## Embeds

An embed pulls another note's content into the current one. Write a [[links|wikiref]] with a leading `!`:

```markdown
![[other-note]]
```

tendr renders the target's content inline. When the embed is the only thing on its line, the rendered content replaces the line. When the embed sits inline among other text, the `![[...]]` source is hidden and the content renders just below. You can embed a single section with a [[header-links|header link]] (`![[note#header]]`), and you can embed media the same way. Embeds render in both live and preview mode. A zombie embed (no file behind it) stays as source.
