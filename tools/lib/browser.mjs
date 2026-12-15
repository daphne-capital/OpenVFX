// Headless Chrome or Edge for rendering effects. Uses the browser already installed on the machine.
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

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
  const browser = await chromium.launch({ executablePath: findBrowser(prefer), headless: true, args });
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
    return { page, problems, warnings, close: () => browser.close() };
  } catch (error) {
    // The caller never received a close handle. Preserve the setup error even if the browser disconnected.
    await browser.close().catch(() => {});
    throw error;
  }
}
