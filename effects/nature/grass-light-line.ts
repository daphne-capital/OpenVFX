import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { litSward } from '../../shapes/grass-light-line.ts';

type Param = 'span' | 'height' | 'count' | 'bend' | 'width' | 'drawTime' | 'gleam';

function trace(fx: Fx<Param>, calm: boolean) {
  const { span, height, count, bend, width, drawTime, gleam } = fx.p;
  const strength = Math.sqrt(fx.intensity);
  const head = (u: number) => calm ? 1 : ease.out(clamp01((u - 0.04) / drawTime));
  const tail = (u: number) => calm ? 0 : ease.inOut(clamp01((u - 0.66) / 0.29));
  const light = keys([0, 0], [0.12, 1], [0.63, 1], [0.93, 0]);
  const growth = keys([0, 0], [0.13, 1], [0.72, 1], [0.92, 0]);
  const rise = (u: number) => Math.sqrt(growth(u));
  const x = (s: number) => (s - 0.5) * span;
  const ground = { space: 'ground', dur: fx.duration } as const;

  fx.shape(litSward, {
    ...ground, name: 'grass', size: [span * 0.54, u => height * rise(u)], pos: u => [0, 0.28 * height * growth(u)],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    p: { count: Math.round(count), bend, head, tail, growth: rise, light },
  });
  fx.shape(litSward, {
    ...ground, name: 'grass', size: [span * 0.51, u => height * 0.71 * rise(u)], pos: u => [0, -0.13 * height * growth(u)],
    color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
    p: { count: Math.round(count * 0.85), bend: bend * 0.86, head, tail, growth: rise, light },
  });

  const line = {
    ...ground, path: (s: number) => [x(s), 0] as const, head, tail,
    taper: () => 1, segments: 16,
  };
  fx.ribbon({
    ...line, name: 'border', width: u => width * strength * light(u) * 2.6,
    color: ['secondary', 'accent', 'primary'], glow: 0.25,
  });
  fx.ribbon({
    ...line, name: 'stripe', width: u => width * strength * light(u),
    color: 'core', glow: 0.85,
  });

  const shine = keys([0, 0], [0.1, 1], [drawTime, 0.78], [drawTime + 0.04, 1.22], [drawTime + 0.18, 0]);
  const ray = (u: number) => gleam * strength * shine(u) * (calm ? 0.55 : 1);
  const tip = {
    ...ground, name: 'glint', pos: (u: number) => [x(head(u)), 0] as const,
  };
  if (fx.look.solid === 0) {
    fx.shape(glow, { ...tip, size: u => 1.45 * ray(u), color: 'primary', glow: 1 });
  }
  fx.shape(burst, {
    ...tip, size: ray, color: 'accent', color2: 'core', glow: 0.8,
    p: { spikes: 4, sharp: 1.75, inner: 0.29, jitter: 0 },
  });
  fx.sound('sweep', { volume: 0.45, pitch: 1.1 });
  fx.sound('sparkle', { at: fx.duration * (drawTime + 0.04), volume: 0.32 });
}

export default defineEffect({
  id: 'nature.grass-light-line',
  title: 'Bright line across grass',
  category: 'nature',
  use: 'Play at the midpoint of a field boundary to draw a bright line across the grass from left to right.',
  find: {
    en: ['bright line stretching across grass', 'glowing field boundary', 'light stripe on turf', 'grass finish line'],
    zh: ['草地上延伸的亮线', '发光的场地边界', '草坪终点线'],
  },
  kind: 'trace',
  objects: ['grass'],
  events: ['checkpoint'],
  timing: 'once',
  duration: 1.5,
  extent: 3.9,
  extentMax: 5.3,
  params: {
    span: { default: 6, min: 3.8, max: 8, about: 'Length of the marked strip in units.' },
    height: { default: 1.34, min: 0.62, max: 1.8, about: 'Height of the surrounding grass.' },
    count: { default: 28, min: 18, max: 48, about: 'Number of tall blades along the line.' },
    bend: { default: 0.61, min: 0.1, max: 0.86, about: 'How far the tips lean past their roots.' },
    width: { default: 0.17, min: 0.09, max: 0.23, about: 'Width of the bright centre of the line.' },
    drawTime: { default: 0.42, min: 0.24, max: 0.58, about: 'Fraction of the play spent drawing the stripe.' },
    gleam: { default: 0.56, min: 0.32, max: 0.82, about: 'Radius of the travelling glint.' },
  },
  variants: {
    finish: {
      about: 'Mark a finish with a broad golden band over short grass.',
      colors: ['#ffc837', '#99601e', '#fff278'], params: { width: 0.22, height: 0.65, drawTime: 0.25 },
    },
    dew: {
      about: 'Draw a fine silver line slowly through tall wet grass.',
      colors: ['#51e6bd', '#136254', '#b0f2ff'], params: { width: 0.09, height: 1.48, drawTime: 0.57 },
    },
    beacon: {
      about: 'Use a large violet glint to mark a short checkpoint.',
      colors: ['#cd74ff', '#573197', '#ff94d4'], params: { span: 4, count: 22, gleam: 0.8 },
    },
    seagrass: {
      about: 'A cyan glint travels slowly through a meadow of tall, bending seagrass.',
      colors: ['#128fb9', '#082e6a', '#22d5ae', '#bbffff'], speed: 0.72,
      params: { height: 1.78, count: 37, bend: 0.85, width: 0.11, drawTime: 0.56, gleam: 0.77 },
    },
    meadowShade: {
      about: 'A broad shadow sweeps from left to right across a strip of sunlit grass.',
      colors: ['#93c638', '#689532', '#b7d956'], glow: 0, speed: 0.55, intensity: 1.55,
      params: { span: 7.4, height: 1.26, count: 48, bend: 0.58, drawTime: 0.58, width: 0.23 },
      parts: {
        glint: { off: true }, stripe: { off: true },
        border: { size: 2.4, colors: ['#133732', '#214836', '#163f35'] },
      },
    },
    streetLights: {
      about: 'A distant row of amber streetlights switches on along the road at dusk.',
      params: { span: 7.2, width: 0.23, drawTime: 0.27 }, speed: 0.6, glow: 1.65, intensity: 1.7,
      parts: {
        grass: { off: true }, glint: { off: true },
        border: { size: 1.55, colors: [
          { at: 0.06, color: '#010102' }, { at: 0.125, color: '#ff9129' }, { at: 0.19, color: '#010102' },
          { at: 0.31, color: '#010102' }, { at: 0.375, color: '#ff9129' }, { at: 0.44, color: '#010102' },
          { at: 0.56, color: '#010102' }, { at: 0.625, color: '#ff9129' }, { at: 0.69, color: '#010102' },
          { at: 0.81, color: '#010102' }, { at: 0.875, color: '#ff9129' }, { at: 0.94, color: '#010102' },
        ] },
        stripe: { colors: [
          { at: 0.06, color: '#010102' }, { at: 0.125, color: '#fff5bc' }, { at: 0.19, color: '#010102' },
          { at: 0.31, color: '#010102' }, { at: 0.375, color: '#fff5bc' }, { at: 0.44, color: '#010102' },
          { at: 0.56, color: '#010102' }, { at: 0.625, color: '#fff5bc' }, { at: 0.69, color: '#010102' },
          { at: 0.81, color: '#010102' }, { at: 0.875, color: '#fff5bc' }, { at: 0.94, color: '#010102' },
        ] },
      },
    },
    blueLights: {
      about: 'A row of blue lights comes on from left to right.',
      params: { width: 0.23, span: 6.4 }, glow: 1.6,
      parts: {
        grass: { off: true }, stripe: { off: true }, glint: { off: true },
        border: { colors: [
          { at: 0.06, color: '#041139' }, { at: 0.125, color: '#37aaff' }, { at: 0.19, color: '#041139' },
          { at: 0.31, color: '#041139' }, { at: 0.375, color: '#37aaff' }, { at: 0.44, color: '#041139' },
          { at: 0.56, color: '#041139' }, { at: 0.625, color: '#37aaff' }, { at: 0.69, color: '#041139' },
          { at: 0.81, color: '#041139' }, { at: 0.875, color: '#37aaff' }, { at: 0.94, color: '#041139' },
        ] },
      },
    },
  },
  build: fx => trace(fx, false),
  reduced: fx => trace(fx, true),
});
