import { defineEffect, ease, fall, ramp } from '../../core/index.ts';

export default defineEffect({
  id: 'vehicle.exhaust-ring',
  title: 'Drifting car exhaust ring',
  category: 'vehicle',
  use: 'Play once at the tailpipe on a throttle blip, pointing +x away from the car, to send out one hollow roll of smoke.',
  find: {
    en: ['drifting car exhaust ring', 'single exhaust smoke ring', 'tailpipe vortex puff', 'engine smoke donut', 'muffler smoke hoop'],
    zh: ['汽车尾气烟圈', '排气管吐烟圈', '漂移尾烟环', '发动机喷出一圈烟'],
  },
  events: ['dash'],
  timing: 'once',
  duration: 1.6,
  extent: 1.55,
  extentMax: 2.55,
  center: [1.05, 0.18],
  kind: 'vapour',
  objects: [],
  params: {
    count: { default: 16, min: 12, max: 22, about: 'Number of paired billows rolling around the rim.' },
    radius: { default: 0.88, min: 0.64, max: 1.12, about: 'Radius of the expanded smoke ring.' },
    thickness: { default: 0.19, min: 0.14, max: 0.24, about: 'Thickness of the curling smoke wall.' },
    drift: { default: 1.45, min: 0.85, max: 1.95, about: 'How far the exhaust pulse travels away from the tailpipe.' },
    roundness: { default: 0.72, min: 0.5, max: 1, about: 'Apparent width of the opening when seen at an angle.' },
    lift: { default: 0.55, min: 0.14, max: 1, about: 'Buoyancy of the warm exhaust as it slows.' },
    spread: { default: 0.055, min: 0.015, max: 0.11, about: 'Turbulence that frays the ring into loose wisps.' },
  },
  variants: {
    coldStart: {
      about: 'A thick slow roll of pale condensation for a cold engine.',
      colors: ['#c0d5dc', '#617888', '#f1faff'], speed: 0.8, params: { thickness: 0.24, drift: 0.96, lift: 0.82 },
    },
    backfire: {
      about: 'A quick tight copper puff for a hard downshift.',
      colors: ['#de8052', '#773c39', '#ffdf9c'], speed: 1.55, params: { radius: 0.68, drift: 1.9, roundness: 0.55 },
    },
    diesel: {
      about: 'A wide ragged roll of sooty exhaust under heavy load.',
      colors: ['#787681', '#373242', '#a79d95'], params: { radius: 1.09, count: 21, roundness: 0.94, spread: 0.105 },
    },
  },
  build(fx) {
    const { count, radius, thickness, drift, roundness, lift, spread } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const n = Math.max(8, Math.round(count * k));
    const size = thickness * k * (fx.look.solid > 0 ? 0.96 : 1.46) / Math.sqrt(fx.look.chunk);
    const grow = ramp(0.12, 1, ease.outCubic);
    const disperse = fall(0.63);
    const fade = fall(0.43);
    // The same drag acts on the axial impulse and radial expansion, so the
    // hole travels with the smoke even as the game blows it off course.
    for (let band = 0; band < 3; band++) {
      const shadow = band === 0;
      const crest = band === 2;
      const weight = shadow ? 1.23 : crest ? 0.69 : 1;
      const name = shadow ? 'underside' : crest ? 'curls' : 'smoke';
      const natural = !fx.recoloured(name);
      for (let i = 0; i < n; i++) {
        const a = (i + band * 0.32) * Math.PI * 2 / n;
        const r = radius * (1 + 0.025 * Math.sin(4 * a) + 0.022 * Math.cos(3 * a));
        const hold = 0.9 + 0.1 * Math.sin(3 * a + 0.7);
        const vx = drift + roundness * r * Math.cos(a) + (band - 1) * thickness * 0.24;
        const vy = r * Math.sin(a) + (band - 1) * thickness * 0.44;
        const speed = Math.hypot(vx, vy) * k * 2.5;
        const w = size * weight * (1 + 0.18 * Math.cos(7 * a + band));
        fx.sprites({
          name, sprite: 'puff', count: 2, life: crest ? [0.95 * hold, 1.34 * hold] : [1.18 * hold, 1.56 * hold],
          dir: Math.atan2(vy, vx), spread, speed: [speed * 0.975, speed * 1.025],
          drag: 2.4, gravity: -lift * k, size: [w * 0.88, w * 1.16],
          sizeOver: u => grow(Math.min(1, u * 2.7)) * disperse(Math.min(1, u * 1.09)),
          color: shadow ? 'secondary' : crest ? 'accent' : 'primary',
          alpha: shadow ? 0.72 : crest ? 0.76 : 0.94, alphaOver: fade, glow: 0,
          each(p) {
            if (!natural) return;
            const grey = (p.rgb[0] + p.rgb[1] + p.rgb[2]) / 3;
            const tone = grey * (shadow ? 0.49 : crest ? 1.03 : 0.78);
            p.rgb = [tone + p.rgb[0] * 0.16, tone + p.rgb[1] * 0.16, tone + p.rgb[2] * 0.16];
          },
        });
      }
    }
    fx.sound('whoosh', { volume: 0.34, pitch: 0.7 });
  },
});
