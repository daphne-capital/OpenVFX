import { bump, clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { hutBody, hutLegs } from '../../shapes/tech-hut.ts';

type Param = 'strides' | 'turn' | 'stride' | 'door' | 'dust' | 'crumbs' | 'sway' | 'size' | 'logs' | 'glow';

/** The whole walk, in seconds: the hut turns on its legs, strides, settles and opens its door, then is gone. */
const DURATION = 2.8;
/** Seconds before the first stride. */
const START = 0.5;
/** Seconds the closing fade takes. */
const OUT = 0.5;

/** Seconds between a stride's lift and its landing: faster the more strides there are, never slower than 0.42. */
const strideTime = (strides: number): number => Math.min(0.42, 1.2 / strides);

export default defineEffect({
  id: 'tech.slavic-myth',
  title: 'Hut on chicken legs',
  category: 'tech',
  use: 'A walking cottage on bird legs turns to face the player and opens its door, shaking dust off its porch with every stride. Play it where the hut stands; the origin is the ground under it.',
  find: {
    en: ['hut on chicken legs', 'walking house', 'baba yaga hut', 'bird legs', 'log cabin walks', 'living house', 'cottage stride', 'door opens'],
    zh: ['鸡腿屋', '会走的房子', '木屋', '开门', '尘土'],
  },
  events: ['spawn', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: 3.1,
  center: [0, 1.5],
  // At size 1.5 the hut is 4.3 units tall; its centre sits low, so the square stays near the default.
  extentMax: 3.8,
  params: {
    strides: { default: 3, min: 2, max: 6, about: 'How many steps the hut takes before its door opens. Rounded to a whole number.' },
    turn: { default: 1, min: 0.35, max: 1, about: 'How far the hut pivots to face the viewer: low keeps it side-on with the door still narrow, 1 turns it full face.' },
    stride: { default: 1, min: 0.4, max: 1.6, about: 'How high the legs lift with each step.' },
    door: { default: 0.9, min: 0.3, max: 1, about: 'How far the door swings open at the end: just ajar to thrown wide.' },
    dust: { default: 12, min: 3, max: 28, about: 'Puffs of dust kicked up where each foot lands.' },
    crumbs: { default: 6, min: 0, max: 14, about: 'Crumbs of dirt and straw shaken off the porch with each step; 0 for none.' },
    sway: { default: 1, min: 0, max: 2, about: 'How far the walls rock from side to side with the steps before they settle level; 0 keeps them level.' },
    size: { default: 1, min: 0.7, max: 1.5, about: 'Size of the hut, as a share of the usual size.' },
    logs: { default: 6, min: 3, max: 9, about: 'How many courses of logs the wall is built from.' },
    glow: { default: 1, min: 0, max: 1.6, about: 'How strongly the light inside spills out of the open door; 0 for none.' },
  },
  variants: {
    crooked: {
      about: 'A rickety hut that lurches: high-stepping legs, a violent sway and a door left ajar.',
      params: { stride: 1.5, sway: 2, door: 0.4, strides: 5, crumbs: 14 },
    },
    witchlight: {
      about: 'A witch\'s hut at night: green firelight pouring from a wide-open door.',
      colors: ['#6b4a2a', '#2f1f12', '#9dff5a', '#eaffc4'], params: { glow: 1.6, door: 1, dust: 6 },
    },
    stompy: {
      about: 'A heavy, slow stomper: huge, few steps and thick clouds of dust.',
      params: { size: 1.5, strides: 2, stride: 0.7, dust: 28, sway: 0.4 }, shake: 1.8,
    },
    snow: {
      about: 'A frosted hut in a snowfield: pale blue logs, pale dust and a cold light.',
      colors: ['#a9c4dc', '#587a99', '#e8f4ff', '#ffffff'], params: { dust: 20, crumbs: 10, glow: 0.7 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const S = Math.round(fx.p.strides);
    const H = fx.p.size;
    const dt = strideTime(S);
    const walkEnd = START + S * dt;
    const openAt = walkEnd;
    // The cottage is drawn a third larger than the legs' quad, so it sits broad on them.
    const B = 1.3 * H;
    const bodyY = 1.87 * H;
    const legsY = 0.85 * H;
    const ground = 0.05 * H;
    const turnTo = fx.p.turn;
    const doorTo = fx.p.door;
    const lift = fx.p.stride;
    const sway = fx.p.sway;

    // In from nothing at the start, out in the last half second. Flat themes read the fade as growing and shrinking.
    const shown = (u: number): number => Math.min(clamp01((u * DURATION) / 0.22), 1 - ease.smooth(clamp01((u * DURATION - (DURATION - OUT)) / OUT)));
    // How far the turn has got: all through the walk.
    const turned = (u: number): number => turnTo * ease.inOut(clamp01((u * DURATION - 0.15) / (walkEnd - 0.15)));
    const opened = (u: number): number => doorTo * ease.outCubic(clamp01((u * DURATION - openAt) / 0.45));
    // Stride k lifts the left foot when k is even and the right when odd, and lands at the end of its time.
    const raised = (t: number, parity: number): number => {
      let l = 0;
      for (let k = parity; k < S; k += 2) {
        const x = (t - START - k * dt) / dt;
        if (x > 0 && x < 1) l = Math.max(l, Math.sin(Math.PI * x) ** 0.8);
      }
      return l * lift;
    };
    // The body rises through a step and drops as the foot lands; its walls rock one way then the other, less each step.
    const bob = (t: number): number => {
      let y = 0;
      for (let k = 0; k < S; k++) {
        const x = (t - START - k * dt) / dt;
        if (x > 0 && x < 1) y += 0.05 * Math.sin(Math.PI * x);
        const since = t - (START + (k + 1) * dt);
        if (since > 0) y -= 0.07 * Math.exp(-since * 11) * Math.min(1, since * 40);
      }
      return y * H;
    };
    const rock = (t: number): number => {
      let r = 0;
      for (let k = 0; k < S; k++) {
        const x = (t - START - k * dt) / dt;
        if (x > 0 && x < 1) r += (k % 2 === 0 ? 1 : -1) * Math.sin(Math.PI * x) * (1 - (k + x) / S);
      }
      return r * 0.14 * sway;
    };

    fx.shape(hutLegs, {
      name: 'legs', pos: [0, legsY], size: H, color: 'accent', alpha: shown, glow: 0,
      p: { liftA: (u) => raised(u * DURATION, 0), liftB: (u) => raised(u * DURATION, 1), width: 0.075 },
    });
    fx.shape(hutBody, {
      name: 'hut', pos: (u) => [0, bodyY + bob(u * DURATION)], rot: (u) => rock(u * DURATION),
      size: [(u) => B * (0.78 + 0.22 * (turnTo > 0 ? turned(u) / turnTo : 1)), B], color: 'primary', color2: 'secondary', color3: 'accent', alpha: shown, glow: 0.2,
      p: { turn: turned, door: opened, logs: fx.p.logs },
    });

    // The room's light spilling out of the door onto the ground in front. It is soft in every theme, so flat themes see it
    // shrink away at the end instead of fade.
    if (fx.p.glow > 0) {
      const g = fx.p.glow ** 0.5;
      const gone = (u: number): number => 1 - ease.smooth(clamp01((u * (DURATION - openAt) + openAt - (DURATION - OUT)) / OUT));
      const flat = fx.look.solid > 0;
      fx.shape(glow, {
        name: 'doorLight', at: openAt, dur: DURATION - openAt, pos: [0, ground], space: 'ground',
        size: [(u) => 1.4 * H * g * (flat ? gone(u) : 1), (u) => 0.8 * H * g * (flat ? gone(u) : 1)], color: 'accent', color2: 'core',
        alpha: (u) => fx.p.glow * 0.5 * doorTo * ease.outCubic(clamp01(u * 4)) * gone(u), glow: 1, p: { radius: 1, power: 1.5 },
      });
    }

    // Dust kicked up as each foot lands.
    for (let k = 0; k < S; k++) {
      const land = START + (k + 1) * dt;
      const foot = (k % 2 === 0 ? -0.34 : 0.34) * H;
      fx.sprites({
        name: 'dust', sprite: 'puff', at: land - 0.02, dur: 0.8, loop: false, count: (fx.p.dust / S + 2) * n, emit: 0.06, life: [0.45, 0.8],
        from: { shape: 'disc', r: 0.2 * H, at: [foot, ground] }, dir: Math.PI / 2, spread: 2.9, speed: [0.8 * H, 2.4 * H], drag: 2.6, gravity: -0.8,
        size: [0.14 * H, 0.26 * H], sizeOver: ramp(0.6, 1.5), rot: [0, 6.28], color: ['secondary', 'primary', 'accent'], alpha: 0.6, alphaOver: bump(0.15), glow: 0.1,
      });
      fx.sound('heavy', { at: land, volume: 0.45, pitch: 0.8 + 0.05 * (k % 2) });
      fx.feel({ at: land, shake: 0.1 });
    }

    // Crumbs of dirt and straw shaken off the porch roof and plank all through the walk.
    if (fx.p.crumbs >= 1) {
      fx.sprites({
        name: 'crumbs', sprite: 'mote', at: START, dur: S * dt, loop: false, count: fx.p.crumbs * S * n, emit: S * dt, life: [0.4, 0.7],
        from: { shape: 'box', w: 1.2 * H, h: 0.1 * H, at: [0, bodyY - 0.45 * H] }, dir: -Math.PI / 2, spread: 1.6, speed: [0.2, 0.9], gravity: 6,
        size: [0.04, 0.08], sizeOver: keys([0, 1], [0.8, 1], [1, 0.3]), alphaOver: keys([0, 0], [0.1, 1], [0.8, 1], [1, 0]), color: ['secondary', 'accent', 'primary'], glow: 0,
      });
    }

    fx.light({
      name: 'doorLight', at: openAt, dur: DURATION - openAt, pos: [0, 0.8 * H], color: 'accent', radius: 4 * H,
      intensity: (u) => fx.p.glow * 1.6 * ease.outCubic(clamp01(u * 3)) * (1 - ease.smooth(clamp01(((u * (DURATION - openAt) + openAt) - (DURATION - OUT)) / OUT))),
    });
    fx.sound('whoosh', { at: openAt, volume: 0.4 });
  },
});
