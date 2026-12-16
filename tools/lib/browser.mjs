// Headless Chrome or Edge for rendering effects. Uses the browser already installed on the machine.
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { workRoot } from './workroot.mjs';

const CANDIDATES = [
  process.env.OPENVFX_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

export function findBrowser(prefer) {
  const list = prefer === 'edge' ? CANDIDATES.filter((p) => /edge/i.test(p)) : CANDIDATES;
  const found = list.find((p) => existsSync(p));
  if (!found) throw new Error('No Chrome or Edge found. Set OPENVFX_BROWSER to a Chromium-based browser.');
  return found;
}

/**
 * Open a page with a script loaded. `software: true` forces software rendering (what CI machines have).
 * Returns { page, problems, warnings, close }.
 */
export async function openPage({ script, html = '', software = false, prefer, width = 1280, height = 800 } = {}) {
  // OPENVFX_SOFTWARE=1 forces software rendering for every tool at once: set it on machines with no GPU.
  const soft = software || process.env.OPENVFX_SOFTWARE === '1';
  const gpu = process.platform === 'win32' ? 'd3d11' : process.platform === 'darwin' ? 'metal' : 'gl';
  const args = soft
    ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
    : [`--use-angle=${gpu}`, '--ignore-gpu-blocklist', '--enable-gpu'];
  const release = await browserSlot();
  let browser;
  try {
    browser = await chromium.launch({ executablePath: findBrowser(prefer), headless: true, args });
  } catch (error) {
    release?.();
    throw error;
  }
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    const problems = [];
    const warnings = [];
    page.on('pageerror', (error) => problems.push(String(error)));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
      else if (message.type() === 'warning' && message.text().startsWith('OpenVFX:') && !warnings.includes(message.text())) warnings.push(message.text());
    });
    await page.setContent(`<!doctype html><meta charset="utf-8"><body style="margin:0;background:#111">${html}</body>`);
    if (script) await page.addScriptTag({ content: script });
    return { page, problems, warnings, close: release ? () => browser.close().finally(release) : () => browser.close() };
  } catch (error) {
    // The caller never received a close handle. Preserve the setup error even if the browser disconnected.
    await browser.close().catch(() => {});
    release?.();
    throw error;
  }
}

// ------------------------------------------------------------------------------------------------- the browser limit
//
// When a work folder is configured (see workroot.mjs), many agents share one machine: at most OPENVFX_BROWSERS
// browsers (default 6) run at once. Each running browser holds one lock file <work>/swarm/work/locks/browser/<n>.lock
// holding its process id and start time. A lock whose process is gone, or older than 30 minutes, is taken over.
// The limit is a fair-use limit, not an exclusive lock: in a rare race two takers of one stale lock can both run.

const pidAlive = (pid) => {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; }
};

const readLock = (path) => { try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return null; } };

/**
 * Take one of `max` lock files in `dir`, waiting until one is free. Returns a release function (safe to call twice).
 * `say` prints the one waiting line; `alive(pid)` and `now()` are there for tests.
 */
export async function acquireBrowserSlot({ dir, max = 6, staleMs = 30 * 60_000, pollMs = 500, say = (line) => process.stderr.write(`${line}\n`), alive = pidAlive, now = Date.now } = {}) {
  mkdirSync(dir, { recursive: true });
  const token = { pid: process.pid, at: new Date(now()).toISOString(), nonce: Math.random().toString(36).slice(2) };
  let waited = false;
  for (;;) {
    for (let n = 0; n < max; n++) {
      const path = join(dir, `${n}.lock`);
      if (tryCreate(path, token) || (takeOverStale(path, { staleMs, alive, now }) && tryCreate(path, token))) {
        let held = true;
        const release = () => {
          if (!held) return;
          held = false;
          process.off('exit', release);
          const lock = readLock(path);
          if (lock && lock.nonce === token.nonce) { try { unlinkSync(path); } catch {} }
        };
        process.on('exit', release);
        return release;
      }
    }
    if (!waited) {
      waited = true;
      say(`Waiting for a browser: ${max} already running on this machine (OPENVFX_BROWSERS=${max}).`);
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs + Math.floor(Math.random() * pollMs)));
  }
}

function tryCreate(path, token) {
  let fd;
  try { fd = openSync(path, 'wx'); } catch (error) { if (error.code === 'EEXIST') return false; throw error; }
  try { writeSync(fd, JSON.stringify(token)); } finally { closeSync(fd); }
  return true;
}

function takeOverStale(path, { staleMs, alive, now }) {
  const lock = readLock(path);
  if (lock && alive(lock.pid) && now() - Date.parse(lock.at) < staleMs) return false;
  // An unreadable lock is being written right now, unless it stays unreadable (then its file time decides).
  if (!lock) { try { if (now() - statSync(path).mtimeMs < staleMs) return false; } catch { return false; } }
  const aside = `${path}.${process.pid}.${Math.random().toString(36).slice(2)}.stale`;
  try { renameSync(path, aside); } catch { return false; }
  const moved = readLock(aside);
  if (moved?.nonce !== lock?.nonce) {
    // Someone replaced the stale lock between our read and the rename: put theirs back if the place is still free.
    if (!existsSync(path)) { try { renameSync(aside, path); } catch {} }
    return false;
  }
  try { unlinkSync(aside); } catch {}
  return true;
}

/** The browser limit for openPage: null (no limit) without a work folder, or inside `work.mjs browser`. */
export async function browserSlot() {
  if (process.env.OPENVFX_BROWSER_HELD === '1') return null;
  const { state } = workRoot({ cwd: import.meta.dirname });
  if (!state) return null;
  const max = Math.max(1, Number.parseInt(process.env.OPENVFX_BROWSERS ?? '6', 10) || 6);
  return acquireBrowserSlot({ dir: join(state, 'locks', 'browser'), max });
}
