import { clamp01, defineEffect, ease, fade, keys, lerp, pulse } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { stickyPuddle } from '../../shapes/slowed.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'puddleSize' | 'drips' | 'dripHeight' | 'dripThickness' | 'rings' | 'ooze' | 'bubbles' | 'droplets';

// Three seconds: half-speed lazy rhythm, and a whole number of drawings in both stepped themes (45 at 15 fps, 36 at 12 fps).
const PERIOD = 3;
// Seconds the sticky puddle takes to spread lazily under the feet before handing off to the standing loop.
const OPEN = 0.55;
// Seconds the ending takes after stop(): the puddle retracts and the drips let go.
const RELEASE = 0.65;
// Base puddle radius inside its quad, leaving comfortable margin for asymmetric metaball lobes and outer halo.
const DISC = 0.6;
// Extra quad headroom for sinking ankle rings so soft glows never clip the quad edge.
const ROOM = 1.25;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/**
 * The puddle's close over the release (0 at stop, 1 at the end): it clings briefly, then retracts smoothly to exact 0
 * by e = 0.78, well before the release ends so no last-frame speck lingers in pixel or toon.
 */
function closePuddle(e: number): number {
  if (e < 0.12) return 1 + 0.03 * ease.out(e / 0.12);
  if (e >= 0.78) return 0;
  const x = clamp01((e - 0.12) / 0.66);
  return 1.03 * (1 - ease.in(x));
}

/**
 * Width profile along a hanging goo drip (s = 0 at body anchor, s = 1 at heavy hanging tip):
 * broad sticky anchor at the top (never a sharp flame point), stretched viscous waist in the middle,
 * swelling into a fat heavy rounded glob near the bottom.
 */
function dripTaper(s: number): number {
  const u = clamp01(s);
  const topCap = Math.pow(clamp01(u / 0.12), 0.45);
  const botCap = Math.pow(clamp01((1 - u) / 0.1), 0.45);
  // Broad root (~0.95) -> pinched sticky waist (~0.42 around s=0.48) -> heavy hanging glob (~1.35 around s=0.86).
  const root = 0.55 * Math.exp(-(((u - 0.1) / 0.18) ** 2));
  const waist = 0.42;
  const glob = 0.98 * Math.exp(-(((u - 0.86) / 0.16) ** 2));
  return topCap * botCap * (waist + root + glob);
}

/** Both versions share one builder; `calm` is the reduced-motion version: still puddle, gentle suspended drips, slow rings. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.puddleSize;
  const H = fx.p.dripHeight;
  const thick = fx.p.dripThickness;
  const ooze = fx.p.ooze;
  const dripCount = fx.p.drips > 0 ? Math.max(1, Math.round(fx.p.drips)) : 0;
  const ringCount = fx.p.rings > 0 ? Math.max(1, Math.round(fx.p.rings)) : 0;
  const k = Math.sqrt(fx.intensity);
  const quad = R / DISC;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const pixelTheme = fx.look.theme.pixel > 0;

  // Keep three distinct contrast roles on both dark and light backdrops: core is the bright wet sheen on dark
  // backgrounds and deep ink-contrast highlight on light backgrounds (or accent if core is too close to primary).
  const sheenRole: Role = fx.recoloured('puddle') ? 'accent' : Math.abs(lum(fx.look.rgb.core) - lum(fx.look.rgb.primary)) > 0.08 ? 'core' : 'accent';
  const puddlePhase = fx.rand.next();
  const puddleParams = {
    radius: DISC,
    ooze,
    creep: calm ? 0 : 1,
    rim: 0.14 * Math.sqrt(chunk),
    sheen: 1,
    phase: puddlePhase,
    solid: flat ? 1 : 0,
  };

  // ---- Ground glow (soft themes only): low heavy pool under the sticky puddle.
  if (soft) {
    fx.shape(glow, {
      name: 'glow', space: 'ground', size: R * 1.48, color: 'secondary', color2: 'primary', glow: 0.8,
      alpha: (u) => 0.24 + 0.1 * pulse(1)(u), p: { power: 1.8 },
      close: { size: closePuddle, alpha: keys([0, 1], [0.7, 0]) },
    });
  }

  // ---- Sticky floor puddle: spreads lazily on onset, oozes slowly while held, shrinks shut on stop.
  // The intro copy ends at OPEN at full size and phase U = 0, matching the standing puddle seamlessly.
  const spreadIn = (u: number): number => u >= 1 - 1e-8 ? 0 : quad * (0.14 + 0.86 * ease.outCubic(u));
  fx.shape(stickyPuddle, {
    name: 'puddle', loop: false, space: 'ground', dur: OPEN, size: spreadIn,
    color: 'primary', color2: sheenRole, color3: 'secondary', glow: 0.2,
    p: { ...puddleParams, creep: 0 }, close: { size: closePuddle },
  });
  fx.shape(stickyPuddle, {
    name: 'puddle', at: OPEN, space: 'ground', size: quad,
    color: 'primary', color2: sheenRole, color3: 'secondary', glow: 0.2,
    p: puddleParams, close: { size: closePuddle },
  });

  // ---- Lazy sticky bubbles swelling and popping on the puddle surface.
  // Start after attack (0.25s) so toon/pixel never draw a half-transparent faded bubble during the opening.
  if (fx.p.bubbles > 0) {
    fx.sprites({
      name: 'bubbles', at: 0.3, space: 'ground', sprite: 'mote', rate: fx.p.bubbles * fx.intensity, life: [1.0, 1.5],
      from: { shape: 'disc', r: R * 0.62 }, speed: 0, drag: 8,
      size: [0.08 * Math.sqrt(R), 0.145 * Math.sqrt(R)],
      sizeOver: keys([0, 0.14], [0.58, 1], [0.84, 1.14], [1, 0]),
      alphaOver: fade(0.12, 0.18), color: ['primary', 'secondary', sheenRole], glow: 0.32,
      close: { size: keys([0, 1], [0.32, 0]) },
    });
  }

  // ---- Weighted ankle rings sinking slowly toward the puddle.
  // Start at 0.3s (past the 0.2s attack window) so flat themes never draw translucent opening hairlines.
  const ringTop = Math.min(H * 0.62, 1.2);
  const ringBot = 0.05;
  const ringQuad = R * 0.78 * ROOM;
  for (let i = 0; i < ringCount; i += 1) {
    const ph = i / Math.max(ringCount, 1);
    const local = (u: number): number => (u + ph) % 1;
    // Active window [0.04, 0.92]: grows in cleanly, sinks lazily with weighted ease, thins cleanly out near the floor.
    const sinkT = (u: number): number => clamp01((local(u) - 0.04) / 0.88);
    const ringPos = (u: number): [number, number] => {
      const s = sinkT(u);
      const y = calm
        ? lerp(ringTop, ringBot, (i + 0.5) / Math.max(ringCount, 1))
        : lerp(ringTop, ringBot, ease.inOut(s));
      return [0, y];
    };
    const ringRad = (u: number): number => (calm ? 0.48 + 0.08 * i : lerp(0.45, 0.72, ease.out(sinkT(u)))) / ROOM;
    // In pixel themes keep width comfortably above 1.5 art pixels while active so the ring stays unbroken.
    const baseW = (pixelTheme ? 0.125 : flat ? 0.082 * chunk : 0.068) / ROOM;
    const ringW = (u: number): number => {
      const t = local(u);
      if (t < 0.04 || t > 0.92) return 0;
      if (calm) return baseW * (0.8 + 0.2 * pulse(1)(t));
      const env = keys([0.04, 0], [0.2, 1], [0.74, 0.92], [0.92, 0])(t);
      return flat && env < 0.32 ? 0 : baseW * env;
    };
    // Shrink cleanly away on stop without thinning into hairlines in flat themes.
    const closeRing = flat
      ? { size: keys([0, 1], [0.28, 0]) }
      : { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.38, 0]) };

    if (flat) {
      fx.shape(solidRing, {
        name: 'rings', at: 0.3, space: 'ground', pos: ringPos, size: ringQuad, color: 'accent', color2: 'primary', glow: 0,
        p: { radius: ringRad, width: ringW }, close: closeRing,
      });
    } else {
      fx.shape(ring, {
        name: 'rings', at: 0.3, space: 'ground', pos: ringPos, size: ringQuad, color: 'accent', color2: 'primary', glow: 0.55,
        alpha: (u) => {
          const t = local(u);
          if (t < 0.04 || t > 0.92) return 0;
          return calm ? 0.44 + 0.14 * pulse(1)(t) : 0.56 * keys([0.04, 0], [0.2, 1], [0.74, 0.85], [0.92, 0])(t);
        },
        p: { radius: ringRad, width: ringW, bloom: 0.65 }, close: closeRing,
      });
    }
  }

  // ---- Thick sticky drips stretching slowly from the body down to the puddle and snapping back.
  // Coloured with lighter primary/sheen in the stretched top/neck and deep heavy secondary in the hanging glob
  // (the reverse of a flame), so they unmistakably read as thick viscous goo dripping into the puddle.
  const baseRibbonW = (flat ? 0.2 * Math.sqrt(chunk) : 0.19) * thick;
  for (let i = 0; i < dripCount; i += 1) {
    const spread = dripCount === 1 ? 0 : (i / (dripCount - 1)) * 2 - 1;
    const jitterX = fx.rand.range(-0.07, 0.07);
    const xTop = (spread * 0.46 + jitterX) * Math.min(R, 1.35);
    const xBot = xTop * 1.14 + fx.rand.range(-0.06, 0.06) * R;
    const yTop = H * fx.rand.range(0.84, 1.08);
    const yBot = fx.rand.range(-0.08, 0.12) * R;
    const phase = (i / Math.max(dripCount, 1) + fx.rand.range(-0.05, 0.05) + 1) % 1;
    const swaySign = i % 2 === 0 ? 1 : -1;
    const wScale = fx.rand.range(0.86, 1.15);

    const dripCycle = (u: number): { tipY: number; width: number; sway: number } => {
      const t = (u + phase) % 1;
      if (calm) {
        const sag = 0.58 + 0.16 * pulse(1)(t);
        return { tipY: lerp(yTop, yBot, sag), width: baseRibbonW * wScale * 0.88, sway: 0.02 * swaySign };
      }
      // 0.00..0.10: thick bead swells at the body; 0.10..0.58: stretches slowly down to the puddle;
      // 0.58..0.72: clings taut to the puddle and necks thinner; 0.72..0.88: snaps back up and retracts;
      // 0.88..1.00: quiet pause (width 0) before the next lazy drip starts.
      let tipY = yTop;
      let width = 0;
      let sway = 0;
      if (t < 0.1) {
        const a = ease.out(t / 0.1);
        tipY = lerp(yTop, yTop - 0.34 * H, a);
        width = baseRibbonW * wScale * (0.35 + 0.65 * a) * a;
        sway = 0.02 * swaySign;
      } else if (t < 0.58) {
        const a = ease.inOut((t - 0.1) / 0.48);
        tipY = lerp(yTop - 0.34 * H, yBot, a);
        width = baseRibbonW * wScale * lerp(1.0, 0.84, a);
        sway = swaySign * 0.065 * Math.sin(a * Math.PI);
      } else if (t < 0.72) {
        const a = (t - 0.58) / 0.14;
        tipY = yBot;
        width = baseRibbonW * wScale * lerp(0.84, 0.56, ease.inOut(a));
        sway = swaySign * 0.025 * Math.cos(a * Math.PI);
      } else if (t < 0.88) {
        const a = ease.outCubic((t - 0.72) / 0.16);
        tipY = lerp(yBot, yTop, a);
        width = baseRibbonW * wScale * 0.56 * (1 - ease.in(a));
        sway = -swaySign * 0.055 * Math.sin(a * Math.PI);
      }
      // Keep short strands proportional to their current length so budding or retracting drips never look squashed.
      const lenFactor = clamp01(Math.abs(yTop - tipY) / Math.max(0.42 * H, 0.2));
      return { tipY, width: width * (0.35 + 0.65 * lenFactor), sway };
    };

    fx.ribbon({
      name: 'drips',
      at: 0.25,
      segments: 16,
      head: 1,
      tail: 0,
      taper: dripTaper,
      width: (u) => dripCycle(u).width,
      path: (s, u) => {
        const st = dripCycle(u);
        const sagX = lerp(xTop, xBot, ease.in(s)) + st.sway * Math.sin(s * Math.PI);
        const sagY = lerp(yTop, st.tipY, s);
        return [sagX, sagY];
      },
      color: ['secondary', 'primary', 'accent'],
      alpha: 1,
      glow: 0.28,
      // On stop, the drips let go and shrink solid to zero width by e = 0.3, then drop alpha to 0 once already gone.
      close: { size: keys([0, 1], [0.3, 0]), alpha: keys([0, 1], [0.3, 1], [0.34, 0]) },
    });
  }

  // ---- Heavy falling droplets: real gravity + high drag so they detach and fall sluggishly into the puddle.
  // Because gravity is real (not faked with dir+speed), a top-down game setting gravity: 0 leaves them floating gently.
  if (fx.p.droplets > 0) {
    const dropSize = (flat ? 0.085 : 0.075) * Math.sqrt(thick);
    fx.sprites({
      name: 'droplets', at: 0.25, sprite: 'drop', rate: fx.p.droplets * fx.intensity, life: [0.75, 1.0],
      from: { shape: 'box', w: Math.min(R * 1.1, 2.1), h: H * 0.42, at: [0, H * 0.75] },
      dir: -Math.PI / 2, spread: 0.45, speed: [0.06, 0.18], gravity: 3.4, drag: 2.6,
      rot: 'velocity', size: [dropSize * 0.8, dropSize * 1.3], aspect: [1.3, 1.75],
      sizeOver: keys([0, 0.25], [0.15, 1], [0.78, 0.95], [1, 0]),
      alphaOver: fade(0.08, 0.18), color: ['primary', 'secondary', 'secondary'], glow: 0.28,
      close: { size: keys([0, 1], [0.28, 0]) },
    });
  }

  // ---- Stop release: remaining drops let go cleanly as the sticky puddle shrinks away.
  const releaseCount = fx.p.droplets > 0 ? Math.max(1, Math.round((dripCount + fx.p.droplets * 0.5) * k)) : 0;
  fx.sprites({
    name: 'droplets', when: 'stop', sprite: 'drop', count: releaseCount, emit: 0.1, life: [0.2, 0.32],
    from: { shape: 'box', w: R * 0.85, h: H * 0.45, at: [0, H * 0.48] },
    dir: -Math.PI / 2, spread: 0.8, speed: [0.15, 0.5], gravity: 4.5, drag: 1.8,
    rot: 'velocity', size: [0.07 * Math.sqrt(thick), 0.11 * Math.sqrt(thick)], aspect: [1.25, 1.7],
    sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]), alphaOver: fade(0.05, 0),
    color: ['primary', 'secondary', 'secondary'], glow: 0.25,
  });

  // ---- Subtle floor light pulsing lazily with the puddle.
  fx.light({
    name: 'light', pos: [0, 0.12], color: 'secondary',
    intensity: (u) => 0.45 + 0.18 * pulse(1)(u), radius: R * 2.6 + 0.6,
    close: { alpha: keys([0, 1], [0.75, 0]) },
  });

  // ---- Sound & camera feel: low sluggish onset, soft sticky pop when the debuff clears.
  fx.sound('sweep', { pitch: 0.55, volume: 0.65 });
  fx.sound('pop', { when: 'stop', pitch: 0.78, volume: 0.5 });
  if (!calm) {
    fx.feel({ shake: 0.04, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'debuff.slowed',
  title: 'Slowed',
  category: 'debuff',
  use: 'A character is slowed by tar, slime, frost or heavy magic: place it at their feet and stop it when the slow wears off.',
  find: {
    en: ['slowed', 'slow debuff', 'sticky puddle', 'tar slow', 'slime snare', 'weighted', 'movement slow', 'bogged down', 'sluggish'],
    zh: ['减速', '迟缓', '粘液减速', '泥潭', '沉重', '负面状态'],
  },
  events: ['debuff.slow'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.3,
  center: [0, 0.25],
  // At puddleSize 2.2 the puddle quad reaches 3.67 units below 0 (3.92 from center [0, 0.25]).
  extentMax: 4.0,
  elemental: true,
  params: {
    puddleSize: { default: 1.15, min: 0.55, max: 2.2, about: 'Radius of the sticky puddle on the floor in units; 1.15 sits under one character.' },
    drips: { default: 5, min: 0, max: 10, about: 'Thick sticky drips stretching from the body down to the puddle; 0 leaves none. Rounded to a whole number.' },
    dripHeight: { default: 1.45, min: 0.65, max: 2.2, about: 'Height in units above the feet where the sticky drips hang from the body.' },
    dripThickness: { default: 1, min: 0.45, max: 2.0, about: 'Thickness of the stretching drips and falling drops: 0.5 thin strands, 2 thick globs.' },
    rings: { default: 3, min: 0, max: 5, about: 'Weighted rings sinking slowly around the ankles; 0 leaves none. Rounded to a whole number.' },
    ooze: { default: 0.16, min: 0, max: 0.28, about: 'How lobed and uneven the puddle edge is: 0 is a round pool, 0.28 deep oozing lobes.' },
    bubbles: { default: 5, min: 0, max: 16, about: 'Sticky bubbles swelling slowly on the puddle surface per second; 0 for a still surface.' },
    droplets: { default: 6, min: 0, max: 18, about: 'Heavy falling drops detaching from the body down into the puddle per second, 0 for none.' },
  },
  variants: {
    tar: {
      about: 'Thick black-violet pitch: a wide, deeply lobed puddle with heavy strands, slower motion and no ankle rings.',
      colors: ['#7a5aa6', '#2b1b42', '#d2b8ff'], speed: 0.75,
      params: { puddleSize: 1.5, drips: 7, dripThickness: 1.6, ooze: 0.26, rings: 0 },
      parts: { rings: { off: true } },
    },
    slime: {
      about: 'Bubbling toxic green ooze: a deeply lobed acid puddle swarming with surface bubbles and dripping slime.',
      colors: ['#7dff3a', '#2b7d14', '#eaff94'],
      params: { ooze: 0.24, bubbles: 14, droplets: 14, drips: 6 },
    },
    frost: {
      about: 'Chilled frost snare: a smooth icy blue pool with five weighted rings, thin icicle drips and no bubbles.',
      colors: ['#6be0ff', '#1e68c4', '#e8fbff'],
      params: { ooze: 0.04, rings: 5, dripThickness: 0.55, drips: 4, bubbles: 0 },
      parts: { bubbles: { off: true } },
    },
    honey: {
      about: 'Heavy golden syrup: tall, thick amber strands stretching slowly with faint rings and few bubbles.',
      colors: ['#ffb82e', '#b35c00', '#fff0a8'], speed: 0.8,
      params: { dripHeight: 1.75, dripThickness: 1.75, drips: 8, bubbles: 2 },
      parts: { rings: { opacity: 0.45 } },
    },
    gravity: {
      about: 'Arcane gravity bind: a smooth violet floor pool with five sinking weighted rings and no sticky drips or bubbles.',
      colors: ['#9e6bff', '#3b1c8a', '#e4d6ff'],
      params: { puddleSize: 1.3, ooze: 0.02, rings: 5, drips: 0, bubbles: 0, droplets: 0 },
      parts: { drips: { off: true }, bubbles: { off: true }, droplets: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
