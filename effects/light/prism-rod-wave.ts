import { defineEffect } from '../../core/index.ts';
import type { ShapeSpec } from '../../core/types.ts';
import { prismRodWave } from '../../shapes/prism-rod-wave.ts';

type Control = 'count' | 'span' | 'height' | 'thickness' | 'arch' | 'travel' | 'breadth' | 'glint';

function passes(count: number, span: number, height: number, thickness: number, arch: number,
  travel: number, breadth: number, glint: number, intensity: number, phase: number, calm: number): ShapeSpec[] {
  const rods = Math.round(count);
  const pitch = span * 2 / rods;
  const reach = Math.max(span + 0.08, height + 1.45 * pitch * glint + 0.04);
  const size = reach * Math.sqrt(intensity);
  const p = { rods, pitch, height, thickness, arch, travel, breadth, glint, phase, reach, calm };
  return [
    { name: 'rods', size, dur: 1.6, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, p },
    { name: 'spectrum', size, dur: 1.6, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.38, p: { ...p, pass: 1 } },
    { name: 'glints', size, dur: 1.6, color: 'core', color2: 'primary', glow: 0.62, p: { ...p, pass: 2 } },
  ];
}

export default defineEffect({
  id: 'light.prism-rod-wave',
  title: 'Prism color wave across rods',
  category: 'light',
  use: 'Center on a bank of crystal rods when a spell sends a wave of color from the leftmost rod to the right.',
  find: {
    en: ['prism color wave across rods', 'rainbow sweep over glass rods', 'crystal bars lighting up in sequence', 'spectrum ripple through light tubes'],
    zh: ['棱镜彩光扫过晶棒', '玻璃棒上的彩虹波', '水晶柱依次点亮', '流过灯管的七彩光波'],
  },
  events: ['spell.cast', 'charge.release'],
  timing: 'once', duration: 1.68, extent: 2.68, extentMax: 3.22,
  kind: 'sweep', objects: ['rods'], elemental: true,
  params: {
    count: { default: 9, min: 5, max: 13, about: 'Number of upright rods in the bank.' },
    span: { default: 2.6, min: 1.85, max: 3.12, about: 'Half the width of the row in world units.' },
    height: { default: 1.65, min: 1.1, max: 2.15, about: 'Half the length of the tallest rod.' },
    thickness: { default: 0.62, min: 0.4, max: 0.82, about: 'Share of each slot filled by glass.' },
    arch: { default: 0.34, min: 0.05, max: 0.56, about: 'Fraction by which the outer rods are shorter than the middle ones.' },
    travel: { default: 0.49, min: 0.3, max: 0.61, about: 'Fraction of the play separating the first and last crests.' },
    breadth: { default: 0.2, min: 0.12, max: 0.32, about: 'How long the spectral trail lingers on each rod.' },
    glint: { default: 0.36, min: 0.18, max: 0.48, about: 'Reach of each crown glint relative to the rod spacing.' },
  },
  variants: {
    aurora: { about: 'A slow, wide curtain of violet and green light for a portal opening.', speed: 0.75, colors: ['#7dfaff', '#7637d9', '#42ff99'], params: { count: 13, height: 2.1, arch: 0.07, breadth: 0.31 } },
    chime: { about: 'Five golden chimes answer in quick succession for a puzzle solved.', speed: 1.35, colors: ['#ffbd39', '#c74531', '#fff07d'], params: { count: 5, span: 2, arch: 0.48, thickness: 0.46, glint: 0.46 } },
    scanner: { about: 'A narrow line scans a low bank of broad bars for an activation cue.', params: { height: 1.12, span: 3, thickness: 0.81, breadth: 0.13, travel: 0.6, arch: 0.1 }, parts: { glints: { off: true } } },
  },
  build(fx) {
    const { count, span, height, thickness, arch, travel, breadth, glint } = fx.p as Record<Control, number>;
    for (const layer of passes(count, span, height, thickness, arch, travel, breadth, glint, fx.intensity, fx.rand.angle(), 0)) {
      fx.shape(prismRodWave, layer);
    }
    fx.sound('sweep', { at: 0.13, volume: 0.34, pitch: 1.12 });
    fx.sound('sparkle', { at: 0.54, volume: 0.32, pitch: 1.2 });
  },
  reduced(fx) {
    const { count, span, height, thickness, arch, travel, breadth, glint } = fx.p as Record<Control, number>;
    for (const layer of passes(count, span, height, thickness, arch, travel, breadth, glint, fx.intensity, fx.rand.angle(), 1)) {
      fx.shape(prismRodWave, layer);
    }
    fx.sound('sweep', { at: 0.13, volume: 0.34, pitch: 1.12 });
    fx.sound('sparkle', { at: 0.54, volume: 0.32, pitch: 1.2 });
  },
});
