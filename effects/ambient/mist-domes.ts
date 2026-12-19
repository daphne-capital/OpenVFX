import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { cupola, morningBank } from '../../shapes/mist-domes.ts';

type Params = 'breadth' | 'rise' | 'ribs' | 'sunRadius' | 'depth' | 'drift' | 'clearing' | 'curl';

export default defineEffect({
  id: 'ambient.mist-domes',
  title: 'Domes emerging from morning mist',
  category: 'ambient',
  use: 'Center on the horizon as a city comes into view at daybreak, with its domed rooftops appearing above the fog.',
  find: {
    en: ['domes emerging from morning mist', 'domed city at dawn', 'fog clearing over rounded rooftops', 'cupolas rising from low cloud', 'sunrise skyline reveal'],
    zh: ['穹顶从晨雾中浮现', '圆顶城市日出', '薄雾散去露出屋顶', '清晨云海中的宫殿'],
  },
  kind: 'fog', objects: ['domes', 'sun'], events: ['level.start', 'achievement'],
  timing: 'once', duration: 4.8, extent: 4.15, extentMax: 4.65,
  params: {
    breadth: { default: 1, min: 0.82, max: 1.18, about: 'Width of the domed roofs and their arcades.' },
    rise: { default: 0.66, min: 0.44, max: 0.79, about: 'Height of the curved roof above each cornice in drum units.' },
    ribs: { default: 7, min: 3, max: 11, about: 'Number of meridians crossing the face of each dome.' },
    sunRadius: { default: 0.94, min: 0.48, max: 1.46, about: 'Radius of the sun behind the skyline.' },
    depth: { default: 1, min: 0.72, max: 1.36, about: 'Thickness of the overlapping mist banks.' },
    drift: { default: 1, min: 0.23, max: 2.1, about: 'Lateral travel of the wind combing the cloud tops.' },
    clearing: { default: 0.46, min: 0.28, max: 0.64, about: 'Fraction of the scene taken to clear the roofs.' },
    curl: { default: 0.88, min: 0.26, max: 1.32, about: 'Height of the rolls along the upper edge of the fog.' },
  },
  variants: {
    desert: { about: 'Broad low roofs catch copper light beneath a large sun.',
      colors: ['#eda361', '#683455', '#ffdc87', '#fff4c8'], params: { sunRadius: 1.37, breadth: 1.16, rise: 0.48, depth: 0.78 } },
    winter: { about: 'Tall silver cupolas slowly surface in thick banks of blue haze.',
      colors: ['#8faacd', '#293666', '#c6eeff', '#ffedda'], params: { breadth: 0.86, rise: 0.78, depth: 1.27, drift: 0.44, clearing: 0.61 } },
    brisk: { about: 'A brisk gust reveals finely ribbed roofs before a small bright sun.',
      speed: 1.38, params: { ribs: 11, drift: 2, clearing: 0.3, curl: 1.26, sunRadius: 0.53 } },
  },
  build(fx) {
    const { breadth, rise, ribs, sunRadius, depth, drift, clearing, curl } = fx.p as Record<Params, number>;
    const scale = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const wind = calm ? 0 : drift;
    const opening = (u: number) => ease.smooth(clamp01((u - 0.065) / clearing));
    const closing = (u: number) => ease.smooth(clamp01((u - 0.73) / 0.19));
    const reveal = (u: number) => opening(u) * (1 - closing(u));
    const line = (u: number) => 2.12 - 3.47 * reveal(u);
    const envelope = keys([0, 0], [0.12, 1], [0.79, 1], [0.967, 0]);
    const veil = (u: number) => ease.smooth(envelope(u));
    const sun = keys([0, 0], [0.06, 0], [0.32, 1], [0.74, 1], [0.9, 0]);
    const sunlight = (u: number) => ease.smooth(sun(u));
    const sunX = fx.rand.range(1.09, 1.48);
    fx.shape(disc, {
      name: 'sun', color: 'accent', color2: 'core', glow: 0.21,
      pos: u => [sunX * scale, (calm ? 1.68 : 1.12 + 0.89 * opening(u) - 1.38 * closing(u)) * scale],
      size: u => scale * sunRadius * 1.32 * sunlight(u), alpha: sunlight,
      p: { radius: 0.76, hole: -0.2, bloom: 1.25 },
    });

    function roof(x: number, y: number, radius: number, far: boolean) {
      const base = y + fx.rand.range(-0.065, 0.065);
      const cutoff = (u: number) => (line(u) - base + (far ? 0.31 : 0)) / radius;
      const visible = (u: number) => ease.smooth(clamp01((rise + 0.29 - cutoff(u)) / 0.16));
      fx.shape(cupola, {
        name: 'domes', color: 'secondary', color2: 'primary', color3: far ? 'accent' : 'core', glow: 0,
        pos: [x * scale, base * scale], size: [radius * breadth * scale, radius * scale],
        alpha: visible, p: { waterline: cutoff, rise, ribs: Math.round(ribs), facing: x < sunX ? 1 : -1 },
      });
    }
    function bank(x: number, width: number, level: number, height: number, speed: number, near: boolean) {
      const phase = fx.rand.range(0.2, 4.4);
      const slide = (u: number) => wind * speed * (u - 0.4);
      fx.shape(morningBank, {
        name: near ? 'mist' : 'haze', color: near ? 'primary' : 'secondary', color2: near ? 'core' : 'primary',
        color3: 'accent', glow: 0, alpha: veil,
        pos: u => [(x + 0.23 * slide(u)) * scale,
          (level + (near ? line(u) : (1.36 - level * 0.54) * (1 - reveal(u)))) * scale * veil(u)],
        size: [u => scale * width * Math.sqrt(veil(u)), u => scale * height * depth * veil(u)],
        p: { curl, drift: u => phase - slide(u), density: near ? 0.95 : 0.76 },
      });
    }

    bank(-0.2, 3.87, 0.47, 1.27, -0.47, false);
    roof(-2.73, -0.48, 0.81, true);
    roof(-1.79, 0.18, 1.08, true);
    roof(1.29, 0.13, 0.88, true);
    roof(2.63, -0.31, 0.97, true);
    bank(0.1, 3.96, -0.89, 1.09, 0.93, false);
    roof(-0.28, 0.29, 1.68, false);
    roof(-1.87, -0.84, 1.01, false);
    roof(1.76, -0.66, 1.23, false);
    bank(0.16, 3.88, 0.04, 1.03, 0.77, true);
    bank(-0.92, 3.14, -0.57, 1.17, -1.07, true);
    bank(1.33, 2.51, -0.86, 0.84, 1.21, true);
    fx.sound('whoosh', { at: 0.54 * clearing * fx.duration, volume: 0.24, pitch: 0.64 });
  },
});
