// Builds the sprite-sheet example into .preview/example-sprite-sheet/ (git-ignored): bakes the sheets it plays with
// tools/bake.mjs, bundles main.ts with esbuild and copies index.html. With --smoke it then plays the page in a headless
// browser (served through request routing: no server, nothing leaves the machine) and checks what happened.
//   node examples/sprite-sheet/build.mjs [--smoke] [--software]
// To look at it yourself, serve the output folder with any static file server and open index.html: Phaser loads the
// sheets with requests, which browsers refuse for pages opened straight from disk.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bakeMany, describeResult, optionsFrom } from '../../tools/bake.mjs';
import { openPage } from '../../tools/lib/browser.mjs';
import { bundle } from '../../tools/lib/bundle.mjs';
import { ROOT, fileOfEffect } from '../../tools/lib/effects.mjs';
import { decodePng } from '../../tools/lib/sheet.mjs';
import { parseArgs } from '../../tools/render.mjs';

const args = parseArgs(process.argv.slice(2));
const OUT = join(ROOT, '.preview', 'example-sprite-sheet');
const HOST = 'http://openvfx.test/';
const software = args.software === true;

// The sheets the page plays, in the order of its number keys. lightning.strike gets a wider margin: its ground ring
// reaches past the square the effect declares, and the default margin clips it (see docs/SPRITE-SHEETS.md). The third
// is the same strike restyled as a game can restyle it (--style): green, a quarter larger, at 0.75 speed.
const SHEETS = [
  { id: 'lightning.strike', args: { theme: 'neon', cell: '256', margin: '0.3' } },
  { id: 'portal.swirl', args: { theme: 'neon', cell: '192' } },
  { id: 'lightning.strike', args: { theme: 'neon', cell: '256', margin: '0.3', style: '{"colors":"#00e070","scale":1.25,"speed":0.75}' } },
];

mkdirSync(OUT, { recursive: true });
const started = performance.now();
const files = [];
{
  const script = await bundle('tools/stage/bake-stage.ts', { only: [...new Set(SHEETS.map((s) => fileOfEffect(s.id)))] });
  const { page, close } = await openPage({ script, software });
  try {
    for (const s of SHEETS) {
      const o = optionsFrom({ ...s.args, out: OUT, ...(software ? { software: true } : {}) });
      const [r] = await bakeMany([s.id], o, { page });
      if (!r || r.error || !r.sheet.bakeable) throw new Error(`could not bake ${s.id}: ${r ? describeResult(r, o) : 'no result'}`);
      console.log(describeResult(r, o));
      files.push(`${r.plan.name}.json`);
    }
  } finally {
    await close();
  }
}
writeFileSync(join(OUT, 'sheets.json'), `${JSON.stringify({ sheets: files }, null, 2)}\n`);
// only: [] keeps the bundler from regenerating effects/index.ts, which this page does not use.
writeFileSync(join(OUT, 'main.js'), await bundle('examples/sprite-sheet/main.ts', { minify: true, only: [] }));
copyFileSync(join(ROOT, 'examples', 'sprite-sheet', 'index.html'), join(OUT, 'index.html'));
console.log(`Built ${OUT} in ${((performance.now() - started) / 1000).toFixed(1)} s`);

if (args.smoke) process.exit((await smoke()) ? 0 : 1);

/**
 * Play the built page headless: click for the strike, then press 2 and hold for the portal, then press 3 and click
 * for the restyled strike, and check the event log, that the strike drew pixels around the click, and that nothing
 * failed. Input goes to the headless page only.
 */
async function smoke() {
  const { page, problems, close } = await openPage({ software, width: 960, height: 540 });
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
  await page.route(`${HOST}**`, (route) => {
    const name = decodeURIComponent(new URL(route.request().url()).pathname).slice(1);
    const ext = name.slice(name.lastIndexOf('.'));
    if (/^[\w.+-]+$/.test(name) && types[ext] && existsSync(join(OUT, name))) return route.fulfill({ contentType: types[ext], body: readFileSync(join(OUT, name)) });
    return route.fulfill({ status: 404, body: 'not found' });
  });
  const results = [];
  const check = (name, pass, detail) => results.push({ name, pass, detail });
  const state = () => page.evaluate(() => window.__sheetExample);
  try {
    await page.goto(`${HOST}index.html`);
    await page.waitForFunction(() => window.__sheetExample?.ready === true || window.__sheetExample?.error, null, { timeout: 20000 });
    const empty = decodePng(await page.screenshot());
    // The strike: click, grab a frame while it is bright, wait for it to finish.
    await page.mouse.click(300, 330);
    await page.waitForTimeout(120);
    const shot = await page.screenshot();
    writeFileSync(join(OUT, 'smoke.png'), shot);
    const lit = changedAround(empty, decodePng(shot), 300, 330, 120);
    check('strike-drawn', lit > 500, `${lit} pixels changed within 120 px of the click, 120 ms after it (needs > 500)`);
    await page.waitForFunction(() => window.__sheetExample.log.some((l) => l.startsWith('lightning.strike: done')), null, { timeout: 5000 });
    // The portal: choose it, hold for 1.5 s (intro, then the loop), let go (the outro).
    await page.keyboard.press('2');
    await page.mouse.move(640, 270);
    await page.mouse.down();
    await page.waitForTimeout(1500);
    const holding = await state();
    check('portal-held', holding.playing === 1, `${holding.playing} sheet(s) playing while the pointer is held (needs 1)`);
    await page.mouse.up();
    await page.waitForFunction(() => window.__sheetExample.log.some((l) => l.startsWith('portal.swirl: done')), null, { timeout: 8000 });
    let end = await state();
    const order = (want) => {
      let at = -1;
      for (const w of want) {
        at = end.log.findIndex((l, i) => i > at && l.includes(w));
        if (at < 0) return `missing "${w}"`;
      }
      return '';
    };
    const strike = order(['lightning.strike @0.00s frame 0: sound zap', 'feel', 'sound thunder', 'lightning.strike: done']);
    check('strike-events', strike === '', strike || 'zap, feel (shake and hitstop), thunder, then done, in that order');
    const portal = order(['portal.swirl @0.00s frame 0: sound portal', 'sound-stop', 'sound whoosh', 'portal.swirl: done']);
    check('portal-events', portal === '', portal || 'portal (looping) at the start; sound-stop and whoosh after letting go; then done');
    // The restyled strike: the same events, its thunder at 0.75 speed (0.06 s of the effect is 0.08 s of the game).
    await page.keyboard.press('3');
    await page.mouse.click(660, 330);
    await page.waitForFunction(() => window.__sheetExample.log.filter((l) => l === 'lightning.strike: done').length >= 2, null, { timeout: 5000 });
    const after = (await state()).log;
    const restyled = after.slice(after.indexOf('portal.swirl: done') + 1);
    const thunder = restyled.find((l) => l.includes('sound thunder')) ?? '';
    check('restyled-events', restyled.some((l) => l.includes('sound zap')) && thunder.includes('@0.08s') && restyled.at(-1) === 'lightning.strike: done', `${restyled.length} log lines after the portal: ${thunder || 'no thunder'}`);
    end = await state();
    check('nothing-left', end.playing === 0, `${end.playing} sheet(s) still playing at the end`);
    check('no-errors', !end.error && problems.length === 0, end.error || problems.join('; ') || 'no page errors');
    console.log(end.log.map((l) => `  log: ${l}`).join('\n'));
  } finally {
    await close();
  }
  for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.name}: ${r.detail}`);
  console.log(`Screenshot: ${join(OUT, 'smoke.png')}`);
  return results.every((r) => r.pass);
}

/** Pixels whose colour moved by more than 24 levels, within r pixels of (x, y). */
function changedAround(a, b, x, y, r) {
  let n = 0;
  for (let j = Math.max(0, y - r); j < Math.min(a.height, y + r); j += 1) {
    for (let i = Math.max(0, x - r); i < Math.min(a.width, x + r); i += 1) {
      const o = (j * a.width + i) * 4;
      if (Math.abs(a.data[o] - b.data[o]) + Math.abs(a.data[o + 1] - b.data[o + 1]) + Math.abs(a.data[o + 2] - b.data[o + 2]) > 24) n += 1;
    }
  }
  return n;
}
