import { bump, defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { eerieDoor, spiralStair } from '../../shapes/cosmic-cosmic-horror.ts';

type Param = 'stepCount' | 'twist' | 'returnSpeed' | 'radius' | 'height' | 'doorSize' | 'tread' | 'dust';

/** One round of the stair, in seconds: a whole number of drawings at every stepped frame rate. */
const PERIOD = 2;
const RELEASE = 0.6;

/** The stair that climbs twice. `calm` is the reduced-motion one: it climbs one slow step a round and drops the dust. */
function stair(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.radius;
  const H = fx.p.height;
  const n = fx.intensity;
  const count = Math.round(fx.p.stepCount);
  // Steps climbed in one round: a whole number, so the last round joins the first.
  const climb = calm ? 1 : Math.round(fx.p.returnSpeed);
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const D = fx.p.doorSize;
  const size: [number, number] = [1.3 * R, 0.68 * H];
  const shrink = { size: keys([0, 1], [1, 0]) };
  // The wrong-way copy behind the stair, going the other way round and taller, so the climb never has one end.
  const twist = fx.p.twist;

  if (soft) {
    fx.shape(glow, {
      name: 'void', size: [1.5 * R + 0.5, 0.75 * H + 0.4], color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => 0.2 + 0.12 * pulse(1)(u), p: { power: 1.5 }, close: { size: keys([0, 1], [1, 0.6]), alpha: keys([0, 1], [1, 0]) },
    });
  }

  // The door the stair keeps arriving at: shut for most of the round, thrown open onto light as the round ends.
  fx.shape(eerieDoor, {
    name: 'door', pos: [0, 0.3 * H], size: [0.725 * D, 0.8 * D], color: 'accent', color2: 'core', color3: 'secondary', glow: 0.7,
    alpha: fade(0.1, 0.1), p: { open: keys([0, 0], [0.6, 0], [0.8, 1], [0.94, 1], [1, 0]), frame: 0.12, bloom: 1 }, close: shrink,
  });

  fx.shape(spiralStair, {
    name: 'echo', size: [1.1 * size[0], 1.1 * size[1]], pos: [0, 0], rot: 0, color: 'accent', color2: 'core', color3: 'secondary',
    glow: 0.4, alpha: soft ? 0.3 : 1,
    p: { count: Math.max(3, count - 1), shift: (u) => 8 - climb * u, twist: -0.9 * twist, radius: 0.75, tread: 0.9 * Math.sqrt(chunk), post: 0.03, flash: 0, phase: 2.1 },
    close: shrink,
  });

  fx.shape(spiralStair, {
    name: 'stairs', size, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.7,
    p: {
      count, shift: (u) => climb * u, twist, radius: 0.75, tread: fx.p.tread * Math.sqrt(chunk), post: 0.035,
      flash: keys([0, 0], [0.74, 0], [0.88, 1], [1, 0]), phase: 0.6,
    },
    close: shrink,
  });

  if (!calm && fx.p.dust >= 1) {
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * n, life: [1, PERIOD], from: { shape: 'ring', r: 1.0 * R },
      speed: [0.05, 0.3], orbit: [0.4, 0.9], gravity: -0.2, size: [0.04, 0.09], sizeOver: bump(0.3),
      alphaOver: fade(0.25, 0.35), color: ['accent', 'primary', 'core'], glow: 1, close: shrink,
    });
  }

  fx.light({
    name: 'light', pos: [0, 0.3 * H], color: 'accent', radius: 3 * R + 1,
    intensity: keys([0, 0.2], [0.6, 0.2], [0.82, 1.4], [0.95, 1], [1, 0.2]),
  });
  fx.sound('portal', { loop: true, volume: 0.3 });
}

export default defineEffect({
  id: 'cosmic.cosmic-horror',
  title: 'Endless staircase',
  category: 'cosmic',
  use: 'An impossible place: a spiral stair that climbs and climbs, and always comes back to the same door. Play it behind a haunted or cosmic scene and stop it when the place lets go.',
  find: {
    en: ['endless staircase', 'cosmic horror', 'spiral stairs', 'impossible stairs', 'liminal', 'haunted house', 'non-euclidean', 'stairs loop', 'eldritch', 'creepy door'],
    zh: ['无尽楼梯', '宇宙恐怖', '螺旋楼梯', '不可能的楼梯', '闹鬼', '怪异之门'],
  },
  events: ['ambient.dust', 'portal.open'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  source: 'cosmic-horror/stair-that-climbs-twice',
  extent: 1.8,
  extentMax: 3.2,
  params: {
    stepCount: { default: 6, min: 3, max: 8, about: 'How many steps are in sight at once. Rounded to a whole number.' },
    twist: { default: 0.75, min: 0.35, max: 1.2, about: 'How far each step turns round the newel post from the one below, in radians: small is a gentle curve, large a tight corkscrew.' },
    returnSpeed: { default: 1, min: 1, max: 3, about: 'Steps climbed in each round before it comes back to the door: 1 is slow, 3 a rush. Rounded to a whole number.' },
    radius: { default: 0.9, min: 0.5, max: 1.4, about: 'How far the steps reach out from the newel post, in units.' },
    height: { default: 1.8, min: 1.2, max: 2.6, about: 'How tall the stair stands, in units.' },
    doorSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the door at the top, as a share of the usual size.' },
    tread: { default: 1, min: 0.6, max: 1.8, about: 'Thickness of each step, as a share of the usual thickness.' },
    dust: { default: 8, min: 0, max: 30, about: 'Specks drifting round the stair each second; 0 for none.' },
  },
  variants: {
    haunted: {
      about: 'A pale haunted house: ghost-white steps with a sickly green door.',
      colors: { primary: '#cfd8dc', secondary: '#37474f', accent: '#7bd88f', core: '#f4fff6' }, params: { dust: 16, twist: 0.6 },
    },
    abyss: {
      about: 'A tight corkscrew sinking into violet dark, climbing fast and with many steps.',
      colors: ['#8a5cff', '#2a0f66', '#ff4fa3', '#ffe3ff'], params: { twist: 1.1, stepCount: 8, returnSpeed: 2 },
    },
    attic: {
      about: 'A small, dim attic stair: a few thick warm steps, a big door and no dust.',
      colors: ['#e0a458', '#6b3f1d', '#ffd9a0', '#fff1d6'], params: { stepCount: 4, tread: 1.6, doorSize: 1.4, dust: 0 }, scale: 0.8,
    },
    still: {
      about: 'The stair held in the moment before the door opens: no echo and no dust.',
      params: { dust: 0, returnSpeed: 1 }, parts: { echo: { off: true }, dust: { off: true } },
    },
  },
  build(fx) {
    stair(fx, false);
  },
  reduced(fx) {
    stair(fx, true);
  },
});
