import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/index.ts';

/** Seconds the whole toss lasts. The last petal has landed and gone well before it. */
const DURATION = 2;
/** Downward pull on a petal, in units a second squared. The game's `gravity` option scales it. */
const PULL = 4.5;
/** How far below the hands the runner lies, in units. */
const FLOOR = -1.2;
/** Where a petal's quick turn-over is in its flight: the flip fills the middle of its life. */

export default defineEffect({
  id: 'ambient.ceremonies',
  title: 'Petal toss',
  category: 'ambient',
  kind: 'spray',
  objects: [],
  use: 'A flower girl, a bride or a guest throws a handful of petals at a wedding or a parade. Play it at the thrower\'s hands, pointing along +x, the way the petals fly.',
  find: {
    en: ['petal toss', 'flower petals', 'wedding', 'flower girl', 'rose petals', 'throw petals', 'ceremony', 'confetti petals', 'bouquet'],
    zh: ['抛花瓣', '花瓣', '婚礼', '花童', '玫瑰花瓣', '撒花', '典礼'],
  },
  events: ['victory', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: 3.2,
  center: [2.2, -0.4],
  extentMax: 6.5,
  source: 'ceremonies/flower-girl-toss',
  params: {
    amount: { default: 26, min: 8, max: 60, about: 'How many petals are in the handful.' },
    height: { default: 1, min: 0.5, max: 1.6, about: 'How high the petals are thrown: 0.5 a low underhand fling, 2 a toss high over the head.' },
    reach: { default: 1, min: 0.6, max: 1.4, about: 'How hard they are flung forward, so how far along +x they land.' },
    spread: { default: 1, min: 0.3, max: 1.5, about: 'How wide the fan of the arc is: 0.3 a narrow stream, 1.8 nearly a half circle.' },
    spin: { default: 1, min: 0.5, max: 4, about: 'How many times each petal turns over on its way down; fractions are fine, a petal just ends on its edge.' },
    petalSize: { default: 1, min: 0.6, max: 2, about: 'Size of each petal; 2 is twice as large.' },
    flutter: { default: 1, min: 0, max: 2, about: 'How much the petals sway side to side as they drop; 0 for a dead fall.' },
    glints: { default: 8, min: 0, max: 20, about: 'Small bright glints caught on the petals as they turn; 0 for none.' },
  },
  variants: {
    blossom: {
      about: 'Soft pink and white cherry blossom: many small light petals drifting slowly down.',
      colors: ['#e8397a', '#ff7fae', '#b01e5c', '#ffe3ef'], params: { amount: 55, petalSize: 1, flutter: 1.7, reach: 0.8 }, gravity: 0.5, speed: 0.8, glow: 0.4,
    },
    autumn: {
      about: 'Dry autumn leaves thrown by the handful: gold and rust, larger and heavier, with little sway.',
      colors: ['#e0742a', '#ffc13b', '#9b3d12', '#fff0b0'], params: { petalSize: 1.5, flutter: 0.4, amount: 22, spin: 2.2 }, gravity: 1.3, shapes: { shard: 'diamond' },
    },
    fling: {
      about: 'A big overhead fling for a finale: a high, wide, far-reaching arc with plenty of petals.',
      params: { amount: 52, height: 1.5, reach: 1.3, spread: 1.4, glints: 16 },
    },
    quiet: {
      about: 'A shy little toss: a few petals dropped just ahead, with no bright glints.',
      params: { amount: 14, height: 0.6, reach: 0.7, spread: 0.6, petalSize: 1.4, glints: 0 }, scale: 0.9,
    },
    yellowFlowers: {
      about: 'Bright yellow flower petals scattered low and wide along a street, settling across the ground.',
      colors: ['#f5c518', '#ffe14d', '#d99b00', '#fff7b2'],
      params: { amount: 52, height: 0.5, reach: 1.4, spread: 1.4, petalSize: 1.3, flutter: 1.4, glints: 0 },
      parts: { swoosh: { off: true }, glints: { off: true } },
      glow: 0.3,
    },
  },
  build(fx) {
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    // Soft themes blur a thin petal, so they draw it larger to keep its weight.
    const soften = 1 + 0.45 * fx.look.edge;
    const { height, reach, spread, spin, flutter } = fx.p;
    const size = fx.p.petalSize;

    // The aim of the throw: higher throws leave steeper and a little faster, so they also go up higher and come down
    // later. A petal's own throw varies inside the fan, so the handful opens out into one wide arc.
    const lift = 0.35 + 0.4 * height;
    const throwSpeed: readonly [number, number] = [reach * (1.6 + 0.8 * height), reach * (3.8 + 1 * height)];
    const fan = 0.8 * spread;

    // Unrecoloured, a toss is rose petals: red, pale pink and gold-edged white. Given colours of its own the three
    // layers take primary, secondary and accent, so every colour of a list shows.
    const own = (role: Role, fallback: Role): Role => (fx.recoloured() ? role : fallback);
    const rose = own('primary', 'bad');
    const blush = own('secondary', 'accent');
    const pale = own('accent', 'gold');
    const hot: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';

    // The turn-over: a petal is flat to the eye, edge on, flat again, `spin` times between hand and floor. Edge on it
    // is thin (width shrinks as its length stretches), and it is brightest just after it has come round and faces the
    // light. Each petal starts at its own point in the turn. The flat themes keep a petal at least 0.35 wide.
    const flip = (u: number, r: number, turns: number): number => Math.cos(Math.PI * (turns * u + r));
    const face = flat ? 0.5 : 0.2;
    const turnOver = (turns: number, catchLight: boolean) => (p: { u: number; r: readonly [number, number, number, number]; size: number; aspect: number; glow: number }): void => {
      const c = Math.abs(flip(p.u, p.r[0], turns));
      const w = face + (1 - face) * c;
      p.size *= w;
      p.aspect /= w;
      if (catchLight && !flat) p.glow = Math.min(1, 0.15 + 0.85 * c ** 6);
    };

    // The fling itself: a pale streak along the arc the hand throws on, quick and gone before the petals land.
    const arc = (s: number, u: number): Vec2 => {
      const a = 0.25 + 1.5 * s;
      const r = 0.5 + 1.8 * reach * s * (0.4 + 0.6 * ease.out(Math.min(1, u * 2)));
      return [r * Math.cos(lift * (1 - s) + (1 - s) * 0.3) * (0.6 + 0.4 * s), r * Math.sin(a * 0.45 + lift * 0.5) * (0.8 + 0.5 * height * s) - 0.3 * s * s];
    };
    fx.ribbon({
      name: 'swoosh', dur: 0.32, path: arc, head: keys([0, 0], [0.7, 1]), tail: keys([0, 0], [0.25, 0], [1, 1]),
      width: (u) => 0.22 * (1 - u * 0.6) * Math.sqrt(fx.look.chunk) * (1 + 0.3 * fx.look.edge), color: ['core', blush, pale], alpha: fade(0.15, 0.5), glow: 0.8,
    });

    // The handful: three kinds of petal in one throw. Gravity is the effect's own pull, which the game's `gravity` scales;
    // petals that have come to the runner shrink away, solid, instead of fading to nothing.
    const petals = (name: string, role: Role | readonly Role[], share: number, scale: number, turns: number) => {
      fx.sprites({
        name, sprite: 'petal', count: Math.round(fx.p.amount * share * n), emit: 0.25, life: [1, 1.5],
        from: { shape: 'disc', r: 0.18, at: [0.1, 0] }, dir: lift, spread: fan * 2, speed: throwSpeed,
        gravity: PULL * (0.85 + 0.3 * scale), drag: 0.5, size: [0.3 * scale * size * soften, 0.42 * scale * size * soften],
        sizeOver: keys([0, 0.5], [0.08, 1], [0.78, 1], [1, 0]), rot: [-TAU / 2, TAU / 2], spin: [-3 * spin, 3 * spin],
        wobble: flutter > 0 ? { amp: 0.28 * flutter, freq: 2.2 } : undefined, alphaOver: pix || flat ? undefined : fade(0.05, 0.3),
        color: role, glow: flat ? 0 : 1, each: turnOver(turns, true),
      });
    };
    petals('petals', rose, 0.45, 1, spin);
    petals('blush', blush, 0.3, 0.85, spin * 1.2);
    petals('gold', pale, 0.25, 0.7, spin * 0.8);

    // Glints: small bright sparks that catch the light as a petal turns, strewn along the arc and dying quickly.
    if (fx.p.glints > 0) {
      fx.sprites({
        name: 'glints', sprite: 'spark', count: Math.round(fx.p.glints * n), emit: 0.8, at: 0.1, life: [0.14, 0.26],
        from: { shape: 'disc', r: 0.3, at: [0.4, 0.1] }, dir: lift, spread: fan * 2.2, speed: [reach * 1.6, reach * 4.6], gravity: PULL * 0.7, drag: 1.2,
        size: [0.05, 0.09], aspect: [1.5, 3], sizeOver: keys([0, 1], [0.6, 0.8], [1, 0]), alphaOver: pix || flat ? undefined : fade(0.1, 0.5), color: [hot, 'accent'], glow: flat ? 0 : 1,
      });
    }

    // The ones that came to rest: a few petals lie on the runner a moment, then are gone, so the toss ends on the floor.
    fx.sprites({
      name: 'resting', sprite: 'petal', count: Math.round(fx.p.amount * 0.3 * n), emit: 0.45, at: 0.85, life: [0.55, 0.9],
      from: { shape: 'box', w: 3.2 * reach, h: 0.18, at: [3.3 * reach * (0.5 + 0.5 * height) ** 0.35, FLOOR] }, speed: 0,
      size: [0.2 * size, 0.28 * size], aspect: [1.2, 2], rot: [-TAU / 2, TAU / 2], sizeOver: keys([0, 0], [0.12, 1], [0.7, 1], [1, 0]),
      color: [pale, rose, blush], glow: flat ? 0 : 0.2,
    });

    fx.sound('whoosh', { volume: 0.5, pitch: 1.3 });
    fx.sound('sparkle', { at: 0.12, volume: 0.25 });
  },
});
