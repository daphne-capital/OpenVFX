import { defineEffect, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

type Param = 'width' | 'rise' | 'radius' | 'count' | 'drift' | 'grains' | 'nap';

function release(fx: Fx<Param>, calm: boolean): void {
  const { width, rise, radius, count, drift, grains, nap } = fx.p;
  const n = fx.intensity;
  const lift = rise * (calm ? 0.45 : 1);
  const sway = drift * (calm ? 0.24 : 1);
  const flat = fx.look.solid > 0;
  const r = radius / Math.sqrt(fx.look.chunk);
  const line = (half: number, center = 0) => ({
    shape: 'line' as const, from: [center - half, 0.04] as const, to: [center + half, 0.04] as const,
  });

  // A heel releases the nap from the middle out. Each tuft doubles back like a loop of yarn.
  for (let i = -8; i <= 8; i++) {
    const x = width * i / 8;
    const h = nap * fx.rand.range(0.58, 1.12) * (1 - 0.3 * Math.abs(i / 8));
    const lean = fx.rand.range(-0.05, 0.05) + i * 0.009;
    const spring = keys([0, 0.18], [0.25, calm ? 0.78 : 1.14], [0.42, 0.86], [0.65, 0.94], [1, 0]);
    fx.ribbon({
      name: 'pile', at: Math.abs(i) * 0.012, dur: 0.65, segments: 8,
      path: (s, u) => {
        const loop = 4 * s * (1 - s);
        const up = spring(u);
        return [x + (s - 0.5) * width * 0.14 + loop * (lean + (1 - up) * h), -0.04 + h * up * loop];
      },
      width: keys([0, 0], [0.16, 0.046], [0.55, 0.038], [1, 0]),
      color: i % 3 === 0 ? 'primary' : 'secondary', glow: 0,
    });
  }

  // A thin envelope of dust squeezes sideways before any individual tufts billow up.
  fx.sprites({
    name: 'veil', sprite: 'puff', count: count * n * 0.65, from: line(width * 0.94),
    emit: 0.12, life: [0.48, 0.85], dir: Math.PI / 2, spread: 2.6, speed: [0.15, 0.48],
    drag: 2.8, gravity: -0.42 * lift, rot: [-0.12, 0.12], aspect: [1.8, 2.6],
    size: [r * 0.24, r * 0.44], sizeOver: keys([0, 0.2], [0.25, 1], [0.6, 1.16], [1, 0]),
    alpha: flat ? 0.75 : 0.48, alphaOver: fade(0.1, 0.55), color: ['secondary', 'primary'], glow: 0,
  });

  // Dust caught deeper in the pile trails behind the first pockets and fills their wake.
  fx.sprites({
    name: 'veil', sprite: 'puff', count: 0.55 * count * n, at: 0.18, emit: 0.36,
    from: line(0.56 * width), life: [0.86, 1.54], dir: Math.PI / 2, spread: 1.45,
    speed: [0.24 * lift, 0.66 * lift], gravity: -0.94 * lift, drag: 1.6,
    size: [0.48 * r, (flat ? 0.76 : 1.22) * r], aspect: [1.1, 1.6], rot: [-0.7, 0.7],
    sizeOver: keys([0, 0.1], [0.4, 1], [0.7, 1.18], [1, 0]),
    alphaOver: fade(0.28, 0.58), alpha: flat ? 0.58 : 0.37, glow: 0,
    color: ['secondary', 'primary', 'accent'], wobble: { amp: sway * 0.65, freq: 3 },
  });

  // Separate pockets vent at different speeds. The central one overtakes its shoulders.
  for (const side of [-1, 1, 0]) {
    const high = side === 0;
    const force = high ? 1.32 : side < 0 ? 0.82 : 0.54;
    const x = width * (side * 0.52 + fx.rand.range(-0.09, 0.09));
    fx.sprites({
      name: 'cloud', sprite: 'puff', count: count * n * (high ? 0.44 : 0.28),
      at: high ? 0.03 : side < 0 ? 0.09 : 0.16, emit: 0.3, from: line(0.35 * width, x),
      life: high ? [1.3, 1.94] : [1.04, 1.7], dir: Math.PI / 2 - side * 0.36, spread: 1.12,
      speed: [0.38 * lift, (high ? 1.42 : 1.04) * lift], drag: 1.65, gravity: -0.92 * lift * force,
      wobble: { amp: sway, freq: 2.6 }, rot: [-0.5, 0.5], spin: [-2 * sway, 2 * sway],
      size: [0.46 * r, (flat ? 0.86 : 1.38) * r], aspect: [1.02, 1.3],
      sizeOver: keys([0, 0.16], [0.29, 0.93], [0.56, flat ? 1.08 : 1.27], [0.82, flat ? 0.52 : 1.03], [1, 0]),
      alpha: flat ? 0.76 : 0.5, alphaOver: fade(0.2, 0.57), glow: 0,
      color: high ? ['primary', 'accent', 'secondary'] : ['secondary', 'primary', 'accent'],
    });
  }

  fx.sprites({
    name: 'lint', sprite: 'mote', from: line(width), count: grains * n * 0.34, at: 0.03,
    emit: 0.22, life: [0.6, 1.2], dir: Math.PI / 2, spread: 1.9, speed: [0.85 * lift, 1.75 * lift],
    gravity: 1.15 * lift, drag: 1.2, wobble: { amp: sway * 0.52, freq: 4 },
    rot: [0, Math.PI], spin: [-8 * sway, 8 * sway], aspect: [1.7, 3.2], size: [0.024, 0.045],
    color: ['accent', 'secondary'], glow: 0, alphaOver: fade(0.1, 0.44),
    sizeOver: keys([0, 0.4], [0.2, 1], [0.72, 0.84], [1, 0]),
  });
  fx.sprites({
    name: 'motes', sprite: 'mote', from: line(width * 0.9), count: grains * n,
    at: 0.06, emit: 0.4, life: [1.12, 1.88], dir: Math.PI / 2, spread: 1.55,
    speed: [0.58 * lift, 1.48 * lift], gravity: -0.5 * lift, drag: 1.38,
    wobble: { amp: sway * 1.2, freq: 3.2 }, size: [0.032, 0.073],
    sizeOver: keys([0, 0.4], [0.28, 1], [0.69, 0.78], [1, 0]),
    alphaOver: fade(0.12, 0.48), glow: 0.08, color: ['primary', 'core', 'accent'],
  });
  fx.sound('whoosh', { volume: 0.14, pitch: 0.76 });
}

export default defineEffect({
  id: 'smoke.carpet-dust', title: 'Carpet dust', category: 'smoke',
  use: 'Place at a footfall on a rug to let a soft cloud of dust and loose lint rise from the springing pile.',
  find: {
    en: ['soft carpet dust cloud rising', 'rug dust puff', 'dusty carpet footstep', 'floating lint', 'dust lifting from fabric'],
    zh: ['地毯扬尘', '踩地毯灰尘升起', '绒毛飘起', '轻柔尘雾'],
  },
  events: ['footstep'], timing: 'once', duration: 2.4, kind: 'vapour', objects: ['pile'],
  extent: 1.78, center: [0, 0.78], extentMax: 2.55,
  params: {
    width: { default: 0.92, min: 0.48, max: 1.32, about: 'Half the width of the disturbed patch.' },
    rise: { default: 1.15, min: 0.65, max: 1.65, about: 'Strength of the updraft through the released dust.' },
    radius: { default: 0.38, min: 0.23, max: 0.52, about: 'Radius of the larger pockets of dust.' },
    count: { default: 24, min: 12, max: 40, about: 'Number of puffs in the rising cloud.' },
    drift: { default: 0.16, min: 0.04, max: 0.32, about: 'Sideways meander of dust and tumbling lint.' },
    grains: { default: 44, min: 16, max: 76, about: 'Number of individual motes, with loose fibres in proportion.' },
    nap: { default: 0.2, min: 0.1, max: 0.36, about: 'Height of the yarn loops as the carpet springs back.' },
  },
  variants: {
    underwater: {
      about: 'Slow blue-green silt rises in broad folds from a disturbed seabed.',
      colors: ['#79bdb5', '#406f83', '#cbe6c5'], speed: 0.58, parts: { pile: { off: true }, lint: { off: true } },
      params: { count: 36, radius: 0.5, drift: 0.29, rise: 1.4, grains: 62 },
    },
    slipper: {
      about: 'A quiet, narrow puff under a slipper leaves just a few motes behind.',
      scale: 0.72, speed: 1.28, params: { width: 0.56, count: 14, grains: 20, rise: 0.85, nap: 0.12 },
    },
    rugBeater: {
      about: 'A hard tap on a wide rug shakes loose a high fan of ochre dust and lint.',
      colors: ['#daa365', '#90533c', '#ffe7a8'], params: { width: 1.24, rise: 1.58, grains: 74, nap: 0.31 },
    },
  },
  build(fx) { release(fx, false); },
  reduced(fx) { release(fx, true); },
});
