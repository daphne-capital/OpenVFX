import { defineEffect, keys } from '../../core/index.ts';

// The anchor is the hot ferrule. The point projects ahead of it; the nock trails behind.
const flight = (calm: boolean): Parameters<typeof defineEffect>[0]['build'] => function build(fx) {
  const { length, barb, plume, rate, speed, spread, grain, lift } = fx.p as Record<'length' | 'barb' | 'plume' | 'rate' | 'speed' | 'spread' | 'grain' | 'lift', number>;
  const flat = fx.look.solid > 0;
  const fleck = grain * (flat ? 0.74 : 1.16);
  const pulse = (u: number) => 1 + (calm ? 0.025 : 0.12) * Math.sin(u * Math.PI * 4);
  const close = {
    size: keys([0, 1], [0.42, 0.62], [0.82, 0], [1, 0]),
    alpha: keys([0, 1], [0.42, 1], [0.8, 0], [1, 0]),
  };
  const cool = { size: keys([0, 1], [0.21, 0.56], [0.46, 0], [1, 0]) };
  const heat = Math.sqrt(fx.intensity);
  const reach = speed * (calm ? 0.54 : 1);
  const breeze = spread * (calm ? 0.65 : 1);

  // A pair of unequal tongues peel away from opposite shoulders of the point.
  for (const sign of [-1, 1]) {
    const run = plume * (sign === 1 ? 1 : 0.72);
    fx.ribbon({
      name: 'wake', close,
      path: (s, u) => {
        const wave = Math.sin((s * 1.35 + u * (calm ? 1 : 3)) * Math.PI * 2 + sign);
        return [-run * (1 - s), sign * barb * (0.36 + (1 - s) * (0.54 + wave * (calm ? 0.1 : 0.36)))];
      },
      width: u => (flat ? 0.083 : 0.13) * pulse(u) * heat,
      taper: s => Math.pow(s, 0.8) * (1 - 0.75 * s ** 8),
      color: ['secondary', 'primary', 'accent'], glow: 0.65,
    });
  }
  fx.ribbon({
    name: 'aureole', close, path: s => [barb * (4.8 * s - 3), 0],
    taper: s => Math.sin(Math.PI * s) ** 1.4,
    width: u => barb * (flat ? 0.68 : 1.95) * pulse(u) * heat,
    color: ['secondary', 'primary', 'accent'], alpha: flat ? 1 : 0.4, glow: 0.85,
  });

  fx.sprites({
    name: 'embers', sprite: 'spark', rate: rate * fx.intensity, life: [0.52, 1],
    from: { shape: 'disc', r: barb * 0.54 }, dir: Math.PI, spread: breeze,
    speed: [reach * 0.65, reach], drag: 0.82, gravity: -lift,
    size: [fleck * 0.55, fleck * 1.12], aspect: [1, 1.65],
    sizeOver: keys([0, 0.52], [0.14, 1], [0.52, 0.84], [1, 0]),
    color: ['core', 'accent', 'primary', 'secondary'], glow: 0.85, close: cool,
  });
  fx.sprites({
    name: 'cinders', sprite: 'mote', rate: rate * 0.62 * fx.intensity, life: [0.65, 1],
    from: { shape: 'disc', r: barb * 0.72 }, dir: Math.PI, spread: breeze * 1.5,
    speed: [reach * 0.35, reach * 0.84], gravity: -lift * 1.35, drag: 0.6,
    size: [fleck * 0.56, fleck * 1.3], sizeOver: keys([0, 0.18], [0.29, 1], [0.7, 0.64], [1, 0]),
    color: ['accent', 'primary', 'secondary'], glow: 0.55, close: cool,
  });

  fx.ribbon({
    name: 'arrow', close, path: s => [-length * (1 - s), 0], width: 0.105,
    color: ['secondary', 'primary', 'accent'], glow: 0.16,
  });
  fx.ribbon({
    name: 'arrow', close,
    path: (s, u) => {
      const shift = (calm ? 0.09 : 0.28) * Math.sin(2 * Math.PI * u);
      return [length * (-0.67 + shift + 0.34 * s), 0.022];
    },
    width: 0.073, taper: s => Math.sin(Math.PI * s),
    color: ['accent', 'core', 'accent'], glow: 0.75,
  });
  for (const sign of [-1, 1]) {
    // Split vanes leave a notch between the two cuts of each feather.
    for (const notch of [0, 0.105]) {
      fx.ribbon({
        name: 'arrow', close,
        path: s => [length * (-0.99 + notch + 0.18 * s), sign * barb * (0.59 - 0.49 * s)],
        width: barb * 0.42, taper: s => 1 - 0.54 * s,
        color: sign === 1 ? ['accent', 'primary'] : ['primary', 'secondary'], glow: 0.24,
      });
    }
    // Two bevels share a cutting edge and sweep back into separate barbs.
    fx.ribbon({
      name: 'arrow', close,
      path: s => [barb * (2.2 * s - 0.8), sign * barb * (1 - s) * (0.98 - 0.56 * Math.min(1, s * 3))],
      width: barb * 1.04, taper: s => Math.min(2.2 * s, 1 - s),
      color: sign === 1 ? ['primary', 'accent', 'core'] : ['secondary', 'primary', 'accent'], glow: 0.38,
    });
  }
  fx.ribbon({
    name: 'arrow', close, path: s => [barb * (1.74 * s - 0.34), 0],
    width: barb * 0.36, taper: s => 1 - s, color: ['accent', 'core'], glow: 0.72,
  });
  fx.sound('whoosh', { volume: 0.35 });
}

export default defineEffect({
  id: 'projectile.ember-arrow',
  title: 'Glowing arrow ember specks',
  category: 'projectile',
  use: 'Attach the glow to a flying arrow just behind its tip, aim along the flight direction and stop it on impact.',
  find: {
    en: ['glowing arrow ember specks', 'fire arrow shedding sparks', 'burning arrowhead', 'cinder trail behind a flaming arrow'],
    zh: ['发光箭矢余烬微粒', '火箭拖尾火星', '燃烧的箭头', '飞箭散落火花'],
  },
  events: ['projectile.fire'],
  timing: 'loop', duration: 2, release: 0.34,
  kind: 'motes', objects: ['arrow'],
  center: [-1.25, 0], extent: 2.15, extentMax: 3.15,
  elemental: true,
  params: {
    length: { default: 2.22, min: 1.55, max: 2.85, about: 'Distance from the hot collar to the nock.' },
    barb: { default: 0.34, min: 0.24, max: 0.46, about: 'Half span of the broadhead and its glow.' },
    plume: { default: 1.78, min: 0.8, max: 2.95, about: 'Length of the two streamers licking back from the head.' },
    rate: { default: 56, min: 20, max: 95, about: 'Number of bright ember grains shed per second.' },
    speed: { default: 4.8, min: 2.7, max: 6, about: 'Speed at which the grains slip back along the shaft.' },
    spread: { default: 0.48, min: 0.22, max: 0.72, about: 'Angle of the fan of scattered sparks.' },
    grain: { default: 0.073, min: 0.05, max: 0.1, about: 'Size of individual burning specks.' },
    lift: { default: 1.2, min: 0.3, max: 2.2, about: 'Buoyancy of cooling cinders in the wake.' },
  },
  variants: {
    wildfire: { about: 'A wide copper shower trails a long flame on a heavy incendiary shot.', colors: ['#ff8122', '#cc290e', '#ffdb49'], params: { barb: 0.43, spread: 0.67, rate: 84, plume: 2.7 } },
    frostbite: { about: 'Fine blue flecks hang close behind a swift ice arrow.', colors: ['#42d7ff', '#3749d0', '#b9ffff'], params: { grain: 0.054, spread: 0.27, lift: 0.35, speed: 5.8 } },
    firefly: { about: 'A short green dart scatters a few large buoyant coals.', colors: ['#90ff47', '#14916b', '#fff27c'], params: { length: 1.62, rate: 26, speed: 3.1, grain: 0.095, plume: 0.93, lift: 2 } },
  },
  build: flight(false),
  reduced: flight(true),
});
