import { defineEffect, ease, fall, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'energy.rope-shatter',
  title: 'Energy rope shatter',
  category: 'energy',
  use: 'Place at the midpoint of a broken energy tether with its two anchors along the local x axis.',
  find: {
    en: ['crackling energy rope shattering', 'electric tether snap', 'break a braided lightning cord', 'power cable splitting into sparks', 'sever magic leash'],
    zh: ['电光能量绳碎裂', '闪电绳索断裂', '魔法束缚破碎', '电弧绳崩断'],
  },
  events: ['hit.heavy'],
  kind: 'cord',
  objects: [],
  elemental: true,
  timing: 'once',
  duration: 0.96,
  extent: 2.9,
  extentMax: 3.9,
  params: {
    length: { default: 4.4, min: 2.8, max: 5.8, about: 'Distance between the two ends of the tether.' },
    width: { default: 0.13, min: 0.085, max: 0.2, about: 'Thickness of each twisted strand.' },
    sag: { default: 0.55, min: 0.14, max: 1, about: 'Bow in the slack line before it pulls tight.' },
    turns: { default: 5, min: 3, max: 7, about: 'Full twists of the two live wires along the rope.' },
    charge: { default: 0.29, min: 0.2, max: 0.38, about: 'Seconds of tension before the centre splits.' },
    arcHeight: { default: 0.44, min: 0.22, max: 0.72, about: 'Reach of the jagged arcs jumping off the braid.' },
    count: { default: 26, min: 12, max: 50, about: 'Number of hot sparks ejected at the centre split.' },
    speed: { default: 6.5, min: 3.5, max: 9, about: 'Launch speed of the fragments at the split.' },
  },
  variants: {
    tripwire: { about: 'A short taut red tripwire snaps with a quick spray of fine sparks.', colors: ['#ff423f', '#ac143c', '#ffae49'], params: { length: 3.2, sag: 0.16, width: 0.09, charge: 0.2, count: 15 }, speed: 1.3 },
    thunderHawser: { about: 'A heavy storm cable winds up slowly and erupts in long violet forks.', colors: ['#984cff', '#5141d4', '#4deaff'], params: { width: 0.19, arcHeight: 0.71, charge: 0.37, turns: 3, count: 45 }, speed: 0.85 },
    spiritThread: { about: 'A loose green spirit thread unwinds into a slow drift of fragments.', colors: ['#40ffac', '#12878d', '#deff88'], params: { sag: 0.96, speed: 3.7, turns: 7, width: 0.1 }, parts: { sparks: { off: true } } },
  },
  build(fx) {
    const { length, width, sag, turns, charge, arcHeight, count, speed } = fx.p;
    const half = length / 2;
    const winding = Math.PI * turns;
    const weight = width * Math.sqrt(fx.intensity);
    const life = charge + 0.28;
    const phase = fx.rand.range(0, 1) * 2 * Math.PI;
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    const opening = (t: number) => ease.outCubic(clamp((t - charge) / 0.28));
    // Keep the break at the origin. The anchors lift under tension, then the free ends kick apart.
    const spine = (s: number, t: number, side: number) => {
      const tight = clamp(t / charge);
      const recoil = opening(t);
      return sag * s * s * (1 - 0.88 * tight) + Math.sin(phase + 20 * t + 5 * s) * 0.045 * (1 - s)
        + side * 0.52 * Math.sin(Math.PI * recoil) * (1 - s);
    };
    for (const side of [-1, 1]) {
      const end = (u: number) => opening(u * life);
      const taper = (s: number) => 1 - 0.75 * Math.pow(s, 8);
      const line = (s: number, t: number, strand: number): [number, number] => [
        side * half * s,
        spine(s, t, side) + strand * weight * Math.sin(side * winding * s + phase + 9 * t),
      ];
      for (const strand of [0, -1, 1]) {
        fx.ribbon({
          name: strand === 0 ? 'cable' : 'braid', dur: life, tail: end, head: 1,
          path: (s, u) => line(s, u * life, strand), taper,
          width: u => weight * (strand === 0 ? 2.3 : 0.92) * (1 - end(u) * 0.9),
          color: strand === 0 ? 'secondary' : strand === 1 ? 'primary' : 'accent',
          glow: strand === 0 ? 0.08 : 0.55,
        });
      }
      // A short circuit leaps from turn to turn, changing its elbows as the wire tightens.
      for (let i = 0; i < 3; i++) {
        const root = i * 0.29 + 0.025;
        const sign = (i % 2 ? -1 : 1) * side;
        const seed = fx.rand.range(0, 1) * 6;
        const dur = charge + 0.035 + i * 0.042;
        fx.ribbon({
          name: 'arcs', dur, color: ['primary', 'core', 'accent'], glow: 0.8,
          width: u => weight * 0.68 * (1 - clamp((u - 0.82) / 0.18)),
          taper: s => 0.45 + 0.55 * Math.sin(Math.PI * s),
          path: (s, u) => {
            const t = u * dur;
            const front = opening(t);
            const x = front + (1 - front) * (root + 0.31 * s);
            const flicker = Math.floor(t * 21 + seed);
            const corner = (n: number) => (n % 2 ? 1 : -1) * (0.6 + 0.4 * Math.sin(n * 2.7 + flicker * 8.2 + seed));
            const j = Math.floor(s * 8);
            const f = s * 8 - j;
            const jag = corner(j) * (1 - f) + corner(j + 1) * f;
            return [side * half * x, spine(x, t, side) + sign * arcHeight * Math.sin(Math.PI * s) * (0.74 + 0.6 * jag)];
          },
        });
      }
      for (let i = 0; i < 4; i++) {
        const s = (i + 0.4) / 4;
        const at = charge + 0.28 * (1 - Math.cbrt(1 - s));
        const kick = (i % 2 ? -side : side) * fx.rand.range(0.65, 1.2);
        const twist = fx.rand.range(1.7, 4.3) * kick;
        const y = spine(s, at, side);
        fx.ribbon({
          name: 'splinters', at, dur: 0.31, color: [i % 2 ? 'accent' : 'primary', 'secondary'], glow: 0.45,
          width: u => weight * 1.6 * (1 - u * u), taper: v => 1 - Math.abs(v - 0.32) / (v < 0.32 ? 0.32 : 0.68),
          path: (v, u) => {
            const travel = ease.outCubic(u);
            const axis = (v - 0.5) * half * 0.26 * (1 - u);
            return [side * (s * half + axis * Math.cos(twist * u) + 0.24 * travel),
              y + axis * Math.sin(twist * u) + kick * travel * speed * 0.17];
          },
        });
      }
    }
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: charge, count: count * fx.intensity,
      life: [0.15, 0.39], speed: [speed * 0.67, speed * 1.55], drag: 4.4, gravity: -4,
      size: [0.045, 0.095], aspect: [2, 5], sizeOver: fall(0.17), color: ['core', 'accent', 'primary'], glow: 0.9,
    });
    for (const slope of [-1, 1]) {
      fx.ribbon({
        name: 'fracture', at: charge - 0.04, dur: 0.2, color: ['accent', 'core', 'primary'], glow: 0.9,
        width: keys([0, 0], [0.24, weight * 1.85], [1, 0]), taper: s => 1 - Math.abs(2 * s - 1),
        path: (s, u) => [(s - 0.5) * slope * arcHeight * 1.4, (s - 0.5) * arcHeight * 5 * ease.outCubic(u)],
      });
    }
    fx.signal('snap', charge);
    fx.sound('hit', { at: charge });
    fx.feel({ at: charge, shake: 0.14 });
  },
});
