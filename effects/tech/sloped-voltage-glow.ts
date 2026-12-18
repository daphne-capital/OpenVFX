import { defineEffect, ease, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'tech.sloped-voltage-glow',
  title: 'Sloped voltage glow',
  category: 'tech',
  use: 'Place at the midpoint of an electrified edge when a surge runs uphill and throws off sparks.',
  find: {
    en: ['sloped voltage glow with sparks', 'diagonal electric surge', 'sparking inclined edge', 'slanted power arc', 'high voltage streak'],
    zh: ['倾斜电压辉光与火花', '斜向电流', '带电斜坡', '高压电弧火花', '斜线放电'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 0.82,
  extent: 2.55,
  extentMax: 3.65,
  kind: 'glow',
  objects: [],
  elemental: true,
  params: {
    length: { default: 4.4, min: 2.8, max: 5.6, about: 'Length of the charged edge in world units.' },
    slope: { default: 0.56, min: 0.22, max: 1.22, about: 'Inclination above the horizontal in radians.' },
    width: { default: 0.24, min: 0.15, max: 0.36, about: 'Thickness of the luminous sheath around the current.' },
    arcHeight: { default: 0.36, min: 0.2, max: 0.56, about: 'How far stray discharges fork away from the edge.' },
    count: { default: 10, min: 4, max: 18, about: 'Sparks launched at each of the three contacts.' },
    speed: { default: 5, min: 2.6, max: 7.2, about: 'Initial speed of the fastest ejected sparks.' },
    travel: { default: 0.24, min: 0.13, max: 0.34, about: 'Seconds the surge takes to reach the high end.' },
  },
  variants: {
    shortCircuit: { about: 'A short, hefty flash with long forks for a blown fuse.', params: { length: 2.9, width: 0.34, arcHeight: 0.52, travel: 0.14 }, colors: ['#ff7935', '#b91f62', '#ffdf59'] },
    liveRail: { about: 'A long shallow streak with fine spray for a charged rail.', params: { slope: 0.25, length: 5.4, count: 16, width: 0.17 }, colors: ['#40edff', '#414bdc', '#9bffdb'] },
    highTension: { about: 'A steep, slow surge with sparse quick sparks for a power spike.', params: { slope: 1.1, travel: 0.33, count: 5, speed: 7 }, colors: ['#be69ff', '#582ac7', '#ff83bc'] },
  },
  build(fx) {
    const { length, slope, width, arcHeight, count, speed, travel } = fx.p as Record<'length' | 'slope' | 'width' | 'arcHeight' | 'count' | 'speed' | 'travel', number>;
    const k = Math.sqrt(fx.intensity);
    const c = Math.cos(slope), s = Math.sin(slope);
    const point = (t: number, h: number): [number, number] => {
      const x = (t - 0.5) * length;
      return [c * x - s * h, s * x + c * h];
    };
    const phase = fx.rand.range(0, Math.PI * 2);
    const soft = fx.look.edge > 0.2;
    const dur = 0.64;
    const head = (u: number) => Math.min(1, 0.06 + u * dur / travel);
    const tail = (u: number) => ease.outCubic(Math.max(0, (u - 0.64) / 0.36));
    const charge = keys([0, 0.28], [0.13, 1], [0.45, 0.9], [0.65, 0.68], [1, 0]);
    const band = (t: number, u: number) => point(t, 0.016 * Math.sin(phase + t * 25 - u * 14));
    const taper = (t: number) => 0.2 + 0.8 * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.45);
    fx.ribbon({ name: 'sheath', dur, path: band, head, tail, taper,
      width: u => width * k * (soft ? 2.4 : 1.35) * charge(u),
      color: ['secondary', 'primary', 'secondary'], alpha: soft ? 0.36 : 1, glow: 0.55 });
    fx.ribbon({ name: 'current', dur, path: band, head, tail, taper,
      width: u => width * k * 0.85 * charge(u), color: ['primary', 'accent', 'primary'], glow: 0.68 });
    fx.ribbon({ name: 'current', dur, path: band, head, tail, taper,
      width: u => width * k * 0.32 * charge(u), color: 'core', glow: 0.9 });

    // Short, angular bridges lift off the conductor and return to it.
    for (let i = 0; i < 5; i++) {
      const side = i % 2 ? -1 : 1;
      const start = 0.02 + i * 0.145 + fx.rand.range(0, 0.04);
      const span = fx.rand.range(0.24, 0.34);
      const height = arcHeight * side * fx.rand.range(0.72, 1.15);
      const offsets = [0, 0.52, 0.36, 1, 0.65, 0.76, 0.18, 0.29, 0];
      fx.ribbon({ name: 'forks', at: travel * (start + span * 0.5), dur: 0.32,
        path: (t, u) => {
          const j = Math.min(7, Math.floor(t * 8));
          const h = offsets[j]! + (offsets[j + 1]! - offsets[j]!) * (t * 8 - j);
          return point(start + span * t, height * h * (0.84 + 0.16 * Math.sin(phase + t * 14 + 8 * u)));
        },
        head: u => Math.min(1, 0.5 + (0.06 + u * 0.32 / travel) / span), tail: 0,
        width: u => (soft ? 0.089 : 0.11) * k * Math.sin(Math.PI * Math.sqrt(u)),
        taper: t => 1.2 - 0.9 * t, color: ['accent', 'primary', 'core'], glow: 0.78 });
    }
    for (let i = 0; i < 3; i++) {
      const contact = 0.14 + i * 0.35 + fx.rand.range(-0.045, 0.045);
      const at = travel * contact;
      const origin = point(contact, 0);
      fx.sprites({ name: 'sparks', at, count: count * fx.intensity, emit: 0.075,
        sprite: 'spark', from: { shape: 'point', at: origin }, life: [0.18, 0.39],
        dir: slope + (i === 1 ? -1 : 1) * Math.PI / 2, spread: 2.7,
        speed: [speed * 0.52, speed], gravity: 6, drag: 2.4,
        size: soft ? [0.055, 0.09] : [0.05, 0.08], aspect: [2.4, 4.1], sizeOver: u => (0.6 + 0.4 * Math.min(1, u * 5)) * (1 - u ** 1.5),
        color: ['core', 'accent', 'primary', 'secondary'], glow: 0.86 });
    }
    fx.feel({ shake: 0.065 });
    fx.sound('hit', { volume: 0.42 });
  },
});
