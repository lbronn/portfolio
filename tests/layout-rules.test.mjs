import { test } from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const homeCss = globSync('src/css/home/*.css', { cwd: new URL('../', import.meta.url) }).map(read).join('\n');
const domJs = read('src/js/dom.js');
const heroCss = read('src/css/home/hero.css');
const portraitJs = read('src/js/portrait-reveal.js');

/** First group of the pattern; fails with a readable message when the source changed shape. */
function find(source, pattern, what) {
  const match = source.match(pattern);
  assert.ok(match, `${what} not found`);
  return match[1];
}

const STACKED = find(domJs, /const STACKED = '([^']+)'/, 'STACKED in dom.js');
const LANDSCAPE_MAX = Number(find(STACKED, /^\(width <= (\d+)px\)/, 'the landscape width in STACKED'));
const PORTRAIT_END = Number(find(STACKED, /\(width < (\d+)px\)$/, 'the upright width in STACKED'));

/** Every query in src/css/home/ about the layout switch: STACKED itself and the ones built from its two widths. */
const SWITCH_QUERIES = {
  stacked: STACKED,
  wide: `(width > ${LANDSCAPE_MAX}px) and (orientation: landscape), (width >= ${PORTRAIT_END}px)`,
  'stacked tablet': `(640px <= width <= ${LANDSCAPE_MAX}px), (orientation: portrait) and (640px <= width < ${PORTRAIT_END}px)`,
  'stacked phone in landscape': `(width <= ${LANDSCAPE_MAX}px) and (orientation: landscape) and (height <= 600px)`,
};
/** Smaller tweaks inside the stacked layout: one maximum width, well below the switch. */
const NARROW_QUERY = /^\(width <= (\d+)px\)$/;
const NARROW_MAX = 900;

const widthQueries = [...homeCss.matchAll(/@media ([^{]+)\{/g)]
  .map(([, query]) => query.trim())
  .filter((query) => query.includes('width'));

for (const [name, query] of Object.entries(SWITCH_QUERIES)) {
  test(`src/css/home/ has the ${name} query that belongs to STACKED in dom.js`, () => {
    assert.ok(widthQueries.includes(query), `not in src/css/home/: ${query}`);
  });
}

test('no query in src/css/home/ switches the layout at another width', () => {
  const isNarrow = (query) => Number(query.match(NARROW_QUERY)?.[1]) <= NARROW_MAX;
  const strays = widthQueries.filter((query) => !Object.values(SWITCH_QUERIES).includes(query) && !isNarrow(query));
  assert.deepEqual(strays, []);
});

test('photoOffset in portrait-reveal.js moves the photo as far as translateY in hero.css', () => {
  const [x, y] = find(portraitJs, /photoOffset = \[([^\]]+)\]/, 'photoOffset').split(',').map(Number);
  const translateY = find(heroCss, /\.hero-portrait \.layer-photo \{ transform: translateY\(([^)]+)\); \}/, 'translateY of the photo');
  assert.match(translateY, /^(0|-?[\d.]+%)$/, 'translateY is a percentage of the portrait, like photoOffset');
  assert.equal(x, 0, 'hero.css only moves the photo up and down');
  assert.equal(y, parseFloat(translateY) / 100);
});
