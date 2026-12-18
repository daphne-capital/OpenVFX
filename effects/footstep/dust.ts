import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { dustPlume, dustScuff } from '../../shapes/dust-puff.ts';

type Param = 'size' | 'kickBack' | 'specks' | 'lift' | 'billow' | 'wisps';

const DURATION = 0.34;
const BACK_UP = Math.PI - 0.56;

/**
 * Shared builder for full and reduced-motion (`calm`) footsteps.
 * Origin (0, 0) is where the foot touches the floor; for a character facing +x the puff kicks backward toward -x.
 * Keep it tiny, quick and light so a game can play it several times a second while walking or running.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const S = fx.p.size * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const kick = fx.p.kickBack;
  const lift = fx.p.lift;
  const billow = fx.p.billow;
  const soft = fx.look.edge > 0.2;
  // Flat/pixel themes dither translucent fills into a checkerboard, so keep puffs solid there and shrink them out.
  const puffAlpha = soft ? 0.76 : 0.92;
  // Flat themes boost small particles via chunk; moderate puff size so it stays a tiny footstep in toon and pixel.
  const puffScale = S / Math.sqrt(fx.look.chunk);

  // ---- 1. Ground heel scuff: brief backward dust skid on the floor where the sole pushes off ----
  fx.shape(dustScuff, {
    name: 'scuff', space: 'ground', dur: 0.17,
    pos: (u) => [-0.04 * S - 0.14 * S * kick * ease.outCubic(u), 0],
    size: [0.32 * S * (0.75 + 0.25 * kick), 0.15 * S],
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.16,
    alpha: soft ? keys([0, 0.78], [0.22, 0.85], [1, 0]) : keys([0, 0.95], [0.78, 0.95], [1, 0]),
    p: {
      length: ramp(0.45, 0.74, ease.outCubic),
      width: 0.24,
      shrink: keys([0, 0.45], [0.22, 1], [0.62, 0.82], [1, 0]),
    },
  });

  // ---- 2. Main dust puff: one tiny curling cloud kicked backward (-x), swelling and fading by 0.3 s ----
  const puffEndX = -0.34 * S * kick * (calm ? 0.55 : 1);
  const puffEndY = 0.2 * S * lift * (calm ? 0.65 : 1);
  const puffSize = 0.38 * S * (0.72 + 0.28 * billow);
  const puffTilt = fx.rand.range(-0.14, 0.14);

  fx.shape(dustPlume, {
    name: 'puff', dur: 0.29,
    pos: (u) => {
      const t = ease.outCubic(u);
      return [-0.06 * S + puffEndX * t, 0.06 * S + puffEndY * t];
    },
    size: (u) => puffSize * (0.58 + 0.54 * ease.outCubic(Math.min(1, u / 0.42))),
    rot: calm ? puffTilt : ramp(puffTilt, puffTilt + 0.3, ease.out),
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.2,
    alpha: soft ? keys([0, 0.74], [0.18, 0.92], [0.58, 0.74], [1, 0]) : keys([0, 0.95], [0.85, 0.95], [1, 0]),
    p: {
      shrink: keys([0, 0.48], [0.22, 1], [0.55, 0.9], [0.82, 0.5], [1, 0]),
      billow,
      curl: calm ? 0.25 : ramp(0.1, 1, ease.out),
    },
  });

  // Two tiny trailing curl tufts peeling off the main puff so it breaks up softly and responds to wind/gravity.
  fx.sprites({
    name: 'puff', sprite: 'puff', at: 0.03, count: (calm ? 2 : 3) * n, emit: 0.035,
    life: [0.17, 0.24], from: { shape: 'box', w: 0.12 * S, h: 0.06 * S, at: [-0.14 * S, 0.1 * S] },
    dir: BACK_UP + 0.08, spread: 0.65,
    speed: calm ? [0.4 * S * kick, 0.8 * S * kick] : [0.85 * S * kick, 1.55 * S * kick],
    drag: 3.4, gravity: -1.3 * S * lift,
    size: [0.062 * puffScale * (0.75 + 0.25 * billow), 0.105 * puffScale * (0.75 + 0.25 * billow)],
    sizeOver: keys([0, 0.45], [0.28, 1.05], [0.7, 0.82], [1, 0]),
    rot: [0, TAU], spin: [-2.4, 2.4],
    color: ['core', 'primary', 'secondary'], alpha: puffAlpha, alphaOver: fade(0.08, 0.4), glow: 0.18,
  });

  // ---- 3. Hopping specks: 2 to 3 tiny dirt bits kicked backward past the puff in crisp ballistic arcs ----
  if (fx.p.specks >= 1) {
    fx.sprites({
      name: 'specks', sprite: 'shard', at: 0.015, count: fx.p.specks * n, emit: 0.025,
      life: [0.19, 0.26], from: { shape: 'box', w: 0.08 * S, h: 0.04 * S, at: [-0.12 * S, 0.06 * S] },
      dir: Math.PI - 0.56, spread: 0.42,
      speed: calm ? [1.1 * S * kick, 1.75 * S * kick] : [2.55 * S * kick, 3.75 * S * kick],
      drag: 0.75, gravity: (calm ? 6.0 : 11.5) * S / Math.max(0.55, Math.sqrt(lift)),
      size: [0.044 * S, 0.072 * S], aspect: [1.1, 1.5], rot: [0, TAU], spin: [-8, 8],
      sizeOver: keys([0, 0.45], [0.16, 1], [0.72, 0.86], [1, 0]),
      alphaOver: fall(0.58), color: ['core', 'primary', 'secondary'], glow: 0.25,
    });
  }

  // ---- 4. Trailing wisps: tiny buoyant dust motes drifting softly off the heel eddy ----
  if (fx.p.wisps >= 1) {
    fx.sprites({
      name: 'wisps', sprite: 'mote', at: 0.025, count: fx.p.wisps * n, emit: 0.04,
      life: [0.16, 0.23], from: { shape: 'box', w: 0.18 * S, h: 0.08 * S, at: [-0.18 * S, 0.1 * S] },
      dir: BACK_UP + 0.16, spread: 0.75,
      speed: calm ? [0.35 * S * kick, 0.75 * S * kick] : [0.75 * S * kick, 1.45 * S * kick],
      drag: 2.3, gravity: -1.5 * S * lift,
      size: [0.036 * S, 0.06 * S], sizeOver: keys([0, 0.52], [0.25, 1], [0.7, 0.78], [1, 0]),
      alphaOver: fade(0.08, 0.4), wobble: { amp: 0.03 * S, freq: 6 },
      color: ['core', 'primary', 'secondary'], glow: 0.35,
    });
  }

  // Soft, quiet footstep tap and dust breath (low volume so rapid steps stay pleasant).
  fx.sound('pop', { at: 0, pitch: 0.62, volume: 0.34 });
  fx.sound('whoosh', { at: 0.01, pitch: 1.55, volume: 0.24 });
}

export default defineEffect({
  id: 'footstep.dust',
  title: 'Footstep dust',
  category: 'footstep',
  kind: 'vapour',
  objects: [],
  use: 'A character walks or runs on dry ground: a tiny puff of dust swells behind the foot toward -x while a few specks hop backward. Play it at the heel on each step.',
  find: {
    en: ['footstep dust', 'footstep', 'step puff', 'run dust', 'walk dust', 'dust puff', 'heel puff', 'running steps'],
    zh: ['脚步灰尘', '脚步烟尘', '跑动尘土', '落脚灰尘', '脚印灰尘'],
  },
  events: ['footstep'],
  timing: 'once',
  duration: DURATION,
  extent: 0.78,
  // Holds size 1.8 and kickBack 1.8 together.
  extentMax: 2.3,
  center: [-0.3, 0.14],
  elemental: true,
  params: {
    size: { default: 1, min: 0.5, max: 1.8, about: 'Overall scale of the dust puff, ground scuff and hopping specks; 1 is a tiny puff behind one foot.' },
    kickBack: { default: 1, min: 0.35, max: 1.8, about: 'How far backward toward -x the dust puff and specks kick behind the heel.' },
    specks: { default: 3, min: 0, max: 10, about: 'How many tiny dirt specks hop backward in an arc off the heel; 0 leaves only the dust puff.' },
    lift: { default: 1, min: 0.35, max: 1.8, about: 'How high the curling dust puff and hopping specks lift off the ground.' },
    billow: { default: 1, min: 0.45, max: 1.6, about: 'How plump and full the main dust cloud swells as it curls back.' },
    wisps: { default: 3, min: 0, max: 10, about: 'How many fine trailing dust motes drift behind the main puff; 0 for none.' },
  },
  variants: {
    sprint: {
      about: 'A hard running step kicking back a larger, faster plume of dust with extra hopping gravel specks.',
      speed: 1.15,
      params: { size: 1.35, kickBack: 1.65, specks: 7, lift: 1.3, billow: 1.25 },
    },
    sand: {
      about: 'Dry golden desert sand kicked back in a low grainy spray with extra sand specks and fine drifting wisps.',
      colors: ['#e6c57a', '#9c7840', '#fff2c9'],
      params: { kickBack: 1.35, lift: 0.65, specks: 8, wisps: 7, billow: 0.78 },
    },
    snow: {
      about: 'Powdery white-blue snow kicked up in a soft, fluffy puff with sparkling star wisps and no dirt specks.',
      colors: ['#e6f6ff', '#7cb6db', '#ffffff'],
      shapes: { mote: 'star' },
      params: { lift: 1.45, billow: 1.38, specks: 0, wisps: 8 },
    },
    sneak: {
      about: 'A quiet tiptoe step: a tiny low wisp of dust with no ground scuff, no hopping specks and soft audio.',
      volume: 0.4, speed: 0.85,
      params: { size: 0.9, kickBack: 0.5, specks: 0, lift: 0.5, billow: 1, wisps: 2 },
      parts: { scuff: { off: true } },
    },
    ash: {
      about: 'Volcanic cinder footsteps: warm ember-lit soot puffing upward with bright glowing sparks and rising ash.',
      colors: ['#ff7a29', '#4a2518', '#ffe48a'],
      glow: 1.6,
      params: { lift: 1.5, specks: 6, wisps: 8, billow: 1.15 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
