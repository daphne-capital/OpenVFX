import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { gridDial, startArrows } from '../../shapes/race-start-ring.ts';

export default defineEffect({
  id: 'ui.race-start-ring',
  title: 'Race start ring flash',
  category: 'ui',
  use: 'Place over the starting grid and release the racers on the go signal as the checkered circle closes.',
  find: {
    en: ['shrinking circle race start flash', 'checkered countdown ring', 'starting lights', 'ready set go', 'race launch cue'],
    zh: ['赛车起步闪光', '收缩倒计时光圈', '发车信号灯', '赛车起跑提示', '方格旗光环'],
  },
  events: ['ui.confirm'],
  timing: 'once', duration: 1.8, extent: 2.35, extentMax: 2.95,
  kind: 'hud', objects: [],
  params: {
    radius: { default: 1.62, min: 1.25, max: 2, about: 'Starting radius of the timing circle.' },
    width: { default: 0.112, min: 0.075, max: 0.17, about: 'Thickness of the striped timing band.' },
    checks: { default: 40, min: 20, max: 56, about: 'Number of check squares around a full lap.' },
    span: { default: 0.72, min: 0.36, max: 1.22, about: 'Half angle of each checkered shoulder in radians.' },
    countdown: { default: 1.08, min: 0.82, max: 1.17, about: 'Seconds until the lights release the racers.' },
    lamps: { default: 0.2, min: 0.15, max: 0.23, about: 'Radius of the three staging lights.' },
    kick: { default: 1.48, min: 1.05, max: 1.95, about: 'Reach of the launch pulse and forward arrows.' },
    sparks: { default: 16, min: 6, max: 28, about: 'Number of speed sparks on launch.' },
  },
  variants: {
    sprint: { about: 'Quick lime start with a low, wide bank of checks for a sprint.', colors: ['#a7ff38', '#157474', '#fff990'], speed: 1.3, params: { span: 1.12, checks: 28, width: 0.15 } },
    pitLane: { about: 'Small amber release for a pit exit with no spark spray.', colors: ['#ff9a26', '#ad361e', '#fff1ab'], scale: 0.72, params: { radius: 1.32, span: 0.4, lamps: 0.19 }, parts: { sparks: { off: true } } },
    nightTrial: { about: 'A long violet time trial countdown with a fine grid and a wide launch pulse.', colors: ['#ad7cff', '#4b34a3', '#5effef'], speed: 0.8, params: { checks: 52, width: 0.08, kick: 1.88, sparks: 24 } },
  },
  reduced(fx) {
    const { radius, countdown, width, checks, span, kick } = fx.p as Record<'radius' | 'countdown' | 'width' | 'checks' | 'span' | 'kick', number>;
    const k = Math.sqrt(fx.intensity);
    fx.shape(gridDial, { name: 'dial', dur: countdown, size: k * radius * 1.2, rot: fx.rand.range(-0.12, 0.12),
      color: 'primary', color2: 'secondary', color3: 'accent', p: { width, checks: Math.round(checks), span } });
    for (let i = 0; i < 3; i++) {
      const at = i * countdown / 3;
      fx.shape(disc, { name: 'lights', at, dur: countdown - at, pos: [(i - 1) * 0.49 * k, 0], size: 0.33 * k,
        color: 'accent', color2: 'accent', p: { radius: 0.62, hole: -0.1 } });
      fx.sound('hit', { at, volume: 0.22, pitch: 1.2 + i * 0.22 });
    }
    fx.signal('go', countdown);
    fx.sound('hit', { at: countdown, volume: 0.7, pitch: 1.96 });
    fx.shape(startArrows, { name: 'arrows', at: countdown, dur: 0.5, size: k * kick * 0.9, alpha: fall(0.55),
      color: 'secondary', color2: 'primary', color3: 'accent', p: { width: 0.22 } });
  },
  build(fx) {
    const { radius, width, checks, span, countdown, lamps, kick, sparks } = fx.p as Record<'radius' | 'width' | 'checks' | 'span' | 'countdown' | 'lamps' | 'kick' | 'sparks', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(-0.24, 0.24);
    const go = countdown;
    const lock = Math.max(0.64, 3.95 * lamps);
    const close = (u: number) => k * (radius - (radius - lock) * (0.55 * u + 0.45 * u * u));
    fx.shape(gridDial, {
      name: 'dial', dur: go, size: u => close(u) / 0.66, rot: u => phase * (1 - u) + 0.46 * u * (1 - u),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.3,
      p: { width, checks: Math.round(checks), span },
    });
    for (let i = 0; i < 3; i++) {
      const at = i * go / 3;
      const pos: [number, number] = [(i - 1) * 2.5 * lamps * k, 0];
      const lens = 1.4 * lamps * k;
      fx.shape(disc, { name: 'sockets', dur: go, pos, size: 1.31 * lens, color: 'secondary', color2: 'secondary', p: { radius: 0.61, hole: -0.1 } });
      fx.shape(disc, { name: 'lights', at, dur: go - at, pos, size: keys([0, 0.4 * lens], [0.14, 1.22 * lens], [0.28, lens], [1, lens]),
        color: 'accent', color2: 'accent', glow: 0.34, p: { radius: 0.61, hole: -0.1 } });
      fx.sound('hit', { at, volume: 0.22, pitch: 1.2 + i * 0.22 });
    }
    fx.signal('go', go);
    fx.sound('hit', { at: go, volume: 0.7, pitch: 1.96 });
    fx.feel({ at: go, shake: 0.07 });
    fx.shape(disc, { name: 'flash', at: go, dur: 0.18, size: u => k * kick * (1 - u * u), color: 'core', color2: 'accent', p: { radius: 0.68, hole: -0.1 }, glow: 0.86, alpha: fall(0.1) });
    fx.shape(ring, { name: 'pulse', at: go, dur: 0.3, size: k * kick * 1.25, color: 'primary', color2: 'accent', glow: 0.54,
      p: { radius: ramp(0.28, 0.9, ease.outCubic), width: ramp(0.21, 0.054, ease.out) }, alpha: fall(0.54) });
    fx.shape(startArrows, { name: 'arrows', at: go + 0.035, dur: 0.48, color: 'secondary', color2: 'primary', color3: 'accent',
      size: u => k * kick * keys([0, 0.35], [0.2, 0.94], [0.52, 0.87], [1, 0])(u), p: { width: 0.22 } });
    fx.sprites({ name: 'sparks', at: go, sprite: 'spark', count: sparks * fx.intensity, from: { shape: 'ring', r: 0.55 * kick * k },
      speed: [3.2 * kick * k, 4.4 * kick * k], drag: 5.6, life: [0.24, 0.5], size: [0.062, 0.1], aspect: [2, 3.4],
      sizeOver: fall(0.1), color: ['accent', 'primary', 'secondary'], glow: 0.64 });
  },
});
