import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';

type Param = 'count' | 'radius' | 'size' | 'sink' | 'drift' | 'flash' | 'delay';

function bloom(fx: Fx<Param>, calm: boolean): void {
  const { count, radius, size, sink, drift, flash, delay } = fx.p;
  const soft = fx.look.edge > 0.2;
  const width = size * (soft ? 1.35 : 0.69);
  const movement = calm ? 0.33 : 1;
  const density = count * fx.intensity;
  const light = (part: string, role: Role): Role => fx.recoloured(part) ? role : 'good';

  // A disturbance travels from the middle to the ends of a loose shoal.
  // Large colonies settle faster than the fine grains hanging between them.
  for (let i = -2; i <= 2; i++) {
    const edge = Math.abs(i) / 2;
    const x = i * radius * 0.39;
    const y = radius * (0.14 * Math.sin(2 * i) + fx.rand.range(-0.09, 0.09));
    const r = radius * (0.36 - edge * 0.11);
    const packet = {
      at: delay * edge,
      from: { shape: 'disc', r, at: [x, y] as const } as const,
      speed: [0.1 * movement, 0.72 * movement] as const,
      drag: 1.65,
      wobble: { amp: drift * movement, freq: 1.1 },
    };

    fx.sprites({
      ...packet, name: 'haze', sprite: 'mote', count: density * 0.22,
      life: [1.3, 2.1], emit: 0.16, gravity: sink * 0.63 * movement,
      size: [width * 0.38, width * 0.82], color: light('haze', 'secondary'),
      alphaOver: fade(0.12, 0.66), sizeOver: keys([0, 0.6], [0.26, 1], [0.68, 0.76], [1, 0]), glow: 0.7,
    });
    fx.sprites({
      ...packet, name: 'cells', sprite: 'mote', count: density * (0.25 - edge * 0.08),
      life: [1.66, 2.24], emit: 0.09, gravity: sink * movement,
      size: [width * 0.72, width * 1.15], aspect: [1, 1.45], rot: [0, TAU], spin: [-1.4, 1.4],
      color: light('cells', Math.abs(i) === 1 ? 'accent' : 'primary'), glow: 0.94, alphaOver: fade(0.05, 0.25),
      each(p) {
        const beat = Math.cos(TAU * (p.r[0] + p.age * (0.65 + p.r[1] * 0.6)));
        p.size *= (0.9 + (calm ? 0.06 : 0.28) * beat) * (1 - p.u ** 6);
      },
    });
    fx.sprites({
      ...packet, name: 'glints', sprite: 'flare', count: density * 0.055,
      life: [1.55, 2.15], gravity: sink * 0.89 * movement,
      size: [width, width * 1.5], color: fx.recoloured('glints') ? 'accent' : 'core',
      glow: 1, alphaOver: fade(0.08, 0.38),
      each(p) {
        const pulse = Math.sin(Math.PI * (p.u - 0.14 - p.r[0] * 0.57));
        p.size *= (calm ? 0.69 : 0.28 + Math.exp(-18 * pulse * pulse)) * (1 - p.u ** 5);
      },
    });
    fx.sprites({
      ...packet, name: 'flash', sprite: 'mote', count: density * 0.11,
      life: [0.32, 0.51], gravity: sink * movement, size: [width * 1.25, width * 2.4],
      color: light('flash', 'primary'), glow: 1,
      sizeOver: keys([0, 0.2], [calm ? 0.42 : 0.2, flash * (calm ? 0.58 : 1)], [1, 0]),
      alphaOver: fade(0.15, 0.78),
    });
  }
  fx.sound('sparkle', { volume: 0.28, pitch: 0.73 });
  fx.sound('pop', { at: delay, volume: 0.17, pitch: 0.58 });
}

export default defineEffect({
  id: 'ambient.sinking-plankton',
  title: 'Sinking plankton flash',
  category: 'ambient',
  kind: 'motes',
  objects: [],
  use: 'Place at a disturbance underwater to light up a cloud of green plankton that glimmers as it sinks.',
  find: {
    en: ['green plankton flash sinking', 'bioluminescent algae', 'sinking marine snow', 'underwater sparkle'],
    zh: ['绿色浮游生物', '闪光下沉', '生物发光', '海洋雪'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: 2.72,
  extent: 2.55,
  center: [0, -0.98],
  extentMax: 3.95,
  params: {
    count: { default: 76, min: 40, max: 122, about: 'Approximate number of large cells in the cloud.' },
    radius: { default: 1.78, min: 1.18, max: 2.36, about: 'Half the initial width of the shoal in units.' },
    size: { default: 0.12, min: 0.085, max: 0.155, about: 'Radius of each luminous cell in units.' },
    sink: { default: 2.48, min: 1.35, max: 3.38, about: 'Downward acceleration of the large cells before water resistance.' },
    drift: { default: 0.19, min: 0.04, max: 0.38, about: 'Distance each grain wanders in the current.' },
    flash: { default: 1, min: 0.48, max: 1.45, about: 'Size of the opening burst of light around each colony.' },
    delay: { default: 0.17, min: 0.04, max: 0.32, about: 'Seconds for the flash to reach the outer colonies.' },
  },
  variants: {
    glimmeringCloud: {
      about: 'A dense cloud of tiny turquoise plankton glimmers as it settles slowly.',
      colors: ['#36ffd3', '#2da7ce', '#c9fff2'], params: { count: 119, size: 0.097, flash: 0.54, sink: 1.75, delay: 0.3 },
      parts: { glints: { size: 1.37 } },
    },
    deepSea: {
      about: 'Sparse blue lights fall quickly through still deep water.',
      colors: ['#589eff', '#424ec0', '#97f2ff'], params: { count: 46, sink: 3.24, drift: 0.065, size: 0.15 },
    },
    amberWarning: {
      about: 'A brief amber warning flash lights the water as tiny teal and gold flecks sink.',
      colors: ['#ff7905', '#238799', '#ffb32e'],
      params: { count: 48, radius: 1.36, size: 0.14, sink: 1.85, drift: 0.14, flash: 1.4, delay: 0.065 },
      parts: { flash: { size: 1.52 }, cells: { size: 0.39 }, glints: { off: true } },
    },
    planktonBand: {
      about: 'A thin band of turquoise plankton glimmers underwater as it slowly sinks.',
      stretch: [1, 0.25], glow: 1.4,
      params: { count: 104, radius: 2.18, size: 0.125, sink: 1.35, drift: 0.055, delay: 0.065 },
      parts: {
        flash: { off: true }, haze: { colors: ['#126194', '#074c82', '#137fba'], size: 1.5 },
        cells: { colors: ['#0bd5c5', '#128dc9', '#39f5ec'] }, glints: { size: 1.15 },
      },
    },
    risingKrill: {
      about: 'A swarm of tiny red krill shimmers as it rises through the water.',
      reverse: true, colors: ['#ff2838', '#b50d2a', '#ff795b'],
      params: { count: 114, radius: 1.55, size: 0.094, sink: 2.85, drift: 0.21, delay: 0.21 },
      parts: {
        flash: { off: true }, haze: { colors: ['#ff4332', '#dc1533', '#ff6738'], size: 0.85 },
        cells: { colors: ['#ff2326', '#ce1539', '#ff5034'] },
        glints: { colors: ['#ff4939', '#ff3325', '#ffdfbd'], size: 1.56 },
      },
    },
    redTide: {
      about: 'A tight patch of amber algae flares up in a turbulent current.',
      colors: ['#ff773d', '#ca2b58', '#ffe487'], params: { radius: 1.35, drift: 0.34, flash: 1.32, delay: 0.07 },
    },
  },
  build(fx) { bloom(fx, false); },
  reduced(fx) { bloom(fx, true); },
});
