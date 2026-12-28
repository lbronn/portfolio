import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import browserTests from '../playwright.config.js';

const ROOT = join(import.meta.dirname, '..');
const BROWSER_TESTS_IN_CI = 'npm run test:browser';
const readJson = (file) => JSON.parse(readFileSync(join(ROOT, file), 'utf8'));
const { checks } = readJson('.claude/checks.json');
const commandOf = (name) => checks.find((check) => check.name === name).command;

test('the proof of the secret scans tests the commands that scan', () => {
  const proof = commandOf('secret-scan-proof');

  assert.ok(proof.includes(`BETTERLEAKS_SCAN='${commandOf('betterleaks')}' `));
  assert.ok(proof.includes(`GITLEAKS_SCAN='${commandOf('gitleaks')}' `));
});

test('the browser checks together run every screen that CI runs', () => {
  const standIns = checks.filter(({ ci = [] }) => ci.some(({ command }) => command === BROWSER_TESTS_IN_CI));
  const screens = standIns.map(({ command }) => /--project=(\S+)/.exec(command)?.[1]);

  assert.equal(readJson('package.json').scripts['test:browser'], 'playwright test');
  assert.deepEqual(screens.sort(), browserTests.projects.map(({ name }) => name).sort());
  assert.ok(standIns.every(({ command }) => command.includes(' --forbid-only ')));
});
