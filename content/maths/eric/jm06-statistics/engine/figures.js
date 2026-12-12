/**
 * Drawing helpers for fig() steps in books/<id>/solutions.js: statistical charts
 * (axes, broken lines, bars, pie sectors) and stem-and-leaf diagrams.
 *
 * Every helper returns SVG markup in page points. A chart on printed graph paper
 * is a `fixed` fig the size of that paper, with its layers as `over` figs, so
 * the axes, the points and the lines appear one step at a time. Text gets a
 * white halo from styles.css, so it stays readable on a printed grid.
 */

import { fig } from "./authoring.js";

export const INK = "#111";
export const DATA = "#c62828";
export const BLUE = "#1f5fbf";

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const n1 = (v) => Number(v.toFixed(2));

/** Rough width of serif text at `size`, for centring boxes and sizing figures. */
export const textWidth = (s, size = 10, bold = false) => String(s).length * size * (bold ? 0.53 : 0.48);

export function text(x, y, s, { anchor = "middle", size = 10, bold = false, italic = false, rot = 0, fill = INK } = {}) {
  const turn = rot ? ` transform="rotate(${rot} ${n1(x)} ${n1(y)})"` : "";
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" font-size="${size}"${bold ? ' font-weight="700"' : ""}${italic ? ' font-style="italic"' : ""} fill="${fill}"${turn}>${esc(s)}</text>`;
}

export function line(x1, y1, x2, y2, { stroke = INK, width = 1, dash = "" } = {}) {
  return `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="${stroke}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ""} stroke-linecap="round"/>`;
}

export function rect(x, y, w, h, { fill = "none", stroke = INK, width = 1, opacity = 1 } = {}) {
  return `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"${opacity < 1 ? ` fill-opacity="${opacity}"` : ""}/>`;
}

/** A "×" mark, as points are plotted in the notes. */
export function cross(x, y, { stroke = DATA, r = 3 } = {}) {
  return line(x - r, y - r, x + r, y + r, { stroke, width: 1.5 }) + line(x - r, y + r, x + r, y - r, { stroke, width: 1.5 });
}

export function polyline(points, { stroke = DATA, width = 1.5 } = {}) {
  return `<polyline points="${points.map(([x, y]) => `${n1(x)},${n1(y)}`).join(" ")}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
}

/**
 * Axes with their scales and titles. `ox`, `oy` is the origin; `xEnd` and `yTop`
 * are where the axes stop. `xTicks` / `yTicks`: [{ at, label }] in page points.
 * `brk` draws the break mark on the vertical axis just above the origin.
 * `yTitleX` moves the vertical title, e.g. into the margin beside printed graph paper.
 */
export function axes({ ox, oy, xEnd, yTop, xTicks = [], yTicks = [], title, titleAt, xTitle, yTitle, yTitleX, brk = false, size = 9 }) {
  let g = line(ox, oy, xEnd, oy, { width: 1.3 });
  if (brk) {
    const b = oy - 4;
    g += line(ox, yTop, ox, b - 9, { width: 1.3 });
    g += `<polyline points="${n1(ox)},${n1(b - 9)} ${n1(ox - 4)},${n1(b - 6.5)} ${n1(ox + 4)},${n1(b - 2.5)} ${n1(ox)},${n1(b)} ${n1(ox)},${n1(oy)}" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>`;
  } else g += line(ox, oy, ox, yTop, { width: 1.3 });
  for (const t of xTicks) {
    if (t.tick !== false) g += line(t.at, oy, t.at, oy + 3);
    g += text(t.at, oy + 12, t.label, { size });
  }
  for (const t of yTicks) {
    g += line(ox - 3, t.at, ox, t.at);
    g += text(ox - 5, t.at + 3.2, t.label, { anchor: "end", size });
  }
  if (brk || yTicks.every((t) => Math.abs(t.at - oy) > 1)) g += text(ox - 5, oy + 3.2, "0", { anchor: "end", size });
  if (title) {
    const [tx, ty] = titleAt || [(ox + xEnd) / 2, yTop - 10];
    String(title).split("\n").forEach((row, i) => { g += text(tx, ty + i * (size + 3), row, { size: size + 1, bold: true }); });
  }
  if (xTitle) g += text((ox + xEnd) / 2, oy + 25, xTitle, { size });
  if (yTitle) {
    const widest = Math.max(0, ...yTicks.map((t) => textWidth(t.label, size)));
    g += text(yTitleX ?? ox - widest - 12, (oy + yTop) / 2, yTitle, { size, rot: -90 });
  }
  return g;
}

/** Point on a circle, `deg` measured clockwise from the top (as a pie chart is drawn). */
export const onCircle = (cx, cy, r, deg) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)];

/**
 * One sector of a pie chart from angle `a0` to `a1` (clockwise from the top):
 * its two radii, a light tint and its label at the middle of the sector.
 */
export function sector(cx, cy, r, a0, a1, { label = [], fill = DATA, at = 0.6, size = 10, arc = false } = {}) {
  const [x0, y0] = onCircle(cx, cy, r, a0);
  const [x1, y1] = onCircle(cx, cy, r, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  let g = `<path d="M${n1(cx)},${n1(cy)} L${n1(x0)},${n1(y0)} A${r},${r} 0 ${large} 1 ${n1(x1)},${n1(y1)} Z" fill="${fill}" fill-opacity="0.1" stroke="none"/>`;
  g += line(cx, cy, x0, y0, { stroke: fill, width: 1.5 }) + line(cx, cy, x1, y1, { stroke: fill, width: 1.5 });
  if (arc) g += `<path d="M${n1(x0)},${n1(y0)} A${r},${r} 0 ${large} 1 ${n1(x1)},${n1(y1)}" fill="none" stroke="${INK}" stroke-width="1.2"/>`;
  const [lx, ly] = onCircle(cx, cy, r * at, (a0 + a1) / 2);
  const rows = [].concat(label);
  rows.forEach((row, i) => { g += text(lx, ly + (i - (rows.length - 1) / 2) * (size + 2) + size * 0.35, row, { size, bold: i === 0 }); });
  return g;
}

/**
 * A stem-and-leaf diagram as one figure step.
 *   stemLeaf({ title, stem: "Stem (10)", leaf: "Leaf (1)", rows: [[3, [2, 4, 5, 9]], …] })
 * Back to back: add `left: { name, rows: [[8, 6, 5, 3, 1], …] }` (leaves as written, the
 * largest on the far left) and `right: { name }`; `rows` are then the right-hand leaves.
 */
export function stemLeaf({ title, stem, leaf, rows, left, right, text: plain }) {
  const SIZE = 10;
  const STEP = 11;
  const ROW = 13.5;
  const most = (list) => Math.max(1, ...list.map((r) => r.length));
  const rightW = Math.max(most(rows.map((r) => r[1])) * STEP + 6, textWidth(leaf, SIZE) + 8);
  const leftW = left ? Math.max(most(left.rows) * STEP + 6, textWidth(leaf, SIZE) + 8) : 0;
  const stemW = Math.max(textWidth(stem, SIZE) + 10, 26);
  const titleRows = title ? String(title).split("\n") : [];
  const titleW = Math.max(0, ...titleRows.map((r) => textWidth(r, SIZE + 0.5, true)));
  const body = leftW + stemW + rightW;
  const w = Math.max(body, titleW) + 6;
  const x0 = (w - body) / 2;
  const xs = x0 + leftW;
  const xr = xs + stemW;
  let y = 0;
  let g = "";
  titleRows.forEach((row) => { y += 12; g += text(w / 2, y - 1.5, row, { size: SIZE + 0.5, bold: true }); });
  if (left) {
    y += 13;
    g += text(x0 + leftW / 2, y - 2, left.name, { size: SIZE, italic: true });
    g += text(xr + rightW / 2, y - 2, right?.name ?? "", { size: SIZE, italic: true });
  }
  y += 14;
  const headY = y - 3;
  if (left) g += text(xs - 5, headY, leaf, { anchor: "end", size: SIZE });
  g += text(xs + stemW / 2, headY, stem, { size: SIZE });
  g += text(xr + 5, headY, leaf, { anchor: "start", size: SIZE });
  g += line(x0, y + 1, x0 + body, y + 1, { width: 0.9 });
  const top = y + 1;
  rows.forEach(([s, leaves], i) => {
    const by = top + (i + 1) * ROW - 3.5;
    g += text(xs + stemW / 2, by, s, { size: SIZE });
    leaves.forEach((v, k) => { g += text(xr + 9 + k * STEP, by, v, { size: SIZE }); });
    if (left) {
      const mine = left.rows[i] || [];
      mine.forEach((v, k) => { g += text(xs - 9 - (mine.length - 1 - k) * STEP, by, v, { size: SIZE }); });
    }
  });
  const bottom = top + rows.length * ROW + 2;
  g += line(xr, top - 13, xr, bottom, { width: 0.9 });
  if (left) g += line(xs, top - 13, xs, bottom, { width: 0.9 });
  const said = plain ?? `${titleRows.join(" ")}: ${rows.map(([s, leaves], i) => `${left ? `${(left.rows[i] || []).join(" ")} | ` : ""}${s} | ${leaves.join(" ")}`).join("; ")}`;
  return fig({ w: n1(w), h: n1(bottom + 2), svg: g, text: said });
}
