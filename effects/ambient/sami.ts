import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { crustBreak } from '../../shapes/ambient-crust.ts';

type Params =
  | 'holes' | 'spacing' | 'pace' | 'holeSize' | 'reach' | 'hardness' | 'crackTime' | 'rays' | 'branches' | 'network'
  | 'crackWidth' | 'powder' | 'glints';

/** One period of the held state. A whole number of seconds is a whole number of drawings in the stepped themes. */
const PERIOD = 3;
/** Fraction of the spacing a crack reaches, before the spread and the hardness change it. */
const REACH = 0.6;
/** How far the pits sit off the line of travel, as a share of the spacing: forefeet alternate left and right of it. */
const ZIG = 0.3;

/** What the parameters make of the layout, in units: how many pits, where, how far a crack reaches, the quad round it. */
function layout(p: Record<Params, number>) {
  const n = Math.max(2, Math.round(p.holes));
  const gap = p.spacing;
  const reach = gap * REACH * p.reach * (0.75 + 0.5 * p.hardness);
  const zig = ZIG * gap;
  const half = ((n - 1) * gap) / 2;
  // The widest a pit's broken lip goes (the pop overshoots a little) and the widest a crack goes from a pit.
  const lip = p.holeSize * 2.2;
  const W = half + Math.max(reach * 1.5, lip) + 0.5;
  const H = zig + Math.max(reach * 1.5, lip) + 0.5;
  return { n, gap, reach, zig, half, W, H, lip };
}

/** Both versions share one builder; `calm` is the reduced-motion one: no drifting snow, glints that hold still. */
function make(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const { n, gap, reach, zig, half, W, H } = layout(p);
  const k = Math.sqrt(fx.intensity);
  // Everything the shape reads is a share of the quad's half-width, so a scaled effect keeps its picture.
  const unit = 1 / W;
  const hard = p.hardness;
  // Harder crust cracks in thin, straight, sharp lines; soft crust in short, wavering, wide ones.
  const wobble = 0.85 - 0.6 * hard;
  const width = 0.05 * p.crackWidth * (1.3 - 0.6 * hard);
  const rim = ZIG * gap;
  const mode = (m: number) => ({
    mode: m, holes: n, gap: gap * unit, snap: calm ? 0.6 : 0.16, step: p.pace, hole: p.holeSize * unit, reach: reach * unit,
    spread: p.crackTime, wobble, branch: p.branches, rays: p.rays, net: p.network, width: width * unit, life: 1,
    padx: (half + Math.max(reach * 1.25, p.holeSize * 2) + 0.4) * unit, pady: (rim + Math.max(reach * 1.25, p.holeSize * 2) + 0.35) * unit,
  });
  const size: [number, number] = [W, H];
  // Reduced motion: the pits wait until the crust has finished appearing, so no spot goes light, then dark, in a blink.
  const lead = calm ? 0.35 : 0;
  const shrink = { life: keys([0, 1], [0.5, 0]) };
  const settle = { life: keys([0, 1], [1, 0.25]) };

  // ---- The packed crust the herd walks on: a pale ripple-marked slab with drifted edges.
  fx.shape(crustBreak, {
    name: 'crust', size, color: 'primary', color2: 'secondary', color3: 'accent', alpha: calm ? 0.22 : 0.8, glow: 0.35, space: 'ground',
    p: mode(2), close: { alpha: keys([0, 1], [0.5, 1], [1, 0]), p: settle },
  });
  // ---- Dark cracks spread from every pit in turn and link into a network.
  fx.shape(crustBreak, {
    name: 'cracks', at: lead, size, color: 'accent', color2: 'core', glow: 0.4, space: 'ground',
    p: mode(0), close: { alpha: keys([0, 1], [0.45, 1], [0.6, 0]), p: shrink },
  });
  // ---- The pits the forefeet punch, with a broken lip of crust round each.
  fx.shape(crustBreak, {
    name: 'holes', at: lead, size, color: 'accent', color2: 'core', color3: 'secondary', glow: 0.3, space: 'ground',
    p: mode(1), close: { alpha: keys([0, 1], [0.45, 1], [0.6, 0]), p: shrink },
  });

  // ---- Each break throws up a puff of powder and, in hard crust, splinters of slab.
  const splinter = hard > 0.6;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * gap;
    const y = (i % 2 === 0 ? -1 : 1) * zig;
    fx.sprites({
      name: 'powder', loop: false, at: lead + i * p.pace, sprite: splinter ? 'shard' : 'puff',
      count: p.powder * (1.5 - hard) * k, emit: 0.06, life: [0.45, 0.9], from: { shape: 'disc', r: p.holeSize * 0.7, at: [x, y] },
      speed: [0.8, 2.4 + 1.5 * hard], drag: 3, gravity: 2.2, size: [0.11, 0.24 - 0.06 * hard], sizeOver: ease.out, aspect: splinter ? [1.2, 2.2] : 1,
      alpha: 0.85, alphaOver: fade(0.05, 0.6), color: ['core', 'primary'], glow: 0.35,
    });
  }

  // ---- Held: glints wink on the ripples and cracks, and loose snow skitters over the crust in the wind.
  fx.sprites({
    name: 'glints', sprite: 'flare', rate: calm ? 0 : p.glints * k, life: [0.5, 1], from: { shape: 'box', w: 2 * (half + reach), h: 2 * (zig + reach * 0.6) },
    speed: 0, size: [0.07, 0.15], sizeOver: bump(0.4), alphaOver: bump(0.4), spin: calm ? 0 : [-2, 2], color: ['accent', 'core'], glow: 1,
    close: { size: keys([0, 1], [0.4, 0]) },
  });
  if (!calm) {
    fx.sprites({
      name: 'drift', sprite: 'mote', rate: p.glints * 2.2 * (1.5 - hard) * k, life: [0.75, 1.5], from: { shape: 'box', w: 2 * (half + reach * 0.5), h: 2 * (zig + reach * 0.3) },
      dir: 0.15, spread: 0.4, speed: [0.5, 1.3], size: [0.04, 0.08], alphaOver: fade(0.2, 0.5), color: ['core', 'primary'], glow: 0.4,
      close: { size: keys([0, 1], [0.4, 0]) },
    });
  }

  for (let i = 0; i < n; i++) {
    fx.sound('pop', { at: lead + i * p.pace, pitch: 0.55 + 0.25 * hard, volume: 0.5 });
    if (!calm) fx.feel({ at: lead + i * p.pace, shake: 0.03 });
  }
  fx.sound('sweep', { when: 'stop', volume: 0.25, pitch: 0.7 });
}

export default defineEffect({
  id: 'ambient.sami',
  title: 'Hooves break the crust',
  category: 'ambient',
  kind: 'branch',
  objects: ['crust'],
  use: 'A herd steps across wind-packed snow: play it on the snowfield where the line of animals crosses and stop it when they have passed.',
  find: {
    en: ['hooves break the crust', 'snow crust', 'cracking snow', 'reindeer on snow', 'footprints in snow', 'snow cracks', 'breaking through snow', 'tundra', 'hoofprints'],
    zh: ['踏破雪壳', '雪壳裂开', '驯鹿踏雪', '雪地裂纹', '蹄印', '苔原'],
  },
  events: ['weather.snow'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.9,
  attack: 0.3,
  extent: 6,
  // The most holes, spread widest, with the longest cracks and the biggest pits.
  extentMax: 10,
  params: {
    holes: { default: 5, min: 3, max: 7, about: 'Pits in the line, one per forefoot that breaks through. Rounded to a whole number.' },
    spacing: { default: 1.5, min: 0.9, max: 2, about: 'Distance between one hoof and the next along the line, in units; the cracks reach a share of it.' },
    pace: { default: 0.5, min: 0.2, max: 1, about: 'Seconds between one forefoot breaking through and the next.' },
    holeSize: { default: 0.36, min: 0.2, max: 0.6, about: 'Radius of each pit, in units.' },
    reach: { default: 1, min: 0.5, max: 1.6, about: 'How far the cracks spread from each pit: 0.5 short splits, 1.6 long ones that link far pits.' },
    hardness: { default: 0.5, min: 0.1, max: 1, about: 'How hard the crust is: soft crust crumbles into short wavering cracks and plenty of powder, hard crust splits in long sharp lines and splinters.' },
    crackTime: { default: 0.9, min: 0.4, max: 2, about: 'Seconds the cracks take to run their full length after a break.' },
    rays: { default: 5, min: 3, max: 7, about: 'Cracks leaving each pit. Rounded to a whole number.' },
    branches: { default: 0.6, min: 0, max: 1, about: 'Length of the side cracks that fork off the main ones; 0 for none.' },
    network: { default: 0.7, min: 0, max: 1, about: 'How much the cracks link the pits into one network: 0 leaves each pit on its own, 1 joins nearly every pair.' },
    crackWidth: { default: 1, min: 0.5, max: 2.2, about: 'Width of the cracks: 0.5 hairlines, 2.2 gaping splits.' },
    powder: { default: 14, min: 0, max: 40, about: 'Powder or splinters thrown up by each break; 0 for none.' },
    glints: { default: 4, min: 0, max: 12, about: 'Glints per second winking on the held crust, with the loose snow they come with; 0 for none.' },
  },
  variants: {
    glacier: {
      about: 'Blue-white ice crust that splits in long, sharp, tightly linked lines and throws splinters, for a frozen lake or glacier.',
      colors: ['#bfe9ff', '#3a7fd0', '#ffffff'], params: { hardness: 1, rays: 7, network: 1, reach: 1.3, powder: 8 },
    },
    powder: {
      about: 'Soft new snow that gives way in short, wavering cracks and a big cloud of powder, for fresh drifts.',
      params: { hardness: 0.1, reach: 0.7, powder: 30, crackWidth: 1.5, branches: 0.2 },
    },
    stampede: {
      about: 'A fast dense herd: many close pits breaking one after another, for a stampede or a migration.',
      params: { holes: 7, spacing: 1, pace: 0.22, holeSize: 0.28, crackTime: 0.6 }, shake: 1.5,
    },
    dusk: {
      about: 'Low red-gold light on the snow, for an evening crossing.',
      colors: ['#ff9a4a', '#a8325e', '#ffe0a8'], glow: 1.3,
    },
    lone: {
      about: 'A single slow animal: few pits, wide apart, with long cracks reaching between them.',
      params: { holes: 3, spacing: 2, pace: 0.9, reach: 1.4, network: 1 },
    },
    saltCrust: {
      about: 'Bleached white crust splitting into sharp branching crack networks, for salt pans and alkali flats.',
      colors: ['#ffffff', '#eef2f5', '#dae1e8', '#ffffff'],
      glow: 0.35,
      params: {
        holes: 4, spacing: 1.55, pace: 0.35, holeSize: 0.2, reach: 1.35, hardness: 0.75,
        crackTime: 0.75, rays: 4, branches: 1, network: 1, crackWidth: 1.3, powder: 10, glints: 2,
      },
      parts: {
        cracks: { colors: ['#121820', '#2a343f'], blend: 'normal' },
        holes: { off: true },
        drift: { off: true },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
