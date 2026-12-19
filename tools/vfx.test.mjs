// Tests for tools/vfx.mjs, the fetch tool. Installs come from a static registry served over a local HTTP server
// started here and from the checkout itself; nothing reaches the public site. Every temp folder is removed.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, before, describe, test } from 'node:test';
import { build } from 'esbuild';
import { STOP_WORDS } from '../core/find.ts';
import { ROOT, effectFiles, effectIndexSource } from './lib/effects.mjs';
import { writePlain } from './lib/plain.mjs';
import { browserStatus } from './lib/test-kit.mjs';
import { buildRegistry, interfaceMembers, sha256 } from './lib/registry.mjs';
import { publish, staleFiles } from './registry.mjs';
import { comboExample, customiseExample, endlessExamples, effectIndexSource as installedIndexSource, main as vfxMain, restyleExample, search as searchIndex, EFFECT_CAP, stackedExample, takeExample, variantExample } from './vfx.mjs';

const VFX = join(ROOT, 'tools', 'vfx.mjs');
const temps = [];
const temp = (name = 'x') => {
  const dir = mkdtempSync(join(tmpdir(), `openvfx-vfx-${name}-`));
  temps.push(dir);
  return dir;
};
// Publishing here tests the effects and judged links without the checkout's generated candidate files.
process.env.OPENVFX_COMPILED = temp('no-compiled');

/** Run the tool as a separate process (async, so this process's HTTP server keeps answering). */
function run(args, cwd = ROOT, script = VFX) {
  return new Promise((done) => {
    execFile(process.execPath, [script, ...args], { cwd, encoding: 'utf8', timeout: 120_000 }, (error, stdout, stderr) => {
      done({ code: error ? (typeof error.code === 'number' ? error.code : 1) : 0, stdout, stderr });
    });
  });
}

/**
 * Run the tool's main() in this process, for an argument list too long for one command line (every effect id: the
 * Windows limit is 32,767 characters). Gives what run() gives; main() awaits, so the HTTP server here keeps answering.
 */
async function runHere(args) {
  const out = [];
  try {
    const code = await vfxMain(args, (text) => out.push(text));
    return { code, stdout: out.join('\n'), stderr: '' };
  } catch (error) {
    return { code: typeof error?.code === 'number' ? error.code : 1, stdout: out.join('\n'), stderr: error instanceof Error ? error.stack ?? error.message : String(error) };
  }
}

/** Every file under a folder, as sorted forward-slash paths. */
function tree(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  const walk = (rel) => {
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      const path = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path);
      else out.push(path);
    }
  };
  walk('');
  return out.sort();
}

let registryDir;
let server;
let base;
/** What the server serves: the published registry, or a doctored copy for one test. */
let serveRoot;

before(async () => {
  registryDir = join(temp('published'), 'registry');
  await publish(registryDir);
  serveRoot = registryDir;
  server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/away/')) {
      // A redirect to another host name: the tool must refuse it.
      res.writeHead(302, { location: `http://localhost:${server.address().port}/registry/${url.pathname.slice(6)}` });
      res.end();
      return;
    }
    const rel = decodeURIComponent(url.pathname.replace(/^\/(registry|away)\//, ''));
    const full = resolve(serveRoot, rel);
    if (!url.pathname.startsWith('/registry/') || !full.startsWith(serveRoot + sep) || !existsSync(full)) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200);
    res.end(readFileSync(full));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/registry/`;
});

after(async () => {
  await new Promise((r) => (server ? server.close(r) : r()));
  for (const dir of temps) rmSync(dir, { recursive: true, force: true });
});

async function bundleConsumer(dir, source) {
  writeFileSync(join(dir, 'main.ts'), source);
  const result = await build({
    entryPoints: [join(dir, 'main.ts')], bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'silent',
    external: ['three'], metafile: true,
  });
  return result;
}

/** Type-check an installed tree with the repository's TypeScript and the repository's compiler options. */
function typecheck(dir) {
  const options = JSON.parse(readFileSync(join(ROOT, 'tsconfig.json'), 'utf8')).compilerOptions;
  const config = {
    compilerOptions: {
      ...options, types: [], typeRoots: [], baseUrl: '.',
      paths: { three: [join(ROOT, 'node_modules', '@types', 'three').replaceAll('\\', '/')] },
    },
    include: ['**/*.ts'],
  };
  writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify(config));
  return new Promise((done) => {
    execFile(process.execPath, [join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', join(dir, 'tsconfig.json')], { cwd: dir, encoding: 'utf8', timeout: 180_000 }, (error, stdout, stderr) => {
      const failure = error?.killed ? 'TypeScript exceeded the 180 second limit.' : error?.message;
      done({ code: error ? error.code ?? 1 : 0, stdout: [stdout, stderr, failure].filter(Boolean).join('\n') });
    });
  });
}

describe('add over HTTP from a published registry', () => {
  let game;
  before(() => {
    game = temp('http');
  });

  test('installs effects, the host, the theme and the events, and a working index', async () => {
    const r = await run(['add', 'explosion.blast', 'pickup.coin', '--to', game, '--host', 'canvas2d', '--theme', 'neon', '--events', '--from', base]);
    assert.equal(r.code, 0, r.stderr);
    const files = tree(join(game, 'vfx'));
    for (const f of ['effects/explosion/blast.ts', 'effects/pickup/coin.ts', 'hosts/canvas2d.ts', 'themes/neon.ts', 'events/bindings.ts', 'core/index.ts', 'effects/index.ts', 'vfx.lock.json']) {
      assert.ok(files.includes(f), `installed ${f}`);
    }
    assert.ok(!files.some((f) => f.startsWith('hosts/three') || f.startsWith('effects/impact')), 'installs only what was asked for');
    const lock = JSON.parse(readFileSync(join(game, 'vfx', 'vfx.lock.json'), 'utf8'));
    assert.equal(lock.registry.source, base);
    for (const [path, f] of Object.entries(lock.files)) assert.equal(sha256(readFileSync(join(game, 'vfx', path))), f.sha256, path);
  });

  test('the installed index has the same shape as the generated one', () => {
    const text = readFileSync(join(game, 'vfx', 'effects', 'index.ts'), 'utf8');
    const files = ['effects/explosion/blast.ts', 'effects/pickup/coin.ts'];
    const drop = (s) => s.split('\n').slice(1).join('\n');
    assert.equal(text, installedIndexSource(files));
    assert.equal(drop(text), drop(effectIndexSource(files)));
  });

  test('a tiny consumer bundles, every import resolves, and the effects play', async () => {
    const result = await bundleConsumer(game, [
      "import { createVfx } from './vfx/core/player.ts';",
      "import { createCanvas2dBridge } from './vfx/hosts/canvas2d.ts';",
      "import { neon } from './vfx/themes/neon.ts';",
      "import { BINDINGS } from './vfx/events/bindings.ts';",
      "import { EFFECTS } from './vfx/effects/index.ts';",
      'export const bridge = typeof document === "undefined" ? null : createCanvas2dBridge();',
      'const fx = createVfx({ theme: neon, effects: EFFECTS, events: BINDINGS, yDown: true, unit: 48 });',
      "fx.cue('explode.small', { x: 100, y: 100 });",
      "fx.play('pickup.coin', { x: 50, y: 50, text: '+5' });",
      'fx.update(0.1);',
      'fx.frame();',
      'export const result = { active: fx.active, effects: EFFECTS.map((e) => e.id) };',
      '',
    ].join('\n'));
    const inputs = Object.keys(result.metafile.inputs);
    assert.ok(inputs.some((p) => p.endsWith('hosts/canvas2d.ts')) && inputs.some((p) => p.endsWith('effects/pickup/coin.ts')));
    const out = join(game, 'bundle.mjs');
    writeFileSync(out, result.outputFiles[0].text);
    const mod = await import(pathToFileURL(out).href);
    assert.deepEqual(mod.result, { active: 2, effects: ['explosion.blast', 'pickup.coin'] });
  });

  test('the installed tree type-checks with the repository compiler options', async () => {
    const r = await typecheck(game);
    assert.equal(r.code, 0, r.stdout);
  });

  test('adding again changes nothing; adding more is additive', async () => {
    const lock = readFileSync(join(game, 'vfx', 'vfx.lock.json'));
    const again = await run(['add', 'explosion.blast', 'pickup.coin', '--to', game, '--from', base, '--json']);
    assert.equal(again.code, 0, again.stderr);
    assert.equal(JSON.parse(again.stdout).written, 0);
    assert.deepEqual(readFileSync(join(game, 'vfx', 'vfx.lock.json')), lock);
    const more = await run(['add', 'impact.hit-spark', '--to', game, '--from', base]);
    assert.equal(more.code, 0, more.stderr);
    assert.match(readFileSync(join(game, 'vfx', 'effects', 'index.ts'), 'utf8'), /import e2 from '\.\/pickup\/coin\.ts';/);
    const listed = JSON.parse((await run(['list', '--to', game, '--json'])).stdout);
    assert.deepEqual(Object.keys(listed.effects), ['explosion.blast', 'impact.hit-spark', 'pickup.coin']);
    assert.ok(listed.sets.includes('host:canvas2d') && !listed.sets.includes('host:canvas'), 'keeps the host chosen first');
  });

  test('verify passes, then fails on a tampered file', async () => {
    assert.equal((await run(['verify', '--to', game])).code, 0);
    const file = join(game, 'vfx', 'core', 'rng.ts');
    writeFileSync(file, `${readFileSync(file, 'utf8')}// changed\n`);
    const r = await run(['verify', '--to', game]);
    assert.equal(r.code, 1);
    assert.match(r.stdout, /changed: core\/rng\.ts/);
  });

  test('a local edit is kept when upstream did not change it, and never silently overwritten', async () => {
    const add = await run(['add', 'pickup.coin', '--to', game, '--from', base]);
    assert.equal(add.code, 0, add.stderr);
    assert.match(add.stdout, /kept with your local edits: core\/rng\.ts/);
    // Pretend the registry changed the same file since the install: now the two edits conflict.
    const lockPath = join(game, 'vfx', 'vfx.lock.json');
    const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
    lock.files['core/rng.ts'].sha256 = '0'.repeat(64);
    writeFileSync(lockPath, JSON.stringify(lock));
    const edited = readFileSync(join(game, 'vfx', 'core', 'rng.ts'), 'utf8');
    const refused = await run(['add', 'pickup.coin', '--to', game, '--from', base]);
    assert.equal(refused.code, 1);
    assert.match(refused.stderr, /Not overwriting 1 file\(s\)[\s\S]*core\/rng\.ts[\s\S]*--force/);
    assert.equal(readFileSync(join(game, 'vfx', 'core', 'rng.ts'), 'utf8'), edited);
    const forced = await run(['add', 'pickup.coin', '--to', game, '--from', base, '--force']);
    assert.equal(forced.code, 0, forced.stderr);
    assert.equal((await run(['verify', '--to', game])).code, 0);
  });

  test('a redirect to another host is refused', async () => {
    const away = await run(['search', 'coin', '--from', base.replace('/registry/', '/away/')]);
    assert.equal(away.code, 1);
    assert.match(away.stderr, /Refused a redirect/);
  });
});

describe('add from the checkout', () => {
  test('add installs the transitive blocks and bundles only the requested effect', async () => {
    const game = temp('blocks');
    const result = await run(['add', 'fire.crust-blister-burst', '--to', game, '--from', base]);
    assert.equal(result.code, 0, result.stderr);
    const files = tree(join(game, 'vfx'));
    for (const file of ['blocks/common.ts', 'blocks/fire.ts', 'blocks/smoke.ts', 'blocks/impact.ts', 'shapes/matter.ts']) {
      assert.ok(files.includes(file), file);
    }
    assert.ok(!files.includes('blocks/energy.ts'));
    const built = await bundleConsumer(game, "export { EFFECTS } from './vfx/effects/index.ts';");
    assert.match(built.outputFiles[0].text, /crust-blister-burst/);
    assert.equal((await run(['verify', '--to', game])).code, 0);
  });

  test('installs the three host and a theme set; the tree bundles and type-checks', async () => {
    // The install checks every file it copies against registry/; a stale registry/ fails here, so say how to fix it.
    const game = temp('checkout');
    const r = await run(['add', 'lightning.strike', 'portal.swirl', '--to', game, '--host', 'three', '--theme', 'all', '--elements', '--from', ROOT]);
    const stale = r.code === 0 ? [] : staleFiles((await buildRegistry()).outputs);
    assert.equal(r.code, 0, `${r.stderr}\nStale generated files (run node tools/registry.mjs): ${stale.join(', ') || 'none'}`);
    assert.match(r.stdout, /package\(s\): three/);
    const files = tree(join(game, 'vfx'));
    for (const f of ['shapes/bolt.ts', 'hosts/three.ts', 'render/three/renderer.ts', 'themes/index.ts', 'themes/toon.ts', 'elements/index.ts']) assert.ok(files.includes(f), `installed ${f}`);
    const result = await bundleConsumer(game, [
      "import * as THREE from 'three';",
      "import { mountThree } from './vfx/hosts/three.ts';",
      "import { THEMES } from './vfx/themes/index.ts';",
      "import { fire } from './vfx/elements/index.ts';",
      "import { EFFECTS } from './vfx/effects/index.ts';",
      'export function setup(scene: THREE.Scene, camera: THREE.Camera) {',
      '  const theme = THEMES[1];',
      "  if (!theme) throw new Error('no theme');",
      '  return mountThree(THREE, { scene, camera, theme, element: fire, effects: EFFECTS });',
      '}',
      '',
    ].join('\n'));
    assert.ok(result.outputFiles[0].text.includes('mountThree'));
    const check = await typecheck(game);
    assert.equal(check.code, 0, check.stdout);
  });

  test('every host, theme and effect installed together type-checks', async () => {
    const index = JSON.parse(readFileSync(join(ROOT, 'registry', 'index.json'), 'utf8'));
    const game = temp('everything');
    const ids = index.effects.map((e) => e.id);
    const r = await runHere(['add', ...ids, '--to', game, '--host', index.hosts.join(','), '--theme', 'all', '--events', '--elements', '--from', ROOT]);
    assert.equal(r.code, 0, r.stderr);
    const check = await typecheck(game);
    assert.equal(check.code, 0, check.stdout);
  });

  test('with no --from, the copy in a checkout reads that checkout', async () => {
    const r = await run(['search', 'coin', '--json']);
    assert.equal(r.code, 0, r.stderr);
    assert.equal(JSON.parse(r.stdout)[0].id, 'pickup.coin');
  });
});

describe('refusals', () => {
  /** A doctored copy of the published registry, served in place of the real one for one test. */
  async function withRegistry(change, fn) {
    const copy = join(temp('hostile'), 'registry');
    cpSync(registryDir, copy, { recursive: true });
    change(copy);
    serveRoot = copy;
    try {
      await fn();
    } finally {
      serveRoot = registryDir;
    }
  }
  const rewriteRuntime = (dir, edit) => {
    const runtime = JSON.parse(readFileSync(join(dir, 'runtime.json'), 'utf8'));
    edit(runtime);
    const text = `${JSON.stringify(runtime, null, 2)}\n`;
    writeFileSync(join(dir, 'runtime.json'), text);
    // Keep the index's checksum right, so the path check is what refuses.
    const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
    index.runtime.sha256 = sha256(text);
    writeFileSync(join(dir, 'index.json'), JSON.stringify(index));
  };

  for (const bad of ['../evil.ts', '../../evil.ts', '/abs/evil.ts', 'C:/evil.ts', 'c:evil.ts', 'core\\evil.ts', 'core/../../evil.ts', './core/evil.ts', 'vfx.lock.json', 'effects/index.ts', 'core/nul.ts', '']) {
    test(`a runtime path ${JSON.stringify(bad)} is refused and nothing is written`, async () => {
      await withRegistry((dir) => rewriteRuntime(dir, (rt) => rt.sets.core.files.push({ path: bad, sha256: sha256('x'), bytes: 1 })), async () => {
        const game = temp('refuse');
        const r = await run(['add', 'pickup.coin', '--to', game, '--from', base]);
        assert.equal(r.code, 1, r.stdout);
        assert.match(r.stderr, /Refused/);
        assert.ok(!r.stderr.includes('    at '), 'no stack trace');
        assert.deepEqual(tree(game), []);
        assert.ok(!existsSync(join(game, '..', 'evil.ts')));
      });
    });
  }

  test('a malformed effect id in the index is refused', async () => {
    await withRegistry((dir) => {
      const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
      index.effects[0].id = '../../evil';
      writeFileSync(join(dir, 'index.json'), JSON.stringify(index));
    }, async () => {
      const r = await run(['search', 'coin', '--from', base]);
      assert.equal(r.code, 1);
      assert.match(r.stderr, /Refused a malformed effect id/);
    });
  });

  test('a damaged role data template is rejected before the subset is written', async () => {
    await withRegistry((dir) => writeFileSync(join(dir, 'files/core/role-data.ts'), 'changed'), async () => {
      const game = temp('role-data-mismatch');
      const r = await run(['add', 'pickup.coin', '--to', game, '--from', base]);
      assert.equal(r.code, 1);
      assert.match(r.stderr, /Checksum mismatch for core\/role-data\.ts[\s\S]*nothing was written/);
      assert.deepEqual(tree(game), []);
    });
  });

  test('a checksum mismatch aborts before any file is written', async () => {
    await withRegistry((dir) => writeFileSync(join(dir, 'files', 'shapes', 'basic.ts'), '// not the real file\n'), async () => {
      const game = temp('mismatch');
      const r = await run(['add', 'pickup.coin', '--to', game, '--from', base]);
      assert.equal(r.code, 1);
      assert.match(r.stderr, /Checksum mismatch for shapes\/basic\.ts[\s\S]*nothing was written/);
      assert.deepEqual(tree(game), []);
    });
  });

  test('a checksum mismatch from a checkout says to regenerate that checkout\'s registry', async () => {
    // A checkout: registry/ beside the source files, as tools/registry.mjs leaves it. Then a file changes after it.
    const checkout = temp('stale-checkout');
    cpSync(join(registryDir, 'files'), checkout, { recursive: true });
    mkdirSync(join(checkout, 'registry'));
    for (const f of ['index.json', 'runtime.json', 'effects']) cpSync(join(registryDir, f), join(checkout, 'registry', f), { recursive: true });
    writeFileSync(join(checkout, 'shapes', 'basic.ts'), '// changed after the registry was generated\n');
    const game = temp('stale-game');
    const r = await run(['add', 'pickup.coin', '--to', game, '--from', checkout]);
    assert.equal(r.code, 1);
    assert.match(r.stderr, /Checksum mismatch for shapes\/basic\.ts[\s\S]*nothing was written[\s\S]*run node tools\/registry\.mjs in /);
    assert.deepEqual(tree(game), []);
  });

  test('plain http to another computer is refused', async () => {
    const r = await run(['search', 'coin', '--from', 'http://example.invalid/registry/']);
    assert.equal(r.code, 2);
    assert.match(r.stderr, /use https/);
  });
});

describe('find', () => {
  const find = async (...args) => JSON.parse((await runHere(['find', ...args, '--json', '--from', base])).stdout);

  test('bulk find matches single queries and shares scripts and host', async () => {
    const words = ['red explosion', 'coin pickup', 'red explosion'];
    const { results, code } = await find('--each', ...words, '--code');
    for (const [i, query] of words.entries()) {
      assert.equal(results[i].query, query);
      assert.deepEqual(results[i].matches, (await find(query, '--limit', '1')).matches);
    }
    const scripts = code.match(/<script src=.*$/gm);
    assert.equal(scripts.length, new Set(scripts).size);
    assert.equal((code.match(/mountCanvas/g) ?? []).length, 1);
    assert.equal((code.match(/\/\/ "red explosion"/g) ?? []).length, 2);
  });

  test('find prints clause fits, missing words and sequence code without changing the weak hint', async () => {
    const query = 'pixel red explosion then blue coin pickup';
    const result = await runHere(['find', query, '--code', '--from', base]);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /"pixel red explosion": [\w.-]+ p \d\.\d\d → "blue coin pickup": [\w.-]+ p \d\.\d\d/);
    assert.match(result.stdout, /fx\.sequence\(\[/);
    const weak = await runHere(['find', 'qzxvxyz', '--from', base]);
    assert.equal(weak.code, 0, weak.stderr);
    assert.match(weak.stdout, /missing: qzxvxyz/);
    assert.match(weak.stdout, /^No strong match \(best p [\d.]+ is below 0\.5\): build it with OpenVFX,/m);
    assert.deepEqual((await find('qzxvxyz')).matches[0].missed, ['qzxvxyz']);
  });

  test('bulk JSON includes sequence steps and the page loads each script once', async () => {
    const queries = ['red explosion then coin pickup', 'coin pickup then red explosion'];
    const { results, code } = await find('--each', ...queries, '--code');
    const effects = new Set();
    for (const { query, matches: [match] } of results) {
      assert.equal(match.chain, true);
      assert.deepEqual(match.steps.map((s) => s.q), query.split(' then '));
      assert.equal(match.p, Math.min(...match.steps.map((s) => s.p)));
      for (const step of match.steps) {
        assert.equal(step.after, 'end');
        effects.add(step.effect);
      }
    }
    assert.equal((code.match(/fx\.sequence\(/g) ?? []).length, 2);
    assert.equal((code.match(/<script src=/g) ?? []).length, 1 + effects.size);
    for (const effect of effects) assert.ok(code.includes(`/effects/${effect.replace('.', '/')}.js`));
  });

  test('unquoted find joins words into one query', async () => {
    assert.deepEqual(await find('red', 'explosion'), await find('red explosion'));
  });

  test('bulk find rejects empty and oversized batches', async () => {
    for (const args of [[], Array(101).fill('rain')]) {
      const r = await runHere(['find', '--each', ...args]);
      assert.equal(r.code, 2);
      assert.match(r.stderr, args.length ? /100/ : /find --each/);
    }
  });
});

describe('search and info', () => {
  const search = async (words) => JSON.parse((await run(['search', ...words, '--json', '--from', base])).stdout).map((e) => e.id);

  test('爆炸 finds the explosion', async () => {
    assert.equal((await search(['爆炸']))[0], 'explosion.blast');
  });

  test('"coin" finds the pickup', async () => {
    assert.equal((await search(['coin']))[0], 'pickup.coin');
  });

  test('synonyms and plurals: "boom" and "sparks"', async () => {
    assert.equal((await search(['boom']))[0], 'explosion.blast');
    // Several effects are named for their sparks, so the first hits are all of them, the hit spark among them.
    const sparks = await search(['sparks']);
    assert.match(sparks[0], /spark/);
    assert.ok(sparks.slice(0, 5).includes('impact.hit-spark'), `"sparks" gives ${sparks.slice(0, 5).join(', ')}`);
    assert.equal((await search(['金币']))[0], 'pickup.coin');
  });

  test('a misspelt id suggests the right one, exit 2, no stack trace', async () => {
    const r = await run(['info', 'impact.hit-sprak', '--from', base]);
    assert.equal(r.code, 2);
    assert.match(r.stderr, /Did you mean: impact\.hit-spark/);
    assert.ok(!r.stderr.includes('    at '));
    const add = await run(['add', 'pickup.coins', '--to', temp('typo'), '--from', base]);
    assert.equal(add.code, 2);
    assert.match(add.stderr, /pickup\.coin/);
  });

  test('info --brief keeps every parameter range, variant, part and snippet without examples', async () => {
    for (const id of ['impact.hit-spark', 'explosion.blast', 'pickup.coin', 'projectile.homing-missiles', 'weather.rain']) {
      const args = ['info', id, '--from', base];
      const full = await runHere(args);
      const brief = await runHere([...args, '--brief']);
      assert.equal(full.code, 0, full.stderr);
      assert.equal(brief.code, 0, brief.stderr);
      const record = JSON.parse(readFileSync(join(registryDir, 'effects', `${id}.json`), 'utf8'));
      const lines = brief.stdout.split('\n');
      assert.ok(brief.stdout.length < full.stdout.length, id);
      assert.match(full.stdout, /  Example: /);
      assert.doesNotMatch(brief.stdout, /Example:|Variant example:|Restyle while it plays:|Stacked variants:/);
      for (const [name, p] of Object.entries(record.params ?? {})) {
        assert.ok(lines.includes(`${name} ${p.default} [${p.min} to ${p.max}]: ${p.about}`), `${id}: ${name}`);
      }
      for (const v of record.variants ?? []) assert.ok(lines.includes(`${v.name}: ${v.about}`), `${id}: ${v.name}`);
      const parts = lines.filter((line) => line.startsWith('Parts:'));
      assert.equal(parts.length, 1);
      for (const p of record.parts ?? []) assert.ok(parts[0].includes(`${p.name} (`), `${id}: ${p.name}`);
      assert.ok(brief.stdout.endsWith(`${parts[0]}\nSnippet:\n${record.snippet}`), id);
    }
    const json = ['info', 'impact.hit-spark', '--json', '--from', base];
    assert.deepEqual(await runHere([...json, '--brief']), await runHere(json));
  });

  test('info gives parameters, events and a snippet', async () => {
    const r = await run(['info', 'impact.hit-spark', '--from', base]);
    assert.equal(r.code, 0, r.stderr);
    assert.match(r.stdout, /sparks\s+default 12, 4\.\.32/);
    assert.match(r.stdout, /fx\.play\('impact\.hit-spark', \{ x, y, rotation \}\);/);
    assert.match(r.stdout, /hit\.light/);
  });
});

describe('customising effects', () => {
  // All three passes check the same published examples. Fetch each one once through the real command.
  const examples = new Map();
  /** `node vfx.mjs info <id>` against the published registry, run in this process. */
  const info = async (id) => {
    if (examples.has(id)) return examples.get(id);
    let text = '';
    assert.equal(await vfxMain(['info', id, '--from', base], (t) => { text = t; }), 0);
    examples.set(id, text);
    return text;
  };
  let published;
  const index = () => published ??= JSON.parse(readFileSync(join(registryDir, 'index.json'), 'utf8'));
  const record = (id) => JSON.parse(readFileSync(join(registryDir, 'effects', `${id}.json`), 'utf8'));

  test('the index lists exactly the options Styling and PartStyle declare in core/types.ts', () => {
    const types = readFileSync(join(ROOT, 'core', 'types.ts'), 'utf8');
    assert.deepEqual(index().customise.options, interfaceMembers(types, 'Styling').map((m) => m.name));
    assert.deepEqual(index().customise.partOptions, interfaceMembers(types, 'PartStyle').map((m) => m.name));
  });

  test('info shows how to customise: every option, the parts by name, an example with real names, and the feel in numbers', async () => {
    const { customise } = index();
    for (const entry of index().effects) {
      const r = record(entry.id);
      const text = await info(entry.id);
      for (const g of customise.groups) assert.ok(text.includes(`  ${g.name}: ${g.options.join(', ')}\n`), `${entry.id}: the ${g.name} options`);
      assert.deepEqual(customise.groups.flatMap((g) => g.options).filter((n) => !['follow', 'onEnd', 'shared'].includes(n)).sort(), [...customise.options].sort(), 'the groups hold every option');
      const parts = r.parts.map((p) => `${p.name} (${p.kinds.join(', ')}${p.reducedOnly ? ', reduced motion only' : ''})`).join(', ');
      assert.ok(text.includes(`Parts, each taking { ${customise.partOptions.join(', ')} }: ${parts || 'none named'}\n`), `${entry.id}: the parts line`);
      if (r.unnamedLayers > 0) assert.match(text, new RegExp(`${r.unnamedLayers} layers? ha(s|ve) no name`), `${entry.id}: unnamed layers are said`);
      for (const v of r.variants) assert.ok(text.includes(`\n    ${v.name}: ${v.about}\n`), `${entry.id}: variant ${v.name}`);
      assert.ok(text.includes(`  Example: ${customiseExample(r)}\n`), `${entry.id}: the example`);
      if (r.variants.length > 0) assert.ok(text.includes(`  Variant example: fx.play('${r.id}', { x, y${r.needs.includes('text') ? ", text: '+25'" : ''}, variant: '${r.variants[0].name}' });\n`), `${entry.id}: the variant example`);
      else assert.ok(text.includes('  Variants: none.\n') && !text.includes('Variant example'), `${entry.id}: no variants said`);
      const stacked = stackedExample(r);
      assert.equal(stacked !== null, r.variants.length >= 2, `${entry.id}: two variants or more are stacked`);
      assert.equal(text.includes(`  Stacked variants: ${stacked}\n`), stacked !== null, `${entry.id}: the stacked variants example`);
      assert.ok(text.includes(`  Restyle while it plays: ${restyleExample(r)}\n`), `${entry.id}: the restyle example`);
      const take = takeExample(r);
      assert.equal(take !== null, Object.keys(r.params).length > 0, `${entry.id}: a take when it has parameters to move`);
      if (take) assert.ok(text.includes(`): ${take}\n`) && text.includes('  A take by number'), `${entry.id}: the take example`);
      const combo = comboExample(r);
      assert.ok(text.includes(`  In a combo, in the options of createVfx: ${combo.options}\n  Then play the combo by its name: ${combo.play}\n`), `${entry.id}: the combo example`);
      assert.equal(text.includes('largest reach'), r.extentMax !== r.extent, `${entry.id}: largest reach only when it differs`);
      if (r.extentMax !== r.extent) assert.ok(text.includes(`largest reach ${Number(r.extentMax.toFixed(3))} units`));
      for (const f of r.feel) {
        if (f.shake > 0) assert.ok(text.includes(`shake ${Number(f.shake.toFixed(3))}`), `${entry.id}: shake number`);
        if (f.hitstop > 0) assert.ok(text.includes(`hit-stop ${Number(f.hitstop.toFixed(3))} ms`), `${entry.id}: hit-stop number`);
        if (f.zoom > 0) assert.ok(text.includes(`zoom ${Number(f.zoom.toFixed(3))}`), `${entry.id}: zoom number`);
      }
      if (r.feel.length === 0) assert.ok(text.includes('Camera feel: none.'), `${entry.id}: no feel`);
    }
  });

  test('search finds an effect by the name of one of its parts, parameters or variants, or a word of a variant', async () => {
    const all = index();
    // An effect whose quality is 0 (rejected, or not passing the gate) is never served by search (core/find.ts).
    const served = (e) => e.quality > 0;
    const names = (e) => {
      // The resolver omits stop words. Choose the longest indexed word of each description.
      const aboutWords = e.variants.map((v) => v.about.split(/[^A-Za-z]+/).filter((w) => !STOP_WORDS.has(w.toLowerCase())).sort((a, b) => b.length - a.length)[0]).filter(Boolean);
      return [...e.parts, ...Object.keys(e.params), ...e.variants.map((v) => v.name), ...aboutWords];
    };
    let tried = 0;
    for (const e of all.effects) {
      for (const name of [e.id, ...names(e)]) {
        // Every match is asked for: a common word such as "light" is in more effects than any fixed limit.
        const hits = searchIndex(all, name, all.effects.length);
        assert.deepEqual(hits.filter((hit) => !served(hit)).map((hit) => hit.id), [], `searching "${name}" serves no effect of quality 0`);
        tried += 1;
        // The index keeps a word's strongest EFFECT_CAP effects (core/find.ts), so a word in more effects than that may leave the weakest out.
        if (served(e)) assert.ok(hits.some((hit) => hit.id === e.id) || hits.length >= EFFECT_CAP, `searching "${name}" finds ${e.id}`);
      }
    }
    assert.ok(tried > 0);
    // The rule holds whatever the library holds today: the same index with one served effect set to quality 0.
    const dropped = all.effects.find((e) => served(e) && names(e).length > 0);
    const without = { ...all, effects: all.effects.map((e) => (e === dropped ? { ...e, quality: 0 } : e)) };
    for (const name of [dropped.id, ...names(dropped)]) {
      assert.ok(searchIndex(all, name, all.effects.length).some((hit) => hit.id === dropped.id), `searching "${name}" finds ${dropped.id}`);
      assert.ok(!searchIndex(without, name, all.effects.length).some((hit) => hit.id === dropped.id), `searching "${name}" never gives ${dropped.id} at quality 0`);
    }
    // Through the command line too, with a camelCase parameter name typed in lower case.
    const camel = all.effects.filter(served).flatMap((e) => Object.keys(e.params).filter((n) => /[A-Z]/.test(n)).map((n) => ({ id: e.id, n })))[0];
    if (camel) {
      const r = await run(['search', camel.n.toLowerCase(), '--json', '--limit', String(all.effects.length), '--from', base]);
      assert.equal(r.code, 0, r.stderr);
      assert.ok(JSON.parse(r.stdout).some((hit) => hit.id === camel.id), `search ${camel.n.toLowerCase()} finds ${camel.id}`);
    }
  });

  // ------------------------------------------------ every printed example runs, and every option in it does something

  /** The examples in llms.txt's "Customise any effect" block: import lines, the createVfx options, and the play lines. */
  function llmsExamples() {
    const text = readFileSync(join(registryDir, 'llms-full.txt'), 'utf8');
    const section = text.slice(text.indexOf('## Customise any effect'));
    const open = section.indexOf('```ts\n') + 6;
    const block = section.slice(open, section.indexOf('\n```', open));
    const lines = block.split('\n');
    const start = lines.findIndex((l) => l.startsWith('const fx = createVfx({'));
    const end = lines.findIndex((l, i) => i > start && l === '});');
    return {
      imports: lines.filter((l) => l.startsWith('import ')),
      code: lines.filter((l) => !l.startsWith('import ') && l !== ''),
      setup: lines.slice(start, end + 1),
      options: `{\n${lines.slice(start + 1, end).join('\n')}\n}`,
      plays: lines.filter((l) => l.startsWith('fx.play(')),
      // Values the plays use that are not a play (a picture, the thing an effect follows), run before each.
      prelude: lines.filter((l) => /^const \w+ = /.test(l) && !/\bfx\b/.test(l)).join('\n'),
      kept: lines.filter((l) => /^const \w+ = fx\.play\(/.test(l)),
      restyles: lines.filter((l) => /^\w+\.style\(/.test(l)),
      chains: lines.filter((l) => /^fx\.(sequence|compose)\(/.test(l)),
      cues: lines.filter((l) => l.startsWith('fx.cue(')),
    };
  }

  let mods;
  before(async () => {
    const load = (f) => import(pathToFileURL(join(ROOT, f)).href);
    mods = { ...(await load('core/player.ts')), ...(await load('effects/index.ts')), ...(await load('events/bindings.ts')), ...(await load('themes/index.ts')) };
    mods.chain = await load('core/compose.ts');
    // What the made-style examples name: the themes and elements by their exported names, the lists, the makers.
    const elements = await load('elements/index.ts');
    const mix = await load('core/mix.ts');
    mods.scope = {
      ...Object.fromEntries(mods.THEMES.map((t) => [t.id, t])), THEMES: mods.THEMES, EFFECTS: mods.EFFECTS,
      ...Object.fromEntries(Object.entries(elements).filter(([, v]) => typeof v === 'object')),
      ...Object.fromEntries(['mixThemes', 'makeTheme', 'themeFrom', 'makeElement', 'mixElements', 'elementFrom', 'permute'].map((n) => [n, mix[n]])),
    };
    // The examples load a picture of the game's own with new Image(): Node has none, so a stand-in with its fields.
    if (typeof globalThis.Image === 'undefined') globalThis.Image = class Image { src = ''; width = 32; height = 32; };
  });

  /**
   * Everything a play shows and sends: the drawn frames, sounds and camera feel, over `seconds` and then, for an
   * effect that runs until stopped, over its release after stop(), so parts that only draw the ending count too.
   * `midway(handle, fx)`, when given, is called `midwayStep` steps in (two unless said), after a '--' line in the log.
   */
  function trace(options, act, seconds = 0.56, release = 0, midway = null, midwayStep = 2, dense = false) {
    const log = [];
    const warnings = [];
    const fx = mods.createVfx({
      theme: mods.THEMES[0], effects: mods.EFFECTS, events: mods.BINDINGS, unit: 1, seed: 7, ...options,
      on: {
        warn: (m) => warnings.push(m),
        sound: (e) => log.push(`sound ${e.name} ${e.volume.toFixed(4)} ${e.pitch.toFixed(4)}${e.asset ? ` ${JSON.stringify(e.asset)}` : ''}`),
        feel: (e) => log.push(`feel ${e.shake.toFixed(4)} ${e.zoom.toFixed(4)} ${e.hitstop.toFixed(3)}`),
      },
    });
    const handle = act(fx);
    const sample = (dt) => {
      fx.update(dt);
      const f = fx.frame();
      const h = createHash('sha256');
      h.update(Buffer.from(f.marks.buffer, f.marks.byteOffset, f.markCount * 20 * 4));
      h.update(Buffer.from(f.verts.buffer, f.verts.byteOffset, f.vertCount * 12 * 4));
      h.update(JSON.stringify(f.items, (k, v) => (k === 'def' ? v?.name : ArrayBuffer.isView(v) ? Array.from(v) : v)));
      h.update(JSON.stringify(f.lights));
      log.push(h.digest('hex'));
    };
    for (let i = -1; i < 12; i += 1) {
      if (i === 8 && release > 0) handle.stop();
      if (i === midwayStep) {
        log.push('--');
        midway?.(handle, fx);
      }
      // Keep the first frame and the twelve regular samples. A short, delayed flash can start and finish
      // between the first two frames of a long play. Sample at 100 ms too when that gap reaches past it.
      const dt = i < 0 ? 1 / 60 : i < 8 || release === 0 ? seconds / 8 : release / 4;
      if (dense) {
        const steps = Math.ceil(dt * 60);
        for (let j = 0; j < steps; j++) sample(dt / steps);
      } else if (i === 0 && dt > 5 / 60) {
        sample(5 / 60);
        sample(dt - 5 / 60);
      } else sample(dt);
    }
    return { log: log.join('\n'), warnings };
  }

  /**
   * A play line's effect id and options, with x and y at 0: `make(fx)` builds them for the player `fx` (an onEnd
   * callback plays on it), `options` for looking at their keys.
   */
  function parsePlay(line, prelude = '') {
    const m = /^fx\.play\('([^']+)', (\{.*\})\);/.exec(line);
    assert.ok(m, `a play line: ${line}`);
    // A theme named in a play (theme: toon) is the theme of that id, and a made one is made as the example says
    // (mods.scope); `prelude` makes the values the plays share.
    const build = new Function('x', 'y', 'fx', ...Object.keys(mods.scope), `${prelude}\nreturn (${m[2]});`);
    const make = (fx) => build(0, 0, fx, ...Object.values(mods.scope));
    return { id: m[1], make, options: make(null) };
  }

  /** Options that place or label a play rather than style it: kept in the plain play the styled ones are compared with. */
  const CONTEXT = new Set(['x', 'y', 'z', 'rotation', 'direction', 'target', 'text', 'seed']);

  /** Every styling option of a play changes what the player sees or hears, alone and together, and nothing warns. */
  function checkPlay(line, sys = {}, prelude = '') {
    const { id, make, options } = parsePlay(line, prelude);
    const r = record(id);
    const context = Object.fromEntries(Object.entries(options).filter(([k]) => CONTEXT.has(k)));
    // `o` is the options, or a function of the player that makes them (for a callback that plays on it).
    const host = { sceneImage: r.needs.includes('scene-image'), ...sys };
    const play = (o, dense = false) => trace(host, (fx) => fx.play(id, { ...context, ...(typeof o === 'function' ? o(fx) : o) }), Math.max(0.56, r.duration), ['loop', 'sustained', 'reactive'].includes(r.timing) ? r.release : 0, null, 2, dense);
    const plain = play({});
    assert.deepEqual(plain.warnings, [], `${id} plays without warnings`);
    const all = play(make);
    assert.deepEqual(all.warnings, [], `${line}: no warnings`);
    // `follow` places it rather than styling it: a play that only follows something is checked below.
    if (Object.keys(options).some((k) => !CONTEXT.has(k) && k !== 'follow')) assert.notEqual(all.log, plain.log, `${line} changes the effect`);
    for (const [key, value] of Object.entries(options)) {
      if (CONTEXT.has(key)) continue;
      if (key === 'follow') {
        // The game's callback is asked where the thing is as the clock runs, and the effect goes where it says.
        let asked = 0;
        const one = play((fx) => {
          const f = make(fx).follow;
          return { follow: () => { asked += 1; return f(); } };
        });
        assert.deepEqual(one.warnings, [], `${id}: follow runs without warnings`);
        assert.ok(asked > 1, `${id}: follow is asked where it is as the clock runs`);
        const moved = play((fx) => {
          const f = make(fx).follow;
          return { follow: () => { const p = f(); return [p[0] + 1, p[1]]; } };
        });
        assert.notEqual(moved.log, one.log, `${id}: the effect goes where follow says`);
      } else if (key === 'variant' && Array.isArray(value)) {
        const stack = play({ variant: value });
        assert.notEqual(stack.log, plain.log, `${id}: variant ${value.join(' + ')} changes the effect`);
        for (const v of value) assert.notEqual(stack.log, play({ variant: v }).log, `${id}: the stack ${value.join(' + ')} differs from ${v} alone`);
      } else if (key === 'parts') {
        for (const [part, style] of Object.entries(value)) {
          // A role selector ('@cue') styles every part with that role: the effect must have one.
          if (part.startsWith('@')) assert.ok(Object.values(r.roles ?? {}).includes(part.slice(1)), `${id} has a part with the role ${part}`);
          else assert.ok(r.parts.some((p) => p.name === part), `${id} has a part named ${part}`);
          const partOnly = { parts: { [part]: style } };
          // A brief flash anywhere in the play can fall between regular samples. Compare at 60 Hz in that case.
          if (play(partOnly).log === plain.log) {
            assert.notEqual(play(partOnly, true).log, play({}, true).log, `${id}: parts.${part} changes what is drawn`);
          }
        }
      } else if (key === 'params') {
        for (const [param, v] of Object.entries(value)) {
          assert.ok(Object.hasOwn(r.params, param), `${id} has a parameter named ${param}`);
          assert.notEqual(play({ params: { [param]: v } }).log, plain.log, `${id}: params.${param} changes the effect`);
        }
      } else if (typeof value === 'function') {
        const one = play((fx) => ({ [key]: make(fx)[key] }));
        assert.deepEqual(one.warnings, [], `${id}: ${key} runs without warnings`);
        assert.notEqual(one.log, plain.log, `${id}: ${key} changes what is seen`);
      } else assert.notEqual(play({ [key]: value }).log, plain.log, `${id}: ${key} changes the effect`);
    }
  }

  /**
   * A play kept by its handle (`const NAME = fx.play(...)`) and restyled while it runs (`NAME.style({...})`): the
   * restyle changes what is seen from then on and not before, each of its options alone does too, and nothing warns.
   */
  function checkRestyle(playLine, styleLine) {
    const p = /const (\w+) = fx\.play\('([^']+)', (\{.*?\})\);/.exec(playLine ?? '');
    assert.ok(p, `a kept play for ${styleLine}`);
    const s = new RegExp(`\\b${p[1]}\\.style\\((\\{.*\\})\\);`).exec(styleLine);
    assert.ok(s, `${styleLine} restyles ${p[1]}`);
    const id = p[2];
    const r = record(id);
    const opts = new Function('x', 'y', `return (${p[3]});`)(0, 0);
    const changes = new Function('x', 'y', `return (${s[1]});`)(0, 0);
    const host = { sceneImage: r.needs.includes('scene-image') };
    const play = (c, step = 2, dense = false) => trace(host, (fx) => fx.play(id, opts), Math.max(0.56, r.duration), ['loop', 'sustained', 'reactive'].includes(r.timing) ? r.release : 0, c ? (h) => h.style(c) : null, step, dense);
    // An effect that is over two steps in (a burst of sparks a fifth of a second long: every later frame is the same
    // empty one) is restyled one frame in instead, while it is drawn.
    const late = play(null).log.split('\n--\n')[1].split('\n');
    const whole = new Set(late).size === 1 ? 0 : 2;
    const plain = play(null, whole);
    const all = play(changes, whole);
    assert.deepEqual(all.warnings, [], `${styleLine}: no warnings`);
    assert.equal(all.log.split('\n--\n')[0], plain.log.split('\n--\n')[0], `${styleLine}: nothing changes before the restyle`);
    assert.notEqual(all.log, plain.log, `${styleLine} changes the effect while it plays`);
    for (const [key, value] of Object.entries(changes)) {
      const each = key === 'parts' || key === 'params' ? Object.entries(value).map(([n, v]) => ({ [key]: { [n]: v } })) : [{ [key]: value }];
      for (const one of each) {
        // A part that is over by then (a flash two frames long, a burst of sparks at the start of a long effect) is
        // restyled as soon as the play has its handle instead, before its first frame: the restyle must change it then.
        if (key === 'parts' && play(one, whole).log === plain.log) {
          const early = play(one, -1, true);
          assert.deepEqual(early.warnings, [], `${id}: no warnings`);
          assert.notEqual(early.log, play(null, -1, true).log, `${id}: restyling with ${JSON.stringify(one)} changes it`);
        } else if (whole === 0) assert.notEqual(play(one, 0).log, plain.log, `${id}: restyling with ${JSON.stringify(one)} changes it`);
        else assert.notEqual(play(one).log, plain.log, `${id}: restyling with ${JSON.stringify(one)} changes it`);
      }
    }
  }

  /**
   * A chain or a group as printed (`fx.sequence(steps, shared)`, `fx.compose(steps, shared)`): it plays the same as
   * the free function from core/compose.ts, its steps start in order (each step of a sequence later than the one
   * before, a group's together), the shared style and each step's own options change what is seen, and nothing warns.
   */
  function checkChain(line, prelude = '') {
    const m = /^fx\.(sequence|compose)\((\[.*\]), (\{.*\})\);/.exec(line);
    assert.ok(m, `a chain: ${line}`);
    const kind = m[1];
    const [steps, shared] = new Function('x', 'y', `${prelude}\nreturn [${m[2]}, ${m[3]}];`)(0, 0);
    const seconds = steps.reduce((t, st) => t + (st.hold ?? record(st.effect).duration) + record(st.effect).release, 0);
    const place = Object.fromEntries(Object.entries(shared).filter(([k]) => CONTEXT.has(k)));
    const run = (list, common) => {
      const started = [];
      const out = trace({}, (fx) => mods.chain[kind]({
        play: (effect, o) => { started.push({ effect, at: fx.time + (o?.delay ?? 0) }); return fx.play(effect, o); },
        cue: (event, o) => fx.cue(event, o),
      }, list, common), seconds);
      return { ...out, started };
    };
    const styled = run(steps, shared);
    assert.deepEqual(styled.warnings, [], `${line}: no warnings`);
    const asPrinted = trace({}, (fx) => new Function('x', 'y', 'fx', `${prelude}\nreturn ${line}`)(0, 0, fx), seconds);
    assert.equal(asPrinted.log, styled.log, `${line}: plays as core/compose.ts ${kind} does`);
    assert.deepEqual(styled.started.map((s) => s.effect), steps.map((st) => st.effect), `${line}: every step plays, in order`);
    for (let i = 1; i < styled.started.length; i += 1) {
      const [a, b] = [styled.started[i - 1].at, styled.started[i].at];
      if (kind === 'sequence') assert.ok(b > a, `${line}: step ${i + 1} starts after step ${i}`);
      else assert.ok(Math.abs(b - a) < 1e-9, `${line}: the group starts together`);
    }
    const plain = run(steps, place);
    for (const [key, value] of Object.entries(shared)) {
      if (!CONTEXT.has(key)) assert.notEqual(run(steps, { ...place, [key]: value }).log, plain.log, `${line}: the shared ${key} changes it`);
    }
    steps.forEach((st, i) => {
      for (const key of Object.keys(st)) {
        if (['effect', 'event', 'after', 'hold'].includes(key)) continue;
        const without = steps.map((x, j) => (j === i ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== key)) : x));
        assert.notEqual(run(without, shared).log, styled.log, `${line}: step ${i + 1}'s own ${key} changes it`);
      }
    });
  }

  /** How long a combo takes to finish, from its steps' durations, holds, releases and delays (`sys.combos` by name). */
  function comboSpan(sys, name) {
    const c = sys.combos[name];
    return c.steps.reduce((t, st) => {
      const d = Object.hasOwn(sys.combos, st.effect) ? comboSpan(sys, st.effect) : (st.hold ?? record(st.effect).duration) + record(st.effect).release;
      return c.chain ? t + d + (st.delay ?? 0) : Math.max(t, d + (st.delay ?? 0));
    }, 0);
  }

  /**
   * A combo played by its name (`fx.play('<combo>', {...})` with `sys.combos`): it plays without a warning, each of
   * its steps adds to what is seen (a step that is a combo too), its own style changes it, and so does each option of
   * the play.
   */
  function checkCombo(line, sys, prelude = '') {
    const m = /^fx\.play\('([^']+)', (\{.*\})\);/.exec(line);
    assert.ok(m, `a play of a combo: ${line}`);
    const name = m[1];
    const combo = sys.combos[name];
    assert.ok(combo, `${name} is a combo`);
    const options = new Function('x', 'y', `${prelude}\nreturn (${m[2]});`)(0, 0);
    const context = Object.fromEntries(Object.entries(options).filter(([k]) => CONTEXT.has(k)));
    const seconds = comboSpan(sys, name);
    const run = (combos, o = context) => trace({ combos }, (fx) => fx.play(name, o), seconds);
    const plain = run(sys.combos);
    assert.deepEqual(plain.warnings, [], `${line}: no warnings`);
    assert.notEqual(plain.log, trace({}, () => null, seconds).log, `${line} draws something`);
    combo.steps.forEach((step, i) => {
      const without = { ...sys.combos, [name]: { ...combo, steps: combo.steps.filter((_, j) => j !== i) } };
      assert.notEqual(run(without).log, plain.log, `${name}: step ${i + 1} (${step.effect}) adds to it`);
    });
    if (combo.style) {
      const unstyled = { ...sys.combos, [name]: { ...combo, style: undefined } };
      assert.notEqual(run(unstyled).log, plain.log, `${name}: its style changes it`);
    }
    for (const [key, value] of Object.entries(options)) {
      if (!CONTEXT.has(key)) assert.notEqual(run(sys.combos, { ...context, [key]: value }).log, plain.log, `${line}: ${key} changes it`);
    }
  }

  test('the llms.txt examples: each play, each style and the event binding change what the player sees or hears', () => {
    const ex = llmsExamples();
    assert.ok(ex.plays.length >= 10, 'an example for each group of options');
    for (const key of ['colors', 'variant', 'parts', 'params', 'onEnd', 'gravity', 'shake', 'blend', 'clip', 'floor', 'shapes', 'sounds', 'follow', 'vary']) assert.ok(ex.plays.some((l) => l.includes(` ${key}: `)), `an example sets ${key}`);
    const theme = mods.THEMES[0];
    const sys = new Function(theme.id, 'EFFECTS', 'BINDINGS', `return (${ex.options});`)(theme, mods.EFFECTS, mods.BINDINGS);
    // A combo, a combo inside another, and a game event bound to a combo, each played.
    const combos = sys.combos ?? {};
    assert.ok(Object.values(combos).some((c) => c.steps.some((st) => Object.hasOwn(combos, st.effect))), 'a combo inside another');
    assert.ok(Object.values(sys.events ?? {}).some((b) => Object.hasOwn(combos, b.effect)), 'a game event bound to a combo');
    const comboOf = (line) => Object.hasOwn(combos, parsePlay(line, ex.prelude).id);
    for (const name of Object.keys(combos)) assert.ok(ex.plays.some((l) => l.startsWith(`fx.play('${name}', `)), `the combo ${name} is played`);
    for (const line of ex.plays) {
      if (comboOf(line)) checkCombo(line, sys, ex.prelude);
      else checkPlay(line, {}, ex.prelude);
    }
    // A cue of an event bound to a combo plays the combo, as playing it by name does.
    for (const line of ex.cues) {
      const m = /^fx\.cue\('([^']+)', \{ x, y \}\);/.exec(line);
      assert.ok(m, `a cue: ${line}`);
      const binding = sys.events[m[1]];
      const run = (act) => trace({ events: sys.events, combos }, act, Object.hasOwn(combos, binding.effect) ? comboSpan(sys, binding.effect) : 0.56);
      const cued = run((fx) => fx.cue(m[1], { x: 0, y: 0 }));
      assert.deepEqual(cued.warnings, [], `${line}: no warnings`);
      assert.equal(cued.log, run((fx) => fx.play(binding.effect, { x: 0, y: 0 }, undefined)).log, `${line} plays ${binding.effect}`);
    }
    // The lines that are not one play: a play restyled while it runs, a chain and a group. No other kind goes unchecked.
    assert.ok(ex.restyles.length >= 1, 'a restyle while it plays');
    for (const kind of ['sequence', 'compose']) assert.ok(ex.chains.some((l) => l.startsWith(`fx.${kind}(`)), `an example of fx.${kind}`);
    for (const line of ex.restyles) checkRestyle(ex.kept.find((l) => l.startsWith(`const ${/^(\w+)\./.exec(line)[1]} = `)), line);
    for (const line of ex.chains) checkChain(line, ex.prelude);
    const known = new Set([...ex.setup, ...ex.plays, ...ex.prelude.split('\n'), ...ex.kept, ...ex.restyles, ...ex.chains, ...ex.cues]);
    assert.deepEqual(ex.code.filter((l) => !l.startsWith('//') && !known.has(l)), [], 'every line of the example is checked');
    assert.equal(sys.theme, theme);
    let checked = 0;
    for (const [event, binding] of Object.entries(sys.events ?? {})) {
      if (binding === mods.BINDINGS[event]) continue;
      checked += 1;
      const cue = (events) => trace({ events, combos }, (fx) => fx.cue(event, { x: 0, y: 0 }));
      assert.notEqual(cue(sys.events).log, cue(mods.BINDINGS).log, `the binding for ${event} changes its effect`);
    }
    for (const [key, style] of Object.entries(sys.styles ?? {})) {
      const id = key === '*' ? parsePlay(ex.plays[0]).id : key;
      for (const [option, value] of Object.entries(style)) {
        checked += 1;
        const styled = trace({ styles: { [key]: { [option]: value } }, combos }, (fx) => fx.play(id, { x: 0, y: 0 }));
        assert.deepEqual(styled.warnings, []);
        assert.notEqual(styled.log, trace({ combos }, (fx) => fx.play(id, { x: 0, y: 0 })).log, `styles['${key}'].${option} changes ${id}`);
      }
    }
    assert.ok(checked >= 2, 'the example sets a binding and a game-wide style');
  });

  /** The docs that show how to customise, and the heading of that section in each. */
  const DOCS = { 'docs/INTEGRATIONS.md': '## Customise any effect', '.agents/skills/openvfx-use/SKILL.md': '## 4. Make it match the game' };

  /** The ts examples in a doc's customise section: the section, its import lines and its play lines. */
  function docExamples(file) {
    const text = readFileSync(join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
    const at = text.indexOf(`\n${DOCS[file]}\n`);
    assert.ok(at >= 0, `${file} has "${DOCS[file]}"`);
    const end = text.indexOf('\n## ', at + 4);
    const section = text.slice(at, end < 0 ? text.length : end);
    const lines = [...section.matchAll(/```ts\n([\s\S]*?)\n```/g)].flatMap((m) => m[1].split('\n'));
    return { section, imports: lines.filter((l) => l.startsWith('import ')), plays: lines.filter((l) => l.startsWith('fx.play(')), code: lines.filter((l) => l !== '') };
  }

  test('the docs show the llms.txt examples, and every other example in them works the same way', () => {
    const text = readFileSync(join(registryDir, 'llms-full.txt'), 'utf8');
    const section = text.slice(text.indexOf('## Customise any effect'));
    const open = section.indexOf('```ts\n');
    const block = section.slice(open, section.indexOf('\n```', open + 6) + 4);
    const ex = llmsExamples();
    for (const file of Object.keys(DOCS)) {
      const doc = docExamples(file);
      assert.ok(doc.section.includes(block), `${file} shows the llms.txt examples exactly as printed (copy them again after node tools/registry.mjs)`);
      assert.ok(doc.plays.length >= 3, `${file} has examples`);
      for (const line of doc.imports) assert.ok(ex.imports.includes(line) || /^import \{ (\w+) \} from '\.\/vfx\/themes\/\1\.ts';/.test(line), `${file}: ${line}`);
      for (const line of doc.plays) if (!ex.plays.includes(line)) checkPlay(line);
      // Any other line (a picture, a kept play, a restyle, a chain) is one of the llms.txt lines, which are checked.
      for (const line of doc.code) {
        if (line.startsWith('import ') || line.startsWith('//') || line.startsWith('fx.play(') || /^const [xy] = \d+;$/.test(line)) continue;
        assert.ok(ex.code.includes(line), `${file}: "${line}" is a line of the llms.txt examples`);
      }
    }
  });

  /** The guides that copy the made-styles example of llms.txt, and the heading of the section that holds it. */
  const ENDLESS_DOCS = { 'docs/INTEGRATIONS.md': '## Endless styles and elements', '.agents/skills/openvfx-use/SKILL.md': '## 5. Give the game a look of its own' };

  test('the guides show the made-styles example of llms.txt exactly as printed', () => {
    const block = ['```ts', ...endlessBlock(), '```'].join('\n');
    for (const [file, heading] of Object.entries(ENDLESS_DOCS)) {
      const text = readFileSync(join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
      const at = text.indexOf(`\n${heading}\n`);
      assert.ok(at >= 0, `${file} has "${heading}"`);
      const end = text.indexOf('\n## ', at + 4);
      assert.ok(text.slice(at, end < 0 ? text.length : end).includes(block), `${file} shows the made-styles example exactly as printed (copy it again after node tools/registry.mjs)`);
    }
  });

  /** The ts block of "Endless styles and elements" in llms.txt, line by line. */
  function endlessBlock() {
    const text = readFileSync(join(registryDir, 'llms-full.txt'), 'utf8');
    const at = text.indexOf('\n### Endless styles and elements\n');
    assert.ok(at >= 0, 'llms.txt has Endless styles and elements');
    const open = text.indexOf('```ts\n', at) + 6;
    return text.slice(open, text.indexOf('\n```', open)).split('\n');
  }

  test('the endless styles example: a mix, a brand colour, an element from a colour, a style and an element by number and look number N each change what is seen, the same number gives the same look, and nothing warns', async () => {
    const lines = endlessBlock();
    const imports = lines.filter((l) => l.startsWith('import '));
    const code = lines.filter((l) => !l.startsWith('import ') && l !== '');
    // Every imported name is exported where the example imports it from (the repository's file under ./vfx/).
    for (const line of imports) {
      const m = /^import \{ (.+) \} from '\.\/vfx\/(.+)';$/.exec(line);
      assert.ok(m, `an import: ${line}`);
      const mod = await import(pathToFileURL(join(ROOT, m[2])).href);
      for (const name of m[1].split(', ')) assert.ok(name in mod, `${m[2]} exports ${name}`);
    }
    for (const name of ['mixThemes', 'makeTheme', 'themeFrom', 'makeElement', 'mixElements', 'elementFrom', 'permute']) assert.ok(code.some((l) => l.includes(`${name}(`)), `the example uses ${name}`);
    const prelude = code.filter((l) => /^const \w+ = /.test(l) && !/\bfx\b/.test(l)).join('\n');
    const value = (expr) => new Function(...Object.keys(mods.scope), `${prelude}\nreturn (${expr});`)(...Object.values(mods.scope));
    const plays = code.filter((l) => l.startsWith("fx.play('"));
    assert.ok(plays.some((l) => / theme: /.test(l)) && plays.some((l) => / element: /.test(l)), 'a play in a made style and one in a made element');
    for (const line of plays) checkPlay(line, {}, prelude);
    // The game's own style: a player made with it draws an effect otherwise than the theme it was made from.
    const setup = code.find((l) => l.startsWith('const fx = createVfx('));
    const options = value(/^const fx = createVfx\((\{.*\})\);/.exec(setup ?? '')?.[1] ?? 'null');
    assert.ok(options?.theme && !mods.THEMES.includes(options.theme), 'the player is made with a made theme');
    const id = parsePlay(plays[0]).id;
    const own = trace({ theme: options.theme }, (fx) => fx.play(id, { x: 0, y: 0 }));
    assert.deepEqual(own.warnings, []);
    assert.notEqual(own.log, trace({}, (fx) => fx.play(id, { x: 0, y: 0 })).log, 'the made theme changes what is drawn');
    // A style by number is the same every time, and differs from another number.
    const numbered = code.filter((l) => /themeFrom\(/.test(l) && l.startsWith('const '));
    for (const line of numbered) {
      const name = /^const (\w+) = /.exec(line)[1];
      assert.deepEqual(value(name), value(name), `${name}: the same number gives the same style`);
    }
    // Look number N: the same look again for the same number; it plays without a warning and is not the plain effect.
    const lookLine = code.find((l) => l.startsWith('fx.play(look.'));
    assert.ok(lookLine, 'a play of look number N');
    const look = value('look');
    const again = value('look');
    assert.equal(again.effect, look.effect);
    assert.deepEqual([again.theme, again.element, again.style], [look.theme, look.element, look.style]);
    const playLook = (o) => trace({}, (fx) => fx.play(look.effect, { x: 0, y: 0, ...o }), Math.max(0.56, look.effect.duration));
    const shown = playLook({ ...look.style, theme: look.theme, element: look.element });
    assert.deepEqual(shown.warnings, []);
    assert.notEqual(shown.log, playLook({}).log, 'look number N is not the plain effect');
    const known = new Set([setup, lookLine, ...plays, ...prelude.split('\n')]);
    assert.deepEqual(code.filter((l) => !known.has(l)), [], 'every line of the example is checked');
  });

  test('every info example: each option changes the effect, and the part and parameter names are real', async () => {
    for (const e of index().effects) {
      const text = await info(e.id);
      const line = /\n {2}Example: (.*)\n/.exec(text)?.[1];
      assert.ok(line, `${e.id}: info prints an example`);
      checkPlay(line);
      const variant = /\n {2}Variant example: (.*)\n/.exec(text)?.[1];
      assert.equal(variant ?? null, variantExample(record(e.id)));
      if (variant) checkPlay(variant);
      const stacked = /\n {2}Stacked variants: (.*)\n/.exec(text)?.[1];
      assert.equal(stacked ?? null, stackedExample(record(e.id)));
      if (stacked) checkPlay(stacked);
      const restyle = /\n {2}Restyle while it plays: (.*)\n/.exec(text)?.[1];
      assert.ok(restyle, `${e.id}: info prints a restyle`);
      checkRestyle(restyle, restyle.slice(restyle.indexOf('); ') + 3));
      const take = /\n {2}A take by number[^:]*: (.*)\n/.exec(text)?.[1];
      assert.equal(take ?? null, takeExample(record(e.id)));
      if (take) checkPlay(take);
      const combo = /\n {2}In a combo, in the options of createVfx: combos: (.*)\n {2}Then play the combo by its name: (.*)\n/.exec(text);
      assert.ok(combo, `${e.id}: info prints a combo`);
      checkCombo(combo[2], { combos: new Function(`return (${combo[1]});`)() });
      const endless = endlessExamples(record(e.id), index().themes);
      const mixLine = /\n {2}In a style between two[^:]*: (.*)\n/.exec(text)?.[1];
      const elementLine = /\n {2}In an element made from one colour[^:]*: (.*)\n/.exec(text)?.[1];
      const generated = /\n {2}In generated style[^:]*: (.*)\n/.exec(text)?.[1];
      assert.deepEqual([mixLine ?? null, elementLine ?? null, generated ?? null], [endless.mix, endless.element, endless.generated]);
      for (const line of [mixLine, elementLine, generated]) if (line) checkPlay(line);
    }
  });

  test('the examples type-check and run in a game, exactly as printed', async () => {
    const all = index();
    const game = temp('customise');
    const r = await runHere(['add', ...all.effects.map((e) => e.id), '--to', game, '--host', all.defaults.host, '--theme', 'all', '--events', '--elements', '--from', base]);
    assert.equal(r.code, 0, r.stderr);
    const ex = llmsExamples();
    // The docs' own examples too, after the llms.txt ones they repeat.
    const docs = Object.keys(DOCS).map(docExamples);
    const endless = endlessBlock();
    // The same import twice is one, whatever comment follows it.
    const imports = [...new Set([...ex.imports, ...docs.flatMap((d) => d.imports), ...endless.filter((l) => l.startsWith('import '))].map((l) => l.replace(/;\s*\/\/.*$/, ';')))];
    // The info lines name every theme by its id: import the ones nothing above imports.
    const named = new Set(imports.flatMap((l) => /^import \{ (.+) \} from/.exec(l)?.[1].split(', ') ?? []));
    for (const t of all.themes) if (!named.has(t)) imports.push(`import { ${t} } from './vfx/themes/${t}.ts';`);
    const docPlays = [...new Set(docs.flatMap((d) => d.plays))].filter((l) => !ex.plays.includes(l));
    const infoLines = [];
    for (const e of all.effects) {
      const text = await info(e.id);
      infoLines.push(/\n {2}Example: (.*)\n/.exec(text)[1]);
      const variant = /\n {2}Variant example: (.*)\n/.exec(text)?.[1];
      if (variant) infoLines.push(variant);
      const stacked = /\n {2}Stacked variants: (.*)\n/.exec(text)?.[1];
      if (stacked) infoLines.push(stacked);
      // In a block of its own: two effects' handles could have the same name as one another or as the llms.txt code.
      infoLines.push(`{ ${/\n {2}Restyle while it plays: (.*)\n/.exec(text)[1]} }`);
      const take = /\n {2}A take by number[^:]*: (.*)\n/.exec(text)?.[1];
      if (take) infoLines.push(take);
      // A player of its own for the combo, as the info line gives its options: it adds nothing to fx.active.
      const combo = /\n {2}In a combo, in the options of createVfx: (.*)\n {2}Then play the combo by its name: (.*)\n/.exec(text);
      infoLines.push(`{ const fx = createVfx({ ${ex.setup[1].trim()} ${combo[1]} }); ${combo[2]} }`);
      for (const re of [/\n {2}In a style between two[^:]*: (.*)\n/, /\n {2}In an element made from one colour[^:]*: (.*)\n/, /\n {2}In generated style[^:]*: (.*)\n/]) {
        const line = re.exec(text)?.[1];
        if (line) infoLines.push(line);
      }
    }
    // Each printed line is a complete statement. Bound TypeScript's control-flow analysis as the library
    // grows. Every line still runs in order, on the same player, before the first update.
    const examples = [];
    for (let start = 0; start < infoLines.length; start += 160) {
      const name = `playExamples${start}`;
      examples.push(`function ${name}() {`, ...infoLines.slice(start, start + 160), '}', `${name}();`);
    }
    const result = await bundleConsumer(game, [
      ...imports,
      'const x = 120;',
      'const y = 80;',
      ...ex.code,
      ...examples,
      ...docPlays,
      'fx.update(0.1);',
      'fx.frame();',
      'export const active = fx.active;',
      // The made-styles example has a player of its own: in a block, so its names stay its own.
      'let endlessActive = -1;',
      '{',
      ...endless.filter((l) => !l.startsWith('import ') && l !== ''),
      'endlessActive = fx.active;',
      '}',
      'export { endlessActive };',
      '',
    ].join('\n'));
    const out = join(game, 'customise.mjs');
    writeFileSync(out, result.outputFiles[0].text);
    const mod = await import(pathToFileURL(out).href);
    // What each line starts by the first update: a play one (an onEnd plays later), or every copy when it asks for
    // a `repeat` (a later copy has started too: it is only drawn later); a sequence its first step, a group every step.
    // A combo by name or through an event bound to it: every step together, or the first of a chain.
    const sys = new Function(/theme: (\w+)/.exec(ex.options)[1], 'EFFECTS', 'BINDINGS', `return (${ex.options});`)({}, [], {});
    const combos = sys.combos ?? {};
    const of = (name) => (Object.hasOwn(combos, name) ? (combos[name].chain ? of(combos[name].steps[0].effect) : combos[name].steps.reduce((n, st) => n + of(st.effect), 0)) : 1);
    const starts = (l) => {
      if (/^fx\.compose\(/.test(l)) return (l.match(/\{ effect: /g) ?? []).length;
      if (/^\{ const fx = createVfx/.test(l)) return 0;
      const cue = /^fx\.cue\('([^']+)'/.exec(l);
      if (cue) return of(sys.events?.[cue[1]]?.effect ?? '');
      const play = /^(\{ )?(const \w+ = )?fx\.play\('([^']+)'/.exec(l);
      if (play) return of(play[3]) * Number(/\brepeat: (?:\{ count: )?(\d+)/.exec(l)?.[1] ?? 1);
      return /^fx\.sequence\(/.test(l) ? 1 : 0;
    };
    const expected = [...ex.code, ...infoLines, ...docPlays].reduce((n, l) => n + starts(l), 0);
    const ownPlayer = infoLines.filter((l) => /^\{ const fx = createVfx/.test(l)).length;
    assert.ok(expected >= ex.plays.length + infoLines.length - ownPlayer + docPlays.length + 3, 'the chains and the kept plays are counted');
    assert.equal(mod.active, expected, 'every play started');
    assert.equal(mod.endlessActive, endless.filter((l) => l.startsWith('fx.play(')).length, 'every play of the made-styles example started');
    const check = await typecheck(game);
    assert.equal(check.code, 0, check.stdout);
  });
});

describe('llms.txt', () => {
  test('every command it shows runs as written, with the published copy of the tool', async () => {
    const text = readFileSync(join(registryDir, 'llms-full.txt'), 'utf8');
    const commands = text.split('\n').filter((l) => l.startsWith('node vfx.mjs '));
    assert.ok(commands.length >= 4);
    const game = temp('llms');
    for (const line of commands) {
      const args = line.slice('node vfx.mjs '.length).split(/\s+/);
      const r = await run([...args, '--from', base], game, join(registryDir, 'vfx.mjs'));
      assert.equal(r.code, 0, `${line}\n${r.stderr}`);
    }
    assert.ok(existsSync(join(game, 'vfx', 'vfx.lock.json')));
  });

  test("each host section's install command installs every file its example imports", async () => {
    const text = readFileSync(join(registryDir, 'llms-full.txt'), 'utf8');
    const index = JSON.parse(readFileSync(join(registryDir, 'index.json'), 'utf8'));
    for (const host of index.hosts) {
      const section = text.split(`### --host ${host} `)[1].split('\n### ')[0].split('\n## ')[0];
      const install = /Install: `node vfx\.mjs add <effect ids> (.*)`/.exec(section);
      assert.ok(install, `${host}: the section has an install line`);
      const game = temp(`host-${host}`);
      const r = await run(['add', 'pickup.coin', ...install[1].split(/\s+/).map((a) => (a === '.' ? game : a)), '--from', base], game);
      assert.equal(r.code, 0, `${host}: ${install[1]}\n${r.stderr}`);
      const files = new Set(tree(join(game, 'vfx')));
      for (const m of section.matchAll(/from '(?:\.\.?\/)+vfx\/([^']+)'/g)) assert.ok(files.has(m[1]), `${host}: the example imports ./vfx/${m[1]}, which "${install[1]}" does not install`);
    }
  });
});

describe('the effects index in a game', () => {
  test('lists effects in the same order as the repository', () => {
    const files = effectFiles();
    assert.deepEqual(installedIndexSource(files).split('\n').slice(1), effectIndexSource(files).split('\n').slice(1));
  });
});

describe('plain JavaScript: add --js', () => {
  const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
  const TS_NEXT = "Next: import { EFFECTS } from './vfx/effects/index.ts' and pass it to your host; node vfx.mjs info <id> prints a snippet.";
  const JS_NEXT = "Next: import { EFFECTS } from './vfx/effects/index.js' and pass it to your host; node vfx.mjs info <id> prints a snippet.";
  let game;
  let plainIndex;
  let plainLlms;

  /** The published registry, served without its js/ folder, or with a change made to a copy of it. */
  async function withCopy(change, fn, keepPlain = true) {
    const copy = join(temp('plain-copy'), 'registry');
    const mirror = join(registryDir, 'js');
    cpSync(registryDir, copy, { recursive: true, filter: (from) => keepPlain || !(from === mirror || from.startsWith(mirror + sep)) });
    change(copy);
    serveRoot = copy;
    try {
      await fn(copy);
    } finally {
      serveRoot = registryDir;
    }
  }

  before(async () => {
    // node tools/registry.mjs --out <dir> --js writes the mirror beside the registry it has just published; so does
    // this. Only a registry published that way has the "No build step" section in its llms.txt.
    writePlain(registryDir);
    plainLlms = (await buildRegistry({ js: true })).outputs.get('registry/llms-full.txt');
    plainIndex = readJson(join(registryDir, 'js', 'index.json'));
    game = temp('js');
  });

  test('add --js installs JavaScript files, an index.js and a lock that says so; verify needs no flag', async () => {
    const r = await run(['add', 'explosion.blast', 'pickup.coin', '--to', game, '--host', 'canvas', '--theme', 'neon', '--events', '--js', '--from', base]);
    assert.equal(r.code, 0, r.stderr);
    assert.equal(r.stdout.trimEnd().split('\n').pop(), JS_NEXT);
    assert.match(r.stdout, /plain JavaScript modules: a page loads them with <script type="module"> and no build step, served over http/);
    const files = tree(join(game, 'vfx'));
    for (const f of ['effects/explosion/blast.js', 'effects/pickup/coin.js', 'hosts/canvas.js', 'render/gl2/renderer.js', 'themes/neon.js', 'events/bindings.js', 'core/player.js', 'effects/index.js', 'vfx.lock.json']) {
      assert.ok(files.includes(f), `installed ${f}`);
    }
    assert.deepEqual(files.filter((f) => !f.endsWith('.js') && f !== 'vfx.lock.json'), [], 'nothing but JavaScript and the lock');
    const lockText = readFileSync(join(game, 'vfx', 'vfx.lock.json'), 'utf8');
    const lock = JSON.parse(lockText);
    assert.deepEqual(Object.keys(lock), ['format', 'language', 'registry', 'sets', 'effects', 'files']);
    assert.equal(lock.language, 'js');
    // The lock names the mirror, so update reads JavaScript again.
    assert.deepEqual(lock.registry, { name: 'openvfx', version: plainIndex.version, revision: plainIndex.revision, source: `${base}js/` });
    assert.deepEqual(Object.keys(lock.files).sort(), files.filter((f) => f !== 'vfx.lock.json'));
    for (const [path, f] of Object.entries(lock.files)) assert.equal(sha256(readFileSync(join(game, 'vfx', path))), f.sha256, path);
    assert.deepEqual(lock.files['effects/index.js'].generated, true);
    const index = readFileSync(join(game, 'vfx', 'effects', 'index.js'), 'utf8');
    assert.equal(index, [
      '// Generated by vfx.mjs from the effects in vfx.lock.json. Do not edit; run node vfx.mjs add <id> to add one.',
      "import e0 from './explosion/blast.js';",
      "import e1 from './pickup/coin.js';",
      '',
      'export const EFFECTS = [e0, e1];',
      '',
    ].join('\n'));
    assert.equal(index, installedIndexSource(['effects/explosion/blast.js', 'effects/pickup/coin.js'], true));
    const verified = await run(['verify', '--to', game]);
    assert.equal(verified.code, 0, verified.stdout);
    assert.match(verified.stdout, new RegExp(`^OK: all ${files.length - 1} files`));
    const listed = await run(['list', '--to', game]);
    assert.match(listed.stdout, /revision [0-9a-f]{16}, plain JavaScript\n/);
  });

  test('plain node imports the installed tree and plays an effect: type stripping off, no TypeScript, no package.json', async () => {
    assert.deepEqual(readdirSync(game).sort(), ['vfx'], 'the game folder holds the install and nothing else');
    writeFileSync(join(game, 'play.mjs'), [
      "import { createVfx } from './vfx/core/player.js';",
      "import { mountCanvas } from './vfx/hosts/canvas.js';",
      "import { neon } from './vfx/themes/neon.js';",
      "import { BINDINGS } from './vfx/events/bindings.js';",
      "import { EFFECTS } from './vfx/effects/index.js';",
      'const sounds = [];',
      'const warnings = [];',
      'const fx = createVfx({ theme: neon, effects: EFFECTS, events: BINDINGS, yDown: true, unit: 48, on: { sound: (e) => sounds.push(e.name), warn: (m) => warnings.push(m) } });',
      "fx.cue('explode.small', { x: 100, y: 100 });",
      "fx.play('pickup.coin', { x: 50, y: 50 });",
      'fx.update(1 / 60);',
      'const frame = fx.frame();',
      'console.log(JSON.stringify({ ids: EFFECTS.map((e) => e.id), host: typeof mountCanvas, items: frame.items.length, marks: frame.markCount, sounds, warnings }));',
      '',
    ].join('\n'));
    const r = await new Promise((done) => {
      execFile(process.execPath, ['--no-experimental-strip-types', 'play.mjs'], { cwd: game, encoding: 'utf8', timeout: 60_000 }, (error, stdout, stderr) => done({ code: error ? 1 : 0, stdout, stderr }));
    });
    assert.equal(r.code, 0, r.stderr);
    const seen = JSON.parse(r.stdout);
    assert.deepEqual(seen.ids, ['explosion.blast', 'pickup.coin']);
    assert.equal(seen.host, 'function');
    assert.ok(seen.items > 0, 'the frame holds something to draw');
    assert.ok(seen.sounds.includes('explosion'), `sounds: ${seen.sounds}`);
    assert.deepEqual(seen.warnings, []);
    rmSync(join(game, 'play.mjs'));
  });

  test('a later add keeps JavaScript with no flag, from the TypeScript registry address; update does too', async () => {
    const r = await run(['add', 'impact.hit-spark', '--to', game, '--from', base, '--json']);
    assert.equal(r.code, 0, r.stderr);
    const out = JSON.parse(r.stdout);
    assert.equal(out.language, 'js');
    assert.deepEqual(out.effects, ['explosion.blast', 'impact.hit-spark', 'pickup.coin']);
    const files = tree(join(game, 'vfx'));
    assert.ok(files.includes('effects/impact/hit-spark.js'));
    assert.deepEqual(files.filter((f) => f.endsWith('.ts')), []);
    assert.match(readFileSync(join(game, 'vfx', 'effects', 'index.js'), 'utf8'), /import e1 from '\.\/impact\/hit-spark\.js';\n[\s\S]*export const EFFECTS = \[e0, e1, e2\];\n$/);
    assert.equal(readJson(join(game, 'vfx', 'vfx.lock.json')).language, 'js');
    const { EFFECTS } = await import(pathToFileURL(join(game, 'vfx/effects/index.js')).href);
    for (const def of EFFECTS) {
      assert.deepEqual(def.roles, readJson(join(registryDir, 'js/effects', `${def.id}.json`)).roles);
      assert.equal(def, (await import(pathToFileURL(join(game, `vfx/effects/${def.id.replace('.', '/')}.js`)).href)).default);
    }
    const lock = readFileSync(join(game, 'vfx', 'vfx.lock.json'));
    const updated = await run(['update', '--to', game, '--json']);
    assert.equal(updated.code, 0, updated.stderr);
    assert.equal(JSON.parse(updated.stdout).written, 0);
    assert.deepEqual(readFileSync(join(game, 'vfx', 'vfx.lock.json')), lock);
    assert.equal((await run(['verify', '--to', game])).code, 0);
  });

  test('a TypeScript install is never mixed with JavaScript: the refusal says what to do, and nothing is written', async () => {
    const other = temp('js-mixed');
    assert.equal((await run(['add', 'pickup.coin', '--to', other, '--from', base])).code, 0);
    const before_ = tree(join(other, 'vfx'));
    const lock = readFileSync(join(other, 'vfx', 'vfx.lock.json'));
    const flag = await run(['add', 'heal.aura', '--to', other, '--js', '--from', base]);
    assert.equal(flag.code, 2);
    assert.match(flag.stderr, /holds TypeScript files and --js asks for JavaScript: one vfx folder holds one of the two\. To add to it, run the command again without --js\. To change it to JavaScript, delete .* and add its effects again with --js\./);
    assert.ok(!flag.stderr.includes('    at '), 'no stack trace');
    // The mirror's own address, with no flag, is the same request.
    const address = await run(['add', 'heal.aura', '--to', other, '--from', `${base}js/`]);
    assert.equal(address.code, 2);
    assert.match(address.stderr, /holds TypeScript files and .* is a plain JavaScript registry: one vfx folder holds one of the two\. Give the TypeScript registry with --from, or delete .* and add its effects again with --js\./);
    assert.deepEqual(tree(join(other, 'vfx')), before_);
    assert.deepEqual(readFileSync(join(other, 'vfx', 'vfx.lock.json')), lock);
    // Without the flag the folder still takes TypeScript, as before.
    const more = await run(['add', 'heal.aura', '--to', other, '--from', base]);
    assert.equal(more.code, 0, more.stderr);
    assert.deepEqual(tree(join(other, 'vfx')).filter((f) => f.endsWith('.js')), []);
  });

  test('from a folder: a published registry with --js, and its js/ folder named directly', async () => {
    for (const args of [['--js', '--from', registryDir], ['--from', join(registryDir, 'js')]]) {
      const dir = temp('js-folder');
      const r = await run(['add', 'pickup.coin', '--to', dir, ...args]);
      assert.equal(r.code, 0, `${args.join(' ')}\n${r.stderr}`);
      const lock = readJson(join(dir, 'vfx', 'vfx.lock.json'));
      assert.equal(lock.language, 'js');
      assert.deepEqual(lock.registry, { name: 'openvfx', version: plainIndex.version, revision: plainIndex.revision, source: 'local folder' });
      assert.deepEqual(tree(join(dir, 'vfx')).filter((f) => !f.endsWith('.js') && f !== 'vfx.lock.json'), []);
      assert.equal((await run(['verify', '--to', dir])).code, 0);
    }
  });

  test('a registry published without the mirror says so, from a folder and over HTTP, and nothing is written', async () => {
    await withCopy(() => {}, async (copy) => {
      for (const [from, why] of [[copy, /has no plain JavaScript files \(no js\/index\.json\)\. Use a registry that publishes them, or install the TypeScript files instead: no --js, in a folder that holds no JavaScript install\./], [base, /has no plain JavaScript files \(.*js\/index\.json answered HTTP 404\)\. Use a registry that publishes them, or install the TypeScript files instead: no --js, in a folder that holds no JavaScript install\./]]) {
        const dir = temp('js-none');
        const r = await run(['add', 'pickup.coin', '--to', dir, '--js', '--from', from]);
        assert.equal(r.code, 1, r.stdout);
        assert.match(r.stderr, why);
        assert.deepEqual(tree(dir), []);
        // The TypeScript install from the same registry is untouched by all this.
        assert.equal((await run(['add', 'pickup.coin', '--to', dir, '--from', from])).code, 0);
      }
    }, false);
  });

  test('from a checkout whose mirror is missing or stale, the tool names node tools/plain.mjs', async () => {
    // A checkout: registry/ beside the source files, as tools/registry.mjs leaves it, with no registry/js/ yet.
    const checkout = temp('js-checkout');
    cpSync(join(registryDir, 'files'), checkout, { recursive: true });
    mkdirSync(join(checkout, 'registry'));
    for (const f of ['index.json', 'runtime.json', 'effects']) cpSync(join(registryDir, f), join(checkout, 'registry', f), { recursive: true });
    const refused = async (why) => {
      const dir = temp('js-stale');
      const r = await run(['add', 'pickup.coin', '--to', dir, '--js', '--from', checkout]);
      assert.equal(r.code, 1, r.stdout);
      assert.match(r.stderr, why);
      assert.ok(!r.stderr.includes('    at '), 'no stack trace');
      assert.deepEqual(tree(dir), []);
    };
    await refused(/^This checkout has no plain JavaScript files yet: run node tools\/plain\.mjs in .*, then run this command again\.$/m);

    writePlain(join(checkout, 'registry'));
    const dir = temp('js-fresh');
    const fresh = await run(['add', 'pickup.coin', '--to', dir, '--js', '--from', checkout]);
    assert.equal(fresh.code, 0, fresh.stderr);
    assert.ok(tree(join(dir, 'vfx')).includes('shapes/basic.js'));
    // The same bytes as from the published registry: the mirror does not depend on where the registry sits.
    assert.equal(readJson(join(dir, 'vfx', 'vfx.lock.json')).registry.revision, plainIndex.revision);

    // The registry was generated again and the mirror was not.
    const indexPath = join(checkout, 'registry', 'index.json');
    const indexText = readFileSync(indexPath, 'utf8');
    writeFileSync(indexPath, JSON.stringify({ ...JSON.parse(indexText), revision: '0123456789abcdef' }));
    await refused(/^This checkout's plain JavaScript files were made from an older registry: run node tools\/plain\.mjs in .*, then run this command again\.$/m);
    writeFileSync(indexPath, indexText);

    // A file changed after both were generated.
    const file = join(checkout, 'shapes', 'basic.ts');
    writeFileSync(file, `${readFileSync(file, 'utf8')}// changed after the mirror was made\n`);
    await refused(/shapes\/basic\.js was made from an older shapes\/basic\.ts: nothing was written\. This checkout's plain JavaScript files are older than its TypeScript files: run node tools\/registry\.mjs and then node tools\/plain\.mjs in /);
  });

  test('a mirror may not supply effects/index.js, the file the tool writes itself', async () => {
    await withCopy((copy) => {
      const dir = join(copy, 'js');
      const runtime = readJson(join(dir, 'runtime.json'));
      runtime.sets.core.files.push({ path: 'effects/index.js', sha256: sha256('x'), bytes: 1 });
      const text = `${JSON.stringify(runtime, null, 2)}\n`;
      writeFileSync(join(dir, 'runtime.json'), text);
      const index = readJson(join(dir, 'index.json'));
      index.runtime.sha256 = sha256(text);
      writeFileSync(join(dir, 'index.json'), JSON.stringify(index));
    }, async () => {
      const dir = temp('js-refuse');
      const r = await run(['add', 'pickup.coin', '--to', dir, '--js', '--from', base]);
      assert.equal(r.code, 1, r.stdout);
      assert.match(r.stderr, /Refused: the registry may not supply effects\/index\.js/);
      assert.deepEqual(tree(dir), []);
    });
  });

  test('info names .js files with --js or inside a JavaScript install, and .ts files otherwise', async () => {
    const lines = (text) => text.split('\n').filter((l) => /^Files: |^Install: |mixThemes, from /.test(l)).map((l) => l.replace(/ \(plus the shared runtime.*$/, '').replace(/ like the others here.*$/, '').trim());
    const js = [
      'In a style between two (mixThemes, from ./vfx/core/mix.js',
      'Files: effects/explosion/blast.js, shapes/basic.js, shapes/warp.js',
      'Install: node vfx.mjs add explosion.blast --to . --js',
    ];
    const flagged = await run(['info', 'explosion.blast', '--js', '--from', base]);
    assert.equal(flagged.code, 0, flagged.stderr);
    assert.deepEqual(lines(flagged.stdout), js);
    const inside = await run(['info', 'explosion.blast', '--from', base], game);
    assert.equal(inside.code, 0, inside.stderr);
    assert.deepEqual(lines(inside.stdout), js);
    const asJson = JSON.parse((await run(['info', 'explosion.blast', '--js', '--json', '--from', base])).stdout);
    assert.deepEqual(asJson.files.map((f) => f.path), ['effects/explosion/blast.js', 'shapes/basic.js', 'shapes/warp.js']);
    const plain = await run(['info', 'explosion.blast', '--from', base], temp('js-info'));
    assert.deepEqual(lines(plain.stdout), [
      'In a style between two (mixThemes, from ./vfx/core/mix.ts',
      'Files: effects/explosion/blast.ts, shapes/basic.ts, shapes/warp.ts',
      'Install: node vfx.mjs add explosion.blast --to .',
    ]);
    assert.match((await run(['help'])).stdout, /\[--js\] \[--force\][\s\S]*--js installs plain JavaScript in place of TypeScript/);
  });

  test('without --js a TypeScript install is written byte for byte as before: the lock, the index and the last line', async () => {
    const dir = temp('js-none-asked');
    const r = await run(['add', 'explosion.blast', 'pickup.coin', '--to', dir, '--host', 'canvas', '--theme', 'neon', '--events', '--from', base]);
    assert.equal(r.code, 0, r.stderr);
    assert.equal(r.stdout.trimEnd().split('\n').pop(), TS_NEXT);
    assert.ok(!r.stdout.includes('JavaScript'));
    // Derive the complete TypeScript lock independently from registry data, including the subset role module.
    const index = readJson(join(registryDir, 'index.json'));
    const runtime = readJson(join(registryDir, 'runtime.json'));
    const sets = new Set();
    const need = (name) => {
      if (sets.has(name)) return;
      sets.add(name);
      runtime.sets[name].requires.forEach(need);
    };
    ['core', 'host:canvas', 'theme:neon', 'events'].forEach(need);
    const files = {};
    for (const name of sets) for (const f of runtime.sets[name].files) files[f.path] = { sha256: f.sha256, bytes: f.bytes };
    const effects = {};
    for (const id of ['explosion.blast', 'pickup.coin']) {
      const record = readJson(join(registryDir, 'effects', `${id}.json`));
      for (const f of record.files) files[f.path] = { sha256: f.sha256, bytes: f.bytes };
      effects[id] = { hash: record.hash, title: record.title, files: record.files.map((f) => f.path), roles: record.roles };
      assert.deepEqual(readFileSync(join(dir, 'vfx', `effects/${id.replace('.', '/')}.ts`)), readFileSync(join(ROOT, `effects/${id.replace('.', '/')}.ts`)));
    }
    const maps = Object.fromEntries(Object.entries(effects).map(([id, entry]) => [id, entry.roles]));
    const data = `export const roleData: Readonly<Record<string, import('./types.ts').EffectDef['roles']>> = ${JSON.stringify(maps)};\n`;
    assert.equal(readFileSync(join(dir, 'vfx/core/role-data.ts'), 'utf8'), data);
    files['core/role-data.ts'] = { sha256: sha256(data), bytes: Buffer.byteLength(data), generated: true };
    for (const [id, roles] of Object.entries(maps)) {
      const def = (await import(pathToFileURL(join(dir, `vfx/effects/${id.replace('.', '/')}.ts`)).href)).default;
      assert.deepEqual(def.roles, roles);
      assert.equal((await import(pathToFileURL(join(dir, 'vfx/effects/index.ts')).href)).EFFECTS.find((e) => e.id === id), def);
    }
    const indexText = [
      '// Generated by vfx.mjs from the effects in vfx.lock.json. Do not edit; run node vfx.mjs add <id> to add one.',
      "import type { EffectDef } from '../core/types.ts';",
      "import e0 from './explosion/blast.ts';",
      "import e1 from './pickup/coin.ts';",
      '',
      'export const EFFECTS: readonly EffectDef[] = [e0, e1];',
      '',
    ].join('\n');
    files['effects/index.ts'] = { sha256: sha256(indexText), bytes: Buffer.byteLength(indexText), generated: true };
    const expected = {
      format: 1,
      registry: { name: 'openvfx', version: index.version, revision: index.revision, source: base },
      sets: [...sets].sort(),
      effects,
      files: Object.fromEntries(Object.keys(files).sort().map((k) => [k, files[k]])),
    };
    assert.equal(readFileSync(join(dir, 'vfx', 'vfx.lock.json'), 'utf8'), `${JSON.stringify(expected, null, 2)}\n`);
    assert.equal(readFileSync(join(dir, 'vfx', 'effects', 'index.ts'), 'utf8'), indexText);
    assert.deepEqual(tree(join(dir, 'vfx')), [...Object.keys(expected.files), 'vfx.lock.json'].sort());
    for (const [path, f] of Object.entries(expected.files)) assert.equal(sha256(readFileSync(join(dir, 'vfx', path))), f.sha256, path);
  });

  /** The "No build step" section of llms.txt: its install command without `node vfx.mjs`, and its example. */
  function noBuildSection() {
    assert.ok(!readFileSync(join(registryDir, 'llms-full.txt'), 'utf8').includes('No build step'), 'a registry published without --js does not offer JavaScript');
    const section = plainLlms.split('\n## No build step\n')[1]?.split('\n## ')[0];
    assert.ok(section, 'the llms.txt of a registry published with --js has a "No build step" section');
    const install = /^Install: `node vfx\.mjs (add .* --js)`$/m.exec(section);
    const example = /```js\n([\s\S]*?)\n```/.exec(section);
    assert.ok(install && example, 'the section has an install line and a js example');
    return { command: install[1].split(/\s+/), example: example[1] };
  }

  test('llms.txt, No build step: the command runs as written, and plain node runs the import lines of the example', async () => {
    const { command, example } = noBuildSection();
    assert.equal(example.split('\n').length, 5, 'the example is five lines');
    const dir = temp('js-llms');
    const r = await run([...command, '--from', base], dir, join(registryDir, 'vfx.mjs'));
    assert.equal(r.code, 0, `${command.join(' ')}\n${r.stderr}`);
    const files = new Set(tree(join(dir, 'vfx')));
    const imported = [...example.matchAll(/from '\.\/vfx\/([^']+)'/g)].map((m) => m[1]);
    assert.ok(imported.length >= 3);
    for (const file of imported) assert.ok(files.has(file), `the example imports ./vfx/${file}, which the command does not install`);
    // Node has no page and no WebGL2, so here it runs the import lines exactly as printed and looks at what they give.
    // The whole example runs in a browser in the next test.
    const imports = example.split('\n').filter((line) => line.startsWith('import '));
    const names = imports.flatMap((line) => /\{([^}]*)\}/.exec(line)[1].split(',').map((n) => n.trim()));
    writeFileSync(join(dir, 'imports.mjs'), [...imports, `console.log(JSON.stringify({ ${names.map((n) => `${n}: typeof ${n}`).join(', ')}, ids: EFFECTS.map((e) => e.id), theme: neon.id }));`, ''].join('\n'));
    const ran = await new Promise((done) => {
      execFile(process.execPath, ['--no-experimental-strip-types', 'imports.mjs'], { cwd: dir, encoding: 'utf8', timeout: 60_000 }, (error, stdout, stderr) => done({ code: error ? 1 : 0, stdout, stderr }));
    });
    assert.equal(ran.code, 0, ran.stderr);
    assert.deepEqual(JSON.parse(ran.stdout), { mountCanvas: 'function', neon: 'object', EFFECTS: 'object', ids: ['explosion.blast'], theme: 'neon' });
    for (const call of example.matchAll(/\b(mountCanvas|host\.start|host\.vfx\.play)\(/g)) assert.ok(call[1]);
  });

  test('llms.txt, No build step: the example runs as written in a page served over http, with no build step, and draws', { timeout: 180_000 }, async (t) => {
    const status = await browserStatus();
    if (!status.ok) {
      t.skip(status.reason);
      return;
    }
    const { command, example } = noBuildSection();
    const dir = temp('js-page');
    const r = await run([...command, '--from', base], dir, join(registryDir, 'vfx.mjs'));
    assert.equal(r.code, 0, r.stderr);
    // The whole game: one page, one module script holding the example exactly as printed, and the installed vfx/ folder.
    writeFileSync(join(dir, 'game.js'), `${example}\n`);
    writeFileSync(join(dir, 'index.html'), '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><body style="margin:0;background:#000"><canvas width="640" height="360" style="display:block;width:640px;height:360px"></canvas><script type="module" src="./game.js"></script></body>\n');
    const asked = [];
    const missing = [];
    const site = createServer((req, res) => {
      const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '');
      const full = resolve(dir, rel);
      asked.push(rel);
      if (!full.startsWith(dir + sep) || !existsSync(full)) {
        missing.push(rel);
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { 'content-type': full.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8' });
      res.end(readFileSync(full));
    });
    await new Promise((done) => site.listen(0, '127.0.0.1', done));
    const { openPage } = await import('./lib/browser.mjs');
    const view = await openPage({ software: true, width: 640, height: 360 });
    try {
      await view.page.goto(`http://127.0.0.1:${site.address().port}/index.html`);
      // The effect is drawn when the canvas holds lit pixels: copied to a 2D canvas, so no WebGL state is touched.
      const lit = await view.page.waitForFunction(() => {
        const canvas = document.querySelector('canvas');
        const copy = document.createElement('canvas');
        copy.width = canvas.width;
        copy.height = canvas.height;
        const ctx = copy.getContext('2d');
        ctx.drawImage(canvas, 0, 0);
        const data = ctx.getImageData(0, 0, copy.width, copy.height).data;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 90) count += 1;
        return count > 400 ? count : 0;
      }, null, { timeout: 30_000, polling: 50 }).then((handle) => handle.jsonValue(), (error) => `nothing was drawn: ${error.message}`);
      assert.deepEqual(missing, [], 'every file the page asked for was there');
      assert.deepEqual(view.problems, []);
      assert.equal(typeof lit, 'number', String(lit));
      assert.ok(asked.includes('vfx/core/player.js') && asked.includes('vfx/effects/explosion/blast.js'), 'the page loaded the installed modules one by one');
      assert.deepEqual(asked.filter((rel) => rel.endsWith('.ts')), []);
    } finally {
      await view.close();
      await new Promise((done) => site.close(done));
    }
  });
});

describe('llms.txt, the short page: get an effect by keywords', () => {
  /** The short page's blocks of one language, in order. */
  const blocks = (lang) => [...readFileSync(join(registryDir, 'llms.txt'), 'utf8').matchAll(new RegExp(`\`\`\`${lang}\\n([\\s\\S]*?)\\n\`\`\``, 'g'))].map((m) => m[1]);

  test('it stays short, keywords come first, and it points to the full reference', () => {
    const text = readFileSync(join(registryDir, 'llms.txt'), 'utf8');
    assert.ok(Buffer.byteLength(text) < 40_000, `${Buffer.byteLength(text)} bytes`);
    assert.ok(text.split('\n').length < 250, `${text.split('\n').length} lines`);
    assert.equal(text.split('\n## ')[1]?.split('\n')[0], 'Get an effect by keywords');
    assert.match(text, /https:\/\/openvfx\.ai\/registry\/llms-full\.txt/);
    assert.ok(existsSync(join(registryDir, 'llms-full.txt')));
    assert.ok(existsSync(join(registryDir, 'k', 'v1', 'manifest.json')), 'the published registry carries its keyword index');
  });

  test('the command lines run as written, find prints the line that plays its answer, and plain node runs the game', async () => {
    const [sh] = blocks('sh');
    const commands = sh.split('\n').filter((l) => l.startsWith('node vfx.mjs '));
    assert.equal(commands.length, 2);
    const game = temp('short-node');
    const outputs = [];
    for (const line of commands) {
      const args = line.slice('node vfx.mjs '.length).match(/"[^"]*"|\S+/g).map((a) => a.replace(/^"|"$/g, ''));
      const r = await run([...args, '--from', base], game, join(registryDir, 'vfx.mjs'));
      assert.equal(r.code, 0, `${line}\n${r.stderr}`);
      outputs.push(r.stdout);
    }
    const id = /add (\S+)/.exec(commands[1])[1];
    assert.match(outputs[0], new RegExp(`fx\\.play\\('${id.replace('.', '\\.')}'`), 'find --code plays the effect the page installs');
    assert.match(outputs[0], /p \d\.\d\d q \d\.\d\d/);
    const [js] = blocks('js');
    writeFileSync(join(game, 'game.mjs'), `${js}\n`);
    const ran = await run([], game, join(game, 'game.mjs'));
    assert.equal(ran.code, 0, ran.stderr);
    assert.ok(Number(/drawn (\d+)/.exec(ran.stdout)?.[1]) > 0, ran.stdout);
  });

  test('the bundler example, installed and bundled as the page says, draws in a page', { timeout: 180_000 }, async (t) => {
    const status = await browserStatus();
    if (!status.ok) {
      t.skip(status.reason);
      return;
    }
    const text = readFileSync(join(registryDir, 'llms.txt'), 'utf8');
    const install = /\(`node vfx\.mjs (add [^`]*--host canvas[^`]*)`\)/.exec(text)?.[1];
    assert.ok(install, 'the bundler paragraph names its install command');
    const dir = temp('short-bundle');
    const r = await run([...install.split(/\s+/), '--from', base], dir, join(registryDir, 'vfx.mjs'));
    assert.equal(r.code, 0, r.stderr);
    const [ts] = blocks('ts');
    writeFileSync(join(dir, 'game.ts'), `${ts}\n`);
    const bundle = await build({ entryPoints: [join(dir, 'game.ts')], bundle: true, write: false, format: 'iife', logLevel: 'silent' });
    const { openPage } = await import('./lib/browser.mjs');
    const view = await openPage({ software: true, width: 640, height: 360 });
    try {
      await view.page.setContent('<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><canvas width="640" height="360" style="display:block;width:640px;height:360px"></canvas></body>');
      await view.page.addScriptTag({ content: bundle.outputFiles[0].text });
      const lit = await view.page.waitForFunction(() => {
        const canvas = document.querySelector('canvas');
        const copy = document.createElement('canvas');
        copy.width = canvas.width;
        copy.height = canvas.height;
        const ctx = copy.getContext('2d');
        ctx.drawImage(canvas, 0, 0);
        const data = ctx.getImageData(0, 0, copy.width, copy.height).data;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 90) count += 1;
        return count > 100 ? count : 0;
      }, null, { timeout: 30_000, polling: 50 }).then((handle) => handle.jsonValue(), (error) => `nothing was drawn: ${error.message}`);
      assert.deepEqual(view.problems, []);
      assert.equal(typeof lit, 'number', String(lit));
    } finally {
      await view.close();
    }
  });
});
