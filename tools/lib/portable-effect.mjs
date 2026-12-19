// A portable take uses the sheet's clock and its exact play. No shader, source text or function goes in the file.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createVfx } from '../../core/index.ts';
import { MARK_FLOATS, RIBBON_FLOATS } from '../../core/glsl.ts';
import { MARK_SHAPES } from '../../core/types.ts';
import { markShape, pictureOf } from '../../core/part.ts';
import { bakeOne, loadDef, planSheet, sheetTimelineEvents } from '../bake.mjs';
import { heldAge, wrapForSheet } from '../stage/bake-plan.ts';
import { artOf, partClocks } from '../stage/bake-style.ts';
import { openPage } from './browser.mjs';
import { bundle } from './bundle.mjs';
import { fileOfEffect, ROOT } from './effects.mjs';
import { sampleTimes } from './sheet.mjs';

export const portableSchema = JSON.parse(readFileSync(join(ROOT, 'schema', 'portable.schema.json'), 'utf8'));
const round = n => Math.round(n * 10000) / 10000;
const reasons = {
  shape: 'GLSL shape', post: 'Screen shader', mesh: '3D geometry and material',
  volume: 'Volume: fallback shape only',
  field: 'Instanced field shader', sim: 'Stateful simulation',
};

// Each column is constant, linear from first to last, or sampled at every step. Never interpolate across a gap.
function column(a) {
  if (a.every(x => x === a[0])) return a[0];
  if (a.length > 2 && a.every((x, i) => Math.abs(x - (a[0] + (a.at(-1) - a[0]) * i / (a.length - 1))) <= 0.00011)) return [a[0], a.at(-1)];
  return a;
}

export const channels = ['x', 'y', 'z', 'ux', 'uy', 'vx', 'vy', 'size', 'r', 'g', 'b', 'alpha', 'add', 'u', 'velocityX', 'velocityY'];
function mark(layer, tracks, p, m, i, frame, time, rate) {
  const u = m[i + 19];
  let t = tracks.get(p.i);
  if (!t || t.first + t.count !== frame || u < t.last) {
    t = { i: p.i, first: frame, count: 0, at: round(time - p.age / rate), life: round(p.life / rate), curves: channels.map(() => []) };
    tracks.set(p.i, t);
    layer.tracks.push(t);
  }
  t.last = u;
  t.count++;
  const sample = [m[i], m[i + 1], m[i + 2], m[i + 4], m[i + 5], m[i + 8], m[i + 9], Math.hypot(m[i + 8], m[i + 9]),
    m[i + 12], m[i + 13], m[i + 14], m[i + 15], m[i + 16], u, p.vx, p.vy];
  sample.forEach((v, k) => t.curves[k].push(round(v)));
  layer.shape = MARK_SHAPES[m[i + 3]];
  layer.soft = round(m[i + 7]);
  layer.param = round(m[i + 11]);
  layer.outline = round(m[i + 17]);
}

// strip() draws four triangles per span around its centre. Keep just the two edges at each cross-section.
function strip(frame, first) {
  const v = frame.verts, stride = RIBBON_FLOATS;
  const out = [v[first * stride + 11], v[first * stride + 3], v[first * stride + 6]];
  function pair(l, r) {
    out.push(v[l], v[l + 1], v[r], v[r + 1], v[l + 8], v[l + 9], v[l + 10]);
  }
  for (let n = first; n < frame.vertCount; n += 12) {
    const i = n * stride;
    if (n === first) pair(i, i + stride);
    pair(i + 7 * stride, i + 6 * stride);
  }
  return out.map(round);
}

function sample(plan, o) {
  const { def, theme, element, timeline, st, speed } = plan;
  const layers = [], tracks = [], samples = sampleTimes(timeline.frames, plan.stepped);
  let index = 0;
  // Resampled loops on stepped themes need a second, smooth play, just as in renderAt().
  function session(smooth) {
    const clock = { age: 0, stopAge: Infinity, parts: partClocks(st) };
    const specs = [], records = [], particles = [];
    let active;
    const wrapped = wrapForSheet(def, clock, records, {
      sprite(spec) { specs.push(spec); },
      particle(p) {
        // A culled mark doesn't advance markCount. The next particle simply replaces its slot.
        particles[active.markCount] = { i: p.i, age: p.age, life: p.life, vx: p.vx, vy: p.vy };
      },
      built(b) {
        const timings = records.filter(r => r.kind !== 'motion');
        let sprite = 0;
        b.uses.forEach((use, i) => {
          const { kind, name, when } = use, r = timings[i], original = b.layers[i];
          const spec = kind === 'sprites' ? specs[sprite++] : null;
          const part = name === undefined ? null : st.parts?.[name];
          const rate = (part?.speed ?? 1) * speed;
          const layer = layers[i] ??= {
            kind, name: name ?? null, at: round(r.at / speed), when, dur: Number.isFinite(r.dur) ? round(r.dur / speed) : timeline.length,
            loop: r.loop, blend: part?.blend ?? st.blend ?? 'mixed', ...(use.shape ? { shape: use.shape } : {}),
          };
          const disabled = part?.off || use.empty || (st.reduced && (use.flash || use.warp));
          let reason = reasons[kind];
          const look = part?.sprite ? { ...b.look, mark: part.sprite } : b.look;
          if (spec && (pictureOf(spec.sprite, look) || (spec.sheet && look.mark === undefined && look.pictures?.[spec.sheet]))) reason = 'Picture texture';
          if (use.warp) reason = use.fallbackShape ? 'Scene warp: fallback shape only' : 'Scene warp: no scene or visible fallback (transparent)';
          if (disabled || reason) {
            if (disabled) layer.disabled = true;
            else Object.assign(layer, { reason, sheet: `${plan.name}.layer-${i}.json`, screen: kind === 'post' && !use.warp });
            b.layers[i] = { draw() {} };
            return;
          }
          if (spec && !layer.tracks) {
            const g = spec.gravity ?? 0, [gx, gy] = typeof g === 'number' ? [0, -g] : g;
            Object.assign(layer, {
              sprite: spec.sprite, shape: markShape(spec.sprite, look), from: spec.from ?? { shape: 'point' },
              count: original.particles?.count ?? 0, ...(spec.rate === undefined ? {} : { rate: spec.rate }), emit: round(r.emit / speed),
              gravity: [gx * b.look.gravity + b.look.wind, gy * b.look.gravity + b.look.lift].map(round), drag: Math.max(0, spec.drag ?? 0),
              speed: rate, tracks: [],
            });
            tracks[i] = new Map();
          }
          if (!spec) layer.samples ??= [];
          b.layers[i] = { ...original, draw(run) {
            const f = active = run.frame, start = f.markCount, first = f.vertCount, before = f.items.length, lights = f.lights.length;
            original.draw(run);
            if (spec) {
              for (let n = start; n < f.markCount; n++) mark(layer, tracks[i], particles[n], f.marks, n * MARK_FLOATS, index, run.age / speed, rate);
            } else if (kind === 'light') {
              if (f.lights.length > lights) layer.samples.push([index, Object.fromEntries(Object.entries(f.lights[lights]).map(([k, v]) => [k, round(v)]))]);
            } else if (kind === 'text') {
              if (f.items.length > before) {
                const { text, family, weight, outline, pos, u, v, rgba } = f.items[before];
                Object.assign(layer, { text, family, weight, outline });
                layer.samples.push([index, [pos[0], pos[1], u[0], u[1], v[0], v[1], ...rgba].map(round)]);
              }
            } else if (f.vertCount > first) layer.samples.push([index, strip(f, first)]);
          } };
        });
      },
    });
    const vfx = createVfx({ effects: [wrapped], theme: smooth ? { ...theme, fps: 0 } : theme, element, unit: 1,
      seed: 7, yDown: true, lights: true, flashSafe: false, backdrop: o.backdrop, on: { warn(message) { if (message.includes('failed while playing')) throw new Error(message); } } });
    const handle = vfx.play(wrapped, smooth ? { ...plan.options, fps: 0 } : plan.options);
    if (!handle.alive) throw new Error(`Cannot play ${def.id}`);
    return t => {
      if (timeline.stopAt !== null && t >= timeline.stopAt && !Number.isFinite(clock.stopAge)) {
        vfx.setTime(timeline.stopAt);
        handle.stop();
        clock.stopAge = timeline.stopAt * speed;
      }
      vfx.setTime(t);
      clock.age = heldAge(t * speed, smooth ? 0 : artOf(theme, st).fps);
      vfx.frame(undefined, plan.cyclic);
    };
  }
  const real = session(false);
  let smooth;
  for (const s of samples) {
    (s.smooth ? (smooth ??= session(true)) : real)(s.raw);
    index++;
  }
  for (const layer of layers) if (layer.tracks) {
    for (const track of layer.tracks) {
      delete track.last;
      track.curves = track.curves.map(column);
    }
    layer.tracks.sort((a, b) => a.i - b.i || a.first - b.first);
  }
  return layers;
}

export function describePortable(def, options) {
  const o = { ...options, portable: true, lights: true };
  const plan = planSheet(def, o);
  const { timeline, speed, st } = plan;
  const data = {
    format: 'openvfx-portable', version: 1, effect: { id: def.id, timing: def.timing, duration: def.duration },
    look: { theme: plan.theme.id, element: plan.element?.id ?? null, backdrop: o.backdrop },
    play: { ...plan.play, scale: st.scale, speed }, ...(plan.style ? { style: plan.style } : {}),
    timeline: { fps: plan.fps, length: timeline.length, stopAt: timeline.stopAt, sections: timeline.sections,
      release: plan.cyclic ? (def.release ?? 0.3) / speed : null, periodic: plan.loop?.periodic ?? null,
      times: timeline.frames.map(f => f.t), starts: timeline.frames.map(f => f.start) },
    cell: plan.cell, pixelsPerUnit: plan.unit, pivot: plan.pivot,
    channels, layers: sample(plan, o), events: sheetTimelineEvents(plan, o),
  };
  return { data, plan };
}

/** Write the manifest only after every referenced layer sheet exists. Data-only effects never open a browser. */
export async function exportPortable(def, o, givenPage) {
  const { data, plan } = describePortable(def, o);
  let page = givenPage, close;
  try {
    for (const [layer, entry] of data.layers.entries()) {
      if (!entry.sheet) continue;
      if (!page) {
        const script = await bundle('tools/stage/bake-stage.ts', { only: [fileOfEffect(def.id)] });
        ({ page, close } = await openPage({ script, software: o.software }));
      }
      let margin = o.margin;
      for (let attempt = 0; ; attempt++) {
        try {
          await bakeOne(page, def, { ...o, portable: false, layer, lights: true, margin });
          break;
        } catch (error) {
          if (attempt >= 3 || !Number.isFinite(error.margin) || error.margin <= margin) throw error;
          margin = error.margin;
        }
      }
    }
    mkdirSync(o.out, { recursive: true });
    const file = join(o.out, `${plan.name}.portable.json`);
    writeFileSync(file, `${JSON.stringify(data)}\n`);
    return { file, data };
  } finally { await close?.(); }
}

export async function exportMany(ids, o) {
  for (const id of ids) {
    try {
      const { file, data } = await exportPortable(await loadDef(id), o);
      console.log(`${file}: ${data.layers.length} layers, ${data.layers.filter(l => l.sheet).length} baked`);
    } catch (e) {
      console.error(`${id}: ${e.message}`);
      process.exitCode = 1;
    }
  }
}
