// Links: a keyword, an effect with its settings, a grade and who gave it. Shared by tools/presets.mjs,
// tools/links.mjs, tools/coverage.mjs and the judging job types (tools/work/types/{assign,judge,look,audit}.mjs).
//
//   { k: '<keyword ref>', e: '<effect id>' | [id, id], o: {...} | [o1, o2], g: 'y'|'c'|'n', j: '<judge>', h, r? }
//
// `h` is the first 12 hex of sha256 over the effect file hash(es) and the canonical JSON of `o`, so a link goes
// stale the moment its effect file or its settings change. Judged links are committed one file per domain
// (catalog/presets/<domain>.json) or per closed set (keywords/links/<set>.json); compiled candidates are generated
// under registry/compiled/ and never committed.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export const GRADES = ['y', 'c', 'n'];
/** Keyword reference types. The closed sets are every type after `fam`. */
export const REF_TYPES = ['idea', 'fam', 'head', 'cat', 'theme', 'cell', 'kind', 'element', 'event', 'genre'];
export const SETS = ['head', 'cat', 'theme', 'cell', 'kind', 'element', 'event', 'genre'];
/** Judges, most trusted first: when several graded the same link, the first one found here speaks for it. */
export const JUDGE_ORDER = ['audit', 'critic', 'user', 'look', 'text'];
/** Options a link may never carry: game objects, callbacks, per-game or per-play state. */
export const NOT_IN_LINK = new Set(['sounds', 'clip', 'floor', 'font', 'shapes', 'backdrop', 'delay', 'order', 'reduced']);
/** Options the engine silently clamps (core/types.ts Styling). A value outside is wasted, so it is refused. */
const HELD = { saturation: [0, 4], brightness: [0, 4], outline: [0, 0.5], pixel: [0, 16], fps: [0, 120], chunk: [0.25, 4],
  intensity: [0.25, 3], speed: [0.1, 10], opacity: [0, 1], glow: [0, 4], density: [0, 2], particleSize: [0.1, 8],
  gravity: [-4, 4], volume: [0, 4], pitch: [0.25, 4], shake: [0, 4], zoom: [0, 4], hitstop: [0, 4], flash: [0, 1], light: [0, 4],
  edge: [0, 1], solid: [0, 1], jitter: [0, 1], scale: [0.01, 100], hue: [-360, 360], spin: [-100, 100], wind: [-100, 100], lift: [-100, 100] };
const PART_HELD = { size: [0, 100], opacity: [0, 1], glow: [0, 4], density: [0, 2], hue: [-360, 360], saturation: [0, 4],
  brightness: [0, 4], delay: [-10, 10], speed: [0.1, 10], rotation: [-100, 100] };
const ROLES = new Set(['core', 'primary', 'secondary', 'accent', 'dark', 'light', 'good', 'bad', 'gold', 'ink']);

export const sha256 = (data) => createHash('sha256').update(data).digest('hex');

/** JSON with object keys sorted at every depth: the same settings always give the same text. */
export function canon(v) {
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}

export const effectFile = (id) => { const [cat, name] = id.split('.'); return `effects/${cat}/${name}.ts`; };

/** sha256 of the effect files' bytes, memoised per root. Throws when a file is missing. */
const fileHashes = new Map();
export function effectHash(root, id) {
  const key = `${root}|${id}`;
  if (!fileHashes.has(key)) fileHashes.set(key, sha256(readFileSync(join(root, effectFile(id)))));
  return fileHashes.get(key);
}
export const forgetHashes = () => fileHashes.clear();

/** A link's `h` from the effect file hash(es) and its settings. */
export function hashOf(fileHashList, o) {
  return sha256(`${[fileHashList].flat().join(',')}\n${canon(o ?? {})}`).slice(0, 12);
}
export function linkHash(root, e, o) {
  return hashOf([e].flat().map((id) => effectHash(root, id)), o);
}
/** A link is current when its `h` matches the effect files as they are now. Missing effect: not current. */
export function isCurrent(root, link) {
  try { return linkHash(root, link.e, link.o) === link.h; } catch { return false; }
}

/** `idea:dom/x` -> { type: 'idea', domain: 'dom', id: 'x', set: null }; `cell:fire/neon` -> { type: 'cell', set: 'cell', member: 'fire/neon' }. */
export function parseRef(k) {
  const at = typeof k === 'string' ? k.indexOf(':') : -1;
  if (at < 1) return null;
  const type = k.slice(0, at);
  const rest = k.slice(at + 1);
  if (!REF_TYPES.includes(type) || !rest) return null;
  if (type === 'idea' || type === 'fam') {
    const [domain, id, ...more] = rest.split('/');
    if (!domain || !id || more.length) return null;
    return { type, domain, id, set: null, member: rest };
  }
  return { type, set: type, member: rest };
}

/** The committed file that holds judged links for a keyword ref. */
export function fileOfRef(k) {
  const r = parseRef(k);
  if (!r) throw new Error(`not a keyword ref: ${k}`);
  return r.domain ? `catalog/presets/${r.domain}.json` : `keywords/links/${r.set}.json`;
}
/** Where compiled candidates live: registry/compiled/, or OPENVFX_COMPILED (tests, or a machine whose checkout disk is slow). */
export const compiledDir = (root) => (process.env.OPENVFX_COMPILED ? resolve(process.env.OPENVFX_COMPILED) : join(root, 'registry', 'compiled'));
export const compiledPathOf = (root, k) => { const r = parseRef(k); return r.domain ? join(compiledDir(root), `${r.domain}.json`) : join(compiledDir(root), 'sets', `${r.set}.json`); };

export const judgeKind = (j) => String(j ?? '').split(':')[0];
export const linkKey = (l) => `${l.k}|${[l.e].flat().join('+')}|${l.h}`;

/** Order links by keyword, effect, judge, hash: files diff cleanly and two writers produce the same text. */
export function sortLinks(links) {
  const key = (l) => `${l.k}\u0000${[l.e].flat().join('+')}\u0000${l.j ?? l.rule ?? ''}\u0000${l.h}`;
  return [...links].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
}

/** Merge judged links: a new link replaces the old one with the same k, e, h and judge. */
export function mergeLinks(existing, incoming) {
  const map = new Map();
  for (const l of [...existing, ...incoming]) map.set(`${linkKey(l)}|${l.j}`, l);
  return sortLinks([...map.values()]);
}

/** A link file's text: one link per line, so a change touches only its own lines. */
export function linkFileText(links) {
  const order = ['k', 'e', 'o', 'g', 'j', 'h', 'r', 'rule'];
  const row = (l) => JSON.stringify(Object.fromEntries(order.filter((f) => l[f] !== undefined).map((f) => [f, l[f]])));
  return links.length ? `{"v":1,"links":[\n${links.map(row).join(',\n')}\n]}\n` : '{"v":1,"links":[]}\n';
}
export function readLinkFile(path) {
  try { return JSON.parse(readFileSync(path, 'utf8')).links ?? []; } catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}
/** Write only when the text changes. Returns true when written. */
export function writeIfChanged(path, text) {
  try { if (readFileSync(path, 'utf8') === text) return false; } catch {}
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  return true;
}

// ----------------------------------------------------------------------------------------------- checking settings

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isColor = (c) => (typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c)) || (Number.isInteger(c) && c >= 0 && c <= 0xffffff);
function colorProblem(c) {
  if (isColor(c)) return '';
  if (Array.isArray(c)) {
    if (!c.length) return 'empty colour list';
    if (c.every(isColor)) return '';
    if (c.every((s) => s && typeof s === 'object' && isNum(s.at) && s.at >= 0 && s.at <= 1 && isColor(s.color))) return '';
    return 'colour list holds something that is not a colour or a {at, color} stop';
  }
  if (c && typeof c === 'object') {
    const bad = Object.entries(c).filter(([k, v]) => !ROLES.has(k) || !isColor(v)).map(([k]) => k);
    return bad.length ? `bad colour roles: ${bad.join(', ')}` : '';
  }
  return `not a colour: ${JSON.stringify(c)}`;
}
const range = (v, [lo, hi]) => (isNum(v) ? (v < lo || v > hi ? `${v} outside ${lo}..${hi}` : '') : `${JSON.stringify(v)} is not a number`);

/**
 * What is wrong with one effect's settings `o`, against its registry record `fx` and the registry's lists.
 * `lists` = { options: Set, partOptions: Set, themes: Set, elements: Set }.
 */
export function settingsProblems(fx, o, lists) {
  const out = [];
  if (!fx) return ['effect does not exist'];
  if (o === null || typeof o !== 'object' || Array.isArray(o)) return ['settings must be an object'];
  for (const [k, v] of Object.entries(o)) {
    if (k === 'objects') { if (v !== false && v !== true) out.push('objects must be true or false'); continue; }
    if (!lists.options.has(k) && k !== 'element') { out.push(`unknown option "${k}"`); continue; }
    if (NOT_IN_LINK.has(k)) { out.push(`option "${k}" is per game or per play, not link data`); continue; }
    if (k === 'params') {
      if (!v || typeof v !== 'object') { out.push('params must be an object'); continue; }
      for (const [name, val] of Object.entries(v)) {
        const spec = fx.params?.[name];
        if (!spec) out.push(`unknown parameter "${name}"`);
        else if (!isNum(val)) out.push(`parameter ${name}=${JSON.stringify(val)} is not a number`);
        else if (val < spec.min || val > spec.max) out.push(`parameter ${name}=${val} outside ${spec.min}..${spec.max}`);
      }
    } else if (k === 'variant') {
      const names = new Set((fx.variants ?? []).map((x) => x.name));
      for (const n of [v].flat()) if (!names.has(n)) out.push(`variant "${n}" does not exist`);
    } else if (k === 'colors') {
      const m = colorProblem(v); if (m) out.push(m);
    } else if (k === 'theme') {
      if (!lists.themes.has(v)) out.push(`theme "${v}" is not one of ${[...lists.themes].join(', ')}`);
    } else if (k === 'element') {
      if (v !== null && !lists.elements.has(v)) out.push(`element "${v}" is not one of ${[...lists.elements].join(', ')}`);
    } else if (k === 'parts') {
      for (const [part, ps] of Object.entries(v ?? {})) {
        if (!(fx.parts ?? []).includes(part)) { out.push(`unknown part "${part}"`); continue; }
        for (const [pk, pv] of Object.entries(ps ?? {})) {
          if (!lists.partOptions.has(pk)) out.push(`part ${part}: unknown option "${pk}"`);
          else if (pk === 'colors') { const m = colorProblem(pv); if (m) out.push(`part ${part}: ${m}`); }
          else if (PART_HELD[pk]) { const m = range(pv, PART_HELD[pk]); if (m) out.push(`part ${part}.${pk}: ${m}`); }
        }
      }
    } else if (k === 'vary') {
      const ok = isNum(v) || (v && isNum(v.seed) && (v.amount === undefined || (isNum(v.amount) && v.amount >= 0 && v.amount <= 1)));
      if (!ok) out.push(`vary ${JSON.stringify(v)} is not a number or {seed, amount 0..1}`);
    } else if (k === 'stretch') {
      if (!Array.isArray(v) || v.length !== 2 || !v.every((x) => isNum(x) && x >= 0.1 && x <= 10)) out.push(`stretch ${JSON.stringify(v)} is not [0.1..10, 0.1..10]`);
    } else if (HELD[k]) {
      const m = range(v, HELD[k]); if (m) out.push(`${k}: ${m}`);
    }
  }
  return out;
}

/** The lists settingsProblems needs, from a registry index (registry/index.json) and the elements file. */
export function listsOf(reg, root) {
  let elements = [];
  try { elements = [...readFileSync(join(root, 'elements', 'index.ts'), 'utf8').matchAll(/^\s+id: '([a-z0-9-]+)'/gm)].map((m) => m[1]); } catch {}
  return { options: new Set(reg.customise?.options ?? []), partOptions: new Set(reg.customise?.partOptions ?? []), themes: new Set(reg.themes ?? []), elements: new Set(elements) };
}

/** Everything wrong with a link as data (not its grade's truth). `byId` maps effect id -> registry record. */
export function linkProblems(link, byId, lists, { judged = true } = {}) {
  const out = [];
  if (!parseRef(link.k)) out.push(`k "${link.k}" is not a keyword ref`);
  const ids = [link.e].flat();
  if (!ids.length || ids.length > 2 || !ids.every((x) => typeof x === 'string')) out.push('e must be an effect id or a pair');
  const os = Array.isArray(link.e) ? link.o : [link.o];
  if (Array.isArray(link.e) && (!Array.isArray(link.o) || link.o.length !== ids.length)) out.push('a pair needs o as [o1, o2]');
  else ids.forEach((id, i) => { for (const p of settingsProblems(byId.get(id), os[i] ?? {}, lists)) out.push(`${id}: ${p}`); });
  if (judged) {
    if (!GRADES.includes(link.g)) out.push(`g "${link.g}" is not y, c or n`);
    if (!/^(text|look|audit):[a-z0-9.-]+$|^(critic|user)$/.test(String(link.j))) out.push(`j "${link.j}" is not a judge name`);
  }
  if (!/^[0-9a-f]{12}$/.test(String(link.h))) out.push('h must be 12 hex');
  return out;
}

/**
 * The settings as the engine plays them today. `objects: false` turns off the effect's object parts; until the
 * engine takes that option it is expanded here to per-part `parts: {<name>: {off: true}}`.
 */
export function playable(o, objects = []) {
  if (!o || o.objects !== false) { if (o && 'objects' in o) { const { objects: _, ...rest } = o; return rest; } return o ?? {}; }
  const { objects: _, ...rest } = o;
  if (!objects.length) return rest;
  const parts = { ...(rest.parts ?? {}) };
  for (const name of objects) parts[name] = { ...(parts[name] ?? {}), off: true };
  return { ...rest, parts };
}

// ------------------------------------------------------------------------------------------------------------ words

const STOP = new Set(('the a an and or of to in on at by for with from into onto over under as is are be its it his her their ' +
  'this that these those then than when while each every one two three some any all more most less very just only so ' +
  'out off up down back away through across along around about after before again once still also not no yet but ' +
  'like such which who whom whose what where how can will would could should may might must has have had was were ' +
  'being been him she they them there here own same other few many much little long short slow slowly fast quick ' +
  'soft softly bright brightly faint small large big tiny wide thin until within between behind beneath above below').split(' '));

export function stem(w) {
  if (w.length > 5 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ed') && !w.endsWith('eed')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('es') && /(sh|ch|x|ss)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) return w.slice(0, -1);
  return w;
}
/** Content words of a text, stemmed. Ids and kebab names split on hyphens and dots; camelCase splits too. */
export function words(text) {
  const out = [];
  for (const raw of String(text ?? '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/)) {
    if (raw.length < 3 || STOP.has(raw) || /^\d+$/.test(raw)) continue;
    out.push(stem(raw));
  }
  return out;
}

/** Colour words people use in a cue, to colours. The first three found, in the order the cue names them. */
export const COLOUR_WORDS = {
  red: '#d8342c', crimson: '#b0122b', scarlet: '#e0301e', ruby: '#a8102e', blood: '#8a0b12', rose: '#e8708a', pink: '#f27aa8',
  magenta: '#e0309a', orange: '#f07a1c', ember: '#f2662a', amber: '#f2a516', gold: '#f2c230', golden: '#f2c230', brass: '#c9a227',
  copper: '#c46a32', bronze: '#a8722e', rust: '#a4471c', yellow: '#f5d90f', lemon: '#f7e65a', honey: '#e8a93a', cream: '#f4ead0',
  ivory: '#f6f0dc', white: '#f6f6f2', silver: '#c8ccd2', grey: '#8a8f96', gray: '#8a8f96', ash: '#9a9590', smoke: '#7d7f84',
  black: '#14141a', ink: '#1c1f2b', charcoal: '#2f3136', green: '#3cb043', emerald: '#1f9a62', jade: '#2fa36b', lime: '#a6e22e',
  moss: '#6b8a3a', olive: '#7a7f2a', mint: '#8fe3c0', teal: '#1f9e9a', turquoise: '#30c8c0', cyan: '#2fd6f0', aqua: '#5ae0e6',
  blue: '#2f6ff0', azure: '#3f9cf4', sky: '#7cc4f6', cobalt: '#1f47c8', navy: '#1b2a5e', sapphire: '#1d4fbf', indigo: '#4b3bb0',
  violet: '#8a4ae6', purple: '#8a3ac8', lavender: '#b9a3ec', lilac: '#c6a3e6', plum: '#7a2f6a', brown: '#7a4a28', umber: '#6b4426',
  ochre: '#c78a2c', sand: '#d9c08a', tan: '#c8a06e', peach: '#f6b48c', coral: '#f2705a', salmon: '#f08a72', frost: '#cfeaf6',
  ice: '#a8dcf2', snow: '#f2f8fc', pearl: '#ece6dc', sepia: '#8a6a44', neon: '#39ff8a', toxic: '#8cf02a', fire: '#f2662a',
};
export function coloursIn(text) {
  const seen = [];
  for (const raw of String(text ?? '').toLowerCase().split(/[^a-z]+/)) {
    const c = COLOUR_WORDS[raw];
    if (c && !seen.includes(c)) seen.push(c);
    if (seen.length === 3) break;
  }
  return seen;
}
