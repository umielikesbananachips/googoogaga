/* ================================================================
   THE FORGOTTEN GARDEN — Page 4: "Time"
   A quiet pause to count what's been real, before the last letter.
   ================================================================ */

/* ================================================================
   CONFIG — every beat, and the one date that actually matters
   ================================================================ */
const CONFIG = {
  // Edit this to the real start date. Keep the time at midnight (0,0,0)
  // so "days together" naturally ticks over at local midnight, exactly
  // as described in the brief, without any separate midnight-watching code.
  START_DATE: new Date(2025, 5, 15, 0, 0, 0), // June 15, 2023

  PHOTO_FADE_MS:     1400,
  QUESTION_DELAY_MS: 2000,  // sync-ish with .intro transition
  QUESTION_FADE_MS:  1000,

  ZOOM_PULSE_MS:   1200,   // sync with .photo-scene transform transition
  COUNTER_DELAY_MS:500,
  COUNTER_FADE_MS: 900,
  COUNT_UP_MS:     1800,

  HEART_DELAY_MS: 500,
  HEART_ANIM_MS:  1700,   // sync with .heart-pop.play animation

  MESSAGE_DELAY_MS: 500,
  MESSAGE_FADE_MS:  1000,

  PAPER_DELAY_MS: 1800,
  PAPER_FADE_MS:  1200,

  TEAR_THRESHOLD_PX: 90,
  TEAR_ANIM_MS:      900,

  FINAL_FADE_MS: 1000,

  DUST_COUNT: 26
};

/* ================================================================
   DOM REFERENCES
   ================================================================ */
const photoSceneEl = document.getElementById('photoScene');
const photoImgEl   = document.getElementById('photoImg');
const dustEl       = document.getElementById('dust');
const introEl      = document.getElementById('intro');
const showBtnEl    = document.getElementById('showBtn');
const counterCardEl= document.getElementById('counterCard');
const daysEl       = document.getElementById('daysValue');
const hoursEl      = document.getElementById('hoursValue');
const minutesEl    = document.getElementById('minutesValue');
const secondsEl    = document.getElementById('secondsValue');
const heartPopEl   = document.getElementById('heartPop');
const messageEl    = document.getElementById('message');
const paperSectionEl = document.getElementById('paperSection');
const paperWrapperEl = document.getElementById('paperWrapper');
const paperLeftEl    = document.getElementById('paperLeft');
const paperRightEl   = document.getElementById('paperRight');
const finalFadeEl    = document.getElementById('finalFade');
const bgAudioEl      = document.getElementById('bgAudio');

/* ================================================================
   GRACEFUL ASSET FALLBACKS — no broken-image icons, ever
   ================================================================ */
photoImgEl.addEventListener('error', () => {
  console.warn('me.jpg is missing — using a plain tonal background instead.');
  photoImgEl.classList.add('photo-fallback');
});
(function testPaperTexture(){
  const test = new Image();
  test.onerror = () => {
    console.warn('paper.png is missing — using a plain paper-colored fallback instead.');
    paperLeftEl.classList.add('paper-fallback');
    paperRightEl.classList.add('paper-fallback');
  };
  test.src = 'assets/paper.png';
})();

/* ================================================================
   FLOATING DUST — CSS keyframes do the animating; JS just seeds variety
   ================================================================ */
(function seedDust(){
  for (let i = 0; i < CONFIG.DUST_COUNT; i++){
    const mote = document.createElement('span');
    mote.className = 'dust-mote';
    mote.style.setProperty('--x', `${Math.random() * 100}%`);
    mote.style.setProperty('--size', `${(Math.random() * 1.6 + 0.6).toFixed(1)}px`);
    mote.style.setProperty('--opacity', (Math.random() * 0.3 + 0.08).toFixed(2));
    mote.style.setProperty('--duration', `${(Math.random() * 10 + 12).toFixed(1)}s`);
    mote.style.setProperty('--delay', `${(Math.random() * -20).toFixed(1)}s`);
    mote.style.setProperty('--drift-x', `${(Math.random() * 40 - 20).toFixed(0)}px`);
    dustEl.appendChild(mote);
  }
})();

/* ================================================================
   OPENING — the portrait fades in, then the quiet question
   ================================================================ */
window.addEventListener('DOMContentLoaded', () => {
  requestAnimationFrame(() => photoSceneEl.classList.add('visible'));

  bgmResume(bgAudioEl, 0.55);

  setTimeout(() => {
    introEl.classList.add('visible');
  }, CONFIG.QUESTION_DELAY_MS);
});

/* ================================================================
   TIME — computing and animating the counters
   ================================================================ */
function computeElapsed(){
  const elapsedMs = Math.max(0, Date.now() - CONFIG.START_DATE.getTime());
  return {
    days:    Math.floor(elapsedMs / 86400000),
    hours:   Math.floor((elapsedMs % 86400000) / 3600000),
    minutes: Math.floor((elapsedMs % 3600000) / 60000),
    seconds: Math.floor((elapsedMs % 60000) / 1000)
  };
}

function animateCountUp(el, target, duration, onDone){
  const start = performance.now();
  function step(now){
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
    el.textContent = Math.round(target * eased);
    if (p < 1){
      requestAnimationFrame(step);
    } else {
      el.textContent = target;
      if (onDone) onDone();
    }
  }
  requestAnimationFrame(step);
}

let liveTickInterval = null;
function startLiveTicking(){
  liveTickInterval = setInterval(() => {
    const t = computeElapsed();
    updateStat(daysEl, t.days);
    updateStat(hoursEl, t.hours);
    updateStat(minutesEl, t.minutes);
    updateStat(secondsEl, t.seconds);
  }, 1000);
}
function updateStat(el, value){
  if (el.textContent === String(value)) return;
  el.textContent = value;
  el.classList.remove('tick');
  void el.offsetWidth; // restart the tiny pulse each change
  el.classList.add('tick');
}

function runCounterSequence(){
  const target = computeElapsed();
  let doneCount = 0;
  const total = 4;
  const onOneDone = () => {
    doneCount++;
    if (doneCount === total){
      startLiveTicking();
      setTimeout(playHeart, CONFIG.HEART_DELAY_MS);
    }
  };
  animateCountUp(daysEl,    target.days,    CONFIG.COUNT_UP_MS, onOneDone);
  animateCountUp(hoursEl,   target.hours,   CONFIG.COUNT_UP_MS, onOneDone);
  animateCountUp(minutesEl, target.minutes, CONFIG.COUNT_UP_MS, onOneDone);
  animateCountUp(secondsEl, target.seconds, CONFIG.COUNT_UP_MS, onOneDone);
}

/* ================================================================
   SHOW ME — the button that starts everything
   ================================================================ */
showBtnEl.addEventListener('click', () => {
  introEl.classList.remove('visible');
  introEl.classList.add('hidden');
  photoSceneEl.classList.add('pressed-zoom');

  setTimeout(() => {
    counterCardEl.classList.add('visible');
    runCounterSequence();
  }, CONFIG.COUNTER_DELAY_MS);
});

/* ================================================================
   HEART — one small glow, then gone
   ================================================================ */
function playHeart(){
  heartPopEl.classList.add('play');
  setTimeout(() => {
    setTimeout(() => {
      messageEl.classList.add('visible');
      setTimeout(showPaper, CONFIG.PAPER_DELAY_MS);
    }, CONFIG.MESSAGE_DELAY_MS);
  }, CONFIG.HEART_ANIM_MS);
}

/* ================================================================
   PAPER — the last gesture on this page
   ================================================================ */
function showPaper(){
  paperSectionEl.classList.add('visible');
}

let startX = null;
let startY = null;
let torn = false;

paperWrapperEl.addEventListener("pointerdown", (e) => {
    if (torn) return;

    startX = e.clientX;
    startY = e.clientY;

    paperWrapperEl.setPointerCapture(e.pointerId);
});

paperWrapperEl.addEventListener("pointermove", (e) => {
    if (torn || startX === null) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance >= 70) {
        tearPaper();
    }
});

paperWrapperEl.addEventListener("pointerup", () => {
    startX = null;
    startY = null;
});

paperWrapperEl.addEventListener("pointercancel", () => {
    startX = null;
    startY = null;
});

function tearPaper(){
  if (torn) return;
  torn = true;
  paperWrapperEl.classList.add('torn');
  paperSectionEl.classList.add('torn');

  setTimeout(() => {
    finalFadeEl.classList.add('visible');
    setTimeout(nextPage, CONFIG.FINAL_FADE_MS);
  }, CONFIG.TEAR_ANIM_MS);
}

/* ================================================================
   NEXT — placeholder only; the next page will hook in here
   ================================================================ */
function nextPage(){
  bgmSave(bgAudioEl);
  window.location.href = '../page5/page5.html';
}
