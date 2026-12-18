import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { freezingBank, hoarfrostStar } from '../../shapes/cloud-freeze.ts';

function strike(fx: Fx, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const reach = k * p.radius!;
  const lock = p.freezeTime!;
  const crack = lock + 0.19;
  const swell = keys([0, 0.22], [0.11, 1.04], [0.22, 1], [0.62, 1], [0.78, 0.83], [1, 0]);

  fx.shape(ring, {
    name: 'shock', dur: 0.32, size: reach * (calm ? 0.88 : 1.32),
    color: 'accent', color2: 'primary', glow: 0.48, alpha: fall(0.35),
    p: { radius: ramp(0.08, 0.92, ease.outCubic), width: ramp(0.19, 0.006, ease.out) },
  });
  // The two wings stop moving just before the freeze reaches their far edges.
  for (const side of [-1, 1, 0]) {
    const wing = side !== 0;
    const x = reach * side * fx.rand.range(0.67, 0.76);
    const y = reach * (wing ? fx.rand.range(-0.13, 0.14) : 0.38);
    const r = k * p.billows! * (wing ? fx.rand.range(0.84, 0.99) : 1.04);
    const at = wing ? 0.035 : 0;
    const dur = crack + (wing ? fx.rand.range(0.23, 0.3) : 0.2) - at;
    const travel = (u: number) => (calm ? 0.78 : 0.13) + (calm ? 0.22 : 0.87) * ease.outCubic(Math.min(1, u*dur/0.22));
    fx.shape(freezingBank, {
      name: 'clouds', at, dur, size: u => r*swell(u), pos: u => [x*travel(u), y*travel(u)],
      rot: side * 0.075, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.04,
      p: {
        side: side || 1, teeth: p.icicles!,
        front: u => -1.2 + 2.4 * ease.smooth(Math.min(1, Math.max(0, (u*dur-0.055) / lock))),
      },
    });
  }

  fx.shape(burst, {
    name: 'strike', dur: 0.17, size: u => k * p.punch! * (calm ? 0.65 : 1) * (1 - u*u),
    rot: fx.rand.angle(), color: 'accent', color2: 'core', glow: 0.54,
    p: { spikes: 11, inner: 0.27, sharp: 2.4, radius: ramp(0.55, 0.97, ease.outExpo) },
  });
  fx.shape(hoarfrostStar, {
    name: 'snowflake', at: lock * 0.48, dur: crack + 0.24 - lock * 0.48,
    size: u => k * p.flake! * swell(u), rot: ramp(calm ? 0 : -0.36, 0, ease.outExpo),
    pos: [0, -0.12*k], color: 'core', color2: 'accent', color3: 'secondary', glow: 0.14,
    p: { width: 0.075 },
  });
  fx.sprites({
    name: 'splinters', at: crack, emit: 0.09, sprite: 'shard', count: p.count! * fx.intensity,
    from: { shape: 'box', w: 1.8*reach, h: 0.63*k, at: [0, 0.09*k] },
    dir: Math.PI/2, spread: 5.4, speed: [1.2*k, (calm ? 2.1 : 4.5)*k], gravity: 9*k, drag: 2.8,
    life: [0.29, 0.49], spin: [-6, 6], size: [0.074*k, 0.14*k], aspect: [1.35, 2.18],
    sizeOver: fall(0.48), color: ['core', 'primary', 'accent'], glow: 0.26,
  });
  fx.sprites({
    name: 'rime', at: 0.085, sprite: 'spark', count: 0.65 * p.count! * fx.intensity,
    from: { shape: 'ring', r: 0.17*reach }, speed: [2*reach, (calm ? 3.2 : 6.3)*reach], drag: 4.8,
    life: [0.22, 0.46], size: [0.045*k, 0.086*k], aspect: [1.8, 3.7], sizeOver: fall(0.22),
    color: ['core', 'accent', 'secondary'], glow: 0.62,
  });
  fx.feel(calm ? { hitstop: 45 } : { shake: 0.48, zoom: 0.048, hitstop: 85 });
  fx.sound('heavy', { volume: 0.92, pitch: 0.82 });
  fx.sound('sparkle', { at: lock, volume: 0.58, pitch: 1.36 });
  fx.sound('hit', { at: crack, volume: 0.42, pitch: 1.6 });
}

export default defineEffect({
  id: 'impact.cloud-freeze',
  title: 'Clouds freezing on heavy hit',
  category: 'impact',
  use: 'Play at the point of a heavy blow to freeze its billowing clouds into icicles and shatter them.',
  find: {
    en: ['clouds freezing on heavy hit', 'frozen impact clouds', 'frost slam', 'ice shockwave', 'flash freeze vapor', 'shattering ice mist'],
    zh: ['重击冻结云雾', '冰霜重击', '冲击云结冰', '寒气凝结', '冰晶碎裂'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 1.16, extent: 2.25, extentMax: 2.95,
  elemental: true, kind: 'vapour', objects: [],
  params: {
    radius: { default: 1.36, min: 0.95, max: 1.72, about: 'Spread of the shock and the two outlying clouds.' },
    billows: { default: 1.01, min: 0.74, max: 1.26, about: 'Size of the rolling cloud banks.' },
    freezeTime: { default: 0.25, min: 0.15, max: 0.36, about: 'Seconds for the ice front to cross the vapour.' },
    icicles: { default: 0.63, min: 0.37, max: 0.84, about: 'Length of the ice teeth under each cloud.' },
    flake: { default: 0.79, min: 0.54, max: 1.06, about: 'Radius of the branching frost at the strike.' },
    punch: { default: 1.58, min: 1.08, max: 2.02, about: 'Reach of the first pointed impact flash.' },
    count: { default: 21, min: 9, max: 38, about: 'Number of ice splinters and density of the first spray.' },
  },
  variants: {
    hailstorm: { about: 'A broad blue bank bursts into dense hail after a crushing blow.', colors: ['#64d9ff', '#3045aa', '#bffbff'], params: { count: 38, radius: 1.7, icicles: 0.82, billows: 1.18 } },
    snap: { about: 'A compact, fast freeze for a quick counterattack.', scale: 0.74, speed: 1.38, params: { freezeTime: 0.15, radius: 1, count: 10, punch: 1.18 } },
    deepWinter: { about: 'Slow violet ice grows beneath a large star for a finishing strike.', speed: 0.8, colors: ['#a897ff', '#513189', '#ff99d7'], params: { freezeTime: 0.36, flake: 1.05, icicles: 0.83, punch: 1.95 } },
  },
  build(fx) { strike(fx, false); },
  reduced(fx) { strike(fx, true); },
});
