import { clamp01, defineEffect, ease, fall, ramp } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { catchingGlass, meltPearl, pendantIce } from '../../shapes/icicle-bowl.ts';

type Param = 'radius' | 'depth' | 'reach' | 'thickness' | 'bead' | 'flight' | 'count' | 'afterglow';

export default defineEffect({
  id: 'ice.icicle-bowl',
  title: 'Icicle drops light a glass bowl',
  category: 'ice',
  use: 'Place the origin on the water surface to light a glass bowl with three successive drops of meltwater.',
  find: {
    en: ['icicle drops lighting glass bowl', 'dripping ice lights up a crystal basin', 'meltwater ripples', 'glowing glass dish'],
    zh: ['冰柱滴水点亮玻璃碗', '融冰水滴', '发光水晶碗', '水面涟漪'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 2.6, elemental: true,
  extent: 1.72, extentMax: 2, center: [0, 0.48],
  kind: 'drops', objects: ['icicles', 'bowl'],
  params: {
    radius: { default: 1.5, min: 1.08, max: 1.86, about: 'Half-width of the bowl and spacing of the ice tips.' },
    depth: { default: 0.8, min: 0.54, max: 1.02, about: 'Depth of the curved glass below the lip.' },
    reach: { default: 1.04, min: 0.72, max: 1.28, about: 'Length of the longest hanging icicle.' },
    thickness: { default: 0.31, min: 0.19, max: 0.39, about: 'Width of the crystal shoulders.' },
    bead: { default: 0.155, min: 0.105, max: 0.21, about: 'Size of the drop as it pulls free of its tip.' },
    flight: { default: 0.37, min: 0.25, max: 0.51, about: 'Seconds for the first drop to reach the water under normal gravity.' },
    count: { default: 8, min: 3, max: 16, about: 'Number of tiny beads kicked up at each landing.' },
    afterglow: { default: 0.55, min: 0.28, max: 0.76, about: 'Seconds the bowl holds the light of each drop.' },
  },
  variants: {
    moonwell: { about: 'A deep violet well holds the light from large, slow drops.', colors: ['#a09aff', '#34267f', '#ffb6fd'], params: { depth: 1.02, bead: 0.2, afterglow: 0.76, flight: 0.5 } },
    saucer: { about: 'Short ice tips sprinkle a shallow, wide saucer of mint glass.', colors: ['#4debb7', '#126282', '#ffdfa2'], params: { radius: 1.85, depth: 0.55, reach: 0.76, count: 16, flight: 0.26 } },
    quietThaw: { about: 'A slender cluster drips into a small cup with no spray.', params: { radius: 1.09, thickness: 0.2, reach: 1.27, bead: 0.115, afterglow: 0.34 }, speed: 0.78, parts: { spray: { off: true } } },
  },
  build(fx) {
    const { radius, depth, reach, thickness, bead, flight, count, afterglow } = fx.p as Record<Param, number>;
    const k = Math.sqrt(fx.intensity);
    const w = radius * k;
    const h = depth * k;
    const top = 2.03 * k;
    const gravity = fx.look.gravity;
    const end = fx.duration - 0.11;
    const open = (u: number) => ease.outCubic(clamp01(u / 0.08)) * (1 - ease.smooth(clamp01((u - 0.8) / 0.2)));
    const side = fx.rand.sign();
    const drops = [0, -side, side].map((lane, i) => {
      const x = (0.32 * lane + fx.rand.range(-0.032, 0.032)) * w;
      const length = reach * k * (i === 0 ? 1 : fx.rand.range(0.55, 0.84));
      const tip = top - length;
      const release = 0.33 + 0.47 * i;
      const r = bead * k * fx.rand.range(0.89, 1.09);
      const path = tip - r;
      const time = gravity > 0 ? flight * Math.sqrt(path / ((top - reach * k - r) * gravity)) : Infinity;
      const impact = release + time;
      const hitX = x + 0.5 * fx.look.wind * Math.min(time, end - release) ** 2;
      const lands = impact < end - 0.12 && Math.abs(hitX) < 0.75 * w;
      const tilt = fx.rand.range(-0.16, 0.16);
      return { x, length, tip, release, r, path, time, impact, hitX, lands, tilt };
    });
    // The glass keeps the strongest reflection while the previous strike dies away.
    const energy = (age: number) => age < 0 ? 0 : ease.outCubic(clamp01(age / 0.06)) * (1 - ease.smooth(clamp01(age / afterglow)));
    const lightAt = (u: number) => Math.max(...drops.map(d => d.lands ? energy(u * end - d.impact) : 0));
    fx.shape(catchingGlass, {
      name: 'bowl', dur: end, pos: u => [0, -0.32 * h * open(u)],
      size: [u => w * open(u), u => h * open(u)], color: 'primary', color2: 'secondary', color3: 'accent',
      p: { light: lightAt, source: u => drops.reduce((x, d) => d.lands && u * end >= d.impact ? d.hitX / w : x, 0) },
    });
    for (const d of drops) {
      const { x, tip, length, release, path, time, r, lands } = d;
      const span = thickness * k * (0.72 + 0.28 * length / (reach * k));
      fx.shape(pendantIce, {
        name: 'icicles', dur: end, pos: u => [x * open(u), top - 0.5 * length * open(u)],
        size: [u => span * open(u), u => 0.53 * length * open(u)],
        color: 'primary', color2: 'accent', color3: 'core',
        p: { tilt: d.tilt, glint: u => 1 - clamp01((u * end - release + 0.31) / 0.48) },
      });
      const form = 0.23;
      const dur = form + Math.min(time, end - release);
      const grow = (u: number) => ease.smooth(clamp01(u * dur / form)) * (lands ? 1 : 1 - ease.smooth(clamp01((u - 0.8) / 0.2)));
      fx.shape(meltPearl, {
        name: 'drops', at: release - form, dur,
        pos: u => {
          const t = Math.max(0, u * dur - form);
          const y = gravity > 0 ? path * (t / time) ** 2 : gravity * k * t * t;
          return [x + 0.5 * fx.look.wind * t * t, tip - r * grow(u) - y];
        },
        size: [u => r * grow(u), u => r * grow(u) * (1.28 + 0.38 * Math.sin(Math.PI * u))],
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0.22,
      });
    }
    for (const { impact, hitX, r } of drops.filter(d => d.lands)) {
      const linger = Math.min(afterglow, end - impact);
      const spread = Math.min(0.58 * w, 0.8 * w - Math.abs(hitX));
      const glassScale = (u: number) => open((impact + u * linger) / end);
      fx.shape(ring, {
        name: 'ripples', at: impact, dur: linger, pos: u => [hitX * glassScale(u), 0],
        size: [u => spread * 1.2 * glassScale(u), u => 0.288 * h * glassScale(u)],
        p: { radius: ramp(0.1, 0.75, ease.outCubic), width: ramp(0.18, 0.025, ease.out) },
        color: 'accent', color2: 'core', alpha: fall(0.38), glow: 0.36,
      });
      fx.shape(burst, {
        name: 'light', at: impact, dur: linger, pos: u => [hitX * glassScale(u), 0],
        size: u => r * 3.3 * energy(u * afterglow) * glassScale(u), color: 'core', color2: 'primary',
        p: { spikes: 4, sharp: 2.8, jitter: 0, inner: 0.18 }, glow: 0.7,
      });
      fx.light({ name: 'light', at: impact, dur: linger, pos: [hitX, 0], color: 'primary', radius: w,
        intensity: u => 1.1 * energy(u * afterglow) });
      fx.sprites({
        name: 'spray', at: impact, from: { shape: 'point', at: [hitX, 0] }, sprite: 'mote',
        count: Math.round(count * fx.intensity), life: [linger * 0.36, linger * 0.78],
        dir: Math.PI / 2, spread: 1.08, speed: [1.2 * k, 2.9 * k], gravity: 10 * k,
        size: [r * 0.23, r * 0.54], sizeOver: fall(0.28), color: ['core', 'accent', 'primary'], glow: 0.42,
      });
      fx.sound('pop', { at: impact, pitch: 1.42 + 0.25 * hitX / w, volume: 0.33 });
      fx.sound('sparkle', { at: impact + 0.04, pitch: 1.08 + 0.29 * hitX / w, volume: 0.24 });
    }
  },
});
