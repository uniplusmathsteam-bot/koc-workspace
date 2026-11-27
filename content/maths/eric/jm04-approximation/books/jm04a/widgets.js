/**
 * Interactive graphics for S1 JM04 (A): one for each challenging (blue diamond) question.
 *   Q41  trap the real total between a round-down and a round-up estimate, then read
 *        off "enough money?" and "how many lucky draw attempts?";
 *   Q42  build an order of candy packs: enough for 320 guests, at the lowest cost.
 * Q40 has a solution-guide animation instead (book.json "guides").
 * House rules: docs/03-authoring-style.md (question card first, the solution's own words,
 * green = works, red = fails, amber = the boundary).
 */

import { C, S, T, H, scene, clear, axis, pin, slider, readout, question, tabs, buttonRow } from "../../engine/widgets/kit.js";

const sum = (list) => list.reduce((s, v) => s + v, 0);

/* ---------- Q41: Bobby's shopping, trapped between two estimates ---------- */

const ITEMS = [
  ["Ice cream", 43.1, 2],
  ["Cheese", 28.7, 5],
  ["Grape juice", 15.3, 4],
];
const REAL = 290.9;

const PARTS = [
  {
    tab: "(a) Is $300 enough?",
    zones: [{ from: 210, to: 300, label: "$300 is enough", good: true }, { from: 300, to: 340, label: "not enough" }],
  },
  {
    tab: "(b) 5 attempts?",
    zones: [{ from: 210, to: 250, label: "4 attempts" }, { from: 250, to: 300, label: "5 attempts", good: true }, { from: 300, to: 340, label: "6 attempts" }],
  },
];

function q41(root) {
  let part = 0;
  let unit = 1;
  let up = true;
  let down = false;
  let showReal = false;
  const svg = scene(640, 300);
  const r = readout();
  const upBtn = H("button", { type: "button", onclick: () => { up = !up; draw(); } }, ["Round up: at most"]);
  const downBtn = H("button", { type: "button", onclick: () => { down = !down; draw(); } }, ["Round down: at least"]);
  const unitBtn = H("button", { type: "button", onclick: () => { unit = unit === 1 ? 10 : 1; draw(); } });
  const realBtn = H("button", { type: "button", onclick: () => { showReal = !showReal; draw(); } });
  root.append(
    question("Bobby buys 2 ice creams at $\\$43.1$, 5 cheeses at $\\$28.7$ and 4 grape juices at $\\$15.3$. (a) Is $\\$300$ enough? (b) Every $\\$50$ spent earns a lucky draw attempt. Will he earn exactly 5 attempts?", [
      "Round up every price: the real total is at most the estimate.",
      "Round down every price: the real total is at least the estimate.",
    ]),
    tabs(PARTS.map((p) => p.tab), (i) => { part = i; draw(); }),
    H("div", { class: "g-tabs" }, [upBtn, downBtn]),
    svg,
    r.el,
    buttonRow([
      ["Teacher's way for (a): round up", () => { unit = 1; up = true; down = false; draw(); }],
      ["Teacher's way for (b): use both", () => { unit = 1; up = true; down = true; draw(); }],
    ]),
    H("div", { class: "g-btns" }, [unitBtn, realBtn]),
  );

  function draw() {
    const P = PARTS[part];
    upBtn.classList.toggle("on", up);
    downBtn.classList.toggle("on", down);
    unitBtn.textContent = unit === 1 ? "Try rounding to the nearest $10" : "Back to the nearest $1";
    realBtn.textContent = showReal ? "Hide the real total" : "Show the real total";
    clear(svg);

    const ups = ITEMS.map(([, p]) => Math.ceil(p / unit) * unit);
    const downs = ITEMS.map(([, p]) => Math.floor(p / unit) * unit);
    const hi = sum(ITEMS.map(([, , n], i) => ups[i] * n));
    const lo = sum(ITEMS.map(([, , n], i) => downs[i] * n));

    // The three items: the printed price, then each price rounded up and down.
    T(svg, 20, 24, "Item", { "font-size": 12, fill: "#666" });
    T(svg, 20, 48, "Price × quantity", { "font-size": 12, fill: "#666" });
    T(svg, 20, 74, "Round up", { "font-size": 12, "font-weight": 700, fill: C.pink, opacity: up ? 1 : 0.35 });
    T(svg, 20, 100, "Round down", { "font-size": 12, "font-weight": 700, fill: C.blue, opacity: down ? 1 : 0.35 });
    ITEMS.forEach(([name, price, n], i) => {
      const x = 230 + i * 150;
      T(svg, x, 24, name, { "text-anchor": "middle", "font-size": 12, fill: "#444" });
      T(svg, x, 48, `$${price} × ${n}`, { "text-anchor": "middle", "font-size": 15, fill: C.line });
      [[ups[i], C.pink, 58, up], [downs[i], C.blue, 84, down]].forEach(([v, color, y, on]) => {
        const g = S("g", { opacity: on ? 1 : 0.35 }, svg);
        S("rect", { x: x - 40, y, width: 80, height: 22, rx: 6, fill: `${color}22`, stroke: color, "stroke-width": 1.2 }, g);
        T(g, x, y + 16, `$${v} × ${n}`, { "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: color });
      });
    });

    // Number line of totals, cut into the zones this part asks about.
    const min = 210;
    const max = 340;
    const y = 238;
    const X = axis(svg, { x: 40, y, w: 560, min, max, step: 5, every: 2 });
    P.zones.forEach((z) => {
      S("rect", { x: X(z.from), y: y - 11, width: X(z.to) - X(z.from), height: 9, rx: 3, fill: z.good ? C.green : C.red, opacity: z.good ? 0.4 : 0.18 }, svg);
      T(svg, (X(z.from) + X(z.to)) / 2, y - 62, z.label, { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: z.good ? C.green : C.grey });
      if (z.from > min) {
        S("line", { x1: X(z.from), y1: y + 8, x2: X(z.from), y2: y - 76, stroke: C.amber, "stroke-width": 2.2, "stroke-dasharray": "6 4" }, svg);
        T(svg, X(z.from), y - 80, `$${z.from}`, { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#b46d00" });
      }
    });

    // Where the real total can be: one bound is an arrow, two bounds are a closed interval.
    const top = y - 28;
    const stem = (v, color) => {
      S("line", { x1: X(v), y1: y, x2: X(v), y2: top, stroke: color, "stroke-width": 1.8 }, svg);
      S("circle", { cx: X(v), cy: top, r: 5.5, fill: color }, svg);
    };
    const arrow = (v, dir, color) => {
      const end = dir > 0 ? X(max) + 4 : X(min) - 4;
      S("line", { x1: X(v), y1: top, x2: end, y2: top, stroke: color, "stroke-width": 2.6 }, svg);
      S("path", { d: `M${end + dir * 9},${top} L${end - dir * 2},${top - 5.5} L${end - dir * 2},${top + 5.5} z`, fill: color }, svg);
    };
    // A bound's label sits outside the interval; near the frame edge it moves above its end instead.
    const tag = (v, text, color, side) => {
      const outside = side < 0 ? X(v) - 110 > 0 : X(v) + 110 < 640;
      if (outside) T(svg, X(v) + side * 10, top + 4, text, { "text-anchor": side < 0 ? "end" : "start", "font-size": 12, "font-weight": 700, fill: color });
      else T(svg, X(v), top - 11, text, { "text-anchor": side < 0 ? "start" : "end", "font-size": 12, "font-weight": 700, fill: color });
    };
    if (up && down) S("line", { x1: X(lo), y1: top, x2: X(hi), y2: top, stroke: C.ink, "stroke-width": 2.6 }, svg);
    else if (up) arrow(hi, -1, C.pink);
    else if (down) arrow(lo, 1, C.blue);
    if (down) { stem(lo, C.blue); tag(lo, `at least $${lo}`, C.blue, -1); }
    if (up) { stem(hi, C.pink); tag(hi, `at most $${hi}`, C.pink, 1); }
    if (showReal) pin(svg, X(REAL), y, C.red, `real $${REAL}`, { up: false });

    const upSum = `\\$(${ITEMS.map(([, , n], i) => `${ups[i]} \\times ${n}`).join(" + ")}) = \\$${hi}`;
    const downSum = `\\$(${ITEMS.map(([, , n], i) => `${downs[i]} \\times ${n}`).join(" + ")}) = \\$${lo}`;
    let latex = "\\text{no estimate yet}";
    if (up && down) latex = `\\$${lo} \\le \\text{real total} \\le \\$${hi}`;
    else if (up) latex = `\\text{real total} \\le ${upSum}`;
    else if (down) latex = `\\text{real total} \\ge ${downSum}`;

    let sure = false;
    let caption = "Choose a way of rounding above.";
    if (part === 0) {
      sure = up && hi <= 300;
      if (sure) caption = `The real total is at most $${hi}, and $${hi} < $300. So $300 is surely enough.`;
      else if (up) caption = `The real total is at most $${hi}, which is more than $300, so this estimate cannot show that $300 is enough. Rounding to the nearest $10 is too rough.`;
      else if (down) caption = `The real total is at least $${lo}, but it could still be more than $300. Rounding down cannot show "enough".`;
    } else {
      sure = up && down && lo >= 250 && hi < 300;
      if (sure) caption = `The real total is between $${lo} and $${hi}: more than $250 but less than $300. So Bobby surely earns exactly 5 attempts.`;
      else if (up && down) caption = `Between $${lo} and $${hi} the total could earn 4, 5 or 6 attempts. Rounding to the nearest $10 is too rough to decide.`;
      else if (up) caption = `At most $${hi} does not say how small the total is: it could still be below $250. Add the round-down estimate.`;
      else if (down) caption = `At least $${lo} does not say how large the total is: it could still reach $300. Add the round-up estimate.`;
    }
    r.set(latex, sure, caption, { yes: "you can be sure", no: "cannot be sure" });
  }
  draw();
}

/* ---------- Q42: candy packs for 320 guests at the lowest cost ---------- */

/* Prices in tenths of a dollar, so that sums stay exact. */
const PACKS = [
  { name: "Regular", n: 50, price: 199, each: "$20 ÷ 50 = $0.40", color: C.blue, max: 7 },
  { name: "Family", n: 100, price: 358, each: "$36 ÷ 100 = $0.36", color: C.green, max: 4 },
  { name: "Party", n: 250, price: 949, each: "$95 ÷ 250 = $0.38", color: C.pink, max: 2 },
];
const GUESTS = 320;
const CHEAPEST = 1273;
const dollars = (tenths) => `$${(tenths / 10).toFixed(1)}`;

function q42(root) {
  let best = null;
  const svg = scene(640, 296);
  const r = readout();
  const sliders = PACKS.map((p, i) => slider({ label: `${p.name} packs`, min: 0, max: p.max, step: 1, value: [1, 1, 0][i], fmt: (v) => String(v), play: false }));
  const setAll = (vals) => vals.forEach((v, i) => sliders[i].set(v));
  root.append(
    question("Q42(b). Ricky needs at least one candy for each of 320 guests, and he wants the cost to be as small as possible. Regular: 50 candies for $\\$19.9$. Family: 100 candies for $\\$35.8$. Party: 250 candies for $\\$94.9$.", [
      "From part (a): one family candy is the cheapest, so use family packs first.",
    ]),
    ...sliders.map((s) => s.el),
    svg,
    r.el,
    buttonRow([
      ["250 candies: 1 party", () => setAll([0, 0, 1])],
      ["250 candies: 1 regular + 2 family", () => setAll([1, 2, 0])],
      ["The rest: 2 more regular", () => setAll([3, 2, 0])],
      ["The rest: 1 more family", () => setAll([1, 3, 0])],
    ]),
  );
  sliders.forEach((s) => s.on(draw));

  function draw() {
    const count = sliders.map((s) => s.get());
    const candies = sum(PACKS.map((p, i) => p.n * count[i]));
    const cost = sum(PACKS.map((p, i) => p.price * count[i]));
    const enough = candies >= GUESTS;
    if (enough && (best == null || cost < best)) best = cost;
    clear(svg);

    // The three packs. The count sits on the name row, clear of the price line.
    PACKS.forEach((p, i) => {
      const x = 16 + i * 208;
      S("rect", { x, y: 8, width: 196, height: 88, rx: 9, fill: `${p.color}18`, stroke: p.color, "stroke-width": i === 1 ? 2.4 : 1.2 }, svg);
      T(svg, x + 12, 28, p.name, { "font-size": 14, "font-weight": 700, fill: C.line });
      S("circle", { cx: x + 172, cy: 24, r: 13, fill: count[i] ? p.color : "#fff", stroke: p.color, "stroke-width": 1.6 }, svg);
      T(svg, x + 172, 29, `×${count[i]}`, { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: count[i] ? "#fff" : p.color });
      T(svg, x + 12, 50, `${p.n} candies, ${dollars(p.price)}`, { "font-size": 13, fill: C.line });
      T(svg, x + 12, 68, `one candy ≈ ${p.each}`, { "font-size": 12, fill: "#444" });
      if (i === 1) T(svg, x + 12, 86, "cheapest per candy", { "font-size": 11, "font-weight": 700, fill: C.green });
    });

    // Scale the line so the whole order fits, with room for the count at the end.
    const plotW = 560;
    const fit = Math.max(600, candies * plotW / (plotW - 96));
    const step = fit <= 600 ? 50 : fit <= 900 ? 100 : 200;
    const max = Math.ceil(fit / step) * step;
    const y = 188;
    const X = axis(svg, { x: 36, y, w: plotW, min: 0, max, step, every: 2, arrows: false });
    T(svg, 36, y + 36, "number of candies", { "font-size": 11, fill: "#666" });
    let at = 0;
    PACKS.forEach((p, i) => {
      for (let k = 0; k < count[i]; k++) {
        const a = at;
        const b = at + p.n;
        S("rect", { x: X(a) + 1, y: y - 32, width: Math.max(1, X(b) - X(a) - 2), height: 22, rx: 4, fill: p.color, opacity: 0.8 }, svg);
        at += p.n;
      }
    });
    const end = X(candies);
    T(svg, end + 6, y - 16, `${candies} candies`, { "text-anchor": "start", "font-size": 13, "font-weight": 700, fill: enough ? C.green : C.red });
    S("line", { x1: X(GUESTS), y1: y + 8, x2: X(GUESTS), y2: y - 44, stroke: C.amber, "stroke-width": 2.4, "stroke-dasharray": "6 4" }, svg);
    T(svg, X(GUESTS), y - 50, "320 guests", { "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#b46d00" });

    // The bill.
    T(svg, 40, 252, `Total cost: ${dollars(cost)}`, { "font-size": 19, "font-weight": 700, fill: C.ink });
    T(svg, 40, 276, enough ? `${candies - GUESTS} candies left over` : `${GUESTS - candies} candies short`, { "font-size": 12, fill: enough ? "#444" : C.red });
    T(svg, 600, 252, best == null ? "Your cheapest so far: none yet" : `Your cheapest so far: ${dollars(best)}`, { "text-anchor": "end", "font-size": 13, "font-weight": 700, fill: best === CHEAPEST ? C.green : "#444" });
    T(svg, 600, 276, "(counted only when there are enough candies)", { "text-anchor": "end", "font-size": 11, fill: "#666" });

    const terms = PACKS.map((p, i) => (count[i] ? `${(p.price / 10).toFixed(1)} \\times ${count[i]}` : null)).filter(Boolean);
    const latex = terms.length ? `\\$(${terms.join(" + ")}) = \\$${(cost / 10).toFixed(1)}` : "\\$0";
    if (!enough) {
      r.set(latex, false, `Only ${candies} candies for 320 guests: ${GUESTS - candies} more are needed.`, { no: "not enough candies" });
    } else if (cost > CHEAPEST) {
      r.set(latex, false, `${candies} candies are enough, but there is a cheaper way. The family pack costs the least per candy, so use it first.`, { no: "can be cheaper" });
    } else {
      r.set(latex, true, "3 family packs and 1 regular pack: 350 candies for $127.3. No other order with at least 320 candies costs less.", { yes: "the minimum cost" });
    }
  }
  draw();
}

const REGISTRY = { q41, q42 };
const TITLES = { q42: "Q42(b)" };

export function hasGraphic(id) {
  return Boolean(REGISTRY[id]);
}

export function graphicTitle(id) {
  return TITLES[id] || "";
}

export function mountGraphic(id, root) {
  REGISTRY[id]?.(root);
}
