import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { forearm } from '../../shapes/forearm-lamplight.ts';

const smooth = (n: number) => ease.smooth(clamp01(n));

export default defineEffect({
  id: 'light.forearm-lamplight',
  title: 'Warm lamp light on arm',
  category: 'light',
  use: 'Center on a forearm as a hand reaches into lamplight, or turn off the arm to lay the reflection on existing art.',
  find: {
    en: ['warm lamp light on arm', 'lamplight on skin', 'forearm in warm light', 'golden wrist reflection', 'light across a hand'],
    zh: ['灯光照在手臂上', '前臂暖光', '手腕金色反光', '皮肤上的灯光'],
  },
  events: ['checkpoint'],
  timing: 'once', duration: 2.4, extent: 1.76, extentMax: 2.32,
  kind: 'glow', objects: ['arm'],
  params: {
    arms: { default: 1, min: 1, max: 2, about: 'Number of arms, rounded to one outstretched arm or two mirrored arms.' },
    length: { default: 1.72, min: 1.31, max: 2, about: 'Half-length of the hand and forearm in scene units.' },
    bulk: { default: 1, min: 0.78, max: 1.24, about: 'Width of the arm and hand across the light.' },
    pool: { default: 0.49, min: 0.25, max: 0.9, about: 'Length of the pool of light relative to the arm.' },
    focus: { default: -0.18, min: -0.38, max: 0.21, about: 'Position of the lamp along the arm, from cuff to wrist.' },
    warmup: { default: 0.82, min: 0.37, max: 1.46, about: 'Seconds for the lamp or advancing wave to reach full strength.' },
    travel: { default: 0, min: 0, max: 1, about: 'Share of light that travels from wrist to cuff; 0 keeps a local pool.' },
    angle: { default: 0.51, min: 0.1, max: 0.81, about: 'Height of the reflected streak around the curved skin.' },
  },
  variants: {
    upBothArms: {
      about: 'A gold front starts at both wrists and spreads up the arms to the cuffs.',
      params: { arms: 2, travel: 1, warmup: 1.45, angle: 0.34 },
      colors: ['#ee883e', '#733047', '#ffbe4a', '#fff1ab'],
    },
    candle: {
      about: 'A small amber reflection settles slowly near the wrist in candlelight.',
      colors: ['#ff8e32', '#65243b', '#c74731', '#ffde8c'],
      params: { pool: 0.27, focus: 0.16, warmup: 1.3, angle: 0.72 },
    },
    moonlit: {
      about: 'A broad silver wash traces the arm as it turns into moonlight.',
      colors: ['#8cc6ff', '#353363', '#6965ba', '#e9ffff'],
      params: { pool: 0.84, focus: -0.25, angle: 0.23, warmup: 0.51 },
    },
  },
  build(fx) {
    const { arms, length, bulk, pool, focus, warmup, travel, angle } = fx.p as Record<
      'arms' | 'length' | 'bulk' | 'pool' | 'focus' | 'warmup' | 'travel' | 'angle', number>;
    const pair = Math.round(arms) === 2;
    const span = length * Math.sqrt(fx.intensity) * (pair ? 0.86 : 1);
    const phase = fx.rand.range(0, 6.28);
    const aim = focus + fx.rand.range(-0.045, 0.045);
    const still = fx.reduced;
    const size = (u: number) => span * smooth(u / 0.115) * (1 - smooth((u - 0.78) / 0.195));
    const height = (u: number) => size(u) * 0.44;
    const heat = (u: number) => smooth((u * fx.duration - 0.19) / warmup);
    const power = (u: number) => (0.19 + 0.81 * smooth((u * fx.duration - 0.1) / (warmup * (1 - 0.68 * travel))))
      * (1 - smooth((u - 0.72) / 0.19)) * (still ? 1 : 0.97 + 0.03 * Math.sin(phase + u * 15));
    for (let i = 0; i < (pair ? 2 : 1); i++) {
      const side = i === 0 ? 1 : -1;
      const pos: [number, number] = [pair ? -side * 0.59 * span : 0, 0];
      const rot = pair ? -side * 1.23 : 0.37;
      const p = {
        side, bulk, pool, travel, angle,
        center: (u: number) => aim + (still ? 0 : 0.17 * (1 - heat(u)) + 0.022 * Math.sin(phase + 7*u)),
        front: (u: number) => 0.25 - 0.97 * (still ? 0.84 : heat(u)), power,
      };
      fx.shape(forearm, {
        name: 'arm', pos, rot, size: [size, height], dur: fx.duration,
        color: 'secondary', color2: fx.recoloured('arm') ? 'primary' : 'gold', color3: 'accent',
        p: { ...p, layer: 0 }, glow: 0,
      });
      fx.shape(forearm, {
        name: 'lamplight', pos, rot, size: [size, height], dur: fx.duration,
        color: fx.recoloured('lamplight') ? 'accent' : 'gold', color2: 'primary', color3: 'core',
        p: { ...p, layer: 1 }, glow: 0.22,
      });
      fx.shape(forearm, {
        name: 'reflection', pos, rot, size: [size, height], dur: fx.duration,
        color: fx.recoloured('reflection') ? 'primary' : 'gold', color2: 'core',
        p: { ...p, layer: 2 }, glow: 0.48,
      });
    }
    fx.sound('hit', { at: 0.12, pitch: 1.32, volume: 0.07 });
  },
});
