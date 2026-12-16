import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { chevronRing, pinFlash } from '../../shapes/click-marker.ts';

type Param = 'size' | 'chevrons' | 'chevronSize' | 'ringWidth' | 'spin' | 'flashSize' | 'motes';

const DURATION = 0.4;
// Generous quad margins so soft glows never touch a quad border.
const RING_ROOM = 1.45;
const CHEV_ROOM = 1.65;
const FLASH_ROOM = 1.75;

/** Accelerating inward snap: clearly readable travel over the full 0.27 s, snapping briskly into the dot. */
const snapIn = (u: number): number => 0.38 * u + 0.62 * ease.in(u);

/**
 * Shared builder for normal and reduced-motion versions.
 * `calm` slows the snap, holds chevrons steady without spin, softens the convergence flash and reduces motes.
 */
function buildClickMarker(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.size;
  const count = Math.round(fx.p.chevrons);
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const spin = calm ? 0 : fx.p.spin;
  const pullCurve = calm ? ease.smooth : snapIn;

  // ---- 1. Shrinking floor ring: starts at `size` (1 unit) and accelerates inward to a dot by 0.27 s.
  //         Stays solid in flat themes and vanishes by radius/width so toon and pixel leave no ghosts.
  const ringQuad = R * RING_ROOM * k;
  const ringW = (0.155 * fx.p.ringWidth * Math.sqrt(chunk)) / RING_ROOM;
  fx.shape(ring, {
    name: 'ring',
    space: 'ground',
    at: 0,
    dur: 0.28,
    size: ringQuad,
    color: 'primary',
    color2: 'secondary',
    alpha: soft ? keys([0, 0.85], [0.12, 1], [0.85, 0.96], [1, 0]) : keys([0, 0.98], [0.96, 0.98], [1, 0]),
    glow: 0.85,
    p: {
      radius: (u) => (1.0 - 0.95 * pullCurve(u)) / RING_ROOM,
      width: keys([0, ringW * 0.82], [0.18, ringW], [0.76, ringW * 0.94], [0.94, ringW * 0.5], [1, 0]),
      bloom: 0.85,
    },
  });

  // Subtle tighter secondary echo ring trailing inside the main shrinking ring on soft themes (on flat themes the main
  // ring carries both primary and secondary cleanly without thin dark ink lines crowding the interior).
  if (soft) {
    fx.shape(ring, {
      name: 'ring',
      space: 'ground',
      at: 0.02,
      dur: 0.25,
      size: ringQuad,
      color: 'secondary',
      color2: 'primary',
      alpha: keys([0, 0], [0.2, 0.65], [0.8, 0.55], [1, 0]),
      glow: 0.6,
      p: {
        radius: (u) => (0.74 - 0.69 * pullCurve(u)) / RING_ROOM,
        width: keys([0, ringW * 0.5], [0.22, ringW * 0.68], [0.82, ringW * 0.42], [1, 0]),
        bloom: 0.55,
      },
    });
  }

  // ---- 2. Inward-pointing chevrons: start just outside the shrinking ring and slide cleanly into the centre with it.
  if (count >= 1) {
    const chevQuad = R * CHEV_ROOM * k;
    const baseArm = (0.21 * fx.p.chevronSize) / CHEV_ROOM;
    const baseThick = (0.052 * fx.p.chevronSize * Math.sqrt(chunk)) / CHEV_ROOM;
    // Place 4 chevrons on the crisp 45-degree diagonals; other counts start aligned cleanly with +y.
    const startRot = count === 4 ? Math.PI / 4 : Math.PI / 2;

    fx.shape(chevronRing, {
      name: 'chevrons',
      space: 'ground',
      at: 0,
      dur: 0.28,
      size: chevQuad,
      color: 'core',
      color2: 'accent',
      color3: 'secondary',
      alpha: soft ? keys([0, 0.9], [0.14, 1], [0.86, 0.96], [1, 0]) : keys([0, 0.98], [0.96, 0.98], [1, 0]),
      glow: 0.9,
      p: {
        count,
        radius: (u) => (1.06 - 0.99 * pullCurve(u)) / CHEV_ROOM,
        arm: keys([0, baseArm * 0.88], [0.16, baseArm], [0.76, baseArm * 0.88], [0.94, baseArm * 0.35], [1, 0]),
        thick: keys([0, baseThick * 0.88], [0.16, baseThick], [0.78, baseThick * 0.92], [0.95, baseThick * 0.42], [1, 0]),
        rot: (u) => startRot + spin * ease.out(u),
        bloom: 0.95,
      },
    });
  }

  // ---- 3. Inward floor motes: small crisp glints pulled inward along the ground with the ring into the centre.
  if (fx.p.motes >= 1) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      space: 'ground',
      at: 0.01,
      emit: 0.05,
      count: (calm ? fx.p.motes * 0.5 : fx.p.motes) * n,
      life: [0.18, 0.24],
      from: { shape: 'ring', r: R * 0.95 },
      speed: 0,
      pull: { to: [0, 0], over: pullCurve },
      size: [0.055, 0.095],
      sizeOver: keys([0, 0.35], [0.22, 1], [0.82, 0.72], [1, 0]),
      alphaOver: fade(0.08, 0.2),
      color: ['core', 'secondary', 'secondary'],
      glow: 1,
    });
  }

  // ---- 4. Tiny convergence flash at the centre when the ring and chevrons meet (0.22..0.34 s),
  //         completely empty before the last stepped frame at 0.36..0.40 s.
  const flashR = Math.min(R * 0.44, 0.82) * fx.p.flashSize * k;
  const flashQuad = flashR * FLASH_ROOM;
  fx.shape(pinFlash, {
    name: 'flash',
    space: 'ground',
    at: 0.22,
    dur: 0.12,
    size: flashQuad,
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    alpha: soft ? keys([0, 0], [0.25, 1], [0.65, 0.9], [1, 0]) : keys([0, 0.98], [0.92, 0.98], [1, 0]),
    glow: 0.95,
    p: {
      radius: calm
        ? keys([0, 0.14 / FLASH_ROOM], [0.45, 0.68 / FLASH_ROOM], [1, 0])
        : keys([0, 0.20 / FLASH_ROOM], [0.3, 0.94 / FLASH_ROOM], [0.74, 0.55 / FLASH_ROOM], [1, 0]),
      dot: keys([0, 0.18 / FLASH_ROOM], [0.32, 0.36 / FLASH_ROOM], [0.75, 0.22 / FLASH_ROOM], [1, 0]),
      sharp: calm ? 0.85 : 0.58,
      bloom: 1,
    },
  });

  // Crisp tiny rebound pulse ring right on the convergence pin (normal motion), bold enough to stay unbroken
  // in toon and pixel, ending cleanly by 0.34 s.
  if (!calm) {
    fx.shape(ring, {
      name: 'flash',
      space: 'ground',
      at: 0.23,
      dur: 0.11,
      size: flashR * 1.12 * RING_ROOM,
      color: 'secondary',
      color2: 'core',
      alpha: soft ? keys([0, 0.9], [0.55, 0.7], [1, 0]) : keys([0, 0.96], [0.88, 0.96], [1, 0]),
      glow: 0.9,
      p: {
        radius: ramp(0.16 / RING_ROOM, 0.86 / RING_ROOM, ease.outCubic),
        width: soft
          ? ramp((0.16 * Math.sqrt(chunk)) / RING_ROOM, 0.015 / RING_ROOM, ease.out)
          : keys([0, (0.22 * chunk) / RING_ROOM], [0.75, (0.14 * chunk) / RING_ROOM], [1, 0]),
        bloom: 0.8,
      },
    });
  }

  if (soft) {
    fx.shape(glow, {
      name: 'flash',
      space: 'ground',
      at: 0.21,
      dur: 0.14,
      size: flashR * 1.3,
      color: 'primary',
      color2: 'core',
      alpha: keys([0, 0], [0.32, 0.72], [1, 0]),
      glow: 1,
      p: { power: 1.9 },
    });
  }

  // ---- 5. Dynamic floor light and crisp click sounds.
  fx.light({
    name: 'light',
    at: 0,
    dur: 0.35,
    color: 'primary',
    intensity: keys([0, 0.75], [0.55, 0.6], [0.74, 1.35], [1, 0]),
    radius: R * 2.2 + 1.0,
  });

  fx.sound('pop', { at: 0, pitch: 1.35, volume: 0.48 });
  fx.sound('sparkle', { at: 0.24, pitch: 1.45, volume: 0.4 });
}

export default defineEffect({
  id: 'ui.click-marker',
  title: 'Move command marker',
  category: 'ui',
  kind: 'rings',
  objects: [],
  use: 'A player clicks the ground to send a unit there. Play it flat on the floor at the clicked world point.',
  find: {
    en: ['click marker', 'move command', 'ground click', 'move order', 'waypoint', 'rts click', 'destination marker', 'tap ground'],
    zh: ['点击标记', '移动指令', '寻路点', '地面点击', '目标点', '行军标记'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 1.7,
  // At size 2.2 with chevronSize 1.7 and CHEV_ROOM 1.65, the chevron quad half-size reaches ~3.63 units.
  extentMax: 3.75,
  elemental: true,
  params: {
    size: { default: 1, min: 0.5, max: 2.2, about: 'Starting radius of the shrinking ring on the floor, in units.' },
    chevrons: { default: 4, min: 2, max: 8, about: 'Number of inward-pointing chevrons around the ring; rounded to a whole number.' },
    chevronSize: { default: 1, min: 0.5, max: 1.7, about: 'Size of the inward-pointing chevrons, as a share of the default size.' },
    ringWidth: { default: 1, min: 0.45, max: 2.0, about: 'Thickness of the shrinking ring, as a share of the default width.' },
    spin: { default: 0, min: -1.5, max: 1.5, about: 'Radians the chevrons turn as they slide inward; 0 slides straight in, negative turns clockwise.' },
    flashSize: { default: 1, min: 0.4, max: 1.8, about: 'Size of the centre pin-flash when the ring and chevrons meet.' },
    motes: { default: 8, min: 0, max: 24, about: 'Small floor motes drawn inward toward the clicked spot; 0 for none.' },
  },
  variants: {
    attack: {
      about: 'An attack-move command: crimson-orange with six sharp spinning chevrons and a bold centre flash.',
      colors: ['#ff3b30', '#a81212', '#ffae33'],
      params: { chevrons: 6, chevronSize: 1.25, spin: 0.85, flashSize: 1.4, motes: 14 },
    },
    move: {
      about: 'A classic emerald move order: crisp green ring with four clean straight chevrons and no motes.',
      colors: ['#34e86a', '#0f8a3c', '#c8ffd6'],
      params: { chevrons: 4, ringWidth: 1.15, motes: 0, spin: 0 },
    },
    rally: {
      about: 'A large golden rally point: wide slow ring with eight broad chevrons and a dense inward sparkle.',
      colors: ['#ffc832', '#b8680a', '#fff3a8'],
      speed: 0.72,
      params: { size: 1.65, chevrons: 8, ringWidth: 1.4, flashSize: 1.5, motes: 18 },
    },
    subtle: {
      about: 'A quiet, compact slate click tick: smaller ring with two minimal chevrons, normal blend and no motes.',
      colors: ['#5684ad', '#2c4c70', '#8dc0e8'],
      blend: 'normal',
      glow: 0.65,
      params: { size: 0.8, chevrons: 2, chevronSize: 0.9, ringWidth: 0.9, flashSize: 0.85, motes: 0 },
    },
    lockOn: {
      about: 'A cyan target lock: three rotating chevrons snapping tight onto a bright electric reticle flash.',
      colors: ['#32e6ff', '#0e66c8', '#ffffff'],
      params: { chevrons: 3, chevronSize: 1.45, spin: -1.1, ringWidth: 0.8, flashSize: 1.45 },
    },
  },
  build(fx) {
    buildClickMarker(fx, false);
  },
  reduced(fx) {
    buildClickMarker(fx, true);
  },
});
