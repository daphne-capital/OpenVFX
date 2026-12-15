import { defineEffect, ease, fade, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { focusBrackets } from '../../shapes/focus.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'bracketSize' | 'pulseRate' | 'armLength' | 'thickness' | 'glints' | 'motes' | 'pulseWidth';

// 4/3 s (~1.33 s): exact whole number of drawings in every stepped theme (20 at 15 fps toon, 16 at 12 fps pixel).
const PERIOD = 4 / 3;
// Quick, crisp inward lock-in as concentration settles around the head.
const OPEN = 1 / 3;
// Calm outward release when focus ends.
const RELEASE = 0.45;
// Quad room around the standing bracket span so opening, outward release and soft halos stay unclipped.
const QUAD = 1.6;

/** Shared builder for full and reduced-motion Focus buff. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.bracketSize;
  const k = Math.sqrt(fx.intensity);
  const quad = S * QUAD;
  const arm = fx.p.armLength;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pulses = Math.max(1, Math.round(fx.p.pulseRate));
  // Hard-edged themes thicken strokes so brackets stay crisp and colourful inside outlines and pixel grids.
  const baseThick = 0.046 * fx.p.thickness * (flat ? 1.75 : 1);
  const standSpan = 0.56;
  const breathe = pulse(1);

  // ---- Calm core aura & light behind the head (soft themes get a gentle breathing halo; all themes get a light).
  if (soft) {
    fx.shape(glow, {
      name: 'aura', size: S * 1.15, color: 'secondary', color2: 'primary', glow: 0.75,
      alpha: (u) => (calm ? 0.2 : 0.16 + 0.14 * breathe(u)),
      p: { radius: 0.9, power: 1.9 },
      close: { size: ramp(1, 1.25, ease.out), alpha: keys([0, 1], [0.75, 0]) },
    });
  }
  fx.light({
    name: 'aura', color: 'accent', radius: S * 2.8,
    intensity: (u) => (calm ? 0.45 : 0.4 + 0.25 * breathe(u)),
    close: { alpha: keys([0, 1], [0.75, 0]) },
  });

  // ---- Opening: four thin brackets glide inward and settle precisely around the head.
  const openSpan = calm ? standSpan : ramp(0.78, standSpan, ease.outCubic);
  const openThick = flat
    ? keys([0, 0.001], [0.16, baseThick], [1, baseThick])
    : baseThick;
  fx.shape(focusBrackets, {
    name: 'brackets', loop: false, dur: OPEN, size: quad,
    color: 'accent', color2: 'primary', color3: 'secondary',
    glow: flat ? 0 : 0.7,
    alpha: flat ? 1 : fade(0.22, 0),
    p: { span: openSpan, arm, thick: openThick, ticks: 0.16, breath: 0, solid: flat ? 1 : 0 },
  });

  // ---- Standing brackets: quiet, poised around the head; on stop they open outward and thin/fade away cleanly.
  // On flat themes, thick thins to 0 by e = 0.72 and then size shuts cleanly to 0 so no empty quad lingers at the end.
  const closeBrackets = flat
    ? {
      size: keys([0, 1], [0.73, 1], [0.78, 0], [1, 0]),
      p: { span: ramp(1, 1.32, ease.outCubic), thick: keys([0, 1], [0.22, 0.82], [0.72, 0], [1, 0]) },
    }
    : { alpha: keys([0, 1], [0.85, 0]), p: { span: ramp(1, 1.32, ease.outCubic), thick: keys([0, 1], [0.85, 0.2], [1, 0]) } };
  fx.shape(focusBrackets, {
    name: 'brackets', at: OPEN, dur: PERIOD, size: quad,
    color: 'accent', color2: 'primary', color3: 'secondary',
    glow: flat ? 0 : 0.7,
    p: { span: standSpan, arm, thick: baseThick, ticks: 0.16, breath: calm ? 0 : 0.016, solid: flat ? 1 : 0 },
    close: closeBrackets,
  });

  // ---- Slow contracting breath ring: draws inward toward the head every 1.33 s (or faster per `pulseRate`).
  const pulseDur = PERIOD / (calm ? 1 : pulses);
  const pw = fx.p.pulseWidth;
  if (flat) {
    fx.shape(solidRing, {
      name: 'pulse', dur: pulseDur, size: S * 1.45,
      color: 'primary', color2: 'secondary', glow: 0,
      p: {
        radius: calm ? 0.52 : ramp(0.84, 0.14, ease.inOut),
        width: calm
          ? 0.045 * pw * Math.pow(fx.look.chunk, 0.3)
          : keys([0, 0], [0.12, 0.085 * pw], [0.68, 0.06 * pw], [0.88, 0], [1, 0]),
      },
      close: { size: keys([0, 1], [0.45, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'pulse', dur: pulseDur, size: S * 1.45,
      color: 'primary', color2: 'secondary', glow: 0.85,
      alpha: calm ? 0.55 : keys([0, 0], [0.14, 0.78], [0.72, 0.65], [0.92, 0], [1, 0]),
      p: {
        radius: calm ? 0.52 : ramp(0.82, 0.14, ease.inOut),
        width: (calm ? 0.055 : 0.075) * pw,
        bloom: 0.55,
      },
      close: { size: ramp(1, 1.15), alpha: keys([0, 1], [0.55, 0]) },
    });
  }

  // ---- Two brief glints flashing calmly at eye height as each breath focuses inward.
  if (fx.p.glints > 0) {
    const gSize = 0.21 * S * fx.p.glints * (flat ? 0.95 : 1.15);
    const eyeY = 0.09 * S;
    const eyeX = 0.25 * S;
    const glintSpec = (side: -1 | 1) => ({
      name: 'glints', at: 0.54 * PERIOD, dur: PERIOD, sprite: 'flare' as const,
      count: 1, life: calm ? 0.44 : 0.36,
      from: { shape: 'point' as const, at: [side * eyeX, eyeY] as const },
      speed: 0, rot: 0, aspect: 1.65,
      size: gSize,
      sizeOver: keys([0, 0], [0.22, 1], [0.55, 0.85], [1, 0]),
      alpha: flat ? 1 : 0.95,
      alphaOver: flat ? 1 : keys([0, 0], [0.18, 1], [0.65, 0.85], [1, 0]),
      color: ['core', 'accent', 'primary'] as const,
      glow: flat ? 0 : 0.95,
      close: { size: keys([0, 1], [0.28, 0]) },
    });
    fx.sprites(glintSpec(-1));
    fx.sprites(glintSpec(1));
  }

  // ---- Calm inward-drifting focus motes: drawn gently toward the centre with light upward buoyancy.
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes', sprite: 'mote',
      rate: fx.p.motes * (calm ? 0.5 : 1) * k,
      life: [PERIOD * 0.5, PERIOD],
      from: { shape: 'ring', r: S * 1.05 },
      speed: [0.05, 0.15],
      gravity: -0.55,
      drag: 1.2,
      pull: { to: [0, 0], over: (u) => (calm ? 0.35 : 0.72) * ease.inOut(u) },
      size: [0.052 * Math.max(0.85, S * 0.85), 0.088 * Math.max(0.85, S * 0.85)],
      sizeOver: keys([0, 0.25], [0.2, 1], [0.76, 0.72], [1, 0]),
      alpha: flat ? 1 : 0.84,
      alphaOver: flat ? 1 : fade(0.18, 0.32),
      color: ['secondary', 'primary', 'accent'],
      glow: flat ? 0 : 0.85,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  if (!calm) {
    fx.feel({ zoom: 0.025 });
  }
  fx.sound('charge', { pitch: 1.35, volume: 0.28 });
  fx.sound('shield', { loop: true, pitch: 1.45, volume: 0.2 });
  fx.sound('sparkle', { when: 'stop', pitch: 0.85, volume: 0.25 });
}

export default defineEffect({
  id: 'buff.focus',
  title: 'Focus',
  category: 'buff',
  use: 'A character is concentrating for heightened aim, accuracy or critical chance; place around the head and stop when focus ends.',
  find: {
    en: ['focus', 'concentration', 'aim', 'accuracy', 'critical', 'crit buff', 'steady aim', 'brackets', 'zen', 'mind eye'],
    zh: ['专注', '集中', '瞄准', '精准', '暴击增益', '会心', '凝神'],
  },
  events: ['buff.attack'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 1.75,
  extentMax: 3.1,
  elemental: true,
  params: {
    bracketSize: { default: 1.0, min: 0.55, max: 1.85, about: 'Half-size of the four focus brackets around the head, in units.' },
    pulseRate: { default: 1, min: 1, max: 3, about: 'Contracting focus rings per 1.33 s cycle; rounded to a whole number so the loop stays seamless.' },
    armLength: { default: 0.34, min: 0.16, max: 0.48, about: 'Length of each corner bracket arm as a share of the bracket span.' },
    thickness: { default: 1.0, min: 0.6, max: 2.0, about: 'Stroke weight of the corner brackets and precision ticks: 0.6 fine hairlines, 2 bold frame.' },
    glints: { default: 1.0, min: 0, max: 2.0, about: 'Size of the two brief eye-height glints flashing each breath; 0 for none.' },
    motes: { default: 10, min: 0, max: 28, about: 'Calm focus motes drifting inward around the head per second; 0 for none.' },
    pulseWidth: { default: 1.0, min: 0.45, max: 2.0, about: 'Width of the contracting breath ring: 0.45 delicate thread, 2 bold wave.' },
  },
  variants: {
    sniper: {
      about: 'Precision marksman focus: tight crimson-gold brackets, fine hairlines, double breath pulse and bright eye glints.',
      colors: ['#ff3d5a', '#7c1a38', '#ffe066'],
      params: { bracketSize: 0.85, pulseRate: 2, armLength: 0.42, thickness: 0.72, glints: 1.5, motes: 6 },
    },
    zen: {
      about: 'Serene jade meditation: wide calm brackets, slow gentle breath ring, plentiful inward motes and no eye glints.',
      colors: ['#45f0a8', '#17826c', '#c8fff0'],
      speed: 0.75,
      params: { bracketSize: 1.35, pulseRate: 1, armLength: 0.28, glints: 0, motes: 22 },
    },
    crit: {
      about: 'Charged critical-strike focus: bold amber-gold frame with thick rapid pulses and bright gleaming eye glints.',
      colors: ['#ffd43b', '#ff6b1a', '#fff4b8'],
      glow: 1.35,
      params: { bracketSize: 1.15, pulseRate: 3, thickness: 1.65, glints: 1.85, pulseWidth: 1.55 },
    },
    subtle: {
      about: 'Minimalist steady aim: compact quiet corner brackets with a fine pulse ring and no motes or halo.',
      params: { bracketSize: 0.72, thickness: 0.7, pulseWidth: 0.55, glints: 0.75, motes: 0 },
      parts: { aura: { off: true } },
    },
    arcane: {
      about: 'Mystic mind-eye clarity: luminous violet-cyan brackets, broad pulsing rings and shimmering inward motes.',
      colors: ['#a86bff', '#3c2ca6', '#56f0ff'],
      params: { bracketSize: 1.45, pulseRate: 2, armLength: 0.44, thickness: 1.35, motes: 20, pulseWidth: 1.4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
