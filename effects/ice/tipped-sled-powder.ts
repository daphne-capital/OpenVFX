import { defineEffect, ease, keys } from '../../core/index.ts';
import { billow } from '../../shapes/matter.ts';

export default defineEffect({
  id: 'ice.tipped-sled-powder',
  title: 'Tipped sled snow cloud',
  category: 'ice',
  kind: 'vapour',
  objects: ['sled'],
  use: 'Place at the buried tail of a sled as it tips nose-up and throws powder to either side.',
  find: {
    en: ['snow billowing around tipped sled', 'sled crash in deep powder', 'overturned sleigh snow plume', 'toboggan wipeout'],
    zh: ['雪橇翻倒时扬起雪雾', '雪橇翻车', '雪橇扎进雪堆', '积雪飞溅'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.6,
  extent: 2.65,
  extentMax: 3.55,
  center: [0, 0.62],
  params: {
    tilt: { default: 0.77, min: 0.43, max: 1.18, about: 'Final angle of the raised runners in radians.' },
    length: { default: 1, min: 0.72, max: 1.22, about: 'Scale of the sled about its buried heel.' },
    radius: { default: 1.05, min: 0.68, max: 1.35, about: 'Radius of each rolling bank of loose powder.' },
    spread: { default: 1.25, min: 0.75, max: 1.65, about: 'Distance the snow rolls out from the impact.' },
    hang: { default: 1.12, min: 0.8, max: 1.35, about: 'Seconds the powder hangs before breaking up.' },
    count: { default: 56, min: 18, max: 98, about: 'Number of loose snowflakes in the two fans.' },
    speed: { default: 4.6, min: 3.2, max: 5.6, about: 'Launch speed of the fastest flying snow clumps.' },
  },
  variants: {
    deepDrift: { about: 'A high, slow bank swallows the tail in deep fresh snow.', params: { radius: 1.35, hang: 1.35, tilt: 1.12, count: 85 }, speed: 0.83 },
    hardPack: { about: 'A shallow skid on crust sends grains wide with little mist.', params: { radius: 0.69, spread: 1.6, speed: 5.6, tilt: 0.45, hang: 0.81 }, speed: 1.25 },
    moonlit: { about: 'A scarlet sled rises out of blue powder on a night run.', colors: ['#88ccff', '#4564ad', '#dbfaff'], parts: { sled: { colors: ['#ff9954', '#9b2244', '#ff483e'] } }, params: { length: 1.2, count: 30 } },
  },
  build(fx) {
    const { tilt, length, radius, spread, hang, count, speed } = fx.p as Record<'tilt' | 'length' | 'radius' | 'spread' | 'hang' | 'count' | 'speed', number>;
    const lean = fx.rand.range(-0.055, 0.055);
    const flat = fx.look.solid > 0;
    const heel = -0.52 * length;
    const cloud = (side: number, depth: number, delay: number) => {
      const front = depth < 1;
      const reach = spread * (front ? 0.48 : 1) * fx.rand.range(0.87, 1.05);
      const r = radius * depth * fx.rand.range(0.92, 1.08);
      fx.shape(billow, {
        name: front ? 'drift' : 'powder', at: delay, dur: hang * (front ? 0.84 : 1),
        pos: u => [heel * (1 - 0.85 * ease.outCubic(u)) + side * reach * ease.outCubic(u),
          (front ? -0.06 : 0.1) + r * (front ? 0.33 : 0.73) * ease.outCubic(u)],
        size: u => r * (0.22 + 0.9 * ease.outCubic(u)),
        color: front ? 'accent' : 'primary', color2: 'core', color3: front ? 'accent' : 'primary',
        p: { age: u => u, light: u => 1.3 - 0.8 * u },
        alpha: keys([0, 0], [0.09, 1], [0.53, 1], [1, 0]), glow: 0,
      });
    };
    cloud(-1, 1.12, 0);
    cloud(1, 1, 0.075);
    cloud(-0.13, 1.03, 0.13);

    // Pivot the whole frame at its buried end, including the return of each ski.
    const settle = keys([0, -0.45], [0.16, 0.1], [0.29, -0.035], [0.43, 0], [1, 0]);
    const frame = keys([0, 0.72], [0.075, 1], [0.72, 1], [0.85, 0.82], [1, 0]);
    const rail = (width: number, color: 'secondary' | 'primary' | 'core' | 'accent', curve: (s: number) => [number, number]) => {
      fx.ribbon({
        name: 'sled', dur: 1.43, color, glow: 0, width: u => width * length * frame(u), taper: () => 1,
        path: (s, u) => {
          const [x, y] = curve(s);
          const a = tilt + lean + settle(u);
          const k = length * frame(u);
          return [heel + k * (x * Math.cos(a) - y * Math.sin(a)), k * (x * Math.sin(a) + y * Math.cos(a))];
        },
      });
    };
    for (const offset of [0.2, 0]) {
      for (const x of [0.24, 1.18]) {
        rail(0.113, 'secondary', s => [x + 0.08 * s - offset * 0.55, offset + 0.51 * s]);
      }
      const runner = (s: number): [number, number] => {
        const a = Math.max(0, s - 0.7) * 9.7;
        return [Math.min(s, 0.7) * 2.32 + 0.215 * Math.sin(a) - offset * 0.45, offset + 0.215 * (1 - Math.cos(a))];
      };
      rail(0.153, 'secondary', runner);
      rail(0.074, 'core', runner);
    }
    for (const y of [0.79, 0.64, 0.49]) {
      rail(0.164, 'secondary', s => [1.59 * s - y * 0.45 + 0.19, y]);
      rail(0.114, y === 0.64 ? 'primary' : 'accent', s => [1.53 * s - y * 0.45 + 0.22, y + 0.01]);
    }
    cloud(-1, 0.69, 0.025);
    cloud(1, 0.79, 0.09);
    for (const side of [-1, 1]) {
      const dir = side < 0 ? 2.34 : 0.82;
      fx.sprites({
        name: 'clumps', sprite: 'puff', from: { shape: 'point', at: [heel, 0.04] },
        count: Math.round(count * fx.intensity * 0.21), emit: 0.14, life: [0.44, 0.92],
        dir, spread: 0.54, speed: [speed * 0.35, speed * 0.88], gravity: 4.3, drag: 1.8,
        size: [0.085, 0.19], sizeOver: keys([0, 0.34], [0.28, 1], [0.56, 0.9], [1, 0]),
        color: ['core', 'primary', 'secondary'], glow: 0,
      });
      fx.sprites({
        name: 'flakes', sprite: 'mote', from: { shape: 'point', at: [heel, 0.09] },
        count: Math.round(count * fx.intensity * 0.5), emit: 0.18, life: [0.57, 1.16],
        dir, spread: 0.63, speed: [speed * 0.55, speed], gravity: 5.4, drag: 1.3,
        size: flat ? [0.032, 0.069] : [0.068, 0.125], sizeOver: keys([0, 0.6], [0.25, 1], [0.68, 0.85], [1, 0]),
        color: ['core', 'core', 'primary'], glow: 0.26,
      });
    }
    fx.feel({ shake: 0.13 });
    fx.sound('hit', { volume: 0.62 });
  },
});
