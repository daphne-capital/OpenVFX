// The link-judging job types (judge, look, audit, assign): plan, controls, accept and collect on a fixture library.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { makeRoot } from '../../fixtures/links/root.mjs';
import { compile } from '../../presets.mjs';
import { measure, gapsOf } from '../../coverage.mjs';
import { idsIn, jobLock, makeState } from '../state.mjs';
import { readControls } from '../../lib/judging.mjs';
import { effectFile, linkHash, linkKey } from '../../lib/links.mjs';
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
  const ctx = { root, state, paths, known: (type) => new Set(idsIn(paths.dir('jobs', type))) };
  return { root, ctx };
}
const write = (root, files) => { for (const f of files) { mkdirSync(dirname(join(root, f.path)), { recursive: true }); writeFileSync(join(root, f.path), f.text ?? JSON.stringify(f.json)); } };
const answer = (job, g = () => 'n') => ({ model: 'haiku', links: job.in.links.map((l) => ({ i: l.i, g: g(l), ...(g(l) === 'c' ? { r: 'wrong timing' } : {}) })) });

test('judge: 40 links a job, 4 planted controls, a mismatched control graded y is rejected', async () => {
  const { root, ctx } = await setup();
  const jobs = await judge.plan(ctx);
  assert.ok(jobs.length >= 2);
  const job = jobs[0];
  assert.ok(job.priority > jobs[1].priority, 'next must preserve the plan order ahead of the job hash');
  assert.ok(job.in.links.some((l) => l.k.startsWith('cat:')), 'the first job contains required categories');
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
  // A wrong object list is reported with t: "objects" and goes to <work>/swarm/retag.json, once per effect per job.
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
  audit.collect({ ...a, id: 'later-audit' }, rep, wctx);
  const later = JSON.parse(readFileSync(join(work, 'swarm', 'retag.json'), 'utf8'));
  assert.equal(later.filter((x) => x.job === 'later-audit').length, effectsIn.size);
  // The text judge never sees pictures, so it may not report one.
  const tj = jobs[0];
  assert.ok(!judge.accept(tj, { model: 'haiku', links: tj.in.links.map((l) => ({ i: l.i, g: 'n', t: 'objects', r: 'x' })) }, ctx).ok);
  const stored = audit.collect(a, out, ctx).flatMap((f) => JSON.parse(f.text).links).filter((l) => l.k === first.k && JSON.stringify(l.e) === JSON.stringify(first.e) && l.j === 'audit:strong');
  assert.equal(stored.length, Array.isArray(first.e) ? 1 : 2);
});

test('a changed effect gets a fresh text judgement, even outside the sample, and never inherits an old grade', async () => {
  const { root, ctx } = await setup();
  const e = 'fire.ember-spray';
  const o = { variant: 'soft' };
  const l = { k: 'idea:alpha/ember-spray-burst', e, o, h: linkHash(root, e, o), j: 'text:old', g: 'y' };
  write(root, [
    { path: 'registry/compiled/gaps.json', json: { gaps: [], kinds: [] } },
    { path: 'catalog/presets/alpha.json', json: { v: 1, links: [l, { ...l, j: 'audit:old', g: 'n' },
      { ...l, o: { variant: 'removed' }, h: linkHash(root, e, { variant: 'removed' }) }] } },
  ]);
  write(ctx.state, [{ path: 'jobs/judge/archived.json', json: { id: 'archived', in: { links: [{ ...l, i: 1 }] } } },
    { path: 'done/judge/archived.json', json: { collected: {} } }]);
  writeFileSync(join(root, effectFile(e)), '// changed source\n');
  const [job] = await judge.plan(ctx);
  const ctl = readControls(ctx, 'judge', job.id);
  const candidates = job.in.links.filter((x) => !ctl[x.i]);
  assert.equal(candidates.length, 1);
  const fresh = candidates[0];
  assert.equal(fresh.e, l.e);
  assert.deepEqual(fresh.o, o);
  assert.equal(fresh.h, linkHash(root, e, o));
  assert.notEqual(fresh.h, l.h);
  assert.equal(fresh.g, undefined);
  assert.equal(fresh.j, undefined);
  assert.equal((await look.plan(ctx)).length, 0);
  write(root, judge.collect(job, answer(job, (x) => x.i === fresh.i ? 'y' : 'n'), ctx));
  assert.equal((await judge.plan(ctx)).length, 0, 'a fresh grade displaces every stale grade');
  assert.equal((await look.plan(ctx)).length, 1, 'only the new grade goes to a picture judge');
});

test('a changed source after acceptance cannot get a corrected judgement or an object report', async () => {
  const { root, ctx } = await setup();
  const row = (e, i) => ({ i, k: 'cat:fire', e, o: {}, h: linkHash(root, e, {}) });
  const job = { id: 'audit-two', in: { links: [row('fire.ember-spray', 1), row('fire.flame-burst', 2)] } };
  const out = { model: 'strong', links: [
    { i: 1, g: 'y', o: { variant: 'wild' }, a: 'n', t: 'objects', r: 'the glow was hidden' },
    { i: 2, g: 'y' },
  ] };
  assert.ok(audit.ready(job, ctx));
  assert.ok(audit.accept(job, out, ctx).ok);
  writeFileSync(join(root, effectFile(job.in.links[0].e)), '// changed while the job was out\n');
  const files = audit.collect(job, out, { ...ctx, work: ctx.state });
  assert.equal(audit.ready(job, ctx), false);
  assert.deepEqual(files.flatMap((f) => JSON.parse(f.text).links.map((l) => l.e)), ['fire.flame-burst']);
  assert.equal(existsSync(join(ctx.state, 'swarm', 'retag.json')), false);
});

test('a planted control in an earlier batch never counts as a judgement of that candidate', async () => {
  const { ctx } = await setup();
  const [job] = await judge.plan(ctx);
  const ctl = readControls(ctx, 'judge', job.id);
  const real = job.in.links.filter((l) => !ctl[l.i]).slice(0, 4);
  const history = { id: 'prior', in: { links: real } };
  write(ctx.state, [
    { path: 'jobs/judge/prior.json', json: history },
    { path: 'done/judge/prior.json', json: { collected: {} } },
    { path: 'controls/judge/prior.json', json: Object.fromEntries(real.map((l) => [l.i, 'mismatch'])) },
  ]);
  const next = await judge.plan(ctx);
  const candidates = new Set(next.flatMap((j) => j.in.links.filter((l) => !readControls(ctx, 'judge', j.id)[l.i]).map(linkKey)));
  assert.ok(real.every((l) => candidates.has(linkKey(l))));
});

test('a missing control key fails closed, and only untouched stale jobs are archived and replaced', async () => {
  const { root, ctx } = await setup();
  const [job] = await judge.plan(ctx);
  const file = ctx.paths.job('judge', job.id);
  const remember = (j) => write(ctx.state, [{ path: `jobs/judge/${j.id}.json`, json: j }]);
  remember(job);
  const key = join(ctx.state, 'controls', 'judge', `${job.id}.json`);
  unlinkSync(key);
  assert.equal(judge.ready(job, ctx), false);
  assert.match(judge.accept(job, answer(job), ctx).errors.join(' '), /controls/);
  assert.throws(() => judge.collect(job, answer(job), ctx), /controls/);
  // No planner may move a held job, a failed one, an accepted one or a worker's unfinished output.
  for (const field of ['claim', 'done', 'failed', 'out']) {
    const marker = ctx.paths[field]('judge', job.id);
    mkdirSync(dirname(marker), { recursive: true });
    writeFileSync(marker, '{}');
    await judge.plan(ctx);
    assert.ok(existsSync(file), field);
    unlinkSync(marker);
  }
  const release = jobLock(ctx.paths, 'judge', job.id);
  try {
    await judge.plan(ctx);
    assert.ok(existsSync(file), 'the job lock prevents a race with next');
  } finally { release(); }
  const replacement = (await judge.plan(ctx)).find((j) => j.id === job.id);
  assert.ok(replacement && judge.ready(replacement, ctx));
  const archive = join(ctx.state, 'superseded', 'judge');
  assert.equal(readdirSync(archive).length, 1);
  assert.ok(!existsSync(file));
  remember(replacement);
  assert.ok(!(await judge.plan(ctx)).some((j) => j.id === job.id));
  const ctl = readControls(ctx, 'judge', job.id);
  const bad = job.in.links.find((l) => !ctl[l.i]);
  const reg = JSON.parse(readFileSync(join(root, 'registry', 'index.json'), 'utf8'));
  const hidden = [bad.e].flat()[0];
  reg.effects.find((x) => x.id === hidden).quality = 0;
  write(root, [{ path: 'registry/index.json', json: reg }]);
  const fresh = await judge.plan(ctx);
  assert.equal(readdirSync(archive).length, 2, 'each retirement keeps a separate copy');
  assert.equal(readdirSync(archive).filter((d) => existsSync(join(archive, d, 'controls.json'))).length, 1);
  assert.ok(fresh.every((j) => j.in.links.every((l) => ![l.e].flat().includes(hidden))), 'even controls must be served');
  const keys = new Set(fresh.flatMap((j) => j.in.links.filter((l) => !readControls(ctx, 'judge', j.id)[l.i]).map(linkKey)));
  assert.ok(job.in.links.filter((l) => !ctl[l.i] && ![l.e].flat().includes(hidden)).every((l) => keys.has(linkKey(l))));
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

test('assign preserves claimed families when catalogue edits shift the old batches', async () => {
  const { ctx } = await setup();
  const [batch] = assign.plan(ctx);
  const id = 'assign-previous';
  const held = { ...batch, id, in: { ...batch.in, families: batch.in.families.slice(0, 2) } };
  const previous = { ...batch, in: { ...batch.in, families: batch.in.families.slice(1, 3) } };
  write(ctx.state, [
    { path: `jobs/assign/${batch.id}.json`, json: previous },
    { path: `jobs/assign/${id}.json`, json: held },
    { path: `claims/assign/${id}.json`, json: { agent: 'worker' } },
  ]);
  const [newJob] = assign.plan(ctx);
  assert.deepEqual(newJob.in.families, batch.in.families.slice(2), 'exactly the unclaimed families');
  assert.ok(existsSync(ctx.paths.job('assign', id)));
  assert.equal(readdirSync(join(ctx.state, 'superseded', 'assign')).length, 1);
  write(ctx.state, [{ path: `jobs/assign/${newJob.id}.json`, json: newJob }]);
  assert.deepEqual(assign.plan(ctx), [], 'a second plan repeats no family');
});

test('assign keeps a newer assignment and replans a changed family under a fresh id', async () => {
  const { root, ctx } = await setup();
  const [job] = assign.plan(ctx);
  const out = { families: Object.fromEntries(job.in.families.map((line) => [line.split(' | ')[0], ['glow']])) };
  const beta = JSON.parse(readFileSync(join(root, 'catalog/domains/beta.json'), 'utf8'));
  beta.families[0].title = 'Late snow';
  write(root, [
    { path: 'catalog/kinds/alpha.json', json: { v: 1, families: { hearth: ['spray'] } } },
    { path: 'catalog/domains/beta.json', json: beta },
  ]);
  const files = assign.collect(job, out, ctx);
  assert.deepEqual(files.map((f) => f.path), ['catalog/kinds/beta.json', 'catalog/kinds/gamma.json']);
  assert.deepEqual(files[0].json.families, { shore: ['glow'] });
  write(root, files);
  write(ctx.state, [
    { path: `jobs/assign/${job.id}.json`, json: job },
    { path: `done/assign/${job.id}.json`, json: { collected: {} } },
  ]);
  const [retry] = assign.plan(ctx);
  assert.notEqual(retry.id, job.id);
  assert.equal(retry.in.families.length, 1);
  assert.match(retry.in.families[0], /^beta\/ice \| Late snow/);
});
