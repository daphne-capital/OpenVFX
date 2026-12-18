import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { disc, ring } from '../../shapes/basic.ts';

function indicator(calm: boolean) {
  return function build(fx: Fx) {
    const { count, spacing, radius, height, airtime, stagger, rim, gleam } = fx.p as Record<
      'count' | 'spacing' | 'radius' | 'height' | 'airtime' | 'stagger' | 'rim' | 'gleam', number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const close = { size: keys([0, 1], [0.18, 0.97], [0.64, 0.16], [0.8, 0], [1, 0]) };
    const face = fx.recoloured('lights') ? 'primary' : 'good';
    const centre = fx.recoloured('lights') ? 'accent' : 'good';
    const gleamColor = fx.recoloured('glints', true) ? 'primary' : 'core';
    const start = fx.rand.range(0.02, 0.07);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * spacing * k;
      const delay = start + i * stagger;
      const lift = height * k * fx.rand.range(0.94, 1.04);
      const phase = (u: number) => (u + 1 - delay) % 1;
      const hop = (u: number) => {
        const t = Math.min(1, phase(u) / airtime);
        return 4 * t * (1 - t);
      };
      const contact = (u: number) => calm ? 0 : Math.max(0, 1 - Math.abs(phase(u) - airtime - 0.035) / 0.065);
      const y = (u: number) => calm ? 0 : lift * hop(u) - 0.13 * r * contact(u);
      const width = (u: number) => r * (1 + 0.14 * contact(u) + (calm ? 0.06 : 0.02) * hop(u));
      const tall = (u: number) => r * (1 - 0.16 * contact(u) + (calm ? 0.06 : 0.12) * hop(u));
      const seat = (u: number) => r * (1.12 - (calm ? 0.08 : 0.3) * hop(u) + 0.2 * contact(u));
      fx.shape(ring, {
        name: 'contacts', pos: [x, -1.04 * r], size: [seat, u => 0.34 * seat(u)],
        close: { size: keys([0, 1], [0.12, 0.94], [0.46, 0], [1, 0]) },
        color: 'secondary', color2: 'accent', glow: 0.35, p: { radius: 0.62, width: rim, bloom: 0 },
      });
      fx.shape(disc, {
        name: 'lenses', pos: u => [x, y(u)], size: [width, tall], close,
        color: 'secondary', color2: fx.recoloured('lenses') ? 'primary' : 'good', glow: 0.22,
        p: { radius: 0.8, hole: -0.15, bloom: 0.08 },
      });
      fx.shape(disc, {
        name: 'lights', pos: u => [x, y(u) + tall(u) * 0.08], close,
        size: [u => width(u) * (0.74 + 0.12 * hop(u)), u => tall(u) * (0.72 + 0.12 * hop(u))],
        color: face, color2: centre, glow: 0.08,
        p: { radius: 0.78, hole: -0.15, bloom: 0.05 },
      });
      fx.shape(disc, {
        name: 'glints', pos: u => [x - width(u) * 0.2, y(u) + tall(u) * 0.34],
        size: [u => gleam * width(u) * (1 + 0.38 * hop(u)), u => gleam * 0.65 * tall(u)],
        rot: 0.48, close, color: gleamColor, color2: gleamColor, glow: 0.65,
        p: { radius: 0.76, hole: -0.15, bloom: 0.06 },
      });
    }
    fx.sound('pop', { at: start * fx.duration, volume: 0.2, pitch: 1.4 });
  };
}

export default defineEffect({
  id: 'light.hopping-status-lights',
  title: 'Hopping green status lights',
  category: 'light',
  use: 'Centre on a connection badge or ready prompt to send a repeating hop along a row of green indicator lights.',
  find: {
    en: ['hopping green status lights', 'bouncing LED indicators', 'online status dots', 'green loading dots', 'ready light wave'],
    zh: ['跳动的绿色状态灯', '依次弹跳的指示灯', '在线状态绿点', '加载动画', '就绪灯'],
  },
  events: ['ui.ready'],
  timing: 'loop', duration: 4 / 3, attack: 0.1, release: 0.4,
  extent: 1.04, extentMax: 1.67, center: [0, 0.3],
  kind: 'glow', objects: [],
  params: {
    count: { default: 3, min: 2, max: 4, about: 'Number of lights in the centred row.' },
    spacing: { default: 0.68, min: 0.58, max: 0.86, about: 'Distance between neighbouring lights.' },
    radius: { default: 0.24, min: 0.17, max: 0.27, about: 'Size of each lens and its landing mark.' },
    height: { default: 0.64, min: 0.28, max: 0.88, about: 'Height of each hop above the resting row.' },
    airtime: { default: 0.37, min: 0.24, max: 0.48, about: 'Fraction of the cycle each light spends aloft.' },
    stagger: { default: 0.2, min: 0.1, max: 0.23, about: 'Delay between launches as a fraction of the cycle.' },
    rim: { default: 0.32, min: 0.18, max: 0.5, about: 'Thickness of the oval contact marks.' },
    gleam: { default: 0.29, min: 0.17, max: 0.4, about: 'Size of the tilted reflection on each lens.' },
  },
  variants: {
    handshake: { about: 'Two large mint lights answer one another while a connection opens.', colors: '#35ffa5', params: { count: 2, radius: 0.27, height: 0.82, stagger: 0.23 } },
    scanning: { about: 'Four small blue lights run a quick low wave across a busy panel.', colors: '#40caff', speed: 1.3, params: { count: 4, radius: 0.18, height: 0.36, stagger: 0.15, airtime: 0.26 } },
    pending: { about: 'Four amber lights hover longer over their marks while a request waits.', colors: '#ffae24', speed: 0.7, params: { count: 4, airtime: 0.48, stagger: 0.12, rim: 0.48 } },
  },
  build: indicator(false),
  reduced: indicator(true),
});
