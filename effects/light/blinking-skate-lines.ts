import { defineEffect, ease, keys } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'light.blinking-skate-lines',
  title: 'Blinking white skate lines',
  category: 'light',
  use: 'Place at the midpoint of an ice skating glide, facing along the run, to leave two blinking blade cuts behind the skater.',
  find: {
    en: ['blinking white skate lines', 'ice skate tracks', 'flashing blade grooves', 'skating trail', 'twin ice scratches', 'rink skid marks'],
    zh: ['闪烁的白色冰刀线', '滑冰轨迹', '冰刀划痕', '冰面滑痕'],
  },
  events: ['dash'],
  timing: 'once', duration: 1.32, extent: 2.18, extentMax: 3.05,
  kind: 'trace', objects: [],
  params: {
    length: { default: 3.65, min: 2.1, max: 5, about: 'Length of the glide in units.' },
    stance: { default: 0.64, min: 0.42, max: 1.05, about: 'Separation of the two skates.' },
    carve: { default: 0.56, min: 0.12, max: 0.94, about: 'Depth of the turn on the ice.' },
    width: { default: 0.115, min: 0.078, max: 0.165, about: 'Width of the cut under each blade.' },
    glide: { default: 0.43, min: 0.26, max: 0.65, about: 'Seconds the blades take to finish the turn.' },
    blink: { default: 2.1, min: 1.2, max: 2.7, about: 'Highlight pulses per second.' },
    chips: { default: 5, min: 2, max: 10, about: 'Ice flakes kicked out at each push.' },
    glint: { default: 0.24, min: 0.14, max: 0.36, about: 'Radius of each sharp reflection on the ice.' },
  },
  variants: {
    sprint: { about: 'Long narrow tracks with a fast, almost straight stride.', params: { length: 4.85, stance: 0.45, carve: 0.16, glide: 0.28, width: 0.088 } },
    deepTurn: { about: 'A wide blue turn throws extra chips from the outside edge.', colors: ['#89e2ff', '#2264bc', '#c1fbff', '#ffffff'], params: { carve: 0.91, stance: 0.97, width: 0.15, chips: 9, glide: 0.61 } },
    silver: { about: 'Short white cuts blink slowly without loose ice for a clean rink.', colors: ['#ffffff'], parts: { shavings: { off: true } }, params: { length: 2.5, blink: 1.25, glint: 0.32 } },
  },
  build(fx) {
    const { length, stance, carve, width, glide, blink, chips, glint } = fx.p as Record<'length' | 'stance' | 'carve' | 'width' | 'glide' | 'blink' | 'chips' | 'glint', number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const skew = (fx.rand.next() - 0.5) * 0.26;
    const bend = carve * (0.92 + 0.16 * fx.rand.next());
    const settle = keys([0, 0], [0.075, 1], [0.7, 1], [0.93, 0], [1, 0]);
    for (const side of [-1, 1]) {
      const lag = side > 0 ? glide * 0.14 : 0;
      const dur = fx.duration - 0.13 - lag;
      const blade = (s: number): [number, number] => {
        const t = 2 * (0.94 * s + (side < 0 ? 0.06 : 0)) - 1;
        const edge = side * stance * (0.5 + 0.12 * Math.cos(2 * Math.PI * s));
        return [length * 0.5 * t, edge + bend * (1.36 * t * t - 0.57 + (0.46 + skew) * t)];
      };
      const head = (u: number) => calm ? 1 : Math.min(1, u * dur / glide);
      const tail = (u: number) => calm ? 0 : ease.outCubic(Math.max(0, (u - 0.74) / 0.26));
      const pulse = (u: number) => 0.5 - 0.5 * Math.cos(2 * Math.PI * blink * (u * dur + 0.055));
      const shine = (u: number) => calm ? 0.74 : pulse(u) ** 2;
      const visibility = (u: number) => calm ? 1 : 0.18 + 0.82 * Math.min(1, 4 * pulse(u));
      const cut = {
        at: lag, dur, path: blade, head, tail, space: 'ground' as const, segments: 36, alpha: visibility,
        taper: (s: number) => 0.22 + 0.78 * Math.sin(Math.PI * s) ** 0.42,
      };
      fx.ribbon({ ...cut, name: 'grooves', color: ['secondary', 'primary', 'secondary'],
        width: u => k * width * settle(u) * (1.04 + 0.66 * shine(u)), glow: 0.16 });
      fx.ribbon({ ...cut, name: 'edges', color: 'core',
        width: u => k * width * settle(u) * (0.19 + 1.12 * shine(u)), glow: 0.82 });
      if (!calm) {
        fx.shape(burst, { name: 'reflections', at: lag, dur: glide, space: 'ground', pos: blade,
          color: 'core', size: u => k * glint * Math.sin(Math.PI * u) ** 0.55 * Math.min(1, u * 6), rot: u => side * u * 0.7,
          p: { spikes: 4, sharp: 2.3, inner: 0.19, jitter: 0 }, glow: 0.88 });
      }
      for (let i = 0; i < 3; i++) {
        const s = 0.14 + 0.31 * i + 0.1 * fx.rand.next();
        const at = lag + glide * s;
        const pos = blade(s);
        const radius = k * glint * (0.63 + 0.42 * fx.rand.next());
        fx.shape(burst, { name: 'reflections', at: at + 0.16, dur: 0.38, space: 'ground', pos,
          color: 'core', size: u => radius * Math.sin(Math.PI * u) ** 2 * (calm ? 0.56 : 1),
          p: { spikes: 4, sharp: 2.5, inner: 0.15, jitter: 0 }, glow: 0.8 });
        fx.sprites({ name: 'shavings', space: 'ground', sprite: 'shard', at, count: chips * fx.intensity, from: { shape: 'point', at: pos },
          dir: side * 2.22, spread: 1.1, speed: calm ? 0.35 : [1.25, 3.25], drag: 3.6, gravity: 2.2,
          life: [0.2, 0.44], size: [0.035, 0.069], aspect: [1.25, 2.2], sizeOver: u => 1 - u * u,
          color: ['core', 'primary', 'secondary'], glow: 0.45 });
      }
    }
    fx.sound('sparkle', { at: glide * 0.28, pitch: 1.3, volume: 0.26 });
  },
});
