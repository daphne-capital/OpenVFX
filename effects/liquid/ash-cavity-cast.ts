import { defineEffect, fall } from '../../core/index.ts';
import { ashCast } from '../../shapes/ash-cavity-cast.ts';

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

const duration = 2.8;

type Builder = Parameters<typeof defineEffect>[0]['build'];
const buildCast = (calm: boolean): Builder => fx => {
  const { radius, depth, roughness, thickness, fillTime, count, scatter } = fx.p as Record<
    'radius' | 'depth' | 'roughness' | 'thickness' | 'fillTime' | 'count' | 'scatter', number>;
  const r = radius * Math.sqrt(fx.intensity);
  const size = (u: number) => r * smooth(u / 0.085) * smooth((0.975 - u) / 0.165);
  const level = (u: number) => smooth((u * duration - 0.27) / fillTime);
  const flow = (u: number) => smooth((u * duration - 0.16) / 0.16) * smooth((0.34 + fillTime - u * duration) / 0.26);
  const common = { depth, roughness, thickness, level, flow, motion: calm ? 0.1 : 1 };
  fx.shape(ashCast, {
    name: 'ashBank', size, dur: duration, color: 'secondary',
    p: { ...common, layer: 0 },
  });
  fx.shape(ashCast, {
    name: 'ashBank', size, dur: duration, color: 'accent', color2: 'secondary', color3: 'primary',
    p: { ...common, layer: 3 },
  });
  fx.shape(ashCast, {
    name: 'plaster', size, dur: duration, color: fx.recoloured('plaster') ? 'primary' : 'core', color2: 'accent', color3: 'secondary',
    p: { ...common, layer: 1 },
  });
  fx.shape(ashCast, {
    name: 'pour', size, dur: duration, color: 'accent', color2: 'primary', color3: 'core',
    p: { ...common, layer: 2 },
  });
  fx.sprites({
    name: 'cinders', at: 0.24, emit: 0.23, count: count * fx.intensity,
    sprite: 'shard', from: { shape: 'ring', r: r * 0.30 },
    life: [0.31, 0.64], speed: [0.28 * r, scatter * r * (calm ? 0.38 : 1)],
    gravity: 2.7 * r, drag: 2.6, size: [0.018 * r, 0.041 * r],
    sizeOver: fall(0.36), color: ['accent', 'secondary'], glow: 0,
  });
  fx.sound('hit', { at: 0.28 });
};

export default defineEffect({
  id: 'liquid.ash-cavity-cast',
  title: 'Plaster filling an ash cavity',
  category: 'liquid',
  use: 'Place at the centre of a hollow in volcanic ash as an excavation crew pours plaster to take a cast.',
  find: {
    en: ['liquid plaster filling ash cavity', 'pour gypsum into an ash mould', 'volcanic ash plaster cast', 'archaeology casting', 'plaster slurry rising in a hollow'],
    zh: ['石膏浆填充火山灰空腔', '向灰坑浇注石膏', '考古石膏翻模', '石膏液面上升'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, extent: 1.85, extentMax: 2.35,
  kind: 'liquid', objects: ['ashBank'],
  params: {
    radius: { default: 1.85, min: 1.25, max: 2.35, about: 'Half span of the cast and the broken ash around it.' },
    depth: { default: 0.43, min: 0.27, max: 0.54, about: 'Depth of the exposed hollow relative to the cast radius.' },
    roughness: { default: 0.12, min: 0.035, max: 0.19, about: 'Size of the notches the plaster fills along the ash wall.' },
    thickness: { default: 0.075, min: 0.048, max: 0.118, about: 'Width of the incoming rope of plaster and its spreading foot.' },
    fillTime: { default: 1.52, min: 0.94, max: 1.88, about: 'Seconds for the liquid to rise from floor to lip.' },
    count: { default: 19, min: 6, max: 38, about: 'Number of ash flakes disturbed by the first impact.' },
    scatter: { default: 1.36, min: 0.79, max: 1.92, about: 'Outward speed of the loose ash in radii per second.' },
  },
  variants: {
    gypsum: { about: 'A slow ivory ribbon fills a deep pocket in charcoal ash.', colors: ['#decfb4', '#453f46', '#92877c', '#fffbee'], params: { depth: 0.53, thickness: 0.058, fillTime: 1.85 } },
    patch: { about: 'Quickly fill a shallow, smooth impression with a broad stream.', params: { depth: 0.28, thickness: 0.116, fillTime: 0.96, roughness: 0.045, count: 8 }, speed: 1.28 },
    pumice: { about: 'A large ragged mould scatters loose flakes of rusty pumice.', colors: ['#f5ac68', '#682e26', '#c96e47', '#fff1d4'], params: { radius: 2.18, count: 36, scatter: 1.86, roughness: 0.19 } },
  },
  build: buildCast(false),
  reduced: buildCast(true),
});
