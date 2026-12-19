import { clamp01, defineEffect, keys } from '../../core/index.ts';
import { coolingRaster, displayCase, tubeRemanence } from '../../shapes/tech-display-ember-fade.ts';

const duration = 1.8;

export default defineEffect({
  id: 'tech.display-ember-fade',
  title: 'Display dimming from white to ember',
  category: 'tech',
  use: 'Centre on a monitor as it loses power and the white raster cools to a faint ember in the glass.',
  find: {
    en: ['display dimming white to ember', 'monitor power down', 'white screen cooling to red', 'phosphor afterglow', 'fading terminal glass'],
    zh: ['显示屏从白光渐暗到余烬', '显示器断电', '屏幕熄灭', '荧光屏余辉'],
  },
  events: ['ui.confirm'],
  timing: 'once', duration, extent: 1.9, extentMax: 2.55,
  kind: 'glow', objects: ['bezel'],
  params: {
    width: { default: 1.7, min: 1.1, max: 2.3, about: 'Half width of the monitor in world units.' },
    aspect: { default: 0.68, min: 0.44, max: 0.92, about: 'Height relative to the width of the glass.' },
    rows: { default: 13, min: 6, max: 23, about: 'Number of horizontal phosphor lines.' },
    curve: { default: 0.19, min: 0.07, max: 0.39, about: 'Rounding of the bezel and the raster corners.' },
    cooling: { default: 0.66, min: 0.4, max: 0.84, about: 'Fraction of the play before the white raster loses its charge.' },
    focus: { default: 0.53, min: 0.29, max: 0.82, about: 'Width of the last warm patch relative to the tube.' },
    persistence: { default: 0.45, min: 0.18, max: 0.85, about: 'Brightness of the remnant after the main picture fades.' },
  },
  variants: {
    pocket: { about: 'A small square instrument that goes dark quickly.', params: { width: 1.1, aspect: 0.92, rows: 8, curve: 0.34, cooling: 0.42 }, speed: 1.35 },
    console: { about: 'A wide green terminal with a long phosphor trail.', colors: ['#92ff9e', '#12734a', '#45d895', '#faffee'], params: { width: 2.1, aspect: 0.46, rows: 9, focus: 0.78, persistence: 0.7 }, speed: 0.74 },
    bareGlass: { about: 'A tight amber spot on a bare panel for an existing monitor housing.', parts: { bezel: { off: true } }, params: { focus: 0.31, persistence: 0.82, cooling: 0.5, curve: 0.09 } },
  },
  build(fx) {
    const { width, aspect, rows, curve, cooling, focus, persistence } = fx.p as Record<
      'width' | 'aspect' | 'rows' | 'curve' | 'cooling' | 'focus' | 'persistence', number>;
    const w = width * Math.sqrt(fx.intensity);
    const h = w * aspect;
    const phase = fx.rand.next();
    const offset = fx.rand.range(-0.058, 0.058);
    const heat = (u: number) => Math.pow(1 - clamp01((u - 0.045) / cooling), 1.18);
    const close = (u: number) => {
      const t = clamp01((u - 0.7) / 0.26);
      return 1 - t * t * (3 - 2 * t);
    };
    const size = [(u: number) => w * close(u), (u: number) => h * close(u)] as const;
    const painted = fx.recoloured('raster');
    const tint = fx.recoloured('ember');
    fx.shape(displayCase, {
      name: 'bezel', size, dur: duration, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { heat, curve }, glow: 0,
    });
    fx.shape(coolingRaster, {
      name: 'raster', size, dur: duration, color: painted ? 'primary' : 'core', color2: painted ? 'accent' : 'gold',
      color3: painted ? 'secondary' : 'bad', glow: 0,
      p: { rows: Math.round(rows), phase, heat, curve, focus, palette: painted ? 1 : 0 },
    });
    const residual = 0.045 + cooling * 0.56;
    const radius = keys([0, 0], [residual, 0], [residual + 0.12, 0.84], [0.76, 0.56], [0.96, 0]);
    fx.shape(tubeRemanence, {
      name: 'ember', dur: duration, pos: u => [w * offset * close(u), h * 0.035 * close(u)],
      size: [u => w * focus * radius(u) * close(u), u => h * focus * radius(u) * 0.75 * close(u)],
      color: tint ? 'primary' : 'bad', color2: tint ? 'secondary' : 'bad', color3: tint ? 'accent' : 'gold',
      glow: 0.72, p: { heat: u => 0.68 * (1 - clamp01((u - residual) / 0.41)),
        spread: u => persistence * (1 - 0.4 * heat(u)) * (1 - clamp01((u - 0.59) / 0.36)) },
    });
    fx.sound('hit', { volume: 0.12, pitch: 0.68 });
  },
});
