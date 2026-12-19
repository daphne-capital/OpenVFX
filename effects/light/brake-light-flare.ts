import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { stopBloom, stopFlare, stopLens } from '../../shapes/light-brake-light-flare.ts';

export default defineEffect({
  id: 'light.brake-light-flare',
  title: 'Brake light flare',
  category: 'light',
  use: 'Play over each rear lamp as a vehicle brakes at a checkpoint, with objects off for an existing lens.',
  find: {
    en: ['brake light flare', 'red tail light bloom', 'rear brake lamp lights up', 'car braking', 'LED stop light flash'],
    zh: ['刹车灯亮起', '红色尾灯辉光', '制动灯闪光', '汽车刹车', '后车灯光晕'],
  },
  events: ['checkpoint'],
  timing: 'once', duration: 0.84,
  extent: 1.9, extentMax: 2.65,
  kind: 'glow', objects: ['lens'],
  params: {
    span: { default: 1.08, min: 0.72, max: 1.32, about: 'Half span of the rear light assembly.' },
    depth: { default: 0.36, min: 0.23, max: 0.49, about: 'Half height of the lens and its LED bank.' },
    cells: { default: 7, min: 3, max: 11, about: 'Number of individual reflector cells.' },
    sweep: { default: 0.32, min: -0.28, max: 0.5, about: 'How far the ends of the lamp turn up.' },
    bloom: { default: 1.55, min: 1.17, max: 1.88, about: 'Spread of scattered light relative to the lens.' },
    reach: { default: 1.82, min: 1.12, max: 2.6, about: 'Half length of the flare across the lamp.' },
    snap: { default: 0.1, min: 0.055, max: 0.23, about: 'Seconds from brake contact to peak glare.' },
  },
  variants: {
    highMount: { about: 'A slim strip of closely spaced LEDs for a high centre stop lamp.',
      params: { span: 1.32, depth: 0.23, sweep: 0, cells: 11, bloom: 1.2, reach: 1.5 } },
    hardStop: { about: 'A broad, sudden flash for emergency braking in the rain.',
      params: { reach: 2.6, snap: 0.06, bloom: 1.88, depth: 0.47, cells: 5 }, speed: 1.25 },
    vintage: { about: 'Three large reflectors warm up slowly behind a compact lens.',
      params: { span: 0.75, depth: 0.49, cells: 3, sweep: -0.2, snap: 0.22, reach: 1.14 }, speed: 0.8 },
  },
  build(fx) {
    const { span, depth, cells, sweep, bloom, reach, snap } = fx.p as Record<
      'span' | 'depth' | 'cells' | 'sweep' | 'bloom' | 'reach' | 'snap', number>;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const focus = fx.rand.range(-0.34, 0.34);
    const thickness = fx.rand.range(0.84, 1.16);
    const peak = snap / fx.duration;
    const power = (u: number) => ease.outCubic(clamp01(u / peak)) *
      (1 - 0.41 * ease.smooth(clamp01((u - peak) / 0.32))) * (1 - ease.smooth(clamp01((u - 0.62) / 0.3)));
    const off = keys([0, 1], [0.62, 1], [0.79, 0.56], [0.91, 0]);
    const width = (u: number) => k * span * (flat ? Math.sqrt(off(u)) : 1);
    const height = (u: number) => k * depth * (flat ? off(u) : 1);
    const red = 'bad';
    fx.shape(stopBloom, {
      name: 'spill', dur: fx.duration,
      size: [u => width(u) * bloom * (0.68 + 0.32 * power(u)), u => height(u) * bloom * (1.2 + 0.82 * power(u))],
      color: red, color2: fx.recoloured('spill') ? 'secondary' : red,
      glow: 0.68, alpha: flat ? 1 : u => 0.94 * power(u), p: { power, focus: focus / bloom },
    });
    fx.light({ name: 'spill', dur: fx.duration, color: red, radius: span * bloom, intensity: u => k * 1.25 * power(u) });
    const glass = { cells: Math.round(cells), sweep, power, focus };
    fx.shape(stopLens, {
      name: 'lens', dur: fx.duration, size: [width, height],
      color: fx.recoloured('lens') ? 'secondary' : red, color2: red, color3: 'core',
      glow: 0.04, alpha: flat ? 1 : off, p: glass,
    });
    fx.shape(stopLens, {
      name: 'diodes', dur: fx.duration, size: [width, height],
      color: fx.recoloured('diodes') ? 'accent' : red, color2: red, color3: 'core',
      glow: 0.46, alpha: flat ? 1 : u => off(u) * (0.3 + 0.7 * power(u)), p: { ...glass, emit: 1 },
    });
    const glare = (u: number) => ease.outCubic(clamp01(u / peak)) * (1 - ease.out(clamp01((u - peak) / 0.48)));
    fx.shape(stopFlare, {
      name: 'flare', dur: fx.duration,
      size: [u => reach * k * glare(u), u => k * depth * 2.25 * glare(u)],
      color: fx.recoloured('flare') ? 'primary' : red, color2: 'core',
      glow: 0.8, alpha: flat ? 1 : u => 0.9 * glare(u), p: { thickness, focus: focus * span / reach },
    });
    fx.sound('hit', { volume: 0.13 });
  },
});
