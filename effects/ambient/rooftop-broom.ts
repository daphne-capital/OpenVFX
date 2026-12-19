import { defineEffect, TAU } from '../../core/index.ts';
import { boundBroom, charmGlint, dormerRoof } from '../../shapes/rooftop-broom.ts';

export default defineEffect({
  id: 'ambient.rooftop-broom',
  title: 'Broom hovering above a rooftop',
  category: 'ambient',
  use: 'Place in the air between the roof ridge and an enchanted broom waiting for its rider.',
  find: {
    en: ['floating broom bobbing above rooftop', 'hovering broomstick', 'witch broom idle', 'flying broom over a tiled roof', 'enchanted broom levitating by chimney'],
    zh: ['屋顶上方上下浮动的扫帚', '悬浮的飞天扫帚', '女巫扫把', '瓦屋顶上空的魔法扫帚', '烟囱旁漂浮的扫帚'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 4, release: 0.65,
  extent: 2.1, extentMax: 2.7,
  kind: 'motes', objects: ['roof', 'broom'],
  params: {
    length: { default: 1.82, min: 1.33, max: 2.13, about: 'Half length of the broom including the flared straw.' },
    height: { default: 0.78, min: 0.62, max: 1.06, about: 'Resting height of the handle above the play point.' },
    bob: { default: 0.29, min: 0.08, max: 0.41, about: 'Travel above and below the resting height.' },
    rock: { default: 0.12, min: 0.025, max: 0.21, about: 'Angle in radians the handle rocks through on each side.' },
    fan: { default: 0.18, min: 0.12, max: 0.225, about: 'Spread of the loose straw at the end of the broom.' },
    pitch: { default: 1, min: 0.73, max: 1.08, about: 'Height of the roof ridge relative to its eaves.' },
    count: { default: 7, min: 3, max: 11, about: 'Number of glints suspended around the broom.' },
    glintSize: { default: 0.145, min: 0.09, max: 0.22, about: 'Radius of each glint when it shines brightest.' },
  },
  variants: {
    harvest: { about: 'A broad honey straw broom waits above terracotta tiles at dusk.',
      colors: ['#ffbd54', '#73364d', '#fff4af'], params: { fan: 0.223, bob: 0.15, count: 4 }, speed: 0.76 },
    moonrise: { about: 'A high silver broom rocks among bright stars over a slate roof.',
      colors: ['#86b6ff', '#4c337b', '#faf1ff'], params: { height: 1.04, count: 11, glintSize: 0.21, pitch: 0.8 } },
    impatient: { about: 'A short broom bounces sharply as if eager to take off.',
      params: { length: 1.38, bob: 0.41, rock: 0.205, fan: 0.15 }, speed: 1.43 },
  },
  build(fx) {
    const { length, height, bob, rock, fan, pitch, count, glintSize } = fx.p as Record<
      'length' | 'height' | 'bob' | 'rock' | 'fan' | 'pitch' | 'count' | 'glintSize', number>;
    const phase = fx.rand.range(0, TAU);
    const motion = fx.reduced ? 0.16 : 1;
    const wave = (u: number) => TAU * 2 * u + phase;
    const lift = (u: number) => height + motion * bob * Math.sin(wave(u));
    const drift = (u: number) => motion * 0.14 * Math.sin(TAU * u + phase);
    const tilt = (u: number) => 0.17 + motion * rock * Math.cos(wave(u) - 0.36);
    const close = { size: (v: number) => Math.max(0, 1 - v * 1.26) ** 2 };
    fx.shape(dormerRoof, {
      name: 'roof', pos: [0, -1.1], size: [1.87, 0.7], close,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { pitch, tiles: 7 },
    });
    fx.shape(boundBroom, {
      name: 'broom', pos: u => [drift(u), lift(u)], size: [length, 0.4 * length], rot: tilt, close,
      color: 'accent', color2: 'secondary', color3: 'primary', glow: 0.04,
      p: { fan, grain: fx.rand.range(0, 1), curl: u => motion * 0.04 * Math.cos(wave(u) - 0.85) },
    });
    const n = Math.max(3, Math.min(14, Math.round(count * Math.sqrt(fx.intensity))));
    for (let i = 0; i < n; i++) {
      const a = TAU * (i + fx.rand.range(0.08, 0.92)) / n;
      const x = 0.86 * length * Math.cos(a);
      const brush = Math.max(0, -x / length - 0.28);
      const y = (0.36 + 0.26 * Math.abs(Math.sin(a)) + brush * fan * length) * Math.sign(Math.sin(a)) - 0.24 * brush;
      const offset = fx.rand.range(0, TAU);
      const pixel = fx.look.theme.pixel > 0;
      const radius = glintSize * fx.rand.range(0.76, 1.2) * (pixel ? 1.22 : 1);
      fx.shape(charmGlint, {
        name: 'glints', color: i % 2 ? 'accent' : 'primary', color2: 'core', glow: 0.63,
        // Extinguish the pin lights first rather than leaving isolated pixels around the shrinking broom.
        close: { size: v => Math.max(0, 1 - 3 * v), alpha: v => Math.max(0, 1 - 3 * v) ** 2 },
        pos: u => [drift(u) + x + 0.09 * motion * Math.cos(TAU * u + offset),
          lift(u) + y + x * Math.sin(tilt(u)) + 0.07 * motion * Math.sin(wave(u) + offset)],
        size: u => 1.55 * radius * (0.65 + 0.35 * motion * Math.cos(wave(u) + offset)),
      });
    }
    fx.sound('wind', { loop: true, volume: 0.08 });
  },
});
