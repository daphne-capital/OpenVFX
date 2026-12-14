// The owner's rule on named variants (CLAUDE.md, "every effect is fully customisable", point 4): every effect ships at
// least three ready-made restyles under `variants`, each built only from the play options, its own parameters and its
// named parts, each a look of its own that still behaves. Run inside behave() (tools/lib/behave.mjs), with its
// staging helpers, so a variant is played exactly as the other behaviour checks play the plain effect.
import { describeEffect } from '../../core/index.ts';

/** How many variants an effect declares at least (CLAUDE.md, point 4). */
export const VARIANTS = 3;

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const num = (x, fallback) => (typeof x === 'number' && Number.isFinite(x) ? x : fallback);

/**
 * variants-enough, variant-valid and variant-works. `h` holds behave.mjs's stage, seek, measure, span, digest, STEP,
 * the sample times, the looks (theme and element) the effect is checked in, whether it is cyclic and its warp count.
 */
export function variantChecks(def, h, add, numbers) {
  const variants = def.variants ?? {};
  const names = Object.keys(variants);
  numbers.variants = names;
  add('variants-enough', names.length >= VARIANTS, names.length >= VARIANTS
    ? `${names.length} variants: ${names.join(', ')}`
    : `${names.length} variant(s)${names.length > 0 ? ` (${names.join(', ')})` : ''}; an effect declares at least ${VARIANTS} ready-made restyles under \`variants\`, such as a recolour, a small quick one and a slow heavy one, each built from the play options, its parameters and its named parts`);
  valid(def, h, variants, add);
  works(def, h, variants, add, numbers);
  stacks(def, h, variants, add);
}

/**
 * variants-stack: every two of its variants, laid one over the other in either order (`variant: [a, b]`), build,
 * draw, stay finite and warn of nothing, so a game can combine any two.
 */
function stacks(def, h, variants, add) {
  const names = Object.keys(variants);
  const times = h.times.filter((_, i) => i % 4 === 0);
  const problems = [];
  let pairs = 0;
  for (const a of names) {
    for (const b of names) {
      if (a === b) continue;
      pairs += 1;
      const label = `[${a}, ${b}]`;
      try {
        const s = h.stage(def, { style: { variant: [a, b] } });
        let drew = 0;
        let bad = 0;
        for (const t of times) {
          const m = h.measure(h.seek(s, def, t));
          drew += m.marks + m.verts + m.items;
          bad += m.bad;
        }
        if (s.log.warnings.length > 0) problems.push(`${label} warns "${s.log.warnings[0]}"`);
        else if (bad > 0) problems.push(`${label} draws ${bad} numbers that are not finite or out of range`);
        else if (drew === 0) problems.push(`${label} draws nothing at ${times.length} moments`);
      } catch (error) {
        problems.push(`${label} throws: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }
  add('variants-stack', problems.length === 0, problems.length === 0
    ? (pairs > 0 ? `each of ${pairs} ordered pair(s) of its variants, laid one over the other, builds, draws and warns of nothing` : 'fewer than two variants: nothing to stack')
    : `${problems.slice(0, 5).join('; ')}${problems.length > 5 ? ` (and ${problems.length - 5} more)` : ''}. Any two variants must combine: keep each within what the effect can draw with the other`);
}

/**
 * variant-valid: every parameter a variant sets is the effect's own and inside its range, every part it names is one
 * of the effect's named parts, and every sound it replaces is one the effect makes. defineEffect already checks the
 * variant names, their `about`, how many there are and that no variant names another.
 */
function valid(def, h, variants, add) {
  const parts = new Set();
  const sounds = new Set();
  // In every look, with and without reduced motion, at the default parameters and at each variant's own: a part or a
  // sound that only some of them have is still the effect's.
  for (const look of h.looks) {
    for (const reduced of [false, true]) {
      for (const params of [undefined, ...Object.values(variants).map((v) => v.params)]) {
        let summary;
        try {
          summary = describeEffect(def, look.theme, { element: look.element, reduced, params });
        } catch {
          continue;
        }
        for (const p of summary.parts) parts.add(p);
        for (const s of summary.sounds) sounds.add(s.name);
      }
    }
  }
  const problems = [];
  for (const [name, v] of Object.entries(variants)) {
    for (const [k, value] of Object.entries(v.params ?? {})) {
      const spec = def.params[k];
      if (!spec) problems.push(`${name}: params.${k} is not one of its parameters (${Object.keys(def.params).join(', ') || 'none'})`);
      else if (!(value >= spec.min && value <= spec.max)) problems.push(`${name}: params.${k} is ${value}, outside its range ${spec.min} to ${spec.max}`);
    }
    for (const k of Object.keys(v.parts ?? {})) if (!parts.has(k)) problems.push(`${name}: parts.${k} is not one of its named parts (${[...parts].join(', ') || 'none'})`);
    for (const k of Object.keys(v.sounds ?? {})) if (!sounds.has(k)) problems.push(`${name}: sounds.${k} is not a sound it makes (${[...sounds].join(', ') || 'none'})`);
  }
  const count = Object.keys(variants).length;
  add('variant-valid', problems.length === 0, problems.length === 0
    ? (count > 0 ? `the parameters, parts and sounds ${count} variant(s) name are the effect's own, within range` : 'no variants')
    : `${problems.slice(0, 6).join('; ')}. A variant can only use the play options, the effect's own parameters within their ranges, its named parts and the sounds it makes`);
}

/**
 * variant-works: each variant, played, differs from the plain effect by the measure param-works uses (the frames at
 * the sample moments, or its sounds, feel and signals), differs from every other variant, draws the same twice, seeks
 * as it steps, ends empty, and stays within its reach: the declared reach (extentMax, or extent) times what its own
 * scale, stretch and intensity do, with the same 1.3 allowance as in-bounds.
 */
function works(def, h, variants, add, numbers) {
  const names = Object.keys(variants);
  if (names.length === 0) {
    add('variant-works', true, 'no variants');
    return;
  }
  const scenes = h.warps > 0 ? [false, true] : [false];
  const signature = (style) => {
    const parts = [];
    // A variant that only tunes a warp shows in the frame only when the scene image is handed over.
    for (const scene of scenes) {
      const s = h.stage(def, { style, scene });
      for (const t of h.times) parts.push(h.digest(h.seek(s, def, t)));
      parts.push(JSON.stringify([s.log.sounds, s.log.feel, s.log.signals]));
    }
    return parts.join('|');
  };
  const plain = signature({});
  const seen = new Map();
  const problems = [];
  const reaches = {};
  for (const name of names) {
    const v = variants[name];
    const style = { variant: name };
    const sig = signature(style);
    if (sig === plain) problems.push(`${name} draws the same as the plain effect, in the frames at ${h.times.length} moments and in its sounds, feel and signals`);
    else if (seen.has(sig)) problems.push(`${name} draws the same as ${seen.get(sig)}: two variants that draw the same thing are one`);
    else seen.set(sig, name);
    if (signature(style) !== sig) problems.push(`${name}: two plays of it differ`);

    // Its own reach and run time, from what the variant asks for, held as the core holds them.
    const scale = Math.max(0, num(v.scale, 1));
    const sx = Array.isArray(v.stretch) ? clamp(num(v.stretch[0], 1), 0.1, 10) : 1;
    const sy = Array.isArray(v.stretch) ? clamp(num(v.stretch[1], 1), 0.1, 10) : 1;
    const intensity = clamp(num(v.intensity, 1), 0.25, 3);
    const speed = clamp(num(v.speed, 1), 0.1, 10);
    const delay = clamp(num(v.delay, 0), 0, 60);
    const center = def.center ?? [0, 0];
    const placed = [center[0] * scale * sx, center[1] * scale * sy * (v.mirror === true ? -1 : 1)];
    // A turning effect carries its centre round the origin: measured from the origin, with the centre's distance added.
    const turns = num(v.spin, 0) !== 0;
    const from = turns ? [0, 0] : placed;
    const base = def.extentMax ?? def.extent;
    const limit = base * scale * Math.max(sx, sy) * Math.max(1, intensity) * 1.3 + (turns ? Math.hypot(...placed) : 0);
    const { stopAt } = h.span(def);
    const end = delay + (h.cyclic ? stopAt + (def.release ?? 0.3) / speed : def.duration / speed);

    // Step it through to just past its end in neon: its reach, whether it ends, and three moments to jump to.
    const want = [0.25, 0.5, 0.9].map((f) => Math.max(1, Math.round((end * f) / h.STEP)));
    const marks = [];
    let reach = 0;
    let stopTime = Infinity;
    const run = h.stage(def, { style });
    for (let i = 1; run.vfx.time < end + 0.2 - 1e-9; i += 1) {
      run.vfx.update(h.STEP);
      if (h.cyclic && stopTime === Infinity && run.vfx.time >= stopAt) {
        run.handle.stop();
        stopTime = run.vfx.time;
      }
      const frame = run.vfx.frame();
      if (run.vfx.time <= end) reach = Math.max(reach, h.measure(frame, from).reach);
      if (want.includes(i)) marks.push({ t: run.vfx.time, d: h.digest(frame) });
    }
    if (!(run.vfx.active === 0 && !run.handle.alive)) problems.push(`${name}: still playing 0.2s after its end at ${end.toFixed(2)}s`);
    const off = marks.filter((m) => {
      const j = h.stage(def, { style });
      if (m.t >= stopTime) {
        j.vfx.setTime(stopTime);
        j.handle.stop();
      }
      j.vfx.setTime(m.t);
      return h.digest(j.vfx.frame()) !== m.d;
    });
    if (off.length > 0) problems.push(`${name}: jumping to ${off.map((m) => `${m.t.toFixed(2)}s`).join(', ')} differs from stepping there`);

    // The other looks (no element) and a second seed, for the reach only.
    for (const o of [...h.looks.filter((l) => l.element === null && l.theme.id !== 'neon').map((l) => ({ theme: l.theme })), { seed: 2 }]) {
      const s = h.stage(def, { ...o, style });
      let stopped = !h.cyclic;
      while (s.vfx.time < end - 1e-9) {
        s.vfx.update(h.STEP);
        if (!stopped && s.vfx.time >= stopAt) {
          s.handle.stop();
          stopped = true;
        }
        reach = Math.max(reach, h.measure(s.vfx.frame(), from).reach);
        if (s.vfx.active === 0) break;
      }
    }
    reaches[name] = Number(reach.toFixed(3));
    if (!(reach <= limit)) {
      const by = [`${def.extentMax === undefined ? 'extent' : 'extentMax'} ${base}`, `scale ${scale}`, `stretch ${Math.max(sx, sy)}`, ...(intensity > 1 ? [`intensity ${intensity}`] : []), '1.3'];
      problems.push(`${name}: furthest point ${reach.toFixed(2)} is past its own reach, ${by.join(' x ')}${turns ? ' plus its turning centre' : ''} = ${limit.toFixed(2)}`);
    }
  }
  numbers.variantReach = reaches;
  add('variant-works', problems.length === 0, problems.length === 0
    ? `${names.length} variant(s) each draw differently from the plain effect and from each other, the same twice, seek as they step, end empty and stay within their own reach (the declared reach x their scale, stretch and intensity x 1.3)`
    : problems.slice(0, 6).join('; '));
}
