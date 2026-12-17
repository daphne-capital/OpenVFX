import { defineEffect, ease, fall, keys, ramp, type Fx } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { dinnerFork } from '../../shapes/falling-fork.ts';

type Controls = 'length' | 'height' | 'lean' | 'count' | 'speed' | 'sparkSize' | 'flashSize';

function drop(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const at = 0.36;
  const k = Math.sqrt(fx.intensity);
  const reach = calm ? 0.32 : 1;
  const tilt = p.lean * reach;
  // Pivot on the teeth as the handle oscillates after the strike.
  const angle = (u: number) => u < 0.45
    ? tilt * (1 - u / 0.45)
    : -tilt * 0.48 * Math.sin((u - 0.45) * 34) * Math.exp(-9 * (u - 0.45));
  const scale = keys([0,0.32],[0.12,1],[0.72,1],[0.9,0.73],[1,0]);
  const half = (u: number) => scale(u) * p.length * 0.5;
  fx.shape(dinnerFork, {
    name: 'fork', dur: 0.8,
    pos: u => {
      const fallTime = Math.min(1, u / 0.45);
      const h = p.height * reach * (1 - fallTime * fallTime);
      const pivot = half(u) * 0.918;
      return [-pivot * Math.sin(angle(u)), h + pivot * Math.cos(angle(u))];
    },
    size: [u => half(u) * 0.46, half], rot: angle,
    color: 'primary', color2: 'secondary', color3: 'accent',
    p: { shine: ramp(1,-1.3) },
  });
  const flash = p.flashSize * k * (calm ? 0.7 : 1);
  fx.shape(burst, {
    name: 'strike', at, dur: 0.19, size: ramp(flash * 0.62, flash, ease.outCubic),
    color: 'accent', color2: 'core', rot: fx.rand.angle(), glow: 0.65,
    p: { spikes: 7, inner: ramp(0.46,0.09), sharp: 1.8, jitter: 0.4 }, alpha: fall(0.25),
  });
  fx.shape(ring, {
    name: 'ripple', space: 'ground', at: at + 0.035, dur: 0.27,
    size: [flash * 1.9, flash * 0.73], color: 'secondary', color2: 'accent',
    p: { radius: ramp(0.17,0.72,ease.outCubic), width: ramp(0.165,0.014) }, alpha: fall(0.32),
  });
  for (const side of [-1,1]) {
    const v = p.speed * reach;
    fx.sprites({
      name: 'sparks', at, emit: 0.046, sprite: 'spark', count: 0.5 * p.count * fx.intensity,
      dir: Math.PI / 2 - side * 0.98, spread: 1.25, life: [0.24,0.46],
      speed: [0.52 * v, v], drag: 4.8, gravity: 6 * reach,
      size: [0.77 * p.sparkSize,1.2 * p.sparkSize], aspect: [2,4.2],
      color: ['core','accent','primary'], sizeOver: fall(0.38), glow: 1,
    });
  }
  fx.sprites({
    name: 'cinders', at: at + 0.04, sprite: 'mote', count: p.count * 0.7 * fx.intensity,
    dir: Math.PI / 2, spread: 2.9, life: [0.3,0.54], gravity: 8 * reach,
    speed: [p.speed * 0.25 * reach,p.speed * 0.64 * reach], drag: 2.8,
    size: [p.sparkSize * 0.6,p.sparkSize], sizeOver: fall(0.25), color: ['accent','secondary'], glow: 0.8,
  });
  fx.feel({ at, shake: 0.1, hitstop: 24 });
  fx.sound('hit', { at, pitch: 1.45, volume: 0.6 });
  fx.sound('coin', { at: at + 0.025, pitch: 1.35, volume: 0.44 });
}

export default defineEffect({
  id: 'impact.falling-fork',
  title: 'Falling fork',
  category: 'impact',
  use: 'Place at the landing point of a falling utensil to throw sparks when its teeth strike the floor.',
  find: {
    en: ['falling utensil with spark burst', 'dropped fork', 'cutlery impact', 'silverware sparks'],
    zh: ['餐叉掉落', '餐具落地火花', '叉子撞击'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1, extent: 2.25, extentMax: 3.05, center: [0,1.12],
  kind: 'spray', objects: ['fork'],
  params: {
    length: { default: 1.8, min: 1.25, max: 2.15, about: 'Overall fork length before tapering the tips.' },
    height: { default: 1.45, min: 0.52, max: 2, about: 'Distance the teeth travel down to the strike.' },
    lean: { default: 0.57, min: -0.86, max: 0.86, about: 'Initial tilt of the handle in radians.' },
    count: { default: 22, min: 8, max: 42, about: 'Number of sparks scattered to both sides.' },
    speed: { default: 10, min: 5, max: 13, about: 'Launch speed of the fastest sparks.' },
    sparkSize: { default: 0.086, min: 0.052, max: 0.13, about: 'Half width of the thickest sparks.' },
    flashSize: { default: 0.72, min: 0.38, max: 1.03, about: 'Radius of the star at the point of impact.' },
  },
  variants: {
    silver: {
      about: 'Use a cool silver dessert fork and a short flicker of sparks for a small table accident.',
      colors: ['#afdfff','#4e6ca7','#ffffff'], params: { length: 1.3, count: 10, speed: 6, lean: -0.76 },
      parts: { ripple: { off: true } },
    },
    molten: {
      about: 'A hot carving fork showers the kitchen with orange sparks for a heavy blow.',
      colors: ['#ff9733','#c03021','#fff091'], params: { length: 2, count: 38, speed: 12, flashSize: 1 },
    },
    enchanted: {
      about: 'A purple fork hangs low and lands slowly in a spray of thick mint sparks.',
      colors: ['#9a61ff','#42309b','#77ffc9'], speed: 0.72,
      params: { height: 0.64, lean: -0.15, sparkSize: 0.125, count: 13 },
    },
  },
  build(fx) { drop(fx,false); },
  reduced(fx) { drop(fx,true); },
});
