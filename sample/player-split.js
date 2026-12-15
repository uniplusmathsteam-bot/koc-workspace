/* Resize the two study panes without touching either pane's reading state. */
(() => {
  const splitter = document.querySelector('#splitter');
  const workspace = splitter.parentElement;
  const stacked = matchMedia('(max-width: 740px)');
  const key = 'biology-player.split.v1';
  const preferred = {side:60, stack:60};
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    for (const mode of ['side', 'stack']) {
      if (Number.isFinite(saved[mode])) preferred[mode] = saved[mode];
    }
  } catch {}
  let effective = 60, pointer = null;
  const mode = () => stacked.matches ? 'stack' : 'side';
  const dividerSize = () => stacked.matches ? splitter.offsetHeight : splitter.offsetWidth;

  function display(value) {
    const {width, height} = workspace.getBoundingClientRect();
    const size = (stacked.matches ? height : width) - dividerSize();
    if (size <= 0) return;
    const minimum = Math.min(45, (stacked.matches ? 140 : 180) / size * 100);
    effective = Math.min(100 - minimum, Math.max(minimum, value));
    workspace.style.setProperty('--notes-share', effective + 'fr');
    workspace.style.setProperty('--video-share', (100 - effective) + 'fr');
    splitter.setAttribute('aria-orientation', stacked.matches ? 'horizontal' : 'vertical');
    splitter.setAttribute('aria-valuemin', String(Math.floor(minimum)));
    splitter.setAttribute('aria-valuemax', String(Math.ceil(100 - minimum)));
    splitter.setAttribute('aria-valuenow', String(Math.round(effective)));
    splitter.setAttribute('aria-valuetext', '筆記 ' + Math.round(effective) + '%');
  }

  function save() {
    preferred[mode()] = effective;
    try { localStorage.setItem(key, JSON.stringify(preferred)); } catch {}
  }

  function move(event) {
    const rect = workspace.getBoundingClientRect();
    const offset = stacked.matches ? event.clientY - rect.top : event.clientX - rect.left;
    const size = stacked.matches ? rect.height : rect.width;
    const divider = dividerSize();
    display((offset - divider / 2) / (size - divider) * 100);
  }

  splitter.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0) return;
    event.preventDefault();
    splitter.focus({preventScroll:true});
    pointer = event.pointerId;
    splitter.setPointerCapture(pointer);
    workspace.classList.add('resizing');
  });
  splitter.addEventListener('pointermove', event => { if (event.pointerId === pointer) move(event); });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    splitter.addEventListener(name, event => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      workspace.classList.remove('resizing');
      save();
    });
  }
  splitter.addEventListener('dblclick', () => { display(60); save(); });
  splitter.addEventListener('keydown', event => {
    const minus = stacked.matches ? 'ArrowUp' : 'ArrowLeft';
    const plus = stacked.matches ? 'ArrowDown' : 'ArrowRight';
    const values = {[minus]:effective - 3, [plus]:effective + 3, Home:0, End:100};
    if (!(event.key in values)) return;
    event.preventDefault();
    display(values[event.key]);
    save();
  });
  const resize = () => { if (pointer === null) display(preferred[mode()]); };
  new ResizeObserver(resize).observe(workspace);
  stacked.addEventListener('change', resize);
})();
