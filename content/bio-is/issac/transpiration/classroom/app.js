(function () {
  'use strict';

  const BLUE = '#176eaa';
  const INK = '#203b37';
  const TEAL = '#1f6b5a';
  const GOLD = '#c6a15a';
  const PHLOEM = '#d4844a';
  const ORANGE = '#c45c12';
  const XYLEM = '#3d88b8';
  const FONT = 'Arial, "PingFang HK", "Microsoft JhengHei", sans-serif';

  const XYLEM_FN_POINTS = [
    { en: 'Carries water and mineral salts upward, from the roots to the leaves.', zh: '把水和礦物質由根向上運到葉。' },
    { en: 'The lignified wall supports the plant.', zh: '木質化的細胞壁支持植物。' }
  ];
  const PHLOEM_FN_POINTS = [
    { en: 'Carries sucrose from a source to a sink. This transport is translocation.', zh: '把蔗糖由源運到庫。這種運輸稱為轉運（translocation）。' },
    { en: 'A photosynthesising leaf is the source, so food moves out of the leaf.', zh: '葉進行光合作用時就是源，養料從葉運走。' },
    { en: 'The companion cell supplies energy for loading sucrose into the sieve tube.', zh: '伴細胞為蔗糖裝入篩管提供能量。' }
  ];
  const XYLEM_LOOK = [
    { en: 'Dead cells joined end to end.', zh: '死細胞首尾相接。' },
    { en: 'A hollow tube: no cross wall, and no cytoplasm.', zh: '中空的管：沒有橫壁，也沒有細胞質。' },
    { en: 'A thick wall strengthened with lignin.', zh: '細胞壁厚，有木質素加固。' }
  ];
  const PHLOEM_LOOK = [
    { en: 'Sieve-tube elements have a thin cellulose wall.', zh: '篩管分子的細胞壁是薄的纖維素壁。' },
    { en: 'A sieve plate with pores joins one element to the next.', zh: '篩板有小孔，連接相鄰的篩管分子。' },
    { en: 'A mature sieve tube has no nucleus.', zh: '成熟的篩管沒有細胞核。' },
    { en: 'The companion cell beside it has a nucleus, dense cytoplasm, and many mitochondria.', zh: '旁邊的伴細胞有細胞核、濃密的細胞質和很多線粒體。' }
  ];
  const PATTERN = {
    en: 'The readings are a teaching pattern on one scale, so the two sides can be compared. They are not numbers copied from a single real run.',
    zh: '這些讀數放在同一尺度上，用來比較兩邊。不是從某一次真實實驗抄下的數字。'
  };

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
  function text(ctx, str, x, y, o) {
    o = o || {};
    ctx.fillStyle = o.color || INK;
    ctx.font = (o.weight || '600') + ' ' + (o.size || 14) + 'px ' + FONT;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.base || 'middle';
    ctx.fillText(str, x, y);
  }
  function hot(spec) { hots.push(spec); }
  function hotCircle(id, cx, cy, r) {
    hot({
      id: id, x: cx - r, y: cy - r, w: r * 2, h: r * 2,
      contains: (x, y) => (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r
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
  function question(ctx, w, line) {
    text(ctx, line, w / 2, 16, { align: 'center', size: 14, weight: '700', color: TEAL });
  }
  function legend(ctx, x, y) {
    ctx.fillStyle = XYLEM;
    roundRect(ctx, x, y, 14, 14, 3);
    ctx.fill();
    text(ctx, 'Xylem 木質部', x + 18, y + 7, { size: 12, weight: '700', color: '#1d4e89' });
    ctx.fillStyle = PHLOEM;
    roundRect(ctx, x + 118, y, 14, 14, 3);
    ctx.fill();
    text(ctx, 'Phloem 韌皮部', x + 136, y + 7, { size: 12, weight: '700', color: '#a85a28' });
  }
  function callout(ctx, x, y, lines, color) {
    ctx.font = '700 12px ' + FONT;
    const tw = Math.max.apply(null, lines.map(line => ctx.measureText(line).width));
    const w = tw + 16;
    const h = lines.length * 16 + 10;
    roundRect(ctx, x, y, w, h, 6);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    lines.forEach((line, i) => text(ctx, line, x + 8, y + 14 + i * 16, { size: 12, weight: '700', color: color }));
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
  function tissueInk(kind, on) {
    if (kind === 'xylem') {
      return on
        ? { fill: '#176eaa', edge: '#0c3d68', width: 2.4 }
        : { fill: '#f5fafd', edge: '#176eaa', width: 3 };
    }
    return on
      ? { fill: '#c4472e', edge: '#8a2618', width: 2.4 }
      : { fill: '#fff7f4', edge: '#c4472e', width: 3 };
  }
  function paintClosed(ctx, kind, on) {
    const ink = tissueInk(kind, on);
    ctx.fillStyle = ink.fill;
    ctx.fill();
    ctx.strokeStyle = ink.edge;
    ctx.lineWidth = ink.width;
    ctx.stroke();
  }

  function tissueFrame(w, h) {
    const narrow = w < 560;
    const R = Math.max(88, Math.min(210, Math.min(w * 0.34, h * 0.36)));
    return {
      narrow: narrow,
      R: R,
      cx: narrow ? w / 2 : Math.min(w * 0.40, w - R - 24),
      cy: narrow ? h * 0.46 : h * 0.55
    };
  }

  function drawRoot(ctx, w, h, focus) {
    legend(ctx, 16, 12);
    const g = tissueFrame(w, h);
    const cx = g.cx;
    const cy = g.cy;
    const R = g.R;
    disk(ctx, cx, cy, R, '#f3faf6', '#7ea892', 10);
    disk(ctx, cx, cy, R * 0.80, 'rgba(255,255,255,0)', '#b7d0c4', 2);
    text(ctx, 'cortex 皮層', cx, cy - R * 0.68, { align: 'center', size: 12, color: TEAL });
    const outer = R * 0.34;
    const inner = R * 0.12;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + i * Math.PI / 4;
      const sx = cx + Math.cos(a) * r;
      const sy = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    paintClosed(ctx, 'xylem', focus === 'xylem');
    hotCircle('xylem', cx, cy, outer);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      const px = cx + Math.cos(a) * R * 0.58;
      const py = cy + Math.sin(a) * R * 0.58;
      const ink = tissueInk('phloem', focus === 'phloem');
      const pr = R * 0.12;
      disk(ctx, px, py, pr, ink.fill, ink.edge, ink.width);
      hotCircle('phloem', px, py, pr + 5);
    }
    ctx.strokeStyle = '#6b8f80';
    ctx.lineWidth = 2;
    [-1, 1].forEach(side => {
      for (let i = -1; i <= 1; i++) {
        const a = side * Math.PI / 2 + i * 0.42;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4));
        ctx.lineTo(cx + Math.cos(a) * (R + 12), cy + Math.sin(a) * (R + 14));
        ctx.stroke();
      }
    });
    const hair = 'root hair 根毛';
    ctx.font = '600 12px ' + FONT;
    if (cx - R - 10 - ctx.measureText(hair).width < 4) {
      text(ctx, hair, 8, h - 36, { align: 'left', size: 11, color: TEAL });
    } else {
      text(ctx, hair, cx - R - 8, cy + 4, { align: 'right', size: 12, color: TEAL });
    }
    text(ctx, 'Dicot root 雙子葉根 · transverse section 横切', w / 2, h - 16, { align: 'center', size: 12, color: TEAL });
  }

  function drawStem(ctx, w, h, focus) {
    legend(ctx, 16, 12);
    const g = tissueFrame(w, h);
    const cx = g.cx;
    const cy = g.cy;
    const R = g.R;
    // Outer epidermis ring (warm yellow-gold matching textbook diagram)
    disk(ctx, cx, cy, R, '#c9b24c', '#7a6822', 2.2);
    // Inner cortex & pith (pale cream-yellow)
    disk(ctx, cx, cy, R * 0.90, '#f5f1b8', '#8a7628', 1.6);
    const n = 8;
    const xOn = focus === 'xylem';
    const pOn = focus === 'phloem';
    const capLen = R * 0.27;
    const capRad = R * 0.105;
    const midR = R * 0.62;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i + 0.5) * Math.PI * 2 / n;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      // Inner half: xylem (blue capsule half pointing toward pith, matching legend)
      ctx.beginPath();
      ctx.arc(midR - capLen * 0.35, 0, capRad, Math.PI * 0.5, Math.PI * 1.5);
      ctx.lineTo(midR, -capRad);
      ctx.lineTo(midR, capRad);
      ctx.closePath();
      ctx.fillStyle = xOn ? '#176eaa' : '#7cc2ea';
      ctx.fill();
      ctx.strokeStyle = xOn ? '#0c3d68' : '#176eaa';
      ctx.lineWidth = xOn ? 2.8 : 1.8;
      ctx.stroke();
      // Outer half: phloem (coral-red capsule half pointing toward epidermis, matching legend)
      ctx.beginPath();
      ctx.arc(midR + capLen * 0.35, 0, capRad, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.lineTo(midR, capRad);
      ctx.lineTo(midR, -capRad);
      ctx.closePath();
      ctx.fillStyle = pOn ? '#c4472e' : '#e88b76';
      ctx.fill();
      ctx.strokeStyle = pOn ? '#8a2618' : '#c4472e';
      ctx.lineWidth = pOn ? 2.8 : 1.8;
      ctx.stroke();
      ctx.restore();
      const ix = cx + Math.cos(a) * (midR - capLen * 0.28);
      const iy = cy + Math.sin(a) * (midR - capLen * 0.28);
      const ox = cx + Math.cos(a) * (midR + capLen * 0.28);
      const oy = cy + Math.sin(a) * (midR + capLen * 0.28);
      hotCircle('xylem', ix, iy, capRad + 3);
      hotCircle('phloem', ox, oy, capRad + 3);
    }
    // Clean leader labels on right side
    const lx = Math.min(w - 8, cx + R + 12);
    const canRight = cx + R + 78 < w;
    if (canRight) {
      ctx.strokeStyle = '#334842';
      ctx.lineWidth = 1.2;
      // epidermis
      ctx.beginPath();
      ctx.moveTo(cx + R * 0.94, cy - R * 0.38);
      ctx.lineTo(lx - 4, cy - R * 0.38);
      ctx.stroke();
      text(ctx, 'epidermis 表皮', lx, cy - R * 0.38, { size: 11, weight: '600', color: INK });
      // cortex
      ctx.beginPath();
      ctx.moveTo(cx + R * 0.80, cy - R * 0.08);
      ctx.lineTo(lx - 4, cy - R * 0.08);
      ctx.stroke();
      text(ctx, 'cortex 皮層', lx, cy - R * 0.08, { size: 11, weight: '600', color: INK });
      // pith
      ctx.beginPath();
      ctx.moveTo(cx, cy + R * 0.16);
      ctx.lineTo(lx - 4, cy + R * 0.16);
      ctx.stroke();
      text(ctx, 'pith 髓', lx, cy + R * 0.16, { size: 11, weight: '600', color: INK });
    } else {
      text(ctx, 'pith 髓', cx, cy, { align: 'center', size: 12, weight: '600', color: '#5c5222' });
    }
    text(ctx, 'Dicot stem 雙子葉莖 · transverse section 横切', w / 2, h - 16, { align: 'center', size: 12, color: TEAL });
  }

  function drawLeafVein(ctx, w, h, focus) {
    legend(ctx, 16, 12);
    const x = 28;
    const y = 40;
    const bw = w - 56;
    const bh = h - 96;
    roundRect(ctx, x, y, bw, bh, 16);
    ctx.fillStyle = '#f4faf6';
    ctx.fill();
    ctx.strokeStyle = '#9bb8ad';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const epi = Math.max(22, bh * 0.1);
    ctx.fillStyle = '#e7f6ef';
    ctx.fillRect(x, y, bw, epi);
    ctx.fillRect(x, y + bh - epi, bw, epi);
    text(ctx, 'upper 上', x + 12, y + epi / 2, { size: 13, weight: '700', color: TEAL });
    text(ctx, 'lower 下', x + 12, y + bh - epi / 2, { size: 13, weight: '700', color: TEAL });
    const vx = x + bw * 0.5;
    const vy = y + bh * 0.58;
    const vw = Math.min(150, bw * 0.34);
    const vh = Math.min(bh * 0.46, 180);
    ctx.beginPath();
    ctx.ellipse(vx, vy, vw / 2, vh / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#c5d5cc';
    ctx.stroke();
    const xylemY = vy - vh * 0.18;
    const xin = tissueInk('xylem', focus === 'xylem');
    for (let i = -1; i <= 1; i++) disk(ctx, vx + i * 28, xylemY, 12, xin.fill, xin.edge, xin.width);
    hot({ id: 'xylem', x: vx - 48, y: xylemY - 18, w: 96, h: 36 });
    const phloemY = vy + vh * 0.18;
    const pin = tissueInk('phloem', focus === 'phloem');
    for (let i = -1; i <= 1; i++) {
      roundRect(ctx, vx + i * 28 - 11, phloemY - 8, 22, 16, 3);
      ctx.fillStyle = pin.fill;
      ctx.fill();
      ctx.strokeStyle = pin.edge;
      ctx.lineWidth = pin.width;
      ctx.stroke();
    }
    hot({ id: 'phloem', x: vx - 48, y: phloemY - 14, w: 96, h: 32 });
    text(ctx, 'Dicot leaf vein 雙子葉葉脈 · transverse section 横切', w / 2, h - 16, { align: 'center', size: 12, color: TEAL });
  }

  function drawCells(ctx, w, h, focus) {
    const vessel = focus !== 'sieve';
    question(ctx, w, vessel
      ? 'What does the xylem vessel look like?  導管是怎樣的？'
      : 'What does the sieve tube look like?  篩管是怎樣的？');
    const box = { x: 12, y: 36, w: w - 24, h: h - 48 };
    if (vessel) drawVesselCard(ctx, box, true);
    else drawSieveCard(ctx, box, true);
  }

  function lumenGradient(ctx, x, w, kind, on) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    if (kind === 'xylem') {
      if (on) {
        g.addColorStop(0, '#0c3d68');
        g.addColorStop(0.2, '#176eaa');
        g.addColorStop(0.5, '#1f86c4');
        g.addColorStop(0.8, '#176eaa');
        g.addColorStop(1, '#0c3d68');
      } else {
        g.addColorStop(0, '#176eaa');
        g.addColorStop(0.16, '#9fd0ee');
        g.addColorStop(0.5, '#f7fbfe');
        g.addColorStop(0.84, '#9fd0ee');
        g.addColorStop(1, '#176eaa');
      }
    } else if (on) {
      g.addColorStop(0, '#8a2618');
      g.addColorStop(0.2, '#d24b32');
      g.addColorStop(0.5, '#e15a40');
      g.addColorStop(0.8, '#d24b32');
      g.addColorStop(1, '#8a2618');
    } else {
      g.addColorStop(0, '#c4472e');
      g.addColorStop(0.16, '#f3b2a6');
      g.addColorStop(0.5, '#fff7f4');
      g.addColorStop(0.84, '#f3b2a6');
      g.addColorStop(1, '#c4472e');
    }
    return g;
  }

  function vesselColumn(ctx, x, y, w, h, joints) {
    const c = Math.min(16, w * 0.22);
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.lineTo(x + w - c, y);
    ctx.lineTo(x + w, y + c * 0.55);
    joints.forEach(t => {
      const jy = y + h * t;
      ctx.lineTo(x + w, jy - 8);
      ctx.lineTo(x + w - Math.min(7, w * 0.16), jy);
      ctx.lineTo(x + w, jy + 8);
    });
    ctx.lineTo(x + w, y + h - c * 0.4);
    ctx.lineTo(x + w * 0.64, y + h);
    ctx.lineTo(x + w * 0.36, y + h);
    ctx.lineTo(x, y + h - c * 0.4);
    for (let i = joints.length - 1; i >= 0; i--) {
      const jy = y + h * joints[i];
      ctx.lineTo(x, jy + 8);
      ctx.lineTo(x + Math.min(7, w * 0.16), jy);
      ctx.lineTo(x, jy - 8);
    }
    ctx.lineTo(x, y + c * 0.55);
    ctx.closePath();
  }

  function endCap(ctx, x, y, w) {
    const rise = Math.min(28, w * 0.2);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.18, y);
    ctx.lineTo(x + w * 0.06, y - rise * 0.42);
    ctx.lineTo(x + w * 0.28, y - rise);
    ctx.lineTo(x + w * 0.74, y - rise);
    ctx.lineTo(x + w * 0.96, y - rise * 0.38);
    ctx.lineTo(x + w * 0.82, y);
    ctx.closePath();
  }

  function pitMarks(ctx, x, y, w, h, color) {
    const spots = [
      [0.32, 0.1], [0.58, 0.16], [0.44, 0.26], [0.7, 0.34],
      [0.28, 0.46], [0.55, 0.52], [0.38, 0.64], [0.66, 0.72],
      [0.34, 0.82], [0.6, 0.9], [0.48, 0.2], [0.5, 0.4]
    ];
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    spots.forEach((spot, i) => {
      const px = x + w * spot[0];
      const py = y + h * spot[1];
      const len = 3.5 + (i % 3);
      const ang = i % 2 ? 0.6 : -0.45;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
      ctx.stroke();
    });
    ctx.restore();
  }

  function paintTube(ctx, x, y, w, h, joints, kind, on, cap) {
    const edge = tissueInk(kind, true).edge;
    if (cap) {
      endCap(ctx, x, y, w);
      ctx.fillStyle = lumenGradient(ctx, x, w, kind, on);
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    vesselColumn(ctx, x, y, w, h, joints);
    ctx.fillStyle = lumenGradient(ctx, x, w, kind, on);
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.save();
    vesselColumn(ctx, x, y, w, h, joints);
    ctx.clip();
    pitMarks(ctx, x, y, w, h, on ? '#d7ebf8' : '#1a5278');
    ctx.restore();
  }

  function notePair(ctx, x, y, en, zh, color, align) {
    text(ctx, en, x, y, { align: align || 'left', size: 12, weight: '700', color: color });
    text(ctx, zh, x, y + 14, { align: align || 'left', size: 12, color: color });
  }

  function leader(ctx, x1, y1, x2, y2, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawVesselCard(ctx, box, on) {
    roundRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = on ? BLUE : '#d5e2dc';
    ctx.lineWidth = on ? 2.5 : 1.5;
    ctx.stroke();
    text(ctx, 'Xylem vessel 導管', box.x + 14, box.y + 18, { size: 15, weight: '700', color: BLUE });
    const labelW = box.w > 300 ? 108 : 0;
    const plot = {
      x: box.x + 16 + labelW,
      y: box.y + 46,
      w: Math.max(70, box.w - labelW - 28),
      h: Math.max(80, box.h - (labelW ? 62 : 108))
    };
    const colW = plot.w * 0.34;
    const left = { x: plot.x + plot.w * 0.08, y: plot.y + plot.h * 0.1, w: colW, h: plot.h * 0.82 };
    const right = { x: plot.x + plot.w * 0.4, y: plot.y + plot.h * 0.02, w: colW * 1.12, h: plot.h * 0.94 };
    paintTube(ctx, left.x, left.y, left.w, left.h, [0.36, 0.7], 'xylem', on, false);
    paintTube(ctx, right.x, right.y, right.w, right.h, [0.32, 0.66], 'xylem', on, true);
    const ink = '#145888';
    if (labelW) {
      leader(ctx, left.x, left.y + left.h * 0.36, box.x + 14, box.y + 58, ink);
      notePair(ctx, box.x + 14, box.y + 44, 'no cross wall', '沒有橫壁', ink, 'left');
      leader(ctx, left.x + left.w * 0.4, left.y + left.h * 0.5, box.x + 14, box.y + 100, ink);
      notePair(ctx, box.x + 14, box.y + 86, 'pit', '紋孔', ink, 'left');
      leader(ctx, left.x, left.y + left.h * 0.78, box.x + 14, box.y + 142, ink);
      notePair(ctx, box.x + 14, box.y + 128, 'lignified wall', '木質化細胞壁', ink, 'left');
    } else {
      notePair(ctx, box.x + 14, box.y + box.h - 52, 'no cross wall 沒有橫壁', 'pit 紋孔 · lignified wall 木質化細胞壁', ink, 'left');
    }
  }

  function sievePlate(ctx, x, y, w, edge) {
    ctx.save();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y + 4, x + w, y);
    ctx.stroke();
    const n = 5;
    for (let i = 0; i < n; i++) disk(ctx, x + w * (0.12 + i * 0.19), y + 1.5, Math.max(2.4, w * 0.045), '#fff', edge, 1.1);
    ctx.restore();
  }

  function drawSieveCard(ctx, box, on) {
    roundRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = on ? '#c4472e' : '#d5e2dc';
    ctx.lineWidth = on ? 2.5 : 1.5;
    ctx.stroke();
    text(ctx, 'Sieve tube 篩管', box.x + 14, box.y + 18, { size: 15, weight: '700', color: '#c4472e' });
    const labelW = box.w > 300 ? 118 : 0;
    const plot = {
      x: box.x + 12 + labelW,
      y: box.y + 42,
      w: Math.max(80, box.w - labelW - 24),
      h: Math.max(90, box.h - (labelW ? 58 : 100))
    };
    const tubeW = Math.min(plot.w * 0.38, 210);
    const tube = {
      x: plot.x + Math.max(12, (plot.w - tubeW) * 0.42),
      y: plot.y + 8,
      w: tubeW,
      h: plot.h - 20
    };
    const edge = '#8a2618';
    ctx.beginPath();
    ctx.moveTo(tube.x + 8, tube.y);
    ctx.lineTo(tube.x + tube.w - 6, tube.y + 10);
    ctx.lineTo(tube.x + tube.w, tube.y + tube.h * 0.18);
    ctx.lineTo(tube.x + tube.w + 8, tube.y + tube.h * 0.28);
    ctx.lineTo(tube.x + tube.w, tube.y + tube.h * 0.4);
    ctx.lineTo(tube.x + tube.w - 2, tube.y + tube.h * 0.72);
    ctx.lineTo(tube.x + tube.w + 4, tube.y + tube.h);
    ctx.lineTo(tube.x + 4, tube.y + tube.h);
    ctx.lineTo(tube.x - 2, tube.y + tube.h * 0.7);
    ctx.lineTo(tube.x + 2, tube.y + tube.h * 0.42);
    ctx.lineTo(tube.x, tube.y + tube.h * 0.16);
    ctx.closePath();
    ctx.fillStyle = lumenGradient(ctx, tube.x, tube.w, 'phloem', on);
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    sievePlate(ctx, tube.x + 6, tube.y + tube.h * 0.2, tube.w - 10, edge);
    sievePlate(ctx, tube.x + 4, tube.y + tube.h * 0.78, tube.w - 6, edge);
    const stubX = tube.x + tube.w - 4;
    const stubY = tube.y + tube.h * 0.22;
    roundRect(ctx, stubX, stubY, Math.min(36, plot.w * 0.22), tube.h * 0.16, 5);
    ctx.fillStyle = lumenGradient(ctx, stubX, 36, 'phloem', on);
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.stroke();
    sievePlate(ctx, stubX + 4, stubY + tube.h * 0.09, Math.min(28, plot.w * 0.16), edge);
    const comp = {
      x: tube.x + tube.w * 0.42,
      y: tube.y + tube.h * 0.4,
      w: tube.w * 0.7,
      h: tube.h * 0.34
    };
    ctx.beginPath();
    ctx.ellipse(comp.x + comp.w / 2, comp.y + comp.h / 2, comp.w / 2, comp.h / 2, -0.15, 0, Math.PI * 2);
    ctx.fillStyle = '#fff6d4';
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.stroke();
    disk(ctx, comp.x + comp.w * 0.55, comp.y + comp.h * 0.48, Math.max(4, comp.w * 0.08), '#3a2048', null);
    const ink = '#8a2618';
    if (labelW) {
      leader(ctx, tube.x + 8, tube.y + tube.h * 0.2, box.x + 12, box.y + 58, ink);
      notePair(ctx, box.x + 12, box.y + 44, 'sieve plate', '篩板', ink, 'left');
      leader(ctx, tube.x + tube.w * 0.4, tube.y + tube.h * 0.2, box.x + 12, box.y + 98, ink);
      notePair(ctx, box.x + 12, box.y + 84, 'sieve pore', '篩孔', ink, 'left');
      leader(ctx, comp.x + comp.w * 0.2, comp.y + comp.h * 0.7, box.x + 12, box.y + 138, ink);
      notePair(ctx, box.x + 12, box.y + 124, 'companion cell', '伴細胞', ink, 'left');
      leader(ctx, comp.x + comp.w * 0.55, comp.y + comp.h * 0.48, box.x + 12, box.y + 178, ink);
      notePair(ctx, box.x + 12, box.y + 164, 'nucleus', '細胞核', ink, 'left');
    } else {
      notePair(ctx, box.x + 14, box.y + box.h - 52, 'sieve plate 篩板 · sieve pore 篩孔', 'companion cell 伴細胞 · nucleus 細胞核', ink, 'left');
    }
  }

  function localOf(t, step, n) {
    return clamp((t || 0) * n - step, 0, 1);
  }

  function lerpPath(pts, t) {
    if (!pts || pts.length < 2) return pts && pts[0] ? pts[0] : [0, 0];
    const segs = pts.length - 1;
    const f = clamp(t, 0, 0.9999) * segs;
    const i = Math.min(segs - 1, Math.floor(f));
    const u = f - i;
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u];
  }

  function flowDots(ctx, pts, n, speed, size) {
    for (let i = 0; i < n; i++) {
      const t = (animTime * (speed || 0.45) + i / n) % 1;
      const p = lerpPath(pts, t);
      const fade = t < 0.1 ? t / 0.1 : (t > 0.9 ? (1 - t) / 0.1 : 1);
      disk(ctx, p[0], p[1], size || 3, 'rgba(23,110,170,' + (0.28 + fade * 0.55) + ')', null);
    }
  }

  function psiGauge(ctx, x, y, frac, caption) {
    const w = 14;
    const h = 40;
    roundRect(ctx, x, y, w, h, 4);
    ctx.fillStyle = '#eef4f8';
    ctx.fill();
    ctx.strokeStyle = '#7ea4b8';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const fillH = Math.max(4, frac * (h - 6));
    ctx.fillStyle = frac > 0.45 ? BLUE : '#8eb4d0';
    ctx.fillRect(x + 2, y + h - 3 - fillH, w - 4, fillH);
    text(ctx, 'ψ', x + w / 2, y - 8, { align: 'center', size: 12, weight: '700', color: BLUE });
    if (caption) text(ctx, caption, x + w + 6, y + 12, { size: 12, weight: '700', color: BLUE });
  }

  function drawStream(ctx, w, h, api) {
    // Distinct, focused full-canvas animated scene for EVERY step (driven by local 0 -> 1)
    const step = api.step || 0;
    const p = clamp(localOf(api.t, step, stepCount() || 1), 0, 1);
    const tag = api.tag || 'leaf';

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#f4fafd');
    bg.addColorStop(1, '#eef6f1');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.52;

    // Helper for clean textbook-style directional arrow (matching HKDSE Ch10 animations)
    function flowArrow(x1, y1, x2, y2, col) {
      ctx.save();
      ctx.strokeStyle = col || '#176eaa';
      ctx.fillStyle = col || '#176eaa';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      const ang = Math.atan2(y2 - y1, x2 - x1);
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - 10 * Math.cos(ang - 0.45), y2 - 10 * Math.sin(ang - 0.45));
      ctx.lineTo(x2 - 10 * Math.cos(ang + 0.45), y2 - 10 * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (tag === 'leaf' && step === 0) {
      // STEP 1: Water evaporates from wet mesophyll cell surfaces into air space
      const cellR = Math.min(w, h) * 0.16;
      [[cx - cellR * 1.45, cy - 18], [cx + cellR * 1.45, cy - 18], [cx, cy - cellR * 1.1]].forEach(c => {
        // Shimmering thin water film
        ctx.beginPath();
        ctx.arc(c[0], c[1], cellR + 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(78, 168, 224, 0.32)';
        ctx.fill();
        // Green spongy mesophyll cell
        ctx.beginPath();
        ctx.arc(c[0], c[1], cellR, 0, Math.PI * 2);
        ctx.fillStyle = '#b9e5b6';
        ctx.fill();
        ctx.strokeStyle = '#3f8a4b';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      });
      // Evaporating vapour droplets rising & filling the central air space
      for (let i = 0; i < 8; i++) {
        const u = (p + i * 0.125) % 1;
        const angle = (i / 8) * Math.PI * 2;
        const sx = cx + Math.cos(angle) * (cellR * 0.9);
        const sy = cy - 14 + Math.sin(angle) * (cellR * 0.5);
        const ex = cx + Math.cos(angle) * 28;
        const ey = cy + 36 + u * 34;
        disk(ctx, sx + (ex - sx) * u, sy + (ey - sy) * u, 4.5 + u * 2, 'rgba(23,110,170,' + (0.85 - u * 0.4) + ')', '#fff', 1.2);
      }
      text(ctx, 'Water evaporates from thin water film into air space 水分從細胞表面蒸發至氣室', cx, 24, { align: 'center', size: 13, weight: '700', color: '#176eaa' });
      text(ctx, 'Air space 氣室', cx, h - 22, { align: 'center', size: 12, weight: '700', color: TEAL });
    } else if (tag === 'leaf' && step === 1) {
      // STEP 2: Water vapour diffuses out through open stoma into drier outside air
      const stY = cy + 16;
      // Lower epidermis left & right
      roundRect(ctx, 18, stY - 14, cx - 72, 28, 6);
      ctx.fillStyle = '#fae7d4';
      ctx.fill();
      ctx.strokeStyle = '#c89e78';
      ctx.stroke();
      roundRect(ctx, cx + 54, stY - 14, w - cx - 72, 28, 6);
      ctx.fill();
      ctx.stroke();
      // Two kidney-shaped guard cells opening wider with p
      const gap = 14 + p * 12;
      [-1, 1].forEach(side => {
        ctx.beginPath();
        ctx.ellipse(cx + side * (gap + 18), stY, 18, 28, side * 0.12, 0, Math.PI * 2);
        ctx.fillStyle = '#74c87a';
        ctx.fill();
        ctx.strokeStyle = '#245c2e';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      });
      // Sweeping water vapour plumes funneling STRICTLY through the open stomatal pore tunnel (never through guard cells)
      flowArrow(cx, 54, cx, stY - 26, 'rgba(45,130,70,0.45)');
      flowArrow(cx, stY + 28, cx, h - 34, 'rgba(45,130,70,0.65)');
      for (let i = 0; i < 9; i++) {
        const u = (p + i * 0.11) % 1;
        const lane = (i % 3) - 1;
        const vy = 48 + (h - 72) * u;
        // Narrow to fit strictly inside the stomatal pore while passing through stY ± 34
        let spread;
        if (vy < stY - 34) {
          spread = 22 * (1 - (vy - 48) / Math.max(1, stY - 82)) + gap * 0.35;
        } else if (vy <= stY + 34) {
          spread = gap * 0.35;
        } else {
          const outU = (vy - (stY + 34)) / Math.max(1, h - 24 - (stY + 34));
          spread = gap * 0.35 + outU * 44;
        }
        const vx = cx + lane * spread;
        disk(ctx, vx, vy, 4.8 + u * 2, 'rgba(45,130,70,' + (0.9 - u * 0.45) + ')', '#fff', 1.2);
      }
      text(ctx, 'Water vapour diffuses out through open stoma 水汽經氣孔擴散到大氣', cx, 24, { align: 'center', size: 13, weight: '700', color: '#2d8246' });
      text(ctx, 'Drier outside air 較乾燥的外界大氣', cx, h - 18, { align: 'center', size: 12, weight: '700', color: '#c45b1c' });
    } else if (tag === 'leaf' && step === 2) {
      // STEP 3: Mesophyll cell loses water -> vacuole shrinks & water potential drops
      const cw = Math.min(200, w * 0.34);
      const ch = Math.min(140, h * 0.44);
      // Cell wall
      roundRect(ctx, cx - cw / 2 - 40, cy - ch / 2, cw, ch, 26);
      ctx.fillStyle = '#c4ebb8';
      ctx.fill();
      ctx.strokeStyle = '#3f8a4b';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Shrinking blue vacuole as water exits
      const shrink = 1 - p * 0.42;
      roundRect(ctx, cx - cw * 0.34 * shrink - 40, cy - ch * 0.32 * shrink, cw * 0.68 * shrink, ch * 0.64 * shrink, 18);
      ctx.fillStyle = '#6dbbe8';
      ctx.fill();
      // Live Water Potential (ψ) meter dropping on the right
      const gx = cx + cw * 0.5 + 10;
      const gy = cy - 56;
      roundRect(ctx, gx, gy, 28, 112, 8);
      ctx.fillStyle = '#e8f3fb';
      ctx.fill();
      ctx.strokeStyle = '#176eaa';
      ctx.lineWidth = 2;
      ctx.stroke();
      const fillH = Math.max(12, 100 * (1 - p * 0.72));
      ctx.fillStyle = p > 0.5 ? '#d97736' : '#176eaa';
      ctx.fillRect(gx + 4, gy + 106 - fillH, 20, fillH);
      text(ctx, 'ψ drops 水勢下降', gx + 14, gy - 12, { align: 'center', size: 12, weight: '700', color: '#c45b1c' });
      text(ctx, 'Mesophyll cell loses water & its water potential drops 葉肉細胞失水，水勢下降', cx, 24, { align: 'center', size: 13, weight: '700', color: '#c45b1c' });
    } else if (tag === 'leaf' && step === 3) {
      // STEP 4: Water moves from neighbouring cell (high ψ) to this cell (low ψ) by osmosis
      const cw = Math.min(140, w * 0.28);
      const ch = Math.min(120, h * 0.42);
      const lx = cx - cw * 0.72;
      const rx = cx + cw * 0.72;
      // Left neighbour cell (High ψ)
      roundRect(ctx, lx - cw / 2, cy - ch / 2, cw, ch, 22);
      ctx.fillStyle = '#bde6f8';
      ctx.fill();
      ctx.strokeStyle = '#176eaa';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      text(ctx, 'High ψ 高水勢', lx, cy - ch / 2 - 12, { align: 'center', size: 12, weight: '700', color: '#176eaa' });
      // Right cell (Low ψ)
      roundRect(ctx, rx - cw / 2, cy - ch / 2, cw, ch, 22);
      ctx.fillStyle = '#fae8d8';
      ctx.fill();
      ctx.strokeStyle = '#c45b1c';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      text(ctx, 'Low ψ 低水勢', rx, cy - ch / 2 - 12, { align: 'center', size: 12, weight: '700', color: '#c45b1c' });
      // Animated water molecules streaming across membrane from left -> right
      flowArrow(lx + cw * 0.25, cy, rx - cw * 0.25, cy, 'rgba(23,110,170,0.55)');
      for (let i = 0; i < 6; i++) {
        const u = (p + i * 0.16) % 1;
        const mx = lx + (rx - lx) * u;
        const my = cy + ((i % 3) - 1) * 24;
        disk(ctx, mx, my, 6, '#176eaa', '#fff', 1.6);
      }
      text(ctx, 'Water moves from neighbouring cell by osmosis 水分由鄰近細胞經滲透移入', cx, 24, { align: 'center', size: 13, weight: '700', color: '#176eaa' });
    } else if (tag === 'pull' && step === 0) {
      // PULL STEP 1: Water drawn up the xylem vessels from roots to leaves
      const vw = 76;
      const vTop = 44;
      const vBot = h - 32;
      roundRect(ctx, cx - vw / 2 - 10, vTop, vw + 20, vBot - vTop, 10);
      ctx.fillStyle = '#f2c8d8';
      ctx.fill();
      ctx.strokeStyle = '#b85c7e';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      roundRect(ctx, cx - vw / 2, vTop + 4, vw, vBot - vTop - 8, 6);
      ctx.fillStyle = '#3b9ad9';
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const u = (p + i / 6) % 1;
        const my = vBot - 16 - (vBot - vTop - 32) * u;
        disk(ctx, cx, my, 9, '#ffffff', '#0c3d68', 2);
      }
      flowArrow(cx - 56, vBot - 24, cx - 56, vTop + 24, '#176eaa');
      flowArrow(cx + 56, vBot - 24, cx + 56, vTop + 24, '#176eaa');
      text(ctx, '1 · Water drawn up xylem vessels from roots to leaves 蒸騰拉力把水沿導管抽上', cx, 24, { align: 'center', size: 12, weight: '700', color: '#176eaa' });
    } else if (tag === 'pull' && step === 1) {
      // PULL STEP 2: Water enters xylem from adjacent cortex -> ψ gradient across 3 cortex cells
      const cw = Math.min(92, w * 0.18);
      const ch = 72;
      const x0 = w * 0.12;
      const psis = [0.88, 0.56, Math.max(0.18, 0.45 - p * 0.25)];
      for (let i = 0; i < 3; i++) {
        const bx = x0 + i * (cw + 12);
        roundRect(ctx, bx, cy - ch / 2, cw, ch, 14);
        ctx.fillStyle = i === 2 ? '#fae8d8' : '#dceefa';
        ctx.fill();
        ctx.strokeStyle = i === 2 ? '#c45b1c' : '#176eaa';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        // Live ψ bar inside each cortex cell
        const bh = 42 * psis[i];
        ctx.fillStyle = i === 2 ? '#d97736' : '#176eaa';
        ctx.fillRect(bx + cw / 2 - 10, cy + 20 - bh, 20, bh);
        text(ctx, i === 0 ? 'ψ High' : (i === 1 ? 'ψ Mid' : 'ψ Low'), bx + cw / 2, cy - ch / 2 - 10, { align: 'center', size: 11, weight: '700', color: i === 2 ? '#c45b1c' : '#176eaa' });
      }
      // Xylem vessel on right receiving water from cortex cell 3
      const xX = x0 + 3 * (cw + 12) + 12;
      roundRect(ctx, xX, 46, 56, h - 76, 10);
      ctx.fillStyle = '#4ea0d8';
      ctx.fill();
      ctx.strokeStyle = '#176eaa';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      text(ctx, 'Xylem', xX + 28, h - 18, { align: 'center', size: 11, weight: '700', color: '#176eaa' });
      disk(ctx, lerp(x0 + 2 * (cw + 12) + cw / 2, xX + 28, p), cy, 7, '#176eaa', '#fff', 1.6);
      text(ctx, '2 · Water enters xylem → water potential gradient across cortex 形成皮層水勢梯度', cx, 24, { align: 'center', size: 12, weight: '700', color: '#c45b1c' });
    } else if (tag === 'pull' && (step === 2 || step === 3 || step === 4)) {
      // PULL STEPS 3, 4, 5: Distinct zoomed pathways across 2 cortex cells (Cytoplasm vs Vacuole vs Cell Wall)
      const cw = Math.min(180, w * 0.34);
      const ch = Math.min(130, h * 0.44);
      const x1 = cx - cw - 4;
      const x2 = cx + 4;
      const topY = cy - ch / 2;
      [x1, x2].forEach(bx => {
        // Thick cell wall (highlighted in Step 5)
        roundRect(ctx, bx, topY, cw, ch, 18);
        ctx.fillStyle = step === 4 ? '#c7e8c4' : '#e6f2e4';
        ctx.fill();
        ctx.strokeStyle = step === 4 ? '#176eaa' : '#4a8c54';
        ctx.lineWidth = step === 4 ? 5 : 3;
        ctx.stroke();
        // Cytoplasm layer (highlighted in Step 3)
        roundRect(ctx, bx + 10, topY + 10, cw - 20, ch - 20, 12);
        ctx.fillStyle = step === 2 ? '#d4ecfc' : '#f4faf2';
        ctx.fill();
        // Central Vacuole (highlighted in Step 4)
        roundRect(ctx, bx + 32, topY + 28, cw - 64, ch - 56, 14);
        ctx.fillStyle = step === 3 ? '#8ecdf2' : '#d2e9f7';
        ctx.fill();
        ctx.strokeStyle = step === 3 ? '#0c3d68' : '#78b4d8';
        ctx.lineWidth = step === 3 ? 2.6 : 1.4;
        ctx.stroke();
      });
      if (step === 2) {
        // STEP 3: Through CYTOPLASM (weaves around vacuoles inside cell membrane)
        const pts = [[x1 + 18, cy], [x1 + cw * 0.5, topY + 18], [cx, cy - 22], [x2 + cw * 0.5, topY + 18], [x2 + cw - 18, cy]];
        flowDots(ctx, pts, 7, 0.55, 6);
        text(ctx, '3 · Pathway 1: Water moves through CYTOPLASM by osmosis 經細胞質滲透', cx, 24, { align: 'center', size: 12, weight: '700', color: '#176eaa' });
      } else if (step === 3) {
        // STEP 4: Through VACUOLES (straight across central vacuoles)
        const pts = [[x1 + 24, cy], [x1 + cw * 0.5, cy], [cx, cy], [x2 + cw * 0.5, cy], [x2 + cw - 24, cy]];
        flowDots(ctx, pts, 7, 0.55, 6.5);
        text(ctx, '4 · Pathway 2: Water moves straight through VACUOLES by osmosis 經液泡滲透', cx, 24, { align: 'center', size: 12, weight: '700', color: '#0c3d68' });
      } else {
        // STEP 5: Through CELL WALLS (strictly along outer cell wall perimeter)
        const pts = [[x1 + 6, topY + ch - 12], [x1 + 6, topY + 4], [x1 + cw - 4, topY + 4], [x2 + 4, topY + 4], [x2 + cw - 6, topY + 4], [x2 + cw - 6, topY + ch - 12]];
        flowDots(ctx, pts, 8, 0.55, 6);
        text(ctx, '5 · Pathway 3: Water travels freely along CELL WALLS 經細胞壁自由移動', cx, 24, { align: 'center', size: 12, weight: '700', color: '#2d8246' });
      }
    } else if (tag === 'pull' && step === 5) {
      // PULL STEP 6: Water drawn from root hair cell into neighbouring cortex cell -> root hair ψ drops
      const rhX = w * 0.16;
      const coX = w * 0.56;
      // Root hair cell (left) losing water
      roundRect(ctx, rhX, cy - 36, w * 0.30, 72, 20);
      ctx.fillStyle = '#fae8d8';
      ctx.fill();
      ctx.strokeStyle = '#c45b1c';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      // Cortex cell (right) pulling water
      roundRect(ctx, coX, cy - 44, w * 0.28, 88, 18);
      ctx.fillStyle = '#dceefa';
      ctx.fill();
      ctx.strokeStyle = '#176eaa';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      disk(ctx, lerp(rhX + w * 0.15, coX + w * 0.14, p), cy, 7, '#176eaa', '#fff', 1.6);
      text(ctx, 'Root hair ψ drops 根毛水勢下降', rhX + w * 0.15, cy + 54, { align: 'center', size: 11, weight: '700', color: '#c45b1c' });
      text(ctx, 'Neighbouring cortex 鄰近皮層', coX + w * 0.14, cy + 62, { align: 'center', size: 11, weight: '700', color: '#176eaa' });
      text(ctx, '6 · Water drawn from root hair to cortex → root hair ψ becomes lower 根毛失水，水勢下降', cx, 24, { align: 'center', size: 12, weight: '700', color: '#c45b1c' });
    } else {
      // PULL STEP 7 (From soil into root hair) OR MINERALS (Active transport into root hair)
      const isMin = tag === 'mineral';
      roundRect(ctx, 20, 46, w * 0.34, h - 76, 14);
      ctx.fillStyle = '#dceefa';
      ctx.fill();
      // Soil particles with surrounding blue water film (matching Absorption of water in plants)
      [[0.10, 0.32], [0.22, 0.42], [0.12, 0.68], [0.24, 0.76]].forEach(sp => {
        disk(ctx, w * sp[0], h * sp[1], 16, 'rgba(78, 168, 224, 0.38)', null);
        disk(ctx, w * sp[0], h * sp[1], 11, '#b98b56', '#8a6236', 1.6);
      });
      // Elongated root hair projection reaching into soil
      roundRect(ctx, w * 0.28, cy - 22, w * 0.56, 44, 18);
      ctx.fillStyle = '#f8e6d4';
      ctx.fill();
      ctx.strokeStyle = '#b48058';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Large central vacuole inside root hair
      roundRect(ctx, w * 0.34, cy - 12, w * 0.44, 24, 10);
      ctx.fillStyle = 'rgba(116, 185, 232, 0.42)';
      ctx.fill();
      const dotColor = isMin ? '#d97736' : '#176eaa';
      flowArrow(w * 0.16, cy - 34, w * 0.62, cy - 34, dotColor);
      for (let i = 0; i < 6; i++) {
        const u = (p + i * 0.16) % 1;
        disk(ctx, w * (0.14 + 0.62 * u), cy, 6.5, dotColor, '#fff', 1.5);
      }
      text(ctx, 'Soil water film 土壤水膜', w * 0.17, h - 18, { align: 'center', size: 11, weight: '700', color: '#176eaa' });
      text(ctx, 'Root hair cell 根毛細胞', w * 0.56, cy + 38, { align: 'center', size: 11, weight: '700', color: '#8a5c32' });
      text(ctx, isMin ? 'Minerals absorbed by active transport → lowers ψ → more osmosis 主動運輸吸收礦物質' : '7 · Soil water (higher ψ) enters root hair cell (lower ψ) by osmosis 土壤水經滲透進入根毛', cx, 24, { align: 'center', size: 12, weight: '700', color: dotColor });
    }
  }

  function drawTemplateTree(ctx, b, tag) {
    // Framed vertical plant overview card
    roundRect(ctx, b.x, b.y, b.w, b.h, 14);
    const sky = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    sky.addColorStop(0, '#eef7fd');
    sky.addColorStop(0.68, '#f8fbf5');
    sky.addColorStop(0.681, '#e8d7b4');
    sky.addColorStop(1, '#d8c094');
    ctx.fillStyle = sky;
    ctx.fill();
    ctx.strokeStyle = '#cfe0d8';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const soilY = b.y + b.h * 0.68;
    const tx = b.x + b.w * 0.5;
    // Organic branching roots
    ctx.strokeStyle = '#7c5330';
    ctx.lineCap = 'round';
    [[-30, 26, 2.2], [-14, 42, 2.4], [0, 48, 2.6], [16, 40, 2.4], [32, 24, 2.0], [-22, 16, 1.5], [24, 15, 1.5]].forEach(r => {
      ctx.lineWidth = r[2];
      ctx.beginPath();
      ctx.moveTo(tx, soilY + 2);
      ctx.quadraticCurveTo(tx + r[0] * 0.45, soilY + r[1] * 0.45, tx + r[0], soilY + r[1]);
      ctx.stroke();
    });
    // Tapered trunk with bark gradient
    const trunkTop = b.y + b.h * 0.34;
    const trunkGrad = ctx.createLinearGradient(tx - 10, 0, tx + 10, 0);
    trunkGrad.addColorStop(0, '#6e4526');
    trunkGrad.addColorStop(0.55, '#8c5c36');
    trunkGrad.addColorStop(1, '#5a361c');
    ctx.fillStyle = trunkGrad;
    ctx.beginPath();
    ctx.moveTo(tx - 6, trunkTop);
    ctx.lineTo(tx + 6, trunkTop);
    ctx.lineTo(tx + 10, soilY + 4);
    ctx.lineTo(tx - 10, soilY + 4);
    ctx.closePath();
    ctx.fill();

    // Layered lush canopy with depth
    const crownY = b.y + b.h * 0.23;
    const puffs = [
      [-24, 14, 26, 22, '#2d8246'],
      [24, 14, 26, 22, '#2d8246'],
      [0, -14, 32, 26, '#399e57'],
      [-18, -2, 24, 20, '#46b065'],
      [18, 0, 24, 20, '#3da55b'],
      [0, 12, 30, 20, '#339250']
    ];
    puffs.forEach(p => {
      ctx.beginPath();
      ctx.ellipse(tx + p[0], crownY + p[1], p[2], p[3], 0, 0, Math.PI * 2);
      ctx.fillStyle = p[4];
      ctx.fill();
    });

    // Animated blue water-stream indicator rising inside trunk
    const streamTop = crownY + 8;
    const streamBot = soilY + 26;
    ctx.strokeStyle = 'rgba(30, 125, 200, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx, streamBot);
    ctx.lineTo(tx, streamTop);
    ctx.stroke();
    flowDots(ctx, [[tx, streamBot], [tx, streamTop]], 5, 0.35, 2.8);

    // Clean zone indicators
    text(ctx, 'Transpiration 蒸騰', tx, b.y + 16, { align: 'center', size: 11, weight: '700', color: '#245b38' });
    text(ctx, 'Water uptake 吸水', tx, b.y + b.h - 14, { align: 'center', size: 11, weight: '700', color: '#6e4e2a' });
  }

  function drawTemplateColumn(ctx, col, leaf, root, tag, step, local) {
    const x = col.x;
    const y = col.y;
    const w = col.w;
    const h = col.h;
    ctx.fillStyle = '#d98bb0';
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = '#c56a98';
    ctx.lineWidth = 1;
    ctx.stroke();
    const leafJoinY = leaf.y + leaf.h * 0.42;
    const rootJoinY = root.y + root.h * 0.42;
    ctx.fillStyle = '#d98bb0';
    ctx.fillRect(x + w - 2, leafJoinY - 4, leaf.x - x - w + 8, 8);
    ctx.fillRect(x + w - 2, rootJoinY - 3, 18, 6);
    const moving = tag === 'pull' || (tag === 'leaf' && step >= 4) || tag === 'mineral';
    if (moving) {
      flowDots(ctx, [[x + w / 2, y + h - 10], [x + w / 2, y + 12]], tag === 'pull' && step === 0 ? 10 : 7, 0.4, 2.8);
    } else {
      for (let i = 0; i < 5; i++) {
        arrow(ctx, x + w / 2, y + h * (0.86 - i * 0.14), x + w / 2, y + h * (0.86 - i * 0.14) - 10, 'rgba(23,110,170,0.35)', 1.2, 4);
      }
    }
    text(ctx, 'xylem 木質部', x + w / 2, y - 2, { align: 'center', size: 11, weight: '700', color: '#a85a28' });
  }

  function mesoPack(ctx, x, y, w, h, hot) {
    roundRect(ctx, x, y, w, h, 4);
    ctx.fillStyle = hot ? '#dcefe4' : '#eef6f2';
    ctx.fill();
    ctx.strokeStyle = '#6faf7a';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    disk(ctx, x + w * 0.62, y + h * 0.42, Math.max(2.2, Math.min(4, w * 0.12)), '#6b3f8c', null);
  }

  function drawTemplateLeaf(ctx, b, tag, step, local) {
    const on = tag === 'leaf';
    const x = b.x;
    const y = b.y;
    const w = b.w;
    const h = b.h;
    // Background air space inside leaf
    roundRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = '#edf6fc';
    ctx.fill();
    ctx.strokeStyle = '#9bb8ad';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 1. Upper cuticle & upper epidermis
    const epiH = Math.max(12, h * 0.11);
    const epiN = 8;
    const epiW = w / epiN;
    for (let i = 0; i < epiN; i++) {
      roundRect(ctx, x + i * epiW + 0.5, y + 2, epiW - 1, epiH, 3);
      ctx.fillStyle = '#fae7d4';
      ctx.fill();
      ctx.strokeStyle = '#c89e78';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // 2. Columnar palisade mesophyll layer
    const palY = y + epiH + 3;
    const palH = h * 0.29;
    const palN = 10;
    const palW = w / palN;
    for (let i = 0; i < palN; i++) {
      roundRect(ctx, x + i * palW + 1, palY, palW - 2, palH, 5);
      ctx.fillStyle = '#b9e3b8';
      ctx.fill();
      ctx.strokeStyle = '#4e8f57';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Chloroplasts along inner wall
      for (let k = 0; k < 3; k++) {
        disk(ctx, x + i * palW + 4.5, palY + 6 + k * (palH - 12) / 2, 1.8, '#2f7a3c', null);
        disk(ctx, x + (i + 1) * palW - 4.5, palY + 6 + k * (palH - 12) / 2, 1.8, '#2f7a3c', null);
      }
    }

    // 3. Irregular rounded spongy mesophyll cells with large intercellular air space above stoma
    const spongyTop = palY + palH + 4;
    const lowerY = y + h - epiH - 3;
    const spH = lowerY - spongyTop;
    const spongyCells = [
      [0.34, 0.24, 0.085, 0.22],
      [0.48, 0.22, 0.095, 0.21],
      [0.64, 0.24, 0.09, 0.22],
      [0.82, 0.24, 0.095, 0.22],
      [0.36, 0.64, 0.09, 0.22],
      [0.50, 0.56, 0.085, 0.20],
      [0.86, 0.62, 0.09, 0.22]
    ];
    spongyCells.forEach((sc, idx) => {
      const cx = x + w * sc[0];
      const cy = spongyTop + spH * sc[1];
      const rx = w * sc[2];
      const ry = spH * sc[3];
      const hotCell = on && ((step === 0 && idx === 5) || (step === 2 && idx === 5) || (step === 3 && idx === 4));
      // Thin water film around spongy cell
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx + 2.5, ry + 2.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(130, 195, 240, 0.35)';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, (idx % 2 === 0 ? 0.15 : -0.15), 0, Math.PI * 2);
      ctx.fillStyle = hotCell ? '#dff2ff' : '#cdecc5';
      ctx.fill();
      ctx.strokeStyle = hotCell ? BLUE : '#5c9c64';
      ctx.lineWidth = hotCell ? 2 : 1.3;
      ctx.stroke();
      disk(ctx, cx - rx * 0.45, cy - ry * 0.2, 2, '#3a8446', null);
      disk(ctx, cx + rx * 0.42, cy + ry * 0.25, 2, '#3a8446', null);
    });

    // 4. Vascular bundle (leaf vein: xylem on top, phloem below)
    const vx = x + w * 0.16;
    const vy = spongyTop + spH * 0.48;
    const vr = Math.min(w * 0.125, spH * 0.46);
    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.fillStyle = '#e2f2e6';
    ctx.fill();
    ctx.strokeStyle = '#5c9c64';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(vx, vy, vr * 0.74, Math.PI, 0);
    ctx.lineTo(vx - vr * 0.74, vy);
    ctx.fillStyle = '#f4c2d6';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(vx, vy, vr * 0.74, 0, Math.PI);
    ctx.fillStyle = '#c9b6e4';
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI + (i / 5) * Math.PI;
      disk(ctx, vx + Math.cos(a) * vr * 0.38, vy - 2 + Math.sin(a) * vr * 0.24, 2.2, '#e288aa', null);
    }

    // 5. Lower epidermis with realistic kidney-shaped guard cells forming the stoma
    const stomaX = x + w * 0.67;
    const stomaY = lowerY + epiH * 0.52;
    const poreHalf = 7;
    for (let i = 0; i < epiN; i++) {
      const ex = x + i * epiW + 0.5;
      if (ex + epiW > stomaX - 24 && ex < stomaX + 24) continue;
      roundRect(ctx, ex, lowerY, epiW - 1, epiH, 3);
      ctx.fillStyle = '#fae7d4';
      ctx.fill();
      ctx.strokeStyle = '#c89e78';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Left & right kidney-shaped guard cells
    [-1, 1].forEach(side => {
      const gx = stomaX + side * (poreHalf + 8);
      ctx.save();
      ctx.translate(gx, stomaY);
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, epiH * 0.58, side * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = '#7ec87f';
      ctx.fill();
      ctx.strokeStyle = '#2d6e38';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Thickened inner wall facing stomatal pore
      ctx.beginPath();
      ctx.arc(-side * 2, 0, epiH * 0.45, side === -1 ? -0.9 : Math.PI - 0.9, side === -1 ? 0.9 : Math.PI + 0.9);
      ctx.strokeStyle = '#1f5428';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      disk(ctx, side * 2, -2, 1.6, '#235e2d', null);
      disk(ctx, side * 2, 2.5, 1.6, '#235e2d', null);
      ctx.restore();
    });

    // Clean labels
    text(ctx, 'xylem', vx, vy - vr * 0.3, { align: 'center', size: 10, weight: '700', color: '#7a3a58' });
    text(ctx, 'phloem', vx, vy + vr * 0.36, { align: 'center', size: 10, weight: '700', color: '#5a3a78' });
    text(ctx, 'air space 氣室', stomaX, spongyTop + spH * 0.64, { align: 'center', size: 11, weight: '600', color: TEAL });
    text(ctx, 'stoma 氣孔', stomaX + 26, lowerY + epiH + 10, { size: 11, weight: '600', color: TEAL });
    text(ctx, 'palisade 柵狀葉肉', x + w - 6, palY + palH * 0.5, { align: 'right', size: 10, weight: '600', color: '#245b38' });

    if (!on) return;
    const p = local;
    const cellX = x + w * 0.50;
    const cellY = spongyTop + spH * 0.56;
    const neighX = x + w * 0.36;
    const neighY = spongyTop + spH * 0.64;
    if (step === 0) {
      for (let i = 0; i < 10; i++) {
        const cycle = (animTime * 0.55 + i * 0.1) % 1;
        const x0 = cellX + ((i % 3) - 1) * 14;
        const y0 = cellY + ((i % 2) - 0.5) * 10;
        const x1 = stomaX + ((i % 5) - 2) * 8;
        const y1 = spongyTop + spH * 0.72;
        const out = cycle > 0.6;
        const t2 = out ? (cycle - 0.6) / 0.4 : cycle / 0.6;
        const px = out ? x1 + (stomaX - x1) * t2 : x0 + (x1 - x0) * t2;
        const py = out ? y1 + (lowerY + epiH + 6 - y1) * t2 : y0 + (y1 - y0) * t2;
        const fade = cycle < 0.08 ? cycle / 0.08 : (cycle > 0.9 ? (1 - cycle) / 0.1 : 1);
        disk(ctx, px, py, 2.3 + (i % 3) * 0.6, 'rgba(23,110,170,' + (0.25 + fade * 0.65) + ')', null);
      }
    } else if (step === 1) {
      const path = [
        [cellX + 8, cellY + 4],
        [stomaX - 6, spongyTop + spH * 0.68],
        [stomaX, lowerY + epiH + 6]
      ];
      flowDots(ctx, path, 8, 0.5, 3.2);
    } else if (step === 2) {
      flowDots(ctx, [[cellX, cellY], [stomaX - 4, spongyTop + spH * 0.68]], 6, 0.5, 2.8);
      psiGauge(ctx, cellX + 26, cellY - 14, 1 - p, p < 0.5 ? 'ψ high 水勢高' : 'ψ low 水勢下降');
    } else if (step === 3) {
      psiGauge(ctx, neighX - 24, neighY - 22, 0.85, 'ψ high');
      psiGauge(ctx, cellX + 24, cellY - 18, 0.22, 'ψ low');
      flowDots(ctx, [[neighX + 8, neighY], [cellX - 6, cellY]], 7, 0.48, 3);
    } else {
      flowDots(ctx, [[vx + vr * 0.5, vy], [neighX, neighY], [cellX, cellY], [stomaX, lowerY + epiH + 4]], 9, 0.42, 3);
      text(ctx, 'transpiration pull 蒸騰拉力', vx + vr + 8, vy - 12, { size: 11, weight: '700', color: BLUE });
    }
  }

  function drawTemplateRoot(ctx, b, tag, step, local) {
    const on = tag === 'pull' || tag === 'mineral';
    const x = b.x;
    const y = b.y + 4;
    const h = b.h - 8;
    const cellW = Math.min(52, b.w * 0.16);
    const cellH = Math.min(28, h * 0.28);
    for (let i = 0; i < 3; i++) {
      const cx = x + 8 + i * (cellW + 4);
      const cy = y + h * 0.32;
      roundRect(ctx, cx, cy, cellW, cellH, 10);
      ctx.fillStyle = on && ((tag === 'pull' && step >= 2 && step <= 4 && i === (step === 4 ? 0 : step === 3 ? 1 : 2)) || tag === 'mineral') ? '#dcefe4' : '#eef6f2';
      ctx.fill();
      ctx.strokeStyle = '#6faf7a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      roundRect(ctx, cx + 6, cy + 6, cellW - 12, cellH - 12, 8);
      ctx.fillStyle = 'rgba(126,182,214,0.35)';
      ctx.fill();
    }
    const epiX = x + 8 + 3 * (cellW + 4);
    const epiY = y + h * 0.18;
    roundRect(ctx, epiX, epiY, 18, h * 0.62, 3);
    ctx.fillStyle = '#f7e6d8';
    ctx.fill();
    ctx.strokeStyle = '#c4a27a';
    ctx.stroke();
    const hairY = epiY + h * 0.28;
    ctx.fillStyle = '#f7e6d8';
    roundRect(ctx, epiX + 16, hairY, Math.min(70, b.w * 0.22), 10, 5);
    ctx.fill();
    ctx.strokeStyle = '#c4a27a';
    ctx.stroke();
    const soilX = epiX + 16 + Math.min(70, b.w * 0.22) - 8;
    const soilW = b.x + b.w - soilX - 6;
    ctx.fillStyle = '#cfe4f4';
    roundRect(ctx, soilX, y + 4, soilW, h - 8, 8);
    ctx.fill();
    const rocks = [[0.18, 0.22], [0.46, 0.18], [0.72, 0.28], [0.3, 0.48], [0.58, 0.52], [0.82, 0.46], [0.2, 0.72], [0.48, 0.7], [0.74, 0.68]];
    rocks.forEach(r => {
      roundRect(ctx, soilX + soilW * r[0], y + 8 + (h - 16) * r[1], 16, 12, 4);
      ctx.fillStyle = '#c49a62';
      ctx.fill();
    });
    text(ctx, 'cortex 皮層', x + 8, y + 12, { size: 11, weight: '700', color: TEAL });
    text(ctx, 'root hair 根毛', epiX + 20, hairY - 8, { size: 11, weight: '700', color: TEAL });
    text(ctx, 'soil 土壤', soilX + soilW - 8, y + 16, { align: 'right', size: 11, weight: '700', color: '#8a6a32' });
    if (tag === 'pull') {
      const p = local;
      const midY = y + h * 0.46;
      const c0 = x + 8 + cellW * 0.5;
      const c1 = x + 8 + (cellW + 4) + cellW * 0.5;
      const c2 = x + 8 + 2 * (cellW + 4) + cellW * 0.5;
      const xyl = x + 2;
      if (step === 0) {
        flowDots(ctx, [[c0, midY], [xyl, midY]], 5, 0.4, 2.6);
      } else if (step === 1) {
        psiGauge(ctx, c2 + 8, y + 18, 0.9, 'ψ high');
        psiGauge(ctx, c0 - 4, y + 18, 0.25 - p * 0.1, 'ψ falls');
        flowDots(ctx, [[c2, midY], [c1, midY], [c0, midY], [xyl, midY]], 8, 0.42, 3);
      } else if (step === 2) {
        flowDots(ctx, [[c2, midY], [c1, midY], [c0, midY]], 7, 0.45, 3);
        text(ctx, 'cytoplasm 細胞質', x + 8, y + h - 6, { size: 12, weight: '700', color: BLUE });
      } else if (step === 3) {
        flowDots(ctx, [[c2, midY + 2], [c1, midY + 2], [c0, midY + 2]], 6, 0.4, 3.4);
        text(ctx, 'vacuole 液泡', x + 8, y + h - 6, { size: 12, weight: '700', color: BLUE });
      } else if (step === 4) {
        flowDots(ctx, [[c2, midY - 12], [c1, midY - 12], [c0, midY - 12]], 6, 0.48, 2.6);
        flowDots(ctx, [[c2, midY + 12], [c1, midY + 12], [c0, midY + 12]], 6, 0.48, 2.6);
        text(ctx, 'cell wall 細胞壁', x + 8, y + h - 6, { size: 12, weight: '700', color: BLUE });
      } else if (step === 5) {
        psiGauge(ctx, epiX - 8, hairY - 36, 1 - p, p < 0.45 ? 'root hair ψ' : 'ψ lower 水勢較低');
        flowDots(ctx, [[epiX + 8, hairY + 5], [c2, midY]], 6, 0.42, 3);
      } else {
        flowDots(ctx, [[soilX + 18, hairY + 5], [epiX + 22, hairY + 5], [c2, midY], [c0, midY]], 9, 0.45, 3);
      }
    }
    if (tag === 'mineral') {
      const p = local;
      for (let i = 0; i < 3; i++) {
        const px = soilX + 24 - p * (soilX + 10 - (x + cellW));
        disk(ctx, px, hairY - 6 + i * 8, 3.5, ORANGE, null);
      }
      if (p > 0.4) arrow(ctx, soilX + 8, hairY + 16, epiX + 18, hairY + 16, BLUE, 2, 7);
      text(ctx, 'active transport 主動運輸', x + 8, y + h - 4, { size: 12, weight: '700', color: ORANGE });
    }
  }

  function twoColumns(w, h) {
    const stack = w < 300;
    if (stack) {
      const bh = (h - 58) / 2;
      return { stack: true, cols: [{ x: 10, y: 36, w: w - 20, h: bh }, { x: 10, y: 44 + bh, w: w - 20, h: bh }] };
    }
    const gap = 12;
    const colW = (w - 16 - gap) / 2;
    return { stack: false, cols: [{ x: 8, y: 28, w: colW, h: h - 36 }, { x: 8 + colW + gap, y: 28, w: colW, h: h - 36 }] };
  }

  function clock(ctx, w, t, total, unit) {
    text(ctx, 'Same time 同一時間  ' + (t * total).toFixed(1) + ' / ' + total.toFixed(1) + ' ' + unit, w / 2, 16, { align: 'center', size: 14, weight: '700', color: TEAL });
  }

  function drawLoss(ctx, w, h, api) {
    const t = api.t || 0;
    clock(ctx, w, t, 3, 'h');
    const cols = twoColumns(w, h).cols;
    [{ leafy: true, loss: 1.8 }, { leafy: false, loss: 0.3 }].forEach((spec, i) => {
      const col = cols[i];
      const on = (spec.leafy && api.focus === 'leaves') || (!spec.leafy && api.focus === 'bare') || api.focus === 'mass' || api.focus === 'jar';
      drawJar(ctx, col, spec, t, on, api.focus);
    });
  }

  function drawJar(ctx, col, spec, t, on, focus) {
    const x = col.x;
    const y = col.y;
    const w = col.w;
    const h = col.h;
    text(ctx, spec.leafy ? 'Leaves on 有葉' : 'Leaves removed 除去葉', x + w / 2, y + 8, { align: 'center', size: 14, weight: '700', color: on ? BLUE : INK });
    const jx = x + w * 0.18;
    const jy = y + 28;
    const jw = w * 0.64;
    const jh = Math.min(h * 0.7, Math.max(72, h - 90));
    ctx.beginPath();
    ctx.moveTo(jx, jy + jh);
    ctx.lineTo(jx, jy + jh * 0.35);
    ctx.quadraticCurveTo(jx, jy, jx + jw / 2, jy);
    ctx.quadraticCurveTo(jx + jw, jy, jx + jw, jy + jh * 0.35);
    ctx.lineTo(jx + jw, jy + jh);
    ctx.closePath();
    ctx.fillStyle = 'rgba(214,239,255,0.35)';
    ctx.fill();
    ctx.strokeStyle = focus === 'jar' ? BLUE : '#7ea4b8';
    ctx.lineWidth = focus === 'jar' ? 3 : 2;
    ctx.stroke();
    hot({ id: 'jar', x: jx, y: jy, w: jw, h: jh });
    const sx = jx + jw / 2;
    ctx.strokeStyle = '#2f6a3e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, jy + jh - 8);
    ctx.lineTo(sx, jy + jh * 0.42);
    ctx.stroke();
    if (spec.leafy) {
      [[-18, 0.5], [16, 0.58], [-8, 0.68]].forEach(leaf => {
        ctx.beginPath();
        ctx.ellipse(sx + leaf[0], jy + jh * leaf[1], 16, 8, leaf[0] > 0 ? 0.4 : -0.4, 0, Math.PI * 2);
        ctx.fillStyle = focus === 'leaves' ? '#b7e4c7' : '#3d8a78';
        ctx.fill();
      });
      hot({ id: 'leaves', x: sx - 36, y: jy + jh * 0.4, w: 72, h: jh * 0.4 });
    } else {
      hot({ id: 'bare', x: sx - 20, y: jy + jh * 0.4, w: 40, h: jh * 0.45 });
    }
    if (spec.leafy) {
      for (let i = 0; i < 5; i++) {
        disk(ctx, jx + 14 + (i % 3) * 16, jy + 24 + Math.floor(i / 3) * 18, 4, 'rgba(23,110,170,' + (0.15 + t * 0.7) + ')', null);
      }
    }
    const mass = 15 - spec.loss * t;
    roundRect(ctx, x + 8, y + h - 46, w - 16, 34, 8);
    ctx.fillStyle = focus === 'mass' ? '#d6efff' : '#fff';
    ctx.fill();
    ctx.strokeStyle = focus === 'mass' ? BLUE : '#d5e2dc';
    ctx.stroke();
    text(ctx, mass.toFixed(1) + ' g', x + w / 2, y + h - 29, { align: 'center', size: 16, weight: '700', color: INK });
    hot({ id: 'mass', x: x + 8, y: y + h - 46, w: w - 16, h: 34 });
  }

  function drawJelly(ctx, w, h, api) {
    const t = api.t || 0;
    clock(ctx, w, t, 24, 'h');
    const leaves = [
      { id: 'none', en: 'No jelly', zh: '沒有凡士林', loss: 0.70, upper: false, lower: false },
      { id: 'upper', en: 'Upper', zh: '上表面', loss: 0.58, upper: true, lower: false },
      { id: 'lower', en: 'Lower', zh: '下表面', loss: 0.16, upper: false, lower: true },
      { id: 'both', en: 'Both', zh: '兩面', loss: 0.05, upper: true, lower: true }
    ];
    const gap = 8;
    const top = 32;
    const leafH = Math.min(220, h * 0.52);
    const plotLeft = 32;
    const colW = (w - plotLeft - 12 - gap * 3) / 4;
    const base = top + leafH + 16;
    const axisH = Math.max(48, h - base - 22);
    ctx.strokeStyle = '#9bb8ad';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(plotLeft, base);
    ctx.lineTo(plotLeft, base + axisH);
    ctx.lineTo(w - 12, base + axisH);
    ctx.stroke();
    text(ctx, '0.8', plotLeft - 4, base + 4, { align: 'right', size: 11, color: '#5b706b' });
    text(ctx, '0', plotLeft - 4, base + axisH, { align: 'right', size: 11, color: '#5b706b' });
    leaves.forEach((leaf, i) => {
      const x = plotLeft + 8 + i * (colW + gap);
      const on = api.focus === leaf.id;
      roundRect(ctx, x, top, colW, leafH, 10);
      ctx.fillStyle = '#e7f6ef';
      ctx.fill();
      ctx.strokeStyle = on ? BLUE : '#7eaa86';
      ctx.lineWidth = on ? 3 : 1.5;
      ctx.stroke();
      if (leaf.upper) {
        ctx.fillStyle = GOLD;
        ctx.fillRect(x + 6, top + 6, colW - 12, 8);
      }
      if (leaf.lower) {
        ctx.fillStyle = GOLD;
        ctx.fillRect(x + 6, top + leafH - 14, colW - 12, 8);
      }
      text(ctx, leaf.en, x + colW / 2, top + leafH / 2 - 4, { align: 'center', size: 12, weight: '700' });
      text(ctx, leaf.zh, x + colW / 2, top + leafH / 2 + 12, { align: 'center', size: 11, color: TEAL });
      hot({ id: leaf.id, x: x, y: top, w: colW, h: leafH });
      const bh = axisH * (leaf.loss / 0.8) * t;
      const bx = x + colW * 0.22;
      ctx.fillStyle = on ? BLUE : '#3d8a78';
      ctx.fillRect(bx, base + axisH - bh, colW * 0.56, bh);
      const val = (leaf.loss * t).toFixed(2);
      const inside = bh > 18;
      text(ctx, val, x + colW / 2, inside ? base + axisH - bh + 14 : base + axisH - bh - 8, { align: 'center', size: 12, weight: '700', color: inside ? '#fff' : INK });
    });
  }

  function drawCobalt(ctx, w, h, api) {
    const t = api.t || 0;
    clock(ctx, w, t, 10, 'min');
    const cols = twoColumns(w, h).cols;
    [{ id: 'paper-upper', en: 'Upper surface', zh: '上表面', pink: 0.28 }, { id: 'paper-lower', en: 'Lower surface', zh: '下表面', pink: 1 }].forEach((spec, i) => {
      const col = cols[i];
      const on = api.focus === spec.id;
      text(ctx, spec.en + ' ' + spec.zh, col.x + col.w / 2, col.y + 16, { align: 'center', size: 15, weight: '700', color: on ? BLUE : INK });
      const px = col.x + col.w * 0.2;
      const py = col.y + col.h * 0.28;
      const pw = col.w * 0.6;
      const ph = col.h * 0.42;
      roundRect(ctx, px, py, pw, ph, 8);
      const mix = t * spec.pink;
      ctx.fillStyle = mixColor('#2a62b5', '#e48aa8', mix);
      ctx.fill();
      ctx.strokeStyle = on ? BLUE : '#1d4e89';
      ctx.lineWidth = on ? 3 : 1.5;
      ctx.stroke();
      text(ctx, 'cobalt chloride paper', px + pw / 2, py + ph / 2 - 8, { align: 'center', size: 13, weight: '700', color: '#fff' });
      text(ctx, '氯化鈷試紙', px + pw / 2, py + ph / 2 + 12, { align: 'center', size: 13, weight: '700', color: '#fff' });
      hot({ id: spec.id, x: px, y: py, w: pw, h: ph });
    });
  }

  function mixColor(a, b, t) {
    const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
    const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
    return 'rgb(' + c.join(',') + ')';
  }

  function drawPotometer(ctx, w, h, api) {
    const t = api.t || 0;
    clock(ctx, w, t, 10, 'min');
    const cols = twoColumns(w, h).cols;
    (api.pair || []).forEach((spec, i) => drawMeter(ctx, cols[i], spec, t, api.focus));
  }

  function drawMeter(ctx, col, spec, t, focus) {
    const x = col.x;
    const y = col.y;
    const w = col.w;
    const h = col.h;
    text(ctx, spec.en + ' ' + spec.zh, x + w / 2, y + 12, { align: 'center', size: 15, weight: '700' });
    const capY = y + 62;
    const x0 = x + 30;
    const x1 = x + w - 30;
    disk(ctx, x0, capY, 16, focus === 'reservoir' ? '#d6efff' : '#d9ecdf', focus === 'reservoir' ? BLUE : '#7ea892', focus === 'reservoir' ? 3 : 2);
    hotCircle('reservoir', x0, capY, 18);
    ctx.fillStyle = '#e8eef0';
    roundRect(ctx, x0, capY - 8, x1 - x0, 16, 8);
    ctx.fill();
    const taken = spec.cm * t;
    const bubble = x0 + (x1 - x0) * (taken / 10);
    ctx.fillStyle = '#7eb6d6';
    roundRect(ctx, bubble, capY - 8, Math.max(0, x1 - bubble), 16, 8);
    ctx.fill();
    disk(ctx, bubble, capY, 8, focus === 'bubble' ? '#fff' : '#f7fbff', focus === 'bubble' ? BLUE : INK, focus === 'bubble' ? 3 : 1.5);
    hotCircle('bubble', bubble, capY, 12);
    ctx.strokeStyle = '#9bb8ad';
    ctx.lineWidth = 1;
    for (let cm = 0; cm <= 10; cm += 2) {
      const tx = x0 + (x1 - x0) * (cm / 10);
      ctx.beginPath();
      ctx.moveTo(tx, capY + 12);
      ctx.lineTo(tx, capY + 18);
      ctx.stroke();
      text(ctx, String(cm), tx, capY + 28, { align: 'center', size: 10, color: '#5b706b' });
    }
    const sx = x1;
    const sy = capY - 8;
    ctx.strokeStyle = focus === 'seal' ? BLUE : GOLD;
    ctx.lineWidth = focus === 'seal' ? 4 : 3;
    ctx.beginPath();
    ctx.moveTo(sx - 6, sy);
    ctx.lineTo(sx + 6, sy - 10);
    ctx.stroke();
    hot({ id: 'seal', x: sx - 14, y: sy - 18, w: 28, h: 24 });
    ctx.strokeStyle = '#2f6a3e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 10);
    ctx.lineTo(sx, y + 28);
    ctx.stroke();
    [[-14, 36], [12, 48], [-6, 62]].forEach(leaf => {
      ctx.beginPath();
      ctx.ellipse(sx + leaf[0], y + leaf[1], 14, 7, leaf[0] > 0 ? 0.5 : -0.4, 0, Math.PI * 2);
      ctx.fillStyle = focus === 'shoot' ? '#b7e4c7' : '#3d8a78';
      ctx.fill();
    });
    hot({ id: 'shoot', x: sx - 28, y: y + 20, w: 56, h: 70 });
    text(ctx, 'Moved 移動 ' + taken.toFixed(1) + ' cm', x + 8, capY + 46, { size: 13, weight: '700', color: BLUE });
    text(ctx, 'Left 剩餘 ' + (10 - taken).toFixed(1) + ' cm', x + 8, capY + 64, { size: 13, weight: '700', color: '#1d4e89' });
  }

  function drawDye(ctx, w, h, api) {
    const step = api.step || 0;
    const local = localOf(api.t, step, 3);
    const rise = step === 0 ? local * 0.15 : step === 1 ? 0.15 + local * 0.75 : 1;
    question(ctx, w, 'Which tissue carries the dye?  染液在哪個組織？');
    const showCut = step >= 2;
    const zoneW = showCut ? w * 0.46 : Math.min(w * 0.62, 420);
    const zoneX = showCut ? w * 0.04 : (w - zoneW) / 2;
    const top = 44;
    const bottom = h - 18;
    const jarW = Math.min(zoneW * 0.55, 180);
    const jarH = Math.max(56, (bottom - top) * 0.3);
    const bx = zoneX + (zoneW - jarW) / 2;
    const by = bottom - jarH;
    roundRect(ctx, bx, by, jarW, jarH, 8);
    ctx.fillStyle = '#c43838';
    ctx.fill();
    text(ctx, 'dye 染液', bx + jarW / 2, by + jarH * 0.55, { align: 'center', size: 16, weight: '700', color: '#fff' });
    const stemW = Math.max(22, jarW * 0.18);
    const stemX = bx + jarW / 2 - stemW / 2;
    const stemTop = top + (bottom - top) * 0.06;
    ctx.fillStyle = '#d9ecdf';
    ctx.fillRect(stemX, stemTop, stemW, by - stemTop);
    ctx.fillStyle = '#c43838';
    const redTop = by - (by - stemTop) * rise;
    ctx.fillRect(stemX + stemW * 0.25, redTop, stemW * 0.5, by - redTop);
    ctx.strokeStyle = '#2f6a3e';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(stemX, stemTop, stemW, by - stemTop);
    const leafRx = Math.max(22, stemW * 1.3);
    const leafRy = leafRx * 0.48;
    ctx.beginPath();
    ctx.ellipse(stemX - leafRx * 0.35, stemTop + (by - stemTop) * 0.22, leafRx, leafRy, -0.6, 0, Math.PI * 2);
    ctx.ellipse(stemX + stemW + leafRx * 0.2, stemTop + (by - stemTop) * 0.36, leafRx, leafRy, 0.5, 0, Math.PI * 2);
    ctx.fillStyle = '#3d8a78';
    ctx.fill();
    if (showCut) {
      const cx = w * 0.74;
      const cy = h * 0.5;
      const R = Math.min(h * 0.32, w * 0.18);
      disk(ctx, cx, cy, R, '#f7fbf8', '#7ea892', 6);
      const arm = R * 0.28;
      const thick = R * 0.14;
      ctx.fillStyle = '#c43838';
      ctx.fillRect(cx - thick / 2, cy - arm, thick, arm * 2);
      ctx.fillRect(cx - arm, cy - thick / 2, arm * 2, thick);
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + i * Math.PI / 2;
        disk(ctx, cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55, R * 0.11, PHLOEM, '#a85a28', 1.4);
      }
      text(ctx, 'xylem red 木質部呈紅色', cx, cy + R + 18, { align: 'center', size: 13, weight: '700', color: '#c43838' });
      text(ctx, 'phloem unstained 韌皮部沒有染色', cx, cy + R + 36, { align: 'center', size: 13, weight: '700', color: '#a85a28' });
      text(ctx, 'transverse cut 横切', cx, cy - R - 16, { align: 'center', size: 13, color: TEAL });
    }
  }

  function barkPiece(ctx, cx, y0, y1, half, bulge) {
    const bow = bulge || 0;
    ctx.beginPath();
    ctx.moveTo(cx - half * 0.68, y0);
    ctx.quadraticCurveTo(cx - half * 0.8, y0 + (y1 - y0) * 0.45, cx - half * 0.72 - bow, y1);
    ctx.lineTo(cx + half * 0.72 + bow, y1);
    ctx.quadraticCurveTo(cx + half * 0.8, y0 + (y1 - y0) * 0.45, cx + half * 0.68, y0);
    ctx.closePath();
    ctx.fillStyle = bow > 2 ? '#a56b3c' : '#8d5a32';
    ctx.fill();
    ctx.strokeStyle = '#6a3e22';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function blade(ctx, x, y, len, ang) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -len * 0.38, len, 0);
    ctx.quadraticCurveTo(len * 0.45, len * 0.38, 0, 0);
    ctx.fillStyle = '#2f8a52';
    ctx.fill();
    ctx.strokeStyle = '#1f6b3a';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawRing(ctx, w, h, api) {
    const step = api.step || 0;
    const local = localOf(api.t, step, 3);
    question(ctx, w, 'What do the ring and the leaves show?  環剝和葉片說明甚麼？');
    const cx = Math.min(w * 0.42, w * 0.5 - 30);
    const soil = h * 0.88;
    ctx.fillStyle = '#efe2c4';
    roundRect(ctx, 0, soil, w, h - soil + 8, 0);
    ctx.fill();
    const half = Math.max(28, Math.min(46, w * 0.07));
    const top = h * 0.28;
    const gapTop = h * 0.5;
    const gapH = Math.max(26, h * 0.07);
    const gapBot = gapTop + gapH;
    const bulge = step === 0 ? 0 : step === 1 ? local * 22 : 22;
    barkPiece(ctx, cx, top, gapTop, half, bulge);
    barkPiece(ctx, cx, gapBot, soil + 4, half * 0.96, 0);
    roundRect(ctx, cx - half * 0.42, gapTop, half * 0.84, gapH, 3);
    ctx.fillStyle = '#f0d7b0';
    ctx.fill();
    ctx.strokeStyle = '#c4a27a';
    ctx.stroke();
    const xw = Math.max(8, half * 0.28);
    roundRect(ctx, cx - xw / 2, top + 6, xw, soil - top - 8, xw / 2);
    ctx.fillStyle = XYLEM;
    ctx.fill();
    [[-0.9, -0.35], [-0.35, -0.95], [0.15, -1.05], [0.7, -0.45], [1.05, 0.05]].forEach(leaf => {
      blade(ctx, cx + leaf[0] * 8, top + 6, Math.min(54, w * 0.08), Math.atan2(leaf[1], leaf[0]) - 1.2);
    });
    const right = cx + half + 28;
    text(ctx, 'xylem continuous', right, gapTop - 16, { size: 13, weight: '700', color: BLUE });
    text(ctx, '木質部連貫', right, gapTop, { size: 13, weight: '700', color: BLUE });
    text(ctx, 'phloem removed', right, gapBot + 18, { size: 13, color: '#a85a28' });
    text(ctx, '韌皮部已除去', right, gapBot + 34, { size: 13, color: '#a85a28' });
    text(ctx, 'no swelling below', 12, gapBot + 8, { size: 13, color: TEAL });
    text(ctx, '下方沒有腫脹', 12, gapBot + 24, { size: 13, color: TEAL });
    if (bulge > 1) {
      text(ctx, 'swelling above', 12, gapTop - 28, { size: 13, weight: '700', color: '#a85a28' });
      text(ctx, '上方腫脹', 12, gapTop - 12, { size: 13, weight: '700', color: '#a85a28' });
    }
    if (step >= 2) {
      arrow(ctx, cx, soil - 16, cx, top + 18, BLUE, 2.2, 8);
      text(ctx, 'leaves stay turgid', w - 12, 40, { align: 'right', size: 13, weight: '700', color: TEAL });
      text(ctx, '葉片保持堅挺', w - 12, 56, { align: 'right', size: 13, weight: '700', color: TEAL });
    }
  }

  function place(en, zh) { return { en: en, zh: zh }; }
  function tissue(id, en, zh, where, whyPoints, look, fnPoints) {
    return { id: id, en: en, zh: zh, place: where, whyPoints: whyPoints, appear: look, fnPoints: fnPoints };
  }

  const ROOT_X = tissue('xylem', 'Xylem', '木質部', place('In a dicot root the xylem is star-shaped in the centre.', '雙子葉根的木質部在中央，呈星芒狀。'), [
    { en: 'The xylem is in the centre, so the lignified tissue takes the pull of the transpiration stream.', zh: '木質部在中央，木質化的組織承受蒸騰流的拉力。' },
    { en: 'The star shape gives a large surface against the cortex.', zh: '星芒狀使它和皮層的接觸面大。' },
    { en: 'Water from the root hairs can enter the xylem there.', zh: '根毛進來的水容易進入木質部。' }
  ], XYLEM_LOOK, XYLEM_FN_POINTS);
  const ROOT_P = tissue('phloem', 'Phloem', '韌皮部', place('The phloem lies between the arms of the xylem.', '韌皮部位於木質部的臂之間。'), [
    { en: 'The phloem sits between the arms of the xylem.', zh: '韌皮部夾在木質部的臂之間。' },
    { en: 'Sucrose can move out from the centre toward the growing root.', zh: '蔗糖可以從中央向外運到正在生長的根。' },
    { en: 'The root is a sink.', zh: '根是庫。' }
  ], PHLOEM_LOOK, PHLOEM_FN_POINTS);
  const STEM_X = tissue('xylem', 'Xylem', '木質部', place('In a dicot stem the vascular bundles form a ring. The xylem is on the inner side of each bundle.', '雙子葉莖的維管束排成一環。木質部在每束的內側。'), [
    { en: 'The bundles form a ring, with the xylem on the inside.', zh: '維管束排成一環，木質部在內側。' },
    { en: 'Lignified xylem in a ring supports the stem against bending.', zh: '木質化的木質部成環，支撐莖並抵抗彎曲。' },
    { en: 'The water column continues straight up from the root.', zh: '水柱從根一直向上連貫。' }
  ], XYLEM_LOOK, XYLEM_FN_POINTS);
  const STEM_P = tissue('phloem', 'Phloem', '韌皮部', place('The phloem is on the outer side of each bundle, towards the cortex.', '韌皮部在每束的外側，朝向皮層。'), [
    { en: 'The phloem is on the outside of each bundle, next to the cortex.', zh: '韌皮部在每束的外側，靠近皮層。' },
    { en: 'Sucrose from the leaves can reach the tissues around the stem.', zh: '葉運下來的蔗糖可以到達莖周圍的組織。' },
    { en: 'A ring cut through the bark removes the phloem and leaves the xylem.', zh: '環剝樹皮會除去韌皮部，而留下木質部。' }
  ], PHLOEM_LOOK, PHLOEM_FN_POINTS);
  const LEAF_X = tissue('xylem', 'Xylem', '木質部', place('In the vein of a dicot leaf, the xylem is on the upper side.', '雙子葉葉的葉脈裡，木質部在上側。'), [
    { en: 'The xylem is on the upper side of the vein.', zh: '木質部在葉脈的上側。' },
    { en: 'It faces the mesophyll that is losing water.', zh: '它朝向正在失水的葉肉。' },
    { en: 'The pull draws water out into the blade.', zh: '拉力把水抽進葉片。' }
  ], XYLEM_LOOK, XYLEM_FN_POINTS);
  const LEAF_P = tissue('phloem', 'Phloem', '韌皮部', place('In the vein, the phloem is on the lower side.', '葉脈裡，韌皮部在下側。'), [
    { en: 'The phloem is on the lower side of the vein.', zh: '韌皮部在葉脈的下側。' },
    { en: 'Sucrose made in the mesophyll is loaded there.', zh: '葉肉製造的蔗糖在這裡裝入。' },
    { en: 'It leaves the leaf toward the stem. A photosynthesising leaf is the source.', zh: '蔗糖離開葉片運向莖。葉進行光合作用時，葉就是源。' }
  ], PHLOEM_LOOK, PHLOEM_FN_POINTS);
  const VESSEL = tissue('vessel', 'Xylem vessel', '導管', place('These are the cells that make the xylem in the root, the stem, and the leaf.', '這些細胞組成根、莖和葉裡的木質部。'), [
    { en: 'The cells are dead and hollow.', zh: '這些細胞是死的、中空的。' },
    { en: 'They join with no cross wall, so water meets little resistance.', zh: '連接處沒有橫壁，水遇到的阻力很小。' },
    { en: 'Lignin thickens the wall, so the tube does not collapse when the water column is pulled.', zh: '木質素加厚細胞壁，水柱被拉動時管子不會塌下。' }
  ], XYLEM_LOOK, XYLEM_FN_POINTS);
  const SIEVE = tissue('sieve', 'Sieve tube', '篩管', place('The sieve tube and its companion cell make the phloem in the root, the stem, and the leaf.', '篩管和伴細胞組成根、莖和葉裡的韌皮部。'), [
    { en: 'The sieve plate has pores, so sucrose solution passes from one element to the next.', zh: '篩板有小孔，蔗糖溶液可以從一個篩管分子流到下一個。' },
    { en: 'A mature sieve tube has no nucleus, so the tube stays open.', zh: '成熟的篩管沒有細胞核，管腔因此暢通。' },
    { en: 'The companion cell keeps its nucleus and mitochondria, and supplies energy for loading.', zh: '伴細胞保留細胞核和線粒體，並提供裝入所需的能量。' }
  ], PHLOEM_LOOK, PHLOEM_FN_POINTS);

  const LEAF_FLOW = stamp([
    { en: '1 · Evaporate', zh: '蒸發', fn: 'Water evaporates from the surface of the mesophyll cells into the air spaces.', fnZh: '水從葉肉細胞的表面蒸發，進入氣室。' },
    { en: '2 · Diffuse', zh: '擴散', fn: 'Water vapour diffuses from the air spaces into the atmosphere through the stoma.', fnZh: '水汽從氣室經氣孔擴散到大氣中。' },
    { en: '3 · Water potential', zh: '水勢', fn: 'Water is lost from the mesophyll cells. This lowers their water potential.', fnZh: '葉肉細胞失水，水勢因而下降。' },
    { en: '4 · Osmosis', zh: '滲透', fn: 'Water is drawn from neighbouring cells by osmosis.', fnZh: '水從鄰近細胞以滲透被抽過來。' },
    { en: '5 · From the xylem', zh: '來自木質部', fn: 'Water is eventually drawn from the xylem vessels. This creates the transpiration pull.', fnZh: '水最終從木質導管被抽來。這形成蒸騰拉力。' }
  ]);
  const PULL_FLOW = stamp([
    { en: '1 · Up the xylem', zh: '沿導管上升', fn: 'Water is drawn up the xylem vessels from the roots to the leaves by the transpiration pull.', fnZh: '蒸騰拉力把水沿木質導管從根抽到葉。' },
    { en: '2 · The gradient', zh: '水勢梯度', fn: 'Water in the cortex cells near the xylem enters the xylem vessels. Their water potential falls, and a water potential gradient is set up across the cortex.', fnZh: '靠近木質導管的皮層細胞，水分進入導管，水勢下降。整個皮層形成水勢梯度。' },
    { en: '3 · Cytoplasm', zh: '細胞質', fn: 'Water moves along that water potential gradient through the cytoplasm of the cells by osmosis.', fnZh: '水沿水勢梯度，經細胞的細胞質以滲透移動。' },
    { en: '4 · Vacuole', zh: '液泡', fn: 'Water moves along the same gradient through the vacuoles of the cells by osmosis.', fnZh: '水沿同一水勢梯度，經細胞的液泡以滲透移動。' },
    { en: '5 · Cell wall', zh: '細胞壁', fn: 'Water also travels from one cell to the next freely through the cell walls.', fnZh: '水也經細胞壁，從一個細胞自由地到下一個細胞。' },
    { en: '6 · Root hair', zh: '根毛', fn: 'As water is drawn from the root hair cells to the neighbouring cortex cells, the water potential of the root hair cells becomes lower.', fnZh: '水從根毛細胞被抽到鄰近的皮層細胞，根毛細胞的水勢變得較低。' },
    { en: '7 · From the soil', zh: '來自土壤', fn: 'The water potential of the soil water is higher than that of the root hair cells, so water enters the root hair cells by osmosis.', fnZh: '土壤水的水勢高於根毛細胞，水以滲透進入根毛細胞。' }
  ]);
  const MINERAL_FLOW = stamp([
    { en: '1 · Minerals', zh: '礦物質', fn: 'Minerals are taken up from the soil by active transport. This also lowers the water potential of the root hair cells, so more water enters from the soil by osmosis.', fnZh: '根毛以主動運輸從土壤吸收礦物質。這也降低根毛細胞的水勢，於是更多水從土壤以滲透進入。' }
  ]);

  const LOSS_PARTS = [
    { id: 'leaves', en: 'Leaves', zh: '葉', fn: 'One shoot still has its leaves. The other shoot had the leaves removed. The leaves are the surfaces that lose water.', fnZh: '一枝仍有葉，另一枝已除去葉。葉是失水的表面。' },
    { id: 'bare', en: 'Bare shoot', zh: '無葉枝', fn: 'This shoot has no leaves, so it is the comparison for loss from the leaves.', fnZh: '這枝沒有葉，用來比較葉所失去的水。' },
    { id: 'jar', en: 'Jar', zh: '玻璃罩', fn: 'Droplets on the glass are water vapour that left the shoot and then condensed.', fnZh: '玻璃上的水滴是離開枝條的水汽，其後凝結而成。' },
    { id: 'mass', en: 'Mass', zh: '質量', fn: 'Both shoots started at 15.0 g. The fall in mass is the water lost.', fnZh: '兩枝開始時都是 15.0 g。質量下降就是失去的水。' }
  ];
  const JELLY = [
    { id: 'none', en: 'No jelly', zh: '沒有凡士林', fn: 'Both surfaces can lose water, so this leaf loses the most.', fnZh: '兩面都可以失水，所以這片葉失去最多。' },
    { id: 'upper', en: 'Jelly on top', zh: '凡士林在上面', fn: 'Jelly blocks the upper surface. The lower surface still loses water, so the loss stays large.', fnZh: '凡士林封住上表面。下表面仍可失水，所以失水量仍然大。' },
    { id: 'lower', en: 'Jelly underneath', zh: '凡士林在下面', fn: 'Jelly blocks the lower surface, and the loss becomes small.', fnZh: '凡士林封住下表面，失水量就變小。' },
    { id: 'both', en: 'Jelly on both', zh: '兩面都有凡士林', fn: 'Both surfaces are blocked, so very little water is lost.', fnZh: '兩面都被封住，所以只失去很少水。' }
  ];
  const PAPERS = [
    { id: 'paper-upper', en: 'Upper paper', zh: '上面的試紙', fn: 'The paper on the upper surface turns only slightly pink.', fnZh: '上表面的試紙只是略為變粉紅。' },
    { id: 'paper-lower', en: 'Lower paper', zh: '下面的試紙', fn: 'The paper on the lower surface turns pinker in the same time.', fnZh: '同一時間內，下表面的試紙變得更粉紅。' }
  ];
  const METER_PARTS = [
    { id: 'shoot', en: 'Leafy shoot', zh: '有葉枝條', fn: 'The leafy shoot is where the water is lost. It takes up water from the capillary to replace that loss.', fnZh: '有葉枝條是失水的地方。它從毛細管吸水，補充失去的水。' },
    { id: 'bubble', en: 'Bubble', zh: '氣泡', fn: 'On this uniform capillary, the distance the bubble moves stands for the volume of water taken up. The blue length still reaching the shoot is the water not yet taken up.', fnZh: '在這條均勻的毛細管上，氣泡移動的距離代表吸收的水量。仍然連到枝條的藍色一段，是尚未被吸收的水。' },
    { id: 'reservoir', en: 'Reservoir', zh: '儲水器', fn: 'The reservoir refills the capillary and sends the bubble back to the start. It stays closed while the distance is read.', fnZh: '儲水器把毛細管重新注滿，並把氣泡送回起點。讀取距離時它是關閉的。' },
    { id: 'seal', en: 'Seal', zh: '密封', fn: 'The joints are airtight. The bubble then moves only when the shoot takes up water.', fnZh: '接合處不漏氣。這樣，只有枝條吸水時氣泡才會移動。' }
  ];
  const DYE_STEPS = stamp([
    { en: '1 · In the dye', zh: '放入染液', observe: { en: 'The leafy shoot stands in red dye. The stem is still green.', zh: '有葉枝條插在紅染液中。莖仍然是綠色。' }, explain: { en: 'This is the start. The dye can enter only at the cut end.', zh: '這是開始。染液只能從切口進入。' } },
    { en: '2 · Up the stem', zh: '沿莖上升', observe: { en: 'After the wait, a red column has risen through the stem.', zh: '等候之後，一道紅色沿莖上升。' }, explain: { en: 'The red column is the path the water takes up the shoot.', zh: '這道紅色就是水沿枝條上升的路徑。' } },
    { en: '3 · The cut', zh: '横切', observe: { en: 'In the transverse section the xylem is red. The phloem is not stained.', zh: '横切面上，木質部是紅色。韌皮部沒有染色。' }, explain: { en: 'The water, and the dye it carries, travelled in the xylem.', zh: '水和它所帶的染液是在木質部裡運送的。' } }
  ]);
  const RING_STEPS = stamp([
    { en: '1 · The ring', zh: '環剝', observe: { en: 'A ring of bark has been cut away. The phloem in that ring is gone. The xylem still runs through the gap.', zh: '一圈樹皮被除去。該處的韌皮部沒有了。木質部仍然穿過缺口。' }, explain: { en: 'The ring separates the two tissues, so each result can be read on its own.', zh: '環剝把兩種組織分開，於是每個結果都可以單獨解讀。' } },
    { en: '2 · The swelling', zh: '腫脹', observe: { en: 'The stem swells just above the ring. Below the ring it does not.', zh: '莖在環的上方腫脹。環的下方沒有腫脹。' }, explain: { en: 'Sucrose from the leaves travels downward in the phloem and piles up where the phloem has been cut.', zh: '葉製造的蔗糖經韌皮部向下運，在韌皮部被切斷的地方積聚。' } },
    { en: '3 · The leaves', zh: '葉片', observe: { en: 'The leaves are still firm.', zh: '葉片仍然堅挺。' }, explain: { en: 'Water is still reaching the leaves through the xylem, which the ring left in place.', zh: '水仍然經木質部到達葉片。環剝留下了木質部。' } }
  ]);

  function stamp(steps) {
    steps.forEach((step, i) => {
      step.id = step.id || ('step' + i);
      step.t = Math.min(0.999, (i + 1) / steps.length - 0.004);
    });
    return steps;
  }
  function pairTag(id, label, title, left, right, explain, graph) {
    return {
      id: id, label: label, title: title, kind: 'experiment', video: true, duration: 10, pair: [left, right],
      hint: 'Graph text reads the curve. Potometer text reads the two sides of the scale · 圖表文字讀曲線，蒸騰計文字讀兩邊',
      items: [
        { id: 'graph-text', en: 'The graph', zh: '圖表' },
        { id: 'lab-text', en: 'The potometer', zh: '蒸騰計' }
      ],
      observe: {
        en: 'In the same 10 minutes the bubble moves ' + left.cm.toFixed(1) + ' cm in ' + left.en.toLowerCase() + ' and ' + right.cm.toFixed(1) + ' cm in ' + right.en.toLowerCase() + '. Water still in the capillary is ' + (10 - left.cm).toFixed(1) + ' cm and ' + (10 - right.cm).toFixed(1) + ' cm.',
        zh: '同一 10 分鐘內，' + left.zh + '的氣泡移動 ' + left.cm.toFixed(1) + ' cm，' + right.zh + '移動 ' + right.cm.toFixed(1) + ' cm。毛細管中剩餘的水是 ' + (10 - left.cm).toFixed(1) + ' cm 和 ' + (10 - right.cm).toFixed(1) + ' cm。'
      },
      control: { en: 'Same shoot type, same capillary, same 10 minutes. One condition changes.', zh: '枝條種類、毛細管和 10 分鐘都相同。只有一個條件改變。' },
      explain: explain,
      note: { en: PATTERN.en + ' Uptake estimates transpiration when the joints are airtight and the shoot is not storing the water.', zh: PATTERN.zh + ' 接合處不漏氣，而且枝條沒有把水貯起來時，吸水量才用來估計蒸騰。' },
      graph: graph,
      draw: function (ctx, w, h, api) { drawPotometer(ctx, w, h, Object.assign({ pair: this.pair }, api)); }
    };
  }

  function drawShoot(ctx, sx, baseY, leafy) {
    ctx.strokeStyle = '#2f6a3e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, baseY);
    ctx.lineTo(sx, baseY - 52);
    ctx.stroke();
    if (!leafy) return;
    ctx.fillStyle = '#3d8a78';
    [[-18, -28], [16, -34], [-6, -46], [12, -22]].forEach(p => {
      ctx.beginPath();
      ctx.ellipse(sx + p[0], baseY + p[1], 14, 7, p[0] > 0 ? 0.45 : -0.45, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function stampBox(ctx, x, y, en, zh, color) {
    roundRect(ctx, x, y, 44, 28, 4);
    ctx.fillStyle = color;
    ctx.fill();
    text(ctx, en, x + 22, y + 10, { align: 'center', size: 12, weight: '700', color: '#fff' });
    text(ctx, zh, x + 22, y + 21, { align: 'center', size: 11, weight: '700', color: '#fff' });
  }

  function drawBubbleRate(ctx, w, h, api) {
    const t = api.t || 0;
    clock(ctx, w, t, 10, 'min');
    text(ctx, 'Assume 假設  吸 uptake = 蒸 transpired', w / 2, 34, { align: 'center', size: 14, weight: '700', color: TEAL });
    text(ctx, 'Rate = amount / time    速率 = 量 / 時間', w / 2, 52, { align: 'center', size: 13, weight: '700', color: BLUE });
    const sx = Math.max(70, w * 0.16);
    const capY = h * 0.62;
    const capX = sx + 18;
    const capW = Math.min(w - capX - 70, w * 0.58);
    drawShoot(ctx, sx, capY - 8, true);
    stampBox(ctx, sx - 54, capY - 78, '蒸', 'transp.', '#c43838');
    stampBox(ctx, sx - 54, capY - 18, '吸', 'uptake', BLUE);
    ctx.strokeStyle = '#7ea4b8';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(sx, capY);
    ctx.lineTo(capX, capY);
    ctx.lineTo(capX, capY + 36);
    ctx.lineTo(capX + 34, capY + 36);
    ctx.stroke();
    roundRect(ctx, capX + 28, capY - 8, 28, 70, 4);
    ctx.fillStyle = 'rgba(23,110,170,0.22)';
    ctx.fill();
    ctx.strokeStyle = '#7ea4b8';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'tap closed', capX + 42, capY + 78, { align: 'center', size: 11, color: '#5b706b' });
    text(ctx, '開關關閉', capX + 42, capY + 90, { align: 'center', size: 11, color: '#5b706b' });
    const tubeY = capY;
    const tubeX = capX + 70;
    const tubeW = capW - 40;
    ctx.fillStyle = 'rgba(23,110,170,0.28)';
    ctx.fillRect(tubeX, tubeY - 6, tubeW, 12);
    ctx.strokeStyle = '#7ea4b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(tubeX, tubeY - 8, tubeW, 16);
    const bubbleX = tubeX + tubeW * 0.82 - t * tubeW * 0.4;
    roundRect(ctx, bubbleX, tubeY - 5, 18, 10, 4);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = BLUE;
    ctx.stroke();
    text(ctx, 'air bubble 氣泡', bubbleX + 9, tubeY - 16, { align: 'center', size: 11, color: BLUE });
    for (let i = 0; i <= 5; i++) {
      const x = tubeX + i * (tubeW / 5);
      ctx.beginPath();
      ctx.moveTo(x, tubeY + 10);
      ctx.lineTo(x, tubeY + 16);
      ctx.strokeStyle = '#5b706b';
      ctx.lineWidth = 1;
      ctx.stroke();
      text(ctx, String(50 - i * 10), x, tubeY + 26, { align: 'center', size: 10, color: '#5b706b' });
    }
    text(ctx, 'moved ' + (4 * t).toFixed(1) + ' cm', w - 12, h - 16, { align: 'right', size: 13, weight: '700', color: BLUE });
  }

  function drawWeightRate(ctx, w, h, api) {
    const t = api.t || 0;
    clock(ctx, w, t, 1, 'h');
    text(ctx, 'Assume 假設  吸 = 蒸 + 用    uptake = transpired + used', w / 2, 34, { align: 'center', size: 13, weight: '700', color: TEAL });
    const uptake = 6 * t;
    const lost = 3.5 * t;
    const used = uptake - lost;
    const bx = w * 0.18;
    const top = 58;
    const bot = h - 78;
    ctx.strokeStyle = '#7ea4b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - 16, top, 32, bot - top);
    ctx.fillStyle = GOLD;
    ctx.fillRect(bx - 14, top + 6, 28, 8);
    text(ctx, 'oil 油', bx + 22, top + 10, { size: 11, color: '#8a6a32' });
    const v1 = top + 22;
    const v2 = v1 + t * (bot - v1 - 24) * 0.38;
    ctx.fillStyle = 'rgba(23,110,170,0.28)';
    ctx.fillRect(bx - 14, v2, 28, bot - v2 - 2);
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(bx - 22, v1);
    ctx.lineTo(bx + 22, v1);
    ctx.strokeStyle = BLUE;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 22, v2);
    ctx.lineTo(bx + 22, v2);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, 'v₁', bx - 30, v1, { align: 'right', size: 11, color: BLUE });
    text(ctx, 'v₂', bx - 30, v2, { align: 'right', size: 11, color: BLUE });
    const jx = w * 0.42;
    roundRect(ctx, jx, top + 36, 90, bot - top - 36, 8);
    ctx.fillStyle = 'rgba(23,110,170,0.18)';
    ctx.fill();
    ctx.strokeStyle = '#7ea4b8';
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.fillRect(jx + 4, top + 42, 82, 8);
    drawShoot(ctx, jx + 45, top + 40, true);
    roundRect(ctx, jx + 32, top + 28, 26, 14, 3);
    ctx.fillStyle = '#c4a07a';
    ctx.fill();
    text(ctx, 'bung 塞', jx + 96, top + 36, { size: 11, color: '#8a6a32' });
    stampBox(ctx, jx + 96, top + 8, '吸', 'uptake', BLUE);
    stampBox(ctx, jx + 96, top + 70, '蒸', 'transp.', '#c43838');
    const panY = bot + 8;
    roundRect(ctx, jx - 10, panY, 110, 18, 4);
    ctx.fillStyle = '#dfe8e4';
    ctx.fill();
    ctx.strokeStyle = '#8aa39a';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(jx + 45, panY + 28, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#c9d6d0';
    ctx.fill();
    ctx.stroke();
    text(ctx, 'balance 天平', jx + 45, panY + 46, { align: 'center', size: 11, color: '#5b706b' });
    text(ctx, '吸  ' + uptake.toFixed(1) + ' cm³', w - 12, top + 24, { align: 'right', size: 14, weight: '700', color: BLUE });
    text(ctx, '蒸  ' + lost.toFixed(1) + ' g', w - 12, top + 46, { align: 'right', size: 14, weight: '700', color: '#c43838' });
    text(ctx, '用  ' + used.toFixed(1) + ' cm³', w - 12, top + 68, { align: 'right', size: 14, weight: '700', color: ORANGE });
    text(ctx, '1 g = 1 cm³', w - 12, top + 90, { align: 'right', size: 12, color: '#5b706b' });
  }

  function drawSameBubble(ctx, w, h, api) {
    const t = api.t || 0;
    text(ctx, '吸 = 蒸', w / 2, 16, { align: 'center', size: 14, weight: '700', color: TEAL });
    const cols = twoColumns(w, h).cols;
    const a = cols[0];
    const b = cols[1];
    text(ctx, 'CaCl₂ mass 氯化鈣質量', a.x + a.w / 2, a.y + 8, { align: 'center', size: 13, weight: '700', color: INK });
    const ux = a.x + 28;
    const uy = a.y + 36;
    ctx.strokeStyle = '#7ea4b8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(ux, uy);
    ctx.lineTo(ux, uy + a.h * 0.55);
    ctx.lineTo(ux + 36, uy + a.h * 0.55);
    ctx.lineTo(ux + 36, uy);
    ctx.stroke();
    ctx.fillStyle = '#c9d0d4';
    ctx.fillRect(ux - 8, uy + a.h * 0.28, 16, 28);
    ctx.fillRect(ux + 28, uy + a.h * 0.28, 16, 28);
    text(ctx, 'CaCl₂', ux + 18, uy + a.h * 0.62, { align: 'center', size: 11, color: '#5b706b' });
    arrow(ctx, ux + 36, uy - 4, ux + 52, uy - 4, BLUE, 1.4, 5);
    arrow(ctx, ux, uy - 4, ux - 16, uy - 4, BLUE, 1.4, 5);
    text(ctx, 'air in', ux + 58, uy - 4, { size: 11, color: BLUE });
    text(ctx, 'air out', ux - 20, uy - 16, { align: 'right', size: 11, color: BLUE });
    const jx = a.x + a.w * 0.52;
    ctx.beginPath();
    ctx.ellipse(jx + 28, a.y + a.h * 0.42, 34, 52, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#7ea4b8';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawShoot(ctx, jx + 28, a.y + a.h * 0.58, true);
    ctx.fillStyle = GOLD;
    ctx.fillRect(jx + 8, a.y + a.h * 0.58, 40, 6);
    ctx.fillStyle = 'rgba(23,110,170,0.25)';
    ctx.fillRect(jx + 8, a.y + a.h * 0.64, 40, 18);
    text(ctx, '+' + (0.8 * t).toFixed(1) + ' g', a.x + a.w / 2, a.y + a.h - 8, { align: 'center', size: 14, weight: '700', color: BLUE });
    text(ctx, 'Pressure drop 氣壓下降', b.x + b.w / 2, b.y + 8, { align: 'center', size: 13, weight: '700', color: INK });
    const px = b.x + b.w * 0.28;
    const py = b.y + 48;
    ctx.strokeStyle = '#7ea4b8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + b.h * 0.5);
    ctx.quadraticCurveTo(px + 40, py + b.h * 0.62, px + 70, py + b.h * 0.4);
    ctx.stroke();
    drawShoot(ctx, px, py + 8, true);
    roundRect(ctx, px + 62, py + b.h * 0.28, 36, 22, 4);
    ctx.fillStyle = '#eef6f2';
    ctx.fill();
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    text(ctx, 'sensor', px + 80, py + b.h * 0.34, { align: 'center', size: 11, color: BLUE });
    text(ctx, '壓力計', px + 80, py + b.h * 0.34 + 12, { align: 'center', size: 11, color: BLUE });
    text(ctx, 'P ↓  ' + (1 - 0.35 * t).toFixed(2), b.x + b.w / 2, b.y + b.h - 8, { align: 'center', size: 14, weight: '700', color: BLUE });
  }

  function drawSameWeight(ctx, w, h, api) {
    const t = api.t || 0;
    text(ctx, '吸 = 蒸 + 用', w / 2, 16, { align: 'center', size: 14, weight: '700', color: TEAL });
    const cols = twoColumns(w, h).cols;
    const a = cols[0];
    const b = cols[1];
    text(ctx, 'Electronic balance 電子天平', a.x + a.w / 2, a.y + 8, { align: 'center', size: 13, weight: '700', color: INK });
    const fx = a.x + a.w * 0.32;
    const fy = a.y + 40;
    ctx.beginPath();
    ctx.moveTo(fx - 22, fy + 70);
    ctx.lineTo(fx - 18, fy + 18);
    ctx.lineTo(fx + 18, fy + 18);
    ctx.lineTo(fx + 22, fy + 70);
    ctx.closePath();
    ctx.fillStyle = 'rgba(23,110,170,0.2)';
    ctx.fill();
    ctx.strokeStyle = '#7ea4b8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.fillRect(fx - 16, fy + 22, 32, 6);
    text(ctx, 'oil 油', fx + 28, fy + 24, { size: 11, color: '#8a6a32' });
    ctx.fillStyle = '#e8dcc8';
    ctx.fillRect(fx - 14, fy + 30, 28, 10);
    text(ctx, 'cotton 棉花', fx + 28, fy + 36, { size: 11, color: '#8a6a32' });
    drawShoot(ctx, fx, fy + 18, true);
    roundRect(ctx, fx - 36, fy + 78, 72, 16, 4);
    ctx.fillStyle = '#dfe8e4';
    ctx.fill();
    ctx.strokeStyle = '#8aa39a';
    ctx.stroke();
    text(ctx, (12.0 - 2.4 * t).toFixed(1) + ' g', fx, fy + 86, { align: 'center', size: 13, weight: '700', color: INK });
    text(ctx, 'CaCl₂ + pump 抽氣 + 氯化鈣', b.x + b.w / 2, b.y + 8, { align: 'center', size: 13, weight: '700', color: INK });
    const ux = b.x + 24;
    const uy = b.y + 40;
    ctx.strokeStyle = '#7ea4b8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(ux, uy);
    ctx.lineTo(ux, uy + 70);
    ctx.lineTo(ux + 28, uy + 70);
    ctx.lineTo(ux + 28, uy);
    ctx.stroke();
    ctx.fillStyle = '#c9d0d4';
    ctx.fillRect(ux - 7, uy + 28, 14, 24);
    ctx.fillRect(ux + 21, uy + 28, 14, 24);
    arrow(ctx, ux, uy - 2, ux - 14, uy - 2, BLUE, 1.4, 5);
    text(ctx, 'pump 抽氣', ux - 16, uy - 14, { align: 'right', size: 11, color: BLUE });
    const jx = b.x + b.w * 0.55;
    ctx.beginPath();
    ctx.ellipse(jx + 22, b.y + b.h * 0.48, 32, 48, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#7ea4b8';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawShoot(ctx, jx + 22, b.y + b.h * 0.62, true);
    text(ctx, 'CaCl₂ +' + (1.1 * t).toFixed(1) + ' g', b.x + b.w / 2, b.y + b.h - 8, { align: 'center', size: 14, weight: '700', color: BLUE });
  }

  const ALL_TOPICS = [
    {
      id: 'tissue', label: 'Tissues 組織', title: 'Xylem and phloem 木質部與韌皮部',
      tags: [
        { id: 'root', label: 'Root 根', title: 'Arrangement in the root 根的排列', kind: 'tissue', hint: 'Click the xylem or the phloem · 點選木質部或韌皮部', items: [ROOT_X, ROOT_P], draw: function (ctx, w, h, api) { drawRoot(ctx, w, h, api.focus); } },
        { id: 'stem', label: 'Stem 莖', title: 'Arrangement in the stem 莖的排列', kind: 'tissue', hint: 'Click the inner or the outer tissue · 點選內側或外側的組織', items: [STEM_X, STEM_P], draw: function (ctx, w, h, api) { drawStem(ctx, w, h, api.focus); } },
        { id: 'leaf', label: 'Leaf 葉', title: 'Arrangement in the leaf 葉的排列', kind: 'tissue', hint: 'Click the upper or the lower tissue · 點選上側或下側的組織', items: [LEAF_X, LEAF_P], draw: function (ctx, w, h, api) { drawLeafVein(ctx, w, h, api.focus); } },
        { id: 'cells', label: 'Vessel 導管', title: 'Vessel 導管', kind: 'tissue', hint: 'Click the xylem vessel or the sieve tube · 點選導管或篩管', items: [VESSEL, SIEVE], draw: function (ctx, w, h, api) { drawCells(ctx, w, h, api.focus); } }
      ]
    },
    {
      id: 'stream', label: 'Stream 蒸騰流', title: 'Transpiration stream 蒸騰過程',
      tags: [
        {
          id: 'leaf', label: 'Leaves 葉', title: 'Transpiration at the leaves 葉的蒸騰', kind: 'step', video: true, duration: 40, steps: LEAF_FLOW,
          hint: '◀ ▶ pick a step · Play runs the whole leaf process',
          note: { en: 'Evaporate → diffuse → drawn by osmosis → drawn from the xylem.', zh: '蒸發 → 擴散 → 以滲透抽來 → 從木質部抽來。' },
          draw: function (ctx, w, h, api) { drawStream(ctx, w, h, api); }
        },
        {
          id: 'pull', label: 'The pull 拉力', title: 'Transpiration pull 蒸騰拉力', kind: 'step', video: true, duration: 35, steps: PULL_FLOW,
          hint: '◀ ▶ pick a step · Play runs the whole pull',
          note: { en: 'Drawn up the xylem → a water potential gradient across the cortex → cytoplasm, vacuole, and cell wall → osmosis from the soil.', zh: '沿木質部向上抽 → 皮層的水勢梯度 → 細胞質、液泡和細胞壁 → 從土壤滲透進入。' },
          draw: function (ctx, w, h, api) { drawStream(ctx, w, h, api); }
        },
        {
          id: 'mineral', label: 'Minerals 礦物質', title: 'Minerals and water uptake 礦物質與吸水', kind: 'step', video: true, duration: 6, steps: MINERAL_FLOW,
          hint: 'Play this step · 播放這一步',
          note: { en: 'Active transport of minerals lowers the water potential of the root hair, so more water enters by osmosis.', zh: '主動運輸礦物質使根毛的水勢下降，更多水以滲透進入。' },
          draw: function (ctx, w, h, api) { drawStream(ctx, w, h, api); }
        }
      ]
    },
    {
      id: 'experiments', label: 'Experiments 實驗', title: 'Experiments 實驗', choose: true,
      tags: [{
        id: 'jars', label: 'Leaves removed 除去葉', title: 'Leaves removed 除去葉', kind: 'experiment', video: true, duration: 8, items: LOSS_PARTS,
        hint: 'Play both jars for the same time · 兩個罩同一時間',
        observe: { en: 'After the same time the leafy shoot weighs 13.2 g and droplets are on the jar. The shoot without leaves weighs 14.7 g and the jar stays clear. Both started at 15.0 g.', zh: '同一時間後，有葉的枝條是 13.2 g，罩上有水滴。沒有葉的枝條是 14.7 g，罩內仍然清晰。兩者開始時都是 15.0 g。' },
        control: { en: 'Same time, same kind of shoot, same kind of jar. The only difference is whether the leaves are still on the shoot.', zh: '時間、枝條種類和玻璃罩都相同。唯一不同是枝條上有沒有葉。' },
        explain: { en: 'Water vapour is lost from the leaves.', zh: '水汽是從葉失去的。' },
        note: PATTERN,
        draw: function (ctx, w, h, api) { drawLoss(ctx, w, h, api); }
      },
        {
          id: 'jelly', label: 'Surfaces · jelly 凡士林', title: 'Upper and lower surfaces 上下表面', kind: 'experiment', video: true, duration: 8, items: JELLY,
          hint: 'Four leaves, one difference · 四片葉，只改一個條件',
          observe: { en: 'After the same time, water loss is 0.70 g with no jelly, 0.58 g with jelly on the upper surface, 0.16 g with jelly on the lower surface, and 0.05 g with jelly on both. Each leaf started at 2.00 g.', zh: '同一時間後，沒有凡士林失去 0.70 g，上表面有凡士林失去 0.58 g，下表面有凡士林失去 0.16 g，兩面都有則失去 0.05 g。每片葉開始時是 2.00 g。' },
          control: { en: 'Same start mass, same time, same air. Only the surface covered by jelly changes.', zh: '開始質量、時間和空氣都相同。改變的只是哪一面塗了凡士林。' },
          explain: { en: 'Most of the water vapour leaves from the lower surface.', zh: '大部分水汽從下表面離開。' },
          note: PATTERN,
          draw: function (ctx, w, h, api) { drawJelly(ctx, w, h, api); }
        },
        {
          id: 'paper', label: 'Surfaces · paper 氯化鈷', title: 'Cobalt chloride paper 氯化鈷試紙', kind: 'experiment', video: true, duration: 8, items: PAPERS,
          hint: 'Both papers start blue · 兩張試紙開始時都是藍色',
          observe: { en: 'After the same time, the paper on the lower surface is pinker than the paper on the upper surface. Both papers started blue.', zh: '同一時間後，下表面的試紙比上表面的更粉紅。兩張試紙開始時都是藍色。' },
          control: { en: 'Same leaf, same time, dry blue paper on each surface.', zh: '同一片葉、同一時間，兩面都貼上乾燥的藍色試紙。' },
          explain: { en: 'More water vapour leaves from the lower surface. Water turns blue cobalt chloride paper pink.', zh: '下表面離開的水汽較多。水使藍色氯化鈷試紙變成粉紅色。' },
          note: { en: 'The colour change is the observation. How the stoma opens is taught with the leaf, in the plant chapter.', zh: '顏色變化就是觀察結果。氣孔怎樣打開，在植物一章的葉裡學習。' },
          draw: function (ctx, w, h, api) { drawCobalt(ctx, w, h, api); }
        },
        {
          id: 'path', label: 'Dye 染色', title: 'The dye path 染色路徑', kind: 'experiment', video: true, duration: 12, steps: DYE_STEPS,
          hint: '‹ › one step · Play runs the wait, then the cut',
          note: { en: 'One shoot, then one transverse cut. The xylem and the phloem are on the same section.', zh: '一枝枝條，然後一次横切。木質部和韌皮部在同一張切面上。' },
          draw: function (ctx, w, h, api) { drawDye(ctx, w, h, api); }
        },
        {
          id: 'bark', label: 'Ringing 環剝', title: 'Ringing 環狀剝皮', kind: 'experiment', video: true, duration: 12, steps: RING_STEPS,
          hint: '‹ › one step · the xylem stays in the picture',
          note: { en: 'Above the ring and below the ring are on the same stem, so the swelling and the leaves can be read together.', zh: '環的上方和下方在同一條莖上，所以腫脹和葉片可以一起看。' },
          draw: function (ctx, w, h, api) { drawRing(ctx, w, h, api); }
        }
      ]
    },
    {
      id: 'factors', label: 'Factors 四個因素', title: 'Four factors 四個因素',
      tags: [
        pairTag('light', 'Light 光', 'Light and dark 光照與黑暗', { id: 'light', en: 'Light', zh: '光照', cm: 4.0 }, { id: 'dark', en: 'Dark', zh: '黑暗', cm: 1.0 }, { en: 'In the light the stomata are open, so more water vapour leaves and the shoot takes up more water. In the dark less water vapour leaves, and the bubble moves less.', zh: '光照下氣孔打開，離開的水汽較多，枝條吸水較多。黑暗中離開的水汽較少，氣泡移動較少。' }, {
          xEn: 'light intensity', xZh: '光照強度',
          captionEn: 'The rate increases with an increase in light intensity.', captionZh: '光照強度增加，蒸騰速率上升。',
          points: [[0, 0.04], [0.16, 0.4], [0.34, 0.72], [0.55, 0.9], [0.78, 0.96], [1, 0.98]],
          lines: [
            { en: 'In darkness, the stomata are closed. The rate of transpiration is low.', zh: '黑暗中氣孔關閉，蒸騰速率低。' },
            { en: 'The stomata open wider as light intensity increases.', zh: '光照強度增加，氣孔開得較大。' },
            { en: 'The cross-sectional area for diffusion of water vapour increases, so water vapour in the air space diffuses out more rapidly through the stomata.', zh: '水汽擴散的橫切面積增加，氣室裡的水汽經氣孔更快地擴散出去。' }
          ]
        }),
        pairTag('temp', 'Temperature 溫度', 'Warm and cool 較暖與較涼', { id: 'warm', en: 'Warm', zh: '較暖', cm: 6.0 }, { id: 'cool', en: 'Cool', zh: '較涼', cm: 2.0 }, { en: 'A higher temperature makes water evaporate from the mesophyll faster, and the vapour diffuses out faster, so the bubble moves farther. At a lower temperature both are slower.', zh: '溫度較高時，水從葉肉蒸發較快，水汽擴散出去也較快，氣泡移動較遠。溫度較低時，兩者都較慢。' }, {
          xEn: 'temperature', xZh: '溫度',
          captionEn: 'The rate increases with an increase in temperature.', captionZh: '溫度增加，蒸騰速率上升。',
          points: [[0, 0.08], [0.2, 0.16], [0.4, 0.5], [0.58, 0.8], [0.78, 0.93], [1, 0.97]],
          lines: [
            { en: 'The rate of evaporation of water from the surfaces of the mesophyll cells increases as temperature increases.', zh: '溫度上升，水從葉肉細胞表面蒸發的速率增加。' },
            { en: 'Water vapour in the air space between mesophyll cells diffuses out more rapidly through the stomata.', zh: '葉肉細胞之間氣室裡的水汽，經氣孔更快地擴散出去。' }
          ]
        }),
        pairTag('humid', 'Humidity 濕度', 'Dry air and a humid bag 乾燥空氣與潮濕袋', { id: 'dry', en: 'Dry air', zh: '乾燥空氣', cm: 6.5 }, { id: 'humid', en: 'Humid bag', zh: '潮濕袋', cm: 1.5 }, { en: 'Dry air outside the leaf makes a steeper gradient, so more water vapour leaves. The humid bag flattens the gradient, so the bubble moves less.', zh: '葉外的空氣乾燥，濃度梯度較陡，離開的水汽較多。潮濕袋使梯度變平，氣泡移動較少。' }, {
          xEn: 'relative humidity', xZh: '相對濕度',
          captionEn: 'The rate decreases with an increase in the relative humidity of the surrounding air.', captionZh: '周圍空氣的相對濕度增加，蒸騰速率下降。',
          points: [[0, 0.92], [1, 0.1]],
          lines: [
            { en: 'A higher relative humidity of the surrounding air decreases the concentration gradient of water vapour between the air space and the surrounding air.', zh: '周圍空氣的相對濕度較高，氣室與周圍空氣之間的水汽濃度梯度減小。' }
          ]
        }),
        pairTag('wind', 'Wind 風', 'Wind and still air 有風與無風', { id: 'wind', en: 'Wind', zh: '有風', cm: 7.5 }, { id: 'still', en: 'Still air', zh: '無風', cm: 4.0 }, { en: 'Wind removes the moist air around the leaf, so the water-vapour gradient stays steep and the bubble moves farther.', zh: '風吹走葉周圍的濕空氣，水汽濃度梯度保持陡峭，氣泡移動較遠。' }, {
          xEn: 'wind speed', xZh: '風速',
          captionEn: 'The rate increases in windy conditions.', captionZh: '有風時蒸騰速率上升。',
          points: [[0, 0.16], [0.22, 0.4], [0.48, 0.64], [0.74, 0.82], [1, 0.94]],
          lines: [
            { en: 'Wind blows away the water vapour around the stomata. This keeps a steep concentration gradient of water vapour between the air space and the surrounding air.', zh: '風吹走氣孔周圍的水汽，使氣室與周圍空氣之間的水汽濃度梯度保持陡峭。' }
          ]
        })
      ]
    },
    {
      id: 'measure', label: 'Rate 速率', title: 'Measuring the rate 量度速率',
      tags: [
        {
          id: 'bubble-rate', label: 'Bubble 氣泡', title: 'Bubble potometer 氣泡蒸騰計', kind: 'experiment', video: true, duration: 8,
          items: [{ id: 'setup', en: 'Setup', zh: '裝置' }],
          hint: 'Rate = amount / time · 必須有時間',
          observe: { en: 'In the same 10 minutes the bubble moves 4.0 cm. That distance is water uptake. The assumption is uptake = water transpired.', zh: '同一 10 分鐘內氣泡移動 4.0 cm。這段距離是吸水量。假設是吸水量 = 蒸騰量。' },
          control: { en: 'Cut the stem under water. Reservoir returns the bubble. Blot the leaves. Leave 15 min so the rate settles. Oil film stops the water surface evaporating.', zh: '水中切斷莖。儲水器把氣泡送回。抹乾葉。先放 15 分鐘讓速率適應。油膜防止水面蒸發。' },
          explain: { en: 'Rate is bubble distance divided by time. 蒸 at the leaves is treated as equal to 吸 at the cut end.', zh: '速率是氣泡距離除以時間。葉的蒸被當作等於切口的吸。' },
          draw: function (ctx, w, h, api) { drawBubbleRate(ctx, w, h, api); }
        },
        {
          id: 'weight-rate', label: 'Weight 重量', title: 'Weight potometer 重量蒸騰計', kind: 'experiment', video: true, duration: 8,
          items: [{ id: 'setup', en: 'Setup', zh: '裝置' }],
          hint: '吸 = 蒸 + 用 · 1 g = 1 cm³',
          observe: { en: 'Over the same hour the water level drops 6.0 cm³ (uptake) and the mass drops 3.5 g (transpired). Used water is 2.5 cm³.', zh: '同一小時內，水位下降 6.0 cm³（吸），質量下降 3.5 g（蒸）。用水量是 2.5 cm³。' },
          control: { en: 'Oil on the burette and in the jar so the container itself does not evaporate. Same shoot, same hour.', zh: '滴定管和瓶裡都有油，容器本身不蒸發。同一枝條、同一小時。' },
          explain: { en: 'Uptake is the fall in water level. Transpiration is the fall in mass, because water used for photosynthesis, growth and reactions stays on the setup. For water, 1 g = 1 cm³, so used = uptake − transpired.', zh: '吸水量是水位下降。蒸騰量是質量下降，因為光合作用、生長和反應用掉的水仍留在裝置上。水的 1 g = 1 cm³，所以用水量 = 吸 − 蒸。' },
          draw: function (ctx, w, h, api) { drawWeightRate(ctx, w, h, api); }
        },
        {
          id: 'same-bubble', label: 'Same as bubble 同氣泡', title: 'Same assumption as the bubble potometer 與氣泡同一假設', kind: 'experiment', video: true, duration: 8,
          items: [{ id: 'setup', en: 'Setup', zh: '裝置' }],
          hint: 'Still 吸 = 蒸 · 仍然是吸 = 蒸',
          observe: { en: 'Calcium chloride in the U-tube gains mass as it absorbs water vapour. In a closed tube the pressure falls as vapour leaves the shoot.', zh: 'U 形管裡的氯化鈣吸收水汽後質量增加。密閉管裡，水汽離開枝條，氣壓下降。' },
          control: { en: 'Oil on the water in the bell jar. Air is drawn through the CaCl₂. Time is measured.', zh: '鐘罩水面有油。空氣被抽過氯化鈣。量度時間。' },
          explain: { en: 'These setups measure water that has left the shoot as vapour. They use the same assumption as the bubble potometer: uptake equals water transpired.', zh: '這些裝置量度以水汽離開枝條的水。假設與氣泡蒸騰計相同：吸水量等於蒸騰量。' },
          draw: function (ctx, w, h, api) { drawSameBubble(ctx, w, h, api); }
        },
        {
          id: 'same-weight', label: 'Same as weight 同重量', title: 'Same assumption as the weight potometer 與重量同一假設', kind: 'experiment', video: true, duration: 8,
          items: [{ id: 'setup', en: 'Setup', zh: '裝置' }],
          hint: 'Still 吸 = 蒸 + 用 · 仍然是吸 = 蒸 + 用',
          observe: { en: 'On an electronic balance the whole setup loses mass. With a pump, calcium chloride still gains the vapour, and that mass change is the transpiration.', zh: '電子天平上整套裝置質量下降。接上抽氣時，氯化鈣仍然吸收水汽，質量增加就是蒸騰量。' },
          control: { en: 'Paraffin oil or cotton wool stops extra evaporation from the container. Time is measured.', zh: '石蠟油或棉花防止容器額外蒸發。量度時間。' },
          explain: { en: 'A shoot on a balance, with oil or cotton wool, uses the same assumption as the weight potometer: some water stays in the plant as water used.', zh: '枝條放在天平上，加上油或棉花，假設與重量蒸騰計相同：有些水留在植物裡，是用水量。' },
          draw: function (ctx, w, h, api) { drawSameWeight(ctx, w, h, api); }
        }
      ]
    }
  ];

  const PLEASE = {
    id: 'please', title: 'Experiments 實驗', kind: 'experiment',
    hint: 'Please select an experiment · 請選擇實驗', items: [],
    draw: function (ctx, w, h) {
      text(ctx, 'Please select', w / 2, h / 2 - 14, { align: 'center', size: 26, weight: '700', color: TEAL });
      text(ctx, '請選擇', w / 2, h / 2 + 18, { align: 'center', size: 22, weight: '700', color: TEAL });
    }
  };

  const PART = window.WATER_PART || 'classroom';
  const PART_IDS = {
    structure: ['tissue'],
    process: ['stream'],
    classroom: ['factors', 'measure', 'experiments']
  };
  const PART_ORDER = PART_IDS[PART] || PART_IDS.classroom;
  const TOPICS = PART_ORDER.map(id => ALL_TOPICS.find(topic => topic.id === id)).filter(Boolean);

  const state = { topic: 0, tag: 0, label: null, lenses: { model: true, photo: false, reason: false, function: false }, panels: { model: true, text: true, graph: true }, playT: 0, playing: false, playTarget: null, speed: 1 };
  const $ = id => document.getElementById(id);
  const canvas = $('modelCanvas');

  function currentTopic() { return TOPICS[state.topic]; }
  function currentTag() {
    const topic = currentTopic();
    if (topic.choose && (state.tag < 0 || state.tag >= topic.tags.length)) return PLEASE;
    return topic.tags[state.tag];
  }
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
  function stepStart(index) {
    return index <= 0 ? 0 : Math.min(0.999, holdOf(index - 1) + 0.012);
  }
  function goStep(index) {
    const n = stepCount();
    if (!n) return;
    state.playing = false;
    state.playTarget = null;
    state.playT = stepStart(clamp(index, 0, n - 1));
    renderLabels();
    paint();
  }
  function activeItem() {
    const tg = currentTag();
    if (tg.steps) return tg.steps[stepIndex()];
    const items = tg.items || [];
    return items.find(item => item.id === state.label) || items[0] || null;
  }
  function ensureLabel() {
    const tg = currentTag();
    if (tg.steps) return;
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
    const quiet = currentTopic().id === 'factors' || (tg.kind === 'experiment' && !(tg.steps && tg.steps.length));
    tg.draw(ctx, w, h, { focus: quiet ? null : (act && act.id), t: state.playT || 0, time: animTime, step: stepIndex(), playing: state.playing, item: act, tag: tg.id });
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
    const show = topic.tags.length > 1 && !topic.choose;
    $('tags').hidden = !show;
    $('tags').innerHTML = topic.tags.map((tag, i) =>
      '<button type="button" data-tag="' + i + '" aria-pressed="' + (i === state.tag) + '">' + tag.label + '</button>'
    ).join('');
  }
  function renderLabels() {
    ensureLabel();
    const tg = currentTag();
    const act = activeItem();
    const items = tg.steps || tg.items || [];
    const journey = PART === 'process' && stepCount() > 0;
    const factors = currentTopic().id === 'factors';
    const partPick = tg.kind === 'experiment' && !(tg.steps && tg.steps.length) && !factors;
    const showButtons = items.length > 1 && !journey && !partPick;
    if ($('selection')) {
      const choose = !!currentTopic().choose;
      $('selection').hidden = !choose;
      if (choose) {
        const select = $('itemSelect');
        const options = '<option value="">Please select 請選擇</option>' + currentTopic().tags.map((tag, i) =>
          '<option value="' + i + '">' + esc(tag.label) + '</option>'
        ).join('');
        if (select.dataset.options !== options) {
          select.dataset.options = options;
          select.innerHTML = options;
        }
        select.value = state.tag < 0 ? '' : String(state.tag);
      }
    }
    $('videoBar').hidden = !tg.video;
    $('labelHead').hidden = !showButtons;
    $('labels').hidden = !showButtons;
    $('labelHead').textContent = tg.steps ? 'STEP · 步驟' : (factors ? 'WHICH TEXT · 哪段文字' : (tg.kind === 'tissue' ? 'TISSUE · 組織' : 'PART · 部分'));
    $('hint').textContent = tg.hint || 'Click a part · 點選部分';
    if ($('stepSelect')) {
      $('stepSelect').hidden = !journey;
      if (journey) {
        const options = (tg.steps || []).map((step, i) => '<option value="' + i + '">' + esc(step.en) + ' ' + esc(step.zh) + '</option>').join('');
        if ($('stepSelect').dataset.options !== options) {
          $('stepSelect').dataset.options = options;
          $('stepSelect').innerHTML = options;
        }
        $('stepSelect').value = String(stepIndex());
      }
    }
    if ($('stepBack')) {
      const stepped = stepCount() > 0;
      $('stepBack').hidden = !stepped;
      $('stepFwd').hidden = !stepped;
    }
    if (showButtons) {
      $('labels').innerHTML = items.map(item => {
        const on = act && item.id === act.id;
        const phloem = on && (item.id === 'phloem' || item.id === 'sieve');
        return '<button type="button" data-id="' + item.id + '"' + (typeof item.t === 'number' ? ' data-t="' + item.t + '"' : '') + (phloem ? ' class="is-phloem"' : '') + ' aria-pressed="' + on + '">' + item.en + ' ' + item.zh + '</button>';
      }).join('');
    }
    let body = '';
    let functionBody = '';
    if (act && tg.kind === 'tissue') {
      body = heading('Reason', '原因') + bullets(act.whyPoints);
      functionBody = heading('Function', '功能') + bullets(act.fnPoints);
    } else if (act && tg.kind === 'step') {
      body = para(act.fn, act.fnZh) + noteBlock(tg.note || act.note);
    } else if (act && tg.kind === 'experiment') {
      const obs = act.observe || tg.observe;
      const exp = act.explain || tg.explain;
      if (factors && act.id === 'graph-text' && tg.graph) {
        body = para(tg.graph.captionEn, tg.graph.captionZh) + bullets(tg.graph.lines);
      } else if (factors && act.id === 'lab-text') {
        body = (obs ? heading('Observation', '觀察') + para(obs.en, obs.zh) : '') +
          (tg.control ? heading('Controlled', '相同條件') + para(tg.control.en, tg.control.zh) : '') +
          (exp ? heading('Explanation', '解釋') + para(exp.en, exp.zh) : '');
      } else {
        body = (obs ? heading('Observation', '觀察') + para(obs.en, obs.zh) : '') +
          (tg.control ? heading('Controlled', '相同條件') + para(tg.control.en, tg.control.zh) : '') +
          (exp ? heading('Explanation', '解釋') + para(exp.en, exp.zh) : '') +
          (!partPick && act.fn ? heading('This part', '這部分') + para(act.fn, act.fnZh) : '') +
          noteBlock(tg.note || act.note);
      }
    }
    const panel = $('textPanel');
    const sc = panel.scrollTop;
    const key = state.topic + ':' + state.tag + ':' + (act ? act.id : '');
    const reset = key !== textKey;
    textKey = key;
    $('modelLabel').innerHTML = act ? esc(act.en) + '<span class="sub">' + esc(act.zh) + '</span>' : '';
    const head = partPick
      ? '<h2>' + esc(tg.title || '') + '</h2>'
      : (act ? '<h2>' + esc(act.en) + ' <span>' + esc(act.zh) + '</span></h2>' : '');
    $('lessonText').innerHTML = act ? head + body : '';
    if ($('functionText')) $('functionText').innerHTML = act && functionBody ? head + functionBody : '';
    panel.scrollTop = reset ? 0 : sc;
    shownId = act ? act.id : '';
    syncPlayhead();
  }
  function syncPlayhead() {
    [['playBtn', 'Pause 暫停', 'Play 播放'], ['animateBtn', '❚❚ Pause 暫停', '▶ Animate 動畫']].forEach(row => {
      const btn = $(row[0]);
      if (!btn) return;
      btn.textContent = state.playing ? row[1] : row[2];
      btn.setAttribute('aria-pressed', String(!!state.playing));
    });
    if ($('speed')) $('speed').value = String(state.speed || 1);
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
    if (PART === 'process') {
      goStep(stepIndex() + dir);
      return;
    }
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
  const PHOTOS = {
    root: {
      src: 'photos/root-ts.jpg',
      title: 'Dicot root 雙子葉根',
      labels: [
        { en: 'Xylem', zh: '木質部', x: '50%', y: '52%' },
        { en: 'Phloem', zh: '韌皮部', x: '63%', y: '40%' },
        { en: 'Cortex', zh: '皮層', x: '28%', y: '30%' }
      ]
    },
    stem: {
      src: 'photos/stem-ts.png',
      title: 'Dicot stem 雙子葉莖',
      labels: [
        { en: 'Epidermis', zh: '表皮', x: '78%', y: '8%' },
        { en: 'Phloem', zh: '韌皮部', x: '78%', y: '30%' },
        { en: 'Xylem', zh: '木質部', x: '78%', y: '48%' },
        { en: 'Pith', zh: '髓', x: '72%', y: '78%' }
      ]
    },
    leaf: {
      src: 'photos/leaf-vein.png',
      title: 'Dicot leaf vein 雙子葉葉脈',
      labels: [
        { en: 'Xylem', zh: '木質部', x: '18%', y: '46%' },
        { en: 'Phloem', zh: '韌皮部', x: '18%', y: '62%' }
      ]
    },
    vessel: {
      src: 'photos/xylem-ls.png',
      title: 'Xylem vessel, longitudinal 導管縱切',
      labels: [
        { en: 'Phloem', zh: '韌皮部' },
        { en: 'Xylem', zh: '木質部' },
        { en: 'Lignified wall', zh: '木質化細胞壁' },
        { en: 'Pith', zh: '髓' }
      ],
      extra: [
        { en: 'The pink rings are the lignified wall.', zh: '粉紅色的環是木質化的細胞壁。' }
      ]
    },
    sieve: {
      src: 'photos/sieve-ls.png',
      title: 'Sieve tube, longitudinal 篩管縱切',
      labels: [
        { en: 'Sieve plate', zh: '篩板' },
        { en: 'Sieve pore', zh: '篩孔' },
        { en: 'Sieve tube', zh: '篩管' },
        { en: 'No nucleus', zh: '沒有細胞核' },
        { en: 'Companion cell', zh: '伴細胞' }
      ],
      extra: [
        { en: 'A mature sieve tube has no nucleus. The pores are in the sieve plate.', zh: '成熟的篩管沒有細胞核。小孔在篩板上。' }
      ]
    }
  };

  function photoSpec() {
    const tag = currentTag();
    if (!tag) return null;
    if (tag.id === 'cells') return (activeItem() && activeItem().id === 'sieve') ? PHOTOS.sieve : PHOTOS.vessel;
    return PHOTOS[tag.id] || null;
  }

  function renderPhoto() {
    const stage = $('photoStage');
    if (!stage) return;
    const spec = photoSpec();
    if (!spec) {
      stage.innerHTML = '';
      return;
    }
    const key = spec.src + ':' + (activeItem() ? activeItem().id : '');
    if (stage.dataset.key === key) return;
    stage.dataset.key = key;
    if ($('photoTitle')) $('photoTitle').textContent = spec.title;
    const chips = (spec.labels || []).map(label =>
      '<li>' + esc(label.en) + '<span>' + esc(label.zh) + '</span></li>'
    ).join('');
    const extra = (spec.extra || []).map(row => '<li>' + esc(row.en) + '<span class="zh">' + esc(row.zh) + '</span></li>').join('');
    stage.innerHTML = '<div class="photo-layout"><ul class="photo-key">' + chips + '</ul><div class="photo-frame"><img src="' + spec.src + '" alt="' + esc(spec.title) + '"></div></div>' +
      (extra ? '<ul class="photo-extra">' + extra + '</ul>' : '');
  }

  function renderGraph() {
    const el = $('graphBody');
    if (!el) return;
    if (currentTopic().id !== 'factors') {
      el.innerHTML = '';
      return;
    }
    const tg = currentTag();
    const graph = tg.graph;
    if (!graph) {
      el.innerHTML = '';
      return;
    }
    const W = 320;
    const H = 228;
    const L = 46;
    const B = 48;
    const R = 12;
    const T = 16;
    const X = x => L + x * (W - L - R);
    const Y = y => T + (1 - y) * (H - T - B);
    const d = graph.points.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ');
    const svg = '<svg class="factor-graph" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(graph.captionEn) + '">' +
      '<line x1="' + L + '" y1="' + (T - 6) + '" x2="' + L + '" y2="' + (H - B) + '" stroke="#203b37" stroke-width="1.4"/>' +
      '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - 4) + '" y2="' + (H - B) + '" stroke="#203b37" stroke-width="1.4"/>' +
      '<polygon points="' + L + ',' + (T - 8) + ' ' + (L - 4) + ',' + T + ' ' + (L + 4) + ',' + T + '" fill="#203b37"/>' +
      '<polygon points="' + (W - 2) + ',' + (H - B) + ' ' + (W - 10) + ',' + (H - B - 4) + ' ' + (W - 10) + ',' + (H - B + 4) + '" fill="#203b37"/>' +
      '<path d="' + d + '" fill="none" stroke="#176eaa" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<text x="' + ((L + W) / 2) + '" y="' + (H - 16) + '" text-anchor="middle" fill="#203b37" font-size="11" font-weight="700">' + esc(graph.xEn) + '</text>' +
      '<text x="' + ((L + W) / 2) + '" y="' + (H - 4) + '" text-anchor="middle" fill="#3d6a5c" font-size="11">' + esc(graph.xZh) + '</text>' +
      '</svg>';
    el.innerHTML = '<h2>' + esc(tg.title || '') + '</h2>' +
      '<p class="graph-note">rate of transpiration · 蒸騰速率</p>' +
      svg +
      '<p class="graph-caption">' + esc(graph.captionEn) + '<span>' + esc(graph.captionZh) + '</span></p>';
  }

  function renderLayout() {
    if (PART === 'structure') {
      const order = [['model', 'modelPanel'], ['photo', 'photoPanel'], ['reason', 'textPanel'], ['function', 'functionPanel']];
      let n = 0;
      order.forEach(pair => {
        const el = $(pair[1]);
        if (!el) return;
        const on = !!state.lenses[pair[0]];
        el.hidden = !on;
        if (on) n += 1;
      });
      document.querySelectorAll('[data-lens]').forEach(btn => {
        btn.setAttribute('aria-pressed', String(!!state.lenses[btn.dataset.lens]));
      });
      $('workspace').style.gridTemplateColumns = n <= 1 ? '1fr' : 'repeat(' + n + ', minmax(0, 1fr))';
      if ($('workspaceEmpty')) $('workspaceEmpty').hidden = n > 0;
      return;
    }
    const showGraph = currentTopic().id === 'factors';
    if ($('graphToggle')) $('graphToggle').hidden = !showGraph;
    const graphOn = showGraph && !!state.panels.graph;
    if ($('graphPanel')) $('graphPanel').hidden = !graphOn;
    $('modelPanel').hidden = !state.panels.model;
    $('textPanel').hidden = !state.panels.text;
    document.querySelectorAll('.toolbar [data-panel]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(!!state.panels[btn.dataset.panel]));
    });
    const tracks = [];
    if (state.panels.model) tracks.push('1.3fr');
    if (graphOn) tracks.push('1fr');
    if (state.panels.text) tracks.push('1fr');
    $('workspace').style.gridTemplateColumns = tracks.length <= 1 ? '1fr' : tracks.join(' ');
  }
  function render() {
    renderTopics();
    renderTags();
    renderLabels();
    renderPhoto();
    renderGraph();
    renderLayout();
    paint();
  }
  function openAt(topicIndex, tagIndex) {
    const topic = TOPICS[topicIndex];
    state.topic = topicIndex;
    state.tag = tagIndex == null ? (topic.choose ? -1 : 0) : tagIndex;
    state.label = null;
    state.playT = 0;
    state.playing = false;
    state.playTarget = null;
    shownId = '';
    render();
  }

  (function readQuery() {
    const q = new URLSearchParams(location.search);
    const legacy = { potometer: 'factors', loss: 'experiments', surface: 'experiments', dye: 'experiments', ring: 'experiments' };
    const legacyTag = { loss: 'jars', surface: 'jelly', dye: 'path', ring: 'bark' };
    const asked = legacy[q.get('topic')] || q.get('topic');
    const ti = TOPICS.findIndex(topic => topic.id === asked);
    if (ti >= 0) state.topic = ti;
    const tags = TOPICS[state.topic].tags;
    const wanted = q.get('tag') || legacyTag[q.get('topic')] || '';
    const gi = tags.findIndex(tag => tag.id === wanted);
    if (gi >= 0) state.tag = gi;
    else if (TOPICS[state.topic].choose) state.tag = -1;
    const part = q.get('part');
    const pool = state.tag < 0 ? [] : (tags[state.tag].items || tags[state.tag].steps || []);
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
    if (btn) openAt(Number(btn.dataset.topic));
  });
  $('tags').addEventListener('click', e => {
    const btn = e.target.closest('[data-tag]');
    if (btn) openAt(state.topic, Number(btn.dataset.tag));
  });
  $('labels').addEventListener('click', e => {
    const btn = e.target.closest('[data-id]');
    if (!btn) return;
    state.label = btn.dataset.id;
    if (btn.dataset.t != null) {
      state.playT = Number(btn.dataset.t);
      state.playing = false;
      state.playTarget = null;
    }
    renderLabels();
    renderPhoto();
    renderGraph();
    paint();
  });
  function playCurrent() {
    if (!currentTag().video) return;
    if (state.playing) {
      state.playing = false;
      state.playTarget = null;
      syncPlayhead();
      return;
    }
    if (PART === 'process' && stepCount()) state.playT = 0;
    else if ((state.playT || 0) >= 0.97) state.playT = 0;
    state.playTarget = 1;
    state.playing = true;
    shownId = '';
    syncPlayhead();
    renderLabels();
    paint();
  }
  if ($('playBtn')) $('playBtn').onclick = playCurrent;
  if ($('animateBtn')) $('animateBtn').onclick = playCurrent;
  if ($('replayBtn')) $('replayBtn').onclick = () => {
    if (!currentTag().video) return;
    state.playT = 0;
    state.playTarget = 1;
    state.playing = true;
    shownId = '';
    renderLabels();
    paint();
  };
  if ($('speed')) $('speed').onchange = e => {
    state.speed = Number(e.target.value) || 1;
  };
  if ($('stepSelect')) $('stepSelect').onchange = e => goStep(Number(e.target.value));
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
  const lenses = $('lenses');
  if (lenses) lenses.addEventListener('click', e => {
    const btn = e.target.closest('[data-lens]');
    if (!btn) return;
    state.lenses[btn.dataset.lens] = !state.lenses[btn.dataset.lens];
    renderLayout();
    paint();
  });
  const toolbar = document.querySelector('.toolbar');
  if (toolbar) toolbar.addEventListener('click', e => {
    const btn = e.target.closest('[data-panel]');
    if (!btn) return;
    const id = btn.dataset.panel;
    const next = !state.panels[id];
    const factorsOn = currentTopic().id === 'factors';
    const others = Object.keys(state.panels).some(k => k !== id && state.panels[k] && (k !== 'graph' || factorsOn));
    if (!next && !others) return;
    state.panels[id] = next;
    renderLayout();
    paint();
  });
  if ($('itemSelect')) $('itemSelect').onchange = e => {
    if (!currentTopic().choose) return;
    openAt(state.topic, e.target.value === '' ? -1 : Number(e.target.value));
  };
  if ($('prevTopic')) $('prevTopic').onclick = () => openAt((state.topic + TOPICS.length - 1) % TOPICS.length);
  if ($('nextTopic')) $('nextTopic').onclick = () => openAt((state.topic + 1) % TOPICS.length);
  canvas.addEventListener('pointerdown', e => {
    const rect = canvas.getBoundingClientRect();
    const hit = pickAt(e.clientX - rect.left, e.clientY - rect.top);
    const picked = currentTag();
    const partPick = picked.kind === 'experiment' && !(picked.steps && picked.steps.length);
    if (!hit || !hit.id || currentTopic().id === 'factors' || partPick) return;
    const items = currentTag().items || [];
    if (!items.some(item => item.id === hit.id)) return;
    state.label = hit.id;
    renderLabels();
    paint();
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
      const id = activeItem() ? activeItem().id : '';
      if (id !== shownId) renderLabels();
    }
    paint();
    requestAnimationFrame(tick);
  }

  render();
  requestAnimationFrame(tick);
})();
