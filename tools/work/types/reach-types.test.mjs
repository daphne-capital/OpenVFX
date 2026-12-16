// Tests for the job types screen, names, translate and accept, on small fixtures (no browser, no model).
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { makeState, writeJsonAtomic } from '../state.mjs';
import screen, { fileHash, lookOf, sheetOf } from './screen.mjs';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'reach-types-'));
  const work = join(root, 'work');
  mkdirSync(join(root, 'effects', 'fire'), { recursive: true });
  mkdirSync(join(root, 'registry', 'tags'), { recursive: true });
  writeFileSync(join(root, 'effects', 'fire', 'wall.ts'), 'export default {};\n');
  writeFileSync(join(root, 'effects', 'fire', 'ring.ts'), 'export default { ring: 1 };\n');
  const tags = {};
  const ctx = {
    root, work,
    effects: () => [{ id: 'fire.ring', category: 'fire', file: 'effects/fire/ring.ts' }, { id: 'fire.wall', category: 'fire', file: 'effects/fire/wall.ts' }],
    registry: () => ({ effects: [{ id: 'fire.wall', title: 'Wall', category: 'fire', use: 'a wall of fire', parts: [{ name: 'flames' }] }] }),
    tags: (id) => tags[id] ?? null,
    known: () => new Set(),
  };
  return { root, work, ctx, tags, done: () => rmSync(root, { recursive: true, force: true }) };
}

test('screen: jobs only for effects with a current sheet and no screen yet; output checked; collect merges', () => {
  const f = fixture();
  try {
    const hash = fileHash(f.root, 'effects/fire/wall.ts');
    const look = lookOf(sheetOf(f.work, 'fire.wall', hash));
    assert.deepEqual(screen.plan(f.ctx), []);
    mkdirSync(join(f.work, 'screen', 'sheets'), { recursive: true });
    writeFileSync(look, 'jpg');
    const jobs = screen.plan(f.ctx);
    assert.deepEqual(jobs.map((j) => j.id), [`s-fire.wall-${hash.slice(0, 8)}`]);
    assert.equal(jobs[0].in.card.title, 'Wall');
    const brief = screen.brief(jobs[0]);
    assert.match(brief, /never an approval/);
    assert.ok(brief.split('\n').length <= 60);

    const good = { g: 'c', themes: { neon: 'y', toon: 'c', pixel: 'n' }, seen: ['flat blob in pixel'], by: 'look:model-a' };
    assert.equal(screen.accept(jobs[0], good).ok, true);
    assert.equal(screen.accept(jobs[0], { ...good, g: 'y' }).ok, false);
    assert.equal(screen.accept(jobs[0], { ...good, themes: { neon: 'y', toon: 'y' } }).ok, false);
    assert.equal(screen.accept(jobs[0], { ...good, by: 'model-a' }).ok, false);

    const fresh = screen.collect(jobs[0], good, f.ctx)[0];
    assert.equal(fresh.path, 'registry/tags/fire.wall.json');
    assert.deepEqual(fresh.json.src, { 'effects/fire/wall.ts': hash });
    f.tags['fire.wall'] = { v: 1, id: 'fire.wall', src: { x: 1 }, kind: 'wall', cats: { y: ['fire'] }, themes: { neon: 'c' } };
    const merged = screen.collect(jobs[0], good, f.ctx)[0].json;
    assert.equal(merged.kind, 'wall');
    assert.deepEqual(merged.cats, { y: ['fire'] });
    assert.deepEqual(merged.themes, { neon: 'y', toon: 'c', pixel: 'n' });
    assert.equal(merged.screen.g, 'c');
    assert.equal(merged.screen.src, hash);
    f.tags['fire.wall'] = merged;
    assert.deepEqual(screen.plan(f.ctx), []);
    assert.deepEqual(screen.collect(jobs[0], good, f.ctx), [], 'a second collection preserves the first observation');
    const themes = { neon: 'c', toon: 'c', pixel: 'y' };
    f.tags['fire.wall'] = { ...fresh.json, screen: undefined, themes, themesBy: 'critic:person' };
    const critic = screen.collect(jobs[0], good, f.ctx)[0].json;
    assert.equal(critic.themesBy, 'critic:person');
    assert.deepEqual(critic.themes, themes);
    assert.equal(critic.screen.src, hash);
    writeFileSync(join(f.root, 'effects', 'fire', 'wall.ts'), 'export default { updated: true };\n');
    assert.deepEqual(screen.collect(jobs[0], good, f.ctx), [], 'a stale sheet cannot be graded against the new source');
    const next = fileHash(f.root, 'effects/fire/wall.ts');
    writeFileSync(lookOf(sheetOf(f.work, 'fire.wall', next)), 'new jpg');
    assert.notEqual(screen.plan(f.ctx)[0].id, jobs[0].id);
  } finally { f.done(); }
});

import names, { CONTROLS as NAME_CONTROLS } from './names.mjs';
import translate from './translate.mjs';
import acceptType from './accept.mjs';
import { readFileSync } from 'node:fs';

function repoFixture() {
  const f = fixture();
  mkdirSync(join(f.root, 'catalog', 'domains'), { recursive: true });
  mkdirSync(join(f.root, 'keywords'), { recursive: true });
  writeFileSync(join(f.root, 'catalog', 'domains', 'x.json'), JSON.stringify({ id: 'x', families: [{ id: 'f', ideas: [
    { id: 'a', title: 'A', cue: 'A glow over Quiller fields, then Quiller hills and the Brontex tower.' },
    { id: 'b', title: 'B', cue: 'Sparks near Brontex.' }] }] }));
  writeFileSync(join(f.root, 'keywords', 'block.json'), JSON.stringify({ v: 1, names: [] }));
  f.ctx.readJson = (p) => { try { return JSON.parse(readFileSync(join(f.root, p), 'utf8')); } catch { return null; } };
  return f;
}

test('names: every word in two different batches, controls hidden, a name needs two independent flags', () => {
  const f = repoFixture();
  try {
    f.ctx.state = join(f.work, 'state');
    const jobs = names.plan(f.ctx);
    assert.equal(jobs.length, 2);
    assert.notEqual(jobs[0].id, jobs[1].id);
    for (const job of jobs) {
      assert.ok(job.in.words.includes('Quiller') && job.in.words.includes('Brontex'));
      assert.equal(job.in.controls, undefined);
      assert.match(names.brief(job), /NOT blocked/);
    }
    const [ja, jb] = jobs;
    const planted = ja.in.words.filter((w) => NAME_CONTROLS.includes(w));
    assert.equal(planted.length, 2);
    assert.equal(names.accept(ja, { names: ['Brontex'] }, f.ctx).ok, true);
    assert.equal(names.accept(ja, { names: [planted[0]] }, f.ctx).ok, false);
    assert.equal(names.accept(ja, { names: ['Nothere'] }, f.ctx).ok, false);
    const save = (file) => writeFileSync(join(f.root, file.path), JSON.stringify(file.json));
    let [file] = names.collect(ja, { names: ['Brontex', 'Quiller'] }, f.ctx);
    assert.deepEqual(file.json.names, []);
    assert.deepEqual(file.json.pending, { Brontex: [ja.id], Quiller: [ja.id] });
    save(file);
    [file] = names.collect(ja, { names: ['Brontex'] }, f.ctx); // the same job twice is not a second judge
    assert.deepEqual(file.json.names, []);
    [file] = names.collect(jb, { names: ['Brontex'] }, f.ctx);
    assert.deepEqual(file.json.names, ['Brontex']);
    assert.deepEqual(file.json.pending, { Quiller: [ja.id] });
    f.ctx.known = () => new Set(jobs.map((j) => j.id));
    assert.deepEqual(names.plan(f.ctx), []);
    rmSync(join(f.ctx.state, 'controls', 'names', ja.id + '.json'));
    assert.equal(names.accept(ja, { names: [] }, f.ctx).ok, false);
  } finally { f.done(); }
});

test('translate: script, known words, coverage and controls are checked; collect merges', async () => {
  const f = repoFixture();
  try {
    f.ctx.registry = () => ({ effects: [{ id: 'fire.wall', title: 'Fire wall', category: 'fire', find: { en: ['flame wall'] } }, { id: 'ice.shard', title: 'Ice shard', category: 'ice' }] });
    f.ctx.kinds = () => [];
    f.ctx.state = join(f.work, 'state');
    const jobs = (await translate.plan(f.ctx));
    const zh = jobs.find((j) => j.in.lang === 'zh');
    assert.ok(zh && jobs.some((j) => j.in.lang === 'fr') && !jobs.some((j) => j.in.lang === 'en'));
    assert.equal(zh.in.controls, undefined);
    assert.ok(zh.in.terms.includes('fire') && zh.in.terms.includes('explosion'));
    const answer = {};
    const dict = { fire: '火', ice: '冰', explosion: '爆炸', wall: '墙', shard: '碎片', flame: '火焰', neon: '霓虹', toon: '卡通', pixel: '像素' };
    for (const t of zh.in.terms) answer[t.split(' ').map((w) => dict[w] ?? `字${w.length}`).join('')] = t.split(' ');
    answer['火'] = ['fire'];
    let r = await translate.accept(zh, answer, f.ctx);
    assert.equal(r.ok, true, r.errors.join('; '));
    r = await translate.accept(zh, { ...answer, wall: ['wall'] }, f.ctx);
    assert.match(r.errors.join(), /script/);
    r = await translate.accept(zh, { ...answer, 墙: ['banana'] }, f.ctx);
    assert.match(r.errors.join(), /English words/);
    const wrong = Object.fromEntries(Object.entries(answer).filter(([k]) => k !== '火' && k !== '火焰'));
    wrong['水'] = ['fire'];
    r = await translate.accept(zh, wrong, f.ctx);
    assert.match(r.errors.join(), /control/);
    rmSync(join(f.ctx.state, 'controls', 'translate', zh.id + '.json'));
    assert.equal((await translate.accept(zh, answer, f.ctx)).ok, false);
    const [file] = translate.collect(zh, { 火: ['fire'] }, f.ctx);
    assert.deepEqual(file.json, { v: 1, lang: 'zh', terms: { 火: ['fire'] } });
  } finally { f.done(); }
});

test('translate: partial collection cannot reassign terms from later batches', async () => {
  const f = repoFixture();
  try {
    const ctx = f.ctx;
    ctx.state = join(f.work, 'state');
    ctx.paths = makeState(ctx.state);
    const terms = Array.from({ length: 601 }, (_, i) => ({ k: 'item' + i }));
    const head = join(f.root, 'keywords', 'head.json');
    writeJsonAtomic(head, { terms });
    const planned = await translate.plan(ctx);
    ctx.known = () => new Set(planned.map((j) => j.id));
    for (const job of planned) writeJsonAtomic(ctx.paths.job('translate', job.id), job);
    const first = planned.find((j) => j.in.lang === 'es');
    writeJsonAtomic(ctx.paths.done('translate', first.id), { collected: { at: 'then' } });
    // One entry from the first assignment is unanswered. The other batches are still out.
    const words = terms.slice(0, 299).map(({ k }) => k);
    writeJsonAtomic(join(f.root, 'keywords', 'i18n', 'es.json'), { terms: { ejemplo: words } });
    const more = await translate.plan(ctx);
    assert.equal(more.length, 1);
    assert.equal(more[0].in.lang, 'es');
    assert.deepEqual(more[0].in.terms.filter((w) => w.startsWith('item')), ['item299']);
  } finally { f.done(); }
});

test('accept type: a malformed output is refused; a run is measured, pass or fail', async () => {
  const job = { id: 'a-node-x', in: { keyword: 'fire wall', host: 'node', llms: 'registry/llms.txt' } };
  assert.match(acceptType.brief(job), /Read only this file/);
  assert.equal((await acceptType.accept(job, {})).ok, false);
  const failed = await acceptType.accept(job, { code: 'console.log(1);\n', effect: 'fire.wall' });
  assert.equal(failed.ok, true);
  assert.equal(failed.stats.pass, false);
  const passed = await acceptType.accept(job, { code: "import { createVfx } from './vfx/core/player.ts';\nimport { neon } from './vfx/themes/neon.ts';\nimport w from './vfx/effects/fire/wall.ts';\ncreateVfx({ theme: neon, effects: [w] }).play('fire.wall', { x: 0, y: 0 });\n" });
  assert.equal(passed.stats.pass, true);
  assert.deepEqual(acceptType.collect(job, {}), []);
});
