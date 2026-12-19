import { defineEffect, ease, keys, type Fx } from '../../core/index.ts';
import { burst, disc, glow } from '../../shapes/basic.ts';

type Controls = 'height' | 'radius' | 'depth' | 'width' | 'climb' | 'count' | 'gauge';

function build(fx: Fx<Controls>) {
  const { height, radius, depth, width, climb, count, gauge } = fx.p as Record<Controls, number>;
  const calm = fx.reduced;
  const k = Math.sqrt(fx.intensity);
  const h = height * k;
  const phase = fx.rand.range(0, Math.PI * 2);
  const travel = (u: number) => {
    const t = Math.min(1, u / climb);
    return calm ? 0.5 + 0.16 * ease.inOut(t) : 0.6 * t + 0.4 * ease.inOut(t);
  };
  const rise = (u: number) => h * (0.1 + 0.88 * travel(u));
  const span = (u: number) => k * (0.32 + (radius - 0.32) * (0.65 * travel(u) + 0.35 * ease.out(travel(u))));
  const shine = keys([0, 0], [0.09, 1], [0.69, 1], [0.81, 0.83], [0.91, 0]);
  const band = (u: number) => width * k * shine(u) * (0.84 + 0.42 * travel(u));
  const retract = (u: number) => calm ? 0 : 0.5 * ease.inOut(Math.max(0, Math.min(1, (u - 0.81) / 0.1)));
  const ends = { tail: retract, head: (u: number) => 1 - retract(u) };
  const solid = fx.look.solid > 0;

  // Split the ellipse at its tangencies so the mast hides just the far rim.
  const arc = (side: number) => (s: number, u: number): [number, number] => {
    const a = Math.PI * s;
    return [span(u) * Math.cos(a), rise(u) + side * depth * span(u) * Math.sin(a)];
  };
  for (const side of [1, -1]) {
    const path = arc(side);
    if (side < 0) {
      const mastLife = fx.duration * 0.94;
      const hold = keys([0, 0.52], [0.085, 1], [0.85, 1], [1, 0]);
      const shaft = (u: number) => gauge * k * hold(u);
      fx.ribbon({ name: 'mast', dur: mastLife, path: s => [0, h * s], segments: 10, width: shaft,
        taper: s => 1.25 - 0.56 * s, color: ['secondary', 'primary', 'secondary'], glow: 0 });
      fx.ribbon({ name: 'mast', dur: mastLife, path: (s, u) => [-shaft(u) * (0.32 - 0.16 * s), h * s], segments: 6,
        width: u => shaft(u) * 0.23, taper: () => 1, color: ['accent', 'core', 'primary'], glow: 0.12 });
      for (const [level, length, thick] of [[0.025, 1.65, 0.84], [0.09, 0.93, 0.53], [0.84, 1.63, 0.38], [0.94, 0.92, 0.34]] as const) {
        fx.ribbon({ name: 'mast', dur: mastLife, path: (s, u) => [(2 * s - 1) * length * shaft(u), h * level], segments: 6,
          width: u => shaft(u) * thick, taper: () => 1, color: ['secondary', 'primary', 'secondary'], glow: 0 });
      }
      fx.shape(disc, { name: 'mast', dur: mastLife, pos: [0, h], size: u => shaft(u) * 1.15,
        color: 'secondary', color2: 'accent', p: { hole: -0.1, radius: 0.54, bloom: 0.25 }, glow: 0.14 });
      fx.shape(glow, { name: 'contact', pos: u => [0, rise(u)], size: u => 0.54 * k * shine(u),
        color: 'primary', alpha: solid ? 0.24 : 0.72, glow: 0.84 });
      fx.shape(burst, { name: 'contact', pos: u => [0, rise(u)],
        size: [u => k * 0.35 * shine(u), u => k * 0.48 * shine(u)],
        color: 'accent', color2: 'core', glow: 0.58, p: { spikes: 4, sharp: 2.7, jitter: 0, inner: 0.19 } });
    }
    fx.ribbon({ name: 'ring', path, ...ends, width: u =>band(u) * (side > 0 ? 0.83 : 1.14), segments: 48,
      taper: s => 0.78 + 0.22 * Math.sin(Math.PI * s),
      color: side > 0 ? ['primary', 'secondary', 'accent'] : ['primary', 'accent', 'primary'], glow: 0.32 });
    fx.ribbon({ name: 'filament', path, ...ends, width: u =>0.36 * band(u), segments: 48,
      taper: () => 1, color: side > 0 ? ['accent', 'primary', 'accent'] : ['core', 'core', 'accent'], glow: 0.74 });
  }

  // The glints slide along the near edge, never drifting free of the climbing wave.
  const n = Math.max(1, Math.round(count * k));
  for (let i = 0; i < n; i++) {
    const start = (i + fx.rand.range(0.24, 0.76)) / n;
    const angle = (u: number) => Math.PI * (start + (calm ? 0 : 0.18 / n) * Math.sin(phase + 4 * u));
    const size = fx.rand.range(0.19, 0.32) * k;
    fx.shape(burst, { name: 'glints', pos: u => [span(u) * Math.cos(angle(u)), rise(u) - depth * span(u) * Math.sin(angle(u))],
      size: u => size * shine(u) * (calm ? 0.7 : Math.max(0, 1 - 3 * retract(u)) * (0.68 + 0.32 * Math.cos(phase + i * 2.4 + u * 12))),
      color: 'accent', color2: 'core', glow: 0.78, p: { spikes: 4, inner: 0.21, sharp: 2.4, jitter: 0 } });
  }
  fx.sound('chime', { at: 0.05, pitch: 0.84, volume: 0.42 });
  fx.sound('chime', { at: climb * fx.duration, pitch: 1.26, volume: 0.54 });
}

export default defineEffect({
  id: 'light.mast-ring', title: 'Expanding light ring climbs a mast', category: 'light',
  use: 'Play at the foot of a signal mast when it comes online to send a widening halo up to its tip.',
  find: {
    en: ['expanding light ring climbs mast', 'widening halo rises around antenna', 'signal tower activation', 'glowing hoop travels up pole'],
    zh: ['沿桅杆上升扩大的光环', '天线升起光圈', '信号塔激活', '沿杆向上扩散的光波'],
  },
  events: ['achievement'], kind: 'rings', objects: ['mast'], elemental: true,
  timing: 'once', duration: 1.55, center: [0, 1.84], extent: 2.18, extentMax: 3.28,
  params: {
    height: { default: 3.2, min: 2.45, max: 3.95, about: 'Height of the mast and the distance the halo climbs.' },
    radius: { default: 1.83, min: 1.12, max: 2.45, about: 'Radius of the ring at the top of the mast.' },
    depth: { default: 0.29, min: 0.2, max: 0.42, about: 'Apparent depth of the tilted ring relative to its radius.' },
    width: { default: 0.18, min: 0.11, max: 0.24, about: 'Thickness of the band around the bright filament.' },
    climb: { default: 0.8, min: 0.58, max: 0.83, about: 'Fraction of the play spent climbing before the crest sounds.' },
    count: { default: 4, min: 2, max: 8, about: 'Number of moving glints on the near rim.' },
    gauge: { default: 0.17, min: 0.11, max: 0.24, about: 'Width of the mast shaft and its fittings.' },
  },
  variants: {
    relay: { about: 'A narrow blue pulse races up a tall radio relay.', colors: ['#30afff', '#4432ab', '#58ffed'],
      params: { radius: 1.22, height: 3.85, depth: 0.38, climb: 0.62, width: 0.11, count: 2 } },
    broadcast: { about: 'A wide amber ring spreads slowly above a short transmitter.', colors: ['#ffad26', '#bd3a36', '#fff56c'],
      params: { radius: 2.4, height: 2.6, width: 0.21, gauge: 0.23, count: 7, climb: 0.83 } },
    silentScan: { about: 'A shallow green sweep scans an existing pole without sound or glints.',
      colors: ['#48efab', '#15737e', '#baff8b'], objects: false, volume: 0, parts: { glints: { off: true } },
      params: { depth: 0.2, width: 0.12, climb: 0.7 } },
  },
  build, reduced: build,
});
