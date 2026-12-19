import { defineEffect } from '../../core/index.ts';
import { trackDrift } from '../../shapes/sand-over-tracks.ts';

function smooth(t: number) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

export default defineEffect({
  id: 'earth.sand-over-tracks', title: 'Drifting sand covering wheel tracks', category: 'earth',
  use: 'Place between two wheel ruts when a crosswind sweeps sand across a road and erases the tire prints.',
  find: {
    en: ['drifting sand covering road tracks', 'windblown sand filling wheel ruts', 'tire treads buried under a dune', 'desert tracks disappearing in the wind'],
    zh: ['风沙掩埋路面车辙', '流沙填平轮胎印', '沙尘覆盖车轮痕迹', '沙漠车辙消失'],
  },
  events: ['dash'], timing: 'once', duration: 2.8, extent: 2.65, extentMax: 3.35,
  kind: 'sweep', objects: ['tracks'], elemental: true,
  params: {
    radius: { default: 2.5, min: 1.65, max: 3.2, about: 'Half span of the road patch in game units.' },
    gap: { default: 0.31, min: 0.21, max: 0.39, about: 'Distance from the road centre to each wheel in patch radii.' },
    tire: { default: 0.136, min: 0.089, max: 0.175, about: 'Half width of a tire impression in patch radii.' },
    lugs: { default: 10, min: 6, max: 15, about: 'Number of chevron prints along a rut.' },
    travel: { default: 1.74, min: 1.25, max: 1.93, about: 'Seconds for the sand front to cross the wheel marks.' },
    curl: { default: 0.115, min: 0.036, max: 0.18, about: 'Depth of the wind scallops along the leading edge.' },
    ripples: { default: 5, min: 2, max: 9, about: 'Number of wind ridges per radius in the newly laid sand.' },
    grains: { default: 210, min: 75, max: 360, about: 'Loose grains skimming ahead of the slip face.' },
    size: { default: 0.048, min: 0.03, max: 0.073, about: 'Radius of a large airborne grain in game units.' },
  },
  variants: {
    desertGust: { about: 'A fast ochre squall fills the broad tread marks of a heavy vehicle.',
      colors: ['#dda055', '#75442d', '#ffe09b', '#fff4ca'], params: { tire: 0.174, lugs: 7, travel: 1.28, grains: 355, curl: 0.17 } },
    fineDust: { about: 'A slow, shallow veil of fine dust settles over two narrow trails.',
      speed: 0.78, params: { tire: 0.094, gap: 0.23, size: 0.032, curl: 0.045, ripples: 8, grains: 115, travel: 1.92 } },
    snowRoad: { about: 'Coarse spindrift blows over a wide pair of snow tracks and leaves smooth banks.',
      colors: ['#c0e4ed', '#48668b', '#f4ffff', '#fdfcff'], params: { gap: 0.38, lugs: 13, size: 0.071, ripples: 2, radius: 2.96 } },
  },
  build(fx) {
    const { radius, gap, tire, lugs, travel, curl, ripples, grains, size } = fx.p as
      Record<'radius' | 'gap' | 'tire' | 'lugs' | 'travel' | 'curl' | 'ripples' | 'grains' | 'size', number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const phase = fx.rand.angle();
    const dur = 2.74;
    const t0 = 0.18;
    const front = (u: number) => -1.04 + 2.34 * smooth((u * dur - t0) / travel);
    const clear = (u: number) => smooth((u - 0.77) / 0.212);
    const cut = (u: number) => smooth(u / 0.062) * (1 - smooth((u - 0.92) / 0.066));
    const ground = { space: 'ground' as const, dur, size: (u: number) => r * cut(u), glow: 0 };
    const field = { gap, tire, lugs, phase, front, clear, curl: fx.reduced ? curl * 0.48 : curl, ripples };
    fx.shape(trackDrift, { ...ground, name: 'tracks', color: 'secondary', color2: 'primary', color3: 'accent', p: { ...field, bed: 0 } });
    fx.shape(trackDrift, { ...ground, name: 'drift', color: 'primary', color2: 'secondary', color3: 'accent', p: { ...field, bed: 1 } });

    // Launch successive short gusts at the advancing lip, not from a stationary emitter.
    for (let i = 0; i < 9; i++) {
      const f = 0.15 + i * 0.068;
      const x = Math.min(0.62, -1.04 + 2.34 * smooth(f + 0.087)) * r;
      const skew = (0.115 + 0.035 * Math.sin(phase + i)) * r;
      const speed = r * (fx.reduced ? 0.43 : 1.24) * (1 - 0.58 * smooth((f - 0.44) / 0.25));
      const half = (0.71 - 0.26 * smooth((f - 0.46) / 0.23)) * r;
      fx.sprites({
        name: 'grains', sprite: 'mote', space: 'ground', at: t0 + f * travel, emit: travel * 0.09,
        from: { shape: 'line', from: [x - skew, -half], to: [x + skew, half] },
        count: grains * fx.intensity / 9, life: [0.18, 0.34], dir: 0, spread: 0.54,
        speed: [speed * 0.21, speed], drag: 1.9, size: [size * 0.56, size * 1.15],
        sizeOver: u => smooth(6 * u) * smooth((1 - u) * 2.6), aspect: [1, 1.75],
        color: ['primary', 'accent', 'core', 'secondary'], glow: 0,
      });
    }
    fx.sound('whoosh', { at: t0, pitch: 0.68, volume: 0.32 });
    fx.sound('whoosh', { at: t0 + 0.48 * travel, pitch: 0.87, volume: 0.21 });
  },
});
