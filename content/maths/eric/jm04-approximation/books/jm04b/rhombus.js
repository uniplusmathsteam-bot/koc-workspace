/**
 * Interactive tools for the green rhombus questions of S1 JM04 (B).
 * (Q16 and Q20 are green rhombus questions too; their tools are in widgets.js.)
 *   Q1   one number rounded three ways: off, up and down;
 *   Q4   donations rounded down to the nearest hundred, against the $21 000 needed;
 *   Q11  is the sum greater than 230, is it less than 290: which way to round;
 *   Q13  chairs and tables against the $7000 for free delivery;
 *   Q14  six gifts against the $500 in hand;
 *   Q15  a percentage increase, in blocks of 1%, to 2 significant figures.
 * House rules: docs/03-authoring-style.md (question card first, the solution's own words,
 * green = works, red = fails, amber = the boundary, pink = round up, blue = round down).
 */

import { C, S, T, scene, clear, slider, readout, question, buttonRow } from "../../engine/widgets/kit.js";
import { roundLab, boundsLab, digitRow, dec, show, plain, roundTo, sfPlace, firstPlace } from "../../engine/widgets/rounding.js";

const BOUND_LETS = [
  "Round up every number: the real total is at most the estimate.",
  "Round down every number: the real total is at least the estimate.",
];

/* ---------- Q1: one number, three ways of rounding ---------- */

function q1(root) {
  roundLab(root, {
    question: "(a) Round off 9753.2468 to the nearest hundred. (b) Round up 9753.2468 to 2 decimal places. (c) Round down 9753.2468 to 2 significant figures.",
    lets: [
      "Round off: take the nearer value. Round up: the greater value. Round down: the smaller value.",
    ],
    numbers: ["9753.2468"],
    methods: [
      { head: "(a) Round off to the nearest hundred", mode: "off", kind: "place", n: 2 },
      { head: "(b) Round up to 2 decimal places", mode: "up", kind: "place", n: -2 },
      { head: "(c) Round down to 2 sig. fig.", mode: "down", kind: "sf", n: 2 },
    ],
  });
}

/* ---------- Q4, Q11, Q13 and Q14: which way to round, against a threshold ---------- */

function q4(root) {
  boundsLab(root, {
    question: "Four classes donate $\\$5214$, $\\$4836$, $\\$6015$ and $\\$5688$.\n(a) Estimate the total by rounding down each donation to the nearest hundred.\n(b) Is the total enough to buy medical equipment which costs $\\$21\\,000$?",
    lets: BOUND_LETS,
    items: [
      { name: "S1A", price: "5214" },
      { name: "S1B", price: "4836" },
      { name: "S1C", price: "6015" },
      { name: "S1D", price: "5688" },
    ],
    itemHead: "Class",
    priceHead: "Donation",
    e: 2,
    real: "21753",
    axis: { min: 20600, max: 22200, step: 100, every: 2 },
    parts: [{
      tab: "(b)", limit: 21000, kind: "atLeast",
      yes: "the donations are surely enough", no: "the donations are not enough",
      zones: [{ from: 20600, to: 21000, label: "not enough" }, { from: 21000, to: 22200, label: "enough for the equipment", good: true }],
    }],
    quick: [
      ["(a) Round down", { up: false, down: true }],
      ["Round up instead", { up: true, down: false }],
    ],
  });
}

function q11(root) {
  boundsLab(root, {
    question: "Estimate whether the result of $25.9 + 68.1 + 74.2 + 53.9 + 41.8$ is\n(a) greater than 230,\n(b) less than 290.",
    lets: [
      "Round down every number: the real result is at least the estimate.",
      "Round up every number: the real result is at most the estimate.",
    ],
    items: [
      { name: "1st", price: "25.9" },
      { name: "2nd", price: "68.1" },
      { name: "3rd", price: "74.2" },
      { name: "4th", price: "53.9" },
      { name: "5th", price: "41.8" },
    ],
    itemHead: "Number",
    priceHead: "Value",
    cur: "",
    what: "result",
    unitName: () => "nearest ten",
    e: 1,
    real: "263.9",
    axis: { min: 210, max: 300, step: 5, every: 2 },
    parts: [
      {
        tab: "(a) Greater than 230?", limit: 230, kind: "atLeast", strict: true,
        yes: "the result is surely greater than 230", no: "the result is not greater than 230",
        zones: [{ from: 210, to: 230, label: "not greater" }, { from: 230, to: 300, label: "greater than 230", good: true }],
      },
      {
        tab: "(b) Less than 290?", limit: 290, kind: "atMost", strict: true,
        yes: "the result is surely less than 290", no: "the result is not less than 290",
        zones: [{ from: 210, to: 290, label: "less than 290", good: true }, { from: 290, to: 300, label: "not less" }],
      },
    ],
    quick: [
      ["Teacher's way for (a): round down", { part: 0, up: false, down: true }],
      ["Teacher's way for (b): round up", { part: 1, up: true, down: false }],
    ],
  });
}

function q13(root) {
  boundsLab(root, {
    question: "Customers who spend at least $\\$7000$ enjoy free delivery.\nDaniel buys 3 chairs at $\\$748.9$ each and 2 tables at $\\$2316.2$ each.\nGive a suitable approximation for each price, and estimate whether Daniel can enjoy free delivery.",
    lets: BOUND_LETS,
    items: [
      { name: "Chairs", price: "748.9", n: 3 },
      { name: "Tables", price: "2316.2", n: 2 },
    ],
    e: 1,
    altE: 2,
    real: "6879.1",
    axis: { min: 6600, max: 7300, step: 50, every: 2 },
    parts: [{
      tab: "Free delivery?", limit: 7000, kind: "atLeast",
      yes: "Daniel can surely enjoy free delivery", no: "Daniel cannot enjoy free delivery",
      zones: [{ from: 6600, to: 7000, label: "no free delivery" }, { from: 7000, to: 7300, label: "free delivery", good: true }],
    }],
    quick: [
      ["Teacher's way: round up to the nearest $10", { up: true, down: false }],
      ["Round down to the nearest $10", { up: false, down: true }],
    ],
  });
}

function q14(root) {
  boundsLab(root, {
    question: "David wants six gifts at $\\$53.7$, $\\$96.4$, $\\$55.7$, $\\$63.1$, $\\$137.8$ and $\\$102.9$.\n(a) Estimate the total by rounding each price up, then down, to the nearest dollar.\n(b) David has $\\$500$. Does he have enough money?",
    lets: BOUND_LETS,
    items: [
      { name: "Gift 1", price: "53.7" },
      { name: "Gift 2", price: "96.4" },
      { name: "Gift 3", price: "55.7" },
      { name: "Gift 4", price: "63.1" },
      { name: "Gift 5", price: "137.8" },
      { name: "Gift 6", price: "102.9" },
    ],
    itemHead: "Gift",
    e: 0,
    real: "509.6",
    axis: { min: 490, max: 520, step: 1, every: 5 },
    parts: [{
      tab: "(b)", limit: 500, kind: "atMost",
      yes: "$500 is surely enough", no: "$500 is not enough",
      zones: [{ from: 490, to: 500, label: "$500 is enough", good: true }, { from: 500, to: 520, label: "not enough" }],
    }],
    quick: [
      ["(a)(i) Round up", { up: true, down: false }],
      ["(a)(ii) Round down", { up: false, down: true }],
      ["Use both", { up: true, down: true }],
    ],
  });
}

/* ---------- Q15: percentage increase, correct to 2 significant figures ---------- */

const BEFORE = 65000;
const ONE = BEFORE / 100;
const sp = (n) => show(n);

function q15(root) {
  const svg = scene(640, 266);
  const out = readout();
  const now = slider({ label: "Candidates now", min: BEFORE, max: 71500, step: 1, value: 68402, fmt: sp, play: false });
  root.append(
    question("The number of candidates taking a public exam increases from 65 000 to 68 402. Find the percentage increase, correct to 2 significant figures.", [
      "Percentage increase = increase ÷ original number × 100%.",
      "1% of 65 000 is 650, so count the increase in blocks of 650.",
    ]),
    now.el,
    svg,
    out.el,
    buttonRow([
      ["The question: 68 402", () => now.set(68402)],
      ["Exactly 5%: 68 250", () => now.set(68250)],
      ["Exactly 6%: 68 900", () => now.set(68900)],
      ["Rounds up: 68 425", () => now.set(68425)],
    ]),
  );
  now.on(draw);

  function draw() {
    const N = now.get();
    const inc = N - BEFORE;
    const pct = inc / ONE;
    clear(svg);

    // The two years as bars. The increase is the small pink end.
    const bx = 110;
    const W = (v) => (v / BEFORE) * 380;
    T(svg, 20, 34, "Before", { "font-size": 12, fill: "#444" });
    T(svg, 20, 62, "Now", { "font-size": 12, fill: "#444" });
    S("rect", { x: bx, y: 20, width: W(BEFORE), height: 20, rx: 3, fill: "#cfd6e4" }, svg);
    T(svg, bx + W(BEFORE) / 2, 35, sp(BEFORE), { "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: C.line });
    S("rect", { x: bx, y: 48, width: W(BEFORE), height: 20, rx: 3, fill: "#cfd6e4" }, svg);
    S("rect", { x: bx + W(BEFORE), y: 48, width: W(inc), height: 20, fill: C.pink }, svg);
    T(svg, bx + W(BEFORE) / 2, 63, sp(BEFORE), { "text-anchor": "middle", "font-size": 13, fill: C.line });
    T(svg, bx + W(N) + 8, 63, `+${sp(inc)}`, { "font-size": 13, "font-weight": 700, fill: C.pink });

    // The increase, magnified: one block is 1% of the original number.
    const sx = 40;
    const sw = 56;
    const sy = 106;
    const X = (p) => sx + p * sw;
    S("path", { d: `M${bx + W(BEFORE)},68 L${X(0)},${sy} M${bx + W(N)},68 L${X(pct)},${sy}`, stroke: C.pink, "stroke-width": 1, "stroke-dasharray": "4 3", fill: "none" }, svg);
    T(svg, 320, sy + 64, "The increase, magnified: 1 block = 1% of 65 000 = 650 candidates", { "text-anchor": "middle", "font-size": 12, fill: "#555" });
    S("rect", { x: X(0), y: sy, width: X(pct) - X(0), height: 28, fill: C.pink, opacity: 0.8 }, svg);
    for (let k = 0; k < 10; k++) {
      S("rect", { x: X(k), y: sy, width: sw, height: 28, fill: "none", stroke: "#8a8f98", "stroke-width": 1 }, svg);
    }
    for (let k = 0; k <= 10; k++) {
      T(svg, X(k), sy + 44, `${k}%`, { "text-anchor": "middle", "font-size": 11, fill: "#444" });
    }
    S("line", { x1: X(pct), y1: sy - 6, x2: X(pct), y2: sy + 34, stroke: C.ink, "stroke-width": 2.2 }, svg);

    if (inc === 0) {
      T(svg, 320, 222, "No increase yet. Move the slider.", { "text-anchor": "middle", "font-size": 12, fill: "#555" });
      out.set(`\\dfrac{${show(N, 0, 0, { tex: true })} - 65\\,000}{65\\,000} \\times 100\\% = 0\\%`, null, "The number of candidates has not changed.");
      return;
    }

    // The percentage, cut off after enough digits to see 3 significant figures.
    const dp = 3 + Math.max(0, -Math.floor(Math.log10(pct)));
    const cut = Math.floor((inc * 10 ** dp) / ONE + 1e-9);
    const exactCut = cut * ONE === inc * 10 ** dp;
    const d = dec(show(cut, dp).replace(/\s/g, ""));
    const e = sfPlace(d, 2);
    const R = roundTo(d, e, "off");
    const row = digitRow(svg, { d, e, mode: "off", cx: 320, y: 198, label: "2nd sig. fig.", sfFrom: firstPlace(d) });
    T(svg, row.right + 8, 225, exactCut ? "%" : "… %", { "font-size": 16, "font-weight": 700, fill: C.line });

    const shown = exactCut ? plain(cut, dp, { tex: true }) : show(cut, dp, dp, { tex: true });
    const answer = show(R.pick, R.S, R.dp, { tex: true });
    const digit = Math.floor(cut / 10 ** (e - 1 + dp)) % 10;
    const whole = Math.floor(pct);
    // An exact percentage that already has 2 significant figures is not written twice.
    const middle = exactCut && shown === answer ? "" : ` = ${shown}${exactCut ? "" : "\\ldots"}\\%`;
    out.set(
      `\\dfrac{${show(N, 0, 0, { tex: true })} - 65\\,000}{65\\,000} \\times 100\\%${middle} = \\underline{\\underline{${answer}\\%}}\\ \\text{(cor. to 2 sig. fig.)}`,
      null,
      `The increase is ${sp(inc)}: ${whole === pct ? `exactly ${whole}` : `between ${whole} and ${whole + 1}`} blocks of 650. The 3rd significant figure is ${digit} (${digit >= 5 ? "5 or more" : "less than 5"}), so the 2nd one ${digit >= 5 ? "goes up by 1" : "stays"}.`,
    );
  }
  draw();
}

export const RHOMBUS = { q1, q4, q11, q13, q14, q15 };

/** For the tools page: the green rhombus tools of this file, in question order. */
export const RHOMBUS_TOOLS = [
  { id: "q1", title: "One number rounded three ways" },
  { id: "q4", title: "Donations: enough for $21\u00a0000?" },
  { id: "q11", title: "Greater than 230? Less than 290?" },
  { id: "q13", title: "Furniture: free delivery at $7000?" },
  { id: "q14", title: "Six gifts: is $500 enough?" },
  { id: "q15", title: "Percentage increase to 2 significant figures" },
];
