// Tests of tools/migrate.mjs: the syntax-aware edit, the disc fix, published ids, and one whole migration on a
// throwaway library root holding a fixture effect.
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { ROOT } from './lib/evidence.mjs';
import { writeEffectIndex } from './lib/effects.mjs';
import { fixDiscHoles, migrate, publishedIds, readFields, setFields } from './migrate.mjs';

const DEF = `import { defineEffect } from '../../core/index.ts';
export default defineEffect({
  id: 'ambient.x',
  title: 'X',
  category: 'ambient',
  use: 'u',
  build(fx) {},
});
`;
const tmp = mkdtempSync(join(tmpdir(), 'migrate-test-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

test('fields go right after category, one per line, and a second run changes nothing', () => {
  const a = setFields(DEF, { kind: 'glow', objects: ['lamp', 'pole'] });
  assert.deepEqual(a.changed, ['kind', 'objects']);
  assert.match(a.src, /  category: 'ambient',\n  kind: 'glow',\n  objects: \['lamp', 'pole'\],\n  use: 'u',/);
  const b = setFields(a.src, { kind: 'glow', objects: ['lamp', 'pole'] });
  assert.equal(b.src, a.src);
  assert.deepEqual(b.changed, []);
  const c = setFields(a.src, { kind: 'rings', objects: [] });
  assert.match(c.src, /kind: 'rings',\n  objects: \[\],/);
  assert.deepEqual(readFields(c.src), { id: 'ambient.x', category: 'ambient', kind: 'rings', objects: [], aliases: undefined });
});

test('a definition written on one line gets its fields on that line; id, category and aliases are rewritten', () => {
  const one = "export default defineEffect({ id: 'ambient.x', category: 'ambient', use: 'u', build() {} });";
  const r = setFields(one, { kind: 'glow', objects: [], id: 'light.x', category: 'light', aliases: ['ambient.x'] });
  assert.equal(r.src, "export default defineEffect({ id: 'light.x', category: 'light', kind: 'glow', objects: [], aliases: ['ambient.x'], use: 'u', build() {} });");
  assert.throws(() => setFields('const a = 1;', { kind: 'glow' }), /no defineEffect/);
});

test('the disc fix sets hole -1 where hole is 0 or left out, and leaves what it cannot prove alone', () => {
  const src = [
    "fx.shape(disc, { name: 'a', p: { radius: 1, hole: 0 } });", // 1: written 0
    "fx.shape(disc, { name: 'b', p: { radius: 1 } });", // 2: left out
    "fx.shape(disc, { name: 'c' });", // 3: no p
    "fx.shape(disc, { ...base, name: 'd' });", // 4: spread may hold p
    "fx.shape(disc, { name: 'e', p: base });", // 5: p from elsewhere
    "fx.shape(disc, { name: 'f', p: { hole: 0.2 } });", // 6: a real donut
  ].join('\n');
  const r = fixDiscHoles(src, [1, 2, 3, 4, 5, 6].map((line) => ({ line, col: 4 })));
  const lines = r.src.split('\n');
  assert.equal(lines[0], "fx.shape(disc, { name: 'a', p: { radius: 1, hole: -1 } });");
  assert.equal(lines[1], "fx.shape(disc, { name: 'b', p: { radius: 1, hole: -1 } });");
  assert.equal(lines[2], "fx.shape(disc, { name: 'c', p: { hole: -1 } });");
  assert.equal(lines[3], "fx.shape(disc, { ...base, name: 'd' });");
  assert.equal(lines[4], "fx.shape(disc, { name: 'e', p: { ...base, hole: -1 } });");
  assert.equal(lines[5], "fx.shape(disc, { name: 'f', p: { hole: 0.2 } });");
  assert.deepEqual(r.fixed, [1, 2, 3, 5]);
  assert.deepEqual(r.skipped.map((s) => s.line), [4, 6]);
});

test('published ids come from the effect pages of a sitemap; an index is refused', () => {
  const sm = join(tmp, 'sm.xml');
  writeFileSync(sm, '<urlset><url><loc>https://example.org/effects/fire/torch/</loc></url><url><loc>https://example.org/ja/effects/ice/shard/</loc></url><url><loc>https://example.org/effects/page/2/</loc></url></urlset>');
  const { ids } = publishedIds(tmp, [sm]);
  assert.deepEqual([...ids].sort(), ['fire.torch', 'ice.shard']);
  writeFileSync(join(tmp, 'index.xml'), '<sitemapindex><sitemap><loc>x</loc></sitemap></sitemapindex>');
  assert.throws(() => publishedIds(tmp, [join(tmp, 'index.xml')]), /sitemap index/);
  assert.equal(publishedIds(tmp, []).ids, null);
});

test('a whole migration on a throwaway root: proof, disc fix, category move, refusals, idempotence', async () => {
  const root = join(tmp, 'lib');
  const id = 'ambient.fx-migrate-lamp';
  mkdirSync(join(root, 'effects', 'ambient'), { recursive: true });
  mkdirSync(join(root, 'registry', 'tags'), { recursive: true });
  mkdirSync(join(root, 'registry', 'gate'), { recursive: true });
  copyFileSync(join(ROOT, 'tools', 'fixtures', 'effects', 'ambient', 'fx-migrate-lamp.ts'), join(root, 'effects', 'ambient', 'fx-migrate-lamp.ts'));
  writeFileSync(join(root, 'registry', 'gate', `${id}.json`), '{"id":"ambient.fx-migrate-lamp","gate":0}\n');
  const tags = { v: 1, id, src: { 'effects/ambient/fx-migrate-lamp.ts': 'old' }, kind: 'glow', kind2: null, objects: ['lamp'], bare: 'y', cats: { y: ['light'], c: [] }, by: 'text:test', at: 'x', passes: 1, flags: [] };
  writeFileSync(join(root, 'registry', 'tags', `${id}.json`), JSON.stringify(tags));

  // Not a part; a drawn change without a fix.
  assert.match((await migrate(id, { root, objects: ['kettle'] })).refused, /not a part/);
  const dry = await migrate(id, { root });
  assert.equal(dry.ok, true);
  assert.equal(dry.drawn, 'unchanged');
  assert.equal(dry.samplesChanged, 0);
  assert.equal(readFileSync(join(root, 'effects', 'ambient', 'fx-migrate-lamp.ts'), 'utf8').includes("kind: 'glow'"), false, 'a dry run writes nothing');

  // The disc fix changes pixels and is reported; both disc layers are fixed.
  const fixed = await migrate(id, { root, fix: ['disc-hole'] });
  assert.equal(fixed.drawn, 'changed');
  assert.equal(fixed.disc.found, 2);
  assert.equal(fixed.disc.fixed.length, 2);
  assert.equal(fixed.disc.left, 0);

  // A category move needs to know what is published.
  assert.match((await migrate(id, { root, category: 'light' })).refused, /published/);
  const sm = join(tmp, 'pub.xml');
  writeFileSync(sm, `<urlset><url><loc>https://example.org/effects/ambient/fx-migrate-lamp/</loc></url></urlset>`);
  assert.match((await migrate(id, { root, category: 'light', published: [sm] })).refused, /is published/);
  writeFileSync(sm, '<urlset></urlset>');
  const index = join(root, 'effects', 'index.ts');
  writeEffectIndex({ root });
  assert.match(readFileSync(index, 'utf8'), /ambient\/fx-migrate-lamp\.ts/);
  const moved = await migrate(id, { root, category: 'light', published: [sm], fix: ['disc-hole'], write: true });
  assert.equal(moved.ok, true, moved.refused);
  assert.doesNotMatch(readFileSync(index, 'utf8'), /ambient\/fx-migrate-lamp\.ts/);
  assert.match(readFileSync(index, 'utf8'), /light\/fx-migrate-lamp\.ts/);
  const nf = join(root, 'effects', 'light', 'fx-migrate-lamp.ts');
  assert.equal(existsSync(join(root, 'effects', 'ambient', 'fx-migrate-lamp.ts')), false);
  const f = readFields(readFileSync(nf, 'utf8'));
  assert.deepEqual(f, { id: 'light.fx-migrate-lamp', category: 'light', kind: 'glow', objects: ['lamp'], aliases: ['ambient.fx-migrate-lamp'] });
  assert.equal(existsSync(join(root, 'registry', 'gate', 'light.fx-migrate-lamp.json')), true);
  const t = JSON.parse(readFileSync(join(root, 'registry', 'tags', 'light.fx-migrate-lamp.json'), 'utf8'));
  assert.equal(t.id, 'light.fx-migrate-lamp');
  assert.ok(t.src['effects/light/fx-migrate-lamp.ts']);

  // Again: nothing to change.
  const again = await migrate('light.fx-migrate-lamp', { root, fix: ['disc-hole'], write: true });
  assert.equal(again.fileChanged, false);
  assert.equal(again.drawn, 'unchanged');
  assert.equal(again.tags, 'unchanged');
});
