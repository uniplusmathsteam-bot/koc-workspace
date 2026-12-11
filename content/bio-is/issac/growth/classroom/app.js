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
    const t = api.t || 0;
    const step = methodStep(t);
    const titles = [
      '1 · The organism is dead  生物已經死亡',
      '2 · Oven at 105°C  以 105°C 烘',
      '3 · Heat, weigh, heat again  烘、稱、再烘',
      '4 · Constant mass  恆定質量'
    ];
    caption(ctx, w, titles[step]);
    const ground = Math.min(h * 0.58, h - 78);
    const plantH = Math.min(70, h * 0.28);
    const stations = [w * 0.2, w * 0.5, w * 0.8];
    ctx.fillStyle = '#efe6d4';
    ctx.fillRect(24, ground, w - 48, 8);
    if (step === 0) seedling(ctx, stations[0], ground, plantH, true);
    text(ctx, 'dead 已死亡', stations[0], ground + 24, { align: 'center', size: 12, weight: '700', color: step === 0 ? BLUE : TEAL });
    const ow = Math.min(92, w * 0.16);
    const oh = Math.min(110, h * 0.36);
    oven(ctx, stations[1] - ow / 2, ground - oh, ow, oh, step >= 1);
    if (step >= 1) seedling(ctx, stations[1], ground - 18, plantH * 0.55, true);
    text(ctx, 'oven 烘箱', stations[1], ground + 24, { align: 'center', size: 12, weight: '700', color: step === 1 ? BLUE : TEAL });
    let reading = '—';
    let steady = false;
    if (step === 2) reading = t < 0.62 ? '3.2 g' : '2.6 g';
    if (step === 3) { reading = '2.6 g = 2.6 g'; steady = true; }
    scale(ctx, stations[2], ground - 36, reading, steady);
    text(ctx, step === 3 ? 'constant 恆定' : 'balance 天平', stations[2], ground + 24, { align: 'center', size: 12, weight: '700', color: step >= 2 ? BLUE : TEAL });
    if (step === 1) arrow(ctx, stations[0] + 28, ground - 30, stations[1] - ow / 2 - 8, ground - oh / 2, BLUE, 2, 8);
    if (step === 2) arrow(ctx, stations[1] + ow / 2 + 6, ground - 24, stations[2] - 36, ground - 24, BLUE, 2, 8);
    if (step === 3) {
      text(ctx, 'organic matter 有機物', w / 2, 40, { align: 'center', size: 14, weight: '700', color: GREEN });
    }
    hot({ id: 'dead', t: 0.08, x: stations[0] - 40, y: ground - plantH - 10, w: 80, h: plantH + 40 });
    hot({ id: 'oven', t: 0.36, x: stations[1] - ow / 2 - 8, y: ground - oh - 8, w: ow + 16, h: oh + 40 });
    hot({ id: 'constant', t: 0.88, x: stations[2] - 50, y: ground - 80, w: 100, h: 110 });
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
    const th = clamp(h - 112, 78, 230);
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
        ctx.fillStyle = 'rgba(90,150,210,0.28)';
        ctx.fillRect(x + 3, cotY - 40, tw - 6, 50);
        ctx.fillStyle = 'rgba(230,190,70,0.95)';
        ctx.fillRect(x + 3, cotY - 46, tw - 6, 8);
        text(ctx, 'oil 油', x + tw / 2, cotY - 56, { align: 'center', size: 11, weight: '700', color: GOLD });
      }
      roundRect(ctx, x + 5, cotY, tw - 10, 26, 4);
      ctx.fillStyle = spec.dry ? '#f6f1e4' : '#d9c7a2';
      ctx.fill();
      const seedY = spec.oil ? cotY - 16 : cotY + 8;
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
      text(ctx, spec.temp, x + tw / 2, top + 16, { align: 'center', size: 13, weight: '700', color: on ? BLUE : TEAL });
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
    caption(ctx, w, 'Germination and temperature  萌發與溫度');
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
    keyRow(ctx, w, [
      { id: 'head', label: 'Head 頭', color: BLUE },
      { id: 'body', label: 'Body 全身', color: GREEN },
      { id: 'repro', label: 'Reproductive 生殖', color: PINK }
    ], h - 12, focus);
  }
  function drawSexes(ctx, w, h, focus) {
    caption(ctx, w, 'Female and male  女與男');
    const plot = { x: 46, y: 32, w: Math.max(80, w - 62), h: Math.max(70, h - 108) };
    const yMin = 48;
    const yMax = 130;
    axes(ctx, plot, '身高', 'Age 年齡', [
      { v: 0, label: 'lower' },
      { v: 1, label: 'higher' }
    ], [0, 6, 12, 18], 18);
    function norm(age, sex) { return (sexHeight(age, sex) - yMin) / (yMax - yMin); }
    [
      { id: 'female', color: PINK, sex: 'f' },
      { id: 'male', color: BLUE, sex: 'm' }
    ].forEach(s => strokeSeries(ctx, plot, 18, age => norm(age, s.sex), s.color, focus === s.id ? 3.6 : 2.2));
    keyRow(ctx, w, [
      { id: 'female', label: 'Female 女', color: PINK },
      { id: 'male', label: 'Male 男', color: BLUE }
    ], h - 12, focus);
  }

  const MASS_ITEMS = [
    item({
      id: 'fresh', en: 'Fresh mass', zh: '鮮重',
      fn: 'Fresh mass is quick to measure, and the organism stays alive, so the same individual can be weighed again. The reading includes water. Water content changes, so fresh mass is a less accurate measure of growth.',
      fnZh: '鮮重量度快，生物仍然活著，所以同一個體可以再稱。讀數包含水分。含水量會改變，所以鮮重較不能準確表示生長。',
      rows: [
        pair('Advantage: quick, and the organism is not killed.', '優點：快速，而且不用殺死生物。'),
        pair('The same individual can be measured again.', '同一個體可以再次量度。'),
        pair('Disadvantage: the amount of water changes, so the reading does not show organic matter alone.', '缺點：水分會變，讀數不只反映有機物。')
      ]
    }),
    item({
      id: 'dry', en: 'Dry mass', zh: '乾重',
      fn: 'Dry mass measures the amount of organic matter, so it is more accurate. The organism is killed, and the same individual cannot be followed.',
      fnZh: '乾重量度有機物的量，所以較準確。生物會被殺死，不能追蹤同一個體。',
      rows: [
        pair('Advantage: it measures organic matter, and water content does not change the reading.', '優點：量度的是有機物，含水量不會改變讀數。'),
        pair('It is a more accurate measure of growth.', '它較準確地表示生長。'),
        pair('Disadvantage: the organism is killed, so one individual cannot be followed over time.', '缺點：生物被殺死，不能長期追蹤同一個體。')
      ]
    })
  ];
  const METHOD_ITEMS = [
    item({
      id: 'dead', t: 0.08, en: '1 · Dead', zh: '已經死亡',
      fn: 'The organism is dead before the dry mass is taken. The oven step uses this dead body.',
      fnZh: '量度乾重之前，生物已經死亡。烘箱這一步用的就是這具屍體。'
    }),
    item({
      id: 'oven', t: 0.36, en: '2 · 105°C', zh: '105°C',
      fn: 'Put the dead body in an oven at 105°C. The heat drives off the water.',
      fnZh: '把屍體放進 105°C 的烘箱。熱力把水分趕走。'
    }),
    item({
      id: 'weigh', t: 0.6, en: '3 · Weigh again', zh: '再稱',
      fn: 'Weigh it, heat it again, and weigh it again. In this example the reading falls from 3.2 g to 2.6 g while water is still leaving.',
      fnZh: '稱一次，再烘，再稱。這個例子裡，水分仍在離開，讀數由 3.2 g 降到 2.6 g。',
      rows: [
        pair('Weigh it, heat it again, and weigh it again.', '稱一次，再烘，再稱。'),
        pair('In this example the reading falls from 3.2 g to 2.6 g while water is still leaving.', '這個例子裡，水分仍在離開，讀數由 3.2 g 降到 2.6 g。'),
        pair('The gram readings are an example of the method. They are not a result from the notes.', '克數是方法的例子，不是筆記裡的實驗結果。')
      ]
    }),
    item({
      id: 'constant', t: 0.88, en: '4 · Constant mass', zh: '恆定質量',
      fn: 'Continue until a constant mass is recorded. Two readings match, at 2.6 g in this example. That constant mass is the dry mass. It measures the organic matter, so it is more accurate.',
      fnZh: '繼續到錄得恆定質量。這個例子裡，兩次讀數都是 2.6 g。這個恆定質量就是乾重。它量度有機物，所以較準確。',
      rows: [
        pair('Continue until a constant mass is recorded.', '繼續到錄得恆定質量。'),
        pair('Two readings match, at 2.6 g in this example.', '這個例子裡，兩次讀數都是 2.6 g。'),
        pair('That constant mass is the dry mass.', '這個恆定質量就是乾重。'),
        pair('It measures the organic matter, so it is more accurate.', '它量度有機物，所以較準確。'),
        pair('Constant mass means the water has been removed.', '恆定質量表示水分已經除去。')
      ]
    })
  ];
  function methodRegion(t) {
    const id = methodStep(t) === 0 ? 'dead' : methodStep(t) === 1 ? 'oven' : methodStep(t) === 2 ? 'weigh' : 'constant';
    return METHOD_ITEMS.find(row => row.id === id);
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
    heads: [pair('Measure', '量度'), pair('Advantage', '優點'), pair('Disadvantage', '缺點')],
    rows: [
      { id: 'fresh', cells: cells([['Fresh mass', '鮮重'], ['Quick. The organism stays alive.', '快速。生物仍然活著。'], ['Water content changes.', '含水量會改變。']]) },
      { id: 'dry', cells: cells([['Dry mass', '乾重'], ['Measures organic matter. More accurate.', '量度有機物。較準確。'], ['The organism is killed.', '生物被殺死。']]) }
    ]
  };
  const TUBE_TABLE = {
    heads: [pair('Tube', '試管'), pair('What it has', '管內有什麼'), pair('Result', '結果')],
    rows: [
      { id: 'all', cells: cells([['Complete', '齊全'], ['Water, oxygen, 25°C', '水、氧、25°C'], ['Germinates', '萌發']]) },
      { id: 'dry', cells: cells([['No water', '沒有水'], ['Oxygen, 25°C, dry cotton', '氧、25°C、乾棉花'], ['No radicle', '沒有胚根']]) },
      { id: 'oil', cells: cells([['No oxygen', '沒有氧'], ['Boiled water, oil, 25°C', '煮沸的水、油、25°C'], ['No radicle', '沒有胚根']]) },
      { id: 'cold', cells: cells([['Cold', '低溫'], ['Water, oxygen, 4°C', '水、氧、4°C'], ['No radicle', '沒有胚根']]) }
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
    ctx.lineTo(cx - 12, zTop + 10);
    ctx.moveTo(x - 28, zTop + 24);
    ctx.lineTo(cx + 12, zTop + 24);
    ctx.stroke();
    if (focus === 'diff') {
      text(ctx, 'xylem 木質部', x - 30, zTop + 44, { size: 11, weight: '700', color: '#d64545' });
      text(ctx, 'phloem 韌皮部', x - 30, zTop + 58, { size: 11, weight: '700', color: '#3d78c8' });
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
    const time = api.time || 0;
    const titles = ['Water enters  水分進入', 'Enzymes work  酶活動', 'Starch hydrolyzed  澱粉被水解', 'Respiration  呼吸作用', 'Radicle down  胚根向下', 'Plumule up  胚芽向上', 'Green leaves  綠葉'];
    caption(ctx, w, (step + 1) + ' · ' + titles[step]);
    const ground = Math.max(118, Math.min(h * 0.7, h - 40));
    ctx.fillStyle = '#e7d3a4';
    ctx.fillRect(16, ground, w - 32, 12);
    const sx = Math.max(150, Math.min(w * 0.46, w - 130));
    const seedY = ground - 42;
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
    if (step < 6) {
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
    }
    if (step === 0) {
      for (let i = 0; i < 5; i++) {
        const p = (time * 0.55 + i * 0.2) % 1;
        const x = lerp(poreX - 86, poreX - 2, p);
        const y = lerp(seedY - 70, poreY, smooth(p));
        disk(ctx, x, y, 5, 'rgba(70,158,214,0.95)', BLUE, 1.2);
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
      text(ctx, 'water 水', poreX - 92, seedY - 82, { size: 13, weight: '700', color: BLUE });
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
    if (step >= 4) {
      const tip = ground + (step === 4 ? 32 : 44);
      ctx.strokeStyle = '#6b4f32';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(step < 6 ? poreX + 6 : sx, step < 6 ? poreY : ground - 2);
      ctx.quadraticCurveTo(sx - 16, ground + 8, sx + 4, tip);
      ctx.stroke();
    }
    if (step === 5) {
      ctx.strokeStyle = '#7d9a48';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx + 8, seedY - 10);
      ctx.quadraticCurveTo(sx + 20, seedY - 40, sx + 4, seedY - 64);
      ctx.stroke();
    }
    if (step >= 6) seedling(ctx, sx, ground, Math.min(84, ground - 28), false);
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
      tags: [{ id: 'seed', label: 'Seed 種子', hint: 'Click a part · 點選部分', items: SEED_ITEMS, table: SEED_TABLE, note: { en: 'This is an opened dicot seed. The testa is drawn open so the cotyledon and the embryo on it can be seen.', zh: '這是切開的雙子葉種子。種皮畫成打開，以便看見子葉和貼在上面的胚。' }, draw: function (ctx, w, h, api) { drawSeed(ctx, w, h, api.focus); } }]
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
      tags: [
        { id: 'tubes', label: 'Tubes 試管', hint: 'Play the three days, or click a tube · 播放三天，或點選一管', video: true, duration: 9, counter: 'day', items: TUBE_ITEMS, table: TUBE_TABLE, note: PATTERN, draw: function (ctx, w, h, api) { drawTubes(ctx, w, h, api); } },
        { id: 'temp', label: 'Temperature 溫度', hint: 'Click 5°C, 25°C, or 45°C · 點選 5°C、25°C 或 45°C', items: TEMP_ITEMS, table: TEMP_TABLE, note: PATTERN, draw: function (ctx, w, h, api) { drawTemp(ctx, w, h, api.focus); } }
      ]
    },
    {
      id: 'annual', label: 'Annual 一年生', title: 'S-shaped curve  S 形曲線',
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
      tags: [
        { id: 'parts', label: 'Body parts 部位', hint: 'Click a curve · 點選一條曲線', items: PART_ITEMS, table: PART_TABLE, note: SCHEMATIC, draw: function (ctx, w, h, api) { drawParts(ctx, w, h, api.focus); } },
        { id: 'sexes', label: 'Sexes 性別', hint: 'Both curves stay on the screen · 兩條曲線同時顯示', items: SEX_ITEMS, table: SEX_TABLE, note: SCHEMATIC, draw: function (ctx, w, h, api) { drawSexes(ctx, w, h, api.focus); } }
      ]
    }
  ];

  const PART = window.GROWTH_PART || 'classroom';
  const PART_IDS = {
    structure: ['seed', 'root', 'shoot', 'meristem'],
    process: ['germ', 'auxin'],
    classroom: ['mass', 'conditions', 'annual', 'humans']
  };
  const TOPICS = ALL_TOPICS.filter(topic => (PART_IDS[PART] || PART_IDS.classroom).indexOf(topic.id) >= 0);

  const state = { topic: 0, tag: 0, label: null, panels: { model: true, text: true, note: true, table: true }, playT: 0, playing: false };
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
    return '<ul>' + points.map(row => '<li>' + cell(row.en, row.zh) + '</li>').join('') + '</ul>';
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
          return '<tr class="' + (on ? 'on' : '') + '">' + row.cells.map((c, i) => '<' + (i === 0 ? 'th' : 'td') + '>' + cell(c.en, c.zh) + '</' + (i === 0 ? 'th' : 'td') + '>').join('') + '</tr>';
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
  function panelShown(id) {
    if (id === 'table') return tableAvailable() && !!state.panels.table;
    if (id === 'note') return noteAvailable() && !!state.panels.note;
    return !!state.panels[id];
  }
  function renderLayout() {
    const showTable = panelShown('table');
    const showNote = panelShown('note');
    $('modelPanel').hidden = !state.panels.model;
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
    const n = [state.panels.model, state.panels.text, showNote, showTable].filter(Boolean).length;
    const cols = ['1fr', '1fr', '1.12fr 0.88fr', '1.15fr 0.72fr 0.95fr', '1.02fr 0.74fr 0.58fr 1.2fr'];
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
    syncPlayhead();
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
    if (!next && !['model', 'text', 'note', 'table'].some(k => k !== id && panelShown(k))) return;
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
  window.addEventListener('resize', () => { paint(); });

  let lastNow = 0;
  function tick(now) {
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0;
    lastNow = now;
    animTime += dt;
    const tg = currentTag();
    if (state.playing && tg.video) {
      state.playT = Math.min(1, (state.playT || 0) + dt / (tg.duration || 12));
      if (state.playT >= 1) state.playing = false;
      const id = activeItem().id;
      if (id !== shownId) renderLabels();
      else syncPlayhead();
    }
    paint();
    requestAnimationFrame(tick);
  }

  render();
  requestAnimationFrame(tick);
})();
