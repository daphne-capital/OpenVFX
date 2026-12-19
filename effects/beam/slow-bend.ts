import { defineEffect } from '../../core/index.ts';
import { flexSpan } from '../../shapes/flex-span.ts';

const duration = 3.2;
const smooth = (t: number) => {
  const s = Math.min(1, Math.max(0, t));
  return s * s * (3 - 2 * s);
};

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function draw(fx: Builder, calm: boolean) {
  const { span, depth, sag, loadTime, bays, shadowGap } = fx.p as Record<'span' | 'depth' | 'sag' | 'loadTime' | 'bays' | 'shadowGap', number>;
  const k = Math.sqrt(fx.intensity);
  const yieldAt = loadTime / duration;
  const start = 0.055;
  const load = (u: number) => smooth((u - start) / (yieldAt - start));
  const bend = (u: number) => sag * (calm ? 0.48 + 0.32 * load(u) : load(u));
  const open = (u: number) => smooth(u / 0.09) * smooth((0.965 - u) / 0.16);
  const reach = (u: number) => calm ? 1 : smooth((0.97 - u) / 0.13);
  const strain = (u: number) => smooth((load(u) - 0.24) / 0.76);
  const box = { dur: duration, size: (u: number) => span * k * smooth((0.965 - u) / 0.105), glow: 0 };
  const p = { bend, open, reach, bays: Math.round(bays), depth, strain };
  fx.shape(flexSpan, {
    ...box, name: 'shadow', color: 'secondary',
    p: { ...p, detail: 0, offset: u => shadowGap * open(u), depth: depth * 0.94 },
  });
  fx.shape(flexSpan, {
    ...box, name: 'web', color: 'primary', color2: 'secondary', color3: 'accent',
    p: { ...p, detail: 1 },
  });
  fx.shape(flexSpan, {
    ...box, name: 'flanges', color: 'accent', color2: 'primary', color3: 'core',
    p: { ...p, detail: 2 },
  });
  fx.shape(flexSpan, {
    ...box, name: 'braces', color: 'primary', color2: 'secondary', color3: 'core',
    p: { ...p, detail: 3 },
  });
  fx.shape(flexSpan, {
    ...box, name: 'stress', color: 'core', color2: 'accent', glow: 0.42,
    p: { ...p, detail: 4 },
  });
  fx.sound('hit', { at: loadTime * 0.42, pitch: 0.55, volume: 0.3 });
  fx.sound('hit', { at: loadTime, pitch: 0.4, volume: 0.48 });
  fx.feel({ at: loadTime, shake: 0.08 });
}

export default defineEffect({
  id: 'beam.slow-bend',
  title: 'Heavy beam bending slowly',
  category: 'beam',
  use: 'Place at the middle of a stressed span to show the girder bowing under a heavy load before it gives way.',
  find: {
    en: ['heavy beam bending slowly', 'steel girder sagging under load', 'bridge flex', 'buckling support beam', 'slow structural deformation'],
    zh: ['重梁缓慢弯曲', '钢梁受压下沉', '桥梁挠曲', '承重梁变形'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, extent: 3, extentMax: 3.8,
  kind: 'deform', objects: ['web', 'flanges', 'braces'],
  params: {
    span: { default: 3, min: 2.1, max: 3.8, about: 'Half-length of the beam including its end fittings.' },
    depth: { default: 0.135, min: 0.055, max: 0.18, about: 'Thickness of the beam relative to its length.' },
    sag: { default: 0.59, min: 0.25, max: 0.8, about: 'Maximum deflection as a fraction of the half-span.' },
    loadTime: { default: 2.35, min: 1.3, max: 2.58, about: 'Seconds until the beam carries the full load.' },
    bays: { default: 8, min: 4, max: 13, about: 'Number of stiffening ribs across the web.' },
    shadowGap: { default: 0.08, min: 0.04, max: 0.21, about: 'Distance to the shadow below the loaded span.' },
  },
  variants: {
    lightShadow: {
      about: 'A narrow shaft of light curves away from its dark projected shadow.',
      colors: ['#83efff', '#23194d', '#fff5a6', '#ffffff'],
      params: { depth: 0.058, shadowGap: 0.19, sag: 0.73, loadTime: 1.82 },
      parts: { braces: { off: true }, web: { blend: 'add' }, shadow: { colors: '#241743' } },
    },
    submergedTube: {
      about: 'A blue steel tube bows slowly under water pressure, catching a thin turquoise highlight.',
      colors: ['#6b9cae', '#08283f', '#76e9e8', '#ecffff'],
      speed: 0.62, params: { span: 3.05, depth: 0.095, sag: 0.37, loadTime: 2.58, shadowGap: 0.055 },
      parts: { braces: { off: true }, stress: { off: true } },
    },
    ironBridge: {
      about: 'A long, shallow steel bridge bows just a little between widely spaced braces.',
      colors: ['#7797b2', '#273e56', '#ffab39'], params: { span: 3.65, sag: 0.29, bays: 5, depth: 0.11 },
    },
    buckle: {
      about: 'A short red-hot girder yields abruptly into a deep curve.',
      colors: ['#fc6632', '#782343', '#ffd349'], params: { span: 2.38, depth: 0.17, sag: 0.78, loadTime: 1.36, bays: 6 }, speed: 1.45,
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});
