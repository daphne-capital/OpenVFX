import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { jetColumnRow, pumpWakeLamp, tubNozzleDeck } from '../../shapes/water-hot-tub-jet-columns.ts';

type Params =
  | 'pumpRampSpeed'
  | 'jetCount'
  | 'sprayHeight'
  | 'columnWidth'
  | 'tubSpan'
  | 'shiverAmp'
  | 'dropCount'
  | 'bubbleCount';

const DURATION = 1.6;
const UP = Math.PI / 2;

/** Shared builder for full and reduced-motion (`calm = true`) builds so they stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const rampSpeed = fx.p.pumpRampSpeed;
  const jets = Math.round(fx.p.jetCount);
  const height = fx.p.sprayHeight;
  const colW = fx.p.columnWidth;
  const span = fx.p.tubSpan;
  const shiver = fx.p.shiverAmp;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Pump lamp glows green (`good`) unrecoloured; when the play or part is recoloured, roles follow cleanly.
  const lampRole: Role = fx.recoloured('pumpLamp', true) ? 'primary' : 'good';
  const lampTrim: Role = fx.recoloured('pumpLamp') ? 'accent' : lampRole;

  // Deck geometry sitting around the water surface origin (0, 0).
  const deckHalfW = 0.62 * span + 0.28;
  const deckHalfH = 0.38 * span + 0.22;
  const deckSpanUv = Math.min(0.66, (0.44 * span) / deckHalfW);

  // Smooth opening and graceful early settle before DURATION so no frame pops at the end.
  const deckOpen = (u: number): number => {
    if (u < 0.08) return 0.72 + 0.28 * ease.outCubic(u / 0.08);
    if (u > 0.76) {
      const s = 1 - ease.in(Math.min(1, (u - 0.76) / 0.16));
      return flat && s < 0.32 ? 0 : s;
    }
    return 1;
  };

  // ---- 1. Tiled hot-tub bench & nozzle manifold (`tubDeck`, ground plane)
  fx.shape(tubNozzleDeck, {
    name: 'tubDeck',
    space: 'ground',
    pos: [0, -0.04],
    dur: DURATION * 0.94,
    size: [deckHalfW, deckHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.22,
    alpha: flat ? 1 : keys([0, 0.3], [0.06, 1], [0.76, 1], [0.92, 0]),
    p: {
      jets,
      span: deckSpanUv,
      rim: Math.max(0.13, pix ? 0.14 : 0.13),
      shiver: (u) => {
        const shiverPeak = Math.min(0.32, 0.22 / Math.max(rampSpeed, 0.55));
        const active = bump(shiverPeak)(Math.min(1, u / 0.76));
        return shiver * (0.25 + 0.75 * active);
      },
      open: deckOpen,
      calm: calm ? 1 : 0,
    },
  });

  // ---- 2. Under-seat green pump indicator lamp (`pumpLamp`)
  const lampPosY = -deckHalfH * 0.44 - 0.06;
  const lampSize = 0.22 + 0.04 * span;
  const lampScale = (u: number): number => {
    if (u < 0.06) return 0.35 + 0.65 * ease.outBack(u / 0.06);
    if (u > 0.76) {
      const s = 1 - ease.in(Math.min(1, (u - 0.76) / 0.15));
      return flat && s < 0.34 ? 0 : s;
    }
    return 1;
  };

  fx.shape(pumpWakeLamp, {
    name: 'pumpLamp',
    pos: [0, lampPosY],
    dur: DURATION * 0.94,
    size: (u) => lampSize * lampScale(u),
    color: lampRole,
    color2: lampTrim,
    color3: 'core',
    glow: 0.95,
    alpha: flat ? 1 : keys([0, 0.5], [0.05, 1], [0.76, 1], [0.92, 0]),
    p: {
      radius: 0.46,
      lit: keys([0, 0.6], [0.1, 1], [0.74, 0.85], [0.9, 0]),
      pulse: (u) => (calm ? 0.6 : 0.5 + 0.5 * Math.sin(u * Math.PI * 6 * rampSpeed) ** 2),
    },
  });

  // Small wake pulse ring radiating from the green lamp as the pump clicks on.
  if (flat) {
    fx.shape(solidRing, {
      name: 'pumpLamp',
      pos: [0, lampPosY],
      at: 0.02,
      dur: Math.max(0.28, 0.44 / Math.sqrt(rampSpeed)),
      size: lampSize * 1.85,
      color: lampTrim,
      color2: lampRole,
      color3: 'secondary',
      glow: 0,
      p: {
        radius: ramp(0.25, 0.9, ease.outCubic),
        width: keys([0, 0.16 * chunk], [0.7, 0.08 * chunk], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'pumpLamp',
      pos: [0, lampPosY],
      at: 0.02,
      dur: Math.max(0.28, 0.46 / Math.sqrt(rampSpeed)),
      size: lampSize * 2.1,
      color: lampTrim,
      color2: lampRole,
      color3: 'secondary',
      glow: 0.9,
      alpha: keys([0, 0], [0.18, 0.9], [0.85, 0.2], [1, 0]),
      p: {
        radius: ramp(0.24, 0.88, ease.outCubic),
        width: ramp(0.14, 0.03, ease.out),
        bloom: 0.9,
      },
    });
  }

  fx.light({
    name: 'pumpLamp',
    pos: [0, lampPosY],
    dur: DURATION * 0.92,
    color: lampRole,
    intensity: keys([0, 0.2], [0.12, 0.95], [0.74, 0.7], [1, 0]),
    radius: 1.8 + 0.5 * span,
  });

  // ---- 3. Shivering nozzle surface ripples (`nozzleRipples`, ground plane)
  const rippleStart = 0.06 / Math.max(rampSpeed, 0.6);
  const rippleDur = Math.min(0.66, 0.56 / Math.sqrt(rampSpeed));
  const rippleSize = (0.34 + 0.16 * shiver) * Math.min(1.25, 0.72 + 0.2 * span);
  const nozzleSpanHalf = 0.44 * span;

  for (let side = -1; side <= 1; side += 2) {
    const rx = side * nozzleSpanHalf * 0.52;
    const atT = rippleStart + (side > 0 ? 0.06 : 0);
    if (flat) {
      fx.shape(solidRing, {
        name: 'nozzleRipples',
        space: 'ground',
        pos: [rx, 0.0],
        at: atT,
        dur: rippleDur,
        size: rippleSize,
        color: 'accent',
        color2: 'secondary',
        color3: 'primary',
        glow: 0,
        p: {
          radius: ramp(0.24, 0.92, ease.outCubic),
          width: keys([0, 0.15 * chunk], [0.72, 0.08 * chunk], [1, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'nozzleRipples',
        space: 'ground',
        pos: [rx, 0.0],
        at: atT,
        dur: rippleDur,
        size: rippleSize * 1.15,
        color: 'accent',
        color2: 'secondary',
        color3: 'primary',
        glow: 0.8,
        alpha: keys([0, 0], [0.22, 0.82], [0.85, 0.18], [1, 0]),
        p: {
          radius: ramp(0.22, 0.88, ease.outCubic),
          width: ramp(0.14, 0.03, ease.out),
          bloom: 0.75 * shiver,
        },
      });
    }
  }

  // Wide unifying surface ripple crest when the columns lift out of the tub.
  const liftAt = Math.min(0.42, 0.26 / Math.max(rampSpeed, 0.55));
  if (flat) {
    fx.shape(solidRing, {
      name: 'nozzleRipples',
      space: 'ground',
      pos: [0, 0.0],
      at: liftAt,
      dur: 0.56,
      size: [deckHalfW * 0.96, deckHalfH * 0.92],
      color: 'accent',
      color2: 'secondary',
      color3: 'primary',
      glow: 0,
      p: {
        radius: ramp(0.28, 0.92, ease.outCubic),
        width: keys([0, 0.14 * chunk], [0.7, 0.07 * chunk], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'nozzleRipples',
      space: 'ground',
      pos: [0, 0.0],
      at: liftAt,
      dur: 0.6,
      size: [deckHalfW * 1.02, deckHalfH * 0.98],
      color: 'accent',
      color2: 'secondary',
      color3: 'primary',
      glow: 0.85,
      alpha: keys([0, 0], [0.2, 0.85], [0.85, 0.18], [1, 0]),
      p: {
        radius: ramp(0.28, 0.88, ease.outCubic),
        width: ramp(0.13, 0.03, ease.out),
        bloom: 0.85,
      },
    });
  }

  // ---- 4. Rising aerated water jet columns (`jetColumns`)
  const colQuadHalfW = Math.max(0.75, 0.54 * span + 0.28);
  const colQuadHalfH = Math.max(0.74, 0.64 * height + 0.26);
  const colQuadCenterY = 0.52 * height + 0.04;
  const colSpanUv = Math.min(0.74, (0.44 * span) / colQuadHalfW);
  const colThickUv = Math.min(0.14, ((0.078 * colW) / colQuadHalfW) * (flat ? 1.12 : 1));

  fx.shape(jetColumnRow, {
    name: 'jetColumns',
    pos: [0, colQuadCenterY],
    dur: DURATION * 0.92,
    size: [colQuadHalfW, colQuadHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.92,
    alpha: flat ? 1 : keys([0, 0.4], [0.08, 1], [0.76, 1], [0.88, 0]),
    p: {
      jets,
      span: colSpanUv,
      colWidth: colThickUv,
      ramp: rampSpeed,
      shiver,
      calm: calm ? 1 : 0,
    },
  });

  // ---- 5. Falling glistening spray droplets (`sprayDrops`, emitted directly from each jet column tip)
  const dropStart = Math.min(0.44, 0.28 / Math.max(rampSpeed, 0.65));
  const dropSizeOver = pix ? keys([0, 0.5], [0.15, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.35], [0.15, 1], [0.78, 0.75], [1, 0]);
  const dropAlphaOver = pix ? undefined : fade(0.08, 0.25);

  if (fx.p.dropCount > 0) {
    const totalDrops = Math.max(jets, Math.round(fx.p.dropCount * k));
    for (let j = 0; j < jets; j++) {
      const frac = jets > 1 ? (j / (jets - 1) - 0.5) * 2 : 0;
      const jx = frac * nozzleSpanHalf;
      const jHeight = height * (0.86 - 0.1 * frac * frac);
      const jCount = Math.floor(totalDrops / jets) + (j < totalDrops % jets ? 1 : 0);
      const jDelay = calm ? 0 : Math.abs(frac) * (0.14 / Math.max(rampSpeed, 0.65));
      fx.sprites({
        name: 'sprayDrops',
        at: dropStart + jDelay,
        sprite: 'drop',
        count: jCount,
        emit: 0.34,
        life: [0.3, 0.5],
        from: { shape: 'disc', r: 0.08 * colW, at: [jx, jHeight] },
        dir: UP,
        spread: 0.95,
        speed: calm ? [0.55, 0.95] : [1.15, 2.05],
        gravity: 6.4,
        drag: 0.28,
        size: [0.055, 0.088],
        aspect: [1.3, 2.1],
        rot: 'velocity',
        sizeOver: dropSizeOver,
        alphaOver: dropAlphaOver,
        color: ['core', 'primary', 'secondary'],
        glow: 0.92,
      });
    }
  }

  // ---- 6. Buoyant spa bubbles & warm mist motes (`bubbles`, real negative gravity)
  const bubbleSizeOver = pix ? keys([0, 0.45], [0.16, 1], [0.74, 0.85], [1, 0]) : keys([0, 0.3], [0.18, 1], [0.78, 0.75], [1, 0]);
  const bubbleAlphaOver = pix ? undefined : fade(0.1, 0.3);

  if (fx.p.bubbleCount > 0) {
    fx.sprites({
      name: 'bubbles',
      at: dropStart * 0.55,
      sprite: 'mote',
      count: Math.round(fx.p.bubbleCount * k),
      emit: 0.48,
      life: [0.34, 0.58],
      from: {
        shape: 'box',
        w: span * 0.92,
        h: 0.22,
        at: [0, 0.08],
      },
      dir: UP,
      spread: 0.55,
      speed: calm ? [0.22, 0.42] : [0.45, 0.88],
      gravity: calm ? -0.55 : -1.25,
      drag: 0.5,
      size: [0.055, 0.1],
      sizeOver: bubbleSizeOver,
      alphaOver: bubbleAlphaOver,
      wobble: calm ? undefined : { amp: 0.08, freq: 2.2 },
      color: ['core', 'accent', 'primary'],
      glow: 0.92,
    });
  }

  // ---- Feel & timed sounds: soft pump click, low wake hum, rising water rush and light bubble pop.
  fx.feel({ at: 0.04, zoom: 0.015 });
  fx.feel({ at: liftAt, shake: 0.08 });

  fx.sound('pop', { at: 0.02, volume: 0.45, pitch: 1.25 });
  fx.sound('charge', { at: 0.04, volume: 0.42, pitch: 0.72 * (0.85 + 0.15 * rampSpeed) });
  fx.sound('rise', { at: liftAt, volume: 0.62, pitch: 0.96 });
  fx.sound('sparkle', { at: dropStart + 0.12, volume: 0.38, pitch: 1.12 });
}

export default defineEffect({
  id: 'water.hot-tub-jet-columns',
  title: 'Hot Tub Jet Columns',
  category: 'water',
  kind: 'liquid',
  objects: ['tubDeck', 'pumpLamp'],
  source: 'hot-tub-jet-columns/tub-pump-wake-hum',
  use: 'A hot-tub pump under the seat lights a small green lamp with a low hum, shivering the water in each nozzle before thin columns of water lift cleanly out.',
  find: {
    en: [
      'hot tub',
      'spa jets',
      'water jet columns',
      'pump startup',
      'jacuzzi jets',
      'fountain nozzles',
      'bubbling spa',
      'water columns',
      'nozzle wake',
    ],
    zh: ['按摩浴缸', '喷泉水柱', '温泉喷口', '水泵启动', '气泡水柱', '水疗喷头'],
  },
  events: ['water.splash', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 1.75,
  center: [0, 0.52],
  extentMax: 2.65,
  elemental: true,
  params: {
    pumpRampSpeed: {
      default: 1,
      min: 0.65,
      max: 1.8,
      about: 'How quickly the pump spins up from lamp ignition and nozzle shiver to full jet lift.',
    },
    jetCount: {
      default: 4,
      min: 2,
      max: 6,
      about: 'Number of jet nozzles along the hot-tub bench; rounded to a whole number.',
    },
    sprayHeight: {
      default: 1.35,
      min: 0.7,
      max: 2.1,
      about: 'Peak height of the rising water jet columns above the nozzles in units.',
    },
    columnWidth: {
      default: 1,
      min: 0.55,
      max: 1.75,
      about: 'Thickness of each rising water column, from slender needles to broad foaming plumes.',
    },
    tubSpan: {
      default: 1.45,
      min: 0.9,
      max: 2.15,
      about: 'Width of the tiled hot-tub nozzle bench in units, spacing the jets across the deck.',
    },
    shiverAmp: {
      default: 1,
      min: 0.25,
      max: 1.85,
      about: 'Intensity of the nozzle water shiver and surface ripples as the pump wakes.',
    },
    dropCount: {
      default: 26,
      min: 0,
      max: 64,
      about: 'Glistening water droplets arcing out of the rising column tips; 0 for none.',
    },
    bubbleCount: {
      default: 18,
      min: 0,
      max: 48,
      about: 'Buoyant aerated spa bubbles rising from the waking nozzles; 0 for none.',
    },
  },
  variants: {
    thermalSpring: {
      about: 'Steaming mineral hot spring in bright turquoise and seafoam with six tall frothy jet columns.',
      colors: ['#36e2d4', '#0b5c6e', '#a8ff8c'],
      params: { jetCount: 6, sprayHeight: 1.85, columnWidth: 1.3, bubbleCount: 40, tubSpan: 1.85 },
    },
    amberSpa: {
      about: 'Evening cedar hot tub lit by amber lamps with slow, thick columns and warm golden spray.',
      colors: ['#ffaa3b', '#7a2e0e', '#ffe47a'],
      speed: 0.8,
      params: { pumpRampSpeed: 0.7, jetCount: 3, columnWidth: 1.5, sprayHeight: 1.15, dropCount: 36 },
    },
    needleJets: {
      about: 'High-pressure cold plunge needles snapping up fast in icy blue with crisp spray and no bubbles.',
      colors: ['#4dc4ff', '#10347a', '#d4f6ff'],
      params: { pumpRampSpeed: 1.65, jetCount: 5, columnWidth: 0.62, sprayHeight: 1.95, dropCount: 48, bubbleCount: 0 },
      parts: { bubbles: { off: true } },
    },
    quietWake: {
      about: 'Gentle two-jet pump wake with low bubbling columns, calm shimmer and no arcing spray drops.',
      colors: ['#56d6b5', '#1d4f59', '#9ef0ff'],
      params: { jetCount: 2, sprayHeight: 0.85, shiverAmp: 0.5, dropCount: 0, bubbleCount: 24 },
      parts: { sprayDrops: { off: true } },
    },
    chainJets: {
      about: 'Six bare water jets erupting outward in a staggered chain reaction from rippling water with arcing spray.',
      colors: ['#2bb8ff', '#0b478a', '#8af2ff'],
      speed: 1.15,
      params: {
        pumpRampSpeed: 0.65,
        jetCount: 6,
        sprayHeight: 1.95,
        columnWidth: 1.0,
        tubSpan: 2.1,
        shiverAmp: 0.9,
        dropCount: 64,
        bubbleCount: 24,
      },
      parts: { tubDeck: { off: true }, pumpLamp: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
