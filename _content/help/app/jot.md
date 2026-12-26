: title    :: Jot
: tldr     :: "capture a single line of text to a catch-all note without leaving what you are doing."
: hypernym :: [[tools]]

Jot is a quick-capture tool. When a thought, a todo, or a link occurs to you, jot it down in one line and keep working. The line is appended to a single catch-all note, so you do not have to find or open that note first. Use it to get an idea out of your head fast and sort it later.

## Opening Jot

There are two ways to capture a line:

- The jot button on the activity bar opens the [[wizard]] already seeded with `> jot `, cursor ready for your text.
- In the [[wizard]], type `> jot <text>` yourself (the `>` is optional). The `>` command list carries a `jot` entry with the hint `jot <text> or jot <file> <text>`.

Type your line and press `Enter` to capture it. If the line cannot be written, the wizard stays open and a toast (**Could not save the jot**) says why.

## Where Lines Go

By default every jot lands in one catch-all note. Where that is comes from the `[jot]` section of your [[config]], edited on the Jot page of [[settings]] (the same fields also appear under Jot on the Vault page):

- **Catch-all target**: `inbox` (default) sends jots to an inbox note; `daily-note` sends them to today's [[daily-note]] instead.
- **Inbox note**: the name of the inbox note (default `_jot`). It is created on the first jot if it does not exist yet.
- **Marker prefix**: text prepended to each line for findability. It is empty unless your config sets one. Setting it to `#tag` lets the [[tags]] view collect your jots.
- **Bullet**: whether each line is written as a list item (on by default).
- **Pad blank line**: whether a blank line pads each entry (on by default).

Each captured line is written as `<bullet> <prefix> <text>`, with your text kept verbatim.

You can also aim a single jot at a specific note. Type `> jot <name> <text>`, and if `<name>` matches an existing note the line appends there instead of the catch-all. If `<name>` does not match a note, the whole line is treated as text and goes to the catch-all, so nothing is lost.

## Capture in Place or Open the Note

After a jot is captured, the app opens the note it landed in so you can see the result. If you would rather stay where you are, turn off **Auto-open jotted file** on the Files page of [[settings]]. Then jots are captured in place without pulling you away from your current note.
