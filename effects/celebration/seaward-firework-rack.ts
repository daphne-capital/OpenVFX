import { clamp01, defineEffect, fall, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, disc } from '../../shapes/basic.ts';

type Control = 'tilt' | 'turnTime' | 'tubeLength' | 'spacing' | 'reach' | 'interval' | 'sparks' | 'swell';
// The last drawing closes before the play ends, including in stepped styles.
const duration = 2.42;
const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };

function sequence(calm: boolean) {
  return function build(fx: Fx) {
    const { tilt, turnTime, tubeLength, spacing, reach, interval, sparks, swell } = fx.p as Record<Control, number>;
    const phase = fx.rand.range(0, TAU);
    const weight = Math.sqrt(fx.intensity);
    const locked = 0.13 + turnTime;
    const first = locked + 0.12;
    const flight = calm ? 0.62 : 0.52;
    const closeAt = Math.max(1.92, first + 2 * interval + flight);
    const scale = (u: number) => 1 - smooth((u * duration - closeAt) / (duration - closeAt));
    const angle = (u: number) => {
      const t = clamp01((u * duration - 0.13) / turnTime);
      return tilt * (calm ? 0.55 + 0.45 * smooth(t) : smooth(t) + 0.045 * Math.sin(Math.PI * t) ** 2);
    };
    // The axle stays planted. All three loaded rockets rotate in the same local frame as the rack.
    const point = (x: number, y: number, u: number, moving: boolean): [number, number] => {
      const a = moving ? angle(u) : 0;
      const k = scale(u);
      return [k * (x * Math.cos(a) + y * Math.sin(a)), k * (y * Math.cos(a) - x * Math.sin(a))];
    };
    const bar = (name: 'pier' | 'stand' | 'rack', x: number, y: number, dx: number, dy: number, width: number, color: Role) => {
      fx.ribbon({ name, dur: duration, segments: 2, taper: () => 1, color,
        width: u => width * scale(u), path: (s, u) => point(x + s * dx, y + s * dy, u, name === 'rack') });
    };

    // Broken parallel crests put the open water on the seaward side of the pier.
    for (let j = 0; j < 4; j++) {
      const start = [0.38, 0.83, 0.05, 1.72][j]!;
      const span = [3.25, 2.24, 1.19, 1.94][j]!;
      const drift = calm ? 0.35 : 1;
      const crest = (s: number, u: number, depth: number): [number, number] => {
        const x = start + span * s;
        const wave = x * 7.8 + phase - drift * u * 8 + j * 1.7;
        return point(x, -0.85 - depth - Math.min(j, 2) * 0.19 + swell * (Math.sin(wave) - 0.24 * Math.cos(2 * wave)), u, false);
      };
      if (!j) fx.ribbon({ name: 'sea', dur: duration, segments: 56, path: (s, u) => crest(s, u, 0.048),
        width: u => 0.2 * scale(u), taper: s => Math.sin(Math.PI * s) ** 0.4, color: 'secondary' });
      fx.ribbon({ name: 'sea', dur: duration, segments: 56,
        width: u => (j === 0 ? 0.115 : 0.098) * scale(u), taper: s => Math.sin(Math.PI * s) ** 0.4,
        color: j % 2 ? ['secondary', 'primary', 'secondary'] : ['primary', 'core', 'primary'],
        path: (s, u) => crest(s, u, 0) });
    }
    for (const x of [-0.94, 0.53]) {
      bar('pier', x, -1.08, 0, 0.48, 0.18, 'secondary');
      bar('pier', x, -0.86, 0, 0.09, 0.19, 'accent');
    }
    bar('pier', -1.18, -0.65, 1.96, 0, 0.19, 'secondary');
    bar('pier', -1.18, -0.56, 1.96, 0, 0.055, 'primary');
    for (const side of [-1, 1]) bar('stand', 0, 0, side * 0.5, -0.58, 0.16, 'primary');

    const gauge = spacing * 0.74;
    const half = spacing * 1.54;
    for (const x of [-spacing, 0, spacing]) {
      bar('rack', x, -0.14, 0, tubeLength + 0.14, gauge, 'secondary');
      bar('rack', x - gauge * 0.21, -0.08, 0, tubeLength, gauge * 0.37, 'primary');
      bar('rack', x, tubeLength - 0.14, 0, 0.14, gauge * 1.17, 'accent');
    }
    bar('rack', -half, 0, 2 * half, 0, 0.28, 'secondary');
    bar('rack', -half, tubeLength * 0.57, 2 * half, 0, 0.15, 'accent');
    bar('rack', -half, tubeLength * 0.57 + 0.058, 2 * half, 0, 0.038, 'core');
    const hub = { hole: -0.1, radius: 0.62, bloom: 0.2 };
    fx.shape(disc, { name: 'stand', dur: duration, size: u => 0.41 * scale(u), color: 'secondary', color2: 'primary', p: hub });
    fx.shape(disc, { name: 'stand', dur: duration, size: u => 0.22 * scale(u), color: 'accent', color2: 'core', p: hub });

    fx.sound('whoosh', { at: 0.13, volume: 0.22, pitch: 0.73 });
    fx.sound('hit', { at: locked, volume: 0.24, pitch: 1.4 });
    for (let i = 0; i < 3; i++) {
      const x = (1 - i) * spacing;
      const at = first + i * interval;
      const color: Role = i === 1 ? 'primary' : 'accent';
      const distance = reach * fx.rand.range(0.93, 1.03) * (calm ? 0.48 : 1);
      const advance = (time: number) => {
        const t = clamp01((time - at) / flight);
        return distance * (t * (1.28 - 0.28 * t));
      };
      const end = at + flight;
      const size = (u: number) => scale(u) * (1 - smooth((u * duration - end + 0.12) / 0.12));
      const muzzle = point(x, tubeLength, at / duration, true);
      fx.ribbon({ name: 'trails', at, dur: flight + 0.14, segments: 10, color: ['secondary', color, 'core'], glow: 0.72,
        width: u => gauge * 0.57 * weight * fall(0.71)(u), taper: s => 0.12 + 0.88 * s,
        path: (s, u) => {
          const t = at + u * (flight + 0.14);
          const behind = advance(t - 0.26);
          return point(x, tubeLength + behind + s * (advance(t) - behind), at / duration, true);
        } });
      fx.ribbon({ name: 'rockets', dur: duration, segments: 3, taper: () => 1, color: ['primary', 'core', color],
        width: u => gauge * 0.62 * size(u),
        path: (s, u) => point(x, tubeLength + advance(u * duration) + 0.24 * s * size(u), u, true) });
      fx.ribbon({ name: 'rockets', dur: duration, segments: 3, taper: s => 1 - s, color,
        width: u => gauge * 1.18 * size(u),
        path: (s, u) => point(x, tubeLength + advance(u * duration) + (0.22 + 0.29 * s) * size(u), u, true) });
      fx.ribbon({ name: 'rockets', dur: duration, segments: 3, taper: s => 1 - 0.48 * s, color: ['accent', 'secondary'],
        width: u => gauge * 0.95 * size(u),
        path: (s, u) => point(x, tubeLength + advance(u * duration) + 0.1 * s * size(u), u, true) });
      fx.shape(burst, { name: 'trails', at, dur: flight, color: 'primary', color2: 'core', glow: 0.75,
        pos: u => point(x, tubeLength + advance(at + u * flight), (at + u * flight) / duration, true),
        size: u => gauge * (calm ? 0.43 : 0.76 + 0.1 * Math.sin(21 * u + phase)) * weight * fall(0.74)(u),
        p: { spikes: 5, inner: 0.44, jitter: 0.23 } });
      fx.shape(burst, { name: 'ignition', pos: muzzle, at, dur: 0.21, color, color2: 'core', glow: 0.68,
        size: u => (calm ? 0.22 : 0.46) * weight * fall(0.13)(u), p: { spikes: 7, inner: 0.35, jitter: 0.24 } });
      fx.sprites({ name: 'sparks', at, from: { shape: 'point', at: muzzle }, sprite: 'spark',
        count: sparks * fx.intensity, emit: 0.065, life: [0.16, 0.35], dir: Math.PI / 2 - tilt,
        spread: 1.25, speed: calm ? [0.7, 1.3] : [1.4, 3.7], drag: 2.4, gravity: 4.2,
        color: ['core', color, 'secondary'], glow: 0.75, size: [0.045, 0.071], aspect: [1.2, 2.4], sizeOver: fall(0.15) });
      fx.sound('pop', { at, pitch: 1 + 0.12 * i, volume: 0.36 });
    }
  };
}

export default defineEffect({
  id: 'celebration.seaward-firework-rack', title: 'Firework rack tilts seaward', category: 'celebration',
  use: 'Place the hinge at the edge of a pier to tip three fireworks toward the water on the right before launching them in sequence.',
  find: {
    en: ['firework launch rack tilts seaward', 'pier fireworks launcher pivots over water', 'angled festival rocket salvo', 'swivelling firework tubes'],
    zh: ['烟花发射架向海倾斜', '码头烟火架转向水面', '海边烟花依次升空'],
  },
  events: ['victory'], timing: 'once', duration: 2.5, center: [1.15, 1.35], extent: 2.85, extentMax: 3.95,
  kind: 'sweep', objects: ['pier', 'stand', 'rack', 'sea', 'rockets'], elemental: true,
  params: {
    tilt: { default: 0.76, min: 0.47, max: 1.02, about: 'Seaward tilt from vertical in radians.' },
    turnTime: { default: 0.77, min: 0.46, max: 0.88, about: 'Seconds for the rack to rotate into its firing position.' },
    tubeLength: { default: 1.34, min: 1, max: 1.65, about: 'Tube length above the hinge.' },
    spacing: { default: 0.43, min: 0.35, max: 0.56, about: 'Spacing and calibre of the three tubes.' },
    reach: { default: 2.42, min: 1.55, max: 3.14, about: 'Length of each outgoing rocket trail.' },
    interval: { default: 0.15, min: 0.07, max: 0.19, about: 'Seconds between successive launches.' },
    sparks: { default: 12, min: 4, max: 22, about: 'Sparks scattered by each ignition.' },
    swell: { default: 0.074, min: 0.025, max: 0.13, about: 'Wave height beside the pier.' },
  },
  variants: {
    highArc: { about: 'Long narrow tubes send a gold salvo high over a calm sea.', params: { tilt: 0.47, tubeLength: 1.65, spacing: 0.36, swell: 0.03 }, colors: ['#ffc14a', '#ac4529', '#fff490'] },
    broadside: { about: 'Wide tubes tip low to fire in rapid succession across the waves.', params: { tilt: 1.02, spacing: 0.56, interval: 0.08, turnTime: 0.5, sparks: 21 } },
    lanterns: { about: 'A compact rose and violet rack sends a slow procession of short trails over rough water.', colors: ['#fb698d', '#6944bf', '#ffcb7a'], speed: 0.8, params: { reach: 1.6, tubeLength: 1, interval: 0.19, swell: 0.125, sparks: 6 } },
  },
  build: sequence(false), reduced: sequence(true),
});
