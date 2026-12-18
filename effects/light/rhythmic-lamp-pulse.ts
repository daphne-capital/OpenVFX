import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { lampBloom, lampFilament, lampRays, pendantLamp } from '../../shapes/rhythmic-lamp-pulse.ts';

const drawLamp = (calm: boolean) => function build(fx: Fx) {
  const { beats, focus, radius, spill, rays, thickness, floorLight } = fx.p as Record<
    'beats' | 'focus' | 'radius' | 'spill' | 'rays' | 'thickness' | 'floorLight', number>;
  const rate = calm ? 1 : Math.round(beats);
  const flat = fx.look.solid > 0;
  const tilt = (fx.rand.next() - 0.5) * 0.29;
  const reflection = 0.06 + fx.rand.next() * 0.09;
  const size = radius * Math.sqrt(fx.intensity);
  // Keep the filament ahead of the spill. Both are periodic even at the loop seam.
  const power = (u: number, lag: number) => {
    const wave = 0.5 - 0.5 * Math.cos(2 * Math.PI * (u * rate - lag));
    return calm ? 0.45 + 0.18 * wave : floorLight + (1 - floorLight) * Math.pow(wave, focus);
  };
  const heat = (u: number) => power(u, 0);
  const shine = (u: number) => power(u, 0.065);
  const close = { size: keys([0, 1], [0.22, 0.92], [0.68, 0]) };
  fx.shape(lampBloom, {
    name: 'halo', size: u => size * spill * (0.43 + 0.57 * shine(u)),
    color: 'secondary', color2: 'primary', glow: flat ? 0 : 0.7,
    p: { heat: shine, flat: flat ? 1 : 0, count: Math.round(rays), tilt,
      reach: u => spill * (0.43 + 0.57 * shine(u)) }, close,
  });
  fx.shape(pendantLamp, {
    name: 'bulb', size, color: 'accent', color2: 'primary', color3: 'core',
    p: { heat, reflection }, close,
  });
  fx.shape(lampFilament, {
    name: 'filament', size: size * 0.54, color: 'core', color2: 'secondary', color3: 'accent',
    p: { heat }, glow: 0.35, close,
  });
  fx.shape(lampRays, {
    name: 'rays', size, color: 'accent', color2: 'core', glow: 0.6,
    p: { count: Math.round(rays), tilt, width: u => thickness * (0.45 + 0.55 * heat(u)),
      reach: u => 0.54 + 0.39 * heat(u) }, close,
  });
  fx.light({ name: 'halo', color: 'primary', radius: size * spill,
    intensity: u => fx.intensity * shine(u), close: { alpha: keys([0, 1], [0.6, 0]) } });
  fx.sound('hit', { volume: 0.08, pitch: 1.6, loop: false });
};

export default defineEffect({
  id: 'light.rhythmic-lamp-pulse',
  title: 'Rhythmic lamp pulse',
  category: 'light',
  use: 'Place at the centre of a hanging bulb to mark an objective with a steady beat of light.',
  find: {
    en: ['rythmic lamp light pulse', 'rhythmic lamp light pulse', 'pulsing light bulb', 'breathing pendant lamp', 'lamp brightens and dims on beat', 'glowing filament'],
    zh: ['灯光节奏脉冲', '灯泡有节奏地明暗交替', '呼吸灯', '吊灯闪烁', '灯丝发光'],
  },
  events: ['objective'],
  timing: 'loop', duration: 2, release: 0.45,
  extent: 1.65, extentMax: 2.55,
  kind: 'glow', objects: ['bulb', 'filament'],
  params: {
    beats: { default: 2, min: 1, max: 4, about: 'Number of complete pulses in two seconds, rounded to a whole beat.' },
    focus: { default: 1.6, min: 0.65, max: 3.5, about: 'Higher values narrow each crest into a shorter flash of light.' },
    radius: { default: 1.36, min: 0.95, max: 1.7, about: 'Size of the lamp and the space reached by its rays.' },
    spill: { default: 1.2, min: 0.91, max: 1.5, about: 'Reach of the surrounding halo relative to the lamp.' },
    rays: { default: 9, min: 5, max: 15, about: 'Number of light strokes radiating from the glass.' },
    thickness: { default: 0.043, min: 0.025, max: 0.075, about: 'Width of the rays at the glass.' },
    floorLight: { default: 0.1, min: 0.03, max: 0.5, about: 'Fraction of light retained between beats.' },
  },
  variants: {
    nightLight: { about: 'A small bedside lamp breathes slowly without sharp rays.',
      colors: ['#ffa447', '#9b4427', '#ffdb89'], params: { beats: 1, radius: 1.05, floorLight: 0.38 }, parts: { rays: { off: true } } },
    warning: { about: 'A red warning lamp gives two short, broad-rayed pulses per second.',
      colors: ['#ff462b', '#922441', '#ffc441'], params: { beats: 4, focus: 3.1, rays: 6, thickness: 0.073 } },
    marquee: { about: 'A big ice blue show lamp spreads a fan of fine rays across the stage.',
      colors: ['#52deff', '#363cc6', '#f787fc'], params: { radius: 1.6, spill: 1.42, rays: 15, thickness: 0.032, focus: 0.8 } },
  },
  build: drawLamp(false),
  reduced: drawLamp(true),
});
