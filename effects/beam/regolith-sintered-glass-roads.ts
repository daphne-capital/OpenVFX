import {
  defineEffect,
  ease,
  fade,
  fall,
  keys,
  ramp,
  type Role,
} from '../../core/index.ts';
import {
  laserHeadUnit,
  sinterBeam,
  sinteredRoadbed,
} from '../../shapes/beam-regolith-sintered-glass-roads.ts';

const PERIOD = 2;
const OPEN = 0.28;
const RELEASE = 0.5;

const closeFlat = keys([0, 1], [0.74, 0]);
const closeBed = keys([0, 1], [0.64, 0]);
const closeBeamCurve = keys([0, 1], [0.15, 0]);
const closePart = keys([0, 1], [0.26, 0]);

export default defineEffect({
  id: 'beam.regolith-sintered-glass-roads',
  title: 'Regolith Sintered Glass Roads',
  category: 'beam',
  kind: 'trace',
  objects: ['emitter'],
  source: 'regolith-sintered-glass-roads/caedra-laser-track-zigzag',
  use: 'Sustained colony sintering laser sweeping back and forth across a dusty regolith plain to fuse a glowing zigzag glass roadbed; place centred on the active work lane.',
  find: {
    en: ['sintering laser', 'regolith road', 'glass road', 'zigzag beam', 'lunar construction', 'laser sweep', 'molten trail'],
    zh: ['烧结激光', '月壤玻璃路', '折线扫描光束', '激光熔融', '殖民地筑路', '熔融轨迹'],
  },
  events: ['fire.burn', 'charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.05,
  extentMax: 3.35,
  params: {
    trackWidth: {
      default: 1.0,
      min: 0.58,
      max: 1.45,
      about: 'Width of the laser-swept zigzag scan and fused regolith glass roadbed.',
    },
    scanSpeed: {
      default: 3,
      min: 1,
      max: 6,
      about: 'Full back-and-forth zigzag laser sweep cycles per 2 s loop.',
    },
    glowCore: {
      default: 1.0,
      min: 0.4,
      max: 1.85,
      about: 'Thickness and incandescent core brilliance of the sintering beam and molten spot.',
    },
    roadLength: {
      default: 1.0,
      min: 0.6,
      max: 1.45,
      about: 'Depth of the sintered glass roadbed strip visible below the emitter.',
    },
    beamHeight: {
      default: 1.0,
      min: 0.65,
      max: 1.4,
      about: 'Height of the overhead laser sintering emitter above the lunar regolith plain.',
    },
    passCount: {
      default: 6,
      min: 3,
      max: 10,
      about: 'Number of parallel zigzag fused-glass raster passes visible across the roadbed.',
    },
    spatter: {
      default: 18,
      min: 0,
      max: 40,
      about: 'Molten regolith slag sparks thrown up from the scanning hotspot per second; 0 for none.',
    },
    vapour: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Heated glass-melt vapour motes rising off the cooling roadbed per second; 0 for none.',
    },
  },
  variants: {
    caedraGreen: {
      about: 'Classic lunar Caedra colony rig: tight emerald-white laser fusing cool grey dust into glowing glass.',
      colors: ['#72ffaa', '#56616e', '#d6ffea'],
      params: { scanSpeed: 3, glowCore: 1.25, spatter: 22 },
    },
    moltenAmber: {
      about: 'Heavy high-power thermal sintering beam melting wide volcanic basalt into blazing orange-gold slag glass.',
      colors: ['#ff9c3b', '#4d3a36', '#fff0a3'],
      params: { trackWidth: 1.32, glowCore: 1.6, passCount: 8, spatter: 34 },
    },
    cobaltSurvey: {
      about: 'Rapid precision blue-cyan orbital calibrator racing tight zigzag stitches across pale moon grit.',
      colors: ['#5ce1ff', '#3c4a6b', '#d6f7ff'],
      params: { scanSpeed: 6, trackWidth: 0.85, passCount: 9, vapour: 24 },
    },
    lowPowerPass: {
      about: 'Slow narrow calibration sweep with a slender beam and no molten spatter or vapour plume.',
      scale: 0.85,
      params: { trackWidth: 0.7, scanSpeed: 1, glowCore: 0.55, spatter: 0, vapour: 0 },
    },
    fritMelt: {
      about: 'Turquoise, pink and gold grains melt into a glossy ribbon of glass.',
      colors: ['#20e3cf', '#ad388c', '#ffbc35'],
      params: {
        trackWidth: 0.86,
        roadLength: 1.12,
        scanSpeed: 1,
        passCount: 4,
        glowCore: 0.72,
        spatter: 40,
        vapour: 16,
      },
      scale: 1.25,
      density: 2,
      glow: 0.65,
      parts: {
        emitter: { off: true },
        beam: { off: true },
        vapour: { size: 1.6, colors: ['#ffb21a', '#ff4084', '#ffd524'] },
        spatter: { size: 1.35, offset: [0, 0.05], colors: ['#04dcff', '#ff2279', '#ffd331'] },
      },
    },
    overdriveGantry: {
      about: 'Maximum-output colony highway layer sweeping wide at peak speed with fierce molten spatter.',
      intensity: 1.22,
      params: {
        trackWidth: 1.4,
        scanSpeed: 5,
        glowCore: 1.75,
        roadLength: 1.35,
        spatter: 38,
        vapour: 28,
      },
    },
  },
  build(fx) {
    const trackW = fx.p.trackWidth;
    const cycles = Math.max(1, Math.round(fx.p.scanSpeed));
    const core = fx.p.glowCore;
    const roadL = fx.p.roadLength;
    const beamH = fx.p.beamHeight;
    const passes = Math.max(3, Math.round(fx.p.passCount));
    const spatterRate = fx.p.spatter * fx.intensity;
    const vapourRate = fx.p.vapour * fx.intensity;

    const own = (part: string) => fx.recoloured(part, true);
    const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

    // Pixel-exact lock between emitter lens, sweeping beam ray, and molten zigzag roadbed frontier.
    const emitterY = 0.84 * beamH;
    const impactY = -0.24 * roadL;
    const roadHalfW = 1.58 * trackW;
    const roadHalfH = 0.96 * roadL;
    const roadCenterY = impactY - 0.16 * roadHalfH;

    const beamCenterY = (emitterY + impactY) * 0.5;
    const beamHalfH = Math.max(0.48, (emitterY - impactY) / 1.52);
    const emitterPos: [number, number] = [0, emitterY + 0.136];
    const sweepSpan = 0.86 * trackW;

    const closeSpec = { size: closeFlat, alpha: fall(0.06, ease.in) };
    const closeRoad = { size: closeBed, alpha: fall(0.05, ease.in) };
    const closeBeam = { size: closeBeamCurve, alpha: keys([0, 1], [0.14, 0]) };
    const closeStream = { size: closePart, alpha: closePart };

    // 1. Lunar regolith plain & zigzag fused-glass roadbed cooling behind the laser spot.
    fx.shape(sinteredRoadbed, {
      name: 'roadbed',
      space: 'ground',
      loop: false,
      dur: OPEN,
      pos: [0, roadCenterY],
      size: [roadHalfW, roadHalfH],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: 0.96,
      glow: 0.45,
      p: {
        cycles,
        passes,
        core,
        open: ramp(0.08, 1, ease.outCubic),
      },
    });
    fx.shape(sinteredRoadbed, {
      name: 'roadbed',
      space: 'ground',
      at: OPEN,
      dur: PERIOD,
      pos: [0, roadCenterY],
      size: [roadHalfW, roadHalfH],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: 0.96,
      glow: 0.45,
      close: closeRoad,
      p: { cycles, passes, core, open: 1 },
    });

    // 2. Tight sweeping sintering laser beam & incandescent surface impact flash.
    fx.shape(sinterBeam, {
      name: 'beam',
      loop: false,
      dur: OPEN,
      pos: [0, beamCenterY],
      size: [roadHalfW, beamHalfH],
      color: hot('beam'),
      color2: 'primary',
      color3: 'accent',
      alpha: 0.98,
      glow: 0.92,
      p: {
        cycles,
        core,
        open: ramp(0.05, 1, ease.outCubic),
      },
    });
    fx.shape(sinterBeam, {
      name: 'beam',
      at: OPEN,
      dur: PERIOD,
      pos: [0, beamCenterY],
      size: [roadHalfW, beamHalfH],
      color: hot('beam'),
      color2: 'primary',
      color3: 'accent',
      alpha: 0.98,
      glow: 0.92,
      close: closeBeam,
      p: { cycles, core, open: 1 },
    });

    // 3. Compact overhead colony sintering emitter pod with tracking optics lens.
    fx.shape(laserHeadUnit, {
      name: 'emitter',
      loop: false,
      dur: OPEN,
      pos: emitterPos,
      size: [
        (u) => 0.54 * (0.65 + 0.35 * ease.outBack(u)),
        (u) => 0.34 * (0.65 + 0.35 * ease.outBack(u)),
      ],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: 1,
      glow: 0.48,
      p: { cycles, core, open: ramp(0.2, 1, ease.out) },
    });
    fx.shape(laserHeadUnit, {
      name: 'emitter',
      at: OPEN,
      dur: PERIOD,
      pos: emitterPos,
      size: [0.54, 0.34],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: 1,
      glow: 0.48,
      close: closeSpec,
      p: { cycles, core, open: 1 },
    });

    // 4. Molten regolith slag sparks thrown up from the active sintering scan line (real downward gravity).
    if (spatterRate > 0) {
      fx.sprites({
        name: 'spatter',
        loop: false,
        dur: OPEN,
        sprite: 'shard',
        count: Math.max(3, Math.round(spatterRate * 0.32)),
        emit: OPEN * 0.72,
        life: [0.34, 0.62],
        from: { shape: 'line', from: [-sweepSpan, impactY], to: [sweepSpan, impactY] },
        dir: Math.PI * 0.5,
        spread: 1.75,
        speed: [0.85 + 0.25 * core, 1.7 + 0.45 * core],
        gravity: 8.4,
        drag: 1.15,
        size: [0.042, 0.088],
        sizeOver: fade(0.08, 0.36),
        rot: 'velocity',
        aspect: [1.5, 2.4],
        color: [hot('spatter'), 'accent', 'primary'],
        alpha: 0.95,
        alphaOver: fade(0.08, 0.36),
        glow: 0.82,
        close: closeStream,
      });

      fx.sprites({
        name: 'spatter',
        at: OPEN,
        dur: PERIOD,
        sprite: 'shard',
        rate: spatterRate,
        life: [0.45, 1.0],
        from: { shape: 'line', from: [-sweepSpan, impactY], to: [sweepSpan, impactY] },
        dir: Math.PI * 0.5,
        spread: 1.8,
        speed: [0.85 + 0.25 * core, 1.7 + 0.45 * core],
        gravity: 8.4,
        drag: 1.15,
        size: [0.042, 0.09],
        sizeOver: fade(0.08, 0.36),
        rot: 'velocity',
        aspect: [1.5, 2.4],
        color: [hot('spatter'), 'accent', 'primary'],
        alpha: 0.95,
        alphaOver: fade(0.08, 0.36),
        glow: 0.82,
        close: closeStream,
      });

      fx.sprites({
        name: 'spatter',
        when: 'stop',
        dur: RELEASE * 0.78,
        sprite: 'shard',
        count: Math.max(3, Math.round(spatterRate * 0.25)),
        emit: 0.08,
        life: [0.2, 0.34],
        from: { shape: 'line', from: [-sweepSpan * 0.8, impactY], to: [sweepSpan * 0.8, impactY] },
        dir: Math.PI * 0.5,
        spread: 1.6,
        speed: [0.55, 1.1],
        gravity: 8.8,
        drag: 1.3,
        size: [0.04, 0.078],
        sizeOver: fall(0.18),
        color: ['accent', 'primary'],
        alpha: 0.85,
        alphaOver: fall(0.18),
        glow: 0.65,
      });
    }

    // 5. Heated glass-melt vapour motes rising off the freshly fused roadbed.
    if (vapourRate > 0) {
      fx.sprites({
        name: 'vapour',
        loop: false,
        dur: OPEN,
        sprite: 'mote',
        count: Math.max(3, Math.round(vapourRate * 0.3)),
        emit: OPEN * 0.75,
        life: [0.38, 0.68],
        from: { shape: 'line', from: [-sweepSpan, impactY - 0.08], to: [sweepSpan, impactY + 0.04] },
        dir: Math.PI * 0.5,
        spread: 0.85,
        speed: [0.28, 0.72],
        gravity: -1.25,
        drag: 1.55,
        wobble: { amp: 0.09, freq: 4.5 },
        size: [0.045, 0.092],
        sizeOver: fade(0.14, 0.42),
        color: ['secondary', 'primary', 'accent'],
        alpha: 0.86,
        alphaOver: fade(0.14, 0.42),
        glow: 0.65,
        close: closeStream,
      });

      fx.sprites({
        name: 'vapour',
        at: OPEN,
        dur: PERIOD,
        sprite: 'mote',
        rate: vapourRate,
        life: [0.55, 1.0],
        from: { shape: 'line', from: [-sweepSpan, impactY - 0.1], to: [sweepSpan, impactY + 0.05] },
        dir: Math.PI * 0.5,
        spread: 0.9,
        speed: [0.28, 0.76],
        gravity: -1.25,
        drag: 1.55,
        wobble: { amp: 0.09, freq: 4.5 },
        size: [0.045, 0.095],
        sizeOver: fade(0.14, 0.42),
        color: ['secondary', 'primary', 'accent'],
        alpha: 0.86,
        alphaOver: fade(0.14, 0.42),
        glow: 0.65,
        close: closeStream,
      });
    }

    // 6. Pulsing laser sintering surface illumination synced to scan cycles.
    fx.light({
      name: 'light',
      loop: false,
      dur: OPEN,
      pos: [0, impactY],
      radius: 1.45 * Math.max(trackW, roadL),
      color: 'accent',
      intensity: (u) => 0.42 * ease.outCubic(u) * Math.min(1.4, core) * fx.intensity,
    });
    fx.light({
      name: 'light',
      at: OPEN,
      dur: PERIOD,
      pos: [0, impactY],
      radius: 1.45 * Math.max(trackW, roadL),
      color: 'accent',
      intensity: (u) => (0.38 + 0.2 * Math.sin(u * Math.PI * 2 * cycles)) * Math.min(1.4, core) * fx.intensity,
      close: { alpha: fall(0.05) },
    });

    // Audio & crisp laser ignition feel.
    fx.sound('zap', { loop: false, volume: 0.36, pitch: 0.88 + 0.05 * cycles });
    fx.sound('charge', { at: OPEN, loop: true, volume: 0.3, pitch: 0.92 + 0.06 * cycles });
    fx.sound('pop', { when: 'stop', volume: 0.3, pitch: 0.72 });
    fx.feel({ shake: 0.1 * fx.intensity });
  },
  reduced(fx) {
    const trackW = fx.p.trackWidth;
    const cycles = Math.max(1, Math.round(fx.p.scanSpeed));
    const core = fx.p.glowCore;
    const roadL = fx.p.roadLength;
    const beamH = fx.p.beamHeight;
    const passes = Math.max(3, Math.round(fx.p.passCount));

    const own = (part: string) => fx.recoloured(part, true);
    const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

    const emitterY = 0.84 * beamH;
    const impactY = -0.24 * roadL;
    const roadHalfW = 1.58 * trackW;
    const roadHalfH = 0.96 * roadL;
    const roadCenterY = impactY - 0.16 * roadHalfH;
    const beamCenterY = (emitterY + impactY) * 0.5;
    const beamHalfH = Math.max(0.48, (emitterY - impactY) / 1.52);
    const emitterPos: [number, number] = [0, emitterY + 0.136];
    const sweepSpan = 0.86 * trackW;

    const closeSpec = { size: closeFlat, alpha: fall(0.06, ease.in) };
    const closeRoad = { size: closeBed, alpha: fall(0.05, ease.in) };
    const closeBeam = { size: closeBeamCurve, alpha: keys([0, 1], [0.14, 0]) };
    const closeStream = { size: closePart, alpha: closePart };

    fx.shape(sinteredRoadbed, {
      name: 'roadbed',
      space: 'ground',
      dur: PERIOD,
      pos: [0, roadCenterY],
      size: [roadHalfW, roadHalfH],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: 0.94,
      glow: 0.34,
      close: closeRoad,
      p: { cycles: 1, passes, core, open: 1 },
    });

    fx.shape(sinterBeam, {
      name: 'beam',
      dur: PERIOD,
      pos: [0, beamCenterY],
      size: [roadHalfW, beamHalfH],
      color: hot('beam'),
      color2: 'primary',
      color3: 'accent',
      alpha: 0.94,
      glow: 0.65,
      close: closeBeam,
      p: { cycles: 1, core, open: 1 },
    });

    fx.shape(laserHeadUnit, {
      name: 'emitter',
      dur: PERIOD,
      pos: emitterPos,
      size: [0.54, 0.34],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: 1,
      glow: 0.35,
      close: closeSpec,
      p: { cycles: 1, core, open: 1 },
    });

    if (fx.p.spatter > 0) {
      fx.sprites({
        name: 'spatter',
        dur: PERIOD,
        sprite: 'shard',
        rate: Math.max(2, fx.p.spatter * 0.35 * fx.intensity),
        life: [0.55, 1.0],
        from: { shape: 'line', from: [-sweepSpan, impactY], to: [sweepSpan, impactY] },
        dir: Math.PI * 0.5,
        spread: 1.2,
        speed: [0.55, 1.05],
        gravity: 6.8,
        drag: 1.35,
        size: [0.04, 0.075],
        sizeOver: fade(0.1, 0.38),
        color: [hot('spatter'), 'accent', 'primary'],
        alpha: 0.88,
        alphaOver: fade(0.1, 0.38),
        glow: 0.58,
        close: closeStream,
      });
    }

    if (fx.p.vapour > 0) {
      fx.sprites({
        name: 'vapour',
        dur: PERIOD,
        sprite: 'mote',
        rate: Math.max(2, fx.p.vapour * 0.35 * fx.intensity),
        life: [0.6, 1.0],
        from: { shape: 'line', from: [-sweepSpan, impactY - 0.08], to: [sweepSpan, impactY + 0.04] },
        dir: Math.PI * 0.5,
        spread: 0.65,
        speed: [0.22, 0.48],
        gravity: -0.95,
        drag: 1.7,
        size: [0.042, 0.08],
        sizeOver: fade(0.16, 0.42),
        color: ['secondary', 'primary', 'accent'],
        alpha: 0.8,
        alphaOver: fade(0.16, 0.42),
        glow: 0.48,
        close: closeStream,
      });
    }

    fx.light({
      name: 'light',
      dur: PERIOD,
      pos: [0, impactY],
      radius: 1.35 * Math.max(trackW, roadL),
      color: 'accent',
      intensity: (u) => (0.3 + 0.1 * Math.sin(u * Math.PI * 2)) * fx.intensity,
      close: { alpha: fall(0.05) },
    });

    fx.sound('zap', { loop: false, volume: 0.24, pitch: 0.88 + 0.05 * cycles });
    fx.sound('charge', { loop: true, volume: 0.22, pitch: 0.92 + 0.06 * cycles });
    fx.sound('pop', { when: 'stop', volume: 0.22, pitch: 0.72 });
  },
});
