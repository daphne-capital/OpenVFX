import { clamp01, defineEffect, ease, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { rekindle, snuffer, waxColumn } from '../../shapes/candle-wake.ts';

type Param = 'count' | 'height' | 'width' | 'wax' | 'hood' | 'wake' | 'flutter' | 'bend';

function light(fx: Fx<Param>, calm: boolean): void {
  const { height, width, wax, hood, wake, flutter, bend } = fx.p;
  const count = Math.round(fx.p.count);
  const scale = Math.sqrt(fx.intensity) * (count === 1 ? 1 : 0.8);
  const smooth = (v: number) => ease.smooth(clamp01(v));
  const present = (u: number) => smooth(u / 0.09) * smooth((0.96 - u) / 0.18);
  const size = (u: number) => present(u) * scale;
  for (let i = 0; i < count; i++) {
    const side = i - (count - 1) * 0.5;
    const offset = side * 1.46;
    const x = (u: number) => offset * size(u);
    const phase = fx.rand.next() * TAU;
    const start = 0.075 + 0.025 * Math.abs(side);
    const open = (u: number) => smooth((u - start) / wake) * smooth((0.862 - u) / 0.162);
    const heat = (u: number) => smooth((u - start - 0.045) / wake) * smooth((0.86 - u) / 0.16);
    const breathe = (u: number) => calm ? 0 : flutter * (0.63 * Math.sin(31 * u + phase) + 0.37 * Math.sin(54 * u + phase));
    const length = (u: number) => height * size(u) * heat(u) * (1 + 0.095 * breathe(u));
    const lean = (u: number) => (side === 0 ? 0.22 * Math.sin(phase) : -Math.sign(side)) * bend * smooth((u - start) / (wake + 0.22)) + 0.1 * breathe(u);

    if (fx.look.solid === 0) {
      fx.shape(glow, {
        name: 'flame', color: 'primary', color2: 'secondary', glow: 1,
        pos: u => [x(u), 0.32 * length(u)], size: u => size(u) * (width + 0.64) * heat(u),
        alpha: u => 0.5 * heat(u), p: { power: 1.9 },
      });
    }
    fx.shape(waxColumn, {
      name: 'candle', color: 'secondary', color2: 'accent', color3: 'core',
      pos: u => [x(u), -0.85 * wax * size(u)], size: [u => 0.46 * size(u), u => wax * size(u)],
      p: { heat },
    });
    fx.shape(rekindle, {
      name: 'flame', color: 'primary', color2: 'accent', color3: 'core',
      pos: u => [x(u), length(u) * 0.47],
      size: [u => 1.2 * size(u) * heat(u) ** 0.78, u => length(u) / 1.3],
      p: { width, bend: lean, sway: u => 0.09 * breathe(u) },
    });
    // The rim moves first, leaving room for the wick to bloom underneath it.
    fx.shape(snuffer, {
      name: 'cone', color: 'secondary', color2: 'primary', color3: 'accent',
      size: [u => hood * size(u), u => hood * 0.82 * size(u)],
      pos: u => [x(u), (0.58 * hood + 0.04 + (height + 0.13) * (calm ? 0.72 + 0.28 * open(u) : open(u))) * size(u)],
      p: { heat },
    });
  }
  fx.sound('whoosh', { volume: 0.23, pitch: 1.42 });
}

export default defineEffect({
  id: 'fire.candle-wake',
  title: 'Candle waking under a cone',
  category: 'fire',
  use: 'Place at the wick when a snuffer lifts and the candle beneath it springs back to life.',
  find: {
    en: ['candle flame waking under cone', 'lift candle snuffer', 'relight wick', 'rekindle a candle', 'candle ignition'],
    zh: ['锥形罩下烛火复燃', '提起灭烛罩', '点亮蜡烛', '烛芯重燃'],
  },
  events: ['spell.cast'], timing: 'once', duration: 2.4, elemental: true,
  kind: 'glow', objects: ['candle', 'cone'],
  center: [0, 0.42], extent: 1.95, extentMax: 2.65,
  params: {
    count: { default: 1, min: 1, max: 3, about: 'Number of evenly spaced candle wicks.' },
    height: { default: 1.08, min: 0.72, max: 1.37, about: 'Height of a fully lit flame and the lift of its cone.' },
    width: { default: 0.29, min: 0.17, max: 0.39, about: 'Width of the teardrop of fire around the wick.' },
    wax: { default: 0.78, min: 0.48, max: 1.02, about: 'Length of the wax pillar below the wick.' },
    hood: { default: 0.63, min: 0.42, max: 0.76, about: 'Radius of each conical snuffer.' },
    wake: { default: 0.26, min: 0.12, max: 0.48, about: 'Fraction of the cue spent raising the cone and catching fire.' },
    flutter: { default: 0.85, min: 0.15, max: 1.5, about: 'Strength of the flame tip flicker.' },
    bend: { default: 0.39, min: 0.08, max: 0.59, about: 'How far the outer flames bow towards the middle of a group.' },
  },
  variants: {
    inward: {
      about: 'Two uncovered candles kindle together and bow towards each other.',
      params: { count: 2, bend: 0.59, height: 1.3, flutter: 0.42 }, parts: { cone: { off: true } },
    },
    vigil: {
      about: 'Three low votives light slowly beneath small hoods for a vigil.',
      params: { count: 3, wax: 0.48, height: 0.83, hood: 0.49, wake: 0.42, flutter: 0.23 }, speed: 0.78,
    },
    bluePilot: {
      about: 'A short blue pilot flame snaps on above a tall taper.',
      colors: ['#2199ff', '#364292', '#59f6fa', '#e4ffff'],
      params: { height: 0.75, width: 0.18, wax: 1.01, wake: 0.13, hood: 0.47 }, speed: 1.3,
    },
  },
  build: fx => light(fx, false),
  reduced: fx => light(fx, true),
});
