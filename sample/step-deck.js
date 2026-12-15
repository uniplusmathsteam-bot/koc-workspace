(() => {
  'use strict';
  const $=id=>document.getElementById(id), stage=document.querySelector('.stage');
  const still=$('still'),video=$('clip'),nav=$('builds');
  const warmPictures=new Map();
  let chapter, index=0, phase='ready',automatic=false, ticket=0, alarm;
  const part=()=>chapter.parts[index];
  const send=(type,data={})=>parent.postMessage({type,sequence:chapter?.sequence,...data},'*');
  function sourceTime(){
    const p=part();
    if(phase==='held')return p.end;
    if(phase==='ready')return p.start;
    const tick=Math.floor(video.currentTime*30);
    const runs=p.timing[2];
    if(!runs.length)return Math.min(p.end,p.start+tick/18);
    const run=runs.findLast(r=>r[1]<=tick)||runs[0];
    return Math.min(p.end,p.start+(run[0]+Math.min(run[2]-1,Math.max(0,tick-run[1])))/18);
  }
  function tell(){if(chapter)send('lesson-step-position',{index:chapter.first+index,phase,time:sourceTime(),automatic,rate:video.playbackRate});}
  function warm(i){
    const p=chapter.parts[i];if(!p)return;
    for(const src of [p.first,p.last]){
      if(warmPictures.has(src))continue;
      const img=new Image();img.src=src;warmPictures.set(src,img);
      if(warmPictures.size>12)warmPictures.delete(warmPictures.keys().next().value);
    }
  }
  function controls(){
    const last=index===chapter.parts.length-1, moving=phase==='playing'||phase==='paused';
    const staticEnd=last&&phase==='held'&&part().timing[1]===1;
    const label=staticEnd?(chapter.more?'下一章 →':'已完成'):moving?'即看結果':phase==='ready'?'播放此步 →':last?'由頭播放':'下一步 →';
    $('next').textContent=label;stage.setAttribute('aria-label',label);
    $('next').disabled=staticEnd&&!chapter.more;
    $('prev').disabled=index===0;$('replay').disabled=phase==='ready';
    $('auto').textContent=automatic?'停止連播':'連播';$('auto').setAttribute('aria-pressed',String(automatic));
    $('chapter-next').hidden=!(last&&phase==='held'&&chapter.more&&!staticEnd);
    $('status').textContent=(index+1)+' / '+chapter.parts.length+'　'+({ready:'撳畫面開始',playing:'播放中 · 再撳即看結果',paused:'暫停',held:last?'本章完畢':'停喺結果'})[phase];
    $('pause').disabled=!moving;$('pause').textContent=phase==='paused'?'繼續':'暫停';
    $('scrub').disabled=!moving;
    [...nav.children].forEach((b,i)=>i===index?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
    const chosen=nav.children[index];if(chosen)nav.scrollLeft+=Math.min(0,chosen.offsetLeft-nav.offsetLeft-nav.scrollLeft)+Math.max(0,chosen.offsetLeft+chosen.offsetWidth-nav.offsetLeft-nav.scrollLeft-nav.clientWidth);
    tell();
  }
  function cancel(){
    ticket++;clearTimeout(alarm);video.onplaying=video.onended=video.onloadedmetadata=video.onerror=null;video.pause();
  }
  function freeze(i,ready=false){
    cancel();index=i;phase=ready?'ready':'held';
    video.hidden=true;still.src=ready?part().first:part().last;still.hidden=false;
    $('scrub').value=ready?0:1;warm(i+1);controls();
  }
  function finish(){
    if(phase!=='playing')return;
    const follow=automatic && index+1<chapter.parts.length;
    if(!follow)automatic=false;
    freeze(index);
    if(follow)start(index+1);
  }
  function checkEnd(){
    clearTimeout(alarm);
    if(phase!=='playing'||video.paused||video.seeking||video.readyState<2)return;
    const left=part().timing[1]/30-video.currentTime;
    if(left<=.018){finish();return;}
    // Some approved Canva-style clips carry a longer chapter metadata track.
    // Hold when the picture stream ends, even if the container clock runs on.
    alarm=setTimeout(checkEnd,Math.min(200,Math.max(10,left*1000/video.playbackRate)));
  }
  function start(i,offset=0,paused=false){
    cancel();index=i;phase=paused?'paused':'playing';
    const p=part(),id=ticket;
    warm(i);warm(i+1);
    video.hidden=true;still.src=p.first;still.hidden=false;
    if(p.timing[1]===1){
      // Static cards have no animation to wait for. Manual holds indefinitely.
      const follow=automatic&&i+1<chapter.parts.length;
      if(!follow)automatic=false;
      freeze(i);
      if(follow)alarm=setTimeout(()=>{if(automatic)start(i+1)},450);
      return;
    }
    video.muted=true;video.src=p.clip;
    const rate=parseFloat($('speed').value);video.defaultPlaybackRate=video.playbackRate=rate;
    video.onloadedmetadata=()=>{
      if(id!==ticket)return;
      const rel=Math.max(0,Math.round(offset*18));
      let tick=rel;
      if(p.timing[2].length){const r=p.timing[2].findLast(r=>r[0]<=rel)||p.timing[2][0];tick=r[1]+Math.max(0,Math.min(r[2]-1,rel-r[0]));}
      if(tick)video.currentTime=Math.min((p.timing[1]-1)/30,tick/30);
      if(paused){video.hidden=false;still.hidden=true;}
    };
    video.onplaying=()=>{if(id===ticket){still.hidden=true;video.hidden=false;checkEnd()}};
    video.onended=()=>{if(id===ticket)finish()};
    video.onerror=()=>{if(id===ticket){automatic=false;freeze(i);$('status').textContent='短片未能載入 · 已顯示結果'}};
    $('scrub').value=0;controls();
    if(!paused)video.play().catch(()=>{if(id===ticket&&phase==='playing'){phase='paused';controls()}});
  }
  function next(){
    if(!chapter)return;
    automatic=false;
    if(phase==='held'&&index+1===chapter.parts.length&&part().timing[1]===1){
      if(chapter.more)send('lesson-step-next-chapter');return;
    }
    if(phase==='playing'||phase==='paused')freeze(index);
    else start(phase==='ready'?index:index+1<chapter.parts.length?index+1:0);
  }
  function prev(){if(chapter&&index>0){automatic=false;freeze(index-1);}}
  function configure(data){
    cancel();chapter=data;index=data.index-data.first;automatic=!!data.automatic;
    $('zh').textContent=data.zh;$('en').textContent=data.en;
    if(data.rate)$('speed').value=data.rate+'×';
    if($('speed').selectedIndex<0)$('speed').value='1×';
    nav.replaceChildren(...data.parts.map((p,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'　'+p.title;b.onclick=()=>{automatic=false;start(i)};return b;}));
    if(data.phase==='playing'||data.phase==='paused')start(index,data.offset,data.phase==='paused');
    else freeze(index,data.phase!=='held'&&part().timing[1]>1);
    stage.focus({preventScroll:true});
  }
  stage.onclick=$('next').onclick=next;$('prev').onclick=prev;
  $('replay').onclick=()=>{automatic=false;start(index)};
  $('chapter-next').onclick=()=>send('lesson-step-next-chapter');
  $('auto').onclick=()=>{
    automatic=!automatic;
    if(automatic&&phase==='paused'){phase='playing';video.play().catch(()=>{});}
    else if(automatic&&phase!=='playing'){start(phase==='ready'?index:index+1<chapter.parts.length?index+1:0);return;}
    controls();
  };
  $('pause').onclick=()=>{if(phase==='playing'){phase='paused';video.pause();}else if(phase==='paused'){phase='playing';video.play().catch(()=>{});}controls();};
  $('speed').onchange=()=>{video.defaultPlaybackRate=video.playbackRate=parseFloat($('speed').value);checkEnd();tell();};
  $('scrub').oninput=()=>{if(video.readyState>=1)video.currentTime=Math.min((part().timing[1]-1)/30,Number($('scrub').value)*part().timing[1]/30);};
  video.ontimeupdate=()=>{if(chapter&&(phase==='playing'||phase==='paused')){$('scrub').value=Math.min(1,video.currentTime*30/part().timing[1]);tell();checkEnd();}};
  document.addEventListener('keydown',e=>{
    if(!chapter||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('input,select'))return;
    if(e.key==='ArrowRight'||(e.key===' '&&(e.target===stage||e.target===document.body))){e.preventDefault();next();}
    else if(e.key==='ArrowLeft'){e.preventDefault();prev();}
  });
  window.addEventListener('message',e=>{
    if(e.source!==parent)return;
    if(e.data?.type==='lesson-step-open')configure(e.data);
    if(e.data?.type==='lesson-step-stop'){cancel();chapter=null;video.removeAttribute('src');video.load();}
    if(e.data?.type==='lesson-step-key'){if(e.data.key==='ArrowRight')next();else prev();}
  });
  send('lesson-step-ready');
})();
