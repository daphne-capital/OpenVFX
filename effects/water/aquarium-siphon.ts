import { defineEffect, keys } from '../../core/index.ts';
import { siphonHose } from '../../shapes/aquarium-siphon.ts';

type Builder = Parameters<typeof defineEffect>[0]['build'];
const draw = (fx: Parameters<Builder>[0], calm: boolean) => {
  const { radius, depth, bore, bend, curl, count, flake, current, pull } = fx.p as Record<
    'radius' | 'depth' | 'bore' | 'bend' | 'curl' | 'count' | 'flake' | 'current' | 'pull', number
  >;
  const k = Math.sqrt(fx.intensity);
  const tau = Math.PI * 2;
  const shut = keys([0, 1], [0.28, 0.9], [0.8, 0]);
  const seed = fx.rand.range(0, 1) * tau;
  const laps = calm ? 1 : Math.round(pull);
  const coil = calm ? curl * 0.42 : curl;
  const point = (t: number, phase: number, lane: number): [number, number] => {
    const h = 1 - t;
    const r = (bore * 0.42 + (radius - bore * 0.42) * h ** 1.65) * lane;
    const a = phase + tau * coil * t;
    return [k * r * Math.cos(a), k * (-depth * h + 0.23 * r * Math.sin(a) * h)];
  };

  // Short, broken sections of the same helix the loose flakes ride into the mouth.
  for (let i = 0; i < 6; i++) {
    const phase = seed + (i % 2) * Math.PI * 0.42;
    const lane = i % 2 ? 0.77 : 1;
    const at = (u: number) => (i / 6 + u * laps) % 1;
    fx.ribbon({
      name: 'current', dur: 3, segments: 20,
      path: (s, u) => point(at(u) - Math.min(0.29, at(u)) * (1 - s), phase, lane),
      width: u => current * k * Math.min(1, at(u) * 7, (1 - at(u)) * 9),
      taper: s => Math.sin(Math.PI * s) ** 0.75,
      color: i % 2 ? ['secondary', 'primary'] : ['primary', 'core'],
      close: { size: shut, alpha: shut },
    });
  }

  fx.shape(siphonHose, {
    name: 'hose', dur: 3, size: 1.7 * k, color: 'primary', color2: 'secondary', color3: 'core',
    p: { bore, bend }, close: { size: keys([0, 1], [0.32, 1], [0.76, 0]) },
  });

  // Give every chip its own tumble and orbit, but keep its centre on the suction path.
  const n = Math.round(count * fx.intensity * (calm ? 0.65 : 1));
  for (let i = 0; i < n; i++) {
    const phase = seed + fx.rand.range(0, 1) * tau;
    const lane = 0.5 + fx.rand.range(0, 1) * 0.55;
    const start = (i + fx.rand.range(0, 1)) / n;
    const size = flake * k * (0.53 + fx.rand.range(0, 1) * 0.6);
    const at = (u: number) => (start + u * laps) % 1;
    const scale = (t: number) => size * Math.min(1, t * 9, (1 - t) * 8) * (1 - 0.35 * t);
    fx.ribbon({
      name: 'debris', dur: 3, segments: 4,
      path: (s, u) => {
        const t = at(u);
        const [x, y] = point(t, phase, lane);
        const a = phase + t * tau * (calm ? 0.5 : 2);
        const d = (s - 0.5) * scale(t) * 2.6;
        return [x + d * Math.cos(a), y + d * Math.sin(a)];
      },
      width: u => scale(at(u)) * 1.55,
      taper: s => 0.28 + 0.72 * Math.sin(Math.PI * s),
      color: i % 3 ? ['accent', 'accent', 'core'] : ['secondary', 'primary'],
      close: { size: keys([0, 1], [0.43, 0]), alpha: keys([0, 1], [0.43, 0]) },
    });
  }
  for (let i = 0; i < Math.round(fx.p.bubbles! * fx.intensity); i++) {
    const phase = seed + fx.rand.range(0, tau);
    const offset = fx.rand.range(0, 1);
    const at = (u: number) => (offset + u * laps) % 1;
    const radiusAt = (t: number) => k * (0.055 + 0.022 * (i % 3)) * Math.min(1, t * 7, (1 - t) * 7);
    fx.ribbon({
      name: 'bubbles', dur: 3, segments: 12,
      path: (s, u) => {
        const t = at(u);
        const [x, y] = point(t, phase, 0.93);
        const a = tau * s;
        return [x + radiusAt(t) * Math.cos(a), y + radiusAt(t) * Math.sin(a)];
      },
      width: u => radiusAt(at(u)) * 0.56, color: ['primary', 'core', 'secondary', 'primary'],
      close: { size: shut, alpha: shut },
    });
  }
  fx.sound('wind' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.24, pitch: 1.3 });
};

export default defineEffect({
  id: 'water.aquarium-siphon',
  title: 'Aquarium siphon',
  category: 'water',
  use: 'Place the intake at the gravel vacuum mouth while collecting tank debris, then stop it or set a hold for a single pickup.',
  find: {
    en: ['aquarium hose sucking debris swirl', 'gravel vacuum', 'fish tank cleaning', 'siphon suction vortex', 'underwater filter intake'],
    zh: ['鱼缸换水', '虹吸管吸走杂物', '吸砂器', '水下吸力漩涡', '水族箱清洁'],
  },
  events: ['pickup.item'],
  timing: 'loop', duration: 3, release: 0.55,
  extent: 1.8, extentMax: 2.35,
  kind: 'vortex', objects: ['hose'],
  params: {
    radius: { default: 1.32, min: 0.78, max: 1.8, about: 'Outer radius of the spiral near the gravel.' },
    depth: { default: 1.32, min: 0.88, max: 1.78, about: 'Distance below the mouth where debris starts to lift.' },
    bore: { default: 0.16, min: 0.11, max: 0.22, about: 'Inside radius of the pickup hose.' },
    bend: { default: 0.68, min: 0.38, max: 0.91, about: 'Bend radius of the flexible outlet.' },
    curl: { default: 1.38, min: 0.72, max: 2.1, about: 'Turns each chip makes before entering the tube.' },
    bubbles: { default: 7, min: 3, max: 12, about: 'Air bubbles entrained in the water around the debris.' },
    count: { default: 28, min: 14, max: 42, about: 'Number of suspended flakes and grains.' },
    flake: { default: 0.098, min: 0.052, max: 0.133, about: 'Size of the tumbling debris.' },
    current: { default: 0.1, min: 0.045, max: 0.14, about: 'Thickness of the curved water streaks.' },
    pull: { default: 2, min: 1, max: 3, about: 'Number of complete suction passes per cycle, rounded to whole passes.' },
  },
  variants: {
    plantedTank: { about: 'A slow intake catches large green scraps from a planted tank.', colors: ['#49d2bd', '#166d79', '#aad646'], params: { flake: 0.11, pull: 1, count: 17 } },
    sandCloud: { about: 'A broad current pulls a cloud of fine sand out of the gravel.', colors: ['#88dfff', '#366497', '#efa849'], params: { radius: 1.75, count: 42, flake: 0.053, curl: 1.9 } },
    narrowJet: { about: 'A slim hose draws a tight, fast jet from between rocks.', params: { radius: 0.8, depth: 1.7, bore: 0.115, pull: 3, current: 0.045 }, speed: 1.2 },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});
