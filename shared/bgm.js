/* ================================================================
   BGM CONTINUITY — carries "About You" across pages without a
   restart. Each page that plays the track saves its position right
   before navigating away; the next page picks it back up from
   there instead of starting over.
   ================================================================ */
const BGM_STORAGE_KEY = 'bgm-about-you-state';

/* Call right before navigating to the next page. */
function bgmSave(audioEl){
  try {
    sessionStorage.setItem(BGM_STORAGE_KEY, JSON.stringify({
      time: audioEl.currentTime || 0
    }));
  } catch (e) { /* storage unavailable — the song just restarts, no big deal */ }
}

/* Call on page load to pick the track back up where it left off. */
function bgmResume(audioEl, targetVolume){
  let saved = null;
  try {
    const raw = sessionStorage.getItem(BGM_STORAGE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch (e) { /* ignore */ }

  audioEl.volume = targetVolume;

  if (saved && typeof saved.time === 'number'){
    const applyTime = () => {
      try { audioEl.currentTime = saved.time; } catch (e) {}
    };
    if (audioEl.readyState >= 1) applyTime();
    else audioEl.addEventListener('loadedmetadata', applyTime, { once: true });
  }

  const attemptPlay = () => {
    audioEl.play().catch(() => {
      // Autoplay was blocked — pick it up on the first tap/key, silently.
      const retry = () => audioEl.play().catch(() => {});
      document.addEventListener('pointerdown', retry, { once: true });
      document.addEventListener('keydown', retry, { once: true });
    });
  };

  if (audioEl.readyState >= 2) attemptPlay();
  else audioEl.addEventListener('canplaythrough', attemptPlay, { once: true });
}

/* Call once, at the very end of the story, to let the music close
   out gently instead of cutting off. */
function bgmFadeOut(audioEl, duration){
  const start = audioEl.volume;
  const startTime = performance.now();
  function step(now){
    const p = Math.min(1, (now - startTime) / duration);
    audioEl.volume = start * (1 - p);
    if (p < 1) requestAnimationFrame(step);
    else audioEl.pause();
  }
  requestAnimationFrame(step);
}
