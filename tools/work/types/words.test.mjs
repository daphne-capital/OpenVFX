// The `words` job type: plan effects with a picture and no search words, check answers by code, merge on collection.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import words, { SIZE } from './words.mjs';
import { fileHash, lookOf, sheetOf } from './screen.mjs';

const dir = mkdtempSync(join(tmpdir(), 'openvfx-words-'));
after(() => rmSync(dir, { recursive: true, force: true }));
const root = join(dir, 'repo');
const work = join(dir, 'work');
const put = (base, path, value) => {
  mkdirSync(join(base, path, '..'), { recursive: true });
  writeFileSync(join(base, path), typeof value === 'string' ? value : JSON.stringify(value));
};

const ids = Array.from({ length: SIZE + 3 }, (_, i) => `water.pool-${i}`);
const records = ids.map((id) => ({ id, title: id, category: 'water', use: 'Water.', find: { en: ['pool water'] }, params: { size: {} }, variants: [{ name: 'calm', about: 'Slow ripples.' }] }));
for (const id of ids) put(root, `effects/water/${id.split('.')[1]}.ts`, `// ${id}\n`);
put(root, 'registry/index.json', { effects: records });
put(root, 'keywords/block.json', { v: 1, names: ['megacorp'] });
put(root, 'registry/tags/water.pool-0.json', { v: 1, id: 'water.pool-0', kind: 'wash', search: { en: ['done'] } });
put(root, 'registry/tags/water.pool-1.json', { v: 1, id: 'water.pool-1', kind: 'wash', objects: ['rim'] });
// Every effect but the last has a picture; one of them only an older one.
for (const id of ids.slice(0, -2)) put(work, lookOf(sheetOf(work, id, fileHash(root, `effects/water/${id.split('.')[1]}.ts`))).slice(work.length + 1), 'jpg');
put(work, `screen/sheets/${ids.at(-2)}.0123456789ab.look.jpg`, 'jpg');

const done = new Set();
const ctx = {
  root, work,
  paths: { dir: (kind, type) => join(work, 'state', kind, type) },
  effects: () => ids.map((id) => ({ id, category: 'water', file: `effects/water/${id.split('.')[1]}.ts` })),
  registry: () => ({ effects: records }),
  tags: (id) => { try { return JSON.parse(readFileSync(join(root, 'registry', 'tags', `${id}.json`), 'utf8')); } catch { return null; } },
  known: () => done,
};
const phrases = (n, stem) => Array.from({ length: n }, (_, i) => `${stem} ${String.fromCharCode(97 + (i % 26))}${i}`);
const graded = (list) => ({ e: list.slice(0, 5), c: list.slice(5) });
const answer = (id, extra = {}) => ({ id, en: graded(phrases(24, 'splash')), variants: { calm: { e: ['still pond'], c: ['gentle ripples', 'quiet lake'] } }, ...extra });

test('plan: one job per ten effects that have a picture and no search words', () => {
  const jobs = words.plan(ctx);
  const planned = jobs.flatMap((j) => j.in.ids);
  assert.ok(!planned.includes('water.pool-0'), 'already has search words');
  assert.ok(!planned.includes(ids.at(-1)), 'no picture yet');
  assert.ok(planned.includes(ids.at(-2)), 'an older picture still serves');
  assert.equal(planned.length, ids.length - 2);
  assert.equal(jobs[0].in.ids.length, SIZE);
  const c = jobs[0].in.effects[0];
  assert.ok(c.look.endsWith('.look.jpg') && c.variants[0].name === 'calm' && c.find[0] === 'pool water');
  assert.ok(words.brief(jobs[0]).split('\n').length <= 60);
});

test('accept checks every effect by code; collect merges only `search` into the tags record', () => {
  const [job] = words.plan(ctx);
  const good = { by: 'look:test-model', effects: job.in.ids.map((id) => answer(id)) };
  assert.deepEqual(words.accept(job, good, ctx).errors, []);

  const bad = { by: 'text:model', effects: [
    answer(job.in.ids[0], { variants: {} }),
    answer(job.in.ids[1], { en: graded([...phrases(19, 'splash'), 'pool water']) }),
    answer(job.in.ids[2], { en: graded([...phrases(23, 'splash'), 'megacorp wave']) }),
    answer('water.other'),
    ...job.in.ids.slice(4).map((id) => answer(id)),
  ] };
  const errors = words.accept(job, bad, ctx).errors.join('\n');
  assert.match(errors, /"by" must be "look:<model>"/);
  assert.match(errors, /variant calm has no phrases/);
  assert.match(errors, /only 19 en phrases are new/);
  assert.match(errors, /blocked term \(megacorp\)/);
  assert.match(errors, /water\.other is not in this job/);
  assert.match(errors, new RegExp(`${job.in.ids[3].replace('.', '\\.')} missing`));

  const files = words.collect(job, good, ctx);
  assert.equal(files.length, SIZE);
  const one = files.find((f) => f.path === 'registry/tags/water.pool-1.json').json;
  assert.deepEqual(one.objects, ['rim'], 'other fields stay');
  assert.equal(one.search.by, 'look:test-model');
  assert.deepEqual(one.search.variants.calm, { e: ['still pond'], c: ['gentle ripples', 'quiet lake'] });
  assert.deepEqual(Object.keys(one.search.en), ['e', 'c'], 'levels kept, empty ones left out');
  assert.equal(one.search.src.length, 64);
  const fresh = files.find((f) => f.path === `registry/tags/${job.in.ids.find((id) => id !== 'water.pool-1')}.json`).json;
  assert.equal(fresh.v, 1, 'a missing record is started');
});
