# Bronn Samson: Portfolio

Static portfolio: HTML, CSS and vanilla JS ES modules with a raw WebGL hero. No build step.

## Run locally

Needs Node 24.

    npm ci
    npm run dev            # python3 -m http.server 5173 → http://localhost:5173
    npm run lint           # ESLint, Stylelint and html-validate
    npm run typecheck      # TypeScript checks the JSDoc types in src/js/
    npm test               # node:test suite: src/js/lib.js, the layout rules, the source files and the publish list
    npx playwright install chromium webkit    # the first time only
    npm run test:browser   # Playwright: phone, tablet and desktop

## Structure

- `index.html`: home page; `project/<slug>/index.html`: case studies
- `src/css/base.css`: tokens + shared primitives; `case.css`: case studies
- `src/css/home/`: home page, one file per section with its own breakpoints; `sections.css`: what sections share
- `src/js/main.js`: starts the features; `src/js/features/`: one file per feature (null-safe init)
- `src/js/dom.js`: what features share; `src/js/lib.js`: pure helpers (tested)
- `src/js/portrait-reveal.js`: WebGL burn/trail portrait (lazy-loaded), with its parts in `src/js/portrait-*.js`
- `tests/*.test.mjs`: unit tests; `tests/browser/`: browser tests
- `.assetsignore`: the publish list

## Release

- Pull requests go into `development`. Merging into `main` publishes to https://bronny.dev.
- Only what `.assetsignore` lists is public. List a new top-level file or folder there if the site needs it.

## Responsive layout

- `(width <= 1024px), (orientation: portrait) and (width < 1200px)` is the stacked layout: phones in both orientations
  and every tablet held upright, up to the iPad Pro 13" (1032px). Keep `STACKED` in `src/js/dom.js` equal to it. There:
  - the nav is always the compact menu-button form;
  - the portrait switch and "View projects" are square icon-only buttons on the portrait's left and right edges;
  - Projects and Achievements stack vertically and show only their `data-featured` cards until "Show all";
  - Skills show icons only (names stay as accessible text), each icon once (`data-repeat-icon` hides repeats);
  - the Off-the-clock gallery shows one photo at a time, with dots;
  - on the stacked Profession roadmap the figure teleports down a stop each time the next stop scrolls into view.
- Every page ends on an ink band, so `html.is-past-middle` turns the overscroll (rubber-band) colour ink in the
  lower half of the page; a light strip never shows below the footer.
- `(orientation: landscape) and (height <= 600px)` adds phone-landscape tweaks (two-column hero and menu).

## Calibrating the hero portrait

The second layer (`hero-alt-*.webp`) is a still render of the 3D figure in the photo's pose (arms crossed),
framed like `hero-photo-*.webp` in the same 933x871 frame. Measured on both: silhouette top y=43, bottom y=871,
turtleneck starts at y=402 (hair-to-collar height 359px), head centred at x=469, crossed arms around y=640-760.

If the photo and 3D model layers don't line up, change the `photoOffset` default of `mountPortraitReveal()`
in `src/js/portrait-reveal.js` and keep it equal to
`.hero-portrait .layer-photo { transform: translateY(...) }` in `src/css/home/hero.css`
(0.008 = 0.8%). Both are currently 0 because the two layers share a frame.

Design inspired by rinlayheang.me.
