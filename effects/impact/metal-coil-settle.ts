import { defineEffect } from '../../core/index.ts';

const duration = 1.65;
const pi = Math.PI;
type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function settle(fx: Builder, calm: boolean) {
  const { radius, wire, turns, height, depth, recoil, cycles, damping, lean } = fx.p as Record<'radius' | 'wire' | 'turns' | 'height' | 'depth' | 'recoil' | 'cycles' | 'damping' | 'lean', number>;
  const count = Math.round(turns);
  const hoop = count === 1;
  const k = Math.sqrt(fx.intensity);
  const hand = fx.rand.range(-1, 1) < 0 ? -1 : 1;
  const phase = fx.rand.range(0, 0.4);
  const power = calm ? 0.22 : 1;
  const wireLife = duration * 0.95;
  const frequency = cycles * (calm ? 0.48 : 1);
  const die = (u: number) => Math.exp(-damping * u) * power;
  const stroke = (u: number) => {
    const v = Math.min(1, Math.max(0, (1 - u) / 0.22));
    return v * v * (3 - 2 * v);
  };
  const wave = (u: number) => 2 * pi * frequency * u;
  // A winding cannot compress past the thickness of the stock.
  const rest = Math.max(height, wire * count * 1.35);
  const travel = Math.min(rest * recoil, rest - wire * count);
  const pitch = (u: number) => rest - travel * die(u) * Math.cos(wave(u));
  const bounce = (u: number) => hoop ? height * recoil * die(u) * Math.abs(Math.sin(wave(u) * 0.5)) : 0;
  const tilt = (u: number) => hand * lean * die(u) * Math.sin(wave(u) * 0.78 + phase);

  // Both halves meet at the side tangents. Draw every far side before the near
  // sides so a compressed winding hides the wire behind it, not the one ahead.
  for (const front of [false, true]) {
    for (let i = 0; i < count; i++) {
      const path = (s: number, u: number, ridge: number): [number, number] => {
        const a = (s + (front ? 1 : 0)) * pi;
        const h = (i + a / (2 * pi)) / count;
        const x = -Math.cos(a) * radius;
        const arc = Math.sin(a) * depth * radius;
        const swing = tilt(u);
        const dx = hoop ? 0 : h * h * swing;
        const lift = hoop ? radius * (Math.hypot(depth, swing) - depth) : 0;
        const y = hoop ? bounce(u) + lift + x * swing : pitch(u) * h + x * swing * h * 0.36;
        const scale = k * stroke(u);
        return [scale * (x + dx), scale * (depth * radius + y + arc + ridge * wire)];
      };
      fx.ribbon({
        name: 'wire', dur: wireLife, segments: hoop ? 24 : 12, path: (s, u) => path(s, u, 0),
        width: u => wire * k * stroke(u), taper: () => 1, head: 1, tail: 0, glow: 0,
        color: front ? ['secondary', 'primary', 'accent', 'primary', 'secondary'] : 'secondary',
      });
      fx.ribbon({
        name: 'bevel', dur: wireLife, segments: hoop ? 24 : 12, path: (s, u) => path(s, u, 0.14),
        width: u => wire * k * 0.48 * stroke(u), taper: () => 1, head: 1, tail: 0, glow: 0.1,
        color: front ? ['primary', 'core', 'primary', 'accent', 'accent', 'core', 'primary'] : ['primary', 'accent', 'primary'],
      });
      if (front) {
        fx.ribbon({
          name: 'glints', dur: wireLife, segments: 8,
          path: (s, u) => path(0.16 + s * 0.19 + 0.18 * tilt(u), u, 0.22),
          width: u => wire * k * 0.25 * stroke(u), taper: s => Math.sin(pi * s),
          head: 1, tail: 0, color: 'core', glow: 0.4,
        });
      }
    }
  }

  // Small paired ticks contract with each return to the seat.
  for (let j = 0; j < Math.min(3, frequency * 0.7); j++) {
    const at = wireLife * j / frequency;
    const strength = die(j / frequency);
    fx.sound('hit', { at, volume: 0.55 * strength, pitch: 1.35 + j * 0.14 });
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'ticks', at, dur: 0.18, segments: 3,
        path: (s, u) => [side * k * (radius + wire + (u + s) * 0.32 * strength), k * (0.04 + s * 0.15 * strength)],
        width: u => wire * k * 0.7 * strength * (1 - u), taper: s => 1 - s * 0.8,
        head: 1, tail: 0, color: ['accent', 'primary'], glow: 0.25,
      });
    }
  }
}

export default defineEffect({
  id: 'impact.metal-coil-settle',
  title: 'Metal coil settling back',
  category: 'impact',
  use: 'Place at the foot of a compressed metal spring as the load lifts and the turns settle back to their resting spacing.',
  find: {
    en: ['metal coil settling back', 'spring recoil', 'compression spring rebound', 'damped steel spring', 'coil spring wobble'],
    zh: ['金属弹簧回弹', '螺旋弹簧复位', '弹簧振动衰减', '压簧回稳'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, center: [0, 1.22], extent: 1.68, extentMax: 2.55,
  kind: 'jolt', objects: [],
  params: {
    radius: { default: 0.83, min: 0.54, max: 1.12, about: 'Radius of the winding in units.' },
    wire: { default: 0.15, min: 0.1, max: 0.2, about: 'Thickness of the metal stock.' },
    turns: { default: 5, min: 1, max: 7, about: 'Number of turns, rounded to a whole winding; one closes into a bouncing ring.' },
    height: { default: 1.74, min: 1.25, max: 2.1, about: 'Resting rise of the helix or the travel available to a loose ring.' },
    depth: { default: 0.27, min: 0.18, max: 0.39, about: 'Visible depth of each turn as a fraction of its radius.' },
    recoil: { default: 0.64, min: 0.26, max: 0.8, about: 'Fraction of the spring travel released at the first rebound.' },
    cycles: { default: 3.7, min: 2.4, max: 5, about: 'Number of oscillations over the play.' },
    damping: { default: 4.4, min: 3, max: 7, about: 'How quickly successive rebounds lose their energy.' },
    lean: { default: 0.32, min: 0.08, max: 0.55, about: 'Sideways travel at the free end or tilt of a loose ring.' },
  },
  variants: {
    bouncingRing: {
      about: 'A loose steel ring hops on its rim and rocks flat after the last bounce.',
      params: { turns: 1, radius: 1.04, wire: 0.19, depth: 0.36, recoil: 0.8, height: 2.1, damping: 3.3, lean: 0.5 },
      colors: ['#96bbd5', '#374665', '#d5ecf4', '#ffffff'],
    },
    hoveringMagnet: {
      about: 'A red and blue ring magnet wobbles in midair and steadies into a level hover.',
      params: { turns: 1, radius: 0.62, wire: 0.2, depth: 0.39, recoil: 0.26, height: 1.25, cycles: 3.6, damping: 4.8, lean: 0.55 },
      colors: ['#ff273a', '#1258eb', '#ff4948', '#e5fbff'],
      parts: { ticks: { off: true }, wire: { size: 1.45 }, bevel: { off: true } }, speed: 0.84, scale: 1.3,
    },
    heavyGauge: {
      about: 'A squat copper suspension spring gives a slow, heavy kick and quickly steadies.',
      params: { turns: 3, radius: 1.02, wire: 0.2, cycles: 2.5, height: 1.35, damping: 6.2 },
      colors: ['#d57c4e', '#703041', '#f4af61', '#fff3cf'], speed: 0.85,
    },
    fineWire: {
      about: 'A tall, narrow return spring vibrates rapidly after a light trigger releases it.',
      params: { turns: 7, radius: 0.56, wire: 0.1, height: 2, cycles: 5, damping: 3.4, lean: 0.15 },
      speed: 1.18,
    },
  },
  build(fx) { settle(fx, false); },
  reduced(fx) { settle(fx, true); },
});
