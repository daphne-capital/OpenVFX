import { defineEffect } from '../../core/index.ts';
import { fiberBundle, fiberCandle } from '../../shapes/candlelit-fibers.ts';

const tau = 2 * Math.PI;

export default defineEffect({
  id: 'light.candlelit-fibers', category: 'light', title: 'Candlelight climbing fibers',
  use: 'Place at the centre of a hanging bundle of threads to send flickering candlelight up each strand.',
  find: {
    en: ['flickering candlelight climbing fiber strands', 'candlelit threads', 'wick light travelling up fibres', 'shimmering silk filaments'],
    zh: ['烛光沿纤维向上闪烁', '烛火照亮丝线', '丝束上的流光', '烛光爬升'],
  },
  events: ['fire.burn'], timing: 'loop', duration: 3, release: 0.56,
  kind: 'pathpulse', objects: ['fibers', 'wax'], extent: 2.1, extentMax: 2.7,
  params: {
    radius: { default: 2.1, min: 1.4, max: 2.7, about: 'Half-height of the bundle and candle in units.' },
    count: { default: 6, min: 3, max: 8, about: 'Number of separate strands catching the light.' },
    spread: { default: 0.66, min: 0.43, max: 0.76, about: 'Half-span of the loose ends relative to the radius.' },
    curl: { default: 0.105, min: 0.035, max: 0.16, about: 'Sideways bend of the loose filaments.' },
    thickness: { default: 0.016, min: 0.011, max: 0.024, about: 'Half-width of the yarn relative to the radius.' },
    reach: { default: 0.19, min: 0.11, max: 0.29, about: 'Length of the trailing reflection along each thread.' },
    climbs: { default: 2, min: 1, max: 3, about: 'Light crests passing each strand in three seconds.' },
    flame: { default: 0.38, min: 0.26, max: 0.48, about: 'Height of the flame relative to the radius.' },
    flicker: { default: 0.7, min: 0.15, max: 1, about: 'Strength of the draft that bends the flame and modulates the reflections.' },
  },
  variants: {
    votive: { about: 'A tall flame sends one lingering wave up three thick cords.', params: { count: 3, thickness: 0.024, flame: 0.47, climbs: 1, reach: 0.28, spread: 0.48 } },
    spunGold: { about: 'Fine amber silk spreads wide over a small hot wick.', colors: ['#d58037', '#733044', '#ffbf46', '#fff4ba'], params: { count: 8, thickness: 0.012, spread: 0.76, flame: 0.3, curl: 0.05 } },
    frost: { about: 'Pale blue light runs in short glints along rippled silver threads.', colors: ['#9ac8f2', '#454e99', '#4fe8ff', '#edfaff'], params: { curl: 0.16, reach: 0.12, flicker: 0.25, climbs: 3 }, speed: 0.85 },
  },
  build(fx) {
    const { radius, count, spread, curl, thickness, reach, climbs, flame, flicker } = fx.p as Record<
      'radius' | 'count' | 'spread' | 'curl' | 'thickness' | 'reach' | 'climbs' | 'flame' | 'flicker', number>;
    const phase = fx.rand.range(0, tau);
    const seed = fx.rand.range(0, tau);
    const breath = (u: number) => flicker * (fx.reduced ? 0.12 * Math.sin(tau * u + phase) :
      0.51 * Math.sin(3 * tau * u + phase) + 0.31 * Math.sin(5 * tau * u - seed) + 0.18 * Math.sin(8 * tau * u + seed));
    const shared = { size: radius * Math.sqrt(fx.intensity), close: { size: (u: number) => Math.max(0, 1 - u * 1.25) ** 2 } };
    const strands = {
      count: Math.round(count), spread, curl, thickness, reach, seed, breath,
      travel: (u: number) => fx.reduced ? 0.49 + 0.025 * Math.sin(tau * u) : Math.round(climbs) * u,
    };
    const source = { flame, breath, lean: (u: number) => 0.13 * breath(u) + (fx.reduced ? 0 : 0.055 * flicker * Math.sin(4 * tau * u + seed)) };
    fx.shape(fiberBundle, { ...shared, name: 'fibers', color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, p: strands });
    fx.shape(fiberBundle, { ...shared, name: 'reflections', color: 'gold', color2: 'accent', color3: 'core', glow: 0.48, p: { ...strands, lit: 1 } });
    fx.shape(fiberCandle, { ...shared, name: 'wax', color: 'primary', color2: 'secondary', color3: 'core', glow: 0, p: source });
    fx.shape(fiberCandle, { ...shared, name: 'flame', color: 'gold', color2: 'accent', color3: 'core', glow: 0.38, p: { ...source, lit: 1 } });
    fx.sound('whoosh', { volume: 0.1, pitch: 1.2 });
  },
});
