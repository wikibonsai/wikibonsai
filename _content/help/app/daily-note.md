: title    :: Daily Note
: tldr     :: "one click opens today's note, creating it from your daily doctype if needed."
: hypernym :: [[tools]]

A daily note is a dated note for the day's thoughts, logs, and todos. The calendar button on the activity bar opens today's note. If it does not exist yet, it is created on the spot. There is exactly one daily note per day, and every create path in the app respects that.

- Naming and placement come from your daily [[doctypes]] declaration: the local date forms the base name and the doctype's prefix, suffix, and path apply as usual (for example `daily.2026-10-01.md` in your dailies folder).
- Content scaffolds from the daily doctype's template with [[attrs]] stamped at birth.
- Which doctype counts as "daily" is picked in [[settings]]. With none configured, you get a bare `YYYY-MM-DD.md` at the vault root.
