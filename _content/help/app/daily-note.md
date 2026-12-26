: title    :: Daily Note
: tldr     :: "one click opens today's note, creating it from your daily doctype if needed."
: hypernym :: [[tools]]

A daily note is a dated note for the day's thoughts, logs, and todos. The calendar button (**Daily note**) on the activity bar opens today's note. If it does not exist yet, it is created on the spot. There is exactly one daily note per day, and every create path in the app respects that. If today's note cannot be opened or created, a toast (**Could not open the daily note**) says why.

- Naming and placement come from your daily [[doctypes]] declaration: the local date forms the base name and the doctype's prefix, suffix, and path apply as usual (for example `daily.2026-10-01.md` in your dailies folder). A doctype with a `stem` names the note by that stem instead of the bare date.
- Content scaffolds from the daily doctype's template with [[attrs]] stamped at birth.
- Which doctype counts as "daily" is the **Doctype** choice on the Daily Note page of [[settings]]. The default is `daily-note`. If you leave the default and the vault declares no `daily-note` doctype, you get a bare `YYYY-MM-DD.md` at the vault root.
- A picked doctype that `t.doc.toml` does not declare shows as missing on that page, and the button fails with the toast until you declare it or pick another.
