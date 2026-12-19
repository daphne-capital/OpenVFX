import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { wellCurb, wellFog } from '../../shapes/well-downdraft.ts';

export default defineEffect({
  id: 'wind.well-downdraft', title: 'Cold air filling a well', category: 'wind',
  use: 'Play at the mouth of a well as a cold draft sinks into the shaft and dark mist fills it to the rim.',
  find: {
    en: ['dark cool air filling well', 'cold downdraft', 'mist pooling in a stone well', 'chilly air sinking into a shaft'],
    zh: ['井里充满阴冷的空气', '冷气沉入井口', '石井寒雾', '井中阴风'],
  },
  events: ['spawn'], kind: 'vapour', objects: ['well'], elemental: true,
  timing: 'once', duration: 3, extent: 2.05, extentMax: 3.15, center: [0, 0.36],
  params: {
    radius: { default: 1.75, min: 1.2, max: 2.15, about: 'Size of the well and the air it draws in.' },
    depth: { default: 0.36, min: 0.22, max: 0.51, about: 'Height of the exposed stone courses in well radii.' },
    height: { default: 1.22, min: 0.76, max: 1.54, about: 'Height above the opening where the cold air gathers.' },
    count: { default: 5, min: 3, max: 8, about: 'Number of currents drawn into the shaft.' },
    curl: { default: 0.22, min: 0.08, max: 0.38, about: 'Sideways sweep of the descending currents.' },
    thickness: { default: 0.135, min: 0.074, max: 0.21, about: 'Width of each veil of cold air in well radii.' },
    fillTime: { default: 0.62, min: 0.34, max: 0.8, about: 'Fraction of the play before the mist reaches the rim.' },
  },
  variants: {
    cistern: { about: 'A wide, shallow cistern catches a slow sea-green haze.', colors: ['#54c9be', '#17425d', '#a4ebe3'], params: { radius: 2.12, depth: 0.22, height: 0.84, fillTime: 0.79 } },
    winter: { about: 'Thick silver drafts flood a frozen well in a hurry.', colors: ['#8accff', '#204589', '#c2fcff'], params: { count: 7, thickness: 0.13, fillTime: 0.38 }, speed: 1.22 },
    haunted: { about: 'A few twisting violet threads sink into a narrow well.', colors: ['#9973dd', '#371554', '#d2a3ff'], params: { radius: 1.38, depth: 0.5, height: 1.5, curl: 0.37, count: 3 }, speed: 0.8 },
  },
  build(fx) {
    const { radius, depth, height, count, curl, thickness, fillTime } = fx.p as Record<
      'radius' | 'depth' | 'height' | 'count' | 'curl' | 'thickness' | 'fillTime', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.int(65536) / 65536;
    const calm = fx.reduced;
    const size = (u: number) => r * ease.outCubic(clamp01(u / 0.15)) * ease.smooth(clamp01((0.935 - u) / 0.22));
    fx.shape(wellCurb, {
      name: 'well', size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { depth, phase },
    });
    fx.shape(wellFog, {
      name: 'mist', size, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: {
        level: u => ease.smooth(clamp01((u - 0.09) / (fillTime - 0.09))),
        drift: u => u * (calm ? 0.75 : 3.8), phase: phase * 9,
      },
    });
    const streams = Math.max(2, Math.round(count * (calm ? 0.5 : 1)));
    for (let i = 0; i < streams; i++) {
      const lane = (i + 0.5) / streams * 2 - 1;
      const bend = fx.rand.int(4096) * Math.PI / 2048;
      const top = height * (0.72 + 0.28 * Math.cos(bend) ** 2) * (calm ? 0.63 : 1);
      const start = 0.18 + 0.66 * ((i * 0.618 + phase) % 1);
      const duration = 1.52 + 0.34 * Math.sin(bend) ** 2;
      fx.ribbon({
        name: 'draft', at: start, dur: duration, segments: 38,
        path: (s, u) => {
          const drift = Math.sin(7.4 * s - u * (calm ? 0.6 : 3.7) + bend);
          const turn = ease.smooth(clamp01((s - 0.61) / 0.39));
          const angle = bend + turn * 3.6;
          const x = lane * (0.88 - 0.62 * s) + curl * drift * (1 - 0.65 * s);
          const y = top * (1 - s) ** 1.45 - 0.08 * s + 0.065 * Math.sin(7 * s + bend);
          return [r * (x + 0.31 * turn * Math.cos(angle)), r * (y + 0.096 * turn * Math.sin(angle))];
        },
        head: u => calm ? 1 : ease.out(clamp01(u / 0.68)),
        tail: u => calm ? 0 : ease.inOut(clamp01((u - 0.23) / 0.77)),
        width: u => thickness * r * Math.sin(Math.PI * u), taper: s => Math.sin(Math.PI * s) ** 0.7,
        color: i % 2 ? ['secondary', 'accent', 'primary'] : ['primary', 'accent', 'secondary'],
        glow: 0.06, alpha: fx.look.solid > 0 ? 1 : 0.68,
      });
    }
    fx.sound('whoosh', { at: 0.18, volume: 0.32, pitch: 0.65 });
  },
});
