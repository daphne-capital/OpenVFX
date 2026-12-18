import { defineEffect, ease } from '../../core/index.ts';
import { cornerFronds, cornerGleam, cornerShelf } from '../../shapes/corner-freeze.ts';

export default defineEffect({
  id: 'ice.corner-freeze',
  title: 'Screen corner freeze',
  category: 'ice',
  use: 'On a freezing hit in a fight, ice races in from all four screen corners, locks for a beat and thaws away, leaving the fighters in view.',
  find: {
    en: ['fight scene corners freeze', 'ice hit stop', 'frosted screen corners', 'freezing damage overlay', 'battle frost vignette', 'icy screen edges'],
    zh: ['战斗画面四角结冰', '冰冻受击', '屏幕边缘结霜', '冰霜暗角', '冰冻顿帧'],
  },
  events: ['hit.heavy', 'hit.crit'],
  timing: 'once',
  duration: 1.05,
  extent: 4,
  kind: 'creep',
  objects: [],
  elemental: true,
  params: {
    reach: { default: 0.72, min: 0.46, max: 0.91, about: 'Length of the longest ice fern as a fraction of the distance to the middle of an edge.' },
    fronds: { default: 5, min: 3, max: 8, about: 'Number of branching ice spines per corner.' },
    thickness: { default: 0.018, min: 0.009, max: 0.032, about: 'Thickness of the crystalline stems and side branches.' },
    depth: { default: 0.49, min: 0.33, max: 0.59, about: 'How much of each fan is encased in solid faceted ice.' },
    lock: { default: 0.43, min: 0.25, max: 0.62, about: 'Fraction of the effect elapsed when the edges start to thaw.' },
    glint: { default: 0.076, min: 0.04, max: 0.12, about: 'Size of the glints that travel across the frozen tips.' },
  },
  variants: {
    permafrost: {
      about: 'A heavy freeze with broad, slow-melting shelves for a stunning blow.',
      colors: ['#60dfff', '#2859c4', '#abeaff', '#faffff'],
      params: { reach: 0.9, depth: 0.59, fronds: 7, lock: 0.6 }, speed: 0.78,
    },
    parry: {
      about: 'Three quick silver prongs in each corner mark a successful ice parry.',
      colors: ['#b5e7ff', '#49668b', '#e1faff'],
      params: { reach: 0.51, fronds: 3, depth: 0.36, lock: 0.26, glint: 0.11 }, speed: 1.4,
    },
    blackIce: {
      about: 'Dark violet ice with thick, unlit branches marks a cursed strike.',
      colors: ['#9075ee', '#322462', '#cc9afa'], parts: { glints: { off: true } },
      params: { thickness: 0.031, fronds: 4, depth: 0.56 },
    },
  },
  build(fx) {
    const { reach, fronds, thickness, depth, lock, glint } = fx.p;
    const span = Math.min(0.96, reach * Math.sqrt(fx.intensity));
    const count = Math.round(fronds);
    const front = (u: number) => ease.outCubic(Math.min(1, u / 0.23))
      * (1 - ease.smooth(Math.min(1, Math.max(0, (u - lock) / (0.95 - lock)))));
    const fade = (u: number) => Math.min(1, front(u) * 3);
    fx.post(cornerShelf, {
      name: 'ice', color: 'secondary', color2: 'primary', color3: 'accent',
      alpha: fade, p: { reach: span, cut: count * 1.65, depth, front: (u) => front(u) ** 1.25 },
    });
    fx.post(cornerFronds, {
      name: 'ferns', color: 'primary', color2: 'accent', color3: 'core',
      alpha: fade, p: { reach: span, count, width: thickness * Math.min(1, 5 / count), front },
    });
    fx.post(cornerGleam, {
      name: 'glints', color: 'accent', color2: 'core',
      alpha: (u) => front(u) ** 2, p: { reach: span, count, radius: glint, front, sweep: (u) => u * 2.1 - 0.18 },
    });
    fx.feel({ hitstop: 55, shake: 0.085 });
    fx.sound('hit', { pitch: 1.35 });
    fx.sound('sparkle', { at: 0.11, pitch: 1.2 });
  },
});
