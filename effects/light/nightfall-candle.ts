import { defineEffect } from '../../core/index.ts';
import { nightfallSky, nightfallHalo, nightfallWax, nightfallFlame } from '../../shapes/nightfall-candle.ts';

function paint(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { depth = 0.96, nightAt = 0.69, width = 0.14, height = 0.35, radius = 0.62,
    stars = 10, room = 0, horizon = -0.09 } = fx.p;
  const phase = fx.rand.range(0, Math.PI * 2);
  const strength = Math.sqrt(fx.intensity);
  const smooth = (v: number) => {
    const x = Math.min(1, Math.max(0, v));
    return x * x * (3 - 2 * x);
  };
  const dusk = (u: number) => smooth((u - 0.09) / (nightAt - 0.09));
  const reveal = (u: number) => calm
    ? smooth(u / 0.29) * smooth((0.99 - u) / 0.31)
    : smooth(u / 0.12) * smooth((0.98 - u) / 0.18);
  const flicker = (u: number) => calm ? 0 : 0.65 * Math.sin(61 * u + phase) + 0.35 * Math.sin(103 * u - phase);
  const warmth = (u: number) => 0.65 + 0.46 * dusk(u) + 0.08 * flicker(u);
  const layer = { dur: 4.8, alpha: reveal };
  fx.post(nightfallSky, {
    ...layer, name: 'sky', color: 'primary', color2: 'secondary', color3: 'accent',
    p: { dusk, depth, stars, room, horizon, tint: fx.recoloured('sky') ? 1 : 0, calm: calm ? 1 : 0 },
  });
  fx.post(nightfallHalo, {
    ...layer, name: 'glow', color: fx.recoloured('glow') ? 'primary' : 'gold', color2: 'accent',
    p: { radius, strength: u => strength * warmth(u) },
  });
  fx.post(nightfallWax, {
    ...layer, name: 'candle', color: 'primary', color2: 'secondary', color3: 'core',
    p: { width, warmth },
  });
  fx.post(nightfallFlame, {
    ...layer, name: 'flame', color: fx.recoloured('flame') ? 'primary' : 'gold', color2: 'accent', color3: 'core',
    p: {
      height: u => height * (1 + 0.09 * flicker(u)),
      lean: u => calm ? 0.012 : 0.03 * Math.sin(33 * u + phase) + 0.022 * flicker(u),
    },
  });
  fx.sound('hit', { at: 4.8 * nightAt, volume: 0.07 });
}

export default defineEffect({
  id: 'light.nightfall-candle',
  title: 'Nightfall candle',
  category: 'light',
  use: 'Place the wick near screen centre to let the sky darken while one candle keeps burning on the sill.',
  find: {
    en: ['darkening sky candle glow', 'candle at dusk', 'sunset to starlight', 'nightfall by candlelight'],
    zh: ['天色渐暗烛光', '夜幕降临', '落日下的蜡烛', '星空烛火'],
  },
  events: ['scene.change'],
  timing: 'once',
  duration: 4.8,
  extent: 1,
  kind: 'glow',
  objects: ['sky', 'candle'],
  params: {
    depth: { default: 0.96, min: 0.62, max: 1, about: 'How much daylight drains from the sky.' },
    nightAt: { default: 0.69, min: 0.37, max: 0.8, about: 'Fraction of the scene at which night settles.' },
    radius: { default: 0.62, min: 0.34, max: 0.95, about: 'Reach of the candlelight and its reflection.' },
    height: { default: 0.35, min: 0.22, max: 0.5, about: 'Height of the flame above the wick.' },
    width: { default: 0.14, min: 0.09, max: 0.22, about: 'Half width of the wax pillar.' },
    stars: { default: 10, min: 5, max: 17, about: 'Number of star cells per half screen height.' },
    room: { default: 0, min: 0, max: 1, about: 'Strength of the window and paneled walls, 0 for open air.' },
    horizon: { default: -0.09, min: -0.25, max: 0.17, about: 'Height of the distant hills relative to the wick.' },
  },
  variants: {
    room: {
      about: 'The room goes dark around a broad candle in front of a mullioned window.',
      params: { room: 1, nightAt: 0.53, radius: 0.8, width: 0.18 },
      colors: ['#ffbe64', '#51416f', '#ea8057', '#fff8cd'],
    },
    blueHour: {
      about: 'A low flame glows under a crowded blue sky just after sunset.',
      colors: ['#90ddff', '#3847ad', '#d7a5ff', '#fffaff'],
      params: { stars: 17, height: 0.24, horizon: -0.23, radius: 0.44 },
    },
    vigil: {
      about: 'A tall flame casts a wide pool of amber light as night falls quickly.',
      params: { height: 0.49, width: 0.105, radius: 0.92, nightAt: 0.4, stars: 6 },
      colors: ['#ffab3d', '#603874', '#ff7049', '#fff4bc'],
    },
  },
  build(fx) { paint(fx, false); },
  reduced(fx) { paint(fx, true); },
});
