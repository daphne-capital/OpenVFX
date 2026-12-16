import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildMatcher, compile, compileDomain, RULES, draw } from './presets.mjs';
import { makeRoot, DOMAINS } from './fixtures/links/root.mjs';
import { hashOf, effectHash } from './lib/links.mjs';

test('compile is deterministic on three fixture domains and writes only changed files', async () => {
  delete process.env.OPENVFX_COMPILED;
  const root = makeRoot();
  const first = await compile({ root, workers: 1 });
  assert.equal(first.files, 3);
  const texts = DOMAINS.map((d) => readFileSync(join(root, 'registry', 'compiled', `${d.id}.json`), 'utf8'));
  const again = await compile({ root, workers: 1 });
  assert.equal(again.written, 0, 'nothing changed, nothing written');
  assert.deepEqual(DOMAINS.map((d) => readFileSync(join(root, 'registry', 'compiled', `${d.id}.json`), 'utf8')), texts);
  const m = buildMatcher({ root });
  assert.deepEqual(compileDomain(m, DOMAINS[0]), compileDomain(buildMatcher({ root }), DOMAINS[0]));
  const links = DOMAINS.flatMap((d) => compileDomain(m, d));
  const per = new Map();
  for (const l of links) {
    per.set(l.k, (per.get(l.k) ?? 0) + 1);
    assert.ok(RULES.includes(l.rule), l.rule);
    assert.equal(l.h, hashOf([l.e].flat().map((id) => effectHash(root, id)), l.o));
  }
  assert.ok([...per.values()].every((n) => n <= 3));
  // The idea named after an effect is that effect's own: first, objects left on.
  const own = links.find((l) => l.k === 'idea:alpha/flame-burst');
  assert.equal(own.rule, 'own');
  assert.equal(own.e, 'fire.flame-burst');
  assert.equal(own.o.objects, undefined);
  // Others have their object parts off, and colour words become colours.
  const ember = links.filter((l) => l.k === 'idea:alpha/ember-spray-burst');
  assert.equal(ember[0].e, 'fire.ember-spray');
  assert.equal(ember[0].o.objects, false);
  assert.deepEqual(ember[0].o.colors, ['#f2662a', '#f07a1c'], 'ember, then orange, in the order named');
  // Closed sets: three per category, each a member of it; cells carry their theme.
  const cat = JSON.parse(readFileSync(join(root, 'registry/compiled/sets/cat.json'), 'utf8')).links.filter((l) => l.k === 'cat:fire');
  assert.equal(cat.length, 3);
  assert.ok(cat.every((l) => l.e.startsWith('fire.') && l.rule === 'member'));
  const cell = JSON.parse(readFileSync(join(root, 'registry/compiled/sets/cell.json'), 'utf8')).links.filter((l) => l.k === 'cell:ice/pixel');
  assert.ok(cell.length && cell.every((l) => l.o.theme === 'pixel'));
  // Two kinds assigned to a family make a pair candidate.
  const assigned = { families: { hearth: ['spray', 'glow'] } };
  assert.ok(compileDomain(m, DOMAINS[0], assigned).some((l) => l.rule === 'pair' && Array.isArray(l.e) && l.o.length === 2));
});

test('a variant that hides all other layers keeps the prop when compiled', async () => {
  const root = makeRoot();
  const domain = structuredClone(DOMAINS[0]);
  domain.families[0].ideas[0].title = 'Soft gentle version soft gentle version ember spray burst';
  const indexPath = join(root, 'registry', 'index.json');
  const reg = JSON.parse(readFileSync(indexPath, 'utf8'));
  reg.effects.find((e) => e.id === 'fire.ember-spray').variants[0].about = 'soft gentle version ember spray burst';
  writeFileSync(indexPath, JSON.stringify(reg));
  writeFileSync(join(root, 'catalog', 'domains', 'alpha.json'), JSON.stringify(domain));
  const report = await compile({ root, workers: 1 });
  assert.equal(report.keptObjects, reg.effects.length);
  const links = JSON.parse(readFileSync(join(root, 'registry', 'compiled', 'alpha.json'), 'utf8')).links;
  const ember = links.find((l) => l.k.endsWith('/ember-spray-burst') && l.e === 'fire.ember-spray');
  assert.equal(ember.o.variant, 'soft');
  assert.equal(ember.o.objects, undefined);
});

test('draw plays a link without a browser', async () => {
  const res = await draw([{ k: 'head:heal', e: 'heal.aura', o: { colors: ['#3cb043'], objects: false } }, { k: 'head:x', e: 'nope.missing', o: {} }]);
  assert.equal(res[0].verdict, 'OK', res[0].notes.join('; '));
  assert.equal(res[1].verdict, 'ERROR');
});
