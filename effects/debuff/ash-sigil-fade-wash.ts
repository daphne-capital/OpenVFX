import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ashWashBed, vellKnotSigil } from '../../shapes/debuff-ash-sigil-fade-wash.ts';

type Params = 'radius' | 'lobes' | 'strokeWidth' | 'traceSpeed' | 'ashSpill' | 'emberVeins' | 'lift' | 'ashWash';

// One-shot ritual timing: Act 1 trace through ash, Act 2 ember vein pulse, Act 3 lift & dissolve into drifting motes.
const DURATION = 1.45;
// Inner knot radius as a fraction of the quad half-size, leaving room for the soft ember halo without clipping edges.
const KNOT_R = 0.76;
const UP = Math.PI / 2;

/** Both standard and reduced-motion versions share one builder so they never drift apart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const lobes = Math.round(fx.p.lobes);
  const stroke = fx.p.strokeWidth;
  const ashWashScale = fx.p.ashWash;
  const liftAmt = fx.p.lift * (calm ? 0.25 : 1);
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const lightBg = fx.look.backdrop === 'light';

  // Timing windows: faster traceSpeed finishes etching sooner and begins lifting earlier.
  const traceDur = Math.min(0.78, Math.max(0.26, 0.48 / fx.p.traceSpeed));
  const holdEnd = Math.min(0.90, traceDur + 0.14);
  const sigilDur = DURATION - 0.20;
  const rot0 = fx.rand.angle();
  const phase = fx.rand.next();

  // Per-part recolour check: when a single part is recoloured on its own, replace hot `core` with `primary`
  // so that part shows its requested colour instead of turning near-white.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Shared vertical lift curve for the sigil knot and its ash wash bed once the knot locks shut.
  const liftFrac = (tSec: number): number => {
    if (tSec <= holdEnd) return 0;
    return ease.inOut(clamp01((tSec - holdEnd) / Math.max(0.18, sigilDur - holdEnd)));
  };
  const sigilPos = (u: number): [number, number] => [0, liftAmt * 0.92 * liftFrac(u * sigilDur)];

  // ---- 1. Pale ash wash beneath the knot: spreads out during the trace, warms with ember glow, then erodes away.
  const washQuad = R * (0.98 + 0.20 * ashWashScale);
  const washDur = sigilDur - 0.08;
  fx.shape(ashWashBed, {
    name: 'ashWash',
    dur: washDur,
    pos: (u) => [0, liftAmt * 0.36 * liftFrac(u * washDur)],
    size: (u) => washQuad * (0.68 + 0.32 * ease.outCubic(clamp01((u * washDur) / Math.max(0.18, traceDur)))),
    rot: calm ? phase * TAU : (u) => phase * TAU + 0.16 * u,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    // Keep ash wash non-additive on light backgrounds so it reads as solid pale ash rather than washing out.
    glow: soft && !lightBg ? 0.18 : 0,
    // Flat themes stay at alpha 1 and vanish purely by erosion so there is no grey smudge or pixel checker.
    alpha: flat ? 1 : keys([0, 0], [0.12, lightBg ? 0.92 : 0.85], [0.58, lightBg ? 0.85 : 0.78], [0.94, 0]),
    p: {
      radius: 0.78 * (0.76 + 0.24 * ashWashScale),
      spread: (u) => 0.32 + 0.68 * ease.outCubic(clamp01((u * washDur) / Math.max(0.2, traceDur * 0.92))),
      erode: (u) => {
        const t = u * washDur;
        if (t <= holdEnd * 0.88) return 0;
        return ease.in(clamp01((t - holdEnd * 0.88) / Math.max(0.15, washDur - holdEnd * 0.88)));
      },
      warmth: (u) => {
        const t = u * washDur;
        if (t < traceDur) return 0.35 + 0.6 * ease.out(t / traceDur);
        return 0.95 * (1 - clamp01((t - traceDur) / Math.max(0.2, washDur - traceDur)));
      },
      phase,
    },
  });

  // ---- 2. The interlaced Vell-knot sigil: traces itself around the ring with warm fading ember veins, then lifts and dissolves.
  const knotQuad = R / KNOT_R;
  // Slightly wider strokes on chunky flat/pixel themes so ink outlines leave a bold vibrant fill inside every line.
  const baseWidth = (flat ? 0.064 * Math.sqrt(chunk) : 0.052) * stroke;
  fx.shape(vellKnotSigil, {
    name: 'sigilKnot',
    dur: sigilDur,
    pos: sigilPos,
    size: (u) => {
      const lf = liftFrac(u * sigilDur);
      return knotQuad * (1 + 0.09 * lf);
    },
    rot: calm ? 0 : (u) => 0.15 * liftFrac(u * sigilDur),
    color: 'primary',
    color2: 'accent',
    color3: hot('sigilKnot'),
    glow: soft ? (lightBg ? 0.24 : 0.72) : 0.1,
    // Keep alpha at 1 on flat themes: dissolution happens cleanly via bottom-up distance erosion & stroke thinning.
    alpha: flat ? 1 : keys([0, 0.2], [0.06, 1], [0.85, 0.95], [1, 0]),
    p: {
      radius: KNOT_R,
      lobes,
      width: baseWidth,
      trace: (u) => ease.inOut(clamp01((u * sigilDur) / traceDur)),
      ember: (u) => {
        const t = u * sigilDur;
        if (t <= traceDur) return 0.78 + 0.22 * (t / traceDur);
        if (t <= holdEnd) return 1.0;
        return 1.0 - 0.88 * ease.out(clamp01((t - holdEnd) / Math.max(0.16, sigilDur - holdEnd)));
      },
      dissolve: (u) => {
        const t = u * sigilDur;
        if (t <= holdEnd) return 0;
        return ease.in(clamp01((t - holdEnd) / Math.max(0.16, sigilDur - holdEnd)));
      },
      rot0,
      bloom: soft ? (lightBg ? 0.4 : 1) : 0,
    },
  });

  // ---- 3. Live glowing trace ribbon sweeping the Vell-knot path right along the etching frontier.
  const ribbonDur = Math.min(sigilDur - 0.14, traceDur + 0.22);
  const ribbonHead = (u: number): number => ease.inOut(clamp01((u * ribbonDur) / traceDur));
  const ribbonTail = (u: number): number => {
    const t = u * ribbonDur;
    const lagStart = traceDur * 0.16;
    if (t <= lagStart) return 0;
    return ease.inOut(clamp01((t - lagStart) / Math.max(0.12, ribbonDur - lagStart)));
  };
  const knotPath = (s: number, _u: number): [number, number] => {
    const a = rot0 + s * TAU;
    const rNorm = 0.55 + 0.29 * Math.cos(lobes * a);
    const rr = R * rNorm;
    return [Math.cos(a) * rr, Math.sin(a) * rr];
  };
  const ribbonW = (0.095 + 0.045 * stroke) * Math.sqrt(R / 1.25) * (calm ? 0.65 : 1);
  fx.ribbon({
    name: 'traceRibbon',
    dur: ribbonDur,
    path: knotPath,
    head: ribbonHead,
    tail: ribbonTail,
    width: keys([0, ribbonW * 0.7], [0.18, ribbonW], [0.7, ribbonW * 0.68], [0.95, 0]),
    taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.45,
    color: own('traceRibbon') ? ['secondary', 'primary', 'primary'] : ['primary', 'accent', hot('traceRibbon')],
    alpha: flat ? 1 : keys([0, 0.2], [0.1, calm ? 0.65 : 0.95], [0.72, calm ? 0.55 : 0.85], [1, 0]),
    glow: soft ? (lightBg ? 0.3 : calm ? 0.55 : 0.95) : 0.15,
    segments: 38,
  });

  // Ensure every particle finishes cleanly before DURATION (and slightly earlier on stepped pixel themes so no stray block lingers).
  const particleEnd = pix ? DURATION - 0.14 : DURATION - 0.06;

  // ---- 4. Warm fading ember veins: glowing sparks detaching from knot crossings and rising buoyantly as it cools.
  const emberCount = Math.round(fx.p.emberVeins * k);
  if (emberCount >= 1) {
    const emberAt = traceDur * 0.45;
    const emberEmit = Math.max(0.24, Math.min(0.46, holdEnd + 0.22 - emberAt));
    const emberLifeMax = Math.max(0.24, particleEnd - emberAt - emberEmit);
    fx.sprites({
      name: 'embers',
      sprite: 'spark',
      at: emberAt,
      count: emberCount,
      emit: emberEmit,
      life: [Math.min(0.28, emberLifeMax * 0.68), Math.min(0.54, emberLifeMax)],
      from: { shape: 'ring', r: R * 0.58, at: [0, liftAmt * 0.15] },
      dir: UP,
      spread: calm ? 0.3 : 0.85,
      speed: [0.65 * liftAmt, 1.5 * liftAmt],
      // Negative gravity: real buoyancy so a game's gravity/wind options steer the rising embers.
      gravity: -2.1 * liftAmt,
      drag: 0.85,
      size: pix ? [0.06, 0.095] : [0.065 * Math.sqrt(stroke), 0.11 * Math.sqrt(stroke)],
      aspect: pix ? 1 : [1.35, 2.3],
      sizeOver: pix ? keys([0, 0.45], [0.16, 1], [0.74, 0.82], [1, 0]) : keys([0, 0.3], [0.18, 1], [0.76, 0.72], [1, 0]),
      alphaOver: pix ? undefined : fade(0.12, 0.38),
      wobble: calm ? undefined : { amp: 0.15, freq: 2.0 },
      color: own('embers') ? ['primary', 'secondary'] : [hot('embers'), 'accent', 'primary'],
      glow: soft ? (lightBg ? 0.28 : 1) : 0.25,
    });
  }

  // ---- 5. Pale ash spill & drifting grey ash motes: kicked along the groove during trace, then a rich rising cloud on lift.
  const ashCount = Math.round(fx.p.ashSpill * k);
  if (ashCount >= 1) {
    const spillCount = Math.max(1, Math.round(ashCount * 0.32));
    const liftCount = Math.max(1, ashCount - spillCount);
    // 5a. Early pale ash powder spilled from the carved groove edges during tracing.
    fx.sprites({
      name: 'ashMotes',
      sprite: 'puff',
      at: 0.05,
      count: spillCount,
      emit: Math.max(0.18, traceDur * 0.85),
      life: [0.34, 0.56],
      from: { shape: 'ring', r: R * 0.84 },
      speed: [0.45, 1.1],
      gravity: -0.95 * liftAmt,
      drag: 2.1,
      size: [0.10 * Math.sqrt(ashWashScale), 0.17 * Math.sqrt(ashWashScale)],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.35], [0.25, 1], [0.78, 0.82], [1, 0]),
      alphaOver: pix ? undefined : fade(0.15, 0.45),
      wobble: calm ? undefined : { amp: 0.1, freq: 1.5 },
      color: own('ashMotes') ? ['primary', 'secondary'] : ['secondary', 'primary'],
      glow: soft && !lightBg ? 0.2 : 0,
    });
    // 5b. Dissolving ash motes lifting off the knot and drifting upward as a graceful plume after the knot breaks apart.
    const liftAt = Math.min(0.86, Math.max(0.32, holdEnd + 0.04));
    const liftEmit = Math.max(0.16, Math.min(0.32, particleEnd - 0.34 - liftAt));
    const liftLifeMax = Math.max(0.24, particleEnd - liftAt - liftEmit);
    fx.sprites({
      name: 'ashMotes',
      sprite: 'mote',
      at: liftAt,
      count: liftCount,
      emit: liftEmit,
      life: [Math.min(0.32, liftLifeMax * 0.72), Math.min(0.56, liftLifeMax)],
      from: { shape: 'disc', r: R * 0.84, at: [0, liftAmt * 0.42] },
      dir: UP,
      spread: calm ? 0.3 : 0.85,
      speed: [0.85 * liftAmt, 1.85 * liftAmt],
      gravity: -2.35 * liftAmt,
      drag: 0.75,
      size: soft ? [0.105, 0.195] : [0.085, 0.155],
      sizeOver: pix ? keys([0, 0.45], [0.18, 1], [0.72, 0.82], [1, 0]) : keys([0, 0.3], [0.2, 1], [0.76, 0.72], [1, 0]),
      alphaOver: pix ? undefined : fade(0.12, 0.38),
      wobble: calm ? undefined : { amp: 0.18, freq: 1.8 },
      color: own('ashMotes') ? ['primary', 'secondary'] : ['primary', 'secondary'],
      glow: soft && !lightBg ? 0.52 : 0,
    });
  }

  // ---- 6. Warm curse-vein light pulsing through the trace and cooling away as the ash lifts.
  fx.light({
    name: 'light',
    dur: sigilDur,
    pos: [0, liftAmt * 0.35],
    color: 'accent',
    intensity: keys([0, 0.15], [Math.min(0.55, traceDur / sigilDur), 1.3], [Math.min(0.75, holdEnd / sigilDur), 1.1], [1, 0]),
    radius: R * 2.8,
  });

  // ---- 7. Subtle tactile beat when the knot locks shut, plus ritual trace and ash-lift sounds.
  if (!calm) {
    fx.feel({ at: traceDur * 0.92, shake: 0.08, zoom: 0.025 });
  }
  fx.sound('sweep', { volume: 0.65, pitch: 0.88 + 0.16 * fx.p.traceSpeed });
  fx.sound('whoosh', { at: Math.max(0.2, holdEnd), volume: 0.55, pitch: 1.05 });
}

export default defineEffect({
  id: 'debuff.ash-sigil-fade-wash',
  title: 'Ash Sigil Fade Wash',
  category: 'debuff',
  kind: 'glyph',
  objects: [],
  use: 'A glowing curse knot traces itself through pale ash with warm fading ember veins, then lifts and dissolves into drifting ash motes. Play it on a cursed or cleansed target.',
  find: {
    en: ['ash sigil', 'curse knot', 'vell knot', 'hex mark', 'curse lift', 'debuff sigil', 'ember rune', 'ash fade', 'curse dissolve'],
    zh: ['灰烬符印', '诅咒结印', '咒印消散', '余烬符文', '解除诅咒', '减益符阵'],
  },
  events: ['debuff.clear', 'spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 2.65,
  center: [0, 0.55],
  // At radius 2.1, ashWash 1.55 and lift 1.5 together, the lifting sigil and buoyant ash motes reach about 5.1 units from center.
  extentMax: 5.3,
  elemental: true,
  params: {
    radius: { default: 1.25, min: 0.65, max: 2.1, about: 'Outer radius of the ash sigil knot in units.' },
    lobes: { default: 3, min: 2, max: 6, about: 'Number of interlaced curse-knot lobes; rounded to a whole number.' },
    strokeWidth: { default: 1, min: 0.5, max: 2, about: 'Thickness of the traced sigil strokes and glowing ember veins.' },
    traceSpeed: { default: 1, min: 0.55, max: 1.8, about: 'How quickly the glowing knot traces around the sigil before lifting away.' },
    ashSpill: { default: 28, min: 0, max: 56, about: 'Pale ash powder and drifting motes shed as the sigil traces and dissolves; 0 for none.' },
    emberVeins: { default: 18, min: 0, max: 38, about: 'Warm glowing ember sparks rising off the knot veins; 0 for none.' },
    lift: { default: 0.85, min: 0.25, max: 1.5, about: 'How high the curse knot and its dissolving ash motes rise as the sigil fades.' },
    ashWash: { default: 1, min: 0.4, max: 1.55, about: 'Spread and weight of the pale ash wash beneath the traced knot.' },
  },
  variants: {
    hexBrand: {
      about: 'A fierce crimson-gold curse brand: four thick glowing lobes that trace fast and shed heavy rising embers.',
      colors: ['#ff3b30', '#6e1a24', '#ffb830', '#fff4cc'],
      params: { lobes: 4, strokeWidth: 1.65, traceSpeed: 1.5, emberVeins: 32 },
      shake: 1.6,
    },
    paleWard: {
      about: 'A quiet silver-blue ash ward: fine slow-traced knot lines over a broad pale ash wash, with no ember sparks.',
      colors: ['#b8d4e8', '#687f94', '#7ce8ff', '#eef9ff'],
      params: { strokeWidth: 0.65, traceSpeed: 0.65, ashWash: 1.45, ashSpill: 40, emberVeins: 0 },
      parts: { embers: { off: true } },
    },
    cinderLift: {
      about: 'A dramatic curse-breaking lift: a wide five-lobed violet-amber knot that rises high and dissolves into a thick ash cloud.',
      colors: ['#c078ff', '#4b3366', '#ff8a3d', '#ffe8b8'],
      params: { radius: 1.65, lobes: 5, lift: 1.45, ashSpill: 50, emberVeins: 28 },
    },
    copperStamp: {
      about: 'Fine grooves in a copper rosette glow gold and fade to a faint impression.',
      colors: ['#8a3919', '#143b39', '#ff9b32', '#fff1b8'],
      params: { radius: 1.65, lobes: 6, strokeWidth: 0.95, traceSpeed: 1.8, lift: 0.25, ashSpill: 0, emberVeins: 0, ashWash: 1.25 },
      parts: { traceRibbon: { off: true } },
    },
    quickSeal: {
      about: 'A compact, rapid hex mark: a tight two-lobed knot with a fast snap trace and brief low lift.',
      speed: 1.35,
      params: { radius: 0.78, lobes: 2, traceSpeed: 1.7, lift: 0.35, ashWash: 0.6 },
    },
  },
  source: 'ash-sigil-fade-wash/ashen-vell-knot-tracing',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
