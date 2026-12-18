import { defineEffect, keys, fall } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { forgePlate, forgeCoal, forgePool } from '../../shapes/ember-sink.ts';

function sink(fx: Fx, calm: boolean) {
  const { width, radius, depth, count, throwSpeed, sinkTime, plates } = fx.p as Record<'width' | 'radius' | 'depth' | 'count' | 'throwSpeed' | 'sinkTime' | 'plates', number>;
  const impact = 0.46;
  const k = Math.sqrt(fx.intensity);
  const n = Math.round(plates);
  const flare = (part: string) => fx.recoloured(part) ? 'primary' : 'gold';
  const retreat = keys([0, 1], [0.75, 1], [0.84, 0.86], [0.96, 0], [1, 0]);
  const h = width * depth;
  const scale = (u: number) => Math.min(1, 0.35 + u * 11) * retreat(u);
  // Each blank stops a little later than the one underneath. The upper face lands at the cue.
  for (let i = n - 1; i >= 0; i--) {
    const land = impact - 0.115 * i;
    const travel = (u: number) => {
      const t = Math.min(1, u * fx.duration / land);
      return n === 1 ? 0 : (1 - t * t) * (calm ? 0.23 : 1.18) * fx.look.gravity;
    };
    fx.shape(forgePlate, {
      name: 'plate', dur: fx.duration, color: 'secondary', color2: 'primary',
      color3: fx.recoloured('plate') ? 'accent' : 'core', glow: 0,
      pos: u => [(i % 2 ? 0.1 : -0.055 * i) * scale(u), travel(u) - (0.06 + i * 0.27) * h * scale(u)],
      rot: u => (i % 2 ? -1 : 1) * (0.045 * i + 0.14 * travel(u)),
      size: [u => width * scale(u), u => h * scale(u)], p: { depth: 0.24 },
    });
    if (i > 0) {
      fx.sprites({
        name: 'sparks', at: land, sprite: 'spark', from: { shape: 'point', at: [width * (i % 2 ? -0.68 : 0.68), -0.27 * h * i] },
        count: Math.ceil(count * 0.45 * fx.intensity), life: [0.18, 0.38], dir: i % 2 ? 2.25 : 0.89, spread: 0.85,
        speed: [1, throwSpeed * (calm ? 0.4 : 0.78)], gravity: 7, drag: 3, size: [0.046, 0.079],
        sizeOver: fall(0.35), aspect: [1.8, 3.5], color: ['core', flare('sparks'), 'accent'], glow: 0.8,
      });
      fx.sound('heavy', { at: land, volume: 0.32, pitch: 0.83 + 0.08 * i });
    }
  }

  const r = radius * k;
  const pool = (u: number) => (0.32 + r * 1.2) * keys([0, 0.12], [0.11, 1.04], [0.34, 0.88], [0.67, 0.82], [1, 0])(u);
  fx.shape(forgePool, {
    name: 'melt', at: impact, dur: 0.98, size: [pool, u => pool(u) * depth],
    color: flare('melt'), color2: 'secondary', color3: 'core', glow: 0.12,
    p: { heat: keys([0, 1], [0.28, 0.91], [0.58, 0.53], [1, 0]) },
  });

  // Keep the incoming ember, the cut plane and the timed splash registered to the same contact point.
  const life = impact + sinkTime;
  const height = (u: number) => {
    const t = u * life;
    if (t < impact) return 0.58 * r + (calm ? 0.24 : 1.12) * (1 - (t / impact) ** 2);
    const s = (t - impact) / sinkTime;
    return r * (0.58 - 1.62 * (0.36 * s + 0.64 * s * s));
  };
  fx.shape(forgeCoal, {
    name: 'ember', dur: life, size: r, pos: u => [0, height(u)],
    color: flare('ember'), color2: 'accent', color3: 'core', glow: 0.24,
    p: { cut: u => Math.max(-1, -height(u) / r - 0.1), turn: u => 0.21 + (calm ? 0 : 0.73 * u) },
  });
  const speed = throwSpeed * (calm ? 0.42 : 1);
  for (const side of [-1, 1]) fx.sprites({
    name: 'sparks', at: impact, sprite: 'spark', count: Math.round(count * fx.intensity / 2), emit: 0.09,
    from: { shape: 'disc', r: 0.18 * r, at: [side * 0.68 * r, 0] }, dir: Math.PI / 2 - side * 0.88, spread: 0.56, speed: [speed * 0.53, speed],
    gravity: 8.2, drag: 2.3, life: [0.22, 0.54], size: [0.047, 0.085], aspect: [2.1, 4.3],
    sizeOver: fall(0.22), color: ['core', flare('sparks'), 'accent'], glow: 0.95,
  });
  fx.sprites({
    name: 'cinders', at: impact + 0.1, sprite: 'mote', count: Math.ceil(count * fx.intensity * 0.52), emit: sinkTime * 0.72,
    from: { shape: 'disc', r: r * 0.62 }, gravity: -2.5, speed: [0.42, 1.25], drag: 1.4,
    dir: Math.PI / 2, spread: 1.2, life: [0.23, 0.44], size: [0.046, 0.082], sizeOver: fall(0.26),
    color: [flare('cinders'), 'accent', 'secondary'], glow: 0.74,
  });
  fx.signal('contact', impact);
  fx.feel({ at: impact, shake: 0.07, hitstop: 18 });
  fx.sound('hit', { at: impact, pitch: 1.27, volume: 0.55 });
  fx.sound('zap', { at: impact + 0.06, pitch: 0.68, volume: 0.23 });
}

export default defineEffect({
  id: 'impact.ember-sink',
  title: 'Ember sinking into metal',
  category: 'impact',
  use: 'Place at the contact point where a hot cinder eats through an armour plate and leaves a cooling pit.',
  find: {
    en: ['ember sinking metal plate', 'hot coal melting steel', 'burn through armour', 'molten pitting', 'cinder on sheet metal'],
    zh: ['余烬沉入金属板', '炽炭熔穿钢板', '火星飞溅', '装甲灼痕'],
  },
  events: ['hit.heavy'], kind: 'glow', objects: ['plate'], elemental: true,
  timing: 'once', duration: 1.6, extent: 1.83, extentMax: 2.55, center: [0, 0.28],
  params: {
    width: { default: 1.72, min: 1.2, max: 2.03, about: 'Half width of the forged blank before its corners are cut.' },
    depth: { default: 0.54, min: 0.39, max: 0.68, about: 'Foreshortening of the plate and the pool on its surface.' },
    radius: { default: 0.39, min: 0.24, max: 0.53, about: 'Size of the live ember and the crater it cuts.' },
    count: { default: 22, min: 8, max: 38, about: 'Number of hot sparks kicked up at contact.' },
    throwSpeed: { default: 5.1, min: 3.2, max: 6.4, about: 'Launch speed of the spray off the metal.' },
    sinkTime: { default: 0.55, min: 0.29, max: 0.72, about: 'Seconds the coal takes to disappear below the surface.' },
    plates: { default: 1, min: 1, max: 3, about: 'One fixed plate or a stack of two or three dropping into place.' },
  },
  variants: {
    fallingPlates: {
      about: 'Three steel plates drop in sequence and spit sparks from alternating edges as they collide.',
      params: { plates: 3, count: 33, width: 1.48, depth: 0.48 },
      parts: { ember: { off: true }, melt: { off: true }, sparks: { colors: ['#ffa120', '#ff6c19', '#ffec84'] } },
      colors: ['#7995aa', '#263745', '#ff7c20', '#fff0ba'],
    },
    slag: {
      about: 'A heavy orange clinker sinks slowly into a broad slab and throws a short dense spray.',
      params: { radius: 0.53, width: 1.94, sinkTime: 0.72, throwSpeed: 3.4, count: 35 },
      colors: ['#ff7133', '#672433', '#ffb415', '#fff7bd'], speed: 0.86,
    },
    weldingBead: {
      about: 'A tiny electric bead punctures narrow stock with a fast shower of blue sparks.',
      params: { width: 1.26, depth: 0.44, radius: 0.25, throwSpeed: 6.1, sinkTime: 0.31, count: 14 },
      colors: ['#31bfff', '#27335b', '#916bff', '#ddffff'], speed: 1.24,
    },
  },
  build(fx) { sink(fx, false); },
  reduced(fx) { sink(fx, true); },
});
