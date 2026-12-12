/**
 * Shared interactive tools for rounding and estimation (JM04).
 *   roundLab   one number, one rule: pick the mark it rounds to, and fill in a table;
 *   sumLab     round each number of a sum, and watch where the total moves;
 *   boundsLab  round every price up or down: "at most" / "at least" against a threshold.
 * Numbers are kept as exact decimals (an integer and a scale), so 0.1 + 0.2 never drifts.
 */

import { C, S, T, H, scene, clear, axis, pin, readout, question, tabs, buttonRow } from "./kit.js";

const MINUS = "\u2212";
const P10 = (n) => 10 ** n;
const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th"];
const AMBER_TEXT = "#b46d00";

/* ---------- exact decimals ---------- */

/** "−10108.164" → { m: -10108164, s: 3 }: the value is m / 10^s. */
export function dec(text) {
  const str = String(text).replace(/\s/g, "");
  const neg = /^[-\u2212]/.test(str);
  const [whole, frac = ""] = str.replace(/^[-\u2212]/, "").split(".");
  return { m: (neg ? -1 : 1) * Number(whole + frac), s: frac.length };
}

/** m / 10^s written with `dp` decimals: "25 380", "−902.0", "0.00160". */
export function show(m, s = 0, dp = s, { tex = false } = {}) {
  const abs = Math.abs(m);
  const whole = String(Math.floor(abs / P10(s)));
  const frac = (s ? String(abs % P10(s)).padStart(s, "0") : "").slice(0, dp).padEnd(dp, "0");
  const grouped = whole.length > 4 ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, tex ? "\\," : "\u202f") : whole;
  return `${m < 0 ? (tex ? "-" : MINUS) : ""}${grouped}${dp ? `.${frac}` : ""}`;
}

/** The same value without trailing zeros: 18100 / 10^2 → "181". */
export function plain(m, s = 0, opts) {
  let dp = s;
  while (dp > 0 && Math.abs(m) % P10(s - dp + 1) === 0) dp--;
  return show(m, s, dp, opts);
}

const signed = (m, s) => `${m < 0 ? MINUS : "+"}${plain(Math.abs(m), s)}`;

/** Digit of d at the place 10^p (0 beyond the written decimals). */
function digitAt(d, p) {
  if (p < -d.s) return 0;
  return Math.floor(Math.abs(d.m) / P10(p + d.s)) % 10;
}

/** Place (power of ten) of the first significant figure. */
export function firstPlace(d) {
  return String(Math.abs(d.m)).length - 1 - d.s;
}

/** Place of the n-th significant figure. */
export function sfPlace(d, n) {
  return firstPlace(d) - n + 1;
}

/**
 * Rounds d to the place 10^e. Everything comes back at the scale S:
 * the value v, the marks below and above it, and the one the rule picks.
 */
export function roundTo(d, e, mode) {
  const scale = Math.max(d.s, -e, 0);
  const v = d.m * P10(scale - d.s);
  const U = P10(e + scale);
  const lower = Math.floor(v / U) * U;
  const exact = lower === v;
  const upper = exact ? v : lower + U;
  // Rounding off: exactly halfway goes away from zero (2.5 → 3, −2.5 → −3).
  const twice = (v - lower) * 2;
  const offUp = twice > U || (twice === U && v >= 0);
  const pick = mode === "up" ? upper : mode === "down" ? lower : offUp ? upper : lower;
  return { S: scale, v, U, lower, upper, exact, pick, dp: Math.max(0, -e) };
}

function placeName(e) {
  if (e >= 0) return `${["ones", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands"][e]} digit`;
  return `${ORD[-e]} decimal place`;
}

/* ---------- digit boxes ---------- */

/**
 * The number as one box per digit. The digit being rounded to is blue, the one
 * that decides a round-off is amber, and the digits that are dropped are grey.
 */
export function digitRow(svg, { d, e, mode, cx, y, label, sfFrom }) {
  const hi = Math.max(firstPlace(d), 0, e);
  const lo = Math.min(-d.s, mode === "off" ? e - 1 : e);
  const parts = [];
  if (d.m < 0) parts.push({ ch: MINUS, w: 16 });
  for (let p = hi; p >= lo; p--) {
    if (p === -1) parts.push({ ch: ".", w: 8 });
    parts.push({ ch: String(digitAt(d, p)), w: 30, p });
  }
  const gap = 4;
  const total = parts.reduce((s, part) => s + part.w, 0) + gap * (parts.length - 1);
  let x = cx - total / 2;
  let hereX = null;
  let decideX = null;
  let sfX = null;
  for (const part of parts) {
    if (part.p == null) {
      T(svg, x + part.w / 2, y + 27, part.ch, { "text-anchor": "middle", "font-size": 22, "font-weight": 700, fill: C.line });
    } else {
      const here = part.p === e;
      const decide = mode === "off" && part.p === e - 1;
      const dropped = part.p < e && !decide;
      const padded = part.p < -d.s;
      S("rect", {
        x, y, width: part.w, height: 38, rx: 6,
        fill: here ? C.blueSoft : decide ? C.amberSoft : dropped ? "#f3f1ec" : "#fff",
        stroke: here ? C.blue : decide ? C.amber : dropped ? "#c9c4b8" : "#999",
        "stroke-width": here || decide ? 2.4 : 1.2,
        "stroke-dasharray": padded ? "4 3" : null,
      }, svg);
      T(svg, x + part.w / 2, y + 27, part.ch, {
        "text-anchor": "middle", "font-size": 22, "font-weight": 700,
        fill: here ? C.blue : decide ? AMBER_TEXT : dropped ? C.grey : C.line,
      });
      if (here) hereX = x;
      if (decide) decideX = x;
      if (sfFrom != null && part.p === sfFrom) sfX = x;
    }
    x += part.w + gap;
  }
  if (sfX != null && hereX != null) {
    S("line", { x1: sfX + 2, y1: y + 43, x2: hereX + 28, y2: y + 43, stroke: C.blue, "stroke-width": 2.2, "stroke-linecap": "round" }, svg);
  }
  // The place name sits above its box and "decides" below, so the two never meet.
  if (hereX != null) T(svg, hereX + 30, y - 7, label, { "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: C.blue });
  if (decideX != null) T(svg, decideX + 15, y + 55, "decides", { "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: AMBER_TEXT });
  return { left: cx - total / 2, right: cx + total / 2 };
}

/* ---------- roundLab ---------- */

/**
 * cfg: { question, lets, corner, numbers: ["57.46", …],
 *        methods: [{ head, mode: "off" | "up" | "down", kind: "place" | "sf", n }] }
 * For kind "place", n is the power of ten (1 = tens, −1 = 1 d.p.); for "sf" it is the count.
 */
export function roundLab(root, cfg) {
  const nums = cfg.numbers.map((text) => dec(text));
  const M = cfg.methods;
  const done = nums.map(() => M.map(() => false));
  let r = 0;
  let c = 0;
  let picked = null;
  const svg = scene(640, 222);
  const out = readout();
  const cells = nums.map((d, i) => M.map((m, j) => H("button", { type: "button", onclick: () => { r = i; c = j; picked = null; draw(); } })));
  const grid = H("table", { class: "g-grid" }, [
    H("thead", {}, [H("tr", {}, [H("th", {}, [cfg.corner || "Number"]), ...M.map((m) => H("th", {}, [m.head]))])]),
    H("tbody", {}, nums.map((d, i) => H("tr", {}, [H("th", {}, [show(d.m, d.s)]), ...cells[i].map((b) => H("td", {}, [b]))]))),
  ]);
  const pickRow = H("div", { class: "g-pick" });
  root.append(
    question(cfg.question, cfg.lets),
    grid,
    svg,
    pickRow,
    out.el,
    buttonRow([
      ["Next blank", next],
      ["Show this answer", () => { done[r][c] = true; draw(); }],
      [nums.length > 1 ? "Fill in the whole table" : "Show all three", () => { done.forEach((row) => row.fill(true)); draw(); }],
      ["Start again", () => { done.forEach((row) => row.fill(false)); picked = null; draw(); }],
    ]),
  );

  function facts(i, j) {
    const d = nums[i];
    const m = M[j];
    const e = m.kind === "sf" ? sfPlace(d, m.n) : m.n;
    const R = roundTo(d, e, m.mode);
    const A = R.exact ? R.v - R.U : R.lower;
    const B = R.exact ? R.v + R.U : R.upper;
    const options = R.exact ? (m.mode === "down" ? [A, R.v] : [R.v, B]) : [R.lower, R.upper];
    return { d, m, e, R, A, B, options, txt: (x) => show(x, R.S, R.dp), name: show(d.m, d.s) };
  }

  function next() {
    const total = nums.length * M.length;
    const at = r * M.length + c;
    for (let k = 1; k <= total; k++) {
      const n = (at + k) % total;
      const i = Math.floor(n / M.length);
      const j = n % M.length;
      if (!done[i][j]) { r = i; c = j; picked = null; break; }
    }
    draw();
  }

  function choose(x) {
    picked = x;
    if (x === facts(r, c).R.pick) done[r][c] = true;
    draw();
  }

  /** Why the number goes where it goes; `reveal` names the answer. */
  function reason(F, reveal) {
    const { d, m, e, R, name } = F;
    if (R.exact) return `${name} is already exact to this place, so it stays ${F.txt(R.v)}.`;
    if (m.mode === "up") {
      return `Round up: take the mark above ${name}, whatever the digits after it are.${reveal ? ` That is ${F.txt(R.pick)}.` : ""}${d.m < 0 ? " For a negative number, the mark above is the one nearer to zero." : ""}`;
    }
    if (m.mode === "down") {
      return `Round down: take the mark below ${name}, whatever the digits after it are.${reveal ? ` That is ${F.txt(R.pick)}.` : ""}${d.m < 0 ? " For a negative number, the mark below is the one further from zero." : ""}`;
    }
    const digit = digitAt(d, e - 1);
    const size = digit >= 5 ? "5 or more" : "less than 5";
    const other = R.pick === R.lower ? R.upper : R.lower;
    return reveal
      ? `The next digit is ${digit} (${size}), so ${name} is nearer to ${F.txt(R.pick)} than to ${F.txt(other)}.`
      : `Look at the next digit, ${digit}. Is ${name} before or past the halfway mark?`;
  }

  function draw() {
    const F = facts(r, c);
    const { d, m, e, R, A, B } = F;
    const solved = done[r][c];
    cells.forEach((row, i) => row.forEach((b, j) => {
      const f = facts(i, j);
      b.textContent = done[i][j] ? f.txt(f.R.pick) : "?";
      b.className = `${done[i][j] ? "ok" : ""} ${i === r && j === c ? "on" : ""}`.trim();
    }));
    pickRow.replaceChildren(...F.options.map((x) => {
      const b = H("button", { type: "button", onclick: () => choose(x) }, [F.txt(x)]);
      if (solved && x === R.pick) b.className = "ok";
      else if (!solved && picked === x) b.className = "bad";
      return b;
    }));

    clear(svg);
    digitRow(svg, {
      d, e, mode: m.mode, cx: 320, y: 24,
      label: m.kind === "sf" ? `${ORD[m.n]} sig. fig.` : placeName(e),
      sfFrom: m.kind === "sf" ? firstPlace(d) : null,
    });

    // The two marks on either side of the number, ten steps apart.
    const x0 = 80;
    const x1 = 560;
    const y = 150;
    const X = (v) => x0 + ((v - A) / (B - A)) * (x1 - x0);
    S("line", { x1: x0, y1: y, x2: x1, y2: y, stroke: C.line, "stroke-width": 1.6 }, svg);
    for (let k = 0; k <= 10; k++) {
      const px = x0 + (k / 10) * (x1 - x0);
      const big = k === 0 || k === 10 || (R.exact && k === 5);
      S("line", { x1: px, y1: y - (big ? 9 : 5), x2: px, y2: y + (big ? 9 : 5), stroke: C.line, "stroke-width": big ? 1.8 : 1 }, svg);
    }
    const mark = (val) => {
      const px = X(val);
      const label = F.txt(val);
      const win = solved && val === R.pick;
      if (win) {
        const w = label.length * 8.4 + 18;
        S("rect", { x: px - w / 2, y: y + 13, width: w, height: 22, rx: 11, fill: C.green }, svg);
      }
      T(svg, px, y + 29, label, { "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: win ? "#fff" : C.line });
    };
    mark(A);
    mark(B);
    if (R.exact) mark(R.v);
    if (m.mode === "off" && !R.exact) {
      const mid = (x0 + x1) / 2;
      S("line", { x1: mid, y1: y - 30, x2: mid, y2: y + 10, stroke: C.amber, "stroke-width": 2.2, "stroke-dasharray": "5 3" }, svg);
      T(svg, mid, y + 29, `halfway ${show((R.lower + R.upper) * 5, R.S + 1, Math.max(0, 1 - e))}`, { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: AMBER_TEXT });
    }
    if (solved) {
      const px = X(R.v);
      const tx = X(R.pick);
      if (Math.abs(tx - px) > 2) {
        const dir = tx > px ? 1 : -1;
        S("line", { x1: px, y1: y, x2: tx - dir * 11, y2: y, stroke: C.green, "stroke-width": 5, "stroke-linecap": "round" }, svg);
        S("path", { d: `M${tx},${y} L${tx - dir * 13},${y - 7} L${tx - dir * 13},${y + 7} z`, fill: C.green }, svg);
      }
    }
    pin(svg, X(R.v), y, C.ink, F.name);
    T(svg, 320, y + 58, {
      off: "Round off: go to the nearer mark. The next digit tells you which one is nearer.",
      up: "Round up: go to the mark on the right, the greater value.",
      down: "Round down: go to the mark on the left, the smaller value.",
    }[m.mode], { "text-anchor": "middle", "font-size": 12, fill: "#555" });

    const lhs = show(d.m, d.s, d.s, { tex: true });
    const rel = R.exact ? "=" : "\\approx";
    if (solved) {
      out.set(`${lhs} ${rel} \\underline{\\underline{${show(R.pick, R.S, R.dp, { tex: true })}}}`, true, reason(F, true), { yes: "correct" });
    } else if (picked != null) {
      out.set(`${lhs} ${rel}\\ ?`, false, `Not ${F.txt(picked)}. ${reason(F, false)}`, { no: "try the other mark" });
    } else {
      out.set(`${lhs} ${rel}\\ ?`, null, `${m.head}: which mark does ${F.name} go to? Tap one of the two values.`);
    }
  }
  draw();
}

/* ---------- sumLab ---------- */

/**
 * cfg: { question, lets, terms: ["75.6", …], e, axis: { min, max, step, every, dp },
 *        head, after: { div, unit, what } }
 * `e` is the power of ten the numbers are rounded off to; `after` turns the total into an average.
 */
export function sumLab(root, cfg) {
  const terms = cfg.terms.map((text) => dec(text));
  const scale = Math.max(...terms.map((d) => d.s), -cfg.e, 0);
  const rows = terms.map((d) => {
    const R = roundTo(d, cfg.e, "off");
    const k = P10(scale - R.S);
    return { d, exact: R.v * k, lower: R.lower * k, upper: R.upper * k, pick: R.pick * k, isExact: R.exact, dp: R.dp };
  });
  const on = rows.map(() => false);
  const rowH = 34;
  const y0 = 34;
  const lineY = y0 + rows.length * rowH + 78;
  const svg = scene(640, lineY + 60);
  const out = readout();
  root.append(
    question(cfg.question, cfg.lets),
    svg,
    out.el,
    buttonRow([
      ["Round off all", () => { on.fill(true); draw(); }],
      ["Start again", () => { on.fill(false); draw(); }],
    ]),
  );
  const rnd = (m) => show(m, scale, rows[0].dp);

  function draw() {
    clear(svg);
    T(svg, 20, 20, cfg.head || "number", { "font-size": 11, fill: "#666" });
    T(svg, 296, 20, "lies between", { "text-anchor": "middle", "font-size": 11, fill: "#666" });
    T(svg, 532, 20, "rounded off", { "text-anchor": "middle", "font-size": 11, fill: "#666" });
    T(svg, 604, 20, "change", { "text-anchor": "middle", "font-size": 11, fill: "#666" });
    rows.forEach((row, i) => {
      const cy = y0 + i * rowH + 15;
      const g = S("g", { style: "cursor:pointer" }, svg);
      g.addEventListener("click", () => { on[i] = !on[i]; draw(); });
      S("rect", { x: 8, y: cy - 15, width: 624, height: 30, rx: 8, fill: on[i] ? "#fff" : "transparent", stroke: on[i] ? "#e4dccd" : "none" }, g);
      const up = row.pick > row.exact;
      const color = row.pick === row.exact ? C.green : up ? C.pink : C.blue;
      T(g, 20, cy + 5, plain(row.d.m, row.d.s), { "font-size": 15, "font-weight": 700, fill: C.line });
      const a = 186;
      const b = 406;
      const lo = row.isExact ? row.exact : row.lower;
      const hi = row.isExact ? row.exact : row.upper;
      const f = row.isExact ? 0.5 : (row.exact - row.lower) / (row.upper - row.lower);
      const px = a + f * (b - a);
      S("line", { x1: a, y1: cy, x2: b, y2: cy, stroke: "#777", "stroke-width": 1.3 }, g);
      [a, b].forEach((x) => S("line", { x1: x, y1: cy - 6, x2: x, y2: cy + 6, stroke: "#777", "stroke-width": 1.5 }, g));
      S("line", { x1: (a + b) / 2, y1: cy - 5, x2: (a + b) / 2, y2: cy + 5, stroke: C.amber, "stroke-width": 2 }, g);
      const goLo = on[i] && row.pick === lo;
      const goHi = on[i] && row.pick === hi && !goLo;
      T(g, a - 10, cy + 4, rnd(lo), { "text-anchor": "end", "font-size": 12, "font-weight": goLo ? 700 : 400, fill: goLo ? color : "#555" });
      T(g, b + 10, cy + 4, rnd(hi), { "text-anchor": "start", "font-size": 12, "font-weight": goHi ? 700 : 400, fill: goHi ? color : "#555" });
      if (on[i] && !row.isExact) {
        const tx = goLo ? a : b;
        const dir = tx > px ? 1 : -1;
        S("line", { x1: px, y1: cy, x2: tx - dir * 8, y2: cy, stroke: color, "stroke-width": 4, "stroke-linecap": "round" }, g);
        S("path", { d: `M${tx},${cy} L${tx - dir * 10},${cy - 5.5} L${tx - dir * 10},${cy + 5.5} z`, fill: color }, g);
      }
      S("circle", { cx: px, cy, r: 4.4, fill: C.ink, stroke: "#fff", "stroke-width": 1.4 }, g);
      S("rect", { x: 498, y: cy - 12, width: 68, height: 24, rx: 6, fill: on[i] ? `${color}22` : "#fff", stroke: on[i] ? color : "#b9b3a6", "stroke-width": 1.2, "stroke-dasharray": on[i] ? null : "4 3" }, g);
      T(g, 532, cy + 5, on[i] ? rnd(row.pick) : "tap", { "text-anchor": "middle", "font-size": on[i] ? 14 : 12, "font-weight": on[i] ? 700 : 400, fill: on[i] ? color : C.grey });
      if (on[i]) T(g, 604, cy + 4, row.pick === row.exact ? "0" : signed(row.pick - row.exact, scale), { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: color });
    });

    // Where the total moves: the ups push it right, the downs pull it back.
    const exact = rows.reduce((s, row) => s + row.exact, 0);
    const ups = rows.reduce((s, row, i) => s + (on[i] && row.pick > row.exact ? row.pick - row.exact : 0), 0);
    const downs = rows.reduce((s, row, i) => s + (on[i] && row.pick < row.exact ? row.exact - row.pick : 0), 0);
    const now = exact + ups - downs;
    const count = on.filter(Boolean).length;
    const all = count === rows.length;
    const A = cfg.axis;
    const X0 = axis(svg, { x: 40, y: lineY, w: 560, min: A.min, max: A.max, step: A.step, every: A.every, label: (v) => v.toFixed(A.dp ?? 0) });
    const X = (m) => X0(m / P10(scale));
    T(svg, 40, lineY - 62, "The total:", { "font-size": 12, fill: "#666" });
    if (ups) {
      S("line", { x1: X(exact), y1: lineY - 12, x2: X(exact + ups), y2: lineY - 12, stroke: C.pink, "stroke-width": 6, "stroke-linecap": "round" }, svg);
      T(svg, 108, lineY - 62, `ups ${signed(ups, scale)}`, { "font-size": 12, "font-weight": 700, fill: C.pink });
    }
    if (downs) {
      S("line", { x1: X(exact + ups), y1: lineY - 24, x2: X(now), y2: lineY - 24, stroke: C.blue, "stroke-width": 6, "stroke-linecap": "round" }, svg);
      T(svg, 208, lineY - 62, `downs ${signed(-downs, scale)}`, { "font-size": 12, "font-weight": 700, fill: C.blue });
    }
    pin(svg, X(exact), lineY, C.grey, `exact ${plain(exact, scale)}`, { up: false });
    if (count) pin(svg, X(now), lineY, all ? C.green : C.ink, `${all ? "estimate" : "now"} ${plain(now, scale)}`);

    const parts = rows.map((row, i) => (on[i] ? show(row.pick, scale, row.dp, { tex: true }) : plain(row.d.m, row.d.s, { tex: true })));
    const sumTex = parts.join(" + ");
    const nowTex = plain(now, scale, { tex: true });
    const what = cfg.after?.what || "total";
    let latex = `${sumTex} = ${nowTex}`;
    let estText = plain(now, scale);
    let exactText = plain(exact, scale);
    if (cfg.after) {
      const avg = (m) => String(Number((m / P10(scale) / cfg.after.div).toFixed(4)));
      estText = `${avg(now)} ${cfg.after.unit}`;
      exactText = `${avg(exact)} ${cfg.after.unit}`;
      latex = `\\dfrac{${sumTex}}{${cfg.after.div}} = ${avg(now)}\\text{ ${cfg.after.unit}}`;
    }
    let caption = `Tap a number to round it off to ${cfg.unitName}. Tap it again to put it back.`;
    if (all) {
      const gap = now - exact;
      const where = gap === 0 ? "exactly the same" : `only ${plain(Math.abs(gap), scale)} ${gap > 0 ? "above" : "below"} the exact total`;
      caption = cfg.after
        ? `Estimated ${what}: ${estText}. The exact ${what} is ${exactText}. The ups (${signed(ups, scale)}) and the downs (${signed(-downs, scale)}) nearly cancel.`
        : `The estimate is ${estText}. The exact total is ${exactText}. The ups (${signed(ups, scale)}) and the downs (${signed(-downs, scale)}) pull in opposite ways, so the estimate is ${where}.`;
    } else if (count) {
      caption = `${count} of ${rows.length} rounded. Each rounding moves the total a little: up in pink, down in blue.`;
    }
    out.set(latex, all ? true : null, caption, { yes: "the estimate" });
  }
  draw();
}

/* ---------- boundsLine ---------- */

/**
 * The number line of an "at most / at least" question, drawn over an axis at
 * height y. From the axis up, each on a row of its own so that nothing is drawn
 * over a label: the coloured zones, their names just above them, where the real
 * value can be (an arrow for one bound, a closed interval for two), and the value
 * of each limit on top of its dashed line.
 */
export function boundsLine(svg, X, y, { min, max, zones, limit, up, down, lo, hi, money }) {
  const W = svg.viewBox.baseVal.width || 640;
  const cuts = [];
  const clampX = (v) => Math.max(X(min) - 4, Math.min(X(max) + 4, X(v)));
  // The stems that rise from the axis to the interval; a zone name steps aside for them.
  const stems = [down ? clampX(lo) : null, up ? clampX(hi) : null].filter((v) => v != null);
  zones.forEach((z) => {
    S("rect", { x: X(z.from), y: y - 11, width: X(z.to) - X(z.from), height: 9, rx: 3, fill: z.good ? C.green : C.red, opacity: z.good ? 0.4 : 0.18 }, svg);
    // The name sits just above its zone: centred, kept off the dashed lines at its
    // ends, and moved along when a stem would run through it.
    const half = z.label.length * 3.5;
    const a = X(z.from) + (z.from > min ? 7 : 2) + half;
    const b = X(z.to) - (z.to < max ? 7 : 2) - half;
    const mid = (X(z.from) + X(z.to)) / 2;
    let at = a <= b ? Math.max(a, Math.min(b, mid)) : mid;
    const struck = (c) => stems.some((sx) => sx > c - half - 6 && sx < c + half + 6);
    if (struck(at) && a <= b) {
      const spots = [];
      for (let d = 6; d <= b - a; d += 6) spots.push(at - d, at + d);
      at = spots.find((c) => c >= a && c <= b && !struck(c)) ?? at;
    }
    T(svg, at, y - 20, z.label, { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: z.good ? C.green : C.grey });
    if (z.from > min) {
      cuts.push(X(z.from));
      S("line", { x1: X(z.from), y1: y + 8, x2: X(z.from), y2: y - 71, stroke: C.amber, "stroke-width": 2.2, "stroke-dasharray": "6 4" }, svg);
      T(svg, X(z.from), y - 76, limit(z), { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: AMBER_TEXT });
    }
  });

  const top = y - 44;
  const stem = (v, color) => {
    S("line", { x1: clampX(v), y1: y, x2: clampX(v), y2: top, stroke: color, "stroke-width": 1.8 }, svg);
    S("circle", { cx: clampX(v), cy: top, r: 5.5, fill: color }, svg);
  };
  const arrow = (v, dir, color) => {
    const end = dir > 0 ? X(max) + 4 : X(min) - 4;
    S("line", { x1: clampX(v), y1: top, x2: end, y2: top, stroke: color, "stroke-width": 2.6 }, svg);
    S("path", { d: `M${end + dir * 9},${top} L${end - dir * 2},${top - 5.5} L${end - dir * 2},${top + 5.5} z`, fill: color }, svg);
  };
  // A bound's label goes beside its end, outside the interval. Where a dashed line,
  // the frame or the other label is in the way, it goes above its end instead.
  const taken = [];
  const tag = (v, text, color, side) => {
    const w = text.length * 6.9;
    const x0 = clampX(v);
    const tries = [
      { x: x0 + side * 10, row: top + 4, dir: side },
      { x: x0 - side * 4, row: top - 11, dir: -side },
      { x: x0 + side * 4, row: top - 11, dir: side },
    ].map((c) => ({ ...c, a: c.dir < 0 ? c.x - w : c.x, b: c.dir < 0 ? c.x : c.x + w }));
    const free = (c) => c.a >= 6 && c.b <= W - 6
      && !cuts.some((cx) => cx > c.a - 6 && cx < c.b + 6)
      && !taken.some((t) => t.row === c.row && c.a < t.b + 8 && t.a < c.b + 8);
    const c = tries.find(free) || tries[1];
    taken.push(c);
    T(svg, c.x, c.row, text, { "text-anchor": c.dir < 0 ? "end" : "start", "font-size": 12, "font-weight": 700, fill: color });
  };
  if (up && down) S("line", { x1: clampX(lo), y1: top, x2: clampX(hi), y2: top, stroke: C.ink, "stroke-width": 2.6 }, svg);
  else if (up) arrow(hi, -1, C.pink);
  else if (down) arrow(lo, 1, C.blue);
  if (down) { stem(lo, C.blue); tag(lo, `at least ${money(lo)}`, C.blue, -1); }
  if (up) { stem(hi, C.pink); tag(hi, `at most ${money(hi)}`, C.pink, 1); }
}

/* ---------- boundsLab ---------- */

/**
 * cfg: { question, lets, items: [{ name, price: "2.6", n }], e, altE, cur, what,
 *        itemHead, priceHead, unitName(e), real, axis: { min, max, step, every },
 *        start: { up, down }, quick: [[label, { part, up, down }]],
 *        parts: [{ tab, limit, kind: "atMost" | "atLeast", strict, limitTag, yes, no,
 *                  zones: [{ from, to, label, good }] }] }
 * "atMost": the claim is that the real total stays within the limit (money is enough).
 * "atLeast": the claim is that the real total reaches the limit (a discount is earned).
 */
export function boundsLab(root, cfg) {
  const items = cfg.items.map((it) => ({ ...it, d: dec(it.price), n: it.n ?? 1 }));
  const many = items.some((it) => it.n > 1);
  const cur = cfg.cur ?? "$";
  const texCur = cur === "$" ? "\\$" : cur;
  const what = cfg.what || "total";
  const unitName = cfg.unitName || ((e) => `nearest ${cur}${P10(e)}`);
  const money = (v) => `${cur}${show(v)}`;
  let part = 0;
  let e = cfg.e;
  // Nothing is chosen until the pupil taps Round up / Round down (or a quick button).
  let up = false;
  let down = false;
  let showReal = false;
  const svg = scene(640, 300);
  const out = readout();
  const partTabs = cfg.parts.length > 1 ? tabs(cfg.parts.map((p) => p.tab), (i) => { part = i; draw(); }) : null;
  const upBtn = H("button", { type: "button", onclick: () => { up = !up; draw(); } }, ["Round up: at most"]);
  const downBtn = H("button", { type: "button", onclick: () => { down = !down; draw(); } }, ["Round down: at least"]);
  const unitBtn = cfg.altE == null ? null : H("button", { type: "button", onclick: () => { e = e === cfg.e ? cfg.altE : cfg.e; draw(); } });
  const realBtn = H("button", { type: "button", onclick: () => { showReal = !showReal; draw(); } });
  const quick = (cfg.quick || []).map(([label, st]) => [label, () => {
    if (st.part != null) part = st.part;
    up = !!st.up;
    down = !!st.down;
    e = cfg.e;
    draw();
  }]);
  root.append(...[
    question(cfg.question, cfg.lets),
    partTabs,
    H("div", { class: "g-tabs" }, [upBtn, downBtn]),
    svg,
    out.el,
    quick.length ? buttonRow(quick) : null,
    H("div", { class: "g-btns" }, [unitBtn, realBtn]),
  ].filter(Boolean));

  function draw() {
    const P = cfg.parts[part];
    if (partTabs) [...partTabs.children].forEach((b, i) => b.classList.toggle("on", i === part));
    upBtn.classList.toggle("on", up);
    downBtn.classList.toggle("on", down);
    if (unitBtn) unitBtn.textContent = e === cfg.e ? `Try rounding to the ${unitName(cfg.altE)}` : `Back to the ${unitName(cfg.e)}`;
    realBtn.textContent = showReal ? `Hide the real ${what}` : `Show the real ${what}`;
    clear(svg);

    const whole = (R, v) => v / P10(R.S);
    const ups = items.map((it) => { const R = roundTo(it.d, e, "up"); return whole(R, R.pick); });
    const downs = items.map((it) => { const R = roundTo(it.d, e, "down"); return whole(R, R.pick); });
    const moved = items.every((it) => !roundTo(it.d, e, "up").exact);
    const hi = items.reduce((s, it, i) => s + ups[i] * it.n, 0);
    const lo = items.reduce((s, it, i) => s + downs[i] * it.n, 0);

    // The items: the printed value, then each value rounded up and down.
    // The pink and blue boxes (and their row labels) toggle the same choices as the tabs.
    const colW = 480 / items.length;
    const boxW = Math.min(colW - 12, 112);
    T(svg, 20, 24, cfg.itemHead || "Item", { "font-size": 12, fill: "#666" });
    T(svg, 20, 48, cfg.priceHead || (many ? "Price × quantity" : "Price"), { "font-size": 12, fill: "#666" });
    const rowLabel = (y, text, color, on, toggle) => {
      const g = S("g", { style: "cursor:pointer" }, svg);
      g.addEventListener("click", () => { toggle(); draw(); });
      T(g, 20, y, text, { "font-size": 12, "font-weight": 700, fill: color, opacity: on ? 1 : 0.45 });
    };
    rowLabel(74, "Round up", C.pink, up, () => { up = !up; });
    rowLabel(100, "Round down", C.blue, down, () => { down = !down; });
    const times = (v, n) => (many ? `${cur}${v} × ${n}` : `${cur}${v}`);
    items.forEach((it, i) => {
      const x = 150 + colW * (i + 0.5);
      T(svg, x, 24, it.name, { "text-anchor": "middle", "font-size": 12, fill: "#444" });
      T(svg, x, 48, times(it.price, it.n), { "text-anchor": "middle", "font-size": 15, fill: C.line });
      [[ups[i], C.pink, 58, up, () => { up = !up; }], [downs[i], C.blue, 84, down, () => { down = !down; }]].forEach(([v, color, y, shown, toggle]) => {
        const g = S("g", { style: "cursor:pointer", opacity: shown ? 1 : 0.4 }, svg);
        g.addEventListener("click", () => { toggle(); draw(); });
        S("rect", { x: x - boxW / 2, y, width: boxW, height: 22, rx: 6, fill: shown ? `${color}22` : "#fff", stroke: color, "stroke-width": shown ? 2 : 1.2 }, g);
        T(g, x, y + 16, times(v, it.n), { "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: color });
      });
    });

    // Number line of totals, cut at the value the question asks about.
    const { min, max } = cfg.axis;
    const y = 238;
    const X = axis(svg, { x: 40, y, w: 560, min, max, step: cfg.axis.step, every: cfg.axis.every, label: (v) => show(v) });
    boundsLine(svg, X, y, { min, max, zones: P.zones, limit: (z) => P.limitTag || money(z.from), up, down, lo, hi, money });
    if (showReal) pin(svg, X(Number(cfg.real)), y, C.red, `real ${cur}${cfg.real}`, { up: false });

    const sumOf = (vals) => {
      const body = items.map((it, i) => (many ? `${vals[i]} \\times ${it.n}` : `${vals[i]}`)).join(" + ");
      return cur ? `${texCur}(${body})` : body;
    };
    const tm = (v) => `${texCur}${show(v, 0, 0, { tex: true })}`;
    let latex = "\\text{no estimate yet}";
    if (up && down) latex = `${tm(lo)} \\le \\text{real ${what}} \\le ${tm(hi)}`;
    else if (up) latex = `\\text{real ${what}} \\le ${sumOf(ups)} = ${tm(hi)}`;
    else if (down) latex = `\\text{real ${what}} \\ge ${sumOf(downs)} = ${tm(lo)}`;

    const L = P.limit;
    const rough = e === cfg.e ? "" : ` Rounding to the ${unitName(e)} is too rough.`;
    let sure = false;
    let caption = "Choose a way of rounding above.";
    if (P.kind === "atMost") {
      if (up && (hi < L || (hi === L && (!P.strict || moved)))) {
        sure = true;
        caption = hi === L && P.strict
          ? `Every number was made bigger, so the real ${what} is smaller than the estimate ${money(hi)}. So ${P.yes}.`
          : `The real ${what} is at most ${money(hi)}, and ${money(hi)} ${hi < L ? "<" : "="} ${money(L)}. So ${P.yes}.`;
      } else if (down && lo > L) {
        sure = true;
        caption = `The real ${what} is at least ${money(lo)}, and ${money(lo)} > ${money(L)}. So ${P.no}.`;
      } else if (up && down) {
        caption = `Between ${money(lo)} and ${money(hi)} the real ${what} could be on either side of ${money(L)}.${rough}`;
      } else if (up) {
        caption = `The real ${what} is at most ${money(hi)}, which is ${hi > L ? "above" : "not below"} ${money(L)}, so this estimate cannot settle it. Round down to find the least it can be.${rough}`;
      } else if (down) {
        caption = `The real ${what} is at least ${money(lo)}, but it could still be more than ${money(L)}. Rounding down cannot show that ${P.yes}.`;
      }
    } else {
      if (down && (lo > L || (lo === L && !P.strict))) {
        sure = true;
        caption = `The real ${what} is at least ${money(lo)}, and ${money(lo)} ${lo > L ? ">" : "="} ${money(L)}. So ${P.yes}.`;
      } else if (up && hi < L) {
        sure = true;
        caption = `The real ${what} is at most ${money(hi)}, and ${money(hi)} < ${money(L)}. So ${P.no}.`;
      } else if (up && down) {
        caption = `Between ${money(lo)} and ${money(hi)} the real ${what} could be on either side of ${money(L)}.${rough}`;
      } else if (down) {
        caption = `The real ${what} is at least ${money(lo)}, which is ${lo < L ? "below" : "not above"} ${money(L)}, so this estimate cannot settle it. Round up to find the most it can be.`;
      } else if (up) {
        caption = `The real ${what} is at most ${money(hi)}, but it could still be less than ${money(L)}. Rounding up cannot show that ${P.yes}.${rough}`;
      }
    }
    out.set(latex, up || down ? sure : null, caption, { yes: "you can be sure", no: "cannot be sure" });
  }
  draw();
}
