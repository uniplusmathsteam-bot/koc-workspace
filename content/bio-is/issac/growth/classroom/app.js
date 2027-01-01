(function () {
  'use strict';

  const BLUE = '#176eaa';
  const INK = '#203b37';
  const GREEN = '#245b50';
  const TEAL = '#1f6b5a';
  const GOLD = '#a67c1d';
  const RED = '#c04545';
  const PINK = '#c45c86';
  const FONT = 'Arial, "PingFang HK", "Microsoft JhengHei", sans-serif';

  const PATTERN = {
    en: 'The counts and the temperature curve are a teaching pattern on one scale, so the cases can be compared. They are not numbers copied from one real run.',
    zh: '這些數目和溫度曲線放在同一尺度上，用來比較。不是從某一次真實實驗抄下的數字。'
  };
  const SCHEMATIC = {
    en: 'The curves are schematic and drawn on one scale, so the shapes can be compared. They are not a record of one class.',
    zh: '曲線是示意，而且畫在同一尺度上，用來比較形狀。不是某一班的紀錄。'
  };

  let hots = [];
  let animTime = 0;
  let shownId = '';
  let textKey = '';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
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
  function disk(ctx, x, y, r, fill, stroke, width) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 1.5; ctx.stroke(); }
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
  function caption(ctx, w, str) {
    const size = fitSize(ctx, str, w - 16, 14, 11);
    text(ctx, str, w / 2, 16, { align: 'center', size: size, weight: '700', color: TEAL });
  }
  function fitSize(ctx, str, maxW, size, min) {
    let s = size;
    while (s > min) {
      ctx.font = '700 ' + s + 'px ' + FONT;
      if (ctx.measureText(str).width <= maxW) return s;
      s -= 1;
    }
    return min;
  }
  function pair(en, zh) { return { en: en, zh: zh }; }
  function item(spec) { return spec; }

  function seedling(ctx, x, ground, h, dry) {
    const stem = dry ? '#8a7044' : '#2f7a4e';
    const leaf = dry ? '#c4a36a' : '#7dba6a';
    ctx.strokeStyle = stem;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.quadraticCurveTo(x + 4, ground - h * 0.55, x, ground - h);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(x - h * 0.22, ground - h * 0.7, h * 0.2, h * 0.09, -0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + h * 0.24, ground - h * 0.58, h * 0.2, h * 0.09, 0.55, 0, Math.PI * 2);
    ctx.fill();
    if (dry) {
      ctx.strokeStyle = '#8a7044';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  function waterDrops(ctx, x, y) {
    for (let i = 0; i < 3; i++) {
      const dy = ((animTime * 28 + i * 14) % 32);
      disk(ctx, x - 14 + i * 14, y + dy, 3, 'rgba(126,182,224,0.9)', BLUE, 1);
    }
  }
  function oven(ctx, x, y, w, h, hotOn) {
    roundRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = '#f7f4ee';
    ctx.fill();
    ctx.strokeStyle = hotOn ? '#c45c2a' : '#8aa39c';
    ctx.lineWidth = hotOn ? 2.6 : 1.6;
    ctx.stroke();
    roundRect(ctx, x + 8, y + 26, w - 16, h - 40, 4);
    ctx.fillStyle = hotOn ? '#fff1df' : '#e7eee9';
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, '105°C', x + w / 2, y + 14, { align: 'center', size: 13, weight: '700', color: hotOn ? '#c45c2a' : TEAL });
  }
  function scale(ctx, x, y, reading, steady) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 16);
    ctx.lineTo(x + 26, y + 16);
    ctx.moveTo(x, y + 16);
    ctx.lineTo(x, y);
    ctx.moveTo(x - 20, y);
    ctx.lineTo(x + 20, y);
    ctx.stroke();
    text(ctx, reading, x, y + 32, { align: 'center', size: 13, weight: '700', color: steady ? TEAL : BLUE });
  }

  function drawMass(ctx, w, h, focus) {
    const gap = 12;
    const side = 10;
    const cw = (w - side * 2 - gap) / 2;
    const top = 10;
    const ch = h - 20;
    [
      { id: 'fresh', en: 'Fresh 鮮重', line: '水分會變', dry: false },
      { id: 'dry', en: 'Dry 乾重', line: '有機物', dry: true }
    ].forEach((card, i) => {
      const x = side + i * (cw + gap);
      const on = focus === card.id;
      roundRect(ctx, x, top, cw, ch, 12);
      ctx.fillStyle = on ? '#e8f4ff' : '#fff';
      ctx.fill();
      ctx.strokeStyle = on ? BLUE : '#d5e4dc';
      ctx.lineWidth = on ? 2.6 : 1.4;
      ctx.stroke();
      text(ctx, card.en, x + cw / 2, top + 20, { align: 'center', size: cw < 150 ? 13 : 15, weight: '700', color: on ? BLUE : INK });
      const ground = top + Math.min(ch * 0.62, ch - 58);
      ctx.fillStyle = card.dry ? '#e7d3a4' : '#d7ecda';
      ctx.fillRect(x + 14, ground, cw - 28, 8);
      seedling(ctx, x + cw / 2, ground, Math.min(72, ch * 0.36), card.dry);
      if (!card.dry) waterDrops(ctx, x + cw * 0.68, ground - 28);
      const lineSize = fitSize(ctx, card.line, cw - 16, 13, 10);
      text(ctx, card.line, x + cw / 2, top + ch - 18, { align: 'center', size: lineSize, weight: '700', color: TEAL });
      hot({ id: card.id, x: x, y: top, w: cw, h: ch });
    });
  }

  function methodStep(t) {
    return t < 0.25 ? 0 : t < 0.5 ? 1 : t < 0.75 ? 2 : 3;
  }
  function drawMethod(ctx, w, h, api) {
    const t = clamp(api.t || 0, 0, 1);
    const time = api.time || 0;
    const step = t < 0.22 ? 0 : t < 0.50 ? 1 : t < 0.72 ? 2 : 3;
    const titles = [
      '1 · Initial weighing  初次稱重',
      '2 · Oven drying at 105°C  105°C 烘箱加熱',
      '3 · Cool & weigh again  冷卻並再稱重',
      '4 · Repeat until constant mass  重複加熱稱重直至恆重'
    ];
    caption(ctx, w, titles[step]);

    const scaleX = w * 0.28;
    const ovenX = w * 0.72;
    const baseY = Math.max(150, h * 0.74);
    const inOvenY = baseY - 16; // sits cleanly inside the oven chamber square
    const onScaleY = baseY - 2;

    let sx = scaleX;
    let sy = onScaleY;
    let seedH = 44;
    let dry = t > 0.42;
    let hotOn = false;
    let reading = '3.8 g';
    let steady = false;

    if (t < 0.20) {
      reading = '3.8 g';
    } else if (t < 0.28) {
      const k = smooth((t - 0.20) / 0.08);
      sx = lerp(scaleX, ovenX, k);
      sy = lerp(onScaleY, inOvenY, k) - 18 * Math.sin(k * Math.PI);
      seedH = lerp(44, 36, k);
      reading = '---';
    } else if (t < 0.50) {
      sx = ovenX;
      sy = inOvenY;
      seedH = 36;
      hotOn = true;
      reading = '---';
    } else if (t < 0.58) {
      const k = smooth((t - 0.50) / 0.08);
      sx = lerp(ovenX, scaleX, k);
      sy = lerp(inOvenY, onScaleY, k) - 18 * Math.sin(k * Math.PI);
      seedH = lerp(36, 44, k);
      reading = '---';
    } else if (t < 0.72) {
      reading = '2.6 g';
    } else {
      // Step 4: repeat step 2-3 at 3x speed (2 quick cycles) to reach constant mass 2.1 g
      const u = (t - 0.72) / 0.28; // 0..1
      if (u < 0.82) {
        const cyc = (u / 0.82) * 2; // 2 fast cycles
        const f = cyc % 1;
        const cIdx = Math.floor(cyc);
        if (f < 0.20) {
          const k = smooth(f / 0.20);
          sx = lerp(scaleX, ovenX, k);
          sy = lerp(onScaleY, inOvenY, k) - 14 * Math.sin(k * Math.PI);
          seedH = lerp(44, 36, k);
          reading = '---';
        } else if (f < 0.55) {
          sx = ovenX;
          sy = inOvenY;
          seedH = 36;
          hotOn = true;
          reading = '---';
        } else if (f < 0.75) {
          const k = smooth((f - 0.55) / 0.20);
          sx = lerp(ovenX, scaleX, k);
          sy = lerp(inOvenY, onScaleY, k) - 14 * Math.sin(k * Math.PI);
          seedH = lerp(36, 44, k);
          reading = '---';
        } else {
          sx = scaleX;
          sy = onScaleY;
          reading = '2.1 g';
          steady = cIdx >= 1;
        }
      } else {
        sx = scaleX;
        sy = onScaleY;
        reading = '2.1 g';
        steady = true;
      }
    }

    scale(ctx, scaleX, baseY, reading, steady);
    oven(ctx, ovenX - 48, baseY - 96, 96, 96, hotOn);

    if (hotOn) {
      for (let i = 0; i < 4; i++) {
        const sp = (time * 1.4 + i * 0.25) % 1;
        disk(ctx, ovenX - 18 + i * 12, lerp(inOvenY - 12, baseY - 64, sp), 2.8, 'rgba(130,190,235,0.75)', BLUE, 0.8);
      }
    }

    seedling(ctx, sx, sy, seedH, dry);
    if (steady) {
      text(ctx, 'Constant mass 恆重', scaleX, baseY + 46, { align: 'center', size: 12, weight: '700', color: GREEN });
    }
  }

  function drawTubes(ctx, w, h, api) {
    const day = Math.round((api.t || 0) * 3);
    caption(ctx, w, 'Day ' + day + ' / 3    第 ' + day + ' / 3 天');
    const specs = [
      { id: 'all', en: 'Complete 齊全', temp: '25°C', dry: false, oil: false, radicle: true, count: '9 / 10' },
      { id: 'dry', en: 'No water 沒有水', temp: '25°C', dry: true, oil: false, radicle: false, count: '0 / 10' },
      { id: 'oil', en: 'No oxygen 沒有氧', temp: '25°C', dry: false, oil: true, radicle: false, count: '0 / 10' },
      { id: 'cold', en: 'Cold 低溫', temp: '4°C', dry: false, oil: false, radicle: false, count: '0 / 10' }
    ];
    const n = specs.length;
    const gap = 12;
    const side = 14;
    const tw = Math.min(120, (w - side * 2 - gap * (n - 1)) / n);
    const total = n * tw + (n - 1) * gap;
    const x0 = (w - total) / 2;
    const top = 36;
    const th = clamp(h - 112, 150, 230);
    specs.forEach((spec, i) => {
      const x = x0 + i * (tw + gap);
      const on = api.focus === spec.id;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, top + th - 14);
      ctx.quadraticCurveTo(x, top + th, x + 14, top + th);
      ctx.lineTo(x + tw - 14, top + th);
      ctx.quadraticCurveTo(x + tw, top + th, x + tw, top + th - 14);
      ctx.lineTo(x + tw, top);
      ctx.strokeStyle = on ? BLUE : '#8aa4b5';
      ctx.lineWidth = on ? 3 : 2;
      ctx.stroke();
      const cotY = top + th - 58;
      if (spec.oil) {
        const oilTop = Math.max(top + 30, cotY - 46);
        ctx.fillStyle = 'rgba(90,150,210,0.28)';
        ctx.fillRect(x + 3, oilTop + 8, tw - 6, cotY + 10 - (oilTop + 8));
        ctx.fillStyle = 'rgba(230,190,70,0.95)';
        ctx.fillRect(x + 3, oilTop, tw - 6, 8);
        const oilSize = fitSize(ctx, 'oil 油', tw - 8, 11, 9);
        text(ctx, 'oil 油', x + tw / 2, oilTop + 18, { align: 'center', size: oilSize, weight: '700', color: GOLD });
      }
      roundRect(ctx, x + 5, cotY, tw - 10, 26, 4);
      ctx.fillStyle = spec.dry ? '#f6f1e4' : '#d9c7a2';
      ctx.fill();
      const seedY = cotY + 8;
      for (let k = 0; k < 4; k++) {
        disk(ctx, x + tw * 0.32 + (k % 2) * tw * 0.34, seedY + Math.floor(k / 2) * 12, 4.2, '#6f8f45', '#3e5a28', 1);
      }
      if (spec.radicle && api.t > 0.28) {
        const len = clamp((api.t - 0.28) / 0.72, 0, 1) * Math.min(40, th * 0.32);
        const rx = x + tw * 0.48;
        ctx.strokeStyle = '#6b4f32';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(rx, seedY);
        ctx.quadraticCurveTo(rx + 6, seedY + len * 0.6, rx + 2, seedY + len);
        ctx.stroke();
      }
      text(ctx, spec.temp, x + tw / 2, top + 16, { align: 'center', size: fitSize(ctx, spec.temp, tw - 6, 13, 9), weight: '700', color: on ? BLUE : TEAL });
      const parts = spec.en.split(' ');
      const zh = parts.pop();
      const en = parts.join(' ');
      const enSize = fitSize(ctx, en, tw + 4, 12, 9);
      text(ctx, en, x + tw / 2, top + th + 14, { align: 'center', size: enSize, weight: '700', color: on ? BLUE : INK });
      text(ctx, zh, x + tw / 2, top + th + 30, { align: 'center', size: 12, weight: '700', color: on ? BLUE : TEAL });
      if (api.t > 0.82) text(ctx, spec.count, x + tw / 2, top + th + 46, { align: 'center', size: 12, weight: '700', color: INK });
      hot({ id: spec.id, x: x, y: top, w: tw, h: th });
    });
  }

  const TEMP_CURVE = [[0, 2], [5, 8], [10, 24], [15, 50], [20, 76], [25, 90], [30, 86], [35, 58], [40, 26], [45, 6], [50, 1]];
  function drawTemp(ctx, w, h, focus) {
    caption(ctx, w, 'Germination and heat (graph)  萌發與熱度（圖表）');
    const plot = { x: 58, y: 40, w: Math.max(80, w - 84), h: Math.max(80, h - 78) };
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
    text(ctx, 'Temperature °C  溫度', plot.x + plot.w / 2, h - 8, { align: 'center', size: 12, weight: '700', color: TEAL });
    ctx.beginPath();
    TEMP_CURVE.forEach((pt, i) => {
      const x = plot.x + (pt[0] / 50) * plot.w;
      const y = plot.y + plot.h - (pt[1] / 100) * plot.h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    [[5, 8, 't5'], [25, 90, 't25'], [45, 6, 't45']].forEach(pt => {
      const x = plot.x + (pt[0] / 50) * plot.w;
      const y = plot.y + plot.h - (pt[1] / 100) * plot.h;
      const on = focus === pt[2];
      disk(ctx, x, y, on ? 8 : 5.5, on ? BLUE : '#fff', on ? BLUE : TEAL, 2.4);
      if (on) text(ctx, pt[0] + '°C · ' + pt[1] + '%', x, y - 16, { align: 'center', size: 13, weight: '700', color: BLUE });
      hot({ id: pt[2], x: x - 16, y: y - 16, w: 32, h: 32 });
    });
  }

  function logistic(t) { return 1 / (1 + Math.exp(-10 * (t - 0.48))); }
  function annualY(u) {
    if (u <= 0.18) return 0.36 - 0.09 * smooth(u / 0.18);
    if (u <= 0.74) {
      const t = (u - 0.18) / 0.56;
      const s0 = logistic(0);
      const s1 = logistic(1);
      return 0.27 + 0.73 * ((logistic(t) - s0) / (s1 - s0));
    }
    return 1 - 0.42 * smooth((u - 0.74) / 0.26);
  }
  function annualId(t) {
    return t < 0.18 ? 'early' : t < 0.74 ? 'rise' : 'fall';
  }
  function drawAnnual(ctx, w, h, api) {
    const t = api.t || 0;
    const write = api.focus === 'write';
    const active = write ? 'write' : annualId(t);
    caption(ctx, w, 'Dry mass of an annual plant  一年生植物的乾質量');
    const plot = { x: 64, y: 40, w: Math.max(90, w - 90), h: Math.max(90, h - 78) };
    const bands = [
      { id: 'early', from: 0, to: 0.18, fill: 'rgba(192,69,69,0.13)', label: '1' },
      { id: 'rise', from: 0.18, to: 0.74, fill: 'rgba(36,91,80,0.10)', label: '2' },
      { id: 'fall', from: 0.74, to: 1, fill: 'rgba(198,161,90,0.20)', label: '3' }
    ];
    const yOf = v => plot.y + plot.h - v * plot.h;
    const xOf = u => plot.x + u * plot.w;
    bands.forEach(band => {
      const x = xOf(band.from);
      const bw = xOf(band.to) - x;
      ctx.fillStyle = band.id === active || write ? band.fill : 'rgba(255,255,255,0.2)';
      ctx.fillRect(x, plot.y, bw, plot.h);
      text(ctx, band.label, x + bw / 2, plot.y + 14, { align: 'center', size: 14, weight: '700', color: band.id === active || write ? INK : '#8aa39c' });
    });
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(plot.x, plot.y);
    ctx.lineTo(plot.x, plot.y + plot.h);
    ctx.lineTo(plot.x + plot.w, plot.y + plot.h);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const x = xOf(u);
      const y = yOf(annualY(u));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    function mark(u, color) {
      const x = xOf(u);
      const y = yOf(annualY(u));
      disk(ctx, x, y, 5.5, color, '#fff', 1.5);
      return { x: x, y: y };
    }
    if (write) {
      mark(0.08, RED);
      mark(0.46, GREEN);
      mark(0.9, GOLD);
    } else {
      const p = mark(t, BLUE);
      if (active === 'early') arrow(ctx, p.x + 16, p.y - 18, p.x + 16, p.y + 8, RED, 2, 7);
      if (active === 'rise') arrow(ctx, p.x + 14, p.y + 22, p.x + 14, p.y - 8, GREEN, 2, 7);
      if (active === 'fall') arrow(ctx, p.x - 16, p.y - 16, p.x - 16, p.y + 10, GOLD, 2, 7);
    }
    ctx.save();
    ctx.translate(16, plot.y + plot.h / 2);
    ctx.rotate(-Math.PI / 2);
    text(ctx, 'Dry mass 乾質量', 0, 0, { align: 'center', size: 12, weight: '700', color: TEAL });
    ctx.restore();
    text(ctx, 'Time 時間', plot.x + plot.w / 2, h - 10, { align: 'center', size: 12, weight: '700', color: TEAL });
    text(ctx, '萌發', xOf(0.09), plot.y + plot.h - 12, { align: 'center', size: 12, weight: '700', color: TEAL });
    text(ctx, '綠葉', xOf(0.46), plot.y + plot.h - 12, { align: 'center', size: 12, weight: '700', color: TEAL });
    text(ctx, '散播', xOf(0.87), plot.y + plot.h - 12, { align: 'center', size: 12, weight: '700', color: TEAL });
    hot({ id: 'plot', x: plot.x, y: plot.y, w: plot.w, h: plot.h });
  }


  // ---- 2D models that follow the graph (shared playhead with the Graph tag) ----
  function miniGraph(ctx, plot, series, t, xLabel) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    roundRect(ctx, plot.x - 6, plot.y - 6, plot.w + 12, plot.h + 22, 8);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(plot.x, plot.y);
    ctx.lineTo(plot.x, plot.y + plot.h);
    ctx.lineTo(plot.x + plot.w, plot.y + plot.h);
    ctx.stroke();
    series.forEach(sr => {
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const x = plot.x + u * plot.w;
        const y = plot.y + plot.h - sr.fn(u) * plot.h;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = sr.color;
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    const cx = plot.x + t * plot.w;
    ctx.strokeStyle = 'rgba(23,110,170,0.5)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, plot.y);
    ctx.lineTo(cx, plot.y + plot.h);
    ctx.stroke();
    ctx.setLineDash([]);
    series.forEach(sr => disk(ctx, cx, plot.y + plot.h - sr.fn(t) * plot.h, 4.5, sr.color, '#fff', 1.5));
    text(ctx, xLabel, plot.x + plot.w / 2, plot.y + plot.h + 10, { align: 'center', size: 10, weight: '700', color: TEAL });
    hot({ id: 'plot', x: plot.x, y: plot.y, w: plot.w, h: plot.h });
  }

  function leaf(ctx, x, y, len, ang, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
    ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }
  function mixColor(a, b, k) {
    const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16));
    const pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16));
    return 'rgb(' + pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(k, 0, 1)))).join(',') + ')';
  }


  function drawConditionGraphs(ctx, w, h) {
    const padX = 28, padR = 14, topY = 12, gap = 22;
    const gh = Math.max(58, (h - topY - gap * 2 - 18) / 3);
    const gw = Math.max(80, w - padX - padR);

    const specs = [
      {
        title: 'Water 水', xLabel: 'Water 水分', color: BLUE,
        pts: [[0, 0], [0.15, 0.12], [0.35, 0.55], [0.55, 0.90], [0.75, 0.88], [0.9, 0.45], [1, 0.15]],
        note: 'Optimal water; too much = waterlogged (less O₂) 適量水；過多缺氧'
      },
      {
        title: 'Heat 熱度', xLabel: 'Temperature 溫度 (°C)', color: RED,
        pts: [[0, 0.02], [0.1, 0.08], [0.3, 0.50], [0.5, 0.92], [0.65, 0.84], [0.85, 0.18], [1, 0.02]],
        note: 'Optimum ~25°C; too cold/hot = enzymes inactive 最適約 25°C'
      },
      {
        title: 'Oxygen 氧', xLabel: 'Oxygen 氧濃度', color: TEAL,
        pts: [[0, 0], [0.15, 0.25], [0.35, 0.65], [0.55, 0.88], [0.75, 0.92], [1, 0.92]],
        note: 'Rises then levels off (for respiration) 上升後趨平（供呼吸）'
      }
    ];

    specs.forEach((sp, i) => {
      const y0 = topY + i * (gh + gap);
      const yPlotTop = y0 + 26; // keep curve strictly below title & note
      const plotH = Math.max(24, gh - 26);

      text(ctx, sp.title, padX, y0 + 8, { size: 11, weight: '700', color: sp.color });
      text(ctx, sp.note, padX, y0 + 20, { size: fitSize(ctx, sp.note, gw, 9.5, 8), color: INK });

      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(padX, yPlotTop);
      ctx.lineTo(padX, y0 + gh);
      ctx.lineTo(padX + gw, y0 + gh);
      ctx.stroke();

      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      sp.pts.forEach((pt, idx) => {
        const x = padX + pt[0] * gw;
        const y = y0 + gh - pt[1] * (plotH - 4);
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      text(ctx, '%', padX - 6, yPlotTop + 6, { align: 'right', size: 9, color: TEAL });
      text(ctx, sp.xLabel, padX + gw, y0 + gh + 11, { align: 'right', size: 10, weight: '700', color: TEAL });
    });
  }

  function drawAnnualModel(ctx, w, h, api) {
    const t = clamp(api.t || 0, 0, 1);
    caption(ctx, w, 'Annual plant through its life  一年生植物的一生');
    const ground = h - 34;
    const top = 42;
    const maxH = Math.max(40, ground - top);
    const cx = w / 2;

    // Soil
    ctx.fillStyle = '#d9c7a2';
    ctx.fillRect(16, ground, w - 32, 14);
    ctx.fillStyle = '#b89c6c';
    ctx.fillRect(16, ground, w - 32, 3);

    const stage = annualId(t);
    const yellow = smooth((t - 0.74) / 0.22);

    // 1. Seed shrinks gradually as stored food is used (stays visible smoothly across t=0.18)
    const seedShrink = smooth(t / 0.30);
    const seedR = lerp(16, 4, seedShrink);
    if (seedShrink < 0.98) {
      ctx.fillStyle = '#c9a66b';
      ctx.beginPath();
      ctx.ellipse(cx, ground - 2, seedR * 1.3, seedR, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 2. Root grows down into the soil continuously
    const rootG = smooth(t / 0.25);
    ctx.strokeStyle = '#6b4f32';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, ground);
    ctx.lineTo(cx + 2, ground + 4 + rootG * 10);
    ctx.stroke();

    // 3. Stem emerges smoothly from the seed starting at t=0.06 and grows continuously
    const stemG = smooth((t - 0.06) / 0.62);
    if (stemG > 0.005) {
      const stemH = stemG * maxH * 0.92;
      const leafColor = mixColor('#4f9a45', '#c9a64a', yellow);
      ctx.strokeStyle = mixColor('#3f7a35', '#9a7a3a', yellow);
      ctx.lineWidth = lerp(2, 3.2, stemG);
      ctx.beginPath();
      ctx.moveTo(cx, ground);
      ctx.lineTo(cx, ground - stemH);
      ctx.stroke();

      // Leaves unfurl smoothly as the stem grows past t=0.16
      const leafG = smooth((t - 0.16) / 0.50);
      if (leafG > 0.01) {
        const pairs = Math.max(1, Math.round(1 + leafG * 5));
        const leafLen = clamp(maxH * 0.22, 14, 34) * smooth(leafG * 1.4);
        for (let i = 0; i < pairs; i++) {
          const y = ground - stemH * (0.18 + 0.72 * (i / Math.max(1, pairs)));
          const droop = yellow * 0.6;
          leaf(ctx, cx, y, leafLen, -0.35 + droop, leafColor);
          leaf(ctx, cx, y, leafLen, Math.PI + 0.35 - droop, leafColor);
        }
      }

      const tipY = ground - stemH;
      if (t > 0.58 && t < 0.8) {
        const f = smooth((t - 0.58) / 0.08);
        for (let k = 0; k < 5; k++) {
          const a = k / 5 * Math.PI * 2;
          disk(ctx, cx + Math.cos(a) * 6 * f, tipY + Math.sin(a) * 6 * f, 4.5 * f, '#f2c94c', '#d9a520', 1);
        }
        disk(ctx, cx, tipY, 3.5 * f, '#c07a2a', '#c07a2a', 1);
      }
      if (t >= 0.74) {
        const d = smooth((t - 0.76) / 0.22);
        disk(ctx, cx, tipY, 7 * (1 - d * 0.5), '#9a6a3a', '#6b4a2a', 1);
        for (let k = 0; k < 6; k++) {
          const sx = cx + (k - 2.5) * 22 * d + Math.sin(k * 2.1 + animTime) * 2;
          const sy = lerp(tipY, ground - 3, clamp(d * 1.2 - k * 0.04, 0, 1));
          if (d > 0.02) {
            disk(ctx, sx, sy, 3.2, '#8a5a2a', '#6b4a2a', 1);
            // Organic matter halo leaving with each seed/fruit
            disk(ctx, sx + 5, sy - 4, 2, '#e8c547', '#a67c1d', 0.8);
          }
        }

      }
    }

    const msg = stage === 'early'
      ? 'Food store used in respiration 貯存養料被呼吸作用消耗'
      : stage === 'rise'
      ? 'Photosynthesis faster than respiration 光合作用快於呼吸作用'
      : 'Fruits and seeds dispersed 果實和種子被散播';
    const col = stage === 'early' ? RED : stage === 'rise' ? GREEN : GOLD;
    text(ctx, msg, cx, top, { align: 'center', size: fitSize(ctx, msg, w - 24, 12, 9), weight: '700', color: col });

    const dm = annualY(t);
    text(ctx, 'Dry mass 乾質量 ≈ ' + Math.round(dm * 100) + '%', 20, h - 10, { size: 11, weight: '700', color: TEAL });
  }

  const HUMAN_AGE_MAX = 20;
  function humanId(t) {
    const age = t * HUMAN_AGE_MAX;
    return age < 10 ? 'child' : age < 16 ? 'puberty' : 'adult';
  }
  function overallHeight(age) {
    // 0..80 years: infancy rapid (0-3), childhood slow (3-13), adolescence rapid (13-18), adult steady (18-65), old stage slight decrease (65-80)
    if (age <= 3) return 50 + 42 * smooth(age / 3);
    if (age <= 13) return 92 + 44 * ((age - 3) / 10);
    if (age <= 18) return 136 + 38 * smooth((age - 13) / 5);
    if (age <= 65) return 174;
    return 174 - 12 * smooth((age - 65) / 15);
  }
  function sexRate(age, sex) {
    // Yearly growth rate (cm/year) matching textbook graph 3
    const base = 3.5 + 20 * Math.exp(-age / 1.4) + 2.2 * Math.exp(-Math.pow((age - 5) / 5, 2));
    const peak = sex === 'f'
      ? 3.8 * Math.exp(-Math.pow((age - 12.1) / 1.4, 2))
      : 5.2 * Math.exp(-Math.pow((age - 14.2) / 1.5, 2));
    const tail = age > 14 ? Math.max(0, 1 - (age - 14) / 4.5) : 1;
    return Math.max(0.5, (base * (age > 12 ? Math.max(0.25, 1 - (age - 12) / 8) : 1) + peak) * (age > 15 ? tail + 0.15 : 1));
  }

  function person(ctx, x, ground, height, age, sex, color, name, opts) {
    opts = opts || {};
    const stoop = age > 65 ? smooth((age - 65) / 15) * height * 0.04 : 0;
    const headFrac = lerp(0.24, 0.135, smooth(Math.min(age, 18) / 18));
    const headR = (height * headFrac) * 0.5;
    const headY = ground - height + headR + stoop;
    const neckY = headY + headR + height * 0.015;
    const torsoLen = height * 0.34;
    const hipY = neckY + torsoLen;
    const shoulderW = height * (sex === 'm' ? lerp(0.085, 0.105, smooth((age - 12) / 6)) : 0.085);
    const waistW = shoulderW * (sex === 'f' ? 0.72 : 0.82);
    const hipW = shoulderW * (sex === 'f' ? 0.98 : 0.84);
    const armW = Math.max(3, height * 0.028);
    const legW = Math.max(3.5, height * 0.036);

    ctx.save();
    // Legs (rounded)
    ctx.strokeStyle = color;
    ctx.lineWidth = legW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - hipW * 0.48, hipY - 2);
    ctx.lineTo(x - hipW * 0.52, ground - legW * 0.5);
    ctx.moveTo(x + hipW * 0.48, hipY - 2);
    ctx.lineTo(x + hipW * 0.52, ground - legW * 0.5);
    ctx.stroke();

    // Smooth curved torso
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - shoulderW, neckY);
    ctx.quadraticCurveTo(x, neckY - 3, x + shoulderW, neckY);
    ctx.quadraticCurveTo(x + waistW, (neckY + hipY) * 0.52, x + hipW, hipY);
    ctx.lineTo(x - hipW, hipY);
    ctx.quadraticCurveTo(x - waistW, (neckY + hipY) * 0.52, x - shoulderW, neckY);
    ctx.closePath();
    ctx.fill();

    // Arms (relaxed slightly away from body)
    ctx.lineWidth = armW;
    ctx.beginPath();
    ctx.moveTo(x - shoulderW, neckY + 3);
    ctx.quadraticCurveTo(x - shoulderW - height * 0.035, (neckY + hipY) * 0.55, x - shoulderW - height * 0.02, hipY + height * 0.05);
    ctx.moveTo(x + shoulderW, neckY + 3);
    ctx.quadraticCurveTo(x + shoulderW + height * 0.035, (neckY + hipY) * 0.55, x + shoulderW + height * 0.02, hipY + height * 0.05);
    ctx.stroke();

    // Neck + Head
    ctx.fillStyle = '#f1d3b5';
    ctx.fillRect(x - headR * 0.28, headY + headR * 0.7, headR * 0.56, headR * 0.45);
    disk(ctx, x, headY, headR, opts.headHi ? '#9fd4f5' : '#f1d3b5', opts.headHi ? BLUE : '#b98a62', opts.headHi ? 2.4 : 1.4);

    // Optional reproductive & secondary sexual traits for Body parts mode
    if (opts.reproR > 0) {
      const pub = smooth((age - 11) / 6);
      const hi = sex === 'f' ? 'rgba(235,120,165,0.9)' : 'rgba(90,165,235,0.9)';
      // Pelvic reproductive organs
      disk(ctx, x, hipY + (opts.reproDy || 0), opts.reproR, hi, '#fff', 1.4);
      if (pub > 0.05) {
        if (sex === 'f') {
          // Breasts & wider hips
          const br = 2 + 4.5 * pub;
          disk(ctx, x - shoulderW * 0.42, neckY + torsoLen * 0.32, br, hi, '#fff', 1);
          disk(ctx, x + shoulderW * 0.42, neckY + torsoLen * 0.32, br, hi, '#fff', 1);
        } else {
          // Broader shoulders, Adam's apple (larynx), and facial hair
          disk(ctx, x, headY + headR + 2, 1.8 + 2 * pub, hi, '#fff', 1);
          ctx.strokeStyle = 'rgba(70,60,50,' + (0.55 * pub).toFixed(2) + ')';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(x, headY + headR * 0.15, headR * 0.72, 0.35, Math.PI - 0.35);
          ctx.stroke();
          disk(ctx, x - shoulderW * 0.85, neckY + 2, 2 + 2.5 * pub, hi, '#fff', 1);
          disk(ctx, x + shoulderW * 0.85, neckY + 2, 2 + 2.5 * pub, hi, '#fff', 1);
        }
      }
    }
    ctx.restore();

    if (name) text(ctx, name, x, ground + 14, { align: 'center', size: 12, weight: '700', color: color });
  }

  function drawHumanModel(ctx, w, h, api) {
    const t = clamp(api.t || 0, 0, 1);
    const tagId = currentTag() ? currentTag().id : 'overall';
    const ground = h - 30;
    const top = 56;
    const availH = Math.max(50, ground - top);

    // Height ruler lines
    ctx.strokeStyle = '#e3eee8';
    ctx.lineWidth = 1;
    for (let v = 0; v <= 1; v += 0.25) {
      const y = ground - v * availH;
      ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(w - 16, y); ctx.stroke();
    }

    if (tagId === 'overall') {
      const age = t * 80;
      caption(ctx, w, 'Overall growth  整體生長 · age 年齡 ' + Math.round(age));
      const ht = overallHeight(age) / 180 * availH;
      person(ctx, w * 0.5, ground, ht, age, 'm', TEAL, 'Human 人類');
      const stage = age < 3 ? 'Infancy: rapid growth 嬰兒期：快速生長'
        : age < 13 ? 'Childhood: slow growth 兒童期：緩慢生長'
        : age < 18 ? 'Adolescence: rapid growth 青春期：快速生長'
        : age < 65 ? 'Adulthood: steady 成年期：保持平穩'
        : 'Old stage: slight decrease 老年期：負生長';
      text(ctx, stage, w / 2, top - 10, { align: 'center', size: fitSize(ctx, stage, w - 20, 11, 9), weight: '700', color: INK });
    } else if (tagId === 'sexes') {
      const age = t * 18;
      caption(ctx, w, 'Girls vs. Boys  女與男 · age 年齡 ' + age.toFixed(1));
      const scaleH = availH / 132;
      // Wide spacing so Female and Male NEVER overlap
      person(ctx, w * 0.26, ground, sexHeight(age, 'f') * scaleH, age, 'f', PINK, 'Girls 女');
      person(ctx, w * 0.74, ground, sexHeight(age, 'm') * scaleH, age, 'm', BLUE, 'Boys 男');
      const msg = age < 10 ? 'Similar growth rate 生長速率相若'
        : age < 13.5 ? 'Girls enter puberty earlier 女性較早進入青春期'
        : 'Boys spurt later & overtake 男性較遲突增並超越';
      text(ctx, msg, w / 2, top - 10, { align: 'center', size: fitSize(ctx, msg, w - 20, 11, 9), weight: '700', color: INK });
    } else {
      const age = t * 20;
      caption(ctx, w, 'Body parts  身體部位 · age 年齡 ' + age.toFixed(1));
      const htF = (0.35 + 0.60 * bodySize(age)) * availH;
      const htM = (0.35 + 0.65 * bodySize(age)) * availH;
      const rSize = 2.5 + 9 * reproSize(age);
      person(ctx, w * 0.26, ground, htF, age, 'f', PINK, 'Female 女', { headHi: age < 6, reproR: rSize, reproDy: -8 });
      person(ctx, w * 0.74, ground, htM, age, 'm', BLUE, 'Male 男', { headHi: age < 6, reproR: rSize, reproDy: 2 });
      const msg = age < 6 ? 'Brain / head grows fastest early 腦和頭早年生長最快'
        : age < 13 ? 'Whole body grows steadily 全身穩定生長'
        : 'Reproductive organs grow rapidly at puberty 生殖器官於青春期急增';
      text(ctx, msg, w / 2, top - 10, { align: 'center', size: fitSize(ctx, msg, w - 20, 11, 9), weight: '700', color: INK });
    }
  }

  function headSize(age) { return 0.58 + 0.40 * (1 - Math.exp(-age / 2.2)); }
  function bodySize(age) { return 0.2 + 0.78 / (1 + Math.exp(-(age - 13) / 2.3)); }
  function reproSize(age) { return 0.08 + 0.9 / (1 + Math.exp(-(age - 14.2) / 1.15)); }
  function sexHeight(age, sex) {
    if (sex === 'f') return 50 + 62 / (1 + Math.exp(-(age - 11) / 1.7));
    return 52 + 74 / (1 + Math.exp(-(age - 14) / 1.8));
  }

  function axes(ctx, plot, yTitle, xTitle, yTicks, xTicks, xMax) {
    ctx.strokeStyle = '#e3eee8';
    ctx.lineWidth = 1;
    yTicks.forEach(tick => {
      const y = plot.y + plot.h - tick.v * plot.h;
      ctx.beginPath();
      ctx.moveTo(plot.x, y);
      ctx.lineTo(plot.x + plot.w, y);
      ctx.stroke();
      text(ctx, tick.label, plot.x - 8, y, { align: 'right', size: 11, color: TEAL });
    });
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(plot.x, plot.y);
    ctx.lineTo(plot.x, plot.y + plot.h);
    ctx.lineTo(plot.x + plot.w, plot.y + plot.h);
    ctx.stroke();
    xTicks.forEach(age => {
      const x = plot.x + (age / xMax) * plot.w;
      text(ctx, String(age), x, plot.y + plot.h + 14, { align: 'center', size: 11, color: TEAL });
    });
    if (yTitle) text(ctx, yTitle, plot.x + 8, plot.y + 14, { size: 12, weight: '700', color: TEAL });
    text(ctx, xTitle, plot.x + plot.w / 2, plot.y + plot.h + 30, { align: 'center', size: 12, weight: '700', color: TEAL });
  }
  function strokeSeries(ctx, plot, xMax, fn, color, width) {
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const age = (i / 80) * xMax;
      const x = plot.x + (age / xMax) * plot.w;
      const y = plot.y + plot.h - fn(age) * plot.h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function keyRow(ctx, width, entries, y, focus) {
    ctx.font = '700 13px ' + FONT;
    const widths = entries.map(entry => ctx.measureText(entry.label).width + 22);
    const total = widths.reduce((sum, w) => sum + w, 0) + (entries.length - 1) * 12;
    let x = Math.max(12, (width - total) / 2);
    entries.forEach((entry, i) => {
      const on = focus === entry.id;
      disk(ctx, x + 6, y, 5, entry.color, entry.color, 1);
      text(ctx, entry.label, x + 16, y, { size: 13, weight: '700', color: on ? BLUE : INK });
      hot({ id: entry.id, x: x, y: y - 12, w: widths[i], h: 24 });
      x += widths[i] + 12;
    });
  }

  function ageLine(ctx, plot, xMax) {
    if (!model2dShown()) return;
    const age = (state.playT || 0) * HUMAN_AGE_MAX;
    if (age > xMax) return;
    const x = plot.x + (age / xMax) * plot.w;
    ctx.strokeStyle = 'rgba(23,110,170,0.65)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x, plot.y);
    ctx.lineTo(x, plot.y + plot.h);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, age.toFixed(1), x, plot.y - 6, { align: 'center', size: 11, weight: '700', color: BLUE });
  }
  function drawOverallHuman(ctx, w, h, focus) {
    caption(ctx, w, 'Growth curve of humans  人類生長曲線');
    const plot = { x: 46, y: 34, w: Math.max(80, w - 62), h: Math.max(70, h - 108) };
    axes(ctx, plot, '', 'Age 年齡 (year)', [
      { v: 0, label: '0' },
      { v: 1, label: 'max' }
    ], [0, 18, 40, 65, 80], 80);
    strokeSeries(ctx, plot, 80, age => (overallHeight(age) - 45) / 135, GREEN, 2.8);
    ctx.save(); ctx.translate(14, plot.y + plot.h / 2); ctx.rotate(-Math.PI / 2); text(ctx, 'Height 身高', 0, 0, { align: 'center', size: 11, weight: '700', color: TEAL }); ctx.restore();
    if (model2dShown()) {
      const age = (state.playT || 0) * 80;
      const x = plot.x + (age / 80) * plot.w;
      const y = plot.y + plot.h - ((overallHeight(age) - 45) / 135) * plot.h;
      ctx.strokeStyle = 'rgba(23,110,170,0.65)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(x, plot.y); ctx.lineTo(x, plot.y + plot.h); ctx.stroke();
      ctx.setLineDash([]);
      disk(ctx, x, y, 4.5, BLUE, '#fff', 1.5);
    }
  }
  function drawParts(ctx, w, h, focus) {
    caption(ctx, w, 'Body parts  身體不同部位');
    const plot = { x: 48, y: 32, w: Math.max(80, w - 64), h: Math.max(70, h - 108) };
    axes(ctx, plot, '', 'Age 年齡', [
      { v: 0, label: '0' },
      { v: 0.5, label: '½' },
      { v: 1, label: 'adult' }
    ], [0, 5, 10, 15, 20], 20);
    const series = [
      { id: 'head', color: BLUE, fn: headSize },
      { id: 'body', color: GREEN, fn: bodySize },
      { id: 'repro', color: PINK, fn: reproSize }
    ];
    series.forEach(s => strokeSeries(ctx, plot, 20, age => s.fn(age), s.color, focus === s.id ? 3.6 : 2));
    ageLine(ctx, plot, 20);
    if (model2dShown()) series.forEach(s => { const a = (state.playT || 0) * HUMAN_AGE_MAX; disk(ctx, plot.x + a / 20 * plot.w, plot.y + plot.h - s.fn(a) * plot.h, 4.5, s.color, '#fff', 1.5); });
    keyRow(ctx, w, [
      { id: 'head', label: 'Head 頭', color: BLUE },
      { id: 'body', label: 'Body 全身', color: GREEN },
      { id: 'repro', label: 'Reproductive 生殖', color: PINK }
    ], h - 12, focus);
  }
  function drawSexes(ctx, w, h, focus) {
    caption(ctx, w, 'Growth rate of boys and girls  男女生長速率');
    const plot = { x: 48, y: 34, w: Math.max(80, w - 64), h: Math.max(70, h - 108) };
    axes(ctx, plot, 'cm/yr', 'Age 年齡 (year)', [
      { v: 0, label: '0' },
      { v: 0.5, label: '12' },
      { v: 1, label: '24' }
    ], [0, 4, 8, 12, 16, 18], 18);
    const norm = (age, sex) => clamp(sexRate(age, sex) / 24, 0, 1);
    [
      { id: 'female', color: PINK, sex: 'f' },
      { id: 'male', color: BLUE, sex: 'm' }
    ].forEach(sr => strokeSeries(ctx, plot, 18, age => norm(age, sr.sex), sr.color, focus === sr.id ? 3.6 : 2.2));
    ageLine(ctx, plot, 18);
    if (model2dShown()) {
      const a = (state.playT || 0) * 18;
      ['f', 'm'].forEach(sx => disk(ctx, plot.x + a / 18 * plot.w, plot.y + plot.h - norm(a, sx) * plot.h, 4.5, sx === 'f' ? PINK : BLUE, '#fff', 1.5));
    }
    keyRow(ctx, w, [
      { id: 'female', label: 'Girls 女', color: PINK },
      { id: 'male', label: 'Boys 男', color: BLUE }
    ], h - 12, focus);
  }

  const MASS_ITEMS = [
    item({
      id: 'fresh', en: 'Fresh mass', zh: '鮮重',
      fn: 'Fresh mass is quick to measure and keeps the organism alive, but water content fluctuates so it is less accurate.',
      fnZh: '鮮重量度快速且不殺死生物，但含水量會波動，因此較不準確。',
      rows: [
        pair('Advantage:', '優點：'),
        pair('   Quick and easy to measure.', '   量度快速簡便。'),
        pair('   The organism is not killed.', '   不用殺死生物。'),
        pair('   The same individual can be measured repeatedly.', '   可重複量度同一個體。'),
        pair('Disadvantage:', '缺點：'),
        pair('   Reading includes water.', '   讀數包含水分。'),
        pair('   Water content fluctuates, so it does not accurately reflect organic matter.', '   含水量會波動，不能準確反映有機物含量。')
      ]
    }),
    item({
      id: 'dry', en: 'Dry mass', zh: '乾重',
      fn: 'Dry mass measures only organic matter (more accurate), but the organism is killed and cannot be followed over time.',
      fnZh: '乾重只量度有機物（較準確），但生物會被殺死，不能長期追蹤同一個體。',
      rows: [
        pair('Advantage:', '優點：'),
        pair('   Measures organic matter only.', '   只量度有機物。'),
        pair('   Unaffected by water content, so it is an accurate measure of growth.', '   不受含水量影響，能準確反映生長。'),
        pair('Disadvantage:', '缺點：'),
        pair('   The organism is killed.', '   生物會被殺死。'),
        pair('   Time-consuming to dry to constant mass.', '   烘至恆重較費時。'),
        pair('   The same individual cannot be measured again.', '   不能再次量度同一個體。')
      ]
    })
  ];
  const METHOD_ITEMS = [
    item({
      id: 'dead', t: 0.08, en: '1 · Initial weighing', zh: '初次稱重',
      fn: 'Weigh the fresh/killed sample (e.g. seedlings) before drying to record its initial mass.',
      fnZh: '把樣本（例如幼苗）在烘乾前先稱重，記錄初始質量。'
    }),
    item({
      id: 'oven', t: 0.36, en: '2 · Oven drying at 105°C', zh: '105°C 烘箱加熱',
      fn: 'Heat the sample in an oven at 105°C to evaporate all water without burning organic matter.',
      fnZh: '把樣本放進 105°C 烘箱加熱，使水分蒸發，同時避免燒焦有機物。'
    }),
    item({
      id: 'weigh', t: 0.6, en: '3 · Cool & weigh again', zh: '冷卻並再稱重',
      fn: 'Cool the sample in a desiccator (to prevent moisture absorption) and weigh it again. Mass drops as water leaves.',
      fnZh: '在乾燥器中冷卻（防止吸收空氣中的水分），然後再次稱重。隨著水分流失，質量下降。'
    }),
    item({
      id: 'constant', t: 0.88, en: '4 · Constant mass', zh: '達到恆重',
      fn: 'Repeat heating, cooling, and weighing until two consecutive readings are identical (constant mass). All water is now removed.',
      fnZh: '重複加熱、冷卻和稱重，直到連續兩次讀數相同（恆重），表示水分已完全除去。'
    })
  ];
  function methodRegion(t) {
    const idx = t < 0.22 ? 0 : t < 0.52 ? 1 : t < 0.78 ? 2 : 3;
    return METHOD_ITEMS[idx] || METHOD_ITEMS[0];
  }
  const TUBE_ITEMS = [
    item({
      id: 'all', en: 'Complete', zh: '齊全',
      fn: 'This tube has water, oxygen, and a temperature of 25°C. A radicle appears. Water activates enzymes and moves food to the embryo. Oxygen is used in aerobic respiration, which releases energy for growth. 25°C is a suitable temperature, so the enzymes work.',
      fnZh: '這管有水、有氧，溫度是 25°C。胚根長出。水活化酶，並把養料運到胚。氧用於需氧呼吸，釋放能量供生長。25°C 是合適溫度，酶能夠工作。'
    }),
    item({
      id: 'dry', en: 'No water', zh: '沒有水',
      fn: 'This tube has oxygen and a suitable temperature. The cotton wool is dry. No radicle appears. Without water the enzymes are not activated, and food is not carried to the embryo.',
      fnZh: '這管有氧，溫度合適，但棉花是乾的。沒有胚根長出。沒有水，酶不被活化，養料也不能運到胚。',
      rows: [
        pair('This tube has oxygen and a suitable temperature. The cotton wool is dry.', '這管有氧，溫度合適，但棉花是乾的。'),
        pair('No radicle appears.', '沒有胚根長出。'),
        pair('Without water the enzymes are not activated, and food is not carried to the embryo.', '沒有水，酶不被活化，養料也不能運到胚。')
      ]
    }),
    item({
      id: 'oil', en: 'No oxygen', zh: '沒有氧',
      fn: 'The seeds sit in water that was boiled and then cooled, with a layer of oil on the surface. The tube has water and a suitable temperature, and no oxygen. No radicle appears. Without oxygen the seed cannot use aerobic respiration to release energy for growth.',
      fnZh: '種子浸在煮沸後冷卻的水中，水面有一層油。這管有水，溫度合適，但沒有氧。沒有胚根長出。沒有氧，種子不能以需氧呼吸釋放能量供生長。'
    }),
    item({
      id: 'cold', en: 'Cold', zh: '低溫',
      fn: 'This tube has water and oxygen, and it is kept at 4°C. No radicle appears. The temperature is too low, so the enzymes work very slowly.',
      fnZh: '這管有水和氧，但保持在 4°C。沒有胚根長出。溫度太低，酶活動很慢。'
    })
  ];
  const TEMP_ITEMS = [
    item({
      id: 't5', t: 0.1, en: '5°C', zh: '低溫',
      fn: 'At 5°C the curve reads about 8% germination. The temperature is low, so the enzymes work very slowly.',
      fnZh: '5°C 時，曲線約為 8% 萌發。溫度低，酶活動很慢。'
    }),
    item({
      id: 't25', t: 0.5, en: '25°C', zh: '合適溫度',
      fn: 'At 25°C the curve reads about 90% germination. This is a suitable temperature, so the percentage is highest.',
      fnZh: '25°C 時，曲線約為 90% 萌發。這是合適溫度，所以百分率最高。'
    }),
    item({
      id: 't45', t: 0.9, en: '45°C', zh: '過高',
      fn: 'At 45°C the curve reads about 6% germination. The temperature is too high for the enzymes, so the percentage falls.',
      fnZh: '45°C 時，曲線約為 6% 萌發。溫度過高，酶不能正常工作，百分率下降。'
    })
  ];

  const ANNUAL_ITEMS = [
    item({
      id: 'early', t: 0.08, en: '1 · Early germination', zh: '萌發初期',
      fn: 'At the early stage of seed germination there is a net decrease of dry mass. Insoluble food such as starch is hydrolyzed into simple sugars, and those sugars are broken down in respiration to release energy for growth.',
      fnZh: '種子萌發初期，乾質量淨減少。澱粉等不溶性養料被水解成單糖，這些單糖在呼吸作用中分解，釋放能量供生長。',
      rows: [
        pair('Net decrease of dry mass.', '乾質量淨減少。'),
        pair('Starch is hydrolyzed into simple sugars.', '澱粉被水解成單糖。'),
        pair('The sugars are respired, and the energy is used for growth.', '單糖用於呼吸，能量供生長使用。')
      ]
    }),
    item({
      id: 'rise', t: 0.46, en: '2 · Green leaves', zh: '綠葉長出',
      fn: 'Dry mass then shows a net increase. As green leaves develop, the plant makes food by photosynthesis. When the rate of photosynthesis is higher than the rate of respiration, there is a net gain of food and organic matter.',
      fnZh: '接著乾質量淨增加。綠葉發育後，植物以光合作用製造養料。當光合作用速率高於呼吸作用速率，養料和有機物就有淨增益。',
      rows: [
        pair('Green leaves develop, so the plant can photosynthesize.', '綠葉發育，植物可以進行光合作用。'),
        pair('Photosynthesis is faster than respiration.', '光合作用快於呼吸作用。'),
        pair('Net gain of food and organic matter, so dry mass increases.', '養料和有機物淨增加，乾質量上升。')
      ]
    }),
    item({
      id: 'fall', t: 0.88, en: '3 · Dispersal', zh: '散播',
      fn: 'There is a net decrease of dry mass when fruits and seeds are dispersed. They leave the plant and take organic matter with them.',
      fnZh: '果實和種子散播時，乾質量淨減少。它們離開植株，把有機物帶走。',
      rows: [
        pair('Fruits and seeds are dispersed.', '果實和種子被散播。'),
        pair('Organic matter leaves with them.', '有機物隨它們離開。'),
        pair('The dry mass of the plant falls.', '植株的乾質量下降。')
      ]
    })
  ];
  const ANNUAL_WRITE = item({
    id: 'write', t: 0.88, en: 'How to write', zh: '寫法',
    fn: 'Three sentences, in this order.',
    fnZh: '按這個順序寫三句。',
    rows: [
      pair('1. Early germination: net decrease of dry mass, because stored food such as starch is hydrolyzed into simple sugars and respired to release energy for growth.', '1. 萌發初期：乾質量淨減少，因為澱粉等貯存養料被水解成單糖，並經呼吸作用釋放能量供生長。'),
      pair('2. After green leaves develop: net increase of dry mass, because photosynthesis is faster than respiration, so there is a net gain of food and organic matter.', '2. 綠葉發育後：乾質量淨增加，因為光合作用快於呼吸作用，養料和有機物有淨增益。'),
      pair('3. Later: net decrease of dry mass, because fruits and seeds are dispersed.', '3. 其後：乾質量淨減少，因為果實和種子被散播。')
    ]
  });
  function annualRegion(t) {
    return ANNUAL_ITEMS.find(row => row.id === annualId(t));
  }


  const HUMAN_MODEL_ITEMS = [
    item({
      id: 'child', t: 0.2, en: 'Childhood', zh: '兒童期',
      fn: 'Height increases steadily. The head is large compared with the body, because the head and brain grow fastest in the early years.',
      fnZh: '身高穩定增加。頭部相對身體較大，因為頭部和腦在早年生長最快。',
      rows: [
        pair('Steady growth in height.', '身高穩定增加。'),
        pair('The head is large compared with the body.', '頭部相對身體較大。')
      ]
    }),
    item({
      id: 'puberty', t: 0.62, en: 'Puberty', zh: '青春期',
      fn: 'A rapid growth spurt. The female spurt starts earlier, so girls are taller for a while. The male spurt starts later, lasts longer, and the male overtakes the female.',
      fnZh: '生長快速突增。女性較早開始突增，所以有一段時間女孩較高。男性較遲開始，持續較久，其後超越女性。',
      rows: [
        pair('Rapid growth spurt.', '快速生長突增。'),
        pair('Female spurt first; male spurt later and longer.', '女性先突增；男性較遲而且較久。')
      ]
    }),
    item({
      id: 'adult', t: 0.9, en: 'Adult', zh: '成年',
      fn: 'Growth in height levels off. Adult males are usually taller than adult females.',
      fnZh: '身高的生長趨於平穩。成年男性通常比成年女性高。',
      rows: [
        pair('Growth levels off.', '生長趨於平穩。'),
        pair('Adult males are usually taller.', '成年男性通常較高。')
      ]
    })
  ];
  function humanRegion(t) {
    return HUMAN_MODEL_ITEMS.find(row => row.id === humanId(t));
  }

  const PART_ITEMS = [
    item({
      id: 'head', en: 'Head and brain', zh: '頭部和腦',
      fn: 'The head and the brain grow fastest in the early years. Most of that growth is finished while the rest of the body is still small. The curve then levels off.',
      fnZh: '頭部和腦在早年生長最快。身體其他部分仍然細小時，這部分的生長已經大部分完成。曲線其後趨於平穩。',
      rows: [
        pair('Fastest in the early years.', '早年最快。'),
        pair('Close to adult size well before the rest of the body.', '比身體其他部分更早接近成年大小。')
      ]
    }),
    item({
      id: 'body', en: 'Whole body', zh: '全身',
      fn: 'The whole body follows an S-shaped curve. Growth is steady through childhood, rapid at puberty, and then it levels off.',
      fnZh: '全身的曲線呈 S 形。兒童期穩定生長，青春期快速生長，其後趨於平穩。',
      rows: [
        pair('Steady in childhood.', '兒童期穩定。'),
        pair('A rapid spurt at puberty.', '青春期有一次快速突增。'),
        pair('Then the curve levels off.', '其後曲線趨於平穩。')
      ]
    }),
    item({
      id: 'repro', en: 'Reproductive organs', zh: '生殖器官',
      fn: 'The reproductive organs grow very little during childhood. They grow rapidly at puberty.',
      fnZh: '生殖器官在兒童期生長很少。它們在青春期快速生長。',
      rows: [
        pair('Little growth in childhood.', '兒童期生長很少。'),
        pair('Rapid growth at puberty.', '青春期快速生長。')
      ]
    })
  ];
  const SEX_ITEMS = [
    item({
      id: 'female', en: 'Female', zh: '女性',
      fn: 'The female adolescent growth spurt starts earlier. On this schematic the female curve rises first. Adult height is usually lower than the male height.',
      fnZh: '女性的青春期生長突增開始得較早。在這條示意曲線上，女性的曲線先上升。成年身高通常低於男性。',
      rows: [
        pair('The spurt starts earlier.', '突增開始得較早。'),
        pair('Adult height is usually lower.', '成年身高通常較矮。')
      ]
    }),
    item({
      id: 'male', en: 'Male', zh: '男性',
      fn: 'The male spurt starts later. Growth continues for longer, and adult males are usually taller. The two curves are on the same scale: the female curve is ahead in the early teens, then the male curve overtakes it.',
      fnZh: '男性的突增開始得較遲。生長期較長，成年男性通常較高。兩條曲線在同一尺度上：青春期早期女性領先，其後男性追上並超越。',
      rows: [
        pair('The spurt starts later and lasts longer.', '突增開始得較遲，而且持續較久。'),
        pair('Adult height is usually greater.', '成年身高通常較高。'),
        pair('The male curve overtakes the female curve.', '男性曲線其後超越女性曲線。')
      ]
    })
  ];

  function cells(list) { return list.map(row => pair(row[0], row[1])); }
  const MASS_TABLE = {
    heads: [pair('Method', '方法'), pair('Advantage', '優點'), pair('Disadvantage', '缺點')],
    rows: [
      { id: 'fresh', cells: cells([['Fresh mass', '鮮重'], ['• Quick & easy', '• 快速簡便'], ['• Includes water', '• 包含水分']]) },
      { id: 'fresh', cells: cells([['', ''], ['• Organism stays alive', '• 生物保持存活'], ['• Water content fluctuates', '• 含水量會波動']]) },
      { id: 'fresh', cells: cells([['', ''], ['• Same individual can be re-measured', '• 可重複量度同一個體'], ['• Less accurate', '• 較不準確']]) },
      { id: 'dry', cells: cells([['Dry mass', '乾重'], ['• Measures organic matter only', '• 只量度有機物'], ['• Kills the organism', '• 殺死生物']]) },
      { id: 'dry', cells: cells([['', ''], ['• Unaffected by water', '• 不受水分影響'], ['• Time-consuming', '• 較費時']]) },
      { id: 'dry', cells: cells([['', ''], ['• Accurate measure of growth', '• 準確反映生長'], ['• Cannot track same individual', '• 不能追蹤同一個體']]) }
    ]
  };
  const TUBE_TABLE = {
    heads: [pair('Condition', '條件'), pair('Importance', '重要性')],
    rows: [
      { id: 'dry', cells: cells([['Water', '水'], ['• Softens seed coat & makes cotyledons swell so radicle can emerge', '• 軟化種皮並使子葉膨脹，讓胚根長出']]) },
      { id: 'dry', cells: cells([['', ''], ['• Activates enzymes in the seed', '• 活化種子內的酶']]) },
      { id: 'dry', cells: cells([['', ''], ['• Reactant in hydrolysis of insoluble food', '• 作為不溶性食物水解作用的反應物']]) },
      { id: 'dry', cells: cells([['', ''], ['• Medium for transporting soluble food to growing regions', '• 作為運輸可溶性食物至生長區域的介質']]) },
      { id: 'cold', cells: cells([['Heat (Warmth)', '熱度（溫暖）'], ['• Allows enzymes in the seed to work efficiently', '• 讓種子內的酶有效運作']]) },
      { id: 'oil', cells: cells([['Oxygen', '氧'], ['• Needed for respiration to provide energy for embryo growth', '• 進行呼吸作用，為胚的生長提供能量']]) }
    ]
  };
  const TEMP_TABLE = {
    heads: [pair('Temperature', '溫度'), pair('Germination', '萌發'), pair('Enzymes', '酶')],
    rows: [
      { id: 't5', cells: cells([['5°C', '5°C'], ['About 8%', '約 8%'], ['Work very slowly', '活動很慢']]) },
      { id: 't25', cells: cells([['25°C', '25°C'], ['About 90%', '約 90%'], ['Suitable temperature', '合適溫度']]) },
      { id: 't45', cells: cells([['45°C', '45°C'], ['About 6%', '約 6%'], ['Too high to work properly', '過高，不能正常工作']]) }
    ]
  };
  const ANNUAL_TABLE = {
    heads: [pair('Stage', '階段'), pair('Dry mass', '乾質量'), pair('Reason', '原因')],
    rows: [
      { id: 'early', ids: ['early', 'write'], cells: cells([['1 · Early germination', '萌發初期'], ['Net decrease', '淨減少'], ['Stored food is hydrolyzed and respired.', '貯存養料被水解並用於呼吸。']]) },
      { id: 'rise', ids: ['rise', 'write'], cells: cells([['2 · Green leaves', '綠葉長出'], ['Net increase', '淨增加'], ['Photosynthesis is faster than respiration.', '光合作用快於呼吸作用。']]) },
      { id: 'fall', ids: ['fall', 'write'], cells: cells([['3 · Dispersal', '散播'], ['Net decrease', '淨減少'], ['Fruits and seeds leave the plant.', '果實和種子離開植株。']]) }
    ]
  };
  const PART_TABLE = {
    heads: [pair('Part', '部位'), pair('Curve', '曲線'), pair('Fast growth', '快速生長')],
    rows: [
      { id: 'head', cells: cells([['Head and brain', '頭部和腦'], ['Rises early, then levels off', '早年上升，其後平穩'], ['The early years', '早年']]) },
      { id: 'body', cells: cells([['Whole body', '全身'], ['S-shaped', 'S 形'], ['Puberty', '青春期']]) },
      { id: 'repro', cells: cells([['Reproductive organs', '生殖器官'], ['Low, then a steep rise', '長期很低，然後急升'], ['Puberty', '青春期']]) }
    ]
  };
  const SEX_TABLE = {
    heads: [pair('Sex', '性別'), pair('Spurt', '突增'), pair('Adult height', '成年身高')],
    rows: [
      { id: 'female', cells: cells([['Female', '女性'], ['Starts earlier', '開始較早'], ['Usually lower', '通常較矮']]) },
      { id: 'male', cells: cells([['Male', '男性'], ['Starts later', '開始較遲'], ['Usually greater', '通常較高']]) }
    ]
  };

  function partBox(ctx, x, y, w, h, on, fill) {
    roundRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = on ? '#d6efff' : fill;
    ctx.fill();
    ctx.strokeStyle = on ? BLUE : '#9bb0aa';
    ctx.lineWidth = on ? 2.8 : 1.4;
    ctx.stroke();
  }
  function sideName(ctx, x, y, en, zh, on) {
    text(ctx, en, x, y, { size: 13, weight: '700', color: on ? BLUE : INK });
    text(ctx, zh, x, y + 16, { size: 12, weight: '700', color: on ? BLUE : TEAL });
  }


  function drawSeedExternal(ctx, w, h, focus) {
    caption(ctx, w, 'External structure of a kidney bean  菜豆的外部構造');
    const on = id => focus === id;
    const cx = w * 0.44;
    const cy = Math.max(120, h * 0.48);
    const rx = Math.min(w * 0.16, Math.max(46, h * 0.18));
    const ry = rx * 1.9;

    // Kidney-bean outer shape (vertical orientation like textbook)
    ctx.beginPath();
    ctx.moveTo(cx + rx * 0.1, cy - ry);
    ctx.bezierCurveTo(cx + rx * 0.85, cy - ry * 0.95, cx + rx * 0.95, cy - ry * 0.25, cx + rx * 0.72, cy - ry * 0.05);
    ctx.bezierCurveTo(cx + rx * 0.56, cy + ry * 0.08, cx + rx * 0.56, cy + ry * 0.16, cx + rx * 0.72, cy + ry * 0.28);
    ctx.bezierCurveTo(cx + rx * 0.95, cy + ry * 0.5, cx + rx * 0.78, cy + ry * 0.98, cx + rx * 0.05, cy + ry);
    ctx.bezierCurveTo(cx - rx * 0.82, cy + ry * 0.98, cx - rx * 1.05, cy + ry * 0.25, cx - rx * 1.02, cy);
    ctx.bezierCurveTo(cx - rx * 1.0, cy - ry * 0.45, cx - rx * 0.65, cy - ry * 1.02, cx + rx * 0.1, cy - ry);
    ctx.closePath();

    const grad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    grad.addColorStop(0, '#7a5a44');
    grad.addColorStop(0.5, '#624735');
    grad.addColorStop(1, '#493325');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = on('testa') ? BLUE : '#2f1f16';
    ctx.lineWidth = on('testa') ? 3.5 : 1.8;
    ctx.stroke();
    hot({ id: 'testa', x: cx - rx * 1.05, y: cy - ry, w: rx * 1.9, h: ry * 2 });

    // Hilum (scar)
    const hx = cx + rx * 0.56;
    const hy = cy + ry * 0.12;
    ctx.beginPath();
    ctx.ellipse(hx, hy, Math.max(5, rx * 0.11), Math.max(12, ry * 0.11), 0.08, 0, Math.PI * 2);
    ctx.fillStyle = on('hilum') ? '#d6efff' : '#d8c8a2';
    ctx.fill();
    ctx.strokeStyle = on('hilum') ? BLUE : '#3e2b1e';
    ctx.lineWidth = on('hilum') ? 2.5 : 1.3;
    ctx.stroke();
    hot({ id: 'hilum', x: hx - 14, y: hy - 18, w: 28, h: 36 });

    // Micropyle (small hole above hilum)
    const mx = cx + rx * 0.58;
    const my = cy - ry * 0.06;
    disk(ctx, mx, my, Math.max(3.5, rx * 0.06), on('micropyle') ? '#d6efff' : '#1e120c', on('micropyle') ? BLUE : '#cbb994', on('micropyle') ? 2.5 : 1.2);
    hot({ id: 'micropyle', x: mx - 14, y: my - 14, w: 28, h: 28 });

    // Callout lines & labels
    function callout(id, lx, ly, tx, ty, label, align) {
      ctx.strokeStyle = on(id) ? BLUE : '#475f59';
      ctx.lineWidth = on(id) ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      text(ctx, label, tx + (align === 'right' ? -6 : 6), ty, { align: align, size: 12, weight: '700', color: on(id) ? BLUE : INK });
    }
    callout('testa', cx - rx * 0.6, cy - ry * 0.35, Math.max(105, cx - rx * 1.2), cy - ry * 0.35, 'Seed coat 種皮', 'right');
    callout('micropyle', mx + 4, my, Math.min(w - 14, cx + rx * 1.45), cy - ry * 0.32, 'Micropyle 珠孔', 'left');
    callout('hilum', hx + 6, hy, Math.min(w - 14, cx + rx * 1.45), cy + ry * 0.25, 'Hilum 種臍', 'left');
  }

  function drawSeedInternal(ctx, w, h, focus) {
    caption(ctx, w, 'Internal structure of a kidney bean  菜豆的內部構造');
    const on = id => focus === id;
    const cy = Math.max(120, h * 0.45);
    const rx = Math.min(w * 0.13, Math.max(40, h * 0.16));
    const ry = rx * 1.65;

    function beanHalf(cx, flip, showCoat) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(flip, 1);
      // Outer seed coat
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = showCoat ? (on('testa') ? '#d6efff' : '#8b5a4e') : '#f6e6c2';
      ctx.fill();
      ctx.strokeStyle = on('testa') ? BLUE : '#3b241c';
      ctx.lineWidth = on('testa') ? 3 : 1.8;
      ctx.stroke();
      // Inner cotyledon
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.86, ry * 0.9, 0, 0, Math.PI * 2);
      ctx.fillStyle = on('cotyledon') ? '#d6efff' : '#e6d7b0';
      ctx.fill();
      ctx.strokeStyle = on('cotyledon') ? BLUE : '#9a8458';
      ctx.lineWidth = on('cotyledon') ? 2.4 : 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // 1. Cut open longitudinally (left: two halves side by side)
    const lx1 = w * 0.23;
    const lx2 = lx1 + rx * 1.95;
    beanHalf(lx1, 1, true);
    beanHalf(lx2, -1, true);
    hot({ id: 'testa', x: lx1 - rx, y: cy - ry, w: rx * 3.9, h: ry * 2 });
    hot({ id: 'cotyledon', x: lx1 - rx * 0.8, y: cy - ry * 0.85, w: rx * 3.5, h: ry * 1.7 });

    // Embryo on left half (plumule, hypocotyl, radicle)
    const ex = lx1 + rx * 0.36;
    const ey = cy - ry * 0.42;
    // Radicle
    ctx.beginPath();
    ctx.moveTo(ex - 2, ey + 14);
    ctx.quadraticCurveTo(ex + 6, ey + 30, ex + 8, ey + 44);
    ctx.lineTo(ex - 3, ey + 38);
    ctx.closePath();
    ctx.fillStyle = on('radicle') ? '#9fd4f5' : '#c8b288';
    ctx.fill();
    ctx.strokeStyle = on('radicle') ? BLUE : '#5a462c';
    ctx.lineWidth = on('radicle') ? 2.4 : 1.3;
    ctx.stroke();
    hot({ id: 'radicle', x: ex - 10, y: ey + 14, w: 26, h: 34 });

    // Hypocotyl (region directly above radicle)
    ctx.beginPath();
    ctx.ellipse(ex - 2, ey + 8, 6, 9, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = on('hypocotyl') ? '#9fd4f5' : '#d8c59e';
    ctx.fill();
    ctx.strokeStyle = on('hypocotyl') ? BLUE : '#5a462c';
    ctx.lineWidth = on('hypocotyl') ? 2.4 : 1.2;
    ctx.stroke();
    hot({ id: 'hypocotyl', x: ex - 12, y: ey - 2, w: 22, h: 20 });

    // Plumule (two tiny folded leaves)
    ctx.beginPath();
    ctx.moveTo(ex - 4, ey + 2);
    ctx.quadraticCurveTo(ex - 22, ey - 14, ex - 28, ey - 2);
    ctx.quadraticCurveTo(ex - 16, ey + 2, ex - 6, ey + 4);
    ctx.moveTo(ex - 4, ey + 2);
    ctx.quadraticCurveTo(ex - 16, ey - 20, ex - 8, ey - 24);
    ctx.quadraticCurveTo(ex - 2, ey - 12, ex - 2, ey + 2);
    ctx.fillStyle = on('plumule') ? '#9fd4f5' : '#b7c98a';
    ctx.fill();
    ctx.strokeStyle = on('plumule') ? BLUE : '#4d662e';
    ctx.lineWidth = on('plumule') ? 2.4 : 1.3;
    ctx.stroke();
    hot({ id: 'plumule', x: ex - 32, y: ey - 26, w: 32, h: 30 });

    text(ctx, 'Cut open longitudinally 縱切打開', (lx1 + lx2) / 2, cy + ry + 18, { align: 'center', size: 11, weight: '700', color: TEAL });

    // 2. Vertical section (right: showing two cotyledons + embryo in middle)
    const vx = w * 0.76;
    ctx.save();
    ctx.translate(vx, cy);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.95, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = on('testa') ? '#d6efff' : '#8b5a4e';
    ctx.fill();
    ctx.strokeStyle = on('testa') ? BLUE : '#3b241c';
    ctx.lineWidth = on('testa') ? 3 : 1.8;
    ctx.stroke();
    // Left & right cotyledons separated by a vertical cleft
    [-1, 1].forEach(dir => {
      ctx.beginPath();
      ctx.ellipse(dir * rx * 0.38, 0, rx * 0.36, ry * 0.86, 0, 0, Math.PI * 2);
      ctx.fillStyle = on('cotyledon') ? '#d6efff' : '#e6d7b0';
      ctx.fill();
      ctx.strokeStyle = on('cotyledon') ? BLUE : '#9a8458';
      ctx.lineWidth = on('cotyledon') ? 2.2 : 1.2;
      ctx.stroke();
    });
    // Plumule & radicle in the upper cleft
    ctx.beginPath();
    ctx.ellipse(0, -ry * 0.48, rx * 0.14, ry * 0.16, 0, 0, Math.PI * 2);
    ctx.fillStyle = on('plumule') ? '#9fd4f5' : '#b7c98a';
    ctx.fill();
    ctx.strokeStyle = on('plumule') ? BLUE : '#4d662e';
    ctx.lineWidth = on('plumule') ? 2.2 : 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-rx * 0.08, -ry * 0.32);
    ctx.lineTo(rx * 0.08, -ry * 0.32);
    ctx.lineTo(0, -ry * 0.08);
    ctx.closePath();
    ctx.fillStyle = on('radicle') ? '#9fd4f5' : '#c8b288';
    ctx.fill();
    ctx.strokeStyle = on('radicle') ? BLUE : '#5a462c';
    ctx.lineWidth = on('radicle') ? 2.2 : 1.2;
    ctx.stroke();
    ctx.restore();
    hot({ id: 'plumule', x: vx - rx * 0.25, y: cy - ry * 0.65, w: rx * 0.5, h: ry * 0.32 });
    hot({ id: 'radicle', x: vx - rx * 0.2, y: cy - ry * 0.32, w: rx * 0.4, h: ry * 0.28 });
    text(ctx, 'Vertical section 垂直切面', vx, cy + ry + 18, { align: 'center', size: 11, weight: '700', color: TEAL });
  }

  function drawSeed(ctx, w, h, focus) {
    caption(ctx, w, 'Opened seed  切開的種子');
    const cx = w * 0.46;
    const cy = Math.min(h * 0.46, Math.max(110, h * 0.42));
    const rx = Math.min(w * 0.32, Math.max(64, h * 0.28));
    const ry = rx * 1.05;
    const on = id => focus === id;
    function kidney(inset) {
      const a = rx * (1 - inset);
      const b = ry * (1 - inset);
      ctx.beginPath();
      ctx.moveTo(cx + a * 0.02, cy - b);
      ctx.bezierCurveTo(cx + a * 0.78, cy - b * 0.96, cx + a * 1.06, cy - b * 0.05, cx + a * 0.86, cy + b * 0.38);
      ctx.bezierCurveTo(cx + a * 0.66, cy + b * 0.86, cx + a * 0.12, cy + b * 1.04, cx - a * 0.16, cy + b * 0.86);
      ctx.bezierCurveTo(cx - a * 0.46, cy + b * 0.66, cx - a * 0.7, cy + b * 0.28, cx - a * 0.74, cy + b * 0.02);
      ctx.bezierCurveTo(cx - a * 0.52, cy - b * 0.06, cx - a * 0.46, cy - b * 0.2, cx - a * 0.7, cy - b * 0.26);
      ctx.bezierCurveTo(cx - a * 0.96, cy - b * 0.46, cx - a * 0.55, cy - b * 0.9, cx + a * 0.02, cy - b);
      ctx.closePath();
    }
    kidney(0);
    const skin = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx * 0.4, cy + ry);
    skin.addColorStop(0, '#e07a62');
    skin.addColorStop(0.42, '#c4533e');
    skin.addColorStop(1, '#8c3428');
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.strokeStyle = on('testa') ? BLUE : '#6e2a22';
    ctx.lineWidth = on('testa') ? 3 : 1.5;
    ctx.stroke();
    hot({ id: 'testa', x: cx - rx * 1.05, y: cy - ry * 1.08, w: rx * 2.2, h: ry * 2.16 });
    ctx.save();
    ctx.translate(rx * 0.07, -ry * 0.06);
    kidney(0.14);
    ctx.fillStyle = on('cotyledon') ? '#c5e4f6' : '#e4d0a4';
    ctx.fill();
    ctx.restore();
    kidney(0.2);
    ctx.fillStyle = on('cotyledon') ? '#d6efff' : '#f6e6c2';
    ctx.fill();
    ctx.strokeStyle = on('cotyledon') ? BLUE : '#c9a56a';
    ctx.lineWidth = on('cotyledon') ? 2.6 : 1.2;
    ctx.stroke();
    hot({ id: 'cotyledon', x: cx - rx * 0.55, y: cy - ry * 0.62, w: rx * 1.35, h: ry * 1.35 });
    const hx = cx - rx * 0.62;
    const hy = cy - ry * 0.06;
    ctx.beginPath();
    ctx.ellipse(hx, hy, Math.max(5, rx * 0.075), Math.max(11, ry * 0.12), -0.35, 0, Math.PI * 2);
    ctx.fillStyle = on('hilum') ? '#d6efff' : '#f7f1e4';
    ctx.fill();
    ctx.strokeStyle = on('hilum') ? BLUE : '#6b4f32';
    ctx.lineWidth = on('hilum') ? 2.4 : 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx, hy - ry * 0.06);
    ctx.lineTo(hx + rx * 0.01, hy + ry * 0.06);
    ctx.strokeStyle = on('hilum') ? BLUE : '#a67c52';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const mx = hx + rx * 0.04;
    const my = hy + ry * 0.2;
    disk(ctx, mx, my, Math.max(4, rx * 0.05), on('micropyle') ? '#d6efff' : '#f3e6c8', on('micropyle') ? BLUE : '#3a2418', on('micropyle') ? 2.4 : 1.4);
    disk(ctx, mx, my, Math.max(1.8, rx * 0.02), on('micropyle') ? BLUE : '#2a1810', null, 0);
    function axis() {
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.02, cy - ry * 0.28);
      ctx.quadraticCurveTo(cx - rx * 0.28, cy + ry * 0.02, mx + rx * 0.14, my - ry * 0.05);
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = on('radicle') ? BLUE : '#a67c52';
    ctx.lineWidth = Math.max(12, rx * 0.15);
    axis();
    ctx.stroke();
    ctx.strokeStyle = on('radicle') ? '#d6efff' : '#f8edd4';
    ctx.lineWidth = Math.max(7, rx * 0.09);
    axis();
    ctx.stroke();
    hot({ id: 'radicle', x: cx - rx * 0.36, y: cy - ry * 0.18, w: rx * 0.38, h: ry * 0.32 });
    const px = cx + rx * 0.02;
    const py = cy - ry * 0.38;
    function leaflet(rot, rw, rh) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
      ctx.fillStyle = on('plumule') ? '#d6efff' : '#d5e39a';
      ctx.fill();
      ctx.strokeStyle = on('plumule') ? BLUE : '#6d8a3c';
      ctx.lineWidth = on('plumule') ? 2.2 : 1.1;
      ctx.stroke();
      ctx.restore();
    }
    leaflet(-0.7, rx * 0.13, ry * 0.045);
    leaflet(0.45, rx * 0.11, ry * 0.04);
    hot({ id: 'plumule', x: px - rx * 0.18, y: py - ry * 0.12, w: rx * 0.4, h: ry * 0.26 });
    hot({ id: 'hilum', x: hx - 16, y: hy - ry * 0.16, w: 32, h: ry * 0.32 });
    hot({ id: 'micropyle', x: mx - 14, y: my - 14, w: 28, h: 28 });
    const names = {
      testa: ['Testa', '種皮', cx + rx * 0.88, cy + ry * 0.15],
      cotyledon: ['Cotyledon', '子葉', cx + rx * 0.2, cy + ry * 0.15],
      plumule: ['Plumule', '胚芽', px, py],
      radicle: ['Radicle', '胚根', cx - rx * 0.18, cy + ry * 0.08],
      hilum: ['Hilum', '種臍', hx, hy],
      micropyle: ['Micropyle', '珠孔', mx, my]
    };
    if (focus && names[focus]) {
      const row = names[focus];
      const lx = Math.max(8, Math.min(w - 96, row[2] + 28));
      const ly = Math.max(row[3] + 18, Math.min(h - 30, cy + ry + 26));
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(row[2], row[3]);
      ctx.lineTo(lx, ly - 8);
      ctx.stroke();
      sideName(ctx, lx, ly, row[0], row[1], true);
    }
  }

  function noteBox(ctx, x, y, en, zh, on) {
    const size = 11;
    ctx.font = '700 ' + size + 'px ' + FONT;
    const tw = Math.max(ctx.measureText(en).width, ctx.measureText(zh).width) + 14;
    const th = 30;
    roundRect(ctx, x, y, tw, th, 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = on ? BLUE : INK;
    ctx.lineWidth = on ? 2 : 1.2;
    ctx.stroke();
    text(ctx, en, x + 7, y + 10, { size: size, weight: '700', color: on ? BLUE : INK });
    text(ctx, zh, x + 7, y + 22, { size: size, weight: '700', color: on ? BLUE : TEAL });
    return { w: tw, h: th };
  }
  function tissue(ctx, x, y, w, h, rows, on, vac) {
    const cols = 4;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = x + c * cw + 1.2;
        const cy = y + r * ch + 1.2;
        const ww = cw - 2.4;
        const hh = ch - 2.4;
        if (ww < 4 || hh < 4) continue;
        roundRect(ctx, cx, cy, ww, hh, 2);
        ctx.fillStyle = on ? '#d7eef8' : '#f8d5de';
        ctx.fill();
        ctx.strokeStyle = on ? '#7eb4d4' : '#e09aab';
        ctx.lineWidth = vac === 'large' ? 1.7 : 0.8;
        ctx.stroke();
        if (vac === 'large') {
          roundRect(ctx, cx + 2, cy + hh * 0.3, ww - 4, hh * 0.48, 2);
          ctx.fillStyle = '#d7eef8';
          ctx.fill();
          disk(ctx, cx + 4, cy + 4, 1.7, '#c45c78', null, 0);
        } else if (vac === 'small') {
          disk(ctx, cx + ww * 0.38, cy + hh * 0.4, 1.8, '#c45c78', null, 0);
          disk(ctx, cx + ww * 0.66, cy + hh * 0.62, 2, '#e7f6fb', '#9ec4d6', 0.7);
        } else {
          disk(ctx, cx + ww / 2, cy + hh / 2, Math.min(2.6, ww * 0.18), '#c45c78', null, 0);
        }
      }
    }
    ctx.strokeStyle = on ? BLUE : '#d4899c';
    ctx.lineWidth = on ? 2.4 : 1.2;
    ctx.strokeRect(x, y, w, h);
  }
  function sampleCell(ctx, x, y, w, h, kind, on) {
    const wall = kind === 'diff' ? 3.4 : 1.5;
    roundRect(ctx, x, y, w, h, kind === 'div' ? Math.min(w, h) * 0.45 : 7);
    ctx.fillStyle = on ? '#d6efff' : '#f7d0da';
    ctx.fill();
    ctx.strokeStyle = on ? BLUE : '#d06a84';
    ctx.lineWidth = on ? 2.4 : wall;
    ctx.stroke();
    if (kind === 'div') {
      disk(ctx, x + w * 0.48, y + h * 0.46, Math.min(6, w * 0.16), '#f3a0b4', '#a84868', 1);
    } else if (kind === 'elong') {
      disk(ctx, x + w * 0.28, y + h * 0.32, 3.5, '#f3a0b4', '#a84868', 1);
      [0.38, 0.58, 0.72].forEach((px, i) => disk(ctx, x + w * px, y + h * (0.42 + i * 0.14), 4, '#e7f6fb', '#9ec4d6', 1));
    } else {
      roundRect(ctx, x + 7, y + h * 0.2, w - 14, h * 0.62, 6);
      ctx.fillStyle = '#e7f6fb';
      ctx.fill();
      ctx.strokeStyle = '#9ec4d6';
      ctx.lineWidth = 1;
      ctx.stroke();
      disk(ctx, x + 12, y + h * 0.28, 3.2, '#f3a0b4', '#a84868', 1);
    }
    hot({ id: kind, x: x, y: y, w: w, h: h });
  }

  function drawRootTip(ctx, w, h, focus) {
    caption(ctx, w, 'Root tip  根尖');
    const top = 46;
    const H = Math.max(140, h - top - 10);
    const cellW = Math.min(42, w * 0.12);
    const rootW = Math.min(72, w * 0.2);
    const left = 6;
    const rootX = Math.min(w - rootW - 10, left + cellW + 96);
    const capH = H * 0.14;
    const rest = H - capH;
    const bands = [
      { id: 'div', frac: 0.3, letter: 'R', rows: 4, vac: 'none' },
      { id: 'elong', frac: 0.28, letter: 'O', rows: 3, vac: 'small' },
      { id: 'diff', frac: 0.42, letter: 'D', rows: 3, vac: 'large' }
    ];
    const onCap = focus === 'cap';
    ctx.beginPath();
    ctx.moveTo(rootX, top + capH);
    ctx.quadraticCurveTo(rootX + rootW / 2, top - 6, rootX + rootW, top + capH);
    ctx.closePath();
    ctx.fillStyle = onCap ? '#d6efff' : '#f4c6d2';
    ctx.fill();
    ctx.strokeStyle = onCap ? BLUE : '#c96b84';
    ctx.lineWidth = onCap ? 2.4 : 1.3;
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7;
      disk(ctx, rootX + rootW * (0.16 + t * 0.68), top + capH * (0.55 - Math.sin(t * Math.PI) * 0.28), 3.1, onCap ? '#eef7fc' : '#f8e6ec', onCap ? BLUE : '#c96b84', 0.7);
    }
    hot({ id: 'cap', x: rootX - 4, y: top - 4, w: rootW + 8, h: capH + 8 });
    let y = top + capH;
    const kinds = { div: 'div', elong: 'elong', diff: 'diff' };
    bands.forEach(band => {
      const bh = rest * band.frac;
      const on = focus === band.id;
      tissue(ctx, rootX, y, rootW, bh, band.rows, on, band.vac);
      if (band.id === 'diff') {
        ctx.fillStyle = on ? '#9fd4ee' : '#e25d5d';
        ctx.fillRect(rootX + rootW * 0.36, y + bh * 0.28, rootW * 0.28, bh * 0.72);
        ctx.strokeStyle = on ? BLUE : '#e7a8b6';
        ctx.lineWidth = 1.3;
        const n = 5;
        for (let i = 0; i < n; i++) {
          const hy = y + 6 + (bh - 18) * i / (n - 1);
          ctx.beginPath();
          ctx.moveTo(rootX, hy);
          ctx.quadraticCurveTo(rootX - 14, hy + 4, rootX - 8, hy + 14);
          ctx.moveTo(rootX + rootW, hy + 3);
          ctx.quadraticCurveTo(rootX + rootW + 14, hy + 8, rootX + rootW + 6, hy + 16);
          ctx.stroke();
        }
      }
      hot({ id: band.id, x: rootX, y: y, w: rootW + 36, h: bh });
      const mid = y + bh / 2;
      const bx = rootX + rootW + 8;
      ctx.strokeStyle = on ? BLUE : INK;
      ctx.lineWidth = on ? 2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(bx + 8, y + 2);
      ctx.lineTo(bx, y + 2);
      ctx.lineTo(bx, y + bh - 2);
      ctx.lineTo(bx + 8, y + bh - 2);
      ctx.moveTo(bx, mid);
      ctx.lineTo(bx + 12, mid);
      ctx.stroke();
      text(ctx, band.letter, bx + 22, mid, { align: 'center', size: 14, weight: '700', color: on ? BLUE : INK });
      hot({ id: band.id, x: bx + 12, y: mid - 12, w: 22, h: 24 });
      const cellH = Math.min(bh - 8, band.id === 'div' ? 40 : 52);
      const cellY = y + (bh - cellH) / 2;
      sampleCell(ctx, left, cellY, cellW, cellH, kinds[band.id], on);
      const label = band.id === 'div' ? ['no vacuole', '無液泡'] : band.id === 'elong' ? ['small vacuoles', '小液泡'] : ['large vacuole', '大液泡'];
      const lx = left + cellW + 4;
      const maxW = Math.max(40, rootX - 10 - lx);
      const size = fitSize(ctx, label[0], maxW, 11, 9);
      text(ctx, label[0], lx, cellY + cellH * 0.4, { size: size, weight: '700', color: on ? BLUE : INK });
      text(ctx, label[1], lx, cellY + cellH * 0.4 + size + 2, { size: size, weight: '700', color: on ? BLUE : TEAL });
      y += bh;
    });
    const box = noteBox(ctx, rootX + rootW + 28, 8, 'dead cells', '死細胞', onCap);
    ctx.strokeStyle = onCap ? BLUE : INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(rootX + rootW * 0.72, top + 6);
    ctx.lineTo(rootX + rootW + 28, 8 + box.h / 2);
    ctx.stroke();
  }

  function drawShootTip(ctx, w, h, focus) {
    caption(ctx, w, 'Shoot tip  莖尖');
    const top = 36;
    const base = h - 12;
    const H = Math.max(130, base - top);
    const cx = Math.min(w * 0.4, 180);
    const stemW = Math.min(78, w * 0.2);
    const x = cx - stemW / 2;
    const bands = [
      { id: 'div', frac: 0.24, letter: 'X' },
      { id: 'elong', frac: 0.34, letter: 'Y' },
      { id: 'diff', frac: 0.42, letter: 'Z' }
    ];
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x, top + H * 0.22);
    ctx.quadraticCurveTo(cx, top - 16, x + stemW, top + H * 0.22);
    ctx.lineTo(x + stemW, base);
    ctx.closePath();
    ctx.fillStyle = '#b7e3a4';
    ctx.fill();
    ctx.strokeStyle = '#3d8a55';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    function leaf(side, y, len, bulge) {
      ctx.beginPath();
      ctx.moveTo(cx + side * stemW * 0.15, y);
      ctx.quadraticCurveTo(cx + side * (stemW * 0.8 + len * 0.3), y - bulge, cx + side * len * 0.15, y - len);
      ctx.quadraticCurveTo(cx + side * (len * 0.55), y - len * 0.35, cx + side * stemW * 0.2, y + 8);
      ctx.closePath();
      ctx.fillStyle = '#7dce72';
      ctx.fill();
      ctx.strokeStyle = '#2f7a4e';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      hot({ id: 'diff', x: Math.min(cx, cx + side * len) - 8, y: y - len, w: Math.abs(side * len) + 16, h: len + 16 });
    }
    leaf(-1, top + H * 0.34, Math.min(78, w * 0.2), 18);
    leaf(1, top + H * 0.34, Math.min(78, w * 0.2), 18);
    leaf(-1, top + H * 0.2, Math.min(46, w * 0.12), 8);
    leaf(1, top + H * 0.2, Math.min(46, w * 0.12), 8);
    let y = top;
    bands.forEach(band => {
      const bh = H * band.frac;
      const on = focus === band.id;
      if (on) {
        ctx.strokeStyle = BLUE;
        ctx.lineWidth = 2.4;
        ctx.strokeRect(x - 3, y, stemW + 6, bh);
      }
      hot({ id: band.id, x: x - 6, y: y, w: stemW + 12, h: bh });
      const mid = y + bh / 2;
      const bx = x + stemW + 10;
      ctx.strokeStyle = on ? BLUE : INK;
      ctx.lineWidth = on ? 2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(bx, y + 2);
      ctx.lineTo(bx + 8, y + 2);
      ctx.lineTo(bx + 8, y + bh - 2);
      ctx.lineTo(bx, y + bh - 2);
      ctx.moveTo(bx + 8, mid);
      ctx.lineTo(bx + 18, mid);
      ctx.stroke();
      text(ctx, band.letter, bx + 28, mid, { align: 'center', size: 15, weight: '700', color: on ? BLUE : INK });
      hot({ id: band.id, x: bx + 16, y: mid - 12, w: 24, h: 24 });
      y += bh;
    });
    const zTop = top + H * 0.58;
    [-1, 1].forEach(side => {
      ctx.strokeStyle = '#d64545';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx + side * 8, zTop);
      ctx.lineTo(cx + side * 10, base - 4);
      ctx.stroke();
      ctx.strokeStyle = '#3d78c8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + side * 16, zTop + 6);
      ctx.lineTo(cx + side * 18, base - 4);
      ctx.stroke();
    });
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x - 28, zTop + 10);
    if (focus === 'diff') {
      const lx = x - 36;
      ctx.strokeStyle = '#d64545';
      ctx.beginPath(); ctx.moveTo(lx, zTop + 16); ctx.lineTo(cx - 8, zTop + 16); ctx.stroke();
      ctx.strokeStyle = '#3d78c8';
      ctx.beginPath(); ctx.moveTo(lx, zTop + 36); ctx.lineTo(cx - 16, zTop + 36); ctx.stroke();
      text(ctx, 'xylem 木質部', lx - 4, zTop + 16, { align: 'right', size: 11, weight: '700', color: '#d64545' });
      text(ctx, 'phloem 韌皮部', lx - 4, zTop + 36, { align: 'right', size: 11, weight: '700', color: '#3d78c8' });
    }
  }

  function drawMeristems(ctx, w, h, focus) {
    caption(ctx, w, 'Length and girth  長度與粗度');
    const ground = Math.max(86, h * 0.62);
    const sx = Math.min(w * 0.3, 130);
    const plantH = Math.min(100, ground - 52);
    const labelX = sx + 56;
    ctx.fillStyle = '#e7d3a4';
    ctx.fillRect(Math.max(12, sx - 70), ground, 150, 10);
    ctx.strokeStyle = '#6b8f62';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, ground + 4);
    ctx.lineTo(sx - 26, ground + 36);
    ctx.moveTo(sx, ground + 4);
    ctx.lineTo(sx + 24, ground + 34);
    ctx.stroke();
    ctx.strokeStyle = '#2f7a4e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(sx, ground);
    ctx.lineTo(sx, ground - plantH);
    ctx.stroke();
    seedling(ctx, sx, ground, plantH, false);
    function mark(id, x, y, label, labelZh) {
      const on = focus === id;
      disk(ctx, x, y, on ? 10 : 7, on ? BLUE : '#fff', on ? BLUE : GREEN, 2.4);
      sideName(ctx, labelX, y - 6, label, labelZh, on);
      hot({ id: id, x: x - 16, y: y - 16, w: 36, h: 36 });
    }
    mark('shoot', sx, ground - plantH, 'Apical · shoot', '頂端 · 莖');
    mark('lateral', sx, ground - plantH * 0.45, 'Lateral', '側生');
    mark('root', sx, ground + 28, 'Apical · root', '頂端 · 根');
  }


  const SEED_EXT_ITEMS = [
    item({ id: 'testa', en: 'Seed coat (Testa)', zh: '種皮', fn: 'Protects the embryo from damage and attack by microorganisms.', fnZh: '保護胚免受損傷和微生物侵襲。', rows: [
      pair('Protects the embryo from damage.', '保護胚免受損傷。'),
      pair('Protects against attack by microorganisms.', '防止微生物侵襲。')
    ] }),
    item({ id: 'micropyle', en: 'Micropyle', zh: '珠孔', fn: 'A small hole for the entry of water during seed germination.', fnZh: '種子萌發時讓水進入的小孔。', rows: [
      pair('A small hole in the seed coat.', '種皮上的小孔。'),
      pair('Allows water to enter during seed germination.', '種子萌發時讓水進入。')
    ] }),
    item({ id: 'hilum', en: 'Hilum', zh: '種臍', fn: 'The scar left from where the seed was attached to the fruit wall.', fnZh: '種子曾經連接果實壁所留下的疤痕。', rows: [
      pair('The scar left on the seed coat.', '種皮上留下的疤痕。'),
      pair('Marks where the seed was attached to the fruit wall.', '標示種子原來連接果實壁的位置。')
    ] })
  ];
  const SEED_INT_ITEMS = [
    item({ id: 'plumule', en: 'Plumule', zh: '胚芽', fn: 'Develops into the shoot.', fnZh: '發育成莖和葉（枝條）。', rows: [
      pair('Part of the embryo.', '胚的一部分。'),
      pair('Develops into the shoot.', '發育成枝條（莖和葉）。')
    ] }),
    item({ id: 'hypocotyl', en: 'Hypocotyl', zh: '下胚軸', fn: 'Region directly above the radicle; it lifts the cotyledons above the soil surface during germination.', fnZh: '緊接胚根上方的區域；萌發時把子葉舉離泥土表面。', rows: [
      pair('Region directly above the radicle.', '緊接胚根上方的區域。'),
      pair('Lifts the cotyledons above the soil surface during germination.', '萌發時把子葉舉離泥土表面。')
    ] }),
    item({ id: 'radicle', en: 'Radicle', zh: '胚根', fn: 'Develops into the root.', fnZh: '發育成根。', rows: [
      pair('Part of the embryo.', '胚的一部分。'),
      pair('Develops into the root.', '發育成根。')
    ] }),
    item({ id: 'cotyledon', en: 'Cotyledons', zh: '子葉', fn: 'Two cotyledons can be seen in a dicot seed. They store food reserves for the plumule and radicle during germination.', fnZh: '雙子葉種子可見兩片子葉。它們貯存養料，在萌發時供胚芽和胚根使用。', rows: [
      pair('Two cotyledons can be seen.', '可見兩片子葉。'),
      pair('Store food reserves for the plumule and radicle during germination.', '貯存養料供萌發時胚芽和胚根使用。')
    ] }),
    item({ id: 'testa', en: 'Seed coat (Testa)', zh: '種皮', fn: 'The tough outer layer that protects the embryo.', fnZh: '堅韌的外層，保護內部的胚。', rows: [
      pair('Outer protective layer.', '外層保護構造。'),
      pair('Protects the embryo.', '保護胚。')
    ] })
  ];
  const SEED_EXT_TABLE = {
    heads: [pair('Part', '部分'), pair('Feature / Role', '特徵 / 作用')],
    rows: [
      { id: 'testa', cells: cells([['Seed coat', '種皮'], ['Protects the embryo from damage and microorganisms', '保護胚免受損傷和微生物侵襲']]) },
      { id: 'micropyle', cells: cells([['Micropyle', '珠孔'], ['Small hole for entry of water during germination', '萌發時讓水進入的小孔']]) },
      { id: 'hilum', cells: cells([['Hilum', '種臍'], ['Scar where the seed was attached to the fruit wall', '種子連接果實壁的疤痕']]) }
    ]
  };
  const SEED_INT_TABLE = {
    heads: [pair('Part', '部分'), pair('Role', '作用')],
    rows: [
      { id: 'plumule', cells: cells([['Plumule', '胚芽'], ['Develops into the shoot', '發育成枝條']]) },
      { id: 'hypocotyl', cells: cells([['Hypocotyl', '下胚軸'], ['Lifts cotyledons above soil during germination', '萌發時把子葉舉離泥土']]) },
      { id: 'radicle', cells: cells([['Radicle', '胚根'], ['Develops into the root', '發育成根']]) },
      { id: 'cotyledon', cells: cells([['Cotyledons (2)', '子葉（兩片）'], ['Food reserves for plumule and radicle', '為胚芽和胚根貯存養料']]) },
      { id: 'testa', cells: cells([['Seed coat', '種皮'], ['Protects the embryo', '保護胚']]) }
    ]
  };

  const SEED_ITEMS = [
    item({ id: 'testa', en: 'Testa', zh: '種皮', fn: 'The testa is the seed coat. It protects the embryo.', fnZh: '種皮是種子的外皮。它保護胚。', rows: [
      pair('The testa is the seed coat.', '種皮是種子的外皮。'),
      pair('It protects the embryo.', '它保護胚。'),
      pair('A tough outer layer.', '堅韌的外層。')
    ] }),
    item({ id: 'hilum', en: 'Hilum', zh: '種臍', fn: 'The hilum is the scar where the seed was attached to the fruit.', fnZh: '種臍是種子曾經連在果實上的疤痕。', rows: [
      pair('The hilum is the scar where the seed was attached to the fruit.', '種臍是種子曾經連在果實上的疤痕。'),
      pair('It marks the old attachment.', '它標示原來的連接處。')
    ] }),
    item({ id: 'micropyle', en: 'Micropyle', zh: '珠孔', fn: 'The micropyle is the pore in the testa. Water enters here when the seed germinates.', fnZh: '珠孔是種皮上的小孔。種子萌發時，水從這裡進入。', rows: [
      pair('The micropyle is the pore in the testa.', '珠孔是種皮上的小孔。'),
      pair('Water enters here when the seed germinates.', '種子萌發時，水從這裡進入。'),
      pair('The radicle later grows out near this pore.', '胚根其後在這個小孔附近長出。')
    ] }),
    item({ id: 'cotyledon', en: 'Cotyledon', zh: '子葉', fn: 'The cotyledon is part of the embryo. In this seed it stores food.', fnZh: '子葉是胚的一部分。在這顆種子裡，它貯存養料。', rows: [
      pair('The cotyledon is part of the embryo.', '子葉是胚的一部分。'),
      pair('In this seed it stores food.', '在這顆種子裡，它貯存養料。'),
      pair('The stored food is used when the seed germinates.', '種子萌發時會用到這些貯存養料。')
    ] }),
    item({ id: 'plumule', en: 'Plumule', zh: '胚芽', fn: 'The plumule is part of the embryo. It becomes the shoot.', fnZh: '胚芽是胚的一部分。它發育成莖和葉。', rows: [
      pair('The plumule is part of the embryo.', '胚芽是胚的一部分。'),
      pair('It becomes the shoot.', '它發育成莖和葉。'),
      pair('The shoot grows upward.', '莖向上生長。')
    ] }),
    item({ id: 'radicle', en: 'Radicle', zh: '胚根', fn: 'The radicle is part of the embryo. It becomes the root, and it is the first part to emerge.', fnZh: '胚根是胚的一部分。它發育成根，而且是最先長出的部分。', rows: [
      pair('The radicle is part of the embryo.', '胚根是胚的一部分。'),
      pair('It becomes the root, and it is the first part to emerge.', '它發育成根，而且是最先長出的部分。'),
      pair('The root grows downward.', '根向下生長。')
    ] })
  ];
  const ROOT_ITEMS = [
    item({
      id: 'cap', en: 'Root cap', zh: '根冠',
      fn: 'The root cap is made of dead cells. It covers the tip of the root.',
      fnZh: '根冠由死細胞組成。它包在根的尖端。',
      rows: [
        pair('The root cap is made of dead cells.', '根冠由死細胞組成。'),
        pair('It covers the tip of the root.', '它包在根的尖端。')
      ]
    }),
    item({
      id: 'div', en: 'Region of cell division', zh: '細胞分裂區',
      fn: 'This is the apical meristem. Its cells multiply by mitotic cell division. A cell here has a thin cell wall, a nucleus, and dense cytoplasm. There is no vacuole. Making more cells is growth.',
      fnZh: '這裡是頂端分生組織。細胞以有絲分裂增殖。這裡的細胞有薄細胞壁、細胞核和濃密的細胞質，沒有液泡。細胞數目增加就是生長。',
      rows: [
        pair('This is the apical meristem.', '這裡是頂端分生組織。'),
        pair('Cells multiply by mitosis.', '細胞以有絲分裂增殖。'),
        pair('Thin cell wall, nucleus, dense cytoplasm, no vacuole.', '薄細胞壁、細胞核、濃密的細胞質，沒有液泡。'),
        pair('Making more cells is growth.', '細胞數目增加就是生長。')
      ]
    }),
    item({
      id: 'elong', en: 'Region of elongation', zh: '細胞伸長區',
      fn: 'The cells take in water by osmosis and form many small vacuoles. Their cell walls are thin. The cells get longer, and that pushes the root tip downwards. Cell enlargement is growth.',
      fnZh: '細胞藉滲透吸水，形成許多小液泡。細胞壁薄。細胞變長，把根尖向下推。細胞增大就是生長。',
      rows: [
        pair('Cells take in water by osmosis and form many small vacuoles.', '細胞藉滲透吸水，形成許多小液泡。'),
        pair('Their cell walls are thin.', '細胞壁薄。'),
        pair('The cells get longer and push the root tip downwards.', '細胞變長，把根尖向下推。'),
        pair('Cell enlargement is growth.', '細胞增大就是生長。')
      ]
    }),
    item({
      id: 'diff', en: 'Region of differentiation', zh: '細胞分化區',
      fn: 'Root hairs show that the cells have differentiated. Small vacuoles fuse into one large vacuole. More cellulose is added, so the walls become thicker and stronger. A core of xylem is already present. The cells become specialized. Differentiation is development.',
      fnZh: '根毛顯示細胞已經分化。小液泡融合成一個大液泡。細胞壁加上更多纖維素，變得較厚、較堅固。中央已有木質部。細胞成為特化細胞。分化就是發育。',
      rows: [
        pair('Root hairs show that the cells have differentiated.', '根毛顯示細胞已經分化。'),
        pair('Small vacuoles fuse into one large vacuole.', '小液泡融合成一個大液泡。'),
        pair('More cellulose makes the walls thicker and stronger.', '細胞壁加上更多纖維素，變得較厚、較堅固。'),
        pair('A core of xylem is already present.', '中央已有木質部。'),
        pair('The cells become specialized. Differentiation is development.', '細胞成為特化細胞。分化就是發育。')
      ]
    })
  ];
  const SHOOT_ITEMS = [
    item({
      id: 'div', en: 'Region of cell division', zh: '細胞分裂區',
      fn: 'The apical meristem is at the tip of the shoot. Its cells multiply by mitosis. A cell here has a thin cell wall, a nucleus, and dense cytoplasm. There is no vacuole. Making more cells is growth.',
      fnZh: '頂端分生組織在莖的尖端。細胞以有絲分裂增殖。這裡的細胞有薄細胞壁、細胞核和濃密的細胞質，沒有液泡。細胞數目增加就是生長。',
      rows: [
        pair('The apical meristem is at the tip of the shoot.', '頂端分生組織在莖的尖端。'),
        pair('Cells multiply by mitosis.', '細胞以有絲分裂增殖。'),
        pair('Thin cell wall, nucleus, dense cytoplasm, no vacuole.', '薄細胞壁、細胞核、濃密的細胞質，沒有液泡。'),
        pair('Making more cells is growth.', '細胞數目增加就是生長。')
      ]
    }),
    item({
      id: 'elong', en: 'Region of elongation', zh: '細胞伸長區',
      fn: 'The cells take in water by osmosis. Their walls are thin, and they get longer. Elongation pushes the shoot tip upwards. Cell enlargement is growth.',
      fnZh: '細胞藉滲透吸水。細胞壁薄，細胞變長。伸長把莖尖向上推。細胞增大就是生長。',
      rows: [
        pair('Cells take in water by osmosis.', '細胞藉滲透吸水。'),
        pair('Their walls are thin, and they get longer.', '細胞壁薄，細胞變長。'),
        pair('Elongation pushes the shoot tip upwards.', '伸長把莖尖向上推。'),
        pair('Cell enlargement is growth.', '細胞增大就是生長。')
      ]
    }),
    item({
      id: 'diff', en: 'Region of differentiation', zh: '細胞分化區',
      fn: 'Young leaves show that the cells have differentiated. Small vacuoles fuse into one large vacuole, and the walls become thicker and stronger. Xylem and phloem are already present. Differentiation is development.',
      fnZh: '幼葉顯示細胞已經分化。小液泡融合成一個大液泡，細胞壁變得較厚、較堅固。木質部和韌皮部已經出現。分化就是發育。',
      rows: [
        pair('Young leaves show that the cells have differentiated.', '幼葉顯示細胞已經分化。'),
        pair('Small vacuoles fuse into one large vacuole, and the walls become thicker and stronger.', '小液泡融合成一個大液泡，細胞壁變得較厚、較堅固。'),
        pair('Xylem and phloem are already present.', '木質部和韌皮部已經出現。'),
        pair('Differentiation is development.', '分化就是發育。')
      ]
    })
  ];
  const MERISTEM_ITEMS = [
    item({
      id: 'shoot', en: 'Apical meristem of the shoot', zh: '莖的頂端分生組織',
      fn: 'The apical meristem at the shoot tip produces primary growth. The shoot increases in length.',
      fnZh: '莖尖的頂端分生組織進行初生生長。莖的長度增加。',
      rows: [pair('Primary growth: increase in length.', '初生生長：長度增加。')]
    }),
    item({
      id: 'root', en: 'Apical meristem of the root', zh: '根的頂端分生組織',
      fn: 'The apical meristem at the root tip produces primary growth. The root increases in length.',
      fnZh: '根尖的頂端分生組織進行初生生長。根的長度增加。',
      rows: [pair('Primary growth: increase in length.', '初生生長：長度增加。')]
    }),
    item({
      id: 'lateral', en: 'Lateral meristem', zh: '側生分生組織',
      fn: 'The lateral meristem produces secondary growth. The stem and the root increase in girth.',
      fnZh: '側生分生組織進行次生生長。莖和根的粗度增加。',
      rows: [pair('Secondary growth: increase in girth.', '次生生長：粗度增加。')]
    })
  ];
  const TIP_TABLE = {
    heads: [pair('Region', '區域'), pair('What the cells do', '細胞做什麼'), pair('This is', '這是')],
    rows: [
      { id: 'cap', cells: cells([['Root cap', '根冠'], ['Dead cells cover the tip.', '死細胞包住尖端。'], ['Dead cells', '死細胞']]) },
      { id: 'div', cells: cells([['Cell division  R', '分裂區'], ['Thin wall, dense cytoplasm, no vacuole. Mitosis adds cells.', '薄壁、濃密細胞質、沒有液泡。有絲分裂增加細胞。'], ['Growth', '生長']]) },
      { id: 'elong', cells: cells([['Elongation  O', '伸長區'], ['Cells take in water and form many small vacuoles.', '細胞吸水，形成許多小液泡。'], ['Growth', '生長']]) },
      { id: 'diff', cells: cells([['Differentiation  D', '分化區'], ['One large vacuole, a thick wall, and root hairs.', '一個大液泡、厚壁，以及根毛。'], ['Development', '發育']]) }
    ]
  };
  const SHOOT_TABLE = {
    heads: [pair('Region', '區域'), pair('What the cells do', '細胞做什麼'), pair('This is', '這是')],
    rows: [
      { id: 'div', cells: cells([['Cell division  X', '分裂區'], ['Thin wall, dense cytoplasm, no vacuole.', '薄壁、濃密細胞質、沒有液泡。'], ['Growth', '生長']]) },
      { id: 'elong', cells: cells([['Elongation  Y', '伸長區'], ['Cells get longer and push the tip up.', '細胞變長，把尖端向上推。'], ['Growth', '生長']]) },
      { id: 'diff', cells: cells([['Differentiation  Z', '分化區'], ['Young leaves. Xylem and phloem.', '幼葉。木質部和韌皮部。'], ['Development', '發育']]) }
    ]
  };
  const SEED_TABLE = {
    heads: [pair('Part', '部分'), pair('What it is', '它是什麼'), pair('Role', '作用')],
    rows: [
      { id: 'testa', cells: cells([['Testa', '種皮'], ['Seed coat', '種子外皮'], ['Protects the embryo', '保護胚']]) },
      { id: 'hilum', cells: cells([['Hilum', '種臍'], ['A scar', '疤痕'], ['Where the seed was attached', '種子原來的連接處']]) },
      { id: 'micropyle', cells: cells([['Micropyle', '珠孔'], ['A pore', '小孔'], ['Water enters here', '水從這裡進入']]) },
      { id: 'cotyledon', cells: cells([['Cotyledon', '子葉'], ['Part of the embryo', '胚的一部分'], ['Stores food', '貯存養料']]) },
      { id: 'plumule', cells: cells([['Plumule', '胚芽'], ['Part of the embryo', '胚的一部分'], ['Becomes the shoot', '發育成莖和葉']]) },
      { id: 'radicle', cells: cells([['Radicle', '胚根'], ['Part of the embryo', '胚的一部分'], ['Becomes the root', '發育成根']]) }
    ]
  };
  const MERISTEM_TABLE = {
    heads: [pair('Meristem', '分生組織'), pair('Where', '位置'), pair('Growth', '生長')],
    rows: [
      { id: 'shoot', cells: cells([['Apical', '頂端'], ['Shoot tip', '莖尖'], ['Primary · length', '初生 · 長度']]) },
      { id: 'root', cells: cells([['Apical', '頂端'], ['Root tip', '根尖'], ['Primary · length', '初生 · 長度']]) },
      { id: 'lateral', cells: cells([['Lateral', '側生'], ['Older stem and root', '較老的莖和根'], ['Secondary · girth', '次生 · 粗度']]) }
    ]
  };

  const GERM_ITEMS = [
    item({ id: 'water', t: 0.02, en: '1 · Water enters', zh: '水分進入', fn: 'Water enters through the micropyle. The seed swells. Water is the medium for the enzyme reactions, and it carries food to the embryo.', fnZh: '水經珠孔進入。種子膨脹。水是酶反應的介質，並把養料運到胚。' }),
    item({ id: 'enzymes', t: 0.18, en: '2 · Enzymes', zh: '酶', fn: 'Water activates the enzymes. A suitable temperature lets the enzymes work. Oxygen is used in aerobic respiration, which releases energy for growth.', fnZh: '水活化酶。合適溫度讓酶能夠工作。氧用於需氧呼吸，釋放能量供生長。' }),
    item({ id: 'starch', t: 0.32, en: '3 · Starch hydrolyzed', zh: '澱粉被水解', fn: 'Insoluble food such as starch in the cotyledon is hydrolyzed into simple sugars.', fnZh: '子葉裡的澱粉等不溶性養料被水解成單糖。' }),
    item({ id: 'respire', t: 0.46, en: '4 · Respiration', zh: '呼吸作用', fn: 'The simple sugars are broken down in respiration. The energy is used for growth.', fnZh: '單糖在呼吸作用中分解。能量用於生長。' }),
    item({ id: 'radicle', t: 0.6, en: '5 · Radicle', zh: '胚根', fn: 'The radicle comes out near the micropyle and grows downwards. It becomes the root.', fnZh: '胚根在珠孔附近長出，並向下生長。它發育成根。' }),
    item({ id: 'plumule', t: 0.75, en: '6 · Plumule', zh: '胚芽', fn: 'The plumule grows upwards. It becomes the shoot.', fnZh: '胚芽向上生長。它發育成莖和葉。' }),
    item({ id: 'leaves', t: 0.9, en: '7 · Green leaves', zh: '綠葉', fn: 'The first green leaves open. The plant can now make food by photosynthesis.', fnZh: '第一片綠葉張開。植物此時可以藉光合作用製造養料。' })
  ];
  function germRegion(t) {
    return GERM_ITEMS[Math.min(6, Math.floor((t || 0) * 7 + 1e-6))];
  }
  const GERM_TABLE = {
    heads: [pair('Step', '步驟'), pair('What happens', '發生什麼')],
    rows: [
      { id: 'water', cells: cells([['1', '1'], ['Water enters through the micropyle.', '水經珠孔進入。']]) },
      { id: 'enzymes', cells: cells([['2', '2'], ['Water, warmth, and oxygen let the enzymes and respiration work.', '水、溫暖和氧讓酶和呼吸作用進行。']]) },
      { id: 'starch', cells: cells([['3', '3'], ['Starch is hydrolyzed into simple sugars.', '澱粉被水解成單糖。']]) },
      { id: 'respire', cells: cells([['4', '4'], ['Sugars are respired. Energy is used for growth.', '單糖用於呼吸。能量供生長。']]) },
      { id: 'radicle', cells: cells([['5', '5'], ['The radicle grows down.', '胚根向下長。']]) },
      { id: 'plumule', cells: cells([['6', '6'], ['The plumule grows up.', '胚芽向上長。']]) },
      { id: 'leaves', cells: cells([['7', '7'], ['Green leaves open.', '綠葉張開。']]) }
    ]
  };

  const SEC_ITEMS = [
    item({ id: 'bundles', t: 0.1, en: '1 · Primary vascular bundles', zh: '初生維管束', fn: 'Vascular bundles are arranged in a ring. Each bundle has primary phloem (outer), cambium (middle), and primary xylem (inner).', fnZh: '維管束排成一環。每個維管束由外至內為初生韌皮部、形成層和初生木質部。' }),
    item({ id: 'ring', t: 0.36, en: '2 · Cambium ring forms', zh: '形成層環形成', fn: 'Cells of the vascular cambium divide to form a continuous cambium ring.', fnZh: '維管形成層的細胞分裂，形成一個連續的形成層環。' }),
    item({ id: 'year1', t: 0.62, en: '3 · First year', zh: '第一年', fn: 'Cells of the cambium ring divide and differentiate to form secondary xylem inwards and secondary phloem outwards.', fnZh: '形成層環的細胞分裂並分化，向內形成次生木質部，向外形成次生韌皮部。' }),
    item({ id: 'year2', t: 0.88, en: '4 · Second year', zh: '第二年', fn: 'In the second year, a new layer of secondary xylem is added inside the cambium ring, increasing the girth further.', fnZh: '第二年，形成層環內側再添一層次生木質部，令莖的粗度進一步增加。' })
  ];
  function secRegion(t) {
    return SEC_ITEMS[t < 0.25 ? 0 : t < 0.5 ? 1 : t < 0.75 ? 2 : 3];
  }
  const SEC_TABLE = {
    heads: [pair('Layer', '構造'), pair('Produced by', '由何產生'), pair('Direction', '方向')],
    rows: [
      { id: 'divide', cells: cells([['Secondary xylem', '次生木質部'], ['Vascular cambium', '維管形成層'], ['Inwards', '向內']]) },
      { id: 'divide2', cells: cells([['Secondary phloem', '次生韌皮部'], ['Vascular cambium', '維管形成層'], ['Outwards', '向外']]) },
      { id: 'girth', cells: cells([['Result', '結果'], ['Mitotic cell division', '有絲分裂'], ['Increase in girth', '粗度增加']]) }
    ]
  };
  const RING_ITEMS = [
    item({ id: 'spring', en: 'Spring wood (early wood)', zh: '春材', fn: 'In spring and summer, conditions are warm and wet. The vascular cambium is active and forms larger, thin-walled xylem vessels, appearing as a light-coloured band.', fnZh: '春夏兩季溫暖濕潤，維管形成層活躍，形成較大、壁較薄的木質部導管，呈淺色環帶。', rows: [
      pair('Warm and wet conditions.', '溫暖濕潤的環境。'),
      pair('Larger, thin-walled xylem vessels (light band).', '較大、壁較薄的木質部導管（淺色帶）。')
    ] }),
    item({ id: 'autumn', en: 'Autumn wood (late wood)', zh: '秋材', fn: 'In autumn and winter, conditions are cool and dry. The vascular cambium is less active and forms smaller, thick-walled xylem vessels, appearing as a dark-coloured band.', fnZh: '秋冬兩季寒冷乾燥，維管形成層較不活躍，形成較小、壁較厚的木質部導管，呈深色環帶。', rows: [
      pair('Cool and dry conditions.', '寒冷乾燥的環境。'),
      pair('Smaller, thick-walled xylem vessels (dark band).', '較小、壁較厚的木質部導管（深色帶）。')
    ] }),
    item({ id: 'count', en: 'Annual ring & tree age', zh: '年輪與樹齡', fn: 'One light band (spring wood) and one dark band (autumn wood) together form one annual ring. Counting the rings estimates the age of the tree.', fnZh: '一條淺色春材加一條深色秋材組成一個年輪。數算年輪可估算樹木的年齡。', rows: [
      pair('1 light band + 1 dark band = 1 annual ring (1 year).', '1 條淺色帶 + 1 條深色帶 = 1 個年輪（1 年）。'),
      pair('Wider rings indicate better growing conditions.', '較寬的年輪代表該年生長條件較佳。')
    ] })
  ];
  const RING_TABLE = {
    heads: [pair('Wood', '木材'), pair('Season', '季節'), pair('Xylem vessels', '木質部導管')],
    rows: [
      { id: 'spring', cells: cells([['Spring wood (light)', '春材（淺色）'], ['Spring / summer', '春 / 夏'], ['Larger, thin-walled', '較大、壁較薄']]) },
      { id: 'autumn', cells: cells([['Autumn wood (dark)', '秋材（深色）'], ['Autumn / winter', '秋 / 冬'], ['Smaller, thick-walled', '較小、壁較厚']]) },
      { id: 'count', cells: cells([['Annual ring', '年輪'], ['1 year', '一年'], ['Estimates tree age', '估算樹齡']]) }
    ]
  };

  const AUXIN_ITEMS = [
    item({ id: 'made', t: 0.1, en: '1 · Made at the tip', zh: '在尖端製造', fn: 'Auxin diffuses from the region of cell division. Light is coming from one side. Both the root and the shoot are on this screen.', fnZh: '生長素從細胞分裂區擴散出來。光從一邊照來。根和莖同時在這個畫面裡。' }),
    item({ id: 'shade', t: 0.45, en: '2 · Shaded side', zh: '背光一側', fn: 'A higher auxin concentration builds up on the shaded side. This happens in the root and in the shoot.', fnZh: '背光一側的生長素濃度較高。根和莖都是這樣。' }),
    item({
      id: 'bend', t: 0.82, en: '3 · Opposite effects', zh: '作用相反',
      fn: 'The same higher concentration does opposite things. It inhibits elongation in the root, so the root bends away from the light. It stimulates elongation in the shoot, so the shoot bends towards the light.',
      fnZh: '同樣的較高濃度，作用卻相反。它抑制根的伸長，所以根彎離光源。它促進莖的伸長，所以莖彎向光源。',
      rows: [
        pair('The same higher concentration does opposite things.', '同樣的較高濃度，作用卻相反。'),
        pair('Root: higher auxin inhibits elongation, so the root bends away from the light.', '根：較高濃度抑制伸長，所以根彎離光源。'),
        pair('Shoot: higher auxin stimulates elongation, so the shoot bends towards the light.', '莖：較高濃度促進伸長，所以莖彎向光源。')
      ]
    })
  ];
  function auxinRegion(t) {
    const id = t < 0.33 ? 'made' : t < 0.66 ? 'shade' : 'bend';
    return AUXIN_ITEMS.find(row => row.id === id);
  }
  const AUXIN_TABLE = {
    heads: [pair('Organ', '器官'), pair('Shaded side', '背光一側'), pair('Elongation', '伸長')],
    rows: [
      { id: 'root', ids: ['bend'], cells: cells([['Root', '根'], ['Higher auxin', '生長素較高'], ['Inhibited', '被抑制']]) },
      { id: 'shoot', ids: ['bend'], cells: cells([['Shoot', '莖'], ['Higher auxin', '生長素較高'], ['Stimulated', '被促進']]) }
    ]
  };

  function drawGerm(ctx, w, h, api) {
    const step = Math.min(6, Math.floor((api.t || 0) * 7 + 1e-6));
    const p = clamp((api.t || 0) * 7 - step, 0, 1);
    const time = api.time || 0;
    const titles = ['Water enters  水分進入', 'Enzymes work  酶活動', 'Starch hydrolyzed  澱粉被水解', 'Respiration  呼吸作用', 'Radicle down  胚根向下', 'Plumule up  胚芽向上', 'Green leaves  綠葉'];
    caption(ctx, w, (step + 1) + ' · ' + titles[step]);
    const ground = Math.max(96, Math.min(h * 0.48, h - 96));
    // Brown soil below ground
    ctx.fillStyle = '#c8a679';
    ctx.fillRect(16, ground, w - 32, h - ground - 12);
    ctx.fillStyle = '#9e7a4f';
    ctx.fillRect(16, ground, w - 32, 4);
    const sx = Math.max(150, Math.min(w * 0.46, w - 130));
    const seedY = ground + 34;
    const swell = step === 0 ? 1 + 0.05 * (0.5 + 0.5 * Math.sin(time * 2.2)) : 1.04;
    const poreX = sx - 42 * swell;
    const poreY = seedY + 8;
    function seedShell() {
      ctx.beginPath();
      ctx.ellipse(sx, seedY, 48 * swell, 28 * swell, -0.18, 0, Math.PI * 2);
    }
    function seedFlesh() {
      ctx.beginPath();
      ctx.ellipse(sx + 2, seedY, 34 * swell, 19 * swell, -0.18, 0, Math.PI * 2);
    }
    const seedFade = step === 6 ? 0 : 1;
    if (seedFade > 0.01) {
      ctx.save();
      ctx.globalAlpha = seedFade;
      seedShell();
      ctx.fillStyle = '#c4533e';
      ctx.fill();
      ctx.strokeStyle = '#6e2a22';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      seedFlesh();
      ctx.fillStyle = '#f6e6c2';
      ctx.fill();
      disk(ctx, poreX, poreY, 3.4, '#2a1810', '#f6e6c2', 1);
      ctx.restore();
    }
    if (step === 0) {
      // Raindrops falling from above ground, then seeping down through soil to micropyle
      for (let i = 0; i < 5; i++) {
        const dp = (time * 0.65 + i * 0.2) % 1;
        const rx = poreX - 36 + i * 16;
        const ry = lerp(26, ground - 2, dp);
        disk(ctx, rx, ry, 3.5, 'rgba(70,158,214,0.9)', BLUE, 1);
      }
      for (let i = 0; i < 4; i++) {
        const sp = (time * 0.5 + i * 0.25) % 1;
        const x = lerp(poreX - 18, poreX - 2, sp);
        const y = lerp(ground + 4, poreY, smooth(sp));
        disk(ctx, x, y, 4.2, 'rgba(70,158,214,0.95)', BLUE, 1.1);
      }
      ctx.save();
      seedFlesh();
      ctx.clip();
      const rise = 8 + 10 * (0.5 + 0.5 * Math.sin(time * 1.8));
      ctx.fillStyle = 'rgba(70,158,214,0.62)';
      ctx.beginPath();
      ctx.ellipse(sx + 2, seedY + 16 - rise * 0.3, 30 * swell, rise, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      text(ctx, 'rain / water 雨水', poreX - 96, 36, { size: 13, weight: '700', color: BLUE });
    }
    if (step === 1) {
      const sunX = Math.max(34, sx - 118);
      const sunY = 54;
      for (let i = 0; i < 8; i++) {
        const a = time * 0.7 + i * Math.PI / 4;
        ctx.strokeStyle = '#e07a32';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sunX + Math.cos(a) * 18, sunY + Math.sin(a) * 18);
        ctx.lineTo(sunX + Math.cos(a) * 28, sunY + Math.sin(a) * 28);
        ctx.stroke();
      }
      disk(ctx, sunX, sunY, 13, '#f2b15a', '#c45c2a', 2);
      text(ctx, 'warmth 溫暖', sunX - 28, sunY + 34, { size: 13, weight: '700', color: '#c45c2a' });
      ctx.strokeStyle = '#e07a32';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const y0 = seedY - 16 + i * 12;
        for (let x = 0; x <= 40; x += 2) {
          const y = y0 + Math.sin(x * 0.32 + time * 5 + i) * 3.2;
          if (x === 0) ctx.moveTo(sx + 46, y);
          else ctx.lineTo(sx + 46 + x, y);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 4; i++) {
        const p = (time * 0.42 + i * 0.25) % 1;
        const x = lerp(Math.min(w - 24, sx + 128), poreX + 6, p);
        const y = lerp(seedY - 46 - (i % 2) * 12, poreY - 2, p);
        disk(ctx, x, y, 10, '#e7f6f2', TEAL, 1.5);
        text(ctx, 'O₂', x, y, { align: 'center', size: 10, weight: '700', color: TEAL });
      }
      text(ctx, 'oxygen 氧', Math.min(w - 78, sx + 78), seedY - 64, { size: 13, weight: '700', color: TEAL });
      ctx.save();
      seedFlesh();
      ctx.clip();
      ctx.fillStyle = 'rgba(70,158,214,0.38)';
      ctx.fillRect(sx - 36, seedY + 2, 74, 22);
      for (let i = 0; i < 5; i++) {
        disk(ctx, sx - 12 + i * 7 + Math.sin(time * 4 + i) * 2, seedY + Math.cos(time * 3 + i) * 3, 2.6, GOLD, '#8a5a12', 1);
      }
      ctx.restore();
    }
    if (step === 2) {
      ctx.save();
      seedFlesh();
      ctx.clip();
      for (let i = 0; i < 4; i++) {
        const split = (Math.sin(time * 2.2 + i) + 1) / 2;
        const gx = sx - 16 + i * 11;
        disk(ctx, gx - split * 4, seedY - 3, 5.5 - split * 1.5, '#e6c98a', '#8a7044', 1);
        disk(ctx, gx + split * 6, seedY + 5, 2.4, GOLD, '#8a5a12', 1);
      }
      ctx.restore();
    }
    if (step === 3) {
      for (let i = 0; i < 3; i++) {
        const p = (time * 0.45 + i * 0.33) % 1;
        const x = lerp(Math.min(w - 28, sx + 110), sx + 6, p);
        const y = lerp(seedY - 34, seedY + 2, p);
        disk(ctx, x, y, 9, '#e7f6f2', TEAL, 1.4);
        text(ctx, 'O₂', x, y, { align: 'center', size: 9, weight: '700', color: TEAL });
      }
      for (let i = 0; i < 3; i++) {
        const p = (time * 0.5 + i * 0.33) % 1;
        const x = sx + 16 + Math.sin(time * 2 + i) * 8;
        const y = lerp(seedY - 6, seedY - 62, p);
        disk(ctx, x, y, 9, '#f7f4ee', '#5b706b', 1.3);
        text(ctx, 'CO₂', x, y, { align: 'center', size: 8, weight: '700', color: '#5b706b' });
      }
      for (let i = 0; i < 4; i++) {
        const p = (time * 0.75 + i * 0.25) % 1;
        disk(ctx, lerp(sx + 4, sx - 6, p), lerp(seedY + 4, poreY + 18, p), 4, '#f6d56a', '#c45c2a', 1);
      }
      text(ctx, 'energy 能量', sx + 28, seedY + 30, { size: 13, weight: '700', color: '#c45c2a' });
      ctx.save();
      seedFlesh();
      ctx.clip();
      for (let i = 0; i < 5; i++) disk(ctx, sx - 14 + i * 7, seedY, 2.3, GOLD, '#8a5a12', 1);
      ctx.restore();
    }
    const axX = sx - 14, axY = seedY + 2;
    if (step === 4 || step === 5) {
      // embryo axis lying on the cotyledon, inside the seed
      ctx.save();
      seedFlesh();
      ctx.clip();
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(axX, axY);
      ctx.quadraticCurveTo((axX + poreX) / 2, poreY + 2, poreX + 6, poreY);
      ctx.stroke();
      disk(ctx, axX, axY, 4, '#d8e8b0', '#7d9a48', 1.4);
      ctx.restore();
    }
    if (step >= 4) {
      // 5: radicle grows out slowly; 7: its top moves to the base of the new shoot
      const grow = step === 4 ? smooth(p) : 1;
      const k7 = step === 6 ? smooth((p - 0.15) / 0.5) : 0;
      const bx = lerp(poreX + 6, sx, k7);
      const by = lerp(poreY, ground + 2, k7);
      const tipX = lerp(poreX + 4, sx + 4, grow);
      const tipY = lerp(poreY + 4, ground + 86, grow);
      ctx.strokeStyle = '#6b4f32';
      ctx.lineWidth = lerp(2.5, 4.5, grow);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(lerp(bx, sx - 16, grow), lerp(by, ground + 46, grow), tipX, tipY);
      ctx.stroke();
      if (step === 4 && p > 0.15 && p < 0.95) text(ctx, 'radicle 胚根', tipX + 12, tipY, { size: 12, weight: '700', color: '#6b4f32' });
    }
    const fullH = Math.min(72, ground - 24);
    if (step === 5) {
      // 6: plumule grows up slowly, hooked at the tip
      const g = smooth(p);
      // plumule starts where the radicle starts (same embryo axis)
      const x0 = axX, y0 = axY;
      const ex = lerp(axX + 2, sx - 6, g), ey = lerp(axY - 8, ground - 38, g);
      ctx.strokeStyle = '#7d9a48';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(lerp(x0 + 3, sx + 6, g), lerp(y0 - 4, ground - 8, g), ex, ey);
      if (g > 0.25) ctx.quadraticCurveTo(ex - 6, ey - 8 * g, ex - 10 * g, ey + 2);
      ctx.stroke();
      if (p > 0.2) text(ctx, 'plumule 胚芽', ex + 16, ey, { size: 12, weight: '700', color: '#5d7a30' });
    }
    if (step >= 6) {
      // 7: seed coat splits and falls off, cotyledons are lifted up and open, leaves grow, cotyledons shrink
      const split = smooth(p / 0.3);
      const lift = smooth((p - 0.15) / 0.5);
      const shrink = smooth((p - 0.6) / 0.4);
      const coatColor = '#c4533e';
      [[-1, Math.PI, Math.PI * 2], [1, 0, Math.PI]].forEach(([dir, a0, a1]) => {
        const hx = lerp(sx, sx + dir * 74, split);
        const hy = lerp(seedY, seedY + 12, split);
        const rot = lerp(-0.18, dir < 0 ? 0 : Math.PI, split);
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, 48 * 1.04 * lerp(1, 0.7, split), 28 * 1.04 * lerp(1, 0.55, split), 0, a0, a1);
        ctx.closePath();
        ctx.fillStyle = coatColor;
        ctx.fill();
        ctx.strokeStyle = '#6e2a22';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      });
      if (split > 0.95) text(ctx, 'seed coat falls off 種皮脫落', sx - 74, seedY + 34, { align: 'center', size: 12, weight: '700', color: '#8a3a2a' });
      // cotyledons ride up on the stem and open
      // Continuous stem from radicle top -> cotyledons -> shoot tip (no fading/separate parts)
      const cy = lerp(seedY, ground - fullH * 0.45, lift);
      const cx = sx;
      const topX = sx;
      const topY = lerp(ground - 38, ground - fullH, lift);
      const bX = lerp(poreX + 6, sx, lift);
      const bY = lerp(poreY, ground + 2, lift);
      ctx.strokeStyle = lift < 1 ? '#7d9a48' : '#2f7a4e';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bX, bY);
      ctx.quadraticCurveTo(lerp(bX + 4, sx, lift), (bY + cy) / 2, cx, cy);
      ctx.quadraticCurveTo(lerp(sx + 6, sx, lift), (cy + topY) / 2, topX, topY);
      if (lift < 0.9) {
        const hk = 1 - lift / 0.9;
        ctx.quadraticCurveTo(topX - 6 * hk, topY - 8 * hk, topX - 10 * hk, topY + 2 * hk);
      }
      ctx.stroke();
      const size = lerp(1, 0.55, shrink);
      const rx = 17 * size;
      const cotColor = mixColor('#f6e6c2', '#b9cf7a', lift);
      [-1, 1].forEach(dir => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-dir * 0.45 * lift);
        ctx.beginPath();
        ctx.ellipse(dir * rx, 0, rx, 11 * size, 0, 0, Math.PI * 2);
        ctx.fillStyle = cotColor;
        ctx.fill();
        ctx.strokeStyle = '#8a7a4a';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      });
      disk(ctx, cx, cy, 2.5, '#5f8f3e', '#5f8f3e', 1);
      if (lift > 0.3 && shrink < 0.5) text(ctx, 'cotyledons 子葉', cx + rx * 2 + 10, cy - 8, { size: 12, weight: '700', color: '#6b6a2a' });
      if (shrink >= 0.5) text(ctx, 'cotyledons shrink (food used) 子葉萎縮', cx + rx * 2 + 8, cy - 6, { size: 11, weight: '700', color: '#6b6a2a' });
      const lk = smooth((p - 0.5) / 0.5);
      if (lk > 0) {
        ctx.fillStyle = '#7dba6a';
        ctx.beginPath();
        ctx.ellipse(topX - fullH * 0.2 * lk, topY + fullH * 0.12, fullH * 0.2 * lk, fullH * 0.09 * lk, -0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(topX + fullH * 0.2 * lk, topY + fullH * 0.18, fullH * 0.2 * lk, fullH * 0.09 * lk, 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      if (p > 0.75) text(ctx, 'shoot tip 莖尖 · green leaves 綠葉', topX + 14, topY - 6, { size: 12, weight: '700', color: '#2f7a4e' });
    }
  }


  function drawSecondaryGrowth(ctx, w, h, api) {
    const t = clamp(api.t || 0, 0, 1);
    const step = t < 0.25 ? 0 : t < 0.5 ? 1 : t < 0.75 ? 2 : 3;
    const titles = [
      '1 · Primary vascular bundles  初生維管束',
      '2 · Cambium ring forms  形成層環形成',
      '3 · First year: secondary xylem & phloem  第一年：次生木質部與韌皮部',
      '4 · Second year: girth increases further  第二年：粗度進一步增加'
    ];
    caption(ctx, w, titles[step]);
    const cx = w * 0.35;
    const cy = Math.max(118, h * 0.5);
    const r0 = Math.min(w * 0.17, h * 0.23, 62);
    const y1 = smooth((t - 0.5) / 0.25);
    const y2 = smooth((t - 0.75) / 0.25);
    const outerR = r0 * (1 + 0.16 * y1 + 0.18 * y2);
    const camR = r0 * (0.62 + 0.12 * y1 + 0.15 * y2);
    const nBundles = 8;

    // Outer stem boundary
    disk(ctx, cx, cy, outerR, '#f7f5ef', '#203b37', 2);

    // Year 1 & Year 2 secondary phloem (outer) and secondary xylem (inner)
    if (y1 > 0.01) {
      const ph1R = camR + r0 * 0.13 * y1 + r0 * 0.07 * y2;
      disk(ctx, cx, cy, ph1R, '#8aaec8', '#5e829c', 1.2);
      const xy1In = r0 * (0.62 - 0.15 * y1);
      disk(ctx, cx, cy, camR, '#b8766a', '#8c4c42', 1.2);
      if (y2 > 0.01) {
        disk(ctx, cx, cy, camR, '#ddb3a8', '#b8766a', 1.2);
        disk(ctx, cx, cy, camR - r0 * 0.17 * y2, '#b8766a', '#8c4c42', 1);
      }
      disk(ctx, cx, cy, xy1In, '#f7f5ef', '#c9b8a8', 1);
    }

    // 8 vascular bundles (kept inside outerR)
    for (let i = 0; i < nBundles; i++) {
      const ang = (i / nBundles) * Math.PI * 2;
      const cos = Math.cos(ang), sin = Math.sin(ang);
      const phR = Math.min(outerR - r0 * 0.11, camR + r0 * 0.12 * y1 + r0 * 0.16 * y2 + r0 * 0.06);
      const px = cx + cos * phR;
      const py = cy + sin * phR;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, r0 * 0.1, r0 * 0.14, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fillStyle = '#5c85a6';
      ctx.fill();
      ctx.strokeStyle = '#36556e';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      const xInR = r0 * (0.5 - 0.08 * y1 - 0.06 * y2);
      const xx = cx + cos * xInR;
      const xy = cy + sin * xInR;
      ctx.save();
      ctx.translate(xx, xy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, r0 * 0.12, r0 * 0.13, 0, Math.PI * 0.5, Math.PI * 1.5);
      ctx.closePath();
      ctx.fillStyle = '#9c3d32';
      ctx.fill();
      ctx.strokeStyle = '#63221b';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      if (step === 0) {
        const kx = cx + cos * camR;
        const ky = cy + sin * camR;
        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(ang);
        ctx.fillStyle = '#d9a520';
        ctx.fillRect(-2.5, -r0 * 0.13, 5, r0 * 0.26);
        ctx.restore();
      }
    }

    if (t >= 0.25) {
      ctx.beginPath();
      ctx.arc(cx, cy, camR, 0, Math.PI * 2);
      ctx.strokeStyle = '#d9a520';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // Callout lines + non-clipping labels on the right
    const lx = cx + outerR + 18;
    const maxLW = Math.max(80, w - lx - 10);
    function callout(px, py, ty, label, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(lx - 4, ty);
      ctx.stroke();
      disk(ctx, px, py, 2.5, color, color, 1);
      text(ctx, label, lx, ty, { size: fitSize(ctx, label, maxLW, 11, 9), weight: '700', color: color });
    }
    if (step === 0) {
      callout(cx + camR + r0 * 0.08, cy - 10, cy - 36, 'Primary phloem 初生韌皮部', '#36556e');
      callout(cx + camR, cy, cy, 'Cambium 形成層', '#a67c1d');
      callout(cx + r0 * 0.48, cy + 10, cy + 36, 'Primary xylem 初生木質部', '#9c3d32');
    } else if (step === 1) {
      callout(cx + camR, cy, cy, 'Cambium ring 形成層環', '#a67c1d');
    } else {
      callout(cx + camR + r0 * 0.12, cy - 18, cy - 42, 'Primary & sec. phloem 韌皮部', '#36556e');
      callout(cx + camR, cy, cy, 'Cambium ring 形成層環', '#a67c1d');
      callout(cx + camR - r0 * 0.16, cy + 18, cy + 42, 'Secondary xylem 次生木質部', '#8c4c42');
    }
  }

  function drawAnnualRings(ctx, w, h, focus) {
    caption(ctx, w, 'Annual rings in a woody stem (T.S.)  木本莖的年輪（橫切面）');
    const on = id => focus === id;
    const cx = w * 0.35;
    const cy = Math.max(118, h * 0.5);
    const maxR = Math.min(w * 0.22, h * 0.3, 88);

    // Outer bark / cork + cortex + phloem
    disk(ctx, cx, cy, maxR + 9, '#6a2648', '#3b1228', 2);
    disk(ctx, cx, cy, maxR + 2, '#9ec9df', '#5a8ba6', 1.2);

    // 3 annual rings (microscope-style: light/open spring wood with large vessels, dark/dense autumn wood with small vessels)
    const rings = [
      { rOut: maxR, rMid: maxR * 0.9, rIn: maxR * 0.72 },
      { rOut: maxR * 0.72, rMid: maxR * 0.62, rIn: maxR * 0.44 },
      { rOut: maxR * 0.44, rMid: maxR * 0.35, rIn: maxR * 0.2 }
    ];
    rings.forEach(rg => {
      // Autumn wood (outer, smaller thick-walled vessels, darker)
      disk(ctx, cx, cy, rg.rOut, on('autumn') ? '#9fd4f5' : '#c99ab8', on('autumn') ? BLUE : '#6e3458', on('autumn') ? 2.2 : 1.1);
      // Spring wood (inner, larger thin-walled vessels, lighter)
      disk(ctx, cx, cy, rg.rMid, on('spring') ? '#d6efff' : '#f7edf4', on('spring') ? BLUE : '#a66b90', on('spring') ? 2.2 : 1);

      // Draw representative xylem vessel pores: larger in spring wood, smaller & denser in autumn wood
      const nSpr = Math.round(rg.rMid * 0.45);
      for (let i = 0; i < nSpr; i++) {
        const ang = (i / nSpr) * Math.PI * 2 + 0.1;
        const rr = (rg.rIn + rg.rMid) * 0.5;
        disk(ctx, cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, 2.6, '#ffffff', '#94527a', 0.8);
      }
      const nAut = Math.round(rg.rOut * 0.75);
      for (let i = 0; i < nAut; i++) {
        const ang = (i / nAut) * Math.PI * 2;
        const rr = (rg.rMid + rg.rOut) * 0.5;
        disk(ctx, cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, 1.3, '#f0dce8', '#5e2448', 0.8);
      }
    });

    // Radial medullary rays
    ctx.strokeStyle = 'rgba(110, 52, 88, 0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * (maxR * 0.2), cy + Math.sin(ang) * (maxR * 0.2));
      ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
      ctx.stroke();
    }

    // Central pith
    disk(ctx, cx, cy, maxR * 0.2, '#e8f3f8', '#5a3a52', 1.4);

    hot({ id: 'spring', x: cx - maxR * 0.85, y: cy - maxR * 0.85, w: maxR * 1.7, h: maxR * 1.7 });
    hot({ id: 'autumn', x: cx - maxR, y: cy - maxR, w: maxR * 2, h: maxR * 2 });
    hot({ id: 'count', x: cx - maxR * 0.25, y: cy - maxR * 0.25, w: maxR * 0.5, h: maxR * 0.5 });

    const lx = cx + maxR + 22;
    const maxLW = Math.max(80, w - lx - 10);
    function callout(px, py, ty, label, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(lx - 4, ty);
      ctx.stroke();
      disk(ctx, px, py, 2.5, color, color, 1);
      text(ctx, label, lx, ty, { size: fitSize(ctx, label, maxLW, 11, 9), weight: '700', color: color });
    }
    callout(cx + maxR * 0.8, cy - 12, cy - 36, 'Spring wood 春材 (large vessels)', on('spring') ? BLUE : '#8a4a72');
    callout(cx + maxR * 0.95, cy + 4, cy, 'Autumn wood 秋材 (small vessels)', on('autumn') ? BLUE : '#5e2448');
    callout(cx + maxR * 0.56, cy + 20, cy + 36, '3 rings = 3 years  3年輪 = 3年', on('count') ? BLUE : TEAL);
  }

  function drawAuxin(ctx, w, h, api) {
    const phase = (api.t || 0) < 0.33 ? 0 : (api.t || 0) < 0.66 ? 1 : 2;
    caption(ctx, w, ['Made at the tip  在尖端製造', 'Shaded side  背光較多', 'Opposite bends  相反彎曲'][phase]);
    const ground = Math.max(108, h - 62);
    const shootX = Math.max(148, w * 0.4);
    const rootX = Math.min(w - 56, Math.max(shootX + 100, w * 0.7));
    ctx.fillStyle = '#e7d3a4';
    ctx.fillRect(16, ground, w - 32, 8);
    text(ctx, 'light 光', 14, 40, { size: 12, weight: '700', color: '#c45c2a' });
    arrow(ctx, 68, 40, shootX - 56, 40, '#c45c2a', 2, 7);
    if (phase >= 1) text(ctx, 'shaded 背光', w - 12, 40, { align: 'right', size: 12, weight: '700', color: TEAL });
    function organ(cx, up) {
      const len = up ? Math.min(68, ground - 56) : Math.min(34, h - ground - 24);
      const bend = phase < 2 ? 0 : up ? -0.5 : 0.45;
      ctx.save();
      ctx.translate(cx, up ? ground : ground + 2);
      ctx.rotate(bend);
      ctx.strokeStyle = up ? '#2f7a4e' : '#6b4f32';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, up ? -len : len);
      ctx.stroke();
      disk(ctx, 0, up ? -len : len, 6, phase === 0 ? BLUE : '#fff', BLUE, 2);
      if (phase >= 1) {
        for (let i = 0; i < 3; i++) {
          const y = (up ? -len : len) + (up ? 1 : -1) * (11 + i * 10);
          disk(ctx, 12, y, 3, GOLD, '#a67c1d', 1);
        }
      }
      ctx.restore();
      text(ctx, up ? 'shoot 莖' : 'root 根', cx, up ? ground + 18 : Math.min(h - 12, ground + len + 16), { align: 'center', size: 12, weight: '700', color: TEAL });
    }
    organ(shootX, true);
    organ(rootX, false);
  }

  const ALL_TOPICS = [
    {
      id: 'seed', label: 'Seed 種子', title: 'Parts of a seed 種子的部分',
      tags: [
        { id: 'external', label: 'External 外部構造', hint: 'Click a part · 點選部分', items: SEED_EXT_ITEMS, table: SEED_EXT_TABLE, note: { en: 'External structure of a kidney bean (a dicotyledonous plant).', zh: '菜豆（雙子葉植物）的外部構造。' }, draw: function (ctx, w, h, api) { drawSeedExternal(ctx, w, h, api.focus); } },
        { id: 'internal', label: 'Internal 內部構造', hint: 'Click a part · 點選部分', items: SEED_ITEMS, table: SEED_TABLE, note: { en: 'This is an opened dicot seed. The testa is drawn open so the cotyledon and the embryo on it can be seen.', zh: '這是切開的雙子葉種子。種皮畫成打開，以便看見子葉和貼在上面的胚。' }, draw: function (ctx, w, h, api) { drawSeed(ctx, w, h, api.focus); } }
      ]
    },
    {
      id: 'root', label: 'Root tip 根尖', title: 'Regions of the root tip 根尖的區域',
      tags: [{ id: 'root', label: 'Root 根', hint: 'Click a region · 點選一個區域', items: ROOT_ITEMS, table: TIP_TABLE, note: { en: 'Cell division and cell enlargement are growth. Differentiation is development.', zh: '細胞分裂和細胞增大是生長。分化是發育。' }, draw: function (ctx, w, h, api) { drawRootTip(ctx, w, h, api.focus); } }]
    },
    {
      id: 'shoot', label: 'Shoot tip 莖尖', title: 'Regions of the shoot tip 莖尖的區域',
      tags: [{ id: 'shoot', label: 'Shoot 莖', hint: 'Click a region · 點選一個區域', items: SHOOT_ITEMS, table: SHOOT_TABLE, note: { en: 'Elongation here pushes the shoot tip upwards. Young leaves mark the region of differentiation.', zh: '這裡的伸長把莖尖向上推。幼葉標示細胞分化區。' }, draw: function (ctx, w, h, api) { drawShootTip(ctx, w, h, api.focus); } }]
    },
    {
      id: 'meristem', label: 'Meristems 分生組織', title: 'Primary and secondary growth 初生生長與次生生長',
      tags: [{ id: 'where', label: 'Where 位置', hint: 'Click a meristem · 點選分生組織', items: MERISTEM_ITEMS, table: MERISTEM_TABLE, draw: function (ctx, w, h, api) { drawMeristems(ctx, w, h, api.focus); } }]
    },
    {
      id: 'germ', label: 'Germination 萌發', title: 'Germination 萌發',
      tags: [{ id: 'steps', label: 'Steps 步驟', hint: 'Play or drag · 播放或拖動', video: true, duration: 21, items: GERM_ITEMS, region: germRegion, table: GERM_TABLE, draw: function (ctx, w, h, api) { drawGerm(ctx, w, h, api); } }]
    },
    {
      id: 'secondary', label: 'Secondary growth 次生生長', title: 'Secondary growth & annual rings 次生生長與年輪',
      tags: [
        { id: 'girth', label: 'Stem & root 莖和根', hint: 'Play or drag · 播放或拖動', video: true, duration: 12, items: SEC_ITEMS, region: secRegion, table: SEC_TABLE, note: { en: 'Secondary growth occurs in older dicot stems and roots.', zh: '次生生長發生在較老的雙子葉植物莖和根。' }, draw: function (ctx, w, h, api) { drawSecondaryGrowth(ctx, w, h, api); } },
        { id: 'rings', label: 'Annual rings 年輪', hint: 'Click a band · 點選環帶', items: RING_ITEMS, table: RING_TABLE, note: { en: 'Each annual ring consists of one light spring wood band and one dark autumn wood band.', zh: '每個年輪由一條淺色春材和一條深色秋材組成。' }, draw: function (ctx, w, h, api) { drawAnnualRings(ctx, w, h, api.focus); } }
      ]
    },
    {
      id: 'auxin', label: 'Auxin 生長素', title: 'Auxin in the root and the shoot 根和莖的生長素',
      tags: [{ id: 'both', label: 'Both 根和莖', hint: 'Both organs stay on the screen · 根和莖同時顯示', video: true, duration: 12, items: AUXIN_ITEMS, region: auxinRegion, table: AUXIN_TABLE, note: { en: 'Auxin diffuses from the region of cell division. The shaded side has the higher concentration.', zh: '生長素從細胞分裂區擴散出來。背光一側的濃度較高。' }, draw: function (ctx, w, h, api) { drawAuxin(ctx, w, h, api); } }]
    },
    {
      id: 'mass', label: 'Mass 質量', title: 'Fresh and dry mass 鮮重與乾重',
      tags: [
        { id: 'compare', label: 'Compare 比較', hint: 'Click fresh or dry · 點選鮮重或乾重', items: MASS_ITEMS, table: MASS_TABLE, draw: function (ctx, w, h, api) { drawMass(ctx, w, h, api.focus); } },
        { id: 'method', label: 'Method 步驟', hint: 'Play or drag · 播放或拖動', video: true, duration: 16, items: METHOD_ITEMS, region: methodRegion, note: { en: 'The picture uses a seedling. The same steps are used for the dead body of the organism being measured.', zh: '圖中用一株幼苗。量度任何生物時，都是對它的屍體用同樣的步驟。' }, draw: function (ctx, w, h, api) { drawMethod(ctx, w, h, api); } }
      ]
    },
    {
      id: 'conditions', label: 'Conditions 條件', title: 'Germination conditions 萌發條件',
      model2d: { btnLabel: 'Graph 圖表', panelLabel: 'GRAPH · 圖表', title: 'Water, Heat & Oxygen graphs 水、熱度與氧圖表', isGraph: true, draw: function (ctx, w, h) { drawConditionGraphs(ctx, w, h); } },
      tags: [
        { id: 'tubes', label: 'Tubes 試管', hint: 'Play the three days, or click a tube · 播放三天，或點選一管', video: true, duration: 9, counter: 'day', items: TUBE_ITEMS, table: TUBE_TABLE, note: PATTERN, draw: function (ctx, w, h, api) { drawTubes(ctx, w, h, api); } }
      ]
    },
    {
      id: 'annual', label: 'Annual 一年生', title: 'S-shaped curve  S 形曲線',
      model2d: { title: '2D plant model 植物模型', duration: 18, draw: function (ctx, w, h, t) { drawAnnualModel(ctx, w, h, { t: t }); } },
      tags: [
        {
          id: 'curve', label: 'Dry mass 乾質量', hint: 'Play or drag · 播放或拖動',
          video: true, duration: 18, items: ANNUAL_ITEMS, write: ANNUAL_WRITE, region: annualRegion, table: ANNUAL_TABLE,
          note: { en: 'The middle of the curve is S-shaped. The early dip and the final fall belong on the same curve.', zh: '曲線中段呈 S 形。初期的下降和最後的下降都在同一條曲線上。' },
          draw: function (ctx, w, h, api) { drawAnnual(ctx, w, h, api); }
        }
      ]
    },
    {
      id: 'humans', label: 'Humans 人類', title: 'Human curves 人類生長曲線',
      model2d: { title: '2D human model 人體模型', duration: 16, draw: function (ctx, w, h, t) { drawHumanModel(ctx, w, h, { t: t }); } },
      tags: [
        { id: 'overall', label: 'Overall 整體生長', video: true, duration: 16, hint: 'Play the 2D model · 播放 2D 模型', items: HUMAN_MODEL_ITEMS, table: SEX_TABLE, note: SCHEMATIC, draw: function (ctx, w, h, api) { drawOverallHuman(ctx, w, h, api.focus); } },
        { id: 'sexes', label: 'Sexes 性別', video: true, duration: 16, hint: 'Both curves stay on the screen · 兩條曲線同時顯示', items: SEX_ITEMS, table: SEX_TABLE, note: SCHEMATIC, draw: function (ctx, w, h, api) { drawSexes(ctx, w, h, api.focus); } },
        { id: 'parts', label: 'Body parts 部位', video: true, duration: 16, hint: 'Click a curve · 點選一條曲線', items: PART_ITEMS, table: PART_TABLE, note: SCHEMATIC, draw: function (ctx, w, h, api) { drawParts(ctx, w, h, api.focus); } }
      ]
    }
  ];

  const PART = window.GROWTH_PART || 'classroom';
  const PART_IDS = {
    structure: ['seed', 'root', 'shoot', 'meristem'],
    process: ['germ', 'secondary'],
    classroom: ['mass', 'conditions', 'annual', 'humans']
  };
  const TOPICS = ALL_TOPICS.filter(topic => (PART_IDS[PART] || PART_IDS.classroom).indexOf(topic.id) >= 0);

  const state = { topic: 0, tag: 0, label: null, panels: { model: true, model2d: true, text: true, note: true, table: true }, playT: 0, playing: false, play2d: false, speed: 1 };
  const $ = id => document.getElementById(id);
  const canvas = $('modelCanvas');

  function currentTopic() { return TOPICS[state.topic]; }
  function currentTag() { return currentTopic().tags[state.tag]; }
  function activeItem() {
    const tg = currentTag();
    if (tg.write && state.label === 'write') return tg.write;
    if (tg.region) return tg.region(state.playT || 0);
    const items = tg.items || [];
    return items.find(row => row.id === state.label) || items[0];
  }
  function ensureLabel() {
    const tg = currentTag();
    if (tg.region) return;
    const items = tg.items || [];
    if (items.length && !items.some(row => row.id === state.label)) state.label = items[0].id;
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
    tg.draw(ctx, w, h, { focus: act && act.id, t: state.playT || 0, time: animTime });
    paint2d();
  }

  function sync2d() {
    if (!model2dAvailable() || !$('scrub2d')) return;
    const t = state.playT || 0;
    $('scrub2d').value = String(Math.round(t * 1000));
    const running = currentTag().video ? state.playing : state.play2d;
    $('play2dBtn').textContent = running ? 'Pause 暫停' : 'Play 播放';
    $('stage2d').textContent = currentTopic().id === 'humans' ? 'Age 年齡 ' + (t * HUMAN_AGE_MAX).toFixed(1) : Math.round(t * 100) + '%';
  }
  function paint2d() {
    const c = $('model2dCanvas');
    if (!model2dShown() || !c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth || 400;
    const h = c.clientHeight || 300;
    if (w < 8 || h < 8) return;
    if (c.width !== Math.floor(w * dpr) || c.height !== Math.floor(h * dpr)) { c.width = Math.floor(w * dpr); c.height = Math.floor(h * dpr); }
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const saved = hots;
    hots = [];
    currentTopic().model2d.draw(ctx, w, h, state.playT || 0);
    hots = saved;
    sync2d();
  }
  function renderTopics() {
    $('topics').innerHTML = TOPICS.map((topic, i) =>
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
  function cell(en, zh) {
    return esc(en) + '<span class="zh">' + esc(zh) + '</span>';
  }
  function splitPoints(en, zh) {
    const cut = s => String(s || '').split(/(?<=[。！？])|(?<=[^0-9][.!?])\s+/).map(part => part.trim()).filter(Boolean);
    const english = cut(en);
    const chinese = cut(zh);
    const count = Math.max(english.length, chinese.length, 1);
    const points = [];
    for (let i = 0; i < count; i++) {
      if (!english[i] && !chinese[i]) continue;
      points.push(pair(english[i] || '', chinese[i] || ''));
    }
    return points;
  }
  function pointList(points) {
    return '<ul>' + points.map(row => {
      const hd = row.en === 'Advantage:' || row.en === 'Disadvantage:';
      return (hd ? '<li style="list-style:none;font-weight:700;margin-left:-16px;margin-top:6px;">' : '<li>') + cell(row.en, row.zh) + '</li>';
    }).join('') + '</ul>';
  }
  function renderLabels() {
    ensureLabel();
    const tg = currentTag();
    const act = activeItem();
    $('selection').hidden = true;
    $('videoBar').hidden = !tg.video;
    $('hint').textContent = tg.hint || 'Click a part · 點選部位';
    const note = (act && act.note) || tg.note;
    const points = act ? ((act.rows && act.rows.length) ? act.rows : splitPoints(act.fn, act.fnZh)) : [];
    $('modelLabel').innerHTML = act
      ? esc(act.en) + '<span class="sub">' + esc(act.zh) + '</span>'
      : '';
    $('lessonText').innerHTML = act
      ? '<h2>' + esc(act.en) + ' <span>' + esc(act.zh) + '</span></h2>' + pointList(points)
      : '';
    if ($('noteText')) $('noteText').innerHTML = note ? pointList(splitPoints(note.en, note.zh)) : '';
    const spec = tg.table;
    const rowId = act && act.id;
    $('tableText').innerHTML = spec
      ? '<table class="notes"><thead><tr>' + spec.heads.map(head => '<th>' + cell(head.en, head.zh) + '</th>').join('') + '</tr></thead><tbody>'
        + spec.rows.map(row => {
          const on = row.ids ? row.ids.indexOf(rowId) >= 0 : row.id === rowId;
          const sub = row.cells[0] && !row.cells[0].en && !row.cells[0].zh; const cls = [on ? 'on' : '', sub ? 'subrow' : ''].filter(Boolean).join(' '); return '<tr class="' + cls + '">' + row.cells.map((c, i) => '<' + (i === 0 ? 'th' : 'td') + '>' + cell(c.en, c.zh) + '</' + (i === 0 ? 'th' : 'td') + '>').join('') + '</tr>';
        }).join('')
        + '</tbody></table>'
      : '';
    const key = state.topic + ':' + state.tag + ':' + (act ? act.id : '');
    if (key !== textKey) {
      $('textPanel').scrollTop = 0;
      if ($('notePanel')) $('notePanel').scrollTop = 0;
    }
    textKey = key;
    shownId = act ? act.id : '';
    syncPlayhead();
  }
  function syncPlayhead() {
    const btn = $('playBtn');
    const tg = currentTag();
    if (btn) {
      btn.textContent = state.playing ? 'Pause 暫停' : 'Play 播放';
      btn.setAttribute('aria-pressed', String(!!state.playing));
    }
    if ($('scrub')) $('scrub').value = String(Math.round((state.playT || 0) * 1000));
    if (!tg.video) return;
    if (tg.counter === 'day') {
      $('stageCount').textContent = 'Day ' + Math.round((state.playT || 0) * 3) + ' / 3';
      return;
    }
    const act = activeItem();
    if (act && act.id === 'write') {
      $('stageCount').textContent = '寫法';
      return;
    }
    const items = tg.items || [];
    const idx = Math.max(0, items.findIndex(row => row.id === act.id));
    $('stageCount').textContent = (idx + 1) + ' / ' + items.length;
  }
  function tableAvailable() { return !!(currentTag() && currentTag().table); }
  function noteAvailable() {
    const tg = currentTag();
    const act = activeItem();
    return !!((act && act.note) || (tg && tg.note));
  }
  function model2dAvailable() { return !!currentTopic().model2d; }
  function model2dShown() { return model2dAvailable() && !!state.panels.model2d; }
  function panelShown(id) {
    if (id === 'model2d') return model2dShown();
    if (id === 'table') return tableAvailable() && !!state.panels.table;
    if (id === 'note') return noteAvailable() && !!state.panels.note;
    return !!state.panels[id];
  }
  function renderLayout() {
    const showTable = panelShown('table');
    const showNote = panelShown('note');
    $('modelPanel').hidden = !state.panels.model;
    const show2d = model2dShown() && !!$('model2dPanel');
    if ($('model2dPanel')) $('model2dPanel').hidden = !show2d;
    const m2d = currentTopic().model2d;
    const b2d = document.querySelector('[data-panel="model2d"]');
    if (b2d) {
      b2d.hidden = !model2dAvailable();
      if (m2d) b2d.textContent = m2d.btnLabel || '2D model 2D 模型';
    }
    const bModel = document.querySelector('[data-panel="model"]');
    if (bModel) bModel.textContent = (m2d && !m2d.isGraph) ? 'Graph 圖表' : 'Model 模型';
    if (m2d && $('model2dPanel')) {
      if ($('model2dTitle')) $('model2dTitle').textContent = m2d.title;
      const lbl = $('model2dPanel').querySelector('.panel-label');
      if (lbl) lbl.textContent = m2d.panelLabel || '2D MODEL · 2D 模型';
      const vb = $('model2dPanel').querySelector('.video-bar');
      if (vb) vb.hidden = !!m2d.isGraph;
      const ht = $('model2dPanel').querySelector('.hint');
      if (ht) ht.hidden = !!m2d.isGraph;
    }
    $('textPanel').hidden = !state.panels.text;
    $('tablePanel').hidden = !showTable;
    if ($('notePanel')) $('notePanel').hidden = !showNote;
    const tableBtn = document.querySelector('[data-panel="table"]');
    if (tableBtn) tableBtn.hidden = !tableAvailable();
    const noteBtn = document.querySelector('[data-panel="note"]');
    if (noteBtn) noteBtn.hidden = !noteAvailable();
    document.querySelectorAll('.toolbar [data-panel]').forEach(btn => {
      if (!btn.hidden) btn.setAttribute('aria-pressed', String(!!state.panels[btn.dataset.panel]));
    });
    const n = [state.panels.model, show2d, state.panels.text, showNote, showTable].filter(Boolean).length;
    const cols = ['1fr', '1fr', '1.12fr 0.88fr', '1.15fr 0.72fr 0.95fr', '1.02fr 0.74fr 0.58fr 1.2fr', '1fr 1fr 0.72fr 0.56fr 1fr'];
    $('workspace').style.gridTemplateColumns = cols[n] || '1fr';
  }
  function render() {
    renderTopics();
    renderTags();
    renderLabels();
    renderLayout();
    paint();
  }
  function openAt(topicIndex, tagIndex) {
    const sameTopic = topicIndex === state.topic;
    state.topic = topicIndex;
    state.tag = tagIndex;
    state.label = null;
    if (!sameTopic) state.playT = 0;
    state.playing = false;
    state.play2d = false;
    shownId = '';
    render();
  }
  function pickAt(x, y) {
    for (let i = hots.length - 1; i >= 0; i--) {
      const spot = hots[i];
      if (x < spot.x || x > spot.x + spot.w || y < spot.y || y > spot.y + spot.h) continue;
      if (spot.contains && !spot.contains(x, y)) continue;
      return spot;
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
  $('playBtn').onclick = () => {
    if (!currentTag().video) return;
    if (!state.playing && state.playT >= 0.999) state.playT = 0;
    if (state.label === 'write') state.label = null;
    state.playing = !state.playing;
    state.play2d = state.playing;
    syncPlayhead();
    sync2d();
  };
  $('replayBtn').onclick = () => {
    if (!currentTag().video) return;
    state.playT = 0;
    state.playing = true;
    state.label = null;
    shownId = '';
    renderLabels();
  };
  $('scrub').oninput = e => {
    if (!currentTag().video) return;
    state.playing = false;
    if (state.label === 'write') state.label = null;
    state.playT = Number(e.target.value) / 1000;
    renderLabels();
    paint();
  };
  document.querySelector('.toolbar').addEventListener('click', e => {
    const btn = e.target.closest('[data-panel]');
    if (!btn) return;
    const id = btn.dataset.panel;
    const next = !state.panels[id];
    if (!next && !['model', 'model2d', 'text', 'note', 'table'].some(k => k !== id && panelShown(k))) return;
    state.panels[id] = next;
    renderLayout();
    paint();
  });
  $('prevTopic').onclick = () => openAt((state.topic + TOPICS.length - 1) % TOPICS.length, 0);
  $('nextTopic').onclick = () => openAt((state.topic + 1) % TOPICS.length, 0);
  canvas.addEventListener('pointerdown', e => {
    const rect = canvas.getBoundingClientRect();
    const hit = pickAt(e.clientX - rect.left, e.clientY - rect.top);
    if (!hit) return;
    if (hit.id === 'plot') {
      state.playT = clamp((e.clientX - rect.left - hit.x) / hit.w, 0, 0.999);
      state.playing = false;
      if (state.label === 'write') state.label = null;
      renderLabels();
      paint();
      return;
    }
    if (typeof hit.t === 'number') {
      state.playT = hit.t;
      state.playing = false;
      state.label = hit.id === 'write' ? 'write' : null;
      renderLabels();
      paint();
      return;
    }
    if (hit.id && (currentTag().items || []).some(row => row.id === hit.id)) {
      state.label = hit.id;
      renderLabels();
      paint();
    }
  });
  if ($('play2dBtn')) $('play2dBtn').onclick = () => {
    if (currentTag().video) { $('playBtn').onclick(); return; }
    if (!state.play2d && state.playT >= 0.999) state.playT = 0;
    state.play2d = !state.play2d;
    state.playing = false;
    sync2d();
  };
  if ($('scrub2d')) $('scrub2d').oninput = e => {
    state.playing = false;
    state.play2d = false;
    if (state.label === 'write') state.label = null;
    state.playT = Number(e.target.value) / 1000;
    renderLabels();
    paint();
  };
  const SPEEDS = [0.5, 1, 1.5, 2];
  if ($('speedBtn')) $('speedBtn').onclick = () => {
    state.speed = SPEEDS[(SPEEDS.indexOf(state.speed) + 1) % SPEEDS.length];
    $('speedBtn').textContent = 'Speed 速度 ' + state.speed + '×';
  };
  window.addEventListener('resize', () => { paint(); });

  let lastNow = 0;
  function tick(now) {
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0;
    lastNow = now;
    if (state.playing || state.play2d) animTime += dt;
    const tg = currentTag();
    if (state.play2d && !tg.video && model2dShown()) {
      state.playT = Math.min(1, (state.playT || 0) + dt / (currentTopic().model2d.duration || 16));
      if (state.playT >= 1) state.play2d = false;
    }
    if (state.playing && tg.video) {
      state.playT = Math.min(1, (state.playT || 0) + dt * (state.speed || 1) / (tg.duration || 12));
      if (state.playT >= 1) state.playing = false;
      const id = activeItem().id;
      if (id !== shownId) renderLabels();
      else syncPlayhead();
    }
    try { paint(); } catch (e) {}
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
