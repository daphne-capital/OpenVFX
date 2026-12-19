import { defineEffect, ease } from '../../core/index.ts';
import { fadingVisage } from '../../shapes/fading-visage.ts';

export default defineEffect({
  id: 'ambient.fading-face-echo',
  title: 'Fading face echo',
  category: 'ambient',
  use: 'Play over a portrait as a memory slips away, leaving smaller echoes that dissolve into drifting flecks.',
  find: {
    en: ['fading face echo dissolving', 'ghost face afterimages', 'vanishing portrait', 'memory fading away', 'face crumbling into dust'],
    zh: ['人脸残影消散', '面容渐隐', '幽灵脸重影', '记忆消逝', '肖像化作尘埃'],
  },
  events: ['checkpoint'],
  timing: 'once', duration: 2.4, extent: 2.1, extentMax: 2.85,
  kind: 'echo', objects: ['face'], elemental: true,
  params: {
    radius: { default: 1.36, min: 1.05, max: 1.65, about: 'Half-height of the original portrait before the fade.' },
    echoes: { default: 2, min: 1, max: 4, about: 'Number of smaller impressions that peel away.' },
    distance: { default: 1.62, min: 1.05, max: 2.12, about: 'Distance between the face and its last impression.' },
    delay: { default: 0.48, min: 0.26, max: 0.74, about: 'Seconds before the last echo appears.' },
    hold: { default: 0.24, min: 0.1, max: 0.4, about: 'Fraction of each impression held whole before it crumbles.' },
    grain: { default: 8, min: 4, max: 16, about: 'Number of erosion cells per portrait radius.' },
    flecks: { default: 42, min: 18, max: 76, about: 'Number of loose specks released by the dissolving portrait.' },
    buoyancy: { default: 1.4, min: 0.4, max: 2.8, about: 'Upward acceleration of the specks as they come free.' },
  },
  variants: {
    lastGoodbye: { about: 'One lingering pale reflection follows the face at a distance.', speed: 0.76, colors: ['#89bace', '#55479a', '#fff0ca'], params: { echoes: 1, distance: 2, delay: 0.7, hold: 0.38, flecks: 20 } },
    haunting: { about: 'A tight stack of violet faces breaks apart in quick succession.', colors: ['#ac82e5', '#442581', '#aaffef'], params: { echoes: 4, delay: 0.36, distance: 1.45, grain: 5, hold: 0.14 } },
    cinders: { about: 'A small ember-coloured memory scatters into a shower of fine ash.', colors: ['#ef7852', '#842558', '#ffe89b'], params: { radius: 1.08, flecks: 76, buoyancy: 2.65, grain: 15 }, speed: 1.2 },
  },
  build(fx) {
    const { radius, echoes, distance, delay, hold, grain, flecks, buoyancy } = fx.p as Record<
      'radius' | 'echoes' | 'distance' | 'delay' | 'hold' | 'grain' | 'flecks' | 'buoyancy', number>;
    const count = Math.round(echoes);
    const flat = fx.look.solid > 0;
    const travel = distance * (fx.reduced ? 0.72 : 1);
    const tilt = (fx.rand.next() - 0.5) * 0.15;
    const rise = 0.22 + fx.rand.next() * 0.18;
    const start = -0.4 * travel;
    const life = 2.27 - delay;
    // Draw farthest first, so the intact face eclipses its own younger echoes.
    for (let i = count; i >= 0; i--) {
      const depth = i / count;
      const salt = fx.rand.next() * 23;
      const spread = (u: number) => fx.reduced ? 1 : ease.outCubic(Math.min(1, u * 2.2));
      const weight = 1 - 0.38 * depth;
      fx.shape(fadingVisage, {
        name: i ? 'echoes' : 'face', at: depth * delay, dur: life,
        pos: u => [start + depth * travel * spread(u), rise * travel * (depth * spread(u) - 0.31)],
        rot: u => tilt + depth * 0.12 * spread(u),
        size: u => radius * weight * (0.91 + 0.09 * spread(u)) * (1 - ease.inCubic(Math.max(0, (u - 0.84) / 0.16))),
        color: i ? 'accent' : 'primary', color2: 'secondary', color3: i ? 'primary' : 'core',
        alpha: u => flat ? 1 : Math.min(1, u * 10) * (1 - 0.4 * depth) * (1 - u ** 4), glow: 0.13,
        p: { salt, grain, relief: 1 - 0.4 * depth, erosion: u => Math.max(0, (u - hold) / (1 - hold)) },
      });
    }
    // Seed dust along the travelling cut rather than across the full width of the play.
    for (let row = 0; row < 6; row++) {
      const h = (row + 0.5) / 6;
      const drift = 0.62 * h * h;
      const x = start + travel * drift;
      const y = radius * (h - 0.5) * (1.52 - 0.48 * drift) + (drift - 0.31) * rise * travel;
      const w = radius * (0.55 - 0.6 * (h - 0.6) ** 2);
      fx.sprites({
        name: 'flecks', sprite: 'mote', count: Math.round(flecks * fx.intensity / 6),
        at: life * (hold + (1 - hold) * (0.19 + 0.51 * h)) + delay * drift, emit: 0.085, life: [0.29, 0.55],
        from: { shape: 'line', from: [x - w, y], to: [x + w, y] },
        dir: 0, spread: 1.4, speed: fx.reduced ? [0.1, 0.3] : [0.32, 1.65], drag: 1.6, gravity: -buoyancy,
        size: [0.032, 0.078], sizeOver: u => Math.min(1, 6 * u) * (1 - u * u),
        color: ['core', 'accent', 'secondary'], glow: 0.6,
      });
    }
    fx.sound('whoosh', { at: hold * life, volume: 0.35, pitch: 0.74 });
  },
});
