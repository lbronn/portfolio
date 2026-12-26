import { test } from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const MAX_STYLESHEET_LINES = 200;
const SCRIPT = /<script\b[^>]*\ssrc="([^"]+)"/g;
const PRELOAD = /<link rel="modulepreload" href="([^"]+)"/g;
const STATIC_IMPORT = /\b(?:from|import)\s*["']([^"']+)["']/g;
const LAZY_IMPORT = /\bimport\s*\(\s*["']([^"']+)["']/g;
/** What makes a page load a file. A preload alone doesn't count, and neither does a type import in a comment. */
const LOADS = {
  html: [/<link rel="stylesheet" href="([^"]+)"/g, SCRIPT],
  js: [STATIC_IMPORT, LAZY_IMPORT],
  css: [],
};
/** The markup without which a feature stops before its lazy import. A file that isn't listed starts on every page. */
const LAZY_START = { 'src/js/features/hero.js': 'class="hero-portrait' };
const COMMENTS = /<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm;

const filesIn = (pattern) => globSync(pattern, { cwd: ROOT }).sort();
const PAGES = filesIn('{index.html,project/*/index.html}');
const read = (file) => readFileSync(join(ROOT, file), 'utf8');

function loadedBy(file, patterns = LOADS[file.split('.').at(-1)]) {
  const base = new URL(file, 'file:///');
  const source = read(file).replace(COMMENTS, '');
  return patterns
    .flatMap((pattern) => [...source.matchAll(pattern)])
    .map(([, reference]) => new URL(reference, base))
    .filter(({ protocol }) => protocol === base.protocol)
    .map(({ pathname }) => pathname.slice(1));
}

/** The modules and everything they import, however deep. */
function withImports(modules) {
  const found = new Set(modules);
  for (const file of found) loadedBy(file, [STATIC_IMPORT]).forEach((imported) => found.add(imported));
  return found;
}

/** Modules the browser hears about too late: only after it has loaded a file that it had to wait for itself. */
function lateModules(page) {
  const entries = loadedBy(page, [SCRIPT]);
  const preloaded = loadedBy(page, [PRELOAD]);
  const atStart = withImports(entries);
  const lateOf = (modules, askedFor) => [...modules].filter((file) => ![...askedFor, ...preloaded].includes(file));
  const late = lateOf(atStart, [...entries, ...entries.flatMap((entry) => loadedBy(entry, [STATIC_IMPORT]))]);
  const used = new Set(atStart);
  for (const file of used) {
    const lazy = read(page).includes(LAZY_START[file] ?? '') ? loadedBy(file, [LAZY_IMPORT]) : [];
    // only a preload counts here: Safari's engine asks again for a file that a lazy import is still loading
    const theirImports = withImports(lazy.flatMap((module) => loadedBy(module, [STATIC_IMPORT])));
    late.push(...lateOf(theirImports, atStart));
    [...lazy, ...theirImports].forEach((module) => used.add(module));
  }
  return late;
}

for (const page of PAGES) {
  test(`${page} asks for every module without waiting for a second file`, () => {
    assert.deepEqual(lateModules(page), []);
  });
}

test('the markup in LAZY_START is still on a page', () => {
  assert.deepEqual(Object.values(LAZY_START).filter((markup) => !PAGES.some((page) => read(page).includes(markup))), []);
});

test('every stylesheet and script in src/ is used by a page', () => {
  const used = new Set(PAGES);
  for (const file of used) loadedBy(file).forEach((loaded) => used.add(loaded));
  assert.deepEqual(filesIn('src/**/*.{css,js}').filter((file) => !used.has(file)), []);
});

for (const file of filesIn('src/**/*.css')) {
  test(`${file} has at most ${MAX_STYLESHEET_LINES} lines, blank ones not counted`, () => {
    const lines = read(file).split('\n').filter((line) => line.trim()).length;
    assert.ok(lines <= MAX_STYLESHEET_LINES, `${lines} lines: split it`);
  });
}
