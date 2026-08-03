Drop your real files in here using these exact names — the page already
references them and will pick them up automatically. Nothing needs to
change in the code.

  player.png   Tiny pixel character, square sprite (e.g. 32x32).
               Drawn at ~20px in-world, so keep the design simple/bold.

  room.png     Background art for the room, ideally 1400x1800 to match
               the world size in script.js (CONFIG.WORLD_WIDTH/HEIGHT).
               Tileable or seamless edges aren't required.

  glow.png     A small soft light/orb texture (square, transparent
               background) used for each hidden memory. ~64x64 is plenty.

  letter.png   Parchment/paper texture for the finale letter card.
               Used as a background image behind the placeholder text.

  photo1.png   The four "memory" photos shown in the polaroid popup,
  photo2.png   in any order — square or near-square crops work best.
  photo3.png
  photo4.png

  music.mp3    Soft ambient loop for the room. Keep it seamless-loop
               friendly; the page plays it quietly (volume 0.25) and
               never forces audio on — it starts on first tap/keypress
               and can be muted from the speaker icon.

npc1.png – npc4.png are reserved for a later page and aren't used here.

Until a file is added, this page falls back gracefully (a plain dark
floor, a simple circular marker, etc.) rather than showing a broken
image icon — so it's safe to build/test before the final art exists.
