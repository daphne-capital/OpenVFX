import { bump, clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { hare } from '../../shapes/ambient-familiars.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'leafCount' | 'gather' | 'clarity' | 'leafSize' | 'swirl' | 'spread' | 'hareSize' | 'flecks' | 'scatter';

// The whole play, in seconds. The leaves gather over `settle` (set by `gather`); the hare holds, then comes apart
// into the leaves that blow off, all inside this.
const DURATION = 3.4;
// Where the hare starts to come apart, and how long that takes.
const OUT = 2.35;
const OUT_LEN = 0.7;
// Where the hare's top (ears) sits as a share of the quad's half-height, and the centre of mass of its body: the quad is
// lifted by this so the hare's feet stand on the origin.
const FEET = 0.64;

/**
 * The whole arrival. `calm` is the reduced-motion version: the same leaves drawing in and the same hare, but the
 * leaves slide straight in instead of swirling and the hare does not drop, perk its ears or blow apart.
 */
function arrive(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  // How long the leaves take to reach the hare. Everything else is timed from it.
  const settle = 1.3 / fx.p.gather;
  const H = 1.42 * fx.p.hareSize;
  const spread = fx.p.spread;
  // The point the leaves pull in to: the middle of the hare's body.
  const heart: [number, number] = [0.05 * H, FEET * H * 0.85];
  const swirl = calm ? 0 : fx.p.swirl;
  const clarity = clamp01(fx.p.clarity);

  // ---- the hare's own timing, in seconds from the start of the play
  const lineAt = 0.4 * settle;
  const lineEnd = 1.05 * settle;
  const fillAt = 0.85 * settle;
  const fillEnd = Math.min(settle + 0.45, OUT - 0.1);
  const perkAt = fillEnd - 0.15;
  const hareAt = lineAt;
  const hareDur = DURATION - hareAt;
  // The shape's curves are read over the layer's own 0..1; these turn that back into play seconds.
  const t = (u: number): number => hareAt + u * hareDur;
  const share = (a: number, b: number, e: (x: number) => number = ease.smooth) => (u: number): number => e(clamp01((t(u) - a) / (b - a)));
  // The edge is ragged while the leaves are still gathering and sharpens to what clarity asks for.
  const ragged = 0.34;
  const fuzzEnd = 0.03 + (1 - clarity) * 0.2;
  const fuzz = (u: number): number => ragged + (fuzzEnd - ragged) * share(lineAt, lineEnd + 0.35, ease.out)(u);
  const settleDrop = (u: number): number => ease.outBack(clamp01((t(u) - fillAt) / (fillEnd + 0.2 - fillAt)));

  // ---- the ground it settles on
  if (flat) {
    fx.shape(solidRing, {
      name: 'ripple', at: settle * 0.95, dur: 0.5, space: 'ground', size: 1.6 * H, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { radius: ramp(0.2, 0.85, ease.outCubic), width: ramp(0.09 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'ripple', at: settle * 0.95, dur: 0.6, space: 'ground', size: 1.9 * H, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.7,
      alpha: keys([0, 0], [0.2, 0.7], [1, 0]), p: { radius: ramp(0.15 / 1.2, 0.8 / 1.2, ease.outCubic), width: ramp(0.1 / 1.2, 0.02 / 1.2), bloom: 0.6 },
    });
  }

  // ---- the glow behind it, for soft-light themes
  if (soft) {
    fx.shape(glow, {
      name: 'glow', at: lineAt, dur: DURATION - lineAt, pos: [0, FEET * H * 0.9], size: [1.3 * H, 1.5 * H], color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => 0.32 * ease.smooth(clamp01((t(u) - fillAt) / (fillEnd - fillAt))) * (1 - ease.smooth(clamp01((t(u) - OUT) / OUT_LEN))), p: { power: 1.7, radius: 0.85 },
    });
  }

  // ---- the hare: a ragged outline that sharpens, fills in from the ground up, then comes apart from the ears down
  fx.shape(hare, {
    name: 'hare', at: hareAt, dur: hareDur,
    pos: (u) => [0, FEET * H * (calm ? 1 : 1 + 0.18 * (1 - settleDrop(u)) - 0.04 * Math.max(0, 1 - settleDrop(u)))],
    size: (u) => H * (calm ? 1 : 0.94 + 0.06 * settleDrop(u)),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.5,
    alpha: keys([0, 1], [0.985, 1], [1, 0]),
    p: {
      line: share(lineAt, lineEnd),
      fill: share(fillAt, fillEnd),
      fade: calm ? share(OUT, OUT + OUT_LEN, ease.linear) : share(OUT, OUT + OUT_LEN, ease.inOut),
      fuzz,
      perk: calm ? 1 : share(perkAt, perkAt + 0.35, ease.outBack),
      twitch: calm ? 0 : (u) => 0.1 * bump(0.5)(clamp01((t(u) - (fillEnd + 0.15)) / 0.5)) * Math.sin((t(u) - fillEnd) * 26),
    },
  });
  // A bright eye that opens as the body fills.
  fx.shape(glow, {
    name: 'eye', at: fillEnd - 0.1, dur: OUT + 0.2 - (fillEnd - 0.1),
    pos: [0.17 * H, 0.92 * H], size: 0.11 * H * Math.sqrt(chunk), color: 'core', color2: 'core', glow: 1,
    alpha: (u) => ease.smooth(clamp01(u / 0.12)) * (1 - ease.smooth(clamp01((u - 0.85) / 0.15))), p: { power: 1.5, radius: 0.8 },
  });

  // ---- the leaves
  // Dry leaves lying along a path, lifted into a swirl that tightens on the hare. They turn about the middle of the
  // play (`orbit`) while `pull` draws them in over their life, so each one spirals to the point and is gone there.
  const leafLife: [number, number] = [0.72 * settle, settle];
  const reach = (kind: number) => ({
    from: { shape: 'box' as const, w: 2 * spread * (kind === 0 ? 1 : 0.8), h: 0.4 * spread, at: [0, 0.2] as [number, number] },
    dir: Math.PI / 2, spread: 1.6, speed: [0.4, 1.8] as [number, number], drag: 0.8,
    orbit: [2.1 * swirl, 3.6 * swirl] as [number, number], pull: { to: heart, over: keys([0, 0], [0.3, 0.05], [1, 1]) },
  });
  const leafSize = fx.p.leafSize;
  const leaf = (kind: number, role: 'primary' | 'secondary' | 'accent', share: number): void => {
    fx.sprites({
      name: 'leaves', sprite: 'petal', count: fx.p.leafCount * share * n, emit: 0.4 * settle, life: leafLife, ...reach(kind),
      size: [0.15 * leafSize, 0.25 * leafSize], aspect: [1.1, 1.7], rot: [0, 6.28], spin: calm ? [-1, 1] : [-7, 7],
      sizeOver: keys([0, 0.3], [0.12, 1], [0.78, 0.95], [1, 0]), color: role, glow: 0.6,
      wobble: calm ? undefined : { amp: 0.12, freq: 2 },
    });
  };
  leaf(0, 'primary', 0.36);
  leaf(1, 'secondary', 0.3);
  leaf(2, 'accent', 0.34);

  // Specks and dust the leaves kick up, gathering with them and glinting as they arrive.
  fx.sprites({
    name: 'flecks', sprite: 'mote', count: fx.p.flecks * n, emit: 0.5 * settle, at: 0.05, life: [0.6 * settle, 0.95 * settle],
    from: { shape: 'box', w: 1.8 * spread, h: 0.5 * spread, at: [0, 0.3] }, dir: Math.PI / 2, spread: 2, speed: [0.3, 1.4], drag: 0.8,
    orbit: [2.6 * swirl, 4.2 * swirl], pull: { to: heart, over: keys([0, 0], [0.3, 0.05], [1, 1]) },
    size: [0.045, 0.085], sizeOver: keys([0, 0.4], [0.15, 1], [0.8, 1], [1, 0]), color: ['accent', 'core'], glow: 1,
  });

  // The ending: the hare comes apart and its leaves blow off to one side and fall.
  if (fx.p.scatter >= 1) {
    const hareBox = { shape: 'box' as const, w: 0.35 * H, h: 0.9 * H, at: [0, FEET * H] as [number, number] };
    fx.sprites({
      name: 'drift', sprite: 'petal', at: OUT, count: fx.p.scatter * 0.65 * n, emit: 0.32, life: [0.38, 0.62], from: hareBox,
      dir: 0.5, spread: 1, speed: [1.8, 4], drag: 1.6, gravity: 2.4, size: [0.1 * leafSize, 0.17 * leafSize], aspect: [1.2, 1.9], rot: [0, 6.28], spin: [-6, 6],
      sizeOver: keys([0, 0.5], [0.15, 1], [0.7, 0.9], [1, 0]), color: ['primary', 'secondary'], glow: 0.35,
    });
    fx.sprites({
      name: 'drift', sprite: 'petal', at: OUT + 0.05, count: fx.p.scatter * 0.35 * n, emit: 0.3, life: [0.35, 0.55], from: hareBox,
      dir: 1.1, spread: 1.1, speed: [1.4, 3.2], drag: 1.6, gravity: 2, size: [0.1 * leafSize, 0.17 * leafSize], aspect: [1.2, 1.9], rot: [0, 6.28], spin: [-6, 6],
      sizeOver: keys([0, 0.5], [0.15, 1], [0.7, 0.9], [1, 0]), color: 'accent', glow: 0.35,
    });
  }

  fx.light({
    name: 'glow', at: lineAt, dur: DURATION - lineAt, pos: [0, FEET * H], color: 'primary', radius: 3.2 * H,
    intensity: (u) => 0.9 * ease.smooth(clamp01((t(u) - fillAt) / (fillEnd - fillAt))) * (1 - ease.smooth(clamp01((t(u) - OUT) / OUT_LEN))),
  });
  fx.sound('whoosh', { volume: 0.7 });
  fx.sound('sparkle', { at: settle * 0.95, volume: 0.6 });
}

export default defineEffect({
  id: 'ambient.familiars',
  title: 'Familiars and spirit companions',
  category: 'ambient',
  use: 'A spirit companion arrives: dry leaves swirl in around one point and sharpen into a hare that settles upright. Play it where the companion will sit.',
  find: {
    en: ['familiar', 'spirit companion', 'summon companion', 'pet arrives', 'spirit animal', 'hare', 'rabbit', 'leaves swirl', 'leaf gather', 'nature spirit', 'animal spirit'],
    zh: ['使魔', '灵兽', '宠物出现', '召唤伙伴', '树叶聚集', '野兔', '精灵伙伴', '落叶'],
  },
  events: ['spawn', 'teleport.in'],
  timing: 'once',
  duration: DURATION,
  extent: 3,
  center: [0, 1],
  extentMax: 5.6,
  params: {
    leafCount: { default: 36, min: 8, max: 80, about: 'How many dry leaves swirl in and gather.' },
    gather: { default: 1, min: 0.7, max: 2, about: 'How fast the leaves gather: 2 pulls them in twice as fast, 0.7 lets them wander in slowly.' },
    clarity: { default: 0.85, min: 0, max: 1, about: 'How clearly the hare forms: 1 a clean sharp outline, 0 a ragged, smudged one.' },
    leafSize: { default: 1, min: 0.6, max: 2, about: 'Size of each leaf.' },
    swirl: { default: 1, min: 0, max: 2, about: 'How fast the leaves turn around the hare as they come in; 0 sends them straight in.' },
    spread: { default: 2, min: 1.4, max: 3.6, about: 'How far the leaves lie from the hare when they start, in units.' },
    hareSize: { default: 1, min: 0.7, max: 1.8, about: 'Size of the hare; 1 is a hare about two units tall.' },
    flecks: { default: 18, min: 0, max: 40, about: 'Glinting specks that gather with the leaves; 0 for none.' },
    scatter: { default: 16, min: 0, max: 36, about: 'Leaves the hare blows apart into at the end; 0 for none.' },
  },
  variants: {
    blossom: {
      about: 'A spring blossom hare: pale pink petals drifting in slowly and a soft, clear hare.',
      colors: ['#ff9ec8', '#ffd0e4', '#ffffff', '#fff3c4'], params: { gather: 0.8, leafSize: 1.3, swirl: 0.6, clarity: 1 },
    },
    spectral: {
      about: 'A cold spirit hare: sparse cyan leaves and many motes, a clear outline and a long ghostly gather.',
      colors: ['#6fe8ff', '#2f6bff', '#b9f6ff', '#e8fdff'], params: { leafCount: 14, flecks: 40, gather: 0.75, clarity: 1, scatter: 8 },
    },
    gale: {
      about: 'A gale: a crowd of small leaves whipped round fast into a rougher, smudged hare.',
      params: { leafCount: 76, leafSize: 0.7, swirl: 2, gather: 1.8, clarity: 0.2, spread: 3.6, scatter: 32 },
    },
    mini: {
      about: 'A small woodland hare: few leaves, a small shape and a quick arrival.',
      scale: 0.7, params: { leafCount: 18, hareSize: 0.8, spread: 1.8, gather: 1.5, flecks: 8, scatter: 8 },
    },
    ember: {
      about: 'An autumn-fire hare: deep red and orange leaves and glowing flecks, with no leaves left behind at the end.',
      colors: ['#ff7a1a', '#a31d0a', '#ffd23f', '#fff0c0'], params: { flecks: 30, leafSize: 1.2 }, parts: { drift: { off: true } },
    },
  },
  build(fx) {
    arrive(fx, false);
  },
  reduced(fx) {
    arrive(fx, true);
  },
  source: 'familiars/scattered-leaves-arrive',
});
