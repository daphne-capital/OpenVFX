import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { resinCup, resinPool, resinStick } from '../../shapes/liquid-potting-resin-pour.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'stirSpeed'
  | 'streakFade'
  | 'tintDepth'
  | 'cupRadius'
  | 'swirlBands'
  | 'gloss'
  | 'stickLength'
  | 'bubbles';

const DURATION = 1.6;
const BODY_DUR = 1.54;
const CUP_RIM_UV = 0.78;
const POOL_RIM_UV = 0.675;

/** Cumulative stir angle (in radians) over normalized body time u: brisk start, smooth viscous deceleration. */
function stirAngle(u: number, turns: number, startPhase: number): number {
  const x = clamp01((u - 0.08) / 0.72);
  // Smooth ease-out cubic: turns fast at first, slows gently to a glassy rest by u = 0.80.
  const prog = 1 - (1 - x) ** 3;
  return startPhase + prog * turns * TAU;
}

/** Shared builder for both normal and reduced-motion (`calm = true`) versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.cupRadius;
  const turns = calm ? fx.p.stirSpeed * 0.22 : fx.p.stirSpeed;
  const streakFade = fx.p.streakFade;
  const tint = fx.p.tintDepth;
  const bands = Math.round(fx.p.swirlBands);
  const gloss = fx.p.gloss;
  const stickLen = fx.p.stickLength;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const lightBg = fx.look.backdrop === 'light' ? 1 : 0;

  const startPhase = fx.rand.next() * TAU;
  const cupQuad = R / CUP_RIM_UV;
  const poolWorldR = R * (POOL_RIM_UV / CUP_RIM_UV);
  const orbitR = poolWorldR * 0.52;

  // Overall cup & liquid scale envelope: crisp pop-in, solid hold through stir & glassy settle, clean exit before DURATION.
  const cupScale = (u: number): number => {
    if (u < 0.08) return 0.24 + 0.76 * ease.outBack(u / 0.08);
    if (u > 0.84) {
      const t = clamp01((u - 0.84) / 0.14);
      const s = 1 - ease.in(t);
      return flat && s < 0.2 ? 0 : s;
    }
    return 1;
  };
  const bodyAlpha = flat ? 1 : keys([0, 0.2], [0.06, 1], [0.86, 1], [0.98, 0]);
  const cupSize = (u: number): number => cupQuad * cupScale(u);

  // Blending curve: stays sharp early so pulled streaks show clearly, then softens smoothly to 1 (even glassy liquid).
  // Higher `streakFade` blends earlier and more completely; lower `streakFade` keeps marbling streaks visible longer.
  const blendCurve = (u: number): number => {
    const start = Math.max(0.14, 0.42 - 0.14 * streakFade);
    const span = Math.max(0.24, 0.62 / Math.sqrt(streakFade));
    return ease.smooth(clamp01((u - start) / span));
  };

  // ---- 1. Rolled-rim paper mixing cup (secondary paper body + primary wet meniscus + core rim sheen)
  fx.shape(resinCup, {
    name: 'cup', dur: BODY_DUR, size: cupSize,
    color: 'secondary', color2: 'primary', color3: 'core', glow: soft ? 0.08 : 0, alpha: bodyAlpha,
    p: { radius: CUP_RIM_UV, rim: 0.105 },
  });

  // ---- 2. Two-part epoxy resin liquid pool (clear primary + tinted accent streaks softening into glassy dome)
  const twistCurve = (u: number): number => (calm ? 0.4 : 1) * (stirAngle(u, turns, 0) * 1.15);
  fx.shape(resinPool, {
    name: 'resin', dur: BODY_DUR, size: cupSize,
    color: 'primary', color2: 'accent', color3: 'core', glow: soft ? 0.28 : 0, alpha: bodyAlpha,
    p: {
      radius: POOL_RIM_UV,
      twist: twistCurve,
      blend: blendCurve,
      tint,
      bands,
      gloss,
      lightBg,
    },
  });

  // ---- 3. Long viscous marbling resin ribbons pulled behind the orbiting stir stick, tapering away as streaks blend
  const ribbonDur = BODY_DUR * 0.86;
  const makeStreakPath = (angleOffset: number, radiusScale: number) => (s: number, u: number): Vec2 => {
    // s = 1 is right behind the stick tip; s = 0 trails behind along the spiral wake.
    const headAng = stirAngle(u * (ribbonDur / BODY_DUR), turns, startPhase) + angleOffset;
    const lag = (1 - s) * (1.35 + 0.55 * Math.min(turns, 3));
    const a = headAng - lag;
    const rad = orbitR * radiusScale * (0.48 + 0.52 * s) * (1 - 0.18 * (1 - s));
    return [Math.cos(a) * rad, Math.sin(a) * rad];
  };
  const streakWidth = (u: number): number => {
    const uBody = u * (ribbonDur / BODY_DUR);
    const open = ease.out(clamp01((uBody - 0.06) / 0.14));
    const fadeOut = 1 - ease.smooth(clamp01((blendCurve(uBody) - 0.15) / 0.78));
    const w = R * (0.095 + 0.045 * tint) * open * fadeOut;
    return flat && w < 0.025 ? 0 : w;
  };
  const streakAlpha = flat ? 1 : (u: number): number => 0.85 * (1 - 0.85 * blendCurve(u * (ribbonDur / BODY_DUR)));

  fx.ribbon({
    name: 'streaks', at: 0.08, dur: ribbonDur - 0.08,
    path: makeStreakPath(0, 1.0),
    head: ramp(0.15, 1, ease.out), tail: ramp(0, 0.35, ease.in),
    width: streakWidth, taper: (s) => Math.sin(s * Math.PI) ** 0.7,
    color: ['accent', 'accent', 'core'], alpha: streakAlpha, glow: soft ? 0.55 : 0, segments: 28,
  });
  fx.ribbon({
    name: 'streaks', at: 0.10, dur: ribbonDur - 0.10,
    path: makeStreakPath(Math.PI, 0.74),
    head: ramp(0.15, 1, ease.out), tail: ramp(0, 0.35, ease.in),
    width: (u) => streakWidth(u) * 0.78, taper: (s) => Math.sin(s * Math.PI) ** 0.7,
    color: ['primary', 'core'], alpha: streakAlpha, glow: soft ? 0.45 : 0, segments: 24,
  });

  // ---- 4. Wooden craft stir stick orbiting inside the cup, slowing down, and lifting out cleanly
  const stickDur = BODY_DUR * 0.76;
  const stickQuad = R * 0.96 * stickLen;
  const stickScale = (u: number): number => {
    if (u < 0.09) return 0.25 + 0.75 * ease.outBack(u / 0.09);
    if (u > 0.78) {
      const t = clamp01((u - 0.78) / 0.20);
      const s = 1 - ease.in(t);
      return flat && s < 0.24 ? 0 : s;
    }
    return 1;
  };
  const stickPos = (u: number): Vec2 => {
    const uBody = u * (stickDur / BODY_DUR);
    const a = stirAngle(uBody, turns, startPhase);
    // Lift smoothly upward-right out of the cup as stirring finishes (u > 0.62).
    const lift = ease.in(clamp01((u - 0.62) / 0.38));
    const rNow = orbitR * (1 - 0.32 * lift);
    const tipX = Math.cos(a) * rNow;
    const tipY = Math.sin(a) * rNow;
    // Offset quad centre so the dipped tip at (-0.26, -0.28) tracks (tipX, tipY) accurately!
    const sc = stickQuad * stickScale(u);
    return [tipX + 0.26 * sc + 0.28 * R * lift, tipY + 0.28 * sc + 0.46 * R * lift];
  };
  const stickRot = (u: number): number => {
    if (calm) return 0;
    const uBody = u * (stickDur / BODY_DUR);
    const a = stirAngle(uBody, turns, startPhase);
    return 0.16 * Math.sin(a);
  };
  const stickDip = (u: number): number => 1 - 0.8 * ease.in(clamp01((u - 0.64) / 0.36));
  const stickAlpha = flat ? 1 : keys([0, 0.2], [0.07, 1], [0.76, 1], [0.98, 0]);

  fx.shape(resinStick, {
    name: 'stick', at: 0.02, dur: stickDur, pos: stickPos, size: (u) => stickQuad * stickScale(u), rot: stickRot,
    color: 'secondary', color2: 'accent', color3: 'core', glow: soft ? 0.15 : 0, alpha: stickAlpha,
    p: { dip: stickDip, gloss },
  });

  // ---- 5. Glassy settle meniscus shimmer ring expanding to the cup rim as the streaks finish blending
  const settleAt = Math.min(0.95, Math.max(0.55, (0.58 / Math.sqrt(streakFade)) * BODY_DUR));
  const glazeDur = Math.min(0.44, Math.max(0.26, DURATION - settleAt - 0.1));
  if (flat) {
    fx.shape(solidRing, {
      name: 'glaze', at: settleAt, dur: glazeDur, size: R * 1.04,
      color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.28, 0.80, ease.outCubic), width: keys([0, 0.08 * chunk * Math.min(gloss, 1.5)], [0.64, 0.032 * chunk], [0.80, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'glaze', at: settleAt, dur: glazeDur, size: R * 1.08,
      color: 'accent', color2: 'core', glow: 0.8, alpha: fall(0.18, ease.out),
      p: { radius: ramp(0.28, 0.86, ease.outCubic), width: ramp(0.095 * Math.min(gloss, 1.6), 0.02, ease.out), bloom: 0.75 },
    });
  }

  // ---- 6. Trapped mixing micro-bubbles (buoyant negative gravity) & lifted resin droplets (real positive gravity)
  if (fx.p.bubbles > 0) {
    const count = fx.p.bubbles * k;
    const bubSizeOver = pix
      ? keys([0, 0.45], [0.2, 1], [0.75, 0.75], [1, 0])
      : flat
        ? keys([0, 0.35], [0.2, 1], [0.74, 0.55], [0.75, 0])
        : keys([0, 0.25], [0.2, 1], [0.82, 0.9], [1, 0]);
    const bubAlphaOver = flat ? undefined : fade(0.08, 0.3);

    // Trapped micro-bubbles swirling and rising softly to the glassy surface before popping.
    fx.sprites({
      name: 'bubbles', at: 0.14, sprite: 'mote', count: count * 0.65, emit: 0.72, life: [0.34, 0.56],
      from: { shape: 'disc', r: poolWorldR * 0.72 },
      speed: [0.15 * R, 0.45 * R], orbit: calm ? 0 : [turns * 0.7, turns * 1.3], gravity: -1.25, drag: 1.4,
      size: [0.052 * Math.sqrt(R), 0.095 * Math.sqrt(R)], sizeOver: bubSizeOver, alphaOver: bubAlphaOver,
      color: ['core', 'primary', 'accent'], glow: 0.8,
    });

    // Glossy resin beads flicking off the wooden stir stick as it lifts out and falling back under gravity.
    fx.sprites({
      name: 'bubbles', at: stickDur * 0.68, sprite: 'spark', count: count * 0.35, emit: 0.18, life: [0.24, 0.40],
      from: { shape: 'disc', r: poolWorldR * 0.35, at: [0.15 * R, 0.22 * R] },
      dir: Math.PI / 2, spread: calm ? 0.4 : 1.15, speed: [0.9 * R, 1.9 * R], gravity: 4.8, drag: 0.8,
      size: [0.052 * Math.sqrt(R), 0.088 * Math.sqrt(R)], aspect: [1.4, 2.5],
      sizeOver: bubSizeOver, alphaOver: bubAlphaOver,
      color: ['core', 'accent', 'primary'], glow: 0.85,
    });
  }

  // ---- 7. Subtle workshop lamp reflection light
  fx.light({
    name: 'light', dur: BODY_DUR, color: 'primary',
    intensity: (u) => (0.45 + 0.5 * ease.smooth(clamp01((u - 0.35) / 0.45)) * Math.min(gloss, 1.5)) * (u > 0.82 ? clamp01((1 - u) / 0.18) : 1),
    radius: R * 2.5,
  });

  // ---- Tactile audio & subtle feel: viscous stir whoosh, stick lift pop, glossy settle chime
  fx.feel({ at: 0.08, shake: 0.03, zoom: 0.01 });
  fx.sound('whoosh', { at: 0.10, volume: 0.42, pitch: 0.82 + 0.12 * Math.min(fx.p.stirSpeed, 3) });
  fx.sound('pop', { at: stickDur * 0.72, volume: 0.36, pitch: 1.25 });
  fx.sound('sparkle', { at: settleAt, volume: 0.52, pitch: 1.05 });
}

export default defineEffect({
  id: 'liquid.potting-resin-pour',
  title: 'Potting Resin Pour',
  category: 'liquid',
  kind: 'liquid',
  objects: ['cup', 'stick'],
  source: 'potting-resin-pour/epoxy-cup-streak-swirl',
  use: 'Two clear and tinted potting resin parts are stirred with a wooden stick in a paper cup until their streaks soften into one even glassy liquid; play at a crafting bench, alchemy cup or resin pour.',
  find: {
    en: ['potting resin', 'epoxy mix', 'resin swirl', 'stirring cup', 'liquid mix', 'craft epoxy', 'glossy resin', 'two part resin'],
    zh: ['灌封树脂', '环氧树脂搅拌', '树脂漩涡', '混合杯', '液体混合', '手工树脂'],
  },
  events: ['ui.confirm', 'pickup.item', 'water.splash'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [0.1, 0.2],
  extentMax: 4.8,
  elemental: true,
  params: {
    stirSpeed: {
      default: 1.8, min: 0.6, max: 3.5,
      about: 'Rotations the wooden stir stick completes as it pulls the two resin parts into streaks.',
    },
    streakFade: {
      default: 1.0, min: 0.35, max: 2.0,
      about: 'How quickly the marbling streaks soften and blend into one even glassy liquid.',
    },
    tintDepth: {
      default: 0.72, min: 0.2, max: 1.0,
      about: 'Contrast and colour richness of the tinted resin part against the clear base part.',
    },
    cupRadius: {
      default: 1.25, min: 0.7, max: 2.0,
      about: 'Radius of the paper mixing cup in units; 1.25 suits a benchtop mixing cup.',
    },
    swirlBands: {
      default: 3, min: 2, max: 6,
      about: 'Number of spiral marbling streaks pulled through the cup; rounded to a whole number.',
    },
    gloss: {
      default: 1.0, min: 0.3, max: 2.0,
      about: 'Strength of the glassy bench-lamp specular crescent and settled surface sheen.',
    },
    stickLength: {
      default: 1.0, min: 0.6, max: 1.5,
      about: 'Length and reach of the wooden craft stir stick dipping into the mixing cup.',
    },
    bubbles: {
      default: 16, min: 0, max: 36,
      about: 'Trapped mixing micro-bubbles rising in the swirl and lifted resin droplets; 0 for none.',
    },
  },
  variants: {
    amberEpoxy: {
      about: 'Warm honey-amber potting epoxy mixed steadily in a kraft paper cup with rich caramel streaks and high gloss.',
      colors: ['#ffbe44', '#c99768', '#d9531e'],
      speed: 0.85,
      params: { stirSpeed: 1.4, tintDepth: 0.9, gloss: 1.6, swirlBands: 3, bubbles: 12 },
    },
    circuitGreen: {
      about: 'Emerald-teal electronics potting resin whipped briskly into five fine ribbons with lively micro-bubbles.',
      colors: ['#26e8a8', '#8da0b2', '#00a8ff'],
      speed: 1.2,
      params: { stirSpeed: 2.8, swirlBands: 5, tintDepth: 0.85, bubbles: 30, streakFade: 1.3 },
    },
    nebulaCast: {
      about: 'Artisanal violet-and-magenta casting resin in a large cup whose bold marbling holds late into the mix.',
      colors: ['#9b51ff', '#524869', '#ff3d9a'],
      params: { cupRadius: 1.65, swirlBands: 4, streakFade: 0.45, tintDepth: 1.0, gloss: 1.8, bubbles: 24 },
    },
    crystalClear: {
      about: 'High-clarity pale cyan optical resin that blends swiftly into mirror glass with zero bubbles.',
      colors: ['#9eeeff', '#9aaab8', '#4d94ff'],
      params: { tintDepth: 0.35, streakFade: 1.85, gloss: 2.0, bubbles: 0, stirSpeed: 1.2 },
    },
    quickSample: {
      about: 'Compact single-use sample cup whipped briskly with a short stick and no settle shimmer ring.',
      colors: ['#45d9b5', '#b58e6b', '#ff8c42'],
      speed: 1.35,
      params: { cupRadius: 0.8, stickLength: 0.72, stirSpeed: 2.4, bubbles: 10 },
      parts: { glaze: { off: true } },
    },
    flourWaterMix: {
      about: 'Creamy white flour and clear water stirred with a wooden stick in a bowl until the streaks blend into smooth matte batter.',
      colors: ['#aec4cf', '#b88b5e', '#f8efe0'],
      speed: 0.9,
      glow: 0.15,
      params: { cupRadius: 1.4, stirSpeed: 1.45, swirlBands: 3, streakFade: 1.05, tintDepth: 0.88, gloss: 0.3, bubbles: 6 },
      parts: { glaze: { off: true } },
    },
    redGlazeCooling: {
      about: 'Deep crimson liquid glaze swirling gently as bright scarlet streaks settle and cool into a smooth glossy red sheen.',
      colors: ['#9e0e1c', '#4a1c1c', '#ff2a1f'],
      speed: 0.72,
      params: { cupRadius: 1.45, stirSpeed: 0.85, swirlBands: 3, streakFade: 1.45, tintDepth: 0.85, gloss: 2.0, bubbles: 0 },
      parts: { cup: { off: true }, stick: { off: true } },
    },
    creamPaintSpiral: {
      about: 'Cream paint curls into a broad spiral with muted terracotta bands that slowly soften at the edges.',
      colors: ['#fff4da', '#edcf9d', '#b25f50', '#fffcef'],
      speed: 0.8,
      glow: 0,
      params: { cupRadius: 1.65, stirSpeed: 1.45, swirlBands: 2, streakFade: 0.38, tintDepth: 1, gloss: 0.3, bubbles: 0 },
      parts: { cup: { off: true }, stick: { off: true }, streaks: { off: true }, glaze: { off: true }, light: { off: true } },
    },
    rustPuttyMix: {
      about: 'Deep iron-oxide rust streaks slowly folded by a mixing stick into thick matte stone-grey putty without a cup or shine.',
      colors: ['#999286', '#756c61', '#8f3314', '#b8b0a2'],
      speed: 0.65,
      glow: 0,
      params: { cupRadius: 1.45, stirSpeed: 0.68, swirlBands: 2, streakFade: 0.72, tintDepth: 0.85, gloss: 0.3, stickLength: 0.88, bubbles: 0 },
      parts: { cup: { off: true }, glaze: { off: true } },
    },
    layeredPaintWash: {
      about: 'Translucent rose and blue paint washes curl over one another and blend into lavender.',
      colors: ['#73b4df', '#ac84cb', '#ef82ae', '#dab5dd'],
      speed: 0.68,
      glow: 0,
      intensity: 0.52,
      params: { cupRadius: 1.75, stirSpeed: 0.62, swirlBands: 2, streakFade: 1.13, tintDepth: 0.56, gloss: 0.3, bubbles: 0 },
      parts: { cup: { off: true }, stick: { off: true }, streaks: { size: 2.5 }, glaze: { off: true }, light: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
