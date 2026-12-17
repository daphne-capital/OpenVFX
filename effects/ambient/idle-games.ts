import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'crown' | 'height' | 'radius' | 'lean' | 'dropSize' | 'ripples' | 'glints' | 'mist' | 'spin' | 'coinSize';

/** Units per second squared: what pulls a droplet back to the puddle. The game's `gravity` scales it. */
const G = 26;
/** When the coin touches the water, in seconds. Everything of the splash starts here. */
const HIT = 0.2;

/**
 * A droplet that falls back to the puddle sinks into it: once it is going down and has reached the surface (y 0) it
 * shrinks away over a few hundredths of a unit, so a crown always lands in the ring it left, whatever the gravity.
 */
const land = (p: Particle): void => {
  if (p.vy < 0 && p.y < 0.02) p.size *= clamp01(1 + (p.y - 0.02) / 0.16);
};

/** A droplet near the top of its flight catches the light: it swells a little where it hangs. */
const shine = (p: Particle): void => {
  land(p);
  p.size *= 1 + 0.4 * clamp01(1 - Math.abs(p.vy) / 3.5);
};

function splash(fx: Fx<Param>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const n = fx.intensity;
  const R = fx.p.radius;
  const Rc = 0.85 * R; // the ring the crown stands on
  const Rp = 1.5 * R; // how far the last ripple spreads
  // Flat themes draw small marks larger (chunk); keep most of that out so the crown stays a ring of separate drops.
  const ds = (fx.p.dropSize * (pixel ? 0.85 : 1) * 1.2) / fx.look.chunk;
  // The calm version: a shallower crown that rises slowly and a coin that sinks without spinning.
  const top = Math.sqrt(2 * G * fx.p.height * (calm ? 0.55 : 1));
  const flight = (2 * top) / G; // a droplet's whole flight at the top speed, in seconds

  // ---- The coin: falls in turning on its edge, lands flat on the water and slips under it.
  const face = fx.p.coinSize * 0.42;
  const turn = calm ? 0 : fx.p.spin;
  const drop = HIT / (HIT + 0.16);
  const coinPos = (u: number): [number, number] => {
    const k = clamp01(u / drop);
    const sink = clamp01((u - drop) / (1 - drop));
    return [0, 1.5 * (1 - k * k) * (1 - sink) + 0.05 - 0.2 * sink];
  };
  const coinWidth = (u: number): number => {
    const s = clamp01((u - drop) / (1 - drop));
    return face * Math.max(0.16, Math.abs(Math.cos(Math.PI * turn * u / drop))) * (1 - 0.35 * s);
  };
  const coinHeight = (u: number): number => face * (1 - ease.smooth(clamp01(((u - drop) / (1 - drop) - 0.25) / 0.75)));
  fx.shape(disc, {
    name: 'coin', dur: HIT + 0.16, size: [coinWidth, coinHeight], pos: coinPos, color: 'gold', color2: 'core', glow: 0.5,
    p: { radius: 0.8, bloom: 0.5 },
  });

  // ---- The puddle: a pool of light where it lands and ripples that keep going out.
  fx.shape(disc, {
    name: 'puddle', space: 'ground', at: HIT, dur: 0.6, size: Rp * 0.8, color: 'secondary', color2: 'primary',
    alpha: keys([0, 0], [0.08, 0.32], [1, 0]), glow: 0.4, p: { radius: ramp(0.35, 0.8, ease.outCubic), bloom: 0.5 },
  });
  const rings = Math.round(fx.p.ripples);
  for (let i = 0; i < rings; i++) {
    const wave = {
      name: 'ripples', space: 'ground' as const, at: HIT + 0.02 + 0.11 * i, dur: 0.55, size: Rp * (1 - 0.1 * i),
      color: i % 2 ? ('accent' as const) : ('secondary' as const), color2: i % 2 ? ('secondary' as const) : ('primary' as const),
      p: { radius: ramp(0.12, 0.95, ease.outCubic), width: ramp(0.2 - 0.03 * i, 0.03, ease.out) },
    };
    if (flat) fx.shape(solidRing, { ...wave, glow: 0 });
    else fx.shape(ring, { ...wave, alpha: fall(0.3, ease.out), glow: 0.7 });
  }

  // ---- The impact flash: a hot point at the spot the coin hit.
  if (soft) {
    fx.shape(glow, {
      name: 'flash', at: HIT, dur: 0.14, size: ramp(0.5 * R, 1.1 * R, ease.outExpo), color: 'core', color2: 'primary',
      alpha: fall(0.1), glow: 1, p: { power: 1.6 },
    });
  } else {
    fx.shape(disc, {
      name: 'flash', at: HIT, dur: 0.12, size: ramp(0.2 * R, 0.5 * R, ease.outExpo), color: 'core', color2: 'core', glow: 0,
      p: { radius: 0.8, bloom: 0 },
    });
  }

  // ---- The crown: droplets thrown up from the rim of the ring, leaning outward at its two sides, then falling back
  // into the same ring. They are born within a hundredth of a second of each other, so the crown reads as one shape.
  const total = fx.p.crown * n;
  const lean = fx.p.lean * (calm ? 0.6 : 1);
  const drops = (share: number, x0: number, x1: number, tilt: number, lo: number, hi: number): void => {
    fx.sprites({
      name: 'crown', sprite: 'mote', at: HIT, count: total * share, emit: calm ? 0.14 : 0.09, life: [0.95 * flight, 1.05 * flight],
      from: { shape: 'line', from: [x0 * Rc, 0], to: [x1 * Rc, 0] }, dir: Math.PI / 2 + tilt, spread: 0.22, speed: [lo * top, hi * top],
      gravity: G, size: [0.075 * ds, 0.13 * ds], aspect: [1.1, 1.5], rot: [Math.PI / 2 - 0.12, Math.PI / 2 + 0.12],
      sizeOver: keys([0, 0.4], [0.08, 1], [0.9, 0.9], [1, 0]), alphaOver: flat ? fade(0, 0) : fade(0.04, 0.12),
      color: ['core', 'primary', 'secondary', 'accent', 'secondary'], glow: 0.9, each: shine,
    });
  };
  drops(0.34, -1, -0.34, lean, 0.4, 0.88);
  drops(0.32, -0.34, 0.34, 0, 0.55, 1);
  drops(0.34, 0.34, 1, -lean, 0.4, 0.88);

  // ---- Mist: a fine low spray thrown wider than the crown, back in the water within half a second.
  if (fx.p.mist >= 1) {
    fx.sprites({
      name: 'mist', sprite: 'mote', at: HIT, count: fx.p.mist * n, emit: 0.06, life: [0.34, 0.46],
      from: { shape: 'line', from: [-Rc, 0], to: [Rc, 0] }, dir: Math.PI / 2, spread: 2.5, speed: [1.2, 3.6],
      gravity: G * 0.75, size: [0.05 / Math.sqrt(fx.look.chunk), 0.09 / Math.sqrt(fx.look.chunk)], sizeOver: keys([0, 0.5], [0.1, 1], [0.85, 0.8], [1, 0]),
      alphaOver: flat ? fade(0, 0) : fade(0.05, 0.25), color: ['secondary', 'accent', 'primary'], glow: 0.7, each: land,
    });
  }

  // ---- Glints: bright sparkles that flick on in the air over the crown, where the droplets catch the light.
  if (fx.p.glints >= 1 && !calm) {
    fx.sprites({
      name: 'glints', sprite: 'flare', at: HIT + 0.08, count: fx.p.glints * n, emit: 0.4, life: [0.12, 0.26],
      from: { shape: 'box', w: 2 * Rc, h: 0.9 * fx.p.height, at: [0, 0.6 * fx.p.height] }, speed: [0, 0.4],
      size: [0.09, 0.17], sizeOver: bump(0.4), rot: [0, 1.2], color: ['core', 'accent', 'core', 'primary'], glow: 1,
      alphaOver: flat ? fade(0, 0) : bump(0.4),
    });
  }

  fx.light({ name: 'flash', at: HIT, dur: 0.4, color: 'primary', radius: 3 * R, intensity: keys([0, 1.3], [0.2, 0.7], [1, 0]) });
  fx.sound('coin');
  fx.sound('pop', { at: HIT, volume: 0.8 });
}

export default defineEffect({
  id: 'ambient.idle-games',
  title: 'Coin splash',
  category: 'ambient',
  kind: 'drops',
  objects: ['coin'],
  use: 'A coin, gem or token lands in water: a tapped coin dropped in a fountain, a wishing well, a puddle of rewards. Play it where the coin lands.',
  find: {
    en: ['coin splash', 'water splash', 'puddle', 'droplets', 'crown splash', 'wishing well', 'idle game', 'incremental', 'coin drop', 'ripple'],
    zh: ['金币溅水', '水花', '水滴', '涟漪', '许愿池', '放置游戏', '挂机'],
  },
  events: ['water.splash', 'item.drop'],
  timing: 'once',
  duration: 1.3,
  center: [0, 0.8],
  extent: 2.2,
  extentMax: 3.2,
  params: {
    crown: { default: 26, min: 8, max: 56, about: 'How many bright droplets make the crown.' },
    height: { default: 1.4, min: 0.7, max: 2.2, about: 'How high the crown throws its droplets, in units: low and wide or a tall spout.' },
    radius: { default: 1, min: 0.5, max: 1.5, about: 'Size of the puddle: the ring the crown stands on and how far the ripples spread.' },
    lean: { default: 0.1, min: 0, max: 0.22, about: 'How far the sides of the crown lean outward, in radians; 0 for a straight-up curtain.' },
    dropSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of each droplet; 1.8 is fat beads, 0.6 fine drops.' },
    ripples: { default: 3, min: 1, max: 5, about: 'How many rings spread across the puddle after the splash.' },
    glints: { default: 9, min: 0, max: 24, about: 'How many bright sparkles flick on over the crown as droplets catch the light; 0 for none.' },
    mist: { default: 18, min: 0, max: 40, about: 'How many fine low droplets spray out wider than the crown; 0 for none.' },
    spin: { default: 3, min: 0, max: 6, about: 'How many times the coin turns over on its way down; 0 for a coin that falls flat.' },
    coinSize: { default: 1, min: 0.5, max: 1.8, about: 'Size of the coin that falls in.' },
  },
  variants: {
    fountain: {
      about: 'A tall, narrow spout of large beads for a wishing well or a fountain basin, with no mist.',
      params: { height: 2.1, radius: 0.7, crown: 34, dropSize: 1.4, lean: 0.03 }, parts: { mist: { off: true } },
    },
    drizzle: {
      about: 'A light plink for a small coin tapped over and over: a shallow crown, fine drops and one ripple.',
      scale: 0.7, speed: 1.3, params: { height: 0.8, crown: 12, dropSize: 0.7, ripples: 1, mist: 8, glints: 3 }, volume: 0.6,
    },
    gold: {
      about: 'A rich gold jackpot splash: a big coin, a wide crown, many sparkles and a sheen on the water.',
      colors: { primary: '#ffc83a', secondary: '#b8650a', accent: '#fff08a', core: '#fffbe0', gold: '#ffd24a' },
      params: { coinSize: 1.5, glints: 22, crown: 48, radius: 1.3, ripples: 4 },
    },
    toxic: {
      about: 'A slow green sludge that thuds: heavy droplets lifting a short way and no sparkle.',
      colors: { primary: '#7dff3a', secondary: '#2a8f24', accent: '#c4ff7a', core: '#eaffc9', gold: '#9fe83a' },
      speed: 0.7, params: { height: 0.9, dropSize: 1.6, crown: 20, mist: 4, glints: 0, spin: 1 }, gravity: 1.3,
    },
    sinking: {
      about: 'A coin slipping under cool blue water with barely any splash and five wide rings trailing out behind it.',
      colors: { primary: '#4ab8ff', secondary: '#1f6fd0', accent: '#9fe4ff', core: '#e6f8ff', gold: '#ffd24a' },
      speed: 0.8, params: { height: 0.7, crown: 9, dropSize: 0.7, ripples: 5, radius: 1.4, mist: 0, glints: 2, spin: 2 },
    },
  },
  build(fx) {
    splash(fx, false);
  },
  reduced(fx) {
    splash(fx, true);
  },
});
