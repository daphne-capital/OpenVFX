import { defineEffect, ease, fade } from '../../core/index.ts';
import { boardLight } from '../../shapes/board-light.ts';

export default defineEffect({
  id: 'light.floorboard-ring',
  title: 'Faint light ring along boards',
  category: 'light',
  kind: 'rings',
  objects: ['boards'],
  use: 'Place at a quiet footfall on a timber floor to catch a circle of light in the grain and along the edges of the boards.',
  find: {
    en: ['faint light ring along boards', 'soft halo across floorboards', 'wooden deck footstep glow', 'light catching plank seams'],
    zh: ['沿木板的微弱光环', '木地板上的光圈', '踏过甲板的微光', '板缝反光'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.25,
  extent: 1.85,
  extentMax: 3.6,
  elemental: true,
  params: {
    radius: { default: 1.2, min: 0.8, max: 1.65, about: 'Final radius of the ring on the floor.' },
    boards: { default: 5, min: 3, max: 8, about: 'Number of plank widths across the light circle.' },
    gap: { default: 0.014, min: 0.007, max: 0.032, about: 'Half the open seam between planks as a share of the light patch.' },
    width: { default: 0.026, min: 0.016, max: 0.048, about: 'Thickness of the luminous rim relative to the patch.' },
    reach: { default: 0.2, min: 0.09, max: 0.27, about: 'Length of the glints along each bevel.' },
    settle: { default: 0.56, min: 0.32, max: 0.82, about: 'Fraction of the pulse spent spreading into the grain.' },
    angle: { default: 0.12, min: -0.65, max: 0.65, about: 'Direction of the floorboards in radians.' },
  },
  variants: {
    moonDeck: { about: 'Cool moonlight settles slowly across wide deck boards.', colors: ['#81bfff', '#42509f', '#a1f5ff'], params: { boards: 3, settle: 0.81, reach: 0.26 }, speed: 0.78 },
    warmStep: { about: 'A small amber ring catches narrow boards under a quick step.', colors: ['#ffc580', '#ab5c39', '#ffed94'], params: { radius: 0.86, boards: 7, width: 0.035, settle: 0.35 }, speed: 1.35 },
    splitPlanks: { about: 'Broad strokes break at the deep seams of a slanted walkway.', params: { gap: 0.031, angle: -0.52, width: 0.042, reach: 0.13, radius: 1.52 } },
  },
  build(fx) {
    const { radius, boards, gap, width, reach, settle, angle } = fx.p;
    const size = radius * 1.54 * Math.sqrt(fx.intensity);
    const pitch = 1.3 / boards;
    const spread = (u: number) => 0.44 + 0.21 * ease.outCubic(Math.min(1, u / settle));
    const envelope = fade(0.2, 0.52);
    const shared = { pitch, gap, radius: spread, reach };
    const grainLight = (u: number) => envelope(u) * Math.min(1, Math.max(0, (0.79 - u) * 5));
    const flat = fx.look.solid > 0;
    fx.shape(boardLight, {
      name: 'boards', space: 'ground', size, rot: angle, dur: 1.16,
      color: 'secondary', color2: 'primary', glow: 0,
      p: { ...shared, pass: 0, strength: grainLight, width },
      alpha: flat ? 1 : u => 0.75 * grainLight(u),
    });
    fx.shape(boardLight, {
      name: 'ring', space: 'ground', size, rot: angle, dur: 1.16,
      color: 'primary', color2: 'accent', color3: 'core', glow: 0.46,
      p: { ...shared, pass: 1, width, phase: u => 1.35 * u,
        strength: u => flat ? Math.max(0, Math.min(1, (0.81 - u) * 4.5)) : 1 },
      alpha: u => (flat ? 1 : 0.84) * envelope(u),
    });
    fx.shape(boardLight, {
      name: 'reflections', space: 'ground', size, rot: angle, dur: 1.16,
      color: 'core', color2: 'accent', glow: 0.32,
      p: { ...shared, pass: 2, width: width * 0.82, reach: u => reach * (0.2 + 0.8 * envelope(u)) },
      alpha: fade(0.34, 0.47),
    });
    fx.sound('hit', { volume: 0.14 });
  },
});
