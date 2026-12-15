(function () {
  'use strict';

  const BLUE = '#176eaa';
  const INK = '#203b37';
  const GREEN = '#245b50';
  const TEAL = '#1f6b5a';
  const GOLD = '#c6a15a';
  const FONT = 'Arial, "PingFang HK", "Microsoft JhengHei", sans-serif';
  const LEAF_PHOTO_URL = new URL('assets/leaf-section.png', document.currentScript.src).href;
  const LEAF_CROP = { x: 286, y: 48, w: 400, h: 610 };
  const leafPhoto = new Image();
  let leafPhotoReady = false;
  leafPhoto.onload = () => {
    leafPhotoReady = true;
    if (typeof paint === 'function') paint();
  };
  leafPhoto.src = LEAF_PHOTO_URL;
  const LEAF3D_URL = new URL('assets/leaf-3d.png', document.currentScript.src).href;
  const LEAF3D_CROP = { x: 36, y: 0, w: 650, h: 560 };
  const leaf3d = new Image();
  let leaf3dReady = false;
  const leafShapes = {};
  leaf3d.onload = () => {
    try { buildLeafShapes(); } catch (err) { /* image still draws without a mask */ }
    leaf3dReady = true;
    if (typeof paint === 'function') paint();
  };
  leaf3d.src = LEAF3D_URL;

  let hots = [];
  let animTime = 0;
  let shownId = '';
  let textKey = '';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function esc(s) {
    return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fillStroke(ctx, fill, stroke, width) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 1.5; ctx.stroke(); }
  }
  function text(ctx, str, x, y, o) {
    o = o || {};
    ctx.fillStyle = o.color || INK;
    ctx.font = (o.weight || '600') + ' ' + (o.size || 14) + 'px ' + FONT;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.base || 'middle';
    ctx.fillText(str, x, y);
  }
  function hot(spec) { hots.push(spec); }
  function arrow(ctx, x1, y1, x2, y2, color, width, head) {
    const len = head || 10;
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width || 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(a - 0.45) * len, y2 - Math.sin(a - 0.45) * len);
    ctx.lineTo(x2 - Math.cos(a + 0.45) * len, y2 - Math.sin(a + 0.45) * len);
    ctx.closePath();
    ctx.fill();
  }
  function doubleArrow(ctx, x1, y1, x2, y2, color) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    [[x2, y2, a + Math.PI], [x1, y1, a]].forEach(head => {
      const ang = head[2];
      ctx.beginPath();
      ctx.moveTo(head[0], head[1]);
      ctx.lineTo(head[0] - Math.cos(ang - 0.4) * 9, head[1] - Math.sin(ang - 0.4) * 9);
      ctx.lineTo(head[0] - Math.cos(ang + 0.4) * 9, head[1] - Math.sin(ang + 0.4) * 9);
      ctx.closePath();
      ctx.fill();
    });
  }
  function labelBox(ctx, x, y, lines, color) {
    ctx.font = '700 12px ' + FONT;
    const tw = Math.max.apply(null, lines.map(line => ctx.measureText(line).width));
    const w = tw + 14;
    const h = lines.length * 15 + 8;
    const lx = x;
    const ly = y;
    roundRect(ctx, lx, ly, w, h, 6);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    lines.forEach((line, i) => {
      text(ctx, line, lx + 7, ly + 13 + i * 15, { size: 12, weight: '700', color: color });
    });
    return { x: lx, y: ly, w: w, h: h };
  }
  function sample(pts, x) {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) {
        const u = (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
        const s = u * u * (3 - 2 * u);
        return lerp(pts[i - 1][1], pts[i][1], s);
      }
    }
    return pts[pts.length - 1][1];
  }
  function polyPoint(pts, u) {
    let total = 0;
    const seg = [];
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      seg.push(d);
      total += d;
    }
    let dist = clamp(u, 0, 1) * (total || 1);
    for (let i = 1; i < pts.length; i++) {
      if (dist <= seg[i - 1] || i === pts.length - 1) {
        const t = seg[i - 1] ? dist / seg[i - 1] : 0;
        return [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)];
      }
      dist -= seg[i - 1];
    }
    return pts[pts.length - 1].slice();
  }
  function strokePoly(ctx, pts, color, width) {
    ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  function dotsOn(ctx, pts, time, color) {
    for (let i = 0; i < 3; i++) {
      const p = polyPoint(pts, (time * 0.35 + i / 3) % 1);
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(p[0], p[1], 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function formula(ctx, cx, cy, parts, size, color) {
    ctx.font = '700 ' + size + 'px ' + FONT;
    let width = 0;
    parts.forEach(p => {
      width += ctx.measureText(p.t).width + 1;
      if (p.sub) {
        ctx.font = '700 ' + Math.round(size * 0.55) + 'px ' + FONT;
        width += ctx.measureText(p.sub).width + 2;
        ctx.font = '700 ' + size + 'px ' + FONT;
      }
    });
    let x = cx - width / 2;
    parts.forEach(p => {
      ctx.font = '700 ' + size + 'px ' + FONT;
      const tw = ctx.measureText(p.t).width;
      if (p.hi) {
        roundRect(ctx, x - 5, cy - size * 0.68, tw + 10, size * 1.05, 8);
        ctx.fillStyle = '#d6efff';
        ctx.fill();
        ctx.strokeStyle = BLUE;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      text(ctx, p.t, x, cy, { size: size, weight: '700', color: p.hi ? BLUE : (color || INK) });
      x += tw + 1;
      if (p.sub) {
        const subSize = Math.round(size * 0.55);
        text(ctx, p.sub, x, cy + size * 0.28, { size: subSize, weight: '700', color: p.hi ? BLUE : (color || INK) });
        ctx.font = '700 ' + subSize + 'px ' + FONT;
        x += ctx.measureText(p.sub).width + 2;
      }
    });
  }
  function card(ctx, x, y, w, h, title, sub, on) {
    roundRect(ctx, x, y, w, h, 12);
    fillStroke(ctx, on ? '#f3f9ff' : '#fff', on ? BLUE : '#d9e4e1', on ? 2.5 : 1.5);
    text(ctx, title, x + w / 2, y + h * 0.38, { align: 'center', size: Math.min(20, w / 8), weight: '700', color: on ? BLUE : INK });
    if (sub) text(ctx, sub, x + w / 2, y + h * 0.68, { align: 'center', size: Math.min(15, w / 9), color: '#3d6a5c' });
  }

  function drawEquation(ctx, w, h) {
    const cx = w / 2;
    const y = h * 0.5;
    const size = Math.min(30, w / 18);
    text(ctx, 'carbon dioxide  +  water', cx, y - 78, { align: 'center', size: size, weight: '700' });
    text(ctx, '二氧化碳 + 水', cx, y - 44, { align: 'center', size: Math.max(15, size * 0.58), color: TEAL });
    arrow(ctx, cx - 78, y, cx + 78, y, BLUE, 3);
    text(ctx, 'light · chlorophyll', cx, y - 18, { align: 'center', size: 14, color: BLUE });
    text(ctx, '光 · 葉綠素', cx, y + 20, { align: 'center', size: 14, color: BLUE });
    text(ctx, 'glucose  +  oxygen', cx, y + 62, { align: 'center', size: size, weight: '700' });
    text(ctx, '葡萄糖 + 氧', cx, y + 98, { align: 'center', size: Math.max(15, size * 0.58), color: TEAL });
  }
  function drawCarbon(ctx, w, h, time) {
    const y = h * 0.4;
    const size = Math.min(54, w / 8);
    formula(ctx, w * 0.24, y, [{ t: 'C', hi: true }, { t: 'O', sub: '2' }], size);
    text(ctx, 'carbon dioxide', w * 0.24, y + 48, { align: 'center', size: 14, color: TEAL });
    text(ctx, '二氧化碳', w * 0.24, y + 68, { align: 'center', size: 14, color: TEAL });
    arrow(ctx, w * 0.4, y, w * 0.58, y, BLUE, 3);
    const u = (time % 2.4) / 2.4;
    const dx = lerp(w * 0.42, w * 0.56, u);
    ctx.beginPath();
    ctx.fillStyle = BLUE;
    ctx.arc(dx, y - 16, 11, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'C', dx, y - 16, { align: 'center', size: 12, weight: '700', color: '#fff' });
    formula(ctx, w * 0.76, y, [{ t: 'C', hi: true, sub: '6' }, { t: 'H', sub: '12' }, { t: 'O', sub: '6' }], size * 0.72);
    text(ctx, 'glucose', w * 0.76, y + 48, { align: 'center', size: 14, color: TEAL });
    text(ctx, '葡萄糖', w * 0.76, y + 68, { align: 'center', size: 14, color: TEAL });
  }
  function drawOxygen(ctx, w, h, time) {
    const y = h * 0.38;
    const size = Math.min(54, w / 8);
    formula(ctx, w * 0.22, y, [{ t: 'H', sub: '2' }, { t: 'O', hi: true }], size);
    text(ctx, 'water 水', w * 0.22, y + 52, { align: 'center', size: 15, color: TEAL });
    arrow(ctx, w * 0.38, y, w * 0.58, y, BLUE, 3);
    const u = (time % 2.4) / 2.4;
    const dx = lerp(w * 0.4, w * 0.56, u);
    ctx.beginPath();
    ctx.fillStyle = BLUE;
    ctx.arc(dx, y - 16, 11, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'O', dx, y - 16, { align: 'center', size: 12, weight: '700', color: '#fff' });
    formula(ctx, w * 0.76, y, [{ t: 'O', hi: true, sub: '2' }], size);
    text(ctx, 'oxygen gas 氧氣', w * 0.76, y + 52, { align: 'center', size: 15, color: TEAL });
    formula(ctx, w * 0.5, h * 0.78, [{ t: 'C' }, { t: 'O', sub: '2' }], 28, '#9aaead');
    text(ctx, 'not the source of the O₂ released', w * 0.5, h * 0.78 + 36, { align: 'center', size: 13, color: '#6d8078' });
    text(ctx, '放出的氧不是來自二氧化碳', w * 0.5, h * 0.78 + 56, { align: 'center', size: 13, color: '#6d8078' });
  }
  function drawNitrate(ctx, w, h) {
    const y = Math.max(24, h * 0.22);
    const bw = Math.min(180, (w - 80) / 3);
    const x0 = (w - (bw * 3 + 56)) / 2;
    const bh = Math.min(120, h * 0.34);
    card(ctx, x0, y, bw, bh, 'NO₃⁻', 'nitrate 硝酸鹽', true);
    arrow(ctx, x0 + bw + 4, y + bh / 2, x0 + bw + 26, y + bh / 2, BLUE, 2.5);
    card(ctx, x0 + bw + 30, y, bw, bh, '—NH₂', 'amino group 氨基', true);
    arrow(ctx, x0 + bw * 2 + 34, y + bh / 2, x0 + bw * 2 + 56, y + bh / 2, BLUE, 2.5);
    card(ctx, x0 + bw * 2 + 60, y, bw, bh, 'protein', '蛋白質', false);
    text(ctx, 'Amino acids contain nitrogen', w / 2, y + bh + 36, { align: 'center', size: 16, weight: '700' });
    text(ctx, '氨基酸含有氮，所以製造蛋白質需要硝酸鹽', w / 2, y + bh + 60, { align: 'center', size: 15, color: TEAL });
  }

  function oneLeaf(ctx, x, y, rot, len, opt, purple) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    if (opt.curl) {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(len * 0.32, -len * 0.42, len * 0.92, -len * 0.24, len * 0.78, len * 0.1);
      ctx.bezierCurveTo(len * 0.46, len * 0.22, len * 0.16, len * 0.08, 0, 0);
    } else {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(len * 0.24, -len * 0.34, len * 0.72, -len * 0.32, len, 0);
      ctx.bezierCurveTo(len * 0.72, len * 0.32, len * 0.24, len * 0.34, 0, 0);
    }
    const grad = ctx.createLinearGradient(0, -len * 0.28, len, len * 0.28);
    if (opt.yellow) {
      grad.addColorStop(0, '#e3d06b');
      grad.addColorStop(1, '#c4ad43');
    } else {
      grad.addColorStop(0, '#58ad6c');
      grad.addColorStop(0.55, '#3f8f55');
      grad.addColorStop(1, '#2f7242');
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = opt.darkEdge ? 3.2 : 1.3;
    ctx.strokeStyle = opt.darkEdge ? '#2c241c' : '#245b38';
    ctx.stroke();
    // Midrib and subtle lateral veins
    ctx.beginPath();
    ctx.strokeStyle = opt.yellow ? 'rgba(138, 118, 38, 0.55)' : 'rgba(220, 245, 224, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.moveTo(2, 0);
    ctx.quadraticCurveTo(len * 0.48, opt.curl ? -len * 0.08 : 0, len * 0.88, opt.curl ? len * 0.04 : 0);
    if (!opt.curl && len >= 18) {
      ctx.moveTo(len * 0.32, 0);
      ctx.lineTo(len * 0.52, -len * 0.14);
      ctx.moveTo(len * 0.32, 0);
      ctx.lineTo(len * 0.52, len * 0.14);
      ctx.moveTo(len * 0.58, 0);
      ctx.lineTo(len * 0.74, -len * 0.11);
      ctx.moveTo(len * 0.58, 0);
      ctx.lineTo(len * 0.74, len * 0.11);
    }
    ctx.stroke();
    if (purple) {
      ctx.fillStyle = '#7a4ea3';
      ctx.beginPath();
      ctx.ellipse(len * 0.5, -2, 7, 4.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  function drawPlant(ctx, x, y, w, h, opt) {
    const cx = x + w / 2;
    const soil = y + h * 0.72;
    ctx.fillStyle = '#e7d7b8';
    ctx.beginPath();
    ctx.ellipse(cx, soil, w * 0.38, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a7048';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const nRoot = opt.tinyRoot ? 2 : 4;
    const rlen = opt.tinyRoot ? h * 0.1 : h * 0.2;
    for (let i = 0; i < nRoot; i++) {
      const dx = (i - (nRoot - 1) / 2) * w * 0.16;
      ctx.beginPath();
      ctx.moveTo(cx, soil);
      ctx.quadraticCurveTo(cx + dx * 0.4, soil + rlen * 0.45, cx + dx, soil + rlen);
      ctx.stroke();
    }
    const stem = opt.short ? h * 0.34 : h * 0.48;
    ctx.strokeStyle = '#3e6b45';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, soil);
    ctx.lineTo(cx, soil - stem);
    ctx.stroke();
    const len = Math.min(w * 0.30, Math.max(26, h * 0.21)) * (opt.short ? 0.85 : 1);
    // Symmetrical left & right upward-sweeping leaves + small apical leaf at top
    [
      [-2.55, 0.44, len * 0.95],
      [-0.58, 0.46, len * 0.95],
      [-2.35, 0.74, len * 0.88],
      [-0.78, 0.76, len * 0.88],
      [-Math.PI / 2, 0.98, len * 0.68]
    ].forEach((pair, i) => {
      oneLeaf(ctx, cx, soil - stem * pair[1], pair[0], pair[2], opt, !!(opt.purple && i === 2));
    });
  }
  function drawMinerals(ctx, w, h, focus) {
    const items = focus ? MINERALS.filter(item => item.id === focus) : MINERALS;
    const cols = items.length === 1 ? 1 : (w < 520 ? 2 : 4);
    const rows = Math.ceil(items.length / cols);
    const gap = 10;
    const cw = (w - 16 - gap * (cols - 1)) / cols;
    const ch = (h - 16 - gap * (rows - 1)) / rows;
    items.forEach((item, i) => {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const x = 8 + c * (cw + gap);
      const y = 8 + r * (ch + gap);
      const on = item.id === focus;
      roundRect(ctx, x, y, cw, ch, 12);
      fillStroke(ctx, on ? '#f3f9ff' : 'rgba(255,255,255,0.55)', on ? BLUE : '#e1ebe6', on ? 2.5 : 1);
      text(ctx, item.symbol, x + 16, y + (on ? 28 : 16), { size: on ? 22 : 16, weight: '700', color: on ? BLUE : INK });
      text(ctx, item.zhName, x + cw - 16, y + (on ? 28 : 16), { align: 'right', size: on ? 18 : 13, color: TEAL });
      drawPlant(ctx, x + 12, y + (on ? 36 : 24), cw - 24, ch - (on ? 78 : 58), item.opt);
      text(ctx, item.symptom, x + cw / 2, y + ch - (on ? 22 : 14), { align: 'center', size: on ? 16 : 12, weight: '700', color: on ? BLUE : INK });
      hot({ id: item.id, x: x, y: y, w: cw, h: ch });
    });
  }

  function drawFlask(ctx, x, y, w, h, spec, time, focus) {
    const cx = x + Math.min(118, w * 0.36);
    const rim = y + h * 0.28;
    const shoulder = rim + h * 0.055;
    const base = y + h * 0.7;
    const neck = 16;
    const half = Math.min(72, w * 0.24);
    const solY = shoulder + (base - shoulder) * 0.46;
    const leafY = y + h * 0.1;
    const airColor = focus === 'air' ? BLUE : INK;
    const foilColor = focus === 'foil' ? BLUE : INK;
    const solColor = focus === 'solutions' ? BLUE : INK;
    // Single clean upright seedling (no cluttered sticks!)
    const sx = cx + 4;
    const topY = leafY + 6;
    ctx.strokeStyle = '#3b7346';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, topY);
    ctx.lineTo(sx, solY + 26);
    ctx.stroke();
    oneLeaf(ctx, sx, topY, -2.35, 20, {}, false);
    oneLeaf(ctx, sx, topY, -0.78, 20, {}, false);
    oneLeaf(ctx, sx, topY - 4, -Math.PI / 2, 16, {}, false);
    // Submerged feathery roots inside nutrient solution
    ctx.strokeStyle = '#6c5a44';
    ctx.lineWidth = 1.3;
    for (let r = 0; r < 4; r++) {
      const ry = solY + 8 + r * 5;
      ctx.beginPath();
      ctx.moveTo(sx, ry);
      ctx.lineTo(sx - 7, ry + 6);
      ctx.moveTo(sx, ry);
      ctx.lineTo(sx + 7, ry + 6);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - neck, rim);
    ctx.lineTo(cx - neck, shoulder);
    ctx.lineTo(cx - half, base - 6);
    ctx.quadraticCurveTo(cx - half, base + 12, cx, base + 14);
    ctx.quadraticCurveTo(cx + half, base + 12, cx + half, base - 6);
    ctx.lineTo(cx + neck, shoulder);
    ctx.lineTo(cx + neck, rim);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = spec.lean ? 'rgba(232, 214, 156, 0.92)' : 'rgba(214, 232, 224, 0.85)';
    ctx.fillRect(cx - half - 4, solY, half * 2 + 8, base - solY + 20);
    if (focus === 'foil') {
      ctx.fillStyle = 'rgba(120, 128, 134, 0.38)';
      ctx.fillRect(cx - half - 4, shoulder, half * 2 + 8, solY - shoulder + 8);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(cx - neck, rim);
    ctx.lineTo(cx - neck, shoulder);
    ctx.lineTo(cx - half, base - 6);
    ctx.quadraticCurveTo(cx - half, base + 12, cx, base + 14);
    ctx.quadraticCurveTo(cx + half, base + 12, cx + half, base - 6);
    ctx.lineTo(cx + neck, shoulder);
    ctx.lineTo(cx + neck, rim);
    ctx.strokeStyle = focus === 'foil' ? BLUE : '#2c3a36';
    ctx.lineWidth = focus === 'foil' ? 2.4 : 1.8;
    ctx.stroke();
    // Clear, unmistakable L-shaped glass air-supply tube entering from left down into the solution
    const airTubeX = cx - 9;
    const airTubeTopY = rim - 18;
    const airTubeBotY = base - 10;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - half * 0.85, airTubeTopY);
    ctx.lineTo(airTubeX - 4, airTubeTopY);
    ctx.quadraticCurveTo(airTubeX, airTubeTopY, airTubeX, airTubeTopY + 6);
    ctx.lineTo(airTubeX, airTubeBotY);
    ctx.strokeStyle = focus === 'air' ? BLUE : '#1f5c8a';
    ctx.lineWidth = 6.5;
    ctx.stroke();
    ctx.strokeStyle = '#eaf6ff';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    // Animated air bubbles rising from bottom of air tube
    for (let b = 0; b < 4; b++) {
      const u = ((time || 0) * 0.7 + b * 0.25) % 1;
      const by = airTubeBotY - 4 - u * (airTubeBotY - solY - 6);
      const bx = airTubeX + Math.sin(u * Math.PI * 3 + b) * 4;
      ctx.beginPath();
      ctx.arc(bx, by, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#f7f4ee';
    ctx.strokeStyle = '#8d877c';
    ctx.lineWidth = 1.2;
    [[-16, 0, 18, 11], [0, -4, 20, 12], [14, 1, 16, 10], [-2, 6, 24, 9]].forEach(p => {
      ctx.beginPath();
      ctx.ellipse(cx + p[0], rim + p[1], p[2], p[3], 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.strokeStyle = '#2c3a36';
    ctx.lineWidth = 1.3;
    [[-8, 16], [0, 28], [9, 18]].forEach(p => {
      const x0 = cx + p[0];
      const y0 = solY + 4;
      const x1 = cx + p[0] * 1.8;
      const y1 = y0 + p[1];
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      for (let i = 1; i <= 4; i++) {
        const t = i / 5;
        const px = x0 + (x1 - x0) * t;
        const py = y0 + (y1 - y0) * t;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + (i % 2 ? 6 : -6), py + 2);
        ctx.stroke();
      }
    });
    const tubeX = cx - neck + 6;
    arrow(ctx, x + 30, rim - 18, cx - half * 0.85 - 4, rim - 18, airColor, focus === 'air' ? 2.6 : 1.8, 9);
    const lx = cx + half + 8;
    function lead(y1, y2) {
      ctx.strokeStyle = '#2c3a36';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + half - 2, y1);
      ctx.lineTo(lx, y2);
      ctx.stroke();
    }
    function cap(label, zh, yy, color) {
      text(ctx, label, lx + 4, yy, { size: 12, weight: '700', color: color || INK });
      text(ctx, zh, lx + 4, yy + 14, { size: 11, color: TEAL });
    }
    text(ctx, 'air', x + 4, rim - 34, { size: 12, weight: '700', color: airColor });
    text(ctx, '空氣', x + 4, rim - 20, { size: 11, color: TEAL });
    if (spec.full) {
      lead(leafY + 4, leafY + 4);
      cap('seedling', '幼苗', leafY - 2);
      lead(rim + 4, rim + 4);
      cap('cotton wool', '棉花', rim - 2);
      lead((shoulder + solY) / 2, (shoulder + solY) / 2);
      cap('aluminium foil', '鋁箔', (shoulder + solY) / 2 - 6, foilColor);
      lead(solY + 16, solY + 16);
      cap('conical flask', '錐形瓶', solY + 10);
    } else {
      lead((shoulder + solY) / 2, (shoulder + solY) / 2);
      cap('aluminium foil', '鋁箔', (shoulder + solY) / 2 - 6, foilColor);
    }
    ctx.font = '700 12px ' + FONT;
    const solW = Math.max(ctx.measureText(spec.solution[0]).width, ctx.measureText(spec.solution[1]).width, ctx.measureText(spec.solutionZh).width);
    const beside = lx + 8 + solW <= x + w - 2;
    const solX = beside ? lx + 4 : cx;
    const solAlign = beside ? 'left' : 'center';
    const solTop = beside ? base - 8 : base + 28;
    text(ctx, spec.solution[0], solX, solTop, { align: solAlign, size: 12, weight: '700', color: solColor });
    text(ctx, spec.solution[1], solX, solTop + 16, { align: solAlign, size: 12, weight: '700', color: solColor });
    text(ctx, spec.solutionZh, solX, solTop + 32, { align: solAlign, size: 11, color: TEAL });
    ctx.strokeStyle = solColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 8, solY + 6);
    ctx.lineTo(beside ? lx : cx + 10, solTop);
    ctx.stroke();
    text(ctx, spec.setup, cx, base + (beside ? 36 : 78), { align: 'center', size: 14, weight: '700' });
    text(ctx, spec.setupZh, cx, base + (beside ? 52 : 94), { align: 'center', size: 12, color: TEAL });
    hot({ tag: 2, x: x, y: rim - 48, w: tubeX - x + 16, h: solY - rim + 80 });
    hot({ tag: 1, x: cx - half, y: shoulder, w: half * 2, h: Math.max(18, solY - shoulder) });
    hot({ tag: 1, x: lx, y: (shoulder + solY) / 2 - 16, w: Math.max(40, x + w - lx), h: 36 });
    hot({ tag: 0, x: cx - half, y: solY, w: half * 2, h: base - solY + 16 });
    hot({ tag: 0, x: lx, y: base - 20, w: Math.max(40, x + w - lx), h: 56 });
  }
  function drawExperiment(ctx, w, h, focus, time) {
    const gap = 8;
    const colW = (w - 12 - gap) / 2;
    const setups = [
      { setup: 'Set-up (1)', setupZh: '裝置 (1)', solution: ['complete nutrient', 'solution'], solutionZh: '完全培養液', full: true },
      { setup: 'Set-up (2)', setupZh: '裝置 (2)', solution: ['all nutrients,', 'but no nitrate'], solutionZh: '全部養分，但沒有硝酸鹽', full: false, lean: true }
    ];
    setups.forEach((spec, i) => drawFlask(ctx, 6 + i * (colW + gap), 4, colW, h - 8, spec, time + i, focus));
  }
  function drawResult(ctx, w, h) {
    const gap = 16;
    const colW = (w - 24 - gap) / 2;
    const cards = [
      { setup: 'Set-up (1)', setupZh: '裝置 (1)', sol: 'Complete nutrient solution', solZh: '完全培養液', result: 'Normal growth, green leaves', resultZh: '生長正常，葉片綠色', opt: {} },
      { setup: 'Set-up (2)', setupZh: '裝置 (2)', sol: 'All nutrients but no nitrate', solZh: '全部養分，但沒有硝酸鹽', result: 'Poor growth, yellow leaves', resultZh: '生長不良，葉片變黃', opt: { short: true, yellow: true } }
    ];
    cards.forEach((card, i) => {
      const x = 12 + i * (colW + gap);
      roundRect(ctx, x, 8, colW, h - 16, 12);
      fillStroke(ctx, '#fff', i ? '#c6a15a' : '#7eaa86', 1.6);
      text(ctx, card.setup, x + colW / 2, 28, { align: 'center', size: 16, weight: '700' });
      text(ctx, card.setupZh, x + colW / 2, 48, { align: 'center', size: 13, color: TEAL });
      drawPlant(ctx, x + 16, 58, colW - 32, h - 150, card.opt);
      text(ctx, card.result, x + colW / 2, h - 62, { align: 'center', size: 13, weight: '700', color: i ? '#8a6a20' : GREEN });
      text(ctx, card.resultZh, x + colW / 2, h - 44, { align: 'center', size: 13, color: TEAL });
      text(ctx, card.sol, x + colW / 2, h - 26, { align: 'center', size: 12, weight: '700' });
      text(ctx, card.solZh, x + colW / 2, h - 10, { align: 'center', size: 12, color: TEAL });
    });
  }

  function paintLeaf(ctx, x, y, w, h, focus) {
    const fade = id => { ctx.globalAlpha = !focus || focus === id ? 1 : 0.34; };
    roundRect(ctx, x, y, w, h, 14);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#f4faf6';
    ctx.fillRect(x, y, w, h);
    const cut = Math.max(12, Math.round(h * 0.045));
    const epi = Math.max(24, Math.round(h * 0.1));
    const rest = Math.max(80, h - cut * 2 - epi * 2);
    const palH = Math.round(rest * 0.56);
    const spoH = rest - palH;
    let bandY = y;
    const bands = [
      { id: 'cuticle', h: cut, fill: '#e6d7a4' },
      { id: 'epidermis', h: epi, fill: '#e7f6ef' },
      { id: 'palisade', h: palH, fill: '#e8f5ea' },
      { id: 'spongy', h: spoH, fill: '#f7fbf8' },
      { id: 'epidermis', h: epi, fill: '#e7f6ef' },
      { id: 'cuticle', h: cut, fill: '#e6d7a4' }
    ].map(b => {
      const row = { id: b.id, y: bandY, h: b.h, fill: b.fill };
      bandY += b.h;
      return row;
    });
    bands.forEach(b => {
      fade(b.id);
      ctx.fillStyle = focus === b.id ? '#d6efff' : b.fill;
      ctx.fillRect(x, b.y, w, b.h);
      ctx.globalAlpha = 1;
      hot({ id: b.id, x: x, y: b.y, w: w, h: b.h });
    });
    fade('epidermis');
    ctx.strokeStyle = focus === 'epidermis' ? BLUE : '#b7d4c6';
    ctx.lineWidth = 1;
    const up = bands[1];
    const upCells = 8;
    const upW = w / upCells;
    for (let i = 0; i < upCells; i++) {
      ctx.strokeRect(x + i * upW + 1, up.y + 2, upW - 2, up.h - 4);
    }
    ctx.globalAlpha = 1;
    const palY = y + cut + epi;
    fade('palisade');
    const n = 7;
    const gap = 6;
    const cw = (w - gap * (n + 1)) / n;
    for (let i = 0; i < n; i++) {
      const cx = x + gap + i * (cw + gap);
      roundRect(ctx, cx, palY + 6, cw, palH - 12, 6);
      ctx.fillStyle = focus === 'palisade' ? '#c5e6fb' : '#dcecdd';
      ctx.fill();
      ctx.strokeStyle = focus === 'palisade' ? BLUE : '#7eaa86';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#2f8a48';
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        ctx.arc(cx + cw * 0.5, palY + 16 + k * ((palH - 28) / 5), Math.min(4, cw * 0.18), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    const spoY = palY + palH;
    const blobs = [[0.14, 0.32], [0.34, 0.62], [0.52, 0.28], [0.86, 0.34], [0.3, 0.78], [0.58, 0.74]];
    fade('spongy');
    blobs.forEach(b => {
      const bx = x + w * b[0];
      const by = spoY + spoH * b[1];
      ctx.beginPath();
      ctx.ellipse(bx, by, w * 0.07, spoH * 0.16, 0, 0, Math.PI * 2);
      ctx.fillStyle = focus === 'spongy' ? '#d6efff' : '#e5f3e4';
      ctx.fill();
      ctx.strokeStyle = focus === 'spongy' ? '#3d88b5' : '#8fb59a';
      ctx.lineWidth = focus === 'spongy' ? 3 : 2;
      ctx.stroke();
      ctx.fillStyle = '#7daf78';
      ctx.beginPath();
      ctx.arc(bx - 4, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    const vx = x + w * 0.72;
    const vy = spoY + spoH * 0.48;
    ctx.beginPath();
    ctx.ellipse(vx, vy, 28, 22, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#c5d5cc';
    ctx.stroke();
    fade('xylem');
    [[-8, -6], [6, -7], [-2, 2]].forEach(p => {
      ctx.beginPath();
      ctx.fillStyle = focus === 'xylem' ? BLUE : '#6ea4c8';
      ctx.arc(vx + p[0], vy + p[1], 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    hot({ id: 'xylem', x: vx - 18, y: vy - 18, w: 28, h: 22 });
    fade('phloem');
    ctx.fillStyle = focus === 'phloem' ? BLUE : '#e09a62';
    for (let i = 0; i < 3; i++) {
      roundRect(ctx, vx - 12 + (i % 2) * 12, vy + 6, 10, 8, 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    hot({ id: 'phloem', x: vx - 14, y: vy + 4, w: 32, h: 16 });
    const lowY = spoY + spoH;
    fade('epidermis');
    const cells = 8;
    const ew = w / cells;
    for (let i = 0; i < cells; i++) {
      ctx.strokeStyle = focus === 'epidermis' ? BLUE : '#b7d4c6';
      ctx.strokeRect(x + i * ew + 1, lowY + 2, ew - 2, epi - 4);
    }
    ctx.globalAlpha = 1;
    const poreX = x + w * 0.4;
    const poreY = lowY + epi / 2;
    function guard(gx, dir) {
      fade('guard');
      ctx.beginPath();
      ctx.ellipse(gx, poreY, 14, 9, dir * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = focus === 'guard' ? '#d6efff' : '#eef8d8';
      ctx.fill();
      ctx.strokeStyle = focus === 'guard' ? BLUE : '#2f6a3e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.strokeStyle = '#1c3d32';
      ctx.lineWidth = 3.5;
      ctx.moveTo(gx + dir * 6, poreY - 8);
      ctx.lineTo(gx + dir * 6, poreY + 8);
      ctx.stroke();
      ctx.fillStyle = '#2f8a48';
      ctx.beginPath();
      ctx.arc(gx - dir * 2, poreY - 2, 2.3, 0, Math.PI * 2);
      ctx.arc(gx - dir * 2, poreY + 3, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    guard(poreX - 16, 1);
    guard(poreX + 16, -1);
    hot({ id: 'guard', x: poreX - 32, y: poreY - 14, w: 64, h: 28 });
    fade('stomata');
    ctx.fillStyle = focus === 'stomata' ? '#d6efff' : '#f4faf6';
    roundRect(ctx, poreX - 5, poreY - 8, 10, 16, 3);
    ctx.fill();
    ctx.globalAlpha = 1;
    hot({ id: 'stomata', x: poreX - 8, y: poreY - 12, w: 16, h: 24 });
    ctx.restore();
    roundRect(ctx, x, y, w, h, 14);
    ctx.strokeStyle = '#9bb8ad';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    bands.forEach(b => {
      if (focus === b.id) {
        ctx.strokeStyle = BLUE;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1.5, b.y + 1, w - 3, Math.max(2, b.h - 2));
      }
    });
    if (focus === 'epidermis') {
      text(ctx, 'no chloroplasts 沒有葉綠體', x + 10, y + cut + 16, { size: 12, color: BLUE });
    }
    if (focus === 'spongy') {
      text(ctx, 'air space 氣室', x + 12, spoY + spoH * 0.5, { size: 12, color: BLUE });
    }
    return { bands: bands, x: x, y: y, w: w, h: h, vein: [vx, vy], pore: [poreX, poreY] };
  }
  function buildLeafShapes() {
    const mw = leaf3d.naturalWidth || leaf3d.width;
    const mh = leaf3d.naturalHeight || leaf3d.height;
    const scratch = document.createElement('canvas');
    scratch.width = mw;
    scratch.height = mh;
    const sg = scratch.getContext('2d', { willReadFrequently: true });
    sg.drawImage(leaf3d, 0, 0);
    const src = sg.getImageData(0, 0, mw, mh).data;
    const names = ['epidermis', 'spongy', 'palisade', 'xylem', 'phloem', 'guard', 'cuticle', 'stomata'];
    const masks = {};
    names.forEach(name => { masks[name] = new Uint8Array(mw * mh); });
    function cream(r, g, b) {
      return r > 185 && g > 145 && b > 90 && b < r + 5 && r > b + 8 && !(g > r + 10 && b < 150 && g > b + 30);
    }
    for (let y = 0; y < mh; y++) {
      for (let x = 0; x < mw; x++) {
        const p = (y * mw + x) * 4;
        const r = src[p];
        const g = src[p + 1];
        const b = src[p + 2];
        const i = y * mw + x;
        if (x > 490 && x < 670 && y > 340 && y < 480 && b > 140 && b > r + 8 && b + 20 > g && r < 230 && g > 60) masks.phloem[i] = 1;
        if (x > 490 && x < 670 && y > 285 && y < 395 && r > 130 && r > g + 18 && r > b + 12 && g < 200 && b < 180) masks.xylem[i] = 1;
        if (x > 240 && x < 660 && y > 198 && y < 348 && g > 80 && g >= r && g > b - 5 && b < 190 && !(r > 230 && g > 210 && b > 150)) masks.palisade[i] = 1;
        if (x > 240 && x < 520 && y > 345 && y < 500 && g > 70 && g + 5 >= r && g > b && b < 170 && !(r > 220 && g > 190 && b > 140 && b < r)) masks.spongy[i] = 1;
        if (cream(r, g, b) && x > 240 && x < 670 && ((y > 118 && y < 205) || (y > 505 && y < 548))) masks.epidermis[i] = 1;
        if (x > 300 && x < 520 && y > 490 && y < 548 && g > 70 && g > r && g > b && b < 170) masks.guard[i] = 1;
      }
    }
    function grow(mask, steps, allow) {
      let cur = mask;
      for (let s = 0; s < steps; s++) {
        const nxt = new Uint8Array(cur);
        for (let y = 1; y < mh - 1; y++) {
          for (let x = 1; x < mw - 1; x++) {
            const i = y * mw + x;
            if (nxt[i]) continue;
            if (!(cur[i - 1] || cur[i + 1] || cur[i - mw] || cur[i + mw])) continue;
            const p = i * 4;
            if (allow(src[p], src[p + 1], src[p + 2])) nxt[i] = 1;
          }
        }
        cur = nxt;
      }
      return cur;
    }
    masks.phloem = grow(masks.phloem, 3, (r, g, b) => {
      if (r > 248 && g > 248 && b > 248) return false;
      if (g > r + 30 && g > b + 20 && b < 170) return false;
      if (r > g + 35 && r > b + 25 && g < 170) return false;
      return b > 90;
    });
    masks.xylem = grow(masks.xylem, 2, (r, g, b) => {
      if (r > 248 && g > 248 && b > 248) return false;
      if (b > r + 15 && b > 150) return false;
      if (g > r + 20 && g > b + 20 && r < 160) return false;
      return r > 100;
    });
    for (let i = 0; i < mw * mh; i++) {
      if (masks.phloem[i]) masks.xylem[i] = 0;
      if (masks.guard[i]) masks.epidermis[i] = 0;
      if (masks.xylem[i] || masks.phloem[i]) masks.spongy[i] = 0;
    }
    function solidify(mask, x0, y0, x1, y1, steps) {
      let cur = mask;
      x0 = Math.max(1, x0);
      y0 = Math.max(1, y0);
      x1 = Math.min(mw - 1, x1);
      y1 = Math.min(mh - 1, y1);
      for (let s = 0; s < steps; s++) {
        const nxt = new Uint8Array(cur);
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const i = y * mw + x;
            if (cur[i] || cur[i - 1] || cur[i + 1] || cur[i - mw] || cur[i + mw]) nxt[i] = 1;
          }
        }
        cur = nxt;
      }
      for (let s = 0; s < steps; s++) {
        const nxt = new Uint8Array(mw * mh);
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const i = y * mw + x;
            if (cur[i] && cur[i - 1] && cur[i + 1] && cur[i - mw] && cur[i + mw]) nxt[i] = 1;
          }
        }
        cur = nxt;
      }
      for (let i = 0; i < mask.length; i++) if (mask[i]) cur[i] = 1;
      const seen = new Uint8Array(mw * mh);
      const stack = [];
      function push(x, y) {
        if (x < x0 || y < y0 || x >= x1 || y >= y1) return;
        const i = y * mw + x;
        if (seen[i] || cur[i]) return;
        seen[i] = 1;
        stack.push(i);
      }
      for (let x = x0; x < x1; x++) { push(x, y0); push(x, y1 - 1); }
      for (let y = y0; y < y1; y++) { push(x0, y); push(x1 - 1, y); }
      while (stack.length) {
        const i = stack.pop();
        const x = i % mw;
        const y = (i / mw) | 0;
        push(x - 1, y);
        push(x + 1, y);
        push(x, y - 1);
        push(x, y + 1);
      }
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          if (!seen[y * mw + x]) cur[y * mw + x] = 1;
        }
      }
      return cur;
    }
    masks.palisade = solidify(masks.palisade, 240, 190, 660, 355, 2);
    masks.spongy = solidify(masks.spongy, 240, 340, 525, 505, 2);
    masks.epidermis = solidify(masks.epidermis, 240, 115, 670, 210, 2);
    masks.epidermis = solidify(masks.epidermis, 240, 500, 670, 552, 2);
    {
      let cur = masks.guard;
      for (let s = 0; s < 2; s++) {
        const nxt = new Uint8Array(cur);
        for (let y = 490; y < 548; y++) {
          for (let x = 300; x < 520; x++) {
            const i = y * mw + x;
            if (cur[i] || cur[i - 1] || cur[i + 1] || cur[i - mw] || cur[i + mw]) nxt[i] = 1;
          }
        }
        cur = nxt;
      }
      masks.guard = cur;
    }
    for (let i = 0; i < mw * mh; i++) if (masks.guard[i]) masks.epidermis[i] = 0;
    for (let x = 240; x < 670; x++) {
      let count = 0;
      for (let y = 110; y < 220 && count < 6; y++) {
        if (masks.epidermis[y * mw + x]) { masks.cuticle[y * mw + x] = 1; count++; }
      }
      count = 0;
      for (let y = 547; y > 500 && count < 5; y--) {
        if (masks.epidermis[y * mw + x]) { masks.cuticle[y * mw + x] = 1; count++; }
      }
    }
    for (let y = 528; y <= 546; y++) {
      let runStart = -1;
      for (let x = 340; x <= 470; x++) {
        const p = (y * mw + x) * 4;
        const white = src[p] > 235 && src[p + 1] > 235 && src[p + 2] > 230;
        if (white && runStart < 0) runStart = x;
        if ((!white || x === 470) && runStart >= 0) {
          const end = white && x === 470 ? x : x - 1;
          if (end - runStart + 1 >= 3 && end - runStart + 1 <= 26) {
            for (let xx = runStart; xx <= end; xx++) masks.stomata[y * mw + xx] = 1;
          }
          runStart = -1;
        }
      }
    }
    for (let i = 0; i < mw * mh; i++) if (masks.stomata[i]) masks.guard[i] = 0;
    names.forEach(name => {
      const mask = masks[name];
      let x0 = mw, y0 = mh, x1 = 0, y1 = 0, n = 0;
      const edge = new Uint8Array(mw * mh);
      for (let y = 1; y < mh - 1; y++) {
        for (let x = 1; x < mw - 1; x++) {
          const i = y * mw + x;
          if (!mask[i]) continue;
          n++;
          if (x < x0) x0 = x;
          if (y < y0) y0 = y;
          if (x > x1) x1 = x;
          if (y > y1) y1 = y;
          if (!mask[i - 1] || !mask[i + 1] || !mask[i - mw] || !mask[i + mw]) edge[i] = 1;
        }
      }
      if (!n) return;
      const thick = new Uint8Array(edge);
      for (let y = 1; y < mh - 1; y++) {
        for (let x = 1; x < mw - 1; x++) {
          const i = y * mw + x;
          if (!mask[i]) continue;
          if (edge[i] || edge[i - 1] || edge[i + 1] || edge[i - mw] || edge[i + mw]) thick[i] = 1;
        }
      }
      const oc = document.createElement('canvas');
      oc.width = mw;
      oc.height = mh;
      const og = oc.getContext('2d');
      const out = og.createImageData(mw, mh);
      const od = out.data;
      for (let i = 0; i < mask.length; i++) {
        if (!mask[i]) continue;
        const p = i * 4;
        od[p] = 23;
        od[p + 1] = 110;
        od[p + 2] = 170;
        od[p + 3] = thick[i] ? 235 : 120;
      }
      og.putImageData(out, 0, 0);
      leafShapes[name] = { mask: mask, canvas: oc, x0: x0, y0: y0, x1: x1, y1: y1, w: mw, h: mh };
    });
  }
  function drawLeaf(ctx, w, h, focus) {
    if (!leaf3dReady) {
      text(ctx, 'Loading the leaf…', w / 2, h / 2, { align: 'center', size: 16, color: TEAL });
      return;
    }
    const crop = LEAF3D_CROP;
    const aspect = crop.w / crop.h;
    let dw = w - 8;
    let dh = dw / aspect;
    if (dh > h - 8) {
      dh = h - 8;
      dw = dh * aspect;
    }
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;
    ctx.drawImage(leaf3d, crop.x, crop.y, crop.w, crop.h, dx, dy, dw, dh);
    const zones = [
      { id: 'epidermis', en: 'Epidermis', zh: '表皮' },
      { id: 'spongy', en: 'Spongy', zh: '海綿葉肉' },
      { id: 'palisade', en: 'Palisade', zh: '柵狀葉肉' },
      { id: 'xylem', en: 'Xylem', zh: '木質部' },
      { id: 'phloem', en: 'Phloem', zh: '韌皮部' },
      { id: 'guard', en: 'Guard cell', zh: '保衛細胞' },
      { id: 'cuticle', en: 'Cuticle', zh: '角質層' },
      { id: 'stomata', en: 'Stoma', zh: '氣孔' }
    ];
    const mw = leaf3d.naturalWidth || leaf3d.width;
    const mh = leaf3d.naturalHeight || leaf3d.height;
    let label = null;
    zones.forEach(zone => {
      const shape = leafShapes[zone.id];
      if (!shape) return;
      const x = dx + (shape.x0 - crop.x) / crop.w * dw;
      const y = dy + (shape.y0 - crop.y) / crop.h * dh;
      const rw = (shape.x1 - shape.x0) / crop.w * dw;
      const rh = (shape.y1 - shape.y0) / crop.h * dh;
      hot({
        id: zone.id,
        x: x, y: y, w: rw, h: rh,
        contains: (px, py) => {
          const ix = Math.round(crop.x + (px - dx) / dw * crop.w);
          const iy = Math.round(crop.y + (py - dy) / dh * crop.h);
          if (ix < 0 || iy < 0 || ix >= mw || iy >= mh) return false;
          return shape.mask[iy * mw + ix] === 1;
        }
      });
      if (focus === zone.id) {
        ctx.drawImage(shape.canvas, crop.x, crop.y, crop.w, crop.h, dx, dy, dw, dh);
        label = { en: zone.en, zh: zone.zh, x: x, y: y, w: rw, h: rh };
      }
    });
    if (label) {
      const onRight = label.x + label.w / 2 > dx + dw * 0.62;
      const bx = clamp(onRight ? label.x - 132 : label.x + label.w + 8, 8, w - 132);
      const by = clamp(label.y + label.h / 2 - 18, 8, h - 48);
      labelBox(ctx, bx, by, [label.en, label.zh], BLUE);
    }
  }

  function gasBox(ctx, w, h) {
    const L = Math.max(78, w * 0.18);
    const R = Math.min(w - 28, L + Math.max(240, w * 0.62));
    const T = 46;
    const B = h - 18;
    return { L: L, R: R, T: T, B: B, mid: (L + R) / 2 };
  }
  function molecule(ctx, x, y, r, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.fillStyle = '#176eaa';
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function drawDissolve(ctx, pt, local) {
    const c = pt(400, 505);
    const rx = Math.abs(pt(455, 505)[0] - c[0]);
    const ry = Math.abs(pt(400, 548)[1] - c[1]);
    const onFilm = (angle) => [c[0] + Math.cos(angle) * rx, c[1] + Math.sin(angle) * ry];
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(c[0], c[1], rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#3d8a78';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(c[0], c[1], rx, ry, 0, -1.05, 1.05);
    ctx.strokeStyle = 'rgba(64, 168, 214, 0.95)';
    ctx.lineWidth = Math.max(7, rx * 0.22);
    ctx.stroke();
    ctx.restore();
    text(ctx, 'water film 水膜', c[0] - rx - 122, c[1] - 16, { size: 12, weight: '700', color: BLUE });
    const gases = [pt(470, 470), pt(505, 505), pt(455, 545), pt(520, 555)];
    gases.forEach((gas, i) => {
      const t = clamp((local - i * 0.06) / 0.78, 0, 1);
      const angle = -0.85 + i * 0.45;
      const spot = onFilm(angle);
      if (t < 0.38) {
        const u = t / 0.38;
        molecule(ctx, lerp(gas[0], spot[0], u), lerp(gas[1], spot[1], u), 5.4, 1);
      } else {
        const u = clamp((t - 0.38) / 0.28, 0, 1);
        const inside = clamp((t - 0.66) / 0.34, 0, 1);
        for (let k = 0; k < 4; k++) {
          const a = angle + (k - 1.5) * (0.08 + u * 0.22);
          const edge = onFilm(a);
          const x = lerp(edge[0], c[0] + Math.cos(a) * rx * 0.35, inside);
          const y = lerp(edge[1], c[1] + Math.sin(a) * ry * 0.35, inside);
          molecule(ctx, x, y, lerp(5, 3.2, u), 0.95);
        }
      }
    });
    if (local > 0.32) text(ctx, 'dissolve 溶解', c[0] - rx - 122, c[1] + 6, { size: 14, weight: '700', color: BLUE });
  }
  function drawGas(ctx, w, h, dir, step, time, playT) {
    const color = dir === 'in' ? BLUE : '#c46b4a';
    const words = dir === 'in'
      ? [['Diffuse', '擴散'], ['Dissolve', '溶解'], ['Diffuse', '擴散'], ['Diffuse', '擴散']]
      : [['Diffuse', '擴散'], ['Diffuse', '擴散'], ['Diffuse', '擴散']];
    let cursor = 0;
    words.forEach((word, i) => {
      ctx.font = '700 15px ' + FONT;
      const label = word[0] + ' ' + word[1];
      const tw = ctx.measureText(label).width;
      cursor += tw;
      if (i < words.length - 1) cursor += 28;
    });
    let x = (w - cursor) / 2;
    words.forEach((word, i) => {
      const on = i === step;
      const label = word[0] + ' ' + word[1];
      ctx.font = '700 15px ' + FONT;
      const tw = ctx.measureText(label).width;
      text(ctx, label, x, 16, { size: 15, weight: '700', color: on ? color : '#8aa39a' });
      if (i < words.length - 1) text(ctx, '→', x + tw + 8, 16, { size: 15, weight: '700', color: '#8aa39a' });
      x += tw + 28;
    });
    const top = 28;
    const bottom = h - 22;
    if (!leafPhotoReady) {
      text(ctx, 'Loading the leaf section…', w / 2, h / 2, { align: 'center', size: 16, color: TEAL });
      return;
    }
    const aspect = LEAF_CROP.w / LEAF_CROP.h;
    let dh = bottom - top;
    let dw = dh * aspect;
    if (dw > w - 24) {
      dw = w - 24;
      dh = dw / aspect;
    }
    const dx = (w - dw) / 2;
    const dy = top + (bottom - top - dh) / 2;
    ctx.drawImage(leafPhoto, LEAF_CROP.x, LEAF_CROP.y, LEAF_CROP.w, LEAF_CROP.h, dx, dy, dw, dh);
    const pt = (ix, iy) => [dx + (ix - LEAF_CROP.x) / LEAF_CROP.w * dw, dy + (iy - LEAF_CROP.y) / LEAF_CROP.h * dh];
    const outside = pt(464, 650);
    const pore = pt(464, 600);
    const air = pt(470, 520);
    const film = pt(418, 500);
    const cell = pt(360, 455);
    const between = pt(430, 355);
    const pal = pt(455, 190);
    const inn = dir === 'in'
      ? [[outside, pore, air], [air, film, cell], [cell, between], [between, pal]]
      : [[pal, between], [between, cell, film, air], [air, pore, outside]];
    const marks = dir === 'in'
      ? [{ p: air, ox: 34, oy: -4 }, { p: pt(330, 470), ox: -28, oy: -8 }, { p: between, ox: 32, oy: -4 }, { p: pal, ox: 34, oy: 0 }]
      : [{ p: between, ox: 34, oy: 0 }, { p: air, ox: 34, oy: 8 }, { p: outside, ox: -36, oy: -18 }];
    function halo(pts, width) {
      strokePoly(ctx, pts, 'rgba(255,255,255,0.92)', width);
    }
    const stepCount = inn.length;
    const rawLocal = clamp(((playT || 0) * stepCount) - step, 0, 0.999);
    const dissolveLocal = (dir === 'in' && step === 1 && !state.playing && rawLocal < 0.2) ? 0.48 : rawLocal;
    inn.forEach((pts, i) => {
      if (i > step) return;
      if (dir === 'in' && i === 1 && i === step) {
        drawDissolve(ctx, pt, dissolveLocal);
        return;
      }
      halo(pts, i === step ? 9 : 6);
      strokePoly(ctx, pts, color, i === step ? 4 : 2.2);
      if (i === step) {
        if (state.playing) dotsOn(ctx, pts, time, color);
        const a = pts[pts.length - 2];
        const b = pts[pts.length - 1];
        arrow(ctx, a[0], a[1], b[0], b[1], color, 3.4, 14);
      }
    });
    text(ctx, 'atmosphere 大氣', dx + dw / 2, h - 10, { align: 'center', size: 12, weight: '700', color: TEAL });
    marks.forEach((mark, i) => {
      const x = mark.p[0] + mark.ox;
      const y = mark.p[1] + mark.oy;
      ctx.beginPath();
      ctx.fillStyle = i === step ? color : '#fff';
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = i > step ? '#c5d5cc' : color;
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, String(i + 1), x, y, { align: 'center', size: 13, weight: '700', color: i === step ? '#fff' : (i > step ? '#8aa39a' : color) });
      hot({ t: (i + 0.001) / marks.length, id: dir + i, x: x - 14, y: y - 14, w: 28, h: 28 });
    });
  }

  function banner(ctx, w, en, zh) {
    text(ctx, en, w / 2, 18, { align: 'center', size: 16, weight: '700' });
    text(ctx, zh, w / 2, 38, { align: 'center', size: 14, color: TEAL });
  }
  function twoCol(ctx, w, h, labels, drawEach) {
    const top = 52;
    const gap = 12;
    const cw = (w - 20 - gap) / 2;
    const bh = h - top - 8;
    labels.forEach((lab, i) => {
      const x = 8 + i * (cw + gap);
      roundRect(ctx, x, top, cw, bh, 12);
      fillStroke(ctx, '#fff', '#d9e4e1', 1.5);
      text(ctx, lab[0], x + cw / 2, top + 16, { align: 'center', size: 14, weight: '700' });
      text(ctx, lab[1], x + cw / 2, top + 34, { align: 'center', size: 12, color: TEAL });
      drawEach(ctx, x + 12, top + 48, cw - 24, bh - 60, i);
    });
  }
  function slab(ctx, x, y, w, h, fill) {
    roundRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = '#7eaa86';
    ctx.stroke();
  }
  function drawRate(ctx, w, h, id) {
    const cases = {
      thin: ['Short diffusion distance', '擴散距離短'],
      broad: ['Large surface area', '表面積大'],
      cuticle: ['No cuticle, gases pass freely', '沒有角質層，氣體自由通過'],
      lenticel: ['More space through the lenticel', '皮孔提供更多空間'],
      wider: ['Wider pore, more space', '氣孔較大，空間較多'],
      density: ['More stomata, more space', '氣孔較多，空間較多'],
      conc: ['Steeper concentration gradient', '濃度梯度較陡'],
      temp: ['More water vapour inside', '氣室內水汽較多'],
      dry: ['Drier air outside', '外界空氣較乾'],
      wind: ['Wind removes water vapour', '風吹走水汽']
    };
    banner(ctx, w, cases[id][0], cases[id][1]);
    if (id === 'thin') {
      twoCol(ctx, w, h, [['Thin leaf', '薄葉 · faster 較快'], ['Thick leaf', '厚葉 · slower 較慢']], (c, x, y, cw, ch, i) => {
        const lh = i ? ch * 0.8 : ch * 0.28;
        slab(c, x + cw * 0.25, y + (ch - lh) / 2, cw * 0.5, lh, '#b7ddb8');
        arrow(c, x + cw * 0.5, y + (ch - lh) / 2 - 4, x + cw * 0.5, y + (ch + lh) / 2 + 4, i ? '#9aaead' : BLUE, 2);
      });
    } else if (id === 'broad') {
      twoCol(ctx, w, h, [['Broad leaf', '闊葉 · faster 較快'], ['Narrow leaf', '窄葉 · slower 較慢']], (c, x, y, cw, ch, i) => {
        c.beginPath();
        const rw = i ? cw * 0.28 : cw * 0.46;
        c.ellipse(x + cw / 2, y + ch / 2, rw, ch * 0.28, 0, 0, Math.PI * 2);
        c.fillStyle = '#8fce97';
        c.fill();
        c.strokeStyle = GREEN;
        c.stroke();
      });
    } else if (id === 'cuticle') {
      twoCol(ctx, w, h, [['Cuticle present', '有角質層'], ['No cuticle', '根 / 沉水植物']], (c, x, y, cw, ch, i) => {
        slab(c, x + 8, y + ch * 0.3, cw - 16, ch * 0.4, '#d7efe4');
        if (!i) {
          c.fillStyle = GOLD;
          c.fillRect(x + 8, y + ch * 0.3 - 6, cw - 16, 8);
        }
        arrow(c, x + cw * 0.2, y + 8, x + cw * 0.2, i ? y + ch * 0.55 : y + ch * 0.28, i ? BLUE : '#c46b4a', 2);
      });
    } else if (id === 'lenticel') {
      roundRect(ctx, w * 0.2, h * 0.48, w * 0.6, h * 0.22, 20);
      ctx.fillStyle = '#8d6244';
      ctx.fill();
      roundRect(ctx, w * 0.46, h * 0.46, w * 0.08, h * 0.26, 6);
      ctx.fillStyle = '#f3e6cf';
      ctx.fill();
      ctx.strokeStyle = BLUE;
      ctx.stroke();
      arrow(ctx, w * 0.5, h * 0.42, w * 0.5, h * 0.78, BLUE, 2);
      text(ctx, 'lenticel 皮孔', w * 0.62, h * 0.58, { size: 14, color: BLUE });
    } else if (id === 'wider') {
      twoCol(ctx, w, h, [['Higher light', '光較強 · open wider'], ['Dimmer', '光較弱 · narrower']], (c, x, y, cw, ch, i) => {
        const gap = i ? 4 : 16;
        c.strokeStyle = GREEN;
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(x + cw / 2 - gap, y + ch / 2, 16, 22, 0.4, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.ellipse(x + cw / 2 + gap, y + ch / 2, 16, 22, -0.4, 0, Math.PI * 2);
        c.stroke();
      });
    } else if (id === 'density') {
      twoCol(ctx, w, h, [['Lower epidermis', '下表皮 · more 較多'], ['Fewer stomata', '較少氣孔']], (c, x, y, cw, ch, i) => {
        c.fillStyle = '#e7f6ef';
        c.fillRect(x, y + ch * 0.4, cw, 28);
        const n = i ? 2 : 6;
        for (let k = 0; k < n; k++) {
          c.beginPath();
          c.fillStyle = '#fff';
          c.ellipse(x + cw * (k + 1) / (n + 1), y + ch * 0.4 + 14, 5, 8, 0, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = GREEN;
          c.stroke();
        }
      });
    } else if (id === 'conc') {
      twoCol(ctx, w, h, [['Outside high', '外界濃度高'], ['Inside leaf', '葉內較低']], (c, x, y, cw, ch, i) => {
        const n = i ? 3 : 12;
        for (let k = 0; k < n; k++) {
          c.beginPath();
          c.fillStyle = BLUE;
          c.arc(x + (k % 4) * cw / 4 + 12, y + Math.floor(k / 4) * 22 + 10, 6, 0, Math.PI * 2);
          c.fill();
        }
      });
      arrow(ctx, w * 0.46, h * 0.62, w * 0.54, h * 0.62, BLUE, 2);
    } else if (id === 'temp' || id === 'dry' || id === 'wind') {
      slab(ctx, w * 0.34, h * 0.42, w * 0.32, h * 0.28, '#e7f6ef');
      for (let k = 0; k < 8; k++) {
        ctx.beginPath();
        ctx.fillStyle = '#7eb6d6';
        ctx.arc(w * 0.4 + (k % 4) * 18, h * 0.5 + Math.floor(k / 4) * 16, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      arrow(ctx, w * 0.5, h * 0.72, w * 0.5, h * 0.9, BLUE, 2.5);
      text(ctx, 'water vapour out 水汽外出', w * 0.5, h * 0.34, { align: 'center', size: 13, color: BLUE });
      if (id === 'wind') {
        arrow(ctx, w * 0.08, h * 0.84, w * 0.42, h * 0.84, '#5c6b74', 2);
        text(ctx, 'wind 風', w * 0.16, h * 0.76, { size: 13 });
      }
      if (id === 'dry') text(ctx, 'dry air 乾燥空氣', w * 0.5, h * 0.96, { align: 'center', size: 13 });
      if (id === 'temp') text(ctx, 'higher temperature 溫度較高', w * 0.5, h * 0.96, { align: 'center', size: 13 });
    }
  }

  function leafIcon(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.moveTo(x, y + h / 2);
    ctx.quadraticCurveTo(x + w / 2, y, x + w, y + h / 2);
    ctx.quadraticCurveTo(x + w / 2, y + h, x, y + h / 2);
    ctx.closePath();
    ctx.fillStyle = '#d9efdf';
    ctx.fill();
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  function poreDots(ctx, x, y, n) {
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.fillStyle = INK;
      ctx.ellipse(x + i * 14, y, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function drawStomata(ctx, w, h, focus) {
    const items = [
      { id: 'land', en: 'Terrestrial', zh: '陸生', up: 2, lo: 5, water: 0 },
      { id: 'sub', en: 'Submerged', zh: '沉水', up: 0, lo: 0, water: 1 },
      { id: 'float', en: 'Floating', zh: '浮水', up: 4, lo: 0, water: 0.5 }
    ];
    const cw = (w - 24) / 3;
    items.forEach((item, i) => {
      const x = 8 + i * cw;
      const on = item.id === focus;
      roundRect(ctx, x + 4, 8, cw - 12, h - 16, 12);
      fillStroke(ctx, on ? '#f3f9ff' : 'rgba(255,255,255,0.4)', on ? BLUE : '#e1ebe6', on ? 2.5 : 1);
      text(ctx, item.en, x + cw / 2 - 4, 28, { align: 'center', size: 15, weight: '700', color: on ? BLUE : INK });
      text(ctx, item.zh, x + cw / 2 - 4, 48, { align: 'center', size: 13, color: TEAL });
      const lx = x + 16;
      const ly = h * 0.42;
      const lw = cw - 40;
      const lh = h * 0.22;
      if (item.water) {
        ctx.fillStyle = 'rgba(126,182,214,0.35)';
        const wy = item.water === 1 ? ly - 10 : ly + lh / 2;
        const wh = item.water === 1 ? lh + 30 : lh / 2 + 16;
        ctx.fillRect(lx - 6, wy, lw + 12, wh);
      }
      leafIcon(ctx, lx, ly, lw, lh);
      if (item.up) poreDots(ctx, lx + lw / 2 - item.up * 7, ly + 6, item.up);
      if (item.lo) poreDots(ctx, lx + lw / 2 - item.lo * 7, ly + lh - 6, item.lo);
      const upLab = item.up ? 'Upper yes 上有' : 'Upper no 上無';
      const loLab = item.lo ? (item.lo > item.up ? 'Lower more 下較多' : 'Lower yes 下有') : 'Lower no 下無';
      text(ctx, upLab, x + cw / 2 - 4, h - 46, { align: 'center', size: 12, weight: '700' });
      text(ctx, loLab, x + cw / 2 - 4, h - 28, { align: 'center', size: 12, color: TEAL });
      hot({ id: item.id, x: x, y: 8, w: cw, h: h - 16 });
    });
  }

  function stomaAperture(u) {
    if (u < 0.2) return 0.02;
    if (u < 0.4) return 0.02 + ((u - 0.2) / 0.2) * 0.22;
    if (u < 0.6) return 0.24 + ((u - 0.4) / 0.2) * 0.76;
    if (u < 0.8) return 1;
    return Math.max(0.02, 0.58 - ((u - 0.8) / 0.2) * 0.56);
  }
  function drawStomaMotion(ctx, w, h, time, t) {
    const open = stomaAperture(t || 0);
    const step = Math.min(4, Math.floor((t || 0) * 5 + 1e-6));
    const s = Math.max(0.72, Math.min(w / 640, h / 460));
    const cx = w * 0.5;
    const cy = h * 0.46;
    ctx.save();
    ctx.translate(8 * s, 10 * s);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 118 * s, 104 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(70, 90, 40, 0.12)';
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 4;
      const side = i % 4 === 2;
      const dist = (side ? 74 : 88) * s;
      const rx = (side ? 36 : 52) * s;
      const ry = (side ? 42 : 40) * s;
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#e4f09a';
      ctx.fill();
      ctx.lineWidth = 2 * s;
      ctx.strokeStyle = '#c3d46c';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-rx * 0.08, -ry * 0.14, rx * 0.42, ry * 0.34, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 244, 0.55)';
      ctx.fill();
      ctx.restore();
    }
    const len = 64 * s;
    const gap = (6 + open * 26) * s;
    const thick = (36 + open * 8) * s;
    [-1, 1].forEach(dir => {
      const yInner = cy + dir * gap / 0.75;
      const yOuter = cy + dir * (gap + thick) / 0.75;
      const grd = ctx.createLinearGradient(cx, cy + dir * gap, cx, cy + dir * (gap + thick));
      grd.addColorStop(0, '#5eaf40');
      grd.addColorStop(0.5, '#8ed456');
      grd.addColorStop(1, '#d4f29a');
      ctx.beginPath();
      ctx.moveTo(cx - len, cy);
      ctx.bezierCurveTo(cx - len * 0.2, yOuter, cx + len * 0.2, yOuter, cx + len, cy);
      ctx.bezierCurveTo(cx + len * 0.55, yInner, cx - len * 0.55, yInner, cx - len, cy);
      ctx.closePath();
      ctx.fillStyle = grd;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - len * 0.92, cy);
      ctx.bezierCurveTo(cx - len * 0.2, yOuter, cx + len * 0.2, yOuter, cx + len * 0.92, cy);
      ctx.strokeStyle = '#78b856';
      ctx.lineWidth = 2 * s;
      ctx.stroke();
      const yIn = cy + dir * (gap + 8 * s);
      const yOut = cy + dir * (gap + thick * 0.72);
      ctx.fillStyle = '#1c6b30';
      [[-0.18, 0.32], [0.1, 0.58], [0.28, 0.36]].forEach(p => {
        ctx.beginPath();
        ctx.ellipse(cx + p[0] * len, yIn + (yOut - yIn) * p[1], 4.6 * s, 3.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    });
    const pLen = 46 * s;
    const wallReach = Math.max(3 * s, gap);
    const holeReach = Math.max(1.6 * s, gap - 5.5 * s);
    function lens(reach, half) {
      ctx.beginPath();
      ctx.moveTo(cx - half, cy);
      ctx.quadraticCurveTo(cx, cy - reach * 2, cx + half, cy);
      ctx.quadraticCurveTo(cx, cy + reach * 2, cx - half, cy);
      ctx.closePath();
    }
    lens(wallReach, pLen);
    ctx.strokeStyle = '#173f24';
    ctx.lineWidth = 9 * s;
    ctx.stroke();
    lens(holeReach, pLen * 0.86);
    const hole = ctx.createRadialGradient(cx, cy, 1, cx, cy, pLen);
    hole.addColorStop(0, '#101614');
    hole.addColorStop(1, '#24302a');
    ctx.fillStyle = hole;
    ctx.fill();
    const entering = step === 1;
    const leaving = step === 4;
    if (entering || leaving) {
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI / 2 + (i + 0.5) * Math.PI / 4;
        const p = ((time * 0.45) + i / 8) % 1;
        const travel = entering ? p : 1 - p;
        const dist = (118 - travel * 70) * s;
        ctx.beginPath();
        ctx.fillStyle = BLUE;
        ctx.arc(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, 3.4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (step === 3) {
      function molecule(x, y, color, r) {
        ctx.beginPath();
        ctx.fillStyle = color;
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
      function stream(fromX, fromY, toX, toY, color, count, speed, size) {
        for (let i = 0; i < count; i++) {
          const p = ((time * speed) + i / count) % 1;
          const fade = p < 0.12 ? p / 0.12 : p > 0.88 ? (1 - p) / 0.12 : 1;
          ctx.globalAlpha = 0.25 + 0.75 * fade;
          molecule(fromX + (toX - fromX) * p, fromY + (toY - fromY) * p, color, size);
        }
        ctx.globalAlpha = 1;
      }
      const inX0 = cx - 168 * s;
      const inX1 = cx - 6 * s;
      const outX0 = cx + 8 * s;
      const outX1 = cx + 172 * s;
      stream(inX0, cy - 28 * s, inX1, cy - 4 * s, BLUE, 6, 0.42, 5.2 * s);
      stream(inX0, cy - 4 * s, inX1, cy + 8 * s, BLUE, 5, 0.36, 4.6 * s);
      stream(outX0, cy - 6 * s, outX1, cy - 28 * s, '#2a9a6a', 6, 0.4, 5.2 * s);
      stream(outX0, cy + 10 * s, outX1, cy + 32 * s, '#176eaa', 5, 0.34, 4.8 * s);
      text(ctx, 'CO₂ in 二氧化碳進入', 16, cy - 78 * s, { size: 13, weight: '700', color: BLUE });
      text(ctx, 'O₂ out 氧氣離開', w - 16, cy - 78 * s, { align: 'right', size: 13, weight: '700', color: '#2a9a6a' });
      text(ctx, 'water vapour out 水汽離開', w - 16, cy + 92 * s, { align: 'right', size: 13, weight: '700', color: BLUE });
    }
    const cap = [
      'closed 關閉',
      'water content rises 含水量上升',
      'pore opens 氣孔張開',
      'open wider 開得較大',
      'pore closes 氣孔關閉'
    ][step];
    text(ctx, cap, cx, h - 18, { align: 'center', size: 15, weight: '700', color: step === 3 ? GREEN : INK });
    if (step === 0) {
      const epiA = -Math.PI / 2 + 7 * Math.PI / 4;
      const epiX = cx + Math.cos(epiA) * 88 * s;
      const epiY = cy + Math.sin(epiA) * 88 * s;
      const guardX = cx + 10 * s;
      const guardY = cy - (gap + thick * 0.55);
      const wallX = cx + 8 * s;
      const wallY = cy - Math.max(4 * s, gap * 0.7);
      const chX = cx - 0.18 * len;
      const chY = cy + (gap + 8 * s) + ((gap + thick * 0.72) - (gap + 8 * s)) * 0.32;
      function callout(tx, ty, hx, hy, line1, line2, color, align) {
        const right = align === 'right';
        text(ctx, line1, tx, ty - 10, { align: align, size: 13, weight: '700', color: color });
        text(ctx, line2, tx, ty + 8, { align: align, size: 12, color: color });
        arrow(ctx, tx + (right ? -10 : 10), ty + 22, hx, hy, color, 1.8, 8);
      }
      callout(22, cy - 78 * s, epiX, epiY, 'epidermis', '表皮', TEAL, 'left');
      callout(w - 22, cy - 96 * s, guardX, guardY, 'paired guard cells', '成對保衛細胞', INK, 'right');
      callout(w - 22, cy + 78 * s, wallX, wallY, 'thicker inner wall', '內壁較厚', INK, 'right');
      callout(22, cy + 96 * s, chX, chY, 'chloroplast', '葉綠體', '#1f7a32', 'left');
    } else if (step === 1) {
      text(ctx, 'water enters by osmosis 水藉滲透進入', cx, 28, { align: 'center', size: 14, weight: '700', color: BLUE });
    } else if (step === 2) {
      text(ctx, 'inner walls are thicker than their outer walls', cx, 22, { align: 'center', size: 13, weight: '700' });
      text(ctx, '內壁比外壁厚', cx, 40, { align: 'center', size: 13, color: TEAL });
    } else if (step === 3) {
      text(ctx, 'allow gas exchange 讓氣體交換', cx, 28, { align: 'center', size: 14, weight: '700', color: GREEN });
    } else {
      text(ctx, 'water leaves by osmosis 水藉滲透離開', cx, 28, { align: 'center', size: 14, weight: '700', color: BLUE });
    }
  }
  function plotFrame(ctx, box) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.strokeStyle = '#d5e2dc';
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x, box.y, box.w, box.h);
  }
  function yPix(box, v) {
    return box.y + box.h * (1 - (v - box.vmin) / (box.vmax - box.vmin));
  }
  function xPix(box, u) { return box.x + u * box.w; }
  function zeroLine(ctx, box) {
    if (box.vmin >= 0 || box.vmax <= 0) return;
    const y = yPix(box, 0);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#8aa39a';
    ctx.beginPath();
    ctx.moveTo(box.x, y);
    ctx.lineTo(box.x + box.w, y);
    ctx.stroke();
    ctx.restore();
  }
  function strokeFn(ctx, box, fn, color, width) {
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const x = xPix(box, u);
      const y = yPix(box, fn(u));
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 2.5;
    ctx.stroke();
  }
  function lightNet(u) {
    if (u >= 0.72) return 2.2;
    return -1 + 3.8001 * u + 7.9626 * u * u - 9.8163 * u * u * u;
  }
  function tube(ctx, x, y, color, label, sub) {
    roundRect(ctx, x, y, 22, 64, 8);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#5c6b74';
    ctx.stroke();
    text(ctx, label, x + 30, y + 16, { size: 12, weight: '700' });
    text(ctx, sub, x + 30, y + 34, { size: 11, color: TEAL });
  }
  function crossMark(ctx, x, y, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 5);
    ctx.lineTo(x + 5, y + 5);
    ctx.moveTo(x + 5, y - 5);
    ctx.lineTo(x - 5, y + 5);
    ctx.stroke();
  }
  function drawLight(ctx, w, h, t, markZ) {
    const box = { x: 112, y: 6, w: Math.max(150, w - 330), h: Math.max(110, h - 34), vmin: -1.25, vmax: 3.15 };
    const y0 = yPix(box, 0);
    const yR = yPix(box, -1);
    ctx.fillStyle = 'rgba(186, 214, 232, 0.55)';
    ctx.fillRect(box.x, y0, box.w, yR - y0);
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#5c7380';
    ctx.beginPath();
    ctx.moveTo(box.x, y0);
    ctx.lineTo(box.x + box.w, y0);
    ctx.stroke();
    ctx.strokeStyle = '#3d6a8a';
    ctx.beginPath();
    ctx.moveTo(box.x, yR);
    ctx.lineTo(box.x + box.w, yR);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(box.x, yPix(box, box.vmin));
    ctx.lineTo(box.x, box.y + 10);
    ctx.stroke();
    arrow(ctx, box.x, box.y + 18, box.x, box.y + 2, INK, 1.6, 8);
    [0.1, 0.42, 0.84].forEach(u => {
      const x = xPix(box, u);
      doubleArrow(ctx, x, yR, x, yPix(box, lightNet(u)), '#6b2d8a');
    });
    strokeFn(ctx, box, lightNet, '#c04545', 2.6);
    const x = xPix(box, t);
    const y = yPix(box, lightNet(t));
    ctx.beginPath();
    ctx.fillStyle = markZ ? BLUE : '#c04545';
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    if (markZ) text(ctx, 'Z', x - 16, y + 18, { size: 14, weight: '700', color: BLUE });
    const bx = xPix(box, 0.2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    text(ctx, 'compensation', box.x + 6, box.y + 46, { size: 12, weight: '700' });
    text(ctx, 'point · 補償點', box.x + 6, box.y + 62, { size: 12, color: TEAL });
    ctx.beginPath();
    ctx.moveTo(box.x + 28, box.y + 72);
    ctx.lineTo(bx - 2, y0 - 8);
    ctx.stroke();
    labelBox(ctx, xPix(box, 0.46), Math.max(2, yPix(box, 2.2) - 48), ['TOTAL photosynthesis', '總光合作用'], '#6b2d8a');
    const rx = box.x + box.w + 12;
    const upper = (box.y + y0) / 2;
    text(ctx, 'rate of photosynthesis', rx, upper - 8, { size: 12, weight: '700' });
    text(ctx, 'higher than respiration', rx, upper + 8, { size: 12, weight: '700' });
    text(ctx, '光合速率較高', rx, upper + 24, { size: 12, color: TEAL });
    text(ctx, 'rate of photosynthesis', rx, y0 + 22, { size: 12, weight: '700' });
    text(ctx, 'lower than respiration', rx, y0 + 38, { size: 12, weight: '700' });
    text(ctx, '光合速率較低', rx, y0 + 54, { size: 12, color: TEAL });
    labelBox(ctx, rx, yR - 8, ['Respiration only', '只有呼吸作用'], '#3d6a8a');
    [['A', 0.02, 0.02], ['B', 0.2, 0.2], ['C', 0.72, 0.74], ['D', 0.96, 0.86]].forEach(m => {
      const lx = xPix(box, m[1]);
      ctx.beginPath();
      ctx.fillStyle = '#fff';
      ctx.arc(lx, y0, 9, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, m[0], lx, y0, { align: 'center', size: 13, weight: '700' });
      hot({ t: m[2], id: m[0], x: lx - 12, y: y0 - 12, w: 24, h: 24 });
    });
    text(ctx, 'light intensity 光強', box.x + box.w / 2, h - 8, { align: 'center', size: 12, color: TEAL });
    text(ctx, 'net uptake of', box.x - 8, box.y + 16, { align: 'right', size: 11 });
    text(ctx, 'carbon dioxide', box.x - 8, box.y + 30, { align: 'right', size: 11 });
    text(ctx, '二氧化碳淨吸收', box.x - 8, box.y + 46, { align: 'right', size: 11, color: TEAL });
    text(ctx, 'net release of', box.x - 8, yR - 20, { align: 'right', size: 11 });
    text(ctx, 'carbon dioxide', box.x - 8, yR - 6, { align: 'right', size: 11 });
    text(ctx, '二氧化碳淨放出', box.x - 8, yR + 10, { align: 'right', size: 11, color: TEAL });
    hot({ id: 'plot', x: box.x, y: box.y, w: box.w, h: box.h });
  }
  function co2At(hour) {
    const sigma = 4.3;
    const gC = Math.exp(-Math.pow(6 / sigma, 2));
    return -10 + (10 / gC) * Math.exp(-Math.pow((hour - 12) / sigma, 2));
  }
  function drawDay(ctx, w, h, t) {
    const hour = t * 24;
    const gap = 36;
    const topH = (h - gap - 20) * 0.56;
    const plots = [
      { y: 8, h: topH, vmin: -22, vmax: 72, title: 'CO₂', unit: 'mg h⁻¹', fn: hr => co2At(hr), color: '#c04545', base: -10, up: 'uptake 吸收', down: 'release 放出' },
      { y: 8 + topH + gap, h: h - topH - gap - 28, vmin: -72, vmax: 22, title: 'O₂', fn: hr => -co2At(hr), color: '#176eaa', base: 10, up: 'uptake 吸收', down: 'release 放出' }
    ];
    plots.forEach(p => {
      const box = { x: 48, y: p.y, w: w - 64, h: p.h, vmin: p.vmin, vmax: p.vmax };
      plotFrame(ctx, box);
      zeroLine(ctx, box);
      const yB = yPix(box, p.base);
      ctx.fillStyle = 'rgba(126,182,214,0.32)';
      ctx.fillRect(box.x, Math.min(yB, yPix(box, 0)), box.w, Math.abs(yPix(box, 0) - yB));
      ctx.beginPath();
      ctx.moveTo(box.x, yB);
      ctx.lineTo(box.x + box.w, yB);
      ctx.strokeStyle = '#3d6a8a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i <= 96; i++) {
        const hr = (i / 96) * 24;
        const px = xPix(box, hr / 24);
        const py = yPix(box, p.fn(hr));
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      [6, 18].forEach(hr => crossMark(ctx, xPix(box, hr / 24), yPix(box, 0), '#c04545'));
      const px = xPix(box, t);
      const yCurve = yPix(box, p.fn(hour));
      if (Math.abs(yB - yCurve) > 16) doubleArrow(ctx, px, yB, px, yCurve, '#6b2d8a');
      text(ctx, p.title, box.x + 8, box.y + 14, { size: 13, weight: '700' });
      text(ctx, p.up, box.x + box.w - 8, box.y + 14, { align: 'right', size: 11, color: TEAL });
      text(ctx, p.down, box.x + box.w - 8, box.y + box.h - 8, { align: 'right', size: 11, color: TEAL });
      if (p.title === 'CO₂' && Math.abs(yB - yCurve) > 28) {
        labelBox(ctx, Math.min(px + 8, box.x + box.w - 130), (yB + yCurve) / 2 - 16, ['TOTAL photosynthesis', '總光合作用'], '#6b2d8a');
      }
      if (p.title === 'O₂') labelBox(ctx, box.x + box.w - 118, yB - 28, ['Respiration only', '只有呼吸作用'], '#3d6a8a');
      hot({ id: 'dayplot', x: box.x, y: box.y, w: box.w, h: box.h });
    });
    text(ctx, 'time 時間', w / 2, h - 6, { align: 'center', size: 12, color: TEAL });
    text(ctx, '06:00', xPix({ x: 48, w: w - 64 }, 6 / 24), h - 18, { align: 'center', size: 11 });
    text(ctx, '12:00', xPix({ x: 48, w: w - 64 }, 0.5), h - 18, { align: 'center', size: 11 });
    text(ctx, '18:00', xPix({ x: 48, w: w - 64 }, 18 / 24), h - 18, { align: 'center', size: 11 });
  }
  function drawWrite(ctx, w, h) {
    const mini = { x: 16, y: 12, w: Math.min(220, w * 0.34), h: h - 28, vmin: -1.3, vmax: 2.4 };
    if (w > 560) {
      plotFrame(ctx, mini);
      zeroLine(ctx, mini);
      strokeFn(ctx, mini, lightNet, '#c04545', 2);
      const zx = xPix(mini, 0.84);
      ctx.beginPath();
      ctx.fillStyle = BLUE;
      ctx.arc(zx, yPix(mini, lightNet(0.84)), 5, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, 'Z', zx + 8, yPix(mini, lightNet(0.84)) - 8, { size: 13, color: BLUE, weight: '700' });
    }
    const x = w > 560 ? mini.x + mini.w + 16 : 16;
    const cw = w - x - 12;
    const steps = [
      ['1', 'Compare the rates', '比較兩種速率', 'photosynthesis > respiration'],
      ['2', 'Compare gases and food', '比較氣體和食物', 'CO₂ in · O₂ out · food builds up'],
      ['3', 'State the net change', '說明淨變化', 'dry mass increases 乾質量增加']
    ];
    const bh = Math.min(78, (h - 24) / 3);
    steps.forEach((s, i) => {
      const y = 12 + i * (bh + 8);
      roundRect(ctx, x, y, cw, bh, 10);
      fillStroke(ctx, '#fff', '#d9e4e1', 1.5);
      ctx.beginPath();
      ctx.fillStyle = BLUE;
      ctx.arc(x + 22, y + bh / 2, 12, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, s[0], x + 22, y + bh / 2, { align: 'center', size: 14, weight: '700', color: '#fff' });
      text(ctx, s[1], x + 42, y + 18, { size: 14, weight: '700' });
      text(ctx, s[2], x + 42, y + 36, { size: 13, color: TEAL });
      text(ctx, s[3], x + 42, y + 56, { size: 13, color: BLUE });
    });
  }
  function speciesPhoto(x, pmax, k) { return pmax * (1 - Math.exp(-x / k)); }
  function drawSpecies(ctx, w, h, focus) {
    const box = { x: 78, y: 18, w: Math.max(120, w - 96), h: Math.max(80, h - 48), vmin: -6, vmax: 13 };
    plotFrame(ctx, box);
    const shown = focus === 'Q' ? 2 : 4;
    const y0 = yPix(box, 0);
    const yBand = yPix(box, -shown);
    ctx.fillStyle = 'rgba(126,182,214,0.3)';
    ctx.fillRect(box.x, y0, box.w, yBand - y0);
    zeroLine(ctx, box);
    const P = { pmax: 14, k: 11.89, resp: 4, color: GREEN, id: 'P' };
    const Q = { pmax: 6, k: 5.43, resp: 2, color: BLUE, id: 'Q' };
    [P, Q].forEach(sp => {
      ctx.beginPath();
      ctx.setLineDash(sp.id === 'Q' ? [6, 4] : []);
      for (let i = 0; i <= 80; i++) {
        const light = (i / 80) * 50;
        const net = speciesPhoto(light, sp.pmax, sp.k) - sp.resp;
        const px = xPix(box, light / 50);
        const py = yPix(box, net);
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.strokeStyle = sp.color;
      ctx.globalAlpha = !focus || focus === sp.id ? 1 : 0.28;
      ctx.lineWidth = focus === sp.id ? 3 : 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      const cx = -sp.k * Math.log(1 - sp.resp / sp.pmax);
      crossMark(ctx, xPix(box, cx / 50), yPix(box, 0), '#c04545');
      const endNet = speciesPhoto(48, sp.pmax, sp.k) - sp.resp;
      text(ctx, sp.id, xPix(box, 0.9), yPix(box, endNet) - 12, { size: 13, weight: '700', color: sp.color });
      for (let i = 0; i < 8; i++) {
        const light = ((i + 0.5) / 8) * 50;
        const py = yPix(box, speciesPhoto(light, sp.pmax, sp.k) - sp.resp);
        hot({ id: sp.id, x: xPix(box, i / 8), y: py - 16, w: box.w / 8, h: 32 });
      }
      if (sp.id === 'P') {
        text(ctx, 'M', xPix(box, 35 / 50), yPix(box, speciesPhoto(35, sp.pmax, sp.k) - sp.resp) - 14, { align: 'center', size: 12, weight: '700', color: GREEN });
        text(ctx, 'N', xPix(box, 48 / 50), yPix(box, endNet) - 14, { align: 'center', size: 12, weight: '700', color: GREEN });
      }
      if (focus === sp.id) {
        const net = speciesPhoto(42, sp.pmax, sp.k) - sp.resp;
        const ax = xPix(box, 42 / 50);
        doubleArrow(ctx, ax, yPix(box, -sp.resp), ax, yPix(box, net), '#6b2d8a');
        labelBox(ctx, Math.min(ax + 8, box.x + box.w - 148), yPix(box, (net - sp.resp) / 2) - 16, ['TOTAL photosynthesis', '總光合作用'], '#6b2d8a');
        labelBox(ctx, box.x + 8, yPix(box, -sp.resp) + 6, ['Respiration of ' + sp.id, sp.id + ' 的呼吸作用'], '#3d6a8a');
      }
    });
    text(ctx, 'P solid · Q dashed', box.x + 8, box.y + 14, { size: 12, weight: '700' });
    text(ctx, 'light intensity 光強', box.x + box.w / 2, h - 8, { align: 'center', size: 12, color: TEAL });
    text(ctx, 'CO₂ uptake', box.x - 8, box.y + 4, { align: 'right', size: 11 });
    text(ctx, '淨吸收', box.x - 8, box.y + 18, { align: 'right', size: 11, color: TEAL });
    text(ctx, 'CO₂ release', box.x - 8, box.y + box.h - 16, { align: 'right', size: 11 });
    text(ctx, '淨放出', box.x - 8, box.y + box.h - 2, { align: 'right', size: 11, color: TEAL });
  }

  const MINERALS = [
    { id: 'N', symbol: 'N', zhName: '氮', symptom: 'Yellow leaves 黃葉', opt: { yellow: true, short: true }, en: 'Nitrogen', zh: '氮', fn: 'Nitrate and ammonium ions are used to make proteins and chlorophyll. Without them the plant grows poorly and the leaves turn yellow.', fnZh: '硝酸鹽和銨離子用於合成蛋白質和葉綠素。缺乏時生長不良，葉片變黃。', rows: [
      { en: 'Form in soil: nitrate (NO₃⁻) and ammonium ion (NH₄⁺).', zh: '土壤中的形態：硝酸鹽（NO₃⁻）和銨離子（NH₄⁺）。' },
      { en: 'Function: synthesis of proteins and chlorophyll.', zh: '功能：合成蛋白質和葉綠素。' },
      { en: 'Deficiency: poor growth and yellow leaves.', zh: '缺乏病徵：生長不良、葉片變黃。' }
    ] },
    { id: 'P', symbol: 'P', zhName: '磷', symptom: 'Poor roots · purple 根差 · 紫斑', opt: { short: true, tinyRoot: true, purple: true }, en: 'Phosphorus', zh: '磷', fn: 'Phosphate is used to make nucleic acids and in some enzymatic reactions. Without it, growth is poor, especially the roots, and purple patches appear on the leaves.', fnZh: '磷酸鹽用於合成核酸，也參與一些酶促反應。缺乏時生長不良，尤其是根，葉片出現紫色斑塊。', rows: [
      { en: 'Form in soil: phosphate (PO₄³⁻).', zh: '土壤中的形態：磷酸鹽（PO₄³⁻）。' },
      { en: 'Function: synthesis of nucleic acids, and some enzymatic reactions.', zh: '功能：合成核酸，以及一些酶促反應。' },
      { en: 'Deficiency: poor growth, particularly of roots, and purple patches on leaves.', zh: '缺乏病徵：生長不良，尤其是根，葉片有紫色斑塊。' }
    ] },
    { id: 'K', symbol: 'K', zhName: '鉀', symptom: 'Curled dark edges 捲曲深邊', opt: { short: true, curl: true, darkEdge: true }, en: 'Potassium', zh: '鉀', fn: 'Potassium ions promote photosynthesis and transport in the plant, and are used in some enzymatic reactions. Without them the plant grows poorly, and the leaves curl up with dark-coloured edges.', fnZh: '鉀離子促進光合作用和植物內的運輸，也參與一些酶促反應。缺乏時生長不良，葉片捲曲，邊緣呈深色。', rows: [
      { en: 'Form in soil: potassium ion (K⁺).', zh: '土壤中的形態：鉀離子（K⁺）。' },
      { en: 'Function: promotes photosynthesis and transport, and some enzymatic reactions.', zh: '功能：促進光合作用和運輸，以及一些酶促反應。' },
      { en: 'Deficiency: poor growth, and curled-up leaves with dark-coloured edges.', zh: '缺乏病徵：生長不良，葉片捲曲且邊緣深色。' }
    ] },
    { id: 'Mg', symbol: 'Mg', zhName: '鎂', symptom: 'Yellow leaves 黃葉', opt: { yellow: true, short: true }, en: 'Magnesium', zh: '鎂', fn: 'Magnesium ions are used to make chlorophyll. Without them the plant grows poorly and the leaves turn yellow.', fnZh: '鎂離子用於合成葉綠素。缺乏時生長不良，葉片變黃。', rows: [
      { en: 'Form in soil: magnesium ion (Mg²⁺).', zh: '土壤中的形態：鎂離子（Mg²⁺）。' },
      { en: 'Function: synthesis of chlorophyll.', zh: '功能：合成葉綠素。' },
      { en: 'Deficiency: poor growth and yellow leaves.', zh: '缺乏病徵：生長不良、葉片變黃。' }
    ] }
  ];

  const LIGHT_ITEMS = [
    { id: 'A', t: 0.02, en: 'A · respiration only', zh: '只有呼吸作用', fn: 'At A there is no light, so only respiration happens. There is no photosynthesis.', fnZh: 'A 點沒有光，所以只有呼吸作用，沒有光合作用。', rows: [
      { en: 'Carbon dioxide is released by respiration.', zh: '呼吸作用放出二氧化碳。' },
      { en: 'Oxygen is taken up by respiration.', zh: '呼吸作用吸收氧。' },
      { en: 'Food is consumed.', zh: '食物被消耗。' },
      { en: 'Hydrogencarbonate indicator turns from red to yellow, because CO₂ rises above 0.04%.', zh: '碳酸氫鹽指示劑由紅變黃，因為二氧化碳高於 0.04%。' }
    ] },
    { id: 'AB', t: 0.1, en: 'A–B · respiration faster', zh: '呼吸較快', fn: 'From A to B both processes happen, but respiration is faster than photosynthesis. The net change is still in the direction of respiration.', fnZh: '由 A 到 B，兩個過程都有，但呼吸作用快於光合作用。淨變化仍然跟呼吸作用的方向一樣。', rows: [
      { en: 'More CO₂ is released by respiration than is used by photosynthesis, so there is a net release.', zh: '呼吸作用放出的二氧化碳多於光合作用使用的，所以二氧化碳有淨放出。' },
      { en: 'More oxygen is taken up by respiration than is released by photosynthesis, so there is a net uptake.', zh: '呼吸作用吸收的氧多於光合作用放出的，所以氧有淨吸收。' },
      { en: 'More food is used than is made, so food is consumed.', zh: '消耗的食物多於製造的，所以食物被消耗。' },
      { en: 'Indicator turns from red to yellow (CO₂ above 0.04%).', zh: '指示劑由紅變黃（二氧化碳高於 0.04%）。' }
    ] },
    { id: 'B', t: 0.2, en: 'B · compensation point', zh: '補償點', fn: 'At B the rate of respiration equals the rate of photosynthesis. This is the compensation point.', fnZh: '在 B 點，呼吸作用速率等於光合作用速率。這是補償點。', rows: [
      { en: 'Carbon dioxide released equals carbon dioxide taken up.', zh: '二氧化碳的放出等於吸收。' },
      { en: 'Oxygen released equals oxygen taken up.', zh: '氧的放出等於吸收。' },
      { en: 'There is no net change in food.', zh: '食物沒有淨變化。' },
      { en: 'Indicator remains red, because CO₂ stays at 0.04%.', zh: '指示劑保持紅色，因為二氧化碳維持在 0.04%。' }
    ] },
    { id: 'BC', t: 0.45, en: 'B–C · photosynthesis faster', zh: '光合較快', fn: 'From B to C the rate of photosynthesis is higher than the rate of respiration.', fnZh: '由 B 到 C，光合作用速率高於呼吸作用速率。', rows: [
      { en: 'More CO₂ is used by photosynthesis than is released by respiration, so there is a net uptake.', zh: '光合作用使用的二氧化碳多於呼吸作用放出的，所以有淨吸收。' },
      { en: 'More oxygen is released by photosynthesis than is taken up by respiration, so there is a net release.', zh: '光合作用放出的氧多於呼吸作用吸收的，所以氧有淨放出。' },
      { en: 'More food is made than is used, so food builds up and dry mass increases.', zh: '製造的食物多於消耗的，所以食物積累，乾質量增加。' },
      { en: 'Indicator turns from red to purple, because CO₂ falls below 0.04%.', zh: '指示劑由紅變紫，因為二氧化碳低於 0.04%。' }
    ] },
    { id: 'CD', t: 0.84, en: 'C–D · rate levels off', zh: '速率趨於平穩', fn: 'From C to D, photosynthesis is still faster than respiration, so the gas and food changes match B to D. The photosynthetic rate no longer rises.', fnZh: '由 C 到 D，光合作用仍然快於呼吸作用，所以氣體和食物的變化與 B 至 D 相同。光合作用速率不再上升。', rows: [
      { en: 'Net uptake of CO₂, net release of oxygen, and food builds up.', zh: '二氧化碳淨吸收、氧淨放出、食物積累。' },
      { en: 'Indicator is purple (CO₂ below 0.04%).', zh: '指示劑呈紫色（二氧化碳低於 0.04%）。' },
      { en: 'From C to D the photosynthetic rate levels off.', zh: '由 C 到 D，光合作用速率趨於平穩。' },
      { en: 'Another factor, such as CO₂ concentration, is limiting, and that limits the rate of photosynthesis.', zh: '其他因素（例如二氧化碳濃度）受到限制，因而限制光合作用速率。' }
    ] }
  ];
  function lightRegion(t) {
    const id = t < 0.04 ? 'A' : t < 0.16 ? 'AB' : t < 0.26 ? 'B' : t < 0.7 ? 'BC' : 'CD';
    return LIGHT_ITEMS.find(item => item.id === id);
  }
  const WRITE_ITEM = {
    id: 'write', t: 0.84, en: 'How to write', zh: '寫法',
    fn: 'At higher light intensity, point Z, use three moves: compare the two rates, compare each gas and the food, then state the net change.',
    fnZh: '在較高光強、Z 點，分三步寫：比較兩種速率，比較每種氣體和食物，然後說明淨變化。',
    rows: [
      { en: '1. The rate of photosynthesis is higher than the rate of respiration.', zh: '1. 光合作用速率高於呼吸作用速率。' },
      { en: '2. CO₂: more is absorbed by photosynthesis than is released by respiration.', zh: '2. 二氧化碳：光合作用吸收的多於呼吸作用放出的。' },
      { en: '2. O₂: more is released by photosynthesis than is absorbed by respiration.', zh: '2. 氧：光合作用放出的多於呼吸作用吸收的。' },
      { en: '2. Food: more is produced by photosynthesis than is used by respiration.', zh: '2. 食物：光合作用製造的多於呼吸作用消耗的。' },
      { en: '3. Net uptake of CO₂, net release of O₂, net buildup of food, and a net increase in dry mass.', zh: '3. 二氧化碳淨吸收、氧淨放出、食物淨積累，乾質量淨增加。' }
    ]
  };

  function dayItem(id) {
    const bank = {
      night: { id: 'night', t: 0, en: 'Night · respiration only', zh: '夜間 · 只有呼吸作用', fn: 'In the dark only respiration happens. The leaf releases carbon dioxide and takes up oxygen. Food is consumed.', fnZh: '黑暗中只有呼吸作用。葉片放出二氧化碳、吸收氧。食物被消耗。' },
      shoulder: { id: 'shoulder', t: 5 / 24, en: 'Respiration still faster', zh: '呼吸作用仍然較快', fn: 'Some photosynthesis has started, but respiration is still faster. There is still a net release of carbon dioxide and a net uptake of oxygen.', fnZh: '光合作用已經開始，但呼吸作用仍然較快。二氧化碳仍有淨放出，氧仍有淨吸收。' },
      am: { id: 'am', t: 6 / 24, en: '06:00 · compensation', zh: '06:00 · 補償點', fn: 'At 06:00 the curve crosses zero. Photosynthesis equals respiration. There is no net gas exchange and no net change in food.', fnZh: '06:00 曲線橫過零。光合作用等於呼吸作用。氣體沒有淨交換，食物沒有淨變化。' },
      day: { id: 'day', t: 0.5, en: 'Noon · photosynthesis faster', zh: '正午 · 光合較快', fn: 'At midday photosynthesis is faster than respiration. The purple arrow, from the respiration line up to the curve, is total photosynthesis.', fnZh: '正午光合作用快於呼吸作用。紫色箭咀由呼吸作用的線指到曲線，代表總光合作用。', rows: [
        { en: 'Net uptake of carbon dioxide and net release of oxygen.', zh: '二氧化碳淨吸收，氧淨放出。' },
        { en: 'Food builds up, so dry mass increases.', zh: '食物積累，乾質量增加。' },
        { en: 'On the oxygen graph the curve dips, because oxygen is released.', zh: '氧的曲線向下，因為氧被放出。' }
      ] },
      pm: { id: 'pm', t: 18 / 24, en: '18:00 · compensation', zh: '18:00 · 補償點', fn: 'At 18:00 the curve crosses zero again. Photosynthesis has fallen until it equals respiration.', fnZh: '18:00 曲線再次橫過零。光合作用下降到與呼吸作用相等。' }
    };
    return bank[id];
  }
  function dayRegion(t) {
    const hour = (t || 0) * 24;
    const v = co2At(hour);
    const total = v + 10;
    let id = 'day';
    if (total < 1.5) id = 'night';
    else if (v < -4) id = 'shoulder';
    else if (v <= 4) id = hour < 12 ? 'am' : 'pm';
    return dayItem(id);
  }

  const GAS_IN = [
    { en: '1 · Into the air space', zh: '進入氣室', fn: 'Gases from the atmosphere diffuse into the air space through the stomata, along their concentration gradients.', fnZh: '氣體從大氣沿各自的濃度梯度，經氣孔擴散進入氣室。' },
    { en: '2 · Dissolve, then enter the cell', zh: '溶解，再入細胞', fn: 'Gases in the air space dissolve into the water film lining the mesophyll cells, then diffuse into the mesophyll cells.', fnZh: '氣室裡的氣體溶入葉肉細胞表面的水膜，再擴散進入葉肉細胞。' },
    { en: '3 · Between cells', zh: '細胞之間', fn: 'Gases pass between cells by diffusion.', fnZh: '氣體以擴散在細胞之間傳遞。' },
    { en: '4 · Used in photosynthesis', zh: '用於光合作用', fn: 'For example, the mesophyll cells obtain carbon dioxide as a raw material of photosynthesis.', fnZh: '例如，葉肉細胞取得二氧化碳，作為光合作用的原料。' }
  ];
  const GAS_OUT = [
    { en: '1 · Towards the air space', zh: '朝向氣室', fn: 'Gases produced by cells diffuse to the neighbouring cells, towards the air space.', fnZh: '細胞產生的氣體向氣室方向擴散到鄰近細胞。' },
    { en: '2 · Water film, then air space', zh: '水膜，再到氣室', fn: 'Gases diffuse to the water film lining the mesophyll cells, then diffuse into the air space.', fnZh: '氣體擴散到葉肉細胞表面的水膜，再擴散進入氣室。' },
    { en: '3 · Out through the stomata', zh: '經氣孔出去', fn: 'Gases in the air space diffuse into the atmosphere through the stomata, along their concentration gradients.', fnZh: '氣室裡的氣體沿各自的濃度梯度，經氣孔擴散到大氣。' }
  ];
  GAS_IN.forEach((s, i) => { s.id = 'in' + i; s.t = i / GAS_IN.length; });
  GAS_OUT.forEach((s, i) => { s.id = 'out' + i; s.t = i / GAS_OUT.length; });
  const STOMA_STEPS = [
    { en: '1 · Pore closed', zh: '氣孔關閉', fn: 'Pores flanked by paired guard cells. The pore is closed.', fnZh: '氣孔兩旁是成對的保衛細胞。氣孔關閉。', rows: [
      { en: 'Pores flanked by paired guard cells', zh: '氣孔兩旁是成對的保衛細胞' },
      { en: 'Contain chloroplasts', zh: '含有葉綠體' },
      { en: 'Inner walls are thicker than their outer walls', zh: '內壁比外壁厚' }
    ] },
    { en: '2 · Water content rises', zh: '含水量上升', fn: 'Open and close due to water content (osmosis). Water enters the guard cells, so the water content rises.', fnZh: '因含水量（滲透）而開關。水進入保衛細胞，含水量上升。', rows: [
      { en: 'Open and close due to water content (osmosis)', zh: '因含水量（滲透）而開關' },
      { en: 'Water enters the guard cells by osmosis', zh: '水藉滲透進入保衛細胞' }
    ] },
    { en: '3 · Pore opens', zh: '氣孔張開', fn: 'Inner walls are thicker than their outer walls, so the inner walls bend less. The guard cells curve and the pore opens.', fnZh: '內壁比外壁厚，所以內壁彎得較少。保衛細胞彎曲，氣孔張開。', rows: [
      { en: 'Inner walls are thicker than their outer walls', zh: '內壁比外壁厚' },
      { en: 'The inner walls bend less, so the pore opens', zh: '內壁彎得較少，氣孔張開' }
    ] },
    { en: '4 · Stomata open wider', zh: '氣孔開得較大', fn: 'Stomata open wider, so there are more spaces for gases to diffuse through. Guard cells regulate the size of the stomata (rate of gas exchange).', fnZh: '氣孔開得較大，氣體有更多空間擴散通過。保衛細胞調節氣孔大小（氣體交換速率）。', rows: [
      { en: 'Stomata open wider', zh: '氣孔開得較大' },
      { en: 'More spaces for gases to diffuse through', zh: '氣體有更多空間擴散通過' },
      { en: 'Regulating size of stomata (rate of gas exchange)', zh: '調節氣孔大小（氣體交換速率）' },
      { en: 'Allow gas exchange', zh: '讓氣體交換' }
    ] },
    { en: '5 · Pore closes', zh: '氣孔關閉', fn: 'Open and close due to water content (osmosis). Water leaves the guard cells, the pore closes, and the rate of gas exchange falls.', fnZh: '因含水量（滲透）而開關。水離開保衛細胞，氣孔關閉，氣體交換速率下降。', rows: [
      { en: 'Open and close due to water content (osmosis)', zh: '因含水量（滲透）而開關' },
      { en: 'Water leaves the guard cells by osmosis', zh: '水藉滲透離開保衛細胞' },
      { en: 'Regulating size of stomata (rate of gas exchange)', zh: '調節氣孔大小（氣體交換速率）' }
    ] }
  ];
  STOMA_STEPS.forEach((s, i) => { s.id = 'st' + i; s.t = i / STOMA_STEPS.length; });

  const RATES = [
    { id: 'thin', en: 'Thin leaf', zh: '薄葉', fn: 'Thin leaves have a short diffusion distance, so carbon dioxide and water vapour diffuse faster.', fnZh: '葉片薄，擴散距離短，所以二氧化碳和水汽擴散較快。', gas: 'CO₂ and water vapour · 二氧化碳和水汽' },
    { id: 'broad', en: 'Broad leaf', zh: '闊葉', fn: 'Broad leaves have a large surface area, so diffusion of carbon dioxide and water vapour is faster.', fnZh: '葉片闊，表面積大，所以二氧化碳和水汽的擴散較快。', gas: 'CO₂ and water vapour · 二氧化碳和水汽' },
    { id: 'cuticle', en: 'No cuticle', zh: '沒有角質層', fn: 'Roots and submerged plants have no cuticle. A cuticle is impermeable to gases and water, so without it gases diffuse freely across the surface.', fnZh: '根和沉水植物沒有角質層。角質層不讓氣體和水通過，所以沒有角質層時，氣體可自由擴散穿過表面。', gas: 'CO₂ and water vapour · 二氧化碳和水汽' },
    { id: 'lenticel', en: 'Lenticels', zh: '皮孔', fn: 'Lenticels in woody plants give more space for gases to diffuse through.', fnZh: '木本植物的皮孔提供更多空間，讓氣體擴散通過。', gas: 'CO₂ and water vapour · 二氧化碳和水汽' },
    { id: 'wider', en: 'Stomata open wider', zh: '氣孔開得較大', fn: 'In higher light intensities the stomata open wider, so there is more space for carbon dioxide and water vapour to diffuse through.', fnZh: '光強較高時氣孔開得較大，二氧化碳和水汽有更多空間擴散通過。', gas: 'CO₂ and water vapour · 二氧化碳和水汽' },
    { id: 'density', en: 'Higher stomatal density', zh: '氣孔密度較高', fn: 'A higher stomatal density, for example on the lower epidermis, gives more space for gases to diffuse through.', fnZh: '氣孔密度較高（例如在下表皮）時，氣體有更多空間擴散通過。', gas: 'CO₂ and water vapour · 二氧化碳和水汽' },
    { id: 'conc', en: 'Higher gas concentration', zh: '氣體濃度較高', fn: 'A higher gas concentration makes a steeper concentration gradient, so diffusion is faster.', fnZh: '氣體濃度較高，濃度梯度較陡，所以擴散較快。', gas: 'CO₂ and water vapour · 二氧化碳和水汽' },
    { id: 'temp', en: 'Higher temperature', zh: '溫度較高', fn: 'A higher temperature raises the rate of evaporation. The air space then holds more water vapour, so the gradient out through the stomata is steeper and water vapour diffuses out faster.', fnZh: '溫度較高，蒸發較快。氣室裡的水汽濃度較高，經氣孔向外的濃度梯度較陡，水汽擴散出去較快。', gas: 'Water vapour · 水汽' },
    { id: 'dry', en: 'Dry air', zh: '乾燥空氣', fn: 'Dry air, or lower humidity, outside the leaf makes a steeper water-vapour gradient, so water vapour diffuses out faster.', fnZh: '外界空氣乾燥、濕度較低，水汽濃度梯度較陡，水汽向外擴散較快。', gas: 'Water vapour · 水汽' },
    { id: 'wind', en: 'Higher wind speed', zh: '風速較高', fn: 'Wind blows away the water vapour accumulated around the stomata, so the concentration gradient stays steep and water vapour diffuses out faster.', fnZh: '風吹走氣孔周圍積聚的水汽，濃度梯度保持陡峭，水汽向外擴散較快。', gas: 'Water vapour · 水汽' }
  ];
  const OPPOSITE = { en: 'The opposite condition slows diffusion, or slows the loss of water vapour.', zh: '相反的情況會減慢擴散，或減慢水汽散失。' };

  const LEAF_PARTS = [
    { id: 'cuticle', en: 'Cuticle', zh: '角質層', fn: 'Reducing water loss', fnZh: '減少失水', rows: [
      { en: 'Waxy layer covering both the upper and the lower epidermis', zh: '覆蓋上下表皮的蠟質層' }
    ], adapt: [
      { en: 'Wax on both surfaces → less water loss', zh: '上下表面的蠟質 → 減少失水' }
    ] },
    { id: 'epidermis', en: 'Epidermis', zh: '表皮', fn: 'Protecting the inner tissues', fnZh: '保護內部組織', rows: [
      { en: 'Single layer of transparent cells', zh: '單層透明細胞' },
      { en: 'No chloroplasts', zh: '沒有葉綠體' },
      { en: 'Lower epidermis: more stomata than the upper surface', zh: '下表皮的氣孔多於上表面' }
    ], adapt: [
      { en: 'Transparent, one cell thick → light reaches the mesophyll', zh: '透明、只有一層細胞 → 光到達葉肉' },
      { en: 'No chloroplasts → the epidermis does not use that light', zh: '沒有葉綠體 → 表皮本身不使用這些光' }
    ] },
    { id: 'palisade', en: 'Palisade mesophyll', zh: '柵狀葉肉', fn: 'Main site of photosynthesis', fnZh: '光合作用的主要場所', rows: [
      { en: 'Tightly packed columnar cells', zh: '緊密排列的柱狀細胞' },
      { en: 'Abundant chloroplasts', zh: '大量葉綠體' },
      { en: 'Upper side of the leaf', zh: '位於葉片上側' }
    ], adapt: [
      { en: 'Upper side + tight packing + high chloroplast density', zh: '上側、排列緊密、葉綠體密度高' },
      { en: 'Effective absorption of light energy', zh: '有效吸收光能' },
      { en: 'High photosynthetic rate (rate of photochemical reactions)', zh: '光合作用速率高（光化學反應的速率）' }
    ] },
    { id: 'spongy', en: 'Spongy mesophyll', zh: '海綿葉肉', fn: 'Gas exchange; less photosynthesis than palisade mesophyll', fnZh: '氣體交換；光合作用少於柵狀葉肉', rows: [
      { en: 'Irregular, loosely packed cells', zh: '細胞不規則、排列疏鬆' },
      { en: 'Many air spaces', zh: '很多氣室' },
      { en: 'Water film on the cell surface → gases dissolve', zh: '細胞表面的水膜 → 氣體溶解' },
      { en: 'Fewer chloroplasts than palisade mesophyll', zh: '葉綠體少於柵狀葉肉' }
    ], adapt: [
      { en: 'Water film: gases dissolve before entering the cells', zh: '水膜：氣體先溶解，再進入細胞' },
      { en: 'Large surface → gases diffuse freely', zh: '表面積大 → 氣體自由擴散' },
      { en: 'CO₂: raw material for carbon fixation in the Calvin cycle', zh: '二氧化碳：卡爾文循環中碳固定的原料' }
    ] },
    { id: 'xylem', en: 'Xylem', zh: '木質部', fn: 'Water and mineral transport; water for photosynthesis', fnZh: '運送水和礦物質；為光合作用供水', rows: [
      { en: 'Thick-walled vessels', zh: '壁厚的導管' },
      { en: 'Dead cells joined end to end', zh: '死細胞首尾相接' }
    ], adapt: [
      { en: 'Continuous tubes → water and minerals through the leaf', zh: '連續管道 → 水和礦物質運進葉片' },
      { en: 'Includes the water used in photosynthesis', zh: '包括光合作用所用的水' }
    ] },
    { id: 'phloem', en: 'Phloem', zh: '韌皮部', fn: 'Organic food transport (translocation)', fnZh: '有機養料運輸（轉運 translocation）', rows: [
      { en: 'Vessels of living cells', zh: '由活細胞組成的管道' }
    ], adapt: [
      { en: 'Living cells carry food from the leaf to other parts', zh: '活細胞把養料從葉片運到其他部分' }
    ] },
    { id: 'stomata', en: 'Stomata', zh: '氣孔', fn: 'Allow gas exchange', fnZh: '讓氣體交換', rows: [
      { en: 'Pore flanked by a pair of guard cells', zh: '由一對保衛細胞包圍的孔' }
    ], adapt: [
      { en: 'Opening between the air space and the atmosphere', zh: '氣室和大氣之間的開口' }
    ] },
    { id: 'guard', en: 'Guard cell', zh: '保衛細胞', fn: 'Regulate stomatal size and the rate of gas exchange', fnZh: '調節氣孔大小和氣體交換速率', rows: [
      { en: 'Inner wall thicker than the outer wall', zh: '內壁比外壁厚' },
      { en: 'Open and close by osmosis as water content changes', zh: '含水量藉滲透改變 → 氣孔開關' },
      { en: 'Contain chloroplasts', zh: '有葉綠體' }
    ], adapt: [
      { en: 'Water-content change bends the thicker inner wall', zh: '含水量改變 → 較厚的內壁彎曲' },
      { en: 'Pore opens or closes → gas-exchange rate changes', zh: '氣孔開或關 → 氣體交換速率改變' }
    ] }
  ];

  const STOMATA_ITEMS = [
    { id: 'land', en: 'Terrestrial plants', zh: '陸生植物', fn: 'Stomata are for gas exchange in air. A land leaf has them on both surfaces. The lower epidermis usually has more than the upper epidermis.', fnZh: '氣孔用於在空氣中交換氣體。陸生葉片上下表面都有，下表皮通常多於上表皮。', rows: [
      { en: 'Upper epidermis: yes.', zh: '上表皮：有。' },
      { en: 'Lower epidermis: yes, usually more.', zh: '下表皮：有，通常較多。' }
    ] },
    { id: 'sub', en: 'Submerged plants', zh: '沉水植物', fn: 'Submerged leaves have no stomata on either surface. They do not exchange gases through stomata in air. With no cuticle, gases diffuse across the surface.', fnZh: '沉水葉片上下表面都沒有氣孔，不是靠空氣中的氣孔交換氣體。沒有角質層，氣體可擴散穿過表面。', rows: [
      { en: 'Upper epidermis: no.', zh: '上表皮：沒有。' },
      { en: 'Lower epidermis: no.', zh: '下表皮：沒有。' }
    ] },
    { id: 'float', en: 'Floating plants', zh: '浮水植物', fn: 'A floating leaf has stomata only on the upper epidermis, the surface that is in the air. The lower epidermis, against the water, has none.', fnZh: '浮水葉片只在接觸空氣的上表皮有氣孔。貼著水的下表皮沒有氣孔。', rows: [
      { en: 'Upper epidermis: yes.', zh: '上表皮：有。' },
      { en: 'Lower epidermis: no.', zh: '下表皮：沒有。' }
    ] }
  ];

  const ARROW_NOTE = {
    en: 'The curve shows net carbon dioxide exchange. Total photosynthesis is the purple arrow from the respiration-only line up to the curve.',
    zh: '曲線表示二氧化碳的淨交換。總光合作用是紫色箭咀，由「只有呼吸作用」的線指到曲線。'
  };

  const ALL_TOPICS = [
    {
      id: 'photo', label: 'Photosynthesis 光合作用', title: 'Photosynthesis 光合作用',
      tags: [
        { id: 'eq', label: 'Equation 方程式', hint: 'The word equation · 文字方程式', items: [{ id: 'eq', en: 'Word equation', zh: '文字方程式', fn: 'Carbon dioxide + water → glucose + oxygen, in the presence of light and chlorophyll.', fnZh: '二氧化碳 + 水 → 葡萄糖 + 氧，需要光和葉綠素。' }], draw(ctx, w, h) { drawEquation(ctx, w, h); } },
        { id: 'carbon', label: 'Carbon 碳的來源', hint: 'Watch the carbon atom · 看碳原子', items: [{ id: 'carbon', en: 'Carbon in glucose', zh: '葡萄糖裡的碳', fn: 'The carbon in glucose (C₆H₁₂O₆) comes from carbon dioxide (CO₂).', fnZh: '葡萄糖（C₆H₁₂O₆）裡的碳來自二氧化碳（CO₂）。' }], draw(ctx, w, h, api) { drawCarbon(ctx, w, h, api.time); } },
        { id: 'oxygen', label: 'Oxygen 氧的來源', hint: 'Watch the oxygen atom · 看氧原子', items: [{ id: 'oxygen', en: 'Oxygen gas from water', zh: '氧氣來自水', fn: 'The oxygen gas (O₂) released in photosynthesis comes from water (H₂O).', fnZh: '光合作用放出的氧氣（O₂）來自水（H₂O）。' }], draw(ctx, w, h, api) { drawOxygen(ctx, w, h, api.time); } },
        { id: 'nitrate', label: 'Nitrate 硝酸鹽', hint: 'Why protein needs nitrate · 蛋白質為何需要硝酸鹽', items: [{ id: 'nitrate', en: 'Nitrate and protein', zh: '硝酸鹽與蛋白質', fn: 'Plants need nitrate to make protein, because amino acids contain nitrogen in the amino group.', fnZh: '植物需要硝酸鹽來製造蛋白質，因為氨基酸含有氮（氨基）。' }], draw(ctx, w, h) { drawNitrate(ctx, w, h); } }
      ]
    },
    {
      id: 'minerals', label: 'Minerals 礦物質', title: 'Macronutrients 大量元素',
      tags: [{ id: 'table', label: 'Elements', choose: true, hint: 'Please select an ion · 請選擇一種離子', items: MINERALS, draw(ctx, w, h, api) { drawMinerals(ctx, w, h, api.focus); } }]
    },
    {
      id: 'experiment', label: 'Experiment 實驗', title: 'Nitrate deficiency experiment 硝酸鹽缺乏實驗',
      tags: [
        { id: 'solutions', label: 'Two solutions 兩組溶液', hint: 'Click a flask, the foil, or the air tube · 點選瓶子、鋁箔或氣管', items: [{ id: 'solutions', en: 'Complete solution against no nitrate', zh: '完全培養液對沒有硝酸鹽', fn: 'To test nitrate, the experimental group gets a complete nutrient solution. The control gets every nutrient except nitrate. It is not a solution of nitrate only.', fnZh: '要測試硝酸鹽，實驗組用完全培養液。對照組用含全部養分但沒有硝酸鹽的溶液。不是只有硝酸鹽的溶液。', rows: [
          { en: 'Experimental group, with the factor being tested: complete nutrient solution.', zh: '實驗組（有被測試的因素）：完全培養液。' },
          { en: 'Control group, without that factor: all nutrients but no nitrate.', zh: '對照組（沒有該因素）：全部養分，但沒有硝酸鹽。' },
          { en: 'Nitrate is the only difference, so it explains the result.', zh: '兩組只有硝酸鹽不同，所以結果可歸因於硝酸鹽。' }
        ] }], draw(ctx, w, h, api) { drawExperiment(ctx, w, h, 'solutions', api.time); } },
        { id: 'foil', label: 'Foil 鋁箔', items: [{ id: 'foil', en: 'Aluminium foil', zh: '鋁箔', fn: 'Aluminium foil stops light reaching the mineral solution.', fnZh: '鋁箔阻止光線到達培養液。', rows: [
          { en: 'It prevents light entering the conical flask.', zh: '阻止光線進入錐形瓶。' },
          { en: 'It stops algae growing. Algae would compete with the plant for nutrients.', zh: '抑制藻類生長。藻類會與植物爭奪養分。' },
          { en: 'Without the foil the result is less accurate, and validity falls.', zh: '沒有鋁箔，結果較不準確，效度會降低。' }
        ] }], draw(ctx, w, h, api) { drawExperiment(ctx, w, h, 'foil', api.time); } },
        { id: 'air', label: 'Air 打氣', items: [{ id: 'air', en: 'Pumping air', zh: '打氣', fn: 'Air is pumped in to give the roots dissolved oxygen.', fnZh: '打氣是為了向根提供溶解氧。', rows: [
          { en: 'Root hair cells need oxygen for respiration, which provides energy.', zh: '根毛細胞需要氧進行呼吸作用，呼吸作用提供能量。' },
          { en: 'That energy is used for active transport of minerals.', zh: '這些能量用於主動運輸以吸收礦物質。' },
          { en: 'Without oxygen, roots absorb minerals by diffusion only.', zh: '沒有氧時，根只能靠擴散吸收礦物質。' }
        ] }], draw(ctx, w, h, api) { drawExperiment(ctx, w, h, 'air', api.time); } },
        { id: 'result', label: 'Result 結果', hint: 'The two seedlings after the test · 實驗後的兩株幼苗', items: [{ id: 'result', en: 'Result of the nitrate test', zh: '硝酸鹽測試的結果', fn: 'Set-up (1) grows normally. Set-up (2) shows the nitrate deficiency.', fnZh: '裝置 (1) 生長正常。裝置 (2) 出現硝酸鹽缺乏的病徵。', rows: [
          { en: 'Set-up (1), complete nutrient solution: normal growth, green leaves.', zh: '裝置 (1)，完全培養液：生長正常，葉片綠色。' },
          { en: 'Set-up (2), all nutrients but no nitrate: poor growth, yellow leaves.', zh: '裝置 (2)，全部養分，但沒有硝酸鹽：生長不良，葉片變黃。' },
          { en: 'Nitrate is used to make proteins and chlorophyll.', zh: '硝酸鹽用於合成蛋白質和葉綠素。' }
        ] }], draw(ctx, w, h) { drawResult(ctx, w, h); } }
      ]
    },
    {
      id: 'leaf', label: 'Leaf 葉片', title: 'Structure of the leaf 葉的構造',
      tags: [{ id: 'section', label: 'Section', picker: true, hint: 'Click the model, or choose a part · 點選模型或選擇部位', items: LEAF_PARTS, draw(ctx, w, h, api) { drawLeaf(ctx, w, h, api.focus); } }]
    },
    {
      id: 'gas', label: 'Gases 氣體', title: 'Gas exchange 氣體交換',
      tags: [
        { id: 'in', label: 'Gas in 進入', chain: true, video: true, duration: 16, steps: GAS_IN, hint: 'Play, or jump to a step · 播放，或跳到某一步', draw(ctx, w, h, api) { drawGas(ctx, w, h, 'in', api.step, api.time, api.t); } },
        { id: 'out', label: 'Gas out 離開', chain: true, video: true, duration: 12, steps: GAS_OUT, hint: 'Play, or jump to a step · 播放，或跳到某一步', draw(ctx, w, h, api) { drawGas(ctx, w, h, 'out', api.step, api.time, api.t); } },
        { id: 'stoma', label: 'Stomata 氣孔', video: true, duration: 18, steps: STOMA_STEPS, hint: 'Play, or step through opening and closing · 播放，或逐步看氣孔開關', draw(ctx, w, h, api) { drawStomaMotion(ctx, w, h, api.time, api.t); } }
      ]
    },
    {
      id: 'rates', label: 'Rates 速率', title: 'What changes the rate 影響氣體交換的因素',
      tags: [{ id: 'cases', label: 'Cases', select: true, hint: 'Choose a case · 選擇情況', items: RATES, draw(ctx, w, h, api) { drawRate(ctx, w, h, api.focus); } }]
    },
    {
      id: 'stomata', label: 'Stomata 氣孔', title: 'Where the stomata are 氣孔的分佈',
      tags: [{ id: 'where', label: 'Plant types', hint: 'Click a leaf · 點選一種葉', items: STOMATA_ITEMS, draw(ctx, w, h, api) { drawStomata(ctx, w, h, api.focus); } }]
    },
    {
      id: 'curve', label: 'Curve 補償點', title: 'Compensation curve 補償曲線',
      tags: [
        { id: 'light', label: 'Light curve 光強曲線', video: true, duration: 20, table: 'gas', items: LIGHT_ITEMS, write: WRITE_ITEM, hint: 'Play, drag, or click the graph · 播放、拖動，或點圖', region: lightRegion, note: ARROW_NOTE, draw(ctx, w, h, api) { drawLight(ctx, w, h, api.t, api.focus === 'write'); } },
        { id: 'day', label: 'Over a day 一日', video: true, duration: 18, table: 'gas', items: [dayItem('night'), dayItem('shoulder'), dayItem('am'), dayItem('day'), dayItem('pm')], hint: 'Play, drag, or click the graph · 播放、拖動，或點圖', region: dayRegion, note: ARROW_NOTE, draw(ctx, w, h, api) { drawDay(ctx, w, h, api.t); } },
        { id: 'pq', label: 'P and Q 兩種植物', items: [
          { id: 'P', en: 'Species P', zh: '植物 P', fn: 'P has the larger respiration and the larger photosynthetic capacity. Its compensation point is at a higher light intensity. From M to N the rate levels off.', fnZh: 'P 的呼吸作用和光合作用能力都較大。補償點在較高光強。由 M 到 N，速率趨於平穩。', note: ARROW_NOTE },
          { id: 'Q', en: 'Species Q', zh: '植物 Q', fn: 'Q is a smaller plant, so its respiration and its photosynthesis are both smaller. Less light is needed for photosynthesis to balance respiration, so the compensation point is lower.', fnZh: 'Q 是較小的植物，呼吸作用和光合作用的能力都較小。較少光就能使兩者平衡，所以補償點較低。', note: ARROW_NOTE }
        ], hint: 'Click P or Q · 點選 P 或 Q', draw(ctx, w, h, api) { drawSpecies(ctx, w, h, api.focus); } }
      ]
    }
  ];

  const PART = window.PLANT_PART || 'classroom';
  const PART_IDS = {
    structure: ['leaf'],
    process: ['gas'],
    classroom: ['minerals', 'experiment', 'curve']
  };
  const TOPICS = ALL_TOPICS.filter(topic => (PART_IDS[PART] || PART_IDS.classroom).indexOf(topic.id) >= 0);
  if (PART === 'classroom') {
    const ions = TOPICS.find(topic => topic.id === 'minerals');
    if (ions) {
      ions.label = 'Ions 四種離子';
      ions.title = 'Four ions 四種離子';
    }
    const graphs = TOPICS.find(topic => topic.id === 'curve');
    if (graphs) {
      graphs.label = 'Graphs 曲線';
      graphs.title = 'Compensation graphs 補償曲線';
    }
  }

  const state = { topic: 0, tag: 0, label: null, panels: { model: true, text: true, table: true }, playT: 0, playing: false };
  const $ = id => document.getElementById(id);
  const canvas = $('modelCanvas');

  function currentTopic() { return TOPICS[state.topic]; }
  function currentTag() { return currentTopic().tags[state.tag]; }
  function stepIndex() {
    const steps = currentTag().steps;
    if (!steps) return 0;
    return Math.min(steps.length - 1, Math.floor((state.playT || 0) * steps.length + 1e-6));
  }
  function activeItem() {
    const tg = currentTag();
    if (tg.write && state.label === 'write') return tg.write;
    if (tg.region) return tg.region(state.playT || 0);
    if (tg.steps) return tg.steps[stepIndex()];
    const items = tg.items || [];
    const found = items.find(item => item.id === state.label);
    if (tg.choose) return found || null;
    return found || items[0];
  }
  function ensureLabel() {
    const tg = currentTag();
    if (tg.region || tg.steps || tg.choose) return;
    const items = tg.items || [];
    if (items.length && !items.some(item => item.id === state.label)) state.label = items[0].id;
  }

  function paint() {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 320;
    if (w < 8 || h < 8) return;
    const bw = Math.floor(w * dpr);
    const bh = Math.floor(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    hots = [];
    const tg = currentTag();
    const act = activeItem();
    tg.draw(ctx, w, h, { focus: act && act.id, t: state.playT || 0, time: animTime, step: stepIndex(), item: act });
  }

  function renderTopics() {
    const nav = $('topics');
    nav.hidden = TOPICS.length < 2;
    nav.innerHTML = TOPICS.map((topic, i) =>
      '<button type="button" data-topic="' + i + '" aria-pressed="' + (i === state.topic) + '">' + topic.label + '</button>'
    ).join('');
  }
  function renderTags() {
    const topic = currentTopic();
    $('modelTitle').textContent = topic.title;
    const show = topic.tags.length > 1;
    $('tags').hidden = !show;
    $('tags').innerHTML = topic.tags.map((tg, i) =>
      '<button type="button" data-tag="' + i + '" aria-pressed="' + (i === state.tag) + '">' + tg.label + '</button>'
    ).join('');
  }
  function renderLabels() {
    ensureLabel();
    const tg = currentTag();
    const act = activeItem();
    const video = !!tg.video;
    const items = tg.steps || tg.items || [];
    const showSelect = !!tg.select || !!tg.choose || !!tg.picker;
    const showButtons = !tg.select && !tg.picker && !tg.steps && items.length > 1;
    $('selection').hidden = !showSelect;
    $('videoBar').hidden = !video;
    $('labelHead').hidden = !showButtons;
    $('labels').hidden = !showButtons;
    $('hint').textContent = tg.hint || (video ? 'Play the steps · 播放步驟' : 'Click a part · 點選部位');
    const chooseLabel = $('chooseLabel');
    if (chooseLabel && chooseLabel.firstChild) {
      chooseLabel.firstChild.nodeValue = tg.picker ? '點選模型或選擇 ' : (tg.choose ? 'Ion 離子 ' : 'Choose 選擇 ');
    }
    if (showSelect) {
      const sel = $('itemSelect');
      const sig = (tg.choose ? 'choose:' : '') + items.map(item => item.id).join(',');
      if (sel.dataset.sig !== sig) {
        const placeholder = tg.choose ? '<option value="">Please select 請選擇</option>' : '';
        sel.innerHTML = placeholder + items.map(item => '<option value="' + item.id + '">' + item.en + ' · ' + item.zh + '</option>').join('');
        sel.dataset.sig = sig;
      }
      sel.value = act ? act.id : '';
    }
    const buttons = tg.write ? items.concat([tg.write]) : items;
    if (showButtons) {
      $('labels').innerHTML = buttons.map(item =>
        '<button type="button" data-id="' + item.id + '"' + (typeof item.t === 'number' ? ' data-t="' + item.t + '"' : '') + ' aria-pressed="' + (act && item.id === act.id) + '">' + item.en + ' ' + item.zh + '</button>'
      ).join('');
    }
    const rows = act ? (act.rows || []).map(row => '<li>' + esc(row.en) + '<span class="zh">' + esc(row.zh) + '</span></li>').join('') : '';
    const note = act ? (act.note || tg.note) : null;
    const noteHtml = note ? '<div class="note"><p class="lesson">' + esc(note.en) + '</p><p class="zh">' + esc(note.zh) + '</p></div>' : '';
    const extra = act && act.gas ? '<p class="zh">' + esc(act.gas) + '</p>' : '';
    const opposite = tg.select ? '<div class="note"><p class="lesson">' + esc(OPPOSITE.en) + '</p><p class="zh">' + esc(OPPOSITE.zh) + '</p></div>' : '';
    const fieldHtml = tg.picker ? '<div class="field-name">Features and functions 特徵和功能</div>' : '';
    const adaptPoints = act && act.adapt ? (Array.isArray(act.adapt) ? act.adapt : [act.adapt]) : [];
    const point = item => '<li>' + esc(item.en) + '<span class="zh">' + esc(item.zh) + '</span></li>';
    const adaptHtml = adaptPoints.length
      ? '<h3>Adaptive feature 適應特徵</h3><ul>' + adaptPoints.map(point).join('') + '</ul>'
      : '';
    const featureHtml = rows ? ((act && act.adapt ? '<h3>Features 特徵</h3>' : '') + '<ul>' + rows + '</ul>') : '';
    const functionHtml = act && act.adapt
      ? '<h3>Function 功能</h3><ul><li>' + esc(act.fn) + '<span class="zh">' + esc(act.fnZh) + '</span></li></ul>'
      : (act ? '<p class="lesson">' + esc(act.fn) + '</p><p class="zh">' + esc(act.fnZh) + '</p>' : '');
    const cell = (en, zh) => esc(en) + '<span class="zh">' + esc(zh) + '</span>';
    const gasRows = [
      { ids: ['A', 'night'], mark: 'A', rate: 'Resp ONLY', rateZh: '只有呼吸', co2: 'Release', co2Zh: '放出', o2: 'Uptake', o2Zh: '吸收', food: 'consume', foodZh: '消耗', ind: 'Red to yellow', indZh: '> 0.04% CO₂' },
      { ids: ['AB', 'shoulder'], mark: 'A–B', rate: 'Resp > Photo', rateZh: '呼吸較快', co2: 'Release', co2Zh: '放出', o2: 'Uptake', o2Zh: '吸收', food: 'consume', foodZh: '消耗', ind: 'Red to yellow', indZh: '> 0.04% CO₂' },
      { ids: ['B', 'am', 'pm'], mark: 'B', rate: 'Resp = Photo', rateZh: '補償點', co2: 'Release = uptake', co2Zh: '放出 = 吸收', o2: 'Release = uptake', o2Zh: '放出 = 吸收', food: 'No net', foodZh: '沒有淨變化', ind: 'Remains red', indZh: '= 0.04% CO₂' },
      { ids: ['BC', 'CD', 'day'], mark: 'B–D', rate: 'Resp < Photo', rateZh: '光合較快', co2: 'Uptake', co2Zh: '吸收', o2: 'Release', o2Zh: '放出', food: 'buildup', foodZh: '積累', ind: 'Red to purple', indZh: '< 0.04% CO₂' }
    ];
    const rowId = act && act.id === 'write' && tg.region ? tg.region(state.playT || 0).id : (act && act.id);
    const tableHtml = tg.table === 'gas'
      ? '<table class="notes"><thead><tr><th></th><th>Rates 速率</th><th>CO₂</th><th>O₂</th><th>Net food 淨食物</th><th>Indicator 指示劑</th></tr></thead><tbody>'
        + gasRows.map(row => '<tr class="' + (row.ids.indexOf(rowId) >= 0 ? 'on' : '') + '"><th>' + row.mark + '</th><td>' + cell(row.rate, row.rateZh) + '</td><td>' + cell(row.co2, row.co2Zh) + '</td><td>' + cell(row.o2, row.o2Zh) + '</td><td>' + cell(row.food, row.foodZh) + '</td><td>' + cell(row.ind, row.indZh) + '</td></tr>').join('')
        + '</tbody></table>'
      : '';
    const map = (!tg.select && !tg.picker && !tg.choose && !tg.steps && !tg.table && !(act && act.id === 'write') && items.length > 1)
      ? '<ul class="map">' + items.map(item => '<li class="' + (act && item.id === act.id ? 'on' : '') + '">' + esc(item.en) + ' · ' + esc(item.zh) + '</li>').join('') + '</ul>'
      : '';
    const panel = $('textPanel');
    const sc = panel.scrollTop;
    const key = state.topic + ':' + state.tag + ':' + (act ? act.id : '');
    const reset = key !== textKey;
    textKey = key;
    $('modelLabel').innerHTML = act
      ? esc(act.en) + '<span class="sub">' + esc(act.zh) + '</span>'
      : 'Please select<span class="sub">請選擇</span>';
    $('lessonText').classList.toggle('tight', PART === 'structure' && act && (act.id === 'palisade' || act.id === 'spongy'));
    $('lessonText').innerHTML = act
      ? fieldHtml + '<h2>' + esc(act.en) + ' <span>' + esc(act.zh) + '</span></h2>' + featureHtml + functionHtml + adaptHtml + extra + noteHtml + opposite + map
      : '<h2>Please select <span>請選擇</span></h2><p class="lesson">Choose one ion: nitrogen, phosphorus, potassium, or magnesium.</p><p class="zh">請選擇一種離子：氮、磷、鉀或鎂。</p>' + map;
    if ($('tableText')) $('tableText').innerHTML = tg.table === 'gas' ? tableHtml : '';
    panel.scrollTop = reset ? 0 : sc;
    shownId = act ? act.id : '';
    syncPlayhead();
  }
  function syncPlayhead() {
    const btn = $('playBtn');
    if (btn) {
      btn.textContent = state.playing ? 'Pause 暫停' : 'Play 播放';
      btn.setAttribute('aria-pressed', String(!!state.playing));
    }
    if ($('scrub')) $('scrub').value = String(Math.round((state.playT || 0) * 1000));
    if (!currentTag().video || !$('stageCount')) return;
    const items = currentTag().steps || currentTag().items || [];
    const act = activeItem();
    const idx = Math.max(0, items.findIndex(item => item.id === act.id));
    $('stageCount').textContent = (idx + 1) + ' / ' + items.length;
  }
  function goStep(index) {
    const n = (currentTag().steps || []).length || 1;
    state.playT = clamp((index + 0.001) / n, 0, 0.999);
    state.playing = false;
    renderLabels();
    paint();
  }
  function canChain(dir) {
    const tags = currentTopic().tags;
    const next = tags[state.tag + dir];
    return !!(currentTag().chain && next && next.chain);
  }
  function nudgeStep(dir) {
    const n = (currentTag().steps || []).length;
    if (!n) return;
    const i = stepIndex() + dir;
    if (i >= 0 && i < n) {
      goStep(i);
      return;
    }
    if (dir > 0 && canChain(1)) {
      openAt(state.topic, state.tag + 1);
      return;
    }
    if (dir < 0 && canChain(-1)) {
      openAt(state.topic, state.tag - 1);
      goStep((currentTag().steps || []).length - 1);
    }
  }
  function tableAvailable() {
    return !!(currentTag() && currentTag().table === 'gas' && $('tablePanel'));
  }
  function panelShown(id) {
    if (id === 'table') return tableAvailable() && !!state.panels.table;
    return !!state.panels[id];
  }
  function renderLayout() {
    const showTable = panelShown('table');
    $('modelPanel').hidden = !state.panels.model;
    $('textPanel').hidden = !state.panels.text;
    if ($('tablePanel')) $('tablePanel').hidden = !showTable;
    const tableBtn = document.querySelector('[data-panel="table"]');
    if (tableBtn) tableBtn.hidden = !tableAvailable();
    document.querySelectorAll('.toolbar [data-panel]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(!!state.panels[btn.dataset.panel]));
    });
    const n = [state.panels.model, state.panels.text, showTable].filter(Boolean).length;
    $('workspace').style.gridTemplateColumns = n <= 1 ? '1fr' : n === 2 ? '1.12fr 0.88fr' : '1.2fr 0.72fr 1.08fr';
  }
  function render() {
    renderTopics();
    renderTags();
    renderLabels();
    renderLayout();
    paint();
  }
  function openAt(topicIndex, tagIndex) {
    state.topic = topicIndex;
    state.tag = tagIndex;
    state.label = null;
    state.playT = 0;
    state.playing = false;
    shownId = '';
    render();
  }
  function pickAt(x, y) {
    for (let i = hots.length - 1; i >= 0; i--) {
      const h = hots[i];
      if (x < h.x || x > h.x + h.w || y < h.y || y > h.y + h.h) continue;
      if (h.contains && !h.contains(x, y)) continue;
      return h;
    }
    return null;
  }

  $('topics').addEventListener('click', e => {
    const btn = e.target.closest('[data-topic]');
    if (!btn) return;
    openAt(Number(btn.dataset.topic), 0);
  });
  $('tags').addEventListener('click', e => {
    const btn = e.target.closest('[data-tag]');
    if (!btn) return;
    openAt(state.topic, Number(btn.dataset.tag));
  });
  $('labels').addEventListener('click', e => {
    const btn = e.target.closest('[data-id]');
    if (!btn) return;
    state.label = btn.dataset.id;
    if (btn.dataset.t != null) {
      state.playT = Number(btn.dataset.t);
      state.playing = false;
    }
    renderLabels();
    paint();
  });
  $('itemSelect').onchange = () => {
    state.label = $('itemSelect').value || null;
    renderLabels();
    paint();
  };
  if ($('playBtn')) $('playBtn').onclick = () => {
    if (!currentTag().video) return;
    if (!state.playing && state.playT >= 0.999) state.playT = 0;
    if (state.label === 'write') state.label = null;
    state.playing = !state.playing;
    syncPlayhead();
  };
  if ($('replayBtn')) $('replayBtn').onclick = () => {
    if (!currentTag().video) return;
    state.playT = 0;
    state.playing = true;
    shownId = '';
    renderLabels();
  };
  if ($('scrub')) $('scrub').oninput = e => {
    if (!currentTag().video) return;
    state.playing = false;
    if (state.label === 'write') state.label = null;
    state.playT = Number(e.target.value) / 1000;
    renderLabels();
    paint();
  };
  if ($('stepBack')) $('stepBack').onclick = () => nudgeStep(-1);
  if ($('stepFwd')) $('stepFwd').onclick = () => nudgeStep(1);
  document.querySelector('.toolbar').addEventListener('click', e => {
    const btn = e.target.closest('[data-panel]');
    if (!btn) return;
    const id = btn.dataset.panel;
    const next = !state.panels[id];
    if (!next && !['model', 'text', 'table'].some(k => k !== id && panelShown(k))) return;
    state.panels[id] = next;
    renderLayout();
    paint();
  });
  if ($('prevTopic')) $('prevTopic').onclick = () => openAt((state.topic + TOPICS.length - 1) % TOPICS.length, 0);
  if ($('nextTopic')) $('nextTopic').onclick = () => openAt((state.topic + 1) % TOPICS.length, 0);
  canvas.addEventListener('pointerdown', e => {
    const rect = canvas.getBoundingClientRect();
    const hit = pickAt(e.clientX - rect.left, e.clientY - rect.top);
    if (!hit) return;
    if (hit.id === 'plot' || hit.id === 'dayplot') {
      state.playT = clamp((e.clientX - rect.left - hit.x) / hit.w, 0, 1);
      state.playing = false;
      if (state.label === 'write') state.label = null;
      renderLabels();
      paint();
      return;
    }
    if (typeof hit.tag === 'number') {
      if (state.tag !== hit.tag) openAt(state.topic, hit.tag);
      return;
    }
    if (typeof hit.t === 'number') {
      state.playT = hit.t;
      state.playing = false;
      state.label = hit.id || state.label;
      renderLabels();
      paint();
      return;
    }
    if (hit.id && (currentTag().items || []).some(item => item.id === hit.id)) {
      state.label = hit.id;
      renderLabels();
      paint();
    }
  });
  window.addEventListener('resize', paint);

  let lastNow = 0;
  function tick(now) {
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0;
    lastNow = now;
    animTime += dt;
    if (state.playing && currentTag().video) {
      state.playT = Math.min(1, (state.playT || 0) + dt / (currentTag().duration || 12));
      if (state.playT >= 1 && PART === 'process' && canChain(1)) {
        state.tag += 1;
        state.playT = 0;
        shownId = '';
        render();
        state.playing = true;
      } else if (state.playT >= 1) state.playing = false;
      syncPlayhead();
      const id = activeItem().id;
      if (id !== shownId) renderLabels();
    }
    paint();
    requestAnimationFrame(tick);
  }

  render();
  requestAnimationFrame(tick);
})();
