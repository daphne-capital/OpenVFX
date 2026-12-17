import { defineEffect, ease, fade, fall } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { forearmBase, granitePlate, lockSeam } from '../../shapes/earth-granite-plate-crawl.ts';

type Params =
  | 'plateCount'
  | 'slideSpeed'
  | 'edgeGlint'
  | 'plateSize'
  | 'spanLength'
  | 'archTilt'
  | 'bevelDepth'
  | 'grit';

// Total duration in seconds. All visual layers finish retracting cleanly by CLOSE_END.
const DURATION = 1.65;
const CLOSE_START = 1.22;
const CLOSE_END = 1.46;

/** Clamped 0..1 linear progress between `a` and `b`. */
function span01(t: number, a: number, b: number): number {
  if (b <= a) return t >= b ? 1 : 0;
  return Math.max(0, Math.min(1, (t - a) / (b - a)));
}

/** Smooth closing curve (1 until `start`, eased down to 0 by `end`). */
function closeBetween(t: number, start: number, end: number): number {
  if (t <= start) return 1;
  return 1 - ease.inCubic(span01(t, start, end));
}

function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const count = Math.max(2, Math.min(5, Math.round(fx.p.plateCount)));
  const speed = fx.p.slideSpeed;
  const glint = fx.p.edgeGlint;
  const pSize = fx.p.plateSize;
  const spanL = fx.p.spanLength;
  const tilt = fx.p.archTilt;
  const bevel = fx.p.bevelDepth;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Forearm axis vectors (forward along forearm, upward normal across forearm).
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const nx = -sinT;
  const ny = cosT;
  const toWorld = (along: number, across: number): [number, number] => [
    along * cosT + across * nx,
    along * sinT + across * ny,
  ];

  // Linear dimensions per parameter so maxing all parameters simultaneously stays strictly inside extentMax.
  const rowSpan = spanL * 0.78;
  const plateHalfW = 0.4 + 0.16 * pSize;
  const plateHalfH = 0.4 + 0.16 * pSize;
  const bedHalfW = spanL * 0.58;
  const bedHalfH = 0.46 + 0.16 * pSize + 0.06 * bevel;

  // Sequential emergence & slide-in timing governed by slideSpeed so each plate crawls out and locks in turn.
  const speedPow = Math.pow(speed, 0.65);
  const totalStagger = Math.min(0.76, (count - 1) * (0.24 / speedPow));
  const slideDur = Math.min(0.34, 0.28 / speedPow);
  const startOf = (i: number): number => 0.04 + (count > 1 ? (i / (count - 1)) * totalStagger : 0);
  const lockOf = (i: number): number => startOf(i) + slideDur;
  const firstLock = lockOf(0);
  const lastLock = lockOf(count - 1);

  // Subtle curved forearm contour height for plate slot `i`.
  const slotAlong = (i: number): number => (count > 1 ? (i / (count - 1) - 0.5) * rowSpan : 0);
  const slotAcross = (i: number): number => {
    const f = count > 1 ? i / (count - 1) : 0.5;
    return Math.cos((f - 0.5) * Math.PI) * 0.16;
  };

  // 1. Forearm emergence bed — reveals the under-skin seam as plates push out and crawl along the forearm.
  const bedClose = (t: number): number => closeBetween(t, CLOSE_START, CLOSE_END);
  fx.shape(forearmBase, {
    name: 'underBed',
    at: 0,
    dur: CLOSE_END,
    pos: [0, 0],
    rot: tilt,
    size: [
      (u) => {
        const t = u * CLOSE_END;
        const open = 0.25 + 0.75 * ease.outCubic(span01(t, 0, 0.14));
        return bedHalfW * open * bedClose(t);
      },
      (u) => {
        const t = u * CLOSE_END;
        const open = 0.25 + 0.75 * ease.outCubic(span01(t, 0, 0.14));
        return bedHalfH * open * bedClose(t);
      },
    ],
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    alpha: flat
      ? 1
      : (u) => {
          const t = u * CLOSE_END;
          return ease.out(span01(t, 0, 0.1)) * bedClose(t);
        },
    glow: soft ? 0.55 : 0.15,
    p: {
      progress: (u) => {
        const t = u * CLOSE_END;
        return 0.18 + 0.82 * ease.inOut(span01(t, 0.04, Math.max(0.24, lastLock)));
      },
      glint,
    },
  });

  // 2. Interlocking chiseled granite plates — each pushes out from beneath the skin, grinds forward into its slot,
  // catches the warm lamp sheen across its bevels, locks against its neighbour, and retreats cleanly in reverse order.
  for (let i = 0; i < count; i++) {
    const tStart = startOf(i);
    const tLock = lockOf(i);
    // Slight reverse-order retreat stagger during close so the last plate slips back first.
    const revFrac = count > 1 ? (count - 1 - i) / (count - 1) : 0;
    const pCloseStart = CLOSE_START + revFrac * 0.05;
    const pCloseEnd = CLOSE_END - (1 - revFrac) * 0.03;
    const pDur = Math.max(0.24, pCloseEnd - tStart);

    const endAlong = slotAlong(i);
    const endAcross = slotAcross(i);
    const startAlong = calm ? endAlong : endAlong - 0.52;
    const startAcross = calm ? endAcross - 0.1 : endAcross - 0.42;
    const plateTilt = tilt + (count > 1 ? (0.5 - i / (count - 1)) * 0.14 : 0);

    fx.shape(granitePlate, {
      name: 'plates',
      at: tStart,
      dur: pDur,
      pos: (u) => {
        const t = tStart + u * pDur;
        const slide = ease.outCubic(span01(t, tStart, tLock));
        const settle = calm ? 0 : Math.sin(span01(t, tLock, tLock + 0.14) * Math.PI) * 0.04;
        const along = startAlong + (endAlong - startAlong) * slide + settle;
        const across = startAcross + (endAcross - startAcross) * slide;
        return toWorld(along, across);
      },
      rot: (u) => {
        const t = tStart + u * pDur;
        const slide = ease.outCubic(span01(t, tStart, tLock));
        return plateTilt + (calm ? 0 : (1 - slide) * -0.26);
      },
      size: [
        (u) => {
          const t = tStart + u * pDur;
          const grow = 0.28 + 0.72 * ease.outCubic(span01(t, tStart, tStart + slideDur * 0.65));
          return plateHalfW * grow * closeBetween(t, pCloseStart, pCloseEnd);
        },
        (u) => {
          const t = tStart + u * pDur;
          const grow = 0.28 + 0.72 * ease.outCubic(span01(t, tStart, tStart + slideDur * 0.65));
          return plateHalfH * grow * closeBetween(t, pCloseStart, pCloseEnd);
        },
      ],
      color: 'primary',
      color2: 'secondary',
      color3: 'core',
      alpha: flat
        ? 1
        : (u) => {
            const t = tStart + u * pDur;
            return ease.out(span01(t, tStart, tStart + 0.08)) * closeBetween(t, pCloseStart, pCloseEnd);
          },
      glow: soft ? 0.55 : 0.12,
      p: {
        emerge: (u) => {
          const t = tStart + u * pDur;
          return 0.22 + 0.78 * ease.outCubic(span01(t, tStart, tLock));
        },
        bevel,
        glint,
        glintPos: (u) => {
          if (calm) return 0.5;
          const t = tStart + u * pDur;
          return ease.inOut(span01(t, tStart + slideDur * 0.4, Math.min(CLOSE_START, tLock + 0.42)));
        },
        lock: (u) => {
          const t = tStart + u * pDur;
          if (t < tLock) return 0;
          return 1 - ease.outCubic(span01(t, tLock, tLock + 0.24));
        },
      },
    });
  }

  // 3. Glowing interlocking lock seams — snap flush between each adjacent pair of plates as the new plate locks home.
  const seamHalfW = 0.19 + 0.1 * bevel;
  const seamHalfH = 0.34 + 0.13 * pSize;
  for (let i = 1; i < count; i++) {
    const tSeam = Math.min(CLOSE_START - 0.14, lockOf(i) - 0.03);
    const sDur = Math.max(0.2, CLOSE_END - tSeam);
    const midAlong = (slotAlong(i - 1) + slotAlong(i)) * 0.5;
    const midAcross = (slotAcross(i - 1) + slotAcross(i)) * 0.5;
    const seamPos = toWorld(midAlong, midAcross);

    fx.shape(lockSeam, {
      name: 'seams',
      at: tSeam,
      dur: sDur,
      pos: seamPos,
      rot: tilt,
      size: [
        (u) => {
          const t = tSeam + u * sDur;
          const pop = ease.outBack(span01(t, tSeam, tSeam + 0.12));
          return seamHalfW * pop * closeBetween(t, CLOSE_START, CLOSE_END);
        },
        (u) => {
          const t = tSeam + u * sDur;
          const pop = ease.outBack(span01(t, tSeam, tSeam + 0.12));
          return seamHalfH * pop * closeBetween(t, CLOSE_START, CLOSE_END);
        },
      ],
      color: 'accent',
      color2: 'secondary',
      color3: 'core',
      alpha: flat
        ? 1
        : (u) => {
            const t = tSeam + u * sDur;
            return ease.out(span01(t, tSeam, tSeam + 0.07)) * closeBetween(t, CLOSE_START, CLOSE_END);
          },
      glow: soft ? 0.95 : 0.28,
      p: {
        lock: (u) => {
          const t = tSeam + u * sDur;
          return ease.outCubic(span01(t, tSeam, tSeam + 0.14)) * closeBetween(t, CLOSE_START, CLOSE_END);
        },
        width: bevel,
        glint,
      },
    });
  }

  // 4. Warm feldspar edge-glint sparks popping off the chiseled bevels across the entire plate-lock sequence.
  const glintStart = Math.max(0.08, firstLock - 0.06);
  const glintDur = Math.max(0.24, Math.min(lastLock + 0.06, CLOSE_START - 0.24) - glintStart);
  const glintCount = Math.max(8, Math.round((10 + 10 * glint) * fx.intensity));
  fx.sprites({
    name: 'glints',
    at: glintStart,
    dur: glintDur,
    sprite: 'spark',
    count: glintCount,
    from: { shape: 'line', from: toWorld(-rowSpan * 0.48, 0.16), to: toWorld(rowSpan * 0.48, 0.16) },
    speed: calm ? [0.16, 0.36] : [0.6, 1.45],
    drag: 3.4,
    gravity: -0.35,
    life: [0.18, 0.3],
    size: [0.06 * (0.7 + 0.3 * glint), 0.105 * (0.7 + 0.3 * glint)],
    aspect: [1.8, 3.2],
    sizeOver: fall(0.3),
    alphaOver: pix ? 1 : fade(0.12, 0.35),
    color: ['accent', 'core', 'primary'],
    glow: soft ? 1 : 0.3,
  });

  // 5. Granite grit and mineral dust shaken loose from the grinding seams, falling under real gravity.
  if (fx.p.grit > 0) {
    const gritCount = Math.max(4, Math.round(fx.p.grit * fx.intensity));
    const gritDur = Math.max(0.26, Math.min(lastLock + 0.04, CLOSE_START - 0.28) - 0.08);
    fx.sprites({
      name: 'grit',
      at: 0.08,
      dur: gritDur,
      sprite: 'mote',
      count: gritCount,
      from: { shape: 'line', from: toWorld(-rowSpan * 0.5, -0.18), to: toWorld(rowSpan * 0.5, -0.18) },
      speed: calm ? [0.14, 0.34] : [0.38, 1.05],
      drag: 1.2,
      gravity: 2.4,
      life: [0.22, 0.34],
      size: [0.055, 0.105],
      sizeOver: fall(0.28),
      alphaOver: pix ? 1 : fade(0.1, 0.32),
      color: ['secondary', 'primary', 'accent'],
      glow: soft ? 0.55 : 0.12,
    });
  }

  // 6. Warm reflected lamp light pulsing softly as each granite plate catches the light and locks tight.
  fx.light({
    name: 'light',
    at: 0.04,
    dur: CLOSE_END - 0.04,
    pos: [0, 0.1],
    color: 'accent',
    radius: 2.1 + 0.7 * glint,
    intensity: (u) => {
      const t = 0.04 + u * (CLOSE_END - 0.04);
      const climb = ease.inOut(span01(t, 0.04, Math.max(0.25, lastLock)));
      return (0.35 + climb * (0.9 + 0.65 * glint)) * k * closeBetween(t, CLOSE_START, CLOSE_END);
    },
  });

  // 7. Timed dull stone grinding, lock-in clicks, and subtle mechanical feel on final lock.
  for (let i = 0; i < count; i++) {
    fx.sound('whoosh', { at: startOf(i), pitch: 0.56 + i * 0.05, volume: 0.42 });
    fx.sound('hit', { at: lockOf(i), pitch: 0.72 + i * 0.07, volume: 0.5 });
  }
  fx.sound('sparkle', { at: Math.min(CLOSE_START - 0.06, lastLock), pitch: 1.04, volume: 0.52 });
  if (!calm) {
    fx.feel({ at: Math.min(CLOSE_START - 0.06, lastLock), shake: 0.09 * k, zoom: 0.022 });
  }
}

export default defineEffect({
  id: 'earth.granite-plate-crawl',
  title: 'Granite Plate Crawl',
  category: 'earth',
  kind: 'debris',
  objects: ['underBed'],
  source: 'granite-plate-crawl/granite-plate-first-slide',
  use: 'Play along a character forearm, shield arm or stone construct when interlocking granite armour plates push out, slide into place and lock with a warm edge glint.',
  find: {
    en: [
      'granite plate',
      'stone armour',
      'rock plates',
      'forearm armour',
      'earth shield',
      'plate crawl',
      'stone lock',
      'petrify plates',
      'beveled rock',
    ],
    zh: ['花岗岩护甲', '石板滑动', '岩板扣合', '护臂石化', '大地护盾', '岩石装甲'],
  },
  events: ['hit.blocked'],
  timing: 'once',
  duration: DURATION,
  elemental: true,
  extent: 2.25,
  center: [0, 0],
  extentMax: 3.15,
  params: {
    plateCount: {
      default: 4,
      min: 2,
      max: 5,
      about: 'Number of granite plates that push out and interlock along the row; rounded to a whole number.',
    },
    slideSpeed: {
      default: 1.0,
      min: 0.45,
      max: 1.9,
      about: 'How briskly the plates grind into place: 0.45 slow heavy creep, 1.9 rapid armoured snap.',
    },
    edgeGlint: {
      default: 1.0,
      min: 0.25,
      max: 2.0,
      about: 'Strength of the warm lamp sheen and edge highlight catching each chiseled granite bevel.',
    },
    plateSize: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Scale of each faceted granite plate, in units.',
    },
    spanLength: {
      default: 2.6,
      min: 1.5,
      max: 3.6,
      about: 'Total length along the forearm covered by the interlocked row of plates, in units.',
    },
    archTilt: {
      default: 0.22,
      min: -0.45,
      max: 0.45,
      about: 'Diagonal slant of the plated forearm row, in radians.',
    },
    bevelDepth: {
      default: 1.0,
      min: 0.45,
      max: 1.75,
      about: 'Thickness of the chiseled stone bevel and glowing interlock seam between plates.',
    },
    grit: {
      default: 20,
      min: 0,
      max: 44,
      about: 'Granite grit and mineral dust shed as the plates grind together; 0 for none.',
    },
  },
  variants: {
    warmGranite: {
      about: 'Sunlit pink-grey granite: four broad beveled plates sliding briskly with bright amber edge glint and steady grit.',
      colors: ['#c8b6a6', '#6b5e54', '#ffb347'],
      params: { plateCount: 4, edgeGlint: 1.55, bevelDepth: 1.25, grit: 26 },
    },
    basaltFortress: {
      about: 'Heavy volcanic basalt: five thick slate plates grinding slowly into a wide armoured row with glowing ember seams.',
      colors: ['#5c677d', '#2b303a', '#ff6b35'],
      params: { plateCount: 5, slideSpeed: 0.55, spanLength: 3.3, plateSize: 1.2, bevelDepth: 1.5 },
    },
    mossyLichen: {
      about: 'Ancient weathered stone: four compact tilted plates ringed with bright lichen-green seams and light falling dust.',
      colors: ['#95a39b', '#4e5d52', '#a8e05f'],
      params: { plateCount: 4, archTilt: 0.38, edgeGlint: 0.85, grit: 12 },
      parts: { glints: { off: true } },
    },
    sandstoneCinch: {
      about: 'Fast ochre sandstone: three slim angled plates snapping tight with crisp desert glints and heavy falling sand.',
      colors: ['#e2a96b', '#8d5524', '#ffe599'],
      params: { plateCount: 3, slideSpeed: 1.7, plateSize: 0.85, archTilt: -0.32, grit: 40 },
    },
    slabLightSequence: {
      about: 'Four granite slabs catch warm light one by one from left to right as their seams glow gold.',
      colors: ['#626777', '#1e2330', '#ffbb55'],
      speed: 0.72,
      params: {
        plateCount: 4,
        slideSpeed: 1.16,
        edgeGlint: 2,
        plateSize: 0.98,
        spanLength: 3.6,
        archTilt: 0,
        bevelDepth: 0.65,
        grit: 0,
      },
      parts: { glints: { off: true }, underBed: { off: true }, seams: { size: 0.78 } },
    },
    quartzShield: {
      about: 'Crystalline pale quartz: two oversized mirror-beveled plates locking cleanly with intense cyan seams and no grit.',
      colors: ['#b8d8e8', '#4a708b', '#72efdd'],
      params: { plateCount: 2, plateSize: 1.38, edgeGlint: 1.9, grit: 0 },
      parts: { underBed: { size: 0.85 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
