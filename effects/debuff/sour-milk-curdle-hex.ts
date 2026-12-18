import { clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { brindleJug, hexRimHalo } from '../../shapes/debuff-sour-milk-curdle-hex.ts';

type Params =
  | 'rippleCount'
  | 'jugTint'
  | 'wobbleSpeed'
  | 'jugScale'
  | 'runeGlow'
  | 'vapour'
  | 'curds'
  | 'eddyTwist';

const DUR = 1.95;

/** Shared builder for normal and reduced-motion plays. `calm` removes wobble shudder and camera feel. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.jugScale;
  const ripples = Math.round(fx.p.rippleCount);
  const tint = fx.p.jugTint;
  const wobble = fx.p.wobbleSpeed;
  const runeGain = fx.p.runeGlow;
  const vapGain = fx.p.vapour;
  const curdCount = fx.p.curds;
  const twist = fx.p.eddyTwist;
  const k = Math.sqrt(fx.intensity);
  const seed = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Jug stands neatly from y = 0 with its open milk mouth positioned around y = +0.96 * S.
  const quadW = S * 1.02;
  const quadH = S * 1.04;
  const jugPos: Vec2 = [0, 0.66 * quadH];
  const mouthPos: Vec2 = [0, jugPos[1] + 0.28 * quadH];

  // Clean pop-in, hold, and shrink-out so flat themes vanish completely before DUR with zero ghosts.
  const jugScaleCurve = (u: number): number => {
    if (u >= 0.94) return 0;
    const open = u < 0.14 ? 0.38 + 0.62 * ease.outBack(clamp01(u / 0.14)) : 1;
    const shut = u > 0.78 ? 1 - ease.in(clamp01((u - 0.78) / 0.16)) : 1;
    const v = open * shut;
    return flat && v < 0.18 ? 0 : v;
  };

  // ---- 1. Brindled stoneware milk jug with climbing sour-hex tint & rippling/curdling milk eddy inside its mouth.
  fx.shape(brindleJug, {
    name: 'jug',
    at: 0,
    dur: 1.84,
    pos: jugPos,
    size: [(u) => quadW * jugScaleCurve(u), (u) => quadH * jugScaleCurve(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.38 : 0.05,
    alpha: flat ? 1 : fade(0.08, 0.22),
    p: {
      ripples,
      tint,
      wobble,
      twist,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Glowing tilted hex rune halo encircling the jug's mouth and firing widening sour ripples.
  if (runeGain > 0) {
    const haloW = S * (0.94 + 0.32 * runeGain);
    const haloH = haloW * 0.66;
    fx.shape(hexRimHalo, {
      name: 'hexRune',
      at: 0.02,
      dur: 1.62,
      pos: mouthPos,
      size: [haloW, haloH],
      color: 'primary',
      color2: 'accent',
      color3: 'core',
      glow: soft ? 0.78 : 0.06,
      alpha: flat ? 1 : fade(0.06, 0.26),
      p: {
        ripples,
        wobble,
        twist,
        calm: calm ? 1 : 0,
        solid: flat ? 1 : 0,
      },
    });
  }

  fx.light({
    name: 'jug',
    at: 0.02,
    dur: 1.72,
    pos: mouthPos,
    color: 'primary',
    intensity: (u) => (0.9 * Math.sin(clamp01(u) * Math.PI) ** 0.7) * k,
    radius: S * 2.4,
  });

  // ---- 3. Playful curling sour-hex vapour ribbons drifting upward out of the jug mouth.
  if (vapGain > 0) {
    const ribBaseW = (0.058 + 0.032 * vapGain) * Math.sqrt(S) * (flat ? Math.sqrt(chunk) * 0.85 : 1);
    for (let i = 0; i < 2; i += 1) {
      const side = i === 0 ? -1 : 1;
      const startX = mouthPos[0] + side * 0.16 * S;
      const path = (s: number, u: number): Vec2 => {
        const rise = s * (0.68 + 0.26 * u) * S;
        const curl = Math.sin(s * (4.8 + 1.4 * twist) - u * (calm ? 1.2 : 4.5 * wobble) + i * 2.4 + seed * 6.283)
          * (0.14 + 0.16 * s) * S;
        return [startX + side * s * 0.22 * S + curl, mouthPos[1] + rise];
      };
      fx.ribbon({
        name: 'vapour',
        at: 0.08 + 0.08 * i,
        dur: 1.48,
        path,
        head: (u) => ease.outCubic(clamp01(u / 0.45)),
        tail: (u) => ease.in(clamp01((u - 0.38) / 0.54)),
        width: (u) => {
          if (u >= 0.92) return 0;
          const env = Math.sin(clamp01(u / 0.92) * Math.PI);
          return flat && env < 0.22 ? 0 : ribBaseW * env;
        },
        taper: (s) => Math.sin(Math.min(1, s) * Math.PI) ** 0.7,
        color: i === 0 ? ['primary', 'core', 'accent'] : ['accent', 'core', 'secondary'],
        alpha: (u) => (u >= 0.94 ? 0 : (flat ? 1 : 0.78) * (1 - ease.in(clamp01((u - 0.7) / 0.24)))),
        glow: soft ? 0.85 : 0.08,
        segments: 20,
      });
    }
  }

  // ---- 4. Rising sour-hex bubbles & splashing cream curd droplets under real gravity.
  if (curdCount > 0) {
    const pScale = Math.sqrt(S / 1.45) * (pix ? 0.8 : 1);
    const bubbleN = Math.max(2, Math.round(curdCount * 0.55 * k));
    const splashN = Math.max(2, Math.round(curdCount * 0.45 * k));
    const sizeCurve = pix ? keys([0, 0.45], [0.2, 1], [0.76, 0.78], [1, 0]) : keys([0, 0.22], [0.22, 1], [0.78, 0.78], [1, 0]);
    const alphaCurve = pix ? undefined : fade(0.12, 0.32);

    fx.sprites({
      name: 'curds',
      at: 0.1,
      sprite: 'mote',
      count: bubbleN,
      emit: 0.62,
      life: [0.6, 1.0],
      from: { shape: 'box', w: 0.72 * S, h: 0.14 * S, at: mouthPos },
      dir: Math.PI * 0.5,
      spread: 1.0,
      speed: [0.22 * S, 0.55 * S],
      gravity: -1.45,
      drag: 1.35,
      wobble: calm ? undefined : { amp: 0.08, freq: 2.2 },
      size: [0.068 * pScale, 0.125 * pScale],
      sizeOver: sizeCurve,
      alphaOver: alphaCurve,
      color: ['primary', 'core', 'accent'],
      glow: 0.9,
    });

    fx.sprites({
      name: 'curds',
      at: 0.06,
      sprite: 'spark',
      count: splashN,
      emit: 0.35,
      life: [0.48, 0.9],
      from: { shape: 'box', w: 0.58 * S, h: 0.12 * S, at: mouthPos },
      dir: Math.PI * 0.5,
      spread: 1.5,
      speed: [0.65 * S, 1.3 * S],
      gravity: 2.85,
      drag: 1.15,
      rot: 'velocity',
      size: [0.048 * pScale, 0.085 * pScale],
      aspect: [1.5, 2.6],
      sizeOver: sizeCurve,
      alphaOver: alphaCurve,
      color: ['accent', 'core', 'secondary'],
      glow: 0.85,
    });
  }

  // ---- Audio & mischievous kitchen-hex feel
  fx.sound('pop', { at: 0.04, pitch: 0.92, volume: 0.55 });
  fx.sound('sparkle', { at: 0.16, pitch: 0.78, volume: 0.5 });
  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.04, zoom: 0.02 });
  }
}

export default defineEffect({
  id: 'debuff.sour-milk-curdle-hex',
  title: 'Sour Milk Curdle Hex',
  category: 'debuff',
  kind: 'glyph',
  objects: ['jug'],
  source: 'sour-milk-curdle-hex/brindle-jug-hex-ripple',
  use: 'A glowing hex rune rings a brindled stoneware milk jug, sending widening ripples across the cream inside that twist into a curdled sour eddy with rising vapour and droplets.',
  find: {
    en: ['sour milk hex', 'curdle curse', 'kitchen hex', 'milk jug ripple', 'folk curse', 'spoil debuff', 'stoneware jug', 'witch hex'],
    zh: ['酸奶诅咒', '凝乳咒术', '厨房恶作剧', '奶罐涟漪', '变质减益', '女巫诅咒'],
  },
  events: ['spell.cast', 'water.splash'],
  timing: 'once',
  duration: DUR,
  attack: 0.14,
  extent: 2.3,
  // Stoneware jug rests near (0, 0) while the hex rune halo, curling vapour, and bubbles rise upward.
  center: [0, 1.02],
  // At jugScale 2.1, runeGlow 1.8, curds 42: rising sour bubbles and rune halo reach ~3.7 from center.
  extentMax: 4.0,
  elemental: true,
  params: {
    rippleCount: { default: 3, min: 1, max: 5, about: 'Concentric hex ripples spreading across the milk surface and rim halo; rounded to a whole number.' },
    jugTint: { default: 1, min: 0.2, max: 1.8, about: 'Strength of the sour hex glaze tint creeping up the brindled stoneware jug and curdling the milk.' },
    wobbleSpeed: { default: 1, min: 0.35, max: 2, about: 'Pace of the stoneware jug shudder, wavering light stripes, and swirling hex eddy.' },
    jugScale: { default: 1.6, min: 0.9, max: 2.1, about: 'Overall size of the brindled stoneware milk jug and hex ripple ring, in units.' },
    runeGlow: { default: 1, min: 0, max: 1.8, about: 'Reach and presence of the glowing rune ring encircling the jug mouth; 0 for none.' },
    vapour: { default: 1, min: 0, max: 1.8, about: 'Thickness of the playful curling tangy vapour ribbons rising from the soured milk; 0 for none.' },
    curds: { default: 18, min: 0, max: 42, about: 'Rising sour bubbles and splashing curd droplets popping off the wobbling rim; 0 for none.' },
    eddyTwist: { default: 1, min: 0.2, max: 2, about: 'Tightness of the slow turning curdle spiral forming across the cream surface.' },
  },
  variants: {
    brindleSour: {
      about: 'A classic lime-green and gold folk hex rippling across a warm stoneware milk jug with curling sour vapour.',
      colors: ['#84cc16', '#92400e', '#fde047', '#fefce8'],
      params: { rippleCount: 3, jugTint: 1.35, vapour: 1.35, curds: 22 },
    },
    copperPanSimmer: {
      about: 'A bubbling bronze-and-amber hearth curdle shuddering briskly with five tight ripples and heavy foam droplets.',
      colors: ['#f59e0b', '#b45309', '#bef264', '#fffbeb'],
      speed: 1.3,
      params: { rippleCount: 5, wobbleSpeed: 1.85, vapour: 1.65, curds: 36 },
    },
    cellarFrost: {
      about: 'A chilly blue-violet larder curse creeping slowly over pale slate stoneware with wide frosty rune rings.',
      colors: ['#38bdf8', '#475569', '#a78bfa', '#f0f9ff'],
      speed: 0.75,
      params: { rippleCount: 2, wobbleSpeed: 0.5, runeGlow: 1.6, eddyTwist: 1.65 },
    },
    witchBrew: {
      about: 'An acid-chartreuse and violet cauldron-strength hex rocking a big jug with oversized runes and wild bubbles.',
      colors: ['#a3e635', '#6d28d9', '#facc15', '#f7fee7'],
      params: { jugScale: 1.85, jugTint: 1.75, runeGlow: 1.7, wobbleSpeed: 1.7, curds: 40 },
    },
    quietSpoil: {
      about: 'A subtle, compact tabletop jug curse with one slow ripple, faint tint, no rising vapour, and quiet audio.',
      params: { jugScale: 0.95, rippleCount: 1, jugTint: 0.45, vapour: 0, curds: 8 },
      volume: 0.45,
    },
    milkBoilOver: {
      about: 'Hot milk foams over the rim of a red clay jug as two wisps of steam rise.',
      colors: ['#bb542f', '#943b24', '#fff4db', '#ffffff'],
      glow: 0,
      scale: 1.22,
      speed: 1.15,
      density: 1.8,
      params: { jugScale: 1.45, jugTint: 0.35, runeGlow: 0, vapour: 0.9, curds: 42, rippleCount: 3, wobbleSpeed: 1.6, eddyTwist: 0.4 },
      parts: {
        curds: { colors: ['#fafafa', '#e6e5e4', '#ffffff', '#ffffff'], size: 2.45, offset: [0, -0.16], saturation: 0.08, brightness: 1.35 },
        vapour: { colors: ['#eaeaea', '#d5d5d5', '#fdfdfd', '#ffffff'], size: 0.85 },
      },
    },
    milkFoamSpiral: {
      about: 'White milk foam spirals across the mouth of a blue stoneware pitcher.',
      colors: ['#526c85', '#426780', '#fff9eb', '#ffffff'],
      glow: 0,
      scale: 1.28,
      speed: 0.85,
      volume: 0.3,
      params: { jugScale: 2, jugTint: 0.6, runeGlow: 0, vapour: 0, curds: 7, rippleCount: 1, wobbleSpeed: 0.8, eddyTwist: 2 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
