Drop your real files in here using these exact names — page3.html
already references them and will pick them up automatically.

  cd.png            The record itself, square, ideally shot straight-on
                     with a transparent background so it reads as a
                     clean circle. Around 500x500 gives plenty of detail
                     for the zoom-in at the end of the opening scene.

  cats.jpg           The full-bleed memory photo. Any aspect ratio works
                     — it's shown with object-fit: cover, and the page
                     converts it to black & white on its own (no need to
                     desaturate it yourself).

  about-you.mp3      The ambient track. Starts silent and fades in once
                     the disc is turned (target volume 0.55), and loops
                     for as long as someone stays on the page.

Until a file is added, this scene falls back gracefully — a drawn
placeholder disc in place of cd.png, a plain dark tone in place of
cats.jpg, and simple silence in place of the audio — so the page is
safe to test before the final assets exist.
