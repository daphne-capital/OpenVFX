import { bump, defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { brassCorner, brassCornerHalo, brassFlashStar } from '../../shapes/brass-corners.ts';

type Param = 'radius' | 'ratio' | 'bracketSize' | 'armWidth' | 'flashSize' | 'step' | 'flashDur' | 'sparks';

const DURATION = 1.48;
const FIRST_FLASH = 0.1;

// Clockwise from top-left: [signX, signY, bracketRotationRadians].
const CORNERS: readonly (readonly [number, number, number])[] = [
  [-1, 1, Math.PI / 2],
  [1, 1, 0],
  [1, -1, -Math.PI / 2],
  [-1, -1, Math.PI],
];

function buildCorners(fx: Fx<Param>, calm: boolean): void {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const w = p.radius;
  const h = p.radius * p.ratio;
  const bs = p.bracketSize;
  const step = p.step;
  const flashDur = p.flashDur;

  const lastFlashEnd = FIRST_FLASH + 3 * step + flashDur;
  const bracketDur = Math.min(DURATION - 0.09, Math.max(1.3, lastFlashEnd + 0.14));
  const armUv = 0.28 + (p.armWidth - 0.26) * 1.06;
  const quadBs = bs * (0.84 / 0.66);

  const apexAt = (sx: number, sy: number): Vec2 => [sx * (w + bs * 0.52), sy * (h + bs * 0.52)];
  const bracketCenter = (sx: number, sy: number): Vec2 => [sx * (w - bs * 0.05), sy * (h - bs * 0.05)];

  const flashCoreColor = fx.recoloured('flashes', true) ? 'primary' : 'core';
  const flashGlow = calm ? 0.4 : 0.78;
  const closeStart = Math.max(0.84, (lastFlashEnd + 0.01) / bracketDur);

  for (let i = 0; i < CORNERS.length; i += 1) {
    const corner = CORNERS[i];
    const nextCorner = CORNERS[(i + 1) % CORNERS.length];
    if (corner && nextCorner) {
      const [sx, sy, rot] = corner;
      const [nx, ny] = nextCorner;

      const flashAt = FIRST_FLASH + i * step;
      const apex = apexAt(sx, sy);
      const nextApex = apexAt(nx, ny);
      const starRot = fx.rand.range(-0.55, 0.55);
      const haloRot = fx.rand.range(-0.28, 0.28);
      const spinDir = fx.rand.sign();
      const sizeJitter = fx.rand.range(0.88, 1.12);
      const fSize = p.flashSize * k * sizeJitter * (calm ? 0.74 : 1);

      // Physical brass corner bracket (object part: turns off cleanly under objects: false).
      fx.shape(brassCorner, {
        name: 'brackets',
        dur: bracketDur,
        pos: bracketCenter(sx, sy),
        rot,
        size: keys(
          [0, 0],
          [0.06, quadBs * (calm ? 1.0 : 1.07)],
          [0.11, quadBs],
          [closeStart, quadBs],
          [1, 0],
        ),
        color: 'gold',
        color2: 'secondary',
        color3: 'accent',
        glow: 0.32,
        p: {
          arm: armUv,
          bloom: calm ? 0.45 : 0.9,
          flash: (u) => {
            const lu = (u * bracketDur - flashAt) / flashDur;
            if (lu <= 0 || lu >= 1) return 0;
            return bump(0.24)(lu) * (calm ? 0.7 : 1);
          },
          sweep: (u) => {
            const lu = (u * bracketDur - flashAt) / flashDur;
            if (lu <= 0 || lu >= 1) return -1.2;
            return lerp(-0.55, 1.05, ease.out(lu));
          },
        },
      });

      // Expanding bevelled octagonal brass flash halo around the active corner.
      const haloQuad = fSize * (0.72 / 0.58);
      fx.shape(brassCornerHalo, {
        name: 'halos',
        at: flashAt + 0.015,
        dur: flashDur * 0.85,
        pos: apex,
        rot: calm ? haloRot : (u) => haloRot + spinDir * 0.4 * ease.outCubic(u),
        size: ramp(haloQuad * 0.44, haloQuad * 1.0, ease.outCubic),
        color: 'secondary',
        color2: 'gold',
        alpha: 1,
        glow: calm ? 0.35 : 0.68,
        p: {
          radius: 0.58,
          width: keys([0, 0.11], [0.22, 0.22], [0.68, 0.14], [0.88, 0.08], [1, 0]),
          bloom: calm ? 0.45 : 0.9,
        },
      });

      // Corner-to-corner brass gleam handoff ribbon showing the clockwise turn.
      const gleamDur = Math.max(0.14, step * 0.96);
      const gleamW = (calm ? 0.09 : 0.16) * k;
      fx.ribbon({
        name: 'rimGleam',
        at: flashAt + 0.03,
        dur: gleamDur,
        path: (s) => [lerp(apex[0], nextApex[0], s), lerp(apex[1], nextApex[1], s)],
        head: ramp(0.06, 1, ease.outCubic),
        tail: ramp(0, 0.98, ease.inCubic),
        width: keys([0, 0], [0.18, gleamW], [0.72, gleamW * 0.75], [1, 0]),
        taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
        color: ['secondary', 'gold', 'accent'],
        alpha: 1,
        glow: calm ? 0.35 : 0.8,
        segments: 12,
      });

      // Crisp eight-point metallic flash starburst at the active corner.
      const starQuad = fSize * (0.94 / 0.72);
      fx.shape(brassFlashStar, {
        name: 'flashes',
        at: flashAt,
        dur: flashDur,
        pos: apex,
        rot: calm ? starRot : (u) => starRot + spinDir * 0.65 * ease.out(u),
        size: keys([0, 0], [0.15, starQuad * 1.05], [0.34, starQuad * 0.9], [0.72, starQuad * 0.48], [1, 0]),
        color: flashCoreColor,
        color2: 'gold',
        color3: 'accent',
        alpha: 1,
        glow: flashGlow,
        p: { core: 0.16, bloom: calm ? 0.4 : 0.85 },
      });

      fx.light({
        name: 'flashes',
        at: flashAt,
        dur: flashDur,
        pos: apex,
        color: 'gold',
        radius: fSize * 2.5,
        intensity: keys([0, 0], [0.2, calm ? 0.8 : 1.6], [1, 0]),
      });

      // Fine metallic sparks cast outward from each corner on its turn.
      if (p.sparks >= 1) {
        const outDir = Math.atan2(sy, sx);
        fx.sprites({
          name: 'sparks',
          sprite: 'spark',
          at: flashAt + 0.015,
          count: (calm ? Math.max(1, p.sparks * 0.35) : p.sparks) * fx.intensity,
          emit: 0.045,
          life: [0.22, 0.34],
          from: { shape: 'point', at: apex },
          dir: outDir,
          spread: 1.5,
          speed: calm ? [0.4, 0.8] : [2.5, 4.5],
          drag: 3.3,
          gravity: 4.6,
          size: [0.08 * k, 0.13 * k],
          aspect: [1.5, 2.55],
          sizeOver: fall(0.24),
          alphaOver: fall(0.55),
          color: ['gold', 'accent', 'secondary'],
          glow: calm ? 0.35 : 0.8,
        });
      }

      fx.sound('coin', {
        at: flashAt,
        pitch: 0.92 + i * 0.11,
        volume: calm ? 0.24 : 0.34,
      });
    }
  }
}

export default defineEffect({
  id: 'ui.brass-corner-flash',
  title: 'Brass corner flash',
  category: 'ui',
  use: 'Center on a card, portrait, chest or menu panel to frame it with four brass corner brackets that flash in turn.',
  find: {
    en: [
      'brass corners flashing in turn',
      'brass corner flash',
      'sequential corner glint',
      'metallic corner brackets',
      'gilded frame chase',
      'antique brass frame',
      'riveted corner highlight',
    ],
    zh: ['黄铜角依次闪烁', '黄铜边框闪烁', '金属包角高光', '四角依次闪光', '复古边框选中'],
  },
  events: ['ui.select', 'ui.confirm', 'ui.ready', 'achievement'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  extentMax: 4.1,
  elemental: false,
  kind: 'hud',
  objects: ['brackets'],
  params: {
    radius: { default: 1.24, min: 0.98, max: 1.72, about: 'Half-width from the frame centre to the brass corners, in units.' },
    ratio: { default: 1.0, min: 0.75, max: 1.22, about: 'Height over width of the corner frame: below 1 is wide, above 1 is tall.' },
    bracketSize: { default: 0.54, min: 0.36, max: 0.64, about: 'Half-size of each brass corner plate, in units.' },
    armWidth: { default: 0.4, min: 0.26, max: 0.52, about: 'Thickness of the brass corner arms as a share of the plate.' },
    flashSize: { default: 0.78, min: 0.45, max: 1.04, about: 'Reach of the starburst flash and octagonal halo at each corner, in units.' },
    step: { default: 0.25, min: 0.16, max: 0.27, about: 'Seconds between one corner flashing and the next.' },
    flashDur: { default: 0.34, min: 0.22, max: 0.38, about: 'Seconds each corner flash holds and fades.' },
    sparks: { default: 9, min: 0, max: 16, about: 'Metallic sparks thrown from each corner as it flashes; 0 for none.' },
  },
  variants: {
    aged: {
      about: 'Heavy antique bronze brackets with wide arms and a slow, measured corner chase.',
      colors: ['#c4882b', '#5a3618', '#e6a82e'],
      params: { bracketSize: 0.62, armWidth: 0.5, step: 0.26, flashDur: 0.38, sparks: 4 },
    },
    clockwork: {
      about: 'Compact copper corners flashing briskly with a lively shower of sparks.',
      colors: ['#e8782c', '#752916', '#f7b733'],
      params: { radius: 1.05, bracketSize: 0.42, step: 0.16, flashDur: 0.24, flashSize: 0.92, sparks: 15 },
    },
    gilded: {
      about: 'Wide gold-plated brackets with bright starbursts and no flying sparks.',
      colors: ['#e8b323', '#7d4b0f', '#ff9924'],
      params: { ratio: 0.76, radius: 1.56, flashSize: 0.96, sparks: 0 },
      parts: { halos: { hue: 25 } },
    },
    claspGlint: {
      about: 'A quick pinpoint glint travels around the edges of a compact metal clasp.',
      colors: ['#8593a2', '#293343', '#e4c182'],
      scale: 0.58,
      speed: 1.55,
      glow: 0.52,
      params: { radius: 0.98, ratio: 0.75, bracketSize: 0.64, armWidth: 0.52, flashSize: 0.94, step: 0.16, flashDur: 0.27, sparks: 0 },
      parts: { brackets: { size: 2.12 }, flashes: { size: 1.23 }, halos: { off: true }, rimGleam: { off: true } },
    },
    silvered: {
      about: 'Tall steel-silver corner guards with slim arms and crisp cool gleams.',
      colors: ['#8fb3d9', '#2f4563', '#52d1ff'],
      params: { ratio: 1.2, armWidth: 0.28, bracketSize: 0.46, step: 0.18, flashSize: 0.64 },
    },
  },
  build(fx) {
    buildCorners(fx, false);
  },
  reduced(fx) {
    buildCorners(fx, true);
  },
});
