import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { buildIndex, splitIndex } from '../core/find.ts';
import { createKeywords } from '../hosts/lib/keywords.ts';
import { effectFile, fileHash } from './lib/evidence.mjs';
import { buildKeywords, KEYWORD_DIR } from './lib/keywords.mjs';
import { searchFit } from './lib/search-fit.mjs';
import { main } from './vfx.mjs';

const rows = [{ id: 'glow.a', title: 'Glow' }, { id: 'glow.b', title: 'Glow' }];
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'openvfx-find-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (path, value) => {
    const file = join(root, 'registry', path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(value));
  };
  const read = (path) => JSON.parse(readFileSync(join(root, 'registry', KEYWORD_DIR, path), 'utf8'));
  const cli = async (...args) => {
    let result;
    assert.equal(await main(['find', 'glow', '--json', '--from', root, ...args], (text) => { result = JSON.parse(text); }), 0);
    return result;
  };
  const tags = { themes: { neon: 'y', toon: 'c', pixel: 'n', unknown: 'x' } };
  const file = effectFile(rows[0].id);
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), 'glow');
  const src = { [file]: fileHash(root, file) };
  write('fit/glow.a.json', { src, view: { top: 'n', side: 'y', iso: 'x' }, metadata: 'not public' });
  write('tags/glow.a.json', tags);
  const themes = ['neon', 'pixel', 'toon'];
  const fit = searchFit(root, 'glow.a', tags, undefined, { themes });
  write('index.json', { name: 'openvfx', format: 1, themes, effects: [{ ...rows[0], fit }, rows[1]] });
  return { root, write, read, cli, src };
}

test('the registry fallback and the split CLI play the profiled result; JSON and flags agree', async (t) => {
  const { root, cli } = fixture(t);
  const profile = { view: 'top', look: 'real', size: 32, backdrop: 'dark', ambient: '#aabbcc', quality: 'mid' };
  const args = ['--profile', JSON.stringify(profile), '--code'];
  const fallback = await cli(...args);
  assert.equal(fallback.matches[0].effect, 'glow.b');
  assert.equal(fallback.revision, undefined);
  const build = await buildKeywords({ root });
  const byFlags = await cli('--view', 'top', '--look', 'real', '--size', '32', '--backdrop', 'dark', '--ambient', '#aabbcc', '--quality', 'mid', '--code');
  assert.equal(byFlags.revision, build.revision);
  assert.deepEqual(byFlags.matches, fallback.matches);
  assert.deepEqual(await cli(...args), byFlags);
  const usual = await cli('--code');
  assert.equal(usual.matches[0].effect, 'glow.a');
  assert.doesNotMatch(usual.code, /profile/);
  assert.equal((await cli('--profile', '{"view":"top"}', '--view', 'side')).matches[0].effect, 'glow.a');
  assert.equal((await cli('--profile', '{}', '--theme', 'pixel')).matches[0].effect, 'glow.b');
  const plays = [];
  const mounts = [];
  runInNewContext(byFlags.code.split('<script>')[1].split('</script>')[0], {
    document: { getElementById: () => ({}) },
    OpenVFX: { mountCanvas: (_, o) => {
      mounts.push(o.profile);
      return { start() {}, vfx: { play: (id) => plays.push(id) } };
    } },
  });
  assert.deepEqual(JSON.parse(JSON.stringify(mounts)), [profile]);
  assert.deepEqual(plays, ['glow.b']);
  for (const bad of [['--profile', 'oops'], ['--profile', '[]'], ['--view', 'up'], ['--size', '-2'], ['--profile', '{"ambient":"bright"}']]) {
    await assert.rejects(cli(...bad), { code: 2 });
  }
});

test('the browser forwards the profile, fetches grades only on demand and reuses them', async (t) => {
  const { root, read } = fixture(t);
  await buildKeywords({ root });
  const fetched = [];
  const api = createKeywords({
    from: 'https://registry.test/dist/v0/openvfx.js', effects: rows, themes: [], elements: [],
    fetch: async (url) => {
      const path = url.split('/k/v1/')[1];
      fetched.push(path);
      return { ok: true, json: async () => read(path) };
    },
  });
  assert.equal((await api.find('pixel glow'))[0].effect, 'glow.a');
  assert.ok(!fetched.some((p) => p.startsWith('fit/')));
  assert.equal((await api.find('glow', { profile: { view: 'top' }, limit: 1 }))[0].effect, 'glow.b');
  assert.equal((await api.find('glow', { profile: {}, theme: 'pixel' }))[0].effect, 'glow.b');
  const fx = { play: (effect) => effect.id };
  assert.equal(await api.play(fx, 'glow', { theme: { id: 'pixel' } }, { profile: {} }), 'glow.b');
  assert.equal(fetched.filter((p) => p.startsWith('fit/')).length, 1);
});

test('play by words sequences clauses, composes pairs and falls back to the first effect', async () => {
  const effects = [{ id: 'light.ray', title: 'Ray', timing: 'loop', duration: 2, elemental: true, target: true },
    { id: 'light.ring', title: 'Ring', needs: ['text'] }];
  const links = [{ id: 'head:duet', k: ['duet'], e: effects.map((e) => e.id), o: [{ scale: 1.5 }, { speed: 2 }], p: 1, level: 'judged' }];
  const files = splitIndex(buildIndex(effects, { links }), { registry: 'local', themes: ['pixel'], elements: ['ice'], buckets: 16, page: 2 });
  const theme = { id: 'pixel' }, element = { id: 'ice' };
  const api = createKeywords({ from: 'https://registry.test/dist/v0/openvfx.js', effects, themes: [theme], elements: [element],
    fetch: async (url) => ({ ok: true, json: async () => JSON.parse(files.get(url.split('/k/v1/')[1])) }) });
  const place = { x: 5, y: 10, z: 1, text: '+5', target: [20, 10] };
  const options = { ...place, scale: 3 };
  const query = 'pixel icy ray then ring';
  for (const add of [true, false]) {
    const [ray, ring] = add ? effects.map((e) => e.id) : effects;
    const fx = {
      ...(add ? { add: (defs) => assert.deepEqual(defs, effects) } : {}),
      play: (effect, style) => ({ method: 'play', effect, style }),
      compose(steps, shared) { assert.equal(this, fx); assert.equal(shared, options); return { method: 'compose', steps }; },
      sequence(steps, shared) { assert.equal(this, fx); assert.equal(shared, options); return { method: 'sequence', steps }; },
    };
    assert.deepEqual(await api.play(fx, query, options), { method: 'sequence', steps: [
      { ...place, effect: ray, theme, element, after: 'end' }, { ...place, effect: ring, theme, after: 2 },
    ] });
    assert.deepEqual(await api.play(fx, 'duet', options), { method: 'compose', steps: [
      { ...place, effect: ray, scale: 1.5 }, { ...place, effect: ring, speed: 2 },
    ] });
    delete fx.sequence;
    assert.deepEqual(await api.play(fx, query, options), { method: 'play', effect: ray, style: { theme, element, ...options } });
  }
});

test('a new registered theme is graded, but unknown themes and invalid grades are not indexed', async (t) => {
  const { root, write, read, cli } = fixture(t);
  write('index.json', { name: 'openvfx', format: 1, themes: ['ink', 'toon'], effects: rows });
  write('tags/glow.a.json', { themes: { ink: 'n', toon: 'x', neon: 'n' } });
  const { revision } = await buildKeywords({ root });
  assert.deepEqual(read(`fit/${revision}.json`)['glow.a'].themes, { ink: 'n' });
  assert.equal((await cli('--profile', '{}', '--theme', 'ink')).matches[0].effect, 'glow.b');
  assert.equal((await cli()).matches[0].effect, 'glow.a');
});

test('a standalone registry carries grades even without the source records', async (t) => {
  const { root, cli } = fixture(t);
  for (const dir of ['fit', 'tags']) rmSync(join(root, 'registry', dir), { recursive: true });
  await buildKeywords({ root });
  assert.equal((await cli('--view', 'top')).matches[0].effect, 'glow.b');
  assert.equal((await cli('--profile', '{"theme":"pixel"}')).matches[0].effect, 'glow.b');
});

test('a grade alone changes revision; the optional file is repaired, pinned and pruned with it', async (t) => {
  const { root, read, write, cli, src } = fixture(t);
  const first = await buildKeywords({ root });
  const unprofiled = await cli();
  const path = `fit/${first.revision}.json`;
  const disk = join(root, 'registry', KEYWORD_DIR, path);
  assert.deepEqual(read(path), { 'glow.a': { view: { top: 'n', side: 'y' }, themes: { neon: 'y', toon: 'c', pixel: 'n' } } });
  assert.equal((await buildKeywords({ root })).changed, false);
  rmSync(disk);
  assert.equal((await cli('--view', 'top')).matches[0].effect, 'glow.a');
  assert.equal((await buildKeywords({ root })).written, 1);
  write('fit/glow.a.json', { src, fit: { view: { top: 'y' } } });
  const second = await buildKeywords({ root });
  assert.notEqual(first.revision, second.revision);
  assert.equal((await cli('--view', 'top')).matches[0].effect, 'glow.a');
  assert.equal(unprofiled.revision, first.revision);
  assert.deepEqual(await cli('--revision', first.revision), unprofiled);
  assert.equal((await cli('--view', 'top', '--revision', first.revision)).matches[0].effect, 'glow.b');
  await buildKeywords({ root, keep: 1 });
  assert.equal(existsSync(disk), false);
  assert.equal(read(`fit/${second.revision}.json`)['glow.a'].view.top, 'y');
});

test('screen-only axes are absent and neutral; relative grades do not inherit the dark backdrop grade', async (t) => {
  const { root, write, cli, read } = fixture(t);
  // Grade rows from measured records, pinned to the test sources rather than the live effect files.
  const measured = [
    { id: 'teleport.shadow-step', quality: 1, fit: {
      backdrop: { dark: 'c', light: 'y' }, view: { side: 'y', top: 'y' }, size: { tiny: 'c', huge: 'y' }, speed: { slow: 'y', fast: 'y' },
    } },
    { id: 'screen.gold-freeze-frame', quality: 0.99, fit: { backdrop: { dark: 'y', light: 'y' } } },
    { id: 'ambient.loading-states', quality: 0.98, fit: {
      backdrop: { dark: 'y', light: 'y' }, view: { side: 'y', top: 'y' }, size: { tiny: 'y', huge: 'y' }, speed: { slow: 'y', fast: 'y' },
    } },
  ];
  const effects = measured.map(({ id, quality, fit }) => {
    const file = effectFile(id);
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), id);
    write(`fit/${id}.json`, { v: 1, id, src: { [file]: fileHash(root, file) }, by: 'measure', fit });
    return { id, title: 'Glow', quality, fit: searchFit(root, id) };
  });
  write('index.json', { name: 'openvfx', format: 1, themes: [], effects });
  const ids = measured.map((r) => r.id);
  const order = async (...args) => (await cli(...args)).matches.map((m) => m.effect);
  const check = async () => {
    assert.deepEqual(await order(), ids);
    assert.deepEqual(await order('--view', 'top', '--size', 'huge'), ids);
    assert.deepEqual(await order('--backdrop', 'dark'), [ids[1], ids[2], ids[0]]);
    assert.deepEqual(await order('--size', 'tiny'), [ids[1], ids[2], ids[0]]);
    assert.deepEqual(await order('--size', '8'), [ids[1], ids[2], ids[0]]);
    assert.deepEqual(await order('--size', '12'), ids);
  };
  await check();
  const { revision, warnings } = await buildKeywords({ root });
  assert.deepEqual(warnings, []);
  assert.deepEqual(read(`fit/${revision}.json`), Object.fromEntries(measured.map(({ id, fit }) => [id, fit])));
  await check();
});

test('bad fit JSON warns once, drops cached context grades and keeps independent theme grades', async (t) => {
  const { root, read, cli } = fixture(t);
  writeFileSync(join(root, 'registry/fit/glow.a.json'), '{');
  const { revision, warnings } = await buildKeywords({ root });
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /^registry\/fit\/glow\.a\.json: /);
  assert.deepEqual(read(`fit/${revision}.json`)['glow.a'], { themes: { neon: 'y', toon: 'c', pixel: 'n' } });
  assert.equal((await cli('--view', 'top')).matches[0].effect, 'glow.a');
});

test('a change in either measured source invalidates the cached grades with one warning per record', async (t) => {
  const { root, write, read, src } = fixture(t);
  const role = 'registry/roles/glow.a.json';
  write('roles/glow.a.json', { parts: [] });
  const sources = { ...src, [role]: fileHash(root, role) };
  write('fit/glow.a.json', { v: 1, id: 'glow.a', src: sources, fit: { view: { top: 'n' } } });
  const first = await buildKeywords({ root });
  assert.deepEqual(first.warnings, []);
  assert.equal(read(`fit/${first.revision}.json`)['glow.a'].view.top, 'n');
  for (const path of [role, effectFile('glow.a')]) {
    const original = readFileSync(join(root, path));
    writeFileSync(join(root, path), 'changed');
    const { revision, warnings } = await buildKeywords({ root });
    assert.deepEqual(warnings, [`registry/fit/glow.a.json: stale: ${path}`]);
    writeFileSync(join(root, path), original);
    assert.notEqual(revision, first.revision);
    assert.deepEqual(read(`fit/${revision}.json`)['glow.a'], { themes: { neon: 'y', toon: 'c', pixel: 'n' } });
  }
});
