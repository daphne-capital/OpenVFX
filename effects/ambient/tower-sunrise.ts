import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { dawnCorona, dawnFan, dawnSun, dawnTowers } from '../../shapes/ambient-tower-sunrise.ts';

const duration = 4;
const progress = (u: number, a: number, b: number): number => ease.inOut(clamp01((u - a) / (b - a)));

export default defineEffect({
  id: 'ambient.tower-sunrise',
  title: 'Sunrise halo behind towers',
  category: 'ambient',
  kind: 'glow',
  objects: ['towers'],
  use: 'Place the base on the city horizon at daybreak for a rising sun and widening halo framed by two silhouetted towers.',
  find: {
    en: ['sunrise halo behind towers', 'city sunrise', 'sun behind skyscrapers', 'backlit skyline', 'first light between spires', 'sun rays over rooftops', 'dawn corona'],
    zh: ['高塔背后的日出光晕', '城市日出', '摩天楼后的太阳', '逆光天际线', '双塔晨曦', '楼顶曙光'],
  },
  events: ['level.start', 'level.complete'],
  timing: 'once',
  duration,
  extent: 2.95,
  extentMax: 4.05,
  center: [0, 1.65],
  params: {
    radius: { default: 0.92, min: 0.64, max: 1.22, about: 'Half-size of the rising solar disc in scene units.' },
    halo: { default: 2.35, min: 1.8, max: 2.95, about: 'Radius of the pool of dawn light behind the city.' },
    climb: { default: 1.58, min: 1.08, max: 2.05, about: 'Distance the sun climbs from the horizon.' },
    pace: { default: 0.58, min: 0.37, max: 0.74, about: 'Fraction of the play until the sun reaches its highest point.' },
    rays: { default: 11, min: 6, max: 19, about: 'Number of sunlight shafts across the upper sky.' },
    height: { default: 2.72, min: 2.1, max: 3.35, about: 'Height of the skyline including its tallest aerial.' },
    gap: { default: 0.28, min: 0.19, max: 0.44, about: 'Spacing of the two high towers from the centre as a fraction of the skyline half-width.' },
    span: { default: 2.72, min: 2.25, max: 3.25, about: 'Half-width of the city along the horizon.' },
  },
  variants: {
    copper: {
      about: 'A large copper sun rises slowly between closely spaced violet towers.',
      colors: ['#ff963e', '#562359', '#f55246', '#fff0b4'], params: { pace: 0.73, gap: 0.2, radius: 1.2, rays: 7 },
    },
    winter: {
      about: 'A low pearl sun lights a wide frosty sky without direct shafts.',
      colors: ['#9de8ff', '#274b87', '#a0a6ef', '#fff7e5'], params: { climb: 1.13, halo: 2.9, radius: 0.74, gap: 0.4 }, parts: { rays: { off: true } },
    },
    daybreak: {
      about: 'A brisk fan of narrow rays clears a low skyline for a level opening.',
      speed: 1.45, params: { rays: 18, climb: 1.96, height: 2.15, pace: 0.39, halo: 2.1 },
    },
  },
  build(fx) {
    const { radius, halo, climb, pace, rays, height, gap, span } = fx.p as Record<
      'radius' | 'halo' | 'climb' | 'pace' | 'rays' | 'height' | 'gap' | 'span', number>;
    const seed = fx.rand.range(0.1, 9.9);
    const phase = fx.rand.range(-0.33, 0.33);
    const tilt = fx.rand.range(-0.12, 0.12);
    const strength = Math.sqrt(fx.intensity);
    const dawn = (u: number): number => progress(u, 0.045, pace);
    const close = (u: number): number => 1 - progress(u, 0.76, 0.97);
    const open = (u: number): number => ease.outCubic(clamp01(u / 0.18)) * close(u);
    const altitude = (u: number): number => (0.18 + climb * dawn(u)) * close(u);
    const centre = (u: number): [number, number] => [tilt * dawn(u) * close(u), altitude(u)];
    const pool = (u: number): number => halo * (0.67 + 0.33 * dawn(u)) * open(u);
    const disc = (u: number): number => radius * open(u) * (0.85 + 0.15 * dawn(u));
    const skyHeight = (u: number): number => height * 0.5 * ease.outCubic(clamp01(u / 0.15)) * close(u);
    fx.shape(dawnCorona, {
      name: 'halo', dur: duration, pos: centre, size: pool,
      color: fx.recoloured('halo') ? 'primary' : 'gold', color2: 'accent', color3: fx.look.solid > 0 ? 'secondary' : 'primary', glow: 0.26,
      p: { horizon: u => altitude(u) / Math.max(0.01, pool(u)), band: u => 0.65 + 0.12 * dawn(u) },
    });
    fx.shape(dawnFan, {
      name: 'rays', dur: duration, pos: centre, size: u => pool(u) * 1.13 * progress(u, 0.06, 0.31),
      color: 'core', color2: 'primary', glow: 0.42,
      p: { count: Math.round(rays * strength), phase: u => phase + 0.18 * dawn(u), reach: u => 0.77 + 0.18 * dawn(u) },
    });
    fx.shape(dawnSun, {
      name: 'sun', dur: duration, pos: centre, size: disc,
      color: 'core', color2: fx.recoloured('sun') ? 'primary' : 'gold', color3: fx.look.solid > 0 ? 'secondary' : 'primary', glow: 0.12,
      p: { horizon: u => altitude(u) / Math.max(0.01, disc(u)), drift: u => 0.28 * (dawn(u) - 0.5) },
    });
    fx.shape(dawnTowers, {
      name: 'towers', dur: duration, pos: u => [0, skyHeight(u)], size: [u => span * close(u), skyHeight],
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { gap, seed, daylight: u => 0.24 + 0.76 * dawn(u) },
    });
    fx.sound('rise', { at: 0.12, volume: 0.32 });
    fx.sound('sparkle', { at: duration * pace * 0.88, volume: 0.19 });
  },
});
