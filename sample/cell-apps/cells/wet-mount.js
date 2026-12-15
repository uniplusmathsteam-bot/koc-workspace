/* Side elevation of the slide. The lower edge stays at the stain while the free edge descends. */
function wetMountSideView(stage, onComplete) {
    const panel = document.createElement('div');
    panel.className = 'mount-side';
    panel.hidden = true;
    panel.innerHTML = `
      <strong>Side view · 載玻片側視圖</strong>
      <svg viewBox="0 0 320 145" role="img" aria-label="One edge touches the drop. The opposite edge lowers around that point.">
        <path d="M10 119 H307 V126 H10 Z" fill="#91b6c5" stroke="#d7eaf0"/>
        <path class="mount-liquid" fill-opacity=".8"/>
        <path d="M84 118 Q96 114 112 118" fill="none" stroke="#d4b694" stroke-width="2"/>
        <path class="mount-cover" d="M66 116 h131" stroke="#b2eafb" stroke-width="3.3" stroke-linecap="round"/>
        <path class="mount-arc" fill="none" stroke="#e8c28c" stroke-dasharray="2 2"/>
        <circle cx="66" cy="116" r="3.1" fill="#fbcc7f"/>
        <text x="228" y="85" fill="#e9f4f7" font-size="17" class="mount-degrees"></text>
      </svg>
      <p class="mount-caption" aria-live="polite"></p>
      <button type="button" class="mount-lower"></button>`;
    stage.append(panel);
    const find = name => panel.querySelector('.mount-' + name);
    const button = find('lower');
    let frame = 0;
    let complete = false;
    function draw(progress) {
        const angle = 45 * (1 - progress);
        const radians = angle * Math.PI / 180;
        find('cover').setAttribute('transform', 'rotate(' + -angle + ' 66 116)');
        find('degrees').textContent = Math.round(angle) + '°';
        const x = 66 + 32 * Math.cos(radians), y = 116 - 32 * Math.sin(radians);
        find('arc').setAttribute('d', angle > 1 ? 'M98 116 A32 32 0 0 0 ' + x + ' ' + y : '');
        // Preserve contact at the near edge. The meniscus advances as the gap narrows.
        const length = 53 + 75 * progress * progress;
        const height = Math.min(16, length * .32 * Math.tan(radians));
        find('liquid').setAttribute('d', 'M64 119 L66 116 Q' + (72+length*.36) + ' ' + (116-height) + ' ' + (66+length) + ' 116 Q' + (69+length) + ' 117 ' + (70+length) + ' 119 Z');
    }
    function reset() { cancelAnimationFrame(frame); panel.hidden = true; button.disabled = false; complete = false; }
    function show(colour) {
        reset(); panel.hidden = false; find('liquid').setAttribute('fill',colour);
        find('caption').textContent = '一邊先接觸液滴，另一邊抬起約 45°。 Rest one edge against the drop at about 45°.';
        button.textContent = '慢慢放低 · Lower slowly'; draw(0);
    }
    button.onclick = () => {
        if (complete) { show(find('liquid').getAttribute('fill')); return; }
        button.disabled = true;
        find('caption').textContent = '保持接觸，慢慢放低另一邊。 Keep the edge in contact as the liquid spreads.';
        const start = performance.now();
        function tick(now) {
            const t = Math.min(1,(now-start)/1750);
            draw(t*t*(3-2*t));
            if (t < 1) { frame = requestAnimationFrame(tick); return; }
            complete = true; button.disabled = false; button.textContent = '重播 · Replay';
            find('caption').textContent = '液體鋪開 → 減少困住氣泡。 The liquid spreads under the glass, reducing trapped air.';
            onComplete();
        }
        frame = requestAnimationFrame(tick);
    };
    return {show, reset};
}

