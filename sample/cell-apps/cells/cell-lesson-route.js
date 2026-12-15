/* The original lesson owns the step and the drawing. Notes select a view using its own buttons. */
(() => {
  const buttons = new Map([...document.querySelectorAll('[data-cell-btn]')].map(button=>[button.dataset.cellBtn,button]));
  buttons.set('compare',document.getElementById('compareBtn'));
  buttons.set('table',document.getElementById('tableBtn'));
  function currentView(){
    if(document.body.classList.contains('table-mode'))return 'table';
    if(document.body.classList.contains('compare-mode'))return 'compare';
    return document.querySelector('[data-cell-btn][aria-selected="true"]')?.dataset.cellBtn;
  }
  function open(view){
    if(currentView()!==view)buttons.get(view)?.click();
  }
  open(location.hash.slice(1));
  window.addEventListener('hashchange',()=>open(location.hash.slice(1)));
  if(parent===window)return;
  window.addEventListener('message',event=>{
    if(event.source===parent && event.data?.type==='cell-lesson-open')open(event.data.view);
  });
  document.addEventListener('click',event=>{
    if(event.target.closest('[data-cell-btn],#compareBtn,#tableBtn'))parent.postMessage({type:'cell-lesson-view',view:currentView()},'*');
  });
  parent.postMessage({type:'cell-lesson-ready'},'*');
})();
