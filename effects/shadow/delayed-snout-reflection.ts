import { defineEffect, ease } from '../../core/index.ts';
import { changelingProfile, lookingGlass } from '../../shapes/delayed-snout-reflection.ts';

const duration = 3.2;
const smooth = (x: number) => ease.smooth(Math.max(0, Math.min(1, x)));

export default defineEffect({
  id: 'shadow.delayed-snout-reflection', title: 'Delayed reflection grows a snout', category: 'shadow',
  use: 'Place between a visitor and a haunted mirror when their reflection mimics a nod too late and turns feral.',
  find: {
    en: ['delayed reflection grows a snout', 'lagging mirror double', 'mirror face turns into a wolf', 'reflection sprouts a muzzle', 'haunted looking glass'],
    zh: ['镜中倒影慢半拍长出兽吻', '镜像延迟', '镜中人变狼', '倒影长出长鼻子', '诡异的镜子'],
  },
  events: ['spell.cast'], timing: 'once', duration, kind: 'figure', objects: ['visitor', 'mirror'],
  extent: 2.75, extentMax: 3.3,
  params: {
    size: { default: 1.52, min: 1.18, max: 1.8, about: 'Scale of both portraits and their looking glass in world units.' },
    lag: { default: 0.45, min: 0.22, max: 0.69, about: 'Seconds before the double copies the nod and blink.' },
    nod: { default: 0.29, min: 0.12, max: 0.42, about: 'Pitch of the curious forward nod in radians.' },
    reach: { default: 0.4, min: 0.24, max: 0.46, about: 'Extra length of the snout relative to the portrait scale.' },
    depth: { default: 0.145, min: 0.104, max: 0.19, about: 'Half thickness of the muzzle relative to the portrait scale.' },
    change: { default: 0.73, min: 0.38, max: 1.08, about: 'Seconds for the reflected nose and jaw to grow.' },
    bevel: { default: 0.073, min: 0.036, max: 0.13, about: 'Width of the faceted border in mirror radii.' },
    flutes: { default: 18, min: 8, max: 32, about: 'Number of scalloped highlights cut into the rim.' },
  },
  variants: {
    wolf: { about: 'A long silver muzzle lunges from a blue glass with a thin rim.',
      colors: ['#86ccfb', '#475fa6', '#edfcff'], params: { reach: 0.46, depth: 0.122, change: 0.39, bevel: 0.04, nod: 0.39 } },
    boar: { about: 'A heavy blunt snout emerges slowly in a thick bronze mirror.',
      colors: ['#faab56', '#983c50', '#ffe9a3'], params: { reach: 0.245, depth: 0.19, change: 1, bevel: 0.127, flutes: 9 } },
    lateEcho: { about: 'A small violet hand mirror answers a deep nod after a long pause.',
      colors: ['#dca8ff', '#674bb7', '#ffb3c6'], params: { size: 1.19, lag: 0.68, nod: 0.42, flutes: 30 }, speed: 0.83 },
  },
  build(fx) {
    const { size, lag, nod, reach, depth, change, bevel, flutes } = fx.p as Record<
      'size' | 'lag' | 'nod' | 'reach' | 'depth' | 'change' | 'bevel' | 'flutes', number>;
    const scale = size * Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const forelock = fx.rand.range(0.015, 0.145);
    const shift = fx.rand.range(-0.06, 0.06);
    const start = 0.86 + lag;
    const frame = (u: number) => scale * smooth(u / 0.14) * smooth((0.975 - u) / 0.19);
    const portrait = (u: number) => scale * smooth((u - 0.035) / 0.13) * smooth((0.95 - u) / 0.16);
    const bend = (t: number) => smooth((t - 0.48) / 0.38) - smooth((t - 0.93) / 0.44)
      - 0.53 * smooth((t - 1.55) / 0.27) + 0.53 * smooth((t - 2.03) / 0.44);
    fx.shape(lookingGlass, {
      name: 'mirror', dur: duration, pos: u => [0.57 * frame(u), 0], size: [frame, u => 1.24 * frame(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { bevel, flutes: Math.round(flutes), shine: u => shift + (calm ? -0.53 : 1.26 - 2.52 * smooth((u - 0.08) / 0.7)) },
    });
    for (const side of [1, -1]) {
      const reflected = side < 0;
      const time = (u: number) => u * duration - (reflected ? lag : 0);
      const lean = (u: number) => (calm ? 0.22 : 1) * nod * bend(time(u));
      fx.shape(changelingProfile, {
        name: reflected ? 'reflection' : 'visitor', dur: duration, size: portrait,
        pos: u => [side * ((reflected ? -0.71 : -1.015) + 0.27 * lean(u)) * portrait(u), -0.31 * lean(u) * portrait(u)],
        rot: u => -side * lean(u), color: reflected ? 'accent' : 'primary', color2: 'secondary', color3: 'core', glow: 0,
        p: { side, reach, depth, forelock,
          lid: u => 0.12 + 0.88 * smooth(Math.abs(time(u) - 0.91) / 0.134),
          grow: u => reflected ? smooth((duration * u - start) / change) : 0 },
      });
    }
    fx.sound('hit', { at: start + change * 0.63, volume: 0.38, pitch: 0.65 });
  },
});
