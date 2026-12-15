/* Existing SB02 chapter cues also serve as stable targets for links on the notes. */
const NutritionActivities = (() => {
  const organ = n => 'digestion/index.html?organ=' + n;
  const classroom = (topic, choices = '') => 'classroom/index.html?topic=' + topic + choices;
  const activities = {
    mouth: ['口腔與咀嚼', organ(0)],
    swallow: ['咽與吞嚥', organ(1)],
    peristalsis: ['食道與蠕動', organ(2)],
    stomach: ['胃與蛋白質消化', organ(3)],
    duodenum: ['十二指腸、膽汁與胰液', organ(4)],
    ileum: ['迴腸與消化進程', organ(5)],
    teeth: ['牙齒探索', 'teeth/index.html'],
    villi: ['小腸絨毛與吸收', classroom('villi')],
    coeliac: ['乳糜瀉與絨毛', classroom('applications', '&application=coeliac')],
    route: ['養分的運輸途徑', classroom('transport')],
    dialysis: ['透析管實驗', classroom('applications', '&application=experiments&experiment=dialysis')],
    microscopy: ['顯微鏡與放大倍率', classroom('applications', '&application=experiments&experiment=microscopy')],
    lipase: ['脂肪酶實驗', classroom('applications', '&application=experiments&experiment=lipase')],
    glucose: ['餐後與空腹的血糖', classroom('glucose')],
    assimilation: ['養分的同化', classroom('assimilation')],
    bile: ['肝臟與膽汁', classroom('liver', '&function=2')],
    egestion: ['大腸與排遺', classroom('egestion')],
    lactose: ['乳糖不耐受', classroom('applications', '&application=lactose')],
  };
  const books = {
    'sb02-1': { first:'teeth', cues:['mouth','assimilation','mouth','peristalsis','teeth','teeth','teeth'], extra:['swallow'] },
    'sb02-2': { first:'mouth', cues:['mouth','duodenum','stomach','duodenum','lipase','ileum','mouth','duodenum','ileum','lipase','duodenum','duodenum'] },
    'sb02-3': { first:'villi', cues:['villi','coeliac','route','dialysis','microscopy'] },
    'sb02-4': { first:'route', cues:['route','glucose','assimilation','bile','route','egestion','egestion','bile','villi','lactose'] },
  };
  function fromCue(track, time) {
    const index = track.chapters.findLastIndex(([start]) => start <= time);
    return books[track.book].cues[Math.max(0, index)];
  }
  function menu(track) {
    const {first, cues, extra = []} = books[track.book];
    return [...new Set([first,...cues,...extra])];
  }
  return {activities, books, fromCue, menu};
})();
for (const item of LessonCatalog.tracks) {
  if (NutritionActivities.books[item.book]) item.kind = 'webapp';
}

/* Only these BB03 cues are taught by the models. Other cues retain their walkthrough. */
const cellLesson='cell-apps/cells/ch2-cell-structure.html';
const CellActivities = {
  lesson:cellLesson,
  views:['plant','animal','prokaryotic','compare','table'],
  activities: {
    microscope:['光學顯微鏡實驗室','cell-apps/cells/virtual-microscope-lab.html?embed=1'],
    plant:['植物細胞',cellLesson+'#plant'],
    animal:['動物細胞',cellLesson+'#animal'],
    prokaryotic:['原核細胞',cellLesson+'#prokaryotic'],
    compare:['並排比較細胞',cellLesson+'#compare'],
    table:['細胞結構表',cellLesson+'#table'],
  },
  menus:{
    'bb03-scope':['microscope'],
    'bb03-organelle':['plant','animal','compare','table','prokaryotic'],
    'bb03-levels':['prokaryotic','compare','table','plant','animal'],
  },
  links(item,time){
    const index=item.chapters.findLastIndex(([start])=>start<=time);
    if(item.book==='bb03-scope'&&[1,2,3,4,5,6,7,8,9].includes(index))return ['microscope'];
    if(item.book==='bb03-organelle')return index===0?['plant','animal','compare','table']:
      [5,7].includes(index)?['plant']:['animal','plant'];
    if(item.book==='bb03-levels'&&[0,1,4,5].includes(index))return ['prokaryotic','compare','table'];
    if(item.book==='bb03-aristo'&&[0,2].includes(index))return ['microscope'];
    return [];
  }
};
