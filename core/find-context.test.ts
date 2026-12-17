import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { buildIndex, findIndexed, playCode, rank, splitIndex } from './find.ts';
import type { FindManifest, FindOptions, FindRow, FindStore, IndexInput, Match } from './find.ts';

const themes = ['neon', 'toon', 'pixel'];
const rows: FindRow[] = [
  { id: 'glow.a', title: 'Glow', fit: { view: { top: 'n', iso: 'c' }, look: { real: 'n' }, themes: { pixel: 'n' } } },
  { id: 'glow.b', title: 'Glow', quality: 0.98, fit: { view: { top: 'c' }, size: { tiny: 'n' }, themes: { toon: 'n' } } },
  { id: 'glow.c', title: 'Glow', quality: 0.95, fit: { view: { top: 'y' }, backdrop: { light: 'n' } } },
  { id: 'glow.d', title: 'Glow', quality: 0.8 },
];
const ids = (matches: Match[]) => matches.map((m) => m.id);
const split = (data: FindRow[], input: IndexInput = {}) => splitIndex(buildIndex(data, input), { registry: 'fixture', themes, elements: [], page: 1 });
function store(files: Map<string, string>, reads: string[] = []): FindStore {
  return {
    manifest: JSON.parse(files.get('manifest.json')!) as FindManifest,
    get: async (path) => { reads.push(path); return JSON.parse(files.get(path)!); },
  };
}

async function both(query: string, opts: FindOptions, data = rows, input: IndexInput = {}) {
  const matches = rank(data, query, { ...opts, themes, prefix: false, input });
  assert.deepEqual(await findIndexed(query, store(split(data, input)), opts), matches);
  return matches;
}

describe('context search', () => {
  test('n and c demote without filtering, y and unknown are neutral; p and q still describe the same match', async () => {
    const ordinary = await both('glow', {});
    const profiled = await both('glow', { profile: { view: 'top' } });
    assert.deepEqual(ids(ordinary), ['glow.a', 'glow.b', 'glow.c', 'glow.d']);
    assert.deepEqual(ids(profiled), ['glow.c', 'glow.b', 'glow.d', 'glow.a']);
    for (const { profile, ...m } of profiled) assert.deepEqual(m, ordinary.find((r) => r.id === m.id));
    const neutral = { view: 'side', quality: 'low', backdrop: 'auto' } as const;
    assert.deepEqual(ids(await both('glow', { profile: { ...neutral, size: 12 } })), ids(ordinary));
    assert.deepEqual(ids(await both('glow', { profile: { ...neutral, size: 8 } })), ['glow.a', 'glow.c', 'glow.d', 'glow.b']);
    const ungraded = rows.map((r) => ({ ...r, fit: { ...r.fit, size: undefined } }));
    assert.deepEqual(ids(await both('glow', { profile: { ...neutral, size: 8 } }, ungraded)), ids(ordinary));
    assert.equal((await both('other', { profile: { view: 'top' } }))[0]?.kind, 'kind');
    assert.equal((await both('glow', { profile: { view: 'top' } }, rows.slice(0, 1)))[0]?.effect, 'glow.a');
  });

  test('pixel sizes use the profile thresholds and keep the original size on the match', async () => {
    const data = [
      { id: 'glow.a', title: 'Glow', fit: { size: { tiny: 'n' } } },
      { id: 'glow.b', title: 'Glow', fit: { size: { huge: 'n' } } },
      { id: 'glow.c', title: 'Glow' },
    ] satisfies FindRow[];
    for (const size of ['tiny', 0, 8, 11.99, 12, 32, 80, 159.99, 160, 320, 'huge', -1, Infinity, NaN] as const) {
      const matches = await both('glow', { profile: { size } }, data);
      const expected = ['tiny', 0, 8, 11.99].includes(size) ? ['glow.b', 'glow.c', 'glow.a']
        : ['huge', 160, 320].includes(size) ? ['glow.a', 'glow.c', 'glow.b'] : ['glow.a', 'glow.b', 'glow.c'];
      assert.deepEqual(ids(matches), expected, String(size));
      assert.equal(matches[0]?.profile?.size, size);
    }
  });

  test('an ungraded answer beyond the first page batch can win even at limit one', async () => {
    const profile = { look: 'real', size: 'tiny', backdrop: 'light' } as const;
    assert.deepEqual(ids(await both('glow', { limit: 1, profile })), ['glow.d']);
    assert.deepEqual(ids(await both('glow', { profile: { view: 'iso' } })), ['glow.b', 'glow.c', 'glow.a', 'glow.d']);
    assert.deepEqual(ids(await both('glow', { limit: 0, profile })), []);
  });

  test('a theme only counts with a profile; options override the profile, then words, then a link', async () => {
    assert.equal((await both('pixel glow', {}))[0]?.id, 'glow.a');
    assert.equal((await both('pixel glow', { profile: {} }))[0]?.id, 'glow.b');
    assert.equal((await both('glow', { profile: { theme: 'pixel' } }))[0]?.id, 'glow.b');
    const [first] = await both('pixel glow', { profile: { theme: 'pixel' }, theme: 'toon' });
    assert.equal(first?.id, 'glow.a');
    assert.equal(first?.options.theme, 'toon');
    const input: IndexInput = { links: [{ id: 'head:glow', k: ['glow'], e: 'glow.a', o: { theme: 'pixel' }, level: 'judged', p: 1 }] };
    assert.equal((await both('glow', { profile: {} }, rows, input)).at(-1)?.id, 'head:glow');
    assert.equal((await both('toon glow', { profile: {} }, rows, input))[0]?.id, 'head:glow');
  });

  test('the worse half of a pair counts and duplicates cannot use up the limit', async () => {
    const input: IndexInput = { links: [
      { id: 'pair', e: ['glow.c', 'glow.a'], k: ['glow'], p: 1, level: 'judged' },
      { id: 'duplicate', e: 'glow.c', k: ['glow'], p: 0.9, level: 'judged' },
    ] };
    assert.equal((await both('glow', {}, rows, input))[0]?.id, 'pair');
    const matches = await both('glow', { profile: { view: 'top' }, limit: 5 }, rows, input);
    assert.deepEqual(ids(matches), ['duplicate', 'glow.b', 'glow.d', 'pair', 'glow.a']);
    assert.equal(matches[3]?.p, 1);
    assert.match(playCode(matches[3]!), /profile: \{"view":"top"\}[^]*fx\.compose\(/);
    assert.doesNotMatch(playCode(rank(rows, 'glow')[0]!), /profile/);
  });

  test('no profile never reads fit; missing grades are optional, not missing postings', async () => {
    const files = split(rows);
    const reads: string[] = [];
    const s = store(files, reads);
    const expected = await findIndexed('pixel glow', s);
    assert.equal(reads.some((path) => path.startsWith('fit/')), false);
    assert.deepEqual(await findIndexed('pixel glow', s, { theme: 'toon' }), expected);
    files.delete(`fit/${s.manifest.revision}.json`);
    const got = await findIndexed('pixel glow', s, { profile: { view: 'top' } });
    assert.deepEqual(got.map(({ profile, ...m }) => m), expected);
    assert.equal(reads.filter((path) => path.startsWith('fit/')).length, 1);
    await assert.rejects(findIndexed('glow', { ...s, get: async () => { throw new Error('missing bucket'); } }, { profile: {} }), /missing bucket/);
  });

  test('grades do not change v1 rows, buckets or the manifest schema', () => {
    const before = split(rows.map(({ fit, ...row }) => row));
    const after = split(rows);
    for (const [path, text] of before) if (/^[etl]\//.test(path)) assert.equal(after.get(path), text);
    const { revision, ...manifest } = store(before).manifest;
    const { revision: next, ...other } = store(after).manifest;
    assert.notEqual(revision, next);
    assert.deepEqual(manifest, other);
    assert.ok(after.has(`fit/${next}.json`));
    assert.equal(before.has(`fit/${revision}.json`), false);
  });
});
