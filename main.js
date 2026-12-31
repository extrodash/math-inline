"use strict";
// Math Inline 0.2.6 — quick math inside Obsidian. Plain JS, no eval, no AI.
// The engine (top half) has no Obsidian imports so it can be tested in Node.

// =====================================================================
// Units
// =====================================================================
const U = {};
function unit(dim, sym, factor, names, opts = {}) {
  const u = { dim, sym, factor, ...opts };
  for (const n of names) U[n] = u;
  return u;
}
unit("length", "mm", 0.001, ["mm", "millimeter", "millimeters", "millimetre", "millimetres"]);
unit("length", "cm", 0.01, ["cm", "centimeter", "centimeters", "centimetre", "centimetres"]);
const METER = unit("length", "m", 1, ["meter", "meters", "metre", "metres"]);
unit("length", "km", 1000, ["km", "kilometer", "kilometers", "kilometre", "kilometres"]);
const INCH = unit("length", "in", 0.0254, ["inch", "inches"]);
unit("length", "ft", 0.3048, ["ft", "foot", "feet"]);
unit("length", "yd", 0.9144, ["yd", "yard", "yards"]);
unit("length", "mi", 1609.344, ["mi", "mile", "miles"]);
unit("mass", "mg", 0.001, ["mg", "milligram", "milligrams"]);
unit("mass", "g", 1, ["g", "gram", "grams"]);
unit("mass", "kg", 1000, ["kg", "kilogram", "kilograms", "kilo", "kilos"]);
unit("mass", "oz", 28.349523125, ["oz", "ounce", "ounces"]);
unit("mass", "lb", 453.59237, ["lb", "lbs", "pound", "pounds"]);
unit("volume", "mL", 1, ["ml", "mL", "milliliter", "milliliters", "millilitre", "millilitres"]);
unit("volume", "L", 1000, ["l", "L", "liter", "liters", "litre", "litres"]);
unit("volume", "tsp", 4.92892159375, ["tsp", "teaspoon", "teaspoons"]);
unit("volume", "tbsp", 14.78676478125, ["tbsp", "tablespoon", "tablespoons"]);
const FLOZ = unit("volume", "fl oz", 29.5735295625, ["floz"]);
unit("volume", "cups", 236.5882365, ["cup", "cups"], { one: "cup" });
unit("volume", "pt", 473.176473, ["pt", "pint", "pints"]);
unit("volume", "qt", 946.352946, ["qt", "quart", "quarts"]);
unit("volume", "gal", 3785.411784, ["gal", "gallon", "gallons"]);
unit("time", "ms", 0.001, ["ms", "millisecond", "milliseconds"]);
unit("time", "s", 1, ["s", "sec", "secs", "second", "seconds"]);
const MINUTE = unit("time", "min", 60, ["min", "mins", "minute", "minutes"]);
unit("time", "h", 3600, ["h", "hr", "hrs", "hour", "hours"]);
const DAY = unit("time", "days", 86400, ["d", "day", "days"], { one: "day" });
const WEEK = unit("time", "weeks", 604800, ["wk", "wks", "week", "weeks"], { one: "week" });
unit("cal", "months", 1, ["month", "months", "mo"], { one: "month", months: 1 });
unit("cal", "years", 12, ["year", "years", "yr", "yrs"], { one: "year", months: 12 });
unit("data", "B", 1, ["B", "byte", "bytes"]);
unit("data", "KB", 1e3, ["KB", "kB", "kb"]);
unit("data", "MB", 1e6, ["MB", "mb"]);
unit("data", "GB", 1e9, ["GB", "gb"]);
unit("data", "TB", 1e12, ["TB", "tb"]);
unit("data", "KiB", 1024, ["KiB"]);
unit("data", "MiB", 1024 ** 2, ["MiB"]);
unit("data", "GiB", 1024 ** 3, ["GiB"]);
const TEMP = (sym, to, from, names) => unit("temp", sym, 1, names, { to, from });
TEMP("°C", (v) => v + 273.15, (k) => k - 273.15, ["°C", "°c", "C", "celsius"]);
TEMP("°F", (v) => (v - 32) * 5 / 9 + 273.15, (k) => (k - 273.15) * 9 / 5 + 32, ["°F", "°f", "F", "fahrenheit"]);
TEMP("K", (v) => v, (k) => k, ["K", "kelvin"]);

const toBase = (v, u) => (u.to ? u.to(v) : v * u.factor);
const fromBase = (b, u) => (u.from ? u.from(b) : b / u.factor);

const CURRENCY = new Set(["$", "€", "£", "¥", "₹", "₩"]);
const SCALE = { k: 1e3, K: 1e3, thousand: 1e3, million: 1e6, mil: 1e6, billion: 1e9, bn: 1e9, trillion: 1e12 };
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTHS_FULL = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const FUNCS1 = { sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil };
const FUNCSN = { min: 1, max: 1, avg: 1, average: 1, mean: 1, sum: 1 };
// Operator words. Phrases are listed longest first so "divide by" is not read as "divide" then "by".
const ADD_WORDS = ["plus", "add"];
const SUB_WORDS = ["minus", "subtract"];
const MUL_WORDS = [["multiplied", "by"], ["multiply", "by"], ["multiply"], ["times"]];
const DIV_WORDS = [["divided", "by"], ["divide", "by"], ["divide"], ["over"]];
const OPS = { "+": "+", "-": "-", "−": "-", "*": "*", "×": "*", "·": "*", "/": "/", "÷": "/", "^": "^", "%": "%", "(": "(", ")": ")", ",": ",", "!": "!" };

// Number words: "five" is 5, "twenty-five" is 25, "two hundred" is 200. Keys are lowercase.
const NUM_WORD = new Map(Object.entries({
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
}));
const NUM_SCALE_W = new Map(Object.entries({ hundred: 100, thousand: 1e3, million: 1e6, billion: 1e9 }));
const isNumberWord = (w) => NUM_WORD.has(w) || NUM_SCALE_W.has(w);

// Reads a run of number words starting at src[start], e.g. "one hundred twenty-three" (3 words).
// British "and" is allowed only after hundred/thousand/million/billion and before a part below 100
// ("two hundred and five"). It is skipped, so `words` holds only real number words.
function scanNumberWords(src, start) {
  const words = [];
  let p = start, afterAnd = false;
  for (;;) {
    const m = src.slice(p).match(/^[A-Za-z]+/);
    if (!m || !isNumberWord(m[0].toLowerCase())) break;
    if (afterAnd && NUM_SCALE_W.has(m[0].toLowerCase())) break; // "one thousand and five hundred": not below 100
    words.push(m[0].toLowerCase());
    p += m[0].length;
    const sep = src.slice(p).match(/^(?:\s+|-)(?=[A-Za-z])/);
    if (!sep) break;
    const next = src.slice(p + sep[0].length).match(/^[A-Za-z]+/);
    if (!next) break;
    const nw = next[0].toLowerCase();
    if (nw === "and" && sep[0] !== "-" && !afterAnd && NUM_SCALE_W.has(words[words.length - 1])) {
      const after = src.slice(p + sep[0].length + 3).match(/^\s+([A-Za-z]+)/);
      const v = after ? NUM_WORD.get(after[1].toLowerCase()) : undefined;
      if (v === undefined || v < 1) break;
      p += sep[0].length + 3 + after[0].length - after[1].length;
      afterAnd = true;
      continue;
    }
    if (!isNumberWord(nw)) break;
    p += sep[0].length;
  }
  return { words, len: p - start };
}

const DIGIT_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
// Reads " point five six" at src[p]: "point" followed by one or more digit words (zero to nine).
function scanPointDigits(src, p) {
  const m = src.slice(p).match(/^\s+point\b/i);
  if (!m) return null;
  let q = p + m[0].length, digits = "";
  for (;;) {
    const d = src.slice(q).match(/^\s+([A-Za-z]+)(?![A-Za-z-])/);
    if (!d) break;
    const k = DIGIT_WORDS.indexOf(d[1].toLowerCase());
    if (k < 0) break;
    digits += k; q += d[0].length;
  }
  return digits ? { digits, len: q - p } : null;
}

// Value of a number-word run, or null when the order is not valid English ("five six", "twenty hundred").
// prev tracks the last part: start, unit (1-9), teen (0 or 10-19), tens (20-90), hundred, scale.
function wordsToNumber(words) {
  if (words.length > 1 && words.includes("zero")) return null;
  let total = 0, group = 0, prev = "start", lastScale = Infinity;
  for (const w of words) {
    if (w === "hundred") {
      if (prev !== "unit") return null;
      group *= 100; prev = "hundred";
    } else if (NUM_SCALE_W.has(w)) {
      const sc = NUM_SCALE_W.get(w);
      if (!["unit", "teen", "tens", "hundred"].includes(prev) || sc >= lastScale) return null;
      total += group * sc; group = 0; lastScale = sc; prev = "scale";
    } else {
      const v = NUM_WORD.get(w);
      const kind = v >= 20 ? "tens" : v >= 1 && v <= 9 ? "unit" : "teen";
      const ok = prev === "start" || prev === "scale" || prev === "hundred" || (prev === "tens" && kind === "unit");
      if (!ok) return null;
      group += v; prev = kind;
    }
  }
  return total + group;
}

// =====================================================================
// Tokenizer
// =====================================================================
// vars (optional) is a variable matcher from createVars(): named values become one "var" token.
function tokenize(src, vars) {
  const toks = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    const rest = src.slice(i);
    if (/\s/.test(ch)) { i++; continue; }
    const sp = i === 0 || /\s/.test(src[i - 1]);
    let m;
    // A known variable name, checked before number words and units so a name always wins.
    if (vars && /^[\p{L}_]/u.test(ch) && !(i > 0 && /[\p{L}_]/u.test(src[i - 1]))) {
      const hit = vars.match(src, i);
      if (hit) {
        toks.push({ t: hit.conflict ? "conflict" : "var", name: hit.name, val: hit.val, grouped: hit.grouped, decimals: hit.decimals, sp });
        i += hit.len; continue;
      }
    }
    if ((m = rest.match(/^(\d{4})-(\d{2})-(\d{2})(?![\d-])/))) {
      toks.push({ t: "date", d: new Date(+m[1], +m[2] - 1, +m[3]), sp });
      i += m[0].length; continue;
    }
    if ((m = rest.match(/^(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(?:e[-+]?\d+)?(?![\d,]\d)/i)) || (m = rest.match(/^\.\d+/))) {
      const raw = m[0];
      toks.push({ t: "num", v: parseFloat(raw.replace(/,/g, "")), grouped: raw.includes(","), decimals: raw.includes("."), sp });
      i += raw.length; continue;
    }
    // A run of number words becomes one number token. If the run is not valid, only its first word counts.
    if ((m = rest.match(/^[A-Za-z]+/)) && NUM_WORD.has(m[0].toLowerCase())) {
      const ph = scanNumberWords(src, i);
      let v = wordsToNumber(ph.words), len = ph.len;
      if (v === null) { v = NUM_WORD.get(ph.words[0]); len = ph.words[0].length; }
      // "three point five" is 3.5. Only digit words count after "point".
      const pt = scanPointDigits(src, i + len);
      if (pt) {
        toks.push({ t: "num", v: parseFloat(v + "." + pt.digits), grouped: false, decimals: true, words: true, sp });
        i += len + pt.len; continue;
      }
      toks.push({ t: "num", v, grouped: false, decimals: false, words: true, sp });
      i += len; continue;
    }
    if ((m = rest.match(/^(?:°[CFcf]|[A-Za-zµπ]+)/))) {
      toks.push({ t: "word", w: m[0], lw: m[0].toLowerCase(), sp, glued: i > 0 && /[\d.]/.test(src[i - 1]) });
      i += m[0].length; continue;
    }
    if (rest.startsWith("**")) { toks.push({ t: "op", o: "^", sp }); i += 2; continue; }
    if (CURRENCY.has(ch)) { toks.push({ t: "cur", c: ch, sp }); i++; continue; }
    if (OPS[ch]) { toks.push({ t: "op", o: OPS[ch], sp }); i++; continue; }
    toks.push({ t: "junk", sp }); i++;
  }
  return toks;
}

// =====================================================================
// Values: { v, unit, cur, pct, asPct } or { date }
// v is stored in base units when unit is set.
// =====================================================================
const num = (v, extra) => ({ v, unit: null, cur: null, ...extra });
const isPlain = (a) => !a.unit && !a.cur && !a.date;
function fail() { throw new Error("no parse"); }

function addSub(a, b, sign) {
  if (a.date || b.date) return dateAdd(a, b, sign);
  if (b.pct && !a.pct && !b.unit && !b.cur) return { ...a, v: a.v * (1 + sign * b.v), pct: false }; // 150 + 20%
  if (a.cur || b.cur) {
    if (a.unit || b.unit) fail();
    if (a.cur && b.cur && a.cur !== b.cur) fail();
    return num(a.v + sign * b.v, { cur: a.cur || b.cur });
  }
  if (a.unit && b.unit) {
    if (a.unit.dim !== b.unit.dim || a.unit.dim === "temp" || a.unit.dim === "cal") fail();
    return { ...a, v: a.v + sign * b.v };
  }
  if (a.unit) {
    if (a.unit.dim === "cal") fail();
    return { ...a, v: toBase(fromBase(a.v, a.unit) + sign * b.v, a.unit) };
  }
  if (b.unit) {
    if (b.unit.dim === "cal" || b.unit.dim === "temp") fail();
    return { ...b, v: toBase(a.v, b.unit) + sign * b.v };
  }
  return num(a.v + sign * b.v, { pct: !!(a.pct && b.pct) });
}

function mulDiv(a, b, div) {
  if (a.date || b.date) fail();
  for (const x of [a, b]) if (x.unit && (x.unit.dim === "temp" || x.unit.dim === "cal")) fail();
  const aq = a.unit || a.cur, bq = b.unit || b.cur;
  if (div) {
    if (b.v === 0) fail();
    if (aq && bq) {
      if ((a.unit ? a.unit.dim : a.cur) !== (b.unit ? b.unit.dim : b.cur)) fail();
      return num(a.v / b.v);
    }
    if (bq) fail();
    return { ...a, v: a.v / b.v, pct: false };
  }
  if (aq && bq) fail();
  if (bq) return { ...b, v: a.v * b.v, pct: false };
  return { ...a, v: a.v * b.v, pct: false };
}

function dateAdd(a, b, sign) {
  if (a.date && b.date) {
    if (sign > 0) fail();
    return { v: Math.round((a.date - b.date) / 86400000) * 86400, unit: DAY, cur: null };
  }
  if (!a.date || !b.unit) fail();
  const d = new Date(a.date);
  if (b.unit.dim === "cal") {
    const n = fromBase(b.v, b.unit) * b.unit.months * sign;
    if (!Number.isInteger(n)) fail();
    d.setMonth(d.getMonth() + n);
  } else if (b.unit.dim === "time") {
    const days = b.v / 86400;
    if (Math.abs(days - Math.round(days)) > 1e-9) fail();
    d.setDate(d.getDate() + sign * Math.round(days));
  } else fail();
  return { date: d };
}

function convert(a, target) {
  if (target === "%") {
    if (!isPlain(a)) fail();
    return num(a.v, { asPct: true });
  }
  if (!a.unit || a.unit.dim !== target.dim || target.dim === "cal") fail();
  return { ...a, unit: target };
}

// =====================================================================
// Parser (recursive descent). Throws on anything it doesn't fully understand.
// =====================================================================
function parse(toks, opts) {
  let i = 0;
  let ops = 0;
  const hasTime = toks.some((t) => t.t === "word" && t.w !== "m" && U[t.w] && U[t.w].dim === "time");
  const peek = (k = 0) => toks[i + k];
  const isW = (w, k = 0) => { const t = toks[i + k]; return !!t && t.t === "word" && t.lw === w; };
  const isO = (o, k = 0) => { const t = toks[i + k]; return !!t && t.t === "op" && t.o === o; };
  const eatW = (...ws) => { for (let k = 0; k < ws.length; k++) if (!isW(ws[k], k)) return false; i += ws.length; return true; };
  const eatAny = (list) => list.some((ws) => eatW(...ws));
  const today = () => { const d = new Date(opts.now || Date.now()); d.setHours(0, 0, 0, 0); return d; };

  function unitAt(k = 0) {
    const t = toks[i + k];
    if (!t || t.t !== "word") return null;
    if (t.lw === "fl" && isW("oz", k + 1)) return { u: FLOZ, n: 2 };
    if (t.w === "m") return { u: hasTime ? MINUTE : METER, n: 1 };
    if (t.lw === "in") return null;
    const u = U[t.w] || (t.w.length > 2 ? U[t.lw] : null);
    return u ? { u, n: 1 } : null;
  }

  function top() {
    let v = expr();
    while (peek() && peek().t === "word" && ["in", "to", "as", "into"].includes(peek().lw)) {
      const kw = peek().lw;
      if (isO("%", 1) || isW("percent", 1)) {
        i += 2;
        if (kw === "as" && eatW("of")) { // 356 as % of 1780
          const b = expr();
          if (b.date || v.date) fail();
          const same = (isPlain(v) && isPlain(b)) || (v.cur && b.cur === v.cur) || (v.unit && b.unit && v.unit.dim === b.unit.dim);
          if (!same || b.v === 0) fail();
          v = num(v.v / b.v, { asPct: true });
        } else v = convert(v, "%");
        ops++; continue;
      }
      i++;
      let u;
      if (isW("in")) { u = { u: INCH, n: 1 }; } else u = unitAt();
      if (!u) fail();
      i += u.n;
      v = convert(v, u.u); ops++;
    }
    return v;
  }

  function expr() {
    let v = term();
    for (;;) {
      let sign = 0;
      if (isO("+") || ADD_WORDS.some((w) => isW(w))) sign = 1;
      else if (isO("-") || SUB_WORDS.some((w) => isW(w))) sign = -1;
      else break;
      i++; ops++;
      v = addSub(v, term(), sign);
    }
    return v;
  }

  function term() {
    let v = unary();
    for (;;) {
      if (isO("*") || (isW("x") && peek(1) && peek(1).t !== "word")) { i++; ops++; v = mulDiv(v, unary(), false); continue; }
      if (eatAny(MUL_WORDS)) { ops++; v = mulDiv(v, unary(), false); continue; }
      if (isO("/")) { i++; ops++; v = mulDiv(v, unary(), true); continue; }
      if (eatAny(DIV_WORDS)) { ops++; v = mulDiv(v, unary(), true); continue; }
      if (v.pct && (isW("of") || isW("off") || isW("on"))) {
        const w = peek().lw; i++; ops++;
        const b = unary();
        if (b.date) fail();
        const f = w === "of" ? v.v : w === "off" ? 1 - v.v : 1 + v.v;
        v = { ...b, v: b.v * f, pct: false };
        continue;
      }
      const t = peek();
      if (t && (t.t === "var" || (t.t === "op" && t.o === "(") || (t.t === "word" && (t.lw === "pi" || t.w === "π" || FUNCS1[t.lw] || FUNCSN[t.lw])))) {
        ops++; v = mulDiv(v, unary(), false); continue;
      }
      break;
    }
    return v;
  }

  function unary() {
    if (isO("-") || isW("negative") || isW("minus")) { i++; const v = unary(); if (v.date) fail(); return { ...v, v: v.unit && v.unit.to ? toBase(-fromBase(v.v, v.unit), v.unit) : -v.v }; }
    if (isO("+")) { i++; return unary(); }
    return power();
  }

  function power() {
    const b = postfix();
    if (isO("^") || isW("to") && isW("the", 1) && isW("power", 2) && isW("of", 3)) {
      if (isO("^")) i++; else i += 4;
      ops++;
      const e = unary();
      if (!isPlain(b) || !isPlain(e)) fail();
      return num(Math.pow(b.v, e.v));
    }
    return b;
  }

  function postfix() {
    let v = primary();
    while (isW("squared") || isW("cubed")) {
      const p = peek().lw === "squared" ? 2 : 3; i++; ops++;
      if (!isPlain(v)) fail();
      v = num(Math.pow(v.v, p));
    }
    return v;
  }

  function args() {
    if (!isO("(")) fail();
    i++;
    const list = [top()];
    while (isO(",")) { i++; list.push(top()); }
    if (!isO(")")) fail();
    i++;
    return list;
  }

  function primary() {
    const t = peek();
    if (!t) fail();
    if (t.t === "op" && t.o === "(") {
      i++; const v = top();
      if (!isO(")")) fail();
      i++; return v;
    }
    if (t.t === "cur") {
      i++;
      if (!peek() || peek().t !== "num") fail();
      return num(number().v, { cur: t.c });
    }
    if (t.t === "num") return quantity();
    if (t.t === "var") { i++; return { ...t.val }; }
    if (t.t === "date") { i++; return { date: t.d }; }
    if (t.t !== "word") fail();
    const w = t.lw;
    if (w === "pi" || t.w === "π") { i++; return num(Math.PI); }
    if (w === "today" || w === "tomorrow" || w === "yesterday") {
      i++;
      const d = today();
      d.setDate(d.getDate() + (w === "tomorrow" ? 1 : w === "yesterday" ? -1 : 0));
      return { date: d };
    }
    if (MONTHS.includes(w) || MONTHS_FULL.includes(w) || w === "sept") return monthDate();
    if ((w === "days" || w === "weeks") && (isW("until", 1) || isW("since", 1) || isW("till", 1))) {
      const since = peek(1).lw === "since";
      i += 2; ops++;
      const d = primary();
      if (!d.date) fail();
      const days = Math.round((since ? today() - d.date : d.date - today()) / 86400000);
      return { v: days * 86400, unit: w === "days" ? DAY : WEEK, cur: null };
    }
    if (eatW("cube", "root", "of")) { ops++; const v = unary(); if (!isPlain(v)) fail(); return num(Math.cbrt(v.v)); }
    if (eatW("square", "root", "of")) { ops++; const v = power(); if (!isPlain(v) || v.v < 0) fail(); return num(Math.sqrt(v.v)); }
    if (FUNCS1[w]) {
      i++; ops++;
      const a = isO("(") ? args() : [power()];
      if (a.length !== 1) fail();
      const x = a[0];
      if (x.date) fail();
      if (w === "sqrt") { if (!isPlain(x) || x.v < 0) fail(); return num(Math.sqrt(x.v)); }
      if (x.unit) return { ...x, v: toBase(FUNCS1[w](fromBase(x.v, x.unit)), x.unit) };
      return { ...x, v: FUNCS1[w](x.v) };
    }
    if (FUNCSN[w]) {
      i++; ops++;
      const a = args();
      if (a.length < 2) fail();
      if (w === "min" || w === "max") {
        let best = a[0];
        for (const x of a.slice(1)) {
          addSub({ ...best, pct: false }, { ...x, pct: false }, -1); // same kind?
          if (w === "min" ? x.v < best.v : x.v > best.v) best = x;
        }
        return { ...best, pct: false };
      }
      let s = a[0];
      for (const x of a.slice(1)) s = addSub({ ...s, pct: false }, { ...x, pct: false }, 1);
      return w === "sum" ? s : mulDiv(s, num(a.length), true);
    }
    fail();
  }

  function monthDate() { // Apr 24 2027 / April 24, 2027 / Apr 24
    const m = MONTHS.indexOf(peek().lw.slice(0, 3)); i++;
    const dt = peek();
    if (!dt || dt.t !== "num" || dt.decimals || dt.v < 1 || dt.v > 31) fail();
    i++;
    if (isO(",")) i++;
    let year;
    const y = peek();
    if (y && y.t === "num" && !y.decimals && !y.grouped && y.v >= 1000 && y.v <= 9999) { year = y.v; i++; }
    const now = today();
    let d = new Date(year || now.getFullYear(), m, dt.v);
    if (!year && d < now) d = new Date(now.getFullYear() + 1, m, dt.v);
    return { date: d };
  }

  function number() {
    const t = peek(); i++;
    let v = t.v;
    const s = peek();
    if (s && s.t === "word" && SCALE[s.w] !== undefined && (s.w.length > 1 || s.glued)) { v *= SCALE[s.w]; i++; }
    return num(v);
  }

  function quantity() {
    const n = number();
    if (isO("%") || isW("percent")) { i++; return num(n.v / 100, { pct: true }); }
    const u = unitAfterNumber();
    if (!u) return n;
    let v = { v: toBase(n.v, u), unit: u, cur: null };
    while (peek() && peek().t === "num" && u.dim !== "temp" && u.dim !== "cal") { // 3 ft 4 in, 1h 30m
      const save = i;
      const n2 = number();
      const u2 = unitAfterNumber();
      if (!u2 || u2.dim !== u.dim) { i = save; break; }
      v = { ...v, v: v.v + toBase(n2.v, u2) };
      ops++;
    }
    return v;
  }

  function unitAfterNumber() {
    if (isW("in")) {
      // "5 in" = inches, unless "in" is a conversion: "5 km in mi" never reaches here,
      // but "5 in hours" would. If a non-length unit follows, it's not inches.
      const save = i; i++;
      const nxt = unitAt();
      i = save;
      if (nxt && nxt.u.dim !== "length") return null;
      if (!nxt && peek(1) && peek(1).t === "op" && peek(1).o === "%") return null; // "5 in %"
      i++;
      return INCH;
    }
    const u = unitAt();
    if (!u) return null;
    i += u.n;
    return u.u;
  }

  const v = top();
  if (i !== toks.length) fail();
  return { v, ops };
}

// =====================================================================
// Formatting
// =====================================================================
function fmtNumber(n, { decimals = 6, grouped = false, fixed = null } = {}) {
  if (!isFinite(n)) return null;
  n = parseFloat(n.toPrecision(12));
  if (Math.abs(n) >= 1e21) return String(n);
  let s = fixed != null ? n.toFixed(fixed) : n.toFixed(decimals);
  if (fixed == null && s.includes(".")) s = s.replace(/\.?0+$/, "");
  if (/^-0(\.0*)?$/.test(s)) s = s.slice(1);
  if (grouped) {
    const [int, frac] = s.split(".");
    s = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (frac ? "." + frac : "");
  }
  return s;
}

function isoDate(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Whole-number output in words, for results of expressions written in words.
const ONES_W = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS_W = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
function below1000Words(n) {
  const parts = [];
  if (n >= 100) parts.push(ONES_W[Math.floor(n / 100)] + " hundred");
  const r = n % 100;
  if (r) parts.push(r < 20 ? ONES_W[r] : TENS_W[Math.floor(r / 10)] + (r % 10 ? "-" + ONES_W[r % 10] : ""));
  return parts.join(" ");
}
function numberToWords(n) { // integers below one trillion
  if (n === 0) return "zero";
  let x = Math.abs(n);
  const parts = [];
  for (const [size, name] of [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"]]) {
    if (x >= size) { parts.push(below1000Words(Math.floor(x / size)) + " " + name); x %= size; }
  }
  if (x) parts.push(below1000Words(x));
  return (n < 0 ? "negative " : "") + parts.join(" ");
}
// Decimals with up to this many fraction digits are spelled out ("two point five"); longer ones stay in digits.
const SPELL_MAX_FRACTION = 3;
function spell(s, o) {
  if (!o.words || s == null) return s;
  const m = s.match(/^(-?)(\d{1,12})(?:\.(\d+))?$/);
  if (!m) return s; // huge values stay in digits
  const [, neg, int, frac] = m;
  if (!frac) return numberToWords(Number(s));
  if (frac.length > SPELL_MAX_FRACTION) return s;
  return (neg ? "negative " : "") + numberToWords(Number(int)) + " point " + [...frac].map((d) => ONES_W[+d]).join(" ");
}

function formatValue(val, o = {}) {
  const decimals = o.maxDecimals ?? 6;
  const grouped = !!o.grouped;
  if (val.date) return o.formatDate ? o.formatDate(val.date) : isoDate(val.date);
  if (val.asPct || (val.pct && o.keepPct)) return fmtNumber(val.v * 100, { decimals, grouped }) + "%";
  if (val.cur) {
    const whole = Math.abs(val.v - Math.round(val.v)) < 1e-9;
    const s = fmtNumber(Math.abs(val.v), { grouped, fixed: whole && !o.hadDecimals ? 0 : 2 });
    return (val.v < 0 ? "-" : "") + val.cur + s;
  }
  if (val.unit) {
    const d = fromBase(val.v, val.unit);
    const s = spell(fmtNumber(d, { decimals, grouped }), o);
    const sym = val.unit.one && Math.abs(d) === 1 ? val.unit.one : val.unit.sym;
    return s + " " + sym;
  }
  return spell(fmtNumber(val.v, { decimals, grouped }), o);
}

// =====================================================================
// Public engine API
// =====================================================================
// Splits the text before the cursor into [_, expression, trailing space] when it ends in a trigger:
// "=", "equals"/"equal", or "is" when isTrigger is on. Null otherwise.
function matchTrigger(before, isTrigger = true) {
  const re = isTrigger ? /^(.*?)(?:=|\b(?:equals?|is)\b)(\s*)$/i : /^(.*?)(?:=|\bequals?\b)(\s*)$/i;
  const m = before.match(re);
  return !m || /[=<>!]$/.test(m[1]) ? null : m;
}

// Words that show an expression continues to the left: operator words and number words.
const CUT_WORDS = new Set([
  ...ADD_WORDS, ...SUB_WORDS, ...MUL_WORDS.map((ws) => ws[0]), ...DIV_WORDS.map((ws) => ws[0]),
  ...NUM_SCALE_W.keys(), "point", "and", "negative",
]);
// True when the token before a parsed suffix shows the suffix was cut out of a longer expression.
// Prose words are fine ("Total spent: 5+5"). A symbol operator counts only when attached to the
// suffix, so a label dash ("Budget - 5+5") is still allowed.
function cutsExpression(prev, first) {
  if (prev.t === "num") return true;
  if (prev.t === "word") return CUT_WORDS.has(prev.lw);
  if (prev.t === "op") return ["+", "-", "*", "/", "^"].includes(prev.o) && !first.sp;
  return false;
}

// Evaluate the text before "=". Takes the longest trailing run of tokens that
// parses completely and contains a real operation. Silence (null) beats a wrong answer.
function evaluateBefore(text, o = {}) {
  const all = tokenize(text, o.vars);
  // Asks "would this answer if the conflict were settled?", so a conflict is only reported where a result belongs.
  if (o.assumeConflicts) for (const t of all) if (t.t === "conflict") t.t = "var";
  // Never answer just the tail of "rate + 2 * 3" if rate has competing values.
  if (!all.length || all.some((t) => t.t === "conflict")) return null;
  for (let k = Math.max(0, all.length - 60); k < all.length; k++) {
    const t0 = all[k];
    if (t0.t === "junk") continue;
    if (t0.t === "op" && !["(", "-", "+"].includes(t0.o)) continue;
    if (t0.t === "op" && t0.o !== "(") { const n = all[k + 1]; if (!n || n.sp) continue; } // "Budget - 5+5"
    if (k > 0 && !t0.sp && all[k - 1].t === "word") continue; // "Q4" ≠ "4"
    // "$5 + €2": a suffix must not pick up a currency that conflicts with one earlier on the line.
    const before = all.slice(0, k).filter((t) => t.t === "cur").map((t) => t.c);
    const inSlice = all.slice(k).filter((t) => t.t === "cur").map((t) => t.c);
    if (before.length && inSlice.some((c) => !before.includes(c))) continue;
    let res;
    try { res = parse(all.slice(k), o); } catch (e) { continue; }
    if (k > 0 && cutsExpression(all[k - 1], t0)) return null; // "two hundred and five plus one" must not become "five plus one"
    const slice = all.slice(k);
    // A lone variable ("rent =") shows its value when allowBare is set; any other bare value stays silent.
    const bareVar = !!o.allowBare && slice.length === 1 && slice[0].t === "var";
    if (!res.ops && !bareVar) return null; // longest parse is a bare value
    // Words in, words out: spelled only when every number in the expression was written as a word.
    // A variable always gives digits.
    const words = slice.some((t) => t.t === "num") && slice.every((t) => t.t !== "num" || t.words) && !slice.some((t) => t.t === "var");
    const s = formatValue(res.v, { ...o, words, keepPct: bareVar, grouped: slice.some((t) => t.grouped), hadDecimals: slice.some((t) => t.decimals) });
    return s == null || s.includes("NaN") ? null : s;
  }
  return null;
}

// A table cell is a single value, never an expression.
function parseCell(text) {
  const s = text.replace(/\*\*|__|~~/g, "").trim();
  if (!s) return null;
  const toks = tokenize(s);
  if (!toks.length) return null;
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.t === "junk" || t.t === "date") return null;
    if (t.t === "op" && !(t.o === "%" || (t.o === "-" && k === 0))) return null;
  }
  let res;
  try { res = parse(toks, {}); } catch (e) { return null; }
  if (res.v.date || res.v.asPct) return null;
  return { value: res.v, grouped: toks.some((t) => t.grouped), decimals: toks.some((t) => t.decimals) };
}

const SUMMARY_OPS = ["Sum", "Average", "Min", "Max", "Count", "Product", "Median", "Range", "Std dev"];

function summarize(op, cells, o = {}) {
  if (!cells.length) return null;
  const grouped = cells.some((c) => c.grouped);
  const hadDecimals = cells.some((c) => c.decimals) || ["Average", "Median", "Range", "Std dev"].includes(op);
  const isTemp = (v) => v.unit && v.unit.dim === "temp";
  const allPct = cells.every((c) => c.value.pct);
  const vals = cells.map((c) => ({ ...c.value, pct: false }));
  try {
    let r;
    if (op === "Count") return String(vals.length);
    if (op === "Sum" || op === "Average") {
      if (vals.some((v) => v.unit && v.unit.dim === "temp")) {
        if (op === "Sum" || vals.some((v) => !v.unit || v.unit.dim !== "temp")) return null;
        r = { ...vals[0], v: vals.reduce((a, b) => a + b.v, 0) / vals.length };
      } else {
        r = vals[0];
        for (const v of vals.slice(1)) r = addSub(r, v, 1);
        if (op === "Average") r = { ...r, v: r.unit && r.unit.to ? r.v : r.v / vals.length };
      }
    } else if (op === "Min" || op === "Max") {
      r = vals[0];
      for (const v of vals.slice(1)) {
        if (!(v.unit && v.unit.dim === "temp")) addSub(r, v, -1);
        if (op === "Min" ? v.v < r.v : v.v > r.v) r = v;
      }
    } else if (op === "Product") {
      r = vals[0];
      for (const v of vals.slice(1)) r = mulDiv(r, v, false);
    } else if (op === "Range") {
      // A range is a difference, not a temperature, so temperature columns are skipped like Sum.
      if (vals.some(isTemp)) return null;
      let min = vals[0], max = vals[0];
      for (const v of vals.slice(1)) {
        addSub(min, v, -1); // same kind?
        if (v.v < min.v) min = v;
        if (v.v > max.v) max = v;
      }
      r = addSub(max, min, -1);
    } else if (op === "Median") {
      // Values are in base units, so mixed ft/in columns sort correctly.
      const temp = vals.some(isTemp);
      if (temp && !vals.every(isTemp)) return null;
      if (!temp) for (const v of vals.slice(1)) addSub(vals[0], v, -1); // same kind?
      const s = [...vals].sort((a, b) => a.v - b.v);
      const mid = Math.floor(s.length / 2);
      if (s.length % 2) r = s[mid];
      else if (temp) r = { ...s[mid - 1], v: (s[mid - 1].v + s[mid].v) / 2 };
      else r = mulDiv(addSub(s[mid - 1], s[mid], 1), num(2), true);
    } else if (op === "Std dev") {
      // Sample standard deviation (n−1). One cell has no sample deviation.
      if (vals.length < 2 || vals.some(isTemp)) return null;
      for (const v of vals.slice(1)) addSub(vals[0], v, -1); // same kind?
      const mean = vals.reduce((a, b) => a + b.v, 0) / vals.length;
      const ss = vals.reduce((a, b) => a + (b.v - mean) ** 2, 0);
      r = { ...vals[0], v: Math.sqrt(ss / (vals.length - 1)) };
    } else return null;
    return formatValue({ ...r, pct: allPct && op !== "Product" }, { ...o, grouped, hadDecimals, keepPct: true });
  } catch (e) {
    return null;
  }
}

// =====================================================================
// Variables: "rent = 1200 + 300" names a value, "rent * 12=" uses it, in any note.
// Pure (no Obsidian imports) so it can be tested in Node.
//
// A definition is a line that starts with a name, then "=", then a value or expression.
// The name may follow a list bullet, checkbox or quote marker, and may start with "@" ("@rent = 1200"). Names are case-insensitive and
// may hold up to four words ("monthly rent"). Text after a second "=" or "equals" is the shown
// result and is ignored, so "rent = 1200 + 300 = 1500" still defines rent.
//
// Lookup order: a definition in the same note first (the nearest one above the line using it,
// else the first below), then other notes. If other notes disagree, the name is ambiguous and
// shows nothing (silence beats a wrong answer).
// =====================================================================
const NAME_SRC = "[\\p{L}_][\\p{L}\\p{N}_]*(?: [\\p{L}\\p{N}_]+){0,3}";
const LINE_PREFIX_SRC = "(?:>\\s*)*(?:(?:[-*+]|\\d+[.)])\\s+(?:\\[.\\]\\s+)?)?";
const DEF_RE = new RegExp(`^\\s*${LINE_PREFIX_SRC}@?(${NAME_SRC})\\s*=(?![=<>])\\s*(.+?)\\s*$`, "u");
const NAME_NO_IS_SRC = "[\\p{L}_][\\p{L}\\p{N}_]*(?: (?!is\\b)[\\p{L}\\p{N}_]+){0,3}";
const DEF_IS_RE = new RegExp(`^\\s*${LINE_PREFIX_SRC}@?(${NAME_NO_IS_SRC})\\s+is\\s+(.+?)\\s*$`, "iu");
const DEF_START_RE = new RegExp(`^\\s*${LINE_PREFIX_SRC}@?(${NAME_SRC})\\s*$`, "u");
const BLANK_START_RE = new RegExp(`^\\s*${LINE_PREFIX_SRC}$`, "u");
const NAME_CHAR_RE = /[\p{L}\p{N}_]/u;

// Words that already mean something to the parser. A variable may not use one of these as its whole name.
const RESERVED = new Set([
  ...Object.keys(U).map((k) => k.toLowerCase()), ...Object.keys(FUNCS1), ...Object.keys(FUNCSN),
  ...NUM_WORD.keys(), ...NUM_SCALE_W.keys(), ...Object.keys(SCALE).map((k) => k.toLowerCase()),
  ...MONTHS, ...MONTHS_FULL, "sept", ...ADD_WORDS, ...SUB_WORDS, ...MUL_WORDS.flat(), ...DIV_WORDS.flat(),
  "pi", "today", "tomorrow", "yesterday", "of", "off", "on", "in", "to", "as", "into", "percent", "squared",
  "cubed", "power", "the", "root", "cube", "square", "negative", "point", "and", "by", "x", "until", "since",
  "till", "is", "equal", "equals", "fl", "m",
]);

// Everyday words that may not be a whole name, so ordinary sentences never light up. "this month" is still fine.
const PROSE = new Set(["this", "that", "these", "those", "it", "he", "she", "they",
  "we", "you", "i", "there", "here", "what", "which", "who", "other"]);

// A name may not be, or start with, a word the parser reads. Starting with one would let the name
// swallow a phrase such as "cube root of 27" or "divide by".
const isReservedName = (key) => PROSE.has(key) || RESERVED.has(key) || RESERVED.has(key.split(" ")[0]);

function reservedMeaning(word) {
  if (PROSE.has(word)) return "an everyday word";
  if (MONTHS.includes(word) || MONTHS_FULL.includes(word) || word === "sept") return "a month";
  if (isNumberWord(word)) return "a number";
  if (Object.keys(U).some((u) => u.toLowerCase() === word)) return "a unit";
  if (FUNCS1[word] || FUNCSN[word]) return "a function";
  if (["today", "tomorrow", "yesterday"].includes(word)) return "a date";
  return "part of a calculation";
}

// {name, key, expr} for a line like "rent = 1200 + 300", else null. Does not check that expr is valid.
// With o.isDefs, "rent is 1200" defines too ("=" is tried first).
function parseDefinition(line, o = {}, lineNumber = 0) {
  let m = line.includes("=") ? line.match(DEF_RE) : null;
  const viaEquals = !!m;
  if (!m && o.isDefs && /\bis\b/i.test(line)) m = line.match(DEF_IS_RE);
  if (!m) return null;
  const name = m[1], key = name.toLowerCase();
  const expr = m[2].split(/=|\bequals?\b|\bis\b/i)[0].trim();
  if (!expr) return null;
  if (name.length > 40 || isReservedName(key)) {
    // Don't flag ordinary sentences ("This is 5") or worked sums like "one plus two = three".
    if (o.warnings && (viaEquals || (!PROSE.has(key) && evaluateExpression(expr))) && evaluateBefore(name) == null) {
      const first = name.split(" ")[0];
      const warning = isReservedName(key)
        ? `“${first}” is ${reservedMeaning(first.toLowerCase())}. Start the name with another word.`
        : "Use 40 characters or fewer for a variable name.";
      o.warnings.set(lineNumber, { name, warning });
    }
    return null;
  }
  return { name, key, expr };
}

// True when the text before a trailing "=" is just a name at the start of a line ("rent ="),
// which means the user is writing a definition, so no answer should show.
function isDefinitionStart(text) {
  const m = text.match(DEF_START_RE);
  return !!m && !isReservedName(m[1].toLowerCase()) && m[1].length <= 40;
}

// True when only a list marker, quote marker or spaces come before this point in the line.
const isLineStart = (before) => BLANK_START_RE.test(before);

// Definitions from a table. The first column holds names. The value is in the first column to its right
// where most filled cells are single values (so a text "Note" column is passed over). Rows with a name that
// is not a valid name, or a value that is not a value, are skipped, as are summary rows.
// block is [{text, line}] for consecutive table lines.
function tableDefinitions(block) {
  const rows = block.map((b) => b.text);
  let h = -1;
  for (let i = 0; i < rows.length - 1; i++) if (DELIM_RE.test(rows[i + 1]) && !DELIM_RE.test(rows[i])) { h = i; break; }
  if (h < 0) return [];
  const clean = (t) => (t || "").replace(/\*\*|__|~~|`/g, "").trim();
  const body = [];
  for (let i = h + 2; i < rows.length; i++) {
    if (DELIM_RE.test(rows[i])) continue;
    const cells = splitRow(rows[i]);
    if (LABEL_RE.test(cells[0] || "")) continue;
    body.push({ cells, line: block[i].line });
  }
  const width = splitRow(rows[h]).length;
  for (let c = 1; c < width; c++) {
    const filled = body.map((r) => clean(r.cells[c])).filter((t) => t && t !== "—");
    const ok = filled.filter((t) => parseCell(t)).length;
    if (!ok || ok * 2 <= filled.length) continue;
    const defs = [];
    for (const r of body) {
      const name = clean(r.cells[0]), expr = clean(r.cells[c]);
      const d = name && expr ? parseDefinition(name + " = 1") : null;
      if (d && d.name === name && parseCell(expr)) defs.push({ name: d.name, key: d.key, expr, line: r.line });
    }
    return defs;
  }
  return [];
}

// Every definition in a note's text: [{name, key, expr, line}] with a 0-based line.
// Covers "name = value" lines (and "name is value" with o.isDefs) and tables with names in the first column.
// Frontmatter, fenced code and $$ math blocks are skipped.
function scanDefinitions(text, o = {}) {
  const defs = [];
  const lines = text.split(/\r?\n/);
  let fence = null, front = false, math = false, block = [];
  const flush = () => { if (block.length) defs.push(...tableDefinitions(block)); block = []; };
  for (let n = 0; n < lines.length; n++) {
    const line = lines[n];
    if (n === 0 && line.trim() === "---") { front = true; continue; }
    if (front) { if (/^(---|\.\.\.)\s*$/.test(line)) front = false; continue; }
    const f = line.match(/^\s*(`{3,}|~{3,})/);
    if (f) { flush(); if (!fence) fence = f[1][0]; else if (f[1][0] === fence) fence = null; continue; }
    if (fence) continue;
    const dollars = (line.match(/\$\$/g) || []).length;
    if (dollars) { flush(); if (dollars % 2) math = !math; continue; }
    if (math) continue;
    if (o.visibleLines) o.visibleLines.add(n);
    if (line.includes("|") && line.trim()) { block.push({ text: line, line: n }); continue; }
    flush();
    const d = parseDefinition(line, o, n);
    if (d) defs.push({ ...d, line: n });
  }
  flush();
  return defs;
}

// Whole-text evaluation: the text must be one complete expression. Returns {val, grouped, decimals} or null.
function evaluateExpression(text, o = {}) {
  const toks = tokenize(text, o.vars);
  if (!toks.length) return null;
  let res;
  try { res = parse(toks, o); } catch (e) { return null; }
  const v = res.v;
  if (!v.date && !isFinite(v.v)) return null;
  return { val: v, grouped: toks.some((t) => t.grouped), decimals: toks.some((t) => t.decimals) };
}

// A variable's value as text, e.g. "1,500", "$1,200", "8%", "5 km".
function formatVariable(res, o = {}) {
  return formatValue(res.val, {
    maxDecimals: o.maxDecimals, formatDate: o.formatDate, grouped: res.grouped, hadDecimals: res.decimals, keepPct: true,
  });
}

// How many leading folders two note paths share ("A/B/x.md" and "A/C/y.md" share 1).
function sharedFolders(a, b) {
  const fa = a.split("/").slice(0, -1), fb = b.split("/").slice(0, -1);
  let n = 0;
  while (n < fa.length && n < fb.length && fa[n] === fb[n]) n++;
  return n;
}

function sameValue(a, b) {
  if (!!a.date !== !!b.date) return false;
  if (a.date) return +a.date === +b.date;
  const kind = (x) => `${x.unit ? x.unit.sym : ""}|${x.cur || ""}|${!!x.pct}|${!!x.asPct}`;
  if (kind(a) !== kind(b)) return false;
  return Math.abs(a.v - b.v) <= 1e-9 * Math.max(1, Math.abs(a.v), Math.abs(b.v));
}

// Definitions found in every note, by note path. Plain data, so the plugin can update one note at a time.
class VariableIndex {
  constructor() { this.files = new Map(); this.keys = new Map(); this.version = 0; this._first = null; }
  set(path, defs) {
    this.delete(path);
    if (!defs.length) return;
    this.files.set(path, defs);
    for (const d of defs) {
      let s = this.keys.get(d.key);
      if (!s) this.keys.set(d.key, (s = new Set()));
      s.add(path);
    }
    this.version++; this._first = null;
  }
  delete(path) {
    const old = this.files.get(path);
    if (!old) return;
    this.files.delete(path);
    for (const d of old) {
      const s = this.keys.get(d.key);
      if (s) { s.delete(path); if (!s.size) this.keys.delete(d.key); }
    }
    this.version++; this._first = null;
  }
  clear() { this.files.clear(); this.keys.clear(); this.version++; this._first = null; }
  // first word -> names starting with it, longest first, so "monthly rent" is tried before "monthly".
  byFirst() {
    if (!this._first) {
      const m = new Map();
      for (const key of this.keys.keys()) {
        const w = key.split(" ")[0];
        if (!m.has(w)) m.set(w, []);
        m.get(w).push(key);
      }
      for (const list of m.values()) list.sort((a, b) => b.length - a.length);
      this._first = m;
    }
    return this._first;
  }
}

// Builds the lookup for one place in one note.
//   index       VariableIndex of all notes (may be null)
//   localPath   path of the note being edited; its stored copy is ignored in favor of localDefs
//   localDefs   fresh definitions from the editor text of that note
//   useOthers   false limits lookup to the note itself
//   fromLine    0-based line of the expression, so definitions above it win
//   assumeConflicts  settle every conflict with its first value (used to ask whether a result would exist)
// Returns { empty, vars, resolve, list, entries }. `vars` goes to tokenize()/evaluateBefore().
function createVars({ index = null, localPath = null, localDefs = [], useOthers = true, fromLine = Infinity, assumeConflicts = false } = {}) {
  const other = useOthers ? index : null;
  const cache = new Map(), busy = new Set(), merged = new Map(), conflicts = new Map();
  const groupedDefs = new WeakMap();
  let localFirst = null;

  const firstOf = () => {
    if (!localFirst) {
      localFirst = new Map();
      for (const d of localDefs) {
        const w = d.key.split(" ")[0];
        if (!localFirst.has(w)) localFirst.set(w, new Set());
        localFirst.get(w).add(d.key);
      }
    }
    return localFirst;
  };
  const candidates = (first) => {
    let list = merged.get(first);
    if (!list) {
      list = [...new Set([...(other ? other.byFirst().get(first) || [] : []), ...(firstOf().get(first) || [])])];
      list.sort((a, b) => b.length - a.length);
      merged.set(first, list);
    }
    return list;
  };

  // Value of one definition, worked out in the scope of the note that holds it. Cycles give null.
  function evalDef(d, homeDefs, homePath) {
    if (cache.has(d)) return cache.get(d);
    if (busy.has(d) || busy.size >= 100) return null;
    busy.add(d);
    const scope = { defs: homeDefs, path: homePath, fromLine: d.line };
    const res = evaluateExpression(d.expr, { vars: scopeVars(scope) });
    busy.delete(d);
    cache.set(d, res);
    return res;
  }

  // The definition of `key` that applies at scope.fromLine: nearest above, else first below. Skips ones that fail.
  function pick(defs, key, fromLine, homePath) {
    // Many visible names may refer to one long note. Group its definitions only once per lookup.
    let groups = groupedDefs.get(defs);
    if (!groups) {
      groups = new Map();
      for (const d of defs) {
        if (!groups.has(d.key)) groups.set(d.key, []);
        groups.get(d.key).push(d);
      }
      groupedDefs.set(defs, groups);
    }
    const same = groups.get(key);
    if (!same) return null;
    const order = [
      ...same.filter((d) => d.line < fromLine).sort((a, b) => b.line - a.line),
      ...same.filter((d) => d.line > fromLine).sort((a, b) => a.line - b.line),
    ];
    for (const d of order) {
      const res = evalDef(d, defs, homePath);
      if (res) return { def: d, res };
    }
    return null;
  }

  // {status:"ok", ...} | {status:"conflict", paths} | null
  function resolve(key, scope) {
    if (scope.defs) {
      const hit = pick(scope.defs, key, scope.fromLine, scope.path);
      if (hit) return { status: "ok", ...hit.res, def: hit.def, path: scope.path, local: true };
    }
    if (!other) return null;
    const hits = [];
    const paths = new Set(other.keys.get(key));
    if (localPath && firstOf().get(key.split(" ")[0])?.has(key)) paths.add(localPath);
    for (const p of paths) {
      if (p === scope.path) continue;
      const hit = pick(p === localPath ? localDefs : other.files.get(p), key, Infinity, p);
      if (hit) hits.push({ p, ...hit });
    }
    if (!hits.length) return null;
    // Closeness breaks ties: notes sharing more of the folder path with this note win over farther ones.
    let pool = hits;
    if (scope.path) {
      const best = Math.max(...hits.map((h) => sharedFolders(scope.path, h.p)));
      pool = hits.filter((h) => sharedFolders(scope.path, h.p) === best);
    }
    if (pool.some((h) => !sameValue(h.res.val, pool[0].res.val))) {
      const options = pool.map((h) => ({ path: h.p, def: h.def, val: h.res.val, grouped: h.res.grouped, decimals: h.res.decimals }));
      if (assumeConflicts) return { status: "ok", ...pool[0].res, def: pool[0].def, path: pool[0].p, local: false, count: pool.length };
      return { status: "conflict", name: pool[0].def.name, paths: pool.map((h) => h.p), options };
    }
    return { status: "ok", ...pool[0].res, def: pool[0].def, path: pool[0].p, local: false, count: pool.length };
  }

  // Share longest-name matching between calculation and editor decorations.
  function lookup(src, i, scope) {
    const w = src.slice(i).match(/^[\p{L}_][\p{L}\p{N}_]*/u);
    if (!w) return null;
    for (const key of candidates(w[0].toLowerCase())) {
      const name = src.slice(i, i + key.length);
      if (name.toLowerCase() !== key || NAME_CHAR_RE.test(src.charAt(i + key.length))) continue;
      const result = resolve(key, scope);
      if (result) return { name, result };
    }
    return null;
  }

  function scopeVars(scope) {
    return {
      match(src, i) {
        const hit = lookup(src, i, scope);
        if (!hit) return null;
        const { name, result: r } = hit;
        if (r.status === "conflict") {
          conflicts.set(name.toLowerCase(), r);
          return { name, len: name.length, conflict: true };
        }
        return { name, len: name.length, val: r.val, grouped: r.grouped, decimals: r.decimals };
      },
    };
  }

  const cursor = { defs: localDefs, path: localPath, fromLine };
  const allKeys = () => {
    const keys = new Set(localDefs.map((d) => d.key));
    if (other) for (const k of other.keys.keys()) keys.add(k);
    return keys;
  };

  return {
    empty: !localDefs.length && !(other && other.keys.size),
    vars: scopeVars(cursor),
    // Names met while reading an expression that notes disagree on: [{name, paths, options}].
    conflicts: () => [...conflicts.values()],
    resolve: (key) => resolve(key, cursor),
    lookup: (text, at, line) => lookup(text, at, { ...cursor, fromLine: line }),
    valueOfDefinition: (d) => evalDef(d, localDefs, localPath),
    // One row per name as seen from the cursor: the list shown when picking a variable.
    list() {
      const rows = [];
      for (const key of allKeys()) {
        const r = resolve(key, cursor);
        if (r) rows.push({ key, name: r.status === "ok" ? r.def.name : r.name, ...r });
      }
      return rows;
    },
    // One row per (name, note), for browsing the whole vault. `conflict` marks names whose notes disagree.
    entries() {
      const rows = [];
      const add = (key, defs, path) => {
        const hit = pick(defs, key, Infinity, path);
        if (hit) rows.push({ key, name: hit.def.name, path, line: hit.def.line, expr: hit.def.expr, ...hit.res, conflict: false });
      };
      for (const key of new Set(localDefs.map((d) => d.key))) add(key, localDefs, localPath);
      if (other) {
        for (const [key, paths] of other.keys) for (const p of paths) if (p !== localPath) add(key, other.files.get(p), p);
      }
      const byKey = new Map();
      for (const r of rows) { if (!byKey.has(r.key)) byKey.set(r.key, []); byKey.get(r.key).push(r); }
      for (const group of byKey.values()) {
        if (group.some((r) => !sameValue(r.val, group[0].val))) for (const r of group) r.conflict = true;
      }
      return rows;
    },
  };
}
// A name in a sentence is just a word. It is a variable when the line does math with it.
function usedAsMath(text, from, to) {
  const before = text.slice(0, from), after = text.slice(to);
  if (text.includes("=") || !(before + after).trim()) return true;
  // "**rent**" is emphasis, not multiplication.
  if (/(?:^|\s)\*{1,3}$/.test(before) && /^\*{1,3}(?:[\s.,;:!?)]|$)/.test(after)) return false;
  return /\S\s*[+*×÷^(]\s*$|\S\s+[-−/]\s+$/.test(before) ||
    /^\s*[+*×÷^]|^\s+[-−/]\s|^\s+(?:equals?|is)\s*$/i.test(after);
}

// True when `value` is already written out in `text`, so a bubble would only repeat it.
function valueShown(text, value) {
  const plain = (s) => s.replace(/,/g, "").toLowerCase();
  const literal = plain(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}.$€£¥₹₩])${literal}(?![\\p{L}\\p{N}%]|\\.\\d)`, "u").test(plain(text));
}

// A definition displays its own result. References on the same line see the previous value.
// Positions are UTF-16 offsets, like CodeMirror's. Decorations never change the note.
function variableTokens(text, line, scope, definition, warning, opts = {}) {
  if (!text || /^\s*#{1,6}\s/.test(text)) return [];
  const tokens = [];
  const label = warning || definition;
  let start = 0;
  if (label) {
    const from = text.indexOf(label.name);
    if (from >= 0) {
      const to = from + label.name.length;
      const value = definition && scope.valueOfDefinition(definition);
      const sign = text.slice(to).match(/^\s*(=|is\b)/i);
      // An unresolved "name is prose" isn't a mathematical definition.
      if (warning || value || sign?.[1] === "=") {
        const message = warning ? warning.warning : value ? formatVariable(value, opts) : "No value yet";
        const quiet = !!value && !warning && valueShown(text.slice(to), message);
        tokens.push({ from, to, kind: warning ? "warning" : "definition", message, ...(quiet && { quiet }) });
        start = to;
        if (sign) {
          start += sign[0].length;
          tokens.push({ from: to, to: start, kind: "sign" });
        }
      }
    }
  }
  if (scope.empty) return tokens;
  const words = /`[^`]*`|\[\[[^\]]*\]\]|[\p{L}_][\p{L}\p{N}_]*/gu; // code and [[links]] are left alone
  words.lastIndex = start;
  let word;
  while ((word = words.exec(text))) {
    if (word[0].startsWith("`") || word[0].startsWith("[[")) continue;
    const from = word.index;
    const hit = scope.lookup(text, from, line);
    if (!hit) continue;
    const to = from + hit.name.length;
    const r = hit.result, conflict = r.status === "conflict";
    const inDefinition = definition && scope.valueOfDefinition(definition);
    if (!r.local && !inDefinition && !usedAsMath(text, from, to)) { words.lastIndex = to; continue; }
    const message = conflict
      ? r.options.map((v) => formatVariable(v, opts) + " (" + v.path.replace(/\.md$/i, "") + ")").join(" or ")
      : formatVariable(r, opts);
    const target = conflict ? null : { path: r.path, line: r.def.line }; // where Cmd/Ctrl+click goes
    tokens.push({ from, to, kind: conflict ? "conflict" : "reference", message, ...(target && { target }) });
    words.lastIndex = to;
  }
  return tokens;
}

function spacedName(name, left, right) {
  return (NAME_CHAR_RE.test(left) ? " " : "") + name + (NAME_CHAR_RE.test(right) ? " " : "");
}

// The code only picks a hue. The stylesheet picks a lightness that reads well on each theme.
const DEFAULT_HUE = 257; // blue

// OKLCH hue of a #rrggbb color, or null for grays and anything else.
function hueOf(hex) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return null;
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const u = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const x = 1.9779984951 * l - 2.428592205 * u + 0.4505937099 * s;
  const y = 0.0259040371 * l + 0.7827717662 * u - 0.808675766 * s;
  if (Math.hypot(x, y) < 0.02) return null;
  return (Math.round(Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
}

// Ten hues, 26 degrees apart, starting at the chosen one. Hues 0 to 100 are left out: red, orange and amber
// mean errors and warnings.
function variableHues(base = DEFAULT_HUE) {
  const offset = base >= 100 ? base - 100 : 0;
  return Array.from({ length: 10 }, (_, n) => 100 + (offset + n * 26) % 260);
}

const engine = {
  hueOf, variableHues, tokenize, matchTrigger, evaluateBefore, parseCell, summarize, formatValue, SUMMARY_OPS,
  variableTokens, spacedName, usedAsMath, valueShown,
  parseDefinition, isDefinitionStart, isLineStart, scanDefinitions, evaluateExpression, formatVariable, VariableIndex, createVars,
};

// =====================================================================
// Markdown table helpers (pure; work on a getLine(n) function)
// =====================================================================
const DELIM_RE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const LABEL_RE = new RegExp(`^\\*\\*(${SUMMARY_OPS.join("|")})(?::\\*\\*\\s*(.*)|\\*\\*)$`);

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells = [];
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|") { cur += "\\|"; i++; continue; }
    if (s[i] === "|") { cells.push(cur); cur = ""; continue; }
    cur += s[i];
  }
  cells.push(cur);
  return cells.map((c) => c.trim());
}

function findTable(getLine, lineCount, line) {
  const isT = (l) => { const s = getLine(l); return s.includes("|") && s.trim() !== ""; };
  if (line < 0 || line >= lineCount || !isT(line)) return null;
  let top = line, bot = line;
  while (top > 0 && isT(top - 1)) top--;
  while (bot < lineCount - 1 && isT(bot + 1)) bot++;
  let h = -1;
  for (let l = top; l < bot; l++) if (DELIM_RE.test(getLine(l + 1)) && !DELIM_RE.test(getLine(l))) { h = l; break; }
  if (h < 0 || line < h) return null;
  const header = splitRow(getLine(h));
  const body = [];
  for (let l = h + 2; l <= bot; l++) body.push(l);
  // Summary rows are the contiguous labeled rows at the bottom of the table. Several may exist, one per operation.
  const summaries = [];
  while (body.length) {
    const last = body[body.length - 1];
    const m = splitRow(getLine(last))[0].match(LABEL_RE);
    if (!m) break;
    summaries.unshift({ line: last, op: m[1] });
    body.pop();
  }
  const first = summaries[0] || null;
  // summaryLine/summaryOp describe the first summary row; `summaries` lists all of them.
  return {
    headerLine: h, header, width: header.length, body, bottom: bot, summaries,
    summaryLine: first ? first.line : -1, summaryOp: first ? first.op : null,
  };
}

// True when the line sits in a table that has at least one summary row.
function tableHasSummary(getLine, lineCount, line) {
  const t = findTable(getLine, lineCount, line);
  return !!(t && t.summaries.length);
}

function columnCells(getLine, table, c) {
  const cells = [];
  for (const l of table.body) {
    const raw = splitRow(getLine(l))[c];
    if (raw == null || !raw.replace(/\*\*/g, "").trim()) continue;
    const p = parseCell(raw);
    if (!p) return null; // any text cell → not a numeric column
    cells.push(p);
  }
  return cells;
}

function columnResult(getLine, table, c, op, o) {
  const cells = columnCells(getLine, table, c);
  return cells && cells.length ? summarize(op, cells, o) : null;
}

function buildSummaryRow(getLine, table, op, o) {
  const own = table.summaries.find((s) => s.op === op);
  const existing = own ? splitRow(getLine(own.line)) : null;
  const out = [];
  for (let c = 0; c < table.width; c++) {
    const result = columnResult(getLine, table, c, op, o);
    if (c === 0) {
      const lm = existing ? existing[0].match(LABEL_RE) : null;
      const showValue = lm ? lm[2] !== undefined : true;
      out.push(result && showValue ? `**${op}:** ${result}` : `**${op}**`);
      continue;
    }
    if (!existing) { out.push(result || ""); continue; }
    const cur = (existing[c] || "").trim();
    if (!cur) out.push(existing.length > c ? "" : (result || ""));  // you cleared it → stays cleared
    else if (cur === "—" || parseCell(cur)) out.push(result || "—"); // ours → update
    else out.push(cur);                                              // your text → untouched
  }
  return "| " + out.join(" | ") + " |";
}

function previewSummary(getLine, table, op, o) {
  const parts = [];
  for (let c = 0; c < table.width; c++) {
    const r = columnResult(getLine, table, c, op, o);
    if (r) parts.push(`${table.header[c] || "Column " + (c + 1)}: ${r}`);
  }
  return parts.join(" · ") || "No numeric columns";
}

// The menu title for one operation, with its result, e.g. "Sum · $54.70".
function summaryTitle(getLine, table, op, o) {
  const label = op === "Std dev" ? "Std dev (sample)" : op;
  const values = [];
  for (let c = 0; c < table.width; c++) {
    const r = columnResult(getLine, table, c, op, o);
    if (r) values.push(r);
  }
  return `${label} · ${values.length === 1 ? values[0] : previewSummary(getLine, table, op, o)}`;
}

const tables = { findTable, tableHasSummary, buildSummaryRow, previewSummary, summaryTitle, splitRow };

// Generated from CHANGELOG.md by npm run sync-release-notes.
const RELEASE_NOTES = [
  ["0.2.6","Fixes\n\n* Warnings and conflicts keep their dotted underline, now drawn in a way every supported Obsidian version handles.\n* The hover bubble is styled without a slow CSS selector."],
  ["0.2.5","Variables stay out of your prose\n\n* A name from another note is colored only when the line does math with it. Your own note’s names are always colored.\n* Everyday words such as `this`, `that` and `it` can no longer be names on their own. Names such as `this month` still work.\n* Obsidian’s excluded files are left out of the variable list.\n* Definitions have a light tint instead of bold, glow and underline, so text no longer shifts as you type.\n* Colors follow your theme and skip red and orange. The color picker now sets the hue. Each name’s color is assigned afresh once.\n* Cmd/Ctrl+click a name to go to its definition (add Alt to open it beside the note).\n* Alt+click and other modified clicks work on names again.\n* `Insert variable…` opens again on current Obsidian versions.\n* A faded result is inserted when you release, so you can slide off to cancel.\n\nAt home in Obsidian\n\n* The Variables pane groups names by note, one line each, with a clear button, a conflicts filter, a right-click menu, and dragging into notes.\n* The value bubble waits a moment, stays quiet when it would only repeat the line, and matches on hover.\n* When notes disagree, a short message appears where the result would be. Click it to pick a value.\n* `Summarize table…` is now a menu with checkmarks.\n\nTidier\n\n* Settings are reordered, say “result” throughout, and hide options that are switched off.\n* Commands renamed: `Show variables`, `Go to variable definition…`, `Show release notes`. Hotkeys are kept.\n* After an update, a small notice replaces the popup."],
  ["0.2.4","New features\n\n* **What’s New** opens once after an update, shows changes from skipped versions, and can be opened again from the command palette. Automatic popups can be turned off in Behavior settings.\n* Variables. Name a value at the start of a line, like `rent = 1200 + 300`, then use it in any note: `rent * 12=` shows `18000`. Names can have spaces (`monthly rent`), are not case sensitive, and work with currency, units, percentages, and dates.\n* Variables can use other variables (`yearly = rent * 12`). A name defined in the note you are editing wins over the same name in other notes.\n* Type `@` to open a list of variables next to the cursor and pick one. Typing a new name at the start of a line offers to start a definition. The key can be changed to `;`.\n* Commands: `Insert variable…` opens a searchable picker without changing the note until you choose. `Browse variables…` lists the current note first, shows formulas and conflicting sources, and jumps to a definition.\n* `Open Variables pane` docks the same searchable list in the right sidebar and updates it as you type or switch notes.\n* `rent is 1200` defines a variable too, following the \"Treat `is` as equals\" setting.\n* Tables declare variables: the first column holds names and the next value column holds values, so a row `| rent | 900 |` is the same as `rent = 900`.\n* Conflicts. When notes disagree on a name, the notes closest in the folder tree win. If the closest still disagree, the status bar says which notes differ, and the `@` list shows one row per note. Picking a row writes `name = value` above the current line, so the note has its own answer. In a table cell, picking a conflicting value inserts just the value so the table stays intact.\n* `rent =` after other text, or `rent equals`, shows the value of a lone variable.\n* Variables are highlighted in the editor. Place the cursor on a name to see its value, conflicting sources or a naming warning. Drag a name on desktop to copy it.\n* Settings: choose a variable color, hide highlights, change the variable key, limit lookup to this note, or disable variables. Disabling sharing stops vault-wide indexing.\n* Inline results can be hidden independently. Click or tap a faded answer to insert it, or use your configured key.\n\nFixes\n\n* Calculations with a conflicting name no longer return an answer for just the tail of the expression.\n* Changes in other notes refresh open previews. A formula referring back to the open note uses live values instead of an older saved copy."],
  ["0.2.3","Fixes\n\n* The status bar no longer flickers while typing. Only edits inside a table with a summary row are tracked, and \"Summary pending…\" shows only while the cursor is still in that table.\n* Words the parser does not know no longer shorten the expression. `two hundred and five plus one=` used to show `six`. An expression cut in the middle now shows nothing.\n* The old name \"Inline Math\" is gone from the README, the Hotkeys hint, and the code.\n\nImprovements\n\n* Triggers: `equal` and `is` work like `equals` and `=`. `is` can be turned off with \"Treat `is` as equals\" under Behavior.\n* Operator synonyms: `add`, `subtract`, `multiply`, `multiply by`, `divide`, `divide by`. These are infix only (`ten subtract three=`). Prefix forms such as `add 2 and 3` are not supported.\n* Negative number words: `negative five plus ten=` and `minus five plus ten=` show `five`.\n* Decimals in words: `three point five times two=` shows `seven`.\n* British `and` in numbers: `two hundred and five` is 205, `one thousand and five` is 1005.\n* Non-whole results of word input are spelled out when they have up to 3 decimals: `five divided by two=` shows `two point five`. Longer decimals stay in digits.\n\nNew features\n\n* Table summaries Median, Range, and Std dev (sample, n−1). Range and Std dev skip temperature columns.\n* `cube root of 27=` shows `3`, and `cbrt(27)` works like `sqrt`."],
  ["0.2.2","- Plugin name in README changed to Math Inline"],
  ["0.2.1","* Plugin ID and name changed to `math-inline` / Math Inline to avoid a clash with an existing community plugin. No behavior changes."],
  ["0.2.0","* Number words in expressions: `five plus five=` shows `ten`. Mixed input (`5 plus 5=`) shows digits.\n* Spelled-out results only when every number is typed as a word and the result is a whole number.\n* `equals` works as a trigger, in addition to `=`.\n* Natural language operators and words: `plus`, `minus`, `times`, `divided by`, `squared`, `cubed`, `sqrt`, scale words (`hundred`, `thousand`, `million`, `billion`).\n* Table summaries: several summary rows (Sum, Average, Min, Max, Count, Product) can sit under one table. Choosing an active summary removes its row. \"Remove all summaries\" replaces \"Remove summary\".\n* Summary rows recalculate when the cursor leaves the table or the editor loses focus. They are not added to undo history.\n* Expressions that mix two currencies (for example `$5 + €2=`) show nothing."],
  ["0.1.0","* First release.\n* Ghost-text answers after `=` for `+ - * / ^ ( )`, decimals, unary minus and postfix `%`.\n* Tab accepts the ghost answer.\n* Safe hand-written parser (no `eval`)."],
];

// Math Inline ships stable x.y.z versions. Compare numerically, not alphabetically.
function compareVersions(a, b) {
  const lhs = a.split(".").map(Number), rhs = b.split(".").map(Number);
  return lhs[0] - rhs[0] || lhs[1] - rhs[1] || lhs[2] - rhs[2];
}

function releaseNotes(current, after = null) {
  return RELEASE_NOTES.filter(([version]) =>
    compareVersions(version, current) <= 0 && (!after || compareVersions(version, after) > 0));
}

function releaseUpdate(current, savedData) {
  const previous = savedData?.lastReleaseVersion;
  const known = typeof previous === "string" && /^\d+\.\d+\.\d+$/.test(previous);
  if (known && compareVersions(current, previous) <= 0) return null;
  // A fresh install establishes a baseline. Older installs with settings but no baseline see just this release.
  const notes = !savedData || savedData.showReleaseNotes === false ? []
    : known ? releaseNotes(current, previous) : releaseNotes(current).filter(([version]) => version === current);
  return { version: current, notes };
}

// =====================================================================
// Obsidian plugin
// =====================================================================
let obs = null;
try { obs = require("obsidian"); } catch (e) { obs = null; }

if (!obs) {
  module.exports = { engine, tables, releaseNotes, releaseUpdate }; // Node tests
} else {
  const {
    Plugin, ItemView, Modal, Component, MarkdownRenderer, PluginSettingTab, Setting, SuggestModal, EditorSuggest, TFile, Platform,
    Keymap, Menu, Notice, SearchComponent, setIcon, setTooltip, moment, editorInfoField,
  } = obs;
  const { ViewPlugin, Decoration, WidgetType, keymap, showTooltip, hoverTooltip } = require("@codemirror/view");
  const { Prec, Annotation, Transaction, StateField, StateEffect } = require("@codemirror/state");
  const { syntaxTree } = require("@codemirror/language");

  const DEFAULTS = {
    showReleaseNotes: true,
    showResultsInline: true,
    highlightVariables: true,
    variableColor: "#3984e6",
    distinctVariableColors: true,
    ghostColor: "faint",
    ghostCustomColor: "#888888",
    ghostItalic: true,
    acceptKey: "Tab",
    maxDecimals: 6,
    dateFormat: "YYYY-MM-DD",
    autoUpdateSummaries: true,
    isTrigger: true,
    variables: true,
    sharedVariables: true,
    variableTrigger: "@",
  };

  const NAME_MIME = "application/x-math-inline"; // marks a drag that carries a variable name
  const selfEdit = Annotation.define();
  const refreshMath = StateEffect.define();
  const setInspection = StateEffect.define();
  const inspection = StateField.define({
    create: () => null,
    update(value, tr) {
      for (const e of tr.effects) if (e.is(setInspection)) return e.value;
      return tr.docChanged || tr.selection ? null : value;
    },
    provide: (field) => showTooltip.from(field),
  });

  function inCode(state, pos) {
    for (let node = syntaxTree(state).resolveInner(pos, -1); node; node = node.parent) {
      if (/codeblock|inline-code|frontmatter|math/i.test(node.name)) return true;
    }
    return false;
  }

  function solve(state, plugin) {
    if (!plugin.settings.showResultsInline || state.readOnly || state.selection.ranges.length !== 1) return null;
    const sel = state.selection.main;
    if (!sel.empty) return null;
    const line = state.doc.lineAt(sel.head);
    const before = line.text.slice(Math.max(0, sel.head - line.from - 400), sel.head - line.from);
    const after = line.text.slice(sel.head - line.from);
    if (!/^\s*(\|.*)?$/.test(after)) return null;
    // Trigger: a trailing "=", the word "equals"/"equal", or "is" (when enabled).
    const m = matchTrigger(before, plugin.settings.isTrigger);
    if (!m) return null;
    if (inCode(state, sel.head)) return null;
    const s = plugin.settings;
    // "rent =" at the start of a line begins a definition, so no answer shows while it is being written.
    // Plain math such as "five plus five =" still answers, so this only stops a lone variable from showing.
    const viaEquals = /=\s*$/.test(m[0]);
    const defStart = s.variables && viaEquals && isDefinitionStart(m[1]);
    const cv = s.variables ? plugin.varsAt(state, line.number - 1) : null;
    const expr = m[1].split("|").pop();
    const options = {
      ...plugin.fmtOpts(),
      vars: cv ? cv.vars : null,
      allowBare: !defStart && (viaEquals || /\bequals?\s*$/i.test(m[0])), // "Cost: rent =" shows the value; "the rent is" stays quiet
    };
    const res = evaluateBefore(expr, options);
    const space = m[2].length ? "" : " ";
    if (res != null) return { text: space + res, pos: sel.head };
    // Say why nothing showed when notes disagree on a name, but only if settling it would give a result.
    const clashes = cv ? cv.conflicts() : [];
    if (!clashes.length) return null;
    const settled = plugin.varsAt(state, line.number - 1, true);
    if (evaluateBefore(expr, { ...options, vars: settled.vars, assumeConflicts: true }) == null) return null;
    const clash = clashes.find((c) => expr.toLowerCase().includes(c.name.toLowerCase())) || clashes[0];
    return { text: `${space}${clash.name} differs in ${new Set(clash.paths).size} notes`, pos: sel.head, conflict: clash };
  }

  // The text a picked conflict value is written as.
  const choiceValue = (option) => option.val.date ? isoDate(option.val.date) : formatVariable(option, { maxDecimals: 6 });

  // Summary rows for tables touched by the given positions. Pure: returns changes, never dispatches.
  // A table the cursor is still inside is not touched; its positions are returned in `keep`.
  // With force, tables are updated even if the cursor is still inside them (used when focus leaves).
  function summaryChanges(doc, positions, cursorPos, o, force = false) {
    const getLine = (n) => doc.line(n + 1).text;
    const cursorTable = findTable(getLine, doc.lines, doc.lineAt(cursorPos).number - 1);
    const seen = new Set(), changes = [], keep = [], ops = [];
    for (const p of positions) {
      if (p > doc.length) continue;
      const t = findTable(getLine, doc.lines, doc.lineAt(p).number - 1);
      if (!t || !t.summaries.length) continue;
      if (!force && cursorTable && cursorTable.headerLine === t.headerLine) { keep.push(p); continue; }
      if (seen.has(t.headerLine)) continue;
      seen.add(t.headerLine);
      for (const s of t.summaries) {
        const row = buildSummaryRow(getLine, t, s.op, o);
        const ln = doc.line(s.line + 1);
        if (row !== ln.text) { changes.push({ from: ln.from, to: ln.to, insert: row }); ops.push(s.op); }
      }
    }
    return { changes, keep, ops };
  }

  function accept(view, hit) {
    view.dispatch({
      changes: { from: hit.pos, insert: hit.text },
      selection: { anchor: hit.pos + hit.text.length },
      userEvent: "input.complete",
    });
    return true;
  }

  class GhostWidget extends WidgetType {
    constructor(plugin, hit) { super(); this.plugin = plugin; this.hit = hit; }
    eq(o) {
      const choices = (hit) => hit.conflict ? hit.conflict.options.map((v) => v.path + choiceValue(v)).join() : "";
      return o.hit.text === this.hit.text && o.hit.pos === this.hit.pos && choices(o.hit) === choices(this.hit);
    }
    toDOM(view) {
      const el = view.dom.ownerDocument.createElement("span");
      el.className = "math-inline-ghost" + (this.hit.conflict ? " math-inline-ghost-conflict" : "");
      el.textContent = this.hit.text;
      el.setAttribute("aria-hidden", "true");
      el.addEventListener("mousedown", (e) => e.preventDefault()); // keep the caret in place
      el.addEventListener("click", () => { // on release, so sliding off cancels
        if (view.state.readOnly) return;
        if (this.hit.conflict) { new ConflictModal(this.plugin, view, this.hit).open(); return; }
        accept(view, this.hit);
        view.focus();
      });
      return el;
    }
    ignoreEvent() { return true; }
  }

  // One row per note that disagrees. Picking one gives this note its own answer.
  class ConflictModal extends SuggestModal {
    constructor(plugin, view, hit) {
      super(plugin.app);
      this.picker = plugin.picker;
      this.view = view;
      this.hit = hit;
      this.source = view.state.doc; // not "doc": Obsidian's modals own that name
      const { state } = view, getLine = (n) => state.doc.line(n + 1).text;
      const info = editorInfoField && state.field(editorInfoField, false);
      // A new line would break a Markdown table, so a table gets just the value.
      this.literal = plugin.noteContext(info?.file, state.doc).nested ||
        !!findTable(getLine, state.doc.lines, state.doc.lineAt(hit.pos).number - 1);
      this.setPlaceholder(`Which ${hit.conflict.name}?`);
      this.setInstructions([
        { command: "↑↓", purpose: "to navigate" },
        { command: "↵", purpose: "to use" },
        { command: "esc", purpose: "to dismiss" },
      ]);
    }
    getSuggestions(query) {
      const q = query.trim().toLowerCase(), row = this.hit.conflict;
      return row.options.filter((o) => o.path.toLowerCase().includes(q))
        .map((option) => ({ type: "choice", row, option, literal: this.literal }));
    }
    renderSuggestion(item, el) { this.picker.renderSuggestion(item, el); }
    onChooseSuggestion(item) {
      const { view, hit } = this;
      if (!view.dom.isConnected || view.state.doc !== this.source) {
        new Notice(`The text changed. Type ${this.picker.plugin.settings.variableTrigger}${item.row.name} to pick a value.`);
        return;
      }
      const line = view.state.doc.lineAt(hit.pos), value = choiceValue(item.option);
      let changes;
      if (this.literal) {
        // Swap the name for the value in the cell before the cursor.
        const end = hit.pos - line.from, start = line.text.lastIndexOf("|", end - 1) + 1;
        const escaped = item.row.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const name = new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, "giu");
        changes = { from: line.from + start, to: hit.pos, insert: line.text.slice(start, end).replace(name, () => value) };
      } else {
        const prefix = line.text.match(/^[\s>]*/)[0]; // stay inside a quote or callout
        changes = { from: line.from, insert: `${prefix}${item.row.name} = ${value}\n` };
      }
      view.dispatch({ changes, userEvent: "input.complete" });
      view.focus();
    }
  }

  const BUBBLE_DELAY = 400;
  // The same bubble serves the cursor and the mouse.
  const bubble = (token) => ({
    pos: token.from, end: token.to, above: true, arrow: false,
    create(view) {
      const dom = view.dom.ownerDocument.createElement("div");
      dom.className = "math-inline-inspect";
      dom.textContent = token.message;
      // The hover wrapper exists once the bubble is mounted. Mark it so the stylesheet can drop its box.
      const mount = () => {
        const host = dom.parentElement;
        if (host?.classList.contains("cm-tooltip-hover")) host.classList.add("math-inline-hover");
      };
      return { dom, mount };
    },
  });

  // Only decorate the visible lines. A selection change can reuse their values and ranges.
  class VariableView {
    constructor(view, plugin) {
      this.view = view;
      this.plugin = plugin;
      this.rebuild();
      this.inspect();
      if (!Platform.isMobile) {
        const reference = (e) => Keymap.isModifier(e, "Mod") ? e.target.closest?.(".math-inline-reference") : null;
        // Native drag copies a name, never the value or the whole definition. Modified clicks stay with the editor.
        this.mouse = (e) => {
          if (e.button !== 0) return;
          if (reference(e)) { e.preventDefault(); e.stopPropagation(); return; }
          if (!e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey && this.dragTarget(e)) e.stopPropagation();
        };
        // Cmd/Ctrl+click on a reference goes to its definition. Add Alt to open it beside this note.
        this.click = (e) => {
          const link = e.button === 0 && reference(e);
          if (!link) return;
          e.preventDefault();
          e.stopPropagation();
          const at = view.posAtDOM(link);
          const token = this.tokens.find((t) => t.target && t.from <= at && at < t.to);
          if (token) plugin.openVariable(token.target, e.altKey ? "split" : false);
        };
        // The underline shows only while Cmd/Ctrl is held. A data attribute survives CodeMirror's class updates.
        this.mod = (e) => view.dom.toggleAttribute("data-math-mod", !!Keymap.isModifier(e, "Mod"));
        this.window = view.dom.ownerDocument.defaultView;
        for (const type of ["keydown", "keyup", "blur"]) this.window.addEventListener(type, this.mod);
        this.drag = (e) => {
          const target = this.dragTarget(e);
          if (!target || !e.dataTransfer) return;
          e.stopPropagation();
          e.dataTransfer.setData("text/plain", target.dataset.mathName);
          e.dataTransfer.setData(NAME_MIME, target.dataset.mathName);
          e.dataTransfer.effectAllowed = "copy";
        };
        // Names can also be dragged in from the Variables pane.
        this.drop = (e) => {
          const name = e.dataTransfer?.getData(NAME_MIME);
          if (!name) return;
          e.preventDefault();
          e.stopPropagation();
          const at = view.posAtCoords({ x: e.clientX, y: e.clientY });
          if (at == null || view.state.readOnly || inCode(view.state, at)) return;
          const line = view.state.doc.lineAt(at), ch = at - line.from;
          if (line.text.includes("|")) return;
          const text = spacedName(name, line.text.charAt(ch - 1), line.text.charAt(ch));
          view.dispatch({ changes: { from: at, insert: text }, selection: { anchor: at + text.length }, userEvent: "input.drop" });
          view.focus();
        };
        this.over = (e) => {
          if (!e.dataTransfer?.types.includes(NAME_MIME)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        };
        this.events = { mousedown: this.mouse, click: this.click, mousemove: this.mod, dragstart: this.drag, dragover: this.over, drop: this.drop };
        for (const [type, handler] of Object.entries(this.events)) view.contentDOM.addEventListener(type, handler, true);
      }
    }

    dragTarget(e) {
      if (!this.view.state.selection.main.empty || this.view.state.readOnly) return null;
      return e.target.closest?.("[data-math-name]");
    }

    rebuild() {
      this.tokens = [];
      this.decorations = Decoration.none;
      const { view, plugin } = this, { state } = view, { doc } = state;
      const s = plugin.settings;
      if (!s.variables || !s.highlightVariables) return;
      const info = editorInfoField && state.field(editorInfoField, false);
      const nc = plugin.noteContext(info?.file, doc);
      if (nc.nested) return;
      const data = plugin.analysisOf(doc);
      const scope = createVars({ index: plugin.index, localPath: nc.path, localDefs: data.defs, useOthers: s.sharedVariables });
      if (scope.empty && !data.warnings.size) return;
      const ranges = [], opts = plugin.fmtOpts();
      // New names take colors in the order this note declares them.
      for (const d of data.defs) if (scope.valueOfDefinition(d)) plugin.variableHue(d.key);
      let last = 0;
      for (const { from, to } of view.visibleRanges) {
        const end = doc.lineAt(to).number;
        for (let n = Math.max(last + 1, doc.lineAt(from).number); n <= end; n++) {
          last = n;
          const i = n - 1;
          if (!data.visibleLines.has(i)) continue;
          const line = doc.line(n);
          const hits = variableTokens(line.text, i, scope, data.byLine.get(i), data.warnings.get(i), opts);
          for (const hit of hits) {
            const a = line.from + hit.from, b = line.from + hit.to;
            if (inCode(state, a + 1)) continue;
            const attributes = {};
            if (hit.kind === "definition" || hit.kind === "reference") {
              const hue = plugin.variableHue(line.text.slice(hit.from, hit.to).toLowerCase());
              if (hue != null) attributes.style = "--math-inline-hue: " + hue;
            }
            if (hit.message) {
              this.tokens.push({ ...hit, from: a, to: b, line: n });
              if (!Platform.isMobile && hit.kind !== "warning" && !state.readOnly) {
                attributes.draggable = "true";
                attributes["data-math-name"] = line.text.slice(hit.from, hit.to);
              }
            }
            ranges.push(Decoration.mark({ class: "math-inline-" + hit.kind, attributes }).range(a, b));
          }
        }
      }
      this.decorations = Decoration.set(ranges, true);
    }

    inspect() {
      const { view } = this, { state } = view, sel = state.selection.main;
      const line = state.doc.lineAt(sel.head).number;
      const hit = view.hasFocus && sel.empty && state.selection.ranges.length === 1 && !view.composing &&
        (this.tokens.find((t) => !t.quiet && t.from <= sel.head && sel.head <= t.to) ||
         this.tokens.find((t) => t.line === line && t.kind === "warning"));
      const current = state.field(inspection, false);
      clearTimeout(this.tipTimer);
      if (!hit && !current) return;
      // Publish after the view update. The editor owns placement, scrolling and cleanup.
      // The wait means arrowing through a line never flashes a bubble.
      this.tipTimer = setTimeout(() => {
        if (!view.dom.isConnected || view.state.doc !== state.doc || view.state.selection.main.head !== sel.head) return;
        view.dispatch({ effects: setInspection.of(hit && view.hasFocus ? bubble(hit) : null) });
      }, hit ? BUBBLE_DELAY : 0);
    }

    update(u) {
      const redraw = u.docChanged || u.viewportChanged || syntaxTree(u.startState) !== syntaxTree(u.state) ||
        u.transactions.some((tr) => tr.effects.some((e) => e.is(refreshMath)));
      if (redraw) this.rebuild();
      if (redraw || u.selectionSet || u.focusChanged) this.inspect();
    }

    destroy() {
      clearTimeout(this.tipTimer);
      for (const [type, handler] of Object.entries(this.events || {})) this.view.contentDOM.removeEventListener(type, handler, true);
      if (this.window) for (const type of ["keydown", "keyup", "blur"]) this.window.removeEventListener(type, this.mod);
    }
  }

  function toggleSummary(plugin, editor, op) {
    const t = plugin.tableAt(editor);
    if (!t) return;
    const getLine = (n) => editor.getLine(n);
    const lineEnd = (l) => ({ line: l, ch: editor.getLine(l).length });
    const removeRow = (line) => editor.replaceRange("", lineEnd(line - 1), lineEnd(line));
    if (!op) {
      // Bottom-up so earlier line numbers stay valid.
      for (const s of [...t.summaries].reverse()) removeRow(s.line);
      return;
    }
    // Choosing an active summary turns it off; choosing an inactive one adds it below the table.
    const own = t.summaries.find((s) => s.op === op);
    if (own) { removeRow(own.line); return; }
    editor.replaceRange("\n" + buildSummaryRow(getLine, t, op, plugin.fmtOpts()), lineEnd(t.bottom));
  }

  function openSummaryMenu(plugin, editor) {
    const table = plugin.tableAt(editor);
    if (!table) return;
    const getLine = (n) => editor.getLine(n), opts = plugin.fmtOpts();
    const menu = new Menu();
    for (const op of SUMMARY_OPS) {
      menu.addItem((item) => {
        item.setTitle(summaryTitle(getLine, table, op, opts)).onClick(() => toggleSummary(plugin, editor, op));
        if (table.summaries.some((s) => s.op === op)) item.setChecked(true);
      });
    }
    if (table.summaries.length) {
      menu.addSeparator();
      menu.addItem((item) => {
        item.setTitle("Remove all summaries").setIcon("trash").onClick(() => toggleSummary(plugin, editor, null));
        item.setWarning?.(true);
      });
    }
    const cm = editor.cm, at = cm?.coordsAtPos(cm.state.selection.main.head);
    const doc = cm ? cm.dom.ownerDocument : document;
    menu.showAtPosition(at ? { x: at.left, y: at.bottom } : { x: doc.defaultView.innerWidth / 2, y: doc.defaultView.innerHeight / 3 }, doc);
  }

  const noteName = (path) => (path || "").split("/").pop().replace(/\.md$/i, "");
  const sameDefs = (a, b) => a.length === b.length && a.every((d, i) => d.name === b[i].name && d.line === b[i].line && d.expr === b[i].expr);

  // Inline list that opens when the variable key (@ by default) is typed, like the [[ link picker.
  // Pick a name to insert it. On an empty line, typing a new name offers to start a definition.
  class VariableSuggest extends EditorSuggest {
    constructor(plugin) {
      super(plugin.app);
      this.plugin = plugin;
      this.setInstructions([
        { command: "↑↓", purpose: "to navigate" },
        { command: "↵", purpose: "to insert" },
        { command: "esc", purpose: "to dismiss" },
      ]);
    }
    onTrigger(cursor, editor) {
      const s = this.plugin.settings;
      if (!s.variables) return null;
      const line = editor.getLine(cursor.line);
      const before = line.slice(0, cursor.ch);
      const at = before.lastIndexOf(s.variableTrigger);
      if (at < 0) return null;
      if (at > 0 && /[\p{L}\p{N}_]/u.test(before[at - 1])) return null; // name@example.com is not a trigger
      const query = before.slice(at + 1);
      if (!/^[\p{L}\p{N}_ ]{0,40}$/u.test(query) || /  /.test(query)) return null;
      const cm = editor.cm;
      if (cm && inCode(cm.state, cm.state.doc.line(cursor.line + 1).from + at)) return null;
      return { start: { line: cursor.line, ch: at }, end: cursor, query };
    }
    getSuggestions(ctx) {
      const plugin = this.plugin;
      const { rows, nested } = plugin.variableRows(ctx.editor, ctx.file, ctx.start.line);
      const inTable = nested || !!plugin.tableAt(ctx.editor);
      const q = ctx.query.trim().toLowerCase();
      const items = [];
      rows
        .filter((r) => !q || r.key.includes(q))
        .sort((a, b) => (b.key.startsWith(q) - a.key.startsWith(q)) || (!!b.local - !!a.local) || a.key.localeCompare(b.key))
        .forEach((r) => {
          // A name the notes disagree on gets one row per note. Picking one writes that value into this note.
          if (r.status === "conflict") r.options.forEach((option) => items.push({ type: "choice", row: r, option, literal: inTable }));
          else items.push({ type: "variable", row: r });
        });
      // Names can only be defined at the start of a line, so that is the only place a new one is offered.
      const atStart = !inTable && isLineStart(ctx.editor.getLine(ctx.start.line).slice(0, ctx.start.ch));
      const name = ctx.query.trim();
      if (atStart && name && !rows.some((r) => r.key === name.toLowerCase() && r.local) && parseDefinition(name + " = 0")) {
        items.push({ type: "create", name });
      }
      if (!items.length && !q) items.push({ type: "hint" });
      return items;
    }
    renderSuggestion(item, el) {
      if (item.type === "hint") {
        el.createDiv({ cls: "math-inline-var-hint", text: "No variables yet. Type a name, then = and a value, like rent = 1200." });
        return;
      }
      if (item.type === "create") {
        el.createDiv({ text: `Name a new value “${item.name}”` });
        el.createDiv({ cls: "math-inline-var-hint", text: "Then type = and a number or equation." });
        return;
      }
      const r = item.row;
      el.addClass("mod-complex");
      const content = el.createDiv("suggestion-content");
      const title = content.createDiv({ cls: "suggestion-title", text: r.name });
      if (item.type === "variable") {
        title.addClass("math-inline-reference");
        paint(title, this.plugin.variableHue(r.key));
      }
      const aux = el.createDiv("suggestion-aux");
      if (item.type === "choice") {
        content.createDiv({ cls: "suggestion-note", text: item.option.path + (item.literal ? " · inserts value" : ` · writes ${r.name} = …`) });
        aux.createSpan({ cls: "math-inline-var-value", text: formatVariable(item.option, this.plugin.fmtOpts()) || "" });
        return;
      }
      content.createDiv({ cls: "suggestion-note", text: `= ${r.def.expr}${r.local ? "" : " · " + noteName(r.path)}` });
      aux.createSpan({ cls: "math-inline-var-value", text: formatVariable(r, this.plugin.fmtOpts()) || "" });
    }
    selectSuggestion(item) {
      this.insert(item, this.context);
    }
    insert(item, { editor, start, end, browsing }) {
      if (item.type === "hint") return;
      const line = editor.getLine(start.line);
      let text = item.type === "create" ? item.name + " = " : item.row.name;
      let prefix = "";
      if (item.type === "choice") {
        const value = choiceValue(item.option);
        // A new line would break a Markdown table. Use the selected value in that cell only.
        if (item.literal) text = value;
        else prefix = line.match(/^\s*/)[0] + item.row.name + " = " + value + "\n";
      }
      if (browsing && item.type !== "create") {
        text = spacedName(text, line.charAt(start.ch - 1), editor.getLine(end.line).charAt(end.ch));
      }
      // Keep conflict resolution and insertion in one undo step.
      const from = prefix ? { line: start.line, ch: 0 } : start;
      const insert = prefix ? prefix + line.slice(0, start.ch) + text : text;
      editor.replaceRange(insert, from, end);
      editor.setCursor({ line: start.line + (prefix ? 1 : 0), ch: start.ch + text.length });
    }
  }

  // Opening or cancelling the command must not type a trigger or disturb a selection.
  class InsertVariableModal extends SuggestModal {
    constructor(plugin, editor) {
      super(plugin.app);
      this.picker = plugin.picker;
      this.ctx = {
        editor, file: plugin.app.workspace.getActiveFile(),
        start: editor.getCursor("from"), end: editor.getCursor("to"), browsing: true,
      };
      const { start, end } = this.ctx;
      if (start.line === end.line && start.ch === end.ch) {
        const typed = this.picker.onTrigger(end, editor);
        if (typed) {
          this.ctx.start = typed.start;
          this.ctx.browsing = false;
          this.inputEl.value = typed.query;
        }
      }
      this.source = editor.cm?.state.doc; // not "doc": Obsidian's modals own that name
      this.setPlaceholder("Insert a variable…");
      this.setInstructions([
        { command: "↑↓", purpose: "to navigate" },
        { command: "↵", purpose: "to insert" },
        { command: "esc", purpose: "to dismiss" },
      ]);
    }
    getSuggestions(query) { return this.picker.getSuggestions({ ...this.ctx, query }); }
    renderSuggestion(item, el) { this.picker.renderSuggestion(item, el); }
    onChooseSuggestion(item) {
      if (this.ctx.editor.cm?.state.doc === this.source) this.picker.insert(item, this.ctx);
    }
  }

  const VARIABLES_VIEW = "math-inline-variables";
  const NO_VARIABLES = "No variables yet. Try rent = 1200.";

  function browseRows(plugin) {
    if (!plugin.settings.variables) return [];
    const view = plugin.variableNote();
    const here = view?.file?.path;
    const rows = plugin.variableEntries(view).sort((a, b) =>
      (b.path === here) - (a.path === here) || a.path.localeCompare(b.path, undefined, { numeric: true }) || a.line - b.line);
    for (const row of rows) {
      row.source = row.path === here ? "This note" : row.path.replace(/\.md$/i, "");
      if (row.conflict) row.others = rows.filter((r) => r.key === row.key && !sameValue(r.val, row.val))
        .map((r) => r.path.replace(/\.md$/i, "")).join(", ");
    }
    return rows;
  }

  function filterVariables(rows, query) {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => !q || r.key.includes(q) || r.path.toLowerCase().includes(q));
  }

  function paint(el, hue) {
    if (hue != null) el.style.setProperty("--math-inline-hue", hue);
  }

  // The formula, when it says more than the value does.
  const formulaOf = (r, value) => {
    const compact = (s) => s.replace(/[\s,]/g, "").toLowerCase();
    return compact(r.expr) !== compact(value) ? r.expr : null;
  };

  function renderVariable(r, el, opts, hue) {
    el.addClass("mod-complex");
    const content = el.createDiv("suggestion-content");
    const value = formatVariable(r, opts) || "";
    const details = [r.source];
    if (formulaOf(r, value)) details.push(r.expr);
    if (r.others) details.push("Different in " + r.others);
    paint(content.createDiv({ cls: "suggestion-title " + (r.conflict ? "math-inline-conflict" : "math-inline-definition"), text: r.name }), hue);
    content.createDiv({ cls: "suggestion-note", text: details.join(" · ") });
    el.createDiv("suggestion-aux").createSpan({ cls: "math-inline-var-value", text: value });
  }

  class VariableModal extends SuggestModal {
    constructor(plugin) {
      super(plugin.app);
      this.plugin = plugin;
      this.setPlaceholder("Find a variable…");
      this.setInstructions([
        { command: "↑↓", purpose: "to navigate" },
        { command: "↵", purpose: "to open" },
        { command: "esc", purpose: "to dismiss" },
      ]);
      this.rows = browseRows(plugin);
      if (!this.rows.length) this.emptyStateText = NO_VARIABLES;
    }
    getSuggestions(q) { return filterVariables(this.rows, q); }
    renderSuggestion(r, el) { renderVariable(r, el, this.plugin.fmtOpts(), this.plugin.variableHue(r.key)); }
    onChooseSuggestion(r, evt) { return this.plugin.openVariable(r, Keymap.isModEvent(evt)); }
  }

  // Laid out like Backlinks and Outline: notes as collapsible groups, one line per variable.
  class VariablesPane extends ItemView {
    constructor(leaf, plugin) {
      super(leaf);
      this.plugin = plugin;
    }
    getViewType() { return VARIABLES_VIEW; }
    getDisplayText() { return "Variables"; }
    getIcon() { return "at-sign"; }

    async onOpen() {
      this.renderKey = null;
      this.browsed = new Map(); // note path -> expanded, while browsing
      this.found = new Map(); // the same while searching or filtering, where groups start expanded
      this.onlyConflicts = false;
      this.rows = [];
      this.groups = [];
      this.contentEl.empty();
      this.contentEl.addClass("math-inline-variables-pane");
      const buttons = this.contentEl.createDiv("nav-header").createDiv("nav-buttons-container");
      const button = (icon, label, run) => {
        const el = buttons.createDiv({ cls: "clickable-icon nav-action-button", attr: { tabindex: "0", role: "button" } });
        setIcon(el, icon);
        setTooltip(el, label);
        this.activate(el, run);
        return el;
      };
      button("chevrons-down-up", "Collapse all", () => {
        for (const path of this.groups) this.expanded().set(path, false);
        this.render();
      });
      this.conflictButton = button("alert-triangle", "Show only conflicts", () => {
        this.onlyConflicts = !this.onlyConflicts;
        this.found.clear();
        this.render();
      });
      this.search = new SearchComponent(this.contentEl.createDiv("math-inline-pane-search"))
        .setPlaceholder("Find a variable…")
        .onChange(() => { this.found.clear(); this.render(); });
      this.list = this.contentEl.createDiv("math-inline-pane-list");
      this.plugin.panes.add(this);
      this.refresh();
    }

    async onClose() { this.plugin.panes.delete(this); }

    refresh() {
      this.rows = browseRows(this.plugin);
      this.render();
    }

    filtering() { return this.onlyConflicts || !!this.search.getValue().trim(); }
    expanded() { return this.filtering() ? this.found : this.browsed; }

    // Click, Enter or Space.
    activate(el, run) {
      el.addEventListener("click", run);
      el.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        run(e);
      });
    }

    render() {
      const opts = this.plugin.fmtOpts(), filtering = this.filtering(), state = this.expanded();
      const rows = filterVariables(this.rows, this.search.getValue()).filter((r) => !this.onlyConflicts || r.conflict);
      const message = !this.plugin.settings.variables ? "Variables are off in Math Inline settings."
        : this.rows.length ? "No matching variables." : NO_VARIABLES;
      const groups = new Map();
      for (const r of rows) {
        if (!groups.has(r.path)) groups.set(r.path, []);
        groups.get(r.path).push(r);
      }
      this.groups = [...groups.keys()];
      this.conflictButton.toggleClass("is-active", this.onlyConflicts);
      const isOpen = (path, list) => state.get(path) ?? (filtering || list[0].source === "This note");
      // Avoid rebuilding the list for edits that don't change anything shown.
      const key = JSON.stringify([message, [...groups].map(([path, list]) => [path, isOpen(path, list),
        list.map((r) => [r.line, r.name, r.expr, r.source, r.others, formatVariable(r, opts), this.plugin.variableHue(r.key)])])]);
      if (key === this.renderKey) return;
      this.renderKey = key;
      this.list.empty();
      if (!rows.length) this.list.createDiv({ cls: "pane-empty", text: message });
      for (const [path, list] of groups) this.renderGroup(path, list, isOpen(path, list), opts);
    }

    // One row in Obsidian's own tree markup.
    treeRow(parent, cls, flair) {
      const item = parent.createDiv("tree-item");
      const self = item.createDiv({ cls: "tree-item-self is-clickable " + cls, attr: { tabindex: "0", role: "button" } });
      const inner = self.createDiv("tree-item-inner");
      self.createDiv("tree-item-flair-outer").createSpan({ cls: "tree-item-flair", text: flair });
      return { item, self, inner };
    }

    renderGroup(path, list, open, opts) {
      const { item, self, inner } = this.treeRow(this.list, "mod-collapsible", String(list.length));
      const icon = self.createDiv("tree-item-icon collapse-icon");
      self.prepend(icon);
      setIcon(icon, "right-triangle");
      item.toggleClass("is-collapsed", !open);
      icon.toggleClass("is-collapsed", !open);
      self.setAttribute("aria-expanded", String(open));
      inner.setText(list[0].source === "This note" ? "This note" : noteName(path));
      setTooltip(self, (path || "").replace(/\.md$/i, ""), { placement: "left" });
      this.activate(self, () => { this.expanded().set(path, !open); this.render(); });
      if (!open) return;
      const children = item.createDiv("tree-item-children");
      for (const r of list) this.renderRow(children, r, opts);
    }

    renderRow(parent, r, opts) {
      const value = formatVariable(r, opts) || "";
      const { self, inner } = this.treeRow(parent, "math-inline-pane-row", value);
      const name = inner.createSpan({ cls: r.conflict ? "math-inline-conflict" : "math-inline-definition", text: r.name });
      paint(name, this.plugin.variableHue(r.key));
      const details = [`${r.name} = ${formulaOf(r, value) ? `${r.expr} = ${value}` : value}`];
      if (r.others) details.push("Different in " + r.others);
      setTooltip(self, details.join("\n"), { placement: "left" });
      this.activate(self, (e) => this.plugin.openVariable(r, Keymap.isModEvent(e)));
      self.addEventListener("contextmenu", (e) => this.rowMenu(e, r, value));
      if (Platform.isMobile) return;
      self.setAttribute("draggable", "true");
      self.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", r.name);
        e.dataTransfer.setData(NAME_MIME, r.name);
        e.dataTransfer.effectAllowed = "copy";
      });
    }

    rowMenu(e, r, value) {
      e.preventDefault();
      const menu = new Menu();
      const add = (title, icon, run, disabled = false) =>
        menu.addItem((item) => item.setTitle(title).setIcon(icon).setDisabled(disabled).onClick(run));
      const note = this.plugin.variableNote();
      add("Insert at cursor", "text-cursor-input", () => this.plugin.insertVariable(r), !note?.editor || note.getMode?.() === "preview");
      add("Go to definition", "go-to-file", () => this.plugin.openVariable(r));
      add("Open in new tab", "file-plus", () => this.plugin.openVariable(r, "tab"));
      add("Copy value", "copy", () => navigator.clipboard.writeText(value));
      menu.showAtMouseEvent(e);
    }
  }

  class ReleaseNotesModal extends Modal {
    constructor(app, version, notes) {
      super(app);
      this.setTitle("What’s new in Math Inline " + version);
      this.notes = notes;
    }
    async onOpen() {
      this.component = new Component();
      this.component.load();
      const body = this.contentEl.createDiv();
      const md = this.notes.map(([version, changes]) => "## " + version + "\n\n" + changes).join("\n\n");
      this.contentEl.createEl("a", {
        text: "Full changelog on GitHub",
        attr: { href: "https://github.com/extrodash/math-inline/blob/main/CHANGELOG.md" },
      });
      await MarkdownRenderer.render(this.app, md || "No bundled release notes for this version.", body, "", this.component);
    }
    onClose() {
      this.component?.unload();
      this.contentEl.empty();
    }
  }

  class MathInlineSettingTab extends PluginSettingTab {
    constructor(app, plugin) { super(app, plugin); this.plugin = plugin; }
    display() {
      const { containerEl, plugin } = this;
      const s = plugin.settings;
      const save = async () => { await plugin.saveSettings(); };
      // For options that show or hide others.
      const redraw = async () => { await save(); this.display(); };
      const row = (name) => new Setting(containerEl).setName(name);
      const heading = (name) => row(name).setHeading();
      const toggle = (setting, key, after = save) =>
        setting.addToggle((t) => t.setValue(s[key]).onChange(async (v) => { s[key] = v; await after(); }));
      const rescan = async () => { await save(); plugin.refreshVariables(); };
      containerEl.empty();

      // Everyday options first, with no heading.
      toggle(row("Show results inline")
        .setDesc("Show a result after a calculation. Turning this off keeps variables and table summaries."), "showResultsInline", redraw);
      if (s.showResultsInline) {
        row("Accept key")
          .setDesc("Key that inserts the result. For any other key, bind “Math Inline: Insert result” in Settings → Hotkeys.")
          .addDropdown((d) => d
            .addOptions({ Tab: "Tab", ArrowRight: "→", Enter: "Enter", None: "None" })
            .setValue(s.acceptKey)
            .onChange(async (v) => { s.acceptKey = v; await save(); }));
      }
      toggle(row(createFragment((f) => { f.appendText("Treat "); f.createEl("code", { text: "is" }); f.appendText(" as equals"); }))
        .setDesc("Show the result after a trailing “is”, as in “2+2 is”. Also lets “rent is 1200” name a variable."),
      "isTrigger", async () => { await save(); plugin.docDefs = new WeakMap(); plugin.refreshVariables(); });
      row("Max decimal places")
        .setDesc("Currency always uses 2.")
        .addSlider((sl) => sl.setLimits(0, 10, 1).setValue(s.maxDecimals).setDynamicTooltip()
          .onChange(async (v) => { s.maxDecimals = v; await save(); }));
      row("Date format")
        .setDesc("Moment.js format for date results.")
        .addMomentFormat((m) => m.setDefaultFormat("YYYY-MM-DD").setValue(s.dateFormat)
          .onChange(async (v) => { s.dateFormat = v || "YYYY-MM-DD"; await save(); }));
      toggle(row("Show what’s new after updates")
        .setDesc("Show a notice after Math Inline updates. Release notes are always available from the command palette."), "showReleaseNotes");

      heading("Variables")
        .setDesc("Name a value at the start of a line, like rent = 1200 + 300. Then use rent in any note, as in rent * 12=.");
      toggle(row("Use variables"), "variables", async () => { await rescan(); this.display(); });
      if (s.variables) {
        toggle(row("Use variables from other notes")
          .setDesc("Off keeps each note's variables to itself. Excluded files are never read."), "sharedVariables", rescan);
        toggle(row("Highlight variables")
          .setDesc("Color names, show values at the cursor, and flag conflicting or reserved names."), "highlightVariables");
        row("Variable key")
          .setDesc("Type this to open the list of variables. Bind “Math Inline: Insert variable” in Settings → Hotkeys for a shortcut.")
          .addDropdown((d) => d
            .addOptions({ "@": "@", ";": ";" })
            .setValue(s.variableTrigger)
            .onChange(async (v) => { s.variableTrigger = v; await save(); }));
      }

      heading("Tables");
      toggle(row("Keep summaries up to date")
        .setDesc("Recalculate a table's summary row when its cells change."), "autoUpdateSummaries");

      if (!s.showResultsInline && !s.variables) return;
      heading("Appearance");
      if (s.showResultsInline) {
        row("Result color")
          .setDesc("Follows your theme. Themes can also set --math-inline-ghost-color.")
          .addDropdown((d) => d
            .addOptions({ faint: "Faint", muted: "Muted", accent: "Accent", custom: "Custom" })
            .setValue(s.ghostColor)
            .onChange(async (v) => { s.ghostColor = v; await redraw(); }));
        if (s.ghostColor === "custom") {
          row("Custom result color")
            .addColorPicker((c) => c.setValue(s.ghostCustomColor).onChange(async (v) => { s.ghostCustomColor = v; await save(); }));
        }
        toggle(row("Italic results"), "ghostItalic");
        const preview = row("Preview").setDesc("How a result looks in your editor.");
        const p = preview.controlEl.createSpan({ cls: "math-inline-preview" });
        p.createSpan({ text: "$7,959 / 9 =" });
        p.createSpan({ cls: "math-inline-ghost", text: " $884.33" });
      }
      if (s.variables) {
        row("Variable color")
          .setDesc("Sets the hue. The shade follows your light or dark theme.")
          .addColorPicker((c) => c.setValue(s.variableColor).onChange(async (v) => { s.variableColor = v; await save(); }));
        toggle(row("Color each variable differently")
          .setDesc("Each new name takes the next of ten colors, starting at yours, and keeps it in every note."), "distinctVariableColors");
      }
    }
  }

  class MathInlinePlugin extends Plugin {
    async onload() {
      const savedData = await this.loadData();
      this.settings = Object.assign({}, DEFAULTS, savedData);
      delete this.settings.variableColorOrder; // the old list was full of everyday words, so colors start over
      this.colorSteps = new Map(Object.entries(this.settings.variableColors || {})); // name -> which color
      this.applyStyle();
      this.statusEl = this.addStatusBarItem();
      this.statusEl.hide();
      this.live = new Set(); // live editor plugin instances, so a note switch can flush them
      this.index = new VariableIndex(); // definitions from every note (see Variables in the engine)
      this.docDefs = new WeakMap(); // editor text -> its definitions, so typing does not rescan twice
      this.generation = 0;
      this.queuedFiles = new Map();
      this.panes = new Set();
      this.registerView(VARIABLES_VIEW, (leaf) => new VariablesPane(leaf, this));
      const plugin = this;

      this.ghost = ViewPlugin.fromClass(class {
        constructor(view) { this.view = view; this.pending = []; this.timer = null; this.compute(view.state); plugin.live.add(this); }
        compute(state) {
          this.hit = solve(state, plugin);
          this.decorations = this.hit
            ? Decoration.set([Decoration.widget({ widget: new GhostWidget(plugin, this.hit), side: 1 }).range(this.hit.pos)])
            : Decoration.none;
        }
        update(u) {
          if (u.docChanged || u.selectionSet || u.focusChanged || u.transactions.some((tr) => tr.effects.some((e) => e.is(refreshMath)))) {
            this.compute(u.state);
          }
          if (u.docChanged) {
            this.pending = this.pending.map((p) => u.changes.mapPos(p));
            const fromUser = !u.transactions.some((t) => t.annotation(selfEdit));
            if (fromUser && plugin.settings.autoUpdateSummaries) {
              // Only queue edits that land in a table with a summary row, so ordinary typing never touches the status bar.
              const doc = u.state.doc;
              const getLine = (n) => doc.line(n + 1).text;
              u.changes.iterChangedRanges((fa, ta, fb, tb) => {
                for (const p of [fb, tb]) {
                  if (tableHasSummary(getLine, doc.lines, doc.lineAt(p).number - 1)) this.pending.push(p);
                }
              });
            }
          }
          if (this.pending.length && (u.docChanged || u.selectionSet || u.focusChanged)) this.schedule();
          // Focus left the editor (e.g. switching notes): write pending summaries now, even if the cursor is in a table.
          if (u.focusChanged && !u.view.hasFocus && this.pending.length) this.forceSoon();
        }
        // Runs after the current update finishes, so it never writes inside the update that caused it.
        schedule() {
          clearTimeout(this.timer);
          this.timer = setTimeout(() => this.flush(), 0);
        }
        forceSoon() { clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(true), 0); }
        flush(force = false) {
          const view = this.view;
          if (!view.dom.isConnected || !this.pending.length) return;
          const { changes, keep, ops } = summaryChanges(view.state.doc, this.pending, view.state.selection.main.head, plugin.fmtOpts(), force);
          this.pending = keep;
          if (changes.length) view.dispatch({ changes, annotations: [selfEdit.of(true), Transaction.addToHistory.of(false)] });
          if (keep.length) plugin.setStatus("Summary pending…");
          else if (changes.length) plugin.setStatus(`Summary updated: ${[...new Set(ops)].join(", ")}`, 2000);
          else plugin.setStatus("");
        }
        destroy() { plugin.live.delete(this); clearTimeout(this.timer); }
      }, { decorations: (v) => v.decorations });

      this.keyExt = [];
      const highlights = ViewPlugin.define((view) => new VariableView(view, plugin), { decorations: (v) => v.decorations });
      const hover = hoverTooltip((view, pos, side) => {
        const token = view.plugin(highlights)?.tokens.find((t) =>
          t.from <= pos && pos <= t.to && !(pos === t.from && side < 0) && !(pos === t.to && side > 0));
        // Nothing to add, or the cursor's bubble is already showing it.
        if (!token || token.quiet || view.state.field(inspection, false)?.pos === token.from) return null;
        return bubble(token);
      }, { hoverTime: BUBBLE_DELAY, hideOnChange: true, hideOn: (tr) => !!tr.selection || tr.effects.some((e) => e.is(setInspection) && e.value) });
      this.registerEditorExtension([this.ghost, inspection, highlights, hover, this.keyExt]);

      // Variables: an index of every note's definitions, kept up to date as notes change.
      this.picker = new VariableSuggest(this);
      this.registerEditorSuggest(this.picker);
      this.app.workspace.onLayoutReady(() => {
        if (this.unloaded) return;
        this.showUpdateNotes(savedData);
        this.refreshVariables();
        const forget = (path) => {
          clearTimeout(this.queuedFiles.get(path));
          this.queuedFiles.delete(path);
          this.index.delete(path);
          this.refreshEditors();
        };
        const later = (file) => {
          if (!(file instanceof TFile) || file.extension !== "md" || !this.sharing()) return;
          const path = file.path;
          clearTimeout(this.queuedFiles.get(path));
          this.queuedFiles.set(path, setTimeout(async () => {
            this.queuedFiles.delete(path);
            const version = this.index.version;
            await this.indexFile(file, this.generation);
            if (this.index.version !== version) this.refreshEditors();
          }, 500));
        };
        this.registerEvent(this.app.vault.on("modify", later));
        this.registerEvent(this.app.vault.on("create", later));
        this.registerEvent(this.app.vault.on("delete", (f) => forget(f.path)));
        this.registerEvent(this.app.vault.on("rename", (f, oldPath) => { forget(oldPath); later(f); }));
      });
      // Switching notes: flush any table edits still waiting in an editor.
      this.registerEvent(this.app.workspace.on("active-leaf-change", () => {
        for (const g of this.live) if (g.pending.length) g.forceSoon();
        this.refreshPanes();
      }));
      this.registerEvent(this.app.workspace.on("editor-change", () => this.refreshPanes()));
      this.registerEvent(this.app.workspace.on("file-open", () => this.refreshPanes()));
      this.rebuildKeymap();

      this.addCommand({
        id: "insert-result",
        name: "Insert result",
        icon: "equal",
        editorCheckCallback: (checking, editor) => {
          const view = editor.cm;
          const p = view && view.plugin(this.ghost);
          if (!p || !p.hit || p.hit.conflict) return false;
          if (!checking) accept(view, p.hit);
          return true;
        },
      });

      this.addCommand({
        id: "summarize-table",
        name: "Summarize table…",
        icon: "sigma",
        editorCheckCallback: (checking, editor) => {
          if (!this.tableAt(editor)) return false;
          if (!checking) openSummaryMenu(this, editor);
          return true;
        },
      });

      this.addCommand({
        id: "insert-variable",
        name: "Insert variable…",
        icon: "at-sign",
        editorCheckCallback: (checking, editor) => {
          const cm = editor.cm;
          if (!this.settings.variables || (cm && (cm.state.readOnly || inCode(cm.state, cm.state.selection.main.head)))) return false;
          if (!checking) new InsertVariableModal(this, editor).open();
          return true;
        },
      });

      this.addCommand({
        id: "open-variables-pane",
        name: "Show variables",
        icon: "at-sign",
        callback: async () => {
          const ws = this.app.workspace;
          let leaf = ws.getLeavesOfType(VARIABLES_VIEW)[0];
          if (!leaf) {
            leaf = ws.getRightLeaf(false);
            if (!leaf) return;
            await leaf.setViewState({ type: VARIABLES_VIEW });
          }
          await ws.revealLeaf(leaf);
        },
      });

      this.addCommand({
        id: "browse-variables",
        name: "Go to variable definition…",
        icon: "list",
        checkCallback: (checking) => {
          if (!this.settings.variables) return false;
          if (!checking) new VariableModal(this).open();
          return true;
        },
      });

      this.registerEvent(this.app.workspace.on("editor-menu", (menu, editor) => {
        if (!this.tableAt(editor)) return;
        menu.addItem((item) => item.setTitle("Summarize table…").setIcon("sigma").setSection("selection")
          .onClick(() => openSummaryMenu(this, editor)));
      }));

      this.addCommand({
        id: "whats-new",
        name: "Show release notes",
        callback: () => this.openReleaseNotes(releaseNotes(this.manifest.version)),
      });
      this.addSettingTab(new MathInlineSettingTab(this.app, this));
    }

    showUpdateNotes(savedData) {
      const update = releaseUpdate(this.manifest.version, savedData);
      if (!update) return;
      this.settings.lastReleaseVersion = update.version;
      if (update.notes.length && this.settings.showReleaseNotes) this.announceUpdate(update);
      this.persist().catch((err) => console.warn("Math Inline could not save the release version.", err));
    }

    // A notice that waits to be clicked, instead of a popup in the way of writing.
    announceUpdate({ version, notes }) {
      this.updateNotice = new Notice(`Math Inline updated to ${version}. Click to see what’s new.`, 15000);
      const el = this.updateNotice.containerEl || this.updateNotice.noticeEl;
      el.addEventListener("click", () => this.openReleaseNotes(notes));
    }

    openReleaseNotes(notes) {
      this.releaseModal?.close();
      this.releaseModal = new ReleaseNotesModal(this.app, this.manifest.version, notes);
      this.releaseModal.open();
    }

    onunload() {
      this.unloaded = true;
      this.releaseModal?.close();
      this.updateNotice?.hide();
      this.generation++;
      clearTimeout(this.statusTimer);
      clearTimeout(this.refreshTimer);
      clearTimeout(this.paneTimer);
      if (this.colorTimer) { clearTimeout(this.colorTimer); this.persist(); } // a color assigned in the last second
      for (const timer of this.queuedFiles.values()) clearTimeout(timer);
      document.body.style.removeProperty("--math-inline-hue");
      document.body.style.removeProperty("--math-inline-chroma");
      document.body.style.removeProperty("--math-inline-ghost-color");
      document.body.style.removeProperty("--math-inline-ghost-font-style");
    }

    // Status bar text for table summaries. Empty text hides the item; ms clears it after a delay.
    setStatus(text, ms = 0) {
      const el = this.statusEl;
      if (!el) return;
      clearTimeout(this.statusTimer);
      if (!text) { el.setText(""); el.hide(); return; }
      el.setText(text);
      el.show();
      if (ms) this.statusTimer = setTimeout(() => this.setStatus(""), ms);
    }

    fmtOpts() {
      const s = this.settings;
      return { maxDecimals: s.maxDecimals, formatDate: (d) => moment(d).format(s.dateFormat || "YYYY-MM-DD") };
    }

    // ---- Variables ----
    // The hue for a name, or null when per-variable colors are off. A new name takes the next color and is saved.
    variableHue(key) {
      if (!this.settings.distinctVariableColors) return null;
      let step = this.colorSteps.get(key);
      if (step === undefined) {
        step = this.colorSteps.size % this.hues.length;
        this.colorSteps.set(key, step);
        clearTimeout(this.colorTimer);
        this.colorTimer = setTimeout(() => { this.colorTimer = null; this.persist(); }, 1000);
      }
      return this.hues[step];
    }

    persist() {
      this.settings.variableColors = Object.fromEntries(this.colorSteps);
      return this.saveData(this.settings);
    }

    sharing() { return this.settings.variables && this.settings.sharedVariables; }

    refreshPanes() {
      if (!this.panes.size || this.paneTimer != null) return;
      this.paneTimer = setTimeout(() => {
        this.paneTimer = null;
        for (const pane of this.panes) pane.refresh();
      }, 120);
    }

    refreshEditors() {
      this.refreshPanes();
      clearTimeout(this.refreshTimer);
      this.refreshTimer = setTimeout(() => {
        for (const { view } of this.live) {
          if (view.dom.isConnected) view.dispatch({ effects: refreshMath.of(null) });
        }
      }, 0);
    }

    async buildIndex(generation) {
      const files = this.app.vault.getMarkdownFiles();
      for (let i = 0; i < files.length && generation === this.generation; i++) {
        await this.indexFile(files[i], generation);
        if (i % 40 === 39) await new Promise((r) => setTimeout(r, 0)); // stay responsive on big vaults
      }
      if (generation === this.generation) this.refreshEditors();
    }

    async indexFile(file, generation) {
      if (!this.sharing() || generation !== this.generation) return;
      const path = file.path;
      let defs = [];
      try {
        // Obsidian's "Excluded files" stay out of the list. The method is undocumented, hence the guard.
        if (!this.app.metadataCache.isUserIgnored?.(path)) defs = this.scan(await this.app.vault.cachedRead(file));
      } catch (e) { defs = []; }
      if (generation !== this.generation || this.app.vault.getAbstractFileByPath(path) !== file) return;
      if (!sameDefs(this.index.files.get(path) || [], defs)) this.index.set(path, defs);
    }

    refreshVariables() {
      this.generation++;
      this.index.clear();
      this.rowCache = null;
      this.refreshEditors();
      if (this.sharing()) this.buildIndex(this.generation);
    }

    // "name is value" defines when "Treat `is` as equals" is on.
    scan(text) { return scanDefinitions(text, { isDefs: this.settings.isTrigger }); }

    // Definitions in an open editor, read from its live text so they work before the note is saved.
    analysisOf(doc) {
      let data = this.docDefs.get(doc);
      if (!data || data.isDefs !== this.settings.isTrigger) {
        const warnings = new Map(), visibleLines = new Set(), isDefs = this.settings.isTrigger;
        const defs = scanDefinitions(doc.toString(), { isDefs, warnings, visibleLines });
        data = { defs, warnings, visibleLines, isDefs, byLine: new Map(defs.map((d) => [d.line, d])) };
        this.docDefs.set(doc, data);
      }
      return data;
    }

    definitionsOf(doc) { return this.analysisOf(doc).defs; }

    // The note an editor belongs to. A table cell in Live Preview is edited in a small editor that holds only
    // the cell, so the whole note is read from the note's main editor instead (nested is true then).
    // doc is the editor's own document, file its note (may be null).
    noteContext(file, doc) {
      const ws = this.app.workspace;
      let view = null;
      if (file) {
        const open = ws.getLeavesOfType("markdown").map((l) => l.view).filter((v) => v?.file?.path === file.path);
        view = open.find((v) => v.editor?.cm?.state.doc === doc) || open[0];
      } else view = ws.getActiveViewOfType(obs.MarkdownView);
      const host = view && view.editor && view.editor.cm ? view.editor.cm.state.doc : null;
      if (!host || !doc || host === doc || host.eq(doc)) return { doc, path: file?.path ?? view?.file?.path ?? null, nested: false };
      return { doc: host, path: view.file.path, nested: true };
    }

    // Variable lookup for the ghost answer at a line of an editor state.
    varsAt(state, lineIdx, assumeConflicts = false) {
      const s = this.settings;
      const info = editorInfoField ? state.field(editorInfoField, false) : null;
      const nc = this.noteContext(info && info.file ? info.file : null, state.doc);
      const cv = createVars({
        index: this.index,
        localPath: nc.path,
        localDefs: this.definitionsOf(nc.doc),
        useOthers: s.sharedVariables,
        fromLine: nc.nested ? Infinity : lineIdx, // a cell's position in the note is not known, so the last definition applies
        assumeConflicts,
      });
      return cv.empty ? null : cv;
    }

    // Rows for the inline list, remembered while only the typed name changes.
    variableRows(editor, file, lineIdx) {
      const s = this.settings;
      const cm = editor.cm;
      const nc = cm ? this.noteContext(file, cm.state.doc) : { doc: null, path: file ? file.path : null, nested: false };
      const path = nc.path, line = nc.nested ? Infinity : lineIdx;
      const defs = nc.doc ? this.definitionsOf(nc.doc) : this.scan(editor.getValue());
      const c = this.rowCache;
      if (c && c.version === this.index.version && c.path === path && c.line === line && c.shared === s.sharedVariables && sameDefs(c.defs, defs)) return { rows: c.rows, nested: nc.nested };
      const rows = createVars({ index: this.index, localPath: path, localDefs: defs, useOthers: s.sharedVariables, fromLine: line }).list();
      this.rowCache = { version: this.index.version, path, line, shared: s.sharedVariables, defs, rows };
      return { rows, nested: nc.nested };
    }

    variableNote() {
      const ws = this.app.workspace;
      const latest = ws.getMostRecentLeaf()?.view;
      return ws.getActiveViewOfType(obs.MarkdownView) || (latest instanceof obs.MarkdownView ? latest : null);
    }

    // where is what getLeaf takes: false (this tab, unless it is pinned), "tab", "split" or "window".
    async openVariable(row, where = false) {
      const file = this.app.vault.getAbstractFileByPath(row.path);
      if (!(file instanceof TFile)) return;
      const ws = this.app.workspace;
      const leaf = ws.getLeaf(where);
      await leaf.openFile(file, { active: true, eState: { line: row.line } });
      await ws.revealLeaf(leaf);
    }

    insertVariable(row) {
      const editor = this.variableNote()?.editor;
      if (!editor || (editor.cm && inCode(editor.cm.state, editor.cm.state.selection.main.head))) return;
      this.picker.insert({ type: "variable", row }, { editor, start: editor.getCursor("from"), end: editor.getCursor("to"), browsing: true });
      editor.focus();
    }

    // Browser and sidebar share the same rows and use the open note's unsaved text.
    variableEntries(view = this.variableNote()) {
      const s = this.settings;
      const file = view && view.file;
      const defs = !file ? [] : view.editor.cm ? this.definitionsOf(view.editor.cm.state.doc) : this.scan(view.editor.getValue());
      return createVars({
        index: this.index, localPath: file ? file.path : null, localDefs: defs, useOthers: s.sharedVariables, fromLine: Infinity,
      }).entries();
    }

    tableAt(editor) {
      return findTable((n) => editor.getLine(n), editor.lineCount(), editor.getCursor().line);
    }

    applyStyle() {
      const s = this.settings;
      const b = document.body.style;
      const hue = hueOf(s.variableColor);
      this.hues = variableHues(hue ?? DEFAULT_HUE);
      b.setProperty("--math-inline-hue", hue ?? DEFAULT_HUE);
      if (hue == null) b.setProperty("--math-inline-chroma", "0"); // a gray pick stays gray
      else b.removeProperty("--math-inline-chroma");
      const color = { muted: "var(--text-muted)", accent: "var(--text-accent)", custom: s.ghostCustomColor }[s.ghostColor];
      if (color) b.setProperty("--math-inline-ghost-color", color);
      else b.removeProperty("--math-inline-ghost-color"); // faint = theme default, overridable
      b.setProperty("--math-inline-ghost-font-style", s.ghostItalic ? "italic" : "normal");
    }

    rebuildKeymap() {
      this.keyExt.length = 0;
      if (this.settings.acceptKey !== "None") {
        this.keyExt.push(Prec.highest(keymap.of([{
          key: this.settings.acceptKey,
          run: (view) => {
            const p = view.plugin(this.ghost);
            return p && p.hit && !p.hit.conflict ? accept(view, p.hit) : false;
          },
        }])));
      }
      this.app.workspace.updateOptions();
    }

    async saveSettings() {
      await this.persist();
      this.applyStyle();
      this.rebuildKeymap();
      this.refreshEditors();
    }
  }

  MathInlinePlugin.engine = engine;
  MathInlinePlugin.tables = tables;
  module.exports = MathInlinePlugin;
}

/* nosourcemap */
/* nosourcemap */

/* nosourcemap */