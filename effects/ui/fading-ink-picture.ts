import { defineEffect } from '../../core/index.ts';
import { fadingWash, hiddenPrint, printBorder } from '../../shapes/fading-ink-picture.ts';

const duration = 2.8;

export default defineEffect({
  id: 'ui.fading-ink-picture',
  title: 'Fading ink reveals a hidden picture',
  category: 'ui',
  use: 'Play over a discovered clue to bleach away a blot of ink and uncover a mountain print, or turn objects off to uncover your own picture.',
  find: {
    en: ['fading ink reveals hidden picture', 'ink wash dissolves over landscape', 'secret picture under ink', 'uncover a painted clue', 'vanishing ink blot'],
    zh: ['墨迹褪去显出隐藏图画', '墨水消退露出山水画', '隐藏画作显现', '揭开图画线索'],
  },
  events: ['pickup.key', 'achievement'],
  timing: 'once', duration, extent: 2.1, extentMax: 2.85,
  kind: 'wash', objects: ['mount', 'picture'],
  params: {
    radius: { default: 1.95, min: 1.25, max: 2.65, about: 'Half-width of the print and its ink wash in world units.' },
    height: { default: 0.57, min: 0.42, max: 0.76, about: 'Height of the image relative to the width of the mount.' },
    bleach: { default: 1.45, min: 0.85, max: 1.92, about: 'Seconds for the stain to fade from its centre to the corners.' },
    pools: { default: 4.5, min: 2, max: 10, about: 'Number of pigment pools across each half of the print.' },
    bleed: { default: 0.115, min: 0.035, max: 0.16, about: 'How far the wet brush strokes seep into the margin.' },
    sun: { default: 0.175, min: 0.105, max: 0.245, about: 'Radius of the printed sun and breadth of its reflection.' },
    ridge: { default: 0.36, min: 0.17, max: 0.5, about: 'Height of the snow peak above the centre of the print.' },
  },
  variants: {
    sunset: { about: 'A broad vermilion sun hangs over low copper hills.', colors: ['#305775', '#ff603b', '#ffd995', '#fff5da'], params: { sun: 0.24, ridge: 0.21, height: 0.45 } },
    moonrise: { about: 'Slowly expose a tall blue night print with a small silver moon.', colors: ['#4261ab', '#fff5b3', '#a4d9ff', '#dee8ff'], params: { sun: 0.12, ridge: 0.47, height: 0.73, bleach: 1.9 } },
    quickClue: { about: 'A pocket-sized clue clears quickly in fine, scattered spots.', scale: 0.72, speed: 1.35, params: { pools: 9, bleed: 0.05, bleach: 0.94 } },
  },
  build(fx) {
    const { radius, height, bleach, pools, bleed, sun, ridge } = fx.p as Record<'radius' | 'height' | 'bleach' | 'pools' | 'bleed' | 'sun' | 'ridge', number>;
    const phase = fx.rand.range(-1, 1);
    const half = radius * Math.sqrt(fx.intensity);
    const size = (u: number) => {
      const close = Math.min(1, Math.max(0, (u - 0.79) / 0.19));
      return half * (1 - close * close * (3 - 2 * close));
    };
    fx.shape(printBorder, { name: 'mount', size, dur: duration, color: 'accent', color2: 'secondary', color3: 'core', glow: 0, p: { height } });
    fx.shape(hiddenPrint, { name: 'picture', size, dur: duration, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: { height, sun, ridge, phase } });
    fx.shape(fadingWash, { name: 'ink', size: half, dur: bleach + 0.17, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { height, phase, pools, bleed, fade: u => Math.max(0, (u * (bleach + 0.17) - 0.17) / bleach) } });
    fx.sound('sweep', { at: 0.18, volume: 0.25, pitch: 0.82 });
    fx.sound('sparkle', { at: 0.17 + 0.78 * bleach, volume: 0.24 });
  },
});
