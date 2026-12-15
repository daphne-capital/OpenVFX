// Builds the example games under examples/ into .preview/hosts/<name>/ with esbuild, and serves that folder to a
// headless page from memory (Playwright routing), so nothing listens on a port and nothing leaves the machine.
import { build } from 'esbuild';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { ROOT } from './effects.mjs';

export const OUT = join(ROOT, '.preview', 'hosts');
export const ORIGIN = 'http://hosts.openvfx.test';

/**
 * Every host the checker proves. `group` is the name --only takes. `overlay`: effects are a separate canvas over the
 * game's. `kind`: '2d' views are compared pixel by pixel with the reference host; the '3d' view has a perspective
 * camera, so it is proven by placement, occlusion and callbacks instead.
 */
export const TARGETS = [
  { id: 'canvas2d', group: 'canvas2d', src: 'examples/canvas2d-page', html: 'index.html', entry: 'main.ts', out: 'canvas2d', kind: '2d', overlay: false, cssScales: false, rotates: true },
  { id: 'three', group: 'three', src: 'examples/three-app', html: 'index.html', entry: 'main.ts', out: 'three', kind: '3d', overlay: false },
  { id: 'three-flat', group: 'three', src: 'examples/three-app', html: 'flat.html', entry: 'flat.ts', out: 'three', kind: '2d', overlay: false },
  { id: 'phaser4', group: 'phaser', src: 'examples/phaser-page', html: 'index.html', entry: 'main.ts', out: 'phaser4', kind: '2d', overlay: true, rotates: true },
  { id: 'phaser3', group: 'phaser', src: 'examples/phaser-page', html: 'index.html', entry: 'main.ts', out: 'phaser3', kind: '2d', overlay: true, rotates: true, alias: { phaser: 'phaser3' } },
  { id: 'pixi', group: 'pixi', src: 'examples/pixi-page', html: 'index.html', entry: 'main.ts', out: 'pixi', kind: '2d', overlay: true, rotates: true },
];

const PAGE_HTML = '<!doctype html><meta charset="utf-8"><title>OpenVFX overlay on a web page</title><body><script src="page.js"></script>';
const REFERENCE_HTML = '<!doctype html><meta charset="utf-8"><title>OpenVFX reference host</title><body style="margin:0;background:#000"><script src="ref.js"></script>';

/** Bundle one entry into an IIFE script. Returns { file, bytes, warnings }. */
async function bundleTo(entry, outfile, alias) {
  const result = await build({
    entryPoints: [join(ROOT, entry)],
    outfile,
    bundle: true,
    write: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    alias,
    // Libraries that read process.env.NODE_ENV get the production branch, as any game bundler would give them.
    define: { 'process.env.NODE_ENV': '"production"' },
    legalComments: 'none',
    logLevel: 'silent',
  });
  return { file: outfile, warnings: result.warnings.map((w) => w.text) };
}

/** Build the chosen targets, the reference page and, with `withPage`, the web page case. Returns { id, files, warnings }[]. */
export async function buildAll(targets, { withPage = false } = {}) {
  mkdirSync(OUT, { recursive: true });
  const done = [];
  for (const t of targets) {
    const dir = join(OUT, t.out);
    mkdirSync(dir, { recursive: true });
    const js = join(dir, t.entry.replace(/\.ts$/, '.js'));
    const r = await bundleTo(`${t.src}/${t.entry}`, js, t.alias);
    copyFileSync(join(ROOT, t.src, t.html), join(dir, t.html));
    done.push({ id: t.id, files: [join(dir, t.html), js], warnings: r.warnings });
  }
  const refDir = join(OUT, 'reference');
  mkdirSync(refDir, { recursive: true });
  const r = await bundleTo('tools/stage/hosts-reference.ts', join(refDir, 'ref.js'));
  writeFileSync(join(refDir, 'index.html'), REFERENCE_HTML);
  done.push({ id: 'reference', files: [join(refDir, 'index.html'), join(refDir, 'ref.js')], warnings: r.warnings });
  if (withPage) {
    const pageDir = join(OUT, 'page');
    mkdirSync(pageDir, { recursive: true });
    const p = await bundleTo('tools/stage/hosts-page.ts', join(pageDir, 'page.js'));
    writeFileSync(join(pageDir, 'index.html'), PAGE_HTML);
    done.push({ id: 'page', files: [join(pageDir, 'index.html'), join(pageDir, 'page.js')], warnings: p.warnings });
  }
  return done;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };

/** Serve OUT at ORIGIN to every page of a browser context, from disk, without a server. */
export async function serve(context) {
  await context.route(`${ORIGIN}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const file = join(OUT, decodeURIComponent(path));
    if (!file.startsWith(OUT) || !existsSync(file)) {
      await route.fulfill({ status: 404, body: 'not found' });
      return;
    }
    await route.fulfill({ status: 200, contentType: TYPES[extname(file)] ?? 'application/octet-stream', body: readFileSync(file) });
  });
}

/** URL of a target's page with query parameters. */
export function pageUrl(t, query = {}) {
  const q = new URLSearchParams(Object.entries(query).map(([k, v]) => [k, String(v)]));
  return `${ORIGIN}/${t.out}/${t.html}?${q}`;
}

export const REFERENCE_URL = `${ORIGIN}/reference/index.html`;
export const PAGE_URL = `${ORIGIN}/page/index.html`;
