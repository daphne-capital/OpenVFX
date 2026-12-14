import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { igniteFlames } from '../../shapes/ignite.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'size' | 'flareHeight' | 'tongues' | 'ringRadius' | 'wrapTurns' | 'embers' | 'sparks' | 'flicker';

const UP = Math.PI / 2;

/** Both normal and reduced-motion versions share one builder so they stay in sync. */
function ignite(fx: Fx<Param>, calm: boolean): void {
  const S = fx.p.size;
  const F = fx.p.flareHeight;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const g = flat ? 0 : 1;
  const baseY = -0.58 * S;

  // 1. Quick ignition flash at the base: a brief starburst pop and (on soft themes) a hot bloom.
  if (!calm) {
    if (soft) {
      fx.shape(glow, {
        name: 'flash', dur: 0.16, pos: [0, baseY * 0.35], size: ramp(0.76 * S * k, 1.35 * S * k, ease.outExpo),
        color: 'accent', color2: 'core', alpha: keys([0, 0.92], [0.25, 0.85], [1, 0]), glow: 1, p: { power: 1.7 },
      });
    }
    fx.shape(burst, {
      name: 'flash', dur: 0.13, pos: [0, baseY * 0.4], rot: fx.rand.angle(),
      size: flat ? keys([0, 0.3 * S * k], [0.26, 0.98 * S * k], [0.74, 0.54 * S * k], [1, 0]) : ramp(0.36 * S * k, 1.08 * S * k, ease.outExpo),
      color: 'accent', color2: 'core', alpha: flat ? 1 : fall(0.25, ease.out), glow: flat ? 0 : 0.95,
      p: { spikes: 7, sharp: 1.7, inner: 0.24, jitter: 0.45 },
    });
  } else if (soft) {
    fx.shape(glow, {
      name: 'flash', dur: 0.18, pos: [0, baseY * 0.35], size: 0.92 * S * k,
      color: 'accent', color2: 'core', alpha: keys([0, 0], [0.3, 0.45], [1, 0]), glow: 1, p: { power: 2 },
    });
  }

  // 2. Ring of hot air popping outward around the base on the ground plane.
  const ringR = fx.p.ringRadius * S;
  if (ringR > 0.05) {
    const ringDur = calm ? 0.38 : 0.3;
    if (flat) {
      fx.shape(solidRing, {
        name: 'heatRing', space: 'ground', at: 0.02, dur: ringDur, pos: [0, baseY * 0.65],
        size: ringR, color: 'accent', color2: 'core', alpha: 1, glow: 0,
        p: { radius: ramp(0.16, 0.94, ease.outCubic), width: ramp(0.2, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'heatRing', space: 'ground', at: 0.02, dur: ringDur, pos: [0, baseY * 0.65],
        size: ringR, color: 'accent', color2: 'core', alpha: fall(0.2, ease.out), glow: 0.92,
        p: { radius: ramp(0.16, 0.94, ease.outCubic), width: ramp(0.18, 0.03, ease.out), bloom: 0.9 },
      });
    }
  }

  // 3. Sweeping flame envelope: rises fast from the bottom in ~0.2 s, wraps a body-sized area and flares
  //    tall, then settles into small low dancing flames that shrink cleanly to zero by 0.78 s.
  const flameHalfW = 1.24 * S;
  const flameHalfH = 1.48 * S * F;
  const flameCenterY = baseY + flameHalfH * 0.88;
  const flameRise = calm
    ? keys([0, 0.08], [0.26, 0.88], [0.46, 0.76], [0.72, 0.36], [0.95, 0.05], [1, 0])
    : keys([0, 0.08], [0.22, 1.0], [0.34, 0.94], [0.56, 0.48], [0.78, 0.28], [0.96, 0.05], [1, 0]);
  const flameWidth = keys([0, 0.62], [0.18, 0.94], [0.38, 0.84], [0.72, 0.72], [1, 0.42]);
  const flameSettle = keys([0, 0], [0.38, 0.1], [0.66, 0.86], [1, 1]);

  fx.shape(igniteFlames, {
    name: 'flames', dur: 0.78, pos: [0, flameCenterY], size: [flameHalfW, flameHalfH],
    color: 'primary', color2: 'secondary', color3: 'core', alpha: 1, glow: flat ? 0 : 0.96,
    p: {
      rise: flameRise,
      width: flameWidth,
      tongues: Math.round(fx.p.tongues),
      flicker: calm ? fx.p.flicker * 0.3 : fx.p.flicker,
      settle: flameSettle,
      flow: calm ? 0.18 : 1.0,
      bloom: soft ? 1 : 0,
    },
  });

  // 4. Sweeping wrap ribbons: two staggered flame whips chasing upward around the body during the 0.2 s
  //    catch and flare-up, closing by width and tail rather than alpha so flat themes stay crisp.
  const turns = fx.p.wrapTurns;
  if (turns > 0.05) {
    const startPhase = -Math.PI * 0.8 + (fx.rand.next() - 0.5) * 0.7;
    const wrapH = 2.05 * S * F;
    const ribbonCount = calm ? 1 : 2;
    for (let i = 0; i < ribbonCount; i += 1) {
      const phase = startPhase + i * 2.1;
      const effTurns = calm ? turns * 0.3 : turns;
      const yLift = i * 0.28 * S * F;
      fx.ribbon({
        name: 'wrap', at: 0.015 + i * 0.085, dur: calm ? 0.38 : 0.3,
        path: (s, u) => {
          const rise = ease.out(s);
          const ang = phase + s * effTurns * TAU * 0.58 + (calm ? 0 : u * 1.1);
          const rad = S * (0.86 - 0.52 * s * s);
          return [Math.cos(ang) * rad, baseY + yLift + rise * (wrapH - yLift * 0.6)];
        },
        head: ramp(0, 1, ease.outCubic),
        tail: keys([0, 0], [0.32, 0], [1, 1]),
        width: keys([0, 0.14 * S], [0.32, 0.24 * S], [0.82, 0.07 * S], [1, 0]),
        taper: (s) => Math.sin(s * Math.PI) * 0.85 + 0.15,
        color: i === 0 ? ['core', 'accent', 'accent', 'primary'] : ['accent', 'accent', 'primary', 'secondary'],
        alpha: 1, glow: flat ? 0 : 0.95, segments: 24,
      });
    }
  }

  // 5. Fast ignition sparks snapping outward from the base and arcing down under real gravity.
  if (fx.p.sparks >= 1) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.01, count: fx.p.sparks * n, emit: calm ? 0.1 : 0.05,
      life: [0.24, 0.42], from: { shape: 'ring', r: 0.5 * S, at: [0, baseY * 0.4] },
      speed: calm ? [1.6 * S, 3.0 * S] : [3.2 * S, 6.2 * S], drag: 3.8, gravity: (calm ? 2.0 : 4.2) * S,
      size: [0.065 * Math.sqrt(S), 0.105 * Math.sqrt(S)], aspect: [2.4, 4.2],
      sizeOver: flat ? keys([0, 0.85], [0.15, 1], [0.68, 0.68], [1, 0]) : fall(0.32),
      alphaOver: flat ? undefined : fall(0.45),
      color: ['accent', 'accent', 'core'], glow: g,
    });
  }

  // 6. Embers bursting out wide around the wrapped body and rising on real buoyant (negative) gravity.
  if (fx.p.embers >= 1) {
    fx.sprites({
      name: 'embers', sprite: 'mote', at: 0.04, count: fx.p.embers * n, emit: 0.16,
      life: [0.35, 0.56], from: { shape: 'ring', r: 0.68 * S, at: [0, 0.1 * S] },
      speed: calm ? [0.9 * F, 1.8 * F] : [1.8 * F, 3.4 * F],
      gravity: -(calm ? 1.8 : 3.6) * F, drag: 2.1,
      size: [0.06 * Math.sqrt(S), 0.105 * Math.sqrt(S)],
      sizeOver: keys([0, 0.55], [0.15, 1], [0.7, 0.78], [1, 0]),
      alphaOver: flat ? undefined : fade(0.06, 0.35),
      wobble: calm ? undefined : { amp: 0.12 * fx.p.flicker, freq: 3.2 },
      color: ['accent', 'accent', 'primary', 'secondary'], glow: g,
    });
  }

  // 7. Rising flame wisps curling off the top of the settling flare.
  fx.sprites({
    name: 'wisps', sprite: 'puff', at: 0.16, count: Math.max(4, Math.round(fx.p.tongues * 1.4)) * n, emit: 0.18,
    life: [0.28, 0.42], from: { shape: 'box', w: 0.82 * S, h: 0.55 * S, at: [0, 0.48 * S * F] },
    dir: UP, spread: 0.95, speed: [0.8 * F, 1.6 * F], gravity: -2.0 * F, drag: 1.6,
    size: [0.12 * S, 0.21 * S],
    sizeOver: keys([0, 0.5], [0.22, 1], [0.7, 0.6], [1, 0]),
    rot: [0, TAU], spin: calm ? 0 : [-1.8, 1.8],
    alphaOver: flat ? undefined : fade(0.12, 0.45),
    color: ['primary', 'secondary', 'secondary'], glow: flat ? 0 : 0.65,
  });

  // 8. Dynamic warm light pulsing with the catch and settling down.
  fx.light({
    name: 'light', dur: 0.78, pos: [0, 0.22 * S], color: 'primary',
    intensity: calm
      ? keys([0, 0], [0.25, 1.4], [0.6, 0.6], [1, 0])
      : keys([0, 1.8], [0.2, 2.6], [0.45, 1.1], [0.85, 0.35], [1, 0]),
    radius: 4.2 * S,
  });

  if (!calm) {
    fx.feel({ shake: 0.18, zoom: 0.025 });
  }
  fx.sound('whoosh', { pitch: 0.95, volume: 0.85 });
  fx.sound('pop', { at: 0.02, pitch: 1.15, volume: 0.6 });
}

export default defineEffect({
  id: 'fire.ignite',
  title: 'Ignite',
  category: 'fire',
  use: 'Something catches fire: flames sweep up around the origin, flare tall with a hot ring and embers, then settle away. Play at the target centre.',
  find: {
    en: ['ignite', 'catch fire', 'flare up', 'fire burst', 'combustion', 'burn start', 'kindle', 'light up', 'fire wrap'],
    zh: ['点燃', '起火', '引燃', '火焰升腾', '燃烧开始', '着火', '火舌'],
  },
  events: [],
  timing: 'once',
  duration: 0.85,
  extent: 2.25,
  center: [0, 0.45],
  extentMax: 5.1,
  elemental: true,
  params: {
    size: { default: 1, min: 0.6, max: 1.5, about: 'Width and overall scale of the catching flames in units; 1 wraps a body-sized target.' },
    flareHeight: { default: 1, min: 0.6, max: 1.6, about: 'How tall the flames flare up at their peak, as a share of the usual height.' },
    tongues: { default: 5, min: 3, max: 7, about: 'Number of flame tongues licking upward around the target; rounded to a whole number.' },
    ringRadius: { default: 1.25, min: 0, max: 1.85, about: 'Radius of the hot-air ring popping outward along the floor at size 1; 0 for none.' },
    wrapTurns: { default: 1, min: 0, max: 2, about: 'How tightly the sweeping flame ribbons coil up around the target; 0 for none.' },
    embers: { default: 16, min: 0, max: 38, about: 'Number of buoyant embers bursting out and rising from the flare; 0 for none.' },
    sparks: { default: 14, min: 0, max: 32, about: 'Number of fast sparks snapping outward from the base on ignition; 0 for none.' },
    flicker: { default: 1, min: 0.35, max: 1.8, about: 'How lively and ragged the licking flame tongues whip as they rise.' },
  },
  variants: {
    wildfire: {
      about: 'A fierce wildfire catch: tall seven-tongued flames, a broad ground ring and a dense shower of embers.',
      colors: ['#ff7b1a', '#d92100', '#ffe347'],
      params: { size: 1.4, flareHeight: 1.5, tongues: 7, ringRadius: 1.75, embers: 34, sparks: 26 },
    },
    blueFlame: {
      about: 'A hot blue gas ignition: sleek three-tongued cobalt and cyan flames with tight spirals and crisp sparks.',
      colors: ['#38b6ff', '#1c44ff', '#d6f8ff'],
      params: { flareHeight: 1.35, tongues: 3, flicker: 0.55, wrapTurns: 1.6, sparks: 24, embers: 10 },
    },
    soulfire: {
      about: 'An eerie emerald ignition: slow spectral green flames licking up with drifting embers and no ring or sparks.',
      colors: ['#3dff9c', '#0b8a6a', '#d4ff6b'],
      speed: 0.72,
      params: { ringRadius: 0, flicker: 1.45, embers: 24 },
      parts: { sparks: { off: true } },
    },
    tinder: {
      about: 'A small tinder catch for torches or crates: compact low flames and a light pop of embers with no wrap ribbons.',
      params: { size: 0.65, flareHeight: 0.7, tongues: 4, ringRadius: 0.9, embers: 10, sparks: 8, wrapTurns: 0 },
    },
    arcaneBurst: {
      about: 'A violet arcane flare: double-coiling magenta flame ribbons, wild crackling tongues and a wide shock ring.',
      colors: ['#e04dff', '#6c1fff', '#6bf7ff'],
      params: { wrapTurns: 2, flicker: 1.65, tongues: 6, ringRadius: 1.75, sparks: 24 },
    },
  },
  build(fx) {
    ignite(fx, false);
  },
  reduced(fx) {
    ignite(fx, true);
  },
});
