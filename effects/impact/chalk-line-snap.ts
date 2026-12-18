import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'impact.chalk-line-snap',
  title: 'Chalk line snap',
  category: 'impact',
  use: 'Center on a wall between two fixing points to snap a chalked cord and mark a straight horizontal guide.',
  find: {
    en: ['snapped dust line on wall', 'chalk line snap', 'snap a chalk string', 'powder guideline', 'carpenter marking cord', 'chalk dust imprint'],
    zh: ['墙面弹线', '弹粉线', '弹墨线', '木工放线', '粉尘直线'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1.32, extent: 2.4, extentMax: 3.3,
  kind: 'cord', objects: ['pins', 'cord'],
  params: {
    span: { default: 4, min: 2.5, max: 5.6, about: 'Distance between the two ends of the chalk line.' },
    pull: { default: 0.96, min: 0.42, max: 1.55, about: 'How far the pinched string lifts off the wall.' },
    tension: { default: 0.23, min: 0.14, max: 0.34, about: 'Seconds of tension before the cord hits.' },
    gauge: { default: 0.085, min: 0.052, max: 0.14, about: 'Thickness of the cord and its fastenings.' },
    width: { default: 0.135, min: 0.078, max: 0.21, about: 'Width of the deposited stripe before its dusty fringe.' },
    grains: { default: 72, min: 20, max: 142, about: 'Number of grains kicked loose along the impact line.' },
    kick: { default: 3.6, min: 1.5, max: 5.5, about: 'Launch speed of loose powder on either side of the string.' },
  },
  variants: {
    fineBlue: { about: 'A fine blue guide for a short precision cut.', colors: ['#3487ee', '#174090', '#83caff'],
      params: { span: 2.8, pull: 0.55, gauge: 0.055, width: 0.08, grains: 28, kick: 1.8 } },
    redMasonry: { about: 'A long red construction line with a heavy load of powder for coarse masonry.',
      colors: ['#df4425', '#892a28', '#ff9c62'], params: { span: 5.4, gauge: 0.125, width: 0.2, grains: 130, kick: 5 } },
    quickMark: { about: 'Only the chalk strike and its residue for a scene with its own string.',
      objects: false, speed: 1.35, params: { tension: 0.14, width: 0.16, kick: 2.3 } },
  },
  build(fx) {
    const { span, pull, tension, gauge, width, grains, kick } = fx.p as Record<
      'span' | 'pull' | 'tension' | 'gauge' | 'width' | 'grains' | 'kick', number>;
    const half = span / 2;
    const k = Math.sqrt(fx.intensity);
    const pinch = fx.rand.range(0.42, 0.58);
    const tooth = fx.rand.angle();
    const calm = fx.reduced;
    const height = pull * (calm ? 0.32 : 1);
    const speed = kick * (calm ? 0.35 : 1);
    const thread = gauge * k;
    const stripe = width * k;
    const end = 1.24 - tension;
    const flat = fx.look.solid > 0;
    const cloud = stripe * (flat ? 0.78 : 1.65);
    const fleck = k * (flat ? 0.9 : 1.34);
    const across = (s: number): Vec2 => [(s - 0.5) * span, 0];

    // A broken powder shoulder surrounds a much straighter compressed line.
    const wear = keys([0, 1.24], [0.12, 1], [0.6, 0.95], [0.82, 0.52], [1, 0]);
    const loss = (u: number) => 0.24 * ease.in(Math.max(0, (u - 0.72) / 0.28));
    const ends = { tail: loss, head: (u: number) => 1 - loss(u) };
    const edge = Array.from({ length: 113 }, () => fx.rand.range(0.62, 1.3));
    fx.ribbon({ name: 'imprint', at: tension, dur: end, segments: 112, path: across, ...ends,
      width: u => stripe * wear(u) * 1.45,
      taper: s => edge[Math.round(s * 112)]!,
      color: 'secondary', alpha: flat ? 1 : u => 0.86 * (1 - u ** 4) });
    fx.ribbon({ name: 'imprint', at: tension, dur: end, segments: 84, path: across, ...ends,
      width: u => stripe * wear(u) * 0.79, taper: s => 0.94 + 0.15 * Math.sin(333 * s + tooth),
      color: ['primary', 'accent', 'primary', 'accent', 'primary'], alpha: flat ? 1 : u => 1 - u ** 5 });
    for (let i = 0; i < 16; i++) {
      const x = ((i + fx.rand.next()) / 16 - 0.5) * span * 0.94;
      const y = fx.rand.sign() * stripe * fx.rand.range(0.64, 1.45);
      const length = span * fx.rand.range(0.014, 0.06);
      fx.ribbon({ name: 'residue', at: tension, dur: end * fx.rand.range(0.54, 0.94), segments: 5,
        path: s => [x + length * (s - 0.5), y], width: u => stripe * 0.39 * (1 - u * u),
        taper: s => Math.sin(Math.PI * s), color: i % 2 ? 'primary' : 'secondary' });
    }

    // The two sheets of dust separate at contact; the heavier grit falls back through them.
    for (const side of [-1, 1]) {
      fx.sprites({ name: 'powder', at: tension, emit: 0.036, count: grains * 0.24 * fx.intensity,
        from: { shape: 'line', from: [-half * 0.9, 0], to: [half * 0.9, 0] },
        sprite: 'puff', dir: side * Math.PI / 2, spread: 0.76, speed: [speed * 0.26, speed * 0.75],
        drag: 5.4, gravity: 1.6, life: [0.24, 0.53], size: [cloud * 0.64, cloud * 1.34],
        sizeOver: keys([0, 0.38], [0.24, 1], [0.56, 0.83], [1, 0]), alphaOver: u => 0.78 * (1 - u * u),
        color: side > 0 ? ['core', 'accent', 'primary'] : ['primary', 'secondary'] });
      fx.sprites({ name: 'grit', at: tension, emit: 0.055, count: grains * 0.5 * fx.intensity,
        from: { shape: 'line', from: [-half * 0.95, 0], to: [half * 0.95, 0] },
        sprite: 'mote', dir: side * Math.PI / 2, spread: 0.92, speed: [speed * 0.46, speed],
        drag: 3.8, gravity: 5.2, life: [0.31, 0.72], size: [0.038 * fleck, 0.077 * fleck],
        sizeOver: u => 1 - u * u, alphaOver: u => 1 - u ** 3, color: ['accent', 'primary', 'secondary'] });
    }

    // Two straight runs meet at the pinch. After release the wall stops the cord at zero.
    const cordLife = tension + 0.33;
    const cordPath = (s: number, u: number): Vec2 => {
      const t = u * cordLife - tension;
      const tent = Math.min(s / pinch, (1 - s) / (1 - pinch));
      const lift = t < 0 ? tent * (1 - (1 + t / tension) ** 5)
        : calm ? 0 : Math.sin(Math.PI * s) * 0.34 * Math.abs(Math.sin(t * 23)) * Math.exp(-6 * t);
      return [(s - 0.5) * span, height * lift];
    };
    const release = keys([0, 1], [0.63, 1], [1, 0]);
    fx.ribbon({ name: 'cord', dur: cordLife, path: cordPath, segments: 48,
      width: u => thread * 1.38 * release(u), color: 'secondary' });
    fx.ribbon({ name: 'cord', dur: cordLife, path: cordPath, segments: 64,
      width: u => thread * 0.75 * release(u), taper: s => 0.88 + 0.24 * Math.cos(183 * s + tooth),
      color: ['accent', 'core', 'accent'] });
    for (const side of [-1, 1]) {
      fx.shape(disc, { name: 'pins', dur: cordLife, pos: [side * half, 0], size: u => thread * 1.9 * release(u),
        color: 'secondary', color2: 'core', p: { hole: -0.1, bloom: 0 } });
    }
    fx.sound('hit', { at: tension, pitch: 1.6, volume: 0.5 });
    fx.feel({ at: tension, shake: 0.055 });
  },
});
