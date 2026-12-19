import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';

export default defineEffect({
  id: 'muzzle.bowstring-fray',
  title: 'Bowstring shedding fibers',
  category: 'muzzle',
  use: 'Place at the resting nock of a worn bow facing along the shot as loose strands tear out of its serving on release.',
  find: {
    en: ['bowstring shedding fibers on release', 'frayed bow string', 'archery shot shedding threads', 'bowstring serving unravels', 'worn bow twang', 'bowstring fibres flying off'],
    zh: ['松弦时弓弦掉纤维', '弓弦起毛', '射箭时弓弦散丝', '弓弦缠线松脱'],
  },
  events: ['attack.shoot'],
  timing: 'once', duration: 0.76, extent: 1.8, extentMax: 2.25,
  kind: 'cord', objects: ['limbs', 'grip', 'string', 'serving'],
  params: {
    span: { default: 1.52, min: 1.12, max: 1.88, about: 'Distance from the grip to each tip along the string.' },
    draw: { default: 1.2, min: 0.68, max: 1.55, about: 'Distance the nocking point travels to brace height.' },
    snap: { default: 0.135, min: 0.095, max: 0.21, about: 'Seconds before the string first straightens.' },
    gauge: { default: 0.063, min: 0.042, max: 0.096, about: 'Thickness of the cord and the threads pulled out of it.' },
    count: { default: 9, min: 4, max: 14, about: 'Number of long strands that peel off the serving.' },
    length: { default: 0.55, min: 0.32, max: 0.78, about: 'Length of the curled free ends.' },
    spread: { default: 0.95, min: 0.48, max: 1.25, about: 'How far the torn strands fan away from the nock.' },
    curl: { default: 0.075, min: 0.025, max: 0.14, about: 'Depth of the bends in each unwinding fiber.' },
  },
  variants: {
    waxed: { about: 'A tight waxed string loses just a few short snags.', params: { count: 4, length: 0.34, spread: 0.55, curl: 0.035 }, colors: ['#ab703a', '#643321', '#ffd376'] },
    unraveling: { about: 'A thick old cord throws a wide tangle of kinked threads in slow motion.', params: { gauge: 0.083, count: 13, length: 0.74, curl: 0.13, spread: 1.19 }, speed: 0.76 },
    shortbow: { about: 'A compact hunting bow flicks stiff fibers from a stout cord on a shallow draw.', params: { span: 1.2, draw: 0.8, snap: 0.10, gauge: 0.081, curl: 0.028 }, speed: 1.25, colors: ['#258578', '#68428c', '#db772c'] },
  },
  build(fx) {
    const { span, draw, snap, gauge, count, length, spread, curl } = fx.p as Record<
      'span' | 'draw' | 'snap' | 'gauge' | 'count' | 'length' | 'spread' | 'curl', number>;
    const calm = fx.reduced === true;
    const pressure = Math.sqrt(fx.intensity);
    const weight = pressure * (fx.look.theme.pixel > 0 ? 1.35 : 1);
    const width = gauge * weight;
    const pull = draw * (calm ? 0.45 : 1);
    const throwRange = spread * (calm ? 0.48 : 1);
    const body = 0.6;
    const vanish = keys([0, 1], [0.58, 1], [0.8, 0.58], [1, 0]);
    const tense = (t: number) => 1 - ease.in(Math.min(1, t / snap));
    const tip = (t: number) => -0.22 * pull * tense(t);
    const height = (t: number) => span * (1 - 0.09 * tense(t));
    const nock = (t: number) => {
      if (t < snap) return -pull * tense(t);
      const age = t - snap;
      return calm ? 0 : pull * 0.23 * Math.sin(age * 47) * Math.exp(-age * 13);
    };
    const grip = span * 0.5;
    // The limb tips open as the string straightens. All wraps share the same moving contact.
    const cord = (s: number, t: number): Vec2 => {
      const distance = Math.abs(s);
      return [nock(t) * (1 - distance) + tip(t) * distance, s * height(t)];
    };
    for (const side of [-1, 1]) {
      const limb = (s: number, u: number): Vec2 => {
        const t = u * body;
        const bend = s * s * (1.36 - 0.36 * s);
        return [grip + (tip(t) - grip) * bend + span * 0.054 * Math.sin(2 * Math.PI * s), side * height(t) * s];
      };
      fx.ribbon({ name: 'limbs', dur: body, path: limb, segments: 22,
        width: u => 0.107 * span * weight * vanish(u), taper: s => 0.95 - 0.51 * s + 0.18 * Math.sin(Math.PI * s),
        color: ['secondary', 'primary', 'primary', 'secondary'] });
      fx.ribbon({ name: 'string', dur: body, segments: 12, path: (s, u) => cord(side * s, u * body),
        width: u => 1.1 * width * vanish(u), taper: () => 1, color: ['secondary', 'accent', 'secondary'] });
      fx.ribbon({ name: 'serving', dur: body, segments: 4, path: (s, u) => cord(side * 0.142 * s, u * body),
        width: u => width * 1.75 * vanish(u), taper: s => 1 - 0.28 * s, color: ['accent', 'primary', 'secondary'] });
      for (const direction of [-1, 1]) {
        const snag = fx.rand.range(0.28, 0.54) * length;
        fx.ribbon({ name: 'fringe', at: snap, dur: body - snap, segments: 9,
          path(s, u) {
            const [x, y] = cord(side * (direction > 0 ? 0.11 : 0.065), snap + u * (body - snap));
            const tipLength = s * snag * ease.out(Math.min(1, u * 5));
            return [x + direction * tipLength * 0.65, y + side * (tipLength + curl * s * Math.sin(6 * s + u * 4))];
          },
          width: u => width * 0.84 * vanish(u), taper: s => 1 - s * 0.84, color: ['primary', 'accent'] });
      }
    }
    fx.ribbon({ name: 'grip', dur: body, segments: 8,
      path: s => [grip, (s - 0.5) * span * 0.35], width: u => span * 0.146 * weight * vanish(u),
      color: ['accent', 'secondary', 'secondary', 'secondary', 'accent'] });

    // Untwist from staggered points along the wrap, then carry the crimp of the braid into flight.
    const strands = Math.max(2, Math.round(count * pressure * (calm ? 0.65 : 1)));
    for (let i = 0; i < strands; i++) {
      const side = i % 2 ? -1 : 1;
      const back = i % 3 !== 0;
      const root = side * fx.rand.range(0.025, 0.146);
      const at = snap * fx.rand.range(0.59, 0.95);
      const detach = snap + fx.rand.range(0.024, 0.093);
      const dur = fx.rand.range(0.34, 0.445) + detach - at;
      const reach = length * fx.rand.range(0.63, 1.08);
      const angle = fx.rand.range(0.22, 1.31);
      const dx = (back ? -1 : 1) * Math.cos(angle);
      const dy = side * Math.sin(angle);
      const distance = throwRange * fx.rand.range(0.48, 1.06);
      const phase = fx.rand.range(0, 6.28);
      const thickness = width * fx.rand.range(0.92, 1.48);
      const [x, y] = cord(root, detach);
      fx.ribbon({ name: 'fibers', at, dur, segments: 14,
        path(s, u) {
          const t = at + dur * u;
          const air = Math.max(0, (t - detach) / (at + dur - detach));
          const travel = distance * ease.outCubic(air);
          const [rx, ry] = t < detach ? cord(root, t) : [x, y];
          const unravel = ease.out(Math.min(1, u * 4));
          const run = travel + s * reach * unravel;
          const kink = curl * Math.sin(s * 8 + phase + air * (calm ? 1 : 5)) * s * unravel;
          return [rx + dx * run - dy * kink, ry + dy * run + dx * kink];
        },
        width: u => thickness * (1 - u ** 3), taper: s => 0.86 + 0.32 * Math.sin(Math.PI * s) - 0.6 * s,
        tail: u => ease.in(Math.max(0, (u - 0.48) / 0.52)),
        color: i % 3 === 1 ? ['accent', 'primary', 'secondary'] : ['primary', 'accent', 'primary'],
      });
    }
    fx.sprites({ name: 'lint', at: snap, from: { shape: 'box', w: gauge, h: span * 0.28 },
      count: count * 1.6 * fx.intensity, sprite: 'shard', life: [0.24, 0.48],
      dir: Math.PI, spread: 3.8, speed: [2 * throwRange, 5.4 * throwRange], drag: 4.2, gravity: 3.8,
      size: [gauge * 0.32, gauge * 0.6], aspect: [2.3, 4.3], spin: [-9, 9],
      sizeOver: u => 1 - u * u, color: ['core', 'accent', 'primary'] });
    fx.sound('shoot', { at: snap * 0.68, volume: 0.53, pitch: 1.36 });
    fx.sound('whoosh', { at: snap, volume: 0.27, pitch: 1.72 });
    fx.feel({ at: snap, shake: 0.055 });
  },
});
