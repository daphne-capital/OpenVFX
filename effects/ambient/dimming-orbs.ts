import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow, disc } from '../../shapes/basic.ts';
import { duskPearl } from '../../shapes/dimming-orbs.ts';

type Controls = 'count' | 'radius' | 'spread' | 'drift' | 'hold' | 'halo' | 'mist';

function floatLights(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const flat = fx.look.solid > 0;
  const count = Math.round(p.count);
  const angle = fx.rand.angle();
  const drift = p.drift * (calm ? 0.22 : 1);
  const radius = p.radius * Math.pow(fx.intensity, 0.25);
  // Keep the leading orb in front. Lay the others out on a spiral so each has room to move.
  for (let i = count - 1; i >= 0; i--) {
    const far = i ? Math.sqrt((i + 2) / (count + 1)) : 0;
    const a = angle + i * 2.4;
    const phase = angle + 0.65 * i + fx.rand.range(-0.35, 0.35);
    const r = radius * (i ? fx.rand.range(0.78, 1.02) - 0.35 * far : 1);
    const pos = (u: number): Vec2 => [
      p.spread * far * Math.cos(a) + drift * 0.52 * Math.cos(phase + 3.7 * u),
      p.spread * far * Math.sin(a) + drift * Math.sin(phase + 4.5 * u),
    ];
    const end = 0.97 - far * fx.rand.range(0.08, 0.32);
    const light = (u: number) => 1 - ease.smooth(clamp01((u / end - p.hold) / (1 - p.hold)));
    const open = (u: number) => ease.outCubic(clamp01(u / (0.12 + far * 0.09)));
    const body = (u: number) => open(u) * (flat ? ease.smooth(clamp01(light(u) * 2)) : 1);
    const opacity = (u: number) => flat ? 1 : Math.sqrt(light(u));

    if (!i && p.mist > 0) {
      fx.sprites({
        name: 'mist', sprite: 'puff', count: Math.ceil(36 * p.mist * fx.intensity),
        at: 0.26, emit: 1.35, life: [0.75, 1.34],
        from: { shape: 'ring', at: pos(0.28), r: r * 0.64 },
        speed: [0.52, 1.24], gravity: -1.16, drag: 0.45,
        size: flat ? [0.15, 0.41] : [0.38, 0.84],
        aspect: flat ? 1 : [1.35, 1.9],
        sizeOver: keys([0, 0.2], [0.52, 1.1], [1, flat ? 0 : 1.5]),
        rot: [0, TAU], spin: [-1.1, 1.1],
        alpha: flat ? 0.65 : 0.42, alphaOver: fade(0.28, 0.65),
        color: ['primary', 'accent', 'secondary'], glow: 0.22,
      });
    }
    fx.shape(flat ? disc : glow, {
      name: 'halo', pos, color: 'accent', color2: 'primary', glow: 0.8,
      size: u => r * body(u) * (flat ? 1.26 + 0.25 * p.halo * light(u) : 3.3 * p.halo),
      alpha: flat ? 1 : u => 0.77 * light(u),
      p: flat ? { hole: -0.2, radius: 0.8 } : { power: 1.7 },
    });
    fx.shape(duskPearl, {
      name: 'orbs', pos, color: 'primary', color2: 'secondary', color3: 'core',
      size: u => r * body(u) / 0.67, alpha: opacity, glow: 0.06, p: { light },
    });
  }
  fx.sound('sparkle', { pitch: 0.58, volume: 0.24 });
}

export default defineEffect({
  id: 'ambient.dimming-orbs',
  title: 'Floating orbs dimming in the dark',
  category: 'ambient',
  kind: 'glow',
  objects: [],
  use: 'Place at the centre of a dark clearing as hovering lights lose their glow one by one.',
  find: {
    en: ['floating orbs dimming in dark', 'fading spirit lights', 'hovering spheres going out', 'floating orb releasing mist'],
    zh: ['暗处逐渐变暗的浮空光球', '消逝的灵光', '释放薄雾的光球'],
  },
  events: ['teleport.out'],
  timing: 'once',
  elemental: true,
  duration: 3.2,
  extent: 3.2,
  extentMax: 5.3,
  params: {
    count: { default: 6, min: 1, max: 7, about: 'Number of floating orbs.' },
    radius: { default: 0.57, min: 0.32, max: 0.87, about: 'Radius of the nearest orb in units.' },
    spread: { default: 1.93, min: 1.4, max: 2.58, about: 'Distance to the outermost orb.' },
    drift: { default: 0.41, min: 0.08, max: 0.73, about: 'Height of the hovering motion on either side of centre.' },
    hold: { default: 0.27, min: 0.08, max: 0.54, about: 'Fraction of each lifetime before the light starts to dim.' },
    halo: { default: 1, min: 0.68, max: 1.37, about: 'Width of the light around each orb.' },
    mist: { default: 0.18, min: 0, max: 1, about: 'Amount of mist released by the central light, 0 for none.' },
  },
  variants: {
    mistOrb: {
      about: 'A lone turquoise orb exhales pale mist above a pool.',
      params: { count: 1, radius: 0.83, hold: 0.52, mist: 1, drift: 0.22 },
      colors: ['#56f5ea', '#1765ba', '#a0dcff'],
    },
    embers: {
      about: 'A wide scatter of small orange lights cools quickly after a fire spell.',
      params: { count: 7, spread: 2.4, radius: 0.38, hold: 0.1, mist: 0 },
      colors: ['#ffb736', '#d62816', '#ff7626'], speed: 1.38,
    },
    vigil: {
      about: 'Three large violet lights hover almost still before a shrine goes dark.',
      params: { count: 3, radius: 0.76, hold: 0.44, drift: 0.13, halo: 1.3 },
      colors: ['#dd97ff', '#5722b6', '#eb54ca'], speed: 0.78,
    },
  },
  build: fx => floatLights(fx, false),
  reduced: fx => floatLights(fx, true),
});
