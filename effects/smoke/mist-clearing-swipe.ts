import { defineEffect, ease, keys, type Fx } from '../../core/index.ts';
import { partedMist } from '../../shapes/smoke-mist-clearing-swipe.ts';

const unit = (n: number) => Math.max(0, Math.min(1, n));
const drawSwipe = (calm: boolean) => (fx: Fx) => {
  const { radius, arch, breadth, sweepTime, fringe, droplets, turbulence } = fx.p as Record<
    'radius' | 'arch' | 'breadth' | 'sweepTime' | 'fringe' | 'droplets' | 'turbulence', number>;
  const r = radius * Math.sqrt(fx.intensity);
  const phase = fx.rand.range(0.4, 17);
  const bend = arch * fx.rand.range(0.93, 1.07);
  const across = (s: number) => 1.6 * s - 0.8;
  const height = (x: number) => bend * (0.31 - 1.45 * x * x);
  const travel = (u: number) => unit((u - 0.08) / sweepTime);
  const head = (u: number) => calm ? 1 : travel(u);
  const tail = (u: number) => calm ? 0 : travel(u - 0.17);
  const end = (u: number) => unit((u - 0.54) / 0.44) ** 2;
  const envelope = keys([0, 0], [0.09, 0], [0.19, 1], [sweepTime + 0.06, 0.94], [sweepTime + 0.24, 0]);

  fx.shape(partedMist, {
    name: 'mist', size: r, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    alpha: u => 1 - end(u),
    p: {
      phase, arch: bend, drift: u => u * turbulence * (calm ? 0.15 : 1),
      front: u => calm ? 1 : across(head(u)),
      gap: u => breadth * (calm ? ease.inOut(travel(u)) : 0.74 + 0.26 * travel(u)) + 0.28 * end(u),
      dissolve: u => 0.42 * end(u),
    },
  });

  // The two edges split around the travelling tip and leave the middle transparent.
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'wake', head, tail, segments: 36,
      path: (s, u) => {
        const x = across(s);
        const spread = calm ? ease.inOut(travel(u)) : Math.sin(unit((head(u) - s) * 3.4) * Math.PI * 0.5);
        return [r * x, r * (height(x) + side * breadth * spread * 0.84)];
      },
      width: u => r * fringe * envelope(u) * (calm ? 0.46 : 1),
      taper: s => Math.sin(Math.PI * s) ** 0.55, color: side > 0 ? 'accent' : 'primary', glow: 0.28,
    });
  }
  fx.ribbon({
    name: 'swipe', segments: 32, head, tail: u => calm ? 0 : travel(u - 0.085),
    path: s => {
      const x = across(s);
      return [x * r, height(x) * r];
    },
    width: u => fringe * r * envelope(u) * (calm ? 0.35 : 1.75),
    taper: s => Math.sin(Math.PI * s) ** 0.45, color: ['primary', 'core', 'core', 'accent'], glow: 0.55,
  });

  for (let i = 0; i < 5; i++) {
    const s = (i + fx.rand.range(0.28, 0.72)) / 5;
    const x = across(s);
    fx.sprites({
      name: 'dew', at: fx.duration * (0.08 + (calm ? 0.55 : s) * sweepTime),
      from: { shape: 'disc', at: [x * r, height(x) * r], r: breadth * r * 0.36 },
      count: Math.ceil(droplets * fx.intensity / 5), sprite: 'mote', life: [0.19, 0.36],
      speed: calm ? 0 : [0.5 * r, 1.24 * r], drag: 3, gravity: 3.2,
      size: [0.025 * r, 0.056 * r], sizeOver: u => (1 - u * u) * (calm ? 0.6 : 1),
      color: ['core', 'accent', 'primary'], glow: 0.28,
    });
  }
  fx.sound('whoosh', { at: 0.1, volume: 0.44, pitch: 0.52 / sweepTime });
};

export default defineEffect({
  id: 'smoke.mist-clearing-swipe', title: 'Mist clearing swipe', category: 'smoke',
  use: 'Center on a fogged patch to reveal the scene through a curved swipe that scatters dew and parts the mist.',
  find: {
    en: ['curved swipe removing mist', 'wipe away fog', 'clear condensation', 'sweep through mist', 'defog glass', 'arched fog reveal'],
    zh: ['弧形擦去薄雾', '擦除水雾', '扫开迷雾', '玻璃除雾', '划开雾气'],
  },
  events: ['level.start'], timing: 'once', duration: 1.32, extent: 1.8, extentMax: 2.45,
  kind: 'sweep', objects: [],
  params: {
    radius: { default: 1.6, min: 1, max: 2.15, about: 'Half-width of the mist patch and its sweep in units.' },
    arch: { default: 0.52, min: 0.24, max: 0.72, about: 'Height of the curve above its two ends relative to the patch.' },
    breadth: { default: 0.17, min: 0.09, max: 0.25, about: 'Half-width of the clean stripe relative to the patch.' },
    sweepTime: { default: 0.48, min: 0.32, max: 0.59, about: 'Fraction of the play spent wiping from left to right.' },
    fringe: { default: 0.043, min: 0.021, max: 0.078, about: 'Thickness of the bright swipe and its twin trailing edges.' },
    droplets: { default: 20, min: 5, max: 45, about: 'Number of dew beads flicked off the wet edge.' },
    turbulence: { default: 0.85, min: 0.22, max: 1.8, about: 'How far the billows roll through the bank before it dissolves.' },
  },
  variants: {
    coldGlass: { about: 'A brisk, narrow wipe flicks icy droplets off a frosted pane.', colors: ['#82c8e6', '#3c639d', '#d4fbff'], params: { droplets: 40, breadth: 0.11, arch: 0.32, sweepTime: 0.34 } },
    dryWind: { about: 'A wide, dry gust clears a low bank of warm dust without beads.', colors: ['#edb975', '#ae6a52', '#ffedbc'], params: { breadth: 0.24, arch: 0.26, turbulence: 1.65 }, parts: { dew: { off: true } } },
    moonbow: { about: 'A high violet arc slowly parts night mist along two luminous edges.', colors: ['#8e80d6', '#43327c', '#68eedf'], params: { arch: 0.7, sweepTime: 0.58, fringe: 0.071 }, speed: 0.8 },
  },
  build: drawSwipe(false),
  reduced: drawSwipe(true),
});
