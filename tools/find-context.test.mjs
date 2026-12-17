import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { createKeywords } from '../hosts/lib/keywords.ts';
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
  write('fit/glow.a.json', { view: { top: 'n', side: 'y', iso: 'x' }, metadata: 'not public' });
  write('tags/glow.a.json', tags);
  const fit = searchFit(root, 'glow.a', tags);
  write('index.json', { name: 'openvfx', format: 1, themes: ['neon', 'pixel', 'toon'], effects: [{ ...rows[0], fit }, rows[1]] });
  return { root, write, read, cli };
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

test('a standalone registry carries grades even without the source records', async (t) => {
  const { root, cli } = fixture(t);
  for (const dir of ['fit', 'tags']) rmSync(join(root, 'registry', dir), { recursive: true });
  await buildKeywords({ root });
  assert.equal((await cli('--view', 'top')).matches[0].effect, 'glow.b');
  assert.equal((await cli('--profile', '{"theme":"pixel"}')).matches[0].effect, 'glow.b');
});

test('a grade alone changes revision; the optional file is repaired, pinned and pruned with it', async (t) => {
  const { root, read, write, cli } = fixture(t);
  const first = await buildKeywords({ root });
  const path = `fit/${first.revision}.json`;
  const disk = join(root, 'registry', KEYWORD_DIR, path);
  assert.deepEqual(read(path), { 'glow.a': { view: { top: 'n', side: 'y' }, themes: { neon: 'y', toon: 'c', pixel: 'n' } } });
  assert.equal((await buildKeywords({ root })).changed, false);
  rmSync(disk);
  assert.equal((await cli('--view', 'top')).matches[0].effect, 'glow.a');
  assert.equal((await buildKeywords({ root })).written, 1);
  write('fit/glow.a.json', { fit: { view: { top: 'y' } } });
  const second = await buildKeywords({ root });
  assert.notEqual(first.revision, second.revision);
  assert.equal((await cli('--view', 'top')).matches[0].effect, 'glow.a');
  assert.equal((await cli('--view', 'top', '--revision', first.revision)).matches[0].effect, 'glow.b');
  await buildKeywords({ root, keep: 1 });
  assert.equal(existsSync(disk), false);
  assert.equal(read(`fit/${second.revision}.json`)['glow.a'].view.top, 'y');
});
