import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Only measured dimensions and grades belong in the public search data, not the rest of a measurement or tag record.
const dimensions = {
  view: ['side', 'top', 'iso', '3d'], look: ['game', 'real'], backdrop: ['dark', 'light'],
  size: ['tiny', 'huge'], speed: ['slow', 'fast'], themes: ['neon', 'toon', 'pixel'],
};

/** Both generators read the same measurements, even when the keyword build runs before a registry refresh. */
export function searchFit(root, id, tags, fallback) {
  const path = join(root, 'registry', 'fit', `${id}.json`);
  const record = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback;
  const context = record?.fit ?? record;
  const fit = {};
  for (const [axis, names] of Object.entries(dimensions)) {
    const source = axis === 'themes' ? tags?.themes : context?.[axis];
    if (!source) continue;
    const keys = names.filter((name) => ['y', 'c', 'n'].includes(source[name]));
    if (keys.length) fit[axis] = Object.fromEntries(keys.map((name) => [name, source[name]]));
  }
  return Object.keys(fit).length ? fit : undefined;
}
