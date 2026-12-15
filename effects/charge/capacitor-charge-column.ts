import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { capacitorColumn, dielectricDrop } from '../../shapes/charge-capacitor-charge-column.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'dropSize' | 'fillGlow' | 'columnHeight' | 'columnWidth' | 'poolDepth' | 'ticks' | 'bubbles' | 'splashDrops';

const DUR = 1.4;

/** Both normal and reduced-motion versions share one builder so they stay aligned. */
function make(fx: Fx<Param>, calm: boolean): void {
  const H = fx.p.columnHeight;
  const W = fx.p.columnWidth;
  const dropS = fx.p.dropSize;
  const fillGlow = fx.p.fillGlow;
  const poolDepth = fx.p.poolDepth;
  const ticks = Math.round(fx.p.ticks);
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const seed = fx.rand.next();
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Upright glass column sits on y = 0, centred at [0, H].
  // Inside capacitorColumn, cavity spans uv.y from -0.725 to +0.725, and nozzle sits at uv.y = +0.72.
  const colQuadW = W / 0.54;
  const colQuadH = H / 0.87;
  const colY = H;
  const nozzleY = colY + 0.68 * colQuadH;
  const baseY = colY - 0.7 * colQuadH;
  const poolTopY = baseY + poolDepth * 1.44 * colQuadH;

  // Timeline milestones (u in 0..1 of DUR = 1.4 s):
  //   0.00..0.12: glass column settles open cleanly
  //   0.04..0.18: single glowing bead swells at top nozzle and lets go with a soft tick
  //   0.18..0.44: bead falls straight down through the clear fluid (quadratic gravity acceleration)
  //   0.44..0.64: bead strikes base -> splash crown + spreading glowing pool + rising micro-bubbles
  //   0.64..0.82: energized base pool holds glowing steadily
  //   0.82..0.95: clean close to zero (zero ghosts in toon/pixel)
  const dropStart = 0.04;
  const releaseU = 0.18;
  const hitU = 0.44;
  const holdEnd = 0.8;

  const colScale = (u: number): number => {
    if (u < 0.11) return 0.35 + 0.65 * ease.outBack(u / 0.11);
    if (u <= holdEnd) return 1;
    const s = 1 - ease.in(clamp01((u - holdEnd) / (0.94 - holdEnd)));
    if (flat && s < 0.24) return 0;
    return s;
  };
  const colAlpha = flat ? 1 : keys([0, 0], [0.09, 1], [holdEnd, 1], [0.95, 0]);

  const poolFill = (u: number): number => {
    if (u < hitU) return 0;
    return poolDepth * ease.outCubic(clamp01((u - hitU) / 0.2));
  };
  const poolSpread = (u: number): number => {
    if (u < hitU) return 0;
    return ease.outCubic(clamp01((u - hitU) / 0.18));
  };
  const poolRipple = (u: number): number => {
    if (u < hitU) return 0;
    const t = clamp01((u - hitU) / 0.34);
    return (1 - t) * Math.sin(t * Math.PI * 3);
  };

  const coolAccent = fx.look.backdrop === 'light' ? 'accent' : (['core', 'accent', 'primary'] as const);
  const dropPaint = flat || fx.look.backdrop === 'light'
    ? (['primary', 'primary', 'secondary'] as const)
    : (['core', 'primary', 'secondary'] as const);

  // ---- Soft base charge bloom lighting the lower glass column after impact (soft themes only).
  if (soft) {
    fx.shape(glow, {
      name: 'halo', dur: DUR, pos: [0, baseY + 0.35 * H],
      size: [1.55 * W + 0.35, 0.85 * H],
      color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => {
        if (u < hitU - 0.02) return 0;
        const rise = ease.outCubic(clamp01((u - hitU) / 0.16));
        const fadeOut = 1 - ease.in(clamp01((u - holdEnd) / (0.95 - holdEnd)));
        return 0.46 * clamp01(fillGlow * 0.78) * rise * fadeOut;
      },
      p: { power: 1.75 },
    });
  }

  // ---- Glass capacitor column with electrode end-caps, graduated ticks & spreading base pool.
  fx.shape(capacitorColumn, {
    name: 'column', dur: DUR, pos: [0, colY],
    size: [(u) => colQuadW * colScale(u), (u) => colQuadH * colScale(u)],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.38 : 0.1,
    alpha: colAlpha,
    p: { fill: poolFill, spread: poolSpread, glow: fillGlow, ticks, ripple: poolRipple, seed },
  });

  // ---- Hero falling bead of glowing dielectric liquid: swells at nozzle, falls with t^2 gravity, merges at base.
  const beadDur = (hitU + 0.08 - dropStart) * DUR;
  const beadSize = 0.46 * Math.min(W * 1.45, 0.78) * dropS;
  const dropPos = (u: number): [number, number] => {
    const rel = (releaseU - dropStart) / (hitU + 0.08 - dropStart);
    const imp = (hitU - dropStart) / (hitU + 0.08 - dropStart);
    if (u < rel) {
      const s = ease.in(u / rel);
      return [0, nozzleY - 0.08 * s];
    }
    if (u < imp) {
      const f = (u - rel) / (imp - rel);
      // Quadratic free-fall acceleration under gravity through the clear fluid.
      const y = nozzleY - 0.08 + (baseY - (nozzleY - 0.08)) * (f * f);
      return [0, y];
    }
    return [0, baseY + 0.03];
  };
  const dropStretch = (u: number): number => {
    const rel = (releaseU - dropStart) / (hitU + 0.08 - dropStart);
    const imp = (hitU - dropStart) / (hitU + 0.08 - dropStart);
    if (u < rel) return 0.75 + 0.35 * (u / rel);
    if (u < imp) return 1.05 + 0.48 * ease.out((u - rel) / (imp - rel));
    return Math.max(0.45, 1.2 - 0.9 * ((u - imp) / (1 - imp)));
  };
  const dropSquash = (u: number): number => {
    const imp = (hitU - dropStart) / (hitU + 0.08 - dropStart);
    if (u < imp) return 1;
    return 1 + 0.95 * ease.out((u - imp) / (1 - imp));
  };
  const dropScale = (u: number): number => {
    const rel = (releaseU - dropStart) / (hitU + 0.08 - dropStart);
    const imp = (hitU - dropStart) / (hitU + 0.08 - dropStart);
    if (u < rel) return 0.38 + 0.62 * ease.out(u / rel);
    if (u < imp) return 1;
    const s = 1 - ease.in((u - imp) / (1 - imp));
    return flat && s < 0.25 ? 0 : s;
  };
  fx.shape(dielectricDrop, {
    name: 'drop', at: dropStart * DUR, dur: beadDur,
    pos: dropPos, size: (u) => beadSize * dropScale(u),
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0.95,
    alpha: flat ? 1 : keys([0, 0], [0.08, 1], [0.84, 1], [1, 0]),
    p: { stretch: dropStretch, squash: dropSquash, glow: fillGlow },
  });

  // ---- Soft tick flare right at the top dropper nozzle as the bead lets go.
  const tickAt = releaseU * DUR;
  fx.sprites({
    name: 'tickFlash', at: tickAt, sprite: 'flare', count: Math.max(3, Math.round(5 * k)), emit: 0.04,
    life: [0.16, 0.26], from: { shape: 'point', at: [0, nozzleY] }, speed: [0.16, 0.45], drag: 3.5,
    size: [0.11 * dropS, 0.19 * dropS], sizeOver: pix ? keys([0, 0.5], [0.3, 1], [1, 0]) : bump(0.3),
    alphaOver: pix ? undefined : bump(0.3), spin: calm ? 0 : [-1.8, 1.8],
    color: coolAccent, glow: 1,
  });
  fx.sprites({
    name: 'tickFlash', at: tickAt, sprite: 'spark', count: Math.max(3, Math.round(5 * k)), emit: 0.03,
    life: [0.12, 0.2], from: { shape: 'point', at: [0, nozzleY] }, speed: [0.6, 1.4], drag: 4.5,
    size: [0.038, 0.062], aspect: [2.0, 3.4], sizeOver: fall(0.3), alphaOver: pix ? undefined : fall(0.45),
    color: coolAccent, glow: 1,
  });

  // ---- Impact splash droplets (real positive gravity) & base charge ring when the drop hits the floor.
  const hitAt = hitU * DUR;
  const ringReach = W * (1.75 + 0.25 * dropS);
  if (flat) {
    fx.shape(solidRing, {
      name: 'splash', space: 'ground', at: hitAt, dur: 0.34, pos: [0, baseY],
      size: [ringReach, ringReach * 0.55], color: 'accent', color2: 'primary', glow: 0,
      p: { radius: ramp(0.28, 0.94, ease.outCubic), width: ramp(0.14 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'splash', space: 'ground', at: hitAt, dur: 0.38, pos: [0, baseY],
      size: [ringReach * 1.2, ringReach * 0.65], color: 'accent', color2: 'core', glow: 0.9,
      alpha: keys([0, 0], [0.14, 0.9], [1, 0]),
      p: { radius: ramp(0.24 / 1.2, 0.92 / 1.2, ease.outCubic), width: ramp(0.14 / 1.2, 0.025 / 1.2, ease.out) },
    });
  }
  if (fx.p.splashDrops > 0) {
    fx.sprites({
      name: 'splash', at: hitAt, sprite: 'drop', count: fx.p.splashDrops * n, emit: 0.04,
      life: [0.24, 0.4], from: { shape: 'line', from: [-0.36 * W, baseY + 0.06], to: [0.36 * W, baseY + 0.06] },
      dir: Math.PI / 2, spread: 1.05, speed: [1.2 * Math.sqrt(H), 2.2 * Math.sqrt(H)], gravity: 7.4, drag: 0.7,
      size: [0.042 * Math.sqrt(dropS), 0.07 * Math.sqrt(dropS)], aspect: [1.1, 1.4], rot: 'velocity',
      sizeOver: pix ? keys([0, 0.6], [0.2, 1], [0.8, 0.75], [1, 0]) : fall(0.45),
      alphaOver: pix ? undefined : fall(0.5),
      color: dropPaint, glow: 0.95,
    });
  }

  // ---- Luminescent micro-bubbles rising buoyantly (real negative gravity) from the glowing base pool.
  // All bubbles finish cleanly before the glass column begins closing (by ~1.18 s) so zero specks linger.
  if (fx.p.bubbles > 0) {
    fx.sprites({
      name: 'bubbles', at: hitAt + 0.03, sprite: 'mote', count: fx.p.bubbles * n, emit: 0.22,
      life: [0.22, 0.34], from: { shape: 'box', w: 0.74 * W, h: 0.16 * H, at: [0, (baseY + poolTopY) * 0.5] },
      dir: Math.PI / 2, spread: 0.36, speed: [0.38 * H, 0.8 * H], gravity: -2.6, drag: 0.85,
      size: [0.046, 0.078],
      sizeOver: pix ? keys([0, 0.45], [0.18, 1], [0.76, 0.75], [1, 0]) : keys([0, 0.3], [0.18, 1], [0.8, 0.7], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.1, 0.32),
      wobble: calm ? undefined : { amp: 0.05 * W, freq: 2.2 },
      color: coolAccent, glow: 0.95,
    });
  }

  // ---- Dynamic bench light blooming warmly at the base of the column when the pool lights up.
  fx.light({
    name: 'light', dur: DUR, pos: [0, baseY + 0.4 * H], color: 'primary', radius: 2.8 * H + 0.8,
    intensity: (u) => {
      if (u < hitU) return 0.18 * ease.out(clamp01(u / 0.15));
      const rise = 0.25 + 0.95 * ease.outCubic(clamp01((u - hitU) / 0.16));
      const out = 1 - ease.in(clamp01((u - holdEnd) / (0.95 - holdEnd)));
      return rise * out * clamp01(fillGlow * 0.8);
    },
  });

  // ---- Soft release tick at the nozzle and warm resonant charge hum as the base pool lights.
  fx.sound('pop', { at: tickAt, volume: 0.36, pitch: 1.45 });
  fx.sound('charge', { at: hitAt, volume: 0.45, pitch: 1.05 });
  if (!calm) {
    fx.feel({ at: hitAt, shake: 0.03 * clamp01(dropS * 0.8), zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'charge.capacitor-charge-column',
  title: 'Capacitor Charge Column',
  category: 'charge',
  use: 'A glowing bead of dielectric liquid drops from the top nozzle of a narrow graduated glass capacitor column, splashing into a rising luminous pool at the base.',
  find: {
    en: ['capacitor', 'charge column', 'glass tube', 'dielectric drop', 'liquid charge', 'lab gauge', 'meter fill', 'amber drop', 'energy column'],
    zh: ['电容充能', '玻璃充能柱', '液滴充能', '能量管', '介质液柱', '刻度管'],
  },
  events: ['ui.ready'],
  timing: 'once',
  duration: DUR,
  extent: 2.15,
  center: [0, 1.65],
  // At columnHeight 2.5, columnWidth 0.78 and dropSize 1.75, tube, splash ring and bubbles fit within 4.1 units.
  extentMax: 4.1,
  elemental: true,
  source: 'capacitor-charge-column/dielectric-first-drop',
  params: {
    dropSize: { default: 1, min: 0.5, max: 1.75, about: 'Size of the detaching dielectric liquid bead and its impact crown splash.' },
    fillGlow: { default: 1, min: 0.35, max: 2, about: 'Brightness and upward glow spread of the energized liquid pool at the base.' },
    columnHeight: { default: 1.65, min: 1, max: 2.5, about: 'Half-height of the upright glass capacitor column in units.' },
    columnWidth: { default: 0.48, min: 0.3, max: 0.78, about: 'Half-width of the narrow glass column and its electrode end-caps in units.' },
    poolDepth: { default: 0.32, min: 0.14, max: 0.58, about: 'How high the glowing base pool settles inside the column after impact.' },
    ticks: { default: 8, min: 4, max: 14, about: 'Number of graduated charge-scale tick marks etched along the glass column; rounded to a whole number.' },
    bubbles: { default: 14, min: 0, max: 34, about: 'Tiny luminescent micro-bubbles rising from the glowing base pool after impact; 0 for none.' },
    splashDrops: { default: 10, min: 0, max: 26, about: 'Crown splash droplets tossed up when the falling bead hits the base; 0 for none.' },
  },
  variants: {
    amberBench: {
      about: 'A warm laboratory dielectric bench cell: glowing amber bead and pool, brass end-caps and crisp cyan scale ticks.',
      colors: ['#ffb224', '#8c3b0e', '#5ce6ff'],
      params: { dropSize: 1.25, fillGlow: 1.4, poolDepth: 0.42, bubbles: 20 },
    },
    overcharge: {
      about: 'A tall high-voltage plasma capacitor: electric cyan-violet surge, deep fill pool, heavy splash crown and brisk bubble climb.',
      colors: ['#45e8ff', '#4b22a8', '#ff5ce8'], speed: 1.2,
      params: { columnHeight: 2.25, dropSize: 1.5, fillGlow: 1.85, poolDepth: 0.54, splashDrops: 22, bubbles: 30 },
    },
    microCell: {
      about: 'A compact benchtop test cell: short narrow tube, delicate small bead, minimal splash and quiet hum.',
      params: { columnHeight: 1.15, columnWidth: 0.34, dropSize: 0.65, poolDepth: 0.22, splashDrops: 4, bubbles: 6 }, volume: 0.6,
    },
    acidCell: {
      about: 'A glowing chemical electrolyte column: vivid acid-green liquid bead dropping slowly into a wide fourteen-tick tube with no splash drops.',
      colors: ['#80ff2e', '#1d6b14', '#d8ff6e'], speed: 0.82,
      params: { columnWidth: 0.66, ticks: 14, fillGlow: 1.55, splashDrops: 0, bubbles: 24 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
