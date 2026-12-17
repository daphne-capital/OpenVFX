import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { effectFile, fileHash, isEffectId } from './evidence.mjs';

// Only measured dimensions and grades belong in the public search data, not the rest of a measurement or tag record.
const dimensions = {
  view: ['side', 'top', 'iso', '3d'], look: ['game', 'real'], backdrop: ['dark', 'light'],
  size: ['tiny', 'huge'], speed: ['slow', 'fast'], themes: ['neon', 'toon', 'pixel'],
};

// A standalone registry may only have the compact grades. Never fall back to those over a bad source record.
function contextOf(root, id, fallback, warnings) {
  const name = `registry/fit/${id}.json`;
  const path = join(root, name);
  if (!existsSync(path)) return fallback;
  try {
    const record = JSON.parse(readFileSync(path, 'utf8'));
    if (!isEffectId(id) || (record?.id !== undefined && record.id !== id)) throw new Error('invalid effect id');
    const file = effectFile(id);
    const roles = `registry/roles/${id}.json`;
    const src = record?.src;
    if (!src || !Object.hasOwn(src, file)) throw new Error('missing effect source');
    for (const key of Object.keys(src)) {
      if (key !== file && key !== roles) throw new Error('unexpected source');
      if (!existsSync(join(root, key)) || fileHash(root, key) !== src[key]) throw new Error(`stale: ${key}`);
    }
    return record.fit ?? record;
  } catch (error) {
    const message = `${name}: ${error.message}`;
    if (warnings) warnings.push(message);
    else console.warn(message);
  }
}

/** Both generators read the same measurements, even when the keyword build runs before a registry refresh. */
export function searchFit(root, id, tags, fallback, { warnings } = {}) {
  const context = contextOf(root, id, fallback, warnings);
  const fit = {};
  for (const [axis, names] of Object.entries(dimensions)) {
    const source = axis === 'themes' ? tags?.themes : context?.[axis];
    if (!source) continue; // Not applicable (e.g. screen-only size): never fill in a default grade.
    const keys = names.filter((name) => ['y', 'c', 'n'].includes(source[name]));
    if (keys.length) fit[axis] = Object.fromEntries(keys.map((name) => [name, source[name]]));
  }
  return Object.keys(fit).length ? fit : undefined;
}
