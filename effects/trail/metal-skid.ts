import { clamp01, defineEffect, ease, type Fx } from '../../core/index.ts';
import { skidMetal } from '../../shapes/metal-skid.ts';

type Param = 'count' | 'radius' | 'reach' | 'length' | 'width' | 'spread' | 'rim' | 'pace';

function skid(fx: Fx<Param>, calm: boolean) {
  const { count, radius, reach, length, width, spread, rim, pace } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const run = reach * k * (calm ? 0.24 : 1);
  const x = (u: number) => run * (2 * ease.out(clamp01((u - 0.04) / pace)) - 1);
  const envelope = (u: number) => ease.out(clamp01(u / 0.14)) * ease.inOut(clamp01((0.9 - u) / 0.22));
  const n = Math.max(3, Math.round(count * k));
  for (let i = 0; i < n; i++) {
    const name = i % 3 === 1 ? 'filaments' : 'streaks';
    const lane = 2 * (i + 0.5) / n - 1;
    const y = lane * spread * k;
    const delay = fx.rand.range(0.01, 0.2);
    const span = length * k * fx.rand.range(0.54, 1) * (calm ? 0.55 : 1);
    const thick = width * k * fx.rand.range(0.68, 1.12) * (name === 'filaments' ? 0.48 : 1);
    const drift = fx.rand.range(0.52, 1.15) * (calm ? 0.28 : 1);
    const life = (u: number) => clamp01((u - delay) / (0.64 + delay * 0.28));
    const size = (u: number) => ease.out(clamp01(life(u) * 3)) * ease.out(clamp01((1 - life(u)) * 2));
    // Each shaving pulls away from the rim, then its tail catches up as the counter brakes.
    const tip = (u: number) => x(u) - life(u) ** 2 * k * drift;
    const half = (u: number) => Math.min(span, (tip(u) + run + radius * k) * 0.5) * size(u);
    fx.shape(skidMetal, {
      name, dur: fx.duration, size: [u => 1.32 * half(u), u => 2.6 * thick * size(u)],
      pos: u => [tip(u) - half(u), y * (0.58 + life(u))],
      color: i % 2 ? 'primary' : 'accent', color2: 'secondary', color3: 'core',
      glow: name === 'filaments' ? 0.55 : 0.12,
      p: { streak: 1, silver: fx.recoloured(name) ? 0 : 1 },
    });
  }
  fx.shape(skidMetal, {
    name: 'token', dur: fx.duration, pos: u => [x(u), 0],
    size: u => 1.15 * radius * k * envelope(u),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { rim, silver: fx.recoloured('token') ? 0 : 0.9, shine: u => 2.4 * u / pace - 1.2 },
  });
  fx.sound('whoosh', { at: 0.04, pitch: 1.58, volume: 0.32 });
  fx.sound('hit', { at: fx.duration * pace, pitch: 2, volume: 0.18 });
}

export default defineEffect({
  id: 'trail.metal-skid',
  title: 'Metal skid',
  category: 'trail',
  kind: 'trail',
  objects: ['token'],
  use: 'Place at the midpoint of a metal counter sliding to the right as grey streaks slip from its rim.',
  find: {
    en: ['grey streaks sliding off metal', 'silver skid lines', 'sliding metal token', 'metallic motion trail'],
    zh: ['金属滑动灰色拖尾', '银色划痕', '滑动筹码', '金属速度线'],
  },
  events: ['dash'],
  timing: 'once',
  duration: 0.96,
  extent: 2.25,
  extentMax: 3.2,
  params: {
    count: { default: 9, min: 4, max: 15, about: 'Number of streaks cast off the edge.' },
    radius: { default: 0.76, min: 0.42, max: 1.1, about: 'Radius of the metal counter.' },
    reach: { default: 1.32, min: 0.7, max: 1.85, about: 'Distance from the midpoint to either end of the slide.' },
    length: { default: 1.18, min: 0.46, max: 1.65, about: 'Half length of the longest streak.' },
    width: { default: 0.11, min: 0.05, max: 0.15, about: 'Thickness of the leading end of each streak.' },
    spread: { default: 0.68, min: 0.38, max: 1, about: 'Distance of the outer streaks from the slide axis.' },
    rim: { default: 0.18, min: 0.07, max: 0.33, about: 'Width of the bevel relative to the face.' },
    pace: { default: 0.64, min: 0.4, max: 0.83, about: 'Fraction of the play spent sliding.' },
  },
  variants: {
    brightToken: {
      about: 'A gold token slides across the board trailing a bright streak.',
      colors: ['#ffbe36', '#ee6812', '#fff59a', '#ffffff'],
      params: { count: 5, width: 0.15, spread: 0.4, length: 1.6 }, glow: 1.65,
    },
    shavings: {
      about: 'Fine silver shavings fan out behind a small, fast disc.',
      params: { radius: 0.48, pace: 0.42, count: 15, width: 0.05, spread: 1 }, speed: 1.25,
    },
    heavyPuck: {
      about: 'A wide copper puck drags a few thick traces behind its broad rim.',
      colors: ['#be6548', '#682943', '#ffda9d'], speed: 0.72,
      params: { radius: 1.08, count: 4, rim: 0.32, length: 0.7, width: 0.14, pace: 0.8 },
    },
  },
  build(fx) { skid(fx, false); },
  reduced(fx) { skid(fx, true); },
});
