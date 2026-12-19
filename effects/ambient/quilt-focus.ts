import { defineEffect, ease } from '../../core/index.ts';
import { quiltFocus } from '../../shapes/quilt-focus.ts';

export default defineEffect({
  id: 'ambient.quilt-focus',
  title: 'Focus shifts across quilt folds',
  category: 'ambient',
  use: 'Centre on a quilt in a close-up to pull focus from the near stitches to the folds on the far side.',
  find: {
    en: ['focus shifts across quilt folds', 'rack focus on patchwork blanket', 'shallow depth of field on fabric', 'quilt stitches come into focus'],
    zh: ['焦点扫过被子褶皱', '拼布被移焦', '织物浅景深', '绗缝针脚逐渐清晰'],
  },
  events: ['land'],
  timing: 'once',
  duration: 3.4,
  extent: 2.2,
  kind: 'sweep',
  objects: ['quilt'],
  params: {
    folds: { default: 2.4, min: 1.5, max: 3.5, about: 'Broad folds across the blanket.' },
    loft: { default: 0.88, min: 0.35, max: 1.2, about: 'Height of the batting under the seams.' },
    patches: { default: 4.2, min: 3, max: 6, about: 'Diamond panels across the cloth before draping.' },
    stitches: { default: 6, min: 3, max: 9, about: 'Running stitches along each side of a panel.' },
    aperture: { default: 0.34, min: 0.2, max: 0.56, about: 'Half-width of the strip of sharp fabric.' },
    tilt: { default: 0.3, min: -0.65, max: 0.7, about: 'Slope of the plane of focus across the quilt.' },
    pull: { default: 0.68, min: 0.38, max: 0.78, about: 'Fraction of the shot spent changing focus.' },
  },
  variants: {
    heirloom: { about: 'A slow look across oversized rose and ivory patchwork.',
      colors: ['#e5b797', '#824559', '#fff1ce', '#fff7dc'], params: { patches: 3, folds: 1.6, aperture: 0.46, pull: 0.78 } },
    midnight: { about: 'A narrow slice of contrast picks out tiny stitches on a deep indigo coverlet.',
      colors: ['#497996', '#272145', '#d18068', '#ffe5bc'], params: { patches: 5.6, aperture: 0.22, tilt: -0.55, stitches: 8 } },
    quickPull: { about: 'A short focus pull over tightly bunched folds and chunky seams.',
      speed: 1.3, params: { pull: 0.42, folds: 3.3, loft: 1.18, tilt: 0.66, stitches: 3 } },
  },
  build(fx) {
    const { folds, loft, patches, stitches, aperture, tilt, pull } = fx.p as Record<
      'folds' | 'loft' | 'patches' | 'stitches' | 'aperture' | 'tilt' | 'pull', number>;
    const phase = fx.rand.range(0, 2 * Math.PI);
    const span = fx.reduced ? 0.18 : 0.78;
    const focus = (u: number) => span * (2 * ease.smooth(Math.max(0, Math.min(1, (u - 0.48) / pull + 0.5))) - 1);
    // Reserve space for the defocused hem even when the cloth is only a few pixels wide.
    const envelope = (u: number) => ease.smooth(Math.max(0, Math.min(1, u / 0.1, (0.97 - u) / 0.12)));
    const size = (u: number) => 2.2 * Math.sqrt(fx.intensity * envelope(u));
    const framing = (u: number) => 0.96 * Math.sqrt(envelope(u));
    const stitchCount = fx.look.theme.pixel > 0 ? 2 + (stitches - 3) * 0.45 : stitches;
    const p = { framing, phase, folds, loft, patches, stitches: Math.round(stitchCount), focus, tilt,
      aperture: aperture * (fx.reduced ? 1.45 : 1) };
    fx.shape(quiltFocus, { name: 'quilt', size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: { ...p, part: 0 } });
    fx.shape(quiltFocus, { name: 'embroidery', size, color: 'accent', color2: 'secondary', color3: 'core', glow: 0, p: { ...p, part: 1 } });
    fx.shape(quiltFocus, { name: 'stitches', size, color: 'core', color2: 'secondary', color3: 'primary', glow: 0, p: { ...p, part: 2 } });
    fx.sound('whoosh', { at: fx.duration * (0.48 - 0.34 * pull), volume: 0.09, pitch: 0.82 });
  },
});
