import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { clayCut, clayPat, sealDie } from '../../shapes/clay-sigils.ts';

type Params = 'count' | 'radius' | 'interval' | 'cutWidth' | 'roughness' | 'crumbs' | 'lift';
const duration = 2.3;

function stamp(fx: Fx<Params>, calm: boolean) {
  const { radius, interval, cutWidth, roughness, crumbs, lift } = fx.p;
  const n = Math.round(fx.p.count);
  const r = radius * Math.sqrt(fx.intensity);
  const strike = keys([0, 0], [0.055, 1], [0.18, 0.62]);
  const travel = keys([0, 1], [0.38, 0.09], [0.46, 0], [0.56, 0], [1, 1]);
  const toolSize = keys([0, 0], [0.24, 1], [0.68, 1], [1, 0]);
  for (let i = 0; i < n; i++) {
    const hit = 0.32 + i * interval;
    const end = duration - 0.09 - (n - i - 1) * 0.045;
    const x = (i - (n - 1) * 0.5) * 1.91 * r;
    const y = r * (fx.rand.range(-0.065, 0.065) - 0.25);
    const rot = fx.rand.range(-0.13, 0.13);
    const pos = [x, y] as const;
    const open = (t: number) => ease.outCubic(Math.min(1, t / 0.22));
    const close = (t: number) => ease.inOut(Math.min(1, Math.max(0, (end-t) / 0.36)));
    const pressure = (t: number) => t < hit ? 0 : strike(t - hit);
    const width = (t: number) => r * open(t) * close(t) * (0.85 + 0.19 * pressure(t));
    const height = (t: number) => r * open(t) * close(t) * (0.95 - 0.15 * pressure(t));
    fx.shape(clayPat, {
      name: 'clay', dur: end, pos, rot, size: [u => width(u*end), u => height(u*end)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { roughness, press: u => Math.min(1, 1.6 * pressure(u*end)) },
    });
    // The impression and its bed change size together, even during the release.
    const life = end - hit;
    fx.shape(clayCut, {
      name: 'sigils', at: hit, dur: life, pos, rot,
      size: [u => width(hit + life*u), u => height(hit + life*u)],
      color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
      p: { die: i, cut: cutWidth, fresh: u => (calm ? 0 : fall(0.12, ease.out)(Math.min(1, u*life/0.31))) },
    });
    if (!calm) {
      fx.shape(sealDie, {
        name: 'stamp', at: hit - 0.16, dur: 0.34,
        pos: u => [x, y + r * (0.55 + lift * travel(u))], size: u => 0.89*r*toolSize(u),
        color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
      });
      fx.sprites({
        name: 'crumbs', sprite: 'shard', count: Math.round(crumbs * fx.intensity), at: hit,
        from: { shape: 'ring', r: r*0.68, at: pos }, spread: 0.34,
        life: [0.18, 0.35], speed: [1.3*r, 2.45*r], gravity: 5*r, drag: 3,
        size: [0.041*r, 0.083*r], sizeOver: fall(0.28, ease.in), spin: [-8, 8],
        color: ['accent', 'primary', 'secondary'], glow: 0,
      });
      fx.feel({ at: hit, shake: 0.048 });
    }
    fx.sound('hit', { at: hit, pitch: 0.71 + i * 0.11, volume: 0.57 });
  }
}

export default defineEffect({
  id: 'arcane.clay-sigils', title: 'Clay sigils', category: 'arcane',
  use: 'Place at the centre of a ritual lock to press a row of distinct sigils into soft clay one by one.',
  find: {
    en: ['clay sigils pressed sequentially', 'stamp runes into wet clay', 'ritual seal sequence', 'imprint clay tokens one by one'],
    zh: ['依次压印泥土符文', '陶泥印章', '逐个盖印', '符印解锁'],
  },
  events: ['spell.cast'], timing: 'once', duration, extent: 3.1, extentMax: 4.9,
  kind: 'glyph', objects: ['clay', 'stamp'], elemental: true,
  params: {
    count: { default: 3, min: 2, max: 4, about: 'Number of clay seals in the row, rounded to whole stamps.' },
    radius: { default: 0.96, min: 0.62, max: 1.15, about: 'Half-size of each clay blank in units, including its margin.' },
    interval: { default: 0.36, min: 0.23, max: 0.39, about: 'Seconds between consecutive impressions.' },
    cutWidth: { default: 0.078, min: 0.048, max: 0.108, about: 'Half-width of each carved stroke relative to the blank.' },
    roughness: { default: 1, min: 0.25, max: 1.65, about: 'Amount of uneven clay pushed out around the edge.' },
    crumbs: { default: 8, min: 3, max: 16, about: 'Pieces of clay thrown out by each impact.' },
    lift: { default: 1.16, min: 0.55, max: 1.65, about: 'Height the die lifts between presses in blank radii.' },
  },
  variants: {
    terracotta: { about: 'Deep cuts and a ragged ochre rim suit an ancient pottery seal.', colors: ['#dd8850', '#762e1d', '#ffcc78', '#ffe6ad'], params: { roughness: 1.5, cutWidth: 0.095, crumbs: 15 } },
    jadePair: { about: 'Two large polished green marks for a paired lock.', colors: ['#60cfad', '#183c42', '#f4d384'], params: { count: 2, radius: 1.12, interval: 0.39, roughness: 0.32 } },
    fastCipher: { about: 'A quick four-sign inscription for a short puzzle confirmation.', params: { count: 4, radius: 0.72, interval: 0.24, lift: 0.74 }, speed: 1.3, parts: { crumbs: { off: true } } },
  },
  build(fx) { stamp(fx, false); },
  reduced(fx) { stamp(fx, true); },
});
