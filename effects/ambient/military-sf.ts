import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { reentryPod } from '../../shapes/ambient-pod.ts';

/** The capsule's own time: it sinks into the cloud and is gone this long after it stops moving. */
const SINK = 0.4;
/** Share of the flight the nose takes to heat up. */
const WARM = 0.18;

export default defineEffect({
  id: 'ambient.military-sf',
  title: 'Pod reentry streak',
  category: 'ambient',
  kind: 'trail',
  objects: ['pod'],
  use: 'A drop pod falls from the upper left with a glowing nose and a layered streak, slows through cloud and sinks from sight; play it just above where the pod ends its fall.',
  find: {
    en: ['pod reentry', 'reentry streak', 'drop pod', 'capsule descent', 'orbital drop', 'atmosphere entry', 'heat shield', 'falling capsule', 'military sci-fi'],
    zh: ['再入', '返回舱', '空降舱', '轨道空投', '隔热罩', '坠落火光', '军事科幻'],
  },
  events: ['teleport.in', 'level.start', 'projectile.fire'],
  source: 'military-sf/pod-reentry-streak',
  timing: 'once',
  duration: 3.6,
  extent: 4.4,
  center: [-1.8, 3],
  // At a drop of 9 units the pod covers 9 along its heading, at a wide streak, the biggest pod and the broadest shield.
  extentMax: 10,
  elemental: true,
  params: {
    streak: { default: 0.45, min: 0.15, max: 0.7, about: 'Length of the streak behind the pod, as the seconds of its fall it keeps.' },
    cool: { default: 1.6, min: 0.4, max: 4, about: 'How fast the glow dies as the pod slows: low keeps the nose burning to the end, high lets it go dark early.' },
    shield: { default: 1, min: 0.5, max: 2, about: 'Size of the glowing heat around the nose, against the pod.' },
    drop: { default: 5.5, min: 3.5, max: 9, about: 'Distance the pod falls along its heading, in units.' },
    angle: { default: 50, min: 15, max: 80, about: 'How steep the fall is, in degrees below the horizontal: 15 skims across the sky, 80 drops almost straight down.' },
    flight: { default: 1.5, min: 1, max: 2, about: 'Seconds the pod takes to slow to rest in the clouds.' },
    podSize: { default: 1, min: 0.5, max: 1.5, about: 'Size of the capsule; the streak and the glow follow it.' },
    wake: { default: 1, min: 0.5, max: 1.8, about: 'Width of the streak, against the pod.' },
    shed: { default: 36, min: 0, max: 110, about: 'Sparks and molten flecks the heat shield sheds per second; 0 for none.' },
    clouds: { default: 12, min: 0, max: 26, about: 'Cloud puffs the pod punches through per second once it is low; 0 for none.' },
  },
  variants: {
    warhead: {
      about: 'A fast steep strike: a small pod falling hard in a long hot streak, with no cloud.',
      params: { angle: 74, flight: 1, streak: 0.7, podSize: 0.7, cool: 0.6, clouds: 0, shed: 70 },
    },
    cold: {
      about: 'A cold plasma pod: a pale blue glow that stays lit and a thin streak with little shedding.',
      colors: ['#7fdcff', '#2a7bff', '#e8fbff'], params: { cool: 0.5, wake: 0.6, shed: 12, shield: 1.4 },
    },
    inferno: {
      about: 'A huge burning drop: a big pod in a broad red-orange streak shedding a storm of sparks.',
      colors: ['#ff6a1f', '#c21a0c', '#ffd27a'], params: { podSize: 1.4, wake: 1.7, shield: 1.8, shed: 100, streak: 0.65 },
    },
    drift: {
      about: 'A lazy glide: a shallow, slow fall through a thick bank of cloud under a cooling nose.',
      params: { angle: 22, flight: 2, streak: 0.3, cool: 3, clouds: 24, shed: 14 },
    },
    fallingWeight: {
      about: 'A heavy metallic weight dropping steeply with a clean fading streak and no sparks, clouds or nose flare.',
      colors: ['#cfd5dc', '#7d8692', '#eef2f6'],
      glow: 0.3,
      params: { angle: 80, flight: 1.25, drop: 5.6, streak: 0.48, wake: 1.0, cool: 2.8, podSize: 1.0, clouds: 0, shed: 0 },
      parts: {
        heat: { off: true },
        pod: { colors: ['#9ca2aa', '#6a707a', '#dce0e6'] },
      },
    },
  },
  build(fx) {
    const { flight, drop, podSize, wake, shield, cool } = fx.p;
    const a = (fx.p.angle * Math.PI) / 180;
    // The heading: down and to the right, at `angle` below the horizontal.
    const hx = Math.cos(a);
    const hy = -Math.sin(a);
    const k = Math.sqrt(fx.intensity);

    // The pod falls along its heading and slows hard: it enters fast and comes to rest just above the play point (the
    // origin), so what it sheds stays above the ground.
    fx.motion((age) => {
      const t = 1 - (1 - Math.min(1, age / flight)) ** 1.35;
      return [hx * drop * (t - 1), hy * drop * (t - 1) + 0.9];
    });

    // The nose heats up over the first of the fall, then cools as the air thins and the pod slows. 1 at the peak.
    const heatAt = (t: number): number => {
      const f = t / flight;
      return ease.smooth(clamp01(f / WARM)) * Math.exp(-cool * Math.max(0, f - WARM));
    };

    const life = flight + SINK;
    const fall0 = { at: 0, dur: life };
    // What the pod is for the width of everything else: its half-height in units.
    const body = 0.53 * podSize;
    // The pod sinks out of sight after it stops: size and alpha both reach 0 at the end.
    const sink = keys([0, 0.9], [flight / life * 0.5, 1], [flight / life, 0.72], [1, 0]);
    const sinkAlpha = keys([0, 1], [flight / life, 1], [1, 0]);

    // Clouds the pod punches through: soft puffs left where it passed, once it is low, growing and thinning out.
    if (fx.p.clouds >= 1) {
      const cloudAt = flight * 0.32;
      fx.sprites({
        name: 'clouds', sprite: 'puff', at: cloudAt, dur: flight * 0.78, rate: fx.p.clouds * fx.intensity, life: [0.9, 1.5],
        from: { shape: 'disc', r: 0.5 * podSize }, speed: [0.2, 0.9], drag: 1.5, size: [0.55 * podSize, 0.95 * podSize],
        sizeOver: ramp(0.6, 1.5, ease.outCubic), rot: [0, 6.28], spin: [-0.4, 0.4],
        color: ['accent', 'secondary', 'accent'], alpha: 0.7, alphaOver: keys([0, 0], [0.2, 1], [1, 0]), glow: 0.1, world: true,
        // Cloud is pale grey vapour: the painted colour is greyed and lightened, so a recolour still tints it.
        each: (p) => {
          const l = 0.2126 * p.rgb[0] + 0.7152 * p.rgb[1] + 0.0722 * p.rgb[2];
          p.rgb[0] = (p.rgb[0] + (l - p.rgb[0]) * 0.65) * 0.9;
          p.rgb[1] = (p.rgb[1] + (l - p.rgb[1]) * 0.65) * 0.9;
          p.rgb[2] = (p.rgb[2] + (l - p.rgb[2]) * 0.65) * 0.9;
        },
      });
    }

    // The streak, in three layers that fade out one inside the next: a wide outer haze, a body and a thin hot core.
    // Each keeps a shorter stretch of the fall and narrows as the glow cools, then closes behind the pod at the end.
    const ends = fall((0.8 * flight) / life);
    const streakLayer = (share: number, width: number, color: ReadonlyArray<'core' | 'primary' | 'secondary' | 'accent'>, alpha: number): void => {
      fx.trail({
        ...fall0, name: 'streak', length: fx.p.streak * share,
        width: (u) => width * body * 2 * wake * (0.35 + 0.65 * heatAt(u * life)) * (1 - ease.in(clamp01((u * life - flight) / SINK))),
        color: [...color], alpha: (u) => alpha * ends(u), glow: 0.9,
      });
    };
    streakLayer(1, 1.55, ['accent', 'accent', 'primary'], 0.6);
    streakLayer(0.68, 0.95, ['secondary', 'primary', 'core'], 0.85);
    streakLayer(0.36, 0.42, ['primary', 'core', 'core'], 1);

    // Sparks and flecks the shield sheds behind it, left in the air where they were shed.
    if (fx.p.shed >= 1) {
      fx.sprites({
        name: 'sparks', sprite: 'spark', at: 0.05, dur: flight * 0.85, rate: fx.p.shed * fx.intensity, life: [0.3, 0.75],
        from: { shape: 'disc', r: body * 0.8, at: [-hx * 0.9 * podSize, -hy * 0.9 * podSize] }, dir: Math.atan2(-hy, -hx), spread: 1.3,
        speed: [0.6, 3.2], drag: 2.5, gravity: 1.6, size: [0.05, 0.1], aspect: [2, 4], sizeOver: fall(0.3), alphaOver: fall(0.5),
        color: ['core', 'primary', 'accent', 'secondary'], glow: 1, world: true,
      });
    }

    // The heat round the nose, and the capsule itself. Both are shapes: they ride the path under the game's wind.
    const nx = hx * 0.85 * podSize;
    const ny = hy * 0.85 * podSize;
    if (fx.look.edge > 0.2) {
      fx.shape(glow, {
        ...fall0, name: 'heat', pos: [nx, ny], size: (u) => (0.9 + 2.4 * heatAt(u * life)) * shield * podSize * sink(u),
        color: 'accent', color2: 'primary', alpha: (u) => 0.9 * heatAt(u * life) * sinkAlpha(u), glow: 1, p: { power: 1.7 },
      });
    } else {
      // A flat theme has no soft light: a solid disc of heat, shrinking as it cools, behind the nose.
      fx.shape(disc, {
        ...fall0, name: 'heat', pos: [nx, ny], size: (u) => (0.2 + 0.55 * heatAt(u * life)) * shield * podSize * sink(u) / 0.8,
        color: 'primary', color2: 'core', alpha: (u) => sinkAlpha(u), glow: 0.8, p: { radius: 0.8, hole: -1, bloom: 0 },
      });
    }
    fx.shape(reentryPod, {
      ...fall0, name: 'pod', size: (u) => 1.25 * podSize * sink(u), rot: a * -1, color: 'secondary', color2: 'primary', color3: 'core',
      alpha: sinkAlpha, glow: 0.4, p: { heat: (u) => heatAt(u * life) },
    });

    fx.light({
      ...fall0, name: 'heat', color: 'primary', radius: 5 * shield * k,
      intensity: (u) => 2.2 * heatAt(u * life) * sinkAlpha(u),
    });
    fx.sound('whoosh');
    fx.sound('sweep', { at: flight * 0.5, volume: 0.5 });
  },
});
