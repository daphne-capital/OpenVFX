#!/usr/bin/env node
// Render several effects into one sheet, one row each, for a quick look across the library.
//   node tools/look.mjs slash.arc pickup.coin --theme toon --bg mid --frames 10 --cell 150 --out .preview/look.png
import { join } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { lookOf, parseArgs, renderSheet } from './render.mjs';

const args = parseArgs(process.argv.slice(2));
const variants = args._.map((effect) => ({
  effect, theme: args.theme ?? 'neon', element: args.element, bg: args.bg ?? 'dark', seed: Number(args.seed ?? 1), reduced: args.reduced === true,
}));
const out = args.out ?? join(ROOT, '.preview', 'look.png');
const file = await renderSheet(variants, { frames: Number(args.frames ?? 10), cell: Number(args.cell ?? 150), software: args.software === true, out });
console.log(file);
console.log(lookOf(file));
