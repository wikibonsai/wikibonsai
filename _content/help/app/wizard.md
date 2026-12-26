: title    :: Wizard
: tldr     :: "the Cmd+K palette: open anything, search everything, create from any doctype."
: hypernym :: [[app]]

The wizard is a single search box that opens with `Cmd+K` or the wizard button on the activity bar. It is the fast way to do almost anything without reaching for the mouse: jump to a note, search your text, run a command, or create a new document. You type into one input, and a prefix character tells the wizard which of its four modes to use.

## Modes

The leading character picks the mode:

- **(no prefix)**: browse and open files, including media, matching as you type.
- **`?`**: full-text search across your notes (bodies, filenames, and metadata), with a preview of the matched line.
- **`@`**: search metadata [[attrs]].
- **`>`**: the command palette, which lists every command with its current [[hotkeys]] binding. One command here is `jot <text>`: type `>jot buy milk` to quick-capture that line into a catch-all note without leaving the wizard, or `>jot <file> <text>` to aim it at a note. Details live in the [[jot]] note.

## Creating

The wizard is also where you create a new document of any doctype:

- Type a name that starts with a doctype `prefix` (like `e.composting`) and create it directly. The doctype is detected from the name (see [[doctypes]]).
- Or choose **Create new document** at the bottom of the results, then pick a doctype from a list that previews where the new file will land before you commit.
- If your text matches a link that has no file behind it, the wizard offers to create that file.

## Keys

Arrow keys and Tab move through the results (wrapping around), and `Shift+Tab` moves back. `Enter` opens the highlighted result. With "Always open links in a new tab" on under Links in [[settings]] (the default), that is a new tab, and `Cmd+Enter` opens it in the current tab instead. With the setting off, the two swap, and the hint bar under the input says which of the two `Cmd+Enter` does. `Esc` closes the wizard, or steps back out of the doctype list. Match behavior (fuzziness and boosts) comes from the [[search]] settings, and the search modes show up to 20 results.
