import { defineEffect, ease, fall } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { garlicFlesh, garlicKnife } from '../../shapes/garlic-smash.ts';

const phase = (u: number, start: number, end: number) => Math.min(1, Math.max(0, (u - start) / (end - start)));

export default defineEffect({
  id: 'impact.garlic-smash',
  title: 'Garlic smash',
  category: 'impact',
  use: 'Place on the cutting board where the flat of a kitchen knife crushes a peeled garlic clove.',
  find: {
    en: ['flat blade squashing pale clove', 'smash garlic with a knife', 'crush garlic clove', 'cleaver pressing garlic', 'garlic skin flying off'],
    zh: ['拍蒜', '菜刀拍碎蒜瓣', '刀面压扁蒜瓣', '蒜皮飞溅'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.2,
  extent: 1.88, extentMax: 2.4, center: [0, 0.43],
  kind: 'spray', objects: ['blade', 'clove'],
  params: {
    length: { default: 1.62, min: 1.28, max: 1.95, about: 'Half-length of the knife including its handle.' },
    breadth: { default: 0.43, min: 0.29, max: 0.56, about: 'Half-width of the flat face of the blade.' },
    bulb: { default: 0.74, min: 0.52, max: 0.94, about: 'Size of the peeled clove before pressing.' },
    lift: { default: 0.55, min: 0.2, max: 0.8, about: 'Clearance between the knife and garlic before the strike.' },
    pressure: { default: 0.61, min: 0.4, max: 0.79, about: 'Fraction of the height lost as the clove splits open.' },
    hold: { default: 0.16, min: 0.08, max: 0.28, about: 'Seconds the blade stays pressed against the garlic.' },
    flakes: { default: 12, min: 4, max: 24, about: 'Number of pulp and skin fragments ejected to both sides.' },
    speed: { default: 4.5, min: 2.8, max: 5.9, about: 'Launch speed of the fastest loose flakes in units per second.' },
  },
  variants: {
    bruise: { about: 'A short, low press to loosen the skin without completely crushing the clove.', params: { lift: 0.22, pressure: 0.45, flakes: 4, hold: 0.09, breadth: 0.31 }, speed: 1.25 },
    cleaver: { about: 'A long, weighty cleaver press that spreads a large clove nearly flat.', params: { length: 1.93, breadth: 0.55, bulb: 0.93, hold: 0.27, pressure: 0.76, flakes: 19 }, speed: 0.86 },
    purpleSkin: { about: 'Purple-skinned garlic sheds a wide fan of violet flakes under a steel knife.', colors: ['#96bbcb', '#443a61', '#b369a2', '#fff1cd'], params: { flakes: 23, speed: 5.7, lift: 0.75, length: 1.48 } },
  },
  build(fx) {
    const { length, breadth, bulb, lift, pressure, hold, flakes, speed } = fx.p as Record<
      'length' | 'breadth' | 'bulb' | 'lift' | 'pressure' | 'hold' | 'flakes' | 'speed', number>;
    const curl = 0.37 + 0.32 * fx.rand.next();
    const tilt = (0.045 + 0.065 * fx.rand.next()) * (fx.reduced ? 0.18 : 1);
    const force = Math.sqrt(fx.intensity);
    const clearance = lift * (fx.reduced ? 0.25 : 1);
    const hit = 0.32;
    const release = 0.4 + hold / fx.duration;
    const base = -0.33;
    const press = (u: number) => ease.outCubic(phase(u, hit, 0.4));
    const rise = (u: number) => ease.smooth(phase(u, release, release + 0.22));
    const loss = (u: number) => pressure * press(u) * (1 - 0.12 * rise(u));
    const height = (u: number) => 0.63 * bulb * (1 - loss(u));
    const spread = (u: number) => bulb * (1 + 0.72 * loss(u));
    const finish = (u: number) => 1 - ease.smooth(phase(u, 0.73, 0.96));
    const knife = (u: number) => 1 - ease.smooth(phase(u, release + 0.09, release + 0.3));
    const gap = (u: number) => clearance * (1 - ease.inCubic(phase(u, 0.08, hit)) + 0.82 * rise(u));

    fx.shape(disc, {
      name: 'shadow', pos: [0, base], size: [u => 1.28 * spread(u) * finish(u), u => 0.17 * bulb * finish(u)],
      color: 'secondary', color2: 'secondary', p: { hole: -0.1, bloom: 0 }, alpha: 0.48, glow: 0,
    });
    fx.shape(garlicFlesh, {
      name: 'clove', pos: u => [0, base + 0.84 * height(u) * finish(u)],
      size: [u => spread(u) * finish(u), u => height(u) * finish(u)],
      color: 'core', color2: 'accent', color3: 'secondary', glow: 0,
      p: { crush: press, curl },
    });
    fx.shape(garlicKnife, {
      name: 'blade', pos: u => [0.1 * length, base + (1.49 - 0.24 * press(u)) * height(u) + gap(u) + 0.74 * breadth],
      size: [u => length * knife(u), u => breadth * knife(u)], rot: u => tilt * gap(u) / lift,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { glint: u => -0.75 + 0.93 * ease.smooth(phase(u, 0.08, 0.49)) - 0.82 * rise(u) },
    });

    // Peel strips slip out sideways just before the knife bottoms out.
    for (const side of [-1, 1]) {
      const v = speed * (fx.reduced ? 0.46 : 1);
      fx.sprites({
        name: 'peel', sprite: 'shard', at: hit * fx.duration + 0.04, count: flakes * fx.intensity / 2,
        from: { shape: 'point', at: [side * 0.91 * bulb, base + 0.12] },
        dir: side < 0 ? Math.PI - 0.29 : 0.29, spread: 1.24, speed: [0.68 * v, v],
        life: [0.28, 0.48], gravity: 6.3, drag: 2.8, size: [0.063 * force, 0.112 * force],
        aspect: [1.15, 2.15], sizeOver: fall(0.5), color: ['core', 'accent', 'secondary'], glow: 0,
      });
    }
    fx.signal('crush', hit * fx.duration);
    fx.feel({ at: hit * fx.duration, shake: 0.12 * pressure, hitstop: 24 });
    fx.sound('hit', { at: hit * fx.duration, volume: 0.65 });
  },
});
