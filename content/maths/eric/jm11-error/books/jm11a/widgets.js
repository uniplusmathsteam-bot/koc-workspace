/**
 * Interactive graphics for S2 JM11 (A) Error: one for every question marked with a green rhombus.
 *   Q2   one segment on two rulers: the reading goes to the nearest mark;
 *   Q5   ruler, measuring cylinder and stopwatch: the error is never more than half a division;
 *   Q10  one can, then five cans; test each weight against the range;
 *   Q12  the maximum absolute error as a share of the measured value;
 *   Q19  the measured value halfway between the two limits;
 *   Q20  bread cut into 4 pieces, against 61 mm;
 *   Q22  the ranges of AB and CD on one line: find a counter-example;
 *   Q23  a cloth whose sides move within their limits, against 950 cm².
 * House rules: docs/03-authoring-style.md.
 */

import { C, S, T, scene, clear, axis, pin, slider, readout, question, tabs, buttonRow } from "../../engine/widgets/kit.js";
import { AMBER_TEXT, chooser, dim, rangeLab, rangeLine, snap, trim, words } from "../../engine/widgets/error.js";

/* ---------- Q2: one segment, two rulers ---------- */

function q2(root) {
  let len = 2.2;
  const svg = scene(640, 268);
  const r = readout();
  const s = slider({ label: "Actual length of AB", min: 1.6, max: 3, step: 0.02, value: len, fmt: (v) => `${v.toFixed(2)} cm`, play: false });
  s.on((v) => { len = v; draw(); });
  root.append(
    question("Line segment $AB$ is measured by two rulers. Each reading is taken at the nearest mark.", [
      "Ruler $X$: scale interval $0.25$ cm. Ruler $Y$: scale interval $0.5$ cm.",
      "Slide the actual length. Which reading stays closer to it?",
    ]),
    s.el,
    svg,
    r.el,
    buttonRow([["The segment in the question", () => s.set(2.2)], ["Largest error of ruler Y", () => s.set(2.26)]]),
  );

  function ruler(y, name, step, color) {
    const x0 = 90;
    const px = 118;
    const X = (v) => x0 + v * px;
    const read = snap(len, step);
    // The band: every length that gives this reading.
    S("rect", { x: X(read - step / 2), y: y - 8, width: step * px, height: 66, fill: color, opacity: 0.16 }, svg);
    S("rect", { x: x0 - 14, y, width: 4 * px + 36, height: 52, rx: 4, fill: "#fff3c4", stroke: "#b9a14a", "fill-opacity": 0.75 }, svg);
    for (let k = 0; k <= Math.round(4 / step); k++) {
      const v = k * step;
      const whole = Number.isInteger(v);
      const here = Math.abs(v - read) < 1e-9;
      S("line", { x1: X(v), y1: y, x2: X(v), y2: y + (whole ? 20 : 12), stroke: here ? color : C.line, "stroke-width": here ? 3.4 : 1.2 }, svg);
      if (whole) words(svg, X(v), y + 38, v, C.line, { "font-weight": 400 });
    }
    words(svg, 40, y + 30, `Ruler ${name}`, color);
    S("line", { x1: X(0), y1: y - 18, x2: X(len), y2: y - 18, stroke: C.line, "stroke-width": 3 }, svg);
    [[0, "A"], [len, "B"]].forEach(([v, n]) => {
      S("line", { x1: X(v), y1: y - 24, x2: X(v), y2: y - 1, stroke: C.line, "stroke-width": 1.2 }, svg);
      words(svg, X(v), y - 29, n, C.line, { "font-style": "italic" });
    });
    return read;
  }

  function draw() {
    clear(svg);
    const x = ruler(50, "X", 0.25, C.blue);
    const y = ruler(180, "Y", 0.5, C.pink);
    const ex = Math.abs(len - x);
    const ey = Math.abs(len - y);
    r.set(`X:\\ ${trim(x)}\\text{ cm}\\qquad Y:\\ ${trim(y)}\\text{ cm}`, null,
      `Error of X: ${ex.toFixed(2)} cm (never more than 0.125 cm). Error of Y: ${ey.toFixed(2)} cm (never more than 0.25 cm). The smaller interval of ruler X gives the more accurate result.`);
  }
  draw();
}

/* ---------- Q5: three measuring tools ---------- */

/* The printed ruler has 5 divisions in each cm, so its interval is 0.2 cm. */
const TOOLS5 = [
  { name: "(a) Ruler", unit: "cm", step: 0.2, mae: "0.1", min: 0.2, max: 2.4, by: 0.01, start: 1.23, dp: 2 },
  { name: "(b) Measuring cylinder", unit: "mL", step: 100, mae: "50", min: 100, max: 1000, by: 5, start: 630, dp: 0 },
  { name: "(c) Stopwatch", unit: "s", step: 1, mae: "0.5", min: 0, max: 59, by: 0.1, start: 12.3, dp: 1 },
];

function q5(root) {
  let k = 0;
  let s = null;
  const svg = scene(640, 270);
  const r = readout();
  const holder = document.createElement("div");
  root.append(
    question("Find the maximum absolute error of a measurement taken by each tool.", [
      "A reading is taken at the nearest mark, so it is at most half a scale interval away.",
    ]),
    tabs(TOOLS5.map((q) => q.name), (i) => { k = i; build(); }),
    holder,
    svg,
    r.el,
  );

  function build() {
    const q = TOOLS5[k];
    s = slider({ label: "Actual value", min: q.min, max: q.max, step: q.by, value: q.start, fmt: (v) => `${v.toFixed(q.dp)} ${q.unit}`, play: false });
    s.on(draw);
    holder.replaceChildren(s.el);
    draw();
  }

  function draw() {
    const q = TOOLS5[k];
    const v = s.get();
    const read = Number(snap(v, q.step).toFixed(4));
    clear(svg);
    if (k === 0) {
      const X = (n) => 50 + n * 215;
      const y = 120;
      S("rect", { x: X(read - q.step / 2), y: y - 34, width: q.step * 215, height: 34, fill: C.green, opacity: 0.22 }, svg);
      S("rect", { x: 34, y, width: 572, height: 66, rx: 4, fill: "#e8e8ea", stroke: "#888" }, svg);
      for (let i = 0; i <= 12; i++) {
        const n = i * 0.2;
        const whole = i % 5 === 0;
        const here = Math.abs(n - read) < 1e-6;
        S("line", { x1: X(n), y1: y, x2: X(n), y2: y + (whole ? 28 : 17), stroke: here ? C.green : C.line, "stroke-width": here ? 4 : 1.3 }, svg);
        if (whole) words(svg, X(n), y + 48, i ? i / 5 : "0 cm", C.line, { "font-weight": 400 });
      }
      S("line", { x1: X(0), y1: y - 16, x2: X(v), y2: y - 16, stroke: C.ink, "stroke-width": 5 }, svg);
      words(svg, X(v), y - 42, `${v.toFixed(2)} cm`, C.ink);
      dim(svg, X(1), 206, X(1.2), 206, "0.2 cm", AMBER_TEXT, { dy: 20 });
    } else if (k === 1) {
      const Y = (n) => 246 - n * 0.2;
      S("rect", { x: 220, y: Y(read + 50), width: 210, height: 20, fill: C.green, opacity: 0.22 }, svg);
      S("path", { d: "M250 22 L250 246 L370 246 L370 22", fill: "none", stroke: "#666", "stroke-width": 2 }, svg);
      S("rect", { x: 251, y: Y(v), width: 118, height: 246 - Y(v), fill: C.blue, opacity: 0.28 }, svg);
      S("line", { x1: 251, y1: Y(v), x2: 369, y2: Y(v), stroke: C.blue, "stroke-width": 2.4 }, svg);
      for (let n = 100; n <= 1000; n += 100) {
        const here = n === read;
        S("line", { x1: 250, y1: Y(n), x2: n % 200 ? 272 : 284, y2: Y(n), stroke: here ? C.green : C.line, "stroke-width": here ? 4 : 1.3 }, svg);
        if (n % 200 === 0) T(svg, 290, Y(n) + 4.5, n === 1000 ? "1000 mL" : n, { "font-size": 12 });
      }
      words(svg, 442, Y(v) + 5, `${v} mL`, C.ink, { "text-anchor": "start" });
      dim(svg, 206, Y(400), 206, Y(500), "100 mL", AMBER_TEXT, { dx: -12, dy: 5, anchor: "end" });
    } else {
      const cx = 320;
      const cy = 142;
      const at = (n, rad) => { const a = (n / 60) * 2 * Math.PI; return [cx + rad * Math.sin(a), cy - rad * Math.cos(a)]; };
      const [ax, ay] = at(read - 0.5, 108);
      const [bx, by] = at(read + 0.5, 108);
      S("circle", { cx, cy, r: 112, fill: "#fff", stroke: "#666", "stroke-width": 3 }, svg);
      S("path", { d: `M${cx} ${cy} L${ax} ${ay} A108 108 0 0 1 ${bx} ${by} Z`, fill: C.green, opacity: 0.4 }, svg);
      for (let n = 0; n < 60; n++) {
        const here = n === read % 60;
        const [x1, y1] = at(n, 108);
        const [x2, y2] = at(n, n % 5 ? 100 : 95);
        S("line", { x1, y1, x2, y2, stroke: here ? C.green : C.line, "stroke-width": here ? 4 : 1.2 }, svg);
        if (n % 5 === 0) { const [x, y] = at(n, 84); words(svg, x, y + 4, n || 60, C.line, { "font-size": 11, "font-weight": 400 }); }
      }
      const [hx, hy] = at(v, 68);
      S("line", { x1: cx, y1: cy, x2: hx, y2: hy, stroke: C.ink, "stroke-width": 2.4 }, svg);
      S("circle", { cx, cy, r: 5, fill: C.ink }, svg);
      words(svg, 470, 130, `${v.toFixed(1)} s`, C.ink, { "text-anchor": "start", "font-size": 15 });
      words(svg, 470, 154, "1 division = 1 s", AMBER_TEXT, { "text-anchor": "start" });
    }
    const e = Math.abs(v - read);
    r.set(`\\text{Maximum absolute error} = \\dfrac{1}{2} \\times ${q.step}\\text{ ${q.unit}} = ${q.mae}\\text{ ${q.unit}}`, null,
      `The reading is ${trim(read)} ${q.unit}. Its error now is ${trim(e, 2)} ${q.unit}. Anywhere in the green part gives the same reading, so the error is at most ${q.mae} ${q.unit}.`);
  }
  build();
}

/* ---------- Q10: a pack of 5 cans ---------- */

const PACKS = [1550, 1575, 1600, 1625, 1650];

function q10(root) {
  let w = 320;
  let test = null;
  const svg = scene(640, 276);
  const r = readout();
  const s = slider({ label: "Weight of one can", min: 315, max: 325, step: 0.5, value: 320, fmt: (v) => `${v} g`, play: false });
  s.on((v) => { w = v; test = null; pick.set(-1); draw(); });
  const pick = chooser(PACKS.map((p) => `${p} g?`), (i) => { test = PACKS[i]; draw(); });
  root.append(
    question("A pack has $5$ identical cans of tuna. One can is measured as $320$ g, and the scale interval of the tool is $10$ g.", [
      "(a) $315$ g $\\le$ one can $<$ $325$ g",
      "(b) Slide the weight of one can and watch the pack.",
      "(c) Test each weight of the pack.",
    ]),
    s.el,
    pick.el,
    svg,
    r.el,
  );

  function draw() {
    clear(svg);
    const pack = test ?? w * 5;
    const each = pack / 5;
    const ok = pack >= 1575 && pack < 1625;
    const color = ok ? C.green : C.red;
    for (let i = 0; i < 5; i++) {
      const x = 98 + i * 92;
      S("rect", { x, y: 18, width: 74, height: 50, fill: ok ? C.greenSoft : C.redSoft, stroke: color, "stroke-width": 1.6 }, svg);
      S("ellipse", { cx: x + 37, cy: 68, rx: 37, ry: 8, fill: ok ? C.greenSoft : C.redSoft, stroke: color, "stroke-width": 1.6 }, svg);
      S("ellipse", { cx: x + 37, cy: 18, rx: 37, ry: 8, fill: "#fff", stroke: color, "stroke-width": 1.6 }, svg);
      words(svg, x + 37, 50, `${trim(each)} g`, C.line);
    }
    rangeLine(svg, { y: 196, min: 1530, max: 1670, step: 10, every: 2, lo: 1575, hi: 1625, unit: " g", now: pack, nowText: `${trim(pack)} g`, nowColor: color });
    if (test == null) {
      r.set(`${trim(w)} \\times 5 = ${trim(pack)}\\text{ g}`, null, "Five cans multiply the lower limit and the upper limit by 5: 315 × 5 = 1575 and 325 × 5 = 1625.");
    } else {
      r.set(`${pack} \\div 5 = ${each}\\text{ g for each can}`, ok, ok
        ? (pack === 1575 ? "1575 g is the lower limit itself. A lower limit is included in the range." : "Each can is between 315 g and 325 g.")
        : pack === 1625 ? "1625 g is the upper limit. An upper limit is not included in the range." : each < 315 ? "Each can would be lighter than 315 g." : "Each can would be heavier than 325 g.", { yes: "possible", no: "impossible" });
    }
  }
  draw();
}

/* ---------- Q12: how big is the error beside the measurement? ---------- */

const ROWS12 = [
  { name: "50 kg", value: 50, unit: "kg", by: 0.1, given: "\\text{MAE} = 1\\text{ kg}", top: 5, tick: 1 },
  { name: "2.5 cm", value: 2.5, unit: "cm", by: 0.01, given: "\\text{MAE} = 0.1\\text{ cm}", top: 10, tick: 1 },
  { name: "400 mL", value: 400, unit: "mL", by: 0.25, given: "\\text{relative error} = 0.006\\,25", top: 1.5, tick: 0.25, find: true },
  { name: "10°C", value: 10, unit: "°C", by: 0.1, given: "\\text{percentage error} = 10\\%", top: 25, tick: 5, find: true },
];

function q12(root) {
  let k = 0;
  const svg = scene(640, 216);
  const r = readout();
  const s = slider({ label: "Maximum absolute error", min: 2, max: 20, step: 1, value: 6, fmt: (n) => `${trim(n * ROWS12[k].by)} ${ROWS12[k].unit}`, play: false });
  s.on(draw);
  root.append(
    question("Relative error $=$ maximum absolute error $\\div$ measured value. Percentage error $=$ relative error $\\times 100\\%$.", [
      "Choose a row of the table. Slide the maximum absolute error until it fits what the table gives.",
    ]),
    tabs(ROWS12.map((q) => q.name), (i) => { k = i; s.set(6); }),
    s.el,
    svg,
    r.el,
    buttonRow([["Fit the table", () => s.set(10)]]),
  );

  function draw() {
    clear(svg);
    const q = ROWS12[k];
    const e = s.get() * q.by;
    const rel = e / q.value;
    const pct = rel * 100;
    const ok = s.get() === 10;
    const color = ok ? C.green : C.amber;
    const x0 = 44;
    const w = 552;
    S("rect", { x: x0, y: 34, width: w, height: 34, fill: C.blueSoft, stroke: C.blue, "stroke-width": 1.4 }, svg);
    S("rect", { x: x0, y: 34, width: Math.max(2, rel * w), height: 34, fill: color }, svg);
    words(svg, x0 + w / 2, 24, `measured value ${q.name} = 100%`, C.blue);
    // The start of the bar, enlarged.
    const X = axis(svg, { x: x0, y: 168, w, min: 0, max: q.top, step: q.tick, label: (v) => `${trim(v, 2)}%`, arrows: false });
    S("path", { d: `M${x0} 69 L${x0} 124 M${x0 + (q.top / 100) * w} 69 L${x0 + w} 124`, stroke: "#b8b2a4", "stroke-width": 1.2, "stroke-dasharray": "4 4" }, svg);
    S("rect", { x: x0, y: 126, width: w, height: 34, fill: C.blueSoft }, svg);
    S("rect", { x: x0, y: 126, width: X(pct) - x0, height: 34, fill: color }, svg);
    const label = `${trim(e)} ${q.unit}`;
    const inside = X(pct) - x0 > label.length * 8 + 12;
    words(svg, inside ? (x0 + X(pct)) / 2 : X(pct) + 8, 148, label, inside && ok ? "#fff" : C.line, { "text-anchor": inside ? "middle" : "start" });
    words(svg, x0 + w, 206, `enlarged: the first ${q.top}% of the bar`, C.grey, { "text-anchor": "end", "font-size": 11, "font-weight": 400 });
    const unit = q.unit === "°C" ? "^\\circ\\text{C}" : `\\text{ ${q.unit}}`;
    r.set(`\\dfrac{${trim(e)}${unit}}{${q.value}${unit}} = ${trim(rel, 6)} = ${trim(pct, 3)}\\%`, ok, ok
      ? (q.find ? `The maximum absolute error is ${label}.` : `The relative error is ${trim(rel, 5)} and the percentage error is ${trim(pct, 3)}%.`)
      : `The table gives ${q.name === "50 kg" ? "a maximum absolute error of 1 kg" : q.name === "2.5 cm" ? "a maximum absolute error of 0.1 cm" : q.name === "400 mL" ? "a relative error of 0.006 25" : "a percentage error of 10%"}. Make the error ${s.get() < 10 ? "larger" : "smaller"}.`, { yes: "fits the table", no: "not yet" });
  }
  draw();
}

/* ---------- Q19: the measured value from the two limits ---------- */

function q19(root) {
  let v = 134;
  const svg = scene(640, 176);
  const r = readout();
  const s = slider({ label: "Measured capacity", min: 133.5, max: 137.5, step: 0.5, value: v, fmt: (n) => `${n.toFixed(1)} mL`, play: false });
  s.on((n) => { v = n; draw(); });
  root.append(
    question("The lower limit and the upper limit of the actual capacity of a bucket are $133$ mL and $138$ mL.", [
      "Lower limit $=$ measured value $-$ MAE. Upper limit $=$ measured value $+$ MAE.",
      "Slide the measured value until the two gaps are equal.",
    ]),
    s.el,
    svg,
    r.el,
    buttonRow([["Halfway", () => s.set(135.5)]]),
  );

  function draw() {
    clear(svg);
    const ok = v === 135.5;
    const y = 104;
    const X = axis(svg, { x: 60, y, w: 520, min: 132, max: 139, step: 1 });
    [[133, "lower limit"], [138, "upper limit"]].forEach(([n, name]) => {
      S("line", { x1: X(n), y1: y + 6, x2: X(n), y2: y - 62, stroke: C.green, "stroke-width": 1.8 }, svg);
      words(svg, X(n), y - 70, name, C.green);
    });
    S("line", { x1: X(v), y1: y, x2: X(v), y2: y - 48, stroke: C.ink, "stroke-width": 1.8 }, svg);
    const a = v - 133;
    const b = 138 - v;
    dim(svg, X(133), y - 26, X(v), y - 26, trim(a), ok ? C.green : C.blue, { dy: -9 });
    dim(svg, X(v), y - 26, X(138), y - 26, trim(b), ok ? C.green : C.pink, { dy: -9 });
    pin(svg, X(v), y, C.ink, `${v.toFixed(1)} mL`, { up: false });
    r.set(ok ? "\\text{MAE} = 2.5\\text{ mL}\\qquad \\dfrac{2.5}{135.5} \\times 100\\% = 1.85\\%" : `${trim(v)} - 133 = ${trim(a)}\\qquad 138 - ${trim(v)} = ${trim(b)}`, ok,
      ok ? "The measured value is halfway: (133 + 138) ÷ 2 = 135.5 mL. Both gaps are the maximum absolute error." : `The gaps must both equal the MAE. Move the measured value ${a < b ? "up" : "down"}.`, { yes: "equal gaps", no: "gaps differ" });
  }
  draw();
}

/* ---------- Q20: bread cut into 4 equal pieces ---------- */

function q20(root) {
  rangeLab(root, {
    ask: "A bread is measured as $24.7$ cm, correct to the nearest $0.1$ cm. It is cut into $4$ equal pieces. Helen claims that each piece may be less than $61$ mm.", 
    lets: ["(a) $24.65$ cm $\\le$ the actual length $<$ $24.75$ cm", "(b) Make the bread as short as possible. Is a piece less than $61$ mm?"],
    vars: [{ k: "l", label: "Length of the bread", mid: 24.7, mae: 0.05, unit: "cm", dp: 3 }],
    height: 270,
    draw(svg, v, d) {
      const w = 440 + d.l * 26;
      const x = 320 - w / 2;
      S("rect", { x, y: 30, width: w, height: 54, rx: 16, fill: "#f3d6a2", stroke: "#a8752c", "stroke-width": 2 }, svg);
      for (let i = 1; i < 4; i++) S("line", { x1: x + (w * i) / 4, y1: 24, x2: x + (w * i) / 4, y2: 90, stroke: "#fff", "stroke-width": 4 }, svg);
      for (let i = 0; i < 4; i++) words(svg, x + (w * (i + 0.5)) / 4, 62, `${trim(v.l * 2.5, 4)} mm`, C.line);
      dim(svg, x, 14, x + w, 14, "", C.ink);
    },
    f: (v) => v.l * 2.5,
    line: { y: 200, min: 60.8, max: 62.2, step: 0.2, dp: 1, lo: 61.625, hi: 61.875, unit: " mm" },
    target: { v: 61, label: "61 mm" },
    tex: (v, out) => `\\dfrac{${trim(v.l)}}{4}\\text{ cm} = ${trim(out / 10, 6)}\\text{ cm} = ${trim(out)}\\text{ mm}`,
    ok: () => false,
    no: "not less than 61 mm",
    say: (v, out, at) => (at === "lo" ? "This is the shortest possible piece, 61.625 mm. It is still longer than 61 mm, so Helen's claim is disagreed." : "The whole green range is on the right of 61 mm."),
    presets: [["Shortest bread", "lo"], ["Measured length", "mid"], ["Upper limit", "hi"]],
  });
}

/* ---------- Q22: must AB be longer than CD? ---------- */

function q22(root) {
  const svg = scene(640, 228);
  const r = readout();
  const a = slider({ label: "Actual length of AB", min: 6.525, max: 6.535, step: 0.001, value: 6.53, fmt: (v) => `${v.toFixed(3)} cm`, play: false });
  const c = slider({ label: "Actual length of CD", min: 6.45, max: 6.55, step: 0.005, value: 6.5, fmt: (v) => `${v.toFixed(3)} cm`, play: false });
  [a, c].forEach((s) => s.on(draw));
  root.append(
    question("$AB$ is measured as $6.53$ cm, correct to the nearest $0.01$ cm. $CD$ is measured as $6.5$ cm, correct to the nearest $0.1$ cm. Peter claims that $AB$ must be longer than $CD$.", [
      "Both actual lengths can move inside their ranges. Can you make $CD$ longer?",
    ]),
    a.el,
    c.el,
    svg,
    r.el,
    buttonRow([["Measured values", () => { a.set(6.53); c.set(6.5); }], ["Shortest AB, CD near its upper limit", () => { a.set(6.525); c.set(6.545); }]]),
  );

  function draw() {
    clear(svg);
    const A = a.get();
    const D = c.get();
    const y = 176;
    const X = axis(svg, { x: 90, y, w: 510, min: 6.44, max: 6.56, step: 0.01, every: 2, label: (v) => v.toFixed(2) });
    S("rect", { x: X(6.525), y: 24, width: X(6.55) - X(6.525), height: y - 24, fill: C.amber, opacity: 0.16 }, svg);
    [["AB", 6.525, 6.535, A, 62, C.blue], ["CD", 6.45, 6.55, D, 126, C.pink]].forEach(([name, lo, hi, now, yy, color]) => {
      words(svg, 46, yy + 5, name, color, { "font-style": "italic", "font-size": 15 });
      S("line", { x1: X(lo), y1: yy, x2: X(hi), y2: yy, stroke: color, "stroke-width": 5, opacity: 0.45 }, svg);
      S("circle", { cx: X(lo), cy: yy, r: 5.5, fill: color }, svg);
      S("circle", { cx: X(hi), cy: yy, r: 5.5, fill: "#fff", stroke: color, "stroke-width": 2.2 }, svg);
      words(svg, X(lo) - 10, yy + 4.5, lo.toFixed(3), color, { "text-anchor": "end", "font-size": 12 });
      words(svg, X(hi) + 10, yy + 4.5, hi.toFixed(3), color, { "text-anchor": "start", "font-size": 12 });
      S("line", { x1: X(now), y1: yy, x2: X(now), y2: y, stroke: color, "stroke-width": 1.6, "stroke-dasharray": "5 4" }, svg);
      S("circle", { cx: X(now), cy: yy, r: 6.5, fill: C.ink, stroke: "#fff", "stroke-width": 2 }, svg);
    });
    words(svg, (X(6.525) + X(6.55)) / 2, 18, "CD can pass AB here", AMBER_TEXT, { "font-size": 12 });
    const longer = D > A;
    r.set(`AB = ${A.toFixed(3)}\\text{ cm} ${longer ? "<" : D === A ? "=" : ">"} CD = ${D.toFixed(3)}\\text{ cm}`, longer ? false : null,
      longer ? "Here CD is longer, and both lengths are inside their ranges. One such case is enough: Peter's claim is disagreed." : "AB is not shorter here, but this is only one case. Try a shorter AB and a longer CD.", { no: "AB is not longer" });
  }
  draw();
}

/* ---------- Q23: a rectangular cloth ---------- */

function q23(root) {
  rangeLab(root, {
    ask: "A rectangular cloth is measured as $88.4$ cm by $10.6$ cm. The scale interval is $0.2$ cm. Is it possible that the actual area is $950\\text{ cm}^2$?",
    lets: ["Maximum absolute error $= 0.1$ cm for each side.", "Make the cloth as large as possible. Does it reach $950\\text{ cm}^2$?"],
    vars: [
      { k: "l", label: "Length", mid: 88.4, mae: 0.1, unit: "cm", dp: 2 },
      { k: "w", label: "Width", mid: 10.6, mae: 0.1, unit: "cm", dp: 2 },
    ],
    height: 306,
    draw(svg, v, d) {
      const w = 440 + d.l * 24;
      const h = 74 + d.w * 12;
      S("rect", { x: 110, y: 40, width: w, height: h, fill: C.greenSoft, stroke: C.green, "stroke-width": 2 }, svg);
      S("rect", { x: 110, y: 40, width: 440, height: 74, fill: "none", stroke: C.grey, "stroke-width": 1.2, "stroke-dasharray": "5 4" }, svg);
      dim(svg, 110, 28, 110 + w, 28, `${v.l.toFixed(2)} cm`, C.ink, { dy: -8 });
      dim(svg, 96, 40, 96, 40 + h, `${v.w.toFixed(2)} cm`, C.ink, { dx: -10, dy: 4, anchor: "end" });
      words(svg, 330, 82, `${trim(v.l * v.w)} cm²`, C.line, { "font-size": 15 });
    },
    f: (v) => v.l * v.w,
    line: { y: 240, min: 920, max: 960, step: 5, lo: 927.15, hi: 946.95, unit: " cm²" },
    target: { v: 950, label: "950 cm²" },
    tex: (v, out) => `${trim(v.l)} \\times ${trim(v.w)} = ${trim(out)}\\text{ cm}^2`,
    ok: () => false,
    no: "less than 950",
    say: (v, out, at) => (at === "hi" ? "Even the upper limit, 946.95 cm², is less than 950 cm². It is impossible." : "The dashed outline is the measured cloth. Changes are drawn larger than real."),
    presets: [["Smallest cloth", "lo"], ["Measured size", "mid"], ["Upper limits", "hi"]],
  });
}

const REGISTRY = { q2, q5, q10, q12, q19, q20, q22, q23 };

/** Every tool of this paper, in question order, for the tools page (tools.html). */
export const TOOLS = [
  { id: "q2", title: "Two rulers, one segment", mark: "rhombus" },
  { id: "q5", title: "Maximum absolute error of three tools", mark: "rhombus" },
  { id: "q10", title: "A pack of 5 cans: possible weights", mark: "rhombus" },
  { id: "q12", title: "Relative and percentage error", mark: "rhombus" },
  { id: "q19", title: "The measured value from its limits", mark: "rhombus" },
  { id: "q20", title: "Bread cut into 4 pieces", mark: "rhombus" },
  { id: "q22", title: "Must AB be longer than CD?", mark: "rhombus" },
  { id: "q23", title: "Area of a cloth: can it be 950 cm²?", mark: "rhombus" },
];

export function hasGraphic(id) {
  return Boolean(REGISTRY[id]);
}

export function mountGraphic(id, root) {
  REGISTRY[id]?.(root);
}
