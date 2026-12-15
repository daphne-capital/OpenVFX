import { clamp01, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { poisonDroplet } from '../../shapes/poison-icon.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'height' | 'bubbleRate' | 'bob' | 'squash' | 'bigBubble' | 'popRings' | 'face';

// Two seconds: exact whole frames in stepped themes (30 at 15 fps, 24 at 12 fps), 2 one-second squashes and 6 pops at 0.333 s.
const PERIOD = 2;
// Quick bouncy pop-in before handing off cleanly to the standing loop.
const OPEN = 0.22;
// On stop, the droplet swells briefly and bursts into a cluster of bubbles.
const RELEASE = 0.42;
// Quad headroom for soft rings so halos never clip the quad edge.
const ROOM = 1.3;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Squash curve repeated once every 1.0 s (twice per 2 s period): compresses down, then rebounds stretched as the big bubble leaves. */
function squashPulse(amp: number): (u: number) => number {
  return (u) => {
    const t = ((u * 2) + 0.12) % 1;
    if (t < 0.18) return amp * ease.inOut(t / 0.18);
    if (t < 0.36) return amp * (1 - 1.45 * ease.out((t - 0.18) / 0.18));
    if (t < 0.56) return -amp * 0.45 * (1 - ease.out((t - 0.36) / 0.2));
    return 0;
  };
}

/** Droplet close on stop: swells slightly over 0..0.16, then snaps to 0 by e = 0.21 right as it bursts into bubbles. */
const burstOut = (e: number): number => {
  if (e < 0.16) return 1 + 0.18 * ease.out(e / 0.16);
  if (e < 0.22) return 1.18 * (1 - (e - 0.16) / 0.06);
  return 0;
};

/** Both versions share one builder; `calm` is reduced motion: still hover, no squash snap, gentle slow bubbles. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size;
  const H = fx.p.height;
  const bobAmp = calm ? 0 : fx.p.bob;
  const sqAmp = calm ? 0 : fx.p.squash;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const pixelTheme = fx.look.theme.pixel > 0;

  // Keep glossy sheen distinct from primary on both dark and light backdrops.
  const sheenRole: Role = Math.abs(lum(fx.look.rgb.core) - lum(fx.look.rgb.primary)) > 0.08 ? 'core' : 'accent';
  const quad = (S / 0.72) * k;
  const tipY = H + S * 0.85 * k;
  const bobOffset = (u: number): number => bobAmp * Math.sin(u * TAU);
  const dropPos = (u: number): [number, number] => [0, H + bobOffset(u)];
  const sqCurve = squashPulse(sqAmp);

  // ---- 1. Soft pulsing aura glow behind the droplet (soft themes only).
  if (soft) {
    fx.shape(glow, {
      name: 'glow', pos: dropPos, size: quad * 1.15, color: 'primary', color2: 'secondary', glow: 0.8,
      alpha: (u) => 0.26 + 0.12 * pulse(2)(u), p: { power: 1.8 },
      close: { size: burstOut, alpha: keys([0, 1], [0.25, 0]) },
    });
  }

  // ---- 2. The poison droplet sign: pops in cleanly, bobs gently and squashes every 1 s, bursts on stop.
  // Glossy highlight & upper catch-light rim use 'accent' so a game's 3-colour palette visibly lights the icon.
  const openSize = (u: number): number => quad * (0.18 + 0.82 * (calm ? ease.outCubic(u) : ease.outBack(u)));
  fx.shape(poisonDroplet, {
    name: 'droplet', loop: false, dur: OPEN, pos: [0, H], size: openSize,
    color: 'primary', color2: 'accent', color3: 'secondary', glow: flat ? 0 : 0.22,
    p: { squash: 0, face: fx.p.face, solid: flat ? 1 : 0 }, close: { size: burstOut },
  });
  fx.shape(poisonDroplet, {
    name: 'droplet', at: OPEN, pos: dropPos, size: quad,
    color: 'primary', color2: 'accent', color3: 'secondary', glow: flat ? 0 : 0.22,
    p: { squash: sqCurve, face: fx.p.face, solid: flat ? 1 : 0 }, close: { size: burstOut },
  });

  // ---- 3. Tiny bubbles rising continuously from the droplet top under real buoyant negative gravity.
  // On flat themes keep alphaOver at 1 and glow at 0 so bubbles stay opaque and pop purely by size.
  if (fx.p.bubbleRate > 0) {
    fx.sprites({
      name: 'bubbles', at: OPEN, sprite: 'mote', rate: fx.p.bubbleRate * n, life: [0.4, 0.5],
      from: { shape: 'box', w: S * 0.55, h: S * 0.2, at: [0, tipY - S * 0.1] },
      dir: Math.PI / 2, spread: 0.55, speed: [0.22, 0.48], gravity: -2.4, drag: 1.2,
      wobble: { amp: 0.045, freq: 3.2 },
      size: [0.055 * Math.sqrt(S / 0.65), 0.095 * Math.sqrt(S / 0.65)],
      sizeOver: keys([0, 0.3], [0.2, 1], [0.82, 1.08], [1, 0]),
      alphaOver: flat ? 1 : fade(0.08, 0.18), color: ['accent', 'primary', sheenRole], glow: flat ? 0 : 0.75,
      close: { size: keys([0, 1], [0.28, 0]) },
    });
  }

  // ---- 4. Slightly bigger bubble released every 1.0 s right when the droplet unsquashes (twice per 2 s period).
  if (fx.p.bigBubble > 0.05) {
    const bigS = 0.175 * fx.p.bigBubble * Math.sqrt(S / 0.65);
    fx.sprites({
      name: 'bigBubble', at: OPEN + 0.12, dur: 1, loop: true, sprite: flat ? 'mote' : 'ring', count: 1,
      life: 0.66, from: { shape: 'point', at: [0, tipY] },
      dir: Math.PI / 2, spread: 0.32, speed: [0.35, 0.55], gravity: -2.1, drag: 1.4,
      wobble: { amp: 0.06, freq: 2.2 },
      size: bigS, sizeOver: keys([0, 0.35], [0.18, 1], [0.82, 1.18], [1, 0]),
      alphaOver: flat ? 1 : fade(0.06, 0.14), color: ['accent', 'accent'], glow: flat ? 0 : 1,
      close: { size: keys([0, 1], [0.22, 0]) },
    });
  }

  // ---- 5. Little pop rings opening where tiny rising bubbles burst, one every 0.333 s (3 staggered in a 1 s sub-loop).
  if (fx.p.popRings > 0.05 && fx.p.bubbleRate > 0) {
    const popQuad = 0.28 * fx.p.popRings * Math.sqrt(S / 0.65) * ROOM * k;
    for (let i = 0; i < 3; i += 1) {
      const ph = i / 3;
      const xOff = fx.rand.range(-0.46, 0.46) * S;
      const yOff = tipY + fx.rand.range(0.24, 0.72) * S;
      const local = (u: number): number => (u + ph) % 1;
      // Each ring pops crisply over [0, 0.28] of the 1 s sub-loop (0.28 s pop, one starting every 0.333 s).
      const popT = (u: number): number => clamp01(local(u) / 0.28);
      const popActive = (u: number): boolean => local(u) < 0.28;
      const popRad = (u: number): number => (0.26 + 0.68 * ease.outCubic(popT(u))) / ROOM;
      const popW = (u: number): number => {
        if (!popActive(u)) return 0;
        const w = (pixelTheme ? 0.26 : flat ? 0.2 * chunk : 0.22) / ROOM;
        return w * (1 - ease.out(popT(u)));
      };
      const closePop = { size: keys([0, 1], [0.2, 0]) };

      if (flat) {
        fx.shape(solidRing, {
          name: 'popRings', at: OPEN, dur: 1, loop: true, pos: [xOff, yOff], size: popQuad,
          color: 'accent', color2: sheenRole, glow: 0,
          p: { radius: popRad, width: popW }, close: closePop,
        });
      } else {
        fx.shape(ring, {
          name: 'popRings', at: OPEN, dur: 1, loop: true, pos: [xOff, yOff], size: popQuad,
          color: 'accent', color2: sheenRole, glow: 0.9,
          alpha: (u) => (popActive(u) ? 0.9 * (1 - ease.in(popT(u))) : 0),
          p: { radius: popRad, width: popW, bloom: 0.75 }, close: closePop,
        });
      }
    }
  }

  // ---- 6. Stop burst: the droplet pops cleanly into a lively cluster of rising bubbles and a crisp pop ring.
  const popAt = RELEASE * 0.2;
  const burstRingSize = quad * 1.15 * ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'burst', when: 'stop', at: popAt, dur: RELEASE * 0.48, pos: [0, H], size: burstRingSize,
      color: 'accent', color2: 'primary', glow: 0,
      p: { radius: ramp(0.32 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp((pixelTheme ? 0.2 : 0.16) / ROOM, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'burst', when: 'stop', at: popAt, dur: RELEASE * 0.48, pos: [0, H], size: burstRingSize,
      color: 'accent', color2: 'primary', glow: 0.9, alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.28 / ROOM, 0.94 / ROOM, ease.outCubic), width: ramp(0.15 / ROOM, 0.02 / ROOM, ease.out) },
    });
  }
  fx.sprites({
    name: 'burst', when: 'stop', at: popAt, sprite: 'mote', count: Math.round(9 * k), emit: 0.02,
    life: [0.14, 0.22], from: { shape: 'disc', r: S * 0.38, at: [0, H] },
    speed: calm ? [0.6, 1.4] : [1.4, 3.0], drag: 3.6, gravity: -2.2,
    size: [0.068 * Math.sqrt(S / 0.65), 0.125 * Math.sqrt(S / 0.65)],
    sizeOver: keys([0, 0.6], [0.25, 1], [0.7, 0.85], [1, 0]), alphaOver: flat ? 1 : fade(0.05, 0.18),
    color: ['accent', 'primary', 'secondary'], glow: flat ? 0 : 0.85,
  });

  // ---- 7. Subtle overhead light pulsing with the droplet.
  fx.light({
    name: 'light', pos: [0, H], color: 'primary',
    intensity: (u) => 0.45 + 0.18 * pulse(2)(u), radius: S * 3.5 + 0.6,
    close: { alpha: keys([0, 1], [0.28, 1.2], [0.65, 0]) },
  });

  // ---- Sound & gentle feel.
  fx.sound('pop', { pitch: 0.92, volume: 0.62 });
  fx.sound('pop', { when: 'stop', at: popAt, pitch: 1.28, volume: 0.68 });
  if (!calm) {
    fx.feel({ zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'status.poison-icon',
  title: 'Poison icon',
  category: 'status',
  use: 'A small bubbling poison droplet sign hovers over a poisoned character: place it at the character and stop it when cured.',
  find: {
    en: ['poison icon', 'poisoned sign', 'toxic icon', 'status poison', 'overhead debuff', 'venom icon', 'skull droplet', 'poison indicator'],
    zh: ['中毒图标', '毒图标', '中毒标记', '头顶中毒', '状态图标'],
  },
  events: ['debuff.poison'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.14,
  extent: 1.35,
  center: [0, 1.4],
  // At height 2.4, size 1.25, bob 0.32, bigBubble 2, popRings 2: rising bubbles reach ~5.35 (3.95 above center 1.4).
  extentMax: 4.2,
  elemental: true,
  params: {
    size: { default: 0.65, min: 0.35, max: 1.25, about: 'Half-height of the poison droplet icon in units; 0.65 reads cleanly at 96 pixels.' },
    height: { default: 1.1, min: 0, max: 2.4, about: 'Height in units where the icon hovers above the effect origin.' },
    bubbleRate: { default: 3, min: 0, max: 9, about: 'Tiny bubbles rising from the droplet top per second; 3 matches one pop every 0.33 s, 0 for none.' },
    bob: { default: 0.1, min: 0, max: 0.32, about: 'How far up and down the droplet bobs gently in units; 0 holds it still.' },
    squash: { default: 0.22, min: 0, max: 0.42, about: 'How deeply the droplet squashes each second before letting go a bigger bubble.' },
    bigBubble: { default: 1, min: 0, max: 2.0, about: 'Size of the larger bubble released every second; 0 leaves it out.' },
    popRings: { default: 1, min: 0, max: 2.0, about: 'Size of the little pop rings where rising bubbles burst; 0 for none.' },
    face: { default: 1, min: 0, max: 1.4, about: 'Size of the skull-like eyes and grin cut into the droplet; 0 is a plain droplet.' },
  },
  variants: {
    venom: {
      about: 'Classic bright toxic green poison sign with extra rising bubbles and a bold large bubble every second.',
      colors: ['#7dff3a', '#1f7a1c', '#eaff99'],
      params: { bubbleRate: 6, bigBubble: 1.35 },
    },
    plague: {
      about: 'A heavy violet blight sign: oversized purple droplet with a bold menacing skull face and deep squash.',
      colors: ['#b84dff', '#441278', '#f0ccff'], speed: 0.78,
      params: { size: 0.85, face: 1.3, squash: 0.32 },
    },
    acid: {
      about: 'A sizzling yellow-green acid icon: fast vigorous bubbling with wide popping rings.',
      colors: ['#e8ff2e', '#6f8f00', '#ffffc7'], speed: 1.25,
      params: { bubbleRate: 8, popRings: 1.7 },
    },
    mini: {
      about: 'A compact overhead debuff pip for crowded battles: smaller, lower, quieter and without background glow.',
      volume: 0.5,
      params: { size: 0.42, height: 0.75, bubbleRate: 2, bigBubble: 0.7 },
      parts: { glow: { off: true } },
    },
    subtle: {
      about: 'A plain faceless toxin droplet bobbing gently in emerald green with no popping rings.',
      colors: ['#4fd98c', '#186342', '#d4ffea'],
      params: { face: 0, popRings: 0, squash: 0.1, bubbleRate: 2 },
      parts: { popRings: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
