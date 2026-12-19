// Shared fixtures for the fetch tool tests and the customisation suites that run in separate processes.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, before, describe, test } from 'node:test';
import { build } from 'esbuild';
import { STOP_WORDS } from '../../core/find.ts';
import { ROOT } from './effects.mjs';
import { interfaceMembers } from './registry.mjs';
import { publish } from '../registry.mjs';
import { comboExample, customiseExample, endlessExamples, main as vfxMain, restyleExample, search as searchIndex, EFFECT_CAP, stackedExample, takeExample, variantExample } from '../vfx.mjs';

const VFX = join(ROOT, 'tools', 'vfx.mjs');
const temps = [];
export const temp = (name = 'x') => {
  const dir = mkdtempSync(join(tmpdir(), `openvfx-vfx-${name}-`));
  temps.push(dir);
  return dir;
};

/** Run the tool as a separate process (async, so this process's HTTP server keeps answering). */
export function run(args, cwd = ROOT, script = VFX) {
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
export async function runHere(args) {
  const out = [];
  try {
    const code = await vfxMain(args, (text) => out.push(text));
    return { code, stdout: out.join('\n'), stderr: '' };
  } catch (error) {
    return { code: typeof error?.code === 'number' ? error.code : 1, stdout: out.join('\n'), stderr: error instanceof Error ? error.stack ?? error.message : String(error) };
  }
}

export let registryDir;
export let base;

/** One publication and loopback server per test file. Refusal tests can serve a modified copy. */
export function useRegistry(getRoot) {
  let server;
  // Publishing here tests the effects and judged links without the checkout's generated candidate files.
  process.env.OPENVFX_COMPILED = temp('no-compiled');

  before(async () => {
    registryDir = join(temp('published'), 'registry');
    await publish(registryDir);
    server = createServer((req, res) => {
      // One connection for each request. A test fetches thousands of files with long pauses between them, and a
      // kept-alive socket that the server closes during such a pause fails the next request that reuses it.
      res.setHeader('connection', 'close');
      const url = new URL(req.url, 'http://x');
      if (url.pathname.startsWith('/away/')) {
        // A redirect to another host name: the tool must refuse it.
        res.writeHead(302, { location: `http://localhost:${server.address().port}/registry/${url.pathname.slice(6)}` });
        res.end();
        return;
      }
      const rel = decodeURIComponent(url.pathname.replace(/^\/(registry|away)\//, ''));
      const serveRoot = getRoot?.() ?? registryDir;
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
}

export async function bundleConsumer(dir, source) {
  writeFileSync(join(dir, 'main.ts'), source);
  const result = await build({
    entryPoints: [join(dir, 'main.ts')], bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'silent',
    external: ['three'], metafile: true,
  });
  return result;
}

/** Type-check an installed tree with the repository's TypeScript and the repository's compiler options. */
export function typecheck(dir) {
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

/** With no shard, install and check all the printed examples together in a single game. */
export function customisingEffects(shard) {
  useRegistry();
  const label = shard ? `part ${shard.index + 1} of ${shard.count}` : 'whole game';
  describe(`customising effects (${label})`, () => registerCustomisingTests(shard));
}

function registerCustomisingTests(shard) {
  const first = shard?.index === 0;
  // Slice only the outer loops: every search still sees the complete published index.
  const inShard = (_, i) => i % shard.count === shard.index;

  // Fetch each example once per process; the two per-effect passes share this cache.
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

  if (first) {
    test('the index lists exactly the options Styling and PartStyle declare in core/types.ts', () => {
      const types = readFileSync(join(ROOT, 'core', 'types.ts'), 'utf8');
      assert.deepEqual(index().customise.options, interfaceMembers(types, 'Styling').map((m) => m.name));
      assert.deepEqual(index().customise.partOptions, interfaceMembers(types, 'PartStyle').map((m) => m.name));
    });
  }

  if (shard) {
    test('info shows how to customise: every option, the parts by name, an example with real names, and the feel in numbers', async () => {
      const { customise } = index();
      for (const entry of index().effects.filter(inShard)) {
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
      for (const e of all.effects.filter(inShard)) {
        for (const name of [e.id, ...names(e)]) {
          // Every match is asked for: a common word such as "light" is in more effects than any fixed limit.
          const hits = searchIndex(all, name, all.effects.length);
          assert.deepEqual(hits.filter((hit) => !served(hit)).map((hit) => hit.id), [], `searching "${name}" serves no effect of quality 0`);
          tried += 1;
          // The index keeps a word's strongest EFFECT_CAP effects (core/find.ts), so a word in more effects than that may leave the weakest out.
          if (served(e)) assert.ok(hits.some((hit) => hit.id === e.id) || hits.length >= EFFECT_CAP, `searching "${name}" finds ${e.id}`);
        }
      }
      // The first slice is nonempty iff the index is. Run the whole-index probes just once.
      if (!first) return;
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
  }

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

  if (first) {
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
  }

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

  if (first) {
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
  }

  /** The guides that copy the made-styles example of llms.txt, and the heading of the section that holds it. */
  const ENDLESS_DOCS = { 'docs/INTEGRATIONS.md': '## Endless styles and elements', '.agents/skills/openvfx-use/SKILL.md': '## 5. Give the game a look of its own' };

  if (first) {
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
  }

  /** The ts block of "Endless styles and elements" in llms.txt, line by line. */
  function endlessBlock() {
    const text = readFileSync(join(registryDir, 'llms-full.txt'), 'utf8');
    const at = text.indexOf('\n### Endless styles and elements\n');
    assert.ok(at >= 0, 'llms.txt has Endless styles and elements');
    const open = text.indexOf('```ts\n', at) + 6;
    return text.slice(open, text.indexOf('\n```', open)).split('\n');
  }

  if (first) {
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
  }

  if (shard) {
    test('every info example: each option changes the effect, and the part and parameter names are real', async () => {
      for (const e of index().effects.filter(inShard)) {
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
  }

  if (!shard) {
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
  }
}
