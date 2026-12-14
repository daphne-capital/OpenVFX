#!/usr/bin/env node
// Proves OpenVFX effects run inside the OpenGames engine, in its WebGL2 Stage2D, Canvas 2D StageCanvas2D and
// three.js Stage3D, using three small proof games built by the engine's own build tool.
//   node tools/opengames-check.mjs                    everything
//   node tools/opengames-check.mjs --software         force software WebGL (SwiftShader), as on a machine with no GPU
//   options: --opengames <dir> (else OPENGAMES_DIR, else .local/opengames-wt)  --stages 2d,canvas,3d
//            --themes neon,toon,pixel  --effects a,b  --samples 6  --cell 96x54 (sheet cell size)
//            --only match,warp,post,state,feel,sound,motion,lights,engine  --gate off (skip the engine's per-game gate)
// Writes .preview/opengames/report.json and the contact sheets next to it. Exits 1 when anything fails.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/effects.mjs';
import { GAMES, READBACK_NOTE, buildGame, engineDir, installVfx, openGame, openHarness } from './lib/opengames-env.mjs';
import { engineChecks, scanVfx } from './lib/opengames-engine.mjs';
import { matchInPage } from './lib/opengames-match.mjs';
import { diffFrames, feelRun, lights3d, marksAt, post2d, post3d, soundProbe, stateRun, warpRun } from './lib/opengames-probes.mjs';
import { parseArgs } from './render.mjs';

/** Same bar as tools/compare3.mjs: mean absolute difference (0..255) and share of pixels off by more than 16. */
const MAX_MAD = 2.0;
const MAX_OVER16 = 0.01;
const ALL_EFFECTS = [
  'impact.hit-spark', 'signature.gravity-of-sparks', 'explosion.blast', 'heal.aura', 'lightning.strike', 'pickup.coin',
  'portal.swirl', 'projectile.bolt', 'shield.bubble', 'slash.arc', 'transition.iris', 'weather.rain',
];

const args = parseArgs(process.argv.slice(2));
const software = args.software === true;
const stages = String(args.stages ?? '2d,canvas,3d').split(',');
const themes = String(args.themes ?? 'neon,toon,pixel').split(',');
const effects = args.effects ? String(args.effects).split(',') : ALL_EFFECTS;
const samples = Number(args.samples ?? 6);
const [cellW, cellH] = String(args.cell ?? '96x54').split('x').map(Number);
const only = args.only ? new Set(String(args.only).split(',')) : null;
const want = (part) => only === null || only.has(part);
const OUT = join(ROOT, '.preview', 'opengames');
mkdirSync(OUT, { recursive: true });

const report = { software, renderer: '', games: {}, match: [], checks: [], engine: [], problems: [] };
const fail = (what) => report.problems.push(what);
const check = (stage, name, ok, detail) => {
  report.checks.push({ stage, name, ok, ...detail });
  if (!ok) fail(`${stage}: ${name}`);
};
const png = (file, dataUrl) => {
  writeFileSync(join(OUT, file), Buffer.from(dataUrl.split(',')[1] ?? '', 'base64'));
  return `.preview/opengames/${file}`;
};

const dir = engineDir(args.opengames);
const games = GAMES.filter((g) => stages.includes(g.stage));

// ---------------------------------------------------------------- install and build
for (const game of games) {
  const copy = installVfx(dir, game);
  const build = buildGame(dir, game);
  report.games[game.stage] = { slug: game.slug, copy, build: { code: build.code, out: build.tail.join(' | ') } };
  console.log(`[${game.stage}] copied ${copy.files} OpenVFX files (${copy.effects}/${copy.allEffects} effects, ${copy.changed.length} differ from source); build exit ${build.code}: ${build.tail.at(-1) ?? ''}`);
  if (copy.changed.length > 0) fail(`${game.stage}: copied files differ from source: ${copy.changed.join(', ')}`);
  if (build.code !== 0) fail(`${game.stage}: build failed`);
}

const h = await openHarness(dir, software);
report.renderer = `${h.session.gpu} (${h.session.renderer})`;
console.log(`[browser] headless, ${report.renderer}`);
const PROOF = 'proof=1&scene=proof&manual=1&auto=1&seed=1';
/** Open a page, run `fn`, then record its console errors and warnings (the checker's own readback notes aside). */
const withPage = async (game, query, label, fn, options = {}) => {
  const page = await openGame(h, game, query, options);
  try {
    return await fn(page);
  } finally {
    const warnings = page.warnings.filter((w) => !READBACK_NOTE.test(w));
    check(game.stage, `${label}: no console errors or warnings`, page.errors.length === 0 && warnings.length === 0,
      { errors: page.errors, warnings, checkerWarnings: page.checkerWarnings });
    await page.close();
  }
};
const evaluate = (page, fn, job) => page.page.evaluate(fn, job);
const atFor = { '2d': [{ x: 480, y: 281 }, { x: 420, y: 250 }], canvas: [{ x: 480, y: 269 }, { x: 420, y: 240 }], '3d': [{ x: 0, y: 1, z: 0 }, { x: -1, y: 1.4, z: 0.5 }] };

try {
  // ---------------------------------------------------------------- go/no-go: in-engine against OpenVFX's own picture
  if (want('match')) {
    for (const game of games) {
      await withPage(game, PROOF, 'match', async (page) => {
        const result = await evaluate(page, matchInPage, {
          stage: game.stage, themes, effects, samples, cellW, cellH, feel: true, maxMad: MAX_MAD, maxOver16: MAX_OVER16,
        });
        for (const [theme, url] of Object.entries(result.sheets)) png(`match-${game.stage}-${theme}.png`, url);
        for (const row of result.rows) {
          const ok = row.visible > 0 && row.missing === 0 && row.mad <= MAX_MAD && row.over16 <= MAX_OVER16;
          // A 3D miss that OpenVFX's own three.js renderer reproduces outside the engine is a renderer difference.
          const explained = !ok && row.threeMad !== undefined && row.threeMad <= MAX_MAD && row.threeOver16 <= MAX_OVER16;
          report.match.push({ ...row, ok: ok || explained, explained: explained ? 'engine matches OpenVFX three.js renderer on its own canvas; the WebGL2 and three.js renderers differ here' : undefined });
          if (!ok && !explained) fail(`match ${row.stage} ${row.theme} ${row.effect}: MAD ${row.mad.toFixed(2)}, >16 ${(row.over16 * 100).toFixed(2)}%`);
        }
      }, { three: game.stage === '3d' });
    }
  }

  // ---------------------------------------------------------------- warps: the shockwave bends the game's picture
  if (want('warp')) {
    for (const game of games.filter((g) => g.stage !== '3d')) {
      await withPage(game, PROOF, 'warp', async (page) => {
        await page.page.evaluate(() => window.OpenVfxRef.sheetBegin(3, 12, 320, 180, 'explosion.blast warp, camera close in: scene before | engine | |engine - reference without bend| x8 | |engine - reference with the same scene| x8'));
        const rows = [];
        for (const [row, theme] of ['neon', 'toon', 'pixel'].entries()) {
          const r = await evaluate(page, warpRun, { effect: 'explosion.blast', theme, radius: 1.6 * 24, ticks: [4, 9, 16], sheet: true, row });
          await page.page.evaluate(([i, t]) => window.OpenVfxRef.sheetLabel(i, t), [row, theme]);
          rows.push(...r.map((x) => ({ theme, ...x })));
        }
        png(`warp-${game.stage}.png`, await page.page.evaluate(() => window.OpenVfxRef.sheetEnd()));
        const bent = rows.filter((x) => x.warps > 0);
        const ok = bent.length > 0 && rows.every((x) => x.sceneImage) && bent.every((x) => x.mad <= MAX_MAD && x.over16 <= MAX_OVER16)
          && bent.some((x) => x.noBendMad > x.mad * 2 && x.noBendOver16 > 0);
        check(game.stage, 'warp: the ripple bends the game picture and matches the reference given the same scene', ok, { rows });
      });
    }
  }

  // ---------------------------------------------------------------- post: bloom and tone mapping reach the effects
  if (want('post')) {
    const posts = [['explosion.blast', 3.5, 6], ['lightning.strike', 3.5, 14], ['portal.swirl', 2, 30]];
    for (const game of games.filter((g) => g.stage !== 'canvas')) {
      await withPage(game, PROOF, 'post', async (page) => {
        await page.page.evaluate((s) => window.OpenVfxRef.sheetBegin(3, 4, 256, 144,
          s === '2d' ? 'post: scene target (post off) | tone mapping only | tone mapping + bloom | bloom x4'
            : 'post: straight to screen (no composer) | composer, bloom ~0 (tone mapping) | composer with bloom | bloom x4'), game.stage);
        const rows = [];
        for (const [row, [effect, extent, ticks]] of posts.entries()) {
          const job = { effect, theme: 'neon', radius: extent * (game.stage === '2d' ? 24 : 1), ticks, sheet: true, row, strength: 0.6, restore: 0.22 };
          rows.push(await evaluate(page, game.stage === '2d' ? post2d : post3d, job));
        }
        png(`post-${game.stage}.png`, await page.page.evaluate(() => window.OpenVfxRef.sheetEnd()));
        const toneMapped = game.stage === '3d' ? await page.page.evaluate(() => window.__openvfxProof.stats().toneMappedMaterials) : 0;
        const ok = game.stage === '2d'
          ? rows.every((r) => r.toneOnceMad < 1.5 && r.toneTwiceMad > r.toneOnceMad * 3 && r.clippedToWhite === 0 && r.bloomPerPixel > r.bloomPerPixelEmpty)
          // 3D: the effect materials do not tone-map themselves (toneMapped false), so the composer's output pass is the
          // one tone mapping; straight to screen, effects saturate wherever they pass 1, after ACES almost nowhere.
          // The single brightest pixel can still reach 255 through ACES, so count saturated pixels, not the peak.
          : rows.every((r) => r.bloomPerPixel > r.bloomPerPixelEmpty && r.directSaturated > 0
            && r.composedSaturated <= r.directSaturated * 0.01 && r.directEmptyEqualsBefore) && toneMapped === 0;
        check(game.stage, 'post: effects get the bloom and the tone mapping, once, unclipped', ok, { rows, toneMappedMaterials: toneMapped });
      });
    }
  }

  // ---------------------------------------------------------------- GL / context state: the engine's own frame unchanged
  if (want('state')) {
    for (const game of games) {
      const run = (query, job) => withPage(game, query, `state ${job.label}`, (page) => evaluate(page, stateRun, { ticks: 180, playAt: 10, at: atFor[game.stage], effects: [], ...job }));
      const none = await run(`${PROOF}&novfx=1`, { label: 'without OpenVFX' });
      const again = await run(`${PROOF}&novfx=1`, { label: 'without OpenVFX, again' });
      const idle = await run(PROOF, { label: 'idle host' });
      const played = await run(PROOF, { label: 'after effects ended', effects: ['explosion.blast', 'pickup.coin', 'lightning.strike', 'transition.iris', 'portal.swirl', 'heal.aura'] });
      const results = { repeat: diffFrames(none.pixels, again.pixels), idle: diffFrames(none.pixels, idle.pixels), played: diffFrames(none.pixels, played.pixels) };
      if (game.stage === '2d') {
        const hostile = await run(`${PROOF}&novfx=1`, { label: 'scrambling custom command', hostile: true });
        results.hostile = diffFrames(none.pixels, hostile.pixels);
        results.hostileGlError = hostile.glError;
      }
      const glErrors = [none, idle, played].map((r) => r.glError).filter((e) => e > 0);
      const ok = Object.entries(results).every(([k, v]) => k.endsWith('GlError') ? v === 0 : v.differing === 0) && glErrors.length === 0 && played.active === 0;
      check(game.stage, 'state: the engine frame is byte-identical with no OpenVFX, an idle host, after effects ended' + (game.stage === '2d' ? ', and after a GL-scrambling custom command' : ''), ok,
        { results, glErrors, activeAfter: played.active, frameBytes: none.length });
    }
    // Canvas 2D: effects still land exactly when the game leaves messy context state (alpha, blend, filter, shadow,
    // transform) set at the moment it calls fx.draw().
    for (const game of games.filter((g) => g.stage === 'canvas' || g.stage === '2d')) {
      await withPage(game, PROOF, 'hostile match', async (page) => {
        const r = await evaluate(page, matchInPage, { stage: game.stage, themes: ['neon'], effects: ['impact.hit-spark', 'pickup.coin', 'explosion.blast'], samples: 3, cellW: 64, cellH: 36, feel: true, hostile: true, maxMad: MAX_MAD, maxOver16: MAX_OVER16 });
        const ok = r.rows.every((x) => x.visible > 0 && x.mad <= MAX_MAD && x.over16 <= MAX_OVER16);
        check(game.stage, game.stage === '2d' ? 'state: effects still match after a GL-scrambling custom command earlier in the frame' : 'state: effects still match with messy 2D context state left by the game', ok,
          { rows: r.rows.map((x) => ({ effect: x.effect, mad: x.mad, over16: x.over16 })) });
      });
    }
  }

  // ---------------------------------------------------------------- feel: shake and hit-stop through the engine's juice
  if (want('feel')) {
    for (const game of games) {
      await withPage(game, PROOF, 'feel', async (page) => {
        const on = await evaluate(page, feelRun, { effect: 'explosion.blast', feel: true, ticks: 40 });
        const off = await evaluate(page, feelRun, { effect: 'explosion.blast', feel: false, ticks: 40 });
        const strip = (r) => ({ ...r, ticks: r.ticks.slice(0, 12) });
        const ok = on.shakes > 0 && on.maxShift > 0 && on.frozen > 0 && on.vfxMovedWhileFrozen === 0 && off.frozen === 0 && off.maxShift === 0 && off.shakes === 0;
        check(game.stage, 'feel: shake moves the engine camera, hit-stop freezes the game clock and the effects with it', ok, { on: strip(on), off: strip(off) });
      });
      // Pause, in real time: the engine stops its simulation clock while paused, and the effects follow it.
      await withPage(game, 'proof=1&scene=proof&auto=1&seed=1', 'pause', async (page) => {
        const stats = () => page.page.evaluate(() => window.__openvfxProof.stats());
        await page.page.evaluate(() => {
          const P = window.__openvfxProof;
          P.mount({ feel: false, sound: false, lights: false });
          P.play('portal.swirl', { ...P.frameEffect(2), seed: 1, hold: 60 });
        });
        await page.page.waitForTimeout(400);
        const running = await stats();
        await page.page.evaluate(() => window.__GAME__.setPaused(true));
        await page.page.waitForTimeout(100);
        const paused1 = await stats();
        await page.page.waitForTimeout(500);
        const paused2 = await stats();
        await page.page.evaluate(() => window.__GAME__.setPaused(false));
        await page.page.waitForTimeout(400);
        const resumed = await stats();
        const pick = (s) => ({ game: s.frameTime, effects: s.vfxTime, active: s.active });
        const ok = running.vfxTime > 0 && paused1.vfxTime === paused2.vfxTime && paused1.frameTime === paused2.frameTime && resumed.vfxTime > paused2.vfxTime && paused2.active === 1;
        check(game.stage, 'pause: effects hold still while the game is paused and carry on after', ok, { running: pick(running), paused: pick(paused1), pausedLater: pick(paused2), resumed: pick(resumed) });
      });
    }
  }

  // ---------------------------------------------------------------- sound: through the engine's audio director
  if (want('sound')) {
    for (const game of games) {
      await withPage(game, 'proof=1&auto=1&bot=1&manual=1&seed=3', 'sound', async (page) => {
        let fx = null;
        for (let i = 0; i < 240 && !(fx?.engineSounds > 0); i += 1) {
          fx = await page.page.evaluate(() => {
            window.__GAME__.step(0.25);
            return window.__openvfxProof.stats().fx;
          });
        }
        await page.page.waitForTimeout(60);
        const mapped = await evaluate(page, soundProbe, {});
        await page.page.evaluate((at) => {
          window.__openvfxProof.play('lightning.strike', { ...at, seed: 1 });
          for (let k = 0; k < 30; k += 1) window.__GAME__.step(1 / 60);
        }, atFor[game.stage][0]);
        await page.page.waitForTimeout(60);
        const unmapped = await evaluate(page, soundProbe, {});
        const ok = mapped.fx.engineSounds > 0 && unmapped.fx.synthSounds > 0 && mapped.contexts === 1 && unmapped.contexts === 1;
        check(game.stage, 'sound: game events sound through the engine audio director; unmatched names through the synth on the same context', ok, { mapped, unmapped });
      });
    }
  }

  // ---------------------------------------------------------------- density and reduced motion from the engine
  if (want('motion')) {
    for (const game of games) {
      await withPage(game, PROOF, 'density', async (page) => {
        const rows = [];
        for (const densityId of ['juicy-arcade', 'minimal-clean', 'reduced-accessibility']) {
          rows.push(await evaluate(page, marksAt, { effect: 'explosion.blast', densityId, ticks: 6 }));
        }
        const full = rows[0].marks;
        const ok = rows[0].density === 1 && rows[1].marks < full && rows[2].marks < rows[1].marks;
        check(game.stage, 'density: the engine vfxDensity recipe scales the effects', ok, { rows });
      });
      await withPage(game, PROOF, 'reduced motion', async (page) => {
        const normal = await evaluate(page, marksAt, { effect: 'explosion.blast', ticks: 6 });
        return normal;
      }).then(async (normal) => withPage(game, PROOF, 'reduced motion (prefers-reduced-motion: reduce)', async (page) => {
        const reduced = await evaluate(page, marksAt, { effect: 'explosion.blast', ticks: 6 });
        const feel = await evaluate(page, feelRun, { effect: 'explosion.blast', feel: true, ticks: 30 });
        const ok = reduced.reduced && !normal.reduced && reduced.marks < normal.marks && feel.shakes === 0 && feel.maxShift === 0;
        check(game.stage, 'reduced motion: the engine setting reaches the effects (fewer particles, no shake)', ok,
          { normal, reduced, feel: { shakes: feel.shakes, hitstopMs: feel.hitstopMs, frozen: feel.frozen, maxShift: feel.maxShift } });
      }, { reducedMotion: 'reduce' }));
    }
  }

  // ---------------------------------------------------------------- lights (3D): effects light the scene's lit materials
  if (want('lights')) {
    for (const game of games.filter((g) => g.stage === '3d')) {
      await withPage(game, PROOF, 'lights', async (page) => {
        const r = await evaluate(page, lights3d, { effect: 'explosion.blast', eye: [0, 5, 2], target: [0, 0.5, -10], at: [0, 1.2, -7.5], ticks: 4 });
        check(game.stage, 'lights: effect lights brighten the lit scene', r.litLights > 0 && r.unlitLights === 0 && r.meanGain > 0 && r.brighterPixels > 100, r);
      });
    }
  }
} finally {
  await h.session.close();
}

// ---------------------------------------------------------------- the engine's own checks, OpenVFX files included
if (want('engine')) {
  const scan = await scanVfx(dir, games);
  report.engine.push({ name: 'audit rules (scanTsSource) on copied vfx/ files', files: scan.files, findings: scan.findings });
  const errors = scan.findings.filter((f) => f.severity === 'error');
  console.log(`[engine] ${errors.length === 0 ? 'pass' : 'FAIL'} audit source rules on ${scan.files} copied vfx/ files: ${errors.length} errors, ${scan.findings.length - errors.length} warnings`);
  if (errors.length > 0) fail(`engine audit rules reject copied OpenVFX files: ${errors.map((f) => `${f.file}:${f.line} ${f.code}`).join(', ')}`);
  for (const r of engineChecks(dir, games, { gate: args.gate !== 'off' })) {
    report.engine.push(r);
    if (r.code !== 0) fail(`engine: ${r.name} exited ${r.code}`);
  }
}

// ---------------------------------------------------------------- report
const pad = (s, n) => String(s).padEnd(n);
if (report.match.length > 0) {
  console.log(`\n${pad('stage', 7)}${pad('theme', 7)}${pad('effect', 30)}${pad('MAD', 7)}${pad('>16', 8)}${pad('max', 6)}${pad('peak', 6)}ok`);
  for (const r of report.match) {
    const own = r.threeMad === undefined ? '' : `   three.js own canvas: MAD ${r.threeMad.toFixed(2)} >16 ${(r.threeOver16 * 100).toFixed(2)}%`;
    console.log(`${pad(r.stage, 7)}${pad(r.theme, 7)}${pad(r.effect, 30)}${pad(r.mad.toFixed(2), 7)}${pad(`${(r.over16 * 100).toFixed(2)}%`, 8)}${pad(r.max.toFixed(0), 6)}${pad(r.peak.toFixed(2), 6)}${r.ok ? 'yes' : 'NO'}${own}`);
  }
}
for (const c of report.checks) console.log(`${c.ok ? 'pass' : 'FAIL'}  ${c.stage}: ${c.name}`);
writeFileSync(join(OUT, 'report.json'), `${JSON.stringify(report, null, 1)}\n`);
console.log(`\n${report.problems.length === 0 ? 'PASS' : `FAIL (${report.problems.length})`}: report in .preview/opengames/report.json`);
for (const p of report.problems) console.log(`  - ${p}`);
process.exit(report.problems.length === 0 ? 0 : 1);
