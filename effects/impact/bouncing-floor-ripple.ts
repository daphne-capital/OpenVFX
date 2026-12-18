import { defineEffect, ease, fall } from '../../core/index.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function rebound(fx: Builder, calm: boolean) {
  const { radius, height, width, depth, interval, count } = fx.p as Record<'radius' | 'height' | 'width' | 'depth' | 'interval' | 'count', number>;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const phase = fx.rand.range(0, Math.PI * 2);
  const tau = Math.PI * 2;
  const reach = radius * k;
  const line = width * k;
  const beat = interval;

  // The departing wave stays on the floor as the elastic inner lip springs free.
  // One clock drives the next contact, its sound and the start of the new wave.
  for (let i = 0; i < 3; i++) {
    const at = i === 0 ? 0 : i === 1 ? beat : beat * 1.66;
    const flight = beat * (i === 0 ? 1 : 0.66);
    const weight = [1, 0.74, 0.52][i]!;
    const dur = 0.69 * weight + 0.09;
    const size = reach * weight;
    const contact = i === 0 ? 0.16 : 0.35;
    const spread = (u: number) => size * (calm ? 0.42 + 0.23 * u : contact + (1 - contact) * ease.out(u));
    const thin = (u: number) => line * Math.sqrt(weight) * (1 - u * u) * (1 - u ** 4);
    fx.ribbon({
      name: 'wave', space: 'ground', at, dur, segments: 40,
      path: (s, u) => [spread(u) * Math.cos(tau * s), spread(u) * depth * Math.sin(tau * s)],
      head: 1, tail: 0, taper: () => 1, width: u => 1.6 * thin(u),
      color: ['primary', 'secondary', 'primary', 'secondary', 'primary'],
      alpha: flat ? 1 : fall(0.22), glow: 0.38,
    });
    for (let j = 0; j < 3; j++) {
      const angle = phase + tau * j / 3 + i;
      fx.ribbon({
        name: 'wake', space: 'ground', at: at + 0.035, dur: dur * 0.88, segments: 10,
        path(s, u) {
          const a = angle + s * 1.58 + (calm ? 0 : u * 0.52);
          const r = spread(u) * (0.69 + 0.12 * u);
          return [r * Math.cos(a), r * depth * Math.sin(a)];
        },
        head: 1, tail: 0, width: u => thin(u) * 0.78,
        taper: s => Math.sin(s * Math.PI), color: ['secondary', 'accent', 'primary'],
        alpha: flat ? 1 : fall(0.35), glow: 0.55,
      });
    }
    if (i < 2) {
      const lift = (u: number) => 4 * u * (1 - u);
      const rim = (u: number) => size * (0.35 - 0.15 * lift(u) - 0.09 * u);
      const y = (u: number) => (calm ? 0.06 : height * k * weight * weight) * lift(u);
      for (const shine of [false, true]) {
        fx.ribbon({
          name: 'bounce', at, dur: flight, segments: 28,
          path(s, u) {
            const a = tau * s;
            return [rim(u) * Math.cos(a), y(u) + depth * rim(u) * Math.sin(a)];
          },
          head: 1, tail: 0, taper: () => 1, width: u => line * weight * (shine ? 0.48 : 1.48) * (1.15 - 0.32 * lift(u)),
          color: shine ? ['primary', 'core', 'primary', 'core', 'primary'] : 'accent',
          glow: shine ? 0.85 : 0.32,
        });
      }
    }
    // Short glints run along the floor just ahead of the new crest.
    const flecks = Math.max(2, Math.round(count * weight * fx.intensity));
    for (let j = 0; j < flecks; j++) {
      const bearing = phase + tau * (j + fx.rand.range(-0.24, 0.24)) / flecks;
      const reachScale = fx.rand.range(1.08, 1.28);
      const life = fx.rand.range(0.18, 0.31) * weight;
      fx.ribbon({
        name: 'spray', space: 'ground', at, dur: life, segments: 4,
        path(s, u) {
          const a = bearing + (s - 0.5) * Math.min(0.44, 3.2 / flecks);
          const r = spread(u * life / dur) * reachScale;
          return [Math.cos(a) * r, Math.sin(a) * r * depth];
        },
        head: 1, tail: 0, taper: s => Math.sin(Math.PI * s),
        width: u => line * weight * (1 - u * u), color: ['accent', 'core', 'primary'], glow: 0.68,
      });
    }
    fx.sound('hit', { at, volume: 0.42 * weight, pitch: 1.1 + 0.21 * i });
  }
}

export default defineEffect({
  id: 'impact.bouncing-floor-ripple',
  title: 'Bouncing floor ripple',
  category: 'impact',
  use: 'Place at a landing point to send a springy ring up twice and leave widening ripples on the floor at each contact.',
  find: {
    en: ['bouncing blue floor ripple', 'springy ground wave', 'rebounding energy ring', 'elastic landing pulse'],
    zh: ['蓝色地面弹跳波纹', '落地回弹光环', '弹性冲击波'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.32, extent: 1.95, extentMax: 2.55,
  kind: 'rings', objects: [], elemental: true,
  params: {
    radius: { default: 1.88, min: 1.32, max: 2.48, about: 'Reach of the first wave on the floor.' },
    height: { default: 1.02, min: 0.46, max: 1.45, about: 'Height of the first rebound above the impact.' },
    width: { default: 0.135, min: 0.085, max: 0.19, about: 'Thickness of the moving crests.' },
    depth: { default: 0.42, min: 0.27, max: 0.68, about: 'Depth of each oval relative to its radius.' },
    interval: { default: 0.42, min: 0.31, max: 0.5, about: 'Seconds until the first return to the floor.' },
    count: { default: 8, min: 3, max: 14, about: 'Glints running ahead of the first wave.' },
  },
  variants: {
    blue: { about: 'Bright blue spring rings with a high first bounce for a launch pad.', colors: ['#219fff', '#2446cc', '#54eaff'], params: { height: 1.38, interval: 0.49 } },
    puddle: { about: 'A low, fast skip with a broad spray for shallow water.', params: { height: 0.49, depth: 0.29, count: 14, interval: 0.32 }, speed: 1.2 },
    tremor: { about: 'Thick violet waves roll out slowly after a heavy landing.', colors: ['#965aff', '#5229b9', '#ff81f7'], speed: 0.76, params: { radius: 2.44, width: 0.18, depth: 0.56 }, parts: { spray: { off: true } } },
  },
  build(fx) { rebound(fx, false); },
  reduced(fx) { rebound(fx, true); },
});
