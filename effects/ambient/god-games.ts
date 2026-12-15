import { defineEffect, ease, keys } from '../../core/index.ts';
import { fingerShadows, landSlab, openPalm } from '../../shapes/ambient-palm.ts';

type Params = 'palmSpan' | 'liftHeight' | 'shadowLength' | 'tilt' | 'ridges' | 'ridgeHeight' | 'spread' | 'dust' | 'rubble';

/** The whole lift, in seconds: the hand slides in, raises the land, holds it up, then sets it down. */
const T = 3.3;
/** Where the lift starts and ends, as shares of the effect, and when the land is set down again. */
const LIFT_FROM = 0.18;
const LIFT_TO = 0.7;
const DOWN_FROM = 0.78;
const DOWN_TO = 0.92;
/** The last share of the effect over which everything shrinks to nothing, so it ends empty and never pops. */
const GONE_FROM = 0.9;
/** Seconds the shadows and the land take to grow in, as a share of the effect. */
const APPEAR = 0.12;

const clamp = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

export default defineEffect({
  id: 'ambient.god-games',
  title: 'Open palm lift',
  category: 'ambient',
  use: 'A giant hand rises under a patch of land and lifts it into the sky, its ridges tilting, while the hand\'s shadow stretches over the plain. Play it at the foot of the land being raised, for a god game\'s terraform or a world-shaping power.',
  find: {
    en: ['god game', 'terraform', 'raise land', 'giant hand', 'lift terrain', 'palm', 'divine power', 'simulation', 'world shaping', 'earthquake lift'],
    zh: ['上帝游戏', '地形抬升', '巨手', '造山', '大地隆起', '神之手', '模拟经营'],
  },
  events: ['spell.cast', 'break.stone'],
  timing: 'once',
  duration: T,
  extent: 3.1,
  center: [0.4, 1.3],
  extentMax: 7.5,
  params: {
    palmSpan: { default: 2.4, min: 1.4, max: 3.6, about: 'Width of the lifted land in units; the hand beneath it is a little wider.' },
    liftHeight: { default: 1.3, min: 0.4, max: 2.2, about: 'How far the land is raised, in units.' },
    shadowLength: { default: 1.4, min: 0.6, max: 2.2, about: 'How far the fingers\' shadows stretch over the plain at the top of the lift, in widths of the land.' },
    tilt: { default: 10, min: 0, max: 30, about: 'How far the raised land tips toward the sky, in degrees; 0 lifts it level.' },
    ridges: { default: 4, min: 2, max: 7, about: 'Ridges along the top of the land. Rounded to a whole number.' },
    ridgeHeight: { default: 0.4, min: 0.15, max: 0.6, about: 'How high the ridges stand over the land, as a share of its half-width.' },
    spread: { default: 1, min: 0.6, max: 1.5, about: 'How wide the fingers and thumb fan out: 0.6 a closed hand, 1.5 spread wide.' },
    dust: { default: 14, min: 0, max: 30, about: 'Clouds of dust that billow from the ground as the land tears free; 0 for none.' },
    rubble: { default: 10, min: 0, max: 24, about: 'Stones that shake loose from the raised land and fall; 0 for none.' },
  },
  variants: {
    titan: {
      about: 'A colossal lift: a wide hand raising a whole mountain high and casting a long shadow.',
      params: { palmSpan: 3.4, liftHeight: 2, shadowLength: 2, tilt: 6, rubble: 20, dust: 24 }, shake: 1.6, pitch: 0.8,
    },
    gentle: {
      about: 'A slow, level raising with almost no dust, for a calm terraform in a builder game.',
      params: { liftHeight: 0.7, tilt: 0, dust: 4, rubble: 0, shadowLength: 1 }, speed: 0.7, shake: 0.3,
    },
    toppling: {
      about: 'A violent tip: the land is thrown sharply on its side, its tall ridges shedding stones.',
      params: { tilt: 28, ridges: 6, ridgeHeight: 0.58, rubble: 24 }, speed: 1.2,
    },
    desert: {
      about: 'A sand-coloured dune lifted in a storm of dust.',
      colors: ['#d9a441', '#8a5a2b', '#ffe29a', '#fff4d6'], params: { dust: 30, ridges: 3, ridgeHeight: 0.3, rubble: 3 },
    },
    frozen: {
      about: 'An icy chunk of tundra lifted by a pale blue hand, its ridges sharp and its shadow long.',
      colors: ['#9fe3ff', '#3a6fa8', '#e8fbff', '#ffffff'], params: { ridges: 6, ridgeHeight: 0.55, dust: 6, shadowLength: 1.8 },
    },
    bareHand: {
      about: 'Just the giant hand and its shadow: no land, dust or stones, for lifting the game\'s own terrain.',
      params: { spread: 1.2 }, parts: { land: { off: true }, dust: { off: true }, rubble: { off: true } },
    },
  },
  build(fx) {
    const W = fx.p.palmSpan / 2;
    const flat = fx.look.solid > 0;
    const ridges = Math.round(fx.p.ridges);
    const tilt = (fx.p.tilt * Math.PI) / 180;
    // How far the land has been raised, 0 to 1: up over the lift, held, then set back down.
    const up = (u: number): number => ease.smooth(clamp((u - LIFT_FROM) / (LIFT_TO - LIFT_FROM)));
    const lift = (u: number): number => up(u) * (1 - ease.smooth(clamp((u - DOWN_FROM) / (DOWN_TO - DOWN_FROM))));
    // Everything grows in at the start and shrinks away at the end, solid, so the last drawing is empty in every style.
    const size = (u: number): number => ease.outCubic(clamp(u / APPEAR)) * (1 - ease.in(clamp((u - GONE_FROM) / (1 - GONE_FROM))));
    const slide = (u: number): number => ease.outCubic(clamp(u / 0.24));
    const landY = (u: number): number => 0.5 * W + fx.p.liftHeight * lift(u);
    const dim = flat ? undefined : (u: number): number => 1 - ease.in(clamp((u - GONE_FROM) / (1 - GONE_FROM)));

    // The shadow on the plain is laid flat on the ground. Its quad covers the palm's shadow and the fingers' reach.
    const left = -1.0 * W;
    const right = (0.9 + fx.p.shadowLength + 0.2) * W;
    const sx = (right - left) / 2;
    const sy = 0.85 * W;
    fx.shape(fingerShadows, {
      name: 'shadow', space: 'ground', pos: [(left + right) / 2, 0], size: [(u) => sx * size(u), (u) => sy * size(u)], color: 'secondary', glow: 0,
      alpha: flat ? undefined : (u) => (0.3 + 0.7 * up(u)) * (dim ? dim(u) : 1),
      p: { w: (u) => W * size(u), len: (u) => fx.p.shadowLength * (0.15 + 0.85 * up(u)), gap: 0.45, dim: 0.6, cx: (u) => ((left + right) / 2) * size(u) },
    });

    // The hand: rises under the land from the side, then carries it.
    fx.shape(openPalm, {
      name: 'hand', pos: (u) => [-(1 - slide(u)) * 2 * W, landY(u) - 0.7 * W + 0.45 * W],
      size: [(u) => 2.4 * W * size(u), (u) => 1.25 * W * size(u)], color: 'core', color2: 'accent', color3: 'primary', glow: 0.7, alpha: dim,
      p: { w: (u) => W * size(u), spread: fx.p.spread, reach: 1, bloom: 1, creases: 1 },
    });

    // The land: grows in at rest, is lifted, tilts toward the sky and is set down again.
    fx.shape(landSlab, {
      name: 'land', pos: (u) => [0, landY(u)], rot: (u) => tilt * up(u) * (1 - ease.smooth(clamp((u - DOWN_FROM) / (DOWN_TO - DOWN_FROM)))),
      size: [(u) => 1.15 * W * size(u), (u) => 0.85 * W * size(u)], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, alpha: dim,
      p: { w: (u) => W * size(u), ridges, amp: fx.p.ridgeHeight, thick: 0.5 },
    });

    // Dust billows up from the ground along the land's foot while it tears free.
    fx.sprites({
      name: 'dust', sprite: 'puff', at: LIFT_FROM * T, count: fx.p.dust * fx.intensity, emit: 0.4 * T, life: [0.7, 1.3],
      from: { shape: 'box', w: 2.2 * W, h: 0.15 * W, at: [0, 0.05 * W] }, dir: Math.PI / 2, spread: 1.6, speed: [0.3, 1.1], gravity: -0.3, drag: 1.2,
      size: [0.14, 0.3], sizeOver: keys([0, 0.5], [0.3, 1], [1, 0.4]), alphaOver: flat ? undefined : keys([0, 0], [0.15, 0.6], [1, 0]),
      color: ['accent', 'secondary'], glow: 0.2, close: { size: keys([0, 1], [0.5, 0]) },
    });
    // Stones shake loose from the raised land and fall: real gravity, which a game's gravity and wind scale.
    fx.sprites({
      name: 'rubble', sprite: 'shard', at: (LIFT_FROM + 0.12) * T, count: fx.p.rubble * fx.intensity, emit: 0.42 * T, life: [0.6, 1.0],
      from: { shape: 'box', w: 1.7 * W, h: 0.3 * W, at: [0, 0.8 * W + fx.p.liftHeight * 0.6] }, speed: [0, 0.7], gravity: 6, drag: 0.1,
      size: [0.05, 0.11], sizeOver: keys([0, 1], [0.8, 1], [1, 0.3]), rot: [0, 6.28], spin: [-5, 5], aspect: [1, 1.8],
      color: ['primary', 'secondary', 'accent'], glow: 0, close: { size: keys([0, 1], [0.5, 0]) },
    });

    fx.light({ name: 'hand', at: 0.1 * T, dur: 0.82 * T, pos: [0, 0.2 * W], color: 'core', intensity: keys([0, 0], [0.25, 0.9], [0.75, 0.9], [1, 0]), radius: 3.2 * W });
    fx.sound('sweep', { volume: 0.5 });
    fx.sound('rise', { at: LIFT_FROM * T, volume: 0.6 });
    fx.feel({ at: LIFT_FROM * T, shake: 0.1 });
  },
});
