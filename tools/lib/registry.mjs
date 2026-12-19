// Builds the registry: what an agent or the fetch tool (tools/vfx.mjs) needs to find, install and verify effects.
// Everything here is derived from the code on disk, so the same tree always gives byte-identical output.
// Shared runtime sets are found by following real import statements, never from a hand-kept list.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, effectFiles, effectIndexSource } from './effects.mjs';
import { readKinds } from './kinds.mjs';
import { FIELD_PATH_NAMES } from '../../core/field-paths.ts';
import { VOLUME_SHEETS } from '../../core/volume.ts';
import { shipped } from './simbake-presets.mjs';
import { readRoles } from './role-record.mjs';
import { prebuiltBase } from './prebuilt.mjs';
import { qualityOf, readTags } from './records.mjs';
import { phraseLanguages, readPhrases } from './i18n.mjs';
import { searchFit } from './search-fit.mjs';
import { stripComments } from './scan.mjs';
import { BUILD_URL, variantPair } from '../vfx.mjs';

export const FORMAT = 1;
export const SITE = 'https://openvfx.ai/';
export const BASE = `${SITE}registry/`;
const REPO = 'https://github.com/open-era/OpenVFX';
/** Categories the gallery points along `rotation` in its snippets (site/app.ts, DIRECTED). Kept the same here. */
const DIRECTED = new Set(['slash', 'projectile', 'impact', 'dash', 'beam', 'muzzle']);
const CYCLIC = new Set(['loop', 'sustained', 'reactive']);

export const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

// ---------------------------------------------------------------- files and imports

/** .ts files under a repository folder, as sorted repository paths. Tests and declaration files are not runtime. */
export function tsFiles(dir, { deep = true } = {}) {
  const out = [];
  const walk = (rel) => {
    const full = join(ROOT, rel);
    if (!existsSync(full)) return;
    for (const entry of readdirSync(full, { withFileTypes: true })) {
      const path = `${rel}/${entry.name}`;
      if (entry.isDirectory()) {
        if (deep) walk(path);
      } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts') && !entry.name.endsWith('.d.ts')) out.push(path);
    }
  };
  walk(dir);
  return out.sort();
}

const IMPORT_FROM = /\b(import|export)(\s+type)?\b([\s\w{},*$]*?)\bfrom\s*(['"])([^'"\n]+)\4/g;
const IMPORT_BARE = /\bimport\s*(['"])([^'"\n]+)\1/g;
const IMPORT_CALL = /\bimport\s*\(\s*(['"])([^'"\n]+)\1\s*\)/g;

const importCache = new Map();

/**
 * The imports of one repository file: relative ones resolved to repository paths, bare ones (such as 'three') kept
 * as package names. Type-only imports count too: the installed tree must type-check, not only bundle.
 */
export function importsOf(file) {
  const hit = importCache.get(file);
  if (hit) return hit;
  const code = stripComments(readFileSync(join(ROOT, file), 'utf8'));
  const specs = [];
  for (const m of code.matchAll(IMPORT_FROM)) {
    const names = m[3].replace(/[{}]/g, ' ').split(',').map((s) => s.trim()).filter(Boolean);
    const typeOnly = Boolean(m[2]) || (names.length > 0 && names.every((n) => n.startsWith('type ')));
    specs.push({ spec: m[5], typeOnly });
  }
  for (const m of code.matchAll(IMPORT_BARE)) specs.push({ spec: m[2], typeOnly: false });
  for (const m of code.matchAll(IMPORT_CALL)) specs.push({ spec: m[2], typeOnly: false });
  const files = [];
  const packages = [];
  for (const { spec, typeOnly } of specs) {
    if (spec.startsWith('./') || spec.startsWith('../')) {
      const path = posix.normalize(posix.join(posix.dirname(file), spec));
      if (path.startsWith('../')) throw new Error(`${file} imports "${spec}", which is outside the repository`);
      if (!existsSync(join(ROOT, path)) || !statSync(join(ROOT, path)).isFile()) throw new Error(`${file} imports "${spec}", which does not exist`);
      if (!files.some((f) => f.path === path)) files.push({ path, typeOnly });
      else if (!typeOnly) files.find((f) => f.path === path).typeOnly = false;
    } else if (!spec.startsWith('/') && !/^[a-zA-Z]:/.test(spec)) {
      const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
      if (!packages.includes(name)) packages.push(name);
    } else throw new Error(`${file} imports the absolute path "${spec}"`);
  }
  const result = { files, packages };
  importCache.set(file, result);
  return result;
}

/**
 * Follow imports from `roots`. A file owned by another set is not entered: that set becomes a requirement instead.
 * Returns the files this set brings itself, the sets it needs and the packages it imports.
 */
export function walk(roots, self, owner) {
  const files = new Set();
  const requires = new Set();
  const packages = new Set();
  const todo = [...roots];
  while (todo.length > 0) {
    const file = todo.pop();
    if (files.has(file)) continue;
    files.add(file);
    const { files: next, packages: pkgs } = importsOf(file);
    for (const p of pkgs) packages.add(p);
    for (const { path } of next) {
      const other = owner.get(path);
      if (other && other !== self) requires.add(other);
      else if (!files.has(path)) todo.push(path);
    }
  }
  return { files: [...files].sort(), requires: [...requires].sort(), packages: [...packages].sort() };
}

/** The first prose line of a file's header comment, for a one-line description. */
function aboutOf(file) {
  const first = readFileSync(join(ROOT, file), 'utf8').split('\n')[0] ?? '';
  return first.startsWith('//') ? first.replace(/^\/\/\s*/, '').trim() : '';
}

const fileInfoCache = new Map();
export function fileInfo(path) {
  let info = fileInfoCache.get(path);
  if (!info) {
    const bytes = readFileSync(join(ROOT, path));
    info = { path, sha256: sha256(bytes), bytes: bytes.length };
    fileInfoCache.set(path, info);
  }
  return info;
}

/** One hash for a list of files: changes when any path, content or size changes. */
export function contentHash(files) {
  return sha256([...files].sort((a, b) => (a.path < b.path ? -1 : 1)).map((f) => `${f.path} ${f.sha256} ${f.bytes}\n`).join(''));
}

/**
 * The shared runtime as named sets. Roots are found by scanning folders, so hosts, renderers and themes added
 * later appear without any change here.
 */
export function runtimeSets() {
  const defs = [];
  const core = tsFiles('core');
  if (core.length > 0) defs.push({ name: 'core', roots: core, about: aboutOf('core/index.ts') || aboutOf(core[0]) });
  const renderDir = join(ROOT, 'render');
  if (existsSync(renderDir)) {
    for (const entry of readdirSync(renderDir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const roots = entry.isDirectory() ? tsFiles(`render/${entry.name}`) : entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts') ? [`render/${entry.name}`] : [];
      if (roots.length > 0) defs.push({ name: `render:${entry.name.replace(/\.ts$/, '')}`, roots, about: aboutOf(roots[0]) });
    }
  }
  for (const file of tsFiles('hosts', { deep: false })) {
    if (file === 'hosts/index.ts') continue;
    defs.push({ name: `host:${posix.basename(file, '.ts')}`, roots: [file], about: aboutOf(file) });
  }
  for (const file of tsFiles('themes', { deep: false })) {
    if (file !== 'themes/index.ts') defs.push({ name: `theme:${posix.basename(file, '.ts')}`, roots: [file], about: '' });
  }
  if (existsSync(join(ROOT, 'themes/index.ts'))) defs.push({ name: 'themes', roots: ['themes/index.ts'], about: 'Every theme, as the THEMES list.' });
  for (const name of ['elements', 'events']) {
    const roots = tsFiles(name);
    if (roots.length > 0) defs.push({ name, roots, about: aboutOf(roots.find((f) => f.endsWith('/index.ts')) ?? roots[0]) });
  }
  const owner = new Map();
  for (const def of defs) for (const root of def.roots) if (!owner.has(root)) owner.set(root, def.name);
  const sets = {};
  for (const def of defs) {
    const w = walk(def.roots, def.name, owner);
    sets[def.name] = { about: def.about, files: w.files, requires: w.requires, packages: w.packages };
  }
  return { sets, owner };
}

/** Every set a list of sets needs, themselves included, in a stable order. */
export function expandSets(sets, names) {
  const out = new Set();
  const visit = (name) => {
    if (out.has(name)) return;
    const set = sets[name];
    if (!set) throw new Error(`No runtime set "${name}"`);
    out.add(name);
    for (const r of set.requires) visit(r);
  };
  for (const n of names) visit(n);
  return Object.keys(sets).filter((n) => out.has(n));
}

// ---------------------------------------------------------------- reading TypeScript for llms.txt

/** The leading `//` comment block of a file, split into prose and indented example code. */
export function headerOf(source) {
  const prose = [];
  const example = [];
  for (const line of source.split('\n')) {
    if (!line.startsWith('//')) break;
    const body = line.slice(2);
    if (/^ {2,}\S/.test(body)) example.push(body);
    else if (body.trim()) prose.push(body.trim());
  }
  const indent = Math.min(...example.map((l) => l.length - l.trimStart().length));
  return { prose: prose.join(' '), example: example.map((l) => l.slice(indent).trimEnd()) };
}

/** Members of `export interface Name` with their doc comments. One member per line, as this code base writes them. */
export function interfaceMembers(source, name) {
  const lines = source.split('\n');
  const start = lines.findIndex((l) => new RegExp(`^export interface ${name}\\b.*\\{\\s*$`).test(l));
  if (start < 0) return [];
  const members = [];
  let doc = [];
  let inDoc = false;
  for (let i = start + 1; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (line === '}') break;
    if (line.startsWith('/**')) {
      inDoc = !line.endsWith('*/');
      doc = [line.replace(/^\/\*\*\s*/, '').replace(/\s*\*\/$/, '')];
      continue;
    }
    if (inDoc) {
      if (line.endsWith('*/')) inDoc = false;
      doc.push(line.replace(/^\*\/?\s*/, '').replace(/\s*\*\/$/, ''));
      continue;
    }
    if (!line || line.startsWith('//')) continue;
    // A member whose type holds braces (`screen?: () => { width: number; height: number }`) is one member.
    for (const part of line.includes('{') ? [line.replace(/;\s*$/, '')] : line.split(/;\s*/).filter(Boolean)) {
      const m = /^(readonly\s+)?([A-Za-z_$][\w$]*)(\??)\s*([:(<].*)$/.exec(part);
      if (m) members.push({ name: m[2], optional: m[3] === '?', sig: `${m[2]}${m[3]}${m[4]}`, doc: doc.join(' ').trim() });
      doc = [];
    }
  }
  return members;
}

/** Names a file exports as values, and whether it defines them or only passes them on. */
export function valueExports(source) {
  const code = stripComments(source);
  const out = [];
  for (const m of code.matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) out.push({ name: m[1], defines: true });
  for (const m of code.matchAll(/^export\s+\{([^}]*)\}/gm)) {
    for (const item of m[1].split(',').map((s) => s.trim()).filter(Boolean)) {
      if (item.startsWith('type ')) continue;
      out.push({ name: item.split(/\s+as\s+/).pop().trim(), defines: false });
    }
  }
  return out;
}

/** `export function name(...): Type {` lines, as one-line signatures. */
function functionSignatures(source) {
  const out = [];
  for (const m of source.matchAll(/^export function ([A-Za-z_$][\w$]*)(<[^>]*>)?\(([^)]*)\)\s*:\s*([^{]+?)\s*\{$/gm)) out.push({ name: m[1], params: m[3], returns: m[4] });
  return out;
}

// ---------------------------------------------------------------- the effects

/**
 * Whether an effect passed the gate and is unchanged since: registry/gate/<id>.json (written by tools/check.mjs)
 * says it passed and was looked at, and every source file it lists still has the checksum it had then.
 */
export function verifiedOf(id, root = ROOT) {
  const path = join(root, 'registry', 'gate', `${id}.json`);
  if (!existsSync(path)) return legacyVerified(id, root);
  let gate;
  try {
    gate = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return false;
  }
  if (gate?.pass !== true || gate?.looked !== true || typeof gate.source !== 'object' || gate.source === null) return false;
  const entries = Object.entries(gate.source);
  if (entries.length === 0) return false;
  return entries.every(([file, hash]) => {
    const safe = /^[a-z0-9][a-z0-9._-]*(\/[a-z0-9][a-z0-9._-]*)*$/i.test(file) && !file.split('/').includes('..');
    return safe && existsSync(join(root, file)) && sha256(readFileSync(join(root, file))) === hash;
  });
}

/** Transitional: the gate's older single file. Delete this function once registry/signatures.json is gone. */
function legacyVerified(id, root) {
  try {
    return Object.hasOwn(JSON.parse(readFileSync(join(root, 'registry', 'signatures.json'), 'utf8')), id);
  } catch {
    return false;
  }
}

async function load(file) {
  try {
    return await import(pathToFileURL(join(ROOT, file)).href);
  } catch (error) {
    throw new Error(`Could not load ${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function snippetOf(def, record) {
  const parts = ['x', 'y'];
  if (DIRECTED.has(def.category)) parts.push('rotation');
  if (record.target) parts.push('target: [tx, ty]');
  if (def.needs?.includes('text')) parts.push("text: '+25'");
  // A play is told its own signals: the way a game learns that a transition has covered the screen.
  const first = record.signals[0]?.name;
  if (first) parts.push(`onSignal: (name) => { if (name === '${first}') ${first === 'covered' ? 'showNextScreen()' : 'react()'}; }`);
  const cyclic = CYCLIC.has(def.timing);
  const lines = [`${cyclic ? 'const handle = ' : ''}fx.play('${def.id}', { ${parts.join(', ')} });`];
  for (const input of record.inputs) lines.push(`handle.set('${input}', value);   // live input, any time while it runs`);
  if (cyclic) lines.push('handle.stop();   // when it should end');
  for (const signal of record.signals) lines.push(`// signal '${signal.name}' comes ${signal.at} s in${signal.name === 'covered' ? ': the screen is fully covered, so swap what is behind it then' : ''}`);
  // The effect's own first listed event that is bound to it, else any event bound to it.
  const bound = record.bindings.map((b) => b.event);
  const event = def.events.find((e) => bound.includes(e)) ?? bound[0];
  if (event) lines.push(`fx.cue('${event}', { ${parts.join(', ')} });   // or let the game event choose`);
  return lines.join('\n');
}

/**
 * The named parts of an effect (LayerTiming.name), in draw order, each with the layer kinds under it, and how many
 * layers have no name. `layers` is the normal build; `reducedLayers` a hand-made reduced build, whose names that the
 * normal build lacks come last, marked `reducedOnly`. Its unnamed layers count too: they are layers of their own.
 */
export function partsOf(layers, reducedLayers = []) {
  const parts = [];
  const byName = new Map();
  let unnamedLayers = 0;
  const add = (list, reduced) => {
    for (const use of list) {
      if (typeof use.name !== 'string' || use.name === '') {
        unnamedLayers += 1;
        continue;
      }
      let part = byName.get(use.name);
      if (!part) {
        part = reduced ? { name: use.name, kinds: [], reducedOnly: true } : { name: use.name, kinds: [] };
        byName.set(use.name, part);
        parts.push(part);
      }
      if (!part.kinds.includes(use.kind)) part.kinds.push(use.kind);
    }
  };
  add(layers, false);
  add(reducedLayers, true);
  return { parts, unnamedLayers };
}

/**
 * An effect's keyword fields for its registry record, whichever way they arrived. The effect file is the source of
 * truth for each field it declares (`kind`, `objects`, `aliases`); until it declares them, `kind` and `objects` come
 * from its tags record (registry/tags/<id>.json), the bridge. A tagged kind that is not in kinds/ is left out, and so
 * is a tagged object that is not one of `parts` (the effect changed since it was tagged).
 *   def    the effect definition    parts  its part names    tags  its tags record or null    kinds  the kind ids
 * Returns { kind, kind2, kindFrom: 'effect' | 'tags' | null, objects, objectsFrom, aliases, bare }.
 */
export function keywordFields(def, parts, tags, kinds) {
  const known = kinds instanceof Set ? kinds : new Set(kinds);
  const names = new Set(parts);
  const tagKind = typeof tags?.kind === 'string' && known.has(tags.kind) ? tags.kind : null;
  const tagKind2 = typeof tags?.kind2 === 'string' && known.has(tags.kind2) ? tags.kind2 : null;
  const own = typeof def.kind === 'string';
  const kind = own ? def.kind : tagKind;
  const ownObjects = Array.isArray(def.objects);
  const tagObjects = Array.isArray(tags?.objects) ? tags.objects.filter((n) => typeof n === 'string' && names.has(n)) : null;
  return {
    kind,
    kind2: tagKind2 !== kind ? tagKind2 : null,
    kindFrom: own ? 'effect' : tagKind ? 'tags' : null,
    objects: ownObjects ? [...def.objects] : (tagObjects ?? []),
    objectsFrom: ownObjects ? 'effect' : tagObjects ? 'tags' : null,
    aliases: Array.isArray(def.aliases) ? [...def.aliases] : [],
    ...(def.aliasVariants ? { aliasVariants: def.aliasVariants } : {}),
    bare: tags?.bare === 'y' || tags?.bare === 'c' || tags?.bare === 'n' ? tags.bare : null,
  };
}

/**
 * Former ids to the effect that has each now (EffectDef.aliases), sorted. A former id that is a live id, or that
 * two effects claim, is left out and reported in `problems`.
 */
export function aliasTable(defs) {
  const live = new Set(defs.map((d) => d.id));
  const claims = new Map();
  for (const def of defs) {
    for (const alias of Array.isArray(def.aliases) ? def.aliases : []) claims.set(alias, [...(claims.get(alias) ?? []), def.id]);
  }
  const table = {};
  const problems = [];
  for (const alias of [...claims.keys()].sort()) {
    const ids = claims.get(alias);
    if (live.has(alias)) problems.push(`${ids.join(', ')} ${ids.length === 1 ? 'names' : 'name'} the former id "${alias}", which is a live effect id: ignored`);
    else if (ids.length > 1) problems.push(`${ids.join(' and ')} both name the former id "${alias}": ignored`);
    else table[alias] = ids[0];
  }
  return { table, problems };
}

// A standalone theme is installable by name, but only the public list participates in search and fit.
const themeIds = (sets, themes) => Object.keys(sets).filter((n) => n.startsWith('theme:')).map((n) => n.slice(6))
  .filter((id) => themes.some((theme) => theme.id === id));

/** Everything the registry is made from, read once. */
export async function collect() {
  const { describeEffect } = await load('core/describe.ts');
  const { CATEGORIES, withRoles } = await load('core/define.ts');
  const { THEMES } = await load('themes/index.ts');
  const elementsMod = await load('elements/index.ts');
  const { ELEMENTS } = elementsMod;
  const { EVENTS } = await load('events/vocabulary.ts');
  const { BINDINGS } = await load('events/bindings.ts');
  const theme = THEMES[0];
  const { sets, owner } = runtimeSets();
  const kinds = readKinds();
  const kindIds = new Set(kinds.keys());
  const fitWarnings = [];
  const themes = themeIds(sets, THEMES);
  const effects = [];
  for (const file of effectFiles()) {
    const original = (await load(file)).default;
    const { roles, undecided } = readRoles(ROOT, file);
    const def = roles ? withRoles(original, roles) : original;
    if (!def || typeof def.id !== 'string') throw new Error(`${file} has no default export from defineEffect`);
    const summary = describeEffect(def, theme);
    // Without its own `reduced`, an effect's reduced build is the normal one minus flashes and warps: no new names.
    const { parts, unnamedLayers } = partsOf(summary.layers, def.reduced ? describeEffect(def, theme, { reduced: true }).layers : []);
    const w = walk([file], `effect:${def.id}`, owner);
    const code = stripComments(readFileSync(join(ROOT, file), 'utf8'));
    const bindings = Object.entries(BINDINGS).filter(([, b]) => b.effect === def.id).map(([event, b]) => {
      const { effect: _effect, ...rest } = b;
      return { event, ...rest };
    });
    const files = w.files.map(fileInfo);
    const tags = readTags(def.id);
    const record = {
      id: def.id, title: def.title, category: def.category, use: def.use,
      find: { en: [...def.find.en], zh: [...def.find.zh] },
      events: [...def.events], timing: def.timing, duration: def.duration, release: def.release ?? null, attack: def.attack ?? null,
      extent: def.extent, extentMax: def.extentMax ?? def.extent, center: def.center ? [...def.center] : [0, 0], elemental: def.elemental === true, needs: [...(def.needs ?? [])],
      params: Object.fromEntries(Object.entries(def.params).map(([n, p]) => [n, { default: p.default, min: p.min, max: p.max, about: p.about }])),
      source: def.source ?? null,
      ...(summary.fieldPaths ? { fieldPaths: summary.fieldPaths } : {}),
      ...(summary.sheetSlots ? { sheetSlots: summary.sheetSlots } : {}),
      layers: summary.kinds, layerCount: summary.layers.length, parts, unnamedLayers,
      ...(roles ? { roles } : {}), ...(undecided?.length ? { undecided } : {}),
      variants: Object.entries(def.variants ?? {}).map(([name, v]) => ({ name, about: String(v?.about ?? ''), style: variantStyle(v) })),
      sounds: summary.sounds, feel: summary.feel, signals: summary.signals,
      flashes: summary.flashes, warps: summary.warps, warpsWithFallback: summary.warpsWithFallback, moves: summary.moves,
      target: /\bfx\.target\b/.test(code),
      inputs: [...new Set([...code.matchAll(/\b(?:fx|io)\.input\(\s*'([^']+)'/g)].map((m) => m[1]))].sort(),
      bindings,
      verified: verifiedOf(def.id),
      ...keywordFields(def, parts.map((p) => p.name), tags, kindIds),
      fit: searchFit(ROOT, def.id, tags, undefined, { warnings: fitWarnings, themes }),
      quality: 0,
      snippet: '',
      requires: w.requires, packages: w.packages,
      files, hash: contentHash(files),
    };
    // The chance a strict review approves it (tools/lib/records.mjs quality); 0 when it does not pass the gate as it is.
    record.quality = record.verified ? qualityOf(def.id).q : 0;
    record.snippet = snippetOf(def, record);
    effects.push({ file, def, record });
  }
  const elementNames = new Map(Object.entries(elementsMod).filter(([, v]) => ELEMENTS.includes(v)).map(([k, v]) => [v, k]));
  const aliases = aliasTable(effects.map((e) => e.def));
  const phraseWarnings = [];
  const phrases = readPhrases(ROOT, effects.map((e) => e.record), aliases.table, phraseWarnings);
  for (const { record } of effects) Object.assign(record.find, phrases.get(record.id));
  return { CATEGORIES, THEMES, ELEMENTS, EVENTS, BINDINGS, sets, effects, elementNames, kinds, aliases, fitWarnings, phraseWarnings };
}

// ---------------------------------------------------------------- the generated files

function compact(record) {
  return {
    id: record.id, title: record.title, category: record.category, use: record.use, find: record.find,
    events: record.events, timing: record.timing, duration: record.duration, release: record.release,
    extent: record.extent, center: record.center, elemental: record.elemental, needs: record.needs, params: record.params,
    layers: record.layers, parts: record.parts.map((p) => p.name), variants: record.variants.map((v) => ({ name: v.name, about: v.about })), sounds: [...new Set(record.sounds.map((s) => s.name))],
    feel: record.feel.length > 0, flash: record.flashes > 0, warp: record.warps > 0,
    kind: record.kind, objects: record.objects, aliases: record.aliases, quality: record.quality, fit: record.fit,
    ...(record.fieldPaths ? { fieldPaths: record.fieldPaths } : {}),
    ...(record.aliasVariants ? { aliasVariants: record.aliasVariants } : {}),
    ...(record.roles ? { roles: record.roles } : {}), ...(record.undecided ? { undecided: record.undecided } : {}),
    verified: record.verified, files: record.files.map((f) => f.path), hash: record.hash,
  };
}

function coverageOf(data) {
  const ids = new Set(data.effects.map((e) => e.record.id));
  const bound = data.EVENTS.filter((e) => ids.has(data.BINDINGS[e.name]?.effect)).length;
  return {
    effects: data.effects.length,
    categories: { covered: new Set(data.effects.map((e) => e.record.category)).size, of: data.CATEGORIES.length },
    events: { bound, of: data.EVENTS.length },
    themes: data.THEMES.length,
    elements: data.ELEMENTS.length,
    hosts: Object.keys(data.sets).filter((n) => n.startsWith('host:')).length,
    kinds: kindsCoverage(data),
  };
}

/** Per kind: how many effects have it (declared or tagged), how many declare it in their file, and its lead. */
export function kindsCoverage(data) {
  const per = {};
  for (const id of data.kinds.keys()) per[id] = { effects: 0, declared: 0, lead: data.kinds.get(id).lead ?? null };
  let untagged = 0;
  for (const { record } of data.effects) {
    const k = record.kind ? per[record.kind] : undefined;
    if (!k) {
      untagged += 1;
      continue;
    }
    k.effects += 1;
    if (record.kindFrom === 'effect') k.declared += 1;
  }
  return { covered: Object.values(per).filter((k) => k.effects > 0).length, of: data.kinds.size, untagged, kinds: per };
}

/** Problems worth printing that do not stop the build: bindings to missing effects or unknown events. */
export function warningsOf(data) {
  const ids = new Set(data.effects.map((e) => e.record.id));
  const names = new Set(data.EVENTS.map((e) => e.name));
  const out = [...(data.fitWarnings ?? []), ...(data.phraseWarnings ?? [])];
  for (const [event, b] of Object.entries(data.BINDINGS)) {
    if (!names.has(event)) out.push(`events/bindings.ts binds "${event}", which is not in events/vocabulary.ts`);
    if (!ids.has(b.effect)) out.push(`events/bindings.ts binds "${event}" to "${b.effect}", which is not an effect`);
  }
  for (const problem of data.aliases?.problems ?? []) out.push(problem);
  return out;
}

/**
 * Build every generated file in memory. Keys are repository paths; values are the exact text to write.
 * `sources` lists every source file the registry names, for the --out copy. With `js`, llms.txt also says how to use
 * the library with no build step: only a registry published with its plain JavaScript files (--out <dir> --js) says so.
 */
export async function buildRegistry({ js = false } = {}) {
  fileInfoCache.clear();
  const data = await collect();
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const outputs = new Map();
  outputs.set('effects/index.ts', effectIndexSource(effectFiles(), { root: ROOT }));

  const runtime = {};
  for (const [name, set] of Object.entries(data.sets)) {
    const files = set.files.map(fileInfo);
    runtime[name] = { about: set.about, requires: set.requires, packages: set.packages, bytes: files.reduce((n, f) => n + f.bytes, 0), files };
  }
  const runtimeText = json({ format: FORMAT, sets: runtime });
  const tool = fileInfo('tools/vfx.mjs');
  const sources = new Set([tool.path]);
  for (const set of Object.values(runtime)) for (const f of set.files) sources.add(f.path);
  for (const { record } of data.effects) for (const f of record.files) sources.add(f.path);
  const all = [...sources].sort().map(fileInfo);
  const revision = contentHash(all).slice(0, 16);
  const hosts = Object.keys(runtime).filter((n) => n.startsWith('host:')).map((n) => n.slice(5));
  const themes = themeIds(runtime, data.THEMES);
  const index = {
    format: FORMAT, name: 'openvfx', version: pkg.version, revision,
    site: SITE, registry: BASE, instructions: `${SITE}llms.txt`, repository: REPO,
    counts: { effects: data.effects.length, verified: data.effects.filter((e) => e.record.verified).length, runtimeSets: Object.keys(runtime).length, files: all.length, bytes: all.reduce((n, f) => n + f.bytes, 0) },
    defaults: { host: hosts.includes('canvas') ? 'canvas' : (hosts[0] ?? null), theme: data.THEMES[0] ? themeFileOf(data, data.THEMES[0]) : (themes[0] ?? null) },
    hosts, themes,
    // Optional data, not a source/runtime set. Both languages share the parent registry's files/.
    sheets: Object.keys(shipped).flatMap(name => ['json', 'png', 'six.png'].map(ext => fileInfo(`sheets/${name}.${ext}`))),
    volumes: VOLUME_SHEETS.map(name => fileInfo(`sheets/volumes/${name}.json`)),
    fieldPaths: FIELD_PATH_NAMES.flatMap(name => ['json', 'bin'].map(ext => fileInfo(`paths/${name}.${ext}`))),
    // What every effect takes (Styling) and every named part takes (PartStyle), so `vfx info` lists them as they are.
    customise: customiseOptions(),
    runtime: { path: 'runtime.json', sha256: sha256(runtimeText) },
    tool: { path: 'vfx.mjs', sha256: tool.sha256, bytes: tool.bytes },
    // Former ids to the effect that has each now (EffectDef.aliases): a play or a search that names one finds it.
    aliases: data.aliases.table,
    effects: data.effects.map((e) => compact(e.record)),
  };
  // Pretty-printing thousands of translated phrase arrays can exceed the fetch tool's 16 MiB JSON limit.
  const translated = index.effects.some((row) => phraseLanguages.some((lang) => row.find[lang]?.length));
  outputs.set('registry/index.json', translated ? `${JSON.stringify(index)}\n` : json(index));
  outputs.set('registry/runtime.json', runtimeText);
  for (const { record } of data.effects) outputs.set(`registry/effects/${record.id}.json`, json({ format: FORMAT, ...record }));
  outputs.set('registry/coverage.json', json(coverageOf(data)));
  // The short page's example words and the effect they find among the effects (the keyword index may add links).
  const words = 'coin pickup';
  const answer = (await load('core/find.ts')).rank(index.effects, words, { themes: index.themes, prefix: false })[0]?.effect ?? data.effects[0].record.id;
  const entries = data.effects.map(effectEntry);
  const full = llmsFullText(data, index, runtime, { js, entries });
  outputs.set('registry/llms.txt', llmsText(data, index, runtime, { js, words, answer, threshold: matchThreshold(), entries, full }));
  outputs.set('registry/llms-full.txt', full);
  for (const [category, rows] of Map.groupBy(entries, (e) => e.category)) {
    outputs.set(`registry/llms/${category}.txt`, categoryText(category, rows));
  }
  return { outputs, sources: [...sources].sort(), index, runtime, warnings: warningsOf(data) };
}

function themeFileOf(data, theme) {
  for (const name of Object.keys(data.sets)) {
    if (!name.startsWith('theme:')) continue;
    const file = data.sets[name].files[0];
    if (valueExports(readFileSync(join(ROOT, file), 'utf8')).some((e) => e.name === theme.id)) return name.slice(6);
  }
  return theme.id;
}

// ---------------------------------------------------------------- llms.txt

/** The match probability below which a match does not fit: `threshold` in keywords/required.json, else 0.5. */
function matchThreshold() {
  try {
    const t = JSON.parse(readFileSync(join(ROOT, 'keywords', 'required.json'), 'utf8')).threshold;
    return typeof t === 'number' && t > 0 && t < 1 ? t : 0.5;
  } catch {
    return 0.5;
  }
}

/** Value name to the file that defines it, for writing import lines into examples. */
function exportTable(runtime) {
  const table = new Map([['EFFECTS', { file: 'effects/index.ts', defines: true }]]);
  for (const set of Object.values(runtime)) {
    for (const { path } of set.files) {
      for (const e of valueExports(readFileSync(join(ROOT, path), 'utf8'))) {
        const had = table.get(e.name);
        if (!had || (!had.defines && e.defines)) table.set(e.name, { file: path, defines: e.defines });
      }
    }
  }
  return table;
}

/**
 * Import lines for the names an example uses but does not declare. The host's own file comes first. `packages` maps
 * a name another host's example imports from a package of the game's own (`getRuntimeVfxDensity` from '@engine') to
 * that import line, so an example that uses it without importing it gets the line too.
 */
function importsFor(code, table, hostFile, packages = new Map()) {
  const text = code.join('\n');
  const declared = new Set([...text.matchAll(/\b(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/g), ...text.matchAll(/\bimport\s+\*\s+as\s+([A-Za-z_$][\w$]*)/g)].map((m) => m[1]));
  for (const m of text.matchAll(/\bimport\s*\{([^}]*)\}/g)) for (const n of m[1].split(',')) declared.add(n.trim().split(/\s+as\s+/).pop());
  const byFile = new Map();
  const extra = [];
  // Names are looked for in the code only: a word in a trailing comment ("at the point of contact") is not a call.
  const bare = code.map((line) => line.replace(/\s\/\/.*$/, '')).join('\n');
  for (const m of bare.matchAll(/(?<![.\w$'"])([A-Za-z_$][\w$]*)\b/g)) {
    const name = m[1];
    const hit = table.get(name);
    if (declared.has(name)) continue;
    if (!hit) {
      const line = packages.get(name);
      if (line && !extra.includes(line)) extra.push(line);
      continue;
    }
    if (!byFile.has(hit.file)) byFile.set(hit.file, new Set());
    byFile.get(hit.file).add(name);
  }
  const files = [...byFile.keys()].sort((a, b) => (a === hostFile ? -1 : b === hostFile ? 1 : a < b ? -1 : 1));
  // When the example imports from vfx/ itself (from a game's src folder: '../../vfx/'), write ours the same way.
  const prefix = /from\s+'((?:\.\.?\/)+)vfx\//.exec(text)?.[1] ?? './';
  return { files, lines: [...files.map((f) => `import { ${[...byFile.get(f)].join(', ')} } from '${prefix}vfx/${f}';`), ...extra] };
}

/** Names the hosts' examples import from a package of the game's own, such as '@engine', with the import line. */
function packageImports(runtime) {
  const out = new Map();
  for (const name of Object.keys(runtime).filter((n) => n.startsWith('host:'))) {
    for (const { path } of runtime[name].files.filter((f) => f.path.startsWith('hosts/'))) {
      for (const line of headerOf(readFileSync(join(ROOT, path), 'utf8')).example) {
        const m = /^import\s*\{([^}]*)\}\s*from\s*'([^'./][^']*)';?$/.exec(line.trim());
        if (!m) continue;
        for (const n of m[1].split(',').map((x) => x.trim()).filter(Boolean)) if (!out.has(n)) out.set(n, `import { ${n} } from '${m[2]}';`);
      }
    }
  }
  return out;
}

/** The `add` flags that install every file an example imports, from which set owns each file. */
function flagsFor(name, files, runtime, defaultTheme) {
  const owner = new Map();
  for (const [set, def] of Object.entries(runtime)) for (const f of def.files) if (!owner.has(f.path)) owner.set(f.path, set);
  const hosts = [name];
  const themes = [];
  const extra = [];
  for (const f of files) {
    const set = owner.get(f) ?? '';
    if (set.startsWith('host:') && !hosts.includes(set.slice(5))) hosts.push(set.slice(5));
    else if (set.startsWith('theme:') && !themes.includes(set.slice(6))) themes.push(set.slice(6));
    else if (set === 'themes' && !themes.includes('all')) themes.push('all');
    else if ((set === 'events' || set === 'elements') && !extra.includes(`--${set}`)) extra.push(`--${set}`);
  }
  return [`--host ${hosts.join(',')}`, `--theme ${(themes.length > 0 ? themes : [defaultTheme]).join(',')}`, ...extra].join(' ');
}

function hostSection(name, runtime, table, defaultTheme, packages = new Map()) {
  const file = runtime[`host:${name}`].files.find((f) => f.path === `hosts/${name}.ts`)?.path ?? `hosts/${name}.ts`;
  const source = readFileSync(join(ROOT, file), 'utf8');
  const { prose, example } = headerOf(source);
  const lines = [`### --host ${name} (${file})`, prose];
  const pkgs = [...new Set(expandSetsOf(runtime, [`host:${name}`]).flatMap((s) => runtime[s].packages))];
  if (pkgs.length > 0) lines.push(`Needs the package${pkgs.length > 1 ? 's' : ''} ${pkgs.join(', ')} in your game.`);
  // Whether the host makes the player is read from its code and the hosts it builds on (phaser on overlay), not assumed.
  const code = stripComments(source);
  const hostCode = expandSetsOf(runtime, [`host:${name}`]).filter((n) => n.startsWith('host:'))
    .flatMap((n) => runtime[n].files.map((f) => stripComments(readFileSync(join(ROOT, f.path), 'utf8')))).join('\n');
  if (/\bcreateVfx\s*\(/.test(hostCode)) lines.push('This host makes the player for you: `host.vfx`.');
  else if (/\bvfx\s*:\s*Vfx\b/.test(code)) lines.push("Make the player yourself with `createVfx({ theme, effects: EFFECTS, ... })` from './vfx/core/player.ts' and pass it in.");
  const imports = example.length > 0 ? importsFor(example, table, file, packages) : { files: [], lines: [] };
  // The install line must bring every file the example imports: the ones added above and the ones it spells out.
  const spelled = [...example.join('\n').matchAll(/from\s+'(?:\.\.?\/)+vfx\/([^']+)'/g)].map((m) => m[1]);
  lines.push(`Install: \`node vfx.mjs add <effect ids> --to . ${flagsFor(name, [...new Set([...imports.files, ...spelled])], runtime, defaultTheme)}\``);
  lines.push('```ts');
  if (example.length > 0) {
    lines.push(...imports.lines, ...example);
  } else {
    // No example in the file's header: show its exported functions and the members of what they return.
    const sigs = functionSignatures(source);
    lines.push(`import { ${sigs.map((s) => s.name).join(', ')} } from './vfx/${file}';`);
    for (const s of sigs) lines.push(`${s.name}(${s.params}): ${s.returns}`);
    for (const type of [...new Set(sigs.map((s) => s.returns))]) {
      const members = interfaceMembers(source, type);
      if (members.length === 0) continue;
      lines.push(`// ${type}:`);
      for (const m of members) if (m.doc) lines.push(`//   .${m.sig}  ${m.doc}`);
      const plain = members.filter((m) => !m.doc);
      if (plain.length > 0) lines.push(`//   ${plain.map((m) => `.${m.sig}`).join('; ')}`);
    }
  }
  lines.push('```');
  if (example.length > 0) lines.push(...hostMembers(source, file));
  return lines.filter((l) => l !== '');
}

/** The file and source that define the interface `name`: `file` itself, or the file it imports the type from. */
function typeSource(name, source, file) {
  if (new RegExp(`^export interface ${name}\\b`, 'm').test(source)) return { source, file };
  const from = new RegExp(`import type \\{[^}]*\\b${name}\\b[^}]*\\} from '([^']+)'`).exec(source);
  if (!from) return null;
  const path = posix.normalize(posix.join(posix.dirname(file), from[1]));
  return existsSync(join(ROOT, path)) ? { source: readFileSync(join(ROOT, path), 'utf8'), file: path } : null;
}

/** The documented members of an options interface and of the options types it extends (not VfxOptions, nor what it omits). */
function optionMembers(at, name) {
  const head = new RegExp(`^export interface ${name}\\b([^{]*)\\{\\s*$`, 'm').exec(at.source)?.[1] ?? '';
  const members = interfaceMembers(at.source, name).filter((x) => x.doc);
  for (const base of head.matchAll(/\b([A-Z][A-Za-z]*Options)\b/g)) {
    if (base[1] === 'VfxOptions' || base[1] === name) continue;
    const from = typeSource(base[1], at.source, at.file);
    if (!from || from.file === at.file) continue;
    const omitted = new RegExp(`Omit<\\s*${base[1]}\\s*,([^>]+)>`).exec(head)?.[1] ?? '';
    members.push(...interfaceMembers(from.source, base[1]).filter((x) => x.doc && !omitted.includes(`'${x.name}'`)));
  }
  return members;
}

/**
 * Every member of an interface and of the interfaces it extends in the same file. A base from another file is not
 * repeated: it is returned in `elsewhere`, with that file, for a line that points there.
 */
function allMembers(at, name, seen = new Set()) {
  if (seen.has(name)) return { members: [], elsewhere: [] };
  seen.add(name);
  const head = new RegExp(`^export interface ${name}\\b([^{]*)\\{\\s*$`, 'm').exec(at.source)?.[1] ?? '';
  const members = interfaceMembers(at.source, name);
  const elsewhere = [];
  for (const base of head.replace(/^\s*extends\s*/, '').matchAll(/\b([A-Z][A-Za-z]*)\b/g)) {
    const from = typeSource(base[1], at.source, at.file);
    if (!from) continue;
    if (from.file !== at.file) {
      elsewhere.push({ name: base[1], file: from.file });
      continue;
    }
    const more = allMembers(from, base[1], seen);
    for (const m of more.members) if (!members.some((x) => x.name === m.name)) members.push(m);
    elsewhere.push(...more.elsewhere);
  }
  return { members, elsewhere };
}

/**
 * What a host's example does not show: its own options (and those of an options type it extends or takes from a
 * file it imports, such as the three.js renderer's or the OpenGames bridge's) and every member of what its functions
 * return, with the members it inherits. Options: documented members only.
 */
function hostMembers(source, file) {
  const out = [];
  const here = { source, file };
  const listed = new Set();
  for (const m of source.matchAll(/^export interface ([A-Za-z]+Options)\b([^{]*)\{\s*$/gm)) {
    listed.add(m[1]);
    const members = optionMembers(here, m[1]);
    if (members.length > 0) out.push(`Options of \`${m[1]}\`, besides the player's options listed under "The player":`, ...memberLines(members));
  }
  // An options type the host's functions take from another file (the OpenGames hosts share the bridge's).
  for (const sig of functionSignatures(source)) {
    for (const t of sig.params.matchAll(/:\s*([A-Z][A-Za-z]*Options)\b/g)) {
      if (listed.has(t[1]) || t[1] === 'VfxOptions') continue;
      listed.add(t[1]);
      const at = typeSource(t[1], source, file);
      const members = at ? optionMembers(at, t[1]) : [];
      if (members.length > 0) out.push(`Options of \`${t[1]}\` (${at.file}), besides the player's options listed under "The player":`, ...memberLines(members));
    }
  }
  for (const type of [...new Set(functionSignatures(source).map((s) => s.returns))]) {
    const { members, elsewhere } = allMembers(here, type);
    if (members.some((x) => x.doc)) out.push(`\`${type}\` has:`, ...memberLines(members, '.'));
    for (const base of elsewhere) {
      const host = /^hosts\/([\w-]+)\.ts$/.exec(base.file)?.[1];
      out.push(`\`${type}\` also has every member of \`${base.name}\`${host ? `, listed under --host ${host}` : ` (${base.file})`}.`);
    }
  }
  return out;
}

function expandSetsOf(runtime, names) {
  const view = Object.fromEntries(Object.entries(runtime).map(([k, v]) => [k, { requires: v.requires }]));
  return expandSets(view, names);
}

function memberLines(members, prefix = '') {
  const out = [];
  let plain = [];
  const flush = () => {
    if (plain.length > 0) out.push(`- ${plain.map((m) => `\`${prefix}${m.sig}\``).join(', ')}`);
    plain = [];
  };
  for (const m of members) {
    if (m.doc) {
      flush();
      out.push(`- \`${prefix}${m.sig}\` ${m.doc}`);
    } else plain.push(m);
  }
  flush();
  return out;
}

function fmt(n) {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(3)));
}

/** A value written as TypeScript source: single-quoted strings, bare keys where they can be. */
function lit(value) {
  if (typeof value === 'string') return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  if (typeof value === 'number') return Number.isFinite(value) ? fmt(value) : value > 0 ? 'Infinity' : '-Infinity';
  if (Array.isArray(value)) return `[${value.map(lit).join(', ')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).map(([k, v]) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : lit(k)}: ${lit(v)}`);
    return entries.length > 0 ? `{ ${entries.join(', ')} }` : '{}';
  }
  return String(value);
}

/** A member's doc comment as one line without its "Default ..." and "Held to ..." sentences: what it changes. */
function optionText(doc) {
  return doc.split(/(?<=[.!?])\s+/).filter((s) => !/^(Default\b|(Each is )?[Hh]eld to\b)/.test(s)).join(' ')
    .replace(/;? the product is held to -?\d+(?:\.\d+)?\.\.-?\d+(?:\.\d+)?/, '').trim();
}

/**
 * The options every effect takes, grouped for docs and llms.txt (docs/AUTHORING.md). `follow`, `onEnd` and
 * `shared` are play options, not Styling members. A Styling member missing here is listed under "More", so no option
 * is ever left out; tools/registry.test.mjs checks that "More" stays empty.
 */
export const OPTION_GROUPS = [
  ['Colour', ['colors', 'hue', 'saturation', 'brightness', 'backdrop']],
  ['Art style', ['theme', 'edge', 'outline', 'pixel', 'fps', 'chunk', 'solid', 'font', 'shapes', 'blend']],
  ['Size and place', ['scale', 'stretch', 'mirror', 'spin', 'order', 'clip']],
  ['Strength and time', ['intensity', 'level', 'speed', 'delay', 'reverse', 'repeat', 'opacity', 'glow', 'density', 'particleSize']],
  ['Forces', ['gravity', 'wind', 'lift', 'jitter', 'floor']],
  ['Sound', ['volume', 'pitch', 'sounds']],
  ['Camera and light', ['shake', 'zoom', 'hitstop', 'flash', 'light', 'reduced']],
  ['Ready-made, by part, by parameter', ['variant', 'parts', 'objects', 'params', 'vary']],
  ['Play and cue only', ['follow', 'onEnd', 'shared']],
];

/** The play options OPTION_GROUPS names that are not Styling members. */
const PLAY_ONLY = OPTION_GROUPS.flatMap(([, list]) => list).filter((n) => ['follow', 'onEnd', 'shared'].includes(n));

/** Styling's members in OPTION_GROUPS order, each with its group; members no group names go under "More". */
function groupedOptions(typesSrc) {
  const styling = interfaceMembers(typesSrc, 'Styling');
  const play = interfaceMembers(typesSrc, 'PlayOptions').filter((m) => PLAY_ONLY.includes(m.name));
  const byName = new Map([...styling, ...play].map((m) => [m.name, m]));
  const groups = OPTION_GROUPS.map(([name, list]) => ({ name, members: list.map((n) => byName.get(n)).filter(Boolean) }));
  const placed = new Set(groups.flatMap((g) => g.members.map((m) => m.name)));
  const more = styling.filter((m) => !placed.has(m.name));
  if (more.length > 0) groups.push({ name: 'More', members: more });
  return groups.filter((g) => g.members.length > 0);
}

/**
 * The range core/style.ts holds each number to, read from its hold() calls, so the table can never disagree with the
 * code: { options: { speed: '0.1..10', ... }, parts: { size: '0..8', ... } }.
 */
export function optionRanges() {
  const src = readFileSync(join(ROOT, 'core/style.ts'), 'utf8');
  const n = '(-?\\d+(?:\\.\\d+)?)';
  const options = {};
  for (const m of src.matchAll(new RegExp(`\\b(\\w+) = hold\\(s\\.\\1, ${n}, ${n}\\)`, 'g'))) options[m[1]] = `${m[2]}..${m[3]}`;
  for (const m of src.matchAll(new RegExp(`\\b(\\w+): hold\\(\\1, ${n}, ${n}\\)`, 'g'))) options[m[1]] = `${m[2]}..${m[3]}`;
  for (const m of src.matchAll(/\b(\w+): \1 > 0 \? \1 :/g)) options[m[1]] = 'above 0';
  const stretch = new RegExp(`\\bstretch = \\[hold\\(.*?, ${n}, ${n}\\)`).exec(src);
  if (stretch) options.stretch = `each ${stretch[1]}..${stretch[2]}`;
  const parts = {};
  for (const m of src.matchAll(new RegExp(`\\bp\\.(\\w+) = hold\\(p\\.\\1, ${n}, ${n}\\)`, 'g'))) parts[m[1]] = `${m[2]}..${m[3]}`;
  // A part's stretch is kept as its two axes, sx and sy.
  if (parts.sx) parts.stretch = `each ${parts.sx}`;
  return { options, parts };
}

/** The literal values of `export type Name = 'a' | 'b'` in core/types.ts or core/options.ts, or null. */
function literalType(name) {
  for (const file of ['core/types.ts', 'core/options.ts']) {
    if (!existsSync(join(ROOT, file))) continue;
    const m = new RegExp(`^export type ${name} = ((?:'[^']*'(?: \\| )?)+);`, 'm').exec(readFileSync(join(ROOT, file), 'utf8'));
    if (m) return m[1].split(' | ');
  }
  return null;
}

/** The range column for a member: its held range, its literal values, "any" for a plain number. */
function rangeOf(member, ranges) {
  if (ranges[member.name]) return ranges[member.name];
  const held = /[Hh]eld to (-?\d+(?:\.\d+)?\.\.-?\d+(?:\.\d+)?)/.exec(member.doc);
  if (held) return held[1];
  const type = member.sig.replace(/^[\w$]+\??\s*:\s*/, '').replace(/;$/, '').trim();
  if (type === 'number') return 'any';
  // A union of literals, booleans and literal types included: boolean | 'x' is true, false or 'x'.
  const forms = type.split(' | ').flatMap((t) => (t === 'boolean' ? ['true', 'false'] : /^'[^']*'$/.test(t) ? [t] : /^[A-Z]\w*$/.test(t) ? (literalType(t) ?? [null]) : [null]));
  if (forms.length >= 2 && !forms.includes(null)) return `${forms.slice(0, -1).join(', ')} or ${forms[forms.length - 1]}`;
  return '';
}

/** The names of the options every effect takes (Styling), each part takes (PartStyle), and their groups, for the index. */
export function customiseOptions() {
  const typesSrc = readFileSync(join(ROOT, 'core/types.ts'), 'utf8');
  return {
    options: interfaceMembers(typesSrc, 'Styling').map((m) => m.name),
    partOptions: interfaceMembers(typesSrc, 'PartStyle').map((m) => m.name),
    groups: groupedOptions(typesSrc).map((g) => ({ name: g.name, options: g.members.map((m) => m.name) })),
  };
}

/** A variant's styling as JSON, without its `about`: a theme object is given by its id. */
export function variantStyle(variant) {
  const out = {};
  for (const [k, v] of Object.entries(variant ?? {})) {
    if (k === 'about' || v === undefined || typeof v === 'function') continue;
    out[k] = k === 'theme' && v && typeof v === 'object' ? String(v.id) : v;
  }
  return JSON.parse(JSON.stringify(out));
}

/**
 * The parts of an effect a game sees drawn in its normal build whatever the play options: not a light or a text alone
 * (a text part draws the play's `text`), not a part only the reduced build has.
 */
export function drawnParts(record) {
  return (record.parts ?? []).filter((p) => !p.reducedOnly && p.kinds.some((k) => k !== 'light' && k !== 'text'));
}

/** A value for a parameter example: half way from the default toward the far end of the range. */
export function exampleValue(p) {
  const to = p.max - p.default >= p.default - p.min ? p.max : p.min;
  const v = p.default + (to - p.default) / 2;
  return [p.default, p.min, p.max].every(Number.isInteger) ? Math.round(v) : Number(v.toPrecision(2));
}

/** An interface's members as table rows: undocumented members that the doc comment before them names share its row. */
function memberItems(source, name, ranges = {}) {
  const items = [];
  for (const m of interfaceMembers(source, name)) {
    const last = items[items.length - 1];
    // Members under one doc comment that names them all (PartStyle's hue, saturation and brightness) are one row.
    if (!m.doc && last && new RegExp(`\\b${m.name}\\b`).test(last.doc)) {
      last.names.push(m.name);
      last.ranges.push(rangeOf(m, ranges));
      last.sig = m.sig;
      continue;
    }
    items.push({ names: [m.name], doc: m.doc, ranges: [rangeOf(m, ranges)], sig: m.sig });
  }
  // A row of several members gives each range its names when they differ: "hue: any; saturation, brightness: 0..4".
  return items.map(({ ranges: rs, sig, ...item }) => {
    const byRange = new Map();
    item.names.forEach((n, i) => byRange.set(rs[i], [...(byRange.get(rs[i]) ?? []), n]));
    const range = byRange.size <= 1 ? rs[0] : [...byRange].map(([r, ns]) => `${ns.join(', ')}: ${r || 'see the type'}`).join('; ');
    return { ...item, range };
  });
}

/**
 * "Customise any effect": what every effect takes (Styling in core/types.ts) in the groups of the owner's rule, where
 * to give it, and examples made from effects that exist, with their real part, parameter, sound and variant names:
 * one or more per group, and for restyling while it plays, the game's own pictures, following, chains and groups.
 * tools/vfx.test.mjs type-checks and runs them, and checks every option in them does something.
 */
function customiseSection(data, table) {
  const records = data.effects.map((e) => e.record);
  const byId = new Map(records.map((r) => [r.id, r]));
  const pick = (...ids) => ids.map((id) => byId.get(id)).find(Boolean) ?? records[0];
  const cyclic = (r) => ['loop', 'sustained', 'reactive'].includes(r.timing);
  const colour = pick('explosion.blast');
  const withParts = (n) => records.filter((r) => drawnParts(r).length >= n);
  const parted = [byId.get('impact.hit-spark')].filter((r) => r && drawnParts(r).length >= 2)[0] ?? withParts(2)[0] ?? withParts(1)[0] ?? null;
  const styled = [byId.get('pickup.coin'), ...records].find((r) => r && r !== colour) ?? colour;
  const event = (parted?.bindings[0] ?? records.flatMap((r) => r.bindings)[0]) ?? null;
  const mirrored = byId.get('slash.arc') ?? null;
  const felt = [colour, ...records].find((r) => r.feel.length > 0) ?? null;
  const varied = [byId.get('heal.aura'), colour, ...records].find((r) => r && r.variants.length > 0) ?? null;
  // Two variants that change different things, as `vfx info` stacks them.
  const stacked = [colour, ...records].find((r) => variantPair(r)) ?? null;
  const voided = [byId.get('portal.swirl'), ...records].find((r) => r && r !== colour) ?? colour;
  const looping = [byId.get('weather.rain'), ...records].find((r) => r && cyclic(r)) ?? null;
  const following = [byId.get('heal.aura'), ...records].find((r) => r && cyclic(r)) ?? null;
  const charge = [byId.get('portal.swirl'), ...records].find((r) => r && cyclic(r) && r !== colour) ?? null;
  // A combo of two effects that end by themselves, bound to a game event, and a chain with that combo inside.
  const second = [byId.get('lightning.strike'), ...records].find((r) => r && r !== colour && !cyclic(r)) ?? null;
  const deathEvent = ['death.boss', 'explode.large'].find((n) => data.EVENTS.some((e) => e.name === n)) ?? data.EVENTS[0]?.name ?? null;
  const combos = second ? {
    'boss.fall': { steps: [{ effect: colour.id }, { effect: second.id, delay: 0.2 }], style: { scale: 1.5 } },
    ...(charge ? { 'boss.finale': { steps: [{ effect: charge.id, hold: 0.6 }, { effect: 'boss.fall' }], chain: true } } : {}),
  } : null;
  const theme = data.THEMES[0];
  // The tables are the Styling, PlayOptions, PartStyle and core/options.ts doc comments with the ranges core/style.ts
  // holds them to, so they can never name an option the core does not have or give a range the code does not keep.
  const typesSrc = readFileSync(join(ROOT, 'core/types.ts'), 'utf8');
  const optionsSrc = existsSync(join(ROOT, 'core/options.ts')) ? readFileSync(join(ROOT, 'core/options.ts'), 'utf8') : '';
  const ranges = optionRanges();
  const colorDoc = /\/\*\*\s*(.*?)\s*\*\/\s*\nexport type Color\b/.exec(typesSrc)?.[1] ?? '';
  const L = ['## Customise any effect', ''];
  // How styles combine, as mergeStyles, variantAt and resolveStyle in core/ do it (the doc comments say it in short).
  L.push(`Every effect takes these options, whatever its own file declares (\`Styling\` in './vfx/core/types.ts'; the richer values, such as pictures and colour stops, are in './vfx/core/options.ts'). Give them in three places: in the options of one \`fx.play\` or \`fx.cue\`; in an event's binding in \`events\`; or in \`styles\`, by effect id or '*' for every effect, for the whole game. \`events\` and \`styles\` go in the options of \`createVfx\` or of your host, which takes the same options. They combine in this order, the nearest last: '*', the effect's style, the event's binding, the \`shared\` style of a chain or group, the play. Numbers that multiply are multiplied, then held to the range below; \`hue\` adds; options that set a value in place of the game's, the theme's or the element's, and \`delay\`, \`wind\`, \`spin\`, \`order\`, \`mirror\`, \`reduced\`, \`blend\`, \`floor\` and \`clip\`, take the nearest (\`null\` takes a floor or a clip away); colours apply in turn (a nearer colour or list of colours takes the place of a gradient of colour stops; exact roles leave it); \`shapes\`, \`sounds\`, \`params\` and \`font\` go by name, the nearest winning; \`parts\` go part by part, where numbers multiply, \`hue\`, \`delay\`, \`offset\` and \`rotation\` add, and \`sprite\` and \`blend\` take the nearest. ${colorDoc}`.trim());
  L.push('', "What a colour reaches: one colour, or a list, is laid in turn on the colour roles the effect really paints: the main colour (`primary`, with `good`, `bad` and `gold`), then `secondary`, `accent` and `core`, skipping any it does not paint, so each colour of a list lands on something drawn; a part's own list is laid on what that part paints. The theme's `light`, `dark` and `ink` (highlights, smoke and shadow, outlines) are not reached by a colour or a list: name them in an exact role object to set them, `colors: { primary: '#ff2020', light: '#ffe0e0', dark: '#2a0000' }`.");
  L.push('', `\`variant\` names one of the effect's own ready-made restyles, or a list of them to stack (\`['toxic', 'mini']\`): each is laid over the one before, and all of them go just under the style that names them, so that style and every nearer one are laid over them. Only the nearest style that names variants counts. An unknown variant or parameter name warns once; an unknown part name, or a value of the wrong kind, is ignored.`);
  L.push('', '`vary` plays a different take on an effect by number: every parameter the effect declares is moved inside its own range, the same way for the same number, so a game gives each enemy, spell or level its own look and keeps it (`vary: enemy.id`). A number moves each parameter half way (amount 0.5) toward a point of its range that the number picks; `{ seed, amount }` says how far, from 0 (as declared) to 1 (anywhere in each range). A take moves parameters only: colours, size and the rest stay as the styles say. It is laid just under the nearest style that asks for one, so parameters that style or a nearer one names (`params`) still win, and a variant under it is where the take starts from. `node vfx.mjs info <id>` shows the parameters and their ranges.');
  L.push('', '| Option | What it does | Range |', '| --- | --- | --- |');
  const cell = (s) => s.replace(/\|/g, '\\|');
  for (const g of groupedOptions(typesSrc)) {
    L.push(`| **${g.name}** | | |`);
    for (const m of g.members) L.push(`| \`${m.name}\` | ${cell(optionText(m.doc))} | ${cell(rangeOf(m, ranges.options))} |`);
  }
  L.push('', 'Each part named in `parts` takes these, alone or together:', '', '| Part option | What it does | Range |', '| --- | --- | --- |');
  for (const item of memberItems(typesSrc, 'PartStyle', ranges.parts)) {
    L.push(`| ${item.names.map((n) => `\`${n}\``).join(', ')} | ${cell(optionText(item.doc))} | ${cell(item.range)} |`);
  }
  // The richer values, from core/options.ts. ColorStop is declared on one line, so its doc comment is read here.
  // Each with its own doc comment, then its fields' (a field without one is described by the type's).
  const typeDoc = (name) => {
    const m = new RegExp(`/\\*\\*((?:(?!\\*/)[\\s\\S])*)\\*/\\s*\\nexport (?:interface|type) ${name}\\b`).exec(optionsSrc);
    return m ? m[1].split('\n').map((l) => l.replace(/^\s*\*?\s?/, '').trim()).filter(Boolean).join(' ') : '';
  };
  const richer = [
    ['Picture', "for `shapes`, a part's `sprite` and a clip's `mask`"],
    ['ColorStop', 'for `colors`: a list of them is an exact gradient over life'],
    ['Floor', 'for `floor`'],
    ['Clip', 'for `clip`'],
    ['SoundAsset', 'for `sounds`'],
    ['Step', 'for `fx.sequence`, `fx.compose` and a combo; it also takes every play option'],
    ['Vary', 'for `vary`'],
    ['Combo', 'for `combos` in the options of `createVfx`'],
  ];
  L.push('', 'The richer values (core/options.ts):');
  for (const [name, use] of richer) {
    const doc = typeDoc(name);
    if (!doc) continue;
    const fields = memberItems(optionsSrc, name).map((i) => `${i.names.map((n) => `\`${n}\``).join(', ')}${i.doc ? `: ${i.doc.replace(/\.$/, '')}` : ''}`);
    const extra = name === 'ColorStop' ? ' Particles and ribbons take the exact colour. The colour roles follow the gradient (its start is the hot core, its middle the main colour, its end the second colour), so shapes, text and lights follow it too; smoke, paper and ink keep the theme\'s.' : '';
    L.push(`- \`${name}\`, ${use}. ${doc}${extra}${fields.length > 0 ? ` Fields: ${fields.join('; ')}.` : ''}`);
  }
  L.push('', 'Restyle a play while it runs with `handle.style(changes)`: each option given replaces the play\'s own (`params` merge by name, `parts` part by part and option by option), and the rest stay. Options read when a frame is drawn (`opacity`, `light`, `scale`, `stretch`, `mirror`, `spin`, `order`, `shake`, `zoom`, `hitstop`, `volume`, `pitch`, `sounds`, `clip`, `speed`) change it at once; the others rebuild its layers, and it goes on from the moment it is at, drawn as if it had always had the new style, so ramp forces and sizes a little each frame instead of jumping. A sim goes on from where it is, unless `density`, `intensity`, `params`, a `variant`, `reduced` or a part\'s `density`, `speed`, `delay` or `off` changed, which replays it. `delay`, `seed` and `onEnd` cannot change; a looping sound already playing keeps its loudness; a seek does not replay earlier changes.');
  L.push('', 'Play several effects as one with `fx.sequence(steps, shared)` (one after another: a step starts when the one before has finished, or as its `after` says: a signal that one sends, or seconds after it started) or `fx.compose(steps, shared)` (all at once). Each step names an `effect` (or a game `event`) with its own options, laid over `shared`, which also gives every step its place. One handle restyles, moves, stops and kills them all, the steps to come included; `shared.onEnd` is called when the last has finished by itself. A looping step in a sequence needs a `hold`, or the chain waits for it. `createVfx` returns a `VfxPlayer`, which has both; a player typed only `Vfx` may lack them, and `sequence(vfx, steps, shared)` and `compose(vfx, steps, shared)` from \'./vfx/core/compose.ts\' work with any.');
  L.push('', 'Give several effects one name with `combos` in the options of `createVfx` (or of your host): `{ \'boss.fall\': { steps, chain, style } }`. A combo then plays like one effect: `fx.play(\'boss.fall\', { x, y })`, bound to a game event in `events` (`{ effect: \'boss.fall\' }`) and cued, and styled for the whole game by its name in `styles`. Its `steps` play together, as `fx.compose` plays them, or with `chain: true` one after another, as `fx.sequence` does; a step may name another combo. Styles are laid over each other in this order, the nearest last: the combo\'s `style`, the game\'s style for its name, the event\'s binding, the style a group shares with it, the play\'s own options, then each step\'s own options; each step\'s effect also takes the game\'s styles for it. One handle restyles, moves, stops and kills every step. An effect keeps its id over a combo of the same name; a combo played inside itself (a step naming it, at once or later in its chain, or an event bound to it) warns once and is not played, and the rest plays once; the same combo twice in a row is fine. `fx.has(name)` is true for a combo. `fx.clear()` also ends chains, groups and combos still waiting for a step.');
  L.push('Each effect\'s parts, parameters and variants are listed under "Effects" below and by `node vfx.mjs info <id>`.');
  const names = ['createVfx', theme.id, 'BINDINGS', 'EFFECTS'];
  const files = new Map();
  for (const n of names) {
    const hit = table.get(n);
    if (!hit) continue;
    if (!files.has(hit.file)) files.set(hit.file, []);
    files.get(hit.file).push(n);
  }
  const code = [...files].map(([f, ns]) => `import { ${ns.join(', ')} } from './vfx/${f}';`);
  code.push('', 'const fx = createVfx({', `  theme: ${theme.id}, effects: EFFECTS,`);
  if (event) {
    const { event: name, ...binding } = event;
    const effect = data.BINDINGS[name]?.effect;
    const toCombo = combos && deathEvent ? `, ${lit(deathEvent)}: { effect: 'boss.fall' }` : '';
    code.push(`  events: { ...BINDINGS, ${lit(name)}: ${lit({ effect, ...binding, colors: '#ffd400' })}${toCombo} },   // one game event in gold${toCombo ? ', one that plays a combo' : ''}`);
  } else code.push('  events: BINDINGS,');
  code.push(`  styles: { '*': { glow: 0.7, volume: 0.8 }, ${lit(styled.id)}: { colors: '#7cff6b', scale: 1.2 }${combos ? ", 'boss.fall': { hue: 30 }" : ''} },   // the whole game${combos ? ', a combo by its name too' : ''}`);
  if (combos) {
    code.push('  combos: {   // several effects under one name');
    code.push(`    'boss.fall': ${lit(combos['boss.fall'])},   // together, under one style`);
    if (combos['boss.finale']) code.push(`    'boss.finale': ${lit(combos['boss.finale'])},   // one after another, with the combo above inside`);
    code.push('  },');
  }
  code.push('});');
  // One play: its options written as TypeScript, `raw` ones as given (code such as a callback or a picture).
  const optionsOf = (r, opts, raw = []) => {
    const body = [...Object.entries(opts).map(([k, v]) => `${k}: ${lit(v)}`), ...raw];
    return `{ x, y${r.needs.includes('text') ? ", text: '+25'" : ''}${body.length > 0 ? `, ${body.join(', ')}` : ''} }`;
  };
  const play = (r, opts, note, raw = []) => code.push(`fx.play(${lit(r.id)}, ${optionsOf(r, opts, raw)});   // ${note}`);
  code.push('// Colour');
  play(colour, { colors: '#3cf0ff' }, 'one colour');
  play(colour, { colors: ['#ff2d95', '#7a00ff', '#fff36b'], saturation: 0.6 }, 'a combination, toned down');
  play(colour, { colors: [{ at: 0, color: '#ffffff' }, { at: 0.4, color: '#ffd400' }, { at: 1, color: '#ff2d00' }] }, 'exact colours over each particle\'s life');
  code.push('// Art style');
  play(colour, { fps: 12, outline: 0.16 }, 'stepped like hand-drawn animation, inked');
  play(voided, { colors: '#3a0066', blend: 'multiply' }, 'darkens what is under it: a void over a bright scene');
  code.push('// Size and place');
  play(colour, { scale: 1.5, stretch: [1.4, 1], spin: 2 }, 'bigger, longer, turning');
  if (mirrored) play(mirrored, { mirror: true }, 'swings the other way');
  play(colour, {}, 'drawn only inside a circle 2 units round where it is (the game\'s coordinates), its edge faded', ['clip: { circle: [x, y, 2], soft: 0.5 }']);
  code.push('// Strength and time');
  play(colour, { intensity: 1.5, speed: 0.5, delay: 0.2, density: 0.5 }, 'stronger, in slow motion, a moment later, half the particles');
  code.push('// Forces');
  play(colour, { gravity: 0, wind: 40 }, 'no fall, for a top-down game, and a breeze');
  play(colour, { floor: { y: -1, bounce: 0.5 } }, 'what falls bounces on a floor 1 unit below it (the game\'s units)');
  const sound = colour.sounds[0]?.name ?? null;
  code.push('// Sound');
  if (sound) {
    const other = sound === 'thunder' ? 'explosion' : 'thunder';
    play(colour, { volume: 0.5, pitch: 1.3, sounds: { [sound]: other } }, `quieter, higher, ${other} in place of its ${sound}`);
    play(colour, { sounds: { [sound]: { url: 'sfx/boom.ogg' } } }, `the game's own audio in place of its ${sound}`);
  } else play(colour, { volume: 0.5, pitch: 1.3 }, 'quieter, higher');
  if (felt) {
    const opts = {};
    const said = [];
    if (felt.feel.some((f) => f.shake > 0)) { opts.shake = 0.5; said.push('half the shake'); }
    if (felt.feel.some((f) => f.zoom > 0)) { opts.zoom = 0; said.push('no zoom punch'); }
    if (felt.feel.some((f) => f.hitstop > 0)) { opts.hitstop = 0; said.push('no freeze'); }
    if (felt.flashes > 0) { opts.flash = 0.5; said.push('a softer flash'); }
    code.push('// Camera and light');
    play(felt, opts, said.join(', '));
  }
  code.push('// Ready-made, by part, by parameter');
  if (varied) play(varied, { variant: varied.variants[0].name }, `its ready-made "${varied.variants[0].name}" look`);
  if (stacked) {
    const [under, over] = variantPair(stacked);
    play(stacked, { variant: [under, over] }, `"${over}" laid over "${under}"`);
  }
  if (parted) {
    const parts = drawnParts(parted);
    const style = { [parts[0].name]: { colors: '#ffffff' } };
    if (parts.length >= 2) style[parts[parts.length - 1].name] = { off: true };
    const params = Object.entries(parted.params);
    play(parted, { parts: style, ...(params.length > 0 ? { params: { [params[0][0]]: exampleValue(params[0][1]) } } : {}) }, parts.length >= 2 ? 'one part white, another off, its own parameter' : 'one part white');
    const remix = { [parts[0].name]: { hue: 120, speed: 2 } };
    if (parts.length >= 2) remix[parts[parts.length - 1].name] = { delay: 0.1, offset: [0.5, 0], blend: 'add' };
    play(parted, { parts: remix }, parts.length >= 2 ? 'one part toned and faster, another later, moved and added as light' : 'one part toned and faster');
  }
  if (Object.keys(colour.params).length > 0) {
    play(colour, { vary: 7 }, 'take 7: each of its parameters moved inside its range, the same way every time');
    const other = parted ?? colour;
    code.push('const enemy = { id: 12 };');
    play(other, {}, 'this enemy\'s own take, anywhere in each range', ['vary: { seed: enemy.id, amount: 1 }']);
  }
  code.push('// The game\'s own pictures');
  code.push("const coin = new Image(); coin.src = 'coin.png';");
  play(colour, {}, 'its sparks drawn as coins, in its colours', ['shapes: { spark: { image: coin, tint: true } }']);
  if (parted) {
    const last = drawnParts(parted).filter((p) => p.kinds.includes('sprites')).pop();
    if (last) play(parted, {}, 'one part drawn from a region of an atlas', [`parts: { ${last.name}: { sprite: { image: coin, region: [0, 0, 32, 32] } } }`]);
  }
  if (looping) {
    code.push('// Restyle while it plays');
    code.push(`const playing = fx.play(${lit(looping.id)}, ${optionsOf(looping, {})});`);
    const first = drawnParts(looping)[0];
    const change = { opacity: 0.6, wind: 40, ...(first ? { parts: { [first.name]: { colors: '#7cff6b' } } } : {}) };
    code.push(`playing.style(${lit(change)});   // at any moment, without a restart`);
  }
  code.push('// Play and cue only: follow, chains and groups, what comes after');
  if (following) {
    code.push('const hero = { x, y };');
    play(following, {}, 'stays on the hero as it moves', ['follow: () => [hero.x, hero.y]']);
  }
  if (charge) code.push(`fx.sequence([${lit({ effect: charge.id, hold: 0.6 })}, ${lit({ effect: colour.id })}${parted ? `, ${lit({ effect: parted.id, after: 0.2 })}` : ''}], { x, y, colors: '#7cff6b' });   // one after another, under one style`);
  if (parted) code.push(`fx.compose([${lit({ effect: colour.id })}, ${lit({ effect: parted.id, scale: 1.5 })}], { x, y, hue: 40 });   // at once, as one`);
  if (combos) {
    code.push('// Combos (`combos` in createVfx above)');
    code.push("fx.play('boss.fall', { x, y });   // two effects as one, by name");
    if (deathEvent) code.push(`fx.cue(${lit(deathEvent)}, { x, y });   // the game event bound to it`);
    if (combos['boss.finale']) code.push("fx.play('boss.finale', { x, y, hue: 200 });   // a charge, then the combo inside it, toned for this play");
  }
  play(colour, {}, `then ${styled.id} where it was`, [`onEnd: () => fx.play(${lit(styled.id)}, { x, y })`]);
  L.push('```ts', ...code, '```', '');
  return L;
}

/** The example code of "Endless styles and elements" in llms.txt, from the installed lists and real effect ids. */
export function endlessExample(data) {
  const ids = data.effects.map((e) => e.record.id);
  const elemental = data.effects.filter((e) => e.record.elemental).map((e) => e.record.id);
  const first = ['explosion.blast', ...elemental].find((id) => elemental.includes(id)) ?? ids[0];
  const second = ['impact.hit-spark', ...elemental].find((id) => elemental.includes(id) && id !== first) ?? first;
  const [a, b] = data.THEMES;
  const [fa, fb] = data.ELEMENTS.map((e) => data.elementNames.get(e) ?? e.id);
  if (!a || !b || !fa || !fb || !first) return null;
  const themeImport = (t) => `import { ${t.id} } from './vfx/themes/${themeFileOf(data, t)}.ts';`;
  return [
    "import { createVfx } from './vfx/core/player.ts';",
    "import { elementFrom, makeElement, makeTheme, mixElements, mixThemes, permute, themeFrom } from './vfx/core/mix.ts';",
    themeImport(a),
    themeImport(b),
    "import { THEMES } from './vfx/themes/index.ts';",
    `import { ELEMENTS, ${[fa, fb].sort().join(', ')} } from './vfx/elements/index.ts';`,
    "import { EFFECTS } from './vfx/effects/index.ts';",
    '',
    `const brand = makeTheme(${a.id}, { colors: '#ff2d95' });   // the game's own style, from its brand colour`,
    'const fx = createVfx({ theme: brand, effects: EFFECTS });',
    `fx.play('${first}', { x, y, theme: mixThemes(${a.id}, ${b.id}, 0.5) });   // a style half way between two`,
    "const acid = makeElement({ color: '#7cff6b' });   // an element from one colour",
    `fx.play('${first}', { x, y, element: acid });`,
    `fx.play('${first}', { x, y, element: mixElements(${fa}, ${fb}, 0.5) });   // half one element, half the other`,
    'const level = { number: 7 };',
    'const levelStyle = themeFrom(level.number, THEMES);   // style number 7: the same every time, so the level keeps it',
    `fx.play('${second}', { x, y, theme: levelStyle, element: elementFrom(level.number) });   // and element number 7`,
    'const look = permute({ effects: EFFECTS, themes: THEMES, elements: ELEMENTS }, 42);   // look number 42 of everything installed',
    'fx.play(look.effect, { x, y, ...look.style, theme: look.theme, element: look.element });',
  ];
}

/** "Endless styles and elements": what core/mix.ts makes, from its own interfaces, and a tested example. */
function endlessSection(data) {
  const path = join(ROOT, 'core/mix.ts');
  const code = endlessExample(data);
  if (!existsSync(path) || !code) return [];
  const mixSrc = readFileSync(path, 'utf8');
  const names = (iface, skip) => interfaceMembers(mixSrc, iface).map((m) => m.name).filter((n) => !skip.includes(n)).map((n) => `\`${n}\``).join(', ');
  const settings = names('ThemeChanges', ['id', 'title', 'about', 'colors', 'hue', 'saturation', 'brightness']);
  const extras = names('ElementSpec', ['id', 'title', 'about', 'color', 'colors']);
  return [
    '### Endless styles and elements', '',
    "The named themes and elements are starting points. `./vfx/core/mix.ts` (installed with the core) makes new ones; each is a complete `Theme` or `Element` that goes wherever a named one goes: `theme` in `createVfx`, `theme` in one play or in `styles`, `element` in `createVfx` or one play. The same input always gives the same result.",
    '- `mixThemes(a, b, t)`: any style between two; `t` 0 is `a`, 1 is `b`, default 0.5. `mixElements(a, b, t)` does the same for elements.',
    `- \`makeTheme(base, changes)\`: a theme with some things changed. \`colors\` rebuilds its palette around one colour (your brand colour), a list or exact roles, read as the \`colors\` option reads them; \`hue\`, \`saturation\` and \`brightness\` tone it; and any of its own settings can be set: ${settings}.`,
    `- \`makeElement({ color })\` or \`makeElement({ colors: [main, second, highlight, core] })\`: an element from one colour or a few; what is not given is worked out. Also ${extras}.`,
    '- `themeFrom(n, THEMES)` and `elementFrom(n)`: style and element number `n` of an endless generated family. A number always gives the same one, so a level, a biome or a player keeps its own.',
    '- `permute({ effects: EFFECTS, themes: THEMES, elements: ELEMENTS }, n)`: look number `n` of everything installed: `effect`, `theme` (one of yours, a mix of two or a generated one), `element` (for an elemental effect, else null) and `style` (a take by number and sometimes a variant or two).',
    'A mixed or generated style is a starting point to look at, not a guarantee of taste: play it over your game and keep the numbers you like. `themeFrom` and `permute` read the `THEMES` and `ELEMENTS` lists: install them with `--theme all --elements`. For a whole level in its own style, give `themeFrom(level.number, THEMES)` as `theme` to the player you make for that level, or as `styles: { \'*\': { theme } }`.',
    '```ts', ...code, '```', '',
  ];
}

/**
 * "No build step": the two ways to use the library with no bundler. The prebuilt files (tools/prebuilt.mjs) are loaded
 * by a script tag and nothing is installed; the plain JavaScript install (node vfx.mjs add --js, from the mirror
 * tools/plain.mjs writes) copies the same files as the TypeScript install. Only a registry published with both
 * (node tools/registry.mjs --out <dir> --js) prints this section. tools/vfx.test.mjs and tools/prebuilt.test.mjs run
 * the command and both examples exactly as printed here.
 */
function noBuildSection(index) {
  const dist = prebuiltBase(index.registry, index.version);
  return [
    '## No build step', '',
    'For a game with no bundler, such as one web page. There are two ways, and both give the same effects as the TypeScript files.', '',
    '**Script tags, nothing installed.** `openvfx.js` defines the global `OpenVFX`: every host, theme and element and the event bindings. Each effect is one more script, and `OpenVFX.EFFECTS` lists the ones loaded. It works in a page opened from disk.',
    '```html',
    '<canvas width="640" height="360"></canvas>',
    `<script src="${dist}openvfx.js"></script>`,
    `<script src="${dist}classic/effects/explosion/blast.js"></script>`,
    '<script>',
    'const { mountCanvas, neon, EFFECTS } = OpenVFX;',
    "const host = mountCanvas(document.querySelector('canvas'), { theme: neon, effects: EFFECTS });",
    "host.start(); host.vfx.play('explosion.blast', { x: 320, y: 180 });",
    '</script>',
    '```',
    `The script of an effect is \`classic/effects/<category>/<name>.js\` for the id \`<category>.<name>\`: add one tag for each effect the game plays, after \`openvfx.js\` and before mounting a host. \`${dist}openvfx.all.js\` is the runtime with all ${index.counts.effects} effects in one file, for trying things out: it grows with every effect the library gains. The same files are ES modules at the paths of the source files: \`import { mountCanvas } from '${dist}hosts/canvas.js'\`, \`import blast from '${dist}effects/explosion/blast.js'\`. \`${dist}manifest.json\` lists every file with its size. The folder is rewritten by each release, so do not pin its files with \`integrity\`.`, '',
    '**By words, in a few lines.** The runtime finds effects by words in the registry\'s keyword index (`k/v1/`) and adds the matching effect\'s script when asked, so this page needs no effect script tag. Serve it over http(s): a page opened from disk cannot fetch the index.',
    '```html',
    '<canvas width="640" height="360"></canvas>',
    `<script src="${dist}openvfx.js"></script>`,
    '<script>',
    "const host = OpenVFX.mountCanvas(document.querySelector('canvas'), { theme: OpenVFX.neon, effects: OpenVFX.EFFECTS });",
    'host.start();',
    "OpenVFX.play(host.vfx, 'red explosion', { x: 320, y: 180 });",
    '</script>',
    '```',
    '`OpenVFX.play(fx, words, options)` finds the best effect or link for the words, loads its script once (both, for a pair played as one combination), adds it to the player and plays it; colour words (`red`, `gold`), art styles (`pixel`, `cartoon`), element words (`icy`, `toxic`) and a variant named in full become its options, under yours. It always plays something: when no word matches, the nearest kind\'s lead effect, at a low `p`. `OpenVFX.find(words)` gives the matches best first, each with `p` (the chance it fits), `q` (the effect\'s quality), `why` and its options; `OpenVFX.load(id)` adds one effect\'s script and resolves with its definition. To keep a shipped game\'s answers fixed, pass `{ revision }` (the keyword index revision `find` was run against) as the last argument, or copy the line `node vfx.mjs find "red explosion" --code` prints: it names the effect and options inline and needs no index at run time.', '',
    '**Installed files.** Add `--js` and the same files are installed as plain JavaScript, converted from the TypeScript when the registry was built. Every path then ends in `.js` (`vfx/effects/index.js`, `./vfx/core/player.js`), so read `.js` for `.ts` in the import lines of this file. Load them with `<script type="module">` and serve the page over http: a browser does not load modules from a file opened directly.',
    'Install: `node vfx.mjs add explosion.blast --to . --host canvas --theme neon --js`',
    '```js',
    "import { mountCanvas } from './vfx/hosts/canvas.js';",
    "import { neon } from './vfx/themes/neon.js';",
    "import { EFFECTS } from './vfx/effects/index.js';",
    "const host = mountCanvas(document.querySelector('canvas'), { theme: neon, effects: EFFECTS });",
    "host.start(); host.vfx.play('explosion.blast', { x: 320, y: 180 });",
    '```',
    'A `vfx/` folder holds TypeScript or JavaScript, never both. `vfx/vfx.lock.json` records which, so later `add`, `update` and `verify` commands there need no flag. The JavaScript comes with no type declarations.',
    '',
  ];
}

/** llms.txt: the visual kinds, what each draws, how many effects have it and its lead, and the former ids. */
function kindsSection(data) {
  if (!data.kinds || data.kinds.size === 0) return [];
  const cov = kindsCoverage(data);
  const L = [`## Kinds (${cov.covered} of ${cov.of} have effects)`, ''];
  L.push("Every effect draws one visual kind: a glow, rings, a spray, a fog. Search by kind when you know the look but not the subject. An effect's object parts are the thing it happens to (a lantern, a table); play it with `objects: false` to leave them out and draw the effect over your own object.");
  for (const [id, k] of data.kinds) {
    const c = cov.kinds[id];
    L.push(`- \`${id}\`: ${k.title}: ${k.draws}${c.effects > 0 ? ` ${c.effects} effect${c.effects === 1 ? '' : 's'}` : ' No effect yet'}${k.lead ? `, lead \`${k.lead}\`` : ''}.`);
  }
  const old = Object.entries(data.aliases?.table ?? {});
  if (old.length > 0) L.push('', `Former ids that still play the effect that has them now: ${old.map(([a, id]) => `\`${a}\` -> \`${id}\``).join(', ')}.`);
  L.push('');
  return L;
}

/** Prefer a shot that signals impact. The example still runs if an installed replacement only signals its end. */
function chainSection(data) {
  const records = data.effects.map((e) => e.record).filter((r) => !CYCLIC.has(r.timing));
  if (!records.length) return [];
  const pick = (id) => records.find((r) => r.id === id) ?? records.find((r) => id.startsWith(`${r.category}.`)) ?? records[0];
  const shot = pick('projectile.bolt');
  const blast = pick('explosion.blast');
  const smoke = pick('smoke.dust-cloud');
  const after = shot.signals.some((s) => s.name === 'hit') ? 'hit' : 'end';
  return [
    '## Chain effects', '',
    '`fx.sequence([...])`: in order. `fx.compose([...])`: together. The second argument styles all steps.',
    "In a chain, `after` means the previous step's `'end'` (default), seconds from its start or a signal it sends.",
    `Run \`node vfx.mjs add ${shot.id} ${blast.id} ${smoke.id} --to .\`; replace \`fx.play\` in the Node example:`,
    '```js',
    'const steps = [',
    `  { effect: '${shot.id}', x: 40, target: [320, 180] },`,
    `  { effect: '${blast.id}', after: '${after}' },`,
    `  { effect: '${smoke.id}', after: 0.2 }`,
    '];',
    'fx.sequence(steps, { x: 320, y: 180, hue: 40 });',
    '```',
    "Name a combo in `createVfx` with `combos: { shot: { steps, chain: true } }`, then call `fx.play('shot')`.", '',
  ];
}

/**
 * llms.txt: the short page an agent reads first. Its first screen is "keywords in, a playing effect out", with the
 * few working lines for each way to get there; everything else is one line each, and the full reference
 * (every effect, host, option and event) is llms-full.txt. Every code block in it is run by a test.
 */
export function llmsText(data, index, runtime, {
  js = false, words = 'coin pickup', answer = 'pickup.coin', threshold = 0.5,
  entries = data.effects.map(effectEntry), full = llmsFullText(data, index, runtime, { js, entries }),
} = {}) {
  const dist = prebuiltBase(index.registry, index.version);
  const reference = `${BASE}llms-full.txt (${Buffer.byteLength(full)} bytes, about ${Math.round(full.length / 4)} tokens). Do not load it whole; use /registry/effects/<id>.json or /registry/llms/<category>.txt.`;
  const L = [];
  L.push('# OpenVFX', '');
  L.push(`> OpenVFX is a library of ready-made game visual effects for AI coding agents: ${data.effects.length} effects, ${data.THEMES.length} art styles (themes) and ${data.ELEMENTS.length} elements, each effect one small TypeScript file over a shared core, with sound, camera feel, a reduced-motion version and a flash limit. Give it a few words and it gives you a playing effect.`, '');
  L.push(`Registry ${index.version} (revision ${index.revision}). Gallery: ${SITE}`);
  L.push(`Full reference (every effect with its parameters, parts and variants; every host, option and game event): ${reference}`);
  L.push(`Machine-readable: ${BASE}index.json (every effect), ${BASE}k/v1/manifest.json (the keyword index).`, '');

  L.push('## Get an effect by keywords', '');
  L.push(`Words in, a playing effect out. Name what happens in your game in plain words ("${words}", "red explosion", "pixel heal", "icy arrow"): the best effect comes back with the options your colour, style and element words ask for. Pick the way that fits your game.`, '');
  if (js) {
    L.push('**A web page, nothing installed.** One script tag; the effect\'s own script is fetched when the words ask for it. Serve the page over http(s): a page opened from disk cannot fetch the keyword index.');
    L.push('```html');
    L.push('<canvas width="640" height="360"></canvas>');
    L.push(`<script src="${dist}openvfx.js"></script>`);
    L.push('<script>');
    L.push("const host = OpenVFX.mountCanvas(document.querySelector('canvas'), { theme: OpenVFX.neon, effects: OpenVFX.EFFECTS });");
    L.push('host.start();');
    L.push(`OpenVFX.play(host.vfx, '${words}', { x: 320, y: 180 });`);
    L.push('</script>');
    L.push('```');
    L.push(`\`OpenVFX.find(words)\` gives the matches without playing them; \`OpenVFX.load(id)\` adds one effect's script. More in the full reference, "No build step".`, '');
  }
  L.push('**Any game: the command line.** The tool is one file with no dependencies (Node 22.18 or newer). `find` ranks the effects for your words and, with `--code`, prints the line that plays the best one with its options written out, so your game needs no index at run time.');
  L.push('```sh');
  L.push(`curl -fsSLO ${BASE}vfx.mjs`);
  L.push(`node vfx.mjs find "${words}" --code`);
  L.push(`node vfx.mjs add ${answer} --to . --host probe --theme ${index.defaults.theme}`);
  L.push('```');
  L.push('For one page with several effects, run `node vfx.mjs find --each "red explosion" "coin pickup" --code`.', '');
  L.push('With no install, `GET https://openvfx.ai/api/search?q=red+explosion&q=coin+pickup&format=code` answers several queries in one call (repeat `q`, up to 50). The same search is an MCP server at `https://openvfx.ai/mcp` (tools `find_effects` and `get_effect`; Claude Code: `claude mcp add --transport http openvfx https://openvfx.ai/mcp`).', '');
  L.push('`add` copies the effect (use the id `find` printed) and the runtime it needs into `vfx/`, checking the sha256 of every file. `--host` is how your game draws: see Hosts below.', '');
  L.push('**Plain Node, no browser, no bundler.** Node 22.18 runs the installed TypeScript files as they are. After the `add` line above, save this as `game.mjs` next to `vfx/` and run `node game.mjs`:');
  L.push('```js');
  L.push("import { createVfx } from './vfx/core/player.ts';");
  L.push("import { EFFECTS } from './vfx/effects/index.ts';");
  L.push(`import { ${index.defaults.theme} } from './vfx/themes/${index.defaults.theme}.ts';`);
  L.push('');
  L.push(`const fx = createVfx({ theme: ${index.defaults.theme}, effects: EFFECTS });`);
  L.push(`fx.play('${answer}', { x: 0, y: 0 });`);
  L.push('for (let i = 0; i < 10; i += 1) fx.update(1 / 60);');
  L.push('const frame = fx.frame();');
  L.push("console.log('drawn', frame.markCount + frame.vertCount + frame.items.length);");
  L.push('```');
  L.push('`fx.frame()` is what a renderer draws; a host does that for you.', '');
  L.push(`**A bundler or ES modules (TypeScript or JavaScript).** Install with the host your game draws with (\`node vfx.mjs add ${answer} --to . --host canvas --theme ${index.defaults.theme}\`), then bundle with a TypeScript-aware bundler such as esbuild (\`esbuild game.ts --bundle --outfile=game.js\`):`);
  L.push('```ts');
  L.push("import { mountCanvas } from './vfx/hosts/canvas.ts';");
  L.push(`import { ${index.defaults.theme} } from './vfx/themes/${index.defaults.theme}.ts';`);
  L.push("import { EFFECTS } from './vfx/effects/index.ts';");
  L.push('');
  L.push(`const host = mountCanvas(document.querySelector('canvas') as HTMLCanvasElement, { theme: ${index.defaults.theme}, effects: EFFECTS });`);
  L.push('host.start();');
  L.push(`host.vfx.play('${answer}', { x: 320, y: 180 });`);
  L.push('```');
  L.push('Add `--js` to `add` for plain JavaScript files (imports then end in `.js`).', '');

  L.push('**What comes back.** Each match has `effect` (the id to play), `options`, `steps` (two effects for a pair, played together), `why` (how it was found: own keyword, judged link, compiled, nearest kind), `p` and `q`. `p` is the chance the effect fits your words: about 0.8 when your words are the effect\'s own name, the calibrated share of a judge\'s grades upheld for a judged link, lower for a candidate made by code, 0.2 or less for the nearest kind\'s lead. `q` is the chance a strict review approves the effect (1 approved, about 0.58 not yet reviewed). Matches are ranked by `p * q`. There is always an answer: when no word matches, the lead effect of the nearest kind, with a low `p`; when `p` is low, try other words or `node vfx.mjs search <word>`.', '');
  L.push(`**Pinning.** The keyword index improves as links are judged, so the same words can give a better effect tomorrow. \`node vfx.mjs find\` prints the index revision; pass \`{ revision: '<r>' }\` as the last argument of \`OpenVFX.find\`, \`load\` or \`play\` (or \`--revision <r>\` to \`find\`) to get that revision's answers for good, or paste the line \`--code\` prints, which needs no index at all.`, '');

  L.push('**Several effects in a row.** Words that name stages (`charge up, then a beam, then an explosion`) come back as one match with `chain: true`: play its `steps` in order with `fx.sequence`, not together. Each step has its own words `q`, fit `p` and `after`, and `--code` prints the whole line. `missed` lists the words of your request that the answer does not cover.', '');
  L.push('## When nothing fits', '');
  L.push(`Every match carries \`p\`. When the best \`p\` is below ${threshold}, or nothing is found, the library has no effect for your words yet: do not force a poor match on the game. Build the effect with OpenVFX and use it in your game, following ${BUILD_URL} (the same steps are in ${REPO}/blob/main/docs/BUILD-AN-EFFECT.md). Then, if your owner's policy allows it, upload it to GitHub as a pull request to ${REPO}, so the next game gets it too: share only the effect file you wrote, never the game's own code, art or anything private, and ask your owner first when you are not sure. \`node vfx.mjs find\` prints a line saying so after weak matches, and \`--json\` gives \`weak: true\` and the address as \`build\`.`, '');

  L.push('## Change any effect', '');
  L.push(`Every effect takes the same options, as the second argument of \`play\` or \`cue\`: ${index.customise.options.map((o) => `\`${o}\``).join(', ')}. Colours go by role (\`colors: ['#ff3030', '#ffd700']\`), \`theme\` and \`element\` take the objects the library exports, \`variant\` a ready-made look, \`params\` the effect's own numbers and \`parts\` one named part (\`parts: { sparks: { off: true } }\`). \`objects: false\` leaves out the thing the effect happens to, to draw it over your own object. \`node vfx.mjs info <id>\` prints an effect's parameters, parts and variants with examples; the full reference gives every option with its range.`, '');

  L.push("One look for the whole game: `const look = preset('pixel gold fast quiet', { themes: THEMES, elements: ELEMENTS })`, then spread `look.options` into `createVfx` or a host's options. `look.text` is the string to keep and pass on.");
  L.push('`reverse: true` plays a one-shot, a transition or a loop backwards (a simulated, sustained or reactive effect stays forward). `repeat: 3`, or `repeat: { count: 3, offset: [40, 0], delay: 0.1 }`, plays up to 32 copies under one handle, in a row or one after another.', '');
  L.push(...chainSection(data));

  const cov = data.kinds && data.kinds.size > 0 ? kindsCoverage(data) : null;
  if (cov) {
    L.push(`## Kinds (${cov.covered} of ${cov.of} have effects)`, '');
    L.push('What an effect draws, whatever it shows. Searching by a kind\'s words finds its effects; the lead is the last-resort answer.');
    for (const [id, k] of data.kinds) L.push(`- \`${id}\`: ${k.title}${k.lead ? `, lead \`${k.lead}\`` : ''}`);
    L.push('');
  }
  const byCategory = new Map();
  let characters = 0;
  for (const { category, line } of entries) {
    byCategory.set(category, (byCategory.get(category) ?? 0) + 1);
    characters += line.length;
  }
  const average = Math.round(characters / (4 * entries.length));
  const counts = [...byCategory].sort((a, b) => b[1] - a[1]).map(([c, n]) => `\`${c}\` ${n}`).join(', ');
  L.push('## Categories', '');
  L.push(`An effect id is \`<category>.<name>\`. Fetch ${BASE}llms/<category>.txt only if its count times about ${average} tokens fits your budget; otherwise search by words or get one effect's JSON. ${counts}.`, '');

  L.push('## Hosts', '');
  L.push('Pick the one that matches how your game draws (`--host`, comma-separated for more than one); the full reference has each one\'s set-up.');
  for (const name of index.hosts) {
    const file = runtime[`host:${name}`].files.find((f) => f.path === `hosts/${name}.ts`)?.path ?? `hosts/${name}.ts`;
    const first = headerOf(readFileSync(join(ROOT, file), 'utf8')).prose.split(/(?<=[.:])\s/)[0] ?? '';
    L.push(`- \`${name}\`: ${first.replace(/[:.]$/, '')}.`);
  }
  L.push('');
  L.push('## More', '');
  L.push(`- Full reference: ${reference}`);
  L.push(`- Keyword index (how it works, its files): ${REPO}/blob/main/docs/REGISTRY.md#the-keyword-index`);
  L.push(`- Every effect as data: ${BASE}index.json; one effect: ${BASE}effects/<id>.json`);
  L.push(`- Source: ${REPO}`);
  return `${L.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}

const EFFECT_KEY = '`id`: title (timing, seconds): when to use it. Parameters as name=default (min..max), set with `params`; parts by name, changed with `parts`; ready-made `variant` names. `node vfx.mjs info <id>` explains each.';

/** Include the header itself: recalculate until the digit widths in its size stop changing. */
function categoryText(category, rows) {
  const body = `${EFFECT_KEY}\n${rows.map((e) => e.line).join('\n')}\n`;
  const bodyBytes = Buffer.byteLength(body);
  let header = '';
  for (;;) {
    const bytes = bodyBytes + Buffer.byteLength(header);
    const tokens = Math.round((body.length + header.length) / 4);
    const next = `# OpenVFX: ${category} (${rows.length} effects, ${bytes} bytes, about ${tokens} tokens)\n`;
    if (next === header) return header + body;
    header = next;
  }
}

/** The full reference and the category pages share the same effect lines, in registry order. */
function effectEntry({ record: r }) {
  const params = Object.entries(r.params).map(([n, p]) => `${n}=${fmt(p.default)} (${fmt(p.min)}..${fmt(p.max)})`).join(', ');
  const parts = r.parts.map((p) => p.name).join(', ');
  const gap = r.unnamedLayers > 0 ? ` (${r.unnamedLayers} layer${r.unnamedLayers > 1 ? 's' : ''} unnamed)` : '';
  const variants = r.variants.length > 0 ? ` Variants: ${r.variants.map((v) => v.name).join(', ')}.` : '';
  const kind = r.kind ? ` Kind: ${r.kind}.` : '';
  const objects = r.objects.length > 0 ? ` Objects: ${r.objects.join(', ')}.` : '';
  const line = `- \`${r.id}\`: ${r.title} (${r.timing}, ${fmt(r.duration)}): ${r.use} Params: ${params || 'none'}. Parts: ${parts || 'none named'}${gap}.${variants}${kind}${objects}`;
  return { category: r.category, line };
}

/** llms-full.txt: the full reference, every effect, host, option and game event. llms.txt points to it. */
export function llmsFullText(data, index, runtime, { js = false, entries = data.effects.map(effectEntry) } = {}) {
  const typesSrc = readFileSync(join(ROOT, 'core/types.ts'), 'utf8');
  const playerSrc = readFileSync(join(ROOT, 'core/player.ts'), 'utf8');
  const vocabSrc = readFileSync(join(ROOT, 'events/vocabulary.ts'), 'utf8');
  const bindSrc = readFileSync(join(ROOT, 'events/bindings.ts'), 'utf8');
  const table = exportTable(runtime);
  const ids = new Set(data.effects.map((e) => e.record.id));
  const defaultTheme = index.defaults.theme;
  const hostList = index.hosts.join(', ');
  const L = [];
  L.push('# OpenVFX', '');
  L.push(`> OpenVFX is a library of ready-made game visual effects for AI coding agents: ${data.effects.length} named effects, ${data.THEMES.length} themes (art styles) and ${data.ELEMENTS.length} elements, each effect one small TypeScript file over a shared core, with sound, camera feel, a reduced-motion version and a flash limit. The named ones are not the limit: every effect also plays a different take by number (\`vary\`), stacks its variants, takes options for each named part, joins any other effect in a combo, and plays in any style or element mixed from the named ones, made from a colour or generated by number (\`./vfx/core/mix.ts\`). Copy the effects you need into your game with one command, then start one with one line, such as \`fx.cue('hit.heavy', { x, y })\`.`, '');
  L.push(`Registry ${index.version} (revision ${index.revision}). Gallery: ${SITE} Machine-readable index: ${BASE}index.json`, '');

  L.push('## Install', '');
  L.push('Needs Node 22.18 or newer. The tool is one file with no dependencies; it checks the sha256 of every file before writing it.');
  L.push('```sh');
  L.push(`curl -fsSLO ${BASE}vfx.mjs`);
  L.push('node vfx.mjs search explosion');
  L.push('node vfx.mjs info explosion.blast');
  L.push(`node vfx.mjs add explosion.blast pickup.coin --to . --host ${index.defaults.host} --theme ${defaultTheme} --events`);
  L.push('node vfx.mjs verify --to .');
  L.push('```');
  L.push('`add` writes `vfx/` under `--to`: the effect files, the shared runtime for that host and theme, `vfx/effects/index.ts` (the `EFFECTS` list of what you installed) and `vfx/vfx.lock.json` (every file with its sha256). Run `add` again to add more: other effect ids, or with no ids and just `--host` or `--theme` to add a host or a theme to what is installed. It never overwrites a file you edited unless you pass `--force`.');
  L.push(`Hosts (\`--host\`, comma-separated for more than one): ${hostList}. Themes (\`--theme\`, comma-separated too): ${index.themes.join(', ')}, all. \`--events\` adds the event bindings (needed for \`fx.cue\`), \`--elements\` the elements.`);
  L.push('The files are TypeScript and import each other with `.ts` paths: bundle your game with a TypeScript-aware bundler such as esbuild (`esbuild game.ts --bundle --outfile=game.js`). Paths below assume your code sits next to the `vfx/` folder.');
  L.push(`From a clone of ${REPO}, run \`node tools/vfx.mjs\` with the same commands; it reads the checkout and needs no network.`, '');
  if (js) L.push(...noBuildSection(index));

  L.push(...customiseSection(data, table));

  L.push('## Set up one host', '');
  L.push('Pick the one host that matches how your game draws, and add the helpers you want to it (`--host canvas2d,sound,feel`):');
  for (const name of index.hosts) {
    const file = runtime[`host:${name}`].files.find((f) => f.path === `hosts/${name}.ts`)?.path ?? `hosts/${name}.ts`;
    const first = headerOf(readFileSync(join(ROOT, file), 'utf8')).prose.split(/(?<=[.:])\s/)[0] ?? '';
    L.push(`- \`${name}\`: ${first.replace(/[:.]$/, '')}.`);
  }
  L.push('Every host works in effect units: one unit is about one character\'s width, and the `unit` option says how many of your game\'s own length units (pixels, metres) that is. Positions you pass to `play` and `cue` are in your game\'s own coordinates.', '');
  const packages = packageImports(runtime);
  for (const name of index.hosts) L.push(...hostSection(name, runtime, table, defaultTheme, packages), '');

  L.push('## The player', '');
  L.push('The player is what you call every frame and on every game event. Below it is called `fx`: `host.vfx` from a host that makes it, or `createVfx(options)` from `./vfx/core/player.ts`.');
  L.push(...memberLines(interfaceMembers(playerSrc, 'Vfx'), 'fx.'), '');
  L.push('Options for `createVfx` and the hosts (`theme` and `effects` are required):');
  L.push(...memberLines(interfaceMembers(typesSrc, 'VfxOptions')), '');
  L.push('`on` takes callbacks:');
  L.push(...memberLines(interfaceMembers(typesSrc, 'HostCallbacks')), '');

  L.push('## cue or play', '');
  L.push(headerOf(vocabSrc).prose);
  L.push(headerOf(bindSrc).prose);
  L.push("Use `fx.cue('<event>', options)` when an event below fits; use `fx.play('<effect id>', options)` to pick the effect yourself or to change its parameters.", '');

  L.push('## Play options (the second argument of play and cue)', '');
  L.push(...memberLines(interfaceMembers(typesSrc, 'PlayOptions')));
  L.push('And every option under "Customise any effect" (`Styling`): colours, size, strength, speed, sound, camera, parts and `params`.', '');

  L.push('## Stopping effects that run until stopped', '');
  L.push('`play` and `cue` return a handle:');
  L.push(...memberLines(interfaceMembers(typesSrc, 'Handle'), 'handle.'));
  const cyclic = data.effects.filter((e) => CYCLIC.has(e.record.timing)).map((e) => `${e.record.id} (${e.record.timing})`);
  L.push(`These effects run until you call \`handle.stop()\` or pass \`hold\`: ${cyclic.join(', ') || 'none'}. All others end by themselves.`, '');

  L.push('## Themes and elements', '');
  L.push("A theme is the art style; pass exactly one as `theme` (its type is `Theme` from './vfx/core/types.ts'). To switch style, install another with `node vfx.mjs add --theme toon --to .` and pass that one instead, or make one (see Endless styles and elements below). Import the one you installed:");
  for (const t of data.THEMES) L.push(`- \`${t.id}\` (\`import { ${t.id} } from './vfx/themes/${themeFileOf(data, t)}.ts'\`): ${t.about}`);
  L.push("An element recolours elemental effects. Install with `--elements`, then pass `element` to createVfx or to one play call. Pass the element itself, never its name: `element: 'earth'` is refused with one warning and drawn with the game's element. At run time one you write yourself needs only `roles` (`lift`, `jitter` and `sound.pitch` are optional numbers); the `Element` type in `./vfx/core/types.ts` still lists every field, so in TypeScript build it with `makeElement`.");
  for (const e of data.ELEMENTS) L.push(`- \`${data.elementNames.get(e) ?? e.id}\` (from './vfx/elements/index.ts'): ${e.about}`);
  L.push(`Elemental effects: ${data.effects.filter((e) => e.record.elemental).map((e) => e.record.id).join(', ')}.`, '');
  L.push(...endlessSection(data));

  L.push('## Reduced motion and flash safety', '');
  L.push("Pass `reducedMotion: true` when the player asks for less motion (in a browser: `matchMedia('(prefers-reduced-motion: reduce)').matches`). Every effect then plays its calmer version: no full-screen flashes, fewer particles, no camera shake or zoom.");
  L.push('`flashSafe` limits full-screen flashes to three in any second and is on by default; leave it on.');
  const flashy = data.effects.filter((e) => e.record.flashes > 0).map((e) => e.record.id);
  L.push(`Effects with a full-screen flash: ${flashy.join(', ') || 'none'}.`, '');

  L.push('## Sound, camera feel and signals', '');
  L.push("Effects do not play sound or move your camera themselves: they send events through the `on` callbacks, at the right moment, and a helper or your engine acts on them. `--host sound` is a built-in synthesiser (no audio files) and `--host feel` turns shake, hit-stop and zoom into numbers for your own camera; combine their callbacks: `on: { ...synth.callbacks, ...feel.callbacks }`. With neither, effects are silent and the camera stays still; nothing breaks.");
  const signalling = data.effects.filter((e) => e.record.signals.length > 0);
  L.push(`A signal is a named moment a game may act on. Pass \`onSignal\` in the play options to hear the signals of that one play: \`fx.play('transition.iris', { x, y, onSignal: (name) => { if (name === 'covered') showNextScreen(); } })\`. Effects that send signals: ${signalling.map((e) => `${e.record.id} (${e.record.signals.map((s) => `'${s.name}' ${fmt(s.at)} s in`).join(', ')})`).join('; ') || 'none'}.`);
  const warping = data.effects.filter((e) => e.record.warps > 0).map((e) => e.record.id);
  L.push(`Some effects also bend the picture behind them (a shockwave, heat haze). Only hosts that hand over their picture draw that part (canvas2d with \`sceneImage: true\`, opengames2d, canvas with its \`scene\` option); everywhere else the effect plays without it. Effects with such a part: ${warping.join(', ') || 'none'}.`, '');

  const bound = data.EVENTS.filter((e) => ids.has(data.BINDINGS[e.name]?.effect));
  const unbound = data.EVENTS.filter((e) => !ids.has(data.BINDINGS[e.name]?.effect));
  L.push(`## Game events (${bound.length} of ${data.EVENTS.length} answered)`, '');
  L.push("Install with `--events`, pass `events: BINDINGS` (from './vfx/events/bindings.ts'), and install the effect each event names. `state` events run until stopped.");
  for (const e of bound) L.push(`- \`${e.name}\`${e.kind === 'state' ? ' (state)' : ''}: ${e.about} -> ${data.BINDINGS[e.name].effect}`);
  if (unbound.length > 0) L.push(`Also understood, but no effect answers them yet (cue does nothing and warns once): ${unbound.map((e) => e.name).join(', ')}.`);
  L.push('');

  L.push(...kindsSection(data));

  L.push(`## Effects (${data.effects.length})`, '');
  L.push(EFFECT_KEY);
  for (const { line } of entries) L.push(line);
  L.push('');
  return `${L.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}
