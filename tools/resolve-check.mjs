#!/usr/bin/env node
// Proof that words reach a playing effect. Takes N random keywords (effects' find phrases and, when the index holds
// links, link keywords), resolves each through the split keyword index exactly as the page runtime does
// (core/find.ts findIndexed over the index's files), plays the returned effect with the returned options through the
// core player with no browser, and reports the share that draw. With --browser <n> it also serves a published
// registry and runs the real script-tag page headless for n of them: runtime script, mountCanvas, OpenVFX.play(words),
// and checks that pixels change. Reports the mean p * q of the top results and the share answered at each level (own
// keyword, judged link, compiled candidate, nearest kind).
//   node tools/resolve-check.mjs [--n 300] [--seed 1] [--index registry/k/v1] [--json]
//   node tools/resolve-check.mjs --browser 20 --site <folder made by node tools/registry.mjs --out <folder> --js>
// Exit 1 when a resolved keyword does not draw, or a browser page shows nothing or reports an error.
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './lib/effects.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : args[i + 1];
};
const N = Number(flag('n', 300));
const SEED = Number(flag('seed', 1));
const BROWSER = Number(flag('browser', 0));
const SITE = flag('site', null);
const INDEX = resolve(flag('index', SITE ? join(SITE, 'k', 'v1') : join(ROOT, 'registry', 'k', 'v1')));
const RECORDS = resolve(flag('registry', SITE ? join(SITE, 'index.json') : join(ROOT, 'registry', 'index.json')));
const JSON_OUT = args.includes('--json');
const SAMPLES = 12;

const load = (file) => import(pathToFileURL(join(ROOT, file)).href);
const find = await load('core/find.ts');
const { THEMES } = await load('themes/index.ts');
const { ELEMENTS } = await load('elements/index.ts');
const { stage, sampleTimes, seek } = await import(pathToFileURL(join(ROOT, 'tools', 'lib', 'behave.mjs')).href);

let seed = SEED >>> 0 || 1;
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const pick = (list) => list[Math.floor(rand() * list.length)];

if (!existsSync(join(INDEX, 'manifest.json'))) {
  console.error(`No keyword index at ${INDEX}: run node tools/registry.mjs --keywords first (or pass --index / --site).`);
  process.exit(2);
}
const readJson = (path) => JSON.parse(readFileSync(join(INDEX, ...path.split('/')), 'utf8'));
const manifest = readJson('manifest.json');
// The page runtime's store, reading files instead of fetching them: the same findIndexed, the same files.
let fetches = 0;
let bytes = 0;
let queryMax = 0;
const store = {
  manifest,
  get: async (path) => {
    const text = readFileSync(join(INDEX, ...path.split('/')), 'utf8');
    fetches += 1;
    bytes += text.length;
    queryMax = Math.max(queryMax, text.length);
    return JSON.parse(text);
  },
};

// ---------------------------------------------------------------- keywords to try
const index = JSON.parse(readFileSync(RECORDS, 'utf8'));
const phrases = index.effects.filter((e) => e.quality !== 0).flatMap((e) => (e.find?.en ?? []).map((p) => ({ q: p, from: e.id, kind: 'effect phrase' })));
const tries = [];
const linkPages = Math.ceil(manifest.links / manifest.page);
for (let i = 0; i < N; i += 1) {
  if (manifest.links > 0 && i % 2 === 1) {
    const page = readJson(await find.pathIn(store, 'l', Math.floor(rand() * linkPages)));
    const row = pick(page);
    tries.push({ q: row[3], from: row[0], kind: 'link keyword' });
  } else tries.push(pick(phrases));
}

// ---------------------------------------------------------------- resolve and play with no browser
const defs = new Map();
async function defOf(id) {
  if (!defs.has(id)) {
    const [category, name] = id.split('.');
    defs.set(id, (await load(`effects/${category}/${name}.ts`)).default);
  }
  return defs.get(id);
}
const results = [];
const t0 = performance.now();
for (const t of tries) {
  fetches = 0;
  bytes = 0;
  queryMax = 0;
  const started = performance.now();
  const [best] = await find.findIndexed(t.q, store, { limit: 1 });
  const ms = performance.now() - started;
  const r = { ...t, ms, fetches, bytes, largest: queryMax, resolved: Boolean(best), effect: best?.effect, id: best?.id, options: best?.options, prob: best?.p, quality: best?.q, level: best?.level, why: best?.why };
  if (best) {
    // Every effect of the answer (two for a pair) is played with its options; the answer draws when each does.
    let drawn = SAMPLES;
    const warnings = [];
    for (const step of best.steps) {
      const def = await defOf(step.effect);
      const style = find.playOptions({ ...best, options: step.options }, {}, THEMES, ELEMENTS);
      delete style.x;
      delete style.y;
      const s = stage(def, { style });
      let n = 0;
      for (const at of sampleTimes(def, SAMPLES)) {
        const f = seek(s, def, at);
        if (f.markCount + f.vertCount + f.items.length > 0) n += 1;
      }
      drawn = Math.min(drawn, n);
      warnings.push(...s.log.warnings);
    }
    r.drawn = drawn;
    r.draws = drawn >= Math.ceil(SAMPLES / 3);
    r.warnings = [...new Set(warnings)];
    r.same = best.id === t.from || (t.kind === 'effect phrase' && best.effect === t.from);
  }
  results.push(r);
}
const nodeMs = performance.now() - t0;

// ---------------------------------------------------------------- the real page, headless
const MIME = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
async function browserRun(list) {
  if (!SITE) throw new Error('--browser needs --site <published registry folder with dist/ (registry.mjs --out <dir> --js)>');
  const site = resolve(SITE);
  if (!existsSync(join(site, 'dist'))) throw new Error(`${site} has no dist/: publish it with node tools/registry.mjs --out <dir> --js`);
  const page = '<!doctype html><meta charset="utf-8"><body style="margin:0;background:#111">'
    + '<canvas id="fx" style="width:320px;height:200px"></canvas>'
    + '<script src="/registry/dist/v0/openvfx.js"></script>'
    + "<script>const host = OpenVFX.mountCanvas(document.getElementById('fx'), { theme: OpenVFX.neon, effects: OpenVFX.EFFECTS }); host.start();</script>";
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/check.html') {
      res.writeHead(200, { 'content-type': 'text/html' });
      return res.end(page);
    }
    const full = resolve(site, `.${path.replace(/^\/registry/, '')}`);
    if (!path.startsWith('/registry/') || !full.startsWith(site + sep) || !existsSync(full)) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { 'content-type': MIME[extname(full)] ?? 'application/octet-stream' });
    res.end(readFileSync(full));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const { openPage } = await import(pathToFileURL(join(ROOT, 'tools', 'lib', 'browser.mjs')).href);
  const opened = await openPage({ width: 400, height: 260 });
  const out = [];
  try {
    await opened.page.goto(`http://127.0.0.1:${server.address().port}/check.html`);
    await opened.page.waitForFunction(() => typeof window.host === 'object' || typeof host === 'object');
    for (const t of list) {
      const before = opened.problems.length;
      const r = await opened.page.evaluate(async (q) => {
        /* global host, OpenVFX */
        host.vfx.clear();
        const canvas = document.getElementById('fx');
        const probe = document.createElement('canvas');
        probe.width = canvas.width;
        probe.height = canvas.height;
        const ctx = probe.getContext('2d', { willReadFrequently: true });
        const lit = () => {
          ctx.clearRect(0, 0, probe.width, probe.height);
          ctx.drawImage(canvas, 0, 0);
          const d = ctx.getImageData(0, 0, probe.width, probe.height).data;
          let n = 0;
          for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n += 1;
          return n;
        };
        const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
        await frame();
        await frame();
        const blank = lit();
        let handle = null;
        let error = '';
        try {
          handle = await OpenVFX.play(host.vfx, q, { x: 160, y: 100 });
        } catch (e) {
          error = String(e?.message ?? e);
        }
        let most = 0;
        for (let i = 0; i < 40 && handle; i += 1) {
          await frame();
          if (i % 4 === 3) most = Math.max(most, lit());
        }
        const [best] = await OpenVFX.find(q, { limit: 1 });
        return { blank, most, played: Boolean(handle && handle.alive !== undefined), effect: best?.effect ?? null, error };
      }, t.q);
      r.problems = opened.problems.slice(before);
      out.push({ ...t, ...r, changes: r.most > r.blank + 20 && r.problems.length === 0 && !r.error });
    }
  } finally {
    await opened.close();
    server.close();
  }
  return out;
}
const browser = BROWSER > 0 ? await browserRun(results.filter((r) => r.resolved).slice(0, BROWSER)) : [];

// ---------------------------------------------------------------- report
const pct = (n, of) => (of === 0 ? 'n/a' : `${((100 * n) / of).toFixed(1)}%`);
const resolved = results.filter((r) => r.resolved);
const draws = resolved.filter((r) => r.draws);
const same = resolved.filter((r) => r.same);
const linksTried = results.filter((r) => r.kind === 'link keyword');
const meanPq = resolved.length === 0 ? 0 : resolved.reduce((sum, r) => sum + r.prob * r.quality, 0) / resolved.length;
const levels = ['own', 'judged', 'compiled', 'kind'].map((l) => `${l} ${pct(resolved.filter((r) => r.level === l).length, resolved.length)}`).join(', ');
const warned = resolved.filter((r) => r.warnings.length > 0);
const ms = results.map((r) => r.ms).sort((a, b) => a - b);
const largest = Math.max(0, ...results.map((r) => r.largest));
const perQuery = results.map((r) => r.bytes).sort((a, b) => a - b);
const changed = browser.filter((r) => r.changes);
if (!JSON_OUT) {
  for (const r of results.filter((x) => !x.resolved || !x.draws).slice(0, 20)) console.log(`  ${r.resolved ? 'NO DRAW' : 'NO MATCH'}  "${r.q}" (${r.kind} of ${r.from}) -> ${r.effect ?? '-'}`);
  for (const r of browser.filter((x) => !x.changes)) console.log(`  BROWSER  "${r.q}" -> ${r.effect}: lit ${r.most} px (blank ${r.blank})${r.error ? `, error ${r.error}` : ''}${r.problems.length ? `, ${r.problems.join(' | ')}` : ''}`);
  console.log(`index: ${manifest.effects} effects, ${manifest.links} links (revision ${manifest.revision}), ${manifest.buckets} buckets; one search reads median ${perQuery[perQuery.length >> 1] ?? 0} B, max ${perQuery.at(-1) ?? 0} B, largest single file ${largest} B; resolve median ${(ms[ms.length >> 1] ?? 0).toFixed(1)} ms; node run ${(nodeMs / 1000).toFixed(1)} s`);
  console.log(`resolve-check: ${results.length} keywords (${results.length - linksTried.length} effect phrases, ${linksTried.length} link keywords): resolved ${pct(resolved.length, results.length)}, draw ${pct(draws.length, resolved.length)} of resolved, top match is the keyword's own effect or link ${pct(same.length, resolved.length)}, mean p*q of top ${meanPq.toFixed(3)}, answered by ${levels}, engine warnings ${pct(warned.length, resolved.length)}${BROWSER > 0 ? `; browser ${browser.length} pages: pixels change ${pct(changed.length, browser.length)}` : ''}`);
} else {
  console.log(JSON.stringify({ manifest, results, browser }, null, 1));
}
process.exitCode = draws.length === resolved.length && changed.length === browser.length ? 0 : 1;
