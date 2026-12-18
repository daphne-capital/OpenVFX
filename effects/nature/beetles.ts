import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { beetleCovers, beetleSlit } from '../../shapes/nature-beetles.ts';

type Params =
  | 'seamGap'
  | 'liftAngle'
  | 'shellSize'
  | 'shellWidth'
  | 'wingReveal'
  | 'openSpeed'
  | 'glints'
  | 'grit';

/** Total play duration in seconds. */
const DURATION = 1.5;

/** Evaluates the same seam profile as the shader so rim ribbons hug each parting lip. */
function gapAt(y: number, gap: number, len: number, zip: number): number {
  const t = Math.max(0, Math.min(1, (y + len) / (2 * len)));
  const z = zip * 1.4;
  const u = Math.max(0, Math.min(1, (t - (z - 0.4)) / 0.4));
  const open = 1 - u * u * (3 - 2 * u);
  return gap * open * (1 - t * t) * (0.58 + 0.42 * (1 - t));
}

/**
 * Shared builder for both normal and reduced-motion plays.
 * In `calm` (reduced-motion) mode: no carapace flutter or camera shake, gentler grit/glint motion,
 * while keeping the full seam parting, wing-fold reveal, rim gleam and audio intact.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const S = fx.p.shellSize;
  const W = fx.p.shellWidth;
  // Cap seamGap + shellWidth cleanly inside the quad (-1..1) even when both parameters are at max.
  const maxGap = Math.min(fx.p.seamGap, 0.94 - W);
  const lift = fx.p.liftAngle;
  const reveal = fx.p.wingReveal;
  const spd = fx.p.openSpeed;

  const bodyLen = 0.82;
  // Slightly broader proportions so the closed carapace reads unmistakably as a beetle shell.
  const quadW = S * 1.18;
  const quadH = S * 1.08;

  // Timing fractions scaled cleanly by openSpeed; steady shrink from 0.64 to 0.88 prevents any end pop or ghost.
  const openStart = 0.09;
  const openSpan = Math.max(0.14, Math.min(0.42, 0.26 / spd));
  const closeStart = 0.64;
  const closeEnd = 0.88;

  const openProgress = (u: number): number => {
    if (u <= openStart) return 0;
    const t = Math.min(1, (u - openStart) / openSpan);
    return ease.outCubic(t);
  };

  // Smooth scale-in, firm hold during parting, and steady shrink-to-zero before closeEnd (no end pop, zero ghosts).
  const shellScale = (u: number): number => {
    if (u >= closeEnd) return 0;
    if (u < 0.08) return 0.58 + 0.42 * ease.outCubic(u / 0.08);
    if (u > closeStart) {
      const t = (u - closeStart) / (closeEnd - closeStart);
      const c = Math.pow(1 - t, 1.35);
      return flat && c < 0.09 ? 0 : c;
    }
    return 1;
  };

  // Abdomen presses downward before the latch snaps, breathes slightly while open, then lifts off cleanly.
  const bodyPos = (u: number): [number, number] => {
    const press = u < 0.17 ? -0.11 * S * Math.sin((u / 0.17) * Math.PI) : 0;
    const breathe = u >= openStart && u <= closeStart
      ? 0.045 * S * Math.sin(((u - openStart) / (closeStart - openStart)) * Math.PI)
      : 0;
    const rise = u > closeStart ? 0.28 * S * ease.in(Math.min(1, (u - closeStart) / (closeEnd - closeStart))) : 0;
    const flutter = calm || u < openStart || u > closeStart
      ? 0
      : Math.sin(u * Math.PI * 26) * 0.018 * S * openProgress(u);
    return [flutter, press + breathe + rise];
  };

  // Covers part smoothly, swell slightly at mid-hold as the wings ready, then tuck slightly as they launch away.
  const gapCurve = (u: number): number => {
    const o = openProgress(u);
    if (u > closeStart) {
      const closeFrac = 1 - Math.min(1, (u - closeStart) / (closeEnd - closeStart));
      return maxGap * o * (0.4 + 0.6 * closeFrac);
    }
    const swell = u > openStart + openSpan * 0.5
      ? 0.032 * Math.sin(((u - openStart) / (closeStart - openStart)) * Math.PI)
      : 0;
    const tremor = calm ? 0 : Math.sin(u * Math.PI * 22) * 0.016 * o * (1 - u);
    return Math.max(0, Math.min(0.94 - W, maxGap * o + swell + tremor));
  };

  const zipCurve = (u: number): number => {
    if (u <= openStart) return 0;
    return ease.out(Math.min(1, (u - openStart) / (openSpan * 0.85)));
  };

  const liftCurve = (u: number): number => {
    const o = openProgress(u);
    return 0.15 + lift * o;
  };

  // Base orientation chosen once per play so every layer and frame stays deterministic.
  const baseRot = fx.rand.range(-0.08, 0.08);
  const bodyRot = (u: number): number => {
    const o = openProgress(u);
    return baseRot + (lift - 0.65) * 0.06 * o;
  };

  const shapeAlpha = flat
    ? (u: number): number => (u < closeEnd ? 1 : 0)
    : keys([0, 0], [0.05, 1], [closeStart + 0.05, 0.96], [closeEnd, 0]);

  // ---- 1. Ground Pressure Ring (`pressure`): expands clear of the shell beneath the abdomen as it presses down.
  const ringDur = Math.max(0.46, Math.min(0.8, 0.62 / Math.sqrt(spd)));
  fx.shape(ring, {
    name: 'pressure',
    space: 'ground',
    at: 0.09,
    dur: ringDur,
    pos: [0, -0.14 * S],
    size: 1.68 * S * k,
    color: 'secondary',
    color2: 'accent',
    glow: soft ? 0.55 : 0,
    alpha: flat ? (u) => (u < 0.85 ? 1 : 0) : keys([0, 0], [0.14, 0.8], [0.68, 0.42], [0.92, 0]),
    p: {
      radius: (u) => 0.3 + 0.54 * ease.outCubic(u),
      width: (u) => {
        const w = (0.14 + 0.03 * lift) * (1 - u);
        return flat && w < 0.03 ? 0 : w;
      },
      bloom: soft ? 0.75 : 0,
    },
  });

  // ---- 2. Dark Abdominal Slit & Folded Wing Membrane (`slit`): widens beneath the parting covers.
  fx.shape(beetleSlit, {
    name: 'slit',
    at: 0,
    dur: DURATION,
    pos: bodyPos,
    rot: bodyRot,
    size: [(u) => quadW * shellScale(u), (u) => quadH * shellScale(u)],
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.35 + 0.25 * Math.min(reveal, 1.2) : 0,
    alpha: shapeAlpha,
    p: {
      gap: gapCurve,
      zip: zipCurve,
      len: bodyLen,
      reveal: (u) => reveal * openProgress(u),
      shimmer: (u) => Math.max(0, Math.min(1, (u - openStart) / (closeStart - openStart))),
    },
  });

  // ---- 3. Hard Wing Covers (`covers`): glossy elytra parting along the central seam with pale lifted lips.
  fx.shape(beetleCovers, {
    name: 'covers',
    at: 0,
    dur: DURATION,
    pos: bodyPos,
    rot: bodyRot,
    size: [(u) => quadW * shellScale(u), (u) => quadH * shellScale(u)],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: soft ? 0.35 + 0.15 * Math.min(lift, 1.2) : 0,
    alpha: shapeAlpha,
    p: {
      gap: gapCurve,
      zip: zipCurve,
      lift: liftCurve,
      len: bodyLen,
      wid: W,
      crease: 1,
    },
  });

  // ---- 4. Lifted Inner Rim Gleams (`rims`): luminous bands hugging each parted inner lip + soft seam light.
  const rimAt = Math.max(0.08, DURATION * openStart);
  const rimDur = DURATION * (closeEnd - openStart);
  const rimBaseW = flat
    ? (0.028 + 0.02 * lift + 0.014 * reveal) * Math.sqrt(S) * Math.sqrt(chunk)
    : (0.044 + 0.032 * lift + 0.022 * reveal) * Math.sqrt(S);
  for (let side = -1; side <= 1; side += 2) {
    fx.ribbon({
      name: 'rims',
      at: rimAt,
      dur: rimDur,
      segments: 14,
      path: (s, u) => {
        const globalU = openStart + u * (closeEnd - openStart);
        const sc = shellScale(globalU);
        const [bx, by] = bodyPos(globalU);
        const rot = bodyRot(globalU);
        const g = gapCurve(globalU);
        const z = zipCurve(globalU);
        const yUv = -bodyLen * 0.88 + s * (bodyLen * 1.78);
        const xUv = side * (gapAt(yUv, g, bodyLen, z) + 0.036);
        const lx = xUv * quadW * sc;
        const ly = yUv * quadH * sc;
        const c = Math.cos(rot);
        const sn = Math.sin(rot);
        return [bx + lx * c - ly * sn, by + lx * sn + ly * c];
      },
      head: (u) => {
        const globalU = openStart + u * (closeEnd - openStart);
        return Math.min(1, zipCurve(globalU) * 0.96);
      },
      tail: (u) => ease.in(Math.max(0, (u - 0.7) / 0.3)),
      width: (u) => {
        const w = rimBaseW * keys([0, 0.25], [0.18, 1], [0.72, 0.76], [0.93, 0], [1, 0])(u);
        return flat && w < rimBaseW * 0.26 ? 0 : w;
      },
      taper: (s) => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI),
      color: ['secondary', 'accent', 'core'],
      alpha: flat ? keys([0, 1], [0.84, 1], [0.92, 0]) : keys([0, 0], [0.14, 0.94], [0.74, 0.8], [0.94, 0]),
      glow: soft ? 0.9 : 0,
    });
  }

  if (soft) {
    fx.shape(glow, {
      name: 'rims',
      at: rimAt,
      dur: rimDur,
      pos: (u) => bodyPos(openStart + u * (closeEnd - openStart)),
      size: [S * (0.64 + maxGap * 0.7), S * 0.92],
      color: 'accent',
      color2: 'core',
      glow: 0.88,
      alpha: keys([0, 0], [0.22, 0.28 + 0.14 * reveal], [0.7, 0.22], [0.94, 0]),
      p: { power: 1.7 },
    });
  }

  fx.light({
    name: 'rims',
    at: rimAt,
    dur: rimDur,
    pos: [0, 0],
    color: 'accent',
    intensity: keys([0, 0], [0.2, 0.65 + 0.28 * reveal], [0.7, 0.52], [0.94, 0]),
    radius: S * 1.8 + 1.1,
  });

  // ---- 5. Sunlit Carapace Glints (`glints`): iridescent sparks snapping off the lifted lips throughout the hold.
  const glintCount = Math.round(fx.p.glints * fx.intensity);
  if (glintCount > 0) {
    fx.sprites({
      name: 'glints',
      sprite: 'spark',
      at: 0.18,
      emit: 0.52,
      count: glintCount,
      life: [0.28, 0.5],
      from: { shape: 'box', w: S * (0.3 + maxGap * 1.15), h: S * 0.9, at: [0, 0] },
      dir: Math.PI / 2,
      spread: Math.PI * 1.15,
      speed: calm ? [0.45, 0.95] : [0.9, 1.95],
      gravity: -2.0,
      drag: 2.5,
      size: flat ? [0.044, 0.068] : [0.052, 0.086],
      aspect: [1.5, 2.4],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.3], [0.2, 1], [0.76, 0.72], [1, 0.1]),
      alphaOver: pix ? undefined : fade(0.08, 0.34),
      color: ['core', 'accent', 'primary'],
      glow: 0.92,
    });
  }

  // ---- 6. Takeoff Grit & Dust (`grit`): dry flecks kicked outward and falling under gravity as the abdomen presses down.
  const gritCount = Math.round(fx.p.grit * fx.intensity);
  if (gritCount > 0) {
    fx.sprites({
      name: 'grit',
      sprite: 'shard',
      at: 0.13,
      emit: 0.4,
      count: gritCount,
      life: [0.36, 0.62],
      from: { shape: 'ring', r: S * 0.74, at: [0, -0.14 * S] },
      spread: 0.55,
      speed: calm ? [0.55, 1.1] : [1.0, 2.1],
      gravity: 4.8,
      drag: 2.7,
      spin: [-6, 6],
      size: flat ? [0.048, 0.074] : [0.056, 0.088],
      aspect: [1.1, 1.6],
      sizeOver: pix ? keys([0, 0.5], [0.18, 1], [0.76, 0.82], [1, 0]) : keys([0, 0.35], [0.18, 1], [0.76, 0.75], [1, 0.12]),
      alphaOver: pix ? undefined : fade(0.08, 0.32),
      color: ['secondary', 'primary', 'accent'],
      glow: 0.35,
    });
  }

  // Crisp carapace latch snap, wing cover sweep, and inner membrane shimmer chime.
  fx.sound('pop', { at: 0.15, volume: 0.38, pitch: 1.35 });
  fx.sound('whoosh', { at: 0.19, volume: 0.42, pitch: 1.15 });
  fx.sound('sparkle', { at: 0.36, volume: 0.32, pitch: 1.4 });
  if (!calm) {
    fx.feel({ at: 0.17, shake: 0.09, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'nature.beetles',
  title: 'Beetle Wing Covers',
  category: 'nature',
  kind: 'peel',
  objects: ['slit', 'covers'],
  use: 'Hard beetle wing covers part along a central seam as the abdomen presses down, lifting pale edges to reveal the dark slit and folded inner wings.',
  find: {
    en: [
      'beetle wings',
      'elytra',
      'wing covers',
      'beetle shell',
      'seam parting',
      'carapace open',
      'scarab',
      'insect takeoff',
      'beetles',
    ],
    zh: ['甲虫', '鞘翅', '虫壳裂开', '甲壳张开', '圣甲虫', '昆虫起飞'],
  },
  events: ['spawn', 'jump', 'enemy.alert'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  center: [0, -0.04],
  // At shellSize 1.75, seamGap 0.4, shellWidth 0.54, glints 40, grit 36: carapace, ground ring and falling grit stay inside 3.0 units.
  extentMax: 3.0,
  elemental: true,
  params: {
    seamGap: {
      default: 0.28,
      min: 0.12,
      max: 0.4,
      about: 'How far the two hard wing covers swing apart along the central seam, as a share of the shell quad.',
    },
    liftAngle: {
      default: 0.65,
      min: 0.2,
      max: 1.35,
      about: 'How brightly the pale inner lips lift into the light and widen the luminous seam rims.',
    },
    shellSize: {
      default: 1.15,
      min: 0.7,
      max: 1.75,
      about: 'Overall size of the beetle carapace, parting covers and ground pressure ring, in units.',
    },
    shellWidth: {
      default: 0.48,
      min: 0.32,
      max: 0.54,
      about: 'Width of each hard wing cover from slender click-beetle to broad scarab.',
    },
    wingReveal: {
      default: 0.75,
      min: 0.15,
      max: 1.4,
      about: 'How brightly the creased folds of the hidden wings catch the light inside the dark slit.',
    },
    openSpeed: {
      default: 1.0,
      min: 0.55,
      max: 1.8,
      about: 'How rapidly the seam parts from rear to head; higher values snap open earlier and hold longer.',
    },
    glints: {
      default: 18,
      min: 0,
      max: 40,
      about: 'Iridescent sunlit sparks snapping off the lifted cover lips and folded wings; 0 for none.',
    },
    grit: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Dry dust and grit flecks kicked outward by the abdomen press; 0 for none.',
    },
  },
  variants: {
    scarab: {
      about: 'A broad gilded scarab carapace with wide emerald-gold covers, bright wing folds and lively glints.',
      colors: ['#1fa86e', '#0d4a47', '#ffd659', '#fff8d4'],
      params: { shellWidth: 0.54, seamGap: 0.36, liftAngle: 1.15, wingReveal: 1.25, glints: 32, grit: 20 },
    },
    ember: {
      about: 'A rapid volcanic fire-beetle snap with crimson shells, blazing orange wing folds and heavy sparks.',
      colors: ['#d9381e', '#4d1424', '#ffb833', '#fff2cc'],
      speed: 1.2,
      params: { openSpeed: 1.65, seamGap: 0.38, wingReveal: 1.35, glints: 36, grit: 28 },
    },
    clickBeetle: {
      about: 'A slender cobalt click beetle snapping open with a tight seam, brisk grit kick and no pressure ring.',
      colors: ['#3c78d8', '#1c2b59', '#8ce8ff', '#eefbff'],
      params: { shellWidth: 0.32, shellSize: 0.9, seamGap: 0.18, openSpeed: 1.7, grit: 30, glints: 8 },
      parts: { pressure: { off: true } },
    },
    quietShell: {
      about: 'A slow jade carapace parting gently with soft wing folds and no sparks or grit.',
      colors: ['#6bbf8a', '#2e5c4a', '#d4f5b8', '#f5ffeb'],
      speed: 0.78,
      params: { openSpeed: 0.6, liftAngle: 0.45, shellSize: 1.35, glints: 0, grit: 0 },
    },
    twilightRim: {
      about: 'Blue twilight catches the edges of a dark indigo beetle shell as its wing covers ease apart.',
      colors: ['#372962', '#161d43', '#69baff', '#e3cbff'],
      speed: 0.8,
      glow: 0.55,
      params: {
        shellSize: 1.5, shellWidth: 0.53, seamGap: 0.12, openSpeed: 0.65,
        liftAngle: 1.25, wingReveal: 0.15, glints: 0, grit: 0,
      },
      parts: { pressure: { off: true } },
    },
  },
  source: 'beetles/seam-parting-gap',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
