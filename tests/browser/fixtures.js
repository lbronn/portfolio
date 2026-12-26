import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { isPublished } from './published.js';

const PACKAGES = new URL('../../node_modules/@fontsource-variable/', import.meta.url);
const STYLESHEET_HOST = 'fonts.googleapis.com';
const FONT_HOST = 'fonts.gstatic.com';
const FIRST_ERROR_STATUS = 400;

/** The families and axes the site needs from Google Fonts -> the package file with the same axes. */
const FONTS = {
  'Bricolage Grotesque:opsz,wdth,wght@12..96,75..100,500..800': { family: 'Bricolage Grotesque', folder: 'bricolage-grotesque', css: 'standard.css' },
  'Onest:wght@400;500': { family: 'Onest', folder: 'onest', css: 'index.css' },
};
const NEEDED_FONTS = Object.keys(FONTS).sort().join(' + ');

function fontFaces({ family, folder, css }) {
  return readFileSync(new URL(`${folder}/${css}`, PACKAGES), 'utf8')
    .replaceAll(`'${family} Variable'`, `'${family}'`)
    .replaceAll('url(./', `url(https://${FONT_HOST}/${folder}/`);
}

const fontsAskedFor = (url) => url.searchParams.getAll('family').sort().join(' + ');

async function serveFonts(route, url) {
  const headers = { 'access-control-allow-origin': '*' };
  if (url.host === FONT_HOST) {
    await route.fulfill({ headers, contentType: 'font/woff2', body: readFileSync(new URL(`.${url.pathname}`, PACKAGES)) });
    return;
  }
  await route.fulfill({ headers, contentType: 'text/css', body: Object.values(FONTS).map(fontFaces).join('\n') });
}

/** Why a request to another host is refused; nothing for the site's own fonts. */
function refusal(url) {
  if (url.host === FONT_HOST) return undefined;
  if (url.host !== STYLESHEET_HOST) return `request to another host: ${url}`;
  if (fontsAskedFor(url) === NEEDED_FONTS) return undefined;
  return `the Google Fonts link asks for "${fontsAskedFor(url)}", but the site needs "${NEEDED_FONTS}"`;
}

function hideWebGL() {
  const { getContext } = HTMLCanvasElement.prototype;
  HTMLCanvasElement.prototype.getContext = function withoutWebGL(type, ...options) {
    return type === 'webgl' ? null : getContext.call(this, type, ...options);
  };
}

export const test = base.extend({
  // off unless a test asks for it: drawing the portrait in software slows every other test down
  webGL: [false, { option: true }],

  /** Every test uses this: no internet, and any failed request, unpublished file, console error or page error fails the test. */
  problems: [async ({ context, page, baseURL, webGL }, use) => {
    const problems = [];
    const site = new URL(baseURL).host;
    if (!webGL) await context.addInitScript(hideWebGL);
    await context.route((url) => url.host !== site, async (route) => {
      const url = new URL(route.request().url());
      const reason = refusal(url);
      if (!reason) return serveFonts(route, url);
      problems.push(reason);
      return route.abort();
    });
    // the local server has every file of the repo, Cloudflare only the published ones
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.host === site && !isPublished(url)) problems.push(`not published by .assetsignore: ${url.pathname}`);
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
