(function () {
  'use strict';

  const BLUE = '#176eaa';
  const INK = '#1c2b28';
  const TEAL = '#1f6b5a';
  const ORANGE = '#d0892f';
  const NAVY = '#2c6f97';
  const PINK = '#9b4d6a';
  const NUC = '#6f9b88';
  const PURPLE = '#6b2d8a';

  function clamp(t, a, b) { return Math.max(a, Math.min(b, t)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function mixHex(a, b, t) {
    const p = (h, i) => parseInt(h.slice(i, i + 2), 16);
    const c = [1, 3, 5].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * clamp(t, 0, 1)));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  }

  function line(part, color, pts, width) {
    return { part: part, color: color, pts: pts, width: width || 6 };
  }
  function dot(part, color, x, y, z, r) {
    return { part: part, color: color, pts: [[x, y, z]], dot: true, r: r || 6 };
  }
  function labelAt(part, text, x, y, z, size) {
    const item = { part: part, text: text, pts: [[x, y, z]] };
    if (size) item.size = size;
    return item;
  }
  function ring(part, color, cx, cy, cz, rx, ry, axis, width) {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      if (axis === 'z') pts.push([cx + c * rx, cy + s * ry, cz]);
      else if (axis === 'y') pts.push([cx + c * rx, cy, cz + s * ry]);
      else pts.push([cx, cy + c * rx, cz + s * ry]);
    }
    return line(part, color, pts, width || 2);
  }
  function helix(part, color, len, amp, turns, phase, x0, z0, bow, width) {
    const pts = [];
    const n = 42;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const y = -len / 2 + u * len;
      const a = phase + u * turns * Math.PI * 2;
      pts.push([x0 + Math.cos(a) * amp + Math.sin(u * Math.PI) * (bow || 0), y, z0 + Math.sin(a) * amp]);
    }
    return line(part, color, pts, width || 8);
  }
  function placedHelix(part, color, len, amp, turns, phase, x0, y0, z0, bow, lean, width) {
    const pts = [];
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const y = -len / 2 + u * len;
      const a = phase + u * turns * Math.PI * 2;
      const up = 1 - u * 2;
      pts.push([
        x0 + Math.cos(a) * amp + Math.sin(u * Math.PI) * (bow || 0) + up * (lean || 0),
        y0 + y,
        z0 + Math.sin(a) * amp
      ]);
    }
    return line(part, color, pts, width || 7);
  }
  function splitY(mesh, yCut, upperPart, upperColor) {
    const lower = [];
    const upper = [];
    mesh.pts.forEach(p => (p[1] < yCut ? upper : lower).push(p));
    if (lower.length && upper.length) upper.push(lower[0]);
    const out = [];
    if (lower.length > 1) out.push(line(mesh.part, mesh.color, lower, mesh.width));
    if (upper.length > 1) out.push(line(upperPart, upperColor, upper, mesh.width));
    return out.length ? out : [mesh];
  }
  function pointOn(path, dist) {
    let acc = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const span = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
      if (acc + span >= dist || i === path.length - 1) {
        const t = clamp((dist - acc) / span, 0, 1);
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      }
      acc += span;
    }
    return path[path.length - 1].slice();
  }
  function pathLength(path) {
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      total += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]);
    }
    return total || 1;
  }
  function helixRibbon(path, amp, turns, phase) {
    const total = pathLength(path);
    const n = 84;
    const samples = [];
    let nx = 1, ny = 0, nz = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const d = t * total;
      const p = pointOn(path, d);
      const ahead = pointOn(path, Math.min(total, d + total / n));
      const behind = pointOn(path, Math.max(0, d - total / n));
      let tx = ahead[0] - behind[0], ty = ahead[1] - behind[1], tz = ahead[2] - behind[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      const dotn = nx * tx + ny * ty + nz * tz;
      nx -= tx * dotn; ny -= ty * dotn; nz -= tz * dotn;
      let nl = Math.hypot(nx, ny, nz);
      if (nl < 0.001) { nx = ty; ny = -tx; nz = 0; nl = Math.hypot(nx, ny, nz) || 1; }
      nx /= nl; ny /= nl; nz /= nl;
      const bx = ty * nz - tz * ny;
      const by = tz * nx - tx * nz;
      const bz = tx * ny - ty * nx;
      const ang = phase + t * turns * Math.PI * 2;
      const c = Math.cos(ang) * amp;
      const s = Math.sin(ang) * amp;
      samples.push({
        t: t,
        p: [p[0] + nx * c + bx * s, p[1] + ny * c + by * s, p[2] + nz * c + bz * s]
      });
    }
    return samples;
  }
  function helixAlong(part, color, path, amp, turns, phase, width) {
    return line(part, color, helixRibbon(path, amp, turns, phase).map(s => s.p), width || 8);
  }
  function miniX(part, color, x, y, z, h) {
    const a = h * 0.46;
    return [
      line(part, color, [[x - 5, y - a, z], [x, y, z + 1], [x + 5, y + a, z]], 3.2),
      line(part, color, [[x + 5, y - a, z], [x, y, z + 1], [x - 5, y + a, z]], 3.2),
      dot(part, INK, x, y, z + 3, 2.4)
    ];
  }
  function xChrom(part, color, x, y, h, spread) {
    return [
      helixAlong(part, color, [[x - spread, y - h, 5], [x, y, 0], [x + spread * 0.72, y + h, 5]], 4.2, 1.7, 0.2, 5),
      helixAlong(part, color, [[x + spread, y - h, -5], [x, y, 0], [x - spread * 0.72, y + h, -5]], 4.2, 1.7, Math.PI, 5),
      dot(part, INK, x, y, 5, 3.1)
    ];
  }

  function buildChromatin() {
    return [
      ring('nucleus', NUC, 0, 0, 0, 78, 52, 'z', 2),
      ring('nucleus', NUC, 0, 0, 0, 78, 36, 'y', 1.6),
      ring('nucleus', NUC, 0, 0, 0, 52, 36, 'x', 1.6),
      helix('fibre', TEAL, 108, 14, 2.6, 0.4, -6, 0, 26, 9),
      dot('centromere', INK, 8, 0, 4, 6)
    ];
  }
  function buildChromatid() {
    return [
      helix('sisterA', TEAL, 120, 9, 3, 0.2, -12, 4, 8, 8),
      helix('sisterB', NAVY, 120, 9, 3, Math.PI, 12, -4, -8, 8),
      dot('centromere', INK, 0, 0, 6, 7)
    ];
  }
  function armHelix(len, amp, turns, phase, down) {
    const pts = [];
    const n = Math.max(32, Math.round(len / 2));
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const a = phase + u * turns * Math.PI * 2;
      const y = (down ? 1 : -1) * u * len;
      pts.push([
        (Math.cos(a) - Math.cos(phase)) * amp,
        y,
        (Math.sin(a) - Math.sin(phase)) * amp
      ]);
    }
    return pts;
  }
  function spinArm(pts, ang) {
    const c = Math.cos(ang), s = Math.sin(ang);
    return pts.map(p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]);
  }
  function chromosomeMeshes(qColor) {
    const amp = 4.2;
    const tilt = 0.74;
    const tealShort = spinArm(armHelix(52, amp, 1.25, 0.2, false), -tilt);
    const tealLong = spinArm(armHelix(108, amp, 2.4, 0.2, true), -tilt);
    const navyShort = spinArm(armHelix(52, amp, 1.25, Math.PI, false), tilt);
    const navyLong = spinArm(armHelix(108, amp, 2.4, Math.PI, true), tilt);
    return [
      line('chromatid', TEAL, tealShort, 8),
      line('chromatid', qColor, tealLong, 8),
      line('sister', NAVY, navyShort, 8),
      line('sister', NAVY, navyLong, 8),
      dot('centromere', INK, 0, 0, 10, 7)
    ];
  }
  function buildChromosome() { return chromosomeMeshes(TEAL); }

  const ROD = '#5c6b74';
  function rod(part, color, x, top, bottom, width) {
    return line(part, color, [[x, top, 0], [x, bottom, 0]], width || 6);
  }
  function karyoHeight(key) {
    if (key === 'X') return 36;
    if (key === 'Y') return 14;
    return 46 - (key - 1) * 1.45;
  }
  function karyoSlots(sex, trisomy21) {
    const slots = [];
    for (let n = 1; n <= 22; n++) {
      slots.push({ n: n, label: String(n), count: trisomy21 && n === 21 ? 3 : 2, h: karyoHeight(n), sex: false });
    }
    const xRod = { n: 23, label: 'X', count: 1, h: karyoHeight('X'), sex: true };
    const yRod = { n: 23, label: 'Y', count: 1, h: karyoHeight('Y'), sex: true };
    if (sex === 'xy') slots.push(xRod, yRod);
    else if (sex === 'xo') slots.push(xRod);
    else if (sex === 'xxy') slots.push(xRod, Object.assign({}, xRod), yRod);
    else slots.push(xRod, Object.assign({}, xRod));
    return slots;
  }
  function drawKaryoChart(spec) {
    const meshes = [];
    const cols = spec.cols || 8;
    karyoSlots(spec.sex, spec.trisomy21).forEach((slot, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = spec.x + (col - (cols - 1) / 2) * spec.colW;
      const base = spec.y + row * spec.rowH;
      const part = spec.partFor(slot);
      const gap = slot.count === 3 ? spec.gap * 1.55 : spec.gap;
      const span = (slot.count - 1) * gap;
      for (let k = 0; k < slot.count; k++) {
        const rx = x - span / 2 + k * gap;
        meshes.push(rod(part, spec.color, rx, base - slot.h, base, spec.thick));
      }
      meshes.push(labelAt(part, slot.label, x, base + 16, 0, spec.font || 13));
    });
    if (spec.title) meshes.push(labelAt(spec.titlePart, spec.title, spec.x, spec.y - 58, 0, 18));
    return meshes;
  }
  function buildKaryotype() {
    return drawKaryoChart({
      sex: 'xy',
      trisomy21: false,
      x: 0,
      y: -72,
      colW: 44,
      rowH: 62,
      gap: 7,
      thick: 6.5,
      color: ROD,
      font: 13,
      partFor: function (slot) { return slot.n === 23 ? 'set23' : 'set' + slot.n; }
    });
  }
  function buildExamples() {
    const charts = {
      female: { title: 'Female karyotype', sex: 'xx', cols: 8 },
      male: { title: 'Male karyotype', sex: 'xy', cols: 8 },
      down: { title: 'Down syndrome', sex: 'xx', trisomy21: true, cols: 8 },
      klinefelter: { title: 'Klinefelter syndrome', sex: 'xxy', cols: 9 },
      turner: { title: 'Turner syndrome', sex: 'xo', cols: 8 }
    };
    const id = charts[state.label] ? state.label : 'female';
    const chart = charts[id];
    return drawKaryoChart({
      sex: chart.sex,
      trisomy21: !!chart.trisomy21,
      cols: chart.cols,
      x: 0,
      y: -64,
      colW: chart.cols === 9 ? 40 : 46,
      rowH: 64,
      gap: 7.5,
      thick: 7,
      color: ROD,
      font: 14,
      title: chart.title,
      titlePart: id,
      partFor: function (slot) {
        if (id === 'down') return slot.n === 21 ? 'down' : 'downBody';
        if (id === 'klinefelter') return slot.sex ? 'klinefelter' : 'klinefelterBody';
        if (id === 'turner') return slot.sex ? 'turner' : 'turnerBody';
        if (id === 'male') return slot.sex ? 'male' : 'maleBody';
        return slot.sex ? 'female' : 'femaleBody';
      }
    });
  }

  function setLabel(n) {
    if (n === 23) {
      return {
        id: 'set23', en: 'Set 23 · male, two haploid', zh: '第23組 · 男，兩個單倍體',
        fn: 'Two haploid sex chromosomes, not a matched pair. In a male, one is the long X and the other is the short Y.',
        fnZh: '兩條單倍體性染色體，不是一對一樣長的。男性一條長的是 X，一條短的是 Y。'
      };
    }
    if (n === 21) {
      return {
        id: 'set21', en: 'Set 21 · diploid pair', zh: '第21組 · 二倍體',
        fn: 'A homologous pair, one chromosome from each parent. An extra chromosome 21 is Down syndrome, written 2n+1.',
        fnZh: '一對同源染色體，分別來自父母。第21號多一條是唐氏綜合症，寫成 2n+1。'
      };
    }
    if (n === 1) {
      return {
        id: 'set1', en: 'Set 1 · diploid pair', zh: '第1組 · 二倍體',
        fn: 'The largest autosome pair. Two chromosomes of the same size and the same gene loci. Sets 1–22 are all diploid pairs.',
        fnZh: '最大的一對體染色體。兩條大小相同、基因位點相同。第1–22組都是二倍體。'
      };
    }
    const band = n <= 5 ? 'large' : n <= 12 ? 'medium' : 'small';
    const bandZh = n <= 5 ? '較大' : n <= 12 ? '中等' : '較小';
    return {
      id: 'set' + n,
      en: 'Set ' + n + ' · diploid pair',
      zh: '第' + n + '組 · 二倍體',
      fn: 'A ' + band + ' homologous pair. Two chromosomes, one from each parent. A body cell counts both.',
      fnZh: '一對' + bandZh + '的同源染色體。兩條，分別來自父母。體細胞裡兩條都算。'
    };
  }

  function drawCross(u) {
    const approach = ease(u / 0.3);
    const cross = ease((u - 0.28) / 0.22);
    const swap = ease((u - 0.48) / 0.22);
    const apart = ease((u - 0.7) / 0.3);
    const gap = lerp(92, 42, approach) + apart * 38;
    const lean = lerp(0, 16, cross) * (1 - apart * 0.8);
    const h = 48;
    const spread = 15;
    const y = 6;
    const L = -gap;
    const R = gap;
    const meshes = [ring('cell', '#9fbfb4', 0, 8, 0, 168, 92, 'z', 1.6)];
    function chromatid(part, color, cx, sign, leanAmt, phase, tip) {
      const path = [
        [cx - sign * spread + leanAmt, y - h, 5],
        [cx + leanAmt * 0.12, y, 0],
        [cx + sign * spread * 0.72 + leanAmt, y + h, 5]
      ];
      const mesh = helixAlong(part, color, path, 3.6, 1.55, phase, 5.4);
      if (!tip) return [mesh];
      return splitY(mesh, y - 10, 'swap', tip);
    }
    meshes.push.apply(meshes, chromatid('left', TEAL, L, -1, 0, 0.2, null));
    meshes.push.apply(meshes, chromatid('left', TEAL, L, 1, lean, Math.PI, mixHex(TEAL, ORANGE, swap)));
    meshes.push.apply(meshes, chromatid('right', ORANGE, R, -1, -lean, 0.2, mixHex(ORANGE, TEAL, swap)));
    meshes.push.apply(meshes, chromatid('right', ORANGE, R, 1, 0, Math.PI, null));
    meshes.push(dot('centromere', INK, L, y, 8, 5.5));
    meshes.push(dot('centromere', INK, R, y, 8, 5.5));
    if (cross > 0.18) meshes.push(dot('chiasma', BLUE, 0, y - 22, 14, 4 + cross * 4));
    return meshes;
  }
  function drawAssort(u) {
    const a = ease(clamp(u / 0.3, 0, 1));
    const b = ease(clamp((u - 0.3) / 0.26, 0, 1));
    const c = ease(clamp((u - 0.58) / 0.42, 0, 1));
    const tealY = lerp(lerp(-40, -10, a), -84, c);
    const orangeY = lerp(lerp(40, 10, a), 84, c);
    const navyOri = lerp(lerp(36, 12, a), -16, b);
    const pinkOri = lerp(lerp(-36, -12, a), 16, b);
    const navyY = lerp(navyOri, -84, c);
    const pinkY = lerp(pinkOri, 84, c);
    const flipping = b > 0.04 && c < 0.18;
    return [].concat(
      ring('cell', '#9fbfb4', 0, 0, 0, 132, 108, 'z', 1.5),
      line('equator', '#8aafa3', [[-108, 0, 0], [108, 0, 0]], 2.4),
      xChrom('long', TEAL, -50, tealY, 24, 11),
      xChrom('long', ORANGE, -24, orangeY, 24, 11),
      xChrom('short', flipping ? BLUE : NAVY, 28, navyY, 16, 8),
      xChrom('short', flipping ? BLUE : PINK, 54, pinkY, 16, 8)
    );
  }
  function drawFert(u) {
    const swim = ease(clamp(u / 0.42, 0, 1));
    const fuse = ease(clamp((u - 0.4) / 0.28, 0, 1));
    const done = ease(clamp((u - 0.68) / 0.32, 0, 1));
    const ovumX = -28;
    const sx = lerp(118, ovumX, swim);
    const sy = lerp(18, 0, swim);
    const head = lerp(16, 0, fuse);
    const hx = lerp(sx, ovumX + 12, fuse);
    const hy = sy * (1 - fuse);
    const spermColor = swim > 0.08 && done < 0.35 ? BLUE : NAVY;
    const radius = lerp(44, 52, done);
    const meshes = [
      ring('ovum', '#c98462', ovumX, 0, 0, radius, radius, 'z', 3.2),
      placedHelix('ovum', TEAL, 40, 5, 1.7, 0.3, ovumX - 10, 0, 0, 0, 0, 5)
    ];
    if (fuse < 0.96) {
      const hr = Math.max(head, 2);
      meshes.push(ring('sperm', spermColor, lerp(sx, ovumX, fuse * 0.85), hy, 0, hr, hr, 'z', 3));
      if (fuse < 0.65) {
        const tail = lerp(40, 12, swim);
        const tx = sx + head;
        meshes.push(line('sperm', spermColor, [[tx, sy, 0], [tx + tail * 0.5, sy + 7, 0], [tx + tail, sy - 3, 0]], 2.6));
      }
    }
    meshes.push(placedHelix('sperm', spermColor, lerp(24, 40, done), lerp(3.6, 5, done), 1.6, Math.PI, hx, hy, 0, 0, 0, 5));
    if (done > 0.04) meshes.push(ring('zygote', BLUE, ovumX, 0, 0, radius + 14 * done, radius + 14 * done, 'z', 2.4));
    return meshes;
  }
  function drawMutation(u) {
    const change = ease(clamp((u - 0.2) / 0.26, 0, 1));
    const settle = ease(clamp((u - 0.5) / 0.28, 0, 1));
    const qColor = mixHex(mixHex(TEAL, BLUE, change), PURPLE, settle);
    const meshes = chromosomeMeshes(qColor);
    if (change > 0.12 && settle < 0.92) {
      meshes.push(dot('allele', BLUE, 34, 48, 12, 5 + Math.sin(change * Math.PI) * 3));
    }
    return meshes;
  }

  const TOPICS = [
    {
      id: 'structure',
      label: 'Chromatin 染色質',
      title: 'Chromatin, chromatid, chromosome',
      tags: [
        {
          id: 'chromatin', label: 'Chromatin 染色質', build: buildChromatin, fit: 1.45,
          labels: [
            { id: 'fibre', en: 'Chromatin fibre', zh: '染色質絲', fn: 'Loose, twisted DNA with protein. One fibre is still one chromosome, not yet visible as a separate rod.', fnZh: '鬆而扭的 DNA 加蛋白質。一條絲仍是一條染色體，間期還看不見獨立的棒。' },
            { id: 'nucleus', en: 'Nucleus', zh: '細胞核', fn: 'The envelope holds the chromatin. Separate chromosomes are not visible while it is intact.', fnZh: '核膜包住染色質。核膜還在時，看不見一條條染色體。' },
            { id: 'centromere', en: 'Centromere', zh: '著絲點', fn: 'One centromere counts as one chromosome, even while the fibre is uncoiled.', fnZh: '一個著絲點算一條染色體，即使染色質尚未收緊。' }
          ]
        },
        {
          id: 'chromatid', label: 'Chromatid 染色單體', build: buildChromatid, fit: 1.35,
          labels: [
            { id: 'sisterA', en: 'Sister chromatid', zh: '姊妹染色單體', fn: 'One of the two copies made when DNA replicates in S. It is not a second chromosome.', fnZh: 'S 期複製出來的其中一份。它不是第二條染色體。' },
            { id: 'sisterB', en: 'The other sister', zh: '另一條姊妹', fn: 'The identical copy lying beside the first. Two sisters, still one chromosome.', fnZh: '旁邊那份相同的複本。兩條姊妹，仍是一條染色體。' },
            { id: 'centromere', en: 'Centromere', zh: '著絲點', fn: 'Holds the two sister chromatids together. 1 centromere = 1 chromosome.', fnZh: '把兩條姊妹連在一起。1 個著絲點 = 1 條染色體。' }
          ]
        },
        {
          id: 'chromosome', label: 'Chromosome 染色體', build: buildChromosome, fit: 1.05,
          view: { yaw: 0.18, pitch: -0.06 },
          labels: [
            { id: 'chromatid', en: 'Chromatid', zh: '染色單體', fn: 'One DNA copy in this X. Two chromatids, still one chromosome while they share a centromere.', fnZh: '這條 X 裡的一份 DNA。兩條染色單體共用一個著絲點時，仍是一條染色體。' },
            { id: 'sister', en: 'Sister chromatid', zh: '姊妹染色單體', fn: 'The matching copy made in S. Count chromatids after replication, not extra chromosomes.', fnZh: 'S 期做出來的相同複本。複製後數染色單體，不要多數染色體。' },
            { id: 'centromere', en: 'Centromere', zh: '著絲點', fn: '1 centromere = 1 chromosome. Count this, not the two chromatids.', fnZh: '1 個著絲點 = 1 條染色體。數著絲點，不要數兩條染色單體。' }
          ]
        }
      ]
    },
    {
      id: 'karyotype',
      label: 'Karyotype 核型',
      title: '23 sets · diploid then haploid',
      tags: [
        {
          id: 'sets', label: '23 sets 二十三組', build: buildKaryotype, view: { yaw: 0, pitch: 0 }, fit: 1.05,
          labels: Array.from({ length: 23 }, function (_, i) { return setLabel(i + 1); })
        },
        {
          id: 'examples', label: 'Examples 例子', build: buildExamples, view: { yaw: 0, pitch: 0 }, fit: 1.12,
          labels: [
            { id: 'female', en: 'Female karyotype', zh: '女性核型', fn: '22 pairs, then two X chromosomes of the same length. Written XX. 2n = 46.', fnZh: '22 對，然後兩條一樣長的 X。寫成 XX。2n = 46。' },
            { id: 'male', en: 'Male karyotype', zh: '男性核型', fn: '22 pairs, then one long X and one short Y. Written XY. 2n = 46.', fnZh: '22 對，然後一條長的 X 和一條短的 Y。寫成 XY。2n = 46。' },
            { id: 'down', en: 'Down syndrome', zh: '唐氏綜合症', fn: 'Chromosome 21 is three rods, not a pair. Written 2n+1. The sex chromosomes here are XX.', fnZh: '第 21 號是三條，不是一對。寫成 2n+1。這裡的性染色體是 XX。' },
            { id: 'klinefelter', en: 'Klinefelter syndrome', zh: '克氏綜合症', fn: 'Sex chromosomes are XXY. An extra X. Written 2n+1, 47 chromosomes.', fnZh: '性染色體是 XXY。多一條 X。寫成 2n+1，47 條染色體。' },
            { id: 'turner', en: 'Turner syndrome', zh: '特納綜合症', fn: 'Only one X, no Y. Written 2n−1, 45 chromosomes.', fnZh: '只有一條 X，沒有 Y。寫成 2n−1，45 條染色體。' }
          ]
        }
      ]
    },
    {
      id: 'variation',
      label: 'Variation 變異',
      title: 'Four sources of genetic variation',
      tags: [
        {
          id: 'cross', label: 'Crossing over 交叉互換', video: true, duration: 10, draw: drawCross, fit: 1.08,
          view: { yaw: 0.16, pitch: -0.06 },
          stages: [
            { t: 0, en: 'Homologues approach', zh: '同源染色體靠近', fn: 'In prophase I the two homologues move side by side. Each is two sister chromatids.', fnZh: '前期 I，兩條同源染色體並排。每條有兩條姊妹染色單體。' },
            { t: 0.28, en: 'Chiasma', zh: '交叉', fn: 'Non-sister chromatids cross above the centromere. Sisters do not swap with each other.', fnZh: '非姊妹染色單體在著絲點上方交叉。不是姊妹互相交換。' },
            { t: 0.48, en: 'Segments swap', zh: '片段互換', fn: 'The crossed tips exchange alleles. The colours trade places.', fnZh: '交叉的末端互換等位基因。顏色對調。' },
            { t: 0.72, en: 'Recombinant chromatids', zh: '重組染色單體', fn: 'The homologues move apart. Each keeps its own centromere, and one chromatid is now mixed.', fnZh: '同源染色體分開。每條仍有自己的著絲點，其中一條染色單體已經混合。' }
          ]
        },
        {
          id: 'assort', label: 'Assortment 獨立分配', video: true, duration: 9, draw: drawAssort, fit: 1.08,
          view: { yaw: 0.2, pitch: -0.08 },
          stages: [
            { t: 0, en: 'Pairs move to the equator', zh: '移到赤道', fn: 'At metaphase I each homologous pair lines up on its own.', fnZh: '中期 I，每一對同源染色體自己排到赤道。' },
            { t: 0.3, en: 'Independent orientation', zh: '獨立取向', fn: 'The short pair turns to face the other way. The long pair does not follow it.', fnZh: '短的一對轉到另一個方向。長的一對沒有跟著轉。' },
            { t: 0.58, en: 'A new combination', zh: '新組合', fn: 'One pole receives the long teal chromosome with the short blue one. The other pole receives orange with pink. The short pair could have faced the opposite way.', fnZh: '一極得到長的青色和短的藍色。另一極是橙色和粉色。短的一對本來也可以朝向相反方向。' }
          ]
        },
        {
          id: 'fert', label: 'Fertilization 隨機受精', video: true, duration: 8, draw: drawFert, fit: 1.12,
          view: { yaw: 0.35, pitch: -0.18 },
          stages: [
            { t: 0, en: 'Two haploid gametes', zh: '兩個單倍體配子', fn: 'The ovum and the sperm each carry one set. Which sperm meets the ovum is not fixed.', fnZh: '卵和精子各帶一組。哪一個精子遇上卵，並非預定。' },
            { t: 0.4, en: 'Fertilisation', zh: '受精', fn: 'The sperm enters the ovum and brings its chromosome in.', fnZh: '精子進入卵，把它的染色體帶進去。' },
            { t: 0.68, en: 'Zygote', zh: '合子', fn: 'The two sets join. n + n = 2n, and the diploid number is restored.', fnZh: '兩組合在一起。n + n = 2n，回復二倍體。' }
          ]
        },
        {
          id: 'mutation', label: 'Mutation 突變', video: true, duration: 8, draw: drawMutation, fit: 1.28,
          view: { yaw: 0.55, pitch: -0.25 },
          stages: [
            { t: 0, en: 'Original chromosome', zh: '原來的染色體', fn: 'Before the change, both helices still carry the parental allele.', fnZh: '改變之前，兩條螺旋仍帶親代的等位基因。' },
            { t: 0.22, en: 'The DNA changes', zh: 'DNA 改變', fn: 'A new sequence appears on one chromatid. The blue stretch is that change.', fnZh: '一條染色單體上出現新的序列。藍色那一段就是改變。' },
            { t: 0.52, en: 'A new allele', zh: '新等位基因', fn: 'The purple chromatid carries a new allele. Mutation is the only source of a brand-new allele. One centromere, still one chromosome.', fnZh: '紫色那條染色單體帶新的等位基因。全新的等位基因只來自突變。著絲點仍是一個，所以仍是一條染色體。' }
          ]
        }
      ]
    }
  ];

  const state = {
    topic: 0, tag: 0, label: null,
    panels: { model: true, text: true },
    yaw: 0.55, pitch: -0.25, zoom: 1,
    playT: 0, playing: false
  };
  const $ = (id) => document.getElementById(id);
  const canvas = $('modelCanvas');
  let hit = [];
  let drag = null;
  let stageName = '';
  let lastNow = 0;

  function topic() { return TOPICS[state.topic]; }
  function tag() { return topic().tags[state.tag]; }
  function currentLabel() {
    if (tag().video) {
      const stages = tag().stages;
      let s = stages[0];
      stages.forEach(st => { if ((state.playT || 0) + 0.001 >= st.t) s = st; });
      return s;
    }
    return tag().labels.find(l => l.id === state.label) || (tag().id === 'sets'
      ? { id: '', en: '23 sets', zh: '二十三組', fn: 'Click a pair to mark it. Sets 1–22 are diploid homologues. Set 23 is two haploid sex chromosomes: a long X and a short Y.', fnZh: '點選一組來標示。第1–22組是二倍體同源染色體。第23組是兩條單倍體性染色體：長的 X 和短的 Y。' }
      : tag().labels[0]);
  }
  function highlighted(part) {
    if (tag().video) return false;
    return part === state.label;
  }

  function project(pt) {
    const x = pt[0], y = pt[1], z = pt[2];
    const cyaw = Math.cos(state.yaw), syaw = Math.sin(state.yaw);
    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
    const x1 = x * cyaw + z * syaw;
    const z1 = -x * syaw + z * cyaw;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    const f = 640 / (640 + z2);
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 320;
    const scale = Math.min(w, h) / 300 * state.zoom * (tag().fit || 1);
    return [w / 2 + x1 * scale * f, h / 2 + 6 + y2 * scale * f, z2];
  }

  function meshesNow() {
    return tag().video ? tag().draw(state.playT || 0) : tag().build();
  }

  function paint() {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 320;
    const bw = Math.max(1, Math.floor(w * dpr));
    const bh = Math.max(1, Math.floor(h * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const drawn = meshesNow().map(m => {
      const p = m.pts.map(project);
      const z = p.reduce((s, q) => s + q[2], 0) / p.length;
      return { m: m, p: p, z: z };
    }).sort((a, b) => a.z - b.z);
    hit = [];
    drawn.forEach(d => {
      const on = highlighted(d.m.part);
      const color = on ? BLUE : d.m.color;
      if (d.m.text) {
        ctx.fillStyle = on ? BLUE : '#5b706b';
        ctx.font = '600 ' + (d.m.size || 12) + 'px Arial, "PingFang HK", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(d.m.text, d.p[0][0], d.p[0][1]);
        hit.push({ part: d.m.part, x: d.p[0][0], y: d.p[0][1], r: 12 });
        return;
      }
      if (d.m.dot) {
        const depth = 640 / (640 + d.p[0][2]);
        const r = Math.max(2, d.m.r * depth * (on ? 1.25 : 1));
        ctx.beginPath();
        ctx.fillStyle = color;
        ctx.arc(d.p[0][0], d.p[0][1], r, 0, Math.PI * 2);
        ctx.fill();
        hit.push({ part: d.m.part, x: d.p[0][0], y: d.p[0][1], r: r + 8 });
        return;
      }
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = (d.m.width || 5) * (on ? 1.35 : 1);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      d.p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]));
      ctx.stroke();
      if (!tag().video) {
        for (let i = 1; i < d.p.length; i++) {
          const a = d.p[i - 1], b = d.p[i];
          const steps = 8;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            hit.push({ part: d.m.part, x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, r: 18 });
          }
        }
      }
    });
    if (topic().id === 'structure') {
      let anchor = null;
      drawn.forEach(d => {
        if (anchor || !highlighted(d.m.part) || d.m.text) return;
        anchor = d.m.dot ? d.p[0] : d.p[Math.floor((d.p.length - 1) / 2)];
      });
      if (anchor) drawCallout(ctx, anchor[0], anchor[1], currentLabel(), w, h);
    }
  }

  function roundBox(ctx, x, y, bw, bh, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + bw, y, x + bw, y + bh, r);
    ctx.arcTo(x + bw, y + bh, x, y + bh, r);
    ctx.arcTo(x, y + bh, x, y, r);
    ctx.arcTo(x, y, x + bw, y, r);
    ctx.closePath();
  }
  function drawCallout(ctx, ax, ay, lab, w, h) {
    ctx.save();
    const line1 = lab.en;
    const line2 = '(' + lab.zh + ')';
    ctx.font = '600 15px Arial, "PingFang HK", sans-serif';
    const w1 = ctx.measureText(line1).width;
    ctx.font = '15px Arial, "PingFang HK", sans-serif';
    const w2 = ctx.measureText(line2).width;
    const boxW = Math.max(w1, w2) + 22;
    const boxH = 48;
    const gap = 26;
    let bx = ax > w * 0.42 ? ax - boxW - gap : ax + gap;
    let by = ay - boxH / 2;
    bx = Math.max(8, Math.min(w - boxW - 8, bx));
    by = Math.max(8, Math.min(h - boxH - 8, by));
    const edgeX = ax < bx ? bx : (ax > bx + boxW ? bx + boxW : bx + boxW / 2);
    const edgeY = Math.max(by + 8, Math.min(by + boxH - 8, ay));
    ctx.beginPath();
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 1.5;
    ctx.moveTo(edgeX, edgeY);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.beginPath();
    ctx.fillStyle = '#fff';
    ctx.arc(ax, ay, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    roundBox(ctx, bx, by, boxW, boxH, 8);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = BLUE;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#172942';
    ctx.font = '600 15px Arial, "PingFang HK", sans-serif';
    ctx.fillText(line1, bx + 11, by + 16);
    ctx.font = '15px Arial, "PingFang HK", sans-serif';
    ctx.fillStyle = '#243e53';
    ctx.fillText(line2, bx + 11, by + 34);
    ctx.restore();
  }

  function syncPlayhead() {
    const btn = $('playBtn');
    btn.textContent = state.playing ? 'Pause 暫停' : 'Play 播放';
    btn.setAttribute('aria-pressed', String(!!state.playing));
    $('scrub').value = String(Math.round((state.playT || 0) * 1000));
    if (tag().video) {
      const stages = tag().stages;
      const lab = currentLabel();
      const idx = Math.max(0, stages.indexOf(lab));
      $('stageCount').textContent = (idx + 1) + ' / ' + stages.length;
    }
  }

  function renderTopics() {
    $('topics').innerHTML = TOPICS.map((t, i) =>
      '<button type="button" data-topic="' + i + '" aria-pressed="' + (i === state.topic) + '">' + t.label + '</button>'
    ).join('');
  }
  function renderTags() {
    $('modelTitle').textContent = topic().title;
    $('tags').innerHTML = topic().tags.map((t, i) =>
      '<button type="button" data-tag="' + i + '" aria-pressed="' + (i === state.tag) + '">' + t.label + '</button>'
    ).join('');
  }
  function renderLabels() {
    const lab = currentLabel();
    const video = !!tag().video;
    const examples = tag().id === 'examples';
    const sets = tag().id === 'sets';
    $('selection').hidden = !examples;
    $('videoBar').hidden = !video;
    $('labelHead').hidden = video || examples || sets;
    $('labels').hidden = video || examples || sets;
    $('hint').textContent = video
      ? 'Play the process · drag to turn · 播放過程 · 拖曳旋轉'
      : (sets
        ? 'Click a pair · 點選一組'
        : (examples
          ? 'Choose an example · 選擇例子'
          : 'Drag to rotate · click a part · 拖曳旋轉 · 點選部位'));
    if (examples) {
      const sel = $('itemSelect');
      const items = tag().labels;
      const sig = tag().id + ':' + items.map(l => l.id).join(',');
      if (sel.dataset.sig !== sig) {
        sel.innerHTML = items.map(l =>
          '<option value="' + l.id + '">' + l.en + ' · ' + l.zh + '</option>'
        ).join('');
        sel.dataset.sig = sig;
      }
      sel.value = lab.id;
    }
    if (!video && !examples && !sets) {
      $('labels').innerHTML = tag().labels.map(l =>
        '<button type="button" data-label="' + l.id + '" aria-pressed="' + (l.id === lab.id) + '">' + l.en + ' ' + l.zh + '</button>'
      ).join('');
    }
    $('modelLabel').textContent = (!video && !examples && !sets) ? (lab.en + ' (' + lab.zh + ')') : (lab.en + ' · ' + lab.zh);
    let list = '';
    if (video) {
      list = '<ul>' + tag().stages.map(l =>
        '<li class="' + (l === lab ? 'on' : '') + '">' + l.en + ' · ' + l.zh + '</li>'
      ).join('') + '</ul>';
    } else if (examples) {
      list = '<ul>' + tag().labels.map(l =>
        '<li class="' + (l.id === lab.id ? 'on' : '') + '">' + l.en + ' · ' + l.zh + '</li>'
      ).join('') + '</ul>';
    } else if (sets) {
      list = '<p class="zh">Click a pair. Sets 1–22 are diploid. Set 23 is X and Y. 點選一組。第1–22組是二倍體。第23組是 X 和 Y。</p>';
    } else {
      list = '<ul>' + tag().labels.map(l =>
        '<li class="' + (l.id === lab.id ? 'on' : '') + '">' + l.en + ' · ' + l.zh + '</li>'
      ).join('') + '</ul>';
    }
    $('lessonText').innerHTML =
      '<h2>' + lab.en + ' <span>' + lab.zh + '</span></h2>' +
      '<p class="lesson">' + lab.fn + '</p>' +
      '<p class="zh">' + lab.fnZh + '</p>' + list;
    syncPlayhead();
  }
  function renderLayout() {
    $('modelPanel').hidden = !state.panels.model;
    $('textPanel').hidden = !state.panels.text;
    document.querySelectorAll('.toolbar [data-panel]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(!!state.panels[btn.dataset.panel]));
    });
    const n = [state.panels.model, state.panels.text].filter(Boolean).length;
    $('workspace').style.gridTemplateColumns = n <= 1 ? '1fr' : '1.05fr 0.95fr';
  }
  function render() {
    if (!tag().video && tag().id !== 'sets' && !tag().labels.some(l => l.id === state.label)) state.label = tag().labels[0].id;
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
    state.playing = !!tag().video;
    stageName = '';
    state.yaw = tag().view ? tag().view.yaw : 0.55;
    state.pitch = tag().view ? tag().view.pitch : -0.25;
    render();
    if (tag().video) stageName = currentLabel().en;
  }

  function pick(e) {
    if (tag().video) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    let best = null;
    let bestD = 22;
    hit.forEach(h => {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d < h.r && d < bestD) { best = h.part; bestD = d; }
    });
    if (!best) return;
    if (best === 'femaleBody') best = 'female';
    else if (best === 'maleBody') best = 'male';
    else if (best === 'downBody') best = 'down';
    else if (best === 'klinefelterBody') best = 'klinefelter';
    else if (best === 'turnerBody') best = 'turner';
    if (!tag().labels.some(l => l.id === best)) return;
    state.label = best;
    renderLabels();
    paint();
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
    const btn = e.target.closest('[data-label]');
    if (!btn) return;
    state.label = btn.dataset.label;
    renderLabels();
    paint();
  });
  $('itemSelect').onchange = () => {
    state.label = $('itemSelect').value;
    renderLabels();
    paint();
  };
  $('playBtn').onclick = () => {
    if (!tag().video) return;
    if (!state.playing && state.playT >= 0.999) {
      state.playT = 0;
      stageName = '';
    }
    state.playing = !state.playing;
    syncPlayhead();
    if (!state.playing) paint();
  };
  $('replayBtn').onclick = () => {
    if (!tag().video) return;
    state.playT = 0;
    state.playing = true;
    stageName = '';
    renderLabels();
    stageName = currentLabel().en;
    paint();
  };
  $('scrub').oninput = e => {
    if (!tag().video) return;
    state.playing = false;
    state.playT = Number(e.target.value) / 1000;
    stageName = '';
    renderLabels();
    stageName = currentLabel().en;
    paint();
  };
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
  $('prevTopic').onclick = () => openAt((state.topic + TOPICS.length - 1) % TOPICS.length, 0);
  $('nextTopic').onclick = () => openAt((state.topic + 1) % TOPICS.length, 0);
  $('turnLeft').onclick = () => { state.yaw -= 0.45; paint(); };
  $('turnRight').onclick = () => { state.yaw += 0.45; paint(); };
  $('viewFront').onclick = () => { state.yaw = 0; state.pitch = 0; paint(); };
  $('viewTop').onclick = () => { state.yaw = 0.2; state.pitch = -1.15; paint(); };
  $('zoom').oninput = e => { state.zoom = Number(e.target.value) / 100; paint(); };

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch, moved: false };
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 4) drag.moved = true;
    state.yaw = drag.yaw + dx * 0.01;
    state.pitch = clamp(drag.pitch + dy * 0.01, -1.35, 1.35);
    paint();
  });
  canvas.addEventListener('pointerup', e => {
    if (drag && !drag.moved) pick(e);
    drag = null;
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    state.zoom = clamp(state.zoom + (e.deltaY > 0 ? -0.06 : 0.06), 0.7, 1.6);
    $('zoom').value = String(Math.round(state.zoom * 100));
    paint();
  }, { passive: false });
  window.addEventListener('resize', paint);

  function tick(now) {
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0;
    lastNow = now;
    if (state.playing && tag().video) {
      state.playT = Math.min(1, (state.playT || 0) + dt / (tag().duration || 8));
      if (state.playT >= 1) state.playing = false;
      syncPlayhead();
      const name = currentLabel().en;
      if (name !== stageName) {
        stageName = name;
        renderLabels();
      }
      paint();
    }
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
