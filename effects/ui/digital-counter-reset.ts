import { defineEffect, keys } from '../../core/index.ts';
import { counterArrows, counterBezel, counterNumerals, counterStrip } from '../../shapes/digital-counter-reset.ts';

// Upper bar, then clockwise to the upper left, then the centre crossbar.
const segments = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];

export default defineEffect({
  id: 'ui.digital-counter-reset',
  title: 'Digital counter ticking up and resetting',
  category: 'ui',
  use: 'Place over a HUD tally or machine readout to count up one tick at a time, clear to 00 and repeat until stopped.',
  find: {
    en: ['digital counter ticking up resetting', 'seven segment count up', 'reset to zero', 'looping score tally', 'LED number counter', 'counter rollover'],
    zh: ['数字计数器递增归零', '七段数码管', '循环计数', '数字跳动重置', '分数累加清零'],
  },
  events: ['score.gain', 'combo'],
  timing: 'loop', duration: 3, release: 0.36,
  extent: 2, extentMax: 2.6,
  kind: 'hud', objects: ['bezel'],
  params: {
    limit: { default: 12, min: 4, max: 18, about: 'Last number before reset, rounded to a whole count.' },
    resetHold: { default: 0.19, min: 0.12, max: 0.36, about: 'Fraction of the cycle reserved for clearing and holding zero.' },
    radius: { default: 2, min: 1.35, max: 2.6, about: 'Half-size of the square occupied by the readout in units.' },
    weight: { default: 0.053, min: 0.036, max: 0.068, about: 'Half-thickness of a lit segment relative to the display radius.' },
    slant: { default: 0.1, min: 0, max: 0.26, about: 'Forward lean of the figures; 0 stands them upright.' },
    height: { default: 0.325, min: 0.245, max: 0.345, about: 'Half-height of the digit skeleton relative to the display radius.' },
    rim: { default: 0.064, min: 0.032, max: 0.09, about: 'Width of the chamfered rim as a fraction of the radius.' },
    lampSize: { default: 0.041, min: 0.023, max: 0.061, about: 'Half-height of the tally lamps relative to the radius.' },
  },
  variants: {
    lapTimer: { about: 'A narrow green lap display runs to nine with upright digits and a short reset.',
      colors: ['#5affac', '#104344', '#ffdf64', '#e0ffef'], params: { limit: 9, slant: 0, weight: 0.039, resetHold: 0.12 }, stretch: [0.83, 1] },
    overload: { about: 'A fast orange register fills a long row of lamps before a prolonged reset.',
      colors: ['#ff8436', '#582436', '#ffdc57', '#fff8cf'], params: { limit: 18, slant: 0.23, lampSize: 0.06, resetHold: 0.31 }, speed: 1.2 },
    pocket: { about: 'A small six-step badge with bold figures and no direction arrows.',
      params: { limit: 6, weight: 0.066, rim: 0.089, height: 0.29 }, parts: { arrows: { off: true } }, scale: 0.74 },
  },
  build(fx) {
    const { limit, resetHold, radius, weight, slant, height, rim, lampSize } = fx.p as Record<
      'limit' | 'resetHold' | 'radius' | 'weight' | 'slant' | 'height' | 'rim' | 'lampSize', number>;
    const last = Math.round(limit);
    const resetAt = 1 - resetHold;
    const tick = resetAt / (last + 1);
    const count = (u: number) => u >= resetAt ? 0 : Math.min(last, Math.floor(u / tick));
    const reset = (u: number) => u >= resetAt ? 1 : 0;
    const kick = (u: number) => {
      if (fx.reduced || u < tick) return 0;
      const age = u >= resetAt ? u - resetAt : u - count(u) * tick;
      return Math.max(0, 1 - age / (tick * 0.65)) ** 2;
    };
    const glint = fx.rand.range(-0.67, 0.67);
    const panel = {
      size: radius * Math.sqrt(fx.intensity), dur: fx.duration,
      close: { size: keys([0, 1], [0.17, 0.96], [0.58, 0.24], [0.82, 0]) },
    };
    fx.shape(counterBezel, { ...panel, name: 'bezel', color: 'secondary', color2: 'primary', color3: 'accent',
      glow: 0, p: { rim, glint } });
    fx.shape(counterNumerals, { ...panel, name: 'digits', color: 'primary', color2: 'core', color3: 'accent',
      glow: 0.24, p: {
        tens: u => segments[Math.floor(count(u) / 10)]!, ones: u => segments[count(u) % 10]!,
        height, weight, slant, kick, reset: u => reset(u) * Math.min(1, (1 - u) / (resetHold * 0.5)),
      } });
    fx.shape(counterStrip, { ...panel, name: 'lamps', color: 'accent', color2: 'core', color3: 'secondary',
      glow: 0.15, p: { count: last, thickness: lampSize,
        level: u => u < resetAt || fx.reduced ? count(u) : last * Math.max(0, 1 - (u - resetAt) / (resetHold * 0.5)) ** 2,
      } });
    fx.shape(counterArrows, { ...panel, name: 'arrows', color: 'primary', color2: 'core', color3: 'accent',
      glow: 0.1, p: {
        reset: u => u < resetAt + resetHold * 0.5 ? reset(u) : 0,
        phase: u => fx.reduced ? 0 : count(u) % 3 - 1,
      } });
    for (let i = 1; i <= last; i++) {
      fx.sound('pop', { at: i * tick * fx.duration, volume: 0.12, pitch: 1.2 + 0.45 * i / last });
    }
    fx.sound('pop', { at: resetAt * fx.duration, volume: 0.28, pitch: 0.72 });
    fx.signal('reset', resetAt * fx.duration);
  },
});
