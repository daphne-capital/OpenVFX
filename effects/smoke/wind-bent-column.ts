import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { shearPuff } from '../../shapes/shear-puff.ts';

type Controls = 'height' | 'reach' | 'width' | 'gust' | 'curl' | 'count' | 'shear';

function smooth(t: number): number {
  const v = Math.min(1, Math.max(0, t));
  return v * v * (3 - 2 * v);
}

function column(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { height, reach, width, gust, curl, count, shear } = fx.p as Record<Controls, number>;
    const phase = fx.rand.range(0, TAU);
    const soft = fx.look.edge > 0.2;
    const breadth = width * Math.pow(fx.intensity, 0.28);
    const drift = reach + 0.15 * fx.look.wind;
    const rise = height * fx.look.gravity + 0.15 * fx.look.lift;
    const roll = calm ? 0.22 : 1;
    const parcels = Math.round(count * Math.pow(fx.intensity, 0.13));

    // Interleave the two rows by half a pitch so the stem stays joined as rolls pass.
    for (const part of ['bank', 'column', 'wisps'] as const) {
      const wisp = part === 'wisps';
      const bank = part === 'bank';
      const n = wisp ? 3 : parcels;
      for (let i = 0; i < n; i++) {
        const start = (i + (bank ? 0.25 : 0.75) + fx.rand.range(-0.04, 0.04)) / n;
        const salt = fx.rand.range(0, 27);
        const side = fx.rand.range(-1, 1);
        const spread = breadth * (wisp ? Math.sign(side) * (0.52 + Math.abs(side) * 0.52) : side * 0.22);
        const radius = breadth * fx.rand.range(0.88, 1.16) * (bank ? 1.28 : wisp ? 0.49 : 1);
        const age = (u: number) => calm ? start : (start + u) % 1;
        const size = (u: number) => {
          const a = age(u);
          const enter = smooth(a / (wisp ? 0.38 : 0.035));
          const leave = 1 - smooth((a - 0.74) / 0.26);
          return radius * (0.57 + 0.62 * smooth(a / 0.78)) * enter * leave;
        };
        const finish = bank ? 0.54 : wisp ? 0.8 : 0.62;
        fx.shape(shearPuff, {
          name: part,
          pos: u => {
            const a = age(u);
            const wave = phase + TAU * (u - a * 0.72);
            const bend = Math.pow(a, shear);
            const eddy = Math.sin(a * 12 + salt + TAU * u) * curl * roll;
            const offset = (spread + eddy) * (0.2 + 0.8 * a);
            const x = drift * bend * (1 + gust * roll * Math.sin(wave)) + offset * (1 - a);
            const climb = 1 - (1 - a) ** 3 * (1 + 1.9 * a);
            const y = rise * climb + a * (offset + gust * roll * Math.cos(wave) * 1.8);
            return [x, y];
          },
          size: [u => size(u) * (1 + 0.64 * age(u)), u => size(u) * (1.86 - 1.04 * age(u))],
          color: bank ? 'secondary' : 'primary', color2: bank ? 'primary' : 'secondary', color3: 'accent',
          alpha: soft ? (wisp ? 0.44 : bank ? 0.56 : 0.81) : 1, glow: 0,
          p: {
            salt, ash: fx.recoloured(part) || fx.look.element ? 0 : 0.82,
            roll: u => side * (age(u) * 2.8 + curl * roll * Math.sin(TAU * u + salt)),
            fray: u => (wisp ? 0.24 : 0.04) + 0.65 * smooth((age(u) - 0.61) / 0.39),
          },
          close: { size: keys([0, 1], [finish * 0.38, 0.84], [finish, 0]) },
        });
      }
    }
    fx.sound('whoosh', { loop: true, pitch: 0.58, volume: 0.16 + gust * 0.48 });
  };
}

export default defineEffect({
  id: 'smoke.wind-bent-column',
  title: 'Smoke column bending in wind',
  category: 'smoke', kind: 'vapour', objects: [],
  use: 'Place at a chimney mouth or smouldering wreck for a rising plume that turns into a long windblown bank.',
  find: {
    en: ['smoke column bending in wind', 'windblown chimney smoke', 'crosswind plume', 'smoke curling sideways', 'bent smokestack trail'],
    zh: ['随风弯曲的烟柱', '烟囱冒烟', '横风吹散浓烟', '向一侧飘的烟羽'],
  },
  events: ['fire.burn'], timing: 'loop', duration: 4, release: 1.2,
  center: [2.1, 2.15], extent: 3.35, extentMax: 5.4,
  params: {
    height: { default: 4.1, min: 2.8, max: 5, about: 'How high the plume rises before it levels out.' },
    reach: { default: 4.6, min: 2.8, max: 5.9, about: 'Downwind distance travelled by the last wisps.' },
    width: { default: 0.93, min: 0.65, max: 1.22, about: 'Breadth of the rolling smoke lobes.' },
    gust: { default: 0.12, min: 0.035, max: 0.21, about: 'How far the wind surges and slackens in one cycle.' },
    curl: { default: 0.24, min: 0.06, max: 0.47, about: 'Strength of the small eddies folding back on the plume.' },
    count: { default: 5, min: 4, max: 6, about: 'Number of rolls in each interleaved row of smoke.' },
    shear: { default: 2.2, min: 1.55, max: 3.1, about: 'Higher values keep the stem upright longer before it turns.' },
  },
  variants: {
    gale: { about: 'Strong gusts flatten the column into a low fast streamer.', speed: 1.45, params: { height: 2.85, reach: 5.85, shear: 1.6, gust: 0.19 } },
    chimney: { about: 'A narrow pale thread rises above the rooftops in a light breeze.', colors: ['#abb8c6', '#697789', '#edece4'], params: { width: 0.66, height: 4.85, reach: 3, curl: 0.09 }, speed: 0.73 },
    oilFire: { about: 'Dense soot with a warm brown underside rolls away from a burning wreck.', colors: ['#635b5a', '#302930', '#ac886d'], params: { width: 1.2, count: 6, curl: 0.43, shear: 2.8 } },
  },
  build: column(false),
  reduced: column(true),
});
