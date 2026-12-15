// Offline lookup for the adjacent OpenVFX browser bundle. Plain searches need only Node.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { createLookup } from './quick-lookup.mjs';

function readBundle() {
  const bytes = readFileSync(new URL('./openvfx.all.js', import.meta.url));
  if (createHash('sha256').update(bytes).digest('hex') !== '__OPENVFX_SHA256__') {
    throw new Error('This copy of find.mjs needs the matching openvfx.all.js from the same package.');
  }
  const context = {};
  runInNewContext(bytes.toString('utf8'), context, { filename: 'openvfx.all.js' });
  return context.OpenVFX;
}

const { search, matches, info, label } = createLookup(readBundle, '__OPENVFX_TARGETS__');
export { search };

// Render the local preview only on request. No screenshot files or browser for regular searches.
async function view(path, queries) {
  const url = new URL('./preview.html', import.meta.url);
  if (!existsSync(url)) throw new Error('Install the optional preview with node tools/quick.mjs --preview.');
  if (!/\.png$/i.test(path)) throw new Error('Use --view new-file.png followed by one to eight queries.');
  if (existsSync(path)) throw new Error('That file exists. Choose another PNG name.');
  if (queries.length > 8) throw new Error('A preview sheet can hold up to eight queries.');
  url.searchParams.set('sheet', '1');
  for (const q of queries) url.searchParams.append('q', q);
  const { chromium } = await import('playwright-core').catch(() => {
    throw new Error('Only --view needs playwright-core. You can open vendor/preview.html directly.');
  });
  const launch = process.env.OPENVFX_BROWSER ? { executablePath: process.env.OPENVFX_BROWSER } : { channel: 'chrome' };
  // Use a software GL context for the isolated screenshot on Windows. Some D3D
  // drivers lose their context compiling a shape. This does not affect game rendering.
  const args = ['--disable-background-networking'];
  if (process.platform === 'win32' || process.env.OPENVFX_SOFTWARE === '1') args.push('--use-angle=swiftshader');
  const browser = await chromium.launch({ ...launch, headless: true, args });
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 920, height: 100 } });
    const problems = [];
    page.on('pageerror', err => problems.push(err.message));
    await page.goto(url.href);
    await page.waitForFunction(() => document.documentElement.dataset.status !== 'loading', null, { timeout: 15000 });
    const state = await page.evaluate(() => document.documentElement.dataset.status);
    if (state !== 'ready' || problems.length) throw new Error(problems[0] || 'The preview could not be drawn.');
    const png = await page.screenshot({ fullPage: true });
    writeFileSync(path, png, { flag: 'wx' });
  } finally { await browser.close(); }
}

async function main(args) {
  if (!args.length || args.includes('--help')) {
    console.log('node find.mjs rain heal "hit spark"\nnode find.mjs explosion.blast\nnode find.mjs --code "blue electric dash"');
    if (existsSync(new URL('./preview.html', import.meta.url))) console.log('node find.mjs --code --view looks.png "blue dash" rain');
    return;
  }
  const code = args[0] === '--code';
  if (code) args.shift();
  let file;
  if (args[0] === '--view') {
    args.shift();
    file = args.shift();
    if (!file || !args.length) throw new Error('Use --view new-file.png followed by one to eight queries.');
  }
  if (!args.length) throw new Error('Add one or more search terms after --code.');
  for (const query of args) {
    const found = matches(query, code || file ? 1 : 3);
    if (code || file) console.log(found[0]?.code ?? '// No match. Try a shorter word or a category.');
    else if (!found.length) console.log(`${query}  No match. Try a shorter word or a category.`);
    else if (found[0].e.id === query.trim().toLowerCase()) console.log(info(found[0]));
    else for (const { e } of found) console.log(label(e) + '  ' + e.title);
  }
  if (file) await view(file, args);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
