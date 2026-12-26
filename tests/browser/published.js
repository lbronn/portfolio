import { readFileSync } from 'node:fs';

const LISTED = /^!\/(.+)$/gm;
const HIDDEN = /(^|\/)\./;

/** What Cloudflare publishes: the files and folders ("src/") that .assetsignore lists. */
export const PUBLISHED = [...readFileSync(new URL('../../.assetsignore', import.meta.url), 'utf8').matchAll(LISTED)]
  .map(([, entry]) => entry);

export function isPublished({ pathname }) {
  const file = decodeURIComponent(pathname.slice(1)) || 'index.html';
  return !HIDDEN.test(file) && PUBLISHED.some((entry) => (entry.endsWith('/') ? file.startsWith(entry) : file === entry));
}
