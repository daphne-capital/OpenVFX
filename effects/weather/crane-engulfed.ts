import { defineEffect } from '../../core/index.ts';
import { squallBank, towerRig } from '../../shapes/crane-squall.ts';

function smooth(t: number) {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

export default defineEffect({
  id: 'weather.crane-engulfed',
  title: 'Dark cloud swallowing a crane',
  category: 'weather',
  use: 'Place at the middle of a tower crane as a squall swallows the construction site, or hide the rig to engulf your own scenery.',
  find: {
    en: ['dark cloud swallowing crane', 'storm rolls over tower crane', 'black smoke obscures construction site', 'industrial fog bank', 'crane disappears in thundercloud'],
    zh: ['乌云吞没塔吊', '风暴笼罩起重机', '黑烟遮蔽工地', '滚滚乌云'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 2.4,
  extent: 2.55,
  extentMax: 3.1,
  kind: 'vapour',
  objects: ['crane'],
  params: {
    radius: { default: 2.55, min: 2.25, max: 3.1, about: 'Half span of the incoming bank and its wind lines.' },
    loft: { default: 1, min: 0.85, max: 1.14, about: 'Height of the billowing cloud relative to its span.' },
    roll: { default: 0.085, min: 0.025, max: 0.15, about: 'Size of the curls breaking up the cloud edge.' },
    engulf: { default: 0.58, min: 0.43, max: 0.7, about: 'Fraction of the scene before the squall overtakes the crane.' },
    reach: { default: 1, min: 0.73, max: 1.12, about: 'Length of the working arm of the crane.' },
    cable: { default: 0.6, min: 0.32, max: 0.87, about: 'Drop of the hook beneath the jib.' },
    gusts: { default: 7, min: 3, max: 13, about: 'Number of wind streaks running along the front.' },
  },
  variants: {
    ash: { about: 'Low soot bank racing over a short jib during an industrial fire.', colors: ['#784634', '#342d42', '#ffae52'], params: { loft: 0.86, engulf: 0.43, reach: 0.78, gusts: 12 } },
    seaFog: { about: 'Slow blue fog curling around a long dockside hoist.', colors: ['#6596b8', '#2f476e', '#bfedff'], params: { roll: 0.035, cable: 0.85, engulf: 0.7, gusts: 3 }, speed: 0.73 },
    tempest: { about: 'A towering thunderhead with a ragged edge and a flurry of wind.', params: { radius: 3, loft: 1.12, roll: 0.145, gusts: 13 }, speed: 1.3 },
  },
  build(fx) {
    const { radius, loft, roll, engulf, reach, cable, gusts } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const dur = 2.4;
    const size = radius * k;
    const phase = fx.rand.range(0, 1) * Math.PI * 2;
    const advance = (u: number) => smooth((u - 0.04) / (engulf - 0.04));
    const ebb = (u: number) => 1 - smooth((u - 0.72) / 0.245);
    fx.shape(towerRig, {
      name: 'crane', dur, size: u => 0.77 * size * smooth(u / 0.095) * (1 - smooth((u - engulf * 0.85) / 0.12)),
      color: 'primary', color2: 'accent', color3: 'core', glow: 0,
      p: { reach, cable, sway: u => 0.11 * cable * Math.sin(13 * u + phase) },
    });
    fx.shape(squallBank, {
      name: 'cloud', dur, size: u => size * smooth(u / 0.13) * ebb(u),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { advance, turbulence: roll, loft, drift: u => 2.7 * u, shade: fx.recoloured('cloud') ? 0.89 : 0.22 },
    });
    const n = Math.max(1, Math.round(gusts * fx.intensity));
    for (let i = 0; i < n; i++) {
      const y = (fx.rand.range(0, 1) - 0.5) * 1.05;
      const start = 0.14 + 0.51 * i / n;
      const bend = fx.rand.range(0, 1) * 0.12 + 0.045;
      fx.ribbon({
        name: 'gusts', at: start * dur, dur: dur * (0.21 + fx.rand.range(0, 1) * 0.085),
        path: (s, u) => {
          const t = 0.70 * u + 0.30 * s;
          return [size * (1.68 * t - 0.84), size * (y + bend * Math.sin(5 * t + phase) - 0.12 * t)];
        },
        width: u => size * 0.032 * Math.sin(Math.PI * u), taper: s => Math.sin(Math.PI * s),
        color: i % 2 ? 'secondary' : 'primary', glow: 0.12,
      });
    }
    fx.sound('whoosh', { at: dur * engulf * 0.55 });
  },
});
