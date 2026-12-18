import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { ring } from '../../shapes/basic.ts';
import { chairCast } from '../../shapes/chair-cast.ts';

const duration = 1.65;
const cue = 0.16;

function smooth(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

function cast(fx: Fx, calm: boolean) {
  const { height, width, weight, lift, riseTime, count, reach, sway } = fx.p as Record<'height' | 'width' | 'weight' | 'lift' | 'riseTime' | 'count' | 'reach' | 'sway', number>;
  const k = Math.sqrt(fx.intensity);
  const pad = 1.18; // Match the transparent margin around the projected cutout.
  const lean = fx.rand.range(-0.045, 0.045);
  const scale = (u: number) => k * smooth(u / 0.085) * (1 - smooth((u - 0.74) / 0.22));
  const unfold = (u: number) => {
    const t = Math.max(0, Math.min(1, (u * duration - cue) / riseTime));
    const rise = calm ? 0.72 + 0.28 * smooth(t) : ease.outCubic(t);
    return rise * (1 - (calm ? 0.18 : 1) * smooth((u - 0.63) / 0.27));
  };
  const halfHeight = (u: number) => scale(u) * (0.21 + (height - 0.21) * unfold(u));
  const foot = (u: number) => scale(u) * lift * unfold(u) * (calm ? 0.35 : 1);

  // The contact print stays on the floor while the upper projection peels away.
  fx.shape(chairCast, {
    name: 'footprint', dur: duration, space: 'ground',
    size: [u => pad * width * scale(u) * (1 - 0.2 * unfold(u)), u => pad * 0.215 * scale(u)],
    color: fx.recoloured('footprint') ? 'secondary' : 'dark', color2: 'secondary', color3: 'primary',
    glow: 0, p: { lean: 0.12, weight },
  });
  for (let i = 0; i < Math.round(count); i++) {
    const radius = (u: number) => reach * k * (1 - 0.13 * i) * (1 - smooth((u - 0.66) / 0.32));
    fx.shape(ring, {
      name: 'echoes', at: cue + i * 0.135, dur: 0.74, space: 'ground',
      size: [radius, u => radius(u) * 0.26], color: i % 2 ? 'accent' : 'primary', color2: 'secondary',
      glow: 0.22, p: {
        radius: u => 0.14 + (calm ? 0.32 : 0.56) * ease.outCubic(u),
        width: u => 0.125 * smooth(u / 0.1) * (1 - 0.4 * smooth((u - 0.24) / 0.5)),
        bloom: 0.36,
      },
    });
  }
  // Two short pressure fronts bracket the rising seat on the initial knock.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      fx.ribbon({
        name: 'knock', at: cue + 0.09 * j, dur: calm ? 0.62 : 0.49, segments: 16,
        color: j ? 'accent' : 'primary', glow: 0.25,
        path: (s, u) => {
          const angle = (s - 0.5) * 1.48;
          const r = reach * (0.16 + (calm ? 0.1 : 0.31) * ease.outCubic(u));
          return [side * k * (0.56 * width + r * Math.cos(angle)), k * (0.72 * height + r * Math.sin(angle))];
        },
        taper: s => Math.sin(Math.PI * s) ** 0.6,
        width: u => k * (j ? 0.064 : 0.088) * smooth(u / 0.18) * (1 - smooth((u - 0.31) / 0.65)),
      });
    }
  }
  fx.shape(chairCast, {
    name: 'silhouette', dur: duration, size: [u => pad * width * scale(u), u => pad * halfHeight(u)],
    pos: u => [0, 0.86 * halfHeight(u) + foot(u)],
    color: fx.recoloured('silhouette') ? 'secondary' : 'dark', color2: 'secondary', color3: 'accent',
    glow: 0, p: {
      weight,
      lean: u => lean + (calm ? 0 : sway * Math.sin(11 * u) * unfold(u)),
    },
  });
  fx.sound('hit', { at: cue, pitch: 0.65, volume: 0.7 });
  fx.sound('rise', { at: cue + 0.035, pitch: 0.78, volume: 0.38 });
}

export default defineEffect({
  id: 'shadow.chair-sound-rise',
  title: 'Chair shadow rising on sound',
  category: 'shadow',
  use: 'Play at the feet of an empty chair when a knock makes its shadow stand up, hover and fold back onto the floor.',
  find: {
    en: ['chair shadow rising on sound', 'haunted chair silhouette', 'noise lifts a shadow', 'furniture shadow peeling off the floor', 'ghost chair on a knock'],
    zh: ['椅子影子随声音升起', '敲击声唤醒椅影', '闹鬼的椅子', '离地的椅子投影'],
  },
  events: ['hit.heavy', 'enemy.alert'],
  timing: 'once', duration, extent: 1.48, extentMax: 2.05, center: [0, 1.02],
  kind: 'shadow', objects: [],
  params: {
    height: { default: 1.04, min: 0.78, max: 1.26, about: 'Half-height of the upright projection.' },
    width: { default: 1.08, min: 0.82, max: 1.36, about: 'Width of the chair cast and its contact print.' },
    weight: { default: 1.16, min: 0.88, max: 1.36, about: 'Thickness of the legs, spindles and seat rim.' },
    lift: { default: 0.34, min: 0.1, max: 0.62, about: 'Gap between the floating feet and the floor.' },
    riseTime: { default: 0.52, min: 0.32, max: 0.84, about: 'Seconds from the knock to full height.' },
    count: { default: 3, min: 1, max: 4, about: 'Number of ripples sent out by the knock.' },
    reach: { default: 1.42, min: 0.96, max: 1.78, about: 'Outer reach of the sound ripples.' },
    sway: { default: 0.065, min: 0.015, max: 0.12, about: 'Sideways bend as the backrest rocks upright.' },
  },
  variants: {
    whisper: { about: 'A single ripple raises a small narrow shadow just above the floor.', scale: 0.8, params: { count: 1, width: 0.85, riseTime: 0.8, lift: 0.14 } },
    thunder: { about: 'Four broad shock rings snap a heavy chair high into the air.', params: { weight: 1.3, reach: 1.78, count: 4, riseTime: 0.32, lift: 0.6 }, speed: 1.18 },
    seance: { about: 'A thin violet apparition sways slowly over a cold blue echo.', colors: ['#61e3fc', '#27123e', '#b893ff'], speed: 0.72, params: { height: 1.22, weight: 0.9, sway: 0.115, count: 2 } },
  },
  build(fx) { cast(fx, false); },
  reduced(fx) { cast(fx, true); },
});
