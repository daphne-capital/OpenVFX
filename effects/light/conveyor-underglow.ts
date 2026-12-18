import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { conveyor } from '../../shapes/conveyor-underglow.ts';

function belt(calm: boolean) {
  return function build(fx: Fx) {
    const { span, thickness, banks, speed, flicker, depth } = fx.p as Record<'span' | 'thickness' | 'banks' | 'speed' | 'flicker' | 'depth', number>;
    const size = span * Math.sqrt(fx.intensity);
    const phase = fx.rand.next();
    const p = {
      phase, thickness, banks: Math.round(banks), drop: depth,
      // A pair of links advances each drum half a turn, back to the same spoke.
      travel: calm ? 0 : 2 * Math.round(speed),
      flicker: calm ? flicker * 0.12 : flicker,
      flat: fx.look.solid > 0 ? 1 : 0,
    };
    const close = { size: keys([0, 1], [0.22, 0.97], [0.76, 0]) };
    fx.shape(conveyor, {
      name: 'spill', size, color: 'primary', color2: 'secondary', glow: 0.65,
      p: { ...p, layer: 1 }, close: { ...close, p: { power: keys([0, 1], [0.44, 0]) } },
    });
    fx.shape(conveyor, {
      name: 'belt', size, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
      p: { ...p, layer: 0 }, close,
    });
    fx.shape(conveyor, {
      name: 'lamps', size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.54,
      p: { ...p, layer: 2 }, close,
    });
    fx.sound('charge', { loop: true, pitch: 0.62, volume: 0.18 });
  };
}

export default defineEffect({
  id: 'light.conveyor-underglow',
  title: 'Flickering conveyor underglow',
  category: 'light',
  use: 'Place at the underside of a running conveyor to cast uneven pools of light below its moving treads.',
  find: {
    en: ['flickering underglow on moving conveyor', 'conveyor belt lights', 'failing strip lamps', 'factory roller belt', 'industrial platform underlighting'],
    zh: ['传送带底部闪烁灯光', '输送带底光', '流水线灯带', '滚筒传送带', '工业平台照明'],
  },
  events: ['slide'],
  timing: 'loop', duration: 3, release: 0.42,
  extent: 2.5, extentMax: 3.4,
  kind: 'glow', objects: ['belt'],
  params: {
    span: { default: 2.5, min: 1.65, max: 3.4, about: 'Half-size of the conveyor and its light field in world units.' },
    thickness: { default: 0.13, min: 0.095, max: 0.165, about: 'Radius of the drive assembly as a fraction of the half-size.' },
    banks: { default: 5, min: 3, max: 8, about: 'Number of independently flickering lamp banks along the underside.' },
    speed: { default: 3, min: 1, max: 6, about: 'Pairs of tread links passing a roller every three seconds.' },
    flicker: { default: 0.82, min: 0.16, max: 0.98, about: 'How far each failing lamp dips below full brightness.' },
    depth: { default: 0.52, min: 0.26, max: 0.81, about: 'Reach of the light below the belt as a fraction of its half-size.' },
  },
  variants: {
    freight: { about: 'Thick, slow rollers with three amber work lights for a heavy freight line.', colors: ['#ffac35', '#a54329', '#ffda79'], params: { speed: 1, banks: 3, thickness: 0.165, depth: 0.73 } },
    sorter: { about: 'A compact, fast parcel sorter with a tight row of cool lamps.', colors: ['#5ef8dc', '#295192', '#95c4ff'], params: { span: 1.85, banks: 8, speed: 6, depth: 0.3, flicker: 0.33 } },
    brownout: { about: 'Deep violet pools cut out in sequence beneath a failing production line.', colors: ['#e769fa', '#5c39bb', '#fa9cdb'], params: { depth: 0.8, banks: 4, flicker: 0.98, speed: 2 } },
  },
  build: belt(false),
  reduced: belt(true),
});
