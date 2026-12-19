import { defineEffect } from '../../core/index.ts';
import { clamp01 } from '../../core/curve.ts';
import { skateDeck, skateInlay, skateWheel } from '../../shapes/rolling-board-stripe.ts';

function smooth(x: number) {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'vehicle.rolling-board-stripe',
  title: 'Brightening stripe on a rolling board',
  category: 'vehicle',
  use: 'Play at the centre of a skateboard as it picks up speed and its deck stripe lights from tail to nose.',
  find: {
    en: ['brightening stripe on rolling board', 'skateboard boost', 'longboard light strip', 'glowing deck stripe', 'skateboard acceleration'],
    zh: ['滑板加速', '滑行中逐渐亮起的灯带', '滑板发光条纹', '长板灯带'],
  },
  events: ['dash'],
  timing: 'once', duration: 1.5, extent: 2.05, extentMax: 2.65,
  kind: 'pathpulse', objects: ['deck', 'wheels'],
  params: {
    length: { default: 1.48, min: 1.12, max: 1.8, about: 'Half-length of the deck and its stripe.' },
    depth: { default: 0.4, min: 0.32, max: 0.49, about: 'Visible depth of the grip surface.' },
    wheel: { default: 0.205, min: 0.15, max: 0.26, about: 'Radius of the two visible wheels.' },
    travel: { default: 1.18, min: 0, max: 1.8, about: 'Distance rolled; 0 keeps the stripe centred on game art.' },
    band: { default: 0.14, min: 0.08, max: 0.2, about: 'Thickness of the illuminated centre stripe.' },
    charge: { default: 0.54, min: 0.27, max: 0.7, about: 'Fraction of the play spent lighting the strip.' },
    lines: { default: 3, min: 1, max: 5, about: 'Number of short road streaks passing under the board.' },
  },
  variants: {
    cruiser: { about: 'A long deck with big wheels builds up a wide, steady light.', speed: 0.8,
      params: { length: 1.78, wheel: 0.25, band: 0.19, charge: 0.69, lines: 1 } },
    sprint: { about: 'A compact board fires a narrow stripe in a quick dash.', speed: 1.4, hue: 85,
      params: { length: 1.18, travel: 1.78, charge: 0.28, band: 0.09, lines: 5 } },
    inlay: { about: 'Only the racing stripe lights up, ready to overlay a moving deck.',
      objects: false, parts: { streaks: { off: true } }, params: { travel: 0, band: 0.2 } },
  },
  build(fx) {
    const { length, depth, wheel, travel, band, charge, lines } = fx.p as
      Record<'length' | 'depth' | 'wheel' | 'travel' | 'band' | 'charge' | 'lines', number>;
    const roll = travel * (fx.reduced ? 0.14 : 1);
    const phase = fx.rand.angle();
    const tilt = fx.rand.range(0.09, 0.17);
    const halfHeight = length / 2.65;
    const axle = (depth + 0.17) * halfHeight + wheel * 0.59;
    const size = (u: number) => smooth(u / 0.13) * smooth((0.98 - u) / 0.19);
    const x = (u: number) => roll * (u * (0.52 + 0.48 * u) - 0.44);
    const point = (u: number, a: number, b: number): [number, number] => [
      x(u) + size(u) * (a * Math.cos(tilt) - b * Math.sin(tilt)),
      size(u) * (a * Math.sin(tilt) + b * Math.cos(tilt)),
    ];
    const board = {
      pos: (u: number) => point(u, 0, 0), rot: tilt,
      size: [(u: number) => length * size(u), (u: number) => halfHeight * size(u)] as const,
    };
    const power = (u: number) => smooth((u - 0.08) / (charge * 0.8)) * smooth((0.94 - u) / 0.15);
    const ribbonFade = (u: number) => smooth((0.92 - u) / 0.13);
    const count = Math.max(1, Math.round(lines * Math.sqrt(fx.intensity)));
    for (let i = 0; i < count; i++) {
      const offset = fx.rand.range(0, 0.16) + i / count;
      const span = length * fx.rand.range(0.32, 0.64);
      const pass = (u: number) => (offset + u * (fx.reduced ? 0.2 : 1.6)) % 1;
      fx.ribbon({
        alpha: ribbonFade,
        name: 'streaks', segments: 4, color: ['secondary', 'accent'], glow: 0.32,
        path: (s, u) => point(u, (0.71 - pass(u) * 1.6) * length + (s - 0.5) * span,
          -axle - wheel - 0.045 - i * 0.078),
        width: u => 0.069 * size(u) * Math.sin(Math.PI * pass(u)), taper: s => Math.sin(Math.PI * s),
      });
    }
    for (const sign of [-1, 1]) {
      fx.ribbon({
        alpha: ribbonFade,
        name: 'wheels', segments: 3, color: ['secondary', 'primary'],
        path: (s, u) => point(u, sign * length * (0.63 - 0.045 * s), -axle + s * (wheel * 0.66 + halfHeight * 0.13)),
        width: u => wheel * 0.85 * size(u), taper: s => 0.62 + 0.38 * s,
      });
      fx.shape(skateWheel, {
        name: 'wheels', pos: u => point(u, sign * length * 0.63, -axle), size: u => wheel * size(u),
        color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
        p: { turn: u => sign * phase - x(u) / wheel },
      });
    }
    fx.shape(skateDeck, { name: 'deck', ...board, color: 'secondary', color2: 'primary', color3: 'accent',
      glow: 0, p: { depth } });
    fx.shape(skateInlay, {
      name: 'stripe', ...board, color: 'primary', color2: 'core', color3: 'accent', glow: 0.55,
      p: { band: band * Math.pow(fx.intensity, 0.28), power,
        front: u => fx.reduced ? 1.1 : -0.91 + 1.97 * smooth((u - 0.09) / charge) },
    });
    fx.sound('hit', { at: 0.15, volume: 0.18, pitch: 1.4 });
  },
});
