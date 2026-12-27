# CLAUDE.md: Portfolio

Rules for this project only. They add to the global `~/.claude/CLAUDE.md`, which wins if the two ever disagree.

## What this is

The static site behind bronny.dev: HTML, CSS and vanilla JavaScript modules, without a build step or runtime packages. npm packages are for linting and testing only. So far it has a light theme only, with its own fonts, Bricolage Grotesque and Onest. `README.md` describes the structure, the commands and the layout rules.

## Branches and releases

- Pull requests go into `development`.
- A merge into `main` is a release: Cloudflare puts it live right away.

## Rules

- **Public files:** the repo is public, and `.assetsignore` lists what the site publishes. A new top-level file or folder stays private until it is listed there.
- **One layout switch:** the stacked query in the files of `src/css/home/` and `STACKED` in `src/js/dom.js` are the same text. Change them all together.
- **Every page is tested:** add a new page to the browser tests' page list.
- **Motion:** every animation has a still version for `prefers-reduced-motion`.
- **Without JavaScript:** the content stays visible and complete.
- **Specs, diagrams and pull request pictures** go in `_bmad-output/`.
