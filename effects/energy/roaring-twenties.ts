import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { bookcase, doorway, lightWedge } from '../../shapes/energy-bookcase.ts';

/** Seconds the whole play lasts. Every shape runs for all of it, so a layer's `u` is the play's time over this. */
const D = 2.1;
// Seconds of lit seam before the case starts to swing, how long it stands open, and how fast it snaps shut.
const SEAM = 0.28;
const HOLD = 0.35;
const SNAP = 0.12;
// How far the case turns at gap 1, in radians (a little over 70 degrees).
const TURN = 1.25;
// Half-width and half-height of the case in its own quad, as shares of the quad's half-size; the doorway is the same box.
const HW = 0.46;
const HH = 0.8;

export default defineEffect({
  id: 'energy.roaring-twenties',
  title: 'Bookcase door',
  category: 'energy',
  use: 'A hidden door opens in a bookcase and spills warm light across the floor before the wall snaps shut. Play it at the middle of the case, for a secret entrance, a speakeasy or a hidden room.',
  find: {
    en: ['bookcase door', 'secret door', 'hidden door', 'speakeasy', 'secret passage', 'hidden room', 'bookshelf door', 'jazz age'],
    zh: ['书架门', '暗门', '密室', '秘密通道', '地下酒吧', '禁酒时代'],
  },
  events: ['chest.open', 'achievement'],
  timing: 'once',
  duration: D,
  // The case is a 3.4 unit box, the light spills 3 units to the right and down the floor from its base.
  extent: 3.7,
  center: [1.2, -1.5],
  extentMax: 6,
  source: 'roaring-twenties/bookcase-pivot',
  params: {
    shelves: { default: 4, min: 2, max: 8, about: 'Rows of shelves in the bookcase. Rounded to a whole number.' },
    gap: { default: 0.8, min: 0.4, max: 1, about: 'How wide the case swings open: 0.4 a narrow crack, 1 nearly side-on to the viewer.' },
    swing: { default: 0.55, min: 0.3, max: 0.9, about: 'Seconds the case takes to swing open; the snap shut stays quick.' },
    reach: { default: 3, min: 1.8, max: 4.2, about: 'How far the light spills across the floor, in units.' },
    fan: { default: 0.85, min: 0.3, max: 1, about: 'How widely the light fans out: 0.3 a narrow beam, 1 a full wedge from the wall to the open case.' },
    dust: { default: 16, min: 0, max: 40, about: 'Motes of dust floating in the light; 0 for none.' },
    caseSize: { default: 1, min: 0.7, max: 1.35, about: 'Size of the bookcase and its doorway.' },
    slam: { default: 1, min: 0, max: 1.5, about: 'How hard the wall snaps shut: the dust it shakes loose and the knock; 0 for none.' },
  },
  variants: {
    speakeasy: {
      about: 'A smoky speakeasy: a deep red door and a low amber wedge of light, with plenty of dust.',
      colors: { primary: '#ff9a2e', secondary: '#7a2a1c', accent: '#d4a24a', core: '#fff0c8' },
      params: { dust: 30, reach: 3.6 },
    },
    crack: {
      about: 'A cautious crack: the case barely opens and a narrow beam slips out.',
      params: { gap: 0.45, fan: 0.4, swing: 0.8, reach: 2.4 }, parts: { slam: { off: true } },
    },
    grand: {
      about: 'A grand reveal: a big case thrown wide, a long fan of light and a heavy slam.',
      params: { caseSize: 1.3, gap: 1, reach: 4.2, fan: 1, slam: 1.5, shelves: 6 }, shake: 1.5,
    },
    moonlit: {
      about: 'A cold, silvery door: a blue-white wedge of light over pale shelves, with no dust.',
      colors: { primary: '#8fd0ff', secondary: '#33496e', accent: '#c9d8ee', core: '#f2faff' },
      params: { dust: 0, fan: 0.6 }, parts: { dust: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const S = fx.p.caseSize;
    const soft = fx.look.edge > 0.2;
    const maxAngle = fx.p.gap * TURN;

    // The timeline, in seconds: lit seam, swing open, held, snap shut.
    const tOpen = SEAM + fx.p.swing;
    const tSnap = tOpen + HOLD;
    const tShut = tSnap + SNAP;
    /** How far open the door is, 0 shut to 1 at the widest. */
    const openAt = (t: number): number => {
      if (t < SEAM) return 0;
      if (t < tOpen) return ease.outCubic((t - SEAM) / fx.p.swing);
      if (t < tSnap) return 1;
      if (t < tShut) return 1 - ease.in((t - tSnap) / SNAP);
      return 0;
    };
    const angle = (u: number): number => openAt(u * D) * maxAngle;
    /** Light leaking round the shut case before it opens, and a flash of it as it closes. */
    const seam = (u: number): number => {
      const t = u * D;
      const before = keys([0, 0], [0.06, 0], [SEAM, 0.9])(t) * (t < SEAM ? 1 : 0);
      const after = t > tSnap ? 0.9 * bump(0.25)(Math.min(1, Math.max(0, (t - tShut + 0.04) / 0.28))) : 0;
      return Math.max(before, after);
    };
    // The case and its doorway stand from the first moment and go once the wall has shut.
    const standing = keys([0, 0], [0.1 / D, 1], [(tShut + 0.1) / D, 1], [(tShut + 0.4) / D, 0]);

    const Q = 1.9 * S;
    const hwW = HW * Q;
    const base = -HH * Q;
    // The floor quad: tight round the wedge, its top just above the wall line and its left at the case's hinge.
    const reach = fx.p.reach;
    const qx = (reach + 2 * hwW) / 2 + 0.15;
    const qy = (reach + 0.2) / 2;
    const cx = -hwW - 0.05 + qx;
    const cy = base + 0.1 - qy;

    // The wedge of light on the floor, wherever the door stands open.
    fx.shape(lightWedge, {
      name: 'wedge', space: 'ground', pos: [cx, cy], size: [qx, qy], color: 'gold', color2: 'core', glow: 0.9, alpha: standing,
      p: {
        angle, fan: fx.p.fan, reach, hw: hwW, ox: -cx, oy: base - cy, qx, qy, planks: soft ? 1 : 0,
      },
    });

    // A haze of warm light round the doorway, for soft themes.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', pos: [0.2 * Q, -0.1 * Q], size: [1.5 * Q, 1.7 * Q], color: 'gold', color2: 'core', glow: 1, p: { power: 1.7 },
        alpha: (u) => 0.55 * openAt(u * D) ** 0.7,
      });
    }

    // The opening the case hides, and the case on top of it.
    fx.shape(doorway, {
      name: 'doorway', size: Q, color: 'gold', color2: 'core', glow: 0.8, alpha: standing, p: { lamps: 1 },
    });
    fx.shape(bookcase, {
      name: 'case', size: Q, color: 'secondary', color2: 'gold', color3: 'accent', alpha: standing,
      p: { angle, shelves: Math.round(fx.p.shelves), seam },
    });

    // Dust turning in the light while the door is open.
    if (fx.p.dust >= 1) {
      fx.sprites({
        name: 'dust', sprite: 'mote', at: tOpen * 0.6, count: fx.p.dust * n, emit: HOLD + 0.2, life: [0.5, 0.8],
        from: { shape: 'box', w: reach * 0.8, h: reach * 0.5, at: [hwW + reach * 0.35, base - reach * 0.35] },
        dir: Math.PI / 2, spread: 3, speed: [0.05, 0.3], gravity: 0.15, drag: 0.5, size: [0.05, 0.1], sizeOver: bump(0.35),
        color: ['core', 'gold', 'accent'], glow: 1, wobble: { amp: 0.12, freq: 1.2 },
      });
    }

    // The wall snaps shut: a gust of dust off the floor and a knock.
    if (fx.p.slam > 0) {
      fx.sprites({
        name: 'slam', sprite: 'puff', at: tShut, count: 10 * fx.p.slam * n, emit: 0.06, life: [0.45, 0.8],
        from: { shape: 'line', from: [-hwW, base + 0.1], to: [hwW + 0.3, base + 0.1] }, dir: Math.PI / 2, spread: 1.4, speed: [0.5, 1.6], drag: 2,
        size: [0.2, 0.34], sizeOver: keys([0, 0.4], [0.3, 1], [1, 0.3]), alpha: 0.55, alphaOver: fade(0.1, 0.6), rot: [0, 6.28],
        color: ['secondary', 'accent'], glow: 0.2,
      });
      fx.feel({ at: tShut, shake: 0.25 * Math.min(1, fx.p.slam), hitstop: 30 * Math.min(1, fx.p.slam) });
    }

    fx.light({
      name: 'light', pos: [hwW + reach * 0.2, base], color: 'gold', radius: 2.5 + reach, intensity: (u) => 1.4 * openAt(u * D),
    });
    fx.sound('sweep', { at: SEAM, volume: 0.5, pitch: 0.7 });
    fx.sound('heavy', { at: tShut, volume: 0.6, pitch: 0.6 });
  },
});
