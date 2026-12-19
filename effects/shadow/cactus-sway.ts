import { defineEffect, keys } from '../../core/index.ts';
import { desertLight, saguaro, swayFigure } from '../../shapes/cactus-sway.ts';

type Controls = 'count' | 'height' | 'swing' | 'cycles' | 'delay' | 'reach' | 'cactus' | 'sun';

export default defineEffect({
  id: 'shadow.cactus-sway',
  title: 'Shadow figures swaying among cacti',
  category: 'shadow',
  use: 'Place at ground level in a desert clearing for a group rocking in the last light of sunset.',
  find: {
    en: ['shadow figures swaying among cacti', 'swaying desert silhouettes', 'dancers between cactus shadows', 'people rocking at sunset'],
    zh: ['仙人掌间摇摆的人影', '沙漠剪影', '落日下晃动的人群', '左右摇摆的影子'],
  },
  events: ['ambient.dust'], kind: 'shadow', objects: ['figures', 'cacti', 'sand', 'sun'],
  timing: 'loop', duration: 4, release: 0.68,
  extent: 3.35, extentMax: 3.8, center: [0, 0.62],
  params: {
    count: { default: 3, min: 1, max: 4, about: 'Number of silhouettes sharing the clearing.' },
    height: { default: 2.08, min: 1.58, max: 2.5, about: 'Height of the nearest dancer in world units.' },
    swing: { default: 0.164, min: 0.055, max: 0.215, about: 'Sideways head travel as a fraction of standing height.' },
    cycles: { default: 2, min: 1, max: 3, about: 'Whole sways in four seconds.' },
    delay: { default: 0.72, min: 0.08, max: 1.45, about: 'Phase lag in radians between neighbours.' },
    reach: { default: 0.49, min: 0.26, max: 0.73, about: 'Length of each shadow relative to its caster.' },
    cactus: { default: 2.58, min: 1.85, max: 2.96, about: 'Height of the tallest saguaro.' },
    sun: { default: 0.57, min: 0.37, max: 0.64, about: 'Radius of the striped sun relative to the clearing.' },
  },
  variants: {
    solo: { about: 'A lone figure rocks from foot to foot with a long shifting shadow on bare sand.',
      params: { count: 1, height: 2.5, swing: 0.208, reach: 0.72, cycles: 1, sun: 0.46 },
      parts: { cacti: { off: true } } },
    sundown: { about: 'A pair of silhouettes sways slowly under a copper sun between tall cacti.',
      params: { count: 2, cycles: 1, cactus: 2.9, sun: 0.64, reach: 0.59, delay: 1.32 },
      colors: ['#ff9548', '#512554', '#ffdf8a'] },
    procession: { about: 'Four dancers pick up the beat together beneath a small cold moon.',
      params: { count: 4, height: 1.74, cycles: 3, swing: 0.119, delay: 0.17, cactus: 2.03, sun: 0.39 },
      colors: ['#5290c2', '#302055', '#adffea'] },
  },
  build(fx) {
    const { count, height, swing, cycles, delay, reach, cactus, sun } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const beats = fx.reduced ? 0 : Math.round(cycles);
    const amplitude = swing * (fx.reduced ? 0.55 : 1);
    const fade = { p: { visible: keys([0, 1], [0.8, 0]) }, size: keys([0, 1], [0.81, 1], [0.93, 0]) };
    const close = fx.reduced ? fade : { size: keys([0, 1], [0.12, 0.89], [0.33, 0.32], [0.48, 0]) };
    const landscape = fx.reduced ? fade : { size: keys([0, 1], [0.35, 0.98], [0.56, 0.57], [0.84, 0]) };
    const paint = { color: 'primary', color2: 'secondary', color3: 'accent', close, glow: 0 } as const;
    fx.shape(desertLight, { ...paint, name: 'sun', size: [3.56 * k, 3 * k], close: landscape, p: { light: fx.reduced ? 0.48 : 1,radius: sun, scaleY: 3, visible: 1 } });
    const depth = Math.max(3.12, 2.26 * reach * height);
    fx.shape(desertLight, { ...paint, name: 'sand', size: [3.34 * k, depth * k], close: landscape, p: { light: fx.reduced ? 0.48 : 1,ground: 1, scaleY: depth, visible: 1 } });
    const n = Math.round(count);
    for (const side of [-1, 1]) {
      const h = cactus * k * (side < 0 ? 1 : 0.84);
      fx.shape(saguaro, { ...paint, name: 'cacti', pos: [side * 2.49 * k, -0.05 * k],
        size: [0.27 * h, h], p: { visible: 1, scaleY: cactus * (side < 0 ? 1 : 0.84), base: -0.05, height: 0.98, fork: fx.rand.range(0.158, 0.196), side } });
      const gap = n === 4 ? 1.1 : n === 2 ? 1.58 : 0.71;
      fx.shape(saguaro, { ...paint, name: 'cacti', pos: [side * gap * k, 0.24 * k],
        size: [0.12 * h, 0.445 * h], p: { visible: 1, scaleY: cactus * (side < 0 ? 1 : 0.84) * 0.445, base: 0.24, height: 0.92, fork: 0.2, side: -side } });
    }
    const crowd = Array.from({ length: n }, (_, i) => {
      const index = i - (n - 1) * 0.5;
      const x = index * (n === 4 ? 1.1 : n === 2 ? 1.68 : 1.32);
      const h = height * k * (n === 4 ? 0.91 : 1) * (1 - 0.125 * Math.abs(index)) * fx.rand.range(0.95, 1.02);
      const offset = phase - delay * index + fx.rand.range(-0.1, 0.1);
      const beat = (u: number) => u * beats * Math.PI * 2 + offset;
      const lean = (u: number) => amplitude * Math.sin(beat(u));
      const lag = (u: number) => amplitude * Math.sin(beat(u) - 0.86);
      const pos = [x * k, (Math.abs(index) * 0.16 - 0.16) * k] as const;
      const size = [0.58 * h, h] as const;
      return { pos, size, p: { visible: 1, scaleY: h / Math.max(k, 0.001), base: Math.abs(index) * 0.16 - 0.16, lean, lag, reach, slant: 0.1 * x + 0.083, breadth: fx.rand.range(0.92, 1.08) } };
    });
    // Mirror the same moving skeleton through its ankles, then shear it away from the light.
    for (const person of crowd) {
      fx.shape(swayFigure, { ...paint, ...person, name: 'shadows', p: { ...person.p, cast: 1 } });
    }
    for (const person of crowd) fx.shape(swayFigure, { ...paint, ...person, name: 'figures' });
    fx.sound('sweep', { volume: 0.09, pitch: 0.64 });
  },
});
