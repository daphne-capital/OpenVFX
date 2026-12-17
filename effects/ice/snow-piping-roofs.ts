import { defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { brassConeNozzle, pipingRoofSill } from '../../shapes/ice-snow-piping-roofs.ts';

type Param =
  | 'squeezePressure'
  | 'nozzleTipWidth'
  | 'coilTurns'
  | 'sillWidth'
  | 'beadHeight'
  | 'nozzleTilt'
  | 'snowDust'
  | 'frostGlints';

const DURATION = 1.45;
// All layers close cleanly before this share so stepped themes (12 fps pixel, 15 fps toon) end spotless.
const END_SHARE = 0.86;

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function buildSnowPiping(fx: Fx<Param>, calm: boolean): void {
  const { squeezePressure, nozzleTipWidth, sillWidth, beadHeight, nozzleTilt } = fx.p;
  const coilTurns = Math.round(fx.p.coilTurns);
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const px = fx.look.theme.pixel;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const endTime = DURATION * END_SHARE;
  const wScale = sillWidth * (0.9 + 0.1 * k);
  const hScale = sillWidth * 0.86 * (0.9 + 0.1 * k);
  const closeU = 0.7;

  // Higher squeezePressure completes the snow coil faster and gives a crisper lift-off & frost set.
  const pipeEndU = calm ? 0.28 : lerp(0.66, 0.44, Math.min(1, Math.max(0, (squeezePressure - 0.5) / 1.3)));

  const shrinkCurve = (u: number): number => {
    if (u < 0.08) return calm ? 1 : 0.82 + 0.18 * ease.outCubic(u / 0.08);
    if (u < closeU) return 1;
    const p = Math.min(1, (u - closeU) / Math.max(0.01, 0.94 - closeU));
    const s = 1 - ease.in(p);
    return flat && s < 0.34 ? 0 : Math.max(0, s);
  };

  // Frost coil growth curve: builds smoothly while squeezing, then holds full & firm as frost sets.
  const coilGrow = (u: number): number => {
    if (calm) return 0.92;
    if (u < 0.08) return 0.06;
    const t = Math.min(1, (u - 0.08) / Math.max(0.1, pipeEndU - 0.08));
    return 0.06 + 0.94 * ease.outCubic(t);
  };

  // Crystalline frost-setting sheen gliding across the settled snow bead right after the nozzle lifts away.
  const setSheen = (u: number): number => {
    if (u < pipeEndU) return 0;
    const t = (u - pipeEndU) / 0.22;
    return t >= 1 ? 0 : ease.outCubic(t);
  };

  // 1. Wooden rooftop sill, scalloped snow-lace trim, and tiered coiled snow rosette bead.
  fx.shape(pipingRoofSill, {
    name: 'roofSill',
    dur: endTime,
    pos: [0, -hScale * 0.08],
    size: [wScale, hScale],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.54 : 0.08,
    alpha: flat ? 1 : keys([0, 0.72], [0.09, 1], [closeU, 1], [0.95, 0]),
    p: {
      coil: coilGrow,
      set: setSheen,
      turns: coilTurns,
      height: beadHeight,
      tip: nozzleTipWidth,
      shrink: shrinkCurve,
      px,
    },
  });

  // 2. Spiraling first thread of white snow extruded downward from the nozzle tip into a neat helical coil on the sill.
  const threadDur = Math.max(0.36, endTime * (pipeEndU + 0.06));
  const threadW = (0.065 + 0.055 * nozzleTipWidth) * (sillWidth / 1.8) * (0.9 + 0.1 * k);
  fx.ribbon({
    name: 'snowThread',
    at: 0.06,
    dur: threadDur,
    path: (s) => {
      // Spiral narrows upward from the wide base on the sill toward the lifted brass nozzle tip.
      const theta = s * Math.PI * 2 * coilTurns;
      const rad = lerp(0.36, 0.05, s) * wScale * (0.85 + 0.15 * nozzleTipWidth);
      const x = Math.cos(theta) * rad;
      const y = lerp(-0.28, 0.16 * beadHeight, s) * hScale + Math.sin(theta) * 0.05 * hScale;
      return [x, y];
    },
    head: calm ? 0.92 : ramp(0.06, 1, ease.outCubic),
    tail: calm ? 0.08 : keys([0, 0], [0.58, 0], [0.94, 1]),
    width: keys([0, threadW * 0.85], [0.25, threadW], [0.76, threadW * 0.78], [0.95, 0]),
    taper: (s: number) => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI) ** 0.4,
    color: own('snowThread') ? ['primary', 'accent'] : soft ? ['primary', hot('snowThread'), 'accent'] : 'primary',
    alpha: flat ? 1 : fall(0.74),
    glow: soft ? 0.78 : 0.1,
    segments: 36,
  });

  // 3. Conical fluted brass piping nozzle hovering, circling gently while squeezing, then lifting gracefully away.
  const nozzleSize = wScale * 0.58;
  const nozzlePos = (u: number): [number, number] => {
    if (calm) return [0.06 * wScale, (0.34 + 0.12 * beadHeight) * hScale];
    const t = Math.min(1, Math.max(0, (u - 0.06) / Math.max(0.1, pipeEndU - 0.06)));
    const lift = u <= pipeEndU ? 0 : ease.outCubic(Math.min(1, (u - pipeEndU) / 0.22));
    const swirlR = lerp(0.18, 0.02, t) * wScale * (1 - lift);
    const ang = t * Math.PI * 2 * coilTurns;
    const x = Math.cos(ang) * swirlR + 0.12 * wScale * Math.sin(nozzleTilt);
    const yBase = lerp(0.08, 0.28 + 0.12 * beadHeight, t) * hScale;
    const y = yBase + lift * 0.22 * hScale;
    return [x, y];
  };
  const nozzleSqueeze = (u: number): number => {
    if (calm) return 0.55;
    if (u > pipeEndU) return Math.max(0, 1 - (u - pipeEndU) / 0.12) * 0.6;
    return (0.45 + 0.55 * Math.min(1, squeezePressure / 1.4)) * (0.85 + 0.15 * Math.sin(u * Math.PI * 6));
  };
  fx.shape(brassConeNozzle, {
    name: 'nozzle',
    dur: endTime,
    pos: nozzlePos,
    size: [nozzleSize, nozzleSize],
    color: 'accent',
    color2: 'secondary',
    color3: 'primary',
    glow: soft ? 0.56 : 0.08,
    alpha: flat ? 1 : keys([0, 0.72], [0.09, 1], [closeU, 1], [0.94, 0]),
    p: {
      tip: nozzleTipWidth,
      squeeze: nozzleSqueeze,
      tilt: nozzleTilt,
      shrink: shrinkCurve,
      px,
    },
  });

  // 4. Fine cold snow dust puffs spilling off the nozzle tip and settling onto the wooden sill under real downward gravity.
  if (fx.p.snowDust >= 1) {
    fx.sprites({
      name: 'snowDust',
      sprite: 'puff',
      at: 0.1,
      count: fx.p.snowDust * n,
      emit: Math.max(0.24, endTime * pipeEndU * 0.8),
      life: [0.24, 0.44],
      from: { shape: 'line', from: [-0.46 * wScale, 0.04 * hScale], to: [0.46 * wScale, 0.04 * hScale] },
      dir: -Math.PI / 2,
      spread: 1.9,
      speed: [0.85 * squeezePressure * k, 1.85 * squeezePressure * k],
      drag: 1.8,
      gravity: 5.4,
      size: [0.09, 0.16],
      sizeOver: pix ? keys([0, 0.5], [0.22, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.38], [0.25, 1], [0.75, 0.82], [1, 0.12]),
      alphaOver: pix ? undefined : fall(0.48),
      color: own('snowDust') ? ['primary', 'secondary'] : ['primary', 'accent'],
      glow: soft ? 0.52 : 0,
    });
  }

  // 5. Crisp frost-crystal star glints twinkling around the newly set snow rosette bead.
  if (fx.p.frostGlints >= 1) {
    const glintAt = endTime * pipeEndU * 0.65;
    fx.sprites({
      name: 'frostGlints',
      sprite: 'flare',
      at: glintAt,
      count: fx.p.frostGlints * n,
      emit: Math.max(0.2, endTime * 0.32),
      life: [0.18, 0.34],
      from: { shape: 'box', w: wScale * 0.95, h: hScale * 0.52 * beadHeight, at: [0, -0.06 * hScale] },
      spread: 6.28,
      speed: [0.18 * k, 0.62 * k],
      drag: 2.5,
      gravity: -0.6,
      size: [0.09, 0.16],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.72, 0.8], [1, 0]) : keys([0, 0.25], [0.24, 1], [0.7, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fall(0.5),
      color: own('frostGlints') ? ['accent', 'primary'] : soft ? [hot('frostGlints'), 'accent'] : ['accent', 'primary'],
      glow: soft ? 0.92 : 0.14,
    });
  }

  // 6. Soft wintry frost sheen illuminating the freshly piped coil as it sets on the wooden sill.
  fx.light({
    name: 'light',
    dur: endTime - 0.04,
    pos: [0, 0.04 * hScale],
    color: 'accent',
    intensity: keys([0, 0.45 * k], [pipeEndU, 1.55 * k], [closeU, 1.15 * k], [1, 0]),
    radius: Math.max(3.4, wScale * 2.3),
  });

  fx.sound('whoosh', { at: 0.05, pitch: 1.05 + 0.15 * squeezePressure, volume: 0.42 });
  fx.sound('sparkle', { at: endTime * pipeEndU, pitch: 1.35, volume: 0.58 });
}

export default defineEffect({
  id: 'ice.snow-piping-roofs',
  title: 'Snow Piping on Roofs',
  category: 'ice',
  objects: ['roofSill', 'nozzle'],
  use: 'Decorate a winter sill, festive roof eave, or crafting beat: a conical brass nozzle squeezes out a coiled thread of white snow that mounds into a neat fluted bead of frost.',
  find: {
    en: ['snow piping', 'cone nozzle', 'icing snow', 'frost rosette', 'roof sill', 'winter craft', 'piped frost'],
    zh: ['挤雪裱花', '屋檐雪蕾丝', '锥形裱花嘴', '霜花卷', '冬日雪饰'],
  },
  events: ['pickup.item', 'checkpoint', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  extentMax: 3.6,
  elemental: true,
  params: {
    squeezePressure: {
      default: 1,
      min: 0.5,
      max: 1.8,
      about: 'Pressure squeezing snow through the brass cone nozzle, setting extrusion speed and frost puff spread.',
    },
    nozzleTipWidth: {
      default: 1,
      min: 0.55,
      max: 1.6,
      about: 'Opening width of the fluted cone nozzle tip and thickness of the extruded snow coil.',
    },
    coilTurns: {
      default: 3,
      min: 2,
      max: 5,
      about: 'Number of neat spiraling tiers stacked into the piped snow rosette; rounded to a whole number.',
    },
    sillWidth: {
      default: 1.8,
      min: 1.25,
      max: 2.35,
      about: 'Half-width scale of the wooden rooftop sill and snow-piping scene in units.',
    },
    beadHeight: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Vertical height of the fluted snow coil mounding up on the wooden sill.',
    },
    nozzleTilt: {
      default: 0.42,
      min: 0.15,
      max: 0.75,
      about: 'Lean angle of the conical brass piping nozzle hovering over the sill, in radians.',
    },
    snowDust: {
      default: 11,
      min: 0,
      max: 24,
      about: 'Fine puffs of cold snow mist spilling from the nozzle tip onto the sill; 0 for none.',
    },
    frostGlints: {
      default: 12,
      min: 0,
      max: 24,
      about: 'Crisp ice-crystal sparkles twinkling along the newly set frost bead; 0 for none.',
    },
  },
  variants: {
    gingerbreadIcing: {
      about: 'Warm winter bakery roof: creamy white snow icing over a chestnut wooden sill squeezed from a gleaming brass cone.',
      colors: ['#f5f8ff', '#7a4a2e', '#f0b84a'],
      params: { coilTurns: 4, beadHeight: 1.2, nozzleTipWidth: 1.15, frostGlints: 16 },
    },
    glacierFiligree: {
      about: 'Crisp sub-zero ice craft: pale glacier-cyan frost coiled onto deep indigo slate with silver-cyan crystal glints.',
      colors: ['#8ef2ff', '#25396e', '#e3fbff'],
      params: { squeezePressure: 1.35, coilTurns: 5, nozzleTipWidth: 0.75, frostGlints: 22 },
    },
    sugarPlum: {
      about: 'Whimsical berry-rose snow frosting piped briskly from a wide star tip with plump powder puffs.',
      colors: ['#ff8ec6', '#4a2b69', '#ffe678'],
      speed: 1.18,
      params: { squeezePressure: 1.55, nozzleTipWidth: 1.45, snowDust: 20, frostGlints: 18 },
    },
    delicateLace: {
      about: 'Slow slender piping: a fine five-turn mint-frost spire with snow dust and frost glints switched off.',
      colors: ['#b5ffe4', '#2e5963', '#e0d6ff'],
      speed: 0.82,
      params: { nozzleTipWidth: 0.6, coilTurns: 5, beadHeight: 1.35, snowDust: 0, frostGlints: 0 },
      parts: { snowDust: { off: true }, frostGlints: { off: true } },
    },
    powderedSugar: {
      about: 'White sugar sifts down over the sloping sides of a gingerbread roof.',
      colors: ['#ffffff', '#884022', '#fffdf6'],
      speed: 0.8,
      glow: 0.08,
      density: 3,
      intensity: 1.45,
      params: {
        coilTurns: 5, beadHeight: 0.75, nozzleTipWidth: 1.35, squeezePressure: 0.65, snowDust: 24, frostGlints: 12,
      },
      parts: {
        roofSill: { colors: ['#a95729', '#703216', '#fff8e9'] },
        nozzle: { off: true },
        snowThread: { off: true },
        light: { off: true },
        snowDust: { size: 0.62 },
        frostGlints: { size: 0.52 },
      },
    },
    heavyDrift: {
      about: 'Wide snowbound eave: heavy squeeze laying a broad two-tier snow mound with generous tumbling frost puffs.',
      colors: ['#dcecff', '#344b7a', '#ffd27a'],
      params: { sillWidth: 2.25, coilTurns: 2, nozzleTipWidth: 1.55, squeezePressure: 1.65, snowDust: 22 },
    },
  },
  source: 'snow-piping-roofs/cone-nozzle-first-squeeze',
  build(fx) {
    buildSnowPiping(fx, false);
  },
  reduced(fx) {
    buildSnowPiping(fx, true);
  },
});
