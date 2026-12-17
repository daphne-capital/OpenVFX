#!/usr/bin/env node
// Tags records: what kind of effect each one is, which of its parts draw the thing it happens to (its objects), and
// what is left with them off. One file per effect, registry/tags/<id>.json. No browser.
//   node tools/tags.mjs evidence <id>... [--json]         one line of draw evidence per part, and same-shape groups
//   node tools/tags.mjs bare <id> [--objects a,b]          the effect played with its objects off: what is left
//   node tools/tags.mjs check [<id>...] [--json]           every tags record (or those named) against the effect now;
//                                                          exit 1 on a record that is wrong, missing or stale
//   node tools/tags.mjs seed --from <answers.json> [--by text:<model>] [--only a,b] [--force] [--write]
//                                                          records from judged answers, rules applied by code; prints
//                                                          the totals, writes only with --write
//   node tools/tags.mjs show <id>                          the record and the evidence it was judged on
//   node tools/tags.mjs themes <id> --neon y|c|n --toon y|c|n --pixel y|c|n --by critic:<name>
//                                                          a reviewer's grades: how well the effect reads per theme
//   node tools/tags.mjs controls --audit <tags.json> --answers <verdicts.json> [--work <dir>]
//                                                          the tag job's planted controls, from a strong judge's check
//                                                          of earlier tags, written to <work>/swarm/controls/tag.json
// Options: --root <library root> (default: this checkout).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  ROOT, MATTER_LAYERS, bareCheck, effectFile, fileHash, splitKind, workDir, effectIds, loadDef, makeRecord, partEvidence, readJsonOr, recordProblems, recordState, recordText, tagsFile,
} from './lib/evidence.mjs';
import { drawnParts, readRoles, rolesFile } from './lib/role-record.mjs';

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(n); return i === -1 ? d : args[i + 1]; };
const has = (n) => args.includes(n);
const root = resolve(flag('--root', ROOT));
const VALUED = new Set(['--root', '--objects', '--from', '--by', '--only', '--at', '--work', '--neon', '--toon', '--pixel', '--audit', '--answers']);
const plain = args.slice(1).filter((a, i, all) => !a.startsWith('--') && !VALUED.has(all[i - 1]));
const cmd = args[0];
const usage = () => { console.error('usage: node tools/tags.mjs evidence|bare|check|seed|show|themes|controls ... (see the header of tools/tags.mjs)'); process.exit(2); };

async function evidence() {
  if (!plain.length) usage();
  const all = [];
  for (const id of plain) {
    const ev = await partEvidence(id, { root });
    all.push(ev);
    if (has('--json')) continue;
    console.log(`${id}${ev.errors.length ? `  ERRORS ${ev.errors.join('; ')}` : ''}`);
    for (const [name, p] of Object.entries(ev.parts)) console.log(`  ${name} = ${p.line}`);
    for (const g of ev.sameShape) console.log(`  same shape ${g.by}: ${g.parts.join(', ')}`);
    for (const g of ev.sameSprite) console.log(`  same sprite ${g.by}: ${g.parts.join(', ')}`);
  }
  if (has('--json')) console.log(JSON.stringify(all, null, 1));
}

async function bare() {
  const id = plain[0];
  if (!id) usage();
  const objects = flag('--objects', null)?.split(',').filter(Boolean) ?? readJsonOr(join(root, tagsFile(id)))?.objects ?? [];
  const r = await bareCheck(await loadDef(id, root), objects, { root });
  console.log(`${id} objects off: ${objects.join(', ') || '(none)'}`);
  if (r.share) console.log(`  left: weight ${r.share.weight}, items ${r.share.items}, particles ${r.share.marks}, ribbon ${r.share.verts}; drawing ${r.samplesDrawing.off}/${r.samplesDrawing.base} samples; changed ${r.samplesChanged}`);
  console.log(`  flags: ${r.flags.join(', ') || '-'}`);
}

async function check() {
  const ids = plain.length ? plain : effectIds(root);
  const states = { ok: 0, flagged: 0, stale: 0, missing: 0 };
  const bad = [];
  for (const id of ids) {
    const state = recordState(id, root);
    states[state] += 1;
    if (state === 'missing' && !existsSync(join(root, rolesFile(id)))) { bad.push({ id, problems: ['no tags record'] }); continue; }
    const rec = readJsonOr(join(root, tagsFile(id)));
    const ev = await partEvidence(id, { root });
    const problems = state === 'missing' ? ['no tags record'] : recordProblems(rec, { root, parts: Object.keys(ev.parts) });
    if (rec && rec.id !== id) problems.push(`record id ${rec.id} is not ${id}`);
    const roles = readRoles(root, effectFile(id), { parts: drawnParts(ev) });
    if (!roles.missing) problems.push(...[...ev.errors, ...roles.problems].map((p) => `roles: ${p}`));
    if (problems.length) bad.push({ id, problems });
  }
  if (has('--json')) console.log(JSON.stringify({ states, bad }, null, 1));
  else {
    for (const b of bad.slice(0, 40)) console.log(`${b.id}: ${b.problems.join('; ')}`);
    if (bad.length > 40) console.log(`... and ${bad.length - 40} more`);
    console.log(`${ids.length} effects: ok ${states.ok}, flagged ${states.flagged}, stale ${states.stale}, missing ${states.missing}; ${bad.length} with problems`);
  }
  process.exit(bad.length ? 1 : 0);
}

async function seed() {
  const from = flag('--from', null);
  if (!from) usage();
  const by = flag('--by', 'text:haiku');
  const at = flag('--at', new Date().toISOString());
  const only = flag('--only', null) ? new Set(flag('--only', '').split(',')) : null;
  const answers = JSON.parse(readFileSync(resolve(from), 'utf8')).filter((a) => !only || only.has(a.id));
  const live = new Set(effectIds(root));
  const t = { records: 0, skipped: 0, notAnEffect: 0, withObjects: 0, objects: 0, bare: { y: 0, c: 0, n: 0 }, flagged: 0, fixed: 0, flags: {}, fixes: {}, catsC: 0, other: 0 };
  const T0 = performance.now();
  if (has('--write')) mkdirSync(join(root, 'registry', 'tags'), { recursive: true });
  for (const a of answers) {
    if (!live.has(a.id)) { t.notAnEffect += 1; continue; }
    const path = join(root, tagsFile(a.id));
    if (existsSync(path) && !has('--force')) { t.skipped += 1; continue; }
    const { record } = await makeRecord(a, { root, by, at, prev: null });
    t.records += 1;
    if (record.objects.length) t.withObjects += 1;
    t.objects += record.objects.length;
    t.bare[record.bare] += 1;
    if (record.flags.length) t.flagged += 1;
    if (record.fixes?.length) t.fixed += 1;
    if (record.cats.c.length) t.catsC += 1;
    if (record.kind === 'other') t.other += 1;
    for (const f of record.flags) { const k = f.split(':')[0]; t.flags[k] = (t.flags[k] ?? 0) + 1; }
    for (const f of record.fixes ?? []) { const k = f.split(':')[0].replace(/ \S+$/, '').replace(/^bare .*/, 'bare changed'); t.fixes[k] = (t.fixes[k] ?? 0) + 1; }
    if (has('--write')) writeFileSync(path, recordText(record));
  }
  console.log(`${answers.length} answers: ${t.records} records ${has('--write') ? 'written' : '(dry run, nothing written)'}, ${t.skipped} skipped (record exists), ${t.notAnEffect} not an effect here`);
  console.log(`objects: ${t.objects} in ${t.withObjects} effects; bare y ${t.bare.y}, c ${t.bare.c}, n ${t.bare.n}; kind other ${t.other}; second category ${t.catsC}`);
  console.log(`fixed by code: ${t.fixed} records ${JSON.stringify(t.fixes)}`);
  console.log(`flagged: ${t.flagged} records ${JSON.stringify(t.flags)}; ${((performance.now() - T0) / 1000).toFixed(1)} s`);
}

async function show() {
  const id = plain[0];
  if (!id) usage();
  const rec = readJsonOr(join(root, tagsFile(id)));
  console.log(rec ? JSON.stringify(rec, null, 1) : `${id}: no tags record`);
  console.log(`state: ${recordState(id, root)}`);
  const ev = await partEvidence(id, { root });
  for (const [name, p] of Object.entries(ev.parts)) console.log(`  ${rec?.objects?.includes(name) ? '*' : ' '} ${name} = ${p.line}`);
  for (const g of ev.sameShape) console.log(`    same shape ${g.by}: ${g.parts.join(', ')}`);
}

async function themes() {
  const id = plain[0];
  const by = flag('--by', '');
  const g = { neon: flag('--neon'), toon: flag('--toon'), pixel: flag('--pixel') };
  if (!id || !/^[a-z]+:\S+$/.test(by) || Object.values(g).some((v) => !['y', 'c', 'n'].includes(v))) usage();
  const path = join(root, tagsFile(id));
  const rec = readJsonOr(path);
  if (!rec) { console.error(`${id}: no tags record`); process.exit(1); }
  if (rec.src?.[effectFile(id)] !== fileHash(root, effectFile(id))) console.log(`${id}: note: the tags record is stale (the file changed since it was tagged)`);
  const next = { ...rec, themes: g, themesBy: by };
  writeFileSync(path, recordText(next));
  console.log(`${id}: themes neon ${g.neon}, toon ${g.toon}, pixel ${g.pixel} by ${by}`);
}

async function controls() {
  const audit = JSON.parse(readFileSync(resolve(flag('--audit', '')), 'utf8'));
  const answers = JSON.parse(readFileSync(resolve(flag('--answers', '')), 'utf8'));
  const work = workDir(args, root);
  if (!work) { console.error('no work folder: --work, OPENVFX_WORK or git config openvfx.work'); process.exit(2); }
  const byN = new Map(audit.map((r) => [r.n, r]));
  const items = {};
  let dropped = 0;
  for (const a of answers) {
    const t = byN.get(a.n);
    if (!t || !existsSync(join(root, effectFile(t.id)))) continue;
    const kind = splitKind(a.kind_ok ? t.kind : a.kind_fix ?? t.kind).kind;
    let objects = a.objects_ok ? t.objects : a.objects_fix ?? t.objects;
    // The hard rule holds for controls too: a sprite, sim or trail part is never an object.
    const ev = await partEvidence(t.id, { root });
    const before = objects.length;
    objects = objects.filter((o) => ev.parts[o] && !ev.parts[o].kind.every((k) => MATTER_LAYERS.has(k)));
    dropped += before - objects.length;
    items[t.id] = { kind, kind2: t.kind2 ? splitKind(t.kind2).kind : null, objects };
  }
  const dir = join(work, 'swarm', 'controls');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'tag.json'), `${JSON.stringify({ v: 1, items }, null, 1)}\n`);
  console.log(`${Object.keys(items).length} controls written to ${join(dir, 'tag.json')} (${dropped} matter parts dropped from answers)`);
}

const run = { evidence, bare, check, seed, show, themes, controls }[cmd];
if (!run) usage();
await run();
