#!/usr/bin/env node
// The prototype proof: runs every check that shows the design works generically, and writes one report.
//   node tools/prove.mjs                     every step (starts headless browsers; takes several minutes)
//   node tools/prove.mjs --list              the steps and what each one proves
//   node tools/prove.mjs --only gate,hosts   some steps
//   node tools/prove.mjs --skip opengames,flash
//   options: --software   pass --software to the browser steps that take it, as a machine with no GPU needs
//            --out <dir>  where the report and the logs go (default .preview/prove)
// Writes report.json, report.md and one log per step. A step whose tool or data is not on this machine (the
// OpenGames checkout, the IRIS analyser) is reported as "not run", never as passed. Rows that a tool cannot
// prove (a fresh agent using the docs, a real game converted) are read from registry/proof/manual.json.
// Exit code 0 when every step that ran passed, 1 when any failed, 2 on a usage error.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { parseArgs } from './render.mjs';

const LAYER_KINDS = ['sprites', 'ribbon', 'trail', 'shape', 'post', 'text', 'light', 'sim'];
const TIMINGS = ['once', 'loop', 'sustained', 'reactive', 'transition'];
/** The rows of the proof, in the order of the plan. Every step belongs to one. */
const ROWS = [
  ['sound', 'The code is sound'],
  ['kinds', 'Every kind of effect'],
  ['styles', 'Every style'],
  ['own-hosts', 'Hosts this project controls'],
  ['other-hosts', 'Hosts this project did not write'],
  ['engines', 'Engines that cannot run the code'],
  ['machines', 'Other browsers and machines'],
  ['safety', 'Safety'],
  ['users', 'Any agent, as a user'],
  ['authors', 'Any agent, as an author'],
  ['game', 'A real game'],
  ['scale', 'Ready to scale'],
];

const node = process.execPath;
const tool = (name, ...args) => ({ cmd: node, args: [join('tools', `${name}.mjs`), ...args] });

/** `needs`: a path that must exist for the step to run. `software`: the tool takes --software. `run`: in-process. */
const STEPS = [
  { id: 'types', row: 'sound', proves: 'The whole tree type-checks under the strict flags.', cmd: node, args: [join('node_modules', 'typescript', 'bin', 'tsc'), '--noEmit', '-p', 'tsconfig.json'] },
  { id: 'tests', row: 'sound', proves: 'Core unit tests, and the gate fails each fixture built to break one rule.', cmd: node, args: ['--test', 'core/**/*.test.ts', 'tools/**/*.test.mjs'] },
  { id: 'registry', row: 'sound', proves: 'The generated registry files match the sources.', ...tool('registry', '--verify') },
  { id: 'kinds', row: 'kinds', proves: 'Verified effects between them use every layer kind and all five timing modes.', run: kinds },
  { id: 'gate', row: 'styles', proves: 'Every effect passes every gate check, under each theme and element.', ...tool('check', '--all', '--verify'), software: true },
  { id: 'reviews', row: 'styles', proves: 'Every effect was approved, as it stands, by someone other than its author.', ...tool('review', 'verify') },
  { id: 'canvas2d', row: 'own-hosts', proves: 'The Canvas 2D bridge draws in the game\'s own coordinates, bends its picture, and delivers signals and feel.', ...tool('bridge-check'), software: true },
  { id: 'three', row: 'own-hosts', proves: 'The three.js renderer draws what the WebGL2 renderer draws.', ...tool('compare3') },
  { id: 'three-scene', row: 'own-hosts', proves: 'In a lit 3D scene effects face the camera, lie on the floor, are hidden by objects in front and are not cut by the floor.', ...tool('compare3', '--3d') },
  { id: 'opengames', row: 'own-hosts', proves: 'The same files run inside the OpenGames engine: its 2D, Canvas 2D and 3D stages.', ...tool('opengames-check'), software: true, needs: process.env.OPENGAMES_DIR ?? join('.local', 'opengames-wt') },
  { id: 'hosts', row: 'other-hosts', proves: 'The same files run in a plain three.js app, a Canvas 2D page, Phaser 4 and 3, PixiJS 8 and a plain web page.', ...tool('hosts-check'), software: true },
  { id: 'sheets', row: 'engines', proves: 'Baked sprite sheets match the live effect and play through Phaser\'s own atlas loader.', ...tool('bake-check'), software: true },
  { id: 'browsers', row: 'machines', proves: 'The same frames in Chrome, Edge, software rendering and Firefox on this machine.', ...tool('browsers-check') },
  { id: 'flash', row: 'safety', proves: 'The flash check gives the WCAG 2.3.1 answer on calibration clips, beside EA\'s IRIS analyser.', ...tool('flash-compare'), needs: join('.local', 'flash', 'clips', 'manifest.json') },
  { id: 'sounds', row: 'safety', proves: 'Every built-in sound is audible, does not clip and ends.', ...tool('sound-check') },
  { id: 'queue', row: 'scale', proves: 'Every queue item is a well-formed, self-contained brief.', ...tool('queue', 'verify') },
  { id: 'site', row: 'scale', proves: 'The gallery and the registry build from static files.', ...tool('site') },
  { id: 'install', row: 'scale', proves: 'A game installs every effect from the built registry and the copies verify.', run: install },
  { id: 'catalog', row: 'sound', proves: 'Every idea in the catalogue is well formed and unique, against schema/domain.schema.json.', ...tool('catalog', 'verify') },
];

function kinds() {
  const index = JSON.parse(readFileSync(join(ROOT, 'registry', 'index.json'), 'utf8'));
  const verified = index.effects.filter((e) => e.verified);
  const layers = new Set(verified.flatMap((e) => e.layers));
  const timings = new Set(verified.map((e) => e.timing));
  const extras = { feel: verified.some((e) => e.feel === true), sound: verified.some((e) => (e.sounds ?? []).length > 0), warp: verified.some((e) => e.warp === true), flash: verified.some((e) => e.flash === true) };
  const missing = [...LAYER_KINDS.filter((k) => !layers.has(k)), ...TIMINGS.filter((t) => !timings.has(t)), ...Object.entries(extras).filter(([, on]) => !on).map(([k]) => k)];
  const text = `${verified.length} verified effect(s). Layer kinds: ${[...layers].sort().join(', ')}. Timing modes: ${[...timings].sort().join(', ')}.`
    + ` Camera feel ${extras.feel ? 'yes' : 'no'}, sound ${extras.sound ? 'yes' : 'no'}, scene warp ${extras.warp ? 'yes' : 'no'}, marked flash ${extras.flash ? 'yes' : 'no'}.`;
  return { ok: missing.length === 0 && verified.length > 0, text: missing.length > 0 ? `${text}\nNot covered: ${missing.join(', ')}.` : text };
}

/** What CI does after building the site: install everything from it into an empty folder, then verify the copies. */
function install(out) {
  const registry = join(ROOT, 'dist', 'site', 'registry');
  if (!existsSync(join(registry, 'index.json'))) return { ok: false, text: 'dist/site/registry/index.json is missing: the site step must run first.' };
  const index = JSON.parse(readFileSync(join(registry, 'index.json'), 'utf8'));
  const to = join(out, 'install');
  const ids = index.effects.map((e) => e.id);
  const add = spawnSync(node, [join('tools', 'vfx.mjs'), 'add', ...ids, '--to', to, '--from', registry, '--host', index.hosts.join(','), '--theme', 'all', '--events', '--elements', '--force'], { cwd: ROOT, encoding: 'utf8' });
  if (add.status !== 0) return { ok: false, text: `add failed:\n${add.stdout}${add.stderr}` };
  const verify = spawnSync(node, [join('tools', 'vfx.mjs'), 'verify', '--to', to], { cwd: ROOT, encoding: 'utf8' });
  return { ok: verify.status === 0, text: `${add.stdout.trim().split('\n').pop()}\n${verify.stdout.trim().split('\n').pop()}${verify.stderr}` };
}

const lastLine = (text) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).pop() ?? '';

function runStep(step, out, software) {
  if (step.needs && !existsSync(resolve(ROOT, step.needs))) return { status: 'not-run', summary: `${step.needs} is not on this machine`, seconds: 0 };
  const began = Date.now();
  let ok;
  let text;
  if (step.run) {
    try {
      ({ ok, text } = step.run(out));
    } catch (e) {
      ok = false;
      text = String(e?.stack ?? e);
    }
  } else {
    const args = software && step.software ? [...step.args, '--software'] : step.args;
    const r = spawnSync(step.cmd, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: 30 * 60 * 1000, env: { ...process.env, FORCE_COLOR: '0' } });
    ok = r.status === 0;
    text = `$ ${[step.cmd === node ? 'node' : step.cmd, ...args].join(' ')}\n${r.stdout ?? ''}${r.stderr ?? ''}${r.error ? `\n${r.error.message}` : ''}\n(exit ${r.status})`;
  }
  writeFileSync(join(out, `${step.id}.log`), text);
  const lines = text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('(exit'));
  return { status: ok ? 'pass' : 'fail', summary: lastLine(lines.join('\n')).slice(0, 200), seconds: Math.round((Date.now() - began) / 100) / 10 };
}

/** Rows no tool can prove: registry/proof/manual.json, a list of { id, row, proves, status, date, evidence }. */
function manualRows() {
  const path = join(ROOT, 'registry', 'proof', 'manual.json');
  if (!existsSync(path)) return [];
  const rows = JSON.parse(readFileSync(path, 'utf8'));
  const known = new Set(ROWS.map(([id]) => id));
  for (const r of rows) {
    if (!known.has(r.row) || !['pass', 'fail', 'partial', 'not-run'].includes(r.status) || !r.id || !r.proves || !r.evidence) {
      throw new Error(`registry/proof/manual.json: entry "${r.id ?? '?'}" needs id, a known row, proves, evidence and a status of pass, fail, partial or not-run.`);
    }
  }
  return rows.map((r) => ({ ...r, manual: true, seconds: 0, summary: r.evidence }));
}

function markdown(report) {
  const mark = { pass: 'pass', fail: 'FAIL', partial: 'partial', 'not-run': 'not run' };
  const L = ['# OpenVFX prototype proof', '', `Run on ${report.date} (${report.software ? 'software rendering' : 'this machine\'s GPU'}), registry revision ${report.revision}.`,
    `${report.counts.pass} passed, ${report.counts.fail} failed, ${report.counts.partial} partial, ${report.counts['not-run']} not run.`, ''];
  for (const [row, title] of ROWS) {
    const steps = report.steps.filter((s) => s.row === row);
    if (steps.length === 0) continue;
    L.push(`## ${title}`, '', '| Step | Result | What it proves | Detail |', '| --- | --- | --- | --- |');
    for (const s of steps) L.push(`| ${s.id}${s.manual ? ' (recorded by hand)' : ''} | ${mark[s.status]} | ${s.proves} | ${String(s.summary).replace(/\|/g, '/')}${s.seconds ? ` (${s.seconds} s)` : ''}${s.date ? ` (${s.date})` : ''} |`);
    L.push('');
  }
  return `${L.join('\n')}\n`;
}

const args = parseArgs(process.argv.slice(2));
if (args.list) {
  for (const s of STEPS) console.log(`${s.id.padEnd(12)} ${s.proves}`);
  process.exit(0);
}
const pick = (v) => (typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : []);
const only = pick(args.only);
const skip = pick(args.skip);
const unknown = [...only, ...skip].filter((id) => !STEPS.some((s) => s.id === id));
if (unknown.length > 0 || args.only === true || args.skip === true) {
  console.error(unknown.length > 0 ? `Unknown step(s): ${unknown.join(', ')}. See --list.` : '--only and --skip take a comma-separated list of steps.');
  process.exit(2);
}
const out = resolve(ROOT, String(args.out ?? join('.preview', 'prove')));
mkdirSync(out, { recursive: true });
const software = args.software === true;
const results = [];
for (const step of STEPS) {
  if ((only.length > 0 && !only.includes(step.id)) || skip.includes(step.id)) continue;
  process.stdout.write(`${step.id.padEnd(12)} `);
  const r = runStep(step, out, software);
  results.push({ id: step.id, row: step.row, proves: step.proves, ...r });
  console.log(`${r.status.padEnd(8)} ${r.seconds ? `${r.seconds} s  ` : ''}${r.summary}`);
}
let manual = [];
try {
  manual = only.length > 0 ? [] : manualRows();
} catch (e) {
  console.error(e.message);
  process.exit(2);
}
for (const m of manual) console.log(`${m.id.padEnd(12)} ${m.status.padEnd(8)} (recorded by hand ${m.date ?? ''}) ${String(m.evidence).slice(0, 140)}`);
const steps = [...results, ...manual];
const counts = { pass: 0, fail: 0, partial: 0, 'not-run': 0 };
for (const s of steps) counts[s.status] += 1;
let revision = '';
try {
  revision = JSON.parse(readFileSync(join(ROOT, 'registry', 'index.json'), 'utf8')).revision;
} catch { /* the registry step reports it */ }
const report = { date: new Date().toISOString().slice(0, 10), software, revision, complete: only.length === 0 && skip.length === 0, counts, steps };
writeFileSync(join(out, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
writeFileSync(join(out, 'report.md'), markdown(report));
console.log(`\n${counts.pass} passed, ${counts.fail} failed, ${counts.partial} partial, ${counts['not-run']} not run. Report: ${join(out, 'report.md')}`);
process.exit(counts.fail > 0 ? 1 : 0);
