import { defineEffect, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { billow } from '../../shapes/matter.ts';
import { droppedClub } from '../../shapes/dropped-club.ts';

// Each end has its own first touchdown and subsequent free arcs. Reconstruct
// the angle from their separation rather than rotating through the floor.
function clearance(t: number, first: number, drop: number, span: number, hop: number) {
  if (t < first) return drop * (1 - (t / first) ** 2);
  const v = (t - first) / span;
  if (v < 1) return 4 * hop * v * (1 - v);
  const w = (v - 1) / 0.55;
  return w < 1 ? 1.04 * hop * w * (1 - w) : 0;
}

export default defineEffect({
  id: 'impact.dropped-club', title: 'Dropped club bouncing with dust', category: 'impact',
  use: 'Play at ground level under a dropped weapon as its heavy head hits first and the grip slaps down after it.',
  find: {
    en: ['dropped club bouncing with dust', 'wooden cudgel hits the dirt', 'disarmed weapon clatters', 'club handle bounce', 'falling bludgeon'],
    zh: ['木棒掉落弹起扬尘', '棍棒落地', '武器脱手', '棒槌砸地弹跳'],
  },
  events: ['land', 'hit.heavy'], timing: 'once', duration: 1.6, kind: 'debris', objects: ['club'],
  extent: 1.95, extentMax: 2.55, center: [0, 0.68],
  params: {
    length: { default: 1.34, min: 0.95, max: 1.56, about: 'Club half-length in world units.' },
    heft: { default: 0.28, min: 0.21, max: 0.34, about: 'Head radius relative to the shaft length.' },
    drop: { default: 1.23, min: 0.7, max: 1.58, about: 'Starting clearance under the head.' },
    bounce: { default: 0.43, min: 0.17, max: 0.62, about: 'Peak lift after the first impact.' },
    tempo: { default: 1, min: 0.84, max: 1.15, about: 'Speed of the fall and alternating impacts.' },
    count: { default: 12, min: 6, max: 22, about: 'Dust puffs kicked out on the first blow.' },
    radius: { default: 0.27, min: 0.16, max: 0.36, about: 'Largest swelling dust lobe.' },
    spread: { default: 2.5, min: 1.5, max: 3.5, about: 'Outward speed of the two dust fans.' },
  },
  variants: {
    oak: { about: 'A broad oak head lands heavily in loose earth.', colors: ['#bf743f', '#502c29', '#f8ce83'],
      params: { heft: 0.34, bounce: 0.2, radius: 0.25, count: 19, tempo: 0.89 } },
    baton: { about: 'A short blue baton skips quickly off hard ground.', colors: ['#43bdd0', '#32305b', '#e1f4ff'],
      params: { length: 0.98, heft: 0.21, tempo: 1.15, bounce: 0.57, count: 6, radius: 0.16 } },
    ash: { about: 'A long pale club throws a wide veil of ash on landing.', colors: ['#cec7be', '#50485f', '#fdb58a'],
      params: { length: 1.54, spread: 3.45, count: 21, drop: 1.54 }, parts: { grit: { off: true } } },
  },
  build(fx) {
    const { length, heft, drop, bounce, tempo, count, radius, spread } = fx.p as Record<
      'length' | 'heft' | 'drop' | 'bounce' | 'tempo' | 'count' | 'radius' | 'spread', number>;
    const motion = fx.reduced ? 0.32 : 1;
    const tilt = 0.47 + 0.29 * fx.rand.next();
    const knot = 0.34 + 0.11 * fx.rand.next();
    const slip = (0.14 + 0.17 * fx.rand.next()) * motion;
    const rebound = bounce * motion * (0.92 + 0.15 * fx.rand.next());
    const envelope = keys([0, 0.82], [0.065, 1], [0.68, 1], [0.79, 0.84], [0.89, 0.33], [0.96, 0], [1, 0]);
    const size = (u: number) => length * envelope(u);
    const clock = (u: number) => u * 1.6 * tempo;
    const head = (u: number) => clearance(clock(u), 0.32, drop * motion, 0.33, rebound);
    const grip = (u: number) => clearance(clock(u), 0.49, (drop + tilt * length) * motion, 0.28, rebound * 0.72);
    const angle = (u: number) => Math.asin(Math.max(-0.98, Math.min(0.98,
      (heft + 0.019 - 0.11 + (head(u) - grip(u)) / Math.max(0.01, size(u))) / 1.385)));
    const x = (u: number) => slip * (1 - 2 * Math.max(0, 1 - clock(u) / 0.85) ** 2);
    const y = (u: number) => head(u) + size(u) * (heft + 0.019 - 0.575 * Math.sin(angle(u)));
    const shade = (u: number) => size(u) / (1 + 0.48 * (head(u) + grip(u)));
    fx.shape(disc, {
      name: 'shadow', space: 'ground', pos: u => [x(u), 0], size: [u => 1.08 * shade(u), u => 0.13 * shade(u)],
      color: 'dark', color2: 'dark', alpha: fx.look.solid > 0 ? 1 : 0.49, glow: 0, p: { radius: 0.93, hole: -0.1, bloom: 0 },
    });

    const contacts = [[0.32, 0.575, 1], [0.49, -0.81, 0.65], [0.65, 0.575, 0.48], [0.77, -0.81, 0.31]] as const;
    for (const [beat, end, weight] of contacts) {
      const at = beat / tempo;
      const u = at / 1.6;
      const site = x(u) + end * size(u) * Math.cos(angle(u));
      const speed = spread * Math.sqrt(weight * motion);
      const r = radius * Math.sqrt(weight) / Math.sqrt(fx.look.chunk);
      fx.sound('hit', { at, pitch: end > 0 ? 0.66 : 1.13, volume: 0.63 * weight });
      for (const side of [-1, 1]) {
        const cloud = radius * Math.sqrt(weight) * (0.86 + 0.23 * fx.rand.next());
        const bloom = (v: number) => cloud * (1 - (1 - v) ** 5) * (1 - v ** 3);
        if (weight > 0.5) fx.shape(billow, {
          name: 'dust', at, dur: 0.53 * Math.sqrt(weight),
          pos: v => [site + side * speed * 0.25 * (1 - (1 - v) ** 3), 0.035 + cloud * v * motion],
          size: [v => 1.91 * bloom(v), v => 1.24 * bloom(v)],
          color: 'core', color2: 'accent', color3: 'secondary', glow: 0,
          p: { age: v => v, light: v => 1.34 - v }, alpha: v => 0.89 * (1 - v * v),
        });
        fx.sprites({
          name: 'dust', sprite: 'puff', at, count: Math.ceil(count * weight / 2) * fx.intensity,
          from: { shape: 'point', at: [site, 0.055] }, emit: 0.055, life: [0.28, 0.54],
          dir: side > 0 ? 0.41 : Math.PI - 0.41, spread: 0.7, speed: [speed * 0.64, speed * 1.46],
          drag: 2.3, gravity: -0.72, rot: [0, 6.28], spin: [-2.4, 2.4], size: [r * 0.65, r],
          sizeOver: keys([0, 0.25], [0.23, 1], [0.56, 1.05], [1, 0]),
          color: ['core', 'accent', 'primary'], alphaOver: v => 0.94 * (1 - v * v), glow: 0.08,
        });
      }
    }
    fx.shape(droppedClub, {
      name: 'club', pos: u => [x(u), y(u)], size, color: 'primary', color2: 'secondary', color3: 'accent',
      glow: 0, p: { angle, heft, knot },
    });
    // Only the first impact at either end dislodges solid grit.
    for (const [beat, end, weight] of contacts.slice(0, 2)) {
      const at = beat / tempo;
      const u = at / 1.6;
      const site = x(u) + end * size(u) * Math.cos(angle(u));
      fx.sprites({
        name: 'grit', at, sprite: 'shard', count: Math.ceil(count * 0.7 * weight) * fx.intensity,
        from: { shape: 'point', at: [site, 0.04] }, dir: Math.PI / 2, spread: 1.92,
        speed: [1.85 * motion, spread * 1.34 * motion], gravity: 9 * motion, life: [0.16, 0.26],
        size: [0.032, 0.065], sizeOver: v => 1 - v * v, spin: [-9, 9],
        color: ['core', 'accent', 'secondary'], glow: 0.12,
      });
    }
    fx.feel({ at: 0.32 / tempo, shake: 0.13 });
  },
});
