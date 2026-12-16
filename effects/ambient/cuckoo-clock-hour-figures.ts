import { bump, defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  cuckooClockStage,
  cuckooMarchFigures,
  cuckooPendulum,
} from '../../shapes/ambient-cuckoo-clock-hour-figures.ts';

type Params =
  | 'stageSize'
  | 'figureCount'
  | 'marchSpeed'
  | 'stageLength'
  | 'shadowStretch'
  | 'lampGlow'
  | 'pendulumSwing'
  | 'chimeSparks'
  | 'woodDust';

// Two seconds: exact whole number of frames in stepped themes (30 at 15 fps, 24 at 12 fps) for seamless looping.
const PERIOD = 2;
const OPEN = 0.28;
const RELEASE = 0.6;
const GONE = 0.88;
const UP = Math.PI / 2;

/** Closing scale curve over the release (0 at stop, 1 at end): shrinks smoothly to 0 by GONE with zero flat-theme alpha fade. */
function closeScale(e: number): number {
  if (e >= GONE) return 0;
  return 1 - ease.inCubic(e / GONE);
}

/** Shared builder for full and reduced-motion plays. `calm` quiets pendulum swing and particle drift while keeping the march clear. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.stageSize;
  const k = Math.sqrt(fx.intensity);
  const quad = S * 1.15;
  const scale = Math.sqrt(S / 1.3);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const marchRate = fx.p.marchSpeed;
  const marchDur = PERIOD / marchRate;
  const swingAmp = (calm ? 0.16 : 0.46) * fx.p.pendulumSwing;
  const bobAmp = calm ? 0.25 : Math.min(1.4, 0.7 + 0.3 * marchRate);
  const introAlpha = flat ? 1 : fade(0.18, 0);
  const closeAlpha = flat ? keys([0, 1], [GONE, 1], [0.98, 0], [1, 0]) : keys([0, 1], [GONE, 0], [1, 0]);
  const introSize = (u: number): number => quad * (0.28 + 0.72 * ease.outBack(u));

  // Hand-off phase so the intro arrives smoothly at phase 0 right when the standing loop begins at OPEN.
  const introPhase = (u: number): number => (1 + ((u - 1) * (OPEN / marchDur)) % 1) % 1;
  const standPhase = (u: number): number => u % 1;
  const introSwing = (u: number): number => Math.sin((u - 1) * (OPEN / PERIOD) * TAU * 2) * swingAmp;
  const standSwing = (u: number): number => Math.sin(u * TAU * 2) * swingAmp;

  // ---- 1. Swinging carved brass cuckoo-clock pendulum hanging beneath the wooden balcony stage
  fx.shape(cuckooPendulum, {
    name: 'clockPendulum',
    loop: false,
    dur: OPEN,
    size: introSize,
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    alpha: introAlpha,
    glow: flat ? 0.08 : 0.2,
    p: { angle: introSwing, solid: flat ? 1 : 0 },
  });
  fx.shape(cuckooPendulum, {
    name: 'clockPendulum',
    at: OPEN,
    dur: PERIOD,
    size: quad,
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: flat ? 0.08 : 0.2,
    p: { angle: standSwing, solid: flat ? 1 : 0 },
    close: { size: closeScale, alpha: closeAlpha },
  });

  // ---- 2. Painted wooden chalet cabinet, twin arched doorways, balcony stage & overhead brass lamp (behind figures)
  const stageParams = { stageLen: fx.p.stageLength, lamp: fx.p.lampGlow, solid: flat ? 1 : 0 };
  fx.shape(cuckooClockStage, {
    name: 'clockStage',
    loop: false,
    dur: OPEN,
    size: introSize,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: introAlpha,
    glow: flat ? 0.06 : 0.08,
    p: { ...stageParams, phase: introPhase },
  });
  fx.shape(cuckooClockStage, {
    name: 'clockStage',
    at: OPEN,
    dur: marchDur,
    size: quad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0.06 : 0.08,
    p: { ...stageParams, phase: standPhase },
    close: { size: closeScale, alpha: closeAlpha },
  });

  // ---- 3. Carved wooden villager procession & dynamic stretching overhead lamp shadows (drawn over the stage & lamp cone)
  const marchParams = {
    count: fx.p.figureCount,
    stageLen: fx.p.stageLength,
    shadow: fx.p.shadowStretch,
    bob: bobAmp,
    solid: flat ? 1 : 0,
  };
  fx.shape(cuckooMarchFigures, {
    name: 'marchFigures',
    loop: false,
    dur: OPEN,
    size: introSize,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: introAlpha,
    glow: flat ? 0.08 : 0.12,
    p: { ...marchParams, phase: introPhase },
  });
  fx.shape(cuckooMarchFigures, {
    name: 'marchFigures',
    at: OPEN,
    dur: marchDur,
    size: quad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: flat ? 0.08 : 0.12,
    p: { ...marchParams, phase: standPhase },
    close: { size: closeScale, alpha: closeAlpha },
  });

  // ---- 4. Warm rising brass hour-chime sparkles drifting above the painted chalet gable (negative gravity)
  const chimeRate = fx.p.chimeSparks * fx.intensity;
  const chimeSizeOver = flat ? keys([0, 0.45], [0.22, 1], [0.76, 0.78], [1, 0]) : bump(0.38);
  const chimeAlphaOver = flat ? undefined : bump(0.36);
  if (fx.p.chimeSparks > 0) {
    fx.sprites({
      name: 'chimeNotes',
      sprite: 'flare',
      rate: chimeRate,
      life: [0.45, 0.85],
      from: { shape: 'box', w: 0.9 * fx.p.stageLength * quad, h: 0.22 * quad, at: [0, 0.62 * quad] },
      dir: UP,
      spread: 0.75,
      speed: [0.18 * scale, 0.48 * scale],
      drag: 1.6,
      gravity: -0.95 * scale,
      size: flat ? [0.048 * scale, 0.088 * scale] : [0.06 * scale, 0.11 * scale],
      sizeOver: chimeSizeOver,
      alphaOver: chimeAlphaOver,
      spin: calm || pix ? 0 : [-2.2, 2.2],
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0.18 : 0.85,
      close: { size: keys([0, 1], [0.4, 0]) },
    });
    // Crisp celebratory chime puff when the hourly parade finishes.
    fx.sprites({
      name: 'chimeNotes',
      when: 'stop',
      sprite: 'flare',
      count: Math.max(4, fx.p.chimeSparks * 0.45) * k,
      emit: 0.18,
      life: [0.22, 0.38],
      from: { shape: 'box', w: 0.7 * quad, h: 0.2 * quad, at: [0, 0.38 * quad] },
      dir: UP,
      spread: 1.1,
      speed: [0.35 * scale, 0.85 * scale],
      drag: 2.2,
      gravity: -0.75 * scale,
      size: [0.05 * scale, 0.09 * scale],
      sizeOver: fall(0.35),
      ...(flat ? {} : { alphaOver: fall(0.45) }),
      color: ['core', 'accent'],
      glow: flat ? 0.2 : 0.9,
    });
  }

  // ---- 5. Fine carved workshop sawdust & lantern dust specks drifting gently down from beneath the balcony
  const dustRate = fx.p.woodDust * fx.intensity;
  const dustSizeOver = flat ? keys([0, 0.45], [0.2, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.78, 0.8], [1, 0.2]);
  const dustAlphaOver = flat ? undefined : fade(0.15, 0.35);
  if (fx.p.woodDust > 0) {
    fx.sprites({
      name: 'woodMotes',
      sprite: 'mote',
      rate: dustRate,
      life: [0.5, 0.9],
      from: { shape: 'box', w: 0.9 * fx.p.stageLength * quad, h: 0.14 * quad, at: [0, -0.38 * quad] },
      dir: UP,
      spread: 1.5,
      speed: [0.08 * scale, 0.26 * scale],
      drag: 1.4,
      gravity: 1.25 * scale,
      wobble: calm ? undefined : { amp: 0.05 * scale, freq: 1.3 },
      size: flat ? [0.034 * scale, 0.058 * scale] : [0.044 * scale, 0.08 * scale],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      color: ['primary', 'secondary', 'core'],
      glow: flat ? 0.14 : 0.72,
      close: { size: keys([0, 1], [0.4, 0]) },
    });
  }

  // ---- 6. Warm overhead brass stage lantern light pulsing gently at the gable lamp
  fx.light({
    name: 'light',
    pos: [0, 0.30 * quad],
    color: 'primary',
    intensity: (u) => (flat ? 0.28 : 0.45 + 0.25 * fx.p.lampGlow) * (0.9 + 0.1 * Math.cos(u * TAU * 2)),
    radius: S * (flat ? 1.8 : 2.4),
    close: { alpha: keys([0, 1], [GONE, 0], [1, 0]) },
  });

  // ---- Sound & subtle feel
  fx.sound('coin', { at: 0.02, volume: 0.44, pitch: 1.2 });
  fx.sound('sparkle', { loop: true, volume: 0.34, pitch: 0.96 });
  fx.sound('whoosh', { when: 'stop', volume: 0.38, pitch: 0.9 });
  if (!calm) {
    fx.feel({ at: 0.04, zoom: 0.008 });
  }
}

export default defineEffect({
  id: 'ambient.cuckoo-clock-hour-figures',
  title: 'Cuckoo Clock Hour Figures',
  category: 'ambient',
  kind: 'figure',
  objects: ['clockPendulum', 'clockStage', 'marchFigures'],
  use: 'At the top of the hour carved wooden villagers step out of a painted chalet hut and march in single file across a lit balcony stage, casting stretching shadows beneath the centre lamp while a brass pendulum swings below.',
  find: {
    en: ['cuckoo clock', 'hour figures', 'clockwork parade', 'wooden villagers', 'chalet clock', 'pendulum stage', 'automaton march'],
    zh: ['布谷鸟钟人偶', '整点巡游', '木偶钟楼', '摆钟舞台', '发条人偶行进'],
  },
  events: ['ambient.dust', 'ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.0,
  // At stageSize 1.85 and stageLength 1.25 the painted chalet, marching figures, swinging pendulum and chimes stay within 3.1 units.
  extentMax: 3.1,
  elemental: true,
  source: 'cuckoo-clock-hour-figures/mossbell-eight-figure-march',
  params: {
    stageSize: { default: 1.3, min: 0.75, max: 1.85, about: 'Half-size of the carved cuckoo-clock chalet and balcony stage in units.' },
    figureCount: { default: 4, min: 2, max: 6, about: 'Number of carved wooden villagers marching in single file across the stage.' },
    marchSpeed: { default: 1.0, min: 0.5, max: 2.0, about: 'Pace of the hourly villager parade marching from the left hut to the right.' },
    stageLength: { default: 1.0, min: 0.65, max: 1.25, about: 'Horizontal span of the painted wooden parade stage and twin doorway huts.' },
    shadowStretch: { default: 1.0, min: 0.25, max: 1.85, about: 'How far each villager shadow stretches along the floorboards away from the centre lamp.' },
    lampGlow: { default: 1.0, min: 0.25, max: 2.0, about: 'Brightness and spread of the overhead brass stage lamp beam.' },
    pendulumSwing: { default: 1.0, min: 0.2, max: 1.8, about: 'Amplitude of the swinging brass pendulum beneath the balcony stage.' },
    chimeSparks: { default: 10, min: 0, max: 24, about: 'Rate of rising brass chime sparkles above the chalet gable; 0 for none.' },
    woodDust: { default: 12, min: 0, max: 28, about: 'Rate of fine carved sawdust and lantern motes drifting down from the stage; 0 for none.' },
  },
  variants: {
    blackForestMidnight: {
      about: 'Hushed midnight chalet with warm amber lantern glow, long stretching floor shadows and a five-figure parade.',
      colors: ['#ffd166', '#4a3531', '#f4a261'],
      speed: 0.8,
      params: { figureCount: 5, shadowStretch: 1.7, lampGlow: 1.65, chimeSparks: 16 },
    },
    festivalNoon: {
      about: 'Bright painted Alpine festival clock with six villagers marching briskly under vivid rising chime sparkles.',
      colors: ['#fff1d0', '#2a9d8f', '#e76f51'],
      params: { figureCount: 6, marchSpeed: 1.65, stageLength: 1.2, pendulumSwing: 1.6, chimeSparks: 22 },
    },
    frostChalet: {
      about: 'Winter-carved alpine ice clock with a slow serene procession and abundant falling frost dust.',
      colors: ['#caf0f8', '#0077b6', '#90e0ef'],
      params: { figureCount: 4, marchSpeed: 0.7, woodDust: 24, lampGlow: 1.35 },
    },
    quietMantel: {
      about: 'Compact tabletop mantel clock with a narrow three-figure balcony, no swinging pendulum and soft chimes.',
      params: { stageSize: 0.9, stageLength: 0.72, figureCount: 3, chimeSparks: 4 },
      parts: { clockPendulum: { off: true } },
      volume: 0.6,
    },
    grandBelfry: {
      about: 'Tall town-hall belfry parade stage with wide wooden boards, sweeping lamp shadows and heavy pendulum.',
      params: { stageSize: 1.65, stageLength: 1.22, shadowStretch: 1.6, pendulumSwing: 1.5, woodDust: 20 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
