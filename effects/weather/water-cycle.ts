import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { cycleCloud, cyclePool } from '../../shapes/water-cycle.ts';

type Controls = 'width' | 'height' | 'depth' | 'curl' | 'mist' | 'drops' | 'length' | 'shower';

function cycle(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { width, height, depth, curl, mist, drops, length, shower } = fx.p as Record<Controls, number>;
    const phase = TAU * fx.rand.next();
    const bank = width * 0.81;
    const source = -0.47 * width;
    const landing = 0.37 * width;
    const fall = height - depth * 0.35;
    const power = Math.sqrt(fx.intensity);
    const weight = power / Math.sqrt(fx.look.chunk);
    const clear = { size: keys([0, 1], [0.31, 0]) };
    const charge = (u: number) => 0.5 - (calm ? 0.12 : 0.5) * Math.cos(TAU * u);
    const swell = (u: number) => 0.83 + 0.19 * charge(u);
    const wave = (u: number) => phase + TAU * u * (calm ? 1 : 2);
    const pull = fx.look.gravity;
    const flat = fx.look.solid > 0;

    fx.shape(cyclePool, {
      name: 'pool', size: [width, 0.235 * width], color: flat ? 'accent' : 'primary', color2: 'secondary', color3: 'core',
      p: { phase: wave, waves: u => 0.42 + 0.58 * charge(u - 0.18) },
      close: { size: keys([0, 1], [0.34, 1], [0.86, 0]) },
    });

    // The three heat trails broaden while the water warms, then thin out under the shower.
    for (let i = -1; i <= 1; i++) {
      const bend = phase + i * 0.97;
      const base = source + i * width * 0.145;
      // Two tapered strokes pass each other at the join, leaving a moving gap.
      for (let j = 0; j < 2; j++) {
        const front = (u: number) => (u * (calm ? 1 : 2) + i * 0.12 + j * 0.5 + 1 + phase / TAU) % 1;
        const along = (s: number, u: number) => 1.5 * front(u) - 0.5 + 0.64 * s;
        fx.ribbon({
          name: 'vapour', segments: 22,
          path: (s, u) => {
            const t = Math.min(1, Math.max(0, along(s, u)));
            return [
              base + width * (0.25 * t * t + curl * Math.sin(10.5 * t - wave(u) + bend) * (0.5 + 0.5 * t)),
              0.06 + t * (height - 0.22),
            ];
          },
          width: u => mist * power * (0.9 + 0.65 * charge(u + 0.23)) * (i === 0 ? 1.36 : 0.94)
            * Math.min(1, front(u) * 6, (1 - front(u)) * 7),
          taper: s => Math.sin(Math.PI * s) ** 0.78,
          color: ['primary', 'accent', 'core'], glow: 0.24,
          close: { size: clear.size, alpha: keys([0, 1], [0.3, 0]) },
        });
      }
    }
    // Buoyant flecks move up the warm side; the reverse flow is a short, heavier fall.
    const riseTime = calm ? 2 : 1;
    fx.sprites({
      name: 'mist', sprite: 'puff', rate: 8 * fx.intensity, life: riseTime,
      from: { shape: 'box', at: [source, 0.06], w: 0.36 * width, h: 0.08 },
      dir: Math.PI / 2, spread: 0.18, speed: 0.64 * fall * pull / riseTime,
      gravity: -0.72 * fall / (riseTime * riseTime), wobble: { amp: curl * width * 0.6, freq: 1 },
      size: [0.76 * mist * weight, 1.54 * mist * weight], sizeOver: keys([0, 0], [0.27, 0.74], [0.76, 1.2], [1, 0]),
      color: ['primary', 'accent', 'core'], glow: 0.31, close: clear,
    });
    const flight = calm ? 1 : 0.5;
    const rainWidth = width * shower;
    for (const heavy of [false, true]) {
      fx.sprites({
        name: 'rain', sprite: fx.look.outline > 0 ? 'mote' : 'spark', life: flight,
        ...(heavy ? { at: 1.6, emit: 1.28, count: drops * 1.3 * fx.intensity } : { rate: drops * 0.42 * fx.intensity }),
        from: { shape: 'box', at: [landing, fall], w: rainWidth, h: 0.05 },
        dir: -Math.PI / 2, spread: 0.08, speed: 0.5 * fall * pull / flight, gravity: fall / (flight * flight),
        size: [0.046 * weight, 0.069 * weight], aspect: [0.63 * length, length], rot: 'velocity',
        sizeOver: keys([0, 0], [0.15, 1], [0.9, 1], [1, 0]),
        color: heavy ? ['primary', 'accent', 'primary'] : ['accent', 'primary', 'core'], glow: 0.28, close: clear,
      });
    }
    fx.shape(cycleCloud, {
      name: 'cloud', pos: u => [width * (0.04 + 0.08 * charge(u - 0.24)), height],
      size: [u => bank * swell(u), u => depth * swell(u)],
      color: flat ? 'primary' : 'accent', color2: flat ? 'accent' : 'secondary', color3: 'core',
      p: { charge, drift: u => 0.045 * Math.sin(wave(u)) },
      close: { size: keys([0, 1], [0.12, 1.03], [0.72, 0]) },
    });
    fx.sprites({
      name: 'spray', sprite: 'mote', at: 1.6 + flight, emit: 1.24, count: drops * 0.79 * fx.intensity, life: 0.25,
      from: { shape: 'box', at: [landing, 0.04], w: rainWidth, h: 0.05 },
      dir: Math.PI / 2, spread: 1.7, speed: [2.5, 3.2], gravity: 24,
      size: [0.04 * weight, 0.069 * weight], sizeOver: keys([0, 0.34], [0.3, 1], [1, 0]),
      color: ['core', 'accent', 'primary'], close: clear,
    });
    fx.sound('rain', { loop: true, volume: 0.12 + drops / 160 });
  };
}

export default defineEffect({
  id: 'weather.water-cycle', title: 'Water cycle', category: 'weather',
  use: 'Place at the waterline to show a pool evaporating into a cloud that swells and rains back into the pool.',
  find: {
    en: ['evaporation cloud rain loop', 'water cycle', 'evaporation condensation precipitation', 'pond vapor rising into a rain cloud', 'hydrologic cycle'],
    zh: ['水循环', '蒸发成云降雨循环', '蒸发凝结降水', '池水蒸发形成雨云'],
  },
  kind: 'vapour', objects: ['pool'], events: ['weather.rain'], elemental: true,
  timing: 'loop', duration: 4, release: 0.68, center: [0, 1.38], extent: 2.02, extentMax: 2.61,
  params: {
    width: { default: 1.96, min: 1.54, max: 2.47, about: 'Half-width of the pool and spacing of the two currents.' },
    height: { default: 2.48, min: 2.06, max: 2.94, about: 'Height at which the rising mist condenses.' },
    depth: { default: 0.83, min: 0.59, max: 1.02, about: 'Thickness of the growing cloud bank.' },
    curl: { default: 0.081, min: 0.035, max: 0.128, about: 'Sideways bend in the ascending vapour trails.' },
    mist: { default: 0.115, min: 0.075, max: 0.17, about: 'Width of the vapour trails and their loose wisps.' },
    drops: { default: 25, min: 14, max: 44, about: 'Extra raindrops per second at the peak of the shower.' },
    length: { default: 3.4, min: 1.9, max: 4.7, about: 'Length of each falling drop relative to its width.' },
    shower: { default: 0.53, min: 0.33, max: 0.7, about: 'Spread of the rain relative to the pool radius.' },
  },
  variants: {
    hotSpring: { about: 'Broad gold curls of steam rise to a low cloud with a light drizzle.', colors: ['#ee9157', '#ac4363', '#ffda81'], params: { mist: 0.17, curl: 0.12, drops: 14, height: 2.1 } },
    monsoon: { about: 'A deep blue bank sheds a wide curtain of long, fast rain.', colors: ['#469fe3', '#30427c', '#9df2ff'], speed: 1.23, params: { depth: 1, drops: 43, length: 4.6, shower: 0.69, width: 2.3 } },
    dew: { about: 'A narrow pool feeds a thin high cloud with a slow fall of short droplets.', scale: 0.76, speed: 0.73, params: { width: 1.58, height: 2.83, depth: 0.65, length: 2, mist: 0.084, shower: 0.36 } },
  },
  build: cycle(false), reduced: cycle(true),
});
