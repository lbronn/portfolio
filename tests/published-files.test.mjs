import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SITE = 'https://bronny.dev/';
const PUBLISHED = ['index.html', 'project', 'src'];
const PRIVATE_SAMPLES = ['node_modules/pkg/index.js', '.github/workflows/checks.yml', '.claude/checks.json', 'new-file.html', 'new-folder/page.html', 'src/.env', 'project/.DS_Store'];
const REFERENCES = [
  /\s(?:[\w-]*src|href)="([^"]+)"/g,
  /\s(?:image)?srcset="([^"]+)"/g,
  /url\(\s*["']?([^"')]+)/g,
  /(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g,
  /(https:\/\/bronny\.dev\/[^"'\s<)]*)/g,
];

function filesInRepo() {
  const list = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' });
  return list.split('\0').filter((file) => file && existsSync(join(ROOT, file)));
}

// An empty repo, so that only .assetsignore decides: Cloudflare doesn't read .gitignore.
function publishedOf(files) {
  const repo = mkdtempSync(join(tmpdir(), 'published-files-'));
  try {
    execFileSync('git', ['init', '-q', repo]);
    copyFileSync(join(ROOT, '.assetsignore'), join(repo, '.gitignore'));
    const check = spawnSync('git', ['-c', 'core.excludesFile=/dev/null', 'check-ignore', '-z', '--stdin'], { cwd: repo, input: files.join('\0'), encoding: 'utf8' });
    assert.ok(check.status === 0 || check.status === 1, check.stderr);
    const ignored = new Set(check.stdout.split('\0'));
    return files.filter((file) => !ignored.has(file));
  } finally {
    rmSync(repo, { recursive: true });
  }
}

function localTargets(file) {
  const text = readFileSync(join(ROOT, file), 'utf8');
  return REFERENCES.flatMap((pattern) => [...text.matchAll(pattern)])
    .flatMap(([match, value]) => (match.includes('srcset=') ? value.split(',').map((entry) => entry.trim().split(/\s+/)[0]) : [value]))
    .map((reference) => ({ reference, url: new URL(reference, SITE + file) }))
    .filter(({ url }) => url.origin === new URL(SITE).origin)
    .map(({ reference, url }) => ({ reference, target: decodeURIComponent(url.pathname.slice(1)).replace(/(^|\/)$/, '$1index.html') }));
}

test('only index.html, project/ and src/ are published, without hidden files', () => {
  const published = publishedOf([...filesInRepo(), ...PRIVATE_SAMPLES]);
  assert.deepEqual([...new Set(published.map((file) => file.split('/')[0]))].sort(), PUBLISHED);
  assert.deepEqual(published.filter((file) => PRIVATE_SAMPLES.includes(file)), []);
});

test('every local reference points to a published file', () => {
  const published = new Set(publishedOf(filesInRepo()));
  const broken = [...published].filter((file) => /\.(html|css|js)$/.test(file)).flatMap((file) =>
    localTargets(file).filter(({ target }) => !published.has(target)).map(({ reference }) => `${file}: ${reference}`));
  assert.deepEqual(broken, []);
});
