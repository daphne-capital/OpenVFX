// Where the link tools read each effect's kind, object parts and quality, and the kinds themselves:
//   - the registry record (registry/index.json: `kind`, `objects`, `quality`; written by tools/registry.mjs);
//   - registry/tags/<id>.json for what the index leaves out (`kind2`, `bare`, category and theme grades);
//   - kinds/<kind>.json through tools/lib/kinds.mjs.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readKinds } from './kinds.mjs';
import { words } from './links.mjs';

const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; } };

/** The generated registry index. Throws with the command that makes it. */
export function readRegistry(root) {
  const reg = readJson(join(root, 'registry', 'index.json'));
  if (!reg) throw new Error('registry/index.json is missing: run node tools/registry.mjs first.');
  return reg;
}

/** Kinds as [{ id, title, about, words[] }], sorted by id. `other` (true one-offs) is kept: the assign brief needs it. */
export function loadKinds(root) {
  return [...readKinds(root).values()].map((k) => ({
    id: k.id, title: k.title ?? k.id, about: k.about ?? '',
    words: [...new Set(words([...(k.words ?? []), k.title, (k.modes ?? []).join(' ')].join(' ')))],
  }));
}

/** Tags per effect: (id) -> { kind, kind2, objects[], bare, cats, themes } or null when neither source knows it. */
export function loadTags(root, reg) {
  const byId = new Map(reg.effects.map((e) => [e.id, e]));
  const memo = new Map();
  return (id) => {
    if (memo.has(id)) return memo.get(id);
    const rec = byId.get(id);
    const t = readJson(join(root, 'registry', 'tags', `${id}.json`));
    const out = !rec && !t ? null : {
      kind: rec?.kind ?? t?.kind ?? null,
      kind2: rec?.kind2 ?? t?.kind2 ?? null,
      objects: rec?.objects ?? t?.objects ?? [],
      bare: rec?.bare ?? t?.bare ?? null,
      cats: t?.cats ?? null,
      themes: t?.themes ?? null,
    };
    memo.set(id, out);
    return out;
  };
}

/** q(effect): the chance a strict review approves it, from the registry's `quality` (a number, or {q, served}). */
export function qOf(rec) {
  const q = rec?.quality;
  if (typeof q === 'number') return q;
  if (q && typeof q === 'object') return q.served === false ? 0 : Number(q.q) || 0;
  return 0;
}

/** The same eligibility rule the keyword index uses. A live id takes precedence over any alias. */
export function servedIds(reg) {
  const ids = new Set(reg.effects.map((e) => e.id));
  const served = new Set(reg.effects.filter((e) => e.verified !== false && (e.quality === undefined || qOf(e) > 0)).map((e) => e.id));
  const add = (alias, id) => { if (!ids.has(alias) && served.has(id)) served.add(alias); };
  for (const e of reg.effects) for (const alias of e.aliases ?? []) add(alias, e.id);
  for (const [alias, id] of Object.entries(reg.aliases ?? {})) add(alias, id);
  return served;
}

export const canServe = (served, e) => Array.isArray(e) ? e.every((id) => served.has(id)) : served.has(e);
