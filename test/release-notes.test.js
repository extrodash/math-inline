"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { version } = require("../manifest.json");
const { releaseNotes, releaseUpdate } = require("../main.js");

test("bundled release notes match the changelog and current version", () => {
  const source = readFileSync(join(__dirname, "../CHANGELOG.md"), "utf8").replace(/\r\n/g, "\n");
  const entries = source.split(/^## /m).slice(1).map((section) => {
    const newline = section.indexOf("\n");
    return [section.slice(0, newline).trim(), section.slice(newline).trim()];
  });
  assert.equal(entries[0][0], version);
  assert.deepEqual(releaseNotes(version), entries);
});

test("a fresh install quietly remembers the installed version", () => {
  assert.deepEqual(releaseUpdate("0.2.4", null), { version: "0.2.4", notes: [] });
});

test("a legacy install with settings sees the current release only", () => {
  assert.deepEqual(releaseUpdate("0.2.4", { ghostItalic: true }).notes.map(([v]) => v), ["0.2.4"]);
});

test("a skipped update includes all newer releases, newest first", () => {
  assert.deepEqual(releaseUpdate("0.2.4", { lastReleaseVersion: "0.2.1" }).notes.map(([v]) => v),
    ["0.2.4", "0.2.3", "0.2.2"]);
  assert.equal(releaseNotes("0.2.3")[0][0], "0.2.3");
});

test("reopening or downgrading does not show an update and versions compare numerically", () => {
  for (const seen of ["0.2.4", "0.2.10", "0.3.0"]) {
    assert.equal(releaseUpdate("0.2.4", { lastReleaseVersion: seen }), null);
  }
});

test("opt-out remembers the version without showing the update", () => {
  assert.deepEqual(releaseUpdate("0.2.4", { lastReleaseVersion: "0.2.2", showReleaseNotes: false }),
    { version: "0.2.4", notes: [] });
  assert.ok(releaseNotes("0.2.4").length > 0);
});
