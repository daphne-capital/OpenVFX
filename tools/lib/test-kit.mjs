// Shared helpers for the gate's own tests. The gate reads effects from <root>/effects and checks an effect's id
// against its path, so broken fixture effects cannot be checked where they live (tools/fixtures) and must never be
// put in the real effects/ folder, where every tool would pick them up. Instead each test file builds a throwaway
// mirror of the repository under .preview/gate-test/: a byte copy of the gate, the core and everything the gate
// imports, with the fixtures placed in the mirror's effects/ folder. The gate then runs exactly as it does for real
// effects (its own scan, import, behaviour checks and browser measurements), and nothing in the repository changes.
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

export const REPO = join(import.meta.dirname, '..', '..');
export const FIXTURES = join(REPO, 'tools', 'fixtures');
const SCRATCH = join(REPO, '.preview', 'gate-test');

/** What the gate needs to run: its own files and everything they import, but no effects and no tests. */
const PARTS = ['core', 'shapes', 'blocks', 'paths', 'sheets', 'themes', 'elements', 'events', 'hosts', 'render', 'registry', 'kinds', 'tools/check.mjs', 'tools/render.mjs', 'tools/lib', 'tools/stage'];

const isTest = (path) => /\.test\.(?:ts|mjs)$/.test(path) || /[\\/]fixtures(?:[\\/]|$)/.test(path);
/**
 * Generated registry outputs the gate never reads. Left out of a mirror: they are large, a machine may keep them on
 * another disk behind a link (which cannot be copied without the right to make symbolic links), and a tool that
 * rebuilds them inside a mirror must never write through such a link into the real ones.
 */
const GENERATED = /^registry[\\/](?:compiled|effects|js|k|pages)(?:[\\/]|$)/;
const copied = (src) => !isTest(src) && !GENERATED.test(relative(REPO, src)) && !lstatSync(src).isSymbolicLink();

/** Path of an effect id inside a root: 'impact.hit-spark' is effects/impact/hit-spark.ts. */
export const fileOf = (id) => {
  const [category, name] = id.split('.');
  return `effects/${category}/${name}.ts`;
};

/**
 * A fresh mirror of the repository. `label` keeps parallel test files apart; the process id keeps parallel runs
 * apart. Call close() when done: it removes the mirror and, when it was the last one, the scratch folder.
 */
export function mirror(label) {
  const root = join(SCRATCH, `${label}-${process.pid}`);
  rmSync(root, { recursive: true, force: true });
  for (const part of PARTS) {
    const from = join(REPO, part);
    if (existsSync(from)) cpSync(from, join(root, part), { recursive: true, filter: copied });
  }
  mkdirSync(join(root, 'effects'), { recursive: true });
  const modules = new Map();
  const load = async (path) => {
    if (!modules.has(path)) modules.set(path, await import(pathToFileURL(join(root, path)).href));
    return modules.get(path);
  };
  return {
    root,
    /** Write effect source for `id` into the mirror's effects folder. */
    writeEffect(id, text) {
      const file = join(root, fileOf(id));
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, text);
      return fileOf(id);
    },
    /** Copy fixture effects (by id) and every fixture shape into the mirror. */
    addFixtures(ids) {
      for (const id of ids) this.writeEffect(id, readFixture(id));
      const shapes = join(FIXTURES, 'shapes');
      if (existsSync(shapes)) for (const name of readdirSync(shapes)) cpSync(join(shapes, name), join(root, 'shapes', name));
    },
    /** Copy one catalogue domain file (catalog/domains/<name>.json) into the mirror, for effects that name a source. */
    addDomain(name) {
      mkdirSync(join(root, 'catalog', 'domains'), { recursive: true });
      cpSync(join(REPO, 'catalog', 'domains', `${name}.json`), join(root, 'catalog', 'domains', `${name}.json`));
    },
    /** Write a shape file into the mirror's shapes folder. */
    writeShape(name, text) {
      writeFileSync(join(root, 'shapes', name), text);
    },
    gate: () => load('tools/check.mjs'),
    scan: () => load('tools/lib/scan.mjs'),
    behave: () => load('tools/lib/behave.mjs'),
    look: () => load('tools/lib/look.mjs'),
    /** The mirror's core and themes: effects imported from the mirror must be played by the same core. */
    core: () => load('core/index.ts'),
    themes: () => load('themes/index.ts'),
    /** Import an effect definition from the mirror. */
    async def(id) {
      return (await import(pathToFileURL(join(root, fileOf(id))).href)).default;
    },
    close() {
      rmSync(root, { recursive: true, force: true });
      try {
        if (readdirSync(SCRATCH).length === 0) rmSync(SCRATCH, { recursive: true, force: true });
      } catch {
        // Another test file may be removing it at the same moment; either way it is gone or still in use.
      }
    },
  };
}

/** Source text of a fixture effect, by id. */
export function readFixture(id) {
  return readFileSync(join(FIXTURES, fileOf(id)), 'utf8');
}

/** Source text of a real effect, by id. */
export function readEffect(id) {
  return readFileSync(join(REPO, fileOf(id)), 'utf8');
}

/** The ids of failing and of warning checks in one gate result, sorted. */
/**
 * The keyword warnings: every fixture declares no kind, and some draw a disc with its default hole. They are judged
 * in tools/lib/kinds.test.mjs, so a fixture's row here names only the mistake it was written for.
 */
export const KEYWORD_WARNINGS = new Set(['no-kind', 'disc-hole-zero']);

export function verdict(result) {
  const ids = (level) => result.checks.filter((c) => c.level === level && !(level === 'warn' && KEYWORD_WARNINGS.has(c.id))).map((c) => c.id).sort();
  return { fails: ids('fail'), warns: ids('warn') };
}

/** The checks of the customisation rule, which arrived after most fixtures were written. */
export const CUSTOM_CHECKS = [
  'parts-named', 'params-enough', 'param-works', 'style-kept', 'recolour-seen', 'tone-kept', 'forces-kept', 'play-equals-game',
  'variants-enough', 'variant-valid', 'variant-works', 'variants-stack', 'restyle-live', 'blend-kept', 'parts-placed',
  'pictures-kept', 'clip-kept', 'floor-kept', 'vary-holds', 'combo-holds', 'parts-at-ends', 'transition-clean',
  'colours-all-seen', 'flat-fades', 'mix-holds', 'variants-visible', 'recolour-everywhere',
];

/**
 * Fixtures written before the customisation rule, and copies of them the tests generate, each to show one other
 * mistake: unnamed parts and too few parameters are not their point, so their rows ignore the customisation checks
 * unless a row names one. Every fixture written since, and every one listed nowhere here, is judged on all of them.
 */
export const LEGACY = new Set([
  'aura.fx-late-bloom', 'aura.fx-late-loop-sound', 'aura.fx-loop-stutter', 'aura.fx-moment-loop', 'aura.fx-seam',
  'aura.fx-seam-short', 'aura.fx-sim-dense', 'aura.fx-teleport-loop', 'impact.fx-bad-definition', 'impact.fx-blowout',
  'impact.fx-broken-glsl', 'impact.fx-counter', 'impact.fx-dark-smoke', 'impact.fx-dead-param',
  'impact.fx-faint-reduced', 'impact.fx-giant-shape', 'impact.fx-hairline', 'impact.fx-heavy-flash',
  'impact.fx-heavy-shader', 'impact.fx-history', 'impact.fx-intensity-bomb', 'impact.fx-math-random',
  'impact.fx-nan-outline', 'impact.fx-no-event', 'impact.fx-no-params', 'impact.fx-no-sound',
  'impact.fx-out-of-bounds', 'impact.fx-param-bomb', 'impact.fx-play-counter', 'impact.fx-pop-end',
  'impact.fx-sample-dodge', 'impact.fx-seed-lottery', 'impact.fx-silent-reduced', 'impact.fx-slow-frame',
  'impact.fx-swarm', 'impact.fx-theme-branch', 'impact.fx-theme-cheat', 'impact.fx-tiny-extent',
  'impact.fx-unknown-event', 'impact.fx-white-paint', 'pickup.fx-text-undeclared', 'screen.fx-red-flash',
  'screen.fx-smooth-strobe', 'screen.fx-strobe', 'screen.fx-tint-only', 'screen.fx-unmarked-flash', 'screen.fx-warp-bare',
  'screen.fx-warp-late', 'screen.fx-warp-param', 'slash.fx-same-seed',
  // Generated by tools/lib/look.test.mjs from legacy fixtures.
  'screen.fx-warp-still', 'slash.fx-twin-a', 'slash.fx-twin-b',
]);

/** A result's verdict as its row judges it: a legacy fixture's row ignores the customisation checks it does not name. */
export function judged(id, r, named) {
  const v = verdict(r);
  if (!LEGACY.has(id)) return v;
  const keep = (c) => !CUSTOM_CHECKS.includes(c) || named.includes(c);
  return { fails: v.fails.filter(keep), warns: v.warns.filter(keep) };
}

/** Details of the named checks, for assertion messages. */
export function details(result, ids) {
  return result.checks.filter((c) => ids.includes(c.id)).map((c) => `${c.id} [${c.level}]: ${c.detail}`).join('\n');
}

/**
 * Whether the picture checks can run here: { ok: true } or { ok: false, reason }. OPENVFX_NO_BROWSER=1 turns
 * them off; otherwise a Chrome or Edge must be installed (the same search tools/lib/browser.mjs does).
 */
export async function browserStatus() {
  if (process.env.OPENVFX_NO_BROWSER === '1') return { ok: false, reason: 'OPENVFX_NO_BROWSER=1: picture checks skipped' };
  try {
    const { findBrowser } = await import(pathToFileURL(join(REPO, 'tools', 'lib', 'browser.mjs')).href);
    findBrowser();
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: `no browser for the picture checks (${error instanceof Error ? error.message : String(error)})` };
  }
}
