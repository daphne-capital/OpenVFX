import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { disc } from '../../shapes/basic.ts';
import { appleCrown, rollingApple, rollingTwig } from '../../shapes/rolling-fruit.ts';

type Control = 'radius' | 'travel' | 'spin' | 'width' | 'count' | 'linger' | 'leaf' | 'stick';
const duration = 1.65;
const smooth = (x: number) => ease.smooth(clamp01(x));

function roll(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { radius, travel, spin, width, count, linger, leaf, stick } = fx.p as Record<Control, number>;
    const k = Math.sqrt(fx.intensity);
    const wood = stick >= 0.5;
    const r = k * radius;
    const run = k * travel * (calm ? 0.72 : 1);
    const angle = fx.rand.range(-0.55, 0.55);
    const phase = fx.rand.range(0, 6.28);
    const enter = (u: number) => ease.out(clamp01(u / 0.11));
    const live = (u: number) => enter(u) * smooth((0.91 - u) / 0.2);
    const advance = (u: number) => {
      const t = clamp01((u - 0.04) / 0.72);
      const f = t * (1.37 - 0.37 * t);
      return calm ? 0.68 + f * 0.19 : f;
    };
    const x = (s: number) => (s - 0.5) * run;
    const turn = (u: number) => angle + spin * (advance(u) - advance(0)) * run / r * (calm ? 0.35 : wood ? 1.75 : 1);
    const atFoot = (u: number): [number, number] => [x(advance(u)), 0];
    const pos = (u: number): [number, number] => [x(advance(u)), live(u) * r * (wood ? 0.22 : 0.915 - 0.048 * Math.cos(2 * turn(u)))];
    const wet = (u: number) => enter(u) * smooth((0.93 - u) / 0.22);
    const tail = (u: number) => Math.max(0, advance(u) - linger * smooth((0.93 - u) / 0.23));
    const band = (u: number) => k * width * wet(u);
    const dye = fx.recoloured('juice') ? 'primary' : 'bad';
    const depth = fx.recoloured('juice') ? 'secondary' : 'bad';
    const fleck = fx.recoloured('beads') ? 'accent' : 'bad';
    const wave = (s: number) => 0.88 + 0.14 * Math.sin(24*s+phase) + 0.085 * Math.sin(57*s-phase);

    // Sample each edge at the same ground coordinates so the deposited juice never swims.
    const drying = (u: number) => wood && fx.look.solid === 0 ? 0.84 * smooth((0.91-u)/0.32) : 1;
    fx.ribbon({
      name: 'juice', space: 'ground', dur: duration, segments: 58, alpha: drying, head: advance, tail,
      path: s => [x(s), 0.023 * k * Math.sin(17*s+phase)],
      width: band, taper: s => wood ? Math.sqrt(s) : wave(s) * (0.54 + 0.46 * smooth(s / 0.11)),
      color: [depth, dye, dye], glow: 0,
    });
    fx.ribbon({
      name: 'juice', space: 'ground', dur: duration, head: advance, tail, segments: 46, alpha: drying,
      path: (s,u) => [x(s), -band(u) * (0.18 + 0.06 * Math.sin(15*s+phase))],
      width: u => (wood ? 0 : 0.36) * band(u), taper: s => wave(s) ** 2, color: [dye, depth, dye], glow: 0,
    });
    fx.ribbon({
      name: 'glints', space: 'ground', dur: duration, head: advance, tail, segments: 64,
      path: (s,u) => [x(s), band(u) * (0.13 + 0.06 * Math.sin(21*s+phase))],
      width: u => 0.23 * band(u), taper: s => Math.max(0, Math.sin(33*s+phase)) ** 0.6,
      color: fx.recoloured('glints') ? ['accent','core','accent'] : 'light', glow: 0,
    });
    const n = Math.max(2, Math.round(count * k * (calm ? 0.5 : 1)));
    // Pinched sections of two edge ribbons form the scattered drops without a quad per drop.
    for (const side of [-1, 1]) {
      const drops = side < 0 ? Math.ceil(n/2) : Math.floor(n/2);
      const shift = fx.rand.range(0.26,0.74);
      const offset = fx.rand.range(0,6.28);
      fx.ribbon({
        name: 'beads', space: 'ground', dur: duration, head: advance, tail, segments: drops * 10,
        path: s => [x(s), side * k * width * (0.67 + 0.22 * Math.sin(21*s+offset))],
        width: u => 0.36 * band(u), alpha: drying,
        taper: s => {
          const t = s*drops - shift;
          const w = 0.16 + 0.065 * Math.sin(37*s+offset);
          const dist = (t - Math.round(t)) / w;
          return Math.sqrt(Math.max(0, 1 - dist*dist)) * (0.7 + 0.29*Math.sin(31*s+phase));
        },
        color: [fleck,fx.recoloured('beads') ? 'primary' : 'bad',fleck], glow: 0,
      });
    }
    fx.shape(disc, {
      name: 'contact', space: 'ground', dur: duration, pos: atFoot,
      color: fx.recoloured('contact') ? 'secondary' : 'bad', color2: fx.recoloured('contact') ? 'accent' : 'bad',
      size: [u => (wood ? 0.37 : 0.91)*r*live(u),u => (wood ? 1.44 : 0.28)*r*live(u)], rot: wood ? -0.55 : 0,
      p: { hole: -0.1, bloom: 0 }, glow: 0,
    });
    if (wood) {
      fx.shape(rollingTwig, {
        name: 'roller', dur: duration, pos, rot: -0.55, size: [u => 0.37*r*live(u), u => 1.68*r*live(u)],
        color: 'primary', color2: 'secondary', color3: 'accent', p: { turn }, glow: 0,
      });
    } else {
      fx.shape(rollingApple, {
        name: 'roller', dur: duration, pos, size: u => 1.13*r*live(u), glow: 0,
        color: fx.recoloured('roller') ? 'primary' : 'bad', color2: fx.recoloured('roller') ? 'secondary' : 'bad',
        color3: fx.recoloured('roller') ? 'accent' : 'core', p: { turn },
      });
      fx.shape(appleCrown, {
        name: 'roller', dur: duration, pos, size: u => 1.82*r*live(u), rot: u => -turn(u), glow: 0, p: { leaf },
        color: fx.recoloured('roller') ? 'secondary' : 'good', color2: 'secondary', color3: 'accent',
      });
    }
    fx.sound('hit', { at: 0.095, volume: 0.24 });
  };
}

export default defineEffect({
  id: 'trail.rolling-fruit', title: 'Rolling fruit with a red juice trail', category: 'trail',
  use: 'Place at the midpoint of a rolling apple’s path to paint a wet streak along the ground.',
  find: {
    en: ['rolling fruit leaving red streak', 'apple juice trail', 'rolling apple', 'smeared red juice'],
    zh: ['水果滚过留下红色痕迹', '苹果滚动', '红色果汁拖尾', '果汁印迹'],
  },
  kind: 'trail', objects: ['roller','contact'], events: ['pickup.item'], timing: 'once', duration,
  extent: 2.68, extentMax: 3.55, center: [0,0.38],
  params: {
    radius: { default: 0.56, min: 0.38, max: 0.72, about: 'Radius of the rolling fruit in world units.' },
    travel: { default: 3.6, min: 2.4, max: 4.6, about: 'Ground distance covered before coming to rest.' },
    spin: { default: 1, min: 0.58, max: 1.55, about: 'Turn rate relative to a roll without slipping.' },
    width: { default: 0.32, min: 0.16, max: 0.49, about: 'Width of the wet track.' },
    count: { default: 14, min: 5, max: 22, about: 'Number of beads pressed out along the edges.' },
    linger: { default: 0.88, min: 0.32, max: 1, about: 'Fraction of travel for which each mark remains wet.' },
    leaf: { default: 1, min: 0.84, max: 1.12, about: 'Reach of the stalk and leaf above the fruit.' },
    stick: { default: 0, min: 0, max: 1, about: 'Use a rolling wooden stick at 0.5 or higher, or fruit at 0.' },
  },
  variants: {
    rollingStick: { about: 'A thin wooden stick rolls across a short fading ochre streak.',
      colors: ['#b97840','#663627','#ffce7e'], params: { stick: 1, width: 0.21, linger: 0.47, count: 6 }, parts: { glints: { off: true } } },
    plum: { about: 'A small quick plum leaves a long purple stain with tiny beads.',
      colors: ['#9c45cd','#541763','#f89cfd'], speed: 1.3, params: { radius: 0.4, width: 0.22, spin: 1.2, linger: 1 } },
    citrus: { about: 'A heavy citrus fruit squeezes out a wide puddle of golden juice.',
      colors: ['#ff981f','#b14518','#fff596'], speed: 0.8, params: { radius: 0.69, width: 0.48, travel: 2.75, count: 20 } },
  },
  build: roll(false), reduced: roll(true),
});
