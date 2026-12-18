import { defineEffect, keys } from '../../core/index.ts';
import { twilightCloud } from '../../shapes/twilight-cloud.ts';

export default defineEffect({
  id: 'light.twilight-cloud-rim',
  title: 'Gold to blue cloud rim',
  category: 'light',
  use: 'Place at the centre of a cloud bank as the last golden edge light gives way to blue twilight.',
  find: {
    en: ['gold edge light turning blue', 'cloud rim light', 'sunset backlight', 'blue hour cloud lining'],
    zh: ['金色边光变蓝', '云层轮廓光', '日落云边', '暮色逆光'],
  },
  events: [],
  timing: 'once', duration: 2.4, extent: 2.6, extentMax: 3.1,
  kind: 'glow', objects: ['cloud'],
  params: {
    radius: { default: 2.6, min: 1.8, max: 3.1, about: 'Half span of the illuminated sky patch.' },
    breadth: { default: 0.83, min: 0.63, max: 0.91, about: 'Spread of the cloud bank across the patch.' },
    height: { default: 1, min: 0.68, max: 1.3, about: 'Height of the billowing crown.' },
    thickness: { default: 0.05, min: 0.026, max: 0.087, about: 'Width of the bright lining along the crest.' },
    reach: { default: 0.135, min: 0.075, max: 0.21, about: 'Distance that light spills into the sky.' },
    change: { default: 0.49, min: 0.32, max: 0.65, about: 'Fraction of the play when the cool light reaches the crown.' },
    folds: { default: 0.024, min: 0.006, max: 0.05, about: 'Depth of the ripples in the cloud outline.' },
  },
  variants: {
    goldLining: {
      about: 'Keep a broad golden lining all across a low cloud at sunset.',
      colors: { primary: '#ffc338', secondary: '#ffde69', accent: '#643864', core: '#fff5ba' },
      params: { height: 0.8, thickness: 0.073, reach: 0.17 }, speed: 0.8,
    },
    stormFront: {
      about: 'A tall thunderhead turns from sharp violet to icy cyan before a storm.',
      colors: ['#c176ff', '#55e4ff', '#313681', '#fafaff'],
      params: { height: 1.27, breadth: 0.71, folds: 0.046, change: 0.34 },
    },
    emberWisp: {
      about: 'A small thread of fire cools to red over a passing wisp.',
      colors: ['#ffec86', '#ff5035', '#992738'],
      params: { radius: 1.9, height: 0.69, thickness: 0.032, change: 0.6 }, speed: 1.32,
      parts: { spill: { off: true } },
    },
  },
  build(fx) {
    const { radius, breadth, height, thickness, reach, change, folds } = fx.p;
    const drift = folds * 1.1;
    const phase = (u: number) => 0.5 + (u - change) * 2.12;
    const size = keys([0, 0], [0.09, 0.88], [0.2, 1], [0.78, 1], [0.91, 0.7], [0.99, 0]);
    const common = {
      dur: 2.4, size: (u: number) => radius * Math.sqrt(fx.intensity) * size(u),
      alpha: keys([0, 0], [0.13, 1], [0.79, 1], [0.97, 0]),
    };
    const contour = { breadth, height, thickness, reach, phase, drift, folds };
    const flat = fx.look.solid > 0;
    const lightColors = (name: string) => ({
      color: fx.recoloured(name) ? 'primary' : 'gold',
      color2: fx.recoloured(name) ? 'secondary' : flat ? 'accent' : 'primary',
      color3: 'core',
    } as const);
    fx.shape(twilightCloud, {
      ...common, name: 'spill', ...lightColors('spill'), glow: 0.52,
      p: { ...contour, pass: 0 },
    });
    fx.shape(twilightCloud, {
      ...common, name: 'cloud', color: fx.recoloured('cloud') || flat ? 'accent' : 'secondary',
      color2: fx.recoloured('cloud') ? 'primary' : flat ? 'core' : 'accent',
      color3: fx.recoloured('cloud') ? 'secondary' : 'primary', glow: 0,
      p: { ...contour, pass: 1, paint: fx.recoloured('cloud') ? 1 : 0 },
    });
    fx.shape(twilightCloud, {
      ...common, name: 'rim', ...lightColors('rim'), glow: 0.25,
      p: { ...contour, pass: 2 },
    });
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { at: change * 2.4, volume: 0.28 });
  },
});
