#!/usr/bin/env node
// Compare the same lit scene across viewing angles and quality levels, using only local assets.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bundle } from './lib/bundle.mjs';
import { openPage } from './lib/browser.mjs';
import { ROOT } from './lib/effects.mjs';

const shots = ['cloud', 'bomb', 'ignite', 'rolling', 'lights', 'presets'];
const profiles = ['lite', 'balanced', 'high', 'best', 'auto'];
const requested = process.argv.slice(2);
if (requested.includes('--help')) {
  console.log(`node tools/depth.mjs [${[...shots, ...profiles].join('|')}]... (default: all)`);
  process.exit(0);
}
const jobs = requested.length ? requested : [...shots, ...profiles];
for (const name of jobs) if (![...shots, ...profiles].includes(name)) throw new Error('Unknown comparison: ' + name);
const out = join(ROOT, '.preview', 'depth');
mkdirSync(out, { recursive: true });
const script = await bundle('tools/stage/depth.mjs', { only: [], globalName: 'scene' });
const { page, problems, close } = await openPage();
try {
  let bytes = 0;
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== 'https://scene.invalid') return route.abort();
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' });
    if (!/^\/vfx\/sheets\/(?:volumes\/)?[a-z-]+\.(?:json|(?:six\.)?png)$/.test(pathname)) return route.abort();
    const body = readFileSync(join(ROOT, pathname.slice(5)));
    bytes += body.length;
    return route.fulfill({ body, contentType: pathname.endsWith('png') ? 'image/png' : 'application/json' });
  });
  for (const name of jobs) {
    await page.goto('https://scene.invalid/');
    await page.addScriptTag({ content: script });
    if (problems.length) throw new Error(problems.join('\n'));
    if (name === jobs[0]) console.log(await page.evaluate(() => scene.device));
    bytes = 0;
    if (shots.includes(name)) {
      const { log, image } = await page.evaluate(i => scene.picture(i), shots.indexOf(name));
      writeFileSync(join(out, name + '.look.jpg'), Buffer.from(image, 'base64'));
      console.log(name, JSON.stringify(log));
    } else {
      const result = await page.evaluate(q => scene.profile(q), name);
      console.log(name, JSON.stringify({ ...result, bytes }));
    }
    if (problems.length) throw new Error(problems.join('\n'));
  }
} finally { await close(); }
