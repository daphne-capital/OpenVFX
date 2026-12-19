import { clamp01, defineEffect, TAU } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';

const life = 1.65;
const contactTime = 1.51;
const full = () => 1;

export default defineEffect({
  id: 'tech.sparking-prongs',
  title: 'Sparking tuning fork',
  category: 'tech',
  use: 'Place the grip at a charged tool or resonator to show both prongs vibrating and scattering sparks from their tips.',
  find: {
    en: ['blue sparks on vibrating prongs', 'electric tuning fork', 'sparks dancing on two tips', 'trembling electrodes', 'resonant tines'],
    zh: ['振动叉尖上的蓝色电火花', '带电音叉', '双电极放电', '颤动的叉齿'],
  },
  events: ['charge.release'],
  timing: 'once', duration: life, extent: 1.65, extentMax: 2.3, center: [0, 1.25],
  elemental: true, kind: 'spray', objects: ['prongs', 'grip'],
  params: {
    gap: { default: 0.96, min: 0.7, max: 1.32, about: 'Resting distance between the two tips in units.' },
    length: { default: 1.42, min: 1.08, max: 1.82, about: 'Length of each flexible tine above the curved heel.' },
    gauge: { default: 0.18, min: 0.12, max: 0.25, about: 'Thickness of the metal stock and its handle.' },
    flex: { default: 0.15, min: 0.06, max: 0.21, about: 'Sideways travel of each vibrating tip from rest.' },
    frequency: { default: 4.6, min: 2, max: 6.2, about: 'Vibration cycles per second before the fork settles.' },
    reach: { default: 0.61, min: 0.36, max: 0.8, about: 'Length of the crackling fingers around each contact.' },
    count: { default: 7, min: 3, max: 13, about: 'Number of loose sparks per pulse on each tip.' },
    speed: { default: 5.4, min: 3, max: 7.4, about: 'Launch speed of the flying sparks in units per second.' },
  },
  variants: {
    blue: { about: 'Blue-white sparks dance on deep cobalt prongs for an electric resonator.',
      colors: ['#228aff', '#163ba4', '#59dcff', '#e0fbff'], params: { flex: 0.18, count: 10, reach: 0.61 } },
    overload: { about: 'Wide copper tines buck under hot, long showers of sparks.',
      colors: ['#ff8832', '#a33925', '#ffd33f', '#fff4ce'], params: { gap: 1.26, gauge: 0.24, flex: 0.21, speed: 7.1, count: 13 } },
    pocket: { about: 'A short fine fork gives a quiet violet test pulse.',
      colors: ['#ab68fa', '#562b99', '#ff98de'], scale: 0.82, params: { gap: 0.75, length: 1.1, gauge: 0.13, frequency: 2.6, reach: 0.37, count: 4, speed: 3.3 } },
  },
  build(fx) {
    const { gap, length, gauge, flex, frequency, reach, count, speed } = fx.p as Record<
      'gap' | 'length' | 'gauge' | 'flex' | 'frequency' | 'reach' | 'count' | 'speed', number>;
    const calm = fx.reduced;
    const phase = fx.rand.angle();
    const power = Math.sqrt(fx.intensity);
    const radius = gap / 2;
    const heel = 0.43;
    const bend = 0.32;
    const top = heel + bend + length;
    // Finish the metal's collapse before the last loose sparks die out.
    const body = (u: number) => clamp01(Math.min(u / 0.07, (1 - u) / 0.15)) ** 2;
    const charge = (u: number) => clamp01((u - 0.035) / 0.08) * clamp01((0.95 - u) / 0.21);
    const swing = (u: number) => flex * (calm ? 0.17 : 1) * Math.sin(phase + TAU * u * contactTime * frequency * (calm ? 0.4 : 1))
      * (0.2 + 0.8 * charge(u));

    // The heel is rigid. Bend grows quadratically towards the two free ends.
    for (const side of [-1, 1]) {
      for (const face of [0, 1, 2]) {
        const bevel = face === 2 ? -0.26 * gauge : face === 1 ? 0.085 * gauge : 0;
        fx.ribbon({ name: 'prongs', dur: contactTime, segments: 24, taper: full,
          path: (s, u) => {
            const offset = bevel * body(u);
            if (s <= 0.25) {
              const a = TAU * s;
              return [side * (radius + offset) * Math.sin(a), heel + bend - (bend + offset) * Math.cos(a)];
            }
            const h = (s - 0.25) / 0.75;
            return [side * (radius + offset + swing(u) * h * h), heel + bend + h * length];
          },
          width: u => gauge * body(u) * (face === 0 ? 1 : face === 1 ? 0.55 : 0.16),
          color: face === 0 ? 'secondary' : face === 1 ? ['secondary', 'primary', 'primary', 'accent'] : 'accent',
          glow: face === 2 ? 0.25 : 0,
        });
      }
    }
    fx.ribbon({ name: 'grip', dur: contactTime, segments: 8, path: s => [0, s * (heel + 0.045)],
      width: u => 1.55 * gauge * body(u), taper: s => 1 - 0.32 * s, color: ['secondary', 'primary', 'secondary'] });
    for (const height of [0.075, 0.29]) {
      fx.ribbon({ name: 'grip', dur: contactTime, segments: 2, path: (s, u) => [(s - 0.5) * gauge * 1.62 * body(u), height],
        width: u => 0.39 * gauge * body(u), taper: full, color: ['primary', 'accent', 'primary'] });
    }

    for (const side of [-1, 1]) {
      const tip = (u: number): [number, number] => [side * (radius + swing(u)), top];
      const bias = fx.rand.angle();
      const pulse = (u: number) => 0.84 + (calm ? 0.04 : 0.16) * Math.sin(bias + TAU * u * 7);
      fx.shape(burst, { name: 'contacts', dur: contactTime, pos: tip, rot: u => bias + swing(u) * 2,
        size: u => reach * 0.68 * power * charge(u) * pulse(u), color: 'primary', color2: 'core', glow: 0.9,
        p: { spikes: 6, sharp: 2.8, inner: 0.29, jitter: 0.46 } });

      // Each crooked filament has its own beat, but the root follows the tip exactly.
      for (let j = 0; j < 4; j++) {
        const angle = -0.35 + j * 0.89 + fx.rand.range(-0.15, 0.15);
        const dx = side * Math.cos(angle), dy = Math.sin(angle);
        const start = fx.rand.angle();
        const rate = fx.rand.range(4, 8) * (calm ? 0.24 : 1);
        const arc = (u: number) => reach * charge(u) * power * (0.67 + 0.3 * Math.sin(start + u * rate * TAU));
        fx.ribbon({ name: 'streamers', dur: contactTime, segments: 5,
          path: (s, u) => {
            const offset = Math.sin(s * 4 * Math.PI) * (0.12 + 0.055 * Math.sin(start + u * rate * TAU));
            const len = arc(u);
            return [side * (radius + swing(u)) + len * (s * dx - offset * dy), top + len * (s * dy + offset * dx)];
          },
          width: u => 0.082 * power * charge(u) * pulse(u), taper: s => 1 - 0.82 * s,
          color: ['core', 'accent', 'primary'], glow: 0.86,
        });
      }
      // Sample the vibrating metal at ignition, then let gravity and wind take over.
      for (let i = 0; i < 6; i++) {
        const at = 0.14 + i * 0.21 + fx.rand.range(-0.025, 0.025) + (side > 0 ? 0.075 : 0);
        const u = at / contactTime;
        const throwSpeed = speed * (calm ? 0.4 : 1) * (0.88 + 0.12 * pulse(u));
        // A bending tine steers the fan; each short packet leaves from a single contact point.
        fx.sprites({ name: 'sparks', sprite: 'spark', at, count: count * fx.intensity,
          from: { shape: 'point', at: tip(u) }, life: [0.15, 0.3],
          dir: Math.PI / 2 - side * (0.8 + 2 * swing(u) + fx.rand.range(-0.25, 0.25)), spread: 2.95,
          speed: [0.46 * throwSpeed, throwSpeed], drag: 3.8, gravity: calm ? 4 : 10,
          size: [0.035 * power, 0.066 * power], sizeOver: t => 1 - t * t,
          aspect: calm ? 1.35 : [1.6, 3.1], rot: 'velocity',
          color: ['core', 'accent', 'primary', 'secondary'], glow: 0.84 });
      }
    }
    fx.sound('zap', { at: 0.12, volume: 0.42, pitch: 1.1 });
    fx.sound('sparkle', { at: 0.76, volume: 0.23, pitch: 1.36 });
  },
});
