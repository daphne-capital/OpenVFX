// Gate checks for two ways a game gets more out of one effect without writing a style for it (core/options.ts): a
// take by number (Styling.vary), which moves every declared parameter to a point picked by a seed, and a combo
// (VfxOptions.combos), which plays the effect with others, at once or in turn, under one shared style. Both are
// applied by the core; what an effect can get wrong is to break, leave its bounds or stop drawing at some mix of its
// own parameters, or to draw something a shared style does not reach. Measured on frame data in Node.
import { createHash } from 'node:crypto';
import { createVfx, defineEffect } from '../../core/index.ts';
import { THEMES } from '../../themes/index.ts';
import { RECOLOURS } from './custom.mjs';
import { TAKES } from './wide.mjs';

const MARK = 20;
const VERT = 12;

// The takes vary-holds plays live in wide.mjs, which forces-kept also plays them from: custom.mjs imports wide.mjs,
// and this file imports custom.mjs, so they cannot live here without a cycle.
export { TAKES };

/** Where in its run (a share of it) frames are compared, as in seek-equals-step. */
const MOMENTS = [0.1, 0.25, 0.5, 0.75, 0.97];

const neon = () => THEMES.find((th) => th.id === 'neon') ?? THEMES[0];
const fault = (error) => (error instanceof Error ? error.message : String(error));
/** Everything a frame's measure says was drawn; also read by mix-holds (tools/lib/mixes.mjs). */
export const drawnIn = (m) => m.energy + m.ribbon + m.shapes + m.posts + m.text;

/**
 * Play one take frame by frame at 60 a second through the standard run, then 0.2 s more: what it warned, whether
 * every frame was finite and how far it reached, whether it drew, where it was at the compared moments, and whether
 * it had ended.
 */
function playTake(def, h, style) {
  const s = h.stage(def, { style });
  const { stopAt, total } = h.span(def);
  const want = new Set(MOMENTS.map((f) => Math.round((total * f) / h.STEP)));
  const out = { at: [], stopTime: Infinity, bad: 0, reach: 0, drew: 0, warnings: s.log.warnings, empty: false };
  for (let i = 1; s.vfx.time < total - h.STEP; i += 1) {
    s.vfx.update(h.STEP);
    if (out.stopTime === Infinity && Number.isFinite(stopAt) && s.vfx.time >= stopAt) {
      s.handle.stop();
      out.stopTime = s.vfx.time;
    }
    const frame = s.vfx.frame();
    const m = h.measure(frame, def.center);
    out.bad += m.bad;
    out.reach = Math.max(out.reach, m.reach);
    out.drew += drawnIn(m);
    if (want.has(i)) out.at.push({ t: s.vfx.time, d: h.digest(frame) });
  }
  while (s.vfx.time < total + 0.2) s.vfx.update(h.STEP);
  out.empty = s.vfx.active === 0;
  return out;
}

/** A fresh play of the take jumped straight to `t`, stopped on the way where the stepped run was. */
function jumpTo(def, h, style, t, stopTime) {
  const s = h.stage(def, { style });
  if (t >= stopTime) {
    s.vfx.setTime(stopTime);
    s.handle.stop();
  }
  s.vfx.setTime(t);
  return h.digest(s.vfx.frame());
}

/**
 * vary-holds: takes by number (Styling.vary) of four seeds at amounts 0.5 and 1 each build with no warning, stay
 * finite and within its bounds (its extentMax, or extent, x 1.3: a take keeps every parameter inside its range), draw
 * something, end empty, jump to a moment as they step to it, and draw the same frames when played again; and more
 * than half of them draw something different from the plain play.
 */
export function varyHolds(def, h, add) {
  const limit = (def.extentMax ?? def.extent) * 1.3;
  const plain = playTake(def, h, {});
  const problems = [];
  let differ = 0;
  let takes = 0;
  let reach = 0;
  for (const amount of TAKES.amounts) {
    TAKES.seeds.forEach((seed, k) => {
      const style = { vary: { seed, amount } };
      const name = `take ${seed} at ${amount}`;
      takes += 1;
      let run;
      try {
        run = playTake(def, h, style);
      } catch (error) {
        problems.push(`${name} throws: ${fault(error)}`);
        return;
      }
      reach = Math.max(reach, run.reach);
      if (run.warnings.length > 0) problems.push(`${name} warns: ${run.warnings[0]}`);
      if (run.bad > 0) problems.push(`${name} draws ${run.bad} number(s) that are not finite or out of range`);
      if (!(run.reach <= limit)) problems.push(`${name} reaches ${run.reach.toFixed(2)}, past ${def.extentMax === undefined ? `extent ${def.extent}` : `extentMax ${def.extentMax}`} x 1.3 = ${limit.toFixed(2)}`);
      if (!(run.drew > 0)) problems.push(`${name} draws nothing`);
      if (!run.empty) problems.push(`${name} is still playing 0.2s after its end`);
      const jumps = run.at.filter((m) => jumpTo(def, h, style, m.t, run.stopTime) !== m.d);
      if (jumps.length > 0) problems.push(`${name}: jumping to ${jumps.map((m) => `${m.t.toFixed(2)}s`).join(', ')} differs from stepping there`);
      // Played again from the start: a take is a number a game can store, so it must always draw the same.
      if (k === 0) {
        const again = playTake(def, h, style);
        const moved = run.at.filter((m, i) => again.at[i]?.d !== m.d);
        if (moved.length > 0) problems.push(`${name} played twice draws other frames at ${moved.map((m) => `${m.t.toFixed(2)}s`).join(', ')}`);
      }
      if (run.at.some((m, i) => plain.at[i]?.d !== m.d)) differ += 1;
    });
  }
  if (!(differ * 2 > takes)) problems.push(`only ${differ} of ${takes} takes draw anything different from the plain play at ${MOMENTS.length} moments (needs more than half): its parameters hardly change what it draws, or the take does not reach them`);
  const which = `${takes} takes (seeds ${TAKES.seeds.join(', ')} at amounts ${TAKES.amounts.join(' and ')})`;
  add('vary-holds', problems.length === 0, problems.length === 0
    ? `${which} build without a warning, stay finite and within ${reach.toFixed(2)} of a limit of ${limit.toFixed(2)}, draw, end empty, jump as they step and play the same twice; ${differ} of ${takes} draw differently from the plain play`
    : `of ${which}: ${problems.slice(0, 5).join('; ')}${problems.length > 5 ? `; and ${problems.length - 5} more` : ''}`);
}

/** The effect a combo plays with the one being checked: one still dot for half a second, far to the side of it. */
const PARTNER = defineEffect({
  id: 'aura.gate-partner', title: 'Gate partner', category: 'aura', use: 'A still dot the gate plays in a combo with the effect it checks.',
  find: { en: ['gate', 'combo', 'partner'], zh: ['检查', '组合'] }, events: ['hit.light'], timing: 'once', duration: 0.5, extent: 1,
  params: {},
  build(fx) {
    fx.sprites({ name: 'dot', sprite: 'disc', count: 1, life: 0.5, size: 0.2, color: 'primary', alphaOver: 1, speed: 0 });
  },
});
/** Where the partner plays, in game units; everything nearer than SPLIT is the checked effect's (at most 40 units x 1.5). */
const AWAY = 1000;
const SPLIT = 500;
/** The style the combos share. */
const SHARED = { colors: RECOLOURS[0], scale: 1.5 };

/** A fingerprint of what a frame draws nearer than SPLIT to the origin: the checked effect's part of a combo. */
function nearDigest(frame) {
  const hash = createHash('sha1');
  const m = frame.marks;
  for (let i = 0; i < frame.markCount; i += 1) {
    if (Math.abs(m[i * MARK]) < SPLIT) hash.update(Buffer.from(m.buffer, m.byteOffset + i * MARK * 4, MARK * 4));
  }
  const v = frame.verts;
  for (let i = 0; i < frame.vertCount; i += 1) {
    if (Math.abs(v[i * VERT]) < SPLIT) hash.update(Buffer.from(v.buffer, v.byteOffset + i * VERT * 4, VERT * 4));
  }
  for (const item of frame.items) {
    if (item.kind === 'shape' && (item.screen || Math.abs(item.pos[0]) < SPLIT)) {
      hash.update(`s:${item.def.name}:${item.screen}:${item.add}:${item.aspect}`);
      hash.update(Buffer.from(Float32Array.from([...item.pos, ...item.u, ...item.v, ...item.t, ...item.p, ...item.c]).buffer));
    } else if (item.kind === 'mesh' && Math.abs(item.instances[3]) < SPLIT) {
      hash.update(`mesh:${item.geometry}:${item.colors}:${item.add}:${item.alpha}:${item.erode}:${item.rim}:${item.age}:${item.seed}`);
      hash.update(Buffer.from(item.instances.buffer));
    } else if (item.kind === 'text' && Math.abs(item.pos[0]) < SPLIT) {
      hash.update(`t:${item.text}:${item.family}:${item.weight}:${item.outline}`);
      hash.update(Buffer.from(Float32Array.from([...item.pos, ...item.u, ...item.v, ...item.rgba]).buffer));
    }
  }
  return hash.digest('hex');
}

/** Whether a frame draws the partner. */
function partnerIn(frame) {
  for (let i = 0; i < frame.markCount; i += 1) if (frame.marks[i * MARK] > SPLIT && frame.marks[i * MARK + 15] > 0.003) return true;
  return false;
}

/**
 * A player set up as the gate's stage (tools/lib/behave.mjs) with the partner and three combos of the checked effect:
 * with the partner at once and in turn, and in turn with itself as its own next step, which the core refuses.
 */
function comboPlayer(def, hold) {
  const warnings = [];
  const steps = [{ effect: def.id, seed: 1, text: '+25', hold }, { effect: PARTNER.id, x: AWAY, seed: 1 }];
  const vfx = createVfx({
    theme: neon(), element: null, effects: [def, PARTNER], seed: 7, unit: 1, yDown: false, density: 1, reducedMotion: false,
    flashSafe: true, backdrop: 'dark', sceneImage: false, lights: false, on: { warn: (m) => warnings.push(m) },
    combos: {
      'gate-combo.together': { steps, style: SHARED }, 'gate-combo.chain': { chain: true, steps, style: SHARED },
      'gate-combo.loop': { chain: true, steps: [steps[0], { effect: 'gate-combo.loop' }], style: SHARED },
    },
  });
  return { vfx, warnings };
}

/**
 * combo-holds: in a combo with one other effect (a still dot far to its side), played together and as a chain,
 * under a shared recolour and scale: it draws exactly what a play given that style draws, the other effect is drawn
 * too, the combo ends by itself and calls its onEnd once, and stop() and kill() on the combo's one handle end it,
 * with nothing in the chain starting after. A chain that names itself as its next step plays the effect once, warns
 * that it plays itself, and ends. A looping effect is played with `hold` at the standard run's stop.
 */
export function comboHolds(def, h, add) {
  const { stopAt, total } = h.span(def);
  const hold = Number.isFinite(stopAt) ? stopAt : undefined;
  const want = new Set(MOMENTS.map((f) => Math.round((total * f) / h.STEP)));
  const end = total + 0.5 + 0.5;
  const problems = [];
  try {
    // What a play given the shared style draws, in the same kind of player.
    const ref = comboPlayer(def, hold);
    ref.vfx.play(def.id, { ...SHARED, x: 0, y: 0, seed: 1, text: '+25', hold });
    const plain = new Map();
    for (let i = 1; ref.vfx.time < total - h.STEP; i += 1) {
      ref.vfx.update(h.STEP);
      if (want.has(i)) plain.set(i, nearDigest(ref.vfx.frame()));
    }
    for (const mode of ['together', 'chain']) {
      const { vfx, warnings } = comboPlayer(def, hold);
      let ended = 0;
      const handle = vfx.play(`gate-combo.${mode}`, { onEnd: () => { ended += 1; } });
      const differs = [];
      let partner = false;
      for (let i = 1; vfx.time < end; i += 1) {
        vfx.update(h.STEP);
        const frame = vfx.frame();
        if (plain.has(i) && nearDigest(frame) !== plain.get(i)) differs.push(vfx.time);
        partner ||= partnerIn(frame);
      }
      if (warnings.length > 0) problems.push(`${mode}, it warns: ${warnings[0]}`);
      if (differs.length > 0) problems.push(`${mode}, under the combo's shared style (colors ${SHARED.colors}, scale ${SHARED.scale}) it draws other frames than a play given that style, at ${differs.map((t) => `${t.toFixed(2)}s`).join(', ')}`);
      if (!partner) problems.push(`${mode}, the other effect of the combo is never drawn`);
      if (handle.alive || vfx.active !== 0 || ended !== 1) problems.push(`${mode}, the combo ${handle.alive || vfx.active !== 0 ? `is still playing ${(end - total).toFixed(1)}s after its run` : `called its onEnd ${ended} times, not once`}`);
    }
    // A chain that would play itself again: the core refuses that step, so the effect plays once and the chain ends.
    {
      const { vfx, warnings } = comboPlayer(def, hold);
      let ended = 0;
      const handle = vfx.play('gate-combo.loop', { onEnd: () => { ended += 1; } });
      let plays = 0;
      let was = false;
      while (vfx.time < end + total) {
        vfx.update(h.STEP);
        const now = vfx.active > 0;
        if (now && !was) plays += 1;
        was = now;
      }
      const refused = warnings.length === 1 && warnings[0] === 'OpenVFX: combo "gate-combo.loop" plays itself. Not played.';
      if (plays !== 1 || handle.alive || vfx.active !== 0 || !refused) problems.push(`a chain that names itself as its next step ${!refused ? `warns ${warnings.length === 0 ? 'nothing' : JSON.stringify(warnings.slice(0, 2))}, not that it plays itself` : plays !== 1 ? `plays it ${plays} times` : 'is still playing at the end'}`);
      if (ended > 1) problems.push(`a chain that names itself calls its onEnd ${ended} times`);
    }
    // One handle ends it all: killed while it plays, and stopped while the chain's first step plays.
    const cut = 0.3 * (hold ?? total);
    for (const [how, mode] of [['kill', 'together'], ['stop', 'chain']]) {
      const { vfx } = comboPlayer(def, hold);
      const handle = vfx.play(`gate-combo.${mode}`);
      while (vfx.time < cut) vfx.update(h.STEP);
      handle[how]();
      let partner = false;
      while (vfx.time < cut + (how === 'kill' ? h.STEP : end)) {
        vfx.update(h.STEP);
        if (mode === 'chain') partner ||= partnerIn(vfx.frame());
      }
      if (handle.alive || vfx.active !== 0) problems.push(`${how}() on the ${mode} combo's handle at ${cut.toFixed(2)}s leaves ${vfx.active} effect(s) playing ${how === 'kill' ? 'a step later' : `${end.toFixed(1)}s later`}`);
      if (partner) problems.push(`after ${how}() on the chain at ${cut.toFixed(2)}s, its next step still starts`);
    }
  } catch (error) {
    problems.push(`it throws in a combo: ${fault(error)}`);
  }
  add('combo-holds', problems.length === 0, problems.length === 0
    ? `in a combo with another effect, together and as a chain, under a shared recolour and scale 1.5: it draws what a play given that style draws at ${want.size} moments, the other is drawn too, each ends by itself with one onEnd, and kill() and stop() on its handle end it; in a chain that names itself next it plays once and the core refuses the rest`
    : problems.slice(0, 5).join('; '));
}
