# Safety net: linters, browser tests, CI and a publish list (#4)

Approved by Bronn on 2026-12-26. Splitting `main.js` and `home.css` is #5.

## Why

Merging to `main` puts the change live on bronny.dev. Nothing checks it first, and the deploy publishes every file in the repo.

## Requirements

### R1. Only the site's files are published

- **R1.1** `.assetsignore` ignores everything and then lists what is published: `index.html`, `project/` and `src/`. A new top-level file or folder stays private until it is listed, and hidden files (such as `.env`) stay private everywhere.
- **R1.2** A test fails when a tracked file outside that list would be published, and when a page, stylesheet or script refers to a local file that would not be published or doesn't exist. The browser tests fail too when a page requests an unpublished file.

### R2. Strict linters with zero findings

- **R2.1** ESLint checks the JavaScript, the tests and the config files. Warnings fail too.
- **R2.2** Stylelint checks the CSS. Only two vendor prefixes are allowed, for older iPhones: `-webkit-backdrop-filter` and `-webkit-mask`.
- **R2.3** html-validate checks every page. The pages keep their own style: a lowercase doctype and `<br />`.
- **R2.4** `npm run lint` runs all three.
- **R2.5** The fixes don't change how the site looks or behaves.

Left to #5, because they need code to move: the limit on file and function size, and Stylelint's `no-descending-specificity`.

### R3. Every page is checked on three screens

- **R3.1** Phone (iPhone, WebKit), tablet (upright, Chromium) and desktop (1440 x 900, Chromium).
- **R3.2** Each page has no sideways scrolling, no failed request, no console error and no accessibility violation (axe, all impacts), from top to bottom, also with "Show all" open. There is no list of known exceptions.
- **R3.3** A page that isn't in the test list makes the tests fail.
- **R3.4** The tests don't use the internet. The real fonts come from a pinned package. A request to any other host fails the test.

### R4. The features are tested

| # | Feature | What the tests prove |
|---|---|---|
| R4.1 | Menu | Opens and closes with the button, Escape, a link and a press outside it (the test sends that press itself, because the open menu covers the whole screen). The button's label and state follow. It hides on scrolling down and returns on scrolling up. |
| R4.2 | Carousels | A carousel with one photo, as all four have today, shows no controls. With more photos, which the test adds to the page: next and previous wrap around, the dots jump, it plays by itself, pauses under the pointer and on focus, and stays still for reduced motion. |
| R4.3 | Sliders (desktop) | Projects opens on the middle card and wraps around. Achievements opens on the first card and stops at both ends. The counter follows. |
| R4.4 | Photo viewer | Opens the photo that was clicked, moves with buttons and arrow keys, stops at both ends, closes with Escape, the button and a click outside, and gives focus back. |
| R4.5 | "Show all" (stacked) | Only the featured cards show until it is pressed. Pressing again collapses the list and brings the heading back. |
| R4.6 | Gallery (stacked) | One photo at a time. A dot jumps to its photo and is marked as current. |
| R4.7 | Layout rules | The stacked query in the CSS equals `STACKED` in `main.js`. `photoOffset` equals the `translateY` in `home.css`. The layout switches at 1024/1025 px in landscape and at 1199/1200 px upright. |
| R4.8 | Portrait | The switch changes the layer, its label and its state, also without WebGL. |
| R4.9 | Page edges | `is-past-middle` is on in the lower half of the page only. |
| R4.10 | Roadmap and figure | With reduced motion the figure stands on the current stop. A click shows "I Freelance Too!" and removes it after 2 seconds. |

### R5. Every pull request runs all of it

- **R5.1** GitHub Actions runs the linters, the unit tests, the browser tests and a check for known vulnerabilities (high and critical) on pull requests into `development` and `main`.
- **R5.2** Betterleaks and gitleaks scan every commit, after a step proves that they still find a planted secret, also one in a merge commit or marked with an "allow" comment.
- **R5.3** `.claude/checks.json` lists every command that GitHub runs on pull requests, the secret scans included, and one more package check for local use. The browser tests are split by screen there, so that they run side by side.

### R6. Four accessibility problems are fixed

- **R6.1** On desktop the achievements row can be reached and scrolled with the keyboard. On stacked screens, where nothing scrolls, it is not an extra Tab stop.
- **R6.2** The step numbers on the Work-to-Home page have a contrast of at least 3:1, the minimum for large text.
- **R6.3** The closing section of each case page is a named landmark.
- **R6.4** On desktop the project cards beside the middle one fade less, so that their text and buttons reach 4.5:1 at rest at every desktop width. Their lowest opacity goes from 0.6 to 0.9; 0.85 and 0.89 still failed at some widths. The tilt, the soft edges that hide the row's ends, and the photo gallery stay the same. (Found by the new tests, decided by Bronn on 2026-12-26.)

R6.2 and R6.4 are the only visible changes.

### R7. The project's rules don't contradict the global ones

- **R7.1** `CLAUDE.md` holds only rules that apply to this project.

## Not covered

- Cloudflare's own build. Its settings are in the dashboard, so R1 is confirmed on the live site after the release: `README.md`, `package.json`, `tests/` and `docs/` must answer 404.
- The WebGL animation itself. The tests check that the portrait works with and without it, not every frame.
