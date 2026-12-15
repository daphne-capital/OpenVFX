import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { flipperBat } from '../../shapes/ambient-flipper.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'strokeSpeed' | 'arcAngle' | 'ballSpeed' | 'flipperLength' | 'ballSize' | 'smearLength' | 'weight' | 'sparks';

/** One flip. 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 2;
const RELEASE = 0.5;
// The flipper rests until FLIP, then snaps up.
const FLIP = 0.3;
// The ball is gone into the gap by this time at the latest; the next one grows on the flipper from the start of the loop.
const REST = -0.49;
// Where the ball drops out of play, in units below the pivot.
const DRAIN = -0.95;
// The flipper's quad is 1.4 half-sizes long from pivot to tip.
const BAT = 1.4;
// Pivot and tip radii as shares of the quad.
const PIVOT = 0.3;
const TIP = 0.15;
// Rings that grow get a bigger quad, so their glow is never cut into flat sides.
const ROOM = 1.3;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Both versions share one builder; `calm` is the reduced-motion one: a slower flip and a lower, softer hop. */
function make(fx: Fx<Params>, calm: boolean): void {
  const Lf = fx.p.flipperLength;
  const S = Lf / BAT;
  const arc = (fx.p.arcAngle * Math.PI) / 180;
  const top = REST + arc;
  const rise = (calm ? 0.3 : 0.13) / fx.p.strokeSpeed;
  const hit = FLIP + rise;
  const rb = fx.p.ballSize;
  const g = fx.p.weight;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  // How far the flipper has swung at time t: rest, a fast snap up, a pause at the top, then a slower drop back.
  const swing = (t: number): number => {
    if (t < FLIP) return REST;
    if (t < hit) return REST + arc * ease.out((t - FLIP) / rise);
    const back = hit + 0.25;
    if (t < back) return top;
    return top - arc * ease.inOut(Math.min(1, (t - back) / 0.35));
  };
  // The ball's centre while it rides the flipper's face, at angle th.
  const along = 0.72 * Lf;
  const ride = (th: number): [number, number] => {
    const r = (PIVOT + (TIP - PIVOT) * (along / Lf)) * S;
    const off = r + rb;
    return [along * Math.cos(th) - off * Math.sin(th), along * Math.sin(th) + off * Math.cos(th)];
  };
  const L0 = ride(top);
  const aim = top + 0.8;
  // Live: a game may set `boost` (0.3 to 1) to hit the ball softer.
  const speed = (): number => fx.p.ballSpeed * (calm ? 0.7 : 1) * Math.min(1, Math.max(0.3, fx.input('boost', 1)));
  const flight = (): number => {
    const vy = speed() * Math.sin(aim);
    return (vy + Math.sqrt(vy * vy + 2 * g * (L0[1] - DRAIN))) / g;
  };
  const ball = (t: number): [number, number] => {
    if (t < hit) return ride(swing(t));
    const tau = Math.min(t - hit, flight() + 0.3);
    return [L0[0] + speed() * Math.cos(aim) * tau, L0[1] + speed() * Math.sin(aim) * tau - 0.5 * g * tau * tau];
  };
  const land = (): number => hit + flight();
  const spot = (): [number, number] => ball(land());

  // ---- the flipper: pivot at the origin, snapping up and dropping back
  const pivotAt = (th: number): [number, number] => [(Lf / 2) * Math.cos(th), (Lf / 2) * Math.sin(th)];
  fx.shape(flipperBat, {
    name: 'flipper', size: S, pos: (u) => pivotAt(swing(u * PERIOD)), rot: (u) => swing(u * PERIOD),
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0.3,
    p: { pivot: PIVOT, tip: TIP, rubber: 0.09 },
    close: { size: keys([0, 1], [0.6, 1], [1, 0]) },
  });

  // ---- the ball: silver, grows on the flipper, is thrown off its face and drops into the gap
  fx.shape(disc, {
    name: 'ball', size: (u) => {
      const t = u * PERIOD;
      const born = ease.out(Math.min(1, t / 0.14));
      const gone = 1 - smooth(land(), land() + 0.16, t);
      return rb * 1.1 * born * gone;
    },
    pos: (u) => ball(Math.min(u * PERIOD, land() + 0.2)), color: 'core', color2: 'core', glow: 0.5,
    p: { radius: 0.7, hole: 0, bloom: 0.3 },
    close: { size: keys([0, 1], [0.6, 1], [1, 0]) },
  });

  // ---- the smear: a bright band that traces the ball's arc and closes up when the ball is gone
  const thick = rb * 1.5 * Math.max(1, chunk * 0.7);
  fx.ribbon({
    name: 'smear', color: ['primary', 'accent', 'core'], glow: 0.9, segments: 40,
    path: (s, u) => {
      const t = Math.min(u * PERIOD, land());
      return ball(Math.max(hit, t - (1 - s) * fx.p.smearLength));
    },
    width: (u) => thick * smooth(hit, hit + 0.05, u * PERIOD),
    // Closed up before the ball is thrown and after it is gone, so nothing is left to draw between flips.
    tail: (u) => (u * PERIOD < hit ? 1 : smooth(land(), land() + 0.32, u * PERIOD)),
    close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) },
  });

  // ---- the strike: a flash and sparks where the flipper meets the ball. Every part spans the whole period and keeps
  // its own time with `win`, so each flip has its own flash, sparks and gap.
  const win = (u: number, start: number, len: number): number => (u * PERIOD - start) / len;
  const shock = 0.55 * Math.max(0.6, rb / 0.17);
  if (!flat) {
    fx.shape(glow, {
      name: 'flash', pos: L0, size: shock, color: 'accent', color2: 'core', glow: 1,
      alpha: (u) => {
        const w = win(u, hit, 0.3);
        return w < 0 || w > 1 ? 0 : 0.8 * (1 - w);
      },
      p: { power: 1.6 },
    });
  } else {
    fx.shape(disc, {
      name: 'flash', pos: L0, size: (u) => {
        const w = win(u, hit, 0.2);
        return w < 0 || w > 1 ? 0 : shock * (0.6 - 0.45 * w);
      },
      color: 'core', color2: 'accent', glow: 0, p: { radius: 0.7, hole: 0, bloom: 0 },
    });
  }
  fx.sprites({
    name: 'sparks', at: hit, sprite: 'spark', count: fx.p.sparks * k, emit: 0.05, life: [0.15, 0.35],
    from: { shape: 'disc', r: 0.05, at: L0 }, dir: aim, spread: 2.4, speed: [1.5, 4.5], gravity: 4, drag: 3,
    size: [0.04, 0.07], aspect: [2.2, 3.5], sizeOver: keys([0, 1], [0.6, 0.8], [1, 0]),
    color: ['core', 'accent'], glow: 1,
  });

  // ---- the gap: a ring that opens where the ball drops out of play
  const gapPos = spot();
  const gapSize = 0.55 * ROOM;
  const gapW = (u: number): number => Math.min(1, Math.max(0, win(u, land(), 0.32)));
  if (flat) {
    fx.shape(solidRing, {
      name: 'gap', pos: gapPos, size: gapSize, color: 'accent', color2: 'core', glow: 0,
      p: {
        radius: (u) => (0.15 + 0.65 * ease.outCubic(gapW(u))) / ROOM,
        width: (u) => (win(u, land(), 0.32) < 0 || win(u, land(), 0.32) > 1 ? 0 : (0.14 * chunk * (1 - gapW(u)) + 0.05)),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'gap', pos: gapPos, size: gapSize, color: 'accent', color2: 'core', glow: 0.9,
      alpha: (u) => (win(u, land(), 0.35) < 0 || win(u, land(), 0.35) > 1 ? 0 : fade(0.1, 0.7)(win(u, land(), 0.35))),
      p: { radius: (u) => (0.15 + 0.65 * ease.outCubic(gapW(u))) / ROOM, width: (u) => (0.12 - 0.09 * gapW(u)), bloom: 0.8 },
    });
  }

  fx.light({
    name: 'light', pos: L0, color: 'accent', radius: 2,
    intensity: (u) => {
      const w = win(u, hit, 0.35);
      return w < 0 || w > 1 ? 0 : bump(0.15)(w);
    },
  });

  fx.sound('hit', { at: hit, volume: 0.45, pitch: 1.7 });
  fx.sound('pop', { at: land(), volume: 0.25, pitch: 0.9 });
}

export default defineEffect({
  id: 'ambient.pinball',
  title: 'Flipper whip',
  category: 'ambient',
  use: 'A pinball flipper snaps up and bats a silver ball. Play it with the pivot at the flipper\'s pivot while the table is live; set `boost` (0.3 to 1) to hit the ball softer.',
  find: {
    en: ['pinball flipper', 'flipper', 'pinball', 'arcade', 'pinball ball', 'flipper hit', 'bat the ball', 'arcade machine'],
    zh: ['弹珠台', '弹球', '挡板', '街机', '弹珠机', '击球'],
  },
  events: ['buff.speed'],
  source: 'pinball/flipper-whip',
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.2,
  center: [1.2, 0.8],
  extentMax: 4.4,
  params: {
    strokeSpeed: { default: 1, min: 0.4, max: 3, about: 'How fast the flipper snaps up: 1 takes about an eighth of a second, 3 is a whip crack, 0.4 a lazy lift.' },
    arcAngle: { default: 50, min: 25, max: 80, about: 'How far the flipper swings up, in degrees; a bigger swing throws the ball higher.' },
    ballSpeed: { default: 4, min: 2, max: 5, about: 'Speed the ball leaves the flipper at, in units a second.' },
    flipperLength: { default: 1.2, min: 0.8, max: 1.8, about: 'Length of the flipper from pivot to tip, in units.' },
    ballSize: { default: 0.17, min: 0.1, max: 0.3, about: 'Radius of the silver ball, in units.' },
    smearLength: { default: 0.35, min: 0.12, max: 0.6, about: 'Seconds of the ball\'s flight the bright smear trails behind it.' },
    weight: { default: 9, min: 8, max: 14, about: 'How hard the ball is pulled back down, in units a second squared: higher makes a quicker, lower hop.' },
    sparks: { default: 10, min: 0, max: 24, about: 'Sparks that fly where the flipper strikes the ball; 0 for none.' },
  },
  variants: {
    whip: {
      about: 'A hard, fast flick with a long smear and a shower of sparks, for a big arcade hit.',
      params: { strokeSpeed: 2.8, arcAngle: 70, ballSpeed: 5, smearLength: 0.55, sparks: 20 },
    },
    lazy: {
      about: 'A slow, gentle lift of a heavy ball with a short smear and few sparks, for a soft nudge.',
      params: { strokeSpeed: 0.5, arcAngle: 35, ballSpeed: 2.4, smearLength: 0.2, sparks: 3 }, volume: 0.6,
    },
    gold: {
      about: 'A golden flipper and a bright gold ball, for a bonus round or a jackpot table.',
      colors: ['#ffc933', '#ff8a1f', '#fff1b0'], params: { ballSize: 0.22, sparks: 16 },
    },
    mini: {
      about: 'A tiny flipper and ball for a small table or a toy machine.',
      params: { flipperLength: 0.8, ballSize: 0.1, ballSpeed: 2.6, weight: 11, sparks: 5 },
    },
    neon: {
      about: 'A hot-pink flipper with a cyan smear, for a retro neon arcade.',
      colors: ['#ff3d9a', '#7a2bff', '#35f0ff', '#ffffff'], params: { smearLength: 0.5, arcAngle: 60 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
