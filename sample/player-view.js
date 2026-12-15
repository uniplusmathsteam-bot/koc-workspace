/* Build the study workspace with native DOM elements. */
(() => {
  const svgNS='http://www.w3.org/2000/svg';
  const paths={
    pen:'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4',
    highlight:'m4 21 3-1 12-12-4-4L3 16zm8-14 4 4M3 23h11',
    erase:'M3 14L14 3l7 7-11 11H7zM9 8l7 7M10 21h12',
    undo:'m8 6-5 5 5 5m-5-5h11a5 5 0 0 1 0 10',
    clear:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15',
  };

  function element(tag, attributes, ...children) {
    const result=document.createElement(tag);
    for(const [key,value] of Object.entries(attributes)) {
      if(value!==false) result.setAttribute(key,value===true?'':value);
    }
    result.append(...children);
    return result;
  }

  function icon(name) {
    const image=document.createElementNS(svgNS,'svg');
    image.setAttribute('viewBox','0 0 24 24');
    image.setAttribute('aria-hidden','true');
    if(name==='laser') {
      for(const radius of [7,2]) {
        const ring=document.createElementNS(svgNS,'circle');
        ring.setAttribute('cx',12);
        ring.setAttribute('cy',12);
        ring.setAttribute('r',radius);
        image.append(ring);
      }
    } else {
      const path=document.createElementNS(svgNS,'path');
      path.setAttribute('d',paths[name]);
      image.append(path);
    }
    return image;
  }

  const button=(attrs,content)=>element('button',{type:'button',class:'control',...attrs},content);
  const iconButton=(attrs,label,content)=>button({
    class:'control icon','aria-label':label,title:label,...attrs,
  },content);
  const option=(label,attrs={})=>element('option',attrs,label);
  const select=(id,label,...options)=>element('select',{id,'aria-label':label,title:label},...options);
  const fullButton=(id,label)=>iconButton({id,class:'control icon fullscreen'},label,'⛶');

  function writingDock() {
    const tool=(name,label)=>iconButton({'data-tool':name,'aria-pressed':'false'},label,icon(name));
    const swatches=[['#e11d48','紅 · Red'],['#2563eb','藍 · Blue'],['#059669','綠 · Green'],['#111827','黑 · Black']];
    return element('aside',{class:'writing-dock','aria-label':'書寫工具 · Writing tools'},
      tool('laser','雷射筆 · Laser pointer'),tool('pen','筆 · Pen'),
      element('div',{id:'ink-colors',hidden:true},...swatches.map(([colour,label],i)=>
        button({class:'swatch','data-colour':colour,'aria-label':label,title:label,
          style:'--swatch:'+colour,'aria-pressed':String(i===0)},''))),
      tool('highlight','螢光筆 · Highlight'),tool('erase','擦膠 · Eraser'),
      iconButton({id:'notes-undo'},'復原 · Undo',icon('undo')),
      iconButton({id:'notes-clear'},'清除本頁筆跡 · Clear this page',icon('clear')));
  }

  function notesPane() {
    const pagePicker=button({id:'notes-picker','aria-controls':'notes-page-menu',
      'aria-expanded':'false','aria-label':'選擇筆記頁碼 · Choose page'},'頁碼 ▾');
    const toolbar=element('div',{class:'toolbar'},element('h2',{id:'notes-title'},'筆記'),
      select('notes-doc','筆記 · Booklet'),iconButton({id:'notes-prev'},'上一頁 · Previous page','‹'),
      pagePicker,iconButton({id:'notes-next'},'下一頁 · Next page','›'),
      button({id:'notes-answer',hidden:true},'答案'),
      element('select',{id:'notes-questions',hidden:true,'aria-label':'選擇題目 · Choose question page',
        title:'選擇題目 · Choose question page'}),
      button({id:'notes-play-clip',hidden:true},'▶ 講解'),
      element('select',{id:'notes-clips',hidden:true,'aria-label':'本頁講解 · Play explanation for this page',
        title:'本頁講解 · Play explanation for this page'}),
      element('a',{id:'notes-download',class:'control',hidden:true,download:true,
        title:'下載筆記 PDF · Download workbook PDF','aria-label':'下載筆記 PDF · Download workbook PDF'},'↓ PDF'),
      fullButton('notes-fullscreen','筆記全螢幕 · Notes fullscreen'),
      element('output',{id:'notes-saved','aria-live':'polite'}));
    const pageMenu=element('div',{id:'notes-page-menu',class:'menu',hidden:true},
      element('form',{id:'notes-jump',class:'page-jump'},
        element('label',{for:'notes-page'},'頁碼'),
        element('input',{type:'number',id:'notes-page',min:1,value:1,inputmode:'numeric'}),
        element('output',{id:'notes-count'}),element('button',{type:'submit',class:'control'},'跳轉')),
      element('div',{id:'notes-page-grid',class:'page-grid','aria-label':'筆記頁碼 · Pages'}));
    const sheet=element('div',{id:'notes-sheet'},element('img',{id:'notes-image',draggable:'false',alt:''}),
      element('span',{id:'notes-answer-marker',hidden:true,'aria-label':'答案位置 · Answer starts here'},'▸'),
      element('div',{id:'note-answer-fields'}),
      element('canvas',{id:'ink','aria-label':'筆記書寫區 · Write on notes'}),
      element('canvas',{id:'notes-laser','aria-hidden':'true'}));
    return element('section',{id:'notes-pane',class:'pane','aria-labelledby':'notes-title'},toolbar,
      element('details',{id:'notes-erratum',hidden:true},element('summary',{},'本頁校對 · Source note'),element('div',{})),
      element('div',{class:'notes-body'},element('div',{id:'notes-view'},sheet),writingDock()),pageMenu);
  }

  function videoPane() {
    const toolbar=element('div',{class:'toolbar'},element('h2',{id:'video-title'},'影片'),
      select('track','選影片 · Choose video'),
      select('aspect','畫幅 · Format',option('橫版'),option('直版')),
      select('mode','播放模式 · Mode',option('原片連播',{value:'連播'}),option('逐步',{selected:true})),
      button({id:'chapter-toggle','aria-expanded':'false','aria-controls':'chapters'},'章節 ▾'),
      element('a',{id:'canva-original',class:'control',href:'https://canva.link/jtnfmu70wtv6yhg',target:'_blank',rel:'noopener noreferrer',hidden:true},'Canva 原稿 ↗'),
      fullButton('fullscreen','影片全螢幕 · Video fullscreen'));
    const stage=element('div',{id:'film-stage'},
      element('video',{controls:true,playsinline:true,preload:'metadata','aria-label':'教學影片 · Lesson video'}));
    const screen=element('div',{class:'screen'},stage,
      element('div',{id:'activity-viewport',hidden:true},element('iframe',{id:'nutrition-app',title:'人體營養互動教材',allow:'fullscreen',allowfullscreen:true})),
      element('iframe',{id:'canva-slides',title:'Food and Human · 投影片',allow:'autoplay; fullscreen',allowfullscreen:true,hidden:true}),element('iframe',{id:'step-deck',title:'逐步教學簡報 · Step presentation',allow:'autoplay; fullscreen',hidden:true}));
    return element('section',{id:'video-pane',class:'pane','aria-labelledby':'video-title'},toolbar,
      element('details',{id:'film-erratum',hidden:true},element('summary',{},'原片校對 · Film correction'),
        element('p',{lang:'zh-Hant'}),element('p',{lang:'en'})),
      element('div',{class:'layout'},screen,element('nav',{id:'chapters','aria-label':'章節 · Chapters',hidden:true})));
  }

  const links=Object.entries(LessonCatalog.topics).sort(([,a],[,b])=>a.code.localeCompare(b.code)).map(([route,topic]) =>
    element('a',{class:'control topic-link',href:'#'+route,title:topic.stem},
      element('div',{class:'topic-media'},element('img',{src:route+'-preview.webp',alt:'',width:920,height:340})),
      element('div',{class:'topic-details'},element('span',{class:'topic-code'},topic.code),
        element('h2',{},topic.zh),element('small',{},topic.en),
        element('span',{class:'topic-arrow','aria-hidden':'true'},'↗'))));
  const selector=element('main',{id:'topics'},
    element('section',{class:'library','data-enter':''},
      element('header',{class:'library-header'},element('h1',{},'生物課堂')),
      element('div',{class:'topics'},...links)));
  const header=element('header',{class:'workspace-heading'},
    element('a',{class:'all-topics',href:'#',title:'所有主題 · All topics'},'‹ 主題'),
    element('h1',{id:'topic-title'}));
  const divider=element('div',{id:'splitter',role:'separator',tabindex:0,'aria-orientation':'vertical',
    'aria-label':'調整筆記大小 · Resize notes','aria-controls':'notes-pane',
    title:'拖拉調整比例，雙擊重設 · Drag to resize; double-click to reset'});
  const player=element('main',{id:'player',hidden:true},header,
    element('div',{class:'workspace'},notesPane(),divider,videoPane()));
  document.getElementById('app').replaceChildren(selector,player);
})();
