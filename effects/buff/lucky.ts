import { bump, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { luckyCharms, luckyRing } from '../../shapes/lucky.ts';

type Params = 'orbitRadius' | 'charms' | 'charmSize' | 'tilt' | 'spin' | 'sparkleRate' | 'coinRate' | 'rise';

const UP = Math.PI / 2;
/** 2 seconds: whole frames in toon (30 at 15 fps) and pixel (24 at 12 fps), and divides cleanly by 0.5 s sparkles. */
const PERIOD = 2;
/** Opening flourish duration before the standing loop hands off seamlessly. */
const OPEN = 0.35;
/** Release duration after stop(): the charms spin outward and wink away. */
const RELEASE = 0.55;
/** Crown height above the character origin (head level). */
const HEAD_Y = 0.68;
/** Standing orbit radius inside the crown quad, leaving space to spin outward on stop. */
const STAND_ORBIT = 0.55;
/** Jaunty diagonal tilt of the lucky halo ring, in radians. */
const SLANT = -0.18;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Smooth spin-out curve over release (0..1): starts at the loop's own speed, then accelerates outward. */
function spinOutTurn(spin: number, calm: boolean): (e: number) => number {
  if (calm) return () => 1;
  const dir = spin === 0 ? 1 : Math.sign(spin);
  const base = spin * (RELEASE / PERIOD);
  return (e) => 1 + base * e + dir * 0.55 * e * e;
}

/** Shared builder for normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.orbitRadius;
  const k = Math.sqrt(fx.intensity);
  const count = Math.round(fx.p.charms);
  const spin = calm ? 0 : Math.round(fx.p.spin);
  const tilt = fx.p.tilt;
  const rise = fx.p.rise;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Quad sized to hold the standing crown plus the spin-out expansion on close.
  const charmScale = fx.p.charmSize;
  const quad = R / STAND_ORBIT;
  // Base charm half-size in uv units; bold enough that 4-leaf clovers read crisply in pixel and 96 px thumbnails.
  const charmUv = Math.min(0.25, 0.165 * charmScale * Math.pow(chunk, 0.28));
  const ringWidth = 0.062 * Math.pow(chunk, 0.36);
  const phase = fx.rand.next();

  // On light backgrounds some themes turn core into deep ink; keep hot highlights readable there.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';
  const introAlpha = flat ? 1 : fade(0.15, 0);

  // Hand-off from opening flourish to standing loop at t = OPEN with matching angle and angular velocity.
  const introTurn = (u: number): number => (calm ? 0 : spin * (u - 1) * (OPEN / PERIOD) - 0.22 * (1 - u) ** 2);
  const openOrbit = (u: number): number => STAND_ORBIT * (0.2 + 0.8 * ease.outBack(u));
  const openCharm = (u: number): number => charmUv * ease.outBack(u);
  const openRingW = (u: number): number => ringWidth * ease.outCubic(u);

  const sharedOrbit = { tilt, slant: SLANT, count, phase };

  // Closing curves: shapes spin outward and wink away cleanly (solid all the way, zero alpha ghosts).
  const outTurn = spinOutTurn(spin, calm);
  const outOrbit = calm ? ramp(1, 1.12, ease.outCubic) : ramp(1, 1.48, ease.outCubic);
  const winkAway = flat
    ? keys([0, 1], [0.15, 1.14], [0.56, 0.32], [0.62, 0], [1, 0])
    : keys([0, 1], [0.16, 1.16], [0.72, 0], [1, 0]);
  const ringCloseW = keys([0, 1], [0.58, 0], [1, 0]);
  const ringCloseSize = keys([0, 1], [0.6, 1], [0.7, 0], [1, 0]);
  const charmCloseSize = keys([0, 1], [0.74, 1], [0.84, 0], [1, 0]);
  const shrinkParticle = { size: keys([0, 1], [0.32, 0]) };

  // ---- Soft iridescent lucky halo glow behind the head crown (glowing themes only)
  if (soft) {
    const breathe = pulse(1);
    fx.shape(glow, {
      name: 'glow', pos: [0, HEAD_Y], size: [R * 1.15, R * (0.4 + 0.55 * tilt)],
      color: 'accent', color2: 'gold', glow: 1,
      alpha: (u) => 0.16 + 0.12 * breathe(u),
      p: { power: 1.9 },
      close: { size: keys([0, 1], [0.65, 0], [1, 0]), alpha: keys([0, 1], [0.62, 0], [1, 0]) },
    });
  }

  // ---- Opening: tilted halo & charms pop into orbit around the head with a quick sparkle burst
  fx.shape(luckyRing, {
    name: 'halo', loop: false, dur: OPEN, pos: [0, HEAD_Y], size: quad,
    color: 'secondary', color2: 'accent', color3: hot, glow: 0.7, alpha: introAlpha,
    p: { ...sharedOrbit, orbit: openOrbit, spin: 0, turn: introTurn, width: openRingW },
  });
  fx.shape(luckyCharms, {
    name: 'charms', loop: false, dur: OPEN, pos: [0, HEAD_Y], size: quad,
    color: 'gold', color2: 'good', color3: hot, glow: 0.8, alpha: introAlpha,
    p: { ...sharedOrbit, orbit: openOrbit, spin: 0, turn: introTurn, charm: openCharm, twinkle: 0.5, twinkleRate: 1 },
  });
  if (fx.p.sparkleRate > 0) {
    const burstN = Math.max(3, Math.round(fx.p.sparkleRate * 0.45 * k));
    const softBoost = soft ? 1.35 : 1;
    fx.sprites({
      name: 'sparkles', loop: false, sprite: 'flare', count: burstN, emit: 0.12, life: [0.32, 0.5],
      from: { shape: 'ring', r: R * 0.72, at: [0, HEAD_Y] }, speed: [0.8, 1.6], drag: 3.5, gravity: -0.6,
      size: [0.13 * softBoost, 0.21 * softBoost], sizeOver: pix ? keys([0, 0.55], [0.22, 1], [0.75, 0.85], [1, 0]) : bump(0.28),
      rot: [0, 1.5], spin: calm ? 0 : [-2.2, 2.2],
      alphaOver: pix ? undefined : fade(0.08, 0.35), color: [hot, 'gold'], glow: 0.95,
    });
    fx.sprites({
      name: 'sparkles', loop: false, at: 0.05, sprite: 'flare', count: Math.max(2, Math.round(burstN * 0.85)), emit: 0.12, life: [0.32, 0.48],
      from: { shape: 'box', w: R * 1.45, h: 1.15, at: [0, -0.08] }, speed: [0.45, 1.05], drag: 3.0, gravity: -0.5,
      size: [0.13 * softBoost, 0.21 * softBoost], sizeOver: pix ? keys([0, 0.55], [0.25, 1], [0.75, 0.85], [1, 0]) : bump(0.3),
      rot: [0, 1.5], spin: calm ? 0 : [-2, 2],
      alphaOver: pix ? undefined : fade(0.08, 0.35), color: 'accent', glow: 0.95,
    });
  }

  // ---- Standing loop: tilted halo ring + orbiting four-leaf clovers & lucky stars twinkling in turn
  fx.shape(luckyRing, {
    name: 'halo', at: OPEN, size: quad, pos: [0, HEAD_Y],
    color: 'secondary', color2: 'accent', color3: hot, glow: 0.7,
    p: { ...sharedOrbit, orbit: STAND_ORBIT, spin, turn: 1, width: ringWidth },
    close: { size: ringCloseSize, p: { turn: outTurn, orbit: outOrbit, width: ringCloseW } },
  });
  fx.shape(luckyCharms, {
    name: 'charms', at: OPEN, size: quad, pos: [0, HEAD_Y],
    color: 'gold', color2: 'good', color3: hot, glow: 0.85,
    p: { ...sharedOrbit, orbit: STAND_ORBIT, spin, turn: 1, charm: charmUv, twinkle: calm ? 0.45 : 1, twinkleRate: 1 },
    close: { size: charmCloseSize, p: { turn: outTurn, orbit: outOrbit, charm: winkAway } },
  });

  // ---- Body sparkles: playful gold & accent sparkles popping around the body every half second
  // Max life 0.5 s divides PERIOD (2 s) cleanly for exact seamless loops.
  // Soft themes blur star points, so they draw slightly larger to match flat themes' chunked weight.
  const spRate = fx.p.sparkleRate * fx.intensity;
  const spBoost = soft ? 1.45 : 1;
  const popSize = pix
    ? keys([0, 0.6], [0.22, 1], [0.72, 0.88], [1, 0])
    : keys([0, 0.2], [0.26, 1], [0.68, 0.85], [1, 0]);
  const popAlpha = pix ? undefined : fade(0.08, 0.32);

  fx.sprites({
    name: 'sparkles', sprite: 'flare', rate: spRate * 0.45, life: [0.36, 0.5],
    from: { shape: 'box', w: R * 1.55, h: 1.25, at: [0, -0.18] }, dir: UP, spread: 1.1,
    speed: [0.15, 0.4], gravity: -0.75, drag: 1.5,
    size: [0.13 * spBoost, 0.21 * spBoost], sizeOver: popSize, alphaOver: popAlpha,
    rot: [0, 1.57], spin: calm ? 0 : [-1.8, 1.8],
    color: [hot, 'gold'], glow: 0.95, close: shrinkParticle,
  });
  // Contrasting accent sparkles popping around the body and crown so accent reads cleanly across every theme.
  fx.sprites({
    name: 'sparkles', sprite: 'flare', rate: spRate * 0.7, life: [0.38, 0.5],
    from: { shape: 'box', w: R * 1.65, h: 1.45, at: [0, 0.08] }, dir: UP, spread: 1.3,
    speed: [0.15, 0.45], gravity: -0.65, drag: 1.5,
    size: [0.16 * spBoost, 0.25 * spBoost], sizeOver: popSize, alphaOver: popAlpha,
    rot: [0, 1.57], spin: calm ? 0 : [-2.4, 2.4],
    color: 'accent', glow: 0.95, close: shrinkParticle,
  });

  // ---- Coin-like glints rising periodically from the shoulders with real buoyant upward gravity
  // Max life 1.0 s divides PERIOD (2 s) cleanly. Real negative gravity responds to game gravity/wind/floor.
  const cRate = fx.p.coinRate * fx.intensity;
  const coinBoost = soft ? 1.2 : 1;
  const coinSizeOver = pix
    ? keys([0, 0.55], [0.16, 1], [0.74, 0.92], [1, 0])
    : keys([0, 0.25], [0.18, 1], [0.76, 0.88], [1, 0]);
  const coinAlphaOver = pix ? undefined : fade(0.08, 0.28);

  fx.sprites({
    name: 'coins', sprite: 'disc', rate: cRate, life: [0.7, 1.0],
    from: { shape: 'box', w: R * 1.45, h: 0.28, at: [0, 0.08] }, dir: UP, spread: 0.3,
    speed: [0.25 * rise, 0.55 * rise], gravity: -1.55 * rise, drag: 0.45,
    size: [0.11 * coinBoost, 0.15 * coinBoost], sizeOver: coinSizeOver, alphaOver: coinAlphaOver,
    wobble: { amp: 0.06, freq: 1.5 },
    color: [hot, 'gold', 'gold'], glow: 0.85, close: shrinkParticle,
    each(p) {
      // Coin-flip glint: narrow width rhythmically along its vertical axis without touching position or colour.
      if (!calm) {
        const flip = Math.abs(Math.cos(p.age * 7.5 + p.r[0] * TAU));
        const slim = 0.4 + 0.6 * flip;
        p.size *= slim;
        p.aspect = 1 / slim;
      }
    },
  });
  // Crisp accent diamond glint rising alongside the coins from the shoulders.
  fx.sprites({
    name: 'coins', sprite: 'shard', rate: cRate * 1.15, life: [0.62, 1.0],
    from: { shape: 'box', w: R * 1.4, h: 0.26, at: [0, 0.12] }, dir: UP, spread: 0.4,
    speed: [0.22 * rise, 0.5 * rise], gravity: -1.4 * rise, drag: 0.4,
    size: [0.105 * coinBoost, 0.145 * coinBoost], sizeOver: coinSizeOver, alphaOver: coinAlphaOver,
    rot: [0, 1.5], spin: calm ? 0 : [-2, 2],
    color: 'accent', glow: 0.95, close: shrinkParticle,
  });

  // ---- Warm pulsing point light at the crown
  fx.light({
    name: 'light', pos: [0, HEAD_Y], color: 'gold',
    intensity: (u) => 0.75 + 0.25 * Math.cos(u * TAU * 2),
    radius: R * 3.2,
    close: { alpha: keys([0, 1], [0.7, 0], [1, 0]) },
  });

  // ---- Stop flourish: outward wink of playful gold & accent sparkles as the charms spin out and vanish
  const stopCount = Math.max(4, Math.round((fx.p.sparkleRate * 0.5 + count) * k));
  fx.sprites({
    name: 'sparkles', when: 'stop', sprite: 'flare', count: stopCount, emit: 0.08, life: [0.22, 0.34],
    from: { shape: 'ring', r: R * 1.02, at: [0, HEAD_Y] }, speed: [1.0, 2.0], drag: 3.5, gravity: -0.4,
    size: [0.11 * spBoost, 0.18 * spBoost], sizeOver: keys([0, 1], [0.65, 0.9], [1, 0]),
    alphaOver: flat ? undefined : fade(0.05, 0.25), rot: [0, 1.5], spin: calm ? 0 : [-3, 3],
    color: [hot, 'gold'], glow: 0.95,
  });
  fx.sprites({
    name: 'sparkles', when: 'stop', sprite: 'flare', count: Math.max(3, Math.round(stopCount * 0.7)), emit: 0.08, life: [0.2, 0.32],
    from: { shape: 'ring', r: R * 0.92, at: [0, HEAD_Y] }, speed: [0.85, 1.8], drag: 3.5, gravity: -0.3,
    size: [0.11 * spBoost, 0.17 * spBoost], sizeOver: keys([0, 1], [0.65, 0.9], [1, 0]),
    alphaOver: flat ? undefined : fade(0.05, 0.25), rot: [0, 1.5], spin: calm ? 0 : [-3, 3],
    color: 'accent', glow: 0.95,
  });

  // ---- Sound & subtle playful camera feel
  fx.feel({ zoom: 0.025, shake: 0.03 });
  fx.sound('sparkle');
  fx.sound('coin', { at: 0.14, volume: 0.55, pitch: 1.15 });
  fx.sound('sparkle', { when: 'stop', volume: 0.5, pitch: 1.25 });
}

export default defineEffect({
  id: 'buff.lucky',
  title: 'Lucky',
  category: 'buff',
  use: 'A character has raised luck, better drops or higher crit chance while the buff lasts. Place at the character centre and stop when the buff wears off.',
  find: {
    en: ['lucky', 'luck buff', 'fortune', 'clover', 'four leaf clover', 'crit buff', 'loot buff', 'treasure aura', 'twinkle crown'],
    zh: ['幸运', '幸运增益', '四叶草', '好运光环', '暴击增益', '掉率提升'],
  },
  events: ['buff.luck'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 1.85,
  center: [0, 0.42],
  // At max orbitRadius (1.45) the crown quad reaches 2.64 from HEAD_Y (0.68), and max rise (1.6) lifts coins to ~2.45.
  extentMax: 3.2,
  params: {
    orbitRadius: { default: 0.85, min: 0.45, max: 1.45, about: 'Horizontal radius of the tilted lucky crown round the head, in units.' },
    charms: { default: 4, min: 3, max: 6, about: 'Number of alternating four-leaf clovers and stars orbiting the head; rounded to a whole number.' },
    charmSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the orbiting clovers and stars, as a share of the usual size.' },
    tilt: { default: 0.38, min: 0.2, max: 0.65, about: 'Vertical openness of the tilted halo ring: 0.2 is nearly edge-on, 0.65 a wide loop.' },
    spin: {
      default: 1, min: -2, max: 2,
      about: 'Whole turns the charms orbit per 2 s loop; negative turns the other way, 0 holds them steady. Rounded to a whole number.',
    },
    sparkleRate: { default: 8, min: 0, max: 24, about: 'Gold and accent sparkles popping around the body per second; 0 for none.' },
    coinRate: { default: 3, min: 0, max: 10, about: 'Coin-like glints rising from the shoulders per second; 0 for none.' },
    rise: { default: 1, min: 0.5, max: 1.6, about: 'How high the coin glints float above the shoulders, as a share of the usual height.' },
  },
  variants: {
    clover: {
      about: 'An emerald clover blessing: lush green and gold charms in a full six-charm ring with brisk sparkles.',
      colors: ['#4ce87a', '#169c52', '#ffe96b'], params: { charms: 6, charmSize: 1.25, sparkleRate: 16, coinRate: 2 },
    },
    jackpot: {
      about: 'A high-roller fortune aura: wide golden crown, faster orbit and a rich stream of rising coin glints.',
      colors: ['#ffd84a', '#ff7b1c', '#ff52d9'], params: { orbitRadius: 1.25, charms: 5, spin: 2, coinRate: 9, rise: 1.4, sparkleRate: 18 },
      volume: 1.2,
    },
    subtle: {
      about: 'A quiet lucky charm: a tight, slow crown with three small charms and no body sparkles or coins.',
      speed: 0.7, params: { orbitRadius: 0.55, charms: 3, charmSize: 0.75, sparkleRate: 0, coinRate: 0 },
      parts: { glow: { off: true } },
    },
    cursed: {
      about: 'Twisted gambler luck: violet and crimson charms spinning backwards on a steep, tilted halo.',
      colors: ['#b84dff', '#ff2e63', '#3cf0ff'], params: { spin: -2, tilt: 0.58, charmSize: 1.2, coinRate: 4 },
    },
    starlight: {
      about: 'A celestial wish aura: cool starlit blue and golden twinkles floating high without the halo ring.',
      colors: ['#63d2ff', '#4b6bff', '#fff3a1'], params: { orbitRadius: 1.1, sparkleRate: 20, rise: 1.45 },
      parts: { halo: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
