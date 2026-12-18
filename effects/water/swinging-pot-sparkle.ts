import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { slingJar, slingWater, waterTwinkle } from '../../shapes/swinging-pot-sparkle.ts';

const duration = 2.4;

function swinging(calm: boolean) {
  return function build(fx: Fx) {
    const { radius, swing, pace, gap, depth, sparkle, drops, cord } = fx.p as Record<
      'radius' | 'swing' | 'pace' | 'gap' | 'depth' | 'sparkle' | 'drops' | 'cord', number>;
    const k = Math.sqrt(fx.intensity);
    const appear = keys([0, 0], [0.11, 1], [0.78, 1], [0.94, 0]);
    const phase = fx.rand.angle() * 0.04;
    const motion = calm ? 0.16 : 1;
    for (const side of [-1, 1]) {
      const r = radius * (side === -1 ? 1 : 0.91);
      const delay = (side + 1) * 0.17 + phase;
      const arc = (u: number) => u * pace * Math.PI * 2 - delay;
      const angle = (u: number) => Math.sin(arc(u)) * swing * motion * (1 - 0.46 * u);
      const scale = (u: number) => k * appear(u);
      // The cords meet at a fixed pivot; each point on the jar rides the same arc.
      const point = (u: number, x: number, y: number): [number, number] => {
        const a = angle(u);
        const dx = x * r, dy = y * r * depth - 1.58;
        return [(side * gap + dx * Math.cos(a) - dy * Math.sin(a)) * scale(u),
          (1.16 + (side === 1 ? 0.18 : 0) + dy * Math.cos(a) + dx * Math.sin(a)) * scale(u)];
      };
      for (const edge of [-1, 1]) {
        fx.ribbon({ name: 'cords', dur: duration * 0.94, color: ['accent', 'secondary', 'accent'],
          width: t => cord * scale(t * 0.94), taper: s => 1 + 0.58 * Math.pow(Math.abs(2 * s - 1), 8),
          path: (s, t) => {
            const u = t * 0.94;
            const [x, y] = point(u, edge * 0.68, 0.32);
            return [x + s * (side * gap * scale(u) - x), y + s * ((side === 1 ? 1.34 : 1.16) * scale(u) - y)];
          },
        });
      }
      fx.shape(slingJar, { name: 'pots', dur: duration, pos: u => point(u, 0, 0), rot: angle,
        size: u => r * scale(u), color: 'accent', color2: 'secondary', color3: 'primary', glow: 0, p: { depth } });
      fx.shape(slingWater, { name: 'water', dur: duration, pos: u => point(u, 0, 0.49), rot: angle,
        size: [u => r * 0.804 * scale(u), u => r * depth * 0.2484 * scale(u)],
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0.15,
        p: { tilt: u => 0.28 * Math.cos(arc(u)) * motion, sweep: u => 2 * arc(u) * motion } });
      for (let i = 0; i < 3; i++) {
        const offset = phase + i * 2.094 + side * 0.54;
        const x = (i - 1) * 0.44;
        const peak = sparkle * r * (i === 1 ? 0.78 : 0.58);
        fx.shape(waterTwinkle, { name: 'glints', dur: duration,
          pos: u => point(u, x + motion * 0.1 * Math.cos(arc(u) + offset), 0.69 + 0.065 * Math.sin(offset)),
          rot: u => 0.18 * Math.sin(arc(u) + offset) * motion,
          size: u => peak * scale(u) * (calm ? 0.62 : 0.18 + 0.82 * Math.pow(0.5 + 0.5 * Math.cos(arc(u) * 2 + offset), 2)),
          color: 'core', color2: 'primary', glow: 0.74, p: { waist: 0.093 } });
      }
      const lastTurn = Math.floor(0.73 * 2 * pace - 0.5 - delay / Math.PI);
      for (let j = 0; j <= lastTurn; j++) {
        const u = (0.5 * Math.PI + j * Math.PI + delay) / (2 * Math.PI * pace);
        const right = j % 2 === 0;
        fx.sprites({ name: 'droplets', at: duration * u, count: Math.round(drops * fx.intensity),
          from: { shape: 'point', at: point(u, right ? 0.56 : -0.56, 0.54) },
          sprite: 'mote', dir: right ? 1.07 : Math.PI - 1.07, spread: 0.82,
          speed: [1.3 * k * motion, 2.7 * k * motion], gravity: 11 * k * motion, drag: 1.1,
          life: [0.28, 0.48], size: [0.046 * k, 0.09 * k], sizeOver: keys([0, 0.45], [0.26, 1], [1, 0]),
          color: ['core', 'primary', 'secondary'], glow: 0.52 });
      }
    }
    fx.sound('water', { at: 0.16, volume: 0.28 });
  };
}

export default defineEffect({
  id: 'water.swinging-pot-sparkle', title: 'Swinging water pots sparkle', category: 'water',
  use: 'Place between two hanging pots when a jolt sends bright reflections skating across their water and shakes droplets over the rims.',
  find: {
    en: ['swinging water pots sparkle', 'glints on swinging jars', 'sparkling water spilling from hanging pots', 'suspended pottery slosh'],
    zh: ['摇摆水罐闪光', '吊罐水面波光', '陶罐晃动溅出水珠', '悬挂水壶闪烁'],
  },
  events: ['water.splash'], timing: 'once', duration, extent: 2.42, extentMax: 3.0,
  kind: 'glints', objects: ['cords', 'pots'], elemental: true,
  params: {
    radius: { default: 0.86, min: 0.65, max: 0.95, about: 'Size of both jars and the reflections across their mouths.' },
    swing: { default: 0.34, min: 0.13, max: 0.49, about: 'Initial swing angle in radians before the jars settle.' },
    pace: { default: 1.92, min: 1.44, max: 2.48, about: 'Number of swings during the play.' },
    gap: { default: 0.96, min: 0.88, max: 1.22, about: 'Distance of either cord pivot from the centre.' },
    depth: { default: 0.98, min: 0.76, max: 1.06, about: 'Height of each jar relative to its width.' },
    sparkle: { default: 1, min: 0.62, max: 1.38, about: 'Length of the star rays reflected in the water.' },
    drops: { default: 6, min: 2, max: 12, about: 'Droplets shed by each pot as it reverses direction.' },
    cord: { default: 0.092, min: 0.056, max: 0.14, about: 'Thickness of the suspension cords.' },
  },
  variants: {
    moonlit: { about: 'Small silver glints drift over deep blue jars on a quiet night.',
      colors: ['#67dff5', '#26336a', '#5075b4', '#fffde4'], speed: 0.74, params: { swing: 0.15, sparkle: 0.74, drops: 2 } },
    festival: { about: 'Bright turquoise water flashes above copper pottery as the jars swing wide.',
      colors: ['#5ef7e8', '#622859', '#e57432', '#fffbc4'], params: { swing: 0.46, sparkle: 1.36, drops: 11, gap: 1.14 } },
    shallow: { about: 'Low, broad water bowls rock quickly on thick carrying ropes.',
      params: { radius: 0.93, depth: 0.76, cord: 0.088, pace: 2.4, gap: 1.06 }, speed: 1.18 },
  },
  build: swinging(false), reduced: swinging(true),
});
