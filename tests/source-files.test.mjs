import { test } from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const MAX_STYLESHEET_LINES = 200;
/** What makes a page load a file. A preload alone doesn't count, and neither does a type import in a comment. */
const LOADS = {
  html: [/<link rel="stylesheet" href="([^"]+)"/g, /<script\b[^>]*\ssrc="([^"]+)"/g],
  js: [/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g],
  css: [],
};
const COMMENTS = /<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm;

const filesIn = (pattern) => globSync(pattern, { cwd: ROOT }).sort();
const read = (file) => readFileSync(join(ROOT, file), 'utf8');

function loadedBy(file) {
  const base = new URL(file, 'file:///');
  const source = read(file).replace(COMMENTS, '');
  return LOADS[file.split('.').at(-1)]
    .flatMap((pattern) => [...source.matchAll(pattern)])
    .map(([, reference]) => new URL(reference, base))
    .filter(({ protocol }) => protocol === base.protocol)
    .map(({ pathname }) => pathname.slice(1));
}

test('every stylesheet and script in src/ is used by a page', () => {
  const used = new Set(filesIn('{index.html,project/*/index.html}'));
  for (const file of used) loadedBy(file).forEach((loaded) => used.add(loaded));
  assert.deepEqual(filesIn('src/**/*.{css,js}').filter((file) => !used.has(file)), []);
});

for (const file of filesIn('src/**/*.css')) {
  test(`${file} has at most ${MAX_STYLESHEET_LINES} lines, blank ones not counted`, () => {
    const lines = read(file).split('\n').filter((line) => line.trim()).length;
    assert.ok(lines <= MAX_STYLESHEET_LINES, `${lines} lines: split it`);
  });
}
