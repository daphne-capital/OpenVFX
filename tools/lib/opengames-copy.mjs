// Copies OpenVFX source into an OpenGames game as <game>/vfx/, keeping the repository layout (vfx/core,
// vfx/render, vfx/hosts, vfx/effects, ...). It follows the static imports from the entry files, so the game gets
// exactly the files it uses and nothing else (no tests, no tools). This stands in for the registry fetch tool.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';
import { ROOT } from './effects.mjs';

const IMPORT_RE = /(?:^|\n)\s*(?:import|export)\s[^'"`]*?from\s*['"](\.{1,2}\/[^'"]+\.ts)['"]/g;

/** Repository-relative paths (forward slashes) of `entries` and every .ts file they import, transitively. */
export function importClosure(entries) {
  const seen = new Set();
  const todo = [...entries];
  while (todo.length > 0) {
    const rel = todo.pop();
    if (seen.has(rel)) continue;
    const full = join(ROOT, rel);
    if (!existsSync(full)) throw new Error(`OpenVFX file not found: ${rel}`);
    seen.add(rel);
    const source = readFileSync(full, 'utf8');
    for (const m of source.matchAll(IMPORT_RE)) {
      const next = relative(ROOT, normalize(join(dirname(full), m[1]))).replaceAll('\\', '/');
      if (next.startsWith('..')) throw new Error(`${rel} imports ${m[1]}, outside the repository`);
      todo.push(next);
    }
  }
  return [...seen].sort();
}

/** What each OpenGames stage needs: its host, every effect, the themes and the default event bindings. */
export const STAGE_ENTRIES = {
  '2d': ['hosts/opengames2d.ts'],
  canvas: ['hosts/opengames-canvas.ts'],
  '3d': ['hosts/opengames3d.ts'],
};
const COMMON = ['effects/index.ts', 'themes/index.ts', 'events/bindings.ts'];

/** Replace <gameDir>/vfx with a fresh copy for `stage`. Returns the copied paths. */
export function copyIntoGame(gameDir, stage) {
  const files = importClosure([...(STAGE_ENTRIES[stage] ?? []), ...COMMON]);
  const out = join(gameDir, 'vfx');
  rmSync(out, { recursive: true, force: true });
  for (const rel of files) {
    const to = join(out, rel);
    mkdirSync(dirname(to), { recursive: true });
    cpSync(join(ROOT, rel), to);
  }
  return files;
}
