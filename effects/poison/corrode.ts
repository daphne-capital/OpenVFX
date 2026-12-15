import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { corrodeEdge, corrodePatch } from '../../shapes/corrode.ts';

type Params = 'size' | 'sizzle' | 'spreadTime' | 'pits' | 'ragged' | 'vapour' | 'drips' | 'coolSpeed';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
const DURATION = 2;
/** Patch base radius inside its quad, leaving room for deep ragged edges without clipping. */
const PATCH_R = 0.58;

/** Shared builder for normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.size;
  const sizzle = fx.p.sizzle;
  const spreadDur = fx.p.spreadTime;
  const ragged = fx.p.ragged;
  const pits = fx.p.pits;
  const coolSpeed = fx.p.coolSpeed;
  const quad = R / PATCH_R;
  const k = Math.sqrt(fx.intensity);
  const seed = fx.rand.next();
  const isFlat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const solidFlag = isFlat ? 1 : 0;
  const chunk = fx.look.chunk;

  // ---- 1. Corroding acid patch: grows raggedly over spreadTime, pits darken, cools, then erodes away by 2 s ----
  const patchDur = 1.92;
  const spreadU = Math.min(0.58, spreadDur / patchDur);
  const coolStart = spreadU * 0.72;
  const coolSpan = 0.42 / coolSpeed;
  const patchRadius = (u: number): number => 0.1 + (PATCH_R - 0.1) * ease.outCubic(Math.min(1, u / spreadU));
  const pitGrow = (u: number): number => ease.out(Math.min(1, Math.max(0, (u - spreadU * 0.2) / (spreadU * 0.95))));
  const heatCurve = (u: number): number => 1 - ease.smooth(Math.min(1, Math.max(0, (u - coolStart) / coolSpan)));
  const dissolveCurve = (u: number): number => ease.in(Math.min(1, Math.max(0, (u - 0.62) / 0.35)));

  fx.shape(corrodePatch, {
    name: 'patch', at: 0, dur: patchDur, size: quad,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: isFlat ? 0.05 : 0.45,
    p: {
      radius: patchRadius, ragged, pits, pitGrow, heat: heatCurve, dissolve: dissolveCurve, seed, solid: solidFlag,
    },
  });

  // ---- 2. Bright sizzling ragged perimeter eating outward along the exact contour ----
  const edgeDur = Math.min(1.62, spreadDur + 0.56 / coolSpeed);
  const edgeW = 0.075 * Math.sqrt(chunk) * (0.7 + 0.35 * Math.min(2, sizzle));
  const edgeRadius = (u: number): number => 0.1 + (PATCH_R - 0.1) * ease.outCubic(Math.min(1, (u * edgeDur) / spreadDur));
  const edgeWidthCurve = keys([0, 0.35], [0.14, 1], [0.56, 0.85], [0.95, 0]);

  fx.shape(corrodeEdge, {
    name: 'edge', at: 0, dur: edgeDur, size: quad,
    color: 'accent', color2: 'core', color3: 'primary', glow: isFlat ? 0.1 : 0.9,
    p: {
      radius: edgeRadius, ragged, width: (u) => edgeW * edgeWidthCurve(u), sizzle: calm ? sizzle * 0.4 : sizzle, seed, solid: solidFlag,
    },
  });

  // ---- 3. Sizzling bubbles fizzing and popping across the eating patch ----
  if (sizzle > 0) {
    const bubbleEmit = Math.min(0.8, spreadDur * 1.2);
    const popSize = keys([0, 0.25], [0.55, 1.05], [0.85, 1.18], [1, 0]);
    fx.sprites({
      name: 'bubbles', at: 0.03, sprite: 'mote', count: 16 * sizzle * k, emit: bubbleEmit, life: [0.22, 0.44],
      from: { shape: 'disc', r: R * 0.82 }, dir: UP, spread: 1.0, speed: calm ? [0.08, 0.24] : [0.16, 0.52],
      gravity: -0.95, drag: 1.6, size: [0.065, 0.125], sizeOver: popSize,
      alphaOver: pix ? undefined : fade(0.08, 0.14),
      color: ['accent', 'core', 'primary'], glow: isFlat ? 0.1 : 0.88,
    });
    fx.sprites({
      name: 'bubbles', at: 0.04, sprite: 'ring', count: 14 * sizzle * k, emit: bubbleEmit * 0.9, life: [0.2, 0.42],
      from: { shape: 'disc', r: R * 0.78 }, dir: UP, spread: 0.8, speed: [0.06, 0.22],
      gravity: -0.45, drag: 1.4, size: [0.09, 0.165], sizeOver: keys([0, 0.22], [0.74, 1.12], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.14),
      color: ['accent', 'core', 'primary'], glow: isFlat ? 0.08 : 0.8,
    });
  }

  // ---- 4. Hissing vapour wisps curling upward from the corroding spot ----
  const vapourN = fx.p.vapour;
  if (vapourN > 0) {
    const rawWisps = Math.min(5, Math.max(2, Math.round(vapourN / 5)));
    const wispCount = calm ? Math.max(2, Math.ceil(rawWisps * 0.5)) : rawWisps;
    const wispW = (0.095 + 0.028 * R) * (isFlat ? Math.sqrt(chunk) : 1);
    for (let i = 0; i < wispCount; i += 1) {
      const slot = wispCount === 1 ? 0 : (i / (wispCount - 1) - 0.5) * 1.25;
      const x0 = slot * R + (fx.rand.next() - 0.5) * 0.24 * R;
      const y0 = (0.1 + 0.32 * fx.rand.next()) * R;
      const climb = 1.15 + 0.52 * R + fx.rand.next() * 0.3;
      const sway = (0.16 + 0.12 * fx.rand.next()) * (i % 2 === 0 ? 1 : -1) * (calm ? 0.4 : 1);
      const drift = (fx.rand.next() - 0.5) * 0.36;
      const at = 0.08 + i * 0.13;
      const dur = Math.min(1.18, 1.76 - at);
      fx.ribbon({
        name: 'vapour', at, dur,
        path: (s, u): Vec2 => [
          x0 + drift * s + sway * Math.sin(s * 5.6 - u * 4.8),
          y0 + climb * s,
        ],
        head: ramp(0.06, 1, ease.outCubic),
        tail: ramp(0, 0.96, ease.inCubic),
        width: (u) => wispW * bump(0.38)(u),
        taper: (s) => Math.sin(s * Math.PI) ** 0.72,
        color: ['accent', 'primary', 'secondary'],
        alpha: isFlat ? 1 : 0.8,
        glow: isFlat ? 0.1 : 0.58,
        segments: 16,
      });
    }

    // Buoyant vapour puffs drifting up under negative gravity.
    fx.sprites({
      name: 'vapour', at: 0.1, sprite: 'puff', count: vapourN * 0.65 * fx.intensity, emit: 0.6, life: [0.48, 0.82],
      from: { shape: 'disc', r: R * 0.7, at: [0, 0.2 * R] }, dir: UP, spread: 0.55,
      speed: calm ? [0.25, 0.5] : [0.42, 0.85], gravity: -1.5, drag: 0.75,
      wobble: calm ? { amp: 0.05, freq: 1.0 } : { amp: 0.16, freq: 2.2 },
      size: [0.09, 0.16],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.7, 0.7], [1, 0]) : keys([0, 0.3], [0.3, 1], [0.75, 0.6], [1, 0]),
      alphaOver: pix ? undefined : fade(0.1, 0.38),
      color: ['primary', 'secondary', 'accent'], glow: isFlat ? 0.05 : 0.45,
    });
  }

  // ---- 5. Acid drips running down from the lower edge under real gravity ----
  const dripN = fx.p.drips;
  if (dripN > 0) {
    fx.sprites({
      name: 'drips', at: 0.12, sprite: 'drop', count: dripN * fx.intensity, emit: 0.76, life: [0.45, 0.78],
      from: { shape: 'box', w: R * 1.28, h: R * 0.45, at: [0, -0.35 * R] },
      dir: DOWN, spread: 0.22, speed: [0.22, 0.68], gravity: 3.3, drag: 0.8, rot: 'velocity',
      size: [0.075, 0.125], aspect: [1.7, 2.7],
      sizeOver: pix ? keys([0, 0.5], [0.18, 1], [0.76, 0.7], [1, 0]) : keys([0, 0.3], [0.18, 1], [0.78, 0.75], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.22),
      color: ['accent', 'primary', 'secondary'], glow: isFlat ? 0.1 : 0.75,
    });

    // Three thin viscous trickle streaks running down off the bottom edge of the patch.
    const trickleW = (0.075 + 0.022 * R) * (isFlat ? Math.sqrt(chunk) : 1);
    for (let i = 0; i < 3; i += 1) {
      const slot = (i - 1) * 0.48;
      const x0 = slot * R + (fx.rand.next() - 0.5) * 0.18 * R;
      const y0 = -0.36 * R;
      const dropLen = 0.88 + 0.45 * R;
      const at = 0.14 + i * 0.16;
      fx.ribbon({
        name: 'drips', at, dur: 0.98,
        path: (s): Vec2 => [x0 + (i - 1) * 0.03 * Math.sin(s * 4.5), y0 - dropLen * s],
        head: ramp(0.06, 1, ease.outCubic),
        tail: ramp(0, 0.96, ease.inCubic),
        width: (u) => trickleW * bump(0.42)(u),
        taper: (s) => Math.sin(s * Math.PI) ** 0.7,
        color: ['primary', 'accent', 'secondary'],
        alpha: isFlat ? 1 : 0.88,
        glow: isFlat ? 0.1 : 0.68,
        segments: 12,
      });
    }
  }

  // ---- 6. Acid sizzle spray sparks spitting off the eating perimeter ----
  if (sizzle > 0) {
    fx.sprites({
      name: 'sizzle', at: 0.02, sprite: 'spark', count: 16 * sizzle * k, emit: Math.min(0.75, spreadDur * 1.15), life: [0.18, 0.36],
      from: { shape: 'ring', r: R * 0.74 }, speed: calm ? [0.7, 1.5] : [1.4, 3.0], drag: 4.5, gravity: 3.8,
      size: [0.045, 0.075], aspect: [2.0, 3.4],
      sizeOver: pix ? keys([0, 0.55], [0.2, 1], [1, 0]) : fall(0.3),
      alphaOver: pix ? undefined : fade(0.04, 0.25),
      color: ['core', 'accent', 'primary'], glow: 0.95,
    });
  }

  // ---- 7. Surface acid light while sizzling ----
  fx.light({
    name: 'light', at: 0, dur: Math.min(1.5, spreadDur + 0.65 / coolSpeed), color: 'primary',
    intensity: keys([0, 0.25], [0.2, 1.15], [0.55, 0.7], [1, 0]), radius: R * 3,
  });

  // ---- Sound and camera feel ----
  fx.sound('zap', { at: 0, volume: 0.55, pitch: 1.4 });
  fx.sound('rain', { at: 0.05, volume: 0.45, pitch: 1.6 });
  fx.sound('pop', { at: 0.28, volume: 0.35, pitch: 1.3 });
  if (!calm && sizzle > 0) {
    fx.feel({ at: 0.02, shake: 0.07 * Math.min(1.5, Math.max(0.4, sizzle)) });
  }
}

export default defineEffect({
  id: 'poison.corrode',
  title: 'Corrode',
  category: 'poison',
  use: 'Acid eats into a surface, shield or suit of armour at the point of contact: a sizzling ragged patch spreads, pits darken, vapour hisses up and drips run down before cooling into a fading pitted stain.',
  find: {
    en: ['corrode', 'corrosion', 'acid burn', 'acid eat', 'armor shred', 'melt', 'dissolve', 'rust', 'etch'],
    zh: ['腐蚀', '酸蚀', '破甲', '融化', '侵蚀', '酸性灼烧', '锈蚀'],
  },
  events: [],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  extentMax: 3.5,
  elemental: true,
  params: {
    size: {
      default: 1.05, min: 0.55, max: 1.75,
      about: 'Radius of the corroded patch in units once it finishes spreading.',
    },
    sizzle: {
      default: 1, min: 0, max: 2.2,
      about: 'Strength of the sizzling bubbles and acid spray on the eating edge; 0 for no bubbles or sizzle spray.',
    },
    spreadTime: {
      default: 0.6, min: 0.25, max: 1.0,
      about: 'Seconds the ragged acid perimeter takes to eat outward to its full size.',
    },
    pits: {
      default: 1, min: 0.25, max: 2.0,
      about: 'Depth and density of the dark corrosion holes eaten inside the patch.',
    },
    ragged: {
      default: 1, min: 0.3, max: 1.8,
      about: 'How jagged and irregular the eating perimeter is: 0.3 is nearly round, 1.8 deeply eaten.',
    },
    vapour: {
      default: 14, min: 0, max: 36,
      about: 'Hissing vapour wisps and rising fume puffs released from the patch; 0 for none.',
    },
    drips: {
      default: 10, min: 0, max: 28,
      about: 'Acid drips and trickle streaks running down from the corroded patch; 0 for none.',
    },
    coolSpeed: {
      default: 1, min: 0.6, max: 1.6,
      about: 'How quickly the glowing acid cools into a dark pitted stain; higher cools sooner.',
    },
  },
  variants: {
    vitriol: {
      about: 'Violent chartreuse acid: a wide, fiercely sizzling patch with dense rising vapour wisps and heavy drips.',
      colors: ['#9eff2e', '#2d6e00', '#f0ff7a'],
      params: { size: 1.45, sizzle: 2.0, ragged: 1.6, vapour: 28, drips: 20 },
      shake: 1.5,
    },
    rust: {
      about: 'Dry iron-oxide decay: deep orange-brown corrosion with heavy pitting, slow spread and no drips.',
      colors: ['#d9652b', '#5c200d', '#ffb457'],
      params: { spreadTime: 0.9, pits: 1.9, sizzle: 0.35, vapour: 6, drips: 0, coolSpeed: 1.4 },
      parts: { drips: { off: true } },
    },
    plasmaBurn: {
      about: 'Superheated cyan-violet scorch: rapid outward sear with intense hiss sparks and thin bright vapour.',
      colors: ['#3ef0ff', '#2a227a', '#ff57e8'],
      params: { spreadTime: 0.3, sizzle: 1.9, pits: 1.3, vapour: 22, drips: 0 },
      parts: { drips: { off: true } },
      pitch: 1.3,
    },
    blight: {
      about: 'Creeping purple rot: a deeply jagged, dark pitted wound that lingers with thick rising fumes.',
      colors: ['#a842ff', '#330d5c', '#7cff6b'],
      params: { size: 1.35, ragged: 1.75, pits: 1.85, vapour: 30, drips: 12, coolSpeed: 0.7 },
      pitch: 0.8,
    },
    drop: {
      about: 'A small splash of acid: a compact, quick spot with a light fizz and a few short drips.',
      params: { size: 0.62, spreadTime: 0.35, sizzle: 0.6, vapour: 6, drips: 5 },
      volume: 0.65, shake: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
