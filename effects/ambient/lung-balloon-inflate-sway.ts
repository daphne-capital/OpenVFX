import { clamp01, defineEffect, ease, fade, keys, lerp, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { balloonShadow, meadowPatch, muslinBalloon } from '../../shapes/ambient-lung-balloon-inflate-sway.ts';

/** One breath: 2 s is a whole number of drawings at both 12 fps (pixel) and 15 fps (toon), so loops never stutter. */
const PERIOD = 2;
const RELEASE = 0.55;
const ATTACK = 0.24;
const MEADOW_Y = -1.08;

type Params =
  | 'swellDepth'
  | 'tetherSlack'
  | 'clothSheen'
  | 'balloonSize'
  | 'foldDepth'
  | 'swayWidth'
  | 'tetherLength'
  | 'motes';

/** Clean close curve for standing layers: gentle swell then smooth collapse to 0 before the release ends. */
function closeSizeSoft(e: number): number {
  if (e < 0.14) return 1 + 0.04 * ease.out(e / 0.14);
  const k = clamp01((e - 0.14) / 0.56);
  return k >= 1 ? 0 : 1.04 * (1 - ease.in(k));
}

/** Flat-theme close snaps cleanly to 0 before shrinking to a tiny ink speck at 4.34s. */
function closeSizeFlat(e: number): number {
  if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
  if (e > 0.5) return 0;
  const k = clamp01((e - 0.12) / 0.38);
  return lerp(1.04, 0.36, ease.in(k));
}

function buildBalloon(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);

  const swellDepth = calm ? fx.p.swellDepth * 0.48 : fx.p.swellDepth;
  const tetherSlack = calm ? fx.p.tetherSlack * 0.45 : fx.p.tetherSlack;
  const sheen = fx.p.clothSheen;
  const baseSize = fx.p.balloonSize;
  const foldDepth = fx.p.foldDepth;
  const swayWidth = calm ? fx.p.swayWidth * 0.35 : fx.p.swayWidth;
  const tetherLen = fx.p.tetherLength;

  // Seamless periodic breath curve (0 at u=0, 1 at u=0.5, 0 at u=1) and continuous sideways breeze sway.
  const breath = pulse(1);
  const sway = (u: number): number => Math.sin(u * TAU);

  // Balloon radius and centre coordinates at cycle phase u in 0..1.
  const radiusAt = (u: number): number => baseSize * (1 + swellDepth * 0.68 * breath(u));
  const balloonPos = (u: number): [number, number] => {
    const b = breath(u);
    const x = swayWidth * sway(u);
    const lift = tetherLen * (0.72 + 0.28 * b) + radiusAt(u) * 0.56;
    return [x, MEADOW_Y + lift];
  };
  const balloonQuadAt = (u: number): number => radiusAt(u) * (soft ? 1.44 : 1.3);
  const neckPos = (u: number): [number, number] => {
    const [bx, by] = balloonPos(u);
    const tilt = sway(u) * (0.14 + 0.08 * (1 - breath(u)));
    const neckDist = balloonQuadAt(u) * 0.96 * 0.56;
    return [bx + Math.sin(tilt) * neckDist, by - Math.cos(tilt) * neckDist];
  };

  // Close behaviour: shrink smoothly to 0 in all themes, snapping before tiny ink specks in flat themes.
  const closeSize = flat ? closeSizeFlat : closeSizeSoft;
  const closeAlpha = flat ? 1 : (e: number): number => Math.max(0, 1 - ease.out(clamp01(e / 0.78)));
  const closeRibbonAlpha = (e: number): number =>
    flat ? (e > 0.5 ? 0 : 1 - ease.in(clamp01(e / 0.5))) : Math.max(0, 1 - ease.out(clamp01(e / 0.78)));

  // 1. Sunlit meadow grass patch anchored under the tethered balloon.
  const meadowHw = Math.max(1.44, 1.3 + swayWidth * 0.78);
  const meadowHh = 0.46;
  fx.shape(meadowPatch, {
    name: 'meadow',
    dur: PERIOD,
    pos: [0, MEADOW_Y],
    size: [meadowHw, meadowHh],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    alpha: 1,
    glow: soft ? 0.22 : 0.04,
    close: { size: closeSize, alpha: closeAlpha },
    p: {
      hw: meadowHw,
      hh: meadowHh,
      sway: (u) => sway(u),
      sheen,
    },
  });

  // 2. Soft shadow sliding across the meadow grass beneath the balloon each cycle.
  fx.shape(balloonShadow, {
    name: 'shadow',
    dur: PERIOD,
    pos: (u) => {
      const [bx] = balloonPos(u);
      return [bx * 0.96 + 0.16, MEADOW_Y + 0.01];
    },
    size: [
      (u) => radiusAt(u) * (0.9 + 0.16 * breath(u)),
      (u) => radiusAt(u) * (0.26 + 0.05 * breath(u)),
    ],
    color: 'secondary',
    color2: 'accent',
    alpha: flat ? 1 : 0.92,
    glow: 0,
    close: { size: closeSize, alpha: closeAlpha },
    p: {
      radius: 0.82,
      softness: (u) => 0.35 + 0.65 * breath(u),
    },
  });

  // 3. Thin curving twine tether connecting the grass peg to the balloon's gathered neck.
  // Bows gracefully sideways with `tetherSlack` when the balloon empties, then pulls taut as it swells!
  const anchorX = 0;
  const anchorY = MEADOW_Y + 0.06;
  const tetherColor: readonly Role[] = own('tether')
    ? ['secondary', 'primary']
    : soft
      ? ['secondary', 'accent', 'core']
      : ['secondary', 'accent'];

  fx.ribbon({
    name: 'tether',
    dur: PERIOD,
    head: 1,
    tail: 0,
    width: flat ? (pixel ? 0.072 : 0.062) : 0.058,
    taper: () => 1,
    path: (s, u) => {
      const [nx, ny] = neckPos(u);
      const slack = tetherSlack * (0.14 + 0.86 * (1 - breath(u)));
      const bowDir = sway(u) >= 0 ? -1 : 1;
      const bowX = Math.sin(s * Math.PI) * slack * (0.55 * bowDir - 0.45 * sway(u));
      const sagY = -Math.sin(s * Math.PI) * slack * 0.22;
      return [lerp(anchorX, nx, s) + bowX, lerp(anchorY, ny, s) + sagY];
    },
    color: tetherColor,
    alpha: flat ? 1 : 0.92,
    glow: soft ? 0.35 : 0.05,
    segments: 16,
    close: { size: closeSize, alpha: closeRibbonAlpha },
  });

  // 4. The cream-muslin-style tethered balloon swelling smoothly and wrinkling as it empties.
  fx.shape(muslinBalloon, {
    name: 'balloon',
    dur: PERIOD,
    pos: balloonPos,
    size: balloonQuadAt,
    rot: (u) => -sway(u) * (0.14 + 0.08 * (1 - breath(u))),
    color: 'primary',
    color2: 'secondary',
    color3: own('balloon') ? 'primary' : 'core',
    alpha: 1,
    glow: soft ? 0.56 * Math.min(1.4, sheen) : 0.08,
    close: { size: closeSize, alpha: closeAlpha },
    p: {
      fill: breath,
      folds: foldDepth,
      sheen,
      scale: 0.96,
    },
  });

  // Soft warm ambient light sharing the balloon part name for lit hosts.
  fx.light({
    name: 'balloon',
    dur: PERIOD,
    pos: [0, MEADOW_Y + tetherLen + 0.35],
    color: 'primary',
    radius: 3.1,
    intensity: (u) => (0.42 + 0.52 * breath(u)) * sheen,
    close: { alpha: closeAlpha },
  });

  // 5. Two delicate looping air-current ribbons sweeping softly past the balloon on each breath cycle.
  const breezeColor: readonly Role[] = own('breeze')
    ? ['secondary', 'primary']
    : soft
      ? ['accent', 'accent', 'primary']
      : ['accent', 'accent'];
  const breezeW = (flat ? 0.068 : 0.072) * Math.min(1.35, 0.78 + sheen * 0.3);

  for (let b = 0; b < 2; b += 1) {
    const side = b === 0 ? 1 : -1;
    const phaseOff = b * 0.5;
    fx.ribbon({
      name: 'breeze',
      dur: PERIOD,
      head: (u) => {
        const w = (u + phaseOff) % 1;
        return clamp01(ease.out(w / 0.78));
      },
      tail: (u) => {
        const w = (u + phaseOff) % 1;
        return clamp01(ease.in(Math.max(0, (w - 0.16) / 0.8)));
      },
      width: (u) => {
        const w = (u + phaseOff) % 1;
        const env = keys([0, 0], [0.18, 1], [0.74, 0.82], [0.95, 0])(w);
        return breezeW * env * (calm ? 0.65 : 1);
      },
      taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 1.05,
      path: (s, u) => {
        const [bx, by] = balloonPos(u);
        const r = balloonQuadAt(u) * 0.62;
        const arcOut = Math.sin(clamp01(s) * Math.PI);
        const x = bx + side * r * (0.98 + 0.34 * arcOut);
        const y = by + lerp(-0.62, 0.72, s) * r;
        return [x, y];
      },
      color: breezeColor,
      alpha: flat ? 1 : 0.86,
      glow: soft ? 0.78 : 0.12,
      segments: 16,
      close: { size: closeSize, alpha: closeRibbonAlpha },
    });
  }

  // 6. Floating meadow pollen & air motes rising gently around the balloon (real negative gravity; max life 1s divides 2s!).
  const moteRate = Math.max(1.5, fx.p.motes * fx.intensity * (pixel ? 0.7 : 1) * (calm ? 0.55 : 1));
  const moteMainRate = moteRate * 0.65;
  const moteAccRate = moteRate * 0.35;
  const moteSizeOver = flat
    ? keys([0, 0.45], [0.22, 1], [0.72, 0.6], [0.8, 0.45], [0.805, 0])
    : keys([0, 0.35], [0.22, 1], [0.75, 0.75], [1, 0]);
  const moteAlphaOver = flat ? fade(0, 0) : fade(0.15, 0.38);
  const moteClose = { size: keys([0, 1], [0.34, 0]) };

  fx.sprites({
    name: 'motes',
    dur: PERIOD,
    sprite: 'mote',
    rate: moteMainRate,
    life: [0.5, 1.0],
    from: { shape: 'box', w: 1.5 + swayWidth, h: 0.6, at: [0, MEADOW_Y + 0.45] },
    dir: Math.PI / 2,
    spread: 0.9,
    speed: [0.22, 0.68],
    drag: 1.6,
    gravity: calm ? -0.45 : -0.95,
    wobble: { amp: calm ? 0.08 : 0.22, freq: 2.2 },
    size: pixel ? [0.048, 0.075] : [0.052, 0.088],
    sizeOver: moteSizeOver,
    color: own('motes') ? ['primary', 'secondary'] : soft ? ['core', 'primary', 'accent'] : ['primary', 'accent'],
    alpha: soft ? 0.88 : 1,
    alphaOver: moteAlphaOver,
    glow: soft ? 0.85 : 0.12,
    close: moteClose,
  });

  fx.sprites({
    name: 'motes',
    dur: PERIOD,
    sprite: 'flare',
    rate: moteAccRate,
    life: [0.5, 1.0],
    from: { shape: 'box', w: 1.4 + swayWidth, h: 0.8, at: [0, MEADOW_Y + tetherLen * 0.85] },
    dir: Math.PI / 2,
    spread: 1.1,
    speed: [0.16, 0.52],
    drag: 1.9,
    gravity: calm ? -0.35 : -0.75,
    size: pixel ? [0.05, 0.08] : [0.06, 0.105],
    sizeOver: flat ? keys([0, 0.3], [0.28, 1], [0.7, 0.52], [0.72, 0]) : keys([0, 0.2], [0.32, 1], [0.72, 0.75], [1, 0]),
    rot: pixel ? 0 : [0, 1.5],
    spin: pixel || calm ? 0 : [-1.4, 1.4],
    color: own('motes') ? ['primary', 'secondary'] : ['accent', 'secondary'],
    alpha: soft ? 0.85 : 1,
    alphaOver: moteAlphaOver,
    glow: soft ? 0.82 : 0.12,
    close: moteClose,
  });

  // Gentle breathing breeze loop + calm release chime.
  fx.sound('whoosh', { loop: true, pitch: 0.68, volume: 0.28 });
  fx.sound('sparkle', { when: 'stop', pitch: 0.94, volume: 0.34 });
  fx.feel({ at: 0, shake: 0.015 });
}

export default defineEffect({
  id: 'ambient.lung-balloon-inflate-sway',
  title: 'Lung Balloon Inflate Sway',
  category: 'ambient',
  use: 'A soft muslin balloon on a thin tether swells to nearly twice its size and sinks back in a calm breathing rhythm while its shadow slides across the meadow grass. Use for peaceful breathing shrines, wind chimes or calm ambience.',
  find: {
    en: [
      'lung balloon inflate sway', 'muslin balloon', 'breathing balloon', 'tethered float',
      'cloth swell', 'meadow tether', 'calm breathing', 'ambient float',
    ],
    zh: ['呼吸气球', '薄纱气球', '充气摇曳', '呼吸律动', '草地系绳', '柔和氛围'],
  },
  events: ['ambient.dust', 'ambient.fireflies', 'buff.regen'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.15,
  center: [0, 0.12],
  // At balloonSize 0.72, swellDepth 1.35, tetherLength 1.45, swayWidth 0.7, clothSheen 1.8.
  extentMax: 3.4,
  elemental: true,
  source: 'lung-balloon-inflate-sway/muslin-balloon-tether-swell',
  params: {
    swellDepth: {
      default: 0.85,
      min: 0.3,
      max: 1.35,
      about: 'How deeply the muslin balloon expands at the peak of each breath cycle.',
    },
    tetherSlack: {
      default: 0.42,
      min: 0.08,
      max: 0.9,
      about: 'How much the thin tether cord bows sideways when the balloon empties and sinks.',
    },
    clothSheen: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'Brightness of the sunlit muslin weave sheen and backlit glow.',
    },
    balloonSize: {
      default: 0.56,
      min: 0.38,
      max: 0.72,
      about: 'Resting radius of the muslin balloon in units before it swells.',
    },
    foldDepth: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'How deeply the cloth creases and wrinkles when the balloon deflates.',
    },
    swayWidth: {
      default: 0.36,
      min: 0.08,
      max: 0.7,
      about: 'Sideways drift distance of the tethered balloon and its grass shadow in units.',
    },
    tetherLength: {
      default: 1.02,
      min: 0.65,
      max: 1.45,
      about: 'Height of the tethered balloon above the meadow anchor in units.',
    },
    motes: {
      default: 10,
      min: 2,
      max: 28,
      about: 'Meadow pollen and air motes rising around the balloon per second.',
    },
  },
  variants: {
    deepBreath: {
      about: 'A slow, full meditative swell expanding wide on a slack tether with luminous backlit muslin sheen.',
      speed: 0.75,
      params: { swellDepth: 1.25, tetherSlack: 0.72, clothSheen: 1.55, swayWidth: 0.55, motes: 18 },
    },
    creamLinen: {
      about: 'Warm natural cream muslin over sunlit sage grass with deep folds and golden linen highlights.',
      colors: ['#f6e6c8', '#7fa870', '#f0b868', '#fffaf0'],
      params: { foldDepth: 1.45, clothSheen: 1.35, swellDepth: 0.95 },
    },
    duskLantern: {
      about: 'An evening rose-violet glowing muslin float with rich rising motes and no sweeping breeze ribbons.',
      colors: ['#ffb088', '#6852a8', '#ff6fa8', '#fff3dc'],
      params: { clothSheen: 1.7, motes: 24, tetherLength: 1.25 },
      parts: { breeze: { off: true } },
    },
    stillAnchor: {
      about: 'A compact, calm tethered float on a short taut cord with minimal sway and shallow gentle swells.',
      scale: 0.8,
      speed: 1.25,
      params: { swellDepth: 0.45, tetherSlack: 0.14, swayWidth: 0.14, tetherLength: 0.74, motes: 5 },
    },
  },
  build(fx) {
    buildBalloon(fx, false);
  },
  reduced(fx) {
    buildBalloon(fx, true);
  },
});
