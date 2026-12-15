#!/usr/bin/env node
// Proves the three.js renderer draws what the gl2 renderer draws, and that it works in a real 3D scene.
//   node tools/compare3.mjs                         the six reference effects x neon, toon, pixel
//   node tools/compare3.mjs slash.arc --themes toon one effect, one theme
//   node tools/compare3.mjs --3d                    the perspective scene test, the depth test, and three against gl2
//                                                   under perspective cameras (--themes picks the themes for that part)
//   node tools/compare3.mjs --3d --persp            only three against gl2 under perspective cameras
//   node tools/compare3.mjs --art                   a play given another art style against the plain play on a stage of
//                                                   that style, both renderers, and plays of several styles side by side
//   node tools/compare3.mjs --custom                blend (multiply, screen), picture marks and clip areas: both
//                                                   renderers against each other and against the play without them
//   options: --frames 8 --cell 160 (height) --width 240 --ratio 2 --bg dark|mid|light --software
//   --same-frame: gl2 draws the very Frame three drew (from the y-up player), isolating the renderer itself
//   --fixed-size: the three host passes an explicit size instead of reading it from the WebGLRenderer at draw time
// Writes side-by-side sheets (gl2 | three | difference x8) and results.json under .preview/compare3/.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';
import { ROOT, fileOfEffect } from './lib/effects.mjs';
import { parseArgs } from './render.mjs';

const DEFAULT_EFFECTS = ['impact.hit-spark', 'slash.arc', 'pickup.coin', 'projectile.bolt', 'transition.iris', 'signature.gravity-of-sparks'];
const SCENE_EFFECTS = ['impact.hit-spark', 'slash.arc', 'projectile.bolt', 'signature.gravity-of-sparks', 'pickup.coin', 'explosion.blast', 'shield.bubble'];
/** Three against gl2 under perspective cameras, every theme: the effects the OpenGames 3D check found apart in pixel. */
const PERSP_EFFECTS = ['impact.hit-spark', 'slash.arc', 'projectile.bolt', 'heal.aura', 'signature.gravity-of-sparks'];
/** Per-item art styles: marks and shapes (blast), shapes (shield), text (coin), a ribbon (slash). */
const ART_EFFECTS = ['explosion.blast', 'shield.bubble', 'pickup.coin', 'slash.arc'];
/** Blend, picture marks and clip areas: the effects tools/stage/custom3.ts plays. */
const CUSTOM_EFFECTS = ['explosion.blast', 'pickup.coin', 'slash.arc', 'impact.hit-spark', 'lightning.strike'];
/** A case must change at least this many pixels by more than 16 from the play without its option, in both renderers. */
const MIN_CHANGED = 100;
const MAX_MAD = 2.0;
const MAX_OVER16 = 0.01;
const OUT = join(ROOT, '.preview', 'compare3');

const args = parseArgs(process.argv.slice(2));
const ids = args._.length > 0 ? args._ : DEFAULT_EFFECTS;
const themes = String(args.themes ?? 'neon,toon,pixel').split(',');
const frames = Number(args.frames ?? 8);
const cell = Number(args.cell ?? 160);
const bg = String(args.bg ?? 'dark');
const mode3d = args['3d'] === true;
const perspOnly = mode3d && args.persp === true;
const modeArt = args.art === true;
const modeCustom = args.custom === true;
const sameFrame = args['same-frame'] === true;
const fixedSize = args['fixed-size'] === true;
const width = args.width === undefined ? undefined : Number(args.width);
const ratio = Number(args.ratio ?? 1);
const tag = [bg === 'dark' ? '' : bg, sameFrame ? 'same-frame' : '', fixedSize ? 'fixed-size' : '', width ? `w${width}` : '', ratio !== 1 ? `x${ratio}` : '']
  .filter(Boolean).map((s) => `.${s}`).join('');

const needed = modeCustom ? CUSTOM_EFFECTS : modeArt ? ART_EFFECTS : mode3d ? [...new Set([...(perspOnly ? [] : SCENE_EFFECTS), ...PERSP_EFFECTS])] : ids;
for (const id of needed) {
  if (!existsSync(join(ROOT, fileOfEffect(id)))) {
    console.error(`No file ${fileOfEffect(id)} for effect "${id}".`);
    process.exit(2);
  }
}

const png = (file, dataUrl) => {
  writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
  return file;
};

mkdirSync(OUT, { recursive: true });
const stageFile = modeCustom ? 'tools/stage/custom3.ts' : modeArt ? 'tools/stage/art3.ts' : 'tools/stage/stage3.ts';
const script = await bundle(stageFile, { only: needed.map(fileOfEffect) });
const { page, problems, close } = await openPage({ software: args.software === true });
// Every warning or error the page prints, WebGL and three.js messages included.
const messages = [];
page.on('console', (m) => {
  if (m.type() === 'warning' || m.type() === 'error') messages.push(`${m.type()}: ${m.text()}`);
});
await page.addScriptTag({ content: script });

let failed = false;
try {
  if (modeCustom) {
    // The options the core puts on draw items: three against gl2 over the pixels either touches, with the bar the other
    // modes use; and each case against the same play without its option, which it must visibly change in both
    // renderers, so a renderer that ignores an option fails even though the two would still agree.
    const r = await page.evaluate(() => window.__custom3.run());
    for (const [group, url] of Object.entries(r.sheets)) console.log(png(join(OUT, `custom3-${group}.png`), url));
    writeFileSync(join(OUT, 'custom3.json'), JSON.stringify({ rows: r.rows, checks: r.checks }, null, 1));
    const table = r.rows.map((row) => {
      const ok = row.moments > 0 && row.worstMad <= MAX_MAD && row.over16 <= MAX_OVER16 && row.changedGl2 >= MIN_CHANGED && row.changedThree >= MIN_CHANGED;
      if (!ok) failed = true;
      return {
        case: row.case, effect: row.effect, moments: row.moments, carried: row.carried,
        'three vs gl2 MAD/max': `${row.worstMad.toFixed(2)}/${row.max}`, 'over16 %': +(row.over16 * 100).toFixed(2),
        'changed gl2/three': `${row.changedGl2}/${row.changedThree}`, ok,
      };
    });
    console.table(table);
    for (const c of r.checks) {
      if (!c.ok) failed = true;
      console.log(`${c.ok ? 'ok  ' : 'FAIL'} ${c.check}: ${c.detail}`);
    }
    const bad = table.filter((x) => !x.ok).length;
    const badChecks = r.checks.filter((c) => !c.ok).length;
    console.log(`Customisation: ${table.length - bad} of ${table.length} cases within MAD <= ${MAX_MAD} and <= ${MAX_OVER16 * 100}% of touched pixels off by more than 16 (three vs gl2) and changing >= ${MIN_CHANGED} pixels from the plain play in both renderers; ${r.checks.length - badChecks} of ${r.checks.length} checks pass.`);
  }
  if (modeArt) {
    // (a) the play given `theme: art` on a stage of another theme against (b) the plain play on a stage of the art
    // theme. Nothing may differ: colours, timing, particle size and fades already follow the play, and the renderers
    // draw each item with its own art style. Pixel ratio 2 shows the art pixel size is scaled per item too.
    const pairs = [['neon', 'pixel'], ['neon', 'toon'], ['pixel', 'neon'], ['toon', 'pixel']];
    const passes = [{ ratio: 1 }, { ratio: 2 }, { ratio: 2, fixed: true }];
    const r = await page.evaluate(([e, p, s]) => window.__art3.run({ effects: e, pairs: p, passes: s }), [ART_EFFECTS, pairs, passes]);
    console.log(png(join(OUT, 'art3.png'), r.png));
    writeFileSync(join(OUT, 'art3.json'), JSON.stringify(r.rows, null, 1));
    const groups = new Map();
    for (const row of r.rows) {
      const ok = row.moments > 0 && row.worstMad <= MAX_MAD && row.over16 <= MAX_OVER16;
      if (!ok) failed = true;
      const key = `${row.test}|${row.effect}|${row.stage}|${row.art}|${row.ratio}|${row.fixed}`;
      const g = groups.get(key) ?? { test: row.test, effect: row.effect, on: row.stage, as: row.art, pass: `x${row.ratio}${row.fixed ? ' fixed' : ''}`, moments: row.moments, styled: row.artItems, ok: true };
      g[`${row.renderer} MAD/max`] = `${row.worstMad.toFixed(2)}/${row.max}`;
      g.ok &&= ok;
      groups.set(key, g);
    }
    const table = [...groups.values()];
    console.table(table);
    const bad = table.filter((x) => !x.ok).length;
    console.log(`Per-item art: ${table.length - bad} of ${table.length} rows within MAD <= ${MAX_MAD} and <= ${MAX_OVER16 * 100}% of touched pixels off by more than 16 (gl2 a vs b, three a vs b, three vs gl2), at every moment.`);
  }
  if (mode3d) {
    // The same Frame through both renderers under perspective cameras. Measured over the pixels the effect touches,
    // with the bar tools/opengames-check.mjs uses, so a miss of a few art pixels at an effect's first or last moment counts.
    const persp = await page.evaluate(([t, e]) => window.__stage3.persp3d(t, e), [themes, PERSP_EFFECTS]);
    for (const [theme, url] of Object.entries(persp.sheets)) console.log(png(join(OUT, `persp3d-${theme}.png`), url));
    writeFileSync(join(OUT, 'persp3d.json'), JSON.stringify(persp.rows, null, 1));
    const groups = new Map();
    for (const row of persp.rows) {
      const key = `${row.theme} ${row.effect} ${row.camera}`;
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    const table = [...groups.values()].map((rows) => {
      const seen = rows.filter((x) => x.footprint > 0);
      const worst = seen.reduce((a, x) => (a === null || x.mad > a.mad ? x : a), null);
      const over = Math.max(0, ...seen.map((x) => x.over16));
      const ok = seen.length > 0 && seen.every((x) => x.mad <= MAX_MAD && x.over16 <= MAX_OVER16);
      if (!ok) failed = true;
      const first = rows.find((x) => x.which === 'first');
      const last = rows.find((x) => x.which === 'last');
      return {
        theme: rows[0].theme, effect: rows[0].effect, camera: rows[0].camera, moments: seen.length,
        firstT: first?.t, lastT: last?.t, worstMad: +(worst?.mad ?? 0).toFixed(2), worstAt: worst?.t, footprintThere: worst?.footprint,
        worstOver16Pct: +(over * 100).toFixed(2), maxChannelDiff: Math.max(0, ...seen.map((x) => x.max)), ok,
      };
    });
    console.table(table);
    const bad = table.filter((x) => !x.ok).length;
    console.log(`Perspective three vs gl2: ${table.length - bad} of ${table.length} rows within MAD <= ${MAX_MAD} and <= ${MAX_OVER16 * 100}% of touched pixels off by more than 16, at every moment.`);
  }
  if (mode3d && !perspOnly) {
    const r = await page.evaluate(() => window.__stage3.scene3d());
    r.warps = await page.evaluate(() => window.__stage3.warps());
    // Depth against a floor and a character, with the renderer's corrections on and off.
    const depth = await page.evaluate(() => window.__stage3.depth3d());
    console.log(png(join(OUT, 'depth3d.png'), depth.png));
    console.table(depth.rows);
    if (!depth.ok) {
      failed = true;
      console.error('Depth test failed: with the corrections on, a row above does not meet its limit.');
    }
    r.depth = { ok: depth.ok, rows: depth.rows };
    console.log(png(join(OUT, 'scene3d.png'), r.png));
    console.log(png(join(OUT, 'scene3d-passes.png'), r.passes));
    delete r.png;
    delete r.passes;
    writeFileSync(join(OUT, 'scene3d.json'), JSON.stringify(r, null, 2));
    console.log(JSON.stringify(r, null, 2));
  } else if (!mode3d && !modeArt && !modeCustom) {
    const results = {};
    const rows = [];
    for (const id of ids) {
      const options = { frames, cell, width, bg, sameFrame, ratio, fixedSize };
      const r = await page.evaluate(([e, t, o]) => window.__stage3.compare(e, t, o), [id, themes, options]);
      console.log(png(join(OUT, `${id}${tag}.png`), r.png));
      results[id] = r.stats;
      for (const theme of themes) {
        const stats = r.stats[theme];
        const mad = Math.max(...stats.map((s) => Math.max(...s.mad)));
        const over = Math.max(...stats.map((s) => s.over16));
        const ok = mad < MAX_MAD && over < MAX_OVER16;
        if (!ok) failed = true;
        const worst = stats.reduce((a, s) => (Math.max(...s.mad) > Math.max(...a.mad) ? s : a), stats[0]);
        rows.push({ effect: id, theme, worstMad: +mad.toFixed(3), worstOver16Pct: +(over * 100).toFixed(3), maxChannelDiff: Math.max(...stats.map((s) => s.max)), worstAt: +worst.t.toFixed(3), ok });
      }
    }
    writeFileSync(join(OUT, `results${tag}.json`), JSON.stringify(results, null, 2));
    console.table(rows);
    console.log(`Target: worst-frame mean absolute difference < ${MAX_MAD} and < ${MAX_OVER16 * 100}% of pixels differing by more than 16.`);
  }
} finally {
  await close();
}
// Software GL reports a performance notice whenever a WebGL canvas is read back. That is this tool reading its own
// canvases (the gl2-only stage.ts prints the same notice), not the renderer, so it is listed but does not fail.
const READBACK = /GPU stall due to ReadPixels/;
const all = [...new Set([...problems, ...messages])];
const readback = all.filter((m) => READBACK.test(m));
const real = all.filter((m) => !READBACK.test(m));
if (readback.length > 0) console.log(`Readback notices from this tool's own canvas reads (${readback.length}):\n${readback.join('\n')}`);
if (real.length > 0) {
  failed = true;
  console.log(`Console problems (${real.length}):\n${real.join('\n')}`);
} else console.log('Console: no other warnings or errors.');
process.exit(failed ? 1 : 0);
