import { defineEffect, fall } from '../../core/index.ts';
import { pitcherBead, pitcherCup, pitcherLid } from '../../shapes/pitcher-lid-bounce.ts';

type Fx = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];
const duration = 1.65;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));

function play(fx: Fx, calm: boolean) {
  const { span, depth, flex, radius, height, spring, spray, breadth } = fx.p as Record<
    'span' | 'depth' | 'flex' | 'radius' | 'height' | 'spring' | 'spray' | 'breadth', number
  >;
  // Flight time scales with inverse sqrt(gravity); the hinge itself keeps its spring rate.
  const gravity = fx.look.gravity;
  const flight = gravity > 0 ? 1 / Math.sqrt(gravity) : 1;
  const fallTime = 0.42;
  const first = gravity > 0 ? fallTime * flight : Infinity;
  const launch = first + 0.12;
  const rebound = spring * flight;
  const hop = 0.3 * flight;
  const next = launch + rebound;
  const beadLife = (t: number) => smooth((1.42 - t) / 0.2);
  const firstHit = beadLife(first);
  const nextHit = 0.54 * beadLife(next);
  const motion = calm ? 0.32 : 1;
  const scale = (u: number) => 2 * smooth(0.36 + u * 10) * smooth((0.97 - u) * 5.2);
  const swing = (t: number) => t <= 0 ? 0 : Math.sin(t * Math.PI / 0.15) * Math.exp(-6.7 * t);
  const angle = (u: number) => {
    const t = u * duration;
    return 0.255 - motion * flex * (firstHit * swing(t - first) + nextHit * swing(t - next));
  };
  // The bead follows the upper face of the rotating blade through compression and release.
  const contact = (u: number, x: number) => {
    const a = angle(u);
    const s = clamp((x + 0.78) / (span * Math.cos(a)));
    const y = depth * Math.pow(4 * s * (1 - s), 0.74) - 0.19 * s ** 5;
    return -0.385 + (x + 0.78) * Math.tan(a) + y / Math.cos(a);
  };
  const drift = 0.18 * motion;
  const travel = (t: number) => drift * clamp((t - launch) / rebound) + 0.09 * motion * clamp((t - next) / hop);
  const arc = (v: number) => 4 * clamp(v) * (1 - clamp(v));
  const bottom = (u: number) => {
    const t = u * duration;
    if (t < first) {
      // A bead that never lands evaporates in place, not down toward the shrinking pitcher.
      const retreat = firstHit ? 0 : radius * (1 + 0.29 * motion) * (1 - beadLife(t));
      return contact(u, 0) + motion * 1.1 * (1 - gravity * (t / fallTime) ** 2) + retreat;
    }
    if (t < launch) return contact(u, 0);
    const start = t < next ? launch : next;
    const end = t < next ? next : next + hop;
    const v = clamp((t - start) / (end - start));
    const y0 = contact(start / duration, travel(start));
    const y1 = contact(end / duration, travel(end));
    const y = y0 + (y1 - y0) * v + height * motion * (start === launch ? 1 : 0.31) * arc(v);
    return Math.max(contact(u, travel(t)), y);
  };
  fx.shape(pitcherCup, {
    name: 'pitcher', dur: duration, size: scale, color: 'primary', color2: 'secondary', color3: 'accent',
    p: { breadth },
  });
  fx.shape(pitcherLid, {
    name: 'lid', dur: duration, size: scale, color: 'accent', color2: 'secondary', color3: 'primary',
    p: { turn: angle, span, depth },
  });
  fx.shape(pitcherBead, {
    name: 'raindrop', dur: duration, size: u => u * duration >= 1.42 ? 0 : firstHit ? 2 * smooth((0.97 - u) * 5.2) : 2, color: 'primary', color2: 'secondary', color3: 'core',
    p: {
      horizontal: u => travel(u * duration), bottom,
      radius: u => radius * (1 - 0.18 * smooth((u * duration - first) / 0.14)) * beadLife(u * duration),
      aspect: u => {
        const t = u * duration;
        const squeeze = (at: number) => Math.exp(-(((t - at) / 0.056) ** 2));
        return 1 + motion * (0.29 * smooth((first - t) / 0.09) - 0.49 * squeeze(first + 0.046)
          + 0.28 * squeeze(launch + 0.05) - 0.36 * squeeze(next + 0.02) - 0.26 * squeeze(next + hop));
      },
      point: u => 0.65 * smooth((first - u * duration) / 0.1),
    },
  });
  for (const [at, strength] of [[first, 1], [next, 0.55]] as const) {
    const impact = strength * beadLife(at);
    if (impact > 0) {
      const x = travel(at);
      for (const side of [-1, 1]) fx.sprites({
        name: 'splash', at, sprite: 'mote', count: spray * impact * fx.intensity * 0.5,
        from: { shape: 'point', at: [x, contact(at / duration, x)] },
        dir: Math.PI / 2 + side * 0.92, spread: 0.68, speed: [2.5 * strength * motion, 5.2 * strength * motion],
        gravity: 12 * motion, life: [0.2, 0.36], size: [0.041, 0.069], sizeOver: fall(0.46),
        color: ['core', 'primary', 'accent'], glow: 0.32,
      });
      fx.sound('hit', { at, volume: 0.29 * impact, pitch: 1.55 / Math.sqrt(strength) });
    }
  }
}

export default defineEffect({
  id: 'nature.pitcher-lid-bounce',
  title: 'Raindrop bouncing on a pitcher plant lid',
  category: 'nature',
  use: 'Place at the impact point when rain flicks a hinged leaf down and the springy lid tosses the bead back up.',
  find: {
    en: ['raindrop bouncing hinged plant lid', 'pitcher plant rain splash', 'water drop rebounds on leaf', 'springy leaf catapult'],
    zh: ['雨滴在猪笼草盖上弹跳', '叶片回弹', '水珠溅起', '捕虫笼盖'],
  },
  events: ['hit.light'],
  timing: 'once', duration, extent: 2, extentMax: 2.1,
  kind: 'drops', objects: ['pitcher', 'lid'], elemental: true,
  params: {
    span: { default: 1.78, min: 1.44, max: 2.15, about: 'Length of the hinged leaf from its pin to its tip.' },
    depth: { default: 0.19, min: 0.135, max: 0.26, about: 'Fullness of the leaf on either side of the midrib.' },
    flex: { default: 0.53, min: 0.21, max: 0.68, about: 'Angular kick of the hinge as the bead strikes.' },
    radius: { default: 0.18, min: 0.125, max: 0.22, about: 'Size of the water bead before the first splash.' },
    height: { default: 0.88, min: 0.45, max: 1.28, about: 'Height of the first rebound above the leaf.' },
    spring: { default: 0.43, min: 0.32, max: 0.55, about: 'Time in seconds before the tossed bead lands again.' },
    spray: { default: 10, min: 4, max: 21, about: 'Number of small droplets flung off at impact.' },
    breadth: { default: 1, min: 0.78, max: 1.14, about: 'Width of the hanging pitcher below the leaf.' },
  },
  variants: {
    drizzle: { about: 'A small silver drop barely rocks a narrow green lid.', colors: ['#70c787', '#155654', '#bfed75'], params: { radius: 0.13, flex: 0.23, height: 0.46, spray: 4, span: 1.5 }, parts: { raindrop: { colors: '#88dcff' } } },
    deluge: { about: 'A heavy blue drop kicks the broad leaf low and throws up a fan of spray.', colors: ['#28bec8', '#234997', '#abeb55'], params: { radius: 0.22, flex: 0.68, spray: 21, span: 2.1, breadth: 1.13, depth: 0.25 } },
    nectar: { about: 'A golden bead hangs in a long arc above a crimson pitcher.', colors: ['#e35166', '#752b56', '#ffb955'], params: { spring: 0.55, height: 1.24, breadth: 0.8 }, parts: { raindrop: { colors: '#ffc233' }, splash: { colors: '#ffe89d' } } },
  },
  build(fx) { play(fx, false); },
  reduced(fx) { play(fx, true); },
});
