import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { breatherVentPipe, oilMistPlume } from '../../shapes/smoke-gearbox-oil-mist.ts';

type Params =
  | 'ventPuffRate'
  | 'mistDensity'
  | 'amberTint'
  | 'plumeHeight'
  | 'curlAmp'
  | 'pipeSize'
  | 'hazeMotes'
  | 'droplets';

// Two seconds: exact whole frames at 15 fps (toon: 30) and 12 fps (pixel: 24) so the idling loop never stutters.
const PERIOD = 2;
const RELEASE = 0.6;
const UP = Math.PI / 2;

/** Clean vapor-shutoff shrink curve over the release: flat themes cut off crisply with zero grey ghosts or checkerboards. */
function closeShut(flat: boolean): (e: number) => number {
  return (e) => {
    const raw = e < 0.14 ? 1 + 0.05 * ease.out(e / 0.14) : 1.05 * (1 - ease.in(clamp01((e - 0.14) / 0.72)));
    if (flat && raw < 0.22) return 0;
    return Math.max(0, raw);
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  // Whole puff cycles per 2 s period so the idling plume closes seamlessly with zero jump.
  const cycles = calm ? 1 : Math.round(fx.p.ventPuffRate);
  const density = fx.p.mistDensity;
  const amber = fx.p.amberTint;
  const H = fx.p.plumeHeight;
  const curl = fx.p.curlAmp * (calm ? 0.35 : 1);
  const pipeS = fx.p.pipeSize;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const shut = closeShut(flat);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  const plumeW = H * (0.56 + 0.14 * Math.min(1.8, curl)) * (0.92 + 0.08 * k);
  const plumeH = H * 0.64 * (0.92 + 0.08 * k);
  const plumePos: readonly [number, number] = [0, H * 0.52 + pipeS * 0.2];

  // ---- 1. Warm workshop rafter lamp haze behind the curling plume (soft themes only, inside plume part)
  if (soft) {
    fx.shape(glow, {
      name: 'plume',
      pos: [0, H * 0.58],
      size: [plumeW * 0.96, plumeH * 0.96],
      color: 'primary',
      color2: 'accent',
      glow: 0.78,
      alpha: (u) => (0.28 + 0.08 * Math.cos(u * TAU * cycles)) * (0.45 + 0.55 * amber) * Math.min(1.4, density),
      p: { power: 1.95 },
      close: { size: shut, alpha: keys([0, 1], [0.84, 0]) },
    });
  }

  // ---- 2. Curling rising oil-mist plume climbing from the breather pipe and thinning near the rafters
  fx.shape(oilMistPlume, {
    name: 'plume',
    pos: plumePos,
    size: [plumeW, plumeH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.44 : 0.08,
    p: {
      cycles,
      density,
      amber,
      curl,
    },
    close: { size: shut },
  });

  // ---- 3. Two lazy S-curving vapor wisp ribbons unrolling upward from the breather throat (seamless over PERIOD)
  const wispW = (0.08 + 0.045 * Math.min(1.8, density)) * (calm ? 0.65 : 1) * Math.sqrt(chunk);
  const wispClose = {
    size: keys([0, 1], [0.34, 0]),
    alpha: keys([0, 1], [0.32, 1], [0.36, 0]),
  };
  for (const strand of [
    { sign: 1, shift: 0 },
    { sign: -1, shift: 0.5 },
  ] as const) {
    fx.ribbon({
      name: 'curlWisps',
      segments: 20,
      path: (s, u) => {
        const localU = (u * cycles + strand.shift) % 1;
        const rise = ease.out(s);
        const y = pipeS * 0.25 + H * 0.96 * rise;
        const x =
          strand.sign *
          Math.sin(rise * Math.PI * 2.1 - localU * TAU) *
          (0.08 + 0.24 * rise) *
          curl *
          (0.65 + 0.35 * H * 0.4);
        return [x, y];
      },
      head: (u) => {
        const t = (u * cycles + strand.shift) % 1;
        return ease.outCubic(clamp01(t / 0.68));
      },
      tail: (u) => {
        const t = (u * cycles + strand.shift) % 1;
        return ease.inCubic(clamp01((t - 0.16) / 0.74));
      },
      width: (u) => {
        const t = (u * cycles + strand.shift) % 1;
        return wispW * Math.sin(clamp01(t) * Math.PI) ** 1.15;
      },
      taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.75,
      color: ['secondary', 'primary', 'accent'],
      alpha: flat ? 1 : 0.72,
      glow: 0.65,
      close: wispClose,
    });
  }

  // ---- 4. Machined crankcase breather pipe nozzle & ribbed flange collar at the origin
  fx.shape(breatherVentPipe, {
    name: 'ventPipe',
    pos: [0, 0],
    size: pipeS * (0.94 + 0.06 * k),
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.32 : 0.06,
    p: {
      cycles,
      amber,
    },
    close: { size: shut },
  });

  // ---- 5. Buoyant billowing oil-mist puffs rising from the breather mouth (life <= 1.0 divides PERIOD = 2; negative buoyancy gravity)
  const puffSizeOver = pix ? keys([0, 0.38], [0.2, 1], [0.74, 0.62], [1, 0]) : keys([0, 0.28], [0.22, 1], [1, 0.28]);
  fx.sprites({
    name: 'mistPuffs',
    sprite: 'puff',
    rate: (10 + 10 * density) * fx.intensity,
    life: [0.62, 1.0],
    from: { shape: 'box', w: pipeS * 0.45, h: 0.12, at: [0, pipeS * 0.24] },
    dir: UP,
    spread: 0.42 + 0.25 * Math.min(1.6, curl),
    speed: [0.65 * H * 0.45, 1.25 * H * 0.45],
    gravity: -1.35 * (0.7 + 0.3 * H * 0.45),
    drag: 1.45,
    wobble: calm ? undefined : { amp: 0.14 * curl, freq: 1.4 },
    size: [0.11 * (0.7 + 0.3 * density), 0.2 * (0.7 + 0.3 * density)],
    sizeOver: puffSizeOver,
    alphaOver: pix ? undefined : fade(0.14, 0.42),
    color: ['primary', 'secondary', 'accent'],
    glow: 0.4,
    close: shrinkOut,
  });

  // ---- 6. Fine aerosol oil-haze motes drifting upward into the garage rafters (life <= 1.0 divides PERIOD = 2)
  const moteSizeOver = pix ? keys([0, 0.35], [0.18, 1], [0.74, 0.6], [1, 0]) : keys([0, 0.2], [0.2, 1], [1, 0.22]);
  fx.sprites({
    name: 'rafterHaze',
    sprite: 'mote',
    rate: fx.p.hazeMotes * fx.intensity,
    life: [0.65, 1.0],
    from: { shape: 'box', w: plumeW * 1.15, h: H * 0.55, at: [0, H * 0.62] },
    dir: UP,
    spread: 1.8,
    speed: [0.2, 0.62],
    gravity: -0.82,
    drag: 1.6,
    wobble: calm ? undefined : { amp: 0.11 * curl, freq: 1.2 },
    size: [0.055, 0.105],
    sizeOver: moteSizeOver,
    alphaOver: pix ? undefined : fade(0.16, 0.38),
    color: ['core', 'accent', 'secondary'],
    glow: 0.92,
    close: shrinkOut,
  });

  // ---- 7. Glinting condensed oil droplets weeping around the breather collar (positive falling gravity; 0 for none)
  if (fx.p.droplets >= 1) {
    const dropSizeOver = pix ? keys([0, 0.48], [0.2, 1], [0.74, 0.58], [1, 0]) : keys([0, 0.24], [0.2, 1], [1, 0.2]);
    fx.sprites({
      name: 'oilDroplets',
      sprite: 'spark',
      rate: fx.p.droplets * fx.intensity,
      life: [0.34, 0.5],
      from: { shape: 'ring', r: pipeS * 0.34, at: [0, pipeS * 0.2] },
      dir: UP,
      spread: 1.7,
      speed: [0.35, 0.95],
      gravity: 3.2,
      drag: 1.8,
      size: [0.05, 0.085],
      aspect: [1.8, 3.0],
      rot: 'velocity',
      sizeOver: dropSizeOver,
      alphaOver: pix ? undefined : fade(0.1, 0.35),
      color: ['core', 'accent', 'secondary'],
      glow: 1,
      close: shrinkOut,
    });
  }

  // ---- 8. Warm pit-bay overhead light & gentle idling breather hiss audio
  fx.light({
    name: 'light',
    pos: [0, H * 0.38],
    color: 'primary',
    intensity: (u) => (0.75 + 0.18 * Math.cos(u * TAU * cycles)) * (0.55 + 0.45 * amber),
    radius: H * 1.4 + 1,
    close: { alpha: keys([0, 1], [0.85, 0]) },
  });

  fx.sound('rain', { loop: true, volume: 0.24, pitch: 0.72 + 0.12 * cycles });
  fx.sound('whoosh', { when: 'stop', volume: 0.36, pitch: 0.8 });
}

export default defineEffect({
  id: 'smoke.gearbox-oil-mist',
  title: 'Gearbox Oil Mist',
  category: 'smoke',
  kind: 'vapour',
  objects: ['ventPipe'],
  source: 'gearbox-oil-mist/breather-plume-pit-wall',
  use: 'A warm curling plume of oil mist breathes rhythmically out of an idling crankcase vent pipe and thins into rafter haze; play at the engine breather nozzle until stopped.',
  find: {
    en: [
      'oil mist',
      'gearbox mist',
      'crankcase breather',
      'engine smoke',
      'pit wall plume',
      'amber vapour',
      'vent puff',
      'garage haze',
    ],
    zh: ['变速箱油雾', '曲轴箱透气', '引擎油烟', '琥珀蒸汽', '车库烟雾', '怠速油雾'],
  },
  events: ['ambient.dust', 'weather.fog', 'fire.burn'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.25,
  center: [0, 1.15],
  // At plumeHeight 3.4, mistDensity 1.85, curlAmp 1.85, pipeSize 0.85 and hazeMotes 32, plume quad and rising mist stay within 4.15 units of center.
  extentMax: 4.15,
  elemental: true,
  params: {
    ventPuffRate: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Engine-idle breather puff pulses per 2 s loop; rounded to a whole number so the loop has no jump.',
    },
    mistDensity: {
      default: 1,
      min: 0.45,
      max: 1.85,
      about: 'Thickness of the curling oil-mist puffs and rising vapor cloud.',
    },
    amberTint: {
      default: 0.72,
      min: 0.15,
      max: 1,
      about: 'Balance between warm glowing amber oil haze and deeper smoky crankcase vapour.',
    },
    plumeHeight: {
      default: 2.35,
      min: 1.35,
      max: 3.4,
      about: 'How high the curling oil-mist plume climbs toward the garage rafters in units.',
    },
    curlAmp: {
      default: 1,
      min: 0.25,
      max: 1.85,
      about: 'Side-to-side lazy curl amplitude of the rising breather plume and vapor wisps.',
    },
    pipeSize: {
      default: 0.78,
      min: 0.45,
      max: 1.2,
      about: 'Scale of the machined crankcase breather pipe and bolted flange collar at the base in units.',
    },
    hazeMotes: {
      default: 14,
      min: 4,
      max: 32,
      about: 'Fine aerosol mist motes drifting upward into the rafters per second.',
    },
    droplets: {
      default: 10,
      min: 0,
      max: 28,
      about: 'Glinting condensed oil droplets weeping around the breather nozzle per second; 0 for none.',
    },
  },
  variants: {
    pitWallIdle: {
      about: 'Warm race-garage idle: glowing golden-amber oil mist curling slowly from a steel breather with rich rafter haze.',
      colors: ['#ffaa38', '#422820', '#ffe48a', '#fff7db'],
      params: { ventPuffRate: 1, amberTint: 0.95, mistDensity: 1.35, hazeMotes: 24, curlAmp: 1.3 },
    },
    hotGearbox: {
      about: 'Overheated track-session sump: rapid three-pulse copper-crimson vapor billowing tall with dense spitting oil droplets.',
      colors: ['#ff5c26', '#4a1612', '#ffd266', '#fff2cc'],
      params: { ventPuffRate: 3, mistDensity: 1.75, plumeHeight: 3.1, droplets: 26, amberTint: 0.88 },
    },
    coldStartup: {
      about: 'Pale blue-grey morning warmup mist: slow gentle smoky puffs with low amber tint, compact height and no oil droplets.',
      colors: ['#9ec4e6', '#2e3c52', '#d6ecff', '#ffffff'],
      params: { ventPuffRate: 1, amberTint: 0.22, plumeHeight: 1.6, mistDensity: 0.75, droplets: 0 },
      speed: 0.8,
    },
    cleanVent: {
      about: 'Minimal workshop breather: narrow straight vapor column with thin mist, crisp rim glints and the curling ribbon wisps turned off.',
      colors: ['#e0b872', '#333b4a', '#fff0c2', '#ffffff'],
      params: { curlAmp: 0.3, mistDensity: 0.55, pipeSize: 0.95, hazeMotes: 8 },
      parts: { curlWisps: { off: true } },
    },
    paleDustHaze: {
      about: 'Fine chalky grains drift upward through a pale haze of dust.',
      colors: ['#e1ded6', '#ada99f', '#efebe1', '#faf8f2'],
      speed: 0.58,
      glow: 0.05,
      intensity: 1.4,
      params: {
        ventPuffRate: 1,
        mistDensity: 0.9,
        amberTint: 0.22,
        plumeHeight: 2.4,
        curlAmp: 0.85,
        pipeSize: 0.7,
        hazeMotes: 32,
        droplets: 0,
      },
      parts: {
        ventPipe: { off: true },
        curlWisps: { off: true },
        light: { off: true },
        mistPuffs: { size: 0.92 },
        rafterHaze: { size: 0.76 },
      },
    },
    creaseWisps: {
      about: 'Thin pearl-grey wisps curl slowly upward from a narrow crease.',
      colors: ['#dce4e6', '#9baeb6', '#f6f4ea', '#fffefa'],
      speed: 0.74,
      glow: 0.08,
      params: {
        ventPuffRate: 1,
        mistDensity: 0.48,
        amberTint: 0.16,
        plumeHeight: 2.45,
        curlAmp: 1.52,
        pipeSize: 0.45,
        droplets: 0,
      },
      parts: {
        ventPipe: { off: true },
        rafterHaze: { off: true },
        light: { off: true },
        plume: { size: 0.88, colors: ['#899da6', '#566a79', '#b9c8ca'] },
        mistPuffs: { off: true },
        curlWisps: { size: 1.65 },
      },
    },
    stemMist: {
      about: 'Long mint-white wisps twist through a veil of mist when placed at the base of a stem.',
      colors: ['#b5dcd0', '#76a9a2', '#edf9ed', '#f7fff6'],
      speed: 0.52,
      glow: 0.52,
      params: {
        ventPuffRate: 1,
        mistDensity: 0.76,
        amberTint: 0.15,
        plumeHeight: 3.4,
        curlAmp: 1.24,
        pipeSize: 0.45,
        droplets: 0,
      },
      parts: {
        ventPipe: { off: true },
        light: { off: true },
        rafterHaze: { off: true },
        mistPuffs: { off: true },
        plume: { size: 0.55, colors: ['#93baab', '#688c88', '#c2e2d7'] },
        curlWisps: { size: 1.85 },
      },
    },
    wallBreath: {
      about: 'Soft white vapor rises in slow breaths when placed along a wall seam.',
      colors: ['#edf4f7', '#acbbc6', '#ffffff', '#ffffff'],
      speed: 0.66,
      glow: 0.08,
      params: {
        ventPuffRate: 1,
        mistDensity: 1.25,
        amberTint: 0.15,
        plumeHeight: 2.15,
        curlAmp: 0.55,
        pipeSize: 0.55,
        droplets: 0,
      },
      parts: {
        ventPipe: { off: true },
        light: { off: true },
        rafterHaze: { off: true },
        plume: { size: 1.23 },
        mistPuffs: { size: 1.65, colors: ['#778694', '#566573', '#adbcc7'] },
        curlWisps: { off: true },
      },
    },
    greenLightVent: {
      about: 'Dark steel machine vent glowing with pulsing green lights as cool luminous mist curls upward.',
      colors: ['#22dd55', '#2a3742', '#70ff98', '#d8ffe6'],
      glow: 1.35,
      params: {
        ventPuffRate: 2,
        mistDensity: 1.35,
        amberTint: 0.95,
        plumeHeight: 2.35,
        curlAmp: 0.95,
        pipeSize: 1.12,
        hazeMotes: 18,
        droplets: 0,
      },
      parts: {
        ventPipe: { colors: ['#18ff55', '#2b3944', '#66ff94'], glow: 1.55 },
        mistPuffs: { colors: ['#c2eed6', '#3d5e56', '#4dff88'], size: 1.1 },
        curlWisps: { colors: ['#8ce8b8', '#33524c', '#38ff72'] },
        rafterHaze: { colors: ['#28ff66', '#6eff9a', '#d8ffe6'], size: 0.9, glow: 1.35 },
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
