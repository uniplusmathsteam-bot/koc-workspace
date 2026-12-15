/* Page-aligned annotations in the local lesson workspace. */
window.Notes = (() => {
  const {books} = LessonCatalog;
  const el = id => document.getElementById(id);
  const select = el('notes-doc'), number = el('notes-page'), sheet = el('notes-image');
  const canvas = el('ink'), context = canvas.getContext('2d'), saved = el('notes-saved');
  const previous = el('notes-prev'), next = el('notes-next'), undo = el('notes-undo'), clear = el('notes-clear');
  const laser = el('notes-laser'), beam = laser.getContext('2d'), colours = el('ink-colors');
  const picker = el('notes-picker'), menu = el('notes-page-menu'), pageGrid = el('notes-page-grid');
  const swatches = [...colours.querySelectorAll('[data-colour]')];
  const answerFields = el('note-answer-fields'), typedAnswers = new Map();
  const buttons = [...document.querySelectorAll('[data-tool]')];
  const memory = new Map(), history = new Map(), positions = new Map();
  let list = [], book = null, page = 1, key = '', strokes = [];
  let tool = 'view', colour = '#e11d48', active = null, pointer = null, ready = false;
  let trail = [], animation = 0;

  function repaint() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const stroke of active ? [...strokes, active] : strokes) {
      const [first, ...rest] = stroke.points;
      context.save();
      context.beginPath();
      context.lineCap = context.lineJoin = 'round';
      context.globalCompositeOperation = stroke.tool === 'erase' ? 'destination-out' : 'source-over';
      context.strokeStyle = stroke.tool === 'highlight' ? 'rgba(244,180,26,.33)' : stroke.colour || '#683a83';
      context.lineWidth = canvas.width * (stroke.tool === 'erase' ? .035 : stroke.tool === 'highlight' ? .023 : .004);
      context.moveTo(first[0] * canvas.width, first[1] * canvas.height);
      for (const [x, y] of rest) context.lineTo(x * canvas.width, y * canvas.height);
      if (!rest.length) context.lineTo(first[0] * canvas.width + .01, first[1] * canvas.height + .01);
      context.stroke();
      context.restore();
    }
    clear.disabled = !strokes.length;
  }

  function remember() {
    const stack = history.get(key) ?? [];
    stack.push(strokes.slice());
    if (stack.length > 40) stack.shift();
    history.set(key, stack);
    undo.disabled = false;
  }

  function save() {
    memory.set(key, strokes);
    try {
      localStorage.setItem(key, JSON.stringify(strokes));
      saved.value = '已儲存 ✓';
    } catch {
      saved.value = '只保留於此頁開啟期間 · Saved for this session only';
    }
  }

  function chooseTool(value) {
    tool = value;
    answerFields.inert = tool !== 'view';
    canvas.classList.toggle('writable', ['pen','highlight','erase'].includes(value));
    colours.hidden = value !== 'pen';
    if (value !== 'laser') clearLaser();
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.tool === value));
  }

  const answerButton=el('notes-answer');
  const questionPicker=el('notes-questions');
  function showAnswerFields() {
    answerFields.replaceChildren();
    for(const [id,label,left,top,width,height] of book[4]?.fillInFields?.[page] ?? []) {
      const input=document.createElement('input');
      input.type='text';
      input.autocomplete='off';
      input.spellcheck=false;
      input.setAttribute('aria-label',label);
      input.title=label;
      Object.assign(input.style,{left:left+'%',top:top+'%',width:width+'%',height:height+'%'});
      const storageKey=['biology-notes.answer.v1',book[0],id].join('/');
      try { input.value=typedAnswers.get(storageKey) ?? localStorage.getItem(storageKey) ?? ''; }
      catch { input.value=typedAnswers.get(storageKey) ?? ''; }
      input.addEventListener('input',()=>{
        typedAnswers.set(storageKey,input.value);
        try { localStorage.setItem(storageKey,input.value); } catch {}
      });
      answerFields.append(input);
    }
    answerFields.inert=tool!=='view';
  }
  let returnPage=0,viewingKey=false;
  const answerMarker=el('notes-answer-marker');
  const answersFor=n=>[book?.[4]?.answerPages?.[n]].flat().filter(Boolean);
  questionPicker.addEventListener('change',()=>{
    if(!questionPicker.value)return;
    const destination=Number(questionPicker.value);
    const from=!viewingKey && answersFor(page).includes(destination)?page:0;
    if(from)returnPage=from;
    changePage(destination,from);
  });
  answerButton.addEventListener('click',()=>{
    if(viewingKey && returnPage){const question=returnPage;returnPage=0;changePage(question);return;}
    const [target]=answersFor(page);
    if(target) {
      returnPage=page;
      changePage(target,page);
    } else if(returnPage) changePage(returnPage);
  });

  function changePage(nextPage,originPage=0) {
    finishStroke();
    if (!book) return;
    page = Math.min(book[1], Math.max(1, Math.trunc(nextPage) || page));
    showAnswerFields();
    const links=book[4]?.answerPages;
    const correction=book[4]?.errata?.[page],erratum=el('notes-erratum');
    erratum.hidden=!correction;
    erratum.open=false;
    erratum.lastElementChild.replaceChildren(...(correction??[]).map(line=>{
      const p=document.createElement('p');p.textContent=line;return p;
    }));
    returnPage=originPage;
    viewingKey=Boolean(originPage);
    const answerPages=viewingKey?[]:answersFor(page),keyPage=answerPages[0];
    const questions=Object.keys(links ?? {}).map(Number).filter(n=>answersFor(n).includes(page));
    if(!returnPage && !keyPage && questions.length===1) returnPage=questions[0];
    const multipleAnswers=answerPages.length>1;
    questionPicker.hidden=!multipleAnswers && (Boolean(returnPage) || questions.length<2);
    questionPicker.setAttribute('aria-label',multipleAnswers?'選答案頁 · Choose answer page':'選題目頁 · Choose question page');
    questionPicker.replaceChildren(new Option(multipleAnswers?'答案頁 ▾':'題目 ▾',''),...(multipleAnswers?answerPages:questions).map(n=>
      new Option('p.'+n+' · '+(multipleAnswers?'答案':book[4].questionLabels?.[n] ?? '題目'),n)));
    answerButton.hidden=!keyPage&&!returnPage;
    answerButton.textContent=keyPage?'答案':'返題目';
    answerButton.title=keyPage?'答案 · Answer key · p.'+keyPage:'返回題目 · Back to question · p.'+returnPage;
    answerButton.setAttribute('aria-label',answerButton.title);
    positions.set(book[0], page);
    number.value = page;
    number.max = book[1];
    el('notes-count').value = '/ ' + book[1];
    picker.textContent = page + ' / ' + book[1] + ' ▾';
    picker.setAttribute('aria-label','選擇筆記頁碼 · Choose page (' + page + '/' + book[1] + ')');
    for(const button of pageGrid.children) {
      if(Number(button.dataset.page)===page) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    }
    previous.disabled = page <= 1;
    next.disabled = page >= book[1];
    const sharedPages = book[4];
    const pageSource = sharedPages && page > sharedPages.after ? sharedPages.source : book[0];
    const inkRange = sharedPages?.inkRanges?.find(([first,last]) => first <= page && page <= last);
    const inkSource = inkRange ? inkRange[2] : pageSource;
    const inkPage = inkRange ? inkRange[3] + page - inkRange[0] : page;
    key = ['biology-notes.ink.v1', inkSource, inkPage].join('/');
    try {
      strokes = memory.get(key) ?? JSON.parse(localStorage.getItem(key) || '[]');
    } catch { strokes = memory.get(key) ?? []; }
    undo.disabled = !history.get(key)?.length;
    saved.value = '';
    ready = false;
    clearLaser();
    context.clearRect(0, 0, canvas.width, canvas.height);
    sheet.alt = book[2] + ' · ' + page;
    sheet.src = ['notes-pages', pageSource, String(page).padStart(3, '0') + '.webp'].join('/');
    el('notes-view').scrollTop = 0;
    const anchor=originPage===page?book[4]?.answerAnchors?.[page]:undefined;
    answerMarker.hidden=!Number.isFinite(anchor);
    if(!answerMarker.hidden){
      answerMarker.style.top=anchor*100+'%';
      const focusAnswer=()=>{
        if(answerMarker.hidden || originPage!==page || !viewingKey)return;
        const view=el('notes-view');
        view.scrollTop=Math.max(0,anchor*sheet.clientHeight-view.clientHeight*.23);
      };
      if(sheet.complete)focusAnswer();else sheet.addEventListener('load',focusAnswer,{once:true});
    }
    const questionPages=returnPage?[returnPage]:questions;
    document.dispatchEvent(new CustomEvent('lesson-notes-page',{detail:{book:book[0],page,questionPages,originPage}}));
  }

  function selectBook() {
    returnPage=0;
    book = list[select.selectedIndex];
    select.title=book[3];
    const download=el('notes-download'), pdfFile=book[4]?.pdfFile;
    download.hidden=!pdfFile;
    if(pdfFile) {
      download.href=['notes-pages',book[0],pdfFile].map(encodeURIComponent).join('/');
      download.download=book[3]+'.pdf';
    } else {
      download.removeAttribute('href');
    }
    pageGrid.replaceChildren(...Array.from({length:book[1]},(_,index)=>{
      const button=document.createElement('button');
      button.type='button';
      button.dataset.page=index+1;
      button.textContent=index+1;
      button.className='control';
      return button;
    }));
    changePage(positions.get(book[0]) ?? 1);
  }

  function showPicker(open,focus=false) {
    menu.hidden=!open;
    picker.setAttribute('aria-expanded',String(open));
    if(open) {
      const current=pageGrid.querySelector('[aria-current=page]');
      current?.scrollIntoView({block:'nearest'});
      if(focus) current?.focus({preventScroll:true});
    } else if(focus) picker.focus();
  }

  function openTopic(topic) {
    list = books[topic];
    if (!list) return;
    select.replaceChildren(...list.map(([id, , label, stem]) => {
      const option=new Option(label,id);
      option.title=stem;
      return option;
    }));
    selectBook();
    showPicker(false);
  }

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    const unit = value => Math.min(1, Math.max(0, value));
    return [unit((event.clientX - rect.left) / rect.width), unit((event.clientY - rect.top) / rect.height)];
  }

  function clearLaser() {
    if(animation) cancelAnimationFrame(animation);
    animation=0;
    trail=[];
    beam.clearRect(0,0,laser.width,laser.height);
  }

  function drawLaser(now) {
    trail=trail.filter(p=>now-p[2]<1150);
    beam.clearRect(0,0,laser.width,laser.height);
    beam.lineCap='round';
    for(let i=1;i<trail.length;i++){
      const [x,y,t]=trail[i], [px,py,previousTime]=trail[i-1];
      if(t-previousTime>125) continue;
      const alpha=Math.max(0,1-(now-t)/1150);
      beam.strokeStyle='rgba(241,24,53,'+(.64*alpha)+')';
      beam.lineWidth=laser.width*(.003+.007*alpha);
      beam.beginPath();
      beam.moveTo(px*laser.width,py*laser.height);
      beam.lineTo(x*laser.width,y*laser.height);
      beam.stroke();
    }
    if(trail.length){
      const [x,y,t]=trail[trail.length-1];
      beam.fillStyle='rgba(241,24,53,'+(.9*(1-(now-t)/1150))+')';
      beam.beginPath();
      beam.arc(x*laser.width,y*laser.height,laser.width*.007,0,2*Math.PI);
      beam.fill();
    }
    animation=trail.length?requestAnimationFrame(drawLaser):0;
  }

  function finishStroke() {
    if (pointer === null) return;
    const ended = pointer;
    pointer = null;
    if (canvas.hasPointerCapture(ended)) canvas.releasePointerCapture(ended);
    if (active) {
      remember();
      strokes = [...strokes, active];
      active = null;
      save();
    }
    repaint();
  }

  sheet.addEventListener('load', () => {
    ready = true;
    canvas.width = laser.width = sheet.naturalWidth;
    canvas.height = laser.height = sheet.naturalHeight;
    repaint();
  });
  sheet.addEventListener('error', () => {
    ready = false;
    saved.value = '筆記頁暫時未能載入 · Page unavailable';
  });
  canvas.addEventListener('pointerdown', event => {
    if (!ready || !canvas.classList.contains('writable') || pointer !== null || event.button !== 0) return;
    event.preventDefault();
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    const start = point(event);
    active = {tool, colour, points: [start]};
    repaint();
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer) return;
    const samples = event.getCoalescedEvents?.() ?? [];
    for (const sample of samples.length ? samples : [event]) {
      const coordinate = point(sample);
      active?.points.push(coordinate);
    }
    repaint();
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(name, event => { if (event.pointerId === pointer) finishStroke(); });
  }
  for (const button of buttons) button.addEventListener('click', () => {
    finishStroke();
    chooseTool(tool===button.dataset.tool?'view':button.dataset.tool);
  });
  for(const button of swatches) button.addEventListener('click',()=>{
    colour=button.dataset.colour;
    for(const swatch of swatches) swatch.setAttribute('aria-pressed',String(swatch===button));
  });
  el('notes-sheet').addEventListener('pointermove',event=>{
    if(!ready||tool!=='laser') return;
    trail.push([...point(event),performance.now()]);
    if(!animation) animation=requestAnimationFrame(drawLaser);
  });
  select.addEventListener('change', selectBook);
  picker.addEventListener('click',()=>showPicker(menu.hidden,true));
  el('notes-jump').addEventListener('submit',event=>{
    event.preventDefault();
    changePage(Number(number.value));
    showPicker(false,true);
  });
  pageGrid.addEventListener('click',event=>{
    const button=event.target.closest('[data-page]');
    if(!button) return;
    changePage(Number(button.dataset.page));
    showPicker(false,true);
  });
  document.addEventListener('pointerdown',event=>{
    if(!menu.hidden&&!menu.contains(event.target)&&!picker.contains(event.target)) showPicker(false);
  });
  previous.addEventListener('click', () => changePage(page - 1));
  next.addEventListener('click', () => changePage(page + 1));
  undo.addEventListener('click', () => {
    const stack = history.get(key);
    if (!stack?.length) return;
    strokes = stack.pop();
    undo.disabled = !stack.length;
    save();
    repaint();
  });
  clear.addEventListener('click',()=>{
    if(!strokes.length) return;
    remember();
    strokes=[];
    save();
    repaint();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      if(!menu.hidden){showPicker(false,true); return;}
      finishStroke(); chooseTool('view');
    }
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'&&tool!=='view'&&
       !event.target.closest('input,select,textarea')){
      event.preventDefault();
      undo.click();
    }
  });
  function openBook(id) {
    if (book?.[0] === id || !list.some(entry => entry[0] === id)) return;
    select.value = id;
    selectBook();
  }
  return {openTopic, openBook, changePage};
})();
