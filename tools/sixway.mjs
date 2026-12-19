// Headless side-by-side of the legacy and six-way response on both GPU backends.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { bundle } from './lib/bundle.mjs';
import { openPage } from './lib/browser.mjs';

export async function compareSheets(software = false) {
  const script = await bundle('tools/stage/sixway.ts', { only: [], globalName: 'demo' });
  const { page, problems, warnings, close } = await openPage({ script, software });
  try {
    // Serve only these local files, never a network dependency.
    await page.route('https://sheets.invalid/**', route => {
      const name = new URL(route.request().url()).pathname.slice(1);
      if (!/^rolling-smoke\.(?:json|(?:six\.)?png)$/.test(name)) return route.abort();
      return route.fulfill({ path: resolve('sheets', name), headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    const { renderer, stats, image } = await page.evaluate(() => demo.sample('https://sheets.invalid'));
    if (problems.length || warnings.length) throw new Error([...problems, ...warnings].join('\n'));
    return { renderer, stats, image };
  } finally { await close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { renderer, stats, image } = await compareSheets(process.argv.includes('--software'));
  mkdirSync('.preview/S', { recursive: true });
  writeFileSync('.preview/S/sixway.look.jpg', Buffer.from(image, 'base64'));
  console.log('.preview/S/sixway.look.jpg', renderer, JSON.stringify(stats));
}
