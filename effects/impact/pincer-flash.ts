import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { burst, disc } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.pincer-flash',
  title: 'Pincer flash',
  category: 'impact',
  use: 'Place at the point where two hooked pincers meet to flash along their cutting edges as they snap shut.',
  find: {
    en: ['orange flash on pincers', 'claw snap', 'crab pincer sparks', 'mandible bite flash', 'snapping talons'],
    zh: ['钳尖橙光', '蟹钳夹击', '巨螯闭合闪光', '虫颚咬合火花'],
  },
  events: ['hit.light', 'hit.heavy'],
  timing: 'once',
  duration: 0.56,
  extent: 1.55,
  extentMax: 2.05,
  kind: 'glow',
  objects: ['pincers'],
  elemental: true,
  params: {
    reach: { default: 1, min: 0.72, max: 1.28, about: 'Length of the two curved jaws from root to tip.' },
    gape: { default: 0.5, min: 0.2, max: 0.82, about: 'Distance each tip moves inward to meet the other.' },
    thickness: { default: 0.36, min: 0.23, max: 0.48, about: 'Width at the shoulders of the pincers.' },
    flashSize: { default: 0.78, min: 0.44, max: 1.12, about: 'Reach of the pointed flash between the tips.' },
    sparks: { default: 11, min: 4, max: 23, about: 'Number of incandescent flecks thrown from the bite.' },
    speed: { default: 7, min: 4, max: 9, about: 'Top speed of the escaping sparks in units per second.' },
    spread: { default: 2.6, min: 1.1, max: 4.4, about: 'Angle of the spray above the jaws in radians.' },
  },
  variants: {
    orange: {
      about: 'An orange flash on copper pincers with a hot yellow cutting edge and a broad spray of sparks.',
      colors: ['#ff790e', '#aa3110', '#ffbd36', '#fff4b1'], params: { spread: 3.6, sparks: 16, flashSize: 0.93 },
    },
    crusher: {
      about: 'Heavy red claws clamp down slowly and throw a dense, narrow jet of chips.',
      colors: ['#ed3436', '#7b1936', '#ff9960'], speed: 0.78, params: { reach: 1.24, thickness: 0.48, sparks: 21, spread: 1.5 },
    },
    nipper: {
      about: 'A quick blue nip with fine jaws and just a few flecks for a small creature.',
      colors: ['#43d6ff', '#4052bb', '#9affee'], scale: 0.76, speed: 1.28, params: { thickness: 0.24, gape: 0.29, sparks: 5, flashSize: 0.5 },
    },
  },
  build(fx) {
    const { reach, gape, thickness, flashSize, sparks, speed, spread } = fx.p as Record<
      'reach' | 'gape' | 'thickness' | 'flashSize' | 'sparks' | 'speed' | 'spread', number>;
    const k = Math.sqrt(fx.intensity);
    const bite = 0.1;
    const duration = 0.4;
    const opening = keys([0, 0.87], [0.09, 1], [bite / duration, 0], [0.41, 0], [0.76, 0.59], [1, 0.7]);
    const weight = keys([0, 0.35], [0.12, 1], [0.38, 1], [0.63, 0.72], [1, 0]);
    const heat = keys([0, 0.12], [0.17, 0.45], [0.26, 1], [0.4, 0.86], [0.73, 0], [1, 0]);
    const edgeColor = fx.recoloured('edges') ? 'accent' : 'gold';
    const retract = keys([0, 1], [0.53, 1], [0.78, 0.57], [1, 0]);
    const amber = fx.recoloured('flash') ? 'primary' : 'gold';

    for (const side of [-1, 1]) {
      // The roots stay put while the recurved tips swing in and touch at the origin.
      const jaw = (s: number, u: number, inset: number): [number, number] => {
        const bow = Math.sin(Math.PI * s);
        const x = reach * (0.28 * (1 - s) + 0.57 * bow) + gape * opening(u) * s * s;
        const y = reach * (-1.13 * (1 - s) + 0.39 * bow * s);
        const r = retract(u);
        return [side * k * (x - inset * bow * thickness * weight(u)) * r, k * (y * r - reach * (1 - r) * 0.48)];
      };
      const taper = (s: number) => (0.55 + 0.64 * Math.sin(Math.PI * s)) * (1 - s ** 2);
      // Put the breadth of the shell in the paths so stretching the jaw also moves its ridges apart.
      for (const offset of [-0.34, -0.16, 0.02, 0.2, 0.38]) {
        fx.ribbon({
          name: 'pincers', dur: duration, path: (s, u) => jaw(s, u, offset), segments: 28,
          width: u => thickness * k * 0.46 * weight(u), taper,
          color: offset < -0.2 ? ['primary', 'accent', 'primary'] : ['secondary', 'secondary', 'primary', 'accent'],
          glow: offset < -0.2 ? 0.25 : 0.05,
        });
      }
      for (const base of [0.39, 0.59]) {
        fx.ribbon({
          name: 'pincers', dur: duration, segments: 4, color: ['secondary', 'primary'],
          path: (s, u) => jaw(base + 0.046 * s, u, 0.18 + s * (1.18 - base)),
          width: u => thickness * k * 0.51 * weight(u), taper: s => 1 - s,
        });
      }
      fx.ribbon({
        name: 'edges', dur: duration, path: (s, u) => jaw(s, u, 0.23),
        width: u => thickness * k * 0.58 * heat(u), taper: s => Math.sin(Math.PI * s) ** 0.55,
        color: ['primary', edgeColor, edgeColor, 'core'], glow: 0.82,
      });
      fx.shape(disc, {
        name: 'edges', dur: duration, pos: u => jaw(1, u, 0), size: u => k * 0.21 * heat(u),
        color: 'accent', color2: 'core', glow: 0.95, p: { radius: 0.63, hole: -0.1 },
      });
    }
    fx.shape(burst, {
      name: 'flash', at: bite, dur: 0.19, size: u => k * flashSize * (0.6 + 0.4 * ease.outExpo(u)) * fall(0.4)(u),
      rot: fx.rand.angle(), color: amber, color2: 'core', glow: 0.82, alpha: fall(0.57),
      p: { spikes: 6, sharp: 2.7, inner: ramp(0.38, 0.08), jitter: 0.39 },
    });
    fx.sprites({
      name: 'sparks', at: bite + 0.028, emit: 0.04, sprite: 'spark', count: sparks * fx.intensity, life: [0.18, 0.37],
      dir: Math.PI / 2, spread, speed: [speed * 0.48, speed], drag: 4.5, gravity: 6,
      size: [0.055, 0.086], aspect: [1.4, 3.6], sizeOver: keys([0, 0], [0.21, 1], [0.47, 0.82], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.85,
    });
    fx.light({ name: 'flash', at: bite, dur: 0.16, intensity: fall(0.1), radius: 2.4 * flashSize, color: amber });
    fx.feel({ at: bite, shake: 0.1, hitstop: 30 });
    fx.sound('hit', { at: bite });
  },
});
