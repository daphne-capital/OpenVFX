import { TAU, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

type Param = 'cones' | 'reach' | 'spread' | 'sweep' | 'sway' | 'shimmer' | 'glint' | 'air';

/** The loop's length in seconds: two whole seconds, so the stepped themes close it on a whole drawing. */
const PERIOD = 2;
/** How long one cone's glint and ripple last; the last cone starts at most PERIOD - RIPPLE after the loop begins. */
const RIPPLE = 0.7;
const GLINT = 0.24;

/**
 * Cone chime ripple. The origin is the middle of a dancer's skirt hem; a row of rolled metal cones hangs along it. As the
 * dancer steps in time, each cone catches the light in turn, left to right: a small star of light on the cone and a soft
 * ring of chime that spreads out from it and fades, while a haze brightens the air along the hem and a few bright
 * specks lift off it. `calm` is the reduced-motion version: the same sweep of glints in the same order, with a slower,
 * gentler ring, a steady hem and no specks.
 */
function chiming(fx: Fx<Param>, calm: boolean): void {
  const n = Math.round(fx.p.cones);
  const { reach, spread, sweep, glint } = fx.p;
  const sway = calm ? 0 : fx.p.sway;
  const soft = fx.look.edge > 0.2;
  const gap = sweep / n;
  const ending = { size: keys([0, 1], [0.7, 0]) };
  /** Where cone i hangs when time is t: along the hem, rocking with the dancer's two steps a period. */
  const cone = (i: number, t: number): Vec2 => {
    const x = n === 1 ? 0 : -spread + (2 * spread * i) / (n - 1);
    return [x + sway * Math.sin((TAU * 2 * t) / PERIOD), 0.07 * Math.sin((TAU * 2 * t) / PERIOD + i * 1.3) - 0.12 * (x / spread) ** 2];
  };

  // The haze along the hem: a long, low pool of soft light that brightens each time the sweep passes and settles
  // between, in soft themes (flat themes show the glints and rings alone).
  if (soft) {
    fx.shape(glow, {
      name: 'air', size: [spread + reach * 0.9, 0.5 + reach * 0.5], pos: (u) => [sway * Math.sin(TAU * 2 * u), 0], color: 'secondary', color2: 'accent',
      alpha: (u) => fx.p.air * (0.35 + 0.65 * Math.max(0, Math.sin(Math.PI * Math.min(1, u / Math.max(0.2, (sweep + 0.4) / PERIOD))))), glow: 1,
      p: { radius: 1, power: 1.6 }, close: ending,
    });
  }

  // The cones, drawn in two layers whatever their number: each cone catches the light in turn (a small bright star) and
  // sends a chime ring out from itself, a second, fainter ring following the first. Both are pure functions of the time,
  // so a seek or a restyle gives the same picture as playing through. Flat themes cannot fade, so a ring there keeps its
  // strength and ends by shrinking to nothing.
  const ripple = RIPPLE * (calm ? 1 : 0.8);
  /** How far cone i is into its own glint or ring at time t, in seconds, or -1 before it starts and after it ends. */
  const into = (i: number, t: number, life: number): number => {
    const a = (((t % PERIOD) + PERIOD) % PERIOD) - i * gap;
    return a >= 0 && a < life ? a : -1;
  };
  /** The cones whose glint or ring is on at time t (their life is `life`, shifted by `lag`). */
  const alive = (t: number, life: number, lag = 0): number[] => Array.from({ length: n }, (_, i) => i).filter((i) => into(i, t - lag, life) >= 0);
  fx.sim<Record<string, never>>({
    name: 'glint',
    init: () => ({}),
    step: () => {},
    draw: (_s, pen, t) => {
      alive(t, GLINT).forEach((i) => {
        const u = into(i, t, GLINT) / GLINT;
        const [x, y] = cone(i, t);
        const open = Math.sin(Math.PI * Math.min(1, u * 1.1));
        pen.mark({ x, y, size: glint * (soft ? 1.3 : 1.45) * (0.3 + 0.9 * open), sprite: 'star', color: 'accent', alpha: 1, rot: i * 0.5 + u, glow: 1 });
        pen.mark({ x, y, size: glint * 0.55 * open, sprite: 'flare', color: 'core', alpha: 1, rot: i * 0.5 + 0.8, glow: 1 });
      });
    },
  });
  /** One ring of chime round cone i at its place: a soft ring in soft themes, a ring of dots in flat ones. */
  const rings = [{ lag: 0, color: 'primary' as const, scale: 1, weight: 1 }, { lag: 0.08, color: 'secondary' as const, scale: 0.7, weight: 0.6 }];
  fx.sim<Record<string, never>>({
    name: 'ripple',
    init: () => ({}),
    step: () => {},
    draw: (_s, pen, t) => {
      rings.forEach((ring) => {
        alive(t, ripple, ring.lag).forEach((i) => {
          const [x, y] = cone(i, t);
          const u = into(i, t - ring.lag, ripple) / ripple;
          const shrink = soft ? 1 : 1 - ease.in(Math.max(0, (u - 0.6) / 0.4));
          const radius = reach * ring.scale * (0.1 + 0.9 * ease.outCubic(u));
          if (soft) {
            pen.mark({ x, y, size: Math.max(0.01, radius), sprite: 'ring', color: ring.color, alpha: ring.weight * (1 - u) ** 1.3, glow: 0.8 });
          } else {
            // A flat theme's ring mark is a heavy inked band: a ring of dots reads as the chime there.
            const dots = 12;
            for (let k = 0; k < dots; k++) {
              const ang = (TAU * (k + 0.5 * i)) / dots;
              pen.mark({ x: x + Math.cos(ang) * radius, y: y + Math.sin(ang) * radius * 0.8, size: 0.045 * shrink * (ring.lag > 0 ? 1.2 : 1) + 0.001, sprite: 'mote', color: ring.color, alpha: 1, glow: 0.6 });
            }
          }
        });
      });
    },
  });

  // Bright specks that lift off the hem as the cones ring, then drift out. They rise on their own light weight.
  if (!calm && fx.p.shimmer >= 1) {
    fx.sprites({
      name: 'shimmer', sprite: 'mote', rate: fx.p.shimmer * fx.intensity, life: [0.5, 1], from: { shape: 'line', from: [-spread, -0.05], to: [spread, -0.05] },
      dir: Math.PI / 2, spread: 1.2, speed: [0.2, 0.8], drag: 1.5, gravity: -0.9, size: [0.05, 0.09], sizeOver: keys([0, 0.3], [0.2, 1], [1, 0]),
      alphaOver: keys([0, 0], [0.15, 1], [1, 1]), color: ['accent', 'accent', 'core', 'secondary', 'primary'], glow: 1, close: ending,
    });
  }

  fx.light({ name: 'air', dur: PERIOD, pos: [0, 0], color: 'primary', radius: 1.5 * (spread + reach), intensity: keys([0, 0.5], [0.4, 0.9], [0.7, 0.6], [1, 0.5]) });
  fx.sound('sparkle', { loop: true, volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.powwow',
  title: 'Cone chime ripple',
  category: 'ambient',
  kind: 'glints',
  objects: [],
  use: 'A dancer\'s skirt of rolled metal cones catches the light as they step: each cone glints in turn and sends a soft chime ring out across the air. Place it at the hem and stop it when the dance ends.',
  find: {
    en: ['jingle', 'cone chime', 'chime ripple', 'skirt shimmer', 'dance shimmer', 'metal cones', 'jingle dress', 'light on metal', 'powwow'],
    zh: ['铃铛涟漪', '舞裙闪光', '金属锥铃', '舞蹈微光', '叮当声波'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.4,
  extent: 2.1,
  extentMax: 4.4,
  center: [0, 0.1],
  elemental: true,
  params: {
    cones: { default: 9, min: 4, max: 14, about: 'How many cones hang along the hem; each glints and rings in turn.' },
    reach: { default: 0.6, min: 0.3, max: 1.2, about: 'How far each chime ring spreads from its cone, in units.' },
    spread: { default: 1.4, min: 0.8, max: 2.4, about: 'Half-width of the row of cones: the width of the skirt, in units.' },
    sweep: { default: 1.1, min: 0.5, max: 1.2, about: 'Seconds the glints take to pass along the whole hem: short is a quick rattle, long is a slow, even step.' },
    sway: { default: 0.15, min: 0, max: 0.4, about: 'How far the hem rocks from side to side with the dancer\'s steps; 0 holds it still.' },
    shimmer: { default: 10, min: 0, max: 24, about: 'Bright specks per second that lift off the hem; 0 for none.' },
    glint: { default: 0.32, min: 0.15, max: 0.5, about: 'Half-width of the small star of light on each cone, in units.' },
    air: { default: 0.5, min: 0.15, max: 0.9, about: 'How bright the haze along the hem gets as the cones ring.' },
  },
  variants: {
    jingle: { about: 'A busy, quick jingle: many cones rattling fast with small, tight rings.', params: { cones: 14, sweep: 0.6, reach: 0.5, shimmer: 18 } },
    slow: { about: 'A slow, solemn step: few cones ringing wide, soft rings one after another.', speed: 0.7, params: { cones: 6, reach: 1.1, sweep: 1.2, sway: 0.3 } },
    gold: { about: 'Warm gold cones in lamplight, ringing without any specks.', colors: ['#ffc93d', '#c9791c', '#fff1b0'], params: { shimmer: 0, air: 0.8 } },
    frost: { about: 'Cold silver cones on a winter night: pale blue rings, a wide skirt and a still hem.', colors: ['#9fd8ff', '#4f7fd6', '#ffffff'], params: { spread: 2.2, sway: 0 } },
    metalWave: {
      about: 'A gleaming wave of light sweeping across brushed steel, with crisp glints and sleek overlapping ripples.',
      colors: ['#cdd9e6', '#647b91', '#fff8ee'],
      glow: 1.1,
      params: { cones: 14, spread: 1.5, sweep: 1.15, reach: 0.65, sway: 0, shimmer: 0, glint: 0.28, air: 0.85 },
      parts: {
        air: { stretch: [1.0, 0.34] },
        ripple: { stretch: [0.95, 0.42] },
        glint: { stretch: [1.15, 0.52] },
      },
    },
  },
  source: 'powwow/cone-chime-ripple',
  build(fx) {
    chiming(fx, false);
  },
  reduced(fx) {
    chiming(fx, true);
  },
});
