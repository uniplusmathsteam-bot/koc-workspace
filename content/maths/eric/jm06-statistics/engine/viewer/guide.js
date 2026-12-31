import { BOOK_DIR, GUIDE_BY_ID } from "../book.js";

/**
 * Solution guides: the question's figure animated step by step, following the
 * teacher's working (book.json "guides"). The film button in the answer's
 * control strip opens the video in a dialog. tools/render_media.py renders it.
 * The controls sit under the video, not over it, so a paused or finished frame
 * shows the whole figure.
 *
 * A guide with "stops" (the ends of its slides, in seconds) plays like a slide
 * deck: the video pauses at each stop until ▶ or the space bar plays the next
 * slide. ›, → or Page Down jumps to the next slide, or to the last frame when
 * the guide is already on the last slide. ‹, ← or Page Up restarts the current
 * slide once it has started, otherwise the previous slide or the first frame.
 * The progress bar
 * can be dragged anywhere; the picture jumps to the release time. Presentation
 * clickers send Page Down and Page Up. "Pause each slide" can be switched off
 * to play straight through; the choice is remembered.
 */

const ICON = `<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2" y="4" width="16" height="12" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8.2 7.3v5.4l4.6-2.7z" fill="currentColor"/></svg>`;
const STEP_KEY = "guide-step";

export function guideButton(id) {
  return `<button type="button" data-act="guide" data-q="${id}" title="Play the solution guide">${ICON}</button>`;
}

let modal = null;
let trigger = null;
let frame = 0;
let stops = [];
let target = null;
let scrubbing = false;
let scrubAt = null;
let pending = null;
let seekTries = 0;

const $ = (sel) => modal.querySelector(sel);

function clock(s) {
  const t = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

function stepping() {
  return stops.length > 0 && localStorage.getItem(STEP_KEY) !== "off";
}

function shownAt() {
  const v = $("video");
  // A seek is not finished until the picture lands. Keep the clock and the bar
  // on the time the user chose, or a slow seek reads as a jump back to 0.
  if (pending != null && Math.abs((v.currentTime || 0) - pending) > 0.05) return pending;
  return v.currentTime || 0;
}

function seekTo(time) {
  const v = $("video");
  const d = v.duration || 0;
  const t = Math.max(0, Math.min(d, time));
  pending = t;
  seekTries = 0;
  if (Math.abs((v.currentTime || 0) - t) > 0.01) v.currentTime = t;
  showTime();
}

/** A video that cannot seek makes the bar and the slide arrows look dead. */
function canSeek(v) {
  return v.seekable && v.seekable.length > 0 && v.seekable.end(0) > 0;
}

async function waitForSeek(v) {
  if (canSeek(v)) return;
  await new Promise((resolve) => {
    const done = () => {
      if (!canSeek(v) && v.readyState < 1) return;
      v.removeEventListener("loadedmetadata", done);
      v.removeEventListener("progress", done);
      resolve();
    };
    v.addEventListener("loadedmetadata", done);
    v.addEventListener("progress", done);
    setTimeout(done, 2500);
  });
}

function slideAt(at) {
  return stops.filter((s) => at > s + 0.05).length;
}

function startOfSlide(index) {
  if (index <= 0) return 0;
  const start = stops[index - 1] + 0.06;
  const v = $("video");
  const end = index < stops.length ? stops[index] : (v.duration || start);
  return Math.min(start, end);
}

function paintClock(at, d) {
  $(".gd-time").textContent = `${clock(at)} / ${clock(d)}`;
  if (stops.length) {
    const slide = slideAt(at) + 1;
    $(".gd-slide").textContent = `Slide ${Math.min(slide, stops.length + 1)} / ${stops.length + 1}`;
  }
}

function showTime() {
  if (scrubbing) return;
  const v = $("video");
  const d = v.duration || 0;
  const at = shownAt();
  $(".gd-seek").value = d ? String(Math.round((at / d) * 1000)) : "0";
  paintClock(at, d);
}

/** Halts on the armed stop once the video reaches it. */
function hold() {
  const v = $("video");
  if (!scrubbing && target !== null && !v.paused && v.currentTime >= target - 0.01) {
    const at = target;
    target = null;
    v.pause();
    // Stay on this slide. Seeking again can drop the clock back to the start.
    if (Math.abs(v.currentTime - at) > 0.05) v.currentTime = at;
  }
  showTime();
}

// Animation frames stop in a hidden or throttled tab; timeupdate still fires, so it backs them up.
function tick() {
  hold();
  frame = $("video").paused ? 0 : requestAnimationFrame(tick);
}

/** The next stop the playing video should halt at, if it pauses at each slide. */
function arm() {
  const v = $("video");
  const at = pending != null ? pending : (v.currentTime || 0);
  target = stepping() ? (stops.find((s) => s > at + 0.05) ?? null) : null;
}

function showState() {
  const v = $("video");
  const btn = $('[data-gd="play"]');
  const playing = !v.paused && !v.ended;
  btn.textContent = playing ? "❚❚" : v.ended ? "↻" : "▶";
  btn.title = playing ? "Pause (space)" : v.ended ? "Play again" : stops.length ? "Play the next slide (space)" : "Play (space)";
  btn.setAttribute("aria-label", btn.title);
  cancelAnimationFrame(frame);
  if (playing) frame = requestAnimationFrame(tick);
  showTime();
}

function toggle() {
  const v = $("video");
  if (v.ended) v.currentTime = 0;
  if (v.paused || v.ended) v.play().catch(() => {});
  else v.pause();
}

function replay() {
  const v = $("video");
  v.currentTime = 0;
  v.play().catch(() => {});
}

function seek(by) {
  const v = $("video");
  seekTo(Math.max(0, Math.min(v.duration || 0, shownAt() + by)));
}

/** Next slide, or the last frame when this is already the last slide. */
function next() {
  const v = $("video");
  if (!stops.length) return seek(5);
  target = null;
  v.pause();
  const i = slideAt(shownAt());
  seekTo(i >= stops.length ? (v.duration || 0) : startOfSlide(i + 1));
}

/** Restart this slide once it has started; otherwise the previous slide, or the first frame. */
function prev() {
  const v = $("video");
  if (!stops.length) return seek(-5);
  target = null;
  v.pause();
  const at = shownAt();
  const i = slideAt(at);
  const start = startOfSlide(i);
  if (at > start + 0.35) seekTo(start);
  else seekTo(i <= 0 ? 0 : startOfSlide(i - 1));
}

function showStep() {
  const on = stepping();
  const btn = $('[data-gd="step"]');
  btn.setAttribute("aria-pressed", String(on));
  btn.textContent = on ? "Pause each slide ✓" : "Pause each slide";
}

function toggleStep() {
  localStorage.setItem(STEP_KEY, stepping() ? "off" : "on");
  showStep();
  if (!$("video").paused) arm();
}

function fullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

function toggleFull() {
  const card = modal.firstElementChild;
  if (fullscreenElement()) {
    (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
  } else {
    const request = card.requestFullscreen || card.webkitRequestFullscreen;
    Promise.resolve(request?.call(card)).catch(() => {});
  }
}

function build() {
  modal = document.createElement("div");
  modal.className = "gd-modal";
  modal.hidden = true;
  modal.innerHTML = `
    <div class="gd-card" role="dialog" aria-modal="true" aria-labelledby="gd-title">
      <header>
        <strong id="gd-title"></strong>
        <button type="button" data-gd="step" class="gd-slides" aria-pressed="true" title="Stop at the end of every slide">Pause each slide</button>
        <button type="button" data-gd="full" title="Full screen (F)">Full screen</button>
        <button type="button" data-gd="replay" title="Play from the start">Replay ↻</button>
        <button type="button" data-gd="close" title="Close (Esc)">Close ✕</button>
      </header>
      <video playsinline preload="auto" disablepictureinpicture></video>
      <div class="gd-bar">
        <button type="button" data-gd="prev" class="gd-slides" title="Start of this slide, or the previous slide (← or Page Up)" aria-label="Previous slide">‹</button>
        <button type="button" data-gd="play">▶</button>
        <button type="button" data-gd="next" class="gd-slides" title="Next slide, or the last frame (→ or Page Down)" aria-label="Next slide">›</button>
        <input class="gd-seek" type="range" min="0" max="1000" step="1" value="0" aria-label="Position in the guide">
        <span class="gd-slide gd-slides"></span>
        <span class="gd-time">0:00 / 0:00</span>
      </div>
    </div>`;
  document.body.append(modal);
  const v = $("video");
  v.setAttribute("playsinline", "");
  v.addEventListener("loadedmetadata", () => {
    if (v.videoWidth && v.videoHeight) modal.firstElementChild.style.setProperty("--ar", String(v.videoWidth / v.videoHeight));
    showTime();
  });
  for (const type of ["play", "pause", "ended", "seeked"]) v.addEventListener(type, showState);
  v.addEventListener("play", arm);
  v.addEventListener("timeupdate", hold);
  v.addEventListener("ended", () => {
    // A slide stop is a pause, not the end of the guide. Keep the clock there.
    const stop = stops.find((s) => Math.abs(v.currentTime - s) < 0.2 || v.duration - s < 0.2);
    if (stop != null && stop < v.duration - 0.15) {
      v.currentTime = stop;
      v.pause();
    }
    showTime();
  });
  v.addEventListener("seeked", () => {
    if (pending != null && Math.abs(v.currentTime - pending) > 0.12 && seekTries < 2) {
      seekTries += 1;
      v.currentTime = pending;
      return;
    }
    pending = null;
    seekTries = 0;
    arm();
    showTime();
  });
  const seek = $(".gd-seek");
  const beginScrub = (event) => {
    scrubbing = true;
    target = null;
    if (!v.paused) v.pause();
    if (event?.pointerId != null) seek.setPointerCapture?.(event.pointerId);
    if (event?.clientX != null) scrubTo(event.clientX);
  };
  const endScrub = () => {
    if (!scrubbing) return;
    scrubbing = false;
    const d = v.duration || 0;
    const p = scrubAt != null ? scrubAt : Number(seek.value) / 1000;
    scrubAt = null;
    if (d) seekTo(p * d);
    arm();
    showTime();
  };
  const scrubTo = (clientX) => {
    const box = seek.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (clientX - box.left) / Math.max(1, box.width)));
    scrubAt = p;
    seek.value = String(Math.round(p * 1000));
    paintClock(p * (v.duration || 0), v.duration || 0);
  };
  seek.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    beginScrub(event);
  });
  // The dialog stops pointer events from bubbling, so a window listener on the
  // bubble path never sees the drag. Capture, and the bar itself, still do.
  const follow = (event) => {
    if (!scrubbing) return;
    scrubTo(event.clientX);
  };
  seek.addEventListener("pointermove", follow);
  seek.addEventListener("pointerup", endScrub);
  seek.addEventListener("pointercancel", endScrub);
  window.addEventListener("pointermove", follow, true);
  window.addEventListener("pointerup", endScrub, true);
  window.addEventListener("pointercancel", endScrub, true);
  seek.addEventListener("input", (event) => {
    if (!scrubbing) beginScrub(event);
    scrubAt = Number(event.target.value) / 1000;
    paintClock(scrubAt * (v.duration || 0), v.duration || 0);
  });
  seek.addEventListener("change", endScrub);
  let skipClick = false;
  const actOn = (event) => {
    if (skipClick) {
      skipClick = false;
      return;
    }
    const act = event.target.closest("[data-gd]")?.dataset.gd;
    if (act === "close" || event.target === modal) closeGuide();
    else if (act === "replay") replay();
    else if (act === "prev") prev();
    else if (act === "next") next();
    else if (act === "step") toggleStep();
    else if (act === "full") toggleFull();
    else if (act === "play" || event.target === v) toggle();
  };
  modal.addEventListener("click", actOn);
  // A click can be lost if the dialog swallows the pointer. The buttons act on release too.
  for (const name of ["prev", "next", "play"]) {
    $(`[data-gd="${name}"]`).addEventListener("pointerup", (event) => {
      if (event.button != null && event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      skipClick = true;
      if (name === "prev") prev();
      else if (name === "next") next();
      else toggle();
    });
  }
  // The reader pans, zooms and inks on these; the dialog keeps them to itself.
  for (const type of ["pointerdown", "pointermove", "pointerup", "wheel", "touchstart", "touchmove"]) {
    modal.addEventListener(type, (event) => event.stopPropagation(), { passive: true });
  }
}

function onKey(event) {
  if (event.key === "Tab") return;
  event.stopImmediatePropagation();
  const key = event.key.toLowerCase();
  if (key === "escape") {
    if (fullscreenElement()) return;
    event.preventDefault();
    closeGuide();
  } else if ((key === " " || key === "k") && !event.target.closest?.("button")) {
    event.preventDefault();
    toggle();
  } else if (key === "arrowright" || key === "pagedown") {
    event.preventDefault();
    next();
  } else if (key === "arrowleft" || key === "pageup") {
    event.preventDefault();
    prev();
  } else if (key === "f") {
    event.preventDefault();
    toggleFull();
  }
}

/** Opens the guide for question `id`; `label` is how the question is named in the title ("Q5"). */
export function openGuide(id, label) {
  const guide = GUIDE_BY_ID[id];
  if (!guide) return;
  if (!modal) build();
  trigger = document.activeElement;
  stops = Array.isArray(guide.stops) ? guide.stops : [];
  target = null;
  pending = null;
  seekTries = 0;
  scrubbing = false;
  scrubAt = null;
  modal.querySelectorAll(".gd-slides").forEach((el) => { el.hidden = !stops.length; });
  showStep();
  $("#gd-title").textContent = `${label}: solution guide`;
  const v = $("video");
  v.setAttribute("aria-label", `Animated solution guide for ${label}`);
  if (v.dataset.src !== guide.src) {
    v.dataset.src = guide.src;
    // The file name stays the same after a re-render, so ask for the current copy.
    const stamp = Date.now();
    v.poster = `${BOOK_DIR}${guide.poster}?r=${stamp}`;
    v.src = `${BOOK_DIR}${guide.src}?r=${stamp}`;
  } else {
    v.currentTime = 0;
  }
  modal.hidden = false;
  showState();
  window.addEventListener("keydown", onKey, true);
  $('[data-gd="close"]').focus({ preventScroll: true });
  waitForSeek(v).then(() => {
    if (modal.hidden) return;
    if (!canSeek(v)) {
      // The first load can finish before range requests work. Load it again.
      const src = v.src;
      v.src = src;
    }
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(() => {});
  });
}

function closeGuide() {
  if (!modal || modal.hidden) return;
  if (fullscreenElement()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
  $("video").pause();
  cancelAnimationFrame(frame);
  target = null;
  pending = null;
  seekTries = 0;
  scrubbing = false;
  scrubAt = null;
  modal.hidden = true;
  window.removeEventListener("keydown", onKey, true);
  trigger?.focus?.({ preventScroll: true });
  trigger = null;
}
