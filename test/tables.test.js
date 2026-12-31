"use strict";
// Table tests: findTable, splitRow, buildSummaryRow, previewSummary.

const test = require("node:test");
const assert = require("node:assert/strict");
const { tables } = require("../main.js");

// Helper: build a getLine(n) accessor over an array of lines.
const lines = (...rows) => {
  const get = (n) => rows[n];
  return { get, count: rows.length };
};
const find = (rows, cursorLine) => {
  const L = lines(...rows);
  return tables.findTable(L.get, L.count, cursorLine);
};

const BASIC = [
  "| Item | Price | Qty |",
  "|---|---|---|",
  "| a | 2 | 1 |",
  "| b | 4 | 3 |",
];

test("splitRow trims cells and respects escaped pipes", () => {
  assert.deepEqual(tables.splitRow("| a | b |"), ["a", "b"]);
  assert.deepEqual(tables.splitRow("a|b"), ["a", "b"]);
  assert.deepEqual(tables.splitRow("| a \\| b | c |"), ["a \\| b", "c"]);
});

test("findTable locates header, body and width from any row in the table", async (t) => {
  for (const cursor of [0, 1, 2, 3]) {
    await t.test(`cursor on line ${cursor}`, () => {
      const tb = find(BASIC, cursor);
      assert.equal(tb.headerLine, 0);
      assert.equal(tb.width, 3);
      assert.deepEqual(tb.body, [2, 3]);
      assert.equal(tb.summaryLine, -1);
      assert.equal(tb.summaryOp, null);
    });
  }
});

test("findTable returns null outside a table", () => {
  const rows = ["# Heading", "", ...BASIC, "", "after"];
  assert.equal(find(rows, 0), null);
  assert.equal(find(rows, 1), null);
  assert.equal(find(rows, 7), null);
});

test("findTable returns null when there is no delimiter row", () => {
  assert.equal(find(["| a | b |", "| 1 | 2 |"], 0), null);
});

test("findTable recognizes an existing summary row", () => {
  const rows = [...BASIC, "| **Sum** | 6 | 4 |"];
  const tb = find(rows, 2);
  assert.equal(tb.summaryLine, 4);
  assert.equal(tb.summaryOp, "Sum");
  assert.deepEqual(tb.body, [2, 3]); // summary row is not counted as data
});

test("findTable recognizes a summary row with a value label", () => {
  const rows = [...BASIC, "| **Average** | 3 | 2 |"];
  const tb = find(rows, 2);
  assert.equal(tb.summaryOp, "Average");
  assert.equal(tb.summaryLine, 4);
});

test("buildSummaryRow creates a new summary row", () => {
  const L = lines(...BASIC);
  const tb = tables.findTable(L.get, L.count, 2);
  assert.equal(tables.buildSummaryRow(L.get, tb, "Sum", {}), "| **Sum** | 6 | 4 |");
  assert.equal(tables.buildSummaryRow(L.get, tb, "Count", {}), "| **Count** | 2 | 2 |");
  assert.equal(tables.buildSummaryRow(L.get, tb, "Max", {}), "| **Max** | 4 | 3 |");
});

test("buildSummaryRow is idempotent when re-run on an existing summary", () => {
  const rows = [...BASIC, "| **Sum** | 6 | 4 |"];
  const L = lines(...rows);
  const tb = tables.findTable(L.get, L.count, 2);
  const once = tables.buildSummaryRow(L.get, tb, "Sum", {});
  const rows2 = [...BASIC, once];
  const L2 = lines(...rows2);
  const tb2 = tables.findTable(L2.get, L2.count, 2);
  assert.equal(tables.buildSummaryRow(L2.get, tb2, "Sum", {}), once);
});

test("buildSummaryRow switches operation and updates the values", () => {
  const rows = [...BASIC, "| **Sum** | 6 | 4 |"];
  const L = lines(...rows);
  const tb = tables.findTable(L.get, L.count, 2);
  assert.equal(tables.buildSummaryRow(L.get, tb, "Average", {}), "| **Average** | 3 | 2 |");
});

test("buildSummaryRow keeps a column the user cleared", () => {
  const rows = [...BASIC, "| **Sum** |  | 4 |"];
  const L = lines(...rows);
  const tb = tables.findTable(L.get, L.count, 2);
  const row = tables.buildSummaryRow(L.get, tb, "Sum", {});
  assert.equal(row, "| **Sum** |  | 4 |");
});

test("buildSummaryRow keeps user-written text in a summary cell", () => {
  const rows = [...BASIC, "| **Sum** | total so far | 4 |"];
  const L = lines(...rows);
  const tb = tables.findTable(L.get, L.count, 2);
  const row = tables.buildSummaryRow(L.get, tb, "Sum", {});
  assert.equal(row, "| **Sum** | total so far | 4 |");
});

test("buildSummaryRow replaces the dash placeholder with a result", () => {
  const rows = [...BASIC, "| **Sum** | — | 4 |"];
  const L = lines(...rows);
  const tb = tables.findTable(L.get, L.count, 2);
  assert.equal(tables.buildSummaryRow(L.get, tb, "Sum", {}), "| **Sum** | 6 | 4 |");
});

test("a text column produces no value in the summary", () => {
  const rows = [
    "| Name | Note |",
    "|---|---|",
    "| x | hello |",
    "| y | world |",
  ];
  const L = lines(...rows);
  const tb = tables.findTable(L.get, L.count, 2);
  assert.equal(tables.buildSummaryRow(L.get, tb, "Sum", {}), "| **Sum** |  |");
});

test("previewSummary lists each numeric column's result", () => {
  const L = lines(...BASIC);
  const tb = tables.findTable(L.get, L.count, 2);
  assert.equal(tables.previewSummary(L.get, tb, "Sum", {}), "Price: 6 · Qty: 4");
});

test("previewSummary reports when no column is numeric", () => {
  const rows = ["| a | b |", "|---|---|", "| x | y |"];
  const L = lines(...rows);
  const tb = tables.findTable(L.get, L.count, 2);
  assert.equal(tables.previewSummary(L.get, tb, "Sum", {}), "No numeric columns");
});

test("currency columns sum with the symbol", () => {
  const rows = [
    "| Vendor | Amount |",
    "|---|---|",
    "| a | $1.50 |",
    "| b | $2.25 |",
  ];
  const L = lines(...rows);
  const tb = tables.findTable(L.get, L.count, 2);
  assert.equal(tables.buildSummaryRow(L.get, tb, "Sum", {}), "| **Sum** | $3.75 |");
});

test("findTable lists every summary row when several are present", () => {
  const rows = [...BASIC, "| **Sum** | 6 | 4 |", "| **Count** | 2 | 2 |"];
  const tb = find(rows, 2);
  assert.deepEqual(tb.summaries, [{ line: 4, op: "Sum" }, { line: 5, op: "Count" }]);
  assert.equal(tb.summaryLine, 4);
  assert.equal(tb.summaryOp, "Sum");
  assert.deepEqual(tb.body, [2, 3]);
  assert.equal(tb.bottom, 5);
});

test("findTable reports no summaries and bottom line for a plain table", () => {
  const tb = find(BASIC, 2);
  assert.deepEqual(tb.summaries, []);
  assert.equal(tb.bottom, 3);
});

test("buildSummaryRow updates each summary against its own operation", () => {
  const rows = [...BASIC, "| **Sum** | 0 | 0 |", "| **Max** | 0 | 0 |"];
  const L = lines(...rows);
  const tb = tables.findTable(L.get, L.count, 2);
  assert.equal(tables.buildSummaryRow(L.get, tb, "Sum", {}), "| **Sum** | 6 | 4 |");
  assert.equal(tables.buildSummaryRow(L.get, tb, "Max", {}), "| **Max** | 4 | 3 |");
});

const { engine } = require("../main.js");
const sum = (op, ...raw) => engine.summarize(op, raw.map((r) => engine.parseCell(r)));

test("Median: odd, even, single cell", () => {
  assert.equal(sum("Median", "1", "3", "2"), "2");
  assert.equal(sum("Median", "1", "2"), "1.5");
  assert.equal(sum("Median", "5"), "5");
  assert.equal(sum("Median", "1 ft", "6 in", "2 ft"), "1 ft");
});

test("Range on currency and mixed units", () => {
  assert.equal(sum("Range", "$5", "$12.50", "$3"), "$9.50");
  assert.equal(sum("Range", "1 ft", "6 in"), "0.5 ft");
  assert.equal(sum("Range", "5"), "0");
});

test("Std dev is the sample form", () => {
  assert.equal(sum("Std dev", "2", "4", "4", "4", "5", "5", "7", "9"), "2.13809");
  assert.equal(sum("Std dev", "5"), null);
});

test("temperature columns skip Range and Std dev", () => {
  assert.equal(sum("Range", "10°C", "20°C"), null);
  assert.equal(sum("Std dev", "10°C", "20°C"), null);
});

test("Std dev summary row label", () => {
  const rows = ["| a | b |", "|---|---|", "| x | 1 |", "| y | 3 |", "| **Std dev:** 1.414214 | |"];
  const L = lines(...rows);
  const tb = tables.findTable(L.get, L.count, 2);
  assert.deepEqual(tb.summaries, [{ line: 4, op: "Std dev" }]);
});

test("tableHasSummary", () => {
  const rows = ["| a | b |", "|---|---|", "| x | 1 |", "| **Sum:** 1 | |", "", "text"];
  const L = lines(...rows);
  assert.equal(tables.tableHasSummary(L.get, L.count, 2), true);
  assert.equal(tables.tableHasSummary(L.get, L.count, 5), false);
  const P = lines(...BASIC);
  assert.equal(tables.tableHasSummary(P.get, P.count, 2), false);
});

test("a summary menu title carries its result", () => {
  const { tables } = require("../main.js");
  const lines = ["| Item | Cost |", "| --- | --- |", "| a | $50 |", "| b | $4.70 |"];
  const get = (n) => lines[n];
  const table = tables.findTable(get, lines.length, 2);
  assert.equal(tables.summaryTitle(get, table, "Sum", {}), "Sum · $54.70");
  assert.match(tables.summaryTitle(get, table, "Std dev", {}), /^Std dev \(sample\) · \$/);
});
