import { defineEffect } from '../../core/index.ts';
import { frostFlake } from '../../shapes/frost-flake.ts';

function smooth(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

export default defineEffect({
  id: 'ice.shard-pile',
  title: 'Frost shards sliding into a pile',
  category: 'ice', kind: 'debris', objects: [], elemental: true,
  use: 'Place at the foot of a broken ice wall as loose splinters skid together and stack up.',
  find: {
    en: ['frost shards sliding into pile', 'ice fragments skidding together', 'heap of broken ice', 'icy rubble collecting'],
    zh: ['冰霜碎片滑成一堆', '碎冰堆积', '冰晶滑动聚拢'],
  },
  events: ['hit.heavy', 'spell.cast'],
  timing: 'once', duration: 1.9, extent: 2.55, extentMax: 3.45, center: [0, 0.35],
  params: {
    count: { default: 10, min: 7, max: 12, about: 'Number of ice fragments in the mound.' },
    size: { default: 0.45, min: 0.3, max: 0.49, about: 'Half length of a typical ice wedge.' },
    reach: { default: 2.05, min: 1.55, max: 2.8, about: 'Distance from the pile centre to the outermost slide starts.' },
    slide: { default: 0.58, min: 0.38, max: 0.76, about: 'Seconds a shard takes to slide into place.' },
    thickness: { default: 0.45, min: 0.34, max: 0.6, about: 'Thickness of a shard relative to its length.' },
    tilt: { default: 0.68, min: 0.26, max: 1.1, about: 'Angle in radians for shards wedged against the top of the heap.' },
    scrape: { default: 0.059, min: 0.028, max: 0.092, about: 'Width of the frost lines left by the sliding edges.' },
  },
  variants: {
    sleet: { about: 'Small thin flakes collect quickly across a long stretch of ice.', speed: 1.35, params: { count: 12, size: 0.31, thickness: 0.35, reach: 2.7 } },
    slabs: { about: 'A few thick blocks shove slowly up against each other.', params: { count: 9, size: 0.49, thickness: 0.6, slide: 0.75, tilt: 0.33 } },
    crystal: { about: 'Violet crystal slivers lock at steep angles in a tight cluster.', colors: ['#9077ff', '#433495', '#79efff'], params: { tilt: 1.08, reach: 1.58, thickness: 0.38 } },
  },
  build(fx) {
    const { count, size, reach, slide, thickness, tilt, scrape } = fx.p as Record<'count' | 'size' | 'reach' | 'slide' | 'thickness' | 'tilt' | 'scrape', number>;
    const calm = fx.reduced;
    const n = Math.max(6, Math.min(21, Math.round(count * Math.sqrt(fx.intensity))));
    const k = Math.sqrt(fx.intensity);
    const unit = size * k;
    const rows = n < 10 ? 3 : 4;
    let index = 0;
    for (let row = 0; row < rows; row++) {
      const tier = row / (rows - 1);
      const slots = Math.ceil((n - index) / (rows - row) + (rows - row - 1) * 0.5);
      for (let j = 0; j < slots; j++, index++) {
        // Build each course from the middle out so late arrivals do not cross the settled ice.
        const side = (j + row) % 2 ? 1 : -1;
        const offset = Math.floor((j + (slots % 2)) / 2) + (slots % 2 ? 0 : 0.5);
        const x = unit * (side * offset * (1.04 - 0.26 * tier) + fx.rand.range(-0.13, 0.13));
        const y = unit * thickness * (0.68 + row * 1.03 + fx.rand.range(-0.12, 0.12));
        const half = unit * fx.rand.range(0.88, 1.21);
        const thick = half * thickness * fx.rand.range(0.98, 1.19);
        const angle = -side * (tilt * tier * (j % 2 ? -0.42 : 1) + fx.rand.range(-0.24, 0.24));
        const entry = side * k * reach * fx.rand.range(0.76, 1);
        const startX = calm ? x + (entry - x) * 0.22 : entry;
        const startY = calm ? y * 0.8 : thick * fx.rand.range(0.25, 1.85);
        const at = 0.54 * index / n + fx.rand.range(0, 0.026);
        const travel = slide * fx.rand.range(0.9, 1.02);
        const life = 1.78 - at - tier * 0.024;
        const turn = fx.rand.range(-0.22, 0.22);
        const progress = (u: number) => Math.min(1, u * life / travel);
        const pack = (u: number) => smooth((progress(u) - 0.58) / 0.42);
        const shrink = (u: number) => 1 - smooth((u * life - life + 0.35) / 0.35);
        const scale = (u: number) => smooth(u * life / 0.105) * shrink(u);
        const glide = (t: number) => t * (1.48 - 0.48 * t);
        if (row === 0 && j < 2) {
          fx.ribbon({
            name: 'skids', at, dur: travel, color: ['secondary', 'primary', 'core'],
            path: s => [startX + (x - startX) * s + side * half * 0.66 * (1 - s), startY - thick * 0.66],
            head: glide, tail: u => smooth((u - 0.36) / 0.64),
            width: u => scrape * k * Math.sin(Math.PI * u), taper: s => 0.52 + 0.48 * s,
          });
        }
        fx.shape(frostFlake, {
          name: row === 0 ? 'baseIce' : 'shards', at, dur: life,
          pos: u => [startX * (1 - glide(progress(u))) + x * glide(progress(u)) * shrink(u),
            (startY + (y - startY) * pack(u)) * shrink(u)],
          rot: u => turn + (angle - turn) * pack(u),
          size: [u => half * scale(u), u => thick * scale(u)],
          color: index % 3 === 1 ? 'accent' : 'primary', color2: 'secondary', color3: index % 3 === 1 ? 'primary' : 'core',
          p: { facing: -side, cut: fx.rand.range(0.08, 0.48), shine: u => 2.8 * smooth((u * life - travel + 0.12) / 0.27) - 1.4 },
        });
        if (j === slots - 1) {
          fx.sprites({
            name: 'frostDust', at: at + travel - 0.055, from: { shape: 'point', at: [x + side * half * 0.43, y + thick * 0.5] },
            sprite: 'shard', count: 6 * fx.intensity, life: [0.18, 0.34],
            dir: Math.PI / 2, spread: 2.45, speed: calm ? [0.3, 0.8] : [1.1, 2.85], gravity: 8, drag: 2,
            size: [0.12 * unit, 0.21 * unit], aspect: [1.1, 2.2], sizeOver: u => 1 - u * u,
            color: ['core', 'accent', 'primary'], glow: 0.3,
          });
          fx.sound('hit', { at: at + travel, volume: 0.23, pitch: 1.38 + tier * 0.42 });
        }
      }
    }
  },
});
