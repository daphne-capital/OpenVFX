import { defineEffect, ease, type Fx } from '../../core/index.ts';
import { hallMist, hallRoll } from '../../shapes/smoke-hallway-fog.ts';

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => ease.smooth(clamp(x));

const draw = (calm: boolean) => (fx: Fx) => {
  const { radius, bend, span, count, height, churn, delay, ribs } = fx.p as Record<
    'radius' | 'bend' | 'span' | 'count' | 'height' | 'churn' | 'delay' | 'ribs', number>;
  const r = radius * Math.sqrt(fx.intensity);
  const phase = fx.rand.range(1, 18);
  const middle = (s: number) => bend * (s * s * s - 0.22);
  const perspective = (s: number) => 1 - 0.88 * s;
  const floor = (s: number) => -0.76 + 0.94 * s;
  const retreat = (u: number) => {
    const t = clamp((u - delay) / (0.9 - delay));
    return t * t * (1.6 - 0.6 * t);
  };
  const end = (u: number) => 1 - smooth((u - 0.78) / 0.18);
  const scenery = { dur: fx.duration * 0.96, alpha: (u: number) => end(u * 0.96) };
  const strength = (u: number) => smooth(u / 0.1) * end(u * 0.96);

  // The two skirting lines and the jambs meet at exactly the same floor stations.
  for (const side of [-1, 1]) {
    fx.ribbon({
      ...scenery,
      name: 'skirting', segments: 40, color: ['secondary', 'primary', 'accent'],
      path: s => [r * (middle(s) + side * span * perspective(s)), r * floor(s)],
      width: u => r * 0.044 * strength(u), taper: s => perspective(s),
      tail: u => calm ? 0 : clamp(1.19 * retreat(u * 0.96) + 0.13 * smooth((u * 0.96 - 0.73) / 0.14)), head: 1, glow: 0.12,
    });
  }
  const frames = Math.round(ribs);
  for (let i = frames - 1; i >= 0; i--) {
    const z = i / (frames - 1);
    const s = 1 - (1 - 0.84 * z) ** 2;
    const w = span * perspective(s);
    const foot = floor(s);
    const spring = foot + 1.07 * perspective(s);
    fx.ribbon({
      ...scenery,
      name: 'arches', segments: 36, color: ['secondary', 'primary', 'secondary'], glow: 0.06,
      path: t => {
        const a = Math.PI * clamp(3 * t - 1);
        const y = foot + (spring - foot) * Math.min(1, 3 * t, 3 * (1 - t)) + 0.61 * w * Math.sin(a);
        return [r * (middle(s) - w * Math.cos(a)), r * y];
      },
      width: u => r * 0.053 * (0.32 + 0.68 * perspective(s)) * strength(u)
        * (calm ? 1 : 1 - smooth((retreat(u * 0.96) - 0.16 - s * 0.51) / 0.34)),
    });
  }

  const mistStrength = (u: number) => (calm ? 1 - 0.7 * retreat(u) : 1) * end(u);
  const flat = fx.look.solid > 0;
  fx.shape(hallMist, {
    name: 'floorFog', size: flat ? u => r * mistStrength(u) : r,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    alpha: flat ? 1 : mistStrength,
    p: { phase, bend, span, churn, retreat: calm ? 0 : retreat, drift: u => u * (calm ? 0.3 : 5) },
  });

  // Draw far to near so the big rolls veil the small ones, not the reverse.
  const banks = Math.min(13, Math.max(3, Math.round(count * Math.sqrt(fx.intensity))));
  for (let i = banks - 1; i >= 0; i--) {
    const start = (i + fx.rand.range(0.15, 0.65)) / banks;
    const side = (i % 2 === 0 ? -1 : 1) * fx.rand.range(0.15, 0.42);
    const roll = fx.rand.range(1, 12);
    const lag = fx.rand.range(0, 0.024);
    const depth = (u: number) => start + (calm ? 0 : (1.26 - start * 0.62) * retreat(u - lag));
    const station = (u: number) => Math.min(1, depth(u));
    const scale = (u: number) => r * perspective(station(u)) * (1 - smooth((depth(u) - 0.87) / 0.2))
      * (calm ? 1 - retreat(u) : 1) * end(u);
    fx.shape(hallRoll, {
      name: i % 3 === 1 ? 'wisps' : 'banks',
      pos: u => {
        const s = station(u);
        return [r * (middle(s) + side * span * perspective(s)), r * (floor(s) + 0.31 * height * perspective(s))];
      },
      size: [u => scale(u) * span * 0.79, u => scale(u) * height * (i % 3 === 1 ? 0.57 : 1)],
      color: i % 3 === 1 ? 'accent' : 'primary', color2: 'secondary', color3: 'core', glow: 0.06,
      p: { phase: phase + roll, churn, roll: u => (calm ? 0.16 : 2.1) * u },
    });
  }
  fx.sound('whoosh', { at: fx.duration * delay, pitch: 0.58, volume: 0.32 });
};

export default defineEffect({
  id: 'smoke.hallway-fog', category: 'smoke', title: 'Fog vanishing around a hallway bend',
  use: 'Place at the center of a passage as a draft pulls floor mist away from the viewer and around a corner.',
  find: {
    en: ['curved hallway fog vanishing', 'mist receding around a bend', 'fog disappearing down a corridor', 'arched passage clearing'],
    zh: ['弯曲走廊的雾气消散', '薄雾退入拐角', '长廊尽头消失的雾', '拱廊地雾'],
  },
  events: ['level.start'], kind: 'vapour', objects: ['arches', 'skirting'],
  timing: 'once', duration: 2.8, extent: 3, extentMax: 4, elemental: true,
  params: {
    radius: { default: 3, min: 1.9, max: 4, about: 'Half-size of the corridor view in units.' },
    bend: { default: 0.78, min: -0.92, max: 0.92, about: 'Signed offset of the far corner, negative for a left turn.' },
    span: { default: 0.69, min: 0.43, max: 0.74, about: 'Half-width of the nearest arch relative to the view.' },
    count: { default: 10, min: 5, max: 13, about: 'Number of overlapping fog banks along the floor.' },
    height: { default: 0.31, min: 0.17, max: 0.43, about: 'Height of the nearest rolling bank relative to the view.' },
    churn: { default: 1, min: 0.48, max: 1.32, about: 'How deeply eddies carve into each bank.' },
    delay: { default: 0.15, min: 0.04, max: 0.36, about: 'Fraction of the play before the fog starts to recede.' },
    ribs: { default: 5, min: 3, max: 7, about: 'Number of arches marking the depth of the passage.' },
  },
  variants: {
    leftTurn: { about: 'Dense fog turns sharply left in a narrow arcade.', params: { bend: -0.92, span: 0.5, count: 13, ribs: 6 } },
    coldDraft: { about: 'A quick blue draft takes a thin veil along the floor.', speed: 1.4, colors: ['#86cfff', '#34578d', '#cef9ff'], params: { height: 0.18, count: 6, delay: 0.06 } },
    catacomb: { about: 'Deep violet banks roll slowly through closely spaced arches.', speed: 0.74, colors: ['#a497d2', '#41315c', '#dfa2d9'], params: { height: 0.42, ribs: 7, churn: 1.28, bend: 0.48 } },
  },
  build: draw(false), reduced: draw(true),
});
