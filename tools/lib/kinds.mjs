// The visual kinds (kinds/<kind>.json): what each kind draws, the words that find it, its shared parameter names and
// modes, its lead effect and what it is not. One file per kind, so two people adding kinds never touch one file.
// Also here: the gate's keyword checks for an effect's `kind`, `objects` and `aliases` (EffectDef), written as pure
// functions over what the gate has already measured, so they are tested without a browser.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './effects.mjs';

export const KINDS_DIR = 'kinds';
/** A kind id: lower case letters and digits, starting with a letter ('glow', 'pathpulse'). */
export const KIND_ID = /^[a-z][a-z0-9]*$/;
const PARAM = /^[a-z][a-zA-Z0-9]*$/;
const ID = /^[a-z]+\.[a-z0-9]+(-[a-z0-9]+)*$/;

const strings = (v) => Array.isArray(v) && v.every((s) => typeof s === 'string' && s.trim() !== '');

/** What is wrong with a kind record, as plain sentences; [] when it is well formed. `file` is its file name's id. */
export function kindProblems(k, file) {
  const out = [];
  const need = (ok, message) => {
    if (!ok) out.push(message);
  };
  if (typeof k !== 'object' || k === null || Array.isArray(k)) return ['is not a JSON object'];
  need(k.v === 1, '"v" must be 1');
  need(typeof k.id === 'string' && KIND_ID.test(k.id), '"id" must be lower case letters and digits');
  need(file === undefined || k.id === file, `"id" must match its file name (${file}.json)`);
  for (const key of ['title', 'about', 'draws']) need(typeof k[key] === 'string' && k[key].trim().length >= 3, `"${key}" must be a sentence`);
  need(strings(k.words) && k.words.length >= 1, '"words" must be a list of search words');
  need(typeof k.params === 'object' && k.params !== null && !Array.isArray(k.params), '"params" must map shared parameter names to what each does');
  for (const [name, about] of Object.entries(k.params ?? {})) {
    need(PARAM.test(name), `parameter "${name}" must be camelCase`);
    need(typeof about === 'string' && about.trim() !== '', `parameter "${name}" needs a description`);
  }
  need(Array.isArray(k.modes) && k.modes.every((m) => typeof m === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(m)), '"modes" must be a list of kebab-case names');
  need(k.lead === null || (typeof k.lead === 'string' && ID.test(k.lead)), '"lead" must be an effect id or null');
  need(Array.isArray(k.not) && k.not.every((s) => typeof s === 'string'), '"not" must be a list of sentences');
  return out;
}

/**
 * Every kind under `root`/kinds, by id, in id order. A file that is not well formed throws, naming the file and what
 * is wrong, so a broken kind is never read as missing.
 */
export function readKinds(root = ROOT) {
  const dir = join(root, KINDS_DIR);
  const kinds = new Map();
  if (!existsSync(dir)) return kinds;
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    const file = name.slice(0, -5);
    let k;
    try {
      k = JSON.parse(readFileSync(join(dir, name), 'utf8'));
    } catch (error) {
      throw new Error(`${KINDS_DIR}/${name}: not JSON (${error instanceof Error ? error.message : String(error)})`);
    }
    const problems = kindProblems(k, file);
    if (problems.length > 0) throw new Error(`${KINDS_DIR}/${name}: ${problems.join('; ')}`);
    kinds.set(k.id, k);
  }
  return kinds;
}

/** The kind ids under `root`, sorted. */
export const kindIds = (root = ROOT) => [...readKinds(root).keys()];

// ---------------------------------------------------------------- the gate's keyword checks

/**
 * The gate's checks of an effect's keyword fields. Each binds only an effect that declares the field it checks, so an
 * effect written before the fields existed fails none of them; it gets the warning `no-kind` instead.
 *   def        the effect definition
 *   kinds      the kind ids that exist (a Set or an array)
 *   parts      the effect's part names, as describeEffect finds them (normal and reduced builds)
 *   liveIds    every effect id in the library
 *   tags       its registry/tags/<id>.json record, or null
 *   bareDraws  whether it still draws anything with `objects: false` (only asked when it declares objects)
 *   discs      the `hole` setting of each disc shape it draws: { part, hole } with hole a number, a function or undefined
 * Returns gate checks: { id, ok, level: 'pass' | 'warn' | 'fail', detail }.
 */
export function keywordChecks({ def, kinds, parts, liveIds, tags = null, bareDraws, discs = [] }) {
  const out = [];
  const add = (id, ok, level, detail) => out.push({ id, ok, level: ok ? 'pass' : level, detail });
  const known = kinds instanceof Set ? kinds : new Set(kinds);
  if (def.kind === undefined) {
    add('no-kind', false, 'warn', 'declares no kind: add kind (one of kinds/<kind>.json) and objects, so a search for its kind of look finds it and a game can play it without its object');
  } else {
    const ok = typeof def.kind === 'string' && known.has(def.kind);
    add('kind-known', ok, 'fail', ok ? `kind "${def.kind}" is in kinds/` : `kind "${def.kind}" is not a kind: use one of ${[...known].sort().join(', ')}`);
  }
  if (def.objects !== undefined) {
    const names = new Set(parts);
    const unknown = (def.objects ?? []).filter((n) => !names.has(n));
    add('objects-real', unknown.length === 0, 'fail', unknown.length === 0 ? `objects ${def.objects.length > 0 ? def.objects.join(', ') : '(none)'} are parts it draws`
      : `objects ${unknown.join(', ')} ${unknown.length === 1 ? 'is not a part' : 'are not parts'} it draws (its parts: ${[...names].join(', ') || 'none named'})`);
    if (def.objects.length > 0 && unknown.length === 0) {
      const bare = tags?.bare;
      const ok = bareDraws === true || bare === 'n';
      add('objects-off-draws', ok, 'fail', bareDraws === true ? 'with objects: false it still draws'
        : ok ? 'with objects: false it draws nothing, and its tags record says it is not meant to be played without them (bare: n)'
          : 'with objects: false it draws nothing: an object part must be the thing the effect happens to, never all of what it draws');
    }
  }
  if (def.aliases !== undefined) {
    const live = liveIds instanceof Set ? liveIds : new Set(liveIds);
    const taken = (def.aliases ?? []).filter((a) => live.has(a) || a === def.id);
    add('alias-free', taken.length === 0, 'fail', taken.length === 0 ? `former ids ${def.aliases.join(', ') || '(none)'} are not live ids`
      : `former ${taken.length === 1 ? 'id' : 'ids'} ${taken.join(', ')} ${taken.length === 1 ? 'is' : 'are'} the id of an effect in the library: an alias must never shadow a live id`);
  }
  const dots = discsWithCentreDot(discs);
  add('disc-hole-zero', dots.length === 0, 'warn', dots.length === 0 ? (discs.length > 0 ? 'every disc shape has a negative hole (no centre dot) or a real one' : 'draws no disc shape')
    : `disc shape in ${[...new Set(dots.map((d) => d.part ?? 'an unnamed layer'))].join(', ')} has hole at 0 (or left at its default 0), which draws an edge at the centre: give p.hole a small negative value such as -0.1`);
  return out;
}

/**
 * The discs whose `hole` puts an edge at the centre: the shape's distance is max(r - radius, hole - r), so a hole of
 * exactly 0 (and the default, 0) draws a dot at r = 0. A negative hole removes it; a positive one is a real ring.
 * A hole that changes over time is sampled at 9 points; any sample at exactly 0 counts.
 */
export function discsWithCentreDot(discs) {
  return discs.filter(({ hole }) => {
    if (hole === undefined) return true;
    if (typeof hole === 'number') return hole === 0;
    if (typeof hole === 'function') {
      for (let i = 0; i <= 8; i += 1) {
        try {
          if (hole(i / 8) === 0) return true;
        } catch {
          return false;
        }
      }
    }
    return false;
  });
}

/** The disc shapes among an effect's layer uses (describeEffect(...).layers), with their hole settings. */
export function discsOf(layers) {
  return layers.filter((u) => u.shape === 'disc').map((u) => ({ part: u.name, hole: u.p?.hole }));
}
