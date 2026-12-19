import { defineEffect, ease, keys } from '../../core/index.ts';
import { starSlab, starChisel, starInlay } from '../../shapes/carved-star.ts';

export default defineEffect({
  id: 'arcane.carved-star',
  title: 'Glowing star carved in stone',
  category: 'arcane',
  use: 'Place at the centre of a stone seal when a heavy strike awakens its engraved star.',
  find: {
    en: ['glowing star carved in stone', 'engraved star lights up', 'five point stone seal', 'luminous star recess', 'star tablet activation'],
    zh: ['石头上发光的五角星', '点亮石刻星形凹槽', '星形石印', '石板星纹激活'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 2.4, extent: 2.1, extentMax: 2.65,
  kind: 'glyph', objects: ['tablet'], elemental: true,
  params: {
    radius: { default: 1.9, min: 1.35, max: 2.45, about: 'Half-size of the block and its carving.' },
    reach: { default: 0.63, min: 0.48, max: 0.72, about: 'Length of the star points relative to the tablet.' },
    waist: { default: 0.45, min: 0.36, max: 0.57, about: 'Width of the star at the valleys between points.' },
    bevel: { default: 0.049, min: 0.026, max: 0.073, about: 'Thickness of the inclined walls around the inlay.' },
    wear: { default: 0.76, min: 0.15, max: 1, about: 'Depth of the chips and mineral grain across the stone.' },
    kindle: { default: 0.32, min: 0.2, max: 0.49, about: 'Fraction of the play before the light reaches all five points.' },
    brilliance: { default: 1, min: 0.52, max: 1.38, about: 'Light emitted from the floor of the groove.' },
    count: { default: 15, min: 5, max: 29, about: 'Number of tiny luminous flakes shed as the seal opens.' },
  },
  variants: {
    emberSeal: { about: 'A smouldering orange star with thick walls and a shower of embers.',
      colors: ['#ff7618', '#77322a', '#ffd03a', '#fffac9'], params: { bevel: 0.067, count: 28, waist: 0.54, wear: 1 } },
    frostShard: { about: 'A slender icy star lights quickly on a small polished slate.',
      colors: ['#4ceaff', '#354e89', '#abefff', '#ffffff'], params: { radius: 1.5, bevel: 0.027, waist: 0.36, kindle: 0.21, wear: 0.23 } },
    sunkenRelic: { about: 'A broad moss-green relic slowly wakes with a dim light and very few flecks.',
      colors: ['#9be95e', '#234545', '#ffe177', '#eefcbd'], params: { reach: 0.51, waist: 0.55, kindle: 0.48, brilliance: 0.73, count: 5 }, speed: 0.76 },
  },
  build(fx) {
    const { radius, reach, waist, bevel, wear, kindle, brilliance, count } = fx.p as
      Record<'radius' | 'reach' | 'waist' | 'bevel' | 'wear' | 'kindle' | 'brilliance' | 'count', number>;
    const grain = fx.rand.next();
    const R = radius * Math.sqrt(fx.intensity);
    const size = (u: number) => R * ease.outCubic(Math.min(1, u / 0.14))
      * ease.inOut(Math.min(1, Math.max(0, (0.97 - u) / 0.26)));
    const front = keys([0, -0.25], [0.09, 0], [kindle, 1.08], [0.69, 1.12], [0.87, -0.2]);
    const power = keys([0, 0], [0.09, 0.22], [kindle, 1.16], [kindle + 0.1, 0.8], [0.65, 1], [0.86, 0]);
    const heat = (u: number) => power(u) * brilliance;
    const wall = bevel * (reach / 0.63);
    const cut = { reach, waist, bevel: wall };
    fx.shape(starSlab, { name: 'tablet', size, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { grain, wear, tint: fx.recoloured('tablet') ? 1 : 0.32 } });
    fx.shape(starChisel, { name: 'groove', size, color: 'secondary', color2: 'accent', color3: 'core', p: { ...cut, grain, wear } });
    fx.shape(starInlay, { name: 'starlight', size, color: 'primary', color2: 'accent', color3: 'core', glow: 0.62,
      p: { ...cut, front, heat, spill: 0.2 * brilliance } });
    fx.light({ name: 'starlight', color: 'primary', radius: R, intensity: heat });
    // Release the flecks from the five ends of the cut as the light arrives there.
    const halfWidth = Math.sin(Math.PI / 5) * waist;
    const slope = Math.hypot(halfWidth, 1 - Math.cos(Math.PI / 5) * waist) / halfWidth;
    const tip = R * (reach - wall * 1.1 * slope);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4;
      fx.sprites({ name: 'flecks', sprite: 'mote', at: 2.4 * (kindle - 0.04) + fx.rand.next() * 0.09,
        from: { shape: 'disc', at: [Math.sin(a) * tip, Math.cos(a) * tip], r: 0.045 * R },
        count: fx.intensity * count / 5, emit: 0.35, life: [0.34, 0.66], gravity: -1.5 * R,
        speed: [0.08 * R, 0.34 * R], drag: 1.3, size: [0.022 * R, 0.046 * R],
        sizeOver: keys([0, 0], [0.19, 1], [0.53, 0.72], [1, 0]), color: ['core', 'accent', 'primary'], glow: 0.85 });
    }
    fx.sound('hit', { at: 0.08, pitch: 0.61, volume: 0.26 });
    fx.sound('sparkle', { at: 2.4 * kindle - 0.1, pitch: 0.94, volume: 0.47 });
  },
});
