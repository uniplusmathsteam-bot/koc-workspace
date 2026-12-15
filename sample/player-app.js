/* Video playback, chapter navigation, and study controls. */
(() => {
const get=id=>document.getElementById(id);
const player=get('player'), track=get('track'), aspect=get('aspect'), mode=get('mode');
const fullscreen=get('fullscreen');
const videoPane=get('video-pane'), notesPane=get('notes-pane'), notesFullscreen=get('notes-fullscreen');
const topics=get('topics');
const video=document.querySelector('video'), nav=get('chapters');
const chapterToggle=get('chapter-toggle');
const noteClips=get('notes-clips'), directClip=get('notes-play-clip');
const filmErratum=get('film-erratum');
const slides=get('canva-slides');
const filmStage=get('film-stage'), stepDeck=get('step-deck');
const slidesURL='food-slides/index.html';
const isDeck=()=>currentTrack()?.kind==='canva';
const activityFrame=get('nutrition-app'), activityViewport=get('activity-viewport');
let pendingCellView=null;
const isActivity=()=>currentTrack()?.kind==='webapp'||(!!CellActivities.menus[currentTrack()?.book]&&mode.value==='activity');
function activityEntry(key){
  if(CellActivities.activities[key])return CellActivities.activities[key];
  const [label,path]=NutritionActivities.activities[key];
  return [label,'nutrition-apps/'+path];
}
function clearActivities(){
  pendingCellView=null;
  activityFrame.removeAttribute('src');
}
function markActivity(key){
  nav.querySelectorAll('[data-activity]').forEach(button=>{
    if(button.dataset.activity===key)button.setAttribute('aria-current','true');
    else button.removeAttribute('aria-current');
  });
}
function openActivity(key){
  const [label,path]=activityEntry(key);
  const lesson=CellActivities.views.includes(key);
  pendingCellView=lesson?key:null;
  if(lesson && activityFrame.getAttribute('src')?.startsWith(CellActivities.lesson+'#')){
    activityFrame.contentWindow.postMessage({type:'cell-lesson-open',view:key},'*');
  }else activityFrame.src=path;
  activityFrame.title=label;
  activityFrame.classList.toggle('cell-activity',!!CellActivities.activities[key]);
  activityViewport.scrollTop=0;
  markActivity(key);
}
window.addEventListener('message',event=>{
  if(event.source!==activityFrame.contentWindow||!pendingCellView)return;
  if(event.data?.type==='cell-lesson-ready'){
    activityFrame.contentWindow.postMessage({type:'cell-lesson-open',view:pendingCellView},'*');
  }else if(event.data?.type==='cell-lesson-view'&&CellActivities.views.includes(event.data.view)){
    pendingCellView=event.data.view;
    activityFrame.title=activityEntry(pendingCellView)[0];markActivity(pendingCellView);
  }
});
function openSlide(time=0){
  const page=stepAt(time)+1;
  const target=slidesURL+'#'+page;
  if(slides.getAttribute('src')===target)slides.contentWindow.postMessage({type:'food-slide',page},'*');
  else slides.src=target;
}
const fps=30;
let buttons=[], pending=null, stepRequest=null, stepReady=false, sequence=0;
let position={index:0,time:0,phase:'ready',rate:1,automatic:false};
let shownErratum;
const manual=()=>mode.selectedIndex===1;
const currentTrack=()=>track.value===''?null:tracks[Number(track.value)];
const {topics: catalogTopics, tracks, units}=LessonCatalog;
// Page pairs are ordered as workbook, original notes.
const noteBooks=['enzyme-54-55-workbook','enzyme-54-55'];
// Q11 setup/a/b/c/d, Q12 setup/a/b/c, Q13 setup/a/b/c.
const longQuestionPages=[38,38,38,39,39,40,40,40,40,41,42,43,43];
const linkedPages=[
  ['Five factors affecting reaction rate',[2,1],'五個因素'],
  ['Factor 1 ·',[1,1],'溫度與碰撞'],
  ['Collisions, binding',[1,1],'結合與變性'],
  ['From particle motion',[1,1],'溫度曲線'],
  ['Rennin practical · Setup',[3,9],'凝乳酶裝置'],
  ['Rennin practical · From',[3,9],'凝固時間'],
  ['10 °C and 60 °C',[3,10],'10 °C 與 60 °C'],
  ['Reading optimum temperature',[3,3],'最適溫度'],
  ['Iodine test ·',[3,4],'碘液測試'],
  ['pH graph · Place A and B',[4,8],'pH · A/B'],
  ['pH range ·',[4,1],'pH 範圍'],
  ['Milk and lipase ·',[5,2],'牛奶與脂肪酶'],
  ['Buffer experiment ·',[5,2],'緩衝液實驗'],
  ['Starch agar · Diffusion and clear zones',[5,2],'瓊脂 · 擴散'],
  ...Array.from({length:6},(_,i)=>[
    'Section B Q'+(i+1)+' ·', [i<3?6:7,i===5?12:11], 'Section B · Q'+(i+1)]),
  ['Factor 3 ·',[8,4],'抑制劑結合位置'],
  ['Inhibitors · Rate',[9,13],'抑制劑曲線'],
  ['Reducing inhibition',[8,4],'抑制作用'],
  ['Graph practice · Temperature',[10],'溫度讀圖題'],
  ['Graph practice · pH',[11],'pH 讀圖題'],
  ['Graph practice · Inhibitors',[12],'抑制劑讀圖題'],
  ['Factor 4 ·',[13],'濃度概念及圖軸'],
  ...[['Substrate 1',14,'受質 1'],['Substrate 2',15,'受質 2'],
      ['Enzyme 1',16,'酶 1'],['Enzyme 2',17,'酶 2'],['Enzyme 3',18,'酶 3']]
    .map(([name,page,label])=>[name+' ·',[page],label+' · 動畫及得分點']),
  ['Factor 5 ·',[16],'酶濃度概念'],
  ['Concentration questions ·',[19],'描述及解釋'],
  ...['A','B','C','D'].map((letter,i)=>['Practice '+letter+' ·',[20+i],'練習 '+letter]),
  ['Check your reasoning · Starting substrate',[21],'練習 B · 核對推理'],
  ['Check your reasoning · Enzyme amount',[23],'練習 D · 核對推理'],
  ['X, Y and Z · Linking curves',[24,3],'X／Y／Z'],
  ['Summary tables · From kinetic energy',[25,8],'正式總結表'],
  ['Enzyme applications ·',[26,5]],
];
// These pages reuse explanations of the underlying concept without duplicating the film.
const relatedChapters={
  2:['Factor 1 ·','Collisions, binding','pH range ·','Factor 3 ·','Concentration questions ·'],
  27:['Factor 3 ·','Inhibitors · Rate'],
  28:['Reducing inhibition','Inhibitors · Rate'],
  29:['Factor 3 ·','Reducing inhibition'],
  30:['Enzyme applications · Food'],
  31:['Enzyme applications · Textiles','Enzyme applications · Medicine','Enzyme applications · Environmental'],
  32:['Enzyme applications · Food','Enzyme applications · Textiles'],
  33:['Enzyme applications ·'],
};
let visibleNote={book:'', page:0};

function chapterRefs(item,index){
  if(item?.noteRefs) return item.noteRefs[index]??[];
  if(item?.book && item.notePages[index]) return [[item.book,...item.notePages[index]]];
  return [];
}
function matchesPage(refs){
  return refs.some(([book,...pages])=>visibleNote.book===book && pages.includes(visibleNote.page));
}
function noteForChapter(trackId,index,edition){
  const item=tracks[trackId];
  if(edition<0) return;
  if(trackId===0){
    const [,zh,en]=item.chapters[index];
    const match=linkedPages.find(([prefix])=>en.startsWith(prefix));
    if(match?.[1][edition]) return {page:match[1][edition],label:match[2]??zh};
  }else if(item.sourcePages?.[index]){
    const source=item.sourcePages[index];
    const workbookPage=trackId===1?longQuestionPages[index]:source+10;
    return {page:edition===0?workbookPage:source,label:item.chapters[index][1]};
  }
}
function showNoteClips(event){
  visibleNote=event.detail;
  const edition=noteBooks.indexOf(visibleNote.book);
  const choices=[new Option('▶ 講解','')];
  const pageMenu=LessonCatalog.membranePageClips[visibleNote.book] ?? LessonCatalog.pageClips?.[visibleNote.book];
  directClip.hidden=true;
  directClip.textContent='▶ 講解';
  if(NutritionActivities.books[visibleNote.book]){
    const seen=new Set(), links=[];
    for(const [id,time] of pageMenu?.[visibleNote.originPage||visibleNote.page]??[]){
      if(tracks[id]?.kind!=='webapp')continue;
      const key=NutritionActivities.fromCue(tracks[id],time);
      if(seen.has(key))continue;
      seen.add(key);
      links.push([id+'/'+time,NutritionActivities.activities[key][0]]);
    }
    if(links.length===1){
      const [target,label]=links[0];
      directClip.dataset.target=target;
      directClip.textContent='開啟活動';
      directClip.title=label;
      directClip.setAttribute('aria-label','開啟活動 · '+label);
      directClip.hidden=false;
    }
    noteClips.replaceChildren(new Option('本頁活動 ▾',''),...links.map(([value,label])=>new Option(label,value)));
    noteClips.hidden=links.length<2;
    return;
  }
  if(pageMenu){
    const rows=pageMenu[visibleNote.page]??[];
    // Answer pages can contain parts of several questions. When opened from a
    // question, keep only explanations actually relevant to both pages.
    const from=visibleNote.originPage;
    const question=from?pageMenu[from]??[]:[];
    const available=from?(rows.length?rows:question).filter(([id,time])=>question.some(([q,t])=>{
      if(q!==id)return false;
      const item=tracks[id];
      const at=s=>item.chapters.findLastIndex(([start])=>start<=s);
      const sameChapter=at(t)===at(time);
      const chapterStart=item.chapters[at(t)]?.[0];
      // Where both pages list subparts, retain only subparts present on the question page.
      const sharedOptions=sameChapter&&rows.some(([r,k])=>r===id&&k!==chapterStart&&at(k)===at(t))
       &&question.some(([r,k])=>r===id&&k!==chapterStart&&at(k)===at(t));
      return (sameChapter&&(!sharedOptions||t===time)) || (id===4 &&
        chapterRefs(item,at(time)).some(([book,...pages])=>book===visibleNote.book && pages.includes(from)));
    })):rows;
    const modelLinks=new Map();
    if(visibleNote.book.startsWith('bb03-')){
      for(const [id,time] of available){
        for(const key of CellActivities.links(tracks[id],time)){
          const book=CellActivities.menus[tracks[id].book]?.includes(key)?tracks[id].book:
            key==='microscope'?'bb03-scope':'bb03-organelle';
          modelLinks.set(key,'activity/'+tracks.findIndex(t=>t.book===book)+'/'+key);
        }
      }
      for(const [key,value] of modelLinks)choices.push(new Option(CellActivities.activities[key][0],value));
      if(modelLinks.size)choices[0].text='本頁教材 ▾';
    }
    const original=available.length && tracks[available[0][0]].kind==='canva';
    if(available.length===1 && !modelLinks.size || original){
      const [id,time,label]=available[0];
      const title=(label??tracks[id].chapters.findLast(([start])=>start<=time)[1]).replace('Canva 原片','Canva 簡報');
      directClip.dataset.target=id+'/'+time;
      directClip.title=title;
      directClip.setAttribute('aria-label','播放本頁講解 · '+title);
      if(original)directClip.textContent='開啟投影片';
      else if(tracks[id].kind==='supplement')directClip.textContent='▶ 補充';
      directClip.hidden=false;
      if(original)choices[0].text='更多講解';
    }
    for(const [id,time,label] of (directClip.hidden?available:available.slice(1))){
      const chapter=tracks[id].chapters.findLast(([start])=>start<=time);
      choices.push(new Option((label??chapter[1]).replace('Canva 原片','Canva 簡報'),id+'/'+time));
    }
  }else{
    tracks.forEach((item,id)=>{
      if(!item.book)return;
      item.chapters.forEach(([time,zh],index)=>{
        if(matchesPage(chapterRefs(item,index)))choices.push(new Option(zh,id+'/'+time));
      });
    });
  }
  if(edition>=0){
    const pages=visibleNote.questionPages?.length ? visibleNote.questionPages : [visibleNote.page];
    for(const trackId of catalogTopics.enzymes.tracks){
      tracks[trackId].chapters.forEach(([time,,english],index)=>{
        const link=noteForChapter(trackId,index,edition);
        if(!link) return;
        if(pages.includes(link.page)){
          const chapterOption=new Option(link.label,trackId+'/'+time);
          const answers=LessonAnswerScenes[trackId]?.[english];
          if(answers?.length){
            const group=document.createElement('optgroup');
            group.label=link.label;
            chapterOption.textContent='實驗／題目講解 · Walkthrough';
            group.append(chapterOption);
            for(const {label,keywords,full} of answers){
              const prefix=label?label+' · ':'';
              group.append(new Option(prefix+'關鍵詞 · Keywords',trackId+'/'+keywords),
                new Option(prefix+'完整作答 · Full answer',trackId+'/'+full));
            }
            choices.push(group);
          }else choices.push(chapterOption);
        }else if(edition===0 && trackId===0 && pages.some(p=>
          relatedChapters[p]?.some(prefix=>english.startsWith(prefix))))
          choices.push(new Option('相關 · '+link.label,trackId+'/'+time));
      });
    }
  }
  noteClips.replaceChildren(...choices);
  noteClips.hidden=choices.length===1;
}
document.addEventListener('lesson-notes-page',showNoteClips);
function playNoteLink(value){
  if(!value)return;
  if(value.startsWith('activity/')){
    const [,id,activityKey]=value.split('/');
    if(isFullscreen(notesPane))toggleFullscreen(notesPane);
    track.value=id;
    configureMode(true);
    load(undefined,'ready',undefined,{activityKey});
    return;
  }
  const [trackId,time]=value.split('/').map(Number);
  if(isFullscreen(notesPane))toggleFullscreen(notesPane);
  if(tracks[trackId].kind==='webapp'){
    track.value=String(trackId);
    load(time);
    return;
  }
  if(tracks[trackId].kind==='canva'){
    if(Number(track.value)!==trackId){track.value=String(trackId);load(time);}
    else openSlide(time);
    return;
  }
  if(mode.value==='activity'){
    track.value=String(trackId);
    configureMode(false);
    load(time,'playing');
    return;
  }
  if(Number(track.value)!==trackId){
    track.value=String(trackId);
    load(time,'playing');
  }else playChapter(time);
}
directClip.addEventListener('click',()=>playNoteLink(directClip.dataset.target));
noteClips.addEventListener('change',()=>{
  const value=noteClips.value;
  noteClips.selectedIndex=0;
  playNoteLink(value);
});
const coverage=codes=>codes.map(code=>[code,...units[code]].join('_')).join('+');
function timeLabel(value){
  const sec=Math.round(value);
  return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}
function stepAt(time){
  return Math.max(0,currentTrack().steps.findLastIndex(f=>f<=time*fps+.05));
}
function stopFilm(){
  pending=null;video.pause();
  if(video.hasAttribute('src')){video.removeAttribute('src');video.load();}
}
function seekFilm(time,play){
  if(video.readyState===0){pending=()=>seekFilm(time,play);return;}
  video.currentTime=Math.max(0,Math.min(time,video.duration||0));
  if(play)video.play().catch(()=>{});
  else video.pause();
}
function stopDeck(){
  stepRequest=null;++sequence;
  if(stepReady)stepDeck.contentWindow.postMessage({type:'lesson-step-stop'},'*');
}
function groupAt(item,index){
  return Math.max(0,item.chapters.findLastIndex(([start])=>start*fps<=item.steps[index]+.51));
}
function openBuild(index,phase='ready',time,settings={}){
  const item=currentTrack(), id=Number(track.value), side=aspect.selectedIndex?'P':'L';
  const c=groupAt(item,index), row=item.chapters[c];
  let first=index,last=index+1;
  while(first>0 && groupAt(item,first-1)===c)first--;
  while(last<item.steps.length && groupAt(item,last)===c)last++;
  const originalCuts=[[52.95,61.18],[62.95,71.77],[72.95,81.95],[82.95,91.04]];
  const parts=[];
  for(let i=first;i<last;i++){
    const trial=id===0&&i>=9&&i<=12;
    const timing=LessonClipTiming[id][side][i];
    const start=trial?originalCuts[i-9][0]:item.steps[i]/fps;
    const end=trial?originalCuts[i-9][1]:item.steps[i+1]!==undefined?item.steps[i+1]/fps:start+timing[0]/18;
    const base='step-clips/'+id+'/'+side+'/'+i;
    parts.push({title:LessonStepTitles[id][i],first:base+'.jpg',clip:base+'.mp4',
      last:trial?base+'-result.jpg':'step-results/'+id+'/'+side+'/'+i+'.webp',start,end,timing});
  }
  const start=parts[index-first].start;
  position={index,phase,time:time??start,automatic:!!settings.automatic,rate:settings.rate||1};
  stepRequest={type:'lesson-step-open',sequence:++sequence,index,first,parts,zh:row[1],en:row[2],
    more:last<item.steps.length,offset:Math.max(0,position.time-start),phase,automatic:position.automatic,rate:position.rate};
  if(!stepDeck.hasAttribute('src'))stepDeck.src='step-deck.html';
  else if(stepReady)stepDeck.contentWindow.postMessage(stepRequest,'*');
  updatePosition();
}
window.addEventListener('message',event=>{
  if(event.source!==stepDeck.contentWindow)return;
  const data=event.data;
  if(data?.type==='lesson-step-ready'){
    stepReady=true;if(stepRequest)stepDeck.contentWindow.postMessage(stepRequest,'*');return;
  }
  if(!stepRequest||data?.sequence!==stepRequest.sequence)return;
  if(data.type==='lesson-step-position'){position=data;updatePosition();}
  if(data.type==='lesson-step-next-chapter'&&stepRequest.more)openBuild(stepRequest.first+stepRequest.parts.length);
});
function playChapter(time){
  if(manual())openBuild(stepAt(time),'playing',time);
  else seekFilm(time,true);
}
function updatePosition(){
  if(!currentTrack()||isDeck()||isActivity())return;
  const item=currentTrack(), chapter=manual()?groupAt(item,position.index):item.chapters.findLastIndex(([start])=>start<=video.currentTime);
  const correction=item.chapterErrata?.[chapter];
  if(correction!==shownErratum){
    shownErratum=correction;filmErratum.hidden=!correction;
    if(correction){filmErratum.querySelectorAll('p').forEach((p,i)=>p.textContent=correction[i]);filmErratum.open=true;}
  }
  buttons.forEach((button,i)=>i===chapter?button.setAttribute('aria-current','true'):button.removeAttribute('aria-current'));
}
function configureMode(preferActivity){
  const supports=!!CellActivities.menus[currentTrack()?.book];
  let option=mode.querySelector('option[value="activity"]');
  if(supports&&!option){option=new Option('互動教材','activity');mode.append(option);}
  if(!supports&&option){if(mode.value==='activity')mode.selectedIndex=1;option.remove();}
  if(supports && preferActivity!==undefined){
    if(preferActivity)mode.value='activity';
    else if(mode.value==='activity')mode.selectedIndex=1;
  }
}
function load(time,phase='ready',selected,settings={}){
  configureMode();
  const item=currentTrack(),deck=isDeck(),activity=isActivity(),split=manual()&&!deck&&!activity;
  const cellMenu=CellActivities.menus[item.book];
  const activityKey=activity && (settings.activityKey??(cellMenu?cellMenu[0]:
    time==null?NutritionActivities.books[item.book].first:NutritionActivities.fromCue(item,time)));
  time??=0;
  track.title=coverage(item.units)+' · '+item.label;
  setChapters(false);stopFilm();stopDeck();
  get('video-title').textContent=activity?'互動教材':deck||split?'簡報':'影片';
  track.setAttribute('aria-label',activity?'選擇教材 · Choose activity book':'選影片 · Choose video');
  chapterToggle.textContent=activity?'活動 ▾':'章節 ▾';
  fullscreenLabel();
  get('canva-original').hidden=!deck;
  video.hidden=filmStage.hidden=deck||split||activity;
  aspect.hidden=deck||activity;mode.hidden=deck||item.kind==='webapp';stepDeck.hidden=!split;slides.hidden=!deck;
  activityViewport.hidden=!activity;
  filmErratum.hidden=true;shownErratum=undefined;
  if(activity){
    slides.removeAttribute('src');
    buttons=(cellMenu??NutritionActivities.menu(item)).map(key=>{
      const button=document.createElement('button');
      button.type='button';button.className='chapter activity';button.dataset.activity=key;
      button.textContent=activityEntry(key)[0];
      button.onclick=()=>{setChapters(false);chapterToggle.focus({preventScroll:true});openActivity(key);};
      return button;
    });
    nav.replaceChildren(...buttons);
    nav.scrollTop=0;
    openActivity(activityKey);
    return;
  }
  clearActivities();
  if(deck){openSlide(time);}
  else{
    slides.removeAttribute('src');
    if(split)openBuild(selected??stepAt(time),phase,time,settings);
    else{video.src=item.files[aspect.selectedIndex];seekFilm(time,phase==='playing');}
  }
  buttons=item.chapters.map(([start,zh,en,codes])=>{
    const button=document.createElement('button'), time=document.createElement('time');
    const label=document.createElement('span');
    button.type='button'; button.className='chapter'; time.textContent=timeLabel(start);
    if(deck)time.textContent='p.'+(stepAt(start)+1);
    const code=document.createElement('small');
    code.className='chapter-code';
    code.textContent=codes.join(' + ');
    label.append(code,zh);
    button.title=coverage(codes)+' · '+en;
    button.setAttribute('aria-label',timeLabel(start)+' '+code.textContent+' '+zh+' · '+en);
    button.append(time,label);
    button.addEventListener('click',()=>{
      setChapters(false);
      chapterToggle.focus({preventScroll:true});
      if(deck)openSlide(start);
      else playChapter(start);
    });
    return button;
  });
  nav.replaceChildren(...buttons);
  nav.scrollTop=0;
  updatePosition();
}
function showTopic(){
  const route=location.hash.slice(1);
  const topic=route==='bb02-notes'?'bb02':route;
  const chapter=Object.hasOwn(catalogTopics,topic)?catalogTopics[topic]:null;
  if(!chapter){
    stopFilm();stopDeck();track.replaceChildren();setChapters(false);
    if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
    for(const pane of [videoPane,notesPane]) pane.classList.remove('theater');
    fullscreenLabel();
    slides.removeAttribute('src');
    player.hidden=true; topics.hidden=false;
    clearActivities();
    return;
  }
  topics.hidden=true; player.hidden=false;
  const title=get('topic-title');
  title.textContent=chapter.code+' · '+chapter.zh;
  title.title=chapter.stem;
  track.replaceChildren(...chapter.tracks.map(index=>{
    const entry=tracks[index];
    const label=entry.kind==='canva'?'Food and Human · Canva 簡報':(entry.kind==='supplement'?'補充 · ':'')+entry.label.split(' · ')[0];
    const item=new Option(entry.units.join(' + ')+'｜'+label,String(index));
    item.title=coverage(entry.units)+' · '+entry.label;
    return item;
  }));
  Notes.openTopic(topic);
  const params=new URLSearchParams(location.search),film=Number(params.get('film'));
  const linked=params.has('film')&&chapter.tracks.includes(film);
  if(linked)track.value=String(film);
  configureMode(!linked||!params.has('step'));
  const item=currentTrack(), requested=linked?Number(params.get('step')):1;
  const first=Math.max(0,Math.min(item.steps.length-1,Math.floor(requested||1)-1));
  load(isActivity()&&!params.has('step')?undefined:item.steps[first]/fps,'ready',first);
}
function fullscreenLabel(){
  for(const [button,pane,zh,en] of [[fullscreen,videoPane,isActivity()?'活動':'影片',isActivity()?'activity':'video'],[notesFullscreen,notesPane,'筆記','notes']]){
    const expanded=isFullscreen(pane);
    const label=(expanded?'退出':'')+zh+'全螢幕 · '+(expanded?'Exit ':'')+en+' fullscreen';
    button.textContent=expanded?'⊟':'⛶';
    button.title=label;
    button.setAttribute('aria-label',label);
  }
}
function setChapters(open){
  nav.hidden=!open;
  chapterToggle.setAttribute('aria-expanded',String(open));
  if(open) nav.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});
}
chapterToggle.addEventListener('click',()=>setChapters(nav.hidden));
document.addEventListener('pointerdown',event=>{
  if(!nav.hidden&&!nav.contains(event.target)&&!chapterToggle.contains(event.target)) setChapters(false);
});
function isFullscreen(pane){return document.fullscreenElement===pane||pane.classList.contains('theater')}
async function toggleFullscreen(pane){
  if(document.fullscreenElement===pane) await document.exitFullscreen();
  else if(pane.classList.contains('theater')) pane.classList.remove('theater');
  else {
    try {await pane.requestFullscreen();}
    catch {pane.classList.add('theater');}
  }
  fullscreenLabel();
}
fullscreen.addEventListener('click',()=>toggleFullscreen(videoPane));
notesFullscreen.addEventListener('click',()=>toggleFullscreen(notesPane));
document.addEventListener('fullscreenchange',fullscreenLabel);
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){
    if(!nav.hidden){setChapters(false); chapterToggle.focus({preventScroll:true});}
    for(const pane of [videoPane,notesPane]) pane.classList.remove('theater');
    fullscreenLabel();
  }
});
video.addEventListener('loadedmetadata',()=>{
  if(pending){const action=pending;pending=null;action();}
  updatePosition();
});
video.addEventListener('timeupdate',()=>{if(!manual())updatePosition()});
mode.addEventListener('change',()=>{
  if(isActivity()){load();return;}
  if(!activityViewport.hidden){load(0);return;}
  if(manual()){
    const time=video.currentTime;load(time,'ready',stepAt(time));
  }else load(position.time,'playing');
});
track.addEventListener('change',()=>{configureMode(true);load();});
aspect.addEventListener('change',()=>{
  if(manual())load(position.time,position.phase,position.index,position);
  else load(video.currentTime,video.paused?'paused':'playing');
});
document.addEventListener('keydown',event=>{
  if(!manual()||isDeck()||isActivity()||!currentTrack()||!nav.hidden||event.repeat||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.target!==document.body&&!videoPane.contains(event.target))return;
  if(event.target.closest('input,select,textarea,[contenteditable=true]'))return;
  if(['ArrowRight','ArrowLeft'].includes(event.key)){event.preventDefault();stepDeck.contentWindow.postMessage({type:'lesson-step-key',key:event.key},'*');}
});
window.addEventListener('hashchange',showTopic);
showTopic();
})();
