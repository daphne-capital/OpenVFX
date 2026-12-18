import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { ripplePlume } from '../../shapes/feather-ripples.ts';

type Params = 'count' | 'length' | 'spread' | 'width' | 'beats' | 'breadth' | 'barbs' | 'lag' | 'echo';

function plumage(calm: boolean) {
  return function build(fx: Fx<Params>) {
    const { count, length, spread, width, beats, breadth, barbs, lag, echo } = fx.p as Record<Params, number>;
    const n = Math.round(count);
    const cycles = Math.round(beats);
    const radius = length * Math.sqrt(fx.intensity);
    const tilt = fx.rand.range(-0.065, 0.065);
    const close = { size: keys([0, 1], [0.24, 0.88], [0.73, 0]) };
    const phase = (u: number) => calm ? 0.49 + 0.026 * Math.sin(u * Math.PI * 2)
      : 0.64 * (cycles * u + 0.055 * Math.sin(cycles * u * Math.PI * 2));

    // Lay the outer flight feathers down first so their roots tuck under the central quill.
    for (let i = 0; i < n; i++) {
      const index = i % 2 === 0 ? i / 2 : n - 1 - (i - 1) / 2;
      const s = 2 * index / (n - 1) - 1;
      const angle = s * spread + tilt + fx.rand.range(-0.025, 0.025);
      const h = radius * (1 - 0.21 * s * s) * fx.rand.range(0.96, 1.03);
      const x = 0.065 * radius * s + h * Math.sin(angle);
      const y = h * Math.cos(angle) - 0.93 * radius;
      const bend = 0.22 * s + fx.rand.range(-0.07, 0.07);
      const grain = fx.rand.range(0, 4);
      const common = {
        size: [h * width, h] as const, pos: [x, y] as const, rot: -angle, close,
      };
      const vane = { bend, grain, teeth: barbs, delay: lag * Math.abs(s) };
      fx.shape(ripplePlume, {
        ...common, name: 'feathers', color: 'secondary', color2: 'primary', color3: 'accent', p: vane,
      });
      fx.shape(ripplePlume, {
        ...common, name: Math.abs(s) > 0.6 ? 'outerWave' : 'innerWave',
        color: 'accent', color2: 'primary', color3: 'core', glow: 0.6,
        p: { ...vane, band: 1, phase, breadth, echo },
      });
    }
    fx.sound('sparkle', { volume: 0.34, pitch: 1.12 });
  };
}

export default defineEffect({
  id: 'light.feather-ripples',
  title: 'Rhythmic light ripples on feathers',
  category: 'light',
  use: 'Centre on a feather fan or wing ornament to send a beat of light from the quills to the tips.',
  find: {
    en: ['rhythm light ripples on feathers', 'pulsing feather fan', 'glowing plumage', 'light waves across wing feathers'],
    zh: ['羽毛上的节奏光波', '羽扇流光', '羽翼光纹', '随节拍闪耀的羽毛'],
  },
  events: ['ui.target'],
  kind: 'wave', objects: ['feathers'],
  timing: 'loop', duration: 3, release: 0.56,
  extent: 2.2, extentMax: 3.2,
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of overlapping flight feathers, rounded to the nearest whole feather.' },
    length: { default: 1.38, min: 0.95, max: 1.85, about: 'Half-length of the tallest feather in game units.' },
    spread: { default: 0.76, min: 0.44, max: 1.06, about: 'Angle in radians from the middle to either edge of the fan.' },
    width: { default: 0.36, min: 0.26, max: 0.45, about: 'Width of a plume relative to its length.' },
    beats: { default: 4, min: 2, max: 6, about: 'Whole beats of light per three-second loop.' },
    breadth: { default: 0.108, min: 0.065, max: 0.16, about: 'Thickness of each crest and its finer trailing echo.' },
    echo: { default: 0.44, min: 0, max: 0.8, about: 'Relative thickness of the trailing reflection, with 0 for none.' },
    barbs: { default: 18, min: 12, max: 26, about: 'Density of the slanting barbs along each shaft.' },
    lag: { default: 0.14, min: 0.02, max: 0.32, about: 'How far the outer feathers trail the centre of each wave.' },
  },
  variants: {
    peacock: {
      about: 'A broad turquoise display with seven feathers and a slow rolling gold crest.',
      colors: ['#14d3be', '#163988', '#ffc751', '#fff8ba'], params: { count: 7, spread: 1, beats: 2, lag: 0.28 },
    },
    ember: {
      about: 'Three close scarlet plumes carry quick amber beats for a streak reward.',
      colors: ['#ff6030', '#9d1454', '#ffbf48'], params: { count: 3, spread: 0.45, beats: 6, width: 0.44 },
    },
    moonlight: {
      about: 'A single narrow silver wave passes over fine blue feather tips without a second reflection.',
      colors: ['#75abff', '#403682', '#b9faff'],
      params: { echo: 0, breadth: 0.07, width: 0.28, barbs: 24, lag: 0.04 }, speed: 0.7,
    },
  },
  build: plumage(false),
  reduced: plumage(true),
});
