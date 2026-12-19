import { defineEffect, keys } from '../../core/index.ts';
import { softenedEdge } from '../../shapes/edge-highlight-softening.ts';

export default defineEffect({
  id: 'light.edge-highlight-softening',
  title: 'Crisp edge highlight softening',
  category: 'light',
  use: 'Center on a tile as it loses focus to let its sharp upper-right highlight diffuse into a soft rim.',
  find: {
    en: ['crisp edge highlight softening', 'hard specular edge turning soft', 'corner highlight diffuses', 'bevel gleam fading into a glow', 'rim light losing focus'],
    zh: ['锐利边缘高光变柔和', '转角高光晕开', '边缘反光柔化', '倒角亮边渐隐'],
  },
  events: ['ui.select'],
  timing: 'once', duration: 1.12, kind: 'glow', objects: [],
  extent: 1.58, extentMax: 2.15,
  params: {
    size: { default: 1.55, min: 1, max: 2.12, about: 'Scale of the corner and its reflection in scene units.' },
    radius: { default: 0.31, min: 0.15, max: 0.46, about: 'Bend radius as a fraction of the drawing size.' },
    reach: { default: 1.06, min: 0.68, max: 1.24, about: 'Distance the light travels down each side of the bend.' },
    width: { default: 0.034, min: 0.021, max: 0.05, about: 'Half-width of the initial sharp reflection relative to size.' },
    diffusion: { default: 0.18, min: 0.085, max: 0.235, about: 'Extra spread of the soft light across the edge.' },
    hold: { default: 0.17, min: 0.07, max: 0.38, about: 'Fraction of the play before the crisp line starts to diffuse.' },
    bevel: { default: 0.085, min: 0.055, max: 0.13, about: 'Inset of the return reflection under the edge.' },
  },
  variants: {
    frost: { about: 'A broad icy corner settles slowly into a pale blue haze.', colors: ['#56cdfc', '#3767da', '#adfff9'], speed: 0.72, params: { radius: 0.46, diffusion: 0.23, hold: 0.08 } },
    brass: { about: 'Warm light holds a tight polished bevel before a quick fade.', colors: ['#ffb83a', '#c15228', '#fff29d'], speed: 1.3, params: { radius: 0.16, width: 0.026, hold: 0.36, diffusion: 0.11 } },
    button: { about: 'A short, thick glimmer softens around a small button.', scale: 0.76, params: { reach: 0.72, width: 0.048, bevel: 0.12 }, parts: { returnLight: { off: true } } },
  },
  build(fx) {
    const { size, radius, reach, width, diffusion, hold, bevel } = fx.p as Record<'size' | 'radius' | 'reach' | 'width' | 'diffusion' | 'hold' | 'bevel', number>;
    const flat = fx.look.solid > 0;
    const bias = (fx.rand.next() - 0.5) * 0.21;
    const open = keys([0, 0], [0.085, 1], [0.54, 1], [0.69, 0.8], [0.85, 0.36], [0.96, 0]);
    const soften = (u: number) => {
      const f = Math.min(1, Math.max(0, (u - hold) / 0.42));
      return f * f * (3 - 2 * f);
    };
    const base = { size: size * Math.sqrt(fx.intensity), dur: fx.duration };
    const length = (u: number) => reach * (flat ? open(u) ** 1.3 : 0.45 + 0.55 * open(u));
    const flatEnd = keys([0, 0], [0.024, 1], [0.875, 1], [0.91, 0]);
    const blur = (u: number) => flat ? 0 : soften(u);
    // The centre line stays on the edge. As it loses definition, the shoulders take over.
    fx.shape(softenedEdge, {
      ...base, name: 'bloom', color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.32,
      p: { radius, bias, reach: length, blur, width: u => open(u) * (width * 1.75 + diffusion * soften(u)) },
      alpha: u => flat ? flatEnd(u) : open(u) * (0.54 + 0.26 * soften(u)),
    });
    fx.shape(softenedEdge, {
      ...base, name: 'returnLight', color: 'secondary', color2: 'primary', color3: 'secondary', glow: 0.14,
      p: { radius, bias: bias - 0.14, offset: -bevel, reach: u => length(u) * 0.83, blur,
        width: u => open(u) * (width * 0.72 + diffusion * 0.34 * soften(u)) },
      alpha: u => flat ? flatEnd(u) : open(u) * (0.9 - 0.5 * soften(u)),
    });
    fx.shape(softenedEdge, {
      ...base, name: 'ridge', color: 'accent', color2: 'primary', color3: 'secondary', glow: 0.28,
      p: { radius, bias, reach: u => length(u) * 0.97, blur,
        width: u => open(u) * (width * 1.25 + diffusion * 0.43 * soften(u)) },
      alpha: u => flat ? flatEnd(u) : open(u) * (1 - 0.6 * soften(u)),
    });
    const sharp = (u: number) => open(u) * (1 - soften(u));
    fx.shape(softenedEdge, {
      ...base, name: 'highlight', color: 'core', color2: 'core', color3: 'accent', glow: 0.58,
      p: { radius, bias: bias + 0.08, reach: u => length(u) * (0.44 + 0.27 * sharp(u)), blur,
        width: u => width * sharp(u) * 0.75 }, alpha: sharp,
    });
    fx.sound('sparkle', { at: 0.06, pitch: 1.24, volume: 0.12 });
  },
});
