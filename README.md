# Math Inline

An Obsidian plugin that shows a faded answer after the `=` (or the word `equals` or `is`) in a simple math expression. Press **Tab** to insert it. You can write math in digits, in words, or in both.

```
12*(3+4)=          →  84   (84 shown faded; Tab inserts it)
five plus five =   →  ten  (ten shown faded; Tab inserts it)
5 plus 5 =         →  10
```

**0.2.5** keeps variables out of ordinary prose and makes the pane, menus, and messages behave like the rest of Obsidian. See the [changelog](CHANGELOG.md#025).

Inspired by the Solve plugin by liamriddell. This is an independent implementation with its own behavior.

## Features

* A faded result appears directly after `=`, `equals`, or `is` at the cursor. The `is` trigger can be turned off in settings.
* Supports `+ - * / ^ ( )`, decimals, unary minus, and postfix `%`.
* Natural language math: `plus`/`add`, `minus`/`subtract`, `times`/`multiply`, `divided by`/`divide`/`over`, `squared`, `cubed`, `sqrt`, `cube root of`, and spelled-out numbers such as `twenty-five`, `two hundred and five`, `negative five`, and `three point five`.
* Word answers: when every number in the expression is typed as a word, the result is spelled out (`five plus five` → `ten`, `five divided by two` → `two point five`). Mixed input, decimals longer than 3 digits, and currencies show digits.
* Currencies (`$`, `€`, `£`, `¥`), percentages, unit conversions, compound durations, and date math.
* Variables: write `rent = 1200 + 300` once, then use `rent * 12=` in any note. Type `@` for a list of variables. See [Variables](docs/syntax.md#variables).
* Table summaries (Sum, Average, Min, Max, Count, Product, Median, Range, Std dev) through the `Summarize table…` command, summaries update live with table edits. Several summaries can sit under one table.
* Uses a hand-written parser, not `eval`. Pasted text cannot run code.
* No build step. `main.js` is plain CommonJS.

See [docs/syntax.md](docs/syntax.md) for the full list of supported and unsupported input.

## Installation

### Manual

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/extrodash/math-inline/releases/latest), or copy them from this repo.
2. Create the folder `<your vault>/.obsidian/plugins/math-inline/`.
3. Put all three files in that folder. Keep your existing `data.json` if upgrading.
4. In Obsidian, open **Settings → Community plugins**, turn off Restricted mode if needed, then enable **Math Inline**.

### From source

```bash
git clone https://github.com/extrodash/math-inline.git
mkdir -p "<your vault>/.obsidian/plugins/math-inline"
cp math-inline/main.js math-inline/manifest.json math-inline/styles.css "<your vault>/.obsidian/plugins/math-inline/"
```

Then enable the plugin as above.

## Usage

After an update, Math Inline shows a small notice; click it to read what changed. Use **Math Inline: Show release notes** to reopen the notes, or turn off **Show what’s new after updates** in settings.

1. Type an expression followed by `=` or `equals`, for example `2+2=` or `five plus five equals`.
2. A faded result appears after the trigger.
3. Press **Tab**, click or tap the result to insert it, or keep typing to dismiss it. Turn off **Show results inline** to hide results without disabling variables or table summaries.

### Variables

1. Start a line with a name, `=` (or `is`), and a value or equation: `rent = 1200 + 300`. A table works too: names in the first column, values in the next.
2. In any note, use the name: `rent * 12=` shows `18000`.
3. Place the cursor on or hover over a colored name to inspect its value. **Cmd/Ctrl+click** a name to go to its definition. On desktop, drag a name to copy it.
4. Type `@` or run **Math Inline: Insert variable…** to pick a name. If the closest notes disagree, the line says so where the result would be; click it to choose.
5. Run **Math Inline: Go to variable definition…** to search every definition, this note’s first.
6. Run **Math Inline: Show variables** for a sidebar list grouped by note. Click a row to open its definition, drag it into a note, or right-click for more.

## Limitations

* With **Use variables from other notes** on (the default), the plugin reads Markdown files in your vault locally to find definitions. Obsidian’s excluded files are skipped (reload the plugin after changing that list). Turn it off to limit lookup and browsing to the current note.
* Results are skipped inside fenced code blocks, inline code, YAML frontmatter, and LaTeX math.
* The automated tests cover math, variables, preview ranges, and table summaries. Check the editor interactions on your device before relying on them.

## Development

See [docs/development.md](docs/development.md).

## License

MIT. See [LICENSE](LICENSE).
