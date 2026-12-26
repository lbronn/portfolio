import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';

const PACKAGES = new URL('../../node_modules/@fontsource-variable/', import.meta.url);
const STYLESHEET_HOST = 'fonts.googleapis.com';
const FONT_HOST = 'fonts.gstatic.com';
const FIRST_ERROR_STATUS = 400;

/** The families the pages ask Google Fonts for -> the package file with the same axes. */
const FONTS = {
  'Bricolage Grotesque': { folder: 'bricolage-grotesque', css: 'standard.css' },
  Onest: { folder: 'onest', css: 'index.css' },
};

function fontFaces(family) {
  const { folder, css } = FONTS[family];
  return readFileSync(new URL(`${folder}/${css}`, PACKAGES), 'utf8')
    .replaceAll(`'${family} Variable'`, `'${family}'`)
    .replaceAll('url(./', `url(https://${FONT_HOST}/${folder}/`);
}

/** Family names in a Google Fonts URL: "family=Onest:wght@400;500" -> "Onest". */
const familiesIn = (url) => url.searchParams.getAll('family').map((value) => value.split(':')[0]);

async function serveFonts(route, url) {
  const headers = { 'access-control-allow-origin': '*' };
  if (url.host === FONT_HOST) {
    await route.fulfill({ headers, contentType: 'font/woff2', body: readFileSync(new URL(`.${url.pathname}`, PACKAGES)) });
    return;
  }
  await route.fulfill({ headers, contentType: 'text/css', body: familiesIn(url).map(fontFaces).join('\n') });
}

const isKnownFont = (url) => url.host === FONT_HOST
  || (url.host === STYLESHEET_HOST && familiesIn(url).every((family) => family in FONTS));

function hideWebGL() {
  const { getContext } = HTMLCanvasElement.prototype;
  HTMLCanvasElement.prototype.getContext = function withoutWebGL(type, ...options) {
    return type === 'webgl' ? null : getContext.call(this, type, ...options);
  };
}

export const test = base.extend({
  // off unless a test asks for it: drawing the portrait in software slows every other test down
  webGL: [false, { option: true }],

  /** Every test uses this: no internet, and any failed request, console error or page error fails the test. */
  problems: [async ({ context, page, baseURL, webGL }, use) => {
    const problems = [];
    const site = new URL(baseURL).host;
    if (!webGL) await context.addInitScript(hideWebGL);
    await context.route((url) => url.host !== site, async (route) => {
      const url = new URL(route.request().url());
      if (isKnownFont(url)) return serveFonts(route, url);
      problems.push(`request to another host: ${url}`);
      return route.abort();
    });
    page.on('response', (response) => {
      if (response.status() >= FIRST_ERROR_STATUS) problems.push(`${response.status()} from ${response.url()}`);
    });
    page.on('requestfailed', (request) => problems.push(`failed request: ${request.url()} (${request.failure()?.errorText})`));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console error: ${message.text()}`);
    });
    page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
    await use(problems);
    expect(problems, 'requests, console and page errors').toEqual([]);
  }, { auto: true }],
});

const PAGE_OPENED_AT = new Date('2026-01-01T12:00:00');
const STOPPED_AT = new Date('2026-01-01T13:00:00');

/** Stops the page's timers before it opens: from here only page.clock.runFor() moves them. */
export async function stopClock(page) {
  await page.clock.install({ time: PAGE_OPENED_AT });
  // later than the install, because the clock already runs in between
  await page.clock.pauseAt(STOPPED_AT);
}

export { expect };
