: title    :: Wizard
: tldr     :: "the Cmd+K palette: open anything, search everything, create from any doctype."
: hypernym :: [[app]]

The wizard is a single search box that opens with `Cmd+K`. It is the fast way to do almost anything without reaching for the mouse: jump to a note, search your text, run a command, or create a new document. You type into one input, and a prefix character tells the wizard which of its four modes to use.

## Modes

The leading character picks the mode:

- **(no prefix)**: browse and open files, including media, matching as you type.
- **`?`**: full-text search across note bodies, with a preview of the matched line.
- **`@`**: search metadata [[attrs]].
- **`>`**: the command palette, which lists every command with its current [[hotkeys]] binding. One command here is `jot <text>`: type `>jot buy milk` to quick-capture that line into a catch-all note without leaving the wizard. Details live in the [[jot]] note.

## Creating

The wizard is also the one place to create a new document:

- Type a name that starts with a doctype `prefix` (like `e.composting`) and create it directly. The doctype is detected from the name (see [[doctypes]]).
- Or pick a doctype from the footer, which previews where the new file will land before you commit.
- If your text matches a link that has no file behind it, the wizard offers to create that file.

## Keys

Arrow keys and Tab move through the results (wrapping around). `Enter` opens the highlighted result, `Cmd+Enter` opens it in a new tab, and `Esc` closes the wizard. Match behavior (fuzziness, boosts, result count) comes from the [[search]] settings.
