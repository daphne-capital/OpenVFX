// Run in a disposable tool tree. Import the full gate, not its CLI: the latter writes library records.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { ROOT, fileOfEffect } from './lib/effects.mjs';
import { scanEffect } from './lib/scan.mjs';
import { sourceHashes, GATE_VERSION } from './lib/records.mjs';
import { span } from './lib/behave.mjs';
import { renderSheet, timelineOf } from './render.mjs';

const { effect, profile, original, gate, live } = JSON.parse(readFileSync(0, 'utf8'));
const file = fileOfEffect(effect);
const { findings } = scanEffect(file);
if (findings.length) throw new Error(findings.slice(0, 4).map(f => `${f.line}: ${f.message}`).join('; '));
const def = (await import(pathToFileURL(join(ROOT, file)))).default;
if (def.id !== effect) throw new Error(`Expected ${effect}`);
// Only one source file lives in this tree. Check alias collisions against the entire original tree too.
if (def.aliases?.some(a => live.includes(a))) throw new Error('An alias shadows a live effect');
let pass;
if (gate) {
  const { checkEffects } = await import('./check.mjs');
  const [result] = await checkEffects([effect]);
  if (!result.pass || !result.looked || !result.numbers.signature) {
    throw new Error('Gate failed: ' + result.checks.filter(c => c.level === 'fail').map(c => `${c.id}: ${c.detail}`).join('; '));
  }
  pass = { gate: GATE_VERSION, source: sourceHashes(result.files) };
}
const spec = profile ?? { times: timelineOf({ start: 0, ...span(def) }, 12), extent: def.extent,
  rows: [['neon', 'dark'], ['toon', 'mid'], ['pixel', 'dark'], ['toon', 'light'], ['neon', 'dark', true]] };
// Older profiles recorded only the extent. Recover their centre from the original, never the draft.
spec.center ??= (original ? (await import(pathToFileURL(original))).default : def).center ?? [0, 0];
const rows = spec.rows.map(([theme, bg, reduced = false]) => ({ effect, theme, bg, reduced, extent: spec.extent, center: spec.center, seed: 1 }));
await renderSheet(rows, { times: spec.times, cell: 192, out: join(ROOT, 'sheet.png') });
console.log(JSON.stringify({ profile: spec, pass }));
