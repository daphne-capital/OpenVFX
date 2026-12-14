#!/usr/bin/env node
// Contact sheets of the endless styles and elements (core/mix.ts), rendered headlessly, so they can be looked at.
//   node tools/permute.mjs                     every sheet
//   node tools/permute.mjs mix themes          some of them: mix, themes, elements, looks
//   options: --from 1 --count 10   the seeds the themes, elements and looks sheets show
//            --cell 128            pixels per cell      --software   software rendering
//            --effects a,b         the effects the mix strips show (default: four that use different roles)
//   node tools/permute.mjs compare --effects shield.bubble --styles 40,12 [--vary 40:0.84]
//                                  one effect over time: the three built-in themes, then each generated style named, on
//                                  dark and light, with `vary` (seed:amount) if given
// Sheets go to .preview/permute/<name>.png. Each is listed with the cells that measured weakest: least seen over
// their background, most blown out to white, least vivid. The measure only points; the picture decides.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, effectFiles } from './lib/effects.mjs';
import { parseArgs } from './render.mjs';

const SHEETS = ['mix', 'themes', 'elements', 'looks', 'compare'];
{
  // Help, and a sheet name that is not one, are answered before anything is loaded or drawn.
  const early = parseArgs(process.argv.slice(2));
  const unknown = early._.filter((name) => !SHEETS.includes(name));
  if (early.help === true || early.h === true || unknown.length > 0) {
    const usage = readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1).filter((line, i, all) => all.slice(0, i + 1).every((l) => l.startsWith('//')));
    if (unknown.length > 0) console.error(`No sheet is called "${unknown.join('", "')}". The sheets are: ${SHEETS.join(', ')}.\n`);
    (unknown.length > 0 ? console.error : console.log)(usage.map((line) => line.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(unknown.length > 0 ? 2 : 0);
  }
}

const { EFFECTS } = await import('../effects/index.ts');
const { THEMES } = await import('../themes/index.ts');
const { ELEMENTS } = await import('../elements/index.ts');
const mix = await import('../core/mix.ts');

const args = parseArgs(process.argv.slice(2));
const wanted = args._.length > 0 ? args._ : ['mix', 'themes', 'elements', 'looks'];
if (args.styles === true || args.vary === true || args.effects === true) {
  console.error('--styles, --vary and --effects each need a value, for example --styles 40,12 --vary 40:0.84 --effects shield.bubble.');
  process.exit(2);
}
const from = Number(args.from ?? 1);
const count = Number(args.count ?? 10);
const cell = Number(args.cell ?? 128);
const OUT = join(ROOT, '.preview', 'permute');
const byId = new Map(EFFECTS.map((e) => [e.id, e]));
const cyclic = (def) => def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';

/** Moments that show an effect well: two points of its run (a cyclic effect before it is stopped). */
function moments(def) {
  if (cyclic(def)) {
    const stopAt = Math.max(def.duration * 2, 1.2);
    return [stopAt * 0.45, stopAt * 0.8];
  }
  // A shot is a dot until it has flown a while.
  if (def.id === 'projectile.bolt') return [def.duration * 0.4, def.duration * 0.62];
  return [def.duration * 0.15, def.duration * 0.38];
}
const round = (n, k = 2) => Number(n.toFixed(k));
/** A theme's way of drawing, in a few characters. */
const drawn = (t) => `e${round(t.edge)} o${round(t.outline)} g${round(t.glow)} fps${t.fps} px${t.pixel} ch${round(t.chunk)} so${round(t.solid ?? 0)} [${Object.values(t.sprites).join(' ')}]`;
const short = (id) => id.split('.')[1] ?? id;

function mixSheets() {
  const pick = typeof args.effects === 'string' ? args.effects.split(',') : ['explosion.blast', 'impact.hit-spark', 'heal.aura', 'pickup.coin'];
  const sheets = [];
  for (let i = 0; i < THEMES.length; i += 1) {
    for (let j = i + 1; j < THEMES.length; j += 1) {
      const a = THEMES[i];
      const b = THEMES[j];
      const rows = [];
      for (const id of pick) {
        const def = byId.get(id);
        if (!def) throw new Error(`No effect ${id}`);
        for (const bg of ['dark', 'light']) {
          const cells = [];
          for (const t of [0, 0.25, 0.5, 0.75, 1]) {
            const theme = mix.mixThemes(a, b, t);
            for (const [k, at] of moments(def).entries()) cells.push({ effect: id, theme, element: null, bg, t: at, note: k === 0 ? `t=${t}` : '' });
          }
          rows.push({ label: `${id}  ${a.id} -> ${b.id} at t = 0, 0.25, 0.5, 0.75, 1 (two moments each)  bg=${bg}`, cells });
        }
      }
      sheets.push({ name: `mix-${a.id}~${b.id}`, rows, notes: [0.25, 0.5, 0.75].map((t) => `${t}: ${drawn(mix.mixThemes(a, b, t))}`) });
    }
  }
  return sheets;
}

function themeSheets() {
  const sheets = [];
  for (const bg of ['dark', 'light']) {
    const rows = [];
    const notes = [];
    for (let s = from; s < from + count; s += 1) {
      const theme = mix.themeFrom(s, THEMES);
      rows.push({
        label: `${theme.id}  ${theme.title}  ${drawn(theme)}`,
        cells: EFFECTS.map((def, k) => ({ effect: def.id, theme, element: null, bg, t: moments(def)[k % 2 === 0 ? 0 : 1], seed: s, note: k === 0 ? theme.id : '' })),
      });
      notes.push(`${theme.id} ${theme.title}: ${JSON.stringify(theme.roles)}`);
    }
    sheets.push({ name: `themes-${from}-${from + count - 1}-${bg}`, rows, notes: bg === 'dark' ? notes : [] });
  }
  return sheets;
}

function elementSheets() {
  const elemental = EFFECTS.filter((e) => e.elemental === true);
  const [fire, ice, lightning] = ELEMENTS;
  const list = [];
  for (let s = from; s < from + count; s += 1) list.push(mix.elementFrom(s));
  list.push(mix.mixElements(fire, ice, 0.5), mix.mixElements(ice, lightning, 0.5), mix.mixElements(fire, lightning, 0.35));
  list.push(mix.makeElement({ color: '#7cff6b', lift: 0.4 }), mix.makeElement({ colors: ['#b04cff', '#3a0066'], jitter: 0.5 }));
  const sheets = [];
  for (const bg of ['dark', 'light']) {
    const rows = list.map((element, i) => {
      const theme = THEMES[i % THEMES.length];
      const cells = [];
      for (const def of elemental) {
        const [m0, m1] = moments(def);
        cells.push({ effect: def.id, theme, element, bg, t: m0, seed: i + 1, note: cells.length === 0 ? element.id : '' });
        if (cells.length < 12) cells.push({ effect: def.id, theme, element, bg, t: m1, seed: i + 1 });
      }
      return { label: `${element.id}  ${element.title}  lift ${round(element.lift)} jitter ${round(element.jitter)}  in ${theme.id}  ${JSON.stringify(element.sprites ?? {})}`, cells: cells.slice(0, 12) };
    });
    sheets.push({ name: `elements-${from}-${from + count - 1}-${bg}`, rows, notes: bg === 'dark' ? list.map((e) => `${e.id} ${e.title}: ${JSON.stringify(e.roles)}`) : [] });
  }
  return sheets;
}

/** One effect over time in the built-in themes and in generated styles, to tell the style apart from the effect. */
function compareSheets() {
  const ids = typeof args.effects === 'string' ? args.effects.split(',') : ['shield.bubble'];
  const styles = typeof args.styles === 'string' ? args.styles.split(',').map(Number) : [1];
  const [vs, va] = typeof args.vary === 'string' ? args.vary.split(':').map(Number) : [];
  const style = Number.isFinite(vs) ? { vary: { seed: vs, amount: Number.isFinite(va) ? va : 0.5 } } : undefined;
  const rows = [];
  for (const id of ids) {
    const def = byId.get(id);
    if (!def) throw new Error(`No effect ${id}`);
    const run = cyclic(def) ? Math.max(def.duration * 2, 1.2) : def.duration;
    const times = Array.from({ length: 8 }, (_, i) => 0.02 + (run * 0.96 * i) / 7);
    for (const theme of [...THEMES, ...styles.map((s) => mix.themeFrom(s, THEMES))]) {
      for (const bg of ['dark', 'light']) {
        rows.push({ label: `${id}  ${theme.id} (${theme.title})  bg=${bg}${style ? `  vary ${JSON.stringify(style.vary)}` : ''}`, cells: times.map((t) => ({ effect: id, theme, element: null, bg, t, style, note: t.toFixed(2) })) });
      }
    }
  }
  return [{ name: `compare-${ids.join('+')}-${styles.join('+')}${style ? `-vary${vs}` : ''}`, rows, notes: [] }];
}

function lookSheets() {
  const lib = { effects: EFFECTS, themes: THEMES, elements: ELEMENTS };
  const rows = [];
  const notes = [];
  for (let s = from; s < from + count * 2; s += 2) {
    const cells = [];
    const parts = [];
    for (const seed of [s, s + 1]) {
      const look = mix.permute(lib, seed);
      const def = look.effect;
      for (const bg of ['dark', 'light']) {
        for (const at of moments(def)) cells.push({ effect: def.id, theme: look.theme, element: look.element, bg, t: at, seed, style: look.style, note: cells.length % 4 === 0 ? `#${seed}` : '' });
      }
      parts.push(`#${seed} ${short(def.id)} ${look.theme.id}${look.element ? ` ${look.element.id}` : ''} ${JSON.stringify(look.style.variant ?? [])} vary ${look.style.vary.amount}`);
      notes.push(`#${seed} ${def.id} | ${look.theme.id} (${look.theme.title}) | ${look.element ? `${look.element.id} (${look.element.title})` : 'no element'} | ${JSON.stringify(look.style)}`);
    }
    rows.push({ label: parts.join('  |  '), cells });
  }
  return [{ name: `looks-${from}-${from + count * 2 - 1}`, rows, notes }];
}

const makers = { mix: mixSheets, themes: themeSheets, elements: elementSheets, looks: lookSheets, compare: compareSheets };
const sheets = [];
for (const name of wanted) {
  const make = makers[name];
  if (!make) {
    console.error(`No sheet "${name}". Sheets: ${Object.keys(makers).join(', ')}.`);
    process.exit(2);
  }
  sheets.push(...make());
}

const { bundle } = await import('./lib/bundle.mjs');
const { openPage } = await import('./lib/browser.mjs');
// `only` keeps the bundle to the effect files that exist now, and leaves effects/index.ts alone.
const script = await bundle('tools/stage/permute-stage.ts', { only: effectFiles() });
const { page, problems, close } = await openPage({ script, software: args.software === true });
mkdirSync(OUT, { recursive: true });
try {
  for (const s of sheets) {
    const { url, stats } = await page.evaluate(([spec]) => window.__permute.sheet(spec), [{ cell, rows: s.rows }]);
    const file = join(OUT, `${s.name}.png`);
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    console.log(file);
    for (const line of s.notes) console.log(`  ${line}`);
    const where = (c) => `row ${c.row + 1} col ${c.col + 1} (${short(s.rows[c.row].cells[c.col].effect)})`;
    const by = (key, dir) => [...stats].sort((x, y) => dir * (x[key] - y[key])).slice(0, 3).map((c) => `${where(c)} ${key}=${c[key]}`).join('; ');
    console.log(`  least seen: ${by('seen', 1)}`);
    console.log(`  most white: ${by('white', -1)}`);
    console.log(`  least vivid: ${by('vivid', 1)}`);
  }
  if (problems.length > 0) console.log(`Browser reported problems:\n${problems.join('\n')}`);
} finally {
  await close();
}
