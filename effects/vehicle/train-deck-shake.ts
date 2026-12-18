import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { deckCoach, railDeck, railTrucks, tremorMarks } from '../../shapes/train-deck-shake.ts';

const duration = 1.9;
const tau = 2 * Math.PI;

// A pair of blows runs through the couplers. The second one hits before the springs settle.
function kick(t: number, speed: number, phase: number) {
  if (t <= 0) return 0;
  return Math.min(1, t * 22) * Math.exp(-2.55 * t) * Math.sin(tau * speed * t + phase);
}

function version(calm: boolean) {
  return function build(fx: Fx) {
    const { cars, length, height, amplitude, speed, panes, depth, sparks } = fx.p as
      Record<'cars' | 'length' | 'height' | 'amplitude' | 'speed' | 'panes' | 'depth' | 'sparks', number>;
    const count = Math.round(cars);
    const halfSpan = (length * count + 0.28) * 0.975 / 0.9;
    const strength = Math.min(1.25, Math.sqrt(fx.intensity)) * (calm ? 0.13 : 1);
    const phase = fx.rand.next() * 0.85;
    const show = (u: number) => {
      const enter = Math.min(1, u / 0.105);
      const exit = Math.max(0, Math.min(1, (0.97 - u) / 0.23));
      return (1 - (1 - enter) ** 3) * exit * exit * (3 - 2 * exit);
    };
    const size = (n: number) => (u: number) => n * show(u);
    const shock = (t: number, offset: number) => kick(t, speed, offset) + 0.73 * kick(t - 0.46, speed, offset + 0.4);
    const heave = (u: number) => amplitude * strength * 0.31 * shock(u * duration - 0.14, phase);
    fx.shape(railDeck, {
      name: 'deck', size: [size(halfSpan), size(depth)], pos: u => [0, (heave(u) - depth * 0.89) * show(u)],
      color: 'secondary', color2: 'accent', color3: 'core', glow: 0, p: { bays: 3 * count },
    });
    const wheel = 0.245 * length;
    fx.shape(railTrucks, {
      name: 'wheels', size: [size(length * (count + 0.2)), size(wheel)], pos: u => [0, (heave(u) + wheel * 0.81) * show(u)],
      color: 'secondary', color2: 'primary', color3: 'core', glow: 0, p: { cars: count },
    });
    for (let i = 0; i < count; i++) {
      const x = length * (2 * i + 1 - count);
      const delay = 0.16 + i * 0.083;
      const bias = phase + fx.rand.next() * 0.55;
      const travel = (u: number) => amplitude * strength * shock(u * duration - delay, bias);
      const roll = (u: number) => 0.52 * amplitude * strength * shock(u * duration - delay, bias + 1.2) / length;
      fx.shape(deckCoach, {
        name: 'coaches', size: [size(length), size(height)], rot: roll,
        pos: u => [(x + 0.16 * travel(u)) * show(u),
          (heave(u) + wheel * 1.33 + height * 0.79 + travel(u) * 0.52) * show(u)],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { panes: Math.round(panes), blind: Math.floor(fx.rand.next() * Math.round(panes)) },
      });
      // Paired motion ticks follow the high corners of the rocking roof.
      const pulse = (u: number) => Math.min(1, Math.abs(travel(u)) * 5 + Math.abs(roll(u)) * 5);
      fx.shape(tremorMarks, {
        name: 'rattles', color: 'accent', color2: 'core', glow: 0.28, rot: roll,
        size: [size(length), u => 0.2 * show(u) * pulse(u)],
        pos: u => [(x + 0.16 * travel(u) - roll(u) * height) * show(u),
          (heave(u) + wheel * 1.33 + height * 1.64 + 0.16 + travel(u) * 0.52) * show(u)],
      });
      for (const side of [-1, 1]) {
        fx.sprites({
          name: 'railSparks', at: delay + 0.055 + (side === 1 ? 0.46 : 0), emit: 0.1,
          from: { shape: 'point', at: [x + side * length * 0.79, 0.035] },
          sprite: 'spark', count: Math.ceil(sparks * fx.intensity), life: [0.22, 0.42],
          dir: side === 1 ? 0.4 : Math.PI - 0.4, spread: 0.85, gravity: 8, drag: 3,
          speed: calm ? [0.4, 1] : [1.45, 3.4], size: [0.055, 0.095], aspect: [2.2, 4.2],
          color: ['core', 'accent', 'primary'], sizeOver: u => (1 - u) ** 1.3, glow: 0.65,
        });
      }
    }
    fx.feel({ shake: 0.095, at: 0.16 });
    fx.sound('hit', { at: 0.16, volume: 0.52, pitch: 0.73 });
    fx.sound('hit', { at: 0.62, volume: 0.34, pitch: 0.94 });
  };
}

export default defineEffect({
  id: 'vehicle.train-deck-shake',
  title: 'Train cars shaking on deck',
  category: 'vehicle',
  use: 'Place at rail level in the middle of a bridge or ferry deck when a shock rocks the carriages in succession.',
  find: {
    en: ['train cars shaking on deck', 'railcars rattling on a bridge', 'train carriage suspension bounce', 'rail ferry jolt', 'passenger coaches rocking', 'wheel sparks'],
    zh: ['甲板上的火车车厢晃动', '列车过桥震动', '火车轮轨火花', '铁路渡轮', '车厢摇晃'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, extent: 3.75, extentMax: 5.65, center: [0, 0.45],
  kind: 'jolt', objects: ['deck', 'wheels', 'coaches'],
  params: {
    cars: { default: 3, min: 2, max: 4, about: 'Number of linked carriages, rounded to the nearest whole car.' },
    length: { default: 1.1, min: 0.86, max: 1.28, about: 'Half the distance between couplers on one coach.' },
    height: { default: 0.62, min: 0.46, max: 0.76, about: 'Height of the passenger cabin from sill to roof, in half units.' },
    amplitude: { default: 0.24, min: 0.09, max: 0.34, about: 'Suspension travel driving lateral sway, bounce and tilt.' },
    speed: { default: 4.3, min: 2, max: 5.5, about: 'Oscillations per second after each impact.' },
    panes: { default: 5, min: 3, max: 7, about: 'Number of window bays between the two vestibules.' },
    depth: { default: 0.36, min: 0.21, max: 0.59, about: 'Half the depth of the supporting truss below the rails.' },
    sparks: { default: 5, min: 1, max: 12, about: 'Sparks thrown at each wheel strike.' },
  },
  variants: {
    shuttle: { about: 'Two short, tall commuter cars rock gently on a narrow crossing.', params: { cars: 2, height: 0.74, length: 0.92, panes: 3, amplitude: 0.13, depth: 0.25 }, colors: ['#ef6340', '#382f54', '#ffd374'] },
    express: { about: 'A low silver four-car express rattles fast over a light deck.', params: { cars: 4, height: 0.48, panes: 7, speed: 5.4, depth: 0.22 }, colors: ['#b1d8de', '#294b77', '#ffaf51'] },
    hardLanding: { about: 'A heavy ferry landing sets the train swaying slowly and showers the deep girders with sparks.', params: { amplitude: 0.34, speed: 2.5, depth: 0.59, sparks: 12, length: 1.23 }, colors: ['#ffa52e', '#623660', '#83ecf2'] },
  },
  build: version(false), reduced: version(true),
});
