import { defineEffect, ease, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { tyreCompoundRing, tyreWheel } from '../../shapes/vehicle-tyre-compound-stripes.ts';

type Param =
  | 'ringWidth'
  | 'spinSpeed'
  | 'wheelSize'
  | 'ringRadius'
  | 'spokes'
  | 'glossShine'
  | 'droplets'
  | 'glints';

const DURATION = 1.25;
// All layers close cleanly before this share so stepped themes (12 fps pixel, 15 fps toon) end spotless with no pop.
const END_SHARE = 0.86;

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function buildStripes(fx: Fx<Param>, calm: boolean): void {
  const { ringWidth, spinSpeed, wheelSize, ringRadius, glossShine } = fx.p;
  const spokes = Math.round(fx.p.spokes);
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const px = fx.look.theme.pixel;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const endTime = DURATION * END_SHARE;
  const scale = wheelSize * (0.88 + 0.12 * k);
  const startAngle = 0.45 + fx.rand.range(-0.18, 0.18);
  const totalSpin = calm ? 0.35 : spinSpeed * TAU;
  const closeU = 0.8;

  const wheelShrink = (u: number): number => {
    if (u < 0.08) return calm ? 1 : 0.72 + 0.28 * ease.outBack(u / 0.08);
    if (u < closeU) return 1;
    const p = Math.min(1, (u - closeU) / Math.max(0.01, 0.94 - closeU));
    const s = 1 - ease.in(p);
    return flat && s < 0.36 ? 0 : Math.max(0, s);
  };

  // 1. Rotating slick racing tyre and multi-spoke alloy rim spinning fast on its stand and decelerating smoothly.
  fx.shape(tyreWheel, {
    name: 'wheel',
    dur: endTime,
    size: scale,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.48 : 0.08,
    alpha: flat ? 1 : keys([0, 0.75], [0.08, 1], [closeU, 1], [0.96, 0]),
    p: {
      rot: (u) => totalSpin * ease.outCubic(u),
      spokes,
      shrink: wheelShrink,
      whole: fx.recoloured('wheel') ? 1 : 0,
      px,
    },
  });

  // 2. Unbroken compound paint stripe sweeping around the turning sidewall, then curing with a glossy specular band.
  const stripeW = Math.min(0.22, ringWidth * (flat ? Math.min(1.3, fx.look.chunk) : 1));
  const sweepEndU = Math.max(0.32, Math.min(0.62, 0.68 / Math.sqrt(Math.max(0.6, spinSpeed))));
  fx.shape(tyreCompoundRing, {
    name: 'stripe',
    at: 0.04,
    dur: endTime - 0.04,
    size: scale,
    color: 'primary',
    color2: 'accent',
    color3: hot('stripe'),
    glow: soft ? 0.86 : 0.12,
    alpha: flat ? 1 : keys([0, 0.95], [closeU, 1], [0.96, 0]),
    p: {
      radius: ringRadius,
      width: (u) => {
        if (u < closeU) return stripeW;
        const p = Math.min(1, (u - closeU) / Math.max(0.01, 0.92 - closeU));
        const w = stripeW * (1 - ease.in(p));
        return flat && w < 0.024 ? 0 : Math.max(0, w);
      },
      sweep: calm ? 1 : (u) => ease.outCubic(Math.min(1, u / sweepEndU)),
      start: startAngle,
      gloss: calm ? 0.35 : ramp(0.1, 1.35, ease.out),
      shine: glossShine,
      shrink: wheelShrink,
      px,
    },
  });

  // 3. Orbital rotational speed arcs hugging just outside the spinning tread while the wheel is turning fast.
  const arcDur = Math.max(0.36, endTime * 0.7);
  const arcW = Math.min(0.2, 0.125 * (scale / 1.55));
  for (const offset of [0, Math.PI]) {
    fx.ribbon({
      name: 'spinArcs',
      at: 0.02,
      dur: arcDur,
      path: (s, u) => {
        const spinA = offset + (calm ? 0 : totalSpin * 0.55 * ease.outCubic(u)) + lerp(-0.88, 0.88, s);
        const r = scale * 0.94;
        return [Math.cos(spinA) * r, Math.sin(spinA) * r];
      },
      head: calm ? 0.85 : ramp(0.15, 1, ease.outCubic),
      tail: calm ? 0.15 : keys([0, 0], [0.42, 0], [0.9, 1]),
      width: keys([0, arcW], [0.45, arcW * 0.82], [0.88, 0]),
      taper: (s) => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI) ** 0.55,
      color: own('spinArcs') ? ['secondary', 'primary', 'primary'] : soft ? ['secondary', 'accent', 'primary'] : 'accent',
      alpha: flat ? 1 : fall(0.65),
      glow: soft ? 0.82 : 0.12,
      segments: 18,
    });
  }

  // 4. Wet paint droplets flung tangentially off the brush contact spot on the spinning rubber under real gravity.
  if (fx.p.droplets >= 1) {
    const contactR = scale * ringRadius;
    const brushX = Math.cos(startAngle) * contactR;
    const brushY = Math.sin(startAngle) * contactR;
    const tangentDir = startAngle + Math.PI * 0.5;
    fx.sprites({
      name: 'droplets',
      sprite: 'drop',
      at: 0.05,
      count: fx.p.droplets * n,
      emit: Math.max(0.18, endTime * sweepEndU * 0.72),
      life: [0.22, 0.42],
      from: { shape: 'disc', r: 0.14, at: [brushX, brushY] },
      dir: tangentDir,
      spread: 1.05,
      speed: [2.4 * k, 5.2 * k],
      drag: 2.6,
      gravity: 9.0,
      size: pix ? [0.075, 0.115] : [0.088, 0.14],
      aspect: pix ? [1, 1.2] : [1.45, 2.3],
      sizeOver: pix ? keys([0, 0.55], [0.15, 1], [0.7, 0.8], [1, 0]) : fall(0.32),
      alphaOver: pix ? undefined : fall(0.45),
      color: own('droplets') ? ['primary', 'secondary', 'accent'] : ['accent', 'primary', 'secondary'],
      glow: soft ? 0.85 : 0.1,
    });
  }

  // 5. Glossy lacquer glints twinkling around the freshly cured compound stripe as the wheel slows down.
  if (fx.p.glints >= 1) {
    const glintAt = Math.min(0.45, endTime * sweepEndU * 0.75);
    fx.sprites({
      name: 'glossGlints',
      sprite: 'flare',
      at: glintAt,
      count: fx.p.glints * n,
      emit: 0.24,
      life: [0.18, 0.34],
      from: { shape: 'ring', r: scale * ringRadius },
      spread: 6.28,
      speed: [0.25 * k, 0.8 * k],
      drag: 2.8,
      gravity: -1.2,
      size: [0.1, 0.18],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.25], [0.22, 1], [0.68, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fall(0.5),
      color: own('glossGlints') ? ['primary', 'accent'] : soft ? ['core', 'accent'] : ['accent', 'primary'],
      glow: soft ? 0.95 : 0.15,
    });
  }

  // 6. Pit-stand overhead work lamp highlighting the glossy compound stripe.
  fx.light({
    name: 'light',
    dur: endTime - 0.04,
    color: 'primary',
    intensity: keys([0, 0.6 * k], [sweepEndU, 1.8 * k], [closeU, 1.2 * k], [1, 0]),
    radius: Math.max(3.5, scale * 2.6),
  });

  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.06, zoom: 0.015 });
  }
  fx.sound('whoosh', { at: 0, pitch: 1, volume: 0.7 });
  fx.sound('sweep', { at: 0.12, pitch: 1.15, volume: 0.65 });
  fx.sound('sparkle', { at: Math.min(0.68, endTime * sweepEndU), pitch: 1.3, volume: 0.65 });
}

export default defineEffect({
  id: 'vehicle.tyre-compound-stripes',
  title: 'Tyre Compound Stripes',
  category: 'vehicle',
  use: 'Highlight a motorsport pit stop, garage tyre swap or compound selection: a brush paints an unbroken coloured stripe around a spinning slick tyre that cures to a glossy band.',
  find: {
    en: ['tyre stripe', 'tire compound', 'racing slick', 'pit stop', 'wheel spin', 'sidewall paint', 'motorsport'],
    zh: ['轮胎色带', '光头胎涂装', '赛车换胎', '轮毂旋转', '胎壁彩环'],
  },
  events: ['ui.ready', 'ui.confirm', 'dash'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  extentMax: 3.1,
  elemental: true,
  params: {
    ringWidth: {
      default: 0.11,
      min: 0.045,
      max: 0.2,
      about: 'Width of the painted compound stripe band on the tyre sidewall, as a share of the wheel radius.',
    },
    spinSpeed: {
      default: 2.2,
      min: 0.7,
      max: 4.5,
      about: 'Total revolutions the racing wheel turns on its stand while the paint ring lays down and slows.',
    },
    wheelSize: {
      default: 1.55,
      min: 0.85,
      max: 2.35,
      about: 'Outer radius of the racing tyre and wheel assembly in units.',
    },
    ringRadius: {
      default: 0.62,
      min: 0.5,
      max: 0.74,
      about: 'Placement of the painted stripe across the sidewall: 0.50 hugs the alloy rim, 0.74 sits near the tread shoulder.',
    },
    spokes: {
      default: 5,
      min: 3,
      max: 8,
      about: 'Number of alloy wheel spokes turning inside the tyre; rounded to a whole number.',
    },
    glossShine: {
      default: 1,
      min: 0.2,
      max: 2,
      about: 'Strength of the glossy lacquer cure sweep gliding across the freshly painted compound band.',
    },
    droplets: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Wet paint droplets flung tangentially off the spinning sidewall; 0 for none.',
    },
    glints: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Glossy lacquer specular glints twinkling along the cured compound band; 0 for none.',
    },
  },
  variants: {
    mediumYellow: {
      about: 'Medium racing slicks: vivid yellow compound paint stripe laying smoothly over dark charcoal rubber with warm glossy shine.',
      colors: ['#ffd624', '#383d4d', '#fff6a6'],
      params: { ringWidth: 0.12, spinSpeed: 2.4, glossShine: 1.4, glints: 16 },
    },
    softCrimson: {
      about: 'Soft qualifying slicks: bold wide scarlet sidewall band spinning fast with lively flung paint droplets.',
      colors: ['#ff2e44', '#401824', '#ff9e5c'],
      speed: 1.2,
      params: { ringWidth: 0.17, spinSpeed: 3.6, droplets: 28, spokes: 6 },
    },
    wetBlue: {
      about: 'Full-wet rain compound: vivid electric-blue outer stripe near the shoulder with brisk wet droplets and icy glints.',
      colors: ['#1fa8ff', '#16365e', '#9cf0ff'],
      params: { ringRadius: 0.71, ringWidth: 0.14, droplets: 26, glints: 20 },
    },
    interGreen: {
      about: 'Intermediate track compound: bright emerald sidewall band spinning steadily with six alloy spokes and droplets switched off.',
      colors: ['#22e67a', '#144734', '#b8ffda'],
      speed: 0.88,
      params: { ringWidth: 0.1, spokes: 6, spinSpeed: 1.6, droplets: 0 },
      parts: { droplets: { off: true } },
    },
    hardSilver: {
      about: 'Endurance hard compound: sleek narrow crisp silver-white ring on an eight-spoke rim with spin arcs and droplets switched off.',
      colors: ['#e6f0ff', '#3a4966', '#88d0ff'],
      params: { ringWidth: 0.06, spokes: 8, glossShine: 1.7, droplets: 0 },
      parts: { spinArcs: { off: true }, droplets: { off: true } },
    },
  },
  source: 'tyre-compound-stripes/compound-ring-paint-spin',
  build(fx) {
    buildStripes(fx, false);
  },
  reduced(fx) {
    buildStripes(fx, true);
  },
});
