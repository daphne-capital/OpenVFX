import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildIndex, findIndexed, rank, splitIndex } from '../core/find.ts';
import { createVfx } from '../core/index.ts';
import { neon } from '../themes/index.ts';
import { example } from './fixtures/dedupe.mjs';
import { digest } from './lib/behave.mjs';
import { groups, keeperOrder, linkFiles, scorePair } from './lib/dedupe.mjs';
import { compareFrames, install, merge, rewriteLink } from './lib/dedupe-merge.mjs';
import { ROOT, fileOfEffect } from './lib/effects.mjs';
import { loadDefFromSource } from './lib/evidence.mjs';
import { isCurrent, sha256 } from './lib/links.mjs';
import { encodeSignature, prepareSignature, similarity } from './lib/look.mjs';
import { searchOf } from './lib/searchwords.mjs';
import { formerPage } from './lib/site-seo.mjs';

const read = (path) => readFileSync(path, 'utf8');
const snapshot = (root) => readdirSync(root, { recursive: true }).sort().map((p) => [p, statSync(join(root, p)).isFile() ? sha256(read(join(root, p))) : null]);
function fixture(t) {
  const parent = join(ROOT, '.work', 'dedupe');
  mkdirSync(parent, { recursive: true });
  const dir = mkdtempSync(join(parent, 'fixture-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return example(dir);
}

const sig = (i) => encodeSignature(Array.from({ length: 512 }, (_, j) => Number(j === i)), []);
test('pair evidence uses the gate metric and complete linkage rejects chains', () => {
  const a = { kind: 'rings', title: new Set(['rise']), words: new Set(['light']), params: new Set(['radius']), layers: new Set(['shape']), signature: prepareSignature(sig(0)) };
  assert.equal(scorePair(a, a).score, 1);
  const b = { ...a, signature: prepareSignature(sig(1)), kind: 'trail' };
  assert.equal(scorePair(a, b).look, similarity(sig(0), sig(1)));
  assert.equal(scorePair(a, b).score, 0.4);
  assert.equal(scorePair(a, b).score, scorePair(b, a).score);
  assert.deepEqual(groups([0, 1, 2], (x, y) => Math.abs(x - y) === 1 ? 0.9 : 0, 0.8)[0].cluster, [0, 1]);
});

test('keeper order is quality, approval, links, age, id', () => {
  const base = { id: 'a', q: 0.6, approved: true, links: 1, created: 10 };
  for (const worse of [{ q: 0.5, links: 100 }, { approved: false, links: 10 }, { links: 0, created: 1 }, { created: 11 }, { id: 'b' }]) {
    assert.ok(keeperOrder(base, { ...base, ...worse }) < 0);
  }
});

test('pair links retain settings, positions and member presets', () => {
  const plan = { variant: 'moved', mapped: { large: 'large' } };
  const link = { e: ['a.one', 'b.two'], o: [{ scale: 2 }, { params: { n: 3 } }] };
  assert.deepEqual(rewriteLink(link, 'a.keep', 'b.two', plan), { e: ['a.one', 'a.keep'], o: [{ scale: 2 }, { params: { n: 3 }, variant: 'moved' }] });
  assert.deepEqual(rewriteLink({ e: 'b.two', o: { variant: 'large' } }, 'a.keep', 'b.two', plan).o, { variant: 'large' });
  assert.throws(() => rewriteLink({ e: 'b.two', o: { variant: 'gone' } }, 'a.keep', 'b.two', plan), /Unknown variant/);
});

test('blank frames, picture mismatch and identical defaults are refused', async (t) => {
  const blank = [Buffer.alloc(16)];
  assert.throws(() => compareFrames(blank, blank), /No visible/);
  assert.throws(() => compareFrames(blank, [Buffer.alloc(16, 255)]), /Picture mismatch/);
  const { root, keeper, member } = fixture(t);
  writeFileSync(join(root, fileOfEffect(member)), read(join(root, fileOfEffect(keeper))).replace(keeper, member));
  const before = snapshot(root);
  await assert.rejects(merge(root, keeper, member, { yes: true }), /Identical defaults/);
  assert.deepEqual(snapshot(root), before);
});

test('a late concurrent edit rolls back earlier replacements', (t) => {
  const { root, keeper, member } = fixture(t);
  const path = join(root, fileOfEffect(keeper)), before = read(path);
  assert.throws(() => install(root, [{ path, before, after: 'replacement' }, { path: join(root, fileOfEffect(member)), before: 'wrong', after: null }]), /Concurrent change/);
  assert.equal(read(path), before);
  assert.ok(existsSync(join(root, fileOfEffect(member))));
});

test('a preserved id beats a higher quality word match and supplies missing link settings', async () => {
  const id = 'fire.blue-spark', variant = 'small';
  const rows = [{ id: 'fire.first', title: 'First', quality: 0.4, variants: [variant], aliases: [id], aliasVariants: { [id]: variant } },
    { id: 'fire.blue-sparks', title: 'Blue spark', quality: 1 }];
  const input = { links: [{ id: 'old', k: ['small flash'], e: id, o: { scale: 2 }, p: 1 }] };
  const index = buildIndex(rows, input);
  assert.deepEqual(index.links[0].o, [{ scale: 2, variant }]);
  const pages = splitIndex(index, { registry: 'fixture', themes: [], elements: [] });
  const store = { manifest: JSON.parse(pages.get('manifest.json')), get: async (path) => JSON.parse(pages.get(path)) };
  for (const [match] of [rank(rows, id, { input }), await findIndexed(id, store)]) {
    assert.equal(match.effect, rows[0].id);
    assert.deepEqual(match.options, { variant });
  }
});

test('a missing locked listing aborts before any change', async (t) => {
  const { root, keeper, member } = fixture(t);
  writeFileSync(join(root, 'registry/pages.lock.json'), JSON.stringify({ paths: ['/effects/page/2/'], pageSize: 1, langs: [] }));
  const before = snapshot(root);
  await assert.rejects(merge(root, keeper, member, { yes: true }), /Lost published address/);
  assert.deepEqual(snapshot(root), before);
});

test('dry run changes nothing; applied alias plays, ranks, redirects and keeps current links', async (t) => {
  const { root, keeper, member } = fixture(t);
  const load = async (id) => {
    const path = join(root, fileOfEffect(id));
    return (await loadDefFromSource(read(path), path, { root })).def;
  };
  const original = await load(member);
  const before = snapshot(root);
  const dry = await merge(root, keeper, member);
  assert.deepEqual(snapshot(root), before);
  const { variant, comparison } = await merge(root, keeper, member, { yes: true });
  assert.equal(variant, dry.variant);
  assert.equal(comparison.mad, 0);
  assert.equal(comparison.over16, 0);
  assert.ok(!existsSync(join(root, fileOfEffect(member))));
  const def = await load(keeper);
  const draw = (effect, id, options = {}, styles) => {
    const vfx = createVfx({ effects: [effect], theme: neon, unit: 1, seed: 7, styles });
    vfx.play(id, { x: 0, y: 0, seed: 1, ...options });
    return [0.13, 0.35, 0.65].map((time) => { vfx.setTime(time); return digest(vfx.frame()); });
  };
  assert.deepEqual(draw(def, member), draw(original, member));
  assert.deepEqual(draw(def, member), draw(def, keeper, { variant }));
  assert.notDeepEqual(draw(def, member), draw(def, keeper));
  const styles = { [member]: { params: { waves: 0.9 } } };
  assert.deepEqual(draw(def, member, {}, styles), draw(original, member, {}, styles));
  assert.deepEqual(draw(def, keeper, {}, styles), draw(def, keeper));
  assert.deepEqual(draw(def, member, { variant: ['daybreak', 'doorway'] }), draw(original, member, { variant: ['daybreak', 'doorway'] }));
  const row = { ...def, variants: Object.keys(def.variants), params: Object.keys(def.params) };
  assert.deepEqual(rank([row], member)[0].options, { variant });
  const pages = splitIndex(buildIndex([row]), { registry: 'fixture', themes: [], elements: [] });
  const store = { manifest: JSON.parse(pages.get('manifest.json')), get: async (path) => JSON.parse(pages.get(path)) };
  assert.deepEqual((await findIndexed(member, store))[0].options, { variant });
  const page = formerPage(def, member, { prefix: 'zh/' });
  assert.ok(page.html.includes(`?variant=${variant}`));
  assert.ok(page.md.includes(`/zh/effects/${keeper.replace('.', '/')}/?variant=${variant}`));
  const tags = JSON.parse(read(join(root, 'registry/tags', `${keeper}.json`)));
  const terms = searchOf(tags).filter((r) => r.variant === variant).map((r) => r.text);
  for (const word of ['drifting shape', 'glinting shape', '移动形状']) assert.ok(terms.includes(word));
  const links = [...linkFiles(root)].flatMap((f) => f.links);
  assert.equal(links.length, 2);
  assert.ok(links.every((l) => isCurrent(root, l) && ![l.e].flat().includes(member)));
});
