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


  function drawRootCutaway(ctx, w, h, focus) {
    const on = id => focus === id;
    const cx = w * 0.44;
    const topY = 44;
    const botY = Math.min(h - 32, topY + 230);
    const rw = Math.min(54, w * 0.14);
    const rh = botY - topY;

    // 3D-style cutaway dicot root (matching textbook diagram)
    // Root hairs extending from epidermis on both sides
    ctx.strokeStyle = '#d4b86a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const hy = topY + 14 + i * (rh * 0.08);
      const len = 18 + (i % 3) * 8;
      ctx.beginPath();
      ctx.moveTo(cx - rw, hy);
      ctx.quadraticCurveTo(cx - rw - len * 0.5, hy - 5, cx - rw - len, hy + 2);
      ctx.moveTo(cx + rw, hy);
      ctx.quadraticCurveTo(cx + rw + len * 0.5, hy + 4, cx + rw + len, hy - 3);
      ctx.stroke();
    }

    // Outer epidermis + tapering root body
    ctx.beginPath();
    ctx.moveTo(cx - rw, topY);
    ctx.lineTo(cx - rw * 0.86, botY - 34);
    ctx.quadraticCurveTo(cx, botY + 18, cx + rw * 0.86, botY - 34);
    ctx.lineTo(cx + rw, topY);
    ctx.closePath();
    ctx.fillStyle = '#f3e3b8';
    ctx.fill();
    ctx.strokeStyle = '#c2a458';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cutaway cortex (pinkish-tan inner layer)
    ctx.beginPath();
    ctx.moveTo(cx - rw * 0.78, topY);
    ctx.lineTo(cx - rw * 0.66, botY - 36);
    ctx.quadraticCurveTo(cx, botY + 6, cx + rw * 0.66, botY - 36);
    ctx.lineTo(cx + rw * 0.78, topY);
    ctx.closePath();
    ctx.fillStyle = '#f4d3d3';
    ctx.fill();
    ctx.strokeStyle = '#c98e8e';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Central vascular bundle: Xylem (red core) + Phloem (blue flanking strands)
    const xw = rw * 0.22;
    ctx.fillStyle = on('xylem') ? '#176eaa' : '#c83e3b';
    ctx.beginPath();
    ctx.moveTo(cx - xw, topY);
    ctx.lineTo(cx - xw * 0.6, botY - 40);
    ctx.quadraticCurveTo(cx, botY - 26, cx + xw * 0.6, botY - 40);
    ctx.lineTo(cx + xw, topY);
    ctx.closePath();
    ctx.fill();
    hot({ id: 'xylem', x: cx - xw - 4, y: topY, w: xw * 2 + 8, h: rh - 36 });

    [-1, 1].forEach(dir => {
      ctx.fillStyle = on('phloem') ? '#d96b27' : '#3d8bc8';
      ctx.fillRect(cx + dir * (xw + 4) - 3, topY, 6, rh - 44);
    });
    hot({ id: 'phloem', x: cx + xw, y: topY, w: 14, h: rh - 40 });
    hot({ id: 'phloem', x: cx - xw - 14, y: topY, w: 14, h: rh - 40 });

    // Top transverse cross-section ellipse (3D cutaway top)
    ctx.beginPath();
    ctx.ellipse(cx, topY, rw, 14, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f8e6e6';
    ctx.fill();
    ctx.strokeStyle = '#c2a458';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Star-shaped xylem at top centre
    ctx.fillStyle = on('xylem') ? '#176eaa' : '#c83e3b';
    ctx.beginPath();
    ctx.ellipse(cx, topY, xw * 1.4, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx, topY, 4.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Root cap at bottom tip
    ctx.beginPath();
    ctx.moveTo(cx - rw * 0.68, botY - 28);
    ctx.quadraticCurveTo(cx, botY + 20, cx + rw * 0.68, botY - 28);
    ctx.quadraticCurveTo(cx, botY + 2, cx - rw * 0.68, botY - 28);
    ctx.fillStyle = '#e6b8b8';
    ctx.fill();

    // Callout labels
    const lx = cx + rw + 28;
    const rx = cx - rw - 24;
    function call(px, py, tx, ty, lbl, align, col) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
      text(ctx, lbl, tx + (align === 'right' ? -4 : 4), ty, { align: align, size: 11, weight: '700', color: col });
    }
    call(cx + rw * 0.7, topY - 4, lx, topY - 6, 'Epidermis 表皮', 'left', '#6b5a2a');
    call(cx + rw + 14, topY + 28, lx, topY + 28, 'Root hair 根毛', 'left', '#8a6a2a');
    call(cx + rw * 0.5, topY + rh * 0.48, lx, topY + rh * 0.48, 'Cortex 皮層', 'left', '#8a4a4a');
    call(cx + rw * 0.25, botY - 8, lx, botY - 8, 'Root cap 根冠', 'left', '#8a4a4a');
    call(cx - 2, topY + rh * 0.36, rx, topY + rh * 0.36, 'Xylem 木質部', 'right', on('xylem') ? BLUE : '#c83e3b');
    call(cx - xw - 4, topY + rh * 0.58, rx, topY + rh * 0.58, 'Phloem 韌皮部', 'right', on('phloem') ? '#d96b27' : '#3d8bc8');
    text(ctx, 'Dicot root 雙子葉植物根 · 3D cutaway 立體縱橫切', w / 2, h - 10, { align: 'center', size: 11, weight: '700', color: TEAL });
  }

  function drawStem(ctx, w, h, focus) {
    const on = id => focus === id;
    const cx = w * 0.34;
    const cy = Math.max(110, h * 0.48);
    const outerR = Math.min(w * 0.22, h * 0.30, 82);
    const camR = outerR * 0.72;
    const nBundles = 8;

    disk(ctx, cx, cy, outerR, '#88b86a', '#4a7a32', 2);
    disk(ctx, cx, cy, outerR * 0.93, '#f7f8e8', '#a8b88a', 1);
    disk(ctx, cx, cy, outerR * 0.56, '#fbfcf5', '#e2e6d5', 1);

    ctx.beginPath();
    ctx.arc(cx, cy, camR, 0, Math.PI * 2);
    ctx.strokeStyle = '#d99a26';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    for (let i = 0; i < nBundles; i++) {
      const ang = (i / nBundles) * Math.PI * 2;
      const cos = Math.cos(ang), sin = Math.sin(ang);

      // Outer Phloem (ORANGE)
      const px = cx + cos * (camR + outerR * 0.09);
      const py = cy + sin * (camR + outerR * 0.09);
      ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
      ctx.beginPath(); ctx.ellipse(0, 0, outerR * 0.09, outerR * 0.11, 0, -Math.PI * 0.5, Math.PI * 0.5); ctx.closePath();
      ctx.fillStyle = on('phloem') ? '#d96b27' : '#e89c66';
      ctx.fill(); ctx.strokeStyle = '#8f4212'; ctx.lineWidth = on('phloem') ? 2 : 1; ctx.stroke();
      ctx.restore();
      hot({ id: 'phloem', x: px - 12, y: py - 12, w: 24, h: 24 });

      // Inner Xylem (BLUE)
      const xx = cx + cos * (camR - outerR * 0.11);
      const xy = cy + sin * (camR - outerR * 0.11);
      ctx.save(); ctx.translate(xx, xy); ctx.rotate(ang);
      ctx.beginPath(); ctx.ellipse(0, 0, outerR * 0.11, outerR * 0.10, 0, Math.PI * 0.5, Math.PI * 1.5); ctx.closePath();
      ctx.fillStyle = on('xylem') ? '#176eaa' : '#6aa6d6';
      ctx.fill(); ctx.strokeStyle = '#0e4873'; ctx.lineWidth = on('xylem') ? 2 : 1; ctx.stroke();
      ctx.restore();
      hot({ id: 'xylem', x: xx - 12, y: xy - 12, w: 24, h: 24 });
    }

    const lx = cx + outerR + 14;
    const maxW = Math.max(60, w - lx - 6);
    function call(px, py, ty, lbl, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(lx - 3, ty); ctx.stroke();
      text(ctx, lbl, lx, ty, { size: Math.min(11, Math.max(9, Math.floor(maxW / (lbl.length * 0.65)))), weight: '700', color: col });
    }
    const a45 = Math.PI / 4;
    call(cx + Math.cos(-a45 * 1.15) * outerR * 0.96, cy + Math.sin(-a45 * 1.15) * outerR * 0.96, cy - 64, 'Epidermis 表皮', '#4a7a32');
    call(cx + Math.cos(-a45) * (camR - outerR * 0.11), cy + Math.sin(-a45) * (camR - outerR * 0.11), cy - 34, 'Xylem 木質部', '#176eaa');
    call(cx + camR, cy, cy - 4, 'Cambium 形成層', '#a67c1d');
    call(cx + Math.cos(a45) * (camR + outerR * 0.09), cy + Math.sin(a45) * (camR + outerR * 0.09), cy + 26, 'Phloem 韌皮部', '#d96b27');
    call(cx + outerR * 0.22, cy + outerR * 0.78, cy + 56, 'Cortex 皮層', '#5b706b');
    text(ctx, 'Pith 髓', cx, cy, { align: 'center', size: 11, weight: '700', color: '#5b706b' });
    text(ctx, 'Dicot stem 雙子葉莖 · T.S. 橫切', w / 2, h - 10, { align: 'center', size: 11, weight: '700', color: TEAL });
  }

  function drawLeafVein(ctx, w, h, focus) {
    const on = id => focus === id;
    const cx = w * 0.5;
    const cy = Math.max(115, h * 0.50);
    const halfW = Math.min(w * 0.43, 185);
    const midR = Math.min(48, w * 0.13);

    // Outer curved leaf blade + bulging central midrib (matching textbook diagram)
    ctx.beginPath();
    ctx.moveTo(cx - halfW, cy - 34);
    ctx.quadraticCurveTo(cx - halfW * 0.45, cy - 16, cx - midR * 0.85, cy - 18);
    ctx.quadraticCurveTo(cx, cy - 36, cx + midR * 0.85, cy - 18);
    ctx.quadraticCurveTo(cx + halfW * 0.45, cy - 16, cx + halfW, cy - 34);
    ctx.lineTo(cx + halfW, cy - 4);
    ctx.quadraticCurveTo(cx + halfW * 0.45, cy + 14, cx + midR * 0.9, cy + 20);
    ctx.quadraticCurveTo(cx, cy + 56, cx - midR * 0.9, cy + 20);
    ctx.quadraticCurveTo(cx - halfW * 0.45, cy + 14, cx - halfW, cy - 4);
    ctx.closePath();
    ctx.fillStyle = '#d8df9e';
    ctx.fill();
    ctx.strokeStyle = '#6e7a3a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Helper: draw oval vascular bundle (upper = Xylem BLUE, lower = Phloem ORANGE)
    function drawBundle(bx, by, rx, ry, rot) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot || 0);
      // Upper half: Xylem (BLUE)
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = on('xylem') ? '#176eaa' : '#6aa6d6';
      ctx.fill();
      ctx.strokeStyle = '#0e4873';
      ctx.lineWidth = on('xylem') ? 2.2 : 1.3;
      ctx.stroke();
      // Lower half: Phloem (ORANGE)
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = on('phloem') ? '#d96b27' : '#e89c66';
      ctx.fill();
      ctx.strokeStyle = '#8f4212';
      ctx.lineWidth = on('phloem') ? 2.2 : 1.3;
      ctx.stroke();
      ctx.restore();
    }

    // Central midrib vascular bundle
    const vrX = Math.min(34, midR * 0.72);
    const vrY = Math.min(18, midR * 0.42);
    drawBundle(cx, cy + 6, vrX, vrY, 0);
    hot({ id: 'xylem', x: cx - vrX, y: cy + 6 - vrY, w: vrX * 2, h: vrY });
    hot({ id: 'phloem', x: cx - vrX, y: cy + 6, w: vrX * 2, h: vrY });

    // Two small veins in the left and right wings
    const svL = { x: cx - halfW * 0.68, y: cy - 11 };
    const svR = { x: cx + halfW * 0.68, y: cy - 11 };
    drawBundle(svL.x, svL.y, 14, 8, 0.22);
    drawBundle(svR.x, svR.y, 14, 8, -0.22);

    // Clean callouts matching textbook diagram
    function call(px, py, tx, ty, lbl, align, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
      text(ctx, lbl, tx, ty + (ty < py ? -6 : 12), { align: align, size: 11, weight: '700', color: col });
    }
    const lx1 = Math.max(66, cx - 64), lx2 = Math.min(w - 66, cx + 64);
    ctx.strokeStyle = '#176eaa'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx - 10, cy + 6 - vrY * 0.5); ctx.lineTo(lx1, cy - 50); ctx.stroke();
    text(ctx, 'Xylem 木質部 (top 上)', lx1, cy - 58, { align: 'center', size: 10.5, weight: '700', color: '#176eaa' });
    ctx.strokeStyle = '#d96b27'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx + 10, cy + 6 + vrY * 0.5); ctx.lineTo(lx2, cy - 50); ctx.stroke();
    text(ctx, 'Phloem 韌皮部 (bottom 下)', lx2, cy - 58, { align: 'center', size: 10.5, weight: '700', color: '#d96b27' });
    call(svL.x, svL.y + 8, svL.x, cy + 52, 'Small vein 小葉脈', 'center', '#4f6132');
    call(cx, cy + 40, cx, cy + 64, 'Midrib 中脈', 'center', '#4f6132');
    call(cx + vrX + 6, cy + 6, cx + halfW * 0.72, cy + 44, 'Vascular bundle 維管束', 'center', INK);
    text(ctx, 'Dicot leaf 雙子葉葉 · transverse section 橫切', w / 2, h - 10, { align: 'center', size: 11, weight: '700', color: TEAL });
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
    const x = box.x, y = box.y, w = box.w, h = box.h;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = on ? '#f2f8fd' : '#fbfcfa';
    ctx.fill();
    ctx.strokeStyle = on ? BLUE : '#c8d9d2';
    ctx.lineWidth = on ? 2.4 : 1.4;
    ctx.stroke();

    text(ctx, 'Xylem vessel 導管', x + 16, y + 22, { size: 14, weight: '700', color: BLUE });

    const cx = x + w * 0.66;
    const topY = y + 48;
    const botY = y + h - 26;
    const vh = botY - topY;
    const rx = Math.min(44, w * 0.14);

    // 2D cutaway xylem vessel matching the 3D woody cutaway replica (helical ridges + 3 perforated plates + outer pits)
    const gradIn = ctx.createLinearGradient(cx - rx, topY, cx + rx, topY);
    gradIn.addColorStop(0, '#5e3a1c');
    gradIn.addColorStop(0.5, '#9b6b3a');
    gradIn.addColorStop(1, '#5e3a1c');
    ctx.fillStyle = gradIn;
    ctx.fillRect(cx - rx, topY, rx * 2, vh);

    // Organic woody lignified side walls (golden-tan left, reddish-brown right)
    ctx.fillStyle = '#a87d42';
    ctx.beginPath();
    ctx.moveTo(cx - rx - 10, topY);
    for (let yy = topY; yy <= botY; yy += 12) {
      ctx.lineTo(cx - rx - 10 - Math.sin(yy * 0.11) * 2.5, yy);
    }
    ctx.lineTo(cx - rx, botY);
    ctx.lineTo(cx - rx, topY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#9b4f2b';
    ctx.beginPath();
    ctx.moveTo(cx + rx, topY);
    ctx.lineTo(cx + rx, botY);
    for (let yy = botY; yy >= topY; yy -= 12) {
      ctx.lineTo(cx + rx + 10 + Math.cos(yy * 0.12) * 2.5, yy);
    }
    ctx.closePath();
    ctx.fill();

    // Diagonal helical lignin thickenings along the inner concave wall
    ctx.strokeStyle = '#cfa36b';
    ctx.lineWidth = 2.6;
    for (let yy = topY + 12; yy < botY - 6; yy += 15) {
      ctx.beginPath();
      ctx.moveTo(cx - rx, yy);
      ctx.quadraticCurveTo(cx, yy + 9, cx + rx, yy + 2);
      ctx.stroke();
    }

    // Three horizontal perforated plates (matching 3D model)
    const xPlates = [topY + vh * 0.22, topY + vh * 0.52, topY + vh * 0.80];
    xPlates.forEach(py => {
      ctx.beginPath();
      ctx.ellipse(cx, py, rx, 6.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#d9c29c';
      ctx.fill();
      ctx.strokeStyle = '#6e4722';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      [-16, -6, 6, 16].forEach(dx => disk(ctx, cx + dx, py, 2.3, '#5e3a1c', '#8a6234', 0.8));
    });

    // Recessed pits on outer lignified wall
    for (let i = 0; i < 6; i++) {
      const py = topY + 18 + i * (vh / 6.2);
      disk(ctx, cx - rx - 5, py, 2.8, '#5c361c', '#d9c29c', 0.8);
      disk(ctx, cx + rx + 5, py + 7, 2.8, '#5c361c', '#d9c29c', 0.8);
    }

    // Upward water flow arrow inside hollow lumen
    arrow(ctx, cx, botY - 10, cx, topY + 14, '#ffffff', 2.2, 7);

    // Clean labels on the left with pointer lines
    const tx = x + 16;
    function lbl(yy, en, zh, px, py) {
      text(ctx, en, tx, yy, { size: 11, weight: '700', color: '#5c361c' });
      text(ctx, zh, tx, yy + 13, { size: 11, weight: '700', color: '#5c361c' });
      ctx.font = '700 11px ' + FONT;
      const sx = tx + Math.max(ctx.measureText(en).width, ctx.measureText(zh).width) + 8;
      ctx.strokeStyle = '#5c361c'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(sx, yy + 5); ctx.lineTo(px, py); ctx.stroke();
      disk(ctx, px, py, 2.5, '#5c361c', '#fff', 1);
    }
    lbl(topY + 10, 'perforated plate', '穿孔端壁', cx - rx + 6, xPlates[0]);
    lbl(topY + vh * 0.42, 'wall pit', '紋孔', cx - rx - 5, topY + 18 + 2 * (vh / 6.2));
    lbl(topY + vh * 0.72, 'lignified wall', '木質化細胞壁', cx - rx - 6, topY + vh * 0.74);

    hot({ id: 'xylem', x: x, y: y, w: w, h: h });
  }

  function drawSieveCard(ctx, box, on) {
    const x = box.x, y = box.y, w = box.w, h = box.h;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = on ? '#fdf5ef' : '#fbfcfa';
    ctx.fill();
    ctx.strokeStyle = on ? '#d96b27' : '#c8d9d2';
    ctx.lineWidth = on ? 2.4 : 1.4;
    ctx.stroke();

    text(ctx, 'Phloem vessel 韌皮部', x + 16, y + 22, { size: 14, weight: '700', color: '#b84f18' });

    const cx = x + w * 0.58;
    const topY = y + 48;
    const botY = y + h - 26;
    const vh = botY - topY;
    const rx = Math.min(34, w * 0.11);
    const plateYs = [topY + vh * 0.22, topY + vh * 0.52, topY + vh * 0.80];

    // Irregular organic cutaway sieve tube (pinched gently at sieve plates, matching 3D phloem)
    const grad = ctx.createLinearGradient(cx - rx, topY, cx + rx, topY);
    grad.addColorStop(0, '#9e4a18');
    grad.addColorStop(0.5, '#e2a05a');
    grad.addColorStop(1, '#9e4a18');
    ctx.fillStyle = grad;
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const yy = topY + (vh * i) / 32;
      let pinch = 1.0;
      plateYs.forEach(py => { const d = Math.abs(yy - py); if (d < 18) pinch -= 0.11 * Math.cos((d / 18) * Math.PI * 0.5); });
      const lx = cx - rx * pinch + Math.sin(yy * 0.08) * 2.2;
      if (i === 0) ctx.moveTo(lx, yy); else ctx.lineTo(lx, yy);
    }
    for (let i = 32; i >= 0; i--) {
      const yy = topY + (vh * i) / 32;
      let pinch = 1.0;
      plateYs.forEach(py => { const d = Math.abs(yy - py); if (d < 18) pinch -= 0.11 * Math.cos((d / 18) * Math.PI * 0.5); });
      const rxp = cx + rx * pinch + Math.sin(yy * 0.08) * 2.2;
      ctx.lineTo(rxp, yy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6e280a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Cytoplasmic strands running through the sieve tube
    ctx.strokeStyle = 'rgba(255, 224, 150, 0.8)';
    ctx.lineWidth = 1.8;
    [-10, 0, 10].forEach((dx, idx) => {
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const yy = topY + 6 + ((vh - 12) * i) / 20;
        const sx = cx + dx + Math.sin(yy * 0.09 + idx) * 2.5;
        if (i === 0) ctx.moveTo(sx, yy); else ctx.lineTo(sx, yy);
      }
      ctx.stroke();
    });

    // Three perforated sieve plates
    plateYs.forEach(py => {
      ctx.beginPath();
      ctx.ellipse(cx, py, rx * 0.9, 6.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f2d39b';
      ctx.fill();
      ctx.strokeStyle = '#6e280a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      [-14, -5, 5, 14].forEach(dx => disk(ctx, cx + dx, py, 2.4, '#ffffff', '#6e280a', 0.9));
    });

    // Three stacked organic companion cells with nuclei alongside the sieve tube
    const ccX = cx + rx + 5;
    const ccW = Math.min(30, w * 0.10);
    const segH = (vh - 14) / 3;
    for (let i = 0; i < 3; i++) {
      const cy0 = topY + 4 + i * (segH + 3);
      roundRect(ctx, ccX, cy0, ccW, segH - 2, 10);
      ctx.fillStyle = '#f2be86';
      ctx.fill();
      ctx.strokeStyle = '#8f4212';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Living nucleus
      ctx.beginPath();
      ctx.ellipse(ccX + ccW * 0.5, cy0 + segH * 0.48, 5.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#7b3b7e';
      ctx.fill();
      ctx.strokeStyle = '#3b1840';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Clean labels on the left with pointer lines
    const tx = x + 16;
    function lbl(yy, en, zh, px, py) {
      text(ctx, en, tx, yy, { size: 11, weight: '700', color: '#6e280a' });
      text(ctx, zh, tx, yy + 13, { size: 11, weight: '700', color: '#6e280a' });
      ctx.font = '700 11px ' + FONT;
      const sx = tx + Math.max(ctx.measureText(en).width, ctx.measureText(zh).width) + 8;
      ctx.strokeStyle = '#6e280a'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(sx, yy + 5); ctx.lineTo(px, py); ctx.stroke();
      disk(ctx, px, py, 2.5, '#6e280a', '#fff', 1);
    }
    lbl(topY + 4, 'sieve plate', '篩板', cx - rx * 0.85, plateYs[0]);
    lbl(topY + vh * 0.28, 'cytoplasmic strand', '細胞質絲', cx - 10, topY + vh * 0.36);
    lbl(topY + vh * 0.56, 'companion cell', '伴細胞', ccX + ccW * 0.35, topY + 4 + 1.5 * (segH + 3));
    lbl(topY + vh * 0.78, 'nucleus', '細胞核', ccX + ccW * 0.5, topY + 4 + 2 * (segH + 3) + segH * 0.48);

    hot({ id: 'phloem', x: x, y: y, w: w, h: h });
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
    ctx.fillStyle = '#f8fbf9';
    ctx.fillRect(0, 0, w, h);
    const step = api.step || 0;
    const local = localOf(api.t, step, stepCount() || 1);
    const tag = api.tag || 'leaf';
    if (tag === 'leaf') drawLeafAnim101(ctx, w, h, step, local);
    else if (tag === 'pull') drawRootAnim103(ctx, w, h, step, local);
    else drawMineralAnim(ctx, w, h, step, local);
  }

  // Replica of Oxford Animation 10.1: Transpiration in plants (matching Oxford visual style)
  function drawLeafAnim101(ctx, w, h, step, local) {
    // Blue outer atmosphere background + dark interior air-space cavity
    ctx.fillStyle = '#5c85d6';
    ctx.fillRect(0, 0, w, h);
    const padL = 18;
    const padR = 8;
    const topY = 6;
    const botY = h - 22;
    const innerW = w - padL - padR;
    const innerH = botY - topY;

    // Dark interior air space background
    ctx.fillStyle = '#181c12';
    ctx.fillRect(padL, topY, innerW, innerH);

    // 1. Palisade mesophyll (top row: tall bright-green cells, dark-green walls, blue vacuoles, chloroplasts & nuclei)
    const palCols = Math.max(8, Math.floor(innerW / 54));
    const palW = innerW / palCols;
    const palH = innerH * 0.27;
    for (let i = 0; i < palCols; i++) {
      const px = padL + i * palW + 2;
      const pw = palW - 4;
      roundRect(ctx, px, topY + 2, pw, palH, 10);
      ctx.fillStyle = '#7cd98e';
      ctx.fill();
      ctx.strokeStyle = '#24592c';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      // Light-blue central vacuole
      roundRect(ctx, px + pw * 0.24, topY + palH * 0.16, pw * 0.52, palH * 0.64, 5);
      ctx.fillStyle = '#6baed6';
      ctx.fill();
      ctx.strokeStyle = '#4a8ab5';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Chloroplasts & red nucleus
      disk(ctx, px + pw * 0.2, topY + palH * 0.22, 2.2, '#1a3d1e', null);
      disk(ctx, px + pw * 0.8, topY + palH * 0.55, 2.2, '#1a3d1e', null);
      disk(ctx, px + pw * 0.72, topY + palH * 0.84, 3.0, '#9e2a2b', null);
    }

    // 2. Vascular bundle on the right — exact Oxford style (ring of orange sheath cells, crimson-backed pink hollow xylem on top, navy-backed cyan phloem on bottom)
    const vbR = Math.min(innerW * 0.15, innerH * 0.25);
    const vbX = padL + innerW * 0.80;
    const vbY = topY + palH + innerH * 0.31;

    // Clipped interior halves: deep crimson-red upper (xylem matrix), deep navy-blue lower (phloem matrix)
    ctx.save();
    ctx.beginPath();
    ctx.arc(vbX, vbY, vbR, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#7c1a24';
    ctx.fillRect(vbX - vbR, vbY - vbR, vbR * 2, vbR * 1.05);
    ctx.fillStyle = '#132a6b';
    ctx.fillRect(vbX - vbR, vbY + vbR * 0.02, vbR * 2, vbR);

    // Upper half: tightly packed thick pink-walled hollow xylem vessels (dark purple-black lumens)
    const xylCells = [
      [-0.44, -0.44, 0.28, 0.26], [0.02, -0.48, 0.30, 0.28], [0.46, -0.42, 0.28, 0.26],
      [-0.62, -0.08, 0.24, 0.24], [-0.20, -0.08, 0.27, 0.25], [0.22, -0.08, 0.25, 0.24], [0.60, -0.08, 0.25, 0.25],
      [0.02, 0.16, 0.20, 0.16]
    ];
    xylCells.forEach(([dx, dy, rw, rh]) => {
      const cw = vbR * rw;
      const ch = vbR * rh;
      const cx0 = vbX + dx * vbR - cw;
      const cy0 = vbY + dy * vbR - ch;
      roundRect(ctx, cx0, cy0, cw * 2, ch * 2, 7);
      ctx.fillStyle = '#240c16';
      ctx.fill();
      ctx.strokeStyle = '#df7492';
      ctx.lineWidth = Math.max(3, vbR * 0.09);
      ctx.stroke();
      // Bright glowing water droplets welling up inside the hollow xylem lumens on Step 5
      if (step >= 4) {
        const pulse = 0.55 + 0.35 * Math.sin(animTime * 4.5 + dx * 3);
        roundRect(ctx, cx0 + 3, cy0 + 3, cw * 2 - 6, ch * 2 - 6, 4);
        ctx.fillStyle = 'rgba(56, 189, 248, ' + (pulse * 0.55).toFixed(2) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, ' + pulse.toFixed(2) + ')';
        ctx.lineWidth = 2.0;
        ctx.stroke();
        // Specular water droplet inside each xylem vessel
        disk(ctx, cx0 + cw, cy0 + ch, Math.max(3.5, cw * 0.38), '#38bdf8', '#e0f2fe', 1.2);
      }
    });

    // Lower half: tightly packed cyan-walled phloem cells
    const phRows = [
      { y: 0.22, xs: [-0.68, -0.44, -0.22, 0.24, 0.46, 0.68], s: 0.105 },
      { y: 0.44, xs: [-0.58, -0.36, -0.14, 0.08, 0.30, 0.52, 0.70], s: 0.095 },
      { y: 0.65, xs: [-0.42, -0.20, 0.02, 0.24, 0.44], s: 0.090 },
      { y: 0.82, xs: [-0.22, 0.0, 0.22], s: 0.080 }
    ];
    phRows.forEach(row => {
      row.xs.forEach(dx => {
        const sr = vbR * row.s;
        roundRect(ctx, vbX + dx * vbR - sr, vbY + row.y * vbR - sr * 0.9, sr * 2, sr * 1.8, 4);
        ctx.fillStyle = '#142926';
        ctx.fill();
        ctx.strokeStyle = '#6ec8c4';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      });
    });
    ctx.restore();

    // Outer ring of individual oval orange-brown bundle sheath cells (each with a blue-grey inner vacuole)
    const sheathCount = 16;
    for (let i = 0; i < sheathCount; i++) {
      const a = (i / sheathCount) * Math.PI * 2;
      const sx = vbX + Math.cos(a) * (vbR + 5);
      const sy = vbY + Math.sin(a) * (vbR + 5);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, vbR * 0.20, vbR * 0.095, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#c97c2c';
      ctx.fill();
      ctx.strokeStyle = '#5c3310';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, vbR * 0.11, vbR * 0.04, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#5c78a8';
      ctx.fill();
      ctx.restore();
    }
    text(ctx, 'Xylem 木質部', vbX, vbY - vbR - 16, { align: 'center', size: 10.5, weight: '700', color: '#fbcfe8' });
    text(ctx, 'Phloem 韌皮部', vbX, vbY + vbR + 18, { align: 'center', size: 10.5, weight: '700', color: '#99f6e4' });

    // 3. Spongy mesophyll cells (yellow-green rounded cells with blue vacuoles)
    const stomaX = padL + innerW * 0.21;
    const spY0 = topY + palH + 6;
    const spH = botY - 22 - spY0;
    const spongy = [
      { x: 0.11, y: 0.15, rx: 0.085, ry: 0.14, film: true },
      { x: 0.31, y: 0.15, rx: 0.085, ry: 0.13, film: true },
      { x: 0.50, y: 0.18, rx: 0.080, ry: 0.13, film: false },
      { x: 0.07, y: 0.48, rx: 0.065, ry: 0.13, film: true },
      { x: 0.34, y: 0.44, rx: 0.065, ry: 0.12, film: true },
      { x: 0.50, y: 0.46, rx: 0.082, ry: 0.13, film: false },
      { x: 0.14, y: 0.78, rx: 0.045, ry: 0.15, film: true },
      { x: 0.36, y: 0.68, rx: 0.075, ry: 0.11, film: true },
      { x: 0.50, y: 0.72, rx: 0.068, ry: 0.11, film: false },
      { x: 0.63, y: 0.68, rx: 0.068, ry: 0.12, film: false }
    ];

    // Blue water film lining the air-space border (visibly thins on Step 3 as water is lost!)
    const filmShrink = step === 2 ? local : (step > 2 ? 0.55 : 0);
    const filmPad = 5.5 - filmShrink * 3.2;
    const filmAlpha = 0.78 - filmShrink * 0.36;
    spongy.forEach(c => {
      if (!c.film) return;
      const cx = padL + innerW * c.x;
      const cy = spY0 + spH * c.y;
      ctx.beginPath();
      ctx.ellipse(cx, cy, innerW * c.rx + filmPad, spH * c.ry + filmPad, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(37, 99, 235, ' + filmAlpha.toFixed(2) + ')';
      ctx.fill();
    });

    // Draw spongy mesophyll cells (vacuoles visibly shrink on Step 3 when water potential drops, then refill on Step 4)
    spongy.forEach((c, idx) => {
      const cx = padL + innerW * c.x;
      const cy = spY0 + spH * c.y;
      const rx = innerW * c.rx;
      const ry = spH * c.ry;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = (step === 2 && c.film) ? '#d6df64' : '#e6ef6b';
      ctx.fill();
      ctx.strokeStyle = '#2d5e24';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Vacuole (blue water spot) size dynamically shrinks when ψ decreases and grows bigger when water enters!
      let vacScale = 1.0;
      const isNeighbour = !c.film && (idx === 2 || idx === 5 || idx === 8 || idx === 9);
      if (c.film) {
        if (step === 2) vacScale = 1.0 - 0.60 * local;         // Step 3: loses water -> shrinks smaller
        else if (step === 3) vacScale = 0.40 + 0.48 * local;   // Step 4: gains water by osmosis -> grows bigger
        else if (step >= 4) vacScale = 0.88;
      } else if (isNeighbour) {
        if (step === 3) vacScale = 1.0 - 0.52 * local;         // Step 4: gives water to air-space cells -> shrinks smaller
        else if (step >= 4) vacScale = 0.48 + 0.46 * local;    // Step 5: receives water from xylem -> grows bigger again
      }
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.56 * vacScale, ry * 0.48 * vacScale, 0, 0, Math.PI * 2);
      ctx.fillStyle = vacScale < 0.65 ? '#5b92c2' : '#7ec0ee';
      ctx.fill();
      ctx.strokeStyle = '#3b74a8';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // Chloroplasts & red nucleus
      disk(ctx, cx - rx * 0.65, cy - ry * 0.2, 2.2, '#1a3d1e', null);
      disk(ctx, cx + rx * 0.58, cy + ry * 0.35, 2.2, '#1a3d1e', null);
      disk(ctx, cx + rx * 0.55, cy - ry * 0.4, 2.8, '#9e2a2b', null);
      if (step === 2 && idx === 1) {
        text(ctx, 'ψ ↓', cx, cy + 1, { align: 'center', size: 11, weight: '700', color: '#991b1b' });
      }
    });

    // 4. Lower epidermis (orange-brown oval cells + yellow cuticle) + dark-green Guard cells & Stoma on left
    const epiY = botY - 11;
    ctx.fillStyle = '#f2e86d';
    ctx.fillRect(padL, botY - 3, stomaX - 18 - padL, 4);
    ctx.fillRect(stomaX + 18, botY - 3, padL + innerW - (stomaX + 18), 4);

    for (let x0 = padL + 22; x0 < padL + innerW - 14; x0 += 46) {
      if (Math.abs(x0 - stomaX) < 42) continue;
      ctx.beginPath();
      ctx.ellipse(x0, epiY, 21, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#e89b66';
      ctx.fill();
      ctx.strokeStyle = '#5c3317';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x0, epiY, 10, 3.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#c9d6e8';
      ctx.fill();
    }
    [-1, 1].forEach(dir => {
      const gx = stomaX + dir * 24;
      ctx.beginPath();
      ctx.ellipse(gx, epiY - 1, 18, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2d6332';
      ctx.fill();
      ctx.strokeStyle = '#153618';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(gx, epiY, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#e89b66';
      ctx.fill();
    });
    text(ctx, 'Stoma 氣孔', stomaX, botY + 12, { align: 'center', size: 11, weight: '700', color: '#ffffff' });

    // 5. Step-by-step animations — vapour particles emerge from the blue water film and bounce strictly inside the dark air-space cavity!
    const airX = stomaX;
    const airY = spY0 + spH * 0.56;
    if (step >= 0) {
      // Emerging vapour droplets leaving the outer edge of the blue water film into the dark cavity
      flowDots(ctx, [[padL + innerW * 0.165, spY0 + spH * 0.29], [airX - innerW * 0.015, airY - spH * 0.08]], 4, 0.55, 2.9);
      flowDots(ctx, [[padL + innerW * 0.265, spY0 + spH * 0.36], [airX + innerW * 0.015, airY - spH * 0.04]], 4, 0.50, 2.9);

      // Accumulated water vapour particles bouncing strictly inside the dark air-space cavity (never touching mesophyll cells)
      const accumCount = step === 0 ? Math.max(3, Math.floor(3 + local * 18)) : 16;
      for (let i = 0; i < accumCount; i++) {
        const seedA = i * 2.39996;
        const radX = (innerW * 0.028) * (0.15 + 0.85 * ((i * 37) % 100) / 100);
        const radY = (spH * 0.14) * (0.15 + 0.85 * ((i * 53) % 100) / 100);
        const px = airX + Math.cos(seedA + animTime * 1.4) * radX;
        const py = airY + Math.sin(seedA * 1.3 + animTime * 1.7) * radY;
        disk(ctx, px, py, 2.9, 'rgba(96, 185, 255, 0.90)', 'rgba(255,255,255,0.45)', 0.7);
      }
    }
    if (step >= 1) {
      // Diffusion strictly straight down out of the stoma into the blue atmosphere
      flowDots(ctx, [[airX, airY + spH * 0.10], [stomaX, h - 2]], 6, 0.65, 3.3);
      arrow(ctx, stomaX, epiY - 14, stomaX, botY + 14, '#ffffff', 2.2, 6);
    }
    if (step >= 3) {
      // Osmosis from plump neighbouring mesophyll cells into water-depleted cells
      arrow(ctx, padL + innerW * 0.48, spY0 + spH * 0.18, padL + innerW * 0.34, spY0 + spH * 0.15, '#38bdf8', 2.4, 6);
      flowDots(ctx, [[padL + innerW * 0.50, spY0 + spH * 0.18], [padL + innerW * 0.31, spY0 + spH * 0.15]], 5, 0.6, 3.2);
    }
    if (step >= 4) {
      // Clear water pull from xylem into adjacent mesophyll cells + explicit pill label for first-time learners
      const xStart = vbX - vbR * 0.65;
      const yStart = vbY - vbR * 0.15;
      const xEnd1 = padL + innerW * 0.56, yEnd1 = spY0 + spH * 0.20;
      const xEnd2 = padL + innerW * 0.56, yEnd2 = spY0 + spH * 0.46;
      arrow(ctx, xStart, yStart, xEnd1, yEnd1, '#38bdf8', 3.0, 8);
      arrow(ctx, xStart, yStart + 10, xEnd2, yEnd2, '#38bdf8', 3.0, 8);
      flowDots(ctx, [[xStart, yStart], [xEnd1, yEnd1]], 5, 0.6, 3.8);
      flowDots(ctx, [[xStart, yStart + 10], [xEnd2, yEnd2]], 5, 0.55, 3.8);
      // Readable pill label explaining what the arrow is doing
      const lx = (xStart + xEnd1) * 0.5 - 10;
      const ly = Math.min(yStart, yEnd1) - 22;
      roundRect(ctx, lx - 92, ly - 13, 184, 24, 12);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(ctx, 'Water drawn from xylem 從木質部吸水', lx, ly - 1, { align: 'center', size: 10.5, weight: '700', color: '#e0f2fe' });
    }
  }

  // Replica of Oxford Animation 10.3 (from screen recording): Absorption of water in plants
  function drawRootAnim103(ctx, w, h, step, local) {
    // Step 0: Whole plant -> Stage 1 zoom into small root section (0.45-0.72) -> Stage 2 zoom & cross-fade into cellular root cross-section (0.72-1.0)
    if (step === 0) {
      const soilY = h * 0.62;
      const cx = w * 0.52;
      const zx = cx + 28, zy = soilY + 34;
      const z1 = local > 0.45 ? clamp((local - 0.45) / 0.42, 0, 1) : 0;
      const e1 = z1 * z1 * (3 - 2 * z1);
      // Zoom from 1x all the way to 10x so the 1/10-sized yellow box expands to the EXACT full canvas size (w x h)
      const zoom = 1 + 9 * e1;

      ctx.save();
      if (zoom > 1.001) {
        ctx.translate(w * 0.5, h * 0.5);
        ctx.scale(zoom, zoom);
        ctx.translate(-zx, -zy);
      }

      // Blue sky + olive-brown soil
      const skyGrad = ctx.createLinearGradient(0, 0, 0, soilY);
      skyGrad.addColorStop(0, '#6aa6f8');
      skyGrad.addColorStop(1, '#c8e1ff');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(-w, -h, w * 3, soilY + h);
      ctx.fillStyle = '#63561e';
      ctx.fillRect(-w, soilY, w * 3, h * 2);

      // Branching root system in soil with rising water droplets
      ctx.strokeStyle = '#c88c52';
      ctx.lineWidth = 2.4;
      const roots = [
        [cx, soilY, cx - 75, soilY + 45], [cx, soilY + 8, cx - 45, soilY + 70],
        [cx, soilY + 12, cx - 15, soilY + 82], [cx, soilY, cx + 70, soilY + 48],
        [cx, soilY + 10, cx + 42, soilY + 72], [cx, soilY + 14, cx + 12, soilY + 80]
      ];
      roots.forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, y1 + 14, x2, y2); ctx.stroke();
        flowDots(ctx, [[x2, y2], [cx, soilY + 4]], 4, 0.55, 3.0);
      });

      // Green stem + leaves attached directly to the stem via petioles + sunflower head
      ctx.strokeStyle = '#4e7c34';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx, soilY + 4); ctx.lineTo(cx, 38); ctx.stroke();
      [[-1, 0.52], [1, 0.48], [-1, 0.37], [1, 0.33]].forEach(([dir, fy]) => {
        const sy = h * fy;
        ctx.strokeStyle = '#3f6b28';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(cx, sy + 4); ctx.lineTo(cx + dir * 14, sy - 2); ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx + dir * 22, sy - 4, 18, 7.5, dir * -0.32, 0, Math.PI * 2);
        ctx.fillStyle = '#4d8c38';
        ctx.fill();
        ctx.strokeStyle = '#2d5a1e';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });
      disk(ctx, cx, 34, 22, '#facc15', '#ca8a04', 2);
      disk(ctx, cx, 34, 11, '#78350f', null);

      // Animated water vapour rising and leaving from the attached leaves into the sky
      [[-1, 0.52], [1, 0.48], [-1, 0.37], [1, 0.33]].forEach(([dir, fy], idx) => {
        const lx = cx + dir * 24, ly = h * fy - 6;
        for (let k = 0; k < 3; k++) {
          const t = (animTime * 0.55 + k / 3 + idx * 0.17) % 1;
          const vx = lx + dir * (6 + t * 32);
          const vy = ly - t * 26;
          disk(ctx, vx, vy, 3.2 * (1 - t * 0.35), 'rgba(255, 255, 255, ' + (0.85 - t * 0.7).toFixed(2) + ')', 'rgba(56,189,248,0.5)', 0.8);
        }
      });
      text(ctx, 'Water vapour leaving leaves 水汽從葉散失', w * 0.77, h * 0.22, { align: 'center', size: 11, weight: '700', color: '#0c4a6e' });

      // Rising water column up the stem
      flowDots(ctx, [[cx, soilY], [cx, 52]], 7, 0.65, 3.4);
      arrow(ctx, cx + 18, soilY - 12, cx + 18, 66, '#176eaa', 2.4, 7);
      text(ctx, 'transpiration pull 蒸騰拉力', w * 0.24, h * 0.34, { align: 'center', size: 14, weight: '700', color: '#0f172a' });

      // Yellow target box sized to exact 1/10 of the canvas so at 10x zoom it fills 100% of the canvas (matching Step 2's model size!)
      const bw0 = w * 0.10, bh0 = h * 0.10;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2 / zoom;
      ctx.setLineDash([5 / zoom, 3 / zoom]);
      roundRect(ctx, zx - bw0 * 0.5, zy - bh0 * 0.5, bw0, bh0, 4 / zoom);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Once the yellow box has zoomed to fill 100% of the canvas (local > 0.84), cleanly fade into Step 2's full-screen root cross-section
      if (local > 0.84) {
        const fade = clamp((local - 0.84) / 0.16, 0, 1);
        ctx.save();
        ctx.globalAlpha = fade * fade * (3 - 2 * fade);
        drawRootAnim103(ctx, w, h, 1, 0);
        ctx.restore();
      } else {
        text(ctx, local > 0.45 ? 'Zooming into root 放大根部…' : 'Next step: zoom into root → 下一步：放大根部切面', w * 0.5, h - 14, { align: 'center', size: 11.5, weight: '700', color: '#fef08a' });
      }
      return;
    }

    // Steps 1–6: Close-up root cross-section matching f02–f07 (Pink xylem left -> 2 narrow + 3 wide golden cortex -> curved root hair right -> olive soil)
    const xylW = w * 0.14;
    const soilX = w * 0.70;

    // Dark olive-brown soil background
    ctx.fillStyle = '#5c521c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) {
      const sx = soilX + ((i * 47) % Math.max(20, Math.floor(w - soilX - 10)));
      const sy = 14 + ((i * 61) % Math.max(20, Math.floor(h - 28)));
      disk(ctx, sx, sy, 4 + (i % 4) * 2, 'rgba(42,36,10,0.45)', null);
    }

    // Cream intercellular backdrop
    ctx.fillStyle = '#fcf4d9';
    ctx.fillRect(0, 0, soilX, h);

    // Pink polygonal Xylem vessels on left
    ctx.fillStyle = '#fde4ea';
    ctx.fillRect(0, 0, xylW, h);
    const xRows = 6;
    const xCellH = h / xRows;
    for (let r = 0; r < xRows; r++) {
      for (let c = 0; c < 2; c++) {
        const x0 = c * (xylW * 0.48) + 2;
        const y0 = r * xCellH + 2;
        roundRect(ctx, x0, y0, xylW * 0.44, xCellH - 5, 5);
        ctx.fillStyle = '#f9d5df';
        ctx.fill();
        ctx.strokeStyle = '#df7d96';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
    }
    text(ctx, 'Xylem 木質部', xylW * 0.5, 14, { align: 'center', size: 11, weight: '700', color: '#9c2c4c' });

    // Helper: draw an organic irregular curved cell shape (matching Oxford's hand-drawn cortex cells)
    function organicCellPath(x, y, cw, ch, seed) {
      const m = 3;
      const x0 = x + m, y0 = y + m, x1 = x + cw - m, y1 = y + ch - m;
      const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
      const bT = Math.sin(seed * 3.1) * 3.5;
      const bR = Math.cos(seed * 2.7) * 3.5;
      const bB = Math.sin(seed * 4.3 + 1) * 3.5;
      const bL = Math.cos(seed * 3.9 + 2) * 3.5;
      const r = Math.min(14, cw * 0.28, ch * 0.24);
      ctx.beginPath();
      ctx.moveTo(x0 + r, y0);
      ctx.quadraticCurveTo(mx, y0 - 2 + bT, x1 - r, y0);
      ctx.quadraticCurveTo(x1 + 2, y0, x1, y0 + r);
      ctx.quadraticCurveTo(x1 + 2 + bR, my, x1, y1 - r);
      ctx.quadraticCurveTo(x1 + 2, y1, x1 - r, y1);
      ctx.quadraticCurveTo(mx, y1 + 2 + bB, x0 + r, y1);
      ctx.quadraticCurveTo(x0 - 2, y1, x0, y1 - r);
      ctx.quadraticCurveTo(x0 - 2 + bL, my, x0, y0 + r);
      ctx.quadraticCurveTo(x0 - 2, y0, x0 + r, y0);
      ctx.closePath();
    }

    // Golden-yellow Cortex columns — aligned 4-row grid with organic curved walls, light-yellow cytoplasm layer, and round vacuoles!
    const colWidths = [w * 0.065, w * 0.075, w * 0.135, w * 0.145, w * 0.14];
    let curX = xylW + 2;
    const colXs = [];
    colWidths.forEach((cw, ci) => {
      const rows = 4;
      const rh = h / rows;
      colXs.push(curX + cw * 0.5);
      // Cyan highlight on active column (matching f03.jpg)
      const isCyanCol = (step === 1 && ci === 0) || (step === 2 && ci === 1) || (step === 3 && ci === 2);
      for (let r = 0; r < rows; r++) {
        const cy0 = r * rh + 2;
        const ch = rh - 4;
        if (ci === colWidths.length - 1 && r === 1) continue;
        const seed = ci * 7 + r * 13 + 1;
        // 1. Irregular organic outer cell wall (golden-amber)
        organicCellPath(curX, cy0, cw - 2, ch, seed);
        ctx.fillStyle = isCyanCol ? '#67e8f9' : '#eab955';
        ctx.fill();
        ctx.strokeStyle = isCyanCol ? '#0284c7' : '#a8701c';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // 2. Light-yellow inner cytoplasm layer
        organicCellPath(curX + 5, cy0 + 5, cw - 12, ch - 10, seed);
        ctx.fillStyle = isCyanCol ? '#cffafe' : '#fef3c7';
        ctx.fill();

        // 3. Round/oval glossy light-blue vacuole (water spot) — dynamically shrinks/grows with ψ!
        let vScale = 1.0;
        if (step === 1) {
          vScale = ci === 0 ? (1.0 - 0.55 * local) : (ci === 1 ? (1.0 - 0.30 * local) : 1.0);
        } else if (step === 2 || step === 3) {
          vScale = ci === 0 ? (0.45 + 0.45 * local) : (ci === 1 ? (0.70 - 0.25 * local) : (ci === 2 ? (1.0 - 0.35 * local) : 0.95));
        } else if (step === 4) {
          vScale = 0.68 + ci * 0.08;
        } else if (step === 5) {
          vScale = ci === colWidths.length - 1 ? (0.75 + 0.20 * local) : (0.75 + ci * 0.05);
        } else if (step >= 6) {
          vScale = 0.85 + 0.10 * local;
        }
        const vrx = Math.max(3.5, (cw - 24) * 0.48 * vScale);
        const vry = Math.max(5.0, (ch - 22) * 0.44 * vScale);
        const vcx = curX + (cw - 2) * 0.5;
        const vcy = cy0 + ch * 0.5;
        ctx.beginPath();
        ctx.ellipse(vcx, vcy, vrx, vry, 0, 0, Math.PI * 2);
        ctx.fillStyle = vScale < 0.65 ? '#7fb3dc' : '#cbe4f8';
        ctx.fill();
        ctx.strokeStyle = '#6ba3d0';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // Glossy specular highlight on round vacuole
        ctx.beginPath();
        ctx.ellipse(vcx - vrx * 0.25, vcy - vry * 0.25, vrx * 0.32, vry * 0.28, -0.3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.48)';
        ctx.fill();
      }
      curX += cw;
    });

    // Epidermal Root Hair Cell extending right into olive soil
    const rhBaseX = curX - colWidths[colWidths.length - 1];
    const rhW = colWidths[colWidths.length - 1] - 3;
    const rhY = h * 0.24;
    const rhH = h * 0.26;
    const hairTipX = w - 16;
    const hairTipY = rhY + rhH * 0.85;

    ctx.fillStyle = step === 5 ? '#67e8f9' : '#f2c86b';
    ctx.strokeStyle = step === 5 ? '#0284c7' : '#b88228';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(rhBaseX + 12, rhY);
    ctx.lineTo(rhBaseX + rhW - 8, rhY);
    ctx.quadraticCurveTo(rhBaseX + rhW + 4, rhY + rhH * 0.25, rhBaseX + rhW + 22, rhY + rhH * 0.30);
    ctx.quadraticCurveTo(rhBaseX + rhW + (hairTipX - rhBaseX - rhW) * 0.55, rhY + rhH * 0.34, hairTipX, hairTipY - 7);
    ctx.quadraticCurveTo(hairTipX + 8, hairTipY, hairTipX - 4, hairTipY + 8);
    ctx.quadraticCurveTo(rhBaseX + rhW + (hairTipX - rhBaseX - rhW) * 0.50, rhY + rhH * 0.56, rhBaseX + rhW + 10, rhY + rhH * 0.58);
    ctx.quadraticCurveTo(rhBaseX + rhW, rhY + rhH * 0.85, rhBaseX + rhW - 10, rhY + rhH);
    ctx.lineTo(rhBaseX + 12, rhY + rhH);
    ctx.quadraticCurveTo(rhBaseX, rhY + rhH, rhBaseX, rhY + rhH - 12);
    ctx.lineTo(rhBaseX, rhY + 12);
    ctx.quadraticCurveTo(rhBaseX, rhY, rhBaseX + 12, rhY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tadpole-shaped vacuole (water spot) inside root hair: round bulbous head with smooth curved fillets tapering into the long tail!
    let rhVacScale = 1.0;
    if (step === 5) rhVacScale = 1.0 - 0.52 * local;
    else if (step >= 6) rhVacScale = 0.48 + 0.48 * local;
    const headX = rhBaseX + rhW * 0.46;
    const headY = rhY + rhH * 0.46;
    const hRx = rhW * 0.30 * rhVacScale;
    const hRy = rhH * 0.30 * rhVacScale;
    const tailW = Math.max(2.2, 4.5 * rhVacScale);

    ctx.fillStyle = rhVacScale < 0.65 ? '#7fb3dc' : '#cbe4f8';
    ctx.strokeStyle = '#6ba3d0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    // Round tadpole head on the left, transitioning via smooth fillets into the curved tail on the right
    ctx.moveTo(headX + hRx * 0.72, headY - hRy * 0.65);
    // Smooth top fillet into the long slender tail
    ctx.quadraticCurveTo(headX + hRx * 1.15, headY - tailW * 1.1, rhBaseX + rhW + 22, rhY + rhH * 0.40 - tailW * 0.7);
    ctx.quadraticCurveTo(rhBaseX + rhW + (hairTipX - rhBaseX - rhW) * 0.52, rhY + rhH * 0.42 - tailW * 0.5, hairTipX - 16, hairTipY - 2 - tailW * 0.35);
    ctx.quadraticCurveTo(hairTipX - 10, hairTipY - 1, hairTipX - 16, hairTipY - 1 + tailW * 0.35);
    // Smooth bottom fillet returning to the round head
    ctx.quadraticCurveTo(rhBaseX + rhW + (hairTipX - rhBaseX - rhW) * 0.50, rhY + rhH * 0.47 + tailW * 0.5, rhBaseX + rhW + 20, rhY + rhH * 0.48 + tailW * 0.7);
    ctx.quadraticCurveTo(headX + hRx * 1.15, headY + tailW * 1.2, headX + hRx * 0.72, headY + hRy * 0.65);
    // Curved round left/top/bottom body of the tadpole head
    ctx.bezierCurveTo(headX - hRx * 1.25, headY + hRy * 1.25, headX - hRx * 1.25, headY - hRy * 1.25, headX + hRx * 0.72, headY - hRy * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glossy highlight on tadpole head
    ctx.beginPath();
    ctx.ellipse(headX - hRx * 0.25, headY - hRy * 0.25, hRx * 0.30, hRy * 0.26, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fill();

    // Plant part labels on the root cross-section
    function pillLabel(lx, ly, str, bg, border, fg) {
      ctx.font = '700 10.5px ' + FONT;
      const tw = ctx.measureText(str).width + 14;
      roundRect(ctx, lx - tw / 2, ly - 10, tw, 20, 10);
      ctx.fillStyle = bg; ctx.fill();
      ctx.strokeStyle = border; ctx.lineWidth = 1.3; ctx.stroke();
      text(ctx, str, lx, ly, { align: 'center', size: 10.5, weight: '700', color: fg });
    }
    pillLabel(xylW * 0.5, 16, 'Xylem 木質部', 'rgba(156,44,76,0.9)', '#fbcfe8', '#fff');
    pillLabel(xylW + (soilX - xylW) * 0.48, 16, 'Cortex cells 皮層細胞', 'rgba(120,78,18,0.9)', '#fde68a', '#fff');
    pillLabel(hairTipX - 42, rhY - 12, 'Root hair 根毛細胞', 'rgba(120,78,18,0.9)', '#fde68a', '#fff');
    pillLabel(soilX + (w - soilX) * 0.56, h - 14, 'Soil 土壤', 'rgba(42,36,10,0.88)', '#e5dca8', '#fef9c3');

    // Clear, visually distinct water movement pathways & direction arrows per step (matching Oxford Animation 10.3)
    const flowY = rhY + rhH * 0.48;

    // Helper: interpolate along a polyline path at normalized t in [0, 1]
    function samplePath(pts, t) {
      let total = 0;
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const dx = pts[i + 1][0] - pts[i][0];
        const dy = pts[i + 1][1] - pts[i][1];
        const len = Math.hypot(dx, dy);
        segs.push(len);
        total += len;
      }
      let dist = clamp(t, 0, 1) * total;
      for (let i = 0; i < segs.length; i++) {
        if (dist <= segs[i] || i === segs.length - 1) {
          const u = segs[i] > 0 ? dist / segs[i] : 0;
          return [
            pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u,
            pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u
          ];
        }
        dist -= segs[i];
      }
      return pts[pts.length - 1];
    }

    // Helper: draw glossy Oxford-style blue water droplet
    function waterDroplet(x, y, r = 5.2) {
      disk(ctx, x, y, r, '#7dd3fc', '#0284c7', 1.5);
      disk(ctx, x - r * 0.28, y - r * 0.28, r * 0.30, 'rgba(255,255,255,0.75)', null);
    }

    // Helper: draw orange pointer arrow (matching Oxford video) pointing to (tx, ty) from bottom-right
    function orangePointer(tx, ty, dx = 22, dy = 18) {
      arrow(ctx, tx + dx, ty + dy, tx + 6, ty + 5, '#ea580c', 3.4, 8.5);
    }

    if (step === 1) {
      // Step 2: 4 water particles start inside innermost cortex cells (col 0) and move LEFT into the pink xylem vessels
      const rowFracs = [0.16, 0.39, 0.62, 0.84];
      const startX = colXs[0];
      const endX = xylW * 0.86;
      const t = (animTime * 0.45) % 1;
      const easeT = t < 0.15 ? 0 : (t > 0.85 ? 1 : (t - 0.15) / 0.70);
      rowFracs.forEach((fy) => {
        const y = h * fy;
        const x = startX + (endX - startX) * easeT;
        waterDroplet(x, y, 5.4);
      });
      pillLabel(colXs[0] + 18, h * 0.92, 'ψ ↓ (Gradient 水勢梯度)', 'rgba(15,23,42,0.88)', '#38bdf8', '#e0f2fe');
    } else if (step === 2) {
      // Step 3 (Pathway 1/3: Cytoplasm / Osmosis from neighbouring cells — exact 2-wave sequence matching Oxford video):
      // Wave 1 (0..0.5): col 1 -> col 0 -> xylem; Wave 2 (0.5..1.0): col 2 -> col 1 -> col 0 -> xylem, curving through cytoplasm
      const rowFracs = [0.14, 0.38, 0.62, 0.85];
      const cycle = (animTime * 0.28) % 1;
      const isWave1 = cycle < 0.5;
      const wt = isWave1 ? (cycle / 0.5) : ((cycle - 0.5) / 0.5);

      rowFracs.forEach((rf, ri) => {
        const rowY = h * rf;
        const arch = (ri % 2 === 0 ? -1 : 1) * 15;
        const pts = isWave1
          ? [
            [colXs[1], rowY + arch * 0.4],
            [colXs[1] - 10, rowY + arch],
            [colXs[0] + 6, rowY + arch * 0.85],
            [colXs[0] - 4, rowY + arch * 0.3],
            [xylW * 0.86, rowY]
          ]
          : [
            [colXs[2], rowY + arch * 0.4],
            [colXs[2] - 14, rowY + arch],
            [colXs[1] + 8, rowY + arch * 0.6],
            [colXs[1] - 8, rowY + arch],
            [colXs[0] + 6, rowY + arch * 0.7],
            [xylW * 0.86, rowY]
          ];
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.32)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
        ctx.stroke();

        const [dx, dy] = samplePath(pts, wt);
        waterDroplet(dx, dy, 5.0);
      });
      pillLabel(w * 0.44, h - 16, 'Pathway 1/3: ← Through cytoplasm (neighbouring cells) 經細胞質', 'rgba(2,132,199,0.92)', '#bae6fd', '#fff');
    } else if (step === 3) {
      // Step 4 (Pathway 2/3: Vacuole / Cell-to-cell osmosis across cortex):
      // Organic non-straight vacuole-to-vacuole hopping across staggered cells (upper & lower paths),
      // each with a companion cytoplasm droplet and an orange pointer arrow!
      const t = (animTime * 0.26) % 1;
      const vacRoutes = [
        // Upper route: col 3 (row 1) -> hops up-left to col 2 (row 0) -> down-left to col 1 (row 1) -> col 0 -> xylem
        [
          [colXs[3], h * 0.375],
          [colXs[2], h * 0.16],
          [colXs[1], h * 0.34],
          [colXs[0], h * 0.24],
          [xylW * 0.86, h * 0.24]
        ],
        // Lower route: col 3 (row 2) -> hops down-left to col 2 (row 3) -> up-left to col 1 (row 2) -> col 0 -> xylem
        [
          [colXs[3], h * 0.625],
          [colXs[2], h * 0.82],
          [colXs[1], h * 0.64],
          [colXs[0], h * 0.72],
          [xylW * 0.86, h * 0.72]
        ]
      ];
      vacRoutes.forEach((vPts) => {
        const cPts = vPts.map(([px, py]) => [px, py - 18]);
        ctx.strokeStyle = 'rgba(29, 78, 216, 0.35)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        vPts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
        ctx.stroke();

        const [vx, vy] = samplePath(vPts, t);
        const [ex, ey] = samplePath(cPts, t);
        waterDroplet(vx, vy, 5.2);
        waterDroplet(ex, ey, 4.3);
        orangePointer(vx, vy, 22, 18);
      });
      pillLabel(w * 0.44, h - 16, 'Pathway 2/3: ← Through vacuoles (cell to cell) 經液泡', 'rgba(29,78,216,0.92)', '#bfdbfe', '#fff');
    } else if (step === 4) {
      // Step 5 (Pathway 3/3: Along cell walls — Apoplast):
      // Two droplets start from different outer-cortex sides (top wall & bottom wall of col 4) and weave along cell-wall
      // boundaries (horizontal + vertical wall segments) all the way inwards to the xylem, tracked by orange arrows!
      const t = (animTime * 0.26) % 1;
      const wallPaths = [
        // Upper droplet: starts at top wall of col 4, weaves along walls between rows 0 & 1 -> xylem
        [
          [colXs[4], h * 0.04],
          [colXs[3] + 24, h * 0.04],
          [colXs[3] + 24, h * 0.25],
          [colXs[2] + 22, h * 0.25],
          [colXs[2] + 22, h * 0.16],
          [colXs[1] + 12, h * 0.16],
          [colXs[1] + 12, h * 0.25],
          [colXs[0] + 8, h * 0.25],
          [xylW * 0.86, h * 0.25]
        ],
        // Lower droplet: starts at lower wall of col 4, weaves along walls between rows 2 & 3 -> xylem
        [
          [colXs[4], h * 0.75],
          [colXs[3] + 24, h * 0.75],
          [colXs[3] + 24, h * 0.50],
          [colXs[2] + 22, h * 0.50],
          [colXs[2] + 22, h * 0.64],
          [colXs[1] + 12, h * 0.64],
          [colXs[1] + 12, h * 0.50],
          [colXs[0] + 8, h * 0.50],
          [xylW * 0.86, h * 0.50]
        ]
      ];
      wallPaths.forEach((wPts) => {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(13, 148, 136, 0.55)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        wPts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
        ctx.stroke();
        ctx.restore();

        const [wx, wy] = samplePath(wPts, t);
        waterDroplet(wx, wy, 5.2);
        orangePointer(wx, wy, 22, 18);
      });
      pillLabel(w * 0.44, h - 16, 'Pathway 3/3: ← Along cell walls only (free) 經細胞壁', 'rgba(13,148,136,0.92)', '#99f6e4', '#fff');
    } else if (step === 5) {
      // Step 6: Water drawn from root hair head fanning UP-LEFT & DOWN-LEFT into neighbouring cortex cells -> across to xylem
      const t = (animTime * 0.28) % 1;
      const fanPaths = [
        // Upper-left branch from root hair head -> col 3 (row 0) -> col 2 -> col 1 -> col 0 -> xylem
        [
          [headX, headY - 6],
          [colXs[3], h * 0.16],
          [colXs[2], h * 0.18],
          [colXs[1], h * 0.20],
          [colXs[0], h * 0.22],
          [xylW * 0.86, h * 0.22]
        ],
        // Middle-left branch from root hair head -> col 3 (row 1) -> col 2 -> col 1 -> col 0 -> xylem
        [
          [headX, headY + 2],
          [colXs[3], h * 0.42],
          [colXs[2], h * 0.46],
          [colXs[1], h * 0.44],
          [colXs[0], h * 0.44],
          [xylW * 0.86, h * 0.44]
        ],
        // Lower-left branch from root hair head -> col 3 (row 2) -> col 2 (row 3) -> col 1 -> col 0 -> xylem
        [
          [headX, headY + 10],
          [colXs[3], h * 0.66],
          [colXs[2], h * 0.74],
          [colXs[1], h * 0.72],
          [colXs[0], h * 0.70],
          [xylW * 0.86, h * 0.70]
        ]
      ];
      fanPaths.forEach((pts, pi) => {
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.30)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
        ctx.stroke();
        [0, 0.5].forEach(offset => {
          const [dx, dy] = samplePath(pts, (t + offset + pi * 0.08) % 1);
          waterDroplet(dx, dy, 4.9);
        });
      });
      pillLabel(rhBaseX + rhW * 0.5, rhY + rhH + 16, 'Root hair ψ ↓ 根毛水勢下降', 'rgba(185,28,28,0.9)', '#fecaca', '#fff');
    } else if (step >= 6) {
      // Step 7: Soil water (higher ψ) enters root hair from ALL sides -> flows along curved root hair tube into head -> branches left into cortex
      const t = (animTime * 0.25) % 1;
      const tubeMidX = rhBaseX + rhW + (hairTipX - rhBaseX - rhW) * 0.48;
      const tubeMidY = rhY + rhH * 0.44;
      const neckX = rhBaseX + rhW + 14;
      const neckY = rhY + rhH * 0.43;

      const soilToCortexPaths = [
        // From above root hair tip -> into tip -> along tube -> head -> up-left into cortex
        [[hairTipX - 10, rhY + 8], [hairTipX - 18, hairTipY - 4], [tubeMidX, tubeMidY], [neckX, neckY], [headX, headY], [colXs[3], h * 0.22], [colXs[2], h * 0.22], [xylW * 0.86, h * 0.22]],
        // From above mid-tube -> into tube -> head -> mid-left into cortex
        [[tubeMidX + 8, rhY - 4], [tubeMidX, tubeMidY], [neckX, neckY], [headX, headY], [colXs[3], h * 0.42], [colXs[2], h * 0.44], [xylW * 0.86, h * 0.44]],
        // From right of tip -> into tip -> along tube -> head -> down-left into cortex
        [[hairTipX + 8, hairTipY - 12], [hairTipX - 14, hairTipY - 2], [tubeMidX, tubeMidY], [neckX, neckY], [headX, headY], [colXs[3], h * 0.64], [colXs[2], h * 0.68], [xylW * 0.86, h * 0.68]],
        // From below tip -> into tip -> along tube -> head -> up-left into cortex
        [[hairTipX - 24, hairTipY + 34], [hairTipX - 26, hairTipY + 2], [tubeMidX, tubeMidY], [neckX, neckY], [headX, headY], [colXs[3], h * 0.26], [colXs[2], h * 0.26], [xylW * 0.86, h * 0.26]],
        // From below mid-tube -> into tube -> head -> down-left into cortex
        [[tubeMidX - 10, hairTipY + 28], [tubeMidX - 6, tubeMidY + 4], [neckX, neckY], [headX, headY], [colXs[3], h * 0.60], [colXs[2], h * 0.62], [xylW * 0.86, h * 0.62]],
        // From near neck below -> into neck -> head -> mid-left into cortex
        [[neckX + 12, rhY + rhH + 10], [neckX, neckY + 4], [headX, headY], [colXs[3], h * 0.46], [colXs[2], h * 0.46], [xylW * 0.86, h * 0.46]]
      ];
      soilToCortexPaths.forEach((pts, pi) => {
        const [dx, dy] = samplePath(pts, (t + pi * 0.16) % 1);
        waterDroplet(dx, dy, 4.9);
      });
      pillLabel(soilX + (w - soilX) * 0.50, h * 0.78, 'Soil (higher ψ) → Root hair by Osmosis 滲透', 'rgba(2,132,199,0.92)', '#bae6fd', '#fff');
    }
  }

  // Minerals + Active Transport (matching Oxford Animation 10.3 root hair + olive soil style)
  function drawMineralAnim(ctx, w, h, step, local) {
    // Dark olive-brown soil on right, cream cortex backdrop on left
    const soilX = w * 0.52;
    ctx.fillStyle = '#5c521c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fcf4d9';
    ctx.fillRect(0, 0, soilX, h);

    // Golden root hair cell extending into olive soil
    const rhX = w * 0.14;
    const rhW = soilX - rhX;
    const rhY = h * 0.20;
    const rhH = h * 0.58;
    const hairTipX = w - 24;
    const hairMidY = rhY + rhH * 0.52;

    ctx.fillStyle = '#f2c86b';
    ctx.strokeStyle = '#b88228';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rhX + 14, rhY);
    ctx.lineTo(rhX + rhW - 8, rhY);
    ctx.quadraticCurveTo(rhX + rhW + 6, rhY + rhH * 0.25, rhX + rhW + 24, hairMidY - 22);
    ctx.lineTo(hairTipX, hairMidY - 14);
    ctx.quadraticCurveTo(hairTipX + 14, hairMidY, hairTipX, hairMidY + 14);
    ctx.lineTo(rhX + rhW + 24, hairMidY + 22);
    ctx.quadraticCurveTo(rhX + rhW + 6, rhY + rhH * 0.75, rhX + rhW - 8, rhY + rhH);
    ctx.lineTo(rhX + 14, rhY + rhH);
    ctx.quadraticCurveTo(rhX, rhY + rhH, rhX, rhY + rhH - 14);
    ctx.lineTo(rhX, rhY + 14);
    ctx.quadraticCurveTo(rhX, rhY, rhX + 14, rhY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy blue vacuole inside root hair cell
    roundRect(ctx, rhX + 24, rhY + 24, rhW - 44, rhH - 48, 16);
    ctx.fillStyle = '#cfe5f7';
    ctx.fill();
    ctx.strokeStyle = '#8db8dc';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    text(ctx, 'Root hair cell 根毛細胞', rhX + rhW * 0.5, 22, { align: 'center', size: 12, weight: '700', color: '#6b4f18' });
    text(ctx, 'Soil water 土壤水', soilX + (w - soilX) * 0.55, 22, { align: 'center', size: 12, weight: '700', color: '#f3e8b0' });

    // Orange mineral ions entering by Active Transport (ATP)
    for (let i = 0; i < 6; i++) {
      const t = (animTime * 0.45 + i / 6) % 1;
      const mx = hairTipX - 10 - t * (hairTipX - rhX - rhW * 0.45);
      const my = hairMidY - 34 + Math.sin(i * 2.1) * 8;
      disk(ctx, mx, my, 5.5, '#ea580c', '#fff', 1.2);
    }
    arrow(ctx, hairTipX - 18, hairMidY - 46, rhX + rhW * 0.65, hairMidY - 46, '#ea580c', 2.6, 7);
    text(ctx, 'Minerals 礦物質 (Active transport 主動運輸)', w * 0.52, hairMidY - 68, { align: 'center', size: 11.5, weight: '700', color: '#fed7aa' });

    // Cyan water droplets entering by Osmosis (ψ ↓)
    flowDots(ctx, [[hairTipX - 6, hairMidY + 34], [rhX + rhW * 0.5, hairMidY + 12]], 7, 0.55, 4.2);
    arrow(ctx, hairTipX - 14, hairMidY + 42, rhX + rhW * 0.65, hairMidY + 22, '#38bdf8', 2.6, 7);
    text(ctx, 'Water 水 (Osmosis 滲透 · ψ ↓)', w * 0.55, h - 18, { align: 'center', size: 12, weight: '700', color: '#bae6fd' });
  }

  function drawTemplateTree(ctx, b, tag) {
    const soilY = b.y + b.h * 0.72;
    ctx.fillStyle = '#efe2c0';
    ctx.fillRect(b.x + 10, soilY, b.w - 18, b.y + b.h - soilY - 4);
    const tx = b.x + b.w * 0.48;
    ctx.strokeStyle = '#6a3a1c';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    [[-22, 18], [-8, 26], [10, 24], [24, 16], [-30, 10], [32, 12], [0, 30]].forEach(r => {
      ctx.beginPath();
      ctx.moveTo(tx, soilY + 2);
      ctx.quadraticCurveTo(tx + r[0] * 0.4, soilY + r[1] * 0.4, tx + r[0], soilY + r[1]);
      ctx.stroke();
    });
    ctx.fillStyle = '#6a3a1c';
    roundRect(ctx, tx - 7, b.y + b.h * 0.28, 14, soilY - (b.y + b.h * 0.28) + 4, 3);
    ctx.fill();
    ctx.fillStyle = '#2e9a4a';
    [[0, 0.08, 38, 22], [-22, 0.16, 22, 16], [24, 0.14, 22, 16], [-12, 0.22, 18, 12], [14, 0.24, 16, 11], [0, 0.02, 20, 14]].forEach(c => {
      ctx.beginPath();
      ctx.ellipse(tx + c[0], b.y + b.h * c[1], c[2], c[3], 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = '#c43838';
    ctx.fillStyle = '#c43838';
    ctx.lineWidth = 2.4;
    const canopyX = tx + 34;
    const canopyY = b.y + b.h * 0.16;
    ctx.beginPath();
    ctx.moveTo(tx + 18, canopyY);
    ctx.quadraticCurveTo(tx + 40, canopyY - 4, canopyX + 8, canopyY - 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(canopyX + 8, canopyY - 2);
    ctx.lineTo(canopyX - 2, canopyY - 8);
    ctx.lineTo(canopyX - 2, canopyY + 6);
    ctx.closePath();
    ctx.fill();
    const rootTipX = tx + 28;
    const rootTipY = soilY + 22;
    ctx.beginPath();
    ctx.moveTo(tx + 10, soilY + 8);
    ctx.quadraticCurveTo(tx + 28, soilY + 18, rootTipX + 6, rootTipY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rootTipX + 6, rootTipY);
    ctx.lineTo(rootTipX - 4, rootTipY - 8);
    ctx.lineTo(rootTipX - 6, rootTipY + 4);
    ctx.closePath();
    ctx.fill();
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
      for (let i = 0; i < 9; i++) {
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
    const cols = 7;
    const rows = 5;
    const cw = w / cols;
    const ch = h / rows;
    const vx = x + cw * 1.15;
    const vy = y + ch * 2.05;
    const vr = Math.min(cw * 0.95, ch * 1.05);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const jx = x + c * cw + 1;
        const jy = y + r * ch + 1;
        const cx = jx + cw / 2;
        const cy = jy + ch / 2;
        if ((cx - vx) * (cx - vx) + (cy - vy) * (cy - vy) < (vr + 6) * (vr + 6)) continue;
        if (r >= 3 && c >= 4) continue;
        const hot = on && ((step === 0 && r === 2 && c === 3) || (step === 2 && r === 2 && c === 3) || (step === 3 && r === 2 && c === 2));
        mesoPack(ctx, jx, jy, cw - 2.5, ch - 2.5, hot);
      }
    }
    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.fillStyle = '#d7ecdc';
    ctx.fill();
    ctx.strokeStyle = '#6faf7a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(vx, vy, vr * 0.72, Math.PI, 0);
    ctx.lineTo(vx - vr * 0.72, vy);
    ctx.fillStyle = '#f4c2d6';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(vx, vy, vr * 0.72, 0, Math.PI);
    ctx.fillStyle = '#c9b6e4';
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      disk(ctx, vx + Math.cos(a) * vr * 0.38, vy - 2 + Math.sin(a) * vr * 0.22, 2.2, '#e89bb8', null);
    }
    const airX = x + cw * 4.05;
    const airY = y + ch * 3.05;
    const airW = cw * 2.7;
    const airH = ch * 1.7;
    roundRect(ctx, airX, airY, airW, airH, 6);
    ctx.fillStyle = '#e8f3fb';
    ctx.fill();
    ctx.strokeStyle = '#9bb8ad';
    ctx.lineWidth = 1;
    ctx.stroke();
    const stomaX = airX + airW * 0.55;
    const stomaY = y + h - 2;
    ctx.fillStyle = '#fff';
    ctx.fillRect(stomaX - 7, stomaY - 10, 14, 12);
    ctx.strokeStyle = '#6faf7a';
    ctx.strokeRect(stomaX - 7, stomaY - 10, 14, 12);
    text(ctx, 'xylem', vx, vy - vr * 0.32, { align: 'center', size: 10, weight: '700', color: '#7a3a58' });
    text(ctx, 'phloem', vx, vy + vr * 0.38, { align: 'center', size: 10, weight: '700', color: '#5a3a78' });
    text(ctx, 'air space 氣室', airX + airW / 2, airY + 12, { align: 'center', size: 11, color: TEAL });
    text(ctx, 'stoma 氣孔', stomaX + 18, stomaY - 2, { size: 11, color: TEAL });
    text(ctx, 'mesophyll 葉肉', x + w - 6, y + 12, { align: 'right', size: 11, color: TEAL });
    if (!on) return;
    const p = local;
    const cellX = x + cw * 2.4;
    const cellY = y + ch * 1.45;
    const neighX = x + cw * 3.4;
    if (step === 0) {
      const n = 10;
      for (let i = 0; i < n; i++) {
        const cycle = (animTime * 0.55 + i * 0.1) % 1;
        const col = 1.6 + (i % 5) * 0.42;
        const row = 0.9 + ((i * 3) % 4) * 0.28;
        const x0 = x + cw * col;
        const y0 = y + ch * row;
        const x1 = airX + 10 + (i % 5) * (airW * 0.14);
        const y1 = airY + 16 + ((i * 2) % 4) * (airH * 0.16);
        const out = cycle > 0.62;
        const t2 = out ? (cycle - 0.62) / 0.38 : cycle / 0.62;
        const px = out ? x1 + (stomaX - x1) * t2 : x0 + (x1 - x0) * t2;
        const py = out ? y1 + (stomaY - 6 - y1) * t2 : y0 + (y1 - y0) * t2;
        const fade = cycle < 0.08 ? cycle / 0.08 : (cycle > 0.9 ? (1 - cycle) / 0.1 : 1);
        disk(ctx, px, py, 2.2 + (i % 3) * 0.7, 'rgba(23,110,170,' + (0.22 + fade * 0.62) + ')', null);
      }
    } else if (step === 1) {
      const path = [
        [x + cw * 2.6, y + ch * 1.7],
        [airX + 16, airY + 20],
        [airX + airW * 0.45, airY + airH * 0.55],
        [stomaX, stomaY - 4]
      ];
      flowDots(ctx, path, 8, 0.5, 3.2);
    } else if (step === 2) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + p * 0.45) + ')';
      roundRect(ctx, cellX, cellY, cw - 2.5, ch - 2.5, 4);
      ctx.fill();
      flowDots(ctx, [[cellX + cw * 0.4, cellY + ch * 0.4], [airX + 18, airY + 22]], 6, 0.5, 2.8);
      psiGauge(ctx, cellX + cw + 4, cellY - 6, 1 - p, p < 0.5 ? 'ψ high 水勢高' : 'ψ low 水勢下降');
    } else if (step === 3) {
      psiGauge(ctx, neighX + cw, cellY - 8, 0.85, 'ψ high');
      psiGauge(ctx, cellX - 22, cellY - 8, 0.22, 'ψ low');
      flowDots(ctx, [[neighX + 8, cellY + ch * 0.4], [cellX + cw * 0.5, cellY + ch * 0.4]], 7, 0.48, 3);
    } else {
      flowDots(ctx, [[vx + vr * 0.35, vy], [cellX + 8, cellY + ch * 0.4], [airX + 16, airY + 22]], 8, 0.42, 3);
      text(ctx, 'pull 拉力', vx + vr + 6, vy - 10, { size: 12, weight: '700', color: BLUE });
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

  function drawVaselineBeforeAfter(ctx, w, h) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const cols = twoColumns(w, h).cols;
    const L = cols[0], R = cols[1];

    // Left: BEFORE (Normal plant set-up — 4 fresh leaves hanging on string)
    text(ctx, 'BEFORE 實驗前 — Normal leaves 正常葉片', L.x + L.w / 2, L.y + 12, { align: 'center', size: 12.5, weight: '700', color: '#166534' });
    const barY = L.y + 38;
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(L.x + 14, barY); ctx.lineTo(L.x + L.w - 14, barY); ctx.stroke();
    ['None', 'Upper', 'Lower', 'Both'].forEach((lbl, i) => {
      const lx = L.x + 26 + i * ((L.w - 52) / 3);
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(lx, barY); ctx.lineTo(lx, barY + 24); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(lx, barY + 56, 15, 30, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2e8b67'; ctx.fill(); ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.strokeStyle = '#86efac'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(lx, barY + 28); ctx.lineTo(lx, barY + 82); ctx.stroke();
      text(ctx, lbl, lx, barY + 102, { align: 'center', size: 10, color: '#475569' });
    });
    text(ctx, 'All 4 leaves fresh & turgid (2.00 g each)', L.x + L.w / 2, L.y + L.h - 22, { align: 'center', size: 10.5, weight: '600', color: '#15803d' });
    text(ctx, '四片葉均新鮮堅挺（各 2.00 g）', L.x + L.w / 2, L.y + L.h - 8, { align: 'center', size: 10, color: '#475569' });

    // Right: AFTER (Vaseline pasted — No jelly & Upper wilt; Lower & Both stay turgid!)
    text(ctx, 'AFTER 實驗後 — Vaseline pasted 塗上凡士林後', R.x + R.w / 2, R.y + 12, { align: 'center', size: 12.5, weight: '700', color: '#b45309' });
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(R.x + 14, barY); ctx.lineTo(R.x + R.w - 14, barY); ctx.stroke();
    [
      { lbl: 'None', wilt: true, up: false, lo: false, note: 'Wilted 萎謝' },
      { lbl: 'Upper', wilt: true, up: true, lo: false, note: 'Wilted 萎謝' },
      { lbl: 'Lower', wilt: false, up: false, lo: true, note: 'Turgid 堅挺' },
      { lbl: 'Both', wilt: false, up: true, lo: true, note: 'Turgid 堅挺' }
    ].forEach((lf, i) => {
      const lx = R.x + 26 + i * ((R.w - 52) / 3);
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(lx, barY); ctx.lineTo(lx, barY + 24); ctx.stroke();
      ctx.beginPath();
      if (lf.wilt) {
        // Shriveled/wilted smaller yellowish-green leaf
        ctx.ellipse(lx, barY + 56, 9, 25, 0.22, 0, Math.PI * 2);
        ctx.fillStyle = '#a3a847'; ctx.fill(); ctx.strokeStyle = '#717424'; ctx.lineWidth = 1.4; ctx.stroke();
      } else {
        // Fresh turgid green leaf
        ctx.ellipse(lx, barY + 56, 15, 30, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#2e8b67'; ctx.fill(); ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1.4; ctx.stroke();
      }
      // Glossy amber Vaseline coat curved to match the leaf contour
      const rx = lf.wilt ? 9 : 15;
      const ry = lf.wilt ? 25 : 30;
      const rot = lf.wilt ? 0.22 : 0;
      if (lf.up) {
        ctx.save();
        ctx.translate(lx, barY + 56);
        ctx.rotate(rot);
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.ellipse(0, 0, rx + 1, ry + 1, 0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
        ctx.restore();
      }
      if (lf.lo) {
        ctx.save();
        ctx.translate(lx, barY + 56);
        ctx.rotate(rot);
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.ellipse(0, 0, rx + 1, ry + 1, 0, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
        ctx.restore();
      }
      text(ctx, lf.lbl, lx, barY + 98, { align: 'center', size: 10, weight: '700', color: '#0f172a' });
      text(ctx, lf.note, lx, barY + 112, { align: 'center', size: 9, weight: '700', color: lf.wilt ? '#b91c1c' : '#15803d' });
    });
    text(ctx, 'Amber = Vaseline 凡士林 (blocks lower stomata → stays turgid)', R.x + R.w / 2, R.y + R.h - 10, { align: 'center', size: 10, weight: '600', color: '#b45309' });
  }

  function drawCobaltBeforeAfter(ctx, w, h) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const cols = twoColumns(w, h).cols;
    [
      { col: cols[0], title: 'BEFORE 實驗前 — Dry blue CoCl₂ paper', sub: '兩面貼上乾燥藍色氯化鈷試紙', upCol: '#2563eb', loCol: '#2563eb', upLbl: 'Blue 藍', loLbl: 'Blue 藍' },
      { col: cols[1], title: 'AFTER 實驗後 — Lower turns bright pink', sub: '下表面氣孔較多 → 更快變粉紅', upCol: '#60a5fa', loCol: '#f472b6', upLbl: 'Slightly pink 略粉', loLbl: 'Bright pink 鮮粉紅!' }
    ].forEach((side) => {
      const c = side.col;
      const cx = c.x + c.w / 2, cy = c.y + c.h * 0.50;
      text(ctx, side.title, cx, c.y + 12, { align: 'center', size: 12, weight: '700', color: '#0f172a' });
      text(ctx, side.sub, cx, c.y + 27, { align: 'center', size: 10, color: '#475569' });

      // Potted leafy plant stem + large horizontal leaf
      ctx.strokeStyle = '#15803d'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx - 56, cy + 52); ctx.lineTo(cx - 56, cy); ctx.lineTo(cx - 34, cy); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx + 8, cy, 52, 22, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2e8b67'; ctx.fill(); ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1.6; ctx.stroke();

      // Upper CoCl2 paper curved to follow the upper leaf contour
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx + 8, cy, 52, 22, 0, Math.PI * 1.22, Math.PI * 1.78);
      ctx.ellipse(cx + 8, cy, 52, 34, 0, Math.PI * 1.78, Math.PI * 1.22, true);
      ctx.closePath();
      ctx.fillStyle = side.upCol; ctx.fill(); ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.restore();
      text(ctx, 'Upper 上: ' + side.upLbl, cx + 8, cy - 44, { align: 'center', size: 10, weight: '700', color: '#1e3a8a' });

      // Lower CoCl2 paper curved to follow the lower leaf contour
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx + 8, cy, 52, 22, 0, Math.PI * 0.22, Math.PI * 0.78);
      ctx.ellipse(cx + 8, cy, 52, 34, 0, Math.PI * 0.78, Math.PI * 0.22, true);
      ctx.closePath();
      ctx.fillStyle = side.loCol; ctx.fill(); ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.restore();
      text(ctx, 'Lower 下: ' + side.loLbl, cx + 8, cy + 48, { align: 'center', size: 10.5, weight: '700', color: side.loCol === '#f472b6' ? '#be185d' : '#1e3a8a' });
    });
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
      // Realistic condensation droplets scattered along the INSIDE curved wall of the bell jar
      const alpha = (0.18 + t * 0.72).toFixed(2);
      const drops = [
        [0.16, 0.24, 3.2], [0.28, 0.14, 3.8], [0.44, 0.09, 3.0], [0.62, 0.11, 3.6], [0.78, 0.18, 3.4],
        [0.86, 0.30, 3.2], [0.12, 0.38, 3.5], [0.88, 0.48, 3.0], [0.14, 0.56, 2.8], [0.84, 0.64, 3.2]
      ];
      drops.forEach(([fx, fy, r]) => {
        const dx = jx + jw * fx, dy = jy + jh * fy;
        disk(ctx, dx, dy, r, 'rgba(56, 189, 248, ' + alpha + ')', 'rgba(2, 132, 199, ' + alpha + ')', 0.9);
        disk(ctx, dx - r * 0.3, dy - r * 0.3, r * 0.32, 'rgba(255,255,255,' + (0.65 * t).toFixed(2) + ')', null);
      });
      if (t > 0.2) {
        text(ctx, 'Water droplets 水滴', jx + jw / 2, jy + 18, { align: 'center', size: 10, weight: '700', color: '#0369a1' });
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
        ctx.fillStyle = '#f59e0b';
        roundRect(ctx, x + 6, top + 6, colW - 12, 10, 4); ctx.fill();
        text(ctx, 'Vaseline 凡士林', x + colW / 2, top + 24, { align: 'center', size: 9, weight: '700', color: '#b45309' });
      }
      if (leaf.lower) {
        ctx.fillStyle = '#f59e0b';
        roundRect(ctx, x + 6, top + leafH - 16, colW - 12, 10, 4); ctx.fill();
        text(ctx, 'Vaseline 凡士林', x + colW / 2, top + leafH - 24, { align: 'center', size: 9, weight: '700', color: '#b45309' });
      }
      // Version B: mini leaf with curved amber Vaseline coat
      const lcx = x + colW / 2, lcy = top + leafH * 0.44;
      ctx.beginPath();
      ctx.ellipse(lcx, lcy, Math.min(26, colW * 0.32), 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#4d9a7a'; ctx.fill();
      ctx.strokeStyle = '#1f5e45'; ctx.lineWidth = 1.4; ctx.stroke();
      if (leaf.upper) {
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.ellipse(lcx, lcy - 2, Math.min(24, colW * 0.30), 9, 0, Math.PI, Math.PI * 2); ctx.stroke();
      }
      if (leaf.lower) {
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.ellipse(lcx, lcy + 2, Math.min(24, colW * 0.30), 9, 0, 0, Math.PI); ctx.stroke();
      }
      text(ctx, leaf.en, x + colW / 2, lcy + 24, { align: 'center', size: 11.5, weight: '700' });
      text(ctx, leaf.zh, x + colW / 2, lcy + 38, { align: 'center', size: 10.5, color: TEAL });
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

  function drawSyringeTool(ctx, w, h, api) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const t = api.t || 0;

    // Beaker of water at bottom
    const bkW = 150, bkH = 74, bkX = w * 0.50 - bkW / 2, bkY = h * 0.64;
    ctx.fillStyle = 'rgba(147, 197, 253, 0.55)';
    ctx.fillRect(bkX + 3, bkY + 18, bkW - 6, bkH - 21);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(bkX, bkY); ctx.lineTo(bkX, bkY + bkH); ctx.lineTo(bkX + bkW, bkY + bkH); ctx.lineTo(bkX + bkW, bkY);
    ctx.stroke();

    // Vertical graduated capillary tube on left side of beaker
    const capX = w * 0.42, capTop = h * 0.16, capBot = bkY + bkH - 14;
    const juncY = h * 0.44;
    const shootX = w * 0.58;
    const syrX = w * 0.50;

    // Glass tubing connecting capillary tube -> junction -> shoot
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 10; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(capX, capTop); ctx.lineTo(capX, capBot);
    ctx.moveTo(capX, juncY); ctx.lineTo(shootX, juncY); ctx.lineTo(shootX, juncY - 22);
    ctx.stroke();
    ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(capX, capTop + 4); ctx.lineTo(capX, capBot);
    ctx.moveTo(capX, juncY); ctx.lineTo(shootX, juncY); ctx.lineTo(shootX, juncY - 22);
    ctx.stroke();

    // Scale ticks along vertical capillary tube
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.2;
    for (let i = 0; i <= 5; i++) {
      const ty = bkY - 4 - i * 24;
      ctx.beginPath(); ctx.moveTo(capX - 10, ty); ctx.lineTo(capX - 5, ty); ctx.stroke();
    }

    // Air bubble rising UP along capillary tube as shoot absorbs water
    const bubY = bkY - 12 - t * 66;
    roundRect(ctx, capX - 3.5, bubY - 8, 7, 16, 3.5);
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5; ctx.stroke();

    // Syringe with water connected at top of junction
    const syrTop = h * 0.16, syrBot = juncY - 8;
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(syrX, juncY); ctx.lineTo(syrX, syrBot); ctx.stroke();
    roundRect(ctx, syrX - 11, syrTop + 14, 22, syrBot - syrTop - 14, 3);
    ctx.fillStyle = '#e0f2fe'; ctx.fill(); ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#7dd3fc'; ctx.fillRect(syrX - 9, syrTop + 34, 18, syrBot - syrTop - 36);
    // Plunger
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(syrX, syrTop); ctx.lineTo(syrX, syrTop + 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(syrX - 10, syrTop); ctx.lineTo(syrX + 10, syrTop); ctx.stroke();

    // Leafy shoot on right arm
    ctx.strokeStyle = '#2f6a3e'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(shootX, juncY - 22); ctx.lineTo(shootX, h * 0.18); ctx.stroke();
    [[-14, 0.24, -0.5], [14, 0.26, 0.5], [-13, 0.33, -0.4], [13, 0.35, 0.4]].forEach(([dx, fy, rot]) => {
      ctx.beginPath(); ctx.ellipse(shootX + dx, h * fy, 13, 5.5, rot, 0, Math.PI * 2);
      ctx.fillStyle = '#3d8a78'; ctx.fill(); ctx.strokeStyle = '#1f4e43'; ctx.lineWidth = 1; ctx.stroke();
    });

    // Clear non-overlapping labels
    text(ctx, 'Graduated capillary tube 刻度毛細管', capX - 18, h * 0.24, { align: 'right', size: 11, weight: '700', color: '#334155' });
    text(ctx, 'Air bubble 氣泡 ↑', capX - 18, bubY, { align: 'right', size: 11, weight: '700', color: '#1d4ed8' });
    text(ctx, 'Water 水', bkX - 10, bkY + 34, { align: 'right', size: 10.5, color: '#0284c7' });
    text(ctx, 'Beaker 燒杯', bkX - 10, bkY + 54, { align: 'right', size: 10.5, weight: '700', color: '#334155' });
    text(ctx, 'Syringe with water 盛水針筒', syrX, syrTop - 10, { align: 'center', size: 11, weight: '700', color: '#0f172a' });
    text(ctx, 'Leafy shoot 植物枝條', shootX + 24, h * 0.28, { size: 11, weight: '700', color: '#14532d' });
    text(ctx, 'Push syringe plunger to reset bubble · 推針筒重設氣泡位置', w * 0.50, h * 0.94, { align: 'center', size: 11, weight: '600', color: '#475569' });
  }

  function drawCaCl2Tool(ctx, w, h, api) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const t = api.t || 0;

    // Right: Bell jar with leafy shoot in measuring cylinder (oil + water)
    const bjX = w * 0.66, bjW = w * 0.24, bjTop = h * 0.28, bjBot = h * 0.80;
    // Base plate
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(bjX - bjW * 0.62, bjBot, bjW * 1.24, 8);
    // Bell jar dome
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.2;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
    ctx.beginPath();
    ctx.moveTo(bjX - bjW * 0.5, bjBot);
    ctx.lineTo(bjX - bjW * 0.5, bjTop + 26);
    ctx.quadraticCurveTo(bjX - bjW * 0.5, bjTop, bjX - 14, bjTop);
    ctx.lineTo(bjX - 14, bjTop - 16);
    ctx.lineTo(bjX + 14, bjTop - 16);
    ctx.lineTo(bjX + 14, bjTop);
    ctx.quadraticCurveTo(bjX + bjW * 0.5, bjTop, bjX + bjW * 0.5, bjTop + 26);
    ctx.lineTo(bjX + bjW * 0.5, bjBot);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Measuring cylinder inside bell jar
    const mcW = 24, mcH = 74, mcX = bjX - mcW / 2, mcY = bjBot - mcH - 2;
    const drop = t * 14;
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(mcX + 2, mcY + 20 + drop, mcW - 4, mcH - 22 - drop);
    // Oil layer
    ctx.fillStyle = '#d97706';
    ctx.fillRect(mcX + 2, mcY + 15 + drop, mcW - 4, 5);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6;
    ctx.strokeRect(mcX, mcY, mcW, mcH);
    // Leafy shoot inside cylinder
    ctx.strokeStyle = '#2f6a3e'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(bjX, mcY + 34); ctx.lineTo(bjX, bjTop + 24); ctx.stroke();
    [[-14, 0.34, -0.5], [14, 0.37, 0.5], [-12, 0.44, -0.4], [12, 0.46, 0.4]].forEach(([dx, fy, rot]) => {
      ctx.beginPath(); ctx.ellipse(bjX + dx, h * fy, 13, 5.5, rot, 0, Math.PI * 2);
      ctx.fillStyle = '#3d8a78'; ctx.fill(); ctx.strokeStyle = '#1f4e43'; ctx.lineWidth = 1; ctx.stroke();
    });

    // Left: U-tube packed with CaCl2 beads
    const uX = w * 0.28, uW = 68, uTop = h * 0.34, uBot = h * 0.74;
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 18; ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(uX - uW / 2, uTop);
    ctx.lineTo(uX - uW / 2, uBot - 22);
    ctx.arc(uX, uBot - 22, uW / 2, Math.PI, 0, true);
    ctx.lineTo(uX + uW / 2, uTop);
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(uX - uW / 2, uTop);
    ctx.lineTo(uX - uW / 2, uBot - 22);
    ctx.arc(uX, uBot - 22, uW / 2, Math.PI, 0, true);
    ctx.lineTo(uX + uW / 2, uTop);
    ctx.stroke();
    // CaCl2 beads in the bottom bend
    for (let a = 0.15; a <= Math.PI - 0.15; a += 0.24) {
      const bx = uX + Math.cos(a) * (uW / 2);
      const by = (uBot - 22) + Math.sin(a) * (uW / 2);
      disk(ctx, bx, by, 4.2, '#e2e8f0', '#64748b', 1);
    }

    // Connecting glass tubes (air in -> bell jar -> U-tube -> air out)
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(bjX + bjW * 0.82, h * 0.14);
    ctx.lineTo(bjX + 6, h * 0.14);
    ctx.lineTo(bjX + 6, bjTop + 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bjX - 6, bjTop + 4);
    ctx.lineTo(bjX - 6, h * 0.14);
    ctx.lineTo(uX + uW / 2, h * 0.14);
    ctx.lineTo(uX + uW / 2, uTop);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(uX - uW / 2, uTop);
    ctx.lineTo(uX - uW / 2, h * 0.22);
    ctx.lineTo(w * 0.10, h * 0.22);
    ctx.stroke();

    // Labels
    text(ctx, '← air in 進氣', bjX + bjW * 0.85, h * 0.14, { size: 11, weight: '700', color: '#0284c7' });
    text(ctx, '← air out (to pump)', w * 0.08, h * 0.16, { size: 11, weight: '700', color: '#dc2626' });
    text(ctx, 'Bell jar 鐘罩', bjX + bjW * 0.56, bjTop + 34, { size: 11, weight: '700', color: '#334155' });
    text(ctx, 'Oil 油', mcX - 6, mcY + 18 + drop, { align: 'right', size: 10, weight: '700', color: '#b45309' });
    text(ctx, 'Water 水', mcX - 6, mcY + 42, { align: 'right', size: 10, color: '#0284c7' });
    text(ctx, 'U-tube + CaCl₂ 氯化鈣', uX, uBot + 24, { align: 'center', size: 11.5, weight: '700', color: '#0f172a' });
    text(ctx, 'CaCl₂ mass gain 增重: +' + (3.2 * t).toFixed(1) + ' g', uX, uBot + 42, { align: 'center', size: 11.5, weight: '700', color: '#1d4ed8' });
  }

  function drawPressureTool(ctx, w, h, api) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const t = api.t || 0;

    // Retort stand & clamp in centre
    const cx = w * 0.50, baseY = h * 0.84;
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx, h * 0.16); ctx.lineTo(cx, baseY); ctx.stroke();
    ctx.fillStyle = '#475569'; ctx.fillRect(cx - 56, baseY, 112, 7);

    // U-shaped plastic tube
    const uW = 120, uTop = h * 0.34, uBot = h * 0.76;
    const leftX = cx - uW / 2, rightX = cx + uW / 2;
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(leftX, uTop);
    ctx.lineTo(leftX, uBot - 40);
    ctx.arc(cx, uBot - 40, uW / 2, Math.PI, 0, true);
    ctx.lineTo(rightX, uTop);
    ctx.stroke();

    // Inner tube (air on top-right, water in bottom)
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(leftX, uTop);
    ctx.lineTo(leftX, uBot - 40);
    ctx.arc(cx, uBot - 40, uW / 2, Math.PI, 0, true);
    ctx.lineTo(rightX, uTop);
    ctx.stroke();

    const drop = t * 28;
    ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(leftX, uTop + 4);
    ctx.lineTo(leftX, uBot - 40);
    ctx.arc(cx, uBot - 40, uW / 2, Math.PI, 0, true);
    ctx.lineTo(rightX, uTop + 34 + drop);
    ctx.stroke();

    // Clamp holding tube
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(leftX - 10, h * 0.48, uW + 20, 8);

    // Leafy shoot on left arm
    ctx.strokeStyle = '#2f6a3e'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(leftX, uTop + 4); ctx.lineTo(leftX, h * 0.14); ctx.stroke();
    [[-16, 0.20, -0.5], [16, 0.22, 0.5], [-14, 0.29, -0.4], [14, 0.30, 0.4]].forEach(([dx, fy, rot]) => {
      ctx.beginPath(); ctx.ellipse(leftX + dx, h * fy, 15, 6.5, rot, 0, Math.PI * 2);
      ctx.fillStyle = '#3d8a78'; ctx.fill(); ctx.strokeStyle = '#1f4e43'; ctx.lineWidth = 1.1; ctx.stroke();
    });

    // Pressure sensor on right arm
    roundRect(ctx, rightX - 18, uTop - 30, 36, 30, 6);
    ctx.fillStyle = '#1e293b'; ctx.fill();
    ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2; ctx.stroke();
    const kpa = (101.3 - 4.5 * t).toFixed(1);
    text(ctx, kpa, rightX, uTop - 15, { align: 'center', size: 10.5, weight: '700', color: '#38bdf8' });

    // Labels
    text(ctx, 'Leafy shoot 帶葉枝條', leftX - 24, h * 0.24, { align: 'right', size: 11.5, weight: '700', color: '#14532d' });
    text(ctx, 'Clamp 夾具', leftX - 18, h * 0.50, { align: 'right', size: 10.5, color: '#475569' });
    text(ctx, 'Plastic tube 膠管', leftX - 18, h * 0.66, { align: 'right', size: 10.5, color: '#475569' });
    text(ctx, 'Pressure sensor 氣壓感應器', rightX + 24, uTop - 16, { size: 11.5, weight: '700', color: '#0f172a' });
    text(ctx, 'Air 空氣 (pressure ↓)', rightX + 16, uTop + 18 + drop * 0.5, { size: 10.5, weight: '700', color: '#dc2626' });
    text(ctx, 'Water 水', rightX + 16, h * 0.64, { size: 10.5, color: '#0284c7' });
    text(ctx, 'Pressure 氣壓: ' + kpa + ' kPa (↓ due to transpiration)', cx, h * 0.94, { align: 'center', size: 11.5, weight: '700', color: '#1d4ed8' });
  }

  function drawBubbleFullDisplay(ctx, w, h, api) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const t = api.t || 0;
    const shootX = w * 0.22;
    const tubeY = h * 0.64;
    const resX = w * 0.44;
    const capStart = w * 0.50;
    const capEnd = w * 0.80;
    const beakerX = capEnd + 10;
    const beakerW = 60;
    const beakerH = 74;
    const beakerY = tubeY + 10;

    // Leafy shoot
    ctx.strokeStyle = '#2f6a3e'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(shootX, tubeY - 18); ctx.lineTo(shootX, h * 0.16); ctx.stroke();
    [[-22, 0.22, -0.5], [22, 0.26, 0.5], [-20, 0.34, -0.4], [20, 0.38, 0.4]].forEach(([dx, fy, rot]) => {
      ctx.beginPath();
      ctx.ellipse(shootX + dx, h * fy, 22, 9.5, rot, 0, Math.PI * 2);
      ctx.fillStyle = '#3d8a78'; ctx.fill();
      ctx.strokeStyle = '#1f4e43'; ctx.lineWidth = 1.4; ctx.stroke();
    });

    // Rubber tubing
    roundRect(ctx, shootX - 11, tubeY - 52, 22, 34, 4);
    ctx.fillStyle = '#d6b26e'; ctx.fill();
    ctx.strokeStyle = '#8a6625'; ctx.lineWidth = 2; ctx.stroke();

    // Glass tube + water fill
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(shootX, tubeY - 18); ctx.lineTo(shootX, tubeY); ctx.lineTo(capEnd + 36, tubeY); ctx.lineTo(capEnd + 36, beakerY + beakerH - 16);
    ctx.stroke();
    ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(shootX, tubeY - 18); ctx.lineTo(shootX, tubeY); ctx.lineTo(capEnd + 36, tubeY); ctx.lineTo(capEnd + 36, beakerY + beakerH - 16);
    ctx.stroke();

    // Reservoir + tap
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(resX, tubeY - 4); ctx.lineTo(resX, tubeY - 48); ctx.stroke();
    ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(resX, tubeY - 4); ctx.lineTo(resX, tubeY - 48); ctx.stroke();
    roundRect(ctx, resX - 16, tubeY - 96, 32, 50, 5);
    ctx.fillStyle = '#e0f2fe'; ctx.fill(); ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#7dd3fc'; ctx.fillRect(resX - 14, tubeY - 76, 28, 28);
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(resX - 12, tubeY - 26); ctx.lineTo(resX + 12, tubeY - 26); ctx.stroke();

    // Beaker of water
    ctx.fillStyle = 'rgba(147, 197, 253, 0.55)';
    ctx.fillRect(beakerX + 3, beakerY + 18, beakerW - 6, beakerH - 21);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(beakerX, beakerY); ctx.lineTo(beakerX, beakerY + beakerH); ctx.lineTo(beakerX + beakerW, beakerY + beakerH); ctx.lineTo(beakerX + beakerW, beakerY);
    ctx.stroke();

    // Air bubble
    const bubbleX = capEnd - (capEnd - capStart) * (0.25 + 0.45 * t);
    roundRect(ctx, bubbleX - 10, tubeY - 4.5, 20, 9, 4.5);
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.8; ctx.stroke();

    // Scale ticks (0 on right -> 50 on left)
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.3;
    for (let i = 0; i <= 5; i++) {
      const tx = capEnd - (capEnd - capStart) * (i / 5);
      ctx.beginPath(); ctx.moveTo(tx, tubeY + 9); ctx.lineTo(tx, tubeY + 17); ctx.stroke();
      text(ctx, String(i * 10), tx, tubeY + 29, { align: 'center', size: 11, color: '#475569' });
    }

    // Clear anatomical & apparatus callout labels
    text(ctx, 'Leafy shoot 帶葉枝條', shootX, h * 0.08, { align: 'center', size: 12.5, weight: '700', color: '#14532d' });
    text(ctx, '蒸 Transpiration', shootX + 34, h * 0.14, { size: 11.5, weight: '700', color: '#dc2626' });
    text(ctx, '吸 Water uptake', shootX - 20, tubeY - 36, { align: 'right', size: 11.5, weight: '700', color: '#0284c7' });
    text(ctx, 'Rubber tubing 橡膠管', shootX - 20, tubeY - 18, { align: 'right', size: 10.5, color: '#78350f' });
    text(ctx, 'Water reservoir 儲水器', resX, tubeY - 108, { align: 'center', size: 11.5, weight: '700', color: '#0f172a' });
    text(ctx, 'Tap (closed) 活門', resX + 20, tubeY - 26, { size: 10.5, color: '#334155' });
    text(ctx, 'Air bubble 氣泡 ←', bubbleX, tubeY - 18, { align: 'center', size: 11.5, weight: '700', color: '#1d4ed8' });
    text(ctx, 'Graduated capillary tube 刻度毛細管', (capStart + capEnd) / 2, tubeY + 48, { align: 'center', size: 11.5, weight: '700', color: '#334155' });
    text(ctx, 'Beaker of water 燒杯', beakerX + beakerW / 2, beakerY + beakerH + 16, { align: 'center', size: 11, weight: '700', color: '#334155' });
  }

  function draw24hTranspiration(ctx, w, h, api) {
    const t = api.t != null ? api.t : 1;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const L = 58, R = w - 28, T = 36, B = h - 46;
    const pw = R - L, ph = B - T;
    const toX = hr => L + (hr / 24) * pw;
    const toY = val => B - (val / 62) * ph;

    // Sampled curves from textbook (hr = 0 is 0600, hr = 8 is 1400, hr = 10 is 1600, hr = 12 is 1800, hr = 24 is 0600)
    const transPts = [
      [0, 6], [1, 13], [2, 22], [3, 30], [4, 38], [5, 44], [6, 49], [7, 53], [8, 54],
      [9, 50], [10, 44], [11, 35], [12, 24], [13, 15], [14, 9], [15, 6], [16, 5], [18, 4.5], [20, 4.5], [22, 5], [24, 6]
    ];
    const absPts = [
      [0, 6], [1, 9], [2, 14], [3, 21], [4, 28], [5, 34], [6, 39], [7, 42], [8, 44],
      [9, 45], [10, 44], [11, 46], [12, 47], [13, 45], [14, 38], [15, 27], [16, 16], [17, 9], [18, 6.5], [20, 5.5], [22, 5.5], [24, 6]
    ];

    const maxHr = Math.max(0.5, t * 24);
    const clipX = toX(maxHr);

    ctx.save();
    ctx.beginPath();
    ctx.rect(L, T - 10, clipX - L + 2, ph + 20);
    ctx.clip();

    // Shaded Area X (0600-1600, hr 0..10: transpiration > absorption = net water loss)
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const [hr, v] = transPts[i];
      if (i === 0) ctx.moveTo(toX(hr), toY(v)); else ctx.lineTo(toX(hr), toY(v));
    }
    for (let i = 10; i >= 0; i--) {
      const [hr, v] = absPts[i];
      ctx.lineTo(toX(hr), toY(v));
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
    ctx.fill();

    // Shaded Area Y (1600-0600, hr 10..24: absorption > transpiration = net water gain)
    ctx.beginPath();
    for (let i = 10; i < absPts.length; i++) {
      const [hr, v] = absPts[i];
      if (i === 10) ctx.moveTo(toX(hr), toY(v)); else ctx.lineTo(toX(hr), toY(v));
    }
    for (let i = transPts.length - 1; i >= 10; i--) {
      const [hr, v] = transPts[i];
      ctx.lineTo(toX(hr), toY(v));
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(37, 99, 235, 0.22)';
    ctx.fill();

    // Red curve: Rate of transpiration
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    transPts.forEach(([hr, v], i) => { if (i === 0) ctx.moveTo(toX(hr), toY(v)); else ctx.lineTo(toX(hr), toY(v)); });
    ctx.stroke();

    // Blue curve: Rate of water absorption
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    absPts.forEach(([hr, v], i) => { if (i === 0) ctx.moveTo(toX(hr), toY(v)); else ctx.lineTo(toX(hr), toY(v)); });
    ctx.stroke();

    // Area X & Area Y labels
    if (maxHr > 7) {
      text(ctx, 'Area X', toX(7.6), toY(48), { align: 'center', size: 12, weight: '800', color: '#991b1b' });
      text(ctx, 'Net water loss 淨失水', toX(7.6), toY(43), { align: 'center', size: 9.5, weight: '700', color: '#991b1b' });
    }
    if (maxHr > 13) {
      text(ctx, 'Area Y (Y > X)', toX(13.2), toY(34), { align: 'center', size: 12, weight: '800', color: '#1e3a8a' });
      text(ctx, 'Net water gain 淨吸水', toX(13.2), toY(29), { align: 'center', size: 9.5, weight: '700', color: '#1e3a8a' });
    }
    ctx.restore();

    // Axes
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(L, T - 8); ctx.lineTo(L, B); ctx.lineTo(R + 8, B);
    ctx.stroke();

    // Y ticks (10..60)
    for (let v = 10; v <= 60; v += 10) {
      const py = toY(v);
      ctx.beginPath(); ctx.moveTo(L - 4, py); ctx.lineTo(L, py); ctx.stroke();
      text(ctx, String(v), L - 8, py, { align: 'right', size: 10, color: '#475569' });
    }
    // X ticks (0600..0600 every 4h)
    const hrLabels = [[0, '0600'], [4, '1000'], [8, '1400'], [10, '1600'], [12, '1800'], [16, '2200'], [20, '0200'], [24, '0600']];
    hrLabels.forEach(([hr, lbl]) => {
      const px = toX(hr);
      ctx.beginPath(); ctx.moveTo(px, B); ctx.lineTo(px, B + 4); ctx.stroke();
      text(ctx, lbl, px, B + 14, { align: 'center', size: 9.5, color: '#475569' });
    });
    text(ctx, 'Time (hour) 時間', (L + R) / 2, B + 30, { align: 'center', size: 11, weight: '700', color: '#1e293b' });
    text(ctx, 'Rate (g h⁻¹) 速率', L + 4, T - 14, { size: 10.5, weight: '700', color: '#1e293b' });

    // Legend
    text(ctx, '— Transpiration 蒸騰', R - 135, T - 14, { size: 10.5, weight: '700', color: '#dc2626' });
    text(ctx, '— Water absorption 吸水', R - 135, T, { size: 10.5, weight: '700', color: '#1d4ed8' });
  }

  function drawPotometer(ctx, w, h, api) {
    const t = api.t || 0;
    clock(ctx, w, t, 10, 'min');
    const cols = twoColumns(w, h).cols;
    (api.pair || []).forEach((spec, i) => drawMeter(ctx, cols[i], spec, t, api.focus, i));
  }

  function drawMeter(ctx, col, spec, t, focus, pairIdx) {
    const x = col.x;
    const y = col.y;
    const w = col.w;
    const roleTag = pairIdx === 0 ? 'Experimental 實驗組' : 'Control 對照組';
    const roleBg = pairIdx === 0 ? '#dcfce7' : '#f1f5f9';
    const roleFg = pairIdx === 0 ? '#166534' : '#475569';
    roundRect(ctx, x + w / 2 - 58, y - 6, 116, 16, 8);
    ctx.fillStyle = roleBg; ctx.fill();
    text(ctx, roleTag, x + w / 2, y + 2, { align: 'center', size: 9.5, weight: '700', color: roleFg });
    text(ctx, spec.en + ' ' + spec.zh, x + w / 2, y + 18, { align: 'center', size: 13.5, weight: '700' });

    // Full Bubble Potometer apparatus (matching DSE Revision Focus p.12):
    // Left: Leafy shoot in rubber tubing -> vertical reservoir + closed tap -> horizontal graduated capillary tube (50..0) -> right beaker of water
    const shootX = x + 36;
    const tubeY = y + 116;
    const resX = x + 78;
    const capStart = x + 92;   // left (50 / max uptake)
    const capEnd = x + w - 42; // right (0 / beaker)
    const beakerX = capEnd + 4;
    const beakerW = 34;
    const beakerH = 44;
    const beakerY = tubeY + 6;

    // Condition visual cues around the leafy shoot
    if (spec.id === 'light') {
      disk(ctx, shootX - 20, y + 32, 9, '#fde047', '#eab308', 1.5);
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(shootX - 20 + Math.cos(ang) * 11, y + 32 + Math.sin(ang) * 11);
        ctx.lineTo(shootX - 20 + Math.cos(ang) * 15, y + 32 + Math.sin(ang) * 15);
        ctx.stroke();
      }
    } else if (spec.id === 'dark') {
      roundRect(ctx, shootX - 28, y + 20, 56, 56, 8);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)'; ctx.fill();
    } else if (spec.id === 'warm') {
      roundRect(ctx, shootX - 28, y + 26, 7, 26, 3.5);
      ctx.fillStyle = '#fecaca'; ctx.fill(); ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.2; ctx.stroke();
      disk(ctx, shootX - 24.5, y + 52, 5.5, '#ef4444', '#b91c1c', 1.2);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(shootX - 26, y + 32, 3, 18);
    } else if (spec.id === 'cool') {
      roundRect(ctx, shootX - 28, y + 26, 7, 26, 3.5);
      ctx.fillStyle = '#dbeafe'; ctx.fill(); ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 1.2; ctx.stroke();
      disk(ctx, shootX - 24.5, y + 52, 5.5, '#3b82f6', '#1d4ed8', 1.2);
      ctx.fillStyle = '#3b82f6'; ctx.fillRect(shootX - 26, y + 43, 3, 7);
    } else if (spec.id === 'humid') {
      roundRect(ctx, shootX - 26, y + 20, 52, 56, 14);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.35)'; ctx.fill();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]); ctx.stroke(); ctx.setLineDash([]);
    } else if (spec.id === 'wind') {
      ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1.6;
      [32, 44, 56].forEach(dy => {
        ctx.beginPath(); ctx.moveTo(shootX - 30, y + dy); ctx.quadraticCurveTo(shootX - 18, y + dy - 3, shootX - 8, y + dy); ctx.stroke();
      });
    }

    // Leafy shoot on the left
    ctx.strokeStyle = '#2f6a3e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(shootX, tubeY - 12);
    ctx.lineTo(shootX, y + 30);
    ctx.stroke();
    [[-12, 38, -0.5], [12, 44, 0.5], [-11, 56, -0.4], [11, 62, 0.4]].forEach(([dx, dy, rot]) => {
      ctx.beginPath();
      ctx.ellipse(shootX + dx, y + dy, 12, 5.5, rot, 0, Math.PI * 2);
      ctx.fillStyle = focus === 'shoot' ? '#b7e4c7' : '#3d8a78';
      ctx.fill();
      ctx.strokeStyle = '#23594a'; ctx.lineWidth = 1; ctx.stroke();
    });
    hot({ id: 'shoot', x: shootX - 26, y: y + 22, w: 52, h: 56 });

    // Rubber tubing / airtight seal around cut end
    roundRect(ctx, shootX - 7, tubeY - 34, 14, 22, 3);
    ctx.fillStyle = focus === 'seal' ? '#93c5fd' : '#d6b26e';
    ctx.fill();
    ctx.strokeStyle = focus === 'seal' ? BLUE : '#8a6625';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    hot({ id: 'seal', x: shootX - 10, y: tubeY - 36, w: 20, h: 26 });

    // Glass tube bend from shoot down to horizontal capillary tube & down into beaker
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(shootX, tubeY - 12);
    ctx.lineTo(shootX, tubeY);
    ctx.lineTo(capEnd + 16, tubeY);
    ctx.lineTo(capEnd + 16, beakerY + beakerH - 10);
    ctx.stroke();

    // Water fill inside glass tube
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(shootX, tubeY - 12);
    ctx.lineTo(shootX, tubeY);
    ctx.lineTo(capEnd + 16, tubeY);
    ctx.lineTo(capEnd + 16, beakerY + beakerH - 10);
    ctx.stroke();

    // Water reservoir + closed tap above the tube
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(resX, tubeY - 3); ctx.lineTo(resX, tubeY - 30); ctx.stroke();
    ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(resX, tubeY - 3); ctx.lineTo(resX, tubeY - 30); ctx.stroke();
    // Reservoir cylinder
    roundRect(ctx, resX - 9, tubeY - 54, 18, 26, 3);
    ctx.fillStyle = focus === 'reservoir' ? '#bae6fd' : '#e0f2fe';
    ctx.fill();
    ctx.strokeStyle = focus === 'reservoir' ? BLUE : '#64748b';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Water level inside reservoir
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(resX - 7.5, tubeY - 44, 15, 14);
    // Closed tap handle
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(resX - 7, tubeY - 16); ctx.lineTo(resX + 7, tubeY - 16); ctx.stroke();
    hot({ id: 'reservoir', x: resX - 12, y: tubeY - 56, w: 24, h: 46 });

    // Beaker of water on the right
    ctx.fillStyle = 'rgba(147, 197, 253, 0.55)';
    ctx.fillRect(beakerX + 2, beakerY + 12, beakerW - 4, beakerH - 14);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(beakerX, beakerY);
    ctx.lineTo(beakerX, beakerY + beakerH);
    ctx.lineTo(beakerX + beakerW, beakerY + beakerH);
    ctx.lineTo(beakerX + beakerW, beakerY);
    ctx.stroke();

    // Air bubble moving LEFT (from 0 on right toward 10 cm on left as shoot absorbs water!)
    const taken = spec.cm * t;
    const bubbleX = capEnd - (capEnd - capStart) * (taken / 10);
    roundRect(ctx, bubbleX - 6, tubeY - 3.2, 12, 6.4, 3.2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = focus === 'bubble' ? BLUE : '#0f172a';
    ctx.lineWidth = focus === 'bubble' ? 2.2 : 1.3;
    ctx.stroke();
    hotCircle('bubble', bubbleX, tubeY, 12);

    // Graduated scale below capillary tube (0 on right -> 10 on left)
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    for (let cm = 0; cm <= 10; cm += 2) {
      const tx = capEnd - (capEnd - capStart) * (cm / 10);
      ctx.beginPath();
      ctx.moveTo(tx, tubeY + 7);
      ctx.lineTo(tx, tubeY + 13);
      ctx.stroke();
      text(ctx, String(cm), tx, tubeY + 22, { align: 'center', size: 9.5, color: '#475569' });
    }

    // Small component labels on the left/first meter or if showLabels is set
    if (spec.showLabels) {
      text(ctx, '蒸', shootX + 22, y + 32, { size: 11, weight: '700', color: '#dc2626' });
      text(ctx, '吸', shootX - 20, tubeY - 22, { size: 11, weight: '700', color: '#0284c7' });
      text(ctx, 'Reservoir 儲水器', resX + 14, tubeY - 56, { size: 9.5, weight: '600', color: '#475569' });
      text(ctx, 'Beaker', beakerX + beakerW / 2, beakerY + beakerH + 10, { align: 'center', size: 9, color: '#475569' });
    }

    // Live distance & rate readout
    const mins = Math.max(0.1, t * 10);
    const rate = t > 0.01 ? (taken / mins) : 0;
    text(ctx, 'Moved 移動: ' + taken.toFixed(1) + ' cm', x + 8, tubeY + 42, { size: 12.5, weight: '700', color: BLUE });
    text(ctx, 'Rate 速率: ' + rate.toFixed(2) + ' cm/min', x + 8, tubeY + 58, { size: 12, weight: '600', color: '#1d4e89' });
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
    // Clear glass beaker containing red eosin dye solution
    const jarW = Math.min(zoneW * 0.48, 150);
    const jarH = Math.max(58, (bottom - top) * 0.28);
    const bx = zoneX + (zoneW - jarW) / 2;
    const by = bottom - jarH;
    // Red dye liquid inside beaker
    roundRect(ctx, bx + 4, by + 12, jarW - 8, jarH - 15, 6);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.85)';
    ctx.fill();
    // Glass beaker outline
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx, by); ctx.lineTo(bx, by + jarH); ctx.lineTo(bx + jarW, by + jarH); ctx.lineTo(bx + jarW, by);
    ctx.stroke();
    text(ctx, 'Red dye 紅染液', bx + jarW / 2, by + jarH * 0.62, { align: 'center', size: 13, weight: '700', color: '#fff' });

    // Realistic tapered herbaceous plant stem + petioles + 4 veined leaves
    const cxStem = bx + jarW / 2;
    const stemBot = by + jarH - 12;
    const stemTop = top + (bottom - top) * 0.14;
    const stemH = stemBot - stemTop;
    // Outer translucent green stem
    ctx.beginPath();
    ctx.moveTo(cxStem - 7, stemBot);
    ctx.lineTo(cxStem - 4.5, stemTop);
    ctx.lineTo(cxStem + 4.5, stemTop);
    ctx.lineTo(cxStem + 7, stemBot);
    ctx.closePath();
    ctx.fillStyle = '#bbf7d0'; ctx.fill();
    ctx.strokeStyle = '#15803d'; ctx.lineWidth = 1.8; ctx.stroke();

    // Red dye rising inside central xylem vessels
    const redTop = stemBot - stemH * rise;
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(cxStem, stemBot); ctx.lineTo(cxStem, redTop); ctx.stroke();

    // 4 realistic leaves with petioles and midrib veins (veins tint red when dye reaches top!)
    const dyeInLeaves = rise > 0.72;
    [[-1, 0.20, 26, -0.45], [1, 0.30, 28, 0.45], [-1, 0.44, 30, -0.35], [1, 0.54, 28, 0.35]].forEach(([dir, fy, len, rot]) => {
      const py = stemTop + stemH * fy;
      const tipX = cxStem + dir * (len + 12);
      const tipY = py - 10;
      // Petiole
      ctx.strokeStyle = '#15803d'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(cxStem + dir * 4, py); ctx.lineTo(cxStem + dir * 14, py - 5); ctx.stroke();
      // Leaf blade
      ctx.save();
      ctx.translate(cxStem + dir * (14 + len * 0.45), py - 8);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, len * 0.65, len * 0.28, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2e8b67'; ctx.fill();
      ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1.3; ctx.stroke();
      // Central midrib vein (turns red when dye reaches leaves!)
      ctx.strokeStyle = dyeInLeaves ? '#ef4444' : '#86efac'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-len * 0.55, 0); ctx.lineTo(len * 0.55, 0); ctx.stroke();
      ctx.restore();
    });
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
      // Animated glossy blue water particles moving upward through the continuous xylem
      const yStart = soil - 14, yEnd = top + 14;
      for (let i = 0; i < 6; i++) {
        const pt = (animTime * 0.45 + i / 6) % 1;
        const py = yStart + (yEnd - yStart) * pt;
        disk(ctx, cx, py, 4.4, '#7dd3fc', '#0284c7', 1.4);
        disk(ctx, cx - 1.3, py - 1.3, 1.3, 'rgba(255,255,255,0.8)', null);
      }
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
  const SIEVE = tissue('sieve', 'Phloem vessel', '韌皮部', place('The sieve tube and its companion cell make the phloem in the root, the stem, and the leaf.', '篩管和伴細胞組成根、莖和葉裡的韌皮部。'), [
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
    { en: '7 · From the soil (+ minerals)', zh: '來自土壤（連礦物質）', fn: 'Active transport of minerals lowers the water potential of the root hair cell further; soil water (higher water potential) enters the root hair cell by osmosis.', fnZh: '主動運輸礦物質使根毛細胞水勢進一步下降；土壤水（水勢較高）以滲透進入根毛細胞。' }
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
      hint: 'Switch between potometer explanation and assumptions/precautions · 切換蒸騰計解說與假設及注意事項',
      items: [
        { id: 'lab-text', en: 'The potometer', zh: '蒸騰計' },
        { id: 'notes-text', en: 'Assumptions & Precautions', zh: '假設與注意事項' }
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
    text(ctx, 'bung 塞', jx + 96, top + 56, { size: 11, color: '#8a6a32' });
    stampBox(ctx, jx + 96, top + 4, '吸', 'uptake', BLUE);
    stampBox(ctx, jx + 96, top + 72, '蒸', 'transp.', '#c43838');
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
    const fy = a.y + 72;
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
        { id: 'root-3d', label: 'Root 3D 根立體', title: 'Root 3D cutaway 根的立體切面', kind: 'tissue', is3d: true, modelKind: 'root', hint: 'Drag to rotate · Click any part to label · 拖曳旋轉，點選各部分顯示標籤', items: [ROOT_X, ROOT_P], draw: function (ctx, w, h, api) { drawRootCutaway(ctx, w, h, api.focus); } },
        { id: 'stem', label: 'Stem 莖', title: 'Arrangement in the stem 莖的排列', kind: 'tissue', hint: 'Click the inner or the outer tissue · 點選內側或外側的組織', items: [STEM_X, STEM_P], draw: function (ctx, w, h, api) { drawStem(ctx, w, h, api.focus); } },
        { id: 'leaf', label: 'Leaf 葉', title: 'Arrangement in the leaf 葉的排列', kind: 'tissue', hint: 'Click the upper or the lower tissue · 點選上側或下側的組織', items: [LEAF_X, LEAF_P], draw: function (ctx, w, h, api) { drawLeafVein(ctx, w, h, api.focus); } },
        { id: 'cells', label: 'Vessel 導管', title: 'Vessel 導管', kind: 'tissue', hint: 'Click the xylem vessel or the sieve tube · 點選導管或篩管', items: [VESSEL, SIEVE], draw: function (ctx, w, h, api) { drawCells(ctx, w, h, api.focus); } },
        { id: 'xylem-3d', label: '3D Xylem 3D 導管', title: '3D Xylem vessel 3D 木質導管', kind: 'tissue', is3d: true, modelKind: 'xylem', hint: 'Drag to rotate · 拖動旋轉', items: [VESSEL], draw: function () { } },
        { id: 'phloem-3d', label: '3D Phloem 3D 韌皮部', title: '3D Phloem vessel 3D 韌皮部', kind: 'tissue', is3d: true, modelKind: 'phloem', hint: 'Drag to rotate · 拖動旋轉', items: [SIEVE], draw: function () { } }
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
          id: 'pull', label: 'The pull 拉力', title: 'Transpiration pull & absorption 蒸騰拉力與吸水', kind: 'step', video: true, duration: 35, steps: PULL_FLOW,
          hint: '◀ ▶ pick a step · Play runs the whole pull',
          note: { en: 'Drawn up the xylem → water potential gradient across the cortex → 3 pathways (cytoplasm, vacuole, cell wall) → minerals (active transport) & osmosis from soil.', zh: '沿木質部向上抽 → 皮層的水勢梯度 → 三條路徑（細胞質、液泡、細胞壁）→ 主動運輸礦物質及從土壤滲透吸水。' },
          draw: function (ctx, w, h, api) { drawStream(ctx, w, h, api); }
        }
      ]
    },
    {
      id: 'experiments', label: 'Classic Experiments 經典實驗', title: 'Classic Experiments 經典實驗',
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
        id: 'jelly', label: 'Vaseline 凡士林', title: 'Upper and lower surfaces 上下表面（凡士林）', kind: 'experiment', video: true, duration: 8, toolViews: true,
        items: [
          { id: 'full', en: 'Before & After (Plant)', zh: '實驗前後對比' },
          { id: 'steps', en: 'Process & Results', zh: '實驗過程與結果' }
        ],
        hint: 'Four leaves, one difference · 四片葉，只改一個條件',
        observe: { en: 'After the same time, water loss is 0.70 g with no jelly, 0.58 g with jelly on the upper surface, 0.16 g with jelly on the lower surface, and 0.05 g with jelly on both. Each leaf started at 2.00 g.', zh: '同一時間後，沒有凡士林失去 0.70 g，上表面有凡士林失去 0.58 g，下表面有凡士林失去 0.16 g，兩面都有則失去 0.05 g。每片葉開始時是 2.00 g。' },
        control: { en: 'Same start mass, same time, same air. Only the surface covered by jelly changes.', zh: '開始質量、時間和空氣都相同。改變的只是哪一面塗了凡士林。' },
        explain: { en: 'Most of the water vapour leaves from the lower surface.', zh: '大部分水汽從下表面離開。' },
        note: PATTERN,
        fullData: {
          observeHead: ['Before vs After', '實驗前後變化'],
          observePoints: [
            { en: 'Before (Normal set-up): All 4 leaves are fresh, turgid, and equal mass (2.00 g each).', zh: '實驗前（正常裝置）：四片葉均新鮮堅挺，質量相同（各 2.00 g）。' },
            { en: 'After (No jelly & Upper coated): Leaves lose lots of water through open lower stomata and visibly wilt!', zh: '實驗後（無凡士林及塗上表面）：水汽經下表面氣孔大量散失，葉片明顯萎謝！' },
            { en: 'After (Lower & Both coated): Vaseline blocks the abundant lower stomata, so leaves stay fresh and turgid!', zh: '實驗後（塗下表面及兩面）：凡士林堵塞較多的下表面氣孔，葉片保持新鮮堅挺！' }
          ],
          explainHead: ['Key Conclusion', '重要結論'],
          explainPoints: [
            { en: 'Lower epidermis has more stomata than the upper epidermis in a dicot leaf.', zh: '雙子葉植物葉片的下表皮氣孔數目比上表皮多。' }
          ]
        },
        draw: function (ctx, w, h, api) {
          if (api.focus === 'steps') drawJelly(ctx, w, h, api);
          else drawVaselineBeforeAfter(ctx, w, h);
        }
      },
      {
        id: 'paper', label: 'Cobalt chloride 氯化鈷', title: 'Cobalt chloride paper 氯化鈷試紙', kind: 'experiment', video: true, duration: 8, toolViews: true,
        items: [
          { id: 'full', en: 'Before & After (Plant)', zh: '實驗前後對比' },
          { id: 'steps', en: 'Process & Results', zh: '實驗過程與結果' }
        ],
        hint: 'Both papers start blue · 兩張試紙開始時都是藍色',
        observe: { en: 'After the same time, the paper on the lower surface is pinker than the paper on the upper surface. Both papers started blue.', zh: '同一時間後，下表面的試紙比上表面的更粉紅。兩張試紙開始時都是藍色。' },
        control: { en: 'Same leaf, same time, dry blue paper on each surface.', zh: '同一片葉、同一時間，兩面都貼上乾燥的藍色試紙。' },
        explain: { en: 'More water vapour leaves from the lower surface. Water turns blue cobalt chloride paper pink.', zh: '下表面離開的水汽較多。水使藍色氯化鈷試紙變成粉紅色。' },
        note: { en: 'The colour change is the observation. How the stoma opens is taught with the leaf, in the plant chapter.', zh: '顏色變化就是觀察結果。氣孔怎樣打開，在植物一章的葉裡學習。' },
        fullData: {
          observeHead: ['Before vs After', '實驗前後變化'],
          observePoints: [
            { en: 'Before (Normal set-up): Dry blue cobalt chloride (CoCl₂) paper is clipped onto both upper and lower leaf surfaces.', zh: '實驗前（正常裝置）：在葉片上下表面同時貼上乾燥的藍色氯化鈷試紙。' },
            { en: 'After (Transpiration): The paper on the lower surface turns bright pink much faster than the upper surface!', zh: '實驗後（蒸騰作用）：下表面的試紙比上表面更快變成鮮粉紅色！' }
          ],
          explainHead: ['Key Principle', '重要原理'],
          explainPoints: [
            { en: 'Water turns dry blue cobalt chloride paper pink; faster colour change = faster transpiration on lower surface.', zh: '水使乾燥藍色氯化鈷試紙變粉紅色；變色越快代表下表面蒸騰越快。' }
          ]
        },
        draw: function (ctx, w, h, api) {
          if (api.focus === 'steps') drawCobalt(ctx, w, h, api);
          else drawCobaltBeforeAfter(ctx, w, h);
        }
      },
      {
        id: 'path', label: 'Dye (Xylem) 染色', title: 'The dye path 染色路徑（木質部）', kind: 'experiment', video: true, duration: 12, steps: DYE_STEPS,
        hint: '‹ › one step · Play runs the wait, then the cut',
        note: { en: 'One shoot, then one transverse cut. The xylem and the phloem are on the same section.', zh: '一枝枝條，然後一次横切。木質部和韌皮部在同一張切面上。' },
        draw: function (ctx, w, h, api) { drawDye(ctx, w, h, api); }
      },
      {
        id: 'bark', label: 'Ringing (Phloem) 環剝', title: 'Ringing 環狀剝皮（韌皮部）', kind: 'experiment', video: true, duration: 12, steps: RING_STEPS,
        hint: '‹ › one step · the xylem stays in the picture',
        note: { en: 'Above the ring and below the ring are on the same stem, so the swelling and the leaves can be read together.', zh: '環的上方和下方在同一條莖上，所以腫脹和葉片可以一起看。' },
        draw: function (ctx, w, h, api) { drawRing(ctx, w, h, api); }
      }
      ]
    },
    {
      id: 'factors', label: '4 Factors 四個因素', title: 'Four Environmental Factors 四個環境因素',
      tags: [
        pairTag('control-setup', 'Control / Original Setup 原裝置', 'Control / Original Bubble Potometer 原裝置對照', { id: 'fast', en: 'Faster rate', zh: '較快蒸騰', cm: 7.0, showLabels: true }, { id: 'slow', en: 'Control (normal)', zh: '對照（正常）', cm: 2.5, showLabels: true }, { en: 'Assume water uptake (吸) = water transpired (蒸). Keeping all other conditions identical, a faster transpiration rate moves the air bubble farther in the same 10 min (Rate = Distance / Time).', zh: '假設吸水量（吸）= 蒸騰量（蒸）。在所有其他條件相同下，蒸騰速率越快，氣泡在同一 10 分鐘內移動越遠（速率 = 距離 / 時間）。' }, {
          xEn: 'time (min)', xZh: '時間（分鐘）',
          captionEn: 'Distance moved by air bubble increases with time; a steeper slope shows a faster transpiration rate (Rate = Distance / Time).', captionZh: '氣泡移動距離隨時間增加；斜率越陡代表蒸騰速率越快（速率 = 距離 / 時間）。',
          points: [[0, 0.05], [0.25, 0.28], [0.5, 0.52], [0.75, 0.74], [1, 0.95]],
          lines: [
            { en: 'Rate = Distance moved / Time.', zh: '速率 = 氣泡移動距離 / 時間。' }
          ]
        }),
        pairTag('light', 'Light 光', 'Light intensity 光照強度', { id: 'light', en: 'Light', zh: '光照', cm: 4.0 }, { id: 'dark', en: 'Dark', zh: '黑暗', cm: 1.0 }, { en: '(a) In darkness, stomata are closed, so only a very small amount of water vapour diffuses out (low rate). (b) As light intensity increases, stomata open wider, increasing the cross-sectional area for diffusion, so water vapour diffuses out more rapidly. At high light intensity, the curve levels off (limited by stomatal density).', zh: '(a) 黑暗中氣孔關閉，只有極少水汽擴散出去（速率低）。(b) 光照強度增加，氣孔開得較大，水汽擴散的橫切面積增加，水汽經氣孔更快擴散出去。高光照下曲線趨平（受氣孔密度限制）。' }, {
          xEn: 'light intensity', xZh: '光照強度',
          captionEn: '(a) Low in darkness → (b) Increases with light intensity → levels off at high light intensity.', captionZh: '(a) 黑暗中低 → (b) 隨光照強度上升 → 高光照時趨平。',
          points: [[0, 0.06], [0.18, 0.36], [0.38, 0.68], [0.58, 0.88], [0.78, 0.94], [1, 0.94]],
          lines: [
            { en: '(a) In darkness, stomata are closed. Only a very small amount of water vapour can diffuse out of the leaves.', zh: '(a) 黑暗中氣孔關閉，只有極少量水汽能從葉片擴散出去。' },
            { en: '(b) As light intensity increases, stomata open wider. The cross-sectional area for diffusion increases, so water vapour diffuses out more rapidly.', zh: '(b) 光照強度增加，氣孔開得較大，水汽擴散的橫切面積增加，水汽更快擴散出去。' }
          ]
        }),
        pairTag('temp', 'Temperature 溫度', 'Temperature 溫度', { id: 'warm', en: 'Warm', zh: '較暖', cm: 6.0 }, { id: 'cool', en: 'Cool', zh: '較涼', cm: 2.0 }, { en: 'As temperature increases, the rate of evaporation of water from the surfaces of mesophyll cells increases. This increases the concentration gradient of water vapour between the air space in the leaves and the surrounding air, so water vapour diffuses out of the leaves more rapidly through the stomata.', zh: '溫度上升時，水從葉肉細胞表面蒸發的速率增加，使葉內氣室與周圍空氣之間的水汽濃度梯度增加，水汽經氣孔更快擴散出去。' }, {
          xEn: 'temperature', xZh: '溫度',
          captionEn: 'The rate of transpiration increases when temperature increases (evaporation rate ↑ & diffusion ↑).', captionZh: '溫度上升時蒸騰速率增加（蒸發速率及擴散速率上升）。',
          points: [[0, 0.05], [0.22, 0.22], [0.45, 0.58], [0.68, 0.86], [0.85, 0.93], [1, 0.95]],
          lines: [
            { en: 'As temperature increases, the rate of evaporation of water from mesophyll cell surfaces increases.', zh: '溫度上升，水從葉肉細胞表面蒸發的速率增加。' },
            { en: 'This increases the water vapour concentration gradient, so water vapour diffuses out more rapidly through stomata.', zh: '這增加水汽濃度梯度，水汽經氣孔更快擴散出去。' }
          ]
        }),
        pairTag('humid', 'Humidity 濕度', 'Relative humidity 相對濕度', { id: 'dry', en: 'Dry air', zh: '乾燥空氣', cm: 6.5 }, { id: 'humid', en: 'Humid bag', zh: '潮濕袋', cm: 1.5 }, { en: 'As the air space in the leaves is saturated with water vapour, a higher relative humidity of the surrounding air decreases the concentration gradient of water vapour between the air space and the surrounding air. Therefore, less water vapour diffuses out to the atmosphere through the stomata.', zh: '由於葉內氣室已被水汽飽和，周圍空氣的相對濕度較高會減小氣室與周圍空氣之間的水汽濃度梯度，因此較少水汽經氣孔擴散到大氣中。' }, {
          xEn: 'relative humidity', xZh: '相對濕度',
          captionEn: 'The rate of transpiration decreases linearly as the relative humidity of the surrounding air increases.', captionZh: '周圍空氣的相對濕度增加，蒸騰速率線性下降。',
          points: [[0, 0.92], [1, 0.1]],
          lines: [
            { en: 'A higher relative humidity decreases the water vapour concentration gradient between the saturated air space and the surrounding air.', zh: '較高的相對濕度會減小飽和氣室與周圍空氣之間的水汽濃度梯度。' }
          ]
        }),
        pairTag('wind', 'Wind 風', 'Air movement (Wind speed) 空氣流動（風速）', { id: 'wind', en: 'Wind', zh: '有風', cm: 7.5 }, { id: 'still', en: 'Still air', zh: '無風', cm: 4.0 }, { en: '(a) In still air, water vapour accumulates around stomata, decreasing the concentration gradient (low rate). (b) Wind blows away water vapour around stomata, maintaining a steep concentration gradient (rate increases). (c) Under very strong wind, water is lost too rapidly, causing most stomata to close, so the rate decreases!', zh: '(a) 無風時水汽在氣孔周圍積聚，濃度梯度減小（速率低）。(b) 風吹走氣孔周圍的水汽，保持陡峭濃度梯度（速率上升）。(c) 風速過強時水分流失過快，令大部分氣孔關閉，蒸騰速率反而下降！' }, {
          xEn: 'wind speed', xZh: '風速',
          captionEn: '(a) Low in still air → (b) Increases with wind speed → (c) Decreases under too strong wind (stomata close).', captionZh: '(a) 無風時低 → (b) 隨風速上升 → (c) 風過強時下降（氣孔關閉）。',
          points: [[0, 0.12], [0.18, 0.48], [0.38, 0.84], [0.52, 0.94], [0.68, 0.80], [0.85, 0.46], [1, 0.14]],
          lines: [
            { en: '(a) Still air: water vapour accumulates around stomata, decreasing the concentration gradient.', zh: '(a) 無風：水汽在氣孔周圍積聚，減小濃度梯度。' },
            { en: '(b) Moderate wind: blows away water vapour, maintaining a steep concentration gradient.', zh: '(b) 適度有風：吹走水汽，保持陡峭濃度梯度。' },
            { en: '(c) Too strong wind: water is lost too rapidly, causing most stomata to close, so rate decreases.', zh: '(c) 風過強：失水過快導致大部分氣孔關閉，速率下降。' }
          ]
        }),
      ]
    },
    {
      id: 'relationship', label: '24h Relationship 蒸騰與吸水', title: 'Relationship between Transpiration & Water Absorption 蒸騰與吸水速率的關係',
      tags: [
        {
          id: 'trans-abs-24h', label: '24h Graph 蒸騰與吸水', title: 'Relationship between Transpiration & Water Absorption 蒸騰與吸水速率的關係',
          kind: 'experiment', video: true, duration: 8,
          hint: 'Compare Area X (net water loss) vs Area Y (net water gain) over 24 hours · 比較 24 小時內的淨失水 (X) 與淨吸水 (Y)',
          items: [{ id: 'lab-text', en: 'Graph Reading', zh: '圖表解讀' }],
          observePoints: [
            { en: '0600–1400 (Rate rises): Light ↑ (stomata open wider) + Temp ↑ (faster evaporation) → transpiration increases.', zh: '0600–1400（速率上升）：光照增加（氣孔開大）＋溫度上升（蒸發加快）→ 蒸騰上升。' },
            { en: 'Similar shape (Interdependent): Faster transpiration → stronger transpiration pull → more water absorbed (lags slightly).', zh: '曲線形狀相似（互相影響）：蒸騰越快 → 蒸騰拉力越大 → 吸水越多（略微滯後）。' }
          ],
          explainEq: { en: 'Area Y > Area X (Net water uptake over 24 h)', zh: '面積 Y > 面積 X（24 小時內有淨吸水）' },
          explainPoints: [
            { en: 'Area X (0600–1600): Net water loss (transpiration > absorption).', zh: '面積 X（0600–1600）：淨失水（蒸騰 > 吸水）。' },
            { en: 'Area Y (1600–0600): Net water gain (absorption > transpiration).', zh: '面積 Y（1600–0600）：淨吸水（吸水 > 蒸騰）。' },
            { en: 'Why water is retained: Used for photosynthesis, new cell formation, and metabolism.', zh: '保留水分的用途：用於光合作用、形成新細胞及代謝活動。' }
          ],
          draw: function (ctx, w, h, api) { draw24hTranspiration(ctx, w, h, api); }
        }
      ]
    },
    {
      id: 'measure', label: 'Potometers & Tools 蒸騰計與儀器', title: 'Potometers & Tools 蒸騰計與儀器',
      tags: [
        {
          id: 'bubble-tool', label: 'Bubble Potometer 氣泡蒸騰計', title: 'Bubble Potometer 氣泡蒸騰計',
          kind: 'experiment', video: true, duration: 8, toolViews: true,
          hint: 'Choose Full Display to inspect parts, or How to Use (Steps) for procedure · 切換「完整裝置」與「使用步驟」',
          items: [
            { id: 'full', en: 'Full Display', zh: '完整裝置' },
            { id: 'steps', en: 'How to Use (Steps)', zh: '使用步驟' }
          ],
          fullData: {
            observeHead: ['Apparatus Parts', '裝置結構'],
            observePoints: [
              { en: 'Leafy shoot (蒸): Water transpires from leaves, creating transpiration pull.', zh: '帶葉枝條（蒸）：水分從葉片蒸騰，產生蒸騰拉力。' },
              { en: 'Cut end & rubber tubing (吸): Airtight seal draws water up from the capillary tube.', zh: '切口及橡膠管（吸）：氣密接合，從毛細管吸水。' },
              { en: 'Water reservoir & tap: Opens to return the air bubble to 0 for repeated trials.', zh: '儲水器及活門：打開活門把氣泡送回 0 位以便重複量度。' },
              { en: 'Graduated capillary tube & air bubble: Tracks water uptake distance over time.', zh: '刻度毛細管及氣泡：量度固定時間內的吸水距離。' }
            ],
            explainHead: ['Assumption & Formula', '假設與公式'],
            explainEq: { en: 'Water uptake (吸) = Water transpired (蒸)', zh: '吸水量（吸）= 蒸騰量（蒸）' },
            explainPoints: [
              { en: 'Transpiration rate = Distance moved by air bubble / Time (must account for TIME).', zh: '蒸騰速率 = 氣泡移動距離 / 時間（必須計算時間）。' }
            ]
          },
          stepsData: {
            observeHead: ['Step-by-Step Procedure', '操作步驟'],
            observePoints: [
              { en: 'Step 1 — Cut stem under water: Prevents air bubbles blocking xylem; fit airtight into rubber tubing.', zh: '步驟 1 — 水中切莖：防止氣泡堵塞木質導管，氣密接上橡膠管。' },
              { en: 'Step 2 — Blot dry leaves & wait 15 min: Prevents blocking stomata; allows uptake rate to acclimatize (適應).', zh: '步驟 2 — 抹乾葉片及靜置 15 分鐘：防止水滴堵塞氣孔，讓吸水速率適應。' },
              { en: 'Step 3 — Introduce bubble & time it: Record distance moved by air bubble in a fixed time.', zh: '步驟 3 — 引入氣泡並計時：記錄固定時間內氣泡移動距離。' },
              { en: 'Step 4 — Reset with reservoir tap: Open tap to push bubble back to original location.', zh: '步驟 4 — 用儲水器重設氣泡：打開活門把氣泡送回原位。' }
            ],
            explainHead: ['Rate Formula', '速率公式'],
            explainEq: { en: 'Rate = Distance moved / Time', zh: '速率 = 氣泡移動距離 / 時間' }
          },
          draw: function (ctx, w, h, api) {
            if (api.focus === 'steps') {
              drawPotometer(ctx, w, h, Object.assign({ pair: [{ id: 'fast', en: 'Faster rate', zh: '較快蒸騰', cm: 7.0, showLabels: true }, { id: 'slow', en: 'Slower rate', zh: '較慢蒸騰', cm: 2.0, showLabels: true }] }, api));
            } else {
              drawBubbleFullDisplay(ctx, w, h, api);
            }
          }
        },
        {
          id: 'weight-tool', label: 'Weight Potometer 重量蒸騰計', title: 'Weight Potometer 重量蒸騰計',
          kind: 'experiment', video: true, duration: 8, toolViews: true,
          hint: 'Measures BOTH water uptake (burette) and water transpired (balance) · 同時量度吸水量（滴定管）與蒸騰量（天平）',
          items: [
            { id: 'full', en: 'Full Display', zh: '完整裝置' },
            { id: 'steps', en: 'How to Use (Steps)', zh: '使用步驟' }
          ],
          fullData: {
            observeHead: ['Apparatus Parts', '裝置結構'],
            observePoints: [
              { en: 'Burette with oil layer (吸): Drop in water level (v₁ − v₂ cm³) measures water uptake.', zh: '帶油層滴定管（吸）：水位下降（v₁ − v₂ cm³）量度吸水量。' },
              { en: 'Electronic balance (蒸): Drop in mass (w₁ − w₂ g) measures water transpired, because water used stays on the setup.', zh: '電子天平（蒸）：質量減少（w₁ − w₂ g）量度蒸騰量（用掉的水仍留在裝置上）。' },
              { en: 'Oil film on water: Prevents evaporation from water surface affecting uptake measurement.', zh: '水面油膜：防止水面蒸發，避免影響吸水量量度。' }
            ],
            explainHead: ['Assumption & Formula', '假設與公式'],
            explainEq: { en: 'Water uptake (吸) = Water transpired (蒸) + Water used (用)', zh: '吸水量（吸）= 蒸騰量（蒸）+ 用水量（用）' },
            explainPoints: [
              { en: '1 g = 1 cm³ (for water), so Water used = Water level drop (吸) − Weight drop (蒸).', zh: '水的 1 g = 1 cm³，故用水量 = 水位下降（吸）− 質量減少（蒸）。' }
            ]
          },
          stepsData: {
            observeHead: ['Step-by-Step Procedure', '操作步驟'],
            observePoints: [
              { en: 'Step 1 — Seal & add oil film: Insert leafy shoot through rubber bung; add oil layer on burette water.', zh: '步驟 1 — 密封並加油膜：把帶葉枝條插入橡皮塞，在滴定管水面加油膜。' },
              { en: 'Step 2 — Record initial readings: Note starting burette level (v₁ cm³) and starting balance mass (w₁ g).', zh: '步驟 2 — 記錄初始讀數：記下起始水位（v₁ cm³）及起始質量（w₁ g）。' },
              { en: 'Step 3 — Wait fixed time (e.g. 1 h): Record final burette level (v₂ cm³) and final mass (w₂ g).', zh: '步驟 3 — 靜置固定時間（如 1 小時）：記下最終水位（v₂ cm³）及最終質量（w₂ g）。' },
              { en: 'Step 4 — Calculate uptake, transpired & used: Uptake = v₁ − v₂; Transpired = w₁ − w₂; Used = Uptake − Transpired.', zh: '步驟 4 — 計算吸、蒸、用：吸 = v₁ − v₂；蒸 = w₁ − w₂；用 = 吸 − 蒸。' }
            ],
            explainHead: ['Rate Formula', '速率公式'],
            explainEq: { en: 'Transpiration rate = Weight decreased / Time', zh: '蒸騰速率 = 質量減少 / 時間' }
          },
          draw: function (ctx, w, h, api) { drawWeightRate(ctx, w, h, api); }
        },
        {
          id: 'cacl2-tool', label: 'CaCl₂ U-tube 氯化鈣 U 形管', title: 'Calcium Chloride (CaCl₂) U-tube 氯化鈣 U 形管',
          kind: 'experiment', video: true, duration: 8, toolViews: true,
          hint: 'CaCl₂ absorbs water vapour — measures transpiration directly via mass gain · 氯化鈣吸收水汽，直接以增重量度蒸騰',
          items: [
            { id: 'full', en: 'Full Display', zh: '完整裝置' },
            { id: 'steps', en: 'How to Use (Steps)', zh: '使用步驟' }
          ],
          fullData: {
            observeHead: ['Apparatus Parts', '裝置結構'],
            observePoints: [
              { en: 'Bell jar with leafy shoot: Encloses the shoot; oil film covers water in the measuring cylinder.', zh: '鐘罩與帶葉枝條：罩住枝條，量筒水面加油膜防蒸發。' },
              { en: 'U-tube with anhydrous CaCl₂: Absorbs all water vapour carried out by air from the bell jar.', zh: '裝有無水氯化鈣的 U 形管：吸收由鐘罩抽出的所有水汽。' },
              { en: 'Suction pump (air in → air out): Draws air steadily past the shoot and through the CaCl₂ U-tube.', zh: '抽氣泵（進氣 → 出氣）：穩定抽氣流經枝條及氯化鈣 U 形管。' }
            ],
            explainHead: ['Assumption & Principle', '假設與原理'],
            explainEq: { en: 'Water transpired = Mass gain of CaCl₂ U-tube', zh: '蒸騰量 = 氯化鈣 U 形管的質量增加' },
            explainPoints: [
              { en: 'Same assumption as bubble potometer when comparing with measuring cylinder drop (吸 = 蒸).', zh: '與量筒水位下降比較時採用與氣泡蒸騰計相同假設（吸 = 蒸）。' }
            ]
          },
          stepsData: {
            observeHead: ['Step-by-Step Procedure', '操作步驟'],
            observePoints: [
              { en: 'Step 1 — Weigh CaCl₂ U-tube: Record the initial mass of the U-tube containing dry CaCl₂.', zh: '步驟 1 — 秤量氯化鈣 U 形管：記錄裝有乾燥氯化鈣的 U 形管初始質量。' },
              { en: 'Step 2 — Add oil film & seal bell jar: Prevent evaporation from the measuring cylinder/pot soil.', zh: '步驟 2 — 加油膜並密封鐘罩：防止量筒水面或泥土水分蒸發。' },
              { en: 'Step 3 — Run suction pump for fixed time: Water vapour transpired by the shoot is trapped by CaCl₂.', zh: '步驟 3 — 開動抽氣泵固定時間：枝條蒸騰的水汽被氯化鈣吸收。' },
              { en: 'Step 4 — Re-weigh U-tube: Mass increase divided by time gives transpiration rate.', zh: '步驟 4 — 再秤 U 形管：質量增加除以時間即為蒸騰速率。' }
            ],
            explainHead: ['Rate Formula', '速率公式'],
            explainEq: { en: 'Transpiration rate = Mass gain of CaCl₂ / Time', zh: '蒸騰速率 = 氯化鈣增重 / 時間' }
          },
          draw: function (ctx, w, h, api) { drawCaCl2Tool(ctx, w, h, api); }
        },
        {
          id: 'pressure-tool', label: 'Pressure Sensor 氣壓感應器', title: 'Pressure Sensor / U-tube 氣壓感應器與 U 形管',
          kind: 'experiment', video: true, duration: 8, toolViews: true,
          hint: 'Water uptake pulls water down the closed tube, lowering air pressure · 枝條吸水使密閉管內氣壓下降',
          items: [
            { id: 'full', en: 'Full Display', zh: '完整裝置' },
            { id: 'steps', en: 'How to Use (Steps)', zh: '使用步驟' }
          ],
          fullData: {
            observeHead: ['Apparatus Parts', '裝置結構'],
            observePoints: [
              { en: 'Leafy shoot & U-shaped plastic tube: Shoot draws water from one arm of the water-filled U-tube.', zh: '帶葉枝條與 U 形膠管：枝條從盛水 U 形管一端吸水。' },
              { en: 'Pressure sensor (on sealed air arm): Detects the drop in air pressure as water level falls.', zh: '氣壓感應器（接密閉空氣端）：水位下降時量度氣壓下降。' },
              { en: 'Graduated tube Y + oil layer (variant): Directly reads water level drop with oil preventing evaporation.', zh: '刻度管 Y 加油層（變體）：直接讀取水位下降，油層防蒸發。' }
            ],
            explainHead: ['Assumption & Principle', '假設與原理'],
            explainEq: { en: 'Water uptake (吸) = Water transpired (蒸)', zh: '吸水量（吸）= 蒸騰量（蒸）' },
            explainPoints: [
              { en: 'Faster transpiration → faster water uptake → faster decrease in air pressure.', zh: '蒸騰越快 → 吸水越快 → 氣壓下降越快。' }
            ]
          },
          stepsData: {
            observeHead: ['Step-by-Step Procedure', '操作步驟'],
            observePoints: [
              { en: 'Step 1 — Fill tube & clamp leafy shoot: Ensure airtight seals at both the shoot and pressure sensor.', zh: '步驟 1 — 注水並夾緊枝條：確保枝條與氣壓感應器兩端均氣密。' },
              { en: 'Step 2 — Record initial pressure: Note starting pressure reading on the data logger.', zh: '步驟 2 — 記錄初始氣壓：記下數據記錄器的起始氣壓讀數。' },
              { en: 'Step 3 — Track pressure drop over time: As shoot absorbs water, air space expands and pressure drops.', zh: '步驟 3 — 追蹤氣壓隨時間下降：枝條吸水令空氣體積膨脹，氣壓下降。' }
            ],
            explainHead: ['Rate Indicator', '速率指標'],
            explainEq: { en: 'Rate ∝ Pressure decrease / Time', zh: '速率 ∝ 氣壓下降 / 時間' }
          },
          draw: function (ctx, w, h, api) { drawPressureTool(ctx, w, h, api); }
        },
        {
          id: 'balance-tool', label: 'Electronic Balance Variants 電子天平變體', title: 'Electronic Balance Variants 電子天平變體',
          kind: 'experiment', video: true, duration: 8, toolViews: true,
          hint: 'Same assumption as weight potometer — oil film prevents surface evaporation · 與重量蒸騰計相同假設，油膜防蒸發',
          items: [
            { id: 'full', en: 'Full Display', zh: '完整裝置' },
            { id: 'steps', en: 'How to Use (Steps)', zh: '使用步驟' }
          ],
          fullData: {
            observeHead: ['Apparatus Variants', '常見變體裝置'],
            observePoints: [
              { en: 'Conical flask + cotton wool + balance: Cotton wool holds shoot & reduces evaporation; mass loss = water transpired.', zh: '錐形瓶＋棉花＋天平：棉花固定枝條並減少蒸發；質量減少 = 蒸騰量。' },
              { en: 'Measuring cylinder + oil layer + balance: Oil layer stops surface evaporation; cylinder drop = uptake (吸), balance drop = transpired (蒸).', zh: '量筒＋油層＋天平：油層防蒸發；量筒下降 = 吸，天平減少 = 蒸。' },
              { en: 'Bubble potometer on balance: Combines bubble distance (吸) with balance mass loss (蒸).', zh: '天平上的氣泡蒸騰計：同時量度氣泡移動（吸）及天平減重（蒸）。' }
            ],
            explainHead: ['Assumption & Formula', '假設與公式'],
            explainEq: { en: 'Water uptake (吸) = Water transpired (蒸) + Water used (用)', zh: '吸水量（吸）= 蒸騰量（蒸）+ 用水量（用）' }
          },
          stepsData: {
            observeHead: ['Step-by-Step Procedure', '操作步驟'],
            observePoints: [
              { en: 'Step 1 — Add paraffin oil layer: Crucial to prevent direct evaporation from the water surface.', zh: '步驟 1 — 加入石蠟油層：關鍵步驟，防止水面直接蒸發。' },
              { en: 'Step 2 — Place entire setup on electronic balance: Record initial mass (g) and initial water volume (cm³).', zh: '步驟 2 — 整套裝置放於電子天平：記錄起始質量（g）及起始水量（cm³）。' },
              { en: 'Step 3 — Measure change over fixed time: Balance mass drop = water transpired; volume drop = water uptake.', zh: '步驟 3 — 量度固定時間變化：天平減重 = 蒸騰量；水量下降 = 吸水量。' }
            ],
            explainHead: ['Rate Formula', '速率公式'],
            explainEq: { en: 'Transpiration rate = Mass decreased / Time', zh: '蒸騰速率 = 質量減少 / 時間' }
          },
          draw: function (ctx, w, h, api) { drawSameWeight(ctx, w, h, api); }
        },
        {
          id: 'syringe-tool', label: 'Syringe Potometer 針筒蒸騰計', title: 'Syringe Potometer 針筒蒸騰計',
          kind: 'experiment', video: true, duration: 8, toolViews: true,
          hint: 'Uses a syringe with water instead of a reservoir tap to reset the air bubble · 用盛水針筒代替儲水器活門重設氣泡',
          items: [
            { id: 'full', en: 'Full Display', zh: '完整裝置' },
            { id: 'steps', en: 'How to Use (Steps)', zh: '使用步驟' }
          ],
          fullData: {
            observeHead: ['Apparatus Parts', '裝置結構'],
            observePoints: [
              { en: 'Syringe with water: Replaces the reservoir tap; pushing the plunger pushes the air bubble back down to 0.', zh: '盛水針筒：代替儲水器活門，推動活塞即可把氣泡推回 0 位。' },
              { en: 'Vertical graduated capillary tube: Standing in a beaker of water; air bubble rises as shoot absorbs water.', zh: '垂直刻度毛細管：插於盛水燒杯中，枝條吸水時氣泡向上移動。' },
              { en: 'Leafy shoot (Plant P / Q): Compares transpiration rates of different shoots under the same conditions.', zh: '帶葉枝條（植物 P / Q）：在相同條件下比較不同枝條的蒸騰速率。' }
            ],
            explainHead: ['Assumption & Formula', '假設與公式'],
            explainEq: { en: 'Water uptake (吸) = Water transpired (蒸)', zh: '吸水量（吸）= 蒸騰量（蒸）' },
            explainPoints: [
              { en: 'Transpiration rate = Distance moved by air bubble / Time.', zh: '蒸騰速率 = 氣泡移動距離 / 時間。' }
            ]
          },
          stepsData: {
            observeHead: ['Step-by-Step Procedure', '操作步驟'],
            observePoints: [
              { en: 'Step 1 — Fill tube & fit shoot under water: Prevent air bubbles blocking xylem vessels.', zh: '步驟 1 — 水中注水並接上枝條：防止氣泡堵塞木質導管。' },
              { en: 'Step 2 — Introduce air bubble & record time: Measure upward distance moved by the bubble in a fixed time.', zh: '步驟 2 — 引入氣泡並計時：量度固定時間內氣泡向上移動的距離。' },
              { en: 'Step 3 — Push syringe plunger to reset: Pushes water into the capillary tube to return the bubble for repeated trials.', zh: '步驟 3 — 推動針筒活塞重設：把水注入毛細管，使氣泡回到原位以便重複量度。' }
            ],
            explainHead: ['Rate Formula', '速率公式'],
            explainEq: { en: 'Rate = Distance moved / Time', zh: '速率 = 氣泡移動距離 / 時間' }
          },
          draw: function (ctx, w, h, api) { drawSyringeTool(ctx, w, h, api); }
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
    classroom: ['measure', 'factors', 'relationship', 'experiments']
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
    const quiet = currentTopic().id === 'factors' || (tg.kind === 'experiment' && !(tg.steps && tg.steps.length) && !tg.toolViews);
    const st3 = $('vessels3dStage');
    if (tg.is3d && window.VESSELS_3D) {
      canvas.style.display = 'none';
      const kind = tg.modelKind || ((act && (act.id === 'sieve' || act.id === 'phloem')) ? 'phloem' : 'xylem');
      if (!st3) {
        const d = document.createElement('div');
        d.id = 'vessels3dStage';
        d.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
        $('modelStage').appendChild(d);
        window.VESSELS_3D.init(d, kind);
      } else {
        st3.hidden = false;
        window.VESSELS_3D.loadKind(kind);
      }
      if (kind === 'root' && act && window.VESSELS_3D.highlightPart) {
        const want = act.id === 'phloem' ? 'root_phloem' : (act.id === 'xylem' ? 'root_xylem' : null);
        if (want && st3 && st3.dataset.lastFocus !== want) {
          st3.dataset.lastFocus = want;
          window.VESSELS_3D.highlightPart(want);
        }
      }
    } else {
      canvas.style.display = 'block';
      if (st3) st3.hidden = true;
      tg.draw(ctx, w, h, { focus: quiet ? null : (act && act.id), t: state.playT || 0, time: animTime, step: stepIndex(), playing: state.playing, item: act, tag: tg.id });
    }
  }

  function para(en, zh) {
    return '<p class="lesson">' + esc(en) + '</p><p class="zh">' + esc(zh) + '</p>';
  }
  function splitEq(str, isZh) {
    if (!str || str.indexOf('=') < 0) return { eqs: [], rest: str || '' };
    const sep = isZh ? '。' : '. ';
    const parts = str.split(sep).map(s => s.trim()).filter(Boolean);
    const eqs = [];
    const restParts = [];
    parts.forEach(p => {
      const clean = p.replace(/[。.]$/, '');
      if (clean.indexOf('=') < 0) {
        restParts.push(clean);
        return;
      }
      // If equation is inside parentheses in a longer prose sentence, extract only the equation!
      const parenRe = isZh ? /（([^）]*=[^）]*)）/ : /\(([^)]*=[^)]*)\)/;
      const pm = clean.match(parenRe);
      if (pm && clean.length > pm[0].length + 18) {
        eqs.push(pm[1].trim());
        const without = clean.replace(parenRe, '').replace(/\s+/g, ' ').trim();
        if (without) restParts.push(without);
      } else {
        eqs.push(clean);
      }
    });
    return {
      eqs: eqs,
      rest: restParts.join(isZh ? '。' : '. ') + (restParts.length ? (isZh ? '。' : '.') : '')
    };
  }
  function renderEqHtml(str) {
    if (!str) return '';
    // Match clean single-equation "LHS = Numerator / Denominator (optional note)"
    const m = str.match(/^([^=/]+)=\s*([^=/]+?)\s*\/\s*([^=（(]+?)(\s*[（(].*)?$/);
    if (!m) return '<span class="eq-line">' + esc(str) + '</span>';
    const lhs = m[1].trim();
    const num = m[2].trim();
    const den = m[3].trim();
    const tail = m[4] ? m[4].trim() : '';
    const isTime = /time|時間/i.test(den);
    return '<span class="eq-line"><span>' + esc(lhs) + ' =</span>' +
      '<span class="eq-frac"><span class="eq-num">' + esc(num) + '</span>' +
      '<span class="eq-den' + (isTime ? ' is-time' : '') + '">' + esc(den) + '</span></span>' +
      (tail ? '<span style="font-weight:500;font-size:0.88em;opacity:0.85;">' + esc(tail) + '</span>' : '') +
      '</span>';
  }
  function renderEqBoxes(eEqs, zEqs) {
    const count = Math.max(eEqs.length, zEqs.length);
    let out = '';
    for (let i = 0; i < count; i++) {
      const en = eEqs[i] || '';
      const zh = zEqs[i] || '';
      if (!en && !zh) continue;
      out += '<div class="eq-box">' + renderEqHtml(en || zh) + (en && zh ? '<span class="eq-zh">' + renderEqHtml(zh) + '</span>' : '') + '</div>';
    }
    return out;
  }
  function para(en, zh) {
    if (!en && !zh) return '';
    const e = splitEq(en, false);
    const z = splitEq(zh, true);
    let out = renderEqBoxes(e.eqs, z.eqs);
    if (e.rest || z.rest) {
      out += '<p class="lesson">' + esc(e.rest) + (z.rest ? '<span class="zh">' + esc(z.rest) + '</span>' : '') + '</p>';
    }
    return out;
  }
  function heading(en, zh) {
    return '<h3>' + esc(en) + ' <span>' + esc(zh) + '</span></h3>';
  }
  function boldLead(str, sep) {
    const s = esc(str);
    const i = s.indexOf(sep);
    if (i > 0 && i < 42) return '<strong>' + s.slice(0, i + 1) + '</strong>' + s.slice(i + 1);
    return s;
  }
  function bullets(rows) {
    return '<ul>' + rows.map(row => {
      const e = splitEq(row.en, false);
      const z = splitEq(row.zh, true);
      let inner = renderEqBoxes(e.eqs, z.eqs);
      if (e.rest) inner += boldLead(e.rest, ':');
      if (z.rest) inner += '<span class="zh">' + boldLead(z.rest, '：') + '</span>';
      return '<li>' + inner + '</li>';
    }).join('') + '</ul>';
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
  function structureGroupForTag(tagId) {
    if (tagId === 'root' || tagId === 'root-3d') return 'root';
    if (tagId === 'stem') return 'stem';
    if (tagId === 'leaf') return 'leaf';
    if (tagId === 'cells' || tagId === 'xylem-3d' || tagId === 'phloem-3d') return 'cells';
    return tagId;
  }

  function renderTags() {
    const topic = currentTopic();
    const tg = currentTag();
    $('modelTitle').textContent = tg.title || topic.title;
    if (PART === 'structure' && $('dimRow')) {
      const group = structureGroupForTag(tg.id);
      const is3d = !!tg.is3d;
      const groups = [
        { key: 'root', label: 'Root 根', has3d: true, tag2d: 'root', tag3d: 'root-3d' },
        { key: 'stem', label: 'Stem 莖', has3d: false, tag2d: 'stem' },
        { key: 'leaf', label: 'Leaf 葉', has3d: false, tag2d: 'leaf' },
        { key: 'cells', label: 'Vessel 導管', has3d: true, tag2d: 'cells', tag3d: 'xylem-3d' }
      ];
      $('tags').hidden = false;
      $('tags').innerHTML = groups.map(g =>
        '<button type="button" data-struct-group="' + g.key + '" aria-pressed="' + (g.key === group) + '">' + g.label + '</button>'
      ).join('');
      const curG = groups.find(g => g.key === group);
      const has3d = !!(curG && curG.has3d);
      if ($('dimHead')) $('dimHead').hidden = false;
      $('dimRow').hidden = false;
      $('dimRow').innerHTML =
        '<button type="button" data-dim="2d" aria-pressed="' + (!is3d) + '">2D 平面</button>' +
        '<button type="button" data-dim="3d" aria-pressed="' + (is3d) + '"' + (has3d ? '' : ' disabled style="opacity:0.4;cursor:not-allowed;" title="2D only"') + '>3D 立體</button>';
      return;
    }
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
    const factors = !!(tg.pair && tg.pair.length);
    const partPick = tg.kind === 'experiment' && !(tg.steps && tg.steps.length) && !factors && !tg.toolViews;
    const isVessel3d = PART === 'structure' && (tg.id === 'xylem-3d' || tg.id === 'phloem-3d');
    const showButtons = (items.length > 1 || isVessel3d) && !journey && !partPick;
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
    const hideVideo = !tg.video || (tg.toolViews && (!act || act.id === 'full'));
    $('videoBar').hidden = hideVideo;
    $('labelHead').hidden = !showButtons;
    $('labels').hidden = !showButtons;
    $('labelHead').textContent = tg.steps ? 'STEP · 步驟' : (tg.toolViews ? 'VIEW · 視圖' : (factors ? 'WHICH TEXT · 哪段文字' : (tg.kind === 'tissue' ? 'TISSUE · 組織' : 'PART · 部分')));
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
      if (isVessel3d) {
        const vesselTag = currentTopic().tags.find(t => t.id === 'cells');
        const vItems = vesselTag ? vesselTag.items : items;
        $('labels').innerHTML = vItems.map(item => {
          const on = (tg.id === 'xylem-3d' && item.id === 'vessel') || (tg.id === 'phloem-3d' && item.id === 'sieve');
          const phloem = on && item.id === 'sieve';
          return '<button type="button" data-id="' + item.id + '"' + (phloem ? ' class="is-phloem"' : '') + ' aria-pressed="' + on + '">' + item.en + ' ' + item.zh + '</button>';
        }).join('');
      } else {
        $('labels').innerHTML = items.map(item => {
          const on = act && item.id === act.id;
          const phloem = on && (item.id === 'phloem' || item.id === 'sieve');
          return '<button type="button" data-id="' + item.id + '"' + (typeof item.t === 'number' ? ' data-t="' + item.t + '"' : '') + (phloem ? ' class="is-phloem"' : '') + ' aria-pressed="' + on + '">' + item.en + ' ' + item.zh + '</button>';
        }).join('');
      }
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
      if (factors && act.id === 'notes-text') {
        body = heading('Assumption', '假設') + bullets([
          { en: 'Water uptake (吸) = Water transpired (蒸). The small amount of water used for photosynthesis, growth, and reactions is assumed negligible.', zh: '吸水量（吸）= 蒸騰量（蒸）。假設用於光合作用、生長及代謝反應的少量水分可忽略。' },
          { en: 'Transpiration rate = Distance moved by air bubble / Time (must account for TIME).', zh: '蒸騰速率 = 氣泡移動距離 / 時間（必須計算時間）。' }
        ]) + heading('Precautions / Specifies', '注意事項') + bullets([
          { en: 'Cut stem under water: prevent air bubbles from entering and blocking the xylem vessels.', zh: '水中切斷莖部：防止氣泡進入並堵塞木質導管。' },
          { en: 'Water reservoir (with tap): return the air bubble to its original location.', zh: '儲水器（連活門）：把氣泡送回原來位置以便重複量度。' },
          { en: 'Blot dry the leaves: prevent water droplets from blocking the stomata.', zh: '抹乾葉片：防止水滴堵塞氣孔。' },
          { en: 'Leave for 15 min: allow the rate of water uptake to acclimatize (適應).', zh: '靜置 15 分鐘：讓吸水速率適應新環境。' },
          { en: 'Oil film on water surface: prevent evaporation from affecting the measurement of water uptake.', zh: '水面加一層油膜：防止水面蒸發，避免影響吸水量的量度。' }
        ]);
      } else if (factors && act.id === 'lab-text') {
        body = (obs ? heading('Observation', '觀察') + para(obs.en, obs.zh) : '') +
          (tg.control ? heading('Controlled', '相同條件') + para(tg.control.en, tg.control.zh) : '') +
          (exp ? heading('Explanation', '解釋') + para(exp.en, exp.zh) : '');
      } else if (tg.toolViews && (act && act.id === 'full' ? tg.fullData : tg.stepsData)) {
        const vd = (act && act.id === 'steps' ? tg.stepsData : tg.fullData) || {};
        const oH = vd.observeHead || ['Apparatus Parts', '裝置結構'];
        const eH = vd.explainHead || ['Assumption & Formula', '假設與公式'];
        body = (vd.observePoints ? heading(oH[0], oH[1]) + bullets(vd.observePoints) : '') +
          (vd.explainEq ? heading(eH[0], eH[1]) + '<div class="eq-box">' + renderEqHtml(vd.explainEq.en) + '<span class="eq-zh">' + renderEqHtml(vd.explainEq.zh) + '</span></div>' : '') +
          (vd.explainPoints ? bullets(vd.explainPoints) : '');
      } else if (tg.observePoints || tg.explainPoints) {
        const oH = tg.observeHead || ['Key Trends', '主要趨勢'];
        const eH = tg.explainHead || ['Net Water Balance', '淨水平衡'];
        body = (tg.observePoints ? heading(oH[0], oH[1]) + bullets(tg.observePoints) : '') +
          (tg.explainEq ? heading(eH[0], eH[1]) + '<div class="eq-box">' + renderEqHtml(tg.explainEq.en) + '<span class="eq-zh">' + renderEqHtml(tg.explainEq.zh) + '</span></div>' : '') +
          (tg.explainPoints ? bullets(tg.explainPoints) : '');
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
    },
    vessel3d: {
      src: 'photos/xylem-sem-1.jpg',
      title: 'Xylem vessel (SEM) · 木質部導管顯微照片',
      gallery: [
        { src: 'photos/xylem-sem-1.jpg', caption: 'Xylem vessels cross-section (SEM) · 木質部導管橫切' },
        { src: 'photos/xylem-sem-2.jpg', caption: 'Xylem vessels with helical lignin thickenings · 螺旋加厚導管' },
        { src: 'photos/vascular-sem-3.jpg', caption: 'Vascular bundle · Orange = Phloem 韌皮部 · Pink = Xylem 木質部', labeledBundle: true }
      ],
      labels: [
        { en: 'Xylem vessel', zh: '木質部導管' },
        { en: 'Lignified wall', zh: '木質化細胞壁' },
        { en: 'Phloem (orange)', zh: '韌皮部（橙色）' }
      ],
      extra: [
        { en: 'In the third photo, the pink hollow tubes are xylem vessels and the orange tissue is phloem.', zh: '第三張照片中，粉紅色中空管是木質部導管，橙色部分是韌皮部。' }
      ]
    },
    sieve3d: {
      src: 'photos/vascular-sem-3.jpg',
      title: 'Phloem & Xylem (SEM) · 韌皮部與木質部顯微照片',
      gallery: [
        { src: 'photos/vascular-sem-3.jpg', caption: 'Vascular bundle · Orange = Phloem 韌皮部 · Pink = Xylem 木質部', labeledBundle: true }
      ],
      labels: [
        { en: 'Phloem (orange)', zh: '韌皮部（橙色）' },
        { en: 'Xylem (pink)', zh: '木質部（粉紅色）' }
      ],
      extra: [
        { en: 'Only the orange region is phloem; the pink hollow tubes beside it are xylem vessels.', zh: '只有橙色部分是韌皮部；旁邊粉紅色中空管是木質部導管。' }
      ]
    }
  };

  function photoSpec() {
    const tag = currentTag();
    if (!tag) return null;
    const act = activeItem();
    if (tag.is3d) {
      if (tag.modelKind === 'root') return PHOTOS.root;
      const isPhloem = tag.modelKind === 'phloem' || (act && (act.id === 'sieve' || act.id === 'phloem'));
      return isPhloem ? PHOTOS.sieve3d : PHOTOS.vessel3d;
    }
    if (tag.id === 'cells') return (act && act.id === 'sieve') ? PHOTOS.sieve : PHOTOS.vessel;
    return PHOTOS[tag.id] || null;
  }

  function bundleOverlaySvg(focusId) {
    const pHi = !focusId || focusId === 'phloem';
    const xHi = !focusId || focusId === 'xylem';
    return '<svg viewBox="0 0 1000 750" preserveAspectRatio="xMidYMid meet" ' +
      'style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">' +
      '<g opacity="' + (pHi ? '1' : '0.28') + '">' +
      '<line x1="650" y1="96" x2="622" y2="225" stroke="#ff9d2e" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="622" cy="225" r="10" fill="#ff9d2e" stroke="#fff" stroke-width="3"/>' +
      '<line x1="760" y1="96" x2="790" y2="400" stroke="#ff9d2e" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="790" cy="400" r="10" fill="#ff9d2e" stroke="#fff" stroke-width="3"/>' +
      '<rect x="515" y="28" width="365" height="68" rx="12" fill="rgba(180,75,10,0.94)" stroke="#ffd29d" stroke-width="3"/>' +
      '<text x="697" y="72" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="28" font-weight="700">Phloem 韌皮部 (Orange)</text>' +
      '</g>' +
      '<g opacity="' + (xHi ? '1' : '0.28') + '">' +
      '<line x1="415" y1="640" x2="380" y2="330" stroke="#f472b6" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="380" cy="330" r="10" fill="#ec4899" stroke="#fff" stroke-width="3"/>' +
      '<line x1="595" y1="640" x2="710" y2="440" stroke="#f472b6" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="710" cy="440" r="10" fill="#ec4899" stroke="#fff" stroke-width="3"/>' +
      '<rect x="300" y="640" width="380" height="68" rx="12" fill="rgba(170,35,95,0.94)" stroke="#fbcfe8" stroke-width="3"/>' +
      '<text x="490" y="684" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="28" font-weight="700">Xylem 木質部 (Pink)</text>' +
      '</g>' +
      '</svg>';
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
    if (spec.gallery && spec.gallery.length) {
      let activeIdx = 0;
      let focusId = null;

      function paintGallery() {
        const cur = spec.gallery[activeIdx];
        const tabs = spec.gallery.length > 1
          ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' +
          spec.gallery.map((g, i) =>
            '<button type="button" data-gidx="' + i + '" style="padding:5px 10px;border-radius:8px;font:600 12px/1.2 system-ui,sans-serif;cursor:pointer;' +
            (i === activeIdx
              ? 'background:#176eaa;color:#fff;border:1px solid #176eaa;'
              : 'background:#f1f5f9;color:#203b37;border:1px solid #cbd5e1;') +
            '">' + (i + 1) + '. ' + esc(g.caption.split(' · ')[0]) + '</button>'
          ).join('') + '</div>'
          : '';

        const filterBar = cur.labeledBundle
          ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">' +
          '<button type="button" data-pfocus="" style="padding:4px 10px;border-radius:999px;font:600 12px system-ui,sans-serif;cursor:pointer;' +
          (!focusId ? 'background:#1e293b;color:#fff;border:1px solid #1e293b;' : 'background:#fff;color:#334155;border:1px solid #cbd5e1;') +
          '">All 全部</button>' +
          '<button type="button" data-pfocus="phloem" style="padding:4px 10px;border-radius:999px;font:600 12px system-ui,sans-serif;cursor:pointer;' +
          (focusId === 'phloem' ? 'background:#c2410c;color:#fff;border:1px solid #c2410c;' : 'background:#fff7ed;color:#9a3412;border:1px solid #fdba74;') +
          '">Phloem 韌皮部 (Orange)</button>' +
          '<button type="button" data-pfocus="xylem" style="padding:4px 10px;border-radius:999px;font:600 12px system-ui,sans-serif;cursor:pointer;' +
          (focusId === 'xylem' ? 'background:#be185d;color:#fff;border:1px solid #be185d;' : 'background:#fdf2f8;color:#9d174d;border:1px solid #f9a8d4;') +
          '">Xylem 木質部 (Pink)</button>' +
          '</div>'
          : '';

        stage.innerHTML =
          '<div style="max-width:480px;margin:0 auto;">' +
          tabs +
          filterBar +
          '<div style="position:relative;width:100%;max-height:300px;background:#0f172a;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:center;">' +
          '<img src="' + cur.src + '" alt="' + esc(cur.caption) + '" style="max-width:100%;max-height:300px;width:auto;height:auto;display:block;object-fit:contain;">' +
          (cur.labeledBundle ? bundleOverlaySvg(focusId) : '') +
          '</div>' +
          '<p style="margin:8px 0 4px;font:600 12.5px/1.4 system-ui,sans-serif;color:#203b37;text-align:center;">' + esc(cur.caption) + '</p>' +
          (extra ? '<ul class="photo-extra" style="margin-top:8px;">' + extra + '</ul>' : '') +
          '</div>';

        stage.querySelectorAll('[data-gidx]').forEach(btn => {
          btn.onclick = () => { activeIdx = Number(btn.dataset.gidx); focusId = null; paintGallery(); };
        });
        stage.querySelectorAll('[data-pfocus]').forEach(btn => {
          btn.onclick = () => { focusId = btn.dataset.pfocus || null; paintGallery(); };
        });
      }
      paintGallery();
      return;
    }
    let focusLabelIdx = -1;
    const hasCoords = (spec.labels || []).some(l => l.x && l.y);

    function paintSingle() {
      const filterBar = (spec.labels || []).length
        ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">' +
        (hasCoords
          ? '<button type="button" data-lidx="-1" style="padding:4px 10px;border-radius:999px;font:600 12px system-ui,sans-serif;cursor:pointer;' +
          (focusLabelIdx < 0 ? 'background:#1e293b;color:#fff;border:1px solid #1e293b;' : 'background:#fff;color:#334155;border:1px solid #cbd5e1;') +
          '">All 全部</button>'
          : '') +
        (spec.labels || []).map((label, i) =>
          '<button type="button" data-lidx="' + i + '" style="padding:4px 10px;border-radius:999px;font:600 12px system-ui,sans-serif;cursor:pointer;' +
          (focusLabelIdx === i
            ? 'background:#176eaa;color:#fff;border:1px solid #176eaa;'
            : 'background:#f1f5f9;color:#203b37;border:1px solid #cbd5e1;') +
          '">' + esc(label.en) + ' ' + esc(label.zh) + '</button>'
        ).join('') +
        '</div>'
        : '';

      const pins = hasCoords
        ? (spec.labels || []).map((label, i) => {
          if (!label.x || !label.y) return '';
          const active = focusLabelIdx < 0 || focusLabelIdx === i;
          return '<div style="position:absolute;left:' + label.x + ';top:' + label.y + ';transform:translate(-50%,-50%);' +
            'opacity:' + (active ? '1' : '0.25') + ';pointer-events:none;transition:opacity 0.15s;">' +
            '<span style="display:inline-block;padding:2px 7px;border-radius:999px;background:' +
            (focusLabelIdx === i ? 'rgba(23,110,170,0.95)' : 'rgba(15,23,42,0.84)') +
            ';color:#fff;border:1.5px solid #fff;font:700 11px/1.2 system-ui,sans-serif;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.35);">' +
            esc(label.en) + ' ' + esc(label.zh) + '</span></div>';
        }).join('')
        : '';

      stage.innerHTML =
        '<div style="max-width:480px;margin:0 auto;">' +
        filterBar +
        '<div style="position:relative;width:100%;max-height:300px;background:#0f172a;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:center;">' +
        '<img src="' + spec.src + '" alt="' + esc(spec.title) + '" style="max-width:100%;max-height:300px;width:auto;height:auto;display:block;object-fit:contain;">' +
        pins +
        '</div>' +
        (extra ? '<ul class="photo-extra" style="margin-top:8px;">' + extra + '</ul>' : '') +
        '</div>';

      stage.querySelectorAll('[data-lidx]').forEach(btn => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.lidx);
          focusLabelIdx = (idx === focusLabelIdx && idx >= 0) ? -1 : idx;
          paintSingle();
        };
      });
    }
    paintSingle();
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
    const showGraph = !!currentTag().graph;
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
    const sbtn = e.target.closest('[data-struct-group]');
    if (sbtn) {
      const g = sbtn.dataset.structGroup;
      const tags = currentTopic().tags;
      const targetId = g; // default to 2D tag ('root', 'stem', 'leaf', 'vessel')
      const idx = tags.findIndex(t => t.id === targetId);
      if (idx >= 0) openAt(state.topic, idx);
      return;
    }
    const btn = e.target.closest('[data-tag]');
    if (btn) openAt(state.topic, Number(btn.dataset.tag));
  });
  if ($('dimRow')) {
    $('dimRow').addEventListener('click', e => {
      const btn = e.target.closest('[data-dim]');
      if (!btn || btn.disabled) return;
      const dim = btn.dataset.dim;
      const tg = currentTag();
      const group = structureGroupForTag(tg.id);
      const tags = currentTopic().tags;
      let targetId = tg.id;
      let keepLabel = null;
      if (group === 'root') {
        targetId = dim === '3d' ? 'root-3d' : 'root';
        keepLabel = state.label;
      } else if (group === 'cells') {
        if (dim === '3d') {
          targetId = (state.label === 'sieve' || tg.id === 'phloem-3d') ? 'phloem-3d' : 'xylem-3d';
        } else {
          targetId = 'cells';
          keepLabel = tg.id === 'phloem-3d' ? 'sieve' : 'vessel';
        }
      }
      const idx = tags.findIndex(t => t.id === targetId);
      if (idx >= 0) {
        openAt(state.topic, idx);
        if (keepLabel) {
          state.label = keepLabel;
          renderLabels();
          renderPhoto();
          paint();
        }
      }
    });
  }
  $('labels').addEventListener('click', e => {
    const btn = e.target.closest('[data-id]');
    if (!btn) return;
    const tg = currentTag();
    if (PART === 'structure' && (tg.id === 'xylem-3d' || tg.id === 'phloem-3d')) {
      const targetId = btn.dataset.id === 'sieve' ? 'phloem-3d' : 'xylem-3d';
      const idx = currentTopic().tags.findIndex(t => t.id === targetId);
      if (idx >= 0 && idx !== state.tag) {
        openAt(state.topic, idx);
        return;
      }
    }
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

/* Dynamic no-scroll auto-fit for text & table panels */
(function () {
  function fitPanels() {
    [['textPanel', 'lessonText'], ['tablePanel', 'tableText']].forEach(function (pair) {
      var p = document.getElementById(pair[0]);
      var inner = document.getElementById(pair[1]);
      if (!p || !inner || p.hidden || p.clientHeight < 60) return;
      inner.style.zoom = '';
      if (p.scrollHeight <= p.clientHeight + 1 && p.scrollWidth <= p.clientWidth + 1) return;
      var z = 0.96;
      while (z >= 0.45 && (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)) {
        inner.style.zoom = z.toFixed(2);
        z -= 0.04;
      }
    });
  }
  function scheduleFit() { fitPanels(); requestAnimationFrame(fitPanels); }
  window.addEventListener('resize', scheduleFit);
  window.addEventListener('load', scheduleFit);
  ['lessonText', 'tableText'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el && typeof MutationObserver !== 'undefined') {
      new MutationObserver(scheduleFit).observe(el, { childList: true, subtree: true, characterData: true });
    }
  });
  scheduleFit();
})();
