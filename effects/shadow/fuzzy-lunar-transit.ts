import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { lunarMist, lunarTerrain, transitShadow } from '../../shapes/fuzzy-lunar-transit.ts';

export default defineEffect({
  id: 'shadow.fuzzy-lunar-transit',
  title: 'Fuzzy dark spot crossing the moon',
  category: 'shadow',
  use: 'Centre on the full moon when a distant shadow drifts across its face in a night sky or telescope view.',
  find: {
    en: ['fuzzy dark spot crossing moon', 'blurry shadow on the full moon', 'soft lunar transit', 'dark smudge passing over moonlight', 'penumbra crossing lunar disc'],
    zh: ['模糊黑斑掠过月亮', '月面上的朦胧阴影', '黑点划过满月', '月球半影', '月面凌星'],
  },
  events: ['dash'],
  timing: 'once', duration: 3.2,
  extent: 2.35, extentMax: 3.2,
  kind: 'sky', objects: ['moon', 'halo'],
  params: {
    radius: { default: 1.65, min: 1.15, max: 2, about: 'Radius of the moon in world units.' },
    haze: { default: 0.4, min: 0.14, max: 0.6, about: 'Reach of the halo beyond the limb in moon radii.' },
    relief: { default: 0.68, min: 0.2, max: 1, about: 'Contrast of the lunar seas and impact basins.' },
    spot: { default: 0.25, min: 0.13, max: 0.42, about: 'Shadow radius at half darkness relative to the moon.' },
    softness: { default: 0.8, min: 0.32, max: 1.18, about: 'Width of the fuzzy fringe in shadow radii.' },
    latitude: { default: 0.06, min: -0.52, max: 0.52, about: 'Height at midpass in moon radii above the equator.' },
    slope: { default: 0.22, min: -0.48, max: 0.48, about: 'Rise of the track per unit of horizontal travel.' },
    passage: { default: 0.77, min: 0.52, max: 0.9, about: 'Fraction of the play taken by the shadow to pass from clear sky to clear sky.' },
  },
  variants: {
    graze: { about: 'A small quick shadow skims the upper edge of a cold moon.', params: { latitude: 0.5, slope: -0.31, spot: 0.15, passage: 0.58, haze: 0.18 }, colors: ['#97cdea', '#3c598d', '#ecfaff'] },
    eclipse: { about: 'A wide, diffuse shadow slowly dims the centre of a copper moon.', params: { spot: 0.42, softness: 1.16, latitude: 0, slope: 0, passage: 0.9, haze: 0.55 }, colors: ['#ff995a', '#8f3542', '#ffdfae'], speed: 0.8 },
    lowPass: { about: 'A compact shadow travels right to left across the rugged southern highlands.', params: { latitude: -0.42, spot: 0.21, softness: 0.44, slope: 0.4, radius: 1.33, relief: 1 }, reverse: true },
  },
  build(fx) {
    const { radius, haze, relief, spot, softness, latitude, slope, passage } = fx.p as Record<
      'radius' | 'haze' | 'relief' | 'spot' | 'softness' | 'latitude' | 'slope' | 'passage', number>;
    const dur = fx.duration;
    const r = radius * Math.sqrt(fx.intensity);
    const tilt = fx.rand.range(-0.6, 0.6);
    const drift = fx.rand.range(-0.055, 0.055);
    const grain = fx.rand.range(1, 9);
    const smooth = (t: number) => ease.smooth(clamp01(t));
    const open = (u: number) => r * smooth(u / 0.15) * smooth((0.98 - u) / 0.17);
    const size = (u: number) => open(u) / 0.92;
    const span = 1 + spot * (1 + softness);
    const progress = (u: number) => clamp01((u - 0.49) / passage + 0.5);
    const x = (u: number) => (2 * progress(u) - 1) * (fx.reduced ? 0.31 : span);
    fx.shape(lunarMist, {
      name: 'halo', size: u => open(u) * (1 + haze), dur, color: 'primary', color2: 'secondary', glow: 0.36,
      p: { reach: haze },
    });
    fx.shape(lunarTerrain, {
      name: 'moon', size, dur, color: 'core', color2: 'primary', color3: 'secondary', glow: 0,
      p: { relief, tilt, grain },
    });
    fx.shape(transitShadow, {
      name: 'shadow', size, dur, color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
      p: {
        x, y: u => latitude + drift + slope * x(u), spot, softness, grain,
        inset: fx.look.outline * 0.22, shade: fx.recoloured('shadow', true) ? 1 : 0.045,
        cover: u => fx.reduced ? smooth(progress(u) * 3) * smooth((1 - progress(u)) * 3) : 1,
      },
    });
    fx.sound('whoosh', { at: dur * 0.38, volume: 0.16, pitch: 0.52 });
  },
});
