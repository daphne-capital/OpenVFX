import { defineEffect } from '../../core/index.ts';
import { pedestalProfile } from '../../shapes/pedestal-silhouette.ts';

export default defineEffect({
  id: 'light.pedestal-silhouette',
  title: 'Faint glowing pedestal silhouette',
  category: 'light',
  use: 'Place at the centre of an empty relic stand to mark where a missing treasure belongs.',
  find: {
    en: ['faint glowing pedestal silhouette', 'ghostly plinth outline', 'empty relic stand', 'dim altar rim light', 'luminous stone podium'],
    zh: ['微光底座剪影', '幽光石台轮廓', '空置圣物台', '发光祭坛边缘'],
  },
  events: ['checkpoint'],
  timing: 'sustained', duration: 3, release: 0.56,
  extent: 1.52, extentMax: 1.95,
  kind: 'glow', objects: ['stone'], elemental: true,
  params: {
    radius: { default: 1.08, min: 0.76, max: 1.42, about: 'Half the width of the bottom step.' },
    height: { default: 2.16, min: 1.32, max: 2.68, about: 'Height from the lowest step to the back of the crown.' },
    waist: { default: 0.51, min: 0.38, max: 0.66, about: 'Width of the recessed shaft relative to the base.' },
    bevel: { default: 0.044, min: 0.024, max: 0.075, about: 'Thickness of the light tracing the bevels.' },
    falloff: { default: 0.27, min: 0.12, max: 0.42, about: 'Reach of the soft light around the silhouette.' },
    grooves: { default: 5, min: 3, max: 7, about: 'Number of light-catching cuts in the front of the stone.' },
    pulseRate: { default: 1, min: 1, max: 3, about: 'Breaths of light in one three-second cycle.' },
  },
  variants: {
    shrine: { about: 'A tall narrow votive stand edged in warm gold.', colors: ['#ffbf50', '#70353f', '#fff1ac'], params: { height: 2.64, waist: 0.41, radius: 0.86, grooves: 3 } },
    dais: { about: 'A broad low platform with a cool turquoise rim.', colors: ['#4bffd0', '#264a85', '#96efff'], params: { height: 1.36, radius: 1.39, waist: 0.65, grooves: 7 } },
    phantom: { about: 'A hollow violet trace marks a stand that has vanished.', parts: { stone: { off: true } }, colors: ['#c194ff', '#6c5aff', '#ff9ad7'], params: { falloff: 0.4, bevel: 0.062, pulseRate: 2 } },
  },
  build(fx) {
    const { radius, height, waist, bevel, falloff, grooves, pulseRate } = fx.p;
    const box = Math.max(radius, height * 1.116 / 2.09) + falloff + 0.06;
    const phase = fx.rand.range(0, Math.PI * 2);
    const rate = Math.round(pulseRate) * Math.PI * 2;
    const profile = {
      span: radius / box, rise: height / (2.09 * box), waist, bevel: bevel / box,
      spread: falloff / box, grooves: Math.round(grooves),
    };
    const size = box * Math.sqrt(fx.intensity);
    const close = { size: (u: number) => Math.pow(Math.max(0, 1 - u / 0.85), 2) };
    const beat = (u: number) => 0.5 + 0.5 * Math.sin(rate * u + phase);
    fx.shape(pedestalProfile, {
      name: 'aura', dur: 3, size, close, color: 'secondary', color2: 'primary', glow: 0.64,
      p: { ...profile, pass: 0, beat },
    });
    fx.shape(pedestalProfile, {
      name: 'stone', dur: 3, size, close, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { ...profile, pass: 1 },
    });
    fx.shape(pedestalProfile, {
      name: 'rim', dur: 3, size, close, color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.48,
      p: { ...profile, pass: 2, beat },
    });
    fx.shape(pedestalProfile, {
      name: 'inlay', dur: 3, size, close, color: 'primary', color2: 'accent', glow: 0.42,
      p: { ...profile, pass: 3, beat: u => beat(u - 0.1) },
    });
    fx.sound('sparkle', { volume: 0.18 });
  },
});
