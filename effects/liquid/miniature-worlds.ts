import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { doorCasing, roomTunnel } from '../../shapes/liquid-miniature.ts';

const DURATION = 2.4;
/** Share of the play the doorway takes to appear before the room starts to contract. */
const OPEN = 0.12;
/** Share of the play by which everything has closed. */
const SHUT = 0.97;

export default defineEffect({
  id: 'liquid.miniature-worlds',
  title: 'Doorway shrink pull',
  category: 'liquid',
  use: 'Shrink a room into a doorway: the doorway keeps its outline while the room behind it is pulled down, like a draining liquid, to a stamp-sized lit window. Place it at the foot of the door.',
  find: {
    en: ['shrink pull', 'doorway shrink', 'miniature room', 'tiny world', 'shrink ray', 'room contracts', 'scale transition'],
    zh: ['缩小', '门洞缩小', '迷你世界', '微缩房间', '缩小射线', '空间收缩'],
  },
  events: ['scene.change', 'level.start', 'level.complete'],
  timing: 'once',
  duration: DURATION,
  extent: 2.4,
  extentMax: 3.55,
  params: {
    doorWidth: { default: 2, min: 1.2, max: 3.2, about: 'Width of the doorway in units.' },
    doorHeight: { default: 3.4, min: 2, max: 5, about: 'Height of the doorway in units.' },
    ratio: { default: 0.14, min: 0.05, max: 0.4, about: 'How small the room ends up, as a share of the doorway: 0.05 a speck of a window, 0.4 a small room.' },
    pull: { default: 2.2, min: 1, max: 4, about: 'How the pull builds: 1 contracts at an even pace, 4 lingers and then drags the room in fast.' },
    hold: { default: 0.15, min: 0, max: 0.4, about: 'How long the tiny window stays lit before it closes, as a share of the play: 0 closes at once.' },
    layers: { default: 4, min: 1, max: 6, about: 'How many walls of the room are drawn between the doorway and the window (a whole number).' },
    wobble: { default: 0.5, min: 0, max: 1, about: 'How much the walls ripple while they are pulled, like a thick liquid: 0 for rigid walls.' },
    items: { default: 8, min: 3, max: 20, about: 'How many pieces of furniture slide in to the window.' },
    beads: { default: 14, min: 4, max: 36, about: 'How many drops of liquid are drawn in with the room.' },
    casing: { default: 0.09, min: 0.04, max: 0.18, about: 'Thickness of the doorway frame, as a share of the doorway width.' },
  },
  variants: {
    toybox: { about: 'A bright toy-box room that shrinks to a small window, with plenty of sliding blocks.', colors: ['#ff6b4a', '#2f7bff', '#ffd23f', '#ffffff'], params: { items: 20, ratio: 0.3, wobble: 0.2 } },
    syrup: { about: 'A thick amber syrup pull: heavily rippling walls drawn in slowly, ending in a speck of a window.', colors: ['#ffb43c', '#7a3d00', '#ffe08a', '#fff6d6'], speed: 0.75, params: { wobble: 1, pull: 3.5, ratio: 0.06, beads: 36 } },
    dewdrop: { about: 'A small, quick shrink into a dewdrop window, in cool water colours.', colors: ['#6fd3ff', '#1c5fa8', '#c8f2ff', '#ffffff'], scale: 0.6, speed: 1.4, params: { layers: 2, wobble: 0.8, hold: 0.3 } },
    void: { about: 'A violet void pulling the room in through a tall, thin door with many receding walls.', colors: ['#8a4dff', '#2a0b66', '#ff6bd6', '#f3e8ff'], params: { doorWidth: 1.4, doorHeight: 4.6, layers: 6, casing: 0.14 } },
  },
  source: 'miniature-worlds/doorway-shrink-pull',
  build(fx) {
    const { doorWidth, doorHeight, ratio, pull, hold, wobble, items, beads, casing } = fx.p;
    const layers = Math.max(1, Math.min(6, Math.round(fx.p.layers)));
    const half = Math.max(doorWidth, doorHeight) / 2;
    const S = half * 1.4;
    const hw = doorWidth / 2 / S;
    const hh = doorHeight / 2 / S;
    const round = Math.min(0.1, hw * 0.3);
    const k = Math.sqrt(fx.intensity);
    const from = OPEN;
    const to = Math.max(from + 0.25, 0.8 - hold);
    const move = (x: number): number => (x < 0.5 ? 0.5 * (2 * x) ** pull : 1 - 0.5 * (2 * (1 - x)) ** pull);
    /** The window's size as a share of the doorway: 1 at first, `ratio` once pulled in, then closing to 0 at the end. */
    const win = (u: number): number => {
      if (u <= from) return 1;
      const shrunk = 1 - (1 - ratio) * move(Math.min(1, (u - from) / (to - from)));
      return u < 0.93 ? shrunk : shrunk * Math.max(0, 1 - (u - 0.93) / (SHUT - 0.93));
    };
    /** How hard the walls are being pulled: the window's speed, scaled to about 1. */
    const agit = (u: number): number => Math.min(1.5, Math.abs(win(u + 0.01) - win(u - 0.01)) * 25);
    const fade = keys([0, 0], [OPEN, 1], [0.97, 1], [1, 0]);
    const body = { hw, hh, round, width: casing * doorWidth / S };

    fx.shape(roomTunnel, {
      name: 'room', size: S, color: 'primary', color2: 'secondary', color3: 'core', alpha: fade,
      p: { ...body, s: win, layers, wobble, agit, lit: 0.8 },
    });
    fx.shape(doorCasing, {
      name: 'door', size: S, color: 'accent', color2: 'core', glow: 0.6, alpha: fade,
      p: { ...body, width: (u) => body.width * (u < 0.9 ? 1 : Math.max(0, 1 - (u - 0.9) / 0.07)) },
    });
    // The floor at the doorway's foot draining: rings drawn inward to the window.
    for (let i = 0; i < 3; i += 1) {
      fx.shape(ring, {
        name: 'ripples', at: (from + 0.04 + i * 0.09) * DURATION, dur: 0.55 * DURATION,
        size: doorWidth * 0.7, color: 'primary', color2: 'core', alpha: bump(0.3), glow: 0.3,
        p: { radius: ramp(0.7, 0.08, ease.inCubic), width: ramp(0.12, 0.03, ease.out) },
      });
    }
    // Furniture sliding in a row along the floor into the window, and drops of liquid drawn in with the room.
    fx.sprites({
      name: 'furniture', sprite: 'shard', count: items * fx.intensity, at: from * DURATION, emit: 0.3 * DURATION,
      life: [0.5 * DURATION, 0.62 * DURATION], from: { shape: 'line', from: [-doorWidth * 0.45, -doorHeight * 0.38], to: [doorWidth * 0.45, -doorHeight * 0.38] },
      dir: 0, spread: 0, speed: 0, size: [0.1 * k, 0.18 * k], sizeOver: keys([0, 1], [0.7, 0.7], [1, 0]),
      pull: { to: [0, 0], over: ramp(0, 1, ease.inOut) }, rot: [-0.4, 0.4], color: ['secondary', 'primary', 'accent'],
    });
    fx.sprites({
      name: 'drops', sprite: 'mote', count: beads * fx.intensity, at: from * DURATION, emit: 0.4 * DURATION,
      life: [0.4 * DURATION, 0.6 * DURATION], from: { shape: 'box', w: doorWidth * 0.8, h: doorHeight * 0.8 },
      speed: 0, size: [0.06 * k, 0.13 * k], sizeOver: keys([0, 0.3], [0.2, 1], [1, 0]),
      pull: { to: [0, 0], over: ramp(0, 1, ease.inCubic) }, color: ['core', 'primary', 'accent'], glow: 1, alphaOver: fall(0.6),
    });
    fx.signal('shrunk', DURATION * to);
    fx.sound('sweep', { at: from * DURATION, pitch: 0.6, volume: 0.7 });
    fx.sound('pop', { at: 0.9 * DURATION, pitch: 1.4, volume: 0.5 });
  },
});
