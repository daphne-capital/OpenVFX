import { defineEffect, type Fx } from '../../core/index.ts';
import { childProjection, stairLight } from '../../shapes/child-wall-stretch.ts';

type Control = 'height' | 'breadth' | 'lean' | 'climbTime' | 'hand' | 'softness' | 'courses' | 'pool';

function smooth(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

function build(fx: Fx<Control>) {
  const { height, breadth, lean, climbTime, hand, softness, courses, pool } = fx.p as Record<Control, number>;
  const phase = fx.rand.angle();
  const tilt = Math.sin(phase) * 0.045;
  const calm = fx.reduced;
  const k = Math.sqrt(fx.intensity);
  const climb = (u: number) => smooth((u - 0.09) / climbTime);
  const rise = (u: number) => (calm ? 0.82 + 0.18 * climb(u) : climb(u));
  const reach = (u: number) => 0.78 + (height - 0.78) * rise(u);
  const angle = (u: number) => lean * rise(u) + tilt + (calm ? 0 : 0.036 * Math.sin(u * 6.28 + phase));
  const lift = (u: number) => hand * (calm ? 0.85 : smooth((u - 0.23) / 0.42));
  // Keep the bottom of the projection on the skirting as the light opens and shuts.
  const size = (u: number) => 2.4 * k * smooth(u / 0.14) * smooth((0.975 - u) / 0.22);
  const pos = (u: number): [number, number] => [0, 0.8 * size(u)];
  const stage = { size, pos, glow: 0 };
  const wall = { breadth: pool, courses: Math.round(courses), aim: (u: number) => angle(u) * 0.48, grain: phase };
  fx.shape(stairLight, { ...stage, name: 'lamplight', color: 'primary', color2: 'secondary', color3: 'accent', p: wall });
  fx.shape(stairLight, { ...stage, name: 'masonry', color: 'secondary', color2: 'accent', color3: 'primary', p: { ...wall, seams: 1 } });
  const cast = { reach, breadth, lean: angle, lift, blur: softness };
  fx.shape(childProjection, { ...stage, name: 'penumbra', color: 'secondary', color2: 'accent', p: { ...cast, fringe: 1 } });
  fx.shape(childProjection, { ...stage, name: 'silhouette', color: 'secondary', color2: 'primary', color3: 'accent', p: cast });
  fx.sound('hit', { at: 0.07, pitch: 0.52, volume: 0.14 });
}

export default defineEffect({
  id: 'shadow.child-wall-stretch', title: 'Child’s shadow stretching up a wall', category: 'shadow',
  use: 'Place at the foot of a wall when a low lamp throws a child’s growing shadow up the masonry.',
  find: {
    en: ['elongated child shadow climbing wall', 'little girl silhouette stretching upward', 'child cast shadow', 'long shadow on brick wall', 'raised hand shadow'],
    zh: ['小孩的影子沿墙拉长', '墙上逐渐升高的儿童剪影', '小女孩举手的影子', '灯下的长影'],
  },
  events: ['spawn'], timing: 'once', duration: 3.2, extent: 2.4, center: [0, 1.92],
  kind: 'shadow', objects: ['masonry'],
  params: {
    height: { default: 1.56, min: 1.18, max: 1.65, about: 'Final height of the cast shadow in lamp radii.' },
    breadth: { default: 1, min: 0.78, max: 1.15, about: 'Width of the silhouette relative to its ordinary proportions.' },
    lean: { default: 0.13, min: -0.24, max: 0.24, about: 'Horizontal offset of the head from the feet in lamp radii.' },
    climbTime: { default: 0.58, min: 0.32, max: 0.7, about: 'Share of the scene spent stretching up the wall.' },
    hand: { default: 0.16, min: 0.04, max: 0.23, about: 'Height the open hand reaches above the shoulder in body lengths.' },
    softness: { default: 0.038, min: 0.015, max: 0.069, about: 'Spread of the half-shadow near the head.' },
    courses: { default: 7, min: 4, max: 11, about: 'Number of brick courses caught in the light.' },
    pool: { default: 0.76, min: 0.64, max: 0.83, about: 'Width of the lamplit wall relative to its height.' },
  },
  variants: {
    nightlight: { about: 'A small, nearly straight shadow rises slowly in a narrow bedside light.', scale: 0.8, params: { height: 1.22, lean: -0.04, pool: 0.65, climbTime: 0.69 } },
    looming: { about: 'A tall thin shadow leans across broad stone steps with its hand held high.', params: { height: 1.65, breadth: 0.8, lean: -0.23, hand: 0.23, courses: 4 }, speed: 0.78 },
    candle: { about: 'A close amber candle throws a broad soft shadow on plain plaster.', colors: ['#ffb461', '#5e3548', '#ffeab6'], parts: { masonry: { off: true } }, params: { breadth: 1.14, softness: 0.067, climbTime: 0.35 } },
  },
  build, reduced: build,
});
