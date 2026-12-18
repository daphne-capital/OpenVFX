// Tests for tools/prebuilt.mjs, the prebuilt JavaScript a page loads with a script tag and no build step: the folder
// holds what it should, the same tree gives the same bytes, the manifest is true, and every effect plays from the
// built files exactly as it plays from its TypeScript source, as a module and as a classic script.
// The tests that open a browser (headless) load the files as a page does: script tags in a page opened from disk, and
// modules imported from another origin. They are skipped, with the reason, when OPENVFX_NO_BROWSER=1 or no Chrome or
// Edge is installed.
//   node --test tools/prebuilt.test.mjs
import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';
import { findBrowser, openPage } from './lib/browser.mjs';
import { ROOT } from './lib/effects.mjs';
import { shipped } from './lib/simbake-presets.mjs';
import { FIELD_PATH_NAMES } from '../core/field-paths.ts';
import { browserStatus } from './lib/test-kit.mjs';
import { publish, windowsLineEndings } from './registry.mjs';
import { PLAIN_DIR } from './lib/plain.mjs';
import { installQuick, quickFiles } from './quick.mjs';
import { GLOBAL, PREBUILT_DIR, beforeRuntimeMessage, buildPrebuilt, costOf, lineOf, prebuiltSources, runClassic, sizesOf, verifyPrebuilt, writePrebuilt } from './lib/prebuilt.mjs';

/** A stand-in for the registry's revision, so the tests need not build the registry. */
const REVISION = 'test-revision';

const temps = [];
const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'openvfx-prebuilt-'));
  temps.push(dir);
  return dir;
};
// Publish the effects and judged links without the checkout's generated candidate files.
process.env.OPENVFX_COMPILED = temp();
after(() => {
  for (const dir of temps) rmSync(dir, { recursive: true, force: true });
});

const source = (file) => import(pathToFileURL(join(ROOT, file)).href);
const jsOf = (file) => file.replace(/\.ts$/, '.js');
const idOf = (file) => file.replace(/^effects\//, '').replace(/\.ts$/, '').replace('/', '.');

/** Typed arrays as plain lists, so anything a frame or an event holds can be written out and compared. */
const plain = (_key, value) => (ArrayBuffer.isView(value) ? Array.from(value) : typeof value === 'function' ? 'function' : value);

/**
 * Play each effect alone from a fixed seed and hash everything it draws and sends: the marks, the ribbon vertices,
 * every draw item, the lights, the frame's style, and the sounds, camera feel, signals and warnings in order.
 */
function playAll({ createVfx, theme, effects, events }) {
  const out = new Map();
  for (const def of effects) {
    const log = [];
    const note = (kind) => (e) => log.push(`${kind}:${JSON.stringify(e, plain)}`);
    const vfx = createVfx({
      theme, effects: [def], events, seed: 7, unit: 1, yDown: false,
      on: { sound: note('sound'), soundStop: note('stop'), feel: note('feel'), signal: note('signal'), warn: note('warn') },
    });
    vfx.play(def.id, { x: 0, y: 0, seed: 3 });
    const hash = createHash('sha256');
    const frames = Math.min(300, Math.round((def.duration ?? 1) * 60) + 30);
    let drawn = 0;
    for (let i = 0; i < frames; i += 1) {
      vfx.update(1 / 60);
      const f = vfx.frame();
      drawn += f.markCount + f.vertCount + f.items.length;
      hash.update(new Uint8Array(f.marks.buffer, f.marks.byteOffset, f.markCount * 80));
      hash.update(new Uint8Array(f.verts.buffer, f.verts.byteOffset, f.vertCount * 48));
      hash.update(JSON.stringify([f.items, f.lights, f.style, f.ink, f.ground], plain));
    }
    hash.update(log.join('|'));
    out.set(def.id, { hash: hash.digest('hex'), drawn, sent: log.filter((l) => !l.startsWith('warn:')).length, warnings: log.filter((l) => l.startsWith('warn:')) });
  }
  return out;
}

let built;
let site;
let dir;
let src;
/** What the TypeScript source draws, by effect id: the answer every built form is held to. */
let expected;
before(async () => {
  built = await buildPrebuilt({ revision: REVISION });
  src = prebuiltSources();
  site = temp();
  dir = join(site, lineOf(built.version));
  for (const [path, bytes] of built.files) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), bytes);
  }
  const core = await source('core/index.ts');
  const { neon } = await source('themes/neon.ts');
  const { BINDINGS } = await source('events/bindings.ts');
  const effects = [];
  for (const file of src.effects) effects.push((await source(file)).default);
  expected = playAll({ createVfx: core.createVfx, theme: neon, effects, events: BINDINGS });
});

const text = (path) => built.files.get(path).toString('utf8');
/** The ids in a global's effect list, as a list of this realm: a script run by node:vm makes its lists in another. */
const idsIn = (global) => Array.from(global.EFFECTS, (e) => e.id);
const classicScripts = () => src.effects.map((file) => `classic/${jsOf(file)}`);

/** Hold a built form to the TypeScript source, effect by effect. */
function sameAsSource(played, form) {
  assert.deepEqual([...played.keys()].sort(), [...expected.keys()].sort(), `${form}: the same effects`);
  for (const [id, want] of expected) {
    assert.equal(played.get(id).hash, want.hash, `${form}: ${id} draws or sends something its TypeScript source does not`);
    assert.deepEqual(played.get(id).warnings, [], `${form}: ${id} warned`);
  }
}

describe('the prebuilt folder', () => {
  test('the source itself draws and is heard, so the comparisons below compare something', () => {
    assert.ok(expected.size >= 12, `${expected.size} effects`);
    for (const [id, e] of expected) {
      assert.ok(e.drawn > 0, `${id} drew nothing`);
      assert.deepEqual(e.warnings, [], `${id} warned`);
    }
    assert.ok([...expected.values()].some((e) => e.sent > 0), 'no effect sent a sound, a feel or a signal');
    assert.equal(new Set([...expected.values()].map((e) => e.hash)).size, expected.size, 'two effects drew the same thing');
  });

  test('holds a module at the path of every published source file, and both classic forms', () => {
    const want = [
      ...[...src.core, ...src.hosts, ...src.themes, ...src.elements, ...src.events, ...src.effects].map(jsOf),
      'effects/index.js', 'openvfx.js', 'openvfx.all.js', 'llms.txt', 'manifest.json', 'package.json', ...classicScripts(),
    ];
    for (const path of want) assert.ok(built.files.has(path), `${path} is missing`);
    const other = [...built.files.keys()].filter((p) => !want.includes(p));
    assert.ok(other.length > 0 && other.every((p) => /^chunks\/chunk-[A-Z0-9]+\.js$/.test(p)), `unexpected files: ${other.filter((p) => !p.startsWith('chunks/')).join(', ')}`);
    for (const must of ['core/index.js', 'hosts/canvas.js', 'hosts/overlay.js', 'hosts/three.js', 'hosts/sound.js', 'hosts/feel.js', 'hosts/probe.js', 'themes/neon.js', 'themes/index.js', 'elements/index.js', 'events/bindings.js', 'events/vocabulary.js']) {
      assert.ok(built.files.has(must), `${must} is missing`);
    }
  });

  test('the quick install keeps the original script and leaves game files alone', () => {
    const root = temp();
    const files = quickFiles(built);
    const vendor = installQuick(files, root);
    assert.deepEqual(readdirSync(vendor).sort(), ['LICENSE', 'find.mjs', 'llms.txt', 'openvfx.all.js']);
    assert.deepEqual(readFileSync(join(vendor, 'openvfx.all.js')), Buffer.from(built.files.get('openvfx.all.js')));
    assert.equal(readFileSync(join(vendor, 'llms.txt'), 'utf8'), readFileSync(join(ROOT, 'docs/QUICK.md'), 'utf8').replace(/\r\n?/g, '\n'));
    writeFileSync(join(vendor, 'asset.txt'), 'keep');
    assert.equal(installQuick(files, root), vendor);
    assert.equal(readFileSync(join(vendor, 'asset.txt'), 'utf8'), 'keep');
    const conflict = temp();
    mkdirSync(join(conflict, 'vendor'));
    const existing = join(conflict, 'vendor', 'LICENSE');
    writeFileSync(existing, 'a game licence');
    assert.throws(() => installQuick(files, conflict), /Different file/);
    assert.equal(readFileSync(existing, 'utf8'), 'a game licence');
    assert.deepEqual(readdirSync(join(conflict, 'vendor')), ['LICENSE']);
  });

  test('the offline search gives short matches and exact options from the matching script', () => {
    const vendor = installQuick(quickFiles(built), temp());
    const find = (...args) => spawnSync(process.execPath, [join(vendor, 'find.mjs'), ...args],
      { encoding: 'utf8', windowsHide: true, cwd: ROOT });
    const results = find('rain', 'heal', 'hit spark');
    assert.equal(results.status, 0, results.stderr);
    assert.match(results.stdout, /^weather\.rain /m);
    assert.match(results.stdout, /^heal\.aura /m);
    assert.match(results.stdout, /^impact\.hit-spark /m);
    assert.ok(results.stdout.trim().split('\n').length <= 9);
    const info = find('EXPLOSION.BLAST', 'no-such-effect-here');
    assert.equal(info.status, 0, info.stderr);
    const effect = runClassic([['openvfx.all.js', built.files.get('openvfx.all.js')]]).EFFECTS.find(e => e.id === 'explosion.blast');
    assert.ok(info.stdout.includes(effect.use));
    for (const [name, v] of Object.entries(effect.params)) assert.ok(info.stdout.includes(`${name}=${v.default} [${v.min},${v.max}]`));
    for (const variant of Object.keys(effect.variants)) assert.ok(info.stdout.includes(variant));
    assert.match(info.stdout, /No match/);
    writeFileSync(join(vendor, 'openvfx.all.js'), 'throw new Error("wrong bundle")');
    const mismatch = find('rain');
    assert.equal(mismatch.status, 1);
    assert.match(mismatch.stderr, /matching openvfx\.all\.js/);
    assert.doesNotMatch(mismatch.stderr, /wrong bundle/);
  });

  test('the offline search API returns usable play calls and the command prints the same code', async () => {
    const vendor = installQuick(quickFiles(built), temp());
    const file = join(vendor, 'find.mjs');
    const { search } = await import(pathToFileURL(file).href);
    const V = runClassic([['openvfx.all.js', built.files.get('openvfx.all.js')]]);
    const fx = V.createVfx({ effects: V.EFFECTS, theme: V.neon, yDown: true, unit: 32, sceneImage: true });
    const all = search('*', { limit: V.EFFECTS.length });
    assert.deepEqual(all.map(hit => hit.id).sort(), Array.from(V.EFFECTS, e => e.id).sort());
    for (const hit of all) {
      const [exact] = search(hit.id, { limit: 1 });
      assert.deepEqual(exact, hit);
      const effect = V.EFFECTS.find(e => e.id === hit.id);
      assert.deepEqual(hit.parts, Array.from(V.describeEffect(effect, V.neon).parts));
      assert.equal(hit.extent, effect.extent);
      const play = new Function('fx', 'OpenVFX', 'x', 'y', hit.code);
      play(fx, V, 120, 100);
      fx.update(1 / 60);
      assert.ok(fx.active > 0, hit.id);
      fx.clear();
    }
    for (const hit of all) {
      const speed = 2, hold = 0.75;
      const end = hit.release ? hold + hit.release / speed : hit.duration / speed;
      const handle = fx.play(hit.id, { speed, hold });
      fx.update(end - 0.001);
      assert.ok(handle.alive, hit.id + ' ended too early');
      fx.update(0.002);
      assert.ok(!handle.alive, hit.id + ' ran past its advertised time');
    }
    for (const [query, id] of [['gold coin pickup', 'pickup.coin'], ['hit sparks', 'impact.hit-spark'],
      ['shield activated', 'shield.bubble'], ['pixel fire bolt', 'projectile.bolt']]) {
      assert.equal(search(query)[0].id, id, query);
    }
    assert.match(search('gold coin pickup')[0].code, /text: '\+10'.+colors: \["#ffd700"\]/);
    assert.match(search('pixel fire bolt')[0].code, /target: .*OpenVFX\.pixel.*OpenVFX\.fire/);
    // Colour and style adjectives qualify a subject without replacing it.
    for (const [phrase, plain] of [['golden coin pickup', 'gold coin pickup'],
      ['cartoon rain', 'toon rain'], ['pixelated hit spark', 'pixel hit spark']]) {
      assert.deepEqual(search(phrase), search(plain), phrase);
    }
    assert.match(search('golden hit spark')[0].code, /hit-spark.*#ffd700/);
    assert.match(search('turquoise rain')[0].code, /weather\.rain.*#40e0d0/);
    assert.match(search('pixelated hit spark')[0].code, /OpenVFX\.pixel/);
    assert.match(search('cartoon rain')[0].code, /weather\.rain.*OpenVFX\.toon/);
    assert.match(search('electricity hit spark')[0].code, /OpenVFX\.lightning/);
    assert.equal(search('ráin')[0].id, 'weather.rain');
    assert.match(search('weather.rain')[0].code, /hold: /);
    const [rain] = search('weather.rain');
    const detail = spawnSync(process.execPath, [file, rain.id], { encoding: 'utf8', windowsHide: true });
    assert.equal(detail.status, 0, detail.stderr);
    assert.ok(detail.stdout.includes('release ' + rain.release + 's'));
    for (const part of rain.parts) assert.ok(detail.stdout.includes(part));
    rain.parts.length = 0;
    assert.ok(search(rain.id)[0].parts.length > 0);
    assert.deepEqual(search('no-such-effect-here'), []);
    assert.throws(() => search('a'.repeat(201)), /200/);
    assert.throws(() => search('coin', { limit: 0 }), /positive/);
    const terms = ['gold coin pickup', 'weather.rain', 'pixel fire bolt'];
    const out = spawnSync(process.execPath, [file, '--code', ...terms], { encoding: 'utf8', windowsHide: true });
    assert.equal(out.status, 0, out.stderr);
    assert.deepEqual(out.stdout.trim().split(/\r?\n/), terms.map(q => search(q)[0].code));
  });

  test('the offline guide indexes every classic effect exactly once and names only local scripts', () => {
    const guide = text('llms.txt');
    const heading = `## ${built.manifest.effects.length} effect IDs in openvfx.all.js`;
    const [example, index] = guide.split(`\n\n${heading}\n\n`);
    assert.equal(example, readFileSync(join(ROOT, 'docs/OFFLINE.md'), 'utf8').replace(/\r\n?/g, '\n').trimEnd());
    assert.ok(index, 'missing local effect index');
    assert.ok(!guide.includes('\r'));
    const ids = index.trim().split(/\s+/);
    assert.deepEqual(ids, built.manifest.effects.map(e => e.id).sort());
    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) assert.ok(built.files.has(`classic/effects/${id.replace('.', '/')}.js`), id);
    const scripts = [...example.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(scripts, ['vendor/openvfx.all.js']);
    assert.ok(built.files.has(scripts[0].slice('vendor/'.length)));
  });

  test('a classic block effect links to the runtime and describes its named layers', () => {
    const script = 'classic/effects/lightning/floor-flash.js';
    const v = runClassic([['openvfx.js', built.files.get('openvfx.js')], [script, built.files.get(script)]]);
    assert.deepEqual(idsIn(v), ['lightning.floor-flash']);
    const summary = v.describeEffect(v.EFFECTS[0], v.neon);
    assert.ok(summary.parts.includes('contact'));
    assert.deepEqual(Array.from(summary.sheetSlots), ['energy']);
  });

  test('a second build gives the same bytes', async () => {
    const again = await buildPrebuilt({ revision: REVISION });
    assert.deepEqual([...again.files.keys()], [...built.files.keys()]);
    for (const [path, bytes] of built.files) assert.ok(again.files.get(path).equals(bytes), `${path} differs on a second build`);
  });

  test('the manifest lists every file with its true size, hashes and integrity value', () => {
    const manifest = JSON.parse(text('manifest.json'));
    assert.deepEqual(manifest, built.manifest);
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    assert.equal(manifest.version, pkg.version);
    assert.equal(manifest.revision, REVISION);
    assert.equal(manifest.base, `https://openvfx.ai/registry/${PREBUILT_DIR}/${lineOf(pkg.version)}/`);
    assert.equal(manifest.global, GLOBAL);
    const paths = manifest.files.map((f) => f.path);
    assert.deepEqual(paths, [...built.files.keys()].filter((p) => p !== 'manifest.json'));
    assert.deepEqual(paths, [...paths].sort());
    for (const f of manifest.files) {
      const bytes = built.files.get(f.path);
      assert.equal(f.bytes, bytes.length, f.path);
      assert.equal(f.gzip, gzipSync(bytes, { level: 9 }).length, f.path);
      assert.equal(f.sha256, createHash('sha256').update(bytes).digest('hex'), f.path);
      assert.equal(f.integrity, `sha384-${createHash('sha384').update(bytes).digest('base64')}`, f.path);
      for (const need of f.needs ?? []) assert.ok(built.files.has(need), `${f.path} needs ${need}, which is not built`);
    }
    assert.deepEqual(manifest.effects, src.effects.map((file) => ({ id: idOf(file), module: jsOf(file), classic: `classic/${jsOf(file)}` })));
  });

  test('a module lists every file it loads, and no file imports anything outside the folder', () => {
    const byPath = new Map(built.manifest.files.map((f) => [f.path, f]));
    for (const [path, bytes] of built.files) {
      if (!path.endsWith('.js')) continue;
      const code = bytes.toString('utf8');
      const specs = [...code.matchAll(/(?:\bfrom|\bimport)\s*"([^"]+)"/g)].map((m) => m[1]);
      if (path === 'openvfx.js' || path === 'openvfx.all.js' || path.startsWith('classic/')) {
        assert.ok(!/^\s*(?:import|export)\b/m.test(code.replace(/^\/\*.*?\*\/\n/, '').slice(0, 20)), `${path} is a classic script and must not be a module`);
        continue;
      }
      const needs = byPath.get(path).needs ?? [];
      for (const spec of specs) {
        assert.ok(spec.startsWith('./') || spec.startsWith('../'), `${path} imports "${spec}"`);
        const target = new URL(spec, `file:///${path}`).pathname.slice(1);
        assert.ok(built.files.has(target), `${path} imports ${spec}, which is not built`);
        assert.ok(needs.includes(target), `${path} imports ${target} and the manifest does not list it`);
      }
    }
  });

  test('the files are ASCII and name no folder of the machine that built them', () => {
    const root = [ROOT, ROOT.split('\\').join('/'), ROOT.split('\\').join('\\\\')];
    for (const [path, bytes] of built.files) {
      assert.ok(bytes.every((b) => b < 128), `${path} holds a byte outside ASCII`);
      const code = bytes.toString('utf8');
      for (const r of root) assert.ok(!code.includes(r), `${path} names the folder it was built in`);
      assert.ok(!/[A-Za-z]:[\\/]{1,2}Users|\/home\/|\/Users\//.test(code), `${path} names a home folder`);
    }
  });

  test('its package.json carries the name, version and licence, and the repository\'s own word on publishing', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    const made = JSON.parse(text('package.json'));
    assert.equal(made.name, pkg.name);
    assert.equal(made.version, pkg.version);
    assert.equal(made.license, pkg.license);
    assert.equal(made.private, pkg.private);
    assert.equal(made.type, 'module');
    for (const field of ['main', 'unpkg', 'jsdelivr']) assert.ok(built.files.has(made[field]), `${field}: ${made[field]}`);
    assert.equal(made.dependencies, undefined);
  });

  test('the sizes add each shared file once', () => {
    const sizes = sizesOf(built.manifest);
    const byPath = new Map(built.manifest.files.map((f) => [f.path, f]));
    assert.equal(sizes.runtime.bytes, built.files.get('openvfx.js').length);
    assert.equal(sizes.all.bytes, built.files.get('openvfx.all.js').length);
    assert.ok(sizes.all.bytes > sizes.runtime.bytes);
    const one = costOf(built.manifest, ['hosts/canvas.js']);
    const two = costOf(built.manifest, ['hosts/canvas.js', 'hosts/canvas.js', 'themes/neon.js']);
    assert.equal(one.bytes, [...(byPath.get('hosts/canvas.js').needs ?? []), 'hosts/canvas.js'].reduce((n, p) => n + byPath.get(p).bytes, 0));
    assert.ok(two.bytes > one.bytes && two.bytes < one.bytes + costOf(built.manifest, ['themes/neon.js']).bytes + 1);
    assert.ok(sizes.firstPage.smallest.modules.bytes < sizes.firstPage.smallest.classic.bytes, 'a first page costs less as modules than as the whole runtime');
    assert.throws(() => costOf(built.manifest, ['hosts/nothing.js']), /not in the manifest/);
  });
});

describe('in a copy of the tree', () => {
  // A copy of the source and of the generator inside the repository, so the copy still finds esbuild. Files are added
  // to the copy and taken away again: nothing in the repository itself changes.
  const root = join(ROOT, '.preview', 'prebuilt-test', String(process.pid));
  let copy;
  let hitSpark;
  const put = (path, content) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  };
  /** Build the copy with these files added, then take them away again. */
  const buildWith = async (added) => {
    for (const [path, content] of Object.entries(added)) put(path, content);
    try {
      return await copy.buildPrebuilt({ revision: REVISION });
    } finally {
      for (const path of Object.keys(added)) rmSync(join(root, path), { force: true });
    }
  };

  before(async () => {
    rmSync(root, { recursive: true, force: true });
    const keep = (path) => !/\.test\.(?:ts|mjs)$/.test(path);
    for (const part of ['core', 'shapes', 'blocks', 'paths', 'themes', 'elements', 'events', 'hosts', 'render', 'effects', 'package.json', 'docs/OFFLINE.md', 'tools/lib/prebuilt.mjs', 'tools/lib/effects.mjs', 'tools/lib/role-record.mjs', 'tools/vfx.mjs', 'registry/roles']) {
      cpSync(join(ROOT, part), join(root, part), { recursive: true, filter: keep });
    }
    copy = await import(pathToFileURL(join(root, 'tools', 'lib', 'prebuilt.mjs')).href);
    hitSpark = readFileSync(join(ROOT, 'effects', 'impact', 'hit-spark.ts'), 'utf8');
    assert.ok(hitSpark.includes("id: 'impact.hit-spark'"));
  });
  after(() => {
    rmSync(root, { recursive: true, force: true });
    try {
      rmdirSync(join(ROOT, '.preview', 'prebuilt-test'));
    } catch {
      // Another run still has its copy there.
    }
  });

  test('the same tree in another folder gives the same bytes', async () => {
    const again = await copy.buildPrebuilt({ revision: REVISION });
    assert.deepEqual([...again.files.keys()], [...built.files.keys()]);
    for (const [path, bytes] of built.files) assert.ok(again.files.get(path).equals(bytes), `${path} depends on where the repository is`);
  });

  test('a new host, a new theme and a new effect are built with no change to the generator', async () => {
    const more = await buildWith({
      'hosts/extra.ts': "import { createVfx } from '../core/player.ts';\nimport type { VfxOptions } from '../core/types.ts';\n\nexport function mountExtra(options: VfxOptions) {\n  return { vfx: createVfx(options) };\n}\n",
      'themes/dusk.ts': "import type { Theme } from '../core/types.ts';\nimport { neon } from './neon.ts';\n\nexport const dusk: Theme = { ...neon, id: 'dusk' };\n",
      'effects/impact/hit-twin.ts': hitSpark.replace("id: 'impact.hit-spark'", "id: 'impact.hit-twin'"),
    });
    for (const path of ['hosts/extra.js', 'themes/dusk.js', 'effects/impact/hit-twin.js', 'classic/effects/impact/hit-twin.js']) assert.ok(more.files.has(path), `${path} was not built`);
    assert.ok(more.files.get('effects/index.js').toString('utf8').includes('"./impact/hit-twin.js"'));
    assert.ok(more.manifest.effects.some((e) => e.id === 'impact.hit-twin' && e.classic === 'classic/effects/impact/hit-twin.js'));
    assert.ok(more.files.get('llms.txt').toString('utf8').split(/\s+/).includes('impact.hit-twin'));
    const all = runClassic([['openvfx.all.js', more.files.get('openvfx.all.js')]]);
    assert.equal(typeof all.mountExtra, 'function');
    assert.equal(all.dusk.id, 'dusk');
    // The list is in the order of the files, as everywhere else: 'earth/clay-accounting-tokens.ts' comes before
    // 'earth/clay.ts', though 'earth.clay' sorts first as an id.
    assert.deepEqual(idsIn(all), [...src.effects, 'effects/impact/hit-twin.ts'].sort().map(idOf));
    const some = runClassic([['openvfx.js', more.files.get('openvfx.js')], ['twin', more.files.get('classic/effects/impact/hit-twin.js')]]);
    assert.deepEqual(idsIn(some), ['impact.hit-twin']);
    // The files that were there before are the same, but for the ones that list or hold everything.
    assert.ok(more.files.get('effects/impact/hit-spark.js').equals(built.files.get('effects/impact/hit-spark.js')));
    assert.ok(more.files.get('classic/effects/pickup/coin.js').equals(built.files.get('classic/effects/pickup/coin.js')));
  });

  test('a file that imports a package stops the build and is named', async () => {
    await assert.rejects(
      buildWith({ 'hosts/needs-package.ts': "import { build } from 'esbuild';\n\nexport const needsPackage = (): unknown => build;\n" }),
      /hosts\/needs-package\.ts imports the package "esbuild"\. A prebuilt file runs with no package/,
    );
  });

  test('a published file that imports the effect list stops the build', async () => {
    await assert.rejects(
      buildWith({ 'hosts/takes-all.ts': "import { EFFECTS } from '../effects/index.ts';\n\nexport const takesAll = (): number => EFFECTS.length;\n" }),
      /hosts\/takes-all\.ts imports effects\/index\.ts\. A published file takes its effects as an argument/,
    );
  });

  test('two files that export one name with different meanings stop the build, and so does a name the runtime keeps', async () => {
    await assert.rejects(buildWith({ 'hosts/clash.ts': "export const neon = 'not the theme';\n" }), /the global OpenVFX cannot hold "neon" \([^)]*hosts\/clash\.ts[^)]*\)/);
    await assert.rejects(buildWith({ 'hosts/own.ts': 'export const EFFECTS: number[] = [];\n' }), /The classic runtime keeps "EFFECTS" for itself, and hosts\/own\.ts exports the same name/);
  });

  test('an effect that imports a host stops the build', async () => {
    await assert.rejects(
      buildWith({ 'effects/impact/hit-bad.ts': `import { createFeel } from '../../hosts/feel.ts';\n${hitSpark.replace("id: 'impact.hit-spark'", "id: 'impact.hit-bad'")}\nexport const unused = createFeel;\n` }),
      /effects\/impact\/hit-bad\.ts imports hosts\/feel\.ts\. An effect imports only core\/, blocks\/ and shapes\//,
    );
  });
});

describe('effects by words in the classic runtime (find, load, play)', () => {
  const BASE = 'https://registry.test/registry/';
  /**
   * A page with no browser: openvfx.js loaded by a script tag at BASE/dist/v0/, a keyword index at BASE/k/v1/ made from
   * the effect sources, and a document whose script tags run the built effect scripts.
   */
  async function page() {
    const find = await source('core/find.ts');
    const effects = [];
    for (const file of src.effects) effects.push((await source(file)).default);
    const rows = effects.map((d) => ({ id: d.id, title: d.title, category: d.category, use: d.use, find: d.find, events: d.events, params: Object.keys(d.params), variants: Object.keys(d.variants ?? {}), timing: d.timing, duration: d.duration, needs: d.needs ?? [], elemental: d.elemental === true, ...(d.id === 'pickup.coin' ? { aliases: ['old.coin'] } : {}) }));
    const links = [{ id: 'head:coin storm', e: ['explosion.blast', 'pickup.coin'], o: [{ colors: ['#00ff00'] }, {}], k: ['coin storm'], p: 0.9, level: 'judged' }];
    const index = find.splitIndex(find.buildIndex(rows, { links }), { registry: 'r1', themes: ['neon', 'toon', 'pixel'], elements: ['fire', 'ice'], buckets: 8 });
    const appended = [];
    const fetched = [];
    const context = vm.createContext({
      console, setTimeout, URL,
      fetch: async (url) => {
        fetched.push(url);
        const path = String(url).replace(`${BASE}k/v1/`, '');
        const body = index.get(path);
        return { ok: body !== undefined, status: body === undefined ? 404 : 200, json: async () => JSON.parse(body) };
      },
      document: {
        currentScript: { src: `${BASE}dist/v0/openvfx.js` },
        createElement: () => ({ src: '', async: false, onload: null, onerror: null }),
        head: {
          appendChild(script) {
            appended.push(script.src);
            setTimeout(() => {
              const path = script.src.replace(`${BASE}dist/v0/`, '');
              if (!built.files.has(path)) return script.onerror();
              vm.runInContext(text(path), context, { filename: path });
              script.onload();
            }, 1);
          },
        },
      },
    });
    vm.runInContext(text('openvfx.js'), context, { filename: 'openvfx.js' });
    return { V: context[GLOBAL], appended, fetched, revision: JSON.parse(index.get('manifest.json')).revision };
  }

  test('find reads the split index from beside the runtime and turns words into options', async () => {
    const { V, fetched } = await page();
    const [best] = await V.find('red explosion blast');
    assert.equal(best.effect, 'explosion.blast');
    assert.deepEqual(JSON.parse(JSON.stringify(best.options)), { colors: ['#ff3030'] });
    assert.ok(fetched.every((u) => u.startsWith(`${BASE}k/v1/`)), fetched.join(' '));
    assert.ok(fetched.some((u) => /\/t\/\d+\.[0-9a-f]{8}\.json$/.test(u)), 'buckets are fetched by their content hash');
    const [nothing] = await V.find('xyzzy');
    assert.equal(nothing.level, 'kind', 'never empty: the nearest kind');
    assert.ok(nothing.p < 0.5);
  });

  test('find and play pinned to a revision read that revision\'s manifest', async () => {
    const { V, fetched, revision } = await page();
    const [best] = await V.find('red explosion blast', { revision });
    assert.equal(best.effect, 'explosion.blast');
    assert.ok(fetched.includes(`${BASE}k/v1/m/${revision}.json`));
    assert.ok(!fetched.includes(`${BASE}k/v1/manifest.json`));
    await assert.rejects(V.find('red explosion', { revision: 'deadbeef' }), /HTTP 404/);
    await assert.rejects(V.find('red explosion', { revision: '../x' }), /not a keyword index revision/);
  });

  test('load adds an effect script once, however often and however soon it is asked for', async () => {
    const { V, appended } = await page();
    const [a, b] = await Promise.all([V.load('explosion.blast'), V.load('explosion.blast')]);
    assert.equal(a, b);
    assert.equal(a.id, 'explosion.blast');
    assert.equal(await V.load('explosion.blast'), a);
    assert.deepEqual(appended, [`${BASE}dist/v0/classic/effects/explosion/blast.js`]);
    assert.deepEqual(idsIn(V), ['explosion.blast']);
    await assert.rejects(V.load('../../evil'), /not an effect id/);
    await assert.rejects(V.load('nope.missing'), /could not load/);
    await assert.rejects(V.load('nope.missing'), /could not load/, 'a failed load can be tried again');
    assert.equal(appended.length, 3);
  });

  test('play finds, loads, adds and plays the best match with its options; nothing found gives null', async () => {
    const { V, appended } = await page();
    const fx = V.createVfx({ theme: V.neon, effects: V.EFFECTS });
    const handle = await V.play(fx, 'pixel coin pickup', { x: 10, y: 20 });
    assert.equal(handle.alive, true);
    assert.equal(fx.has('pickup.coin'), true, 'added to the player, so it plays by id and answers events from now on');
    fx.update(0.1);
    const f = fx.frame();
    assert.ok(f.markCount + f.vertCount + f.items.length > 0, 'it draws');
    assert.equal((await V.play(fx, 'pixel coin pickup', { x: 0, y: 0 })).alive, true);
    assert.equal(appended.length, 1, 'the script was added once');
    assert.ok(await V.play(fx, 'xyzzy'), 'never nothing: the nearest kind plays');
    assert.equal(fx.cue('pickup.coin').alive, true);
  });

  test('a pair link plays both effects as one combination; an earlier id loads the live effect', async () => {
    const { V, appended } = await page();
    const fx = V.createVfx({ theme: V.neon, effects: V.EFFECTS });
    const [pair] = await V.find('coin storm');
    assert.equal(pair.steps.map((x) => x.effect).join(' + '), 'explosion.blast + pickup.coin');
    const handle = await V.play(fx, 'coin storm', { x: 10, y: 20 });
    assert.equal(handle.alive, true);
    assert.equal(fx.has('explosion.blast') && fx.has('pickup.coin'), true);
    fx.update(0.1);
    const f = fx.frame();
    assert.ok(f.markCount + f.vertCount + f.items.length > 0, 'it draws');
    assert.equal(appended.length, 2);
    assert.equal((await V.load('old.coin')).id, 'pickup.coin');
  });
});

describe('writing and verifying', () => {
  test('writePrebuilt writes v<major>/ under the folder it is given, and verifyPrebuilt agrees', async () => {
    const out = temp();
    const written = await writePrebuilt(out, { revision: REVISION });
    assert.equal(written.dir, join(out, lineOf(built.version)));
    for (const [path, bytes] of built.files) assert.ok(readFileSync(join(written.dir, path)).equals(bytes), path);
    assert.deepEqual((await verifyPrebuilt(out, { revision: REVISION })).problems, []);
  });

  test('verifyPrebuilt names a changed file, a missing file and a file that is no longer built', async () => {
    const out = temp();
    const { dir: made } = await writePrebuilt(out, { revision: REVISION });
    writeFileSync(join(made, 'openvfx.js'), `${text('openvfx.js')}\n// changed`);
    rmSync(join(made, 'hosts', 'canvas.js'));
    writeFileSync(join(made, 'chunks', 'chunk-OLD.js'), 'export{};');
    const { problems } = await verifyPrebuilt(out, { revision: REVISION });
    assert.deepEqual(problems.sort(), ['chunks/chunk-OLD.js is no longer built', 'hosts/canvas.js is missing', 'openvfx.js differs from what this tree builds']);
    // Another revision changes the manifest and nothing else.
    assert.deepEqual((await verifyPrebuilt(site, { revision: 'another' })).problems, ['manifest.json differs from what this tree builds']);
  });

  test('writing again clears what an earlier run left, and never a folder it did not write', async () => {
    const out = temp();
    const { dir: made } = await writePrebuilt(out, { revision: REVISION });
    writeFileSync(join(made, 'chunks', 'chunk-OLD.js'), 'export{};');
    await writePrebuilt(out, { revision: REVISION });
    assert.deepEqual((await verifyPrebuilt(out, { revision: REVISION })).problems, []);

    const other = temp();
    mkdirSync(join(other, lineOf(built.version)), { recursive: true });
    writeFileSync(join(other, lineOf(built.version), 'keep.txt'), 'not ours');
    await assert.rejects(writePrebuilt(other, { revision: REVISION }), /was not written by tools\/prebuilt\.mjs/);
    assert.equal(readFileSync(join(other, lineOf(built.version), 'keep.txt'), 'utf8'), 'not ours');
  });

  test('the command writes the folder, prints the sizes, and --verify exits 1 on a folder that is not what the tree builds', async () => {
    const command = (...args) => new Promise((done) => {
      execFile(process.execPath, [join(ROOT, 'tools', 'prebuilt.mjs'), ...args], { cwd: ROOT }, (error, stdout, stderr) => done({ code: error ? error.code : 0, stdout, stderr }));
    });
    const out = temp();
    const wrote = await command('--out', out);
    assert.equal(wrote.code, 0, wrote.stderr);
    assert.match(wrote.stdout, new RegExp(`^Wrote ${built.files.size} files to .*/${lineOf(built.version)}/ \\(version `));
    assert.match(wrote.stdout, /openvfx\.all\.js \(runtime and every effect\)\s+[\d.]+ kB\s+[\d.]+ kB gzipped/);
    for (const [path, bytes] of built.files) if (path !== 'manifest.json') assert.ok(readFileSync(join(out, lineOf(built.version), path)).equals(bytes), path);

    const good = await command('--verify', '--out', out);
    assert.equal(good.code, 0, good.stderr);
    assert.match(good.stdout, /matches this tree/);
    writeFileSync(join(out, lineOf(built.version), 'openvfx.js'), 'changed');
    const bad = await command('--verify', '--out', out);
    assert.equal(bad.code, 1);
    assert.match(bad.stderr, /openvfx\.js differs from what this tree builds/);
    assert.match(bad.stderr, /Run: node tools\/prebuilt\.mjs/);

    const sizes = JSON.parse((await command('--json', '--out', out)).stdout);
    assert.equal(sizes.version, built.version);
    assert.equal(sizes.sizes.all.bytes, built.files.get('openvfx.all.js').length);
    assert.equal((await command('--out')).code, 1);
  });

  test('without a revision given, the manifest carries the registry\'s', async () => {
    const { buildRegistry } = await import('./lib/registry.mjs');
    const real = await buildPrebuilt();
    assert.equal(real.revision, (await buildRegistry()).index.revision);
    assert.match(real.revision, /^[0-9a-f]{16}$/);
    for (const [path, bytes] of built.files) if (path !== 'manifest.json') assert.ok(real.files.get(path).equals(bytes), `${path} depends on the revision`);
  });
});

describe('the modules, imported in plain Node', () => {
  const built$ = (path) => import(pathToFileURL(join(dir, path)).href);

  test('every effect draws the same frames and sends the same events as its TypeScript source', async () => {
    const core = await built$('core/index.js');
    const { neon } = await built$('themes/neon.js');
    const { BINDINGS } = await built$('events/bindings.js');
    const effects = [];
    for (const file of src.effects) effects.push((await built$(jsOf(file))).default);
    sameAsSource(playAll({ createVfx: core.createVfx, theme: neon, effects, events: BINDINGS }), 'modules');
  });

  test('modules, classic scripts and the all-in-one bundle expose the same part roles', async () => {
    const file = 'effects/impact/hit-spark.js';
    const roles = JSON.parse(readFileSync(join(ROOT, 'registry/roles/impact.hit-spark.json'), 'utf8')).roles;
    assert.deepEqual((await built$(file)).default.roles, roles);
    for (const scripts of [['openvfx.all.js'], ['openvfx.js', `classic/${file}`]]) {
      const context = vm.createContext({ console });
      for (const script of scripts) vm.runInContext(text(script), context);
      const hit = context[GLOBAL].EFFECTS.find((e) => e.id === 'impact.hit-spark');
      assert.deepEqual({ ...hit.roles }, roles);
    }
  });

  test('the effect list holds each effect\'s own module, in the order of the files', async () => {
    const { EFFECTS } = await built$('effects/index.js');
    assert.deepEqual(EFFECTS.map((e) => e.id), src.effects.map(idOf));
    for (const [i, file] of src.effects.entries()) assert.equal(EFFECTS[i], (await built$(jsOf(file))).default, `${file}: the list holds a second copy`);
    const { EFFECTS: fromSource } = await source('effects/index.ts').catch(() => ({ EFFECTS: null }));
    if (fromSource) assert.deepEqual(EFFECTS.map((e) => e.id), fromSource.map((e) => e.id));
  });

  test('a host file, a theme file and an effect file share one core', async () => {
    const core = await built$('core/index.js');
    const { createProbe } = await built$('hosts/probe.js');
    const { neon } = await built$('themes/neon.js');
    const themes = await built$('themes/index.js');
    const { BINDINGS } = await built$('events/bindings.js');
    const hit = (await built$('effects/impact/hit-spark.js')).default;
    assert.equal(themes.neon, neon, 'themes/index.js holds a second copy of the neon theme');

    // An effect from its own file plays through the player inside the host's file.
    const probe = createProbe({ theme: neon, effects: [hit], events: BINDINGS, unit: 1, yDown: false });
    probe.vfx.cue('hit.heavy', { x: 0, y: 0 });
    probe.advance(0.1);
    assert.ok(probe.look().drawn, 'the effect drew nothing through the host');
    assert.deepEqual(probe.warnings, []);
    // The frame the host's player hands out is made by the class core/index.js exports: there is one core, not two.
    assert.ok(probe.vfx.frame() instanceof core.Frame, 'the host file carries its own copy of the core');
    assert.ok(Object.isFrozen(hit), 'defineEffect did not run');

    // And the core's code is in one file only: the text of this message from defineShape appears once in the folder.
    const holders = [...built.files.keys()].filter((p) => !p.startsWith('classic/') && !p.startsWith('openvfx') && text(p).includes('name must be kebab case'));
    assert.equal(holders.length, 1, `the core's defineShape is in ${holders.join(', ')}`);
  });

  test('every module file can be imported, and exports what its source exports', async () => {
    for (const file of [...src.core, ...src.hosts, ...src.themes, ...src.elements, ...src.events]) {
      const want = Object.keys(await source(file)).sort();
      assert.deepEqual(Object.keys(await built$(jsOf(file))).sort(), want, file);
    }
  });
});

describe('the classic scripts, run with no browser', () => {
  const runtime = () => runClassic([['openvfx.js', text('openvfx.js')]]);

  test('missing player options identify the field without printing a minified runtime line', () => {
    // Node includes the offending source line in an uncaught diagnostic. In a minified
    // player this line alone used to be tens of kilobytes.
    const check = (name, args) => {
      const result = spawnSync(process.execPath, args, { encoding: 'utf8', windowsHide: true });
      assert.ifError(result.error);
      assert.equal(result.status, 1);
      const bytes = Buffer.byteLength(result.stderr);
      assert.ok(bytes < 4096, `${name} printed ${bytes} bytes for a missing theme`);
      assert.match(result.stderr, /TypeError: OpenVFX createVfx.*theme.*OpenVFX\.neon/);
    };
    for (const name of ['openvfx.js', 'openvfx.all.js']) {
      const code = [
        "const vm = require('node:vm'), fs = require('node:fs'), context = {};",
        "vm.runInNewContext(fs.readFileSync(process.argv[1], 'utf8'), context);",
        'const V = context.OpenVFX;',
        'V.createVfx({ effects: V.EFFECTS, unit: 40, yDown: true });',
      ].join('\n');
      check(name, ['-e', code, join(dir, name)]);
    }
    check('core/index.js', ['--input-type=module', '-e',
      'const V = await import(process.argv[1]); V.createVfx({ effects: [] });',
      pathToFileURL(join(dir, 'core/index.js')).href]);
    const V = runtime();
    assert.throws(() => V.createVfx({ theme: 'neon', effects: [] }), /theme.*OpenVFX\.neon/);
    assert.throws(() => V.createVfx({ theme: V.neon }), /effects.*OpenVFX\.EFFECTS/);
    assert.equal(V.createVfx({ theme: V.neon, effects: [] }).active, 0);
  });

  test('the global holds everything the runtime\'s source files export, and an empty effect list', async () => {
    const global = runtime();
    for (const file of [...src.core, ...src.hosts, ...src.themes, ...src.elements, ...src.events]) {
      for (const [name, value] of Object.entries(await source(file))) {
        assert.ok(name in global, `${GLOBAL}.${name} (${file}) is missing`);
        assert.equal(typeof global[name], typeof value, `${GLOBAL}.${name}`);
      }
    }
    for (const name of ['createVfx', 'defineEffect', 'mountCanvas', 'mountGameOverlay', 'mountPageOverlay', 'mountThree', 'mountPhaser', 'mountPixi', 'createProbe', 'createSynth', 'createFeel', 'neon', 'toon', 'pixel', 'THEMES', 'ELEMENTS', 'fire', 'BINDINGS', 'EVENTS']) {
      assert.ok(global[name] !== undefined, `${GLOBAL}.${name}`);
    }
    assert.deepEqual([...global.EFFECTS], []);
    assert.equal(global.VERSION, built.version);
  });

  test('each effect script adds its effect, and it draws the same frames as its TypeScript source', () => {
    const global = runClassic([['openvfx.js', text('openvfx.js')], ...classicScripts().map((p) => [p, text(p)])]);
    assert.deepEqual(idsIn(global), src.effects.map(idOf));
    sameAsSource(playAll({ createVfx: global.createVfx, theme: global.neon, effects: global.EFFECTS, events: global.BINDINGS }), 'classic scripts');
  });

  test('openvfx.all.js alone holds every effect and draws the same frames', () => {
    const global = runClassic([['openvfx.all.js', text('openvfx.all.js')]]);
    assert.deepEqual(idsIn(global), src.effects.map(idOf));
    sameAsSource(playAll({ createVfx: global.createVfx, theme: global.neon, effects: global.EFFECTS, events: global.BINDINGS }), 'openvfx.all.js');
  });

  test('an effect script takes the core from the runtime and defines its effect once', () => {
    for (const script of classicScripts()) {
      const context = vm.createContext({ console });
      vm.runInContext(text('openvfx.js'), context);
      const global = context[GLOBAL];
      const defined = [];
      const from = global._prebuilt.from;
      global._prebuilt.from = (file) => {
        const take = from(file);
        return (name) => (name === 'defineEffect' ? (def) => (defined.push(def.id), take(name)(def)) : take(name));
      };
      vm.runInContext(text(script), context);
      assert.deepEqual(defined, [global.EFFECTS[0].id], `${script} did not define its effect through the runtime, or did so twice`);
      assert.equal(global.EFFECTS.length, 1);
      assert.ok(built.files.get(script).length < built.files.get('openvfx.js').length / 4, `${script} is too large to hold no core`);
    }
  });

  test('an effect script loaded with no runtime says what to do', () => {
    const script = 'classic/effects/impact/hit-spark.js';
    const message = beforeRuntimeMessage(script, built.version);
    assert.match(message, /openvfx\.js/);
    assert.match(message, /openvfx\.all\.js/);
    assert.throws(() => runClassic([[script, text(script)]]), (error) => error.message === message);
    // Something else called OpenVFX in the page is not the runtime either.
    const context = vm.createContext({ console, [GLOBAL]: {} });
    assert.throws(() => vm.runInContext(text(script), context), (error) => error.message === message);
  });

  test('an effect script loaded twice says so, and the list keeps one', () => {
    const script = 'classic/effects/impact/hit-spark.js';
    const context = vm.createContext({ console });
    vm.runInContext(text('openvfx.js'), context);
    vm.runInContext(text(script), context);
    assert.throws(() => vm.runInContext(text(script), context), /the effect "impact\.hit-spark" is already loaded, so classic\/effects\/impact\/hit-spark\.js was loaded twice\. Remove one of its script tags\./);
    assert.deepEqual(idsIn(context[GLOBAL]), ['impact.hit-spark']);
  });

  test('an effect script after openvfx.all.js says the effect is already there', () => {
    const script = 'classic/effects/pickup/coin.js';
    const context = vm.createContext({ console });
    vm.runInContext(text('openvfx.all.js'), context);
    assert.throws(() => vm.runInContext(text(script), context), /openvfx\.all\.js holds every effect\. Remove the script tag for classic\/effects\/pickup\/coin\.js/);
    assert.equal(context[GLOBAL].EFFECTS.length, src.effects.length);
  });

  test('the runtime loaded twice says so, and the first one stays', () => {
    const script = 'classic/effects/impact/hit-spark.js';
    for (const second of ['openvfx.js', 'openvfx.all.js']) {
      const context = vm.createContext({ console });
      vm.runInContext(text('openvfx.js'), context);
      vm.runInContext(text(script), context);
      const first = context[GLOBAL];
      assert.throws(() => vm.runInContext(text(second), context), /the runtime was loaded twice on this page\. Keep one script tag/);
      assert.equal(context[GLOBAL], first);
      assert.deepEqual(idsIn(first), ['impact.hit-spark']);
    }
  });

  test('an effect script from another version, or one that needs a name the runtime lacks, is refused with the reason', () => {
    const global = runtime();
    const def = global.defineEffect;
    assert.equal(typeof def, 'function');
    assert.throws(() => global._prebuilt.add({ id: 'impact.other' }, 'classic/effects/impact/other.js', '9.9.9'), new RegExp(`was built for version 9\\.9\\.9 and the runtime on this page is version ${built.version.replaceAll('.', '\\.')}`));
    assert.throws(() => global._prebuilt.from('core/index.ts')('noSuchName'), /needs "noSuchName" from core\/index\.ts, which the runtime on this page does not have/);
    assert.throws(() => global._prebuilt.from('core/nothing.ts')('ease'), /needs "ease" from core\/nothing\.ts/);
    assert.equal(global._prebuilt.from('core/index.ts')('defineEffect'), def);
    assert.deepEqual([...global.EFFECTS], []);
  });
});

// ---- In a browser -------------------------------------------------------------------------------------------------
// Skipped, with the reason, when OPENVFX_NO_BROWSER=1 or no Chrome or Edge is installed. The browser is headless.

const browser = await browserStatus();
const noBrowser = browser.ok ? false : browser.reason;

/** A canvas, and a function that mounts the canvas host on it, cues two events and reports the pixels drawn. */
const STAGE = `<canvas id="c" width="320" height="240" style="width:320px;height:240px"></canvas>
<script>
function drawWith(parts) {
  const canvas = document.getElementById('c');
  const host = parts.mountCanvas(canvas, { theme: parts.theme, effects: parts.effects, events: parts.events, warm: false, seed: 7 });
  host.resize(320, 240, 1);
  host.vfx.cue('hit.heavy', { x: 160, y: 120, seed: 3 });
  host.vfx.cue('pickup.coin', { x: 80, y: 70, seed: 4 });
  host.vfx.update(0.1);
  host.render();
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  const ctx = copy.getContext('2d');
  ctx.drawImage(canvas, 0, 0);
  const data = ctx.getImageData(0, 0, copy.width, copy.height).data;
  let lit = 0;
  let hash = 2166136261;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 8) lit += 1;
  for (let i = 0; i < data.length; i += 1) hash = Math.imul(hash ^ data[i], 16777619) >>> 0;
  return { lit, hash, width: canvas.width, height: canvas.height, effects: parts.effects.map((e) => e.id) };
}
const classicParts = () => ({ mountCanvas: OpenVFX.mountCanvas, theme: OpenVFX.neon, effects: OpenVFX.EFFECTS, events: OpenVFX.BINDINGS });
</script>`;
// The empty icon stops the browser asking the test's server for a favicon it does not have.
const html = (body) => `<!doctype html><html><head><meta charset="utf-8"><title>prebuilt test</title><link rel="icon" href="data:,"></head><body style="margin:0;background:#111">${body}</body></html>`;
const TWO = ['impact.hit-spark', 'pickup.coin'];

/** A local server. `answer(path)` returns { body, type, headers } or null for a 404. */
async function serve(answer) {
  const server = createServer((req, res) => {
    const found = answer(decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (!found) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': found.type, 'cache-control': 'no-store', ...found.headers });
    res.end(found.body);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((done) => {
      server.closeAllConnections();
      server.close(done);
    }),
  };
}
const typeOf = (path) => (path.endsWith('.js') ? 'text/javascript; charset=utf-8' : path.endsWith('.json') ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8');

test('the optional sheet prints matching calls, stays offline and only creates new PNGs', { skip: noBrowser, timeout: 60_000 }, async () => {
  // Keep the game under the checkout so its optional --view import can resolve playwright-core.
  const scratch = join(ROOT, '.work', 'prebuilt-tests');
  mkdirSync(scratch, { recursive: true });
  const root = mkdtempSync(join(scratch, 'sheet-'));
  temps.push(root);
  const files = quickFiles(built, { preview: true });
  const vendor = installQuick(files, root);
  assert.deepEqual(readdirSync(vendor).sort(), ['LICENSE', 'find.mjs', 'llms.txt', 'openvfx.all.js', 'preview.html']);
  for (const [name, bytes] of quickFiles(built)) assert.deepEqual(files.get(name), bytes);
  const file = join(vendor, 'find.mjs');
  const { search } = await import(pathToFileURL(file).href);
  const terms = ['golden hit spark', 'pixel fire bolt', 'rain', 'no-such-effect-here'];
  const run = (...args) => spawnSync(process.execPath, [file, '--code', '--view', ...args], {
    encoding: 'utf8', windowsHide: true, cwd: root, timeout: 30_000,
    env: { ...process.env, OPENVFX_BROWSER: findBrowser() },
  });
  const path = join(root, 'preview test.png');
  const made = run(path, ...terms);
  assert.equal(made.status, 0, made.stderr || made.error?.message);
  const lines = made.stdout.trim().split(/\r?\n/);
  assert.match(lines.pop(), /^\/\/ No match/);
  assert.deepEqual(lines, terms.slice(0, -1).map(q => search(q)[0].code));
  const png = readFileSync(path);
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 920);
  assert.ok(png.readUInt32BE(20) > 400);
  assert.equal(run(path, 'rain').status, 1);
  assert.deepEqual(readFileSync(path), png);
  assert.equal(run('unsafe.js', 'rain').status, 1);
  assert.ok(!existsSync(join(root, 'unsafe.js')));
  assert.equal(run('large.png', ...Array(9).fill('rain')).status, 1);
  assert.ok(!existsSync(join(root, 'large.png')));
});

for (const blocked of [false, true]) {
  test(`the offline effect preview matches Node and shows short effects with WebGL2 ${blocked ? 'disabled' : 'enabled'}`,
    { skip: noBrowser, timeout: 60_000 }, async () => {
      const vendor = installQuick(quickFiles(built, { preview: true }), temp());
      const url = pathToFileURL(join(vendor, 'preview.html'));
      const { search } = await import(pathToFileURL(join(vendor, 'find.mjs')).href);
      const { page, close, problems, warnings } = await openPage({ width: 940, height: 720 });
      try {
        await page.context().setOffline(true);
        const requests = [];
        page.on('request', r => requests.push(r.url()));
        if (blocked) await page.addInitScript(() => {
          const proto = HTMLCanvasElement.prototype, context = proto.getContext;
          proto.getContext = function (type, ...rest) {
            return type === 'webgl2' ? null : context.call(this, type, ...rest);
          };
        });
        url.searchParams.set('q', 'golden hit spark');
        await page.goto(url.href);
        await page.waitForFunction(() => document.documentElement.dataset.status === 'ready');
        assert.equal(await page.locator('html').getAttribute('data-status'), 'ready');
        assert.equal(await page.locator('.bar code').textContent(), search('golden hit spark')[0].code);
        const changes = await page.locator('figure canvas').evaluateAll(list => list.map(canvas => {
          const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
          let count = 0;
          for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 30 || pixels[i + 1] > 48 || pixels[i + 2] > 65) count++;
          return count;
        }));
        assert.equal(changes.length, 3);
        assert.ok(changes.filter(x => x > 10).length >= 2, JSON.stringify(changes));
        assert.ok(new Set(changes).size > 1, 'three distinct sample times must show motion');
        // A snapshot taken during shader setup will stay blank even if the bridge recovers.
        const waiting = await page.evaluate(async () => {
          const original = bridge.warm;
          let resume;
          const hold = new Promise(resolve => { resume = resolve; });
          try {
            bridge.warm = async fx => { await hold; return original(fx); };
            const pending = select();
            await Promise.resolve();
            const status = document.documentElement.dataset.status;
            const count = document.querySelectorAll('figure canvas').length;
            resume();
            await pending;
            return [status, count, document.documentElement.dataset.status];
          } finally { bridge.warm = original; }
        });
        assert.deepEqual(waiting, ['loading', 0, 'ready']);
        await page.getByRole('button', { name: 'Replay' }).click();
        await page.locator('article > canvas').waitFor({ state: 'hidden' });
        await page.setViewportSize({ width: 360, height: 740 });
        for (const query of ['rain', 'pixel fire bolt', 'pickup.coin']) {
          await page.fill('#query', query);
          assert.equal(await page.locator('.bar code').textContent(), search(query)[0].code);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
        await page.fill('#query', 'no-such-effect-here');
        assert.equal(await page.locator('.bar code').count(), 0);
        assert.equal(await page.locator('h2').textContent(), 'No match');
        assert.deepEqual(requests, [url.href, pathToFileURL(join(vendor, 'openvfx.all.js')).href]);
        assert.deepEqual(problems, []);
        assert.deepEqual(warnings, []);
      } finally { await close(); }
    });
}

test('the quick example draws and plays audio from disk with no network', { skip: noBrowser, timeout: 60_000 }, async () => {
  const root = temp();
  const vendor = installQuick(quickFiles(built), root);
  const guide = readFileSync(join(vendor, 'llms.txt'), 'utf8');
  const script = guide.match(/<script src="[^"]+"><\/script>/)?.[0];
  const code = guide.match(/```js\n([\s\S]*?)\n```/)?.[1];
  const play = guide.match(/`(playEffect\('[^`]+\))`/)?.[1];
  assert.ok(script && code && play, 'missing quick example');
  const file = join(root, 'index.html');
  writeFileSync(file, html(`<canvas width="320" height="200"></canvas><button>Start</button>${script}
    <script>${code}
    const ctx = document.querySelector('canvas').getContext('2d'), x = 160, y = 100;
    document.querySelector('button').onclick = () => { sound.resume(); ${play}; drawEffects(ctx, 0.12); };
    </script>`));
  const { page, problems, warnings, close } = await openPage({ width: 340, height: 280 });
  try {
    await page.context().setOffline(true);
    const requests = [];
    page.on('request', r => requests.push(r.url()));
    await page.goto(pathToFileURL(file).href);
    await page.evaluate(() => bridge.warm(fx));
    await page.click('button');
    await page.waitForFunction(() => bridge.calls > 0 && sound.playing > 0);
    assert.ok(await page.evaluate(() => ctx.getImageData(0, 0, 320, 200).data.some((n, i) => i % 4 === 3 && n)));
    assert.deepEqual(requests, [file, join(vendor, 'openvfx.all.js')].map(f => pathToFileURL(f).href));
    assert.deepEqual(problems, []);
    assert.deepEqual(warnings, []);
  } finally {
    await close();
  }
});

for (const blocked of [false, true]) {
  test(`the offline guide plays from disk with WebGL2 ${blocked ? 'blocked' : 'available'}`, { skip: noBrowser, timeout: 60_000 }, async () => {
    const root = temp();
    const example = /```html\n([\s\S]*?)\n```/.exec(text('llms.txt'));
    assert.ok(example, 'missing HTML example');
    mkdirSync(join(root, 'vendor'));
    const bundle = join(root, 'vendor', 'openvfx.all.js');
    const file = join(root, 'index.html');
    writeFileSync(bundle, built.files.get('openvfx.all.js'));
    writeFileSync(file, html(example[1]));
    const { page, problems, warnings, close } = await openPage({ width: 680, height: 420 });
    try {
      await page.context().setOffline(true);
      const requests = [];
      page.on('request', r => requests.push(r.url()));
      if (blocked) await page.addInitScript(() => {
        const proto = HTMLCanvasElement.prototype;
        const original = proto.getContext;
        proto.getContext = function (kind, ...args) {
          return kind === 'webgl2' ? null : original.call(this, kind, ...args);
        };
      });
      await page.goto(pathToFileURL(file).href);
      const warm = await page.evaluate(() => bridge.warm(fx));
      assert.equal(warm.built > 0, !blocked);
      assert.deepEqual(await page.evaluate(() => effects.map(e => e.id)), ['explosion.blast']);
      await page.click('#test');
      await page.waitForFunction(() => bridge.calls > 0 && audio.playing > 0);
      const pixels = await page.evaluate(() => {
        const data = ctx.getImageData(0, 0, 640, 360).data;
        return data.filter((v, i) => i % 4 === 0 && v !== 16).length;
      });
      assert.ok(pixels > 100, `${pixels} pixels differ from the background`);
      await page.waitForFunction(() => !fx.active && !bridge.calls);
      assert.deepEqual(requests, [pathToFileURL(file).href, pathToFileURL(bundle).href]);
      assert.deepEqual(problems, []);
      assert.deepEqual(warnings, []);
    } finally {
      await close();
    }
  });
}

describe('the classic scripts and the modules in a browser', { skip: noBrowser }, () => {
  let view;
  /** Another site that holds the files: under /open/ it answers with access-control-allow-origin, under /closed/ without. */
  let files;
  /** The site that holds the pages. */
  let pages;
  const made = new Map();
  let version;
  /** What the first classic page drew: every other form is held to it. */
  let classic;

  /** Open a page, wait for its `window.result`, and return it with what the page reported while it loaded. */
  const run = async (url) => {
    view.problems.length = 0;
    view.warnings.length = 0;
    await view.page.goto(url);
    await view.page.waitForFunction(() => window.result !== undefined, null, { timeout: 60000 });
    return { result: await view.page.evaluate(() => window.result), problems: [...view.problems], warnings: [...view.warnings] };
  };
  const fromDisk = (name, body) => {
    writeFileSync(join(site, name), html(body));
    return pathToFileURL(join(site, name)).href;
  };
  const fromSite = (name, body) => {
    made.set(`/${name}`, html(body));
    return `${pages.url}/${name}`;
  };

  before(async () => {
    version = built.version;
    files = await serve((path) => {
      const open = path.startsWith(`/open/${PREBUILT_DIR}/${lineOf(version)}/`);
      if (!open && !path.startsWith(`/closed/${PREBUILT_DIR}/${lineOf(version)}/`)) return null;
      const bytes = built.files.get(path.slice(open ? `/open/${PREBUILT_DIR}/${lineOf(version)}/`.length : `/closed/${PREBUILT_DIR}/${lineOf(version)}/`.length));
      return bytes ? { body: bytes, type: typeOf(path), headers: open ? { 'access-control-allow-origin': '*' } : {} } : null;
    });
    pages = await serve((path) => (made.has(path) ? { body: made.get(path), type: 'text/html; charset=utf-8' } : null));
    view = await openPage({ width: 640, height: 480 });
    classic = await run(fromDisk('classic.html', `${STAGE}
<script src="${lineOf(version)}/openvfx.js"></script>
<script src="${lineOf(version)}/classic/effects/impact/hit-spark.js"></script>
<script src="${lineOf(version)}/classic/effects/pickup/coin.js"></script>
<script>window.result = drawWith(classicParts());</script>`));
  });
  after(async () => {
    await view?.close();
    await files?.close();
    await pages?.close();
  });

  test('a page opened from disk loads openvfx.js and two effect scripts with script tags, cues two events and draws', (t) => {
    t.diagnostic(`drawn: ${JSON.stringify(classic.result)}`);
    assert.deepEqual(classic.problems, []);
    assert.deepEqual(classic.warnings, []);
    assert.deepEqual(classic.result.effects, TWO);
    assert.equal(classic.result.width, 320);
    assert.ok(classic.result.lit > 400, `${classic.result.lit} pixels drawn`);
  });

  test('openvfx.all.js alone draws the same pixels', async () => {
    const all = await run(fromDisk('all.html', `${STAGE}
<script src="${lineOf(version)}/openvfx.all.js"></script>
<script>window.result = drawWith(classicParts());</script>`));
    assert.deepEqual(all.problems, []);
    assert.deepEqual(all.warnings, []);
    assert.equal(all.result.effects.length, src.effects.length);
    assert.deepEqual({ lit: all.result.lit, hash: all.result.hash }, { lit: classic.result.lit, hash: classic.result.hash });
  });

  test('an effect script above the runtime fails with a message that says what to do', async () => {
    const early = await run(fromDisk('early.html', `${STAGE}
<script src="${lineOf(version)}/classic/effects/impact/hit-spark.js"></script>
<script src="${lineOf(version)}/openvfx.js"></script>
<script src="${lineOf(version)}/classic/effects/pickup/coin.js"></script>
<script>window.result = { effects: OpenVFX.EFFECTS.map((e) => e.id) };</script>`));
    assert.equal(early.problems.length, 1, early.problems.join('\n'));
    assert.ok(early.problems[0].includes(beforeRuntimeMessage('classic/effects/impact/hit-spark.js', version)), early.problems[0]);
    // The script that came after the runtime still loaded: one mistake does not take the page down.
    assert.deepEqual(early.result.effects, ['pickup.coin']);
  });

  test('an effect script loaded twice, or after openvfx.all.js, fails with a message that says what to do', async () => {
    const twice = await run(fromDisk('twice.html', `${STAGE}
<script src="${lineOf(version)}/openvfx.js"></script>
<script src="${lineOf(version)}/classic/effects/impact/hit-spark.js"></script>
<script src="${lineOf(version)}/classic/effects/pickup/coin.js"></script>
<script src="${lineOf(version)}/classic/effects/impact/hit-spark.js"></script>
<script>window.result = drawWith(classicParts());</script>`));
    assert.equal(twice.problems.length, 1, twice.problems.join('\n'));
    assert.match(twice.problems[0], /OpenVFX: the effect "impact\.hit-spark" is already loaded, so classic\/effects\/impact\/hit-spark\.js was loaded twice\. Remove one of its script tags\./);
    assert.deepEqual(twice.result.effects, TWO);
    assert.equal(twice.result.hash, classic.result.hash, 'the page still draws what it drew with the script loaded once');

    const extra = await run(fromDisk('extra.html', `${STAGE}
<script src="${lineOf(version)}/openvfx.all.js"></script>
<script src="${lineOf(version)}/classic/effects/pickup/coin.js"></script>
<script>window.result = { effects: OpenVFX.EFFECTS.length };</script>`));
    assert.equal(extra.problems.length, 1, extra.problems.join('\n'));
    assert.match(extra.problems[0], /openvfx\.all\.js holds every effect\. Remove the script tag for classic\/effects\/pickup\/coin\.js/);
    assert.equal(extra.result.effects, src.effects.length);
  });

  test('a page on one site imports a host, a theme, the bindings and two effects from another site, and draws the same pixels', async () => {
    const base = `${files.url}/open/${PREBUILT_DIR}/${lineOf(version)}`;
    const modules = await run(fromSite('modules.html', `${STAGE}
<script type="module">
import { mountCanvas } from '${base}/hosts/canvas.js';
import { neon } from '${base}/themes/neon.js';
import { BINDINGS } from '${base}/events/bindings.js';
import hitSpark from '${base}/effects/impact/hit-spark.js';
import coin from '${base}/effects/pickup/coin.js';
window.result = drawWith({ mountCanvas, theme: neon, effects: [hitSpark, coin], events: BINDINGS });
</script>`));
    assert.deepEqual(modules.problems, []);
    assert.deepEqual(modules.warnings, []);
    assert.deepEqual(modules.result.effects, TWO);
    assert.deepEqual({ lit: modules.result.lit, hash: modules.result.hash }, { lit: classic.result.lit, hash: classic.result.hash });

    // The whole list in one import draws the same.
    const list = await run(fromSite('list.html', `${STAGE}
<script type="module">
import { mountCanvas } from '${base}/hosts/canvas.js';
import { neon } from '${base}/themes/neon.js';
import { BINDINGS } from '${base}/events/bindings.js';
import { EFFECTS } from '${base}/effects/index.js';
window.result = drawWith({ mountCanvas, theme: neon, effects: EFFECTS, events: BINDINGS });
</script>`));
    assert.deepEqual(list.problems, []);
    assert.equal(list.result.effects.length, src.effects.length);
    assert.equal(list.result.hash, classic.result.hash);
  });

  test('without access-control-allow-origin the browser refuses the module, and still loads the classic script', async () => {
    const base = `${files.url}/closed/${PREBUILT_DIR}/${lineOf(version)}`;
    const refused = await run(fromSite('refused.html', `${STAGE}
<script type="module">
window.result = await import('${base}/hosts/canvas.js').then(() => 'imported', (error) => 'refused: ' + error.message);
</script>`));
    assert.match(refused.result, /^refused: /);
    assert.ok(refused.problems.some((p) => /CORS|Access-Control-Allow-Origin/i.test(p)), refused.problems.join('\n'));

    const plain = await run(fromSite('plain.html', `${STAGE}
<script src="${base}/openvfx.js"></script>
<script src="${base}/classic/effects/impact/hit-spark.js"></script>
<script src="${base}/classic/effects/pickup/coin.js"></script>
<script>window.result = drawWith(classicParts());</script>`));
    assert.deepEqual(plain.problems, []);
    assert.deepEqual({ lit: plain.result.lit, hash: plain.result.hash }, { lit: classic.result.lit, hash: classic.result.hash });
  });

  test('a page opened from disk cannot import the modules from disk, which is what the classic scripts are for', async () => {
    const local = await run(fromDisk('local-module.html', `${STAGE}
<script type="module">
window.result = await import('./${lineOf(version)}/hosts/canvas.js').then(() => 'imported', (error) => 'refused: ' + error.message);
</script>`));
    assert.match(local.result, /^refused: /);
  });

  test('the integrity value in the manifest pins a file, and a changed file is refused', async () => {
    const base = `${files.url}/open/${PREBUILT_DIR}/${lineOf(version)}`;
    const integrity = built.manifest.files.find((f) => f.path === 'openvfx.all.js').integrity;
    const pinned = await run(fromSite('pinned.html', `${STAGE}
<script src="${base}/openvfx.all.js" integrity="${integrity}" crossorigin="anonymous"></script>
<script>window.result = drawWith(classicParts());</script>`));
    assert.deepEqual(pinned.problems, []);
    assert.equal(pinned.result.hash, classic.result.hash);

    const other = built.manifest.files.find((f) => f.path === 'openvfx.js').integrity;
    const wrong = await run(fromSite('wrong.html', `${STAGE}
<script src="${base}/openvfx.all.js" integrity="${other}" crossorigin="anonymous"></script>
<script>window.result = typeof OpenVFX;</script>`));
    assert.equal(wrong.result, 'undefined');
    assert.ok(wrong.problems.some((p) => /integrity/i.test(p)), wrong.problems.join('\n'));
  });
});

// ---- The example pages ---------------------------------------------------------------------------------------------
// examples/no-build/ holds two pages that load OpenVFX from the live address and have no build step. Here the browser
// is handed the files this tree builds wherever a page asks the live address for them, so each page runs exactly as
// it is written, and nothing is fetched from outside this machine.

const EXAMPLES = join(ROOT, 'examples', 'no-build');
const MARK = '// ---- The game. These lines are the same in index.html and modules.html. ----';

/** Helpers put into an example page by the test: where things are in the game's picture, and how much the effects draw. */
function installLooks() {
  const yard = document.getElementById('yard');
  const overlay = document.querySelector('canvas[data-openvfx="overlay"]');
  const scratch = document.createElement('canvas');
  const pen = scratch.getContext('2d', { willReadFrequently: true });
  const copy = (canvas) => {
    scratch.width = canvas.width;
    scratch.height = canvas.height;
    pen.drawImage(canvas, 0, 0);
  };
  /** The middles of the things painted in one colour on the game's canvas, in the page's coordinates. */
  window.findAll = (r, g, b, radius) => {
    copy(yard);
    const { width, height } = scratch;
    const data = pen.getImageData(0, 0, width, height).data;
    const is = (at) => Math.abs(data[at * 4] - r) < 6 && Math.abs(data[at * 4 + 1] - g) < 6 && Math.abs(data[at * 4 + 2] - b) < 6;
    const seen = new Uint8Array(width * height);
    const found = [];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (seen[y * width + x] || !is(y * width + x)) continue;
        let sx = 0;
        let sy = 0;
        let n = 0;
        for (let yy = y; yy < Math.min(height, y + radius * 2 + 4); yy += 1) {
          for (let xx = Math.max(0, x - radius - 3); xx < Math.min(width, x + radius + 4); xx += 1) {
            const at = yy * width + xx;
            if (seen[at] || !is(at)) continue;
            seen[at] = 1;
            sx += xx;
            sy += yy;
            n += 1;
          }
        }
        if (n > radius * radius) found.push({ x: sx / n, y: sy / n });
      }
    }
    const box = yard.getBoundingClientRect();
    return found.map((f) => ({ x: box.left + (f.x * box.width) / width, y: box.top + (f.y * box.height) / height }));
  };
  /** How many pixels the effects drew this frame within `half` page pixels of a point; with no point, in all. */
  window.litNear = (cx, cy, half) => new Promise((done) => {
    // Asked for between two frames, this runs right after the game's own frame, while what it drew can still be read.
    requestAnimationFrame(() => {
      copy(overlay);
      const box = overlay.getBoundingClientRect();
      const k = overlay.width / box.width;
      const x0 = cx === undefined ? 0 : Math.max(0, Math.round((cx - box.left - half) * k));
      const y0 = cx === undefined ? 0 : Math.max(0, Math.round((cy - box.top - half) * k));
      const w = cx === undefined ? scratch.width : Math.min(scratch.width - x0, Math.round(half * 2 * k));
      const h = cx === undefined ? scratch.height : Math.min(scratch.height - y0, Math.round(half * 2 * k));
      if (w < 1 || h < 1) {
        done(0);
        return;
      }
      const data = pen.getImageData(x0, y0, w, h).data;
      let lit = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 16) lit += 1;
      done(lit);
    });
  });
}

describe('the example pages, run as written with the built files in place of the live address', { skip: noBrowser }, () => {
  let view;
  let server;
  /** Console warnings of any kind, requests that would have left this machine, and the files the live address was asked for. */
  const said = [];
  const outside = [];
  const asked = [];
  const LANTERN = [255, 157, 60, 26];
  const COIN = [255, 217, 74, 11];

  before(async () => {
    const live = `/registry/${PREBUILT_DIR}/${lineOf(built.version)}/`;
    server = await serve((path) => (path === '/index.html' || path === '/modules.html' ? { body: readFileSync(join(EXAMPLES, path.slice(1))), type: 'text/html; charset=utf-8' } : path === '/favicon.ico' ? { body: '', type: 'image/x-icon' } : null));
    view = await openPage({ width: 1280, height: 800 });
    view.page.on('console', (message) => {
      // One warning is this test's own doing and is left out: with software rendering the browser remarks that the
      // effects' canvas was read back ("GPU stall due to ReadPixels"), which litNear does and the page never does.
      if (message.type() === 'warning' && !/^\[\.WebGL-[^\]]*\]GL Driver Message .*ReadPixels/.test(message.text())) said.push(message.text());
    });
    await view.page.route(/^https?:\/\//, (route) => {
      const url = new URL(route.request().url());
      if (url.origin === server.url) return route.continue();
      const bytes = url.origin === 'https://openvfx.ai' && url.pathname.startsWith(live) ? built.files.get(url.pathname.slice(live.length)) : undefined;
      if (!bytes) {
        outside.push(url.href);
        return route.abort();
      }
      asked.push(url.pathname.slice(live.length));
      // What the live site must send for a module to be imported from another site.
      return route.fulfill({ status: 200, contentType: typeOf(url.pathname), headers: { 'access-control-allow-origin': '*' }, body: bytes });
    });
  });
  after(async () => {
    await view?.close();
    await server?.close();
  });

  /** Open a page and play it: watch the rain, hit a lantern until it bursts, pick up its coin, stop the rain. */
  async function play(url) {
    const page = view.page;
    view.problems.length = 0;
    said.length = 0;
    outside.length = 0;
    asked.length = 0;
    await page.goto(url);
    await page.waitForFunction(() => document.querySelector('canvas[data-openvfx="overlay"]') !== null && document.getElementById('score') !== null, null, { timeout: 60000 });
    await page.evaluate(installLooks);
    const most = async (x, y, half, frames) => {
      let top = 0;
      for (let i = 0; i < frames; i += 1) top = Math.max(top, await page.evaluate(([a, b, c]) => window.litNear(a ?? undefined, b ?? undefined, c ?? undefined), [x ?? null, y ?? null, half ?? null]));
      return top;
    };
    const find = (what) => page.evaluate((c) => window.findAll(...c), what);
    const seen = { rain: await most(undefined, undefined, undefined, 12) };

    // Hit one lantern until it bursts. It drifts, and it is white for a moment after a hit, so it is found again each time.
    // The game's first picture can come a moment after the page is ready when the machine is busy: it is waited for.
    let at = (await find(LANTERN))[0];
    for (let i = 0; i < 100 && !at; i += 1) {
      await page.waitForTimeout(100);
      at = (await find(LANTERN))[0];
    }
    assert.ok(at, `no lantern is drawn; the page said ${JSON.stringify([view.problems, said]).slice(0, 600)}`);
    seen.lanterns = (await find(LANTERN)).length;
    seen.clicks = 0;
    seen.hit = 0;
    let coin;
    while (!coin && seen.clicks < 8) {
      const before = await most(at.x, at.y, 70, 1);
      await page.mouse.click(at.x, at.y);
      seen.clicks += 1;
      seen.hit = Math.max(seen.hit, (await most(at.x, at.y, 70, 6)) - before);
      await page.waitForTimeout(220);
      [coin] = await find(COIN);
      if (coin) break;
      const again = await find(LANTERN);
      at = again.sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0] ?? at;
    }
    seen.coin = coin !== undefined;
    seen.scoreBefore = await page.textContent('#score');
    if (coin) {
      await page.mouse.move(coin.x, coin.y, { steps: 3 });
      await page.waitForFunction(() => document.getElementById('score').textContent !== '0', null, { timeout: 10000 });
      seen.pickup = await most(coin.x, coin.y, 90, 6);
    }
    seen.scoreAfter = await page.textContent('#score');
    seen.coinsLeft = (await find(COIN)).length;

    // R stops the rain, and once the last effect has ended nothing is drawn at all. A slow machine takes longer over it.
    await page.keyboard.press('r');
    for (let i = 0; i < 60; i += 1) {
      await page.waitForTimeout(300);
      seen.afterRain = await most(undefined, undefined, undefined, 2);
      if (seen.afterRain === 0) break;
    }
    return { seen, problems: [...view.problems], said: [...said], outside: [...outside], asked: [...asked] };
  }

  const judge = (run, page) => {
    assert.deepEqual(run.problems, [], `${page}: errors`);
    assert.deepEqual(run.said, [], `${page}: console warnings`);
    assert.deepEqual(run.outside, [], `${page}: asked for something that is not a built file`);
    const { seen } = run;
    assert.ok(seen.rain > 150, `${page}: the rain drew ${seen.rain} pixels`);
    assert.ok(seen.lanterns >= 3, `${page}: ${seen.lanterns} lanterns`);
    assert.ok(seen.hit > 300, `${page}: a hit drew ${seen.hit} more pixels round the lantern`);
    assert.ok(seen.coin, `${page}: no coin after ${seen.clicks} clicks`);
    assert.ok(seen.clicks >= 3, `${page}: a lantern burst after ${seen.clicks} hits`);
    assert.equal(seen.scoreBefore, '0', page);
    assert.equal(seen.scoreAfter, '1', page);
    assert.equal(seen.coinsLeft, 0, page);
    assert.ok(seen.pickup > 150, `${page}: the pickup drew ${seen.pickup} pixels`);
    assert.equal(seen.afterRain, 0, `${page}: something is still drawn after the rain was stopped`);
  };

  test('index.html, opened from disk, loads one script from the live address and plays', async (t) => {
    const run = await play(pathToFileURL(join(EXAMPLES, 'index.html')).href);
    t.diagnostic(`index.html from disk: ${JSON.stringify(run.seen)}`);
    judge(run, 'index.html');
    assert.deepEqual(run.asked, ['openvfx.js', 'classic/effects/impact/hit-spark.js', 'classic/effects/explosion/blast.js', 'classic/effects/pickup/coin.js', 'classic/effects/weather/rain.js']);
  });

  test('modules.html, opened from disk, plays the same: the live address lets any page import its modules', async (t) => {
    const run = await play(pathToFileURL(join(EXAMPLES, 'modules.html')).href);
    t.diagnostic(`modules.html from disk: ${JSON.stringify(run.seen)}`);
    judge(run, 'modules.html from disk');
  });

  test('modules.html, from a web server, imports only what it names and plays the same', async (t) => {
    const run = await play(`${server.url}/modules.html`);
    t.diagnostic(`modules.html from a server: ${JSON.stringify(run.seen)}, ${new Set(run.asked).size} files`);
    judge(run, 'modules.html');
    const named = ['hosts/overlay.js', 'hosts/sound.js', 'hosts/feel.js', 'themes/neon.js', 'events/bindings.js', 'effects/impact/hit-spark.js', 'effects/explosion/blast.js', 'effects/pickup/coin.js', 'effects/weather/rain.js'];
    const expected = [...new Set([...named, ...named.flatMap((p) => built.manifest.files.find((f) => f.path === p).needs ?? [])])].sort();
    assert.deepEqual([...new Set(run.asked)].sort(), expected, 'the page fetched exactly the files it names and the chunks the manifest lists for them');
    assert.ok(!run.asked.includes('openvfx.all.js') && !run.asked.includes('openvfx.js'));
    assert.ok(costOf(built.manifest, named).bytes < built.files.get('openvfx.all.js').length, 'four effects as modules cost less than every effect in one file');
  });

  test('the first frame draws unhit lanterns even when its timestamp predates setup', async () => {
    const page = view.page;
    // The timestamp belongs to the start of the frame. A page can finish setup much later.
    await page.addInitScript(() => {
      const pending = [];
      window.requestAnimationFrame = (callback) => pending.push(callback);
      window.drawFirstFrame = () => pending.splice(0).forEach((callback) => callback(0));
    });
    for (const name of ['index.html', 'modules.html']) {
      await page.goto(pathToFileURL(join(EXAMPLES, name)).href);
      await page.evaluate(installLooks);
      const count = await page.evaluate((colour) => {
        window.drawFirstFrame();
        return window.findAll(...colour).length;
      }, LANTERN);
      assert.ok(count > 0, `${name}: the first frame must show orange lanterns before the first hit`);
    }
  });

  test('the two pages hold the same game, and name files this tree builds in this version\'s folder', () => {
    const index = readFileSync(join(EXAMPLES, 'index.html'), 'utf8');
    const modules = readFileSync(join(EXAMPLES, 'modules.html'), 'utf8');
    const game = (page) => page.slice(page.indexOf(MARK));
    assert.ok(index.includes(MARK) && modules.includes(MARK));
    assert.equal(game(modules), game(index), 'the game lines differ between index.html and modules.html');
    for (const [name, page] of [['index.html', index], ['modules.html', modules]]) {
      const urls = [...page.matchAll(/https:\/\/openvfx\.ai\/registry\/dist\/([^/]+)\/([^'"\s]+)/g)];
      assert.ok(urls.length > 0, name);
      for (const [, line, path] of urls) {
        assert.equal(line, lineOf(built.version), `${name} names the folder ${line}; version ${built.version} is published in ${lineOf(built.version)}: change the address in the page`);
        assert.ok(built.files.has(path), `${name} names ${path}, which is not built`);
      }
      assert.ok(!/<script[^>]+src="(?!https:\/\/openvfx\.ai\/)/.test(page), `${name} loads a script from somewhere else`);
    }
    assert.equal([...index.matchAll(/<script src=/g)].length, 5, 'index.html loads the runtime and its four effects');
    assert.ok(!index.includes('openvfx.all.js'), 'index.html does not load every effect to play four');
  });
});

describe('a registry published with --js: node tools/registry.mjs --out <dir> --js', () => {
  let out;
  let made;
  let llms;
  let section;
  /** Every file under a folder as sorted paths with forward slashes. */
  const tree = (root) => readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name).slice(root.length + 1).split('\\').join('/')).sort();

  before(async () => {
    out = join(temp(), 'registry');
    made = await publish(out, { js: true });
    llms = readFileSync(join(out, 'llms-full.txt'), 'utf8');
    section = llms.split('\n## No build step\n')[1]?.split('\n## ')[0] ?? '';
  });

  test('carries the mirror in js/ and the prebuilt files in dist/v<major>/, made from the registry beside them', () => {
    const index = JSON.parse(readFileSync(join(out, 'index.json'), 'utf8'));
    const mirror = JSON.parse(readFileSync(join(out, PLAIN_DIR, 'index.json'), 'utf8'));
    const sources = JSON.parse(readFileSync(join(out, PLAIN_DIR, 'sources.json'), 'utf8'));
    const manifest = JSON.parse(readFileSync(join(out, PREBUILT_DIR, lineOf(built.version), 'manifest.json'), 'utf8'));
    assert.equal(index.language, undefined, 'the TypeScript index is the one a registry without --js has');
    assert.equal(mirror.language, 'js');
    assert.equal(sources.revision, index.revision, 'the mirror was made from this registry');
    assert.equal(manifest.revision, index.revision, 'the prebuilt files say which registry they were built with');
    assert.equal(manifest.base, `${index.registry}${PREBUILT_DIR}/${lineOf(index.version)}/`);
    // The same bytes the test of the build holds to the TypeScript source, file for file.
    for (const [path, bytes] of built.files) {
      if (path !== 'manifest.json') assert.ok(readFileSync(join(out, PREBUILT_DIR, lineOf(built.version), path)).equals(bytes), path);
    }
    assert.equal(made.count, tree(out).length, 'the count the command prints is the number of files it wrote');
  });

  test('llms.txt has the "No build step" section, and every address it names is a file of the folder', () => {
    const index = JSON.parse(readFileSync(join(out, 'index.json'), 'utf8'));
    assert.ok(section, 'the section is there');
    const named = [...section.matchAll(/https:\/\/openvfx\.ai\/registry\/([^\s'"`<>)]+)/g)].map((m) => m[1]);
    assert.ok(named.length >= 6, `${named.length} addresses`);
    for (const path of named) assert.ok(existsSync(join(out, ...path.split('/'))), `llms.txt names ${index.registry}${path}, which the folder does not hold`);
    for (const file of ['openvfx.js', 'openvfx.all.js', 'classic/effects/explosion/blast.js', 'manifest.json']) assert.ok(named.includes(`${PREBUILT_DIR}/${lineOf(built.version)}/${file}`), file);
    assert.match(section, /^Install: `node vfx\.mjs add .* --js`$/m);
  });

  test('a file with Windows line endings is found before it is published: its checksum would not be the commit\'s', () => {
    const root = temp();
    mkdirSync(join(root, 'core'), { recursive: true });
    writeFileSync(join(root, 'core', 'a.ts'), 'export const a = 1;\nexport const b = 2;\n');
    writeFileSync(join(root, 'core', 'b.ts'), 'export const a = 1;\r\nexport const b = 2;\r\n');
    assert.deepEqual(windowsLineEndings(['core/a.ts', 'core/b.ts'], root), ['core/b.ts']);
    // This checkout is LF, which is why the registry published above exists.
    assert.deepEqual(windowsLineEndings(made.sources), []);
  });

  test('every path is one any static host and a checksum list take: plain folder names, a known ending', () => {
    // Folder names of letters, digits, _ and - only (no dots: v0, not 0.1.0), so a manifest that pins each file by
    // its sha256 needs one more file ending, js, and nothing else to carry a release with its JavaScript.
    // Only shipped sheet pictures, directional panels and field path textures can be binary.
    const binary = new Set([
      ...Object.keys(shipped).flatMap(name => [`files/sheets/${name}.png`, `files/sheets/${name}.six.png`]),
      ...FIELD_PATH_NAMES.map(name => `files/paths/${name}.bin`),
    ]);
    const odd = tree(out).filter(path => !/^(?:[\w-]+\/)*[\w.-]+\.(?:json|mjs|ts|txt|js)$/.test(path) && !binary.has(path));
    assert.deepEqual(odd, []);
  });

  test('published without --js, the folder holds no JavaScript and offers none, and a later run without it removes the JavaScript', async () => {
    const plainOut = join(temp(), 'registry');
    await publish(plainOut);
    const files = tree(plainOut);
    assert.deepEqual(files.filter((path) => path.startsWith(`${PLAIN_DIR}/`) || path.startsWith(`${PREBUILT_DIR}/`) || path.endsWith('.js')), []);
    assert.ok(!readFileSync(join(plainOut, 'llms-full.txt'), 'utf8').includes('No build step'), 'llms-full.txt offers no JavaScript the folder does not hold');
    assert.ok(!readFileSync(join(plainOut, 'llms.txt'), 'utf8').includes('<script'), 'nor does llms.txt');
    // Apart from llms.txt, the TypeScript registry is the same bytes with and without --js.
    for (const path of files) {
      if (path !== 'llms.txt' && path !== 'llms-full.txt') assert.ok(readFileSync(join(plainOut, path)).equals(readFileSync(join(out, path))), path);
    }
    assert.equal(llms.replace(`## No build step\n${section}\n`, ''), readFileSync(join(plainOut, 'llms-full.txt'), 'utf8'), 'llms-full.txt differs by that one section only');
    // The same folder published again without --js.
    const again = join(temp(), 'registry');
    cpSync(out, again, { recursive: true });
    await publish(again);
    assert.deepEqual(tree(again), files);
    for (const path of files) assert.ok(readFileSync(join(again, path)).equals(readFileSync(join(plainOut, path))), path);
  });

  test('the by-words example of llms.txt, served exactly as printed, finds, loads and draws its effect', { skip: noBrowser, timeout: 180_000 }, async () => {
    const example = [...section.matchAll(/```html\n([\s\S]*?)\n```/g)][1]?.[1];
    assert.ok(example, 'the section has a second html example');
    assert.equal([...example.matchAll(/<script src=/g)].length, 1, 'the runtime only');
    const live = '/registry/';
    const asked = [];
    const outside = [];
    const view = await openPage({ width: 640, height: 360 });
    try {
      await view.page.route(/^https?:\/\//, (route) => {
        const url = new URL(route.request().url());
        if (url.href === 'https://openvfx.ai/game.html') {
          return route.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><body style="margin:0;background:#000">\n${example}\n</body>\n` });
        }
        const file = url.origin === 'https://openvfx.ai' && url.pathname.startsWith(live) ? join(out, ...url.pathname.slice(live.length).split('/')) : null;
        if (!file || !existsSync(file)) {
          outside.push(url.href);
          return route.abort();
        }
        asked.push(url.pathname.slice(live.length));
        return route.fulfill({ status: 200, contentType: typeOf(url.pathname), body: readFileSync(file) });
      });
      await view.page.goto('https://openvfx.ai/game.html');
      const lit = await view.page.waitForFunction(() => {
        const canvas = document.querySelector('canvas');
        const copy = document.createElement('canvas');
        copy.width = canvas.width;
        copy.height = canvas.height;
        const pen = copy.getContext('2d');
        pen.drawImage(canvas, 0, 0);
        const data = pen.getImageData(0, 0, copy.width, copy.height).data;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 90) count += 1;
        return count > 400 ? count : 0;
      }, null, { timeout: 60_000, polling: 50 }).then((handle) => handle.jsonValue(), (error) => `nothing was drawn: ${error.message}`);
      assert.deepEqual(outside, [], 'the page asked for nothing but the files of the registry');
      assert.deepEqual(view.problems, []);
      assert.equal(typeof lit, 'number', String(lit));
      const v = `${PREBUILT_DIR}/${lineOf(built.version)}/`;
      assert.ok(asked.includes(`${v}classic/effects/explosion/blast.js`), asked.join(' '));
      assert.ok(asked.every((p) => p.startsWith(v) ? ['openvfx.js', 'classic/effects/explosion/blast.js'].includes(p.slice(v.length)) : /^k\/v1\/(?:manifest|[tel]\/\d+\.[0-9a-f]{8}|x\/[tel]\/\d+\.[0-9a-f]{8})\.json$/.test(p)), `fetched only the runtime, the one effect and index files: ${asked.join(' ')}`);
    } finally {
      await view.close();
    }
  });

  test('the keywords example of the short llms.txt, served exactly as printed, finds, loads and draws its effect', { skip: noBrowser, timeout: 180_000 }, async () => {
    const short = readFileSync(join(out, 'llms.txt'), 'utf8');
    const example = /```html\n([\s\S]*?)\n```/.exec(short)?.[1];
    assert.ok(example, 'the short page has an html example');
    assert.ok(short.indexOf('```html') < short.indexOf('\n## Change any effect'), 'under Get an effect by keywords');
    const answer = /node vfx\.mjs add (\S+)/.exec(short)?.[1];
    const [category, name] = answer.split('.');
    assert.equal([...example.matchAll(/<script src=/g)].length, 1, 'the runtime only');
    const live = '/registry/';
    const asked = [];
    const outside = [];
    const view = await openPage({ width: 640, height: 360 });
    try {
      await view.page.route(/^https?:\/\//, (route) => {
        const url = new URL(route.request().url());
        if (url.href === 'https://openvfx.ai/game.html') {
          return route.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><body style="margin:0;background:#000">\n${example}\n</body>\n` });
        }
        const file = url.origin === 'https://openvfx.ai' && url.pathname.startsWith(live) ? join(out, ...url.pathname.slice(live.length).split('/')) : null;
        if (!file || !existsSync(file)) {
          outside.push(url.href);
          return route.abort();
        }
        asked.push(url.pathname.slice(live.length));
        return route.fulfill({ status: 200, contentType: typeOf(url.pathname), body: readFileSync(file) });
      });
      await view.page.goto('https://openvfx.ai/game.html');
      const lit = await view.page.waitForFunction(() => {
        const canvas = document.querySelector('canvas');
        const copy = document.createElement('canvas');
        copy.width = canvas.width;
        copy.height = canvas.height;
        const pen = copy.getContext('2d');
        pen.drawImage(canvas, 0, 0);
        const data = pen.getImageData(0, 0, copy.width, copy.height).data;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 90) count += 1;
        return count > 400 ? count : 0;
      }, null, { timeout: 60_000, polling: 50 }).then((handle) => handle.jsonValue(), (error) => `nothing was drawn: ${error.message}`);
      assert.deepEqual(outside, [], 'the page asked for nothing but the files of the registry');
      assert.deepEqual(view.problems, []);
      assert.equal(typeof lit, 'number', String(lit));
      const v = `${PREBUILT_DIR}/${lineOf(built.version)}/`;
      assert.ok(asked.includes(`${v}classic/effects/${category}/${name}.js`), asked.join(' '));
      assert.ok(asked.every((p) => p.startsWith(v) ? ['openvfx.js', `classic/effects/${category}/${name}.js`].includes(p.slice(v.length)) : /^k\/v1\/(?:manifest|[tel]\/\d+\.[0-9a-f]{8}|x\/[tel]\/\d+\.[0-9a-f]{8})\.json$/.test(p)), `fetched only the runtime, the one effect and index files: ${asked.join(' ')}`);
    } finally {
      await view.close();
    }
  });

  test('the script-tag example of llms.txt, opened from disk exactly as printed, loads the runtime and one effect and draws', { skip: noBrowser, timeout: 180_000 }, async () => {
    const example = /```html\n([\s\S]*?)\n```/.exec(section)?.[1];
    assert.ok(example, 'the section has an html example');
    assert.equal([...example.matchAll(/<script src=/g)].length, 2, 'the runtime and one effect');
    const page = join(temp(), 'game.html');
    writeFileSync(page, `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><body style="margin:0;background:#000">\n${example}\n</body>\n`);
    const live = '/registry/';
    const asked = [];
    const outside = [];
    const view = await openPage({ width: 640, height: 360 });
    try {
      await view.page.route(/^https?:\/\//, (route) => {
        const url = new URL(route.request().url());
        const file = url.origin === 'https://openvfx.ai' && url.pathname.startsWith(live) ? join(out, ...url.pathname.slice(live.length).split('/')) : null;
        if (!file || !existsSync(file)) {
          outside.push(url.href);
          return route.abort();
        }
        asked.push(url.pathname.slice(live.length));
        return route.fulfill({ status: 200, contentType: typeOf(url.pathname), headers: { 'access-control-allow-origin': '*' }, body: readFileSync(file) });
      });
      await view.page.goto(pathToFileURL(page).href);
      // The effect is drawn when the canvas holds lit pixels: copied to a 2D canvas, so no WebGL state is touched.
      const lit = await view.page.waitForFunction(() => {
        const canvas = document.querySelector('canvas');
        const copy = document.createElement('canvas');
        copy.width = canvas.width;
        copy.height = canvas.height;
        const pen = copy.getContext('2d');
        pen.drawImage(canvas, 0, 0);
        const data = pen.getImageData(0, 0, copy.width, copy.height).data;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 90) count += 1;
        return count > 400 ? count : 0;
      }, null, { timeout: 60_000, polling: 50 }).then((handle) => handle.jsonValue(), (error) => `nothing was drawn: ${error.message}`);
      assert.deepEqual(outside, [], 'the page asked for nothing but the files of the registry');
      assert.deepEqual(view.problems, []);
      assert.equal(typeof lit, 'number', String(lit));
      // The example must not cost more as the library grows: it loads the runtime and the one effect it plays.
      assert.deepEqual(asked, ['openvfx.js', 'classic/effects/explosion/blast.js'].map((file) => `${PREBUILT_DIR}/${lineOf(built.version)}/${file}`));
    } finally {
      await view.close();
    }
  });
});
