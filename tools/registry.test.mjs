// Tests for tools/registry.mjs: the output is deterministic, --verify finds stale files, the runtime sets are
// import-complete, and the import walker agrees with what esbuild actually bundles.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, before, describe, test } from 'node:test';
import { build } from 'esbuild';
import { VOLUME_SHEETS } from '../core/volume.ts';
import { shipped } from './lib/simbake-presets.mjs';
import { ROOT, effectFiles } from './lib/effects.mjs';
import { OPTION_GROUPS, buildRegistry, contentHash, expandSets, fileInfo, importsOf, interfaceMembers, optionRanges, partsOf, runtimeSets, sha256, verifiedOf, walk } from './lib/registry.mjs';
import { checkFit } from './lib/fit.mjs';
import { reportVerification, staleFiles } from './registry.mjs';

const temps = [];
const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'openvfx-registry-'));
  temps.push(dir);
  return dir;
};
after(() => {
  for (const dir of temps) rmSync(dir, { recursive: true, force: true });
});

const writeTree = (root, outputs) => {
  for (const [path, text] of outputs) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
};

let built;
before(async () => {
  built = await buildRegistry();
});

describe('generated files', () => {
  test('cinematic installs by name without changing the closed search and benchmark theme sets', () => {
    assert.ok(built.runtime['theme:cinematic'].files.some(f => f.path === 'themes/cinematic.ts'));
    assert.ok(built.runtime['host:canvas'].files.some(f => f.path === 'hosts/lib/theme-sheets.ts'));
    assert.ok(built.runtime['host:three'].files.some(f => f.path === 'hosts/lib/theme-sheets.ts'));
    assert.deepEqual(built.index.themes, ['neon', 'pixel', 'toon']);
  });
  test('one install locks the directional sheet, density sequence and field path from the same registry', async () => {
    const { main } = await import('./vfx.mjs');
    const { decodeVolume } = await import('../render/three/volume-cache.ts');
    const index = JSON.parse(built.outputs.get('registry/index.json'));
    assert.deepEqual(index.volumes, VOLUME_SHEETS.map(name => fileInfo(`sheets/volumes/${name}.json`)));
    for (const { path } of index.volumes) {
      const { frames, pixels } = await decodeVolume(JSON.parse(readFileSync(join(ROOT, path), 'utf8')));
      const preset = path.split('/').pop().slice(0, -5);
      assert.equal(frames, preset === 'rolling-smoke' ? 24 : shipped[preset]);
      assert.ok(pixels.some(value => value > 0));
    }
    const root = temp();
    const runtime = JSON.stringify({ sets: { core: { files: [] } } });
    const { sheets, volumes, fieldPaths } = index;
    const fixture = { name: 'openvfx', format: 1, runtime: { sha256: sha256(runtime) }, effects: [], sheets, volumes, fieldPaths };
    const assets = ['sheets/rolling-smoke.json', 'sheets/rolling-smoke.png', 'sheets/rolling-smoke.six.png',
      'sheets/volumes/plume.json', 'paths/fountain.json', 'paths/fountain.bin'];
    writeTree(root, [['index.json', JSON.stringify(fixture)], ['runtime.json', runtime],
      ...assets.map(path => [`files/${path}`, readFileSync(join(ROOT, path))])]);
    assert.equal(await main(['add', '--from', root, '--to', root, '--sheet', 'rolling-smoke', '--sixway',
      '--volume', 'plume', '--path', 'fountain'], () => {}), 0);
    const lock = JSON.parse(readFileSync(join(root, 'vfx/vfx.lock.json'), 'utf8'));
    for (const path of assets) assert.equal(lock.files[path].sha256, fileInfo(path).sha256);
    assert.equal(await main(['verify', '--to', root], () => {}), 0);
  });

  test('are byte-identical on a second build', async () => {
    const again = await buildRegistry();
    assert.deepEqual([...again.outputs.keys()], [...built.outputs.keys()]);
    for (const [path, text] of built.outputs) assert.equal(again.outputs.get(path), text, `${path} changed between two builds`);
  });

  test('use \\n line ends and hold no absolute local paths', () => {
    for (const [path, text] of built.outputs) {
      assert.ok(!text.includes('\r'), `${path} has a carriage return`);
      assert.ok(!/(?<![A-Za-z])[A-Za-z]:[\\/]|\\\\|\/Users\/|\/home\//.test(text), `${path} holds what looks like a local path`);
      assert.ok(!text.includes(ROOT), `${path} holds the repository's own path`);
    }
  });

  test('the index matches the files on disk and the effect records', () => {
    const index = JSON.parse(built.outputs.get('registry/index.json'));
    assert.equal(index.effects.length, effectFiles().length);
    assert.equal(index.runtime.sha256, sha256(built.outputs.get('registry/runtime.json')));
    for (const entry of index.effects) {
      const record = JSON.parse(built.outputs.get(`registry/effects/${entry.id}.json`));
      assert.ok(entry.files.includes(`effects/${entry.id.replace('.', '/')}.ts`), `${entry.id} lists its own file`);
      assert.deepEqual(record.files.map((f) => f.path), entry.files);
      for (const f of record.files) assert.deepEqual(f, fileInfo(f.path));
      const file = record.files.find((f) => f.path === `effects/${entry.id.replace('.', '/')}.ts`);
      assert.equal(file.sha256, sha256(readFileSync(join(ROOT, file.path))), `${entry.id}: no source rewriting`);
      assert.equal(contentHash(record.files), entry.hash);
      assert.deepEqual(entry.roles, record.roles, `${entry.id}: the part map is also in the compact index`);
      assert.deepEqual(entry.undecided, record.undecided);
      for (const name of entry.undecided ?? []) assert.equal(entry.roles[name], 'physical');
      assert.equal(typeof entry.verified, 'boolean');
    }
  });

  test('llms.txt names every effect, host and answered event', () => {
    const text = built.outputs.get('registry/llms-full.txt');
    const index = JSON.parse(built.outputs.get('registry/index.json'));
    for (const e of index.effects) assert.ok(text.includes(`\`${e.id}\`:`), `llms.txt lists ${e.id}`);
    for (const h of index.hosts) assert.ok(text.includes(`### --host ${h} `), `llms.txt sets up host ${h}`);
    const coverage = JSON.parse(built.outputs.get('registry/coverage.json'));
    assert.ok(text.includes(`(${coverage.events.bound} of ${coverage.events.of} answered)`));
    assert.deepEqual(Object.keys(coverage), ['effects', 'categories', 'events', 'themes', 'elements', 'hosts', 'kinds']);
  });
});

describe('customising effects', () => {
  const load = async (file) => import(pathToFileURL(join(ROOT, file)).href);

  test('partsOf lists names in draw order with their kinds, adds names only the reduced build has, and counts unnamed layers', () => {
    const normal = [{ kind: 'shape', name: 'ring' }, { kind: 'sprites', name: 'sparks' }, { kind: 'sprites' }, { kind: 'light', name: 'ring' }, { kind: 'shape', name: 'sparks' }];
    const reduced = [{ kind: 'shape', name: 'ring' }, { kind: 'sprites', name: 'motes' }, { kind: 'post' }];
    assert.deepEqual(partsOf(normal, reduced), {
      parts: [{ name: 'ring', kinds: ['shape', 'light'] }, { name: 'sparks', kinds: ['sprites', 'shape'] }, { name: 'motes', kinds: ['sprites'], reducedOnly: true }],
      unnamedLayers: 2,
    });
    assert.deepEqual(partsOf([{ kind: 'sprites' }]), { parts: [], unnamedLayers: 1 });
  });

  test('each record lists the parts describeEffect finds, the unnamed layers and the largest reach', async () => {
    const { describeEffect } = await load('core/describe.ts');
    const { THEMES } = await load('themes/index.ts');
    const index = JSON.parse(built.outputs.get('registry/index.json'));
    for (const file of effectFiles()) {
      const def = (await load(file)).default;
      const record = JSON.parse(built.outputs.get(`registry/effects/${def.id}.json`));
      const layers = describeEffect(def, THEMES[0]).layers;
      const names = [...new Set(layers.filter((l) => l.name).map((l) => l.name))];
      assert.deepEqual(record.parts.filter((p) => !p.reducedOnly).map((p) => p.name), names, `${def.id}: parts in draw order`);
      // A part may be drawn another way in the effect's own reduced-motion build (a shape in place of a warp, say): the
      // record lists those kinds too, after the normal ones, because a restyle of the part reaches both.
      const reducedLayers = def.reduced ? describeEffect(def, THEMES[0], { reduced: true }).layers : [];
      for (const part of record.parts.filter((p) => !p.reducedOnly)) {
        assert.deepEqual(part.kinds, [...new Set([...layers, ...reducedLayers].filter((l) => l.name === part.name).map((l) => l.kind))], `${def.id}: kinds of ${part.name}`);
      }
      for (const part of record.parts.filter((p) => p.reducedOnly)) {
        assert.ok(!names.includes(part.name) && reducedLayers.some((l) => l.name === part.name), `${def.id}: ${part.name} is drawn only in the reduced build`);
        assert.deepEqual(part.kinds, [...new Set(reducedLayers.filter((l) => l.name === part.name).map((l) => l.kind))], `${def.id}: kinds of ${part.name}`);
      }
      assert.ok(record.unnamedLayers >= layers.filter((l) => !l.name).length, `${def.id}: unnamed layers counted`);
      assert.equal(record.extentMax, def.extentMax ?? def.extent, `${def.id}: extentMax`);
      assert.deepEqual(index.effects.find((e) => e.id === def.id).parts, record.parts.map((p) => p.name), `${def.id}: the index lists the same parts`);
      // Each variant with its styling, so an agent can see what it does without reading the effect file.
      const variants = Object.entries(def.variants ?? {}).map(([name, v]) => {
        const { about, ...style } = v;
        return { name, about, style: JSON.parse(JSON.stringify(style.theme ? { ...style, theme: style.theme.id } : style)) };
      });
      assert.deepEqual(record.variants, variants, `${def.id}: variants with their styling`);
      assert.deepEqual(index.effects.find((e) => e.id === def.id).variants, variants.map(({ name, about }) => ({ name, about })), `${def.id}: the index lists the variants`);
    }
  });

  test('the option groups place every Styling member once, plus the play options follow, onEnd and shared, and the doc comments state the ranges the code keeps', () => {
    const types = readFileSync(join(ROOT, 'core/types.ts'), 'utf8');
    const styling = interfaceMembers(types, 'Styling');
    const index = JSON.parse(built.outputs.get('registry/index.json'));
    const grouped = index.customise.groups.flatMap((g) => g.options);
    assert.deepEqual(index.customise.groups.map((g) => g.name), OPTION_GROUPS.map(([name]) => name), 'no option falls into "More"');
    const play = interfaceMembers(types, 'PlayOptions').map((m) => m.name);
    for (const name of ['follow', 'onEnd', 'shared']) assert.ok(play.includes(name), `PlayOptions.${name} exists`);
    assert.deepEqual([...grouped].sort(), [...styling.map((m) => m.name), 'follow', 'onEnd', 'shared'].sort(), 'each option in exactly one group');
    const { options, parts } = optionRanges();
    assert.ok(Object.keys(options).length >= 20 && Object.keys(parts).length >= 3, 'the ranges are read from core/style.ts');
    const said = (doc) => /[Hh]eld to (-?\d+(?:\.\d+)?)\.\.(-?\d+(?:\.\d+)?)/.exec(doc);
    for (const m of styling) {
      const s = said(m.doc);
      if (s) assert.equal(options[m.name], `${m.name === 'stretch' ? 'each ' : ''}${s[1]}..${s[2]}`, `Styling.${m.name}: the doc comment and core/style.ts agree`);
    }
  });

  test('llms.txt says how to customise before the host set-up, names every option, and lists each effect\'s parts', () => {
    const text = built.outputs.get('registry/llms-full.txt');
    const at = text.indexOf('\n## Customise any effect\n');
    assert.ok(at > 0 && at < text.indexOf('\n## Set up one host\n'), 'the section comes before the host set-up');
    const section = text.slice(at, text.indexOf('\n## ', at + 5));
    const types = readFileSync(join(ROOT, 'core/types.ts'), 'utf8');
    for (const type of ['Styling', 'PartStyle']) {
      const names = interfaceMembers(types, type).map((m) => m.name);
      assert.ok(names.length > 0, `${type} has members`);
      for (const name of names) assert.ok(section.includes(`\`${name}\``), `the section names ${type}.${name}`);
    }
    for (const place of ['fx.play', 'events', 'styles']) assert.ok(section.includes(`\`${place}\``), `the section says to give it in ${place}`);
    // The richer values, each type with its fields, and the rest of the contract a game reaches through the player.
    const options = readFileSync(join(ROOT, 'core/options.ts'), 'utf8');
    for (const type of ['Picture', 'Floor', 'Clip', 'SoundAsset', 'Step']) {
      assert.ok(section.includes(`- \`${type}\`, `), `the section describes ${type}`);
      for (const m of interfaceMembers(options, type)) assert.ok(section.includes(`\`${m.name}\``), `the section names ${type}.${m.name}`);
    }
    for (const said of ['- `ColorStop`, ', 'handle.style(changes)', 'fx.sequence(steps, shared)', 'fx.compose(steps, shared)', "from './vfx/core/compose.ts'", 'a list of them to stack']) assert.ok(section.includes(said), `the section says ${said}`);
    // A row of PartStyle members declared on one line names them all, and each row has its doc.
    for (const row of section.split('\n').filter((l) => /^\| `/.test(l))) assert.doesNotMatch(row, /^\| [^|]+\| +\|/, `a row without a doc: ${row}`);
    const index = JSON.parse(built.outputs.get('registry/index.json'));
    for (const e of index.effects) {
      // In the Effects list: an event can have the same name as an effect (pickup.coin).
      const line = text.slice(text.indexOf('\n## Effects (')).split('\n').find((l) => l.startsWith(`- \`${e.id}\`:`));
      assert.match(line, e.parts.length > 0 ? new RegExp(`Parts: ${e.parts.join(', ')}[ .(]`) : /Parts: none named/, `${e.id} lists its parts`);
    }
  });
});

describe('--verify', () => {
  test('finds a changed file and a record that is no longer generated', () => {
    const root = temp();
    writeTree(root, built.outputs);
    assert.deepEqual(staleFiles(built.outputs, root), []);
    writeFileSync(join(root, 'registry/coverage.json'), `${readFileSync(join(root, 'registry/coverage.json'), 'utf8')} `);
    writeFileSync(join(root, 'registry/effects/gone.old.json'), '{}\n');
    assert.deepEqual(staleFiles(built.outputs, root), ['registry/coverage.json', 'registry/effects/gone.old.json (no longer generated)']);
  });

  test('a stale optional fit record warns without failing verification', (t) => {
    const root = temp();
    const id = 'impact.missing';
    const record = { v: 1, id, by: 'measure', src: { 'effects/impact/missing.ts': 'old' }, fit: {}, metrics: {} };
    writeTree(root, [['registry/fit/impact.missing.json', JSON.stringify(record)]]);
    const { bad } = checkFit(root);
    assert.deepEqual(bad, ['impact.missing.json: stale: effects/impact/missing.ts']);
    const warn = t.mock.method(console, 'warn', () => {});
    t.mock.method(console, 'log', () => {});
    assert.equal(reportVerification({ stale: [], warnings: [], fitProblems: bad }), 0);
    assert.equal(warn.mock.calls[0].arguments[0], 'warning: registry/fit/' + bad[0]);
  });

  test('the command agrees with the check, and exits 1 only when something is stale', async () => {
    const stale = staleFiles(built.outputs);
    const code = await new Promise((resolve) => {
      execFile(process.execPath, [join(ROOT, 'tools', 'registry.mjs'), '--verify'], { cwd: ROOT }, (error) => resolve(error ? error.code : 0));
    });
    assert.equal(code, stale.length > 0 ? 1 : 0, `stale: ${stale.join(', ')}`);
  });
});

describe('runtime sets', () => {
  const { sets } = runtimeSets();
  const hosts = Object.keys(sets).filter((n) => n.startsWith('host:'));
  const themes = Object.keys(sets).filter((n) => n.startsWith('theme:') || n === 'themes');

  test('include core, at least one host and every theme file', () => {
    assert.ok(sets.core.files.includes('core/index.ts'));
    assert.ok(hosts.length > 0);
    assert.ok(themes.length > 1);
  });

  test('a host + a theme + any effect is a tree whose imports all resolve', () => {
    const { owner } = runtimeSets();
    for (const host of hosts) {
      for (const theme of themes) {
        for (const file of effectFiles()) {
          const effect = walk([file], 'effect', owner);
          const names = expandSets(sets, [host, theme, ...effect.requires]);
          const tree = new Set([...effect.files, ...names.flatMap((n) => sets[n].files)]);
          const packages = new Set(names.flatMap((n) => sets[n].packages));
          for (const f of tree) {
            const imports = importsOf(f);
            for (const { path } of imports.files) assert.ok(tree.has(path), `${host} + ${theme} + ${file}: ${f} imports ${path}, which is not installed`);
            for (const p of imports.packages) assert.ok(packages.has(p), `${f} imports the package ${p}, which no installed set declares`);
          }
        }
      }
    }
  });

  test('the import walker finds everything esbuild bundles', async () => {
    const entries = [...new Set([...Object.values(sets).flatMap((s) => s.files), ...effectFiles()])];
    const packages = [...new Set(Object.values(sets).flatMap((s) => s.packages))];
    for (const entry of entries) {
      const result = await build({ entryPoints: [join(ROOT, entry)], bundle: true, write: false, metafile: true, format: 'esm', logLevel: 'silent', external: packages });
      const mine = new Set(walk([entry], 'check', new Map()).files);
      for (const input of Object.keys(result.metafile.inputs).map((p) => p.replaceAll('\\', '/'))) {
        if (!input.startsWith('node_modules/')) assert.ok(mine.has(input), `esbuild bundles ${input} for ${entry}; the walker missed it`);
      }
    }
  });
});

describe('verified', () => {
  test('needs a passing gate file whose sources are unchanged', () => {
    const root = temp();
    mkdirSync(join(root, 'registry', 'gate'), { recursive: true });
    mkdirSync(join(root, 'effects', 'impact'), { recursive: true });
    writeFileSync(join(root, 'effects', 'impact', 'x.ts'), 'one');
    const gate = (fields) => writeFileSync(join(root, 'registry', 'gate', 'impact.x.json'), JSON.stringify({ id: 'impact.x', gate: 1, pass: true, looked: true, source: { 'effects/impact/x.ts': sha256('one') }, ...fields }));
    gate({});
    assert.equal(verifiedOf('impact.x', root), true);
    gate({ looked: false });
    assert.equal(verifiedOf('impact.x', root), false);
    gate({ pass: false });
    assert.equal(verifiedOf('impact.x', root), false);
    gate({ source: { '../outside.ts': sha256('one') } });
    assert.equal(verifiedOf('impact.x', root), false);
    gate({});
    writeFileSync(join(root, 'effects', 'impact', 'x.ts'), 'edited after it passed');
    assert.equal(verifiedOf('impact.x', root), false);
    assert.equal(verifiedOf('impact.none', root), false);
  });
});

describe('short guide', () => {
  test('stays under 13.5 KB and warns at both full-reference links', () => {
    const guide = built.outputs.get('registry/llms.txt');
    const full = built.outputs.get('registry/llms-full.txt');
    assert.ok(Buffer.byteLength(guide) < 13_500, `${Buffer.byteLength(guide)} bytes`);
    const links = guide.split('\n').filter((line) => line.includes(`${built.index.registry}llms-full.txt`));
    assert.equal(links.length, 2);
    for (const line of links) {
      assert.ok(line.includes(`${Buffer.byteLength(full)} bytes, about ${Math.round(full.length / 4)} tokens`));
      assert.match(line, /do not load it whole/i);
      assert.ok(line.includes('/registry/effects/<id>.json') && line.includes('/registry/llms/<category>.txt'));
    }
  });

  test('each category page lists just its full-reference entries, in order', () => {
    const full = built.outputs.get('registry/llms-full.txt');
    const rows = full.slice(full.indexOf('\n## Effects (')).trimEnd().split('\n');
    const [, , , key, ...entries] = rows;
    assert.equal(entries.length, built.index.effects.length);
    const groups = Map.groupBy(entries, (line, i) => {
      const { id, category } = built.index.effects[i];
      assert.ok(line.startsWith(`- \`${id}\`:`), id);
      return category;
    });
    const listing = built.outputs.get('registry/llms.txt').split('\n').find((line) => line.startsWith('An effect id is '));
    const average = Math.round(entries.join('').length / entries.length / 4);
    assert.ok(listing.includes(`Fetch ${built.index.registry}llms/<category>.txt only if its count times about ${average} tokens fits your budget; otherwise search by words or get one effect's JSON.`));
    assert.equal([...built.outputs.keys()].filter((path) => path.startsWith('registry/llms/')).length, groups.size);
    for (const [category, lines] of groups) {
      assert.ok(listing.includes(`\`${category}\` ${lines.length}`));
      const page = built.outputs.get(`registry/llms/${category}.txt`);
      const header = `# OpenVFX: ${category} (${lines.length} effects, ${Buffer.byteLength(page)} bytes, about ${Math.round(page.length / 4)} tokens)`;
      assert.equal(page, [header, key, ...lines, ''].join('\n'), category);
    }
  });

  test('--verify detects missing, changed and obsolete category pages', () => {
    const root = temp();
    const path = `registry/llms/${built.index.effects[0].category}.txt`;
    const outputs = new Map([[path, built.outputs.get(path)]]);
    assert.deepEqual(staleFiles(outputs, root), [path]);
    writeTree(root, outputs);
    assert.deepEqual(staleFiles(outputs, root), []);
    writeTree(root, [[path, 'changed'], ['registry/llms/gone.txt', 'obsolete']]);
    assert.deepEqual(staleFiles(outputs, root), [path, 'registry/llms/gone.txt (no longer generated)']);
  });

  test('the chain block runs in the Node example with the effects it installs', async () => {
    const { main } = await import('./vfx.mjs');
    const guide = built.outputs.get('registry/llms.txt');
    const section = guide.split('## Change any effect\n')[1].split('\n## ')[1];
    assert.ok(section.startsWith('Chain effects\n'));
    assert.ok(section.trimEnd().split('\n').length <= 15);
    const game = temp();
    for (const text of [guide, section]) {
      const args = /node vfx\.mjs (add [^`\n]+)/.exec(text)[1].split(' ');
      args[args.indexOf('--to') + 1] = game;
      assert.equal(await main([...args, '--from', ROOT], () => {}), 0);
    }
    const js = (text) => /```js\n([\s\S]*?)\n```/.exec(text)[1];
    const example = js(guide).replace(/^fx\.play\(.*$/m, js(section));
    const file = join(game, 'game.mjs');
    writeFileSync(file, `${example}\nexport { fx, steps, frame };\n`);
    const { fx, steps, frame } = await import(pathToFileURL(file));
    assert.ok(frame.markCount + frame.vertCount + frame.items.length > 0);
    for (const step of steps) assert.ok(fx.has(step.effect), step.effect);
    let peak = fx.active;
    for (let i = 0; i < 300 && fx.active; i += 1) {
      fx.update(1 / 60);
      peak = Math.max(peak, fx.active);
    }
    assert.ok(peak >= 2, 'the later steps overlap');
  });
});
