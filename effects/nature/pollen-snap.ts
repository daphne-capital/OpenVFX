import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { pollenBundle, snapCorolla } from '../../shapes/pollen-snap.ts';

export default defineEffect({
  id: 'nature.pollen-snap',
  title: 'Flower pollen snap',
  category: 'nature',
  use: 'Place at the throat of a flower trap and aim along its shot as the petals snap pollen packets forward.',
  find: {
    en: ['flower snapping pollen packets forward', 'pollen volley', 'flower shooting clumps of pollen', 'plant trap attack', 'snapping blossom'],
    zh: ['花朵弹射花粉团', '花粉齐射', '花瓣猛合喷出花粉', '植物陷阱攻击'],
  },
  events: ['attack.shoot', 'projectile.fire'],
  timing: 'once', duration: 1.05, elemental: true,
  center: [1.02, 0], extent: 2.23, extentMax: 2.95,
  kind: 'spray', objects: ['stem', 'petals', 'anther'],
  params: {
    radius: { default: 0.95, min: 0.62, max: 1.2, about: 'Size of the blossom and its bending stalk.' },
    windup: { default: 0.21, min: 0.14, max: 0.28, about: 'Seconds spent drawing back before release.' },
    count: { default: 5, min: 3, max: 7, about: 'Number of pollen packets flung by the flower.' },
    reach: { default: 2.7, min: 1.7, max: 3.45, about: 'Forward range of the leading packet in units.' },
    spread: { default: 0.78, min: 0.36, max: 1.2, about: 'Full angle of the pollen fan in radians.' },
    packetSize: { default: 0.18, min: 0.12, max: 0.24, about: 'Radius of a packet before the grains scatter.' },
    grains: { default: 24, min: 8, max: 48, about: 'Loose grains shaken out behind the volley.' },
  },
  variants: {
    sunflower: {
      about: 'A wide golden fan of small pollen clusters for a spreading attack.',
      colors: ['#ffb533', '#ad4931', '#ffdf54', '#fff7bf'], params: { count: 7, spread: 1.17, packetSize: 0.14, grains: 42 },
    },
    dart: {
      about: 'A small bud flicks three heavy packets down a narrow lane.',
      params: { radius: 0.7, count: 3, windup: 0.14, reach: 3.4, spread: 0.38, packetSize: 0.22 },
    },
    nightshade: {
      about: 'A large violet flower draws back slowly and sprays poisonous green pollen at close range.',
      colors: ['#d378ff', '#6732ab', '#b3ef59', '#ffffbf'], params: { radius: 1.18, reach: 1.9, windup: 0.28, grains: 46 },
    },
  },
  build(fx) {
    const { radius, windup, count, reach, spread, packetSize, grains } = fx.p as Record<
      'radius' | 'windup' | 'count' | 'reach' | 'spread' | 'packetSize' | 'grains', number>;
    const calm = fx.reduced;
    const r = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.next() * 0.88;
    const bloomTime = windup + 0.56;
    const snap = windup / bloomTime;
    const scale = keys([0, 0.38], [0.12, 1], [0.65, 1], [0.82, 0.76], [1, 0]);
    const bend = keys([0, 0], [snap - 0.09, -0.32], [snap, 0.16], [snap + 0.12, -0.13], [0.64, 0], [1, 0]);
    const fold = keys([0, 0.18], [snap - 0.09, 0], [snap, 1], [snap + 0.08, 0.85], [0.6, 0.05], [1, 0.36]);
    const neck = (u: number) => r * scale(u) * bend(u) * (calm ? 0.22 : 1);
    const cup = (u: number) => fold(u) * (calm ? 0.32 : 1);

    // Flex from a fixed root, keeping the throat and the top of the stalk together.
    fx.ribbon({
      name: 'stem', dur: bloomTime, color: ['secondary', 'primary', 'secondary'],
      path: (s, u) => [r * scale(u) * (-0.48 - 0.19 * Math.sin(Math.PI * s) + 0.36 * s) + neck(u) * s * s,
        -1.14 * r * scale(u) * (1 - s)],
      width: u => 0.13 * r * scale(u), taper: s => 0.35 + 0.65 * Math.sin(1.9 * s), segments: 12,
    });
    fx.ribbon({
      name: 'stem', dur: bloomTime, color: ['secondary', 'primary', 'accent'],
      path: (s, u) => [(-0.59 + 0.67 * s) * r * scale(u) + 0.04 * neck(u),
        (-0.9 + 0.32 * s + 0.09 * Math.sin(3.14 * s)) * r * scale(u)],
      width: u => 0.22 * r * scale(u), taper: s => Math.sin(Math.PI * s), segments: 10,
    });
    fx.shape(snapCorolla, {
      name: 'petals', dur: bloomTime, size: u => r * scale(u), pos: u => [neck(u), 0],
      color: 'primary', color2: 'secondary', color3: 'core', p: { fold: cup, phase },
    });
    const throat = (u: number) => neck(u) + 0.12 * r * scale(u) * cup(u);
    const load = keys([0, 0.23], [snap - 0.05, 0.36], [snap + 0.08, 0.14], [1, 0.17]);
    fx.shape(pollenBundle, {
      name: 'anther', dur: bloomTime, size: u => r * scale(u) * load(u),
      pos: u => [throat(u), 0], rot: phase,
      color: 'accent', color2: 'secondary', color3: 'core',
    });

    // Successive packets peel off the anther in different lanes. The wake follows
    // the same path as its grain cluster, even when wind blows the free dust away.
    const n = Math.round(count);
    const mouth = throat(snap);
    const distance = reach * (calm ? 0.56 : 1);
    for (let i = 0; i < n; i++) {
      const lane = i / (n - 1) - 0.5;
      const angle = spread * (lane + (fx.rand.next() - 0.5) * 0.07);
      const length = distance * (1 - 0.44 * Math.abs(lane) - 0.08 * fx.rand.next());
      const at = windup + 0.012 * ((i * 3) % 7);
      const dur = 0.46 + 0.1 * fx.rand.next();
      const size = packetSize * (0.85 + 0.3 * fx.rand.next()) * Math.sqrt(fx.intensity);
      const spin = fx.rand.angle();
      const launch = throat(at / bloomTime);
      const track = (u: number): [number, number] => {
        const d = length * ease.out(u);
        return [launch + d * Math.cos(angle), d * Math.sin(angle)];
      };
      // Leave clear air between the leading streaks in a dense fan.
      if (n <= 5 || i % 2 === 0) {
        fx.ribbon({
          name: 'wakes', at, dur, segments: 7, color: ['secondary', 'primary', 'accent'],
          path: (s, u) => track(u - (1 - s) * Math.min(u, 0.27)),
          width: u => size * 0.92 * fall(0.32)(u), taper: s => s, glow: 0.28,
        });
      }
      fx.shape(pollenBundle, {
        name: 'packets', at, dur, pos: track, size: u => size * fall(0.59, ease.smooth)(u),
        rot: u => spin + u * (calm ? 0.15 : 2.4), color: 'accent', color2: 'primary', color3: 'core', glow: 0.18,
      });
    }
    fx.sprites({
      name: 'dust', at: windup, emit: 0.095, count: grains * fx.intensity, sprite: 'mote',
      from: { shape: 'disc', at: [mouth, 0], r: 0.11 * r }, dir: 0, spread: spread * 1.6,
      life: [0.29, 0.63], speed: [1.1 * distance, 3.1 * distance], drag: 3.8, gravity: 2.2,
      size: [0.038, 0.064], sizeOver: fall(0.2), color: ['accent', 'primary', 'secondary'], glow: 0.55,
    });
    fx.sound('hit', { at: windup, volume: 0.48 });
    fx.feel({ at: windup, shake: 0.06 });
  },
});
