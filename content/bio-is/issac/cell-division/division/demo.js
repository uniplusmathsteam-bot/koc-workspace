/* Digestion-journey layout · pose blend between stops · Revision Ch10 + Intensive + Ch12 */
(function () {
  'use strict';

  const REV = 'Final_Revision Ch9–14 p.21–25';
  const PAL = { Lp: '#1f6b5a', Lm: '#d0892f', Sp: '#2c6f97', Sm: '#9b4d6a', cen: '#1c2b28' };
  const GENE = {
    Lp: { color: PAL.Lp, len: 40, tip: PAL.Lm },
    Lm: { color: PAL.Lm, len: 40, tip: PAL.Lp },
    Sp: { color: PAL.Sp, len: 28, tip: null },
    Sm: { color: PAL.Sm, len: 28, tip: null }
  };

  const STATUS = [
    { id: 'chromatin', label: '染色質 chromatin' },
    { id: 'chromosome', label: '染色體 chromosome' },
    { id: 'one', label: '無姊妹 1 chromatid' },
    { id: 'two', label: '兩姊妹 2 chromatids' },
    { id: 'x', label: 'X 形' },
    { id: 'v', label: 'V 形' },
    { id: 'dip', label: '2n 二倍體' },
    { id: 'hap', label: 'n 單倍體' },
    { id: 'pair', label: '同源配對 pairing' }
  ];

  const PANELS = [
    { id: 'map', label: 'Map 週期圖', short: 'Map' },
    { id: 'motion', label: 'Motion 動態', short: 'Motion' },
    { id: 'text', label: 'Text 說明', short: 'Text' },
    { id: 'graph', label: 'Graph DNA 圖', short: 'Graph' },
    { id: 'status', label: 'Status 狀態', short: 'Status' },
    { id: 'route', label: 'Route 過程', short: 'Route' },
    { id: 'photo', label: 'Photo 實拍', short: 'Photo' }
  ];
  const CORE = ['map', 'motion', 'text', 'status', 'route'];
  const PHI = 1.618;

  const P = 'assets/photos/';
  const PV = '?v=32';
  function photoSrc(path) { return path + (path.includes('?') ? '' : PV); }
  const PHOTOS = {
    mitosis: {
      g1: {
        lead: 'Interphase nucleus. Chromatin is dispersed, so separate chromosomes are not visible. · 間期細胞核：染色質散開，看不見一條條染色體。', shots: [
          [P + 'onion-interphase.png', 'Onion W · interphase · Intensive p.13']
        ]
      },
      s: {
        lead: 'S phase looks the same under the microscope. DNA replication is more likely while chromatin is still loose (stage A). · S 期外觀仍是鬆散染色質，這時較可能進行複製。', shots: [
          [P + 'plant-s-phase.png', 'Root-tip cell · S phase chromatin · Ch12 p.8']
        ]
      },
      g2: {
        lead: 'G2 is still a grainy nucleus. Chromosomes have not condensed into threads yet. · G2 仍是顆粒狀核，染色體尚未濃縮成線。', shots: [
          [P + 'plant-g2-phase.png', 'Onion root tip · G2 nucleus · Intensive p.13']
        ]
      },
      pro: {
        lead: 'Prophase: chromosomes become visible threads. · 前期：染色體變成可見的線。', shots: [
          [P + 'mit-prophase.png', 'Plant cell ×1000 · prophase · Ch12 p.7']
        ]
      },
      meta: {
        lead: 'Metaphase: chromosomes line up at the equator. Onion X is 2n = 16, so 16 chromosomes and 32 chromatids. · 中期：染色體排在赤道。洋蔥 X：16 條染色體、32 條染色單體。', shots: [
          [P + 'mit-metaphase.png', 'Plant cell ×1000 · metaphase · Ch12 p.7']
        ]
      },
      ana: {
        lead: 'Anaphase: sister chromatids are pulled to opposite poles. Onion Z: 32 chromosomes, 0 chromatids. · 後期：姊妹被拉向兩極。洋蔥 Z：32 條染色體、0 條染色單體。', shots: [
          [P + 'mit-anaphase.png', 'Plant cell ×1000 · anaphase · Ch12 p.7']
        ]
      },
      telo: {
        lead: 'Telophase: a nucleus reforms at each pole. · 末期：兩極重新形成細胞核。', shots: [
          [P + 'mit-telophase.png', 'Plant cell ×1000 · telophase · Ch12 p.7']
        ]
      },
      cyto: {
        lead: 'These real frames are plant cells. A cell plate forms between the two nuclei (onion V). Animal cleavage furrow is described in Ch12 p.8, not photographed in this set. · 實拍是植物細胞：細胞板（洋蔥 V）。動物分裂溝見 Ch12 文字，這套圖沒有動物實拍。', shots: [
          [P + 'plant-cytokinesis.png', 'Onion V · two daughter cells + cell plate · Intensive p.13']
        ]
      }
    },
    meiosis: {
      g1: {
        lead: 'Before meiosis the nucleus looks like any interphase nucleus. · 減數分裂前，細胞核外觀與一般間期相同。', shots: [
          [P + 'onion-interphase.png', 'Interphase nucleus · Intensive p.13 W']
        ]
      },
      s: {
        lead: 'DNA is copied once, but the microscope still shows loose chromatin. It is not copied again before meiosis II. · DNA 只複製一次，顯微鏡下仍是鬆散染色質。', shots: [
          [P + 'plant-s-phase.png', 'Stage A · loose chromatin · Intensive p.10']
        ]
      },
      g2: {
        lead: 'G2 is still chromatin. Homologous pairing has not started. · G2 仍是染色質，同源配對尚未開始。', shots: [
          [P + 'plant-g2-phase.png', 'Grainy nucleus · Ch12 p.8 cell A']
        ]
      },
      pro1: {
        lead: 'Prophase I in a flower. Event W is crossing over (chiasma). · 花的前期 I。事件 W 是交叉互換。', shots: [
          [P + 'mei-x-prophase1.png', 'Photomicrograph X · crossing over · Intensive p.11, answer p.14']
        ]
      },
      meta1: {
        lead: 'Meiosis I. Homologous chromosomes are paired at the equator (not single file). · 減數第一次分裂：同源染色體配對排在赤道，不是單行。', shots: [
          [P + 'mei-meta1.png', 'Plant cell ×1000 · metaphase I · homologous pairs at equator']
        ]
      },
      ana1: {
        lead: 'Anaphase I: homologous chromosomes separate to opposite poles. · 後期 I：同源染色體分開移向兩極。', shots: [
          [P + 'mei-y-meiosis1.png', 'Plant cell ×1000 · anaphase I · homologues separating']
        ]
      },
      telo1: {
        lead: 'Telophase I: two haploid nuclei reform at opposite poles. · 末期 I：兩極重新形成兩個單倍體細胞核。', shots: [
          [P + 'mei-telo1.png', 'Plant cell ×1000 · telophase I · two haploid nuclei']
        ]
      },
      cyto1: {
        lead: 'Cytokinesis I: a cell plate forms between the two haploid nuclei. · 胞質分裂 I：兩個單倍體核之間形成細胞板。', shots: [
          [P + 'mei-telo1.png', 'Plant cell ×1000 · cytokinesis I · cell plate forming']
        ]
      },
      pro2: {
        lead: 'Prophase II: chromosomes condense again in each of the two haploid daughter cells. · 前期 II：兩個單倍體子細胞內的染色體再次濃縮。', shots: [
          [P + 'mei-pro2.png', 'Plant cells ×1000 · prophase II · two haploid cells']
        ]
      },
      meta2: {
        lead: 'Metaphase II: chromosomes align in single file along the equator of each haploid cell. · 中期 II：染色體在每個單倍體細胞的赤道排成單行。', shots: [
          [P + 'mei-meta2.png', 'Plant cells ×1000 · metaphase II · equator alignment']
        ]
      },
      ana2: {
        lead: 'Meiosis II. Sister chromatids separate. The answer key says Z is not the first division. · 減數第二次分裂：姊妹染色單體分開。答案指 Z 不是第一次分裂。', shots: [
          [P + 'mei-z-meiosis2.png', 'Plant cells ×1000 · anaphase II · sister chromatids separating']
        ]
      },
      telo2: {
        lead: 'Telophase II: four haploid nuclei reform at opposite poles as cell plates begin forming. · 末期 II：兩極形成四個單倍體細胞核，細胞板開始形成。', shots: [
          [P + 'mei-telo2.png', 'Plant cells ×1000 · telophase II · four reforming nuclei']
        ]
      },
      cyto2: {
        lead: 'Cytokinesis II: cell plates complete, producing four genetically distinct haploid daughter cells (tetrad). · 胞質分裂 II：形成四個單倍體子細胞（四分體）。', shots: [
          [P + 'mei-cyto2.png', 'Plant cells ×1000 · cytokinesis II · four haploid cells (tetrad)']
        ]
      }
    }
  };

  const MITOSIS = [
    {
      id: 'g1', mark: 'G1', zh: '生長期', en: 'G1 growth', title: 'G1 · growth', badge: 'Interphase 間期', ref: REV + ' · Intensive p.1 · Ch12 p.6',
      status: ['chromatin', 'one', 'dip'], dna: '2N', chr: '4 · 2n', ctd: '0', image: 'chromatin', motion: 'g1',
      facts: [
        ['Function → growth, repair, asexual reproduction; zygote grows by mitosis', '功能 → 生長、修補、無性生殖；受精卵靠有絲長大'],
        ['Advantage → two identical diploid cells (2n → 2n), genetic stability', '優點 → 兩個相同二倍體（2n → 2n），遺傳穩定'],
        ['Chromatin → separate chromosomes not yet visible', '染色質 → 尚未看見一條條染色體'],
        ['DNA → 2N', 'DNA → 2N']
      ]
    },
    {
      id: 's', mark: 'S', zh: '複製期', en: 'S replication', title: 'S · DNA replication', badge: 'Interphase 間期', ref: REV + ' · Intensive p.4',
      status: ['chromatin', 'two', 'dip'], dna: '2N → 4N', chr: '4 · 2n', ctd: '8', image: 'duplicated chromatin', motion: 's',
      facts: [
        ['DNA replicates → 2N to 4N', 'DNA 複製 → 2N 至 4N'],
        ['Chromosome number unchanged', '染色體數目不變'],
        ['Chromosomes become duplicated', '染色體變成雙倍']
      ]
    },
    {
      id: 'g2', mark: 'G2', zh: '準備期', en: 'G2 prepare', title: 'G2 · prepare', badge: 'Interphase 間期', ref: REV + ' · Ch12 p.6',
      status: ['chromatin', 'two', 'dip'], dna: '4N', chr: '4 · 2n', ctd: '8', image: 'chromatin', motion: 'g2',
      facts: [
        ['Still interphase → DNA already 4N', '仍是間期 → DNA 已是 4N'],
        ['Chromosomes duplicated; still chromatin', '染色體已雙倍；仍是染色質']
      ]
    },
    {
      id: 'pro', mark: 'Pro', zh: '前期', en: 'Prophase', title: 'Prophase', badge: 'Mitosis · 2n → 2n', ref: REV + ' · Intensive p.1',
      status: ['chromosome', 'two', 'x', 'dip'], dna: '4N', chr: '4 · 2n', ctd: '8', image: 'visible chromosomes', motion: 'pro',
      facts: [
        ['Chromatin → visible chromosomes', '染色質 → 可見染色體'],
        ['Nuclear membrane starts to break down', '核膜開始瓦解'],
        ['Mitosis separates sister chromatids (2n → 2n)', '有絲分裂拆散姊妹（2n → 2n）']
      ]
    },
    {
      id: 'meta', mark: 'Meta', zh: '中期', en: 'Metaphase', title: 'Metaphase', badge: 'On the equator', ref: REV + ' · Intensive p.15',
      status: ['chromosome', 'two', 'x', 'dip'], dna: '4N', chr: '4 · 2n', ctd: '8', image: 'on the equator', motion: 'meta',
      facts: [
        ['Chromosomes line up along the equator', '染色體沿赤道排列'],
        ['Spindle fibres → centromeres', '紡錘絲 → 著絲點'],
        ['Onion X → 16 chromosomes, 32 chromatids', '洋蔥 X → 16 條染色體、32 條染色單體']
      ]
    },
    {
      id: 'ana', mark: 'Ana', zh: '後期', en: 'Anaphase', title: 'Anaphase', badge: '2n → 2n', ref: REV + ' · Intensive p.15',
      status: ['chromosome', 'one', 'v', 'dip'], dna: '4N', chr: '8 in this drawing', ctd: '0', image: 'sisters to poles', motion: 'ana',
      facts: [
        ['Spindle fibres contract', '紡錘絲收縮'],
        ['Sister chromatids → opposite poles', '姊妹染色單體 → 兩極'],
        ['Cytoplasm starts to divide', '細胞質開始分裂'],
        ['Onion Z → 32 chromosomes, 0 chromatids', '洋蔥 Z → 32 條染色體、0 條染色單體']
      ]
    },
    {
      id: 'telo', mark: 'Telo', zh: '末期', en: 'Telophase', title: 'Telophase', badge: 'Two diploid nuclei', ref: REV,
      status: ['chromatin', 'one', 'dip'], dna: '2N each nucleus', chr: '2n each nucleus', ctd: '0', image: 'two nuclei', motion: 'telo',
      facts: [
        ['New nuclear membrane around each group', '每一組外形成新核膜'],
        ['Chromosomes uncoil → chromatin', '染色體解螺旋 → 染色質'],
        ['2 daughter nuclei → diploid, same as parent', '兩個子核 → 二倍體，與親代相同']
      ]
    },
    {
      id: 'cyto', mark: 'Cyto', zh: '胞質分裂', en: 'Cytokinesis', title: 'Cytokinesis', badge: 'Animal ≠ plant', ref: REV + ' · Ch12 p.8',
      status: ['chromatin', 'one', 'dip'], dna: '2N', chr: '2n each cell', ctd: '0', image: 'two cells', motion: 'cyto',
      facts: [
        ['Animal → cleavage furrow inwards', '動物 → 分裂溝向內'],
        ['Plant → cell plate outwards', '植物 → 細胞板向外'],
        ['Result → two diploid daughter cells, same as parent', '結果 → 兩個二倍體子細胞，與親代相同'],
        ['Advantage → chromosome number of the body stays 2n', '優點 → 身體染色體數目維持 2n']
      ]
    }
  ];

  const MEIOSIS = [
    {
      id: 'g1', mark: 'G1', zh: '生長期', en: 'G1', title: 'G1 · before meiosis', badge: 'Interphase 間期', ref: REV + ' · Intensive p.1',
      status: ['chromatin', 'one', 'dip'], dna: '2N', chr: '4 · 2n', ctd: '0', image: 'chromatin', motion: 'g1',
      facts: [
        ['Function → make haploid gametes for sexual reproduction', '功能 → 產生單倍體配子，供有性生殖'],
        ['Advantage → variation; fertilization restores 2n of the species', '優點 → 產生變異；受精後物種回復 2n'],
        ['Diploid chromatin → DNA 2N', '二倍體染色質 → DNA 2N']
      ]
    },
    {
      id: 's', mark: 'S', zh: '複製期', en: 'S', title: 'S · copied once', badge: 'Interphase 間期', ref: REV + ' · Ch12 p.17',
      status: ['chromatin', 'two', 'dip'], dna: '2N → 4N', chr: '4 · 2n', ctd: '8', image: 'duplicated chromatin', motion: 's',
      facts: [
        ['DNA replicates once → 2N to 4N', 'DNA 只複製一次 → 2N 至 4N'],
        ['No DNA duplication before meiosis II', '減數 II 前不再複製 DNA']
      ]
    },
    {
      id: 'g2', mark: 'G2', zh: '準備期', en: 'G2', title: 'G2 · duplicated', badge: 'Interphase 間期', ref: REV,
      status: ['chromatin', 'two', 'dip'], dna: '4N', chr: '4 · 2n', ctd: '8', image: 'chromatin', motion: 'g2',
      facts: [
        ['DNA already 4N; still chromatin', 'DNA 已是 4N；仍是染色質'],
        ['Homologue pairing comes next', '下一步才是同源配對']
      ]
    },
    {
      id: 'pro1', mark: 'P-I', zh: '前期 I', en: 'Prophase I', title: 'Prophase I', badge: 'Meiosis I · 2n → n', ref: REV + ' · Intensive p.14',
      status: ['chromosome', 'two', 'x', 'dip', 'pair'], dna: '4N', chr: '4 · 2n', ctd: '8', image: 'pairing', motion: 'pro1',
      facts: [
        ['Chromatin → visible chromosomes', '染色質 → 可見染色體'],
        ['Homologous chromosomes pair up', '同源染色體配對'],
        ['Crossing over → non-sister chromatids at a chiasma', '交叉互換 → 非姊妹在交叉點'],
        ['Nuclear membrane breaks down', '核膜瓦解']
      ]
    },
    {
      id: 'meta1', mark: 'M-I', zh: '中期 I', en: 'Metaphase I', title: 'Metaphase I', badge: 'Independent assortment', ref: REV + ' · Intensive p.2',
      status: ['chromosome', 'two', 'x', 'dip', 'pair'], dna: '4N', chr: '4 · 2n', ctd: '8', image: 'pairs on equator', motion: 'meta1',
      facts: [
        ['Homologous pairs → random line-up on the equator', '同源對 → 沿赤道隨機排列'],
        ['Independent assortment', '獨立分配'],
        ['Centromeres not on the equator plate', '著絲點不在赤道板'],
        ['Spindle fibres → centromeres', '紡錘絲 → 著絲點']
      ]
    },
    {
      id: 'ana1', mark: 'A-I', zh: '後期 I', en: 'Anaphase I', title: 'Anaphase I', badge: 'Homologues separate', ref: REV + ' · Intensive p.1',
      status: ['chromosome', 'two', 'x', 'hap'], dna: '4N', chr: '2 per pole', ctd: '4 / pole', image: 'homologues apart', motion: 'ana1',
      facts: [
        ['Spindle fibres contract', '紡錘絲收縮'],
        ['Homologous pair → opposite poles', '同源染色體 → 兩極'],
        ['Sister chromatids stay joined', '姊妹染色單體仍連在一起'],
        ['Cytoplasm starts to divide', '細胞質開始分裂']
      ]
    },
    {
      id: 'telo1', mark: 'T-I', zh: '末期 I', en: 'Telophase I', title: 'Telophase I', badge: 'Haploid nuclei', ref: REV + ' · Intensive p.14',
      status: ['chromosome', 'two', 'x', 'hap'], dna: '2N each nucleus', chr: 'n each nucleus', ctd: '4', image: 'two nuclei', motion: 'telo1',
      facts: [
        ['New nuclear membrane around each group', '每一組外形成新核膜'],
        ['Meiosis I → haploid nuclei (2N to 1N)', '減數 I → 單倍體核（2N 至 1N）']
      ]
    },
    {
      id: 'cyto1', mark: 'Cy-I', zh: '胞質 I', en: 'Cytokinesis I', title: 'Cytokinesis I', badge: '1 → 2 cells', ref: REV + ' · Intensive p.1',
      status: ['chromosome', 'two', 'x', 'hap'], dna: '2N', chr: 'n each cell', ctd: '4', image: 'two cells', motion: 'cyto1',
      facts: [
        ['Animal → cleavage furrow inwards', '動物 → 分裂溝向內'],
        ['Plant → cell plate outwards', '植物 → 細胞板向外'],
        ['1 cell → 2 haploid cells', '1 個細胞 → 2 個單倍體細胞']
      ]
    },
    {
      id: 'pro2', mark: 'P-II', zh: '前期 II', en: 'Prophase II', title: 'Prophase II', badge: 'Meiosis II · n → n', ref: REV + ' · Intensive p.3',
      status: ['chromosome', 'two', 'x', 'hap'], dna: '2N', chr: 'n each cell', ctd: '4', image: 'two cells', motion: 'pro2',
      facts: [
        ['Nuclear membranes break down again', '核膜再次瓦解'],
        ['No DNA duplication', '不再複製 DNA'],
        ['Starts and ends haploid (n → n)', '由單倍體開始，也以單倍體結束']
      ]
    },
    {
      id: 'meta2', mark: 'M-II', zh: '中期 II', en: 'Metaphase II', title: 'Metaphase II', badge: 'On the equator', ref: REV,
      status: ['chromosome', 'two', 'x', 'hap'], dna: '2N', chr: 'n each cell', ctd: '4', image: 'on the equator', motion: 'meta2',
      facts: [
        ['Chromosomes line up along the equator', '染色體沿赤道排列'],
        ['New spindle fibres → centromeres', '新紡錘絲 → 著絲點'],
        ['Centromeres on the equator plate', '著絲點在赤道板上']
      ]
    },
    {
      id: 'ana2', mark: 'A-II', zh: '後期 II', en: 'Anaphase II', title: 'Anaphase II', badge: 'Sisters · n → n', ref: REV + ' · Intensive p.1',
      status: ['chromosome', 'one', 'v', 'hap'], dna: '2N', chr: 'doubled in this drawing', ctd: '0', image: 'sisters to poles', motion: 'ana2',
      facts: [
        ['Spindle fibres contract', '紡錘絲收縮'],
        ['Sister chromatids → opposite poles', '姊妹染色單體 → 兩極'],
        ['Cytoplasm starts to divide', '細胞質開始分裂'],
        ['Already haploid → like mitotic anaphase', '已是單倍體 → 像有絲後期']
      ]
    },
    {
      id: 'telo2', mark: 'T-II', zh: '末期 II', en: 'Telophase II', title: 'Telophase II', badge: '4 haploid nuclei', ref: REV,
      status: ['chromatin', 'one', 'hap'], dna: 'N', chr: 'n each nucleus', ctd: '0', image: 'four nuclei', motion: 'telo2',
      facts: [
        ['New nuclear membrane around each group', '每一組外形成新核膜'],
        ['Chromosomes uncoil → chromatin', '染色體解螺旋 → 染色質'],
        ['4 daughter nuclei → haploid', '四個子核 → 單倍體']
      ]
    },
    {
      id: 'cyto2', mark: 'Cy-II', zh: '胞質 II', en: 'Cytokinesis II', title: 'Cytokinesis II', badge: '2 → 4 cells', ref: REV + ' · Intensive p.1',
      status: ['chromatin', 'one', 'hap'], dna: 'N', chr: 'n each cell', ctd: '0', image: 'four cells', motion: 'cyto2',
      facts: [
        ['Animal → cleavage furrow inwards', '動物 → 分裂溝向內'],
        ['Plant → cell plate outwards', '植物 → 細胞板向外'],
        ['2 cells → 4 haploid cells', '2 個細胞 → 4 個單倍體細胞'],
        ['Animals → only one ovum', '動物 → 只形成一個卵'],
        ['Advantage → haploid gametes; 2n restored at fertilization', '優點 → 單倍體配子；受精回復 2n']
      ]
    }
  ];

  const state = {
    mode: 'mitosis', index: 0, t: 1, playing: false, journeyPlay: false, motionOn: false, speed: 1,
    plant: false, flip: false, view: 'map',
    blend: null, panels: { map: true, motion: true, text: true, graph: true, status: true, route: true, photo: false }
  };
  const $ = (id) => document.getElementById(id);
  let clock = 0;
  let motionRaf = 0;

  function pauseMotion() {
    state.motionOn = false;
    cancelAnimationFrame(motionRaf);
    motionRaf = 0;
  }

  function stopMotion() {
    pauseMotion();
    state.playing = false;
    state.journeyPlay = false;
  }

  function motionPump(now) {
    if (!state.motionOn) {
      motionRaf = 0;
      return;
    }
    const dt = Math.min(0.05, (now - clock) / 1000);
    clock = now;

    if (state.blend) {
      state.blend.u += dt * 1.1 * state.speed;
      if (state.blend.u >= 1) {
        state.index = state.blend.to;
        state.blend = null;
        if (state.journeyPlay) state.t = 0;
        else {
          state.t = 1;
          if (!state.playing) state.motionOn = false;
        }
      }
    } else if (state.playing) {
      state.t += dt * 0.55 * state.speed;
      if (state.t >= 1) {
        if (state.journeyPlay && state.index < list().length - 1) {
          state.index += 1;
          state.t = 0;
        } else {
          state.t = 1;
          stopMotion();
          renderStops();
          renderCopy();
          renderFrame();
          return;
        }
      }
    } else {
      pauseMotion();
    }

    renderStops();
    renderCopy();
    renderFrame();

    if (state.motionOn) motionRaf = requestAnimationFrame(motionPump);
    else motionRaf = 0;
  }

  function startMotion() {
    state.motionOn = true;
    clock = performance.now();
    cancelAnimationFrame(motionRaf);
    motionRaf = requestAnimationFrame(motionPump);
  }

  function list() { return state.mode === 'mitosis' ? MITOSIS : MEIOSIS; }
  function stage() { return list()[state.index]; }
  function lerp(a, b, t) { return a + (b - a) * Math.max(0, Math.min(1, t)); }
  function clamp(t) { return Math.max(0, Math.min(1, t)); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function homGroups() {
    const short = state.flip ? [GENE.Sm, GENE.Sp] : [GENE.Sp, GENE.Sm];
    return [[GENE.Lp, GENE.Lm], short];
  }

  /* One of each homologous pair per pole. West/east follows the horizontal meiosis I spindle. */
  function daughters() {
    const g = homGroups();
    return { west: [g[0][0], g[1][0]], east: [g[0][1], g[1][1]] };
  }

  function hash(n) {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  }

  const ARM = 7;
  const COLS = [PAL.Lp, PAL.Lm, PAL.Sp, PAL.Sm];
  const CX = 340;
  const CY = 156;
  const CELL = { cx: CX, cy: CY, rx: 186, ry: 122 };
  const WX = 228;
  const EX = 452;
  const POLE_W = 198;
  const POLE_E = 482;
  const YL = 124;
  const YS = 188;
  const LEN_L = 26;
  const LEN_S = 18;
  const REACH = 8;
  const PAIR = { lp: 326, lm: 354, sw: 328, se: 352 };
  const REST = { lp: [238, YL], sw: [258, YS], lm: [442, YL], se: [422, YS] };
  const MX = [272, 318, 362, 408];
  const MLEN = [28, 20, 28, 20];
  const MPRO = [[278, 122], [402, 122], [278, 190], [402, 190]];
  const MSPEC = [GENE.Lp, GENE.Sp, GENE.Lm, GENE.Sm];
  const MID = ['Lp', 'Sp', 'Lm', 'Sm'];

  function xTip(spec) {
    if (spec === GENE.Lp) return { chromatid: 1, color: GENE.Lm.color, end: 'up' };
    if (spec === GENE.Lm) return { chromatid: 0, color: GENE.Lp.color, end: 'up' };
    return null;
  }

  function vTip(spec, pole) {
    if (spec === GENE.Lp && pole === 'N') return { arm: 'R', color: GENE.Lm.color };
    if (spec === GENE.Lm && pole === 'S') return { arm: 'L', color: GENE.Lp.color };
    return null;
  }

  function armEnd(x, y, extra) {
    if (!extra) return [x, y];
    const mag = Math.hypot(x, y) || 1;
    return [x + (x / mag) * extra, y + (y / mag) * extra];
  }

  function seg(x1, y1, x2, y2, color) {
    return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + color + '" stroke-width="4.2" stroke-linecap="round"/>';
  }

  function bow(x1, y1, x2, y2, color, bend) {
    if (Math.abs(bend) < 0.4) return seg(x1, y1, x2, y2, color);
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dx = x2 - x1, dy = y2 - y1;
    const L = Math.hypot(dx, dy) || 1;
    const qx = mx + (-dy / L) * bend;
    const qy = my + (dx / L) * bend;
    return '<path d="M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Q ' + qx.toFixed(1) + ' ' + qy.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" fill="none" stroke="' + color + '" stroke-width="4.2" stroke-linecap="round"/>';
  }

  function pathD(pts) {
    let d = '';
    for (let i = 0; i < pts.length; i++) d += (i ? ' L ' : 'M ') + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1);
    return d;
  }

  function groovePts(pts, amp, turns, phase) {
    const n = pts.length - 1;
    const out = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(n, i + 1)];
      let tx = next[0] - prev[0], ty = next[1] - prev[1];
      const L = Math.hypot(tx, ty) || 1;
      const w = Math.sin(u * turns * Math.PI * 2 + phase) * amp;
      out.push([pts[i][0] + (-ty / L) * w, pts[i][1] + (tx / L) * w]);
    }
    return out;
  }

  function strandSvg(pts, color, width, opacity) {
    if (opacity < 0.03) return '';
    const d = pathD(pts);
    const amp = Math.min(3.2, width * 0.32);
    const light = pathD(groovePts(pts, amp, 3, 0.4));
    const dark = pathD(groovePts(pts, amp, 3, 0.4 + Math.PI));
    const hair = Math.max(1.4, width * 0.2).toFixed(1);
    return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + width.toFixed(1) + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + opacity.toFixed(2) + '"/>'
      + '<path d="' + light + '" fill="none" stroke="#f4f7f2" stroke-width="' + hair + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + (opacity * 0.55).toFixed(2) + '"/>'
      + '<path d="' + dark + '" fill="none" stroke="#142028" stroke-width="' + hair + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + (opacity * 0.34).toFixed(2) + '"/>';
  }

  function sampleSmooth(pts, steps) {
    const n = pts.length;
    if (n < 2) return pts.map(function (p) { return [p[0], p[1]]; });
    const out = [];
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(n - 1, i + 2)];
      for (let s = 0; s < steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        out.push([x, y]);
      }
    }
    out.push([pts[n - 1][0], pts[n - 1][1]]);
    return out;
  }

  function ropePoints(len, bow) {
    const n = 18;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      pts.push([Math.sin(u * Math.PI) * bow, -len + u * 2 * len]);
    }
    return pts;
  }

  function sisterOff(pts, gap) {
    const n = pts.length - 1;
    return pts.map(function (p, i) {
      const u = i / n;
      const meet = Math.abs(u - 0.5) * 2;
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(n, i + 1)];
      let tx = next[0] - prev[0], ty = next[1] - prev[1];
      const L = Math.hypot(tx, ty) || 1;
      const off = gap * meet;
      return [p[0] + (-ty / L) * off, p[1] + (tx / L) * off];
    });
  }

  /* Thick coiled ribbon. sister 0 = one chromatid; sister 1 = the copy lying against it. */
  function ropeDrawing(item) {
    const spec = item.spec;
    const op = item.opacity == null ? 1 : item.opacity;
    if (!spec || op < 0.02) return '';
    const scale = item.scale == null ? 1 : item.scale;
    const twist = item.twist == null ? 1 : item.twist;
    const sister = clamp(item.sister || 0);
    let main;
    if (item.loop) {
      const pinch = 0.35 + 0.65 * twist;
      const raw = item.loop.map(function (p) { return [p[0] * scale * pinch * 0.82, p[1] * scale * (0.32 + 0.22 * twist)]; });
      main = sampleSmooth(raw, 5);
    } else {
      const len = item.len || 30;
      main = ropePoints(len, len * 0.7 * twist);
    }
    const width = Math.max(4.2, 10.5 * scale);
    let body = strandSvg(main, spec.color, width, op);
    if (sister > 0.04) body += strandSvg(sisterOff(main, 8 * scale * sister), spec.color, width * 0.92, op * sister);
    const mid = main[Math.floor(main.length / 2)];
    const cen = sister > 0.42
      ? '<circle cx="' + mid[0].toFixed(1) + '" cy="' + mid[1].toFixed(1) + '" r="' + Math.max(2.4, 3.8 * scale).toFixed(1) + '" fill="' + PAL.cen + '" opacity="' + (op * Math.min(1, sister)).toFixed(2) + '"/>'
      : '';
    const g = 'translate(' + item.x.toFixed(1) + ' ' + item.y.toFixed(1) + ') rotate(' + (item.rot || 0) + ')';
    return '<g transform="' + g + '">' + body + cen + '</g>';
  }

  function chromosome(item) {
    if (item.form === 'rope' && (item.twist == null || item.twist > 0.34)) return ropeDrawing(item);
    if (item.form === 'rope') item = Object.assign({}, item, { form: 'x', bend: 0 });
    const spec = item.spec;
    const op = item.opacity == null ? 1 : item.opacity;
    if (!spec || op < 0.02) return '';
    const g = 'translate(' + item.x.toFixed(1) + ' ' + item.y.toFixed(1) + ') rotate(' + (item.rot || 0) + ')';
    if (item.form === 'thread') {
      const len = item.len || 26;
      let d = '';
      for (let i = 0; i <= 6; i++) {
        const px = -len / 2 + (len / 6) * i;
        const py = Math.sin(i * 1.15 + (item.phase || 0)) * 2.2;
        d += (i ? ' L ' : 'M ') + px.toFixed(1) + ' ' + py.toFixed(1);
      }
      return '<g transform="' + g + '" opacity="' + op + '"><path d="' + d + '" fill="none" stroke="' + spec.color + '" stroke-width="2.4" stroke-linecap="round"/></g>';
    }
    if (item.form === 'v') {
      const len = item.len || 16;
      const yEnd = item.up === false ? -len : len;
      const tip = item.tip;
      const arm = (side) => {
        const x = side === 'L' ? -6 : 6;
        if (tip && tip.arm === side) {
          return seg(0, 0, x * 0.64, yEnd * 0.64, spec.color) + seg(x * 0.64, yEnd * 0.64, x, yEnd, tip.color);
        }
        return seg(0, 0, x, yEnd, spec.color);
      };
      return '<g transform="' + g + '" opacity="' + op + '">' + arm('L') + arm('R') + '<circle r="3.4" fill="' + PAL.cen + '"/></g>';
    }
    if (item.form !== 'x') return '';
    const len = item.len || spec.len;
    const tip = item.tip;
    const bend = item.bend || 0;
    const stroke = (x1, y1, x2, y2, color, sign) => bend ? bow(x1, y1, x2, y2, color, bend * sign) : seg(x1, y1, x2, y2, color);
    const chromatid = (which) => {
      const upX = which === 0 ? -ARM : ARM;
      const downX = which === 0 ? ARM : -ARM;
      let up = [upX, -len];
      let down = [downX, len];
      const sign = which === 0 ? 1 : -1;
      const mine = tip && tip.chromatid === which;
      if (mine && item.reach && tip.end !== 'down') up = armEnd(up[0], up[1], item.reach);
      if (mine && item.reach && tip.end === 'down') down = armEnd(down[0], down[1], item.reach);
      if (!mine) return stroke(up[0], up[1], 0, 0, spec.color, sign) + stroke(0, 0, down[0], down[1], spec.color, sign);
      if (tip.end !== 'down') {
        const bx = up[0] * 0.62, by = up[1] * 0.62;
        return stroke(up[0], up[1], bx, by, tip.color, sign) + stroke(bx, by, 0, 0, spec.color, sign) + stroke(0, 0, down[0], down[1], spec.color, sign);
      }
      const bx = down[0] * 0.62, by = down[1] * 0.62;
      return stroke(up[0], up[1], 0, 0, spec.color, sign) + stroke(0, 0, bx, by, spec.color, sign) + stroke(bx, by, down[0], down[1], tip.color, sign);
    };
    return '<g transform="' + g + '" opacity="' + op + '">' + chromatid(0) + chromatid(1) + '<circle r="3.8" fill="' + PAL.cen + '"/></g>';
  }

  function cellShape(cx, cy, rx, ry, opacity) {
    const o = opacity == null ? 1 : opacity;
    if (o < 0.02) return '';
    if (state.plant) {
      const x = cx - rx, y = cy - ry;
      return '<g opacity="' + o + '"><rect x="' + x + '" y="' + y + '" width="' + (rx * 2) + '" height="' + (ry * 2) + '" rx="14" fill="#f4f0e4" stroke="#5f7d45" stroke-width="7"/><rect x="' + (x + 6) + '" y="' + (y + 6) + '" width="' + (rx * 2 - 12) + '" height="' + (ry * 2 - 12) + '" rx="10" fill="#fbf8f1" stroke="#245b50" stroke-width="2"/></g>';
    }
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="#fbf8f1" stroke="#245b50" stroke-width="3" opacity="' + o + '"/>';
  }

  function poleMark(p) {
    if (!p || p.on === false) return '';
    const o = p.opacity == null ? 1 : p.opacity;
    if (o < 0.02) return '';
    if (state.plant) return '<circle cx="' + p.x + '" cy="' + p.y + '" r="4.4" fill="#6b8f7c" opacity="' + o + '"/>';
    const dx = p.axis === 'h' ? 0 : 6;
    const dy = p.axis === 'h' ? 6 : 0;
    return '<g fill="#245b50" opacity="' + o + '"><circle cx="' + (p.x - dx) + '" cy="' + (p.y - dy) + '" r="3.2"/><circle cx="' + (p.x + dx) + '" cy="' + (p.y + dy) + '" r="3.2"/></g>';
  }

  function nucleus(cx, cy, rx, ry, o) {
    if (o <= 0.02) return '';
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="#e5f0ea" stroke="#6f9b88" stroke-width="2" stroke-dasharray="5 4" opacity="' + o + '"/>';
  }

  function spindle(x1, y1, x2, y2) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#8aafa3" stroke-width="1.5"/>';
  }

  function cloudSvg(cloud) {
    const o = cloud.o == null ? 1 : cloud.o;
    if (o < 0.02) return '';
    const colors = cloud.colors && cloud.colors.length ? cloud.colors : COLS;
    const bands = Math.max(2, Math.round((cloud.n || 32) / 9));
    const seed = cloud.seed || 1;
    let out = '<g opacity="' + o + '">';
    for (let i = 0; i < bands; i++) {
      const color = colors[i % colors.length];
      let d = '';
      const steps = 14;
      const turn = hash(seed * 11 + i) * Math.PI * 2;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const ang = turn + u * Math.PI * 2 * (1.05 + hash(seed + i) * 0.25);
        const rad = 0.18 + 0.58 * (0.35 + 0.65 * Math.abs(Math.sin(u * Math.PI * 3 + i)));
        const x = cloud.cx + Math.cos(ang) * cloud.rx * rad;
        const y = cloud.cy + Math.sin(ang * 0.92 + i * 0.4) * cloud.ry * rad;
        d += (s ? ' L ' : 'M ') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      out += '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".88"/>';
    }
    return out + '</g>';
  }

  function innerPad() {
    return state.plant ? 16 : 10;
  }

  function cellsClip(cells) {
    const pad = innerPad();
    const shapes = (cells || []).filter(cell => (cell.opacity == null ? 1 : cell.opacity) > 0.04).map(cell => {
      if (state.plant) {
        const x = cell.cx - cell.rx + pad, y = cell.cy - cell.ry + pad;
        return '<rect x="' + x + '" y="' + y + '" width="' + Math.max(8, (cell.rx - pad) * 2) + '" height="' + Math.max(8, (cell.ry - pad) * 2) + '" rx="8"/>';
      }
      return '<ellipse cx="' + cell.cx + '" cy="' + cell.cy + '" rx="' + Math.max(8, cell.rx - pad) + '" ry="' + Math.max(8, cell.ry - pad) + '"/>';
    }).join('');
    return shapes ? '<defs><clipPath id="insideCell">' + shapes + '</clipPath></defs>' : '';
  }

  function splitSvg(sp) {
    const p = clamp(sp.progress || 0);
    const o = sp.opacity == null ? 1 : sp.opacity;
    if (o < 0.02 || p < 0.02) return '';
    if (sp.kind === 'plate') {
      const mx = (sp.x1 + sp.x2) / 2, my = (sp.y1 + sp.y2) / 2;
      const xA = lerp(mx, sp.x1, p), yA = lerp(my, sp.y1, p);
      const xB = lerp(mx, sp.x2, p), yB = lerp(my, sp.y2, p);
      return '<line x1="' + xA.toFixed(1) + '" y1="' + yA.toFixed(1) + '" x2="' + xB.toFixed(1) + '" y2="' + yB.toFixed(1) + '" stroke="#5f7d45" stroke-width="10" stroke-linecap="butt" opacity="' + o + '"/><line x1="' + xA.toFixed(1) + '" y1="' + yA.toFixed(1) + '" x2="' + xB.toFixed(1) + '" y2="' + yB.toFixed(1) + '" stroke="#d7edc4" stroke-width="5" stroke-linecap="butt" opacity="' + o + '"/>';
    }
    const half = sp.plane === 'v' ? Math.min(36, sp.rx * 0.28) : Math.min(32, sp.ry * 0.34);
    if (sp.plane === 'v') {
      const reach = sp.ry * p;
      const topY = sp.cy - sp.ry + reach;
      const botY = sp.cy + sp.ry - reach;
      return '<path d="M' + (sp.cx - half) + ' ' + (sp.cy - sp.ry) + ' Q ' + sp.cx + ' ' + topY + ' ' + (sp.cx + half) + ' ' + (sp.cy - sp.ry) + '" fill="none" stroke="#245b50" stroke-width="3.5" opacity="' + o + '"/>' +
        '<path d="M' + (sp.cx - half) + ' ' + (sp.cy + sp.ry) + ' Q ' + sp.cx + ' ' + botY + ' ' + (sp.cx + half) + ' ' + (sp.cy + sp.ry) + '" fill="none" stroke="#245b50" stroke-width="3.5" opacity="' + o + '"/>';
    }
    const reach = sp.rx * p;
    const leftX = sp.cx - sp.rx + reach;
    const rightX = sp.cx + sp.rx - reach;
    const y = sp.cy;
    return '<path d="M' + (sp.cx - sp.rx) + ' ' + (y - half) + ' Q ' + leftX + ' ' + y + ' ' + (sp.cx - sp.rx) + ' ' + (y + half) + '" fill="none" stroke="#245b50" stroke-width="3.5" opacity="' + o + '"/>' +
      '<path d="M' + (sp.cx + sp.rx) + ' ' + (y - half) + ' Q ' + rightX + ' ' + y + ' ' + (sp.cx + sp.rx) + ' ' + (y + half) + '" fill="none" stroke="#245b50" stroke-width="3.5" opacity="' + o + '"/>';
  }

  function chiasmaSvg(m) {
    if (!m || m.o < 0.02) return '';
    return '<circle cx="' + m.x.toFixed(1) + '" cy="' + m.y.toFixed(1) + '" r="4.5" fill="none" stroke="#9b2c2c" stroke-width="2" opacity="' + m.o + '"/><text x="' + (m.x + 10).toFixed(1) + '" y="' + (m.y + 4).toFixed(1) + '" font-size="12" fill="#9b2c2c" opacity="' + m.o + '">chiasma</text>';
  }

  function c(spec, id, x, y, form, extra) {
    return Object.assign({ spec: spec, id: id, x: x, y: y, form: form }, extra || {});
  }

  function emptyScene() {
    return { cells: [], nuclei: [], poles: [], equators: [], chroms: [], clouds: [], splits: [], chiasma: null, extras: [], hideMainCells: false };
  }

  function caption(text) {
    return '<text x="340" y="22" text-anchor="middle" font-size="13" fill="#245b50">' + text + '</text>';
  }

  function divWord() {
    return state.plant ? 'Cell plate grows outwards' : 'Cleavage furrow pinches inwards from both sides';
  }

  function addCloud(scene, cx, cy, rx, ry, n, o, seed, colors) {
    scene.clouds.push({ cx: cx, cy: cy, rx: rx, ry: ry, n: n, o: o, seed: seed, colors: colors || COLS });
  }

  function addPole(scene, x, y, axis, opacity) {
    if (opacity < 0.02) return;
    scene.poles.push({ x: x, y: y, axis: axis, on: true, opacity: opacity });
  }

  function addSplit(scene, cell, plane, progress, opacity) {
    if (progress < 0.02 || opacity < 0.02) return;
    if (state.plant) {
      if (plane === 'v') {
        scene.splits.push({ kind: 'plate', progress: progress, opacity: opacity, x1: cell.cx, y1: cell.cy - cell.ry + 18, x2: cell.cx, y2: cell.cy + cell.ry - 18 });
      } else {
        scene.splits.push({ kind: 'plate', progress: progress, opacity: opacity, x1: cell.cx - cell.rx + 18, y1: cell.cy, x2: cell.cx + cell.rx - 18, y2: cell.cy });
      }
    } else {
      scene.splits.push({ kind: 'furrow', plane: plane, progress: progress, opacity: opacity, cx: cell.cx, cy: cell.cy, rx: cell.rx, ry: cell.ry });
    }
  }

  function crossOf(xLp, xLm, y, len, reach) {
    const mag = Math.hypot(ARM, len) || 1;
    const ex = ARM + (ARM / mag) * reach;
    const ey = -len - (len / mag) * reach;
    return { x: (xLp + ex + xLm - ex) / 2, y: y + ey };
  }

  /* Long ribbons that cross the nucleus the way the textbook prophase chromosomes do. */
  const LOOPS = [
    [[-44, -52], [-64, -16], [-16, -4], [-56, 18], [-10, 38], [-34, 56]],
    [[16, -56], [50, -26], [18, 0], [58, 20], [14, 42], [38, 56]],
    [[-60, 6], [-22, -42], [18, -50], [54, -10], [26, 24], [-10, 52], [-42, 26]],
    [[46, -34], [6, -48], [-38, -20], [-14, 8], [26, 16], [6, 48], [-30, 30]]
  ];
  const TANGLE = [
    { dx: -6, dy: -2, rot: -8, len: 28 },
    { dx: 8, dy: -4, rot: 12, len: 20 },
    { dx: 4, dy: 6, rot: 6, len: 28 },
    { dx: -8, dy: 4, rot: -10, len: 20 }
  ];

  function placeTangle(scene, cx, cy, specs, scale, opacity, idPrefix, sister) {
    specs.forEach((spec, i) => {
      const pose = TANGLE[i % TANGLE.length];
      scene.chroms.push(c(spec, idPrefix + i, cx + pose.dx * scale, cy + pose.dy * scale, 'rope', {
        loop: LOOPS[i % LOOPS.length], scale: scale, len: pose.len * scale, rot: pose.rot * 0.2,
        sister: sister || 0, twist: 1, opacity: opacity
      }));
    });
  }

  /* Four chromatids at each pole slide together and coil into the chromatin tangle. */
  function gatherPoles(scene, gather, coil) {
    MSPEC.forEach((spec, i) => {
      [
        { pole: 'N', y: 108, x0: MX[i] - 5, up: true },
        { pole: 'S', y: 204, x0: MX[i] + 5, up: false }
      ].forEach((end) => {
        const x = lerp(end.x0, CX, gather);
        if (coil < 0.98) {
          scene.chroms.push(c(spec, MID[i] + end.pole, x, end.y, 'v', {
            up: end.up, len: lerp(14, 8, coil), opacity: 1 - coil
          }));
        }
        if (coil > 0.02) {
          scene.chroms.push(c(spec, MID[i] + end.pole + 'c', x, end.y, 'rope', {
            loop: LOOPS[i], scale: lerp(0.1, 0.24, coil), sister: 0, twist: 1, opacity: coil
          }));
        }
      });
    });
  }

  /* Chromatids at one cell's two poles slide together and coil into chromatin. */
  function gatherPair(scene, cx, specs, xs, gather, coil, idPrefix, yN, yS) {
    [
      { pole: 'N', y: yN == null ? 112 : yN, sign: -1, up: true },
      { pole: 'S', y: yS == null ? 200 : yS, sign: 1, up: false }
    ].forEach((end) => {
      specs.forEach((spec, i) => {
        const x = lerp(xs[i] + end.sign * 4, cx, gather);
        const id = idPrefix + end.pole + i;
        if (coil < 0.98) {
          scene.chroms.push(c(spec, id, x, end.y, 'v', {
            up: end.up, len: lerp(12, 8, coil), opacity: 1 - coil, tip: vTip(spec, end.pole)
          }));
        }
        if (coil > 0.02) {
          scene.chroms.push(c(spec, id + 'c', x, end.y, 'rope', {
            loop: LOOPS[i], scale: lerp(0.08, 0.18, coil), sister: 0, twist: 1, opacity: coil
          }));
        }
      });
    });
  }

  function interphase(scene, n, text) {
    scene.cells = [Object.assign({}, CELL)];
    scene.nuclei.push({ cx: CX, cy: CY, rx: 96, ry: 64, o: 1 });
    const sister = clamp((n - 34) / 40);
    placeTangle(scene, CX, CY, MSPEC, 1, 1, 'c', sister);
    scene.extras.push(caption(text));
  }

  function sceneAt(index, phase) {
    const s = list()[index];
    const t = clamp(phase);
    const scene = emptyScene();
    const pair = daughters();
    const motion = s.motion;

    if (motion === 'g1') {
      interphase(scene, 34, 'Chromatin · one chromatid · DNA 2N');
    } else if (motion === 's') {
      interphase(scene, lerp(34, 74, t), 'Replication · second chromatid appears · 2N → 4N');
    } else if (motion === 'g2') {
      interphase(scene, 74, 'Duplicated chromatin · two chromatids · DNA 4N');
    } else if (motion === 'pro') {
      scene.cells = [Object.assign({}, CELL)];
      scene.nuclei.push({ cx: CX, cy: CY, rx: 96, ry: 64, o: 1 - t });
      const poleO = clamp((t - 0.4) / 0.35);
      addPole(scene, CX, 82, 'v', poleO);
      addPole(scene, CX, 230, 'v', poleO);
      MSPEC.forEach((spec, i) => {
        const pose = TANGLE[i];
        const x = lerp(CX + pose.dx, MPRO[i][0], t);
        const y = lerp(CY + pose.dy, MPRO[i][1], t);
        scene.chroms.push(c(spec, MID[i], x, y, 'rope', {
          loop: LOOPS[i],
          scale: lerp(1, 0.62, t),
          len: lerp(pose.len, MLEN[i], t),
          rot: lerp(pose.rot, 0, t),
          sister: 1,
          twist: 1 - t
        }));
        if (t > 0.55) {
          scene.extras.push(spindle(CX, 82, x, y), spindle(CX, 230, x, y));
        }
      });
    } else if (motion === 'meta') {
      scene.cells = [Object.assign({}, CELL)];
      addPole(scene, CX, 82, 'v', 1);
      addPole(scene, CX, 230, 'v', 1);
      scene.equators.push({ x1: 250, y1: CY, x2: 430, y2: CY, opacity: clamp(t * 1.4) });
      MSPEC.forEach((spec, i) => {
        const x = lerp(MPRO[i][0], MX[i], t);
        const y = lerp(MPRO[i][1], CY, t);
        scene.chroms.push(c(spec, MID[i], x, y, 'x', { len: MLEN[i] }));
        scene.extras.push(spindle(CX, 82, x, y), spindle(CX, 230, x, y));
      });
    } else if (motion === 'ana') {
      scene.cells = [Object.assign({}, CELL)];
      addPole(scene, CX, 82, 'v', 1);
      addPole(scene, CX, 230, 'v', 1);
      const pull = ease(t);
      MSPEC.forEach((spec, i) => {
        if (pull < 0.06) {
          scene.chroms.push(c(spec, MID[i], MX[i], CY, 'x', { len: MLEN[i] }));
          scene.extras.push(spindle(CX, 82, MX[i], CY), spindle(CX, 230, MX[i], CY));
          return;
        }
        const yN = lerp(CY, 108, pull);
        const yS = lerp(CY, 204, pull);
        const xN = MX[i] - lerp(0, 5, pull);
        const xS = MX[i] + lerp(0, 5, pull);
        scene.chroms.push(c(spec, MID[i] + 'N', xN, yN, 'v', { up: true, len: 14 }));
        scene.chroms.push(c(spec, MID[i] + 'S', xS, yS, 'v', { up: false, len: 14 }));
        scene.extras.push(spindle(CX, 82, xN, yN), spindle(CX, 230, xS, yS));
      });
    } else if (motion === 'telo') {
      scene.cells = [Object.assign({}, CELL)];
      scene.nuclei.push({ cx: CX, cy: 108, rx: 76, ry: 24, o: t }, { cx: CX, cy: 204, rx: 76, ry: 24, o: t });
      gatherPoles(scene, ease(t) * 0.7, clamp((t - 0.2) / 0.8) * 0.42);
      scene.extras.push(caption('Four chromatids gather into chromatin'));
    } else if (motion === 'cyto') {
      const u = ease(clamp((t - 0.58) / 0.42));
      if (1 - u > 0.02) scene.cells.push(Object.assign({}, CELL, { opacity: 1 - u }));
      if (u > 0.04) {
        scene.cells.push(
          { cx: CX, cy: lerp(CY, 108, u), rx: lerp(CELL.rx, 128, u), ry: lerp(CELL.ry, 46, u), opacity: u },
          { cx: CX, cy: lerp(CY, 204, u), rx: lerp(CELL.rx, 128, u), ry: lerp(CELL.ry, 46, u), opacity: u }
        );
      }
      scene.nuclei.push({ cx: CX, cy: 108, rx: 70, ry: 20, o: 1 }, { cx: CX, cy: 204, rx: 70, ry: 20, o: 1 });
      const joined = ease(clamp(t / 0.62));
      gatherPoles(scene, lerp(0.7, 1, joined), lerp(0.42, 1, joined));
      addSplit(scene, CELL, 'h', clamp(t / 0.58), t < 0.58 ? 1 : 1 - u);
      scene.extras.push(caption(divWord()));
    } else if (motion === 'pro1') {
      scene.cells = [Object.assign({}, CELL)];
      scene.nuclei.push({ cx: CX, cy: CY, rx: 96, ry: 64, o: 1 - t * 0.92 });
      const poleO = clamp((t - 0.45) / 0.4);
      addPole(scene, POLE_W, CY, 'h', poleO);
      addPole(scene, POLE_E, CY, 'h', poleO);
      const starts = [TANGLE[0], TANGLE[2], TANGLE[1], TANGLE[3]];
      const xLp = lerp(CX + starts[0].dx, PAIR.lp, t), xLm = lerp(CX + starts[1].dx, PAIR.lm, t);
      const xSw = lerp(CX + starts[2].dx, PAIR.sw, t), xSe = lerp(CX + starts[3].dx, PAIR.se, t);
      const yLp = lerp(CY + starts[0].dy, YL, t), yLm = lerp(CY + starts[1].dy, YL, t);
      const ySw = lerp(CY + starts[2].dy, YS, t), ySe = lerp(CY + starts[3].dy, YS, t);
      const reach = lerp(0, REACH, clamp((t - 0.35) / 0.65));
      const lenL = lerp(starts[0].len, LEN_L, t), lenS = lerp(starts[2].len, LEN_S, t);
      scene.chroms.push(c(pair.west[0], 'Lp', xLp, yLp, 'rope', { loop: LOOPS[0], scale: lerp(1, 0.55, t), len: lenL, reach: reach, tip: xTip(pair.west[0]), rot: lerp(starts[0].rot, 0, t), sister: 1, twist: 1 - t }));
      scene.chroms.push(c(pair.east[0], 'Lm', xLm, yLm, 'rope', { loop: LOOPS[2], scale: lerp(1, 0.55, t), len: lenL, reach: reach, tip: xTip(pair.east[0]), rot: lerp(starts[1].rot, 0, t), sister: 1, twist: 1 - t }));
      scene.chroms.push(c(pair.west[1], 'Sw', xSw, ySw, 'rope', { loop: LOOPS[1], scale: lerp(1, 0.5, t), len: lenS, rot: lerp(starts[2].rot, 0, t), sister: 1, twist: 1 - t }));
      scene.chroms.push(c(pair.east[1], 'Se', xSe, ySe, 'rope', { loop: LOOPS[3], scale: lerp(1, 0.5, t), len: lenS, rot: lerp(starts[3].rot, 0, t), sister: 1, twist: 1 - t }));
      if (t > 0.72) {
        const hit = crossOf(xLp, xLm, YL, lenL, reach);
        scene.chiasma = { x: hit.x, y: hit.y, o: clamp((t - 0.72) / 0.2) };
      }
    } else if (motion === 'meta1') {
      scene.cells = [Object.assign({}, CELL)];
      addPole(scene, POLE_W, CY, 'h', 1);
      addPole(scene, POLE_E, CY, 'h', 1);
      scene.equators.push({ x1: CX, y1: 72, x2: CX, y2: 240, opacity: 1 });
      const reach = REACH;
      scene.chroms.push(c(pair.west[0], 'Lp', PAIR.lp, YL, 'x', { len: LEN_L, reach: reach, tip: xTip(pair.west[0]) }));
      scene.chroms.push(c(pair.east[0], 'Lm', PAIR.lm, YL, 'x', { len: LEN_L, reach: reach, tip: xTip(pair.east[0]) }));
      scene.chroms.push(c(pair.west[1], 'Sw', PAIR.sw, YS, 'x', { len: LEN_S }));
      scene.chroms.push(c(pair.east[1], 'Se', PAIR.se, YS, 'x', { len: LEN_S }));
      scene.extras.push(spindle(POLE_W, CY, PAIR.lp, YL), spindle(POLE_W, CY, PAIR.sw, YS));
      scene.extras.push(spindle(POLE_E, CY, PAIR.lm, YL), spindle(POLE_E, CY, PAIR.se, YS));
      const hit = crossOf(PAIR.lp, PAIR.lm, YL, LEN_L, reach);
      scene.chiasma = { x: hit.x, y: hit.y, o: 1 };
    } else if (motion === 'ana1') {
      scene.cells = [Object.assign({}, CELL)];
      addPole(scene, POLE_W, CY, 'h', 1);
      addPole(scene, POLE_E, CY, 'h', 1);
      const pull = ease(t);
      const reach = lerp(REACH, 0, pull);
      if (pull < 0.35) scene.equators.push({ x1: CX, y1: 72, x2: CX, y2: 240, opacity: 1 - pull / 0.35 });
      const xLp = lerp(PAIR.lp, REST.lp[0], pull), xLm = lerp(PAIR.lm, REST.lm[0], pull);
      const xSw = lerp(PAIR.sw, REST.sw[0], pull), xSe = lerp(PAIR.se, REST.se[0], pull);
      scene.chroms.push(c(pair.west[0], 'Lp', xLp, YL, 'x', { len: LEN_L, reach: reach, tip: xTip(pair.west[0]) }));
      scene.chroms.push(c(pair.east[0], 'Lm', xLm, YL, 'x', { len: LEN_L, reach: reach, tip: xTip(pair.east[0]) }));
      scene.chroms.push(c(pair.west[1], 'Sw', xSw, YS, 'x', { len: LEN_S }));
      scene.chroms.push(c(pair.east[1], 'Se', xSe, YS, 'x', { len: LEN_S }));
      scene.extras.push(spindle(POLE_W, CY, xLp, YL), spindle(POLE_W, CY, xSw, YS));
      scene.extras.push(spindle(POLE_E, CY, xLm, YL), spindle(POLE_E, CY, xSe, YS));
      if (pull < 0.85) {
        const hit = crossOf(xLp, xLm, YL, LEN_L, reach);
        scene.chiasma = { x: hit.x, y: hit.y, o: 1 - pull };
      }
    } else if (motion === 'telo1' || motion === 'cyto1') {
      const splitting = motion === 'cyto1';
      const u = splitting ? ease(clamp((t - 0.42) / 0.58)) : 0;
      const parentO = splitting ? 1 - u : 1;
      if (parentO > 0.02) scene.cells.push(Object.assign({}, CELL, { opacity: parentO }));
      const west = { cx: lerp(CX, WX, u), cy: CY, rx: lerp(CELL.rx, 108, u), ry: lerp(CELL.ry, 100, u), opacity: splitting ? Math.max(u, 0.001) : 0 };
      const east = { cx: lerp(CX, EX, u), cy: CY, rx: west.rx, ry: west.ry, opacity: west.opacity };
      if (splitting && u > 0.04) {
        scene.cells.push(west, east);
      }
      const ncxW = lerp(238, WX, u), ncxE = lerp(442, EX, u);
      const nrx = lerp(48, 62, splitting ? u : 0);
      scene.nuclei.push({ cx: ncxW, cy: CY, rx: nrx, ry: 64, o: splitting ? 1 : t });
      scene.nuclei.push({ cx: ncxE, cy: CY, rx: nrx, ry: 64, o: splitting ? 1 : t });
      scene.chroms.push(c(pair.west[0], 'Lp', REST.lp[0], REST.lp[1], 'x', { len: LEN_L, tip: xTip(pair.west[0]) }));
      scene.chroms.push(c(pair.east[0], 'Lm', REST.lm[0], REST.lm[1], 'x', { len: LEN_L, tip: xTip(pair.east[0]) }));
      scene.chroms.push(c(pair.west[1], 'Sw', REST.sw[0], REST.sw[1], 'x', { len: LEN_S }));
      scene.chroms.push(c(pair.east[1], 'Se', REST.se[0], REST.se[1], 'x', { len: LEN_S }));
      if (splitting) {
        const grow = clamp(t / 0.42);
        const fade = t < 0.42 ? 1 : 1 - u;
        addSplit(scene, CELL, 'v', grow, fade);
        scene.extras.push(caption(divWord() + ' · two haploid cells'));
        scene.extras.push('<text x="' + WX + '" y="308" text-anchor="middle" font-size="14" fill="#245b50" opacity="' + u + '">n</text>');
        scene.extras.push('<text x="' + EX + '" y="308" text-anchor="middle" font-size="14" fill="#245b50" opacity="' + u + '">n</text>');
      }
    } else if (motion === 'pro2' || motion === 'meta2') {
      const lining = motion === 'meta2';
      const k = lining ? t : 0;
      scene.cells = [
        { cx: WX, cy: CY, rx: 108, ry: 100 },
        { cx: EX, cy: CY, rx: 108, ry: 100 }
      ];
      [{ cx: WX, specs: pair.west, xs: [REST.lp[0], REST.sw[0]], ys: [REST.lp[1], REST.sw[1]], seed: 21 },
      { cx: EX, specs: pair.east, xs: [REST.lm[0], REST.se[0]], ys: [REST.lm[1], REST.se[1]], seed: 22 }].forEach((cell) => {
        const nuc = lining ? 0 : 1 - t;
        scene.nuclei.push({ cx: cell.cx, cy: CY, rx: 62, ry: 64, o: nuc });
        const poleO = lining ? 1 : clamp((t - 0.2) / 0.45);
        addPole(scene, cell.cx, 82, 'v', poleO);
        addPole(scene, cell.cx, 230, 'v', poleO);
        if (lining) scene.equators.push({ x1: cell.cx - 56, y1: CY, x2: cell.cx + 56, y2: CY, opacity: clamp(t * 1.3) });
        cell.specs.forEach((spec, i) => {
          const x = cell.xs[i];
          const y = lerp(cell.ys[i], CY, k);
          scene.chroms.push(c(spec, cell.cx + '-' + i, x, y, 'x', { len: i === 0 ? LEN_L : LEN_S, tip: i === 0 ? xTip(spec) : null }));
          if ((lining || t > 0.45) && poleO > 0.2) {
            scene.extras.push(spindle(cell.cx, 82, x, y), spindle(cell.cx, 230, x, y));
          }
        });
        scene.extras.push('<text x="' + cell.cx + '" y="308" text-anchor="middle" font-size="14" fill="#245b50">n</text>');
      });
    } else if (motion === 'ana2') {
      scene.cells = [
        { cx: WX, cy: CY, rx: 108, ry: 100 },
        { cx: EX, cy: CY, rx: 108, ry: 100 }
      ];
      const pull = ease(t);
      [{ cx: WX, specs: pair.west, xs: [REST.lp[0], REST.sw[0]] },
      { cx: EX, specs: pair.east, xs: [REST.lm[0], REST.se[0]] }].forEach((cell) => {
        addPole(scene, cell.cx, 82, 'v', 1);
        addPole(scene, cell.cx, 230, 'v', 1);
        scene.extras.push('<text x="' + cell.cx + '" y="308" text-anchor="middle" font-size="14" fill="#245b50">n</text>');
        cell.specs.forEach((spec, i) => {
          const len0 = i === 0 ? LEN_L : LEN_S;
          if (pull < 0.06) {
            scene.chroms.push(c(spec, cell.cx + 'X' + i, cell.xs[i], CY, 'x', { len: len0, tip: i === 0 ? xTip(spec) : null }));
            scene.extras.push(spindle(cell.cx, 82, cell.xs[i], CY), spindle(cell.cx, 230, cell.xs[i], CY));
            return;
          }
          const xN = cell.xs[i] - lerp(0, 4, pull);
          const xS = cell.xs[i] + lerp(0, 4, pull);
          const yN = lerp(CY, 112, pull);
          const yS = lerp(CY, 200, pull);
          scene.chroms.push(c(spec, cell.cx + 'N' + i, xN, yN, 'v', { up: true, len: 12, tip: i === 0 ? vTip(spec, 'N') : null }));
          scene.chroms.push(c(spec, cell.cx + 'S' + i, xS, yS, 'v', { up: false, len: 12, tip: i === 0 ? vTip(spec, 'S') : null }));
          scene.extras.push(spindle(cell.cx, 82, xN, yN), spindle(cell.cx, 230, xS, yS));
        });
      });
    } else if (motion === 'telo2') {
      scene.cells = [
        { cx: WX, cy: CY, rx: 108, ry: 100 },
        { cx: EX, cy: CY, rx: 108, ry: 100 }
      ];
      const gather = ease(t) * 0.7;
      const coil = clamp((t - 0.2) / 0.8) * 0.42;
      [{ cx: WX, specs: pair.west, xs: [REST.lp[0], REST.sw[0]] },
      { cx: EX, specs: pair.east, xs: [REST.lm[0], REST.se[0]] }].forEach((cell) => {
        scene.nuclei.push({ cx: cell.cx, cy: 112, rx: 48, ry: 18, o: t }, { cx: cell.cx, cy: 200, rx: 48, ry: 18, o: t });
        gatherPair(scene, cell.cx, cell.specs, cell.xs, gather, coil, String(cell.cx));
      });
      scene.extras.push(caption('Chromatids gather into chromatin'));
    } else if (motion === 'cyto2') {
      const u = ease(clamp((t - 0.45) / 0.55));
      const grow = clamp(t / 0.45);
      const fade = t < 0.45 ? 1 : 1 - u;
      const joined = ease(clamp(t / 0.62));
      [{ cx: WX, specs: pair.west, xs: [REST.lp[0], REST.sw[0]] },
      { cx: EX, specs: pair.east, xs: [REST.lm[0], REST.se[0]] }].forEach((cell) => {
        const parent = { cx: cell.cx, cy: CY, rx: 108, ry: 100, opacity: 1 - u };
        if (parent.opacity > 0.02) scene.cells.push(parent);
        addSplit(scene, { cx: cell.cx, cy: CY, rx: 108, ry: 100 }, 'h', grow, fade);
        [{ cy: 108 }, { cy: 204 }].forEach((end) => {
          if (u > 0.05) scene.cells.push({ cx: cell.cx, cy: end.cy, rx: 90, ry: lerp(42, 38, u), opacity: u });
          scene.nuclei.push({ cx: cell.cx, cy: end.cy, rx: 48, ry: 16, o: 1 });
        });
        gatherPair(scene, cell.cx, cell.specs, cell.xs, lerp(0.7, 1, joined), lerp(0.42, 1, joined), String(cell.cx), lerp(112, 108, joined), lerp(200, 204, joined));
      });
      scene.extras.push(caption(divWord() + ' · four haploid cells'));
    }
    return scene;
  }

  function blendList(aList, bList, eu, mix, fadeA, fadeB) {
    const n = Math.max(aList.length, bList.length);
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = aList[i], b = bList[i];
      if (a && b) out.push(mix(a, b, eu));
      else if (a) out.push(fadeA(a, eu));
      else if (b) out.push(fadeB(b, eu));
    }
    return out;
  }

  function blendScenes(A, B, u) {
    const eu = ease(u);
    const out = emptyScene();
    out.hideMainCells = u > 0.5 ? B.hideMainCells : A.hideMainCells;
    out.cells = blendList(A.cells, B.cells, eu, (a, b) => ({
      cx: lerp(a.cx, b.cx, eu), cy: lerp(a.cy, b.cy, eu), rx: lerp(a.rx, b.rx, eu), ry: lerp(a.ry, b.ry, eu),
      opacity: lerp(a.opacity == null ? 1 : a.opacity, b.opacity == null ? 1 : b.opacity, eu)
    }), (a, eu2) => Object.assign({}, a, { opacity: (a.opacity == null ? 1 : a.opacity) * (1 - eu2) }),
      (b, eu2) => Object.assign({}, b, { opacity: (b.opacity == null ? 1 : b.opacity) * eu2 }));
    const pairChrom = (a, b) => ({
      id: a.id || b.id,
      spec: eu < 0.45 ? a.spec : b.spec,
      x: lerp(a.x, b.x, eu), y: lerp(a.y, b.y, eu),
      form: eu < 0.45 ? a.form : b.form,
      rot: lerp(a.rot || 0, b.rot || 0, eu),
      len: lerp(a.len || 30, b.len || 30, eu),
      up: eu < 0.45 ? a.up : b.up,
      tip: eu < 0.45 ? (a.tip || null) : (b.tip || null),
      reach: lerp(a.reach || 0, b.reach || 0, eu),
      bend: lerp(a.bend || 0, b.bend || 0, eu),
      sister: lerp(a.sister || 0, b.sister || 0, eu),
      scale: lerp(a.scale == null ? 1 : a.scale, b.scale == null ? 1 : b.scale, eu),
      loop: eu < 0.45 ? (a.loop || null) : (b.loop || null),
      twist: lerp(a.twist || 0, b.twist || 0, eu),
      spread: lerp(a.spread != null ? a.spread : 8, b.spread != null ? b.spread : 8, eu),
      phase: lerp(a.phase || 0, b.phase || 0, eu),
      opacity: lerp(a.opacity == null ? 1 : a.opacity, b.opacity == null ? 1 : b.opacity, eu)
    });
    out.chroms = blendList(A.chroms, B.chroms, eu, pairChrom,
      (a, eu2) => Object.assign({}, a, { opacity: (a.opacity == null ? 1 : a.opacity) * (1 - eu2) }),
      (b, eu2) => Object.assign({}, b, { opacity: (b.opacity == null ? 1 : b.opacity) * eu2 }));
    out.nuclei = blendList(A.nuclei, B.nuclei, eu, (a, b) => ({
      cx: lerp(a.cx, b.cx, eu), cy: lerp(a.cy, b.cy, eu), rx: lerp(a.rx, b.rx, eu), ry: lerp(a.ry, b.ry, eu), o: lerp(a.o, b.o, eu)
    }), (a, eu2) => Object.assign({}, a, { o: a.o * (1 - eu2) }), (b, eu2) => Object.assign({}, b, { o: b.o * eu2 }));
    out.poles = blendList(A.poles, B.poles, eu, (a, b) => ({
      x: lerp(a.x, b.x, eu), y: lerp(a.y, b.y, eu), axis: eu < 0.5 ? a.axis : b.axis, on: true,
      opacity: lerp(a.opacity == null ? 1 : a.opacity, b.opacity == null ? 1 : b.opacity, eu)
    }), (a, eu2) => Object.assign({}, a, { opacity: (a.opacity == null ? 1 : a.opacity) * (1 - eu2) }),
      (b, eu2) => Object.assign({}, b, { opacity: (b.opacity == null ? 1 : b.opacity) * eu2 }));
    out.equators = blendList(A.equators, B.equators, eu, (a, b) => ({
      x1: lerp(a.x1, b.x1, eu), y1: lerp(a.y1, b.y1, eu), x2: lerp(a.x2, b.x2, eu), y2: lerp(a.y2, b.y2, eu),
      opacity: lerp(a.opacity == null ? 1 : a.opacity, b.opacity == null ? 1 : b.opacity, eu)
    }), (a, eu2) => Object.assign({}, a, { opacity: (a.opacity == null ? 1 : a.opacity) * (1 - eu2) }),
      (b, eu2) => Object.assign({}, b, { opacity: (b.opacity == null ? 1 : b.opacity) * eu2 }));
    out.clouds = blendList(A.clouds, B.clouds, eu, (a, b) => ({
      cx: lerp(a.cx, b.cx, eu), cy: lerp(a.cy, b.cy, eu), rx: lerp(a.rx, b.rx, eu), ry: lerp(a.ry, b.ry, eu),
      n: lerp(a.n, b.n, eu), o: lerp(a.o, b.o, eu), seed: eu < 0.5 ? a.seed : b.seed,
      colors: eu < 0.5 ? a.colors : b.colors
    }), (a, eu2) => Object.assign({}, a, { o: a.o * (1 - eu2) }), (b, eu2) => Object.assign({}, b, { o: b.o * eu2 }));
    out.splits = blendList(A.splits, B.splits, eu, (a, b) => Object.assign({}, eu < 0.5 ? a : b, {
      progress: lerp(a.progress || 0, b.progress || 0, eu),
      opacity: lerp(a.opacity == null ? 1 : a.opacity, b.opacity == null ? 1 : b.opacity, eu),
      x1: lerp(a.x1 || a.cx || 0, b.x1 || b.cx || 0, eu),
      y1: lerp(a.y1 || a.cy || 0, b.y1 || b.cy || 0, eu),
      x2: lerp(a.x2 || a.cx || 0, b.x2 || b.cx || 0, eu),
      y2: lerp(a.y2 || a.cy || 0, b.y2 || b.cy || 0, eu),
      cx: lerp(a.cx || 0, b.cx || 0, eu), cy: lerp(a.cy || 0, b.cy || 0, eu),
      rx: lerp(a.rx || 0, b.rx || 0, eu), ry: lerp(a.ry || 0, b.ry || 0, eu)
    }), (a, eu2) => Object.assign({}, a, { opacity: (a.opacity == null ? 1 : a.opacity) * (1 - eu2) }),
      (b, eu2) => Object.assign({}, b, { opacity: (b.opacity == null ? 1 : b.opacity) * eu2 }));
    if (A.chiasma || B.chiasma) {
      const a = A.chiasma || { x: B.chiasma.x, y: B.chiasma.y, o: 0 };
      const b = B.chiasma || { x: A.chiasma.x, y: A.chiasma.y, o: 0 };
      out.chiasma = { x: lerp(a.x, b.x, eu), y: lerp(a.y, b.y, eu), o: lerp(a.o, b.o, eu) };
    }
    out.extras = eu < 0.5 ? A.extras.slice() : B.extras.slice();
    return out;
  }

  const PHASE_BLEND = { meta: 'ana', meta1: 'ana1', meta2: 'ana2' };

  function currentScene() {
    if (state.blend && state.blend.u < 1) {
      const u = ease(state.blend.u);
      const fromItem = list()[state.blend.from];
      const toItem = list()[state.blend.to];
      if (PHASE_BLEND[fromItem.motion] === toItem.motion) return sceneAt(state.blend.to, u);
      return blendScenes(sceneAt(state.blend.from, 1), sceneAt(state.blend.to, 1), u);
    }
    return sceneAt(state.index, state.t);
  }

  function sceneToSvg(s, title) {
    const under = [], labels = [];
    (s.extras || []).forEach(bit => (bit.indexOf('<text') === 0 ? labels : under).push(bit));
    let svg = cellsClip(s.cells);
    if (!s.hideMainCells) svg += s.cells.map(cell => cellShape(cell.cx, cell.cy, cell.rx, cell.ry, cell.opacity)).join('');
    svg += (s.splits || []).filter(sp => sp.kind === 'plate').map(splitSvg).join('');
    s.nuclei.forEach(n => { svg += nucleus(n.cx, n.cy, n.rx, n.ry, n.o); });
    svg += '<g clip-path="url(#insideCell)">' + (s.clouds || []).map(cloudSvg).join('');
    (s.equators || []).forEach(eq => {
      const o = eq.opacity == null ? 1 : eq.opacity;
      if (o > 0.02) svg += '<line x1="' + eq.x1 + '" y1="' + eq.y1 + '" x2="' + eq.x2 + '" y2="' + eq.y2 + '" stroke="#c4b48a" stroke-width="2" stroke-dasharray="6 6" opacity="' + o + '"/>';
    });
    (s.poles || []).forEach(p => { svg += poleMark(p); });
    svg += (s.splits || []).filter(sp => sp.kind === 'furrow').map(splitSvg).join('');
    svg += under.join('') + s.chroms.map(chromosome).join('') + chiasmaSvg(s.chiasma) + '</g>' + labels.join('');
    return '<svg viewBox="0 0 680 320" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + title + '">' + svg + '</svg>';
  }

  function mapSvg() {
    const items = list();
    const n = items.length;
    const cx = 250, cy = 210, r = 150;
    let marks = '';
    const pts = items.map((item, i) => {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, item, i };
    });
    let path = '';
    pts.forEach((p, i) => { path += (i ? ' L ' : 'M ') + p.x + ' ' + p.y; });
    path += ' Z';
    const here = pts[state.index];
    pts.forEach((p, i) => {
      const on = i === state.index;
      const fs = p.item.mark.length > 4 ? 7 : (p.item.mark.length > 3 ? 8 : 10);
      marks += '<g data-stop="' + i + '" style="cursor:pointer"><circle cx="' + p.x + '" cy="' + p.y + '" r="' + (on ? 20 : 16) + '" fill="' + (on ? '#1c1917' : '#fffdf8') + '" stroke="#1c1917" stroke-width="2"/><text x="' + p.x + '" y="' + (p.y + 4) + '" text-anchor="middle" font-size="' + fs + '" fill="' + (on ? '#fffdf8' : '#1c1917') + '" font-weight="800">' + p.item.mark + '</text></g>';
    });
    return '<svg viewBox="0 0 500 420" preserveAspectRatio="xMidYMid meet">' +
      '<text x="250" y="28" text-anchor="middle" font-size="16" fill="#245b50">' + (state.mode === 'mitosis' ? 'Mitotic journey' : 'Meiotic journey') + '</text>' +
      '<path d="' + path + '" fill="none" stroke="#c4b48a" stroke-width="8"/>' +
      '<text x="250" y="206" text-anchor="middle" font-size="13" fill="#8a7040">interphase G1·S·G2</text>' +
      marks + '<circle cx="' + here.x + '" cy="' + here.y + '" r="7" fill="#ef9f3d" stroke="#fff" stroke-width="3"/></svg>';
  }

  function countSvg() {
    const s = stage();
    return '<svg viewBox="0 0 500 420"><text x="40" y="48" font-size="18">Counts · 此站數目</text>' +
      '<text x="40" y="100" font-size="16">Chromosomes  ' + s.chr + '</text>' +
      '<text x="40" y="140" font-size="16">Chromatids  ' + s.ctd + '</text>' +
      '<text x="40" y="180" font-size="16">DNA  ' + s.dna + '</text>' +
      '<text x="40" y="240" font-size="14" fill="#57534e">Diagram 2n=4 · onion root 2n=16 see Intensive p.4, p.13–15.</text>' +
      '<text x="40" y="280" font-size="14" fill="#245b50">' + REV + '</text></svg>';
  }

  function dnaAmount(motion, t) {
    if (motion === 'g1') return 2;
    if (motion === 's') return 2 + 2 * clamp(t);
    if (motion === 'cyto') return 2;
    if (motion === 'telo1' || motion === 'cyto1' || motion === 'pro2' || motion === 'meta2' || motion === 'ana2') return 2;
    if (motion === 'telo2' || motion === 'cyto2') return 1;
    return 4;
  }

  function graphSvg() {
    const items = list();
    const mei = state.mode === 'meiosis';
    const left = 58, right = 470, top = 56, bot = 300;
    const yOf = v => bot - ((v - 1) / 3) * (bot - top);
    const xOf = i => left + (i / Math.max(1, items.length - 1)) * (right - left);
    let d = '';
    items.forEach((item, i) => {
      const t = i === state.index ? (state.blend ? 1 : state.t) : 1;
      const x = xOf(i), y = yOf(dnaAmount(item.motion, i === state.index ? t : 1));
      d += (i ? ' L ' : 'M ') + x.toFixed(1) + ' ' + y.toFixed(1);
    });
    const hereX = xOf(state.index);
    const hereY = yOf(dnaAmount(stage().motion, state.blend ? 1 : state.t));
    const ticks = mei
      ? [[0, 'G1'], [1, 'S'], [3, 'P-I'], [5, 'A-I'], [7, 'Cy-I'], [9, 'M-II'], [11, 'T-II'], [12, 'Cy-II']]
      : [[0, 'G1'], [1, 'S'], [2, 'G2'], [3, 'Pro'], [4, 'Meta'], [5, 'Ana'], [6, 'Telo'], [7, 'Cyto']];
    let labels = '';
    ticks.forEach(row => {
      if (row[0] > items.length - 1) return;
      labels += '<text x="' + xOf(row[0]).toFixed(1) + '" y="324" text-anchor="middle" font-size="11" fill="#57534e">' + row[1] + '</text>';
    });
    return '<svg viewBox="0 0 500 360" preserveAspectRatio="xMidYMid meet">' +
      '<text x="250" y="24" text-anchor="middle" font-size="15" fill="#245b50">' + (mei ? 'Meiosis DNA graph · 減數 DNA 圖' : 'Mitosis DNA graph · 有絲 DNA 圖') + '</text>' +
      '<line x1="' + left + '" y1="' + top + '" x2="' + left + '" y2="' + bot + '" stroke="#1c1917" stroke-width="1.5"/>' +
      '<line x1="' + left + '" y1="' + bot + '" x2="' + right + '" y2="' + bot + '" stroke="#1c1917" stroke-width="1.5"/>' +
      [1, 2, 4].map(v => '<line x1="' + left + '" y1="' + yOf(v) + '" x2="' + right + '" y2="' + yOf(v) + '" stroke="#e4dccb" stroke-width="1"/><text x="48" y="' + (yOf(v) + 4) + '" text-anchor="end" font-size="12" fill="#245b50">' + (v === 1 ? 'N' : v === 2 ? '2N' : '4N') + '</text>').join('') +
      '<path d="' + d + '" fill="none" stroke="#c41e3a" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="' + hereX.toFixed(1) + '" cy="' + hereY.toFixed(1) + '" r="7" fill="#ef9f3d" stroke="#fff" stroke-width="2"/>' +
      labels +
      '<text x="250" y="348" text-anchor="middle" font-size="12" fill="#57534e">Rise = S replication · fall = cell splits · orange = this stop</text>' +
      '</svg>';
  }

  function renderPanelSwitches() {
    const bar = $('panelSwitches');
    bar.innerHTML = PANELS.map(p =>
      '<button type="button" data-panel="' + p.id + '" aria-pressed="' + !!state.panels[p.id] + '">' + p.label + '</button>'
    ).join('');
    document.querySelectorAll('.workspace-panel').forEach(el => {
      const id = el.dataset.panel;
      el.hidden = id && state.panels[id] === false;
      el.style.removeProperty('grid-column');
    });
    fitWorkspace();
  }

  function goldenColumns(n, w, h) {
    if (n <= 1) return 1;
    let best = 1, bestScore = Infinity;
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const aspect = (w / cols) / (h / rows);
      const score = Math.abs(Math.log(aspect / PHI));
      if (score < bestScore) { bestScore = score; best = cols; }
    }
    if (w < 560 && best > 2) best = 2;
    if (w < 420) best = n > 3 ? 2 : 1;
    return best;
  }

  function fitWorkspace() {
    const space = $('workspace');
    if (!space) return;
    const selected = PANELS.filter(p => state.panels[p.id]);
    const n = selected.length;
    const coreOn = CORE.every(id => state.panels[id]);
    space.classList.remove('single', 'golden', 'designed', 'has-photo', 'has-graph');
    space.style.removeProperty('--cols');
    space.style.removeProperty('--rows');
    document.querySelectorAll('.workspace-panel').forEach(el => el.style.removeProperty('grid-column'));
    if (n <= 1) {
      space.classList.add('single');
      return;
    }
    if (coreOn && !(state.panels.photo && state.panels.graph)) {
      space.classList.add('designed');
      if (state.panels.photo) space.classList.add('has-photo');
      if (state.panels.graph) space.classList.add('has-graph');
      return;
    }
    const w = Math.max(1, space.clientWidth);
    const h = Math.max(1, space.clientHeight);
    const cols = goldenColumns(n, w, h);
    const rows = Math.max(1, Math.ceil(n / cols));
    space.classList.add('golden');
    space.style.setProperty('--cols', String(cols));
    space.style.setProperty('--rows', String(rows));
    if (n > 1 && n % cols) {
      const vis = [...space.querySelectorAll('.workspace-panel')].filter(el => !el.hidden);
      const last = vis[vis.length - 1];
      if (last) last.style.setProperty('grid-column', 'span ' + (cols - (n % cols) + 1));
    }
  }

  function syncMapTabs() {
    if (state.view === 'photo') state.view = 'map';
    document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('active', tab.dataset.mapView === state.view));
    $('mapView').hidden = state.view !== 'map';
    $('countView').hidden = state.view !== 'counts';
  }

  function renderPhoto() {
    const ANIMAL_SHOTS = {
      g1: [P + 'animal-interphase.png', 'Animal cell ×1000 · irregular rounded interphase cell'],
      s: [P + 'animal-interphase.png', 'Animal cell ×1000 · S phase chromatin'],
      g2: [P + 'animal-interphase.png', 'Animal cell ×1000 · G2 nucleus before division'],
      meta: [P + 'animal-metaphase.png', 'Animal cell ×1000 · metaphase with spindle asters'],
      telo: [P + 'animal-telophase.png', 'Animal cell ×1000 · telophase with cleavage furrow'],
      cyto: [P + 'animal-cytokinesis.png', 'Animal cell ×1000 · cytokinesis two daughter cells']
    };
    const ANIMAL_MEIOSIS_SHOTS = {
      g1: [P + 'animal-interphase.png', 'Animal cell ×1000 · irregular rounded interphase cell'],
      s: [P + 'animal-interphase.png', 'Animal cell ×1000 · S phase chromatin'],
      g2: [P + 'animal-interphase.png', 'Animal cell ×1000 · G2 nucleus before meiosis'],
      pro1: [P + 'animal-mei-pro1.png', 'Animal cell ×1000 · irregular rounded prophase I'],
      meta1: [P + 'animal-metaphase.png', 'Animal cell ×1000 · metaphase I · chromosomes tightly aligned at equator'],
      ana1: [P + 'animal-mei-ana1.png', 'Animal cell ×1000 · irregular oval anaphase I'],
      telo1: [P + 'animal-telophase.png', 'Animal cell ×1000 · telophase I with cleavage furrow'],
      cyto1: [P + 'animal-cytokinesis.png', 'Animal cell ×1000 · cytokinesis I two haploid daughter cells'],
      pro2: [P + 'animal-mei-pro2.png', 'Animal cells ×1000 · prophase II · two haploid cells'],
      meta2: [P + 'animal-mei-meta2.png', 'Animal cells ×1000 · metaphase II · two haploid cells'],
      ana2: [P + 'animal-mei-ana2.png', 'Animal cells ×1000 · anaphase II · two haploid cells'],
      telo2: [P + 'animal-mei-telo2.png', 'Animal cells ×1000 · telophase II · two dividing cells (4 nuclei)'],
      cyto2: [P + 'animal-mei-cyto2.png', 'Animal cells ×1000 · cytokinesis II · four haploid daughter cells']
    };
    const rawPack = (PHOTOS[state.mode] || {})[stage().id];
    const aniHit = !state.plant && (state.mode === 'mitosis' ? ANIMAL_SHOTS[stage().id] : ANIMAL_MEIOSIS_SHOTS[stage().id]);
    const pack = aniHit ? { lead: rawPack ? rawPack.lead : '', shots: [aniHit] } : rawPack;
    const box = $('photoView');
    if (!pack) { box.innerHTML = ''; return; }
    const n = pack.shots.length;
    box.innerHTML = '<div class="photo-wrap"><p class="photo-lead">' + pack.lead + '</p><div class="photo-grid n' + n + '">' +
      pack.shots.map(shot => '<figure class="photo-fig"><div class="photo-img-wrap"><img src="' + photoSrc(shot[0]) + '" alt="' + shot[1] + '" decoding="async" loading="eager"></div><figcaption>' + shot[1] + '</figcaption></figure>').join('') +
      '</div></div>';
  }

  function renderTags() {
    $('modeTags').innerHTML =
      '<button type="button" data-mode="mitosis" aria-pressed="' + (state.mode === 'mitosis') + '">Mitotic 有絲 · 2n→2n</button>' +
      '<button type="button" data-mode="meiosis" aria-pressed="' + (state.mode === 'meiosis') + '">Meiotic 減數 · 2n→n</button>';
    $('cellTags').innerHTML =
      '<button type="button" data-cell="animal" aria-pressed="' + (!state.plant) + '">Animal 動物</button>' +
      '<button type="button" data-cell="plant" aria-pressed="' + state.plant + '">Plant 植物</button>' +
      (state.mode === 'meiosis' ? '<button type="button" id="flipBtn" aria-pressed="' + state.flip + '">換向 assortment</button>' : '');
    const now = stage().status;
    $('statusTags').innerHTML = STATUS.filter(tag => state.mode === 'meiosis' || tag.id !== 'pair').map(tag =>
      '<button type="button" data-status="' + tag.id + '" class="' + (now.includes(tag.id) ? 'on' : '') + '" aria-pressed="' + now.includes(tag.id) + '">' + tag.label + '</button>'
    ).join('');
  }

  function renderStops() {
    const items = list();
    $('stops').style.gridTemplateColumns = 'repeat(' + items.length + ', minmax(0, 1fr))';
    $('stops').innerHTML = items.map((item, i) =>
      '<button class="stop' + (i === state.index ? ' active' : '') + '" type="button" data-stop="' + i + '"><b>' + item.mark + '</b><small>' + item.zh + '</small></button>'
    ).join('');
    $('journey').max = String(items.length - 1);
    const blendOffset = state.blend ? state.blend.u * 0.99 : clamp(state.t) * 0.99;
    $('journey').value = String(state.index + blendOffset);
  }

  function factsFor(s) {
    return (s.facts || []).map(row => typeof row === 'function' ? row(state.plant) : row);
  }

  function renderCopy() {
    const s = stage();
    $('mapTitle').textContent = state.mode === 'mitosis' ? 'Mitotic cycle · 有絲細胞週期' : 'Meiotic cycle · 減數細胞週期';
    $('mechanismTitle').textContent = s.title;
    $('mechanismBadge').textContent = s.badge + (state.plant ? ' · plant' : ' · animal');
    $('descriptionRef').textContent = 'NOTES · ' + s.ref;
    $('descriptionCounter').textContent = (state.index + 1) + ' / ' + list().length;
    if ($('photoCounter')) $('photoCounter').textContent = (state.index + 1) + ' / ' + list().length;
    const facts = factsFor(s);
    $('descriptionTitle').textContent = s.en + ' · ' + s.zh;
    $('descriptionEn').innerHTML = facts.map(row => '<li><span class="fact-en">' + row[0] + '</span><span class="fact-zh">' + row[1] + '</span></li>').join('');
    $('phaseCaption').textContent = state.blend
      ? 'Moving to next stop · 移向下站 ' + Math.round(state.blend.u * 100) + '%'
      : ((state.plant ? 'Plant · ' : 'Animal · ') + s.motion);
    $('sliderHint').textContent = s.mark + ' · ' + s.zh + ' · ' + s.en;
    if ($('statusHint')) $('statusHint').textContent = s.mark + ' · ' + s.en;
    $('mapNote').textContent = 'Revision Ch10 + Intensive + Ch12. Click ring or route stops. Chromosomes glide between steps. · 修訂 Ch10 完整步驟；切換站時染色體會移動。';
    $('mapLegend').innerHTML = '<span><i class="swatch" style="background:#ef9f3d"></i>current</span>';
    $('stats').innerHTML = [
      ['Chromosomes', s.chr, '2n=4 model'],
      ['Chromatids', s.ctd, ''],
      ['DNA', s.dna, ''],
      ['Image', s.image, state.plant ? 'plant' : 'animal']
    ].map(row => '<div class="stat"><span class="label">' + row[0] + '</span><span class="value">' + row[1] + '</span><span class="zh">' + row[2] + '</span></div>').join('');
    $('motionBullets').innerHTML = factsFor(s).map(row => '<li>' + row[0] + '</li>').join('');
  }

  function renderFrame() {
    $('mapView').innerHTML = mapSvg();
    $('countView').innerHTML = countSvg();
    if ($('graphView')) $('graphView').innerHTML = graphSvg();
    if ($('graphHint')) $('graphHint').textContent = stage().mark + ' · DNA ' + stage().dna;
    syncMapTabs();
    $('mechanismScreen').innerHTML = sceneToSvg(currentScene(), stage().title);
    renderPhoto();
    const busy = state.motionOn;
    $('motionPause').textContent = busy ? '❚❚ Pause' : '▶ Animate';
    $('playBtn').textContent = busy && state.journeyPlay ? '❚❚ Pause' : '▶ Play';
  }

  function render() {
    renderPanelSwitches();
    renderTags();
    renderStops();
    renderCopy();
    renderFrame();
  }

  function go(index, instant) {
    const items = list();
    const to = (index + items.length) % items.length;
    if (to === state.index && !state.blend) { state.t = instant ? 1 : state.t; render(); return; }
    const from = state.blend ? state.blend.to : state.index;
    if (from === to && !instant) return;
    stopMotion();
    if (instant) {
      state.index = to;
      state.blend = null;
      state.t = 1;
      render();
      return;
    }
    state.blend = { from, to, u: 0 };
    state.journeyPlay = false;
    state.playing = false;
    renderCopy();
    renderStops();
    renderFrame();
    startMotion();
  }

  function play(journey) {
    if (state.motionOn) {
      pauseMotion();
      renderFrame();
      return;
    }
    const mid = !!state.blend || state.t < 0.98;
    if (!mid) {
      if (journey !== undefined) state.journeyPlay = !!journey;
      state.playing = true;
      if (journey && state.index === list().length - 1) {
        go(0, true);
        state.journeyPlay = true;
        state.playing = true;
      } else {
        state.t = 0;
      }
    }
    startMotion();
  }

  $('panelSwitches').addEventListener('click', e => {
    const btn = e.target.closest('[data-panel]');
    if (!btn) return;
    const id = btn.dataset.panel;
    const next = !state.panels[id];
    if (!next && PANELS.filter(p => p.id !== id && state.panels[p.id]).length === 0) return;
    state.panels[id] = next;
    renderPanelSwitches();
    if (id === 'photo' && next) renderPhoto();
    if (id === 'graph' && next) renderFrame();
  });
  $('modeTags').addEventListener('click', e => {
    const btn = e.target.closest('[data-mode]');
    if (!btn || btn.dataset.mode === state.mode) return;
    state.mode = btn.dataset.mode;
    go(0, true);
  });
  $('cellTags').addEventListener('click', e => {
    if (e.target.id === 'flipBtn') { state.flip = !state.flip; render(); return; }
    const btn = e.target.closest('[data-cell]');
    if (!btn) return;
    state.plant = btn.dataset.cell === 'plant';
    render();
  });
  $('statusTags').addEventListener('click', e => {
    const btn = e.target.closest('[data-status]');
    if (!btn) return;
    const found = list().findIndex(item => item.status.includes(btn.dataset.status));
    if (found >= 0) go(found);
  });
  $('stops').addEventListener('click', e => {
    const btn = e.target.closest('[data-stop]');
    if (btn) go(Number(btn.dataset.stop));
  });
  $('mapView').addEventListener('click', e => {
    const hit = e.target.closest('[data-stop]');
    if (hit) go(Number(hit.dataset.stop));
  });
  $('journey').addEventListener('input', () => {
    const items = list();
    const value = Number($('journey').value);
    stopMotion();
    state.blend = null;
    state.index = Math.min(items.length - 1, Math.floor(value));
    state.t = value - state.index;
    renderTags();
    renderStops();
    renderCopy();
    renderFrame();
  });
  $('backBtn').onclick = () => go(state.index - 1);
  $('fwdBtn').onclick = () => go(state.index + 1);
  $('playBtn').onclick = () => play(true);
  $('motionPause').onclick = () => play(false);
  $('motionReplay').onclick = () => { stopMotion(); state.blend = null; state.t = 0; renderFrame(); };
  $('motionSpeed').onchange = e => { state.speed = Number(e.target.value); };
  document.querySelector('.tabs').addEventListener('click', e => {
    const btn = e.target.closest('[data-map-view]');
    if (!btn) return;
    state.view = btn.dataset.mapView;
    syncMapTabs();
  });
  window.addEventListener('resize', fitWorkspace);
  if (window.ResizeObserver) new ResizeObserver(fitWorkspace).observe($('workspace'));
  window.addEventListener('keydown', e => {
    if (e.target.matches('input, select, textarea')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(state.index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(state.index - 1); }
    if (e.key === ' ') {
      e.preventDefault();
      if (state.motionOn) play();
      else play(state.journeyPlay);
    }
  });

  const query = new URLSearchParams(location.search);
  if (query.get('mode') === 'meiosis') state.mode = 'meiosis';
  if (query.get('cell') === 'plant') state.plant = true;
  const want = list().findIndex(item => item.id === query.get('stage'));
  if (want >= 0) state.index = want;
  render();
})();