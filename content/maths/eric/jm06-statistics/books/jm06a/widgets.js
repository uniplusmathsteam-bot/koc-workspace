/**
 * Interactive graphics for S1 JM06 (A) Statistics I: one for every question
 * marked with a green rhombus.
 *   Q1   counted or measured: discrete and continuous data on a number line;
 *   Q4   tally the 40 employees into groups, then read the table;
 *   Q8   warm packs: bars on the left scale, the broken line on the right scale;
 *   Q12  family spending: the angles add up to 360°, then each sector's share;
 *   Q13  two broken lines: the decrease of each, and the widest gap;
 *   Q17  back-to-back stem-and-leaf diagram: count, lowest score, pass rate;
 *   Q18  (the second "17", page 11) the first class from its class mark, then the pie chart.
 * House rules: docs/03-authoring-style.md (question card first, the solution's own letters,
 * green = works, red = fails, amber = the boundary).
 */

import { C, S, T, H, scene, clear, axis, pin, slider, readout, question, buttonRow, fmt } from "../../engine/widgets/kit.js";
import { seg, picks, yAxis, cross, broken, drawPie, stemLeaf, comboLab, pieLab } from "../../engine/widgets/stats.js";

const tsp = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");

/* ---------- Q1: discrete or continuous ---------- */

const CASES = [
  { tab: "(a)", text: "The highest temperature.", kind: "c", min: 28, max: 34, unit: "°C", why: "Temperature is measured. It can be 31 °C, 31.4 °C or 31.47 °C: any value in a range." },
  { tab: "(b)", text: "Michael's total score in the examination.", kind: "d", min: 60, max: 66, unit: "marks", why: "A score is counted in marks: 63, 64, 65. It jumps from one value to the next." },
  { tab: "(c)", text: "The number of oranges inside a box.", kind: "d", min: 20, max: 26, unit: "oranges", why: "Oranges are counted: 23 or 24, never 23.5." },
  { tab: "(d)", text: "The height of Form 1 students.", kind: "c", min: 150, max: 156, unit: "cm", why: "Height is measured. Between 152 cm and 153 cm there are 152.3 cm, 152.38 cm and so on." },
  { tab: "(e)", text: "The monthly occupancy rate of the hotels in Hong Kong.", kind: "c", min: 80, max: 86, unit: "%", why: "A rate can be 84 %, 84.5 % or 84.52 %: any value in a range." },
  { tab: "(f)", text: "The number of students in the secondary schools in Hong Kong.", kind: "d", min: 700, max: 706, unit: "students", why: "Students are counted one by one: whole numbers only." },
];

function q1(root) {
  let at = 0;
  let guess = null;
  const svg = scene(640, 150);
  const r = readout();
  const said = H("p", { class: "g-intro" });
  const row = picks(CASES.map((c) => c.tab), (i) => { at = i; guess = null; draw(); });
  row.set(0);
  root.append(
    question("Is each kind of data discrete or continuous?", [
      "Discrete: found by counting. Only separate values are possible.",
      "Continuous: found by measuring. Any value within a range is possible.",
    ]),
    row.el,
    said,
    buttonRow([
      ["Discrete", () => { guess = "d"; draw(); }],
      ["Continuous", () => { guess = "c"; draw(); }],
    ]),
    svg,
    r.el,
  );

  function draw() {
    const c = CASES[at];
    said.textContent = `${c.tab} ${c.text}`;
    clear(svg);
    const y = 86;
    const X = axis(svg, { x: 70, y, w: 470, min: c.min, max: c.max, step: 1 });
    T(svg, 560, y + 19, c.unit, { "font-size": 11, fill: "#444" });
    if (guess == null) {
      T(svg, 305, 40, "Which values can this data take?", { "text-anchor": "middle", "font-size": 13, fill: C.grey });
      r.set("\\text{Discrete or continuous?}", null, "Ask yourself: is it counted, or is it measured?");
      return;
    }
    const right = guess === c.kind;
    const color = right ? C.green : C.red;
    if (c.kind === "d") {
      for (let v = c.min; v <= c.max; v++) S("circle", { cx: X(v), cy: y, r: 6.5, fill: color, stroke: "#fff", "stroke-width": 1.5 }, svg);
      T(svg, 305, 40, "Only the dots are possible: nothing in between", { "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: color });
    } else {
      S("rect", { x: X(c.min), y: y - 6, width: X(c.max) - X(c.min), height: 12, rx: 6, fill: color, "fill-opacity": 0.8 }, svg);
      T(svg, 305, 40, "Every point of the line is possible", { "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: color });
    }
    const name = c.kind === "d" ? "Discrete" : "Continuous";
    r.set(`\\text{${right ? name : `It is ${name.toLowerCase()}`}}`, right, c.why, { yes: "correct", no: "try again" });
  }
  draw();
}

/* ---------- Q4: tally the years of service ---------- */

const YEARS = [1, 24, 2, 8, 7, 2, 3, 4, 3, 6, 9, 12, 15, 3, 4, 11, 4, 8, 10, 5, 20, 11, 19, 8, 18, 5, 22, 15, 10, 7, 6, 25, 16, 7, 18, 3, 13, 22, 12, 2];
const GROUPS = [[1, 5], [6, 10], [11, 15], [16, 20], [21, 25]];
const groupOf = (v) => GROUPS.findIndex(([lo, hi]) => v >= lo && v <= hi);

/** Tally marks for n at (x, y): gates of five, then single strokes. */
function tallyMarks(svg, x, y, n, color) {
  let px = x;
  for (let k = 0; k < Math.floor(n / 5); k++) {
    for (let i = 0; i < 4; i++) seg(svg, px + i * 5, y - 8, px + i * 5, y + 8, { stroke: color, "stroke-width": 1.6 });
    seg(svg, px - 3, y + 6, px + 18, y - 6, { stroke: color, "stroke-width": 1.6 });
    px += 28;
  }
  for (let i = 0; i < n % 5; i++) seg(svg, px + i * 5, y - 8, px + i * 5, y + 8, { stroke: color, "stroke-width": 1.6 });
}

function q4(root) {
  let n = 0;
  let mark = null;
  const svg = scene(640, 236);
  const r = readout();
  const s = slider({ label: "Data read", min: 0, max: 40, step: 1, value: 0, fmt: (v) => `${v} of 40` });
  s.on((v) => { n = v; mark = null; draw(); });
  root.append(
    question("The years of service of $40$ employees are grouped as $1 - 5$, $6 - 10$, … Read the data one by one and tally each value in its group.", [
      "(b) Which group has the lowest number of employees?",
      "(c) An award goes to those with at least $16$ years. How many get it?",
    ]),
    s.el,
    svg,
    r.el,
    buttonRow([
      ["(a) Tally all 40", () => { s.set(40); }],
      ["(b) Lowest frequency", () => { s.set(40); mark = "lo"; draw(); }],
      ["(c) At least 16 years", () => { s.set(40); mark = "al"; draw(); }],
    ]),
  );

  function draw() {
    clear(svg);
    const freq = GROUPS.map(() => 0);
    YEARS.slice(0, n).forEach((v) => { freq[groupOf(v)]++; });
    const now = n ? YEARS[n - 1] : null;
    const g = now == null ? -1 : groupOf(now);
    // The data, read row by row.
    YEARS.forEach((v, i) => {
      const cx = 30 + (i % 8) * 31;
      const cy = 52 + Math.floor(i / 8) * 30;
      const cur = i === n - 1;
      S("rect", { x: cx - 14, y: cy - 13, width: 28, height: 26, rx: 5, fill: cur ? C.amberSoft : "#fff", stroke: cur ? C.amber : "#cfc8b8", "stroke-width": cur ? 2 : 1 }, svg);
      T(svg, cx, cy + 5, v, { "text-anchor": "middle", "font-size": 13, "font-weight": cur ? 700 : 400, fill: i < n - 1 ? "#b3ad9f" : C.line });
    });
    // The frequency distribution table.
    const tx = 300;
    T(svg, tx + 44, 26, "Years of service", { "text-anchor": "middle", "font-size": 11.5, "font-weight": 700 });
    T(svg, tx + 170, 26, "Tally", { "text-anchor": "middle", "font-size": 11.5, "font-weight": 700 });
    T(svg, tx + 290, 26, "Frequency", { "text-anchor": "middle", "font-size": 11.5, "font-weight": 700 });
    const least = Math.min(...freq);
    GROUPS.forEach(([lo, hi], i) => {
      const y = 52 + i * 30;
      const hit = (mark === "lo" && freq[i] === least) || (mark === "al" && lo >= 16);
      const color = mark === "lo" && hit ? C.pink : mark === "al" && hit ? C.amber : i === g && mark == null ? C.amber : null;
      S("rect", { x: tx, y: y - 14, width: 330, height: 28, rx: 5, fill: color ? `${color}26` : "#fff", stroke: color || "#cfc8b8", "stroke-width": color ? 2 : 1 }, svg);
      T(svg, tx + 44, y + 5, `${lo} – ${hi}`, { "text-anchor": "middle", "font-size": 13 });
      tallyMarks(svg, tx + 104, y, freq[i], color === C.pink ? C.pink : C.ink);
      T(svg, tx + 290, y + 5, freq[i], { "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: color === C.pink ? C.pink : C.line });
    });
    T(svg, tx + 170, 212, "Total", { "text-anchor": "middle", "font-size": 12, fill: "#555" });
    T(svg, tx + 290, 212, n, { "text-anchor": "middle", "font-size": 14, "font-weight": 700 });
    if (mark === "lo") r.set("\\text{The group } 21 - 25", null, "Its frequency, 4, is the smallest in the table.");
    else if (mark === "al") r.set("5 + 4 = 9", null, "At least 16 years means 16 or more: the groups 16 – 20 and 21 – 25. 9 employees get the award.");
    else if (n === 0) r.set("\\text{Read the first value}", null, "Slide, or press ▶, to read the data one value at a time.");
    else if (n === 40) r.set("13 + 11 + 7 + 5 + 4 = 40", true, "Every value is tallied once, so the frequencies add up to 40.", { yes: "all 40 counted" });
    else r.set(`${now}\\ \\text{is in the group}\\ ${GROUPS[g][0]} - ${GROUPS[g][1]}`, null, `Value ${n} of 40: one more stroke for that group. Every fifth stroke crosses the gate.`);
  }
  draw();
}

/* ---------- Q8: warm packs and temperature ---------- */

function q8(root) {
  comboLab(root, {
    ask: "The chart shows the sales volumes of warm packs (bars) and the monthly average temperatures (broken line) in the past $4$ months.",
    lets: [
      "(a) In which month was the sales volume the lowest? What was the average temperature then?",
      "(b) In which month was the average temperature the lowest? What was the sales volume then?",
    ],
    cats: ["Sep", "Oct", "Nov", "Dec"],
    catName: "Month",
    bars: { name: "Sales volume of warm packs", short: "sales", values: [560, 600, 680, 750], min: 500, max: 860, last: 800, step: 100, brk: true, title: "Sales volume of warm packs", tex: (v) => `${v}\\ \\text{packs}` },
    line: { name: "Average temperature", short: "temperature", values: [21.4, 20.6, 19.3, 18.5], min: 18, max: 21.6, last: 21, step: 1, brk: true, title: "Average temperature (°C)", show: (v) => (Number.isInteger(v) ? String(v) : `${v} °C`), tex: (v) => `${v}\\,^\\circ\\text{C}` },
    parts: [
      { label: "(a) Lowest sales", pick: 0, say: "The shortest bar is September: 560 packs. The cross above it reads 21.4 °C on the right scale." },
      { label: "(b) Lowest temperature", pick: 3, say: "The lowest cross is December: 18.5 °C. The bar under it reads 750 packs on the left scale." },
    ],
  });
}

/* ---------- Q12: family spending ---------- */

const SPEND = [
  { name: "Others", color: C.amber, k: 1 },
  { name: "Savings", color: C.green, angle: 50 },
  { name: "Food", color: C.pink, angle: 80 },
  { name: "Transport", color: C.grey, angle: 30 },
  { name: "Rent", color: C.blue, angle: 90 },
];

function q12(root) {
  pieLab(root, {
    ask: "The pie chart shows how a family spent its monthly income of $\\$7\\,200$. The sector for Others is $x^\\circ$.",
    lets: ["(a) Find $x$: the angles at the centre add up to $360^\\circ$.", "(b) Find the money spent on rent and on food."],
    sectors: SPEND,
    shareTab: "Money spent",
    find: {
      min: 60,
      max: 160,
      step: 10,
      start: 60,
      answer: 110,
      check: (x, sum) => ({
        latex: `${x}^\\circ + 50^\\circ + 80^\\circ + 30^\\circ + 90^\\circ = ${sum}^\\circ`,
        ok: sum === 360,
        caption: sum === 360 ? "The five sectors fill the circle exactly, so x = 110." : sum < 360 ? `The sectors leave a gap of ${360 - sum}°. Make x larger.` : `The sectors need ${sum - 360}° more than a full turn. Make x smaller.`,
      }),
    },
    share: (i, list) => {
      const money = (7200 * list[i]) / 360;
      return {
        latex: `\\$7\\,200 \\times \\dfrac{${list[i]}^\\circ}{360^\\circ} = \\$${tsp(money)}`,
        caption: `${SPEND[i].name} takes ${list[i]}° of the 360°, so it gets the same fraction of the income.`,
      };
    },
  });
}

/* ---------- Q13: the weights of Gigi and Patsy ---------- */

const GIGI = [142, 142, 141, 139, 140, 139, 138];
const PATSY = [140, 139.6, 139.2, 138.8, 138.6, 137.8, 137];

function q13(root) {
  let day = 1;
  let ends = false;
  let said = "";
  const svg = scene(640, 330);
  const r = readout();
  const s = slider({ label: "Day", min: 1, max: 7, step: 1, value: 1, fmt: (v) => `day ${v}` });
  s.on((v) => { day = v; ends = false; said = ""; draw(); });
  root.append(
    question("Gigi and Patsy recorded their weights (in lbs) for $7$ days.", [
      "(a) Find the decrease in the weight of each from day $1$ to day $7$.",
      "(b) On which day was the difference between their weights the greatest?",
    ]),
    s.el,
    svg,
    r.el,
    buttonRow([
      ["(a) Day 1 and day 7", () => { s.set(7); ends = true; draw(); }],
      ["(b) The widest gap", () => { s.set(2); said = "The gap is the widest on day 2: Gigi has not started to lose weight, Patsy has."; draw(); }],
    ]),
  );

  function draw() {
    clear(svg);
    const x0 = 86;
    const x1 = 560;
    const top = 62;
    const bottom = 276;
    const Y = yAxis(svg, { x: x0, top, bottom, min: 137, max: 143, step: 1, brk: true, title: "Weight (lbs)", grid: [x0, x1] });
    seg(svg, x0, bottom, x1, bottom);
    const X = (d) => x0 + 44 + (d - 1) * 68;
    for (let d = 1; d <= 7; d++) T(svg, X(d), bottom + 16, d, { "text-anchor": "middle", "font-size": 11.5, "font-weight": d === day || (ends && d === 1) ? 700 : 400 });
    T(svg, (x0 + x1) / 2, bottom + 34, "Day", { "text-anchor": "middle", "font-size": 11, fill: "#555" });
    const show = ends ? [1, 7] : [day];
    for (const d of show) {
      const yg = Y(GIGI[d - 1]);
      const yp = Y(PATSY[d - 1]);
      seg(svg, X(d), top - 6, X(d), bottom, { stroke: "#b9b3a6", "stroke-width": 1.2, "stroke-dasharray": "4 4" });
      if (!ends) seg(svg, X(d), yg, X(d), yp, { stroke: C.amber, "stroke-width": 6, "stroke-linecap": "round", "stroke-opacity": 0.75 });
    }
    broken(svg, GIGI.map((v, i) => [X(i + 1), Y(v)]), C.pink, 2);
    broken(svg, PATSY.map((v, i) => [X(i + 1), Y(v)]), C.blue, 2);
    GIGI.forEach((v, i) => cross(svg, X(i + 1), Y(v), C.pink, show.includes(i + 1) ? 5.5 : 4));
    PATSY.forEach((v, i) => S("circle", { cx: X(i + 1), cy: Y(v), r: show.includes(i + 1) ? 5.5 : 4, fill: C.blue, stroke: "#fff", "stroke-width": 1.2 }, svg));
    cross(svg, x0 + 6, 14, C.pink, 4);
    T(svg, x0 + 18, 18.5, "Gigi", { "font-size": 11.5, "font-weight": 700, fill: C.pink });
    S("circle", { cx: x0 + 76, cy: 14, r: 4, fill: C.blue }, svg);
    T(svg, x0 + 88, 18.5, "Patsy", { "font-size": 11.5, "font-weight": 700, fill: C.blue });
    if (ends) {
      T(svg, x0, 42, "Gigi: 142 → 138", { "font-size": 13, "font-weight": 700, fill: C.pink });
      T(svg, x1, 42, "Patsy: 140 → 137", { "text-anchor": "end", "font-size": 13, "font-weight": 700, fill: C.blue });
      r.set("142 - 138 = 4\\quad\\text{and}\\quad 140 - 137 = 3", null, "Read each line at day 1 and at day 7. Gigi lost 4 lbs and Patsy lost 3 lbs.");
      return;
    }
    const g = GIGI[day - 1];
    const p = PATSY[day - 1];
    const gap = Math.round((g - p) * 10) / 10;
    const widest = Math.max(...GIGI.map((v, i) => Math.round((v - PATSY[i]) * 10) / 10));
    T(svg, x0, 42, `Day ${day}: Gigi ${g}`, { "font-size": 13, "font-weight": 700, fill: C.pink });
    T(svg, x1, 42, `Patsy ${p}`, { "text-anchor": "end", "font-size": 13, "font-weight": 700, fill: C.blue });
    r.set(`${g} - ${p} = ${gap}\\ \\text{lbs}`, gap === widest, said || (gap === widest ? "This is the widest gap of the 7 days." : "The amber bar is the difference on this day. Look for the day where it is the longest."), { yes: "the greatest difference", no: "not the greatest" });
  }
  draw();
}

/* ---------- Q17: test scores of S1A and S1B ---------- */

const STEMS17 = [4, 5, 6, 7, 8, 9, 10];
const S1A = [[], [0, 1, 4], [0, 2, 5, 5, 8], [0, 2, 4, 4, 6, 8, 9, 9], [1, 3, 7], [4, 5, 5, 8], [0, 0]];
const S1B = [[8], [2, 9], [4, 7, 9], [0, 3, 3, 4, 6, 9], [1, 2, 3, 5, 5, 7, 7, 8, 8], [0, 2, 2, 2, 4, 6, 9], [0, 0]];
const count = (rows, ok) => rows.reduce((s, row, i) => s + row.filter((v) => ok(STEMS17[i] * 10 + v)).length, 0);

function q17(root) {
  let pass = 60;
  let mode = "c";
  const svg = scene(640, 262);
  const r = readout();
  const s = slider({ label: "Passing score", min: 50, max: 100, step: 10, value: 60, fmt: (v) => String(v), play: false });
  s.on((v) => { pass = v; mode = "c"; draw(); });
  root.append(
    question("The back-to-back stem-and-leaf diagram shows the Mathematics test scores of S1A and S1B.", [
      "(a) How many students are there in each class?",
      "(b) What is the lowest score in each class?",
      "(c) The passing score is $60$. Find the percentage of students passing in each class.",
    ]),
    s.el,
    svg,
    r.el,
    buttonRow([
      ["(a) Count the leaves", () => { mode = "a"; draw(); }],
      ["(b) Lowest scores", () => { mode = "b"; draw(); }],
      ["(c) Passing score 60", () => { mode = "c"; s.set(60); }],
    ]),
  );

  function draw() {
    clear(svg);
    const firstA = S1A.findIndex((row) => row.length);
    const firstB = S1B.findIndex((row) => row.length);
    stemLeaf(svg, {
      x: 300,
      y: 6,
      stems: STEMS17,
      left: S1A,
      right: S1B,
      head: ["Stem (10 marks)", "Leaf (1 mark)"],
      names: ["S1A", "S1B"],
      row: 28,
      paint: (side, i, k) => {
        if (mode === "a") return side === "left" ? C.pink : C.blue;
        if (mode === "b") return k === 0 && i === (side === "left" ? firstA : firstB) ? C.amber : null;
        return STEMS17[i] * 10 >= pass ? C.green : C.red;
      },
    });
    if (mode === "a") {
      r.set("3 + 5 + 8 + 3 + 4 + 2 = 25\\quad\\text{and}\\quad 1 + 2 + 3 + 6 + 9 + 7 + 2 = 30", null, "Each leaf is one student. Count the leaves on each side: 25 in S1A and 30 in S1B.");
      return;
    }
    if (mode === "b") {
      r.set("\\text{S1A: } 50\\qquad\\text{S1B: } 48", null, "The lowest score is the first leaf of the first stem that has leaves, read outwards from the stem.");
      return;
    }
    const a = count(S1A, (v) => v >= pass);
    const b = count(S1B, (v) => v >= pass);
    r.set(`\\dfrac{${a}}{25} \\times 100\\% = ${fmt((a / 25) * 100, 1)}\\%\\qquad \\dfrac{${b}}{30} \\times 100\\% = ${fmt((b / 30) * 100, 1)}\\%`, null, `Green leaves are ${pass} or above: ${a} of 25 in S1A and ${b} of 30 in S1B pass.`);
  }
  draw();
}

/* ---------- Q18 (second "17"): the first class, then the pie chart ---------- */

const CLASSES = [
  { name: "1 – 5", f: 5, color: C.amber },
  { name: "6 – 10", f: 3, color: C.pink },
  { name: "11 – 15", f: 6, color: C.blue },
  { name: "16 – 20", f: 6, color: C.green },
];

function q18(root) {
  let mode = 0;
  let x = 3;
  let sel = 0;
  const svg = scene(640, 290);
  const r = readout();
  const s = slider({ label: "x", min: 2, max: 9, step: 1, value: 3, play: false });
  s.on((v) => { x = v; draw(); });
  const modes = picks(["(a) The first class", "(c) The pie chart"], (i) => { mode = i; draw(); });
  modes.set(0);
  const row = picks(CLASSES.map((c) => c.name), (i) => { sel = i; draw(); });
  row.set(0);
  root.append(
    question("The first class is $1 - x$ and its class mark is $3$. The frequencies of the four classes are $5$, $3$, $6$ and $6$.", [
      "(a) Find $x$, then the class boundaries and the class width.",
      "(c) Draw a pie chart: each angle is $360^\\circ$ times the class's share of the $20$ students.",
    ]),
    modes.el,
    s.el,
    row.el,
    svg,
    r.el,
    buttonRow([["Set x = 5", () => { mode = 0; modes.set(0); s.set(5); }]]),
  );

  function draw() {
    clear(svg);
    s.el.style.display = mode === 0 ? "" : "none";
    row.el.style.display = mode === 1 ? "" : "none";
    if (mode === 0) {
      const y = 170;
      const X = axis(svg, { x: 60, y, w: 520, min: 0, max: 10, step: 1 });
      const mark = (1 + x) / 2;
      const ok = mark === 3;
      S("rect", { x: X(1), y: y - 34, width: X(x) - X(1), height: 22, rx: 6, fill: ok ? C.greenSoft : C.amberSoft, stroke: ok ? C.green : C.amber, "stroke-width": 1.6 }, svg);
      T(svg, (X(1) + X(x)) / 2, y - 62, `class 1 – ${x}`, { "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: ok ? C.green : "#9a5b00" });
      for (const b of [0.5, x + 0.5]) seg(svg, X(b), y - 46, X(b), y + 8, { stroke: C.blue, "stroke-width": 1.6, "stroke-dasharray": "4 3" });
      T(svg, X(0.5), y - 84, "0.5", { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: C.blue });
      T(svg, X(x + 0.5), y - 84, String(x + 0.5), { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: C.blue });
      T(svg, 60, 30, "Blue: class boundaries", { "font-size": 11.5, fill: C.blue });
      pin(svg, X(mark), y, ok ? C.green : C.red, `mark ${fmt(mark, 1)}`, { up: false });
      r.set(`\\dfrac{1 + ${x}}{2} = ${fmt(mark, 1)}`, ok, ok ? "The class mark is the middle of the class. Class 1 – 5: boundaries 0.5 and 5.5, class width 5.5 − 0.5 = 5." : "The class mark is the middle of the class. Move x until the middle is 3.", { yes: "class mark 3", no: "not 3" });
      return;
    }
    drawPie(svg, {
      cx: 320,
      cy: 146,
      r: 112,
      sel,
      onPick: (i) => { sel = i; row.set(i); draw(); },
      sectors: CLASSES.map((c) => ({ name: c.name, color: c.color, angle: (360 * c.f) / 20 })),
    });
    const c = CLASSES[sel];
    r.set(`360^\\circ \\times \\dfrac{${c.f}}{20} = ${(360 * c.f) / 20}^\\circ`, null, `${c.f} of the 20 students got ${c.name} marks, so this sector takes the same fraction of the full turn.`);
  }
  draw();
}

const REGISTRY = { q1, q4, q8, q12, q13, q17, q18 };

/** Every tool of this paper, in question order, for the tools page (tools.html). */
export const TOOLS = [
  { id: "q1", title: "Counted or measured?", mark: "rhombus" },
  { id: "q4", title: "Tally the data into groups", mark: "rhombus" },
  { id: "q8", title: "Bars and a broken line: two scales", mark: "rhombus" },
  { id: "q12", title: "Pie chart: angles add up to 360°", mark: "rhombus" },
  { id: "q13", title: "Two broken lines: decrease and widest gap", mark: "rhombus" },
  { id: "q17", title: "Back-to-back stem-and-leaf: pass rate", mark: "rhombus" },
  { id: "q18", label: "Q17 (p.11)", title: "Class mark, then the pie chart", mark: "rhombus" },
];

export function hasGraphic(id) {
  return Boolean(REGISTRY[id]);
}

export function mountGraphic(id, root) {
  REGISTRY[id]?.(root);
}
