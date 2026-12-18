// Headless comparison and synchronized 1280x720 field timings.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';
import { servePaths } from './lib/preview-paths.mjs';
import { ROOT } from './lib/effects.mjs';

const script = await bundle('tools/stage/field-view.ts', { only: [], globalName: 'fieldView' });
const { page, problems, close } = await openPage({ script, software: process.argv.includes('--software') });
try {
  const origin = await servePaths(page);
  const { results, jpeg, motion } = await page.evaluate(url => window.fieldView.render(url), origin);
  if (problems.length) throw new Error(problems.join('\n'));
  const folder = join(ROOT, '.preview', 'P');
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'fields.look.jpg'), Buffer.from(jpeg, 'base64'));
  writeFileSync(join(folder, 'motion.look.jpg'), Buffer.from(motion, 'base64'));
  for (const row of results) console.log(JSON.stringify(row));
  if (results.some(r => r.error || r.calls !== 1 || r.count !== 100000 || !r.lit)) throw new Error('Incomplete draw');
  console.log('.preview/P/fields.look.jpg .preview/P/motion.look.jpg');
} finally { await close(); }
