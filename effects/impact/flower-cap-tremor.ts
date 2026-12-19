import { defineEffect, ease } from '../../core/index.ts';
import { rootRipple, tremorFlower } from '../../shapes/flower-cap-tremor.ts';

const duration = 1.75;
const smooth = (x: number) => ease.smooth(Math.max(0, Math.min(1, x)));
const open = (u: number) => smooth(u / 0.105) * smooth((0.945 - u) / 0.205);

export default defineEffect({
  id: 'impact.flower-cap-tremor',
  title: 'Flower cap tremor',
  category: 'impact',
  use: 'Place at the roots of a flower patch when a heavy footfall or underground shock shakes pollen from the blooms.',
  find: {
    en: ['deep tremor shaking flower caps', 'earthquake rattling flower heads', 'blossoms shudder and shed pollen', 'heavy footstep shaking wildflowers'],
    zh: ['地底震动摇晃花冠', '地震时花朵颤动', '花头抖落花粉', '沉重脚步震动野花'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, center: [0, 1.02], extent: 3.1, extentMax: 3.45,
  kind: 'jolt', objects: ['stems', 'leaves', 'caps'],
  params: {
    spacing: { default: 1.26, min: 1.08, max: 1.6, about: 'Distance between the resting flower heads.' },
    height: { default: 2.05, min: 1.6, max: 2.55, about: 'Height of the tallest stem above the impact.' },
    radius: { default: 0.71, min: 0.48, max: 0.84, about: 'Size of the central flower head.' },
    petals: { default: 7, min: 5, max: 10, about: 'Number of petals on each cap.' },
    amplitude: { default: 0.38, min: 0.14, max: 0.55, about: 'Sideways travel of a bending flower tip.' },
    frequency: { default: 3.6, min: 2.1, max: 4.7, about: 'Oscillations per second as the stems spring back.' },
    pollen: { default: 10, min: 4, max: 19, about: 'Grains shaken from each flower on the first jolt.' },
  },
  variants: {
    buttercups: { about: 'Low, five-petalled yellow flowers rock gently after a distant thud.', colors: ['#ffcc36', '#397646', '#ff8540'], params: { petals: 5, height: 1.62, amplitude: 0.2, radius: 0.57 } },
    aftershock: { about: 'Tall, narrow blooms whip back and forth and throw off thick sprays of pollen.', params: { height: 2.48, frequency: 4.6, amplitude: 0.54, radius: 0.51, pollen: 18 }, speed: 1.12 },
    moonGarden: { about: 'Wide blue asters bend slowly, shedding just a few silver grains.', colors: ['#8c97fe', '#306998', '#eefaff'], params: { petals: 10, radius: 0.84, spacing: 1.5, frequency: 2.2, pollen: 4 }, speed: 0.82 },
  },
  build(fx) {
    const { spacing, height, radius, petals, amplitude, frequency, pollen } = fx.p as Record<'spacing' | 'height' | 'radius' | 'petals' | 'amplitude' | 'frequency' | 'pollen', number>;
    const scale = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const kick = amplitude * (calm ? 0.18 : 1);
    const rate = 2 * Math.PI * (calm ? 1.35 : frequency);
    for (const echo of [false, true]) {
      fx.shape(rootRipple, { name: 'soil', space: 'ground', at: echo ? 0.59 : 0.105, dur: echo ? 0.55 : 0.72,
        size: (spacing + (echo ? 0.29 : 0.8)) * scale, color: 'secondary', color2: 'accent', glow: 0.1,
        alpha: u => smooth(u / 0.08) * smooth((0.97 - u) / 0.52),
        p: { phase: fx.rand.range(0, 6.28), radius: u => 0.08 + 0.83 * ease.out(u),
          width: u => (echo ? 0.043 : 0.058) * (1 - u * u) } });
    }
    fx.sound('hit', { at: 0.105, pitch: 0.52, volume: 0.87 });
    fx.sound('hit', { at: 0.59, pitch: 0.63, volume: 0.38 });
    fx.feel({ at: 0.105, shake: 0.23 });

    for (const side of [-1, 1, 0]) {
      const root = side * spacing * 0.68;
      const h = height * (side === 0 ? 1 : side < 0 ? 0.67 : 0.76) * fx.rand.range(0.96, 1.04);
      const r = radius * (side === 0 ? 1 : 0.83) * fx.rand.range(0.96, 1.04);
      const curve = fx.rand.range(-0.18, 0.18);
      const angle = fx.rand.range(-0.45, 0.45);
      const arrival = 0.175 + (side + 1) * 0.046;
      const age = (u: number) => Math.max(0, u * duration - arrival);
      // A second compression catches each stem while it is still ringing from the first.
      const impulse = (t: number) => smooth(t / 0.045) * smooth((0.81 - t) / 0.68) * Math.sin(rate * t);
      const sway = (u: number) => kick * (impulse(age(u)) - 0.48 * impulse(age(u) - 0.475));
      const stem = (s: number, u: number): [number, number] => {
        const bend = sway(u);
        const x = root + open(u) * (side * spacing * 0.32 * s + curve * Math.sin(Math.PI * s) + bend * s * s);
        const y = open(u) * s * (h - 0.68 * bend * bend - 0.28 * Math.abs(bend));
        return [scale * x, scale * y];
      };
      fx.ribbon({ name: 'stems', dur: duration, alpha: open, segments: 16, head: 1, tail: 0, path: stem,
        width: u => 0.116 * scale * open(u), taper: s => 1.12 - 0.48 * s, color: ['secondary', 'accent', 'secondary'], glow: 0 });
      for (const sign of [-1, 1]) {
        const joint = sign === 1 ? 0.23 : 0.39;
        const length = fx.rand.range(0.43, 0.62) * scale;
        fx.ribbon({ name: 'leaves', dur: duration, alpha: open, segments: 12, head: 1, tail: 0,
          path: (s, u) => {
            const [x, y] = stem(joint, u);
            const reach = length * open(u);
            return [x + reach * sign * s, y + reach * s * (1.35 - 0.74 * s - sign * sway(u) * 0.6)];
          }, width: u => length * 0.45 * open(u), taper: s => Math.sin(Math.PI * s) * (1.2 - 0.45 * s),
          color: ['secondary', 'primary', 'accent'], glow: 0 });
      }
      fx.shape(tremorFlower, { name: 'caps', dur: duration, pos: u => stem(1, u),
        rot: u => -0.24 * side - 0.96 * sway(u), size: u => scale * r * open(u),
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { petals: Math.round(petals), turn: angle, tilt: u => 0.84 - 0.29 * Math.abs(sway(u)) } });
      const release = arrival + 0.085;
      const [x, y] = stem(1, release / duration);
      const grain = scale * Math.sqrt(r / 0.67) / Math.sqrt(fx.look.chunk);
      fx.sprites({ name: 'pollen', at: release, emit: 0.055, count: pollen * fx.intensity,
        from: { shape: 'point', at: [x, y + 0.49 * r * scale] }, sprite: 'mote',
        dir: 1.76, spread: 2.32, speed: [1.7 * scale, 3.9 * scale], gravity: 6.3 * scale, drag: 2,
        life: [0.44, 0.88], size: [0.05 * grain, 0.099 * grain], sizeOver: u => smooth((1 - u) / 0.63),
        color: ['core', 'accent', 'primary'], glow: 0.42 });
    }
  },
});
