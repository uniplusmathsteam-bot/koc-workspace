/* Open the teaching point chosen in the chapter player using the original app controls. */
(() => {
  const query = new URLSearchParams(location.search);
  function restorePanelsOnce(key, restore){
    try {
      if(localStorage.getItem(key))return;
    } catch {}
    restore();
    try { localStorage.setItem(key,'1'); } catch {}
  }
  const app = window.NutritionApp;
  if (app) {
    const topic = app.lessons.findIndex(lesson => lesson.id === query.get('topic'));
    if (topic < 0) return;
    app.setTopic(topic);
    for (const key of ['application', 'experiment', 'function']) {
      const select = document.querySelector('[data-choice-select="' + key + '"]');
      const value = query.get(key);
      if (select && value && Array.from(select.options).some(option => option.value === value)) {
        select.value = value;
        select.dispatchEvent(new Event('change', {bubbles: true}));
      }
    }
    return;
  }
  const organ = document.getElementById('organSelect');
  if (organ && query.has('organ')) {
    restorePanelsOnce('sb02-original-digestion-panels-v1',()=>{
      for(const key of ['anatomy','mechanism','description']){
        const toggle=document.querySelector('[data-show="'+key+'"]');
        if(toggle?.getAttribute('aria-pressed')==='false')toggle.click();
      }
    });
    organ.value = query.get('organ');
    organ.dispatchEvent(new Event('change', {bubbles: true}));
  }
})();
