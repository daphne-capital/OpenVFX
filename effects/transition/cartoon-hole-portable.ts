import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  portableHoleCover,
  portableHoleCurl,
  portableHoleRim,
  portableHoleShadow,
} from '../../shapes/transition-cartoon-hole-portable.ts';

type Param = 'liftAngle' | 'curlRadius' | 'edgeShadow' | 'hold' | 'closing' | 'wobble' | 'rim' | 'tint';

const EXTENT = 4;
const UNITS = EXTENT * 1.08;
// Keep at least a sixth of the duration for each move so stepped themes show several clean drawings.
const MOVE = 0.16;
const START_PAD = 0.015;
const END_CLEAN = 0.985;
const DEG = Math.PI / 180;

function transition(fx: Fx<Param>, calm: boolean): void {
  const { hold, closing, curlRadius, edgeShadow, wobble, tint } = fx.p;
  const angle = fx.p.liftAngle * DEG;
  const a = Math.max(MOVE, (1 - hold) * closing);
  const b = Math.max(a, 1 - Math.max(MOVE, (1 - hold) * (1 - closing)));
  const px = fx.look.theme.pixel;
  const holeWhole = fx.recoloured('hole') ? 1 : 0;

  const swallow = (u: number): number => {
    if (u <= START_PAD) return 0;
    if (u >= a) return 1;
    const x = (u - START_PAD) / Math.max(a - START_PAD, 0.01);
    return x < 0.5 ? 0.5 * (2 * x) ** 1.7 : 1 - 0.5 * (2 * (1 - x)) ** 1.9;
  };

  const peelOff = (u: number): number => {
    if (u <= b) return 0;
    if (u >= END_CLEAN) return 1;
    const x = (u - b) / Math.max(END_CLEAN - b, 0.01);
    return x < 0.5 ? 0.5 * (2 * x) ** 1.35 : 1 - 0.5 * (2 * (1 - x)) ** 1.5;
  };

  if (calm) {
    // Reduced motion: a calm fade of the portable-hole cover with the same timing and no sweeping edge.
    const fadeAlpha = (u: number): number => (u < a ? swallow(u) : u > b ? 1 - peelOff(u) : 1);
    fx.post(portableHoleCover, {
      name: 'hole',
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: fadeAlpha,
      p: { expand: 1, peel: 0, angle, curl: curlRadius, wobble: 0, tint, px, whole: holeWhole, calm: 1 },
    });
  } else {
    fx.post(portableHoleCover, {
      name: 'hole',
      anchored: true,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      p: { expand: swallow, peel: peelOff, angle, curl: curlRadius, wobble, tint, px, whole: holeWhole, calm: 0 },
    });

    if (edgeShadow > 0) {
      fx.post(portableHoleShadow, {
        name: 'shadow',
        anchored: true,
        color: 'secondary',
        color2: 'primary',
        p: {
          expand: swallow,
          peel: peelOff,
          angle,
          curl: curlRadius,
          wobble,
          strength: edgeShadow,
          px,
          whole: fx.recoloured('shadow') ? 1 : 0,
        },
      });
    }

    fx.post(portableHoleRim, {
      name: 'rim',
      anchored: true,
      color: 'accent',
      color2: 'primary',
      color3: 'secondary',
      p: {
        expand: swallow,
        peel: peelOff,
        angle,
        curl: curlRadius,
        wobble,
        rim: fx.p.rim * fx.look.chunk * Math.sqrt(fx.intensity),
        units: UNITS,
        px,
      },
    });

    fx.post(portableHoleCurl, {
      name: 'curl',
      anchored: true,
      color: 'accent',
      color2: 'secondary',
      color3: 'primary',
      p: { expand: swallow, peel: peelOff, angle, curl: curlRadius, wobble, px },
    });

    fx.feel({ at: fx.duration * a * 0.85, zoom: 0.025, shake: 0.12 });
  }

  fx.signal('covered', fx.duration * ((a + b) / 2));
  fx.sound('pop', { at: 0.02, pitch: 0.85, volume: 0.75 });
  fx.sound('whoosh', { at: fx.duration * 0.1, pitch: 0.9, volume: 0.65 });
  fx.sound('sweep', { at: fx.duration * b, pitch: 1.25, volume: 0.85 });
}

export default defineEffect({
  id: 'transition.cartoon-hole-portable',
  title: 'Cartoon Portable Hole',
  category: 'transition',
  kind: 'transition',
  objects: [],
  use: 'Change scenes with a playful cartoon gag: a round black decal hole expands to swallow the screen, signals "covered" for the scene swap, then peels away from a corner like a sticker.',
  find: {
    en: ['portable hole', 'cartoon transition', 'decal peel', 'sticker wipe', 'page curl', 'corner lift', 'gag transition', 'screen transition'],
    zh: ['便携洞', '卡通转场', '贴纸撕开', '折角翻页', '黑洞转场', '场景切换'],
  },
  events: ['scene.change', 'level.complete', 'level.start', 'teleport.out'],
  timing: 'transition',
  duration: 1.2,
  extent: EXTENT,
  params: {
    liftAngle: {
      default: 35, min: -135, max: 135,
      about: 'Direction in degrees the corner peel lifts from: 35 peels from the upper-right corner, -135 from the lower-left, 90 straight down from the top.',
    },
    curlRadius: {
      default: 0.19, min: 0.08, max: 0.42,
      about: 'Thickness of the rolled sticker curl sweeping across the screen as a share of half the screen height: 0.08 is a tight paper edge, 0.42 a chunky comic roll.',
    },
    edgeShadow: {
      default: 0.65, min: 0, max: 1,
      about: 'Strength and reach of the cast shadow beneath the lifted decal rim and peeling roll: 0 for none, 1 for a bold cartoon drop shadow.',
    },
    hold: {
      default: 0.16, min: 0.05, max: 0.55,
      about: 'Share of the duration the portable hole completely covers the screen around the covered signal.',
    },
    closing: {
      default: 0.38, min: 0.22, max: 0.78,
      about: 'Share of the moving time spent expanding to swallow the screen versus peeling away: low snaps open fast and peels slowly, high swells slowly and rips away fast.',
    },
    wobble: {
      default: 0.045, min: 0, max: 0.12,
      about: 'Cartoon jelly wobble around the expanding portable hole rim: 0 is a clean crisp circle, 0.12 a bouncy hand-drawn blob.',
    },
    rim: {
      default: 0.028, min: 0.012, max: 0.075,
      about: 'Thickness of the cartoon border outlining the expanding portable hole and peel seam.',
    },
    tint: {
      default: 0.25, min: 0, max: 1,
      about: 'How strongly the portable hole interior picks up the theme\'s secondary colour when unrecoloured: 0 is pure dark ink, 1 a richly tinted abyss.',
    },
  },
  variants: {
    sticker: {
      about: 'A chunky comic sticker decal peeling from the lower left with a thick coral rim, wide roll and deep cast shadow.',
      colors: ['#1a1726', '#4a3d6b', '#ff6b57'],
      params: { liftAngle: -135, curlRadius: 0.36, rim: 0.06, wobble: 0.08, edgeShadow: 0.9 },
    },
    snappy: {
      about: 'A brisk slapstick transition at nearly twice the speed, snapping open fast and ripping straight across from the right.',
      speed: 1.75,
      params: { hold: 0.1, closing: 0.3, liftAngle: 0, curlRadius: 0.16, wobble: 0.09 },
    },
    inkwell: {
      about: 'A classic pure-ink silent-cartoon hole: untinted jet black abyss with a fine hairline rim and no cast shadow.',
      params: { tint: 0, rim: 0.015, edgeShadow: 0, wobble: 0.02, curlRadius: 0.14 },
    },
    portal: {
      about: 'A glowing magic portable hole: deep indigo void with violet depth rings and an electric cyan curl that lingers longer while covered.',
      colors: ['#16103a', '#6b2cff', '#2ef2ff'],
      speed: 0.85,
      params: { hold: 0.38, curlRadius: 0.3, liftAngle: 120 },
    },
    bubblegum: {
      about: 'A playful pastel gag hole: berry-plum abyss with a chunky pink-and-lemon sticker peel tumbling down from the top.',
      colors: ['#541848', '#d93b8a', '#ffe066'],
      params: { liftAngle: 90, curlRadius: 0.34, wobble: 0.1, rim: 0.055 },
    },
    flatPeel: {
      about: 'A sleek minimal peel wipe with a tight curl, no wobble, and the rim hidden for a clean graphic cut.',
      params: { wobble: 0, curlRadius: 0.1, closing: 0.65, edgeShadow: 0.4 },
      parts: { rim: { off: true } },
    },
    redFilm: {
      about: 'A thin red film covers the screen, then peels away from the upper right with a glossy curled edge.',
      colors: ['#e51023', '#a8081c', '#ffd1c9'],
      speed: 0.85,
      params: { hold: 0.07, closing: 0.22, liftAngle: 38, curlRadius: 0.16, wobble: 0, edgeShadow: 0.32, tint: 0 },
      parts: { hole: { colors: ['#e51023', '#e51023', '#e51023'] }, rim: { off: true } },
    },
  },
  source: 'cartoon-hole-portable/portable-hole-corner-lift',
  build(fx) {
    transition(fx, false);
  },
  reduced(fx) {
    transition(fx, true);
  },
});
