// The link-judging job types (judge, look, audit, assign): plan, controls, accept and collect on a fixture library.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { makeRoot } from '../../fixtures/links/root.mjs';
import { compile } from '../../presets.mjs';
import { measure, gapsOf } from '../../coverage.mjs';
import { makeState } from '../state.mjs';
import { readControls } from '../../lib/judging.mjs';
import judge from './judge.mjs';
import look from './look.mjs';
import audit from './audit.mjs';
import assign from './assign.mjs';

async function setup() {
  delete process.env.OPENVFX_COMPILED;
  const root = makeRoot();
  await compile({ root, workers: 1 });
  writeFileSync(join(root, 'registry', 'compiled', 'gaps.json'), JSON.stringify(gapsOf(await measure(root))));
  const state = mkdtempSync(join(tmpdir(), 'openvfx-links-state-'));
  const paths = makeState(state);
  const ctx = { root, state, paths, known: () => new Set() };
  return { root, ctx };
}
const write = (root, files) => { for (const f of files) { mkdirSync(dirname(join(root, f.path)), { recursive: true }); writeFileSync(join(root, f.path), f.text ?? JSON.stringify(f.json)); } };
const answer = (job, g = () => 'n') => ({ model: 'haiku', links: job.in.links.map((l) => ({ i: l.i, g: g(l), ...(g(l) === 'c' ? { r: 'wrong timing' } : {}) })) });

test('judge: 40 links a job, 4 planted controls, a mismatched control graded y is rejected', async () => {
  const { root, ctx } = await setup();
  const jobs = await judge.plan(ctx);
  assert.ok(jobs.length >= 2);
  const job = jobs[0];
  assert.equal(job.in.links.length, 40);
  assert.ok(Object.keys(job.in.effects).length > 0);
  assert.ok(job.in.links.every((l) => typeof l.text === 'string' && l.text.length > 3));
  const ctl = readControls(ctx, 'judge', job.id);
  assert.equal(Object.keys(ctl).length, 4);
  assert.ok(!JSON.stringify(job).includes('mismatch'), 'the job does not say which links are controls');
  assert.ok(judge.brief(job).split('\n').length <= 60);
  const ok = judge.accept(job, answer(job), ctx);
  assert.ok(ok.ok, ok.errors.join('\n'));
  assert.equal(ok.stats.controls.mismatch, 4);
  const cheat = judge.accept(job, answer(job, () => 'y'), ctx);
  assert.ok(!cheat.ok);
  assert.match(cheat.errors.join('\n'), /does not fit its keyword/);
  const short = judge.accept(job, { model: 'haiku', links: [{ i: 1, g: 'c' }] }, ctx);
  assert.ok(short.errors.some((e) => /needs r/.test(e)) && short.errors.some((e) => /has no answer/.test(e)));
  const badFix = judge.accept(job, { model: 'haiku', links: job.in.links.map((l) => ({ i: l.i, g: 'n', o: { scale: 3 } })) }, ctx);
  assert.ok(badFix.errors.some((e) => /only variant, colors, objects and params/.test(e)));
  // Collect: graded links only (no controls), judge text:haiku, into the keyword's own file.
  const files = judge.collect(job, answer(job, () => 'y'), ctx);
  const links = files.flatMap((f) => JSON.parse(f.text).links);
  assert.equal(links.length, 36);
  assert.ok(links.every((l) => l.j === 'text:haiku' && l.g === 'y'));
  // Once a job exists, planning again does not repeat its links.
  mkdirSync(dirname(ctx.paths.job('judge', job.id)), { recursive: true });
  writeFileSync(ctx.paths.job('judge', job.id), JSON.stringify({ ...job, type: 'judge' }));
  const again = await judge.plan(ctx);
  assert.ok(!again.some((j) => j.id === job.id));
  const keys = new Set(job.in.links.map((l) => `${l.k}|${l.e}`));
  assert.ok(again.every((j) => j.in.links.every((l) => !keys.has(`${l.k}|${l.e}`) || Object.keys(readControls(ctx, 'judge', j.id)).includes(String(l.i)))));
  // Then look takes what the text judge passed, with one control, and audit samples it.
  write(root, files);
  const audited = links[0];
  write(root, [{ path: 'keywords/links/extra.json', text: JSON.stringify({ v: 1, links: [{ ...audited, j: 'audit:strong' }] }) }]);
  const looks = await look.plan(ctx);
  assert.ok(looks.length > 0);
  assert.equal(looks[0].in.links.length, 8);
  assert.equal(Object.keys(readControls(ctx, 'look', looks[0].id)).length, 1);
  assert.ok(!looks.some((j) => j.in.links.some((l) => l.k === audited.k && l.e === audited.e && l.h === audited.h && !readControls(ctx, 'look', j.id)[l.i])), 'an audited link needs no look');
  const audits = await audit.plan(ctx);
  assert.ok(audits.length > 0 && audits[0].in.links.length <= 20);
  assert.equal(Object.keys(readControls(ctx, 'audit', audits[0].id)).length, 0, 'the reference judge has no controls');
  // An audit that corrects settings stores the corrected link and, with "a", the link as given.
  const a = audits[0];
  const first = a.in.links[0];
  const fixed = Array.isArray(first.e) ? first.o : { ...first.o, variant: 'wild' };
  const out = { model: 'strong', links: a.in.links.map((l, n) => (n === 0 ? { i: l.i, g: 'y', o: fixed, a: 'c' } : { i: l.i, g: 'n' })) };
  assert.ok(audit.accept(a, out, ctx).ok);
  assert.match(audit.brief(a), new RegExp(`^Audit ${a.in.links.length} links`));
  assert.match(look.brief(looks[0]), /^Judge 8 links/);
  assert.ok(a.in.links.every((l) => /theme on dark backdrop$/.test(l.shown)), 'picture judges are told the theme and backdrop');
  // A wrong object list is reported with t: "objects" and goes to <work>/swarm/retag.json, once per effect.
  const work = mkdtempSync(join(tmpdir(), 'openvfx-links-work-'));
  const wctx = { ...ctx, work };
  const rep = { model: 'strong', links: a.in.links.map((l) => ({ i: l.i, g: 'n', t: 'objects', r: 'objects off removes the main glow' })) };
  assert.ok(audit.accept(a, rep, wctx).ok, audit.accept(a, rep, wctx).errors.join('; '));
  assert.ok(!audit.accept(a, { ...rep, links: rep.links.map((x) => ({ ...x, t: 'colours' })) }, wctx).ok);
  assert.ok(!audit.accept(a, { ...rep, links: rep.links.map((x) => ({ i: x.i, g: 'n', t: 'objects' })) }, wctx).ok, 't needs r');
  audit.collect(a, rep, wctx);
  audit.collect(a, rep, wctx);
  const retag = JSON.parse(readFileSync(join(work, 'swarm', 'retag.json'), 'utf8'));
  const effectsIn = new Set(a.in.links.flatMap((l) => [l.e].flat()));
  assert.equal(retag.length, effectsIn.size, 'one entry per effect');
  assert.ok(retag.every((x) => effectsIn.has(x.e) && x.job === a.id && x.r));
  // The text judge never sees pictures, so it may not report one.
  const tj = jobs[0];
  assert.ok(!judge.accept(tj, { model: 'haiku', links: tj.in.links.map((l) => ({ i: l.i, g: 'n', t: 'objects', r: 'x' })) }, ctx).ok);
  const stored = audit.collect(a, out, ctx).flatMap((f) => JSON.parse(f.text).links).filter((l) => l.k === first.k && JSON.stringify(l.e) === JSON.stringify(first.e) && l.j === 'audit:strong');
  assert.equal(stored.length, Array.isArray(first.e) ? 1 : 2);
});

test('assign: families in fixed chunks, every family answered with real kind ids', async () => {
  const { root, ctx } = await setup();
  const jobs = assign.plan(ctx);
  assert.equal(jobs.length, 1);
  const job = jobs[0];
  assert.equal(job.in.families.length, 4);
  assert.ok(job.in.families.every((f) => typeof f === 'string' && f.split(' | ').length === 3), 'one compact line per family');
  assert.match(job.in.families[0], /^alpha\/hearth \| Hearth \(Hearth\) \| Ember Spray Burst; Coal Glow; Flame Burst$/);
  assert.deepEqual(job.in.kinds.map((k) => k.split(':')[0]), ['glow', 'spray', 'other']);
  const out = { model: 'haiku', families: { 'alpha/hearth': ['spray', 'glow'], 'beta/ice': ['other'], 'beta/shore': ['glow'], 'gamma/stalls': ['glow'] } };
  assert.ok(assign.accept(job, out).ok);
  // "other" is an answer even with no kind file for it.
  const noOther = { ...job, in: { ...job.in, kinds: job.in.kinds.filter((k) => !k.startsWith('other')) } };
  assert.ok(assign.accept(noOther, out).ok, assign.accept(noOther, out).errors.join('; '));
  assert.ok(!assign.accept(job, { ...out, families: { ...out.families, 'beta/ice': ['frost'] } }).ok);
  assert.ok(!assign.accept(job, { model: 'haiku', families: { 'alpha/hearth': ['glow'] } }).ok);
  const files = assign.collect(job, out, ctx);
  assert.deepEqual(files.map((f) => f.path), ['catalog/kinds/alpha.json', 'catalog/kinds/beta.json', 'catalog/kinds/gamma.json']);
  write(root, files);
  assert.equal(assign.plan(ctx).length, 0, 'assigned families are not planned again');
});
