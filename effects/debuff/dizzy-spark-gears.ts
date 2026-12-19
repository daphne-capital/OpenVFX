import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { dizzyPinion } from '../../shapes/dizzy-pinion.ts';

type Knob = 'radius' | 'count' | 'depth' | 'gearSize' | 'teeth' | 'spin' | 'trail' | 'sparks' | 'throwSpeed';

function build(fx: Fx<Knob>) {
  const { radius, count, depth, gearSize, teeth, spin, trail, sparks, throwSpeed } = fx.p as Record<Knob, number>;
  const calm = fx.reduced;
  const scale = Math.sqrt(fx.intensity);
  const n = Math.round(count);
  const step = TAU / n;
  const start = fx.rand.angle();
  const tilt = fx.rand.range(-0.13, 0.13);
  const rad = scale * radius;
  const close = { size: keys([0, 1], [0.12, 1.04], [0.46, 0.42], [0.63, 0]) };
  const trailClose = { ...close, alpha: keys([0, 1], [0.32, 1], [0.59, 0]) };
  const phase = (u: number) => start + (calm ? 0 : TAU * u + 0.085 * Math.sin(2 * TAU * u));
  const point = (a: number, u: number, lane = 1): Vec2 => {
    const lean = tilt + (calm ? 0 : 0.115 * Math.sin(TAU * u));
    return [rad * lane * Math.cos(a), rad * lane * (depth * Math.sin(a) + lean * Math.cos(a))];
  };

  // Each pair of streaks follows one wheel. Leave a break at the tail to show the direction of travel.
  for (let i = 0; i < n; i++) {
    const arc = (s: number, u: number) => phase(u) + step * (i - trail * (1 - s));
    fx.ribbon({ name: 'orbit', path: (s, u) => point(arc(s, u), u), segments: 28,
      taper: s => Math.sqrt(s), width: 0.108 * scale, color: ['secondary', 'primary', 'accent'], glow: 0.42, close: trailClose });
    fx.ribbon({ name: 'wake', path: (s, u) => point(arc(0.14 + 0.73 * s, u), u, 1.13), segments: 20,
      taper: s => Math.sin(Math.PI * s), width: 0.042 * scale, color: ['primary', 'core'], glow: 0.75, close: trailClose });
  }

  for (let i = 0; i < n; i++) {
    const angle = (u: number) => phase(u) + i * step;
    const clock = fx.rand.angle();
    const width = Math.min(gearSize, radius * Math.sin(step / 2) * depth * 1.13) * scale;
    const size = (u: number) => width * (1 - 0.15 * Math.sin(angle(u)));
    fx.shape(dizzyPinion, {
      name: 'gears', pos: u => point(angle(u), u), size, close,
      color: i % 2 ? 'accent' : 'primary', color2: 'secondary', color3: i % 2 ? 'primary' : 'core', glow: 0.1,
      p: { teeth: Math.round(teeth), turn: u => clock + (calm ? 0 : (i % 2 ? 1 : -1) * TAU * Math.round(spin) * u) },
    });

    // Freeze the contact point at release, then let wind and gravity take the filings away from the rim.
    for (let j = 0; j < 4; j++) {
      const u = (j + (i + fx.rand.range(0.06, 0.64)) / n) / 4;
      const a = angle(u);
      const [x, y] = point(a, u);
      const dir = Math.atan2(Math.sin(a), Math.cos(a)) - 0.62;
      const edge = size(u) * 0.72;
      const v = throwSpeed * scale * (calm ? 0.32 : 1);
      fx.sprites({ name: 'sparks', at: u * fx.duration, sprite: 'spark', count: sparks * fx.intensity,
        from: { shape: 'point', at: [x + edge * Math.cos(dir), y + edge * Math.sin(dir)] },
        dir, spread: 1.92, speed: [0.55 * v, v], gravity: 5 * scale, drag: 2.6, life: [0.22, 0.35],
        size: [0.05 * scale, 0.078 * scale], aspect: [1.7, 3.1], sizeOver: t => 1 - t * t,
        color: ['core', 'accent', 'primary'], glow: 0.85, close: { size: keys([0, 1], [0.35, 0]) } });
    }
  }
  fx.sound('coin', { pitch: 0.68, volume: 0.34 });
}

export default defineEffect({
  id: 'debuff.dizzy-spark-gears', title: 'Dizzy gear ring shedding sparks', category: 'debuff',
  use: 'Place just above a stunned character’s head and stop the circling gears when control returns.',
  find: {
    en: ['dizzy gear ring shedding sparks', 'sparking cogs orbit overhead', 'clockwork stun halo', 'spinning gears of confusion'],
    zh: ['眩晕齿轮环飞溅火花', '头顶旋转的齿轮', '机械眩晕光环', '齿轮绕圈冒火星'],
  },
  events: ['debuff.stun'], timing: 'sustained', duration: 2, release: 0.45, elemental: true,
  extent: 2.08, extentMax: 2.84, kind: 'orbit', objects: ['gears'],
  params: {
    radius: { default: 1.14, min: 0.95, max: 1.56, about: 'Half the width of the orbit between the axles.' },
    count: { default: 4, min: 3, max: 5, about: 'Number of toothed wheels around the ring.' },
    depth: { default: 0.49, min: 0.36, max: 0.7, about: 'Height of the orbit relative to its width.' },
    gearSize: { default: 0.39, min: 0.24, max: 0.49, about: 'Wheel radius, limited by the clearance between axles.' },
    teeth: { default: 8, min: 6, max: 10, about: 'Square teeth cut into each rim.' },
    spin: { default: 2, min: 1, max: 4, about: 'Full turns on each axle per orbit.' },
    trail: { default: 0.94, min: 0.52, max: 1.06, about: 'Fraction of the gap between gears swept by a streak.' },
    sparks: { default: 4, min: 2, max: 7, about: 'Hot filings thrown from a passing tooth at each contact.' },
    throwSpeed: { default: 3.1, min: 1.6, max: 4.6, about: 'Launch speed of the sparks in units per second.' },
  },
  variants: {
    overheat: { about: 'A frantic copper trio showers a malfunctioning machine with bright sparks.',
      colors: ['#ff7631', '#9a3041', '#ffce49', '#fff8ca'], speed: 1.32, params: { count: 3, sparks: 7, spin: 4, gearSize: 0.48 } },
    pocketWatch: { about: 'A small, slow ring of finely cut pinions marks a brief daze.',
      scale: 0.74, speed: 0.72, params: { count: 5, teeth: 10, depth: 0.63, sparks: 2, throwSpeed: 1.7 } },
    staticShock: { about: 'Short violet trails and long electric sparks signal a disabling shock.',
      colors: ['#8d62ff', '#493295', '#32e8ff', '#fff3fc'], params: { trail: 0.57, throwSpeed: 4.6, teeth: 6, depth: 0.39 }, parts: { wake: { off: true } } },
  },
  build, reduced: build,
});
