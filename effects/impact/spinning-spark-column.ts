import { defineEffect, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/types.ts';

function column(fx: Fx, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const half = p.height! * 0.5 * k;
  const radius = p.radius! * k;
  const phase = fx.rand.angle();
  const spin = (calm ? 0.45 : p.spin!) * Math.PI * 2;
  const rows = Math.round(p.rows!);
  const throwSpeed = p.throwSpeed! * k * (calm ? 0.32 : 1);
  const split = p.split!;

  // The centre unzips first. Each ribbon hands its last position to a fan of free sparks.
  for (let i = 0; i < rows; i++) {
    const h = 2 * i / (rows - 1) - 1;
    const at = 0.12 * Math.abs(h);
    const release = split + 0.15 * Math.abs(h);
    const y = half * h;
    for (let j = 0; j < 2; j++) {
      const body = (i + j) % 3 === 0 ? 'secondary' : j ? 'accent' : 'primary';
      const tail = j ? 'primary' : 'accent';
      const base = phase + h * 5.5 + j * Math.PI + fx.rand.range(-0.12, 0.12);
      const orbit = radius * (0.83 + 0.17 * h * h) * fx.rand.range(0.9, 1.08);
      const length = fx.rand.range(1.15, 1.95);
      const weight = p.width! * k * fx.rand.range(0.78, 1.24);
      const angle = (u: number) => {
        const t = at + u * (release - at);
        return base + spin * (0.68 + 0.52 * t) * t;
      };
      const path = (s: number, u: number): Vec2 => {
        const a = angle(u) - (1 - s) * length;
        const r = orbit * (1 - 0.55 * (1 - u) ** 4 - 0.22 * u ** 6);
        return [r * Math.cos(a), y * (1 - 0.6 * (1 - u) ** 3) + r * 0.24 * Math.sin(a) - k * 0.16 * (1 - s)];
      };
      fx.ribbon({
        name: j ? 'outerStreaks' : 'innerStreaks', at, dur: release - at, path, segments: 9,
        width: u => weight * (1 - 0.32 * Math.sin(angle(u) - 0.4 * length)) * Math.min(1, u * 6, (1 - u) * 15),
        taper: s => Math.sin(Math.PI * s) * (0.32 + 1.35 * s),
        color: [tail, body, body, 'core'], glow: 0.7,
      });
      const tip = path(1, 1);
      const side = tip[0] > 0 ? 1 : -1;
      fx.sprites({
        name: 'splinters', at: release - 0.025, from: { shape: 'point', at: tip },
        sprite: 'spark', count: p.count! * fx.intensity, emit: 0.045, life: [0.26, 0.55],
        dir: side > 0 ? -h * 0.24 : Math.PI + h * 0.24, spread: 1.32,
        speed: [throwSpeed * 0.35, throwSpeed], drag: 3.7, gravity: 3.8 * k,
        size: [weight * 0.33, weight * 0.64], aspect: [1.9, 4.3 - 1.35 * fx.look.solid],
        sizeOver: keys([0, 0.65], [0.13, 1], [0.48, 0.64], [1, 0]),
        color: ['core', body, body, 'secondary'], glow: 0.85,
      });
    }
  }

  fx.sprites({
    name: 'embers', sprite: 'mote', from: { shape: 'box', w: radius * 1.2, h: half * 1.85 },
    count: rows * p.count! * 2 * fx.intensity, emit: split, life: [0.22, 0.46],
    speed: [0.08 * k, 0.52 * k], gravity: -1.8 * k, size: [0.045 * k, 0.115 * k],
    sizeOver: keys([0, 0], [0.26, 1], [1, 0]), color: ['accent', 'primary', 'secondary'], glow: 0.8,
  });
  fx.sprites({
    name: 'embers', sprite: 'spark', at: split, emit: 0.08, life: [0.33, 0.64],
    from: { shape: 'line', from: [0, -half * 0.8], to: [0, half * 0.8] },
    count: rows * p.count! * fx.intensity, dir: 0, spread: 2 * Math.PI,
    speed: [0.1 * throwSpeed, 0.42 * throwSpeed], gravity: 5 * k, drag: 2.8,
    size: [p.width! * k * 0.25, p.width! * k * 0.6], aspect: [1.1, 2.4],
    sizeOver: keys([0, 0.4], [0.18, 1], [0.66, 0.7], [1, 0]), color: ['core', 'accent', 'secondary'], glow: 0.75,
  });
  fx.sprites({
    name: 'fracture', sprite: 'flare', at: split - 0.065, life: [0.12, 0.22], count: 5 * fx.intensity,
    from: { shape: 'disc', r: radius * 0.33 }, size: [0.13 * k, 0.28 * k], aspect: [1.6, 3.2],
    sizeOver: keys([0, 0], [0.31, calm ? 0.45 : 1], [1, 0]), color: ['core', 'primary', 'accent'], glow: 0.8,
  });
  fx.feel({ at: split, shake: 0.14 });
  fx.sound('charge', { volume: 0.48, pitch: 1.25 });
  fx.sound('zap', { at: split, volume: 0.8 });
  fx.sound('sparkle', { at: split + 0.12, volume: 0.42 });
}

export default defineEffect({
  id: 'impact.spinning-spark-column',
  title: 'Spinning spark column breaks apart',
  category: 'impact',
  use: 'Centre it on a disrupted spell as two coils of sparks spin up and burst sideways from the middle out.',
  find: {
    en: ['spinning spark column breaks apart', 'shattering spark vortex', 'swirling pillar of sparks', 'bursting electric helix'],
    zh: ['旋转火花柱崩散', '火星漩涡炸开', '螺旋电光柱碎裂'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.56, extent: 2.8, extentMax: 3.7,
  kind: 'spray', objects: [], elemental: true,
  params: {
    height: { default: 3.45, min: 2.4, max: 4.4, about: 'Distance between the top and bottom spark orbits.' },
    radius: { default: 0.69, min: 0.42, max: 0.96, about: 'Radius of the spinning column before it pinches in.' },
    rows: { default: 14, min: 9, max: 18, about: 'Number of pairs of streaks stacked up the column.' },
    width: { default: 0.165, min: 0.11, max: 0.22, about: 'Thickness of each streak and its broken sparks.' },
    spin: { default: 2.15, min: 1.1, max: 3.1, about: 'Turns per second as the column winds up.' },
    split: { default: 0.62, min: 0.43, max: 0.78, about: 'Seconds before the middle breaks open.' },
    count: { default: 3, min: 2, max: 5, about: 'Sparks released by each streak as it breaks.' },
    throwSpeed: { default: 8.4, min: 5, max: 11, about: 'Launch speed of the fastest sparks flying out to either side.' },
  },
  variants: {
    fireWhirl: { about: 'A wide copper whirl spits a dense shower of hot cinders.', colors: ['#ff8b25', '#c32d24', '#ffde57'], params: { radius: 0.94, count: 5, spin: 2.9 } },
    frostSpire: { about: 'A tall narrow spiral cracks slowly into heavy ice splinters.', colors: ['#65cfff', '#5161cf', '#a1ffef'], params: { height: 4.3, radius: 0.45, width: 0.17, rows: 10, spin: 1.25, split: 0.76 } },
    shortCircuit: { about: 'A squat violet coil snaps early and flings its sparks far to both sides.', colors: ['#ea60ff', '#7233df', '#5af7ff'], params: { height: 2.45, split: 0.44, throwSpeed: 10.8, rows: 11 }, parts: { embers: { off: true } } },
  },
  build(fx) { column(fx, false); },
  reduced(fx) { column(fx, true); },
});
