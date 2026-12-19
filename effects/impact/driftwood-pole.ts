import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { splash as waterSplash } from '../../shapes/matter.ts';
import { mooringPole, riverLog } from '../../shapes/driftwood-pole.ts';

type Param = 'length' | 'thickness' | 'height' | 'drift' | 'arrival' | 'recoil' | 'splash' | 'count' | 'wake';
const duration = 1.85;

function riverMotion(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { length, thickness, height, drift, arrival, recoil, splash, count, wake } = fx.p as Record<Param, number>;
    const k = Math.sqrt(fx.intensity);
    const motion = calm ? 0.4 : 1;
    const phase = fx.rand.angle();
    const knot = 0.19 * Math.cos(phase) - 0.09;
    const water = -0.65 * thickness;
    const after = (u: number) => Math.max(0, u * duration - arrival);
    const incoming = (u: number) => Math.max(0, 1 - u * duration / arrival);
    const rock = (u: number) => motion * Math.sin(18 * after(u)) * Math.exp(-6 * after(u));
    const release = (u: number) => Math.max(0, after(u) - 0.145);
    const peel = (u: number) => ease.outCubic(Math.min(1, release(u) / 0.54));
    const turn = (u: number) => motion * (0.07 * incoming(u) * Math.sin(phase + 7*u) + 0.23 * recoil * peel(u)) - 0.085 * rock(u);
    const nose = (u: number) => 0.035 - motion * (drift * incoming(u) + recoil * (0.47 * peel(u) + 0.1 * Math.sin(8 * release(u))));
    const bob = (u: number) => water * (1 - logScale(u)) + 0.06 * motion * incoming(u) * Math.sin(phase + 12*u) + 0.085 * rock(u);
    const logScale = keys([0, 0.74], [0.09, 1], [0.71, 1], [0.8, 0.8], [0.93, 0]);
    const poleScale = keys([0, 0.83], [0.07, 1], [0.73, 1], [0.85, 0.66], [0.94, 0]);
    const washLife = 0.9;
    const wash = keys([0, 1], [0.69, 1], [0.81, 0.36], [washLife, 0]);
    const taper = (s: number) => Math.sin(s * Math.PI) ** 0.65;

    // Small travelling crests split around the fixed foot of the piling.
    for (let i = 0; i < 5; i++) {
      const offset = 0.12 * Math.sin(fx.rand.angle());
      const side = i % 2 === 0 ? 1 : -1;
      fx.ribbon({
        name: 'current', dur: duration*washLife, segments: 22, taper,
        width: t => (0.046 + 0.009 * i) * wash(t*washLife) * wake,
        path: (s,t) => {
          const u = t*washLife;
          return [0.13 + side * (0.23 + s * (0.76 + 0.12*i)) + motion * (u - 0.5) * 0.68 + offset,
            water + 0.27 - 0.145*i + 0.044 * Math.sin(6*s + phase - motion*u*9)];
        },
        color: i % 2 ? ['secondary','primary','accent'] : ['primary','core','primary'], glow: 0.08,
      });
    }

    fx.shape(mooringPole, {
      name: 'pole', dur: duration, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      size: [u => 0.37*poleScale(u), u => height*0.56*poleScale(u)],
      pos: u => [0.28 + 0.06*rock(u), water + height*0.47*poleScale(u)],
      rot: u => -0.065 * rock(u), p: { wrap: 0.4 + 0.065 * Math.sin(phase) },
    });

    // The tip, not the centre of the log, owns the contact point and the recoil.
    fx.shape(riverLog, {
      name: 'log', dur: duration, rot: turn, color: 'accent', color2: 'secondary', color3: 'primary', glow: 0,
      size: [u => length*0.58*logScale(u), u => thickness*1.22*logScale(u)],
      pos: u => {
        const arm = length*0.49*logScale(u);
        return [nose(u)-arm*Math.cos(turn(u)), bob(u)-arm*Math.sin(turn(u))];
      }, p: { knot },
    });

    for (let i = 0; i < 3; i++) {
      fx.ribbon({
        name: 'wake', dur: duration*washLife, segments: 24, taper,
        width: t => (0.122-i*0.022)*wake*wash(t*washLife),
        path: (s,t) => {
          const u = t*washLife;
          const back = length * (0.08+i*0.16+s*(0.84-i*0.13))*logScale(u);
          return [nose(u)-back*Math.cos(turn(u)), bob(u)-back*Math.sin(turn(u)) - (0.43*thickness + 0.119*i)*logScale(u) + 0.043*Math.sin(9*s+phase-9*u*motion)];
        }, color: i === 0 ? ['primary','core','primary'] : ['secondary','primary','accent'], glow: 0.12,
      });
    }

    // Water trapped between the two pieces of wood vents back upstream.
    const jet = splash*k*(calm ? 0.67 : 1);
    fx.shape(waterSplash, {
      name: 'impactCrown', at: arrival, dur: 0.54, pos: [-0.06, water + 0.29*jet],
      size: [0.83*jet, 0.76*jet], rot: 0.16, p: { age: u => u },
      color: 'core', color2: 'primary', color3: 'secondary', glow: 0.1, alpha: fall(0.58),
    });
    fx.sprites({
      name: 'impactDroplets', at: arrival + 0.025, from: { shape: 'point', at: [-0.06, water] },
      sprite: 'spark', count: count*fx.intensity, life: [0.31, 0.57], dir: 1.94, spread: 1.54,
      speed: [2.6*jet, 5.9*jet], gravity: 14*jet, drag: 1.2, size: [0.044, 0.082],
      aspect: [1.1, 2.3], sizeOver: fall(0.36), color: ['core', 'primary', 'accent'], glow: 0.23,
    });
    // Broken arcs leave a gap behind the pole instead of drawing through it.
    for (let i = 0; i < 2; i++) {
      fx.ribbon({
        name: 'ripples', at: arrival + i*0.14, dur: 0.76, segments: 42, taper,
        path: (s,u) => {
          const a = 2.82 + 4.2*s;
          const r = (0.17 + ease.outCubic(u)*(1.3-0.27*i))*wake;
          return [0.14 + Math.cos(a)*r, water - 0.07 + 0.28*r*Math.sin(a)];
        }, width: u => 0.09 * fall(0.17, ease.out)(u), color: ['primary','core','primary'], glow: 0.14,
      });
    }
    fx.signal('contact', arrival);
    fx.feel({ at: arrival, shake: 0.1, hitstop: 26 });
    fx.sound('hit', { at: arrival, pitch: 0.72, volume: 0.8 });
  };
}

export default defineEffect({
  id: 'impact.driftwood-pole', title: 'Driftwood hitting a pole', category: 'impact',
  use: 'Place at the waterline where a drifting log knocks against a mooring pole and swings back into the current.',
  find: {
    en: ['drifting wood hitting pole', 'floating log bumps a piling', 'driftwood collision', 'wood striking dock post', 'river debris impact'],
    zh: ['浮木撞桩', '漂流木撞上木杆', '原木撞击码头木桩', '漂木碰撞水花'],
  },
  events: ['hit.light', 'hit.heavy'], kind: 'spray', objects: ['log','pole'],
  timing: 'once', duration, extent: 2.85, extentMax: 3.85, center: [-1, 0.55],
  params: {
    length: { default: 2.06, min: 1.28, max: 2.64, about: 'Length of the floating log in units.' },
    thickness: { default: 0.57, min: 0.4, max: 0.74, about: 'Diameter of the snag at the waterline.' },
    height: { default: 2.38, min: 1.52, max: 2.96, about: 'Height of the post above the water.' },
    drift: { default: 1.47, min: 0.76, max: 2.03, about: 'How far the log travels before contact.' },
    arrival: { default: 0.72, min: 0.48, max: 0.89, about: 'Seconds of drift before the knock and splash.' },
    recoil: { default: 0.92, min: 0.32, max: 1.42, about: 'Strength of the rebound and turn away from the post.' },
    splash: { default: 0.86, min: 0.54, max: 1.16, about: 'Size of the water crown kicked up at contact.' },
    count: { default: 13, min: 5, max: 24, about: 'Number of droplets thrown from the collision.' },
    wake: { default: 1, min: 0.62, max: 1.3, about: 'Thickness of the wake and reach of the trailing ripples.' },
  },
  variants: {
    backwater: { about: 'A small branch eases against a short post in still water.', params: { length: 1.38, thickness: 0.42, arrival: 0.88, height: 1.67, count: 6, splash: 0.57, recoil: 0.35, wake: 0.7 } },
    flood: { about: 'A heavy trunk hits fast and swings wide in a shower of spray.', params: { length: 2.53, thickness: 0.72, arrival: 0.5, splash: 1.13, count: 23, recoil: 1.37, drift: 1.86 }, shake: 1.6 },
    harbor: { about: 'Sunlit cedar strikes a tall weathered piling in blue harbor water.', colors: ['#32bace','#156398','#72e3df','#e4ffff'], parts: { log: { colors: ['#ffcf81','#7e4027','#d78946'] }, pole: { colors: ['#644236','#a5714f','#f1c881'] } }, params: { height: 2.9, wake: 1.23, recoil: 0.6 } },
  },
  build: riverMotion(false), reduced: riverMotion(true),
});
