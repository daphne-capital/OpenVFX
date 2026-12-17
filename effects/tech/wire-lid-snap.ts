import { clamp01, defineEffect, ease, fall, keys, type Fx, type Vec2 } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { casePanel, lidShade } from '../../shapes/tech-wire-lid-snap.ts';

type Knob = 'angle' | 'slack' | 'gauge' | 'sparks' | 'depth' | 'cast' | 'pull';
const dur = 1.4;

function openCase(fx: Fx<Knob>, calm: boolean) {
  const { angle, slack, gauge, sparks, depth, cast, pull } = fx.p;
  const size = keys([0, .82], [.09, 1], [.69, 1], [.93, 0], [1, 0]);
  const swing = (u: number) => clamp01((u * dur - pull) / (calm ? .48 : .32));
  const turn = (u: number) => {
    const t = swing(u);
    return angle * (calm ? .84 * t : ease.outCubic(t) + .1 * Math.sin(t * Math.PI * 2) * (1 - t));
  };
  // The cable stays on the brass eye until it pulls free.
  const eye = (u: number): Vec2 => [
    (-.94 + 1.78 * Math.cos(turn(u))) * size(u),
    (.12 + 1.78 * Math.sin(turn(u))) * size(u),
  ];
  const weight = Math.sqrt(fx.intensity);
  const arc = fx.rand.angle();
  fx.shape(lidShade, {
    name: 'shadow', dur, color: 'dark',
    pos: u => [(-.06 - .39 * cast * Math.sin(turn(u))) * size(u), (-depth - .15 - .16 * cast * Math.sin(turn(u))) * size(u)],
    size: [u => 1.62 * size(u), u => size(u) * (.28 + .25 * cast * Math.sin(turn(u)))],
    p: { skew: u => .32 * Math.sin(turn(u)) },
  });
  fx.shape(casePanel, {
    name: 'case', dur, color: 'secondary', color2: 'primary', color3: 'accent',
    pos: u => [0, -(.04 + depth / 2) * size(u)],
    size: [u => 1.21 * size(u), u => depth * .64 * size(u)],
  });
  fx.shape(casePanel, {
    name: 'lid', dur, color: 'primary', color2: 'accent', color3: 'secondary',
    pos: u => [(-.94 + .94 * Math.cos(turn(u))) * size(u), (.12 + .94 * Math.sin(turn(u))) * size(u)],
    size: [u => 1.18 * size(u), u => .21 * size(u)], rot: turn, p: { lid: 1 },
  });
  for (const pin of [true, false]) {
    fx.shape(disc, {
      name: 'lid', dur, color: pin ? 'secondary' : 'core', color2: 'accent',
      pos: pin ? u => [-.94 * size(u), .12 * size(u)] : eye,
      size: u => (pin ? .44 : .26) * size(u), p: { radius: .52, hole: -.1, bloom: .45 },
    });
  }
  const cable = (s: number, u: number): Vec2 => {
    const [x, y] = eye(u);
    const tension = clamp01(1 - u * dur / pull);
    const curl = slack * tension * Math.sin(s * Math.PI);
    return [x * (1 - s) - s * 1.38 + curl * Math.cos(arc + 5 * s),
      y * (1 - s) + s * 2.08 - curl * .66 + .035 * Math.sin(arc + 18 * s + 15 * u) * Math.sin(s * Math.PI)];
  };
  for (const strand of [false, true]) {
    fx.ribbon({
      name: 'wire', path: cable, dur, segments: 36,
      color: strand ? 'core' : 'accent', glow: strand ? .35 : 1.1,
      width: u => gauge * (strand ? .4 : 1) * size(u) * (1 - swing(u) ** 3),
      taper: () => 1, head: 1, tail: u => swing(u) ** 3,
    });
  }
  fx.sprites({
    name: 'sparks', at: pull, from: { shape: 'point', at: [.84, .12] }, sprite: 'spark', count: sparks * fx.intensity,
    dir: .54, spread: 2.8, life: [.19, .44], speed: [2, calm ? 3 : 5.4], gravity: 7, drag: 4,
    size: [.05, .085], sizeOver: fall(.25), aspect: [1.8, 3.6], color: ['core', 'accent', 'primary'], glow: weight,
  });
  fx.sound('zap', { at: pull, volume: .52 });
  fx.sound('hit', { at: pull + .26, pitch: 1.42, volume: .36 });
  fx.signal('open', pull + .26);
}

export default defineEffect({
  id: 'tech.wire-lid-snap', title: 'Glowing wire snaps lid open', category: 'tech',
  use: 'Play at the seam of a supply case when a live cable yanks its lid open.',
  find: {
    en: ['glowing wire snaps lid open', 'electric cable pulls case open', 'opening lid shadow sweep'],
    zh: ['发光电线拉开箱盖', '开盖扫过阴影', '电缆开箱'],
  },
  events: ['chest.open'], timing: 'once', duration: dur, extent: 2.35, center: [0, .42],
  extentMax: 2.65, kind: 'sweep', objects: ['case', 'lid'],
  params: {
    angle: { default: 1.52, min: .86, max: 1.99, about: 'Final hinge angle in radians.' },
    slack: { default: .59, min: .08, max: 1.03, about: 'Bend in the loose cable before the pull.' },
    gauge: { default: .17, min: .06, max: .26, about: 'Thickness of the live cable.' },
    sparks: { default: 16, min: 5, max: 30, about: 'Sparks at the latch.' },
    depth: { default: .77, min: .46, max: 1.08, about: 'Depth of the supply case.' },
    cast: { default: 1, min: .38, max: 1.54, about: 'Distance the shadow sweeps past the hinge.' },
    pull: { default: .36, min: .18, max: .54, about: 'Seconds until the wire goes taut.' },
  },
  variants: {
    shadowSweep: { about: 'A slow opening lid casts a long sweeping shadow in sunlight.',
      speed: .68, colors: ['#f6bf7a', '#875044', '#ffe4a0'], params: { cast: 1.54, angle: 1.96, pull: .18 },
      parts: { wire: { off: true }, sparks: { off: true } } },
    tripwire: { about: 'A fine red wire pops a shallow trap open in a hurry.',
      speed: 1.35, colors: '#ff3541', params: { pull: .19, depth: .47, gauge: .065, sparks: 28 } },
    winch: { about: 'A thick industrial cable pulls a heavy hatch partway open.',
      colors: '#ffbc32', params: { depth: 1, angle: .92, slack: 1, gauge: .21, pull: .52 } },
  },
  build: fx => openCase(fx, false),
  reduced: fx => openCase(fx, true),
});
