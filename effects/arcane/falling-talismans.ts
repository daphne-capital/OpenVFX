import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { paperWard } from '../../shapes/arcane-falling-talismans.ts';

type Knob = 'count' | 'size' | 'spread' | 'drop' | 'sway' | 'flutter' | 'stagger' | 'width';
const duration = 3.2;

function build(quiet: boolean) {
  return (fx: Fx<Knob>) => {
    const { count, size, spread, drop, sway, flutter, stagger, width } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const n = Math.max(2, Math.round(count * k));
    const motion = quiet ? 0.24 : 1;
    const { wind, lift, gravity, floor } = fx.look;
    const open = keys([0, 0], [0.09, 1], [0.79, 1], [0.97, 0]);
    const side = fx.rand.sign();
    for (let i = 0; i < n; i++) {
      // Release successive slips into distant lanes, leaving gaps for the next wave.
      const lane = ((0.5 + i * 0.618034) % 1) * 2 - 1;
      const x0 = side * spread * lane;
      const at = stagger * (i + fx.rand.range(0, 0.4)) / n;
      const dur = (duration - stagger) * fx.rand.range(0.90, 1.04);
      const depth = fx.rand.range(0.79, 1.11);
      const start = fx.rand.range(-0.16, 0.16) + (quiet ? lane * 0.75 : 0);
      const seed = fx.rand.angle();
      const phase = (u: number) => seed + u * flutter * 2 * Math.PI * depth * (quiet ? 0.42 : 1);
      const pos = (u: number): [number, number] => {
        const t = u * dur;
        // Drag limits wind and lift; a fresh slip eases into its terminal descent.
        const drift = 0.09 * (t - 0.09 * (1 - Math.exp(-t / 0.09)));
        const fall = (u - 0.105 * (1 - Math.exp(-u / 0.105))) / 0.895;
        const x = (x0 + motion * sway * Math.sin(phase(u))) * k + wind * drift;
        const y = (start + drop * motion * (0.44 - gravity * fall)) * k + lift * drift;
        if (!floor || y >= floor.y) return [x, y];
        const below = floor.y - y;
        return [x, floor.y + floor.bounce * below * Math.exp(-3 * below)];
      };
      const h = (u: number) => 1.32 * size * k * depth * open(u);
      const w = (u: number) => h(u) * 0.61 * width;
      const rot = (u: number) => motion * (0.49 * Math.cos(phase(u) - 0.46) + 0.18 * Math.sin(seed));
      const sheet = { at, dur, pos, rot, size: [w, h] as const };
      const warp = {
        turn: (u: number) => 1 - motion * 0.38 * Math.sin(phase(u) + 0.3) ** 2,
        bend: (u: number) => motion * 0.105 * Math.sin(phase(u) - 0.4),
        gleam: (u: number) => 0.5 + motion * 0.49 * Math.cos(phase(u) + 1.2),
        hand: fx.rand.sign(),
      };
      fx.shape(paperWard, { ...sheet, name: 'halo', color: 'secondary', color2: 'accent', color3: 'core', glow: 0.94, p: { ...warp, layer: 0 } });
      fx.shape(paperWard, { ...sheet, name: 'paper', color: 'primary', color2: 'core', color3: 'secondary', glow: 0.04, p: { ...warp, layer: 1 } });
      fx.shape(paperWard, { ...sheet, name: 'seals', color: 'secondary', color2: 'accent', color3: 'core', glow: 0, p: { ...warp, layer: 2 } });
    }
    fx.sound('whoosh', { at: 0, volume: 0.19, pitch: 1.36 });
    fx.sound('sparkle', { at: stagger * 0.46, volume: 0.28, pitch: 0.87 });
  };
}

export default defineEffect({
  id: 'arcane.falling-talismans',
  title: 'Glowing paper talismans falling',
  category: 'arcane',
  use: 'Place at the centre of a ward or cleansing spell to let luminous, stamped paper charms flutter down through it.',
  find: {
    en: ['glowing paper talismans falling', 'ofuda rain', 'fluttering paper charms', 'falling ward seals', 'luminous prayer slips', 'paper talisman shower'],
    zh: ['发光的符纸飘落', '符咒雨', '纸符纷飞', '护身符飘落', '驱邪符纸', '发光符箓'],
  },
  events: ['item.drop'],
  timing: 'once', duration, extent: 2.95, extentMax: 3.95,
  elemental: true, kind: 'debris', objects: [],
  params: {
    count: { default: 4, min: 2, max: 5, about: 'Number of talismans released in the shower.' },
    size: { default: 0.98, min: 0.72, max: 1.13, about: 'Length scale of a floating charm and its light.' },
    spread: { default: 2.05, min: 1.2, max: 2.68, about: 'Half-width of the curtain of falling paper.' },
    drop: { default: 4.35, min: 2.8, max: 5.6, about: 'Distance the charms descend at normal gravity.' },
    sway: { default: 0.37, min: 0.08, max: 0.68, about: 'Horizontal reach of each side-to-side drift.' },
    flutter: { default: 1.38, min: 0.62, max: 2.12, about: 'Number of rocking cycles during each descent.' },
    stagger: { default: 1.34, min: 0.61, max: 1.76, about: 'Seconds over which the paper slips are released.' },
    width: { default: 1.14, min: 0.84, max: 1.39, about: 'Width of each paper strip relative to its length.' },
  },
  variants: {
    shrine: { about: 'Three broad ivory charms with vermilion stamps descend slowly for a blessing.', colors: ['#ffdd8b', '#791e31', '#ff492a', '#fffde2'], speed: 0.76, params: { count: 3, size: 1.02, width: 1.19, flutter: 0.78, spread: 1.75 } },
    exorcism: { about: 'A quick flurry of slender gold seals spills out across a banished spirit.', colors: ['#ffc531', '#84261a', '#ff6d10', '#fff5b8'], speed: 1.36, params: { count: 5, size: 0.79, stagger: 0.91, spread: 2.57, sway: 0.57, flutter: 1.97 } },
    moonlit: { about: 'A narrow stream of blue and lavender wards sways gently through the night.', colors: ['#809fff', '#361871', '#dc92ff', '#e8fbff'], params: { count: 5, spread: 1.24, sway: 0.19, stagger: 1.72, drop: 5.28, width: 0.9 } },
  },
  build: build(false),
  reduced: build(true),
});
