/**
 * Interactive graphics for S1 JM06 (B) Statistics I: one for every question
 * marked with a green rhombus.
 *   Q5   stem-and-leaf diagram with an unknown leaf x, then longest minus shortest;
 *   Q7   films: x from a fraction of the circle, then the number in each sector;
 *   Q11  exercise time: x from the angle sum, then the number in each sector;
 *   Q12  air conditioners: bars and a broken line, then income = price × number;
 *   Q14  build a back-to-back stem-and-leaf diagram and compare the two teams;
 *   Q16  double bar chart: boys and girls in four clubs.
 * House rules: docs/03-authoring-style.md (question card first, the solution's own letters,
 * green = works, red = fails, amber = the boundary).
 */

import { C, S, T, scene, clear, slider, readout, question, buttonRow } from "../../engine/widgets/kit.js";
import { seg, picks, yAxis, xCats, stemLeaf, comboLab, pieLab } from "../../engine/widgets/stats.js";

const tsp = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
const sp = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/* ---------- Q5: swimming times with an unknown leaf ---------- */

function q5(root) {
  let x = 3;
  let ends = false;
  const svg = scene(640, 212);
  const r = readout();
  const s = slider({ label: "x", min: 0, max: 6, step: 1, value: 3, play: false });
  s.on((v) => { x = v; ends = false; draw(); });
  root.append(
    question("The stem-and-leaf diagram shows the swimming times (in min) of a group of elderly. $3$ elderly swim for $50$ minutes.", [
      "(a) Find $x$. The leaves are in ascending order, so $x$ is from $0$ to $6$.",
      "(b) Find the difference between the longest and the shortest swimming time.",
    ]),
    s.el,
    svg,
    r.el,
    buttonRow([
      ["(a) Set x = 0", () => { s.set(0); }],
      ["(b) Longest and shortest", () => { s.set(0); ends = true; draw(); }],
    ]),
  );

  function draw() {
    clear(svg);
    const rows = [[0, 5], [0, 0, 5, 8], [0, 0, x, 6, 6, 7], [0, 0, 2, 5, 7], [2, 5, 5]];
    const fifties = rows[2].filter((v) => v === 0).length;
    const ok = fifties === 3;
    stemLeaf(svg, {
      x: 250,
      y: 8,
      stems: [3, 4, 5, 6, 7],
      right: rows,
      head: ["Stem (10 min)", "Leaf (1 min)"],
      row: 30,
      step: 26,
      paint: (side, i, k, v) => {
        if (ends) return (i === 0 && k === 0) || (i === 4 && k === 2) ? C.blue : null;
        if (i !== 2) return null;
        if (k === 2) return ok ? C.green : C.amber;
        return v === 0 ? C.green : null;
      },
    });
    if (ends) {
      r.set("75 - 30 = 45\\ \\text{min}", null, "The shortest time is the first leaf, 30 min. The longest time is the last leaf, 75 min.");
      return;
    }
    r.set(`\\text{Leaves 0 on stem 5: } ${fifties}`, ok, ok ? "With x = 0 there are three leaves 0 on stem 5: three elderly swim for 50 minutes." : `With x = ${x} the diagram shows 5${x} min there, and only 2 elderly swim for 50 minutes.`, { yes: "3 swim for 50 min", no: "not 3" });
  }
  draw();
}

/* ---------- Q7: favourite types of films ---------- */

const FILMS = [
  { name: "Others", color: C.grey, angle: 18 },
  { name: "Comedy", color: C.amber, rest: true },
  { name: "Romance", color: C.pink, angle: 90 },
  { name: "Action", color: C.blue, angle: 72 },
  { name: "Horror", color: C.green, k: 1 },
];

function q7(root) {
  pieLab(root, {
    ask: "The pie chart shows the favourite types of films of a group of students. $\\dfrac{1}{5}$ of the students chose horror films, and its sector is $x$.",
    lets: ["(a) Find $x$.", "(b) $15$ students chose romance films. Find the total number of students, and the number who chose comedy."],
    sectors: FILMS,
    shareTab: "Number of students",
    find: {
      min: 36,
      max: 108,
      step: 12,
      start: 36,
      answer: 72,
      check: (x) => ({
        latex: `\\dfrac{${x}^\\circ}{360^\\circ} = ${x === 72 ? "\\dfrac{1}{5}" : (x / 360).toFixed(2).replace(/0$/, "")}`,
        ok: x === 72,
        caption: x === 72 ? "One fifth of the students is one fifth of the full turn: x = 360° × 1/5 = 72°." : `The horror sector must be 1/5 = 0.2 of the circle. ${x < 72 ? "Make x larger." : "Make x smaller."}`,
      }),
    },
    share: (i, list) => {
      if (i === 2) return { latex: "y \\times \\dfrac{90^\\circ}{360^\\circ} = 15\\quad\\Rightarrow\\quad y = 60", caption: "Romance is a quarter of the circle and stands for 15 students, so the whole circle is 60 students." };
      const extra = i === 1 ? " Comedy takes what is left: 360° − 18° − 72° − 72° − 90° = 108°." : "";
      return { latex: `60 \\times \\dfrac{${list[i]}^\\circ}{360^\\circ} = ${(60 * list[i]) / 360}`, caption: `${FILMS[i].name} takes ${list[i]}° of the 360°, so it has the same fraction of the 60 students.${extra}` };
    },
  });
}

/* ---------- Q11: time spent on exercise ---------- */

const HOURS = [
  { name: "less than 1 h", color: C.grey, angle: 5 },
  { name: "1 h – 3 h", color: C.pink, angle: 120 },
  { name: "4 h – 6 h", color: C.blue, k: 2 },
  { name: "7 h – 9 h", color: C.green, k: 1 },
  { name: "more than 9 h", color: C.amber, angle: 10 },
];

function q11(root) {
  pieLab(root, {
    ask: "The pie chart shows the time spent on exercise each week by a group of teenagers. The sectors are $5^\\circ$, $10^\\circ$, $x$, $2x$ and $120^\\circ$.",
    lets: ["(a) Find $x$.", "(b) $600$ teenagers spent $1$ h $-$ $3$ h. Find the number in the group, and the difference between $1$ h $-$ $3$ h and $7$ h $-$ $9$ h."],
    sectors: HOURS,
    shareTab: "Number of teenagers",
    find: {
      min: 45,
      max: 105,
      step: 5,
      start: 45,
      answer: 75,
      check: (x, sum) => ({
        latex: `5^\\circ + 10^\\circ + ${x}^\\circ + ${2 * x}^\\circ + 120^\\circ = ${sum}^\\circ`,
        ok: sum === 360,
        caption: sum === 360 ? "The five sectors fill the circle exactly: 3x = 225°, so x = 75°." : sum < 360 ? `The sectors leave a gap of ${360 - sum}°. Make x larger.` : `The sectors need ${sum - 360}° more than a full turn. Make x smaller.`,
      }),
    },
    share: (i, list) => {
      if (i === 1) return { latex: "y \\times \\dfrac{120^\\circ}{360^\\circ} = 600\\quad\\Rightarrow\\quad y = 1\\,800", caption: "1 h – 3 h is a third of the circle and stands for 600 teenagers, so the whole circle is 1 800 teenagers." };
      const n = (1800 * list[i]) / 360;
      const extra = i === 3 ? " Difference from 1 h – 3 h: 600 − 375 = 225." : "";
      return { latex: `1\\,800 \\times \\dfrac{${list[i]}^\\circ}{360^\\circ} = ${tsp(n)}`, caption: `This sector takes ${list[i]}° of the 360°, so it has the same fraction of the 1 800 teenagers.${extra}` };
    },
  });
}

/* ---------- Q12: air conditioners ---------- */

const SOLD = [380, 400, 340, 300];
const PRICE = [3200, 4000, 4200, 3400];

function q12(root) {
  comboLab(root, {
    ask: "The chart shows the numbers of air conditioners sold (bars) and their average prices (broken line) in a shop last year.",
    lets: [
      "(a) In which quarter was the number sold the highest? What was the average price then?",
      "(b) In which quarter was the average price the lowest? How far is it below the highest price?",
      "(c) The manager claims the income was the highest in the 3rd quarter. Do you agree?",
    ],
    cats: ["1st", "2nd", "3rd", "4th"],
    catName: "Quarter",
    bars: { name: "Number of air conditioners sold", short: "sold", values: SOLD, min: 200, max: 500, step: 100, brk: true, title: "Number sold", tex: (v) => `${v}\\ \\text{sold}` },
    line: { name: "Average price", short: "price", values: PRICE, min: 3000, max: 4500, step: 500, brk: true, title: "Average price ($)", show: (v) => (v % 500 ? `$${sp(v)}` : String(v)), tex: (v) => `\\$${tsp(v)}` },
    parts: [
      { label: "(a) Most sold", pick: 1, say: "The tallest bar is the 2nd quarter: 400 sold. The cross above it reads $4 000 on the right scale." },
      { label: "(b) Lowest price", pick: 0, say: "The lowest cross is the 1st quarter: $3 200. The highest is $4 200, so the difference is $4 200 − $3 200 = $1 000." },
    ],
    derive: {
      name: "Income",
      label: "(c) Income of each quarter",
      f: (i) => SOLD[i] * PRICE[i],
      show: (v) => `$${sp(v)}`,
      latex: (i) => `\\$${tsp(PRICE[i])} \\times ${SOLD[i]} = \\$${tsp(SOLD[i] * PRICE[i])}`,
      say: "Income = average price × number sold. The 2nd quarter has the highest income, not the 3rd, so the claim is disagreed. Tap a quarter to see its working.",
    },
  });
}

/* ---------- Q14: build the back-to-back diagram ---------- */

const TEAM_A = [35, 43, 38, 52, 31, 47, 33, 36, 42, 44];
const TEAM_B = [45, 49, 50, 54, 36, 44, 48, 32, 41, 38];
const leaves = (data) => [3, 4, 5].map((stem) => data.filter((v) => Math.floor(v / 10) === stem).map((v) => v % 10).sort((a, b) => a - b));

function q14(root) {
  let n = 0;
  let limit = null;
  const svg = scene(640, 246);
  const r = readout();
  const s = slider({ label: "Students placed", min: 0, max: 10, step: 1, value: 0, fmt: (v) => `${v} of 10` });
  s.on((v) => { n = v; limit = null; draw(); });
  root.append(
    question("The table shows the time (in s) taken by $10$ students in team $A$ and team $B$ to finish a task.", [
      "(a) Draw a back-to-back stem-and-leaf diagram.",
      "(b) Students taking shorter than $40$ s enter the next round. Find the difference between the two teams.",
      "(c) Which team finishes the task faster on the whole?",
    ]),
    s.el,
    svg,
    r.el,
    buttonRow([
      ["(a) Place all 10", () => { s.set(10); }],
      ["(b) Shorter than 40 s", () => { s.set(10); limit = 40; draw(); }],
    ]),
  );

  function draw() {
    clear(svg);
    // The two rows of the printed table.
    [["Team A", TEAM_A, C.pink], ["Team B", TEAM_B, C.blue]].forEach(([name, data, color], rowAt) => {
      const y = 22 + rowAt * 30;
      T(svg, 70, y + 5, name, { "text-anchor": "end", "font-size": 12, "font-weight": 700, fill: color });
      data.forEach((v, i) => {
        const cx = 100 + i * 50;
        const cur = i === n - 1;
        S("rect", { x: cx - 20, y: y - 12, width: 40, height: 24, rx: 5, fill: cur ? C.amberSoft : "#fff", stroke: cur ? C.amber : "#cfc8b8", "stroke-width": cur ? 2 : 1 }, svg);
        T(svg, cx, y + 5, v, { "text-anchor": "middle", "font-size": 13, "font-weight": cur ? 700 : 400, fill: i < n - 1 ? "#b3ad9f" : C.line });
      });
    });
    const a = leaves(TEAM_A.slice(0, n));
    const b = leaves(TEAM_B.slice(0, n));
    const newA = n ? TEAM_A[n - 1] : null;
    const newB = n ? TEAM_B[n - 1] : null;
    stemLeaf(svg, {
      x: 320,
      y: 78,
      stems: [3, 4, 5],
      left: a,
      right: b,
      head: ["Stem (10 s)", "Leaf (1 s)"],
      names: ["Team A", "Team B"],
      row: 30,
      step: 26,
      paint: (side, i, k, v) => {
        const value = (3 + i) * 10 + v;
        if (limit != null) return value < limit ? C.green : null;
        if (n === 10) return null;
        const list = side === "left" ? a[i] : b[i];
        return value === (side === "left" ? newA : newB) && list.indexOf(v) === k ? C.amber : null;
      },
    });
    if (limit != null) {
      r.set("5 - 3 = 2", null, "Shorter than 40 s is stem 3: five leaves for team A and three for team B. More of team A are under 40 s, so team A is faster on the whole.");
      return;
    }
    if (n === 0) r.set("\\text{Place the first pair}", null, "Slide, or press ▶. The tens digit is the stem and the units digit is the leaf.");
    else if (n === 10) r.set("\\text{10 leaves on each side}", true, "Every time is placed once. The leaves of each stem run in ascending order outwards from the stem.", { yes: "all placed" });
    else r.set(`${newA} \\to ${Math.floor(newA / 10)}\\,|\\,${newA % 10}\\qquad ${newB} \\to ${Math.floor(newB / 10)}\\,|\\,${newB % 10}`, null, `Team A's ${newA} goes on the left of stem ${Math.floor(newA / 10)}; team B's ${newB} goes on the right of stem ${Math.floor(newB / 10)}.`);
  }
  draw();
}

/* ---------- Q16: boys and girls in four clubs ---------- */

const CLUBS = ["Art", "Science", "Chess", "Reading"];
const BOYS = [25, 30, 20, 16];
const GIRLS = [35, 8, 18, 20];

function q16(root) {
  let sel = null;
  let totals = false;
  const svg = scene(640, 320);
  const r = readout();
  const row = picks(CLUBS.map((c) => `${c} club`), (i) => { sel = i; totals = false; draw(); });
  root.append(
    question("The table shows the numbers of boys and girls in four clubs: Art $25$, $35$; Science $30$, $8$; Chess $20$, $18$; Reading $16$, $20$. Draw a chart to show the two sets of data.", [
      "Two sets of data over the same clubs: a double bar chart, with a key for the two colours.",
    ]),
    row.el,
    svg,
    r.el,
    buttonRow([
      ["Biggest difference", () => { sel = 1; totals = false; row.set(1); draw(); }],
      ["All boys and all girls", () => { totals = true; sel = null; row.set(null); draw(); }],
    ]),
  );

  function draw() {
    clear(svg);
    const x0 = 90;
    const x1 = 560;
    const top = 62;
    const bottom = 266;
    const Y = yAxis(svg, { x: x0, top, bottom, min: 0, max: 40, step: 10, title: "Number of participants", grid: [x0, x1] });
    const X = xCats(svg, { x: x0, w: x1 - x0, y: bottom, cats: CLUBS, title: "Club" });
    CLUBS.forEach((c, i) => {
      const on = sel === i || totals;
      const g = S("g", { style: "cursor:pointer" }, svg);
      g.addEventListener("click", () => { sel = i; totals = false; row.set(i); draw(); });
      [[BOYS[i], C.blue, -30], [GIRLS[i], C.pink, 0]].forEach(([v, color, dx]) => {
        S("rect", { x: X(i) + dx, y: Y(v), width: 30, height: bottom - Y(v), fill: color, "fill-opacity": on ? 0.85 : 0.4, stroke: color, "stroke-width": 1.2 }, g);
        if (on) T(g, X(i) + dx + 15, Y(v) - 5, v, { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: color });
      });
    });
    S("rect", { x: x0, y: 8, width: 12, height: 12, fill: C.blue, "fill-opacity": 0.85 }, svg);
    T(svg, x0 + 18, 18.5, "Boys", { "font-size": 11.5, "font-weight": 700, fill: C.blue });
    S("rect", { x: x0 + 70, y: 8, width: 12, height: 12, fill: C.pink, "fill-opacity": 0.85 }, svg);
    T(svg, x0 + 88, 18.5, "Girls", { "font-size": 11.5, "font-weight": 700, fill: C.pink });
    if (totals) {
      r.set("25 + 30 + 20 + 16 = 91\\qquad 35 + 8 + 18 + 20 = 81", null, "Add the blue bars and add the pink bars: 91 boys and 81 girls take part.");
      return;
    }
    if (sel == null) {
      r.set("\\text{Tap a club}", null, "Each club has two bars side by side: blue for boys and pink for girls. Bars of one club touch; clubs are spaced apart.");
      return;
    }
    const d = BOYS[sel] - GIRLS[sel];
    const big = Math.max(BOYS[sel], GIRLS[sel]);
    const small = Math.min(BOYS[sel], GIRLS[sel]);
    seg(svg, x0, Y(big), X(sel) + (d > 0 ? -30 : 0), Y(big), { stroke: d > 0 ? C.blue : C.pink, "stroke-width": 1.4, "stroke-dasharray": "5 4" });
    seg(svg, x0, Y(small), X(sel) + (d > 0 ? 0 : -30), Y(small), { stroke: d > 0 ? C.pink : C.blue, "stroke-width": 1.4, "stroke-dasharray": "5 4" });
    r.set(`${big} - ${small} = ${big - small}`, null, `${CLUBS[sel]} club: ${BOYS[sel]} boys and ${GIRLS[sel]} girls, so ${big - small} more ${d > 0 ? "boys" : "girls"}.${sel === 1 ? " This is the biggest difference of the four clubs." : ""}`);
  }
  draw();
}

const REGISTRY = { q5, q7, q11, q12, q14, q16 };

/** Every tool of this paper, in question order, for the tools page (tools.html). */
export const TOOLS = [
  { id: "q5", title: "Stem-and-leaf: the unknown leaf", mark: "rhombus" },
  { id: "q7", title: "Pie chart: a fraction of the circle", mark: "rhombus" },
  { id: "q11", title: "Pie chart: x and 2x", mark: "rhombus" },
  { id: "q12", title: "Bars and a broken line: income", mark: "rhombus" },
  { id: "q14", title: "Build a back-to-back stem-and-leaf", mark: "rhombus" },
  { id: "q16", title: "Double bar chart: boys and girls", mark: "rhombus" },
];

export function hasGraphic(id) {
  return Boolean(REGISTRY[id]);
}

export function mountGraphic(id, root) {
  REGISTRY[id]?.(root);
}
