import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { shakerDeck, slurryBank, slurryJet } from '../../shapes/drilling-slurry-screen.ts';

type Controls = 'span' | 'depth' | 'count' | 'thickness' | 'reach' | 'speed' | 'grit' | 'beads' | 'hold';

export default defineEffect({
  id: 'liquid.drilling-slurry-screen',
  title: 'Drilling mud pouring through a screen',
  category: 'liquid', kind: 'liquid', objects: ['screen'],
  use: 'Place at the centre of a shale shaker as a load of wet drilling mud drains through the mesh in uneven streams.',
  find: {
    en: ['drilling slurry spilling through screens', 'mud pouring through a sieve', 'shale shaker filtering drilling fluid', 'wet sludge streaming through a grate'],
    zh: ['钻井泥浆穿过筛网流下', '振动筛过滤钻井液', '泥浆从筛孔流出', '多股污泥漏下'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 2.5, elemental: true,
  extent: 2.06, extentMax: 2.65, center: [0, -1.08],
  params: {
    span: { default: 1.94, min: 1.42, max: 2.52, about: 'Half-span of the screen and the spread of its outlets.' },
    depth: { default: 0.63, min: 0.43, max: 0.83, about: 'Projected half-depth of the deck from the near to the far rail.' },
    count: { default: 5, min: 3, max: 7, about: 'Number of loaded mesh openings that drain at once.' },
    thickness: { default: 0.21, min: 0.13, max: 0.28, about: 'Width of a rope of mud before it stretches thin.' },
    reach: { default: 2.36, min: 1.65, max: 2.97, about: 'Length of the longest unbroken stream below the mesh.' },
    speed: { default: 1, min: 0.61, max: 1.52, about: 'Rate at which thick and thin surges travel along the ropes.' },
    grit: { default: 0.65, min: 0.14, max: 1, about: 'Contrast of entrained sediment and the size of wet lumps.' },
    beads: { default: 10, min: 4, max: 18, about: 'Drops torn from each stream during a pour.' },
    hold: { default: 1.58, min: 1.12, max: 1.76, about: 'Seconds before the supply of slurry runs out.' },
  },
  variants: {
    bentonite: { about: 'Heavy clay hangs in three sluggish ropes under a coarse screen.', colors: ['#ae7850', '#57382e', '#dec18e', '#ffead3'], params: { count: 3, thickness: 0.28, speed: 0.65, grit: 0.93, beads: 6, reach: 1.84 } },
    washWater: { about: 'A wide rinse breaks into thin fast jets and scattered droplets.', colors: ['#68b9ba', '#335361', '#b3ede4', '#f3fcfb'], params: { count: 7, span: 2.5, speed: 1.49, thickness: 0.14, grit: 0.16, beads: 17 } },
    clogged: { about: 'A compact blocked sieve lets out a short spurt of dark oily sludge.', colors: ['#746348', '#353036', '#c29e60', '#fff0bf'], params: { span: 1.49, count: 4, reach: 1.68, hold: 1.13, grit: 1, depth: 0.8 }, speed: 0.86 },
  },
  build(fx) {
    const { span, depth, count, thickness, reach, speed, grit, beads, hold } = fx.p as Record<Controls, number>;
    const n = Math.round(count);
    const cells = n + 2;
    const calm = fx.reduced;
    const pace = speed * (calm ? 0.26 : 1);
    const phase = fx.rand.range(0, 6);
    const gravity = fx.look.gravity;
    const down = gravity < 0 ? -1 : 1;
    const pull = Math.sqrt(Math.abs(gravity));
    const load = Math.pow(fx.intensity, 0.24);
    const deckLife = hold + 0.59;
    const visible = keys([0, 0.78], [0.08, 1], [1 - 0.45 / deckLife, 1], [0.93, 0.68], [1, 0]);

    // Each throat is aligned with one cell in the middle row, never the outer lip.
    for (let i = 0; i < n; i++) {
      const lane = 2 * (i + 1.5) / cells - 1;
      const x = 0.85 * span * lane;
      const y = depth * 0.04;
      const start = 0.1 + Math.abs(lane) * 0.26 + fx.rand.range(0, 0.08);
      const shut = hold - 0.24 * Math.abs(lane) + fx.rand.range(-0.09, 0.04);
      const flight = Math.min(0.62, (calm ? 0.62 : 0.48) / Math.max(0.88, Math.sqrt(pull)));
      const dur = shut - start + flight;
      const length = reach * pull * fx.rand.range(0.73, 1.02) * (calm ? 0.83 : 1);
      const limit = fx.look.floor && down > 0 ? Math.max(0, y - fx.look.floor.y) : length;
      const fall = Math.min(limit, length);
      const r = Math.min(1.54 * span / cells, thickness * load * fx.rand.range(0.82, 1.2));
      const sway = Math.tanh(fx.look.wind * 0.035) * 0.82;
      const half = 1.24 * (r + 0.5 * Math.abs(sway));
      const seed = phase + fx.rand.range(0, 5);
      const head = (u: number) => ease.in(clamp01(u * dur / flight));
      const tail = (u: number) => ease.in(clamp01(1 - (1 - u) * dur / flight));
      const end = (u: number) => head(u) * (1 + (1 - tail(u)) * (calm ? 0.012 : 0.052) * Math.sin(seed + u * dur * pace * 6));
      const neck = (u: number) => Math.sqrt(1 - tail(u)) * (1 - 0.42 * ease.out(clamp01((u * dur - shut + start + 0.17) / 0.34)));
      fx.shape(slurryJet, {
        name: 'streams', at: start, dur, glow: 0,
        pos: u => [x + sway * 0.5, y - down * fall * (end(u) + tail(u)) * 0.5],
        rot: down < 0 ? Math.PI : 0,
        size: [half, u => fall * Math.max(0, end(u) - tail(u)) * 0.62],
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: { phase: seed, speed: pace, grit, pulse: calm ? 0.08 : 0.23, width: u => Math.max(0.001, neck(u) * r / half),
          skew: down * sway / half, start: tail, end: head },
      });
      const drop = r * (0.24 + 0.14 * grit) / fx.look.chunk;
      fx.sprites({
        name: 'droplets', at: start + flight * 0.96, count: beads * fx.intensity, emit: shut - start - 0.24 * flight,
        from: { shape: 'point', at: [x + sway * 0.87, y - down * fall * 0.93] },
        sprite: 'disc', life: [0.21, 0.34], speed: [0.16, calm ? 0.28 : 0.85], spread: Math.PI * 2,
        gravity: calm ? 5 : 12, size: [drop * 0.66, drop * 1.24], aspect: [1, 1.65], rot: Math.PI / 2,
        sizeOver: keys([0, 0.45], [0.24, 1], [0.63, 0.88], [1, 0]),
        color: ['primary', 'secondary', 'accent'], glow: 0,
      });
    }
    fx.shape(shakerDeck, {
      name: 'screen', dur: deckLife, size: [u => 1.18 * span * visible(u), u => 1.18 * depth * visible(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { cells, gauge: 0.145, mute: fx.recoloured('screen') ? 0 : 0.46 },
    });
    const bankLife = hold + 0.17;
    const bank = (u: number) => ease.outCubic(clamp01(u * bankLife / 0.42)) * ease.out(clamp01((1 - u) * bankLife / 0.51));
    fx.shape(slurryBank, {
      name: 'slurry', dur: bankLife, pos: [0, depth * 0.25], glow: 0,
      size: [u => span * 0.91 * bank(u), u => depth * 0.6 * load * bank(u)],
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { phase, grit, speed: pace, spread: 0.18 + 0.18 * grit },
    });
    fx.sound('water', { at: 0.12, volume: 0.38, pitch: 0.72 });
    fx.sound('drip', { at: hold + 0.17, volume: 0.24, pitch: 0.81 });
  },
});
