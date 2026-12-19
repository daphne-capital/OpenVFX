import { defineEffect, ease } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { hallwayCone, pocketTorch } from '../../shapes/hallway-flashlight-flicker.ts';

const turn = 2 * Math.PI;

// A loose contact opens abruptly, stays open, then takes a little longer to seat.
function dropout(u: number, start: number, gap: number): number {
  const t = u - start;
  if (t <= 0 || t >= gap + 0.032) return 0;
  return ease.smooth(Math.min(1, t / 0.013, (gap + 0.032 - t) / 0.032));
}

export default defineEffect({
  id: 'light.hallway-flashlight-flicker',
  title: 'Hallway flashlight flicker',
  category: 'light',
  use: 'Place at a handheld flashlight lens facing down a corridor to show a failing battery cutting the beam in and out.',
  find: {
    en: ['flashlight flicker in hallway', 'flickering flashlight beam', 'dying battery torch', 'handheld light cutting out', 'unsteady corridor flashlight'],
    zh: ['走廊里闪烁的手电筒', '手电筒忽明忽暗', '手电筒电量不足', '摇晃的手电光束'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 3, release: 0.36,
  extent: 3.1, center: [1.65, 0], extentMax: 5.75,
  kind: 'lightcast', objects: ['torch'],
  params: {
    reach: { default: 4.15, min: 2.9, max: 5.55, about: 'Distance from the lens to the far wall.' },
    spread: { default: 0.24, min: 0.13, max: 0.33, about: 'Radius of the spill per unit of throw.' },
    focus: { default: 0.42, min: 0.18, max: 0.78, about: 'Fraction of the beam occupied by the bright central lobe.' },
    sway: { default: 0.19, min: 0.045, max: 0.32, about: 'Angular excursion of the wrist in radians.' },
    outage: { default: 0.19, min: 0.09, max: 0.27, about: 'Seconds without contact on the longest interruption.' },
    depth: { default: 1, min: 0.35, max: 1, about: 'Fraction of power lost when the battery slips.' },
    lens: { default: 0.17, min: 0.12, max: 0.23, about: 'Radius of the lens and scale of the torch body.' },
    pool: { default: 0.32, min: 0.18, max: 0.54, about: 'Foreshortening of the oval cast on the wall.' },
  },
  variants: {
    lastCell: { about: 'A short amber throw with prolonged blackouts for a nearly dead battery.',
      colors: ['#ffc268', '#af4c31', '#ff963b', '#fff5cb'], params: { reach: 2.95, depth: 1, outage: 0.27, spread: 0.29 } },
    search: { about: 'A tight long-range beam that trembles as it searches the far end of a passage.',
      params: { reach: 5.4, spread: 0.13, focus: 0.23, sway: 0.3, outage: 0.12 }, colors: '#b7e1ff' },
    flood: { about: 'Broad soft spill with shallow dips for a close inspection of the walls.',
      params: { spread: 0.33, focus: 0.74, depth: 0.42, sway: 0.07, pool: 0.48 }, colors: '#a9ffd5' },
  },
  build(fx) {
    const { reach, spread, focus, sway, outage, depth, lens, pool } = fx.p as
      Record<'reach' | 'spread' | 'focus' | 'sway' | 'outage' | 'depth' | 'lens' | 'pool', number>;
    const phase = fx.rand.angle();
    const slip = fx.rand.range(-0.016, 0.016);
    const calm = fx.reduced;
    const soft = fx.look.edge > 0.2;
    const gap = outage / fx.duration;
    const power = (u: number) => {
      if (calm) return 0.92 + 0.08 * Math.cos(turn * u + phase);
      const loss = dropout(u, 0.15 + slip, 0.52 * gap) + 0.76 * dropout(u, 0.3, 0.45 * gap)
        + dropout(u, 0.625 - slip, gap) + 0.58 * dropout(u, 0.82, 0.36 * gap);
      return (1 - depth * loss) * (0.97 + 0.03 * Math.sin(turn * 5 * u + phase));
    };
    const aim = (u: number) => sway * (calm ? 0.14 : 1) * (0.68 * Math.sin(turn * u + phase)
      + 0.24 * Math.sin(turn * 3 * u - phase) + (calm ? 0 : 0.08 * Math.sin(turn * 9 * u + phase)));
    const point = (u: number, distance: number): Vec2 => [distance * Math.cos(aim(u)), distance * Math.sin(aim(u))];
    const wall = (u: number): Vec2 => point(u, reach);
    const radius = reach * spread;
    const strength = Math.sqrt(fx.intensity);
    const shut = (u: number) => 1 - ease.smooth(Math.min(1, u / 0.76));
    const close = { size: shut };
    const beamShut = (u: number) => 1 - ease.smooth(Math.min(1, u / 0.53));
    const lit = (u: number) => soft ? Math.sqrt(power(u)) : power(u);
    const cast = (u: number) => radius * lit(u) * (0.8 + 0.2 * strength);

    if (soft) {
      fx.shape(glow, { name: 'spill', pos: wall, size: [u => cast(u) * pool * 1.8, u => cast(u) * 1.55],
        color: 'primary', color2: 'accent', alpha: u => 0.54 * power(u), glow: 0.72, close });
    }
    fx.shape(hallwayCone, {
      name: 'beam', pos: u => point(u, reach * 0.54), rot: aim,
      size: [reach / 1.78, u => cast(u) / 0.78], color: 'primary', color2: 'secondary', color3: 'core',
      glow: 0.54, p: { focus, charge: power, phase, aperture: 1 },
      close: { alpha: shut, p: { aperture: beamShut, charge: beamShut } },
    });
    fx.shape(disc, {
      name: 'spill', pos: wall, size: [u => cast(u) * pool * 1.28, u => cast(u) * 1.52],
      color: 'accent', color2: 'primary', glow: 0.52, alpha: soft ? power : 1,
      p: { radius: 0.65, hole: -1, bloom: 0 }, close,
    });
    const hot = (u: number) => cast(u) * (0.35 + 0.78 * focus);
    fx.shape(disc, {
      name: 'spot', pos: wall, size: [u => hot(u) * pool, hot], color: 'primary', color2: 'core',
      alpha: soft ? power : 1, glow: 0.84, p: { radius: 0.64, hole: -1, bloom: 0 }, close,
    });
    fx.shape(pocketTorch, {
      name: 'torch', pos: u => point(u, -3.1 * lens), rot: aim, size: [3.3 * lens, 1.38 * lens],
      color: 'primary', color2: 'secondary', color3: 'accent', close,
    });
    if (soft) {
      fx.shape(glow, { name: 'lens', size: u => 3.7 * lens * lit(u), color: 'primary', color2: 'core',
        alpha: u => 0.7 * power(u), glow: 1, close });
    }
    fx.shape(disc, { name: 'lens', rot: aim, size: [u => lens * 0.74 * lit(u), u => 1.8 * lens * lit(u)],
      color: 'accent', color2: 'core', glow: 1, p: { radius: 0.64, hole: -1, bloom: 0 }, close });
    fx.sound('hit', { volume: 0.16, pitch: 1.8 });
  },
});
