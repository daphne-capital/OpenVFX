import { defineEffect, fall, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/types.ts';
import { glow } from '../../shapes/basic.ts';
import { bolideCrust } from '../../shapes/bolide-crust.ts';

function flight(calm: boolean) {
  return function build(fx: Fx) {
    const { radius, count, spread, reach, wake, split, sparks } = fx.p as Record<
      'radius' | 'count' | 'spread' | 'reach' | 'wake' | 'split' | 'sparks', number>;
    const size = radius * Math.sqrt(fx.intensity);
    const travel = reach * (calm ? 0.41 : 1);
    const spin = calm ? 0.15 : 1;
    const soft = fx.look.edge > 0.2;
    const angle = -0.53 + fx.rand.range(-0.07, 0.07);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const phase = fx.rand.angle();
    const inbound = (t: number): Vec2 => [dx * travel * (t - 1), dy * travel * (t - 1)];
    const grow = keys([0, 0.12], [0.22, 0.9], [0.82, 1], [1, 1.13]);

    // Sweep the still-burning wake up to the fracture after the stone has gone.
    const drift = split + 0.24;
    const cool = fall(split / drift);
    for (const side of [-1, 1, 0]) {
      fx.ribbon({
        name: 'plume', dur: drift, segments: 24,
        path: (s, u) => {
          const t = u * drift / split;
          const nose = Math.min(1, t);
          const tail = Math.max(0, nose - wake * Math.min(1, t) * Math.min(1, (1 - u) * drift / 0.24));
          const [x, y] = inbound(tail + (nose - tail) * s);
          const ripple = Math.sin(phase + 11 * s - 16 * u * spin);
          const offset = side * size * (0.39 + 0.12 * ripple) * (1 - s ** 6) * grow(nose) * cool(u);
          return [x - dy * offset, y + dx * offset];
        },
        width: u => size * (side ? 0.74 : 0.84) * grow(Math.min(1, u * drift / split)) * cool(u),
        taper: s => s ** 0.74 * (1 + 0.14 * Math.sin(15 * s + side)),
        color: side ? ['secondary', 'secondary', 'primary'] : ['primary', 'accent', 'core'], glow: 0.62,
      });
    }
    if (soft) fx.shape(glow, { name: 'plume', dur: split, pos: inbound, size: u => 2.6 * size * grow(u),
      color: 'primary', alpha: 0.58, glow: 1 });
    fx.shape(bolideCrust, {
      name: 'meteor', dur: split, pos: inbound, size: u => size * grow(u), rot: u => phase + spin * 2.9 * u,
      color: 'secondary', color2: 'primary', color3: 'core', glow: 0.21,
      p: { heat: u => 0.12 + 0.88 * u ** 4, chip: 0.7 },
    });

    const pieces = Math.round(count);
    const life = fx.duration - split - 0.07;
    for (let i = 0; i < pieces; i++) {
      const lane = 2 * i / (pieces - 1) - 1;
      const main = i === Math.floor(pieces / 2);
      const heading = angle + spread * (lane + fx.rand.range(-0.22, 0.22) / pieces);
      const bend = lane * spread * 0.33;
      const distance = travel * (main ? 1.12 : fx.rand.range(0.64, 1.05));
      const dur = life * (main ? 1 : fx.rand.range(0.75, 0.98));
      const r = size * (main ? 0.68 : fx.rand.range(0.36, 0.54));
      const turn = fx.rand.sign() * fx.rand.range(3, 7) * spin;
      const chip = fx.rand.range(-1, 1);
      const coasting = (u: number): Vec2 => {
        const a = heading + bend * (1 - u);
        const d = distance * u * (1.45 - 0.45 * u);
        return [d * Math.cos(a), d * Math.sin(a)];
      };
      const coolRock = fall(main ? 0.63 : 0.55);
      const burn = (u: number) => coolRock(u) * Math.min(1, 0.46 + 3.2 * u);
      const train = wake * (main ? 0.68 : 0.46 + 0.14 * chip);
      fx.ribbon({
        name: 'streaks', at: split, dur, segments: 16,
        path: (s, u) => coasting(u - (1 - s) * Math.min(u, train) * coolRock(u)),
        width: u => 1.18 * r * burn(u), taper: s => s ** 0.82,
        color: ['primary', 'secondary', 'accent', 'core'], glow: 0.7,
      });
      const box = soft ? 2.2 : 1;
      fx.shape(bolideCrust, {
        name: 'fragments', at: split, dur, pos: coasting, size: u => box * r * burn(u), rot: u => phase + i + turn * u,
        color: 'secondary', color2: i % 2 ? 'accent' : 'primary', color3: 'core', glow: 0.64,
        p: { heat: u => 1 - 0.8 * u, chip, box },
      });
    }
    fx.sprites({
      name: 'cinders', at: split, sprite: 'spark', count: sparks * fx.intensity, emit: 0.055,
      from: { shape: 'disc', r: size * 0.54 }, dir: angle, spread: spread * 2.65,
      speed: [travel * 0.8, travel * 2.9], gravity: calm ? 0.9 : 3.6, drag: 3.1, life: [0.24, 0.61],
      size: [size * 0.074, size * 0.15], aspect: [1.2, 2.6], sizeOver: fall(0.19),
      color: ['core', 'accent', 'primary', 'secondary'], glow: 0.82,
    });
    fx.signal('split', split);
    fx.feel({ at: split, shake: calm ? 0 : 0.19 });
    fx.sound('whoosh', { volume: 0.46, pitch: 0.86 });
    fx.sound('hit', { at: split, volume: 0.86, pitch: 0.74 });
  };
}

export default defineEffect({
  id: 'cosmic.meteor-breakup', title: 'Meteor splitting into glowing pieces', category: 'cosmic',
  use: 'Place at the midair fracture point for a burning meteor that flies in from the upper left and splits into a fan of glowing stones.',
  find: {
    en: ['meteor splitting into glowing pieces', 'meteor breakup', 'fragmenting fireball', 'asteroid breaking apart in flight', 'bolide airburst', 'glowing meteor fragments'],
    zh: ['流星分裂成发光碎片', '陨石空中解体', '火流星爆裂', '小行星碎裂', '陨石碎片拖尾'],
  },
  events: ['explode.large'], timing: 'once', duration: 1.32, extent: 3.35, extentMax: 4.25,
  elemental: true, kind: 'debris', objects: [],
  params: {
    radius: { default: 0.55, min: 0.39, max: 0.72, about: 'Size of the incoming meteor and its glowing fragments.' },
    count: { default: 5, min: 3, max: 6, about: 'Number of distinct rocks after the fracture.' },
    spread: { default: 0.87, min: 0.46, max: 1.27, about: 'Half angle in radians of the departing fan.' },
    reach: { default: 2.95, min: 2.15, max: 3.75, about: 'Length of the approach and the flight of the pieces.' },
    wake: { default: 0.77, min: 0.34, max: 1, about: 'Fraction of the approach retained as a burning tail.' },
    split: { default: 0.45, min: 0.32, max: 0.57, about: 'Seconds from first sight to breakup.' },
    sparks: { default: 29, min: 10, max: 55, about: 'Number of small embers shed at the split.' },
  },
  variants: {
    splitContrail: { about: 'A single pale contrail splits into four diagonal strips of vapour.',
      colors: ['#c2dfed', '#91b6d0', '#e4f5fa'], glow: 0, speed: 0.72,
      params: { radius: 0.39, count: 4, spread: 0.46, reach: 3.72, wake: 1, split: 0.5 },
      parts: { meteor: { off: true }, fragments: { off: true }, cinders: { off: true },
        plume: { size: 1.65, opacity: 0.64, rotation: -0.23 }, streaks: { size: 1.38, opacity: 0.82, rotation: -0.23 } } },
    iron: { about: 'A heavy iron meteor tears into three smouldering boulders.', colors: ['#fb5823', '#69243a', '#ffbb32'],
      params: { count: 3, radius: 0.72, spread: 0.56, split: 0.56 }, speed: 0.82 },
    frost: { about: 'An icy blue body sprays a wide fan of frozen shards.', colors: ['#0587da', '#21318f', '#36d2ef'],
      params: { radius: 0.58, count: 6, spread: 1.21, wake: 0.83, sparks: 48 } },
    skimmer: { about: 'A fast grazing fireball breaks into a narrow train of green lights.', colors: ['#67f38b', '#077972', '#def958'],
      speed: 1.34, params: { spread: 0.46, count: 4, reach: 3.68, wake: 1, split: 0.34, sparks: 14 } },
  },
  build: flight(false), reduced: flight(true),
});
