#!/usr/bin/env node
// OpenVFX fetch tool: find ready-made game effects and copy them into a game as source, pinned and checksummed.
// One file, Node built-ins only, so it can be copied into any repository. Nothing fetched is ever executed: the
// registry is read as JSON and every file is checked against its sha256 before anything is written.
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_SOURCE = 'https://openvfx.ai/registry/';
const FORMAT = 1;
const LOCK = 'vfx.lock.json';
const INDEX_TS = 'effects/index.ts';
const INDEX_JS = 'effects/index.js';
/** A registry's plain JavaScript mirror is in its js/ folder; the mirror's index.json and a lock say `language: 'js'`. */
const PLAIN = 'js';
const MAX_FILE = 4 * 1024 * 1024;
const MAX_JSON = 16 * 1024 * 1024;
const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);

export const HELP = `OpenVFX: ready-made game effects, copied into your game as checksummed source.

  node vfx.mjs search <words> [--limit 10] [--json]     find effects (English or Chinese)
  node vfx.mjs find <words> [--code] [--limit 5] [--json]  the best effects and presets for words, with the options
                                                        their colour, style and element words ask for; --code
                                                        prints a whole page that plays the first
  node vfx.mjs info <id> [--json]                       parameters, events, timing and a snippet
  node vfx.mjs add <id>... [--to <dir>] [--host canvas] [--theme neon] [--events] [--elements] [--js] [--force]
                                                        copy effects and the runtime they need into <dir>/vfx/
  node vfx.mjs list [--to <dir>] [--json]               what is installed
  node vfx.mjs verify [--to <dir>]                      re-check every file against vfx/vfx.lock.json
  node vfx.mjs update [--to <dir>] [--force]            re-install everything in the lock from the registry

--to defaults to the current folder. --host and --theme take a comma-separated list; --theme all installs every
theme. --from <folder or URL> reads another registry: a URL, a folder made by tools/registry.mjs --out, or an
OpenVFX checkout. Default: the checkout this file sits in, else ${DEFAULT_SOURCE}
--js installs plain JavaScript in place of TypeScript, for a game with no build step: the same files, converted
when the registry was built. A vfx folder holds one of the two; later commands in a JavaScript one need no flag.
Exit codes: 0 done, 1 failed or files differ, 2 unknown id or bad arguments.`;

class Fail extends Error {
  constructor(message, code = 1) {
    super(message);
    this.code = code;
  }
}

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const isUrl = (s) => /^https?:\/\//i.test(s);
const ID = /^[a-z]+\.[a-z0-9]+(-[a-z0-9]+)*$/;
const SET = /^[a-z0-9]+(:[a-z0-9-]+)?$/;
const HEX = /^[0-9a-f]{64}$/;
const SAFE_PATH = /^[A-Za-z0-9_][A-Za-z0-9._-]*(\/[A-Za-z0-9_][A-Za-z0-9._-]*)*$/;
const SAFE_EXT = /\.(ts|js|mjs|json|glsl|wgsl)$/;
const DEVICE = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i;

/**
 * A registry path must be a plain relative path with forward slashes: no '..', no absolute or drive paths, no
 * backslashes, no device names. The files this tool generates itself can never come from a registry.
 */
export function checkPath(p, { generated = false } = {}) {
  const ok = typeof p === 'string' && p.length > 0 && p.length <= 200 && SAFE_PATH.test(p) && SAFE_EXT.test(p)
    && !p.split('/').some((s) => s === '.' || s === '..' || DEVICE.test(s));
  if (!ok) throw new Fail(`Refused an unsafe path from the registry: ${JSON.stringify(p)}`);
  if (!generated && (p === LOCK || p === INDEX_TS || p === INDEX_JS)) throw new Fail(`Refused: the registry may not supply ${p}`);
  return p;
}

function checkFileEntry(f) {
  if (!f || typeof f !== 'object' || !HEX.test(f.sha256) || !Number.isInteger(f.bytes) || f.bytes < 0 || f.bytes > MAX_FILE) {
    throw new Fail(`Refused a malformed file entry in the registry: ${JSON.stringify(f)?.slice(0, 120)}`);
  }
  return { path: checkPath(f.path), sha256: f.sha256, bytes: f.bytes };
}

/** Same rule as tools/lib/registry.mjs contentHash: one hash over every path, checksum and size. */
export function contentHash(files) {
  return sha256([...files].sort((a, b) => (a.path < b.path ? -1 : 1)).map((f) => `${f.path} ${f.sha256} ${f.bytes}\n`).join(''));
}

/**
 * The installed vfx/effects/index.ts: the same shape as the repository's generated effects/index.ts. With `js`, the
 * installed vfx/effects/index.js of a plain JavaScript install: the same list with no types.
 */
export function effectIndexSource(files, js = false) {
  const names = files.map((_, i) => `e${i}`);
  return [
    '// Generated by vfx.mjs from the effects in vfx.lock.json. Do not edit; run node vfx.mjs add <id> to add one.',
    ...(js ? [] : ["import type { EffectDef } from '../core/types.ts';"]),
    ...files.map((file, i) => `import ${names[i]} from './${file.replace(/^effects\//, '')}';`),
    '',
    `export const EFFECTS${js ? '' : ': readonly EffectDef[]'} = [${names.join(', ')}];`,
    '',
  ].join('\n');
}

const fileOfEffect = (id, js = false) => `effects/${id.split('.')[0]}/${id.split('.')[1]}.${js ? 'js' : 'ts'}`;

// ---------------------------------------------------------------- arguments

function parseArgs(argv) {
  const words = [];
  const flags = { host: [], theme: [] };
  const valued = new Set(['to', 'from', 'host', 'theme', 'limit']);
  const switches = new Set(['json', 'events', 'elements', 'force', 'help', 'js', 'code']);
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      words.push(arg);
      continue;
    }
    const eq = arg.indexOf('=');
    const key = arg.slice(2, eq > 0 ? eq : undefined);
    if (switches.has(key)) {
      flags[key] = true;
      continue;
    }
    if (!valued.has(key)) throw new Fail(`Unknown option ${arg}. Run: node vfx.mjs help`, 2);
    const value = eq > 0 ? arg.slice(eq + 1) : argv[(i += 1)];
    if (value === undefined || value === '' || value.startsWith('--')) throw new Fail(`${arg} needs a value`, 2);
    if (key === 'host' || key === 'theme') flags[key].push(...value.split(',').map((s) => s.trim()).filter(Boolean));
    else flags[key] = value;
  }
  if (flags.limit !== undefined && !(Number.isInteger(Number(flags.limit)) && Number(flags.limit) > 0)) throw new Fail('--limit needs a whole number', 2);
  return { words, flags };
}

// ---------------------------------------------------------------- sources

/** Read a response body, stopping at `limit` bytes so a hostile server cannot fill the memory. */
async function readLimited(response, limit, what) {
  const declared = Number(response.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > limit) throw new Fail(`${what} is larger than ${limit} bytes`);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body ?? []) {
    size += chunk.length;
    if (size > limit) throw new Fail(`${what} is larger than ${limit} bytes`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function urlSource(base) {
  let root;
  try {
    root = new URL(base.endsWith('/') ? base : `${base}/`);
  } catch {
    throw new Fail(`Not a URL: ${base}`, 2);
  }
  if (root.username || root.password) throw new Fail('Refused a registry URL with a user name or password in it', 2);
  if (root.protocol !== 'https:' && !(root.protocol === 'http:' && LOOPBACK.has(root.hostname))) {
    throw new Fail(`Refused ${root.protocol}//${root.host}: use https (plain http only for this computer)`, 2);
  }
  const get = async (rel, limit) => {
    let url = new URL(rel.split('/').map(encodeURIComponent).join('/'), root);
    for (let hop = 0; hop < 5; hop += 1) {
      let response;
      try {
        response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(60_000) });
      } catch (error) {
        throw new Fail(`Could not fetch ${url.href}: ${error?.cause?.code ?? error?.message ?? error}`);
      }
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        await response.body?.cancel();
        const next = location ? new URL(location, url) : null;
        // Only same-origin redirects: a registry must not hand the download to another host.
        if (!next || next.origin !== root.origin) throw new Fail(`Refused a redirect from ${url.href} to ${next?.href ?? '(nowhere)'}`);
        url = next;
        continue;
      }
      if (!response.ok) {
        await response.body?.cancel();
        throw Object.assign(new Fail(`${url.href} answered HTTP ${response.status}`), { status: response.status });
      }
      return readLimited(response, limit, url.href);
    }
    throw new Fail(`Too many redirects from ${root.href}`);
  };
  return { label: root.href, record: root.href, url: root.href, meta: (rel) => get(rel, MAX_JSON), file: (path) => get(`files/${path}`, MAX_FILE) };
}

function dirSource(dir) {
  const root = resolve(dir);
  // A checkout keeps the registry in registry/ and the files in place; a published folder has files/ beside index.json.
  let metaRoot;
  let fileRoot;
  if (existsSync(join(root, 'index.json')) && existsSync(join(root, 'files'))) {
    metaRoot = root;
    fileRoot = join(root, 'files');
  } else if (existsSync(join(root, 'registry', 'index.json'))) {
    metaRoot = join(root, 'registry');
    fileRoot = root;
  } else if (existsSync(join(root, 'index.json')) && existsSync(join(root, '..', 'core'))) {
    metaRoot = root;
    fileRoot = resolve(root, '..');
  } else throw new Fail(`No OpenVFX registry in ${dir}: expected index.json with files/, or a checkout with registry/index.json`, 2);
  const inside = (base, rel) => {
    const full = resolve(base, ...rel.split('/'));
    if (!full.startsWith(base + sep)) throw new Fail(`Refused a path outside the registry: ${rel}`);
    return full;
  };
  const read = (full, limit) => {
    let size;
    try {
      size = statSync(full).size;
    } catch {
      throw new Fail(`Missing in the registry: ${full}`);
    }
    if (size > limit) throw new Fail(`${full} is larger than ${limit} bytes`);
    return readFileSync(full);
  };
  // A checkout's registry/ is generated from its files by tools/registry.mjs, so a mismatch there usually means stale.
  const checkout = fileRoot !== join(root, 'files') ? fileRoot : null;
  return { label: root, record: 'local folder', checkout, metaRoot, meta: (rel) => read(inside(metaRoot, rel), MAX_JSON), file: (path) => read(inside(fileRoot, path), MAX_FILE) };
}

/** What to do about a registry whose checksums do not match. */
function staleHint(src) {
  if (src.mirrorOf?.checkout) return `This checkout's plain JavaScript files are stale: run node tools/plain.mjs in ${src.mirrorOf.checkout}, then run this command again.`;
  return src.checkout
    ? `This checkout's generated registry is older than its files: run node tools/registry.mjs in ${src.checkout}, then run this command again.`
    : 'The registry may be stale or tampered with.';
}

/** Where to read from: --from, else the checkout this file sits in, else the public registry. */
function defaultSource() {
  const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const checkout = ['registry/index.json', 'core/types.ts', 'tools/vfx.mjs'].every((p) => existsSync(join(repo, p)));
  return checkout ? repo : DEFAULT_SOURCE;
}

function openSource(from) {
  const where = from ?? defaultSource();
  return isUrl(where) ? urlSource(where) : dirSource(where);
}

async function metaJson(src, rel) {
  const bytes = await src.meta(rel);
  try {
    return { bytes, value: JSON.parse(bytes.toString('utf8')) };
  } catch {
    throw new Fail(`${rel} from ${src.label} is not valid JSON`);
  }
}

async function loadIndex(src) {
  const { value } = await metaJson(src, 'index.json');
  if (value?.name !== 'openvfx' || value.format !== FORMAT || !Array.isArray(value.effects)) {
    throw new Fail(`${src.label} is not an OpenVFX registry this tool can read (format ${FORMAT})`);
  }
  for (const e of value.effects) if (!ID.test(e?.id ?? '')) throw new Fail(`Refused a malformed effect id in the registry: ${JSON.stringify(e?.id)}`);
  return value;
}

async function loadRuntime(src, index) {
  const { bytes, value } = await metaJson(src, 'runtime.json');
  if (sha256(bytes) !== index.runtime?.sha256) throw new Fail(`runtime.json does not match the checksum in index.json; the registry is stale or was changed. ${src.checkout || src.mirrorOf?.checkout ? staleHint(src) : ''}`.trim());
  const sets = {};
  for (const [name, set] of Object.entries(value.sets ?? {})) {
    if (!SET.test(name)) throw new Fail(`Refused a malformed runtime set name: ${JSON.stringify(name)}`);
    sets[name] = { requires: (set.requires ?? []).map(String), packages: (set.packages ?? []).map(String), files: (set.files ?? []).map(checkFileEntry), about: String(set.about ?? '') };
  }
  return sets;
}

async function loadRecord(src, entry) {
  const { value } = await metaJson(src, `effects/${entry.id}.json`);
  if (value?.id !== entry.id || !Array.isArray(value.files)) throw new Fail(`effects/${entry.id}.json does not describe ${entry.id}`);
  const files = value.files.map(checkFileEntry);
  if (contentHash(files) !== entry.hash) throw new Fail(`effects/${entry.id}.json does not match its hash in index.json; the registry is stale or was changed. ${src.checkout || src.mirrorOf?.checkout ? staleHint(src) : ''}`.trim());
  return { ...value, files };
}

/**
 * Open the registry to read and load its index. With `js`, the registry's plain JavaScript mirror is opened in its
 * place: the js/ folder beside its index.json, a registry of the same shape whose files are JavaScript (tools/plain.mjs
 * writes it when the registry is built). Nothing is converted here. A `from` that already names a mirror is used as it is.
 */
async function openRegistry(from, js = false) {
  const src = openSource(from);
  const index = await loadIndex(src);
  if (!js || index.language === PLAIN) return { src, index };
  const none = 'Use a registry that publishes them, or install the TypeScript files instead: no --js, in a folder that holds no JavaScript install.';
  const again = `run node tools/plain.mjs in ${src.checkout}, then run this command again.`;
  let mirror;
  if (src.url) mirror = urlSource(new URL(`${PLAIN}/`, src.url).href);
  else if (existsSync(join(src.metaRoot, PLAIN, 'index.json'))) mirror = dirSource(join(src.metaRoot, PLAIN));
  else throw new Fail(src.checkout ? `This checkout has no plain JavaScript files yet: ${again}` : `${src.label} has no plain JavaScript files (no ${PLAIN}/index.json). ${none}`);
  mirror.mirrorOf = src;
  let plain;
  try {
    plain = await loadIndex(mirror);
  } catch (error) {
    if (error?.status !== 404) throw error;
    throw new Fail(`${src.label} has no plain JavaScript files (${error.message}). ${none}`);
  }
  if (plain.language !== PLAIN) throw new Fail(`${mirror.label} is not a plain JavaScript registry`);
  if (src.checkout) {
    // A checkout's mirror is generated from its registry and its files, so it can be older than either. sources.json
    // says which registry revision and which TypeScript file each JavaScript file was made from.
    const { value: made } = await metaJson(mirror, 'sources.json');
    if (made?.revision !== index.revision) throw new Fail(`This checkout's plain JavaScript files were made from an older registry: ${again}`);
    mirror.fresh = (path) => {
      const from_ = made.files?.[path];
      let now = null;
      try {
        now = from_ ? sha256(src.file(checkPath(from_.from))) : null;
      } catch {
        now = null;
      }
      if (now === null || now !== from_.sha256) {
        throw new Fail(`${path} was made from an older ${from_?.from ?? 'file'}: nothing was written. This checkout's plain JavaScript files are older than its TypeScript files: run node tools/registry.mjs and then node tools/plain.mjs in ${src.checkout}, then run this command again.`);
      }
    };
  }
  return { src: mirror, index: plain };
}

// ---------------------------------------------------------------- search

// ---- core/find.ts, copied as JavaScript by node tools/find-sync.mjs: do not edit here ----
const FIND_FORMAT = 1;
const SYNONYMS = {
  boom: ["explosion"],
  explode: ["explosion"],
  bomb: ["explosion"],
  grenade: ["explosion"],
  kaboom: ["explosion"],
  coin: ["coin", "pickup"],
  money: ["coin"],
  gold: ["coin"],
  loot: ["pickup"],
  gem: ["coin"],
  score: ["coin"],
  hit: ["impact"],
  damage: ["impact"],
  punch: ["impact"],
  sword: ["slash"],
  blade: ["slash"],
  attack: ["slash"],
  bullet: ["projectile"],
  gun: ["projectile"],
  missile: ["projectile"],
  arrow: ["projectile"],
  spell: ["projectile", "lightning"],
  health: ["heal"],
  hp: ["heal"],
  potion: ["heal"],
  electric: ["lightning"],
  electricity: ["lightning"],
  shock: ["lightning"],
  teleport: ["portal"],
  gate: ["portal"],
  barrier: ["shield"],
  protect: ["shield"],
  armor: ["shield"],
  armour: ["shield"],
  wipe: ["transition"],
  fade: ["transition"],
  scene: ["transition"],
  storm: ["rain", "lightning"],
  water: ["rain"],
  爆炸: ["explosion"],
  爆: ["explosion"],
  金币: ["coin"],
  硬币: ["coin"],
  钱: ["coin"],
  拾取: ["pickup"],
  打击: ["impact"],
  命中: ["impact"],
  受伤: ["impact"],
  刀: ["slash"],
  剑: ["slash"],
  斩: ["slash"],
  子弹: ["projectile"],
  射击: ["projectile"],
  治疗: ["heal"],
  加血: ["heal"],
  闪电: ["lightning"],
  雷: ["lightning"],
  护盾: ["shield"],
  传送: ["portal"],
  雨: ["rain"],
  转场: ["transition"],
  过场: ["transition"]
};
const COLOR_WORDS = {
  red: "#ff3030",
  orange: "#ff8800",
  yellow: "#ffff00",
  gold: "#ffd700",
  green: "#22dd55",
  cyan: "#00ffff",
  blue: "#0080ff",
  violet: "#8800ff",
  purple: "#9800ff",
  pink: "#ff66c4",
  white: "#ffffff",
  black: "#000000",
  silver: "#c0c0c0",
  teal: "#00b3b3",
  magenta: "#ff00ff",
  golden: "#ffd700",
  lime: "#bfff00",
  amber: "#ffbf00",
  turquoise: "#40e0d0",
  aqua: "#00ffff"
};
const THEME_ALIASES = { cartoon: "toon", pixelated: "pixel" };
const ELEMENT_ALIASES = {
  electric: "lightning",
  electrical: "lightning",
  electricity: "lightning",
  fiery: "fire",
  flaming: "fire",
  icy: "ice",
  frost: "ice",
  frozen: "ice",
  toxic: "poison",
  magical: "arcane"
};
const STOP_WORDS = /* @__PURE__ */ new Set(["a", "an", "the", "and", "of", "for", "with", "on", "vfx", "effects", "effect"]);
const CJK = "[\\u3400-\\u9fff\\uf900-\\ufaff]";
const CJK_RUN = new RegExp(`${CJK}+`, "g");
const HAS_CJK = new RegExp(CJK);
const ZH_SUB_MAX = 12;
const MARKS = new RegExp("[\\u0300-\\u036f]", "g");
const words = (text) => String(text ?? "").normalize("NFD").replace(MARKS, "").toLowerCase().match(/[a-z0-9]+/g) ?? [];
function stem(w) {
  if (w.length > 4 && w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && /(ches|shes|xes|sses)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}
const nameWords = (name) => [.../* @__PURE__ */ new Set([...words(name), ...words(String(name).replace(/([a-z0-9])([A-Z])/g, "$1 $2"))])];
const phraseOf = (text) => String(text ?? "").toLowerCase().trim().replace(/\s+/g, " ");
const variantsOf = (row) => (Array.isArray(row.variants) ? row.variants : []).map((v) => typeof v === "string" ? { name: v, about: "" } : { name: String(v?.name ?? ""), about: String(v?.about ?? "") });
const paramNames = (row) => Array.isArray(row.params) ? [...row.params] : Object.keys(row.params ?? {});
function put(keys, key, weight) {
  if (key && (keys.get(key) ?? 0) < weight) keys.set(key, weight);
}
function putZh(keys, phrase) {
  put(keys, `Z:${phrase}`, 10);
  if (phrase.length > ZH_SUB_MAX) return;
  for (let i = 0; i < phrase.length; i += 1) for (let j = i + 1; j <= phrase.length; j += 1) put(keys, `z:${phrase.slice(i, j)}`, 8);
}
function effectKeys(row) {
  const keys = /* @__PURE__ */ new Map();
  const latin = (list, weight) => {
    for (const w of list) if (!STOP_WORDS.has(w)) put(keys, stem(w), weight);
  };
  latin([...words(row.id.replace(/[.-]/g, " ")), ...words(row.title)], 10);
  latin((row.find?.en ?? []).flatMap(words), 8);
  latin([...(row.events ?? []).flatMap(words), ...words(row.category)], 6);
  latin([...Array.isArray(row.parts) ? row.parts : [], ...paramNames(row), ...variantsOf(row).map((v) => v.name)].flatMap(nameWords), 4);
  latin([...words(row.use), ...variantsOf(row).flatMap((v) => words(v.about))], 2);
  put(keys, `=${phraseOf(row.id)}`, 100);
  for (const p of [row.title, ...row.find?.en ?? [], ...row.find?.zh ?? []]) put(keys, `=${phraseOf(p)}`, 20);
  for (const p of row.find?.zh ?? []) putZh(keys, phraseOf(p));
  return keys;
}
function presetKeys(p) {
  const keys = /* @__PURE__ */ new Map();
  for (const phrase of p.k) {
    for (const w of words(phrase)) if (!STOP_WORDS.has(w)) put(keys, stem(w), 10);
    put(keys, `=${phraseOf(phrase)}`, 20);
    for (const run of phraseOf(phrase).match(CJK_RUN) ?? []) putZh(keys, run);
  }
  for (const w of (p.more ?? []).flatMap(words)) if (!STOP_WORDS.has(w)) put(keys, stem(w), 4);
  return keys;
}
const effectOrder = (a, b) => words(a.id.replace(/[.-]/g, " ")).length - words(b.id.replace(/[.-]/g, " ")).length || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const presetOrder = (a, b) => words(a.k[0]).length - words(b.k[0]).length || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const PRESET_CAP = 256;
const EFFECT_CAP = 2048;
const findEntryOf = (row) => ({
  id: row.id,
  title: row.title,
  timing: String(row.timing ?? "once"),
  duration: Number(row.duration ?? 1),
  needs: [...row.needs ?? []],
  elemental: row.elemental === true,
  variants: variantsOf(row).map((v) => v.name),
  target: row.target === true
});
function buildIndex(rows, presets = [], cap = PRESET_CAP) {
  const sorted = [...rows].sort(effectOrder);
  const number = new Map(sorted.map((r, i) => [r.id, i]));
  const postings = /* @__PURE__ */ new Map();
  const byKey = /* @__PURE__ */ new Map();
  sorted.forEach((row, ord) => {
    for (const [key, w] of effectKeys(row)) {
      let byWeight = byKey.get(key);
      if (!byWeight) byKey.set(key, byWeight = []);
      (byWeight[w] ??= []).push(ord);
    }
  });
  for (const [key, byWeight] of byKey) postings.set(key, capped(byWeight, EFFECT_CAP));
  const dropped = [];
  const kept = presets.filter((p) => {
    if (number.has(p.e)) return true;
    dropped.push({ id: p.id, e: p.e });
    return false;
  }).sort(presetOrder);
  const extra = /* @__PURE__ */ new Map();
  kept.forEach((p, i) => {
    const ord = sorted.length + i;
    for (const [key, w] of presetKeys(p)) {
      let byWeight = extra.get(key);
      if (!byWeight) extra.set(key, byWeight = []);
      (byWeight[w] ??= []).push(ord);
    }
  });
  for (const [key, byWeight] of extra) postings.set(key, [...postings.get(key) ?? [], ...capped(byWeight, cap)]);
  return {
    effects: sorted.map(findEntryOf),
    presets: kept.map((p) => ({ id: p.id, e: number.get(p.e) ?? 0, o: p.o ?? {}, title: String(p.k[0] ?? "") })),
    postings,
    dropped
  };
}
function capped(byWeight, cap) {
  const out = [];
  for (let w = byWeight.length - 1; w >= 0 && out.length < cap * 2; w -= 1) {
    for (const ord of byWeight[w] ?? []) {
      if (out.length >= cap * 2) break;
      out.push(ord, w);
    }
  }
  return out;
}
function fnv1a(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
const bucketOf = (key, buckets) => fnv1a(key.startsWith("z:") || key.startsWith("Z:") ? `z:${key.slice(2, 3)}` : key) % buckets;
function plan(query, themes = []) {
  const phrase = phraseOf(query);
  const all = words(phrase);
  const themeSet = new Set(themes);
  const isStyle = (w) => STOP_WORDS.has(w) || Object.hasOwn(COLOR_WORDS, w) || themeSet.has(THEME_ALIASES[w] ?? w);
  const latin = [...new Set(all)];
  const subject = latin.filter((w) => !isStyle(w));
  const cjk = [...new Set(phrase.match(CJK_RUN) ?? [])];
  const terms = subject.length > 0 || cjk.length > 0 ? [...subject, ...cjk] : latin;
  const tokens = terms.map((token) => ({ token, alts: altsOf(token) }));
  return { phrase, all, tokens };
}
function latinAlts(word, factor, group) {
  const s = stem(word);
  return [{ key: s, factor, group }, ...s.length >= 3 ? [{ key: s, factor: factor / 3, group, prefix: true }] : []];
}
function altsOf(token) {
  if (!HAS_CJK.test(token)) {
    const syns = SYNONYMS[token] ?? SYNONYMS[stem(token)] ?? [];
    return [...latinAlts(token, 1, "a"), ...syns.flatMap((syn) => latinAlts(syn, 0.7, "s"))];
  }
  const alts = [{ key: `Z:${token}`, factor: 1, group: "a" }, { key: `z:${token}`, factor: 1, group: "a" }];
  if (token.length <= ZH_SUB_MAX + 8) {
    for (let i = 0; i < token.length; i += 1) for (let j = i + 1; j <= token.length; j += 1) {
      if (j - i < token.length) alts.push({ key: `Z:${token.slice(i, j)}`, factor: 0, value: 8, group: "a" });
    }
  }
  for (let i = 0; i + 2 <= token.length; i += 1) alts.push({ key: `z:${token.slice(i, i + 2)}`, factor: 0, value: 3, group: "b" });
  for (const [key, syns] of Object.entries(SYNONYMS)) {
    if (/^[a-z]/.test(key) || !token.includes(key)) continue;
    for (const syn of syns) alts.push(...latinAlts(syn, 0.7, "s"));
  }
  return alts;
}
function keysOf(p) {
  const keys = /* @__PURE__ */ new Set([`=${p.phrase}`]);
  for (const t of p.tokens) for (const a of t.alts) if (!a.prefix) keys.add(a.key);
  return [...keys];
}
function score(p, lookup) {
  const matched = /* @__PURE__ */ new Map();
  const total = /* @__PURE__ */ new Map();
  for (const { alts } of p.tokens) {
    const a = /* @__PURE__ */ new Map();
    const b = /* @__PURE__ */ new Map();
    const s = /* @__PURE__ */ new Map();
    const into = (m, ord, v) => {
      if (v > (m.get(ord) ?? 0)) m.set(ord, v);
    };
    for (const alt of alts) {
      const target = alt.group === "a" ? a : alt.group === "b" ? b : s;
      const keys = alt.prefix ? [...lookup.prefixes?.(alt.key) ?? []].filter((k) => k !== alt.key) : [alt.key];
      for (const key of keys) {
        const list = lookup.get(key);
        if (!list) continue;
        for (let i = 0; i + 1 < list.length; i += 2) into(target, list[i], alt.value ?? list[i + 1] * alt.factor);
      }
    }
    for (const [ord, v] of b) if (!a.has(ord)) a.set(ord, v);
    for (const [ord, v] of s) into(a, ord, v);
    for (const [ord, v] of a) {
      if (v <= 0) continue;
      matched.set(ord, (matched.get(ord) ?? 0) + 1);
      total.set(ord, (total.get(ord) ?? 0) + v);
    }
  }
  const exact = lookup.get(`=${p.phrase}`) ?? [];
  for (let i = 0; i + 1 < exact.length; i += 2) {
    const ord = exact[i];
    matched.set(ord, p.tokens.length);
    total.set(ord, Math.max(total.get(ord) ?? 0, 10 * p.tokens.length) + exact[i + 1]);
  }
  const out = [];
  for (const [ord, m] of matched) out.push({ ord, matched: m, score: total.get(ord) ?? 0 });
  return out.sort((x, y) => y.matched - x.matched || y.score - x.score || x.ord - y.ord);
}
function styleFromWords(all, effect, themes = [], elements = []) {
  const style = {};
  const palette = [...new Set(all.map((w) => COLOR_WORDS[w]).filter((c) => typeof c === "string"))].slice(0, 4);
  if (palette.length > 0) style.colors = palette;
  const theme = all.map((w) => THEME_ALIASES[w] ?? w).find((w) => themes.includes(w));
  if (theme) style.theme = theme;
  const element = all.map((w) => ELEMENT_ALIASES[w] ?? w).find((w) => elements.includes(w));
  if (effect.elemental && element) style.element = element;
  const said = ` ${all.join(" ")} `;
  const variant = effect.variants.find((name) => said.includes(` ${words(String(name).replace(/([a-z0-9])([A-Z])/g, "$1 $2")).join(" ")} `));
  if (variant) style.variant = variant;
  return style;
}
function matchOf(s, p, effect, preset, themes, elements) {
  const words2 = styleFromWords(p.all, effect, themes, elements);
  return {
    kind: preset ? "preset" : "effect",
    id: preset ? preset.id : effect.id,
    effect: effect.id,
    title: preset ? preset.title : effect.title,
    matched: s.matched,
    score: s.score,
    options: { ...preset?.o ?? {}, ...words2 },
    timing: effect.timing,
    duration: effect.duration,
    needs: effect.needs,
    target: effect.target
  };
}
const built = /* @__PURE__ */ new WeakMap();
const NO_PRESETS = [];
function memoryIndex(rows, presets = NO_PRESETS) {
  let byPresets = built.get(rows);
  if (!byPresets) built.set(rows, byPresets = /* @__PURE__ */ new WeakMap());
  let made = byPresets.get(presets);
  if (!made) {
    const index = buildIndex(rows, presets);
    const latin = [...index.postings.keys()].filter((k) => /^[a-z0-9]+$/.test(k)).sort();
    const prefixes = (s) => {
      let lo = 0;
      let hi = latin.length;
      while (lo < hi) {
        const mid = lo + hi >> 1;
        if (latin[mid] < s) lo = mid + 1;
        else hi = mid;
      }
      const out = [];
      for (let i = lo; i < latin.length && latin[i].startsWith(s); i += 1) out.push(latin[i]);
      return out;
    };
    made = { index, lookup: { get: (k) => index.postings.get(k), prefixes } };
    byPresets.set(presets, made);
  }
  return made;
}
function rank(rows, query, o = {}) {
  const p = plan(query, o.themes);
  if (p.tokens.length === 0) return [];
  const { index, lookup } = memoryIndex(rows, o.presets ?? NO_PRESETS);
  const use = o.prefix === false ? { get: lookup.get } : lookup;
  const n = index.effects.length;
  return score(p, use).slice(0, o.limit ?? 10).map((s) => {
    const preset = s.ord >= n ? index.presets[s.ord - n] : void 0;
    return matchOf(s, p, index.effects[preset ? preset.e : s.ord], preset, o.themes ?? [], o.elements ?? []);
  });
}
const bucketPath = (b) => `t/${b}.json`;
const effectPagePath = (ord, page) => `e/${Math.floor(ord / page)}.json`;
const presetPagePath = (n, page) => `p/${Math.floor(n / page)}.json`;
const effectRow = (e) => [e.id, e.title, e.timing, e.duration, e.needs, e.elemental ? 1 : 0, e.variants, e.target ? 1 : 0];
const presetRow = (p) => [p.id, p.e, p.o, p.title];
const fromEffectRow = (r) => ({ id: r[0], title: r[1], timing: r[2], duration: r[3], needs: r[4], elemental: r[5] === 1, variants: r[6], target: r[7] === 1 });
function bucketsFor(index, target = 2048) {
  let numbers = 0;
  for (const list of index.postings.values()) numbers += list.length;
  let n = 16;
  while (numbers / n > target && n < 65536) n *= 2;
  return n;
}
function splitIndex(index, o) {
  const buckets = o.buckets ?? bucketsFor(index);
  const page = o.page ?? 64;
  const files = /* @__PURE__ */ new Map();
  const manifest = {
    format: FIND_FORMAT,
    revision: o.revision,
    effects: index.effects.length,
    presets: index.presets.length,
    buckets,
    page,
    themes: [...o.themes],
    elements: [...o.elements],
    cap: PRESET_CAP
  };
  files.set("manifest.json", manifest);
  const byBucket = Array.from({ length: buckets }, () => ({}));
  for (const key of [...index.postings.keys()].sort()) byBucket[bucketOf(key, buckets)][key] = index.postings.get(key);
  byBucket.forEach((b, i) => files.set(bucketPath(i), b));
  for (let i = 0; i < index.effects.length; i += page) files.set(effectPagePath(i, page), index.effects.slice(i, i + page).map(effectRow));
  for (let i = 0; i < index.presets.length; i += page) files.set(presetPagePath(i, page), index.presets.slice(i, i + page).map(presetRow));
  return files;
}
async function findIndexed(query, store, o = {}) {
  const m = store.manifest;
  if (m.format !== FIND_FORMAT) throw new Error(`OpenVFX: this keyword index is format ${m.format}; this runtime reads format ${FIND_FORMAT}.`);
  const p = plan(query, m.themes);
  if (p.tokens.length === 0) return [];
  const keys = keysOf(p);
  const wanted = [...new Set(keys.map((k) => bucketOf(k, m.buckets)))];
  const buckets = await Promise.all(wanted.map((b) => store.get(bucketPath(b))));
  const merged = /* @__PURE__ */ new Map();
  for (const bucket of buckets) for (const key of keys) if (bucket && Object.hasOwn(bucket, key)) merged.set(key, bucket[key]);
  const top = score(p, { get: (k) => merged.get(k) }).slice(0, o.limit ?? 10);
  const pages = /* @__PURE__ */ new Map();
  const page = (path) => {
    let got = pages.get(path);
    if (!got) pages.set(path, got = store.get(path));
    return got;
  };
  const effectAt = async (ord) => fromEffectRow((await page(effectPagePath(ord, m.page)))[ord % m.page]);
  return Promise.all(top.map(async (s) => {
    if (s.ord < m.effects) return matchOf(s, p, await effectAt(s.ord), void 0, m.themes, m.elements);
    const n = s.ord - m.effects;
    const r = (await page(presetPagePath(n, m.page)))[n % m.page];
    const preset = { id: r[0], e: r[1], o: r[2], title: r[3] };
    return matchOf(s, p, await effectAt(preset.e), preset, m.themes, m.elements);
  }));
}
function playOptions(match, extra = {}, themes = [], elements = []) {
  const o = { ...match.options };
  if (typeof o.theme === "string") {
    const theme = themes.find((t) => t.id === o.theme);
    if (theme) o.theme = theme;
    else delete o.theme;
  }
  if (typeof o.element === "string") {
    const element = elements.find((e) => e.id === o.element);
    if (element) o.element = element;
    else delete o.element;
  }
  const x = typeof extra.x === "number" ? extra.x : 0;
  const y = typeof extra.y === "number" ? extra.y : 0;
  if (match.target && extra.target === void 0) o.target = [x + 120, y];
  if (match.needs.includes("text") && extra.text === void 0) o.text = "+10";
  return { ...o, ...extra };
}
function playCode(match, fx = "fx") {
  const parts = ["x", "y"];
  if (match.target) parts.push("target: [x + 120, y]");
  if (match.needs.includes("text")) parts.push("text: '+10'");
  for (const [k, v] of Object.entries(match.options)) {
    if ((k === "theme" || k === "element") && typeof v === "string") parts.push(`${k}: OpenVFX.${k === "theme" ? "THEMES" : "ELEMENTS"}.find((t) => t.id === '${v}')`);
    else parts.push(`${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${JSON.stringify(v)}`);
  }
  return `${fx}.play('${match.effect}', { ${parts.join(", ")} });`;
}
{
  COLOR_WORDS,
  EFFECT_CAP,
  ELEMENT_ALIASES,
  FIND_FORMAT,
  PRESET_CAP,
  STOP_WORDS,
  SYNONYMS,
  THEME_ALIASES,
  bucketOf,
  bucketPath,
  bucketsFor,
  buildIndex,
  effectKeys,
  effectOrder,
  effectPagePath,
  effectRow,
  findIndexed,
  fnv1a,
  keysOf,
  memoryIndex,
  nameWords,
  plan,
  playCode,
  playOptions,
  presetKeys,
  presetOrder,
  presetPagePath,
  presetRow,
  rank,
  score,
  splitIndex,
  stem,
  styleFromWords,
  words
};
// ---- end of the copy of core/find.ts ----

/**
 * Rank effects for a query (core/find.ts): most query words matched first, then the strongest matches, then the
 * effect whose id says the least else, so "coin" gives pickup.coin before death.coin-burst however many effects there
 * are. Here a word also scores against longer words it begins ("expl" finds explosions).
 */
export function search(index, query, limit = 10) {
  const byId = new Map(index.effects.map((e) => [e.id, e]));
  return rank(index.effects, query, { limit, themes: index.themes ?? [] }).map((m) => byId.get(m.id)).filter(Boolean);
}

export { rank, findIndexed, buildIndex, splitIndex, playCode };

/** The registry's split keyword index (k/v1/), or null when it has none. Its numbers are checked before use. */
async function keywordStore(src) {
  let manifest;
  try {
    manifest = (await metaJson(src, 'k/v1/manifest.json')).value;
  } catch {
    return null;
  }
  const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  const names = (l) => Array.isArray(l) && l.every((t) => typeof t === 'string' && /^[a-z0-9-]{1,40}$/.test(t));
  if (!manifest || !whole(manifest.buckets, 1 << 20) || manifest.buckets < 1 || !whole(manifest.page, 1 << 16) || manifest.page < 1
    || !whole(manifest.effects, 1e7) || !whole(manifest.presets, 1e9) || !names(manifest.themes) || !names(manifest.elements)) {
    throw new Fail(`k/v1/manifest.json from ${src.label} is not a keyword index this tool can read`);
  }
  return { manifest, get: async (path) => (await metaJson(src, `k/v1/${path}`)).value };
}

/** Matches for words: through the registry's keyword index (presets too) when it has one, else over index.json. */
export async function findMatches(src, index, query, limit = 5) {
  const store = await keywordStore(src);
  const matches = store ? await findIndexed(query, store, { limit }) : rank(index.effects, query, { limit, themes: index.themes ?? [] });
  for (const m of matches) if (!ID.test(m.effect)) throw new Fail(`Refused a malformed effect id from the keyword index: ${JSON.stringify(m.effect)}`);
  return { matches, indexed: store !== null };
}

/** A whole page that plays a match: the runtime, that effect's script, a canvas and the play call. */
export function pageCode(match, index, query) {
  const base = `${String(index.registry ?? DEFAULT_SOURCE).replace(/\/?$/, '/')}dist/v${String(index.version ?? '0').split('.')[0]}/`;
  const [category, name] = match.effect.split('.');
  return [
    '<canvas id="fx" width="640" height="360"></canvas>',
    `<script src="${base}openvfx.js"></script>`,
    `<script src="${base}classic/effects/${category}/${name}.js"></script>`,
    '<script>',
    "const host = OpenVFX.mountCanvas(document.getElementById('fx'), { theme: OpenVFX.neon, effects: OpenVFX.EFFECTS });",
    'host.start();',
    'const fx = host.vfx, x = 320, y = 180;',
    playCode(match),
    `// Or by words, loading the effect when asked: OpenVFX.play(host.vfx, ${JSON.stringify(String(query))}, { x, y });`,
    '</script>',
  ].join('\n');
}

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

/** Ids close to a mistyped one: by spelling, by the name after the dot, then by search. */
export function nearest(index, given, count = 3) {
  const g = String(given).toLowerCase();
  const scored = index.effects.map((e) => ({ id: e.id, d: Math.min(distance(g, e.id), distance(g, e.id.split('.')[1]) + 1) }));
  const close = scored.filter((s) => s.d <= Math.max(2, Math.floor(g.length * 0.3))).sort((a, b) => a.d - b.d || (a.id < b.id ? -1 : 1)).map((s) => s.id);
  // Spelling first; a search on the words only when nothing is spelt alike.
  if (close.length === 0) for (const e of search(index, g.replace(/[.-]/g, ' '), count)) close.push(e.id);
  return close.slice(0, count);
}

function entryOf(index, id) {
  const entry = index.effects.find((e) => e.id === id);
  if (entry) return entry;
  const near = nearest(index, id);
  throw new Fail(`Unknown effect "${id}".${near.length > 0 ? ` Did you mean: ${near.join(', ')}?` : ''}\nFind effects with: node vfx.mjs search <words>`, 2);
}

// ---------------------------------------------------------------- installing

function readLock(vfxDir) {
  const path = join(vfxDir, LOCK);
  if (!existsSync(path)) return null;
  let lock;
  try {
    lock = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    throw new Fail(`${path} is not valid JSON; fix it or delete the vfx folder and add again`);
  }
  if (lock?.format !== FORMAT || typeof lock.files !== 'object' || typeof lock.effects !== 'object' || (lock.language !== undefined && lock.language !== PLAIN)) throw new Fail(`${path} is not a lock this tool can read`);
  for (const [p, f] of Object.entries(lock.files)) {
    checkPath(p, { generated: true });
    if (!HEX.test(f?.sha256 ?? '')) throw new Fail(`${path} has a malformed entry for ${p}`);
  }
  for (const id of Object.keys(lock.effects)) if (!ID.test(id)) throw new Fail(`${path} names a malformed effect id ${JSON.stringify(id)}`);
  return lock;
}

const sortKeys = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));

function diskHash(full) {
  try {
    return sha256(readFileSync(full));
  } catch {
    return null;
  }
}

/** Write through a temporary file in the same folder, so a file is either the old one or the whole new one. */
function writeAtomic(vfxDir, rel, data) {
  const full = resolve(vfxDir, ...rel.split('/'));
  if (!full.startsWith(vfxDir + sep)) throw new Fail(`Refused a path outside ${vfxDir}: ${rel}`);
  mkdirSync(dirname(full), { recursive: true });
  // A symlinked folder inside vfx/ must not lead the write somewhere else.
  if (!realpathSync(dirname(full)).startsWith(realpathSync(vfxDir))) throw new Fail(`Refused: ${rel} leads outside ${vfxDir}`);
  const tmp = `${full}.${randomBytes(6).toString('hex')}.tmp`;
  writeFileSync(tmp, data);
  try {
    renameSync(tmp, full);
  } catch (error) {
    rmSync(tmp, { force: true });
    throw error;
  }
}

function setsFor(sets, hosts, themes, extra) {
  const names = ['core'];
  for (const h of hosts) {
    if (!sets[`host:${h}`]) throw new Fail(`No host "${h}". Hosts: ${Object.keys(sets).filter((n) => n.startsWith('host:')).map((n) => n.slice(5)).join(', ')}`, 2);
    names.push(`host:${h}`);
  }
  for (const t of themes) {
    const name = t === 'all' ? 'themes' : `theme:${t}`;
    if (!sets[name]) throw new Fail(`No theme "${t}". Themes: ${Object.keys(sets).filter((n) => n.startsWith('theme:')).map((n) => n.slice(6)).join(', ')}, all`, 2);
    names.push(name);
  }
  for (const n of extra) if (sets[n]) names.push(n);
  const out = new Set();
  const visit = (n) => {
    if (out.has(n)) return;
    if (!sets[n]) throw new Fail(`The registry's runtime set "${n}" is missing`);
    out.add(n);
    for (const r of sets[n].requires) visit(r);
  };
  names.forEach(visit);
  return Object.keys(sets).filter((n) => out.has(n));
}

/**
 * Install effects and runtime sets into <to>/vfx/. Plans every file first, fetches and checks every checksum,
 * and only then writes, so a bad download leaves the folder as it was.
 */
async function install({ ids, to, from, hosts, themes, events, elements, force, js = false }) {
  const target = resolve(to ?? '.');
  const vfxDir = join(target, 'vfx');
  const lock = readLock(vfxDir);
  // One vfx folder holds one kind of file. A JavaScript install stays JavaScript with no flag; a TypeScript one is never mixed.
  const lockJs = lock?.language === PLAIN;
  const mixed = (asked, fix) => new Fail(`${vfxDir} holds TypeScript files and ${asked}: one vfx folder holds one of the two. ${fix}`, 2);
  if (lock && js && !lockJs) throw mixed('--js asks for JavaScript', `To add to it, run the command again without --js. To change it to JavaScript, delete ${vfxDir} and add its effects again with --js.`);
  const { src, index } = await openRegistry(from, js || lockJs);
  const isJs = index.language === PLAIN;
  if (lock && isJs && !lockJs) throw mixed(`${src.label} is a plain JavaScript registry`, `Give the TypeScript registry with --from, or delete ${vfxDir} and add its effects again with --js.`);
  const indexPath = isJs ? INDEX_JS : INDEX_TS;
  const entries = ids.map((id) => entryOf(index, id));
  const sets = await loadRuntime(src, index);
  const lockedSets = lock?.sets ?? [];
  const pick = (given, prefix, fallback) => (given.length > 0 ? given : lockedSets.some((s) => s.startsWith(prefix)) ? [] : fallback ? [fallback] : []);
  const chosenHosts = pick(hosts, 'host:', index.defaults?.host);
  const chosenThemes = pick(themes, 'theme', index.defaults?.theme);
  const extra = [...lockedSets, ...(events ? ['events'] : []), ...(elements ? ['elements'] : [])];
  const setNames = setsFor(sets, chosenHosts, chosenThemes, extra);

  // The plan: path -> wanted checksum, from the runtime sets and every requested effect.
  const plan = new Map();
  const want = (f, from_) => {
    const had = plan.get(f.path);
    if (had && had.sha256 !== f.sha256) throw new Fail(`The registry lists ${f.path} twice with different checksums (${had.from} and ${from_})`);
    plan.set(f.path, { ...f, from: from_ });
  };
  for (const n of setNames) for (const f of sets[n].files) want(f, n);
  const records = [];
  for (const entry of entries) {
    const record = await loadRecord(src, entry);
    if (!record.files.some((f) => f.path === fileOfEffect(entry.id, isJs))) throw new Fail(`effects/${entry.id}.json does not include ${fileOfEffect(entry.id, isJs)}`);
    for (const f of record.files) want(f, entry.id);
    records.push(record);
  }

  const effects = { ...(lock?.effects ?? {}) };
  for (const r of records) effects[r.id] = { hash: r.hash, title: String(r.title ?? ''), files: r.files.map((f) => f.path) };
  const indexText = effectIndexSource(Object.keys(effects).map((id) => fileOfEffect(id, isJs)).sort(), isJs);
  const indexHash = sha256(indexText);

  const lockFiles = { ...(lock?.files ?? {}) };
  const toFetch = [];
  const conflicts = [];
  const kept = [];
  /** Files already installed that the registry has changed since: replaced by this run. */
  const updated = [];
  let unchanged = 0;
  const decide = (rel, wanted, onWrite) => {
    const disk = diskHash(join(vfxDir, ...rel.split('/')));
    const locked = lock?.files?.[rel]?.sha256 ?? null;
    if (disk === wanted) unchanged += 1;
    else if (disk === null || disk === locked) {
      if (disk !== null && rel !== indexPath) updated.push(rel);
      onWrite();
    }
    else if (locked === wanted && !force) kept.push(rel); // edited here, unchanged upstream: keep the edit
    else if (force) onWrite();
    else conflicts.push(rel);
  };
  for (const f of plan.values()) {
    decide(f.path, f.sha256, () => toFetch.push(f));
    lockFiles[f.path] = { sha256: f.sha256, bytes: f.bytes };
  }
  let writeIndex = false;
  decide(indexPath, indexHash, () => {
    writeIndex = true;
  });
  lockFiles[indexPath] = { sha256: indexHash, bytes: Buffer.byteLength(indexText), generated: true };
  if (conflicts.length > 0) {
    throw new Fail(`Not overwriting ${conflicts.length} file(s) changed in ${vfxDir} that the registry also changed:\n${conflicts.map((c) => `  ${c}`).join('\n')}\nKeep a copy of your edits, then run again with --force to replace them.`);
  }

  // Fetch and check everything before writing anything.
  if (src.fresh) for (const f of plan.values()) src.fresh(f.path);
  const data = new Map();
  for (const f of toFetch) {
    const bytes = await src.file(f.path);
    if (bytes.length !== f.bytes || sha256(bytes) !== f.sha256) {
      throw new Fail(`Checksum mismatch for ${f.path} from ${src.label}: nothing was written. ${staleHint(src)}`);
    }
    data.set(f.path, bytes);
  }
  mkdirSync(vfxDir, { recursive: true });
  for (const [rel, bytes] of data) writeAtomic(vfxDir, rel, bytes);
  if (writeIndex) writeAtomic(vfxDir, indexPath, indexText);
  const newLock = {
    format: FORMAT,
    ...(isJs ? { language: PLAIN } : {}),
    registry: { name: 'openvfx', version: String(index.version ?? ''), revision: String(index.revision ?? ''), source: src.record },
    sets: [...new Set([...lockedSets, ...setNames])].sort(),
    effects: sortKeys(effects),
    files: sortKeys(lockFiles),
  };
  writeAtomic(vfxDir, LOCK, `${JSON.stringify(newLock, null, 2)}\n`);
  const packages = [...new Set(newLock.sets.flatMap((n) => sets[n]?.packages ?? []))].sort();
  return { vfxDir, source: src.label, index, sets: newLock.sets, effects: Object.keys(newLock.effects), written: data.size + (writeIndex ? 1 : 0), unchanged, kept, updated, previous: String(lock?.registry?.revision ?? ''), packages, js: isJs, defaulted: { host: hosts.length === 0 && chosenHosts.length > 0, theme: themes.length === 0 && chosenThemes.length > 0 } };
}

function verifyInstall(to) {
  const vfxDir = join(resolve(to ?? '.'), 'vfx');
  const lock = readLock(vfxDir);
  if (!lock) throw new Fail(`No ${LOCK} in ${vfxDir}. Install something first: node vfx.mjs add <id> --to ${to ?? '.'}`);
  const problems = [];
  for (const [rel, f] of Object.entries(lock.files)) {
    const disk = diskHash(join(vfxDir, ...rel.split('/')));
    if (disk === null) problems.push({ path: rel, problem: 'missing' });
    else if (disk !== f.sha256) problems.push({ path: rel, problem: 'changed' });
  }
  return { vfxDir, files: Object.keys(lock.files).length, problems };
}

// ---------------------------------------------------------------- output

function printEntry(e) {
  return `${e.id.padEnd(30)} ${e.title} (${e.timing}${e.verified ? '' : ', not verified'}): ${e.use}`;
}

/**
 * What every effect takes, whatever its file declares, and what each named part takes: the members of Styling and
 * PartStyle in core/types.ts, which the registry lists in index.json. Null for a registry too old to list them.
 */
export function customiseOptions(index) {
  const names = (list) => (Array.isArray(list) && list.length > 0 && list.every((n) => typeof n === 'string' && /^[A-Za-z]{1,40}$/.test(n)) ? list : null);
  const groups = Array.isArray(index?.customise?.groups) && index.customise.groups.every((g) => g && typeof g.name === 'string' && g.name.length <= 60 && names(g.options))
    ? index.customise.groups.map((g) => ({ name: g.name, options: g.options }))
    : null;
  return { options: names(index?.customise?.options), partOptions: names(index?.customise?.partOptions), groups };
}

const num = (n) => String(Number(Number(n).toFixed(3)));
const quote = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const key = (s) => (/^[A-Za-z_$][\w$]*$/.test(s) ? s : quote(s));

/**
 * The parts a game sees drawn in the effect's normal build whatever the play options: not a light or a text alone (a
 * text part draws the play's `text`), not a part only the reduced build has.
 */
function drawnParts(record, withText = false) {
  return (Array.isArray(record.parts) ? record.parts : []).filter((p) => p && !p.reducedOnly && (p.kinds ?? []).some((k) => k !== 'light' && (withText || k !== 'text')));
}

/**
 * Show two colours, dim the first drawn part and switch off the last one. Dimming also works on shadows and
 * white highlights, where a white tint can leave a part unchanged. Move one parameter toward its far end.
 */
export function customiseExample(record) {
  const text = Array.isArray(record.needs) && record.needs.includes('text');
  const opts = ['x', 'y', ...(text ? ["text: '+25'"] : []), "colors: ['#ff2d95', '#7a00ff']"];
  const parts = drawnParts(record, text);
  if (parts.length > 0) {
    const style = [`${key(parts[0].name)}: { opacity: 0.5 }`];
    if (parts.length >= 2) style.push(`${key(parts[parts.length - 1].name)}: { off: true }`);
    opts.push(`parts: { ${style.join(', ')} }`);
  }
  const param = Object.entries(record.params ?? {}).find(([, p]) => p.max > p.min);
  if (param) {
    const [name, p] = param;
    const to = p.max - p.default >= p.default - p.min ? p.max : p.min;
    const v = p.default + (to - p.default) / 2;
    // Keep counts integral. Rounding a narrow range can give the default or a number outside the range.
    const rounded = [p.default, p.min, p.max].every(Number.isInteger) ? Math.round(v) : Number(v.toPrecision(2));
    const value = rounded !== p.default && rounded >= p.min && rounded <= p.max ? rounded : to;
    opts.push(`params: { ${key(name)}: ${value} }`);
  }
  return `fx.play(${quote(record.id)}, { ${opts.join(', ')} });`;
}

/** One play call that picks the effect's first ready-made variant, or null when it has none. */
export function variantExample(record) {
  const [first] = Array.isArray(record.variants) ? record.variants : [];
  if (!first || typeof first.name !== 'string') return null;
  const text = Array.isArray(record.needs) && record.needs.includes('text') ? ", text: '+25'" : '';
  return `fx.play(${quote(record.id)}, { x, y${text}, variant: ${quote(first.name)} });`;
}

/**
 * Two of the effect's variants that change different things, so a stack of them shows both: the pair whose styles
 * share the fewest options (each parameter and part counted on its own), the earlier pair on a tie. Of the two, the
 * one that sets more options the other leaves alone goes first, since the second is laid over it: the stack then
 * differs from its second variant alone. Null for fewer than two.
 */
export function variantPair(record) {
  const list = (Array.isArray(record.variants) ? record.variants : []).filter((v) => v && typeof v.name === 'string');
  const keysOf = (style) => Object.entries(style && typeof style === 'object' ? style : {})
    .flatMap(([k, v]) => (['params', 'parts'].includes(k) && v && typeof v === 'object' ? Object.keys(v).map((n) => `${k}.${n}`) : [k]));
  let best = null;
  for (let i = 0; i < list.length; i += 1) {
    const a = keysOf(list[i].style);
    for (let j = i + 1; j < list.length; j += 1) {
      const b = keysOf(list[j].style);
      const shared = b.filter((k) => a.includes(k)).length;
      // The second is laid over the first, so the first shows only in what the second leaves alone: the one that sets
      // more of its own goes first. A pair in which each sets only what the other does comes last.
      const turned = b.length - shared > a.length - shared;
      const covered = shared === a.length && shared === b.length ? 1 : 0;
      if (!best || covered < best.covered || (covered === best.covered && shared < best.shared)) best = { covered, shared, pair: turned ? [list[j].name, list[i].name] : [list[i].name, list[j].name] };
    }
  }
  return best?.pair ?? null;
}

/** One play call that stacks two of the effect's variants, the second laid over the first, or null with fewer than two. */
export function stackedExample(record) {
  const pair = variantPair(record);
  if (!pair) return null;
  const text = Array.isArray(record.needs) && record.needs.includes('text') ? ", text: '+25'" : '';
  return `fx.play(${quote(record.id)}, { x, y${text}, variant: [${pair.map(quote).join(', ')}] });`;
}

/** Words a JavaScript variable cannot be named. */
const RESERVED = new Set(('await break case catch class const continue debugger default delete do else enum export extends false finally for function if '
  + 'implements import in instanceof interface let new null package private protected public return static super switch this throw true try typeof var void '
  + 'while with yield arguments eval fx x y').split(' '));

/**
 * A play kept by its handle and restyled while it runs: fainter, and its last drawn part (the one that lingers, more
 * often than not) recoloured and larger. The handle is named after the effect (`impact.hit-spark` is `hitSpark`); a
 * name JavaScript keeps for itself gets `Fx` after it (`shield.break` is `breakFx`), one that starts with a digit `fx` before it.
 */
export function restyleExample(record) {
  const text = Array.isArray(record.needs) && record.needs.includes('text');
  const bare = String(record.id).split('.').pop().replace(/-(\w)/g, (_, c) => c.toUpperCase()).replace(/[^\w$]/g, '') || 'played';
  const name = RESERVED.has(bare) ? `${bare}Fx` : /^\d/.test(bare) ? `fx${bare}` : bare;
  const part = drawnParts(record, text).pop();
  const parts = part ? `, parts: { ${key(part.name)}: { colors: '#7cff6b', size: 1.5 } }` : '';
  return `const ${name} = fx.play(${quote(record.id)}, { x, y${text ? ", text: '+25'" : ''} }); ${name}.style({ opacity: 0.6${parts} });`;
}

/** One play call that plays take 7 of the effect (Styling.vary), or null when it declares no parameters to move. */
export function takeExample(record) {
  if (Object.keys(record.params ?? {}).length === 0) return null;
  const text = Array.isArray(record.needs) && record.needs.includes('text') ? ", text: '+25'" : '';
  return `fx.play(${quote(record.id)}, { x, y${text}, vary: 7 });`;
}

/**
 * A combo of two takes of the effect, the second a moment later (VfxOptions.combos): the `combos` entry for the
 * options of createVfx, and the play call that starts it by its name, `<id>.twice`.
 */
export function comboExample(record) {
  const name = `${record.id}.twice`;
  const takes = Object.keys(record.params ?? {}).length > 0;
  const steps = [`{ effect: ${quote(record.id)}${takes ? ', vary: 1' : ''} }`, `{ effect: ${quote(record.id)}${takes ? ', vary: 2' : ''}, delay: 0.3 }`];
  const text = Array.isArray(record.needs) && record.needs.includes('text') ? ", text: '+25'" : '';
  return { options: `combos: { ${quote(name)}: { steps: [${steps.join(', ')}] } }`, play: `fx.play(${quote(name)}, { x, y${text} });` };
}

/**
 * The effect in made styles and elements (core/mix.ts): `mix` in a style half way between the first two themes of the
 * registry, `element` in an element made from one colour (null unless the effect is elemental), `generated` in
 * generated style number 7, and for an elemental effect generated element number 7 too.
 */
export function endlessExamples(record, themes = []) {
  const [a, b] = themes;
  const text = Array.isArray(record.needs) && record.needs.includes('text') ? ", text: '+25'" : '';
  const play = (o) => `fx.play(${quote(record.id)}, { x, y${text}, ${o} });`;
  return {
    mix: a && b ? play(`theme: mixThemes(${a}, ${b}, 0.5)`) : null,
    element: record.elemental === true ? play("element: makeElement({ color: '#7cff6b' })") : null,
    generated: play(`theme: themeFrom(7, THEMES)${record.elemental === true ? ', element: elementFrom(7)' : ''}`),
  };
}

/** The camera feel an effect asks for, in numbers: what on.feel receives at intensity 1 with no shake, zoom or hitstop option. */
function feelText(feel) {
  if (!Array.isArray(feel) || feel.length === 0) return 'none';
  return feel.map((f) => {
    const what = [f.shake > 0 ? `shake ${num(f.shake)}` : '', f.zoom > 0 ? `zoom ${num(f.zoom)}` : '', f.hitstop > 0 ? `hit-stop ${num(f.hitstop)} ms` : ''].filter(Boolean);
    return `${what.join(', ') || 'nothing'} ${f.when === 'stop' ? `${num(f.at)} s after stop` : `at ${num(f.at)} s`}`;
  }).join('; ');
}

function printInfo(record, entry, index) {
  const L = [`${record.id}: ${record.title}`, record.use, ''];
  const cyclic = ['loop', 'sustained', 'reactive'].includes(record.timing);
  L.push(`Timing: ${record.timing}, ${Number(record.duration.toFixed(3))} s${cyclic ? ` per cycle; runs until handle.stop() or the hold option (ends over ${record.release} s)` : ''}.`);
  const screenOnly = record.layers?.length > 0 && record.layers.every((k) => k === 'post');
  const reach = typeof record.extentMax === 'number' && record.extentMax !== record.extent ? `; largest reach ${num(record.extentMax)} units, with its parameters at their largest` : '';
  L.push(`Size: ${screenOnly ? 'covers the whole screen' : `about ${record.extent} units from its centre${record.center?.some((n) => n !== 0) ? ` at [${record.center.join(', ')}]` : ''}${reach}`}. Elemental: ${record.elemental ? 'yes' : 'no'}. Needs: ${record.needs?.length ? record.needs.join(', ') : 'nothing beyond drawing'}.`);
  L.push(`Verified by the gate: ${entry.verified ? 'yes' : 'no'}.`);
  const params = Object.entries(record.params ?? {});
  if (params.length > 0) {
    L.push('', 'Parameters (play option params):');
    for (const [name, p] of params) L.push(`  ${name.padEnd(14)} default ${p.default}, ${p.min}..${p.max}: ${p.about}`);
  }
  if (record.inputs?.length) L.push(`Live inputs (handle.set while it runs): ${record.inputs.join(', ')}`);
  if (record.target) L.push('Aims at the target play option ([x, y] in host coordinates).');
  const { options, partOptions, groups } = customiseOptions(index);
  L.push('', 'Customise (any effect; in the play or cue options, an event binding, or styles for the whole game; llms.txt explains each):');
  if (groups) for (const g of groups) L.push(`  ${g.name}: ${g.options.join(', ')}`);
  else L.push(`  ${options ? options.join(', ') : 'see "Customise any effect" in llms.txt'}`);
  if (Array.isArray(record.parts)) {
    const parts = record.parts.map((p) => `${p.name} (${(p.kinds ?? []).join(', ')}${p.reducedOnly ? ', reduced motion only' : ''})`);
    L.push(`  Parts${partOptions ? `, each taking { ${partOptions.join(', ')} }` : ''}: ${parts.join(', ') || 'none named'}`);
    if (record.unnamedLayers > 0) L.push(`  ${record.unnamedLayers} layer${record.unnamedLayers > 1 ? 's have' : ' has'} no name, so the parts option cannot reach ${record.unnamedLayers > 1 ? 'them' : 'it'}.`);
  } else L.push('  Parts: this registry does not list them.');
  if (Array.isArray(record.variants) && record.variants.length > 0) {
    L.push('  Variants (the variant option, a ready-made restyle):');
    for (const v of record.variants) L.push(`    ${v.name}: ${v.about}`);
  } else if (Array.isArray(record.variants)) L.push('  Variants: none.');
  L.push(`  Example: ${customiseExample(record)}`);
  const variant = variantExample(record);
  if (variant) L.push(`  Variant example: ${variant}`);
  const stacked = stackedExample(record);
  if (stacked) L.push(`  Stacked variants: ${stacked}`);
  L.push(`  Restyle while it plays: ${restyleExample(record)}`);
  const take = takeExample(record);
  if (take) L.push(`  A take by number (each parameter moved inside its range, the same for the same number): ${take}`);
  const combo = comboExample(record);
  L.push(`  In a combo, in the options of createVfx: ${combo.options}`, `  Then play the combo by its name: ${combo.play}`);
  const endless = endlessExamples(record, index?.themes ?? []);
  if (endless.mix) L.push(`  In a style between two (mixThemes, from ./vfx/core/mix.${index?.language === PLAIN ? 'js' : 'ts'} like the others here): ${endless.mix}`);
  if (endless.element) L.push(`  In an element made from one colour (makeElement): ${endless.element}`);
  L.push(`  In generated style ${record.elemental === true ? 'and element ' : ''}number 7 (themeFrom${record.elemental === true ? ', elementFrom' : ''}; THEMES needs --theme all): ${endless.generated}`);
  if (record.bindings?.length) L.push('', `Game events that play it (fx.cue): ${record.bindings.map((b) => b.event).join(', ')}`);
  if (record.signals?.length) L.push(`Signals (the onSignal play option, or on.signal for every effect): ${record.signals.map((s) => `${s.name} at ${Number(s.at.toFixed(3))} s`).join(', ')}`);
  const sounds = [...new Set((record.sounds ?? []).map((s) => s.name))];
  L.push(`Sounds: ${sounds.join(', ') || 'none'}. Full-screen flash: ${record.flashes ? 'yes' : 'no'}.`);
  L.push(`Camera feel: ${feelText(record.feel)}.${record.feel?.length ? ' Sent to on.feel (--host feel applies it). Shake and zoom grow with intensity (up to 1.5x); the shake, zoom and hitstop options each scale their own, 0 for none.' : ''}`);
  L.push('', `Files: ${record.files.map((f) => f.path).join(', ')} (plus the shared runtime: ${(record.requires ?? []).join(', ') || 'none'})`);
  L.push(`Install: node vfx.mjs add ${record.id} --to .${index?.language === PLAIN ? ' --js' : ''}`, '', 'Snippet (fx is the player, host.vfx):', ...String(record.snippet ?? '').split('\n').map((l) => `  ${l}`));
  return L.join('\n');
}

// ---------------------------------------------------------------- commands

export async function main(argv, out = console.log) {
  const [command, ...rest] = argv;
  const { words: args, flags } = parseArgs(rest);
  const emit = (value, text) => out(flags.json ? JSON.stringify(value, null, 2) : text);
  switch (command) {
    case undefined:
    case 'help':
    case '--help':
    case '-h':
      out(HELP);
      return 0;
    case 'search': {
      if (args.length === 0) throw new Fail('Give some words to search for: node vfx.mjs search explosion', 2);
      const index = await loadIndex(openSource(flags.from));
      const hits = search(index, args.join(' '), Number(flags.limit ?? 10));
      emit(hits, hits.length > 0 ? hits.map(printEntry).join('\n') : `No effect matches "${args.join(' ')}". Try a plainer word, such as hit, pickup, rain or explosion.`);
      return 0;
    }
    case 'find': {
      if (args.length === 0) throw new Fail('Give some words to find: node vfx.mjs find "red explosion" --code', 2);
      const src = openSource(flags.from);
      const index = await loadIndex(src);
      const query = args.join(' ');
      const { matches, indexed } = await findMatches(src, index, query, Number(flags.limit ?? 5));
      if (matches.length === 0) {
        emit({ query, matches }, `Nothing matches "${query}". Try a plainer word, such as hit, pickup, rain or explosion.`);
        return 0;
      }
      const lines = matches.map((m, i) => `${String(i + 1).padStart(2)}. ${m.kind === 'preset' ? `${m.id} (preset of ${m.effect})` : m.effect}  ${m.title}${Object.keys(m.options).length ? `  ${JSON.stringify(m.options)}` : ''}`);
      if (!indexed) lines.push('(searched index.json: this registry has no keyword index, so no presets)');
      const code = flags.code ? pageCode(matches[0], index, query) : undefined;
      if (code) lines.push('', code);
      emit({ query, matches, ...(code ? { code } : {}) }, lines.join('\n'));
      return 0;
    }
    case 'info': {
      if (args.length !== 1) throw new Fail('Give one effect id: node vfx.mjs info impact.hit-spark', 2);
      // With --js, or in a folder whose install is JavaScript, the record and its file names are the JavaScript ones.
      let lockJs = false;
      try {
        lockJs = readLock(join(resolve(flags.to ?? '.'), 'vfx'))?.language === PLAIN;
      } catch {
        lockJs = false;
      }
      const { src, index } = await openRegistry(flags.from, flags.js === true || lockJs);
      const entry = entryOf(index, args[0]);
      const record = await loadRecord(src, entry);
      emit({ ...record, verified: entry.verified, customise: { ...customiseOptions(index), example: customiseExample(record), variantExample: variantExample(record), stackedExample: stackedExample(record), restyleExample: restyleExample(record), takeExample: takeExample(record), comboExample: comboExample(record), endlessExamples: endlessExamples(record, index?.themes ?? []) } }, printInfo(record, entry, index));
      return 0;
    }
    case 'add':
    case 'update': {
      let ids = args;
      let source = flags.from;
      if (command === 'update') {
        if (args.length > 0) throw new Fail('update takes no ids; it re-installs everything in the lock', 2);
        const lock = readLock(join(resolve(flags.to ?? '.'), 'vfx'));
        if (!lock) throw new Fail(`Nothing installed in ${resolve(flags.to ?? '.')}`, 2);
        ids = Object.keys(lock.effects);
        source ??= isUrl(lock.registry?.source ?? '') ? lock.registry.source : undefined;
      } else if (ids.length === 0 && flags.host.length === 0 && flags.theme.length === 0 && !flags.events && !flags.elements) {
        throw new Fail('Give at least one effect id: node vfx.mjs add impact.hit-spark --to .', 2);
      }
      for (const id of ids) if (!ID.test(id)) {
        const index = await loadIndex(openSource(source));
        entryOf(index, id);
      }
      const r = await install({ ids, to: flags.to, from: source, hosts: flags.host, themes: flags.theme, events: flags.events, elements: flags.elements, force: flags.force, js: flags.js === true });
      const lines = [
        `Installed into ${r.vfxDir} from ${r.source} (registry ${r.index.version}, revision ${r.index.revision}).`,
        `Effects: ${r.effects.join(', ') || 'none'}`,
        `Runtime: ${r.sets.join(', ')}${r.defaulted.host || r.defaulted.theme ? ' (default host/theme; choose with --host and --theme)' : ''}`,
        `${r.written} file(s) written, ${r.unchanged} already up to date${r.kept.length ? `, ${r.kept.length} kept with your local edits: ${r.kept.join(', ')}` : ''}.`,
      ];
      // Never replace installed files silently: say which ones moved to a newer registry revision.
      if (r.updated.length > 0) {
        lines.push(`${r.updated.length} of the written file(s) were already installed and are now updated to registry revision ${r.index.revision}${r.previous && r.previous !== String(r.index.revision) ? ` (was ${r.previous})` : ''}: ${r.updated.slice(0, 8).join(', ')}${r.updated.length > 8 ? `, and ${r.updated.length - 8} more` : ''}.`);
      }
      if (r.packages.length > 0) lines.push(`Your game must also provide the package(s): ${r.packages.join(', ')}`);
      if (r.js) {
        lines.push('The files are plain JavaScript modules: a page loads them with <script type="module"> and no build step, served over http (not opened as a file).');
        lines.push("Next: import { EFFECTS } from './vfx/effects/index.js' and pass it to your host; node vfx.mjs info <id> prints a snippet.");
      } else lines.push("Next: import { EFFECTS } from './vfx/effects/index.ts' and pass it to your host; node vfx.mjs info <id> prints a snippet.");
      emit({ vfx: r.vfxDir, source: r.source, version: r.index.version, revision: r.index.revision, ...(r.js ? { language: PLAIN } : {}), effects: r.effects, sets: r.sets, written: r.written, unchanged: r.unchanged, kept: r.kept, updated: r.updated, packages: r.packages }, lines.join('\n'));
      return 0;
    }
    case 'verify': {
      const r = verifyInstall(flags.to);
      emit(r, r.problems.length === 0 ? `OK: all ${r.files} files in ${r.vfxDir} match ${LOCK}.` : `${r.problems.length} of ${r.files} files differ from ${LOCK}:\n${r.problems.map((p) => `  ${p.problem}: ${p.path}`).join('\n')}`);
      return r.problems.length === 0 ? 0 : 1;
    }
    case 'list': {
      const vfxDir = join(resolve(flags.to ?? '.'), 'vfx');
      const lock = readLock(vfxDir);
      if (!lock) throw new Fail(`Nothing installed in ${vfxDir}`, 2);
      const effects = Object.entries(lock.effects).map(([id, e]) => `  ${id.padEnd(30)} ${e.title ?? ''}`);
      emit(lock, [`${vfxDir}: registry ${lock.registry?.version} revision ${lock.registry?.revision}${lock.language === PLAIN ? ', plain JavaScript' : ''}`, `Effects (${effects.length}):`, ...effects, `Runtime: ${lock.sets.join(', ')}`, `${Object.keys(lock.files).length} files`].join('\n'));
      return 0;
    }
    default:
      throw new Fail(`Unknown command "${command}". Commands: search, find, info, add, list, verify, update. Run: node vfx.mjs help`, 2);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  }, (error) => {
    const json = process.argv.includes('--json');
    const message = error instanceof Fail ? error.message : `Failed: ${error instanceof Error ? error.message : String(error)}`;
    console.error(json ? JSON.stringify({ error: message }) : message);
    process.exitCode = error instanceof Fail ? error.code : 1;
  });
}
