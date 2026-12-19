import { SOLUTION_BY_ID } from "../book.js";

const COLORS = {
  pink: { stroke: "#e0609a", fill: "rgba(251, 224, 236, 0.34)" },
  blue: { stroke: "#3b7ddd", fill: "rgba(219, 232, 251, 0.32)" },
  green: { stroke: "#1d8a4a", fill: "rgba(223, 243, 230, 0.34)" },
  amber: { stroke: "#d4890a", fill: "rgba(253, 235, 200, 0.38)" },
  purple: { stroke: "#7d55c7", fill: "rgba(234, 225, 250, 0.36)" },
};
const PAD = 1.5;

function svgEl(name, attrs) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function tokenize(s) {
  return String(s).normalize("NFKC").toLowerCase().replace(/△/g, " ").match(/[a-z0-9]+/g) || [];
}

/**
 * A note with $inline maths$. A dollar for money is written \$ and shows as "$",
 * so "costs \$21 000" never becomes "costs \21000".
 */
function rich(text) {
  const MONEY = "\u0001";
  const nodes = [];
  String(text).replace(/\\\$/g, MONEY).split("$").forEach((piece, i) => {
    const part = piece.replaceAll(MONEY, i % 2 ? "\\$" : "$");
    if (i % 2 === 0) {
      // Plain text: also drop a bare TeX backslash left in front of a digit.
      const clean = part.replace(/\\(?=\d)/g, "");
      if (clean) nodes.push(document.createTextNode(clean));
      return;
    }
    const span = document.createElement("span");
    if (window.katex) {
      span.innerHTML = window.katex.renderToString(part, { throwOnError: false, displayMode: false });
      span.querySelector(".katex-mathml")?.remove();
    } else span.textContent = part;
    nodes.push(span);
  });
  return nodes;
}

/**
 * One rectangle per printed row covered by `phrase`, in PDF points. The search
 * starts below the previous question's region because some stems begin above
 * the detected anchor.
 */
export function questionRects(page, q, phrase) {
  const want = tokenize(phrase);
  if (!want.length || !page.text) return [];
  const idx = page.questions.findIndex((item) => item.id === q.id);
  const prev = idx > 0 ? page.questions[idx - 1] : null;
  const top = q.anchor ? q.anchor[0] : q.region[1];
  // In two columns the previous question's answer box hangs below this question's
  // label, so its bottom cannot be the start of the search.
  const yLo = prev && prev.region[3] > top + 1 ? top - 2 : (prev ? prev.region[3] - 1 : 0);
  // A region grown up beside the parts of a question still leaves those parts linkable.
  const next = page.questions[idx + 1];
  const yHi = Math.max(q.region[1], next?.anchor ? next.anchor[0] - 1 : q.region[1]);
  const toks = [];
  for (const row of page.text) {
    if (row[0] < yLo || row[0] >= yHi) continue;
    for (const w of row[2]) {
      for (const tok of tokenize(w[2] || "")) {
        toks.push({ tok, x0: w[0], x1: w[1], y0: row[0], y1: row[1] });
      }
    }
  }
  for (let i = 0; i <= toks.length - want.length; i++) {
    if (!want.every((w, k) => toks[i + k].tok === w)) continue;
    const groups = [];
    for (const t of toks.slice(i, i + want.length)) {
      const g = groups.find((item) => Math.abs(item.y0 - t.y0) < 1);
      if (g) {
        g.x0 = Math.min(g.x0, t.x0);
        g.x1 = Math.max(g.x1, t.x1);
        g.y1 = Math.max(g.y1, t.y1);
      } else groups.push({ x0: t.x0, x1: t.x1, y0: t.y0, y1: t.y1 });
    }
    return groups.map((g) => ({ x: g.x0, y: g.y0, w: g.x1 - g.x0, h: g.y1 - g.y0 }));
  }
  return [];
}

function sheetPoint(sheet, rect) {
  const origin = sheet.getBoundingClientRect();
  const k = sheet.offsetWidth / (origin.width || sheet.offsetWidth);
  return {
    x: (rect.left - origin.left) * k,
    y: (rect.top - origin.top) * k,
    w: rect.width * k,
    h: rect.height * k,
  };
}

function makeRect(box, link, open, id) {
  const c = COLORS[link.color] || COLORS.blue;
  const rect = svgEl("rect", {
    x: box.x - PAD,
    y: box.y - PAD,
    width: Math.max(1, box.w + PAD * 2),
    height: Math.max(1, box.h + PAD * 2),
    rx: 3,
    stroke: c.stroke,
    class: open ? "lk-r" : "lk-r hint",
    "data-link": link.key,
    "data-q": id,
  });
  rect.style.fill = c.fill;
  return { rect, area: box.w * box.h };
}

/**
 * Answer-side marker: a coloured underline (dotted when closed) with a
 * transparent hit area. Nested links drop the line by 2.6 pt per enclosing
 * `.lk-*`. The stroke stays under its own ink: the next line, and a wrapped
 * piece of the same step, stop it short so it cannot cross the working.
 */
function underlineLimit(sheet, node, box) {
  const qa = node.closest(".qa");
  if (!qa) return Infinity;
  const ownLine = node.closest(".ln");
  const ownSeg = node.closest(".seg");
  let limit = Infinity;
  for (const el of qa.querySelectorAll(".ln, .seg")) {
    if (el === ownLine || el === ownSeg || el.contains(node)) continue;
    for (const r of el.getClientRects()) {
      if (r.width < 0.5 || r.height < 0.5) continue;
      const b = sheetPoint(sheet, r);
      const overlapsX = b.x < box.x + box.w - 0.4 && box.x < b.x + b.w - 0.4;
      if (!overlapsX || b.y < box.y + box.h * 0.45) continue;
      limit = Math.min(limit, b.y - 1.4);
    }
  }
  return limit;
}

/**
 * The fraction bar just below a numerator, in screen pixels. The underline of a
 * numerator has to stay above that bar; a piece that reaches the bar or the
 * denominator is the whole fraction and is underlined normally. Null otherwise.
 */
function barAbove(node, cr) {
  // inkRects hands back top/height; a DOMRect also has bottom. Either way the
  // piece must sit entirely above the bar, or the stroke belongs under the fraction.
  const bottom = cr.bottom ?? cr.top + cr.height;
  let top = null;
  for (let f = node.parentElement?.closest(".mfrac"); f; f = f.parentElement?.closest(".mfrac")) {
    const bar = f.querySelector(".frac-line");
    if (!bar) continue;
    const y = bar.getBoundingClientRect().top;
    if (bottom > y + 1) continue;
    top = top == null ? y : Math.min(top, y);
  }
  return top;
}

function makeUnderline(box, link, open, id, depth = 0, yLimit = Infinity, fontSize = 12.5, ceiling = 0) {
  const c = COLORS[link.color] || COLORS.blue;
  const g = svgEl("g", {
    class: open ? "lk-u-g" : "lk-u-g hint",
    "data-link": link.key,
    "data-q": id,
  });
  if (open) {
    g.append(svgEl("rect", {
      x: box.x,
      y: box.y,
      width: Math.max(1, box.w),
      height: Math.max(1, box.h),
      class: "lk-tint",
      fill: c.fill,
    }));
  }
  const drop = Math.max(3.2, fontSize * 0.36) + depth * 2.6;
  let y = box.y + box.h + drop;
  // A numerator's stroke is centred in the gap above the fraction bar. The gap is
  // only about a point tall, so the line is drawn thinner (see .lk-u.tight).
  if (ceiling && ceiling > box.y + box.h + 0.4) y = Math.min(y, (box.y + box.h + ceiling) / 2);
  if (y > yLimit) y = yLimit;
  const minY = box.y + box.h + (ceiling ? 0.15 : 0.8);
  if (y < minY) y = minY;
  g.append(svgEl("rect", {
    x: box.x,
    y: box.y,
    width: Math.max(1, box.w),
    height: Math.max(1, y - box.y + 2),
    class: "lk-hit",
  }));
  g.append(svgEl("line", {
    x1: box.x,
    y1: y,
    x2: box.x + Math.max(1, box.w),
    y2: y,
    stroke: c.stroke,
    class: open ? (ceiling ? "lk-u tight" : "lk-u") : (ceiling ? "lk-u hint tight" : "lk-u hint"),
  }));
  return { rect: g, area: box.w * box.h, y };
}

/** How many enclosing `.lk-*` ancestors sit inside the same answer box. */
function linkDepth(node) {
  let depth = 0;
  for (let el = node.parentElement; el && !el.classList.contains("abox") && !el.classList.contains("qa"); el = el.parentElement) {
    if ([...el.classList].some((c) => /^lk-/.test(c))) depth++;
  }
  return depth;
}

/**
 * Screen boxes to underline for one answer node. A KaTeX span's own box is
 * only its baseline row, so fractions, powers and roots are measured from
 * their glyphs and rules instead. Wrapped prose keeps one box per line.
 */
function inkRects(node) {
  const lines = [];
  for (const r of node.getClientRects()) {
    if (r.width < 0.4 || r.height < 0.4) continue;
    const row = lines.find((l) => r.top < l.bottom - 1 && l.top < r.bottom - 1);
    if (!row) {
      lines.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
      continue;
    }
    row.left = Math.min(row.left, r.left);
    row.top = Math.min(row.top, r.top);
    row.right = Math.max(row.right, r.right);
    row.bottom = Math.max(row.bottom, r.bottom);
  }
  for (const l of lines) Object.assign(l, { width: l.right - l.left, height: l.bottom - l.top });
  if (lines.length > 1 || !node.closest(".katex")) return lines;
  let box = null;
  const add = (r) => {
    if (r.width < 0.4 && r.height < 0.4) return;
    box = box
      ? { left: Math.min(box.left, r.left), top: Math.min(box.top, r.top), right: Math.max(box.right, r.right), bottom: Math.max(box.bottom, r.bottom) }
      : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  };
  const range = document.createRange();
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.data.trim() || t.parentElement.closest(".katex-mathml")) continue;
    range.selectNodeContents(t);
    for (const r of range.getClientRects()) add(r);
  }
  for (const el of node.querySelectorAll(".frac-line, .overline-line, .underline-line, .hide-tail, svg")) {
    for (const r of el.getClientRects()) add(r);
  }
  if (!box) return lines;
  return [{ left: box.left, top: box.top, width: box.right - box.left, height: box.bottom - box.top }];
}

/** A constructed table keeps its review label closed until every body row is open. */
function tableUnfinished(node) {
  const line = node.closest(".ln.table");
  if (!line || !line.querySelector("tr[data-body]")) return false;
  return line.classList.contains("hid") || line.classList.contains("partial");
}

function answerNodes(qa, key) {
  return [...qa.querySelectorAll(`.lk-${key}`)].filter((n) => !n.closest(".ln.hid") && !tableUnfinished(n));
}

function linkWaitingOnTable(qa, key) {
  return [...qa.querySelectorAll(`.lk-${key}`)].some((n) => tableUnfinished(n));
}

function overlaps(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function clearLinks(sheet, id) {
  sheet.querySelector(`.rev[data-q="${id}"]`)?.remove();
  const ctl = sheet.querySelector(`.qa[data-q="${id}"] .ctl`);
  if (ctl?.dataset.home) ctl.style.left = ctl.dataset.home;
}

/** The visible window of an answer that scrolls inside its region, in sheet points. */
function viewOf(sheet, qa) {
  return qa.classList.contains("scroll") ? sheetPoint(sheet, qa.querySelector(".qa-in").getBoundingClientRect()) : null;
}

function inView(view, b) {
  const mid = b.y + b.h / 2;
  return !view || (mid > view.y && mid < view.y + view.h);
}

/**
 * Draws faint dashed hints for every link of one question; links in `open`
 * get solid markers (boxes on the question, underlines in the answer), a
 * remark tag and a leader. Returns the control column left (relative to the
 * answer region) when tags sit right of the boxes, so the step buttons can
 * slide clear of them.
 */
export function renderLinks(sheet, id, page, q, open) {
  clearLinks(sheet, id);
  // An open tag keeps its place while other tags open and close around it. A tag
  // that is closed is forgotten, so it takes the best free place when it opens again.
  const stick = (sheet._lkStick ??= new Map());
  const stickQ = stick.get(id) || new Map();
  stick.set(id, stickQ);
  for (const key of [...stickQ.keys()]) {
    if (!open.has(key)) stickQ.delete(key);
  }
  const sol = SOLUTION_BY_ID[id];
  const qa = sheet.querySelector(`.qa[data-q="${id}"]`);
  const boxes = qa ? [...qa.querySelectorAll(".abox")] : [];
  const overlay = sheet.querySelector(".overlay");
  if (!sol?.links || !qa || !boxes.length || !overlay) return null;

  const layer = document.createElement("div");
  layer.className = "rev";
  layer.dataset.q = id;
  const svg = svgEl("svg", { viewBox: `0 0 ${page.width} ${sheet.offsetHeight || page.height}` });
  layer.append(svg);
  overlay.append(layer);

  // Page text sits lower on a sheet that has opened room under a grown answer.
  const sy = sheet.shiftY || ((y) => y);
  const qTop = parseFloat(qa.style.top) || q.region[1];
  const at = { ...q, region: [q.region[0], qTop, q.region[2], qTop + qa.offsetHeight] };
  // Only the lines scrolled into a long answer's window are marked.
  const view = viewOf(sheet, qa);
  const viewBottom = view ? view.y + view.h : Infinity;
  const tags = [];
  const rects = [];
  const marks = [];
  for (const link of sol.links) {
    if (linkWaitingOnTable(qa, link.key)) continue;
    const isOpen = open.has(link.key);
    for (const phrase of link.q || []) {
      for (const r of questionRects(page, q, phrase)) rects.push(makeRect({ ...r, y: sy(r.y) }, link, isOpen, id));
    }
    const nodes = [];
    for (const n of answerNodes(qa, link.key)) {
      const depth = linkDepth(n);
      const fontSize = parseFloat(getComputedStyle(n).fontSize) || 12.5;
      // The last underlined piece of the node is where its leader starts.
      let rule = null;
      for (const cr of inkRects(n)) {
        const box = sheetPoint(sheet, cr);
        if (!inView(view, box)) continue;
        const bar = barAbove(n, cr);
        const ceiling = bar == null ? 0 : sheetPoint(sheet, { left: 0, top: bar, width: 0, height: 0 }).y;
        const made = makeUnderline(box, link, isOpen, id, depth, Math.min(viewBottom, underlineLimit(sheet, n, box)), fontSize, ceiling);
        rects.push(made);
        // The tint and the stroke under it: no tag may cover them, no other leader may cross them.
        marks.push({ x: box.x, y: box.y, w: box.w, h: made.y + 1 - box.y, text: box.h, key: link.key, open: isOpen });
        rule = { x1: box.x, x2: box.x + box.w, top: box.y, bottom: box.y + box.h, y: made.y };
      }
      if (rule) nodes.push({ n, rule });
    }
    if (!nodes.length) continue;
    const spots = nodes.map(({ n, rule }) => {
      const hostEl = n.closest(".abox") || boxes[0];
      const ink = inkRects(n);
      return { anchor: sheetPoint(sheet, ink.length === 1 ? ink[0] : n.getBoundingClientRect()), hostEl, rule };
    });
    // A link marked in several places hangs its tag from whichever part has the best place.
    tags.push({ link, open: isOpen, spots, wanted: link.at != null ? spots[Math.min(link.at, nodes.length - 1)] : null });
  }
  rects.sort((a, b) => b.area - a.area);
  for (const r of rects) svg.append(r.rect);

  const boxS = new Map();
  for (const b of boxes) {
    const s = sheetPoint(sheet, b.getBoundingClientRect());
    if (view) {
      const top = Math.max(s.y, view.y);
      const end = Math.min(s.y + s.h, viewBottom);
      if (end <= top) continue;
      Object.assign(s, { y: top, h: end - top });
    }
    boxS.set(b, s);
  }
  // Only open tags are laid out: a closed tag reserves no room, so opening or
  // closing one link never moves the tag of another.
  const live = [];
  for (const t of tags) {
    if (!t.open) continue;
    t.spots = t.spots.filter((s) => boxS.has(s.hostEl));
    if (t.spots.length) live.push(t);
  }
  if (!live.length) return null;
  for (const t of live) {
    const d = document.createElement("div");
    d.className = `lk-tag c-${t.link.color}`;
    d.append(...rich(t.link.note));
    layer.append(d);
    const size = sheetPoint(sheet, d.getBoundingClientRect());
    t.el = d;
    t.w = size.w;
    t.h = size.h || 16;
  }

  // Everything a tag or its leader must stay clear of, in sheet points. `t` is the
  // clear space a tag keeps from it (beside, above and below) and `w` the clear
  // space a leader keeps. Text needs more room beside it than above or below,
  // where its line box already holds some.
  const sheetW = sheet.offsetWidth;
  const sheetH = sheet.offsetHeight || page.height;
  const obs = [];
  const add = (list, t, w, more) => {
    for (const o of list) obs.push({ x: o.x, y: o.y, w: o.w, h: o.h, tx: t[0], ty: t[1], wx: w[0], wy: w[1], ...more });
  };
  add(inkRows(sheet), [6, 3.5], [3, 1.4], { ink: true });
  for (const row of page.text || []) {
    const y = sy(row[0]);
    const h = sy(row[1]) - y;
    add(row[2].map((w) => ({ x: w[0], y, w: w[1] - w[0], h })), [6, 3.5], [3, 1.4]);
    // A leader does not run through a printed line between two of its words
    // (only as a last resort, see FITS).
    const gaps = [];
    row[2].forEach((w, i) => {
      const next = row[2][i + 1];
      if (next && next[0] > w[1] && next[0] - w[1] <= 2 * JOIN) gaps.push({ x: w[1], y, w: next[0] - w[1], h });
    });
    add(gaps, [0, 0], [0, 1.4], { soft: true });
  }
  // The step buttons of this question slide clear of its tags (see ctlBand); every
  // other button on the sheet stays where it is.
  const ownCtl = qa.querySelector(".ctl");
  add([...sheet.querySelectorAll(".mcl, .ctl, .ctl .prog, .qa-bar")]
    .filter((el) => el !== ownCtl && el.parentElement !== ownCtl)
    .map((el) => sheetPoint(sheet, el.getBoundingClientRect()))
    .filter((s) => s.w > 0.5 && s.h > 0.5), [4, 3], [2.5, 2]);
  const hintsOff = Boolean(sheet.closest(".no-hints"));
  for (const m of marks) {
    if (!m.open && hintsOff) continue;
    add([m], [2, 1.5], [1, 1], { key: m.key });
    // The stem of another leader stays off the place where this part's own leader starts.
    const end = rowEnd({ obs }, m.x + m.w, m.y + m.text / 2);
    if (end - (m.x + m.w) <= JOIN) add([{ x: end, y: m.y, w: START_GAP + BAR, h: m.text }], [0, 0], [0, 0], { key: m.key, zone: true });
  }
  for (const other of sheet.querySelectorAll(".rev")) {
    if (other === layer || !other._obs) continue;
    add(other._obs.tags, [4, 3], [2.5, 2]);
    add(other._obs.wires, [3, 2.5], [2.5, 2.5], { wire: true });
  }
  const scene = { obs, w: sheetW, h: sheetH, kt: 1, kw: 1, cross: false, ctl: ctlBand(sheet, qa, obs, sheetW), ctlX: null };

  const mine = { tags: [], wires: [] };
  const sigOf = (t, spot) => [spot.rule.x1, spot.rule.x2, spot.rule.top, spot.rule.y, t.w, t.h].map((v) => Math.round(v * 2)).join(",");
  const settle = (t, got) => {
    Object.assign(t, { x: got.x, top: got.top, pts: got.pts, placed: true });
    const rect = { x: t.x, y: t.top, w: t.w, h: t.h };
    const segs = [];
    for (let i = 1; i < t.pts.length; i++) segs.push(segment(t.pts[i - 1], t.pts[i]));
    add([rect], [4, 3], [2.5, 2]);
    add(segs, [3, 2.5], [2.5, 2.5], { wire: true });
    slideCtl(scene, rect, 3);
    for (const s of segs) slideCtl(scene, s, 2);
    mine.tags.push(rect);
    mine.wires.push(...segs);
    if (got.level >= 0) stickQ.set(t.link.key, { x: t.x, top: t.top, pts: t.pts.map((p) => [...p]), level: got.level, sig: sigOf(t, got.spot) });
    else stickQ.delete(t.link.key);
    // For the QA pass: a tag that had to give up some clear space, or found none.
    if (got.level) t.el.dataset.fit = got.level < 0 ? "forced" : "tight";
  };
  const reuse = (t) => {
    const prev = stickQ.get(t.link.key);
    const spot = prev && t.spots.find((s) => sigOf(t, s) === prev.sig);
    if (!spot) return null;
    const at = { ...scene, ...FITS[prev.level] };
    if (tagBlocked(at, { x: prev.x, y: prev.top, w: t.w, h: t.h })) return null;
    for (let i = 1; i < prev.pts.length; i++) {
      if (wireBlocked(at, segment(prev.pts[i - 1], prev.pts[i]), t.link.key)) return null;
    }
    return { ...prev, spot };
  };

  // Tags that are already open stay put; then the new ones take what is free,
  // lower lines first so that their leaders stay nearest the text.
  const byKey = new Map(live.map((t) => [t.link.key, t]));
  for (const key of [...stickQ.keys()]) {
    const t = byKey.get(key);
    const kept = t && reuse(t);
    if (kept) settle(t, kept);
  }
  const lowest = (t) => Math.max(...t.spots.map((s) => s.rule.y));
  const fresh = live.filter((t) => !t.placed).sort((a, b) => lowest(b) - lowest(a) || a.link.key.localeCompare(b.link.key));
  for (const t of fresh) settle(t, findPlace(scene, t, (spot) => boxS.get(spot.hostEl)));

  for (const t of live) {
    t.el.style.left = `${t.x}px`;
    t.el.style.top = `${t.top}px`;
    leader(svg, t.link.color, t.pts);
  }
  layer._obs = mine;
  if (!scene.ctl || scene.ctlX == null) return null;
  return { ctlLeft: scene.ctl.left + scene.ctlX - scene.ctl.x };
}

/* ---------- where a tag goes, and how its leader runs ---------- */

const START_GAP = 4.5; // from the end of the text to the dot that starts a leader
const TAG_GAP = 9;     // from that dot to a tag beside it
const BAR = 7;         // from the dot to the stem of a "7"
const STEM = 6;        // the shortest stem
const HANG = 7;        // how far a tag reaches past the stem it hangs from
const JOIN = 8;        // ink closer than this on one line reads as one piece
const TAIL = 160;      // the longest rest-of-line a leader may start behind
const MAX_BAR = 80;    // the longest run of a "7" before its stem
const CTL_GAP = 6;     // from a tag to the step buttons that slid clear of it

function touches(a, b, px = 0, py = px) {
  return a.x < b.x + b.w + px && b.x < a.x + a.w + px && a.y < b.y + b.h + py && b.y < a.y + a.h + py;
}

function segment(p, q) {
  return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), w: Math.abs(p[0] - q[0]), h: Math.abs(p[1] - q[1]) };
}

/**
 * The ink of every answer on the sheet, in sheet points: one box per run of text
 * on a line. Runs more than JOIN apart (the columns of a short answer) stay
 * separate, so the room between them can take a tag.
 */
function inkRows(sheet) {
  const origin = sheet.getBoundingClientRect();
  const k = sheet.offsetWidth / (origin.width || sheet.offsetWidth);
  const range = document.createRange();
  const rows = [];
  const joins = (m, b) => b.x < m.x + m.w + JOIN && m.x < b.x + b.w + JOIN
    && Math.min(m.y + m.h, b.y + b.h) - Math.max(m.y, b.y) > 0.5 * Math.min(m.h, b.h);
  const grow = (m, b) => {
    const x1 = Math.max(m.x + m.w, b.x + b.w);
    const y1 = Math.max(m.y + m.h, b.y + b.h);
    m.x = Math.min(m.x, b.x);
    m.y = Math.min(m.y, b.y);
    m.w = x1 - m.x;
    m.h = y1 - m.y;
  };
  for (const box of sheet.querySelectorAll(".qa .abox")) {
    const view = viewOf(sheet, box.closest(".qa"));
    const mine = [];
    const add = (r) => {
      if (r.width < 0.4 || r.height < 0.4) return;
      const b = { x: (r.left - origin.left) * k, y: (r.top - origin.top) * k, w: r.width * k, h: r.height * k };
      const row = mine.find((m) => joins(m, b));
      if (row) grow(row, b);
      else mine.push(b);
    };
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (!t.data.trim() || t.parentElement.closest(".katex-mathml")) continue;
      range.selectNodeContents(t);
      for (const r of range.getClientRects()) add(r);
    }
    // Rules, drawings, tables, and the grey bar that stands in for a hidden step.
    for (const el of box.querySelectorAll(".frac-line, .overline-line, .underline-line, .hide-tail, svg, .tbl, .tbo, .ln.note, .ln.hid")) {
      for (const r of el.getClientRects()) add(r);
    }
    // Pieces that grew towards each other are one piece.
    for (let i = 0; i < mine.length; i++) {
      for (let j = i + 1; j < mine.length; j++) {
        if (!joins(mine[i], mine[j])) continue;
        grow(mine[i], mine[j]);
        mine.splice(j, 1);
        j = i;
      }
    }
    for (const m of mine) {
      if (view) {
        // An answer that scrolls shows only the lines in its window.
        const top = Math.max(m.y, view.y);
        const end = Math.min(m.y + m.h, view.y + view.h);
        if (end - top < 1) continue;
        m.y = top;
        m.h = end - top;
      }
      rows.push(m);
    }
  }
  return rows;
}

/** Where the ink that runs on from x at height y stops: the end of that line. */
function rowEnd(scene, x, y) {
  let end = x;
  for (let again = true; again;) {
    again = false;
    for (const o of scene.obs) {
      if (!o.ink || o.y > y + 1 || o.y + o.h < y - 1 || o.x > end + JOIN || o.x + o.w <= end + 0.3) continue;
      end = o.x + o.w;
      again = true;
    }
  }
  return end;
}

/**
 * This question's step buttons at their home place. They slide right of any tag
 * or leader that reaches them, as far as the next thing on the page allows.
 */
function ctlBand(sheet, qa, obs, sheetW) {
  const ctl = qa.querySelector(".ctl");
  if (!ctl || !ctl.offsetWidth) return null;
  const o = sheetPoint(sheet, qa.getBoundingClientRect());
  const left = parseFloat(ctl.dataset.home ?? ctl.style.left) || 0;
  const x = o.x + left;
  let x1 = x + ctl.offsetWidth;
  let y0 = o.y + ctl.offsetTop;
  let y1 = y0 + ctl.offsetHeight;
  const prog = ctl.querySelector(".prog");
  if (prog?.offsetWidth) {
    const top = o.y + ctl.offsetTop + prog.offsetTop;
    x1 = Math.max(x1, x + prog.offsetLeft + prog.offsetWidth);
    y1 = Math.max(y1, top + prog.offsetHeight);
    y0 = Math.min(y0, top);
  }
  let maxRight = sheetW - 6;
  for (const b of obs) {
    if (b.y >= y1 + 2 || b.y + b.h <= y0 - 2 || b.x < x1) continue;
    maxRight = Math.min(maxRight, b.x - 3);
  }
  return { x, y: y0, w: x1 - x, h: y1 - y0, ty: 3, left, maxRight: Math.max(maxRight, x1) };
}

function inBand(c, rect, pad) {
  return c && rect.y < c.y + c.h + pad && rect.y + rect.h > c.y - pad && rect.x + rect.w > c.x - pad;
}

/** True when `rect` reaches the step buttons and they have no room left to slide clear. */
function ctlStuck(scene, rect, pad) {
  const c = scene.ctl;
  return inBand(c, rect, pad) && rect.x + rect.w + CTL_GAP + c.w > c.maxRight;
}

function slideCtl(scene, rect, pad) {
  const c = scene.ctl;
  if (inBand(c, rect, pad)) scene.ctlX = Math.max(scene.ctlX ?? c.x, rect.x + rect.w + CTL_GAP);
}

const OUT = { out: true };

/** What a tag at `rect` would touch: something on the sheet, the sheet's edge (OUT), or null. */
function tagBlocked(scene, rect) {
  if (rect.x < 3 || rect.x + rect.w > scene.w - 3 || rect.y < 3 || rect.y + rect.h > scene.h - 6) return OUT;
  for (const o of scene.obs) {
    if (o.soft || o.zone) continue;
    if (touches(rect, o, o.tx * scene.kt, o.ty * scene.kt)) return o;
  }
  return ctlStuck(scene, rect, 3 * scene.kt) ? scene.ctl : null;
}

/**
 * What a leader along `seg` would touch. Its own marked part does not count. A
 * stem also keeps off the places where the leaders of other parts start.
 */
function wireBlocked(scene, seg, key, stem = false) {
  for (const o of scene.obs) {
    if ((o.key != null && o.key === key) || ((o.wire || o.soft) && scene.cross)) continue;
    if (o.zone && !(stem && scene.kt === 1)) continue;
    if (touches(seg, o, o.wx * scene.kw, o.wy * scene.kw)) return o;
  }
  return ctlStuck(scene, seg, 2 * scene.kw) ? scene.ctl : null;
}

/** How much clear space is asked for: all of it first, then less, then leaders may cross. */
const FITS = [
  { kt: 1, kw: 1, cross: false },
  { kt: 0.7, kw: 0.4, cross: false },
  { kt: 0.35, kw: 0.15, cross: false },
  { kt: 0.35, kw: 0.15, cross: true },
];

function findPlace(scene, t, hostOf) {
  const spots = t.wanted && t.spots.includes(t.wanted) ? [t.wanted] : t.spots;
  for (const [level, fit] of FITS.entries()) {
    let best = null;
    for (const spot of spots) {
      const got = findSpot({ ...scene, ...fit }, t, spot, hostOf(spot));
      if (got && (!best || got.cost < best.cost - 0.01)) best = { ...got, spot, level };
    }
    if (best) return best;
  }
  const spot = spots.reduce((a, b) => (b.rule.y > a.rule.y ? b : a));
  return forcedSpot(scene, t, spot, hostOf(spot));
}

/**
 * The cheapest clear place for a tag on one marked part, or null. The cost is the
 * length of the leader, so a tag stays as near its text as the page allows:
 *   beside  a short straight leader to a tag right of the line;
 *   drop    straight down from the underline to a tag just below it;
 *   "7"     right from the dot, then down the first clear channel into free
 *           space nearby (up, when there is no room below).
 * Green leans towards the straight drop and blue towards the "7".
 */
function findSpot(scene, t, spot, host) {
  const r = spot.rule;
  const key = t.link.key;
  const mid = (r.top + r.bottom) / 2;
  const floor = Math.min(scene.h - 6, Math.max(host.y + host.h, r.y) + 3 * t.h + 8);
  const roof = Math.max(3, Math.min(host.y, r.top) - 3 * t.h - 8);
  const near = {
    ...scene,
    obs: scene.obs.filter((o) => o.y < floor + 6 && o.y + o.h > roof - 6 && o.x + o.w > r.x1 - t.w - 12),
  };
  const box = (x, top) => ({ x, y: top, w: t.w, h: t.h });
  let best = null;
  const offer = (c) => {
    if (!best || c.cost < best.cost) best = c;
  };

  // Where the leader starts. A: a dot after the line, level with the marked part,
  // when the part (all but) ends its line. A part of a fraction with more of the
  // line after it starts after the whole line instead, level with the bar.
  // B: the end of the part's own underline, running on under the rest of the
  // line. Either way no leader strikes through the working.
  const dotFree = (p) => {
    const dot = { x: p[0] - 2.2, y: p[1] - 2.2, w: 4.4, h: 4.4 };
    return !near.obs.some((o) => !o.soft && !o.zone && !(o.key != null && o.key === key) && touches(dot, o, 0.4)) && !ctlStuck(near, dot, 2);
  };
  let end = rowEnd(near, r.x2, mid);
  let A = [end + START_GAP, mid];
  if (!dotFree(A)) {
    A = null;
    const rest = near.obs.filter((o) => o.ink && o.x <= r.x2 + JOIN && o.x + o.w > r.x2 + 2 && o.y < r.bottom + 2 && o.y + o.h > r.top - 2)
      .reduce((a, b) => (!a || b.x + b.w > a.x + a.w ? b : a), null);
    if (rest) {
      const y = rest.y + rest.h / 2;
      end = rowEnd(near, rest.x + rest.w, y);
      if (dotFree([end + START_GAP, y])) A = [end + START_GAP, y];
    }
  }
  const tail = end - r.x2;
  if (tail > TAIL) A = null;
  const behind = tail > JOIN ? tail * 0.5 : 0;
  const B = tail > JOIN || !A ? [r.x2 + 2.5, r.y] : null;

  if (A) {
    const y = A[1];
    for (const dx of [0, 6, 14, 26, 44, 70, 100, 130]) {
      const x = A[0] + TAG_GAP + dx;
      const run = TAG_GAP + behind + dx * 1.2 + (dx > 26 ? 12 : 0);
      if (best && run >= best.cost) break;
      if (wireBlocked(near, segment(A, [x - 1, y]), key)) break;
      for (const dy of [0, 3, -3]) {
        const cost = run + 2 * Math.abs(dy);
        if (best && cost >= best.cost) continue;
        const top = y - t.h / 2 + dy;
        if (tagBlocked(near, box(x, top))) continue;
        offer({ x, top, pts: [A, [x - 1, y]], cost });
      }
    }
  }

  // A stem with the tag at its end. `stops` are the places for the stem, nearest
  // first; `hangs` say how far left of the stem the tag starts.
  const stems = (lead, dir, stops, base, hangs) => {
    const from = lead[lead.length - 1];
    const y0 = from[1];
    for (const xs of stops) {
      const bar = xs - from[0];
      if (best && base + bar + STEM >= best.cost) break;
      if (bar > 0.1 && wireBlocked(near, segment(from, [xs, y0]), key)) break;
      const head = bar > 0.1 ? [...lead, [xs, y0]] : lead;
      hangs.forEach((hang, i) => {
        const x = xs - hang;
        let edge = y0 + dir * STEM;
        for (let guard = 0; guard < 40; guard++) {
          const cost = base + bar + Math.abs(edge - y0) + i * 0.4;
          if (best && cost >= best.cost) return;
          if (dir > 0 ? edge + t.h > floor : edge - t.h < roof) return;
          if (wireBlocked(near, segment([xs, y0], [xs, edge - dir]), key, true)) return;
          const top = dir > 0 ? edge : edge - t.h;
          const hit = tagBlocked(near, box(x, top));
          if (!hit) {
            offer({ x, top, pts: [...head, [xs, edge - dir]], cost });
            return;
          }
          if (hit.out) return;
          // Past whatever is in the way, with the clear space a tag keeps.
          const pad = hit.ty * near.kt + 0.05;
          edge = dir > 0 ? Math.max(edge + 0.5, hit.y + hit.h + pad) : Math.min(edge - 0.5, hit.y - pad);
        }
      });
    }
  };
  // Stem places right of a start: just past the dot, then just past each thing
  // that a stem or a hanging tag would have to clear.
  const stops = (x0, y0, dir) => {
    const lo = x0 + BAR;
    const hi = Math.min(x0 + MAX_BAR, scene.w - 4);
    const set = new Set([lo]);
    for (const o of near.obs) {
      if (dir > 0 ? o.y + o.h < y0 - 2 || o.y > floor : o.y > y0 + 2 || o.y + o.h < roof) continue;
      const right = o.x + o.w;
      if (right > hi || right < x0 - t.w) continue;
      const tp = o.tx * near.kt;
      for (const d of [o.wx * near.kw, tp + HANG, tp + t.w / 2, tp + t.w - HANG]) {
        const x = Math.ceil((right + d) * 2 + 0.2) / 2;
        if (x > lo && x <= hi) set.add(x);
      }
    }
    return [...set].sort((a, b) => a - b);
  };

  const colour = t.link.color;
  const lean = colour === "green" ? { drop: 0, seven: 6 } : colour === "blue" ? { drop: 6, seven: 0 } : { drop: 2, seven: 0 };
  const under = [t.w - HANG, HANG, t.w / 2];   // tucked under its own line first, then out to the right
  const centred = [t.w / 2, HANG, t.w - HANG];
  const feet = [(r.x1 + r.x2) / 2, r.x2 - 5, r.x1 + 5].filter((x0) => x0 > r.x1 && x0 < r.x2);
  for (const x0 of feet) stems([[x0, r.y]], 1, [x0], 4 + lean.drop, centred);
  if (A) stems([A], 1, stops(A[0], A[1], 1), 8 + behind + lean.seven, under);
  if (B) stems([B], 1, stops(B[0], r.y, 1), 8 + lean.seven, under);
  // Straight up to a tag above the text, when the marked part reaches the top of its line.
  for (const x0 of feet) {
    const cap = Math.min(r.top, ...near.obs.filter((o) => o.ink && o.x <= x0 && o.x + o.w >= x0 && o.y <= mid && o.y + o.h >= mid).map((o) => o.y));
    if (cap > r.top - 4) stems([[x0, cap - 1.6]], -1, [x0], 9 + lean.drop, centred);
  }
  if (!best && A) stems([A], -1, stops(A[0], A[1], -1), 16 + behind, under);
  return best;
}

/** Last resort, when no clear place was found: a "7" onto the first row under the box. */
function forcedSpot(scene, t, spot, host) {
  const r = spot.rule;
  const mid = (r.top + r.bottom) / 2;
  const start = [rowEnd(scene, r.x2, mid) + START_GAP, mid];
  const xs = start[0] + BAR;
  const top = Math.min(host.y + host.h + 3, scene.h - 6 - t.h);
  const x = Math.max(3, Math.min(scene.w - t.w - 3, xs - t.w + HANG));
  return { x, top, pts: [start, [xs, mid], [xs, top - 1]], spot, level: -1 };
}

function leader(svg, color, pts) {
  const c = COLORS[color] || COLORS.blue;
  svg.append(svgEl("circle", { cx: pts[0][0], cy: pts[0][1], r: 2.2, fill: c.stroke, class: "lk-dot" }));
  svg.append(svgEl("path", {
    d: `M${pts.map((p) => `${p[0]} ${p[1]}`).join(" L")}`,
    fill: "none",
    stroke: c.stroke,
    "stroke-width": 1.15,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    class: "lk-wire",
  }));
}
