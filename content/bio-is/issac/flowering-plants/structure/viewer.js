(function () {
  'use strict';
  const THREE = window.THREE;
  const BLUE = '#176eaa';
  const $ = id => document.getElementById(id);

  function organ(id, en, zh, placeEn, placeZh, look, fnEn, fnZh) {
    return { id: id, en: en, zh: zh, place: { en: placeEn, zh: placeZh }, appear: [{ en: look[0], zh: look[1] }], fn: fnEn, fnZh: fnZh };
  }
  function esc(s) {
    return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  }

  const INSECT = [
    organ('petal', 'Petal', '花瓣', 'Six large petals spread around the stamens and the carpel.', '六片大花瓣圍著雄蕊和雌蕊。', ['Brightly coloured, and often scented.', '顏色鮮明，常有香味。'], 'The petals attract insects.', '花瓣吸引昆蟲。'),
    organ('guide', 'Nectar guide', '蜜導', 'A line along each petal, from the base toward the tip.', '每片花瓣上有一條線，由基部伸向尖端。', ['A pale line on the petal.', '花瓣上的淺色線。'], 'The line leads an insect in toward the nectary.', '這條線把昆蟲引向蜜腺。'),
    organ('anther', 'Anther', '花藥', 'At the top of a filament, inside the ring of petals.', '在花絲頂端，位於花瓣環內。', ['Brown. Each anther has pollen sacs. The pollen is sticky or spiky, and only a small amount is made.', '褐色。每個花藥有花粉囊。花粉有黏性或有刺，數量較少。'], 'The pollen sacs produce pollen grains. The grains carry the male gametes, and they cling to an insect.', '花粉囊產生花粉粒。花粉粒帶著雄配子，並黏在昆蟲身上。'),
    organ('filament', 'Filament', '花絲', 'It rises from the centre and holds the anther among the petals.', '由花的中央伸出，把花藥承托在花瓣之間。', ['Pale and slender.', '淺色而細。'], 'It supports the anther where a visiting insect brushes against it.', '它支撐花藥，讓來訪的昆蟲碰到花藥。'),
    organ('stigma', 'Stigma', '柱頭', 'At the top of the style, in the centre of the flower.', '在花柱頂端，位於花的中央。', ['A green knob, with a sticky surface.', '綠色的頭，表面有黏性。'], 'It receives pollen grains.', '柱頭接收花粉粒。'),
    organ('style', 'Style', '花柱', 'In the centre, between the stigma and the ovary.', '在中央，連接柱頭和子房。', ['A green column.', '綠色的柱。'], 'It supports the stigma. The pollen tube grows down through it.', '花柱支撐柱頭。花粉管沿花柱向下生長。'),
    organ('stalk', 'Flower stalk', '花柄', 'Below the flower.', '在花的下方。', ['A green stalk.', '綠色的柄。'], 'It attaches the flower to the stem of the plant.', '花柄把花連到植株的莖上。'),
    organ('leaf', 'Leaf', '葉', 'Below the flower. One edge of the blade joins the flower stalk.', '在花的下方。葉片的一邊連在花柄上。', ['A green blade.', '綠色的葉片。'], 'The leaf makes food by photosynthesis.', '葉以光合作用製造養料。'),
    organ('ovary', 'Ovary', '子房', 'At the base of the flower, where the petals and the stalk meet.', '在花的基部，花瓣和花柄相接的地方。', ['A green swelling. The ovules are inside it.', '綠色的膨大處，內有胚珠。'], 'It contains one or more ovules. After fertilisation the ovary becomes the fruit.', '子房內有一顆或多顆胚珠。受精後，子房發育成果實。')
  ];
  const WIND = [
    organ('petal', 'Petal', '花瓣', 'Small, around the ovary. The petals do not enclose the anthers or the stigma.', '細小，圍在子房旁。花瓣不包圍花藥和柱頭。', ['Dull, with no scent and no nectar.', '顏色暗淡，沒有香味，也沒有蜜腺。'], 'A wind-pollinated flower is not pollinated by an insect, so the petals do not attract one.', '風媒花不靠昆蟲傳粉，所以花瓣不用來吸引昆蟲。'),
    organ('guide', 'Nectar guide', '蜜導', 'This flower has no nectar guide.', '這朵花沒有蜜導。', ['No line, and no nectar.', '沒有線，也沒有花蜜。'], 'Nothing leads an insect inward, because the wind carries the pollen.', '沒有東西把昆蟲引向花內，因為花粉由風帶走。'),
    organ('anther', 'Anther', '花藥', 'Hanging outside the flower.', '懸在花的外面。', ['A large amount of pollen. The grains are light and smooth.', '花粉數量很多。花粉輕而光滑。'], 'The anther produces pollen grains, which carry the male gametes. The wind blows the light, smooth grains away.', '花藥產生花粉粒，花粉粒帶著雄配子。風把輕而光滑的花粉吹走。'),
    organ('filament', 'Filament', '花絲', 'It holds the anther out of the flower.', '把花藥伸出花外。', ['Long and thin.', '長而幼。'], 'It supports the anther. The wind shakes the filament, and the pollen falls free.', '花絲支撐花藥。風搖動花絲，花粉就散出。'),
    organ('stigma', 'Stigma', '柱頭', 'Exposed, above the rest of the flower.', '露在花外，高於花的其他部分。', ['Large and feathery.', '大而呈羽毛狀。'], 'It receives pollen grains from the air. The feathery surface gives a larger chance of catching them.', '柱頭接收空氣中的花粉粒。羽毛狀的表面增加接到花粉的機會。'),
    organ('style', 'Style', '花柱', 'It holds the feathery stigma out of the flower.', '把羽毛狀的柱頭托出花外。', ['A long, narrow column.', '細長的柱。'], 'It supports the stigma. The pollen tube grows down through it.', '花柱支撐柱頭。花粉管沿花柱向下生長。'),
    organ('stalk', 'Flower stalk', '花柄', 'Below the flower.', '在花的下方。', ['A green stalk. The wind can shake the whole flower on it.', '綠色的柄。風可以搖動柄上的整朵花。'], 'It attaches the flower to the stem of the plant.', '花柄把花連到植株的莖上。'),
    organ('ovary', 'Ovary', '子房', 'At the base of the flower, below the style.', '在花的基部，花柱的下方。', ['A green swelling. The ovules are inside it.', '綠色的膨大處，內有胚珠。'], 'It contains one or more ovules. After fertilisation the ovary becomes the fruit.', '子房內有一顆或多顆胚珠。受精後，子房發育成果實。')
  ];
  const OVULE = [
    organ('pollen', 'Germinating pollen grain', '萌發中的花粉粒', 'On the stigma.', '在柱頭上。', ['A pollen grain that has started to grow a pollen tube.', '開始長出花粉管的花粉粒。'], 'It grows a pollen tube down the style.', '它長出花粉管，沿花柱向下伸。'),
    organ('stigma', 'Stigma', '柱頭', 'At the top of the style.', '在花柱的頂端。', ['The surface that receives the pollen grains.', '接收花粉粒的表面。'], 'Pollen grains land here and germinate.', '花粉粒落在這裡並萌發。'),
    organ('style', 'Style', '花柱', 'Between the stigma and the ovary.', '在柱頭和子房之間。', ['A column. The pollen tube grows down inside it.', '一條柱。花粉管在柱內向下生長。'], 'It supports the stigma and leads the pollen tube to the ovary.', '它支撐柱頭，並引導花粉管進入子房。'),
    organ('tube', 'Pollen tube', '花粉管', 'From a germinating pollen grain, down the style, and into an ovule.', '由萌發中的花粉粒伸出，沿花柱向下，進入一顆胚珠。', ['A tube. It carries the male gametes.', '一條管。管內有雄配子。'], 'It enters an ovule through the micropyle, so a male gamete can reach the female gamete.', '它經珠孔進入胚珠，讓雄配子到達雌配子。'),
    organ('male', 'Male gamete', '雄配子', 'Inside the pollen tube.', '在花粉管內。', ['A nucleus carried along the pollen tube.', '沿花粉管運送的核。'], 'One male gamete fuses with the female gamete, and a zygote forms.', '一個雄配子與雌配子融合，形成合子。'),
    organ('ovary', 'Ovary', '子房', 'The swollen base of the carpel. The ovules are inside.', '雌蕊膨大的基部。胚珠在裡面。', ['This view is a longitudinal section.', '這個畫面是縱切面。'], 'It contains the ovules. After fertilisation the ovary becomes the fruit.', '子房內有胚珠。受精後，子房發育成果實。'),
    organ('ovule', 'Ovule', '胚珠', 'Inside the ovary.', '在子房內。', ['Each ovule has a small pore, the micropyle, and a female gamete inside.', '每顆胚珠有一個小孔，就是珠孔，裡面有雌配子。'], 'After fertilisation the ovule becomes the seed.', '受精後，胚珠發育為種子。'),
    organ('micropyle', 'Micropyle', '珠孔', 'The pore of an ovule.', '胚珠上的小孔。', ['A small opening where the coats of the ovule do not meet.', '胚珠的被層沒有完全合上的小孔。'], 'The pollen tube enters the ovule here.', '花粉管從這裡進入胚珠。'),
    organ('egg', 'Female gamete (ovum)', '雌配子（卵）', 'Inside the ovule.', '在胚珠內。', ['The round cell in the centre of the ovule.', '胚珠中央的圓形細胞。'], 'A male gamete fuses with it, and a zygote forms. The zygote becomes the embryo.', '一個雄配子與它融合，形成合子。合子發育為胚胎。')
  ];
  const VEG = [
    organ('tuber', 'Stem tuber', '塊莖', 'The swollen end of an underground stem. Potato is the example.', '地下莖末端膨大。例子是馬鈴薯。', ['Eyes on the surface. Each eye is a bud with a scale-leaf scar.', '表面有芽眼。每個芽眼是一個芽和鱗葉痕跡。'], 'The stored food feeds a new aerial shoot. That is vegetative propagation.', '貯存的養料供給新地上莖生長。這是營養繁殖。'),
    organ('bulb', 'Bulb', '鱗莖', 'A short vertical underground stem. Onion is the example.', '短而直立的地下莖。例子是洋蔥。', ['Layers of fleshy scale leaves store the food.', '一層層肉質鱗葉貯存養料。'], 'A bud uses the food in the scale leaves and grows into an aerial shoot.', '芽使用鱗葉裡的養料，長成地上莖。'),
    organ('corm', 'Corm', '球莖', 'A short vertical underground stem with protective scale leaves. Gladiolus is the example.', '短而直立的地下莖，外有保護鱗葉。例子是劍蘭。', ['The stem itself stores the food. The scale leaves are dry and thin.', '莖本身貯存養料。鱗葉乾而薄。'], 'A new corm forms on top of the old one each year.', '每年在舊球莖頂上形成新球莖。'),
    organ('rhizome', 'Rhizome', '根莖', 'An underground stem that grows horizontally. Ginger is the example.', '水平生長的地下莖。例子是薑。', ['Nodes, internodes, and buds along the stem.', '莖上有節、節間和芽。'], 'A bud grows into an aerial shoot. Lateral buds form new rhizomes.', '芽長成地上莖。側芽形成新的根莖。'),
    organ('runner', 'Runner', '匍匐莖', 'A stem that grows along the ground, away from the parent. Strawberry is the example.', '沿地面伸離親本的莖。例子是草莓。', ['A long, thin aerial stem with nodes.', '細長的地上莖，有節。'], 'Roots and a shoot form at a node. The new plant is genetically identical to the parent.', '節上長出根和芽。新植株的遺傳物質與親本相同。')
  ];

  const VIEWS = [
    { id: 'insect', label: 'Insect 蟲媒', title: 'Insect-pollinated flower 蟲媒花', items: INSECT, hint: 'Click a part · it turns blue · the name and description stay with it · 點選部分，該部分變藍，名稱和說明留在旁邊' },
    { id: 'wind', label: 'Wind 風媒', title: 'Wind-pollinated flower 風媒花', items: WIND, hint: 'Click a part · it turns blue · the name and description stay with it · 點選部分，該部分變藍，名稱和說明留在旁邊' },
    { id: 'ovule', label: 'Ovule 胚珠', title: 'Fertilisation 受精', items: OVULE, defaultPart: 'tube', hint: 'Click a part · it turns blue · the name and description stay with it · 點選部分，該部分變藍，名稱和說明留在旁邊', note: { en: 'A longitudinal section of the carpel. The pollen tube grows from the stigma, down the style, and into an ovule through the micropyle.', zh: '雌蕊的縱切面。花粉管從柱頭長出，沿花柱向下，經珠孔進入胚珠。' } },
    { id: 'veg', label: 'Vegetative 營養器官', title: 'Vegetative organs 營養器官', items: VEG, hint: 'Choose an organ from the list · 從例子選一種器官', note: { en: 'These organs grow a new plant without a flower and without a seed. That is vegetative propagation.', zh: '這些器官不開花、不結種子就能長出新植株。這就是營養繁殖。' } }
  ];

  const FLOWER_TABLE = [
    ['petal', 'Petal', '花瓣', 'Large and brightly coloured, often scented. They attract insects.', '大而顏色鮮明，常有香味。花瓣吸引昆蟲。', 'Small and dull, with no scent and no nectar.', '細小而暗淡，沒有香味，也沒有花蜜。'],
    ['guide', 'Nectar guide', '蜜導', 'A pale line on the petal leads an insect toward the nectary.', '花瓣上的淺色線把昆蟲引向蜜腺。', 'None. The wind carries the pollen.', '沒有。花粉由風帶走。'],
    ['anther', 'Anther', '花藥', 'Inside the petals. The pollen is sticky or spiky, and only a small amount is made.', '在花瓣內。花粉有黏性或有刺，數量較少。', 'Hanging outside the flower. The pollen is light and smooth, and a large amount is made.', '懸在花外。花粉輕而光滑，數量很多。'],
    ['filament', 'Filament', '花絲', 'It holds the anther inside the flower, where an insect brushes it.', '把花藥留在花內，讓昆蟲碰到。', 'Long and thin. It holds the anther out, and the wind shakes the pollen free.', '長而幼。把花藥伸出花外，風把花粉搖出。'],
    ['stigma', 'Stigma', '柱頭', 'A sticky knob inside the flower.', '在花內，表面有黏性。', 'Large and feathery, held out of the flower.', '大而呈羽毛狀，露在花外。']
  ];

  const VEG_EXAMPLES = [
    ['tuber', 'Stem tuber', '塊莖', 'Potato', '馬鈴薯'],
    ['bulb', 'Bulb', '鱗莖', 'Onion', '洋蔥'],
    ['corm', 'Corm', '球莖', 'Gladiolus', '劍蘭'],
    ['rhizome', 'Rhizome', '根莖', 'Ginger', '薑'],
    ['runner', 'Runner', '匍匐莖', 'Strawberry', '草莓']
  ];

  const FATE_LINES = [
    { at: 0.16, en: 'Ovary → fruit.', zh: '子房 → 果實。' },
    { at: 0.30, en: 'Ovary wall → fruit wall.', zh: '子房壁 → 果皮。' },
    { at: 0.44, en: 'Ovule → seed.', zh: '胚珠 → 種子。' },
    { at: 0.58, en: 'Female gamete (ovum) → embryo.', zh: '雌配子（卵）→ 胚胎。' },
    { at: 0.72, en: 'Integuments → seed coat.', zh: '珠被 → 種皮。' },
    { at: 0.84, en: 'Sepals, petals, stamens, stigma and style wither and fall off.', zh: '萼片、花瓣、雄蕊、柱頭和花柱凋謝並脫落。' }
  ];

  const state = { view: 0, part: 'petal', open: 1, panels: { model: true, text: true, table: true, examples: true }, fateT: 0, playing: false, speed: 1 };
  let fateShown = -2;
  let scene, camera, renderer, root, groundDisc, raycaster, pointer, clock;
  let partMeshes = {};
  let hoverId = null;
  const HILITE = new THREE.Color(0x0089ca);
  let dragging = false, lastX = 0, lastY = 0, rotY = 0.35, rotX = 0.18, dist = 7;
  let look = new THREE.Vector3(0, 0.7, 0);

  function mat(hex, extra) {
    extra = extra || {};
    return new THREE.MeshStandardMaterial(Object.assign({
      color: hex, roughness: 0.55, metalness: 0.02, side: THREE.DoubleSide
    }, extra));
  }
  function mesh(geo, hex, id, parent) {
    const m = new THREE.Mesh(geo, mat(hex));
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.id = id;
    m.userData.base = hex;
    if (id) {
      if (!partMeshes[id]) partMeshes[id] = [];
      partMeshes[id].push(m);
    }
    (parent || root).add(m);
    return m;
  }
  function cyl(rTop, rBot, h, hex, id, parent) {
    return mesh(new THREE.CylinderGeometry(rTop, rBot, h, 18), hex, id, parent);
  }
  function sph(r, hex, id, parent, segs) {
    return mesh(new THREE.SphereGeometry(r, segs || 24, segs || 18), hex, id, parent);
  }
  function petalGeo(len, wid, cup) {
    const g = new THREE.PlaneGeometry(wid, len, 10, 20);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const t = (y + len / 2) / len;
      const taper = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.7) * 0.92 + 0.08 * (1 - t);
      pos.setX(i, x * taper);
      pos.setZ(i, -Math.sin(t * Math.PI) * cup - t * t * cup * 0.45);
    }
    g.computeVertexNormals();
    return g;
  }
  function leafGeo(len, wid) {
    const g = new THREE.PlaneGeometry(wid, len, 6, 12);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const t = (y + len / 2) / len;
      pos.setX(i, x * Math.sin(Math.PI * t));
      pos.setZ(i, Math.sin(t * Math.PI) * 0.08);
    }
    g.computeVertexNormals();
    return g;
  }

  function tag(obj, id) {
    obj.traverse(ch => {
      if (ch.isMesh) {
        ch.userData.id = id;
        ch.userData.base = '#' + ch.material.color.getHexString();
        if (!partMeshes[id]) partMeshes[id] = [];
        partMeshes[id].push(ch);
      }
    });
  }

  function clearRoot() {
    partMeshes = {};
    while (root.children.length) {
      const ch = root.children[0];
      root.remove(ch);
      ch.traverse(n => {
        if (n.geometry) n.geometry.dispose();
        if (n.material) n.material.dispose();
      });
    }
  }

  function petalZ(t) {
    return Math.sin(t * Math.PI) * 0.18 - t * t * 0.1;
  }
  function lilyPetalGeo(len, wid) {
    const g = new THREE.PlaneGeometry(wid, len, 14, 32);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let t = (y + len / 2) / len;
      if (t > 0.9) {
        const u = (t - 0.9) / 0.1;
        y = -len / 2 + len * (0.9 + u * 0.08);
        x *= 1 - u * 0.85;
        t = 0.9 + u * 0.05;
      }
      const belly = Math.sin(Math.PI * Math.pow(t, 0.6));
      const taper = 0.22 + 0.78 * belly;
      pos.setX(i, x * taper);
      pos.setY(i, y);
      pos.setZ(i, petalZ(t));
    }
    g.computeVertexNormals();
    return g;
  }
  function lilyGuideGeo(len) {
    const y0 = -len / 2 + len * 0.12;
    const y1 = -len / 2 + len * 0.88;
    const g = new THREE.PlaneGeometry(0.16, y1 - y0, 1, 32);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) + (y0 + y1) / 2;
      const t = Math.max(0, Math.min(1, (y + len / 2) / len));
      pos.setY(i, y);
      pos.setZ(i, petalZ(t) - 0.07);
    }
    g.computeVertexNormals();
    return g;
  }
  function claspingLeaf(len, wid) {
    const g = new THREE.PlaneGeometry(len, wid, 18, 10);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x0 = pos.getX(i);
      const y0 = pos.getY(i);
      const t = (x0 + len / 2) / len;
      const ny = y0 / (wid / 2);
      const belly = Math.sin(Math.PI * Math.pow(t, 0.72));
      const spread = 0.22 + 0.78 * belly;
      pos.setX(i, t * len);
      pos.setY(i, ny * (wid * 0.5) * spread + t * t * len * 0.32);
      pos.setZ(i, -ny * ny * t * 0.08);
    }
    g.computeVertexNormals();
    return g;
  }

  function placeLeaf(len, wid, y, ang) {
    const leaf = mesh(claspingLeaf(len, wid), 0x3c9a48, 'leaf');
    leaf.castShadow = true;
    leaf.receiveShadow = false;
    leaf.position.set(Math.cos(ang) * 0.01, y, Math.sin(ang) * 0.01);
    leaf.rotation.y = -ang;
    const rib = cyl(0.012, 0.018, len * 0.92, 0x2d7a3c, 'leaf', leaf);
    rib.rotation.z = -Math.PI / 2;
    rib.position.set(len * 0.48, len * 0.16, 0.02);
    rib.castShadow = false;
    return leaf;
  }

  function buildInsect() {
    look.set(0, 0.95, 0);
    dist = 6.6;
    rotY = 0.55;
    rotX = 0.22;
    const stalk = cyl(0.07, 0.09, 2.5, 0x3f8f4a, 'stalk');
    stalk.position.y = -0.85;
    placeLeaf(1.55, 0.72, -0.42, 0.35);
    placeLeaf(1.35, 0.64, -1.12, Math.PI + 0.25);

    const ovary = sph(0.26, 0x6fbf5a, 'ovary');
    ovary.position.y = 0.42;
    ovary.scale.set(1.05, 0.72, 1.05);
    for (let i = 0; i < 3; i++) {
      const rib = sph(0.12, 0x5aaa48, 'ovary');
      const a = (i / 3) * Math.PI * 2;
      rib.position.set(Math.cos(a) * 0.14, 0.4, Math.sin(a) * 0.14);
      rib.scale.set(0.7, 1.3, 0.7);
    }
    const style = cyl(0.04, 0.05, 1.15, 0x4ea35a, 'style');
    style.position.y = 1.12;
    const stigma = sph(0.1, 0x3d8f48, 'stigma');
    stigma.position.y = 1.72;
    stigma.scale.set(1.2, 0.55, 1.2);
    for (let i = 0; i < 3; i++) {
      const lobe = sph(0.07, 0x2f7a3e, 'stigma');
      const a = (i / 3) * Math.PI * 2;
      lobe.position.set(Math.cos(a) * 0.08, 1.78, Math.sin(a) * 0.08);
      lobe.scale.set(1.1, 0.55, 0.8);
    }

    const petals = new THREE.Group();
    petals.name = 'petals';
    root.add(petals);
    for (let i = 0; i < 6; i++) {
      const outer = i % 2 === 0;
      const g = new THREE.Group();
      const len = outer ? 2.7 : 2.45;
      const p = mesh(lilyPetalGeo(len, outer ? 1.2 : 1.0), outer ? 0xd45684 : 0xe888a4, 'petal', g);
      p.castShadow = false;
      p.receiveShadow = false;
      p.material.roughness = 0.55;
      p.position.y = len / 2;
      const line = mesh(lilyGuideGeo(len), 0xfffdfb, 'guide', g);
      line.position.y = len / 2;
      line.castShadow = false;
      line.receiveShadow = false;
      line.userData.glow = 0xfffdfb;
      line.renderOrder = 2;
      line.material.polygonOffset = true;
      line.material.polygonOffsetFactor = -2;
      line.material.polygonOffsetUnits = -2;
      g.rotation.order = 'YXZ';
      g.rotation.y = (i / 6) * Math.PI * 2;
      g.userData.baseTilt = outer ? 1.18 : 0.92;
      petals.add(g);
    }

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const c = Math.cos(a);
      const s = Math.sin(a);
      tube(
        [[c * 0.1, 0.62, s * 0.1], [c * 0.28, 1.2, s * 0.28], [c * 0.46, 1.62, s * 0.46]],
        0.02, 0xf3e6c4, 'filament'
      );
      const an = sph(0.06, 0xc47a3a, 'anther');
      an.scale.set(0.62, 2.5, 0.62);
      an.position.set(c * 0.5, 1.82, s * 0.5);
      aimUp(an, new THREE.Vector3(c * 0.16, 0.22, s * 0.16));
    }
    applyOpen(state.open);
  }

  function aimUp(obj, dir) {
    obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  }
  function tube(points, radius, hex, id) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    return mesh(new THREE.TubeGeometry(curve, 24, radius, 8, false), hex, id);
  }
  function feather(from, to) {
    const a = new THREE.Vector3(from[0], from[1], from[2]);
    const b = new THREE.Vector3(to[0], to[1], to[2]);
    const dir = new THREE.Vector3().subVectors(b, a);
    const shaft = cyl(0.032, 0.014, dir.length(), 0xe2b143, 'stigma');
    shaft.position.copy(a).add(b).multiplyScalar(0.5);
    aimUp(shaft, dir);
    const axis = dir.clone().normalize();
    const lat = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 0, 1));
    if (lat.lengthSq() < 0.01) lat.crossVectors(axis, new THREE.Vector3(0, 1, 0));
    lat.normalize();
    for (let i = 1; i <= 9; i++) {
      const t = i / 10;
      const p = a.clone().lerp(b, t);
      const reach = 0.1 + t * 0.16;
      [-1, 1].forEach(s => {
        const tip = p.clone().addScaledVector(axis, 0.03).addScaledVector(lat, s * reach).add(new THREE.Vector3(0, 0.025, s * 0.015));
        const bdir = tip.clone().sub(p);
        const br = cyl(0.012, 0.005, bdir.length(), 0xf2c14a, 'stigma');
        br.position.copy(p).add(tip).multiplyScalar(0.5);
        aimUp(br, bdir);
      });
    }
  }
  function hangAnther(top, height) {
    const r = 0.14;
    const body = cyl(r * 0.85, r * 0.95, height, 0xf0c14a, 'anther');
    body.position.set(top[0], top[1] - height / 2, top[2]);
    const cap = sph(r, 0xf6d36a, 'anther');
    cap.scale.set(1, 0.65, 1);
    cap.position.set(top[0], top[1], top[2]);
    const foot = sph(r * 0.82, 0xe2b143, 'anther');
    foot.position.set(top[0], top[1] - height, top[2]);
    return [top[0], top[1] - height, top[2]];
  }

  function bractGeo() {
    const ny = 42;
    const na = 36;
    const y0 = -1.22;
    const y1 = 1.78;
    const gap = 1.15;
    const open = 0.9;
    const a0 = open + gap;
    const a1 = open - gap + Math.PI * 2;
    const wall = 0.055;
    function rad(t) {
      const belly = Math.sin(Math.PI * Math.pow(Math.min(t, 0.999), 0.5));
      const point = Math.pow(1 - t, 0.55);
      return Math.max(0.04, 0.58 * belly * (0.18 + 0.82 * point));
    }
    const cols = na + 1;
    const rows = ny + 1;
    const pos = [];
    for (let layer = 0; layer < 2; layer++) {
      for (let iy = 0; iy < rows; iy++) {
        const t = iy / ny;
        const y = y0 + (y1 - y0) * t;
        const r = Math.max(0.02, rad(t) - layer * wall);
        for (let ia = 0; ia < cols; ia++) {
          const a = a0 + (a1 - a0) * (ia / na);
          pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
        }
      }
    }
    const idx = [];
    const skin = rows * cols;
    function quad(a, b, c, d) {
      idx.push(a, b, c, c, b, d);
    }
    for (let layer = 0; layer < 2; layer++) {
      const base = layer * skin;
      for (let iy = 0; iy < ny; iy++) {
        for (let ia = 0; ia < na; ia++) {
          const i = base + iy * cols + ia;
          if (layer === 0) quad(i, i + 1, i + cols, i + cols + 1);
          else quad(i, i + cols, i + 1, i + cols + 1);
        }
      }
    }
    for (let iy = 0; iy < ny; iy++) {
      const o = iy * cols;
      quad(o, o + cols, skin + o, skin + o + cols);
      const e = o + na;
      quad(e, skin + e, e + cols, skin + e + cols);
    }
    for (let ia = 0; ia < na; ia++) {
      quad(ia, skin + ia, ia + 1, skin + ia + 1);
      const o = ny * cols + ia;
      quad(o, o + 1, skin + o, skin + o + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function buildWind() {
    look.set(0.15, 0.15, 0);
    dist = 5.8;
    rotY = 0.15;
    rotX = 0.12;
    const bract = mesh(bractGeo(), 0x5aaa48, null);
    bract.raycast = function () {};
    const vein = tube([[-0.12, -1.05, 0.02], [-0.42, -0.15, 0.02], [-0.38, 0.7, 0.02], [-0.08, 1.45, 0.02]], 0.018, 0x3d8a38, null);
    vein.raycast = function () {};

    const stalk = cyl(0.08, 0.1, 0.5, 0x3d7a32, 'stalk');
    stalk.position.set(0, -1.46, 0);
    const ovary = sph(0.18, 0x3f8f46, 'ovary');
    ovary.scale.set(0.85, 1.15, 0.85);
    ovary.position.set(0.02, -0.88, 0.06);
    tube([[0.02, -0.7, 0.06], [-0.08, -0.05, 0.04], [-0.28, 0.4, 0.02]], 0.036, 0x6aaa55, 'style');

    const p1 = mesh(petalGeo(0.3, 0.14, 0.04), 0xcfc6b4, 'petal');
    p1.position.set(0.22, -0.78, 0.22);
    p1.rotation.z = -0.8;
    const p2 = mesh(petalGeo(0.24, 0.12, 0.03), 0xc8c0ae, 'petal');
    p2.position.set(0.05, -0.8, -0.12);
    p2.rotation.z = 0.5;

    feather([-0.42, 0.48, 0.08], [-1.2, 0.95, 0.28]);
    feather([-0.4, 0.38, 0.0], [-1.1, 0.22, -0.22]);
    feather([-0.38, 0.42, 0.12], [-0.95, 0.7, 0.48]);

    tube([[0.08, 1.05, 0.12], [0.32, 1.16, 0.28], [0.58, 1.08, 0.38]], 0.02, 0xe6d48a, 'filament');
    hangAnther([0.58, 1.06, 0.4], 0.58);
    tube([[0.06, 0.32, 0.1], [0.32, 0.12, 0.28], [0.62, 0.18, 0.42]], 0.018, 0xe6d48a, 'filament');
    const shed = hangAnther([0.64, 0.16, 0.42], 0.5);
    [[0.04, -0.12, 0.04], [0.12, -0.22, -0.02], [0.0, -0.3, 0.06], [0.14, -0.4, 0.02], [0.02, -0.48, -0.04], [0.1, -0.56, 0.04]].forEach((d, i) => {
      const g = sph(0.038 + (i % 2) * 0.008, 0x6b4a2a, 'anther');
      g.position.set(shed[0] + d[0], shed[1] + d[1], shed[2] + d[2]);
    });
  }

  function sheet(shape, hex, id, z) {
    const m = mesh(new THREE.ShapeGeometry(shape, 24), hex, id);
    m.position.z = z || 0;
    m.castShadow = false;
    m.receiveShadow = false;
    return m;
  }
  function quiet(m) {
    m.raycast = function () {};
    m.castShadow = false;
    m.receiveShadow = false;
    return m;
  }
  function ovuleRing(x, y, r, turn) {
    const ring = mesh(new THREE.TorusGeometry(r, r * 0.34, 10, 28, Math.PI * 1.45), 0xf0a040, 'ovule');
    ring.position.set(x, y, 0.2);
    ring.rotation.z = turn;
    ring.castShadow = false;
    ring.receiveShadow = false;
    mark(ring, 'coat');
    const seed = sph(r * 0.92, 0xf4e2bc, 'ovule');
    seed.position.set(x, y, 0.16);
    seed.material.transparent = true;
    seed.material.opacity = 0;
    seed.visible = false;
    seed.castShadow = false;
    mark(seed, 'seed');
    const egg = sph(r * 0.42, 0xfffdf8, 'egg');
    egg.position.set(x, y, 0.24);
    egg.castShadow = false;
    egg.receiveShadow = false;
    mark(egg, 'embryo');
    return ring;
  }
  function mark(m, role) {
    if (!m) return m;
    m.userData.role = role;
    if (m.material && role === 'wither') m.material.transparent = true;
    return m;
  }
  function rememberFate() {
    root.traverse(m => {
      if (!m.isMesh || !m.userData.role || !m.material || !m.material.color) return;
      m.userData.home = {
        p: m.position.clone(),
        s: m.scale.clone(),
        c: m.material.color.getHex()
      };
    });
  }
  function ramp(t, a, b) {
    if (t <= a) return 0;
    if (t >= b) return 1;
    const u = (t - a) / (b - a);
    return u * u * (3 - 2 * u);
  }
  const fateA = new THREE.Color();
  const fateB = new THREE.Color();
  function applyFate(t) {
    const wilt = ramp(t, 0.78, 1);
    const fruitU = ramp(t, 0.16, 0.4);
    const wallU = ramp(t, 0.3, 0.52);
    const seedU = ramp(t, 0.44, 0.66);
    const embryoU = ramp(t, 0.58, 0.78);
    const coatU = ramp(t, 0.7, 0.88);
    root.traverse(m => {
      const h = m.userData.home;
      if (!m.isMesh || !h) return;
      const role = m.userData.role;
      m.position.copy(h.p);
      m.scale.copy(h.s);
      m.visible = true;
      if (role === 'wither') {
        m.position.y -= 1.45 * wilt;
        m.position.x -= 0.35 * wilt;
        m.scale.multiplyScalar(Math.max(0.04, 1 - 0.94 * wilt));
        m.material.color.copy(fateA.setHex(h.c)).lerp(fateB.setHex(0x8a7048), wilt);
        m.material.opacity = 1 - wilt;
        m.visible = wilt < 0.98;
      } else if (role === 'wall') {
        m.material.color.copy(fateA.setHex(h.c)).lerp(fateB.setHex(0xc44838), wallU);
        m.scale.multiplyScalar(1 + 0.16 * wallU);
      } else if (role === 'fruit') {
        const k = 0.2 + 0.8 * fruitU;
        m.scale.set(h.s.x * k, h.s.y * k, h.s.z);
        m.material.opacity = 0.48 * fruitU;
        m.visible = fruitU > 0.03;
      } else if (role === 'seed') {
        m.scale.multiplyScalar(0.2 + 0.8 * seedU);
        m.material.opacity = seedU;
        m.visible = seedU > 0.04;
      } else if (role === 'coat') {
        m.material.color.copy(fateA.setHex(h.c)).lerp(fateB.setHex(0xc4a46a), coatU);
      } else if (role === 'embryo') {
        m.material.color.copy(fateA.setHex(h.c)).lerp(fateB.setHex(0x3f8f4a), embryoU);
        m.scale.multiplyScalar(1 + 0.85 * embryoU);
      } else m.material.color.setHex(h.c);
    });
  }
  function fateIndex(t) {
    let n = -1;
    FATE_LINES.forEach((line, i) => { if (t + 0.001 >= line.at) n = i; });
    return n;
  }

  function buildOvule() {
    look.set(0.05, 0.55, 0);
    dist = 6.6;
    rotY = 0.04;
    rotX = 0.04;

    const sepal = new THREE.Shape();
    sepal.moveTo(-1.2, 0.12);
    sepal.bezierCurveTo(-1.55, 0.78, -2.15, 0.82, -2.32, 0.28);
    sepal.bezierCurveTo(-2.48, -0.05, -2.1, -0.42, -1.72, -0.38);
    sepal.bezierCurveTo(-1.95, 0.02, -1.62, 0.28, -1.42, 0.02);
    sepal.bezierCurveTo(-1.62, -0.18, -1.38, -0.48, -1.12, -0.16);
    sepal.lineTo(-1.2, 0.12);
    mark(quiet(sheet(sepal, 0x6fce62, null, 0)), 'wither');
    const peg = quiet(cyl(0.06, 0.07, 0.7, 0x3d9a45, null));
    peg.rotation.z = Math.PI / 2;
    peg.position.set(-2.15, -0.02, 0);
    mark(peg, 'wither');
    [[-1.15, 1.35, 0.9], [1.45, 1.55, -0.7]].forEach(p => {
      const petal = mesh(petalGeo(0.72, 0.26, 0.06), 0xe888a4, null);
      petal.position.set(p[0], p[1], -0.12);
      petal.rotation.z = p[2];
      mark(petal, 'wither');
    });
    const stamen = cyl(0.018, 0.02, 0.42, 0xf3e6c4, null);
    stamen.position.set(1.2, 1.72, -0.08);
    stamen.rotation.z = -0.4;
    mark(stamen, 'wither');
    const antherBit = sph(0.07, 0xc47a3a, null);
    antherBit.position.set(1.32, 1.92, -0.06);
    mark(antherBit, 'wither');

    const wall = tube(
      [[0.85, 0.32, 0.05], [0.1, 0.5, 0.05], [-0.75, 0.28, 0.05], [-1.4, -0.08, 0.05], [-1.2, -0.58, 0.05], [-0.35, -0.92, 0.05], [0.55, -0.62, 0.05], [1.15, -0.12, 0.05], [1.05, 0.28, 0.05]],
      0.18, 0xf6d453, 'ovary'
    );
    wall.castShadow = false;
    wall.receiveShadow = false;
    mark(wall, 'wall');
    const fruit = sph(1.05, 0xe25b4a, null);
    fruit.position.set(-0.05, -0.2, -0.08);
    fruit.scale.set(1.35, 0.95, 0.28);
    fruit.material.transparent = true;
    fruit.material.opacity = 0;
    fruit.material.depthWrite = false;
    fruit.visible = false;
    mark(fruit, 'fruit');
    const style = new THREE.Shape();
    style.moveTo(0.78, 0.08);
    style.lineTo(1.22, -0.02);
    style.bezierCurveTo(1.72, 0.55, 1.55, 1.35, 0.88, 1.95);
    style.lineTo(0.52, 2.08);
    style.lineTo(0.26, 2.0);
    style.bezierCurveTo(0.62, 1.4, 0.95, 0.7, 0.78, 0.08);
    mark(sheet(style, 0xf8dc62, 'style', 0.05), 'wither');

    const cap = new THREE.Shape();
    cap.moveTo(0.2, 1.98);
    cap.bezierCurveTo(0.08, 2.2, 0.18, 2.52, 0.42, 2.56);
    cap.bezierCurveTo(0.66, 2.58, 0.78, 2.32, 0.72, 2.08);
    cap.bezierCurveTo(0.62, 1.94, 0.4, 1.9, 0.2, 1.98);
    mark(sheet(cap, 0xf0a0b4, 'stigma', 0.06), 'wither');

    [[0.3, 2.48], [0.42, 2.58], [0.54, 2.54], [0.64, 2.42]].forEach((p, i) => {
      const grain = sph(0.055, 0xee8aaa, 'pollen');
      grain.position.set(p[0], p[1], 0.1);
      grain.scale.set(0.7, 1.35, 0.7);
      grain.castShadow = false;
      if (i === 0) grain.rotation.z = 0.4;
      mark(grain, 'wither');
    });

    mark(tube([[0.34, 2.46, 0.12], [0.48, 1.85, 0.12], [0.78, 1.15, 0.12]], 0.03, 0xf48fb8, 'tube'), 'wither');
    mark(tube([[0.58, 2.5, 0.12], [0.78, 1.7, 0.12], [1.05, 1.05, 0.12]], 0.028, 0xf48fb8, 'tube'), 'wither');
    mark(tube(
      [[0.46, 2.52, 0.13], [0.62, 1.95, 0.13], [1.02, 1.2, 0.13], [1.18, 0.5, 0.13], [0.72, -0.02, 0.13], [0.18, -0.22, 0.13], [0.02, -0.12, 0.13]],
      0.038, 0xf48fb8, 'tube'
    ), 'wither');
    const male = sph(0.07, 0xffe08a, 'male');
    male.position.set(1.05, 0.72, 0.2);
    male.castShadow = false;
    mark(male, 'wither');

    ovuleRing(-0.42, -0.4, 0.22, 1.15);
    ovuleRing(0.08, -0.1, 0.16, 2.4);
    ovuleRing(0.5, 0.14, 0.11, 2.7);
    const micro = mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 14, Math.PI * 1.1), 0xd4883a, 'micropyle');
    micro.position.set(-0.22, -0.24, 0.28);
    micro.rotation.z = 0.55;
    micro.castShadow = false;
    micro.receiveShadow = false;
    rememberFate();
  }

  function buildVeg() {
    look.set(0, 0.2, 0);
    dist = 8.5;
    rotY = 0.55;
    rotX = 0.25;
    const id = state.part;
    if (id === 'bulb') {
      for (let i = 0; i < 5; i++) {
        const layer = mesh(new THREE.SphereGeometry(0.55 + i * 0.16, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.72), i % 2 ? 0xf3e1b8 : 0xe8c98a, 'bulb');
        layer.position.y = -0.15;
      }
      const stem = cyl(0.08, 0.12, 0.35, 0x8fce7a, 'bulb');
      stem.position.y = -0.55;
      const shoot = cyl(0.05, 0.08, 1.4, 0x3f8f4a, 'bulb');
      shoot.position.y = 0.85;
      const leaf = mesh(leafGeo(1.6, 0.35), 0x2f7a3e, 'bulb');
      leaf.position.set(0.2, 1.35, 0);
      for (let i = 0; i < 8; i++) {
        const r = cyl(0.02, 0.03, 0.7, 0xc4a46a, 'bulb');
        r.position.set(Math.cos(i) * 0.35, -0.95, Math.sin(i) * 0.35);
        r.rotation.z = Math.cos(i) * 0.7;
        r.rotation.x = Math.sin(i) * 0.7;
      }
    } else if (id === 'corm') {
      const body = sph(0.85, 0xc4a46a, 'corm');
      body.scale.set(1.15, 0.7, 1.15);
      body.position.y = 0.05;
      for (let i = 0; i < 6; i++) {
        const sc = mesh(petalGeo(0.7, 0.45, 0.05), 0x8a7048, 'corm');
        sc.position.y = -0.05;
        sc.rotation.y = i;
        sc.rotation.x = 1.1;
      }
      const shoot = cyl(0.06, 0.1, 1.3, 0x3f8f4a, 'corm');
      shoot.position.y = 0.95;
      const bud = sph(0.12, 0x8fce7a, 'corm');
      bud.position.y = 0.55;
    } else if (id === 'rhizome') {
      const stem = sph(0.32, 0xd2b48c, 'rhizome');
      stem.scale.set(4.2, 1, 1.1);
      stem.rotation.z = 1.2;
      stem.position.set(0.1, -0.15, 0);
      for (let i = -1; i <= 1; i++) {
        const node = sph(0.32, 0xc4a46a, 'rhizome');
        node.position.set(i * 0.85, -0.15 + i * 0.12, 0);
        const shoot = cyl(0.05, 0.07, 1.1, 0x3f8f4a, 'rhizome');
        shoot.position.set(i * 0.85, 0.55, 0);
        const leaf = mesh(leafGeo(1.1, 0.4), 0x2f7a3e, 'rhizome');
        leaf.position.set(i * 0.85 + 0.25, 1.05, 0);
        leaf.rotation.z = -0.6;
      }
    } else if (id === 'runner') {
      const parent = cyl(0.07, 0.09, 1.6, 0x3f8f4a, 'runner');
      parent.position.set(-1.6, 0.4, 0);
      const pLeaf = mesh(leafGeo(1.2, 0.5), 0x2f7a3e, 'runner');
      pLeaf.position.set(-1.35, 0.95, 0);
      const run = sph(0.07, 0x6fbf5a, 'runner');
      run.scale.set(22, 1, 1);
      run.rotation.z = 1.52;
      run.position.set(0.05, -0.35, 0);
      const child = cyl(0.06, 0.08, 1.2, 0x3f8f4a, 'runner');
      child.position.set(1.7, 0.25, 0);
      const cLeaf = mesh(leafGeo(1.0, 0.42), 0x4ea35a, 'runner');
      cLeaf.position.set(1.95, 0.75, 0);
      for (let i = 0; i < 5; i++) {
        const r = cyl(0.015, 0.02, 0.45, 0xc4a46a, 'runner');
        r.position.set(1.7 + Math.cos(i) * 0.12, -0.45, Math.sin(i) * 0.12);
        r.rotation.x = 0.9;
      }
    } else {
      const body = sph(0.95, 0xe8c98a, 'tuber');
      body.scale.set(1.35, 0.95, 1.1);
      for (let i = 0; i < 7; i++) {
        const eye = sph(0.08, 0x8fce7a, 'tuber');
        const a = i * 0.9;
        eye.position.set(Math.cos(a) * 0.85, (i % 3 - 1) * 0.35, Math.sin(a) * 0.55);
      }
      const shoot = cyl(0.06, 0.09, 1.35, 0x3f8f4a, 'tuber');
      shoot.position.set(0.15, 1.15, 0.2);
      const leaf = mesh(leafGeo(1.3, 0.45), 0x2f7a3e, 'tuber');
      leaf.position.set(0.45, 1.7, 0.2);
      for (let i = 0; i < 6; i++) {
        const r = cyl(0.02, 0.03, 0.55, 0xc4a46a, 'tuber');
        r.position.set(Math.cos(i) * 0.4, -0.85, Math.sin(i) * 0.3);
        r.rotation.z = Math.cos(i) * 0.8;
      }
    }
  }

  function applyOpen(t) {
    const petals = root.getObjectByName('petals');
    if (!petals) return;
    petals.children.forEach(g => {
      g.rotation.x = (g.userData.baseTilt || 0.85) * (0.2 + 0.8 * t);
    });
  }

  function build() {
    clearRoot();
    const v = VIEWS[state.view];
    if (groundDisc) groundDisc.visible = v.id !== 'ovule';
    if (v.id === 'insect') buildInsect();
    else if (v.id === 'wind') buildWind();
    else if (v.id === 'ovule') buildOvule();
    else buildVeg();
    paintPart();
  }

  function paintPart() {
    const on = viewId() === 'veg' ? null : (hoverId || state.part);
    Object.keys(partMeshes).forEach(id => {
      partMeshes[id].forEach(m => {
        if (!m.material || !m.material.color) return;
        const selected = id === on;
        if (selected) {
          if (!m.userData.baseColor) m.userData.baseColor = new THREE.Color(m.userData.base);
          m.material.color.copy(m.userData.baseColor).lerp(HILITE, 0.9);
          if (m.material.emissive) {
            m.material.emissive.setHex(0x064467);
            m.material.emissiveIntensity = 0.15;
          }
          if (!m.userData.outline) {
            const edge = new THREE.LineSegments(
              new THREE.EdgesGeometry(m.geometry, 38),
              new THREE.LineBasicMaterial({ color: 0x0571b1, transparent: true, opacity: 0.9 })
            );
            edge.raycast = function () {};
            m.add(edge);
            m.userData.outline = edge;
          }
          m.userData.outline.visible = true;
        } else {
          if (m.userData.baseColor) m.material.color.copy(m.userData.baseColor);
          else m.material.color.set(m.userData.base);
          if (m.material.emissive) {
            if (m.userData.glow) {
              m.material.emissive.setHex(m.userData.glow);
              m.material.emissiveIntensity = 0.85;
            } else {
              m.material.emissive.setHex(0x000000);
              m.material.emissiveIntensity = 0;
            }
          }
          if (m.userData.outline) m.userData.outline.visible = false;
        }
      });
    });
    if (viewId() === 'ovule' && state.fateT > 0) applyFate(state.fateT);
  }

  function currentItems() { return VIEWS[state.view].items; }
  function currentPart() {
    return currentItems().find(p => p.id === state.part) || currentItems()[0];
  }

  function viewId() { return VIEWS[state.view].id; }
  function flowerCompare() {
    const id = viewId();
    return id === 'insect' || id === 'wind';
  }
  function isVeg() { return viewId() === 'veg'; }
  function cell(en, zh) {
    return esc(en) + '<span class="zh">' + esc(zh) + '</span>';
  }
  function renderSide() {
    const box = $('tableText');
    const label = $('sideLabel');
    if (!box) return;
    if (flowerCompare()) {
      if (label) label.textContent = 'TABLE · 表';
      box.innerHTML = '<table class="notes"><thead><tr><th>' + cell('Feature', '特徵') + '</th><th>' + cell('Insect', '蟲媒') + '</th><th>' + cell('Wind', '風媒') + '</th></tr></thead><tbody>' +
        FLOWER_TABLE.map(row => '<tr data-id="' + row[0] + '" class="' + (row[0] === state.part ? 'on' : '') + '"><th>' + cell(row[1], row[2]) + '</th><td>' + cell(row[3], row[4]) + '</td><td>' + cell(row[5], row[6]) + '</td></tr>').join('') +
        '</tbody></table>';
    } else if (isVeg()) {
      if (label) label.textContent = 'EXAMPLES · 例子';
      box.innerHTML = '<table class="notes"><thead><tr><th>' + cell('Organ', '器官') + '</th><th>' + cell('Example', '例子') + '</th></tr></thead><tbody>' +
        VEG_EXAMPLES.map(row => '<tr data-id="' + row[0] + '" class="' + (row[0] === state.part ? 'on' : '') + '"><th>' + cell(row[1], row[2]) + '</th><td>' + cell(row[3], row[4]) + '</td></tr>').join('') +
        '</tbody></table>';
    } else box.innerHTML = '';
    const foot = $('pageFoot');
    if (foot) {
      foot.textContent = flowerCompare()
        ? 'The comparison table is for the insect flower and the wind flower'
        : isVeg()
          ? 'Examples of vegetative propagation · 營養繁殖的例子'
          : 'Longitudinal section of fertilisation · 受精的縱切面';
    }
  }

  function renderText() {
    const v = VIEWS[state.view];
    const act = currentPart();
    $('modelTitle').textContent = v.title;
    $('hint').textContent = v.hint;
    $('tags').innerHTML = VIEWS.map((view, i) =>
      '<button type="button" data-view="' + i + '" aria-pressed="' + (i === state.view) + '">' + view.label + '</button>'
    ).join('');
    $('labels').innerHTML = '';
    $('labelHead').hidden = true;
    $('labels').hidden = true;
    $('itemSelect').innerHTML = currentItems().map(item =>
      '<option value="' + item.id + '">' + esc(item.en) + ' ' + esc(item.zh) + '</option>'
    ).join('');
    $('itemSelect').value = state.part;
    $('selection').hidden = false;
    $('modelLabel').hidden = false;
    const fateNow = v.id === 'ovule' ? FATE_LINES[fateIndex(state.fateT)] : null;
    $('modelLabel').innerHTML = fateNow
      ? esc(fateNow.en) + '<span class="sub">' + esc(fateNow.zh) + '</span>'
      : (act ? esc(act.en) + '<span class="sub">' + esc(act.zh) + '</span>' : '');
    const fateBlock = v.id === 'ovule'
      ? '<h3>After fertilisation <span>受精之後</span></h3><ul class="fate">' +
        FATE_LINES.map((line, i) => '<li class="' + (i <= fateIndex(state.fateT) ? 'on' : '') + '">' + esc(line.en) + '<span class="zh">' + esc(line.zh) + '</span></li>').join('') +
        '</ul>'
      : '';
    const body = fateBlock + '<h2>' + esc(act.en) + ' <span>' + esc(act.zh) + '</span></h2>' +
      '<h3>Arrangement <span>排列</span></h3><p class="lesson">' + esc(act.place.en) + '</p><p class="zh">' + esc(act.place.zh) + '</p>' +
      '<h3>Appearance <span>形態</span></h3><ul>' + act.appear.map(row => '<li>' + esc(row.en) + '<span class="zh">' + esc(row.zh) + '</span></li>').join('') + '</ul>' +
      '<h3>Function <span>功能</span></h3><p class="lesson">' + esc(act.fn) + '</p><p class="zh">' + esc(act.fnZh) + '</p>' +
      (v.note ? '<div class="note"><p class="lesson">' + esc(v.note.en) + '</p><p class="zh">' + esc(v.note.zh) + '</p></div>' : '');
    $('lessonText').innerHTML = body;
    renderSide();
    const frame = $('oxfordFrame');
    const view = $('view3d');
    if (frame && view) {
      frame.hidden = true;
      view.classList.remove('oxford');
      view.classList.remove('compare');
      if (renderer) renderer.domElement.style.display = 'block';
    }
  }

  function setPart(id) {
    if (!currentItems().some(p => p.id === id)) return;
    const rebuild = VIEWS[state.view].id === 'veg' && id !== state.part;
    state.part = id;
    if (rebuild) build();
    else paintPart();
    renderText();
  }

  function setView(i) {
    state.view = i;
    state.fateT = 0;
    state.playing = false;
    fateShown = -2;
    state.part = VIEWS[i].defaultPart || VIEWS[i].items[0].id;
    state.open = VIEWS[i].id === 'insect' ? 1 : 1;
    build();
    renderText();
    layout();
  }

  function sideOn() {
    if (flowerCompare()) return !!state.panels.table;
    if (isVeg()) return !!state.panels.examples;
    return false;
  }
  function layout() {
    const showSide = sideOn();
    $('modelPanel').hidden = !state.panels.model;
    $('textPanel').hidden = !state.panels.text;
    $('tablePanel').hidden = !showSide;
    const tableBtn = document.querySelector('[data-panel="table"]');
    const exBtn = document.querySelector('[data-panel="examples"]');
    if (tableBtn) tableBtn.hidden = !flowerCompare();
    if (exBtn) exBtn.hidden = !isVeg();
    document.querySelectorAll('.toolbar [data-panel]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(!!state.panels[btn.dataset.panel]));
    });
    const bar = $('videoBar');
    if (bar) bar.hidden = viewId() !== 'ovule';
    syncFateUi();
    const n = [state.panels.model, state.panels.text, showSide].filter(Boolean).length;
    $('workspace').style.gridTemplateColumns = n <= 1 ? '1fr' : n === 2 ? '1.12fr 0.88fr' : '0.9fr 0.8fr 1.15fr';
    resize();
  }

  function resize() {
    const box = $('view3d');
    const w = box.clientWidth || 640;
    const h = box.clientHeight || 360;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  }

  const tagBox = new THREE.Box3();
  function partPoint(id) {
    const list = (partMeshes[id] || []).filter(m => m.visible && (!m.material || m.material.opacity == null || m.material.opacity > 0.05));
    if (!list.length) return null;
    let best = null;
    let bestD = Infinity;
    list.forEach(m => {
      tagBox.setFromObject(m);
      if (tagBox.isEmpty()) return;
      const c = tagBox.getCenter(new THREE.Vector3());
      const d = c.distanceToSquared(camera.position);
      if (d < bestD) { bestD = d; best = c; }
    });
    return best;
  }
  function placeTags() {
    const host = $('partTags');
    if (!host || !camera || !currentPart()) return;
    camera.updateMatrixWorld();
    const w = host.clientWidth || 1;
    const hgt = host.clientHeight || 1;
    let svg = host.querySelector('svg');
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      host.insertBefore(svg, host.firstChild);
    }
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + hgt);
    svg.innerHTML = '';
    Array.from(host.querySelectorAll('.part-dot')).forEach(node => node.remove());
    const gutter = Math.min(132, Math.max(92, Math.round(w * 0.16)));
    const spot = new THREE.Vector3();
    const keep = {};
    const rows = [];
    currentItems().forEach(part => {
      keep[part.id] = true;
      let el = host.querySelector('.part-tag[data-id="' + part.id + '"]');
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'part-tag';
        el.dataset.id = part.id;
        el.innerHTML = '<b></b><span class="zh"></span>';
        host.appendChild(el);
      }
      const stamp = viewId() + ':' + part.id;
      if (el.dataset.stamp !== stamp) {
        el.querySelector('b').textContent = part.en;
        el.querySelector('.zh').textContent = part.zh;
        el.dataset.stamp = stamp;
      }
      el.classList.toggle('on', part.id === state.part);
      el.style.width = gutter + 'px';
      el.style.maxHeight = 'none';
      const pt = partPoint(part.id);
      let x = null;
      let y = null;
      if (pt) {
        spot.copy(pt).project(camera);
        if (spot.z >= -1 && spot.z <= 1) {
          x = (spot.x * 0.5 + 0.5) * w;
          y = (-spot.y * 0.5 + 0.5) * hgt;
        }
      }
      if (x == null) { el.hidden = true; return; }
      el.hidden = false;
      rows.push({ el: el, id: part.id, x: x, y: y, on: part.id === state.part, h: el.offsetHeight || 32 });
    });
    Array.from(host.querySelectorAll('.part-tag')).forEach(el => { if (!keep[el.dataset.id]) el.remove(); });
    const gap = 4;
    const columnHeight = list => list.reduce((sum, row) => sum + row.h, 0) + Math.max(0, list.length - 1) * gap;
    rows.sort((a, b) => a.y - b.y);
    const left = [];
    const right = [];
    rows.forEach(row => (row.x < w * 0.5 ? left : right).push(row));
    function spill(from, to) {
      while (from.length > 1 && columnHeight(from) > hgt - 8 && from.length > to.length) to.push(from.pop());
      to.sort((a, b) => a.y - b.y);
    }
    spill(left, right);
    spill(right, left);
    const crowded = w < 520 || columnHeight(left) > hgt - 4 || columnHeight(right) > hgt - 4;
    function draw(list, side) {
      if (!list.length) return;
      let y0 = Math.max(4, (hgt - columnHeight(list)) / 2);
      list.forEach(row => {
        const leftPx = side === 'left' ? 4 : w - gutter - 4;
        row.el.hidden = false;
        row.el.style.left = Math.round(leftPx) + 'px';
        row.el.style.top = Math.round(y0) + 'px';
        const dot = document.createElement('i');
        dot.className = 'part-dot' + (row.on ? ' on' : '');
        dot.style.left = row.x + 'px';
        dot.style.top = row.y + 'px';
        host.appendChild(dot);
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', String(row.x));
        line.setAttribute('y1', String(row.y));
        line.setAttribute('x2', String(side === 'left' ? leftPx + gutter : leftPx));
        line.setAttribute('y2', String(y0 + row.h / 2));
        if (row.on) line.setAttribute('class', 'on');
        svg.appendChild(line);
        y0 += row.h + gap;
      });
    }
    if (crowded) {
      rows.forEach(row => { row.el.hidden = !row.on; });
      const picked = rows.filter(row => row.on);
      if (picked.length) draw(picked, picked[0].x < w * 0.5 ? 'left' : 'right');
    } else {
      draw(left, 'left');
      draw(right, 'right');
    }
  }

  function placeCam() {
    camera.position.set(
      Math.sin(rotY) * Math.cos(rotX) * dist,
      look.y + Math.sin(rotX) * dist,
      Math.cos(rotY) * Math.cos(rotX) * dist
    );
    camera.lookAt(look);
  }

  function syncFateUi() {
    const btn = $('playBtn');
    if (btn) btn.textContent = state.playing ? '❚❚ Pause 暫停' : '▶ Animate 動畫';
    const scrub = $('scrub');
    if (scrub && document.activeElement !== scrub) scrub.value = String(Math.round(state.fateT * 1000));
    const idx = viewId() === 'ovule' ? fateIndex(state.fateT) : -2;
    if (idx !== fateShown) {
      fateShown = idx;
      if (viewId() === 'ovule') renderText();
    }
  }
  function tick() {
    const now = clock.getElapsedTime();
    const dt = Math.min(0.05, now - (tick.last || now));
    tick.last = now;
    if (viewId() === 'ovule' && state.playing) {
      state.fateT = Math.min(1, state.fateT + dt * state.speed / 10);
      if (state.fateT >= 1) state.playing = false;
      syncFateUi();
    }
    root.rotation.z = viewId() === 'wind' ? Math.sin(now * 1.6) * 0.04 : 0;
    if (viewId() === 'insect') applyOpen(state.open);
    if (viewId() === 'ovule' && state.fateT > 0) {
      applyFate(state.fateT);
      tick.held = true;
    } else if (tick.held) {
      applyFate(0);
      tick.held = false;
      paintPart();
    }
    placeCam();
    placeTags();
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  function hitId(ev) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(root.children, true);
    for (let i = 0; i < hits.length; i++) {
      let o = hits[i].object;
      while (o && !o.userData.id && o.parent) o = o.parent;
      if (o && o.userData.id) return o.userData.id;
    }
    return null;
  }
  function pick(ev) {
    const id = hitId(ev);
    if (id) setPart(id);
  }

  function init() {
    const host = $('view3d');
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x6a6a6a);
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    renderer = new THREE.WebGLRenderer({ antialias: true, canvas: $('modelCanvas') });
    renderer.shadowMap.enabled = true;
    root = new THREE.Group();
    scene.add(root);
    const hemi = new THREE.HemisphereLight(0xf4f7ff, 0x9aa396, 0.9);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 0.72);
    key.position.set(4, 8, 6);
    key.castShadow = true;
    key.shadow.bias = -0.002;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xfff4ee, 0.42);
    fill.position.set(-5, 3, 4);
    scene.add(fill);
    groundDisc = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.MeshStandardMaterial({ color: 0x5a5a5a, roughness: 1 }));
    groundDisc.rotation.x = -Math.PI / 2;
    groundDisc.position.y = -1.85;
    groundDisc.receiveShadow = true;
    scene.add(groundDisc);
    raycaster = new THREE.Raycaster();
    pointer = new THREE.Vector2();
    clock = new THREE.Clock();

    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', e => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointerup', e => {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragging = false;
      if (Math.hypot(dx, dy) < 5) pick(e);
    });
    canvas.addEventListener('pointermove', e => {
      if (dragging) {
        rotY -= (e.clientX - lastX) * 0.008;
        rotX += (e.clientY - lastY) * 0.008;
        rotX = Math.max(-0.6, Math.min(1.1, rotX));
        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }
      const id = hitId(e);
      if (id !== hoverId) {
        hoverId = id;
        paintPart();
      }
    });
    canvas.addEventListener('pointerleave', () => {
      if (!hoverId) return;
      hoverId = null;
      paintPart();
    });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      dist = Math.max(3.4, Math.min(14, dist + e.deltaY * 0.01));
    }, { passive: false });

    $('tags').addEventListener('click', e => {
      const btn = e.target.closest('[data-view]');
      if (btn) setView(Number(btn.dataset.view));
    });
    $('labels').addEventListener('click', e => {
      const btn = e.target.closest('[data-id]');
      if (btn) setPart(btn.dataset.id);
    });
    $('itemSelect').onchange = () => setPart($('itemSelect').value);
    const tagHost = $('partTags');
    if (tagHost) tagHost.addEventListener('click', e => {
      const btn = e.target.closest('[data-id]');
      if (btn) setPart(btn.dataset.id);
    });
    if ($('playBtn')) $('playBtn').onclick = () => {
      if (viewId() !== 'ovule') return;
      if (state.fateT >= 1) state.fateT = 0;
      state.playing = !state.playing;
      syncFateUi();
    };
    if ($('replayBtn')) $('replayBtn').onclick = () => {
      state.fateT = 0;
      state.playing = true;
      fateShown = -2;
      syncFateUi();
    };
    if ($('scrub')) $('scrub').oninput = () => {
      state.playing = false;
      state.fateT = Number($('scrub').value) / 1000;
      syncFateUi();
    };
    if ($('speed')) $('speed').onchange = () => { state.speed = Number($('speed').value) || 1; };
    $('tableText').addEventListener('click', e => {
      const row = e.target.closest('tr[data-id]');
      if (row) setPart(row.dataset.id);
    });
    document.querySelectorAll('.toolbar [data-panel]').forEach(btn => {
      btn.onclick = () => {
        const key = btn.dataset.panel;
        const shown = ['model', 'text', flowerCompare() ? 'table' : isVeg() ? 'examples' : ''].filter(k => k && state.panels[k]);
        if (state.panels[key] && shown.length === 1 && shown[0] === key) return;
        state.panels[key] = !state.panels[key];
        layout();
      };
    });
    window.addEventListener('resize', resize);

    const q = new URLSearchParams(location.search);
    const vi = VIEWS.findIndex(v => v.id === q.get('tag'));
    if (vi >= 0) state.view = vi;
    const part = q.get('part');
    if (part && VIEWS[state.view].items.some(p => p.id === part)) state.part = part;
    else state.part = VIEWS[state.view].defaultPart || VIEWS[state.view].items[0].id;

    layout();
    build();
    renderText();
    tick();
  }

  init();
})();
