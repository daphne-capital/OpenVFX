import { defineEffect, keys } from '../../core/index.ts';
import { groundBand } from '../../shapes/ground-band.ts';

const turn = 2 * Math.PI;

export default defineEffect({
  id: 'ui.ground-circle',
  title: 'Ground circle',
  category: 'ui',
  use: 'Place at the centre of a circular floor area to hold a clean outline around it without covering the ground inside.',
  find: {
    en: ['ground circle', 'plain floor ring', 'circle on the ground', 'hollow circle under feet', 'circular area outline', 'ground radius indicator'],
    zh: ['地面圆圈', '地面圆环', '脚下的圈', '空心圆', '圆形范围轮廓', '地上画圈'],
  },
  events: ['ui.select'],
  timing: 'sustained',
  duration: 3,
  release: 0.45,
  extent: 1.95,
  extentMax: 3.3,
  kind: 'rings',
  objects: [],
  params: {
    radius: { default: 1.5, min: 1.05, max: 2.5, about: 'Distance from the centre to the middle of the outer stroke in ground units.' },
    width: { default: 0.115, min: 0.08, max: 0.16, about: 'Outer stroke thickness as a fraction of the radius.' },
    gap: { default: 0.082, min: 0.025, max: 0.16, about: 'Clear space between the strokes as a fraction of the radius.' },
    innerWidth: { default: 0.062, min: 0.043, max: 0.09, about: 'Thickness of the fine inside line relative to the radius.' },
    count: { default: 2, min: 1, max: 8, about: 'Number of evenly spaced reflections on the outer stroke, rounded to a whole number.' },
    coverage: { default: 0.38, min: 0.15, max: 0.85, about: 'Share of the circumference caught by the reflections.' },
    pulse: { default: 0.18, min: 0, max: 0.45, about: 'Depth of the slow change in line weight; 0 keeps the circle still.' },
  },
  variants: {
    hairline: { about: 'A fine single outline for keeping the floor visible beneath a unit.', params: { width: 0.08, coverage: 0.2, pulse: 0 }, parts: { innerLine: { off: true } } },
    broad: { about: 'A wide, warm double band for boundaries on busy terrain.', colors: ['#ffad39', '#ba421c', '#fff3a2'], params: { width: 0.15, innerWidth: 0.075, gap: 0.095, count: 1, coverage: 0.55 } },
    measured: { about: 'A cool circle with eight separate highlights for reading spacing around a large area.', colors: ['#428adc', '#3e419d', '#77ffee'], params: { radius: 2.1, count: 8, coverage: 0.58, gap: 0.14, pulse: 0.08 } },
  },
  build(fx) {
    const { radius, width, gap, innerWidth, count, coverage, pulse } = fx.p as Record<
      'radius' | 'width' | 'gap' | 'innerWidth' | 'count' | 'coverage' | 'pulse', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, turn);
    const thickness = 1 + 0.32 * fx.look.solid;
    const weight = (u: number) => thickness * (1 - pulse * (0.5 - 0.5 * Math.cos(turn * u)));
    const close = { size: keys([0, 1], [0.18, 0.94], [0.68, 0.25], [0.82, 0]) };
    const inset = 1 - gap - thickness * (width + innerWidth) / 2;
    const band = { space: 'ground' as const, size: r * 1.2, close };
    fx.shape(groundBand, {
      ...band, name: 'innerLine', color: 'secondary', color2: 'primary', glow: 0.1,
      p: { radius: inset / 1.2, width: u => innerWidth * weight(u + 0.5) / 1.2 },
    });
    fx.shape(groundBand, {
      ...band, name: 'rim', color: 'primary', color2: 'secondary', glow: 0.22,
      p: { radius: 1 / 1.2, width: u => width * weight(u) / 1.2 },
    });
    const n = Math.round(count);
    fx.shape(groundBand, {
      ...band, name: 'reflections', color: 'accent', color2: 'core', glow: 0.35,
      p: { radius: 1 / 1.2, width: u => width * 0.82 * weight(u) / 1.2, runs: n, coverage,
        phase: u => phase + pulse * Math.sin(turn * u) / n },
    });
    fx.sound('sweep', { volume: 0.16, pitch: 1.25 });
  },
});
