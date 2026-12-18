import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { rockStar, starStone } from '../../shapes/starlit-rocks.ts';

// Centre, half-width, half-height. The smaller stones overlap the foot of the ridge.
const ledge = [
  [-0.34, -0.65, 0.89, 0.85], [0.72, -0.86, 0.82, 0.58],
  [-1.26, -1.05, 0.56, 0.41], [1.43, -1.19, 0.43, 0.28], [0.06, -1.32, 0.67, 0.33],
] as const;

// The first three stars form a triangle. Further points break up the open sky between them.
const sky = [
  [-1.14, 0.56, 0.72], [0.94, 0.32, 0.86], [-0.19, 1.16, 1.18],
  [1.36, 1.19, 0.53], [-0.6, 0.47, 0.5], [-1.46, 1.36, 0.46], [0.51, 0.89, 0.53],
] as const;

function windowSize(u: number, enter: number, leave: number) {
  return ease.smooth(clamp01(u / enter)) * ease.smooth(clamp01((1 - u) / (1 - leave)));
}

export default defineEffect({
  id: 'ambient.starlit-rocks',
  title: 'Stars emerging over glinting rocks',
  category: 'ambient',
  use: 'Place just above a rocky ledge as the first stars come out and their light skims across the stone.',
  find: {
    en: ['emerging stars glinting rocks', 'first stars over a rocky ridge', 'starlight on stones', 'twinkling stars at dusk', 'sparkling boulders'],
    zh: ['群星初现岩石闪光', '星光映照山岩', '夜幕降临', '石头闪烁', '星星浮现'],
  },
  events: ['level.start', 'achievement'],
  kind: 'glow', objects: ['rocks'], elemental: true,
  timing: 'once', duration: 2.4, extent: 2, extentMax: 2.55,
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of stars appearing above the ridge.' },
    radius: { default: 0.44, min: 0.29, max: 0.58, about: 'Half-size of a typical star in units.' },
    spread: { default: 1, min: 0.78, max: 1.21, about: 'Horizontal spacing of the constellation.' },
    height: { default: 1, min: 0.75, max: 1.3, about: 'Height of the stars above the stone.' },
    relief: { default: 1, min: 0.68, max: 1.24, about: 'Height of the rock faces above their bases.' },
    glint: { default: 0.32, min: 0.19, max: 0.47, about: 'Length of the reflected rays along the edges of the stones.' },
    delay: { default: 0.8, min: 0.35, max: 1.03, about: 'Seconds between the first and last star opening.' },
  },
  variants: {
    dusk: { about: 'A sparse trio of large stars shines above a low violet ridge.', colors: ['#ae83dc', '#38265e', '#ffad67', '#fff9d3'], params: { count: 3, radius: 0.56, relief: 0.72, delay: 1 } },
    frost: { about: 'A dense field of icy pinpoints lights up tall stone faces in quick succession.', colors: ['#87d8fa', '#315698', '#e4f8ff'], params: { count: 7, radius: 0.31, relief: 1.18, delay: 0.41, glint: 0.44 } },
    distant: { about: 'A slow high constellation with short reflections for a distant horizon.', speed: 0.76, params: { height: 1.29, spread: 1.19, radius: 0.34, glint: 0.2, count: 6 } },
  },
  build(fx) {
    const { count, radius, spread, height, relief, glint, delay } = fx.p as Record<
      'count' | 'radius' | 'spread' | 'height' | 'relief' | 'glint' | 'delay', number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(count);
    const calm = fx.reduced;
    const ledgeSize = (u: number) => k * windowSize(u / 0.95, 0.11, 0.78);
    const phases = [2, 1, 0, 3, 4];
    for (let i = 0; i < ledge.length; i++) {
      const [x, base, w, h] = ledge[i]!;
      const y = base + 0.72 * h * (relief - 1);
      const split = fx.rand.range(-0.27, 0.21);
      const lean = fx.rand.range(-0.16, 0.16);
      const order = phases[i]!;
      const peak = 0.47 + delay * (order < n ? order : order - n + 0.5) / (n - 1);
      const phase = (u: number) => clamp01((u * fx.duration - peak) / 0.66 + 0.5);
      fx.shape(starStone, {
        name: 'rocks', color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
        pos: u => [x * ledgeSize(u), y * ledgeSize(u)],
        size: [u => w * ledgeSize(u), u => h * relief * ledgeSize(u)],
        p: { lean, split, gleam: u => Math.sin(Math.PI * phase(u)), sweep: u => calm ? split : split + 1.85 * (phase(u) - 0.5) },
      });
      fx.shape(rockStar, {
        name: 'glints', at: peak - 0.23, dur: 0.59,
        pos: [(x + w * (split + 0.64 * lean + 0.12)) * k, (y + h * relief * 0.67) * k],
        size: [u => glint * k * 1.52 * windowSize(u, 0.39, 0.4), u => glint * k * 1.16 * windowSize(u, 0.39, 0.4)],
        rot: 0.12, color: 'accent', color2: 'core', color3: 'primary', glow: 0.38, p: { waist: 0.19 },
      });
    }
    for (let i = 0; i < n; i++) {
      const [x, y, weight] = sky[i]!;
      const px = x * spread + fx.rand.range(-0.09, 0.09);
      const py = y * height + fx.rand.range(-0.06, 0.06);
      const tilt = fx.rand.range(-0.25, 0.25);
      const at = 0.16 + delay * i / (n - 1);
      const dur = 2.22 - at - 0.19 * fx.rand.next();
      const size = radius * weight * k;
      const open = (u: number) => windowSize(u, 0.31 / dur, 1 - 0.53 / dur);
      fx.shape(rockStar, {
        name: 'stars', at, dur, pos: u => [px * k, (py - (calm ? 0 : 0.4 * (1 - ease.outCubic(u)))) * k],
        size: u => size * open(u) * (calm ? 1 : 0.88 + 0.12 * Math.cos(u * dur * 8 - 2.45)),
        rot: u => tilt + (calm ? 0 : 0.47 * (1 - ease.outCubic(u))),
        color: 'accent', color2: 'core', color3: 'primary', glow: 0.36, p: { waist: 0.23 },
      });
    }
    fx.sound('sparkle', { at: 0.25, volume: 0.45 });
    fx.sound('chime', { at: 0.38 + 2 * delay / (n - 1), pitch: 1.23, volume: 0.32 });
  },
});
