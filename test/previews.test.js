"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { engine } = require("../main.js");

function page(text, notes = {}, options = {}) {
  const index = new engine.VariableIndex();
  for (const [path, source] of Object.entries(notes)) index.set(path, engine.scanDefinitions(source));
  const warnings = new Map(), visibleLines = new Set();
  const defs = engine.scanDefinitions(text, { warnings, visibleLines, isDefs: true });
  const scope = engine.createVars({ index, localPath: "Here.md", localDefs: defs });
  const lines = text.split("\n");
  const tokens = (n) => visibleLines.has(n)
    ? engine.variableTokens(lines[n], n, scope, defs.find((d) => d.line === n), warnings.get(n), options)
    : [];
  return { scope, tokens, warnings };
}

test("a definition previews its new value, its right-hand side the previous one", () => {
  const { tokens } = page("rent = 900\nrent * 12\nrent = rent + 100\nrent * 12");
  assert.equal(tokens(1)[0].message, "900");
  assert.deepEqual(tokens(2).map((t) => [t.kind, t.message]), [
    ["definition", "1000"], ["sign", undefined], ["reference", "900"],
  ]);
  assert.equal(tokens(3)[0].message, "1000");
});

test("previews respect currency, percent, units, dates and precision", () => {
  const { tokens } = page("rent = $1,200\ntax is 8%\nwalk = 5 km\ndue = 2027-05-01\npart = 1 / 3", {},
    { maxDecimals: 2, formatDate: () => "May 1" });
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => tokens(n)[0].message), ["$1,200", "8%", "5 km", "May 1", "0.33"]);
});

test("multiword names use editor offsets and ignore code and longer words", () => {
  const row = "🏡 MONTHLY RENT + `rent` + rent2 + rent";
  const { tokens } = page("rent = 2\nmonthly rent = 3\n" + row);
  assert.deepEqual(tokens(2).map((t) => [row.slice(t.from, t.to), t.message]), [
    ["MONTHLY RENT", "3"], ["rent", "2"],
  ]);
});

test("no decoration in headings, frontmatter, fences or math blocks", () => {
  const text = ["---", "rent: 5", "---", "# rent", "~~~", "rent", "~~~", "$$", "rent", "$$", "rent = 5"];
  const { tokens } = page(text.join("\n"));
  for (let n = 0; n < 10; n++) assert.deepEqual(tokens(n), []);
  assert.equal(tokens(10)[0].kind, "definition");
});

test("explain invalid names without warning on prose or completed calculations", () => {
  const { tokens, warnings } = page([
    "> - [ ] @km = 3", "May budget = 10", "sqrt = 9", "ten pins = 2", "today = 4",
    "a".repeat(41) + " = 5", "today is sunny", "one plus two = three", "the sky is blue",
  ].join("\n"));
  assert.equal(warnings.size, 6);
  for (const [n, reason] of ["unit", "month", "function", "number", "date", "40 characters"].entries()) {
    assert.equal(tokens(n)[0].kind, "warning");
    assert.ok(tokens(n)[0].message.includes(reason));
  }
  assert.equal(tokens(0)[0].from, 9);
  assert.deepEqual(tokens(8), []);
});

test("unknown definitions have no value, but prose using is stays quiet", () => {
  const { tokens } = page("subtotal = missing + 1\nweather is fine");
  assert.equal(tokens(0)[0].message, "No value yet");
  assert.deepEqual(tokens(1), []);
});

test("a conflict shows both sources and cannot return an unrelated suffix", () => {
  const { scope, tokens } = page("rate + 2 * 3", { "A.md": "rate = 5", "B.md": "rate = 6" });
  const [conflict] = tokens(0);
  assert.equal(conflict.kind, "conflict");
  assert.match(conflict.message, /5 \(A\) or 6 \(B\)/);
  assert.equal(engine.evaluateBefore("rate + 2 * 3", { vars: scope.vars }), null);
  assert.equal(engine.evaluateBefore("2 * 3", { vars: scope.vars }), "6");
});

test("an external formula sees live definitions, not the saved copy", () => {
  const { tokens } = page("rent = 500\nyearly", { "Here.md": "rent = 300", "Budget.md": "yearly = rent * 12" });
  assert.equal(tokens(1)[0].message, "6000");
});

test("tables declare usable names without decorating their summaries as definitions", () => {
  const { tokens } = page("| Item | Value |\n| --- | --- |\n| food | $120 |\n| **Sum** | $120 |\nfood * 2");
  assert.equal(tokens(2)[0].kind, "definition");
  assert.deepEqual(tokens(3), []);
  assert.equal(tokens(4)[0].message, "$120");
});

test("inserting a name adds space only next to name characters", () => {
  assert.equal(engine.spacedName("rent", "2", "a"), " rent ");
  assert.equal(engine.spacedName("rent", "(", ")"), "rent");
  assert.equal(engine.spacedName("rent", "", "é"), "rent ");
});

test("a name from another note is only a variable where the line does math with it", () => {
  const prose = ["rice is on the list", "buy rice today", "- rice", "a **rice** bowl", "see [[rice]] = 2", "(rice)"];
  const math = ["rice", "rice * 2", "2 + rice", "rice = ", "total rice equals", "rice - 1", "2*rice*3"];
  const { tokens } = page([...prose, ...math].join("\n"), { "A.md": "rice = 4" });
  assert.deepEqual(tokens(0), []);
  assert.deepEqual(tokens(1), []);
  assert.equal(tokens(2).length, 0);
  assert.deepEqual(tokens(3), []);
  assert.deepEqual(tokens(4), []);
  for (let n = prose.length; n < prose.length + math.length; n++) assert.equal(tokens(n).length, 1, math[n - prose.length]);
});

test("a note's own names are colored in its sentences, and references know where they lead", () => {
  const { tokens } = page("rent = 5\nthe rent went up", { "A.md": "fee = 1" });
  assert.deepEqual(tokens(1)[0].target, { path: "Here.md", line: 0 });
});

test("everyday words are never names, and only = earns a warning", () => {
  for (const w of ["this", "that", "it", "you", "other"]) assert.equal(engine.parseDefinition(w + " = 5"), null, w);
  assert.ok(engine.parseDefinition("this month = 5"));
  assert.ok(engine.parseDefinition("other income = 5"));
  const { warnings } = page("This is 5\nthat = 3");
  assert.deepEqual([...warnings.keys()], [1]);
});

test("a definition that already shows its value needs no bubble", () => {
  const quiet = (text) => !!page(text).tokens(0)[0].quiet;
  assert.ok(quiet("rent = 1500"));
  assert.ok(quiet("rent = $1,200"));
  assert.ok(quiet("total = 2 + 3 = 5"));
  assert.ok(!quiet("rent = 1200 + 300"));
  assert.ok(!quiet("part = 1 / 3"));
});

test("hues start at the chosen color and leave out red, orange and amber", () => {
  const blue = engine.hueOf("#3984e6");
  assert.ok(Math.abs(blue - 257) <= 1, String(blue));
  for (const base of [blue, 0, 45, 99, 200, 359]) {
    const hues = engine.variableHues(base);
    assert.equal(new Set(hues).size, 10);
    assert.ok(hues.every((h) => h >= 100 && h < 360));
  }
  assert.equal(engine.variableHues(blue)[0], blue);
  assert.equal(engine.hueOf("#888888"), null);
});

test("a conflict can be told apart from a line that has no result anyway", () => {
  const notes = { "A.md": "rate = 5", "B.md": "rate = 6" };
  const index = new engine.VariableIndex();
  for (const [path, text] of Object.entries(notes)) index.set(path, engine.scanDefinitions(text));
  const settled = engine.createVars({ index, localPath: "Here.md", assumeConflicts: true });
  const ask = (text) => engine.evaluateBefore(text, { vars: settled.vars, assumeConflicts: true });
  assert.equal(ask("rate * 2"), "10");
  assert.equal(ask("the rate"), null);
});
