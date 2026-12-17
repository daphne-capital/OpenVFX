import { clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { raisedHand, sparkBloom } from '../../shapes/arcane-raised-hands-sparks.ts';

type Params =
  | 'bloomSize'
  | 'handSpread'
  | 'petals'
  | 'sparkCount'
  | 'sparkReach'
  | 'ribbonCurl'
  | 'glintCount'
  | 'handRaise';

const DUR = 1.8;

/** Shared builder for normal and reduced-motion plays. `calm` removes spin, wobble, bounce and camera feel. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.bloomSize;
  const spread = fx.p.handSpread;
  const petalCount = Math.round(fx.p.petals);
  const sparkN = Math.round(fx.p.sparkCount);
  const reach = fx.p.sparkReach;
  const curl = fx.p.ribbonCurl;
  const glintN = Math.round(fx.p.glintCount);
  const raise = fx.p.handRaise;

  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Hand anchor coordinates: two open hands rise from below and cup outward around the bloom center.
  const handGap = 0.68 * S * spread;
  const palmBaseY = -0.92 * S;
  const palmTopY = (-0.54 + 0.24 * raise) * S;
  const bloomStartY = palmTopY + 0.4 * S;
  const bloomPeakY = (0.58 + 0.16 * raise) * S;
  const bloomPos: Vec2 = [0, bloomPeakY];

  // Clean shrink-in / shrink-out envelope so flat themes never leave a ghost or checkerboard.
  const handScale = (u: number): number => {
    if (u >= 0.94) return 0;
    const open = u < 0.16 ? 0.35 + 0.65 * (calm ? ease.out(u / 0.16) : ease.outBack(clamp01(u / 0.16))) : 1;
    const shut = u > 0.72 ? 1 - ease.in(clamp01((u - 0.72) / 0.22)) : 1;
    const v = open * shut;
    return flat && v < 0.16 ? 0 : v;
  };

  // ---- 1. Raised open hands (object prop: hidden when `objects: false` or `parts: { hands: { off: true } }`).
  const handSize = 0.65 * S;
  const addHand = (side: -1 | 1): void => {
    fx.shape(raisedHand, {
      name: 'hands',
      at: 0,
      dur: 1.5,
      pos: (u) => {
        const riseT = ease.outCubic(clamp01(u / 0.22));
        const settle = u > 0.66 ? ease.in(clamp01((u - 0.66) / 0.28)) : 0;
        const liftY = lerp(palmBaseY, palmTopY, riseT) - 0.24 * S * settle;
        const swayX = side * (handGap * (0.74 + 0.26 * riseT));
        return [swayX, liftY];
      },
      size: (u) => handSize * handScale(u),
      rot: (u) => {
        const openT = ease.outCubic(clamp01(u / 0.24));
        const baseTilt = -side * (0.12 + 0.22 * openT * spread);
        const pulseTilt = calm ? 0 : -side * 0.045 * Math.sin(u * Math.PI * 3);
        return baseTilt + pulseTilt;
      },
      color: 'secondary',
      color2: 'accent',
      color3: 'primary',
      glow: soft ? 0.3 : 0,
      alpha: flat ? 1 : fade(0.08, 0.22),
      p: {
        flip: side > 0 ? 1 : 0,
        spread: (u) => 0.62 + 0.38 * raise * ease.outCubic(clamp01(u / 0.26)),
        lift: raise,
        glowAmt: soft ? 1 : 0,
      },
    });
  };
  addHand(-1);
  addHand(1);

  // ---- 2. Unfolding radiant spark blossom: blooms fast between the palms, swells wide, then dissolves as sparks take over.
  const bloomRadius = (calm ? 1.18 : 1.42) * S;
  const bloomEnv = (u: number): number => {
    if (u >= 0.92) return 0;
    const grow = u < 0.34 ? 0.15 + 0.85 * ease.outCubic(clamp01(u / 0.34)) : 1 + (calm ? 0.04 : 0.12) * ease.out(clamp01((u - 0.34) / 0.26));
    const shut = u > 0.56 ? 1 - ease.in(clamp01((u - 0.56) / 0.36)) : 1;
    const v = grow * shut;
    return flat && v < 0.15 ? 0 : v;
  };
  fx.shape(sparkBloom, {
    name: 'bloom',
    at: 0.08,
    dur: 1.06,
    pos: (u) => [0, lerp(bloomStartY, bloomPeakY + 0.16 * S, ease.outCubic(u))],
    size: (u) => bloomRadius * bloomEnv(u),
    rot: (u) => (calm ? 0.08 : 0.08 + 0.88 * ease.outCubic(u)),
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.9 : 0.05,
    alpha: flat ? 1 : fade(0.08, 0.34),
    p: {
      open: (u) => {
        const up = ease.outCubic(clamp01(u / 0.36));
        const down = u > 0.6 ? 1 - ease.in(clamp01((u - 0.6) / 0.34)) : 1;
        return up * down;
      },
      petals: petalCount,
      twist: (u) => (calm ? 0.04 : lerp(0.55, 0.12, ease.outCubic(u))),
      budDist: (u) => lerp(0.32, 0.65, ease.outCubic(clamp01(u / 0.65))),
      glowAmt: soft ? 1 : 0,
    },
  });

  fx.light({
    name: 'bloom',
    at: 0.08,
    dur: 1.15,
    pos: bloomPos,
    color: 'primary',
    intensity: (u) => 1.0 * Math.sin(clamp01(u) * Math.PI) ** 0.7 * k,
    radius: S * 2.6,
  });

  // ---- 3. Sweeping floral spark ribbons blooming upward and curling outward from both palms.
  if (curl > 0) {
    const ribW = (0.046 + 0.034 * curl) * Math.sqrt(S) * (flat ? Math.sqrt(chunk) * (pix ? 0.72 : 0.86) : 1);
    const arcsPerSide = 2;
    for (let sideIdx = 0; sideIdx < 2; sideIdx += 1) {
      const side = sideIdx === 0 ? -1 : 1;
      for (let j = 0; j < arcsPerSide; j += 1) {
        const outer = j === 1;
        const flare = (outer ? 1.22 : 0.74) * curl;
        const archH = (outer ? 1.28 : 1.62) * S * (0.72 + 0.28 * reach);
        const startX = side * handGap * (outer ? 1.02 : 0.78);
        const startY = palmTopY + 0.28 * S;
        fx.ribbon({
          name: 'ribbons',
          at: 0.1 + 0.06 * j,
          dur: 1.18,
          segments: 28,
          path: (s, u) => {
            const grow = ease.outCubic(clamp01(u / 0.52));
            const sLen = s * (0.45 + 0.55 * grow);
            const sway = calm ? 0 : Math.sin(sLen * Math.PI * 1.5 + u * 4) * 0.05 * S;
            // Stem sweeps high from the palm and unfurls outward like a blooming firework petal.
            const bend = Math.sin(sLen * Math.PI * 0.82) * flare * S;
            const curlTip = Math.pow(sLen, 2.0) * (outer ? 0.48 : 0.26) * flare * S;
            const x = startX + side * (bend * 0.78 + curlTip) + sway;
            const y = startY + archH * Math.sin(sLen * Math.PI * 0.6) - curlTip * (outer ? 0.55 : 0.22);
            return [x, y];
          },
          head: (u) => ease.outCubic(clamp01(u / 0.44)),
          tail: (u) => ease.in(clamp01((u - 0.3) / 0.58)),
          width: (u) => {
            if (u >= 0.9) return 0;
            const env = Math.sin(clamp01(u / 0.9) * Math.PI);
            return flat && env < 0.2 ? 0 : ribW * env * (outer ? 0.88 : 1.08);
          },
          taper: (s) => Math.pow(Math.sin(Math.min(1, s) * Math.PI), 0.62),
          color: outer ? ['core', 'accent', 'secondary'] : ['core', 'primary', 'accent'],
          alpha: (u) => (u >= 0.9 ? 0 : (flat ? 1 : 0.9) * (1 - ease.in(clamp01((u - 0.66) / 0.24)))),
          glow: soft ? 0.95 : 0.05,
        });
      }
    }
  }

  // ---- 4. Multi-stage blooming ballistic spark fountain erupting high and fanning outward from both palms.
  const pScale = Math.sqrt(S / 1.15) * (pix ? 0.72 : 1);
  const sparkSizeCurve = pix
    ? keys([0, 0.55], [0.16, 1], [0.72, 0.72], [1, 0])
    : keys([0, 0.28], [0.14, 1], [0.74, 0.68], [1, 0]);
  const sparkAlphaCurve = pix ? undefined : fade(0.06, 0.36);
  const perPalm = Math.max(5, Math.round(sparkN * 0.5 * k));
  const spdLo = 1.65 * S * reach * (calm ? 0.58 : 1);
  const spdHi = 3.25 * S * reach * (calm ? 0.62 : 1);

  for (let sideIdx = 0; sideIdx < 2; sideIdx += 1) {
    const side = sideIdx === 0 ? -1 : 1;
    const palmOrigin: Vec2 = [side * handGap * 0.88, palmTopY + 0.34 * S];
    // High arcing spark fan from each raised palm, blooming outward and showering downward under real gravity.
    fx.sprites({
      name: 'sparks',
      at: 0.14,
      sprite: 'spark',
      count: perPalm,
      emit: 0.4,
      life: [0.54, 0.98],
      from: { shape: 'disc', r: 0.2 * S, at: palmOrigin },
      dir: Math.PI * 0.5 - side * 0.44,
      spread: 1.15,
      speed: [spdLo, spdHi],
      gravity: 3.4,
      drag: 1.35,
      rot: 'velocity',
      size: [0.064 * pScale, 0.112 * pScale],
      aspect: [2.1, 3.6],
      sizeOver: sparkSizeCurve,
      alphaOver: sparkAlphaCurve,
      color: sideIdx === 0 ? ['core', 'primary', 'secondary'] : ['core', 'accent', 'primary'],
      glow: soft ? 0.96 : 0.1,
    });
  }

  // ---- 5. Buoyant rising star glints blooming into a wide luminous crown above the raised hands.
  if (glintN > 0) {
    const crownCount = Math.max(3, Math.round(glintN * k));
    const glintSizeCurve = pix
      ? keys([0, 0.48], [0.22, 1], [0.72, 0.72], [1, 0])
      : keys([0, 0.16], [0.22, 1], [0.74, 0.72], [1, 0]);
    fx.sprites({
      name: 'glints',
      at: 0.18,
      sprite: 'flare',
      count: crownCount,
      emit: 0.48,
      life: [0.54, 0.88],
      from: { shape: 'ring', r: 0.68 * S * (0.65 + 0.35 * spread), at: [0, bloomPeakY + 0.04 * S] },
      dir: Math.PI * 0.5,
      spread: 2.1,
      speed: [0.38 * S * reach, 0.92 * S * reach],
      gravity: -1.25,
      drag: 1.55,
      wobble: calm ? undefined : { amp: 0.09, freq: 2.5 },
      size: [0.082 * pScale, 0.155 * pScale],
      sizeOver: glintSizeCurve,
      alphaOver: sparkAlphaCurve,
      color: ['core', 'accent', 'secondary'],
      glow: soft ? 0.95 : 0.08,
    });
  }

  // ---- Audio & subtle lift feel.
  fx.sound('rise', { at: 0.02, pitch: 1.05, volume: 0.5 });
  fx.sound('sparkle', { at: 0.16, pitch: 1.15, volume: 0.74 });
  if (!calm) {
    fx.feel({ at: 0.14, shake: 0.045, zoom: 0.025 });
  }
}

export default defineEffect({
  id: 'arcane.raised-hands-sparks',
  title: 'Raised Hands Spark Bloom',
  category: 'arcane',
  kind: 'spray',
  objects: ['hands'],
  use: 'Two open hands rise skyward as a radiant flower of sparks blooms between the palms with curling light ribbons, arcing sparks and buoyant glints.',
  find: {
    en: [
      'blooming sparks from raised hands',
      'raised hands sparks',
      'hands spark bloom',
      'casting bloom',
      'open palms sparks',
      'magic flourish',
      'blessing sparks',
      'spark blossom',
    ],
    zh: ['举手绽放火花', '双手绽放星火', '掌心花火', '施法绽放', '祝福星芒'],
  },
  events: ['charge.release', 'levelup'],
  timing: 'once',
  duration: DUR,
  attack: 0.22,
  extent: 2.55,
  center: [0, 0.36],
  // At bloomSize 1.7, handSpread 1.55, sparkReach 1.75, ribbonCurl 1.7, handRaise 1.6.
  extentMax: 5.0,
  elemental: true,
  params: {
    bloomSize: { default: 1.15, min: 0.7, max: 1.7, about: 'Overall scale of the raised hands and radiant spark blossom, in units.' },
    handSpread: { default: 1, min: 0.45, max: 1.55, about: 'How wide apart the two raised hands open as the sparks bloom.' },
    petals: { default: 7, min: 4, max: 10, about: 'Number of radiant spark petals unfolding in the blossom; rounded to a whole number.' },
    sparkCount: { default: 36, min: 10, max: 72, about: 'Number of blooming sparks launched upward from both raised palms.' },
    sparkReach: { default: 1.15, min: 0.65, max: 1.75, about: 'How far and high the spark fountain arcs outward from the hands.' },
    ribbonCurl: { default: 1, min: 0, max: 1.7, about: 'Width and outward curl of the blooming spark ribbons sweeping from the palms; 0 for none.' },
    glintCount: { default: 18, min: 0, max: 40, about: 'Number of buoyant star glints rising into the crown above the hands; 0 for none.' },
    handRaise: { default: 1, min: 0.35, max: 1.6, about: 'How high the hands lift and how wide the fingers fan open during the bloom.' },
  },
  variants: {
    muzzleBloom: {
      about: 'Place this flash at a barrel tip for a glowing five-petal coral flower that scatters golden pollen.',
      colors: ['#ff4271', '#ffbd3a', '#ff955e', '#fff7a2'],
      speed: 1.85,
      params: { bloomSize: 1.22, handRaise: 0.58, handSpread: 0.45, petals: 5, sparkCount: 20, sparkReach: 1.22, glintCount: 16 },
      parts: {
        hands: { off: true },
        ribbons: { off: true },
        sparks: { size: 0.53, colors: ['#ffbd36', '#ff9238', '#ffdd52', '#fff7ae'] },
      },
    },
    festival: {
      about: 'A lavish gold, magenta and amber firework blossom with wide curling ribbons and a dense arcing shower of sparks.',
      colors: ['#ff9e2c', '#d92672', '#ffe066', '#fffbe6'],
      params: { bloomSize: 1.35, sparkCount: 62, sparkReach: 1.45, ribbonCurl: 1.45, glintCount: 28 },
    },
    celestial: {
      about: 'A slow sapphire-and-violet blessing with ten delicate star petals, wide open palms and abundant rising glints.',
      colors: ['#4da6ff', '#6d28d9', '#a5f3fc', '#f0f9ff'],
      speed: 0.78,
      params: { petals: 10, handSpread: 1.35, glintCount: 36, handRaise: 1.4, ribbonCurl: 1.2 },
    },
    emberOffer: {
      about: 'A tight crimson-and-orange ember offering held between close cupped palms with five bold petals and no ribbons.',
      colors: ['#ff4518', '#8a1c1c', '#ffb830', '#fff4d6'],
      params: { handSpread: 0.55, bloomSize: 0.9, petals: 5, sparkCount: 44 },
      parts: { ribbons: { off: true } },
    },
    verdant: {
      about: 'A spring emerald-and-lime floral burst with sweeping ribbons and high raised hands for nature or healing flourishes.',
      colors: ['#22c55e', '#0f766e', '#bef264', '#f7fee7'],
      params: { ribbonCurl: 1.55, handRaise: 1.45, petals: 6, glintCount: 24 },
    },
    minimal: {
      about: 'A compact, brisk spark flourish with tighter reach, fewer sparks, no crown glints and softer sound.',
      speed: 1.3,
      volume: 0.5,
      params: { bloomSize: 0.78, sparkReach: 0.75, sparkCount: 16 },
      parts: { glints: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
