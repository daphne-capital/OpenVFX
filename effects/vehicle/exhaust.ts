import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'rate' | 'darkness' | 'size' | 'push' | 'rise' | 'rev' | 'wisps' | 'cinders';

// One-second loop: a whole number of drawings in every stepped theme (15 in toon, 12 in pixel).
const PERIOD = 1;
// Seconds the stream takes to thin out after stop().
const RELEASE = 0.6;

/** Shared builder for full and reduced-motion exhaust smoke. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const S = fx.p.size;
  const push = fx.p.push * (calm ? 0.65 : 1);
  const rise = fx.p.rise * (calm ? 0.65 : 1);
  const dark = fx.p.darkness;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  // Soft themes feather the outer rim of smoke marks; enlarge them so soft and flat themes share visual weight.
  const puffScale = S * (1 + 0.62 * fx.look.edge) / Math.pow(fx.look.chunk, 0.45);
  // Crisp shrinking close in flat themes avoids grey ghosts (toon) and checker dithering (pixel).
  const puffClose = flat
    ? { size: keys([0, 1], [0.42, 0]) }
    : { size: keys([0, 1], [0.55, 0.25], [0.85, 0]), alpha: keys([0, 1], [0.55, 0]) };
  const sparkClose = flat
    ? { size: keys([0, 1], [0.3, 0]) }
    : { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 0]) };

  // Shade the applied colours as soot accumulates, including when a part has its own palette.
  const soot = (p: Particle): void => {
    const shade = 1 - dark * (0.2 + 0.55 * ease.in(p.u));
    p.rgb[0] *= shade;
    p.rgb[1] *= shade;
    p.rgb[2] *= shade;
  };
  const puffColor: readonly Role[] = dark < 0.25
    ? ['core', 'primary', 'primary', 'secondary']
    : dark < 0.72
      ? ['primary', 'primary', 'secondary', 'secondary']
      : ['primary', 'secondary', 'secondary'];
  const revColor: readonly Role[] = dark < 0.3
    ? ['primary', 'secondary', 'secondary']
    : ['secondary', 'secondary', 'primary'];
  const wispColor: readonly Role[] = ['accent', 'accent', 'secondary'];

  // Subtle tailpipe heat glow on soft themes, pulsing twice per second with the engine beat.
  if (soft) {
    fx.shape(glow, {
      name: 'nozzle', dur: 0.5, pos: [0.06, 0], size: [0.45 * S, 0.38 * S],
      color: 'accent', color2: 'core', glow: 0.85,
      alpha: calm ? 0.32 : keys([0, 0.22], [0.14, 0.7], [0.55, 0.2], [1, 0.22]),
      p: { radius: 0.92, power: 1.55 },
      close: { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.35, 0]) },
    });
  }

  // Rhythmic exhaust puff ring leaving the tailpipe mouth along +x, seen side-on as a tall oval.
  if (!calm) {
    const ringPos = (u: number): readonly [number, number] => [
      (0.06 + 0.68 * push * ease.outCubic(Math.min(1, u / 0.72))) * Math.min(1.25, 0.75 + 0.25 * S),
      0.06 * rise * (u * u),
    ];
    if (flat) {
      fx.shape(solidRing, {
        name: 'nozzle', dur: 0.5, pos: ringPos,
        size: [0.22 * S, 0.44 * S], color: 'accent', color2: 'core', glow: 0,
        p: {
          radius: (u) => 0.18 + 0.7 * ease.outCubic(Math.min(1, u / 0.68)),
          width: keys([0, 0.28], [0.18, 0.24], [0.64, 0], [1, 0]),
        },
        close: { size: keys([0, 1], [0.3, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'nozzle', dur: 0.5, pos: ringPos,
        size: [0.24 * S, 0.46 * S], color: 'accent', color2: 'core', glow: 0.78,
        alpha: keys([0, 0.15], [0.1, 0.85], [0.68, 0], [1, 0]),
        p: {
          radius: (u) => 0.16 + 0.62 * ease.outCubic(Math.min(1, u / 0.68)),
          width: keys([0, 0.22], [0.2, 0.16], [0.68, 0.04], [1, 0.04]),
          bloom: 0.6,
        },
        close: { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.35, 0]) },
      });
    }
  }
  fx.light({
    name: 'nozzle', dur: 0.5, pos: [0.06, 0], color: 'accent',
    intensity: calm ? 0.4 : keys([0, 0.32], [0.14, 0.85], [0.6, 0.32], [1, 0.32]),
    radius: 1.8 * S,
    close: { alpha: keys([0, 1], [0.4, 0]) },
  });

  // ---- Steady idle puffs: pop out along +x, swell quickly, slow down and curl upward via buoyancy.
  // Longest life is 1 s (divides the 1 s period cleanly); puffs finish shrinking by u = 0.88 (~0.7-0.88 s).
  const puffSizeOver = flat
    ? keys([0, 0.44], [0.14, 0.92], [0.48, 1.2], [0.74, 0.84], [0.9, 0], [1, 0])
    : keys([0, 0.44], [0.16, 0.98], [0.55, 1.42], [0.86, 1.52], [1, 1.0]);
  const puffAlphaOver = flat ? 1 : keys([0, 0.25], [0.08, 1], [0.52, 0.9], [0.88, 0], [1, 0]);
  const puffBaseSize = (0.25 + 0.05 * (1 - dark)) * puffScale * (calm ? 1.18 : 1);
  fx.sprites({
    name: 'puffs', sprite: 'puff',
    rate: fx.p.rate * (calm ? 0.65 : 1) * k,
    life: [0.72, PERIOD],
    from: { shape: 'disc', r: 0.06 * S, at: [0.04, 0] },
    dir: 0.05, spread: 0.28,
    speed: [3.9 * push, 5.4 * push],
    drag: 1.85,
    gravity: -rise,
    size: [puffBaseSize, puffBaseSize * 1.38],
    sizeOver: puffSizeOver,
    rot: [0, 6.28],
    spin: calm ? [-0.25, 0.25] : [-1.2, 1.2],
    wobble: { amp: calm ? 0.03 : 0.07, freq: 2.2 },
    color: puffColor, each: soot,
    alpha: flat ? 1 : 0.86 + 0.12 * dark,
    alphaOver: puffAlphaOver,
    glow: flat ? 0 : 0.42 * (1 - 0.5 * dark),
    close: puffClose,
  });

  // ---- Heavier periodic rev puffs: thicker, darker chugs riding lower and punching slightly farther along +x.
  if (fx.p.rev > 0) {
    const revBaseSize = (0.27 + 0.1 * dark) * puffScale * (calm ? 1.12 : 1);
    const revSizeOver = flat
      ? keys([0, 0.48], [0.16, 0.98], [0.52, 1.24], [0.78, 0.86], [0.94, 0], [1, 0])
      : keys([0, 0.46], [0.18, 1.08], [0.58, 1.48], [0.9, 1.58], [1, 1.1]);
    const revAlphaOver = flat ? 1 : keys([0, 0.25], [0.08, 1], [0.55, 0.9], [0.92, 0], [1, 0]);
    fx.sprites({
      name: 'revPuffs', sprite: 'puff',
      rate: fx.p.rev * (calm ? 0.5 : 1) * k,
      life: [0.8, PERIOD],
      from: { shape: 'disc', r: 0.07 * S, at: [0.05, -0.02] },
      dir: -0.06, spread: 0.2,
      speed: [4.5 * push, 6.0 * push],
      drag: 1.8,
      gravity: -rise * 0.65,
      size: [revBaseSize, revBaseSize * 1.28],
      sizeOver: revSizeOver,
      rot: [0, 6.28],
      spin: calm ? [-0.2, 0.2] : [-0.9, 0.9],
      wobble: { amp: calm ? 0.025 : 0.06, freq: 1.7 },
      color: revColor, each: soot,
      alpha: flat ? 1 : 0.9 + 0.1 * dark,
      alphaOver: revAlphaOver,
      glow: flat ? 0 : 0.28 * (1 - 0.55 * dark),
      close: puffClose,
    });
  }

  // ---- Lighter upper exhaust vapor / wisps peeling off the top and curling higher above the heavy smoke.
  if (fx.p.wisps > 0) {
    const wispSize = (0.18 + 0.04 * (1 - dark)) * puffScale * (calm ? 1.12 : 1);
    const wispSizeOver = flat
      ? keys([0, 0.4], [0.16, 0.88], [0.5, 1.14], [0.76, 0.72], [0.92, 0], [1, 0])
      : keys([0, 0.38], [0.18, 0.98], [0.55, 1.35], [0.88, 1.45], [1, 0.9]);
    const wispAlphaOver = flat ? 1 : keys([0, 0.08], [0.1, 0.94], [0.54, 0.82], [0.9, 0], [1, 0]);
    fx.sprites({
      name: 'wisps', sprite: 'puff',
      rate: fx.p.wisps * (calm ? 0.55 : 1) * k,
      life: [0.68, PERIOD],
      from: { shape: 'disc', r: 0.05 * S, at: [0.08, 0.06] },
      dir: 0.22, spread: 0.36,
      speed: [3.2 * push, 4.7 * push],
      drag: 1.85,
      gravity: -rise * 1.38,
      size: [wispSize, wispSize * 1.34],
      sizeOver: wispSizeOver,
      rot: [0, 6.28],
      spin: calm ? [-0.3, 0.3] : [-1.5, 1.5],
      wobble: { amp: calm ? 0.04 : 0.09, freq: 2.6 },
      color: wispColor,
      alpha: flat ? 1 : 0.84 + 0.12 * (1 - dark),
      alphaOver: wispAlphaOver,
      glow: flat ? 0 : 0.58,
      close: puffClose,
    });
  }

  // ---- Hot soot flecks / cinders popping from the tailpipe and arcing downward beneath the rising plume.
  if (fx.p.cinders > 0 && !calm) {
    fx.sprites({
      name: 'cinders', sprite: 'spark',
      rate: fx.p.cinders * k,
      life: [0.28, 0.5],
      from: { shape: 'disc', r: 0.05 * S, at: [0.04, -0.02] },
      dir: -0.18, spread: 0.52,
      speed: [3.6 * push, 5.5 * push],
      drag: 1.55,
      gravity: 4.5,
      size: [0.065 * Math.max(0.85, S * 0.85), 0.1 * Math.max(0.85, S * 0.85)],
      aspect: [1.8, 2.7],
      sizeOver: flat ? keys([0, 0.95], [0.6, 0.84], [0.85, 0], [1, 0]) : ramp(1, 0.28),
      alphaOver: flat ? 1 : fade(0.05, 0.4),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 0.92,
      close: sparkClose,
    });
  }

  // ---- On stop: a small final sputter puff drifting slowly out of the pipe as the engine dies down.
  fx.sprites({
    name: 'puffs', when: 'stop', sprite: 'puff',
    count: Math.max(2, Math.round(fx.p.rate * 0.35 * k)),
    emit: 0.14,
    life: [0.26, 0.38],
    from: { shape: 'disc', r: 0.05 * S, at: [0.04, 0] },
    dir: 0.12, spread: 0.35,
    speed: [1.8 * push, 3.0 * push],
    drag: 2.2,
    gravity: -rise * 0.7,
    size: [puffBaseSize * 0.78, puffBaseSize * 1.05],
    sizeOver: flat
      ? keys([0, 0.45], [0.3, 0.95], [0.75, 0.55], [1, 0])
      : keys([0, 0.4], [0.35, 1.05], [1, 1.15]),
    rot: [0, 6.28],
    color: puffColor, each: soot,
    alpha: flat ? 1 : 0.75,
    alphaOver: flat ? 1 : fade(0.08, 0.55),
    glow: flat ? 0 : 0.25,
  });

  // Low looping mechanical hum while the engine idles, plus a soft final sputter pop on stop.
  fx.sound('portal', { loop: true, pitch: 0.45, volume: 0.36 });
  fx.sound('pop', { when: 'stop', pitch: 0.62, volume: 0.35 });
}

export default defineEffect({
  id: 'vehicle.exhaust',
  title: 'Exhaust smoke',
  category: 'vehicle',
  use: 'Smoke chugging from a running engine tailpipe on a car, motorbike or truck at idle; place at the pipe mouth and turn along +x.',
  find: {
    en: ['exhaust', 'exhaust smoke', 'tailpipe', 'engine smoke', 'car exhaust', 'muffler', 'idle puffs', 'diesel', 'fumes', 'chug'],
    zh: ['尾气', '排气管', '汽车尾气', '发动机烟雾', '引擎排气', '黑烟', '怠速'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 1.8,
  center: [1.1, 0.42],
  extentMax: 4.0,
  elemental: true,
  params: {
    rate: { default: 7, min: 3, max: 18, about: 'Steady exhaust puffs popped out of the tailpipe per second: 3 is a slow idle, 18 a fast rev.' },
    darkness: { default: 0.45, min: 0, max: 1, about: 'How dark and sooty the exhaust is: 0 is pale clean vapor, 1 is thick dark diesel smoke.' },
    size: { default: 1, min: 0.55, max: 1.8, about: 'Scale of the smoke puffs and tailpipe ring: 0.55 for a scooter, 1.8 for a heavy truck.' },
    push: { default: 1, min: 0.5, max: 1.8, about: 'How strongly the engine blows puffs out along +x before they slow and rise.' },
    rise: { default: 3.0, min: 1.0, max: 5.5, about: 'Upward buoyancy of the warm smoke in units per second squared; higher curls up sooner.' },
    rev: { default: 2, min: 0, max: 6, about: 'Heavier, darker rev puffs per second mixed into the idle stream; 0 for none.' },
    wisps: { default: 6, min: 0, max: 16, about: 'Lighter upper vapor puffs drifting above the main exhaust plume per second; 0 for none.' },
    cinders: { default: 6, min: 0, max: 18, about: 'Small hot soot sparks popping out of the tailpipe per second; 0 for none.' },
  },
  variants: {
    diesel: {
      about: 'Heavy dark diesel truck exhaust: big sooty clouds with strong rev chugs and flying soot specks.',
      colors: ['#636c7a', '#2f343e', '#9aa4b5'],
      params: { rate: 5, darkness: 0.95, size: 1.55, push: 1.15, rise: 1.8, rev: 5, wisps: 2, cinders: 10 },
      pitch: 0.72,
      volume: 1.2,
    },
    steam: {
      about: 'Clean cold-morning engine steam: pale airy puffs rising briskly with no heavy soot or cinders.',
      colors: ['#c4e2ff', '#7da6cc', '#eef6ff'],
      glow: 0.55,
      params: { rate: 10, darkness: 0, size: 1.15, push: 0.9, rise: 4.5, rev: 0, wisps: 12, cinders: 0 },
    },
    toxic: {
      about: 'Corrosive green chemical exhaust: glowing toxic plumes and curling acid vapor.',
      colors: ['#8dff3a', '#2b8f24', '#e0ff6e'],
      glow: 1.4,
      params: { rate: 9, darkness: 0.25, size: 1.1, rise: 3.6, wisps: 12, cinders: 12 },
    },
    scooter: {
      about: 'A tiny sputtering moped tailpipe: rapid small puffs with short throw and high pitch.',
      params: { rate: 13, size: 0.6, push: 0.62, rise: 3.4, rev: 1, wisps: 4, cinders: 2 },
      pitch: 1.5,
      volume: 0.75,
    },
    overheat: {
      about: 'An overheating engine chugging hot embers, heavy smoke and fast rev bursts.',
      colors: ['#ff7a29', '#7d2a16', '#ffd24a'],
      speed: 1.25,
      params: { rate: 11, darkness: 0.75, size: 1.35, push: 1.4, rev: 5, cinders: 16 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
