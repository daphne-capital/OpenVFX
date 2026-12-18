import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { axialGlare, coatedPupil } from '../../shapes/vertical-lens-flare-ghosts.ts';

type Control = 'count' | 'reach' | 'radius' | 'split' | 'streak' | 'bloom' | 'persistence';

// Signed optical distances from the light, relative pupil radius, coating density.
// The large far reflection and its small companion belong to different surfaces.
const reflections = [
  [-0.91, 1, 0.17], [0.62, 0.61, 0.26], [-0.43, 0.55, 0.33],
  [-0.25, 0.24, 0.46], [0.31, 0.29, 0.42], [-0.68, 0.32, 0.29],
  [0.78, 0.18, 0.38], [-0.52, 0.19, 0.48],
] as const;

function optics(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { count, reach, radius, split, streak, bloom, persistence } = fx.p as Record<Control, number>;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const tilt = fx.rand.range(-0.27, 0.27);
    const exposure = keys([0, 0], [0.12, 1], [0.31, 0.9], [0.58, 0.6], [0.94, 0], [1, 0]);
    const pulse = (u: number) => calm ? 0.82 : 0.55 + 0.45 * exposure(u);
    const lamp = bloom * k;
    const dur = 0.96 * persistence;

    if (!flat) {
      fx.shape(glow, { name: 'bloom', dur, size: u => lamp * 1.55 * pulse(u),
        color: 'primary', color2: 'core', glow: 0.86, alpha: u => 0.84 * exposure(u) });
    } else {
      fx.shape(coatedPupil, { name: 'bloom', dur, size: u => lamp * 0.71 * 1.32 * pulse(u),
        color: 'secondary', color2: 'primary', color3: 'accent', rot: tilt,
        p: { split: 0.15, veil: 0.35 }, alpha: exposure });
    }
    fx.shape(axialGlare, { name: 'spike', dur, size: [u => lamp * 0.23 * pulse(u), u => streak * k * pulse(u)],
      color: 'primary', color2: 'core', p: { waist: flat ? 0.32 : 0.18 }, alpha: exposure, glow: 0.85 });
    fx.shape(axialGlare, { name: 'crossbar', dur: dur * 0.85, rot: Math.PI / 2,
      size: [u => lamp * 0.18 * pulse(u), u => lamp * 1.22 * pulse(u)],
      color: 'accent', color2: 'core', p: { waist: 0.24 }, alpha: exposure, glow: 0.73 });

    for (let i = 0; i < Math.round(count); ++i) {
      const [distance, ratio, veil] = reflections[i]!;
      const y = distance * reach * k * fx.rand.range(0.965, 1.035);
      const r = 1.32 * radius * ratio * k * fx.rand.range(0.92, 1.08);
      const phase = Math.abs(distance);
      const at = calm ? 0 : 0.025 + 0.095 * phase;
      const envelope = keys([0, 0], [0.16, 1], [0.39, 0.86], [0.67, 0.52], [0.96, 0], [1, 0]);
      const travel = (u: number) => calm ? 1 : 0.54 + 0.46 * ease.outCubic(Math.min(1, u * 2.3)) - 0.15 * u * u;
      fx.shape(coatedPupil, {
        name: ratio > 0.5 ? 'ghosts' : 'satellites', at, dur: (0.85 + 0.1 * phase) * persistence,
        pos: u => [0, y * travel(u)],
        size: u => r * (calm ? 1 : 0.83 + 0.17 * Math.sin(Math.PI * u)) * (flat ? 1 - u ** 5 : 1),
        rot: tilt + (y < 0 ? 0 : Math.PI), p: { split, veil },
        color: i % 2 ? 'accent' : 'secondary', color2: i % 2 ? 'secondary' : 'primary', color3: 'accent',
        glow: 0.47, alpha: u => envelope(u) * (flat ? 1 : 0.9),
      });
    }
    fx.shape(disc, { name: 'source', dur, size: u => lamp * 0.4 * pulse(u),
      p: { hole: -0.2, radius: 0.57, bloom: 0.4 }, color: 'primary', color2: 'core', alpha: exposure, glow: 0.8 });
    fx.sound('sparkle', { volume: 0.31, pitch: 1.24 });
  };
}

export default defineEffect({
  id: 'light.vertical-lens-flare-ghosts', title: 'Vertical lens flare ghosts', category: 'light',
  use: 'Place on a light catching the camera to send paired lens reflections straight above and below the glare.',
  find: {
    en: ['vertical lens flare ghosts', 'upright optical flare', 'stacked lens reflections', 'vertical diffraction spike', 'lens ghost column'],
    zh: ['垂直镜头光晕', '竖向镜头鬼影', '上下排列的光斑', '纵向镜头炫光'],
  },
  events: ['pickup.gem', 'pickup.powerup'], timing: 'once', duration: 1.1, elemental: true,
  extent: 2.55, extentMax: 3.55, center: [0, -0.28], kind: 'glow', objects: [],
  params: {
    count: { default: 6, min: 4, max: 8, about: 'Number of reflected pupils along the vertical axis.' },
    reach: { default: 2.3, min: 1.65, max: 3.1, about: 'Distance scale of the ghost train in units.' },
    radius: { default: 0.66, min: 0.43, max: 0.94, about: 'Half-size of the broadest lens reflection.' },
    split: { default: 0.13, min: 0.045, max: 0.29, about: 'Separation between the two coloured rims of a ghost.' },
    streak: { default: 1.74, min: 0.85, max: 2.8, about: 'Length of each vertical diffraction spike in units.' },
    bloom: { default: 0.93, min: 0.58, max: 1.36, about: 'Radius scale of the lamp glare and crossbar.' },
    persistence: { default: 1, min: 0.62, max: 1.04, about: 'Fractional exposure time before the reflections disappear.' },
  },
  variants: {
    pinLight: { about: 'A brisk pinpoint glint with four close reflections for a small lamp.',
      colors: ['#1f9eb2', '#573eb8', '#d63f8a'],
      params: { count: 4, bloom: 0.76, reach: 1.85, radius: 0.64, split: 0.19, persistence: 0.87 }, speed: 1.2 },
    blueGlass: { about: 'A long blue diffraction spike splits into eight tight blue and violet reflections.',
      colors: ['#64caff', '#675fff', '#9fffea'], params: { count: 8, streak: 2.7, reach: 3, radius: 0.58, split: 0.07 } },
    sunset: { about: 'Broad amber crescents linger after a low sun catches the lens.',
      colors: ['#ff873d', '#d5425b', '#ffe772'], params: { radius: 0.9, split: 0.26, bloom: 1.28, streak: 1 }, speed: 0.75 },
  },
  build: optics(false), reduced: optics(true),
});
