// Tests for the plain JavaScript mirror: tools/lib/plain.mjs and the command tools/plain.mjs. The registry is
// published into a temp folder and mirrored there, so the checkout's own registry/ is never read or written. Every
// temp folder is removed.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, before, describe, test } from 'node:test';
import ts from 'typescript';
import { ROOT } from './lib/effects.mjs';
import { PLAIN_DIR, SOURCES, buildPlain, jsPath, readRegistry, rewriteCommentImports, stalePlain, transpile, writePlain } from './lib/plain.mjs';
import { contentHash, sha256 } from './lib/registry.mjs';
import { stripComments } from './lib/scan.mjs';
import { publish } from './registry.mjs';

const PLAIN = join(ROOT, 'tools', 'plain.mjs');
const temps = [];
const temp = (name) => {
  const dir = mkdtempSync(join(tmpdir(), `openvfx-plain-${name}-`));
  temps.push(dir);
  return dir;
};
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const command = (...args) => {
  const r = spawnSync(process.execPath, [PLAIN, ...args], { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
};

/** Every file under a folder, as sorted forward-slash paths. */
function tree(dir) {
  const out = [];
  const walk = (rel) => {
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      const path = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path);
      else out.push(path);
    }
  };
  if (existsSync(dir)) walk('');
  return out.sort();
}

/** The published TypeScript registry, and its mirror in js/ beside it. */
let registryDir;
let jsDir;
let first;
let source;
let plain;

before(async () => {
  registryDir = join(temp('published'), 'registry');
  await publish(registryDir);
  first = writePlain(registryDir);
  jsDir = join(registryDir, PLAIN_DIR);
  const load = (dir) => {
    const index = readJson(join(dir, 'index.json'));
    return { index, runtime: readJson(join(dir, 'runtime.json')), records: new Map(index.effects.map((e) => [e.id, readJson(join(dir, 'effects', `${e.id}.json`))])) };
  };
  source = load(registryDir);
  plain = load(jsDir);
});

after(() => {
  for (const dir of temps) rmSync(dir, { recursive: true, force: true });
});

describe('the mirror as a registry', () => {
  test('it is written to js/ inside the registry, and a second run changes nothing', () => {
    assert.equal(first.out, jsDir);
    assert.equal(first.changed.length, first.count, 'the first run wrote every file');
    assert.equal(first.count, tree(jsDir).length);
    const again = writePlain(registryDir);
    assert.deepEqual(again.changed, []);
    assert.equal(again.revision, first.revision);
    assert.deepEqual(stalePlain(registryDir), []);
  });

  test('index.json has the shape of the TypeScript one, and says it holds JavaScript', () => {
    const bytes = readFileSync(join(jsDir, 'index.json'));
    assert.ok(bytes.length <= 16 * 1024 * 1024, 'the mirror index fits the fetch tool metadata limit');
    assert.equal(bytes.toString('utf8'), `${JSON.stringify(plain.index)}\n`);
    const keys = Object.keys(source.index);
    keys.splice(keys.indexOf('revision') + 1, 0, 'language');
    assert.deepEqual(Object.keys(plain.index), keys);
    assert.equal(plain.index.language, 'js');
    assert.equal(source.index.language, undefined, 'the TypeScript index does not gain the field');
    assert.equal(plain.index.registry, `${source.index.registry}js/`);
    for (const key of keys.filter((k) => !['revision', 'language', 'registry', 'counts', 'runtime', 'tool', 'effects'].includes(k))) {
      assert.deepEqual(plain.index[key], source.index[key], key);
    }
    assert.deepEqual(Object.keys(plain.index.counts), Object.keys(source.index.counts));
    assert.deepEqual({ ...plain.index.counts, files: 0, bytes: 0 }, { ...source.index.counts, files: 0, bytes: 0 });
    // The tool is the same file for both registries, one folder up from the mirror's index.json.
    assert.deepEqual(plain.index.tool, { ...source.index.tool, path: `../${source.index.tool.path}` });
    assert.equal(sha256(readFileSync(join(jsDir, ...plain.index.tool.path.split('/')))), plain.index.tool.sha256);
    assert.equal(plain.index.effects.length, source.index.effects.length);
    plain.index.effects.forEach((entry, i) => {
      const from = source.index.effects[i];
      assert.deepEqual(Object.keys(entry), Object.keys(from));
      assert.deepEqual({ ...entry, files: null, hash: null }, { ...from, files: null, hash: null });
      assert.deepEqual(entry.files, from.files.map(jsPath));
      assert.notEqual(entry.hash, from.hash);
    });
  });

  test('runtime.json and every record name JavaScript files with their own checksums and sizes', () => {
    assert.equal(sha256(readFileSync(join(jsDir, 'runtime.json'))), plain.index.runtime.sha256);
    assert.deepEqual(Object.keys(plain.runtime), Object.keys(source.runtime));
    assert.deepEqual(Object.keys(plain.runtime.sets), Object.keys(source.runtime.sets));
    const named = new Map();
    const checkFiles = (files, from, where) => {
      assert.deepEqual(files.map((f) => f.path), from.map((f) => jsPath(f.path)), where);
      for (const f of files) {
        assert.deepEqual(Object.keys(f), ['path', 'sha256', 'bytes']);
        assert.match(f.path, /\.js$/, `${where}: ${f.path}`);
        const bytes = readFileSync(join(jsDir, 'files', ...f.path.split('/')));
        assert.equal(sha256(bytes), f.sha256, `${where}: ${f.path}`);
        assert.equal(bytes.length, f.bytes, `${where}: ${f.path}`);
        named.set(f.path, f);
      }
    };
    for (const [name, set] of Object.entries(plain.runtime.sets)) {
      const from = source.runtime.sets[name];
      assert.deepEqual(Object.keys(set), Object.keys(from));
      assert.deepEqual({ ...set, files: null, bytes: 0 }, { ...from, files: null, bytes: 0 }, name);
      checkFiles(set.files, from.files, name);
      assert.equal(set.bytes, set.files.reduce((n, f) => n + f.bytes, 0), name);
    }
    for (const entry of plain.index.effects) {
      const record = plain.records.get(entry.id);
      const from = source.records.get(entry.id);
      assert.deepEqual(Object.keys(record), Object.keys(from));
      assert.deepEqual({ ...record, files: null, hash: null }, { ...from, files: null, hash: null }, entry.id);
      checkFiles(record.files, from.files, entry.id);
      assert.equal(record.hash, contentHash(record.files), entry.id);
      assert.equal(entry.hash, record.hash, entry.id);
      assert.deepEqual(entry.files, record.files.map((f) => f.path), entry.id);
    }
    // Nothing in files/ that the mirror does not name, and no TypeScript file anywhere in it.
    assert.deepEqual(tree(join(jsDir, 'files')), [...named.keys()].sort());
    assert.deepEqual(tree(jsDir).filter((p) => p.endsWith('.ts')), []);
    // One revision over every file named and the fetch tool, by the rule of the TypeScript registry.
    const all = [...named.values(), { path: 'tools/vfx.mjs', sha256: source.index.tool.sha256, bytes: source.index.tool.bytes }];
    assert.equal(plain.index.revision, contentHash(all).slice(0, 16));
    assert.notEqual(plain.index.revision, source.index.revision);
    assert.equal(plain.index.counts.files, all.length);
    assert.equal(plain.index.counts.files, source.index.counts.files);
    assert.equal(plain.index.counts.bytes, all.reduce((n, f) => n + f.bytes, 0));
  });

  test('sources.json says which TypeScript file, with which checksum, each file came from', () => {
    const sources = readJson(join(jsDir, SOURCES));
    assert.equal(sources.revision, source.index.revision);
    assert.equal(sources.compiler, `typescript ${ts.version}`);
    const listed = new Map();
    for (const set of Object.values(source.runtime.sets)) for (const f of set.files) listed.set(f.path, f.sha256);
    for (const record of source.records.values()) for (const f of record.files) listed.set(f.path, f.sha256);
    assert.deepEqual(Object.keys(sources.files), [...listed.keys()].map(jsPath).sort());
    for (const [path, from] of Object.entries(sources.files)) {
      assert.equal(jsPath(from.from), path);
      assert.equal(from.sha256, listed.get(from.from), path);
      assert.equal(sha256(readFileSync(join(registryDir, 'files', ...from.from.split('/')))), from.sha256, path);
    }
  });

  test('the same registry gives the same bytes, from a published folder and from a checkout', () => {
    const disk = new Map(tree(jsDir).map((p) => [p, readFileSync(join(jsDir, ...p.split('/')))]));
    for (const built of [buildPlain(registryDir), buildPlain(registryDir)]) {
      assert.deepEqual([...built.keys()].sort(), [...disk.keys()]);
      for (const [path, bytes] of built) assert.ok(bytes.equals(disk.get(path)), path);
    }
    // A checkout keeps the registry in registry/ and the files in place, one folder up.
    const checkout = temp('checkout');
    cpSync(join(registryDir, 'files'), checkout, { recursive: true });
    for (const part of ['index.json', 'runtime.json', 'effects']) cpSync(join(registryDir, part), join(checkout, 'registry', part), { recursive: true });
    const made = writePlain(join(checkout, 'registry'));
    assert.equal(made.revision, first.revision);
    assert.deepEqual(tree(made.out), [...disk.keys()]);
    for (const [path, bytes] of disk) assert.ok(readFileSync(join(made.out, ...path.split('/'))).equals(bytes), path);
  });

  test('it refuses a registry that is itself a mirror, and a js/ folder that holds something else', () => {
    assert.throws(() => readRegistry(jsDir), /already a js mirror/);
    const copy = join(temp('refuse'), 'registry');
    cpSync(registryDir, copy, { recursive: true, filter: (from) => !from.startsWith(jsDir) });
    mkdirSync(join(copy, PLAIN_DIR));
    writeFileSync(join(copy, PLAIN_DIR, 'notes.txt'), 'mine');
    assert.throws(() => writePlain(copy), /is not empty and is not a plain JavaScript mirror/);
    assert.deepEqual(tree(join(copy, PLAIN_DIR)), ['notes.txt']);
  });
});

describe('the JavaScript of the mirror', () => {
  /** Module specifiers of a JavaScript text: static imports, re-exports and import() calls. */
  function specifiers(file) {
    const out = [];
    const visit = (node) => {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) out.push(node.moduleSpecifier.text);
      else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) out.push(node.arguments[0]?.text ?? '(not a string)');
      ts.forEachChild(node, visit);
    };
    visit(file);
    return out;
  }

  test('every file is JavaScript: the compiler finds no syntax error and no TypeScript left in it', () => {
    const files = tree(join(jsDir, 'files'));
    const program = ts.createProgram(files.map((p) => join(jsDir, 'files', ...p.split('/'))), { allowJs: true, checkJs: false, noResolve: true, noLib: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext });
    const kept = program.getSourceFiles().filter((f) => !f.isDeclarationFile);
    assert.equal(kept.length, files.length);
    for (const file of kept) {
      const problems = program.getSyntacticDiagnostics(file).map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'));
      assert.deepEqual(problems, [], file.fileName);
    }
  });

  test('its imports name JavaScript files of the mirror: no .ts path, no path without an extension, no package', () => {
    // A browser loads these files as they are, with no bundler and no import map, so every import must be a relative
    // path to a .js file that is there. (The three.js renderer is handed the package by the game; it imports only its types.)
    const files = tree(join(jsDir, 'files'));
    let read = 0;
    for (const path of files) {
      const text = readFileSync(join(jsDir, 'files', ...path.split('/')), 'utf8');
      assert.ok(!text.includes('\r'), `${path} has a carriage return`);
      for (const spec of specifiers(ts.createSourceFile(path, text, ts.ScriptTarget.ES2022, false, ts.ScriptKind.JS))) {
        read += 1;
        assert.match(spec, /^\.{1,2}\//, `${path} imports ${spec}, which is not a relative path`);
        assert.match(spec, /\.js$/, `${path} imports ${spec}`);
        assert.ok(files.includes(posix.join(posix.dirname(path), spec)), `${path} imports ${spec}, which the mirror does not hold`);
      }
    }
    assert.ok(read > 100, `only ${read} imports were read`);
  });

  test('import examples in comments name JavaScript files, and nothing outside a comment was changed for it', () => {
    const sources = readJson(join(jsDir, SOURCES));
    let changedLines = 0;
    for (const [path, from] of Object.entries(sources.files)) {
      const raw = transpile(from.from, readFileSync(join(registryDir, 'files', ...from.from.split('/')), 'utf8'));
      const fixed = rewriteCommentImports(raw, path);
      assert.equal(fixed, readFileSync(join(jsDir, 'files', ...path.split('/')), 'utf8'), path);
      // Judged by another reader of comments than the one the rewrite uses: with comments blanked, both are one text.
      assert.equal(stripComments(fixed), stripComments(raw), `${path}: the rewrite changed code`);
      const before_ = raw.split('\n');
      const after_ = fixed.split('\n');
      assert.equal(after_.length, before_.length, path);
      after_.forEach((line, i) => {
        if (line === before_[i]) return;
        changedLines += 1;
        assert.match(line.trim(), /^(\/\/|\/\*|\*)/, `${path}:${i + 1} is not a comment line: ${line}`);
        assert.equal(line.replaceAll(".js'", ".ts'").replaceAll('.js"', '.ts"'), before_[i], `${path}:${i + 1} changed more than an extension`);
      });
      const left = fixed.split('\n').filter((line) => /\b(from|import)\s*\(?\s*['"]\.{1,2}\/[^'"]*\.ts['"]/.test(line));
      assert.deepEqual(left, [], `${path} still imports TypeScript somewhere`);
    }
    assert.ok(changedLines >= 5, `only ${changedLines} comment lines were rewritten`);
    const canvas = readFileSync(join(jsDir, 'files', 'hosts', 'canvas.js'), 'utf8');
    assert.match(canvas, /^\/\/ {3}import \{ mountCanvas \} from '\.\/vfx\/hosts\/canvas\.js';$/m);
    assert.match(canvas, /^\/\/ {3}import \{ EFFECTS \} from '\.\/vfx\/effects\/index\.js';$/m);
  });

  test('the comment rewrite leaves strings, templates and prose alone', () => {
    const input = [
      "// import { a } from './a.ts';",
      "const s = \"from './b.ts'\"; // or import('./c.ts'), or from \"../up/d.ts\"",
      "const t = `// from './e.ts' ${s /* import './f.ts' */} from './g.ts'`;",
      "const r = /https?:\\/\\/x/.test(\"http://y/from './h.ts'\");",
      "/** Types are in core/types.ts and './i.d.ts'; import from './j.ts' and 'pkg/k.ts'. */",
      'export { s, t, r };',
      '',
    ].join('\n');
    assert.equal(rewriteCommentImports(input), [
      "// import { a } from './a.js';",
      "const s = \"from './b.ts'\"; // or import('./c.js'), or from \"../up/d.js\"",
      "const t = `// from './e.ts' ${s /* import './f.js' */} from './g.ts'`;",
      "const r = /https?:\\/\\/x/.test(\"http://y/from './h.ts'\");",
      "/** Types are in core/types.ts and './i.d.ts'; import from './j.js' and 'pkg/k.ts'. */",
      'export { s, t, r };',
      '',
    ].join('\n'));
  });
});

describe('playing from the mirror', () => {
  const url = (root, path) => pathToFileURL(join(root, ...path.split('/'))).href;

  /** Play every effect of the registry from one tree of files and keep a digest of every frame and every event. */
  async function playAll(root, ext, reducedMotion) {
    const { createVfx } = await import(url(root, `core/player${ext}`));
    const { MARK_FLOATS, RIBBON_FLOATS } = await import(url(root, `core/glsl${ext}`));
    const { THEMES } = await import(url(root, `themes/index${ext}`));
    const { BINDINGS } = await import(url(root, `events/bindings${ext}`));
    const plainData = (key, value) => {
      if (typeof value === 'function') return '(function)';
      if (ArrayBuffer.isView(value)) return { view: value.constructor.name, values: Array.from(value) };
      return value;
    };
    const out = {};
    for (const entry of source.index.effects) {
      const [category, name] = entry.id.split('.');
      const def = (await import(url(root, `effects/${category}/${name}${ext}`))).default;
      const events = [];
      const fx = createVfx({
        theme: THEMES[0], effects: [def], events: BINDINGS, seed: 7, unit: 48, yDown: true, sceneImage: true, lights: true, reducedMotion,
        on: {
          sound: (e) => events.push(['sound', e]),
          soundStop: (id) => events.push(['soundStop', id]),
          feel: (e) => events.push(['feel', e]),
          signal: (e) => events.push(['signal', e]),
          warn: (message) => events.push(['warn', message]),
        },
      });
      const cyclic = ['loop', 'sustained', 'reactive'].includes(def.timing);
      const stopAt = cyclic ? Math.max(def.duration * 2, 1.2) : Infinity;
      const total = Math.min(cyclic ? stopAt + (def.release ?? 0.3) : def.duration, 6) + 0.1;
      const handle = fx.play(entry.id, { x: 320, y: 180, seed: 3, text: '+25', target: [480, 120] });
      const frames = [];
      let drawn = 0;
      let stopped = false;
      for (let step = 0; step * (1 / 60) < total; step += 1) {
        if (!stopped && step * (1 / 60) >= stopAt) {
          handle.stop();
          stopped = true;
        }
        fx.update(1 / 60);
        const frame = fx.frame();
        const digest = createHash('sha256');
        digest.update(new Uint8Array(frame.marks.buffer, frame.marks.byteOffset, frame.markCount * MARK_FLOATS * 4));
        digest.update(new Uint8Array(frame.verts.buffer, frame.verts.byteOffset, frame.vertCount * RIBBON_FLOATS * 4));
        digest.update(JSON.stringify({ marks: frame.markCount, verts: frame.vertCount, items: frame.items, lights: frame.lights, style: frame.style, ink: frame.ink, ground: frame.ground }, plainData));
        frames.push(digest.digest('hex'));
        if (frame.items.length > 0) drawn += 1;
      }
      out[entry.id] = { frames, drawn, events: JSON.stringify(events, plainData) };
    }
    return out;
  }

  for (const reducedMotion of [false, true]) {
    test(`every effect draws the same frames and sends the same events as from the TypeScript${reducedMotion ? ', with reduced motion' : ''}`, async () => {
      const fromSource = await playAll(ROOT, '.ts', reducedMotion);
      const fromMirror = await playAll(join(jsDir, 'files'), '.js', reducedMotion);
      assert.deepEqual(Object.keys(fromMirror), source.index.effects.map((e) => e.id));
      for (const [id, want] of Object.entries(fromSource)) {
        const got = fromMirror[id];
        assert.ok(want.frames.length >= 6, `${id} was played for ${want.frames.length} frames only`);
        assert.ok(want.drawn > 0, `${id} drew nothing, so the comparison would prove nothing`);
        assert.ok(new Set(want.frames).size > 1, `${id}: every frame has the same digest, so the digest sees too little`);
        assert.ok(!want.events.includes('"warn"'), `${id} warned: ${want.events}`);
        const differs = want.frames.findIndex((digest, i) => digest !== got.frames[i]);
        assert.equal(differs, -1, `${id}: frame ${differs} of ${want.frames.length} differs`);
        assert.equal(got.frames.length, want.frames.length, id);
        assert.equal(got.events, want.events, id);
      }
    });
  }
});

describe('node tools/plain.mjs', () => {
  test('--verify passes after a run, and fails when the mirror was edited or holds a file too many', () => {
    const copy = join(temp('verify'), 'registry');
    cpSync(registryDir, copy, { recursive: true });
    const ok = command('--verify', '--registry', copy);
    assert.equal(ok.code, 0, ok.stderr);
    assert.match(ok.stdout, /The plain JavaScript mirror is up to date\./);

    const file = join(copy, PLAIN_DIR, 'files', 'core', 'rng.js');
    writeFileSync(file, `${readFileSync(file, 'utf8')}// edited\n`);
    writeFileSync(join(copy, PLAIN_DIR, 'files', 'core', 'stray.js'), 'export {};\n');
    const edited = command('--verify', '--registry', copy);
    assert.equal(edited.code, 1);
    assert.match(edited.stderr, /The plain JavaScript mirror is stale\. Run node tools\/plain\.mjs --registry /);
    assert.deepEqual(edited.stderr.split('\n').filter((l) => l.startsWith('  ')), ['  js/files/core/rng.js', '  js/files/core/stray.js (no longer generated)']);
    assert.ok(existsSync(join(copy, PLAIN_DIR, 'files', 'core', 'stray.js')), '--verify writes nothing');

    const fixed = command('--registry', copy);
    assert.equal(fixed.code, 0, fixed.stderr);
    assert.match(fixed.stdout, /Updated 2 of \d+ files\./);
    assert.equal(command('--verify', '--registry', copy).code, 0);
    assert.deepEqual(tree(join(copy, PLAIN_DIR)), tree(jsDir));
  });

  test('--verify fails after a source file changes, with the registry updated for it or not', () => {
    const copy = join(temp('source'), 'registry');
    cpSync(registryDir, copy, { recursive: true });
    const file = join(copy, 'files', 'core', 'rng.ts');
    const changed = `${readFileSync(file, 'utf8')}export const ADDED = 1;\n`;
    writeFileSync(file, changed);
    const mirrorBefore = readFileSync(join(copy, PLAIN_DIR, 'index.json'), 'utf8');

    // The file changed and the registry was not generated again: the registry itself is stale, and the command says so.
    for (const args of [['--verify', '--registry', copy], ['--registry', copy]]) {
      const r = command(...args);
      assert.equal(r.code, 1, args.join(' '));
      assert.match(r.stderr, /core\/rng\.ts is not the file the registry in .* lists \(its checksum differs\): the registry is stale\. Run node tools\/registry\.mjs/);
    }
    assert.equal(readFileSync(join(copy, PLAIN_DIR, 'index.json'), 'utf8'), mirrorBefore, 'a refused run writes nothing');

    // The registry generated again for the changed file: now it is the mirror that is stale.
    const runtime = readJson(join(copy, 'runtime.json'));
    const entry = runtime.sets.core.files.find((f) => f.path === 'core/rng.ts');
    entry.sha256 = sha256(changed);
    entry.bytes = Buffer.byteLength(changed);
    const runtimeText = `${JSON.stringify(runtime, null, 2)}\n`;
    writeFileSync(join(copy, 'runtime.json'), runtimeText);
    const index = readJson(join(copy, 'index.json'));
    index.runtime.sha256 = sha256(runtimeText);
    index.revision = '0123456789abcdef';
    writeFileSync(join(copy, 'index.json'), `${JSON.stringify(index, null, 2)}\n`);
    const stale = command('--verify', '--registry', copy);
    assert.equal(stale.code, 1);
    assert.deepEqual(stale.stderr.split('\n').filter((l) => l.startsWith('  ')).sort(), ['  js/files/core/rng.js', '  js/index.json', '  js/runtime.json', '  js/sources.json']);
    assert.deepEqual(stalePlain(copy).sort(), ['js/files/core/rng.js', 'js/index.json', 'js/runtime.json', 'js/sources.json']);

    const run = command('--registry', copy);
    assert.equal(run.code, 0, run.stderr);
    assert.match(run.stdout, /Updated 4 of \d+ files\./);
    assert.equal(command('--verify', '--registry', copy).code, 0);
    assert.match(readFileSync(join(copy, PLAIN_DIR, 'files', 'core', 'rng.js'), 'utf8'), /export const ADDED = 1;\n$/);
    assert.equal(readJson(join(copy, PLAIN_DIR, SOURCES)).revision, '0123456789abcdef');
  });

  test('a wrong argument is refused, and a folder with no registry is named', () => {
    const bad = command('--out', 'x');
    assert.equal(bad.code, 2);
    assert.match(bad.stderr, /Unknown argument --out\. Usage: node tools\/plain\.mjs \[--verify\] \[--registry <dir>\]/);
    assert.equal(command('--registry').code, 2);
    const empty = temp('empty');
    const none = command('--registry', empty);
    assert.equal(none.code, 1);
    assert.match(none.stderr, /No index\.json in /);
    assert.deepEqual(tree(empty), []);
  });
});
