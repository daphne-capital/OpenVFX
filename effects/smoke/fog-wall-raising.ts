import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { mistBrick, mistWallSeal, riverMistBed, tamarackFrame } from '../../shapes/smoke-fog-wall-raising.ts';

type Param =
  | 'brickCount'
  | 'brickThickness'
  | 'settleTime'
  | 'wallWidth'
  | 'wallHeight'
  | 'mistSwirl'
  | 'settlePuffs'
  | 'mistDrops';

/** Running-bond course layouts for 4..9 mist bricks so every course spans the full tamarack frame cleanly. */
const COURSE_LAYOUTS: Readonly<Record<number, readonly number[]>> = {
  4: [2, 2],
  5: [3, 2],
  6: [2, 2, 2],
  7: [2, 3, 2],
  8: [3, 2, 3],
  9: [3, 3, 3],
};

/**
 * Tamarack mistbrick wall raising: blocks of river mist rise course by course out of a low cloud bed into a mortised
 * tamarack timber frame, settle with soft vapour puffs, and seal into a solid pale wall. `calm` keeps the same craft
 * story with gentle unhurried lift, lighter swirl and no camera shake.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const count = Math.max(4, Math.min(9, Math.round(fx.p.brickCount)));
  const courses = COURSE_LAYOUTS[count] ?? [2, 3, 2];
  const rows = courses.length;

  const thickness = fx.p.brickThickness;
  const settle = calm ? Math.min(0.46, fx.p.settleTime * 1.15) : fx.p.settleTime;
  const W = fx.p.wallWidth;
  const effH = fx.p.wallHeight * (0.8 + 0.2 * thickness);
  const swirl = calm ? fx.p.mistSwirl * 0.45 : fx.p.mistSwirl;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const k = Math.sqrt(fx.intensity);

  // Guard hot core highlights when a game recolours a single part so a one-colour restyle never washes out.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const wallCY = 0.06;
  const frameQuadW = ((W * 0.5) / 0.68) * k;
  const frameQuadH = ((effH * 0.5) / 0.68) * k;
  const innerHalfW = frameQuadW * 0.615;
  const innerHalfH = frameQuadH * 0.615;
  const sillY = wallCY - innerHalfH;

  // ---- 1. Low billowing river cloud bed hugging the foot of the sill from which mistbricks are cut.
  const bedDur = 1.24;
  const bedW = frameQuadW * 1.06;
  const bedH = Math.min(0.82, effH * 0.42) * k;
  const bedScaleX = keys([0, 0.35], [0.16, 1], [0.76, 1.03], [0.96, 0], [1, 0]);
  const bedScaleY = keys([0, 0.25], [0.18, 1], [0.76, 0.92], [0.96, 0], [1, 0]);
  fx.shape(riverMistBed, {
    name: 'mistBed',
    dur: bedDur,
    pos: [0, sillY - bedH * 0.08],
    size: [(u) => bedW * bedScaleX(u), (u) => bedH * bedScaleY(u)],
    color: 'primary',
    color2: own('mistBed') ? 'secondary' : 'accent',
    color3: hot('mistBed'),
    alpha: flat ? 1 : keys([0, 0], [0.12, 0.92], [0.74, 0.8], [1, 0]),
    glow: soft ? 0.62 : 0,
    p: {
      swirl,
      bloom: soft ? 0.62 : 0,
    },
  });

  // ---- 2. Staggered river-mist bricks lifted one by one from the cloud bed into the tamarack courses.
  const staggerSpan = Math.max(0.28, 0.5 - 0.14 * settle);
  const rowH = (innerHalfH * 2) / rows;
  const brickYFit = 0.72 + 0.26 * thickness;

  let brickIdx = 0;
  const firstLandAt = 0.06 + settle;
  let lastLandAt = 0.65;

  for (let r = 0; r < rows; r += 1) {
    const cols = courses[r] ?? 2;
    const cellW = (innerHalfW * 2) / cols;
    const targetY = sillY + (r + 0.5) * rowH;

    for (let c = 0; c < cols; c += 1) {
      const idx = brickIdx;
      brickIdx += 1;

      const frac = count > 1 ? idx / (count - 1) : 0;
      const brickAt = 0.06 + frac * staggerSpan;
      const landAt = brickAt + settle;
      if (landAt > lastLandAt) lastLandAt = landAt;

      const endAt = Math.min(1.24, Math.max(landAt + 0.24, 1.22 - r * 0.025));
      const brickDur = endAt - brickAt;
      const settleU = Math.min(0.68, settle / brickDur);

      const targetX = -innerHalfW + (c + 0.5) * cellW;
      const startX = targetX * 0.84;
      const startY = calm ? targetY - rowH * 0.55 : sillY - rowH * 0.22;

      // Brick quad sized so its chamfered box (+/-0.66, +/-0.62) fills the slot snugly with crisp mortar seams.
      const qW = (cellW * 0.485) / 0.66;
      const qH = ((rowH * 0.47 * Math.min(1.06, brickYFit)) / 0.62);

      const liftT = (u: number): number => ease.outCubic(clamp01(u / Math.max(settleU, 0.05)));
      // Gentle cushioned settle bounce as the mist brick seats onto its course.
      const cushion = (u: number): number => {
        if (calm || u < settleU * 0.82) return 0;
        const t = clamp01((u - settleU * 0.82) / Math.max(0.18, 0.24));
        return -Math.sin(t * Math.PI) * (1 - t) * rowH * 0.14;
      };
      // Hold bricks full-size while wallSeal sweeps across, then gently melt downward into the river mist.
      const closeScaleX = keys([0, 0.35], [0.08, 1], [0.89, 1], [0.99, 0], [1, 0]);
      const closeScaleY = keys([0, 0.35], [0.08, 1], [0.87, 1], [0.98, 0], [1, 0]);
      const meltDrop = (u: number): number => -rowH * 0.32 * ease.in(clamp01((u - 0.87) / 0.12));
      const squashY = (u: number): number => {
        const base = closeScaleY(u);
        if (calm || u < settleU * 0.82 || u > settleU + 0.22) return base;
        const t = clamp01((u - settleU * 0.82) / 0.22);
        return base * (1 - 0.14 * Math.sin(t * Math.PI));
      };
      const stretchX = (u: number): number => {
        const base = closeScaleX(u);
        if (calm || u < settleU * 0.82 || u > settleU + 0.22) return base;
        const t = clamp01((u - settleU * 0.82) / 0.22);
        return base * (1 + 0.08 * Math.sin(t * Math.PI));
      };

      const sealPulse = (u: number): number => {
        const settleFlash = Math.exp(-Math.pow((u - settleU) / 0.09, 2)) * 0.85;
        const wallLock = Math.exp(-Math.pow((u - 0.78) / 0.12, 2)) * 0.7;
        return clamp01(settleFlash + wallLock);
      };

      fx.shape(mistBrick, {
        name: 'mistBricks',
        at: brickAt,
        dur: brickDur,
        pos: (u) => {
          const lt = liftT(u);
          return [startX + (targetX - startX) * lt, startY + (targetY - startY) * lt + cushion(u) + meltDrop(u)];
        },
        size: [(u) => qW * stretchX(u), (u) => qH * squashY(u)],
        color: 'primary',
        color2: own('mistBricks') ? 'secondary' : 'accent',
        color3: hot('mistBricks'),
        alpha: flat ? 1 : keys([0, 0], [0.12, 0.94], [0.8, 0.92], [1, 0]),
        glow: soft ? 0.44 : 0,
        p: {
          swirl,
          seal: sealPulse,
          seed: idx * 1.37 + r * 0.9,
          bloom: soft ? 0.46 : 0,
        },
      });
    }
  }

  // ---- 2b. Soft buoyant vapour puffs & condensed mist beads emitted across the brick courses as they settle.
  const settleWindow = Math.max(0.24, Math.min(0.62, lastLandAt - firstLandAt + 0.04));
  const puffStart = Math.min(0.48, Math.max(0.14, firstLandAt - 0.02));
  const particleMaxLife = Math.max(0.2, Math.min(0.38, 1.38 - (puffStart + settleWindow)));

  if (fx.p.settlePuffs >= 1) {
    const puffCount = Math.max(1, Math.round(fx.p.settlePuffs * fx.intensity));
    fx.sprites({
      name: 'settlePuffs',
      sprite: 'puff',
      at: puffStart,
      count: puffCount,
      emit: settleWindow,
      life: [particleMaxLife * 0.55, particleMaxLife],
      from: { shape: 'box', w: innerHalfW * 1.9, h: innerHalfH * 1.55, at: [0, wallCY] },
      dir: Math.PI / 2,
      spread: 2.7,
      speed: calm ? [0.35, 0.85] : [0.75, 1.75],
      gravity: calm ? -0.9 : -2.05,
      drag: 2.4,
      size: flat ? [0.065, 0.115] : [0.095, 0.175],
      sizeOver: keys([0, 0.45], [0.25, 1], [0.76, 1.15], [1, 0]),
      alphaOver: flat ? undefined : fade(0.12, 0.42),
      color: own('settlePuffs') ? ['primary', 'secondary'] : ['core', 'accent'],
      glow: soft ? 0.55 : 0,
    });
  }

  if (fx.p.mistDrops >= 1) {
    const dropCount = Math.max(1, Math.round(fx.p.mistDrops * fx.intensity));
    fx.sprites({
      name: 'mistDrops',
      sprite: 'mote',
      at: puffStart + 0.02,
      count: dropCount,
      emit: settleWindow,
      life: [particleMaxLife * 0.55, particleMaxLife],
      from: { shape: 'box', w: innerHalfW * 1.9, h: innerHalfH * 1.55, at: [0, wallCY] },
      dir: -Math.PI / 2,
      spread: 1.5,
      speed: calm ? [0.2, 0.55] : [0.35, 1.1],
      gravity: calm ? 2.0 : 4.2,
      drag: 1.3,
      size: flat ? [0.032, 0.056] : [0.044, 0.078],
      sizeOver: keys([0, 0.4], [0.2, 1], [0.78, 0.8], [1, 0]),
      alphaOver: flat ? undefined : fade(0.1, 0.36),
      color: own('mistDrops') ? ['primary', 'secondary'] : ['accent', 'core'],
      glow: soft ? 0.72 : 0.15,
    });
  }

  // ---- 3. Luminous mortar seal sweep fusing the completed courses into a solid pale mist wall (ends before bricks melt).
  const sealAt = Math.min(0.78, Math.max(0.4, lastLandAt - 0.08));
  const sealDur = Math.max(0.24, 1.08 - sealAt);
  const sealScale = flat ? keys([0, 0.96], [0.12, 1], [0.88, 1], [0.99, 0], [1, 0]) : keys([0, 0.98], [0.2, 1], [1, 1.01]);
  fx.shape(mistWallSeal, {
    name: 'wallSeal',
    at: sealAt,
    dur: sealDur,
    pos: [0, wallCY],
    size: [(u) => (innerHalfW / 0.64) * sealScale(u), (u) => (innerHalfH / 0.64) * sealScale(u)],
    color: 'primary',
    color2: own('wallSeal') ? 'secondary' : 'accent',
    color3: hot('wallSeal'),
    alpha: flat ? 1 : keys([0, 0], [0.14, 0.88], [0.76, 0.65], [1, 0]),
    glow: soft ? 0.56 : 0,
    p: {
      sweep: keys([0, 0], [0.8, 1], [0.96, 1.12], [1, 1.15]),
      courses: rows,
      bloom: soft ? 0.58 : 0,
    },
  });

  // ---- 4. Sturdy mortised tamarack timber frame holding the mist-brick wall (folds straight down onto the ground sill).
  const frameDur = 1.38;
  const frameReveal = keys([0, 0.06], [0.16, 1], [0.88, 1], [0.96, 0.02], [1, 0]);
  const frameScale = flat ? keys([0, 0.9], [0.12, 1], [0.94, 1], [1, 0]) : keys([0, 0.94], [0.14, 1], [1, 1]);
  fx.shape(tamarackFrame, {
    name: 'tamarackFrame',
    dur: frameDur,
    pos: (u) => [0, wallCY - frameQuadH * 0.68 * (1 - frameScale(u))],
    size: [(u) => frameQuadW * frameScale(u), (u) => frameQuadH * frameScale(u)],
    color: own('tamarackFrame') ? 'primary' : 'secondary',
    color2: own('tamarackFrame') ? 'secondary' : 'accent',
    color3: hot('tamarackFrame'),
    alpha: flat ? 1 : keys([0, 0.45], [0.12, 1], [0.88, 0.94], [1, 0]),
    glow: soft ? 0.44 : 0,
    p: {
      thick: 0.056,
      reveal: frameReveal,
      bloom: soft ? 0.44 : 0,
    },
  });

  // ---- 5. Dynamic wall glow light, subtle construction thud & vapour chime audio.
  fx.light({
    name: 'wallLight',
    dur: 1.38,
    pos: [0, wallCY],
    color: 'primary',
    intensity: keys([0, 0], [0.22, 0.9], [0.68, 1.55], [0.84, 1.2], [1, 0]),
    radius: (2.2 + W * 0.85) * k,
  });

  fx.feel(calm ? { hitstop: 0 } : { shake: 0.07, at: Math.min(0.95, lastLandAt) });
  fx.sound('whoosh', { volume: 0.52 });
  fx.sound('pop', { at: 0.18, volume: 0.45 });
  fx.sound('shield', { at: Math.min(0.95, lastLandAt), volume: 0.58 });
  fx.sound('sparkle', { at: sealAt, volume: 0.48 });
}

export default defineEffect({
  id: 'smoke.fog-wall-raising',
  title: 'Fog Wall Raising',
  category: 'smoke',
  kind: 'fog',
  objects: ['tamarackFrame'],
  use: 'Cut blocks of pale river mist rise course by course out of a low cloud bed into a mortised tamarack timber frame, settling with soft vapour puffs before sealing into a solid pale fog wall.',
  find: {
    en: ['fog wall', 'mist brick', 'smoke wall', 'mist wall raising', 'vapour barrier', 'tamarack frame', 'cloud wall', 'fog barrier'],
    zh: ['雾墙升起', '迷雾砖墙', '烟雾屏障', '雾气结界', '云雾筑墙'],
  },
  events: ['spell.cast', 'spawn'],
  timing: 'once',
  duration: 1.45,
  extent: 2.05,
  center: [0, 0.04],
  extentMax: 3.45,
  elemental: true,
  source: 'fog-wall-raising/tamarack-mistbrick-course',
  params: {
    brickCount: {
      default: 7,
      min: 4,
      max: 9,
      about: 'Number of cut river-mist bricks stacked across the tamarack courses; rounded to a whole number.',
    },
    brickThickness: {
      default: 1.0,
      min: 0.55,
      max: 1.55,
      about: 'Plumpness and vertical depth of each cut mist brick course.',
    },
    settleTime: {
      default: 0.28,
      min: 0.12,
      max: 0.46,
      about: 'Time each lifted mist brick takes to glide up from the cloud bed and cushion into its course, in seconds.',
    },
    wallWidth: {
      default: 2.35,
      min: 1.45,
      max: 3.15,
      about: 'Horizontal span of the tamarack timber frame and mist-brick wall, in units.',
    },
    wallHeight: {
      default: 1.65,
      min: 1.0,
      max: 2.3,
      about: 'Total vertical height of the raised fog wall and timber posts, in units.',
    },
    mistSwirl: {
      default: 1.0,
      min: 0.2,
      max: 1.8,
      about: 'Strength of the swirling internal vapour grain and billowing fog edges on each brick.',
    },
    settlePuffs: {
      default: 22,
      min: 0,
      max: 44,
      about: 'Soft buoyant vapour puffs breathed outward as each mist brick cushions into place; 0 for none.',
    },
    mistDrops: {
      default: 18,
      min: 0,
      max: 38,
      about: 'Fine condensed river-mist beads falling gently off the fresh brick seams; 0 for none.',
    },
  },
  variants: {
    riverDawn: {
      about: 'Cool morning river-mist bricks in pearl and slate-blue rising cleanly inside a warm cedar tamarack frame.',
      colors: ['#b8d8eb', '#8a5a36', '#e6f7ff'],
      params: { brickCount: 7, settleTime: 0.34, mistSwirl: 1.15 },
    },
    lanternKiln: {
      about: 'Warm lantern-baked mist courses glowing amber-gold inside dark timber posts with thick plump bricks and rising steam.',
      colors: ['#ffbf69', '#7a3b1e', '#fff0b8'],
      speed: 0.82,
      params: { brickThickness: 1.42, wallHeight: 1.95, settleTime: 0.38, settlePuffs: 38 },
    },
    frostCourse: {
      about: 'Brisk winter-weir frost bricks snapping quickly into nine crisp glacier-cyan courses with heavy condensed droplets.',
      colors: ['#7ce8ff', '#28559a', '#e8fdff'],
      speed: 1.24,
      params: { brickCount: 9, settleTime: 0.14, brickThickness: 0.82, mistDrops: 34 },
    },
    quietWeir: {
      about: 'A low, compact river-bank fog screen of four slender mist bricks with calm swirl and no loose puffs or drops.',
      colors: ['#9cc5c9', '#4a6b73', '#d9f2f0'],
      params: { brickCount: 4, wallWidth: 1.7, wallHeight: 1.15, mistSwirl: 0.35, settlePuffs: 0, mistDrops: 0 },
      parts: { settlePuffs: { off: true }, mistDrops: { off: true } },
    },
    lowRiverFog: {
      about: 'A shallow bank of cool silver mist spreads slowly over the river and fades away.',
      colors: ['#8ba7b4', '#bccfd5', '#dcebef'],
      speed: 0.35,
      glow: 0.12,
      params: { wallWidth: 3.15, wallHeight: 1.15, mistSwirl: 1.5, settlePuffs: 0, mistDrops: 0 },
      parts: {
        mistBed: { off: false, colors: ['#8ba7b4', '#bccfd5'] },
        mistBricks: { off: true },
        tamarackFrame: { off: true },
        wallSeal: { off: true },
        wallLight: { off: true },
      },
    },
    clayBricks: {
      about: 'Terracotta clay bricks stacking in staggered courses into a freestanding masonry wall with dry mortar dust and no fog bed or timber frame.',
      colors: ['#c25634', '#6b2916', '#d9c2a7'],
      glow: 0,
      speed: 1.0,
      params: {
        brickCount: 8,
        brickThickness: 1.0,
        settleTime: 0.22,
        wallWidth: 2.65,
        wallHeight: 1.4,
        mistSwirl: 0.2,
        settlePuffs: 12,
        mistDrops: 0,
      },
      parts: {
        mistBed: { off: true },
        tamarackFrame: { off: true },
        wallSeal: { off: true },
        mistDrops: { off: true },
        wallLight: { off: true },
        mistBricks: { colors: ['#c25634', '#6b2916', '#e09a72'] },
        settlePuffs: { colors: ['#d9c2a7', '#9c7e62'], size: 0.85 },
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
