import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { divingKingfisher } from '../../shapes/kingfisher-dive.ts';

type Controls = 'size' | 'height' | 'wing' | 'radius' | 'drops' | 'spray' | 'fan';

function dive(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const hit = 0.48;
  const size = p.size * k * (calm ? 1.22 : 1);
  const reach = p.height * k * (calm ? 0.42 : 1);
  const radius = p.radius * k * (calm ? 0.75 : 1);
  // Some palettes have their coolest blue on the accent instead of the primary.
  const palette = fx.look.rgb;
  const coolAccent = palette.accent[2] - palette.accent[0] > palette.primary[2] - palette.primary[0];
  const blue = (name: string): Role => !fx.recoloured(name) && coolAccent ? 'accent' : 'primary';
  const bib: Role = blue('bird') === 'accent' ? 'primary' : 'accent';
  const deep = (name: string): Role => blue(name) === 'accent' ? 'accent' : 'secondary';

  // Track the bill tip through the dive. Its position at hit is the origin at every size.
  const phase = (u: number) => u * 1.56;
  const angle = (u: number) => 0.29 + 0.93 * ease.smooth(Math.min(1, phase(u)));
  const y = (u: number) => {
    const t = phase(u);
    const offset = 0.907 * Math.sin(angle(u)) - 0.042 * Math.cos(angle(u));
    return size * (offset - 3.3 * Math.max(0, t - 1)) + reach * (1 - Math.min(1, t * t));
  };
  fx.shape(divingKingfisher, {
    name: 'bird', size, dur: hit * 1.56, color: blue('bird'), color2: bib, color3: 'core', glow: 0,
    pos: u => [
      (phase(u) - 1) * reach * 0.66 - size * (0.907 * Math.cos(angle(u)) + 0.042 * Math.sin(angle(u))),
      y(u),
    ],
    p: {
      pitch: angle, water: u => -y(u) / size,
      spread: u => p.wing * (calm ? 0.46 : 1) * (1 - ease.smooth(Math.min(1, phase(u) ** 2))),
    },
  });

  // The surface puckers under the approaching bill, then the splash overtakes it.
  const waves = [
    [0, hit + 0.12, 0.53, 0.112],
    [hit, 0.75, 0.92, 0.158],
    [hit + 0.16, 0.63, 0.64, 0.125],
  ] as const;
  for (const [at, dur, end, width] of waves) {
    const expand = ramp(0.09, end, ease.outCubic);
    fx.ribbon({
      name: 'ripples', at, dur, segments: 48, glow: 0.2,
      path: (s, u) => {
        const a = 2 * Math.PI * s;
        const r = radius * expand(u);
        return [r * Math.cos(a), r * 0.235 * Math.sin(a)];
      },
      width: keys([0, 0], [0.18, width * k], [0.7, width * k * 0.8], [0.98, 0]),
      taper: s => 0.76 + 0.24 * Math.cos(6 * Math.PI * s),
      color: at > hit && fx.recoloured('ripples') ? 'accent' : [blue('ripples'), deep('ripples'), blue('ripples')],
    });
  }

  // Sheets of water open on either side, peeling apart into free droplets.
  const height = p.spray * k * (calm ? 0.58 : 1);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const span = side * p.fan * k * (0.34 + 0.47 * i) * (calm ? 0.65 : 1);
      const top = height * (1.33 - i * 0.35) * (side < 0 ? 0.85 : 1);
      fx.ribbon({
        name: 'crown', at: hit + (2 - i) * 0.035, dur: 0.48 - 0.04 * i,
        path: (s, u) => [
          span * (0.12 + 0.88 * s * s) * ease.outCubic(u) * (1 + 0.32 * u),
          top * s * (1.65 - 0.65 * s - u * s * 0.64) * 7.7 * u * (1 - u) ** 2,
        ],
        width: keys([0, 0], [0.22, 0.36 * k], [0.54, 0.21 * k], [0.96, 0]),
        taper: s => 1.15 - 1.08 * s + 0.2 * Math.sin(Math.PI * s) + 0.21 * s ** 15,
        color: [deep('crown'), blue('crown'), 'core'], glow: 0.15,
      });
    }
    fx.sprites({
      name: 'spray', at: hit + 0.055, emit: 0.11, sprite: 'mote',
      count: p.drops * fx.intensity * 0.5, life: [0.31, 0.55],
      dir: Math.PI / 2 + side * 0.54 * p.fan, spread: 0.86,
      speed: [4.5 * height, 7.2 * height], gravity: 19 * height, drag: 0.8,
      size: [0.064 * k, 0.119 * k], aspect: [1, 1.6], rot: 'velocity',
      sizeOver: fall(0.45, ease.in), alphaOver: fall(0.66),
      color: ['core', blue('spray'), deep('spray')], glow: 0.24,
    });
  }
  fx.signal('splash', hit);
  fx.sound('sweep', { at: 0.12, volume: 0.37, pitch: 1.34 });
  fx.sound('pop', { at: hit, volume: 0.58, pitch: 0.84 });
  fx.sound('sparkle', { at: hit + 0.085, volume: 0.19, pitch: 1.45 });
  fx.feel({ at: hit, shake: 0.08 });
}

export default defineEffect({
  id: 'nature.kingfisher-dive',
  title: 'Kingfisher dive',
  category: 'nature',
  use: 'Place at the water surface where a blue bird dives beak first and sends up a splash.',
  find: {
    en: ['blue bird diving with splash', 'kingfisher plunge', 'seabird dives into water', 'bird fishing'],
    zh: ['蓝鸟入水溅起水花', '翠鸟俯冲', '捕鱼', '水面涟漪'],
  },
  events: ['water.splash'],
  kind: 'drops',
  objects: ['bird'],
  timing: 'once',
  duration: 1.32,
  center: [-0.34, 0.86],
  extent: 2.85,
  extentMax: 3.65,
  params: {
    size: { default: 1, min: 0.68, max: 1.25, about: 'Size of the diving bird from tail to bill.' },
    height: { default: 1.62, min: 0.9, max: 2.2, about: 'Height of the bill above the surface at the start.' },
    wing: { default: 1, min: 0.35, max: 1.06, about: 'How far the wing opens before tucking in.' },
    radius: { default: 1.83, min: 1.12, max: 2.25, about: 'Reach of the two surface ripples.' },
    drops: { default: 32, min: 10, max: 48, about: 'Number of droplets thrown off the splash.' },
    spray: { default: 1, min: 0.65, max: 1.21, about: 'Height of the crown and launch speed of the spray.' },
    fan: { default: 1, min: 0.6, max: 1.24, about: 'Width of the splash and angle of the droplets.' },
  },
  variants: {
    blueBird: {
      about: 'A sapphire back and amber breast stand out above a turquoise fishing pool.',
      parts: { bird: { colors: ['#168aff', '#ffb83f', '#e4ffff'] } },
      colors: ['#22ceff', '#1963c7', '#9ffaff'], params: { wing: 1.05, spray: 1.17, drops: 36 },
    },
    skim: {
      about: 'A small bird slips into shallow water with a low, wide spray.',
      params: { size: 0.74, height: 0.94, wing: 0.51, spray: 0.66, fan: 1.22, drops: 12 }, speed: 1.23,
    },
    highDive: {
      about: 'A high arcing dive sends up a narrow column of silver spray.',
      params: { size: 1.15, height: 2.16, fan: 0.63, spray: 1.2, drops: 45 },
      colors: ['#7083df', '#75bcf4', '#ffe6b2'], speed: 0.83,
    },
    takeoffRipples: {
      about: 'Wide rings and a few droplets mark the spot where a bird lifted off the water.',
      parts: { bird: { off: true }, crown: { off: true }, ripples: { size: 1.24 }, spray: { size: 1.32 } },
      colors: ['#48bbda', '#246692', '#b6edf5'],
      params: { radius: 2.22, drops: 14, spray: 0.82, fan: 1.18 }, speed: 1.14,
    },
  },
  build: fx => dive(fx, false),
  reduced: fx => dive(fx, true),
});
