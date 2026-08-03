/* ================================================================
   THE FORGOTTEN GARDEN — Whispering Woods
   Page 2: a quiet, exploration-only room. No enemies, no timers,
   no score — just four hidden memories waiting in the dark.
   ================================================================ */

/* ================================================================
   CONFIG
   ================================================================ */
const CONFIG = {
  WORLD_WIDTH:  1400,
  WORLD_HEIGHT: 1800,

  PLAYER_SPEED:     150,   // world px / second at full joystick or key press
  PLAYER_SIZE:      20,    // drawn size in world px — Pac-Man sized
  VISION_RADIUS:    130,   // fully clear radius around the player
  VISION_FEATHER:   55,    // soft falloff beyond the clear radius

  PICKUP_RADIUS:    42,

  MEMORY_POSITIONS: [
    { x: 300,  y: 420  },
    { x: 1100, y: 300  },
    { x: 260,  y: 1260 },
    { x: 1140, y: 1360 }
  ],
  MEMORY_MESSAGES: [
    "You'll always make me smile.",
    "I still remember this day.",
    "This moment means more than words.",
    "My favorite memory."
  ],

  PARTICLE_COUNT: 40,

  // ---- finale timings (ms) ----
  ROOM_BRIGHTEN_MS:     2200,
  LIGHTS_START_DELAY_MS:500,
  FLY_MS:               1300,
  FLY_STAGGER_MS:       130,
  POST_FLY_GAP_MS:      250,
  ENVELOPE_FADE_MS:     550,
  ENVELOPE_HOLD_MS:     550,
  FLAP_OPEN_MS:         650,
  ENVELOPE_TO_LETTER_MS:350,
  LETTER_TO_BUTTON_MS:  600,

  HINT_VISIBLE_MS: 4200
};

const ASSET_PATHS = {
  player: 'assets/player.png',
  room:   'assets/room.png',
  glow:   'assets/glow.png',
  letter: 'assets/letter.png',
  photos: ['assets/photo1.png', 'assets/photo2.png', 'assets/photo3.png', 'assets/photo4.png']
};

/* ================================================================
   DOM REFERENCES
   ================================================================ */
const canvas        = document.getElementById('gameCanvas');
const ctx           = canvas.getContext('2d');
const heartsEl       = document.getElementById('hearts');
const soundToggleEl  = document.getElementById('soundToggle');
const hintEl         = document.getElementById('hint');
const joystickEl     = document.getElementById('joystick');
const joystickBaseEl = document.getElementById('joystickBase');
const joystickKnobEl = document.getElementById('joystickKnob');
const popupEl        = document.getElementById('memoryPopup');
const polaroidPhotoEl= document.getElementById('polaroidPhoto');
const popupPhotoEl   = document.getElementById('popupPhoto');
const popupMessageEl = document.getElementById('popupMessage');
const finaleOverlayEl= document.getElementById('finaleOverlay');
const envelopeEl     = document.getElementById('envelope');
const envelopeFlapEl = document.getElementById('envelopeFlap');
const letterCardEl   = document.getElementById('letterCard');
const continueBtnEl  = document.getElementById('continueBtn');
const bgMusicEl      = document.getElementById('bgMusic');

/* ================================================================
   ASSET LOADING — every image fails gracefully if missing
   ================================================================ */
function loadImage(path){
  const record = { img: new Image(), ready: false };
  record.img.onload  = () => { record.ready = true; };
  record.img.onerror = () => { console.warn(`Asset missing, continuing without it: ${path}`); };
  record.img.src = path;
  return record;
}

const assets = {
  player: loadImage(ASSET_PATHS.player),
  room:   loadImage(ASSET_PATHS.room),
  glow:   loadImage(ASSET_PATHS.glow),
  photos: ASSET_PATHS.photos.map(loadImage)
};

// The letter's parchment texture is applied only if it actually loads —
// otherwise the CSS parchment color (already set in style.css) carries it.
(function tryLetterTexture(){
  const test = new Image();
  test.onload  = () => { letterCardEl.style.backgroundImage = `url('${ASSET_PATHS.letter}'), linear-gradient(180deg, rgba(255,255,255,0.05), transparent 30%)`; letterCardEl.style.backgroundSize = 'cover'; };
  test.onerror = () => { console.warn('Letter texture missing, using the plain parchment style instead.'); };
  test.src = ASSET_PATHS.letter;
})();

/* ================================================================
   CANVAS SIZING
   ================================================================ */
let viewW = 0, viewH = 0;
function resizeCanvas(){
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  const dpr = window.devicePixelRatio || 1;
  canvas.width  = viewW * dpr;
  canvas.height = viewH * dpr;
  canvas.style.width  = viewW + 'px';
  canvas.style.height = viewH + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// offscreen fog canvas — same viewport size, kept in sync on resize
const fogCanvas = document.createElement('canvas');
const fogCtx = fogCanvas.getContext('2d');
function resizeFog(){
  const dpr = window.devicePixelRatio || 1;
  fogCanvas.width  = viewW * dpr;
  fogCanvas.height = viewH * dpr;
  fogCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeFog);
resizeFog();

/* ================================================================
   WORLD STATE
   ================================================================ */
const player = {
  x: CONFIG.WORLD_WIDTH / 2,
  y: CONFIG.WORLD_HEIGHT - 260,
  facing: 1
};

const memories = CONFIG.MEMORY_POSITIONS.map((pos, i) => ({
  x: pos.x, y: pos.y,
  message: CONFIG.MEMORY_MESSAGES[i],
  photo: assets.photos[i],
  collected: false,
  flown: false      // true once its finale flight has started (stop drawing on canvas)
}));

const particles = Array.from({ length: CONFIG.PARTICLE_COUNT }, () => ({
  x: Math.random() * CONFIG.WORLD_WIDTH,
  y: Math.random() * CONFIG.WORLD_HEIGHT,
  r: Math.random() * 1.4 + 0.4,
  baseAlpha: Math.random() * 0.3 + 0.06,
  vy: Math.random() * 8 + 3,      // world px / second, drifting upward
  phase: Math.random() * Math.PI * 2,
  speed: Math.random() * 0.0009 + 0.0004
}));

let camera = { x: 0, y: 0 };
let collectedCount = 0;
let paused = false;
let controlsLocked = false;
let fogAlpha = 1; // 1 = fully dark outside vision, animates to 0 during the finale

/* ================================================================
   INPUT — keyboard (desktop) + joystick (mobile)
   ================================================================ */
const keysDown = new Set();
window.addEventListener('keydown', (e) => keysDown.add(e.key.toLowerCase()));
window.addEventListener('keyup',   (e) => keysDown.delete(e.key.toLowerCase()));

function keyboardVector(){
  let x = 0, y = 0;
  if (keysDown.has('a') || keysDown.has('arrowleft'))  x -= 1;
  if (keysDown.has('d') || keysDown.has('arrowright')) x += 1;
  if (keysDown.has('w') || keysDown.has('arrowup'))    y -= 1;
  if (keysDown.has('s') || keysDown.has('arrowdown'))  y += 1;
  if (x !== 0 && y !== 0){ x *= 0.7071; y *= 0.7071; } // normalize diagonal
  return { x, y };
}

// Joystick
let joystickActive = false;
let joystickVector = { x: 0, y: 0 };
const JOY_MAX_RADIUS = 40;

function joystickPointFromEvent(e){
  const rect = joystickBaseEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx;
  let dy = e.clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > JOY_MAX_RADIUS){
    dx = (dx / dist) * JOY_MAX_RADIUS;
    dy = (dy / dist) * JOY_MAX_RADIUS;
  }
  joystickKnobEl.style.transform = `translate(${dx}px, ${dy}px)`;
  joystickVector = { x: dx / JOY_MAX_RADIUS, y: dy / JOY_MAX_RADIUS };
}
function resetJoystick(){
  joystickActive = false;
  joystickVector = { x: 0, y: 0 };
  joystickKnobEl.style.transform = 'translate(0px, 0px)';
}
joystickBaseEl.addEventListener('pointerdown', (e) => {
  joystickActive = true;
  joystickPointFromEvent(e);
  hideHint();
});
window.addEventListener('pointermove', (e) => { if (joystickActive) joystickPointFromEvent(e); });
window.addEventListener('pointerup',    resetJoystick);
window.addEventListener('pointercancel',resetJoystick);

function currentInputVector(){
  if (joystickActive) return joystickVector;
  return keyboardVector();
}

/* ================================================================
   FIRST-TIME HINT
   ================================================================ */
let hintTimer = null;
function showHint(){
  hintEl.classList.add('visible');
  hintTimer = setTimeout(hideHint, CONFIG.HINT_VISIBLE_MS);
}
function hideHint(){
  clearTimeout(hintTimer);
  hintEl.classList.remove('visible');
}
showHint();
window.addEventListener('keydown', hideHint, { once: true });

/* ================================================================
   AMBIENT MUSIC — soft loop, never forced, muted-friendly
   ================================================================ */
bgMusicEl.volume = 0.25;
let musicStarted = false;
function tryStartMusic(){
  if (musicStarted) return;
  musicStarted = true;
  bgMusicEl.play().catch(() => { /* autoplay blocked — fine, stays silent until toggled */ });
}
window.addEventListener('pointerdown', tryStartMusic, { once: true });
window.addEventListener('keydown', tryStartMusic, { once: true });

soundToggleEl.addEventListener('click', () => {
  bgMusicEl.muted = !bgMusicEl.muted;
  soundToggleEl.classList.toggle('muted', bgMusicEl.muted);
  soundToggleEl.textContent = bgMusicEl.muted ? '\u{1F507}' : '\u{1F508}';
  tryStartMusic();
});

/* ================================================================
   UPDATE LOOP
   ================================================================ */
function updatePlayer(dt){
  if (paused || controlsLocked) return;
  const v = currentInputVector();
  if (v.x === 0 && v.y === 0) return;

  player.x += v.x * CONFIG.PLAYER_SPEED * dt;
  player.y += v.y * CONFIG.PLAYER_SPEED * dt;
  if (v.x !== 0) player.facing = v.x > 0 ? 1 : -1;

  const half = CONFIG.PLAYER_SIZE / 2;
  player.x = Math.max(half, Math.min(CONFIG.WORLD_WIDTH - half, player.x));
  player.y = Math.max(half, Math.min(CONFIG.WORLD_HEIGHT - half, player.y));

  hideHint();
  checkMemoryPickup();
}

function updateCamera(t){
  const targetX = Math.max(0, Math.min(CONFIG.WORLD_WIDTH  - viewW, player.x - viewW / 2));
  const targetY = Math.max(0, Math.min(CONFIG.WORLD_HEIGHT - viewH, player.y - viewH / 2));
  // very subtle idle drift, so the room never feels perfectly static
  const driftX = Math.sin(t * 0.00035) * 2;
  const driftY = Math.cos(t * 0.00045) * 2;
  camera.x = targetX + driftX;
  camera.y = targetY + driftY;
}

function updateParticles(dt){
  particles.forEach(p => {
    p.y -= p.vy * dt;
    if (p.y < -6) { p.y = CONFIG.WORLD_HEIGHT + 6; p.x = Math.random() * CONFIG.WORLD_WIDTH; }
  });
}

function checkMemoryPickup(){
  if (paused) return;
  for (const m of memories){
    if (m.collected) continue;
    const d = Math.hypot(player.x - m.x, player.y - m.y);
    if (d < CONFIG.PICKUP_RADIUS){
      collectMemory(m);
      break; // one at a time — the game already pauses on discovery
    }
  }
}

/* ================================================================
   RENDERING
   ================================================================ */
function drawRoom(){
  if (assets.room.ready){
    ctx.drawImage(assets.room.img, 0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);
  } else {
    // graceful fallback floor — a plain dark base until room.png is added
    ctx.fillStyle = '#121019';
    ctx.fillRect(0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < CONFIG.WORLD_WIDTH; gx += 64){
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, CONFIG.WORLD_HEIGHT); ctx.stroke();
    }
    for (let gy = 0; gy < CONFIG.WORLD_HEIGHT; gy += 64){
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(CONFIG.WORLD_WIDTH, gy); ctx.stroke();
    }
  }
}

function drawParticles(){
  ctx.save();
  particles.forEach(p => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${p.baseAlpha})`;
    ctx.fill();
  });
  ctx.restore();
}

function drawGlowAt(x, y, radius, alpha){
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, `rgba(255,222,170,${alpha})`);
  grad.addColorStop(1, 'rgba(255,222,170,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMemories(t){
  memories.forEach(m => {
    if (m.collected || m.flown) return;
    const pulse = 0.55 + 0.35 * Math.sin(t * 0.002 + m.x);
    if (assets.glow.ready){
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = pulse;
      const s = 40;
      ctx.drawImage(assets.glow.img, m.x - s / 2, m.y - s / 2, s, s);
      ctx.restore();
    } else {
      drawGlowAt(m.x, m.y, 26, 0.5 * pulse);
    }
  });
}

function drawPlayer(){
  // a soft lantern glow the player carries into the dark
  drawGlowAt(player.x, player.y, 60, 0.22);

  if (assets.player.ready){
    const s = CONFIG.PLAYER_SIZE;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.scale(player.facing, 1);
    ctx.drawImage(assets.player.img, -s / 2, -s / 2, s, s);
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.arc(player.x, player.y, CONFIG.PLAYER_SIZE / 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe9c7';
    ctx.fill();
  }
}

function drawFog(){
  fogCtx.save();
  fogCtx.globalCompositeOperation = 'source-over';
  fogCtx.fillStyle = `rgba(4,3,7,${fogAlpha})`;
  fogCtx.fillRect(0, 0, viewW, viewH);

  // faint bleed from uncollected memories — "barely noticed from the darkness"
  memories.forEach(m => {
    if (m.collected || m.flown) return;
    const sx = m.x - camera.x;
    const sy = m.y - camera.y;
    if (sx < -80 || sx > viewW + 80 || sy < -80 || sy > viewH + 80) return;
    const grad = fogCtx.createRadialGradient(sx, sy, 0, sx, sy, 70);
    grad.addColorStop(0, 'rgba(255,222,170,0.30)');
    grad.addColorStop(1, 'rgba(255,222,170,0)');
    fogCtx.globalCompositeOperation = 'lighter';
    fogCtx.fillStyle = grad;
    fogCtx.beginPath();
    fogCtx.arc(sx, sy, 70, 0, Math.PI * 2);
    fogCtx.fill();
  });

  // the clear circle around the player
  const px = player.x - camera.x;
  const py = player.y - camera.y;
  const clear = fogCtx.createRadialGradient(px, py, 0, px, py, CONFIG.VISION_RADIUS + CONFIG.VISION_FEATHER);
  clear.addColorStop(0, 'rgba(0,0,0,1)');
  clear.addColorStop(CONFIG.VISION_RADIUS / (CONFIG.VISION_RADIUS + CONFIG.VISION_FEATHER), 'rgba(0,0,0,0.9)');
  clear.addColorStop(1, 'rgba(0,0,0,0)');
  fogCtx.globalCompositeOperation = 'destination-out';
  fogCtx.fillStyle = clear;
  fogCtx.beginPath();
  fogCtx.arc(px, py, CONFIG.VISION_RADIUS + CONFIG.VISION_FEATHER, 0, Math.PI * 2);
  fogCtx.fill();
  fogCtx.restore();
}

function render(t){
  ctx.clearRect(0, 0, viewW, viewH);
  ctx.save();
  ctx.translate(Math.round(-camera.x), Math.round(-camera.y));
  drawRoom();
  drawParticles();
  drawMemories(t);
  drawPlayer();
  ctx.restore();

  drawFog();
  ctx.drawImage(fogCanvas, 0, 0, viewW, viewH);
}

/* ================================================================
   MAIN LOOP
   ================================================================ */
let lastTime = 0;
function loop(t){
  const dt = Math.min(0.05, (t - lastTime) / 1000 || 0);
  lastTime = t;

  updatePlayer(dt);
  updateCamera(t);
  updateParticles(dt);
  render(t);

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ================================================================
   MEMORY POPUP
   ================================================================ */
function collectMemory(memory){
  paused = true;
  memory.collected = true;
  collectedCount++;

  polaroidPhotoEl.classList.remove('img-missing');
  if (memory.photo.ready){
    popupPhotoEl.src = memory.photo.img.src;
  } else {
    popupPhotoEl.removeAttribute('src');
    polaroidPhotoEl.classList.add('img-missing');
  }
  popupMessageEl.textContent = memory.message;

  const heartEl = heartsEl.querySelector(`[data-index="${collectedCount - 1}"]`);
  if (heartEl){
    heartEl.textContent = '\u2665';
    heartEl.classList.add('filled');
  }

  popupEl.classList.add('visible');
  popupEl.addEventListener('click', closePopupOnce);
}

function closePopupOnce(){
  popupEl.removeEventListener('click', closePopupOnce);
  popupEl.classList.remove('visible');
  setTimeout(() => {
    paused = false;
    if (collectedCount >= CONFIG.MEMORY_POSITIONS.length){
      setTimeout(triggerFinale, 500);
    }
  }, 350);
}

/* ================================================================
   FINALE — the four lights become one letter
   ================================================================ */
function triggerFinale(){
  controlsLocked = true;

  // the room slowly brightens
  const brightenStart = performance.now();
  (function brighten(now){
    const p = Math.min(1, (now - brightenStart) / CONFIG.ROOM_BRIGHTEN_MS);
    fogAlpha = 1 - p;
    if (p < 1) requestAnimationFrame(brighten);
  })(brightenStart);

  setTimeout(() => {
    flyLightsToCenter();
  }, CONFIG.LIGHTS_START_DELAY_MS);
}

function flyLightsToCenter(){
  const centerX = viewW / 2;
  const centerY = viewH / 2;
  let arrived = 0;

  memories.forEach((m, i) => {
    setTimeout(() => {
      m.flown = true; // stop drawing this one on the canvas

      const startX = m.x - camera.x;
      const startY = m.y - camera.y;
      const light = document.createElement('div');
      light.className = 'flying-light';
      light.style.left = startX + 'px';
      light.style.top  = startY + 'px';
      document.body.appendChild(light);

      const flightStart = performance.now();
      function fly(now){
        const p = Math.min(1, (now - flightStart) / CONFIG.FLY_MS);
        const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
        const x = startX + (centerX - startX) * eased;
        const y = startY + (centerY - startY) * eased;
        light.style.left = x + 'px';
        light.style.top  = y + 'px';
        light.style.opacity = String(1 - 0.4 * p);
        if (p < 1){
          requestAnimationFrame(fly);
        } else {
          light.remove();
          arrived++;
          if (arrived === memories.length) onAllLightsArrived();
        }
      }
      requestAnimationFrame(fly);
    }, i * CONFIG.FLY_STAGGER_MS);
  });
}

function onAllLightsArrived(){
  const flash = document.createElement('div');
  flash.className = 'merge-flash';
  document.body.appendChild(flash);
  flash.addEventListener('animationend', () => flash.remove());

  setTimeout(showEnvelope, CONFIG.POST_FLY_GAP_MS);
}

function showEnvelope(){
  envelopeEl.classList.add('visible');
  setTimeout(openEnvelope, CONFIG.ENVELOPE_HOLD_MS);
}

function openEnvelope(){
  envelopeFlapEl.classList.add('open');
  setTimeout(() => {
    envelopeEl.style.transition = 'opacity 400ms ease';
    envelopeEl.style.opacity = '0';
    showLetter();
  }, CONFIG.FLAP_OPEN_MS - 250);
}

function showLetter(){
  setTimeout(() => {
    letterCardEl.classList.add('visible');
    setTimeout(() => {
      continueBtnEl.classList.add('visible');
    }, CONFIG.LETTER_TO_BUTTON_MS);
  }, CONFIG.ENVELOPE_TO_LETTER_MS);
}

/* ================================================================
   CONTINUE — placeholder only; the next page will hook in here
   ================================================================ */
function continueStory(){
  window.location.href = '../page3/page3.html';
}
continueBtnEl.addEventListener('click', continueStory);
