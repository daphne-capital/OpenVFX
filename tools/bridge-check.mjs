#!/usr/bin/env node
// Proves the Canvas 2D bridge and the glue around it, in headless Chrome:
//   - effects are drawn in the game's own coordinates (a scaled context, a scrolling camera, a plain canvas)
//   - a scene warp bends the game's picture through the bridge, and only where its ring is
//   - a play is told its own signals, and stop() between updates still sends the events timed to the stop
//   - the camera-feel helper shakes, freezes and comes to rest, the same way for the same seed
//   node tools/bridge-check.mjs [--software] [--json file]
// Pictures go to .preview/bridge/.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';
import { ROOT } from './lib/effects.mjs';
import { parseArgs } from './render.mjs';

const args = parseArgs(process.argv.slice(2));
const OUT = join(ROOT, '.preview', 'bridge');
mkdirSync(OUT, { recursive: true });
const script = await bundle('tools/stage/bridge-stage.ts');
const { page, problems, close } = await openPage({ script, software: args.software === true });
const rows = [];
const add = (id, ok, detail) => rows.push({ id, ok, detail });
const save = (name, url) => writeFileSync(join(OUT, name), Buffer.from(url.split(',')[1], 'base64'));
try {
  const cases = [['impact.hit-spark', 'neon', 0.08], ['slash.arc', 'toon', 0.1], ['pickup.coin', 'pixel', 0.2], ['explosion.blast', 'neon', 0.2]];
  for (const [effect, theme, t] of cases) {
    const r = await page.evaluate(([e, th, at]) => window.__bridge.coordinates(e, th, at), [effect, theme, t]);
    save(`${effect}.${theme}.png`, r.picture);
    for (const way of ['scaled', 'camera', 'plain']) {
      const d = r[way];
      // The camera case places the effect at other numbers (260 instead of 160), so a few edge pixels round differently.
      const ok = way === 'camera' ? d.mean <= 0.01 && d.over8 <= 0.0002 : d.max <= 2;
      add(`coordinates ${way} ${effect} ${theme}`, ok, `mean difference ${d.mean}, largest ${d.max} of 255, ${(d.over8 * 100).toFixed(3)}% of pixels over 8, against the fixed form`);
    }
  }
  for (const theme of ['neon', 'pixel']) {
    const w = await page.evaluate(([th]) => window.__bridge.warp(th, 0.2), [theme]);
    save(`warp.${theme}.scene.png`, w.withScene);
    save(`warp.${theme}.plain.png`, w.without);
    add(`warp bends the picture (${theme})`, w.ring >= 400, `${w.ring} pixels moved in the ripple's ring`);
    add(`warp leaves the rest alone (${theme})`, w.far === 0, `${w.far} pixels changed beyond the ring, ${w.near} at the centre`);
  }
  const s = await page.evaluate(() => window.__bridge.signals());
  add('a play hears its own signal', s.log.includes('play:covered') && s.log.includes('all:covered'), s.log.filter((l) => !l.startsWith('sound')).join(', ') || 'no signal was sent');
  add('stop() between updates sends its events', s.afterStop.some((l) => l.startsWith('sound:')), s.afterStop.join(', ') || 'nothing was sent after stop()');
  const f = await page.evaluate(() => window.__bridge.feel());
  add('feel shakes and freezes', f.peak > 1 && f.frozenFrames >= 2, `largest shake ${f.peak} units, frozen for ${f.frozenFrames} frames`);
  add('feel comes to rest', f.restAt > 0 && f.restAt < 90, `at rest after ${f.restAt} frames`);
  add('feel is repeatable', f.same, f.same ? 'the same seed gives the same shake' : 'two helpers with one seed differed');
  add('feel is still in reduced motion', f.calmPeak === 0, `largest shake ${f.calmPeak} with reduced motion on`);
  // Simulate both browser behaviours without changing the WebGL2 checks above.
  for (const mode of ['null', 'throw']) {
    const { result, coords } = await page.evaluate(async (mode) => {
      const proto = HTMLCanvasElement.prototype;
      const original = proto.getContext;
      proto.getContext = function (kind, ...args) {
        if (kind !== 'webgl2') return original.call(this, kind, ...args);
        if (mode === 'throw') throw new DOMException('WebGL2 blocked', 'SecurityError');
        return null;
      };
      try {
        const result = await window.__bridge.fallback();
        const coords = window.__bridge.coordinates('pickup.coin', 'pixel', 0.2);
        return { result, coords };
      } finally {
        proto.getContext = original;
      }
    }, mode);
    const id = `Canvas 2D fallback (${mode})`;
    save(`fallback.${mode}.png`, result.picture);
    add(`${id} draws`, result.calls > 0 && result.count > 50, `${result.count} visible pixels in ${result.calls} calls`);
    for (const key of ['state', 'warm', 'empty', 'clipped', 'moved', 'masked', 'covered']) {
      add(`${id} ${key}`, result[key], String(result[key]));
    }
    for (const way of ['scaled', 'camera', 'plain']) {
      const d = coords[way];
      add(`${id} ${way}`, d.mean <= 0.01 && d.over8 <= 0.0002, `mean difference ${d.mean}, largest ${d.max} of 255`);
    }
  }
  const loss = await page.evaluate(async () => {
    const proto = HTMLCanvasElement.prototype;
    const original = proto.getContext;
    let gl;
    proto.getContext = function (kind, ...args) {
      const ctx = original.call(this, kind, ...args);
      if (kind === 'webgl2') gl = ctx;
      return ctx;
    };
    try {
      return await window.__bridge.loss(() => {
        const extension = gl?.getExtension('WEBGL_lose_context');
        if (!extension) throw new Error('Need WEBGL_lose_context to exercise context loss');
        extension.loseContext();
        if (!gl.isContextLost()) throw new Error('The context was not lost');
      });
    } finally {
      proto.getContext = original;
    }
  });
  add('WebGL2 before loss', loss.built > 0 && loss.before.count > 50, `${loss.built} shaders, ${loss.before.count} pixels`);
  for (const phase of ['after', 'replay']) {
    const r = loss[phase];
    add(`Canvas 2D on context loss (${phase})`, r.count > 50 && r.calls > 0 && r.preserved, `${r.count} pixels in ${r.calls} calls`);
  }
  add('empty frame after context loss', !loss.empty.count && !loss.empty.calls, `${loss.empty.count} pixels`);
  add('warm after context loss', loss.warm, String(loss.warm));
  add('no browser errors', problems.length === 0, problems.slice(0, 3).join(' | ') || 'none');
} finally {
  await close();
}
for (const r of rows) console.log(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.id}: ${r.detail}`);
const failed = rows.filter((r) => !r.ok);
console.log(failed.length === 0 ? `\nAll ${rows.length} bridge checks passed.` : `\n${failed.length} of ${rows.length} bridge checks failed.`);
if (typeof args.json === 'string') writeFileSync(args.json, `${JSON.stringify({ pass: failed.length === 0, rows }, null, 2)}\n`);
process.exit(failed.length === 0 ? 0 : 1);
