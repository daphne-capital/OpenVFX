import { defineEffect, keys } from '../../core/index.ts';
import { prismRotor } from '../../shapes/prism-rotor.ts';

function wheel(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { radius, panes, turns, strobe, bore, gap, spread, bend } = fx.p as Record<'radius' | 'panes' | 'turns' | 'strobe' | 'bore' | 'gap' | 'spread' | 'bend', number>;
  const size = radius * Math.sqrt(fx.intensity) / 0.72;
  const close = { size: keys([0, 1], [0.18, 0.94], [0.66, 0.12], [0.8, 0], [1, 0]) };
  const phase = (u: number) => calm ? 0 : Math.round(turns) * u;
  // A short attack with a longer decay, two beats a second. The panes
  // stay lit between beats and the quiet version holds a steady exposure.
  const pulse = (u: number) => calm ? 0.22 : strobe * Math.pow(0.5 + 0.5 * Math.cos(8 * Math.PI * u), 6);
  const p = { panes: Math.round(panes), bore, gap, spread, bend, pulse, phase };
  fx.shape(prismRotor, {
    name: 'halo', size, close, dur: 2, glow: 0.58,
    color: 'primary', color2: 'secondary', color3: 'accent', p: { ...p, band: 1 },
  });
  fx.shape(prismRotor, {
    name: 'panes', size, close, dur: 2, glow: 0.12,
    color: 'primary', color2: 'secondary', color3: 'accent', p: { ...p, band: 0 },
  });
  fx.shape(prismRotor, {
    name: 'lens', size, close, dur: 2, glow: 0.32,
    color: 'core', color2: 'primary', color3: 'accent', p: { ...p, band: 2 },
  });
  fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.22 });
}

export default defineEffect({
  id: 'light.strobing-color-wheel',
  title: 'Strobing spinning color wheel',
  category: 'light',
  use: 'Centre the spinning panes of pulsing coloured light on a stage fixture or a charged pickup.',
  find: {
    en: ['strobing spinning color wheel', 'rotating colour wheel', 'pulsing disco light', 'spinning color wheel light halo'],
    zh: ['频闪旋转色轮', '旋转彩色光环', '舞台闪光灯'],
  },
  events: ['pickup.coin'],
  timing: 'loop', duration: 2, release: 0.4,
  extent: 1.6, extentMax: 2.25,
  kind: 'orbit', objects: [],
  params: {
    radius: { default: 1.15, min: 0.75, max: 1.62, about: 'Radius of the coloured wheel inside its halo.' },
    panes: { default: 12, min: 5, max: 20, about: 'Number of separate panes around the wheel.' },
    turns: { default: 2, min: 1, max: 3, about: 'Whole turns the wheel makes every two seconds.' },
    strobe: { default: 0.9, min: 0, max: 1, about: 'Strength of the light pulses, 0 for steady light.' },
    bore: { default: 0.15, min: 0.09, max: 0.55, about: 'Radius of the inner aperture as a share of the light field.' },
    gap: { default: 0.055, min: 0.015, max: 0.26, about: 'Share of a pane left open between colours.' },
    spread: { default: 0.14, min: 0.08, max: 0.24, about: 'Width and reach of the broken halo around the wheel.' },
    bend: { default: 0.065, min: -0.16, max: 0.25, about: 'Sweep of the pane edges, from backward to forward.' },
  },
  variants: {
    lightHalo: {
      about: 'A steady spinning rainbow ring leaves the centre open for a character or icon.',
      colors: ['#ff385b', '#ffdc36', '#12d5ff'], params: { bore: 0.52, spread: 0.23, strobe: 0, panes: 18, turns: 1 },
      parts: { lens: { off: true } },
    },
    pinwheel: {
      about: 'Five broad hooked blades curl around a hot centre for a playful spinner.',
      colors: ['#ff517b', '#ffae31', '#ac47f8'], params: { panes: 5, bend: 0.24, gap: 0.19, bore: 0.1 },
    },
    iceBeacon: {
      about: 'A compact icy beacon rotates slowly around an oversized lens.',
      colors: ['#37ffe6', '#416bff', '#b9f6ff'], params: { radius: 0.82, bore: 0.32, panes: 8, turns: 1, bend: -0.12 },
    },
  },
  build(fx) { wheel(fx, false); },
  reduced(fx) { wheel(fx, true); },
});
