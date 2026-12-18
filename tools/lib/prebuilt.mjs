// The prebuilt JavaScript: the library as plain .js files that a web page loads with a script tag and no build step.
// TypeScript stays the only source. Everything here is made by esbuild from the source files, is written under dist/
// and is never committed. The same tree always gives the same bytes.
//
// One folder, v<major>/ (v0 for every 0.x version), holds the same code in two forms. A published registry carries it as
// dist/v<major>/, so a page writes https://openvfx.ai/registry/dist/v0/openvfx.all.js. The folder is named after the
// major version, not the exact one, because it is rewritten by every release: an address a page wrote keeps working.
//   modules   core/index.js, hosts/<name>.js, themes/<name>.js, elements/index.js, events/<name>.js,
//             effects/<category>/<name>.js and effects/index.js: ES modules at the paths of their source files. They
//             share one copy of the core through the files in chunks/. A page on another site can import them only
//             when the server answers with access-control-allow-origin.
//   classic   openvfx.js defines the global OpenVFX (every host, theme and element, the bindings, the sound and feel
//             hosts, what core/index.ts exports, and find, load and play, which find effects by words in the
//             registry's keyword index and add their scripts on demand) with an empty OpenVFX.EFFECTS list. Each
//             classic/effects/<category>/<name>.js adds one effect to that list, using the core already in the page.
//             openvfx.all.js is the runtime with every effect already in the list. These are plain script tags: they
//             need no header from the server and they work in a page opened from disk.
//   manifest.json   every file with its size, its gzipped size, its sha256 and its Subresource Integrity value, and
//                   for a module the chunks it loads.
//   package.json    the name, version and licence of the repository's own package.json, so the folder is a package.
//   llms.txt        a local Canvas 2D example and a compact index of the effects in this build.
//
// The files are found by scanning the source folders, so a new host, theme or effect appears with no change here.
//   buildPrebuilt()          every file in memory
//   writePrebuilt(dir)       write them to <dir>/v<major>/ (node tools/registry.mjs --out <registry> --js calls this
//                            with <registry>/dist)
//   verifyPrebuilt(dir)      compare that folder with what this tree builds, writing nothing
// The command is tools/prebuilt.mjs.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';
import { ROOT, effectFiles, effectIndexSource } from './effects.mjs';
import { readRoles } from './role-record.mjs';

export const FORMAT = 1;
/** The global a classic script defines. */
export const GLOBAL = 'OpenVFX';
/** The folder of a published registry that holds the prebuilt files: <registry>/dist/v<major>/. */
export const PREBUILT_DIR = 'dist';
/** The folder of one major version: v0 for 0.1.0. Letters and digits only, so every static host and manifest takes it. */
export const lineOf = (version) => `v${String(version).split('.')[0]}`;
/** A published registry's address for the prebuilt files of a version: <registry>dist/v<major>/. */
export const prebuiltBase = (registry, version) => `${String(registry).replace(/\/?$/, '/')}${PREBUILT_DIR}/${lineOf(version)}/`;

/** esbuild wants an output folder to name its files after. Nothing is ever written there. */
const OUT = join(ROOT, 'dist', '.prebuilt');
const posix = (path) => path.split(sep).join('/');
const jsOf = (file) => file.replace(/\.ts$/, '.js');
const sha = (algorithm, data, encoding) => createHash(algorithm).update(data).digest(encoding);

/** Sorted repository paths of the source files directly in a folder: no tests, no declaration files. */
function sourcesIn(dir) {
  const full = join(ROOT, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.ts') && !e.name.endsWith('.test.ts') && !e.name.endsWith('.d.ts'))
    .map((e) => `${dir}/${e.name}`)
    .sort();
}

/** The source files that are published, by group. Each becomes a module at its own path with .js. */
export function prebuiltSources() {
  return {
    core: ['core/index.ts'],
    hosts: sourcesIn('hosts'),
    themes: sourcesIn('themes'),
    elements: sourcesIn('elements'),
    events: sourcesIn('events'),
    effects: effectFiles(),
  };
}

/** The files whose exports make up the global OpenVFX: everything but the effects. */
const runtimeFiles = (src) => [...src.core, ...src.hosts, ...src.themes, ...src.elements, ...src.events];

function packageInfo() {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?$/.test(String(pkg.version))) throw new Error(`package.json: the version "${pkg.version}" cannot name a folder`);
  return pkg;
}

/** What every build here shares. Output is ASCII only, so a page with no charset still reads it correctly. */
const shared = (version) => ({
  absWorkingDir: ROOT, bundle: true, write: false, minify: true, target: 'es2022', legalComments: 'none', logLevel: 'silent',
  // Node prints the entire failing line on an uncaught error. Bound the source excerpt
  // for both module imports and inspection of a classic bundle in a VM.
  lineLimit: 512,
  banner: { js: `/* OpenVFX ${version}, zlib licence, https://openvfx.ai/ */` },
});

function failed(error, what) {
  const lines = (error?.errors ?? []).map((e) => `${e.location ? `${e.location.file}:${e.location.line}: ` : ''}${e.text}`);
  return new Error(`The prebuilt ${what} did not build:\n${lines.length > 0 ? lines.join('\n') : String(error?.message ?? error)}`);
}

/**
 * The rules every build here follows. No file may import a package, because a prebuilt file runs alone. And no file
 * may import the effect list: a host takes its effects as an argument, and a file that imported the list would carry
 * a copy of every effect.
 */
function sourcePlugin() {
  const index = join(ROOT, 'effects', 'index.ts');
  return {
    name: 'openvfx-source',
    setup(b) {
      // A virtual entry wraps the module's export, not its source. The same entry serves standalone
      // ESM imports, the all-in-one runtime, and classic scripts linked to the page's core.
      b.onResolve({ filter: /^(?:\.\/)?effects\/.+\.ts$/ }, (args) => {
        if (args.namespace === 'role-entry') return;
        const path = args.path.replace(/^\.\//, '');
        const { roles } = readRoles(ROOT, path);
        if (roles) return { path, namespace: 'role-entry', pluginData: roles };
      });
      b.onLoad({ filter: /.*/, namespace: 'role-entry' }, ({ path, pluginData }) => ({
        contents: `import def from './${path}'; export * from './${path}';\n` +
          `import { withRoles } from './core/define.ts'; export default withRoles(def, ${JSON.stringify(pluginData)});`,
        loader: 'js', resolveDir: ROOT,
      }));
      b.onResolve({ filter: /(?:^|[\\/])index\.ts$/ }, (args) => {
        if (args.kind === 'entry-point' || resolve(args.resolveDir || ROOT, args.path) !== index) return undefined;
        return { errors: [{ text: `${posix(relative(ROOT, args.importer))} imports effects/index.ts. A published file takes its effects as an argument.` }] };
      });
      b.onResolve({ filter: /^[^./]/ }, (args) => {
        if (args.kind === 'entry-point' || args.namespace !== 'file' || /^[A-Za-z]:[\\/]/.test(args.path)) return undefined;
        return { errors: [{ text: `${posix(relative(ROOT, args.importer))} imports the package "${args.path}". A prebuilt file runs with no package: take what it needs as an argument, as the three.js hosts do.` }] };
      });
    },
  };
}

/** The ES modules: one per published source file, sharing code through chunks. Returns the files and the metafile. */
async function buildModules(src, version) {
  const entries = [...runtimeFiles(src), ...src.effects];
  let result;
  try {
    result = await build({
      ...shared(version), format: 'esm', splitting: true, metafile: true, outdir: OUT, chunkNames: 'chunks/[name]-[hash]',
      entryPoints: entries.map((file) => ({ in: file, out: file.replace(/\.ts$/, '') })),
      plugins: [sourcePlugin()],
    });
  } catch (error) {
    throw failed(error, 'modules');
  }
  const files = new Map(result.outputFiles.map((f) => [posix(relative(OUT, f.path)), Buffer.from(f.contents)]));
  const key = (path) => posix(relative(ROOT, join(OUT, path)));
  const outputs = result.metafile.outputs;
  /** Every other file a module loads, directly or through a chunk: what a page fetches besides the file it names. */
  const needs = (path) => {
    const seen = new Set();
    const visit = (at) => {
      for (const i of outputs[at]?.imports ?? []) {
        if (i.external || seen.has(i.path)) continue;
        seen.add(i.path);
        visit(i.path);
      }
    };
    visit(key(path));
    return [...seen].map((p) => posix(relative(OUT, join(ROOT, p)))).sort();
  };
  const exportsOf = (file) => outputs[key(jsOf(file))]?.exports ?? [];
  return { files, entries, needs, exportsOf, inputs: result.metafile.inputs };
}

/**
 * effects/index.js, the list of every effect. It imports each effect's own module, so an effect's code stays in the
 * one file a page names for it and the list adds no copy.
 */
async function buildEffectList(src, version) {
  try {
    const result = await build({
      ...shared(version), format: 'esm', outfile: join(OUT, 'effects', 'index.js'),
      stdin: { contents: effectIndexSource(src.effects), resolveDir: join(ROOT, 'effects'), loader: 'ts', sourcefile: 'index.ts' },
      plugins: [{
        name: 'openvfx-effect-list',
        setup(b) {
          b.onResolve({ filter: /^\.\/.+\.ts$/ }, (args) => ({ path: jsOf(args.path), external: true }));
        },
      }],
    });
    return Buffer.from(result.outputFiles[0].contents);
  } catch (error) {
    throw failed(error, 'effect list');
  }
}

/**
 * The core files that effects and shapes import, each with the names it exports. A classic effect script takes
 * these from the runtime already in the page, so it carries no copy of the core.
 */
async function linkedCore(src, version, inputs) {
  const wanted = new Set(['core/index.ts', 'core/define.ts']); // role entries link withRoles directly
  for (const [path, input] of Object.entries(inputs)) {
    if (!path.startsWith('effects/') && !path.startsWith('shapes/') && !path.startsWith('blocks/')) continue;
    for (const i of input.imports) if (i.path.startsWith('core/')) wanted.add(i.path);
  }
  const files = [...wanted].sort();
  let result;
  try {
    result = await build({
      ...shared(version), minify: false, format: 'esm', splitting: true, metafile: true, outdir: OUT,
      entryPoints: files.map((file) => ({ in: file, out: file.replace(/\.ts$/, '') })),
      plugins: [sourcePlugin()],
    });
  } catch (error) {
    throw failed(error, 'core');
  }
  const linked = new Map();
  for (const file of files) linked.set(file, [...result.metafile.outputs[posix(relative(ROOT, join(OUT, jsOf(file))))].exports].sort());
  return linked;
}

/** The source of the classic runtime: every runtime file's exports, the effect list and what effect scripts link to. */
function runtimeSource(src, version, linked, effects) {
  const all = effects.length > 0;
  const cores = [...linked.keys()];
  const folder = `${PREBUILT_DIR}/${lineOf(version)}/`;
  return [
    ...cores.map((file, i) => `import * as core${i} from './${file}';`),
    ...effects.map((file, i) => `import effect${i} from './${file}';`),
    ...runtimeFiles(src).map((file) => `export * from './${file}';`),
    "import { createKeywords as openvfxKeywords } from './hosts/lib/keywords.ts';",
    "import { THEMES as openvfxThemes } from './themes/index.ts';",
    "import { ELEMENTS as openvfxElements } from './elements/index.ts';",
    `if (globalThis.${GLOBAL} && globalThis.${GLOBAL}._prebuilt) throw new Error(${JSON.stringify(`OpenVFX: the runtime was loaded twice on this page. Keep one script tag for it: openvfx.js with the effect scripts after it, or openvfx.all.js alone.`)});`,
    `export const VERSION = ${JSON.stringify(version)};`,
    `export const EFFECTS = [${effects.map((_, i) => `effect${i}`).join(', ')}];`,
    '// Effects by words: find(words), load(id) and play(fx, words, options), reading the registry\'s keyword index',
    '// (hosts/lib/keywords.ts). Where this script was loaded from says where the index and the effect scripts are.',
    "const keywords = openvfxKeywords({ effects: EFFECTS, themes: openvfxThemes, elements: openvfxElements, from: typeof document === 'object' && document && document.currentScript && document.currentScript.src || undefined });",
    'export const find = keywords.find;',
    'export const load = keywords.load;',
    'export const play = keywords.play;',
    `const cores = { ${cores.map((file, i) => `${JSON.stringify(file)}: core${i}`).join(', ')} };`,
    '// What an effect script links to. Not for a game to call.',
    'export const _prebuilt = {',
    '  from(file) {',
    '    const core = cores[file];',
    '    return (name) => {',
    `      if (!core || !(name in core)) throw new Error('OpenVFX: an effect script needs "' + name + '" from ' + file + ', which the runtime on this page does not have. Load the runtime and the effect scripts from the same ${folder} folder, and reload the page without the cache if they already are.');`,
    '      return core[name];',
    '    };',
    '  },',
    '  add(def, script, built) {',
    `    if (built !== VERSION) throw new Error('OpenVFX: ' + script + ' was built for version ' + built + ' and the runtime on this page is version ' + VERSION + '. Load both from the same ${folder} folder.');`,
    '    if (EFFECTS.some((e) => e.id === def.id)) {',
    all
      ? `      throw new Error('OpenVFX: the effect "' + def.id + '" is already loaded, because openvfx.all.js holds every effect. Remove the script tag for ' + script + ', or load openvfx.js in place of openvfx.all.js.');`
      : `      throw new Error('OpenVFX: the effect "' + def.id + '" is already loaded, so ' + script + ' was loaded twice. Remove one of its script tags.');`,
    '    }',
    '    EFFECTS.push(def);',
    '  },',
    '};',
    '',
  ].join('\n');
}

/** One classic runtime: openvfx.js when `effects` is empty, openvfx.all.js when it lists every effect. */
async function buildRuntime(src, version, linked, effects) {
  const name = effects.length > 0 ? 'openvfx.all.js' : 'openvfx.js';
  try {
    const result = await build({
      ...shared(version), format: 'iife', globalName: GLOBAL, outfile: join(OUT, name),
      stdin: { contents: runtimeSource(src, version, linked, effects), resolveDir: ROOT, loader: 'ts', sourcefile: name.replace(/\.js$/, '.ts') },
      plugins: [sourcePlugin()],
    });
    return Buffer.from(result.outputFiles[0].contents);
  } catch (error) {
    throw failed(error, name);
  }
}

/** What an effect script says when it is loaded with no runtime in the page. */
export const beforeRuntimeMessage = (script, version) => `OpenVFX: ${script} was loaded before the runtime. Put a script tag for openvfx.js, from the same ${PREBUILT_DIR}/${lineOf(version)}/ folder, above it. Or load openvfx.all.js alone: it already holds every effect.`;

/**
 * Builds the classic effect scripts. An effect's imports from core/ are taken from the global the runtime defined;
 * its shapes are built into the script. Anything else an effect or a shape imports is refused, because it would put a
 * second copy of the runtime's code into the page.
 */
function classicPlugin(version, linked) {
  return {
    name: 'openvfx-classic',
    setup(b) {
      b.onResolve({ filter: /^classic-effect:/ }, (args) => ({ path: args.path.slice('classic-effect:'.length), namespace: 'classic-effect' }));
      b.onLoad({ filter: /.*/, namespace: 'classic-effect' }, (args) => ({
        // The guard comes first, so a page with no runtime gets its message before the effect asks for the core.
        contents: `import { add } from 'classic-guard:${args.path}';\nimport def from './${args.path}';\nadd(def);\n`,
        resolveDir: ROOT, loader: 'js',
      }));
      b.onResolve({ filter: /^classic-guard:/ }, (args) => ({ path: args.path.slice('classic-guard:'.length), namespace: 'classic-guard' }));
      b.onLoad({ filter: /.*/, namespace: 'classic-guard' }, (args) => {
        const script = `classic/${jsOf(args.path)}`;
        return {
          contents: [
            `const runtime = globalThis.${GLOBAL};`,
            `if (!runtime || !runtime._prebuilt) throw new Error(${JSON.stringify(beforeRuntimeMessage(script, version))});`,
            `export const add = (def) => runtime._prebuilt.add(def, ${JSON.stringify(script)}, ${JSON.stringify(version)});`,
            '',
          ].join('\n'),
          loader: 'js',
        };
      });
      b.onResolve({ filter: /\.ts$/ }, (args) => {
        if (!['file', 'classic-effect', 'role-entry'].includes(args.namespace)) return undefined;
        const path = posix(relative(ROOT, resolve(args.resolveDir, args.path)));
        if (path.startsWith('core/')) return { path, namespace: 'classic-core' };
        if (path.startsWith('shapes/') || path.startsWith('blocks/') || path.startsWith('effects/')) return undefined;
        return { errors: [{ text: `${posix(relative(ROOT, args.importer))} imports ${path}. An effect imports only core/, blocks/ and shapes/.` }] };
      });
      b.onLoad({ filter: /.*/, namespace: 'classic-core' }, (args) => {
        const names = linked.get(args.path);
        if (!names) return { errors: [{ text: `${args.path} is imported by an effect or a shape, and the runtime does not hold it` }] };
        // Each name is read by a call marked pure, so a script keeps only the names its effect uses. The reader's own
        // name must not be one of the core's.
        let take = 'take';
        while (names.includes(take)) take = `_${take}`;
        return {
          contents: [
            `const ${take} = globalThis.${GLOBAL}._prebuilt.from(${JSON.stringify(args.path)});`,
            ...names.map((n) => (n === 'default' ? `export default /* @__PURE__ */ ${take}("default");` : `export const ${n} = /* @__PURE__ */ ${take}(${JSON.stringify(n)});`)),
            '',
          ].join('\n'),
          loader: 'js',
        };
      });
    },
  };
}

async function buildClassicEffects(src, version, linked) {
  if (src.effects.length === 0) return new Map();
  try {
    const result = await build({
      ...shared(version), format: 'iife', outdir: OUT,
      entryPoints: src.effects.map((file) => ({ in: `classic-effect:${file}`, out: `classic/${file.replace(/\.ts$/, '')}` })),
      plugins: [classicPlugin(version, linked), sourcePlugin()],
    });
    return new Map(result.outputFiles.map((f) => [posix(relative(OUT, f.path)), Buffer.from(f.contents)]));
  } catch (error) {
    throw failed(error, 'classic effect scripts');
  }
}

/**
 * Hold built scripts to ASCII. esbuild escapes text outside ASCII in strings, names and templates, but leaves it as it
 * is inside a regular expression literal, where an effect may well write a range of letters. There each such character
 * is written as a \u escape, which means the same with or without the u or v flag (a character outside the BMP becomes
 * its two surrogate escapes, which a u or v pattern reads as one character). Text outside ASCII anywhere else, such as
 * in the raw text of a tagged template, cannot be escaped without changing what it means, so it stops the build.
 */
async function asciiOnly(files) {
  const outside = /[^\x00-\x7f]/;
  const out = new Map();
  let ts;
  for (const [path, bytes] of files) {
    const code = bytes.toString('utf8');
    if (!path.endsWith('.js') || !outside.test(code)) {
      out.set(path, bytes);
      continue;
    }
    ts ??= (await import('typescript')).default;
    const tree = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
    const patterns = [];
    const visit = (node) => {
      if (node.kind === ts.SyntaxKind.RegularExpressionLiteral) patterns.push([node.getStart(tree), node.end]);
      else ts.forEachChild(node, visit);
    };
    visit(tree);
    let fixed = '';
    let at = 0;
    for (const [start, end] of patterns) {
      // An odd run of backslashes before the character escapes it (`\x` is `x` in a pattern without the u flag), so one
      // backslash goes with it; an even run is escaped backslashes, and stays.
      const escaped = code.slice(start, end).replace(/(\\*)([^\x00-\x7f])/g, (_, slashes, ch) =>
        `${slashes.slice(slashes.length % 2)}\\u${ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`);
      fixed += code.slice(at, start) + escaped;
      at = end;
    }
    fixed += code.slice(at);
    const left = fixed.search(outside);
    if (left >= 0) {
      throw new Error(`The prebuilt ${path} holds text outside ASCII that cannot be escaped without changing what it means, near: ${JSON.stringify(fixed.slice(Math.max(0, left - 40), left + 20))}. Write it as a \\u escape in the source.`);
    }
    out.set(path, Buffer.from(fixed));
  }
  return out;
}

/** Run classic scripts in a fresh context with no browser in it, and return the global they define. */
export function runClassic(scripts) {
  const context = vm.createContext({ console });
  for (const [name, code] of scripts) vm.runInContext(String(code), context, { filename: name });
  return context[GLOBAL];
}

/**
 * The global must hold every name the runtime's files export. `export *` silently drops a name that two files export
 * with different meanings, so the built runtime is run once here and its names are counted.
 */
function checkGlobal(src, modules, runtime, all, effects) {
  const owners = new Map();
  for (const file of runtimeFiles(src)) for (const name of modules.exportsOf(file)) owners.set(name, [...(owners.get(name) ?? []), file]);
  const own = ['VERSION', 'EFFECTS', '_prebuilt', 'find', 'load', 'play'];
  const taken = own.filter((name) => owners.has(name));
  if (taken.length > 0) throw new Error(`The classic runtime keeps ${taken.map((n) => `"${n}"`).join(', ')} for itself, and ${taken.map((n) => owners.get(n).join(', ')).join(', ')} exports the same name. Rename the export.`);
  for (const [name, code] of [['openvfx.js', runtime], ['openvfx.all.js', all]]) {
    let global;
    try {
      global = runClassic([[name, code]]);
    } catch (error) {
      // The context has no window and no document, as Node has none: a file may reach for them only when it is used.
      throw new Error(`${name} does not load outside a browser: ${error instanceof Error ? error.message : String(error)}. A runtime file must not touch window or document until one of its functions is called.`);
    }
    const has = new Set(Object.keys(global ?? {}));
    const missing = [...owners.keys()].filter((n) => !has.has(n)).sort();
    if (missing.length > 0) {
      throw new Error(`${name}: the global ${GLOBAL} cannot hold ${missing.map((n) => `"${n}" (${owners.get(n).join(', ')})`).join(', ')}: more than one file exports the name with a different meaning. Rename one of them.`);
    }
    const extra = [...has].filter((n) => !owners.has(n) && !own.includes(n)).sort();
    if (extra.length > 0) throw new Error(`${name}: the global ${GLOBAL} holds names no runtime file exports: ${extra.join(', ')}`);
    const want = name === 'openvfx.js' ? 0 : effects;
    if (global.EFFECTS.length !== want) throw new Error(`${name}: ${GLOBAL}.EFFECTS holds ${global.EFFECTS.length} effects, expected ${want}`);
  }
}

/** The registry's revision: one hash over every source file the registry names. */
async function registryRevision() {
  const { buildRegistry } = await import('./registry.mjs');
  return (await buildRegistry()).index.revision;
}

function packageText(pkg) {
  const out = { name: pkg.name, version: pkg.version };
  // Whether the package may be published is the repository's decision, so its `private` mark is carried over as it is.
  if (pkg.private) out.private = true;
  for (const field of ['description', 'license', 'homepage', 'repository']) if (pkg[field] !== undefined) out[field] = pkg[field];
  return `${JSON.stringify({ ...out, type: 'module', main: 'core/index.js', unpkg: 'openvfx.all.js', jsdelivr: 'openvfx.all.js' }, null, 2)}\n`;
}

/** One searchable line per category. Use the same IDs as the manifest and the same example as the docs. */
function offlineGuide(effects) {
  const example = readFileSync(join(ROOT, 'docs/OFFLINE.md'), 'utf8').replace(/\r\n?/g, '\n').trimEnd();
  const ids = effects.map(e => e.id).sort();
  const groups = Object.groupBy(ids, id => id.split('.')[0]);
  const lines = Object.values(groups).map(group => group.join(' '));
  return [example, '', `## ${ids.length} effect IDs in openvfx.all.js`, '', ...lines, ''].join('\n');
}

/**
 * Build every prebuilt file in memory. `files` maps a path inside v<major>/ to its bytes, manifest.json included.
 * `revision` is the registry's revision when the caller already has it (the site build does); otherwise it is worked
 * out here, which builds the registry in memory.
 */
export async function buildPrebuilt({ revision } = {}) {
  const pkg = packageInfo();
  const version = pkg.version;
  const src = prebuiltSources();
  const modules = await buildModules(src, version);
  const linked = await linkedCore(src, version, modules.inputs);
  const [list, runtime, all, effects] = await Promise.all([
    buildEffectList(src, version),
    buildRuntime(src, version, linked, []),
    buildRuntime(src, version, linked, src.effects),
    buildClassicEffects(src, version, linked),
  ]);
  const files = await asciiOnly(new Map([
    ...modules.files, ['effects/index.js', list], ...effects, ['openvfx.js', runtime], ['openvfx.all.js', all],
  ]));
  checkGlobal(src, modules, files.get('openvfx.js'), files.get('openvfx.all.js'), src.effects.length);

  const entries = src.effects.map((file) => ({
    id: file.replace(/^effects\//, '').replace(/\.ts$/, '').replace('/', '.'),
    module: jsOf(file), classic: `classic/${jsOf(file)}`,
  }));
  files.set('package.json', Buffer.from(packageText(pkg)));
  files.set('llms.txt', Buffer.from(offlineGuide(entries)));
  const moduleEntries = new Set(modules.entries.map(jsOf));
  const effectModules = src.effects.map(jsOf);
  const needsOf = (path) => {
    if (path === 'effects/index.js') return [...new Set(effectModules.flatMap((p) => [p, ...modules.needs(p)]))].sort();
    return moduleEntries.has(path) || path.startsWith('chunks/') ? modules.needs(path) : [];
  };
  const listed = [...files.keys()].sort().map((path) => {
    const bytes = files.get(path);
    const entry = { path, bytes: bytes.length, gzip: gzipSync(bytes, { level: 9 }).length, sha256: sha('sha256', bytes, 'hex'), integrity: `sha384-${sha('sha384', bytes, 'base64')}` };
    const needs = needsOf(path);
    return needs.length > 0 ? { ...entry, needs } : entry;
  });
  const manifest = {
    format: FORMAT, name: pkg.name, version, revision: revision ?? await registryRevision(),
    base: prebuiltBase(`${String(pkg.homepage ?? '').replace(/\/?$/, '/')}registry/`, version),
    global: GLOBAL,
    effects: entries,
    files: listed,
  };
  files.set('manifest.json', Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`));
  return { version, revision: manifest.revision, manifest, files: new Map([...files].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) };
}

/** Every file under a folder, as sorted paths with forward slashes. */
function filesUnder(dir, prefix = '') {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? filesUnder(join(dir, e.name), `${prefix}${e.name}/`) : [`${prefix}${e.name}`]))
    .sort();
}

/**
 * Write the prebuilt files to <outDir>/v<major>/, replacing what an earlier run left there. Other major versions in
 * <outDir> are left alone. Returns { dir, version, revision, manifest, files }.
 */
export async function writePrebuilt(outDir, options = {}) {
  const built = await buildPrebuilt(options);
  const dir = join(outDir, lineOf(built.version));
  if (existsSync(dir)) {
    // Only a folder this tool wrote is cleared: a manifest marks it.
    if (readdirSync(dir).length > 0 && !existsSync(join(dir, 'manifest.json'))) throw new Error(`${dir} exists and was not written by tools/prebuilt.mjs (it has no manifest.json). Remove it or choose another folder.`);
    rmSync(dir, { recursive: true, force: true });
  }
  for (const [path, bytes] of built.files) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), bytes);
  }
  return { dir, ...built };
}

/**
 * Compare <outDir>/v<major>/ with what this tree builds, writing nothing. Returns { dir, version, problems }:
 * one line for each file that is missing, different or no longer built.
 */
export async function verifyPrebuilt(outDir, options = {}) {
  const built = await buildPrebuilt(options);
  const dir = join(outDir, lineOf(built.version));
  const problems = [];
  for (const [path, bytes] of built.files) {
    const full = join(dir, path);
    if (!existsSync(full)) problems.push(`${path} is missing`);
    else if (!readFileSync(full).equals(bytes)) problems.push(`${path} differs from what this tree builds`);
  }
  for (const path of filesUnder(dir)) if (!built.files.has(path)) problems.push(`${path} is no longer built`);
  return { dir, version: built.version, revision: built.revision, problems };
}

/** The bytes a page downloads for these files and every chunk they load, each file counted once. */
export function costOf(manifest, paths) {
  const byPath = new Map(manifest.files.map((f) => [f.path, f]));
  const all = new Set();
  for (const path of paths) {
    const file = byPath.get(path);
    if (!file) throw new Error(`${path} is not in the manifest`);
    all.add(path);
    for (const need of file.needs ?? []) all.add(need);
  }
  const list = [...all].sort().map((p) => byPath.get(p));
  return { files: list.length, bytes: list.reduce((n, f) => n + f.bytes, 0), gzip: list.reduce((n, f) => n + f.gzip, 0) };
}

/** The headline sizes: the classic files, the smallest and largest effect, the chunks, and what a first page pays. */
export function sizesOf(manifest) {
  const byPath = new Map(manifest.files.map((f) => [f.path, f]));
  const pick = (path) => ({ path, bytes: byPath.get(path).bytes, gzip: byPath.get(path).gzip });
  const ends = (paths) => {
    const sorted = paths.map(pick).sort((a, b) => a.bytes - b.bytes || (a.path < b.path ? -1 : 1));
    return sorted.length > 0 ? { smallest: sorted[0], largest: sorted[sorted.length - 1] } : null;
  };
  const chunks = manifest.files.filter((f) => f.path.startsWith('chunks/'));
  const start = ['hosts/canvas.js', 'themes/neon.js', 'events/bindings.js'].filter((p) => byPath.has(p));
  const moduleEnds = ends(manifest.effects.map((e) => e.module));
  const classicEnds = ends(manifest.effects.map((e) => e.classic));
  const page = (effect) => ({ modules: { effect: effect.module, ...costOf(manifest, [...start, effect.module]) }, classic: { effect: effect.classic, ...costOf(manifest, ['openvfx.js', effect.classic]) } });
  const effectOf = (path) => manifest.effects.find((e) => e.module === path || e.classic === path);
  return {
    runtime: pick('openvfx.js'),
    all: pick('openvfx.all.js'),
    classicEffects: classicEnds,
    moduleEffects: moduleEnds,
    chunks: { files: chunks.length, bytes: chunks.reduce((n, f) => n + f.bytes, 0), gzip: chunks.reduce((n, f) => n + f.gzip, 0), list: chunks.map((f) => pick(f.path)) },
    total: { files: manifest.files.length, bytes: manifest.files.reduce((n, f) => n + f.bytes, 0) },
    // A first page: the canvas host, the neon theme, the bindings and one effect.
    firstPage: moduleEnds ? { start, smallest: page(effectOf(moduleEnds.smallest.path)), largest: page(effectOf(moduleEnds.largest.path)) } : null,
  };
}
