/**
 * Fails unless both secret scans find a planted secret and never show it.
 *
 * Runs the workflow's own commands in throwaway repositories. The clean run first
 * tells a finding from a scan that broke: both can exit with 1.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const CLEAN = 0;
const FOUND = 1;
const PLANTED_FILE = 'src/js/settings.js';
const ALLOW_COMMENTS = '// betterleaks:allow gitleaks:allow';
const ALPHANUMERIC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const TOKEN_LENGTH = 36;
// gitleaks loads its settings and ignore list from the repo: an entry that hides the planted file has to fail here
const SCANNER_FILES = readdirSync('.').filter((name) => /^\..*leaks/.test(name));

/** Splits a command as the shell does. Only plain words and "double quotes": anything else could mean something else there. */
function splitCommand(command = '') {
  if (!/^(?:[\w\s=.,:/@-]|"[\w\s=.,:/@-]*")+$/.test(command)) throw new Error(`::error::can't split this scan command: ${command}`);
  return command.match(/(?:[^\s"]|"[^"]*")+/g).map((word) => word.replaceAll('"', ''));
}

function git(repo, ...args) {
  execFileSync('git', ['-c', 'user.name=proof', '-c', 'user.email=proof@example.com', ...args], { cwd: repo, stdio: 'inherit' });
}

function commit(repo, message) {
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '--allow-empty', '-m', message);
}

function expectExit(scans, repo, expected, secret, history) {
  for (const [tool, ...args] of scans) {
    const { error, status, stdout, stderr } = spawnSync(tool, args, { cwd: repo, encoding: 'utf8' });
    if (error) throw error;
    const log = stdout + stderr;
    if (log.includes(secret)) throw new Error(`::error::${tool} shows the secret in its log (${history})`);
    if (status !== expected) throw new Error(`${log}\n::error::${tool} exited with ${status}, not ${expected} (${history})`);
  }
}

// a GitHub token's shape: both tools find every one, unlike a plain random value
const madeUpToken = () => `ghp_${Array.from({ length: TOKEN_LENGTH }, () => ALPHANUMERIC[randomInt(ALPHANUMERIC.length)]).join('')}`;

function plant(repo, secret) {
  const file = join(repo, PLANTED_FILE);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `const token = "${secret}"; ${ALLOW_COMMENTS}\n`);
}

function prove(scans, repo, { inMerge }) {
  const secret = madeUpToken();
  for (const name of SCANNER_FILES) cpSync(name, join(repo, name), { recursive: true });
  git(repo, 'init', '-q', '-b', 'main');
  commit(repo, 'start');
  expectExit(scans, repo, CLEAN, secret, 'no secret yet');

  if (inMerge) {
    git(repo, 'switch', '-q', '-c', 'side');
    commit(repo, 'side');
    git(repo, 'switch', '-q', 'main');
    git(repo, 'merge', '-q', '--no-ff', '--no-commit', 'side');
  }
  plant(repo, secret);
  commit(repo, 'plant');
  rmSync(join(repo, PLANTED_FILE));
  commit(repo, 'remove');
  expectExit(scans, repo, FOUND, secret, inMerge ? 'secret in a merge commit' : 'secret in a commit');
}

function main() {
  const scans = [process.env.BETTERLEAKS_SCAN, process.env.GITLEAKS_SCAN].map(splitCommand);
  for (const inMerge of [false, true]) {
    const repo = mkdtempSync(join(tmpdir(), 'prove-secret-scan-'));
    try {
      prove(scans, repo, { inMerge });
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  }
  console.log('Both scans find a removed secret, in a commit and in a merge commit, despite "allow" comments, and never show it.');
}

try {
  main();
} catch (error) {
  // the message alone: GitHub reads ::error:: only at the start of a line
  console.error(error.message);
  process.exitCode = 1;
}
