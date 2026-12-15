(function () {
  'use strict';

  const BLUE = '#176eaa';
  const INK = '#203b37';
  const TEAL = '#1f6b5a';
  const PINK = '#f3b6cb';
  const PINK_LINE = '#c45c86';
  const SEPAL = '#7dba6a';
  const SEPAL_LINE = '#2f7a4e';
  const ANTHER = '#e2b143';
  const POLLEN = '#f6e27a';
  const OVARY = '#b7d89a';
  const GAMETE = '#5c3d9e';
  const FRUIT = '#e07a62';
  const FONT = 'Arial, "PingFang HK", "Microsoft JhengHei", sans-serif';

  const PATTERN = {
    en: 'The counts and the curve are a teaching pattern on one scale, so the cases can be compared. They are not numbers copied from a single real run.',
    zh: '這些數目和曲線放在同一尺度上，用來比較。不是從某一次真實實驗抄下的數字。'
  };

  let hots = [];
  let animTime = 0;
  let shownId = '';
  let textKey = '';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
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
  function text(ctx, str, x, y, o) {
    o = o || {};
    ctx.fillStyle = o.color || INK;
    ctx.font = (o.weight || '600') + ' ' + (o.size || 14) + 'px ' + FONT;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.base || 'middle';
    ctx.fillText(str, x, y);
  }
  function hot(spec) { hots.push(spec); }
  function inEllipse(x, y, cx, cy, rx, ry) {
    if (rx <= 0 || ry <= 0) return false;
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    return nx * nx + ny * ny <= 1;
  }
  function hotEllipse(id, cx, cy, rx, ry) {
    hot({
      id: id, x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2,
      contains: (x, y) => inEllipse(x, y, cx, cy, rx, ry)
    });
  }
  function hotLine(id, x1, y1, x2, y2, pad) {
    const x = Math.min(x1, x2) - pad;
    const y = Math.min(y1, y2) - pad;
    hot({
      id: id, x: x, y: y, w: Math.abs(x2 - x1) + pad * 2, h: Math.abs(y2 - y1) + pad * 2,
      contains: (px, py) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len2 = dx * dx + dy * dy || 1;
        let t = ((px - x1) * dx + (py - y1) * dy) / len2;
        t = clamp(t, 0, 1);
        const qx = x1 + t * dx;
        const qy = y1 + t * dy;
        return (px - qx) * (px - qx) + (py - qy) * (py - qy) <= pad * pad;
      }
    });
  }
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
  function disk(ctx, cx, cy, r, fill, stroke, width) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width || 1.5;
      ctx.stroke();
    }
  }
  function paints(id, focus, fill, stroke) {
    const on = focus === id;
    return { fill: on ? '#d6efff' : fill, stroke: on ? BLUE : stroke, width: on ? 3.2 : 1.6 };
  }
  function question(ctx, w, line) {
    text(ctx, line, w / 2, 18, { align: 'center', size: 14, weight: '700', color: TEAL });
  }
  function localOf(t, step, n) {
    const start = step / n;
    const end = (step + 1) / n;
    return clamp((t - start) / (end - start), 0, 1);
  }
  function grain(ctx, x, y, r, spiky) {
    disk(ctx, x, y, r, POLLEN, '#c4a04a', 1.2);
    if (!spiky) return;
    ctx.strokeStyle = '#b8903a';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      ctx.lineTo(x + Math.cos(a) * (r + 3.5), y + Math.sin(a) * (r + 3.5));
      ctx.stroke();
    }
  }

  function flowerGeom(w, h) {
    const wide = w >= 560;
    const gutter = wide ? Math.min(138, w * 0.22) : 18;
    const top = 32;
    const bottom = h - 16;
    const s = Math.max(96, Math.min((w - gutter * 2) / 1.22, bottom - top));
    return { s: s, cx: w / 2, base: top + s, gutter: gutter, wide: wide, top: top };
  }

  function tracePetal(ctx, g, side, wind) {
    const cx = g.cx;
    const base = g.base;
    const s = g.s;
    ctx.beginPath();
    ctx.moveTo(cx + side * s * 0.07, base - s * 0.1);
    if (wind) {
      ctx.quadraticCurveTo(cx + side * s * 0.2, base - s * 0.14, cx + side * s * 0.14, base - s * 0.28);
      ctx.quadraticCurveTo(cx + side * s * 0.06, base - s * 0.16, cx + side * s * 0.04, base - s * 0.1);
    } else {
      ctx.bezierCurveTo(
        cx + side * s * 0.56, base - s * 0.12,
        cx + side * s * 0.62, base - s * 0.68,
        cx + side * s * 0.12, base - s * 0.76
      );
      ctx.quadraticCurveTo(cx + side * s * 0.03, base - s * 0.42, cx + side * s * 0.05, base - s * 0.12);
    }
    ctx.closePath();
  }
  function traceSepal(ctx, g, side, wind) {
    const cx = g.cx;
    const base = g.base;
    const s = g.s * (wind ? 0.72 : 1);
    ctx.beginPath();
    ctx.moveTo(g.cx + side * g.s * 0.05, base - g.s * 0.05);
    ctx.quadraticCurveTo(cx + side * s * 0.4, base - s * 0.02, cx + side * s * 0.34, base - s * 0.28);
    ctx.quadraticCurveTo(cx + side * s * 0.14, base - s * 0.14, g.cx + side * g.s * 0.03, base - g.s * 0.06);
    ctx.closePath();
  }

  function drawGrass(ctx, w, h, opt) {
    const focus = opt.focus || null;
    question(ctx, w, 'Wind-pollinated flower  風媒花');
    const top = 36;
    const s = Math.max(72, Math.min(w / 3.1, (h - top - 8) / 2.55));
    const cx = w * 0.5;
    const base = top + s * 2.15;
    const stalkBottom = Math.min(h - 6, base + s * 0.42);
    const stalk = paints('stalk', focus, '#3d7a32', SEPAL_LINE);
    ctx.strokeStyle = stalk.stroke;
    ctx.lineWidth = focus === 'stalk' ? 8 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, base - s * 0.08);
    ctx.lineTo(cx, stalkBottom);
    ctx.stroke();

    const bract = paints('ovary', focus, '#5aaa48', '#2f7a3a');
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.bezierCurveTo(cx + s * 0.58, base - s * 0.2, cx + s * 0.66, base - s * 0.95, cx + s * 0.4, base - s * 1.45);
    ctx.bezierCurveTo(cx + s * 0.22, base - s * 1.78, cx + s * 0.06, base - s * 2.02, cx - s * 0.02, base - s * 2.22);
    ctx.bezierCurveTo(cx - s * 0.14, base - s * 1.75, cx - s * 0.18, base - s * 1.15, cx - s * 0.14, base - s * 0.65);
    ctx.bezierCurveTo(cx - s * 0.1, base - s * 0.28, cx - s * 0.02, base - s * 0.08, cx, base);
    ctx.closePath();
    ctx.fillStyle = focus === 'ovary' ? '#d6efff' : '#5aaa48';
    ctx.fill();
    ctx.lineWidth = bract.width;
    ctx.strokeStyle = bract.stroke;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.04, base - s * 0.12);
    ctx.quadraticCurveTo(cx + s * 0.16, base - s * 1.05, cx, base - s * 2.08);
    ctx.strokeStyle = focus === 'ovary' ? BLUE : '#3d8a38';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const ovary = { cx: cx + s * 0.08, cy: base - s * 0.28, rx: s * 0.16, ry: s * 0.2 };
    const ovaryPaint = paints('ovary', focus, '#3f8f46', SEPAL_LINE);
    ctx.beginPath();
    ctx.ellipse(ovary.cx, ovary.cy, ovary.rx, ovary.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = ovaryPaint.fill;
    ctx.fill();
    ctx.strokeStyle = ovaryPaint.stroke;
    ctx.lineWidth = ovaryPaint.width;
    ctx.stroke();

    [[0.22, -0.55, -0.7], [-0.08, -0.62, 0.55]].forEach(p => {
      const petal = paints('petal', focus, '#d5d0c4', '#8d877c');
      ctx.save();
      ctx.translate(cx + s * p[0], base + s * p[1]);
      ctx.rotate(p[2]);
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.14, s * 0.05, 0, 0, Math.PI * 2);
      ctx.fillStyle = petal.fill;
      ctx.fill();
      ctx.strokeStyle = petal.stroke;
      ctx.lineWidth = petal.width;
      ctx.stroke();
      ctx.restore();
    });

    const styleFrom = { x: ovary.cx, y: ovary.cy - ovary.ry };
    const styleTo = { x: cx - s * 0.16, y: base - s * 1.2 };
    const stylePaint = paints('style', focus, '#6aaa55', SEPAL_LINE);
    ctx.strokeStyle = stylePaint.stroke;
    ctx.lineWidth = focus === 'style' ? 6 : 3.2;
    ctx.beginPath();
    ctx.moveTo(styleFrom.x, styleFrom.y);
    ctx.quadraticCurveTo(cx, base - s * 0.75, styleTo.x, styleTo.y);
    ctx.stroke();

    function barbs(x0, y0, x1, y1) {
      const paint = paints('stigma', focus, '#e2b143', '#a67c1d');
      ctx.strokeStyle = paint.stroke;
      ctx.lineWidth = focus === 'stigma' ? 2.6 : 1.7;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      const dx = x1 - x0;
      const dy = y1 - y0;
      for (let i = 1; i <= 6; i++) {
        const t = i / 7;
        const px = x0 + dx * t;
        const py = y0 + dy * t;
        const len = s * (0.06 + t * 0.05);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - dy * 0.35 - len, py + dx * 0.08 - len * 0.15);
        ctx.moveTo(px, py);
        ctx.lineTo(px + dy * 0.15 - len * 0.2, py - dx * 0.25 - len * 0.35);
        ctx.stroke();
      }
    }
    barbs(styleTo.x, styleTo.y, cx - s * 0.95, base - s * 1.55);
    barbs(styleTo.x, styleTo.y + s * 0.06, cx - s * 0.82, base - s * 0.95);

    const anthers = [
      { x: cx + s * 0.5, y: base - s * 1.42, h: s * 0.28, fil: [[cx + s * 0.12, base - s * 1.55], [cx + s * 0.32, base - s * 1.5], [cx + s * 0.5, base - s * 1.28]] },
      { x: cx + s * 0.62, y: base - s * 0.62, h: s * 0.26, fil: [[cx + s * 0.1, base - s * 0.85], [cx + s * 0.38, base - s * 0.55], [cx + s * 0.62, base - s * 0.48]] }
    ];
    const filament = paints('filament', focus, '#e6d48a', '#a67c1d');
    anthers.forEach(a => {
      ctx.beginPath();
      ctx.moveTo(a.fil[0][0], a.fil[0][1]);
      ctx.quadraticCurveTo(a.fil[1][0], a.fil[1][1], a.fil[2][0], a.fil[2][1]);
      ctx.strokeStyle = filament.stroke;
      ctx.lineWidth = focus === 'filament' ? 3.4 : 1.8;
      ctx.stroke();
    });
    const antherPaint = paints('anther', focus, '#f0c14a', '#a67c1d');
    anthers.forEach(a => {
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, s * 0.055, a.h * 0.5, 0.05, 0, Math.PI * 2);
      ctx.fillStyle = antherPaint.fill;
      ctx.fill();
      ctx.strokeStyle = antherPaint.stroke;
      ctx.lineWidth = antherPaint.width;
      ctx.stroke();
    });
    const low = anthers[1];
    [[0.08, 0.22], [0.16, 0.38], [0.02, 0.5], [0.18, 0.64], [0.06, 0.8]].forEach(d => {
      disk(ctx, low.x + s * d[0], low.y + low.h * 0.45 + s * d[1], Math.max(2.2, s * 0.018), focus === 'anther' ? '#7ec8ef' : '#6b4a2a', focus === 'anther' ? BLUE : '#4a3018', 1);
    });
    if (focus === 'guide') {
      text(ctx, 'none 沒有', cx, base - s * 1.7, { align: 'center', size: 12, weight: '700', color: BLUE });
    }
    if (opt.hotspots === false) return;
    hot({
      id: 'ovary', x: cx - s * 0.3, y: base - s * 2.3, w: s * 1.1, h: s * 2.35,
      contains: () => true
    });
    hotEllipse('ovary', ovary.cx, ovary.cy, ovary.rx + 6, ovary.ry + 6);
    hotEllipse('petal', cx + s * 0.22, base - s * 0.55, s * 0.16, s * 0.1);
    hotEllipse('petal', cx - s * 0.08, base - s * 0.62, s * 0.14, s * 0.1);
    hotLine('stalk', cx, base, cx, stalkBottom, 12);
    hotLine('style', styleFrom.x, styleFrom.y, styleTo.x, styleTo.y, 12);
    hot({
      id: 'stigma', x: cx - s * 1.05, y: base - s * 1.7, w: s * 1.0, h: s * 0.9,
      contains: () => true
    });
    anthers.forEach(a => {
      hotLine('filament', a.fil[0][0], a.fil[0][1], a.fil[2][0], a.fil[2][1], 10);
      hotEllipse('anther', a.x, a.y, s * 0.1, a.h * 0.55);
    });
  }

  function drawLily(ctx, w, h, opt) {
    opt = opt || {};
    if (opt.mode === 'wind') {
      drawGrass(ctx, w, h, opt);
      return;
    }
    const wind = false;
    const focus = opt.focus || null;
    question(ctx, w, 'Insect-pollinated flower  蟲媒花');
    const top = 36;
    const s = Math.max(64, Math.min(w / 2.55, (h - top - 8) / 2.85));
    const cx = w * 0.5;
    const cy = top + s * 1.15;
    const petal = paints('petal', focus, wind ? '#d5d0c4' : '#f6c3d2', wind ? '#8d877c' : PINK_LINE);
    const angles = [-90, -30, 30, 90, 150, 210].map(d => d * Math.PI / 180);
    const stalkBottom = Math.min(h - 6, cy + s * 1.35);
    const stalk = paints('stalk', focus, SEPAL, SEPAL_LINE);
    ctx.strokeStyle = stalk.stroke;
    ctx.lineWidth = focus === 'stalk' ? 8 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.22);
    ctx.lineTo(cx, stalkBottom);
    ctx.stroke();
    if (!wind) {
      ctx.beginPath();
      ctx.ellipse(cx + s * 0.34, cy + s * 0.78, s * 0.34, s * 0.1, 0.45, 0, Math.PI * 2);
      ctx.fillStyle = SEPAL;
      ctx.fill();
      ctx.strokeStyle = SEPAL_LINE;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    angles.forEach(ang => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      const len = wind ? s * 0.46 : s * 1.02;
      const wid = wind ? s * 0.11 : s * 0.32;
      ctx.beginPath();
      ctx.moveTo(s * 0.1, 0);
      ctx.bezierCurveTo(len * 0.25, wid, len * 0.72, wid * 0.55, len, 0);
      ctx.bezierCurveTo(len * 0.72, -wid * 0.55, len * 0.25, -wid, s * 0.1, 0);
      ctx.closePath();
      ctx.fillStyle = petal.fill;
      ctx.fill();
      ctx.lineWidth = petal.width;
      ctx.strokeStyle = petal.stroke;
      ctx.stroke();
      if (!wind) {
        const guideOn = focus === 'guide';
        for (let i = 0; i < 5; i++) {
          const t = 0.22 + i * 0.08;
          disk(ctx, len * t, (i % 2 === 0 ? 0.05 : -0.04) * s, Math.max(2, s * 0.03), guideOn ? '#7ec8ef' : '#d24d72', guideOn ? BLUE : '#9a3354', guideOn ? 1.6 : 1);
        }
      }
      ctx.restore();
    });
    if (wind && focus === 'guide') {
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.2, 0, Math.PI * 2);
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, 'none 沒有', cx, cy - s * 0.34, { align: 'center', size: 12, weight: '700', color: BLUE });
    }

    const ovary = { cx: cx, cy: cy + s * 0.1, rx: s * (wind ? 0.16 : 0.15), ry: s * 0.1 };
    const ovaryPaint = paints('ovary', focus, '#8fce7a', SEPAL_LINE);
    ctx.beginPath();
    ctx.ellipse(ovary.cx, ovary.cy, ovary.rx, ovary.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = ovaryPaint.fill;
    ctx.fill();
    ctx.lineWidth = ovaryPaint.width;
    ctx.strokeStyle = ovaryPaint.stroke;
    ctx.stroke();
    if (!wind) {
      [-0.4, 0.05, 0.42].forEach(t => disk(ctx, ovary.cx + t * ovary.rx * 0.55, ovary.cy, Math.max(2.4, s * 0.028), '#f6ead0', '#b08948', 1));
    }

    const styleTop = cy - s * (wind ? 0.62 : 0.34);
    const stylePaint = paints('style', focus, wind ? '#d7ecc8' : '#b7d7a4', SEPAL_LINE);
    ctx.strokeStyle = stylePaint.stroke;
    ctx.lineWidth = focus === 'style' ? 7 : Math.max(4, s * 0.045);
    ctx.beginPath();
    ctx.moveTo(cx, ovary.cy - ovary.ry);
    ctx.lineTo(cx, styleTop);
    ctx.stroke();

    const anthers = wind
      ? [-1, 1].map(side => ({ x: cx + side * s * 0.62, y: cy + s * 0.28, rx: s * 0.055, ry: s * 0.1 }))
      : angles.map(ang => ({ x: cx + Math.cos(ang + 0.4) * s * 0.24, y: cy + Math.sin(ang + 0.4) * s * 0.2 - s * 0.02, rx: s * 0.045, ry: s * 0.07 }));
    const filament = paints('filament', focus, '#e7f2d4', '#6a8f45');
    anthers.forEach(a => {
      ctx.beginPath();
      ctx.strokeStyle = filament.stroke;
      ctx.lineWidth = focus === 'filament' ? 3.4 : Math.max(1.6, s * 0.018);
      if (wind) {
        ctx.moveTo(cx + (a.x > cx ? ovary.rx : -ovary.rx), ovary.cy);
        ctx.quadraticCurveTo(cx + (a.x - cx) * 0.7, cy + s * 0.02, a.x, a.y);
      } else {
        ctx.moveTo(cx, ovary.cy - ovary.ry * 0.2);
        ctx.lineTo(a.x, a.y);
      }
      ctx.stroke();
    });

    if (wind) {
      ctx.strokeStyle = paints('stigma', focus, '#f0c3d4', PINK_LINE).stroke;
      ctx.lineWidth = focus === 'stigma' ? 2.6 : 1.6;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(cx, styleTop);
        ctx.quadraticCurveTo(cx + i * s * 0.06, styleTop - s * 0.12, cx + i * s * 0.09, styleTop - s * 0.22);
        ctx.stroke();
      }
    }
    const stigma = wind
      ? { cx: cx, cy: styleTop - s * 0.04, rx: s * 0.07, ry: s * 0.045 }
      : { cx: cx, cy: styleTop - s * 0.02, rx: s * 0.07, ry: s * 0.055 };
    const stigmaPaint = paints('stigma', focus, wind ? '#f0c3d4' : '#3f8f55', wind ? PINK_LINE : '#246338');
    ctx.beginPath();
    ctx.ellipse(stigma.cx, stigma.cy, stigma.rx, stigma.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = stigmaPaint.fill;
    ctx.fill();
    ctx.lineWidth = stigmaPaint.width;
    ctx.strokeStyle = stigmaPaint.stroke;
    ctx.stroke();

    const antherPaint = paints('anther', focus, wind ? ANTHER : '#c47a3a', wind ? '#a67c1d' : '#8a4e22');
    anthers.forEach(a => {
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, a.rx, a.ry, wind ? 0.4 : 0.2, 0, Math.PI * 2);
      ctx.fillStyle = antherPaint.fill;
      ctx.fill();
      ctx.lineWidth = antherPaint.width;
      ctx.strokeStyle = antherPaint.stroke;
      ctx.stroke();
      grain(ctx, a.x, a.y - a.ry * 0.15, Math.max(2.4, s * 0.022), !wind);
    });
    if (wind) {
      [[0.78, 0.18], [0.9, 0.05], [0.84, -0.08]].forEach((p, i) => {
        grain(ctx, cx + s * p[0], cy + s * p[1], Math.max(2.2, s * 0.018), false);
        if (i === 0) arrow(ctx, anthers[1].x + anthers[1].rx, anthers[1].y, cx + s * 0.86, cy + s * 0.02, '#c4a04a', 1.6, 8);
      });
    }

    if (opt.hotspots !== false) {
      const inner = wind ? s * 0.24 : s * 0.42;
      angles.forEach(ang => {
        const len = wind ? s * 0.42 : s * 1.02;
        const px = cx + Math.cos(ang) * len * 0.62;
        const py = cy + Math.sin(ang) * len * 0.62;
        const rx = wind ? s * 0.18 : s * 0.36;
        const ry = wind ? s * 0.14 : s * 0.28;
        hot({
          id: 'petal', x: px - rx, y: py - ry, w: rx * 2, h: ry * 2,
          contains: (x, y) => inEllipse(x, y, px, py, rx, ry) && (x - cx) * (x - cx) + (y - cy) * (y - cy) > inner * inner
        });
      });
      hotEllipse('guide', cx, cy, inner, inner);
      hotLine('stalk', cx, cy + s * 0.28, cx, stalkBottom, 14);
      hotEllipse('ovary', ovary.cx, ovary.cy, ovary.rx + 4, ovary.ry + 4);
      anthers.forEach(a => hotLine('filament', cx, ovary.cy, a.x, a.y, Math.max(8, s * 0.05)));
      hotLine('style', cx, ovary.cy - ovary.ry, cx, styleTop, Math.max(10, s * 0.08));
      anthers.forEach(a => hotEllipse('anther', a.x, a.y, a.rx + 7, a.ry + 7));
      hotEllipse('stigma', stigma.cx, wind ? styleTop - s * 0.1 : stigma.cy, wind ? s * 0.28 : stigma.rx + 8, wind ? s * 0.2 : stigma.ry + 8);
    }
  }

  function drawBloom(ctx, w, h, opt) {
    opt = opt || {};
    const wind = opt.mode === 'wind';
    const focus = opt.focus || null;
    const g = flowerGeom(w, h);
    const s = g.s;
    const ovary = { cx: g.cx, cy: g.base - s * 0.2, rx: s * 0.155, ry: s * 0.13 };
    const style = {
      x: g.cx - s * 0.028,
      y: g.base - s * 0.64,
      w: s * 0.056,
      h: s * 0.325
    };
    const stigma = {
      cx: g.cx,
      cy: g.base - s * (wind ? 0.74 : 0.69),
      rx: s * (wind ? 0.07 : 0.055),
      ry: s * (wind ? 0.045 : 0.04)
    };
    const anthers = [-1, 1].map(side => ({
      side: side,
      x: g.cx + side * s * (wind ? 0.48 : 0.2),
      y: g.base - s * (wind ? 0.4 : 0.5),
      rx: s * 0.05,
      ry: s * 0.078
    }));

    if (opt.caption) question(ctx, w, opt.caption);
    else question(ctx, w, wind ? 'Wind-pollinated · longitudinal section  風媒花 · 縱切' : 'Insect-pollinated · longitudinal section  蟲媒花 · 縱切');

    [-1, 1].forEach(side => {
      const petal = paints('petal', focus, wind ? '#e6e1d6' : PINK, wind ? '#a39e92' : PINK_LINE);
      tracePetal(ctx, g, side, wind);
      ctx.fillStyle = petal.fill;
      ctx.fill();
      ctx.lineWidth = petal.width;
      ctx.strokeStyle = petal.stroke;
      ctx.stroke();
    });
    [-1, 1].forEach(side => {
      const sepal = paints('sepal', focus, SEPAL, SEPAL_LINE);
      traceSepal(ctx, g, side, wind);
      ctx.fillStyle = sepal.fill;
      ctx.fill();
      ctx.lineWidth = sepal.width;
      ctx.strokeStyle = sepal.stroke;
      ctx.stroke();
    });

    ctx.strokeStyle = '#6b8f62';
    ctx.lineWidth = Math.max(3, s * 0.02);
    ctx.beginPath();
    ctx.moveTo(g.cx, g.base);
    ctx.lineTo(g.cx, Math.min(h - 6, g.base + s * 0.12));
    ctx.stroke();
    disk(ctx, g.cx, g.base - s * 0.02, s * 0.07, '#c5ddb4', '#6b8f62', 1.5);

    anthers.forEach(a => {
      const fromX = g.cx + a.side * (ovary.rx + s * 0.04);
      const fromY = ovary.cy;
      ctx.beginPath();
      ctx.lineWidth = Math.max(2, s * 0.018);
      ctx.strokeStyle = paints('filament', focus, '#d7e8b8', '#7ea04a').stroke;
      ctx.lineCap = 'round';
      if (wind) {
        ctx.moveTo(fromX, fromY);
        ctx.quadraticCurveTo(g.cx + a.side * s * 0.32, g.base - s * 0.28, a.x, a.y + a.ry);
      } else {
        ctx.moveTo(fromX, fromY);
        ctx.lineTo(a.x, a.y + a.ry);
      }
      ctx.stroke();
    });

    const ovaryPaint = paints('ovary', focus, OVARY, SEPAL_LINE);
    ctx.beginPath();
    ctx.ellipse(ovary.cx, ovary.cy, ovary.rx, ovary.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = ovaryPaint.fill;
    ctx.fill();
    ctx.lineWidth = ovaryPaint.width;
    ctx.strokeStyle = ovaryPaint.stroke;
    ctx.stroke();
    [-0.35, 0.05, 0.38].forEach(t => {
      disk(ctx, ovary.cx + t * ovary.rx * 0.7, ovary.cy, Math.max(3, ovary.ry * 0.28), '#f6ead0', '#b08948', 1);
    });

    const stylePaint = paints('style', focus, '#d5e7bf', SEPAL_LINE);
    roundRect(ctx, style.x, style.y, style.w, style.h, s * 0.02);
    ctx.fillStyle = stylePaint.fill;
    ctx.fill();
    ctx.lineWidth = stylePaint.width;
    ctx.strokeStyle = stylePaint.stroke;
    ctx.stroke();

    if (wind) {
      ctx.strokeStyle = paints('stigma', focus, PINK, PINK_LINE).stroke;
      ctx.lineWidth = focus === 'stigma' ? 2.4 : 1.5;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(stigma.cx, stigma.cy);
        ctx.quadraticCurveTo(stigma.cx + i * s * 0.045, stigma.cy - s * 0.08, stigma.cx + i * s * 0.07, stigma.cy - s * 0.15);
        ctx.stroke();
      }
    }
    const stigmaPaint = paints('stigma', focus, wind ? '#f0c3d4' : '#e789ad', PINK_LINE);
    ctx.beginPath();
    ctx.ellipse(stigma.cx, stigma.cy, stigma.rx, stigma.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = stigmaPaint.fill;
    ctx.fill();
    ctx.lineWidth = stigmaPaint.width;
    ctx.strokeStyle = stigmaPaint.stroke;
    ctx.stroke();

    anthers.forEach(a => {
      const ap = paints('anther', focus, ANTHER, '#a67c1d');
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, a.rx, a.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = ap.fill;
      ctx.fill();
      ctx.lineWidth = ap.width;
      ctx.strokeStyle = ap.stroke;
      ctx.stroke();
    });

    const pollen = opt.pollen || (wind ? 'air' : 'anther');
    if (pollen === 'anther' || pollen === 'air') {
      anthers.forEach(a => {
        grain(ctx, a.x - a.rx * 0.2, a.y, Math.max(3.5, s * 0.028), !wind);
        if (!wind) grain(ctx, a.x + a.rx * 0.45, a.y - a.ry * 0.2, Math.max(3, s * 0.022), true);
      });
    }
    if (pollen === 'air') {
      [[0.62, 0.46], [0.7, 0.38], [0.58, 0.32], [0.74, 0.28]].forEach((p, i) => {
        grain(ctx, g.cx + s * p[0], g.base - s * p[1], Math.max(2.5, s * 0.018), false);
        if (i === 0) arrow(ctx, anthers[1].x + anthers[1].rx, anthers[1].y, g.cx + s * 0.72, g.base - s * 0.3, '#c4a04a', 1.6, 8);
      });
    }
    if (pollen === 'move') {
      const a = anthers[1];
      const x = a.x + (stigma.cx - a.x) * opt.local;
      const y = a.y + (stigma.cy - a.y) * opt.local;
      if (opt.local < 0.92) arrow(ctx, a.x, a.y - a.ry, stigma.cx, stigma.cy - stigma.ry, BLUE, 2.2, 9);
      grain(ctx, x, y, Math.max(4, s * 0.03), true);
    }
    if (pollen === 'stigma' || (pollen === 'move' && opt.local > 0.82)) {
      [-1, 0, 1].forEach(i => grain(ctx, stigma.cx + i * s * 0.04, stigma.cy - stigma.ry - s * 0.02, Math.max(3.5, s * 0.026), true));
    }
    if (opt.tube > 0) {
      const y1 = stigma.cy + stigma.ry;
      const y2 = ovary.cy;
      const y = y1 + (y2 - y1) * opt.tube;
      ctx.strokeStyle = GAMETE;
      ctx.lineWidth = Math.max(2.5, s * 0.02);
      ctx.beginPath();
      ctx.moveTo(g.cx, y1);
      ctx.lineTo(g.cx, y);
      ctx.stroke();
      disk(ctx, g.cx, y, Math.max(3.5, s * 0.02), GAMETE);
      if (opt.tube > 0.25) {
        disk(ctx, g.cx, y1 + (y - y1) * 0.55, 3.2, '#c9b6f0', GAMETE, 1);
        disk(ctx, g.cx, y1 + (y - y1) * 0.78, 3.2, '#c9b6f0', GAMETE, 1);
        text(ctx, 'pollen tube 花粉管', g.cx + s * 0.1, (y1 + y) / 2, { size: 12, weight: '700', color: GAMETE });
      }
    }

    if (opt.hotspots !== false) {
      const petalCy = wind ? g.base - s * 0.2 : g.base - s * 0.48;
      [-1, 1].forEach(side => {
        hotEllipse('petal', g.cx + side * s * (wind ? 0.16 : 0.34), petalCy, s * (wind ? 0.12 : 0.24), s * (wind ? 0.1 : 0.28));
      });
      [-1, 1].forEach(side => {
        hotEllipse('sepal', g.cx + side * s * 0.28, g.base - s * 0.16, s * 0.16, s * 0.12);
      });
      anthers.forEach(a => {
        hotLine('filament', g.cx + a.side * (ovary.rx + s * 0.04), ovary.cy, a.x, a.y, Math.max(10, s * 0.06));
      });
      hotEllipse('ovary', ovary.cx, ovary.cy, ovary.rx, ovary.ry);
      hotEllipse('style', g.cx, style.y + style.h / 2, s * 0.07, style.h / 2);
      anthers.forEach(a => hotEllipse('anther', a.x, a.y, a.rx + 8, a.ry + 8));
      hotEllipse('stigma', stigma.cx, stigma.cy - (wind ? s * 0.06 : 0), wind ? s * 0.2 : stigma.rx + 8, wind ? s * 0.16 : stigma.ry + 8);
    }

    if (g.wide && opt.leaders !== false) {
      const labels = [
        { id: 'sepal', text: 'sepal 萼片', side: 'left', ax: g.cx - s * 0.3, ay: g.base - s * 0.18 },
        { id: 'petal', text: 'petal 花瓣', side: 'left', ax: g.cx - s * (wind ? 0.16 : 0.4), ay: wind ? g.base - s * 0.22 : g.base - s * 0.5 },
        { id: 'filament', text: 'filament 花絲', side: 'left', ax: g.cx - s * (wind ? 0.28 : 0.14), ay: g.base - s * 0.32 },
        { id: 'stigma', text: 'stigma 柱頭', side: 'right', ax: stigma.cx + (wind ? s * 0.12 : stigma.rx), ay: stigma.cy - (wind ? s * 0.08 : 0) },
        { id: 'style', text: 'style 花柱', side: 'right', ax: g.cx + style.w, ay: style.y + style.h * 0.45 },
        { id: 'anther', text: 'anther 花藥', side: 'right', ax: anthers[1].x + anthers[1].rx, ay: anthers[1].y },
        { id: 'ovary', text: 'ovary 子房', side: 'right', ax: ovary.cx + ovary.rx, ay: ovary.cy }
      ].filter(label => !opt.labels || opt.labels.indexOf(label.id) >= 0);
      drawLeaders(ctx, w, labels, focus);
    }
  }

  function drawLeaders(ctx, w, labels, focus) {
    const left = labels.filter(label => label.side === 'left');
    const right = labels.filter(label => label.side === 'right');
    placeColumn(ctx, left, 12, 'left', focus);
    placeColumn(ctx, right, w - 12, 'right', focus);
  }
  function placeColumn(ctx, items, x, align, focus) {
    const rows = items.slice().sort((a, b) => a.ay - b.ay);
    ctx.font = '700 12px ' + FONT;
    let last = 24;
    rows.forEach(item => {
      const y = Math.max(item.ay, last + 18);
      last = y;
      const on = focus === item.id;
      text(ctx, item.text, x, y, { size: 12, weight: '700', color: on ? BLUE : TEAL, align: align });
      const tw = ctx.measureText(item.text).width;
      const x0 = align === 'left' ? x + tw + 5 : x - tw - 5;
      ctx.strokeStyle = on ? BLUE : '#b7cfc6';
      ctx.lineWidth = on ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(item.ax, item.ay);
      ctx.stroke();
      disk(ctx, item.ax, item.ay, on ? 3.4 : 2.2, on ? BLUE : '#9bb8b0');
    });
  }

  function ovuleGeom(w, h) {
    const top = 42;
    const s = Math.min(w * 0.28, (h - top - 24) * 0.42);
    const cx = w * 0.46;
    const cy = top + (h - top) * 0.46;
    return {
      s: s, cx: cx, cy: cy,
      outer: { rx: s * 1.05, ry: s * 1.28 },
      sac: { rx: s * 0.58, ry: s * 0.72 },
      egg: { cx: cx, cy: cy - s * 0.34, r: Math.max(10, s * 0.16) },
      polar: { cx: cx, cy: cy + s * 0.08, r: Math.max(8, s * 0.11) }
    };
  }

  function drawOvule(ctx, w, h, opt) {
    opt = opt || {};
    const focus = opt.focus || null;
    const g = ovuleGeom(w, h);
    const cx = g.cx;
    const cy = g.cy;
    question(ctx, w, opt.caption || 'One ovule · longitudinal section  一個胚珠 · 縱切');

    const wall = paints('integument', focus, '#e6d3a4', '#b08948');
    ctx.beginPath();
    ctx.ellipse(cx, cy, g.outer.rx, g.outer.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = wall.fill;
    ctx.fill();
    ctx.lineWidth = wall.width;
    ctx.strokeStyle = wall.stroke;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy, g.outer.rx * 0.78, g.outer.ry * 0.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = focus === 'integument' ? '#e7f4fb' : '#fbf6ea';
    ctx.fill();

    const sacPaint = paints('sac', focus, '#fffdf6', '#d9c89a');
    ctx.beginPath();
    ctx.ellipse(cx, cy, g.sac.rx, g.sac.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = sacPaint.fill;
    ctx.fill();
    ctx.lineWidth = sacPaint.width;
    ctx.strokeStyle = sacPaint.stroke;
    ctx.stroke();

    const gapW = g.s * 0.16;
    const topY = cy - g.outer.ry;
    ctx.beginPath();
    ctx.moveTo(cx - gapW, topY - 6);
    ctx.lineTo(cx - gapW * 0.45, topY + g.s * 0.22);
    ctx.lineTo(cx + gapW * 0.45, topY + g.s * 0.22);
    ctx.lineTo(cx + gapW, topY - 6);
    ctx.closePath();
    ctx.fillStyle = '#f3f6f2';
    ctx.fill();
    ctx.strokeStyle = focus === 'micropyle' ? BLUE : '#b08948';
    ctx.lineWidth = focus === 'micropyle' ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - gapW, topY);
    ctx.lineTo(cx - gapW * 0.35, topY + g.s * 0.2);
    ctx.moveTo(cx + gapW, topY);
    ctx.lineTo(cx + gapW * 0.35, topY + g.s * 0.2);
    ctx.stroke();

    const eggOn = focus === 'egg' || (opt.fusion === 'egg' && opt.local > 0.62);
    const zygote = opt.fusion === 'egg' ? opt.local > 0.62 : !!opt.zygote;
    disk(ctx, g.egg.cx, g.egg.cy, g.egg.r, eggOn || zygote ? '#d6efff' : '#f4b4c8', eggOn || zygote ? BLUE : PINK_LINE, eggOn || zygote ? 3 : 1.6);
    text(ctx, zygote ? 'zygote 合子' : 'egg 卵', g.egg.cx, g.egg.cy, { align: 'center', size: 11, weight: '700', color: eggOn || zygote ? BLUE : PINK_LINE });

    const polarOn = focus === 'polar' || (opt.fusion === 'polar' && opt.local > 0.62);
    const fused = opt.fusion === 'polar' && opt.local > 0.62;
    if (fused) {
      disk(ctx, g.polar.cx, g.polar.cy, g.polar.r * 1.35, polarOn ? '#d6efff' : '#f3d56a', polarOn ? BLUE : '#a67c1d', polarOn ? 3 : 1.6);
      text(ctx, 'endosperm 胚乳', g.polar.cx, g.polar.cy + g.polar.r * 1.9, { align: 'center', size: 12, weight: '700', color: '#a67c1d' });
    } else {
      [-1, 1].forEach(side => disk(ctx, g.polar.cx + side * g.polar.r * 0.7, g.polar.cy, g.polar.r * 0.55, polarOn ? '#d6efff' : '#f3d56a', polarOn ? BLUE : '#a67c1d', polarOn ? 3 : 1.4));
    }

    if (opt.tube > 0) {
      const yStart = topY - g.s * 0.28;
      const yEnd = g.egg.cy - g.egg.r - 2;
      const y = yStart + (yEnd - yStart) * opt.tube;
      ctx.strokeStyle = GAMETE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, yStart);
      ctx.lineTo(cx, y);
      ctx.stroke();
      disk(ctx, cx, y, 4, GAMETE);
      text(ctx, 'pollen tube 花粉管', cx + g.s * 0.2, (yStart + Math.min(y, topY + 10)) / 2, { size: 12, weight: '700', color: GAMETE });
      if (opt.fusion === 'egg') {
        const gy = yEnd + (g.egg.cy - yEnd) * opt.local;
        if (opt.local < 0.85) disk(ctx, cx, gy, 4.5, '#c9b6f0', GAMETE, 1.2);
      }
      if (opt.fusion === 'polar') {
        const gy = yEnd + (g.polar.cy - yEnd) * opt.local;
        if (opt.local < 0.85) disk(ctx, cx, gy, 4.5, '#c9b6f0', GAMETE, 1.2);
      }
    }

    const funicleTop = cy + g.outer.ry - 2;
    const funicleLen = Math.max(16, Math.min(g.s * 0.34, h - funicleTop - 18));
    const funicleOn = focus === 'funicle';
    ctx.strokeStyle = funicleOn ? BLUE : '#b08948';
    ctx.lineWidth = funicleOn ? 5 : 3.2;
    ctx.beginPath();
    ctx.moveTo(cx, funicleTop);
    ctx.lineTo(cx, funicleTop + funicleLen);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - g.s * 0.42, funicleTop + funicleLen);
    ctx.quadraticCurveTo(cx, funicleTop + funicleLen + g.s * 0.16, cx + g.s * 0.42, funicleTop + funicleLen);
    ctx.strokeStyle = '#7ea04a';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'funicle 珠柄', cx + g.s * 0.16, funicleTop + funicleLen * 0.55, { size: 12, weight: '700', color: funicleOn ? BLUE : '#a67c1d' });

    if (opt.hotspots !== false) {
      hot({
        id: 'integument', x: cx - g.outer.rx, y: cy - g.outer.ry, w: g.outer.rx * 2, h: g.outer.ry * 2,
        contains: (x, y) => inEllipse(x, y, cx, cy, g.outer.rx, g.outer.ry) && !inEllipse(x, y, cx, cy, g.sac.rx, g.sac.ry)
      });
      hotLine('funicle', cx, funicleTop, cx, funicleTop + funicleLen, 12);
      hotEllipse('sac', cx, cy, g.sac.rx, g.sac.ry);
      hotEllipse('micropyle', cx, topY + 4, gapW + 8, g.s * 0.16);
      hotEllipse('egg', g.egg.cx, g.egg.cy, g.egg.r + 6, g.egg.r + 6);
      hotEllipse('polar', g.polar.cx, g.polar.cy, g.polar.r * 1.8, g.polar.r * 1.4);
    }

    if (w >= 560 && opt.hotspots !== false) {
      drawLeaders(ctx, w, [
        { id: 'micropyle', text: 'micropyle 珠孔', side: 'right', ax: cx + gapW, ay: topY + 6 },
        { id: 'egg', text: 'egg cell 卵細胞', side: 'right', ax: g.egg.cx + g.egg.r, ay: g.egg.cy },
        { id: 'polar', text: 'polar nuclei 極核', side: 'right', ax: g.polar.cx + g.polar.r, ay: g.polar.cy },
        { id: 'sac', text: 'embryo sac 胚囊', side: 'right', ax: cx + g.sac.rx, ay: cy + g.sac.ry * 0.55 },
        { id: 'integument', text: 'integument 珠被', side: 'left', ax: cx - g.outer.rx, ay: cy },
        { id: 'funicle', text: 'funicle 珠柄', side: 'left', ax: cx, ay: funicleTop + funicleLen * 0.5 }
      ], focus);
    }
  }

  function drawFruit(ctx, w, h, focus) {
    question(ctx, w, 'After fertilisation  受精之後');
    const top = 32;
    const avail = Math.max(90, h - top - 8);
    const s = Math.max(52, Math.min((w * 0.5 - 20) / 1.3, (avail * 0.5 - 10) / 1.4));
    const cx = w * 0.5;
    const cy = top + avail * 0.54;
    const fruit = { cx: cx, cy: cy, rx: s * 1.25, ry: s * 1.35 };
    const seed = { cx: cx + s * 0.02, cy: cy + s * 0.12, rx: s * 0.68, ry: s * 0.74 };
    const inner = { cx: seed.cx, cy: seed.cy + s * 0.04, rx: seed.rx * 0.74, ry: seed.ry * 0.7 };
    const endo = { cx: inner.cx, cy: inner.cy - inner.ry * 0.42, rx: inner.rx * 0.82, ry: inner.ry * 0.38 };
    const plumule = { cx: inner.cx + inner.rx * 0.28, cy: inner.cy - inner.ry * 0.05, rx: s * 0.08, ry: s * 0.1 };
    const radicle = { cx: inner.cx + inner.rx * 0.22, cy: inner.cy + inner.ry * 0.42, rx: s * 0.06, ry: s * 0.14 };
    const micro = { cx: seed.cx - seed.rx * 0.72, cy: seed.cy + seed.ry * 0.55, r: Math.max(7, s * 0.07) };

    ctx.strokeStyle = '#a89070';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.2, cy - fruit.ry + 4);
    ctx.quadraticCurveTo(cx - s * 0.55, cy - fruit.ry - s * 0.35, cx - s * 0.85, cy - fruit.ry - s * 0.05);
    ctx.moveTo(cx + s * 0.15, cy - fruit.ry + 6);
    ctx.quadraticCurveTo(cx + s * 0.5, cy - fruit.ry - s * 0.2, cx + s * 0.7, cy - fruit.ry + s * 0.15);
    ctx.stroke();
    text(ctx, 'withered 凋謝', cx + s * 0.85, cy - fruit.ry - s * 0.05, { size: 12, color: '#8a7048' });

    ctx.beginPath();
    ctx.ellipse(fruit.cx, fruit.cy, fruit.rx, fruit.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = paints('pericarp', focus, FRUIT, '#a84838').fill;
    ctx.fill();
    ctx.lineWidth = focus === 'pericarp' ? 3.2 : 1.6;
    ctx.strokeStyle = focus === 'pericarp' ? BLUE : '#a84838';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(seed.cx, seed.cy, seed.rx, seed.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = paints('testa', focus, '#f4e2bc', '#b08948').fill;
    ctx.fill();
    ctx.lineWidth = focus === 'testa' ? 3.2 : 1.6;
    ctx.strokeStyle = focus === 'testa' ? BLUE : '#b08948';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(inner.cx, inner.cy, inner.rx, inner.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = paints('cotyledon', focus, '#f0cf8a', '#c4a04a').fill;
    ctx.fill();
    ctx.strokeStyle = focus === 'cotyledon' ? BLUE : '#c4a04a';
    ctx.lineWidth = focus === 'cotyledon' ? 3 : 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(endo.cx, endo.cy, endo.rx, endo.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = paints('endosperm', focus, '#f6e7a8', '#c6a24a').fill;
    ctx.fill();
    ctx.strokeStyle = focus === 'endosperm' ? BLUE : '#c6a24a';
    ctx.lineWidth = focus === 'endosperm' ? 3 : 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(plumule.cx, plumule.cy, plumule.rx, plumule.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = paints('plumule', focus, '#b7d7a4', SEPAL_LINE).fill;
    ctx.fill();
    ctx.strokeStyle = focus === 'plumule' ? BLUE : SEPAL_LINE;
    ctx.lineWidth = focus === 'plumule' ? 3 : 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(radicle.cx, radicle.cy, radicle.rx, radicle.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = paints('radicle', focus, '#e7dcc4', '#a89070').fill;
    ctx.fill();
    ctx.strokeStyle = focus === 'radicle' ? BLUE : '#a89070';
    ctx.lineWidth = focus === 'radicle' ? 3 : 1.3;
    ctx.stroke();

    disk(ctx, micro.cx, micro.cy, micro.r, focus === 'micropyle' ? '#d6efff' : '#f3f6f2', focus === 'micropyle' ? BLUE : '#8a7048', focus === 'micropyle' ? 3 : 1.5);

    hot({
      id: 'pericarp', x: fruit.cx - fruit.rx, y: fruit.cy - fruit.ry, w: fruit.rx * 2, h: fruit.ry * 2,
      contains: (x, y) => inEllipse(x, y, fruit.cx, fruit.cy, fruit.rx, fruit.ry) && !inEllipse(x, y, seed.cx, seed.cy, seed.rx, seed.ry)
    });
    hot({
      id: 'testa', x: seed.cx - seed.rx, y: seed.cy - seed.ry, w: seed.rx * 2, h: seed.ry * 2,
      contains: (x, y) => inEllipse(x, y, seed.cx, seed.cy, seed.rx, seed.ry) && !inEllipse(x, y, inner.cx, inner.cy, inner.rx, inner.ry)
    });
    hotEllipse('cotyledon', inner.cx, inner.cy, inner.rx, inner.ry);
    hotEllipse('endosperm', endo.cx, endo.cy, endo.rx, endo.ry);
    hotEllipse('plumule', plumule.cx, plumule.cy, plumule.rx + 4, plumule.ry + 4);
    hotEllipse('radicle', radicle.cx, radicle.cy, radicle.rx + 4, radicle.ry + 4);
    hotEllipse('micropyle', micro.cx, micro.cy, micro.r + 6, micro.r + 6);

    if (w >= 560) {
      drawLeaders(ctx, w, [
        { id: 'pericarp', text: 'fruit wall 果皮', side: 'left', ax: fruit.cx - fruit.rx + 6, ay: fruit.cy - fruit.ry * 0.2 },
        { id: 'testa', text: 'seed coat 種皮', side: 'left', ax: seed.cx - seed.rx, ay: seed.cy - seed.ry * 0.2 },
        { id: 'micropyle', text: 'micropyle 珠孔', side: 'left', ax: micro.cx, ay: micro.cy },
        { id: 'endosperm', text: 'endosperm 胚乳', side: 'right', ax: endo.cx + endo.rx, ay: endo.cy },
        { id: 'cotyledon', text: 'cotyledon 子葉', side: 'right', ax: inner.cx + inner.rx * 0.2, ay: inner.cy + inner.ry * 0.3 },
        { id: 'plumule', text: 'plumule 胚芽', side: 'right', ax: plumule.cx + plumule.rx, ay: plumule.cy },
        { id: 'radicle', text: 'radicle 胚根', side: 'right', ax: radicle.cx + radicle.rx, ay: radicle.cy }
      ], focus);
    }
  }

  function drawJourney(ctx, w, h, api) {
    const local = localOf(api.t, api.step, 6);
    if (api.step <= 0) {
      drawBloom(ctx, w, h, { mode: 'insect', pollen: 'move', local: local, tube: 0, hotspots: false, labels: ['anther', 'stigma'], caption: '1 · Pollen moves to the stigma  花粉移到柱頭' });
    } else if (api.step === 1) {
      drawBloom(ctx, w, h, { mode: 'insect', pollen: 'stigma', tube: local, hotspots: false, labels: ['stigma', 'style', 'ovary'], caption: '2 · The tube grows down the style  花粉管沿花柱向下' });
    } else if (api.step === 2) {
      drawOvule(ctx, w, h, { tube: local, hotspots: false, caption: '3 · Into the ovule  進入胚珠' });
    } else if (api.step === 3) {
      drawOvule(ctx, w, h, { tube: 1, fusion: 'egg', local: local, hotspots: false, caption: '4 · One male gamete meets the egg  一個雄配子與卵融合' });
    } else if (api.step === 4) {
      drawOvule(ctx, w, h, { tube: 1, fusion: 'polar', local: local, zygote: true, hotspots: false, caption: '5 · The other male gamete meets the polar nuclei  另一個雄配子與極核融合' });
    } else {
      drawFruit(ctx, w, h, api.focus);
    }
  }

  function drawGerm(ctx, w, h, step, local) {
    const captions = [
      '1 · Water enters  水分進入',
      '2 · Food is digested  養料被消化',
      '3 · The radicle grows down  胚根向下生長',
      '4 · The plumule grows up  胚芽向上生長'
    ];
    question(ctx, w, captions[step] || captions[0]);
    if (step === 1) {
      drawGermInside(ctx, w, h, local);
      return;
    }
    const ground = h * 0.7;
    ctx.fillStyle = '#e7d7b8';
    ctx.fillRect(0, ground, w, h - ground);
    ctx.fillStyle = '#d3c09a';
    ctx.fillRect(0, ground, w, 8);
    const cx = w * 0.5;
    const swell = step === 0 ? 1 + local * 0.28 : 1.28;
    const seedW = Math.min(70, w * 0.12) * swell;
    const seedH = seedW * 0.72;
    const seedY = ground - seedH * 0.35;
    ctx.beginPath();
    ctx.ellipse(cx, seedY, seedW, seedH, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#f0ddb4';
    ctx.fill();
    ctx.strokeStyle = '#b08948';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (step > 0 || local > 0.45) {
      ctx.strokeStyle = '#8a7048';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - seedW * 0.2, seedY - seedH * 0.6);
      ctx.lineTo(cx + seedW * 0.15, seedY + seedH * 0.55);
      ctx.stroke();
    }
    if (step === 0) {
      for (let i = 0; i < 4; i++) {
        const y = 48 + ((i * 28 + local * 70) % (ground - 70));
        disk(ctx, cx - 36 + i * 22, y, 4, '#8ec4ea', '#3d7eaa', 1);
      }
      text(ctx, 'micropyle 珠孔', cx + seedW + 8, seedY + seedH * 0.4, { size: 12, weight: '700', color: TEAL });
    }
    let root = 0;
    if (step === 2) root = local;
    if (step >= 3) root = 1;
    if (root > 0) {
      const len = root * Math.min(90, h - ground - 16);
      ctx.strokeStyle = '#e7dcc4';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, seedY + seedH * 0.3);
      ctx.quadraticCurveTo(cx + 8, ground + len * 0.5, cx - 6, ground + len);
      ctx.stroke();
      text(ctx, 'radicle 胚根', cx + 16, ground + Math.max(16, len * 0.6), { size: 12, weight: '700', color: TEAL });
    }
    if (step === 3) {
      const up = 28 + local * Math.min(120, ground - 80);
      ctx.strokeStyle = SEPAL_LINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, seedY - seedH * 0.2);
      ctx.lineTo(cx, seedY - up);
      ctx.stroke();
      const leafY = seedY - up;
      [-1, 1].forEach(side => {
        ctx.beginPath();
        ctx.ellipse(cx + side * 16, leafY, 16, 8, side * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = local > 0.45 ? SEPAL : '#c5ddb4';
        ctx.fill();
        ctx.strokeStyle = SEPAL_LINE;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      });
      text(ctx, 'plumule 胚芽', cx + 28, leafY + 8, { size: 12, weight: '700', color: TEAL });
      text(ctx, local > 0.55 ? 'store used up 養料用完' : 'cotyledon 子葉', cx - seedW - 8, seedY, { align: 'right', size: 12, weight: '700', color: '#a67c1d' });
    }
  }
  function drawGermInside(ctx, w, h, local) {
    const cx = w * 0.48;
    const cy = h * 0.54;
    const rx = Math.min(w * 0.28, h * 0.32);
    const ry = rx * 0.78;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f4e2bc';
    ctx.fill();
    ctx.strokeStyle = '#b08948';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.08, cy, rx * 0.62, ry * 0.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = local > 0.7 ? '#f7f0dc' : '#f0cf8a';
    ctx.fill();
    text(ctx, 'cotyledon 子葉', cx - rx * 0.15, cy - ry * 0.35, { align: 'center', size: 13, weight: '700', color: '#a67c1d' });
    const dots = Math.max(0, Math.round(12 * (1 - local * 0.85)));
    for (let i = 0; i < dots; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      disk(ctx, cx - rx * 0.38 + col * rx * 0.16, cy - ry * 0.05 + row * ry * 0.22, 4, '#d2a64a', '#a67c1d', 1);
    }
    ctx.beginPath();
    ctx.ellipse(cx + rx * 0.38, cy + ry * 0.05, rx * 0.16, ry * 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#d7ecc8';
    ctx.fill();
    ctx.strokeStyle = SEPAL_LINE;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, 'embryo 胚', cx + rx * 0.38, cy + ry * 0.05, { align: 'center', size: 12, weight: '700', color: SEPAL_LINE });
    if (local > 0.35) {
      arrow(ctx, cx - rx * 0.05, cy, cx + rx * 0.18, cy, BLUE, 2.2, 9);
      text(ctx, 'sugars 糖', cx, cy - 16, { align: 'center', size: 13, weight: '700', color: BLUE });
    }
  }

  function card(ctx, x, y, w, h, on) {
    roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = on ? '#eef6fb' : '#fff';
    ctx.fill();
    ctx.strokeStyle = on ? BLUE : '#d5e4dc';
    ctx.lineWidth = on ? 2.6 : 1.5;
    ctx.stroke();
  }
  function miniFlower(ctx, cx, cy, s, kind) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.15, s * 0.55, s * 0.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f7c5d6';
    ctx.fill();
    ctx.strokeStyle = PINK_LINE;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    disk(ctx, cx, cy + s * 0.45, s * 0.22, OVARY, SEPAL_LINE, 1.3);
    const stigmaY = kind === 'high' ? cy - s * 0.85 : kind === 'closed' ? cy - s * 0.15 : cy - s * 0.35;
    if (kind === 'closed') disk(ctx, cx, stigmaY, s * 0.1, SEPAL, SEPAL_LINE, 1.4);
    else disk(ctx, cx, stigmaY, s * 0.12, '#e789ad', PINK_LINE, 1.4);
    ctx.strokeStyle = '#7ea04a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.28);
    ctx.lineTo(cx, stigmaY + s * 0.12);
    ctx.stroke();
    const antherY = kind === 'high' ? cy + s * 0.05 : cy - s * 0.05;
    [-1, 1].forEach(side => disk(ctx, cx + side * s * 0.28, antherY, s * 0.1, ANTHER, '#a67c1d', 1.2));
    return { stigma: { x: cx, y: stigmaY }, anther: { x: cx + s * 0.28, y: antherY } };
  }

  function drawRoutes(ctx, w, h, focus) {
    question(ctx, w, 'Where does the pollen land?  花粉落到哪裡？');
    const gap = 14;
    const x0 = 12;
    const y = 40;
    const cw = (w - x0 * 2 - gap) / 2;
    const ch = h - y - 14;
    [{ id: 'self', title: 'Self 自花' }, { id: 'cross', title: 'Cross 異花' }].forEach((spec, i) => {
      const x = x0 + i * (cw + gap);
      const on = focus === spec.id;
      card(ctx, x, y, cw, ch, on);
      text(ctx, spec.title, x + cw / 2, y + 22, { align: 'center', size: 16, weight: '700', color: on ? BLUE : TEAL });
      hot({ id: spec.id, x: x, y: y, w: cw, h: ch });
      if (spec.id === 'self') {
        const f = miniFlower(ctx, x + cw / 2, y + ch * 0.58, Math.min(cw, ch) * 0.28, 'ready');
        arrow(ctx, f.anther.x, f.anther.y - 8, f.stigma.x + 8, f.stigma.y, BLUE, 2.2, 9);
        text(ctx, 'same flower 同一朵花', x + cw / 2, y + ch - 18, { align: 'center', size: 13, weight: '700', color: TEAL });
      } else {
        const s = Math.min(cw, ch) * 0.18;
        const a = miniFlower(ctx, x + cw * 0.32, y + ch * 0.58, s, 'ready');
        const b = miniFlower(ctx, x + cw * 0.72, y + ch * 0.5, s, 'ready');
        arrow(ctx, a.anther.x, a.anther.y - 6, b.stigma.x - 6, b.stigma.y, BLUE, 2.2, 9);
        text(ctx, 'A 植株A', x + cw * 0.3, y + ch - 16, { align: 'center', size: 12, weight: '700', color: TEAL });
        text(ctx, 'B 植株B', x + cw * 0.74, y + ch - 16, { align: 'center', size: 12, weight: '700', color: TEAL });
      }
    });
  }

  function drawFeatures(ctx, w, h, focus) {
    question(ctx, w, 'What favours cross-pollination?  什麼有利於異花傳粉？');
    const gap = 14;
    const x0 = 12;
    const y = 40;
    const cw = (w - x0 * 2 - gap) / 2;
    const ch = h - y - 14;
    const s = Math.min(cw, ch) * 0.26;
    [{ id: 'time', title: 'Different times 不同時間' }, { id: 'height', title: 'Stigma above 柱頭較高' }].forEach((spec, i) => {
      const x = x0 + i * (cw + gap);
      const on = focus === spec.id;
      card(ctx, x, y, cw, ch, on);
      text(ctx, spec.title, x + cw / 2, y + 22, { align: 'center', size: 15, weight: '700', color: on ? BLUE : TEAL });
      hot({ id: spec.id, x: x, y: y, w: cw, h: ch });
      const cx = x + cw / 2;
      const cy = y + ch * 0.56;
      if (spec.id === 'time') {
        miniFlower(ctx, cx, cy, s, 'closed');
        for (let k = 0; k < 3; k++) disk(ctx, cx + s * 0.28, cy + s * 0.15 + k * 10, 3, POLLEN, '#c4a04a', 1);
        text(ctx, 'anthers ripe · stigma closed', x + cw / 2, y + ch - 28, { align: 'center', size: 12, weight: '700', color: TEAL });
        text(ctx, '花藥已熟 · 柱頭未開', x + cw / 2, y + ch - 12, { align: 'center', size: 12, weight: '700', color: TEAL });
      } else {
        const f = miniFlower(ctx, cx, cy, s, 'high');
        arrow(ctx, f.anther.x, f.anther.y + 8, f.anther.x + 4, cy + s * 0.7, '#c4a04a', 2, 8);
        arrow(ctx, cx + s * 0.4, cy, x + cw - 28, cy - 10, BLUE, 2, 8);
        text(ctx, 'pollen falls past this stigma', x + cw / 2, y + ch - 28, { align: 'center', size: 12, weight: '700', color: TEAL });
        text(ctx, '花粉碰不到這朵花的柱頭', x + cw / 2, y + ch - 12, { align: 'center', size: 12, weight: '700', color: TEAL });
      }
    });
  }

  function drawParent(ctx, x, ground) {
    ctx.strokeStyle = SEPAL_LINE;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.quadraticCurveTo(x + 8, ground - 90, x + 26, ground - 168);
    ctx.stroke();
    [-1, 1].forEach((side, i) => {
      const y = ground - 70 - i * 48;
      ctx.beginPath();
      ctx.ellipse(x + side * 22, y, 26, 10, side * -0.5, 0, Math.PI * 2);
      ctx.fillStyle = SEPAL;
      ctx.fill();
      ctx.strokeStyle = SEPAL_LINE;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });
  }
  function drawWing(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.15, y + s * 0.08);
    ctx.quadraticCurveTo(x + s * 0.7, y - s * 0.7, x + s * 1.35, y - s * 0.15);
    ctx.quadraticCurveTo(x + s * 0.6, y + s * 0.12, x - s * 0.15, y + s * 0.22);
    ctx.closePath();
    ctx.fillStyle = '#d7ecc8';
    ctx.fill();
    ctx.strokeStyle = SEPAL_LINE;
    ctx.lineWidth = 2;
    ctx.stroke();
    disk(ctx, x - s * 0.05, y + s * 0.14, s * 0.14, '#f4e2bc', '#b08948', 1.4);
  }
  function drawBur(ctx, x, y, s) {
    disk(ctx, x, y, s * 0.28, '#c4a46a', '#8a7048', 2);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const x1 = x + Math.cos(a) * s * 0.28;
      const y1 = y + Math.sin(a) * s * 0.28;
      ctx.strokeStyle = '#6b4e2e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(a) * s * 0.16, y1 + Math.sin(a) * s * 0.16);
      ctx.stroke();
    }
  }
  function drawBerry(ctx, x, y, s) {
    disk(ctx, x, y, s * 0.32, '#e2554a', '#a83830', 2);
    disk(ctx, x, y, s * 0.1, '#f4e2bc', '#b08948', 1.5);
  }
  function drawPod(ctx, x, y, s, open) {
    ctx.strokeStyle = '#a89070';
    ctx.lineWidth = Math.max(6, s * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.quadraticCurveTo(x - s * (open ? 0.7 : 0.2), y, x - s * (open ? 0.45 : 0.12), y - s * 0.45);
    ctx.moveTo(x, y + s * 0.35);
    ctx.quadraticCurveTo(x + s * (open ? 0.7 : 0.2), y, x + s * (open ? 0.45 : 0.12), y - s * 0.45);
    ctx.stroke();
  }
  function drawSeedling(ctx, x, ground) {
    ctx.strokeStyle = SEPAL_LINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.lineTo(x, ground - 36);
    ctx.stroke();
    [-1, 1].forEach(side => {
      ctx.beginPath();
      ctx.ellipse(x + side * 12, ground - 28, 12, 6, side * -0.5, 0, Math.PI * 2);
      ctx.fillStyle = SEPAL;
      ctx.fill();
    });
    text(ctx, 'seedling 幼苗', x, ground - 50, { align: 'center', size: 12, weight: '700', color: TEAL });
  }
  function ease(t) { return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function drawCloud(ctx, x, y, s) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(x, y, s * 0.28, 0, Math.PI * 2);
    ctx.arc(x + s * 0.28, y + 4, s * 0.22, 0, Math.PI * 2);
    ctx.arc(x - s * 0.24, y + 6, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  function drawDog(ctx, x, y, s, walk) {
    const leg = Math.sin(walk * Math.PI * 6) * 6;
    ctx.fillStyle = '#8a6a4a';
    roundRect(ctx, x, y - s * 0.28, s * 0.9, s * 0.28, 10);
    ctx.fill();
    const hx = x + s * 0.92;
    const hy = y - s * 0.34;
    disk(ctx, hx, hy, s * 0.16, '#8a6a4a');
    ctx.fillStyle = '#8a6a4a';
    ctx.beginPath();
    ctx.moveTo(hx - 10, hy - 8);
    ctx.lineTo(hx - 16, hy - 22);
    ctx.lineTo(hx - 2, hy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx + 4, hy - 8);
    ctx.lineTo(hx + 14, hy - 22);
    ctx.lineTo(hx + 12, hy - 6);
    ctx.closePath();
    ctx.fill();
    disk(ctx, hx + 10, hy + 2, 4, '#3b2a1c');
    ctx.strokeStyle = '#6b4e2e';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 10, y);
    ctx.lineTo(x + 10, y + 16 + leg);
    ctx.moveTo(x + s * 0.7, y);
    ctx.lineTo(x + s * 0.7, y + 16 - leg);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.18);
    ctx.quadraticCurveTo(x - 16, y - s * 0.3, x - 8, y - 4);
    ctx.stroke();
  }
  function drawTree(ctx, x, ground) {
    ctx.fillStyle = '#8a7048';
    ctx.fillRect(x - 8, ground - 110, 16, 110);
    disk(ctx, x, ground - 128, 46, '#3d8a50');
    disk(ctx, x - 28, ground - 110, 28, '#2f7a4e');
    disk(ctx, x + 26, ground - 108, 30, '#4ea35a');
    text(ctx, 'tree 樹', x, ground + 14, { align: 'center', size: 12, weight: '700', color: TEAL });
  }
  function drawPoop(ctx, x, y, s, seed) {
    ctx.fillStyle = '#6b5344';
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.38, s * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - s * 0.12, y - s * 0.12, s * 0.2, s * 0.16, -0.4, 0, Math.PI * 2);
    ctx.fill();
    if (seed) disk(ctx, x, y, 7, '#f4e2bc', '#b08948', 1.4);
  }
  function drawBird(ctx, x, y, s, flap) {
    ctx.fillStyle = '#5a6570';
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.28, s * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    disk(ctx, x + s * 0.28, y - 2, s * 0.12, '#5a6570');
    ctx.fillStyle = '#e2b143';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.38, y);
    ctx.lineTo(x + s * 0.52, y + 3);
    ctx.lineTo(x + s * 0.38, y + 6);
    ctx.fill();
    ctx.strokeStyle = '#3d4a52';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - s * 0.05, y - s * (0.28 + flap * 0.2), x - s * 0.4, y - s * 0.05);
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + s * 0.02, y + s * (0.18 + flap * 0.12), x - s * 0.22, y + s * 0.22);
    ctx.stroke();
  }
  function drawSeedlingGrow(ctx, x, ground, t) {
    if (t <= 0) return;
    const hgt = 10 + t * 36;
    ctx.strokeStyle = SEPAL_LINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.lineTo(x, ground - hgt);
    ctx.stroke();
    if (t > 0.35) {
      const a = Math.min(1, (t - 0.35) / 0.65);
      [-1, 1].forEach(side => {
        ctx.beginPath();
        ctx.ellipse(x + side * 12 * a, ground - hgt + 8, 12 * a, 6 * a, side * -0.5, 0, Math.PI * 2);
        ctx.fillStyle = SEPAL;
        ctx.fill();
      });
    }
    if (t > 0.7) text(ctx, 'seedling 幼苗', x, ground - hgt - 14, { align: 'center', size: 12, weight: '700', color: TEAL });
  }
  function drawDispersal(ctx, w, h, api) {
    const step = api.step || 0;
    const t = localOf(api.t || 0, step, 4);
    const captions = [
      'Wind carries the winged fruit away  風把有翅的果實吹走',
      'Hooks catch on fur and travel  鉤住毛皮，被帶走',
      'Bird drops faeces with the seed  鳥從空中排出帶種子的糞便',
      'The dry pod splits and throws one seed  乾果莢裂開，彈出一粒種子'
    ];
    question(ctx, w, captions[step] || captions[0]);
    const ground = h - 28;
    ctx.fillStyle = '#e7f0e4';
    ctx.fillRect(0, 32, w, ground - 32);
    ctx.fillStyle = '#d9c39a';
    ctx.fillRect(0, ground, w, h - ground);
    ctx.strokeStyle = '#c4a46a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, ground);
    ctx.lineTo(w, ground);
    ctx.stroke();
    const parentX = Math.min(88, w * 0.16);
    drawParent(ctx, parentX, ground);
    text(ctx, 'parent 親本', parentX + 8, ground + 14, { size: 12, weight: '700', color: TEAL });
    const fruit0 = { x: parentX + 54, y: ground - 150 };
    const far = w - 86;
    const s = Math.min(58, h * 0.18);
    const tip = { x: parentX + 26, y: ground - 168 };

    if (step === 0) {
      drawCloud(ctx, w * 0.42 + t * 40, 58, 70);
      drawCloud(ctx, w * 0.62 + t * 30, 78, 54);
      const fly = ease(clamp(t / 0.62, 0, 1));
      const landX = far;
      const landY = ground - 16;
      if (t < 0.78) {
        const x = lerp(fruit0.x, landX, fly);
        const y = lerp(fruit0.y, landY, fly) - Math.sin(fly * Math.PI) * 78;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(fly * 3.4);
        drawWing(ctx, 0, 0, s);
        ctx.restore();
        if (t < 0.62) text(ctx, 'wind 風', x - 28, y - 28, { size: 13, weight: '700', color: BLUE });
        else text(ctx, 'lands 落地', landX, landY - 28, { align: 'center', size: 13, weight: '700', color: TEAL });
      }
      drawSeedlingGrow(ctx, far, ground, clamp((t - 0.78) / 0.22, 0, 1));
    } else if (step === 1) {
      const treeX = far;
      drawTree(ctx, treeX, ground);
      const pick = 0.18;
      const arrive = 0.72;
      const walk = ease(clamp((t - 0.02) / 0.7, 0, 1));
      const mx = lerp(parentX - 36, treeX - 70, walk);
      const my = ground - 28;
      drawDog(ctx, mx, my, 70, walk);
      text(ctx, 'dog 狗', mx + 28, my - 52, { size: 12, weight: '700', color: TEAL });
      if (t < pick) {
        drawBur(ctx, fruit0.x, fruit0.y + 36, s * 0.85);
      } else if (t < arrive) {
        drawBur(ctx, mx + 38, my - 6, s * 0.7);
        text(ctx, 'one seed 一粒種子', mx + 38, my + 26, { align: 'center', size: 12, weight: '700', color: TEAL });
      } else if (t < 0.82) {
        drawBur(ctx, treeX + 18, ground - 14, s * 0.7);
        text(ctx, 'released 放下', treeX + 18, ground - 36, { align: 'center', size: 12, weight: '700', color: TEAL });
      }
      drawSeedlingGrow(ctx, treeX + 18, ground, clamp((t - 0.82) / 0.18, 0, 1));
    } else if (step === 2) {
      const eat = clamp(t / 0.2, 0, 1);
      const fly = ease(clamp((t - 0.18) / 0.4, 0, 1));
      const bx = lerp(fruit0.x + 36, far - 10, fly);
      const by = lerp(fruit0.y - 8, 62, Math.min(1, fly * 1.15));
      if (eat < 1) {
        drawBerry(ctx, fruit0.x, fruit0.y + 8, s * (1 - eat));
        drawBird(ctx, fruit0.x + 36, fruit0.y - 8, 54, eat);
        text(ctx, 'eats 吃下', fruit0.x + 48, fruit0.y - 40, { size: 12, weight: '700', color: TEAL });
      } else {
        drawBird(ctx, bx, by, 54, Math.sin(t * 16));
      }
      const dropStart = 0.48;
      if (t > dropStart && t < 0.82) {
        const fall = ease(clamp((t - dropStart) / 0.32, 0, 1));
        const px = lerp(bx, far, 0.15 + fall * 0.1);
        const py = lerp(by + 14, ground - 12, fall);
        drawPoop(ctx, px, py, 34, true);
        if (fall < 1) text(ctx, 'faeces 糞便', px + 28, py, { size: 12, weight: '700', color: '#6b5344' });
        else text(ctx, 'seed inside 種子在糞便裡', far, ground - 28, { align: 'center', size: 12, weight: '700', color: '#6b5344' });
      }
      drawSeedlingGrow(ctx, far, ground, clamp((t - 0.82) / 0.18, 0, 1));
    } else {
      const split = ease(clamp(t / 0.28, 0, 1));
      drawPod(ctx, tip.x, tip.y, s * 0.95, split);
      text(ctx, 'pod 果莢', tip.x + 36, tip.y - 16, { size: 12, weight: '700', color: TEAL });
      const fly = ease(clamp((t - 0.22) / 0.52, 0, 1));
      const sx = lerp(tip.x + 10, far, fly);
      const sy = tip.y + 10 - Math.sin(fly * Math.PI) * 64 + fly * (ground - 14 - tip.y);
      if (t < 0.8) {
        disk(ctx, sx, Math.min(ground - 8, sy), 7, '#6f8f45', SEPAL_LINE, 1);
        if (fly > 0.12 && fly < 0.92) arrow(ctx, tip.x + 12, tip.y + 8, sx - 8, sy, 'rgba(23,110,170,0.5)', 1.5, 6);
        if (t > 0.3) text(ctx, 'one seed 一粒種子', sx + 16, sy - 10, { size: 12, weight: '700', color: BLUE });
      }
      drawSeedlingGrow(ctx, far, ground, clamp((t - 0.8) / 0.2, 0, 1));
    }
  }

  function soilBand(ctx, w, h) {
    const ground = h - 22;
    ctx.fillStyle = '#efe2c8';
    ctx.fillRect(0, ground, w, 22);
    return ground;
  }
  function leafy(ctx, x, ground, hgt, leaf) {
    ctx.strokeStyle = SEPAL_LINE;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.lineTo(x, ground - hgt);
    ctx.stroke();
    [-1, 1].forEach(side => {
      ctx.beginPath();
      ctx.ellipse(x + side * 16, ground - hgt * 0.48, 18, 8, side * -0.55, 0, Math.PI * 2);
      ctx.fillStyle = leaf || SEPAL;
      ctx.fill();
      ctx.strokeStyle = SEPAL_LINE;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    });
  }
  function drawVeg(ctx, w, h, api) {
    const n = 7;
    const step = api.step || 0;
    const local = localOf(api.t || 0, step, n);
    const captions = [
      'Dormant storage organ  休眠的貯存器官',
      'New aerial shoots  新的地上枝條',
      'Adventitious roots  不定根',
      'New plants · true roots later  新植株，真根稍後形成',
      'Starch hydrolyzed  澱粉被水解',
      'Dry mass increases  乾質量增加',
      'Food moves in  養料運入'
    ];
    question(ctx, w, captions[step] || captions[0]);
    const topSafe = 38;
    const ground = Math.max(topSafe + 92, Math.min(h * 0.54, h - 125));
    ctx.fillStyle = '#e7f0e4';
    ctx.fillRect(0, 28, w, Math.max(0, ground - 28));
    ctx.fillStyle = '#efe2c8';
    ctx.fillRect(0, ground, w, h - ground);
    ctx.strokeStyle = '#c4a46a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, ground);
    ctx.lineTo(w, ground);
    ctx.stroke();
    const compact = w < 420;
    const fs = compact ? 11 : 12;
    const cx = w * (compact ? 0.34 : 0.38);
    const dry = step === 4 ? local : step > 4 ? 1 : 0;
    const scaleX = Math.min(1, w / 460);
    const ow = Math.max(24, 64 * scaleX) * (1 - dry * 0.58);
    const oh = Math.max(12, 28 * scaleX) * (1 - dry * 0.5);
    const oy = ground + Math.min(48, (h - ground) * 0.42);
    function pillLabel(str, x, y, opts) {
      const o = opts || {};
      const size = o.size || fs;
      const align = o.align || 'left';
      ctx.save();
      ctx.font = '700 ' + size + 'px ' + FONT;
      const tw = ctx.measureText(str).width;
      const padX = 6;
      const boxH = size + 8;
      let bx = align === 'center' ? x - tw / 2 - padX : (align === 'right' ? x - tw - padX : x - padX);
      bx = clamp(bx, 6, Math.max(6, w - tw - padX * 2 - 6));
      const by = clamp(y - boxH / 2, topSafe, h - boxH - 4);
      roundRect(ctx, bx, by, tw + padX * 2, boxH, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fill();
      text(ctx, str, bx + padX, by + boxH / 2, { align: 'left', size: size, weight: '700', color: o.color || TEAL });
      ctx.restore();
    }
    ctx.beginPath();
    ctx.ellipse(cx, oy, Math.max(16, ow), Math.max(10, oh), 0, 0, Math.PI * 2);
    ctx.fillStyle = dry > 0.45 ? '#cbb48a' : '#e2b15a';
    ctx.fill();
    ctx.strokeStyle = '#8a7048';
    ctx.lineWidth = 2;
    ctx.stroke();
    pillLabel('storage organ 貯存器官', cx, Math.min(h - 14, oy + Math.max(10, oh) + 22), { align: 'center', color: TEAL });
    if (step === 0) {
      const deadH = Math.min(58, ground - topSafe - 24);
      ctx.strokeStyle = '#8a7048';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, ground);
      ctx.lineTo(cx - 10, ground - deadH);
      ctx.moveTo(cx - 10, ground - deadH);
      ctx.lineTo(cx - 26, ground - deadH - 14);
      ctx.stroke();
      pillLabel('aerial part dies 地上部分死亡', cx + 16, ground - deadH * 0.65, { color: '#8a7048' });
      pillLabel('dormant 休眠', cx - ow - 8, oy, { align: 'right', color: TEAL });
      disk(ctx, cx + ow * 0.35, oy - 5, 5, '#8fce7a', SEPAL_LINE, 1.2);
      pillLabel('bud 芽', cx + ow + 10, oy - 8, { color: TEAL });
    }
    const shoot = step === 0 ? 0 : step === 1 ? Math.max(0.15, local) : 1;
    if (shoot > 0) {
      const maxTall = Math.max(54, ground - topSafe - 26);
      const tall = Math.min(maxTall, (step >= 5 ? 108 : step >= 3 ? 88 : 60)) * shoot;
      const baseStemY = oy - Math.max(10, oh) * 0.78;
      // Underground stem connecting storage organ bud to ground
      ctx.strokeStyle = '#6c8c58';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, baseStemY);
      ctx.lineTo(cx, ground);
      ctx.stroke();
      // Aerial green shoot rising from ground
      ctx.strokeStyle = SEPAL_LINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, ground);
      ctx.lineTo(cx, ground - tall);
      ctx.stroke();
      const leaves = step >= 5 ? 3 : step >= 3 ? 2 : 1;
      for (let i = 0; i < leaves; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const ly = ground - tall * (0.45 + i * 0.18);
        ctx.beginPath();
        ctx.ellipse(cx + side * 16, ly, 18, 7, side * -0.6, 0, Math.PI * 2);
        ctx.fillStyle = SEPAL;
        ctx.fill();
        ctx.strokeStyle = SEPAL_LINE;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      const shootLabelY = Math.max(topSafe + 10, ground - tall - 10);
      if (step === 1) pillLabel('new aerial shoot 新的地上枝條', cx + 22, shootLabelY, { color: TEAL });
      if (step >= 3 && step < 5) pillLabel('new plant 新植株', cx + 22, shootLabelY, { color: TEAL });
      if (step >= 5) pillLabel('green leaves 綠葉', cx + 22, shootLabelY, { color: TEAL });
    }
    if (step >= 2) {
      ctx.strokeStyle = '#a89070';
      ctx.lineWidth = 2;
      [-18, 0, 16].forEach((dx, i) => {
        ctx.beginPath();
        ctx.moveTo(cx + dx * 0.3, oy + 4);
        ctx.quadraticCurveTo(cx + dx, oy + 16, cx + dx, oy + 24 + i * 3);
        ctx.stroke();
      });
      if (step === 2) pillLabel('adventitious roots 不定根', cx + ow + 10, oy + 4, { color: TEAL });
    }
    if (step >= 3) {
      ctx.strokeStyle = '#6b4e2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, ground + 4);
      ctx.lineTo(cx - 24, ground + 32);
      ctx.moveTo(cx, ground + 4);
      ctx.lineTo(cx + 22, ground + 30);
      ctx.stroke();
      if (step === 3) pillLabel('true roots later 真根稍後形成', cx + 32, ground + 22, { color: '#6b4e2e' });
    }
    if (step === 4) pillLabel('starch hydrolyzed 澱粉被水解', cx + ow + 10, ground - 16, { color: BLUE });
    if (step >= 5) {
      const leaf = { x: cx + 22, y: ground - Math.min(72, ground - topSafe - 34) };
      const neck = { x: cx + 8, y: ground + 8 };
      const dest = { x: Math.min(w - 58, cx + Math.max(66, 78 * scaleX)), y: oy };
      const path = [leaf, { x: cx, y: ground - 34 }, neck, dest];
      const flow = step === 5 ? local : Math.min(1, 0.35 + local);
      const grow = step === 5 ? local * 0.22 : local;
      ctx.strokeStyle = '#c4a46a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + 18, oy);
      ctx.lineTo(dest.x - 8, dest.y);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const u = clamp(flow - i * 0.16, 0, 1);
        if (u <= 0.02) continue;
        const p = pointOn(path, u);
        disk(ctx, p.x, p.y, 4.2, '#e2b143', '#a67c1d', 1);
      }
      if (grow > 0.04) {
        ctx.beginPath();
        ctx.ellipse(dest.x, dest.y, 26 * grow, 14 * grow, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#e2b15a';
        ctx.fill();
        ctx.strokeStyle = '#8a7048';
        ctx.lineWidth = 2;
        ctx.stroke();
        if (step === 6) pillLabel('new 新', dest.x, dest.y - 24, { align: 'center', color: TEAL });
      }
    }
  }
  function pointOn(pts, u) {
    const n = pts.length - 1;
    const t = clamp(u, 0, 1) * n;
    const i = Math.min(n - 1, Math.floor(t));
    const f = t - i;
    return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f };
  }
  function windGrain(ctx, from, to, local, time) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    ctx.save();
    ctx.strokeStyle = 'rgba(90,140,170,0.55)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const u = (time * 0.45 + i * 0.2) % 1;
      const x = from.x + dx * u;
      const y = from.y + dy * u - Math.sin(u * Math.PI) * 16;
      ctx.beginPath();
      ctx.moveTo(x - 18, y + 3);
      ctx.lineTo(x + 10, y - 2);
      ctx.stroke();
    }
    ctx.restore();
    const lift = Math.sin(clamp(local, 0, 1) * Math.PI) * 20;
    grain(ctx, from.x + dx * local, from.y + dy * local - lift, 5, true);
    text(ctx, 'wind 風', from.x + dx * 0.45, from.y + dy * 0.45 - lift - 14, { align: 'center', size: 12, weight: '700', color: BLUE });
  }
  function drawSelfCycle(ctx, w, h, api) {
    const step = api.step || 0;
    const local = localOf(api.t || 0, step, 4);
    const captions = [
      'One plant flowers  一株植物開花',
      'Pollen stays on this plant  花粉留在這株',
      'A seed forms  形成種子',
      'The new plant flowers  新植株再開花'
    ];
    question(ctx, w, captions[step]);
    const ground = soilBand(ctx, w, h);
    const x = w * 0.32;
    leafy(ctx, x, ground, Math.min(120, h * 0.38));
    const flower = miniFlower(ctx, x, ground - Math.min(150, h * 0.5), Math.min(46, h * 0.14), 'ready');
    text(ctx, 'same plant 同一株', x, ground - 8, { align: 'center', size: 12, weight: '700', color: TEAL });
    if (step === 1) windGrain(ctx, flower.anther, flower.stigma, local, api.time || 0);
    if (step === 2) {
      disk(ctx, x, flower.stigma.y + 10, 8 + local * 10, FRUIT, '#a84838', 1.6);
      text(ctx, 'fruit 果實', x + 36, flower.stigma.y, { size: 12, weight: '700', color: TEAL });
    }
    if (step === 3) {
      const nx = w * 0.72;
      leafy(ctx, nx, ground, Math.min(100, h * 0.32) * Math.max(0.35, local));
      if (local > 0.45) miniFlower(ctx, nx, ground - Math.min(130, h * 0.42), 28, 'ready');
      ctx.strokeStyle = BLUE;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(nx - 20, ground - Math.min(140, h * 0.48));
      ctx.quadraticCurveTo(w * 0.5, 48, x + 24, ground - Math.min(150, h * 0.52));
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, 'again 再一次', w * 0.52, 40, { align: 'center', size: 13, weight: '700', color: BLUE });
    }
  }
  function drawCrossCycle(ctx, w, h, api) {
    const step = api.step || 0;
    const local = localOf(api.t || 0, step, 4);
    const captions = [
      'Two plants of one species  同種的兩株',
      'Pollen goes to the other plant  花粉到另一株',
      'Seeds form on plant B  種子在植株 B 形成',
      'A more varied plant flowers  變異較多的植株再開花'
    ];
    question(ctx, w, captions[step]);
    const ground = soilBand(ctx, w, h);
    const ax = w * 0.24;
    const bx = w * 0.55;
    leafy(ctx, ax, ground, Math.min(110, h * 0.34));
    leafy(ctx, bx, ground, Math.min(110, h * 0.34), '#9dcaa0');
    const fa = miniFlower(ctx, ax, ground - Math.min(140, h * 0.46), Math.min(36, h * 0.11), 'ready');
    const fb = miniFlower(ctx, bx, ground - Math.min(140, h * 0.46), Math.min(36, h * 0.11), 'ready');
    text(ctx, 'A', ax, ground - 8, { align: 'center', size: 13, weight: '700', color: TEAL });
    text(ctx, 'B', bx, ground - 8, { align: 'center', size: 13, weight: '700', color: TEAL });
    if (step === 1) windGrain(ctx, fa.anther, fb.stigma, local, api.time || 0);
    if (step === 2) {
      disk(ctx, bx, fb.stigma.y + 8, 8 + local * 8, FRUIT, '#a84838', 1.5);
      text(ctx, 'fruit 果實', bx + 34, fb.stigma.y, { size: 12, weight: '700', color: TEAL });
    }
    if (step === 3) {
      const nx = Math.min(w - 48, w * 0.82);
      leafy(ctx, nx, ground, Math.min(96, h * 0.3) * Math.max(0.4, local), '#7fbf9a');
      if (local > 0.5) miniFlower(ctx, nx, ground - Math.min(124, h * 0.4), 26, 'ready');
      arrow(ctx, bx + 20, ground - Math.min(120, h * 0.4), nx - 16, ground - Math.min(110, h * 0.36), BLUE, 1.8, 8);
      text(ctx, 'variation 變異', nx, 42, { align: 'center', size: 13, weight: '700', color: BLUE });
    }
  }

  function drawTubes(ctx, w, h, api) {
    const day = Math.round((api.t || 0) * 3);
    question(ctx, w, 'Day ' + day + ' / 3    第 ' + day + ' / 3 天');
    const specs = [
      { id: 'all', en: 'Complete 齊全', temp: '25°C', dry: false, oil: false, radicle: true, count: '9 / 10' },
      { id: 'dry', en: 'No water 沒有水', temp: '25°C', dry: true, oil: false, radicle: false, count: '0 / 10' },
      { id: 'oil', en: 'No oxygen 沒有氧', temp: '25°C', dry: false, oil: true, radicle: false, count: '0 / 10' },
      { id: 'cold', en: 'Cold 低溫', temp: '4°C', dry: false, oil: false, radicle: false, count: '0 / 10' }
    ];
    const n = specs.length;
    const gap = 12;
    const side = 16;
    const tw = Math.min(108, (w - side * 2 - gap * (n - 1)) / n);
    const total = n * tw + (n - 1) * gap;
    const x0 = (w - total) / 2;
    const top = 42;
    const th = Math.max(120, Math.min(h - 96, 250));
    specs.forEach((spec, i) => {
      const x = x0 + i * (tw + gap);
      const on = api.focus === spec.id;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, top + th - 12);
      ctx.quadraticCurveTo(x, top + th, x + 12, top + th);
      ctx.lineTo(x + tw - 12, top + th);
      ctx.quadraticCurveTo(x + tw, top + th, x + tw, top + th - 12);
      ctx.lineTo(x + tw, top);
      ctx.strokeStyle = on ? BLUE : '#8aa4b5';
      ctx.lineWidth = on ? 3 : 2;
      ctx.stroke();
      const cotY = top + th - 40;
      if (spec.oil) {
        ctx.fillStyle = 'rgba(90,150,210,0.28)';
        ctx.fillRect(x + 3, cotY - 36, tw - 6, 46);
        ctx.fillStyle = 'rgba(230,190,70,0.9)';
        ctx.fillRect(x + 3, cotY - 42, tw - 6, 8);
        text(ctx, 'oil 油', x + tw / 2, cotY - 48, { align: 'center', size: 11, weight: '700', color: '#a67c1d' });
      }
      roundRect(ctx, x + 4, cotY, tw - 8, 26, 4);
      ctx.fillStyle = spec.dry ? '#f6f1e4' : '#d9c7a2';
      ctx.fill();
      const seedY = spec.oil ? cotY - 14 : cotY + 8;
      for (let k = 0; k < 4; k++) {
        disk(ctx, x + tw * 0.32 + (k % 2) * tw * 0.32, seedY + Math.floor(k / 2) * 11, 4.2, '#6f8f45', '#3e5a28', 1);
      }
      if (spec.radicle && api.t > 0.28) {
        const len = clamp((api.t - 0.28) / 0.72, 0, 1) * 32;
        ctx.strokeStyle = '#f7f4ee';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + tw * 0.48, seedY);
        ctx.lineTo(x + tw * 0.48, seedY + len);
        ctx.stroke();
      }
      text(ctx, spec.temp, x + tw / 2, top + 16, { align: 'center', size: 13, weight: '700', color: on ? BLUE : TEAL });
      text(ctx, spec.en, x + tw / 2, top + th + 16, { align: 'center', size: 12, weight: '700', color: on ? BLUE : INK });
      if (api.t > 0.82) text(ctx, spec.count, x + tw / 2, top + th + 34, { align: 'center', size: 13, weight: '700', color: INK });
      hot({ id: spec.id, x: x, y: top, w: tw, h: th });
    });
  }

  const CURVE = [[0, 2], [5, 8], [10, 24], [15, 50], [20, 76], [25, 90], [30, 86], [35, 58], [40, 26], [45, 6], [50, 1]];
  function drawGraph(ctx, w, h, focus) {
    question(ctx, w, 'Germination and temperature  萌發與溫度');
    const plot = { x: 54, y: 42, w: Math.max(80, w - 78), h: Math.max(80, h - 86) };
    ctx.strokeStyle = '#d5e4dc';
    ctx.lineWidth = 1;
    [0, 50, 100].forEach(pct => {
      const y = plot.y + plot.h - (pct / 100) * plot.h;
      ctx.beginPath();
      ctx.moveTo(plot.x, y);
      ctx.lineTo(plot.x + plot.w, y);
      ctx.stroke();
      text(ctx, String(pct), plot.x - 8, y, { align: 'right', size: 12, color: TEAL });
    });
    [0, 25, 50].forEach(temp => {
      const x = plot.x + (temp / 50) * plot.w;
      text(ctx, String(temp), x, plot.y + plot.h + 16, { align: 'center', size: 12, color: TEAL });
    });
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(plot.x, plot.y);
    ctx.lineTo(plot.x, plot.y + plot.h);
    ctx.lineTo(plot.x + plot.w, plot.y + plot.h);
    ctx.stroke();
    ctx.save();
    ctx.translate(16, plot.y + plot.h / 2);
    ctx.rotate(-Math.PI / 2);
    text(ctx, 'Germination %  萌發 %', 0, 0, { align: 'center', size: 12, weight: '700', color: TEAL });
    ctx.restore();
    text(ctx, 'Temperature °C 溫度', plot.x + plot.w / 2, h - 12, { align: 'center', size: 12, weight: '700', color: TEAL });
    ctx.beginPath();
    CURVE.forEach((pt, i) => {
      const x = plot.x + (pt[0] / 50) * plot.w;
      const y = plot.y + plot.h - (pt[1] / 100) * plot.h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    [[5, 8, 't5'], [25, 90, 't25'], [45, 6, 't45']].forEach(pt => {
      const x = plot.x + (pt[0] / 50) * plot.w;
      const y = plot.y + plot.h - (pt[1] / 100) * plot.h;
      const on = focus === pt[2];
      disk(ctx, x, y, on ? 8 : 5.5, on ? BLUE : '#fff', on ? BLUE : TEAL, 2.4);
      if (on) text(ctx, pt[0] + '°C · ' + pt[1] + '%', x, y - 16, { align: 'center', size: 13, weight: '700', color: BLUE });
      hotEllipse(pt[2], x, y, 16, 16);
    });
  }

  function organ(id, en, zh, placeEn, placeZh, look, fnEn, fnZh) {
    return { id: id, en: en, zh: zh, place: { en: placeEn, zh: placeZh }, appear: look, fn: fnEn, fnZh: fnZh };
  }
  function line(en, zh) { return { en: en, zh: zh }; }

  const INSECT = [
    organ('petal', 'Petal', '花瓣', 'Six large petals spread around the stamens and the carpel.', '六片大花瓣圍著雄蕊和雌蕊。', [line('Brightly coloured, and often scented.', '顏色鮮明，常有香味。')], 'The petals attract insects.', '花瓣吸引昆蟲。'),
    organ('guide', 'Nectar guide', '蜜導', 'On the inner part of the petals, toward the centre.', '在花瓣內側，靠近花的中央。', [line('Dark spots.', '深色斑點。')], 'The spots lead an insect in toward the nectary.', '斑點把昆蟲引向蜜腺。'),
    organ('anther', 'Anther', '花藥', 'At the top of a filament, inside the ring of petals.', '在花絲頂端，位於花瓣環內。', [line('Brown. Each anther has pollen sacs. The pollen is sticky or spiky, and only a small amount is made.', '褐色。每個花藥有花粉囊。花粉有黏性或有刺，數量較少。')], 'The pollen sacs produce pollen grains. The grains carry the male gametes, and they cling to an insect.', '花粉囊產生花粉粒。花粉粒帶著雄配子，並黏在昆蟲身上。'),
    organ('filament', 'Filament', '花絲', 'It rises from the centre and holds the anther among the petals.', '由花的中央伸出，把花藥承托在花瓣之間。', [line('Pale and slender.', '淺色而細。')], 'It supports the anther where a visiting insect brushes against it.', '它支撐花藥，讓來訪的昆蟲碰到花藥。'),
    organ('stigma', 'Stigma', '柱頭', 'At the top of the style, in the centre of the flower.', '在花柱頂端，位於花的中央。', [line('A green knob, with a sticky surface.', '綠色的頭，表面有黏性。')], 'It receives pollen grains.', '柱頭接收花粉粒。'),
    organ('style', 'Style', '花柱', 'In the centre, between the stigma and the ovary.', '在中央，連接柱頭和子房。', [line('A green column.', '綠色的柱。')], 'It supports the stigma. The pollen tube grows down through it.', '花柱支撐柱頭。花粉管沿花柱向下生長。'),
    organ('stalk', 'Flower stalk', '花柄', 'Below the flower.', '在花的下方。', [line('A green stalk.', '綠色的柄。')], 'It attaches the flower to the stem of the plant.', '花柄把花連到植株的莖上。'),
    organ('ovary', 'Ovary', '子房', 'At the base of the flower, where the petals and the stalk meet.', '在花的基部，花瓣和花柄相接的地方。', [line('A green swelling. The ovules are inside it.', '綠色的膨大處，內有胚珠。')], 'It contains one or more ovules. After fertilisation the ovary becomes the fruit.', '子房內有一顆或多顆胚珠。受精後，子房發育成果實。')
  ];
  const WIND = [
    organ('petal', 'Petal', '花瓣', 'Small, around the ovary. The petals do not enclose the anthers or the stigma.', '細小，圍在子房旁。花瓣不包圍花藥和柱頭。', [line('Dull, with no scent and no nectar.', '顏色暗淡，沒有香味，也沒有蜜腺。')], 'A wind-pollinated flower is not pollinated by an insect, so the petals do not attract one.', '風媒花不靠昆蟲傳粉，所以花瓣不用來吸引昆蟲。'),
    organ('guide', 'Nectar guide', '蜜導', 'This flower has no nectar guide.', '這朵花沒有蜜導。', [line('No spots, and no nectar.', '沒有斑點，也沒有花蜜。')], 'Nothing leads an insect inward, because the wind carries the pollen.', '沒有東西把昆蟲引向花內，因為花粉由風帶走。'),
    organ('anther', 'Anther', '花藥', 'Hanging outside the flower.', '懸在花的外面。', [line('A large amount of pollen. The grains are light and smooth.', '花粉數量很多。花粉輕而光滑。')], 'The anther produces pollen grains, which carry the male gametes. The wind blows the light, smooth grains away.', '花藥產生花粉粒，花粉粒帶著雄配子。風把輕而光滑的花粉吹走。'),
    organ('filament', 'Filament', '花絲', 'It holds the anther out of the flower.', '把花藥伸出花外。', [line('Long and thin.', '長而幼。')], 'It supports the anther. The wind shakes the filament, and the pollen falls free.', '花絲支撐花藥。風搖動花絲，花粉就散出。'),
    organ('stigma', 'Stigma', '柱頭', 'Exposed, above the rest of the flower.', '露在花外，高於花的其他部分。', [line('Large and feathery.', '大而呈羽毛狀。')], 'It receives pollen grains from the air. The feathery surface gives a larger chance of catching them.', '柱頭接收空氣中的花粉粒。羽毛狀的表面增加接到花粉的機會。'),
    organ('style', 'Style', '花柱', 'It holds the feathery stigma out of the flower.', '把羽毛狀的柱頭托出花外。', [line('A long, narrow column.', '細長的柱。')], 'It supports the stigma. The pollen tube grows down through it.', '花柱支撐柱頭。花粉管沿花柱向下生長。'),
    organ('stalk', 'Flower stalk', '花柄', 'Below the flower.', '在花的下方。', [line('A green stalk. The wind can shake the whole flower on it.', '綠色的柄。風可以搖動柄上的整朵花。')], 'It attaches the flower to the stem of the plant.', '花柄把花連到植株的莖上。'),
    organ('ovary', 'Ovary', '子房', 'At the base of the flower, below the style.', '在花的基部，花柱的下方。', [line('A green swelling. The ovules are inside it.', '綠色的膨大處，內有胚珠。')], 'It contains one or more ovules. After fertilisation the ovary becomes the fruit.', '子房內有一顆或多顆胚珠。受精後，子房發育成果實。')
  ];
  const OVULE_PARTS = [
    organ('integument', 'Integument', '珠被', 'Around the embryo sac, with the micropyle left at the tip.', '包在胚囊外面，頂端留下珠孔。', [line('One or two protective layers.', '一或兩層保護層。')], 'The integuments protect the embryo sac. After fertilisation they become the testa.', '珠被保護胚囊。受精後，珠被發育為種皮。'),
    organ('micropyle', 'Micropyle', '珠孔', 'The pore at the tip of the integuments.', '珠被頂端的小孔。', [line('A small opening where the integuments do not meet.', '珠被沒有完全合上的小孔。')], 'The pollen tube enters the ovule here. When the seed germinates, water enters here too.', '花粉管從珠孔進入胚珠。種子萌發時，水也從珠孔進入。'),
    organ('sac', 'Embryo sac', '胚囊', 'In the centre of the ovule.', '在胚珠的中央。', [line('A sac containing the egg cell and the polar nuclei.', '囊內有卵細胞和極核。')], 'Fertilisation happens here. It contains the egg cell and the polar nuclei.', '受精在胚囊裡發生。胚囊含有卵細胞和極核。'),
    organ('egg', 'Egg cell', '卵細胞', 'At the micropyle end of the embryo sac.', '在胚囊裡靠近珠孔的一端。', [line('One larger cell.', '一個較大的細胞。')], 'The egg cell is the female gamete. One male gamete fuses with it, and a zygote forms.', '卵細胞是雌配子。一個雄配子與它融合，形成合子。'),
    organ('polar', 'Polar nuclei', '極核', 'In the centre of the embryo sac.', '在胚囊的中央。', [line('Two nuclei.', '兩個核。')], 'The other male gamete fuses with the polar nuclei, and the endosperm forms.', '另一個雄配子與極核融合，形成胚乳。'),
    organ('funicle', 'Funicle', '珠柄', 'From the ovule to the ovary wall.', '由胚珠連到子房壁。', [line('A short stalk.', '短柄。')], 'It attaches the ovule to the ovary wall.', '珠柄把胚珠連在子房壁上。')
  ];

  function fate(id, en, zh, fn, fnZh) { return { id: id, en: en, zh: zh, fn: fn, fnZh: fnZh }; }
  const FATES = [
    fate('pericarp', 'Fruit wall', '果皮', 'The ovary wall has become the fruit wall.', '子房壁變成了果皮。'),
    fate('testa', 'Seed coat', '種皮', 'The integuments have become the seed coat.', '珠被變成了種皮。'),
    fate('micropyle', 'Micropyle', '珠孔', 'The pore is still on the seed. Water enters here when the seed germinates, and the radicle later grows out near it.', '這個小孔仍留在種子上。萌發時水從這裡進入，胚根其後在附近長出。'),
    fate('endosperm', 'Endosperm', '胚乳', 'The endosperm formed when a male gamete fused with the polar nuclei. It stores food. In this seed much of that food has moved into the cotyledons.', '一個雄配子與極核融合後形成胚乳。胚乳貯存養料。在這顆種子裡，大部分養料已運到子葉。'),
    fate('cotyledon', 'Cotyledon', '子葉', 'The cotyledon is part of the embryo. Here it is the food store the embryo will use.', '子葉是胚的一部分。在這裡，它是胚將會使用的養料貯存。'),
    fate('plumule', 'Plumule', '胚芽', 'The plumule is part of the embryo, formed from the zygote. It becomes the shoot.', '胚芽是胚的一部分，由合子形成。它發育成莖和葉。'),
    fate('radicle', 'Radicle', '胚根', 'The radicle is part of the embryo, formed from the zygote. It becomes the root.', '胚根是胚的一部分，由合子形成。它發育成根。')
  ];

  function stamp(steps) {
    steps.forEach((step, i) => {
      step.id = step.id || ('step' + i);
      step.t = Math.min(0.999, (i + 1) / steps.length - 0.004);
    });
    return steps;
  }

  const TO_FRUIT = stamp([
    { short: '1 傳粉', en: '1 · Pollination', zh: '傳粉', fn: 'Pollen is transferred from an anther to a stigma. This transfer is pollination.', fnZh: '花粉由花藥傳到柱頭。這個傳遞就是傳粉。' },
    { short: '2 花粉管', en: '2 · Pollen tube', zh: '花粉管', fn: 'The pollen grain germinates. A pollen tube grows down the style. The male gametes travel in the tube.', fnZh: '花粉粒萌發，花粉管沿花柱向下生長。雄配子在花粉管裡移動。' },
    { short: '3 珠孔', en: '3 · Micropyle', zh: '珠孔', fn: 'The pollen tube enters an ovule through the micropyle.', fnZh: '花粉管經珠孔進入胚珠。' },
    { short: '4 合子', en: '4 · Zygote', zh: '合子', fn: 'One male gamete fuses with the egg cell. A zygote forms.', fnZh: '一個雄配子與卵細胞融合，形成合子。' },
    { short: '5 胚乳', en: '5 · Endosperm', zh: '胚乳', fn: 'The other male gamete fuses with the polar nuclei. Endosperm forms. The endosperm stores food.', fnZh: '另一個雄配子與極核融合，形成胚乳。胚乳貯存養料。' },
    {
      short: '6 果實', en: '6 · Fruit and seed', zh: '果實和種子',
      fn: 'After fertilisation, the floral parts change as follows.',
      fnZh: '受精後，花的各部分變化如下。',
      rows: [
        line('Ovary → fruit.', '子房 → 果實。'),
        line('Ovary wall → fruit wall.', '子房壁 → 果皮。'),
        line('Ovule → seed.', '胚珠 → 種子。'),
        line('Female gamete (ovum) → embryo.', '雌配子（卵）→ 胚胎。'),
        line('Integuments → seed coat.', '珠被 → 種皮。'),
        line('Sepals, petals, stamens, stigma and style wither and fall off.', '萼片、花瓣、雄蕊、柱頭和花柱凋謝並脫落。')
      ],
      parts: FATES,
      note: { en: 'This is the frame to talk from. Point at a part and name what it has become.', zh: '這是停下來講的畫面。點選一部分，說出它變成什麼。' }
    }
  ]);
  const GERM_STEPS = stamp([
    { short: '1 進水', en: '1 · Water enters', zh: '水分進入', fn: 'Water enters through the micropyle. The seed swells and the testa splits. Water is the medium for enzyme action, and it softens the testa.', fnZh: '水經珠孔進入。種子膨脹，種皮裂開。水是酶活動的介質，也使種皮變軟。' },
    { short: '2 消化', en: '2 · Food digested', zh: '養料被消化', fn: 'Stored food in the cotyledon is digested. Enzymes break it down, and the products move to the embryo.', fnZh: '子葉裡貯存的養料被消化。酶把養料分解，產物運到胚。' },
    { short: '3 胚根', en: '3 · Radicle', zh: '胚根', fn: 'The radicle grows down and becomes the root.', fnZh: '胚根向下生長，並發育成根。' },
    { short: '4 胚芽', en: '4 · Plumule', zh: '胚芽', fn: 'The plumule grows up, the first leaves open, and the food store is used up.', fnZh: '胚芽向上生長，第一片葉展開，養料貯存被用完。' }
  ]);

  const FUNC_PARTS = [
    fate('asexual', 'Asexual', '無性生殖', 'Only one parent is needed. There are no gametes and no fertilisation. The offspring are genetically identical to the parent, and many can be produced in a short time. A change in conditions can affect all of them, because they are the same.', '只需一個親本。沒有配子，也沒有受精。後代的遺傳物質與親本相同，而且可以在短時間內產生很多後代。環境一變，全部後代都可能受影響，因為它們都一樣。'),
    fate('sexual', 'Sexual', '有性生殖', 'Male and female gametes fuse. The offspring are genetically different from the parents. That variation gives a better chance that some of them survive a change. It is slower, and pollination is needed.', '雄配子和雌配子融合。後代的遺傳物質與親本不同。這種變異使部分後代較有機會在環境改變時存活。有性生殖較慢，而且需要傳粉。')
  ];
  const VEG_STEPS = stamp([
    { short: '1 休眠', en: '1 · Dormant', zh: '休眠', fn: 'In winter, the aerial part of the plant dies. The underground storage organ remains dormant.', fnZh: '冬天，植株的地上部分死亡。地下貯存器官保持休眠。' },
    { short: '2 新枝', en: '2 · New shoots', zh: '新枝', fn: 'When conditions become favourable, new aerial shoots develop from the buds.', fnZh: '當環境變得適合，新的地上枝條從芽發育出來。' },
    { short: '3 不定根', en: '3 · Adventitious roots', zh: '不定根', fn: 'Adventitious roots are formed. They absorb water and minerals from the soil.', fnZh: '形成不定根。它們從土壤吸收水分和礦物質。' },
    { short: '4 新植株', en: '4 · New plants', zh: '新植株', fn: 'The shoots develop into new plants; true roots are formed later.', fnZh: '枝條發育成新植株；真正的根稍後才形成。' },
    { short: '5 水解', en: '5 · Food used', zh: '養料被用', fn: 'The storage organ dries up as insoluble food like starch is hydrolyzed, which is used for respiration for energy for growth.', fnZh: '貯存器官乾枯，因為澱粉等不溶性養料被水解，用於呼吸，為生長提供能量。' },
    { short: '6 淨增益', en: '6 · Net gain', zh: '淨增益', fn: 'With development of green leaves, when the photosynthesis rate is higher than the respiration rate, there is net food gain and net increase in dry mass.', fnZh: '綠葉發育後，當光合作用速率高於呼吸速率，就有養料淨增益，乾質量也淨增加。' },
    { short: '7 新貯存', en: '7 · New organs', zh: '新貯存器官', fn: 'Excess food is stored and forms new storage organs.', fnZh: '多餘的養料被貯存，形成新的貯存器官。' }
  ]);
  const SELF_CYCLE = stamp([
    { short: '1 開花', en: '1 · One flower', zh: '一朵花', fn: 'One plant produces a flower. The anthers and the stigma are on that same flower.', fnZh: '一株植物開出一朵花。花藥和柱頭都在這同一朵花上。' },
    { short: '2 自花', en: '2 · Same flower', zh: '同一朵花', fn: 'Pollen from an anther lands on the stigma of the same flower. That transfer is self-pollination. It can also land on another flower of the same plant.', fnZh: '花粉由花藥落到同一朵花的柱頭。這個傳遞就是自花傳粉。花粉也可以落到同一植株的另一朵花上。' },
    { short: '3 種子', en: '3 · Seed', zh: '種子', fn: 'Fertilisation follows. A fruit and seeds form. The offspring stay similar to the parent.', fnZh: '接著發生受精，形成果實和種子。後代與親本較相似。' },
    { short: '4 循環', en: '4 · The cycle', zh: '循環', fn: 'A seed grows into a new plant. That plant flowers, and it can self-pollinate again. Self-pollination is still sexual reproduction, because gametes fuse.', fnZh: '種子長成新植株。新植株再開花，又可以自花傳粉。自花傳粉仍然是有性生殖，因為有配子融合。' }
  ]);
  const CROSS_CYCLE = stamp([
    { short: '1 兩株', en: '1 · Two plants', zh: '兩株', fn: 'Two plants of the same species are in flower. Call them plant A and plant B.', fnZh: '同種的兩株植物都在開花。稱它們為植株 A 和植株 B。' },
    { short: '2 到另一株', en: '2 · To the other', zh: '到另一株', fn: 'Pollen from an anther of plant A lands on a stigma of plant B. That transfer is cross-pollination.', fnZh: '植株 A 花藥的花粉落到植株 B 的柱頭上。這個傳遞就是異花傳粉。' },
    { short: '3 種子', en: '3 · Seed', zh: '種子', fn: 'Fertilisation happens on plant B. A fruit and seeds form there. The offspring are more varied than the offspring of self-pollination.', fnZh: '受精在植株 B 上發生，果實和種子在那裡形成。後代的變異比自花傳粉的後代多。' },
    { short: '4 循環', en: '4 · The cycle', zh: '循環', fn: 'A seed grows into a new plant. That plant can receive pollen from yet another plant of the same species. The cycle repeats, and the variation continues.', fnZh: '種子長成新植株。這株植物可以接受同種另一株的花粉。循環重複，變異繼續出現。' }
  ]);
  const DISP_STEPS = stamp([
    { short: '1 風', en: '1 · Wind', zh: '風', fn: 'The fruit has a wing. It has a large surface and a small mass, so the wind carries it away from the parent. The seedling then competes less with the parent.', fnZh: '果實有翅，表面大而質量小，風把它吹離親本。幼苗其後與親本的競爭較少。' },
    { short: '2 鉤', en: '2 · Hooks', zh: '鉤', fn: 'The fruit has hooks. They catch on an animal’s fur, or on clothing, and the fruit is carried away. The seedling grows somewhere else.', fnZh: '果實有鉤。鉤在動物的毛或衣服上，果實就被帶到別處。幼苗在別處生長。' },
    { short: '3 肉質', en: '3 · Fleshy fruit', zh: '肉質果', fn: 'The fruit is fleshy and coloured. An animal eats it. The seed coat survives the gut, and the seed leaves in the faeces, away from the parent.', fnZh: '果實多肉而有顏色。動物吃下果實。種皮能耐消化，種子隨糞便排出，離開親本。' },
    { short: '4 彈射', en: '4 · Explosive', zh: '自我彈射', fn: 'The pod dries and splits suddenly. The seeds are thrown away from the parent. The seedlings are spread out, so they compete less with one another.', fnZh: '果莢變乾時突然裂開，把種子彈離親本。幼苗分散，彼此的競爭較少。' }
  ]);

  const ROUTE_PARTS = [
    { id: 'self', en: 'Self-pollination', zh: '自花傳粉', fn: 'Pollen lands on a stigma of the same flower, or of another flower on the same plant. The offspring stay similar to the parent. Seeds can still form when no other plant is nearby.', fnZh: '花粉落到同一朵花的柱頭，或同一植株上另一朵花的柱頭。後代與親本較相似。附近沒有另一株植物時，仍然可以結種子。' },
    { id: 'cross', en: 'Cross-pollination', zh: '異花傳粉', fn: 'Pollen lands on a stigma of another plant of the same species. The offspring are more varied, so they have a better chance of coping with a change in conditions.', fnZh: '花粉落到同種另一株植物的柱頭上。後代的變異較多，所以較有機會應付環境的變化。' }
  ];
  const FEATURE_PARTS = [
    { id: 'time', en: 'Different times', zh: '不同時間', fn: 'The anthers and the stigma mature at different times. Pollen is shed when the stigma of the same flower cannot receive it, so the pollen is carried to another flower.', fnZh: '花藥和柱頭在不同時間成熟。花粉散出時，同一朵花的柱頭還不能接收，花粉就被帶到另一朵花。' },
    { id: 'height', en: 'Stigma above', zh: '柱頭較高', fn: 'The stigma stands above the anthers. Pollen falls past that stigma. An insect, or the wind, carries it to another flower.', fnZh: '柱頭高於花藥。花粉向下掉時碰不到這朵花的柱頭，由昆蟲或風帶到另一朵花。' }
  ];
  const FRUIT_PARTS = [
    { id: 'wind', en: 'Wind', zh: '風', fn: 'The fruit has a wing. It has a large surface and a small mass, so the wind carries it away from the parent.', fnZh: '果實有翅，表面大而質量小，風把它吹離親本植株。' },
    { id: 'hooks', en: 'Hooks', zh: '鉤', fn: 'The fruit has hooks. They catch on an animal’s fur, or on clothing, and the fruit is carried away.', fnZh: '果實有鉤。鉤在動物的毛或衣服上，果實就被帶到別處。' },
    { id: 'flesh', en: 'Fleshy fruit', zh: '肉質果', fn: 'The fruit is fleshy and coloured. An animal eats it. The seed coat survives the gut, and the seed leaves in the faeces.', fnZh: '果實多肉而有顏色。動物吃下果實。種皮能耐消化，種子隨糞便排出。' },
    { id: 'burst', en: 'Explosive', zh: '自我彈射', fn: 'The pod dries and splits suddenly. The seeds are thrown out of the parent plant.', fnZh: '果莢變乾時突然裂開，把種子彈離親本植株。' }
  ];
  const TUBE_PARTS = [
    { id: 'all', en: 'Complete', zh: '齊全', fn: 'This tube has water, oxygen, and a temperature of 25°C. A radicle appears. All three conditions are present.', fnZh: '這管有水、有氧，溫度是 25°C。胚根長出。三個條件都齊備。' },
    { id: 'dry', en: 'No water', zh: '沒有水', fn: 'This tube has oxygen and a suitable temperature. The cotton is dry. No radicle appears. Without water the enzymes cannot work.', fnZh: '這管有氧，溫度合適，但棉花是乾的。沒有胚根。沒有水，酶不能活動。' },
    { id: 'oil', en: 'No oxygen', zh: '沒有氧', fn: 'The seeds sit in water that was boiled and then cooled, with oil on the surface. The tube has water and a suitable temperature, and no oxygen. No radicle appears. Without oxygen the seed cannot use aerobic respiration to release energy.', fnZh: '種子浸在煮沸後冷卻的水中，水面有油。這管有水，溫度合適，但沒有氧。沒有胚根。沒有氧，種子不能以需氧呼吸釋放能量。' },
    { id: 'cold', en: 'Cold', zh: '低溫', fn: 'This tube has water and oxygen, and it is kept at 4°C. No radicle appears. The temperature is too low, so the enzymes work very slowly.', fnZh: '這管有水和氧，但保持在 4°C。沒有胚根。溫度太低，酶活動很慢。' }
  ];
  const GRAPH_PARTS = [
    { id: 't5', en: '5°C', zh: '低溫', fn: 'At 5°C the curve reads about 8% germination. The temperature is low, so the enzymes work very slowly.', fnZh: '5°C 時，曲線約為 8% 萌發。溫度低，酶活動很慢。' },
    { id: 't25', en: '25°C', zh: '合適溫度', fn: 'At 25°C the curve reads about 90% germination. This is a suitable temperature, so the percentage is highest.', fnZh: '25°C 時，曲線約為 90% 萌發。這是合適溫度，所以百分率最高。' },
    { id: 't45', en: '45°C', zh: '過高', fn: 'At 45°C the curve reads about 6% germination. The temperature is too high for the enzymes, so the percentage falls.', fnZh: '45°C 時，曲線約為 6% 萌發。溫度過高，酶不能正常工作，百分率下降。' }
  ];

  const ALL_TOPICS = [
    {
      id: 'flower', label: 'Flower 花', title: 'The flower 花的構造',
      tags: [
        { id: 'insect', label: 'Insect 蟲媒', title: 'Insect-pollinated flower 蟲媒花', kind: 'flower', hint: 'Click a part · 點選部分', items: INSECT, note: { en: 'Drawn from the same parts as the lily model: petals with nectar guides, stamens, one stigma, the ovary, and the flower stalk.', zh: '按照百合模型的部分來畫：有蜜導的花瓣、雄蕊、一個柱頭、子房和花柄。' }, draw: function (ctx, w, h, api) { drawLily(ctx, w, h, { mode: 'insect', focus: api.focus }); } },
        { id: 'wind', label: 'Wind 風媒', title: 'Wind-pollinated flower 風媒花', kind: 'flower', hint: 'Click a part · 點選部分', items: WIND, note: { en: 'The same parts, changed for the wind. The petals are small and dull, there is no nectar guide, the anthers hang out, and the stigma is feathery.', zh: '同一組部分，改成風媒。花瓣細小而暗淡，沒有蜜導，花藥懸在外面，柱頭呈羽毛狀。' }, draw: function (ctx, w, h, api) { drawLily(ctx, w, h, { mode: 'wind', focus: api.focus }); } },
        { id: 'ovule', label: 'Ovule 胚珠', title: 'The ovule 胚珠', kind: 'flower', hint: 'Click a part of the ovule · 點選胚珠的部分', items: OVULE_PARTS, note: { en: 'The funicle attaches the ovule to the ovary wall. The embryo sac is drawn large so the egg cell and the polar nuclei can be pointed at.', zh: '珠柄把胚珠連在子房壁上。胚囊畫得較大，以便指出卵細胞和極核。' }, draw: function (ctx, w, h, api) { drawOvule(ctx, w, h, { focus: api.focus, hotspots: true }); } }
      ]
    },
    {
      id: 'journey', label: 'Cycles 週期', title: 'Reproduction cycles 繁殖週期',
      tags: [
        { id: 'veg', label: 'Vegetative 營養繁殖', title: 'Vegetative propagation 營養繁殖', kind: 'step', video: true, duration: 21, steps: VEG_STEPS, hint: '‹ › one step · Play runs the storage-organ cycle', draw: function (ctx, w, h, api) { drawVeg(ctx, w, h, api); } },
        { id: 'self', label: 'Self 自花', title: 'Self-pollination cycle 自花傳粉的循環', kind: 'step', video: true, duration: 12, steps: SELF_CYCLE, hint: '‹ › one step · Play runs the cycle', draw: function (ctx, w, h, api) { drawSelfCycle(ctx, w, h, api); } },
        { id: 'cross', label: 'Cross 異花', title: 'Cross-pollination cycle 異花傳粉的循環', kind: 'step', video: true, duration: 12, steps: CROSS_CYCLE, hint: '‹ › one step · Play runs the cycle', draw: function (ctx, w, h, api) { drawCrossCycle(ctx, w, h, api); } },
        { id: 'fruit', label: 'Fertilise 受精', title: 'Pollination and fertilisation 傳粉與受精', kind: 'step', video: true, duration: 18, steps: TO_FRUIT, hint: '‹ › one step · on the last frame, point at a part', draw: function (ctx, w, h, api) { drawJourney(ctx, w, h, api); } }
      ]
    },
    {
      id: 'routes', label: 'Pollination 傳粉', title: 'Self and cross 自花與異花',
      tags: [
        {
          id: 'routes', label: 'Routes 途徑', title: 'Self and cross 自花與異花', kind: 'case', items: ROUTE_PARTS,
          hint: 'Both routes are on the screen · 兩條途徑同時顯示',
          partHeading: { en: 'This route', zh: '這條途徑' },
          observe: { en: 'Self-pollination stays on one plant. Cross-pollination goes to another plant of the same species.', zh: '自花傳粉留在同一植株。異花傳粉到同種的另一株植物。' },
          explain: { en: 'Cross-pollination gives the offspring more variation. Self-pollination can still set seed when no pollinator, and no other plant, is nearby.', zh: '異花傳粉使後代有較多變異。沒有傳粉者、也沒有其他植株時，自花傳粉仍然可以結種子。' },
          draw: function (ctx, w, h, api) { drawRoutes(ctx, w, h, api.focus); }
        },
        {
          id: 'features', label: 'Features 特徵', title: 'Features that favour crossing 有利於異花傳粉的特徵', kind: 'case', items: FEATURE_PARTS,
          hint: 'Two features, same kind of flower · 兩項特徵，同一類花',
          partHeading: { en: 'This feature', zh: '這項特徵' },
          observe: { en: 'Both flowers are built so that pollen is unlikely to land on a stigma of the same flower.', zh: '這兩朵花的構造，都使花粉不容易落到同一朵花的柱頭上。' },
          explain: { en: 'Pollen that misses the same flower can be carried to another flower. That is cross-pollination.', zh: '沒有落到同一朵花的花粉，可以被帶到另一朵花。這就是異花傳粉。' },
          draw: function (ctx, w, h, api) { drawFeatures(ctx, w, h, api.focus); }
        }
      ]
    },
    {
      id: 'dispersal', label: 'Dispersal 傳播', title: 'Dispersal 傳播',
      tags: [{
        id: 'fruits', label: 'Leaving 離開', title: 'How a fruit leaves the parent 果實怎樣離開親本', kind: 'step', video: true, duration: 22, steps: DISP_STEPS,
        hint: 'Play, or ‹ › one method · 播放，或一次看一種',
        draw: function (ctx, w, h, api) { drawDispersal(ctx, w, h, api); }
      }]
    },
  ];

  const PART = window.FLOWER_PART || 'classroom';
  const PART_IDS = {
    structure: ['flower'],
    process: ['journey'],
    classroom: ['routes', 'dispersal']
  };
  const TOPICS = ALL_TOPICS.filter(topic => (PART_IDS[PART] || PART_IDS.classroom).indexOf(topic.id) >= 0);

  const state = { topic: 0, tag: 0, label: null, panels: { model: true, text: true }, playT: 0, playing: false, playTarget: null, speed: 1 };
  const $ = id => document.getElementById(id);
  const canvas = $('modelCanvas');

  function currentTopic() { return TOPICS[state.topic]; }
  function currentTag() { return currentTopic().tags[state.tag]; }
  function stepCount() { return (currentTag().steps || []).length; }
  function stepIndex() {
    const n = stepCount();
    if (!n) return 0;
    return Math.min(n - 1, Math.floor((state.playT || 0) * n + 1e-6));
  }
  function holdOf(index) {
    const n = stepCount() || 1;
    return Math.min(0.999, (index + 1) / n - 0.004);
  }
  function stepParts() {
    const tg = currentTag();
    if (!tg.steps) return [];
    const step = tg.steps[stepIndex()];
    return (step && step.parts) || [];
  }
  function activeItem() {
    const tg = currentTag();
    if (tg.steps) return tg.steps[stepIndex()];
    const items = tg.items || [];
    return items.find(item => item.id === state.label) || items[0] || null;
  }
  function currentPart() {
    return stepParts().find(part => part.id === state.label) || null;
  }
  function ensureLabel() {
    const tg = currentTag();
    if (tg.steps) {
      if (state.label && !stepParts().some(part => part.id === state.label)) state.label = null;
      return;
    }
    const items = tg.items || [];
    if (items.length && !items.some(item => item.id === state.label)) state.label = items[0].id;
  }

  function paint() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
    tg.draw(ctx, w, h, {
      focus: tg.steps ? (state.label || null) : (act && act.id),
      t: state.playT || 0,
      time: animTime,
      step: stepIndex(),
      playing: state.playing,
      item: act
    });
  }

  function para(en, zh) {
    return '<p class="lesson">' + esc(en) + '</p><p class="zh">' + esc(zh) + '</p>';
  }
  function heading(en, zh) {
    return '<h3>' + esc(en) + ' <span>' + esc(zh) + '</span></h3>';
  }
  function bullets(rows) {
    return '<ul>' + rows.map(row => '<li>' + esc(row.en) + '<span class="zh">' + esc(row.zh) + '</span></li>').join('') + '</ul>';
  }
  function noteBlock(note) {
    if (!note) return '';
    return '<div class="note">' + para(note.en, note.zh) + '</div>';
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
    const tg = currentTag();
    $('modelTitle').textContent = tg.title || topic.title;
    const show = topic.tags.length > 1;
    $('tags').hidden = !show;
    $('tags').innerHTML = topic.tags.map((tag, i) =>
      '<button type="button" data-tag="' + i + '" aria-pressed="' + (i === state.tag) + '">' + tag.label + '</button>'
    ).join('');
  }
  function renderLabels() {
    ensureLabel();
    const tg = currentTag();
    const act = activeItem();
    const part = currentPart();
    const items = tg.steps || tg.items || [];
    const parts = stepParts();
    $('selection').hidden = parts.length === 0;
    if (!parts.length) $('itemSelect').innerHTML = '';
    if (parts.length) {
      $('itemSelect').innerHTML = '<option value="">Whole result 整個結果</option>' + parts.map(p =>
        '<option value="' + p.id + '">' + esc(p.en) + ' ' + esc(p.zh) + '</option>'
      ).join('');
      $('itemSelect').value = state.label || '';
    }
    $('videoBar').hidden = !tg.video;
    const showButtons = items.length > 1;
    $('labelHead').hidden = !showButtons;
    $('labels').hidden = !showButtons;
    $('labelHead').textContent = tg.steps ? 'STEP · 步驟' : (tg.kind === 'flower' ? 'PART · 部分' : 'CASE · 例子');
    $('hint').textContent = tg.hint || 'Click a part · 點選部分';
    const transport = document.querySelector('nav.transport');
    if (transport) {
      const stepped = stepCount() > 0;
      const video = !!tg.video;
      if ($('stepBack')) {
        $('stepBack').hidden = !stepped;
        $('stepFwd').hidden = !stepped;
      }
      if ($('playBtn') && transport.contains($('playBtn'))) $('playBtn').hidden = !video;
      transport.hidden = !stepped && !video;
    }
    if (showButtons) {
      $('labels').innerHTML = items.map(item =>
        '<button type="button" data-id="' + item.id + '"' + (typeof item.t === 'number' ? ' data-t="' + item.t + '"' : '') + ' aria-pressed="' + (!part && act && item.id === act.id) + '">' + esc(item.short || (item.en + ' ' + item.zh)) + '</button>'
      ).join('');
    }
    const title = part || act;
    let body = '';
    if (act && tg.kind === 'flower') {
      body = heading('Arrangement', '排列') + para(act.place.en, act.place.zh) +
        heading('Appearance', '形態') + bullets(act.appear) +
        heading('Function', '功能') + para(act.fn, act.fnZh) +
        noteBlock(tg.note);
    } else if (act && tg.kind === 'step' && tg.pointForm) {
      const on = stepIndex();
      body = '<ul class="point-form">' + (tg.steps || []).map((s, i) =>
        '<li class="' + (i === on ? 'on' : '') + '">' + esc(s.fn) + '<span class="zh">' + esc(s.fnZh) + '</span></li>'
      ).join('') + '</ul>';
    } else if (act && tg.kind === 'step') {
      const head = { en: 'This part', zh: '這部分' };
      body = para(act.fn, act.fnZh) +
        (act.rows && !part ? bullets(act.rows) : '') +
        (part ? heading(head.en, head.zh) + para(part.fn, part.fnZh) : '') +
        noteBlock(act.note);
    } else if (act && tg.kind === 'case') {
      const head = tg.partHeading || { en: 'This part', zh: '這部分' };
      body = (tg.observe ? heading('Observation', '觀察') + para(tg.observe.en, tg.observe.zh) : '') +
        (tg.control ? heading('Controlled', '相同條件') + para(tg.control.en, tg.control.zh) : '') +
        (tg.explain ? heading('Explanation', '解釋') + para(tg.explain.en, tg.explain.zh) : '') +
        (act.fn ? heading(head.en, head.zh) + para(act.fn, act.fnZh) : '') +
        noteBlock(tg.note);
    }
    const panel = $('textPanel');
    const sc = panel.scrollTop;
    const key = state.topic + ':' + state.tag + ':' + (act ? act.id : '') + ':' + (part ? part.id : '');
    const reset = key !== textKey;
    textKey = key;
    $('modelLabel').innerHTML = title ? esc(title.en) + '<span class="sub">' + esc(title.zh) + '</span>' : '';
    $('lessonText').innerHTML = title ? '<h2>' + esc(title.en) + ' <span>' + esc(title.zh) + '</span></h2>' + body : '';
    panel.scrollTop = reset ? 0 : sc;
    shownId = (part && part.id) || (act && act.id) || '';
    syncPlayhead();
  }
  function syncPlayhead() {
    const btn = $('playBtn');
    if (btn) {
      btn.textContent = state.playing ? '❚❚ Pause 暫停' : '▶ Animate 動畫';
      btn.setAttribute('aria-pressed', String(!!state.playing));
    }
    if ($('scrub')) $('scrub').value = String(Math.round((state.playT || 0) * 1000));
    if (!currentTag().video || !$('stageCount')) return;
    const items = currentTag().steps || [];
    if (!items.length) {
      $('stageCount').textContent = '';
      return;
    }
    $('stageCount').textContent = (stepIndex() + 1) + ' / ' + items.length;
  }
  function nudgeStep(dir) {
    const n = stepCount();
    if (!n) return;
    if (dir < 0) {
      const prev = Math.max(0, stepIndex() - 1);
      state.playing = false;
      state.playTarget = null;
      state.playT = stepIndex() === 0 && (state.playT || 0) <= holdOf(0) ? 0 : holdOf(prev);
      renderLabels();
      paint();
      return;
    }
    if (state.playing && state.playTarget != null) state.playT = state.playTarget;
    const i = stepIndex();
    const hold = holdOf(i);
    if (state.playT < hold - 0.02) state.playTarget = hold;
    else if (i < n - 1) state.playTarget = holdOf(i + 1);
    else state.playTarget = null;
    state.playing = state.playTarget != null;
    syncPlayhead();
    renderLabels();
  }
  function renderLayout() {
    $('modelPanel').hidden = !state.panels.model;
    $('textPanel').hidden = !state.panels.text;
    document.querySelectorAll('.toolbar [data-panel]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(!!state.panels[btn.dataset.panel]));
    });
    const n = [state.panels.model, state.panels.text].filter(Boolean).length;
    $('workspace').style.gridTemplateColumns = n <= 1 ? '1fr' : '1.12fr 0.88fr';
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
    state.playTarget = null;
    shownId = '';
    render();
  }

  (function readQuery() {
    const q = new URLSearchParams(location.search);
    const ti = TOPICS.findIndex(topic => topic.id === q.get('topic'));
    if (ti >= 0) state.topic = ti;
    const tags = TOPICS[state.topic].tags;
    const gi = tags.findIndex(tag => tag.id === q.get('tag'));
    if (gi >= 0) state.tag = gi;
    const part = q.get('part');
    const pool = tags[state.tag].items || tags[state.tag].steps || [];
    if (part && pool.some(item => item.id === part)) state.label = part;
  })();

  function pickAt(x, y) {
    for (let i = hots.length - 1; i >= 0; i--) {
      const hit = hots[i];
      if (x < hit.x || x > hit.x + hit.w || y < hit.y || y > hit.y + hit.h) continue;
      if (hit.contains && !hit.contains(x, y)) continue;
      return hit;
    }
    return null;
  }

  $('topics').addEventListener('click', e => {
    const btn = e.target.closest('[data-topic]');
    if (btn) openAt(Number(btn.dataset.topic), 0);
  });
  $('tags').addEventListener('click', e => {
    const btn = e.target.closest('[data-tag]');
    if (btn) openAt(state.topic, Number(btn.dataset.tag));
  });
  $('labels').addEventListener('click', e => {
    const btn = e.target.closest('[data-id]');
    if (!btn) return;
    state.label = currentTag().steps ? null : btn.dataset.id;
    if (btn.dataset.t != null) {
      state.playT = Number(btn.dataset.t);
      state.playing = false;
      state.playTarget = null;
    }
    renderLabels();
    paint();
  });
  $('itemSelect').onchange = () => {
    state.label = $('itemSelect').value || null;
    renderLabels();
    paint();
  };
  if ($('topPlayBtn')) $('topPlayBtn').onclick = () => {
    if (!currentTag().video) return;
    state.playTarget = null;
    if (!state.playing && state.playT >= 0.999) state.playT = 0;
    state.playing = !state.playing;
    syncPlay();
  };
  if ($('playOneBtn')) $('playOneBtn').onclick = () => {
    if (!currentTag().video) return;
    const n = stepCount() || 1;
    const s = stepIndex();
    state.playT = s / n;
    state.playTarget = Math.min(1, (s + 1) / n - 0.001);
    state.playing = true;
    syncPlay();
  };
  if ($('prevStepBtn')) $('prevStepBtn').onclick = () => {
    const n = stepCount();
    if (!n) return;
    const prev = (stepIndex() - 1 + n) % n;
    state.playing = false;
    state.playT = prev / n;
    syncPlay();
    render();
  };
  if ($('nextStepBtn')) $('nextStepBtn').onclick = () => {
    const n = stepCount();
    if (!n) return;
    const next = (stepIndex() + 1) % n;
    state.playing = false;
    state.playT = next / n;
    syncPlay();
    render();
  };
  if ($('playBtn')) $('playBtn').onclick = () => {
    if (!currentTag().video) return;
    if (state.playing) {
      state.playing = false;
      state.playTarget = null;
      syncPlayhead();
      return;
    }
    if (state.playT >= 0.97) state.playT = 0;
    state.playTarget = 1;
    state.playing = true;
    syncPlayhead();
  };
  if ($('speed')) {
    $('speed').onchange = e => {
      state.speed = Number(e.target.value) || 1;
    };
  }
  if ($('replayBtn')) $('replayBtn').onclick = () => {
    if (!currentTag().video) return;
    state.playT = 0;
    state.playTarget = 1;
    state.playing = true;
    shownId = '';
    renderLabels();
  };
  if ($('scrub')) $('scrub').oninput = e => {
    if (!currentTag().video) return;
    state.playing = false;
    state.playTarget = null;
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
    if (!next && !Object.keys(state.panels).some(k => k !== id && state.panels[k])) return;
    state.panels[id] = next;
    renderLayout();
    paint();
  });
  if ($('prevTopic')) $('prevTopic').onclick = () => openAt((state.topic + TOPICS.length - 1) % TOPICS.length, 0);
  if ($('nextTopic')) $('nextTopic').onclick = () => openAt((state.topic + 1) % TOPICS.length, 0);
  canvas.addEventListener('pointerdown', e => {
    const rect = canvas.getBoundingClientRect();
    const hit = pickAt(e.clientX - rect.left, e.clientY - rect.top);
    if (!hit || !hit.id) return;
    const tg = currentTag();
    const items = tg.items || [];
    const parts = stepParts();
    if (items.some(item => item.id === hit.id) || parts.some(part => part.id === hit.id)) {
      state.label = hit.id;
      renderLabels();
      paint();
    }
  });
  window.addEventListener('keydown', e => {
    if (e.target && e.target.matches && e.target.matches('input, select, textarea')) return;
    if (e.key === 'ArrowRight') { nudgeStep(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { nudgeStep(-1); e.preventDefault(); }
  });
  window.addEventListener('resize', paint);

  let lastNow = 0;
  function tick(now) {
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0;
    lastNow = now;
    animTime += dt;
    if (state.playing && currentTag().video) {
      const cap = state.playTarget == null ? 1 : state.playTarget;
      state.playT = Math.min(cap, (state.playT || 0) + dt * (state.speed || 1) / (currentTag().duration || 12));
      if (state.playT >= cap - 0.0005) {
        state.playT = cap === 1 ? 1 : cap;
        state.playing = false;
        state.playTarget = null;
      }
      syncPlayhead();
      const id = (currentPart() && currentPart().id) || (activeItem() && activeItem().id) || '';
      if (id !== shownId) renderLabels();
    }
    paint();
  }

  render();
  requestAnimationFrame(function loop(now) {
    tick(now);
    requestAnimationFrame(loop);
  });
})();
