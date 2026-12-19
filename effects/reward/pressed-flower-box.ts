import { defineEffect, ease } from '../../core/index.ts';
import { botanicalLid, pressedSprig, shiftingSand, specimenTray } from '../../shapes/pressed-flower-box.ts';

function stepBetween(u: number, start: number, end: number) {
  return ease.smooth(Math.max(0, Math.min(1, (u - start) / (end - start))));
}

export default defineEffect({
  id: 'reward.pressed-flower-box',
  title: 'Pressed flower box',
  category: 'reward',
  use: 'Place at a keepsake pickup to lift a hinged lid and reveal dried flowers pressed flat on a mount.',
  find: {
    en: ['box opens revealing pressed flowers', 'pressed flower keepsake', 'herbarium case', 'dried blossoms in a box'],
    zh: ['打开盒子露出压花', '干花标本盒', '压花纪念盒', '花朵标本展示'],
  },
  events: ['chest.open'],
  timing: 'once', duration: 2.4, extent: 2.15, extentMax: 2.65,
  kind: 'figure', objects: ['case', 'lid'],
  params: {
    size: { default: 2.05, min: 1.5, max: 2.45, about: 'Overall size of the keepsake and its contents.' },
    depth: { default: 0.18, min: 0.12, max: 0.28, about: 'Height of the front wall below the tray.' },
    rim: { default: 0.082, min: 0.055, max: 0.116, about: 'Thickness of the bevel around the paper.' },
    lift: { default: 0.65, min: 0.38, max: 0.78, about: 'Projected height of the raised lid.' },
    opening: { default: 0.72, min: 0.46, max: 0.98, about: 'Seconds for the lid to swing up.' },
    stamp: { default: 0.17, min: 0.09, max: 0.23, about: 'Size of the diamond inlay on the lid.' },
    count: { default: 3, min: 2, max: 4, about: 'Number of pressed specimens mounted side by side.' },
    petals: { default: 7, min: 5, max: 10, about: 'Petals around the central flower head.' },
    bloom: { default: 0.57, min: 0.42, max: 0.69, about: 'Radius of each preserved flower relative to its stem.' },
    sand: { default: 0, min: 0, max: 1, about: 'Depth of sand swept away before opening, 0 for none.' },
  },
  variants: {
    buried: {
      about: 'Sand parts to uncover a buried box before its lid opens.',
      params: { sand: 1, depth: 0.24, lift: 0.56, opening: 0.62 },
      colors: ['#bc7540', '#563522', '#e8bc70', '#fff2bb'],
      parts: { flowers: { off: true }, sand: { colors: ['#edc17e', '#ad692e', '#fff1b1'] } },
    },
    violets: {
      about: 'A small violet case holding four five-petalled flowers.',
      params: { count: 4, petals: 5, size: 1.72, rim: 0.065, lift: 0.42 },
      colors: ['#866da8', '#443557', '#b79bea', '#fff4d7'],
    },
    heirloom: {
      about: 'A deep, slow-opening lacquer box displays a pair of large crimson blooms.',
      params: { count: 2, petals: 9, bloom: 0.68, opening: 0.96, depth: 0.26, stamp: 0.22 },
      colors: ['#c57942', '#66323b', '#ef5066', '#ffe3ad'],
    },
  },
  build(fx) {
    const { size, depth, rim, lift, opening, stamp, count, petals, bloom, sand } = fx.p as Record<
      'size' | 'depth' | 'rim' | 'lift' | 'opening' | 'stamp' | 'count' | 'petals' | 'bloom' | 'sand', number>;
    const dur = fx.duration;
    const start = 0.3 + 0.48 * sand;
    const reach = size * Math.sqrt(fx.intensity);
    const scale = (u: number) => reach * (0.6 + 0.4 * stepBetween(u, 0, 0.085)) * (1 - stepBetween(u, 0.76, 0.97));
    const swing = (u: number) => stepBetween(u * dur, start, start + opening);
    const phase = fx.rand.angle();
    const tilt = 0.046 * Math.sin(phase);
    const body = { dur, size: scale, rot: tilt, glow: 0 };
    fx.shape(specimenTray, {
      ...body, name: 'case', color: 'secondary', color2: 'primary', color3: 'core',
      p: { depth, rim, shade: u => 1 - swing(u) },
    });

    // Everything on the paper stays fixed relative to the mount, including during the exit.
    const n = Math.round(count);
    for (let i = 0; i < n; i++) {
      const a = fx.rand.angle();
      const slot = (i + 0.5) / n - 0.5;
      const x = slot * 1.3 + 0.015 * Math.sin(a);
      const y = -0.265 + (i % 2 === 0 ? -0.024 : 0.024) + 0.009 * Math.cos(a);
      const r = Math.min(0.31, 0.91 / n) * (1 + 0.047 * Math.sin(a));
      fx.shape(pressedSprig, {
        name: 'flowers', dur, glow: 0, color: i % 2 ? 'secondary' : 'accent', color2: i % 2 ? 'primary' : 'secondary', color3: 'core',
        pos: u => [scale(u) * (x * Math.cos(tilt) - y * Math.sin(tilt)), scale(u) * (y * Math.cos(tilt) + x * Math.sin(tilt))],
        size: u => scale(u) * r, rot: tilt - slot * 0.61 + 0.16 * Math.cos(a),
        p: { phase: a, petals: Math.round(petals) + i % 2, radius: bloom, bend: 0.23 * Math.sin(a) },
      });
    }
    fx.shape(botanicalLid, {
      ...body, name: 'lid', color: 'secondary', color2: 'accent', color3: 'primary',
      p: { lift: swing, height: lift, stamp },
    });
    if (sand > 0) {
      fx.shape(shiftingSand, {
        ...body, name: 'sand', color: 'primary', color2: 'secondary', color3: 'accent',
        p: { cover: sand, gap: u => 1.22 * stepBetween(u * dur, 0.12, start - 0.04) },
      });
    }
    fx.sound('pop', { at: start, volume: 0.36, pitch: 0.76 });
    fx.sound('sparkle', { at: start + opening * 0.67, volume: 0.22, pitch: 1.18 });
    fx.signal('revealed', start + opening * 0.67);
  },
});
