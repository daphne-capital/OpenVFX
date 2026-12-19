import { defineEffect } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { hoopFace } from '../../shapes/tossed-hoop.ts';

const duration = 2.1;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

export default defineEffect({
  id: 'impact.tossed-hoop', title: 'Tossed hoop rocking flat', category: 'impact',
  use: 'Place at the resting spot of a thrown hoop as it lands on one edge, skids and rocks to a flat stop.',
  find: {
    en: ['tossed hoop rocking flat', 'thrown ring wobbling to a stop', 'hoop landing on its rim', 'skidding ring toss'],
    zh: ['套圈落地摇晃', '抛出的圆环晃动后平躺', '圆环滑动停稳'],
  },
  events: ['hit.light'], timing: 'once', duration, extent: 1.8, extentMax: 2.55, center: [-0.29, 0.55],
  kind: 'rings', objects: ['rim', 'underside'],
  params: {
    radius: { default: 0.93, min: 0.58, max: 1.2, about: 'Outside radius of the hoop at rest.' },
    width: { default: 0.26, min: 0.16, max: 1, about: 'Share of the radius occupied by the band, up to a solid stone.' },
    toss: { default: 1, min: 0, max: 1.35, about: 'Length and height of the approach, or 0 to rock in place.' },
    tilt: { default: 0.67, min: 0.22, max: 0.86, about: 'Initial angle of the resting edge in radians.' },
    rocks: { default: 3.3, min: 1.5, max: 4.6, about: 'Number of diminishing cycles before the rim lies flat.' },
    depth: { default: 0.32, min: 0.22, max: 0.48, about: 'Projected depth of the hoop when flat.' },
    bands: { default: 5, min: 2, max: 9, about: 'Number of contrasting wraps around the band.' },
    shadow: { default: 1, min: 0.55, max: 1.35, about: 'Breadth of the contact shadow below the rocking edge.' },
  },
  variants: {
    flatStone: {
      about: 'A broad slate stone rocks in place with its shadow passing from edge to edge.',
      params: { width: 1, toss: 0, tilt: 0.44, depth: 0.35, rocks: 2.4, shadow: 0.94 },
      colors: ['#8798a5', '#364156', '#c1c9c5'],
    },
    brassQuoit: {
      about: 'A weighty brass throwing ring tips slowly and settles after two rolls.',
      params: { width: 0.48, radius: 1.06, rocks: 2, bands: 3, tilt: 0.52 },
      colors: ['#ed9936', '#9c4029', '#ffeb93'],
    },
    quickSkip: {
      about: 'A small striped hoop skims in quickly and chatters on its edge.',
      params: { radius: 0.68, bands: 8, rocks: 4.3, toss: 1.25, tilt: 0.8 }, speed: 1.22,
      colors: ['#ff456d', '#801846', '#fff4de'],
    },
  },
  build(fx) {
    const { radius, width, toss, tilt, rocks, depth, bands, shadow } = fx.p as
      Record<'radius' | 'width' | 'toss' | 'tilt' | 'rocks' | 'depth' | 'bands' | 'shadow', number>;
    const calm = fx.reduced;
    const spin = fx.rand.angle();
    const angle = tilt * fx.rand.range(0.94, 1.04) * (calm ? 0.3 : 1);
    const throwLength = toss * (calm ? 0.22 : 1);
    const land = 0.18 * Math.min(1, toss);
    const travel = (u: number) => land > 0 ? clamp(u / land) : 1;
    const settle = (u: number) => clamp((u - land) / (0.76 - land));
    const size = (u: number) => radius * (1 - smooth((u - 0.84) / 0.14));
    const x = (u: number) => -throwLength * (0.71 * (1 - travel(u)) + 0.33 * (1 - clamp(settle(u)*3)) ** 2);
    const air = (u: number) => throwLength * (1 - travel(u)) * (0.58 + 0.65 * travel(u));
    const rot = (u: number) => {
      const t = settle(u);
      const phase = (calm ? 1 : rocks) * 2 * Math.PI * t * (0.64 + 0.36*t);
      return angle * (1 - t) ** 1.08 * Math.cos(phase) - (calm ? 0.08 : 0.28) * (1 - travel(u));
    };
    const aspect = (u: number) => depth + (0.79 - depth) * 0.68 * air(u);
    // The lowest point of a rotated ellipse is the contact, not the end of its long axis.
    const support = (u: number) => Math.hypot(Math.sin(rot(u)), aspect(u) * Math.cos(rot(u)));
    const foot = (u: number) => -(1 - aspect(u) ** 2) * Math.sin(rot(u)) * Math.cos(rot(u)) / support(u);
    const y = (u: number) => air(u) + size(u) * (support(u) - depth);
    const w = (u: number) => size(u) / 0.84;
    const h = (u: number) => w(u) * aspect(u);
    const thickness = (u: number) => Math.min(0.074 + width * 0.052, width * aspect(u) * 0.9);
    const shade = (u: number) => 1 - Math.abs(foot(u)) * 0.65;
    fx.shape(disc, {
      name: 'shadow', dur: duration, color: 'dark', color2: 'dark', glow: 0,
      pos: u => [x(u) + size(u) * foot(u) * 0.88, -size(u) * (depth + thickness(u))],
      size: [u => size(u) * shade(u) * shadow * 1.02, u => size(u) * shadow * (0.095 + 0.035 * width)],
      alpha: u => (fx.look.solid ? 1 : 0.77) * (1 - 0.6 * air(u)), p: { radius: 0.86, hole: -0.1, bloom: 0 },
    });
    const turn = (u: number) => spin - throwLength * (1.4 * travel(u) + 2.7 * (1 - (1 - settle(u)) ** 3));
    for (const lip of [1, 0]) {
      fx.shape(hoopFace, {
        name: lip ? 'underside' : 'rim', dur: duration, rot, size: [w, h],
        pos: u => [x(u), y(u) - lip * size(u) * thickness(u)],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { width, spin: turn, bands: Math.round(bands), lip },
      });
    }
    fx.sound('hit', { at: land * duration, volume: 0.4, pitch: 1.32 - 0.52 * width });
    fx.feel({ at: land * duration, shake: 0.045 * throwLength });
  },
});
