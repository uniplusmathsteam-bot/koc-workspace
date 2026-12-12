/**
 * Interactive tools for the green rhombus questions of S1 JM04 (A).
 *   Q13  a rounding table: off / up / down to a place value, with negative numbers;
 *   Q14  round off six numbers to the nearest integer and watch the total;
 *   Q16  the same for four small decimals, to 2 decimal places;
 *   Q18  mixed numbers: is the fraction less than a half? Round, then calculate;
 *   Q31  a rounding table in significant figures;
 *   Q33  the average as the level where the marks balance, then 3 significant figures;
 *   Q35  round every number up, or every number down: which way does the answer move?
 *   Q37  round four lengths to the nearest 10 cm, then average them;
 *   Q39  stamps: an "at most" and an "at least" estimate against $40;
 *   Q40  clothes: an "at most" and an "at least" estimate against $450.
 * House rules: docs/03-authoring-style.md (question card first, the solution's own words,
 * green = works, red = fails, amber = the boundary, pink = round up, blue = round down).
 */

import { C, S, T, H, scene, clear, axis, pin, slider, readout, question, tabs, buttonRow, fmt } from "../../engine/widgets/kit.js";
import { roundLab, sumLab, boundsLab, digitRow, dec } from "../../engine/widgets/rounding.js";

const AMBER_TEXT = "#b46d00";

/* ---------- Q13 and Q31: rounding tables ---------- */

function q13(root) {
  roundLab(root, {
    question: "Complete the table: round off each number to the nearest ten, round it up to the nearest integer, and round it down to 1 decimal place.",
    lets: [
      "Round up: take the greater value. Round down: take the smaller value.",
      "Round off: take the nearer value.",
    ],
    numbers: ["57.46", "199.81", "48", "−10108.164", "−901.919"],
    methods: [
      { head: "Round off to the nearest ten", mode: "off", kind: "place", n: 1 },
      { head: "Round up to the nearest integer", mode: "up", kind: "place", n: 0 },
      { head: "Round down to 1 decimal place", mode: "down", kind: "place", n: -1 },
    ],
  });
}

function q31(root) {
  roundLab(root, {
    question: "Complete the table: round off each number to 3 significant figures, round it up to 2 significant figures, and round it down to 4 significant figures.",
    lets: [
      "The first significant figure is the first non-zero digit from the left.",
      "The blue line under the digits counts the significant figures that are kept.",
    ],
    numbers: ["25380", "20160", "817059", "0.209203", "0.001599806"],
    methods: [
      { head: "Round off to 3 sig. fig.", mode: "off", kind: "sf", n: 3 },
      { head: "Round up to 2 sig. fig.", mode: "up", kind: "sf", n: 2 },
      { head: "Round down to 4 sig. fig.", mode: "down", kind: "sf", n: 4 },
    ],
  });
}

/* ---------- Q14, Q16 and Q37: round off each number, then add ---------- */

function q14(root) {
  sumLab(root, {
    question: "Estimate $75.6 + 13.4 + 39.3 + 6.5 + 6.05 + 40.1$ by rounding off each number to the nearest integer.",
    lets: ["The amber tick is halfway between the two integers. A number on it or past it rounds up."],
    terms: ["75.6", "13.4", "39.3", "6.5", "6.05", "40.1"],
    e: 0,
    unitName: "the nearest integer",
    axis: { min: 180, max: 182, step: 0.1, every: 5, dp: 1 },
  });
}

function q16(root) {
  sumLab(root, {
    question: "Estimate $0.021 + 0.076 + 0.056 + 0.039$ by rounding off each number to 2 decimal places.",
    lets: ["The amber tick is halfway between the two values. A number on it or past it rounds up."],
    terms: ["0.021", "0.076", "0.056", "0.039"],
    e: -2,
    unitName: "2 decimal places",
    axis: { min: 0.19, max: 0.202, step: 0.001, every: 2, dp: 3 },
  });
}

function q37(root) {
  sumLab(root, {
    question: "The lengths of 4 ropes are 253 cm, 148 cm, 261 cm and 137 cm. Estimate the average length by rounding off each length to the nearest 10 cm.",
    lets: ["Round off each length first, then add the four lengths and divide by 4."],
    terms: ["253", "148", "261", "137"],
    e: 1,
    head: "length (cm)",
    unitName: "the nearest 10 cm",
    axis: { min: 794, max: 806, step: 1, every: 2, dp: 0 },
    after: { div: 4, unit: "cm", what: "average length" },
  });
}

/* ---------- Q18: mixed numbers to the nearest integer ---------- */

const MIXED = [
  { tab: "(a)", terms: [[6, 25, 46], [5, 17, 35], [9, 11, 18], [1, 27, 56]], ops: ["+", "−", "+"] },
  { tab: "(b)", terms: [[85, 1, 3], [4, 7, 8], [20, 3, 8]], ops: ["÷", "×"] },
];
const OP_TEX = { "+": "+", "−": "-", "÷": "\\div", "×": "\\times" };
const applyOp = (a, op, b) => (op === "+" ? a + b : op === "−" ? a - b : op === "÷" ? a / b : a * b);

function q18(root) {
  let part = 0;
  const picks = MIXED.map((p) => p.terms.map(() => null));
  let lastWrong = null;
  const svg = scene(640, 196);
  const out = readout();
  root.append(
    question("Estimate each value by rounding off every number to the nearest integer first. (a) $6\\frac{25}{46} + 5\\frac{17}{35} - 9\\frac{11}{18} + 1\\frac{27}{56}$  (b) $85\\frac{1}{3} \\div 4\\frac{7}{8} \\times 20\\frac{3}{8}$", [
      "A fraction less than a half rounds down. A half or more rounds up to the next integer.",
    ]),
    tabs(MIXED.map((p) => p.tab), (i) => { part = i; lastWrong = null; draw(); }),
    svg,
    out.el,
    buttonRow([
      ["Show the rounding", () => { MIXED[part].terms.forEach(([w, n, d], i) => { picks[part][i] = n * 2 >= d ? w + 1 : w; }); lastWrong = null; draw(); }],
      ["Start again", () => { picks[part].fill(null); lastWrong = null; draw(); }],
    ]),
  );

  function draw() {
    const P = MIXED[part];
    const mine = picks[part];
    clear(svg);
    const cardW = 132;
    const pitch = 156;
    const x0 = (640 - ((P.terms.length - 1) * pitch + cardW)) / 2;
    P.terms.forEach(([w, n, d], i) => {
      const x = x0 + i * pitch;
      const right = n * 2 >= d ? w + 1 : w;
      const more = n * 2 >= d;
      S("rect", { x, y: 8, width: cardW, height: 180, rx: 10, fill: "#fff", stroke: "#e4dccd" }, svg);
      if (i > 0) T(svg, x - 12, 104, P.ops[i - 1], { "text-anchor": "middle", "font-size": 22, "font-weight": 700, fill: C.line });
      // The mixed number.
      T(svg, x + 58, 48, String(w), { "text-anchor": "end", "font-size": 26, "font-weight": 700, fill: C.line });
      T(svg, x + 76, 36, String(n), { "text-anchor": "middle", "font-size": 15, fill: C.line });
      S("line", { x1: x + 64, y1: 41, x2: x + 88, y2: 41, stroke: C.line, "stroke-width": 1.4 }, svg);
      T(svg, x + 76, 56, String(d), { "text-anchor": "middle", "font-size": 15, fill: C.line });
      // How much of one whole the fraction is.
      const bx = x + 12;
      const bw = cardW - 24;
      S("rect", { x: bx, y: 86, width: bw, height: 14, rx: 3, fill: "#fff", stroke: "#999" }, svg);
      S("rect", { x: bx, y: 86, width: (bw * n) / d, height: 14, rx: 3, fill: more ? C.pink : C.blue, opacity: 0.75 }, svg);
      S("line", { x1: bx + bw / 2, y1: 80, x2: bx + bw / 2, y2: 106, stroke: C.amber, "stroke-width": 2.2 }, svg);
      T(svg, bx + bw / 2, 76, "half", { "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: AMBER_TEXT });
      T(svg, x + cardW / 2, 122, `${n} out of ${d}`, { "text-anchor": "middle", "font-size": 11, fill: "#444" });
      T(svg, x + cardW / 2, 137, `half of ${d} is ${d / 2}`, { "text-anchor": "middle", "font-size": 11, fill: "#444" });
      // The two integers on either side.
      [w, w + 1].forEach((v, k) => {
        const cx = x + 10 + k * 60;
        const chosen = mine[i] === v;
        const good = chosen && v === right;
        const bad = lastWrong && lastWrong.i === i && lastWrong.v === v;
        const g = S("g", { style: "cursor:pointer" }, svg);
        g.addEventListener("click", () => {
          if (v === right) { mine[i] = v; lastWrong = null; } else { mine[i] = null; lastWrong = { i, v }; }
          draw();
        });
        S("rect", { x: cx, y: 148, width: 52, height: 30, rx: 8, fill: good ? C.greenSoft : bad ? C.redSoft : "#f2f4f9", stroke: good ? C.green : bad ? C.red : "#d5d9e2", "stroke-width": good || bad ? 2.2 : 1.2 }, g);
        T(g, cx + 26, 169, String(v), { "text-anchor": "middle", "font-size": 16, "font-weight": 700, fill: good ? C.green : bad ? C.red : C.ink });
      });
    });

    const done = mine.every((v) => v != null);
    const body = P.terms.map((t, i) => `${i ? `${OP_TEX[P.ops[i - 1]]} ` : ""}${mine[i] == null ? "\\,?\\," : mine[i]}`).join(" ");
    if (done) {
      const steps = [];
      let acc = mine[0];
      P.ops.forEach((op, i) => {
        const next = applyOp(acc, op, mine[i + 1]);
        steps.push(`${acc} ${op} ${mine[i + 1]} = ${next}`);
        acc = next;
      });
      out.set(`\\approx ${body} = \\underline{\\underline{${acc}}}`, true,
        part === 0
          ? "Every number is now an integer: 7 + 5 − 10 + 1 = 3."
          : `Work from left to right: ${steps.join(", then ")}.`,
        { yes: "the estimate" });
    } else if (lastWrong) {
      const [w, n, d] = P.terms[lastWrong.i];
      const more = n * 2 >= d;
      out.set(`\\approx ${body}`, false,
        `${n} out of ${d} is ${more ? "more" : "less"} than a half, so ${w} ${n}/${d} is not nearer to ${lastWrong.v}.`,
        { no: "try the other integer" });
    } else {
      out.set(`\\approx ${body}`, null, "For each mixed number, is the fraction less than a half? Tap the nearer integer.");
    }
  }
  draw();
}

/* ---------- Q33: the average mark, correct to 3 significant figures ---------- */

const MARKS = [72, 81, 71, 77];

function q33(root) {
  const svg = scene(640, 346);
  const out = readout();
  const level = slider({ label: "Level line", min: 70, max: 82, step: 0.25, value: 73, fmt: (v) => v.toFixed(2), play: false });
  root.append(
    question("Harry's marks in 4 quizzes are 72, 81, 71 and 77. Find his average mark, correct to 3 significant figures.", [
      "The average is the level that the four marks would share equally: the parts above the line fill the gaps below it.",
    ]),
    level.el,
    svg,
    out.el,
    buttonRow([
      ["Too low: 72", () => level.set(72)],
      ["Too high: 78", () => level.set(78)],
      ["The average: 75.25", () => level.set(75.25)],
    ]),
  );
  level.on(draw);

  function draw() {
    const L = level.get();
    clear(svg);
    const base = 232;
    const Y = (m) => base - (m - 66) * 11;
    S("line", { x1: 58, y1: Y(84), x2: 58, y2: base, stroke: C.line, "stroke-width": 1.2 }, svg);
    S("line", { x1: 58, y1: base, x2: 582, y2: base, stroke: C.line, "stroke-width": 1.2 }, svg);
    [70, 75, 80].forEach((t) => {
      S("line", { x1: 53, y1: Y(t), x2: 58, y2: Y(t), stroke: C.line, "stroke-width": 1 }, svg);
      T(svg, 48, Y(t) + 4, String(t), { "text-anchor": "end", "font-size": 11, fill: "#444" });
    });
    T(svg, 20, 22, "marks", { "font-size": 11, fill: "#666" });

    let above = 0;
    let below = 0;
    const aboveParts = [];
    const belowParts = [];
    MARKS.forEach((m, i) => {
      const x = 96 + i * 122;
      const w = 68;
      S("rect", { x, y: Y(Math.min(m, L)), width: w, height: base - Y(Math.min(m, L)), fill: "#cfd6e4" }, svg);
      if (m > L) {
        S("rect", { x, y: Y(m), width: w, height: Y(L) - Y(m), fill: C.pink, opacity: 0.8 }, svg);
        // Short parts keep their label clear of the level line.
        T(svg, x + w + 5, Math.min((Y(m) + Y(L)) / 2 + 4, Y(L) - 6), `+${fmt(m - L)}`, { "font-size": 12, "font-weight": 700, fill: C.pink });
        above += m - L;
        aboveParts.push(fmt(m - L));
      } else if (m < L) {
        S("rect", { x: x + 1, y: Y(L), width: w - 2, height: Y(m) - Y(L), fill: C.blueSoft, stroke: C.blue, "stroke-width": 1.4, "stroke-dasharray": "5 3" }, svg);
        T(svg, x + w + 5, Math.max((Y(m) + Y(L)) / 2 + 4, Y(L) + 15), `−${fmt(L - m)}`, { "font-size": 12, "font-weight": 700, fill: C.blue });
        below += L - m;
        belowParts.push(fmt(L - m));
      }
      T(svg, x + w / 2, base - 8, String(m), { "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: C.line });
      T(svg, x + w / 2, base + 17, `Quiz ${i + 1}`, { "text-anchor": "middle", "font-size": 12, fill: "#444" });
    });
    const balanced = Math.abs(above - below) < 1e-9;
    const lineColor = balanced ? C.green : C.amber;
    S("line", { x1: 58, y1: Y(L), x2: 582, y2: Y(L), stroke: lineColor, "stroke-width": 2.4, "stroke-dasharray": balanced ? null : "6 4" }, svg);
    T(svg, 588, Y(L) + 4, L.toFixed(2), { "font-size": 12, "font-weight": 700, fill: balanced ? C.green : AMBER_TEXT });

    if (balanced) {
      digitRow(svg, { d: dec("75.25"), e: -1, mode: "off", cx: 320, y: 280, label: "3rd sig. fig.", sfFrom: 1 });
    } else {
      T(svg, 320, 300, "Move the level line until the pink parts exactly fill the blue gaps.", { "text-anchor": "middle", "font-size": 12, fill: "#555" });
    }

    if (balanced) {
      out.set("\\dfrac{72 + 81 + 71 + 77}{4} = 75.25 = \\underline{\\underline{75.3}}\\ \\text{(cor. to 3 sig. fig.)}", true,
        `Above the line: ${aboveParts.join(" + ")} = ${fmt(above)}. Below the line: ${belowParts.join(" + ")} = ${fmt(below)}. They balance, so 75.25 is the average. The next digit is 5, so the 2 rounds up: 75.3.`,
        { yes: "balanced" });
    } else {
      const sumTex = (list) => (list.length > 1 ? `${list.join(" + ")} = ` : "");
      out.set(`\\text{above: } ${sumTex(aboveParts)}${fmt(above)} \\qquad \\text{below: } ${sumTex(belowParts)}${fmt(below)}`, false,
        above > below
          ? `The parts above the line are bigger than the gaps below it, so the average is higher than ${fmt(L)}.`
          : `The gaps below the line are bigger than the parts above it, so the average is lower than ${fmt(L)}.`,
        { no: "not balanced" });
    }
  }
  draw();
}

/* ---------- Q35: round every number up, or every number down ---------- */

const TERMS35 = [
  { text: "569.46", up: 570, down: 560, bigger: "up" },
  { text: "1107.84", up: 1200, down: 1100, bigger: "up" },
  { text: "112.03", up: 120, down: 110, bigger: "down" },
  { text: "153.21", up: 160, down: 150, bigger: "down" },
];
const OPS35 = ["+", "÷", "−"];
const REAL35 = 426.14;

function q35(root) {
  // Nothing chosen until the pupil taps a pink or blue button (tap again to clear).
  const way = TERMS35.map(() => null);
  let showReal = false;
  const svg = scene(640, 282);
  const out = readout();
  const realBtn = H("button", { type: "button", onclick: () => { showReal = !showReal; draw(); } });
  const setAll = (list) => { list.forEach((v, i) => { way[i] = v; }); draw(); };
  root.append(
    question("Estimate the value of $569.46 + 1107.84 \\div 112.03 - 153.21$\nby (a) rounding up each number to 2 significant figures,\n(b) rounding down each number to 2 significant figures.", [
      "Divide first, then add and subtract from left to right.",
      "Tap the pink or blue button under a number. Tap the same button again to clear it.",
    ]),
    svg,
    out.el,
    buttonRow([
      ["(a) Round up each number", () => setAll(["up", "up", "up", "up"])],
      ["(b) Round down each number", () => setAll(["down", "down", "down", "down"])],
      ["The largest estimate", () => setAll(TERMS35.map((t) => t.bigger))],
      ["The smallest estimate", () => setAll(TERMS35.map((t) => (t.bigger === "up" ? "down" : "up")))],
    ]),
    H("div", { class: "g-btns" }, [realBtn]),
  );

  function draw() {
    realBtn.textContent = showReal ? "Hide the real value" : "Show the real value";
    clear(svg);
    const ready = way.every((v) => v != null);
    TERMS35.forEach((t, i) => {
      const x = 20 + i * 156;
      const w = 132;
      S("rect", { x, y: 8, width: w, height: 116, rx: 10, fill: "#fff", stroke: "#e4dccd" }, svg);
      if (i > 0) T(svg, x - 12, 62, OPS35[i - 1], { "text-anchor": "middle", "font-size": 22, "font-weight": 700, fill: C.line });
      T(svg, x + w / 2, 31, t.text, { "text-anchor": "middle", "font-size": 16, "font-weight": 700, fill: C.line });
      [["up", C.pink, 40, "↑"], ["down", C.blue, 66, "↓"]].forEach(([key, color, y, arrow]) => {
        const on = way[i] === key;
        const g = S("g", { style: "cursor:pointer" }, svg);
        g.addEventListener("click", () => { way[i] = on ? null : key; draw(); });
        S("rect", { x: x + 14, y, width: w - 28, height: 22, rx: 6, fill: on ? color : "#fff", stroke: color, "stroke-width": on ? 2.2 : 1.2, opacity: on ? 1 : 0.55 }, g);
        T(g, x + w / 2, y + 16, `${arrow} ${t[key]}`, { "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: on ? "#fff" : color });
      });
      if (way[i] == null) {
        T(svg, x + w / 2, 111, "tap ↑ or ↓", { "text-anchor": "middle", "font-size": 11, fill: C.grey });
      } else {
        const makesBigger = way[i] === t.bigger;
        T(svg, x + w / 2, 111, makesBigger ? "answer gets bigger" : "answer gets smaller", { "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: makesBigger ? C.pink : C.blue });
      }
    });

    const y = 216;
    const X = axis(svg, { x: 40, y, w: 560, min: 400, max: 440, step: 1, every: 5 });
    S("line", { x1: X(409.17), y1: y - 14, x2: X(430.91), y2: y - 14, stroke: C.grey, "stroke-width": 2, "stroke-dasharray": "3 3" }, svg);
    T(svg, 40, 150, "The estimate on a number line. The dotted line is the range of all 16 ways of rounding.", { "font-size": 12, fill: "#555" });
    if (showReal) pin(svg, X(REAL35), y, C.red, `real ${REAL35}`, { up: false });

    if (!ready) {
      out.set("\\text{choose up or down for each number}", null, "Tap a pink or blue button under each number. The same button again clears the choice.");
      return;
    }
    const vals = TERMS35.map((t, i) => t[way[i]]);
    const q = vals[1] / vals[2];
    const est = vals[0] + q - vals[3];
    const whole = Number.isInteger(q);
    pin(svg, X(est), y, C.green, fmt(est));
    const qTex = whole ? String(q) : fmt(q);
    const rel = whole ? "=" : "\\approx";
    const latex = `${vals[0]} + ${vals[1]} \\div ${vals[2]} - ${vals[3]} ${rel} ${vals[0]} + ${qTex} - ${vals[3]} = ${fmt(est)}`;
    const ups = way.filter((v) => v === "up").length;
    let caption = `With this rounding the estimate is ${fmt(est)}.`;
    if (ups === 4) {
      caption = "(a) Every number is rounded up: 570 + 10 − 160 = 420. This is not the largest estimate, because dividing by more and taking away more both make the answer smaller.";
    } else if (ups === 0) {
      caption = "(b) Every number is rounded down: 560 + 10 − 150 = 420, the same as in (a). Dividing by less and taking away less both make the answer bigger.";
    } else if (way.every((v, i) => v === TERMS35[i].bigger)) {
      caption = "The largest estimate: round up what is added and what is divided, round down the divisor and what is taken away.";
    } else if (way.every((v, i) => v !== TERMS35[i].bigger)) {
      caption = "The smallest estimate: round down what is added and what is divided, round up the divisor and what is taken away.";
    }
    out.set(latex, ups === 4 || ups === 0 ? true : null, caption, { yes: ups === 4 ? "part (a)" : "part (b)" });
  }
  draw();
}

/* ---------- Q39 and Q40: "at most" and "at least" against a threshold ---------- */

function q39(root) {
  boundsLab(root, {
    question: "Ivan wants to buy 6 stamps at $\\$2.6$ each and 5 stamps at $\\$3.7$ each.\n(a) Estimate the total by rounding each value up, then down, to the nearest integer.\n(b) Ivan has $\\$40$. Does he have enough money?",
    lets: [
      "Round up every value: the real total is at most the estimate.",
      "Round down every value: the real total is at least the estimate.",
    ],
    items: [
      { name: "$2.6 stamps", price: "2.6", n: 6 },
      { name: "$3.7 stamps", price: "3.7", n: 5 },
    ],
    itemHead: "Stamp",
    priceHead: "Value × quantity",
    e: 0,
    real: "34.1",
    axis: { min: 20, max: 45, step: 1, every: 5 },
    parts: [{
      tab: "(b)", limit: 40, kind: "atMost",
      yes: "$40 is surely enough", no: "$40 is not enough",
      zones: [{ from: 20, to: 40, label: "$40 is enough", good: true }, { from: 40, to: 45, label: "not enough" }],
    }],
    quick: [
      ["(a)(i) Round up", { up: true, down: false }],
      ["(a)(ii) Round down", { up: false, down: true }],
      ["Use both", { up: true, down: true }],
    ],
  });
}

function q40(root) {
  boundsLab(root, {
    question: "Kate buys a skirt, a belt and a jacket at $\\$188$, $\\$95$ and $\\$214$.\n(a) Estimate the total by rounding each price up, then down, to the nearest $\\$10$.\n(b) A purchase of $\\$450$ or above gets a 5% discount. Can Kate enjoy the discount?",
    lets: [
      "Round up every price: the real total is at most the estimate.",
      "Round down every price: the real total is at least the estimate.",
    ],
    items: [
      { name: "Skirt", price: "188" },
      { name: "Belt", price: "95" },
      { name: "Jacket", price: "214" },
    ],
    e: 1,
    real: "497",
    axis: { min: 430, max: 530, step: 5, every: 2 },
    parts: [{
      tab: "(b)", limit: 450, kind: "atLeast",
      yes: "Kate can surely enjoy the discount", no: "Kate cannot enjoy the discount",
      zones: [{ from: 430, to: 450, label: "no discount" }, { from: 450, to: 530, label: "5% discount", good: true }],
    }],
    quick: [
      ["(a)(i) Round up", { up: true, down: false }],
      ["(a)(ii) Round down", { up: false, down: true }],
      ["Use both", { up: true, down: true }],
    ],
  });
}

export const RHOMBUS = { q13, q14, q16, q18, q31, q33, q35, q37, q39, q40 };

/** For the tools page: every green rhombus tool of this paper, in question order. */
export const RHOMBUS_TOOLS = [
  { id: "q13", title: "Rounding table: off, up and down" },
  { id: "q14", title: "Round off to integers, then add" },
  { id: "q16", title: "Round off to 2 decimal places, then add" },
  { id: "q18", title: "Mixed numbers to the nearest integer" },
  { id: "q31", title: "Rounding table: significant figures" },
  { id: "q33", title: "Average mark to 3 significant figures" },
  { id: "q35", title: "Round every number up, or down" },
  { id: "q37", title: "Average length of four ropes" },
  { id: "q39", title: "Stamps: is $40 enough?" },
  { id: "q40", title: "Clothes: is the total $450 or above?" },
];
