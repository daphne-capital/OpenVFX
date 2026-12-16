#!/usr/bin/env node
// Acceptance trials: can someone who reads only the public instructions get a playing effect from a keyword?
//
//   node tools/accept.mjs make [--n 40] [--hosts node,page] [--seed 1]     print trials as JSON lines
//   node tools/accept.mjs run <file> --host node|page [--vfx <dir>] [--dist <dir>]   run one snippet; exit 0 if it played and drew
//   node tools/accept.mjs score [--work <dir>]                              pass rate per host from the accepted accept jobs
//
// A trial is { id, keyword, host }. The agent gets the public guide for that host and the keyword, nothing else, and
// writes one file. `run` executes it in a child process with a 20 s limit and no network:
//   node   an ES module. Its imports of ./vfx/... (the installed library, as the instructions describe it) are
//          answered from --vfx (default: this checkout); http(s) imports and fetch are refused.
//   page   an HTML page with script tags. One headless browser loads it; addresses under
//          https://openvfx.ai/registry/dist/v0/ are answered from --dist (default dist/prebuilt/v0, made by
//          node tools/prebuilt.mjs), the rest of https://openvfx.ai/registry/ (the keyword index k/v1/, effect
//          records) from --registry (default registry/); every other request is refused.
// It passes only if the snippet played an effect and a frame of that player was not empty. Hosts not covered yet:
// bundled browser games (canvas, three, phaser, pixi through ./vfx imports in a page), the overlay, and engines that
// read baked sprite sheets.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(import.meta.dirname, '..');
export const HOSTS = ['node', 'page'];
export const LIMIT_MS = 20_000;
export const DIST_URL = 'https://openvfx.ai/registry/dist/v0/';
export const REGISTRY_URL = 'https://openvfx.ai/registry/';

// ------------------------------------------------------------------------------------------------ trials

const sha = (s) => createHash('sha256').update(s).digest('hex');

/** A seeded shuffle, so the same seed draws the same trials. */
function shuffle(list, seed) {
  const a = [...list];
  let x = (seed * 2654435761) >>> 0 || 1;
  for (let i = a.length - 1; i > 0; i -= 1) {
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    const j = x % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Keywords to try: head keywords, required-set members (categories, themes, kinds), and catalogue idea titles. */
export function keywordPool(root = ROOT, { seed = 1, catalogue = 400 } = {}) {
  const read = (p) => { try { return JSON.parse(readFileSync(join(root, p), 'utf8')); } catch { return null; } };
  const head = read('keywords/head.json');
  const pool = { head: (Array.isArray(head) ? head : head?.terms ?? []).map((h) => h?.k).filter(Boolean), required: [], catalogue: [] };
  const index = read('registry/index.json');
  pool.required.push(...new Set((index?.effects ?? []).map((e) => e.category)));
  for (const t of index?.themes ?? []) pool.required.push(typeof t === 'string' ? t : t.id);
  if (existsSync(join(root, 'kinds'))) for (const n of readdirSync(join(root, 'kinds'))) if (n.endsWith('.json') && n !== 'kinds.json') pool.required.push(n.slice(0, -5).replace(/-/g, ' '));
  const dir = join(root, 'catalog', 'domains');
  if (existsSync(dir)) {
    const names = shuffle(readdirSync(dir).filter((n) => n.endsWith('.json')).sort(), seed).slice(0, catalogue);
    for (const n of names) {
      const d = read(`catalog/domains/${n}`);
      const ideas = (d?.families ?? []).flatMap((f) => f.ideas ?? []);
      if (ideas.length) pool.catalogue.push(shuffle(ideas, seed)[0].title);
    }
  }
  return pool;
}

/** n trials, spread over the hosts and over the three sources of keywords. */
export function makeTrials(pool, { n = 40, hosts = HOSTS, seed = 1 } = {}) {
  const sources = ['head', 'required', 'catalogue'].map((s) => shuffle([...new Set(pool[s] ?? [])], seed)).filter((l) => l.length);
  const trials = [];
  const seen = new Set();
  for (let i = 0; trials.length < n && sources.some((l) => l.length); i += 1) {
    const list = sources[i % sources.length];
    const keyword = list.shift();
    if (keyword === undefined) continue;
    const host = hosts[trials.length % hosts.length];
    const id = `a-${host}-${sha(`${keyword}|${host}`).slice(0, 10)}`;
    if (seen.has(id)) continue;
    seen.add(id);
    trials.push({ id, keyword, host });
  }
  return trials;
}

// ------------------------------------------------------------------------------------------------ the node host

// Written into the trial folder: the preload, its module hooks, and the probe that watches every player made.
const HOOKS = `
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
let vfx = '';
export function initialize(data) { vfx = data.vfx; }
// The game and these hooks share a temporary folder. TMP may put it inside the library checkout.
const trial = new URL('.', import.meta.url).href;
const shimmed = (u) => u.startsWith(vfx) && u.endsWith('/core/player.ts');
// The player module is answered by a shim that watches every player made, whoever imports it (the trial itself, a
// host, the core entry). Only the shim itself reaches the real module.
export async function resolve(spec, ctx, next) {
  if (/^(https?|data):/.test(spec)) throw new Error('a trial may not import from the network: ' + spec);
  const parent = ctx.parentURL ?? '';
  let url = null;
  if (parent.startsWith(trial) || (!parent.startsWith(vfx) && !parent.startsWith('openvfx-probe:'))) {
    const m = spec.match(/^(?:\\.\\.?\\/)*vfx\\/(.+)$/);
    if (m) url = new URL(m[1], vfx).href;
    else if (spec === 'openvfx') url = new URL('core/index.ts', vfx).href;
    if (url && url.endsWith('.js') && !existsSync(fileURLToPath(url)) && existsSync(fileURLToPath(url.slice(0, -3) + '.ts'))) url = url.slice(0, -3) + '.ts';
  }
  if (url) return shimmed(url) ? { url: 'openvfx-probe:' + encodeURIComponent(url), shortCircuit: true } : { url, shortCircuit: true };
  const found = await next(spec, ctx);
  if (!parent.startsWith('openvfx-probe:') && shimmed(found.url)) return { url: 'openvfx-probe:' + encodeURIComponent(found.url), shortCircuit: true };
  return found;
}
export async function load(url, ctx, next) {
  if (url.startsWith('openvfx-probe:')) {
    const target = JSON.stringify(decodeURIComponent(url.slice(14)));
    return { format: 'module', shortCircuit: true, source: 'export * from ' + target + '; import * as m from ' + target + '; export const createVfx = (o) => globalThis.__openvfxProbe.wrap(m.createVfx(o));' };
  }
  return next(url, ctx);
}
`;

const PRELOAD = `
import { register } from 'node:module';
import { writeFileSync } from 'node:fs';
register('./hooks.mjs', import.meta.url, { data: { vfx: process.env.OPENVFX_ACCEPT_VFX } });
const OUT = process.env.OPENVFX_PROBE_OUT;
const players = [];
const errors = [];
const filled = (f) => !!f && (f.markCount > 0 || f.vertCount > 0 || (f.items?.length ?? 0) > 0);
const save = () => writeFileSync(OUT, JSON.stringify({ players: players.length, plays: players.reduce((n, p) => n + p.plays, 0), drew: players.some((p) => p.plays && p.drew), errors }));
let armed = false;
function finish() {
  for (const p of players) {
    if (!p.plays || p.drew) continue;
    try { for (let k = 0; k < 30 && !p.drew; k += 1) { p.v.update(0.05); if (filled(p.frame())) p.drew = true; } } catch (e) { errors.push(String(e?.message ?? e)); }
  }
  save();
}
globalThis.fetch = async () => { throw new Error('a trial has no network'); };
globalThis.__openvfxProbe = {
  wrap(v) {
    const p = { v, plays: 0, drew: false, frame: v.frame };
    players.push(p);
    const play = v.play, cue = v.cue;
    const count = (h) => { p.plays += 1; save(); if (!armed) { armed = true; setTimeout(() => { finish(); process.exit(0); }, 3000).unref(); } return h; };
    v.play = (...a) => count(play(...a));
    if (cue) v.cue = (...a) => count(cue(...a));
    v.frame = (...a) => { const f = p.frame(...a); if (p.plays && !p.drew && filled(f)) { p.drew = true; save(); } return f; };
    save();
    return v;
  },
};
process.on('uncaughtExceptionMonitor', (e) => { errors.push(String(e?.message ?? e).split('\\n')[0]); save(); });
process.on('exit', finish);
save();
`;

/** Run a node snippet. Returns { pass, plays, drew, errors, ms, timedOut }. */
export function runNode(code, { root = ROOT, vfx = root, limit = LIMIT_MS } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'openvfx-accept-'));
  const t0 = performance.now();
  try {
    writeFileSync(join(dir, 'hooks.mjs'), HOOKS);
    writeFileSync(join(dir, 'probe.mjs'), PRELOAD);
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}\n');
    writeFileSync(join(dir, 'game.mjs'), code);
    const out = join(dir, 'probe.json');
    const r = spawnSync(process.execPath, ['--import', pathToFileURL(join(dir, 'probe.mjs')).href, 'game.mjs'], {
      cwd: dir, encoding: 'utf8', timeout: limit, killSignal: 'SIGKILL',
      env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, OPENVFX_ACCEPT_VFX: pathToFileURL(`${resolve(vfx)}/`).href, OPENVFX_PROBE_OUT: out },
    });
    const probe = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : { plays: 0, drew: false, errors: [] };
    const errors = [...probe.errors];
    if (r.status !== 0 && !probe.drew) errors.push(...String(r.stderr ?? '').trim().split(/\r?\n/).filter((l) => /Error|error/.test(l)).slice(0, 3));
    return { pass: probe.plays > 0 && probe.drew, plays: probe.plays, drew: probe.drew, errors, ms: Math.round(performance.now() - t0), timedOut: r.error?.code === 'ETIMEDOUT' };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

// ------------------------------------------------------------------------------------------------ the page host

// Put before the page's own scripts: watches the OpenVFX global, every player it makes and every host it mounts.
export const PAGE_PROBE = `<script>(() => {
  const P = { plays: 0, drew: false, players: [] }; window.__openvfxProbe = P;
  const filled = (f) => !!f && (f.markCount > 0 || f.vertCount > 0 || (f.items && f.items.length > 0));
  const wrapV = (v) => { if (!v || v.__probed) return v; try { v.__probed = true; } catch {}
    const play = v.play, frame = v.frame; P.players.push(v);
    try { v.play = function (...a) { P.plays += 1; return play.apply(this, a); };
      v.frame = function (...a) { const f = frame.apply(this, a); if (P.plays && filled(f)) P.drew = true; return f; }; } catch {}
    return v; };
  const wrapHost = (h) => { if (h && h.vfx) wrapV(h.vfx); return h; };
  let real;
  Object.defineProperty(window, 'OpenVFX', { configurable: true, get() { return real; }, set(lib) {
    real = new Proxy(lib, { get(t, k) { const x = Reflect.get(t, k);
      if (k === 'createVfx' && typeof x === 'function') return (o) => wrapV(x(o));
      if (typeof k === 'string' && /^mount/.test(k) && typeof x === 'function') return (...a) => wrapHost(x(...a));
      return x; } }); } });
})();</script>`;

// No game can pass a keyword trial without these inputs. Fail the setup before opening the browser so the
// coordinator can rebuild and retry without recording a failed game.
function pageAssets(dist, registry) {
  const prebuilt = 'Run node tools/prebuilt.mjs.';
  const keywords = 'Run node tools/registry.mjs --keywords.';
  const read = (path, help) => {
    try { return JSON.parse(readFileSync(path, 'utf8')); } catch { throw new Error(`Cannot read ${path}. ${help}`); }
  };
  const bundle = read(join(dist, 'manifest.json'), prebuilt);
  if (!Array.isArray(bundle?.files)) throw new Error(`Invalid browser bundle manifest. ${prebuilt}`);
  const files = new Map(bundle.files.map((f) => [f.path, f.sha256]));
  const runtime = join(dist, 'openvfx.js');
  if (!existsSync(runtime) || sha(readFileSync(runtime)) !== files.get('openvfx.js')) {
    throw new Error(`Missing or damaged ${runtime}. ${prebuilt}`);
  }
  const index = read(join(registry, 'k', 'v1', 'manifest.json'), keywords);
  if (!index?.registry || !index.effects || !index.files) throw new Error(`Missing or empty keyword index. ${keywords}`);
  if (bundle.revision !== index.registry) throw new Error(`The keyword index and browser runtime have different registry revisions. ${keywords} ${prebuilt}`);
  return files;
}

/** Run page snippets in one headless browser. Returns one result per code. */
export async function runPages(codes, { root = ROOT, dist = join(root, 'dist', 'prebuilt', 'v0'), registry = join(root, 'registry'), limit = LIMIT_MS } = {}) {
  const files = pageAssets(dist, registry);
  const { openPage } = await import(pathToFileURL(join(ROOT, 'tools', 'lib', 'browser.mjs')).href);
  const { page, close } = await openPage({ width: 640, height: 360 });
  const results = [];
  let unavailable;
  try {
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      const base = url.startsWith(DIST_URL) ? [DIST_URL, dist] : url.startsWith(REGISTRY_URL) ? [REGISTRY_URL, registry] : null;
      if (base) {
        let path;
        try { path = decodeURIComponent(url.slice(base[0].length).split('?')[0].split('#')[0]); } catch { return route.abort(); }
        const file = resolve(base[1], path);
        if (!file.startsWith(resolve(base[1]) + sep)) return route.abort();
        const expected = base[0] === DIST_URL ? files.get(path) : null;
        const shard = /^k\/v1\/(?:x\/)?[elt]\/\d+\.[a-f0-9]+\.json$/.test(path);
        let body;
        try { body = readFileSync(file); } catch { /* unknown URLs from the snippet receive a normal 404 */ }
        if ((expected && (!body || sha(body) !== expected)) || (shard && !body)) {
          unavailable = new Error(`Missing or damaged ${file}. Run node tools/${shard ? 'keywords.mjs --force' : 'prebuilt.mjs'}.`);
          return route.abort();
        }
        if (!body) return route.fulfill({ status: 404, body: 'not found' });
        const type = { '.js': 'text/javascript', '.json': 'application/json', '.txt': 'text/plain' }[extname(file)] ?? 'application/octet-stream';
        return route.fulfill({ status: 200, body, contentType: type, headers: { 'access-control-allow-origin': '*' } });
      }
      return route.abort();
    });
    for (const code of codes) {
      const t0 = performance.now();
      const errors = [];
      const onError = (e) => errors.push(String(e).split('\n')[0]);
      page.on('pageerror', onError);
      try {
        await page.route('http://trial.invalid/', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: PAGE_PROBE + code }), { times: 1 });
        await page.goto('http://trial.invalid/', { timeout: limit, waitUntil: 'load' });
        await page.waitForFunction(() => window.__openvfxProbe?.plays > 0, null, { timeout: Math.max(1000, limit - 8000) }).catch(() => {});
        await page.waitForTimeout(1500);
        const probe = await page.evaluate(() => {
          const P = window.__openvfxProbe ?? { plays: 0, drew: false, players: [] };
          const filled = (f) => !!f && (f.markCount > 0 || f.vertCount > 0 || (f.items && f.items.length > 0));
          if (P.plays && !P.drew) for (const v of P.players) { try { for (let k = 0; k < 30 && !P.drew; k += 1) { v.update?.(0.05); if (filled(v.frame())) P.drew = true; } } catch {} }
          return { plays: P.plays, drew: P.drew };
        });
        results.push({ pass: probe.plays > 0 && probe.drew, ...probe, errors, ms: Math.round(performance.now() - t0) });
      } catch (error) {
        results.push({ pass: false, plays: 0, drew: false, errors: [...errors, String(error?.message ?? error).split('\n')[0]], ms: Math.round(performance.now() - t0) });
      } finally { page.off('pageerror', onError); }
      if (unavailable) throw unavailable;
    }
  } finally { await close(); }
  return results;
}

/** Run one trial's code on its host. */
export async function runTrial(code, host, o = {}) {
  if (host === 'node') return runNode(code, o);
  if (host === 'page') return (await runPages([code], o))[0];
  throw new Error(`no runner for the host "${host}" (hosts: ${HOSTS.join(', ')})`);
}

// ------------------------------------------------------------------------------------------------ score

/** Pass rate per host from accept job records: [{ stats: { host, pass } }]. */
export function score(records) {
  const by = new Map();
  for (const r of records) {
    const s = r?.stats;
    if (!s?.host) continue;
    const row = by.get(s.host) ?? { host: s.host, trials: 0, passed: 0 };
    row.trials += 1;
    if (s.pass) row.passed += 1;
    by.set(s.host, row);
  }
  return [...by.values()].map((r) => ({ ...r, rate: r.trials ? +(r.passed / r.trials).toFixed(3) : 0 })).sort((a, b) => (a.host < b.host ? -1 : 1));
}

async function main(argv) {
  const cmd = argv[0];
  const flag = (n, d) => { const i = argv.indexOf(n); return i === -1 ? d : argv[i + 1]; };
  if (cmd === 'make') {
    const trials = makeTrials(keywordPool(ROOT, { seed: Number(flag('--seed', 1)) }), { n: Number(flag('--n', 40)), hosts: flag('--hosts', HOSTS.join(',')).split(','), seed: Number(flag('--seed', 1)) });
    for (const t of trials) console.log(JSON.stringify(t));
    return 0;
  }
  if (cmd === 'run' && argv[1]) {
    const host = flag('--host', argv[1].endsWith('.html') ? 'page' : 'node');
    let r;
    try {
      r = await runTrial(readFileSync(resolve(argv[1]), 'utf8'), host, { vfx: flag('--vfx', ROOT), dist: flag('--dist', join(ROOT, 'dist', 'prebuilt', 'v0')), registry: flag('--registry', join(ROOT, 'registry')) });
    } catch (error) {
      console.error(`Trial unavailable. ${error.message}`);
      return 2;
    }
    console.log(`${r.pass ? 'PASS' : 'FAIL'} host ${host}: ${r.plays} play(s), ${r.drew ? 'drew' : 'drew nothing'}, ${r.ms} ms${r.timedOut ? ', timed out' : ''}${r.errors.length ? `\n  ${r.errors.join('\n  ')}` : ''}`);
    return r.pass ? 0 : 1;
  }
  if (cmd === 'score') {
    const { workRoot } = await import('./lib/workroot.mjs');
    const { state } = workRoot({ work: flag('--work'), cwd: ROOT });
    const dir = state ? join(state, 'done', 'accept') : null;
    const records = dir && existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.json')).map((n) => JSON.parse(readFileSync(join(dir, n), 'utf8'))) : [];
    const rows = score(records);
    for (const r of rows) console.log(`${r.host.padEnd(6)} ${r.passed}/${r.trials} passed (${Math.round(r.rate * 100)}%)`);
    if (!rows.length) console.log('no accepted accept jobs yet');
    console.log(`hosts not covered yet: bundled browser games (canvas, three, phaser, pixi), overlay, sprite-sheet engines`);
    return 0;
  }
  console.error('usage: node tools/accept.mjs make [--n 40] [--hosts node,page] [--seed 1] | run <file> [--host node|page] [--vfx dir] [--dist dir] | score [--work dir]');
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
