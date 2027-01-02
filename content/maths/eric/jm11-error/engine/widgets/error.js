/**
 * Shared interactive tools for errors in measurement (JM11).
 *   rangeLine  a number line with the range of an actual value: a filled circle at the lower
 *              limit, a hollow one at the upper limit, the value now, and a value to test;
 *   rangeLab   one slider per measurement (lower limit to upper limit), a live picture, and
 *              where the result lands on its rangeLine;
 *   dim        a dimension line with its label.
 * Pictures exaggerate the small changes, because half a scale division would be invisible.
 */

import { C, S, T, H, scene, clear, axis, pin, slider, readout, question, buttonRow } from "./kit.js";

export const AMBER_TEXT = "#b46d00";

/** A number written with `dp` decimals, thin spaces in the thousands. */
export const num = (v, dp = 0) => {
  const [a, b] = Number(v).toFixed(dp).split(".");
  const g = a.length > 4 ? a.replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f") : a;
  return b ? `${g}.${b}` : g;
};

/** Trailing zeros dropped: 8.750 → "8.75". */
export const trim = (v, dp = 4) => {
  const s = Number(v).toFixed(dp);
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
};

/** Nearest scale mark: halfway goes up. */
export const snap = (v, step) => Math.round(v / step + 1e-9) * step;

export const words = (svg, x, y, s, color = C.line, attrs = {}) => T(svg, x, y, s, { "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: color, ...attrs });

/** A dimension line from (x1, y1) to (x2, y2) with end ticks; the label sits beside its middle. */
export function dim(svg, x1, y1, x2, y2, label, color = C.line, { dx = 0, dy = 0, anchor = "middle" } = {}) {
  const flat = Math.abs(y1 - y2) < 0.01;
  S("line", { x1, y1, x2, y2, stroke: color, "stroke-width": 1.5 }, svg);
  [[x1, y1], [x2, y2]].forEach(([x, y]) => S("line", { x1: x - (flat ? 0 : 5), y1: y - (flat ? 5 : 0), x2: x + (flat ? 0 : 5), y2: y + (flat ? 5 : 0), stroke: color, "stroke-width": 1.5 }, svg));
  words(svg, (x1 + x2) / 2 + dx, (y1 + y2) / 2 + dy, label, color, { "text-anchor": anchor });
}

/**
 * The range lo ≤ value < hi over an axis at height y.
 * cfg: { x, w, y, min, max, step, every, dp, lo, hi, vdp, unit, openLo, title, now, nowText, nowColor, target: { v, label } }
 */
export function rangeLine(svg, cfg) {
  const { x = 44, w = 552, y, min, max, step, every = 1, dp = 0, lo, hi, vdp = 4, unit = "", now, nowText, nowColor = C.ink, target } = cfg;
  const X = axis(svg, { x, y, w, min, max, step, every, label: (v) => num(v, dp) });
  const top = y - 26;
  S("rect", { x: X(lo), y: y - 9, width: X(hi) - X(lo), height: 8, fill: C.green, opacity: 0.32 }, svg);
  S("line", { x1: X(lo), y1: top, x2: X(hi), y2: top, stroke: C.green, "stroke-width": 3 }, svg);
  [[lo, !cfg.openLo], [hi, false]].forEach(([v, closed]) => {
    S("line", { x1: X(v), y1: y, x2: X(v), y2: top, stroke: C.green, "stroke-width": 1.6 }, svg);
    S("circle", { cx: X(v), cy: top, r: 5.5, fill: closed ? C.green : "#fff", stroke: C.green, "stroke-width": 2.2 }, svg);
  });
  const tx = target ? X(target.v) : null;
  if (target) {
    S("line", { x1: tx, y1: y + 7, x2: tx, y2: y - 78, stroke: C.amber, "stroke-width": 2.2, "stroke-dasharray": "6 4" }, svg);
    words(svg, tx, y - 84, target.label, AMBER_TEXT);
  }
  // Limit labels: centred over their ends, moved aside when the amber line or each other is in the way.
  const boxes = [];
  [[lo, "lower limit", -1], [hi, "upper limit", 1]].forEach(([v, name, side]) => {
    const value = `${trim(v, vdp)}${unit}`;
    const half = Math.max(name.length * 5.6, value.length * 7) / 2;
    const c = X(v);
    const spots = [c, c + side * (half + 2), c - side * (half + 2), c + side * (half + 14)];
    const free = (p) => p - half > 2 && p + half < 638 && (tx == null || tx < p - half - 5 || tx > p + half + 5)
      && !boxes.some(([a, b]) => p - half < b + 8 && p + half > a - 8);
    const p = spots.find(free) ?? spots[1];
    boxes.push([p - half, p + half]);
    words(svg, p, top - 27, name, C.green, { "font-size": 11, "font-weight": 400 });
    words(svg, p, top - 12, value, C.green);
  });
  if (now != null) pin(svg, X(now), y, nowColor, nowText ?? `${trim(now, vdp)}${unit}`, { up: false });
  return X;
}

/**
 * cfg: { ask, lets, vars: [{ k, label, mid, mae, unit, dp }], height, draw(svg, v, d),
 *        f(v), line: {…rangeLine without now/target}, target, ok(value, v), tex(v, value),
 *        say(v, value, at), yes, no, presets: [[label, { k: "lo" | "hi" | "mid" | number } | "lo" | "hi" | "mid"]] }
 * draw gets the actual values `v` and `d`, each offset from the measured value as −1 … 1.
 */
export function rangeLab(root, cfg) {
  const svg = scene(640, cfg.height);
  const r = readout();
  const TICKS = 10;
  const value = (q, n) => Number((q.mid + (n * q.mae) / TICKS).toFixed(6));
  const sliders = cfg.vars.map((q) => slider({
    label: q.label,
    min: -TICKS,
    max: TICKS,
    step: 1,
    value: q.start ?? 0,
    fmt: (n) => `${value(q, n).toFixed(q.dp)} ${q.unit}`,
    play: false,
  }));
  const put = (spec) => cfg.vars.forEach((q, i) => {
    const want = typeof spec === "string" ? spec : spec[q.k];
    sliders[i].set(want === "lo" ? -TICKS : want === "hi" ? TICKS : want === "mid" || want == null ? 0 : want);
  });
  root.append(...[
    question(cfg.ask, cfg.lets),
    ...sliders.map((s) => s.el),
    svg,
    r.el,
    cfg.presets ? buttonRow(cfg.presets.map(([label, spec]) => [label, () => put(spec)])) : null,
  ].filter(Boolean));

  function draw() {
    clear(svg);
    const v = {};
    const d = {};
    cfg.vars.forEach((q, i) => {
      v[q.k] = value(q, sliders[i].get());
      d[q.k] = sliders[i].get() / TICKS;
    });
    const out = cfg.f(v);
    const ok = cfg.ok ? cfg.ok(out, v) : null;
    cfg.draw(svg, v, d);
    const tol = 1e-7 * Math.max(1, Math.abs(cfg.line.hi));
    const at = Math.abs(out - cfg.line.lo) < tol ? "lo" : Math.abs(out - cfg.line.hi) < tol ? "hi" : null;
    rangeLine(svg, { ...cfg.line, target: cfg.target, now: out, nowText: cfg.nowText?.(out), nowColor: at ? C.pink : C.ink });
    const onTop = cfg.vars.some((q) => d[q.k] === 1);
    const tail = onTop && !cfg.quiet ? " An upper limit is never reached: the actual value is just below it." : "";
    r.set(cfg.tex(v, out), ok, `${cfg.say(v, out, at)}${tail}`, { yes: cfg.yes, no: cfg.no });
  }
  sliders.forEach((s) => s.on(draw));
  draw();
}

/** A row of buttons where one is chosen at a time. */
export function chooser(names, onPick) {
  const row = H("div", { class: "g-tabs" });
  const set = (i) => [...row.children].forEach((b, k) => b.classList.toggle("on", k === i));
  names.forEach((name, i) => row.append(H("button", { type: "button", onclick: () => { set(i); onPick(i); } }, [name])));
  return { el: row, set };
}
