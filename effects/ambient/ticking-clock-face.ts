import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { clockCase, clockHands, clockLight, clockPrint } from '../../shapes/ambient-ticking-clock-face.ts';

type Params = 'radius' | 'rim' | 'divisions' | 'reach' | 'weight' | 'shadow' | 'brightness' | 'decay' | 'steps';

const period = 12;

function dial(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const count = Math.round(p.steps);
  const offset = Math.floor(fx.rand.next() * count);
  const hour = -0.78 - fx.rand.next() * 0.68;
  const size = p.radius * Math.sqrt(fx.intensity);
  const lip = 0.945 - p.rim;
  const close = { size: keys([0, 1], [0.13, 1.03], [0.64, 0], [1, 0]) };
  const face = { size, close, glow: 0 };
  const phase = (u: number) => (u * count) % 1;
  // The needle travels just before the catch, then rebounds as the light comes on.
  const angle = (u: number) => {
    const t = phase(u);
    if (calm) return offset * TAU / count + 0.035 * Math.sin(TAU * t);
    const turn = Math.max(0, (t - 0.9) * 10);
    const bounce = 0.052 * Math.max(0, 1 - t * 8);
    return (offset + Math.floor(u * count) + turn * turn + bounce) * TAU / count;
  };
  const pulse = (u: number) => {
    const t = phase(u);
    const tail = Math.max(0, 1 - t / p.decay);
    const catchLight = Math.max(0, (t - 0.94) / 0.06);
    return p.brightness * (calm ? 0.24 + tail * 0.19 : Math.max(tail * tail, catchLight));
  };
  fx.shape(clockCase, { ...face, name: 'bezel', color: 'secondary', color2: 'accent', color3: 'core', p: { lip } });
  fx.shape(clockLight, { ...face, name: 'backlight', color: 'secondary', color2: 'primary', color3: 'core', p: { lip, pulse } });
  fx.shape(clockPrint, { ...face, name: 'markers', color: 'secondary', color2: 'accent', color3: 'core',
    p: { lip, divisions: 12 * Math.round(p.divisions) } });
  const hands = { lip, hour, angle, reach: p.reach, weight: p.weight };
  fx.shape(clockHands, { ...face, name: 'shadow', color: 'secondary', color2: 'dark', p: { ...hands, shade: p.shadow } });
  fx.shape(clockHands, { ...face, name: 'hands', color: 'secondary', color2: 'accent', color3: 'core', p: hands });
  for (let i = 0; i < count; i++) {
    fx.sound('pop', { at: period * i / count, pitch: i % 2 ? 1.55 : 1.85, volume: 0.15 });
  }
}

export default defineEffect({
  id: 'ambient.ticking-clock-face',
  title: 'Ticking clock face',
  category: 'ambient',
  use: 'Place at the centre of a wall clock to light the dial on each tick and let it dim between beats.',
  find: {
    en: ['dimming clock face between ticks', 'ticking clock face', 'pulsing analog dial', 'clock backlight fade', 'second hand tick'],
    zh: ['钟面随滴答渐暗', '挂钟秒针跳动', '时钟背光闪烁', '指针钟表盘'],
  },
  events: ['objective', 'ui.target'],
  timing: 'loop', duration: period, release: 0.45,
  extent: 1.6, extentMax: 2.1,
  kind: 'glow', objects: ['bezel', 'markers', 'hands', 'shadow'],
  params: {
    radius: { default: 1.5, min: 1.1, max: 2, about: 'Half-size of the clock including its metal rim.' },
    rim: { default: 0.15, min: 0.09, max: 0.23, about: 'Width of the bezel as a fraction of the clock radius.' },
    divisions: { default: 5, min: 2, max: 6, about: 'Number of minute divisions between consecutive hour marks.' },
    reach: { default: 0.86, min: 0.61, max: 0.92, about: 'Length of the ticking needle relative to the dial radius.' },
    weight: { default: 1, min: 0.73, max: 1.45, about: 'Thickness of the lance hands, counterweight and central stud.' },
    shadow: { default: 0.04, min: 0.018, max: 0.105, about: 'Distance the hands cast their shadow across the dial.' },
    brightness: { default: 0.95, min: 0.15, max: 1.28, about: 'Strength of the backlight at the instant the needle lands.' },
    decay: { default: 0.91, min: 0.3, max: 1, about: 'Share of each beat spent dimming the clock face.' },
    steps: { default: 12, min: 8, max: 24, about: 'Number of audible ticks in one turn of the needle.' },
  },
  variants: {
    wallFlash: { about: 'A broad brass wall clock flashes briefly and brightly on every tick.',
      colors: ['#ffbc59', '#76361f', '#da3921', '#fff5cd'], params: { rim: 0.21, brightness: 1.28, decay: 0.38, divisions: 3 } },
    handShadow: { about: 'High hands cast a long ticking shadow across a pale blue enamel dial.',
      colors: ['#8ad5e1', '#315779', '#ec5838', '#fff6e3'], params: { shadow: 0.1, weight: 1.35, reach: 0.9, brightness: 0.52 } },
    faintFlash: { about: 'A thin night clock gives a faint violet glimmer as its needle steps.',
      colors: ['#9889da', '#33255e', '#ffacd4', '#eeeaff'], params: { brightness: 0.24, decay: 0.58, weight: 0.8, rim: 0.095, steps: 16 } },
  },
  build(fx) { dial(fx, false); },
  reduced(fx) { dial(fx, true); },
});
