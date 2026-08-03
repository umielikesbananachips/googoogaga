Drop your real files in here using these exact names — page4.html
already references them and will pick them up automatically.

  me.jpg        The full-screen portrait behind the whole page. Any
                aspect ratio works (object-fit: cover handles it), but
                a portrait-oriented photo will crop most gracefully on
                phones. It's shown at full color — the page doesn't
                force black & white here, unlike Page 3.

  paper.png     The folded paper shown near the bottom. A square or
                near-square image works best — it's split into two
                jagged halves via CSS clip-path, so a fairly plain,
                even-toned paper texture will read better than one
                with a lot of busy detail near the center.

Until a file is added, this page falls back gracefully (a plain tonal
background in place of me.jpg, a flat paper-colored fallback in place
of paper.png) rather than showing a broken image icon.

One more thing to edit by hand: CONFIG.START_DATE near the top of
script.js. It's currently a placeholder (June 15, 2023, midnight) —
change it to the real date the counters should count from.
