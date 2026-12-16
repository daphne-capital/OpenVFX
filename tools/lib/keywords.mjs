// The split keyword index: registry/k/v1/, generated with the rest of the registry. A page or a tool finds effects
// and presets by words by fetching manifest.json, one small bucket file per query word and the page of each match,
// so it stays small however many effects and presets there are (core/find.ts reads it: findIndexed).
//
//   manifest.json      format, revision, counts, bucket count, rows per page, theme and element ids
//   t/<n>.json         bucket n: { key: [number, weight, ...] } for the keys whose hash falls in it
//   e/<n>.json         effects n*page.. as rows [id, title, timing, duration, needs, elemental, variants, target]
//   p/<n>.json         presets n*page.. as rows [id, effect number, options, title]
//
// Presets come from catalog/presets/<domain>.json when that folder exists: each file an array of { id, e, o, k? }.
// `id` is the idea's id in catalog/domains/<domain>.json (or "<domain>/<idea>"); without `k` the idea's catalogue
// title is its keyword and its family and domain titles its context words.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './effects.mjs';

/** The folder of the index inside a registry, and its format's folder. */
export const KEYWORD_DIR = 'k/v1';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** What the search reads of one registry record. */
export function keywordRow(record) {
  return {
    id: record.id, title: record.title, category: record.category, use: record.use, find: record.find, events: record.events,
    parts: (record.parts ?? []).map((p) => (typeof p === 'string' ? p : p.name)), params: Object.keys(record.params ?? {}),
    variants: (record.variants ?? []).map((v) => ({ name: v.name, about: v.about })), timing: record.timing, duration: record.duration,
    needs: record.needs ?? [], elemental: record.elemental === true, target: record.target === true,
  };
}

/**
 * Presets from <root>/catalog/presets/. Returns { presets, warnings, files, hash }; no folder gives none. A preset
 * whose idea is not in the catalogue and that has no keywords of its own, or whose options are not an object, is
 * left out and counted in a warning.
 */
export function readPresets(root = ROOT) {
  const dir = join(root, 'catalog', 'presets');
  if (!existsSync(dir)) return { presets: [], warnings: [], files: 0, hash: '' };
  const hash = createHash('sha256');
  const presets = [];
  const skipped = [];
  const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  for (const file of files) {
    const domainId = file.slice(0, -'.json'.length);
    const text = readFileSync(join(dir, file), 'utf8');
    hash.update(file).update('\0').update(text);
    let list;
    try {
      list = JSON.parse(text);
    } catch (error) {
      skipped.push(`${file}: not JSON (${error.message})`);
      continue;
    }
    if (!Array.isArray(list)) {
      skipped.push(`${file}: not an array`);
      continue;
    }
    let ideas = null;
    const ideasOf = () => {
      if (ideas) return ideas;
      ideas = new Map();
      const path = join(root, 'catalog', 'domains', file);
      if (!existsSync(path)) return ideas;
      const domain = JSON.parse(readFileSync(path, 'utf8'));
      for (const family of domain.families ?? []) {
        for (const idea of family.ideas ?? []) ideas.set(idea.id, { title: idea.title, family: family.title, domain: domain.title });
      }
      return ideas;
    };
    for (const p of list) {
      const ideaId = String(p?.id ?? '').startsWith(`${domainId}/`) ? String(p.id).slice(domainId.length + 1) : String(p?.id ?? '');
      const id = `${domainId}/${ideaId}`;
      if (!ideaId || typeof p?.e !== 'string' || (p.o !== undefined && !isObject(p.o))) {
        skipped.push(`${id}: needs an id, an effect id "e" and options "o" as an object`);
        continue;
      }
      const own = Array.isArray(p.k) ? p.k.filter((w) => typeof w === 'string' && w.trim()) : [];
      const idea = ideasOf().get(ideaId);
      if (own.length === 0 && !idea) {
        skipped.push(`${id}: no keywords and no such idea in catalog/domains/${file}`);
        continue;
      }
      presets.push({ id, e: p.e, o: p.o ?? {}, k: own.length > 0 ? own : [idea.title], more: idea ? [idea.family, idea.domain] : [] });
    }
  }
  const warnings = skipped.length === 0 ? [] : [`catalog/presets: ${skipped.length} preset(s) left out, for example: ${skipped.slice(0, 5).join('; ')}`];
  return { presets, warnings, files: files.length, hash: files.length > 0 ? hash.digest('hex').slice(0, 8) : '' };
}

/**
 * Every file of the index as registry paths (registry/k/v1/...) and compact JSON text. `find` is core/find.ts, passed
 * in because the registry loads TypeScript through its own loader.
 */
export function keywordOutputs(find, { records, presets = [], revision, themes, elements }) {
  const index = find.buildIndex(records.map(keywordRow), presets);
  const files = find.splitIndex(index, { revision, themes, elements });
  const outputs = new Map();
  for (const [path, value] of files) outputs.set(`registry/${KEYWORD_DIR}/${path}`, `${JSON.stringify(value)}\n`);
  const warnings = [];
  if (index.dropped.length > 0) {
    warnings.push(`catalog/presets: ${index.dropped.length} preset(s) name an effect that does not exist, for example: ${index.dropped.slice(0, 5).map((d) => `${d.id} -> ${d.e}`).join('; ')}`);
  }
  return { outputs, warnings, counts: { effects: index.effects.length, presets: index.presets.length, keys: index.postings.size, files: files.size } };
}
