import { test, expect } from './fixtures.js';

const SAMPLE = 'Hamburgefonstiv 0123';

/** Widths of the same text in the site's font and in the fallback its CSS names next. */
const widths = (page, family, settings) => page.evaluate(async ([name, variation, text]) => {
  await document.fonts.ready;
  const measure = (fontFamily) => {
    const span = document.createElement('span');
    span.textContent = text;
    span.style.cssText = `position: absolute; white-space: nowrap; font: 400 100px ${fontFamily}; font-variation-settings: ${variation};`;
    document.body.append(span);
    const { width } = span.getBoundingClientRect();
    span.remove();
    return width;
  };
  return { site: measure(`"${name}", system-ui, sans-serif`), fallback: measure('system-ui, sans-serif') };
}, [family, settings, SAMPLE]);

// without the real fonts, the checks for sideways scrolling would measure the wrong text
for (const family of ['Bricolage Grotesque', 'Onest']) {
  test(`text is drawn in ${family}, not in a fallback font`, async ({ page }) => {
    await page.goto('/');
    await expect.poll(() => page.evaluate((name) => document.fonts.check(`400 16px "${name}"`), family)).toBe(true);
    const { site, fallback } = await widths(page, family, 'normal');
    expect(Math.abs(site - fallback)).toBeGreaterThan(1);
  });
}

test('the condensed headings use the font\'s width axis', async ({ page }) => {
  await page.goto('/');
  const condensed = await widths(page, 'Bricolage Grotesque', '"wdth" 75');
  const normal = await widths(page, 'Bricolage Grotesque', '"wdth" 100');
  expect(condensed.site).toBeLessThan(normal.site);
});
