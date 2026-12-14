#!/usr/bin/env node
// Screenshot the built gallery (dist/site/index.html) so the page itself can be looked at.
//   node tools/shot.mjs [--width 1280] [--height 900] [--hash impact-hit-spark] [--wait 1200] [--out .preview/site.png] [--full]
// Optional steps inside the headless page before the shot (synthetic input only; nothing outside the page is touched):
//   --click <selector>            click one element, then wait 600 ms
//   --do "<step> ;; <step> ..."   steps in order, each one of:
//       click <selector>              set <selector> <value> (a range, text, colour or select: sets it and fires input/change)
//       check <selector>              uncheck <selector>
//       scroll <selector>             (brings it to the top of its scrolling box)   wait <ms>
//       hash <name>                   (sets location.hash, which opens that effect's inspector)
//       js <expression>               (runs it in the page, for example to make the clipboard refuse)
//   --clip <file>                 after the steps, write the clipboard text (or the page's selected text) to <file>
//   --text <selector> --text-out <file>   write that element's text to <file>
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { findBrowser } from './lib/browser.mjs';
import { ROOT } from './lib/effects.mjs';
import { parseArgs } from './render.mjs';

const args = parseArgs(process.argv.slice(2));
const out = args.out ?? join(ROOT, '.preview', 'site.png');
const browser = await chromium.launch({ executablePath: findBrowser(), headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const context = await browser.newContext({ viewport: { width: Number(args.width ?? 1280), height: Number(args.height ?? 900) }, deviceScaleFactor: 1, colorScheme: args.light ? 'light' : 'dark' });
if (args.clip) await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
const page = await context.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`); });
await page.goto(`${pathToFileURL(join(ROOT, 'dist', 'site', 'index.html')).href}${args.hash ? `#${args.hash}` : ''}`);
await page.waitForTimeout(Number(args.wait ?? 1200));
if (args.click) await page.click(args.click);
if (args.click) await page.waitForTimeout(600);
for (const step of typeof args.do === 'string' ? args.do.split(';;').map((s) => s.trim()).filter(Boolean) : []) {
  const [verb, selector = '', ...rest] = step.split(/\s+/);
  const value = rest.join(' ');
  if (verb === 'click') await page.click(selector);
  else if (verb === 'check') await page.check(selector);
  else if (verb === 'uncheck') await page.uncheck(selector);
  else if (verb === 'wait') await page.waitForTimeout(Number(selector));
  else if (verb === 'scroll') await page.$eval(selector, (el) => el.scrollIntoView({ block: 'start' }));
  else if (verb === 'hash') await page.evaluate((h) => { location.hash = h; }, selector);
  else if (verb === 'js') await page.evaluate(step.slice(3));
  else if (verb === 'set') {
    await page.$eval(selector, (el, v) => {
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
  } else throw new Error(`shot: unknown step "${step}"`);
}
if (args.do) await page.waitForTimeout(Number(args.settle ?? 900));
if (args.clip) {
  const text = await page.evaluate(async () => {
    try {
      return await navigator.clipboard.readText();
    } catch {
      return `(clipboard unreadable; selected text follows)\n${String(window.getSelection())}`;
    }
  });
  mkdirSync(dirname(args.clip), { recursive: true });
  writeFileSync(args.clip, text);
}
if (args.text && args['text-out']) {
  mkdirSync(dirname(args['text-out']), { recursive: true });
  writeFileSync(args['text-out'], await page.$eval(args.text, (el) => el.textContent ?? ''));
}
mkdirSync(dirname(out), { recursive: true });
await page.screenshot({ path: out, fullPage: args.full === true });
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
// An open dialog scrolls by itself: say whether the dialog or any box in it that scrolls (code blocks aside) has
// content wider than itself, which would show as a sideways scroll or be cut off.
const inner = await page.evaluate(() => {
  const open = document.querySelector('dialog[open]');
  if (!open) return null;
  let worst = open.scrollWidth - open.clientWidth;
  for (const el of open.querySelectorAll('*')) {
    if (el.tagName === 'PRE' || el.closest('pre')) continue;
    const x = getComputedStyle(el).overflowX;
    if (x === 'auto' || x === 'scroll') worst = Math.max(worst, el.scrollWidth - el.clientWidth);
  }
  return worst;
});
await browser.close();
console.log(out);
console.log(`horizontal overflow: ${overflow}px${inner === null ? '' : `; inside the open dialog: ${inner}px`}`);
if (problems.length > 0) console.log(`page problems:\n${problems.join('\n')}`);
