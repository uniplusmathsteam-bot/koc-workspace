(function () {
  'use strict';

  const BLUE = '#176eaa';
  const SEL = '#d6efff';
  const INK = '#203b37';
  const MUTED = '#5b706b';
  const FONT = 'Arial, "PingFang HK", "Microsoft JhengHei", sans-serif';
  const SKIN = '#f3ddd2';
  const SKIN_LINE = '#c9aa9c';
  const TESTIS_C = '#e7a090';
  const LINE = '#a85b58';
  const VESICLE = '#e09a4a';
  const VESICLE_LINE = '#b8742e';
  const PROSTATE = '#e3a0b8';
  const PROSTATE_LINE = '#b86b88';
  const DUCT = '#b85c4c';
  const BLADDER_C = '#d4e4f5';
  const BLADDER_LINE = '#7ea0c4';
  const PENIS_C = '#f0c2b4';
  const OVARY_C = '#ee9bb8';
  const OVARY_LINE = '#c45c84';
  const UTERUS_C = '#f3c3cb';
  const LINING_C = '#f8dbe3';
  const COWPER = '#e7c07a';

  let hots = [];
  let anchor = null;
  let animTime = 0;
  let shownId = '';
  let textKey = '';
  let drag = null;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) {
    return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  }
  function hot(spec) { hots.push(spec); }
  function arm(id, focus, x, y, side) {
    if (id === focus) anchor = { id: id, x: x, y: y, side: side || 'right' };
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
  function stageGeom(w, h, opt) {
    opt = opt || {};
    const ax = 1000, ay = 640;
    const padL = opt.left || 12, padR = opt.right || 12, padT = opt.top || 22, padB = opt.bottom || 14;
    let dw = Math.max(40, w - padL - padR);
    let dh = dw * ay / ax;
    if (dh > h - padT - padB) {
      dh = Math.max(40, h - padT - padB);
      dw = dh * ax / ay;
    }
    const ox = padL + (w - padL - padR - dw) / 2;
    const oy = padT + (h - padT - padB - dh) / 2;
    return {
      p: function (x, y) { return [ox + (x / ax) * dw, oy + (y / ay) * dh]; },
      s: function (n) { return (n / ax) * dw; }
    };
  }
  function inEllipse(px, py, cx, cy, rx, ry, rot) {
    const dx = px - cx, dy = py - cy;
    const c = Math.cos(-(rot || 0)), s = Math.sin(-(rot || 0));
    const x = dx * c - dy * s, y = dx * s + dy * c;
    return (x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1.02;
  }
  function inPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      const intersect = ((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }
  function nearLine(px, py, pts, dist) {
    for (let i = 1; i < pts.length; i++) {
      const x1 = pts[i - 1][0], y1 = pts[i - 1][1], x2 = pts[i][0], y2 = pts[i][1];
      const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1) || 1;
      let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
      t = clamp(t, 0, 1);
      if (Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1))) <= dist) return true;
    }
    return false;
  }
  function bounds(pts, pad) {
    pad = pad || 0;
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    pts.forEach(p => {
      x1 = Math.min(x1, p[0]); y1 = Math.min(y1, p[1]);
      x2 = Math.max(x2, p[0]); y2 = Math.max(y2, p[1]);
    });
    return { x: x1 - pad, y: y1 - pad, w: x2 - x1 + pad * 2, h: y2 - y1 + pad * 2 };
  }
  function mapPts(g, pts) { return pts.map(xy => g.p(xy[0], xy[1])); }
  function sample(pts, x, sharp) {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) {
        const u = (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0] || 1);
        const s = sharp ? u : u * u * (3 - 2 * u);
        return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * s;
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
        return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
      }
      dist -= seg[i - 1];
    }
    return pts[pts.length - 1].slice();
  }
  function callout(ctx, ax, ay, side, en, zh, w, h) {
    const lines = [en, '(' + zh + ')'];
    let size = 15;
    ctx.font = '700 ' + size + 'px ' + FONT;
    let tw = Math.max.apply(null, lines.map(line => ctx.measureText(line).width));
    while (tw + 18 > w - 12 && size > 10) {
      size -= 1;
      ctx.font = '700 ' + size + 'px ' + FONT;
      tw = Math.max.apply(null, lines.map(line => ctx.measureText(line).width));
    }
    const bw = tw + 18;
    const bh = lines.length * (size + 4) + 10;
    function place(which) {
      let bx, by;
      if (which === 'left') { bx = ax - bw - 36; by = ay - bh / 2; }
      else if (which === 'top') { bx = ax - bw / 2; by = ay - bh - 28; }
      else if (which === 'bottom') { bx = ax - bw / 2; by = ay + 28; }
      else { bx = ax + 36; by = ay - bh / 2; }
      return [clamp(bx, 6, Math.max(6, w - bw - 6)), clamp(by, 6, Math.max(6, h - bh - 6))];
    }
    const order = [];
    [side || 'right', 'top', 'bottom', 'right', 'left'].forEach(which => {
      if (order.indexOf(which) < 0) order.push(which);
    });
    let bx = 6, by = 6;
    for (let i = 0; i < order.length; i++) {
      const p = place(order[i]);
      bx = p[0];
      by = p[1];
      const covers = ax >= bx - 2 && ax <= bx + bw + 2 && ay >= by - 2 && ay <= by + bh + 2;
      if (!covers) break;
    }
    const endX = ax < bx ? bx : (ax > bx + bw ? bx + bw : ax);
    const endY = ay < by ? by : (ay > by + bh ? by + bh : ay);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ax, ay, 7, 0, Math.PI * 2);
    ctx.stroke();
    roundRect(ctx, bx, by, bw, bh, 7);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = BLUE;
    ctx.stroke();
    lines.forEach((line, i) => text(ctx, line, bx + 9, by + size + 2 + i * (size + 4), { size: size, weight: '700', color: BLUE }));
  }
  function finishCallout(ctx, w, h) {
    if (!anchor) return;
    const items = (currentTag().items || []);
    const item = items.find(it => it.id === anchor.id);
    if (!item) return;
    callout(ctx, anchor.x, anchor.y, anchor.side, item.en, item.zh, w, h);
  }
  function corner(ctx, w, str) {
    text(ctx, str, w - 10, 14, { size: 12, weight: '700', color: MUTED, align: 'right' });
  }
  function footNote(ctx, w, h, str) {
    text(ctx, str, w / 2, h - 11, { size: 12, weight: '600', color: MUTED, align: 'center' });
  }
  function paintEllipse(ctx, o) {
    const on = o.focus === o.id;
    ctx.beginPath();
    ctx.ellipse(o.cx, o.cy, Math.max(1, o.rx), Math.max(1, o.ry), o.rot || 0, 0, Math.PI * 2);
    ctx.fillStyle = on ? SEL : o.fill;
    ctx.fill();
    ctx.lineWidth = on ? 3 : 1.6;
    ctx.strokeStyle = on ? BLUE : (o.stroke || LINE);
    ctx.stroke();
    const r = Math.max(o.rx, o.ry) + 6;
    hot({
      id: o.id,
      x: o.cx - r, y: o.cy - r, w: r * 2, h: r * 2,
      contains: (px, py) => inEllipse(px, py, o.cx, o.cy, o.rx, o.ry, o.rot || 0)
    });
    if (o.arm) {
      let ax = o.ax, ay = o.ay;
      if (ax == null || ay == null) {
        const edge = o.side || 'right';
        if (edge === 'left') { ax = o.cx - o.rx; ay = o.cy; }
        else if (edge === 'top') { ax = o.cx; ay = o.cy - o.ry; }
        else if (edge === 'bottom') { ax = o.cx; ay = o.cy + o.ry; }
        else { ax = o.cx + o.rx; ay = o.cy; }
      }
      arm(o.id, o.focus, ax, ay, o.side);
    }
  }
  function paintPoly(ctx, o) {
    const on = o.focus === o.id;
    ctx.beginPath();
    o.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = on ? SEL : o.fill;
    ctx.fill();
    ctx.lineWidth = on ? 3 : 1.6;
    ctx.strokeStyle = on ? BLUE : (o.stroke || LINE);
    ctx.stroke();
    const b = bounds(o.pts, 6);
    hot({ id: o.id, x: b.x, y: b.y, w: b.w, h: b.h, contains: (px, py) => inPoly(px, py, o.pts) });
    if (o.arm) {
      const mid = o.pts[Math.floor(o.pts.length / 2)];
      arm(o.id, o.focus, o.ax != null ? o.ax : mid[0], o.ay != null ? o.ay : mid[1], o.side);
    }
  }
  function paintCapsule(ctx, o) {
    const on = o.focus === o.id;
    const r = o.h / 2;
    const glans = o.x + o.w - r;
    ctx.beginPath();
    ctx.moveTo(o.x + 8, o.y);
    ctx.lineTo(glans, o.y);
    ctx.arc(glans, o.y + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(o.x + 8, o.y + o.h);
    ctx.quadraticCurveTo(o.x - 6, o.y + r, o.x + 8, o.y);
    ctx.closePath();
    ctx.fillStyle = on ? SEL : o.fill;
    ctx.fill();
    ctx.lineWidth = on ? 3 : 1.6;
    ctx.strokeStyle = on ? BLUE : (o.stroke || LINE);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(glans, o.y + 3);
    ctx.lineTo(glans, o.y + o.h - 3);
    ctx.strokeStyle = on ? BLUE : 'rgba(140,90,80,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    hot({
      id: o.id, x: o.x - 8, y: o.y - 4, w: o.w + 12, h: o.h + 8,
      contains: (px, py) => {
        if (px >= o.x && px <= glans && py >= o.y && py <= o.y + o.h) return true;
        return Math.hypot(px - glans, py - (o.y + r)) <= r + 1;
      }
    });
    if (o.arm) arm(o.id, o.focus, o.ax != null ? o.ax : glans - r * 0.2, o.ay != null ? o.ay : o.y, o.side || 'top');
  }
  function paintTube(ctx, o) {
    const on = o.focus === o.id;
    const width = o.width || 12;
    ctx.beginPath();
    o.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    ctx.strokeStyle = on ? BLUE : (o.stroke || DUCT);
    ctx.stroke();
    ctx.lineWidth = Math.max(2, width * 0.38);
    ctx.strokeStyle = on ? '#f4fbff' : (o.core || '#f8e6df');
    ctx.stroke();
    const b = bounds(o.pts, width);
    hot({
      id: o.id, x: b.x, y: b.y, w: b.w, h: b.h,
      contains: (px, py) => nearLine(px, py, o.pts, width * 0.72) && (!o.block || !o.block(px, py))
    });
    if (o.arm) {
      const mid = o.pts[Math.floor(o.pts.length / 2)];
      arm(o.id, o.focus, mid[0], mid[1], o.side || 'left');
    }
  }

  function P(en, zh) { return { en: en, zh: zh }; }
  function part(id, en, zh, where, rows, fnPoints, adapt, note) {
    return { id: id, en: en, zh: zh, where: where, rows: rows, fnPoints: fnPoints, adapt: adapt, note: note };
  }

  const MALE = [
    part('testis', 'Testis', '睪丸',
      [P('A pair, in the scrotum', '一對，位於陰囊內')],
      [P('Many seminiferous tubules', '很多精小管'), P('Interstitial cells between the tubules', '小管之間有間質細胞')],
      [P('Seminiferous tubules produce sperm', '精小管產生精子'), P('Interstitial cells produce testosterone', '間質細胞產生睾酮')],
      [P('Long coiled tubules → large area for making sperm', '精小管長而盤曲 → 產生精子的面積大')]),
    part('scrotum', 'Scrotum', '陰囊',
      [P('A sac of skin outside the body cavity', '體腔外的皮囊')],
      [P('Holds the testes', '承托睪丸')],
      [P('Keeps the testes slightly cooler than body temperature', '使睪丸溫度比體溫略低')],
      [P('Slightly cooler → sperm can develop', '溫度略低 → 精子可以形成')]),
    part('epididymis', 'Epididymis', '附睪',
      [P('A coiled tube on each testis', '每顆睪丸上的一條盤曲細管')],
      [P('Highly coiled', '高度盤曲')],
      [P('Sperm become mature here', '精子在此成熟'), P('Sperm are stored here for a short time', '精子在此短暫貯存')],
      [P('Coiled tube → space to store sperm', '管子盤曲 → 有空間貯存精子')]),
    part('duct', 'Sperm duct', '輸精管',
      [P('From the epididymis to the urethra', '由附睪到尿道')],
      [P('Also called the vas deferens', '英文又稱 vas deferens'), P('Muscular wall', '管壁有肌肉'), P('A pair of ducts', '一對')],
      [P('Carries sperm from the epididymis to the urethra', '把精子從附睪運到尿道')],
      [P('Muscle contracts → sperm are pushed along', '肌肉收縮 → 精子被推向前')],
      { en: 'Path of sperm: testis → epididymis → sperm duct → urethra.', zh: '精子的路徑：睪丸 → 附睪 → 輸精管 → 尿道。' }),
    part('vesicle', 'Seminal vesicle', '精囊',
      [P('A pair, behind the bladder', '一對，在膀胱後方')],
      [P('A gland', '一種腺')],
      [P('Secretes a fluid rich in fructose', '分泌含豐富果糖的液體'), P('Fructose is an energy source for sperm', '果糖是精子的能量來源'), P('The fluid is a large part of semen', '這份液體佔精液的大部分')],
      [P('Semen = sperm + gland secretions', '精液 = 精子 + 腺的分泌物')]),
    part('prostate', 'Prostate gland', '前列腺',
      [P('Below the bladder, around the urethra', '在膀胱下方，包圍尿道')],
      [P('A single gland', '單一的腺')],
      [P('Secretes an alkaline fluid', '分泌鹼性液體'), P('Neutralises the acidic conditions in the vagina', '中和陰道內的酸性環境'), P('The fluid is part of semen', '這份液體是精液的一部分')],
      [P('Alkaline fluid → sperm can survive in the vagina', '鹼性液體 → 精子能在陰道內存活')]),
    part('cowper', "Cowper's gland", '考伯氏腺',
      [P('A pair, below the prostate', '一對，在前列腺下方')],
      [P('Also called the bulbourethral gland', '又稱尿道球腺'), P('Small glands', '細小的腺')],
      [P('Secrete mucus', '分泌黏液'), P('The mucus lubricates the urethra', '黏液潤滑尿道'), P('Neutralises acidic urine left in the urethra', '中和尿道內殘餘尿液的酸性')],
      [P('Secreted before the rest of the semen', '在其餘精液之前分泌')]),
    part('urethra', 'Urethra', '尿道',
      [P('From the bladder, through the penis', '由膀胱穿過陰莖')],
      [P('A common passage', '共同的通道')],
      [P('Semen passes out through it', '精液經此排出'), P('Urine also passes out through it', '尿液亦經此排出'), P('Semen and urine do not pass at the same time', '精液和尿液不會同時通過')]),
    part('penis', 'Penis', '陰莖',
      [P('In front of the scrotum', '在陰囊前方')],
      [P('Contains the urethra', '內有尿道'), P('Spongy erectile tissue', '海綿狀勃起組織')],
      [P('Places semen into the vagina', '把精液送進陰道')],
      [P('Erectile tissue fills with blood → the penis becomes erect', '勃起組織充血 → 陰莖勃起')]),
    part('bladder', 'Bladder', '膀胱',
      [P('A muscular sac above the prostate, part of the same pelvic system', '肌肉囊，在前列腺上方，同屬盆腔系統')],
      [P('A muscular sac', '肌肉構成的囊'), P('Not a reproductive organ', '不是生殖器官')],
      [P('Stores urine', '貯存尿液'), P('Urine leaves through the urethra', '尿液經尿道離開')])
  ];

  const FEMALE = [
    part('ovary', 'Ovary', '卵巢',
      [P('A pair, one on each side', '一對，左右各一')],
      [P('Contains follicles', '內有卵泡')],
      [P('Produces ova', '產生卵'), P('Follicles produce oestrogen', '卵泡產生雌激素'), P('The corpus luteum produces progesterone', '黃體產生孕酮')]),
    part('funnel', 'Funnel', '喇叭口',
      [P('The open end of the oviduct, beside the ovary', '輸卵管的開口端，在卵巢旁')],
      [P('Finger-like projections', '有指狀突起'), P('Not joined to the ovary', '沒有連接卵巢')],
      [P('Collects the ovum released by the ovary', '接收卵巢排出的卵')],
      [P('Finger-like projections → catch the ovum', '指狀突起 → 接住卵')]),
    part('oviduct', 'Oviduct', '輸卵管',
      [P('From the funnel to the uterus', '由喇叭口到子宮')],
      [P('Also called the Fallopian tube', '英文又稱 Fallopian tube'), P('A pair', '一對'), P('Wall with cilia and muscle', '管壁有纖毛和肌肉'), P('Not joined to the ovary', '沒有連接卵巢')],
      [P('Moves the ovum towards the uterus', '把卵推向子宮'), P('Fertilisation usually happens here', '受精通常在此發生')],
      [P('Cilia and muscle → the ovum is carried along', '纖毛和肌肉 → 卵被運送')]),
    part('uterus', 'Uterus', '子宮',
      [P('Between the two oviducts, above the vagina', '在兩條輸卵管之間，陰道上方')],
      [P('Thick muscular wall', '厚的肌肉壁'), P('The lining is the endometrium', '內壁是子宮內膜')],
      [P('The embryo develops here', '胚胎在此發育')],
      [P('Thick muscle → contracts during birth', '厚肌肉 → 分娩時收縮')]),
    part('lining', 'Uterine lining', '子宮內膜',
      [P('The inner layer of the uterus', '子宮的內層')],
      [P('Also called the endometrium', '英文稱 endometrium'), P('Many blood vessels', '很多血管')],
      [P('The embryo implants here', '胚胎在此著床'), P('Breaks down during menstruation if there is no implantation', '若沒有著床，月經期會脫落')],
      [P('Many blood vessels → the embryo can be supplied after implantation', '很多血管 → 著床後可供應胚胎')]),
    part('cervix', 'Cervix', '子宮頸',
      [P('The neck of the uterus, opening into the vagina', '子宮的頸，開口通向陰道')],
      [P('A ring of muscle', '一圈肌肉'), P('Secretes mucus', '分泌黏液')],
      [P('Closes the uterus', '把子宮關閉'), P('Dilates during birth', '分娩時擴張')],
      [P('Ring of muscle → can open wide for birth', '肌肉環 → 分娩時可以張大')]),
    part('vagina', 'Vagina', '陰道',
      [P('From the cervix to the outside', '由子宮頸通向體外')],
      [P('A muscular tube', '肌肉構成的管道'), P('Elastic', '有彈性')],
      [P('Receives the penis', '接收陰莖'), P('The birth canal', '是產道')],
      [P('Elastic wall → it can widen during birth', '壁有彈性 → 分娩時可以變寬')]),
    part('bladder', 'Bladder', '膀胱',
      [P('In front of the uterus, the uterus sits on it', '在子宮前方，子宮坐在膀胱上')],
      [P('A muscular sac', '肌肉構成的囊'), P('Not a reproductive organ', '不是生殖器官')],
      [P('Stores urine', '貯存尿液')])
  ];

  const TUBULE = [
    part('wall', 'Seminiferous tubule', '精小管',
      [P('Inside the testis', '在睪丸內')],
      [P('Long and coiled', '長而盤曲'), P('A thick wall of developing cells', '管壁有正在發育的細胞')],
      [P('Sperm are produced in the wall', '精子在管壁產生')],
      [P('Long and coiled → a large area for sperm production', '長而盤曲 → 產生精子的面積大')]),
    part('lumen', 'Sperm in the lumen', '管腔裡的精子',
      [P('The space in the centre of the tubule', '精小管中央的空腔')],
      [P('Sperm leave the wall and enter the lumen', '精子離開管壁，進入管腔')],
      [P('They then pass to the epididymis to mature', '其後進入附睪成熟')]),
    part('interstitial', 'Interstitial cells', '間質細胞',
      [P('In the gaps between the tubules', '在精小管之間的空隙')],
      [P('Also called Leydig cells', '又稱萊迪希細胞')],
      [P('Secrete testosterone', '分泌睾酮'), P('Testosterone is needed for sperm production', '產生精子需要睾酮'), P('Testosterone causes male secondary sexual characteristics', '睾酮使男性第二性徵發育')])
  ];

  const OVARY_IN = [
    part('follicle', 'Follicle', '卵泡',
      [P('Inside the ovary', '在卵巢內')],
      [P('A developing ovum is inside', '內有一顆發育中的卵'), P('A mature follicle is large and fluid-filled', '成熟卵泡較大，內有卵泡液'), P('Also called a Graafian follicle when mature', '成熟時又稱格拉夫卵泡')],
      [P('Follicle cells secrete oestrogen', '卵泡細胞分泌雌激素')],
      [P('Fluid-filled mature follicle → the ovum can be released', '成熟卵泡含液體 → 卵可以被排出')]),
    part('ovum', 'Ovum', '卵',
      [P('Inside a follicle', '在卵泡內')],
      [P('Haploid, 23 chromosomes', '單倍體，23 條染色體'), P('Much larger than a sperm', '比精子大很多')],
      [P('Released at ovulation', '排卵時排出')]),
    part('luteum', 'Corpus luteum', '黃體',
      [P('In the ovary, where a follicle has ruptured', '在卵巢內，卵泡破裂的位置')],
      [P('Yellow', '黃色'), P('Forms after ovulation', '排卵後形成')],
      [P('Secretes progesterone', '分泌孕酮'), P('Also secretes some oestrogen', '亦分泌一些雌激素'), P('Breaks down if the ovum is not fertilised', '若卵沒有受精，黃體會退化'), P('Stays for a time if an embryo implants', '若胚胎著床，黃體會維持一段時間')])
  ];

  const SPERM = [
    part('acrosome', 'Acrosome', '頂體',
      [P('A cap on the front of the nucleus', '細胞核前方的帽')],
      [P('Contains enzymes', '內有酶')],
      [P('Enzymes digest a path through the jelly coat and the cell membrane', '酶消化膠質膜和細胞膜，開出一條通道')],
      [P('Enzymes in the cap → the sperm can enter the ovum', '帽內的酶 → 精子能進入卵')]),
    part('nucleus', 'Nucleus', '細胞核',
      [P('In the head', '在頭部')],
      [P('Haploid', '單倍體'), P('23 chromosomes, one set', '23 條染色體，一組')],
      [P('Carries the male genetic material into the ovum', '把雄性的遺傳物質帶進卵'), P('Fuses with the ovum nucleus', '與卵的細胞核融合')]),
    part('midpiece', 'Middle piece', '中段',
      [P('Between the head and the tail', '在頭部和尾之間')],
      [P('Many mitochondria', '很多線粒體')],
      [P('Mitochondria release energy for swimming', '線粒體釋出能量，供游動使用')],
      [P('Many mitochondria → enough energy for the tail', '很多線粒體 → 足夠能量推動尾')]),
    part('tail', 'Tail', '尾',
      [P('Behind the middle piece', '在中段之後')],
      [P('Long and thin', '長而幼')],
      [P('Beats from side to side', '左右擺動'), P('The sperm swims', '精子因而游動')],
      [P('Long flexible tail → movement', '長而柔軟的尾 → 可以游動')]),
    part('membrane', 'Cell membrane', '細胞膜',
      [P('Around the whole sperm', '包圍整條精子')],
      [P('A thin outer layer', '薄的外層')],
      [P('Encloses the contents of the sperm', '包住精子的內含物')])
  ];

  const OVUM = [
    part('nucleus', 'Nucleus', '細胞核',
      [P('In the ovum', '在卵內')],
      [P('Haploid', '單倍體'), P('23 chromosomes, one set', '23 條染色體，一組')],
      [P('Fuses with the sperm nucleus', '與精子的細胞核融合'), P('The zygote then has 46 chromosomes', '合子於是有 46 條染色體')]),
    part('cytoplasm', 'Cytoplasm', '細胞質',
      [P('Around the nucleus', '在細胞核周圍')],
      [P('A large cell', '細胞體積大'), P('Contains a food store', '含有食物貯備')],
      [P('The food store supplies the early embryo', '食物貯備供應早期胚胎')],
      [P('Much larger than a sperm → room for the food store', '比精子大很多 → 有空間貯存食物')]),
    part('membrane', 'Cell membrane', '細胞膜',
      [P('Around the cytoplasm', '包圍細胞質')],
      [P('A thin layer inside the jelly coat', '膠質膜內的薄層')],
      [P('After one sperm enters, the membrane changes', '一條精子進入後，細胞膜改變'), P('No other sperm can enter', '其他精子不能再進入')],
      [P('Membrane changes → only one sperm nucleus enters', '細胞膜改變 → 只有一個精核進入')]),
    part('jelly', 'Jelly coat', '膠質膜',
      [P('Outside the cell membrane', '在細胞膜之外')],
      [P('Also called the zona pellucida', '又稱透明帶'), P('A protective layer', '一層保護層')],
      [P('Sperm enzymes digest a path through it', '精子的酶消化出一條通道')]),
    part('follicle', 'Follicle cells', '卵泡細胞',
      [P('A layer around the released ovum', '包圍排出的卵的一層細胞')],
      [P('Cells from the follicle', '來自卵泡的細胞')],
      [P('Remain around the ovum after ovulation', '排卵後仍然包圍著卵')])
  ];

  const FERT = [
    { id: 'path', t: 0, en: '1 · Towards the oviduct', zh: '朝向輸卵管', fn: 'Sperm are placed in the vagina. They swim through the cervix and the uterus into the oviduct.', fnZh: '精子被送進陰道。它們游過子宮頸和子宮，進入輸卵管。', rows: [P('Only a few sperm reach the oviduct', '只有少數精子到達輸卵管')] },
    { id: 'meet', t: 0.2, en: '2 · In the oviduct', zh: '在輸卵管', fn: 'Fertilisation usually happens in the oviduct. One sperm meets the ovum.', fnZh: '受精通常在輸卵管發生。一條精子遇上卵。', rows: [P('The ovum is still able to be fertilised for a short time', '卵在短時間內仍可受精')] },
    { id: 'enzymes', t: 0.4, en: '3 · Enzymes', zh: '酶', fn: 'The acrosome releases enzymes. The enzymes digest a path through the jelly coat and the cell membrane.', fnZh: '頂體釋出酶。酶消化膠質膜和細胞膜，開出一條通道。' },
    { id: 'fuse', t: 0.6, en: '4 · Nuclei fuse', zh: '細胞核融合', fn: 'The sperm nucleus enters the ovum and fuses with the ovum nucleus. The zygote is diploid.', fnZh: '精核進入卵，並與卵核融合。合子是雙倍體。', rows: [P('23 + 23 = 46 chromosomes', '23 + 23 = 46 條染色體'), P('Two sets, 2n = 46', '兩組，2n = 46')] },
    { id: 'block', t: 0.8, en: '5 · One sperm only', zh: '只有一條精子', fn: 'The ovum membrane changes after one sperm enters. No other sperm can enter.', fnZh: '一條精子進入後，卵的細胞膜改變。其他精子不能再進入。' }
  ];
  const IMPLANT = [
    { id: 'divide', t: 0, en: '1 · The zygote divides', zh: '合子分裂', fn: 'The zygote divides by mitosis as it moves along the oviduct.', fnZh: '合子沿輸卵管移動時，以有絲分裂分裂。', rows: [P('Chromosome number stays diploid', '染色體數目維持雙倍體'), P('The ball of cells does not grow larger yet', '這團細胞暫時還沒有變大')] },
    { id: 'enter', t: 1 / 3, en: '2 · Into the uterus', zh: '進入子宮', fn: 'A ball of cells enters the uterus.', fnZh: '一團細胞進入子宮。' },
    { id: 'implant', t: 2 / 3, en: '3 · Implantation', zh: '著床', fn: 'The embryo sinks into the thick uterine lining. This is implantation.', fnZh: '胚胎埋入厚的子宮內膜。這就是著床。', rows: [P('About a week after fertilisation', '受精後約一星期'), P('The lining is thick and has many blood vessels', '內膜厚，而且有很多血管')] }
  ];
  const PLACENTA = [
    { id: 'amnion', t: 0, en: '1 · Amnion', zh: '羊膜', fn: 'The amnion encloses the embryo. Amniotic fluid fills the space.', fnZh: '羊膜包圍胚胎。羊水充滿其中的空間。', rows: [P('Cushions the embryo against knocks', '緩衝撞擊'), P('Keeps the temperature steady', '保持溫度穩定'), P('Lets the fetus move', '讓胎兒可以活動')] },
    { id: 'cord', t: 0.25, en: '2 · Placenta and cord', zh: '胎盤和臍帶', fn: 'The placenta forms. The umbilical cord joins the fetus to the placenta.', fnZh: '胎盤形成。臍帶把胎兒連到胎盤。', rows: [P('Placenta: from the embryo and the uterine lining', '胎盤：由胚胎和子宮內膜形成'), P('Umbilical vein: oxygen and food to the fetus', '臍靜脈：氧和養料到胎兒'), P('Umbilical arteries: carbon dioxide and urea to the placenta', '臍動脈：二氧化碳和尿素到胎盤')], note: { en: 'The umbilical vein carries oxygenated blood. In the rest of the body, veins carry deoxygenated blood.', zh: '臍靜脈運的是含氧血。在身體其他部分，靜脈運的是缺氧血。' } },
    { id: 'exchange', t: 0.5, en: '3 · Exchange', zh: '交換', fn: 'Materials cross the placenta. The blood of the mother and the blood of the fetus do not mix.', fnZh: '物質經胎盤交換。母血和胎兒的血不會混合。', rows: [P('To the fetus: oxygen, food, antibodies', '到胎兒：氧、食物、抗體'), P('To the mother: carbon dioxide, urea', '到母體：二氧化碳、尿素'), P('By diffusion across the placenta', '以擴散方式經胎盤')] },
    { id: 'protect', t: 0.75, en: '4 · Protection', zh: '保護', fn: 'The placenta is a barrier to some pathogens. Amniotic fluid also protects the fetus.', fnZh: '胎盤阻隔部分病原體。羊水亦保護胎兒。', rows: [P('The fetus is cushioned in the fluid', '胎兒在羊水中得到緩衝')] }
  ];
  const PLACENTA_PARTS = [
    part('mother', "Intervillous space (Mother's blood)", '絨毛間隙（母血）',
      [P('Maternal blood-filled space bathing the chorionic villi', '充滿母血、浸潤絨毛的空間')],
      [P('Brought by uterine spiral arteries and drained by uterine veins', '由子宮螺旋動脈運來，經子宮靜脈帶走')],
      [P('Brings oxygen, food and antibodies', '帶來氧、食物和抗體'), P('Takes away carbon dioxide and urea', '帶走二氧化碳和尿素')],
      [P('Does not mix with fetal blood', '不與胎兒的血混合')]),
    part('chorionic', 'Chorionic plate', '絨毛膜板',
      [P('Fetal-side plate where the umbilical cord inserts', '胎兒側的底板，臍帶在此接入')],
      [P('Connects umbilical vessels into the branching stem villi', '把臍帶血管連接到分支的絨毛幹')],
      [P('Distributes fetal blood across all chorionic villi', '把胎兒的血分配到所有絨毛')]),
    part('villi', 'Chorionic villi', '絨毛',
      [P('Finger-like folds of the placenta', '胎盤的指狀皺褶')],
      [P('Covered by a thin barrier', '表面有一層薄屏障'), P('Reach into the mother\'s blood', '伸入母血中')],
      [P('Large surface for diffusion', '擴散面積大')],
      [P('Many folds → large area for exchange', '很多皺褶 → 交換面積大')]),
    part('fetal', 'Fetal capillaries', '胎兒微血管',
      [P('Inside each villus', '在每條絨毛之內')],
      [P('Carry fetal blood', '運載胎兒的血')],
      [P('Pick up oxygen and food', '接收氧和食物'), P('Give out carbon dioxide and urea', '放出二氧化碳和尿素')]),
    part('vein', 'Umbilical vein', '臍靜脈',
      [P('In the umbilical cord, to the fetus', '在臍帶內，通向胎兒')],
      [P('One vein', '一條靜脈')],
      [P('Carries oxygenated blood to the fetus', '把含氧血運到胎兒')],
      [P('Unlike other veins, it carries oxygenated blood', '與其他靜脈不同，它運的是含氧血')],
      { en: 'The umbilical vein carries oxygenated blood.', zh: '臍靜脈運的是含氧血。' }),
    part('artery', 'Umbilical arteries', '臍動脈',
      [P('In the umbilical cord, from the fetus', '在臍帶內，來自胎兒')],
      [P('Two arteries, spiral around the vein', '兩條動脈，盤繞靜脈')],
      [P('Carry carbon dioxide and urea to the placenta', '把二氧化碳和尿素運到胎盤')]),
    part('uterus', 'Uterus wall', '子宮壁',
      [P('The placenta is attached to the uterine wall', '胎盤附在子宮壁上')],
      [P('Muscular wall', '肌肉壁')],
      [P('Holds the fetus and the placenta', '承托胎兒和胎盤')])
  ];
  const WOMB_PARTS = [
    part('placenta', 'Placenta', '胎盤',
      [P('On the uterine wall, joined to the embryo by the cord', '附在子宮壁上，以臍帶連到胚胎')],
      [P('From the embryo and the uterine lining', '由胚胎和子宮內膜形成'), P('Has many villi', '有很多絨毛')],
      [P('Exchange of materials between mother and fetus', '母體和胎兒之間交換物質'), P('The two bloods do not mix', '兩種血不會混合'), P('Secretes progesterone', '分泌孕酮')],
      [P('Villi → large surface area', '絨毛 → 表面面積大'), P('Thin walls → short diffusion distance', '壁薄 → 擴散距離短'), P('Progesterone keeps the lining thick', '孕酮使內膜保持厚')]),
    part('uterus', 'Uterus wall', '子宮壁',
      [P('The muscular bag that holds the embryo', '承托胚胎的肌肉囊')],
      [P('Thick wall', '壁厚'), P('The placenta is attached to the lining', '胎盤附在內膜上')],
      [P('Protects and holds the embryo', '保護並承托胚胎'), P('Contracts at birth', '分娩時收縮')]),
    part('vagina', 'Vagina', '陰道',
      [P('Below the uterus', '在子宮下方')],
      [P('The birth canal', '產道')],
      [P('The baby leaves through it at birth', '嬰兒分娩時經此離開')]),
    part('amnion', 'Amnion', '羊膜',
      [P('A membrane around the embryo', '包圍胚胎的膜')],
      [P('Encloses the amniotic fluid', '包圍羊水')],
      [P('Holds the fluid that cushions the embryo', '承托緩衝胚胎的羊水'), P('With the fluid, prevents mechanical injury', '與羊水一起防止機械損傷')]),
    part('fluid', 'Amniotic fluid', '羊水',
      [P('Inside the amnion', '在羊膜之內')],
      [P('A watery fluid', '水樣的液體')],
      [P('In pregnancy: absorbs shock and prevents mechanical injury', '懷孕時：吸收震盪，防止機械損傷'), P('At birth: lubricates the birth canal', '分娩時：潤滑產道'), P('Keeps the temperature steady', '保持溫度穩定'), P('Lets the fetus move', '讓胎兒可以活動')]),
    part('embryo', 'Embryo', '胚胎',
      [P('Inside the amnion, in the uterus', '在子宮內的羊膜中')],
      [P('Joined to the placenta by the umbilical cord', '以臍帶連到胎盤')],
      [P('Develops into the fetus', '發育成胎兒')]),
    part('cord', 'Umbilical cord', '臍帶',
      [P('From the embryo to the placenta', '由胚胎到胎盤')],
      [P('Contains the umbilical vein and two arteries', '內有一條臍靜脈和兩條臍動脈')],
      [P('Carries materials between the placenta and the embryo', '在胎盤和胚胎之間運送物質')])
  ];
  const ADAPT_EX = [
    { id: 'villi', en: 'Finger-like villi', zh: '指狀絨毛', fn: 'Finger-like embryonic villi increase the surface area for the exchange of materials.', fnZh: '胚胎的指狀絨毛增加物質交換的表面面積。', adapt: [P('Large surface area → faster exchange', '表面面積大 → 交換較快')] },
    { id: 'thin', en: 'Thin walls', zh: '壁薄', fn: 'Thin walls of the embryo\'s capillaries and the embryonic villi give a short diffusion distance, so exchange is fast.', fnZh: '胚胎微血管和絨毛的壁薄，擴散距離短，因此交換快。', adapt: [P('Short diffusion distance', '擴散距離短')] },
    { id: 'rich', en: 'Rich blood supply', zh: '血液供應豐富', fn: 'The placenta is richly supplied with blood vessels. This maintains a steep concentration gradient of materials between the embryo\'s blood and the maternal blood, so diffusion is efficient.', fnZh: '胎盤有豐富血管。這維持胚胎血和母血之間物質的陡峭濃度梯度，因此擴散有效。', adapt: [P('Steep concentration gradient', '陡峭濃度梯度')] },
    { id: 'prog', en: 'Progesterone', zh: '孕酮', fn: 'The placenta also secretes the female sex hormone progesterone. This maintains the thickness of the uterine lining for the development of the embryo.', fnZh: '胎盤亦分泌雌性性激素孕酮。這維持子宮內膜的厚度，供胚胎發育。', adapt: [P('Keeps the lining thick', '使內膜保持厚')] }
  ];
  const ADAPT_BLOOD = [
    { id: 'pressure', en: 'High pressure', zh: '高壓', fn: 'The two bloods are separated. This avoids breakage of the embryo\'s blood vessels by the high blood pressure of maternal blood.', fnZh: '兩種血是分開的。這避免母血高壓弄破胚胎的血管。', adapt: [P('Embryo vessels are not broken', '胚胎血管不會被弄破')] },
    { id: 'clump', en: 'Blood groups', zh: '血型', fn: 'The two bloods are separated. This avoids mixing and clumping of blood due to blood group incompatibility.', fnZh: '兩種血是分開的。這避免因血型不相容而混合和凝集。', adapt: [P('No mixing or clumping', '不會混合或凝集')] },
    { id: 'pathogen', en: 'Pathogens', zh: '病原體', fn: 'The two bloods are separated. This prevents the entry of certain pathogens or antibodies from the maternal blood into the embryo\'s blood.', fnZh: '兩種血是分開的。這阻止部分病原體或抗體由母血進入胚胎的血。', adapt: [P('Some pathogens are blocked', '部分病原體被擋住')] }
  ];
  const ADAPT_AMNION = [
    { id: 'shock', en: 'During pregnancy', zh: '懷孕時', fn: 'The amnion and amniotic fluid absorb shock and prevent mechanical injury of the embryo.', fnZh: '羊膜和羊水吸收震盪，防止胚胎受到機械損傷。', adapt: [P('Cushion against knocks', '緩衝撞擊')] },
    { id: 'lube', en: 'During birth', zh: '分娩時', fn: 'During birth, amniotic fluid lubricates the birth canal.', fnZh: '分娩時，羊水潤滑產道。', adapt: [P('Lubricates the birth canal', '潤滑產道')] }
  ];
  const BIRTH = [
    { id: 'ready', t: 0, en: '1 · Head down', zh: '頭向下', fn: 'Before labour, the full-term foetus turns head down in the uterus. The cervix is still narrow.', fnZh: '分娩前，足月胎兒在子宮內轉為頭向下。子宮頸仍然窄。' },
    { id: 'contract', t: 0.14, en: '2 · Contractions & dilation', zh: '收縮與擴張', fn: 'Strong, regular contractions of the uterine wall thin and dilate the cervix. The amnion breaks and amniotic fluid flows out.', fnZh: '子宮肌肉壁強烈而有規律地收縮，使子宮頸變薄及擴張。羊膜破裂，羊水流出。', rows: [P('Amniotic fluid passes out (water breaks)', '羊水流出（穿羊水）'), P('Cervix dilates wide enough for the baby\'s head', '子宮頸擴張至足夠讓嬰兒頭部通過')] },
    { id: 'deliver', t: 0.57, en: '3 · Through the vagina', zh: '經陰道分娩', fn: 'Strong contractions push the baby head-first out through the dilated cervix and the vagina.', fnZh: '強烈收縮把嬰兒頭部先經擴張的子宮頸和陰道推出。', rows: [P('The vagina is the birth canal', '陰道是產道')] },
    { id: 'after', t: 0.86, en: '4 · Cutting cord & afterbirth', zh: '剪斷臍帶與胞衣', fn: 'The umbilical cord is clamped and cut. Further contractions push out the placenta and the rest of the cord (the afterbirth).', fnZh: '臍帶被夾緊並剪斷。其後的收縮把胎盤和餘下的臍帶推出（即胞衣）。' }
  ];

  const STAGES = [
    { id: 'men', t: 2 / 28, en: 'Menstruation', zh: '月經', fn: 'Days 1 to 5. The uterine lining breaks down and leaves through the vagina.', fnZh: '第 1 至 5 日。子宮內膜分解，經陰道排出。', rows: [P('Day 1 is the first day of bleeding', '第 1 日是出血的第一天'), P('Progesterone has fallen', '孕酮已經下降'), P('The corpus luteum is breaking down', '黃體正在退化'), P('FSH starts to rise', '促濾泡激素開始上升')] },
    { id: 'fol', t: 9 / 28, en: 'Follicle grows', zh: '卵泡發育', fn: 'A follicle grows in the ovary. Oestrogen from the follicle repairs the lining.', fnZh: '卵巢裡的一個卵泡發育。卵泡的雌激素使內膜修復。', rows: [P('FSH stimulates the follicle', '促濾泡激素刺激卵泡'), P('Oestrogen rises', '雌激素上升'), P('The lining thickens again', '內膜再次變厚')] },
    { id: 'ovu', t: 14 / 28, en: 'Ovulation', zh: '排卵', fn: 'About day 14. A surge of LH makes the follicle release the ovum.', fnZh: '約第 14 日。促黃體激素高峰使卵泡排出卵。', rows: [P('High oestrogen causes the LH surge', '高雌激素引起促黃體激素高峰'), P('This is positive feedback', '這是正回饋'), P('The ovum enters the funnel of the oviduct', '卵進入輸卵管的喇叭口')] },
    { id: 'lut', t: 21 / 28, en: 'Luteal phase', zh: '黃體期', fn: 'The empty follicle becomes the corpus luteum. Progesterone keeps the lining thick.', fnZh: '排空的卵泡變成黃體。孕酮使內膜保持厚。', rows: [P('Progesterone is high', '孕酮處於高水平'), P('The lining has many blood vessels', '內膜有很多血管'), P('Progesterone and oestrogen inhibit FSH and LH', '孕酮和雌激素抑制促濾泡激素和促黃體激素'), P('This is negative feedback, so no new ovulation', '這是負回饋，因此沒有新的排卵')], note: { en: 'If the ovum is fertilised, the corpus luteum stays, progesterone stays high, and the lining is not shed.', zh: '若卵已受精，黃體維持，孕酮保持高水平，子宮內膜不會脫落。' } }
  ];

  const OVU_PROC = [
    { id: 'grow', t: 0, en: '1 · Follicle matures', zh: '卵泡成熟', fn: 'FSH from the pituitary makes a follicle grow. The ovum inside it completes development.', fnZh: '垂體的促濾泡激素使一個卵泡發育。裡面的卵完成發育。', rows: [P('The mature follicle is large and fluid-filled', '成熟卵泡較大，內有卵泡液'), P('Follicle cells secrete oestrogen', '卵泡細胞分泌雌激素')] },
    { id: 'surge', t: 0.2, en: '2 · LH surge', zh: '促黃體激素高峰', fn: 'High oestrogen causes a surge of LH. This is positive feedback.', fnZh: '高雌激素引起促黃體激素高峰。這是正回饋。', rows: [P('About day 14 of a 28-day cycle', '在 28 日週期中約第 14 日')] },
    { id: 'release', t: 0.4, en: '3 · Follicle ruptures', zh: '卵泡破裂', fn: 'The LH surge makes the follicle wall rupture. The ovum is released from the ovary. This is ovulation.', fnZh: '促黃體激素高峰使卵泡壁破裂。卵從卵巢排出。這就是排卵。', rows: [P('The ovum is still surrounded by follicle cells', '卵仍然被卵泡細胞包圍')] },
    { id: 'catch', t: 0.6, en: '4 · Funnel collects the ovum', zh: '喇叭口接收卵', fn: 'Finger-like projections of the oviduct funnel collect the ovum. The ovary is not joined to the oviduct.', fnZh: '輸卵管喇叭口的指狀突起把卵接住。卵巢沒有連接輸卵管。', rows: [P('Cilia then move the ovum along the oviduct', '其後纖毛把卵沿輸卵管運送')] },
    { id: 'luteum', t: 0.8, en: '5 · Corpus luteum forms', zh: '黃體形成', fn: 'The empty follicle becomes the corpus luteum. It secretes progesterone.', fnZh: '排空的卵泡變成黃體。它分泌孕酮。', rows: [P('Progesterone keeps the uterine lining thick', '孕酮使子宮內膜保持厚')] }
  ];

  const HORMONES = [
    { id: 'fsh', en: 'FSH', zh: '促濾泡激素', fn: 'Follicle stimulating hormone. It comes from the pituitary and starts the growth of a follicle.', fnZh: '促濾泡激素。來自垂體，使卵泡開始發育。', source: [P('Pituitary gland', '垂體')], effects: [P('Stimulates a follicle to develop', '刺激卵泡發育'), P('The follicle then secretes oestrogen', '卵泡於是分泌雌激素'), P('High progesterone keeps FSH low', '高孕酮使促濾泡激素保持低水平')] },
    { id: 'lh', en: 'LH', zh: '促黃體激素', fn: 'Luteinising hormone. A sharp rise about day 14 causes ovulation.', fnZh: '促黃體激素。約第 14 日急升，引起排卵。', source: [P('Pituitary gland', '垂體')], effects: [P('The surge causes ovulation', '高峰引起排卵'), P('Causes the corpus luteum to form', '使黃體形成'), P('High oestrogen just before ovulation triggers the surge', '排卵前的高雌激素觸發這個高峰')] },
    { id: 'oestrogen', en: 'Oestrogen', zh: '雌激素', fn: 'Made by the developing follicle. It repairs the uterine lining.', fnZh: '由發育中的卵泡製造。它修復子宮內膜。', source: [P('Developing follicle', '發育中的卵泡'), P('Some also from the corpus luteum', '黃體亦分泌一些')], effects: [P('Repairs and thickens the uterine lining', '修復並使子宮內膜變厚'), P('A high level causes the LH surge', '高水平引起促黃體激素高峰'), P('Positive feedback onto LH', '對促黃體激素是正回饋'), P('With progesterone, inhibits FSH and LH', '與孕酮一起抑制促濾泡激素和促黃體激素')] },
    { id: 'progesterone', en: 'Progesterone', zh: '孕酮', fn: 'Made by the corpus luteum after ovulation. It keeps the lining ready for an embryo.', fnZh: '排卵後由黃體製造。它使內膜保持適合胚胎的狀態。', source: [P('Corpus luteum', '黃體')], effects: [P('Keeps the lining thick and full of blood vessels', '使內膜保持厚，並充滿血管'), P('Inhibits FSH and LH', '抑制促濾泡激素和促黃體激素'), P('Negative feedback → no new follicle', '負回饋 → 沒有新的卵泡'), P('Falls if there is no fertilisation → menstruation', '若沒有受精便下降 → 月經')] }
  ];

  const METHODS = [
    { id: 'pill', en: 'Contraceptive pill', zh: '避孕丸', fn: 'The combined pill contains oestrogen and progesterone. It stops ovulation.', fnZh: '複合避孕丸含雌激素和孕酮。它阻止排卵。', how: [P('Contains oestrogen and progesterone', '含雌激素和孕酮'), P('Negative feedback keeps FSH low', '負回饋使促濾泡激素保持低水平'), P('No follicle matures, so no ovulation', '卵泡不成熟，因此沒有排卵'), P('Cervical mucus becomes thicker', '子宮頸黏液變厚')], advantage: [P('Very effective if taken on schedule', '若按時服用，效果很高')], limit: [P('Has to be taken on schedule', '必須按時服用'), P('No protection against STIs', '不能預防性傳播感染')] },
    { id: 'condom', en: 'Condom', zh: '安全套', fn: 'A barrier worn over the penis. Sperm cannot enter the vagina.', fnZh: '套在陰莖上的屏障。精子不能進入陰道。', how: [P('A sheath over the penis', '套在陰莖上'), P('Sperm are stopped', '精子被擋住')], advantage: [P('Reduces the spread of STIs, including HIV', '減低性傳播感染的機會，包括愛滋病病毒')], limit: [P('It can tear', '可能破裂'), P('No method here is certain', '這裡沒有一種方法是絕對的')] },
    { id: 'diaphragm', en: 'Diaphragm', zh: '子宮帽', fn: 'A cap over the cervix, used with spermicide.', fnZh: '蓋住子宮頸的帽，與殺精劑一起使用。', how: [P('Covers the cervix', '蓋住子宮頸'), P('Spermicide kills sperm that reach it', '殺精劑殺死到達的精子')], advantage: [P('A barrier, used only when needed', '一種屏障，需要時才使用')], limit: [P('Must stay in place for several hours afterwards', '之後必須留在原位數小時'), P('Little protection against STIs', '幾乎不能預防性傳播感染')] },
    { id: 'mini', en: 'Mini pill', zh: '迷你避孕丸', fn: 'A progesterone-only pill. Cervical mucus thickens, so sperm are less likely to reach an ovum.', fnZh: '只含孕酮的避孕丸。子宮頸黏液變厚，精子較難到達卵。', how: [P('Contains progesterone only', '只含孕酮'), P('Thickens cervical mucus', '使子宮頸黏液變厚'), P('May also stop ovulation in some cycles', '有些週期亦可能阻止排卵')], advantage: [P('Can be used when oestrogen is not suitable', '不適合雌激素時仍可使用')], limit: [P('Must be taken at the same time each day', '每天必須在同一時間服用'), P('No protection against STIs', '不能預防性傳播感染')] },
    { id: 'iucd', en: 'IUCD / IUD', zh: '宮內避孕器', fn: 'A small device fitted in the uterus. It prevents implantation.', fnZh: '放進子宮的小裝置。它阻止著床。', how: [P('Sits inside the uterus', '位於子宮內'), P('Prevents the embryo from implanting', '阻止胚胎著床')], advantage: [P('Stays in place for a long time', '可以長時間留在原位')], limit: [P('Fitted by a doctor', '由醫生放置'), P('No protection against STIs', '不能預防性傳播感染')] },
    { id: 'sperm', en: 'Spermicide', zh: '殺精劑', fn: 'A chemical that kills sperm. It is unreliable on its own.', fnZh: '殺死精子的化學品。單獨使用並不可靠。', how: [P('Kills sperm in the vagina', '殺死陰道內的精子')], advantage: [P('Used with a barrier method', '與屏障法一起使用')], limit: [P('Unreliable alone', '單獨使用不可靠'), P('No protection against STIs', '不能預防性傳播感染')] },
    { id: 'rhythm', en: 'Rhythm method', zh: '安全期避孕法', fn: 'Intercourse is avoided around ovulation. The day of ovulation is not certain.', fnZh: '在排卵前後避免性交。排卵的日子並不確定。', how: [P('Avoid the days when an ovum may be in the oviduct', '避開卵可能在輸卵管內的日子')], advantage: [P('No drug and no device', '不用藥物，亦不用裝置')], limit: [P('Unreliable if the cycle is not regular', '若週期不規則便不可靠'), P('Ovulation is not always on day 14', '排卵不一定在第 14 日'), P('No protection against STIs', '不能預防性傳播感染')] },
    { id: 'vas', en: 'Vasectomy', zh: '輸精管結紮', fn: 'The sperm ducts are cut and tied. Sperm cannot pass into the semen.', fnZh: '輸精管被剪斷並結紮。精子不能進入精液。', how: [P('Sperm ducts are cut and tied', '輸精管被剪斷並結紮'), P('Sperm cannot leave the testis', '精子不能離開睪丸')], advantage: [P('Permanent', '永久'), P('Testes still make testosterone', '睪丸仍然製造睾酮')], limit: [P('Permanent', '永久'), P('Sperm are still produced, then broken down', '仍然產生精子，其後被分解'), P('No protection against STIs', '不能預防性傳播感染')] },
    { id: 'ligation', en: 'Tubal ligation', zh: '輸卵管結紮', fn: 'The oviducts are cut and tied. The ovum cannot meet a sperm.', fnZh: '輸卵管被剪斷並結紮。卵不能遇上精子。', how: [P('Oviducts are cut and tied', '輸卵管被剪斷並結紮'), P('The ovum cannot reach the uterus', '卵不能到達子宮')], advantage: [P('Permanent', '永久'), P('Ovaries still make hormones', '卵巢仍然製造激素'), P('Periods continue', '月經仍然有')], limit: [P('Permanent', '永久'), P('No protection against STIs', '不能預防性傳播感染')] }
  ];

  const PUBERTY = [
    { id: 'male', en: 'Male', zh: '男性', fn: 'Male secondary sexual characteristics develop under testosterone from the testes.', fnZh: '男性第二性徵在睪丸的睾酮作用下發育。', rows: [P('Voice becomes deeper', '聲線變低沉'), P('Hair grows on the face and the body', '面部和身體長出毛髮'), P('Shoulders broaden and muscles develop', '肩膊變寬，肌肉發達'), P('Penis and testes enlarge', '陰莖和睪丸增大'), P('Sperm production begins', '開始產生精子')] },
    { id: 'female', en: 'Female', zh: '女性', fn: 'Female secondary sexual characteristics develop under oestrogen from the ovaries.', fnZh: '女性第二性徵在卵巢的雌激素作用下發育。', rows: [P('Breasts develop', '乳房發育'), P('Hips widen', '盆骨變寬'), P('Hair grows in the armpits and the pubic region', '腋下和陰部長出毛髮'), P('The menstrual cycle begins', '月經週期開始'), P('Ovaries start to release ova', '卵巢開始排出卵')] }
  ];

  const CURVES = {
    fsh: [[0, 25], [4, 48], [8, 30], [12, 36], [13, 62], [14.5, 28], [18, 14], [24, 12], [28, 22]],
    lh: [[0, 10], [10, 14], [12, 22], [13.2, 55], [13.8, 100], [14.3, 60], [15.5, 18], [20, 10], [28, 10]],
    oestrogen: [[0, 12], [6, 20], [9, 40], [12, 82], [14, 38], [17, 32], [21, 52], [26, 28], [28, 14]],
    progesterone: [[0, 35], [3, 15], [6, 8], [13, 10], [15, 25], [18, 60], [21, 92], [24, 75], [27, 40], [28, 20]]
  };
  const ENDO = [[0, 78], [2, 50], [5, 18], [6, 22], [10, 40], [14, 62], [18, 80], [22, 96], [26, 90], [28, 70]];
  const HORM_COLOR = { fsh: '#6b5cae', lh: '#176eaa', oestrogen: '#d4537e', progesterone: '#d59139' };
  const HORM_NAME = { fsh: 'FSH', lh: 'LH', oestrogen: 'Oestrogen', progesterone: 'Progesterone' };
  function level(id, day) { return sample(CURVES[id], day, id === 'lh'); }
  function liningLevel(day) { return sample(ENDO, day, false); }
  function stageFromDay(day) {
    if (day < 5) return STAGES[0];
    if (day < 13) return STAGES[1];
    if (day < 15) return STAGES[2];
    return STAGES[3];
  }

  function tubuleHint(ctx, cx, cy, rx, ry, on) {
    ctx.strokeStyle = on ? 'rgba(23,110,170,0.85)' : 'rgba(140,70,70,0.4)';
    ctx.lineWidth = 1.2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy + i * ry * 0.28, rx * 0.55, Math.max(2, ry * 0.1), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  function follicleDots(ctx, cx, cy, rx, ry, on) {
    [[-0.25, -0.28, 0.16], [0.28, 0.05, 0.26], [-0.05, 0.32, 0.13]].forEach(s => {
      ctx.beginPath();
      ctx.arc(cx + s[0] * rx, cy + s[1] * ry, Math.min(rx, ry) * s[2], 0, Math.PI * 2);
      ctx.fillStyle = on ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.82)';
      ctx.fill();
      ctx.strokeStyle = on ? BLUE : OVARY_LINE;
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }
  function fingers(ctx, x, y, dir, len, on) {
    ctx.strokeStyle = on ? BLUE : OVARY_LINE;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = -1.5; i <= 1.5; i++) {
      ctx.beginPath();
      ctx.moveTo(x, y + i * len * 0.28);
      ctx.lineTo(x + dir * len, y + i * len * 0.42);
      ctx.stroke();
    }
  }
  function ciliaAlong(ctx, pts, on) {
    ctx.strokeStyle = on ? BLUE : '#c98aa0';
    ctx.lineWidth = 1.3;
    for (let i = 1; i < pts.length; i++) {
      const a = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
      const mx = (pts[i][0] + pts[i - 1][0]) / 2;
      const my = (pts[i][1] + pts[i - 1][1]) / 2;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + Math.cos(a + Math.PI / 2) * 9, my + Math.sin(a + Math.PI / 2) * 9);
      ctx.stroke();
    }
  }

  function paintPenis(ctx, o) {
    const on = o.focus === 'penis';
    ctx.beginPath();
    o.shaft.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = on ? SEL : (o.shaftFill || SKIN);
    ctx.fill();
    ctx.lineWidth = on ? 3 : 1.8;
    ctx.strokeStyle = on ? BLUE : (o.stroke || SKIN_LINE);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(o.glans[0], o.glans[1], o.grx, o.gry, o.grot || 0, 0, Math.PI * 2);
    ctx.fillStyle = on ? SEL : (o.glansFill || PENIS_C);
    ctx.fill();
    ctx.stroke();
    if (o.meatus) {
      ctx.beginPath();
      ctx.ellipse(o.meatus[0], o.meatus[1], o.msx || 3, o.msy || 5, o.grot || 0, 0, Math.PI * 2);
      ctx.fillStyle = on ? BLUE : 'rgba(120,60,60,0.35)';
      ctx.fill();
    }
    hot({
      id: 'penis',
      x: o.box.x, y: o.box.y, w: o.box.w, h: o.box.h,
      contains: (px, py) => inPoly(px, py, o.shaft) || inEllipse(px, py, o.glans[0], o.glans[1], o.grx, o.gry, o.grot || 0)
    });
    if (o.arm) arm('penis', o.focus, o.ax, o.ay, o.side || 'right');
  }

  function drawMale(ctx, w, h, focus, view) {
    const g = stageGeom(w, h, { top: 26, bottom: 12 });
    const s = n => g.s(n);
    corner(ctx, w, view === 'front' ? 'Front view 正面' : 'Side view 側面');
    if (view === 'front') drawMaleFront(ctx, g, s, focus);
    else drawMaleSide(ctx, g, s, focus);
  }
  function drawMaleSide(ctx, g, s, focus) {
    const e = (id, x, y, rx, ry, fill, stroke, arm, side, rot) => {
      const c = g.p(x, y);
      paintEllipse(ctx, { id: id, cx: c[0], cy: c[1], rx: s(rx), ry: s(ry), rot: rot || 0, fill: fill, stroke: stroke, focus: focus, arm: arm, side: side });
      return { cx: c[0], cy: c[1], rx: s(rx), ry: s(ry) };
    };
    const scrotum = e('scrotum', 355, 500, 108, 88, '#e0b7a8', '#b88978', true, 'left');
    const bladder = e('bladder', 560, 155, 108, 78, BLADDER_C, BLADDER_LINE, true, 'top');
    e('vesicle', 400, 175, 58, 26, VESICLE, VESICLE_LINE, true, 'left', -0.45);
    const prostate = e('prostate', 515, 255, 58, 40, PROSTATE, PROSTATE_LINE, true, 'left');
    e('cowper', 555, 312, 16, 11, COWPER, VESICLE_LINE, true, 'bottom');
    const testis = e('testis', 350, 490, 40, 56, TESTIS_C, LINE, true, 'bottom');
    tubuleHint(ctx, testis.cx, testis.cy, testis.rx, testis.ry, focus === 'testis');
    const shaft = mapPts(g, [[530, 300], [590, 300], [655, 470], [648, 515], [575, 520], [520, 360]]);
    const glans = g.p(690, 545);
    paintPenis(ctx, {
      focus: focus, shaft: shaft, glans: glans, grx: s(48), gry: s(32), grot: 0.45,
      meatus: g.p(728, 558), msx: s(4), msy: s(7),
      box: { x: g.p(500, 285)[0], y: g.p(500, 285)[1], w: s(260), h: s(300) },
      ax: g.p(660, 420)[0], ay: g.p(660, 420)[1], arm: true, side: 'right'
    });
    const blockGland = (px, py) => inEllipse(px, py, testis.cx, testis.cy, testis.rx, testis.ry) || inEllipse(px, py, bladder.cx, bladder.cy, bladder.rx, bladder.ry) || inEllipse(px, py, prostate.cx, prostate.cy, prostate.rx, prostate.ry) || inEllipse(px, py, scrotum.cx, scrotum.cy, scrotum.rx * 0.78, scrotum.ry * 0.78);
    paintTube(ctx, { id: 'epididymis', pts: mapPts(g, [[300, 445], [285, 490], [310, 545], [365, 548]]), width: s(15), focus: focus, arm: true, side: 'left', block: (px, py) => inEllipse(px, py, testis.cx, testis.cy, testis.rx, testis.ry) });
    paintTube(ctx, { id: 'duct', pts: mapPts(g, [[300, 440], [230, 300], [250, 130], [430, 95], [500, 140], [500, 230]]), width: s(13), focus: focus, arm: true, side: 'left', block: blockGland });
    paintTube(ctx, { id: 'urethra', pts: mapPts(g, [[560, 210], [520, 255], [560, 330], [630, 470], [690, 545], [725, 558]]), width: s(10), focus: focus, arm: true, side: 'bottom', stroke: '#8d5e52', block: blockGland });
  }
  function drawMaleFront(ctx, g, s, focus) {
    const e = (id, x, y, rx, ry, fill, stroke, arm, side, rot) => {
      const c = g.p(x, y);
      paintEllipse(ctx, { id: id, cx: c[0], cy: c[1], rx: s(rx), ry: s(ry), rot: rot || 0, fill: fill, stroke: stroke, focus: focus, arm: arm, side: side });
      return { cx: c[0], cy: c[1], rx: s(rx), ry: s(ry) };
    };
    const scL = e('scrotum', 330, 510, 88, 72, '#e0b7a8', '#b88978', true, 'bottom');
    const scR = e('scrotum', 670, 510, 88, 72, '#e0b7a8', '#b88978', false, 'bottom');
    const bladder = e('bladder', 500, 150, 120, 86, BLADDER_C, BLADDER_LINE, true, 'top');
    e('vesicle', 395, 218, 48, 22, VESICLE, VESICLE_LINE, true, 'left', -0.35);
    e('vesicle', 605, 218, 48, 22, VESICLE, VESICLE_LINE, false, 'right', 0.35);
    const prostate = e('prostate', 500, 258, 70, 38, PROSTATE, PROSTATE_LINE, true, 'right');
    e('cowper', 472, 310, 14, 10, COWPER, VESICLE_LINE, true, 'left');
    e('cowper', 528, 310, 14, 10, COWPER, VESICLE_LINE, false, 'right');
    const leftT = e('testis', 330, 490, 44, 58, TESTIS_C, LINE, true, 'left');
    const rightT = e('testis', 670, 490, 44, 58, TESTIS_C, LINE, false, 'right');
    tubuleHint(ctx, leftT.cx, leftT.cy, leftT.rx, leftT.ry, focus === 'testis');
    tubuleHint(ctx, rightT.cx, rightT.cy, rightT.rx, rightT.ry, focus === 'testis');
    const shaft = mapPts(g, [[472, 318], [528, 318], [536, 478], [524, 518], [476, 518], [464, 478]]);
    const glans = g.p(500, 558);
    paintPenis(ctx, {
      focus: focus, shaft: shaft, glans: glans, grx: s(46), gry: s(38),
      meatus: g.p(500, 585), msx: s(4), msy: s(8),
      box: { x: g.p(440, 305)[0], y: g.p(440, 305)[1], w: s(120), h: s(300) },
      ax: g.p(548, 558)[0], ay: g.p(548, 558)[1], arm: true, side: 'right'
    });
    ctx.beginPath();
    ctx.moveTo(g.p(500, 318)[0], g.p(500, 318)[1]);
    ctx.lineTo(g.p(500, 518)[0], g.p(500, 518)[1]);
    ctx.strokeStyle = focus === 'penis' ? 'rgba(23,110,170,0.35)' : 'rgba(140,90,80,0.28)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    const blockT = (px, py) => inEllipse(px, py, leftT.cx, leftT.cy, leftT.rx, leftT.ry) || inEllipse(px, py, rightT.cx, rightT.cy, rightT.rx, rightT.ry) || inEllipse(px, py, prostate.cx, prostate.cy, prostate.rx, prostate.ry) || inEllipse(px, py, bladder.cx, bladder.cy, bladder.rx, bladder.ry) || inEllipse(px, py, scL.cx, scL.cy, scL.rx * 0.86, scL.ry * 0.86) || inEllipse(px, py, scR.cx, scR.cy, scR.rx * 0.86, scR.ry * 0.86);
    paintTube(ctx, { id: 'epididymis', pts: mapPts(g, [[285, 445], [275, 490], [298, 545], [342, 548]]), width: s(15), focus: focus, arm: true, side: 'left', block: blockT });
    paintTube(ctx, { id: 'epididymis', pts: mapPts(g, [[715, 445], [725, 490], [702, 545], [658, 548]]), width: s(15), focus: focus, arm: false, block: blockT });
    paintTube(ctx, { id: 'duct', pts: mapPts(g, [[285, 440], [248, 300], [265, 155], [360, 95], [430, 175], [485, 255]]), width: s(12), focus: focus, arm: true, side: 'left', block: blockT });
    paintTube(ctx, { id: 'duct', pts: mapPts(g, [[715, 440], [752, 300], [735, 155], [640, 95], [570, 175], [515, 255]]), width: s(12), focus: focus, arm: false, block: blockT });
    paintTube(ctx, { id: 'urethra', pts: mapPts(g, [[500, 210], [500, 258], [500, 400], [500, 558], [500, 588]]), width: s(9), focus: focus, arm: true, side: 'right', stroke: '#8d5e52', block: blockT });
  }

  function drawFemale(ctx, w, h, focus, view) {
    const g = stageGeom(w, h, { top: 26, bottom: 12 });
    const s = n => g.s(n);
    corner(ctx, w, view === 'front' ? 'Front view 正面' : 'Side view 側面');
    if (view === 'front') drawFemaleFront(ctx, g, s, focus);
    else drawFemaleSide(ctx, g, s, focus);
  }
  function cavity(ctx, cx, cy, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fill();
  }
  function drawFemaleFront(ctx, g, s, focus) {
    const e = (id, x, y, rx, ry, fill, stroke, arm, side) => {
      const c = g.p(x, y);
      paintEllipse(ctx, { id: id, cx: c[0], cy: c[1], rx: s(rx), ry: s(ry), fill: fill, stroke: stroke, focus: focus, arm: arm, side: side });
      return { cx: c[0], cy: c[1], rx: s(rx), ry: s(ry) };
    };
    const ovaryL = e('ovary', 175, 268, 36, 28, '#e4c44a', '#b89020', true, 'top');
    const ovaryR = e('ovary', 825, 268, 36, 28, '#e4c44a', '#b89020', false, 'right');
    follicleDots(ctx, ovaryL.cx, ovaryL.cy, ovaryL.rx, ovaryL.ry, focus === 'ovary');
    follicleDots(ctx, ovaryR.cx, ovaryR.cy, ovaryR.rx, ovaryR.ry, focus === 'ovary');
    const funnelL = mapPts(g, [[145, 230], [195, 218], [210, 250], [195, 280], [140, 275]]);
    const funnelR = mapPts(g, [[855, 230], [805, 218], [790, 250], [805, 280], [860, 275]]);
    paintPoly(ctx, { id: 'funnel', pts: funnelL, fill: '#e8909a', stroke: '#c45c6a', focus: focus, arm: true, side: 'top' });
    paintPoly(ctx, { id: 'funnel', pts: funnelR, fill: '#e8909a', stroke: '#c45c6a', focus: focus, arm: false });
    fingers(ctx, g.p(145, 252)[0], g.p(145, 252)[1], -1, s(18), focus === 'funnel');
    fingers(ctx, g.p(855, 252)[0], g.p(855, 252)[1], 1, s(18), focus === 'funnel');
    const tubeL = mapPts(g, [[200, 248], [280, 175], [380, 155], [470, 210]]);
    const tubeR = mapPts(g, [[800, 248], [720, 175], [620, 155], [530, 210]]);
    paintTube(ctx, { id: 'oviduct', pts: tubeL, width: s(18), focus: focus, arm: true, side: 'top', stroke: '#c45c6a', core: '#f7c3cb' });
    paintTube(ctx, { id: 'oviduct', pts: tubeR, width: s(18), focus: focus, arm: false, stroke: '#c45c6a', core: '#f7c3cb' });
    ciliaAlong(ctx, tubeL, focus === 'oviduct');
    ciliaAlong(ctx, tubeR, focus === 'oviduct');
    e('bladder', 500, 360, 130, 58, BLADDER_C, BLADDER_LINE, true, 'left');
    const uterusPts = mapPts(g, [[500, 145], [620, 195], [600, 320], [545, 390], [455, 390], [400, 320], [380, 195]]);
    paintPoly(ctx, { id: 'uterus', pts: uterusPts, fill: '#e07080', stroke: '#c45c6a', focus: focus, arm: true, side: 'left', ax: g.p(380, 240)[0], ay: g.p(380, 240)[1] });
    const lining = e('lining', 500, 270, 58, 70, '#f4c4cc', '#d9899c', true, 'right');
    cavity(ctx, lining.cx, lining.cy + s(8), lining.rx * 0.22, lining.ry * 0.55);
    paintPoly(ctx, { id: 'cervix', pts: mapPts(g, [[470, 385], [530, 385], [538, 445], [462, 445]]), fill: '#d86a7a', stroke: '#c45c6a', focus: focus, arm: true, side: 'left' });
    const vag = mapPts(g, [[455, 440], [545, 440], [560, 520], [548, 610], [452, 610], [440, 520]]);
    const onV = focus === 'vagina';
    ctx.beginPath();
    vag.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = onV ? SEL : '#e8909a';
    ctx.fill();
    ctx.lineWidth = onV ? 3 : 1.8;
    ctx.strokeStyle = onV ? BLUE : '#c45c6a';
    ctx.stroke();
    const lumen = g.p(500, 530);
    for (let i = 0; i < 7; i++) {
      const y = g.p(500, 460 + i * 22)[1];
      ctx.beginPath();
      ctx.moveTo(g.p(470, 460)[0], y);
      ctx.lineTo(g.p(530, 460)[0], y);
      ctx.strokeStyle = onV ? 'rgba(23,110,170,0.35)' : 'rgba(160,60,70,0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    cavity(ctx, lumen[0], lumen[1], s(8), s(70));
    const vb = bounds(vag, 6);
    hot({ id: 'vagina', x: vb.x, y: vb.y, w: vb.w, h: vb.h, contains: (px, py) => inPoly(px, py, vag) });
    arm('vagina', focus, g.p(560, 530)[0], g.p(560, 530)[1], 'right');
  }
  function drawFemaleSide(ctx, g, s, focus) {
    const e = (id, x, y, rx, ry, fill, stroke, arm, side) => {
      const c = g.p(x, y);
      paintEllipse(ctx, { id: id, cx: c[0], cy: c[1], rx: s(rx), ry: s(ry), fill: fill, stroke: stroke, focus: focus, arm: arm, side: side });
      return c;
    };
    const ovary = e('ovary', 170, 210, 38, 50, OVARY_C, OVARY_LINE, true, 'top');
    follicleDots(ctx, ovary[0], ovary[1], s(38), s(50), focus === 'ovary');
    paintPoly(ctx, { id: 'funnel', pts: mapPts(g, [[255, 165], [325, 150], [338, 188], [310, 205], [250, 215]]), fill: '#f7c3d4', stroke: OVARY_LINE, focus: focus, arm: true, side: 'top' });
    fingers(ctx, g.p(255, 190)[0], g.p(255, 190)[1], -1, s(20), focus === 'funnel');
    const tube = mapPts(g, [[330, 175], [430, 140], [520, 185], [545, 250]]);
    paintTube(ctx, { id: 'oviduct', pts: tube, width: s(16), focus: focus, arm: true, side: 'top', stroke: OVARY_LINE, core: '#fff5f8' });
    ciliaAlong(ctx, tube, focus === 'oviduct');
    e('uterus', 500, 305, 100, 115, '#e07080', '#c45c6a', true, 'left');
    const lining = e('lining', 505, 315, 52, 68, '#f4c4cc', '#d9899c', true, 'right');
    e('bladder', 680, 280, 86, 58, BLADDER_C, BLADDER_LINE, true, 'right');
    cavity(ctx, lining[0] + s(4), lining[1] + s(10), s(14), s(32));
    paintPoly(ctx, { id: 'cervix', pts: mapPts(g, [[470, 410], [540, 405], [555, 455], [465, 460]]), fill: '#d86a7a', stroke: '#c45c6a', focus: focus, arm: true, side: 'left' });
    const vag = mapPts(g, [[470, 450], [555, 448], [600, 530], [620, 610], [480, 620], [450, 540]]);
    const onV = focus === 'vagina';
    ctx.beginPath();
    vag.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = onV ? SEL : '#e8909a';
    ctx.fill();
    ctx.lineWidth = onV ? 3 : 1.8;
    ctx.strokeStyle = onV ? BLUE : '#c45c6a';
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const y = g.p(0, 475 + i * 24)[1];
      ctx.beginPath();
      ctx.moveTo(g.p(485, 0)[0], y);
      ctx.lineTo(g.p(570, 0)[0], y);
      ctx.strokeStyle = onV ? 'rgba(23,110,170,0.35)' : 'rgba(160,60,70,0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    cavity(ctx, g.p(525, 540)[0], g.p(525, 540)[1], s(10), s(55));
    const vb = bounds(vag, 6);
    hot({ id: 'vagina', x: vb.x, y: vb.y, w: vb.w, h: vb.h, contains: (px, py) => inPoly(px, py, vag) });
    arm('vagina', focus, g.p(610, 540)[0], g.p(610, 540)[1], 'right');
  }

  function drawTubule(ctx, w, h, focus) {
    const g = stageGeom(w, h, { top: 28, bottom: 16 });
    corner(ctx, w, 'Section 切面');
    const centres = [[270, 210], [600, 230], [430, 480]];
    centres.forEach((c, i) => {
      const p = g.p(c[0], c[1]);
      const R = g.s(118), r = g.s(64);
      ctx.beginPath();
      ctx.arc(p[0], p[1], R, 0, Math.PI * 2);
      ctx.fillStyle = focus === 'wall' ? SEL : '#f6d5df';
      ctx.fill();
      ctx.lineWidth = focus === 'wall' ? 3 : 1.6;
      ctx.strokeStyle = focus === 'wall' ? BLUE : OVARY_LINE;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
      ctx.fillStyle = focus === 'lumen' ? SEL : '#fff8f4';
      ctx.fill();
      ctx.strokeStyle = focus === 'lumen' ? BLUE : '#e7b8c6';
      ctx.stroke();
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * Math.PI * 2 + i;
        const rad = (R + r) / 2;
        ctx.beginPath();
        ctx.arc(p[0] + Math.cos(a) * rad, p[1] + Math.sin(a) * rad, g.s(16), 0, Math.PI * 2);
        ctx.fillStyle = focus === 'wall' ? '#eef7fc' : '#f4b7c8';
        ctx.fill();
      }
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * Math.PI * 2;
        spermIcon(ctx, p[0] + Math.cos(a) * r * 0.45, p[1] + Math.sin(a) * r * 0.45, a, 0.55, focus === 'lumen' ? BLUE : '#6d7c9a', animTime + k);
      }
      hot({ id: 'wall', x: p[0] - R, y: p[1] - R, w: R * 2, h: R * 2, contains: (px, py) => inEllipse(px, py, p[0], p[1], R, R) && !inEllipse(px, py, p[0], p[1], r, r) });
      hot({ id: 'lumen', x: p[0] - r, y: p[1] - r, w: r * 2, h: r * 2, contains: (px, py) => inEllipse(px, py, p[0], p[1], r, r) });
      if (i === 0 && focus === 'wall') arm('wall', focus, p[0], p[1] - R * 0.7, 'top');
      if (i === 0 && focus === 'lumen') arm('lumen', focus, p[0], p[1], 'right');
    });
    [[435, 250], [320, 348], [540, 355]].forEach((c, i) => {
      const p = g.p(c[0], c[1]);
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc(p[0] + (k % 2) * g.s(18), p[1] + Math.floor(k / 2) * g.s(16), g.s(11), 0, Math.PI * 2);
        ctx.fillStyle = focus === 'interstitial' ? SEL : '#f2c96a';
        ctx.fill();
        ctx.strokeStyle = focus === 'interstitial' ? BLUE : VESICLE_LINE;
        ctx.lineWidth = focus === 'interstitial' ? 2.4 : 1.2;
        ctx.stroke();
      }
      const rw = g.s(40), rh = g.s(36);
      hot({ id: 'interstitial', x: p[0] - 4, y: p[1] - 4, w: rw, h: rh });
      if (i === 0) arm('interstitial', focus, p[0], p[1], 'bottom');
    });
  }

  function drawOvaryIn(ctx, w, h, focus) {
    const g = stageGeom(w, h, { top: 28, bottom: 16 });
    corner(ctx, w, 'Section of an ovary 卵巢切面');
    const c = g.p(500, 330);
    const rx = g.s(280), ry = g.s(200);
    ctx.beginPath();
    ctx.ellipse(c[0], c[1], rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fde8ef';
    ctx.fill();
    ctx.strokeStyle = OVARY_LINE;
    ctx.lineWidth = 2;
    ctx.stroke();
    function follicleAt(x, y, r, fluid) {
      const p = g.p(x, y);
      const rad = g.s(r);
      ctx.beginPath();
      ctx.arc(p[0], p[1], rad, 0, Math.PI * 2);
      ctx.fillStyle = focus === 'follicle' ? SEL : (fluid ? '#fff' : '#f7c2d4');
      ctx.fill();
      ctx.strokeStyle = focus === 'follicle' ? BLUE : OVARY_LINE;
      ctx.lineWidth = focus === 'follicle' ? 3 : 1.5;
      ctx.stroke();
      hot({ id: 'follicle', x: p[0] - rad, y: p[1] - rad, w: rad * 2, h: rad * 2, contains: (px, py) => inEllipse(px, py, p[0], p[1], rad, rad) });
      return p;
    }
    follicleAt(340, 230, 36, false);
    follicleAt(390, 400, 52, false);
    const big = follicleAt(640, 300, 110, true);
    const ov = g.p(700, 250);
    const or = g.s(28);
    ctx.beginPath();
    ctx.arc(ov[0], ov[1], or, 0, Math.PI * 2);
    ctx.fillStyle = focus === 'ovum' ? SEL : '#f6a8c0';
    ctx.fill();
    ctx.strokeStyle = focus === 'ovum' ? BLUE : OVARY_LINE;
    ctx.lineWidth = focus === 'ovum' ? 3 : 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ov[0], ov[1], or * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = '#6d3b55';
    ctx.fill();
    hot({ id: 'ovum', x: ov[0] - or, y: ov[1] - or, w: or * 2, h: or * 2, contains: (px, py) => inEllipse(px, py, ov[0], ov[1], or, or) });
    const lp = g.p(430, 470);
    ctx.beginPath();
    ctx.ellipse(lp[0], lp[1], g.s(70), g.s(46), -0.4, 0, Math.PI * 2);
    ctx.fillStyle = focus === 'luteum' ? SEL : '#f2c14e';
    ctx.fill();
    ctx.strokeStyle = focus === 'luteum' ? BLUE : '#c4922a';
    ctx.lineWidth = focus === 'luteum' ? 3 : 1.6;
    ctx.stroke();
    hot({ id: 'luteum', x: lp[0] - g.s(80), y: lp[1] - g.s(60), w: g.s(160), h: g.s(120), contains: (px, py) => inEllipse(px, py, lp[0], lp[1], g.s(70), g.s(46), -0.4) });
    if (focus === 'follicle') arm('follicle', focus, big[0], big[1] - g.s(110), 'top');
    if (focus === 'ovum') arm('ovum', focus, ov[0], ov[1], 'right');
    if (focus === 'luteum') arm('luteum', focus, lp[0], lp[1], 'bottom');
  }

  function drawOvulation(ctx, w, h, step, time, t) {
    const g = stageGeom(w, h, { top: 40, bottom: 16 });
    const s = step || 0;
    const item = OVU_PROC[s];
    if (item) banner(ctx, w, item.en, item.zh);
    const tm = time || 0;
    const pulse = 1 + Math.sin(tm * 5) * 0.07;
    const oc = g.p(640, 330);
    const orx = g.s(200), ory = g.s(155);
    // Curved pink Oviduct funnel with waving fimbriae on the left catching the released ovum!
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(g.p(80, 210)[0], g.p(80, 210)[1]);
    ctx.quadraticCurveTo(g.p(230, 155)[0], g.p(230, 155)[1], g.p(350, 270)[0], g.p(350, 270)[1]);
    ctx.lineWidth = g.s(54);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#f2b8c2';
    ctx.stroke();
    ctx.lineWidth = g.s(30);
    ctx.strokeStyle = '#fbe4e8';
    ctx.stroke();
    // 6 waving fimbriae fingers fanning toward the ovary
    for (let fi = 0; fi < 6; fi++) {
      const ang = -0.65 + fi * 0.28 + Math.sin(tm * 4 + fi) * (s === 2 ? 0.14 : 0.04);
      const fx = g.p(350, 270)[0], fy = g.p(350, 270)[1];
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + Math.cos(ang) * g.s(36), fy + Math.sin(ang) * g.s(36), fx + Math.cos(ang) * g.s(64), fy + Math.sin(ang) * g.s(64));
      ctx.lineWidth = g.s(10);
      ctx.strokeStyle = '#e89ba8';
      ctx.stroke();
    }
    ctx.restore();
    text(ctx, 'Oviduct 輸卵管', g.p(195, 138)[0], g.p(195, 138)[1], { align: 'center', size: 13, weight: '700', color: '#9c4858' });
    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const bump = 1 + 0.06 * Math.sin(a * 5) + 0.04 * Math.sin(a * 9 + 1);
      const x = oc[0] + Math.cos(a) * orx * bump;
      const y = oc[1] + Math.sin(a) * ory * bump;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = '#f0c94a';
    ctx.fill();
    ctx.strokeStyle = '#d39a1c';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(210,140,30,0.22)';
    for (let i = 0; i < 90; i++) {
      const a = (i * 2.4) % (Math.PI * 2);
      const r = ((i * 37) % 100) / 100;
      ctx.beginPath();
      ctx.arc(oc[0] + Math.cos(a) * orx * r * 0.9, oc[1] + Math.sin(a) * ory * r * 0.9, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    text(ctx, 'Ovary 卵巢', oc[0], oc[1] + ory + g.s(26), { align: 'center', size: 13, weight: '700' });

    function follicle(cx, cy, r, kind, on) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = kind === 'fluid' ? (on ? '#fff' : '#fff6f0') : '#f4b6c8';
      ctx.fill();
      ctx.strokeStyle = on ? BLUE : '#d9899c';
      ctx.lineWidth = on ? 3 : 1.5;
      ctx.stroke();
    }
    function ovumAt(x, y, r, on) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = on ? '#f7c2d4' : '#f6a8c0';
      ctx.fill();
      ctx.strokeStyle = on ? BLUE : '#c45c84';
      ctx.lineWidth = on ? 2.4 : 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, r * 0.38, 0, Math.PI * 2);
      ctx.fillStyle = '#6d3b55';
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2 + tm;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35, Math.max(2.2, r * 0.22), 0, Math.PI * 2);
        ctx.fillStyle = '#f3b0cb';
        ctx.fill();
      }
    }
    function arrow(a, b, on) {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.strokeStyle = on ? BLUE : '#333';
      ctx.lineWidth = on ? 2.4 : 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(b[0], b[1]);
      ctx.lineTo(b[0] - ux * 8 + uy * 5, b[1] - uy * 8 - ux * 5);
      ctx.lineTo(b[0] - ux * 8 - uy * 5, b[1] - uy * 8 + ux * 5);
      ctx.closePath();
      ctx.fillStyle = on ? BLUE : '#333';
      ctx.fill();
    }
    function yellowBody(cx, cy, radius, on) {
      const k = radius * (on ? pulse : 1);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      for (let i = 0; i <= 18; i++) {
        const a = i / 18 * Math.PI * 2;
        const rr = k * (1 + 0.22 * Math.sin(a * 4 + tm * (on ? 3 : 0)));
        const x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.82;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.closePath();
      const grad = ctx.createRadialGradient(-k * 0.2, -k * 0.2, k * 0.15, 0, 0, k);
      grad.addColorStop(0, '#ffe566');
      grad.addColorStop(0.45, '#f2c14e');
      grad.addColorStop(1, '#d99a12');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#c48408';
      ctx.lineWidth = on ? 2.8 : 1.6;
      ctx.stroke();
      ctx.fillStyle = 'rgba(180,110,10,0.28)';
      for (let i = 0; i < 10; i++) {
        ctx.beginPath();
        ctx.arc(-k * 0.3 + (i % 5) * k * 0.18, -k * 0.2 + Math.floor(i / 5) * k * 0.28, k * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      if (on) {
        ctx.beginPath();
        ctx.arc(0, 0, k * 1.25 + Math.sin(tm * 6) * 4, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(242,193,78,0.85)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
    }

    const smallA = [oc[0] + orx * 0.62, oc[1] + ory * 0.08];
    const smallB = [oc[0] + orx * 0.52, oc[1] + ory * 0.42];
    const mature = [oc[0] + orx * 0.08, oc[1] + ory * 0.42];
    const rupture = [oc[0] - orx * 0.72, oc[1] + ory * 0.08];
    const luteum = [oc[0] - orx * 0.18, oc[1] - ory * 0.42];
    const luteumOld = [oc[0] + orx * 0.18, oc[1] - ory * 0.46];

    follicle(smallA[0], smallA[1], g.s(12), 'solid', s === 0);
    follicle(smallB[0], smallB[1], g.s(s === 0 ? 18 * pulse : 16), 'solid', s === 0);
    const matureR = g.s((s === 0 ? 38 + Math.sin(tm * 3) * 4 : 42) * (s === 1 ? pulse : 1));
    if (s < 3) {
      follicle(mature[0], mature[1], matureR, 'fluid', s === 0 || s === 1);
      if (s < 2) ovumAt(mature[0] + g.s(10), mature[1] - g.s(4), g.s(16), s === 0 || s === 1);
    } else {
      ctx.beginPath();
      ctx.arc(mature[0], mature[1], g.s(22), 0.35, Math.PI * 1.7);
      ctx.strokeStyle = '#d9899c';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    arrow(smallA, smallB, s === 0);
    arrow(smallB, [mature[0] + g.s(36), mature[1] - g.s(6)], s === 0);
    arrow([mature[0] - g.s(40), mature[1] - g.s(10)], rupture, s === 2);
    arrow(rupture, luteum, s === 4);
    arrow(luteum, luteumOld, s === 4);

    const tube = [
      g.p(40, 500), g.p(55, 340), g.p(120, 180), g.p(230, 110), g.p(340, 145), g.p(430, 220)
    ];
    ctx.beginPath();
    tube.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.strokeStyle = '#f0b09a';
    ctx.lineWidth = g.s(78);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#fff7ee';
    ctx.lineWidth = g.s(52);
    ctx.stroke();
    ctx.strokeStyle = s === 3 ? BLUE : '#e08a90';
    ctx.lineWidth = s === 3 ? 3 : 1.5;
    ctx.stroke();
    const fun = g.p(455, 255);
    const fingers = [[-38, -28], [-8, -42], [22, -22], [8, 18], [-28, 16]];
    fingers.forEach(off => {
      ctx.beginPath();
      ctx.moveTo(fun[0], fun[1]);
      ctx.quadraticCurveTo(fun[0] + off[0] * 0.4, fun[1] + off[1] * 0.4, fun[0] + off[0], fun[1] + off[1]);
      ctx.strokeStyle = s === 3 ? BLUE : '#e7a0b0';
      ctx.lineWidth = s === 3 ? 5 : 4;
      ctx.lineCap = 'round';
      ctx.stroke();
    });
    text(ctx, 'Oviduct 輸卵管', g.p(130, 250)[0], g.p(130, 250)[1], { size: 13, weight: '700', color: s === 3 ? BLUE : INK });
    text(ctx, 'Funnel 喇叭口', fun[0] + g.s(8), fun[1] - g.s(58), { size: 13, weight: '700', color: s === 3 ? BLUE : INK });
    text(ctx, 'Growing follicle', smallA[0] + g.s(28), smallA[1] - 32, { size: 12, weight: '700', color: s === 0 ? BLUE : MUTED });
    text(ctx, '發育中卵泡', smallA[0] + g.s(28), smallA[1] - 14, { size: 12, weight: '700', color: s === 0 ? BLUE : MUTED });

    let ov = s < 2
      ? [mature[0] + g.s(10), mature[1] - g.s(4)]
      : s === 2
        ? [rupture[0] + Math.sin(tm * 4) * 5, rupture[1] + Math.cos(tm * 3) * 4]
        : [tube[3][0] + (s === 3 ? Math.sin(tm * 3) * 4 : g.s(40)), tube[3][1] - g.s(s === 3 ? 8 : 20)];
    if (s === 3) {
      const u = (Math.sin(tm * 1.4) + 1) / 2;
      ov = [
        tube[4][0] * (1 - u) + tube[2][0] * u,
        tube[4][1] * (1 - u) + tube[2][1] * u
      ];
      arrow([fun[0] - g.s(10), fun[1]], ov, true);
    }
    if (s >= 2 && s <= 3) ovumAt(ov[0], ov[1], g.s(15), true);
    if (s === 2) text(ctx, 'Ovulation 排卵', rupture[0] - g.s(10), rupture[1] + g.s(36), { size: 13, weight: '700', color: BLUE });
    if (s === 1) text(ctx, 'LH surge 促黃體激素高峰', w / 2, 54, { align: 'center', size: 15, weight: '700', color: BLUE });

    if (s >= 4) {
      const grow = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(tm * 3));
      yellowBody(luteum[0], luteum[1], g.s(48) * grow, true);
      yellowBody(luteumOld[0], luteumOld[1], g.s(40), false);
      text(ctx, 'Corpus luteum 黃體', luteum[0], luteum[1] - g.s(62), { align: 'center', size: 13, weight: '700', color: '#c48408' });
    } else {
      yellowBody(luteumOld[0], luteumOld[1], g.s(20), false);
    }
  }

  function spermIcon(ctx, x, y, angle, scale, color, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle || 0);
    ctx.scale(scale || 1, scale || 1);
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, 0);
    const wave = Math.sin((time || 0) * 7) * 4;
    ctx.quadraticCurveTo(16, wave, 28, -wave * 0.4);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawSperm(ctx, w, h, focus) {
    const g = stageGeom(w, h, { top: 28, bottom: 32 });
    corner(ctx, w, 'One sperm 一條精子');
    footNote(ctx, w, h, 'Many are produced · an ovum is much larger · 會產生很多條 · 卵大很多');
    const head = g.p(230, 300);
    const rx = g.s(78), ry = g.s(100);
    const midX = head[0] + rx - g.s(8);
    const midW = g.s(154);
    const midH = g.s(36);
    const tailPts = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      const x = midX + midW - g.s(3) + u * g.s(420);
      const y = head[1] + Math.sin(u * 5 + animTime * 5) * g.s(18) * u;
      tailPts.push([x, y]);
    }
    function headHit(px, py, front) {
      if (!inEllipse(px, py, head[0], head[1], rx, ry)) return false;
      return front ? px < head[0] - rx * 0.05 : px >= head[0] - rx * 0.05;
    }
    roundRect(ctx, midX, head[1] - midH / 2, midW, midH, midH / 2);
    ctx.fillStyle = focus === 'midpiece' ? SEL : '#e07a5f';
    ctx.fill();
    ctx.strokeStyle = focus === 'midpiece' ? BLUE : '#b5523c';
    ctx.lineWidth = focus === 'midpiece' ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = focus === 'midpiece' ? BLUE : '#f6d2b8';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(midX + g.s(20) + i * g.s(18), head[1], g.s(7), g.s(11), 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(head[0], head[1], rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = focus === 'nucleus' ? SEL : '#6e8cba';
    ctx.fill();
    ctx.lineWidth = focus === 'membrane' ? 4 : 1.6;
    ctx.strokeStyle = focus === 'membrane' ? BLUE : '#314e79';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(head[0], head[1], rx, ry, 0, Math.PI * 0.62, Math.PI * 1.38);
    ctx.ellipse(head[0] + rx * 0.05, head[1], rx * 0.62, ry * 0.62, 0, Math.PI * 1.38, Math.PI * 0.62, true);
    ctx.closePath();
    ctx.fillStyle = focus === 'acrosome' ? SEL : '#f2c14e';
    ctx.fill();
    ctx.strokeStyle = focus === 'acrosome' ? BLUE : '#c4922a';
    ctx.lineWidth = focus === 'acrosome' ? 3 : 1.5;
    ctx.stroke();
    ctx.beginPath();
    tailPts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.strokeStyle = focus === 'tail' ? BLUE : '#5c6b73';
    ctx.lineWidth = focus === 'tail' ? 5 : 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (focus === 'membrane') {
      ctx.beginPath();
      ctx.ellipse(head[0], head[1], rx + 3, ry + 3, 0, 0, Math.PI * 2);
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    hot({ id: 'acrosome', x: head[0] - rx, y: head[1] - ry, w: rx, h: ry * 2, contains: (px, py) => headHit(px, py, true) });
    hot({ id: 'nucleus', x: head[0] - rx * 0.2, y: head[1] - ry, w: rx * 1.3, h: ry * 2, contains: (px, py) => headHit(px, py, false) });
    hot({ id: 'midpiece', x: midX, y: head[1] - midH, w: midW, h: midH * 2 });
    const tb = bounds(tailPts, 12);
    hot({ id: 'tail', x: tb.x, y: tb.y, w: tb.w, h: tb.h, contains: (px, py) => nearLine(px, py, tailPts, 14) });
    hot({ id: 'membrane', x: head[0] - rx - 8, y: head[1] - ry - 8, w: rx * 2 + midW + g.s(440), h: ry * 2 + 16, contains: (px, py) => {
      const edge = headHit(px, py, true) || headHit(px, py, false);
      const shell = inEllipse(px, py, head[0], head[1], rx + 8, ry + 8) && !inEllipse(px, py, head[0], head[1], rx - 10, ry - 10);
      return shell && !edge;
    } });
    if (focus === 'acrosome') arm('acrosome', focus, head[0] - rx * 0.55, head[1], 'left');
    if (focus === 'nucleus') arm('nucleus', focus, head[0] + rx * 0.2, head[1], 'top');
    if (focus === 'midpiece') arm('midpiece', focus, midX + midW / 2, head[1], 'bottom');
    if (focus === 'tail') arm('tail', focus, tailPts[8][0], tailPts[8][1], 'bottom');
    if (focus === 'membrane') arm('membrane', focus, head[0], head[1] - ry, 'top');
  }

  function drawOvum(ctx, w, h, focus) {
    const g = stageGeom(w, h, { top: 26, bottom: 32 });
    corner(ctx, w, 'One ovum 一顆卵');
    footNote(ctx, w, h, 'Much larger than a sperm · usually one at a time · 比精子大很多 · 通常每次一顆');
    const c = g.p(500, 310);
    const R = g.s(150);
    const cells = [];
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2;
      cells.push([c[0] + Math.cos(a) * (R + g.s(78)), c[1] + Math.sin(a) * (R + g.s(78))]);
    }
    cells.forEach(p => {
      ctx.beginPath();
      ctx.arc(p[0], p[1], g.s(22), 0, Math.PI * 2);
      ctx.fillStyle = focus === 'follicle' ? SEL : '#f3b0cb';
      ctx.fill();
      ctx.strokeStyle = focus === 'follicle' ? BLUE : OVARY_LINE;
      ctx.lineWidth = focus === 'follicle' ? 2.5 : 1.2;
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(c[0], c[1], R + g.s(48), 0, Math.PI * 2);
    ctx.arc(c[0], c[1], R + g.s(8), 0, Math.PI * 2, true);
    ctx.fillStyle = focus === 'jelly' ? 'rgba(214,239,255,0.95)' : 'rgba(242,193,78,0.45)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c[0], c[1], R + g.s(28), 0, Math.PI * 2);
    ctx.strokeStyle = focus === 'jelly' ? BLUE : '#c4922a';
    ctx.lineWidth = focus === 'jelly' ? 3 : 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c[0], c[1], R, 0, Math.PI * 2);
    ctx.fillStyle = focus === 'cytoplasm' ? SEL : '#fde8ef';
    ctx.fill();
    ctx.lineWidth = focus === 'membrane' ? 5 : 2;
    ctx.strokeStyle = focus === 'membrane' ? BLUE : '#c45c84';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c[0], c[1], g.s(36), 0, Math.PI * 2);
    ctx.fillStyle = focus === 'nucleus' ? SEL : '#8d4d6a';
    ctx.fill();
    ctx.strokeStyle = focus === 'nucleus' ? BLUE : '#5c3048';
    ctx.lineWidth = focus === 'nucleus' ? 3 : 1.4;
    ctx.stroke();
    const outer = R + g.s(100);
    hot({ id: 'follicle', x: c[0] - outer, y: c[1] - outer, w: outer * 2, h: outer * 2, contains: (px, py) => {
      const d = Math.hypot(px - c[0], py - c[1]);
      return d <= R + g.s(100) && d >= R + g.s(52);
    } });
    hot({ id: 'jelly', x: c[0] - R - g.s(56), y: c[1] - R - g.s(56), w: (R + g.s(56)) * 2, h: (R + g.s(56)) * 2, contains: (px, py) => {
      const d = Math.hypot(px - c[0], py - c[1]);
      return d <= R + g.s(52) && d >= R + g.s(4);
    } });
    hot({ id: 'membrane', x: c[0] - R - 12, y: c[1] - R - 12, w: (R + 12) * 2, h: (R + 12) * 2, contains: (px, py) => {
      const d = Math.hypot(px - c[0], py - c[1]);
      return d <= R + g.s(8) && d >= R - g.s(16);
    } });
    hot({ id: 'cytoplasm', x: c[0] - R, y: c[1] - R, w: R * 2, h: R * 2, contains: (px, py) => {
      const d = Math.hypot(px - c[0], py - c[1]);
      return d < R - g.s(16) && d > g.s(40);
    } });
    hot({ id: 'nucleus', x: c[0] - g.s(40), y: c[1] - g.s(40), w: g.s(80), h: g.s(80), contains: (px, py) => Math.hypot(px - c[0], py - c[1]) <= g.s(40) });
    const side = { nucleus: 'top', cytoplasm: 'left', membrane: 'right', jelly: 'right', follicle: 'top' }[focus] || 'right';
    const anchorAt = {
      nucleus: [c[0], c[1] - g.s(10)],
      cytoplasm: [c[0] - R * 0.4, c[1]],
      membrane: [c[0] + R, c[1]],
      jelly: [c[0] + R + g.s(28), c[1]],
      follicle: [c[0], c[1] - R - g.s(78)]
    }[focus];
    if (anchorAt) arm(focus, focus, anchorAt[0], anchorAt[1], side);
  }

  function banner(ctx, w, en, zh) {
    text(ctx, en, w / 2, 16, { align: 'center', size: 16, weight: '700', color: BLUE });
    text(ctx, zh, w / 2, 36, { align: 'center', size: 13, weight: '650', color: MUTED });
  }
  function spermIconAt(ctx, x, y, angle, scale, color, time) {
    spermIcon(ctx, x, y, angle, scale, color, time);
  }
  function drawTract(ctx, g, opt) {
    opt = opt || {};
    const s = n => g.s(n);
    const ovary = g.p(160, 175);
    ctx.beginPath();
    ctx.ellipse(ovary[0], ovary[1], s(34), s(46), 0, 0, Math.PI * 2);
    ctx.fillStyle = OVARY_C;
    ctx.fill();
    ctx.strokeStyle = OVARY_LINE;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const tube = mapPts(g, [[240, 165], [340, 115], [460, 145], [540, 220]]);
    ctx.beginPath();
    tube.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.strokeStyle = OVARY_LINE;
    ctx.lineWidth = s(18);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#fff6f8';
    ctx.lineWidth = s(8);
    ctx.stroke();
    const uterus = g.p(560, 350);
    const urx = s(130), ury = s(145);
    ctx.beginPath();
    ctx.ellipse(uterus[0], uterus[1], urx, ury, 0, 0, Math.PI * 2);
    ctx.fillStyle = opt.thick ? '#f4b7c6' : UTERUS_C;
    ctx.fill();
    ctx.strokeStyle = OVARY_LINE;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(uterus[0], uterus[1] + s(8), urx * 0.62, ury * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = opt.thick ? '#f8d0da' : LINING_C;
    ctx.fill();
    const vagina = mapPts(g, [[500, 490], [630, 490], [660, 610], [470, 610]]);
    ctx.beginPath();
    vagina.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = '#f0c9d2';
    ctx.fill();
    ctx.stroke();
    return { ovary: ovary, tube: tube, uterus: uterus, urx: urx, ury: ury, vagina: g.p(560, 545), cervix: g.p(560, 490) };
  }
  function ovumDot(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color || '#f6a8c4';
    ctx.fill();
    ctx.strokeStyle = OVARY_LINE;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = '#6d3b55';
    ctx.fill();
  }
  function drawBigOvum(ctx, cx, cy, R, step, local, time) {
    // 1. 16 surrounding Follicle cells (with nuclei)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const fx = cx + Math.cos(a) * (R + 28), fy = cy + Math.sin(a) * (R + 28);
      const fr = Math.max(7, R * 0.13);
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fillStyle = '#f5b8d0';
      ctx.fill();
      ctx.strokeStyle = '#d47c9c';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(fx, fy, fr * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#a85070';
      ctx.fill();
    }
    // 2. Translucent Jelly coat (zona pellucida)
    ctx.beginPath();
    ctx.arc(cx, cy, R + 18, 0, Math.PI * 2);
    ctx.fillStyle = step >= 4 ? 'rgba(56,189,248,0.28)' : 'rgba(242,193,78,0.36)';
    ctx.fill();
    ctx.strokeStyle = step >= 4 ? BLUE : '#d9a42c';
    ctx.lineWidth = step >= 4 ? 3.5 : 1.5;
    ctx.stroke();

    // 3. Richly shaded Ovum cytoplasm + Cell membrane (hardens into glowing Fertilisation membrane at step 4!)
    const grad = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.1, cx, cy, R);
    grad.addColorStop(0, '#fff5f8');
    grad.addColorStop(1, '#f8c8da');
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = step >= 4 ? 5.5 : 2.4;
    ctx.strokeStyle = step >= 4 ? BLUE : '#c45c84';
    ctx.stroke();
    if (step >= 4) {
      ctx.beginPath();
      ctx.arc(cx, cy, R + 5 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(23,110,170,0.45)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // 4. Step 2: Acrosome enzyme burst digesting a clear channel through the jelly coat!
    if (step === 2) {
      const chW = 14 + local * 22;
      ctx.beginPath();
      ctx.ellipse(cx - R - 8 + local * 10, cy, chW, 12, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fill();
      for (let ei = 0; ei < 8; ei++) {
        const ea = -0.9 + (ei / 7) * 1.8;
        const er = 8 + ((time * 28 + ei * 5) % 24);
        ctx.beginPath();
        ctx.arc(cx - R - 12 + Math.cos(ea) * er, cy + Math.sin(ea) * er, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#eab308';
        ctx.fill();
      }
      const leadX = cx - R - 34 + local * 28;
      spermIconAt(ctx, leadX, cy, 0, 1.25, BLUE, time);
      text(ctx, 'Acrosome enzymes digest jelly coat', cx - R - 20, cy - R * 0.42, { align: 'right', size: 12, weight: '700', color: BLUE });
      text(ctx, '頂體釋出酶消化膠質膜', cx - R - 20, cy - R * 0.42 + 16, { align: 'right', size: 12, weight: '700', color: BLUE });
    }

    // 5. Female (23) & Male (23) pronuclei migrating & fusing into Diploid Zygote (2n = 46)!
    const spermIn = step >= 3;
    const fused = (step === 3 && local > 0.72) || step >= 4;
    const mProg = step === 3 ? Math.min(1, local / 0.72) : 1;
    const fX = cx + (fused ? 0 : 22 * (1 - mProg * 0.5));
    const mX = cx - R * 0.62 + mProg * (R * 0.62);

    // Ovum nucleus (or fused 2n=46 zygote nucleus)
    ctx.beginPath();
    ctx.arc(fX, cy, fused ? 26 : 18, 0, Math.PI * 2);
    ctx.fillStyle = fused ? '#6b21a8' : '#8d4d6a';
    ctx.fill();
    ctx.strokeStyle = fused ? '#facc15' : '#581c3a';
    ctx.lineWidth = fused ? 3.5 : 1.8;
    ctx.stroke();
    text(ctx, fused ? '2n=46' : '23', fX, cy + 4, { align: 'center', size: fused ? 12 : 11, weight: '700', color: '#fff' });

    if (spermIn && !fused) {
      // Dotted migration path + blue Male pronucleus (23)
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(mX + 14, cy);
      ctx.lineTo(fX - 18, cy);
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(mX, cy, 14, 0, Math.PI * 2);
      ctx.fillStyle = BLUE;
      ctx.fill();
      text(ctx, '23', mX, cy + 4, { align: 'center', size: 11, weight: '700', color: '#fff' });
      // Sperm tail left behind outside the membrane!
      ctx.beginPath();
      ctx.moveTo(cx - R - 18, cy);
      ctx.quadraticCurveTo(cx - R - 46, cy + Math.sin(time * 6) * 8, cx - R - 74, cy - Math.sin(time * 6) * 6);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      text(ctx, 'Tail left outside 尾留在外面', cx - R - 20, cy + 28, { align: 'right', size: 11, weight: '700', color: MUTED });
    }

    // 6. Step 4: Hardened fertilisation membrane blocks 5 trailing sperm with red X markers!
    if (step >= 4) {
      const recoil = Math.sin(time * 4) * 5;
      for (let i = 0; i < 5; i++) {
        const a = -1.1 + i * 0.55;
        const sx = cx + Math.cos(a) * (R + 48 + recoil), sy = cy + Math.sin(a) * (R + 48 + recoil);
        spermIconAt(ctx, sx, sy, a + Math.PI, 0.85, '#8aa0b8', time + i);
        text(ctx, '✕', cx + Math.cos(a) * (R + 26), cy + Math.sin(a) * (R + 26) + 4, { align: 'center', size: 13, weight: '800', color: '#dc2626' });
      }
      text(ctx, 'Fertilisation membrane blocks other sperm · 受精膜阻止其他精子進入', cx, cy + R + 46, { align: 'center', size: 13, weight: '700', color: BLUE });
    }
  }
  function cluster(ctx, x, y, n, r) {
    const spots = n === 2 ? [[-8, 0], [8, 0]] : n === 4 ? [[-8, -8], [8, -8], [-8, 8], [8, 8]] : [[-10, -8], [0, -10], [10, -6], [-12, 4], [0, 6], [12, 4], [-4, 14], [8, 14]];
    spots.slice(0, n).forEach(p => {
      ctx.beginPath();
      ctx.arc(x + p[0], y + p[1], r, 0, Math.PI * 2);
      ctx.fillStyle = '#f6a8c4';
      ctx.fill();
      ctx.strokeStyle = OVARY_LINE;
      ctx.stroke();
    });
  }
  function drawFert(ctx, w, h, step, local, time) {
    const item = FERT[step];
    banner(ctx, w, item.en, item.zh);
    if (step >= 2) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      drawTract(ctx, stageGeom(w, h, { top: 52, bottom: 12 }), {});
      ctx.restore();
      drawBigOvum(ctx, w * 0.52, Math.min(h * 0.56, h - 36), Math.min(w * 0.18, (h - 88) * 0.34), step, local, time);
      return;
    }
    if (step === 1) {
      // Step 2 (In the oviduct): Zoomed-in oviduct lumen with waving cilia, large ovum on right & racing sperm!
      const topY = h * 0.24, botY = h * 0.82, midY = (topY + botY) * 0.5;
      ctx.fillStyle = '#fbe8ee';
      ctx.fillRect(24, topY, w - 48, botY - topY);
      // Top & bottom pink oviduct walls
      ctx.fillStyle = '#e89ba8';
      ctx.fillRect(24, topY - 18, w - 48, 22);
      ctx.fillRect(24, botY - 4, w - 48, 22);
      // Waving cilia lining the oviduct wall
      ctx.strokeStyle = '#c45c84';
      ctx.lineWidth = 1.6;
      for (let x = 40; x < w - 40; x += 16) {
        const sway = Math.sin(time * 6 + x * 0.08) * 5;
        ctx.beginPath(); ctx.moveTo(x, topY + 4); ctx.quadraticCurveTo(x + sway, topY + 12, x + sway * 1.4, topY + 18); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, botY - 4); ctx.quadraticCurveTo(x + sway, botY - 12, x + sway * 1.4, botY - 18); ctx.stroke();
      }
      // Large ovum waiting on the right
      const ovX = w * 0.76, ovR = Math.min(w * 0.10, (botY - topY) * 0.28);
      ctx.beginPath(); ctx.arc(ovX, midY, ovR + 14, 0, Math.PI * 2); ctx.fillStyle = 'rgba(242,193,78,0.35)'; ctx.fill();
      ctx.beginPath(); ctx.arc(ovX, midY, ovR, 0, Math.PI * 2); ctx.fillStyle = '#fde8ef'; ctx.fill();
      ctx.strokeStyle = '#c45c84'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.beginPath(); ctx.arc(ovX, midY, ovR * 0.34, 0, Math.PI * 2); ctx.fillStyle = '#8d4d6a'; ctx.fill();
      text(ctx, 'Ovum 卵', ovX, midY + ovR + 30, { align: 'center', size: 13, weight: '700', color: '#9c4858' });
      text(ctx, 'Oviduct lumen 輸卵管腔', w * 0.32, topY + 34, { align: 'center', size: 12, weight: '700', color: '#9c4858' });
      // 6 sperm racing from left toward the ovum
      for (let i = 0; i < 6; i++) {
        const lead = i === 0;
        const sx = w * 0.14 + (lead ? local * w * 0.48 : clamp(local * 0.9 - i * 0.08, 0, 0.85) * w * 0.44);
        const sy = midY + (lead ? 0 : ((i % 2 === 0 ? 1 : -1) * (22 + i * 10))) + Math.sin(time * 8 + i) * 6;
        spermIconAt(ctx, sx, sy, 0, lead ? 1.15 : 0.88, lead ? BLUE : '#6e8cba', time + i);
      }
      return;
    }
    // Step 1 (Towards the oviduct): Full female tract with animated glowing route & 12 swimming sperm + clear labels!
    const g = stageGeom(w, h, { top: 52, bottom: 12 });
    const L = drawTract(ctx, g, {});
    const route = [L.vagina, L.cervix, L.uterus, L.tube[3], L.tube[2], L.tube[1]];
    // Dashed blue path arrow showing sperm swimming route
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    route.forEach((pt, idx) => idx ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]));
    ctx.strokeStyle = 'rgba(23,110,170,0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    const u = 0.08 + local * 0.65;
    for (let i = 0; i < 12; i++) {
      const ui = clamp(u - i * 0.045, 0.01, 0.96);
      const p = polyPoint(route, ui);
      const p2 = polyPoint(route, Math.min(1, ui + 0.02));
      const ang = Math.atan2(p2[1] - p[1], p2[0] - p[0]);
      const lead = i === 0;
      spermIconAt(ctx, p[0], p[1] + ((i % 3) - 1) * 7, ang, lead ? 1.0 : 0.72, lead ? BLUE : '#7f93ad', time + i);
    }
    const ov = polyPoint(L.tube, 0.55);
    ovumDot(ctx, ov[0], ov[1], g.s(18));
    // Pulsing target ring around waiting ovum
    ctx.beginPath();
    ctx.arc(ov[0], ov[1], g.s(24) + Math.sin(time * 5) * 3, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(23,110,170,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'Ovum 卵', ov[0], ov[1] - g.s(30), { align: 'center', size: 12, weight: '700', color: BLUE });
    text(ctx, 'Vagina 陰道', L.vagina[0] + g.s(76), L.vagina[1] - 4, { align: 'left', size: 12, weight: '700', color: MUTED });
    text(ctx, 'Uterus 子宮', L.uterus[0] + L.urx + 12, L.uterus[1], { align: 'left', size: 12, weight: '700', color: MUTED });
  }
  function drawImplant(ctx, w, h, step, local) {
    const item = IMPLANT[step];
    banner(ctx, w, item.en, item.zh);
    const g = stageGeom(w, h, { top: 52, bottom: 12 });
    const L = drawTract(ctx, g, { thick: step === 2 });
    if (step === 0) {
      const n = local < 0.34 ? 2 : local < 0.67 ? 4 : 8;
      const p = polyPoint(L.tube, 0.35 + local * 0.5);
      cluster(ctx, p[0], p[1], n, 7);
    } else if (step === 1) {
      const p = polyPoint([L.tube[3], L.uterus], local * 0.8);
      cluster(ctx, p[0], p[1], 8, 7);
    } else {
      const y = L.uterus[1] - 10 + local * g.s(30);
      cluster(ctx, L.uterus[0], y, 8, 8);
      text(ctx, 'lining 子宮內膜', L.uterus[0] + L.urx + 8, L.uterus[1], { size: 13, weight: '700', color: BLUE });
    }
  }
  function fetusShape(ctx, x, y, scale) {
    ctx.save();
    ctx.fillStyle = '#f6d2c4';
    ctx.strokeStyle = '#c49a8c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y - 16 * scale, 34 * scale, 46 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y + 36 * scale, 26 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  function drawArrow(ctx, x1, y1, x2, y2, color, size) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const s = size || 6;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.2, s * 0.22);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - s * Math.cos(ang - 0.5), y2 - s * Math.sin(ang - 0.5));
    ctx.lineTo(x2 - s * Math.cos(ang + 0.5), y2 - s * Math.sin(ang + 0.5));
    ctx.closePath();
    ctx.fill();
  }
  function drawPlacenta(ctx, w, h, focus) {
    const g = stageGeom(w, h, { top: 18, bottom: 28, left: 10, right: 10 });
    const on = id => focus === id;
    const wall = { x: g.p(40, 70)[0], y: g.p(40, 70)[1], w: g.s(210), h: g.s(470) };
    roundRect(ctx, wall.x, wall.y, wall.w + g.s(40), wall.h, 6);
    ctx.fillStyle = on('uterus') ? SEL : '#f3c4a8';
    ctx.fill();
    ctx.strokeStyle = on('uterus') ? BLUE : '#e0a888';
    ctx.lineWidth = on('uterus') ? 4 : 1.4;
    ctx.stroke();
    hot({ id: 'uterus', x: wall.x, y: wall.y, w: wall.w, h: wall.h });
    arm('uterus', focus, wall.x + 10, wall.y + 24, 'right');

    const pool = { x: g.p(160, 78)[0], y: g.p(160, 78)[1], w: g.s(470), h: g.s(455) };
    roundRect(ctx, pool.x, pool.y, pool.w, pool.h, 8);
    const grad = ctx.createLinearGradient(pool.x, 0, pool.x + pool.w, 0);
    if (on('mother')) {
      grad.addColorStop(0, '#b8d8f0');
      grad.addColorStop(1, '#9ec8e8');
    } else {
      grad.addColorStop(0, '#e07080');
      grad.addColorStop(0.42, '#c45c88');
      grad.addColorStop(0.7, '#5a78c8');
      grad.addColorStop(1, '#4a6cc0');
    }
    ctx.save();
    roundRect(ctx, pool.x, pool.y, pool.w, pool.h, 8);
    ctx.clip();
    ctx.fillStyle = grad;
    ctx.fillRect(pool.x, pool.y, pool.w, pool.h);
    ctx.restore();
    ctx.strokeStyle = on('mother') ? BLUE : '#3d5aa8';
    ctx.lineWidth = on('mother') ? 4 : 1.6;
    roundRect(ctx, pool.x, pool.y, pool.w, pool.h, 8);
    ctx.stroke();
    hot({ id: 'mother', x: pool.x, y: pool.y, w: pool.w, h: pool.h });
    arm('mother', focus, pool.x + pool.w * 0.72, pool.y + 28, 'top');

    const uaX = g.p(155, 0)[0];
    ctx.strokeStyle = on('uterus') ? BLUE : '#e24a63';
    ctx.lineWidth = on('uterus') ? 16 : 12;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(uaX, wall.y);
    ctx.lineTo(uaX, wall.y + wall.h);
    ctx.stroke();
    ctx.strokeStyle = on('mother') ? BLUE : '#e24a63';
    ctx.lineWidth = 7;
    [[110, 0.18], [200, 0.38], [80, 0.72]].forEach(row => {
      const y = pool.y + pool.h * row[1];
      ctx.beginPath();
      ctx.moveTo(uaX, y);
      ctx.lineTo(uaX + g.s(row[0]), y);
      ctx.stroke();
    });

    const tree = [
      [0, -95, 55, 28, -0.5],
      [-50, -55, 48, 26, -0.2],
      [40, -40, 50, 27, 0.35],
      [-70, 5, 46, 24, 0.15],
      [8, 20, 52, 30, -0.15],
      [55, 55, 44, 24, 0.4],
      [-35, 70, 48, 26, 0.2],
      [25, 95, 42, 22, -0.25]
    ];
    const ox = g.p(390, 0)[0], oy = g.p(0, 300)[1];
    ctx.fillStyle = on('villi') ? SEL : '#f4dce4';
    ctx.strokeStyle = on('villi') ? BLUE : '#d07090';
    ctx.lineWidth = on('villi') ? 3.2 : 2;
    tree.forEach(l => {
      ctx.beginPath();
      ctx.ellipse(ox + g.s(l[0]), oy + g.s(l[1]), g.s(l[2]), g.s(l[3]), l[4], 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(g.p(620, 250)[0], g.p(0, 250)[1]);
    ctx.quadraticCurveTo(g.p(520, 260)[0], g.p(0, 280)[1], ox + g.s(20), oy);
    ctx.lineWidth = on('villi') ? 18 : 14;
    ctx.strokeStyle = on('villi') ? BLUE : '#f0c8d4';
    ctx.lineCap = 'round';
    ctx.stroke();
    hot({ id: 'villi', x: ox - g.s(130), y: oy - g.s(130), w: g.s(250), h: g.s(260) });
    arm('villi', focus, ox - g.s(40), oy - g.s(100), 'top');

    function vessel(pts, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((p, i) => {
        const xy = [ox + g.s(p[0]), oy + g.s(p[1])];
        if (i === 0) ctx.moveTo(xy[0], xy[1]);
        else ctx.lineTo(xy[0], xy[1]);
      });
      ctx.stroke();
    }
    const fetalCol = on('fetal') ? BLUE : '#3d7ad0';
    const fetalPink = on('fetal') ? BLUE : '#e45c78';
    vessel([[210, -20], [80, -10], [20, -70], [-10, -100]], fetalPink, 5);
    vessel([[210, -10], [90, 10], [10, 25], [-55, 8]], fetalPink, 4.2);
    vessel([[200, 5], [70, 40], [30, 90], [-20, 75]], fetalPink, 4);
    vessel([[215, -25], [100, -30], [45, -55], [20, -90]], fetalCol, 4.5);
    vessel([[215, 0], [95, 25], [50, 60], [40, 95]], fetalCol, 4);
    vessel([[205, 10], [60, -5], [-40, -40], [-65, -10]], fetalCol, 3.6);
    [[-8, -108], [-72, 6], [22, -98], [-22, 78], [42, 100], [48, -48]].forEach(p => {
      drawArrow(ctx, ox + g.s(p[0] + 10), oy + g.s(p[1] + 6), ox + g.s(p[0]), oy + g.s(p[1]), on('fetal') ? BLUE : '#2a2a2a', 5);
    });
    hot({ id: 'fetal', x: ox - g.s(90), y: oy - g.s(115), w: g.s(200), h: g.s(230) });
    arm('fetal', focus, ox + g.s(40), oy - g.s(40), 'right');

    const plateX = g.p(628, 0)[0];
    ctx.fillStyle = on('vein') ? SEL : '#f07a90';
    ctx.fillRect(plateX, pool.y, g.s(22), pool.h);
    ctx.strokeStyle = on('artery') ? BLUE : '#3d7ad0';
    ctx.lineWidth = on('artery') ? 5 : 3.4;
    for (let i = 0; i < 9; i++) {
      const y = pool.y + 18 + i * (pool.h - 36) / 8;
      ctx.beginPath();
      ctx.arc(plateX + g.s(28), y, 9, Math.PI * 0.2, Math.PI * 1.8);
      ctx.stroke();
    }

    const cordY = g.p(0, 268)[1];
    const cordX0 = plateX + g.s(18);
    const cordX1 = g.p(960, 0)[0];
    ctx.strokeStyle = on('vein') ? BLUE : '#f07a90';
    ctx.lineWidth = on('vein') ? 22 : 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cordX0, cordY);
    ctx.lineTo(cordX1, cordY);
    ctx.stroke();
    ctx.fillStyle = on('vein') ? BLUE : '#3d7ad0';
    ctx.beginPath();
    ctx.arc(cordX1 + 2, cordY, 7, 0, Math.PI * 2);
    ctx.fill();
    drawArrow(ctx, cordX1 - g.s(8), cordY - 16, cordX1 + 6, cordY - 16, '#222', 6);
    drawArrow(ctx, cordX1 + 6, cordY + 16, cordX1 - g.s(8), cordY + 16, '#222', 6);
    drawArrow(ctx, cordX0 + g.s(90), cordY - 14, cordX0 + g.s(130), cordY - 14, '#222', 6);
    drawArrow(ctx, cordX0 + g.s(200), cordY - 14, cordX0 + g.s(240), cordY - 14, '#222', 6);
    hot({ id: 'vein', x: cordX0, y: cordY - 16, w: cordX1 - cordX0, h: 32 });
    arm('vein', focus, cordX0 + g.s(160), cordY - 18, 'top');

    ctx.strokeStyle = on('artery') ? BLUE : '#3d7ad0';
    ctx.lineWidth = on('artery') ? 7 : 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const x = cordX0 + g.s(70) + i * g.s(52);
      ctx.beginPath();
      ctx.arc(x, cordY, 11, Math.PI * 0.15, Math.PI * 1.85, false);
      ctx.stroke();
    }
    hot({ id: 'artery', x: cordX0 + g.s(50), y: cordY - 22, w: g.s(280), h: 44 });
    arm('artery', focus, cordX0 + g.s(180), cordY + 20, 'bottom');

    footNote(ctx, w, h, 'Blood does not mix · 血液不混合');
  }
  function twoCol(ctx, w, h, titles, drawCol) {
    const top = 50;
    const gap = 12;
    const cw = (w - 24 - gap) / 2;
    const ch = h - top - 14;
    titles.forEach((title, i) => {
      const x = 12 + i * (cw + gap);
      const y = top;
      const good = i === 0;
      roundRect(ctx, x, y, cw, ch, 12);
      ctx.fillStyle = good ? '#f3f9ff' : '#f7f7f4';
      ctx.fill();
      ctx.strokeStyle = good ? BLUE : '#d5e0dc';
      ctx.lineWidth = good ? 2.4 : 1.2;
      ctx.stroke();
      text(ctx, title[0], x + cw / 2, y + 18, { align: 'center', size: 14, weight: '700', color: good ? BLUE : INK });
      text(ctx, title[1], x + cw / 2, y + 36, { align: 'center', size: 12, weight: '650', color: MUTED });
      drawCol(ctx, x + 10, y + 48, cw - 20, ch - 58, i);
    });
  }
  function drawAdaptMini(ctx, id, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = BLUE;
    ctx.fillStyle = SEL;
    ctx.lineWidth = 1.8;
    if (id === 'villi') {
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.35, -s * 0.32 + i * s * 0.16);
        ctx.quadraticCurveTo(s * 0.05, -s * 0.38 + i * s * 0.16, s * 0.38, -s * 0.28 + i * s * 0.16);
        ctx.stroke();
      }
    } else if (id === 'thin') {
      ctx.strokeStyle = '#e45c78';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, -8);
      ctx.lineTo(s * 0.4, -8);
      ctx.stroke();
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, 6);
      ctx.lineTo(s * 0.4, 6);
      ctx.stroke();
    } else if (id === 'rich') {
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(-s * 0.28 + (i % 4) * s * 0.2, (i < 4 ? -10 : 10), 5, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 ? '#e45c78' : '#3d7ad0';
        ctx.fill();
      }
    } else if (id === 'prog') {
      ctx.beginPath();
      ctx.ellipse(0, 8, s * 0.22, s * 0.38, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f4c4cc';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = BLUE;
      ctx.font = '700 16px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('P', 0, -18);
    } else if (id === 'pressure') {
      drawArrow(ctx, -s * 0.4, 0, s * 0.05, 0, '#c45c5c', 8);
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s * 0.12, -s * 0.28);
      ctx.lineTo(s * 0.12, s * 0.28);
      ctx.stroke();
    } else if (id === 'clump') {
      ctx.fillStyle = '#e45c78';
      ctx.beginPath();
      ctx.arc(-10, -6, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3d7ad0';
      ctx.beginPath();
      ctx.arc(12, 6, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = BLUE;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.3);
      ctx.lineTo(0, s * 0.3);
      ctx.stroke();
    } else if (id === 'pathogen') {
      ctx.fillStyle = '#6a5a20';
      ctx.beginPath();
      ctx.arc(-12, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        ctx.beginPath();
        ctx.moveTo(-12 + Math.cos(a) * 8, Math.sin(a) * 8);
        ctx.lineTo(-12 + Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.strokeStyle = '#6a5a20';
        ctx.stroke();
      }
      ctx.strokeStyle = BLUE;
      ctx.beginPath();
      ctx.moveTo(8, -s * 0.28);
      ctx.lineTo(8, s * 0.28);
      ctx.stroke();
    } else if (id === 'shock') {
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.42, s * 0.32, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(186,226,242,0.8)';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 2, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#f3c8b6';
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(120,180,220,0.8)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(-16 + i * 8, 8, 4, 7, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  function drawAdaptCards(ctx, w, h, items) {
    const cols = 2;
    const rows = Math.ceil(items.length / cols);
    const gap = 10;
    const cw = (w - 16 - gap * (cols - 1)) / cols;
    const ch = (h - 16 - gap * (rows - 1)) / rows;
    items.forEach((item, i) => {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const x = 8 + c * (cw + gap);
      const y = 8 + r * (ch + gap);
      roundRect(ctx, x, y, cw, ch, 12);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = '#d5e0dc';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      drawAdaptMini(ctx, item.id, x + cw * 0.28, y + ch / 2, Math.min(cw, ch) * 0.42);
      text(ctx, item.en, x + cw * 0.68, y + ch / 2 - 10, { align: 'center', size: 15, weight: '700', color: INK });
      text(ctx, item.zh, x + cw * 0.68, y + ch / 2 + 12, { align: 'center', size: 13, weight: '650', color: MUTED });
      hot({ id: item.id, x: x, y: y, w: cw, h: ch });
    });
  }
  function drawPlacentaAdapt(ctx, w, h, focus, time, items) {
    const list = items || ADAPT_EX;
    if (!focus) {
      drawAdaptCards(ctx, w, h, list);
      return;
    }
    const item = list.find(it => it.id === focus) || list[0];
    const id = item.id;
    const t = time || 0;
    const wave = (Math.sin(t * 3) + 1) / 2;
    banner(ctx, w, item.en, item.zh);

    function cells(c, n, x, y, ww, hh, color, speed) {
      for (let i = 0; i < n; i++) {
        const u = (i * 0.19 + t * speed) % 1;
        c.beginPath();
        c.arc(x + 8 + (i * 53 % Math.max(8, ww - 16)), y + 8 + u * Math.max(8, hh - 16), 4, 0, Math.PI * 2);
        c.fillStyle = color;
        c.fill();
      }
    }

    if (id === 'villi') {
      twoCol(ctx, w, h, [['Finger-like villi', '指狀絨毛 · large area 面積大'], ['Flat surface', '平坦表面 · small area 面積小']], function (c, x, y, cw, ch, i) {
        c.fillStyle = '#e07080';
        c.fillRect(x, y, cw * 0.28, ch);
        const fingers = i ? 1 : 7;
        const reach = i ? cw * 0.22 : cw * 0.62 + wave * 8;
        c.fillStyle = '#f4dce4';
        c.strokeStyle = BLUE;
        c.lineWidth = 2;
        for (let k = 0; k < fingers; k++) {
          const cy = y + ch * (k + 1) / (fingers + 1);
          c.beginPath();
          c.moveTo(x + cw * 0.26, cy - 10);
          c.quadraticCurveTo(x + cw * 0.26 + reach, cy - 16, x + cw * 0.26 + reach, cy);
          c.quadraticCurveTo(x + cw * 0.26 + reach, cy + 16, x + cw * 0.26, cy + 10);
          c.closePath();
          c.fill();
          c.stroke();
        }
        const arrows = i ? 2 : 9;
        for (let k = 0; k < arrows; k++) {
          const ay = y + 16 + k * ((ch - 32) / Math.max(1, arrows - 1));
          drawArrow(c, x + cw * 0.9, ay, x + cw * 0.34 + (i ? 0 : reach * 0.4), ay, '#176eaa', 5);
        }
      });
    } else if (id === 'thin') {
      twoCol(ctx, w, h, [['Thin walls', '壁薄 · short distance 距離短'], ['Thick walls', '壁厚 · slow 較慢']], function (c, x, y, cw, ch, i) {
        const mid = y + ch / 2;
        const gap = i ? 48 : 8;
        c.fillStyle = '#e07080';
        c.fillRect(x, y, cw, mid - gap / 2 - y);
        c.fillStyle = '#d6efff';
        c.fillRect(x, mid + gap / 2, cw, y + ch - (mid + gap / 2));
        c.fillStyle = i ? '#c45c78' : BLUE;
        c.fillRect(x, mid - gap / 2, cw, gap);
        const u = (t * (i ? 0.35 : 1.4)) % 1;
        const py = mid - gap / 2 - 20 + u * (gap + 40);
        c.beginPath();
        c.arc(x + cw / 2, py, 6, 0, Math.PI * 2);
        c.fillStyle = '#f0c040';
        c.fill();
        drawArrow(c, x + cw * 0.18, mid - gap / 2 - 8, x + cw * 0.18, mid + gap / 2 + 8, BLUE, 6);
        text(c, i ? 'long 長' : 'short 短', x + cw / 2, y + ch - 8, { align: 'center', size: 13, weight: '700', color: BLUE });
      });
    } else if (id === 'rich') {
      twoCol(ctx, w, h, [['Many vessels', '血管多 · steep gradient 梯度陡'], ['Few vessels', '血管少 · gradient falls 梯度下降']], function (c, x, y, cw, ch, i) {
        c.fillStyle = '#f7c8c8';
        c.fillRect(x, y, cw, ch);
        const n = i ? 3 : 14;
        for (let k = 0; k < n; k++) {
          const vx = x + 16 + (k % 4) * (cw - 32) / 3;
          const vy = y + 18 + Math.floor(k / 4) * 28;
          c.beginPath();
          c.ellipse(vx, vy, 16, 7, 0.3, 0, Math.PI * 2);
          c.fillStyle = k % 2 ? '#e45c78' : '#3d7ad0';
          c.fill();
        }
        const high = i ? 4 : 16;
        cells(c, high, x, y, cw, ch * 0.45, '#e07070', i ? 0.15 : 0.55);
        text(c, i ? 'O₂ low 氧低' : 'O₂ high 氧高', x + cw / 2, y + 14, { align: 'center', size: 12, weight: '700', color: BLUE });
        text(c, i ? 'gradient weak 梯度弱' : 'gradient steep 梯度陡', x + cw / 2, y + ch - 10, { align: 'center', size: 12, weight: '700', color: BLUE });
      });
    } else if (id === 'prog') {
      twoCol(ctx, w, h, [['With progesterone', '有孕酮 · lining stays 內膜維持'], ['No progesterone', '沒有孕酮 · lining sheds 內膜脫落']], function (c, x, y, cw, ch, i) {
        const thick = i ? 18 + wave * 6 : 52;
        c.fillStyle = '#e07080';
        roundRect(c, x + 18, y + 8, cw - 36, ch - 16, 16);
        c.fill();
        c.fillStyle = i ? '#f8d0d6' : '#f4c4cc';
        c.fillRect(x + 34, y + ch - 16 - thick, cw - 68, thick);
        c.fillStyle = '#fff';
        c.fillRect(x + cw / 2 - 10, y + 28, 20, ch - 48 - thick);
        if (!i) {
          const px = x + cw / 2;
          const py = y + ch - 16 - thick - 36;
          c.beginPath();
          c.ellipse(px, py, 22, 14, 0, 0, Math.PI * 2);
          c.fillStyle = SEL;
          c.fill();
          c.strokeStyle = BLUE;
          c.stroke();
          text(c, 'P', px, py + 1, { align: 'center', size: 13, weight: '700', color: BLUE });
          drawArrow(c, px, py + 16, px, y + ch - 20 - thick, BLUE, 6);
        } else {
          for (let k = 0; k < 5; k++) {
            const u = (k * 0.2 + t * 0.25) % 1;
            c.beginPath();
            c.arc(x + 40 + k * 18, y + ch - 10 - u * 40, 4, 0, Math.PI * 2);
            c.fillStyle = '#c45c78';
            c.fill();
          }
        }
      });
    } else if (id === 'pressure') {
      twoCol(ctx, w, h, [['Bloods separated', '分開 · vessel safe 血管安全'], ['If they mixed', '若混合 · vessel breaks 血管破裂']], function (c, x, y, cw, ch, i) {
        const pulse = 6 + wave * (i ? 18 : 10);
        c.fillStyle = '#e07080';
        c.fillRect(x, y, cw * 0.48, ch);
        for (let k = 0; k < 3; k++) {
          drawArrow(c, x + 12, y + 30 + k * 40, x + cw * 0.42, y + 30 + k * 40, '#a33b4d', 7);
        }
        text(c, 'high pressure 高壓', x + cw * 0.24, y + 16, { align: 'center', size: 11, weight: '700', color: '#fff' });
        if (!i) {
          c.fillStyle = BLUE;
          c.fillRect(x + cw * 0.48, y, 8, ch);
          c.fillStyle = '#d6efff';
          c.fillRect(x + cw * 0.48 + 8, y, cw * 0.52 - 8, ch);
          c.strokeStyle = '#3d7ad0';
          c.lineWidth = 6;
          c.beginPath();
          c.ellipse(x + cw * 0.74, y + ch / 2, 16, 36, 0, 0, Math.PI * 2);
          c.stroke();
        } else {
          // Abnormal case: high maternal pressure surges into fragile foetal capillary -> bursts & leaks blood!
          c.fillStyle = '#f8d0d4';
          c.fillRect(x + cw * 0.48, y, cw * 0.52, ch);
          const surge = (t * 0.9) % 1;
          // High-pressure surge arrows crossing into foetal side
          for (let k = 0; k < 3; k++) {
            const ax = x + cw * (0.42 + surge * 0.24);
            drawArrow(c, ax - 14, y + 30 + k * 36, ax + 10, y + 30 + k * 36, '#dc2626', 6);
          }
          const cx = x + cw * 0.76, cy = y + ch * 0.50;
          // Fragile foetal vessel rupturing
          c.strokeStyle = '#991b1b'; c.lineWidth = 4;
          c.beginPath(); c.ellipse(cx, cy, 14 + wave * 10, 26 - wave * 5, 0, 0, Math.PI * 2); c.stroke();
          // Bursting red blood droplets flying out of ruptured vessel
          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2 + t * 0.6;
            const dist = 16 + surge * 26;
            c.beginPath(); c.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 3.5, 0, Math.PI * 2);
            c.fillStyle = 'rgba(220, 38, 38, ' + (1 - surge * 0.6).toFixed(2) + ')'; c.fill();
          }
          text(c, 'Vessel bursts! 胎兒血管破裂', cx, y + ch - 14, { align: 'center', size: 11, weight: '700', color: '#991b1b' });
        }
      });
    } else if (id === 'clump') {
      twoCol(ctx, w, h, [['Kept apart', '分開 · no clumping 不凝集'], ['If mixed', '若混合 · clumps block vessel 凝集堵塞']], function (c, x, y, cw, ch, i) {
        function blob(bx, by, color) {
          c.beginPath();
          c.arc(bx, by, 7, 0, Math.PI * 2);
          c.fillStyle = color;
          c.fill();
        }
        if (!i) {
          c.fillStyle = '#f7c8c8';
          c.fillRect(x, y, cw * 0.46, ch);
          c.fillStyle = BLUE;
          c.fillRect(x + cw * 0.46, y, 8, ch);
          c.fillStyle = '#d6efff';
          c.fillRect(x + cw * 0.46 + 8, y, cw * 0.54 - 8, ch);
          for (let k = 0; k < 6; k++) blob(x + 18 + (k % 3) * 22, y + 24 + Math.floor(k / 3) * 40 + wave * 4, '#e45c78');
          for (let k = 0; k < 6; k++) blob(x + cw * 0.62 + (k % 3) * 22, y + 30 + Math.floor(k / 3) * 40, '#3d7ad0');
        } else {
          // Abnormal case: incompatible blood mixes -> clumps form & block foetal capillary!
          c.fillStyle = '#f3d8dc';
          c.fillRect(x, y, cw, ch);
          const cy = y + ch * 0.48;
          // Foetal capillary tube running left -> right
          c.fillStyle = '#fee2e2'; c.fillRect(x + 8, cy - 22, cw - 16, 44);
          c.strokeStyle = '#991b1b'; c.lineWidth = 2.5; c.strokeRect(x + 8, cy - 22, cw - 16, 44);
          const cx = x + cw * 0.52;
          // Clumped mass blocking the vessel lumen
          for (let k = 0; k < 10; k++) {
            const a = k * 0.65 + t * 0.8;
            blob(cx + Math.cos(a) * (6 + (k % 3) * 6), cy + Math.sin(a) * (6 + (k % 2) * 7), k % 2 ? '#dc2626' : '#2563eb');
          }
          c.strokeStyle = '#7f1d1d'; c.lineWidth = 3;
          c.beginPath(); c.arc(cx, cy, 20 + wave * 3, 0, Math.PI * 2); c.stroke();
          text(c, 'Blocked! 血管堵塞 → 胎兒缺氧', x + cw / 2, y + ch - 14, { align: 'center', size: 11, weight: '700', color: '#991b1b' });
        }
      });
    } else if (id === 'pathogen') {
      twoCol(ctx, w, h, [['Barrier', '屏障 · pathogens blocked 病原體被擋'], ['No barrier', '沒有屏障 · infects foetus 感染胎兒']], function (c, x, y, cw, ch, i) {
        function bug(bx, by) {
          c.fillStyle = '#6a5a20';
          c.beginPath(); c.arc(bx, by, 5.5, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#4d3f12'; c.lineWidth = 1.5;
          for (let a = 0; a < 6; a++) {
            const ang = (a / 6) * Math.PI * 2;
            c.beginPath(); c.moveTo(bx + Math.cos(ang) * 5, by + Math.sin(ang) * 5);
            c.lineTo(bx + Math.cos(ang) * 8.5, by + Math.sin(ang) * 8.5); c.stroke();
          }
        }
        if (!i) {
          c.fillStyle = '#f7c8c8'; c.fillRect(x, y, cw * 0.46, ch);
          c.fillStyle = BLUE; c.fillRect(x + cw * 0.46, y, 8, ch);
          c.fillStyle = '#d6efff'; c.fillRect(x + cw * 0.46 + 8, y, cw * 0.54 - 8, ch);
          for (let k = 0; k < 4; k++) {
            const bx = x + 14 + ((t * 0.5 + k * 0.25) % 1) * (cw * 0.30);
            bug(Math.min(x + cw * 0.41, bx), y + 24 + k * 28);
          }
          text(c, 'Foetus safe 胎兒安全', x + cw * 0.74, y + ch / 2, { align: 'center', size: 11, weight: '700', color: '#1d4ed8' });
        } else {
          c.fillStyle = '#f8d8dc'; c.fillRect(x, y, cw, ch);
          // Mini foetus silhouette on right turning pulsing red as pathogens enter
          const fx = x + cw * 0.76, fy = y + ch * 0.48;
          c.fillStyle = 'rgba(220, 38, 38, ' + (0.25 + wave * 0.35).toFixed(2) + ')';
          c.beginPath(); c.arc(fx, fy - 14, 14, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(fx, fy + 14, 16, 20, 0, 0, Math.PI * 2); c.fill();
          // Pathogens streaming directly into the foetus
          for (let k = 0; k < 5; k++) {
            const u = (t * 0.55 + k * 0.2) % 1;
            bug(x + 14 + u * (fx - x - 14), y + 22 + k * 22);
          }
          text(c, 'Foetus infected! 胎兒受感染', x + cw / 2, y + ch - 14, { align: 'center', size: 11, weight: '700', color: '#991b1b' });
        }
      });
    } else if (id === 'shock') {
      twoCol(ctx, w, h, [['With amniotic fluid', '有羊水 · shock absorbed 震盪被吸收'], ['No fluid', '沒有羊水 · injury 損傷']], function (c, x, y, cw, ch, i) {
        const hit = Math.sin(t * 8);
        c.fillStyle = '#f6d5dc';
        c.beginPath();
        c.ellipse(x + cw / 2, y + ch / 2, cw * 0.42, ch * 0.4, 0, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = OVARY_LINE;
        c.stroke();
        const bounce = i ? hit * 16 : hit * 3;
        if (!i) {
          c.beginPath();
          c.ellipse(x + cw / 2, y + ch / 2, cw * 0.28, ch * 0.28, 0, 0, Math.PI * 2);
          c.fillStyle = 'rgba(186,226,242,0.9)';
          c.fill();
          c.strokeStyle = BLUE;
          c.lineWidth = 3;
          c.stroke();
        }
        fetusShape(c, x + cw / 2 + (i ? bounce : 0), y + ch / 2 + (i ? Math.abs(bounce) * 0.3 : bounce * 0.2), 0.7);
        drawArrow(c, x + 8, y + 18, x + cw * 0.28, y + ch * 0.32, '#c45c5c', 8);
        if (i) {
          c.strokeStyle = '#c45c5c';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(x + cw * 0.62, y + ch * 0.38);
          c.lineTo(x + cw * 0.74, y + ch * 0.5);
          c.stroke();
        }
      });
    } else if (id === 'lube') {
      twoCol(ctx, w, h, [['Fluid lubricates', '羊水潤滑 · slides 滑出'], ['Dry canal', '乾燥產道 · friction 摩擦']], function (c, x, y, cw, ch, i) {
        const drop = i ? 0.15 : 0.2 + wave * 0.55;
        c.fillStyle = '#e88896';
        c.beginPath();
        c.moveTo(x + cw * 0.32, y + 8);
        c.lineTo(x + cw * 0.68, y + 8);
        c.lineTo(x + cw * 0.78, y + ch - 8);
        c.lineTo(x + cw * 0.22, y + ch - 8);
        c.closePath();
        c.fill();
        c.fillStyle = i ? '#f3d5dc' : 'rgba(186,226,242,0.75)';
        c.fillRect(x + cw * 0.42, y + 12, cw * 0.16, ch - 24);
        if (!i) {
          for (let k = 0; k < 8; k++) {
            c.beginPath();
            c.ellipse(x + cw * 0.38 + (k % 2) * 24, y + 24 + k * 16, 5, 8, 0, 0, Math.PI * 2);
            c.fillStyle = 'rgba(90,160,210,0.8)';
            c.fill();
          }
        }
        fetusShape(c, x + cw / 2, y + 20 + drop * (ch - 70), 0.55);
        if (i) {
          c.strokeStyle = '#a33b4d';
          c.setLineDash([4, 4]);
          c.beginPath();
          c.moveTo(x + cw * 0.42, y + ch * 0.4);
          c.lineTo(x + cw * 0.42, y + ch * 0.7);
          c.moveTo(x + cw * 0.58, y + ch * 0.4);
          c.lineTo(x + cw * 0.58, y + ch * 0.7);
          c.stroke();
          c.setLineDash([]);
        }
      });
    }
  }
  function drawEmbryoInWomb(ctx, cx, cy, s, on) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.42);
    ctx.fillStyle = on ? SEL : '#f3c8b6';
    ctx.strokeStyle = on ? BLUE : '#c49a88';
    ctx.lineWidth = on ? 2.6 : 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -s * 36, s * 26, s * 30, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(s * 8, s * 10, s * 20, s * 32, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-s * 18, s * 4, s * 10, s * 16, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-s * 4, s * 38, s * 12, s * 18, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(s * 16, s * 36, s * 10, s * 16, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  function drawWomb(ctx, w, h, focus) {
    const g = stageGeom(w, h, { top: 18, bottom: 20, left: 8, right: 8 });
    const on = id => focus === id;
    const fill = (id, rest) => (on(id) ? SEL : rest);
    const stroke = (id, rest) => (on(id) ? BLUE : rest);
    const lw = id => (on(id) ? 3.4 : 1.8);
    const outer = mapPts(g, [
      [500, 58], [615, 70], [710, 112], [762, 188], [772, 278],
      [728, 362], [638, 418], [555, 442], [500, 450],
      [445, 442], [362, 418], [272, 362], [228, 278], [238, 188], [290, 112], [385, 70]
    ]);
    const inner = mapPts(g, [
      [500, 118], [598, 132], [662, 178], [688, 255], [658, 332],
      [575, 378], [500, 390], [425, 378], [342, 332], [312, 255], [338, 178], [402, 132]
    ]);
    const vag = mapPts(g, [
      [448, 445], [552, 445], [575, 520], [568, 598], [432, 598], [425, 520]
    ]);
    ctx.beginPath();
    outer.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    inner.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = fill('uterus', '#f0a0aa');
    ctx.fill('evenodd');
    ctx.strokeStyle = stroke('uterus', '#d07080');
    ctx.lineWidth = lw('uterus');
    ctx.beginPath();
    outer.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    inner.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = '#f6ead4';
    ctx.fill();
    ctx.strokeStyle = stroke('uterus', '#e2c4a8');
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const ob = bounds(outer, 4);
    hot({
      id: 'uterus', x: ob.x, y: ob.y, w: ob.w, h: ob.h,
      contains: (px, py) => inPoly(px, py, outer) && !inPoly(px, py, inner)
    });
    arm('uterus', focus, g.p(250, 250)[0], g.p(250, 250)[1], 'left');

    ctx.beginPath();
    vag.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = fill('vagina', '#e88896');
    ctx.fill();
    ctx.strokeStyle = stroke('vagina', '#c45c6a');
    ctx.lineWidth = lw('vagina');
    ctx.stroke();
    const lumen = g.p(500, 530);
    ctx.beginPath();
    ctx.ellipse(lumen[0], lumen[1], g.s(10), g.s(62), 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f8ece8';
    ctx.fill();
    const vb = bounds(vag, 4);
    hot({ id: 'vagina', x: vb.x, y: vb.y, w: vb.w, h: vb.h, contains: (px, py) => inPoly(px, py, vag) });
    arm('vagina', focus, g.p(575, 540)[0], g.p(575, 540)[1], 'right');

    const ac = g.p(538, 248);
    const arx = g.s(118), ary = g.s(138);
    ctx.beginPath();
    ctx.ellipse(ac[0], ac[1], arx - 8, ary - 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill('fluid', 'rgba(186, 226, 242, 0.92)');
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(ac[0], ac[1], arx, ary, 0, 0, Math.PI * 2);
    ctx.strokeStyle = stroke('amnion', '#5aa0c8');
    ctx.lineWidth = on('amnion') ? 5 : 2.4;
    ctx.stroke();
    hot({
      id: 'fluid', x: ac[0] - arx + 10, y: ac[1] - ary + 10, w: (arx - 10) * 2, h: (ary - 10) * 2,
      contains: (px, py) => inEllipse(px, py, ac[0], ac[1], arx - 10, ary - 10)
    });
    hot({
      id: 'amnion', x: ac[0] - arx - 8, y: ac[1] - ary - 8, w: arx * 2 + 16, h: ary * 2 + 16,
      contains: (px, py) => inEllipse(px, py, ac[0], ac[1], arx + 6, ary + 6) && !inEllipse(px, py, ac[0], ac[1], arx - 14, ary - 14)
    });
    arm('amnion', focus, ac[0] + arx, ac[1] - ary * 0.35, 'right');
    arm('fluid', focus, ac[0] + arx * 0.72, ac[1] + 8, 'right');

    const pla = mapPts(g, [
      [320, 148], [342, 165], [338, 215], [344, 268], [338, 322], [328, 362],
      [316, 356], [310, 312], [306, 255], [310, 188]
    ]);
    ctx.beginPath();
    pla.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = fill('placenta', '#d8a8b6');
    ctx.fill();
    ctx.strokeStyle = stroke('placenta', '#b87890');
    ctx.lineWidth = lw('placenta');
    ctx.stroke();
    ctx.fillStyle = fill('placenta', '#c8889c');
    ctx.strokeStyle = stroke('placenta', '#b07088');
    ctx.lineWidth = on('placenta') ? 2.4 : 1.4;
    for (let i = 0; i < 8; i++) {
      const y = g.p(0, 168 + i * 24)[1];
      const x0 = g.p(338, 0)[0];
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.quadraticCurveTo(x0 + g.s(18), y - g.s(5), x0 + g.s(28), y + g.s(3));
      ctx.quadraticCurveTo(x0 + g.s(16), y + g.s(8), x0, y + g.s(7));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const pb = bounds(pla, 8);
    hot({ id: 'placenta', x: pb.x, y: pb.y, w: pb.w + g.s(40), h: pb.h, contains: (px, py) => inPoly(px, py, pla) || (px > pb.x && px < pb.x + pb.w + g.s(40) && py > pb.y + 8 && py < pb.y + pb.h - 8) });
    arm('placenta', focus, g.p(300, 150)[0], g.p(300, 150)[1], 'left');

    const cord = mapPts(g, [
      [g.p(430, 268)[0], g.p(430, 268)[1]],
      [g.p(390, 275)[0], g.p(390, 275)[1]],
      [g.p(360, 268)[0], g.p(360, 268)[1]]
    ]);
    ctx.lineCap = 'round';
    ctx.strokeStyle = stroke('cord', '#e07a90');
    ctx.lineWidth = on('cord') ? 10 : 7;
    ctx.beginPath();
    ctx.moveTo(cord[0][0], cord[0][1]);
    ctx.quadraticCurveTo(g.p(400, 282)[0], g.p(400, 282)[1], cord[2][0], cord[2][1]);
    ctx.stroke();
    hot({
      id: 'cord', x: g.p(350, 250)[0], y: g.p(350, 250)[1], w: g.s(90), h: g.s(40),
      contains: (px, py) => nearLine(px, py, [cord[0], [g.p(400, 282)[0], g.p(400, 282)[1]], cord[2]], 12)
    });
    arm('cord', focus, g.p(400, 290)[0], g.p(400, 290)[1], 'right');

    const em = g.p(545, 250);
    drawEmbryoInWomb(ctx, em[0], em[1], g.s(1.05), on('embryo'));
    hot({
      id: 'embryo', x: em[0] - g.s(70), y: em[1] - g.s(80), w: g.s(140), h: g.s(150),
      contains: (px, py) => inEllipse(px, py, em[0], em[1], g.s(58), g.s(72))
    });
    arm('embryo', focus, em[0] + g.s(50), em[1] + g.s(20), 'right');
    footNote(ctx, w, h, 'Cutaway of the uterus. Click a part · 子宮剖面。點選部位');
  }
  function drawBirth(ctx, w, h, step, local, time) {
    const item = BIRTH[step] || BIRTH[0];
    banner(ctx, w, item.en, item.zh);
    const pad = 14, topY = 48, mainH = h - topY - pad;
    const cx = w * 0.46;
    const sc = Math.min(w / 560, mainH / 375);
    const utTop = topY + 28 * sc;
    const utCy = utTop + 98 * sc;
    const shrink = step === 3 ? 1 - local * 0.16 : 1;
    const rx = 104 * sc * shrink;
    const ry = 92 * sc * shrink;

    // Cervix dilation width (narrow -> dilating -> wide -> closing slightly)
    const cervW = (step === 0 ? 14 : step === 1 ? 14 + local * 30 : step === 2 ? 44 : 34 - local * 10) * sc;
    const cervTopY = utCy + ry - 8 * sc;
    const cervBotY = cervTopY + 34 * sc;
    const vagBotY = cervBotY + 86 * sc;
    const vagW = Math.max(cervW + 10 * sc, 42 * sc);

    // 1. Seamless Uterus + Cervix + Vagina (Birth canal) outer muscular wall
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - rx, utCy);
    ctx.bezierCurveTo(cx - rx, utCy - ry * 1.15, cx + rx, utCy - ry * 1.15, cx + rx, utCy);
    ctx.bezierCurveTo(cx + rx, utCy + ry * 0.72, cx + cervW + 18 * sc, cervTopY - 6 * sc, cx + cervW + 14 * sc, cervTopY);
    ctx.lineTo(cx + cervW + 14 * sc, cervBotY);
    ctx.quadraticCurveTo(cx + vagW + 14 * sc, (cervBotY + vagBotY) * 0.5, cx + vagW + 10 * sc, vagBotY);
    ctx.lineTo(cx - vagW - 10 * sc, vagBotY);
    ctx.quadraticCurveTo(cx - vagW - 14 * sc, (cervBotY + vagBotY) * 0.5, cx - cervW - 14 * sc, cervBotY);
    ctx.lineTo(cx - cervW - 14 * sc, cervTopY);
    ctx.bezierCurveTo(cx - cervW - 18 * sc, cervTopY - 6 * sc, cx - rx, utCy + ry * 0.72, cx - rx, utCy);
    ctx.closePath();
    ctx.fillStyle = '#e89ba8';
    ctx.fill();
    ctx.strokeStyle = '#a84858';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Inner cavity (uterus + dilated cervix + vagina)
    const irx = rx - 15 * sc, iry = ry - 15 * sc;
    ctx.beginPath();
    ctx.moveTo(cx - irx, utCy);
    ctx.bezierCurveTo(cx - irx, utCy - iry * 1.12, cx + irx, utCy - iry * 1.12, cx + irx, utCy);
    ctx.bezierCurveTo(cx + irx, utCy + iry * 0.72, cx + cervW + 3 * sc, cervTopY - 4 * sc, cx + cervW, cervTopY);
    ctx.lineTo(cx + cervW, cervBotY);
    ctx.quadraticCurveTo(cx + vagW, (cervBotY + vagBotY) * 0.5, cx + vagW - 4 * sc, vagBotY);
    ctx.lineTo(cx - vagW + 4 * sc, vagBotY);
    ctx.quadraticCurveTo(cx - vagW, (cervBotY + vagBotY) * 0.5, cx - cervW, cervBotY);
    ctx.lineTo(cx - cervW, cervTopY);
    ctx.bezierCurveTo(cx - cervW - 3 * sc, cervTopY - 4 * sc, cx - irx, utCy + iry * 0.72, cx - irx, utCy);
    ctx.closePath();
    ctx.fillStyle = '#fff5f7';
    ctx.fill();

    // 2. Amnion & Amniotic fluid (intact in step 0; rupturing & draining in step 1)
    if (step === 0 || step === 1) {
      const fluidAlpha = step === 0 ? 0.55 : clamp(0.55 * (1 - local * 0.75), 0.12, 0.55);
      ctx.beginPath();
      ctx.ellipse(cx, utCy + 4 * sc, irx * 0.84, iry * 0.82, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(186, 224, 248, ' + fluidAlpha + ')';
      ctx.fill();
      ctx.strokeStyle = step === 1 ? '#3b82f6' : '#60a5fa';
      ctx.lineWidth = 1.8;
      if (step === 1) ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Animated amniotic fluid droplets flowing out during Stage 2 (Contractions / water breaks)
    if (step === 1) {
      for (let i = 0; i < 7; i++) {
        const dy = cervTopY + ((time * 95 + i * 24) % (vagBotY - cervTopY));
        const dx = cx + ((i % 3) - 1) * (cervW * 0.45);
        ctx.beginPath();
        ctx.ellipse(dx, dy, 3.2 * sc, 5.2 * sc, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#60a5fa';
        ctx.fill();
      }
    }

    // 3. Placenta (attached at upper wall in steps 0–2; detaches & expelled in step 3!)
    const placY = step < 3 ? utCy - iry + 18 * sc : (utCy - iry + 18 * sc) + local * (cervBotY - (utCy - iry) + 28 * sc);
    const placRx = (step === 3 ? 42 - local * 10 : 48) * sc;
    const placRy = 14 * sc;
    ctx.beginPath();
    ctx.ellipse(cx, placY, placRx, placRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = step === 3 ? '#c0445a' : '#d46a7a';
    ctx.fill();
    ctx.strokeStyle = step === 3 ? BLUE : '#9c3648';
    ctx.lineWidth = step === 3 ? 2.4 : 1.8;
    ctx.stroke();

    // 4. Baby (head-down in steps 0–1; descending through birth canal in step 2; delivered below in step 3!)
    if (step < 3) {
      const babyY = step === 0
        ? utCy + 10 * sc
        : step === 1
          ? utCy + (10 + local * 16) * sc
          : utCy + 26 * sc + local * (vagBotY - utCy - 30 * sc);
      // Coiled umbilical cord connecting placenta to baby
      ctx.beginPath();
      ctx.moveTo(cx, placY + placRy - 2 * sc);
      ctx.bezierCurveTo(cx + 26 * sc, (placY + babyY) * 0.5 - 10 * sc, cx - 22 * sc, (placY + babyY) * 0.5 + 10 * sc, cx + 4 * sc, babyY - 12 * sc);
      ctx.strokeStyle = '#c4687a';
      ctx.lineWidth = 4 * sc;
      ctx.stroke();
      fetusShape(ctx, cx, babyY, 0.92 * sc);
    } else {
      // Stage 4: Foetus clearly dragged out to bottom-right, big scissors visibly chopping the cord, leaving only the short tummy stump!
      const dragProg = clamp(local / 0.40, 0, 1);
      const babyX = cx + (18 + dragProg * 76) * sc;
      const babyY = vagBotY - 6 * sc + dragProg * 14 * sc;
      const navelX = babyX - 10 * sc, navelY = babyY - 2 * sc;
      const cordStartY = placY + placRy - 2 * sc;
      const cutX = cx + 32 * sc, cutY = vagBotY - 12 * sc;
      const isCut = local >= 0.45;
      const chopAnim = isCut ? 0.04 : 0.50 - clamp((local - 0.18) / 0.27, 0, 1) * 0.46;

      if (!isCut) {
        // Continuous umbilical cord from descending placenta -> out of vagina -> to baby's tummy (navel)
        ctx.beginPath();
        ctx.moveTo(cx, cordStartY);
        ctx.bezierCurveTo(cx, vagBotY - 14 * sc, cutX - 10 * sc, cutY, navelX, navelY);
        ctx.strokeStyle = '#c4687a';
        ctx.lineWidth = 4.5 * sc;
        ctx.stroke();
      } else {
        // AFTER CHOP: upper cord retracts with placenta/afterbirth; NO cord attached to baby (only navel dot on tummy)!
        const sep = clamp((local - 0.45) / 0.25, 0, 1) * 14 * sc;
        ctx.beginPath();
        ctx.moveTo(cx, cordStartY);
        ctx.quadraticCurveTo(cx + 4 * sc, (cordStartY + cutY) * 0.5, cutX - sep, cutY - sep * 0.3);
        ctx.strokeStyle = '#c4687a';
        ctx.lineWidth = 4.5 * sc;
        ctx.stroke();
      }

      // Large, unmistakable animated scissors chopping the cord in open space
      const sx = cutX, sy = cutY;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3.2;
      // Two blades opening & snapping shut across the cord
      ctx.beginPath();
      ctx.moveTo(-24 * sc, -18 * sc * (0.4 + chopAnim)); ctx.lineTo(18 * sc, 16 * sc * chopAnim);
      ctx.moveTo(-24 * sc, 18 * sc * (0.4 + chopAnim)); ctx.lineTo(18 * sc, -16 * sc * chopAnim);
      ctx.stroke();
      // Pivot screw
      ctx.beginPath(); ctx.arc(0, 0, 3 * sc, 0, Math.PI * 2); ctx.fillStyle = '#b91c1c'; ctx.fill();
      // Finger rings
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 2.6;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-28 * sc, -18 * sc * (0.4 + chopAnim), 6.5 * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-28 * sc, 18 * sc * (0.4 + chopAnim), 6.5 * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Snip flash burst right at the moment of cutting
      if (local >= 0.43 && local <= 0.62) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 6 * sc, Math.sin(a) * 6 * sc);
          ctx.lineTo(Math.cos(a) * 14 * sc, Math.sin(a) * 14 * sc);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Delivered baby (foetus) clearly visible to the right of vagina!
      fetusShape(ctx, babyX, babyY, 0.76 * sc);
    }

    // 5. Pulsing contraction arrows in Stage 2 & Stage 3
    if (step === 1 || step === 2) {
      const pulse = Math.sin(time * 5.5) * 6 * sc;
      ctx.strokeStyle = BLUE;
      ctx.fillStyle = BLUE;
      ctx.lineWidth = 2.6;
      [-1, 1].forEach(side => {
        const ax = cx + side * (rx + 26 * sc - pulse);
        const tipX = cx + side * (rx + 6 * sc - pulse);
        ctx.beginPath();
        ctx.moveTo(ax, utCy - 12 * sc);
        ctx.lineTo(tipX, utCy);
        ctx.lineTo(ax, utCy + 12 * sc);
        ctx.stroke();
      });
    }
    ctx.restore();

    // 6. Clean non-overlapping margin labels (right side with fixed line spacing)
    const lx = cx + rx + 24 * sc;
    const drawTag = (en, zh, y, col) => {
      text(ctx, en, lx, y, { align: 'left', size: 10.5, weight: '700', color: col });
      text(ctx, zh, lx, y + 14, { align: 'left', size: 10, weight: '600', color: col });
    };
    drawTag(step === 3 ? 'Placenta detaches' : 'Placenta', step === 3 ? '胎盤脫離 (胞衣)' : '胎盤', utCy - iry + 8 * sc, step === 3 ? BLUE : '#9c3648');
    if (step === 1 || step === 2) {
      drawTag('Uterus contracts', '子宮肌肉收縮', utCy - 6 * sc, BLUE);
    } else if (step === 0) {
      drawTag('Amnion & fluid', '羊膜與羊水', utCy - 6 * sc, '#2563eb');
    }
    drawTag(step === 0 ? 'Cervix narrow' : step === 1 ? 'Cervix dilates' : 'Cervix wide', step === 0 ? '子宮頸仍窄' : step === 1 ? '子宮頸擴張' : '子宮頸張開', cervTopY + 8 * sc, step <= 1 ? BLUE : MUTED);
    drawTag('Vagina (birth canal)', '陰道（產道）', (cervBotY + vagBotY) * 0.5, step >= 2 ? BLUE : MUTED);
    if (step === 3) {
      drawTag('Cord clamped & cut', '夾緊並剪斷臍帶', (cervBotY + vagBotY) * 0.58 + 20, '#b91c1c');
    }
  }
  function drawJourney(ctx, w, h, phase, step, time, t) {
    const steps = currentTag().steps || [];
    const n = steps.length || 1;
    const local = clamp((t || 0) * n - step, 0, 0.999);
    if (phase === 'fert') drawFert(ctx, w, h, step, local, time);
    else if (phase === 'implant') drawImplant(ctx, w, h, step, local);
    else drawBirth(ctx, w, h, step, local, time);
  }

  function drawOvaryMini(ctx, x, y, bw, bh, day, hormone) {
    const stage = hormone === 'progesterone' ? 'lut' : hormone === 'lh' ? 'ovu' : hormone === 'oestrogen' || hormone === 'fsh' ? 'fol' : (day < 5 ? 'men' : day < 13 ? 'fol' : day < 15 ? 'ovu' : 'lut');
    const ox = x + bw * 0.5, oy = y + bh * 0.28, rx = Math.min(bw, bh) * 0.28, ry = rx * 1.15;
    ctx.beginPath();
    ctx.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fde8ef';
    ctx.fill();
    ctx.strokeStyle = OVARY_LINE;
    ctx.stroke();
    text(ctx, 'Ovary 卵巢', ox, y + 12, { align: 'center', size: 12, weight: '700', color: MUTED });
    if (stage === 'fol' || stage === 'men') {
      ctx.beginPath();
      ctx.arc(ox + rx * 0.15, oy, stage === 'fol' ? rx * 0.45 : rx * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = hormone === 'oestrogen' || hormone === 'fsh' ? SEL : '#fff';
      ctx.fill();
      ctx.stroke();
    }
    if (stage === 'ovu') {
      ctx.beginPath();
      ctx.arc(ox + rx * 0.85, oy - ry * 0.2, rx * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#f6a8c4';
      ctx.fill();
      ctx.strokeStyle = BLUE;
      ctx.stroke();
      text(ctx, 'ovum', ox + rx * 0.2, oy + ry + 14, { align: 'center', size: 11, weight: '700', color: BLUE });
    }
    if (stage === 'lut' || stage === 'men') {
      ctx.beginPath();
      ctx.ellipse(ox - rx * 0.1, oy + ry * 0.1, rx * 0.4, ry * 0.28, 0, 0, Math.PI * 2);
      ctx.fillStyle = hormone === 'progesterone' ? SEL : (stage === 'men' ? '#efe2c4' : '#f2c14e');
      ctx.fill();
      ctx.strokeStyle = '#c4922a';
      ctx.stroke();
    }
    if (hormone === 'fsh' || hormone === 'lh') {
      text(ctx, 'Pituitary 垂體', ox, oy - ry - 16, { align: 'center', size: 12, weight: '700', color: BLUE });
    }
    const thick = liningLevel(day == null ? 14 : day) / 100;
    const ux = ox, uy = y + bh * 0.72, uw = rx * 1.3, uh = ry * 0.7;
    roundRect(ctx, ux - uw, uy - uh, uw * 2, uh * 2, 8);
    ctx.fillStyle = '#f3c3cb';
    ctx.fill();
    ctx.strokeStyle = OVARY_LINE;
    ctx.stroke();
    const inner = Math.max(4, uh * (0.25 + thick * 0.7));
    roundRect(ctx, ux - uw + inner, uy - uh + inner * 0.6, (uw - inner) * 2, (uh - inner * 0.6) * 2, 6);
    ctx.fillStyle = stage === 'men' ? '#f8e8ea' : '#fff';
    ctx.fill();
    text(ctx, 'Lining 內膜', ux, y + bh - 8, { align: 'center', size: 12, weight: '700', color: MUTED });
  }
  function drawCycle(ctx, w, h, opt) {
    const day = opt.day;
    const hormone = opt.hormone;
    const keys = ['fsh', 'lh', 'oestrogen', 'progesterone'];
    const left = w > 700 ? Math.min(200, w * 0.26) : 0;
    if (left) drawOvaryMini(ctx, 8, 28, left - 12, h - 40, day == null ? ({ fsh: 6, lh: 14, oestrogen: 12, progesterone: 21 }[hormone] || 14) : day, hormone);
    const legendCols = w < 640 ? 2 : 4;
    const legendRows = Math.ceil(keys.length / legendCols);
    const plotTop = 18 + legendRows * 16;
    const plot = { x: left + 36, y: plotTop, w: Math.max(80, w - left - 48), h: Math.max(64, (h - plotTop - 72) * 0.72) };
    if (day != null) {
      [[0, 5, '#f8e4e8'], [5, 13, '#e7f2fb'], [13, 15, '#d6efff'], [15, 28, '#f8efd8']].forEach(b => {
        const x = plot.x + (b[0] / 28) * plot.w;
        const bw = ((b[1] - b[0]) / 28) * plot.w;
        ctx.fillStyle = b[2];
        ctx.fillRect(x, plot.y, bw, plot.h);
      });
    }
    ctx.strokeStyle = '#d5e0dc';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plot.x, plot.y);
    ctx.lineTo(plot.x, plot.y + plot.h);
    ctx.lineTo(plot.x + plot.w, plot.y + plot.h);
    ctx.stroke();
    keys.forEach((id, i) => {
      const emphasize = !hormone || hormone === id;
      ctx.beginPath();
      for (let k = 0; k <= 56; k++) {
        const d = (k / 56) * 28;
        const v = level(id, d);
        const x = plot.x + (d / 28) * plot.w;
        const y = plot.y + plot.h - (v / 100) * (plot.h - 8);
        if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.strokeStyle = HORM_COLOR[id];
      ctx.globalAlpha = emphasize ? 1 : 0.28;
      ctx.lineWidth = hormone === id ? 3.4 : 1.7;
      ctx.stroke();
      ctx.globalAlpha = 1;
      const col = i % legendCols;
      const row = Math.floor(i / legendCols);
      const lx = plot.x + col * (plot.w / legendCols);
      const ly = 10 + row * 16;
      ctx.fillStyle = HORM_COLOR[id];
      ctx.fillRect(lx, ly, 14, 4);
      text(ctx, HORM_NAME[id], lx + 18, ly + 2, { size: 11, weight: '700', color: emphasize ? INK : '#9aada8' });
      if (opt.pick) hot({ id: id, x: lx, y: ly - 4, w: plot.w / legendCols - 4, h: 16 });
    });
    if (hormone && CURVES[hormone]) {
      const peak = { fsh: 13, lh: 14, oestrogen: 12, progesterone: 21 }[hormone];
      const px = plot.x + (peak / 28) * plot.w;
      const py = plot.y + plot.h - (level(hormone, peak) / 100) * (plot.h - 8);
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = HORM_COLOR[hormone];
      ctx.fill();
    }
    [0, 7, 14, 21, 28].forEach(d => {
      const x = plot.x + (d / 28) * plot.w;
      text(ctx, String(d), x, plot.y + plot.h + 14, { align: 'center', size: 11, weight: '700', color: MUTED });
    });
    if (day != null) {
      const x = plot.x + (clamp(day, 0, 28) / 28) * plot.w;
      ctx.beginPath();
      ctx.moveTo(x, plot.y);
      ctx.lineTo(x, plot.y + plot.h);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const shown = Math.max(1, Math.round(day));
      const nearLeft = x < plot.x + 36;
      text(ctx, 'Day ' + shown, nearLeft ? x + 6 : x, plot.y + 16, { align: nearLeft ? 'left' : 'center', size: 12, weight: '700', color: INK });
      const bands = [[0, 5, 'men', 2], [5, 13, 'fol', 9], [13, 15, 'ovu', 14], [15, 28, 'lut', 21]];
      bands.forEach(b => {
        const bx = plot.x + (b[0] / 28) * plot.w;
        const bw = ((b[1] - b[0]) / 28) * plot.w;
        hot({ id: b[2], t: b[3] / 28, x: bx, y: plot.y + plot.h, w: bw, h: 22 });
      });
      hot({
        id: 'plot', x: plot.x, y: plot.y, w: plot.w, h: plot.h,
        dayAt: px => clamp((px - plot.x) / plot.w, 0, 0.999)
      });
    }
    const by = plot.y + plot.h + 36;
    const bh = Math.max(36, h - by - 16);
    if (bh > 30) {
      text(ctx, 'Lining 內膜', plot.x + 8, by + 14, { size: 11, weight: '700', color: MUTED });
      ctx.beginPath();
      ctx.moveTo(plot.x, by + bh);
      for (let k = 0; k <= 56; k++) {
        const d = (k / 56) * 28;
        const v = liningLevel(d);
        const x = plot.x + (d / 28) * plot.w;
        const y = by + bh - (v / 100) * (bh - 4);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(plot.x + plot.w, by + bh);
      ctx.closePath();
      ctx.fillStyle = 'rgba(212,107,132,0.25)';
      ctx.fill();
      ctx.beginPath();
      for (let k = 0; k <= 56; k++) {
        const d = (k / 56) * 28;
        const v = liningLevel(d);
        const x = plot.x + (d / 28) * plot.w;
        const y = by + bh - (v / 100) * (bh - 4);
        if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.strokeStyle = '#c45c84';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (opt.pick) {
      hot({
        id: 'plot', x: plot.x, y: plot.y, w: plot.w, h: plot.h,
        nearest: (px, py) => {
          const d = clamp((px - plot.x) / plot.w, 0, 1) * 28;
          let best = 'lh', bestD = 1e9;
          keys.forEach(id => {
            const y = plot.y + plot.h - (level(id, d) / 100) * (plot.h - 8);
            const dist = Math.abs(py - y);
            if (dist < bestD) { bestD = dist; best = id; }
          });
          return best;
        }
      });
    }
  }

  function glyph(ctx, id) {
    ctx.save();
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = BLUE;
    ctx.fillStyle = SEL;
    if (id === 'condom') {
      ctx.beginPath();
      ctx.moveTo(30, 78);
      ctx.bezierCurveTo(30, 28, 70, 28, 70, 78);
      ctx.lineTo(60, 78);
      ctx.bezierCurveTo(60, 40, 40, 40, 40, 78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (id === 'diaphragm') {
      ctx.beginPath();
      ctx.arc(50, 62, 26, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(50, 70);
      ctx.lineTo(50, 88);
      ctx.stroke();
    } else if (id === 'pill' || id === 'mini') {
      const rows = id === 'mini' ? 1 : 2;
      for (let r = 0; r < rows; r++) for (let c = 0; c < 4; c++) {
        ctx.beginPath();
        ctx.arc(22 + c * 18, 40 + r * 22, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (id === 'iucd') {
      ctx.beginPath();
      ctx.moveTo(50, 22);
      ctx.bezierCurveTo(82, 22, 78, 70, 50, 88);
      ctx.bezierCurveTo(22, 70, 18, 22, 50, 22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(32, 40);
      ctx.lineTo(68, 40);
      ctx.moveTo(50, 40);
      ctx.lineTo(50, 72);
      ctx.stroke();
    } else if (id === 'sperm') {
      [[30, 40], [50, 55], [70, 40]].forEach((p, i) => {
        spermIcon(ctx, p[0], p[1], 0.4, 0.7, '#8aa0b8', i);
        ctx.beginPath();
        ctx.moveTo(p[0] - 8, p[1] - 10);
        ctx.lineTo(p[0] + 6, p[1] + 6);
        ctx.moveTo(p[0] + 6, p[1] - 10);
        ctx.lineTo(p[0] - 8, p[1] + 6);
        ctx.strokeStyle = '#c45c5c';
        ctx.stroke();
      });
    } else if (id === 'rhythm') {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
        const on = r === 2 || (r === 1 && c > 4);
        roundRect(ctx, 16 + c * 10, 28 + r * 14, 8, 10, 1);
        ctx.fillStyle = on ? '#f8d0d8' : '#fff';
        ctx.fill();
        ctx.strokeStyle = BLUE;
        ctx.stroke();
      }
    } else if (id === 'vas' || id === 'ligation') {
      ctx.beginPath();
      ctx.moveTo(12, 50);
      ctx.lineTo(40, 50);
      ctx.moveTo(60, 50);
      ctx.lineTo(88, 50);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(44, 40);
      ctx.lineTo(56, 60);
      ctx.moveTo(56, 40);
      ctx.lineTo(44, 60);
      ctx.strokeStyle = '#c45c5c';
      ctx.stroke();
      if (id === 'ligation') {
        ctx.beginPath();
        ctx.arc(12, 50, 8, 0, Math.PI * 2);
        ctx.strokeStyle = BLUE;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawContra(ctx, w, h, id) {
    if (!id) {
      text(ctx, 'Please select 請選擇', w / 2, 22, { align: 'center', size: 16, weight: '700', color: MUTED });
      METHODS.forEach((m, i) => {
        const cols = w < 560 ? 2 : 4;
        const col = i % cols, row = Math.floor(i / cols);
        const rows = Math.ceil(METHODS.length / cols);
        const cw = (w - 24) / cols, ch = (h - 40) / rows;
        const x = 12 + col * cw, y = 36 + row * ch;
        roundRect(ctx, x + 4, y + 4, cw - 12, ch - 12, 12);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.strokeStyle = '#d5e0dc';
        ctx.stroke();
        ctx.save();
        const scale = Math.min(0.55, Math.max(0.28, (ch - 46) / 100));
        ctx.translate(x + cw / 2 - 50 * scale, y + 8);
        ctx.scale(scale, scale);
        glyph(ctx, m.id);
        ctx.restore();
        text(ctx, m.en, x + cw / 2, y + ch - 30, { align: 'center', size: 12, weight: '700', color: INK });
        text(ctx, m.zh, x + cw / 2, y + ch - 14, { align: 'center', size: 11, weight: '650', color: MUTED });
        hot({ id: m.id, x: x + 4, y: y + 4, w: cw - 12, h: ch - 12 });
      });
      return;
    }
    ctx.save();
    ctx.translate(w / 2 - 90, h / 2 - 130);
    ctx.scale(1.8, 1.8);
    glyph(ctx, id);
    ctx.restore();
  }
  function stickFigure(ctx, x, headY, scale, color, after, female) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const headR = 20 * scale;
    const neck = headY + headR;
    const shoulderW = (after && !female ? 38 : after && female ? 26 : 26) * scale;
    const waistW = (after && !female ? 22 : after && female ? 17 : 20) * scale;
    const hipW = (after && female ? 34 : after && !female ? 22 : 21) * scale;
    const armThick = (after && !female ? 11 : 8) * scale;
    const legThick = (after && female ? 11 : 10) * scale;
    const hip = neck + (after && !female ? 74 : 68) * scale;
    const foot = hip + 50 * scale;
    const bodyFill = after ? '#e8f4fc' : '#f3f7f6';

    // Thick rounded arms
    ctx.strokeStyle = color;
    ctx.lineWidth = armThick + 2.5;
    ctx.beginPath();
    ctx.moveTo(x - shoulderW + 4 * scale, neck + 16 * scale);
    ctx.lineTo(x - shoulderW - 8 * scale, neck + 56 * scale);
    ctx.moveTo(x + shoulderW - 4 * scale, neck + 16 * scale);
    ctx.lineTo(x + shoulderW + 8 * scale, neck + 56 * scale);
    ctx.stroke();
    ctx.strokeStyle = bodyFill;
    ctx.lineWidth = armThick - 1;
    ctx.stroke();

    // Thick rounded legs
    ctx.strokeStyle = color;
    ctx.lineWidth = legThick + 2.5;
    ctx.beginPath();
    ctx.moveTo(x - hipW * 0.45, hip - 2 * scale);
    ctx.lineTo(x - hipW * 0.55, foot);
    ctx.moveTo(x + hipW * 0.45, hip - 2 * scale);
    ctx.lineTo(x + hipW * 0.55, foot);
    ctx.stroke();
    ctx.strokeStyle = bodyFill;
    ctx.lineWidth = legThick - 1;
    ctx.stroke();

    // Filled thicker torso (shows broader V-shoulders for male vs wider curved hips for female!)
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.8, 2.4 * scale);
    ctx.beginPath();
    ctx.moveTo(x - 7 * scale, neck - 2 * scale);
    ctx.lineTo(x - shoulderW, neck + 14 * scale);
    ctx.quadraticCurveTo(x - waistW, neck + 42 * scale, x - hipW, hip + 4 * scale);
    ctx.lineTo(x + hipW, hip + 4 * scale);
    ctx.quadraticCurveTo(x + waistW, neck + 42 * scale, x + shoulderW, neck + 14 * scale);
    ctx.lineTo(x + 7 * scale, neck - 2 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Filled head
    ctx.beginPath();
    ctx.arc(x, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (after && !female) {
      // Facial hair (jaw/chin) + chest hair + Adam's apple
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) {
        const jx = x + (i - 2) * 4 * scale;
        ctx.beginPath();
        ctx.moveTo(jx, headY + 9 * scale);
        ctx.lineTo(jx + 1.5 * scale, headY + 16 * scale);
        ctx.stroke();
      }
      ctx.fillStyle = color;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(x + ((i % 4) - 1.5) * 6 * scale, neck + 24 * scale + Math.floor(i / 4) * 9 * scale, 1.4 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      // Deeper voice / Adam's apple highlight at neck
      ctx.beginPath();
      ctx.arc(x, neck + 5 * scale, 3 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    if (after && female) {
      // Developing breast contours + armpit & pubic hair
      ctx.fillStyle = '#d6efff';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x - 9 * scale, neck + 28 * scale, 8 * scale, 0, Math.PI * 2);
      ctx.arc(x + 9 * scale, neck + 28 * scale, 8 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(x - shoulderW + 4 * scale + i * 2.5 * scale, neck + 22 * scale, 1.2 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x - 4.5 * scale + i * 3 * scale, hip - 2 * scale, 1.2 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return {
      neck: [x, neck + 6 * scale],
      jaw: [x + 15 * scale, headY + 6 * scale],
      shoulder: [x + shoulderW * 0.72, neck + 16 * scale],
      arm: [x + shoulderW + 4 * scale, neck + 42 * scale],
      chest: [x + 10 * scale, neck + 30 * scale],
      armpit: [x - shoulderW + 6 * scale, neck + 24 * scale],
      hip: [x + hipW * 0.85, hip - 2 * scale],
      belly: [x, hip - 16 * scale],
      low: [x, hip + 4 * scale]
    };
  }
  function changeTag(ctx, x, y, en, zh, ax, ay, limit) {
    ctx.strokeStyle = BLUE;
    ctx.fillStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ax, ay, 4, 0, Math.PI * 2);
    ctx.fillStyle = BLUE;
    ctx.fill();
    ctx.font = '700 13px ' + FONT;
    const tw = Math.max(ctx.measureText(en).width, ctx.measureText(zh).width);
    const bw = tw + 16;
    const bh = 36;
    const bx = Math.max(8, Math.min(x, (limit || x + bw) - bw - 8));
    const by = y - bh / 2;
    roundRect(ctx, bx, by, bw, bh, 7);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = BLUE;
    ctx.stroke();
    text(ctx, en, bx + 8, by + 14, { size: 13, weight: '700', color: BLUE });
    text(ctx, zh, bx + 8, by + 28, { size: 12, weight: '650', color: BLUE });
  }
  function drawPuberty(ctx, w, h, focus, view) {
    if (view === 'after') {
      drawPubertyAfter(ctx, w, h, focus || 'male');
      return;
    }
    [['male', 'Male', '男性', 'Testosterone 睾酮', w * 0.27], ['female', 'Female', '女性', 'Oestrogen 雌激素', w * 0.73]].forEach(col => {
      const on = focus === col[0];
      const x = col[4];
      roundRect(ctx, x - 90, 24, 180, h - 48, 16);
      ctx.fillStyle = on ? '#f3f9fd' : '#fff';
      ctx.fill();
      ctx.strokeStyle = on ? BLUE : '#d5e0dc';
      ctx.lineWidth = on ? 2.5 : 1;
      ctx.stroke();
      stickFigure(ctx, x, 78, 0.86, on ? BLUE : INK, false, col[0] === 'female');
      text(ctx, col[1], x, 236, { align: 'center', size: 18, weight: '700', color: on ? BLUE : INK });
      text(ctx, col[2], x, 258, { align: 'center', size: 14, weight: '650', color: MUTED });
      text(ctx, col[3], x, 284, { align: 'center', size: 13, weight: '700', color: on ? BLUE : MUTED });
      hot({ id: col[0], x: x - 90, y: 24, w: 180, h: h - 48 });
    });
  }
  function drawPubertyAfter(ctx, w, h, focus) {
    const male = focus !== 'female';
    const changes = male ? [
      ['neck', 'Deeper voice', '聲線變低沉'],
      ['jaw', 'Face and body hair', '面部和體毛'],
      ['shoulder', 'Broader shoulders', '肩膊變寬'],
      ['arm', 'More muscle', '肌肉發達'],
      ['low', 'Organs and sperm', '器官增大，開始產精']
    ] : [
      ['chest', 'Breasts develop', '乳房發育'],
      ['hip', 'Hips widen', '盆骨變寬'],
      ['armpit', 'Body hair', '腋毛和陰毛'],
      ['belly', 'Menstrual cycle begins', '月經週期開始'],
      ['low', 'Ovaries release ova', '卵巢開始排卵']
    ];
    const labelW = Math.min(190, Math.max(120, w * 0.48));
    const colX = w - labelW - 10;
    const x = Math.max(46, Math.min(colX * 0.42, 90));
    const scale = Math.min(1.05, (h - 90) / 220);
    const headY = 58;
    const pts = stickFigure(ctx, x, headY, scale, BLUE, true, !male);
    hot({ id: 'male', x: 0, y: 0, w: w * 0.5, h: h });
    hot({ id: 'female', x: w * 0.5, y: 0, w: w * 0.5, h: h });
    text(ctx, male ? 'Male 男性' : 'Female 女性', x, h - 28, { align: 'center', size: 15, weight: '700', color: BLUE });
    text(ctx, male ? 'Testosterone 睾酮' : 'Oestrogen 雌激素', x, h - 12, { align: 'center', size: 12, weight: '700', color: BLUE });
    const slot = (h - 24) / changes.length;
    changes.forEach((row, i) => {
      const anchor = pts[row[0]];
      const y = 16 + slot * i + slot / 2;
      changeTag(ctx, colX, y, row[1], row[2], anchor[0], anchor[1], w);
    });
  }

  function drawContraDemo(ctx, w, h, focus, time) {
    const t = ((time || 0) * 0.42) % 1;
    const g = stageGeom(w, h, { top: 26, bottom: 26 });
    const P = (x, y) => g.p(x, y);
    const S = n => g.s(n);
    const method = focus || 'pill';
    const isMale = (method === 'vas' || method === 'condom');

    // Auto-fitting text helper: scales font size cleanly to fit inside maxW with zero overflow!
    function fitText(str, x, y, maxW, maxSize, minSize, opt) {
      opt = opt || {};
      let sz = Math.max(minSize, Math.min(maxSize, S(maxSize * 1.45)));
      const weight = opt.weight || '700';
      ctx.font = weight + ' ' + sz + 'px ' + FONT;
      while (ctx.measureText(str).width > maxW && sz > minSize) {
        sz -= 0.5;
        ctx.font = weight + ' ' + sz + 'px ' + FONT;
      }
      text(ctx, str, x, y, Object.assign({}, opt, { size: sz, weight: weight }));
    }

    // Helper: draw 2D human body silhouette (head, neck, shoulders, torso, pelvis, upper thighs)
    function drawBodySilhouette(cx, male) {
      ctx.save();
      ctx.fillStyle = '#f5ebe4';
      ctx.strokeStyle = '#c2a698';
      ctx.lineWidth = Math.max(1.5, S(2.5));
      // Head
      const [hx, hy] = P(cx, 74);
      ctx.beginPath();
      ctx.arc(hx, hy, S(38), 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Torso + pelvis + upper legs
      const sw = male ? 98 : 84;
      const hw = male ? 74 : 96;
      const pts = [
        [cx - 18, 110], [cx - sw, 140], [cx - sw - 16, 290], [cx - sw + 18, 290], [cx - sw + 22, 195],
        [cx - 56, 280], [cx - hw, 390], [cx - hw + 8, 560], [cx - 14, 560], [cx - 8, 435],
        [cx + 8, 435], [cx + 14, 560], [cx + hw - 8, 560], [cx + hw, 390],
        [cx + 56, 280], [cx + sw - 22, 195], [cx + sw - 18, 290], [cx + sw + 16, 290], [cx + sw, 140], [cx + 18, 110]
      ];
      ctx.beginPath();
      pts.forEach((pt, i) => {
        const [px, py] = P(pt[0], pt[1]);
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      });
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Helper: draw animated swimming sperm
    function drawMiniSperm(x, y, ang, dead) {
      const [px, py] = P(x, y);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = dead ? '#94a3b8' : '#1d4ed8';
      ctx.strokeStyle = dead ? '#94a3b8' : '#1d4ed8';
      ctx.lineWidth = Math.max(1.2, S(2.2));
      ctx.beginPath();
      ctx.ellipse(0, 0, S(6.5), S(4), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-S(6), 0);
      const wag = dead ? 0 : Math.sin((time || 0) * 14 + x) * S(4);
      ctx.quadraticCurveTo(-S(14), wag, -S(22), -wag * 0.6);
      ctx.stroke();
      if (dead) {
        ctx.strokeStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(-S(5), -S(5)); ctx.lineTo(S(5), S(5));
        ctx.moveTo(S(5), -S(5)); ctx.lineTo(-S(5), S(5));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 1. Left: 2D Human body silhouette with highlighted pelvic window & zoom lines
    drawBodySilhouette(185, isMale);
    const [wx, wy] = P(185, 375);
    ctx.save();
    ctx.fillStyle = 'rgba(23,110,170,0.10)';
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = Math.max(1.5, S(2.2));
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(wx, wy, S(56), 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    // Zoom connector lines to the right-side internal reproductive system box
    const [bx1, by1] = P(370, 76);
    const [bx2, by2] = P(950, 560);
    ctx.strokeStyle = 'rgba(23,110,170,0.35)';
    ctx.beginPath();
    ctx.moveTo(wx + S(48), wy - S(28)); ctx.lineTo(bx1, by1 + 18);
    ctx.moveTo(wx + S(48), wy + S(28)); ctx.lineTo(bx1, by2 - 18);
    ctx.stroke();
    ctx.restore();

    // Right: Internal Reproductive System Demonstration Box
    roundRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const cx = 660;
    let badgeEn = '', badgeZh = '';

    if (!isMale) {
      // Draw internal Female Reproductive System (uterus, lining, oviducts, ovaries, cervix, vagina)
      ctx.save();
      ctx.fillStyle = '#f8d4dc';
      ctx.strokeStyle = '#b85c74';
      ctx.lineWidth = Math.max(1.6, S(2.6));
      // Oviducts (left & right)
      [-1, 1].forEach(s => {
        ctx.beginPath();
        const [x0, y0] = P(cx + s * 46, 225);
        const [x1, y1] = P(cx + s * 135, 195);
        const [x2, y2] = P(cx + s * 188, 255);
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(x1, y1, x2, y2);
        ctx.lineWidth = S(20);
        ctx.strokeStyle = '#f3c0cc';
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.lineWidth = S(10);
        ctx.strokeStyle = '#fff3f6';
        ctx.stroke();
        // Ovary
        const [ox, oy] = P(cx + s * 182, 290);
        ctx.fillStyle = '#f5a8c0';
        ctx.strokeStyle = '#b85c74';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(ox, oy, S(28), S(20), 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      });
      // Uterus + cervix + vagina outer wall
      const uPts = [
        [cx - 66, 215], [cx - 48, 325], [cx - 34, 375], [cx - 42, 515],
        [cx + 42, 515], [cx + 34, 375], [cx + 48, 325], [cx + 66, 215]
      ];
      ctx.beginPath();
      uPts.forEach((pt, i) => {
        const [px, py] = P(pt[0], pt[1]);
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      });
      ctx.quadraticCurveTo(...P(cx, 175), ...P(cx - 66, 215));
      ctx.closePath();
      ctx.fillStyle = '#f3c0cc';
      ctx.strokeStyle = '#b85c74';
      ctx.lineWidth = 2;
      ctx.fill(); ctx.stroke();
      // Uterine cavity & vaginal canal
      const cPts = [
        [cx - 42, 228], [cx - 20, 325], [cx - 14, 375], [cx - 24, 515],
        [cx + 24, 515], [cx + 14, 375], [cx + 20, 325], [cx + 42, 228]
      ];
      ctx.beginPath();
      cPts.forEach((pt, i) => {
        const [px, py] = P(pt[0], pt[1]);
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = '#fff5f7';
      ctx.fill();
      ctx.restore();

      // Method-specific live animations inside the Female system (ZERO text overlapping organs!)
      if (method === 'pill') {
        // Pituitary signal in head + mini FSH/LH suppression graph in bottom-right of box
        const [px, py] = P(185, 74);
        ctx.fillStyle = '#7c3aed';
        ctx.beginPath(); ctx.arc(px, py, S(9 + Math.sin(t * Math.PI * 2) * 3), 0, Math.PI * 2); ctx.fill();
        const [ox, oy] = P(cx + 182, 290);
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(ox, oy, S(7), 0, Math.PI * 2); ctx.fill();
        // Clean mini hormone graph at bottom-right (x: 745..930, y: 405..505)
        const [gx1, gy1] = P(748, 405);
        const [gx2, gy2] = P(932, 505);
        roundRect(ctx, gx1, gy1, gx2 - gx1, gy2 - gy1, 8);
        ctx.fillStyle = '#f8fafc'; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.2; ctx.stroke();
        // Dashed normal LH surge peak
        ctx.save(); ctx.strokeStyle = '#94a3b8'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(...P(760, 488)); ctx.lineTo(...P(815, 484)); ctx.lineTo(...P(842, 424)); ctx.lineTo(...P(868, 484)); ctx.lineTo(...P(920, 488));
        ctx.stroke(); ctx.setLineDash([]);
        // Solid flat suppressed LH line (with pill)
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(...P(760, 490)); ctx.lineTo(...P(760 + t * 160, 490));
        ctx.stroke(); ctx.restore();
        fitText('LH suppressed 抑制', (gx1 + gx2) / 2, gy1 + (gy2 - gy1) * 0.16, (gx2 - gx1) - 10, 11, 8, { align: 'center', weight: '700', color: '#dc2626' });
        badgeEn = 'Hormones suppress FSH/LH surge → No ovulation';
        badgeZh = '激素抑制 FSH/LH 高峰 → 卵巢不排卵';
      } else if (method === 'rhythm') {
        // Synchronized 28-day cycle animation:
        // - Safe days (Days 1-9, 18-28): sperm enters empty oviduct -> NO ovum present!
        // - Fertile window (Days 10-17): ovum is in oviduct -> intercourse avoided (red X at vagina, NO sperm)!
        const day = Math.floor(t * 28) + 1;
        const fertile = (day >= 10 && day <= 17);
        if (fertile) {
          const fu = (t * 28 - 9) / 8;
          const u = 0.92 - Math.min(1, Math.max(0, fu)) * 0.55;
          const bx = (1 - u) * (1 - u) * (cx + 46) + 2 * (1 - u) * u * (cx + 135) + u * u * (cx + 188);
          const by = (1 - u) * (1 - u) * 225 + 2 * (1 - u) * u * 195 + u * u * 255;
          ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(...P(bx, by), S(8), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // Red X shield at vagina: no intercourse during fertile days
          const [vx, vy] = P(cx, 420);
          ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(vx - S(14), vy - S(14)); ctx.lineTo(vx + S(14), vy + S(14));
          ctx.moveTo(vx + S(14), vy - S(14)); ctx.lineTo(vx - S(14), vy + S(14));
          ctx.stroke();
        } else {
          // Safe days: sperm swims up into empty uterus/oviduct, NO ovum present!
          const su = (t * 4) % 1;
          drawMiniSperm(cx, 440 - su * 185, -Math.PI / 2, false);
        }
        // Clean 28-day timeline bar (x: 405..915, y: 458..496)
        const [tx1, ty1] = P(405, 458);
        const [tx2, ty2] = P(915, 496);
        const tw = tx2 - tx1, th = ty2 - ty1;
        ctx.fillStyle = '#dcfce7'; ctx.fillRect(tx1, ty1, tw, th);
        ctx.fillStyle = '#fecaca'; ctx.fillRect(tx1 + tw * (9 / 28), ty1, tw * (8 / 28), th);
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.2; ctx.strokeRect(tx1, ty1, tw, th);
        const mx = tx1 + tw * t;
        ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(mx, ty1 - 4); ctx.lineTo(mx, ty2 + 4); ctx.stroke();
        fitText('Safe 安全 (No ovum)', tx1 + tw * 0.16, ty1 + th * 0.5, tw * 0.30, 10, 8, { align: 'center', weight: '700', color: '#15803d' });
        fitText('Day ' + day + (fertile ? ' · Avoid 避免' : ''), tx1 + tw * 0.50, ty1 + th * 0.5, tw * 0.28, 10, 8, { align: 'center', weight: '700', color: '#b91c1c' });
        fitText('Safe 安全 (No ovum)', tx1 + tw * 0.84, ty1 + th * 0.5, tw * 0.30, 10, 8, { align: 'center', weight: '700', color: '#15803d' });
        badgeEn = fertile ? ('Day ' + day + ' (Fertile): Ovum present → Avoid intercourse (no sperm)') : ('Day ' + day + ' (Safe): No ovum in oviduct → Sperm cannot fertilise');
        badgeZh = fertile ? ('第 ' + day + ' 日（排卵期）：有卵子 → 避免性交，沒有精子進入') : ('第 ' + day + ' 日（安全期）：輸卵管無卵子 → 精子無法受精');
      } else if (method === 'diaphragm') {
        const [dx, dy] = P(cx, 385);
        ctx.strokeStyle = '#0f766e'; ctx.fillStyle = 'rgba(20,184,166,0.35)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(dx, dy + S(12), S(30), Math.PI, 0); ctx.fill(); ctx.stroke();
        for (let i = -1; i <= 1; i++) {
          const sy = 505 - Math.min(1, t * 1.4) * 95 + (t > 0.7 ? (t - 0.7) * 80 : 0);
          drawMiniSperm(cx + i * 14, sy, -Math.PI / 2, false);
        }
        badgeEn = 'Diaphragm cap covers cervix → Blocks sperm from entering uterus';
        badgeZh = '子宮帽蓋住子宮頸 → 阻擋精子進入子宮';
      } else if (method === 'mini') {
        const [mx, my] = P(cx, 368);
        ctx.fillStyle = 'rgba(217,119,6,0.45)'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(mx, my, S(20), S(26), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (let i = -1; i <= 1; i++) {
          const sy = 505 - Math.min(1, t * 1.2) * 112;
          drawMiniSperm(cx + i * 10, sy, -Math.PI / 2, t > 0.8);
        }
        badgeEn = 'Thick cervical mucus plug traps sperm at the cervix';
        badgeZh = '子宮頸黏液變濃稠 → 阻止精子通過';
      } else if (method === 'ligation') {
        // Exact quadratic Bezier evaluator for the right oviduct so sperm & ovum stay 100% INSIDE the tube!
        const ovPt = u => [
          (1 - u) * (1 - u) * (cx + 46) + 2 * (1 - u) * u * (cx + 135) + u * u * (cx + 188),
          (1 - u) * (1 - u) * 225 + 2 * (1 - u) * u * 195 + u * u * 255
        ];
        [-1, 1].forEach(s => {
          const [kx, ky] = P(cx + s * 126, 217);
          ctx.fillStyle = '#fff'; ctx.fillRect(kx - S(8), ky - S(16), S(16), S(32));
          ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(kx - S(10), ky - S(12)); ctx.lineTo(kx - S(10), ky + S(12));
          ctx.moveTo(kx + S(10), ky - S(12)); ctx.lineTo(kx + S(10), ky + S(12));
          ctx.stroke();
        });
        // Ovum moves strictly along oviduct curve from u=0.92 to u=0.62 (stops before cut at u=0.50)
        const [ox, oy] = ovPt(0.92 - Math.min(1, t * 1.3) * 0.30);
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(...P(ox, oy), S(7.5), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Sperm moves strictly along oviduct curve from u=0.06 to u=0.38 (stops before cut at u=0.50)
        const su = 0.06 + Math.min(1, t * 1.3) * 0.32;
        const [sx, sy] = ovPt(su);
        const [sx2, sy2] = ovPt(su + 0.04);
        drawMiniSperm(sx, sy, Math.atan2(sy2 - sy, sx2 - sx), false);
        badgeEn = 'Oviducts cut & tied → Ovum and sperm cannot meet';
        badgeZh = '輸卵管切斷結紮 → 卵與精子無法相遇';
      } else if (method === 'iucd') {
        // Pulsing local lining reaction zone around T-shaped IUCD showing WHY embryo cannot implant!
        ctx.save();
        ctx.fillStyle = 'rgba(2,132,199,' + (0.12 + 0.10 * Math.sin(t * Math.PI * 4)) + ')';
        ctx.beginPath(); ctx.ellipse(...P(cx, 275), S(40), S(54), 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = '#0284c7'; ctx.lineWidth = Math.max(3, S(5));
        ctx.beginPath();
        ctx.moveTo(...P(cx - 26, 244)); ctx.lineTo(...P(cx + 26, 244));
        ctx.moveTo(...P(cx, 244)); ctx.lineTo(...P(cx, 322));
        ctx.stroke();
        // Embryo drifts from left oviduct to uterine lining wall -> repelled with red X -> flushed down & out!
        let ex, ey;
        if (t < 0.42) {
          const u = t / 0.42;
          ex = cx - 44 + u * 16;
          ey = 228 + u * 54;
        } else if (t < 0.65) {
          const u = (t - 0.42) / 0.23;
          ex = cx - 28 + u * 14;
          ey = 282 + u * 18;
        } else {
          const u = (t - 0.65) / 0.35;
          ex = cx - 14 + u * 8;
          ey = 300 + u * 185;
        }
        ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(...P(ex, ey), S(8.5), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (t >= 0.38 && t <= 0.68) {
          const [rx, ry] = P(cx - 32, 282);
          ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(rx - S(9), ry - S(9)); ctx.lineTo(rx + S(9), ry + S(9));
          ctx.moveTo(rx + S(9), ry - S(9)); ctx.lineTo(rx - S(9), ry + S(9));
          ctx.stroke();
        }
        badgeEn = 'IUCD alters uterine lining → Embryo cannot implant & is flushed out';
        badgeZh = '子宮環改變子宮內膜環境 → 胚胎無法著床並排出';
      } else if (method === 'sperm') {
        const [fx, fy] = P(cx, 425);
        ctx.fillStyle = 'rgba(16,185,129,0.32)';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.arc(fx + i * S(9), fy + Math.sin(i * 2) * S(8), S(14), 0, Math.PI * 2); ctx.fill();
        }
        for (let i = -1; i <= 1; i++) {
          const sy = 508 - Math.min(1, t * 1.4) * 78;
          drawMiniSperm(cx + i * 14, sy, -Math.PI / 2, t > 0.52);
        }
        badgeEn = 'Spermicide foam kills sperm in the vagina';
        badgeZh = '殺精劑在陰道內殺死精子，阻止進入子宮';
      }
    } else {
      // Draw internal Male Reproductive System (testes, epididymis, sperm ducts, prostate, penis)
      ctx.save();
      // Penis shaft & glans
      ctx.fillStyle = '#f3d2c4'; ctx.strokeStyle = '#a85b58'; ctx.lineWidth = 2;
      roundRect(ctx, ...P(cx - 26, 285), S(52), S(185), S(24));
      ctx.fill(); ctx.stroke();
      // Urethra inside penis
      ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = S(6);
      ctx.beginPath(); ctx.moveTo(...P(cx, 255)); ctx.lineTo(...P(cx, 468)); ctx.stroke();
      // Prostate
      ctx.fillStyle = '#d98a98'; ctx.strokeStyle = '#a85b58'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(...P(cx, 265), S(28), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Testes & sperm ducts
      [-1, 1].forEach(s => {
        ctx.fillStyle = '#e7a090'; ctx.strokeStyle = '#a85b58'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(...P(cx + s * 64, 385), S(26), S(34), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Sperm duct looping up to prostate
        ctx.strokeStyle = '#b85c4c'; ctx.lineWidth = S(8); ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(...P(cx + s * 78, 365));
        ctx.quadraticCurveTo(...P(cx + s * 105, 195), ...P(cx + s * 18, 252));
        ctx.stroke();
      });
      ctx.restore();

      if (method === 'condom') {
        // Translucent condom sheath over penis trapping ejaculated sperm at tip!
        ctx.save();
        ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2.5;
        roundRect(ctx, ...P(cx - 32, 295), S(64), S(198), S(28));
        ctx.fill(); ctx.stroke();
        for (let i = -1; i <= 1; i++) {
          const sy = 310 + Math.min(1, t * 1.25) * 165;
          drawMiniSperm(cx + i * 7, sy, Math.PI / 2, false);
        }
        ctx.restore();
        badgeEn = 'Condom sheath traps semen → Sperm cannot enter vagina';
        badgeZh = '安全套收集精液 → 阻擋精子進入陰道';
      } else {
        // Vasectomy: sperm ducts cut & tied -> sperm stop at cut ends!
        [-1, 1].forEach(s => {
          const [kx, ky] = P(cx + s * 86, 258);
          ctx.fillStyle = '#fff'; ctx.fillRect(kx - S(12), ky - S(10), S(24), S(20));
          ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(kx - S(12), ky - S(10)); ctx.lineTo(kx + S(12), ky - S(10));
          ctx.moveTo(kx - S(12), ky + S(10)); ctx.lineTo(kx + S(12), ky + S(10));
          ctx.stroke();
          const sy = 355 - Math.min(1, t * 1.3) * 76;
          drawMiniSperm(cx + s * 82, sy, -Math.PI / 2, false);
        });
        badgeEn = 'Sperm ducts cut & tied → No sperm in semen';
        badgeZh = '輸精管切斷結紮 → 精液不含精子';
      }
    }

    // Top mechanism banner inside box — auto-scaled to fit cleanly inside box width with generous line spacing!
    const boxW = (bx2 - bx1) - 24;
    fitText(badgeEn, (bx1 + bx2) / 2, P(cx, 104)[1], boxW, 13, 9, { align: 'center', weight: '700', color: INK });
    fitText(badgeZh, (bx1 + bx2) / 2, P(cx, 136)[1], boxW, 12, 9, { align: 'center', weight: '600', color: MUTED });
  }

  const CONTRA_PHOTOS = {
    pill: 'contra_photos/pill.jpg',
    condom: 'contra_photos/condom.png',
    diaphragm: 'contra_photos/diaphragm.jpg',
    mini: 'contra_photos/mini.jpg',
    iucd: 'contra_photos/iucd.jpg',
    sperm: 'contra_photos/sperm.jpg',
    rhythm: 'contra_photos/rhythm.jpg',
    vas: 'contra_photos/vas.jpg',
    ligation: 'contra_photos/ligation.jpg'
  };
  const contraImgCache = {};
  function drawContraPhoto(ctx, w, h, focus) {
    const id = focus || 'pill';
    const item = METHODS.find(m => m.id === id) || METHODS[0];
    const pad = 16;
    const hdrH = Math.max(42, Math.min(58, h * 0.14));
    // Auto-fitting EN + ZH header above photo (zero overflow!)
    function fitHeader(str, y, maxSz, minSz, weight, color) {
      let sz = Math.max(minSz, Math.min(maxSz, w * 0.026));
      ctx.font = weight + ' ' + sz + 'px ' + FONT;
      while (ctx.measureText(str).width > w - pad * 2 && sz > minSz) {
        sz -= 0.5;
        ctx.font = weight + ' ' + sz + 'px ' + FONT;
      }
      text(ctx, str, w / 2, y, { align: 'center', size: sz, weight: weight, color: color });
    }
    fitHeader(item.en + ' · ' + item.zh, pad + hdrH * 0.35, 18, 11, '700', INK);
    fitHeader('Real photo / reference 實物圖', pad + hdrH * 0.78, 13, 9, '600', MUTED);

    const bx = pad, by = pad + hdrH + 6, bw = w - pad * 2, bh = Math.max(40, h - by - pad);
    roundRect(ctx, bx, by, bw, bh, 12);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5; ctx.stroke();

    const src = CONTRA_PHOTOS[id];
    if (!src) return;
    let img = contraImgCache[id];
    if (!img) {
      img = new Image();
      img.onload = () => paint();
      img.src = src;
      contraImgCache[id] = img;
    }
    if (img.complete && img.naturalWidth > 0) {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const innerPad = 10;
      const availW = Math.max(20, bw - innerPad * 2);
      const availH = Math.max(20, bh - innerPad * 2);
      const scale = Math.min(availW / iw, availH / ih);
      const dw = iw * scale, dh = ih * scale;
      ctx.drawImage(img, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
    } else {
      text(ctx, 'Loading photo… 載入中…', bx + bw / 2, by + bh / 2, { align: 'center', size: 13, weight: '600', color: MUTED });
    }
  }

  const TWINS = [
    {
      id: 'identical', en: 'Identical twins (Monozygotic)', zh: '單卵雙生',
      fn: 'Formed when ONE ovum is fertilised by ONE sperm to form a single zygote, which then splits into two separate embryos during early mitotic division.',
      fnZh: '由一顆卵與一條精子受精形成一個合子，合子在早期有絲分裂時分裂成兩個獨立胚胎而形成。',
      rows: [
        P('Origin: 1 ovum + 1 sperm → 1 zygote splits into 2 embryos', '來源：1 顆卵 + 1 條精子 → 1 個合子分裂成 2 個胚胎'),
        P('Genetic makeup: Genetically identical (exact same DNA)', '遺傳成分：遺傳上完全相同（DNA 完全一樣）'),
        P('Sex: Always the same sex (both boys or both girls)', '性別：必定相同（同為男或同為女）'),
        P('Placenta: Usually share ONE placenta (with separate or shared amnion)', '胎盤：通常共用一個胎盤'),
        P('Appearance: Very similar physical features', '外貌：非常相似')
      ]
    },
    {
      id: 'fraternal', en: 'Fraternal twins (Dizygotic)', zh: '異卵雙生',
      fn: 'Formed when TWO separate ova are released and fertilised by TWO different sperm, producing two genetically distinct zygotes that implant in the uterus.',
      fnZh: '由兩顆不同的卵分別與兩條不同的精子受精，形成兩個獨立合子並各自著床而形成。',
      rows: [
        P('Origin: 2 ova + 2 sperm → 2 separate zygotes', '來源：2 顆卵 + 2 條精子 → 2 個獨立合子'),
        P('Genetic makeup: Genetically different (~50% shared DNA, like ordinary siblings)', '遺傳成分：遺傳上不同（如普通兄弟姊妹）'),
        P('Sex: May be the same sex or different sexes', '性別：可以相同，亦可以不同'),
        P('Placenta: Each embryo has its OWN separate placenta and amnion', '胎盤：各有獨立的胎盤和羊膜'),
        P('Appearance: Different physical features (like ordinary siblings)', '外貌：不相同（如普通兄弟姊妹）')
      ]
    }
  ];

  function drawTwins(ctx, w, h, focus, time) {
    const pad = 16, midX = w / 2, topY = 44, colW = (w - pad * 3) / 2, colH = h - topY - pad;
    const pulse = 0.5 + 0.5 * Math.sin((time || 0) * 3.5);
    const cols = [
      { id: 'identical', x: pad, title: 'Identical twins 單卵雙生', sub: '1 ovum + 1 sperm → 1 zygote splits', subZh: '1卵 + 1精子 → 1合子分裂成2個', accent: '#2563eb', bg: '#eff6ff' },
      { id: 'fraternal', x: midX + pad / 2, title: 'Fraternal twins 異卵雙生', sub: '2 ova + 2 sperm → 2 separate zygotes', subZh: '2卵 + 2精子 → 2個獨立合子', accent: '#d97706', bg: '#fffbeb' }
    ];
    cols.forEach(c => {
      const on = focus === c.id;
      roundRect(ctx, c.x, topY, colW, colH, 12);
      ctx.fillStyle = on ? c.bg : '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = on ? c.accent : '#cbd5e1';
      ctx.lineWidth = on ? 3 : 1.4;
      ctx.stroke();

      const cx = c.x + colW / 2;
      function fitCol(str, yPos, maxSz, color) {
        let sz = maxSz;
        ctx.font = '700 ' + sz + 'px ' + FONT;
        while (ctx.measureText(str).width > colW - 12 && sz > 7.5) {
          sz -= 0.5;
          ctx.font = '700 ' + sz + 'px ' + FONT;
        }
        text(ctx, str, cx, yPos, { align: 'center', size: sz, weight: '700', color: color });
      }
      fitCol(c.title, topY + 20, Math.min(14, colW * 0.065), on ? c.accent : INK);
      fitCol(c.sub, topY + 37, Math.min(10.5, colW * 0.044), MUTED);
      fitCol(c.subZh, topY + 51, Math.min(10.5, colW * 0.044), MUTED);

      const y1 = topY + colH * 0.30, y2 = topY + colH * 0.58, y3 = topY + colH * 0.84;
      if (c.id === 'identical') {
        // Stage 1: 1 ovum + 1 sperm
        ctx.beginPath(); ctx.arc(cx - 18, y1, 16, 0, Math.PI * 2); ctx.fillStyle = '#fde047'; ctx.fill(); ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.6; ctx.stroke();
        spermIconAt(ctx, cx + 22 - pulse * 10, y1, Math.PI, 0.85, c.accent, time || 0);
        // Arrow down -> 1 zygote splitting into 2
        drawArrow(ctx, cx, y1 + 22, cx, y2 - 22, c.accent, 6);
        const sep = 10 + pulse * 16;
        ctx.beginPath(); ctx.arc(cx - sep, y2, 13, 0, Math.PI * 2); ctx.fillStyle = '#93c5fd'; ctx.fill(); ctx.strokeStyle = c.accent; ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + sep, y2, 13, 0, Math.PI * 2); ctx.fillStyle = '#93c5fd'; ctx.fill(); ctx.strokeStyle = c.accent; ctx.stroke();
        // Arrow down -> Shared placenta + 2 identical babies (same sex, same DNA)
        drawArrow(ctx, cx, y2 + 20, cx, y3 - 26, c.accent, 6);
        ctx.beginPath(); ctx.ellipse(cx, y3 - 12, 34, 9, 0, 0, Math.PI * 2); ctx.fillStyle = '#e11d48'; ctx.fill();
        fitCol('1 shared placenta 共用1個胎盤', y3 - 25, 10, '#be123c');
        [-22, 22].forEach(dx => {
          ctx.beginPath(); ctx.arc(cx + dx, y3 + 12, 11, 0, Math.PI * 2); ctx.fillStyle = '#3b82f6'; ctx.fill();
          text(ctx, '♂', cx + dx, y3 + 16, { align: 'center', size: 12, weight: '700', color: '#fff' });
        });
        fitCol('Same DNA · Same sex 相同DNA·同性別', y3 + 34, 10, c.accent);
      } else {
        // Stage 1: 2 ova + 2 sperm
        [-26, 26].forEach((dx, idx) => {
          ctx.beginPath(); ctx.arc(cx + dx - 8, y1, 13, 0, Math.PI * 2); ctx.fillStyle = '#fde047'; ctx.fill(); ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.6; ctx.stroke();
          spermIconAt(ctx, cx + dx + 18 - pulse * 8, y1, Math.PI, 0.72, c.accent, (time || 0) + idx);
        });
        // Arrow down -> 2 separate zygotes
        drawArrow(ctx, cx - 24, y1 + 20, cx - 24, y2 - 20, c.accent, 6);
        drawArrow(ctx, cx + 24, y1 + 20, cx + 24, y2 - 20, c.accent, 6);
        ctx.beginPath(); ctx.arc(cx - 24, y2, 13, 0, Math.PI * 2); ctx.fillStyle = '#fcd34d'; ctx.fill(); ctx.strokeStyle = c.accent; ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 24, y2, 13, 0, Math.PI * 2); ctx.fillStyle = '#fda4af'; ctx.fill(); ctx.strokeStyle = '#e11d48'; ctx.stroke();
        // Arrow down -> 2 separate placentas + 2 different babies
        drawArrow(ctx, cx - 24, y2 + 18, cx - 24, y3 - 26, c.accent, 6);
        drawArrow(ctx, cx + 24, y2 + 18, cx + 24, y3 - 26, c.accent, 6);
        [-24, 24].forEach(dx => {
          ctx.beginPath(); ctx.ellipse(cx + dx, y3 - 12, 18, 7, 0, 0, Math.PI * 2); ctx.fillStyle = '#e11d48'; ctx.fill();
        });
        fitCol('2 separate placentas 各有獨立胎盤', y3 - 25, 10, '#be123c');
        ctx.beginPath(); ctx.arc(cx - 24, y3 + 12, 11, 0, Math.PI * 2); ctx.fillStyle = '#3b82f6'; ctx.fill();
        text(ctx, '♂', cx - 24, y3 + 16, { align: 'center', size: 12, weight: '700', color: '#fff' });
        ctx.beginPath(); ctx.arc(cx + 24, y3 + 12, 11, 0, Math.PI * 2); ctx.fillStyle = '#ec4899'; ctx.fill();
        text(ctx, '♀', cx + 24, y3 + 16, { align: 'center', size: 12, weight: '700', color: '#fff' });
        fitCol('Different DNA · Same/diff sex 不同DNA·可不同性別', y3 + 34, 9.5, c.accent);
      }
      hot({ id: c.id, x: c.x, y: topY, w: colW, h: colH });
    });
  }

  function drawMenstrualAnim(ctx, w, h, day, time) {
    const d = clamp(day || 1, 1, 28);
    const stageObj = stageFromDay(d) || STAGES[0];
    banner(ctx, w, 'Day ' + Math.round(d) + ' · ' + stageObj.en, '第 ' + Math.round(d) + ' 日 · ' + stageObj.zh);
    const pad = 16, topY = 48, botH = 48, mainH = h - topY - botH - pad;
    const utX = w * 0.50, utY = topY + mainH * 0.48;
    const sc = Math.min(w / 620, mainH / 320);
    const ovDX = 168 * sc, ovY = utY - 2 * sc;
    const ovRX = 40 * sc, ovRY = 29 * sc;
    const lOvX = utX - ovDX, rOvX = utX + ovDX;

    // 0. Symmetrical Oviducts (Fallopian tubes) & Ovarian Ligaments connecting BOTH equal-sized ovaries
    ctx.save();
    [-1, 1].forEach(side => {
      const ox = utX + side * ovDX;
      // Ovarian ligament
      ctx.beginPath();
      ctx.moveTo(utX + side * 64 * sc, utY - 8 * sc);
      ctx.quadraticCurveTo(utX + side * 102 * sc, utY, ox - side * (ovRX - 4 * sc), ovY + 4 * sc);
      ctx.strokeStyle = '#d4a3a8';
      ctx.lineWidth = 6 * sc;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Arched oviduct tube
      ctx.beginPath();
      ctx.moveTo(utX + side * 64 * sc, utY - 60 * sc);
      ctx.bezierCurveTo(utX + side * 114 * sc, utY - 102 * sc, ox - side * 14 * sc, ovY - 94 * sc, ox - side * 4 * sc, ovY - ovRY - 14 * sc);
      ctx.strokeStyle = '#a84858';
      ctx.lineWidth = 20 * sc;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#e89ba8';
      ctx.lineWidth = 16 * sc;
      ctx.stroke();
      ctx.strokeStyle = '#fff5f7';
      ctx.lineWidth = 8 * sc;
      ctx.stroke();

      // Fimbriae cupping ovary
      ctx.fillStyle = '#e89ba8';
      ctx.strokeStyle = '#a84858';
      ctx.lineWidth = 1.6;
      const fy = ovY - ovRY - 14 * sc;
      ctx.beginPath();
      ctx.moveTo(ox - side * 18 * sc, fy);
      ctx.lineTo(ox - side * 26 * sc, fy + 16 * sc);
      ctx.lineTo(ox - side * 12 * sc, fy + 10 * sc);
      ctx.lineTo(ox - side * 2 * sc, fy + 18 * sc);
      ctx.lineTo(ox + side * 8 * sc, fy + 10 * sc);
      ctx.lineTo(ox + side * 18 * sc, fy + 15 * sc);
      ctx.lineTo(ox + side * 12 * sc, fy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
    text(ctx, 'Oviduct 輸卵管', utX + 114 * sc, utY - 114 * sc, { align: 'center', size: 11, weight: '700', color: '#9c4858' });

    // 1. CENTER: Anatomical Uterus showing CLEAR uterine lining thickness increase & menstrual shedding
    // liningFrac: 0.08 (thin at Day 5) -> 1.0 (thick & spongy at Days 22–25) -> shedding Days 1–5
    const liningFrac = d <= 5
      ? clamp(0.85 * (1 - (d - 1) / 4.2) + 0.10, 0.10, 0.95)
      : d <= 14
        ? 0.10 + ((d - 5) / 9) * 0.55
        : d <= 24
          ? 0.65 + ((d - 14) / 10) * 0.35
          : 1.0 - ((d - 24) / 4) * 0.15;

    ctx.save();
    ctx.translate(utX, utY);
    // Outer muscular uterine wall (myometrium)
    ctx.beginPath();
    ctx.moveTo(-78 * sc, -66 * sc);
    ctx.quadraticCurveTo(0, -96 * sc, 78 * sc, -66 * sc);
    ctx.quadraticCurveTo(86 * sc, 6 * sc, 28 * sc, 62 * sc);
    ctx.lineTo(24 * sc, 102 * sc);
    ctx.lineTo(-24 * sc, 102 * sc);
    ctx.lineTo(-28 * sc, 62 * sc);
    ctx.quadraticCurveTo(-86 * sc, 6 * sc, -78 * sc, -66 * sc);
    ctx.closePath();
    ctx.fillStyle = '#e89ba8';
    ctx.fill();
    ctx.strokeStyle = '#a84858';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Uterine lining (endometrium) — outer edge fixed inside myometrium, inner cavity shrinks as lining thickens!
    ctx.beginPath();
    ctx.moveTo(-62 * sc, -58 * sc);
    ctx.quadraticCurveTo(0, -86 * sc, 62 * sc, -58 * sc);
    ctx.quadraticCurveTo(64 * sc, 6 * sc, 18 * sc, 58 * sc);
    ctx.lineTo(-18 * sc, 58 * sc);
    ctx.quadraticCurveTo(-64 * sc, 6 * sc, -62 * sc, -58 * sc);
    ctx.closePath();
    ctx.fillStyle = d <= 5 ? '#b91c1c' : '#d64560';
    ctx.fill();

    // Spiral blood vessels visible inside the thickened lining (Days 10–28)
    if (liningFrac > 0.35) {
      ctx.strokeStyle = 'rgba(153, 27, 27, ' + clamp((liningFrac - 0.3) * 0.9, 0, 0.7) + ')';
      ctx.lineWidth = 1.6 * sc;
      [-1, 1].forEach(side => {
        for (let i = 0; i < 4; i++) {
          const vy = (-40 + i * 24) * sc;
          const vx = side * (50 - i * 5) * sc;
          ctx.beginPath();
          ctx.moveTo(vx, vy);
          ctx.quadraticCurveTo(vx - side * 8 * sc * liningFrac, vy - 5 * sc, vx - side * 14 * sc * liningFrac, vy + 3 * sc);
          ctx.stroke();
        }
      });
    }

    // Inner cavity — shrinks inward as liningFrac increases so thickness growth is unmistakable!
    const thickPx = (4 + liningFrac * 24) * sc;
    const cavW = Math.max(12 * sc, 56 * sc - thickPx);
    const cavTop = -54 * sc + thickPx * 0.65;
    ctx.beginPath();
    ctx.moveTo(-cavW, cavTop);
    ctx.quadraticCurveTo(0, cavTop - 18 * sc * (1 - liningFrac * 0.4), cavW, cavTop);
    ctx.quadraticCurveTo(cavW * 0.9, 8 * sc, 9 * sc, 56 * sc);
    ctx.lineTo(9 * sc, 101 * sc);
    ctx.lineTo(-9 * sc, 101 * sc);
    ctx.lineTo(-9 * sc, 56 * sc);
    ctx.quadraticCurveTo(-cavW * 0.9, 8 * sc, -cavW, cavTop);
    ctx.closePath();
    ctx.fillStyle = '#fff5f7';
    ctx.fill();

    // Animated menstrual blood droplets shedding out during Days 1–5
    if (d <= 5.5) {
      for (let i = 0; i < 6; i++) {
        const dropY = (14 + ((time * 65 + i * 18) % 84)) * sc;
        const dropX = ((i % 3) - 1) * 5.5 * sc;
        ctx.beginPath();
        ctx.arc(dropX, dropY, 4 * sc, 0, Math.PI * 2);
        ctx.fillStyle = '#dc2626';
        ctx.fill();
      }
    }
    ctx.restore();

    const liningStatus = d <= 5 ? 'Shedding 脫落' : d <= 13 ? 'Thickening 增厚中' : d <= 24 ? 'Thick & vascular 厚且富含血管' : 'Preparing to shed 準備脫落';
    text(ctx, 'Uterine lining 子宮內膜: ' + liningStatus, utX, utY + 116 * sc, { align: 'center', size: 11, weight: '700', color: '#9c4858' });

    // 2. LEFT OVARY (same size as right ovary!)
    ctx.save();
    ctx.translate(lOvX, ovY);
    ctx.beginPath();
    ctx.ellipse(0, 0, ovRX, ovRY, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f4d060'; ctx.fill();
    ctx.strokeStyle = '#c48a14'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    const fz = clamp(Math.round(13 * sc), 8, 11);
    text(ctx, 'Ovary 卵巢', lOvX, ovY + ovRY + fz + 4, { align: 'center', size: fz, weight: '700', color: '#854d0e' });

    // 3. RIGHT OVARY (same size as left: follicle growth -> ovulation -> yellow body forming -> degenerating!)
    ctx.save();
    ctx.translate(rOvX, ovY);
    ctx.beginPath();
    ctx.ellipse(0, 0, ovRX, ovRY, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f4d060'; ctx.fill();
    ctx.strokeStyle = '#c48a14'; ctx.lineWidth = 2; ctx.stroke();

    let ovEn = '', ovZh = '';
    if (d <= 5) {
      // Previous cycle's corpus luteum finishing degeneration + tiny new follicle starting
      const deg = 1 - (d - 1) / 4;
      ctx.beginPath(); ctx.arc(10 * sc, 4 * sc, (5 + deg * 9) * sc, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(202, 138, 4, ' + (0.25 + deg * 0.45) + ')'; ctx.fill();
      ctx.strokeStyle = 'rgba(133, 77, 14, 0.5)'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.beginPath(); ctx.arc(-14 * sc, -4 * sc, 5.5 * sc, 0, Math.PI * 2);
      ctx.fillStyle = '#fff6f0'; ctx.fill(); ctx.strokeStyle = BLUE; ctx.lineWidth = 1.5; ctx.stroke();
      ovEn = 'Yellow body degenerated'; ovZh = '黃體退化';
    } else if (d < 13.5) {
      // Follicle grows and moves toward top edge
      const prog = (d - 5) / 8.5;
      const fr = (6 + prog * 11) * sc;
      const fx = (-12 + prog * 6) * sc, fy = (-2 - prog * 8) * sc;
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fillStyle = '#fff6f0'; ctx.fill(); ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(fx, fy, fr * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#f472b6'; ctx.fill();
      ovEn = 'Follicle growing'; ovZh = '卵泡發育';
    } else if (d <= 16.5) {
      // Ovulation: ruptured follicle remains in ovary, ovum travels along right oviduct!
      ctx.beginPath(); ctx.arc(-4 * sc, -8 * sc, 11 * sc, 0.4, Math.PI * 2 - 0.6);
      ctx.fillStyle = '#fde68a'; ctx.fill(); ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.8; ctx.stroke();
      const ej = clamp((d - 13.5) / 3.0, 0, 1);
      const p0x = rOvX - 4 * sc, p0y = ovY - ovRY - 8 * sc;
      const p1x = rOvX - 14 * sc, p1y = ovY - 94 * sc;
      const p2x = utX + 114 * sc, p2y = utY - 102 * sc;
      const p3x = utX + 64 * sc, p3y = utY - 60 * sc;
      const u = 1 - ej;
      const ex = u * u * u * p0x + 3 * u * u * ej * p1x + 3 * u * ej * ej * p2x + ej * ej * ej * p3x;
      const ey = u * u * u * p0y + 3 * u * u * ej * p1y + 3 * u * ej * ej * p2y + ej * ej * ej * p3y;
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.arc(ex, ey, 7.5 * sc, 0, Math.PI * 2);
      ctx.fillStyle = '#f472b6'; ctx.fill(); ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, 'Ovum 卵', ex, ey - 14 * sc, { align: 'center', size: 10.5, weight: '700', color: BLUE });
      ovEn = 'Ovulation'; ovZh = '排卵';
    } else if (d <= 23) {
      // Ruptured follicle transforms into bright golden Yellow body (Corpus luteum)!
      const form = clamp((d - 16.5) / 4.5, 0, 1);
      const clR = (10 + form * 7) * sc;
      ctx.beginPath();
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        const rr = clR * (a % 2 === 0 ? 1.05 : 0.88);
        const px = 2 * sc + Math.cos(ang) * rr, py = -2 * sc + Math.sin(ang) * rr;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#eab308'; ctx.fill();
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2; ctx.stroke();
      ovEn = form < 0.7 ? 'Forming yellow body' : 'Yellow body';
      ovZh = form < 0.7 ? '形成黃體' : '黃體';
    } else {
      // Days 23–28: Yellow body visibly DEGENERATING (shrinking + fading to pale scar)!
      const deg = clamp((d - 23) / 5, 0, 1);
      const clR = (17 - deg * 10) * sc;
      ctx.beginPath();
      for (let a = 0; a < 10; a++) {
        const ang = (a / 10) * Math.PI * 2;
        const rr = clR * (a % 2 === 0 ? 1.0 : 0.78);
        const px = 2 * sc + Math.cos(ang) * rr, py = -2 * sc + Math.sin(ang) * rr;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(234, 179, 8, ' + (0.95 - deg * 0.65) + ')'; ctx.fill();
      ctx.strokeStyle = 'rgba(146, 64, 14, ' + (0.9 - deg * 0.5) + ')'; ctx.lineWidth = 1.8; ctx.stroke();
      ovEn = 'Yellow body degenerating'; ovZh = '黃體退化';
    }
    ctx.restore();
    if (ovEn) {
      const fz2 = clamp(Math.round(12 * sc), 7.5, 10);
      text(ctx, ovEn, rOvX + ovRX + 6, ovY - fz2 * 0.7, { align: 'left', size: fz2, weight: '700', color: '#92400e' });
      text(ctx, ovZh, rOvX + ovRX + 6, ovY + fz2 * 0.9, { align: 'left', size: fz2, weight: '700', color: '#92400e' });
    }

    // 4. Bottom 28-day timeline bar (interactive drag/click!)
    const bx = 36, bw = w - 72, by = h - 28;
    roundRect(ctx, bx, by, bw, 10, 5);
    ctx.fillStyle = '#e2e8f0'; ctx.fill();
    const px = bx + ((d - 1) / 27) * bw;
    ctx.beginPath(); ctx.arc(px, by + 5, 8, 0, Math.PI * 2); ctx.fillStyle = BLUE; ctx.fill();
    text(ctx, 'Day 1', bx, by - 8, { align: 'left', size: 11, weight: '600', color: MUTED });
    text(ctx, 'Day 14 (Ovulation 排卵)', bx + bw * 0.5, by - 8, { align: 'center', size: 11, weight: '700', color: BLUE });
    text(ctx, 'Day 28', bx + bw, by - 8, { align: 'right', size: 11, weight: '600', color: MUTED });
    hot({ id: 'plot', x: bx - 10, y: by - 16, w: bw + 20, h: 36, dayAt: function (xPos) { return clamp((xPos - bx) / bw, 0, 0.999); } });
  }

  const CYCLE_NOTE = { en: 'Drawn for a 28-day cycle. Day 1 is the first day of menstruation. Ovulation is about day 14, but cycles vary. The heights are relative, not measured units.', zh: '圖示一個 28 日的週期。第 1 日是月經的第一天。排卵約在第 14 日，但週期長短會不同。高度是相對水平，不是實測單位。' };

  const ALL = [
    { id: 'male', label: 'Male 男性', title: 'Male reproductive system 男性生殖系統', tags: [
      { id: 'organs', label: 'Organs 器官', picker: true, choose: true, model3d: 'male', views: ['front', 'side'], defaultView: 'front', hint: 'Drag to turn. Click a part. Blue is the one you are on · 拖曳轉動，點選部位，藍色是正在看的一個', items: MALE, prompt: { en: 'Click a part on the male system.', zh: '請點選男性生殖系統的一個部位。' }, draw: function (ctx, w, h, api) { drawMale(ctx, w, h, api.focus, api.view); } },
      { id: 'tubule', label: 'Tubule 精小管', picker: true, hint: 'Click the model, or choose a part · 點選模型或選擇部位', items: TUBULE, draw: function (ctx, w, h, api) { drawTubule(ctx, w, h, api.focus); } }
    ] },
    { id: 'female', label: 'Female 女性', title: 'Female reproductive system 女性生殖系統', tags: [
      { id: 'organs', label: 'Organs 器官', picker: true, choose: true, model3d: 'female', views: ['front', 'side'], defaultView: 'front', hint: 'Drag to turn. Click a part. Blue is the one you are on · 拖曳轉動，點選部位，藍色是正在看的一個', items: FEMALE, prompt: { en: 'Click a part on the female system.', zh: '請點選女性生殖系統的一個部位。' }, draw: function (ctx, w, h, api) { drawFemale(ctx, w, h, api.focus, api.view); } },
      { id: 'inside', label: 'Ovary 卵巢內部', picker: true, hint: 'Click the model, or choose a part · 點選模型或選擇部位', items: OVARY_IN, draw: function (ctx, w, h, api) { drawOvaryIn(ctx, w, h, api.focus); } }
    ] },
    { id: 'gametes', label: 'Gametes 配子', title: 'Gametes 配子', tags: [
      { id: 'sperm', label: 'Sperm 精子', picker: true, hint: 'Click the model, or choose a part · 點選模型或選擇部位', items: SPERM, draw: function (ctx, w, h, api) { drawSperm(ctx, w, h, api.focus); } },
      { id: 'ovum', label: 'Ovum 卵', picker: true, hint: 'Click the model, or choose a part · 點選模型或選擇部位', items: OVUM, draw: function (ctx, w, h, api) { drawOvum(ctx, w, h, api.focus); } }
    ] },
    { id: 'placenta', label: 'Placenta 胎盤', title: 'Placenta 胎盤', tags: [
      { id: 'womb', label: 'Womb 子宮內', picker: true, choose: true, model3d: 'womb', views: ['front', 'side'], defaultView: 'front', items: WOMB_PARTS, prompt: { en: 'Click a part on the womb model.', zh: '請點選子宮模型的一個部位。' }, hint: 'Drag to turn. Click a part. Blue is the one you are on · 拖曳轉動，點選部位，藍色是正在看的一個', draw: function (ctx, w, h, api) { drawWomb(ctx, w, h, api.focus); } },
      { id: 'parts', label: 'Exchange 交換', picker: true, choose: true, model3d: 'exchange', views: ['front', 'side'], defaultView: 'front', hint: 'Drag to turn. Click a part. Blue is the one you are on · 拖曳轉動，點選部位，藍色是正在看的一個', items: PLACENTA_PARTS, prompt: { en: 'Click a part on the exchange model.', zh: '請點選交換模型的一個部位。' }, draw: function (ctx, w, h, api) { drawPlacenta(ctx, w, h, api.focus); } }
    ] },
    { id: 'journey', label: 'Journey 過程', title: 'From the cycle to birth 由週期到分娩', tags: [
      { id: 'menstrual_anim', label: 'Menstrual cycle 月經週期', video: true, duration: 20, steps: STAGES, table: 'cycle', note: CYCLE_NOTE, region: function (t) { return stageFromDay((t || 0) * 28); }, head: 'STAGE · 階段', hint: 'Play or scrub to watch the 28-day uterus & ovary animation · 播放或拖動進度觀看 28 日子宮與卵巢動畫', draw: function (ctx, w, h, api) { drawMenstrualAnim(ctx, w, h, 1 + (api.t || 0) * 27, api.time || 0); } },
      { id: 'ovulation', label: 'Ovulation 排卵', video: true, videoUrl: 'videos/vid_1113.mp4', steps: OVU_PROC, hint: 'Play, scrub, or click a stage below (4× speed, muted) · 播放、拖動或點選下方階段（4倍速靜音）', draw: function () {} },
      { id: 'fert', label: 'Fertilisation & Implantation 受精與著床', video: true, videoUrl: 'videos/vid_1110.mp4', steps: FERT.concat(IMPLANT), hint: 'Play, scrub, or click a stage below · 播放、拖動或點選下方階段', draw: function () {} },
      { id: 'birth', label: 'Birth 分娩', video: true, videoUrl: 'videos/vid_birth.mp4', steps: BIRTH, hint: 'Play, scrub, or click a stage below (2× speed, muted) · 播放、拖動或點選下方階段（2倍速靜音）', draw: function () {} }
    ] },
    { id: 'hormones', label: 'Hormones 激素', title: 'Four hormones 四種激素', tags: [
      { id: 'list', label: 'Hormones', choose: true, table: 'hormones', hormonePick: true, items: HORMONES, prompt: { en: 'Choose one hormone, or click its line.', zh: '請選擇一種激素，或點它的曲線。' }, hint: 'Click a line, or choose a hormone · 點曲線，或選擇激素', draw: function (ctx, w, h, api) { drawCycle(ctx, w, h, { day: null, hormone: api.focus, pick: true }); } }
    ] },
    { id: 'contra', label: 'Contraception 避孕', title: 'Contraception 避孕', tags: [
      { id: 'list', label: 'Methods', choose: true, table: 'contra', items: METHODS, prompt: { en: 'Choose one method.', zh: '請選擇一種方法。' }, hint: 'Please select a method · 請選擇一種方法', draw: function (ctx, w, h, api) { drawContra(ctx, w, h, api.focus); } },
      { id: 'demo', label: 'Demonstration 示範', choose: true, table: 'contra', items: METHODS, prompt: { en: 'Choose a method to watch how it prevents pregnancy inside the body.', zh: '請選擇一種避孕方法，觀看體內如何防止懷孕的動畫示範。' }, hint: '2D human body + internal reproductive system animation · 2D 人體與體內生殖系統動畫示範', draw: function (ctx, w, h, api) { drawContraDemo(ctx, w, h, api.focus, api.time); } }
    ] },
    { id: 'puberty', label: 'Puberty 青春期', title: 'Puberty 青春期', tags: [
      { id: 'who', label: 'Sex', table: 'puberty', items: PUBERTY, views: ['before', 'after'], defaultView: 'before', head: 'SEX · 性別', note: { en: 'Puberty is when the body becomes able to reproduce. After shows the body changes and labels them.', zh: '青春期是身體變得能夠生殖的時期。青春期後顯示身體變化並加上標籤。' }, hint: 'Before is the plain figure. After shows each change · 青春期前是原圖，青春期後顯示各項變化', draw: function (ctx, w, h, api) { drawPuberty(ctx, w, h, api.focus, api.view); } }
    ] },
    { id: 'twins', label: 'Twins 雙胞胎', title: 'Identical vs Fraternal Twins 單卵雙生與異卵雙生', tags: [
      { id: 'compare', label: 'Compare 比較', picker: true, table: 'twins', items: TWINS, head: 'TYPE · 類型', hint: 'Click a twin type to compare origin & differences · 點選雙胞胎類型比較來源與差異', draw: function (ctx, w, h, api) { drawTwins(ctx, w, h, api.focus, api.time); } }
    ] },
    { id: 'adapt', label: 'Placenta 胎盤', title: 'Adaptive features of the placenta 胎盤的適應特徵', tags: [
      { id: 'exchange', label: 'Exchange 交換', choose: true, table: 'placenta', items: ADAPT_EX, prompt: { en: 'Choose one adaptive feature.', zh: '請選擇一項適應特徵。' }, hint: 'Choose a feature. The model shows that adaptation · 選擇一項特徵，模型會顯示該適應', draw: function (ctx, w, h, api) { drawPlacentaAdapt(ctx, w, h, api.focus, api.time, ADAPT_EX); } },
      { id: 'blood', label: 'Bloods 血液', choose: true, table: 'placenta', items: ADAPT_BLOOD, prompt: { en: 'Choose why the bloods stay separate.', zh: '請選擇兩種血分開的原因。' }, hint: 'Choose a reason. The model shows that adaptation · 選擇一個原因，模型會顯示該適應', draw: function (ctx, w, h, api) { drawPlacentaAdapt(ctx, w, h, api.focus, api.time, ADAPT_BLOOD); } },
      { id: 'amnion', label: 'Amnion 羊膜', choose: true, table: 'placenta', items: ADAPT_AMNION, prompt: { en: 'Choose pregnancy or birth.', zh: '請選擇懷孕時或分娩時。' }, hint: 'Choose a time. The model shows that adaptation · 選擇時期，模型會顯示該適應', draw: function (ctx, w, h, api) { drawPlacentaAdapt(ctx, w, h, api.focus, api.time, ADAPT_AMNION); } }
    ] }
  ];

  const PART = window.HUMAN_PART || 'classroom';
  const PART_IDS = {
    structure: ['male', 'female', 'gametes', 'placenta'],
    process: ['journey'],
    classroom: ['hormones', 'contra', 'puberty', 'twins', 'adapt']
  };
  const TOPICS = ALL.filter(topic => (PART_IDS[PART] || PART_IDS.classroom).indexOf(topic.id) >= 0);

  const state = { topic: 0, tag: 0, label: null, panels: { model: true, text: true, table: true }, playT: 0, playing: false, view: 'front' };
  const $ = id => document.getElementById(id);
  const canvas = $('modelCanvas');

  function currentTopic() { return TOPICS[state.topic]; }
  function currentTag() { return currentTopic().tags[state.tag]; }
  function stepIndex() {
    const steps = currentTag().steps;
    if (!steps || !steps.length) return 0;
    const t = state.playT || 0;
    if (steps.every(s => typeof s.t === 'number')) {
      let idx = 0;
      for (let i = 0; i < steps.length; i++) {
        if (t + 1e-6 >= steps[i].t) idx = i;
      }
      return idx;
    }
    return Math.min(steps.length - 1, Math.floor(t * steps.length + 1e-6));
  }
  function activeItem() {
    const tg = currentTag();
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
  function ensureView() {
    const tg = currentTag();
    if (tg.views && tg.views.indexOf(state.view) < 0) state.view = tg.defaultView || tg.views[0];
  }

  function syncLocalVideo() {
    const vid = $('localVideo');
    if (!vid) return false;
    const tg = currentTag();
    const on = !!(tg && tg.videoUrl);
    if (!on) {
      if (!vid.hidden) { vid.pause(); vid.hidden = true; }
      return false;
    }
    if (!vid.dataset.bound) {
      vid.dataset.bound = '1';
      vid.addEventListener('timeupdate', function () {
        if (vid.hidden || !vid.duration || !isFinite(vid.duration)) return;
        const t = clamp(vid.currentTime / vid.duration, 0, 1);
        state.playT = t;
        if ($('scrub')) $('scrub').value = Math.round(t * 1000);
        const curStep = String(stepIndex());
        if (vid.dataset.lastStep !== curStep) {
          vid.dataset.lastStep = curStep;
          renderLabels();
        }
      });
      vid.addEventListener('ended', function () {
        state.playing = false;
        if ($('playBtn')) $('playBtn').textContent = 'Play 播放';
      });
    }
    if (vid.dataset.src !== tg.videoUrl) {
      vid.dataset.src = tg.videoUrl;
      vid.src = tg.videoUrl;
      vid.muted = true;
      vid.playbackRate = 4.0;
      vid.load();
    }
    vid.muted = true;
    vid.playbackRate = tg.id === 'birth' ? 2.0 : tg.id === 'fert' ? 1.25 : 4.0;
    vid.style.objectFit = tg.id === 'fert' ? 'cover' : 'contain';
    vid.style.transform = tg.id === 'fert' ? 'scale(1.22) translateY(-1.5%)' : '';
    vid.hidden = false;
    canvas.hidden = true;
    if ($('organs3d')) $('organs3d').hidden = true;
    if ($('oupModel')) $('oupModel').hidden = true;
    // Only seek when paused or user scrubbed/clicked a step (never fight active playback!)
    if (!state.playing && vid.duration && isFinite(vid.duration)) {
      const targetTime = (state.playT || 0) * vid.duration;
      if (Math.abs(vid.currentTime - targetTime) > 0.25) vid.currentTime = targetTime;
    }
    if (state.playing && vid.paused) vid.play().catch(function () {});
    if (!state.playing && !vid.paused) vid.pause();
    return true;
  }
  function syncExternalModel() {
    if (syncLocalVideo()) return true;
    const frame = $('oupModel');
    if (!frame) return false;
    const tg = currentTag();
    const on = !!(tg && (tg.externalModel || tg.embedUrl));
    const src = (tg && tg.embedUrl) ? tg.embedUrl : '/oup-model/?v=31';
    if (on && frame.getAttribute('src') !== src) {
      frame.setAttribute('src', src);
      if (tg.embedUrl && tg.embedUrl.indexOf('youtube.com/embed') >= 0) {
        frame.onload = function () {
          try {
            frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setPlaybackRate', args: [2] }), '*');
          } catch (err) {}
        };
      }
    }
    if (!on && frame.getAttribute('src')) frame.removeAttribute('src');
    frame.hidden = !on;
    if (on) {
      canvas.hidden = true;
      if ($('organs3d')) $('organs3d').hidden = true;
    }
    if (on && tg.externalModel && frame.contentWindow) {
      const sex = tg.modelSex || (currentTopic().id === 'female' ? 'female' : 'male');
      try {
        frame.contentWindow.postMessage({ type: 'oup-sex', sex: sex, part: state.label || '' }, '*');
        if (state.label) frame.contentWindow.postMessage({ type: 'oup-select', id: state.label }, '*');
      } catch (err) {}
    }
    return on;
  }
  function syncOrgans3d() {
    const host = $('organs3d');
    const api = window.HumanOrgans3D;
    const tg = currentTag();
    const on = !!(host && api && tg && tg.model3d);
    if (host) host.hidden = !on;
    if (on) canvas.hidden = true;
    else if (!syncExternalModel()) canvas.hidden = false;
    if (!on) {
      if (api && api.hide) api.hide();
      return false;
    }
    if (!host.dataset.ready) {
      api.init(host, function (id) {
        const items = currentTag().items || [];
        if (!items.some(item => item.id === id)) return;
        state.label = id;
        renderLabels();
        paint();
      });
      host.dataset.ready = '1';
    }
    const animVal = tg.model3d === 'exchange' ? ((animTime * 0.22) % 1) : (state.playT || 0);
    api.show(tg.model3d, state.label, state.view, animVal);
    return true;
  }
  function paint() {
    if (syncExternalModel()) return;
    if (syncOrgans3d()) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 320;
    if (w < 8 || h < 8) return;
    const bw = Math.floor(w * dpr), bh = Math.floor(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    hots = [];
    anchor = null;
    const tg = currentTag();
    const act = activeItem();
    tg.draw(ctx, w, h, { focus: act && act.id, t: state.playT || 0, time: animTime, step: stepIndex(), view: state.view, item: act });
    finishCallout(ctx, w, h);
    if (panelShown('graph') && $('graphCanvas') && $('graphStage')) {
      const gc = $('graphCanvas'), gs = $('graphStage');
      const gw = gs.clientWidth || 400, gh = gs.clientHeight || 260;
      if (gw > 8 && gh > 8) {
        const gbw = Math.floor(gw * dpr), gbh = Math.floor(gh * dpr);
        if (gc.width !== gbw || gc.height !== gbh) { gc.width = gbw; gc.height = gbh; }
        const gctx = gc.getContext('2d');
        gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        gctx.clearRect(0, 0, gw, gh);
        gctx.lineJoin = 'round'; gctx.lineCap = 'round';
        drawCycle(gctx, gw, gh, { day: 1 + (state.playT || 0) * 27, hormone: null, pick: false });
      }
    }
  }

  function points(list) {
    if (!list || !list.length) return '';
    return '<ul>' + list.map(item => '<li>' + esc(item.en) + '<span class="zh">' + esc(item.zh) + '</span></li>').join('') + '</ul>';
  }
  function section(title, list) {
    if (!list || !list.length) return '';
    return '<h3>' + title + '</h3>' + points(list);
  }
  function noteHtml(note) {
    if (!note) return '';
    return '<div class="note"><p class="lesson">' + esc(note.en) + '</p><p class="zh">' + esc(note.zh) + '</p></div>';
  }
  function cell(en, zh) { return esc(en) + '<span class="zh">' + esc(zh) + '</span>'; }
  function tableFor(tg, act) {
    if (tg.table === 'cycle') {
      const cols = STAGES;
      const rows = [
        ['Ovary 卵巢', ['Corpus luteum breaks down', '黃體退化'], ['Follicle grows', '卵泡發育'], ['Ovum released', '卵排出'], ['Corpus luteum', '黃體']],
        ['FSH', ['Starts to rise', '開始上升'], ['Stimulates the follicle', '刺激卵泡'], ['Small peak with LH', '與 LH 一起有小高峰'], ['Low', '低']],
        ['LH 促黃體激素', ['Low', '低'], ['Rising', '上升'], ['Surge → ovulation', '高峰 → 排卵'], ['Low', '低']],
        ['Oestrogen 雌激素', ['Low', '低'], ['Rising, lining repairs', '上升，內膜修復'], ['Peak just before', '之前達到高峰'], ['Moderate', '中等']],
        ['Progesterone 孕酮', ['Falls', '下降'], ['Low', '低'], ['Low', '低'], ['High, lining stays', '高，內膜維持']],
        ['Lining 內膜', ['Breaks down', '分解'], ['Thickens', '變厚'], ['Thick', '厚'], ['Thick, many vessels', '厚，很多血管']]
      ];
      return '<table class="notes"><thead><tr><th></th>' + cols.map(col => '<th class="' + (act && act.id === col.id ? 'on' : '') + '">' + cell(col.en, col.zh) + '</th>').join('') + '</tr></thead><tbody>'
        + rows.map(row => '<tr><th>' + esc(row[0]) + '</th>' + row.slice(1).map((pair, i) => '<td class="' + (act && act.id === cols[i].id ? 'on' : '') + '">' + cell(pair[0], pair[1]) + '</td>').join('') + '</tr>').join('')
        + '</tbody></table>';
    }
    if (tg.table === 'hormones') {
      return '<table class="notes"><thead><tr><th>Hormone 激素</th><th>Source 來源</th><th>Main effect 主要作用</th></tr></thead><tbody>'
        + HORMONES.map(item => '<tr class="' + (act && act.id === item.id ? 'on' : '') + '"><th>' + cell(item.en, item.zh) + '</th><td>' + cell(item.source[0].en, item.source[0].zh) + '</td><td>' + cell(item.effects[0].en, item.effects[0].zh) + '</td></tr>').join('')
        + '</tbody></table>';
    }
    if (tg.table === 'contra') {
      const cols = [
        ['Ovulation', '排卵'],
        ['Fertilisation', '受精'],
        ['Implantation', '著床'],
        ['Prevent STIs', '預防性傳播感染'],
        ['Hormonal?', '激素？']
      ];
      const rows = [
        ['pill', 'x', '', '', '', 'yes'],
        ['rhythm', '', 'x', '', '', ''],
        ['condom', '', 'x', '', 'yes', ''],
        ['diaphragm', '', 'x', '', 'yes', ''],
        ['mini', '', 'x', '', '', 'yes'],
        ['vas', '', 'x', '', '', ''],
        ['ligation', '', 'x', '', '', ''],
        ['iucd', '', '', 'x', '', ''],
        ['sperm', '', 'x', '', '', '']
      ];
      function mark(kind) {
        if (kind === 'x') return '<span class="mark x">X</span>';
        if (kind === 'yes') return '<span class="mark yes">Yes<span class="zh">是</span></span>';
        return '<span class="mark empty"></span>';
      }
      return '<table class="notes contra-grid"><thead><tr><th>Contraception<span class="zh">避孕</span></th>'
        + cols.map(col => '<th>' + cell(col[0], col[1]) + '</th>').join('') + '</tr></thead><tbody>'
        + rows.map(row => {
          const item = METHODS.find(m => m.id === row[0]);
          const on = act && act.id === row[0];
          return '<tr class="' + (on ? 'on' : '') + '"><th>' + cell(item.en, item.zh) + '</th>'
            + row.slice(1).map(kind => '<td class="' + (kind || 'void') + (on ? ' on' : '') + '">' + mark(kind) + '</td>').join('')
            + '</tr>';
        }).join('')
        + '</tbody></table>';
    }
    if (tg.table === 'placenta') {
      const on = id => act && act.id === id ? ' on' : '';
      function keyed(en, keys) {
        let s = esc(en);
        keys.forEach(k => { s = s.replace(k, '<strong class="key">' + k + '</strong>'); });
        return s;
      }
      if (tg.id === 'blood') {
        return '<table class="notes"><thead><tr><th colspan="1">Maternal blood and the embryo\'s blood are separated<span class="zh">母血和胚胎的血是分開的</span></th></tr></thead><tbody>'
          + '<tr class="' + on('pressure') + '"><td>' + keyed("avoids breakage of the embryo's blood vessels by the high blood pressure of maternal blood.", ['breakage', 'high blood pressure']) + '<span class="zh">避免母血高壓弄破胚胎的血管。</span></td></tr>'
          + '<tr class="' + on('clump') + '"><td>' + keyed('avoids mixing and clumping of blood due to blood group incompatibility', ['mixing and clumping of blood', 'blood group incompatibility']) + '<span class="zh">避免因血型不相容而混合和凝集。</span></td></tr>'
          + '<tr class="' + on('pathogen') + '"><td>' + keyed("prevents the entry of certain pathogens or antibodies from the maternal blood into the embryo's blood.", ['pathogens']) + '<span class="zh">阻止部分病原體或抗體由母血進入胚胎的血。</span></td></tr>'
          + '</tbody></table>';
      }
      if (tg.id === 'amnion') {
        return '<table class="notes"><thead><tr><th></th><th>Amnion and amniotic fluid<span class="zh">羊膜和羊水</span></th></tr></thead><tbody>'
          + '<tr class="' + on('shock') + '"><th>' + cell('During pregnancy', '懷孕時') + '</th><td>' + keyed('Absorb shock and prevent mechanical injury of the embryo', ['mechanical injury']) + '<span class="zh">吸收震盪，防止胚胎受到機械損傷。</span></td></tr>'
          + '<tr class="' + on('lube') + '"><th>' + cell('During birth', '分娩時') + '</th><td>' + keyed('Amniotic fluid lubricates the birth canal', ['lubricates']) + '<span class="zh">羊水潤滑產道。</span></td></tr>'
          + '</tbody></table>';
      }
      return '<table class="notes"><thead><tr><th>Feature 特徵</th><th>Why it matters 作用</th></tr></thead><tbody>'
        + '<tr class="' + on('villi') + '"><th>' + cell('Finger-like embryonic villi', '胚胎的指狀絨毛') + '</th><td>' + keyed('increase the surface area for the exchange of materials.', ['surface area']) + '<span class="zh">增加物質交換的表面面積。</span></td></tr>'
        + '<tr class="' + on('thin') + '"><th>' + cell("Thin walls of the embryo's capillaries and embryonic villi", '胚胎微血管和絨毛的壁薄') + '</th><td>' + keyed('short diffusion distance for fast materials exchange', ['short diffusion distance']) + '<span class="zh">擴散距離短，交換快。</span></td></tr>'
        + '<tr class="' + on('rich') + '"><th>' + cell('Richly supplied by blood vessels', '血管供應豐富') + '</th><td>' + keyed("maintain a steep concentration gradient of materials between the embryo's blood and the maternal blood, so diffusion is efficient.", ['steep concentration gradient of materials']) + '<span class="zh">維持胚胎血和母血之間物質的陡峭濃度梯度，因此擴散有效。</span></td></tr>'
        + '<tr class="' + on('prog') + '"><th>' + cell('Placenta also secretes progesterone', '胎盤亦分泌孕酮') + '</th><td>' + keyed('maintain the thickness of the uterine lining for the development of the embryo.', ['thickness of the uterine lining']) + '<span class="zh">維持子宮內膜的厚度，供胚胎發育。</span></td></tr>'
        + '</tbody></table>';
    }
    if (tg.table === 'twins') {
      return '<table class="notes"><thead><tr><th>Feature 特徵</th><th>Identical 單卵雙生</th><th>Fraternal 異卵雙生</th></tr></thead><tbody>'
        + '<tr><th>Origin 來源</th><td>1 ovum + 1 sperm → 1 zygote splits into 2<span class="zh">1卵+1精子→1合子分裂成2胚胎</span></td><td>2 ova + 2 sperm → 2 separate zygotes<span class="zh">2卵+2精子→2獨立合子</span></td></tr>'
        + '<tr><th>DNA 遺傳成分</th><td>Identical<span class="zh">完全相同</span></td><td>Different (~50% shared)<span class="zh">不相同</span></td></tr>'
        + '<tr><th>Sex 性別</th><td>Always the same<span class="zh">必定相同</span></td><td>Same or different<span class="zh">可相同或不同</span></td></tr>'
        + '<tr><th>Placenta 胎盤</th><td>Usually 1 shared<span class="zh">通常共用1個</span></td><td>2 separate<span class="zh">各有獨立胎盤</span></td></tr>'
        + '<tr><th>Appearance 外貌</th><td>Very similar<span class="zh">非常相似</span></td><td>Different<span class="zh">不相同</span></td></tr>'
        + '</tbody></table>';
    }
    if (tg.table === 'puberty') {
      const rows = [
        ['Hormone 激素', 'Testosterone 睾酮', 'Oestrogen 雌激素'],
        ['Voice 聲線', 'Becomes deeper 變低沉', 'Little change 變化較少'],
        ['Hair 毛髮', 'Face and body 面部和身體', 'Armpits and pubic region 腋下和陰部'],
        ['Body 體型', 'Shoulders and muscle 肩膊和肌肉', 'Breasts and wider hips 乳房，盆骨變寬'],
        ['Gametes 配子', 'Sperm production starts 開始產生精子', 'Ova released, periods start 開始排卵，月經開始']
      ];
      const onM = act && act.id === 'male', onF = act && act.id === 'female';
      return '<table class="notes"><thead><tr><th></th><th class="' + (onM ? 'on' : '') + '">Male 男性</th><th class="' + (onF ? 'on' : '') + '">Female 女性</th></tr></thead><tbody>'
        + rows.map(row => '<tr><th>' + esc(row[0]) + '</th><td class="' + (onM ? 'on' : '') + '">' + esc(row[1]) + '</td><td class="' + (onF ? 'on' : '') + '">' + esc(row[2]) + '</td></tr>').join('')
        + '</tbody></table>';
    }
    return '';
  }

  function renderTopics() {
    const nav = $('topics');
    nav.hidden = TOPICS.length < 2;
    nav.innerHTML = TOPICS.map((topic, i) => '<button type="button" data-topic="' + i + '" aria-pressed="' + (i === state.topic) + '">' + topic.label + '</button>').join('');
  }
  function renderTags() {
    const topic = currentTopic();
    $('modelTitle').textContent = topic.title;
    const show = topic.tags.length > 1;
    $('tags').hidden = !show;
    $('tags').innerHTML = topic.tags.map((tg, i) => '<button type="button" data-tag="' + i + '" aria-pressed="' + (i === state.tag) + '">' + tg.label + '</button>').join('');
  }
  function renderViews() {
    const host = $('views');
    if (!host) return;
    const tg = currentTag();
    const views = tg.views || [];
    host.hidden = views.length < 2;
    if (host.hidden) { host.innerHTML = ''; return; }
    const labels = { side: 'Side 側面', front: 'Front 正面', before: 'Before 青春期前', after: 'After 青春期後' };
    host.innerHTML = views.map(v => '<button type="button" data-view="' + v + '" aria-pressed="' + (state.view === v) + '">' + labels[v] + '</button>').join('');
  }
  function renderLabels() {
    ensureLabel();
    ensureView();
    const tg = currentTag();
    const act = activeItem();
    const video = !!tg.video;
    const items = tg.steps || tg.items || [];
    const showSelect = !!tg.select || !!tg.choose || !!tg.picker;
    const showButtons = !tg.select && !tg.picker && !tg.choose && !tg.steps && items.length > 1 || !!tg.steps;
    const head = $('labelHead');
    if (head) {
      head.hidden = !showButtons;
      head.textContent = tg.head || (tg.steps ? 'STEP · 步驟' : 'LABEL · 標籤');
    }
    $('selection').hidden = !showSelect;
    if ($('videoBar')) $('videoBar').hidden = !video;
    if ($('labels')) $('labels').hidden = !showButtons;
    if ($('hint')) $('hint').textContent = tg.hint || '';
    const chooseLabel = $('chooseLabel');
    if (chooseLabel && chooseLabel.firstChild) {
      chooseLabel.firstChild.nodeValue = tg.picker ? 'Part · 部位 ' : (tg.choose ? 'Select · 選擇 ' : 'Choose · 選擇 ');
    }
    if (showSelect && $('itemSelect')) {
      const sel = $('itemSelect');
      const sig = (tg.choose ? 'choose:' : '') + items.map(item => item.id).join(',');
      if (sel.dataset.sig !== sig) {
        const placeholder = tg.choose ? '<option value="">— Select a part · 選擇部位 —</option>' : '';
        sel.innerHTML = placeholder + items.map(item => '<option value="' + item.id + '">' + esc(item.en) + ' · ' + esc(item.zh) + '</option>').join('');
        sel.dataset.sig = sig;
      }
      sel.value = act ? act.id : '';
    }
    if (showButtons && $('labels')) {
      $('labels').innerHTML = items.map(item => '<button type="button" data-id="' + item.id + '"' + (typeof item.t === 'number' ? ' data-t="' + item.t + '"' : '') + ' aria-pressed="' + (act && item.id === act.id) + '">' + esc(item.en) + ' ' + esc(item.zh) + '</button>').join('');
    }
    renderViews();
    let html = '';
    if (!act) {
      const prompt = tg.prompt || { en: 'Click any part of the model or choose from the menu.', zh: '點選模型上的部位，或從選單選擇。' };
      html = '<h2>Overview <span>總覽</span></h2><p class="lesson">' + esc(prompt.en) + '</p><p class="zh">' + esc(prompt.zh) + '</p>';
    } else if (PART === 'structure') {
      if (tg.steps) {
        html = '<h2>' + esc(act.en) + ' <span>' + esc(act.zh) + '</span></h2>'
          + (act.fn ? '<p class="lesson">' + esc(act.fn) + '</p><p class="zh">' + esc(act.fnZh) + '</p>' : '')
          + points(act.rows) + noteHtml(act.note);
      } else {
        html = '<div class="field-name">Features and functions 特徵和功能</div><h2>' + esc(act.en) + ' <span>' + esc(act.zh) + '</span></h2>'
          + section('Where 位置', act.where) + section('Features 特徵', act.rows) + section('Function 功能', act.fnPoints) + section('Adaptive feature 適應特徵', act.adapt)
          + noteHtml(act.note);
      }
    } else {
      html = '<h2>' + esc(act.en) + ' <span>' + esc(act.zh) + '</span></h2>'
        + (act.fn ? '<p class="lesson">' + esc(act.fn) + '</p><p class="zh">' + esc(act.fnZh) + '</p>' : '')
        + section('Source 來源', act.source) + section('Effects 作用', act.effects)
        + section('How it works 如何運作', act.how) + section('Advantage 優點', act.advantage) + section('Limitation 限制', act.limit)
        + section('Adaptive feature 適應特徵', act.adapt)
        + points(act.rows) + noteHtml(act.note) + noteHtml(tg.note);
    }
    if (currentTopic().id === 'placenta' && tg.id === 'exchange') {
      html += '<div class="vessel-legend">'
        + '<div class="leg-item"><span class="dot" style="background:#dc2626"></span><span>Red: Oxygenated (Umbilical vein) · 紅：含氧血（臍靜脈）</span></div>'
        + '<div class="leg-item"><span class="dot" style="background:#2563eb"></span><span>Blue: Deoxygenated (Umbilical arteries) · 藍：缺氧血（臍動脈）</span></div>'
        + '<div class="leg-item"><span class="dot" style="background:#eab308"></span><span>Gold: O₂ &amp; nutrients → Foetus · 金：氧及養料→胎兒</span></div>'
        + '<div class="leg-item"><span class="dot" style="background:#0ea5e9"></span><span>Cyan: CO₂ &amp; urea → Mother · 青：二氧化碳及尿素→母體</span></div>'
        + '</div>';
    }
    const panel = $('textPanel');
    const sc = panel ? panel.scrollTop : 0;
    const key = state.topic + ':' + state.tag + ':' + (act ? act.id : '') + ':' + state.view;
    const reset = key !== textKey;
    textKey = key;
    if ($('modelLabel')) {
      $('modelLabel').innerHTML = act ? esc(act.en) + '<span class="sub">' + esc(act.zh) + '</span>' : 'Please select<span class="sub">請選擇</span>';
    }
    $('lessonText').innerHTML = html;
    if ($('tableText')) $('tableText').innerHTML = tableFor(tg, act);
    if ($('photoBox') && currentTopic().id === 'contra') {
      const pItem = act || METHODS[0];
      const src = CONTRA_PHOTOS[pItem.id];
      $('photoBox').innerHTML = src
        ? '<div style="font-weight:700;font-size:clamp(13px,1.25vw,17px);color:#203b37;text-align:center;line-height:1.3;">' + esc(pItem.en) + ' <span style="font-weight:600;color:#5b706b;">' + esc(pItem.zh) + '</span></div>'
          + '<img src="' + src + '" alt="' + esc(pItem.en) + '" style="max-width:100%;max-height:calc(100% - 36px);object-fit:contain;border-radius:10px;border:1px solid #d5e0dc;background:#fff;padding:6px;box-sizing:border-box;">'
        : '';
    }
    if (panel) panel.scrollTop = reset ? 0 : sc;
    shownId = act ? act.id : '';
    syncPlay();
    fitPanels();
    requestAnimationFrame(fitPanels);
  }
  function fitPanels() {
    function fitBox(panelId, innerId) {
      const p = $(panelId), inner = $(innerId);
      if (!p || !inner || p.hidden || p.clientHeight < 60) return;
      inner.style.zoom = '';
      if (p.scrollHeight <= p.clientHeight + 1 && p.scrollWidth <= p.clientWidth + 1) return;
      let z = 0.96;
      while (z >= 0.45 && (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)) {
        inner.style.zoom = String(z.toFixed(2));
        z -= 0.04;
      }
    }
    fitBox('textPanel', 'lessonText');
    fitBox('tablePanel', 'tableText');
  }
  window.addEventListener('resize', fitPanels);
  function syncPlay() {
    const btn = $('playBtn');
    if (btn) {
      btn.textContent = state.playing ? 'Pause 暫停' : 'Play 播放';
      btn.setAttribute('aria-pressed', String(!!state.playing));
    }
    if ($('scrub')) $('scrub').value = String(Math.round((state.playT || 0) * 1000));
    const tg = currentTag();
    if (!tg.video || !$('stageCount')) return;
    const items = tg.steps || tg.items || [];
    const act = activeItem();
    const idx = Math.max(0, items.findIndex(item => act && item.id === act.id));
    $('stageCount').textContent = items.length ? ((idx + 1) + ' / ' + items.length) : '';
  }
  function goStep(index) {
    const n = (currentTag().steps || []).length || 1;
    state.playT = clamp((index + 0.001) / n, 0, 0.999);
    state.playing = false;
    renderLabels();
    paint();
  }
  function nudgeStep(dir) {
    const steps = currentTag().steps || [];
    if (steps.length) {
      const i = stepIndex() + dir;
      if (i >= 0 && i < steps.length) { goStep(i); return; }
      if (dir > 0 && state.tag < currentTopic().tags.length - 1) { openAt(state.topic, state.tag + 1); return; }
      if (dir < 0 && state.tag > 0) { openAt(state.topic, state.tag - 1); goStep((currentTag().steps || []).length - 1); return; }
      return;
    }
    if (currentTag().region) {
      state.playT = clamp((state.playT || 0) + dir * (1 / 28), 0, 0.999);
      state.playing = false;
      renderLabels();
      paint();
      return;
    }
    if (PART === 'structure') {
      const items = currentTag().items || [];
      let i = items.findIndex(it => it.id === state.label);
      if (i < 0) i = 0;
      const n = i + dir;
      if (n >= 0 && n < items.length) {
        state.label = items[n].id;
        renderLabels();
        paint();
      }
    }
  }
  function tableAvailable() { return !!(currentTag() && currentTag().table && $('tablePanel')); }
  function photoAvailable() { return !!(currentTopic() && currentTopic().id === 'contra' && $('photoPanel')); }
  function graphAvailable() { return !!(currentTag() && currentTag().id === 'menstrual_anim' && $('graphPanel')); }
  function panelShown(id) {
    if (id === 'table') return tableAvailable() && !!state.panels.table;
    if (id === 'photo') return photoAvailable() && !!state.panels.photo;
    if (id === 'graph') return graphAvailable() && !!state.panels.graph;
    return !!state.panels[id];
  }
  function renderLayout() {
    const showTable = panelShown('table');
    const showPhoto = panelShown('photo');
    const showGraph = panelShown('graph');
    $('modelPanel').hidden = !state.panels.model;
    $('textPanel').hidden = !state.panels.text;
    if ($('tablePanel')) $('tablePanel').hidden = !showTable;
    if ($('photoPanel')) $('photoPanel').hidden = !showPhoto;
    if ($('graphPanel')) $('graphPanel').hidden = !showGraph;
    const tableBtn = document.querySelector('[data-panel="table"]');
    if (tableBtn) tableBtn.hidden = !tableAvailable();
    const photoBtn = document.querySelector('[data-panel="photo"]');
    if (photoBtn) photoBtn.hidden = !photoAvailable();
    const graphBtn = document.querySelector('[data-panel="graph"]');
    if (graphBtn) graphBtn.hidden = !graphAvailable();
    document.querySelectorAll('.toolbar [data-panel]').forEach(btn => btn.setAttribute('aria-pressed', String(!!state.panels[btn.dataset.panel])));
    const n = [state.panels.model, state.panels.text, showTable, showPhoto, showGraph].filter(Boolean).length;
    $('workspace').style.gridTemplateColumns = n <= 1 ? '1fr' : n === 2 ? '1.12fr 0.88fr' : n === 3 ? '1.05fr 0.78fr 0.95fr' : '1fr 0.75fr 0.85fr 0.85fr';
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
    state.view = currentTag().defaultView || 'side';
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
  function scrub(e, hit) {
    const rect = canvas.getBoundingClientRect();
    state.playing = false;
    state.playT = hit.dayAt(e.clientX - rect.left);
    renderLabels();
    paint();
  }
  function useHit(hit, e) {
    if (!hit) return;
    const rect = canvas.getBoundingClientRect();
    if (hit.id === 'plot' && currentTag().hormonePick && hit.nearest) {
      state.label = hit.nearest(e.clientX - rect.left, e.clientY - rect.top);
      renderLabels();
      paint();
      return;
    }
    if (hit.id === 'plot' && hit.dayAt) {
      drag = hit;
      scrub(e, hit);
      return;
    }
    if (typeof hit.t === 'number') {
      state.playT = hit.t;
      state.playing = false;
      renderLabels();
      paint();
      return;
    }
    if (hit.id && (currentTag().items || []).some(item => item.id === hit.id)) {
      state.label = hit.id;
      renderLabels();
      paint();
    }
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
  if ($('labels')) $('labels').addEventListener('click', e => {
    const btn = e.target.closest('[data-id]');
    if (!btn) return;
    state.label = btn.dataset.id;
    if (btn.dataset.t != null) { state.playT = Number(btn.dataset.t); state.playing = false; }
    renderLabels();
    paint();
  });
  if ($('itemSelect')) $('itemSelect').onchange = () => {
    state.label = $('itemSelect').value || null;
    renderLabels();
    paint();
  };
  if ($('views')) $('views').addEventListener('click', e => {
    const btn = e.target.closest('[data-view]');
    if (!btn) return;
    state.view = btn.dataset.view;
    renderLabels();
    paint();
  });
  if ($('playBtn')) $('playBtn').onclick = () => {
    if (!currentTag().video) return;
    if (!state.playing && state.playT >= 0.999) state.playT = 0;
    state.playing = !state.playing;
    syncPlay();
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
    if (hit && hit.id === 'plot' && hit.dayAt && !currentTag().hormonePick) {
      drag = hit;
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      scrub(e, hit);
      return;
    }
    useHit(hit, e);
  });
  canvas.addEventListener('pointermove', e => { if (drag) scrub(e, drag); });
  canvas.addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  window.addEventListener('keydown', e => {
    if (e.target && e.target.matches && e.target.matches('input, select, textarea')) return;
    if (e.key === 'ArrowRight') nudgeStep(1);
    if (e.key === 'ArrowLeft') nudgeStep(-1);
  });
  window.addEventListener('message', e => {
    if (!e.data || e.data.type !== 'oup-part') return;
    if (!currentTag() || !currentTag().externalModel) return;
    const items = currentTag().items || [];
    if (!items.some(item => item.id === e.data.id)) return;
    state.label = e.data.id;
    renderLabels();
  });
  window.addEventListener('resize', paint);

  let lastNow = 0;
  function tick(now) {
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0;
    lastNow = now;
    animTime += dt;
    const tg = currentTag();
    if (state.playing && tg.video && !tg.videoUrl) {
      state.playT = Math.min(1, (state.playT || 0) + dt / (tg.duration || 12));
      if (state.playT >= 1 && PART === 'process' && state.tag < currentTopic().tags.length - 1) {
        state.tag += 1;
        state.playT = 0;
        shownId = '';
        render();
        state.playing = true;
      } else if (state.playT >= 1) state.playing = false;
      syncPlay();
      const act = activeItem();
      const id = act ? act.id : '';
      if (id !== shownId) renderLabels();
    }
    paint();
    requestAnimationFrame(tick);
  }

  render();
  requestAnimationFrame(tick);
})();
