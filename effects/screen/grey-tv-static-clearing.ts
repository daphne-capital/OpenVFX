import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { receiverSnow } from '../../shapes/screen-grey-tv-static-clearing.ts';

type Knob = 'rows' | 'stretch' | 'refresh' | 'hold' | 'bandWidth' | 'breakup';

function receiver(calm: boolean) {
  return function build(fx: Fx<Knob>) {
    const { rows, stretch, refresh, hold, bandWidth, breakup } = fx.p as Record<Knob, number>;
    const phase = fx.rand.next();
    const strength = Math.min(1, 0.96 * Math.sqrt(fx.intensity)) * (calm ? 0.56 : 1);
    const signal = (u: number) => ease.smooth(clamp01((u - hold) / (0.94 - hold)));
    const raster = {
      rows: rows / Math.sqrt(fx.look.chunk), stretch, phase, rate: calm ? 0 : refresh,
      band: bandWidth, breakup, progress: (u: number) => calm ? -0.3 : -0.29 + 1.6 * signal(u),
    };
    const fade = (u: number) => 1 - ease.smooth(clamp01((u - hold * 0.5) / (0.94 - hold * 0.5)));
    const snow = calm ? fade : keys([0, 0], [0.14, 1], [0.56, 0.96], [0.72, 0.78], [0.94, 0]);
    const bars = calm ? fade : keys([0, 0], [0.12, 0.68], [0.48, 0.62], [0.88, 0]);
    const lines = calm ? fade : keys([0, 0.3], [0.17, 0.8], [0.57, 1], [0.95, 0]);
    fx.post(receiverSnow, {
      name: 'snow', flash: !calm, color: 'primary', color2: 'secondary', color3: 'accent',
      alpha: u => strength * snow(u), p: { ...raster, layer: 0, tint: Number(fx.recoloured('snow')) },
    });
    fx.post(receiverSnow, {
      name: 'scanlines', color: 'primary', color2: 'secondary', color3: 'accent',
      alpha: u => 0.58 * strength * lines(u), p: { ...raster, layer: 1, tint: Number(fx.recoloured('scanlines')) },
    });
    fx.post(receiverSnow, {
      name: 'syncBar', color: 'primary', color2: 'secondary', color3: 'accent',
      alpha: u => strength * bars(u), p: { ...raster, layer: 2, tint: Number(fx.recoloured('syncBar')) },
    });
    fx.sound('sweep', { volume: 0.29 });
    fx.sound('pop', { at: fx.duration * (hold + (0.94 - hold) * 0.77), volume: 0.17 });
  };
}

export default defineEffect({
  id: 'screen.grey-tv-static-clearing',
  title: 'Grey TV static clearing',
  category: 'screen',
  use: 'Play over the screen when a lost video feed returns and a strip of clear picture opens through the snow.',
  find: {
    en: ['grey tv static fuzz clearing', 'gray television snow', 'analog signal restored', 'no signal noise fading', 'CRT reception returns', 'static clears'],
    zh: ['电视雪花消退', '灰色电视噪点', '模拟信号恢复', '电视杂讯消失', '画面逐渐清晰'],
  },
  events: ['level.start'],
  timing: 'once', duration: 1.5, extent: 1, kind: 'wash', objects: [],
  params: {
    rows: { default: 112, min: 48, max: 196, about: 'Number of grain rows across the height of the screen.' },
    stretch: { default: 1.45, min: 0.85, max: 3.4, about: 'Width of each fleck relative to its height.' },
    refresh: { default: 14, min: 5, max: 24, about: 'Fresh patterns of receiver noise per second.' },
    hold: { default: 0.24, min: 0.1, max: 0.48, about: 'Fraction of the play filled with snow before the picture returns.' },
    bandWidth: { default: 0.16, min: 0.06, max: 0.36, about: 'Height of the rolling sync bar as a share of the screen.' },
    breakup: { default: 0.19, min: 0.04, max: 0.38, about: 'How far individual scan lines lag behind the clearing picture.' },
  },
  variants: {
    weakSignal: { about: 'Faint fine grain clears quickly when a channel briefly drops out.', opacity: 0.6, speed: 1.45, params: { rows: 184, hold: 0.12, bandWidth: 0.07 } },
    looseCable: { about: 'Coarse streaks and a wide rolling bar linger over a bad connection.', speed: 0.78, params: { rows: 63, stretch: 2.9, breakup: 0.36, hold: 0.44, bandWidth: 0.32 } },
    nightFeed: { about: 'Green phosphor flecks resolve into the picture from a night camera.', colors: ['#56bb82', '#0a2924', '#ceffd1'], params: { stretch: 0.94, refresh: 9, rows: 92 } },
  },
  build: receiver(false),
  reduced: receiver(true),
});
