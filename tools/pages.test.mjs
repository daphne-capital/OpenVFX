import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { bestLinks, checkLock, domainPage, lockText, makeLock, readSitemap, sitemapUrls, snippet, writeCatalog } from './pages.mjs';

const LANGS = ['en', 'zh', 'fr'];

test('page matches honour the most trusted judge and the quality of both effects', () => {
  const base = { k: 'cat:fire', e: 'fire.wall', o: {}, h: 'f' };
  const text = { ...base, j: 'text:small', g: 'y' };
  const rejection = { ...base, j: 'audit:strong', g: 'n' };
  for (const list of [[text, rejection], [rejection, text]]) {
    assert.equal(bestLinks(list, [{ ...base, rule: 'member' }], {}, () => 1).size, 0);
  }
  const pair = { ...text, e: ['fire.wall', 'fire.glow'], j: 'audit:strong' };
  assert.equal(bestLinks([pair], [], {}, () => 0.5).get(base.k).q, 0.25);
  assert.equal(bestLinks([pair], [], {}, (id) => id === 'fire.glow' ? 0 : 1).size, 0);
});

const world = {
  effects: [
    { id: 'fire.wall', category: 'fire', elemental: true, aliases: [] },
    { id: 'impact.hit', category: 'impact', elemental: false, aliases: ['slash.hit'] },
    { id: 'impact.big', category: 'impact', elemental: false },
  ],
  categories: ['fire', 'impact', 'slash'],
  themes: ['neon'],
  elements: ['fire'],
  hosts: ['canvas', 'feel'],
  genres: [{ id: 'arpg', categories: ['impact'] }],
  languages: LANGS,
};
const urls = (paths) => paths.flatMap((p) => [`https://x.test${p}`, `https://x.test/zh${p}`, `https://x.test/fr${p}`]);

test('sitemap index is followed to its parts', async () => {
  const files = {
    'i.xml': '<sitemapindex><sitemap><loc>a.xml</loc></sitemap><sitemap><loc>b.xml</loc></sitemap></sitemapindex>',
    'a.xml': '<urlset><url><loc>https://x.test/</loc></url></urlset>',
    'b.xml': '<urlset><url><loc>https://x.test/zh/map/</loc></url></urlset>',
  };
  assert.equal(readSitemap(files['i.xml']).index, true);
  assert.deepEqual(await sitemapUrls(['i.xml'], async (f) => files[f]), ['https://x.test/', 'https://x.test/zh/map/']);
});

test('lock stores each path once with its languages, and the published effect ids', () => {
  const lock = makeLock([...urls(['/', '/effects/fire/wall/', '/effects/page/2/']), 'https://x.test/map/'], { languages: LANGS });
  assert.equal(lock.addresses, 10);
  assert.deepEqual(lock.paths, ['/', '/effects/fire/wall/', '/effects/page/2/', '/map/']);
  assert.deepEqual(lock.partial, { '/map/': ['en'] });
  assert.deepEqual(lock.effects, ['fire.wall']);
  assert.equal(lock.pageSize, 1); // one effect page over two listing pages
  assert.deepEqual(JSON.parse(lockText(lock)), lock);
});

test('check: kept, alias-redirected, gone, and pages beyond a shorter listing', () => {
  const lock = { v: 1, addresses: 0, langs: ['en', 'zh'], pageSize: 2, paths: ['/', '/effects/fire/wall/', '/effects/slash/hit/', '/effects/ice/gone/', '/categories/impact/', '/styles/neon/page/2/', '/genres/arpg/page/2/', '/elements/fire/page/2/', '/matrix/neon-fire/', '/matrix/canvas-neon/'] };
  const r = checkLock(lock, world);
  assert.equal(r.redirected, 1);
  assert.deepEqual(r.missing.map((m) => m.path), ['/effects/ice/gone/', '/genres/arpg/page/2/', '/elements/fire/page/2/']);
  const r2 = checkLock({ ...lock, langs: ['en', 'de'], paths: ['/'] }, world);
  assert.deepEqual(r2.missing.map((m) => m.path), ['/de/']);
});

test('catalog page: a match only at p >= threshold, otherwise "no match yet"; snippet plays the link', () => {
  const domain = { id: 'd', title: 'D', summary: 's', families: [{ id: 'f', title: 'F', ideas: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' }] }] };
  const calibration = { judges: { 'text:m': { y: { p: 0.6 }, c: { p: 0.1 } } }, compiled: { words: { p: 0.3 } } };
  const page = domainPage(domain, {
    kinds: { families: { f: ['burst'] } },
    judged: [{ k: 'idea:d/a', e: 'fire.wall', o: { theme: 'neon', scale: 2 }, g: 'y', j: 'text:m', h: 'x' }, { k: 'idea:d/b', e: 'impact.hit', g: 'c', j: 'text:m', h: 'y' }],
    compiled: [{ k: 'idea:d/c', e: 'impact.big', o: {}, rule: 'words', h: 'z' }],
    calibration, quality: (id) => (id === 'gone' ? null : 1), threshold: 0.5,
  });
  assert.equal(page.families[0].kind, 'burst');
  assert.equal(page.matched, 1);
  assert.equal(page.families[0].ideas[0].match.snippet, 'fx.play("fire.wall", { x, y, theme: OpenVFX.neon, "scale":2 });');
  assert.equal(page.families[0].ideas[1].text, 'no match yet');
  assert.equal(page.families[0].ideas[2].match, null);
  assert.equal(snippet({ e: ['a.b', 'c.d'], o: [{}, { speed: 2 }] }), 'fx.play("a.b", { x, y });\nfx.play("c.d", { x, y, "speed":2 });');
});

test('catalog files are written only when changed', () => {
  const root = mkdtempSync(join(tmpdir(), 'pages-'));
  try {
    mkdirSync(join(root, 'catalog', 'domains'), { recursive: true });
    mkdirSync(join(root, 'registry'), { recursive: true });
    writeFileSync(join(root, 'catalog', 'domains', 'd.json'), JSON.stringify({ id: 'd', title: 'D', families: [{ id: 'f', title: 'F', ideas: [{ id: 'a', title: 'A' }] }] }));
    writeFileSync(join(root, 'registry', 'index.json'), JSON.stringify({ effects: [] }));
    const first = writeCatalog({ root });
    const file = join(root, 'registry', 'pages', 'catalog', 'd.json');
    const before = statSync(file).mtimeMs;
    const second = writeCatalog({ root });
    assert.deepEqual([first.written, second.written], [1, 0]);
    assert.equal(statSync(file).mtimeMs, before);
    assert.equal(JSON.parse(readFileSync(file, 'utf8')).families[0].ideas[0].text, 'no match yet');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('a stale judged link is left out and the compiled candidate stands in', () => {
  const domain = { id: 'd', families: [{ id: 'f', ideas: [{ id: 'a', title: 'A' }] }] };
  const calibration = { judges: { 'text:m': { y: { p: 0.9 } } }, compiled: { words: { p: 0.6 } } };
  const judged = [{ k: 'idea:d/a', e: 'fire.wall', g: 'y', j: 'text:m', h: 'old' }];
  const compiled = [{ k: 'idea:d/a', e: 'impact.big', rule: 'words', h: 'new' }];
  const stale = [];
  const page = domainPage(domain, { judged, compiled, calibration, quality: () => 1, threshold: 0.5, current: (l) => l.h !== 'old', stale });
  assert.equal(page.families[0].ideas[0].match.e, 'impact.big');
  assert.equal(page.families[0].ideas[0].match.p, 0.6);
  assert.deepEqual(stale, judged);
  const fresh = domainPage(domain, { judged, compiled, calibration, quality: () => 1, threshold: 0.5 });
  assert.equal(fresh.families[0].ideas[0].match.e, 'fire.wall');
});
