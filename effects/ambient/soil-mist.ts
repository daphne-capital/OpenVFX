import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { soilBed, soilMistBank } from '../../shapes/ambient-soil-mist.ts';

type Params =
  | 'area'
  | 'height'
  | 'density'
  | 'driftSpeed'
  | 'parting'
  | 'billow'
  | 'soilDepth'
  | 'wisps';

// Six seconds is an exact whole number of frames in stepped themes (90 at 15 fps, 72 at 12 fps),
// and particle lifetimes (2 s and 3 s) divide it evenly so the loop closes seamlessly.
const PERIOD = 6;
const RELEASE = 1.2;

/**
 * Shared builder for full and reduced-motion plays.
 * Draws a sculpted bare tilled soil bed along the ground with layered drifting mist bands weaving behind
 * and right across the topsoil, parting into clear gaps so earth clods and furrows show through.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const halfW = fx.p.area * 0.5;
  const H = fx.p.height;
  const density = fx.p.density * Math.min(1.35, 0.68 + 0.32 * Math.sqrt(fx.intensity));
  const parting = fx.p.parting;
  const billow = fx.p.billow;
  const soilDepth = fx.p.soilDepth;
  const drift = calm ? 0 : Math.round(fx.p.driftSpeed);

  const flat = fx.look.solid > 0;
  const flatFlag = flat ? 1 : 0;
  const soft = fx.look.edge > 0.2;

  // Per-play random phases so repeated seeds show distinct soil contours and mist formations.
  const pSoil = fx.rand.next();
  const pBack = fx.rand.next();
  const pLow = fx.rand.next();

  // Integer periodic cycle counts per 6 s loop so U = 0 and U = 1 align with zero seam.
  const dir = drift === 0 ? 0 : Math.sign(drift);
  const mag = Math.abs(drift);
  const scrollBack = drift;
  const scrollLow = dir * (mag === 0 ? 0 : Math.min(4, mag + 1));

  // On stop(): flat themes shrink size to 0 alongside `thin` so zero ghosts or pixel checkerboards linger;
  // soft themes thin and fade cleanly over the release window.
  const bankClose = flat
    ? { size: keys([0, 1], [0.48, 0.60], [0.74, 0]), p: { thin: keys([0, 1], [0.66, 0]) } }
    : { alpha: keys([0, 1], [0.86, 0]), p: { thin: keys([0, 1], [0.86, 0]) } };

  // Generous broad bare soil bed sitting cleanly across the lower third of the composition.
  const soilHalfH = 1.24 * soilDepth;
  const soilCenterY = -0.36 - 0.14 * soilDepth;

  // ---- 1. Far drifting mist veil rising gently behind the bare soil ridge (`backMist`)
  const backH = H * 0.98;
  fx.shape(soilMistBank, {
    name: 'backMist',
    pos: [0, backH * 0.42 - 0.04],
    size: [halfW * 0.98, backH * 0.54],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.16 : 0,
    alpha: flat ? 1 : 0.86,
    p: {
      scroll: scrollBack,
      scale: billow * 0.88,
      density: density * 1.06,
      parting: Math.min(0.92, parting + 0.04),
      phase: pBack,
      seed: 0.21,
      thin: 1,
      pale: flat ? 0.52 : 0.64,
      flat: flatFlag,
    },
    close: bankClose,
  });

  // ---- 2. Bare tilled soil bed beneath the mist (`soilBed`, declared in `objects`)
  // Uses `secondary` as main earth body so cool mist (`primary`/`accent`) and soil (`secondary`) separate naturally.
  fx.shape(soilBed, {
    name: 'soilBed',
    pos: [0, soilCenterY],
    size: [halfW * 0.97, soilHalfH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0,
    alpha: flat ? 1 : 0.97,
    p: {
      depth: soilDepth,
      phase: pSoil,
      thin: 1,
      flat: flatFlag,
    },
    close: bankClose,
  });

  // ---- 3. Low creeping foreground mist draping and drifting right over the bare soil (`lowMist`)
  const lowH = H * 0.68;
  fx.shape(soilMistBank, {
    name: 'lowMist',
    pos: [0, lowH * 0.24 - 0.50],
    size: [halfW * 0.96, lowH * 0.50],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.18 : 0,
    alpha: flat ? 1 : 0.74,
    p: {
      scroll: scrollLow,
      scale: billow * 1.18,
      density: density * (flat ? 1.24 : 1.00),
      parting: Math.max(0.12, parting + (flat ? 0.02 : 0.04)),
      phase: pLow,
      seed: 0.73,
      thin: 1,
      pale: flat ? 0.44 : 0.58,
      flat: flatFlag,
    },
    close: bankClose,
  });

  // ---- 4. Slow horizontal mist wisps gliding along the soil surface (`mistWisps`)
  // Life [2, 3] divides the 6 s period cleanly; subtle negative gravity lets game gravity/wind reach them.
  const clipX = halfW * 0.86;
  const clipEdge = (p: Particle): void => {
    const edge = Math.max(0, 1 - Math.max(0, Math.abs(p.x) - clipX * 0.60) / Math.max(clipX * 0.40, 0.2));
    if (flat) {
      p.size *= edge;
    } else {
      p.alpha *= edge;
    }
  };

  if (!calm && fx.p.wisps > 0.01) {
    const wispRate = fx.p.wisps * fx.intensity * (fx.p.area / 7.4) * (flat ? 0.48 : 1);
    const driftVel = mag === 0 ? 0.22 : 0.30 * mag;
    const travel = driftVel * 3;
    const spawnW = Math.max(1.8, fx.p.area * 0.72 - travel * 0.35);
    const wispColors = fx.recoloured('mistWisps', true) ? (['primary', 'accent'] as const) : (['core', 'primary', 'accent'] as const);

    fx.sprites({
      name: 'mistWisps',
      sprite: 'mote',
      rate: Math.min(34, wispRate),
      life: [2, 3],
      from: {
        shape: 'box',
        w: spawnW,
        h: H * 0.40,
        at: [dir === 0 ? 0 : -dir * Math.min(halfW * 0.16, travel * 0.30), H * 0.22 - 0.12],
      },
      dir: dir < 0 ? Math.PI : 0,
      spread: dir === 0 ? TAU : 0.14,
      speed: [driftVel * 0.72, driftVel * 1.24],
      gravity: -0.08,
      drag: 0.14,
      wobble: { amp: 0.05, freq: 0.32 },
      size: flat ? [0.075, 0.125] : [0.34, 0.58],
      aspect: flat ? [3.2, 4.6] : [2.8, 4.4],
      rot: 0,
      sizeOver: flat
        ? keys([0, 0.14], [0.22, 1], [0.74, 0.84], [1, 0])
        : keys([0, 0.58], [0.30, 1], [0.76, 1.05], [1, 0.70]),
      alpha: flat ? 1 : Math.min(0.36, 0.20 * density + 0.08),
      alphaOver: flat ? undefined : fade(0.28, 0.34),
      color: wispColors,
      glow: soft ? 0.20 : 0,
      each: clipEdge,
      close: flat ? { size: keys([0, 1], [0.32, 0]) } : { alpha: keys([0, 1], [0.56, 0]) },
    });
  }

  // ---- 5. Damp cool vapor droplets lifting gently off the bare soil into the mist (`dewMotes`)
  // Life [1.2, 2] divides the 6 s loop cleanly; real negative gravity responds authentically to `gravity: 0` & `wind`.
  const dewRate = Math.min(20, (3.6 + 3.2 * density) * fx.intensity * (fx.p.area / 7.4) * (calm ? 0.45 : 1));
  const dewColors = fx.recoloured('dewMotes', true) ? (['primary', 'accent'] as const) : (['accent', 'core', 'primary'] as const);
  fx.sprites({
    name: 'dewMotes',
    sprite: 'puff',
    rate: dewRate,
    life: [1.2, 2],
    from: {
      shape: 'box',
      w: fx.p.area * 0.68,
      h: 0.34,
      at: [0, -0.08],
    },
    dir: Math.PI * 0.5 - (calm ? 0 : Math.atan2(drift * 0.24, 1)),
    spread: 0.45,
    speed: calm ? [0.04, 0.10] : [0.10, 0.24],
    gravity: -0.22,
    drag: 0.55,
    wobble: calm ? undefined : { amp: 0.04, freq: 0.65 },
    size: flat ? [0.075, 0.13] : [0.14, 0.26],
    sizeOver: keys([0, 0.20], [0.28, 1], [0.76, 0.80], [1, 0]),
    alpha: flat ? 1 : Math.min(0.42, 0.24 * density + 0.10),
    alphaOver: flat ? undefined : fade(0.24, 0.38),
    color: dewColors,
    glow: soft ? 0.26 : 0,
    each: clipEdge,
    close: flat ? { size: keys([0, 1], [0.32, 0]) } : { alpha: keys([0, 1], [0.56, 0]) },
  });

  // ---- 6. Cool ambient ground mist glow (shares `backMist` part) and quiet wind bed
  fx.light({
    name: 'backMist',
    pos: [0, H * 0.32],
    color: 'primary',
    intensity: (u) => (0.34 + 0.08 * Math.sin(u * TAU)) * Math.min(1.4, 0.65 + 0.35 * density),
    radius: halfW * 1.15,
    close: { alpha: ramp(1, 0, ease.out) },
  });

  fx.sound('whoosh', { loop: true, volume: Math.min(0.50, 0.18 + 0.12 * fx.p.density) });
}

export default defineEffect({
  id: 'ambient.soil-mist',
  title: 'Blue-Grey Mist over Soil',
  category: 'ambient',
  kind: 'fog',
  objects: ['soilBed'],
  use: 'Cool blue-grey mist drifts low in rolling bands over a bed of bare tilled soil, parting into gaps so earth clods and furrows show through. Place it along damp ground or moorland and stop it when the air clears.',
  find: {
    en: [
      'blue grey mist over soil',
      'blue-grey mist over soil',
      'mist over soil',
      'mist over bare soil',
      'fog over dirt',
      'ground mist over earth',
      'cool mist over soil',
      'moorland mist',
      'damp earth fog',
      'low mist over ground',
    ],
    zh: ['土壤上的蓝灰雾', '泥土薄雾', '地面蓝雾', '荒地晨雾', '低空土雾', '潮湿泥土雾气'],
  },
  events: ['weather.fog', 'ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 3.75,
  center: [0, 0.45],
  // At max area (11.8 -> halfW 5.9), max height (4.6) and max soilDepth (1.55), reach stays within 6.4 units.
  extentMax: 6.4,
  params: {
    area: {
      default: 7.4,
      min: 5.0,
      max: 11.8,
      about: 'Width of the bare soil bed and drifting mist band across the ground in units.',
    },
    height: {
      default: 3.4,
      min: 2.0,
      max: 4.6,
      about: 'How high the mist banks rise above the bare soil surface in units.',
    },
    density: {
      default: 1.0,
      min: 0.4,
      max: 1.8,
      about: 'How thick the mist layers are: 0.4 is a sheer veil over the soil, 1.8 a heavy blanket.',
    },
    driftSpeed: {
      default: 1,
      min: -3,
      max: 3,
      about: 'Horizontal drift in tile cycles per 6 s loop; negative drifts left, 0 rolls gently in place.',
    },
    parting: {
      default: 0.48,
      min: 0.12,
      max: 0.84,
      about: 'How widely the mist parts into clear pockets revealing the bare soil beneath: 0.12 dense cover, 0.84 broken ribbons.',
    },
    billow: {
      default: 1.1,
      min: 0.55,
      max: 2.1,
      about: 'Scale of the rolling mist curls and undulations: 0.55 broad sheets, 2.1 fine tendrils.',
    },
    soilDepth: {
      default: 1.0,
      min: 0.55,
      max: 1.55,
      about: 'Thickness and mound height of the bare tilled soil bed beneath the mist.',
    },
    wisps: {
      default: 9,
      min: 0,
      max: 22,
      about: 'Horizontal drifting mist wisps gliding just above the soil per second; 0 for none.',
    },
  },
  variants: {
    moonlitSoil: {
      about: 'Silver moonlight catches low wisps of mist above dark indigo furrows.',
      colors: ['#cdd9f6', '#20203b', '#eff4ff', '#fafbff'],
      speed: 0.5,
      glow: 1.2,
      parts: { backMist: { offset: [0, -0.55], size: 0.85 } },
      params: { height: 2.2, density: 0.72, parting: 0.65, billow: 0.65, soilDepth: 1.22, wisps: 3 },
    },
    slateLoam: {
      about: 'Cool blue-grey mist drifting steadily over dark loamy bare soil with clean parting gaps.',
      colors: ['#8fa6bc', '#4f4239', '#c7d8e8', '#eef5fc'],
      params: { density: 1.15, parting: 0.54, height: 3.0, wisps: 10 },
    },
    peatBog: {
      about: 'Thick pale-green marsh mist hugging deep wet peat soil with heavy rolling billows.',
      colors: ['#7bbf88', '#3c382c', '#bce8b0', '#eaffdf'],
      params: { density: 1.6, height: 4.0, parting: 0.28, billow: 1.55, soilDepth: 1.35, wisps: 16 },
    },
    dawnClay: {
      about: 'Warm amber sunrise haze thinning over wide red-clay earth with slow sparse wisps.',
      colors: ['#e0b48a', '#7c4636', '#f7dec0', '#fff7e8'],
      params: { area: 10.2, density: 0.68, parting: 0.72, height: 2.6, wisps: 4 },
    },
    frostFurrow: {
      about: 'Crisp icy mist skimming briskly across frozen dark furrows with fine curling tendrils.',
      colors: ['#9ec8e8', '#3e4756', '#dff2ff', '#ffffff'],
      params: { driftSpeed: 2, billow: 1.85, height: 2.5, density: 1.25, soilDepth: 0.85, wisps: 15 },
    },
    nightMoor: {
      about: 'Tall moody violet-slate mist rolling backward over deep moorland soil.',
      colors: ['#7a78a8', '#383040', '#b8b6db', '#ecebff'],
      params: { driftSpeed: -2, height: 4.3, density: 1.5, parting: 0.38, soilDepth: 1.25 },
    },
    darkShore: {
      about: 'Dense silver-blue sea mist surging briskly in rolling swells over a dark rocky shore.',
      colors: ['#88acc4', '#141b24', '#d8e8f4', '#f4faff'],
      speed: 1.35,
      glow: 1.15,
      parts: {
        soilBed: { colors: ['#243242', '#10151d', '#475e75', '#647f99'] },
        lowMist: { offset: [0, 0.04], size: 1.04 },
      },
      params: { area: 9.2, height: 3.9, density: 1.65, driftSpeed: 3, parting: 0.36, billow: 1.55, soilDepth: 0.96, wisps: 21 },
    },
    blueCobbles: {
      about: 'Low blue dusk mist drifting softly over wet grey cobbles with parted stone gaps.',
      colors: ['#227be6', '#333b46', '#69b8ff', '#d4ecff'],
      speed: 0.8,
      glow: 1.1,
      parts: {
        soilBed: { colors: ['#5c6876', '#282f38', '#8391a3', '#a6b3c4'] },
        backMist: { offset: [0, -0.34], stretch: [1.04, 0.72] },
        lowMist: { offset: [0, 0.06], stretch: [1.02, 0.88] },
        dewMotes: { off: true },
      },
      params: { area: 8.6, height: 2.2, density: 1.2, driftSpeed: 1, parting: 0.46, billow: 1.0, soilDepth: 0.72, wisps: 12 },
    },
    desertMistDome: {
      about: 'Thick grey vapour forms a soft billowing mist dome over warm dry desert sand.',
      colors: ['#8c9298', '#565c63', '#bac1c8', '#e6eaee'],
      speed: 0.7,
      glow: 0.85,
      parts: {
        soilBed: { colors: ['#c79d68', '#8c6137', '#e3c08d', '#f2d9b1'], offset: [0, -0.04], stretch: [1.04, 0.76] },
        backMist: { offset: [0, 0.02], stretch: [0.68, 1.04] },
        lowMist: { offset: [0, 0.04], stretch: [0.84, 0.78] },
        dewMotes: { off: true },
      },
      params: { area: 8.2, height: 3.9, density: 1.65, driftSpeed: 0, parting: 0.14, billow: 0.62, soilDepth: 0.8, wisps: 5 },
    },
    waterRollingMist: {
      about: 'Dense neutral grey mist rolls steadily across dark steel-blue lake water in billowing banks.',
      colors: ['#8d949b', '#525a63', '#c0c7ce', '#e6ebef'],
      speed: 1.15,
      glow: 0.9,
      parts: {
        soilBed: { colors: ['#2b648a', '#0e2d47', '#7ab3d4', '#cfe8f7'], offset: [0, -0.14], stretch: [1.04, 0.48] },
        lowMist: { offset: [0, -0.04], stretch: [1.02, 0.90] },
        dewMotes: { off: true },
      },
      params: { area: 8.8, height: 3.1, density: 1.5, driftSpeed: 2, parting: 0.34, billow: 1.2, soilDepth: 0.78, wisps: 18 },
    },
    shiveringGreyFog: {
      about: 'Pure fine-grained grey fog noise shivering continuously in opposing dense layers without ground or parting.',
      colors: ['#858b93', '#494f56', '#bcc3ca', '#e0e5ea'],
      speed: 2.6,
      glow: 0.2,
      parts: {
        soilBed: { off: true },
        backMist: { offset: [0, -0.7], stretch: [1.04, 1.26] },
        lowMist: { offset: [0, -0.55], rotation: 3.14159, stretch: [1.04, 1.38], speed: 1.35, alpha: 0.9 },
        mistWisps: { offset: [0, -0.35], size: 0.34, alpha: 0.78, speed: 2.2 },
        dewMotes: { offset: [0, 0.1], size: 0.44, alpha: 0.72, speed: 2.2 },
      },
      params: { area: 8.2, height: 4.2, density: 1.05, driftSpeed: 3, parting: 0.34, billow: 2.1, soilDepth: 0.55, wisps: 22 },
    },
    rollingFrostFog: {
      about: 'Heavy icy blue-white frost fog rolling downward in dense billowing banks and sinking vapor plumes.',
      colors: ['#74c4f5', '#2f6ea8', '#bceaff', '#f0fbff'],
      speed: 0.95,
      glow: 1.0,
      parts: {
        soilBed: { off: true },
        backMist: { offset: [-0.40, -0.45], rotation: -0.36, stretch: [1.05, 1.30], alpha: 0.96 },
        lowMist: { offset: [0.38, -0.05], rotation: -0.22, stretch: [1.12, 1.32], alpha: 0.94, speed: 1.15 },
        mistWisps: { offset: [0.05, -0.05], rotation: -0.34, size: 1.65, alpha: 0.95 },
        dewMotes: { offset: [-0.08, 0.75], rotation: 2.70, size: 1.65, alpha: 0.58 },
      },
      params: { area: 7.8, height: 4.5, density: 1.8, driftSpeed: 2, parting: 0.28, billow: 1.2, soilDepth: 0.55, wisps: 22 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
