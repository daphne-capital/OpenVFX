// Tests for tools/vfx.mjs, the fetch tool. Installs come from a static registry served over a local HTTP server
// started here and from the checkout itself; nothing reaches the public site. Every temp folder is removed.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { before, describe, test } from 'node:test';
import { build } from 'esbuild';
import { ROOT, effectFiles, effectIndexSource } from './lib/effects.mjs';
import { writePlain } from './lib/plain.mjs';
import { browserStatus } from './lib/test-kit.mjs';
import { buildRegistry, sha256 } from './lib/registry.mjs';
import { base, bundleConsumer, registryDir, run, runHere, temp, typecheck, useRegistry } from './lib/vfx-suites.mjs';
import { staleFiles } from './registry.mjs';
import { effectIndexSource as installedIndexSource } from './vfx.mjs';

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
/** What the server serves: the published registry, or a doctored copy for one test. */
let serveRoot;
useRegistry(() => serveRoot);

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
