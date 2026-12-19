import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/types.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { collisionStone } from '../../shapes/collision-stone.ts';

function collision(calm: boolean) {
  return function build(fx: Fx) {
    const { radius, approach, contact, count, spread, reach, chunk, sparks, flare } = fx.p as Record<
      'radius' | 'approach' | 'contact' | 'count' | 'spread' | 'reach' | 'chunk' | 'sparks' | 'flare', number>;
    const k = Math.sqrt(fx.intensity);
    const axis = fx.rand.range(-0.34, -0.12);
    const dx = Math.cos(axis), dy = Math.sin(axis);
    const travel = approach * (calm ? 0.34 : 1);
    const throwRadius = reach * (calm ? 0.48 : 1);
    const soft = fx.look.edge > 0.2;
    const turn = calm ? 0.1 : 1;
    const linger = fx.duration - contact - 0.05;

    // The two leading edges meet at the anchor; neither path can drift in a crosswind.
    for (const side of [-1, 1]) {
      const r = radius * k * (side < 0 ? 1.08 : 0.86);
      const phase = fx.rand.angle();
      const distance = (t: number) => side * (0.67 * r + travel * (1 - t) * (1 + 0.18 * t));
      const dur = contact + 0.095;
      const arrive = contact / dur;
      const pos = (u: number): Vec2 => {
        const d = distance(Math.min(1, u / arrive)) * fall(arrive)(u);
        return [dx * d, dy * d];
      };
      const grow = keys([0, 0.36], [arrive * 0.22, 0.95], [arrive, 1], [1, 0]);
      fx.shape(collisionStone, {
        name: side < 0 ? 'largeRock' : 'smallRock', dur, pos, size: u => 1.22 * r * grow(u),
        rot: u => phase + side * turn * u * 1.6, color: 'secondary', color2: side < 0 ? 'primary' : 'accent',
        color3: 'core', p: { ore: fx.rand.range(1, 15), heat: u => 0.93 * Math.min(1, u / arrive) ** 9 },
      });
    }

    if (soft) fx.shape(glow, { name: 'impact', at: contact, dur: 0.32, size: flare * k * 1.55,
      color: 'primary', alpha: u => (calm ? 0.32 : 0.82) * (1 - u) ** 2, glow: 1 });
    fx.shape(burst, {
      name: 'impact', at: contact, dur: 0.21, size: ramp(0.42 * flare * k, flare * k * (calm ? 0.68 : 1), ease.outExpo),
      rot: axis, color: 'accent', color2: 'core', alpha: fall(0.24), glow: 0.85,
      p: { spikes: 11, inner: ramp(0.48, 0.08), sharp: 1.6, jitter: 0.38 },
    });

    // Two staggered fans vent across the line of impact. Larger plates coast beyond their hot wakes.
    const pieces = 4;
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'fragments', sprite: 'shard', at: contact, emit: 0.048,
        count: (count - pieces) * 0.5 * fx.intensity, from: { shape: 'disc', r: 0.45 * chunk },
        dir: axis + side * Math.PI / 2, spread, speed: [1.22 * throwRadius / linger, 2.08 * throwRadius / linger],
        life: [0.62 * linger, 0.91 * linger], drag: 1.9 / linger, spin: [-6 * turn, 6 * turn],
        size: [chunk * 0.38, chunk * 0.72], aspect: [1.15, 1.95], sizeOver: fall(0.4),
        color: ['core', 'core', 'accent', 'primary', 'secondary'], glow: 0.78,
      });
    }
    for (let i = 0; i < pieces; i++) {
      const side = i % 2 ? -1 : 1;
      const n = Math.ceil((pieces - i % 2) / 2);
      const lane = (Math.floor(i / 2) + fx.rand.range(0.08, 0.92)) / n - 0.5;
      const a = axis + side * Math.PI / 2 + lane * spread;
      const d = throwRadius * fx.rand.range(0.78, 1.03);
      const width = chunk * k * fx.rand.range(0.64, 1.28);
      const dur = linger * fx.rand.range(0.67, 1);
      const roll = fx.rand.range(-5.5, 5.5) * turn;
      const at = contact + fx.rand.range(0, 0.035);
      const coast = (u: number): Vec2 => {
        const dist = d * u * (1.84 - 0.84 * u);
        return [Math.cos(a) * dist, Math.sin(a) * dist];
      };
      const fade = fall(0.46);
      fx.ribbon({
        name: 'trails', at, dur, segments: 9, path: (s, u) => coast(u - (1 - s) * Math.min(u, 0.36) * (1 - u * u)),
        width: u => width * 0.93 * (1 - u) ** 1.45, taper: s => s ** 1.25, color: ['secondary', 'primary', 'accent', 'core'], glow: 0.84,
      });
      fx.shape(collisionStone, {
        name: 'fragments', at, dur, pos: coast, rot: u => a + u * roll, size: u => 1.84 * width * fade(u),
        color: 'secondary', color2: i % 3 ? 'primary' : 'accent', color3: 'core', glow: 0.56,
        p: { ore: fx.rand.range(1, 15), chip: 1, heat: u => 1 - u * u },
      });
    }
    // Slower grit hangs in the gap left by the fast sheets of ejecta.
    fx.sprites({
      name: 'grit', at: contact + 0.045, emit: 0.087, count: sparks * 0.68 * fx.intensity, sprite: 'shard',
      from: { shape: 'disc', r: chunk * 0.64 }, speed: [0.36 * throwRadius, 1.54 * throwRadius], drag: 2.5,
      life: [0.23, 0.45], size: [chunk * 0.22, chunk * 0.43], sizeOver: fall(0.27),
      color: ['core', 'accent', 'primary', 'secondary'], glow: 0.63,
    });
    fx.sprites({
      name: 'hotSparks', at: contact, sprite: 'spark', count: sparks * fx.intensity,
      from: { shape: 'disc', r: chunk * 0.5 }, dir: axis, spread: Math.PI * 2,
      life: [0.22, 0.46], speed: [throwRadius * 1.8, throwRadius * 3.6], drag: 3.4,
      size: [chunk * 0.18, chunk * 0.35], sizeOver: fall(0.19), aspect: [1.8, 3.8],
      color: ['core', 'accent', 'primary', 'secondary'], glow: 0.94,
    });
    fx.signal('collision', contact);
    fx.sound('whoosh', { pitch: 0.74, volume: 0.42 });
    fx.sound('hit', { at: contact, pitch: 0.65, volume: 0.96 });
    fx.feel({ at: contact, shake: calm ? 0 : 0.24, hitstop: 32 });
  };
}

export default defineEffect({
  id: 'cosmic.asteroid-collision', title: 'Asteroid collision', category: 'cosmic',
  use: 'Place at the meeting point of two incoming asteroids to spray bright fragments across their flight path.',
  find: {
    en: ['asteroids collide spraying bright fragments', 'two space rocks smash together', 'asteroid impact debris', 'colliding meteors', 'glowing rock shrapnel'],
    zh: ['两颗小行星相撞', '小行星碰撞溅出发光碎片', '太空岩石撞击', '陨石对撞'],
  },
  events: ['hit.heavy'], kind: 'spray', objects: ['largeRock', 'smallRock'], elemental: true,
  timing: 'once', duration: 1.12, extent: 2.85, extentMax: 3.95,
  params: {
    radius: { default: 0.76, min: 0.5, max: 1, about: 'Size of the incoming rocks in units.' },
    approach: { default: 1.64, min: 0.8, max: 2.35, about: 'Distance each rock travels before impact.' },
    contact: { default: 0.39, min: 0.28, max: 0.52, about: 'Seconds from entry to first contact.' },
    count: { default: 15, min: 7, max: 22, about: 'Number of large tumbling fragments.' },
    spread: { default: 2.46, min: 0.85, max: 3.14, about: 'Opening angle of each opposing fan in radians.' },
    reach: { default: 2.55, min: 1.45, max: 3.55, about: 'Distance the fastest fragments coast in units.' },
    chunk: { default: 0.205, min: 0.12, max: 0.32, about: 'Size of each hot chip and its tapered wake.' },
    sparks: { default: 31, min: 10, max: 54, about: 'Fine sparks ejected between the rock plates.' },
    flare: { default: 1.24, min: 0.7, max: 1.8, about: 'Radius of the brief star of light at contact.' },
  },
  variants: {
    iron: { about: 'A slow heavy collision sheds a few large orange slabs.', colors: ['#db8052', '#573747', '#ffb443', '#fff3c5'],
      params: { radius: 0.96, count: 8, chunk: 0.31, contact: 0.5, sparks: 16 } },
    ice: { about: 'A pair of icy bodies shatters into a wide cloud of fine blue splinters.', colors: ['#78daff', '#4153ae', '#adffef', '#f7ffff'],
      params: { spread: 3.14, count: 22, chunk: 0.14, sparks: 52, reach: 3.32 } },
    twinJets: { about: 'A fast head-on strike sends two narrow jets of glowing debris in opposite directions.',
      params: { contact: 0.29, spread: 0.88, sparks: 12, reach: 3.4, flare: 1.6 }, speed: 1.2 },
  },
  build: collision(false), reduced: collision(true),
});
