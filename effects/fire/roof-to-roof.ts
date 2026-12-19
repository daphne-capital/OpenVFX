import { defineEffect, ease, keys, materialShape } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { gabledHouse, roofFlame } from '../../shapes/gabled-house.ts';

export default defineEffect({
  id: 'fire.roof-to-roof', title: 'Fire spreading from house to house', category: 'fire',
  use: 'Place at street level under the middle house when flying embers set successive rooftops alight.',
  find: {
    en: ['fire passing house to house', 'roof to roof fire spread', 'flames jumping between buildings',
      'burning village', 'neighbouring houses catch fire', 'firebrand ignites the next roof'],
    zh: ['火势从一栋房子蔓延到另一栋', '屋顶接连起火', '火烧连营', '村庄大火', '飞火引燃邻屋'],
  },
  kind: 'flame', objects: ['houses'], elemental: true, events: ['projectile.fire'],
  timing: 'once', duration: 3.4, center: [0, 1.72], extent: 3.55, extentMax: 4.4,
  params: {
    spacing: { default: 2.36, min: 2.1, max: 3, about: 'Distance between neighbouring roof ridges.' },
    height: { default: 1.12, min: 0.72, max: 1.38, about: 'Height of the houses relative to their width.' },
    blaze: { default: 1.06, min: 0.66, max: 1.42, about: 'Size of the fire that grows on each roof.' },
    interval: { default: 0.94, min: 0.66, max: 1.08, about: 'Seconds between one roof catching and the next.' },
    arc: { default: 1.08, min: 0.48, max: 1.65, about: 'Height of the firebrand above the line between ridges.' },
    brand: { default: 0.19, min: 0.13, max: 0.28, about: 'Radius of the burning coal and its trailing flame.' },
    sparks: { default: 17, min: 6, max: 32, about: 'Number of windblown sparks from each ignition.' },
  },
  variants: {
    firestorm: { about: 'A fast orange blaze sweeps through a tight row of cottages.', colors: ['#ff7927', '#ab2e22', '#ffd538'],
      params: { spacing: 2.1, interval: 0.68, blaze: 1.35, sparks: 32, arc: 0.69 } },
    strays: { about: 'Isolated coals sail high between widely separated low roofs.',
      params: { spacing: 2.94, height: 0.83, interval: 1.08, arc: 1.62, brand: 0.26, blaze: 0.77, sparks: 8 } },
    ghostTown: { about: 'Pale green witch fire climbs tall gables with no flying sparks.',
      colors: ['#2fe7ae', '#443681', '#ceff64'], params: { height: 1.36, arc: 0.54, brand: 0.14 }, parts: { sparks: { off: true } } },
  },
  build(fx) {
    const { spacing, height, blaze, interval, arc, brand, sparks } = fx.p as
      Record<'spacing' | 'height' | 'blaze' | 'interval' | 'arc' | 'brand' | 'sparks', number>;
    const calm = fx.reduced;
    const power = Math.sqrt(fx.intensity);
    const roofs = Array.from({ length: 3 }, (_, i) => {
      const h = height * ((i === 1 ? 1.12 : 0.93) + 0.1 * (fx.rand.next() - 0.5));
      return { x: (i - 1) * spacing, y: 1.49 * h, h, at: 0.18 + i * interval };
    });
    const street = keys([0, 0], [0.05, 1], [0.87, 1], [0.965, 0]);
    for (const [i, { x, y, h, at }] of roofs.entries()) {
      const fireEnd = 2.86 + i * 0.085;
      const dur = fireEnd - at;
      const heat = (t: number) => Math.max(0, Math.min(1, (t - at) / 0.18, (fireEnd - t) / 0.4));
      fx.shape(gabledHouse, {
        name: 'houses', pos: u => [x, 0.84 * h * street(u)], size: [u => 1.35 * street(u), u => 1.35 * h * street(u)],
        color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
        p: { side: i === 2 ? -1 : 1, heat: u => heat(u * fx.duration) },
      });
      // Start at the ridge and run down both pitches. Each tongue keeps its foot on the tiles.
      for (const side of [0, -1, 1]) {
        const lag = side === 0 ? 0 : 0.14 + 0.1 * fx.rand.next();
        const phase = fx.rand.angle();
        const radius = blaze * power * (side === 0 ? 1 : 0.63 + 0.13 * fx.rand.next());
        const life = dur - lag;
        const rise = Math.min(0.32, life * 0.34);
        const decay = Math.min(0.46, life * 0.48);
        const size = (u: number) => {
          const t = u * life;
          const ripple = calm ? 1 : 1 + 0.095 * Math.sin(phase + t * 12);
          return radius * ripple * ease.outCubic(Math.min(1, t / rise)) * Math.min(1, (life - t) / decay);
        };
        fx.shape(roofFlame, {
          name: 'flames', at: at + lag, dur: life, ...materialShape('fire'), glow: 0.5,
          size: [u => 0.94 * size(u), u => 1.08 * size(u)], pos: u => [x + side * 0.44, y - Math.abs(side) * h * 0.33 + 0.69 * size(u)],
          p: { speed: calm ? 0.19 : 1.52 + 0.45 * fx.rand.next(), sway: calm ? 0.14 : 0.88 },
        });
      }
      fx.sprites({
        name: 'sparks', at, count: sparks * fx.intensity, emit: dur - 0.52, life: [0.32, 0.57],
        from: { shape: 'point', at: [x, y] }, sprite: 'spark', gravity: -3.4, dir: 1.36, spread: 1.32,
        speed: calm ? 0.55 : [1.1, 2.9], drag: 1.2, size: [0.039, 0.072], aspect: [1.2, 2.4],
        sizeOver: u => 1 - u * u, color: ['core', 'accent', 'primary', 'secondary'], glow: 0.85,
      });
      fx.shape(disc, {
        name: 'kindling', at, dur: 0.34, pos: [x, y], color: 'primary', color2: 'accent',
        size: u => (0.22 + brand) * 1.5 * power * (calm ? 0.6 : 1) * (1 - u * u),
        glow: 0.68, p: { hole: -0.14, radius: 0.52 },
      });
      fx.sound('hit', { at, volume: 0.42, pitch: 0.77 + i * 0.09 });
    }
    for (let i = 0; i < roofs.length - 1; i++) {
      const { x, y } = roofs[i]!;
      const next = roofs[i + 1]!;
      const flight = interval * 0.68;
      const launch = next.at - flight;
      const lift = arc * (calm ? 0.35 : 1);
      const path = (s: number): [number, number] => [x + s * spacing, y + s * (next.y - y) + 4 * lift * s * (1 - s)];
      const width = brand * power;
      fx.ribbon({
        name: 'trail', at: launch, dur: flight,
        path: (s, u) => path(u - (1 - s) * Math.min(u, 0.63, (1 - u) * 3.8)),
        width: u => width * (calm ? 0.92 : 1.64) * Math.min(1, u * 7),
        taper: s => 0.06 + 0.94 * s, color: ['secondary', 'primary', 'primary', 'core'], glow: 0.63,
      });
      fx.shape(disc, {
        name: 'firebrand', at: launch, dur: flight, pos: path, size: u => width * (1.75 + 0.31 * Math.sin(Math.PI * u)),
        color: 'primary', color2: 'core', glow: 0.86, p: { hole: -0.15, radius: 0.52 },
      });
    }
  },
});
