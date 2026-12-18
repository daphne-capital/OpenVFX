import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { healthCell, healthEmblem, pipPointers } from '../../shapes/last-health-pip.ts';

type Control = 'count' | 'span' | 'height' | 'rim' | 'swell' | 'decay' | 'heartSize' | 'reach';

function beat(u: number, decay: number): number {
  const t = (u + 0.94) % 1;
  return t < 0.1 ? ease.inOut(t / 0.1) : (1 - Math.min(1, (t - 0.1) / decay)) ** 2;
}

function meter(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { count, span, height, rim, swell, decay, heartSize, reach } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const cells = Math.round(count);
    const step = k * span / cells;
    const x = k * (0.58 - span / 2) + step / 2;
    const h = height * k;
    const strength = fx.rand.range(0.92, 1.06);
    const pulse = (u: number) => calm ? 0.28 + 0.1 * Math.sin(2 * Math.PI * u) : beat(u, decay) * strength;
    const close = { size: (u: number) => (1 - Math.min(1, u / 0.77)) ** 2 };

    for (let i = 1; i < cells; i++) {
      fx.shape(healthCell, {
        name: 'sockets', pos: [x + i * step, 0], size: [step * 0.5, h],
        color: 'secondary', color2: 'accent', p: { hollow: 1, rim }, close,
      });
    }
    fx.shape(healthEmblem, {
      name: 'heart', pos: [k * (0.02 - span / 2), 0],
      size: u => k * heartSize * (1 + 0.09 * pulse((u + 0.045) % 1)),
      color: 'bad', color2: 'secondary', color3: 'core', close,
    });
    fx.shape(healthCell, {
      name: 'lastPip', pos: [x, 0],
      size: [u => step * (0.49 + 0.075 * pulse(u)), u => h * (1 + swell * pulse(u))],
      color: 'bad', color2: 'primary', color3: 'core', p: { pulse }, close,
    });
    const pointerHeight = 2.6 + 1.65 * swell;
    fx.shape(pipPointers, {
      name: 'pointers', pos: [x, 0], size: [step * 0.56, h * pointerHeight],
      color: 'primary', color2: 'accent',
      p: { reach: u => (1.2 + reach + swell * pulse(u)) / pointerHeight }, close,
    });
    fx.sound('hit', { at: 0.15, pitch: 0.62, volume: 0.32 });
    fx.sound('hit', { at: 0.32, pitch: 0.48, volume: 0.16 });
  };
}

export default defineEffect({
  id: 'ui.last-health-pip', title: 'Last health pip pulse', category: 'ui',
  use: 'Center on the health HUD when only one segment remains and stop when health recovers.',
  find: {
    en: ['final health bar pip pulsing', 'one HP left', 'last health segment heartbeat', 'critical health meter', 'low health HUD warning'],
    zh: ['血条最后一格跳动', '仅剩一格血', '残血心跳提示', '低生命值警告', '最后一点血'],
  },
  events: ['player.lowhealth'], timing: 'loop', duration: 1, attack: 0.09, release: 0.38,
  extent: 2.45, extentMax: 2.95, kind: 'glow', objects: ['sockets', 'heart'],
  params: {
    count: { default: 6, min: 3, max: 8, about: 'Total slots, including the last live pip.' },
    span: { default: 3.5, min: 2.6, max: 4.45, about: 'Full width of the segmented gauge beside the heart.' },
    height: { default: 0.34, min: 0.24, max: 0.46, about: 'Half-height of a resting cell.' },
    rim: { default: 0.29, min: 0.19, max: 0.4, about: 'Thickness of the empty socket borders.' },
    swell: { default: 0.61, min: 0.28, max: 0.95, about: 'Extra height of the last pip on each beat.' },
    decay: { default: 0.61, min: 0.32, max: 0.87, about: 'Seconds for the pip to settle from its peak.' },
    heartSize: { default: 0.53, min: 0.36, max: 0.59, about: 'Size of the heart beside the meter.' },
    reach: { default: 0.24, min: 0.08, max: 0.47, about: 'Spacing of the two pointers from the live cell.' },
  },
  variants: {
    lastChance: { about: 'Three chunky lives with a large, urgent crimson beat.', colors: ['#ff254d', '#83284e', '#ffa666'], params: { count: 3, height: 0.45, swell: 0.91 }, speed: 1.35 },
    compact: { about: 'A narrow four-slot gauge without pointers for a small HUD.', params: { span: 2.65, count: 4, heartSize: 0.4 }, parts: { pointers: { off: true } }, scale: 0.8 },
    reserve: { about: 'A long blue reserve meter with eight slim sockets and a lazy pulse.', colors: ['#32dfff', '#3653ba', '#69ffcb'], params: { count: 8, span: 4.35, height: 0.26, decay: 0.82 }, speed: 0.75 },
  },
  build: meter(false), reduced: meter(true),
});
