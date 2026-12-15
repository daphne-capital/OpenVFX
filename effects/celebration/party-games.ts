import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { dieFace } from '../../shapes/celebration-dice.ts';
import { solidRing } from '../../shapes/solid.ts';

const TOTAL = 2.6;
const TAU = Math.PI * 2;
// When the die leaves the hand, and how long its first flight takes.
const LEAVE = 0.15;
const FLIGHT = 0.6;
// The die quad's half-size in units at size 1; the body fills 0.7 of it, so the die is 1.1 units wide.
const Q = 0.8;
const BODY = 0.7;

type Param = 'bounce' | 'spin' | 'settle' | 'throw' | 'face' | 'dieSize' | 'confetti' | 'dust';

export default defineEffect({
  id: 'celebration.party-games',
  title: 'Party and Casual Puzzle Games',
  category: 'celebration',
  use: 'A die is thrown and tumbles across green felt, its pips flickering, then slams down and settles on one face with a little celebration. Play it where the die comes to rest; it starts to the left.',
  find: {
    en: ['dice', 'dice roll', 'roll the dice', 'tumbling die', 'board game', 'party game', 'pips', 'craps', 'random roll', 'casual game'],
    zh: ['骰子', '掷骰子', '投骰', '桌游', '派对游戏', '点数'],
  },
  events: ['reward.big', 'item.drop', 'ui.confirm'],
  timing: 'once',
  duration: TOTAL,
  extent: 2.45,
  center: [-0.9, 0.95],
  // At throw 3.8 the die starts 3.8 units to the left; confetti and a big bounce stay inside.
  extentMax: 3.7,
  source: 'party-games/tumbling-pips',
  params: {
    bounce: { default: 1.2, min: 0.5, max: 2.2, about: 'How high the die flies on its first throw, in units; later bounces are smaller shares of it.' },
    spin: { default: 3, min: 1, max: 6, about: 'Whole turns the die makes before it rests. Rounded to a whole number so it lands flat.' },
    settle: { default: 0.6, min: 0.3, max: 1, about: 'Seconds the die takes to bounce itself still after it first lands.' },
    throw: { default: 2.6, min: 1.5, max: 3.8, about: 'How far from its resting place the die starts, in units.' },
    face: { default: 0, min: 0, max: 6, about: 'The face it settles on: 1 to 6 pips, or 0 for a different one each play. Rounded to a whole number.' },
    dieSize: { default: 1, min: 0.7, max: 1.5, about: 'Size of the die; 1 is about 1.1 units across.' },
    confetti: { default: 14, min: 0, max: 30, about: 'Pieces of confetti thrown up when it settles; 0 for none.' },
    dust: { default: 6, min: 0, max: 12, about: 'Puffs of dust kicked up at each landing; 0 for none.' },
  },
  variants: {
    heavy: {
      about: 'A heavy stone die: a low, short throw that lands hard, bounces little and settles fast.',
      params: { bounce: 0.6, spin: 2, settle: 0.35, dust: 12, confetti: 6 }, shake: 1.2, scale: 1.1,
    },
    lucky: {
      about: 'A lucky gold die thrown high with a long tumble and a shower of confetti.',
      colors: ['#ffc93c', '#c47a00', '#fff2b0', '#fffbe6'], params: { bounce: 2, spin: 5, settle: 0.9, confetti: 30, throw: 3.4 },
    },
    mini: {
      about: 'A tiny die for a crowded board: a short, quick throw and no confetti.',
      scale: 0.6, speed: 1.3, params: { bounce: 0.7, spin: 2, throw: 1.8, confetti: 0, dust: 2 },
    },
    snakeEyes: {
      about: 'A bad roll: a pale die that settles on a single pip, with no confetti and a cloud of dust.',
      colors: ['#7a8aa0', '#2a3547', '#c0ccdb', '#eef2f7'], params: { face: 1, confetti: 0, dust: 12, bounce: 0.9 },
    },
    candy: {
      about: 'A candy-coloured toy die that bounces light and bright, with plenty of confetti.',
      colors: ['#ff6fb5', '#7b5cff', '#6ff0ff', '#fff7fb'], params: { bounce: 1.7, settle: 0.8, spin: 4, confetti: 24, dust: 3 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const soft = fx.look.edge > 0.2;
    const { bounce: H, settle: S, throw: X } = fx.p;
    const turns = Math.round(fx.p.spin);
    const ds = fx.p.dieSize;
    const result = Math.round(fx.p.face) >= 1 ? Math.round(fx.p.face) : 1 + fx.rand.int(6);
    const rest = BODY * Q * ds;

    // The die's times: in the air, the second and third arcs, the last settle and the end of its motion.
    const t0 = LEAVE;
    const t1 = t0 + FLIGHT;
    const t2 = t1 + 0.5 * S;
    const t3 = t2 + 0.3 * S;
    const tEnd = t3 + 0.2 * S;
    // Landing places, along the felt.
    const x0 = -X;
    const x1 = -0.35 * X;
    const x2 = -0.1 * X;
    const spinAt = (t: number): number => -TAU * turns * ease.out(clamp01((t - t0) / (tEnd - t0)));
    /** Height above the felt of the die's centre and its place along it, at second `t`. */
    const place = (t: number): readonly [number, number] => {
      const arc = (a: number, b: number, h: number): number => {
        const k = clamp01((t - a) / (b - a));
        return 4 * h * k * (1 - k);
      };
      let x = x0;
      let lift = 0;
      if (t >= t3) x = 0;
      else if (t >= t2) x = x2 + (0 - x2) * clamp01((t - t2) / (t3 - t2));
      else if (t >= t1) x = x1 + (x2 - x1) * clamp01((t - t1) / (t2 - t1));
      else x = x0 + (x1 - x0) * clamp01((t - t0) / (t1 - t0));
      if (t >= t0 && t < t1) lift = arc(t0, t1, H);
      else if (t >= t1 && t < t2) lift = arc(t1, t2, 0.4 * H);
      else if (t >= t2 && t < t3) lift = arc(t2, t3, 0.12 * H);
      const a = spinAt(t);
      // A turning square touches the felt with its lowest corner, not its middle.
      const contact = rest * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
      return [x, contact + lift];
    };
    const T = (u: number): number => u * TOTAL;

    // Colours. Unrecoloured: green felt, a white die with red pips. Given colours: the felt takes secondary, the pips
    // accent... the whole of it follows the game's list.
    const felt: Role = fx.recoloured('felt') ? 'secondary' : 'good';
    const pips: Role = fx.recoloured('die') ? 'secondary' : fx.look.backdrop === 'light' ? 'light' : 'bad';
    const confettiPaint: Role[] = ['primary', 'secondary', 'accent', 'core'];

    // ---- the felt the die is thrown across
    const fadeAll = keys([0, 0], [0.06, 1], [0.88, 1], [1, 0]);
    const hw = (X + 1.5) / 2;
    fx.shape(disc, {
      name: 'felt', dur: TOTAL, pos: [-(X - 0.9) / 2, -0.18], size: [hw, 0.42], color: felt, color2: fx.recoloured('felt') ? 'accent' : 'good',
      alpha: (u) => 0.8 * fadeAll(u), glow: 0.1, p: { radius: 0.92, hole: -1, bloom: 0.3 },
    });

    // ---- its shadow, small and dark when high
    fx.shape(disc, {
      name: 'shadow', dur: TOTAL, size: [(u) => rest * 1.5 * (1 - 0.35 * Math.min(1, place(T(u))[1] / (rest + 1.5 * H))), 0.1],
      pos: (u) => [place(T(u))[0], -0.12], color: 'dark', color2: 'dark',
      alpha: (u) => (T(u) < t0 - 0.05 ? 0 : fadeAll(u) * 0.5 * (1 - 0.7 * Math.min(1, (place(T(u))[1] - rest) / (1.6 * H)))), glow: 0,
      p: { radius: 0.9, hole: -1, bloom: 0 },
    });

    // ---- a smear of colour behind it while it flies
    const lag = 0.14;
    fx.ribbon({
      name: 'blur', dur: TOTAL, color: ['core', 'primary', 'secondary'], glow: 0.7, segments: 14,
      path: (s, u) => {
        const [x, y] = place(Math.max(t0, T(u) - (1 - s) * lag));
        return [x, y];
      },
      width: (u) => {
        const t = T(u);
        if (t < t0 || t > t2) return 0;
        return 0.6 * ds * (t < t1 ? clamp01((t - t0) / 0.06) : 1 - ease.smooth(clamp01((t - t1) / (t2 - t1))));
      },
      alpha: (u) => (T(u) < t2 ? 0.55 : 0), taper: (s) => 0.2 + 0.8 * s,
    });

    // ---- the die
    const grow = (t: number): number => (t < t0 - 0.05 ? 0 : ease.outBack(clamp01((t - (t0 - 0.05)) / 0.12)));
    fx.shape(dieFace, {
      name: 'die', dur: TOTAL, pos: (u) => place(T(u)), rot: (u) => spinAt(T(u)),
      size: (u) => Q * ds * grow(T(u)) * (T(u) > TOTAL - 0.3 && flat ? Math.max(0.0001, (TOTAL - T(u)) / 0.3) : 1),
      color: 'core', color2: pips, color3: 'accent', glow: 0.3, alpha: (u) => (T(u) < t0 - 0.05 ? 0 : fall(0.88)(u)),
      p: {
        face: (u) => (T(u) >= t2 ? result : 1 + (Math.floor(T(u) * 17) % 6)),
        blur: (u) => 0.8 * (1 - ease.smooth(clamp01((T(u) - t1) / (t2 - t1)))) * (T(u) < t0 ? 0 : 1),
        half: BODY, round: 0.16, hold: 0.4, pip: pix ? 0.15 : 0.13,
      },
    });

    // ---- dust at each landing
    const puffs = (at: number, x: number, amount: number): void => {
      if (amount < 1) return;
      fx.sprites({
        name: 'dust', sprite: 'puff', at: at - 0.02, count: amount * n, emit: 0.05, life: [0.3, 0.5],
        from: { shape: 'box', w: 0.5 * ds, h: 0.05, at: [x, 0] }, dir: Math.PI / 2, spread: 2.6, speed: [0.5, 1.6], drag: 3, gravity: -0.4,
        size: [0.1, 0.18], sizeOver: ramp(0.6, 1.3), alpha: 0.5, alphaOver: pix ? undefined : fall(0.3), color: ['core', 'accent'], glow: 0.1,
      });
    };
    puffs(t1, x1, fx.p.dust);
    puffs(t2, x2, fx.p.dust * 0.6);
    puffs(t3, 0, fx.p.dust * 0.4);

    // ---- it settles: a ring on the felt, a light and a shower of confetti
    const tr = ring;
    if (flat) {
      fx.shape(solidRing, {
        name: 'ring', at: t3, dur: 0.5, pos: [0, -0.12], size: [1.5 * ds, 0.4 * ds], color: 'primary', color2: 'accent', glow: 0,
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: keys([0, 0.14], [0.6, 0.1], [1, 0]) },
      });
    } else {
      fx.shape(tr, {
        name: 'ring', at: t3, dur: 0.5, pos: [0, -0.12], size: [1.5 * ds, 0.4 * ds], color: 'primary', color2: 'accent', glow: 0.8,
        alpha: keys([0, 0], [0.1, 0.8], [1, 0]), p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.2, 0.04, ease.out), bloom: 0.6 },
      });
    }
    if (fx.p.confetti >= 1) {
      fx.sprites({
        name: 'confetti', sprite: 'shard', at: t3 - 0.02, count: fx.p.confetti * n, emit: 0.08, life: [0.7, 1.0],
        from: { shape: 'box', w: 0.5 * ds, h: 0.2, at: [0, rest * 2] }, dir: Math.PI / 2, spread: 2.0, speed: [2.2, 4.6], gravity: 6, drag: 0.7,
        size: [0.07, 0.12], sizeOver: fall(0.55), rot: [0, TAU], spin: [-6, 6], alphaOver: pix || flat ? undefined : fall(0.6), color: confettiPaint, glow: soft ? 0.5 : 0.2,
      });
    }
    fx.light({ name: 'light', at: t3, dur: 0.7, pos: [0, 0.4], color: 'primary', intensity: keys([0, 0], [0.2, 1], [1, 0]), radius: 2.6 });

    fx.sound('whoosh', { at: t0, volume: 0.4 });
    fx.sound('hit', { at: t1, volume: 0.5 });
    fx.sound('pop', { at: t2, volume: 0.35 });
    fx.sound('coin', { at: t3, volume: 0.45 });
  },
});
