import { clamp01, defineEffect, ease, fall, ramp } from '../../core/index.ts';
import { splash } from '../../shapes/matter.ts';
import { ring } from '../../shapes/basic.ts';
import { bottleFall } from '../../shapes/water-bottle-shaped-fall.ts';

export default defineEffect({
  id: 'water.bottle-shaped-fall',
  title: 'Falling water holds a bottle shape',
  category: 'water',
  use: 'Play at the landing point when water slips out of a vanished bottle and keeps its shape until impact.',
  find: {
    en: ['falling water holds bottle shape', 'bottle-shaped water drop', 'water keeps the shape of its container', 'liquid bottle splashes down'],
    zh: ['水保持瓶子形状下落', '瓶形水团', '水瓶消失后水落地飞溅'],
  },
  events: ['water.splash'], elemental: true, timing: 'once', duration: 1.56,
  extent: 2.55, extentMax: 3.35, center: [0, 1.86], kind: 'liquid', objects: [],
  params: {
    height: { default: 1.25, min: 1.05, max: 1.47, about: 'Half-height of the suspended water column.' },
    width: { default: 0.71, min: 0.55, max: 0.91, about: 'Half-width of the water around its belly.' },
    neck: { default: 0.33, min: 0.24, max: 0.49, about: 'Width of the mouth relative to the body.' },
    wave: { default: 0.044, min: 0.012, max: 0.075, about: 'Strength of travelling ripples along the sides.' },
    distance: { default: 1.78, min: 1.1, max: 2.36, about: 'Distance the base falls before spreading.' },
    flight: { default: 0.87, min: 0.65, max: 0.95, about: 'Time in seconds for the water to fall.' },
    radius: { default: 1.08, min: 0.82, max: 1.3, about: 'Radius of the impact crown and spreading wake.' },
    count: { default: 17, min: 8, max: 31, about: 'Number of loose drops thrown off by the splash.' },
  },
  variants: {
    vial: { about: 'A slender vial of water falls quickly with little spray.', params: { width: 0.55, neck: 0.26, count: 8, flight: 0.66, radius: 0.83 }, scale: 0.78 },
    flask: { about: 'A low, wide flask breaks into a broad crown of foam.', params: { width: 0.91, height: 1.05, neck: 0.43, count: 31, radius: 1.3 } },
    suspended: { about: 'A slow, smooth column hangs briefly above a shallow pool.', speed: 0.68, params: { distance: 1.12, wave: 0.013, flight: 0.95, height: 1.44 }, parts: { beads: { off: true } } },
  },
  build(fx) {
    const { height, width, neck, wave, distance, flight, radius, count } = fx.p as Record<
      'height' | 'width' | 'neck' | 'wave' | 'distance' | 'flight' | 'radius' | 'count', number>;
    const k = Math.pow(fx.intensity, 0.22);
    const calm = fx.reduced ? 0.48 : 1;
    const phase = fx.rand.angle();
    const span = distance * calm;
    const duration = flight + 0.15;
    const drift = 0.5 * flight * flight * fx.look.wind;
    // Only detached spray is light enough to carry the element's particle lift.
    const drop = span * fx.look.gravity;
    const base = (q: number) => {
      const y = span - drop * q * q;
      const floor = fx.look.floor;
      return floor && span >= floor.y ? Math.max(floor.y, y) : y;
    };
    const progress = (u: number) => clamp01(u * duration / flight);
    const squash = (u: number) => clamp01((u * duration - flight) / 0.15);
    const open = (u: number) => ease.outCubic(clamp01(u / 0.13));
    const tall = (u: number) => height * k * open(u) * (1 - ease.outCubic(squash(u)));
    const wide = (u: number) => width * k * open(u) * (1 + 1.48 * squash(u)) * (1 - squash(u) ** 5);
    fx.shape(bottleFall, {
      name: 'water', dur: duration, size: [wide, tall],
      pos: u => [drift * progress(u) ** 2, base(progress(u)) + 0.835 * tall(u)],
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { neck, wave: u => wave * calm * (1 - squash(u)), phase, flow: u => u * 7.4 * calm },
    });
    // A broken reflection follows the left shoulder, sharing the surface's phase.
    for (const start of [-0.61, 0.07]) {
      fx.ribbon({
        name: 'shine', dur: duration,
        path: (s, u) => {
          const t = phase + u * 7.4 * calm;
          const h = start + (start < 0 ? 0.49 : 0.38) * s + 0.045 * Math.sin(t);
          const a = clamp01((h - 0.2) / 0.36);
          const r = 0.79 + (neck - 0.79) * a * a * (3 - 2 * a);
          const bend = wave * calm * (Math.sin(6 * h - t) + 0.5 * Math.sin(13 * h - 1.3 * t));
          return [drift * progress(u) ** 2 + wide(u) * (bend - 0.59 * r), base(progress(u)) + (0.835 + h) * tall(u)];
        },
        color: ['primary', 'core', 'core'], width: u => 0.096 * tall(u),
        taper: s => Math.sin(Math.PI * s) ** 0.6,
      });
    }

    // Pinch off from alternating shoulders. The loose beads lag behind the main mass.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const q = 0.16 + 0.21 * i + fx.rand.range(0, 0.065);
        const x = drift * q * q + side * width * k * 0.73;
        const y = base(q) + height * k * fx.rand.range(0.68, 1.12);
        fx.sprites({
          name: 'beads', sprite: 'drop', at: q * flight, count: fx.intensity * count / 9,
          from: { shape: 'point', at: [x, y] }, life: [0.22, 0.38],
          dir: side > 0 ? 0.55 : Math.PI - 0.55, spread: 0.61, speed: [0.32 * calm, 1.26 * calm],
          gravity: 2 * span / (flight * flight), size: [0.042 * k, 0.087 * k], sizeOver: fall(0.48),
          color: ['core', 'primary', 'accent'], rot: 'velocity', velocityStretch: 0.24, glow: 0.14,
        });
      }
    }
    const y = base(1);
    fx.shape(ring, {
      name: 'wake', at: flight, pos: [drift, y], dur: 0.56, size: [1.7 * radius * k, 0.29 * radius * k],
      color: 'accent', color2: 'primary', glow: 0.1, alpha: fall(0.5),
      p: { radius: ramp(0.22, 0.91, ease.outCubic), width: ramp(0.18, 0.012, ease.out) },
    });
    // Two sheets peel from the collapsing foot before the central crown rises.
    for (const side of [-1, 1]) {
      const reach = radius * k * fx.rand.range(1.12, 1.44);
      const rise = radius * k * calm * fx.rand.range(0.50, 0.85);
      fx.ribbon({
        name: 'sheets', at: flight + 0.018, dur: 0.37,
        path: (s, u) => {
          const advance = ease.outCubic(u);
          const out = (0.22 + 0.78 * s) * advance;
          return [drift + side * (0.22 * width + reach * out),
            y + rise * (0.08 + s * s * (1.2 - 0.48 * s)) * Math.sin(Math.PI * u)];
        },
        color: ['secondary', 'primary', 'accent', 'core'],
        width: u => 0.29 * radius * k * Math.sin(Math.PI * Math.sqrt(u)),
        taper: s => 1.22 - s + 0.19 * Math.cos(7 * s),
      });
    }
    // A low, wide crown with two fans that return to the contact plane as the wake closes.
    const pool = radius * k;
    fx.shape(splash, {
      name: 'crown', at: flight + 0.022, dur: 0.43, pos: [drift, y + 0.61 * pool],
      size: [1.25 * pool, pool], color: 'core', color2: 'primary', color3: 'secondary',
      p: { age: u => u, lift: 0.85 * calm, spread: 1.08 }, alpha: fall(0.72), glow: 0.14,
    });
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'droplets', sprite: 'drop', at: flight + 0.066, emit: 0.07,
        from: { shape: 'point', at: [drift + side * 0.31 * pool, y + 0.2 * pool] },
        count: 0.5 * count * fx.intensity, dir: Math.PI / 2 - side * 0.51, spread: 0.62,
        speed: [4.2 * pool * calm, 6.5 * pool * calm], gravity: 21 * pool * calm,
        life: [0.24, 0.37], size: [0.046 * pool, 0.094 * pool], sizeOver: fall(0.54),
        color: ['core', 'primary', 'secondary'], rot: 'velocity', velocityStretch: 0.14,
      });
    }
    fx.sound('drip', { at: 0.1, volume: 0.26 });
    fx.sound('splash', { at: flight, volume: 0.66 });
    fx.feel({ at: flight, shake: 0.055 });
  },
});
