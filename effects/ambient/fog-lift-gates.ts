import { clamp01, defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { gateLeaves, liftingBank } from '../../shapes/fog-lift-gates.ts';

type Controls = 'span' | 'height' | 'bars' | 'arch' | 'liftTime' | 'curl' | 'depth' | 'weight';

function build(fx: Fx<Controls>): void {
  const { span, height, bars, arch, liftTime, curl, depth, weight } = fx.p as Record<Controls, number>;
  const still = fx.reduced;
  const flat = fx.look.solid > 0;
  const phase = fx.rand.range(0, 6.28);
  const breeze = fx.rand.range(0.84, 1.48) * (still ? 0.14 : 1);
  const strength = Math.sqrt(fx.intensity);
  const end = fx.duration - 0.12;
  const rise = (u: number) => clamp01((u * end - 0.15) / liftTime);
  const level = (u: number) => {
    const t = rise(u);
    return -0.82 + 1.99 * t * (1 + 0.52 * (1 - t) * (2 * t - 1));
  };
  const front = { phase, level, drift: (u: number) => breeze * rise(u), curl: still ? curl * 0.3 : curl };
  const size = [span * strength, height * strength] as const;
  const leave = keys([0, -1], [0.78, -1], [0.96, 0.93], [1, 1]);
  const alpha = flat ? keys([0, 1], [0.96, 1], [1, 0]) : keys([0, 1], [0.78, 1], [0.97, 0], [1, 0]);
  const metal = { ...front, bars: Math.round(bars), arch, weight, leave };
  fx.shape(gateLeaves, {
    name: 'gates', dur: end, size, color: 'secondary', color2: 'primary', color3: 'accent',
    alpha, p: { ...metal, piers: 0 },
  });
  fx.shape(gateLeaves, {
    name: 'pillars', dur: end, size, color: 'secondary', color2: 'primary', color3: 'accent',
    alpha, p: { ...metal, piers: 1 },
  });
  // Sample the same time as the ironwork even though the fog ends earlier.
  const fogEnd = liftTime + 0.15;
  const fogT = (u: number) => u * fogEnd / end;
  fx.shape(liftingBank, {
    name: 'fog', dur: fogEnd, size, color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: keys([0, 0], [0.09, 1], [0.7, 1], [1, 0]),
    p: { ...front, level: (u) => level(fogT(u)), drift: (u) => front.drift(fogT(u)), depth, veil: 1 },
  });
  fx.signal('revealed', 0.15 + liftTime * 0.84);
  fx.sound('sweep', { at: 0.12, pitch: 0.67, volume: 0.38 });
}

export default defineEffect({
  id: 'ambient.fog-lift-gates',
  title: 'Gates emerging from fog',
  category: 'ambient',
  use: 'Center on a hidden entrance to reveal two arched iron gates as the fog lifts from their feet.',
  find: {
    en: ['gates appearing as fog lifts', 'iron gates emerging from mist', 'fog clears to reveal an entrance', 'hidden gate reveal', 'mist lifting over gateposts'],
    zh: ['雾气升起露出大门', '薄雾散去显出铁门', '雾中浮现的双扇门', '隐藏入口显现'],
  },
  events: ['level.start', 'scene.change'],
  timing: 'once', duration: 3.2, extent: 2.8, extentMax: 3.45,
  kind: 'fog', objects: ['gates', 'pillars'], elemental: true,
  params: {
    span: { default: 2.8, min: 2, max: 3.45, about: 'Half-width of the bank framing the two leaves.' },
    height: { default: 2.45, min: 1.8, max: 3.15, about: 'Vertical scale of the posts and lifting mist.' },
    bars: { default: 5, min: 3, max: 7, about: 'Number of spearhead intervals across each gate leaf.' },
    arch: { default: 0.25, min: 0.08, max: 0.36, about: 'Rise of the rails from the hinges to the center.' },
    liftTime: { default: 1.88, min: 1.28, max: 2.36, about: 'Seconds for the bottom of the fog to clear the gate.' },
    curl: { default: 0.12, min: 0.035, max: 0.22, about: 'Size of the rolling curls along the clearing edge.' },
    depth: { default: 0.94, min: 0.55, max: 1.15, about: 'Thickness of the mist in front of the entrance.' },
    weight: { default: 1, min: 0.76, max: 1.4, about: 'Thickness of the ironwork and width of its spearheads.' },
  },
  variants: {
    estate: { about: 'A broad gilded estate entrance under slow banks of dawn mist.', colors: ['#9cc7cb', '#264461', '#ffcd78'], params: { span: 3.4, bars: 7, liftTime: 2.3, curl: 0.08 } },
    cemetery: { about: 'A tall narrow cemetery gate emerging from ragged green vapour.', colors: ['#78bca2', '#364162', '#c8efae'], params: { height: 3.1, span: 2.2, arch: 0.36, curl: 0.21, bars: 4 } },
    courtyard: { about: 'A low heavy courtyard gate in a quick wash of rose mist.', colors: ['#dc9688', '#754461', '#ffe3ba'], params: { height: 1.86, arch: 0.09, liftTime: 1.3, weight: 1.33, bars: 3 } },
  },
  build, reduced: build,
});
