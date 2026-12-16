import assert from 'node:assert/strict';
import { test } from 'node:test';
import { join } from 'node:path';
import { mkdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { measure, checkLines, gapsOf, buildGapsOf, numbersText } from './coverage.mjs';
import { compile } from './presets.mjs';
import { makeRoot } from './fixtures/links/root.mjs';
import { linkFileText, linkHash } from './lib/links.mjs';

test('check fails on a planted gap and passes when it is covered', async () => {
  delete process.env.OPENVFX_COMPILED;
  const root = makeRoot();
  await compile({ root, workers: 1 });
  const cats = ['fire', 'heal', 'ice', 'impact', 'light', 'smoke', 'ui', 'water'];
  // Every category but "water" gets a link the reference judge accepted (p 0.9 >= 0.5).
  const audited = (c) => ({ k: `cat:${c}`, e: `${c === 'ui' ? 'ui.button-pulse' : `${c}.${{ fire: 'flame-burst', heal: 'heal-aura', ice: 'frost-shard', impact: 'hit-spark', light: 'lamp-glow', smoke: 'smoke-puff', water: 'water-splash' }[c]}`}`, o: {}, g: 'y', j: 'audit:strong' });
  const links = cats.filter((c) => c !== 'water').map(audited).map((l) => ({ ...l, h: linkHash(root, l.e, l.o) }));
  mkdirSync(join(root, 'keywords', 'links'), { recursive: true });
  writeFileSync(join(root, 'keywords', 'links', 'cat.json'), linkFileText(links));
  let m = await measure(root);
  let lines = checkLines(m);
  assert.equal(lines.length, 1, lines.join('\n'));
  assert.match(lines[0], /uncovered cat: 1 of 8 .*cat:water/);
  assert.equal(gapsOf(m).gaps[0].k, 'cat:water', 'required gaps rank first');
  assert.ok(gapsOf(m).gaps[0].unjudged > 0);
  assert.deepEqual(buildGapsOf(gapsOf(m)).gaps, [], 'a gap with unjudged candidates goes to judging, not to building');
  const judgedOut = { ...gapsOf(m), gaps: gapsOf(m).gaps.map((g) => ({ ...g, unjudged: 0 })) };
  assert.equal(buildGapsOf(judgedOut).gaps[0].k, 'cat:water');
  assert.ok(numbersText(m).split('\n').length <= 25);
  // A text "y" alone is worth too little to cover it; an audit "y" covers it.
  const water = audited('water');
  writeFileSync(join(root, 'keywords', 'links', 'cat.json'), linkFileText([...links, { ...water, j: 'text:haiku', h: linkHash(root, water.e, {}) }]));
  assert.equal(checkLines(await measure(root)).length, 1);
  writeFileSync(join(root, 'keywords', 'links', 'cat.json'), linkFileText([...links, { ...water, h: linkHash(root, water.e, {}) }]));
  m = await measure(root);
  assert.deepEqual(checkLines(m), []);
  assert.equal(m.idea.keywords, 9);
  // A missing tags record is an untagged effect.
  unlinkSync(join(root, 'registry', 'tags', 'fire.flame-burst.json'));
  assert.match(checkLines(await measure(root)).join('\n'), /untagged cat: 1 effect/);
});

test('a stale judged link falls back to the compiled prior', async () => {
  const root = makeRoot();
  const l = { k: 'cat:fire', e: 'fire.flame-burst', o: {}, g: 'y', j: 'audit:strong', h: 'ffffffffffff' };
  mkdirSync(join(root, 'keywords', 'links'), { recursive: true });
  writeFileSync(join(root, 'keywords', 'links', 'cat.json'), linkFileText([l]));
  const m = await measure(root);
  assert.equal(m.judged.stale, 1);
  assert.ok(m.sets.cat.gaps.some((g) => g.k === 'cat:fire'));
});

test('a link the resolver cannot serve never counts towards coverage', async () => {
  const root = makeRoot();
  const file = join(root, 'registry', 'index.json');
  const registry = JSON.parse(readFileSync(file, 'utf8'));
  const e = 'fire.flame-burst';
  registry.effects.find((effect) => effect.id === e).quality = 0;
  writeFileSync(file, JSON.stringify(registry));
  const l = { k: 'cat:fire', e, o: {}, g: 'y', j: 'audit:strong', h: linkHash(root, e, {}) };
  mkdirSync(join(root, 'keywords', 'links'), { recursive: true });
  writeFileSync(join(root, 'keywords', 'links', 'cat.json'), linkFileText([l]));
  const m = await measure(root);
  assert.equal(m.sets.cat.covered, 0);
  assert.equal(m.best.get(l.k)?.p, 0);
  const gaps = gapsOf(m).gaps.map((g) => g.k);
  assert.equal(gaps.length, new Set(gaps).size);
});
