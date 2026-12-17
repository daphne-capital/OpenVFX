import { clamp01, defineEffect, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { supperRoom, supperPendant, supperBowl } from '../../shapes/light-bowl-room-dimming.ts';

export default defineEffect({
  id: 'light.bowl-room-dimming',
  title: 'Room dimming around a glowing bowl',
  category: 'light',
  use: 'Place at the foot of a bowl as the dining room lights dim to reveal its luminous contents.',
  find: {
    en: ['dimming room around bright bowl', 'glowing bowl on table', 'dining lamps fade out', 'dim the lights'],
    zh: ['房间渐暗碗发光', '发光的碗', '餐厅吊灯渐暗'],
  },
  events: [],
  timing: 'once',
  duration: 2.6,
  extent: 3,
  center: [0, 1.35],
  kind: 'glow',
  objects: ['room', 'pendants', 'bowl'],
  params: {
    lamps: { default: 4, min: 2, max: 6, about: 'Number of hanging lamps in the alcove.' },
    shade: { default: 0.28, min: 0.2, max: 0.37, about: 'Width of the bell shades.' },
    depth: { default: 0.9, min: 0.4, max: 1, about: 'Fraction of room light lost.' },
    wave: { default: 0.08, min: 0, max: 0.65, about: 'Delay across the lamps, with 0 for simultaneous dimming.' },
    dimTime: { default: 0.51, min: 0.3, max: 0.68, about: 'Share of the scene spent lowering the lights.' },
    bowlSize: { default: 1.12, min: 0.83, max: 1.39, about: 'Radius of the bowl and its light.' },
    height: { default: 0.61, min: 0.45, max: 0.73, about: 'Depth of the bowl relative to its radius.' },
    spill: { default: 0.54, min: 0.34, max: 0.84, about: 'Reach of the glow on the table.' },
  },
  variants: {
    roomWave: {
      about: 'Six lamps dim from left to right across an empty hall.',
      params: { lamps: 6, wave: 0.65, dimTime: 0.67, depth: 1, spill: 0.34 },
      parts: { bowl: { off: true }, aura: { off: true } },
      colors: ['#efaa4f', '#423055', '#ffe38d'],
    },
    moonMilk: {
      about: 'A deep blue bowl stays luminous beneath two fading lamps.',
      colors: ['#61ccff', '#322369', '#c1ffff'],
      params: { lamps: 2, height: 0.73, bowlSize: 1.36, shade: 0.37 },
    },
    roseTea: {
      about: 'A small rose teacup glows in a gently shaded parlour.',
      colors: ['#ff7284', '#913263', '#ffde9e'],
      params: { lamps: 3, bowlSize: 0.84, depth: 0.52, spill: 0.38 },
    },
  },
  build(fx) {
    const p = fx.p;
    const lamps = Math.round(p.lamps);
    const k = Math.sqrt(fx.intensity);
    const dur = fx.duration;
    const envelope = keys([0, 0.6], [0.07, 1], [0.84, 1], [0.97, 0]);
    const size = (s: number) => (u: number) => s * k * envelope(u);
    const dusk = (u: number) => (u - 0.1) / p.dimTime * (0.32 + p.wave);
    const phase = (u: number) => clamp01((u - 0.1) / p.dimTime);
    fx.shape(supperRoom, {
      name: 'room', dur, size: size(3), pos: u => [0, size(1.35)(u)],
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { lamps, depth: p.depth, wave: p.wave, dusk, spill: p.spill },
    });
    for (let i = 0; i < lamps; i++) {
      const t = (i + 0.5) / lamps;
      const x = (t - 0.5) * 5.46;
      const y = 2.15 - x * x * 0.15;
      const power = (u: number) => {
        const f = clamp01((dusk(u) - t * p.wave) / 0.32);
        return 1 - p.depth * f * f * (3 - 2 * f);
      };
      fx.shape(supperPendant, {
        name: 'pendants', dur, size: size(1), pos: u => [size(x)(u), size(y)(u)],
        color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
        p: { power, width: p.shade, drop: 0.33 },
      });
      fx.shape(disc, {
        name: 'lights', dur, pos: u => [size(x)(u), size(y + 0.3)(u)],
        size: u => size(p.shade * 1.75)(u) * power(u),
        color: 'accent', color2: 'primary', glow: 0.82, p: { radius: 0.36, hole: -0.1 },
      });
    }
    fx.shape(disc, {
      name: 'aura', dur, pos: u => [0, size(p.height * p.bowlSize)(u)],
      size: [u => size(p.bowlSize * (0.95 + 0.43 * p.spill * phase(u)))(u), size(0.54 * p.bowlSize)],
      color: 'primary', color2: 'accent', glow: 0.9, p: { radius: 0.67, hole: -0.1 },
    });
    fx.shape(supperBowl, {
      name: 'bowl', dur, size: size(p.bowlSize), color: 'secondary', color2: 'primary', color3: 'core',
      glow: 0, p: { depth: p.height, glow: u => 0.77 + 0.23 * phase(u) },
    });
    fx.sound('sparkle', { at: dur * (0.1 + p.dimTime), volume: 0.34, pitch: 0.83 });
  },
});
