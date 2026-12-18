import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { splashCrown, splashPuddle } from '../../shapes/potion-flask.ts';

type Param =
  | 'radius'
  | 'vapour'
  | 'vapourHeight'
  | 'glass'
  | 'droplets'
  | 'bubbles'
  | 'puddleTime'
  | 'splashSpeed';

const UP = Math.PI / 2;
const DURATION = 1.65;
// Puddle mean radius inside its quad (leaves generous headroom for organic lobes, satellite drops and halo).
const PUDDLE_R = 0.58;
// Splash crown peak radius inside its quad (leaves headroom for scalloped crests and halo).
const CROWN_R = 0.7;

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const spd = fx.p.splashSpeed;
  const vH = fx.p.vapourHeight;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  // Flat themes enlarge sprites via chunk; tame it on large vapour puffs so clouds float lightly above the puddle.
  const puffScale = flat ? 0.68 / Math.sqrt(fx.look.chunk) : 1.12;
  // Puddle duration is capped so the floor spill always finishes cleanly before DURATION.
  const puddleDur = Math.min(fx.p.puddleTime, DURATION - 0.12);
  // Gentle speed coupling with radius so bigger flasks splash slightly wider without overflowing extentMax.
  const throwScale = (0.74 + 0.26 * (R / 1.2)) * spd;

  // ---- 1. Shatter glint at the impact point (brief crisp pop; skipped in reduced motion)
  if (!calm) {
    if (soft) {
      fx.shape(glow, {
        name: 'flash', dur: 0.12, pos: [0, 0.14], size: ramp(0.45 * R * k, 0.92 * R * k, ease.outExpo),
        color: 'primary', color2: 'core', alpha: fall(0.2, ease.out), glow: 1, p: { power: 1.8 },
      });
    }
    fx.shape(burst, {
      name: 'flash', dur: 0.11, pos: [0, 0.14],
      size: flat ? keys([0, 0.3 * R * k], [0.35, 0.72 * R * k], [1, 0]) : ramp(0.24 * R * k, 0.75 * R * k, ease.outExpo),
      rot: fx.rand.angle(), color: 'accent', color2: 'core',
      alpha: flat ? 1 : fall(0.32, ease.out), glow: flat ? 0 : 0.95,
      p: { spikes: 7, sharp: 2.3, inner: ramp(0.28, 0.1), jitter: 0.55 },
    });
  }

  // ---- 2. Liquid puddle on the floor: spreads into the wake of the splash ring, ripples, then shrinks cleanly inward
  const puddleQuad = ((R * 0.94) / PUDDLE_R) * (0.86 + 0.14 * k);
  fx.shape(splashPuddle, {
    name: 'puddle', space: 'ground', at: 0.05, dur: puddleDur, size: puddleQuad,
    color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.15], [0.1, 0.95], [0.8, 0.9], [1, 0]),
    glow: flat ? 0 : 0.38,
    p: {
      radius: (u) => {
        if (u < 0.13) return PUDDLE_R * (0.22 + 0.78 * ease.outCubic(u / 0.13));
        if (u < 0.78) return PUDDLE_R * (1 + 0.025 * Math.sin(((u - 0.13) / 0.65) * Math.PI * 2));
        return PUDDLE_R * (1 - ease.inCubic((u - 0.78) / 0.22));
      },
      wobble: 1,
      ripple: ramp(0, 1.55),
      bloom: soft ? 0.55 : 0,
    },
  });

  // ---- 3. Expanding liquid splash ring on the floor + arcing liquid splash droplets
  const crownQuad = ((R * 1.28) / CROWN_R) * (0.86 + 0.14 * k);
  fx.shape(splashCrown, {
    name: 'splash', space: 'ground', at: 0.01, dur: calm ? 0.42 : 0.34, size: crownQuad,
    color: 'primary', color2: 'accent', color3: 'secondary',
    alpha: flat ? 1 : fall(0.26, ease.out),
    glow: flat ? 0 : 0.7,
    p: {
      radius: ramp(0.14, CROWN_R, ease.outCubic),
      width: flat ? ramp(0.15, 0, ease.out) : ramp(0.16, 0.015, ease.out),
      lobe: calm ? 0.045 : 0.075,
      bloom: soft ? 0.85 : 0,
    },
  });

  if (fx.p.droplets >= 1) {
    // Pure liquid colour gradient (core -> primary -> secondary) avoids muddy colour mixing across themes.
    fx.sprites({
      name: 'splash', sprite: 'mote', at: 0.02, count: fx.p.droplets * n, emit: 0.04,
      life: [0.28, 0.46], from: { shape: 'ring', r: R * 0.42, at: [0, 0.08] },
      dir: UP, spread: calm ? 1.85 : 2.45,
      speed: calm ? [1.4 * throwScale, 2.8 * throwScale] : [2.4 * throwScale, 4.7 * throwScale],
      drag: 1.9, gravity: calm ? 6.2 : 10.5,
      size: [0.045, 0.08], aspect: [1.3, 1.9], rot: 'velocity',
      sizeOver: flat ? keys([0, 0.7], [0.15, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.55], [0.14, 1], [0.8, 0.72], [1, 0.15]),
      alphaOver: flat ? undefined : fall(0.55),
      color: ['core', 'primary', 'secondary'],
      glow: flat ? 0 : 0.72,
    });
  }

  // ---- 4. Crisp burst of angular glass shards at the shatter origin
  if (fx.p.glass >= 1) {
    fx.sprites({
      name: 'glass', sprite: 'shard', at: 0, count: fx.p.glass * n, emit: 0.03,
      life: [0.28, 0.48], from: { shape: 'disc', r: 0.16 * R, at: [0, 0.18] },
      dir: UP, spread: calm ? 1.65 : 2.2,
      speed: calm ? [1.3 * throwScale, 2.8 * throwScale] : [2.5 * throwScale, 5.0 * throwScale],
      drag: 1.5, gravity: calm ? 7.0 : 11.5,
      size: [0.08, 0.14], aspect: [1.35, 2.3],
      rot: [0, 6.28], spin: calm ? [-3, 3] : [-11, 11],
      sizeOver: flat ? keys([0, 0.85], [0.15, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.9], [0.75, 0.9], [1, 0.2]),
      alphaOver: flat ? undefined : fall(0.56),
      color: ['core', 'accent'],
      glow: flat ? 0 : 0.9,
    });
  }

  // ---- 5. Puff of coloured vapour rising from the splash ring and hanging as a low cloud for ~1 s
  if (fx.p.vapour >= 1) {
    const bodyCount = fx.p.vapour * 0.62 * n;
    const wispCount = fx.p.vapour * 0.38 * n;
    const puffR = (0.24 + 0.11 * R) * puffScale;
    const riseSpeed = (calm ? 0.92 : 1.38) * vH;
    // Buoyant negative gravity lifts the cloud gently and makes gravity: 0 visibly flatten its rise.
    const buoyancy = -(calm ? 0.3 : 0.46) * vH;
    const cloudScale = Math.min(1.22, 0.56 + fx.p.vapour / 26);

    // On soft themes, a broad low mist veil lifts and hovers above the puddle so the cloud reads softly and clearly.
    if (soft) {
      fx.shape(glow, {
        name: 'vapour', at: 0.18, dur: 1.4,
        pos: (u) => [0, 0.16 + (0.72 * vH) * ease.outCubic(Math.min(1, u * 1.65))],
        size: [
          ramp(0.75 * R * cloudScale, 1.42 * R * cloudScale, ease.outCubic),
          ramp(0.34 * vH, 0.72 * vH * cloudScale, ease.outCubic),
        ],
        color: 'primary', color2: 'secondary',
        alpha: keys([0, 0], [0.16, 0.52], [0.74, 0.44], [1, 0]),
        glow: 0.6, p: { power: 1.55 },
      });
    }

    // Wide hanging cloud body rising organically into a low dome across the splash perimeter.
    fx.sprites({
      name: 'vapour', sprite: 'puff', at: 0.18, count: bodyCount, emit: 0.24,
      life: [1.04, 1.2], from: { shape: 'box', w: R * 1.38, h: 0.44 * R, at: [0, 0.24] },
      dir: UP, spread: 0.65, speed: [riseSpeed * 0.52, riseSpeed * 1.18],
      drag: 1.8, gravity: buoyancy,
      size: [puffR * 0.85, puffR * 1.25],
      sizeOver: flat
        ? keys([0, 0.16], [0.14, 0.96], [0.66, 1.04], [0.85, 0.88], [1, 0])
        : keys([0, 0.45], [0.2, 1.08], [0.74, 1.24], [1, 1.35]),
      rot: [0, 6.28], spin: calm ? [-0.2, 0.2] : [-0.65, 0.65],
      wobble: calm ? undefined : { amp: 0.08, freq: 1.1 },
      color: ['primary', 'secondary'],
      alpha: flat ? 1 : 0.8,
      alphaOver: flat ? undefined : keys([0, 0], [0.14, 1], [0.74, 0.88], [1, 0]),
      glow: flat ? 0 : 0.52,
    });

    // Lighter accent vapour wisps drifting along the upper crest of the low cloud.
    fx.sprites({
      name: 'vapour', sprite: 'puff', at: 0.22, count: wispCount, emit: 0.2,
      life: [1.0, 1.18], from: { shape: 'box', w: R * 1.12, h: 0.36 * R, at: [0, 0.3] },
      dir: UP, spread: 0.52, speed: [riseSpeed * 0.68, riseSpeed * 1.3],
      drag: 1.7, gravity: buoyancy * 1.1,
      size: [puffR * 0.68, puffR * 1.02],
      sizeOver: flat
        ? keys([0, 0.15], [0.16, 0.9], [0.68, 0.98], [0.86, 0.82], [1, 0])
        : keys([0, 0.4], [0.22, 1.02], [0.74, 1.18], [1, 1.28]),
      rot: [0, 6.28], spin: calm ? [-0.2, 0.2] : [-0.5, 0.5],
      wobble: calm ? undefined : { amp: 0.06, freq: 1.35 },
      color: ['core', 'accent'],
      alpha: flat ? 1 : 0.68,
      alphaOver: flat ? undefined : fade(0.16, 0.28),
      glow: flat ? 0 : 0.68,
    });
  }

  // ---- 6. Hollow bubbles swelling and popping across the floor puddle
  if (fx.p.bubbles >= 1) {
    const bubbleWindow = Math.max(0.18, puddleDur * 0.64);
    fx.sprites({
      name: 'bubbles', sprite: 'ring', at: 0.2, count: fx.p.bubbles * n, emit: bubbleWindow,
      life: [0.24, 0.4], from: { shape: 'disc', r: R * 0.74, at: [0, -0.05] },
      dir: UP, spread: 0.45, speed: [0.15, 0.35], drag: 1.1, gravity: -0.65,
      size: [0.1, 0.175],
      sizeOver: keys([0, 0.25], [0.72, 1.0], [0.9, 1.2], [1, 0]),
      alphaOver: flat ? undefined : keys([0, 0.45], [0.18, 1], [0.86, 0.95], [1, 0]),
      color: ['core', 'accent'],
      glow: flat ? 0 : 0.85,
    });

    // Crisp pop glints snapping outward as bubbles burst on the puddle surface.
    fx.sprites({
      name: 'bubbles', sprite: 'mote', at: 0.34, count: Math.max(2, fx.p.bubbles * 0.6) * n, emit: bubbleWindow,
      life: [0.16, 0.26], from: { shape: 'disc', r: R * 0.7, at: [0, 0.03] },
      dir: UP, spread: 1.1, speed: [0.55, 1.2], drag: 2.2, gravity: 3.0,
      size: [0.055, 0.09],
      sizeOver: keys([0, 0.75], [0.28, 1], [1, 0]),
      alphaOver: flat ? undefined : fall(0.38),
      color: ['core', 'accent'],
      glow: flat ? 0 : 0.95,
    });
  }

  // ---- 7. Ground light, feel and sounds
  fx.light({
    name: 'light', dur: Math.min(1.15, puddleDur * 0.95), pos: [0, 0.25], color: 'primary',
    intensity: keys([0, calm ? 0.6 : 1.5], [0.15, 0.95], [0.7, 0.45], [1, 0]),
    radius: R * 3.2,
  });
  fx.feel(calm ? { hitstop: 25 } : { shake: 0.14, hitstop: 25, zoom: 0.015 });
  fx.sound('hit', { volume: 0.75, pitch: 1.6 });
  fx.sound('whoosh', { at: 0.03, volume: 0.52, pitch: 1.35 });
  if (fx.p.bubbles >= 1) {
    fx.sound('pop', { at: 0.4, volume: 0.34, pitch: 1.25 });
    fx.sound('pop', { at: 0.76, volume: 0.26, pitch: 1.55 });
  }
}

export default defineEffect({
  id: 'liquid.potion-flask',
  title: 'Potion shatter',
  category: 'liquid',
  kind: 'liquid',
  objects: [],
  use: 'A thrown potion bottle shatters on the floor, splashing coloured liquid into a bubbling puddle that releases a low hanging cloud of vapour. Play it where the flask breaks.',
  find: {
    en: ['potion shatter', 'potion flask', 'splash potion', 'bottle break', 'alchemist flask', 'vial shatter', 'liquid splash', 'elixir'],
    zh: ['药水瓶破碎', '投掷药水', '药水溅射', '玻璃瓶碎裂', '炼金药瓶', '毒瓶'],
  },
  events: ['break.glass', 'water.splash'],
  timing: 'once',
  duration: DURATION,
  extent: 2.2,
  center: [0, 0.4],
  // At radius 2.4, vapourHeight 1.8 and splashSpeed 1.65 together, the crown, puddle, vapour and shards fit inside 4.8.
  extentMax: 4.8,
  elemental: true,
  params: {
    radius: { default: 1.2, min: 0.6, max: 2.4, about: 'Radius of the liquid splash ring and floor puddle in units; 1.2 is a thrown flask splash.' },
    vapour: { default: 16, min: 0, max: 36, about: 'Number of vapour puffs rising into the low cloud above the puddle; 0 for none.' },
    vapourHeight: { default: 1.0, min: 0.45, max: 1.8, about: 'How high the hanging vapour cloud rises above the puddle, in units.' },
    glass: { default: 14, min: 0, max: 32, about: 'Number of angular glass shards bursting from the shattered bottle; 0 for none.' },
    droplets: { default: 16, min: 0, max: 36, about: 'Number of liquid droplets splashed outward on impact; 0 for none.' },
    bubbles: { default: 9, min: 0, max: 22, about: 'Number of bubbles swelling and popping in the floor puddle; 0 for none.' },
    puddleTime: { default: 1.32, min: 0.55, max: 1.52, about: 'Seconds the floor puddle remains before shrinking away.' },
    splashSpeed: { default: 1.0, min: 0.55, max: 1.65, about: 'How fast and far the glass shards and liquid droplets burst outward.' },
  },
  variants: {
    health: {
      about: 'A ruby healing flask: vibrant crimson splash with buoyant pink-red vapour and lively popping bubbles.',
      colors: ['#ff3666', '#9e0b36', '#ffc2d4'],
      params: { bubbles: 16, vapour: 20, vapourHeight: 1.35 },
    },
    poison: {
      about: 'A toxic venom flask: wide acid-green puddle with a thick, heavy low cloud of slow-moving vapour.',
      colors: ['#7dff24', '#237510', '#e6ff7d'],
      speed: 0.82,
      params: { radius: 1.65, vapour: 32, vapourHeight: 0.82, bubbles: 15, puddleTime: 1.5 },
    },
    frost: {
      about: 'A chilling frost vial: icy cyan shatter with extra glass shards, brisk droplets and low crisp mist, with no bubbles.',
      colors: ['#5ce6ff', '#1663c7', '#e6fbff'],
      params: { glass: 28, droplets: 26, vapour: 12, vapourHeight: 0.65, splashSpeed: 1.35 },
      parts: { bubbles: { off: true } },
    },
    mini: {
      about: 'A small throwing vial: compact splash and quick puff of vapour for a light alchemical dart.',
      scale: 0.65,
      speed: 1.22,
      params: { radius: 0.8, glass: 8, droplets: 8, vapour: 8, bubbles: 4 },
    },
    alchemist: {
      about: 'A volatile elixir bomb: oversized violet-and-gold splash with towering vapour, boiling bubbles and heavier impact.',
      colors: ['#b84dff', '#4b1799', '#ffe066'],
      params: { radius: 1.95, vapour: 28, vapourHeight: 1.5, glass: 24, droplets: 26, bubbles: 18, splashSpeed: 1.28 },
      shake: 1.8,
    },
    colouredVapour: {
      about: 'Violet vapour with pink wisps rises from a rippling pool of blue water.',
      colors: ['#239ecb', '#104780', '#94edff'],
      speed: 0.55,
      shake: 0,
      glow: 0.5,
      params: { radius: 1.36, puddleTime: 1.52, vapour: 31, vapourHeight: 1.75, glass: 0, droplets: 0, bubbles: 4 },
      parts: {
        flash: { off: true }, splash: { off: true }, light: { off: true },
        vapour: { size: 1.16, colors: ['#b046ff', '#7826ce', '#ff5a91'] },
      },
    },
    steamingYardPuddle: {
      about: 'Pale steam rises from a broad rain puddle as silver light catches the ripples.',
      colors: ['#81b5cb', '#355669', '#fff5ce'],
      speed: 0.48,
      shake: 0,
      glow: 0.46,
      params: { radius: 1.48, puddleTime: 1.52, vapour: 14, vapourHeight: 1.38, glass: 0, droplets: 0, bubbles: 0 },
      parts: {
        flash: { off: true }, splash: { off: true }, light: { off: true },
        vapour: { size: 1.14, colors: ['#a1b6c1', '#809eae', '#e9f4ff'] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
