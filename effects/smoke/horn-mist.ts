import { defineEffect, ease, keys } from '../../core/index.ts';
import { mistHorn } from '../../shapes/horn-mist.ts';
import { billow } from '../../shapes/matter.ts';

export default defineEffect({
  id: 'smoke.horn-mist', title: 'Colored mist from a horn', category: 'smoke',
  use: 'Place the origin at the bell of a signal horn and aim along the call to blow a cloud of colored mist.',
  find: {
    en: ['colored mist from horn', 'horn blowing colored smoke', 'bugle mist', 'trumpet puff', 'rainbow horn breath', 'signal horn vapor'],
    zh: ['号角喷出彩雾', '喇叭喷彩烟', '彩色雾气', '吹响号角', '小号吐雾'],
  },
  kind: 'vapour', objects: ['horn'], elemental: true, events: ['hit.light'],
  timing: 'once', duration: 1.65, center: [0.38, 0], extent: 2.25, extentMax: 3.15,
  params: {
    bell: { default: 0.46, min: 0.32, max: 0.61, about: 'Half-height of the flared horn opening.' },
    reach: { default: 2.08, min: 1.25, max: 2.7, about: 'Distance the leading curl travels from the bell.' },
    radius: { default: 0.72, min: 0.48, max: 0.95, about: 'Size of the rolling clouds in the breath.' },
    spread: { default: 0.42, min: 0.16, max: 0.72, about: 'Separation of the upper and lower banks of mist.' },
    breath: { default: 0.54, min: 0.32, max: 0.7, about: 'Seconds of air blown through the horn.' },
    count: { default: 28, min: 10, max: 52, about: 'Number of fine puffs caught in the jet.' },
    lift: { default: 1.55, min: 0.3, max: 3.2, about: 'Buoyancy of the escaping spray in units per second squared.' },
  },
  variants: {
    fanfare: { about: 'A broad festival call with rose, violet and gold clouds.', colors: ['#ff598e', '#803ce8', '#ffc641'], params: { count: 44, spread: 0.7, bell: 0.59, radius: 0.86 } },
    whisper: { about: 'A short muted breath for a distant answering horn.', scale: 0.8, volume: 0.5, params: { reach: 1.38, breath: 0.34, count: 12, radius: 0.52, spread: 0.22 } },
    frostCall: { about: 'A long thin stream of icy blue mist for a winter signal.', colors: ['#62dbff', '#475ac8', '#acfaff'], speed: 0.86, params: { reach: 2.62, spread: 0.2, breath: 0.65, lift: 0.5 } },
  },
  build(fx) {
    const { bell, reach, radius, spread, breath, count, lift } = fx.p as Record<'bell' | 'reach' | 'radius' | 'spread' | 'breath' | 'count' | 'lift', number>;
    const force = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const length = reach * (calm ? 0.68 : 1);
    const phase = fx.rand.angle();
    const flat = fx.look.solid > 0;
    const hornSize = keys([0, 0.52], [0.1, 1], [0.74, 1], [0.87, 0.82], [1, 0]);
    // Scale about the lip, not the centre of the tube, so the jet never loses its source.
    fx.shape(mistHorn, {
      name: 'horn', dur: breath + 0.56, size: hornSize, pos: u => [-0.69 * hornSize(u), 0],
      color: 'primary', color2: 'secondary', color3: 'core', p: { bell },
    });

    const swelling = keys([0, 0.13], [0.24, 0.64], [0.61, 1], [0.8, 0.9], [1, 0]);
    // The short, continuous jet detaches when the player runs out of air.
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'breath', at: 0.085, dur: breath + 0.23, segments: 20,
        head: u => ease.out(Math.min(1, u * 1.85)), tail: u => Math.max(0, (u - 0.7) / 0.3),
        path: (s, u) => [length * 0.45 * s, side * (0.035 + 0.22 * spread * s) +
          0.085 * s * Math.sin(phase + 6 * s - (calm ? 0 : 7 * u))],
        width: u => force * bell * 0.38 * Math.sin(Math.PI * u) ** 0.6,
        taper: s => (0.42 + 1.5 * s) * (1 - s ** 3),
        color: side > 0 ? ['primary', 'accent', 'secondary'] : ['accent', 'secondary', 'primary'],
        alpha: flat ? 1 : 0.48, glow: 0.14,
      });
    }
    // Two staggered banks roll away from a narrow throat. Late curls catch less air.
    for (let i = 0; i < 7; i++) {
      const f = i / 6;
      const side = i % 2 ? -1 : 1;
      const end = length * (1 - 0.53 * f) * (0.92 + 0.08 * fx.rand.next());
      const dy = side * spread * (0.5 + 0.5 * fx.rand.next()) * (1 - f * 0.55);
      const roll = phase + i * 1.9;
      const r = force * radius * (1.14 - 0.48 * f) * (0.91 + 0.16 * fx.rand.next());
      fx.shape(billow, {
        name: 'mist', at: 0.085 + f * breath, dur: 1.24 - 0.46 * f,
        pos: u => [end * ease.out(u), dy * ease.out(u) + (calm ? 0 : 0.12 * Math.sin(roll + 5 * u) * Math.sin(Math.PI * u))],
        rot: u => roll + (calm ? 0 : side * u * 0.85),
        size: u => r * swelling(u),
        color: side > 0 ? 'secondary' : 'accent', color2: side > 0 ? 'primary' : 'secondary', color3: side > 0 ? 'accent' : 'primary',
        p: { age: u => 0.08 + 0.92 * u, light: u => 0.92 * (1 - u) },
        alpha: keys([0, 0], [0.1, flat ? 1 : 0.84], [0.52, flat ? 1 : 0.72], [1, 0]), glow: 0.14,
      });
    }
    const puff = radius / Math.max(1, fx.look.chunk);
    fx.sprites({
      name: 'breath', at: 0.08, count: count * fx.intensity, emit: breath, life: [0.46, 0.8],
      sprite: 'puff', from: { shape: 'disc', r: bell * 0.19 }, dir: 0, spread: spread * 1.42,
      speed: [length * 1.45, length * 2.25], drag: 2.05, gravity: -lift, rot: [-3, 3],
      size: [puff * 0.13, puff * 0.34], sizeOver: keys([0, 0.21], [0.4, 1], [0.74, 1.28], [1, 0]),
      alphaOver: keys([0, 0.4], [0.12, 0.82], [0.56, 0.57], [1, 0]), color: ['primary', 'accent', 'secondary'], glow: 0.22,
    });
    fx.sprites({
      name: 'flecks', at: 0.12, count: 0.58 * count * fx.intensity, emit: breath * 0.77, life: [0.54, 0.92],
      sprite: 'mote', dir: 0, spread: spread * 2.25, speed: [length * 1.75, length * 2.7], drag: 2.35, gravity: -lift * 0.47,
      size: [0.036, 0.076], sizeOver: keys([0, 0.22], [0.2, 1], [0.62, 0.7], [1, 0]),
      color: ['core', 'primary', 'accent'], glow: 0.5,
    });
    fx.sound('hit', { at: 0.08, pitch: 0.7, volume: 0.18 });
  },
});
