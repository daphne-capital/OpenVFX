import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';

type LegParam = 'height' | 'bend' | 'width' | 'toe' | 'echo' | 'count' | 'travel';

export default defineEffect({
  id: 'light.amber-leg-flicker',
  title: 'Quick amber leg flicker',
  category: 'light',
  use: 'Place at the heel for a brief amber warning that flickers from a bent knee down the shin to the toe.',
  find: {
    en: ['quick amber leg flicker', 'knee to ankle flash', 'golden shin pulse', 'leg hit indicator', 'boot light sputter'],
    zh: ['腿部琥珀色快闪', '小腿金光闪烁', '腿部受击提示', '膝盖到脚踝闪光'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 0.5,
  center: [0, 0.84],
  extent: 1.08,
  extentMax: 1.34,
  kind: 'glow',
  objects: ['leg'],
  params: {
    height: { default: 1.65, min: 1.28, max: 1.92, about: 'Height from the heel to the top of the thigh.' },
    bend: { default: 0.26, min: 0.1, max: 0.46, about: 'How far the knee projects in front of the ankle.' },
    width: { default: 0.31, min: 0.23, max: 0.4, about: 'Thickness of the leg and its luminous outline.' },
    toe: { default: 0.43, min: 0.31, max: 0.59, about: 'Reach of the boot and the light along its sole.' },
    echo: { default: 0.74, min: 0.32, max: 1, about: 'Strength of the second flicker after the first dip.' },
    count: { default: 7, min: 3, max: 13, about: 'Number of stray sparks shaken off the shin.' },
    travel: { default: 0.19, min: 0.13, max: 0.25, about: 'Seconds for the bright cuff to slide from the knee to the ankle.' },
  },
  variants: {
    overload: { about: 'A broad orange double pulse with a strong return and extra sparks for a hard hit.', colors: ['#ff851b', '#ae330c', '#ffce44'], params: { width: 0.39, echo: 1, count: 13 }, speed: 0.86 },
    frost: { about: 'A cool blue wash moves slowly down a straighter leg for a slowing hit.', colors: ['#47cbff', '#295bba', '#8affff'], params: { travel: 0.25, bend: 0.12, count: 4 }, speed: 0.73 },
    warning: { about: 'A narrow sparkless warning blinks quickly over the game’s own leg.', objects: false, parts: { sparks: { off: true } }, params: { width: 0.24, echo: 0.42 }, speed: 1.28 },
  },
  build: makeBuilder(false),
  reduced: makeBuilder(true),
});

function makeBuilder(calm: boolean) {
  return (fx: Fx<LegParam>) => {
    const { height, bend, width, toe, echo, count, travel } = fx.p as Record<LegParam, number>;
    const weight = Math.sqrt(fx.intensity);
    const ankle = height * 0.105;
    const knee = height * 0.57;
    const pulse = calm ? keys([0, 0.45], [0.28, 0.84], [0.55, 0.74], [0.89, 0])
      : keys([0, 0.28], [0.1, 1], [0.24, 0.22], [0.41, echo], [0.55, 0.53 * echo], [0.85, 0]);
    const support = keys([0, 0.28], [0.1, 1], [0.46, 0.96], [0.68, 0.46], [0.8, 0]);
    const edgeColor = fx.recoloured('rim') ? 'primary' : 'gold';
    // The three strokes share joints; each has its own profile from muscle to tendon.
    const bones = [
      [-0.18, height, bend, knee, 1.28, 0.84, 0.12],
      [bend, knee, 0, ankle, 0.86, 0.54, 0.27],
      [-width * 0.23, ankle * 0.65, toe, ankle * 0.45, 0.68, 0.39, 0.07],
    ] as const;
    for (const [x, y, endX, endY, start, finish, swell] of bones) {
      const profile = (s: number) => (start + (finish - start) * s + swell * Math.sin(Math.PI * s))
        * (y === height ? 0.48 + 0.52 * ease.outCubic(Math.min(1, 4 * s)) : 1);
      fx.ribbon({ name: 'leg', dur: 0.45, color: fx.recoloured('leg') ? ['secondary', 'secondary', 'accent', 'accent'] : ['gold', 'gold', 'core'], glow: 0, segments: 12,
        path: s => [x + (endX - x) * s, y + (endY - y) * s], taper: profile,
        width: u => width * support(u), alpha: fx.look.solid > 0 ? 1 : 0.36 });
      for (const side of [-1, 1]) {
        const length = Math.hypot(endX - x, endY - y);
        fx.ribbon({ name: 'rim', dur: 0.45, segments: 14, color: edgeColor, glow: 0.72,
          path: (s, u) => {
            const d = side * width * profile(s) * 0.46 * support(u) / length;
            return [x + (endX - x) * s + (y - endY) * d, y + (endY - y) * s + (endX - x) * d];
          },
          taper: s => 0.42 + 0.58 * Math.sin(Math.PI * s),
          width: u => width * (side > 0 ? 0.39 : 0.22) * pulse(u) * weight });
      }
    }
    // The cap bridges both cut ends of the bent leg and catches the first flash.
    fx.ribbon({ name: 'rim', dur: 0.45, segments: 18, color: [edgeColor, 'core', edgeColor], glow: 0.54,
      path: (s, u) => {
        const a = (s - 0.5) * 2.9;
        const r = width * 0.39 * support(u);
        return [bend + Math.cos(a) * r, knee + Math.sin(a) * r];
      }, taper: s => 0.38 + 0.62 * Math.sin(Math.PI * s), width: u => width * 0.42 * pulse(u) * weight });
    // A bowed band wraps the shin, with a hot lip just behind the moving front.
    for (const lip of [false, true]) {
      fx.ribbon({ name: 'cuff', at: 0.03, dur: travel + 0.11, segments: 16,
        path: (s, u) => {
          const t = calm ? 0.36 : ease.outCubic(Math.min(1, u * (travel + 0.11) / travel));
          const across = (s - 0.5) * width * (1.65 - 0.55 * t);
          return [bend * (1 - t) + across, knee - (knee - ankle) * t - 0.085 * Math.sin(Math.PI * s) + across * 0.24 + (lip ? 0.045 : 0)];
        },
        color: lip ? 'core' : 'accent', glow: lip ? 0.38 : 0.58,
        taper: s => 0.3 + 0.7 * Math.sin(Math.PI * s),
        width: u => width * (lip ? 0.18 : 0.55) * Math.sin(Math.PI * u) * weight });
    }
    fx.sprites({ name: 'sparks', at: 0.055, emit: 0.115, sprite: 'spark', count: count * fx.intensity,
      from: { shape: 'point', at: [bend * 0.74, knee * 0.74 + ankle * 0.26] },
      life: [0.13, 0.26], speed: calm ? [0.25, 0.6] : [1.35, 3.25], gravity: 3.6, drag: 3.2,
      size: [0.035, 0.065], aspect: [1.4, 2.8], sizeOver: u => 1 - u * u,
      color: fx.recoloured('sparks') ? ['core', 'accent', 'primary'] : ['core', 'gold'], glow: 0.78 });
    fx.sound('hit', { volume: 0.28, pitch: 1.6 });
  };
}
