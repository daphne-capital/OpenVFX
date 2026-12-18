import { defineEffect } from '../../core/index.ts';
import { nightPins, starShadow } from '../../shapes/shadow-to-stars.ts';

const duration = 3.2;

export default defineEffect({
  id: 'transition.shadow-to-stars',
  title: 'Shadow to stars',
  category: 'transition',
  use: 'Cover the screen in night for a scene change, swapping scenes under the stars at the covered signal.',
  find: {
    en: ['deepening shadow leaving only stars', 'nightfall transition', 'fade into a starry sky', 'twilight wipe', 'darkness falls over the screen'],
    zh: ['夜幕降临只剩星光', '星空转场', '渐暗至繁星', '暮色遮屏'],
  },
  events: ['scene.change'],
  timing: 'transition',
  duration,
  extent: 1,
  kind: 'transition',
  objects: [],
  params: {
    count: { default: 5.5, min: 3, max: 8, about: 'Rows of bright stars per half screen, with finer stars in between.' },
    radius: { default: 1, min: 0.65, max: 1.48, about: 'Size of the stars and their rays within each patch of sky.' },
    slant: { default: 0.22, min: -0.48, max: 0.48, about: 'Tilt the descending line of twilight toward either corner.' },
    softness: { default: 0.58, min: 0.28, max: 0.85, about: 'Depth of the penumbra in half screen heights.' },
    twilight: { default: 0.38, min: 0.1, max: 0.7, about: 'Strength of the last strip of light along the shadow.' },
    shimmer: { default: 1.6, min: 0.4, max: 3, about: 'How quickly individual stars twinkle as night settles.' },
  },
  variants: {
    polar: { about: 'A long blue dusk full of tiny ice stars for a winter crossing.', colors: { primary: '#79dbff', secondary: '#5855c9', accent: '#5cffcb' }, params: { count: 8, radius: 0.76, softness: 0.84 }, speed: 0.8 },
    embers: { about: 'A sharp reverse tilt and a last copper sunset for a desert journey.', colors: { primary: '#ffbe66', secondary: '#a33766', accent: '#ff743d' }, params: { slant: -0.44, softness: 0.34, twilight: 0.62 } },
    lanterns: { about: 'Sparse oversized stars linger in a quiet sky for a bedtime cut.', params: { count: 3.1, radius: 1.4, shimmer: 0.5 }, parts: { dust: { off: true } } },
  },
  build(fx) {
    const { count, radius, slant, softness, twilight, shimmer } = fx.p;
    const k = Math.sqrt(Math.max(0.01, fx.intensity));
    const coarse = fx.look.theme.pixel > 0;
    // Cover even the low corner of the steepest tilt before the swap.
    const reach = (u: number) => -2.45 + 5.65 * Math.min(1, u / 0.55, (0.98 - u) / 0.34);
    const alpha = (u: number) => Math.max(0, Math.min(1, (0.98 - u) / 0.12));
    const front = { reach, slant, softness };
    fx.post(starShadow, {
      name: 'shadow', dur: duration, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...front, tint: fx.recoloured('shadow') ? 1 : 0 }, alpha,
    });
    fx.post(starShadow, {
      name: 'twilight', dur: duration, color: 'accent', color2: 'primary', color3: 'secondary',
      p: { ...front, veil: 1 }, alpha: u => alpha(u) * twilight,
    });
    const sky = { reach, slant, radius, shimmer, cells: count * k };
    fx.post(nightPins, {
      name: 'dust', dur: duration, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { ...sky, cells: count * (coarse ? 1.6 : 2.45) * k, fine: 1 }, alpha: u => alpha(u) * 0.68,
    });
    fx.post(nightPins, {
      name: 'stars', dur: duration, color: 'primary', color2: 'accent', color3: fx.recoloured('stars') ? 'core' : 'light',
      p: sky, alpha,
    });
    fx.signal('covered', duration * 0.56);
    fx.sound('whoosh', { pitch: 0.6, volume: 0.35 });
    fx.sound('sparkle', { at: duration * 0.48, volume: 0.24 });
  },
  reduced(fx) {
    const { count, radius, softness } = fx.p;
    const alpha = (u: number) => {
      const t = Math.max(0, Math.min(1, (u - 0.04) / 0.46, (0.97 - u) / 0.33));
      return t * t * (3 - 2 * t);
    };
    fx.post(starShadow, {
      name: 'shadow', color: 'primary', color2: 'secondary', color3: 'accent',
      p: { reach: 3.2, softness, tint: fx.recoloured('shadow') ? 1 : 0 }, alpha,
    });
    fx.post(nightPins, {
      name: 'stars', color: 'primary', color2: 'accent', color3: fx.recoloured('stars') ? 'core' : 'light',
      p: { reach: 3.2, cells: count * Math.sqrt(fx.intensity), radius, shimmer: 0 }, alpha: u => alpha(u) ** 2,
    });
    fx.signal('covered', duration * 0.56);
    fx.sound('whoosh', { pitch: 0.6, volume: 0.35 });
    fx.sound('sparkle', { at: duration * 0.48, volume: 0.24 });
  },
});
