"use strict";
// Variable tests: "rent = 1200 + 300" names a value that "rent * 12" can use, in any note.
// Run with: node --test test/variables.test.js

const test = require("node:test");
const assert = require("node:assert/strict");
const { engine } = require("../main.js");

// Builds a vault from { "Note.md": "text" } and evaluates `expr` as typed in `here` at the end of `text`.
function vault(notes, o = { isDefs: true }) {
  const index = new engine.VariableIndex();
  for (const [path, text] of Object.entries(notes)) index.set(path, engine.scanDefinitions(text, o));
  return index;
}
function run(index, expr, { here = "Here.md", text = "", line = Infinity, shared = true, bare = false } = {}) {
  const cv = engine.createVars({ index, localPath: here, localDefs: engine.scanDefinitions(text), useOthers: shared, fromLine: line });
  return engine.evaluateBefore(expr, { vars: cv.vars, allowBare: bare });
}

test("parseDefinition: names, markers and the shown result", () => {
  assert.deepEqual(engine.parseDefinition("rent = 1200 + 300"), { name: "rent", key: "rent", expr: "1200 + 300" });
  assert.deepEqual(engine.parseDefinition("rent=1200"), { name: "rent", key: "rent", expr: "1200" });
  assert.equal(engine.parseDefinition("- [ ] Monthly Rent = $1,200").key, "monthly rent");
  assert.equal(engine.parseDefinition("> 2. tax = 8%").key, "tax");
  assert.equal(engine.parseDefinition("@N=1+1=2").key, "n"); // a leading @ is allowed
  assert.equal(engine.parseDefinition("@N=1+1=2").expr, "1+1");
  assert.equal(engine.parseDefinition("rent = 1200 + 300 = 1500").expr, "1200 + 300"); // accepted ghost answer is ignored
  assert.equal(engine.parseDefinition("rent = 1200 + 300 equals 1500").expr, "1200 + 300");
});

test("parseDefinition: lines that are not definitions", () => {
  assert.equal(engine.parseDefinition("2 + 2 = 4"), null); // starts with a number
  assert.equal(engine.parseDefinition("a == b"), null);
  assert.equal(engine.parseDefinition("a >= 5"), null);
  assert.equal(engine.parseDefinition("rent ="), null); // nothing after the sign
  assert.equal(engine.parseDefinition("| rent = 5 |"), null);
  assert.equal(engine.parseDefinition("one two three four five = 5"), null); // more than four words
});

test("reserved words cannot be names", () => {
  for (const w of ["m", "km", "b", "ten", "sqrt", "pi", "today", "plus", "may", "of", "x"]) {
    assert.equal(engine.parseDefinition(`${w} = 5`), null, w);
  }
  assert.ok(engine.parseDefinition("rate = 5"));
  assert.equal(engine.parseDefinition("ten pins = 5"), null); // a name may not start with one either
  assert.equal(engine.parseDefinition("cube root = 3"), null);
  assert.equal(engine.parseDefinition("divide by = 3"), null);
  assert.ok(engine.parseDefinition("pins of ten = 5")); // later words are fine
});

test("scanDefinitions skips frontmatter, code, math and tables", () => {
  const text = [
    "---", "rate = 1", "---",
    "a = 1",
    "```", "b = 2", "```",
    "$$", "c = 3", "$$",
    "| d = 4 |",
    "~~~js", "e = 5", "~~~",
    "fee = 6",
  ].join("\n");
  assert.deepEqual(engine.scanDefinitions(text).map((d) => [d.key, d.line]), [["a", 3], ["fee", 14]]);
});

test("a variable works in an expression, anywhere in the vault", () => {
  const v = vault({ "Budget.md": "rent = 1200 + 300\n" });
  assert.equal(run(v, "rent * 12"), "18000");
  assert.equal(run(v, "Rent * 12"), "18000"); // names ignore case
  assert.equal(run(v, "12 * rent"), "18000");
  assert.equal(run(v, "rent plus 500"), "2000");
  assert.equal(run(v, "2 rent"), "3000"); // implicit multiplication, like 2(3)
});

test("multi-word names, longest name first", () => {
  const v = vault({ "A.md": "monthly rent = 1500\nmonthly = 7\n" });
  assert.equal(run(v, "monthly rent + 1"), "1501");
  assert.equal(run(v, "monthly + 1"), "8");
});

test("a name must be a whole word", () => {
  const v = vault({ "A.md": "rent = 10\n" });
  assert.equal(run(v, "rents + 1"), null);
  assert.equal(run(v, "rent2 + 1"), null);
  assert.equal(run(v, "prerent + 1"), null);
});

test("variables keep currency, units, percent and dates", () => {
  const v = vault({ "A.md": "price = $1,200\ndist = 5 km\ntax = 8%\ndue = 2026-12-25\n" });
  assert.equal(run(v, "price * 2"), "$2,400");
  assert.equal(run(v, "dist * 2"), "10 km");
  assert.equal(run(v, "dist in mi"), "3.106856 mi");
  assert.equal(run(v, "price + tax"), "$1,296");
  assert.equal(run(v, "due + 5 days"), "2026-12-30");
  assert.equal(run(v, "price + €5"), null); // currencies still must match
});

test("variables can use other variables, in any note", () => {
  const v = vault({ "A.md": "p = 10\nq = p * 2\n", "B.md": "r = q + 1\n" });
  assert.equal(run(v, "r * 2"), "42");
});

test("a variable is worked out in the note that defines it", () => {
  // B's `total` uses B's own `base`, not the base in the note being edited.
  const v = vault({ "B.md": "base = 100\ntotal = base * 2\n" });
  assert.equal(run(v, "total + 1", { text: "base = 1\n" }), "201");
});

test("cycles give nothing", () => {
  const v = vault({ "A.md": "p = q + 1\nq = p + 1\nr = r + 1\n" });
  assert.equal(run(v, "p + 1"), null);
  assert.equal(run(v, "r + 1"), null);
});

test("the note being edited wins over other notes", () => {
  const v = vault({ "Other.md": "rent = 1\n" });
  assert.equal(run(v, "rent + 1", { text: "rent = 10\n" }), "11");
});

test("nearest definition above wins; a later one applies below it", () => {
  const text = "n = 1\nn * 10\nn = 2\nn * 10\n";
  const v = vault({});
  assert.equal(run(v, "n * 10", { text, line: 1 }), "10");
  assert.equal(run(v, "n * 10", { text, line: 3 }), "20");
  assert.equal(run(v, "n * 10", { text: "n * 10\nn = 3\n", line: 0 }), "30"); // only defined below: first one below
});

test("a definition can build on its earlier value (running total)", () => {
  const text = "total = 5\ntotal = total + 10\ntotal * 2\n";
  assert.equal(run(vault({}), "total * 2", { text, line: 2 }), "30");
});

test("notes that disagree make the name ambiguous; agreeing notes are fine", () => {
  const v = vault({ "A.md": "rate = 5\n", "B.md": "rate = 6\n", "C.md": "same = 4\n", "D.md": "same = 2 + 2\n" });
  assert.equal(run(v, "rate * 2"), null);
  assert.equal(run(v, "same * 2"), "8");
  // The editing note settles it.
  assert.equal(run(v, "rate * 2", { text: "rate = 7\n" }), "14");
});

test("sharing between notes can be turned off", () => {
  const v = vault({ "A.md": "rent = 10\n" });
  assert.equal(run(v, "rent * 2", { shared: false }), null);
  assert.equal(run(v, "rent * 2", { shared: false, text: "rent = 3\n" }), "6");
});

test("the stored copy of the open note is ignored in favor of its live text", () => {
  const v = vault({ "Here.md": "rent = 1\n" });
  assert.equal(run(v, "rent * 2", { here: "Here.md", text: "rent = 50\n" }), "100");
  assert.equal(run(v, "rent * 2", { here: "Here.md", text: "" }), null); // deleted in the editor
});

test("index follows notes being edited, renamed and deleted", () => {
  const v = vault({ "A.md": "rent = 10\n" });
  assert.equal(run(v, "rent * 2"), "20");
  v.set("A.md", engine.scanDefinitions("rent = 11\n"));
  assert.equal(run(v, "rent * 2"), "22");
  v.delete("A.md");
  assert.equal(run(v, "rent * 2"), null);
});

test("a lone variable shows its value only for = and equals", () => {
  const v = vault({ "A.md": "price = $400\ntax = 8%\n" });
  assert.equal(run(v, "Cost: price", { bare: true }), "$400");
  assert.equal(run(v, "tax", { bare: true }), "8%");
  assert.equal(run(v, "Cost: price", { bare: false }), null); // "the price is" stays quiet
});

test("definition start: a name alone before = begins a definition", () => {
  assert.ok(engine.isDefinitionStart("rent "));
  assert.ok(engine.isDefinitionStart("- monthly rent"));
  assert.ok(engine.isDefinitionStart("- [ ] rent"));
  assert.ok(engine.isDefinitionStart("@rent "));
  assert.ok(!engine.isDefinitionStart("rent * 12"));
  assert.ok(!engine.isDefinitionStart("5 rent"));
  assert.ok(!engine.isDefinitionStart("Cost: rent"));
  assert.ok(!engine.isDefinitionStart("m ")); // reserved, so not a name
});

test("writing a definition with its own answer still works", () => {
  const v = vault({});
  assert.equal(run(v, "rent = 1200 + 300"), "1500"); // "rent = 1200 + 300=" gives 1500
  const w = vault({ "A.md": "rent = 5\n" });
  assert.equal(run(w, "rent = 1200 + 300"), "1500"); // even when the name already exists
});

test("variables do not break ordinary prose and math", () => {
  const v = vault({ "A.md": "total = 7\n" });
  assert.equal(run(v, "Total 5+5"), "10"); // a variable name used as a label word
  assert.equal(run(v, "Total: 5+5"), "10");
  assert.equal(run(v, "2+2"), "4");
  assert.equal(run(v, "five plus five"), "ten"); // no variables in play: still spelled out
  assert.equal(run(v, "total plus five"), "12"); // a variable gives digits
});

test("list and entries describe what is available", () => {
  const index = vault({ "A.md": "rent = 1500\nfood = $400\n", "B.md": "rent = 9\n" });
  const cv = engine.createVars({ index, localPath: "Here.md", localDefs: engine.scanDefinitions("tax = 8%\n"), fromLine: 3 });
  const rows = cv.list();
  assert.deepEqual(rows.map((r) => r.key).sort(), ["food", "rent", "tax"]);
  assert.equal(rows.find((r) => r.key === "rent").status, "conflict");
  assert.equal(rows.find((r) => r.key === "tax").local, true);
  assert.equal(engine.formatVariable(rows.find((r) => r.key === "food")), "$400");
  assert.equal(engine.formatVariable(rows.find((r) => r.key === "tax")), "8%");
  const entries = cv.entries();
  assert.equal(entries.filter((e) => e.key === "rent").length, 2);
  assert.ok(entries.filter((e) => e.key === "rent").every((e) => e.conflict));
  assert.ok(entries.filter((e) => e.key === "food").every((e) => !e.conflict));
});

test("createVars is empty when there is nothing to use", () => {
  assert.equal(engine.createVars({ index: new engine.VariableIndex() }).empty, true);
  assert.equal(engine.createVars({ index: vault({ "A.md": "a = 1\n" }), useOthers: false }).empty, true);
  assert.equal(engine.createVars({ index: vault({ "A.md": "a = 1\n" }) }).empty, false);
});

test("name is value defines a variable, when allowed", () => {
  assert.deepEqual(engine.parseDefinition("rent is 5", { isDefs: true }), { name: "rent", key: "rent", expr: "5" });
  assert.equal(engine.parseDefinition("rent is 5"), null); // off by default
  assert.equal(engine.parseDefinition("- Monthly rent is $1,200", { isDefs: true }).key, "monthly rent");
  assert.equal(engine.parseDefinition("rent is 1200 + 300 is 1500", { isDefs: true }).expr, "1200 + 300");
  assert.equal(engine.parseDefinition("rent = 5 is 6", { isDefs: true }).expr, "5"); // "=" wins
  assert.equal(engine.parseDefinition("Today is 5", { isDefs: true }), null); // reserved name
  const v = vault({ "A.md": "rent is 5\n" });
  assert.equal(run(v, "rent * 2"), "10");
  assert.equal(run(vault({ "A.md": "rent is 5\n" }, {}), "rent * 2"), null);
});

test("prose that merely contains is never becomes a usable variable", () => {
  const text = "This is a long sentence about nothing at all\nThe sky is blue\n2 + 2 is 4\n";
  const index = vault({ "A.md": text });
  assert.deepEqual(engine.createVars({ index, localPath: "B.md" }).list(), []);
});

const TABLE = [
  "| Item | Amount |", "| ---- | ------ |", "| food | 120    |", "| rent | 900    |", "| gas  | 150    |",
].join("\n");

test("a table with names in the first column declares variables", () => {
  assert.deepEqual(
    engine.scanDefinitions(TABLE).map((d) => [d.key, d.expr, d.line]),
    [["food", "120", 2], ["rent", "900", 3], ["gas", "150", 4]],
  );
  const v = vault({ "T.md": TABLE });
  assert.equal(run(v, "rent + food + gas"), "1170");
  assert.equal(run(v, "rent * 12"), "10800");
});

test("table variables skip text columns and use currency, units, percent", () => {
  const t = [
    "| Item | Note | Cost |", "|:--|:--|--:|",
    "| monthly rent | due 1st | $1,200 |", "| tax | state | 8% |", "| trip | far | 5 km |", "| **Sum:** | | $1,200 |",
  ].join("\n");
  const v = vault({ "T.md": t });
  assert.equal(run(v, "monthly rent * 2"), "$2,400");
  assert.equal(run(v, "trip * 2"), "10 km");
  assert.equal(run(v, "100 * tax"), "8");
  assert.equal(engine.scanDefinitions(t).length, 3); // the summary row is not a variable
});

test("table rows that are not name and value are skipped", () => {
  const t = ["| Item | Amount |", "| - | - |", "| food | 120 |", "| m | 5 |", "| 2 apples | 7 |", "| gas | TBD |", "| tea | 3 |"].join("\n");
  assert.deepEqual(engine.scanDefinitions(t).map((d) => d.key), ["food", "tea"]); // m is reserved, 2 apples is not a name
});

test("a table with no numeric column declares nothing", () => {
  const t = ["| Item | Where |", "| - | - |", "| food | kitchen |", "| gas | garage |"].join("\n");
  assert.deepEqual(engine.scanDefinitions(t), []);
});

test("tables inside code, and text around tables, behave", () => {
  const text = ["rent = 1", "```", TABLE, "```", "", TABLE.replace(/food/, "milk"), "after is 4"].join("\n");
  const keys = engine.scanDefinitions(text, { isDefs: true }).map((d) => d.key);
  assert.deepEqual(keys, ["rent", "milk", "rent", "gas", "after"]);
});

test("table variables work across notes and with the open note's live text", () => {
  const v = vault({ "T.md": TABLE });
  assert.equal(run(v, "rent + 1", { text: TABLE.replace("900", "1000"), here: "Here.md" }), "1001");
});

test("closeness breaks ties: the note sharing more folders wins", () => {
  const v = vault({ "Proj/A.md": "rate = 5\n", "Other/B.md": "rate = 6\n" });
  assert.equal(run(v, "rate * 2", { here: "Proj/Here.md" }), "10");
  assert.equal(run(v, "rate * 2", { here: "Other/Here.md" }), "12");
  assert.equal(run(v, "rate * 2", { here: "Proj/Sub/Here.md" }), "10"); // parent folder still beats a stranger
  assert.equal(run(v, "rate * 2", { here: "Elsewhere/Here.md" }), null); // equally far from both
  assert.equal(run(v, "rate * 2", { here: "Here.md" }), null);
});

test("a tie in the same tier is still a conflict, and lists each note's value", () => {
  const v = vault({ "Proj/A.md": "rate = 5\n", "Proj/B.md": "rate = $6\n", "Far/C.md": "rate = 9\n" });
  const cv = engine.createVars({ index: v, localPath: "Proj/Here.md" });
  assert.equal(engine.evaluateBefore("rate * 2", { vars: cv.vars }), null);
  const row = cv.list().find((r) => r.key === "rate");
  assert.equal(row.status, "conflict");
  assert.deepEqual(row.options.map((o) => o.path).sort(), ["Proj/A.md", "Proj/B.md"]); // the far note is not offered
  assert.deepEqual(row.options.map((o) => engine.formatVariable(o)).sort(), ["$6", "5"]);
});

test("conflicts met while reading an expression are reported", () => {
  const v = vault({ "A.md": "rate = 5\n", "B.md": "rate = 6\n" });
  const cv = engine.createVars({ index: v, localPath: "Here.md" });
  assert.deepEqual(cv.conflicts(), []);
  assert.equal(engine.evaluateBefore("rate * 2", { vars: cv.vars }), null);
  assert.equal(cv.conflicts().length, 1);
  assert.equal(cv.conflicts()[0].name, "rate");
  assert.deepEqual(cv.conflicts()[0].paths.sort(), ["A.md", "B.md"]);
});

test("writing the chosen value into the note settles a conflict", () => {
  const v = vault({ "A.md": "rate = 5\n", "B.md": "rate = 6\n" });
  assert.equal(run(v, "rate * 2", { text: "rate = 6\nrate * 2\n", line: 1 }), "12");
});
