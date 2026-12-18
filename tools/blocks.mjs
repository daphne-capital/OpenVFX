// node tools/blocks.mjs — compare the default blocks at representative ages in all three standard themes.
import { join } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { renderSheet, lookOf } from './render.mjs';
import { EFFECTS, samples } from './stage/blocks.ts';
import { THEMES } from '../themes/index.ts';

const time = [];
const rows = EFFECTS.flatMap((def, i) => THEMES.map(theme => {
  time.push(samples[i][1]);
  return { effect: def.id, theme: theme.id, bg: 'dark', seed: 9, label: `${def.title} / ${theme.id}` };
}));
const out = join(ROOT, '.preview', 'blocks', 'library.png');
await renderSheet(rows, { out, cell: 188, blockSamples: true,
  grid: { time, columns: 6, title: 'Shared blocks     /     neon     toon     pixel                         neon     toon     pixel' } });
console.log(lookOf(out));
