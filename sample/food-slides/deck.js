/* Each build contains the author's rendered slide elements and their timed
   changes between two native presentation clicks. Only this slide is loaded. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const display=$('display'),paper=$('paper'),input=$('page'),state=$('state'),notice=$('notice');
  const total=310;
  let page=0,build=0,deck=null,revision=0,playback=0;
  const files=new Map(),pending=new Map();
  window.FoodSlides={async receive(n,encoded){
    try{
      const binary=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
      const content=new Blob([binary]).stream().pipeThrough(new DecompressionStream('gzip'));
      const parsed=await new Response(content).json();
      files.set(n,parsed);
      for(const key of files.keys())if(Math.abs(n-key)>2)files.delete(key);
      pending.get(n)?.resolve(parsed);
    }catch(err){pending.get(n)?.reject(err);}
    finally{pending.delete(n);}
  }};
  function load(n){
    if(files.has(n))return Promise.resolve(files.get(n));
    if(pending.has(n))return pending.get(n).promise;
    let resolve,reject;
    const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
    pending.set(n,{promise,resolve,reject});
    const s=document.createElement('script');s.src='p'+n+'.js';
    s.onerror=()=>{reject(Error('Slide '+n));pending.delete(n);s.remove();};
    s.onload=()=>s.remove();document.head.append(s);return promise;
  }
  function patch(parent,node,id,list){
    const item=list[id];
    if(node && node._slideId===id && node._slideTable===list)return node;
    if(typeof item==='string'){
      if(node?.nodeType===3)node.nodeValue=item;
      else{const next=document.createTextNode(item);if(node)node.replaceWith(next);else parent.append(next);node=next;}
    }else{
      const [tag,attrs,css,svg]=item,ns=svg?'http://www.w3.org/2000/svg':'http://www.w3.org/1999/xhtml';
      if(!node||node.localName!==tag||node.namespaceURI!==ns){
        const next=document.createElementNS(ns,tag);
        if(node)node.replaceWith(next);else parent.append(next);node=next;
      }
      const a=list[attrs];
      if(node._attrs!==a){
        for(const k of Object.keys(node._attrs||{}))if(!(k in a))node.removeAttribute(k);
        for(const [k,v] of Object.entries(a))if(node.getAttribute(k)!==v){
          if(k==='xlink:href')node.setAttributeNS('http://www.w3.org/1999/xlink',k,v);else node.setAttribute(k,v);
        }
        node._attrs=a;
      }
      if(node._css!==list[css]){node.style.cssText=list[css];node._css=list[css];}
      for(let i=4;i<item.length;i++)patch(node,node.childNodes[i-4],item[i],list);
      while(node.childNodes.length>item.length-4)node.lastChild.remove();
    }
    node._slideId=id;node._slideTable=list;return node;
  }
  function present(i,animate){
    build=i;const entry=deck[i],frames=entry.frames,ticket=++playback;
    const draw=j=>patch(paper,paper.firstChild,frames[j][1],entry.list);
    state.textContent='步驟 '+(i+1)+' / '+deck.length;
    $('back').disabled=page===1&&i===0;$('next').disabled=page===total&&i===deck.length-1;
    if(!animate||frames.length===1){draw(frames.length-1);return;}
    draw(0);const start=performance.now();let at=0;
    function advance(t){
      if(ticket!==playback)return;
      let j=at;while(j+1<frames.length&&frames[j+1][0]<=t-start)j++;
      if(j!==at){draw(j);at=j;}
      if(at+1<frames.length)requestAnimationFrame(advance);
    }
    requestAnimationFrame(advance);
  }
  async function go(n,where='first'){
    if(!Number.isInteger(n)||n<1||n>total){input.value=page||1;return;}
    const token=++revision;++playback;deck=null;page=n;input.value=n;notice.hidden=false;notice.textContent='載入簡報…';
    try{
      const result=await load(n);if(token!==revision)return;
      deck=result;notice.hidden=true;present(where==='last'?deck.length-1:0,where==='transition');
      if(n<total)load(n+1).catch(()=>{});
    }catch{if(token===revision){notice.textContent='第 '+n+' 頁未能載入。按 Enter 重試。';}}
  }
  function next(){if(!deck)return;if(build+1<deck.length)present(build+1,true);else if(page<total)go(page+1,'transition');}
  function back(){if(!deck)return;if(build>0)present(build-1,false);else if(page>1)go(page-1,'last');}
  $('next').onclick=next;$('back').onclick=back;
  display.addEventListener('click',e=>{if(e.target.closest('video,audio'))return;display.focus();next();});
  input.addEventListener('change',()=>go(Number(input.value)));
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){go(Number(input.value));display.focus();}});
  document.addEventListener('keydown',e=>{
    if(e.target===input||e.target.closest('video,audio')||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
    if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();next();}
    else if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();back();}
    else if(e.key==='Enter'&&!deck)go(page);
  });
  new ResizeObserver(()=>paper.style.setProperty('--zoom',Math.min(display.clientWidth/1280,display.clientHeight/720))).observe(display);
  function fromHash(){go(Number(location.hash.slice(1))||1);}
  window.addEventListener('hashchange',fromHash);fromHash();
  window.addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='food-slide')go(e.data.page);});
})();
