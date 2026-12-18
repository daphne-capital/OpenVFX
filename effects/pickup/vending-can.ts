import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { dispenser, drink, glove } from '../../shapes/vending-can.ts';

function slide(u: number, a: number, b: number) {
  const t = Math.min(1, Math.max(0, (u - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function retrieval(calm: boolean) {
  return function build(fx: Fx) {
    const { count, reach, lift, size, wait, tilt, cabinet } = fx.p as Record<
      'count' | 'reach' | 'lift' | 'size' | 'wait' | 'tilt' | 'cabinet', number>;
    const k = Math.sqrt(fx.intensity);
    const take = .35 + wait;
    const twist = fx.rand.range(.8, 1.2) * tilt * (calm ? .2 : 1);
    const selection = fx.rand.int(4);
    const pull = (u: number) => slide(u, take, take + .29);
    const up = (u: number) => slide(u, take + .075, take + .32);
    const release = (u: number) => 1 - slide(u, .79, .974);
    const x = (u: number) => reach * pull(u) * (calm ? .73 : 1);
    const y = (u: number) => lift * up(u) * (calm ? .65 : 1);
    const radius = (u: number) => (.38 * cabinet + (size - .38 * cabinet) * pull(u)) * release(u);
    const grip = (u: number) => slide(u, take - .085, take + .016);
    const turn = (u: number) => twist * (1.45 * pull(u) - .75 * slide(u, take + .245, take + .36));
    const wrist = (u: number): [number, number] => [x(u) + .54 * radius(u) * Math.cos(turn(u)) +
      (calm ? .39 : .91) * (1 - slide(u, take - .2, take - .04)), y(u) + .54 * radius(u) * Math.sin(turn(u))];
    const hand = (u: number) => 1.48 * radius(u) * slide(u, take - .23, take - .12);
    const body = (u: number) => 1.4 * cabinet * slide(u, 0, .115) * (1 - slide(u, .635, .805));
    fx.shape(dispenser, {
      name: 'machine', pos: u => [0, .5 * body(u)], size: body, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { open: u => slide(u, .085, .20) * (1 - slide(u, take + .13, take + .29)), choice: selection },
    });
    fx.shape(glove, { name: 'hand', size: hand, pos: wrist, rot: turn, color: 'primary', color2: 'secondary', color3: 'core',
      p: { grip } });
    fx.shape(drink, {
      name: 'can', pos: u => [x(u), y(u)], size: u => radius(u) * slide(u, .125, .218),
      rot: turn,
      color: 'accent', color2: 'secondary', color3: 'core', p: { gleam: u => -.31 + .57 * up(u) },
    });
    fx.shape(glove, { name: 'hand', size: hand, pos: wrist, rot: turn, color: 'primary', color2: 'secondary', color3: 'core',
      p: { grip, front: 1 } });
    const collect = (take + .29) * fx.duration;
    fx.sprites({
      name: 'glints', sprite: 'spark', at: collect, count: Math.round(count * fx.intensity),
      from: { shape: 'ring', at: [x(1), y(1)], r: size * .82 }, speed: [1.1 * k, 2.8 * k], drag: 5,
      size: [.045, .088], aspect: [1.5, 2.8], sizeOver: u => 1 - u * u, life: [.16, .32],
      color: ['core', 'primary', 'accent'], glow: .65,
    });
    fx.sound('hit', { at: .16 * fx.duration, volume: .38, pitch: .88 });
    fx.sound('hit', { at: collect, volume: .26, pitch: 1.62 });
    fx.signal('collected', collect);
  };
}

export default defineEffect({
  id: 'pickup.vending-can',
  title: 'Retrieve can from vending machine',
  category: 'pickup',
  use: 'Place at the vending tray when a player takes a canned drink and lifts it away.',
  find: {
    en: ['retrieve can from machine', 'vending machine drink pickup', 'take a soda can', 'collect canned beverage', 'grab drink from dispenser'],
    zh: ['从自动售货机取出饮料', '拿取易拉罐', '售卖机取货', '取出汽水罐'],
  },
  events: ['pickup.item'],
  timing: 'once', duration: 1.5,
  extent: 2.05, extentMax: 2.65, center: [.94, .64],
  kind: 'figure', objects: ['machine', 'hand', 'can'],
  params: {
    count: { default: 9, min: 4, max: 18, about: 'Number of glints that mark the pickup.' },
    reach: { default: 1.48, min: 1.1, max: 1.82, about: 'Distance the hand pulls the can out to the right.' },
    lift: { default: .94, min: .45, max: 1.39, about: 'Height of the final presentation above the tray.' },
    size: { default: .75, min: .56, max: .88, about: 'Half-height of the drink as it comes toward the viewer.' },
    wait: { default: .055, min: .01, max: .115, about: 'Extra fraction of the play before the hand takes the drink.' },
    tilt: { default: .29, min: -.33, max: .48, about: 'Signed turn in radians as the drink clears the tray.' },
    cabinet: { default: 1, min: .8, max: 1.2, about: 'Size of the machine and its recessed drink tray.' },
  },
  variants: {
    quickGrab: { about: 'Snatch a small drink with a short, quick movement.', speed: 1.4, params: { reach: 1.13, size: .57, lift: .5, count: 5 } },
    cherry: { about: 'Show off a large cherry soda with a high sparkling lift.', colors: ['#ff5068', '#5a183d', '#ffb452'], params: { size: .87, lift: 1.34, count: 17 } },
    chilled: { about: 'Take a frost-blue can slowly with a reverse tilt.', colors: ['#5acdf7', '#14377b', '#54ffdb'], speed: .83, params: { tilt: -.31, wait: .11, reach: 1.72 } },
  },
  build: retrieval(false), reduced: retrieval(true),
});
