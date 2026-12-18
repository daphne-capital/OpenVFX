import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { cargoHatch, flyingCrate } from '../../shapes/trapdoor-crates.ts';

export default defineEffect({
  id: 'spawn.trapdoor-crates',
  title: 'Crates flying out of a trapdoor',
  category: 'spawn',
  use: 'Place at floor level when a hidden cargo lift kicks a fan of supply crates through its double doors.',
  find: {
    en: ['floor trapdoor flying crates', 'boxes bursting from a floor hatch', 'cargo launcher', 'supply crates popping out', 'spring loaded trap door'],
    zh: ['地板活门飞出木箱', '地板暗门弹出箱子', '货箱喷出', '地下升降机抛出补给箱'],
  },
  events: ['spawn'],
  timing: 'once',
  duration: 1.48,
  extent: 2.48,
  extentMax: 2.82,
  center: [0, 0.32],
  kind: 'debris',
  objects: ['hatch'],
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of crates ejected in sequence.' },
    size: { default: 0.36, min: 0.24, max: 0.4, about: 'Half width of a cargo box.' },
    spread: { default: 1.42, min: 1.04, max: 1.76, about: 'Distance the outside crates travel sideways.' },
    height: { default: 1.76, min: 1.32, max: 2.03, about: 'Height of the central launch path.' },
    tumble: { default: 2.5, min: 0.65, max: 5.2, about: 'How far each crate rolls in radians.' },
    flight: { default: 0.84, min: 0.65, max: 0.96, about: 'Seconds from ejection to the last glimpse of a box.' },
    hatchSize: { default: 1, min: 0.8, max: 1.18, about: 'Scale of the opening and both folding doors.' },
    splinters: { default: 18, min: 6, max: 32, about: 'Loose fragments thrown up behind the cargo.' },
  },
  variants: {
    freight: { about: 'Two heavy timber cases rise slowly on a broad lift.', colors: ['#edab52', '#804525', '#ffe59a'], speed: 0.82, params: { count: 2, size: 0.4, hatchSize: 1.18, tumble: 0.82, flight: 0.96 } },
    scatter: { about: 'A fast volley of little parcels scatters across a wide area.', speed: 1.18, params: { count: 5, spread: 1.76, size: 0.24, splinters: 30, tumble: 4.8 } },
    coldStorage: { about: 'Frosted cases shoot high from a narrow blue hatch.', colors: ['#7de7ff', '#30569f', '#dffff7'], params: { height: 2.02, spread: 1.06, hatchSize: 0.85, splinters: 9 } },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const { count, size, spread, height, tumble, flight, hatchSize, splinters } = fx.p;
    const n = Math.round(count);
    const close = 0.38 + flight * 0.66;
    const doorTime = close + 0.4;
    fx.shape(cargoHatch, {
      name: 'hatch', dur: doorTime, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      size: u => 1.76 * k * hatchSize * Math.min(1, 0.45 + 8 * u, ((1 - u) * 4.8) ** 1.35),
      p: { open: keys([0, 0], [0.08, 0], [0.22, 1], [0.28, 0.92], [close / doorTime, 0.92], [0.85, 0], [1, 0]) },
    });
    fx.sprites({
      name: 'splinters', at: 0.2, sprite: 'shard', count: splinters * fx.intensity, emit: 0.16,
      dir: Math.PI / 2, spread: 1.08, speed: [2.3 * k, 5.3 * k], gravity: 10 * k, drag: 1.5,
      life: [0.32, 0.72], size: [0.045, 0.084], aspect: [1.3, 2.4], sizeOver: fall(0.34),
      color: ['accent', 'primary', 'secondary'], glow: 0.2,
    });
    for (let i = 0; i < n; i++) {
      const lane = (i % 2 ? 1 : -1) * (1 - 2 * Math.floor(i / 2) / (n - 1));
      const side = i % 2 ? 1 : -1;
      const at = 0.23 + i * 0.19 / (n - 1);
      const reach = height * (1 - 0.42 * Math.abs(lane));
      const roll = side * tumble * (0.8 + 0.2 * Math.abs(lane));
      const x = (u: number) => lane * spread * (0.14 + 0.86 * ease.outCubic(u));
      const y = (u: number) => reach * ease.outCubic(u) + 0.1;
      fx.ribbon({
        name: 'jets', at, dur: flight * 0.62, color: ['secondary', 'accent', 'core'], glow: 0.36,
        path: (s, u) => {
          const t = 0.62 * u * (s + (1 - s) * u ** 3);
          return [x(t) * k, y(t) * k];
        },
        width: u => size * k * 0.66 * (1 - u * u), taper: s => 0.16 + 0.84 * s,
      });
      const frame = Math.max(Math.abs(lane) * spread, reach + 0.1) + size * 1.7;
      fx.shape(flyingCrate, {
        name: 'crates', at, dur: flight, size: frame * k, glow: 0,
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: {
          frame, x, y, turn: u => roll * (0.08 + 0.92 * u),
          radius: u => size * Math.min(1, 0.38 + u * 5, (1 - u) * 4.1),
        },
      });
    }
    fx.feel({ shake: 0.14 });
    fx.sound('hit', { at: 0.16, pitch: 0.76 });
    fx.sound('whoosh', { at: 0.23 });
    fx.sound('hit', { at: doorTime * 0.85, pitch: 1.25 });
  },
  reduced(fx) {
    const { size, height, spread, flight, hatchSize } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const doorTime = 0.78 + flight * 0.66;
    fx.shape(cargoHatch, {
      name: 'hatch', dur: doorTime, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      size: u => 1.76 * k * hatchSize * Math.min(1, u * 5, (1 - u) * 5),
      p: { open: keys([0, 0.68], [0.26, 0.9], [0.72, 0.9], [1, 0.68]) },
    });
    const frame = Math.max(spread * 0.43, height * 0.7) + size * 1.7;
    for (const side of [-1, 1]) {
      fx.shape(flyingCrate, {
        name: 'crates', at: 0.23, dur: flight, size: frame * k, glow: 0,
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: { frame, x: side * spread * 0.43, y: u => height * (0.54 + 0.16 * ease.out(u)), turn: side * 0.18,
          radius: u => size * Math.min(1, u * 4, (1 - u) * 4) },
      });
    }
    fx.sound('hit', { at: 0.16, pitch: 0.76 });
    fx.sound('whoosh', { at: 0.23 });
    fx.sound('hit', { at: doorTime * 0.85, pitch: 1.25 });
  },
});
