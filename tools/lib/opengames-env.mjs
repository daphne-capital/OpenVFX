// The OpenGames side of tools/opengames-check.mjs: where the engine checkout is, copying OpenVFX into the proof
// games, building them with the engine's own build tool, and opening them in the engine's headless browser harness.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { bundle } from './bundle.mjs';
import { ROOT, effectFiles } from './effects.mjs';
import { copyIntoGame } from './opengames-copy.mjs';

/** The three proof games and the OpenVFX host each one uses. */
export const GAMES = [
  { stage: '2d', slug: 'openvfx-proof-2d', host: '2d' },
  { stage: 'canvas', slug: 'openvfx-proof-canvas', host: 'canvas' },
  { stage: '3d', slug: 'openvfx-proof-3d', host: '3d' },
];

/** The engine checkout: --opengames <dir>, else OPENGAMES_DIR, else the worktree under .local/. */
export function engineDir(option) {
  const dir = resolve(ROOT, option ?? process.env.OPENGAMES_DIR ?? join('.local', 'opengames-wt'));
  if (!existsSync(join(dir, 'engine')) || !existsSync(join(dir, 'tools', 'build.mjs'))) {
    throw new Error(`No OpenGames checkout at ${dir}. Pass --opengames <dir> or set OPENGAMES_DIR.`);
  }
  return dir;
}

const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

/** Copy OpenVFX into the game and prove the copy is byte-for-byte the repository's files. */
export function installVfx(dir, game) {
  const gameDir = join(dir, 'games', game.slug);
  const files = copyIntoGame(gameDir, game.host);
  const changed = files.filter((rel) => sha(join(ROOT, rel)) !== sha(join(gameDir, 'vfx', rel)));
  const effects = files.filter((rel) => rel.startsWith('effects/') && rel !== 'effects/index.ts');
  return { files: files.length, effects: effects.length, allEffects: effectFiles().length, changed };
}

/** Run a command in the engine checkout; returns its exit code, time and the last lines of its output. */
export function run(dir, args, { tail = 12, timeout = 1_800_000 } = {}) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024 });
  const text = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
  return { cmd: `node ${args.join(' ')}`, code: r.status ?? -1, ms: Date.now() - t0, tail: lines.slice(-tail), text };
}

export function buildGame(dir, game) {
  return run(dir, ['tools/build.mjs', game.slug], { tail: 3 });
}

/** The engine's headless browser harness (Playwright, headless only, its own 127.0.0.1 server). */
export async function openHarness(dir, software) {
  const harness = await import(pathToFileURL(join(dir, 'tools', 'lib', 'browser-harness.mjs')).href);
  const session = await harness.launchSession({ gpu: software ? 'swiftshader' : 'auto', rootDir: dir, headless: true });
  return { harness, session };
}

const scripts = new Map();
/** OpenVFX's own renderer and the comparison code, bundled from this repository (not from a game's copy). */
async function script(entry, globalName) {
  if (!scripts.has(entry)) scripts.set(entry, await bundle(entry, { globalName, only: effectFiles() }));
  return scripts.get(entry);
}

/**
 * Open a proof game at `query` with the reference loaded. `media` sets prefers-reduced-motion before the game boots.
 * Returns the harness page (errors and warnings arrays included).
 */
export async function openGame(h, game, query, { width = 640, height = 360, reducedMotion = 'no-preference', three = false } = {}) {
  const page = await h.harness.openPage(h.session, `games/${game.slug}/dist/index.html`, { query, width, height });
  await page.page.emulateMedia({ reducedMotion });
  await page.load(query);
  await page.waitForReady();
  await page.page.addScriptTag({ content: await script('tools/stage/opengames-ref.ts', 'OpenVfxRef') });
  page.checkerWarnings = [];
  if (three) {
    // The diagnostic brings a second three.js, which warns once as it loads: that warning is the checker's own.
    const n = page.warnings.length;
    await page.page.addScriptTag({ content: await script('tools/stage/opengames-ref-three.ts', 'OpenVfxRefThree') });
    page.checkerWarnings = page.warnings.splice(n);
  }
  return page;
}

/** Messages that are the browser's notes about reading pixels back, which the checker itself causes. */
export const READBACK_NOTE = /GPU stall due to ReadPixels|willReadFrequently/;
