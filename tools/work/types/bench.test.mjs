// The open-query benchmark: a run through a real keyword index, the report, and the `bench` job type's write and
// grade jobs (plan, checks by code, collection, and a grader's `fit` teaching search).
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { headQueries, loadGrades, loadQueries, report, resultKey, run } from '../../lib/bench.mjs';
import { buildKeywords, readInputs } from '../../lib/keywords.mjs';
import bench, { PER_GRADE, sampleIdeas } from './bench.mjs';

const dir = mkdtempSync(join(tmpdir(), 'openvfx-bench-'));
after(() => rmSync(dir, { recursive: true, force: true }));
const root = join(dir, 'repo');
const work = join(dir, 'work');
const put = (path, value, base = root) => {
  mkdirSync(join(base, path, '..'), { recursive: true });
  writeFileSync(join(base, path), typeof value === 'string' ? value : JSON.stringify(value));
};
const effects = [
  { id: 'water.bubbles', title: 'Bubbles', category: 'water', use: 'Bubbles rise.', find: { en: ['bubbles'] }, events: [], parts: [], params: {}, variants: [{ name: 'toxic', about: 'Green.' }], timing: 'loop', duration: 2, needs: [], elemental: false, target: false },
  { id: 'fire.burst', title: 'Fire burst', category: 'fire', use: 'Flames burst.', find: { en: ['fire burst', 'explosion'] }, events: [], parts: [], params: {}, variants: [], timing: 'once', duration: 1, needs: [], elemental: true, target: false },
];
for (const e of effects) put(`effects/${e.id.replace('.', '/')}.ts`, `// ${e.id}\n`);
put('registry/index.json', { name: 'openvfx', revision: 'r1', themes: ['neon'], aliases: {}, effects });
put('keywords/head.json', { v: 1, terms: [{ k: 'explosion', also: ['blast'] }, { k: 'soda fizz', also: [] }] });
put('registry/tags/water.bubbles.json', { v: 1, id: 'water.bubbles', search: { en: ['soda fizz', 'fizzy drink'], variants: {} } });
for (const [d, title] of [['volcanoes', 'Volcanoes'], ['kitchens', 'Kitchens'], ['harbours', 'Harbours']]) {
  put(`catalog/domains/${d}.json`, { id: d, title, families: [{ id: 'f', title: 'Family', ideas: [{ id: `${d}-one`, title: `${title} Vent Wakes`, cue: 'Something glows.' }, { id: `${d}-two`, title: `${title} Second`, cue: 'Something else.' }] }] });
}
const ctx = {
  root, work,
  paths: { dir: (kind, type) => join(work, 'state', kind, type) },
  effects: () => effects.map((e) => ({ id: e.id, category: e.category, file: `effects/${e.id.replace('.', '/')}.ts` })),
  registry: () => ({ effects }),
  tags: (id) => { try { return JSON.parse(readFileSync(join(root, 'registry', 'tags', `${id}.json`), 'utf8')); } catch { return null; } },
  known: () => new Set(),
};

test('seed, run through the keyword index, grade and report', async () => {
  put('keywords/bench/queries/head.json', headQueries(root));
  assert.deepEqual(loadQueries(root).map((q) => q.q), ['explosion', 'blast', 'soda fizz']);
  await buildKeywords({ root });
  const r = await run(root, work);
  assert.equal(r.results.length, 3);
  const explosion = r.results.find((x) => x.q === 'explosion');
  assert.equal(explosion.top[0].e, 'fire.burst');
  assert.equal(r.results.find((x) => x.q === 'soda fizz').top[0].e, 'water.bubbles', 'search words reach the benchmark');

  const empty = report(r, loadGrades(root));
  assert.equal(empty.graded, 0);
  assert.ok(empty.ungraded > 0);

  // Grade jobs cover every query with an ungraded result.
  const jobs = bench.plan(ctx).filter((j) => j.in.mode === 'grade');
  assert.equal(jobs.length, 1);
  const [job] = jobs;
  assert.ok(job.in.queries.length <= PER_GRADE);
  assert.ok(bench.brief(job).split('\n').length <= 60);
  const answer = { by: 'look:test', queries: job.in.queries.map((q) => ({
    q: q.q,
    grades: q.results.map((x, i) => (q.q === 'blast' ? 'n' : i === 0 ? 'y' : 'n')),
    ...(q.q === 'blast' ? { fit: 'fire.burst', note: 'an explosion is a blast' } : {}),
  })) };
  assert.deepEqual(bench.accept(job, answer, ctx).errors, []);
  const wrong = { by: 'look:test', queries: answer.queries.map((a) => (a.q === 'blast' ? { q: a.q, grades: a.grades } : a.q === 'explosion' ? { ...a, fit: 'water.nope', grades: a.grades.map(() => 'n') } : { ...a, grades: ['y'] })) };
  const errors = bench.accept(job, wrong, ctx).errors.join('\n');
  assert.match(errors, /"blast": no result is y: give either fit/);
  assert.match(errors, /fit water\.nope is not an effect/);
  if (job.in.queries.find((q) => q.q === 'soda fizz').results.length > 1) assert.match(errors, /"soda fizz": grades needs/);

  const files = bench.collect(job, answer, ctx);
  for (const f of files) put(f.path, f.json);
  const learned = JSON.parse(readFileSync(join(root, 'registry/tags/fire.burst.json'), 'utf8')).learned;
  assert.deepEqual(learned, ['blast'], 'a fit teaches search the words it missed');
  const graded = report(r, loadGrades(root));
  assert.equal(graded.graded, 3);
  assert.equal(graded.top1, Math.round((2 / 3) * 1000) / 10);
  assert.deepEqual(graded.tagMisses.map((m) => m.q), ['blast']);
  assert.ok(graded.levels.c.y >= 1 && graded.levels.c.p > 0, 'a result found through a close search word measures that level');
  assert.equal(graded.levels.e.graded, 0);
  assert.equal(loadGrades(root).grades.get(resultKey('explosion', 'fire.burst', explosion.top[0].o)).g, 'y');
  assert.equal(bench.plan(ctx).filter((j) => j.in.mode === 'grade').length, 0, 'graded results are not planned again');
  // An answered request is settled: a later run with new results for it is not graded again; an unanswered one is.
  const later = { ...r, revision: 'r2', results: r.results.map((x) => ({ ...x, top: [{ e: 'water.bubbles', o: { variant: 'toxic' } }, ...x.top] })) };
  mkdirSync(join(work, 'bench', 'runs'), { recursive: true });
  writeFileSync(join(work, 'bench', 'runs', 'latest.json'), JSON.stringify(later));
  const regrade = bench.plan(ctx).filter((j) => j.in.mode === 'grade').flatMap((j) => j.in.queries.map((q) => q.q));
  assert.deepEqual(regrade, ['blast'], 'only the request with no usable answer yet');
  const cov = report(later, loadGrades(root));
  assert.equal(cov.answered, 2);
  assert.equal(cov.seen, 2, 'the unanswered request has ungraded results again, so it is not counted until graded');
  writeFileSync(join(work, 'bench', 'runs', 'latest.json'), JSON.stringify(r));

  // The learned words now reach the index too.
  const inputs = await readInputs(root);
  assert.ok(inputs.rows.find((x) => x.id === 'fire.burst').find.en.includes('blast'), 'a learned query is an exact search word: one of the effect\'s own words');
});

test('write jobs cover the whole catalogue breadth first; never the title, at most half of its words', () => {
  const [job] = bench.plan(ctx).filter((j) => j.in.mode === 'write');
  assert.equal(job.in.ideas.length, 6, 'every idea of the catalogue, while the backlog is under a wave');
  const domainOf = (i) => i.ref.split('/')[0];
  assert.equal(new Set(job.in.ideas.slice(0, 3).map(domainOf)).size, 3, 'one idea of every domain before a second of any');
  assert.equal(new Set(job.in.ideas.slice(3).map(domainOf)).size, 3);
  assert.deepEqual(sampleIdeas(root, 6, new Set(job.in.ideas.slice(0, 5).map((i) => i.ref))).map((i) => i.ref), [job.in.ideas[5].ref], 'only ideas without a request');
  assert.ok(bench.brief(job).split('\n').length <= 60);
  const words = ['glowing crack in rock', 'steam from a pot', 'fog over the docks', 'sparks off a grinder', 'leaf swirl in wind', 'ink drop spreading'];
  const out = { by: 'text:test', queries: job.in.ideas.map((i, n) => ({ ref: i.ref, q: words[n] })) };
  assert.deepEqual(bench.accept(job, out, ctx).errors, []);
  const [a, b] = job.in.ideas;
  const bad = { by: 'text:test', queries: out.queries.map((x, n) => (n === 0 ? { ref: a.ref, q: a.title } : n === 1 ? { ref: b.ref, q: `${b.title.split(' ').slice(0, 2).join(' ')}` } : x)) };
  const errors = bench.accept(job, bad, ctx).errors.join('\n');
  assert.match(errors, /is the title/);
  assert.match(errors, /more than half of the title's words/);
  const [file] = bench.collect(job, out, ctx);
  assert.equal(file.path, `keywords/bench/queries/${job.id}.json`);
  assert.deepEqual(file.json.queries.map((q) => q.from), job.in.ideas.map((i) => i.ref));
});
