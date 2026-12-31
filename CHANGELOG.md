# Changelog

## 0.2.6

Fixes

* Warnings and conflicts keep their dotted underline, now drawn in a way every supported Obsidian version handles.
* The hover bubble is styled without a slow CSS selector.

## 0.2.5

Variables stay out of your prose

* A name from another note is colored only when the line does math with it. Your own note’s names are always colored.
* Everyday words such as `this`, `that` and `it` can no longer be names on their own. Names such as `this month` still work.
* Obsidian’s excluded files are left out of the variable list.
* Definitions have a light tint instead of bold, glow and underline, so text no longer shifts as you type.
* Colors follow your theme and skip red and orange. The color picker now sets the hue. Each name’s color is assigned afresh once.
* Cmd/Ctrl+click a name to go to its definition (add Alt to open it beside the note).
* Alt+click and other modified clicks work on names again.
* `Insert variable…` opens again on current Obsidian versions.
* A faded result is inserted when you release, so you can slide off to cancel.

At home in Obsidian

* The Variables pane groups names by note, one line each, with a clear button, a conflicts filter, a right-click menu, and dragging into notes.
* The value bubble waits a moment, stays quiet when it would only repeat the line, and matches on hover.
* When notes disagree, a short message appears where the result would be. Click it to pick a value.
* `Summarize table…` is now a menu with checkmarks.

Tidier

* Settings are reordered, say “result” throughout, and hide options that are switched off.
* Commands renamed: `Show variables`, `Go to variable definition…`, `Show release notes`. Hotkeys are kept.
* After an update, a small notice replaces the popup.

## 0.2.4

New features

* **What’s New** opens once after an update, shows changes from skipped versions, and can be opened again from the command palette. Automatic popups can be turned off in Behavior settings.
* Variables. Name a value at the start of a line, like `rent = 1200 + 300`, then use it in any note: `rent * 12=` shows `18000`. Names can have spaces (`monthly rent`), are not case sensitive, and work with currency, units, percentages, and dates.
* Variables can use other variables (`yearly = rent * 12`). A name defined in the note you are editing wins over the same name in other notes.
* Type `@` to open a list of variables next to the cursor and pick one. Typing a new name at the start of a line offers to start a definition. The key can be changed to `;`.
* Commands: `Insert variable…` opens a searchable picker without changing the note until you choose. `Browse variables…` lists the current note first, shows formulas and conflicting sources, and jumps to a definition.
* `Open Variables pane` docks the same searchable list in the right sidebar and updates it as you type or switch notes.
* `rent is 1200` defines a variable too, following the "Treat `is` as equals" setting.
* Tables declare variables: the first column holds names and the next value column holds values, so a row `| rent | 900 |` is the same as `rent = 900`.
* Conflicts. When notes disagree on a name, the notes closest in the folder tree win. If the closest still disagree, the status bar says which notes differ, and the `@` list shows one row per note. Picking a row writes `name = value` above the current line, so the note has its own answer. In a table cell, picking a conflicting value inserts just the value so the table stays intact.
* `rent =` after other text, or `rent equals`, shows the value of a lone variable.
* Variables are highlighted in the editor. Place the cursor on a name to see its value, conflicting sources or a naming warning. Drag a name on desktop to copy it.
* Settings: choose a variable color, hide highlights, change the variable key, limit lookup to this note, or disable variables. Disabling sharing stops vault-wide indexing.
* Inline results can be hidden independently. Click or tap a faded answer to insert it, or use your configured key.

Fixes

* Calculations with a conflicting name no longer return an answer for just the tail of the expression.
* Changes in other notes refresh open previews. A formula referring back to the open note uses live values instead of an older saved copy.

## 0.2.3

Fixes

* The status bar no longer flickers while typing. Only edits inside a table with a summary row are tracked, and "Summary pending…" shows only while the cursor is still in that table.
* Words the parser does not know no longer shorten the expression. `two hundred and five plus one=` used to show `six`. An expression cut in the middle now shows nothing.
* The old name "Inline Math" is gone from the README, the Hotkeys hint, and the code.

Improvements

* Triggers: `equal` and `is` work like `equals` and `=`. `is` can be turned off with "Treat `is` as equals" under Behavior.
* Operator synonyms: `add`, `subtract`, `multiply`, `multiply by`, `divide`, `divide by`. These are infix only (`ten subtract three=`). Prefix forms such as `add 2 and 3` are not supported.
* Negative number words: `negative five plus ten=` and `minus five plus ten=` show `five`.
* Decimals in words: `three point five times two=` shows `seven`.
* British `and` in numbers: `two hundred and five` is 205, `one thousand and five` is 1005.
* Non-whole results of word input are spelled out when they have up to 3 decimals: `five divided by two=` shows `two point five`. Longer decimals stay in digits.

New features

* Table summaries Median, Range, and Std dev (sample, n−1). Range and Std dev skip temperature columns.
* `cube root of 27=` shows `3`, and `cbrt(27)` works like `sqrt`.

## 0.2.2

- Plugin name in README changed to Math Inline

## 0.2.1

* Plugin ID and name changed to `math-inline` / Math Inline to avoid a clash with an existing community plugin. No behavior changes.

## 0.2.0

* Number words in expressions: `five plus five=` shows `ten`. Mixed input (`5 plus 5=`) shows digits.
* Spelled-out results only when every number is typed as a word and the result is a whole number.
* `equals` works as a trigger, in addition to `=`.
* Natural language operators and words: `plus`, `minus`, `times`, `divided by`, `squared`, `cubed`, `sqrt`, scale words (`hundred`, `thousand`, `million`, `billion`).
* Table summaries: several summary rows (Sum, Average, Min, Max, Count, Product) can sit under one table. Choosing an active summary removes its row. "Remove all summaries" replaces "Remove summary".
* Summary rows recalculate when the cursor leaves the table or the editor loses focus. They are not added to undo history.
* Expressions that mix two currencies (for example `$5 + €2=`) show nothing.

## 0.1.0

* First release.
* Ghost-text answers after `=` for `+ - * / ^ ( )`, decimals, unary minus and postfix `%`.
* Tab accepts the ghost answer.
* Safe hand-written parser (no `eval`).
