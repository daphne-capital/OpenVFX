import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { capNozzle, coatPocket, hallwayRay, mistCloud } from '../../shapes/smoke-inhaler-mist-puff.ts';

type Params =
  | 'plumeSize'
  | 'fadeTime'
  | 'pocketWidth'
  | 'capScale'
  | 'lightBeam'
  | 'zipSpeed'
  | 'puffCount'
  | 'glintCount';

const DUR = 1.48;
const UP = Math.PI / 2;

function snapZero(v: number, flat: boolean, cut = 0.25): number {
  return flat && v < cut ? 0 : v;
}

function make(fx: Fx<Params>, calm: boolean): void {
  const plume = fx.p.plumeSize;
  const fadeT = fx.p.fadeTime;
  const pockW = fx.p.pocketWidth;
  const capS = fx.p.capScale;
  const beam = fx.p.lightBeam;
  const zSpd = fx.p.zipSpeed;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();

  // Timing layout: coat pocket unzips, plastic cap clicks back, soft pale mist rises & thins over ~1 s.
  const zipDur = 0.21 / zSpd;
  const capAt = Math.min(0.18, zipDur * 0.52);
  const clickAt = capAt + 0.13 / zSpd;
  const puffAt = clickAt + 0.03;
  const puffDur = Math.min(1.38 - puffAt, Math.max(0.45, fadeT));
  const pocketDur = Math.min(1.36, Math.max(1.06, puffAt + puffDur * 0.78));

  // Scene geometry in effect units (deep rounded pocket pouch + prominent emerging cap & nozzle).
  const pocketY = -0.68;
  const pocketQuadW = pockW / 0.76;
  const pocketQuadH = 0.78;
  const pocketMouthY = pocketY + pocketQuadH * 0.32;

  const capQuadW = 0.68 * capS;
  const capQuadH = 0.62 * capS;
  const capY = pocketMouthY + capQuadH * 0.24;
  const nozzleY = capY + capQuadH * 0.24;

  // ---- 1. Coat pocket unzipping cleanly left-to-right
  const pocketScale = (u: number): number => {
    if (u < 0.1) return 0.48 + 0.52 * ease.outBack(u / 0.1);
    if (u > 0.94) return 0;
    if (u > 0.78) return snapZero(1 - ease.in((u - 0.78) / 0.16), flat);
    return 1;
  };
  fx.shape(coatPocket, {
    name: 'coatPocket',
    at: 0,
    dur: pocketDur,
    pos: [0, pocketY],
    size: [(u) => pocketQuadW * pocketScale(u), (u) => pocketQuadH * pocketScale(u)],
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: 0.28,
    p: {
      zip: (u) => {
        const t = u * pocketDur;
        return ease.inOut(clamp01(t / Math.max(zipDur, 0.08)));
      },
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Slanted hallway light shaft drawn BEHIND the rising mist so it illuminates without slicing across flat clouds
  const rayAt = puffAt + 0.01;
  const rayDur = Math.max(0.36, Math.min(1.36 - rayAt, puffDur * 0.92));
  const raySize = 1.12 * (0.75 + 0.25 * plume);
  const rayScale = (u: number): number => {
    if (!flat) return 1;
    if (u < 0.18) return 0.35 + 0.65 * ease.out(u / 0.18);
    if (u > 0.9) return 0;
    if (u > 0.68) return snapZero(1 - ease.in((u - 0.68) / 0.22), flat, 0.3);
    return 1;
  };
  fx.shape(hallwayRay, {
    name: 'hallwayLight',
    at: rayAt,
    dur: rayDur,
    pos: [-0.05, nozzleY + 0.44 * plume],
    size: (u) => raySize * rayScale(u),
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    glow: 0.9,
    alpha: flat ? 0.9 : keys([0, 0], [0.22, 0.82], [0.6, 0.62], [1, 0]),
    p: {
      beam,
      solid: flat ? 1 : 0,
    },
  });
  fx.light({
    name: 'hallwayLight',
    at: puffAt,
    dur: rayDur,
    pos: [0, nozzleY + 0.45 * plume],
    color: 'primary',
    intensity: keys([0, 0.2], [0.22, 0.78 * Math.min(1.5, beam)], [0.65, 0.45], [1, 0]),
    radius: 2.2 * plume + 0.8,
  });

  // ---- 3. Small plastic cap emerging from pocket and clicking back to expose the nozzle
  const capDur = Math.max(0.52, pocketDur - capAt - 0.05);
  const capScaleCurve = (u: number): number => {
    const t = u * capDur;
    if (t < 0.11) return 0.38 + 0.62 * ease.outBack(t / 0.11);
    if (u > 0.92) return 0;
    if (u > 0.76) return snapZero(1 - ease.in((u - 0.76) / 0.16), flat);
    return 1;
  };
  fx.shape(capNozzle, {
    name: 'capNozzle',
    at: capAt,
    dur: capDur,
    pos: (u) => {
      const s = capScaleCurve(u);
      return [0, pocketMouthY + (capY - pocketMouthY) * s];
    },
    size: [(u) => capQuadW * capScaleCurve(u), (u) => capQuadH * capScaleCurve(u)],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: 0.42,
    p: {
      open: (u) => {
        const t = capAt + u * capDur;
        const clickElapsed = (t - clickAt) / 0.11;
        if (clickElapsed <= 0) return 0;
        if (clickElapsed >= 1) return 1;
        return ease.outBack(clickElapsed);
      },
      click: (u) => {
        const t = capAt + u * capDur;
        const dt = t - (clickAt + 0.03);
        if (dt < 0 || dt > 0.16) return 0;
        return Math.sin((dt / 0.16) * Math.PI);
      },
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Soft multi-lobed pale mist puff rising a few centimetres and thinning out in the hallway light
  const plumeRise = 0.78 * plume;
  const plumeSizeBase = 0.82 * plume;
  const plumeScaleCurve = (u: number): number => {
    if (flat) {
      if (u < 0.18) return 0.35 + 0.65 * ease.out(u / 0.18);
      if (u > 0.92) return 0;
      if (u > 0.66) return snapZero(1 - ease.in((u - 0.66) / 0.26), flat, 0.28);
      return 1 + 0.14 * ease.out((u - 0.18) / 0.48);
    }
    return 0.4 + 0.85 * ease.outCubic(u);
  };
  fx.shape(mistCloud, {
    name: 'mistPlume',
    at: puffAt,
    dur: puffDur,
    pos: (u) => [
      calm ? 0 : 0.1 * plume * Math.sin(u * Math.PI * 1.1 + phase * 6.28),
      nozzleY + 0.1 + plumeRise * ease.outCubic(u),
    ],
    size: (u) => plumeSizeBase * plumeScaleCurve(u),
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.72,
    alpha: flat ? 1 : keys([0, 0], [0.14, 0.94], [0.5, 0.78], [1, 0]),
    p: {
      spread: (u) => ease.out(u),
      lit: beam,
      phase,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Soft aerosol vapour puffs rising buoyantly from the open nozzle
  if (fx.p.puffCount > 0) {
    const emitWin = Math.min(0.15, puffDur * 0.25);
    const maxLife = Math.max(0.26, Math.min(puffDur * 0.82, 1.34 - puffAt - emitWin));
    const minLife = Math.max(0.18, maxLife * 0.56);
    fx.sprites({
      name: 'mistDroplets',
      at: puffAt,
      sprite: 'puff',
      count: fx.p.puffCount * k,
      emit: emitWin,
      life: [minLife, maxLife],
      from: { shape: 'box', w: 0.26 * capS, h: 0.08, at: [0, nozzleY + 0.06] },
      dir: UP,
      spread: 0.72,
      speed: calm ? [0.28 * plume, 0.58 * plume] : [0.48 * plume, 1.05 * plume],
      gravity: -(0.78 + 0.45 * plume),
      drag: 2.1,
      size: flat ? [0.095 * plume, 0.16 * plume] : [0.15 * plume, 0.25 * plume],
      sizeOver: pix ? keys([0, 0.35], [0.22, 1], [0.7, 0.85], [1, 0]) : keys([0, 0.35], [0.26, 1], [0.75, 1.15], [1, 0.22]),
      alpha: flat ? 0.86 : 0.46,
      alphaOver: pix ? undefined : fade(0.15, 0.44),
      wobble: calm ? undefined : { amp: 0.07 * plume, freq: 1.4 },
      color: ['core', 'primary', 'accent'],
      glow: 0.62,
    });
  }

  // ---- 6. Fine micro-droplet motes catching the slanted hallway light as the plume rises
  if (fx.p.glintCount > 0) {
    const moteAt = puffAt + 0.02;
    const emitWin = Math.min(0.18, puffDur * 0.28);
    const maxLife = Math.max(0.26, Math.min(puffDur * 0.82, 1.34 - moteAt - emitWin));
    const minLife = Math.max(0.18, maxLife * 0.52);
    fx.sprites({
      name: 'lightMotes',
      at: moteAt,
      sprite: 'mote',
      count: fx.p.glintCount * k,
      emit: emitWin,
      life: [minLife, maxLife],
      from: { shape: 'box', w: 0.5 * plume, h: 0.18 * plume, at: [0, nozzleY + 0.16] },
      dir: UP,
      spread: 0.85,
      speed: calm ? [0.22 * plume, 0.52 * plume] : [0.42 * plume, 0.92 * plume],
      gravity: -(0.85 + 0.42 * plume),
      drag: 1.7,
      size: [0.05, 0.09],
      sizeOver: pix ? keys([0, 0.35], [0.2, 1], [0.72, 0.8], [1, 0]) : keys([0, 0.35], [0.2, 1], [0.76, 0.8], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.14, 0.38),
      wobble: calm ? undefined : { amp: 0.08, freq: 1.7 },
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- Sound and subtle mechanical click feel
  fx.sound('sweep', { at: 0.02, volume: 0.32, pitch: 1.25 + 0.2 * zSpd });
  fx.sound('pop', { at: clickAt, volume: 0.45, pitch: 1.35 });
  fx.sound('whoosh', { at: puffAt, volume: 0.4, pitch: 1.15 });
  if (!calm) {
    fx.feel({ at: clickAt, shake: 0.025, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'smoke.inhaler-mist-puff',
  title: 'Inhaler Mist Puff',
  category: 'smoke',
  kind: 'vapour',
  objects: ['coatPocket', 'capNozzle'],
  source: 'inhaler-mist-puff/puff-cap-click-pocket',
  use: 'A coat pocket unzips and a small plastic cap clicks back, releasing a soft puff of pale mist that catches the hallway light and thins out.',
  find: {
    en: ['inhaler mist', 'mist puff', 'pocket zip', 'cap click', 'soft vapour', 'hallway light mist', 'aerosol puff', 'pale mist'],
    zh: ['吸入雾气', '口袋拉链', '轻柔水雾', '走廊光线', '薄雾散开'],
  },
  events: ['pickup.item'],
  timing: 'once',
  duration: DUR,
  extent: 2.0,
  extentMax: 3.35,
  center: [0, 0.12],
  elemental: true,
  params: {
    plumeSize: {
      default: 1,
      min: 0.55,
      max: 1.65,
      about: 'Size and upward reach of the soft rising mist puff in units.',
    },
    fadeTime: {
      default: 0.92,
      min: 0.5,
      max: 1.12,
      about: 'Seconds the rising mist puff lingers in the hallway light before thinning out.',
    },
    pocketWidth: {
      default: 1.18,
      min: 0.8,
      max: 1.75,
      about: 'Half-width of the unzipped coat pocket resting below the dispenser, in units.',
    },
    capScale: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Size of the small plastic inhaler cap and nozzle emerging from the pocket.',
    },
    lightBeam: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Width and brightness of the slanted hallway light catching the rising mist.',
    },
    zipSpeed: {
      default: 1,
      min: 0.55,
      max: 1.75,
      about: 'How quickly the coat pocket unzips and the small plastic cap clicks back.',
    },
    puffCount: {
      default: 14,
      min: 0,
      max: 30,
      about: 'Soft billowy mist puffs released from the nozzle; 0 for none.',
    },
    glintCount: {
      default: 16,
      min: 0,
      max: 34,
      about: 'Fine backlit mist motes catching the hallway light as the plume rises; 0 for none.',
    },
  },
  variants: {
    hallwayDawn: {
      about: 'Cool silver-blue mist rising from a charcoal-slate wool pocket into a warm morning hallway sunbeam.',
      colors: ['#cfe6f5', '#4c5c70', '#f0b86e', '#ffffff'],
      params: { plumeSize: 1.2, fadeTime: 1.05, lightBeam: 1.45, glintCount: 24 },
    },
    mintSpritz: {
      about: 'A crisp, brisk teal-mint pocket spritz with a snappy zip and quick fading mist cloud.',
      colors: ['#7af0d4', '#266b6b', '#44c2ff', '#ebfff9'],
      params: { zipSpeed: 1.55, fadeTime: 0.56, plumeSize: 0.85, puffCount: 22 },
      pitch: 1.2,
    },
    amberCoat: {
      about: 'A wide autumn wool coat pocket with a deep brass zip and a large lingering golden mist cloud.',
      colors: ['#f5d293', '#7a4526', '#e87a38', '#fff7e0'],
      params: { pocketWidth: 1.62, plumeSize: 1.48, fadeTime: 1.1, puffCount: 26, capScale: 1.25 },
      intensity: 1.2,
    },
    quietClick: {
      about: 'A subtle, compact pocket click releasing a single clean mist puff with no loose puffs or floating motes.',
      params: { plumeSize: 0.72, pocketWidth: 0.92, puffCount: 0, glintCount: 0, lightBeam: 0.65 },
      parts: { mistDroplets: { off: true }, lightMotes: { off: true } },
      volume: 0.6,
    },
    vanishingMist: {
      about: 'A pale cloud rises and fades away with a scattering of tiny water droplets.',
      colors: ['#d8ecf4', '#94b6ce', '#7bbddf', '#faffff'],
      parts: {
        coatPocket: { off: true },
        capNozzle: { off: true },
        hallwayLight: { size: 0.36 },
        lightMotes: { size: 1.55 },
      },
      params: { plumeSize: 1.24, fadeTime: 1.08, zipSpeed: 1.75, lightBeam: 0.4, puffCount: 6, glintCount: 14 },
      glow: 0.22,
      volume: 0,
    },
    blueSmokeCough: {
      about: 'A small cough of blue smoke billows upward and quickly fades away.',
      colors: ['#367fec', '#224893', '#568dd4', '#8ec4ff'],
      parts: { coatPocket: { off: true }, capNozzle: { off: true }, hallwayLight: { size: 0.46 } },
      params: { plumeSize: 0.76, fadeTime: 0.82, zipSpeed: 1.75, lightBeam: 0.5, puffCount: 0, glintCount: 0 },
      glow: 0.08,
      volume: 0,
    },
    starlitMist: {
      about: 'A small blue-violet cloud of mist catches starlight in tiny silver glints as it rises.',
      colors: ['#85aeff', '#514296', '#c8bcff', '#f4fcff'],
      parts: {
        coatPocket: { off: true },
        capNozzle: { off: true },
        hallwayLight: { size: 0.42 },
        lightMotes: { size: 1.15 },
        mistPlume: { size: 1.3 },
      },
      params: { plumeSize: 0.96, fadeTime: 1.12, zipSpeed: 1.75, lightBeam: 0.62, puffCount: 2, glintCount: 13 },
      speed: 0.72,
      glow: 0.55,
      volume: 0,
    },
    paleHush: {
      about: 'A soft shaft of pale light slowly dims to nothing.',
      colors: ['#fff0cd', '#c9c4b9', '#e7dac0', '#fff6df'],
      parts: { coatPocket: { off: true }, capNozzle: { off: true }, mistPlume: { off: true } },
      params: { puffCount: 0, glintCount: 0, lightBeam: 1.24, fadeTime: 1.12, zipSpeed: 1.75, plumeSize: 0.65 },
      scale: 1.55,
      speed: 0.72,
      intensity: 0.72,
      glow: 0.85,
      volume: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
