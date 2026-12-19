import { build } from 'esbuild';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, effectFiles, effectIndexSource, selectedEffectFiles } from './effects.mjs';

/** The page can filter all cards without parsing or evaluating every effect's shaders and build function.
 * Compile small groups with the normal index generator so role assignments and shared imports stay intact. */
export async function galleryModules(only) {
  const files = only ? selectedEffectFiles(only) : effectFiles();
  const rows = [], loaders = [], groups = [];
  for (let i = 0; i < files.length; i += 12) {
    const group = files.slice(i, i + 12);
    loaders.push(`() => import('gallery-group:${groups.length}')`);
    groups.push(group);
    for (const file of group) {
      const { id, title, use, category, timing, find, events, elemental } = (await import(pathToFileURL(join(ROOT, file)).href)).default;
      rows.push({ id, title, use, category, timing, find, events, elemental });
    }
  }
  const result = await build({
    entryPoints: { gallery: join(ROOT, 'site/app.ts') }, outdir: ROOT, bundle: true, write: false, minify: true,
    splitting: true, format: 'esm', target: 'es2022', chunkNames: 'chunks/[name]-[hash]', legalComments: 'none',
    plugins: [{ name: 'gallery-catalogue', setup(b) {
      b.onLoad({ filter: /[\\/]site[\\/]catalogue\.ts$/ }, () => ({ loader: 'js', resolveDir: ROOT, contents: `
        export const EFFECTS = ${JSON.stringify(rows)};
        const groups = [${loaders.join(',')}];
        const indices = new Map(EFFECTS.map((def, i) => [def.id, i]));
        export async function fullEffect(def) {
          const i = indices.get(def.id);
          const m = await groups[Math.floor(i / 12)]();
          return m.EFFECTS[i % 12];
        }` }));
      b.onResolve({ filter: /^gallery-group:/ }, a => ({ path: `group-${a.path.split(':')[1]}`, namespace: 'gallery' }));
      b.onLoad({ filter: /.*/, namespace: 'gallery' }, a => ({
        contents: effectIndexSource(groups[Number(a.path.slice(6))], { root: ROOT }), loader: 'ts', resolveDir: join(ROOT, 'effects'),
      }));
    } }],
  });
  return new Map(result.outputFiles.map(file => [relative(ROOT, file.path).replaceAll('\\', '/'), file.text]));
}
