# Development

## Layout

```
math-inline/
├── main.js          # Plugin code (CommonJS, no build step)
├── manifest.json    # Obsidian plugin manifest
├── versions.json    # Maps plugin versions to minimum Obsidian versions
├── package.json
├── styles.css
├── docs/            # Extra documentation
├── test/            # Node test suite
├── CHANGELOG.md
└── LICENSE
```

## How it works

* `main.js` uses the modules Obsidian provides at runtime: `require("obsidian")`, `require("@codemirror/view")`, `require("@codemirror/state")`, and `require("@codemirror/language")`. Do not bundle them.
* A `ViewPlugin` finds `<expression>=` or `<expression> equals` before the cursor on the current line and draws a `Decoration.widget` after the trigger.
* The accept key (default `Tab`, set in settings) is bound with `Prec.highest`. It inserts the faded result when one is present.
* `evaluateBefore()` is a recursive-descent parser over a token list. It returns `null` for invalid input or non-finite results.
* Number words are converted to values during tokenizing. The output is spelled out only when every number in the input was typed as a word. Whole results and decimals with up to 3 digits are spelled (`two point five`); longer decimals stay in digits (`SPELL_MAX_FRACTION` in `main.js`).
* Variables live in the pure part of `main.js`: `scanDefinitions()` finds `name = expression` lines, `VariableIndex` holds them for every note, and `createVars()` resolves a name from a given line of a given note. The tokenizer turns a known name into one `var` token. The plugin half keeps the index current (`modify`, `create`, `delete`, `rename`), reads the open note from the editor text, and provides the `@` list (`EditorSuggest`) and the browse list.
* `VariableView` marks visible variable names with CodeMirror decorations. `variableTokens()` uses the same matching rules as the evaluator. The caret preview uses `showTooltip`, not extra Markdown.
* Table summaries are computed by `summarize()`. Summary rows are written without entering the undo history.

## Tests

Run from the plugin root with Node 18 or later. No install or build is required.

```bash
npm test
```

The tests cover expressions, words, tables, variables, previews, and release notes. They do not launch Obsidian.

## Testing on your vault

1. Symlink or copy the folder into `<vault>/.obsidian/plugins/math-inline/`.
2. Reload Obsidian, or disable and re-enable the plugin.
3. Test with `2+2=`, `12*(3+4)=`, `five plus five equals`, and `5 plus 5=`.
4. Define `rent = 900`, then `rent = rent + 100`. Inspect both names on the second line (1000 on the left, 900 on the right). Check `rent * 12=` below them.
5. Check the picker, Variables pane, summary menu, Cmd/Ctrl+click, drag-copy on desktop, tap insertion on mobile, conflicts, and the sharing toggle.

## Releasing

1. Match the version in `manifest.json`, `package.json`, the `main.js` header, and the README. Add the minimum supported Obsidian version to `versions.json`.
2. Update the changelog, run `npm run sync-release-notes` to bundle it in `main.js`, then run `npm test`. Check desktop and mobile.
3. Tag the release commit with the exact manifest version (for example, `0.2.4`, without a leading `v`).
4. Attach `main.js`, `manifest.json`, and `styles.css` individually to the GitHub release. Do not include vault settings or `data.json`.

## Naming

The display name and plugin ID are both **Math Inline** / `math-inline`. The ID must match the install folder name, so keep them in sync.
