import { defineEffect } from '../../core/index.ts';
import { fernBlade, fernHaze } from '../../shapes/fern-mist.ts';

function smooth(a: number, b: number, u: number) {
  const t = Math.max(0, Math.min(1, (u - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'ambient.fern-mist',
  title: 'Warm mist thinning over ferns',
  category: 'ambient',
  use: 'Place at the roots of a fern bed when a forest level opens and sunlight breaks through the morning fog.',
  find: {
    en: ['warm mist thinning over ferns', 'sunlit fog lifting off bracken', 'forest floor mist clearing', 'jungle fern fronds', 'golden woodland haze'],
    zh: ['蕨丛上方的暖雾渐散', '林间晨雾散去', '蕨叶', '阳光穿透薄雾', '雨林地面雾气'],
  },
  events: ['level.start'],
  timing: 'once', duration: 4, kind: 'vapour', objects: ['ferns'],
  extent: 2.65, extentMax: 3.45, center: [0, 1.16],
  params: {
    breadth: { default: 2.55, min: 1.8, max: 3.25, about: 'Half span of the drifting fog banks.' },
    depth: { default: 0.34, min: 0.2, max: 0.48, about: 'Thickness of each rolling veil.' },
    drift: { default: 1.3, min: 0.35, max: 2.4, about: 'How far the eddies travel across the fronds.' },
    clearing: { default: 0.78, min: 0.56, max: 0.94, about: 'Fraction of the play before the last mist clears.' },
    height: { default: 1.23, min: 0.92, max: 1.52, about: 'Length scale of the fern fronds.' },
    fan: { default: 1.04, min: 0.68, max: 1.3, about: 'Angle in radians of the outer fronds from vertical.' },
    leaflets: { default: 8, min: 5, max: 11, about: 'Number of leaflet pairs on the tallest fern.' },
    motes: { default: 15, min: 5, max: 32, about: 'Specks of pollen caught in the clearing air.' },
  },
  variants: {
    sunbreak: { about: 'A brisk golden clearing with a gust of bright pollen.', speed: 1.3, params: { clearing: 0.57, drift: 2.3, motes: 29 }, colors: ['#ffc853', '#437346', '#fff5bc'], parts: { ferns: { colors: ['#a9d34f', '#285347', '#eaf687'] } } },
    cloudForest: { about: 'Cool low cloud clings to a tall stand of narrow ferns.', speed: 0.81, params: { depth: 0.46, clearing: 0.93, fan: 0.73, height: 1.47 }, colors: ['#82ccb5', '#23576d', '#d0faff'] },
    undergrowth: { about: 'A shallow, wide patch of vapour skims squat spreading bracken.', params: { depth: 0.22, breadth: 3.18, height: 0.98, fan: 1.26, leaflets: 6, motes: 6 }, parts: { pollen: { off: true } } },
  },
  build(fx) {
    const { breadth, depth, drift, clearing, height, fan, leaflets, motes } = fx.p as Record<'breadth' | 'depth' | 'drift' | 'clearing' | 'height' | 'fan' | 'leaflets' | 'motes', number>;
    const phase = fx.rand.next() * 6.28;
    const flat = fx.look.solid > 0;
    const power = Math.sqrt(fx.intensity);
    const span = breadth * power;
    const warm = fx.recoloured('mist') ? 'primary' : 'gold';
    fx.shape(fernHaze, {
      name: 'mist', dur: 4 * clearing, size: span,
      pos: u => [0, height * 1.1 + 0.57 * u],
      color: warm, color2: fx.recoloured('mist') ? 'accent' : 'core', color3: warm, glow: 0.16,
      alpha: flat ? 1 : u => smooth(0, 0.12, u) * (1 - smooth(0.55, 0.98, u)),
      p: { phase, depth: depth * 0.85, drift: u => drift * u, cover: u => smooth(0, 0.13, u) * (1 - smooth(0.33, 1, u)) },
    });

    const green = fx.recoloured('ferns') ? 'primary' : 'good';
    for (const n of [-1.55, 1.53, 3, -3, 0]) {
      const side = n / 3;
      const lean = fan * side + 0.13 * (fx.rand.next() - 0.5);
      const len = height * (1 - 0.32 * Math.abs(side)) * (0.9 + 0.16 * fx.rand.next());
      const bend = (side < 0 ? -1 : 1) * (0.06 + 0.12 * fx.rand.next());
      const root = side * 0.43;
      const angle = (u: number) => lean + 0.035 * Math.sin(phase + u * 5 + side);
      const lengthAt = (u: number) => len * smooth(0, 0.14, u) * (1 - smooth(0.72 + 0.04 * side, 0.98, u));
      fx.shape(fernBlade, {
        name: 'ferns', dur: 4, size: lengthAt,
        pos: u => [root + 0.82 * lengthAt(u) * Math.sin(angle(u)), 0.82 * lengthAt(u) * Math.cos(angle(u))],
        color: green, color2: 'secondary', color3: 'accent', glow: 0,
        alpha: flat ? 1 : u => smooth(0, 0.12, u) * (1 - smooth(0.75, 0.97, u)),
        p: { lean: angle, bend, breadth: 0.92, pairs: Math.round(leaflets * (1 - 0.24 * Math.abs(side))), open: 1.04 },
      });
    }

    fx.shape(fernHaze, {
      name: 'wisps', at: 0.08, dur: 3.48 * clearing, size: span * 0.94,
      pos: u => [0, 0.47 * height + 0.58 * u],
      color: fx.recoloured('wisps') ? 'accent' : 'gold', color2: 'primary', color3: 'core', glow: 0.1,
      alpha: flat ? 1 : u => 0.86 * smooth(0, 0.13, u) * (1 - smooth(0.26, 0.92, u)),
      p: { phase: phase + 8.3, depth: depth * (flat ? 0.42 : 0.75), drift: u => drift * u * 1.55, cover: u => smooth(0, 0.14, u) * (1 - smooth(0.2, 0.92, u)) },
    });
    fx.sprites({
      name: 'pollen', at: 0.32, emit: 1.52, count: motes * fx.intensity, sprite: 'mote',
      from: { shape: 'box', w: 2.5, h: 0.84, at: [0, height] }, life: [0.94, 1.83],
      gravity: -0.54, speed: [0.04, 0.28], dir: 0, spread: 0.72, drag: 0.7,
      size: [0.034, 0.068], sizeOver: u => Math.sin(Math.PI * u),
      color: ['primary', 'core', 'accent'], glow: 0.65,
    });
    fx.sound('whoosh', { volume: 0.1, pitch: 0.62 });
  },
});
