import { bump, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { iceFootprint, printFrostRime, snowDriftBed } from '../../shapes/creeping-ice-prints.ts';

type Params =
  | 'steps'
  | 'stride'
  | 'printSize'
  | 'rimeReach'
  | 'rimeDensity'
  | 'creepTime'
  | 'snowKick'
  | 'coldMist';

const UP = Math.PI / 2;
const DURATION = 2.7;
const MELT_END = 2.38;

/** Shared builder for normal and reduced-motion (`calm`) plays so both versions stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const steps = Math.max(2, Math.round(fx.p.steps));
  const stride = fx.p.stride;
  const printSize = fx.p.printSize;
  const rimeReach = fx.p.rimeReach;
  const rimeDensity = fx.p.rimeDensity;
  const creepTime = fx.p.creepTime;
  const n = fx.intensity;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const solid = flat ? 1 : 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const trackHalf = 0.5 * (steps - 1) * stride;
  const meltStart = Math.max(creepTime + 0.36, 1.56);

  // ---- 1. Scenery object: wind-sculpted snowdrift ground bed along the creeping path (hidden when objects: false).
  const bedW = trackHalf + printSize * 1.12 + 0.36;
  const bedH = printSize * 1.52 + 0.36;
  fx.shape(snowDriftBed, {
    name: 'snowBed',
    space: 'ground',
    at: 0,
    dur: MELT_END,
    size: [(u) => (u >= 0.98 ? 0 : bedW), (u) => (u >= 0.98 ? 0 : bedH)],
    color: 'primary',
    color2: 'secondary',
    color3: hot('snowBed'),
    glow: 0,
    alpha: 1,
    p: {
      life: (u) => {
        const t = u * MELT_END;
        if (t < 0.1) return flat ? 0.85 + 0.15 * ease.out(t / 0.1) : ease.out(t / 0.1);
        const mStart = meltStart + 0.08;
        if (t <= mStart) return 1;
        const x = Math.min(1, (t - mStart) / Math.max(0.2, MELT_END - mStart - 0.06));
        return Math.max(0, 1 - ease.inOut(x));
      },
      solid,
      phase,
    },
  });

  // Precompute alternating left/right footprint positions and timings along +x.
  const rimeQuad = printSize * (0.95 + 0.58 * rimeReach);
  const printQuad = printSize * 0.95;
  const snowPerStep = fx.p.snowKick > 0 ? Math.max(1, Math.round((fx.p.snowKick * (calm ? 0.45 : 1) * n) / Math.sqrt(steps * 0.5))) : 0;
  const glintsPerStep = Math.max(2, Math.round((2.8 + 1.5 * rimeDensity) * (calm ? 0.55 : 1) * k));

  for (let i = 0; i < steps; i += 1) {
    const frac = steps > 1 ? i / (steps - 1) : 0.5;
    const x = -trackHalf + i * stride;
    const side = i % 2 === 0 ? 1 : -1;
    const y = side * printSize * 0.44;
    const rot = side * 0.1 + fx.rand.range(-0.04, 0.04);
    const stepPhase = (phase + i * 0.237) % 1;

    const stepAt = 0.04 + frac * Math.max(0.24, creepTime - 0.14);
    const stepDur = Math.max(0.45, MELT_END - stepAt);
    const stepMeltStart = Math.min(MELT_END - 0.42, meltStart + frac * 0.12);
    const stepMeltEnd = MELT_END - 0.12 - (1 - frac) * 0.06;

    const rimeAt = stepAt + 0.05;
    const rimeDur = Math.max(0.4, MELT_END - rimeAt);
    const rimeSpreadDur = 0.42;

    // ---- 2. Creeping dendritic frost rime radiating outward from around each footprint.
    fx.shape(printFrostRime, {
      name: 'frostRime',
      space: 'ground',
      at: rimeAt,
      dur: rimeDur,
      pos: [x, y],
      size: (u) => (u >= 0.975 ? 0 : rimeQuad),
      rot: rot * 0.5,
      color: 'accent',
      color2: 'primary',
      color3: hot('frostRime'),
      glow: soft ? 0.44 : 0.08,
      alpha: 1,
      p: {
        spread: (u) => {
          const dt = u * rimeDur;
          const xS = Math.min(1, dt / rimeSpreadDur);
          return 0.3 * xS + 0.7 * ease.outCubic(xS);
        },
        melt: (u) => {
          const t = rimeAt + u * rimeDur;
          if (t <= stepMeltStart) return 0;
          const xM = Math.min(1, (t - stepMeltStart) / Math.max(0.18, stepMeltEnd - stepMeltStart));
          return 0.4 * xM + 0.6 * ease.inOut(xM);
        },
        density: rimeDensity,
        phase: stepPhase,
        solid,
        crackle: (u) => {
          if (calm) return 0;
          const dt = u * rimeDur;
          if (dt >= rimeSpreadDur + 0.14) return 0;
          return dt < rimeSpreadDur
            ? 0.45 + 0.55 * Math.sin((dt / rimeSpreadDur) * Math.PI)
            : 1 - (dt - rimeSpreadDur) / 0.14;
        },
      },
    });

    // ---- 3. Indented ice-glazed footprint stamping into the snow, freezing heel-to-toe, then melting.
    fx.shape(iceFootprint, {
      name: 'prints',
      space: 'ground',
      at: stepAt,
      dur: stepDur,
      pos: [x, y],
      size: (u) => (u >= 0.975 ? 0 : printQuad),
      rot,
      color: 'secondary',
      color2: 'primary',
      color3: own('prints') ? 'accent' : 'core',
      glow: soft ? 0.22 : 0,
      alpha: 1,
      p: {
        side,
        stamp: (u) => {
          const dt = u * stepDur;
          const xSt = Math.min(1, dt / (calm ? 0.14 : 0.09));
          return calm ? ease.out(xSt) : ease.outBack(xSt);
        },
        freeze: (u) => {
          const dt = u * stepDur;
          return ease.outCubic(Math.min(1, dt / 0.34));
        },
        life: (u) => {
          const t = stepAt + u * stepDur;
          if (t <= stepMeltStart + 0.04) return 1;
          const xL = Math.min(1, (t - stepMeltStart - 0.04) / Math.max(0.16, stepMeltEnd - stepMeltStart - 0.04));
          return Math.max(0, 1 - ease.inOut(xL));
        },
        solid,
      },
    });

    // ---- 4. Crisp snow grains kicked up around the stepping footprint, falling under real gravity.
    if (snowPerStep > 0) {
      fx.sprites({
        name: 'snowPuff',
        at: stepAt,
        sprite: 'shard',
        count: snowPerStep,
        emit: 0.09,
        life: [0.24, 0.44],
        from: { shape: 'ring', r: printSize * 0.44, at: [x, y] },
        dir: UP,
        spread: 1.9,
        speed: calm ? [0.32, 0.65] : [0.5, 1.05],
        gravity: 5.5,
        drag: 2.2,
        size: [0.055 * Math.sqrt(printSize / 0.72) / Math.sqrt(chunk), 0.1 * Math.sqrt(printSize / 0.72) / Math.sqrt(chunk)],
        sizeOver: fade(0.08, 0.36),
        rot: [0, TAU],
        spin: calm ? [-1.5, 1.5] : [-5.5, 5.5],
        color: ['primary', 'accent', 'secondary'],
        alpha: 0.92,
        alphaOver: fade(0.08, 0.38),
        glow: soft ? 0.32 : 0.1,
      });
    }

    // ---- 5. Twinkling ice crystal glints popping along the freezing footprint rim and creeping rime.
    fx.sprites({
      name: 'iceGlints',
      space: 'ground',
      at: stepAt + 0.06,
      sprite: 'flare',
      count: glintsPerStep,
      emit: 0.34,
      life: [0.18, 0.36],
      from: { shape: 'ring', r: rimeQuad * 0.56, at: [x, y] },
      dir: UP,
      spread: 1.3,
      speed: [0.06, 0.22],
      gravity: -0.45,
      drag: 2.6,
      size: [0.062 * Math.sqrt(printSize / 0.72), 0.115 * Math.sqrt(printSize / 0.72)],
      sizeOver: bump(0.28),
      alphaOver: fade(0.1, 0.45),
      spin: calm ? 0 : [-2.2, 2.2],
      color: [hot('iceGlints'), 'accent', 'primary'],
      glow: soft ? 0.72 : 0.22,
    });

    // Subtle crisp snow-crunch and ice-freeze crackle timed to each step (capped to keep audio clean).
    if (i < 5) {
      fx.sound('hit', { at: stepAt, pitch: 1.15 + (i % 2) * 0.12, volume: 0.22 });
      fx.sound('sparkle', { at: stepAt + 0.05, pitch: 1.48 + frac * 0.25, volume: 0.26 });
    }
  }

  // ---- 6. Chilled frost motes and soft low mist drifting upward off the frozen snow track.
  if (fx.p.coldMist > 0) {
    const mistCount = fx.p.coldMist * (calm ? 0.5 : 1) * n;
    if (soft) {
      fx.sprites({
        name: 'coldMist',
        space: 'ground',
        at: 0.22,
        sprite: 'puff',
        count: Math.max(2, Math.round(mistCount * 0.42)),
        emit: 0.95,
        life: [0.65, 1.0],
        from: { shape: 'box', w: trackHalf * 1.85 + printSize, h: printSize * 1.3, at: [0, 0] },
        dir: UP,
        spread: 0.95,
        speed: [0.12, 0.3],
        gravity: -0.38,
        drag: 1.5,
        size: [0.36 * Math.sqrt(printSize / 0.72), 0.6 * Math.sqrt(printSize / 0.72)],
        sizeOver: keys([0, 0.32], [0.28, 1], [0.78, 1.12], [1, 0.12]),
        rot: [0, TAU],
        spin: [-0.35, 0.35],
        wobble: { amp: 0.08, freq: 1.2 },
        color: ['primary', 'secondary', 'accent'],
        alpha: 0.22,
        alphaOver: fade(0.2, 0.45),
        glow: 0.25,
      });
    }
    fx.sprites({
      name: 'coldMist',
      space: 'ground',
      at: 0.18,
      sprite: 'mote',
      count: Math.max(2, Math.round(mistCount)),
      emit: 0.95,
      life: [0.52, 0.88],
      from: { shape: 'box', w: trackHalf * 1.9 + printSize, h: printSize * 1.4, at: [0, 0] },
      dir: UP,
      spread: 0.85,
      speed: [0.16, 0.42],
      gravity: -0.48,
      drag: 1.4,
      size: [0.062 * Math.sqrt(printSize / 0.72), 0.105 * Math.sqrt(printSize / 0.72)],
      sizeOver: keys([0, 0.22], [0.2, 1], [0.76, 0.82], [1, 0]),
      alphaOver: fade(0.14, 0.42),
      wobble: { amp: calm ? 0.03 : 0.075, freq: 1.6 },
      color: ['primary', 'secondary', 'accent'],
      glow: soft ? 0.65 : 0.2,
    });
  }

  // ---- 7. Ground chill light spanning the creeping snow track, plus subtle feel.
  fx.light({
    name: 'light',
    at: 0,
    dur: MELT_END,
    pos: [0, 0],
    color: 'accent',
    intensity: (u) => {
      const t = u * MELT_END;
      const inCurve = Math.min(1, t / 0.22);
      const outCurve = t <= meltStart ? 1 : Math.max(0, 1 - (t - meltStart) / Math.max(0.2, MELT_END - meltStart));
      return (0.45 + 0.55 * inCurve) * outCurve * fx.intensity;
    },
    radius: trackHalf + printSize * 2.2 + rimeReach * 0.9,
  });

  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.05 });
  }
}

export default defineEffect({
  id: 'footstep.creeping-ice-prints',
  title: 'Creeping ice prints on snow',
  category: 'footstep',
  kind: 'creep',
  objects: ['snowBed'],
  use: 'Alternating frozen footprints creep step by step across a snowfield as dendritic frost rime spreads outward around each print. Place on the ground pointing along the walk direction.',
  find: {
    en: [
      'creeping ice prints on snow',
      'ice footprints on snow',
      'freezing footsteps',
      'frost footprints trail',
      'snow footprints',
      'frozen tracks',
      'creeping frost steps',
      'winter footprints',
    ],
    zh: ['雪地冰脚印', '蔓延冰足迹', '雪上冰印', '寒霜脚印', '冰冻脚步', '雪地足迹'],
  },
  events: ['footstep', 'spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  // At steps 5, stride 1.15, printSize 0.98 and rimeReach 1.5, outer rime veins reach ~4.08 units along +x/-x.
  extentMax: 4.3,
  elemental: true,
  params: {
    steps: {
      default: 4,
      min: 2,
      max: 5,
      about: 'Number of alternating ice footprints creeping across the snow; rounded to a whole number.',
    },
    stride: {
      default: 0.84,
      min: 0.52,
      max: 1.15,
      about: 'Forward distance in units between consecutive creeping footprints along the path.',
    },
    printSize: {
      default: 0.72,
      min: 0.46,
      max: 0.98,
      about: 'Length scale of each frozen footprint pressed into the snow, in units.',
    },
    rimeReach: {
      default: 1.0,
      min: 0.5,
      max: 1.5,
      about: 'How far the creeping dendritic frost veins spread outward around each footprint.',
    },
    rimeDensity: {
      default: 1.0,
      min: 0.4,
      max: 1.8,
      about: 'Branching density and thickness of the creeping ice needles around every print.',
    },
    creepTime: {
      default: 1.1,
      min: 0.45,
      max: 1.4,
      about: 'Seconds taken for the full sequence of footprints to creep across the snow before melting.',
    },
    snowKick: {
      default: 8,
      min: 0,
      max: 18,
      about: 'Snow crystals kicked up around each footprint as it stamps down; 0 for none.',
    },
    coldMist: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Chilled frost motes drifting lazily upward off the frozen snow tracks; 0 for none.',
    },
  },
  variants: {
    permafrost: {
      about: 'Deep arctic glacier tracks: cobalt-cyan ice prints with wide dense frost webs and thick rising chill mist.',
      colors: ['#6be4ff', '#1b4f9c', '#d4f8ff'],
      params: { steps: 5, printSize: 0.84, rimeReach: 1.42, rimeDensity: 1.6, coldMist: 26 },
    },
    phantomStalker: {
      about: 'Eerie spectral cyan-violet prints creeping slowly across snow with delicate frost tendrils and no snow kick.',
      colors: ['#7afff5', '#2a3b7a', '#c9a6ff'],
      params: { steps: 5, stride: 0.96, creepTime: 1.35, rimeReach: 1.15, snowKick: 0, coldMist: 22 },
      parts: { snowPuff: { off: true } },
    },
    blightFrost: {
      about: 'Cursed toxic-emerald creeping footprints scorching the snow rapidly with jagged rime needles and sharp kick.',
      colors: ['#7cff52', '#175c2e', '#d6ff4d'],
      params: { steps: 4, creepTime: 0.55, rimeReach: 1.35, rimeDensity: 1.5, snowKick: 14 },
      pitch: 0.82,
    },
    frostGiant: {
      about: 'Heavy wide-striding giant prints slamming broad frozen impressions into snow with heavy snow bursts.',
      colors: ['#9be8ff', '#2c5b8c', '#e6fcff'],
      intensity: 1.2,
      params: { steps: 3, stride: 1.1, printSize: 0.94, rimeReach: 1.3, snowKick: 16, coldMist: 18 },
      pitch: 0.72,
    },
    powderSteps: {
      about: 'Each footfall kicks up a puff of loose white snow and leaves a blue-grey print behind.',
      colors: ['#deefff', '#627f9c', '#ffffff'],
      intensity: 1.5,
      density: 1.65,
      glow: 0.25,
      params: { steps: 3, stride: 1, printSize: 0.82, creepTime: 1.04, snowKick: 18, coldMist: 4 },
      parts: {
        snowBed: { off: true },
        frostRime: { off: true },
        iceGlints: { off: true },
        light: { off: true },
        snowPuff: { colors: ['#ffffff', '#b9daf8', '#f0f8ff'], size: 2.2 },
      },
    },
    bareTrack: {
      about: 'Compact icy footprints without the snowdrift bed, ready to overlay directly onto a game snow ground.',
      colors: ['#b5ecff', '#3a6b9e', '#ffffff'],
      params: { steps: 4, stride: 0.74, printSize: 0.64, rimeReach: 0.78, coldMist: 8 },
      parts: { snowBed: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
