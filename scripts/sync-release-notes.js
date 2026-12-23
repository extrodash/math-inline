"use strict";

const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const main = path.join(root, "main.js");
const log = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8").replace(/\r\n/g, "\n");
const entries = [...log.matchAll(/^## (\d+\.\d+\.\d+)\s*\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm)]
  .map(([, version, notes]) => [version, notes.trim()]);
const { version } = require("../manifest.json");
if (entries[0]?.[0] !== version) throw new Error("The first changelog section must match the manifest version.");
const source = fs.readFileSync(main, "utf8");
const block = /^const RELEASE_NOTES = \[\n[\s\S]*?^\];/m;
if (!block.test(source)) throw new Error("Release notes block not found in main.js.");
const bundle = "const RELEASE_NOTES = [\n" + entries.map((r) => "  " + JSON.stringify(r) + ",").join("\n") + "\n];";
fs.writeFileSync(main, source.replace(block, () => bundle));
