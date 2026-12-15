import { at, clamp01, defineEffect, ease, fade, fall, keys, lerp } from '../../core/index.ts';
import type { Curve, Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { sailHull, sailRibs, sailTanks } from '../../shapes/tech-sail-lung.ts';

type Params = 'breathRate' | 'liftBreaths' | 'ribs' | 'ribSpread' | 'tanks' | 'ballast' | 'length' | 'girth' | 'lift' | 'mist' | 'light';

/** The standing loop: breaths come in whole numbers per period. 6 s is a whole number of frames at 12 and 15 fps. */
const PERIOD = 6;
/** How full the hull stays once it has breathed out (0 to 1 of its swelling). */
const BASE = 0.3;
/** Seconds the ending takes. */
const RELEASE = 1.4;
/** The hull's quad reaches this far past its length, in units of the hull's half-length. */
const ROOMX = 1.25;
/** ... and this far past its girth, so the glow round it is never cut into flat sides. */
const ROOMY = 1.9;

const smooth = (x: number): number => ease.smooth(clamp01(x));
/** One breath, 0 to 1 over its phase: a quick inhale, a short hold, a long slow exhale back to 0. */
const wave = (ph: number): number => (ph < 0.4 ? smooth(ph / 0.4) : ph < 0.45 ? 1 : 1 - smooth((ph - 0.45) / 0.55));
/** How far through its exhale a breath is, 0 before it starts and 1 at its end. */
const exhale = (ph: number): number => (ph < 0.45 ? 0 : smooth((ph - 0.45) / 0.55));
/** The breath's phase at which the exhale starts. */
const EXHALE_AT = 0.45;

/** How the standing parts leave over the release (e is 0 at the stop, 1 at the end): a last small swell, then they shrink shut. */
const shut = {
  size: (e: number): number => (e < 0.12 ? 1 + 0.06 * ease.out(e / 0.12) : 1.06 * (1 - ease.in(clamp01((e - 0.12) / 0.88)))),
  p: { inflate: (e: number): number => 1 - 0.55 * smooth(e / 0.8) },
};
const shutSize = { size: shut.size };

interface Timing {
  at: number;
  dur: number;
  loop: boolean;
}

/** Both versions share one builder; `calm` is the reduced-motion one: shallower breaths, no bob, no shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = Math.round(fx.p.breathRate);
  const Tb = PERIOD / n;
  const N = Math.round(fx.p.liftBreaths);
  const Tup = N * Tb;
  const La = fx.p.length;
  const Tu = fx.p.girth;
  const H = fx.p.lift;
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const ribCount = Math.round(fx.p.ribs);
  const tankCount = Math.round(fx.p.tanks);
  const depth = calm ? 0.45 : 1;
  const bob = calm ? 0 : 0.07;
  // Everything scales with the hull so a long one breathes out a bigger cloud.
  const big = Math.sqrt(La / 2.2);
  const hullSize: readonly [number, number] = [La * ROOMX, Tu * ROOMY];
  // The shapes measure in halves of the quad's height, so a hull shrinking with its quad keeps its proportions.
  const rel = 1 / (Tu * ROOMY);
  const deckY = -(0.55 * Tu + 0.14);
  const posts = [-0.78, 0.05, 0.78].map((f) => f * La);

  // ---- the opening: `N` breaths, each deeper than the one before, the hull climbing a little on every exhale until the
  // last one carries it off the dock. `t` is the seconds since the play began.
  const stage = (t: number): { kk: number; ph: number } => {
    const x = clamp01(t / Tup) * N;
    const kk = Math.min(N - 1, Math.floor(x));
    return { kk, ph: x - kk };
  };
  const climb = (t: number): number => {
    const s = stage(t);
    return ((s.kk + exhale(s.ph)) / N) ** 1.8;
  };
  const upY = (t: number): number => H * climb(t);
  const upSwell = (t: number): number => {
    const s = stage(t);
    const r = N > 1 ? s.kk / (N - 1) : 1;
    return BASE * r + (0.4 + 0.3 * r) * depth * wave(s.ph);
  };
  const upSpread = (t: number): number => fx.p.ribSpread * (0.3 + 0.7 * smooth(t / Tup));
  const upFill = (t: number): number => fx.p.ballast * (1 - 0.75 * climb(t));
  // ---- the standing breath, one per `Tb` seconds, joining the last exhale of the opening where it ended.
  const holdSwell = (u: number): number => BASE + 0.7 * depth * wave(u);
  const holdY = (u: number): number => H + bob * wave(u);
  const holdFill = fx.p.ballast * 0.25;

  const opening: Timing = { at: 0, dur: Tup, loop: false };
  const holding: Timing = { at: Tup, dur: Tb, loop: true };

  // The dock, which stays: a deck on posts.
  const reach = La + 0.7;
  const bead = 0.15 * (1 + 0.35 * (chunk - 1));
  fx.ribbon({
    name: 'dock', path: (s) => [lerp(-reach, reach, s), deckY], width: bead, taper: () => 1, color: 'secondary',
    close: { size: keys([0, 1], [0.5, 1], [1, 0]), alpha: keys([0, 1], [0.6, 1], [0.95, 0]) },
  });
  for (const x of posts) {
    fx.ribbon({
      name: 'dock', path: (s) => [x, lerp(deckY, deckY + 0.55, s)], width: bead * 0.85, taper: () => 1, color: 'accent',
      close: { size: keys([0, 1], [0.5, 1], [1, 0]), alpha: keys([0, 1], [0.6, 1], [0.95, 0]) },
    });
  }
  // Two mooring lines go taut as the hull climbs, then are cast off with the last breath.
  const ropes: readonly (readonly [number, number])[] = [[posts[2] ?? 0, 0.6], [posts[0] ?? 0, -0.6]];
  for (const [px, hx] of ropes) {
    const post: Vec2 = [px, deckY + 0.55];
    const slack = (u: number): { d: number; a: Vec2 } => {
      const a: Vec2 = [hx * La, upY(u * Tup) - 0.55 * Tu];
      return { d: Math.hypot(a[0] - post[0], a[1] - post[1]), a };
    };
    const len0 = slack(0).d * 1.12;
    fx.ribbon({
      name: 'dock', loop: false, dur: Tup,
      path: (s, u) => {
        const { d, a } = slack(u);
        const sag = Math.max(0, len0 - d) * 1.4;
        return [lerp(post[0], a[0], s), lerp(post[1], a[1], s) - sag * 4 * s * (1 - s)];
      },
      width: (u) => bead * 0.45 * (1 - smooth((u - 0.7) / 0.2)), taper: () => 1, color: 'accent',
      close: { size: keys([0, 1], [0.3, 0]), alpha: keys([0, 1], [0.3, 0]) },
    });
  }

  // The ballast the hull sheds on each exhale. Drawn before the hull, so it leaves from behind its belly.
  const drops = (yAt: number, share: number, label: number): void => {
    fx.sprites({
      name: 'drops', loop: false, at: label, sprite: 'mote', count: fx.p.ballast * 18 * share * k, emit: 0.4 * Tb, life: [0.5, 0.85],
      from: { shape: 'line', from: [-0.55 * La, yAt - 0.85 * Tu], to: [0.55 * La, yAt - 0.85 * Tu] }, dir: -Math.PI / 2, spread: 0.7,
      speed: [0.1, 0.8], gravity: 5, size: [0.06, 0.1], sizeOver: fall(0.5), color: ['core', 'accent'], glow: 0.6,
    });
  };
  for (let i = 0; i < N; i += 1) {
    const tEx = ((i + EXHALE_AT) / N) * Tup;
    drops(upY(tEx), 1 / N, tEx);
  }
  fx.sprites({
    name: 'drops', at: Tup + EXHALE_AT * Tb, dur: Tb, sprite: 'mote', count: fx.p.ballast * 4 * k, emit: 0.4 * Tb, life: [0.5, 0.85],
    from: { shape: 'line', from: [-0.55 * La, H - 0.85 * Tu], to: [0.55 * La, H - 0.85 * Tu] }, dir: -Math.PI / 2, spread: 0.7,
    speed: [0.1, 0.8], gravity: 5, size: [0.06, 0.1], sizeOver: fall(0.5), color: ['core', 'accent'], glow: 0.6,
    close: { size: keys([0, 1], [0.3, 0]) },
  });

  // The soft light round the hull, in styles that have soft light. A pool and, for hosts with lighting, a real light.
  const pool = (tm: Timing, y: Curve, swell: Curve): void => {
    if (!soft) return;
    fx.shape(glow, {
      name: 'glow', ...tm, size: [La * 1.45, Tu * 2.3], glow: 1, color: 'primary', color2: 'core',
      pos: (u): Vec2 => [0, at(y, u)], alpha: (u) => clamp01(0.08 + 0.2 * at(swell, u) * fx.p.light),
      p: { power: 1.5 }, close: { alpha: fall(0.2) },
    });
  };
  pool(opening, (u) => upY(u * Tup), (u) => upSwell(u * Tup));
  pool(holding, holdY, holdSwell);
  fx.light({
    name: 'light', pos: [0, 0.55 * H + 0.3], color: 'primary', radius: 2.2 * La + 1,
    intensity: (u) => fx.p.light * (0.35 + 0.35 * wave((u * n) % 1)),
  });

  // The hull and what is inside it.
  const hull = (tm: Timing, y: (u: number) => number, swell: (u: number) => number, spread: (u: number) => number, filled: (u: number) => number): void => {
    const pos = (u: number): Vec2 => [0, y(u)];
    const frame = { ...tm, pos, size: hullSize, close: shut };
    fx.shape(sailHull, {
      ...frame, name: 'hull', color: 'primary', color2: 'core', color3: 'accent', glow: 0.2,
      p: { len: La * rel, thick: Tu * rel, taper: 0.22, inflate: swell, light: fx.p.light },
    });
    fx.shape(sailRibs, {
      ...frame, name: 'ribs', color: 'secondary', color2: 'accent', color3: 'core', glow: 0.2,
      p: {
        len: La * rel, thick: Tu * rel, taper: 0.22, inflate: swell, count: ribCount, spread, width: 0.17 * rel * (1 + 0.5 * (chunk - 1)) * (0.8 + 0.2 * Tu), reach: 0.82,
      },
    });
    const room = (2 * 0.6 * La) / Math.max(1, tankCount);
    fx.shape(sailTanks, {
      ...frame, name: 'tanks', color: 'accent', color2: 'core', color3: 'secondary', glow: 0.2,
      p: {
        len: La * rel, thick: Tu * rel, taper: 0.22, inflate: swell, count: tankCount, fill: filled,
        size: Math.min(0.21 * Tu, 0.4 * room) * rel * (1 + 0.3 * (chunk - 1)), reach: 0.6, depth: 0.5,
      },
    });
  };
  hull(opening, (u) => upY(u * Tup), (u) => upSwell(u * Tup), (u) => upSpread(u * Tup), (u) => upFill(u * Tup));
  hull(holding, holdY, holdSwell, () => fx.p.ribSpread, () => holdFill);

  // The breath itself: motes drawn in on every inhale and a cloud blown off the hull's back on every exhale. They end
  // as small as they began, never as faint specks.
  const topAt = (y: number): number => y + 0.85 * Tu;
  const vapour = (tm: Timing, tIn: number, tOut: number, yIn: number, yOut: number, share: number): void => {
    const common = tm.loop ? { loop: true, dur: Tb, close: { size: keys([0, 1], [0.35, 0]) } } : { loop: false };
    fx.sprites({
      ...common, name: 'mist', at: tIn, sprite: 'mote', count: fx.p.mist * 0.8 * share * k, emit: 0.3 * Tb, life: [0.15 * Tb, 0.28 * Tb],
      from: { shape: 'box', w: 2 * La + 1.6, h: 3.2 * Tu + 1.2, at: [0, yIn] }, pull: { to: [0, yIn], over: (u) => 0.9 * ease.in(u) },
      size: [0.06, 0.11], sizeOver: fall(0.4), color: ['core', 'accent'], glow: 0.9,
    });
    fx.sprites({
      ...common, name: 'mist', at: tOut, sprite: 'puff', count: fx.p.mist * share * k, emit: 0.35 * Tb, life: [0.8, 1.4],
      from: { shape: 'line', from: [-0.5 * La, topAt(yOut)], to: [0.5 * La, topAt(yOut)] }, dir: Math.PI / 2, spread: 0.9,
      speed: [0.25, 0.7], drag: 1.2, gravity: -0.5, size: [0.14 * big, 0.26 * big],
      sizeOver: flat ? keys([0, 0.4], [0.25, 1], [0.7, 0.9], [1, 0]) : keys([0, 0.4], [0.3, 1], [1, 1.25]),
      ...(flat ? {} : { alphaOver: fade(0.15, 0.6) }), color: ['core', 'primary'], glow: 0.5,
    });
  };
  for (let i = 0; i < N; i += 1) {
    const tIn = (i / N) * Tup;
    const tOut = ((i + EXHALE_AT) / N) * Tup;
    vapour(opening, tIn, tOut, upY(tIn), upY(tOut), (0.5 + (0.5 * i) / Math.max(1, N - 1)) / 1);
  }
  vapour(holding, Tup, Tup + EXHALE_AT * Tb, H, H + bob, 1);

  // The sounds: a breath out on each exhale, a rising swell on the last one, and a long sweep as it comes to rest.
  for (let i = 0; i < N - 1; i += 1) fx.sound('whoosh', { at: ((i + EXHALE_AT) / N) * Tup, volume: 0.4 });
  fx.sound('rise', { at: ((N - 1 + EXHALE_AT) / N) * Tup, volume: 0.7 });
  fx.sound('sweep', { when: 'stop', volume: 0.6 });
  if (!calm) fx.feel({ at: ((N - 1 + 0.6) / N) * Tup, shake: 0.06 });
}

export default defineEffect({
  id: 'tech.biomech',
  title: 'Sail lung',
  category: 'tech',
  use: 'A living airship is readied or launched: its hull breathes in over several breaths, its ribs open, and it lifts from the dock. Play it at the dock and stop it when the ship is away.',
  find: {
    en: ['airship', 'living ship', 'biomechanical', 'organic hull', 'lung ship', 'dirigible', 'blimp takeoff', 'ship launch', 'ballast'],
    zh: ['飞艇', '活体飞船', '生物机械', '有机船体', '起飞', '压舱水'],
  },
  events: ['charge.gather', 'absorb'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  extent: 3.6,
  center: [0, 1],
  extentMax: 5.6,
  params: {
    breathRate: { default: 3, min: 2, max: 4, about: 'Breaths the hull takes in every 6 seconds: 2 is slow and deep, 4 quick. Rounded to a whole number.' },
    liftBreaths: { default: 3, min: 2, max: 4, about: 'Breaths it takes before the ship lifts from the dock, each deeper than the last. Rounded to a whole number.' },
    ribs: { default: 6, min: 3, max: 8, about: 'Ribs inside the hull. Rounded to a whole number.' },
    ribSpread: { default: 1, min: 0, max: 1.6, about: 'How far the ribs fan open toward the belly as the hull fills; 0 leaves them upright and closed.' },
    tanks: { default: 4, min: 2, max: 8, about: 'Ballast tanks along the belly. Rounded to a whole number.' },
    ballast: { default: 0.8, min: 0, max: 1, about: 'How full the tanks start; they drain as the ship lifts and shed drops. 0 for empty tanks and no drops.' },
    length: { default: 2.4, min: 1.4, max: 3.2, about: 'Half the length of the hull, in units; 2.2 is a ship about four characters long.' },
    girth: { default: 0.85, min: 0.5, max: 1.2, about: 'Half the thickness of the hull when it is full, in units.' },
    lift: { default: 1.3, min: 0.6, max: 2.4, about: 'How high the ship rises above the dock, in units.' },
    mist: { default: 10, min: 0, max: 24, about: 'Breath of mist blown off the hull on each exhale, and motes drawn in on each inhale; 0 for none.' },
    light: { default: 1, min: 0.4, max: 2, about: 'How brightly the hull glows inside, and the light and glow it gives off.' },
  },
  variants: {
    toxic: {
      about: 'A sickly green hull that gasps in quick breaths and blows a thick cloud, for a poisoned or diseased creature-ship.',
      colors: ['#8be34a', '#3f8f2a', '#e6ff7a'], params: { breathRate: 4, mist: 22, ribSpread: 1.5, ballast: 0.3 },
    },
    heavy: {
      about: 'A long, fat, heavily laden freighter that takes slow deep breaths and barely clears the dock.',
      params: { length: 3.1, girth: 1, ballast: 1, lift: 0.7, breathRate: 2, ribs: 8, tanks: 7 }, shake: 1.5, pitch: 0.8,
    },
    mini: {
      about: 'A small skiff-sized hull with a few ribs and tanks, for a scout or a pet.',
      params: { length: 1.5, girth: 0.5, ribs: 4, tanks: 2, mist: 5, lift: 0.8 }, volume: 0.7, shake: 0.5,
    },
    bare: {
      about: 'Just the hull breathing in the air: no dock, tanks, drops or lines, for a ship already afloat.',
      params: { ribSpread: 1.3, lift: 1.8 }, parts: { dock: { off: true }, tanks: { off: true }, drops: { off: true } },
    },
    bloom: {
      about: 'A blushing pink hull with its ribs spread wide and a bright inner light, for a festival or a mating call.',
      colors: ['#ff6fa8', '#8a3dff', '#ffd36b'], params: { ribSpread: 1.6, ribs: 8, light: 1.8, mist: 16 }, glow: 1.2,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
