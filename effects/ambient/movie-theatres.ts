import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { lightCone, marqueeBoard, marqueeBulbs, streetGlints } from '../../shapes/ambient-movie-theatres.ts';

type Param = 'width' | 'height' | 'bulbs' | 'chase' | 'letters' | 'cone' | 'rain' | 'glints' | 'splashes';

/** Loop period in seconds: a multiple of 1/3 s so stepped themes (12 and 15 fps) never stutter. */
const PERIOD = 2;

/**
 * Cinema marquee in the rain, shared by the full and reduced-motion versions.
 * Origin (0, 0) sits on the wet street directly beneath the marquee entrance.
 */
function theatre(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const halfW = fx.p.width * 0.5;
  const signHalfH = 0.55;
  const h = fx.p.height;
  const soffitY = Math.max(0.5, h - signHalfH);
  const coneVal = fx.p.cone;
  const coneSpread = 0.85 * Math.max(0.35, coneVal);
  const streetHalfW = halfW + coneSpread;
  const flat = fx.look.solid > 0;
  const coarse = fx.look.theme.pixel > 0;
  const inked = fx.look.outline > 0;

  // Release curves: flat themes shrink cleanly to zero in the first third of release so no ghost or dither lingers.
  const closeFast = keys([0, 1], [0.34, 0], [1, 0]);
  const closeSoft = keys([0, 1], [0.45, 0], [1, 0]);
  const closeShape = flat ? { size: closeFast } : { size: closeSoft, alpha: closeSoft };

  // 1. Wet street reflection pool and raindrop puddle ripples under the marquee.
  if (fx.p.glints >= 0.5) {
    const glintCount = calm ? Math.max(2, Math.round(fx.p.glints * 0.5)) : fx.p.glints;
    fx.shape(streetGlints, {
      name: 'streetGlints',
      dur: PERIOD,
      loop: true,
      space: 'ground',
      pos: [0, 0],
      size: [streetHalfW + 0.15, 0.72],
      color: 'accent',
      color2: 'primary',
      color3: 'secondary',
      alpha: flat ? 1 : 0.85,
      glow: 0.75,
      close: closeShape,
      p: { count: glintCount, cycles: calm ? 1 : 2, size: 0.44 },
    });
  }

  // 2. Downward cone of theatre light spilling from beneath the marquee onto the wet sidewalk.
  if (coneVal >= 0.05) {
    const coneHalfH = soffitY * 0.5;
    const coneQuadHalfW = streetHalfW + 0.2;
    fx.shape(lightCone, {
      name: 'lightCone',
      dur: PERIOD,
      loop: true,
      pos: [0, coneHalfH],
      size: [coneQuadHalfW, coneHalfH + 0.05],
      color: 'primary',
      color2: 'core',
      color3: 'accent',
      alpha: flat ? 1 : 0.88,
      glow: 0.8,
      close: closeShape,
      p: {
        topRatio: (halfW * 0.92) / coneQuadHalfW,
        spreadRatio: coneSpread / coneQuadHalfW,
        glow: calm ? coneVal * 0.7 : coneVal,
      },
    });
  }

  // 3. Falling rain streaks catching the marquee light (drawn behind the marquee housing so lettering stays crisp).
  // Longest life (1 s) divides the 2 s period evenly.
  if (fx.p.rain >= 0.05) {
    const rainHalfW = halfW + 0.75;
    const topY = h + signHalfH + 0.38;
    const floorY = fx.look.floor?.y ?? 0;
    const slant = 0.14;
    const dir = Math.atan2(-1, slant);
    const themeDensity = coarse ? 0.52 : inked ? 0.78 : 1;
    const rainRate = Math.min(180, (calm ? 22 : 44) * fx.p.rain * n * (halfW / 1.7) * themeDensity);
    const chunkDiv = coarse ? Math.sqrt(fx.look.chunk) : 1;
    const dropW = coarse
      ? [0.036 / chunkDiv, 0.05 / chunkDiv] as const
      : inked ? [0.046, 0.064] as const : [0.045, 0.066] as const;
    const dropAspect = inked && !coarse ? [1.6, 2.3] as const : coarse ? [2.2, 3.3] as const : [4.6, 6.8] as const;

    fx.sprites({
      name: 'rain',
      sprite: 'spark',
      rate: rainRate,
      life: [0.5, 1],
      from: { shape: 'box', w: rainHalfW * 2, h: 0.35, at: [-slant * h * 0.4, topY] },
      dir,
      spread: 0.04,
      speed: calm ? [1.2, 2.2] : [2.0, 3.2],
      drag: 2.4,
      gravity: calm ? 9 : 13,
      size: dropW,
      aspect: dropAspect,
      rot: 'velocity',
      color: ['accent', 'primary', 'core'],
      alpha: flat ? 1 : 0.78,
      alphaOver: fade(0.08, 0.12),
      glow: 0.65,
      close: { size: closeFast },
      each: (p: Particle) => {
        // Clip drops cleanly at the top edge, street floor and marquee width without altering particle motion.
        const topFade = ease.smooth(clamp01((topY + 0.25 - p.y) / 0.55));
        const bottomFade = clamp01((p.y - floorY) / 0.32);
        const sideFade = ease.smooth(clamp01((rainHalfW + 0.35 - Math.abs(p.x)) / 0.55));
        p.alpha *= topFade * bottomFade * sideFade;
      },
    });
  }

  // 4. The cinema marquee sign housing and glowing title board (an object part games can hide over their own facade).
  const signQuadW = halfW / 0.8;
  const signQuadH = signHalfH / 0.62;
  fx.shape(marqueeBoard, {
    name: 'marquee',
    dur: PERIOD,
    loop: true,
    pos: [0, h],
    size: [signQuadW, signQuadH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: 1,
    glow: 0.45,
    close: closeShape,
    p: { letters: fx.p.letters, bevel: 0.13, shimmer: calm ? 0 : 0.35 },
  });

  // 5. Chasing perimeter of marquee bulbs (lamprow) ringing the sign border.
  const bulbsRecoloured = fx.recoloured('bulbs', true);
  const bulbsQuadW = halfW + 0.32;
  const bulbsQuadH = signHalfH + 0.32;
  fx.shape(marqueeBulbs, {
    name: 'bulbs',
    dur: PERIOD,
    loop: true,
    pos: [0, h],
    size: [bulbsQuadW, bulbsQuadH],
    color: bulbsRecoloured ? 'primary' : 'core',
    color2: 'primary',
    color3: 'secondary',
    alpha: 1,
    glow: 0.95,
    close: closeShape,
    p: {
      bulbs: fx.p.bulbs,
      chase: calm ? 1 : fx.p.chase,
      rx: (halfW - 0.1) / bulbsQuadW,
      ry: (signHalfH - 0.08) / bulbsQuadH,
      bloom: calm ? 0.65 : 1,
    },
  });

  // Warm overhead illumination for lighting-capable hosts, paired with the chasing bulbs part.
  fx.light({
    name: 'bulbs',
    dur: PERIOD,
    loop: true,
    pos: [0, h - 0.15],
    color: 'primary',
    radius: halfW + h + 1.5,
    intensity: calm ? 1.2 : (u) => 1.35 + 0.18 * Math.sin(u * Math.PI * 4),
    close: { alpha: closeSoft },
  });

  // 6. Raindrop splashes hopping up off the wet pavement under the marquee. Longest life (0.5 s) divides 2 s.
  if (fx.p.splashes >= 0.05) {
    const splashRate = Math.min(90, (calm ? 10 : 24) * fx.p.splashes * n * (halfW / 1.7));
    const floorY = fx.look.floor?.y ?? 0;
    fx.sprites({
      name: 'splashes',
      sprite: 'mote',
      rate: splashRate,
      life: [0.25, 0.5],
      from: { shape: 'line', from: [-streetHalfW * 0.85, floorY + 0.05], to: [streetHalfW * 0.85, floorY + 0.05] },
      dir: Math.PI * 0.5,
      spread: 1.35,
      speed: calm ? [0.7, 1.3] : [1.0, 2.1],
      drag: 1.4,
      gravity: 9.5,
      size: [0.05, 0.085],
      sizeOver: fade(0.1, 0.55),
      color: ['primary', 'accent', 'secondary'],
      alpha: flat ? 1 : 0.82,
      alphaOver: fade(0.05, 0.45),
      glow: 0.75,
      close: { size: closeFast },
    });
  }

  const rainVol = fx.p.rain > 0 ? Math.min(0.85, 0.25 + 0.3 * fx.p.rain) : 0.18;
  fx.sound('rain', { loop: true, volume: calm ? rainVol * 0.65 : rainVol });
}

export default defineEffect({
  id: 'ambient.movie-theatres',
  title: 'Movie theatre marquee',
  category: 'ambient',
  kind: 'lamprow',
  objects: ['marquee'],
  use: 'A glowing cinema marquee with chasing bulbs, downward light cone and wet street rain; place the origin on the sidewalk beneath the theatre entrance.',
  find: {
    en: [
      'movie theatre', 'movie theater', 'cinema marquee', 'marquee lights', 'chasing bulbs',
      'theater sign', 'neon marquee', 'rainy cinema', 'cinema entrance', 'film premiere',
    ],
    zh: ['电影院', '影院招牌', '霓虹灯牌', '跑马灯', '雨夜影院', '戏院霓虹'],
  },
  events: ['weather.rain'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.6,
  extent: 3.1,
  center: [0, 1.4],
  // At max width (4.8), height (3.6) and cone (1.6), the cone reaches +/-4.0 horizontally and the rain reaches y = 4.55.
  extentMax: 4.5,
  params: {
    width: { default: 3.4, min: 2.2, max: 4.8, about: 'Width of the cinema marquee sign in units.' },
    height: { default: 2.5, min: 1.8, max: 3.6, about: 'Height of the marquee above the wet street, in units.' },
    bulbs: { default: 18, min: 12, max: 30, about: 'Number of chasing bulbs around the marquee border.' },
    chase: { default: 2, min: 1, max: 5, about: 'Number of chasing light cycles around the border per 2-second loop.' },
    letters: { default: 6, min: 3, max: 8, about: 'Number of glowing blocky title glyphs across the marquee board.' },
    cone: { default: 1, min: 0, max: 1.6, about: 'Brightness and spread of the downward marquee light cone; 0 for none.' },
    rain: { default: 1, min: 0, max: 2.2, about: 'Density of rain streaks falling past the marquee; 0 for none.' },
    glints: { default: 6, min: 0, max: 8, about: 'Count of shimmering wet-street reflections and ripples; 0 for none.' },
    splashes: { default: 1, min: 0, max: 2.4, about: 'Rate of raindrop splashes hopping off the wet street; 0 for none.' },
  },
  variants: {
    noir: {
      about: 'Moody silver-blue rain under a slow-chasing marquee for detective and noir street scenes.',
      colors: ['#8fb0d6', '#334155', '#cfe3fa'],
      params: { rain: 1.9, cone: 1.35, chase: 1, splashes: 1.8 },
      glow: 0.85,
    },
    premiere: {
      about: 'Opening-night gold and crimson glamour with fast-chasing bulbs, a wide sign and dry weather.',
      colors: ['#ffcb3c', '#c81d25', '#fff2b2'],
      params: { width: 4.4, bulbs: 27, chase: 4, cone: 1.4, rain: 0, splashes: 0 },
      glow: 1.25,
    },
    grindhouse: {
      about: 'Electric magenta and cyan late-night cinema in heavy neon rain with vivid puddle reflections.',
      colors: ['#ff2d95', '#00e5ff', '#ffe66d'],
      params: { chase: 3, rain: 1.8, glints: 8, splashes: 1.9 },
      glow: 1.3,
    },
    matinee: {
      about: 'A compact cinema marquee with gentle chasing bulbs, light mist and softer street reflections.',
      colors: ['#ff9f43', '#2e86de', '#feca57'],
      params: { width: 2.5, height: 2.0, bulbs: 12, chase: 1, cone: 0.45, rain: 0.4, glints: 3, splashes: 0.4 },
      glow: 0.65,
    },
  },
  build(fx) {
    theatre(fx, false);
  },
  reduced(fx) {
    theatre(fx, true);
  },
});
