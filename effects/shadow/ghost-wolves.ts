import { clamp01, defineEffect, ease, TAU } from '../../core/index.ts';
import { ghostWolf, wolfMist } from '../../shapes/shadow-ghost-wolves.ts';

export default defineEffect({
  id: 'shadow.ghost-wolves',
  title: 'Ghostly wolves casting shadows',
  category: 'shadow',
  use: 'Play at the centre of a haunted crossing to summon a pack running to the right with long shadows falling behind it.',
  find: {
    en: ['ghostly wolves casting shadows', 'spectral wolf pack', 'running spirit wolves', 'phantom hounds', 'long moving wolf shadows'],
    zh: ['幽灵狼群投下阴影', '奔跑的幽灵狼', '灵狼召唤', '狼群的长影'],
  },
  events: ['spawn', 'spawn.enemy'],
  timing: 'once',
  duration: 2.6,
  extent: 3.3,
  extentMax: 4.35,
  kind: 'shadow',
  objects: ['wolves'],
  elemental: true,
  params: {
    count: { default: 2, min: 1, max: 3, about: 'Number of wolves crossing in staggered lanes.' },
    size: { default: 1.28, min: 1, max: 1.48, about: 'Scale of each wolf and its matching shadow.' },
    spread: { default: 1.27, min: 1.05, max: 1.65, about: 'Vertical distance between adjacent paw lines.' },
    travel: { default: 2.15, min: 0.8, max: 3.3, about: 'Distance the pack travels from left to right.' },
    pace: { default: 3.4, min: 1.6, max: 4.8, about: 'Stride cycles during the crossing.' },
    reach: { default: 0.78, min: 0.4, max: 1.12, about: 'Shadow length as a fraction of the wolf height.' },
    slant: { default: 0.66, min: 0.18, max: 1.05, about: 'How far the light throws each shadow to the left per unit of height.' },
    mist: { default: 0.78, min: 0.35, max: 1, about: 'Strength of the luminous mist and translucency of the fur.' },
  },
  variants: {
    loneHunter: { about: 'A single tall wolf stalks forward with a long shadow.', params: { count: 1, size: 1.48, travel: 1.1, pace: 1.7, reach: 1.12 } },
    frostPack: { about: 'Three small ice spirits sprint past in close succession.', colors: ['#67d9ff', '#3f57ad', '#cffbff'], params: { count: 3, size: 1.06, pace: 4.6, travel: 3.1, reach: 0.5 } },
    bloodMoon: { about: 'Crimson wolves loom over sharply slanted shadows at dusk.', colors: ['#ff5853', '#651357', '#ffe69d'], params: { slant: 1.04, mist: 0.43, spread: 1.53 } },
  },
  build(fx) {
    const { count, size, spread, travel, pace, reach, slant, mist } = fx.p as Record<
      'count' | 'size' | 'spread' | 'travel' | 'pace' | 'reach' | 'slant' | 'mist', number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(count);
    const calm = fx.reduced;
    const pack = Array.from({ length: n }, (_, i) => {
      const lane = i - (n - 1) / 2;
      const lead = i === n - 1;
      const start = fx.rand.angle();
      const at = 0.135 * (n - i - 1);
      const dur = fx.duration - at - 0.1 - 0.08 * i;
      const radius = k * size * (lead ? 1 : fx.rand.range(0.78, 0.87));
      const scale = (u: number) => radius * ease.smooth(clamp01(Math.min(u / 0.183, (1 - u) / 0.24)));
      const x = (u: number) => k * (0.23 + lane * 1.32 + (calm ? 0.16 : 1) * travel * (u - 0.5));
      const y = -k * (lane * spread + 0.17);
      const phase = (u: number) => start + TAU * u * pace * (calm ? 0.16 : 1);
      const pose = { phase, stride: calm ? 0.23 : 1, mist };
      return { at, dur, scale, x, y, pose };
    });
    for (const { at, dur, scale, x, y, pose } of pack) {
      fx.shape(wolfMist, {
        name: 'moonlight', at, dur, pos: u => [x(u) - 0.48 * slant * scale(u), y - 0.51 * reach * scale(u)],
        size: [u => 1.48 * scale(u), u => 0.98 * reach * scale(u)],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.26, p: { mist, phase: pose.phase },
      });
    }
    for (const { at, dur, scale, x, y, pose } of pack) {
      fx.shape(ghostWolf, {
        name: 'shadows', at, dur, pos: u => [x(u) - 0.65 * slant * scale(u), y - 0.65 * reach * scale(u)],
        size: [u => (1.21 + 0.65 * slant) * scale(u), u => 0.83 * reach * scale(u)],
        color: fx.recoloured('shadows') ? 'secondary' : 'dark', color2: 'secondary', glow: 0,
        p: { ...pose, slant, cast: 1 },
      });
    }
    for (const { at, dur, scale, x, y, pose } of pack) {
      for (const band of [0, 1]) {
        fx.ribbon({
          name: 'wisps', at, dur, color: ['secondary', 'accent', 'primary'], glow: 0.46,
          width: u => scale(u) * (0.055 + mist * 0.052) * (band ? 0.68 : 1),
          taper: s => Math.sin(Math.PI * s) * (0.45 + s),
          path: (s, u) => {
            const t = 1 - s;
            const swell = Math.sin(6.4 * t - pose.phase(u) + band) * (0.055 + 0.08 * t);
            return [x(u) - scale(u) * (0.27 + t * (0.86 + 0.47 * mist - band * 0.22)),
              y + scale(u) * (0.61 + 0.21 * t - band * 0.16 + swell)];
          },
        });
      }
      fx.shape(ghostWolf, {
        name: 'wolves', at, dur, pos: u => [x(u), y + 0.65 * scale(u)],
        size: [u => 1.21 * scale(u), u => 0.83 * scale(u)],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.23, p: pose,
      });
    }
    fx.sound('hit', { at: 0.31, pitch: 0.58, volume: 0.18 });
    fx.sound('sparkle', { at: 0.09, pitch: 0.56, volume: 0.32 });
  },
});
