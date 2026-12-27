import { AxeBuilder } from '@axe-core/playwright';
import { expect } from './fixtures.js';

export const scrollPageTo = (page, top) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);

/** Waits for every running animation that has an end; endless and scroll-driven ones have nothing to wait for. */
export const animationsSettled = (page) => page.waitForFunction(() => document.getAnimations().every((animation) => (
  animation.playState !== 'running'
  || animation.timeline !== document.timeline
  || animation.effect.getComputedTiming().endTime === Infinity
)));

/** Scrolls to an element and waits until it has appeared and nothing moves: a click on moving content can miss. */
export async function bringToRest(page, element) {
  await page.evaluate(() => document.fonts.ready);
  await element.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const isWaiting = (el) => Boolean(el.closest('.reveal-ready [data-reveal]:not(.is-visible)'));
  await expect.poll(() => element.evaluate(isWaiting), 'still waiting to appear').toBe(false);
  await animationsSettled(page);
}

/** Goes through the page the way a visitor does, sideways rows included, so that reveals run and lazy images load. */
export async function readWholePage(page) {
  await page.evaluate(async () => {
    const STEP = 0.5; // of the window's height
    const painted = () => new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });
    const root = document.documentElement;
    for (let top = 0; top < root.scrollHeight; top += window.innerHeight * STEP) {
      window.scrollTo({ top, behavior: 'instant' });
      await painted();
    }
    for (const row of document.querySelectorAll('[data-slider], .gallery')) {
      if (row.scrollWidth <= row.clientWidth) continue;
      const start = row.scrollLeft;
      row.scrollIntoView({ block: 'center', behavior: 'instant' });
      for (const item of row.children) {
        row.scrollTo({ left: item.offsetLeft - row.offsetLeft, behavior: 'instant' });
        await painted();
      }
      row.scrollTo({ left: start, behavior: 'instant' });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    await document.fonts.ready; // until then, Safari's engine reports wrong text colours and widths
  });
  const unseen = page.locator('.reveal-ready [data-reveal]:not(.is-visible)').filter({ visible: true });
  await expect(unseen, 'content that never appeared').toHaveCount(0);
  await animationsSettled(page);
}

export async function expectImagesLoaded(page) {
  const broken = () => page.evaluate(() => [...document.images]
    .filter((img) => img.checkVisibility() && !(img.complete && img.naturalWidth > 0))
    .map((img) => img.currentSrc || img.src));
  await expect.poll(broken, 'images that did not load').toEqual([]);
}

/** Elements past the sides of the window. Those inside a sideways scroller or a hidden overflow are meant to be there. */
const stickingOut = (page) => page.evaluate(() => {
  const ROUNDING = 1;
  const width = document.documentElement.clientWidth;
  const isContained = (el) => {
    for (let box = el.parentElement; box && box !== document.body; box = box.parentElement) {
      if (['auto', 'scroll', 'hidden'].includes(getComputedStyle(box).overflowX)) return true;
    }
    return false;
  };
  return [...document.body.querySelectorAll('*')]
    .filter((el) => {
      const { left, right } = el.getBoundingClientRect();
      return el.checkVisibility() && (left < -ROUNDING || right > width + ROUNDING) && !isContained(el);
    })
    .map((el) => `<${el.tagName.toLowerCase()} id="${el.id}" class="${el.getAttribute('class') ?? ''}">`);
});

export async function expectNoSidewaysScroll(page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => {
    const root = document.documentElement;
    return { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth };
  });
  expect.soft(scrollWidth, 'page width').toBe(clientWidth);
  expect(await stickingOut(page), 'elements past the sides of the window').toEqual([]);
}

/** Every axe rule that is on by default, at every impact, without exceptions. */
export async function expectAccessible(page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const found = violations.flatMap(({ id, impact, nodes }) => nodes
    .map((node) => `${id} (${impact}) on ${node.target.join(' ')}: ${node.failureSummary}`));
  expect(found, 'accessibility violations').toEqual([]);
}
