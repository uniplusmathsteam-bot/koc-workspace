/**
 * Interactive graphics for S2 JM11 (B) Error: one for every question marked with a rhombus or a gem.
 *   Q4   a square: lower limit of the perimeter and of the area;
 *   Q5   a container with three sides that move, against 6250 cm³;
 *   Q9   rectangle minus square: the least area needs the largest square;
 *   Q10  photo in a frame: the same idea with four lengths;
 *   Q11  a carton shared into glasses: most milk, smallest glass;
 *   Q12  four packs of tomatoes against "3 kg, correct to the nearest kg";
 *   Q13  percentage errors, then the heaviest sacks against the least capacity;
 *   Q16  an L-shaped polygon measured in two ways (Abby and Coco).
 * House rules: docs/03-authoring-style.md.
 */

import { C, S, T, H, scene, clear, axis, bar, slider, readout, question, tabs, buttonRow, pin } from "../../engine/widgets/kit.js";
import { AMBER_TEXT, dim, num, rangeLab, trim, words } from "../../engine/widgets/error.js";

/* ---------- Q4: a square ---------- */

function q4(root) {
  const holder = H("div");
  root.append(
    tabs(["(a) Perimeter", "(b) Area"], (i) => build(i)),
    holder,
  );
  function build(part) {
    holder.replaceChildren();
    rangeLab(holder, {
      ask: "The side of a square is measured as $8.7$ cm, correct to the nearest $0.1$ cm.",
      lets: [part ? "Find the lower limit of the actual area." : "Find the lower limit of the actual perimeter."],
      vars: [{ k: "s", label: "Actual side", mid: 8.7, mae: 0.05, unit: "cm", dp: 3 }],
      height: 344,
      draw(svg, v, d) {
        const w = 136 + d.s * 16;
        const x = 252;
        const y = 34;
        S("rect", { x, y, width: w, height: w, fill: part ? C.greenSoft : "#fff", stroke: part ? C.grey : C.green, "stroke-width": part ? 1.6 : 5 }, svg);
        S("rect", { x, y, width: 136, height: 136, fill: "none", stroke: C.grey, "stroke-width": 1.2, "stroke-dasharray": "5 4" }, svg);
        dim(svg, x, 22, x + w, 22, `${v.s.toFixed(3)} cm`, C.ink, { dy: -7 });
        if (part) words(svg, x + w / 2, y + w / 2 + 5, `${trim(v.s * v.s, 4)} cm²`, C.line, { "font-size": 15 });
        words(svg, 420, 176, "dashed: the measured square", C.grey, { "text-anchor": "start", "font-size": 11, "font-weight": 400 });
      },
      f: (v) => (part ? v.s * v.s : v.s * 4),
      line: part
        ? { y: 282, min: 74, max: 77.5, step: 0.5, dp: 1, lo: 8.65 ** 2, hi: 8.75 ** 2, unit: " cm²" }
        : { y: 282, min: 34.3, max: 35.3, step: 0.1, dp: 1, lo: 34.6, hi: 35, unit: " cm" },
      tex: (v, out) => (part ? `${trim(v.s)}^2 = ${trim(out)}\\text{ cm}^2` : `${trim(v.s)} \\times 4 = ${trim(out)}\\text{ cm}`),
      say: (v, out, at) => (at === "lo" ? `The shortest side, 8.65 cm, gives the lower limit of the ${part ? "area" : "perimeter"}.` : `A shorter side gives a smaller ${part ? "area" : "perimeter"}. Slide the side to its lower limit.`),
      presets: [["Lower limit of the side", "lo"], ["Measured side", "mid"]],
    });
  }
  build(0);
}

/* ---------- Q5: a rectangular container ---------- */

function q5(root) {
  rangeLab(root, {
    ask: "A rectangular container is measured as $104$ mm by $326$ mm by $186$ mm. The scale interval is $2$ mm. Is it possible that the actual capacity is $6250\\text{ cm}^3$?",
    lets: ["Maximum absolute error $= 1$ mm for each side.", "$1000\\text{ mm}^3 = 1\\text{ cm}^3$"],
    vars: [
      { k: "l", label: "Length", mid: 104, mae: 1, unit: "mm", dp: 1 },
      { k: "w", label: "Width", mid: 326, mae: 1, unit: "mm", dp: 1 },
      { k: "h", label: "Height", mid: 186, mae: 1, unit: "mm", dp: 1 },
    ],
    height: 352,
    draw(svg, v, d) {
      const w = 236 + d.w * 14;
      const h = 104 + d.h * 9;
      const e = 58 + d.l * 8;
      const x = 180;
      const y = 176;
      const face = { fill: C.blueSoft, stroke: C.blue, "stroke-width": 1.8, "stroke-linejoin": "round" };
      S("path", { d: `M${x} ${y} h${w} v${-h} h${-w} Z`, ...face }, svg);
      S("path", { d: `M${x} ${y - h} l${e} ${-e * 0.55} h${w} l${-e} ${e * 0.55} Z`, ...face, fill: "#eef4fd" }, svg);
      S("path", { d: `M${x + w} ${y} l${e} ${-e * 0.55} v${-h} l${-e} ${e * 0.55} Z`, ...face, fill: "#c9dcf7" }, svg);
      words(svg, x + w / 2, y + 20, `${v.w.toFixed(1)} mm`, C.ink);
      words(svg, x - 10, y - h / 2 + 5, `${v.h.toFixed(1)} mm`, C.ink, { "text-anchor": "end" });
      words(svg, x + w + e / 2 + 12, y - e * 0.27 + 14, `${v.l.toFixed(1)} mm`, C.ink, { "text-anchor": "start" });
    },
    f: (v) => (v.l * v.w * v.h) / 1000,
    line: { y: 294, min: 6150, max: 6450, step: 50, lo: 6192.875, hi: 6420.645, vdp: 3, unit: " cm³" },
    target: { v: 6250, label: "6250 cm³" },
    nowText: (out) => `${trim(out, 1)} cm³`,
    tex: (v, out) => `${trim(v.l)} \\times ${trim(v.w)} \\times ${trim(v.h)}\\text{ mm}^3 = ${trim(out, 3)}\\text{ cm}^3`,
    say: (v, out, at) => (at === "lo" ? "The three shortest sides give the lower limit." : at === "hi" ? "The three longest sides give the upper limit." : Math.abs(out - 6250) < 4 ? "Almost exactly 6250 cm³, with every side inside its range. It is possible." : "The capacity changes smoothly from the lower limit to the upper limit, so it passes 6250 cm³ on the way."),
    presets: [["Smallest", "lo"], ["Close to 6250 cm³", { l: -5, w: -5, h: -5 }], ["Measured size", "mid"], ["Upper limits", "hi"]],
  });
}

/* ---------- Q9: a rectangle with a square removed ---------- */

function q9(root) {
  rangeLab(root, {
    ask: "$PQRSTUVW$ is formed by removing square $TUVW$ from rectangle $PQRS$. $PQ = 4.6$ cm, $QR = 6.9$ cm and $VU = 2.7$ cm, correct to the nearest $0.1$ cm. Is it possible that the actual area is $25\\text{ cm}^2$?",
    lets: ["Which rectangle and which square leave the smallest area?"],
    vars: [
      { k: "b", label: "QR", mid: 6.9, mae: 0.05, unit: "cm", dp: 3 },
      { k: "a", label: "PQ", mid: 4.6, mae: 0.05, unit: "cm", dp: 3 },
      { k: "s", label: "VU", mid: 2.7, mae: 0.05, unit: "cm", dp: 3 },
    ],
    height: 372,
    draw(svg, v, d) {
      const w = 230 + d.b * 14;
      const h = 150 + d.a * 10;
      const q = 86 + d.s * 12;
      const x = 215;
      const y = 36;
      const wx = x + 70 - d.s * 6;
      S("path", { d: `M${x} ${y} L${x} ${y + h} L${x + w} ${y + h} L${x + w} ${y} L${wx + q} ${y} L${wx + q} ${y + q} L${wx} ${y + q} L${wx} ${y} Z`, fill: C.greenSoft, stroke: C.green, "stroke-width": 2 }, svg);
      S("line", { x1: wx, y1: y, x2: wx + q, y2: y, stroke: C.line, "stroke-width": 1.4, "stroke-dasharray": "5 4" }, svg);
      const name = (px, py, n, anchor = "middle") => words(svg, px, py, n, C.line, { "font-style": "italic", "text-anchor": anchor });
      name(x - 6, y - 6, "P", "end"); name(wx, y - 8, "W"); name(wx + q, y - 8, "T"); name(x + w + 6, y - 6, "S", "start");
      name(x - 6, y + h + 14, "Q", "end"); name(x + w + 6, y + h + 14, "R", "start");
      name(wx - 6, y + q + 12, "V", "end"); name(wx + q + 6, y + q + 12, "U", "start");
      words(svg, x - 12, y + h / 2 + 5, `${v.a.toFixed(3)} cm`, C.ink, { "text-anchor": "end" });
      words(svg, x + w / 2, y + h + 18, `${v.b.toFixed(3)} cm`, C.ink);
      words(svg, wx + q / 2, y + q + 18, `${v.s.toFixed(3)} cm`, C.pink);
    },
    f: (v) => v.a * v.b - v.s * v.s,
    line: { y: 314, min: 23, max: 26, step: 0.5, dp: 1, lo: 23.605, hi: 25.295, unit: " cm²" },
    target: { v: 25, label: "25 cm²" },
    nowText: (out) => `${trim(out, 3)} cm²`,
    tex: (v, out) => `${trim(v.b)} \\times ${trim(v.a)} - ${trim(v.s)}^2 = ${trim(out, 4)}\\text{ cm}^2`,
    quiet: true,
    say: (v, out, at) => {
      if (at === "lo") return "Smallest rectangle, largest square removed: this gives the lower limit, 23.605 cm².";
      if (at === "hi") return "Largest rectangle, smallest square removed: this gives the upper limit, 25.295 cm².";
      if (v.a === 4.55 && v.b === 6.85 && v.s === 2.65) return "All three lengths are smallest, but this is not the smallest area. Removing a larger square leaves less.";
      return "25 cm² lies inside the green range, so it is possible.";
    },
    presets: [["All three smallest", "lo"], ["Least area", { b: "lo", a: "lo", s: "hi" }], ["Greatest area", { b: "hi", a: "hi", s: "lo" }]],
  });
}

/* ---------- Q10: a photo in a frame ---------- */

function q10(root) {
  rangeLab(root, {
    ask: "A photo ($13$ cm by $9$ cm) is put inside a frame ($16$ cm by $12$ cm). All measurements are correct to the nearest cm. The area not covered by the photo is $x\\text{ cm}^2$.",
    lets: ["Maximum absolute error $= 0.5$ cm for each length.", "$x =$ area of the frame $-$ area of the photo"],
    vars: [
      { k: "L", label: "Frame length", mid: 16, mae: 0.5, unit: "cm", dp: 2 },
      { k: "W", label: "Frame width", mid: 12, mae: 0.5, unit: "cm", dp: 2 },
      { k: "l", label: "Photo length", mid: 13, mae: 0.5, unit: "cm", dp: 2 },
      { k: "w", label: "Photo width", mid: 9, mae: 0.5, unit: "cm", dp: 2 },
    ],
    height: 364,
    draw(svg, v) {
      const k = 13;
      const cx = 320;
      const cy = 122;
      const [L, W, l, w] = [v.L * k, v.W * k, v.l * k, v.w * k];
      S("rect", { x: cx - L / 2, y: cy - W / 2, width: L, height: W, fill: C.greenSoft, stroke: C.green, "stroke-width": 2 }, svg);
      S("rect", { x: cx - l / 2, y: cy - w / 2, width: l, height: w, fill: "#d9dde4", stroke: C.pink, "stroke-width": 2 }, svg);
      dim(svg, cx - L / 2, cy - W / 2 - 12, cx + L / 2, cy - W / 2 - 12, `${v.L.toFixed(2)} cm`, C.ink, { dy: -7 });
      dim(svg, cx + L / 2 + 14, cy - W / 2, cx + L / 2 + 14, cy + W / 2, `${v.W.toFixed(2)} cm`, C.ink, { dx: 10, dy: 4, anchor: "start" });
      words(svg, cx, cy - w / 2 + 20, `${v.l.toFixed(2)} cm`, C.pink);
      words(svg, cx + l / 2 - 8, cy + 6, `${v.w.toFixed(2)} cm`, C.pink, { "text-anchor": "end" });
      words(svg, cx - l / 2 + 12, cy + 6, "photo", C.grey, { "text-anchor": "start", "font-weight": 400 });
    },
    f: (v) => v.L * v.W - v.l * v.w,
    line: { y: 306, min: 40, max: 110, step: 10, lo: 50, hi: 100, openLo: true, unit: " cm²" },
    nowText: (out) => `x = ${trim(out, 2)}`,
    tex: (v, out) => `${trim(v.L)} \\times ${trim(v.W)} - ${trim(v.l)} \\times ${trim(v.w)} = ${trim(out)}`,
    quiet: true,
    say: (v, out, at) => {
      if (at === "lo") return "Smallest frame, largest photo: x is as small as possible. The photo cannot reach its upper limits, so x is greater than 50.";
      if (at === "hi") return "Largest frame, smallest photo: x is as large as possible. The frame cannot reach its upper limits, so x is less than 100.";
      return "To make x small, use a small frame and a large photo. To make x large, do the opposite.";
    },
    presets: [["Least x", { L: "lo", W: "lo", l: "hi", w: "hi" }], ["Measured sizes", "mid"], ["Greatest x", { L: "hi", W: "hi", l: "lo", w: "lo" }]],
  });
}

/* ---------- Q11: sharing a carton of milk ---------- */

function q11(root) {
  const svg = scene(640, 236);
  const r = readout();
  const carton = slider({ label: "Milk in the carton", min: 1450, max: 1550, step: 5, value: 1500, fmt: (v) => `${(v / 1000).toFixed(3)} L`, play: false });
  const glass = slider({ label: "One glass", min: 206.5, max: 207.5, step: 0.1, value: 207, fmt: (v) => `${v.toFixed(1)} mL`, play: false });
  [carton, glass].forEach((s) => s.on(draw));
  root.append(
    question("A carton of milk is measured as $1.5$ L, correct to the nearest $0.1$ L. Each of $n$ children receives a glass of milk, measured as $207$ mL, correct to the nearest mL.", [
      "(a) $1.45$ L $\\le$ the carton $<$ $1.55$ L",
      "(b) $206.5$ mL $\\le$ a glass $<$ $207.5$ mL",
      "(c) What is the greatest possible value of $n$?",
    ]),
    carton.el,
    glass.el,
    svg,
    r.el,
    buttonRow([
      ["Most milk, smallest glass", () => { carton.set(1550); glass.set(206.5); }],
      ["Measured values", () => { carton.set(1500); glass.set(207); }],
      ["Least milk, largest glass", () => { carton.set(1450); glass.set(207.5); }],
    ]),
  );

  function draw() {
    clear(svg);
    const V = carton.get();
    const g = glass.get();
    const n = V / g;
    const full = Math.floor(n + 1e-9);
    S("path", { d: "M24 74 L54 44 L94 44 L124 74 L124 196 L24 196 Z", fill: "#fff", stroke: C.blue, "stroke-width": 2 }, svg);
    S("line", { x1: 24, y1: 74, x2: 124, y2: 74, stroke: C.blue, "stroke-width": 1.4 }, svg);
    const lift = 104 * (0.75 + ((V - 1450) / 100) * 0.25);
    S("rect", { x: 26, y: 195 - lift, width: 96, height: lift, fill: C.blue, opacity: 0.3 }, svg);
    words(svg, 74, 150, `${V} mL`, C.ink);
    for (let i = 0; i < 8; i++) {
      const x = 156 + i * 59;
      const fill = Math.max(0, Math.min(1, n - i));
      const ok = fill >= 1 - 1e-9;
      S("rect", { x: x + 3, y: 194 - 92 * fill, width: 40, height: 92 * fill, fill: ok ? C.blue : C.amber, opacity: ok ? 0.45 : 0.55 }, svg);
      S("path", { d: `M${x} 96 L${x + 3} 196 L${x + 43} 196 L${x + 46} 96`, fill: "none", stroke: "#555", "stroke-width": 1.8 }, svg);
      words(svg, x + 23, 88, ok ? i + 1 : fill > 0.002 ? "not full" : "empty", ok ? C.green : fill > 0.002 ? AMBER_TEXT : C.grey, { "font-size": ok ? 15 : 11 });
    }
    words(svg, 392, 222, `${full} full glasses of ${g.toFixed(1)} mL`, C.green);
    r.set(`\\dfrac{${V}}{${trim(g)}} = ${(Math.floor(n * 100 + 1e-6) / 100).toFixed(2)}\\ldots`, null,
      V === 1550 && g === 206.5 ? "Most milk and the smallest glass give the largest answer, 7.50…. The eighth glass is only half full, so the greatest n is 7."
        : `n must be a whole number of full glasses, so n is at most ${full} here.`);
  }
  draw();
}

/* ---------- Q12: four packs of tomatoes ---------- */

function q12(root) {
  const svg = scene(640, 240);
  const r = readout();
  const s = slider({ label: "Weight of one pack", min: 905, max: 915, step: 0.5, value: 910, fmt: (v) => `${v.toFixed(1)} g`, play: false });
  s.on(draw);
  root.append(
    question("A pack of tomatoes is measured as $910$ g, correct to the nearest $10$ g. Is it possible that $4$ packs are measured as $3$ kg, correct to the nearest kg?", [
      "(a) The least possible weight of a pack is $905$ g.",
      "(b) Make the packs as light as possible. Do $4$ packs fall in the $3$ kg part?",
    ]),
    s.el,
    svg,
    r.el,
    buttonRow([["Lightest packs", () => s.set(905)], ["Measured weight", () => s.set(910)]]),
  );

  function draw() {
    clear(svg);
    const w = s.get();
    const total = w * 4;
    for (let i = 0; i < 4; i++) {
      const x = 92 + i * 118;
      S("rect", { x, y: 14, width: 102, height: 46, rx: 8, fill: C.redSoft, stroke: C.red, "stroke-width": 1.4 }, svg);
      words(svg, x + 51, 42, `${trim(w)} g`, C.line);
    }
    const y = 172;
    const X = axis(svg, { x: 44, y, w: 552, min: 2500, max: 4500, step: 100, every: 5, label: (v) => num(v) });
    [[2500, 3500, "measured as 3 kg", C.amber], [3500, 4500, "measured as 4 kg", C.blue]].forEach(([a, b, label, color]) => {
      S("rect", { x: X(a), y: y - 34, width: X(b) - X(a), height: 26, fill: color, opacity: 0.24 }, svg);
      words(svg, (X(a) + X(b)) / 2 + (a === 3500 ? 30 : 0), y - 44, label, color === C.amber ? AMBER_TEXT : C.blue);
    });
    S("line", { x1: X(3500), y1: y + 8, x2: X(3500), y2: y - 66, stroke: C.amber, "stroke-width": 2.2, "stroke-dasharray": "6 4" }, svg);
    words(svg, X(3500), y - 72, "3.5 kg = 3500 g", AMBER_TEXT);
    pin(svg, X(total), y, C.ink, `4 packs ${trim(total)} g`, { up: false });
    r.set(`${trim(w)} \\times 4 = ${trim(total)}\\text{ g} > 3500\\text{ g}`, false, w === 905
      ? "Even the four lightest packs weigh 3620 g. That is above 3500 g, so the total is measured as 4 kg."
      : "To be measured as 3 kg, the total must be less than 3500 g. Try lighter packs.", { no: "not 3 kg" });
  }
  draw();
}

/* ---------- Q13: sacks of corn on a van ---------- */

function q13(root) {
  const holder = H("div");
  root.append(
    question("A van's loading capacity is measured as $1800$ kg, correct to the nearest $5$ kg. A sack of corn is measured as $95$ kg, correct to the nearest kg.", []),
    tabs(["(a) Which is more accurate?", "(d) 18 sacks"], (i) => (i ? load() : accuracy())),
    holder,
  );

  function accuracy() {
    const svg = scene(640, 206);
    const r = readout();
    holder.replaceChildren(svg, r.el);
    const X = axis(svg, { x: 170, y: 156, w: 420, min: 0, max: 0.6, step: 0.1, label: (v) => `${trim(v, 1)}%`, arrows: false });
    [["Loading capacity", "2.5 ÷ 1800", 2.5 / 18, "0.139%", C.green, 34], ["One sack", "0.5 ÷ 95", 50 / 95, "0.526%", C.pink, 92]].forEach(([name, how, pct, label, color, y]) => {
      words(svg, 158, y + 14, name, C.line, { "text-anchor": "end" });
      words(svg, 158, y + 32, how, C.grey, { "text-anchor": "end", "font-size": 12, "font-weight": 400 });
      bar(svg, X(0), y, X(pct) - X(0), 38, color, { opacity: 0.75 });
      words(svg, X(pct) + 8, y + 25, label, color, { "text-anchor": "start", "font-size": 15 });
    });
    words(svg, 380, 196, "percentage error", C.grey, { "font-size": 12, "font-weight": 400 });
    r.set("0.139\\% < 0.526\\%", null, "2.5 kg is the larger error, but it is a much smaller part of 1800 kg. The smaller percentage error is the more accurate measurement.");
  }

  function load() {
    const svg = scene(640, 252);
    const r = readout();
    const cap = slider({ label: "Loading capacity", min: 1797.5, max: 1802.5, step: 0.5, value: 1800, fmt: (v) => `${v.toFixed(1)} kg`, play: false });
    const one = slider({ label: "One sack", min: 94.5, max: 95.5, step: 0.1, value: 95, fmt: (v) => `${v.toFixed(1)} kg`, play: false });
    const count = slider({ label: "Number of sacks", min: 16, max: 20, step: 1, value: 18, fmt: (v) => String(v), play: false });
    holder.replaceChildren(cap.el, one.el, count.el, svg, r.el, buttonRow([
      ["Worst case for 18 sacks", () => { cap.set(1797.5); one.set(95.5); count.set(18); }],
      ["Try 19 sacks", () => { cap.set(1797.5); one.set(95.5); count.set(19); }],
    ]));
    [cap, one, count].forEach((s) => s.on(draw));
    function draw() {
      clear(svg);
      const c = cap.get();
      const n = count.get();
      const total = n * one.get();
      const ok = total <= c;
      const X = (kg) => 44 + (kg / 2000) * 552;
      words(svg, 44, 24, "Loading capacity", C.ink, { "text-anchor": "start" });
      bar(svg, X(0), 34, X(c) - X(0), 34, C.blue, { opacity: 0.35 });
      words(svg, X(c / 2), 56, `${c.toFixed(1)} kg`, C.ink);
      words(svg, 44, 106, `${n} sacks`, C.ink, { "text-anchor": "start" });
      for (let i = 0; i < n; i++) {
        const a = X(i * one.get());
        S("rect", { x: a, y: 116, width: X((i + 1) * one.get()) - a - 1.5, height: 34, rx: 3, fill: ok ? C.green : C.red, opacity: 0.6 }, svg);
      }
      S("line", { x1: X(c), y1: 28, x2: X(c), y2: 164, stroke: C.amber, "stroke-width": 2.4, "stroke-dasharray": "6 4" }, svg);
      words(svg, X(total / 2), 174, `total ${trim(total, 1)} kg`, ok ? C.green : C.red, { "font-size": 15 });
      words(svg, 320, 212, ok ? `${trim(c - total, 1)} kg to spare` : `${trim(total - c, 1)} kg too heavy`, ok ? C.green : C.red);
      const worst = c === 1797.5 && one.get() === 95.5;
      r.set(`${trim(one.get())} \\times ${n} = ${trim(total, 1)}\\text{ kg} ${ok ? "\\le" : ">"} ${trim(c)}\\text{ kg}`, ok,
        worst && n === 18 ? "The heaviest sacks and the least capacity still fit, so 18 sacks are always safe. The farmer's claim is agreed."
          : ok ? "It fits here. To be sure, test the worst case: the heaviest sacks on the van with the least capacity." : "Overloaded.", { yes: "not overloaded", no: "overloaded" });
    }
    draw();
  }
  accuracy();
}

/* ---------- Q16: an L-shaped polygon measured in two ways ---------- */

function q16(root) {
  const holder = H("div");
  root.append(tabs(["Abby: AB, AF, BC, EF", "Coco: AB, AF, CD, DE"], (i) => build(i)), holder);
  const picture = (svg, { AB, AF, BC, EF }, tags) => {
    const x = 224;
    const y = 44;
    const k = 21;
    const [w, h, b, e] = [AF * k, AB * k, BC * k, EF * k];
    S("path", { d: `M${x} ${y} h${w} v${e} h${b - w} v${h - e} h${-b} Z`, fill: C.greenSoft, stroke: C.green, "stroke-width": 2 }, svg);
    S("path", { d: `M${x + b} ${y + h} H${x + w} V${y + e}`, fill: "none", stroke: C.grey, "stroke-width": 1.3, "stroke-dasharray": "5 4" }, svg);
    const name = (px, py, n) => words(svg, px, py, n, C.line, { "font-style": "italic" });
    name(x - 10, y - 4, "A"); name(x - 10, y + h + 12, "B"); name(x + b + 12, y + h + 12, "C");
    name(x + b - 11, y + e + 15, "D"); name(x + w + 12, y + e + 4, "E"); name(x + w + 10, y - 4, "F");
    const at = {
      AB: [x - 14, y + h / 2 + 5, "end"],
      AF: [x + w / 2, y - 10, "middle"],
      BC: [x + b / 2, y + h + 18, "middle"],
      EF: [x + w + 12, y + e / 2 - 2, "start"],
      CD: [x + b + 8, y + (e + h) / 2 + 5, "start"],
      DE: [x + (b + w) / 2, y + e + 18, "middle"],
    };
    tags.forEach(([key, value, cut]) => words(svg, at[key][0], at[key][1], `${value.toFixed(3)} cm`, cut ? C.pink : C.ink, { "text-anchor": at[key][2] }));
  };

  function build(who) {
    holder.replaceChildren();
    const L = (k, mid) => ({ k, label: k, mid, mae: 0.05, unit: "cm", dp: 3 });
    rangeLab(holder, {
      ask: who
        ? "Coco measures $AB = 8.4$ cm, $AF = 9.6$ cm, $CD = 5.6$ cm and $DE = 6.4$ cm, correct to the nearest $0.1$ cm."
        : "Abby measures $AB = 8.4$ cm, $AF = 9.6$ cm, $BC = 3.2$ cm and $EF = 2.8$ cm, correct to the nearest $0.1$ cm.",
      lets: [
        who ? "Area $= AF \\times AB - DE \\times CD$" : "Area $= AF \\times AB - (AF - BC) \\times (AB - EF)$",
        "Both calculate $44.8\\text{ cm}^2$ from the measurements. Whose area can be further from the actual area?",
      ],
      vars: who ? [L("AB", 8.4), L("AF", 9.6), L("CD", 5.6), L("DE", 6.4)] : [L("AB", 8.4), L("AF", 9.6), L("BC", 3.2), L("EF", 2.8)],
      height: 420,
      draw(svg, v) {
        const shape = who ? { AB: v.AB, AF: v.AF, BC: v.AF - v.DE, EF: v.AB - v.CD } : v;
        picture(svg, shape, who
          ? [["AB", v.AB], ["AF", v.AF], ["CD", v.CD, 1], ["DE", v.DE, 1]]
          : [["AB", v.AB], ["AF", v.AF], ["BC", v.BC], ["EF", v.EF]]);
      },
      f: (v) => (who ? v.AF * v.AB - v.DE * v.CD : v.AF * v.AB - (v.AF - v.BC) * (v.AB - v.EF)),
      line: { y: 360, min: 42.5, max: 47, step: 0.5, dp: 1, lo: who ? 43.3 : 43.9025, hi: who ? 46.3 : 45.7025, unit: " cm²" },
      target: { v: 44.8, label: "calculated 44.8 cm²" },
      nowText: (out) => `actual ${trim(out, 3)} cm²`,
      tex: (v, out) => `\\text{Error} = |44.8 - ${trim(out)}| = ${trim(Math.abs(44.8 - out))}\\text{ cm}^2`,
      quiet: true,
      say: (v, out, at) => {
        const pct = ((Math.abs(out - 44.8) / 44.8) * 100).toFixed(2);
        if (!who) return at === "hi" ? "The largest error, 0.9025 cm², is at the upper limit: 0.9025 ÷ 44.8 × 100% = 2.01%." : at === "lo" ? "All four sides are at their lower limits. The error is 0.8975 cm²." : `Error as a percentage of 44.8 cm²: ${pct}%.`;
        return at ? "The error is 1.5 cm²: 1.5 ÷ 44.8 × 100% = 3.35%. This is more than Abby's 2.01%, so Coco's claim is disagreed." : `Error as a percentage of 44.8 cm²: ${pct}%. The least area needs a small outer rectangle and a large cut-out.`;
      },
      presets: who
        ? [["Least area", { AB: "lo", AF: "lo", CD: "hi", DE: "hi" }], ["Measured", "mid"], ["Greatest area", { AB: "hi", AF: "hi", CD: "lo", DE: "lo" }]]
        : [["Least area", "lo"], ["Measured", "mid"], ["Greatest area", "hi"]],
    });
  }
  build(0);
}

const REGISTRY = { q4, q5, q9, q10, q11, q12, q13, q16 };

/** Every tool of this paper, in question order, for the tools page (tools.html). */
export const TOOLS = [
  { id: "q4", title: "A square: perimeter and area", mark: "rhombus" },
  { id: "q5", title: "Capacity of a container", mark: "rhombus" },
  { id: "q9", title: "Rectangle with a square removed", mark: "rhombus" },
  { id: "q10", title: "Photo in a frame: range of x", mark: "rhombus" },
  { id: "q11", title: "Sharing a carton of milk", mark: "rhombus" },
  { id: "q12", title: "Four packs of tomatoes", mark: "rhombus" },
  { id: "q13", title: "Sacks of corn on a van", mark: "rhombus" },
  { id: "q16", title: "One polygon, two sets of measurements", mark: "diamond" },
];

export function hasGraphic(id) {
  return Boolean(REGISTRY[id]);
}

export function mountGraphic(id, root) {
  REGISTRY[id]?.(root);
}
