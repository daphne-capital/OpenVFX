import { defineEffect } from '../../core/index.ts';
import { corridorBay } from '../../shapes/corridor-blackout.ts';

export default defineEffect({
  id: 'light.corridor-blackout',
  title: 'Corridor lights out',
  category: 'light',
  use: 'Centre on the far end of a hallway when a power failure knocks out its ceiling lights one by one.',
  find: {
    en: ['corridor lights shutting off sequentially', 'hallway blackout', 'ceiling lights going out one by one', 'power failure creeping closer'],
    zh: ['走廊灯依次熄灭', '过道停电', '顶灯一盏盏灭掉', '黑暗逼近'],
  },
  events: ['game.over'],
  timing: 'once',
  duration: 2.4,
  extent: 3.2,
  kind: 'lamprow',
  objects: ['passage', 'sockets'],
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of bays with independently switched lights.' },
    depth: { default: 1.55, min: 1.1, max: 1.95, about: 'Perspective depth from the entrance to the last bay.' },
    width: { default: 0.49, min: 0.29, max: 0.72, about: 'Width of each ceiling strip relative to the corridor.' },
    thickness: { default: 0.19, min: 0.11, max: 0.28, about: 'Depth of each luminous panel along the ceiling.' },
    spread: { default: 0.76, min: 0.48, max: 0.95, about: 'Width of the reflected light on the floor.' },
    sweep: { default: 1.44, min: 0.86, max: 1.58, about: 'Seconds between the first switch and the last.' },
    reverse: { default: 0, min: 0, max: 1, about: 'Start at the far end below halfway or at the entrance above it.' },
  },
  variants: {
    lightsTurningOff: {
      about: 'Cool white corridor lights turn off in sequence from the nearest doorway to the far end.',
      colors: ['#8fd5ff', '#334d89', '#6bdbff', '#f4fcff'],
      params: { reverse: 1, count: 6, width: 0.65, depth: 1.3 },
    },
    emergency: {
      about: 'Three broad amber panels cut out in quick succession during an emergency shutdown.',
      colors: ['#ff9938', '#942643', '#ff6433', '#fff5af'],
      params: { count: 3, sweep: 0.92, thickness: 0.27, width: 0.68 }, speed: 1.28,
    },
    serviceTunnel: {
      about: 'Narrow utility lights die slowly down a long tunnel with a dry floor.',
      params: { count: 7, depth: 1.86, width: 0.32, thickness: 0.14 },
      parts: { reflections: { off: true } }, speed: 0.76,
    },
  },
  build(fx) {
    const { depth, width, thickness, spread, sweep } = fx.p;
    const count = Math.round(fx.p.count);
    const reverse = Math.round(fx.p.reverse);
    const interval = sweep / (count - 1);
    const start = 0.24;
    const size = 3.2 * Math.sqrt(fx.intensity);
    const offset = 0.16;
    const common = {
      dur: 2.4,
      size: (u: number) => size * Math.pow(Math.max(0, Math.min(1, (0.95 - u) / 0.14)), 1.6),
      p: {
        count, depth, width, thickness, spread, reverse, offset,
        phase: (u: number) => (u * 2.4 - start) / interval,
      },
    };
    const bay = (layer: number, decay: number) => ({
      ...common, p: { ...common.p, layer, decay: decay * Math.min(1, 0.28 / interval) },
    });
    fx.shape(corridorBay, { ...bay(0, 0.6), name: 'passage', color: 'secondary', color2: 'primary', color3: 'accent', glow: 0 });
    fx.shape(corridorBay, { ...bay(1, 0.3), name: 'sockets', color: 'secondary', color2: 'accent', glow: 0 });
    fx.shape(corridorBay, { ...bay(4, 0.52), name: 'wallWash', color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.26 });
    fx.shape(corridorBay, { ...bay(3, 0.68), name: 'reflections', color: 'accent', color2: 'primary', glow: 0.34 });
    fx.shape(corridorBay, { ...bay(2, 0.28), name: 'lamps', color: 'primary', color2: 'core', glow: 0.72 });
    for (let i = 0; i < count; i++) {
      const near = (reverse ? count - 1 - i : i) / (count - 1);
      fx.sound('click' as Parameters<typeof fx.sound>[0], { at: start + interval * i, volume: 0.25 + 0.5 * near, pitch: 1.18 - 0.45 * near });
    }
  },
});
