import { defineEffect } from '../../core/index.ts';
import { ratingSocket } from '../../shapes/rating-socket.ts';

function smooth(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export default defineEffect({
  id: 'reward.rating-sockets-dim',
  title: 'Empty rating stars dim',
  category: 'reward',
  use: 'Center this on the unearned stars of a results panel to dim their empty sockets one after another.',
  find: {
    en: ['darkening empty rating sockets', 'unearned stars dim', 'hollow star outlines going dark', 'zero star result', 'missed rating slots'],
    zh: ['空星槽依次变暗', '未获得的星星', '空心星级暗淡', '零星评价', '结算星级熄灭'],
  },
  events: ['level.complete'],
  timing: 'once', duration: 1.6, extent: 2.2, extentMax: 5.1,
  kind: 'sweep', objects: ['recess'],
  params: {
    count: { default: 3, min: 1, max: 5, about: 'Number of empty stars left in the rating.' },
    radius: { default: 0.74, min: 0.48, max: 0.95, about: 'Half-size of each socket in effect units.' },
    spacing: { default: 1.94, min: 1.8, max: 2.25, about: 'Center spacing in socket radii.' },
    rim: { default: 0.26, min: 0.16, max: 0.35, about: 'Width of the polished outer band.' },
    notch: { default: 0.51, min: 0.41, max: 0.63, about: 'Inner point radius as a share of the star tips.' },
    stagger: { default: 0.28, min: 0.05, max: 0.4, about: 'Share of the play between the first and last cutoff.' },
    sweep: { default: 0.21, min: 0.12, max: 0.3, about: 'Share of the play spent dimming one socket.' },
    depth: { default: 0.76, min: 0.45, max: 0.9, about: 'Fraction of rim brightness lost after the sweep.' },
  },
  variants: {
    lastMiss: { about: 'One large pointed socket dims slowly for the last missed star.', params: { count: 1, radius: 0.95, notch: 0.42, sweep: 0.3 } },
    shutout: { about: 'Five narrow rims go nearly black in a fast cascade for a score of zero.', params: { count: 5, radius: 0.54, rim: 0.18, depth: 0.9, sweep: 0.12, stagger: 0.39 } },
    softFail: { about: 'Two chunky sockets dim together and keep a soft colored edge.', params: { count: 2, notch: 0.62, rim: 0.34, stagger: 0.05, depth: 0.52 }, parts: { glint: { off: true } } },
  },
  build(fx) {
    const { count, radius, spacing, rim, notch, stagger, sweep, depth } = fx.p as Record<
      'count' | 'radius' | 'spacing' | 'rim' | 'notch' | 'stagger' | 'sweep' | 'depth', number>;
    const n = Math.round(count);
    const r = radius * Math.sqrt(fx.intensity);
    const slope = fx.rand.range(0.18, 0.54);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * r * spacing;
      const start = 0.14 + stagger * i / Math.max(1, n - 1);
      const progress = (u: number) => Math.min(1, Math.max(0, u));
      const shade = (u: number) => progress((u - start) / sweep);
      const size = (u: number) => r * smooth(u / 0.1) * (1 - smooth((u - 0.84) / 0.12));
      const slant = slope + fx.rand.range(-0.08, 0.08);
      const p = { notch, rim, depth, shade, slant };
      fx.shape(ratingSocket, {
        name: 'recess', pos: [x, 0], size, color: 'secondary', color2: 'primary', glow: 0,
        p: { ...p, band: 0 },
      });
      fx.shape(ratingSocket, {
        name: 'rim', pos: [x, 0], size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { ...p, band: 1 },
      });
      fx.shape(ratingSocket, {
        name: 'glint', pos: [x, 0], at: start * 1.6, dur: sweep * 1.6, size: r,
        color: 'accent', color2: 'core', glow: 0.45, p: { ...p, shade: progress, band: 2 },
      });
      fx.sound('pop', { at: (start + sweep * 0.53) * 1.6, pitch: 0.92 - 0.1 * i, volume: 0.32 });
    }
  },
});
