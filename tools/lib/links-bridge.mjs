// Where the link tools read each effect's kind, object parts and quality, and the kinds themselves. One module, so
// the sources are re-pointed in one place as the engine and the tags land:
//   1. the registry record (registry/index.json: `kind`, `kind2`, `objects`, `quality`), once the registry emits them;
//   2. registry/tags/<id>.json, the per-effect tags record;
//   3. a folder of measurement inputs (`kinds/kinds.json`, `tag/tags.json`) named by --inputs or OPENVFX_LINK_INPUTS,
//      used only while neither of the above exists.
// Kinds come from kinds/<kind>.json when that folder exists, else from the inputs folder.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { words } from './links.mjs';

const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; } };

/** The generated registry index. Throws with the command that makes it. */
export function readRegistry(root) {
  const reg = readJson(join(root, 'registry', 'index.json'));
  if (!reg) throw new Error('registry/index.json is missing: run node tools/registry.mjs first.');
  return reg;
}

/** The measurement inputs folder, or null. */
export const inputsDir = (inputs) => {
  const d = inputs || process.env.OPENVFX_LINK_INPUTS;
  return d ? resolve(d) : null;
};

/**
 * Kinds as [{ id, title, about, words[] }], sorted by id. `other` (true one-offs) is kept: the assign brief needs it.
 */
export function loadKinds(root, { inputs } = {}) {
  const dir = join(root, 'kinds');
  const files = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.json') && n !== 'kinds.json') : [];
  if (files.length) {
    return files.map((n) => readJson(join(dir, n))).filter((k) => k?.id).map((k) => ({
      id: k.id, title: k.title ?? k.id, about: k.about ?? '', words: k.words?.length ? k.words : words(`${k.title} ${k.about} ${(k.modes ?? []).join(' ')}`),
    })).sort((a, b) => (a.id < b.id ? -1 : 1));
  }
  const src = inputsDir(inputs) && readJson(join(inputsDir(inputs), 'kinds', 'kinds.json'));
  if (!src) return [];
  return Object.entries(src).map(([id, k]) => {
    const about = String(k.about ?? '');
    const title = about.split(':')[0];
    return { id, title, about, words: [...new Set(words(`${about} ${k.variants ?? ''}`))] };
  }).sort((a, b) => (a.id < b.id ? -1 : 1));
}

/**
 * Tags per effect: (id) -> { kind, kind2, objects[], bare } or null. Reads the sources in the order above.
 */
export function loadTags(root, reg, { inputs } = {}) {
  const byId = new Map(reg.effects.map((e) => [e.id, e]));
  let fallback = null;
  const fromInputs = () => {
    if (fallback) return fallback;
    fallback = new Map();
    const src = inputsDir(inputs) && readJson(join(inputsDir(inputs), 'tag', 'tags.json'));
    for (const t of src ?? []) fallback.set(t.id, t);
    return fallback;
  };
  const bare = (b) => (b === true ? 'y' : b === false ? 'n' : b ?? null);
  return (id) => {
    const rec = byId.get(id);
    if (rec && typeof rec.kind === 'string') return { kind: rec.kind, kind2: rec.kind2 ?? null, objects: rec.objects ?? [], bare: bare(rec.bare) };
    const t = readJson(join(root, 'registry', 'tags', `${id}.json`)) ?? fromInputs().get(id);
    if (!t) return null;
    return { kind: t.kind ?? null, kind2: t.kind2 ?? null, objects: t.objects ?? [], bare: bare(t.bare), cats: t.cats ?? null, themes: t.themes ?? null };
  };
}

/**
 * q(effect): the chance a strict review approves it. The registry's `quality` once it is emitted; until then
 * verified on the current gate 0.58 (the measured first-pass approval rate) and not verified 0 (never served).
 */
export const qOf = (rec) => (typeof rec?.quality === 'number' ? rec.quality : rec?.verified ? 0.58 : 0);
