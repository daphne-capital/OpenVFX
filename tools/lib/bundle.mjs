// Bundles a TypeScript entry into one browser script with esbuild.
// `only` limits effects/index.ts to the named effect files, so a half-written effect elsewhere cannot break a render.
import { build } from 'esbuild';
import { join } from 'node:path';
import { ROOT, selectedEffectFiles, effectIndexSource, writeEffectIndex } from './effects.mjs';

export async function bundle(entry, { minify = false, format = 'iife', globalName, only, blockSamples = false, sources, root = ROOT } = {}) {
  if (!only && !blockSamples) writeEffectIndex();
  const plugins = only || blockSamples
    ? [{
        name: 'effect-subset',
        setup(b) {
          b.onResolve({ filter: /effects[\\/]index\.ts$/ }, () => blockSamples
            ? { path: join(ROOT, 'tools', 'stage', 'blocks.ts') }
            : { path: join(ROOT, 'effects', 'index.ts'), namespace: 'subset' });
          // A proposed edit can be compared in memory before touching either source file.
          const files = only ? selectedEffectFiles(only, root) : [];
          if (sources) {
            const overrides = new Map(files.map((f) => [join(ROOT, f), sources.get(f)]));
            b.onResolve({ filter: /^\.\//, namespace: 'subset' }, ({ path }) => {
              const file = join(ROOT, 'effects', path);
              return overrides.has(file) ? { path: file } : undefined;
            });
            b.onLoad({ filter: /\.ts$/, namespace: 'file' }, ({ path }) => {
              const contents = overrides.get(path);
              return contents === undefined ? undefined : { contents, loader: 'ts' };
            });
          }
          b.onLoad({ filter: /.*/, namespace: 'subset' }, () => ({
            contents: effectIndexSource(files, { root }),
            resolveDir: join(ROOT, 'effects'),
            loader: 'ts',
          }));
        },
      }]
    : [];
  const result = await build({
    entryPoints: [join(ROOT, entry)],
    bundle: true,
    write: false,
    format,
    globalName,
    target: 'es2022',
    minify,
    legalComments: 'none',
    logLevel: 'silent',
    plugins,
  });
  const file = result.outputFiles[0];
  if (!file) throw new Error(`esbuild produced nothing for ${entry}`);
  return file.text;
}
