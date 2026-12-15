import { defineEffect, ease, fade, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { darkroomTray, safelightCone, safelightLamp } from '../../shapes/tech-darkroom-print-emergence.ts';

type Param =
  | 'glowDepth'
  | 'humRate'
  | 'wallReach'
  | 'lampHeight'
  | 'trayWidth'
  | 'flicker'
  | 'dustCount'
  | 'trayGlints';

// 2 s period = 30 drawings at 15 fps (toon) and 24 drawings at 12 fps (pixel): seamless in stepped themes.
const PERIOD = 2;
const OPEN = 0.3;
const RELEASE = 0.55;

/** Clean solid close curve: holds a beat then shrinks cleanly to 0 well before release ends. */
function shutSize(flat: boolean): (e: number) => number {
  return (e) => {
    const v = 1 - ease.in(Math.min(1, e / 0.76));
    return flat && v < 0.3 ? 0 : v;
  };
}

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const depth = fx.p.glowDepth * (0.88 + 0.12 * k);
  // Whole cycles per 2 s period so looping breaths and ripples never jump at the wrap.
  const beats = calm ? 1 : Math.max(1, Math.round(fx.p.humRate));
  const reach = fx.p.wallReach;
  const lampY = fx.p.lampHeight;
  const trayW = fx.p.trayWidth;
  const flicker = fx.p.flicker;
  const dustRate = fx.p.dustCount;
  const glintRate = fx.p.trayGlints;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Breathing hum curve: 0 at u = 0 and u = 1, peaking smoothly `beats` times per period.
  const breathe = calm ? () => 0.55 : pulse(beats);
  const shut = shutSize(flat);
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };

  const trayY = -0.48;
  const coneMidY = (lampY + trayY) * 0.5 + 0.06;
  const coneHalfH = Math.max(0.82, (lampY - trayY) * 0.64);
  const coneHalfW = Math.max(1.1, reach * 1.26);
  const lampSize = 0.48 + 0.08 * Math.min(2, depth);

  // ---- 1. Cone: downward safelight beam warming up from the lamp and softening toward the walls.
  const coneColors = {
    color: 'primary' as Role,
    color2: hot('cone'),
    color3: 'secondary' as Role,
  };
  fx.shape(safelightCone, {
    name: 'cone',
    loop: false,
    dur: OPEN,
    pos: [0, coneMidY],
    size: [coneHalfW, coneHalfH],
    ...coneColors,
    alpha: flat ? 1 : ramp(0.1, 1, ease.out),
    glow: soft ? 0.78 : 0,
    p: {
      breath: 0,
      depth: ramp(0.28 * depth, depth, ease.out),
      spread: Math.min(0.84, 0.54 + 0.14 * reach),
      wavePhase: 0,
      width: ramp(0.32, 1, ease.outCubic),
    },
  });
  fx.shape(safelightCone, {
    name: 'cone',
    at: OPEN,
    pos: [0, coneMidY],
    size: [coneHalfW, coneHalfH],
    ...coneColors,
    glow: soft ? 0.78 : 0,
    p: {
      breath: breathe,
      depth,
      spread: Math.min(0.84, 0.54 + 0.14 * reach),
      wavePhase: calm ? 0 : (u) => u * beats,
      width: 1,
    },
    close: flat
      ? { size: (e) => (shut(e) <= 0 ? 0 : 1), p: { width: shut } }
      : { size: (e) => (shut(e) <= 0 ? 0 : 1), p: { width: shut }, alpha: keys([0, 1], [0.76, 0]) },
  });

  // Soft ambient wall bloom behind the lamp in soft themes only.
  if (soft) {
    fx.shape(glow, {
      name: 'cone',
      at: OPEN,
      pos: [0, lampY - 0.15],
      size: [coneHalfW * 1.02, coneHalfH * 0.94],
      color: 'secondary',
      color2: 'primary',
      alpha: (u) => Math.min(0.48, (0.20 + 0.16 * breathe(u)) * depth),
      glow: 1,
      p: { power: 1.8 },
      close: { size: shut, alpha: keys([0, 1], [0.76, 0]) },
    });
  }

  // ---- 2. Bench: developer tray and glowing emerging photographic print sheet resting on the workbench.
  const trayHalfW = trayW * 0.86;
  const trayHalfH = trayW * 0.62;
  const benchColors = {
    color: 'primary' as Role,
    color2: hot('bench'),
    color3: own('bench') ? 'secondary' : ('accent' as Role),
  };
  fx.shape(darkroomTray, {
    name: 'bench',
    loop: false,
    dur: OPEN,
    space: 'ground',
    pos: [0, trayY],
    size: [trayHalfW, trayHalfH],
    ...benchColors,
    alpha: flat ? 1 : ramp(0.2, 1, ease.out),
    glow: soft ? 0.38 : 0,
    p: { breath: 0, emerge: ramp(0.2, 0.85, ease.out), width: ramp(0.4, 1, ease.outBack) },
  });
  fx.shape(darkroomTray, {
    name: 'bench',
    at: OPEN,
    space: 'ground',
    pos: [0, trayY],
    size: [trayHalfW, trayHalfH],
    ...benchColors,
    glow: soft ? 0.38 : 0,
    p: { breath: breathe, emerge: (u) => 0.72 + 0.28 * breathe(u), width: 1 },
    close: { size: shut },
  });

  // ---- 3. Lamp: the hanging ruby safelight fixture with hood, glowing dome and breathing filament.
  const lampColors = {
    color: 'primary' as Role,
    color2: hot('lamp'),
    color3: 'secondary' as Role,
  };
  fx.shape(safelightLamp, {
    name: 'lamp',
    loop: false,
    dur: OPEN,
    pos: [0, lampY],
    size: lampSize,
    ...lampColors,
    alpha: flat ? 1 : ramp(0.25, 1, ease.out),
    glow: soft ? 0.82 : 0,
    p: { breath: 0, depth: ramp(0.35 * depth, depth, ease.out), width: ramp(0.42, 0.84, ease.outBack) },
  });
  fx.shape(safelightLamp, {
    name: 'lamp',
    at: OPEN,
    pos: [0, lampY],
    size: lampSize,
    ...lampColors,
    glow: soft ? 0.82 : 0,
    p: { breath: breathe, depth, width: 0.84 },
    close: { size: shut },
  });

  // ---- 4. Hum waves: warm flicker ripples pulsing softly out from the safelight bulb on each breath beat.
  if (flicker > 0) {
    const waveSize = Math.min(reach * 1.05, (0.76 + 0.32 * flicker) * Math.sqrt(reach));
    const waveCol: Role = own('humWaves') ? 'primary' : 'accent';
    const waveDur = PERIOD / beats;
    if (flat) {
      fx.shape(solidRing, {
        name: 'humWaves',
        at: OPEN,
        dur: waveDur,
        pos: [0, lampY - 0.08],
        size: waveSize,
        color: waveCol,
        color2: hot('humWaves'),
        glow: 0,
        p: {
          radius: ramp(0.18, 0.78, ease.outCubic),
          width: keys([0, 0], [0.08, 0.115 * Math.min(1.45, 0.6 + 0.4 * flicker)], [0.64, 0.085], [0.76, 0]),
        },
        close: { size: shut },
      });
    } else {
      fx.shape(ring, {
        name: 'humWaves',
        at: OPEN,
        dur: waveDur,
        pos: [0, lampY - 0.08],
        size: waveSize * 1.18,
        color: waveCol,
        color2: hot('humWaves'),
        alpha: keys([0, 0], [0.16, Math.min(0.75, 0.38 * flicker)], [0.85, 0], [1, 0]),
        glow: 0.85,
        p: {
          radius: ramp(0.16, 0.66, ease.outCubic),
          width: ramp(0.10 * Math.min(1.5, 0.6 + 0.4 * flicker), 0.025, ease.out),
          bloom: 0.65,
        },
        close: { size: shut, alpha: keys([0, 1], [0.65, 0]) },
      });
    }
  }

  // ---- 5. Motes: quiet dust motes drifting downward through the safelight cone under real gravity.
  if (dustRate > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: dustRate * fx.intensity,
      // Longest life (1.0 s) divides PERIOD (2.0 s) cleanly for seamless loops.
      life: [0.6, 1.0],
      from: { shape: 'box', w: reach * 1.18, h: coneHalfH * 1.15, at: [0, coneMidY + 0.14] },
      dir: -Math.PI / 2,
      spread: 1.1,
      speed: calm ? [0.12, 0.3] : [0.22, 0.55],
      drag: 1.5,
      gravity: calm ? 0.35 : 0.72,
      wobble: { amp: calm ? 0.03 : 0.11, freq: 1.3 },
      size: [0.06, 0.11],
      sizeOver: pix ? keys([0, 0.4], [0.18, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.25], [0.18, 1], [0.76, 0.82], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.16, 0.32),
      color: own('motes') ? ['primary', 'secondary'] : ['core', 'accent', 'primary'],
      glow: 0.9,
      close: shrinkOut,
    });
  }

  // ---- 6. Glints: delicate wet-tray shimmer glints lifting softly off the emerging print under negative gravity.
  if (glintRate > 0) {
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      rate: glintRate * fx.intensity,
      // Longest life (1.0 s) divides PERIOD (2.0 s) cleanly.
      life: [0.55, 1.0],
      from: { shape: 'box', w: trayW * 0.98, h: 0.25, at: [0, trayY + 0.08] },
      dir: Math.PI / 2,
      spread: 0.7,
      speed: calm ? [0.18, 0.42] : [0.35, 0.78],
      drag: 1.6,
      gravity: calm ? -0.35 : -0.75,
      wobble: { amp: calm ? 0.03 : 0.09, freq: 1.6 },
      size: [0.072, 0.125],
      sizeOver: keys([0, 0.3], [0.22, 1], [0.7, 0.82], [1, 0]),
      alphaOver: pix ? undefined : fade(0.14, 0.32),
      color: own('glints') ? ['primary', 'secondary'] : ['core', 'accent', 'secondary'],
      glow: 0.95,
      close: shrinkOut,
    });
  }

  // Warm breathing room light hanging over the darkroom workbench.
  fx.light({
    name: 'cone',
    at: OPEN,
    pos: [0, lampY - 0.25],
    color: 'primary',
    intensity: (u) => (0.65 + 0.45 * breathe(u)) * depth,
    radius: Math.max(2.6, reach * 2.2),
    close: { alpha: keys([0, 1], [0.85, 0]) },
  });

  // Soft low darkroom hum while sustained, fading with a gentle switch-off hush when stopped.
  fx.sound('portal', { loop: true, volume: 0.35, pitch: 0.68 });
  fx.sound('whoosh', { when: 'stop', volume: 0.42, pitch: 0.72 });
}

export default defineEffect({
  id: 'tech.darkroom-print-emergence',
  title: 'Darkroom Print Emergence',
  category: 'tech',
  use: 'A glowing red safelight hangs over a darkroom workbench and developer tray, breathing with a gentle warm hum while dust drifts through the beam. Place it on the workbench and stop it when the lamp switches off.',
  find: {
    en: [
      'darkroom', 'safelight', 'ruby light', 'photo print', 'developer tray', 'red lamp',
      'workbench glow', 'hum', 'flicker', 'film lab', 'photo development',
    ],
    zh: ['暗房', '安全灯', '红灯', '显影盘', '洗相片', '摄影暗房', '暖光', '呼吸灯'],
  },
  events: ['ambient.dust', 'objective', 'charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.4,
  center: [0, 0.45],
  // At wallReach 2.5, lampHeight 2.1, trayWidth 2.1 and glowDepth 2, the safelight cone and bulb reach ~3.9 units from center.
  extentMax: 4.2,
  elemental: true,
  source: 'darkroom-print-emergence/ruby-safelight-hum',
  params: {
    glowDepth: { default: 1, min: 0.35, max: 2, about: 'Richness and brightness of the safelight cone, bulb glow and breathing contrast.' },
    humRate: { default: 1, min: 1, max: 3, about: 'Breathing hum pulses per 2 s loop; rounded to a whole number so the loop never jumps.' },
    wallReach: { default: 1.5, min: 0.75, max: 2.5, about: 'How wide the safelight beam spills across the workbench toward the darkroom walls, in units.' },
    lampHeight: { default: 1.35, min: 0.85, max: 2.1, about: 'Height of the hanging safelight fixture above the workbench tray, in units.' },
    trayWidth: { default: 1.35, min: 0.7, max: 2.1, about: 'Width of the developer tray and emerging print sheet on the workbench, in units.' },
    flicker: { default: 1, min: 0, max: 2, about: 'Strength of the warm breathing flicker ripples pulsing out from the bulb; 0 for none.' },
    dustCount: { default: 12, min: 0, max: 34, about: 'Dust motes drifting slowly down through the safelight beam per second; 0 for none.' },
    trayGlints: { default: 6, min: 0, max: 18, about: 'Wet developer tray shimmer glints twinkling off the emerging print per second; 0 for none.' },
  },
  variants: {
    rubyClassic: {
      about: 'A classic ruby photographic darkroom: deep crimson-red safelight cone, warm coral filament and slow breathing tray shimmer.',
      colors: ['#e6293b', '#6b0816', '#ff8f70', '#ffe3d8'],
      params: { glowDepth: 1.3, wallReach: 1.75, dustCount: 16, trayGlints: 8 },
    },
    amberSafe: {
      about: 'An orthochromatic amber safelight: warm honey-gold lamp spill over a broad developer tray with gentle dust motes.',
      colors: ['#ff9d2e', '#783606', '#ffe07a', '#fff7db'],
      params: { wallReach: 2.0, trayWidth: 1.8, humRate: 1, dustCount: 22 },
    },
    faultyBulb: {
      about: 'An old humming darkroom bulb: brisk triple-beat warm flicker ripples and high-contrast breathing glow.',
      colors: ['#ff3b5c', '#520a24', '#ffc266', '#fff2d6'],
      params: { humRate: 3, flicker: 1.9, glowDepth: 1.75, dustCount: 20 },
    },
    violetSession: {
      about: 'A late-night long session: cool ultraviolet-plum chemical glow hanging low over a narrow print tray with no flicker rings.',
      colors: ['#9d5cff', '#2d1259', '#64e8ff', '#f0e6ff'],
      params: { lampHeight: 0.95, wallReach: 1.1, flicker: 0, trayGlints: 14 },
    },
    quietBench: {
      about: 'A still, dim workbench at rest: low safelight depth, narrow reach and slow pace with no dust motes.',
      speed: 0.7,
      params: { glowDepth: 0.55, wallReach: 0.95, dustCount: 0, trayGlints: 4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
