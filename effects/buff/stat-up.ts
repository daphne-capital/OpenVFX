import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { chevron } from '../../shapes/chevron.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'count' | 'rise' | 'chevronSize' | 'spacing' | 'stagger' | 'thickness' | 'ringSize' | 'sparkles';

const UP = Math.PI / 2;
// Extra margin on the ring quad so the ring's outer halo never clips against the quad edges.
const ROOM = 1.2;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.count);
  const rise = fx.p.rise;
  const chevScale = fx.p.chevronSize;
  const spacing = fx.p.spacing;
  const ringR = fx.p.ringSize;
  const sparkleCount = fx.p.sparkles;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const thick = (flat ? 0.34 : 0.3) * fx.p.thickness;

  // Use core as highlight only when it is brighter than good; on light neon backgrounds core turns deep ink blue.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.good) ? 'core' : 'good';
  const sparkPaint: readonly Role[] = [hot, 'good', 'good'];
  const floor: Role = fx.recoloured('ring') ? 'secondary' : 'good';
  const stack: readonly Role[] = fx.recoloured('chevrons') ? ['good', 'accent', 'secondary'] : ['good'];

  // ---- 1. Floor pulse ring at the character's feet.
  const ringQuad = ringR * ROOM;
  const rStart = calm ? 0.48 / ROOM : 0.32 / ROOM;
  const rEnd = (calm ? 0.8 : 0.9) / ROOM;
  if (flat) {
    // A small ring still needs a full art-pixel stroke through the pulse.
    const stroke = pix
      ? Math.max(0.32 * ringR, 0.26) / ringQuad
      : Math.max(0.13 * chunk * ringR, 0.15) / ringQuad;
    fx.shape(solidRing, {
      name: 'ring', space: 'ground', dur: 0.36, size: ringQuad, color: floor, color2: hot, glow: 0,
      p: {
        radius: ramp(rStart, rEnd, ease.outCubic),
        width: pix
          ? keys([0, stroke], [0.52, 0.9 * stroke], [0.9, 0])
          : keys([0, stroke], [0.32, 0.9 * stroke], [0.82, 0.025 / ROOM], [0.9, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', space: 'ground', dur: 0.38, size: ringQuad, color: floor, color2: hot, glow: 0.85,
      alpha: keys([0, 0.7], [0.12, 1], [0.58, 0.75], [1, 0]),
      p: {
        radius: ramp(rStart, rEnd, ease.outCubic),
        width: ramp(0.14 / ROOM, 0.03 / ROOM, ease.out),
        bloom: 0.8,
      },
    });
  }

  // ---- 2. Soft uplifting aura glow (soft themes only: a soft glow turns into a flat smudge or checker in flat themes).
  if (soft) {
    const glowScale = fx.look.backdrop === 'light' ? 0.55 : 1;
    // Floor pool belongs to the ring part, so switching `ring` off leaves no stray puddle on the ground.
    fx.shape(glow, {
      name: 'ring', space: 'ground', dur: 0.34, size: ringR * 0.9, color: floor, color2: hot, glow: 0.9,
      alpha: keys([0, 0.12 * glowScale], [0.18, 0.42 * glowScale], [1, 0]), p: { power: 2.1 },
    });
    const liftTravel = calm ? rise * 0.2 : rise * 0.65;
    const midY = 0.26 + 0.5 * (count - 1) * spacing;
    fx.shape(glow, {
      name: 'glow', at: 0.03, dur: 0.58,
      pos: (u) => [0, midY + liftTravel * ease.out(u)],
      size: [0.68 * chevScale + 0.24, 0.68 + 0.34 * (count - 1) * spacing],
      color: 'good', color2: hot, glow: 0.85,
      alpha: keys([0, 0], [0.24, 0.36 * glowScale], [0.62, 0.25 * glowScale], [1, 0]), p: { power: 2.0 },
    });
  }

  // ---- 3. Stacked upward chevrons, lowest first, popping in with an overshoot and gliding upward.
  const step = count > 1 ? Math.min(fx.p.stagger, 0.42 / (count - 1)) : 0;
  const baseSize = (pix ? 0.7 : 0.54) * chevScale * (1 + 0.12 * (chunk - 1));
  const chevTravel = calm ? rise * 0.22 : rise;

  for (let i = 0; i < count; i += 1) {
    const startAt = i * step;
    const dur = Math.min(0.56, 0.74 - startAt);
    const y0 = 0.26 + i * spacing;

    // Slight overshoot on pop-in; flat themes exit by shrinking cleanly to zero so they never leave a ghost or checker.
    const scaleCurve = (u: number): number => {
      const pop = calm
        ? (u < 0.2 ? 0.52 + 0.48 * ease.out(u / 0.2) : 1)
        : (u < 0.24 ? 0.28 + 0.72 * ease.outBack(u / 0.24) : 1);
      if (flat) {
        if (u > 0.68) return pop * (1 - ease.in(Math.min(1, (u - 0.68) / 0.24)));
        return pop;
      }
      return pop * (1 - 0.08 * ease.in(u));
    };

    fx.shape(chevron, {
      name: 'chevrons', at: startAt, dur,
      pos: (u) => [0, y0 + chevTravel * ease.out(u)],
      size: (u) => baseSize * scaleCurve(u),
      color: stack[i % stack.length] ?? 'good', color2: hot, glow: soft ? 0.85 : 0.12,
      alpha: flat ? 1 : keys([0, 0.35], [0.14, 1], [0.56, 1], [1, 0]),
      p: {
        width: 0.72,
        slope: 0.66,
        thick: flat ? (u) => thick * (u < 0.88 ? 1 : 0) : thick,
        bloom: soft ? (fx.look.backdrop === 'light' ? 0.65 : 1) : 0,
      },
    });
  }

  // ---- 4. Small sparkles rising beside the chevrons (buoyant negative gravity so gravity: 0 and wind work naturally).
  const flankW = 0.65 * chevScale + 0.42;
  const stackH = 0.48 + Math.max(0, count - 1) * spacing;
  const sparkMidY = 0.26 + 0.45 * stackH;
  const grav = calm ? -0.9 * rise : -3.4 * rise;
  const spdMin = (calm ? 0.25 : 0.55) * rise;
  const spdMax = (calm ? 0.55 : 1.15) * rise;
  // Counter-balance chunk enlargement slightly so neon sparkles read clearly while flat-theme sparkles stay dainty.
  const sparkScale = 1 / Math.sqrt(chunk);

  if (sparkleCount > 0) {
    // Emit from either side of the stack, leaving the path clear at birth.
    // A breeze is then free to carry sparkles across the middle.
    const inner = 0.48 * chevScale * Math.sqrt(chunk);
    const flares = Math.max(1, Math.round(sparkleCount * 0.65 * k));
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'sparkles', at: 0.03, sprite: 'flare',
        count: side < 0 ? Math.floor(flares / 2) : Math.ceil(flares / 2), emit: 0.24, life: [0.32, 0.48],
        from: { shape: 'box', w: flankW - inner, h: Math.min(stackH, 1.3), at: [side * (inner + flankW) * 0.5, sparkMidY] },
        dir: UP, spread: 0.32, speed: [spdMin, spdMax], gravity: grav, drag: 0.3,
        size: [0.13 * sparkScale, 0.22 * sparkScale],
        sizeOver: pix ? keys([0, 0.35], [0.22, 1], [0.7, 0.85], [1, 0]) : bump(0.28),
        rot: pix ? 0 : [0, 1.5], spin: calm || pix ? 0 : [-2.8, 2.8],
        alphaOver: pix ? fade(0.04, 0) : fade(0.08, 0.32), color: sparkPaint, glow: 0.95,
      });
    }

    // ---- 5. Small motes lifting off the floor ring around the base.
    fx.sprites({
      name: 'motes', at: 0.02, sprite: 'mote',
      count: Math.round(sparkleCount * 0.55 * k), emit: 0.2, life: [0.32, 0.48],
      from: { shape: 'ring', r: ringR * 0.82 },
      dir: UP, spread: 0.25, speed: [spdMin * 0.9, spdMax * 1.1], gravity: grav * 0.95, drag: 0.25,
      size: [0.065 * sparkScale, 0.11 * sparkScale], sizeOver: keys([0, 0.3], [0.18, 1], [0.72, 0.8], [1, 0]),
      alphaOver: pix ? fade(0.04, 0) : fade(0.08, 0.3), wobble: calm ? undefined : { amp: 0.06, freq: 2.2 },
      color: sparkPaint, glow: 1,
    });
  }

  // ---- 6. Light, subtle camera lift, and rising buff sounds.
  fx.light({
    name: 'light', pos: [0, 0.65], dur: 0.64, color: 'good',
    intensity: keys([0, 0], [0.18, 1.35], [0.55, 0.7], [1, 0]),
    radius: 2.4 * ringR + 0.8,
  });
  fx.feel({ at: 0.04, zoom: 0.025 });
  fx.sound('rise', { volume: 0.75 });
  fx.sound('sparkle', { at: 0.14, volume: 0.45, pitch: 1.15 });
}

export default defineEffect({
  id: 'buff.stat-up',
  title: 'Stat up',
  category: 'buff',
  use: 'A character gains a stat buff or power-up; play at their feet so upward chevrons climb over them as a floor ring pulses.',
  find: {
    en: ['stat up', 'buff', 'power up', 'boost', 'upgrade', 'chevrons', 'arrows up', 'attribute boost', 'enhance'],
    zh: ['属性提升', '增益', '强化', '升级箭头', '能力上升', '状态提升'],
  },
  events: ['pickup.powerup', 'levelup'],
  timing: 'once',
  duration: 0.8,
  extent: 1.85,
  center: [0, 0.52],
  // At combined max (count 5, spacing 0.56, rise 1.3, chevronSize 1.5): top chevron reaches 0.26 + 4*0.56 + 1.3 + 0.91 = 4.71; from center.y 0.52 that is 4.19.
  extentMax: 4.3,
  params: {
    count: { default: 3, min: 1, max: 5, about: 'Number of upward chevrons in the stack; rounded to a whole number.' },
    rise: { default: 0.6, min: 0.25, max: 1.3, about: 'How far each chevron and the sparkles rise, in units.' },
    chevronSize: { default: 1, min: 0.55, max: 1.5, about: 'Width and overall size of the upward chevron arrows.' },
    spacing: { default: 0.44, min: 0.22, max: 0.56, about: 'Vertical gap between stacked chevrons, in units.' },
    stagger: { default: 0.08, min: 0.01, max: 0.11, about: 'Delay in seconds between successive chevrons appearing, lowest first.' },
    thickness: { default: 1, min: 0.55, max: 1.65, about: 'Bar thickness of each chevron arrow, as a share of the default weight.' },
    ringSize: { default: 1, min: 0.5, max: 1.8, about: 'Radius of the pulsing floor ring at the feet, in units.' },
    sparkles: { default: 10, min: 0, max: 26, about: 'How many sparkles and rising motes lift beside the chevrons, 0 for none.' },
  },
  variants: {
    attack: {
      about: 'A bold crimson attack boost: thicker red-orange chevrons snapping up quickly with extra sparkles.',
      colors: ['#ff4733', '#ff9a1f', '#ffe866'],
      speed: 1.2,
      params: { count: 3, thickness: 1.45, chevronSize: 1.25, sparkles: 16 },
    },
    defense: {
      about: 'A sturdy blue defense boost: two wide, heavy chevrons rising steadily over a broad floor ring.',
      colors: ['#3b9dff', '#1a4fd6', '#b8ebff'],
      speed: 0.8,
      params: { count: 2, chevronSize: 1.45, thickness: 1.5, ringSize: 1.5, rise: 0.45, sparkles: 6 },
    },
    haste: {
      about: 'A rapid cyan speed boost: five sleek chevrons streaking high in a fast cascade with no floor ring.',
      colors: ['#2ef2e2', '#00a8ff', '#e8ffff'],
      speed: 1.35,
      params: { count: 5, thickness: 0.65, spacing: 0.3, stagger: 0.05, rise: 1.15, sparkles: 18 },
      parts: { ring: { off: true } },
    },
    major: {
      about: 'A grand golden stat surge: four large chevrons climbing high over a wide ring in a shower of sparkles.',
      colors: ['#ffd54a', '#ff9100', '#fff9c4'],
      params: { count: 4, chevronSize: 1.35, rise: 1.1, spacing: 0.48, ringSize: 1.45, sparkles: 22 },
      volume: 1.2,
    },
    subtle: {
      about: 'A compact single-chevron tick for small or frequent stat gains, with a small ring and no motes.',
      params: { count: 1, chevronSize: 0.75, rise: 0.45, ringSize: 0.65, sparkles: 4 },
      parts: { motes: { off: true } },
      volume: 0.65,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
