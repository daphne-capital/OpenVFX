// The plain JavaScript mirror of a registry: every TypeScript file the registry publishes, converted to JavaScript by
// the TypeScript compiler, and a second registry beside it (index.json, runtime.json, effects/<id>.json) with the same
// shapes, whose paths end in .js and whose checksums, sizes and hashes are those of the JavaScript files. It is what
// `node vfx.mjs add --js` installs for a game with no build step. TypeScript stays the only source: the mirror is
// generated, never edited and never committed. Run it with node tools/plain.mjs; tools/plain.test.mjs tests it.
//
// The mirror of the registry in <dir> is written to <dir>/js/:
//   js/index.json, js/runtime.json, js/effects/<id>.json   the registry, for JavaScript
//   js/files/<path>.js                                      the files it names
//   js/sources.json                                         which TypeScript file, with which checksum, each came from
// Which files there are is read from the registry itself (tools/lib/registry.mjs decides that), so there is no second
// list here. Same registry in, byte-identical mirror out: no dates, LF line ends, the compiler pinned by the lockfile.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import ts from 'typescript';
import { checkPath, withPartRoles } from '../vfx.mjs';
import { ROOT } from './effects.mjs';
import { FORMAT, contentHash, sha256 } from './registry.mjs';

/** The folder of the mirror inside a registry, and the word its index.json and a lock file carry for it. */
export const PLAIN_DIR = 'js';
export const PLAIN_LANGUAGE = 'js';
/** The one file of the mirror the TypeScript registry has no counterpart for. */
export const SOURCES = 'sources.json';

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

/** A registry path as it is named in the mirror: `core/player.ts` is `core/player.js`; any other file keeps its name. */
export const jsPath = (path) => (path.endsWith('.ts') ? `${path.slice(0, -3)}.js` : path);

// ---------------------------------------------------------------- TypeScript to JavaScript

let options = null;
/** The repository's own compiler options (tsconfig.json), changed only as far as writing JavaScript needs. */
export function compilerOptions() {
  if (!options) {
    const raw = JSON.parse(readFileSync(join(ROOT, 'tsconfig.json'), 'utf8')).compilerOptions;
    const converted = ts.convertCompilerOptionsFromJson(raw, ROOT);
    if (converted.errors.length > 0) throw new Error(`tsconfig.json: ${ts.flattenDiagnosticMessageText(converted.errors[0].messageText, '\n')}`);
    options = {
      ...converted.options,
      noEmit: false,
      // './rng.ts' becomes './rng.js' in every import the compiler writes.
      rewriteRelativeImportExtensions: true,
      newLine: ts.NewLineKind.LineFeed,
      removeComments: false,
      declaration: false,
      sourceMap: false,
      inlineSourceMap: false,
      inlineSources: false,
    };
  }
  return options;
}

/**
 * One TypeScript file as the compiler writes it in JavaScript. Each file is converted by itself: the repository's
 * rules (verbatimModuleSyntax, erasableSyntaxOnly) mean no file needs another to be converted, and the result is the
 * same text a whole-program `tsc` writes.
 */
export function transpile(path, source) {
  if (path.endsWith('.d.ts')) throw new Error(`${path} is a declaration file: it has no JavaScript, so the mirror cannot hold it`);
  const result = ts.transpileModule(source, { compilerOptions: compilerOptions(), fileName: path, reportDiagnostics: true });
  const errors = (result.diagnostics ?? []).filter((d) => d.category === ts.DiagnosticCategory.Error);
  if (errors.length > 0) throw new Error(`${path} does not convert to JavaScript: ${ts.flattenDiagnosticMessageText(errors[0].messageText, '\n')}`);
  return result.outputText;
}

/** Every comment in a JavaScript text as { pos, end }, in order. Found by the compiler's parser, not by a pattern. */
export function commentRanges(js, name = 'file.js') {
  const file = ts.createSourceFile(name, js, ts.ScriptTarget.ES2022, false, ts.ScriptKind.JS);
  const found = new Map();
  const note = (ranges) => {
    for (const r of ranges ?? []) found.set(r.pos, r.end);
  };
  const visit = (node) => {
    // A doc comment is one comment; its inner nodes are not tokens of the code.
    if (node.kind >= ts.SyntaxKind.FirstJSDocNode && node.kind <= ts.SyntaxKind.LastJSDocNode) return;
    const children = node.getChildren(file);
    if (children.length > 0) {
      children.forEach(visit);
      return;
    }
    note(ts.getLeadingCommentRanges(js, node.pos));
    note(ts.getTrailingCommentRanges(js, node.end));
  };
  visit(file);
  return [...found].sort((a, b) => a[0] - b[0]).map(([pos, end]) => ({ pos, end }));
}

/** An import written inside a comment: `from './x.ts'`, `import './x.ts'` or `import('./x.ts')`, relative paths only. */
const COMMENT_IMPORT = /\b(from\s*|import\s*\(?\s*)(['"])(\.{1,2}\/[^'"\n]*?)(?<!\.d)\.ts\2/g;

/**
 * The compiler rewrites the imports of the code and leaves comments alone, so the examples in the file headers
 * (`import { mountCanvas } from './vfx/hosts/canvas.ts';`) would still name TypeScript files. This rewrites those, and
 * nothing outside a comment. Prose that only mentions a file ("see core/types.ts") is left as it is.
 */
export function rewriteCommentImports(js, name = 'file.js') {
  let out = '';
  let at = 0;
  for (const { pos, end } of commentRanges(js, name)) {
    if (pos < at) continue;
    out += js.slice(at, pos) + js.slice(pos, end).replace(COMMENT_IMPORT, '$1$2$3.js$2');
    at = end;
  }
  return out + js.slice(at);
}

/** The JavaScript text of one TypeScript file of the registry, as the mirror holds it. */
export function toJavaScript(path, source) {
  return rewriteCommentImports(transpile(path, source), jsPath(path));
}

// ---------------------------------------------------------------- the mirror

/**
 * The mirror of one registry, as a map from the path inside js/ to the bytes of that file. `index`, `runtime` and
 * `records` (effect id to record) are the registry's parsed JSON; `read(file)` returns the bytes of a file entry
 * ({ path, sha256, bytes }). Nothing is written here.
 */
export function mirrorOf({ index, runtime, records, read }) {
  const out = new Map();
  const done = new Map();
  const taken = new Map();
  const sources = {};
  const convert = (file) => {
    let info = done.get(file.path);
    if (!info) {
      const path = checkPath(jsPath(file.path));
      if (taken.has(path)) throw new Error(`The registry names both ${taken.get(path)} and ${file.path}: they would be the same file, ${path}, in the mirror`);
      taken.set(path, file.path);
      const bytes = read(file);
      const data = file.path.endsWith('.ts') ? Buffer.from(toJavaScript(file.path, bytes.toString('utf8')), 'utf8') : bytes;
      info = { path, sha256: sha256(data), bytes: data.length };
      done.set(file.path, info);
      out.set(`files/${path}`, data);
      sources[path] = { from: file.path, sha256: file.sha256 };
    }
    return info;
  };

  const sets = {};
  for (const [name, set] of Object.entries(runtime.sets ?? {})) {
    const files = set.files.map(convert);
    sets[name] = { ...set, bytes: files.reduce((n, f) => n + f.bytes, 0), files };
  }
  const runtimeText = json({ ...runtime, sets });

  const hashes = new Map();
  for (const entry of index.effects) {
    const record = records.get(entry.id);
    if (!record) throw new Error(`The registry has no record for ${entry.id}`);
    const files = record.files.map(convert);
    const hash = contentHash(files);
    hashes.set(entry.id, hash);
    out.set(`effects/${entry.id}.json`, Buffer.from(json({ ...record, files, hash })));
  }

  // The same rule as the TypeScript registry: one revision over every file it names and the fetch tool, which is
  // the same file for both.
  const all = [...done.values()];
  if (index.tool) all.push({ path: 'tools/vfx.mjs', sha256: index.tool.sha256, bytes: index.tool.bytes });
  const changed = {
    revision: contentHash(all).slice(0, 16),
    registry: `${index.registry}${PLAIN_DIR}/`,
    counts: { ...index.counts, files: all.length, bytes: all.reduce((n, f) => n + f.bytes, 0) },
    runtime: { ...index.runtime, sha256: sha256(runtimeText) },
    // The tool is published once, beside the TypeScript registry's index.json: one folder up from this one.
    tool: index.tool ? { ...index.tool, path: `../${index.tool.path}` } : undefined,
    effects: index.effects.map((e) => ({ ...e, files: e.files.map(jsPath), hash: hashes.get(e.id) })),
  };
  const plain = {};
  for (const [key, value] of Object.entries(index)) {
    plain[key] = changed[key] ?? value;
    // The one field the TypeScript index does not have: how the fetch tool knows this registry holds JavaScript.
    if (key === 'revision') plain.language = PLAIN_LANGUAGE;
  }
  out.set('index.json', Buffer.from(json(plain)));
  out.set('runtime.json', Buffer.from(runtimeText));
  out.set(SOURCES, Buffer.from(json({
    format: FORMAT,
    // The revision of the TypeScript registry this mirror was made from.
    revision: index.revision,
    compiler: `typescript ${ts.version}`,
    files: Object.fromEntries(Object.keys(sources).sort().map((k) => [k, sources[k]])),
  })));
  return out;
}

/**
 * Read the registry in `registryDir` from the disk, in either layout: a published one (index.json with files/
 * beside it, as node tools/registry.mjs --out and the site build write) or a checkout's (registry/, with the files
 * in place one folder up). Every file is checked against the checksum the registry lists for it, so a mirror is never
 * made from files the registry does not describe.
 */
export function readRegistry(registryDir) {
  const dir = resolve(registryDir);
  const stale = `Run node tools/registry.mjs${dir === join(ROOT, 'registry') ? '' : ' (with --out for a published folder)'}, then this command again.`;
  const text = (rel) => {
    try {
      return readFileSync(join(dir, ...rel.split('/')));
    } catch {
      throw new Error(`No ${rel} in ${dir}. ${stale}`);
    }
  };
  const index = JSON.parse(text('index.json').toString('utf8'));
  if (index?.name !== 'openvfx' || index.format !== FORMAT || !Array.isArray(index.effects)) throw new Error(`${dir} is not an OpenVFX registry (format ${FORMAT})`);
  if (index.language) throw new Error(`${dir} is already a ${index.language} mirror: give the registry it was made from`);
  const fileRoot = existsSync(join(dir, 'files')) ? join(dir, 'files') : existsSync(join(dir, '..', 'core')) ? resolve(dir, '..') : null;
  if (!fileRoot) throw new Error(`${dir} has no files/ folder and is not the registry/ folder of a checkout`);
  const runtimeBytes = text('runtime.json');
  if (sha256(runtimeBytes) !== index.runtime?.sha256) throw new Error(`runtime.json in ${dir} does not match index.json: the registry is stale. ${stale}`);
  const records = new Map();
  for (const entry of index.effects) {
    const record = JSON.parse(text(`effects/${entry.id}.json`).toString('utf8'));
    if (record?.id !== entry.id || !Array.isArray(record.files) || contentHash(record.files) !== entry.hash) {
      throw new Error(`effects/${entry.id}.json in ${dir} does not match index.json: the registry is stale. ${stale}`);
    }
    records.set(entry.id, record);
  }
  const read = (file) => {
    let bytes;
    try {
      bytes = readFileSync(join(fileRoot, ...checkPath(file.path).split('/')));
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
      throw new Error(`${file.path} is named by the registry in ${dir} and is missing: the registry is stale. ${stale}`);
    }
    // Published files already carry the map. An ordinary checkout keeps effect sources untouched.
    if (fileRoot !== join(dir, 'files') && file.path.startsWith('effects/')) {
      const id = file.path.slice('effects/'.length, -3).replace('/', '.');
      bytes = withPartRoles(bytes, records.get(id)?.roles);
    }
    if (bytes.length !== file.bytes || sha256(bytes) !== file.sha256) {
      throw new Error(`${file.path} is not the file the registry in ${dir} lists (its checksum differs): the registry is stale. ${stale}`);
    }
    return bytes;
  };
  return { dir, index, runtime: JSON.parse(runtimeBytes.toString('utf8')), records, read };
}

/** The mirror of the registry in `registryDir`, in memory: path inside js/ to bytes. */
export function buildPlain(registryDir) {
  return mirrorOf(readRegistry(registryDir));
}

/** Every file under `dir`, as paths from it with forward slashes, sorted. */
function filesUnder(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
    .map((e) => relative(dir, join(e.parentPath, e.name)).replaceAll('\\', '/')).sort();
}

function onDisk(path) {
  try {
    return readFileSync(path);
  } catch {
    return null;
  }
}

/**
 * The files of the mirror in <registryDir>/js/ that differ from what the registry there gives now, and files in that
 * folder the mirror no longer has. Empty when the mirror is up to date. Writes nothing.
 */
export function stalePlain(registryDir) {
  const wanted = buildPlain(registryDir);
  const out = join(resolve(registryDir), PLAIN_DIR);
  const stale = [];
  for (const [path, bytes] of wanted) {
    const have = onDisk(join(out, ...path.split('/')));
    if (!have) stale.push(`${PLAIN_DIR}/${path} (missing)`);
    else if (!have.equals(bytes)) stale.push(`${PLAIN_DIR}/${path}`);
  }
  for (const path of filesUnder(out)) if (!wanted.has(path)) stale.push(`${PLAIN_DIR}/${path} (no longer generated)`);
  return stale;
}

function writeAtomic(path, bytes) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, bytes);
  renameSync(tmp, path);
}

/**
 * Write the plain JavaScript mirror of the registry in `registryDir` to `<registryDir>/js/`. `registryDir` is a
 * registry already on the disk: the folder node tools/registry.mjs --out wrote (the site build's dist/site/registry),
 * or a checkout's registry/. Only files that differ are written, and files the mirror no longer has are removed, so a
 * second run changes nothing. Refuses a js/ folder that holds something else. Returns where it wrote, how many files
 * the mirror has, which of them changed, and the mirror's revision.
 */
export function writePlain(registryDir) {
  const wanted = buildPlain(registryDir);
  const out = join(resolve(registryDir), PLAIN_DIR);
  const before = filesUnder(out);
  if (before.length > 0) {
    let ours = false;
    try {
      const previous = JSON.parse(readFileSync(join(out, 'index.json'), 'utf8'));
      ours = previous.name === 'openvfx' && previous.language === PLAIN_LANGUAGE;
    } catch {
      ours = false;
    }
    if (!ours) throw new Error(`${out} is not empty and is not a plain JavaScript mirror made by this tool; move it away first`);
  }
  const changed = [];
  for (const [path, bytes] of wanted) {
    const full = join(out, ...path.split('/'));
    if (onDisk(full)?.equals(bytes)) continue;
    writeAtomic(full, bytes);
    changed.push(path);
  }
  for (const path of before) {
    if (wanted.has(path)) continue;
    rmSync(join(out, ...path.split('/')));
    changed.push(`${path} (removed)`);
  }
  const index = JSON.parse(wanted.get('index.json').toString('utf8'));
  return { out, count: wanted.size, changed, revision: index.revision, index };
}
