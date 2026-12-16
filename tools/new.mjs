#!/usr/bin/env node
// Start a new effect file that already loads and renders, so the first thing an author does is look at it.
//   node tools/new.mjs <category.name> [--timing once|loop|sustained|reactive|transition] [--title "Plain name"] [--kind <kind>]
// When queue/<category>/<name>.json exists, the title, timing, events, source and kind come from it.
// The file is full of the word REPLACE: the gate fails until every one is replaced with real content.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CATEGORIES } from '../core/define.ts';
import { ROOT, fileOfEffect } from './lib/effects.mjs';
import { readKinds } from './lib/kinds.mjs';
import { parseArgs } from './render.mjs';

const TIMINGS = ['once', 'loop', 'sustained', 'reactive', 'transition'];
const q = (text) => `'${String(text).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** A small working body for each timing mode: layered, on the rules, and meant to be thrown away. */
const BODIES = {
  once: {
    imports: "import { defineEffect, ease, fall, ramp } from '../../core/index.ts';\nimport { ring } from '../../shapes/basic.ts';",
    meta: 'duration: 0.5,\n  extent: 1.6,',
    body: `    const k = Math.sqrt(fx.intensity);
    // REPLACE this body. Layer it in time: a pop, a shock, debris, a linger, each starting a little later.
    fx.shape(ring, {
      dur: 0.26, size: 1.4 * k, color: 'primary', color2: 'core', alpha: fall(0.2, ease.out), glow: 0.8,
      p: { radius: ramp(0.18, 0.92, ease.outCubic), width: ramp(0.16, 0.02, ease.out) },
    });
    fx.sprites({
      sprite: 'spark', count: fx.p.amount * fx.intensity, life: [0.18, 0.4], speed: [4, 10], drag: 5,
      size: [0.05, 0.09], aspect: [2.5, 5], sizeOver: fall(0.3), color: ['core', 'primary', 'secondary'], glow: 1,
    });
    fx.feel({ shake: 0.12 });
    fx.sound('hit');`,
  },
  loop: {
    imports: "import { defineEffect, fade } from '../../core/index.ts';",
    meta: 'duration: 2,\n  release: 0.5,\n  extent: 1.6,',
    body: `    // REPLACE this body. Every layer repeats each period; the longest particle life must divide the period.
    fx.sprites({
      sprite: 'mote', rate: fx.p.amount * fx.intensity, life: [0.5, 1], from: { shape: 'disc', r: 1 }, dir: Math.PI / 2,
      spread: 0.4, speed: [0.4, 1], size: [0.06, 0.11], alphaOver: fade(0.15, 0.4), color: ['core', 'primary'], glow: 1,
    });
    fx.sound('rain', { loop: true, volume: 0.5 });`,
  },
  sustained: {
    imports: "import { defineEffect, ease, fade, fall, ramp } from '../../core/index.ts';\nimport { ring } from '../../shapes/basic.ts';",
    meta: 'duration: 2,\n  release: 0.4,\n  extent: 1.6,',
    body: `    // REPLACE this body. Three parts: an opening (loop: false), the held state, and an ending (when: 'stop').
    fx.shape(ring, {
      loop: false, dur: 0.3, size: 1.4, color: 'primary', color2: 'core', alpha: fall(0.2, ease.out), glow: 0.8,
      p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.14, 0.03) },
    });
    fx.sprites({
      sprite: 'mote', rate: fx.p.amount * fx.intensity, life: [0.5, 1], from: { shape: 'ring', r: 1 }, speed: 0,
      orbit: [1.5, 2.5], size: [0.06, 0.1], alphaOver: fade(0.15, 0.4), color: ['core', 'primary'], glow: 1,
    });
    fx.shape(ring, {
      when: 'stop', dur: 0.3, size: 1.4, color: 'primary', color2: 'core', alpha: fall(0.1, ease.out), glow: 0.8,
      p: { radius: ramp(0.9, 0.3, ease.inOut), width: 0.05 },
    });
    fx.sound('shield');
    fx.sound('pop', { when: 'stop', volume: 0.6 });`,
  },
  transition: {
    imports: "import { defineEffect, keys } from '../../core/index.ts';\nimport { cover } from '../../shapes/screen.ts';",
    meta: 'duration: 1.2,\n  extent: 4,',
    body: `    // REPLACE this body. The screen must be fully covered at the 'covered' signal: the game swaps scenes there.
    fx.post(cover, { color: 'ink', alpha: keys([0, 0], [0.4, 1], [0.4 + 0.2 * fx.p.amount, 1], [1, 0]) });
    fx.signal('covered', fx.duration * 0.5);
    fx.sound('sweep');`,
  },
};
BODIES.reactive = BODIES.sustained;

const AMOUNT = {
  once: "amount: { default: 12, min: 4, max: 32, about: 'REPLACE: how many sparks fly off.' },",
  loop: "amount: { default: 14, min: 4, max: 40, about: 'REPLACE: particles per second.' },",
  sustained: "amount: { default: 10, min: 2, max: 30, about: 'REPLACE: particles per second around the rim.' },",
  reactive: "amount: { default: 10, min: 2, max: 30, about: 'REPLACE: particles per second around the rim.' },",
  transition: "amount: { default: 1, min: 0.2, max: 2, about: 'REPLACE: how long the screen stays covered.' },",
};

/**
 * The keyword fields: the kind it draws (given, or a placeholder the gate fails on until it is chosen) and its object
 * parts, which the author fills in once the layers are named.
 */
function keywordLines(kind) {
  const chosen = typeof kind === 'string' && kind !== '';
  return [
    chosen ? `kind: ${q(kind)},` : "kind: 'glow', // REPLACE: the visual kind it draws, one of kinds/<kind>.json (kinds/README.md)",
    "objects: [], // REPLACE: the parts that draw the thing the effect happens to (a lantern, a table), never its own glow, sparks or smoke; [] when none",
  ].join('\n  ');
}

export function scaffold({ id, title, timing, events, source, kind }) {
  const [category] = id.split('.');
  const b = BODIES[timing];
  return `${b.imports}

export default defineEffect({
  id: ${q(id)},
  title: ${q(title)},
  category: ${q(category)},
  use: 'REPLACE: one sentence saying when a game needs this effect and where to place it.',
  find: {
    en: ['REPLACE', 'what people', 'would type'],
    zh: ['REPLACE', '中文搜索词'],
  },
  events: [${events.map(q).join(', ')}],
  timing: ${q(timing)},
  ${b.meta}
  ${keywordLines(kind)}
  params: {
    ${AMOUNT[timing]}
  },${source ? `\n  source: ${q(source)},` : ''}
  build(fx) {
${b.body}
  },
});
`;
}

if (import.meta.filename === process.argv[1]) {
  const args = parseArgs(process.argv.slice(2));
  const id = args._[0];
  const usage = 'Usage: node tools/new.mjs <category.name> [--timing once|loop|sustained|reactive|transition] [--title "Plain name"] [--kind <kind>]';
  if (!id || !/^[a-z]+\.[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
    console.error(usage);
    process.exit(2);
  }
  const [category, name] = id.split('.');
  if (!CATEGORIES.includes(category)) {
    console.error(`"${category}" is not a category. Categories: ${CATEGORIES.join(', ')}`);
    process.exit(2);
  }
  const file = fileOfEffect(id);
  if (existsSync(join(ROOT, file))) {
    console.error(`${file} already exists.`);
    process.exit(1);
  }
  let item = {};
  try {
    item = JSON.parse(readFileSync(join(ROOT, 'queue', category, `${name}.json`), 'utf8'));
  } catch {
    item = {};
  }
  const timing = typeof args.timing === 'string' ? args.timing : item.timing ?? 'once';
  if (!TIMINGS.includes(timing)) {
    console.error(usage);
    process.exit(2);
  }
  const title = typeof args.title === 'string' ? args.title : item.title ?? name.split('-').map((w, i) => (i === 0 ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
  const kind = typeof args.kind === 'string' ? args.kind : typeof item.kind === 'string' ? item.kind : undefined;
  const kinds = readKinds();
  if (kind !== undefined && !kinds.has(kind)) {
    console.error(`"${kind}" is not a kind. Kinds: ${[...kinds.keys()].join(', ')}`);
    process.exit(2);
  }
  mkdirSync(dirname(join(ROOT, file)), { recursive: true });
  writeFileSync(join(ROOT, file), scaffold({ id, title, timing, events: item.events ?? [], source: item.source, kind }));
  console.log(`Wrote ${file}`);
  if (item.brief) console.log(`\nThe brief:\n${item.brief}`);
  console.log(`\nNext:\n  node tools/render.mjs ${id} --matrix     look at the sheet, fix the worst thing, repeat\n  node tools/check.mjs ${id}               the gate\nThe guide is docs/AUTHORING.md.`);
}
