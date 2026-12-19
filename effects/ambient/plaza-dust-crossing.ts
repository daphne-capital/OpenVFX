import { defineEffect, keys } from '../../core/index.ts';
import { plazaJoints, powderTrack } from '../../shapes/plaza-dust-crossing.ts';

export default defineEffect({
  id: 'ambient.plaza-dust-crossing',
  title: 'Crossing dust trails in a plaza',
  category: 'ambient',
  use: 'Place at the meeting point of two runners or gusts cutting diagonally across a paved square.',
  find: {
    en: ['crossing dust trails in plaza', 'intersecting dust wakes', 'crisscrossing dirt tracks', 'dust gusts on paving stones'],
    zh: ['广场上交错的尘迹', '石板路扬尘', '交叉的沙尘轨迹'],
  },
  events: ['footstep'], elemental: true,
  timing: 'once', duration: 1.9, extent: 3.45, extentMax: 4.7,
  kind: 'vapour', objects: ['paving'],
  params: {
    reach: { default: 2.95, min: 2.1, max: 3.85, about: 'Distance from the crossing to either end of each wake.' },
    angle: { default: 0.6, min: 0.36, max: 0.89, about: 'Inclination of each track above the horizontal in radians.' },
    width: { default: 0.48, min: 0.28, max: 0.69, about: 'Width of the rolling powder banks.' },
    transit: { default: 0.82, min: 0.6, max: 0.95, about: 'Seconds for each front to traverse the square.' },
    linger: { default: 0.79, min: 0.55, max: 0.84, about: 'Seconds for the dust behind each front to settle.' },
    curl: { default: 0.73, min: 0.15, max: 1.25, about: 'Sideways eddies along the two trails.' },
    grit: { default: 5, min: 2, max: 9, about: 'Grains kicked loose at each scuff along a track.' },
  },
  variants: {
    sandstone: { about: 'Broad ochre wakes hang over a sunlit sandstone market.', colors: ['#dfa66c', '#885436', '#f4cd86'], params: { width: 0.66, linger: 0.84, curl: 1.15, grit: 8 } },
    sprint: { about: 'Thin, steep tracks cross in a hurry on the existing game floor.', objects: false, speed: 1.24, params: { angle: 0.86, width: 0.32, transit: 0.64, grit: 3 } },
    courtyard: { about: 'Two slow, low sweeps stir fine grit in a small courtyard.', speed: 0.8, params: { reach: 2.18, angle: 0.39, transit: 0.93, curl: 0.35, grit: 2 } },
  },
  build(fx) {
    const { reach, angle, width, transit, linger, curl, grit } = fx.p as Record<
      'reach' | 'angle' | 'width' | 'transit' | 'linger' | 'curl' | 'grit', number>;
    const calm = fx.reduced;
    const r = reach * (calm ? 0.84 : 1);
    const w = width * Math.sqrt(fx.intensity);
    const travel = calm ? 0 : transit;
    const settle = calm ? linger + 0.46 : linger;
    const delay = fx.rand.range(0.046, 0.09);
    const end = travel + settle + delay;
    fx.shape(plazaJoints, {
      name: 'paving', space: 'ground', dur: end, size: [r, r * 0.8], color: 'secondary', color2: 'primary',
      glow: 0, alpha: fx.look.solid > 0 ? 1 : 0.32,
      p: { reach: keys([0, 0], [0.18, 0.96], [0.47, 0.96], [0.86, 0]) },
    });
    for (const side of [1, -1]) {
      const rot = side === 1 ? angle : Math.PI - angle;
      const dx = Math.cos(rot), dy = Math.sin(rot);
      const at = side === 1 ? 0 : delay;
      const phase = fx.rand.range(0, 17);
      const dur = travel + settle;
      fx.shape(powderTrack, {
        name: side === 1 ? 'eastWake' : 'westWake', space: 'ground', at, dur,
        rot, size: [r * 1.12, w], color: 'core', color2: side === 1 ? 'primary' : 'accent', color3: 'secondary', glow: 0.04,
        p: { front: u => u * dur / settle, span: travel / settle, curl: calm ? curl * 0.3 : curl, phase },
      });
      // Leave small independent eddies along the wake, not a single particle source at the crossing.
      const scuffs = calm ? 5 : 12;
      for (let i = 0; i < scuffs; i++) {
        const s = (i + fx.rand.range(0.1, 0.9)) / scuffs;
        const along = r * (2 * s - 1);
        const bank = i % 2 ? -1 : 1;
        const across = w * bank * fx.rand.range(0.14, 0.53);
        const from = { shape: 'disc' as const, at: [along * dx - across * dy, along * dy + across * dx] as const, r: 0.22 * w };
        const time = at + travel * s;
        const dir = rot + bank * 1.83;
        const speed = w * (calm ? 0.24 : 1.3);
        fx.sprites({
          name: 'billows', space: 'ground', from, at: time, count: 3 * fx.intensity, sprite: 'puff',
          life: [settle * 0.57, settle * 0.96], dir, spread: 1.3, speed: [0.24 * speed, speed], drag: 2,
          size: [0.26 * w, 0.61 * w], rot: [0, 6.28], spin: [-1.5, 1.5],
          sizeOver: keys([0, 0.18], [0.25, 0.92], [0.48, 1.12], [1, 0]),
          color: ['primary', 'secondary', 'accent'], alphaOver: keys([0, 0], [0.17, 0.74], [1, 0]), glow: 0,
        });
        fx.sprites({
          name: 'grit', space: 'ground', at: time, from, count: grit * fx.intensity,
          sprite: 'mote', dir, spread: 2.3, speed: [1.1 * speed, 3.4 * speed], drag: 2.5,
          life: [settle * 0.36, settle * 0.8], size: [0.034, 0.077], sizeOver: keys([0, 0.5], [0.14, 1], [1, 0]),
          color: ['core', 'accent', 'secondary'], glow: 0.06,
        });
      }
      fx.sound('whoosh', { at, volume: 0.22, pitch: side === 1 ? 0.84 : 1.06 });
    }
  },
});
