/**
 * Interactive graphics for S1 JM04 (B).
 * The tools for Q1, Q4, Q11, Q13, Q14 and Q15 (green rhombus) are in rhombus.js.
 *   Q16  which way to round: round up to test "enough money", round down to test "exceeds";
 *   Q20  which digits keep 38AB49 at 380 000 (and 39CDE51 at 4 000 000), with a counting grid;
 *   Q21  Keith's three journeys: round down to test "on time?", round up to find the shortest treatment;
 *   Q22  Peter's tank: round down to test "at least 40 L", then the fastest and slowest emptying.
 * House rules: docs/03-authoring-style.md (question card first, the solution's own letters,
 * green = works, red = fails, amber = the boundary).
 */

import { C, S, T, H, scene, clear, axis, pin, slider, readout, question, tabs, buttonRow } from "../../engine/widgets/kit.js";
import { RHOMBUS, RHOMBUS_TOOLS } from "./rhombus.js";

/** 380049 → "380 049" */
const sp = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const tsp = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
const money = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

/** HKDSE-style one-way set in any colour: a stem, a filled circle and an arrow. */
function oneWay(svg, X, y, at, dir, color, { min, max }) {
  const x0 = X(at);
  const top = y - 26;
  const end = dir === "right" ? X(max) + 6 : X(min) - 6;
  const s = dir === "right" ? 1 : -1;
  S("line", { x1: x0, y1: y, x2: x0, y2: top, stroke: color, "stroke-width": 1.8 }, svg);
  S("line", { x1: x0, y1: top, x2: end, y2: top, stroke: color, "stroke-width": 2.6 }, svg);
  S("path", { d: `M${end + s * 9},${top} L${end - s * 2},${top - 5.5} L${end - s * 2},${top + 5.5} z`, fill: color }, svg);
  S("circle", { cx: x0, cy: top, r: 5.5, fill: color, stroke: color, "stroke-width": 2.2 }, svg);
}

/* ---------- Q16: Mrs Ma's shopping, which way to round ---------- */

const ITEMS = [
  ["sweets", 15.8],
  ["batteries", 14.2],
  ["rice", 38.6],
  ["apples", 30.8],
  ["coke", 8.5],
];
const REAL = 107.9;

const METHODS = {
  up: { label: "Round up", color: C.pink, f: Math.ceil, arrow: "↑" },
  down: { label: "Round down", color: C.blue, f: Math.floor, arrow: "↓" },
  off: { label: "Round off", color: C.grey, f: (v) => Math.floor(v + 0.5), arrow: "≈" },
};

const PARTS = [
  { tab: "(a) Is $120 enough?", limit: 120, need: "le" },
  { tab: "(b) More than $100?", limit: 100, need: "gt" },
];

function q16(root) {
  let part = 0;
  let method = null;
  let showReal = false;
  const svg = scene(640, 300);
  const r = readout();
  const methodRow = H("div", { class: "g-tabs" });
  const methodBtns = Object.entries(METHODS).map(([key, m]) => {
    const b = H("button", { type: "button", onclick: () => { method = method === key ? null : key; draw(); } }, [m.label]);
    methodRow.append(b);
    return [key, b];
  });
  const realBtn = H("button", { type: "button", onclick: () => { showReal = !showReal; draw(); } }, ["Show the real total"]);
  root.append(
    question("Mrs Ma buys sweets $\\$15.8$, batteries $\\$14.2$, rice $\\$38.6$, apples $\\$30.8$ and coke $\\$8.5$.\nRound each price to the nearest dollar. Which way of rounding lets you be sure of the answer?", [
      "Round up: every price goes up, so the real total is at most the estimate.",
      "Round down: every price goes down, so the real total is at least the estimate.",
    ]),
    tabs(PARTS.map((p) => p.tab), (i) => { part = i; draw(); }),
    methodRow,
    svg,
    r.el,
    buttonRow([
      ["Teacher's way for (a): round up", () => { method = "up"; draw(); }],
      ["Teacher's way for (b): round down", () => { method = "down"; draw(); }],
    ]),
    H("div", { class: "g-btns" }, [realBtn]),
  );

  function draw() {
    const P = PARTS[part];
    const M = method ? METHODS[method] : null;
    methodBtns.forEach(([key, b]) => b.classList.toggle("on", key === method));
    realBtn.textContent = showReal ? "Hide the real total" : "Show the real total";
    clear(svg);

    T(svg, 20, 26, "Item", { "font-size": 12, fill: "#666" });
    T(svg, 20, 52, "Price ($)", { "font-size": 12, fill: "#666" });
    if (M) T(svg, 20, 94, M.label, { "font-size": 12, fill: M.color, "font-weight": 700 });
    ITEMS.forEach(([name, v], i) => {
      const x = 150 + i * 98;
      T(svg, x, 26, name, { "text-anchor": "middle", "font-size": 12, fill: "#444" });
      T(svg, x, 52, money(v), { "text-anchor": "middle", "font-size": 15, fill: C.line });
      if (!M) {
        S("rect", { x: x - 22, y: 78, width: 44, height: 22, rx: 6, fill: "#fff", stroke: "#b9b3a6", "stroke-width": 1.2, "stroke-dasharray": "4 3" }, svg);
        T(svg, x, 94, "?", { "text-anchor": "middle", "font-size": 15, fill: C.grey });
        return;
      }
      const rounded = M.f(v);
      T(svg, x, 71, M.arrow, { "text-anchor": "middle", "font-size": 14, fill: M.color });
      S("rect", { x: x - 22, y: 78, width: 44, height: 22, rx: 6, fill: `${M.color}22`, stroke: M.color, "stroke-width": 1.2 }, svg);
      T(svg, x, 94, String(rounded), { "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: M.color });
    });

    // Where the real total can be, on a number line.
    const min = 95;
    const max = 125;
    const y = 222;
    const X = axis(svg, { x: 40, y, w: 560, min, max, step: 1, every: 5 });
    const lx = X(P.limit);
    S("line", { x1: lx, y1: y + 8, x2: lx, y2: 128, stroke: C.amber, "stroke-width": 2.4, "stroke-dasharray": "6 4" }, svg);
    T(svg, lx, 122, P.need === "le" ? "budget $120" : "more than $100?", { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#b46d00" });
    if (showReal) pin(svg, X(REAL), y, C.red, `real $${REAL}`, { up: false });

    if (!M) {
      r.set("\\text{choose a way of rounding}", null, "Tap Round up, Round down or Round off above. Tap the same button again to clear it.");
      return;
    }
    const rounded = ITEMS.map(([, v]) => M.f(v));
    const est = rounded.reduce((s, v) => s + v, 0);
    let sure = false;
    let caption;
    if (method === "off") {
      pin(svg, X(est), y, M.color, `$${est}`);
      T(svg, X(est), y + 62, "← real total could be on either side →", { "text-anchor": "middle", "font-size": 12, fill: C.grey });
      caption = "Rounding off moves some prices up and some down, so the estimate could be above or below the real total. You cannot be sure.";
    } else {
      const up = method === "up";
      oneWay(svg, X, y, est, up ? "left" : "right", M.color, { min, max });
      // The label goes behind the arrow; where the dashed line is in the way, it goes over the arrow.
      const said = up ? `real total ≤ $${est}` : `real total ≥ $${est}`;
      const wide = said.length * 6.9;
      const clear = (side) => {
        const a = side > 0 ? X(est) + 10 : X(est) - 10 - wide;
        return a > 6 && a + wide < 634 && !(lx > a - 6 && lx < a + wide + 6);
      };
      const side = (up ? [1, -1] : [-1, 1]).find(clear) ?? (up ? 1 : -1);
      T(svg, X(est) + side * 10, y - 44, said, { "text-anchor": side > 0 ? "start" : "end", "font-size": 12, fill: M.color, "font-weight": 700 });
      if (P.need === "le") {
        sure = up && est <= P.limit;
        caption = up
          ? `The real total is at most $${est}, and $${est} < $${P.limit}. So $${P.limit} is surely enough.`
          : `The real total is at least $${est}, but it could still be more than $${P.limit}. Rounding down cannot show "enough".`;
      } else {
        sure = !up && est > P.limit;
        caption = up
          ? `The real total is at most $${est}, so it could still be $${P.limit} or less. Rounding up cannot show "exceeds".`
          : `The real total is at least $${est}, and $${est} > $${P.limit}. So the total surely exceeds $${P.limit}.`;
      }
    }

    const rel = est <= P.limit ? "\\le" : ">";
    r.set(`\\text{estimate} = \\$(${rounded.join(" + ")}) = \\$${est}\\ ${rel}\\ \\$${P.limit}`,
      sure, caption, { yes: "you can be sure", no: "cannot be sure" });
  }
  draw();
}

/* ---------- Q20: which digits keep the rounding ---------- */

function q20(root) {
  let part = 0;
  const svg = scene(640, 392);
  const r = readout();
  const holder = H("div");
  const quick = H("div");
  root.append(
    question("(a) $38AB49 = 380\\,000$ (cor. to 2 sig. fig.).  (b) $39CDE51 = 4\\,000\\,000$ (cor. to 2 sig. fig.).  How many numbers are possible?", [
      "Rounding to 2 sig. fig. looks at the 3rd digit: less than 5 → round down, 5 or more → round up.",
    ]),
    tabs(["(a) 38AB49", "(b) 39CDE51"], (i) => { part = i; build(); }),
    holder,
    svg,
    r.el,
    quick,
  );

  let sliders = [];
  function build() {
    holder.replaceChildren();
    const names = part === 0 ? ["A", "B"] : ["C", "D", "E"];
    const start = part === 0 ? [3, 7] : [6, 2, 4];
    sliders = names.map((n, i) => slider({ label: `Digit ${n}`, min: 0, max: 9, step: 1, value: start[i], fmt: (v) => String(v) }));
    sliders.forEach((s) => { s.on(draw); holder.append(s.el); });
    quick.replaceChildren(buttonRow(part === 0
      ? [["Smallest: 380 049", () => setAll([0, 0])], ["Largest: 384 949", () => setAll([4, 9])], ["Just too big: 385 049", () => setAll([5, 0])]]
      : [["Smallest: 3 950 051", () => setAll([5, 0, 0])], ["Largest: 3 999 951", () => setAll([9, 9, 9])], ["Too small: 3 949 951", () => setAll([4, 9, 9])]]));
    draw();
  }
  function setAll(vals) {
    vals.forEach((v, i) => sliders[i].set(v));
  }

  function draw() {
    const d = sliders.map((s) => s.get());
    clear(svg);
    const a = part === 0;
    const digits = a ? ["3", "8", d[0], d[1], "4", "9"] : ["3", "9", d[0], d[1], d[2], "5", "1"];
    const letters = a ? [null, null, "A", "B", null, null] : [null, null, "C", "D", "E", null, null];
    const n = Number(digits.join(""));
    const lo = a ? 380000 : 3900000;
    const hi = a ? 390000 : 4000000;
    const cut = a ? 385000 : 3950000;
    const target = a ? 380000 : 4000000;
    const ok = a ? n < cut : n >= cut;
    const got = ok ? target : a ? 390000 : 3900000;

    // The digits: the first two significant figures, then the deciding 3rd digit.
    const bx = 320 - (digits.length * 46) / 2;
    digits.forEach((ch, i) => {
      const x = bx + i * 46;
      const decide = i === 2;
      S("rect", { x, y: 14, width: 40, height: 46, rx: 7,
        fill: decide ? (ok ? C.greenSoft : C.redSoft) : i < 2 ? C.blueSoft : "#fff",
        stroke: decide ? (ok ? C.green : C.red) : letters[i] ? C.blue : "#999", "stroke-width": decide ? 2.6 : 1.4 }, svg);
      T(svg, x + 20, 46, String(ch), { "text-anchor": "middle", "font-size": 24, "font-weight": 700, fill: letters[i] ? C.blue : C.line });
      if (letters[i]) T(svg, x + 20, 76, letters[i], { "text-anchor": "middle", "font-size": 13, "font-style": "italic", fill: C.blue });
    });
    T(svg, bx - 10, 42, "2 sig. fig.", { "text-anchor": "end", "font-size": 11, fill: "#666" });
    T(svg, bx + 2 * 46 + 20, 92, "3rd digit decides", { "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: ok ? C.green : C.red });

    // Number line: where the number sits, and where it has to sit.
    const y = 162;
    const X = axis(svg, { x: 50, y, w: 540, min: lo, max: hi, step: (hi - lo) / 10, every: 5, label: (v) => sp(v) });
    const keepLo = a ? lo : cut;
    const keepHi = a ? cut : hi;
    const awayLo = a ? cut : lo;
    const awayHi = a ? hi : cut;
    S("rect", { x: X(keepLo), y: y - 11, width: X(keepHi) - X(keepLo), height: 9, fill: C.green, opacity: 0.4, rx: 3 }, svg);
    S("rect", { x: X(awayLo), y: y - 11, width: X(awayHi) - X(awayLo), height: 9, fill: C.red, opacity: 0.2, rx: 3 }, svg);
    S("line", { x1: X(cut), y1: y - 20, x2: X(cut), y2: y + 6, stroke: C.amber, "stroke-width": 2.4, "stroke-dasharray": "5 3" }, svg);
    T(svg, (X(keepLo) + X(keepHi)) / 2, y + 38, `rounds to ${sp(target)}`, { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: C.green });
    T(svg, (X(awayLo) + X(awayHi)) / 2, y + 38, `rounds to ${sp(a ? 390000 : 3900000)}`, { "text-anchor": "middle", "font-size": 12, fill: C.red });
    pin(svg, X(n), y, ok ? C.green : C.red, sp(n));

    // Counting grid: rows = the deciding digit, columns = the next digit.
    const gx = 96;
    const gy = 244;
    const cell = 14;
    const rowName = a ? "A" : "C";
    const colName = a ? "B" : "D";
    T(svg, gx - 30, gy + 5 * cell + 5, rowName, { "text-anchor": "middle", "font-size": 14, "font-style": "italic", fill: C.blue, "font-weight": 700 });
    T(svg, gx + 5 * cell, gy - 17, colName, { "text-anchor": "middle", "font-size": 14, "font-style": "italic", fill: C.blue, "font-weight": 700 });
    for (let i = 0; i < 10; i++) {
      T(svg, gx - 9, gy + i * cell + 10.5, String(i), { "text-anchor": "middle", "font-size": 10, fill: "#666" });
      T(svg, gx + i * cell + cell / 2 - 0.75, gy - 4, String(i), { "text-anchor": "middle", "font-size": 10, fill: "#666" });
      for (let j = 0; j < 10; j++) {
        const good = a ? i <= 4 : i >= 5;
        S("rect", { x: gx + j * cell, y: gy + i * cell, width: cell - 1.5, height: cell - 1.5, rx: 2,
          fill: good ? C.green : C.redSoft, opacity: good ? 0.55 : 1 }, svg);
      }
    }
    S("rect", { x: gx + d[1] * cell - 1.5, y: gy + d[0] * cell - 1.5, width: cell + 1.5, height: cell + 1.5, rx: 3, fill: "none", stroke: C.ink, "stroke-width": 2.2 }, svg);
    const lines = a
      ? ["A: 0, 1, 2, 3, 4  →  5 choices", "B: 0 to 9  →  10 choices", "possible numbers: 5 × 10 = 50"]
      : ["C: 5, 6, 7, 8, 9  →  5 choices", "D: 0 to 9  →  10 choices", "E: 0 to 9  →  10 choices", "possible numbers: 5 × 10 × 10 = 500"];
    lines.forEach((s, i) => {
      const last = i === lines.length - 1;
      T(svg, 290, gy + 24 + i * 28, s, { "font-size": 14, fill: last ? C.green : C.line, "font-weight": last ? 700 : 400 });
    });

    const third = digits[2];
    r.set(`${tsp(n)} \\approx ${tsp(got)}\\ \\text{(cor. to 2 sig. fig.)}`, ok,
      a
        ? ok
          ? `The 3rd digit A = ${third} is less than 5, so ${sp(n)} rounds down to 380 000.`
          : `The 3rd digit A = ${third} is 5 or more, so ${sp(n)} rounds up to 390 000, not 380 000.`
        : ok
          ? `The 3rd digit C = ${third} is 5 or more, so 39 rounds up to 40: ${sp(n)} becomes 4 000 000.`
          : `The 3rd digit C = ${third} is less than 5, so ${sp(n)} rounds down to 3 900 000, not 4 000 000.`,
      { yes: "allowed", no: "not allowed" });
  }
  build();
}

/* ---------- Q21: Keith's journey, which way to round ---------- */

const LEGS = [
  ["Home → Lam Tin", 12.6],
  ["Lam Tin → Mong Kok", 23.8],
  ["Mong Kok → clinic", 5.3],
];
const LEAVE = 14 * 60 + 37;
const DENTIST = 15 * 60 + 15;
const BACK = 17 * 60 + 17;

function clock(mins) {
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const h = ((h24 + 11) % 12) + 1;
  return `${h}:${String(m).padStart(2, "0")}`;
}

function q21(root) {
  let part = 0;
  let down = false;
  let up = false;
  const svg = scene(640, 300);
  const r = readout();
  const downBtn = H("button", { type: "button", onclick: () => { down = !down; draw(); } }, ["Round down: at least"]);
  const upBtn = H("button", { type: "button", onclick: () => { up = !up; draw(); } }, ["Round up: at most"]);
  root.append(
    question("Keith leaves home at 2:37 p.m. for a 3:15 p.m. dentist. The three journeys take 12.6 min, 23.8 min and 5.3 min.\nHe is home again at 5:17 p.m., and treatment starts 5 min after he arrives.", [
      "Round each time down: the journey takes at least that many minutes.",
      "Round each time up: the journey takes at most that many minutes.",
    ]),
    tabs(["(a) The three journeys", "(b)(i) On time?", "(b)(ii) How long is the treatment?"], (i) => { part = i; draw(); }),
    H("div", { class: "g-tabs" }, [downBtn, upBtn]),
    svg,
    r.el,
    buttonRow([
      ["(b)(i): use round down", () => { part = 1; down = true; up = false; draw(); }],
      ["(b)(ii): use round up", () => { part = 2; down = false; up = true; draw(); }],
    ]),
  );

  function draw() {
    downBtn.classList.toggle("on", down);
    upBtn.classList.toggle("on", up);
    [...root.querySelectorAll(".g-tabs")[0].children].forEach((b, i) => b.classList.toggle("on", i === part));
    clear(svg);
    const lows = LEGS.map(([, t]) => Math.floor(t));
    const highs = LEGS.map(([, t]) => Math.ceil(t));
    const lo = lows.reduce((s, v) => s + v, 0);
    const hi = highs.reduce((s, v) => s + v, 0);
    const earliest = LEAVE + lo;
    const latest = LEAVE + hi;

    if (part === 0) {
      T(svg, 16, 28, "Journey", { "font-size": 12, fill: "#666" });
      T(svg, 250, 28, "Time (minutes)", { "font-size": 12, fill: "#666" });
      LEGS.forEach(([name, t], i) => {
        const y = 52 + i * 78;
        T(svg, 16, y + 14, name, { "font-size": 14, fill: C.line });
        const x0 = 230;
        S("rect", { x: x0, y, width: 30 * 10, height: 14, rx: 4, fill: C.soft }, svg);
        S("rect", { x: x0, y, width: t * 10, height: 14, rx: 4, fill: "#d5dbe6" }, svg);
        T(svg, x0 + t * 10 + 8, y + 12, String(t), { "font-size": 13, "font-weight": 700, fill: C.line });
        if (down) S("rect", { x: x0, y: y + 20, width: lows[i] * 10, height: 12, rx: 4, fill: C.blue }, svg);
        if (up) S("rect", { x: x0, y: y + (down ? 36 : 20), width: highs[i] * 10, height: 12, rx: 4, fill: C.pink }, svg);
        if (down) T(svg, x0 + lows[i] * 10 + 6, y + 31, String(lows[i]), { "font-size": 12, "font-weight": 700, fill: C.blue });
        if (up) T(svg, x0 + highs[i] * 10 + 6, y + (down ? 47 : 31), String(highs[i]), { "font-size": 12, "font-weight": 700, fill: C.pink });
      });
    } else if (part === 1) {
      const y = 150;
      const min = 15 * 60;
      const max = 15 * 60 + 30;
      const X = axis(svg, { x: 48, y, w: 550, min, max, step: 5, every: 1, label: clock });
      const mark = (mins, color, text, side) => {
        const x = X(mins);
        S("line", { x1: x, y1: y - 36, x2: x, y2: y + 6, stroke: color, "stroke-width": 2.2 }, svg);
        S("circle", { cx: x, cy: y, r: 5, fill: color, stroke: "#fff", "stroke-width": 1.5 }, svg);
        T(svg, x + side * 8, y - 44, text, { "text-anchor": side < 0 ? "end" : "start", "font-size": 13, "font-weight": 700, fill: color });
      };
      S("line", { x1: X(DENTIST), y1: y - 70, x2: X(DENTIST), y2: y + 8, stroke: C.amber, "stroke-width": 2.4, "stroke-dasharray": "6 4" }, svg);
      T(svg, X(DENTIST) - 8, y - 78, "appointment 3:15", { "text-anchor": "end", "font-size": 13, "font-weight": 700, fill: "#b46d00" });
      if (down) mark(earliest, C.blue, `earliest ${clock(earliest)}`, 1);
      if (up && !down) mark(latest, C.pink, `latest ${clock(latest)}`, 1);
      T(svg, 48, 36, "He leaves at 2:37 p.m. This line shows only the arrival, between 3:00 and 3:30.", { "font-size": 14, fill: C.line });
    } else {
      const travel = up ? hi : down ? lo : hi;
      const used = travel * 2 + 5;
      const treat = (BACK - LEAVE) - used;
      const segs = [
        { n: travel, label: "to the clinic", color: up ? C.pink : C.blue },
        { n: 5, label: "wait", color: C.amber },
        { n: Math.max(treat, 0), label: "treatment", color: C.green },
        { n: travel, label: "back home", color: up ? C.pink : C.blue },
      ];
      const total = segs.reduce((s, g) => s + g.n, 0);
      const x0 = 36;
      const w = 568;
      const y = 78;
      let x = x0;
      segs.forEach((g) => {
        const bw = (g.n / total) * w;
        S("rect", { x, y, width: Math.max(bw - 2, 0), height: 36, rx: 6, fill: g.color }, svg);
        if (bw > 70) {
          T(svg, x + bw / 2, y + 23, `${g.n} min`, { "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "#fff" });
          T(svg, x + bw / 2, y + 58, g.label, { "text-anchor": "middle", "font-size": 12, fill: g.color });
        } else {
          T(svg, x + bw / 2, y - 8, `${g.n}`, { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: g.color });
        }
        x += bw;
      });
      T(svg, 36, 36, `2:37 p.m. to 5:17 p.m. is ${BACK - LEAVE} min.`, { "font-size": 14, fill: C.line });
      const why = up
        ? ["Round up makes each journey as long as it can be,", "so the treatment left over is as short as it can be."]
        : ["Round down makes the journeys shorter than they might be,", "so the leftover is not the shortest treatment."];
      why.forEach((line, i) => T(svg, 36, 168 + i * 19, line, { "font-size": 13, fill: "#444" }));
    }

    const downSum = lows.join(" + ");
    const upSum = highs.join(" + ");
    let latex = "\\text{choose a way of rounding}";
    let sure = false;
    let caption = "Turn on round down, round up, or both.";
    if (part === 0) {
      if (down && up) latex = `${downSum} = ${lo}\\ \\text{and}\\ ${upSum} = ${hi}`;
      else if (down) latex = `${downSum} = ${lo}`;
      else if (up) latex = `${upSum} = ${hi}`;
      sure = (down || up);
      caption = down && up
        ? `The journey takes at least ${lo} min and at most ${hi} min.`
        : down
          ? `Rounding down: the journey takes at least ${lo} min.`
          : up
            ? `Rounding up: the journey takes at most ${hi} min.`
            : caption;
    } else if (part === 1) {
      latex = down ? `${clock(LEAVE)} + ${lo} = ${clock(earliest)}` : up ? `${clock(LEAVE)} + ${hi} = ${clock(latest)}` : "\\text{choose a way of rounding}";
      sure = down && earliest > DENTIST;
      caption = !down && !up
        ? caption
        : sure
          ? `The earliest he can arrive is ${clock(earliest)} p.m., which is after 3:15 p.m. He cannot be on time.`
          : up && !down
            ? `At most ${hi} min could still arrive before 3:15 p.m. Round up cannot show that he is late. Use round down.`
            : `Earliest arrival ${clock(earliest)} p.m. is after 3:15 p.m.`;
    } else {
      const travel = up ? hi : lo;
      const treat = (BACK - LEAVE) - travel * 2 - 5;
      latex = up || down
        ? `${BACK - LEAVE} - ${travel} - ${travel} - 5 = ${treat}`
        : "\\text{choose a way of rounding}";
      sure = up && !down;
      caption = !up && !down
        ? caption
        : sure
          ? `Each journey is at most ${hi} min, so the treatment is at least ${treat} min.`
          : down && !up
            ? `Round down gives a leftover of ${treat} min, but the journeys might be longer, so the treatment might be shorter. Use round up.`
            : `With both estimates, the shortest treatment still comes from the longer journeys: at least ${(BACK - LEAVE) - hi * 2 - 5} min.`;
      if (down && up) sure = true;
    }
    r.set(latex, (down || up) ? sure : null, caption, { yes: "you can be sure", no: "cannot be sure" });
  }
  draw();
}

/* ---------- Q22: Peter's tank, bounds on the water and the time ---------- */

const START = 12.3;
const BUCKETS = [
  ["A", 1.4, 11],
  ["B", 2.7, 9],
];
const RATE = 14.3;

function q22(root) {
  let part = 0;
  let down = false;
  let up = false;
  const svg = scene(640, 280);
  const r = readout();
  const downBtn = H("button", { type: "button", onclick: () => { down = !down; draw(); } }, ["Round down"]);
  const upBtn = H("button", { type: "button", onclick: () => { up = !up; draw(); } }, ["Round up"]);
  root.append(
    question("The tank starts with 12.3 L. Peter adds bucket A (1.4 L) 11 times and bucket B (2.7 L) 9 times.\nA pipe then discharges 14.3 L per minute.", [
      "Round the buckets down: the least water added. Round them up: the most.",
      "The shortest emptying uses the least water and the fastest pipe. The longest uses the most water and the slowest pipe.",
    ]),
    tabs(["(a)(b) Water in the tank", "(c)(d) Time to empty"], (i) => { part = i; draw(); }),
    H("div", { class: "g-tabs" }, [downBtn, upBtn]),
    svg,
    r.el,
  );

  function draw() {
    downBtn.classList.toggle("on", down);
    upBtn.classList.toggle("on", up);
    [...root.querySelectorAll(".g-tabs")[0].children].forEach((b, i) => b.classList.toggle("on", i === part));
    clear(svg);
    const lows = BUCKETS.map(([, cap, n]) => Math.floor(cap) * n);
    const highs = BUCKETS.map(([, cap, n]) => Math.ceil(cap) * n);
    const lo = lows.reduce((s, v) => s + v, 0);
    const hi = highs.reduce((s, v) => s + v, 0);
    const least = START + lo;
    const most = START + hi;
    const fast = Math.ceil(RATE);
    const slow = Math.floor(RATE);
    const shortT = least / fast;
    const longT = most / slow;

    if (part === 0) {
      BUCKETS.forEach(([name, cap, n], i) => {
        const y = 28 + i * 52;
        T(svg, 24, y + 18, `Bucket ${name}`, { "font-size": 15, "font-weight": 700, fill: C.line });
        T(svg, 130, y + 18, `${cap} L × ${n}`, { "font-size": 15, fill: C.line });
        if (down) T(svg, 280, y + 18, `↓ ${Math.floor(cap)} × ${n} = ${lows[i]} L`, { "font-size": 15, "font-weight": 700, fill: C.blue });
        if (up) T(svg, 280, y + (down ? 40 : 18), `↑ ${Math.ceil(cap)} × ${n} = ${highs[i]} L`, { "font-size": 15, "font-weight": 700, fill: C.pink });
      });
      const tankX = 500;
      const tankY = 24;
      const tankH = 210;
      const tankW = 78;
      const topL = 70;
      const yOf = (litres) => tankY + tankH - (litres / topL) * tankH;
      S("rect", { x: tankX, y: tankY, width: tankW, height: tankH, rx: 8, fill: "#fff", stroke: C.line, "stroke-width": 1.6 }, svg);
      const fillTo = up && down ? most : up ? most : down ? least : START;
      S("rect", { x: tankX + 3, y: yOf(fillTo), width: tankW - 6, height: tankY + tankH - yOf(fillTo) - 3, fill: C.blueSoft }, svg);
      if ((up || down) && fillTo > START) {
        S("rect", { x: tankX + 3, y: yOf(START), width: tankW - 6, height: tankY + tankH - yOf(START) - 3, fill: C.blue }, svg);
      }
      const line = yOf(40);
      S("line", { x1: tankX - 14, y1: line, x2: tankX + tankW + 8, y2: line, stroke: C.amber, "stroke-width": 2.2, "stroke-dasharray": "5 3" }, svg);
      T(svg, tankX - 18, line + 4, "40 L", { "text-anchor": "end", "font-size": 12, "font-weight": 700, fill: "#b46d00" });
      T(svg, tankX + tankW / 2, tankY + tankH + 20, "tank", { "text-anchor": "middle", "font-size": 12, fill: "#666" });
    } else {
      const y = 150;
      const X = axis(svg, { x: 48, y, w: 550, min: 0, max: 5, step: 0.5, every: 2, label: (v) => v.toFixed(1) });
      S("line", { x1: X(2.5), y1: y - 70, x2: X(2.5), y2: y + 8, stroke: C.amber, "stroke-width": 2.4, "stroke-dasharray": "6 4" }, svg);
      T(svg, X(2.5), y - 78, "2.5 min", { "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "#b46d00" });
      if (down && up) {
        S("line", { x1: X(shortT), y1: y, x2: X(longT), y2: y, stroke: C.ink, "stroke-width": 8, "stroke-linecap": "round" }, svg);
      }
      if (down) pin(svg, X(shortT), y, C.green, `${shortT.toFixed(2)} min`, { level: 0 });
      if (up) pin(svg, X(longT), y, C.pink, `${longT.toFixed(2)} min`, { level: 1 });
      T(svg, 48, 36, down && up
        ? `Shortest: ${least.toFixed(1)} L ÷ ${fast} L/min.    Longest: ${most.toFixed(1)} L ÷ ${slow} L/min.`
        : down
          ? `Least water ${least.toFixed(1)} L, fastest pipe ${fast} L/min.`
          : up
            ? `Most water ${most.toFixed(1)} L, slowest pipe ${slow} L/min.`
            : "Turn on round down and round up.",
      { "font-size": 14, fill: C.line });
    }

    let latex = "\\text{choose a way of rounding}";
    let sure = false;
    let caption = "Turn on round down, round up, or both.";
    if (part === 0) {
      if (down && up) latex = `${START} + ${lo} = ${least.toFixed(1)}\\ \\text{and}\\ ${START} + ${hi} = ${most.toFixed(1)}`;
      else if (down) latex = `${START} + ${lo} = ${least.toFixed(1)}`;
      else if (up) latex = `${START} + ${hi} = ${most.toFixed(1)}`;
      sure = down && least > 40;
      caption = !down && !up
        ? caption
        : sure
          ? `At least ${least.toFixed(1)} L is already more than 40 L. Peter's claim is agreed.`
          : up && !down
            ? `At most ${most.toFixed(1)} L could still be under 40 L. Round up cannot show "at least 40 L". Use round down.`
            : `At least ${least.toFixed(1)} L is more than 40 L.`;
    } else {
      const shortSf = (Math.round(shortT * 100) / 100).toFixed(2);
      const longSf = (Math.round(longT * 100) / 100).toFixed(2);
      if (down && up) latex = `${least.toFixed(1)} \\div ${fast} = ${shortSf}\\ \\text{and}\\ ${most.toFixed(1)} \\div ${slow} = ${longSf}`;
      else if (down) latex = `${least.toFixed(1)} \\div ${fast} = ${shortSf}`;
      else if (up) latex = `${most.toFixed(1)} \\div ${slow} = ${longSf}`;
      sure = down && shortT > 2.5;
      caption = !down && !up
        ? caption
        : sure && up
          ? `The pipe takes at least ${shortSf} min, which is more than 2.5 min, and at most ${longSf} min. It cannot finish in 2.5 min.`
          : sure
            ? `At least ${shortSf} min is more than 2.5 min, so the pipe cannot finish in 2.5 min.`
            : `The longest time does not say how quick the pipe might be. Use the shortest time.`;
    }
    r.set(latex, (down || up) ? sure : null, caption, { yes: "you can be sure", no: "cannot be sure" });
  }
  draw();
}

const REGISTRY = { ...RHOMBUS, q16, q20, q21, q22 };

/** Every tool of this paper, in question order, for the tools page (tools.html). */
export const TOOLS = [
  ...RHOMBUS_TOOLS.map((t) => ({ ...t, mark: "rhombus" })),
  { id: "q16", title: "Shopping: which way to round?", mark: "rhombus" },
  { id: "q20", title: "Which digits keep the rounding?", mark: "rhombus" },
  { id: "q21", title: "Three journeys: on time, and the shortest treatment", mark: "diamond" },
  { id: "q22", title: "Water tank: least, most, and time to empty", mark: "diamond" },
];

export function hasGraphic(id) {
  return Boolean(REGISTRY[id]);
}

export function mountGraphic(id, root) {
  REGISTRY[id]?.(root);
}
