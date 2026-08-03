/* ================================================================
   THE FORGOTTEN GARDEN — Page 3: "About You"
   A record you have to turn yourself, a memory you fall into.
   ================================================================ */

/* ================================================================
   CONFIG — every beat of the scene lives here
   ================================================================ */
const CONFIG = {
  BLACK_HOLD_MS:            1000,  // the opening black hold before the spotlight appears
  SPOTLIGHT_FADE_MS:        1500,  // sync with .spotlight transition

  ROTATION_THRESHOLD_DEG:   300,   // cumulative drag rotation needed to "turn the disc"
  VELOCITY_SAMPLE_MS:       120,   // rolling window used to read release speed
  MIN_CARRY_SPEED_DEG_S:    24,    // if the release velocity is too small, use this instead
  TARGET_SPIN_SPEED_DEG_S:  120,   // the steady speed the disc settles into
  MOMENTUM_EASE_MS:         1300,  // time to ease from release speed to the steady speed

  AUDIO_TARGET_VOLUME:      0.55,
  AUDIO_FADE_MS:            2200,

  ZOOM_MS:                  2800,  // sync with .cd-stage.zoom transition
  CROSSFADE_START_FRACTION: 0.42,  // how far into the zoom the photo starts appearing
  CROSSFADE_MS:             1800,  // sync with .main-scene transition
  OPENING_FADEOUT_MS:       900,   // sync with .opening-scene.fade-out transition

  LETTER_DELAY_MS:          1800,  // pause after the memory settles, before the letter appears
  HINT_FADE_MS:             400
};

/* ================================================================
   DOM REFERENCES
   ================================================================ */
const particlesCanvas = document.getElementById('particles');
const openingSceneEl   = document.getElementById('openingScene');
const spotlightEl      = document.getElementById('spotlight');
const cdStageEl        = document.getElementById('cdStage');
const cdDiscEl         = document.getElementById('cdDisc');
const instructionEl    = document.getElementById('instruction');
const mainSceneEl      = document.getElementById('mainScene');
const photoImgEl       = document.getElementById('photoImg');
const letterCardEl     = document.getElementById('letterCard');
const nextBtnEl        = document.getElementById('nextBtn');
const audioEl          = document.getElementById('bgAudio');
audioEl.addEventListener("playing", () => {
  console.log("🎵 Audio started");
});

audioEl.addEventListener("error", (e) => {
  console.error("Audio error:", e);
});

audioEl.addEventListener("canplaythrough", () => {
  console.log("✅ Audio ready");
});

/* ================================================================
   GRACEFUL ASSET FALLBACKS — no broken-image icons, ever
   ================================================================ */
cdDiscEl.addEventListener('error', () => {
  console.warn('cd.png is missing — using a drawn placeholder disc instead.');
  cdDiscEl.classList.add('cd-fallback');
});
photoImgEl.addEventListener('error', () => {
  console.warn('cats.jpg is missing — using a plain tonal background instead.');
  photoImgEl.classList.add('photo-fallback');
});
audioEl.addEventListener('error', () => {
  console.warn('about-you.mp3 is missing — the scene continues silently.');
});

/* ================================================================
   AMBIENT DUST — one gentle particle field for the whole page
   ================================================================ */
(function initParticles(){
  const ctx = particlesCanvas.getContext('2d');
  let w, h, particles;

  function resize(){
    const dpr = window.devicePixelRatio || 1;
    w = particlesCanvas.width  = window.innerWidth  * dpr;
    h = particlesCanvas.height = window.innerHeight * dpr;
    particlesCanvas.style.width  = window.innerWidth + 'px';
    particlesCanvas.style.height = window.innerHeight + 'px';
  }
  function makeParticles(){
    particles = Array.from({ length: 34 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: (Math.random() * 1.1 + 0.3) * (window.devicePixelRatio || 1),
      baseAlpha: Math.random() * 0.3 + 0.06,
      vy: (Math.random() * 0.05 + 0.015) * (window.devicePixelRatio || 1),
      vx: (Math.random() - 0.5) * 0.015 * (window.devicePixelRatio || 1),
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.0006 + 0.0003
    }));
  }
  function frame(t){
    ctx.clearRect(0, 0, w, h);
    particles.forEach(p => {
      p.y -= p.vy;
      p.x += p.vx;
      if (p.y < -4) p.y = h + 4;
      if (p.x < -4) p.x = w + 4;
      if (p.x > w + 4) p.x = -4;
      const twinkle = 0.6 + 0.4 * Math.sin(t * p.speed + p.phase);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(245,239,228,${p.baseAlpha * twinkle})`;
      ctx.fill();
    });
    requestAnimationFrame(frame);
  }
  resize();
  makeParticles();
  requestAnimationFrame(frame);
  window.addEventListener('resize', () => { resize(); makeParticles(); });
})();

/* ================================================================
   OPENING — black hold, then the spotlight finds the record
   ================================================================ */
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    spotlightEl.classList.add('visible');
    instructionEl.classList.add('visible');
  }, CONFIG.BLACK_HOLD_MS);
});

/* ================================================================
   CD ROTATION — drag to spin, with real momentum
   ================================================================ */
let rotation = 0;
let cumulativeRotation = 0;
let isDragging = false;
let transitioned = false;
let lastAngle = 0;
let velocityBuffer = []; // { t, delta } samples for reading release speed

function angleFromEvent(e){
  const rect = cdDiscEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  return Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
}

function hideInstruction(){
  instructionEl.classList.remove('visible');
  instructionEl.classList.add('hidden');
}

cdDiscEl.addEventListener('pointerdown', (e) => {
  if (transitioned) return;
  isDragging = true;
  cdDiscEl.setPointerCapture(e.pointerId);
  lastAngle = angleFromEvent(e);
  velocityBuffer = [{ t: performance.now(), delta: 0 }];
  hideInstruction();
});

window.addEventListener('pointermove', (e) => {
  if (!isDragging || transitioned) return;

  const angle = angleFromEvent(e);
  let delta = angle - lastAngle;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  lastAngle = angle;

  rotation += delta;
  cumulativeRotation += Math.abs(delta);
  cdDiscEl.style.transform = `rotate(${rotation}deg)`;

  const now = performance.now();
  velocityBuffer.push({ t: now, delta });
  velocityBuffer = velocityBuffer.filter(v => now - v.t <= CONFIG.VELOCITY_SAMPLE_MS);

  if (cumulativeRotation >= CONFIG.ROTATION_THRESHOLD_DEG){
    transitioned = true;
    isDragging = false;
    enterMemory(readReleaseVelocity());
  }
});

window.addEventListener('pointerup',     () => { isDragging = false; });
window.addEventListener('pointercancel', () => { isDragging = false; });

function readReleaseVelocity(){
  if (velocityBuffer.length < 2) return CONFIG.MIN_CARRY_SPEED_DEG_S;
  const span = velocityBuffer[velocityBuffer.length - 1].t - velocityBuffer[0].t;
  if (span <= 0) return CONFIG.MIN_CARRY_SPEED_DEG_S;
  const totalDelta = velocityBuffer.reduce((sum, v) => sum + v.delta, 0);
  const degPerSec = (totalDelta / span) * 1000;
  const sign = degPerSec < 0 ? -1 : 1;
  const magnitude = Math.max(Math.abs(degPerSec), CONFIG.MIN_CARRY_SPEED_DEG_S);
  return sign * magnitude;
}

/* ---- Auto-spin: momentum easing into a steady, satisfying speed ---- */
let autoSpinning = false;
let autoSpeed = 0;
let autoTargetSpeed = 0;
let autoEaseStart = 0;
let autoEaseFrom = 0;
let openingHidden = false;
let lastSpinTime = 0;

function startAutoSpin(initialSpeed){
  autoSpinning = true;
  autoSpeed = initialSpeed;
  autoEaseFrom = initialSpeed;
  autoTargetSpeed = CONFIG.TARGET_SPIN_SPEED_DEG_S * (initialSpeed < 0 ? -1 : 1);
  autoEaseStart = performance.now();
  lastSpinTime = autoEaseStart;
  requestAnimationFrame(spinLoop);
}

function spinLoop(t){
  if (openingHidden) return; // no longer visible — stop spending frames on it
  const dt = Math.min(0.05, (t - lastSpinTime) / 1000 || 0);
  lastSpinTime = t;

  const p = Math.min(1, (t - autoEaseStart) / CONFIG.MOMENTUM_EASE_MS);
  const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
  autoSpeed = autoEaseFrom + (autoTargetSpeed - autoEaseFrom) * eased;

  rotation += autoSpeed * dt;
  cdDiscEl.style.transform = `rotate(${rotation}deg)`;

  requestAnimationFrame(spinLoop);
}

/* ================================================================
   AUDIO — fades in as the atmosphere comes alive, never forced
   ================================================================ */
function tweenVolume(el, target, duration){
  const start = el.volume;
  const startTime = performance.now();
  function step(now){
    const p = Math.min(1, (now - startTime) / duration);
    el.volume = start + (target - start) * p;
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
function playAudio() {
  audioEl.pause();
  audioEl.currentTime = 0;
  audioEl.load();
  audioEl.volume = 0;

  const startPlayback = () => {
    audioEl.play()
      .then(() => {
        tweenVolume(
          audioEl,
          CONFIG.AUDIO_TARGET_VOLUME,
          CONFIG.AUDIO_FADE_MS
        );
      })
      .catch(err => {
        console.error("Audio play failed:", err);

        // Retry on the next user interaction
        const retry = () => {
          audioEl.play()
            .then(() => {
              tweenVolume(
                audioEl,
                CONFIG.AUDIO_TARGET_VOLUME,
                CONFIG.AUDIO_FADE_MS
              );
            })
            .catch(console.error);
        };

        document.addEventListener("pointerdown", retry, { once: true });
        document.addEventListener("keydown", retry, { once: true });
      });
  };

  if (audioEl.readyState >= 2) {
    startPlayback();
  } else {
    audioEl.addEventListener("canplaythrough", startPlayback, { once: true });
  }
}
/* ================================================================
   ENTERING THE MEMORY — the whole reason the disc gets turned
   ================================================================ */
function enterMemory(initialVelocity){
  hideInstruction();
  startAutoSpin(initialVelocity);
  playAudio();

  spotlightEl.classList.remove('visible');
  cdStageEl.classList.add('zoom');

  const crossfadeDelay = CONFIG.ZOOM_MS * CONFIG.CROSSFADE_START_FRACTION;
  setTimeout(() => {
    mainSceneEl.classList.add('visible');
  }, crossfadeDelay);

  const openingFadeDelay = crossfadeDelay + CONFIG.CROSSFADE_MS * 0.6;
  setTimeout(() => {
    openingSceneEl.classList.add('fade-out');
    setTimeout(() => {
      openingHidden = true;
      scheduleLetter();
    }, CONFIG.OPENING_FADEOUT_MS);
  }, openingFadeDelay);
}

/* ================================================================
   THE LETTER — appears once the memory has had room to breathe
   ================================================================ */
function scheduleLetter(){
  setTimeout(() => {
    letterCardEl.classList.add('visible');
  }, CONFIG.LETTER_DELAY_MS);
}

/* ================================================================
   NEXT — placeholder only; the next page will hook in here
   ================================================================ */
function nextPage(){
  bgmSave(audioEl);
  window.location.href = '../page4/page4.html';
}
nextBtnEl.addEventListener('click', nextPage);
