import { clamp01, defineEffect, type Fx } from '../../core/index.ts';
import { lastDaylight, settingDisc, spoonProfile } from '../../shapes/shadow-dusk-spoon.ts';

type Controls = 'reach' | 'angle' | 'bowl' | 'grip' | 'sunSize' | 'streaks' | 'sundown' | 'tilt';

function twilight(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const dur = fx.duration;
  const slant = p.tilt + (fx.rand.next() - 0.5) * 0.09;
  const smooth = (t: number) => { const v = clamp01(t); return v * v * (3 - 2 * v); };
  const sunset = (u: number) => smooth((u - 0.04) / p.sundown);
  const size = (u: number) => k * smooth(u / 0.13) * (1 - smooth((u - 0.8) / 0.18));
  const sweep = (u: number) => calm ? 0.56 + 0.22 * sunset(u) : sunset(u);
  const direction = (u: number) => -Math.PI / 2 - p.angle + (sweep(u) - 0.5) * 0.19;
  const reach = (u: number) => (0.46 + (p.reach - 0.46) * sweep(u)) * size(u);

  fx.shape(lastDaylight, {
    name: 'lightPool', dur, pos: u => [(0.53 + 0.32 * sweep(u)) * size(u), -(0.28 + 0.38 * sweep(u)) * size(u)],
    size: [u => 2.52 * size(u), u => (1.38 - 0.10 * sunset(u)) * size(u)],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { dusk: sunset, grain: Math.round(p.streaks) },
  });
  fx.shape(settingDisc, {
    name: 'sun', dur, pos: u => [-0.98 * size(u), (0.92 - 0.44 * sweep(u)) * size(u)],
    size: u => p.sunSize * size(u), color: 'gold', color2: 'accent', color3: 'core', glow: 0.12,
    p: { sink: u => -0.76 + 1.68 * sunset(u) },
  });
  // The lower end of both profiles is at y = -0.78 in local space. Rotate around that point.
  fx.shape(spoonProfile, {
    name: 'shadow', dur, rot: direction,
    pos: u => [-0.78 * Math.sin(direction(u)) * reach(u), 0.78 * Math.cos(direction(u)) * reach(u)],
    size: [u => 1.28 * (1.05 + 0.26 * sweep(u)) * size(u), u => 1.28 * reach(u)],
    color: 'secondary', color2: 'accent', glow: 0,
    p: { bowl: p.bowl, grip: p.grip, cast: 1 },
  });
  fx.shape(spoonProfile, {
    name: 'spoon', dur, rot: slant,
    pos: u => [-0.78 * Math.sin(slant) * size(u), 0.78 * Math.cos(slant) * size(u)],
    size: u => 1.28 * size(u), color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: { bowl: p.bowl, grip: p.grip, shine: u => calm ? 0.48 : 0.96 - 2 * sunset(u), dusk: sunset },
  });
  fx.sound('sweep', { at: 0.04, pitch: 0.64, volume: 0.18 });
}

export default defineEffect({
  id: 'shadow.dusk-spoon',
  title: 'Stretching spoon shadow at dusk',
  category: 'shadow', kind: 'shadow', objects: ['spoon', 'sun'],
  use: 'Place at the foot of a spoon to mark time passing as the setting sun draws its shadow across the table.',
  find: {
    en: ['stretching spoon shadow dusk', 'long cutlery shadow', 'sunset time lapse', 'evening light fading on a table'],
    zh: ['黄昏勺影拉长', '夕阳下的汤匙', '傍晚渐暗的光线', '餐桌长影'],
  },
  events: ['level.complete'], timing: 'once', duration: 3.2,
  center: [0.58, 0.1], extent: 2.34, extentMax: 3.5,
  params: {
    reach: { default: 1.52, min: 0.94, max: 1.78, about: 'Half-length of the stretched shadow at nightfall.' },
    angle: { default: 0.43, min: 0.21, max: 0.68, about: 'Downward slant of the cast shadow in radians.' },
    bowl: { default: 0.21, min: 0.15, max: 0.26, about: 'Half-width of the spoon bowl and its silhouette.' },
    grip: { default: 0.055, min: 0.04, max: 0.081, about: 'Width at the flared end of the handle before beveling.' },
    sunSize: { default: 0.45, min: 0.29, max: 0.59, about: 'Radius of the setting sun above the light pool.' },
    streaks: { default: 5, min: 2, max: 9, about: 'Number of reflected streaks per half-height of sunlight.' },
    sundown: { default: 0.72, min: 0.44, max: 0.86, about: 'Fraction of the play spent lowering the sun.' },
    tilt: { default: -0.19, min: -0.41, max: 0.11, about: 'Lean of the spoon in radians about the end of its handle.' },
  },
  variants: {
    fadingLight: {
      about: 'A standalone lengthening shadow under a fading amber light for a change of scene.',
      parts: { spoon: { off: true }, sun: { off: true } }, colors: ['#ffb353', '#55407c', '#ffecac'],
      params: { angle: 0.25, reach: 1.69, sundown: 0.81, grip: 0.08 },
    },
    blueHour: {
      about: 'A slim spoon catches the last cold glint on a winter evening.',
      colors: ['#a1ccff', '#433581', '#82fff3'], params: { sunSize: 0.3, tilt: 0.09, grip: 0.041, streaks: 8 },
    },
    harvest: {
      about: 'An oversized copper sunset casts a short, steep shadow from a broad serving spoon.',
      colors: ['#ef7a37', '#80205c', '#ffd650'], params: { bowl: 0.26, reach: 1.01, angle: 0.63, sunSize: 0.58, streaks: 2 },
    },
  },
  build(fx) { twilight(fx, false); },
  reduced(fx) { twilight(fx, true); },
});
