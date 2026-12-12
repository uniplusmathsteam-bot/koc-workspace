/**
 * Statistical charts for the interactive graphics: scales, bars, broken lines,
 * pie sectors and stem-and-leaf diagrams, plus two whole tools that several
 * questions share (comboLab: bars with a broken line; pieLab: a pie chart).
 * Colours follow the house rules: green = works, red = fails, amber = the boundary.
 */

import { C, S, T, H, scene, clear, slider, readout, question, buttonRow, fmt } from "./kit.js";

const GREY = "#d9d3c6";
const SOFT_TEXT = "#555";

/** A straight stroke. Guides and rules are paths, so the QA audit only measures real label clashes. */
export function seg(svg, x1, y1, x2, y2, attrs = {}) {
  return S("path", { d: `M${x1},${y1} L${x2},${y2}`, fill: "none", stroke: C.line, "stroke-width": 1.2, ...attrs }, svg);
}

/** A row of choices where one is on; `set(i)` moves the mark without firing `onPick`. */
export function picks(names, onPick) {
  const el = H("div", { class: "g-tabs" });
  const set = (i) => [...el.children].forEach((b, k) => b.classList.toggle("on", k === i));
  names.forEach((name, i) => el.append(H("button", { type: "button", onclick: () => { set(i); onPick(i); } }, [name])));
  return { el, set };
}

/**
 * Vertical scale; returns value → y. `brk` puts the break mark above 0, as the
 * printed charts do when the scale does not start from 0. `grid`: [x0, x1] for
 * faint rules across the plot. `last` is the last number written when the scale runs a little past it.
 */
export function yAxis(svg, { x, top, bottom, min, max, step, last = max, title, right = false, brk = false, show = (v) => fmt(v), grid = null, color = "#444" }) {
  const base = brk ? bottom - 18 : bottom;
  const Y = (v) => base - ((v - min) / (max - min)) * (base - top);
  const d = right ? 1 : -1;
  const anchor = right ? "start" : "end";
  if (brk) {
    seg(svg, x, top - 8, x, bottom - 14, { stroke: color });
    S("path", { d: `M${x},${bottom - 14} L${x - 5},${bottom - 11.5} L${x + 5},${bottom - 6.5} L${x},${bottom - 4} L${x},${bottom}`, fill: "none", stroke: color, "stroke-width": 1.2 }, svg);
    T(svg, x + d * 9, bottom + 4, "0", { "text-anchor": anchor, "font-size": 11, fill: color });
  } else seg(svg, x, top - 8, x, bottom, { stroke: color });
  for (let v = min; v <= last + 1e-9; v += step) {
    const y = Y(v);
    if (grid && (brk || v > min)) seg(svg, grid[0], y, grid[1], y, { stroke: "#e8e2d5", "stroke-width": 1 });
    seg(svg, x, y, x + d * 5, y, { stroke: color });
    T(svg, x + d * 9, y + 4, show(v), { "text-anchor": anchor, "font-size": 11, fill: color });
  }
  if (title) {
    const tx = x + d * 50;
    const ty = (top + bottom) / 2;
    T(svg, tx, ty, title, { "text-anchor": "middle", "font-size": 11, fill: color, transform: `rotate(${right ? 90 : -90} ${tx} ${ty})` });
  }
  return Y;
}

/** Horizontal axis with one name per category; returns index → x of its centre. */
export function xCats(svg, { x, w, y, cats, title }) {
  seg(svg, x, y, x + w, y);
  const X = (i) => x + (i + 0.5) * (w / cats.length);
  cats.forEach((c, i) => T(svg, X(i), y + 16, c, { "text-anchor": "middle", "font-size": 11.5, fill: "#333" }));
  if (title) T(svg, x + w / 2, y + 33, title, { "text-anchor": "middle", "font-size": 11, fill: SOFT_TEXT });
  return X;
}

/** A "×" mark, as points are plotted on the printed graphs. */
export function cross(svg, x, y, color = C.line, r = 4) {
  return S("path", { d: `M${x - r},${y - r} L${x + r},${y + r} M${x - r},${y + r} L${x + r},${y - r}`, fill: "none", stroke: color, "stroke-width": 2 }, svg);
}

export function broken(svg, points, color = C.line, width = 1.8) {
  return S("path", { d: points.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" "), fill: "none", stroke: color, "stroke-width": width, "stroke-linejoin": "round" }, svg);
}

/** Point on a circle, `deg` clockwise from the top, as a pie chart is drawn. */
export const polar = (cx, cy, r, deg) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)];

export function wedge(svg, cx, cy, r, a0, a1, attrs = {}) {
  if (a1 - a0 >= 359.99) return S("circle", { cx, cy, r, ...attrs }, svg);
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  return S("path", { d: `M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1},${y1} Z`, ...attrs }, svg);
}

/**
 * A pie chart. sectors: [{ name, angle, color, text? }] clockwise from the top.
 * `sel` is the sector lifted out in its colour. A wide sector carries its label
 * inside; a narrow one has it outside the circle. Sectors that do not fill the
 * circle leave a dashed gap. `onPick(i)` makes the sectors tappable.
 */
export function drawPie(svg, { cx, cy, r, sectors, sel = null, onPick }) {
  let a = 0;
  const total = sectors.reduce((s, x) => s + Math.max(0, x.angle), 0);
  sectors.forEach((sec, i) => {
    const angle = Math.max(0, Math.min(sec.angle, 360 - a));
    if (angle <= 0) return;
    const g = S("g", onPick ? { style: "cursor:pointer" } : {}, svg);
    if (onPick) g.addEventListener("click", () => onPick(i));
    const on = sel === i;
    wedge(g, cx, cy, r, a, a + angle, { fill: sec.color, "fill-opacity": on ? 0.55 : 0.16, stroke: on ? sec.color : "#6b6b6b", "stroke-width": on ? 2.6 : 1.2, "stroke-linejoin": "round" });
    const mid = a + angle / 2;
    const rows = [sec.name, sec.text ?? `${fmt(sec.angle)}°`];
    if (angle >= 40) {
      const [lx, ly] = polar(cx, cy, r * 0.62, mid);
      T(g, lx, ly - 2, rows[0], { "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "#222" });
      T(g, lx, ly + 12, rows[1], { "text-anchor": "middle", "font-size": 11.5, fill: "#222" });
    } else {
      const side = mid < 180 ? 1 : -1;
      const [px, py] = polar(cx, cy, r + 3, mid);
      const [qx, qy] = polar(cx, cy, r + 15, mid);
      S("path", { d: `M${px},${py} L${qx},${qy} L${qx + side * 8},${qy}`, fill: "none", stroke: "#6b6b6b", "stroke-width": 1 }, g);
      T(g, qx + side * 11, qy + 4, `${rows[0]}: ${rows[1]}`, { "text-anchor": side > 0 ? "start" : "end", "font-size": 11.5, "font-weight": on ? 700 : 400, fill: "#222" });
    }
    a += angle;
  });
  if (total < 359.99) {
    wedge(svg, cx, cy, r, total, 360, { fill: "#fff", stroke: C.red, "stroke-width": 1.6, "stroke-dasharray": "5 4" });
    const [lx, ly] = polar(cx, cy, r * 0.62, (total + 360) / 2);
    if (360 - total >= 14) T(svg, lx, ly + 4, `gap ${fmt(360 - total)}°`, { "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: C.red });
  }
  S("circle", { cx, cy, r: 2.6, fill: C.line }, svg);
}

/**
 * A stem-and-leaf diagram. `x` is the middle of the stem column, `y` its top.
 * right / left: one list of leaves per stem, each in ascending order (the left
 * side runs outwards from the stem). `paint(side, row, k, leaf)` may return a
 * colour for a leaf. `names`: [left name, right name] for a back-to-back diagram.
 */
export function stemLeaf(svg, { x, y, stems, right, left = null, head = ["Stem", "Leaf"], names = null, step = 22, row = 26, paint }) {
  const half = Math.max(30, head[0].length * 3.1 + 8);
  const most = (rows) => Math.max(3, ...rows.map((r) => r.length));
  const xr = x + half;
  const xl = x - half;
  const rightEnd = xr + 14 + most(right) * step;
  const leftEnd = left ? xl - 14 - most(left) * step : xl;
  let top = y;
  if (names) {
    T(svg, (leftEnd + xl) / 2, top + 13, names[0], { "text-anchor": "middle", "font-size": 12, "font-style": "italic", fill: SOFT_TEXT });
    T(svg, (xr + rightEnd) / 2, top + 13, names[1], { "text-anchor": "middle", "font-size": 12, "font-style": "italic", fill: SOFT_TEXT });
    top += 18;
  }
  T(svg, x, top + 14, head[0], { "text-anchor": "middle", "font-size": 11.5, fill: SOFT_TEXT });
  T(svg, xr + 10, top + 14, head[1], { "text-anchor": "start", "font-size": 11.5, fill: SOFT_TEXT });
  if (left) T(svg, xl - 10, top + 14, head[1], { "text-anchor": "end", "font-size": 11.5, fill: SOFT_TEXT });
  const rule = top + 21;
  seg(svg, leftEnd, rule, rightEnd, rule);
  const bottom = rule + stems.length * row + 4;
  seg(svg, xr, top + 2, xr, bottom);
  if (left) seg(svg, xl, top + 2, xl, bottom);
  const cell = (cx, by, v, color) => {
    if (color) S("rect", { x: cx - 9, y: by - 14.5, width: 18, height: 20, rx: 5, fill: color, "fill-opacity": 0.28, stroke: color, "stroke-width": 1.2 }, svg);
    T(svg, cx, by, v, { "text-anchor": "middle", "font-size": 14, "font-weight": color ? 700 : 400, "font-style": typeof v === "string" ? "italic" : "normal" });
  };
  stems.forEach((s, i) => {
    const by = rule + (i + 1) * row - 7;
    T(svg, x, by, s, { "text-anchor": "middle", "font-size": 14, "font-weight": 700 });
    (right[i] || []).forEach((v, k) => cell(xr + 16 + k * step, by, v, paint?.("right", i, k, v)));
    if (left) (left[i] || []).forEach((v, k) => cell(xl - 16 - k * step, by, v, paint?.("left", i, k, v)));
  });
  return bottom;
}

/**
 * Bars (left scale) with a broken line (right scale) over the same categories.
 *   bars / line: { name, values, min, max, step, brk?, title, unit?, show? }
 *   parts: [{ label, pick, say }]: a quick button that picks a category and explains it.
 *   derive: { name, f(i), show, label, say }: a row of values worked out from both
 *           (e.g. income = price × number), shown by its own button.
 */
export function comboLab(root, { ask, lets = [], cats, catName, bars, line, parts = [], derive = null }) {
  let sel = null;
  let derived = false;
  let said = "Tap a category. Read the bar on the left scale and the cross on the right scale.";
  const svg = scene(640, derive ? 356 : 330);
  const r = readout();
  const row = picks(cats, (i) => { sel = i; said = ""; draw(); });
  const quick = parts.map((p) => [p.label, () => { sel = p.pick; said = p.say; row.set(sel); draw(); }]);
  if (derive) quick.push([derive.label, () => { derived = true; said = derive.say; draw(); }]);
  root.append(question(ask, lets), row.el, svg, r.el, buttonRow(quick));
  const barShow = bars.show || ((v) => fmt(v));
  const lineShow = line.show || ((v) => fmt(v));

  function draw() {
    clear(svg);
    const x0 = 100;
    const x1 = 540;
    const top = 62;
    const bottom = 270;
    const YB = yAxis(svg, { x: x0, top, bottom, ...bars, grid: [x0, x1], color: "#444" });
    const YL = yAxis(svg, { x: x1, top, bottom, ...line, right: true, color: C.blue });
    const X = xCats(svg, { x: x0, w: x1 - x0, y: bottom, cats, title: catName });
    cats.forEach((c, i) => {
      const on = sel === i;
      const g = S("g", { style: "cursor:pointer" }, svg);
      g.addEventListener("click", () => { sel = i; said = ""; row.set(i); draw(); });
      const y = YB(bars.values[i]);
      S("rect", { x: X(i) - 22, y, width: 44, height: bottom - y, fill: on ? C.pinkSoft : GREY, stroke: on ? C.pink : "#8d8779", "stroke-width": on ? 2.2 : 1 }, g);
    });
    const pts = cats.map((c, i) => [X(i), YL(line.values[i])]);
    broken(svg, pts, C.blue);
    pts.forEach(([x, y], i) => cross(svg, x, y, C.blue, sel === i ? 5.5 : 4));
    // Key above the plot.
    S("rect", { x: x0, y: 8, width: 12, height: 12, fill: GREY, stroke: "#8d8779" }, svg);
    T(svg, x0 + 18, 18.5, bars.name, { "font-size": 11.5, fill: "#333" });
    cross(svg, x0 + 246, 14, C.blue, 4);
    T(svg, x0 + 258, 18.5, line.name, { "font-size": 11.5, fill: C.blue });
    if (sel != null) {
      const yb = YB(bars.values[sel]);
      const [px, py] = pts[sel];
      seg(svg, X(sel) - 22, yb, x0, yb, { stroke: C.pink, "stroke-width": 1.8, "stroke-dasharray": "5 4" });
      S("path", { d: `M${x0 - 1},${yb} l8,-4.5 v9 z`, fill: C.pink }, svg);
      seg(svg, px, py, x1, py, { stroke: C.blue, "stroke-width": 1.8, "stroke-dasharray": "5 4" });
      S("path", { d: `M${x1 + 1},${py} l-8,-4.5 v9 z`, fill: C.blue }, svg);
      T(svg, x0, 42, `${cats[sel]}: ${bars.short} ${barShow(bars.values[sel])}`, { "font-size": 13, "font-weight": 700, fill: C.pink });
      T(svg, x1, 42, `${line.short} ${lineShow(line.values[sel])}`, { "text-anchor": "end", "font-size": 13, "font-weight": 700, fill: C.blue });
    }
    if (derive && derived) {
      const best = Math.max(...cats.map((c, i) => derive.f(i)));
      T(svg, x0 - 8, bottom + 62, derive.name, { "text-anchor": "end", "font-size": 11.5, fill: SOFT_TEXT });
      cats.forEach((c, i) => {
        const v = derive.f(i);
        const top2 = bottom + 46;
        S("rect", { x: X(i) - 44, y: top2, width: 88, height: 23, rx: 6, fill: v === best ? C.greenSoft : "#fff", stroke: v === best ? C.green : "#b9b3a6", "stroke-width": v === best ? 2 : 1.2 }, svg);
        T(svg, X(i), top2 + 16, derive.show(v), { "text-anchor": "middle", "font-size": 12.5, "font-weight": v === best ? 700 : 400, fill: v === best ? C.green : C.line });
      });
    }
    let latex = `\\text{${catName}: ?}`;
    let caption = said;
    if (sel != null) {
      latex = derive && derived ? derive.latex(sel) : `\\text{${cats[sel]}: }${bars.tex(bars.values[sel])}\\quad\\text{and}\\quad ${line.tex(line.values[sel])}`;
      if (!caption) caption = `${cats[sel]}: follow the pink arrow to the left scale and the blue arrow to the right scale.`;
    }
    r.set(latex, null, caption);
  }
  draw();
}

/**
 * A pie chart to read.
 *   sectors: [{ name, color, angle }], or `k` in place of angle for a sector of k·x,
 *            or `rest: true` for the sector that takes what is left of 360°.
 *   find: { min, max, step, start, answer, check(x, sum) → { latex, ok, caption } }: the slider for x.
 *   share(i, angles) → { latex, caption }: what the chosen sector stands for.
 */
export function pieLab(root, { ask, lets = [], sectors, find = null, share, shareTab = "Each sector", start = null }) {
  let mode = find ? 0 : 1;
  let sel = start;
  let x = find ? find.start : 0;
  const svg = scene(640, 300);
  const r = readout();
  const xs = find ? slider({ label: "x", min: find.min, max: find.max, step: find.step, value: find.start, fmt: (v) => `${v}°`, play: false }) : null;
  const modes = find ? picks(["Find x", shareTab], (i) => { mode = i; draw(); }) : null;
  const row = picks(sectors.map((s) => s.name), (i) => { sel = i; if (find) { mode = 1; modes.set(1); } draw(); });
  if (find) modes.set(0);
  if (xs) xs.on((v) => { x = v; mode = 0; modes.set(0); draw(); });
  root.append(question(ask, lets));
  if (modes) root.append(modes.el);
  if (xs) root.append(xs.el);
  root.append(row.el, svg, r.el);
  if (find) root.append(buttonRow([[`Set x = ${find.answer}°`, () => xs.set(find.answer)]]));

  function angles(v) {
    const known = sectors.map((s) => (s.rest ? 0 : s.k ? s.k * v : s.angle));
    const sum = known.reduce((a, b) => a + b, 0);
    return { list: sectors.map((s, i) => (s.rest ? Math.max(0, 360 - sum) : known[i])), sum };
  }

  function draw() {
    clear(svg);
    const v = mode === 0 ? x : find ? find.answer : 0;
    const { list, sum } = angles(v);
    if (xs) xs.el.style.display = mode === 0 ? "" : "none";
    row.set(mode === 1 ? sel : null);
    drawPie(svg, {
      cx: 320,
      cy: 150,
      r: 112,
      sel: mode === 1 ? sel : null,
      onPick: (i) => { sel = i; if (find) { mode = 1; modes.set(1); } draw(); },
      sectors: sectors.map((s, i) => ({
        name: s.name,
        color: s.color,
        angle: list[i],
        text: mode === 0 && s.k ? `${s.k === 1 ? "" : s.k}x = ${fmt(list[i])}°` : mode === 0 && s.rest ? "the rest" : undefined,
      })),
    });
    if (mode === 0) {
      const out = find.check(x, sum, list);
      r.set(out.latex, out.ok, out.caption, { yes: "fits", no: "does not fit" });
      return;
    }
    if (sel == null) {
      r.set("\\text{Tap a sector}", null, "Each sector is its angle out of 360° of the whole.");
      return;
    }
    const out = share(sel, list);
    r.set(out.latex, null, out.caption);
  }
  draw();
}
