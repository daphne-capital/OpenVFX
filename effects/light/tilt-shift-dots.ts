import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { tiltShiftDots } from '../../shapes/tilt-shift-dots.ts';

function build(fx: Fx) {
  const { radius, rows, dotSize, tilt, dispersion, bevel, dwell } = fx.p as Record<
    'radius' | 'rows' | 'dotSize' | 'tilt' | 'dispersion' | 'bevel' | 'dwell', number>;
  const grain = fx.rand.next();
  const phase = (fx.rand.next() - 0.5) * 0.48;
  const angle = (u: number) => {
    const wave = Math.sin(u * Math.PI * 2 + phase);
    const roll = wave * (1 + dwell * (1 - wave * wave));
    const view = Math.max(-1, Math.min(1, fx.input('tilt', roll)));
    return view * tilt * (fx.reduced ? 0.25 : 1);
  };
  const face = {
    size: radius * Math.sqrt(fx.intensity),
    close: { size: (u: number) => Math.max(0, 1 - u * 1.85) ** 1.35 },
    color: 'primary', color2: 'secondary', color3: 'accent',
  } as const;
  const p = { angle, rows: Math.round(rows), fillRatio: dotSize, dispersion, grain, bevel };
  fx.shape(tiltShiftDots, { ...face, name: 'rims', p: { ...p, layer: 0 }, glow: 0.12 });
  fx.shape(tiltShiftDots, { ...face, name: 'dots', p: { ...p, layer: 1 }, glow: 0.24 });
  fx.shape(tiltShiftDots, { ...face, name: 'glints', color: 'core', p: { ...p, layer: 2 }, glow: 0.65 });
  fx.sound('sparkle', { volume: 0.18, pitch: 1.25 });
}

export default defineEffect({
  id: 'light.tilt-shift-dots',
  title: 'Iridescent tilt dots',
  category: 'light',
  use: 'Place over a foil badge or collectible and set tilt from -1 to 1 to follow its viewing angle, or let it rock automatically.',
  find: {
    en: ['dots change color when tilted', 'iridescent dot pattern', 'angle dependent color shift', 'holographic foil dots', 'lenticular dots'],
    zh: ['倾斜时圆点变色', '随视角变色的光点', '全息箔点阵', '虹彩圆点'],
  },
  events: ['ui.target'],
  timing: 'reactive', duration: 3, release: 0.45,
  extent: 2.3, extentMax: 3.1,
  kind: 'sweep', objects: [],
  params: {
    radius: { default: 2.3, min: 1.5, max: 3.1, about: 'Half-width of the foil field in units.' },
    rows: { default: 4, min: 2, max: 6, about: 'Dot rings from the centre to the edge of the lattice.' },
    dotSize: { default: 0.41, min: 0.29, max: 0.46, about: 'Dot radius as a fraction of the spacing.' },
    tilt: { default: 0.87, min: 0.35, max: 1.08, about: 'Maximum turn away from the viewer in radians.' },
    dispersion: { default: 0.78, min: 0.22, max: 1.3, about: 'Spread of local viewing angles across the foil.' },
    bevel: { default: 0.17, min: 0.08, max: 0.34, about: 'Share of the dot radius occupied by the rim.' },
    dwell: { default: 0.12, min: -0.65, max: 0.48, about: 'How long the automatic tilt lingers near either extreme.' },
  },
  variants: {
    sequins: { about: 'Large, closely spaced sequins tilt sharply from side to side.', params: { rows: 2, dotSize: 0.46, tilt: 1.04, bevel: 0.27 } },
    fineFoil: { about: 'A fine screen of tiny dots catches a broad diagonal colour band.', params: { rows: 6, dotSize: 0.34, dispersion: 1.25 }, speed: 0.74 },
    opal: { about: 'A shallow rock shifts polished dots from lavender through mint to peach.', colors: ['#46e3c1', '#a16bfa', '#ff976b'], params: { tilt: 0.52, dispersion: 0.47, dwell: -0.52 } },
  },
  build,
  reduced: build,
});
