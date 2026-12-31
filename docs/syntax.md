# Supported syntax

A faded result appears when the text before the cursor on the current line ends in `<expression>=`, `<expression> equals` (or `equal`), or `<expression> is`, with optional spaces after the trigger. The `is` trigger can be turned off with **Treat `is` as equals** in settings. Prose such as `this is` stays silent, because a real operation must come before the trigger. The plugin evaluates the longest valid suffix of that expression. If the input is ambiguous, nothing appears.

## Numbers and operators

| Input | Result | Notes |
|:---|:---|:---|
| `2+2=` | `4` | |
| `12*(3+4)=` | `84` | Parentheses |
| `7/2=` | `3.5` | Decimals |
| `2^3^2=` | `512` | `^` is right-associative |
| `-2^2=` | `-4` | Unary minus binds looser than `^` |
| `-3+5=` | `2` | Leading minus |
| `3 + 4 * 2=` | `11` | Standard precedence |
| `50% of 200=` | `100` | Percentage of a value |
| `50% + 0=` | `0.5` | Postfix `%` divides by 100 inside a larger expression |
| `1/0=` | (nothing) | Infinity is rejected |

A bare `50%=` shows nothing. The `%` operator only evaluates inside a larger expression.

## Number words

Spelled-out numbers and operator words work alongside digits. `equals`, `equal`, and `is` work as triggers, like `=`.

Operator words:

* Add: `plus`, `add`
* Subtract: `minus`, `subtract`
* Multiply: `times`, `multiplied by`, `multiply by`, `multiply`, `x`
* Divide: `divided by`, `divide by`, `divide`, `over`

These are infix only: `ten subtract three=` shows `seven`. Prefix forms such as `add 2 and 3`, `subtract 3 from 10`, and `multiply 4 by 5` are not supported.

| Input | Result | Notes |
|:---|:---|:---|
| `5 + 5=` | `10` | Digits |
| `five plus five=` | `ten` | All inputs are words, so the result is spelled out |
| `5 plus 5=` | `10` | Mixed input, so the result uses digits |
| `five + five=` | `ten` | Symbols work with words |
| `five plus five equals` | `ten` | `equals` trigger |
| `five + 5=` | `10` | One digit input, so digits |
| `five divided by two=` | `two point five` | Decimals up to 3 digits are spelled out |
| `one divided by three=` | `0.333333` | Longer decimals stay in digits |
| `negative five plus ten=` | `five` | `negative` or a leading `minus` negates |
| `minus five plus ten=` | `five` | |
| `three point five times two=` | `seven` | `point` reads digit words (`zero` to `nine`) |
| `two hundred and five plus one=` | `two hundred six` | `and` after `hundred`, `thousand`, `million`, `billion` |
| `two plus two and three=` | (nothing) | `and` is not an operator |
| `twelve dozen plus one=` | (nothing) | Unknown words in an expression show nothing |

Rules:

* The result is spelled out only when every number in the expression is typed as a word.
* Whole results and decimals with up to 3 digits are spelled out (`two point five`). Longer decimals stay in digits.
* Percentages, dates, and currencies always use digits.
* `point` needs an integer before it and at least one digit word after it. `point five` alone and `three point twenty` are not read.
* `and` inside a number is allowed only after `hundred`, `thousand`, `million`, or `billion`, and before a part below 100.
* If the expression is cut by a word the parser does not know, nothing is shown. Prose before the expression is fine (`Total spent: 5+5=`).

## Other supported input

* Natural language operators: `squared`, `cubed`, `sqrt`, `cbrt`, `square root of`, `cube root of` (`cube root of 27=` shows `3`, negatives allowed), powers, and scale words (`hundred`, `thousand`, `million`, `billion`).
* Currencies: `$`, `€`, `£`, `¥`. An expression that mixes two different currencies (for example `$5 + €2=`) shows nothing.
* Percentages: `X% of Y`, `A ± B%`, `X% off`, and `A as % of B`.
* Unit conversions with `in`, `to`, and `as` across length, mass, volume, time, temperature, and data.
* Compound durations (`3h 45m + 45 min=`) and date math (`today + 14 days=`, `days until <date>=`).

## Variables

Name a value once, then use the name in any note.

```
rent = 1200 + 300
food = $400
Yearly rent: rent * 12=       →  18000
food * 12=                    →  $4800
```

A definition is a line that starts with a name, then `=` (or `is`), then a number or expression. A list bullet, checkbox, or quote marker may come first (`- [ ] rent = 1200`), and the name may start with `@` (`@rent = 1200`). Anything after a second `=` is the shown result and is ignored, so inserting a result (`rent = 1200 + 300 = 1500`) keeps the definition.

`is` works like `=`: `rent is 1200` defines `rent`. It follows the **Treat `is` as equals** setting. A sentence such as `The sky is blue` is harmless, because the part after `is` must be a number or expression, or the line never becomes a variable. A line like `My balance is $500` does define `my balance`.

Tables can declare variables. The first column holds the names, and the first column to its right that is mostly single values (numbers, currency, units, percentages) holds the values:

```
| Item | Amount |        food = 120
| ---- | ------ |        rent = 900
| food | 120    |   is   gas = 150
| rent | 900    |
| gas  | 150    |
```

* A text column such as `Note` between the two is passed over.
* A row is skipped when its name is not a valid name or its value cell is not a value. Summary rows (`Sum`, `Average`, and so on) are skipped too.
* A table value cell is one value, not an expression (`120`, `$1,200`, `5 km`, `8%`).
* Tables follow the same rules as lines for scope, conflicts, and redefinition. A table with no value column declares nothing.

Names:

* Letters, digits, and underscores, starting with a letter. Up to four words and 40 characters. Not case sensitive.
* Everyday words cannot be a whole name: `this`, `that`, `these`, `those`, `it`, `he`, `she`, `they`, `we`, `you`, `i`, `there`, `here`, `what`, `which`, `who`, `other`. Longer names such as `this month` are fine.
* A name cannot be a word the plugin already reads: units (`m`, `km`, `b`, `c`), number words, operator words, functions (`sqrt`), months, `pi`, `today`, `x`, and so on. A longer name may not start with one (`cube root`, `ten pins`), but may contain one later (`pins of ten`). Free single letters include `a`, `e`, `n`, `p`, `q`, `r`, `t`, `y`, and `z`.
* A name must stand alone. `rents` and `rent2` are not `rent`.

Where a variable comes from, in order:

1. The note you are writing in. The nearest definition above the line wins, so a name can be set again further down (`total = total + 10` builds on the earlier value). A name defined only below is used too.
2. Other notes. If several notes define the name, the ones closest to the current note win: notes in the same folder first, then notes sharing the most parent folders. Notes that give the same value never clash.

If the closest notes still disagree, the name is a conflict and no result shows. Instead:

* Where the result would be, a short message says how many notes differ. Click or tap it to pick a value. The Accept key never inserts it. Put the cursor on the colored name to compare values and sources.
* The `@` list offers one choice per note. Picking one writes `rate = value` above the current line and inserts the name. In a table cell the picker inserts only the selected value, so it does not break the table.

Which names are colored: every name defined in the note you are reading, and names from other notes only on lines that do math with them (the line has `=`, the name sits next to an operator, or the line is just the name). Text inside `[[links]]` and inline code is left alone.

A variable is worked out in the note that defines it. `yearly = rent * 12` in one note uses that note's `rent` first. A name that refers back to itself with no earlier value, or two names that refer to each other, show nothing.

The result is spelled out in words only when every number is a word and no variable is involved. A variable always gives digits.

Showing a value:

* `rent =` after other text (`Cost: rent =`) or `rent equals` shows the value. `is` does not, so prose such as `the rent is` stays quiet.
* A name alone at the start of a line before `=` is the start of a definition, so no result shows there.
* Put the cursor on a colored name or hover over it to inspect its value. The bubble stays quiet when the line already shows that value. In `total = total + 10`, the left side shows the new value and the right side shows the previous one. A reserved or overlong name gets a warning instead.
* **Cmd/Ctrl+click** a name to go to its definition; add **Alt** to open it beside the note.
* On desktop, drag a colored name, or a row from the Variables pane, to copy it into text outside a table. Highlighting, its color, and inline results can be adjusted separately in settings.

Picking a variable:

* Type `@` (or `;`, see settings) to open a list next to the cursor. Type to narrow it, then press Enter to insert the name. Each row shows the formula, the note it is in, and the current value. Conflicts show one choice per note.
* At the start of an empty line, typing a name that does not exist offers `Name a new value`, which inserts `name = `.
* **Math Inline: Insert variable…** opens a searchable picker without typing a trigger. Cancel to leave the note unchanged. **Math Inline: Go to variable definition…** lists this note first, then other notes by path, and opens a definition when selected. **Math Inline: Show variables** opens the sidebar list. Turning off **Use variables from other notes** stops vault indexing and limits both lists to this note. Obsidian’s excluded files are never indexed.
* The `@` list does not open after a letter or digit, so email addresses are left alone.

Not read as definitions: frontmatter, fenced code, and `$$` math blocks. You can calculate with variables in a table cell and accept the result. Table summaries and table-defined variables still require single values, not formulas.

## Table summaries

The `Summarize table…` command opens a menu with each result. Choosing one adds its row under the table, and choosing a checked one removes it: Sum, Average, Min, Max, Count, Product, Median, Range, and Std dev.

* Median of an even count averages the middle two values.
* Range is Max minus Min and keeps the column unit.
* Std dev is the sample standard deviation (n−1), as in spreadsheet `STDEV`. A single cell shows `—`.
* Sum, Range, and Std dev skip temperature columns.

## Not evaluated

* Results are skipped inside fenced code blocks, inline code, YAML frontmatter, and LaTeX math.

## Output format

Results are rounded to 6 decimal places by default, and trailing zeros are dropped. For example, `1/3=` shows `0.333333`.
