import { clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { crate } from '../../shapes/ambient-siege.ts';

/** The whole play, in seconds: the swing, the flight of the stone and the dust settling. */
const DURATION = 2.4;
/** Seconds the arm waits at the start, before the weight lets go. */
const HOLD = 0.15;
/** Seconds the stone is in the air. */
const FLIGHT = 0.8;
/** Where the arm's long end starts (low, on the left) and ends (high, on the right), in radians. */
const PSI0 = Math.PI + 0.75;
const PSI1 = 0.3;
/** The share of the swing at which the sling lets the stone go. */
const LET_GO = 0.7;
/** How far the sling hangs behind the arm's tip, as a share of the long arm. */
const SLING = 0.42;

export default defineEffect({
  id: 'ambient.siege',
  title: 'Counterweight drop',
  category: 'ambient',
  use: 'A trebuchet fires: its heavy box drops, the long arm whips up and the sling throws a stone, with dust lifting from the timber base. Place it at the middle of the frame\'s base; the stone flies to the right.',
  find: {
    en: ['trebuchet', 'catapult', 'siege engine', 'counterweight', 'medieval', 'castle siege', 'stone thrower', 'launch rock', 'ballista'],
    zh: ['投石机', '配重', '攻城', '城堡', '抛石', '中世纪'],
  },
  events: ['projectile.fire', 'attack.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 3.6,
  center: [1.1, 1.5],
  extentMax: 7,
  params: {
    dropHeight: { default: 1.5, min: 1, max: 2.2, about: 'Height of the frame the weight falls from, in units: the taller the frame the longer the drop and the higher the stone starts.' },
    throwAngle: { default: 0.75, min: 0.35, max: 1.2, about: 'Angle the stone leaves the sling at, in radians: low is a flat shot, high a lob.' },
    dustCount: { default: 14, min: 0, max: 40, about: 'Puffs of dust lifted from the timber base: 0 for none.' },
    armLength: { default: 1, min: 0.7, max: 1.4, about: 'Length of the long arm, as a share of the usual: longer swings the sling higher and wider.' },
    range: { default: 2.4, min: 1.2, max: 4.2, about: 'How far past the sling the stone lands, in units.' },
    boxSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the counterweight box, as a share of the usual.' },
    whip: { default: 1, min: 0.7, max: 1.6, about: 'How fast the arm swings: 0.7 a slow heave, 1.6 a snap.' },
    splinters: { default: 8, min: 0, max: 20, about: 'Chips of timber thrown up when the box drops: 0 for none.' },
    timber: { default: 1, min: 0.6, max: 1.8, about: 'Thickness of the frame and arm, as a share of the usual.' },
  },
  variants: {
    mini: {
      about: 'A tabletop trebuchet: a small frame and light box, a short low lob and little dust.',
      params: { dropHeight: 1, boxSize: 0.7, armLength: 0.8, range: 1.5, dustCount: 6, splinters: 3, timber: 0.7 },
    },
    lob: {
      about: 'A high lob: the stone goes almost straight up before it drops back down close by.',
      params: { throwAngle: 1.15, range: 1.4, whip: 0.8 },
    },
    cannon: {
      about: 'A flat, fast shot that carries far, with a snap of the arm and a big cloud of dust.',
      params: { throwAngle: 0.4, range: 4, whip: 1.5, dustCount: 34, splinters: 14 },
    },
    heavy: {
      about: 'A giant counterweight on a thick timber frame, heaving slowly and throwing up a lot of chips.',
      params: { boxSize: 1.7, timber: 1.6, dropHeight: 1.9, whip: 0.75, splinters: 18, dustCount: 28 },
    },
    ghost: {
      about: 'A phantom engine in pale blue light: no timber chips, just dust.',
      colors: ['#9fd4ff', '#4a6fb5', '#ffffff'], parts: { splinters: { off: true } },
    },
  },
  source: 'siege/counterweight-drop',
  build(fx) {
    const { dropHeight, throwAngle, dustCount, armLength, range, boxSize, whip, splinters, timber } = fx.p;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const n = fx.intensity;

    // ---- the machine's size, in units: the pivot on top of the frame, the long arm and the short arm behind it.
    const H = dropHeight;
    const P: Vec2 = [0, H];
    const long = 1.8 * armLength * (H / 1.5) ** 0.5;
    const short = 0.8 * (H / 1.5) ** 0.5;
    const leg = 0.9 * (H / 1.5) ** 0.5;
    const rope = SLING * long;
    const thick = 0.2 * timber * Math.max(1, 0.6 * chunk);

    // ---- the swing. The arm sits still for HOLD, then turns from low on the left, over the top, to high on the right.
    const swing = 0.55 / whip;
    const letGoAt = HOLD + LET_GO * swing;
    const turn = (t: number): number => ease.inOut(clamp01((t - HOLD) / swing));
    const psi = (t: number): number => lerp(PSI0, PSI1, turn(t));
    const tip = (t: number): Vec2 => [P[0] + long * Math.cos(psi(t)), P[1] + long * Math.sin(psi(t))];
    const heel = (t: number): Vec2 => [P[0] - short * Math.cos(psi(t)), P[1] - short * Math.sin(psi(t))];
    // The sling hangs behind and outside the tip as the arm turns.
    const sling = (t: number): Vec2 => {
      const a = psi(t);
      const [x, y] = tip(t);
      return [x + rope * (-0.7 * Math.sin(a) + 0.3 * Math.cos(a)), y + rope * (0.7 * Math.cos(a) + 0.3 * Math.sin(a))];
    };
    // The box hangs from the heel of the arm on its hinge, always upright.
    const hang = 0.46 * boxSize;
    const weight = (t: number): Vec2 => {
      const [x, y] = heel(t);
      return [x, y - hang];
    };
    // The moment the box is lowest: the heel at the bottom, which is where the dust and the chips come up.
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 30; k += 1) {
      const mid = (lo + hi) / 2;
      if (lerp(PSI0, PSI1, ease.inOut(mid)) > Math.PI / 2) lo = mid;
      else hi = mid;
    }
    const dropAt = HOLD + swing * ((lo + hi) / 2);

    // ---- the stone: carried by the sling, then flung along an arc that lands `range` units on from where it let go,
    // with the time of flight fixed and the pull worked out to match.
    const [x0, y0] = sling(letGoAt);
    const slope = Math.tan(throwAngle);
    const vx = range / FLIGHT;
    const vy = slope * vx;
    const pull = (2 * (y0 + range * slope)) / (FLIGHT * FLIGHT);
    const landAt = letGoAt + FLIGHT;
    const stone = (t: number): Vec2 => {
      if (t < letGoAt) return sling(t);
      const s = Math.min(t, landAt) - letGoAt;
      return [x0 + vx * s, Math.max(0, y0 + vy * s - 0.5 * pull * s * s)];
    };
    const landed: Vec2 = [x0 + range, 0];
    const stoneSize = 0.26 * Math.sqrt(boxSize);

    const secs = (u: number): number => u * DURATION;
    const bye = (u: number): number => keys([0, 1], [0.8, 1], [0.96, 0])(u);
    const built = (u: number): number => clamp01(secs(u) / 0.25);

    // ---- the frame: two legs and a sill, drawn up from the ground, in the deep colour.
    const legs: [Vec2, Vec2][] = [[[-leg, 0.02], P], [[leg, 0.02], P], [[-leg * 1.4, 0.02], [leg * 1.4, 0.02]]];
    for (const [a, b] of legs) {
      fx.ribbon({
        name: 'frame', path: (s) => [lerp(a[0], b[0], s), lerp(a[1], b[1], s)], head: (u) => ease.outCubic(built(u)), tail: 0,
        width: (u) => thick * bye(u), taper: () => 1, color: 'secondary', alpha: bye, glow: 0.2, segments: 4,
      });
    }

    // ---- the arm, turning on the pivot: short end to long end.
    fx.ribbon({
      name: 'arm', path: (s, u) => {
        const t = secs(u);
        const [hx, hy] = heel(t);
        const [tx, ty] = tip(t);
        return [lerp(hx, tx, s), lerp(hy, ty, s)];
      },
      head: (u) => ease.outCubic(built(u)), tail: 0, width: (u) => 1.3 * thick * bye(u), taper: () => 1, color: ['accent', 'accent', 'primary'],
      alpha: bye, glow: 0.3, segments: 6,
    });

    // ---- the sling: a cord from the tip to the stone, gone as the stone leaves it.
    fx.ribbon({
      name: 'sling', path: (s, u) => {
        const t = secs(u);
        const [ax, ay] = tip(t);
        const [bx, by] = stone(Math.min(t, letGoAt));
        return [lerp(ax, bx, s), lerp(ay, by, s)];
      },
      head: 1, tail: 0, width: (u) => 0.45 * thick * (1 - clamp01((secs(u) - letGoAt) / 0.06)) * built(u), taper: () => 1, color: 'core', alpha: (u) => (secs(u) < letGoAt + 0.06 ? 1 : 0), glow: 0.5, segments: 4,
    });

    // ---- the box, falling with the heel of the arm.
    fx.shape(crate, {
      name: 'weight', pos: (u) => weight(secs(u)), size: [(u) => 0.44 * boxSize * bye(u) * built(u), (u) => 0.48 * boxSize * bye(u) * built(u)],
      color: 'primary', color2: 'secondary', glow: 0.2, alpha: 1,
      p: { w: 0.8, h: 0.8, round: 0.14, strap: 0.26 },
    });

    // ---- the stone, and the streak it leaves in the air once it is let go.
    const stoneShow = (t: number): number => Math.min(clamp01(t / 0.12), clamp01((landAt + 0.1 - t) / 0.1));
    fx.shape(disc, {
      name: 'stone', pos: (u) => stone(secs(u)), size: (u) => stoneSize * stoneShow(secs(u)) * built(u),
      color: 'primary', color2: 'core', glow: 0.6, alpha: 1, p: { radius: 0.5, hole: 0, bloom: 0.6 },
    });
    const flown = (t: number): number => clamp01((t - letGoAt) / FLIGHT);
    fx.ribbon({
      name: 'stone', path: (s) => stone(letGoAt + s * FLIGHT), head: (u) => flown(secs(u)), tail: (u) => Math.max(0, flown(secs(u)) - 0.3),
      width: (u) => (secs(u) > letGoAt && secs(u) < landAt ? 0.3 * stoneSize * (1 - ease.in(flown(secs(u)))) : 0), taper: (s) => 0.2 + 0.8 * s,
      color: ['secondary', 'accent', 'core'], alpha: (u) => (secs(u) > letGoAt && secs(u) < landAt ? 1 : 0), glow: 0.8, segments: 24,
    });

    // ---- dust: a ring of pale dust lifting off the timber base as the box lands, and a smaller cloud where the stone comes down.
    const rise = pix ? keys([0, 0.4], [0.2, 1], [0.7, 0.9], [1, 0]) : keys([0, 0.4], [0.25, 1], [1, 0.3]);
    const puff = (count: number, at: number, from: { shape: 'line'; from: Vec2; to: Vec2 } | { shape: 'point'; at: Vec2 }, wide: number): void => {
      if (count <= 0) return;
      fx.sprites({
        name: 'dust', sprite: 'puff', at, count: count * n, emit: 0.14, life: [0.5, 0.9], from, dir: Math.PI / 2, spread: wide,
        speed: [0.5, 1.6], gravity: -0.4, drag: 1.6, size: [0.2, 0.36], sizeOver: rise, alphaOver: pix || flat ? undefined : fade(0.1, 0.6),
        alpha: soft ? 0.7 : 1, color: ['primary', 'accent', 'secondary'], glow: 0.3,
      });
    };
    puff(Math.round(dustCount), dropAt, { shape: 'line', from: [-leg * 1.4, 0.05], to: [leg * 1.4, 0.05] }, 2.6);
    puff(Math.round(dustCount * 0.4), landAt, { shape: 'point', at: landed }, 2.2);

    // The dust ring racing out over the ground from the base.
    const reach = 1.5 * leg + 0.2;
    if (flat) {
      fx.shape(solidRing, {
        name: 'shock', at: dropAt, dur: 0.45, space: 'ground', size: reach * 1.2, color: 'accent', color2: 'primary', glow: 0,
        p: { radius: (u) => 0.3 + 0.7 * ease.outCubic(u), width: keys([0, 0.12 * chunk], [0.6, 0.08 * chunk], [1, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'shock', at: dropAt, dur: 0.45, space: 'ground', size: reach * 1.3, color: 'accent', color2: 'primary', glow: 0.6,
        alpha: keys([0, 0], [0.12, 0.8], [1, 0]), p: { radius: (u) => (0.3 + 0.7 * ease.outCubic(u)) / 1.3, width: (u) => lerp(0.1, 0.02, u) / 1.3, bloom: 0.6 },
      });
    }

    // ---- chips of timber thrown up as the box lands.
    const chips = Math.round(splinters);
    if (chips > 0) {
      const [wx, wy] = weight(dropAt);
      fx.sprites({
        name: 'splinters', sprite: 'shard', at: dropAt, count: chips * n, emit: 0.06, life: [0.35, 0.65],
        from: { shape: 'point', at: [wx, wy - 0.4 * boxSize] }, dir: Math.PI / 2, spread: 2.2, speed: [1.6, 3.6], gravity: 9, drag: 0.4,
        size: [0.05, 0.09], aspect: [1.5, 3], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), color: ['secondary', 'accent', 'primary'], glow: 0.4,
      });
    }

    fx.feel({ at: dropAt, shake: 0.14 });
    fx.sound('heavy', { at: dropAt, volume: 0.7 });
    fx.sound('whoosh', { at: letGoAt - 0.05, volume: 0.6 });
    fx.sound('hit', { at: landAt, volume: 0.5, pitch: 0.8 });
  },
});
