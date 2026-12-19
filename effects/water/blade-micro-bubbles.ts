import { defineEffect, ease, fade } from '../../core/index.ts';
import { bladeGlint, bladePearl, wetBlade } from '../../shapes/blade-micro-bubbles.ts';

type Params = 'count' | 'length' | 'width' | 'radius' | 'spread' | 'sweep' | 'highlight' | 'angle';

export default defineEffect({
  id: 'water.blade-micro-bubbles',
  title: 'Glinting micro bubbles on a blade',
  category: 'water',
  use: 'Center on a submerged sword as it takes a water enchantment, or hide the blade to coat an existing weapon.',
  find: {
    en: ['glinting micro bubbles on blade', 'tiny air bubbles clinging to a sword', 'submerged blade sparkle', 'wet steel', 'water enchantment'],
    zh: ['剑刃上的微小气泡', '水下剑身闪光', '附着在刀刃上的气泡', '水附魔'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: 1.8, extent: 2.22, extentMax: 2.85,
  elemental: true, kind: 'bubbles', objects: ['blade'],
  params: {
    count: { default: 18, min: 9, max: 26, about: 'Number of tiny bubbles growing along the two bevels.' },
    length: { default: 2.1, min: 1.6, max: 2.65, about: 'Half length of the weapon in units, including its grip.' },
    width: { default: 0.65, min: 0.48, max: 0.86, about: 'Half span of the guard, also setting the breadth of the blade.' },
    radius: { default: 0.155, min: 0.09, max: 0.19, about: 'Radius of the largest attached bubbles in units.' },
    spread: { default: 1, min: 0.32, max: 1.12, about: 'Distance of the bubble trails from the midrib in blade half widths.' },
    sweep: { default: 0.42, min: 0.26, max: 0.56, about: 'Share of the play the reflection takes to travel from guard to point.' },
    highlight: { default: 0.29, min: 0.16, max: 0.43, about: 'Reach of a four-point reflection in units.' },
    angle: { default: 0.57, min: 0, max: 1.57, about: 'Inclination of the blade in radians above the horizontal.' },
  },
  variants: {
    rapier: { about: 'A slim, upright duelling blade with a fine line of pinprick bubbles.', params: { angle: 1.38, length: 2.56, width: 0.48, radius: 0.09, spread: 0.45 } },
    seaFoam: { about: 'Bunched aqua bubbles on the broad bevels of a short diving knife.', colors: ['#53dbcc', '#125988', '#a7fff4', '#ffffff'], params: { length: 1.7, width: 0.84, radius: 0.15, count: 25, spread: 1 } },
    moonlit: { about: 'A slow silver glint crossing a few large beads on a nearly horizontal violet sword.', colors: ['#9691ed', '#41377e', '#8ee6ff', '#ffffff'], params: { angle: 0.12, count: 10, radius: 0.155, highlight: 0.4, sweep: 0.55 }, speed: 0.8 },
  },
  build(fx) {
    const { count, length, width, radius, spread, sweep, highlight, angle } = fx.p as Record<Params, number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced === true;
    const open = fade(0.12, 0.24);
    const scale = (u: number) => ease.outCubic(open(u)) * Math.min(1, Math.max(0, (0.95 - u) / 0.16));
    const light = (u: number) => (u - 0.22) / sweep;
    fx.shape(wetBlade, {
      name: 'blade', size: [u => length * 1.16 * scale(u), u => width * 1.16 * scale(u)], rot: angle,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { sweep: calm ? 0.53 : light },
    });

    // Pull the smaller beads toward a neighbouring glint, leaving gaps between clusters.
    const n = Math.round(count * k);
    const room = Math.min(1, Math.sqrt(18 * length / (n * 2.1)));
    const c = Math.cos(angle), s = Math.sin(angle);
    const beads: { x: number; y: number; bead: (u: number) => number; flicker: (u: number) => number }[] = [];
    for (let i = 0; i < n; i++) {
      const offset = i % 3 === 1 ? -0.29 : i % 3 === 2 ? 0.29 : 0;
      const t = 0.055 + 0.86 * (i + offset + 0.12 + 0.76 * fx.rand.next()) / n;
      const x = (1.52 * t - 0.57) * length;
      const h = Math.min(1 - t * 0.22, (1 - t) * 3.9);
      const y = (i % 2 ? -1 : 1) * h * width * 0.47 * spread * (0.42 + 0.66 * fx.rand.next());
      const px = x * c - y * s, py = x * s + y * c;
      const r = radius * (i % 3 === 0 ? 1 : 0.37 + 0.43 * fx.rand.next()) * Math.sqrt(k) * room;
      const peak = 0.22 + sweep * t;
      const start = 0.085 + t * 0.16 + fx.rand.next() * 0.055;
      const pop = Math.max(peak + 0.1, 0.59 + t * 0.14 + fx.rand.next() * 0.09);
      const flicker = (u: number) => Math.max(0, 1 - Math.abs(u - peak) / (calm ? 0.22 : 0.092));
      const grow = (u: number) => ease.outCubic(Math.min(1, Math.max(0, (u - start) / 0.14)));
      const shrink = (u: number) => ease.smooth(Math.max(0, Math.min(1, (pop - u) / 0.082)));
      const bead = (u: number) => r * grow(u) * shrink(u) * (1 + (calm ? 0 : 0.17) * flicker(u));
      beads.push({ x: px, y: py, bead, flicker });
      if (i % 3 === 2 || i === n - 1) {
        // Three neighbours share a small square, with their positions and radii in its local units.
        const group = beads.slice(i - i % 3);
        const xs = group.map(b => b.x), ys = group.map(b => b.y);
        const mx = (Math.min(...xs) + Math.max(...xs)) / 2;
        const my = (Math.min(...ys) + Math.max(...ys)) / 2;
        const box = Math.max(Math.max(...xs) - mx, Math.max(...ys) - my) + 1.5 * radius * Math.sqrt(k) * room;
        const p: Record<string, number | ((u: number) => number)> = {};
        group.forEach((b, j) => {
          const key = 'abc'[j]!;
          p[key + 'x'] = (b.x - mx) / box;
          p[key + 'y'] = (b.y - my) / box;
          p[key + 'r'] = u => b.bead(u) / (0.84 * box);
          p[key + 'g'] = b.flicker;
        });
        fx.shape(bladePearl, {
          name: 'bubbles', pos: u => [mx * scale(u), my * scale(u)], size: u => box * scale(u),
          color: 'accent', color2: 'secondary', color3: 'core', glow: 0, p,
        });
      }
    }
    for (let i = 0; i < n; i += 3) {
      const { x: px, y: py, flicker, bead } = beads[i]!;
      const r = radius * Math.sqrt(k) * room;
      fx.shape(bladeGlint, {
        name: 'glints', pos: u => [(px - r * 0.39) * scale(u), (py + r * 0.47) * scale(u)], rot: angle * 0.33,
        size: u => highlight * k * scale(u) * ease.smooth(flicker(u)) * bead(u) / r * (calm ? 0.52 : 1),
        color: 'accent', color2: 'core', glow: 0.85,
      });
    }
    fx.sound('bubble', { at: 0.21, volume: 0.32 });
    fx.sound('shimmer', { at: 0.22 * fx.duration, volume: 0.23 });
  },
});
