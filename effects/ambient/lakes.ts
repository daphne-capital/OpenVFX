import { bump, defineEffect, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { lakeScene } from '../../shapes/ambient-lakes.ts';

type Params = 'horizon' | 'clarity' | 'sun' | 'trees' | 'ripple' | 'mist' | 'midges';

/** One loop: 6 s is a whole number of frames in both stepped themes; the water's shimmer closes on it. */
const PERIOD = 6;
/** Half-size of the window's quad in units. */
const Q = 1.8;

/** Both versions share one builder; `calm` is the reduced-motion one: the water holds still and the light stays put. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const n = fx.intensity;
  const scene = {
    horizon: fx.p.horizon, clarity: fx.p.clarity, sun: fx.p.sun, trees: fx.p.trees, ripple: calm ? 0 : fx.p.ripple,
  };
  const shrink = { size: keys([0, 1], [0.7, 0]), alpha: keys([0, 1], [0.7, 0]) };
  // The sun breathes a little over the loop, so the sky is never quite the same twice; calm holds it.
  const sway = (u: number): number => (calm ? 0 : 0.03 * Math.sin(u * Math.PI * 2));

  fx.shape(lakeScene, {
    name: 'sky', size: Q, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.6, close: shrink,
    p: { ...scene, mode: 0, sun: (u) => fx.p.sun + sway(u) },
  });
  fx.shape(lakeScene, {
    name: 'water', size: Q, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.5, close: shrink,
    p: { ...scene, mode: 1, sun: (u) => fx.p.sun + sway(u) },
  });
  fx.shape(lakeScene, {
    name: 'shore', size: Q, color: 'accent', color2: 'primary', color3: 'core', close: shrink,
    p: { ...scene, mode: 2, sun: (u) => fx.p.sun + sway(u) },
  });
  // Mist lying on the water along the far bank; none in a flat style that cannot draw see-through paint softly.
  const line = fx.p.horizon * Q;
  fx.sprites({
    name: 'mist', sprite: 'puff', rate: fx.p.mist * (flat ? 0.3 : 1) * n, life: [3, 6],
    from: { shape: 'box', w: Q * 1.3, h: 0.2, at: [0, line] }, dir: 0, spread: 0.2, speed: [0.05, 0.15 * (calm ? 0.3 : 1)],
    size: flat ? [0.1, 0.16] : [0.4, 0.7], aspect: [1.5, 2.2], rot: 0, sizeOver: flat ? keys([0, 0.4], [0.3, 1], [0.7, 1], [1, 0.3]) : 1,
    color: ['secondary', 'accent'], glow: 0.4, alphaOver: fade(0.3, 0.4), alpha: flat ? 1 : 0.35, close: { size: keys([0, 1], [0.4, 0]) },
  });
  // Midges dancing over the water in the last light.
  fx.sprites({
    name: 'midges', sprite: 'mote', rate: fx.p.midges * n, life: [1.5, 3],
    from: { shape: 'box', w: Q * 1.4, h: Q * 0.5, at: [0, line + 0.2] }, speed: [0.05, 0.25 * (calm ? 0.3 : 1)],
    size: [0.03, 0.06], sizeOver: bump(0.5), alphaOver: bump(0.5), color: ['core', 'accent'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
  });
  fx.sound('rain', { volume: 0.12, loop: true });
}

export default defineEffect({
  id: 'ambient.lakes',
  title: 'Still lake',
  category: 'ambient',
  kind: 'reflect',
  objects: ['sky', 'shore'],
  use: 'A windless lake at dusk: the sky, the far treeline and the setting sun held upside down in the water. Play it as a panel or a backdrop window and stop it when the scene ends.',
  find: {
    en: ['lake', 'pond', 'reflection', 'still water', 'sunset', 'dusk', 'mirror lake', 'shoreline', 'calm water', 'treeline'],
    zh: ['湖', '池塘', '倒影', '平静的水面', '日落', '黄昏', '湖岸'],
  },
  events: ['weather.fog'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.8,
  attack: 0.5,
  extent: Q,
  source: 'lakes/sky-doubled',
  params: {
    horizon: { default: 0, min: -0.4, max: 0.4, about: 'Where the shoreline sits in the window: -0.4 low (mostly sky), 0.4 high (mostly water).' },
    clarity: { default: 0.8, min: 0.2, max: 1, about: 'How clear the water is: 1 a perfect mirror, 0.2 a rippled, murky surface.' },
    sun: { default: 0.5, min: 0, max: 1, about: 'How high the sun stands over the far bank: 0 just gone, 1 high; the whole scene darkens as it sinks.' },
    trees: { default: 1, min: 0, max: 2, about: 'Height of the far treeline: 0 for a bare shore, 2 a tall forest edge.' },
    ripple: { default: 1, min: 0, max: 2, about: 'How much the water shivers and glitters; 0 holds it flat as glass.' },
    mist: { default: 2, min: 0, max: 8, about: 'Puffs of mist per second lying on the far bank; 0 for none.' },
    midges: { default: 5, min: 0, max: 14, about: 'Specks of light dancing over the water each second; 0 for none.' },
  },
  variants: {
    ember: {
      about: 'A red-gold sunset with the sun low, for the last minutes of the day.',
      colors: ['#ff8a2b', '#7a2a6b', '#2b1030', '#ffe08a'], params: { sun: 0.15, clarity: 0.9 },
    },
    moor: {
      about: 'A cold grey-green lake under mist, murky and rippled, for a moor or a marsh.',
      colors: ['#a8b8a8', '#4d6b66', '#1c2c2a', '#e8f0e0'], params: { clarity: 0.3, ripple: 1.6, mist: 7, trees: 0.6 },
    },
    mirror: {
      about: 'A perfect, glassy mirror with a tall treeline and no mist or midges.',
      params: { clarity: 1, ripple: 0, trees: 1.6, mist: 0, midges: 0 }, parts: { mist: { off: true }, midges: { off: true } },
    },
    midnight: {
      about: 'A moonlit lake with a cold blue sky, a pale high light and clouds of midges.',
      colors: ['#4a5fa8', '#101a4a', '#050a22', '#e8f0ff'], params: { sun: 0.8, midges: 12, mist: 1 },
    },
    shallows: {
      about: 'Bright, calm daylight shallows filling most of the window, with a low far bank, for a team wading through.',
      colors: ['#7ec8e3', '#2f7f9a', '#0f3a52', '#fff6d0'], params: { horizon: 0.25, sun: 0.9, clarity: 0.85, trees: 0.4, ripple: 0.4, mist: 0, midges: 1 },
      parts: { mist: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
