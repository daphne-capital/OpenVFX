import { clamp01, defineEffect, TAU } from '../../core/index.ts';
import { campLantern, campSpill, campWick } from '../../shapes/camp-lamps-out.ts';

const duration = 2.8;

function dim(t: number, end: number, span: number) {
  const v = clamp01((end - t) / span);
  return v * v * (3 - 2 * v);
}

export default defineEffect({
  id: 'light.camp-lamps-out',
  title: 'Camp lamps going out',
  category: 'light',
  use: 'Play at the center of a camp as the last watch ends and the lamps around it sputter out one by one.',
  find: {
    en: ['circle of camp lamps dying', 'ring of lanterns going out', 'campsite lights extinguished in sequence', 'oil lamps sputter and go dark', 'lights out at camp'],
    zh: ['营地的一圈灯逐盏熄灭', '一圈油灯渐次熄灭', '露营灯熄灭', '营地熄灯'],
  },
  events: ['game.over'],
  timing: 'once', duration, extent: 3.45, extentMax: 4.5,
  kind: 'glow', objects: ['lanterns'], elemental: true,
  params: {
    count: { default: 8, min: 5, max: 10, about: 'Number of lamps around the camp.' },
    radius: { default: 2.25, min: 1.95, max: 2.85, about: 'Radius of the lamp circle in world units.' },
    depth: { default: 0.65, min: 0.52, max: 0.92, about: 'Depth of the circle relative to its width.' },
    size: { default: 0.74, min: 0.54, max: 0.91, about: 'Scale of each lantern and its flame.' },
    spread: { default: 0.82, min: 0.48, max: 1.16, about: 'Width of the reflected light beneath each lamp.' },
    stagger: { default: 1.48, min: 0.38, max: 1.65, about: 'Seconds between the first and last flames going out.' },
    sputter: { default: 0.29, min: 0.06, max: 0.5, about: 'Depth of the last unsteady dips in the light.' },
    smoke: { default: 3, min: 1, max: 6, about: 'Puffs escaping each chimney as its wick goes cold.' },
  },
  variants: {
    lastWatch: { about: 'Five big amber lamps burn out slowly around a small bivouac.', colors: ['#ff982b', '#ac4c29', '#ffdf79'], params: { count: 5, size: 0.9, radius: 1.96, spread: 1.07 }, speed: 0.78 },
    coldGust: { about: 'A gust snuffs the whole low row of icy lights almost together.', colors: ['#45c2ed', '#5065bf', '#99ffef'], params: { stagger: 0.38, depth: 0.53, smoke: 6, sputter: 0.46 }, wind: 4 },
    perimeter: { about: 'Ten small sentry lamps trace a wide circle viewed from above.', params: { count: 10, radius: 2.82, depth: 0.91, size: 0.57, spread: 0.62, stagger: 1.64 } },
  },
  build(fx) {
    const { count, radius, depth, size, spread, stagger, sputter, smoke } = fx.p as Record<
      'count' | 'radius' | 'depth' | 'size' | 'spread' | 'stagger' | 'sputter' | 'smoke', number>;
    const n = Math.round(count);
    const origin = fx.rand.next() * TAU;
    const calm = fx.reduced;
    const power = Math.sqrt(fx.intensity);
    const lamps = Array.from({ length: n }, (_, i) => {
      const angle = origin - TAU * i / n;
      const z = Math.sin(angle);
      const s = size * (1 - 0.12 * z) * (0.95 + 0.1 * fx.rand.next());
      // Shorter cascades hold their light longer, keeping the last snuff near the exit.
      const end = 2.06 - stagger * (1 - i / (n - 1));
      const phase = TAU * fx.rand.next();
      const heat = (t: number) => {
        const wave = 0.5 + 0.5 * Math.cos(phase + 16 * t);
        const dip = calm ? 0 : sputter * wave * (0.35 + 0.65 * dim(end - t, 0.6, 0.44));
        return dim(t, end, 0.34) * (1 - dip);
      };
      const clear = (u: number) => dim(u * duration, 2.57 + 0.13 * i / (n - 1), 0.42);
      const sway = (u: number) => calm ? 0 : Math.sin(phase + u * duration * 12) * sputter;
      return { x: radius * Math.cos(angle), y: radius * depth * z, s, end, heat, clear, sway, i };
    });

    // Keep adjacent lamps in a tight rectangle, including a singleton for odd counts.
    const pairs = Array.from({ length: Math.ceil(n / 2) }, (_, j) => {
      const a = lamps[2 * j]!;
      const b = lamps[2 * j + 1] ?? a;
      const dx = (b.x - a.x) / 2, dy = (b.y - a.y) / 2;
      const s = Math.max(a.s, b.s);
      const box = (rx: number, ry: number) => {
        const w = Math.abs(dx) + s * rx, h = Math.abs(dy) + s * ry;
        return {
          pos: [a.x + dx, a.y + dy] as const, size: [w, h] as const,
          p: { w, h, dx, dy, sa: a.s, sb: a === b ? 0 : b.s,
            heatA: (u: number) => a.heat(u * duration), heatB: (u: number) => b.heat(u * duration) },
        };
      };
      return { a, b, box };
    });
    for (const { box, b } of pairs) {
      const { pos, size, p } = box(1.66, 1.66);
      fx.shape(campSpill, {
        name: 'pools', dur: duration, pos, size, alpha: u => dim(u * duration, b.end, 0.15),
        color: 'secondary', color2: 'accent', color3: 'primary', glow: 0.56,
        p: { ...p, spread, valueA: power, valueB: power },
      });
    }
    for (const { a, b, box } of pairs) {
      const { pos, size, p } = box(0.51, 0.94);
      fx.shape(campLantern, {
        name: 'lanterns', dur: duration, pos, size, alpha: u => dim(u * duration, 2.71, 0.09),
        color: 'secondary', color2: 'accent', color3: 'primary',
        p: { ...p, valueA: a.clear, valueB: b.clear }, glow: 0,
      });
      fx.shape(campWick, {
        name: 'flames', dur: duration, pos, size, alpha: u => dim(u * duration, b.end, 0.09),
        color: 'core', color2: 'accent', color3: 'primary', glow: 0.86,
        p: { ...p, valueA: a.sway, valueB: b.sway },
      });
    }
    for (const { x, y, s, end, i } of lamps) {
      fx.sprites({
        name: 'smoke', at: end - 0.05, emit: 0.09, count: smoke * fx.intensity, life: [0.31, 0.47],
        from: { shape: 'point', at: [x, y + 0.54 * s] }, sprite: 'puff',
        gravity: -8.4 * s, speed: [0.08, 0.53], drag: 0.7, size: [0.15 * s, 0.24 * s],
        sizeOver: u => 0.55 + u, alphaOver: u => 0.9 * (1 - u * u), material: 'smoke',
        color: ['dark', 'secondary', 'primary'], glow: 0,
      });
      fx.sound('pop', { at: end - 0.05, pitch: 0.98 - 0.42 * i / n, volume: 0.16 });
    }
  },
});
