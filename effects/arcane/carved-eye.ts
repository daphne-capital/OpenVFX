import { defineEffect, ease } from '../../core/index.ts';
import { eyeStone, eyeRecess, eyeThread, eyeIris } from '../../shapes/carved-eye.ts';

type Control = 'radius' | 'arch' | 'width' | 'ray' | 'iris' | 'pupil' | 'flutes' | 'wear' | 'glimmer' | 'pulse';

export default defineEffect({
  id: 'arcane.carved-eye',
  title: 'Faint glowing carved eye',
  category: 'arcane',
  use: 'Centre on a hidden door or shrine while its carved eye is watching the player.',
  find: {
    en: ['faint glowing carved eye', 'dimly lit eye engraving', 'watching eye stone relief', 'glowing eye glyph', 'slit pupil ward'],
    zh: ['微微发光的石刻眼睛', '暗光眼形雕纹', '守护之眼', '石板上的眼睛', '竖瞳符文'],
  },
  events: ['objective', 'ui.target'],
  timing: 'sustained', duration: 4, release: 0.6,
  extent: 2, extentMax: 2.6,
  kind: 'glyph', objects: ['slate', 'groove'], elemental: true,
  params: {
    radius: { default: 1.95, min: 1.25, max: 2.55, about: 'Half-width of the stone and the mark it carries.' },
    arch: { default: 0.31, min: 0.24, max: 0.36, about: 'Height of each lid above or below the centre.' },
    width: { default: 0.04, min: 0.026, max: 0.055, about: 'Breadth of the chisel and the light in its cut.' },
    ray: { default: 0.105, min: 0.05, max: 0.15, about: 'Length of the small cuts above and below the lids.' },
    iris: { default: 0.79, min: 0.61, max: 0.93, about: 'Iris radius as a fraction of the lid height.' },
    pupil: { default: 0.22, min: 0.11, max: 0.39, about: 'Width of the central slit relative to the iris.' },
    flutes: { default: 18, min: 8, max: 28, about: 'Number of alternating facets around the iris.' },
    wear: { default: 0.85, min: 0.26, max: 1.25, about: 'Depth of the chips and grain in the slate.' },
    glimmer: { default: 0.72, min: 0.4, max: 1.18, about: 'Strength of the light leaking from the grooves.' },
    pulse: { default: 0.48, min: 0.17, max: 0.8, about: 'Share of the cycle spent sending light toward the corners.' },
  },
  variants: {
    sentry: { about: 'A narrow red warning eye with a thin pupil and a swift pulse.',
      colors: ['#ef6033', '#711d36', '#ffa04d', '#fff0af'], params: { arch: 0.24, pupil: 0.12, ray: 0.06, pulse: 0.24, glimmer: 1.08 } },
    oracle: { about: 'A wide, many-faceted golden iris for a waking oracle.',
      colors: ['#ffbf51', '#624267', '#fff7bb', '#fffdeb'], params: { arch: 0.356, iris: 0.92, flutes: 26, width: 0.05, wear: 0.32 } },
    forgotten: { about: 'A small weathered green seal with a slow, weak glimmer.',
      colors: ['#75dfbc', '#284344', '#c6e887', '#d8ffdf'], params: { radius: 1.45, wear: 1.22, glimmer: 0.5, pulse: 0.76, pupil: 0.35, flutes: 9 } },
  },
  build(fx) {
    const { radius, arch, width, ray, iris, pupil, flutes, wear, glimmer, pulse } = fx.p as Record<Control, number>;
    const grain = fx.rand.next();
    const size = radius * Math.sqrt(fx.intensity);
    const close = { size: (u: number) => 1 - ease.inOut(Math.min(1, u / 0.86)) };
    const channel = { arch, width, ray };
    // The pupil tightens first. Light travels to the corners, then settles back into the cut.
    const breath = (u: number) => 0.5 - 0.5 * Math.cos(2 * Math.PI * (u < pulse ? u / pulse * 0.5 : 0.5 + 0.5 * (u - pulse) / (1 - pulse)));
    const wave = (u: number) => fx.reduced ? 0.44 + 0.06 * Math.sin(2 * Math.PI * u) : breath(u);
    const power = (u: number) => glimmer * (0.38 + 0.79 * wave(u));
    const stoneHeight = Math.max(1, (arch + 0.097 + ray + 1.6 * width + 0.07) / 0.62);
    fx.shape(eyeStone, { name: 'slate', size, close, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { grain, wear, stoneHeight, tint: fx.recoloured('slate') ? 1 : 0.38 } });
    fx.shape(eyeRecess, { name: 'groove', size, close, color: 'secondary', color2: 'accent', color3: 'core',
      p: { ...channel, grain } });
    fx.shape(eyeThread, { name: 'filament', size, close, color: 'primary', color2: 'accent', color3: 'core', glow: 0.56,
      p: { ...channel, power, crest: u => 0.04 + 0.7 * wave(u) } });
    fx.shape(eyeIris, { name: 'iris', size: size * arch * iris / 0.81, close,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.12,
      p: { count: Math.round(flutes), grain, power, pupil: u => pupil * (1.22 - 0.48 * wave((u + 0.09) % 1)) } });
    fx.light({ name: 'filament', radius: size * 0.72, color: 'primary', intensity: u => power(u) * 0.22 });
    fx.sound('sparkle', { pitch: 0.62, volume: 0.17 });
  },
});
