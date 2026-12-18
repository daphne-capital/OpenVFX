import { defineEffect } from '../../core/index.ts';
import { fadingGold } from '../../shapes/fading-gold.ts';

export default defineEffect({
  id: 'light.fading-gold',
  title: 'Warm gold light fading',
  category: 'light',
  use: 'Place at the centre of a light as it goes out, leaving a soft golden afterglow.',
  find: {
    en: ['warm gold light fading', 'golden glow fading out', 'soft light dimming', 'amber afterglow', 'light going out'],
    zh: ['温暖金光渐暗', '金色光晕消退', '暖光熄灭', '琥珀色余光'],
  },
  events: ['pickup.coin'],
  timing: 'once',
  duration: 1.5,
  extent: 1.65,
  extentMax: 2.35,
  kind: 'glow',
  objects: [],
  params: {
    radius: { default: 1.65, min: 0.9, max: 2.35, about: 'Outer reach of the light including its penumbra.' },
    width: { default: 1, min: 0.38, max: 1, about: 'Width relative to height, from a narrow opening to a full pool.' },
    roundness: { default: 1, min: 0, max: 1, about: 'Corner rounding from sharp panes to circular light.' },
    columns: { default: 1, min: 1, max: 4, about: 'Number of lit openings across the glow.' },
    rows: { default: 1, min: 1, max: 3, about: 'Number of lit openings from top to bottom.' },
    softness: { default: 0.41, min: 0.13, max: 0.54, about: 'Share of the light that spills past the opening.' },
    focus: { default: 0.82, min: 0.42, max: 1.15, about: 'Breadth of the brightest region inside each opening.' },
    decay: { default: 1.5, min: 0.85, max: 2.8, about: 'How quickly the light dims after the source switches off.' },
  },
  variants: {
    doorway: {
      about: 'A tall opening fades from warm amber to darkness as a doorway loses its light.',
      params: { width: 0.48, roundness: 0.04, softness: 0.21, focus: 1.13, decay: 1.17 },
      colors: ['#ffb443', '#df6b23', '#ffe490', '#fff6cf'],
    },
    pinkGoldPanes: {
      about: 'Two rows of alternating pink and gold window lights go dark together.',
      params: { columns: 3, rows: 2, roundness: 0.09, softness: 0.16, focus: 1.06 },
      colors: ['#ff83ac', '#ffbf44', '#ffe5ad', '#fff7dc'], speed: 0.8,
    },
    ember: {
      about: 'A tiny concentrated coal of orange light dies away quickly.',
      colors: ['#ff792c', '#c63212', '#ffb533', '#fff1a5'],
      params: { focus: 0.46, softness: 0.53, decay: 2.3 }, scale: 0.59, speed: 1.45,
    },
  },
  build(fx) {
    const p = fx.p;
    const radius = p.radius * Math.sqrt(fx.intensity);
    const offset = 0.11;
    const flat = fx.look.solid > 0;
    const tall = 0.96 - p.softness;
    const aperture = {
      wide: tall * p.width, tall, roundness: p.roundness, columns: Math.round(p.columns), rows: Math.round(p.rows),
      focus: p.focus, offset,
    };
    const dim = (u: number) => Math.pow(1 - u, p.decay) * (1 + 0.5 * u);
    const size = (u: number) => radius * (flat ? Math.pow(dim(Math.min(1, u / 0.96)), 0.63) : 1 - 0.32 * u * u);
    const fade = (strength: number) => (u: number) => flat ? 1 : strength * dim(u);
    fx.shape(fadingGold, {
      name: 'halo', dur: 1.5, size, alpha: fade(0.54), glow: 0.65,
      color: fx.recoloured('halo') ? 'secondary' : 'gold', color2: fx.recoloured('halo') ? 'primary' : 'gold',
      p: { ...aperture, blur: p.softness, band: 0 },
    });
    fx.shape(fadingGold, {
      name: 'light', dur: 1.35, size, alpha: fade(0.91), glow: 0.24,
      color: fx.recoloured('light') ? 'primary' : 'gold', color2: fx.recoloured('light') ? 'secondary' : 'gold',
      color3: fx.recoloured('light') ? 'accent' : 'gold',
      p: { ...aperture, blur: p.softness * 0.76, band: 1 },
    });
    fx.shape(fadingGold, {
      name: 'heart', dur: 1.08, size, alpha: fade(0.87), glow: 0.36,
      color: fx.recoloured('heart') ? 'accent' : 'gold', color2: fx.recoloured('heart') ? 'accent' : 'gold', color3: fx.recoloured('heart') ? 'core' : 'gold',
      p: { ...aperture, band: 2 },
    });
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { volume: 0.18, pitch: 0.75 });
  },
});
