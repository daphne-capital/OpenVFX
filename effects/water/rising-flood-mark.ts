import { defineEffect, ease, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { floodBanks, floodBasin, floodBeacon, floodGauge } from '../../shapes/water-rising-flood-mark.ts';

type Controls = 'span' | 'ridge' | 'target' | 'riseTime' | 'swell' | 'crests' | 'foam' | 'markSize';

function flood(fx: Fx<Controls>, calm: boolean) {
  const { span, ridge, target, riseTime, swell, crests, foam, markSize } = fx.p;
  const offset = fx.rand.next() * TAU;
  const k = Math.sqrt(fx.intensity);
  const dur = fx.duration;
  const scale = (u: number) => k * ease.smooth(Math.max(0, Math.min(1, u / 0.10, (0.985 - u) / 0.17)));
  const size = (u: number) => span * scale(u);
  const rise = (u: number) => ease.smooth(Math.min(1, u / riseTime));
  const level = (u: number) => target + 0.045 - (1 - rise(u)) * (calm ? 0.34 : target + 0.59);
  const pulse = (u: number) => 0.52 + 0.48 * Math.cos((u - riseTime) * TAU * (calm ? 1 : 3));
  const power = (u: number) => 0.35 + 0.35 * rise(u) + 0.3 * pulse(u);

  fx.shape(floodBanks, {
    name: 'valley', dur, size, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
    p: { ridge },
  });
  fx.shape(floodGauge, {
    name: 'gauge', dur, size, color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
    p: { target },
  });
  fx.shape(floodBasin, {
    name: 'flood', dur, size, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.03,
    p: {
      level, phase: u => offset + u * (calm ? 2 : 10), swell: swell * (calm ? 0.3 : 1),
      waves: crests * Math.PI, foam,
    },
  });
  fx.shape(floodBeacon, {
    name: 'mark', dur, size: u => size(u) * markSize * 1.55 * (0.84 + 0.16 * power(u)),
    pos: u => [0, size(u) * target], color: 'accent', color2: 'core', color3: 'secondary', glow: 0.24,
    p: { power },
  });
  fx.sound('rain', { at: 0.04, volume: 0.33, pitch: 0.76 });
  fx.sound('rise', { at: dur * riseTime * 0.32, volume: 0.27, pitch: 0.69 });
  fx.sound('sparkle', { at: dur * riseTime, volume: 0.27, pitch: 1.16 });
}

export default defineEffect({
  id: 'water.rising-flood-mark',
  title: 'Rising flood with glowing mark',
  category: 'water',
  use: 'Place at the centre of a valley to warn as floodwater climbs a graduated post and reaches its glowing high-water mark.',
  find: {
    en: ['rising flood water glowing mark', 'high water warning', 'river level gauge', 'valley fills with water', 'flood stage beacon'],
    zh: ['洪水上涨发光标记', '水位警戒线', '河谷涨水', '发光水位尺'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 2.8, extent: 2.6, extentMax: 3.2,
  kind: 'liquid', objects: ['valley', 'gauge'], elemental: true,
  params: {
    span: { default: 2.6, min: 1.8, max: 3.2, about: 'Half-width of the flood basin in game units.' },
    ridge: { default: 1, min: 0.68, max: 1.18, about: 'Height of the rocky banks above the river.' },
    target: { default: 0.23, min: 0.04, max: 0.43, about: 'Height of the warning line above the valley centre as a fraction of span.' },
    riseTime: { default: 0.7, min: 0.44, max: 0.81, about: 'Fraction of the play before the water crests at the mark.' },
    swell: { default: 0.045, min: 0.012, max: 0.10, about: 'Height of the crossing waves relative to the basin.' },
    crests: { default: 3.6, min: 1.6, max: 6.5, about: 'Number of rolling crests across the valley.' },
    foam: { default: 0.034, min: 0.017, max: 0.069, about: 'Thickness of the froth on the waterline.' },
    markSize: { default: 0.37, min: 0.24, max: 0.54, about: 'Reach of the glowing diamond and its level bars.' },
  },
  variants: {
    darkValley: {
      about: 'Dark water floods a moonlit mountain valley without the warning post or beacon.',
      colors: { primary: '#195179', secondary: '#0b193d', accent: '#7e91b9', core: '#8abacf' },
      parts: { gauge: { off: true }, mark: { off: true }, valley: { colors: ['#687999', '#ac90b8', '#d5daed'] } },
      params: { ridge: 1.16, target: 0.32, swell: 0.065, foam: 0.022, riseTime: 0.78 },
    },
    flashFlood: {
      about: 'A fast muddy torrent boils past a broad amber hazard light.',
      speed: 1.45, colors: ['#de8953', '#683037', '#ffb000', '#fff2be'],
      params: { riseTime: 0.46, swell: 0.094, crests: 5.4, foam: 0.06, markSize: 0.51 },
    },
    reservoir: {
      about: 'A still turquoise reservoir rises slowly against a solitary gauge without the banks.',
      speed: 0.82, colors: ['#42ddc0', '#145384', '#ff4270', '#e0ffff'],
      parts: { valley: { off: true } }, params: { target: 0.1, swell: 0.014, crests: 2, markSize: 0.27 },
    },
  },
  build(fx) { flood(fx, false); },
  reduced(fx) { flood(fx, true); },
});
