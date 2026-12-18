import { defineEffect } from '../../core/index.ts';
import { moteFootprint, moteShaft } from '../../shapes/spotlight-motes.ts';

const shut = (u: number) => Math.max(0, 1 - 1.35 * u * u);
const settle = (u: number) => Math.max(0, 1 - 3 * u);
const glint = (u: number) => Math.pow(Math.sin(Math.PI * u), 12);

export default defineEffect({
  id: 'light.spotlight-motes',
  title: 'Glinting specks in a spotlight',
  category: 'light',
  use: 'Place the middle of the light shaft over a stage or quiet interior to catch the dust drifting through it.',
  find: {
    en: ['glinting specks drifting in spotlight', 'dust motes in a shaft of light', 'sparkling dust in stage light', 'floating particles in a spotlight'],
    zh: ['聚光灯下飘动的闪光微粒', '光束中的浮尘', '舞台灯光下闪烁的尘埃'],
  },
  events: ['weather.fog'],
  timing: 'loop', duration: 4, release: 0.6,
  extent: 2.5, extentMax: 3.1,
  kind: 'motes', objects: [],
  params: {
    height: { default: 4, min: 2.8, max: 4.9, about: 'Height from the aperture down to the lit floor.' },
    radius: { default: 0.56, min: 0.36, max: 0.65, about: 'Width of the pool relative to the height of the beam.' },
    lean: { default: 0.32, min: -0.46, max: 0.46, about: 'Horizontal displacement of the light from top to bottom.' },
    haze: { default: 0.62, min: 0.32, max: 0.94, about: 'Amount of light scattered in the air between specks.' },
    depth: { default: 0.2, min: 0.12, max: 0.28, about: 'Foreshortening of the pool on the floor.' },
    count: { default: 140, min: 70, max: 225, about: 'Number of grains passing through the air around the light.' },
    speed: { default: 0.22, min: 0.08, max: 0.46, about: 'Speed of the sideways drift through the beam.' },
    size: { default: 0.071, min: 0.045, max: 0.11, about: 'Size of the nearest grains of illuminated dust.' },
    sparkle: { default: 2.2, min: 1.25, max: 3.2, about: 'Length of each glint at the brightest point of its turn.' },
  },
  variants: {
    attic: { about: 'A sloping amber sunbeam picks out slow dust in a quiet room.', colors: ['#ffbf62', '#be642e', '#ffe3a1'], params: { lean: -0.45, speed: 0.1, radius: 0.42, count: 190 } },
    stage: { about: 'A broad upright stage spot catches a shower of bright glitter.', colors: ['#8eaaff', '#6944d3', '#ffc4ed'], params: { lean: 0, radius: 0.65, haze: 0.85, sparkle: 3.1, size: 0.09 } },
    moonlit: { about: 'A thin silver shaft reveals a few large flecks in the night air.', colors: ['#a7eaff', '#5674ce', '#cee5ff'], params: { count: 80, size: 0.1, radius: 0.36, haze: 0.4, height: 4.8 }, speed: 0.65 },
  },
  build(fx) {
    const { height, radius, lean, haze, depth, count, speed, size, sparkle } = fx.p;
    const span = height / 1.6;
    const flat = fx.look.solid > 0;
    const close = { size: shut, p: { iris: (u: number) => 0.55 + 0.45 * shut(u) }, alpha: shut };
    const bands = ['secondary', 'primary', 'accent'] as const;
    for (const zone of flat ? [0, 1, 2] : [-1]) {
      fx.shape(moteShaft, {
        name: 'beam', size: span, color: zone < 0 ? 'primary' : bands[zone]!,
        color2: zone < 0 ? 'secondary' : 'primary', color3: 'accent',
        p: { radius, lean, haze, zone }, glow: 0.36, close,
      });
    }
    fx.shape(moteFootprint, {
      name: 'pool', size: span, color: 'primary', color2: 'secondary', color3: 'core',
      p: { radius, lean, depth }, glow: 0.55, close,
    });

    // Dust continues outside the light. Only grains crossing the cone catch it.
    for (const bright of [false, true]) {
      const grain = size * (flat ? (fx.look.theme.pixel > 0 ? 0.58 : 0.82) : 1.24);
      fx.sprites({
        name: bright ? 'glints' : 'dust', sprite: bright ? 'flare' : 'mote',
        rate: count * fx.intensity * (bright ? 0.32 : 0.5), life: bright ? 2 : 4,
        from: { shape: 'disc', r: span * 0.84 }, dir: 0, spread: 0.35,
        speed: [speed * 0.35, speed], gravity: -speed * 0.23, drag: 0.45,
        size: [grain * 0.54, grain], rot: [-0.32, 0.32],
        sizeOver: bright ? u => 0.45 + sparkle * glint(u) / (1 + 5 * Math.max(0, size - 0.071)) : u => 0.6 + 0.4 * Math.sin(u * Math.PI),
        color: bright ? ['accent', 'core', 'accent'] : ['secondary', 'primary', 'core', 'primary'],
        alphaOver: u => Math.min(1, u * 6, (1 - u) * 6), glow: bright ? 0.94 : 0.58,
        close: { size: settle },
        each(p) {
          const t = (0.84 - p.y / span) / 1.6;
          const x = p.x / span + (0.65 - t) * lean;
          const width = radius * (0.15 + 0.85 * Math.max(0, t));
          const edge = Math.min(t * 12, (1 - t) * 12, (1 - Math.abs(x) / width) * 4);
          p.alpha *= Math.max(0, Math.min(1, edge));
        },
      });
    }
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { volume: 0.12 });
  },
});
