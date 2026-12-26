# Split `main.js` and `home.css`, and type-check the JavaScript (#5)

Bronn approved the plan on 2026-12-26 (requirement R6 of the two-part plan). The safety net it relies on is #4.

## Why

`src/js/main.js` holds 15 unrelated features and `src/css/home.css` styles every section of the home page, with each section's breakpoints far away from its rules. Nothing stops them from growing, and nothing checks the types in the JavaScript.

## Requirements

### R1. One file per feature, one file per section

- **R1.1** `src/js/main.js` only starts the features. Each feature is a file in `src/js/features/`. What several features share is in `src/js/dom.js`, and the pure helpers stay in `src/js/lib.js`.
- **R1.2** `home.css` is replaced by one file per section in `src/css/home/`. A section's breakpoints and animations are in its own file. `index.html` links each file, so there is still no build step.
- **R1.3** A page needs no more round trips than before to start its JavaScript. The files that the features share are preloaded with `modulepreload`. The portrait, which loads later, needs no more round trips than before either. A test fails when a module would wait for one more file than that.
- **R1.4** A test fails when a stylesheet or script in `src/` isn't used by any page.

### R2. Limits on size

- **R2.1** ESLint refuses a file with more than 200 lines of code and a function with more than 50, without blank lines and comments. This includes the tests.
- **R2.2** A test refuses a stylesheet with more than 200 lines, blank lines not counted.
- **R2.3** Stylelint's `no-descending-specificity` is on, without exceptions.

### R3. Strict type checks without a build step

- **R3.1** `npm run typecheck` checks everything in `src/js/` in TypeScript's strict mode. The types are JSDoc comments, so the browser gets the files as they are written.
- **R3.2** No `any` in any spelling (`*` and `Function` accept anything too), no `@ts-ignore`, no `@ts-expect-error` and no `@ts-nocheck`. ESLint refuses them, and leaves ordinary comments alone.
- **R3.3** GitHub runs it on every pull request, inside the required check "Lint & unit tests", and `.claude/checks.json` lists it.

### R4. The site looks and behaves the same

- **R4.1** The browser tests pass without any change to what they do. Two exceptions: a comment that names `main.js` follows the code to its new file, and the portrait test compares pictures by what a visitor can see. Bit by bit, it failed when the browser rounded a background line differently.
- **R4.2** Before and after, every element on every page has the same computed styles, `::before` and `::after` included, at phone, tablet and desktop sizes and on both sides of every breakpoint. This holds at rest, scrolled, with the menu open, with "Show all" open and with a photo open.
- **R4.3** Wherever two CSS rules changed places, no element's look can depend on their order, hover and focus included.
- **R4.4** Screenshots from before and after match pixel for pixel on phone, tablet and desktop.
- **R4.5** Without JavaScript, and with reduced motion, the pages look the same as before.
- **R4.6** Moved features that no browser test covered get one: the portrait's burn, pointer trail and lost graphics context, the anchor jumps after "Show all" and the talking avatar. The new tests pass on the old site as well, which proves that they describe what it already did.

### R5. The documents follow

- **R5.1** `README.md` and `CLAUDE.md` name the new files. The tests of the layout rules read them there.

## Not covered

- Type checks for the tests. They would have to change the tests, and unchanged tests are the proof for R4. They can follow in an issue of their own.
- Any change in look, behaviour or text.
- A browser test for `features/spark.js`: no page has a sparkline at the moment, so there is nothing to test.
