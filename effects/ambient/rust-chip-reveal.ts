import { clamp01, defineEffect, keys, type Fx } from '../../core/index.ts';
import { rustChipPlate } from '../../shapes/rust-chip-plate.ts';

type Param = 'width' | 'peelTime' | 'roughness' | 'count' | 'chipSize' | 'spread' | 'pull';

function shedding(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { width, peelTime, roughness, count, chipSize, spread, pull } = fx.p;
    const span = width * Math.sqrt(fx.intensity);
    const height = span * 0.53;
    const hold = 1.96;
    const size = keys([0, 0.2], [0.065, 1], [0.76, 1], [0.98, 0], [1, 0]);
    const front = (u: number) => -1.26 + 2.52 * clamp01((u * hold - 0.12) / peelTime);
    const shine = (u: number) => calm ? -0.24 : -1.3 + 2.66 * clamp01((u * hold - 0.26) / (peelTime + 0.26));
    const steel = fx.recoloured('plate');
    fx.shape(rustChipPlate, {
      name: 'plate', size: [u => span * size(u), u => height * size(u)], dur: hold,
      color: steel ? 'primary' : 'core', color2: 'secondary', color3: steel ? 'accent' : 'core', glow: 0,
      p: { front, shine, rough: roughness, neutral: steel ? 0 : 0.84 },
    });
    const tint = fx.recoloured('rust');
    fx.shape(rustChipPlate, {
      name: 'rust', size: [u => span * size(u), u => height * size(u)], dur: hold,
      color: tint ? 'primary' : 'gold', color2: tint ? 'secondary' : 'bad', color3: 'accent', glow: 0,
      p: { skin: 1, front, rough: roughness },
    });

    // The release follows the same crossing time as the torn boundary on the plate.
    const r = chipSize * Math.sqrt(fx.intensity / fx.look.chunk) * (fx.look.edge > 0.2 ? 1.42 : 1.06);
    const throwSpeed = spread * (calm ? 0.28 : 1);
    const gravity = pull * (calm ? 0.36 : 1);
    const shrink = keys([0, 0.45], [0.09, 1], [0.72, 0.96], [0.91, 0.53], [1, 0]);
    const painted = fx.recoloured('chips');
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.255;
      const at = 0.12 + peelTime * ((x + 1.26) / 2.52 - 0.04);
      const from = { shape: 'line' as const, from: [span * (x - 0.07), height * 0.76] as const,
        to: [span * (x + 0.07), -height * 0.76] as const };
      fx.sprites({
        name: 'chips', sprite: i % 2 ? 'shard' : 'square', from, at, emit: peelTime * 0.11, count: count * fx.intensity / 7,
        life: [0.57, 0.7], gravity, speed: [0.24 * throwSpeed, throwSpeed], dir: i % 2 ? 0 : Math.PI,
        spread: 1.45, rot: [-3, 3], spin: calm ? [-1, 1] : [-9, 9],
        size: [r * 0.63, r * 1.24], aspect: [1.1, 1.85], sizeOver: shrink,
        color: painted ? ['primary', 'accent', 'secondary'] : ['gold', 'bad', 'gold'], glow: 0,
        each(p) {
          const face = Math.abs(Math.cos(p.r[0] * 5 + p.u * (calm ? 0.8 : 8)));
          const thickness = i % 2 ? 1 : 0.65;
          p.size *= thickness;
          p.aspect *= (0.42 + 0.68 * face) / thickness;
          const shade = painted ? 1 : 0.32 + 0.49 * face;
          p.rgb[0] *= shade;
          p.rgb[1] *= shade;
          p.rgb[2] *= shade;
        },
      });
      fx.sprites({
        name: 'grit', sprite: 'square', from, at: at + 0.035, emit: peelTime * 0.14,
        count: count * fx.intensity * 0.24, life: [0.36, 0.62], gravity: gravity * 0.77,
        speed: [0.12, throwSpeed * 1.26], dir: 0, spread: Math.PI * 2,
        size: [r * 0.19, r * 0.42], sizeOver: shrink, rot: [-2, 2], spin: [-4, 4],
        color: fx.recoloured('grit') ? ['accent', 'primary'] : ['gold', 'bad'], glow: 0,
      });
    }
    fx.sound('hit', { at: 0.16, volume: 0.32, pitch: 1.32 });
    fx.sound('rain', { at: 0.21, volume: 0.21, pitch: 1.7 });
    fx.sound('hit', { at: 0.12 + peelTime * 0.74, volume: 0.19, pitch: 1.68 });
  };
}

export default defineEffect({
  id: 'ambient.rust-chip-reveal', title: 'Falling rust chips revealing metal', category: 'ambient',
  use: 'Center on a corroded panel when a scrape strips away loose oxide and exposes the steel beneath.',
  find: {
    en: ['falling rust chips revealing metal', 'rust flaking off steel', 'peeling corrosion', 'remove rust', 'crumbling oxide coating'],
    zh: ['铁锈剥落露出金属', '锈片掉落', '钢板除锈', '氧化层脱落'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 2, kind: 'peel', objects: ['plate'],
  extent: 1.85, extentMax: 2.6, center: [0, -0.65],
  params: {
    width: { default: 1.48, min: 1, max: 1.82, about: 'Half-width of the corroded panel and the shedding area.' },
    peelTime: { default: 0.96, min: 0.6, max: 1.21, about: 'Seconds for the fracture to cross the panel.' },
    roughness: { default: 1, min: 0.32, max: 1.62, about: 'Depth of the torn notches at the exposed edge.' },
    count: { default: 42, min: 21, max: 77, about: 'Number of large chips, accompanied by finer grit.' },
    chipSize: { default: 0.105, min: 0.068, max: 0.16, about: 'Typical half-width of a falling rust flake.' },
    spread: { default: 0.92, min: 0.38, max: 1.54, about: 'Sideways speed of chips as they break free.' },
    pull: { default: 8.4, min: 5.1, max: 10.2, about: 'Downward acceleration of detached scales.' },
  },
  variants: {
    ironScale: { about: 'Heavy red scales break free in a few large pieces.', colors: ['#c65524', '#5e241a', '#ef9b4f'], params: { chipSize: 0.155, count: 21, pull: 10, roughness: 1.54 } },
    verdigris: { about: 'Fine green patina showers off a copper fitting.', colors: ['#47b69b', '#145447', '#a5e2bc'], parts: { plate: { colors: ['#c57a43', '#703824', '#ffdb9f'] } }, params: { count: 70, chipSize: 0.078, spread: 1.32 } },
    quickScrape: { about: 'A short narrow scrape flicks loose flakes sideways.', params: { width: 1.06, peelTime: 0.61, spread: 1.52, roughness: 0.42 }, speed: 1.28 },
  },
  build: shedding(false), reduced: shedding(true),
});
