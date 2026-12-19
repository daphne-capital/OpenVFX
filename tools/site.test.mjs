// Tests for tools/site.mjs and tools/lib/site-seo.mjs: multi-page SEO structure, sitemap, JSON-LD,
// internal link integrity, Markdown mirrors, llms.txt/llms-full.txt, --only, --chrome and determinism.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, before, describe, test } from 'node:test';
import { ROOT, effectFiles } from './lib/effects.mjs';
import { SITE, collect } from './lib/registry.mjs';
import { MATRIX_ENGINES } from './lib/site-seo.mjs';
import { LANGUAGES } from './lib/site-i18n.mjs';
import { buildSite } from './site.mjs';
// The keyword index a published registry carries is built from the effects only here: the checkout's generated
// compiled candidates (registry/compiled/, millions of links) are not this test's input.
const temps = [];
const temp = (label = 'site') => {
  const dir = mkdtempSync(join(tmpdir(), `openvfx-${label}-`));
  temps.push(dir);
  return dir;
};
process.env.OPENVFX_COMPILED = temp('no-compiled');
after(() => {
  for (const dir of temps) rmSync(dir, { recursive: true, force: true });
});

function walkFiles(dir, rel = '') {
  const out = [];
  for (const entry of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const p = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walkFiles(dir, p));
    else out.push(p);
  }
  return out.sort();
}

let outDir;
let data;
let genres;
let htmlPages;

before(async () => {
  outDir = temp('full');
  data = await collect();
  genres = (await import(pathToFileURL(join(ROOT, 'site', 'genres.ts')).href)).GENRES;
  await buildSite({ out: outDir });
  htmlPages = walkFiles(outDir).filter((f) => f.endsWith('/index.html') || f === 'index.html');
});

describe('multi-page SEO & matrix structure', () => {
  test('generates pages for home, every effect, genre, active category, style, element, engine, matrix cell, events, customise and map across all 10 languages', () => {
    const baseExpected = [
      'index.html',
      'effects/index.html',
      'genres/index.html',
      'matrix/index.html',
      'categories/index.html',
      'styles/index.html',
      'elements/index.html',
      'engines/index.html',
      'engines/sprite-sheets/index.html',
      'events/index.html',
      'customise/index.html',
      'map/index.html',
    ];
    for (const e of data.effects) baseExpected.push(`effects/${e.record.id.replace('.', '/')}/index.html`);
    for (const g of genres) {
      if (data.effects.some((e) => g.categories.includes(e.record.category))) baseExpected.push(`genres/${g.id}/index.html`);
    }
    for (const c of new Set(data.effects.map((e) => e.record.category))) baseExpected.push(`categories/${c}/index.html`);
    for (const t of data.THEMES) baseExpected.push(`styles/${t.id}/index.html`);
    for (const el of data.ELEMENTS) baseExpected.push(`elements/${el.id}/index.html`);
    for (const t of data.THEMES) for (const el of data.ELEMENTS) baseExpected.push(`matrix/${t.id}-${el.id}/index.html`);
    for (const h of MATRIX_ENGINES) for (const t of data.THEMES) baseExpected.push(`matrix/${h}-${t.id}/index.html`);
    for (const h of Object.keys(data.sets).filter((k) => k.startsWith('host:')).map((k) => k.slice(5))) baseExpected.push(`engines/${h}/index.html`);

    const expected = [];
    for (const l of LANGUAGES) {
      for (const rel of baseExpected) expected.push(`${l.prefix}${rel}`);
    }
    for (const rel of expected) {
      assert.ok(existsSync(join(outDir, rel)), `missing HTML page ${rel}`);
      assert.ok(existsSync(join(outDir, rel.replace(/index\.html$/, 'index.md'))), `missing Markdown mirror for ${rel}`);
    }
    assert.equal(htmlPages.length, expected.length);
  });

  test('home page pre-renders all effect cards, counts, code examples, coverage table and FAQ without JS', () => {
    const html = readFileSync(join(outDir, 'index.html'), 'utf8');
    for (const e of data.effects) {
      assert.ok(html.includes(`data-effect="${e.record.id}"`), `home SSR card for ${e.record.id}`);
      assert.ok(html.includes(`href="effects/${e.record.id.replace('.', '/')}/"`), `home links to ${e.record.id}`);
    }
    const stylesheet = html.indexOf('<link rel="stylesheet"');
    assert.ok(stylesheet >= 0 && stylesheet < html.indexOf('<script type="application/ld+json">'),
      'the browser discovers CSS before the full catalogue JSON-LD');
    assert.ok(html.includes('id="code-setup">import'), 'home pre-renders setup code');
    assert.ok(html.includes('id="coverage"'), 'home pre-renders coverage table');
    assert.ok(html.includes('data-filter-genre="action-rpg"'), 'home pre-renders genre filters');
    assert.ok(html.includes('data-filter-cat="explosion"'), 'home pre-renders category filters');
    assert.ok(html.includes('id="insp-samples"'), 'home popup includes Samples & presets section');
    assert.ok(html.includes('id="insp-page-link"'), 'home popup includes Full page canonical link');
    assert.ok(html.includes('"@type":"FAQPage"'), 'home includes FAQPage JSON-LD');
    assert.ok(html.includes('"@type":"SearchAction"'), 'home includes WebSite SearchAction JSON-LD');
  });

  test('every HTML page has unique title, unique description, exact canonical, Markdown alternate, valid JSON-LD and no broken internal links', () => {
    // Reuse the list of actual files. Reading a directory with thousands of entries once per link is quadratic.
    const files = new Set(walkFiles(outDir).map((p) => resolve(outDir, p)));
    const titles = new Map();
    const descriptions = new Map();
    for (const rel of htmlPages) {
      const html = readFileSync(join(outDir, rel), 'utf8');
      const dir = rel === 'index.html' ? '' : rel.slice(0, -'index.html'.length);
      const expectedCanonical = `${SITE}${dir}`;

      const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
      assert.ok(title && title.length >= 20, `${rel}: title present`);
      assert.ok(!titles.has(title), `duplicate title "${title}" on ${rel} and ${titles.get(title)}`);
      // A small substring can retain the entire page in V8. Keep only independent copies across pages.
      titles.set(Buffer.from(title).toString(), rel);

      const desc = /<meta name="description" content="([^"]+)">/.exec(html)?.[1];
      assert.ok(desc && desc.length >= 40, `${rel}: description present`);
      assert.ok(!descriptions.has(desc), `duplicate description on ${rel} and ${descriptions.get(desc)}`);
      descriptions.set(Buffer.from(desc).toString(), rel);

      assert.ok(html.includes(`<link rel="canonical" href="${expectedCanonical}">`), `${rel}: canonical matches ${expectedCanonical}`);
      assert.ok(html.includes(`<link rel="alternate" type="text/markdown" href="${SITE}${dir}index.md"`), `${rel}: Markdown alternate link`);
      assert.ok(html.includes('hreflang="x-default"'), `${rel}: hreflang x-default`);
      for (const l of LANGUAGES) assert.ok(html.includes(`hreflang="${l.bcp47}"`), `${rel}: hreflang ${l.bcp47}`);
      if (rel.startsWith('ar/')) assert.ok(html.includes('<html lang="ar" dir="rtl">'), `${rel}: Arabic RTL html tag`);
      assert.ok(html.includes('<h1 '), `${rel}: has H1`);

      // Valid JSON-LD
      const ldMatch = /<script type="application\/ld\+json">\n([\s\S]*?)\n<\/script>/.exec(html);
      assert.ok(ldMatch, `${rel}: JSON-LD present`);
      const ld = JSON.parse(ldMatch[1]);
      assert.equal(ld['@context'], 'https://schema.org');
      assert.ok(Array.isArray(ld['@graph']) && ld['@graph'].length >= 1, `${rel}: JSON-LD @graph non-empty`);
      const crumbs = ld['@graph'].find((n) => n['@type'] === 'BreadcrumbList');
      if (crumbs) {
        crumbs.itemListElement.forEach((item, i) => assert.equal(item.position, i + 1, `${rel}: sequential breadcrumb position`));
      }
      if (rel.startsWith('effects/') && rel !== 'effects/index.html') {
        assert.ok(ld['@graph'].some((n) => n['@type'] === 'SoftwareSourceCode'), `${rel}: effect page has SoftwareSourceCode schema`);
        assert.ok(ld['@graph'].some((n) => n['@type'] === 'FAQPage'), `${rel}: effect page has FAQPage schema`);
      }

      // Every relative href/src points to a real file in outDir
      for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
        const target = m[1];
        if (/^(?:https?:|mailto:|data:|#)/.test(target)) continue;
        const clean = target.split('?')[0].split('#')[0];
        if (!clean) continue;
        const resolved = resolve(join(outDir, dirname(rel)), clean);
        const file = clean.endsWith('/') || clean === '.' ? join(resolved, 'index.html') : resolved;
        assert.ok(files.has(file), `${rel}: broken relative link "${target}" -> ${normalize(file)}`);
      }
    }
  });

  test('sitemap.xml matches every indexable HTML page 1:1 with xhtml hreflang links and excludes 404 and .md files', () => {
    const xml = readFileSync(join(outDir, 'sitemap.xml'), 'utf8');
    assert.ok(xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));
    assert.ok(xml.includes('hreflang="ja"'));
    assert.ok(xml.includes('hreflang="ar"'));
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const expected = htmlPages.map((f) => `${SITE}${f === 'index.html' ? '' : f.slice(0, -'index.html'.length)}`);
    assert.deepEqual([...locs].sort(), [...expected].sort());
    assert.ok(!xml.includes('404.html'));
    assert.ok(!xml.includes('.md'));
  });

  test('robots.txt, llms.txt, llms-full.txt, icon.svg, og.svg, 404.html and artifact.html are valid and contain no local paths', () => {
    const robots = readFileSync(join(outDir, 'robots.txt'), 'utf8');
    assert.ok(robots.includes(`Sitemap: ${SITE}sitemap.xml`));
    for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) {
      assert.ok(robots.includes(`User-agent: ${bot}`), `robots.txt welcomes ${bot}`);
    }
    const llms = readFileSync(join(outDir, 'llms.txt'), 'utf8');
    const llmsFull = readFileSync(join(outDir, 'llms-full.txt'), 'utf8');
    assert.ok(llms.includes('## Get an effect by keywords') && llms.includes('llms-full.txt'), 'llms.txt is the short page, pointing to the full one');
    assert.ok(llmsFull.startsWith('# OpenVFX') && llmsFull.includes('## Effects ('), 'llms-full.txt starts with the full reference');
    assert.ok(llmsFull.includes('Style × Element Matrix'));
    assert.ok(llmsFull.includes('Engine × Style Matrix'));
    for (const f of ['icon.svg', 'og.svg', '404.html', 'artifact.html', 'site.css', 'gallery.js', 'registry/index.json']) {
      assert.ok(existsSync(join(outDir, f)), `${f} exists`);
    }
    assert.match(readFileSync(join(outDir, 'index.html'), 'utf8'), /<script [^>]*gallery\.js[^>]*type="module"/);
    assert.ok(walkFiles(outDir).some(f => /^chunks\/group-.*\.js$/.test(f)), 'web effect groups are emitted');
    assert.ok(!readFileSync(join(outDir, 'artifact.html'), 'utf8').includes('./chunks/group-'), 'offline preview is self-contained');
    assert.ok(readFileSync(join(outDir, '404.html'), 'utf8').includes('noindex'));

    // No local machine paths or carriage returns in any HTML, MD, XML or TXT output
    for (const rel of walkFiles(outDir).filter((f) => /\.(?:html|md|xml|txt|svg)$/.test(f) && !f.startsWith('registry/'))) {
      const text = readFileSync(join(outDir, rel), 'utf8');
      assert.ok(!text.includes('\r'), `${rel}: no CR line endings`);
      assert.ok(!text.includes(ROOT), `${rel}: no repo root path`);
      assert.ok(!/(?<![A-Za-z])[A-Za-z]:\\|\/Users\/|\/home\//.test(text), `${rel}: no local machine path`);
    }
  });
});

describe('--only, --chrome and determinism', () => {
  test('--only builds a clean subset without publishing registry or llms.txt', async () => {
    const dir = temp('only');
    const result = await buildSite({ only: ['explosion.blast', 'impact.hit-spark'], out: dir });
    assert.equal(result.effects, 2);
    assert.ok(existsSync(join(dir, 'effects/explosion/blast/index.html')));
    assert.ok(existsSync(join(dir, 'effects/impact/hit-spark/index.html')));
    assert.ok(!existsSync(join(dir, 'effects/slash/arc/index.html')));
    assert.ok(!existsSync(join(dir, 'llms.txt')));
    assert.ok(!existsSync(join(dir, 'llms-full.txt')));
    assert.ok(!existsSync(join(dir, 'registry')));
  });

  test('--chrome wraps every page and layers gallery.css under @layer openvfx', async () => {
    const chromeDir = temp('chrome-src');
    writeFileSync(join(chromeDir, 'head.html'), '<link rel="stylesheet" href="/host.css">');
    writeFileSync(join(chromeDir, 'header.html'), '<div class="host-nav">HostNav</div>');
    writeFileSync(join(chromeDir, 'footer.html'), '<div class="host-foot">HostFoot</div>');
    writeFileSync(join(chromeDir, 'page.css'), ':root { --fg: #fff; }');
    writeFileSync(join(chromeDir, 'chrome.json'), JSON.stringify({ titleSuffix: ' | AntGames', bodyClass: 'host-body', classes: { masthead: 'host-h1' } }));
    const dir = temp('chrome-out');
    await buildSite({ only: ['explosion.blast'], chrome: chromeDir, out: dir });
    const css = readFileSync(join(dir, 'gallery.css'), 'utf8');
    assert.ok(css.startsWith('@layer openvfx {'));
    assert.ok(!existsSync(join(dir, 'site.css')));
    for (const page of ['index.html', 'effects/explosion/blast/index.html', 'genres/action-rpg/index.html', 'matrix/index.html', 'map/index.html']) {
      const html = readFileSync(join(dir, page), 'utf8');
      assert.ok(html.includes('| AntGames</title>'), `${page}: titleSuffix`);
      assert.ok(html.includes('<body class="host-body">'), `${page}: bodyClass`);
      assert.ok(html.includes('<div class="host-nav">HostNav</div>'), `${page}: header`);
      assert.ok(html.includes('<div class="host-foot">HostFoot</div>'), `${page}: footer`);
      assert.ok(html.includes('host-h1'), `${page}: mapped classes`);
    }
  });

  test('two full builds are byte-identical', async () => {
    const second = temp('second');
    await buildSite({ out: second });
    const a = walkFiles(outDir);
    const b = walkFiles(second);
    assert.deepEqual(a, b);
    for (const rel of a) {
      assert.equal(readFileSync(join(outDir, rel), 'utf8'), readFileSync(join(second, rel), 'utf8'), `${rel} differs between builds`);
    }
  });
});
