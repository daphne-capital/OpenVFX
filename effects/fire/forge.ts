import { defineEffect, ease, fall, keys, materialPaint, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';

type Params = 'force' | 'sparks' | 'fall' | 'rate' | 'spread' | 'bar' | 'heat' | 'embers';

/** The loop's length in seconds. One to three strikes fit it, so each period is a multiple of a third of a second. */
const LOOP = 2;
/** Where the hammer's head stops when it strikes, above the bar, and the top of its swing. */
const HIT = 0.2;
const TOP = 2.1;

/**
 * The forge. Each strike of the hammer on the glowing bar throws a fan of sparks. `calm` is the reduced-motion
 * version: the hammer rests, nothing flashes, and the sparks fly slower and fewer.
 */
function forge(fx: Fx<Params>, calm: boolean): void {
  const strikes = Math.max(1, Math.round(fx.p.rate));
  const P = LOOP / strikes;
  const k = Math.sqrt(fx.intensity);
  const half = fx.p.bar;
  const heat = fx.p.heat;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const least = pix ? 0.13 : 0.05;
  // How hard the blow lands, live: a game may set `force` while the effect plays, and the flash, the sparks' size and
  // the bar's glow follow it.
  const live = (): number => Math.max(0.3, Math.min(2, fx.input('force', 1)));
  const closing = { size: keys([0, 1], [0.8, 0]), alpha: keys([0, 1], [0.8, 0]) };
  // How soon the strike's glow has died away, in seconds, and the hammer's swing as shares of one period.
  const cool = 0.18;
  const drop = Math.min(0.45, 0.22 / P);
  const lift = Math.min(0.35, 0.3 / P);

  // The hammer: a shaft and a head, up and ready, falling on the bar once a period and bouncing back.
  const head = (u: number): number => {
    if (calm) return TOP * 0.8;
    if (u < lift) return HIT + (TOP - HIT) * ease.out(u / lift);
    if (u < 1 - drop) return TOP;
    return HIT + (TOP - HIT) * (1 - ease.in((u - (1 - drop)) / drop));
  };
  const tilt = 0.5;
  fx.ribbon({
    name: 'hammer', dur: P, path: (s, u): Vec2 => [-0.1 + tilt * s * 1.5, head(u) + 0.1 + 1.6 * s], head: 1, tail: 0,
    width: Math.max(least, 0.14), taper: () => 1, color: ['secondary', 'accent'], alpha: 1, glow: 0.3, segments: 2, close: closing,
  });
  fx.ribbon({
    name: 'hammer', dur: P, path: (s, u): Vec2 => [-0.55 + 1.1 * s, head(u) + 0.1], head: 1, tail: 0,
    width: Math.max(least, 0.5), taper: (q) => 0.7 + 0.3 * Math.sin(Math.PI * q) ** 0.4, color: ['accent', 'secondary', 'accent'], alpha: 1, glow: 0.4, segments: 4, close: closing,
  });

  // The bar: a glowing length of iron, white-hot under the hammer and cooler toward its ends. It swells on the blow.
  fx.ribbon({
    name: 'bar', dur: P, path: (s): Vec2 => [-half + 2 * half * s, 0], head: 1, tail: 0,
    width: (u) => Math.max(least, 0.3 + 0.1 * heat) * (1 + 0.4 * live() * Math.exp(-(u * P) / cool)),
    taper: (q) => Math.min(1, q * 12, (1 - q) * 12) ** 0.5,
    color: ['secondary', 'primary', 'core', 'primary', 'secondary'], alpha: 1, glow: 0.5 + 0.4 * Math.min(1, heat / 1.5), segments: 8, close: closing,
  });

  // The heat above and around the bar: a soft pool in soft styles, a small flat disc in the flat ones.
  if (!flat) {
    fx.shape(glow, {
      name: 'heat', dur: P, size: [half * 0.9, 0.9], pos: [0, 0.1], color: 'primary', color2: 'secondary',
      alpha: (u) => Math.min(1, (0.2 + 0.4 * Math.exp(-(u * P) / 0.3) * live()) * heat), glow: 1, p: { power: 1.6 }, close: closing,
    });
  } else {
    fx.shape(disc, {
      name: 'heat', dur: P, size: (u) => (0.3 + 0.3 * Math.exp(-(u * P) / 0.25) * live()) * Math.min(1, 0.55 + 0.45 * heat), pos: [0, 0.1], color: 'primary', color2: 'core',
      alpha: 1, glow: 0.4, p: { radius: 0.8, bloom: 0 }, close: closing,
    });
  }

  // The strike itself: a white star on the bar and a ring of force running out along it.
  if (!calm) {
    fx.shape(burst, {
      name: 'flash', dur: 0.14, size: ramp(0.5, 1.15, ease.outExpo), pos: [0, 0.15], rot: fx.rand.angle(),
      color: 'primary', color2: 'core', alpha: fall(0.3), glow: 0.9, close: closing,
      p: { spikes: 8, sharp: 2, inner: ramp(0.35, 0.15), jitter: 0.5 },
    });
  }
  fx.shape(ring, {
    name: 'flash', dur: Math.min(P, 0.3), size: (u) => (0.5 + 0.9 * ease.outCubic(u)) * k * Math.min(1.6, live()), pos: [0, 0.05],
    color: 'accent', color2: 'primary', alpha: fall(0.15, ease.out), glow: 0.7, close: closing,
    p: { radius: ramp(0.3, 0.95, ease.outCubic), width: ramp(0.2, 0.04, ease.out), bloom: 1 },
  });

  // The fan of sparks: thrown up and out from the strike, arcing over under gravity and dying as they fall.
  // Inked styles outline every mark, so a small spark is drawn larger there to keep some colour inside its outline.
  const bold = fx.look.outline > 0 ? 1.5 : 1;
  const power = fx.p.force * (calm ? 0.6 : 1);
  const n = fx.p.sparks * fx.intensity * (calm ? 0.6 : 1);
  const origin = { shape: 'disc' as const, r: 0.12, at: [0, 0.2] as const };
  fx.sprites({
    name: 'sparks', sprite: 'spark', dur: P, count: n, emit: 0.03, life: [0.35, 0.65], from: origin, dir: Math.PI / 2, spread: fx.p.spread,
    speed: [2.2 * power, 5.2 * power], gravity: fx.p.fall, drag: 1.1, size: [0.05 * bold, 0.09 * bold], rot: 'velocity', aspect: [2, 3.4],
    velocityStretch: { amount: 0.32, max: 3 }, sizeOver: fall(0.35),
    color: materialPaint('embers'), alpha: 1, alphaOver: fall(0.4), glow: 0.8, close: closing,
    each: (p) => { p.size *= 0.55 + 0.45 * Math.min(1.5, live()); },
  });
  // A few slower, heavier embers that hang a moment before falling.
  if (fx.p.embers > 0) {
    fx.sprites({
      name: 'embers', sprite: 'mote', sheet: 'ember', dur: P, count: fx.p.embers * fx.intensity * (calm ? 0.6 : 1), emit: 0.05, life: [0.3, Math.min(0.9, P * 0.9)], from: origin,
      dir: Math.PI / 2, spread: fx.p.spread * 0.8, speed: [1, 2.8 * power], gravity: fx.p.fall * 0.35, drag: 1.4,
      size: [0.07 * bold, 0.13 * bold], sizeOver: fall(0.4), color: materialPaint('embers'), alpha: 0.9, alphaOver: fall(0.45), glow: 0.8, close: closing,
    });
  }

  fx.light({ name: 'light', dur: P, color: 'primary', intensity: (u) => 2.2 * heat * (0.35 + 0.65 * Math.exp(-(u * P) / 0.25)), radius: 5, pos: [0, 0.4] });
  fx.sound('hit', { volume: 0.45, pitch: 1.1 });
}

export default defineEffect({
  id: 'fire.forge',
  title: 'Forge',
  category: 'fire',
  kind: 'spray',
  objects: ['hammer', 'bar'],
  use: 'A smith strikes a glowing bar: a forge, a smithing minigame, a crafting station. Play it centred on the bar and stop it when the smith puts the hammer down; set `force` live to hit harder or softer.',
  find: {
    en: ['forge', 'smithing', 'hammer', 'blacksmith', 'anvil', 'sparks', 'molten', 'hammering', 'crafting'],
    zh: ['锻造', '铁匠', '打铁', '锤击', '火花', '铁砧', '熔炉'],
  },
  events: ['fire.burn'],
  timing: 'reactive',
  duration: LOOP,
  release: 0.5,
  attack: 0.2,
  extent: 2.8,
  center: [0, 1],
  extentMax: 4.4,
  elemental: true,
  params: {
    force: { default: 1, min: 0.5, max: 1.6, about: 'How hard the hammer lands: how far and how fast the sparks fly.' },
    sparks: { default: 22, min: 6, max: 50, about: 'Sparks thrown by each blow.' },
    fall: { default: 14, min: 5, max: 26, about: 'How fast the sparks fall back, in units per second squared: 5 floaty, 26 heavy.' },
    rate: { default: 1, min: 1, max: 3, about: 'Blows of the hammer in each 2 second loop, a whole number.' },
    spread: { default: 2.6, min: 1, max: 3.1, about: 'Width of the fan of sparks, in radians: 1 a narrow jet, 3.1 almost a half circle.' },
    bar: { default: 1.6, min: 0.8, max: 2.6, about: 'Half the length of the glowing bar, in units.' },
    heat: { default: 1, min: 0.5, max: 1.5, about: 'How hot the iron glows: its thickness, its light and the pool of heat round it.' },
    embers: { default: 8, min: 0, max: 20, about: 'Slower embers that hang before they fall; 0 for none.' },
  },
  variants: {
    whitehot: {
      about: 'Iron at welding heat: a thick, blinding bar and a big shower of fast sparks.',
      colors: ['#ffd36b', '#ff8a1f', '#fff6d0'], params: { heat: 1.5, sparks: 40, force: 1.4 },
    },
    hammerWeld: {
      about: 'A hammer strikes two steel bars end to end, lighting a thin weld seam with each blow.',
      colors: ['#ff9e30', '#475a71', '#bacada', '#fffbd9'],
      params: { bar: 2.15, heat: 1.4, rate: 2, sparks: 15, spread: 3, force: 0.85, embers: 2 },
      parts: {
        bar: { colors: ['#526781', '#263446', '#a6aeb3', '#24100a'] },
        heat: { stretch: [0.095, 0.75], offset: [0, -0.1], colors: ['#ffba38', '#ff4200', '#ffc348', '#fff4ad'] },
        flash: { stretch: [0.065, 0.34], offset: [0, -0.05], colors: ['#ffcb50', '#ff6015', '#ff9220', '#ffffff'] },
      },
    },
    cooling: {
      about: 'Cooling steel: a dull red bar and a few small, slow sparks.',
      colors: ['#c8321e', '#6a1410', '#ff9a5a'], params: { heat: 0.55, sparks: 9, force: 0.7, embers: 3 },
    },
    coolingScorch: {
      about: 'A narrow burn mark on steel cools from orange to a dull red between blackened tips.',
      colors: ['#ff9934', '#e32809', '#ffc669'], speed: 0.5, glow: 0.85,
      params: { bar: 1.35, heat: 1.5, embers: 0 },
      parts: {
        hammer: { off: true }, sparks: { off: true },
        flash: { stretch: [0.95, 0.11], speed: 0.07, offset: [0, -0.05], colors: ['#ff731e', '#942516', '#e04412', '#ffe593'] },
        bar: { colors: ['#462228', '#242731', '#842814', '#882211'] },
        heat: { stretch: [1.45, 0.6], offset: [0, -0.1] },
      },
    },
    arcane: {
      about: 'A rune-forge: violet-blue metal under a quick, light hammering.',
      colors: ['#9b6bff', '#3a2a9e', '#bfe8ff'], params: { rate: 3, spread: 2, sparks: 16 },
    },
    anvilChorus: {
      about: 'A heavy smith: slow, hard blows with a wide fan of heavy sparks.',
      params: { force: 1.5, fall: 22, spread: 3, sparks: 36, bar: 2.2 },
    },
  },
  source: 'forge/hammer-shower',
  build(fx) {
    forge(fx, false);
  },
  reduced(fx) {
    forge(fx, true);
  },
});
