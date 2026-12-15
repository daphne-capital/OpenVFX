import { bump, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { scanHead, scanLattice, scanRings } from '../../shapes/energy-post-human.ts';

type Params =
  | 'layers' | 'density' | 'sweep' | 'gap' | 'echo' | 'headSize' | 'ringSize' | 'ringWidth' | 'jitter' | 'nodes' | 'neurons';

/** One full pass of the rings, in seconds. 4 s is a whole number of drawings at 12 and 15 a second. */
const PERIOD = 4;
const RELEASE = 0.6;
/** Half the width of the square the scan is drawn in, in units, at headSize 1. */
const BASE = 1.5;
/** The head, as fractions of that square's half-size. */
const HX = 0.8;
const HY = 0.58;
/** How much smaller and lower each deeper layer sits, so the copies read as layers going down into the head. */
const SHRINK = 0.09;
const DROP = 0.1;

/** Both versions share one builder; `calm` holds the rings still, at a moment where they have all crossed part way. */
function make(fx: Fx<Params>, calm: boolean): void {
  const layers = Math.max(2, Math.round(fx.p.layers));
  const S = BASE * fx.p.headSize;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const passes = Math.max(1, Math.round(fx.p.sweep));
  const still = calm ? 0.62 : -1;
  // A neat share of the head's width per cell, so a bigger head gets more neurons and the cell stays the same size.
  const cell = ((2 * HX) / fx.p.density) * (fx.look.theme.pixel > 0 ? 2 : 1);
  const line = 0.017 * Math.sqrt(chunk);
  const drawn = { passes, still, solid: flat ? 1 : 0 };
  const shut = { size: (e: number): number => 1 - ease.in(e) };

  // ---- The head: a faint outline and, where the theme can be see-through, a pool of light in it.
  fx.shape(scanHead, {
    name: 'head', size: S, color: 'secondary', color2: 'primary', glow: 0.7, close: shut,
    p: { hx: HX, hy: HY, width: 0.022 * Math.sqrt(chunk), fill: 0.16 },
  });
  if (!flat) {
    fx.shape(glow, {
      name: 'glow', size: [S * 1.1, S * 0.85], color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0.14], [0.5, 0.2], [1, 0.14]), p: { power: 1.8 }, close: shut,
    });
  }

  // ---- The layers: each is the head cut from a different depth, with its own neurons. A ring lights its layer
  // as it crosses; what it leaves behind is a cooler, dimmer copy of that layer. The deeper ones sit a little
  // smaller and lower, in the cooler colours.
  for (let k = 0; k < layers; k += 1) {
    const deep = k > 0;
    const scale = 1 - SHRINK * k;
    fx.shape(scanLattice, {
      name: deep ? 'layers' : 'lattice', pos: [0, -DROP * S * k], size: S,
      color: deep ? 'secondary' : 'primary', color2: 'core', color3: deep ? 'accent' : 'secondary', glow: deep ? 0.5 : 0.8,
      close: shut,
      p: {
        ...drawn, hx: HX * scale, hy: HY * scale, reach: HX * 0.98, cell, jitter: fx.p.jitter, line, node: fx.p.nodes * 1.5,
        seed: k + 1, echo: fx.p.echo, lag: k * fx.p.gap,
      },
    });
  }

  // ---- The cradle: the rings that cross the head, in the accent colour with a hot line along their middle.
  // Big rings get a bigger square, so their glow is never cut off by its edge; the shape's numbers shrink to match.
  const room = Math.max(1, fx.p.ringSize * 0.9, 0.8 + 0.12 * fx.p.ringWidth);
  fx.shape(scanRings, {
    name: 'rings', size: S * room, color: 'accent', color2: 'core', glow: 1, close: shut,
    p: {
      ...drawn, reach: (HX * 0.98) / room, ew: (0.1 * fx.p.ringSize) / room, eh: (0.72 * fx.p.ringSize) / room,
      width: (0.04 * fx.p.ringWidth * Math.sqrt(chunk)) / room,
      n: layers, gap: fx.p.gap,
    },
  });

  // ---- Neurons firing: brief stars inside the head. A stream repeats every longest life, and 1 s divides the period.
  fx.sprites({
    name: 'firing', sprite: 'flare', rate: fx.p.neurons * fx.intensity, life: [0.4, 1],
    from: { shape: 'box', w: 1.3 * HX * S, h: 1.3 * HY * S }, speed: calm ? 0 : [0, 0.12], drag: 1,
    size: [0.05, 0.1], sizeOver: bump(0.4), alphaOver: bump(0.4), color: ['core', 'accent'], glow: 1,
    close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.light({ name: 'glow', pos: [0, 0], color: 'primary', intensity: 0.5, radius: 2.5 * S });
  fx.sound('sweep', { loop: true, volume: 0.35 });
  fx.sound('charge', { when: 'stop', volume: 0.4, pitch: 0.7 });
}

export default defineEffect({
  id: 'energy.post-human',
  title: 'Scanner lattice',
  category: 'energy',
  source: 'post-human/scanner-lattice',
  use: 'A mind is being scanned or copied: play it over a sleeping or inert head while the upload runs, and stop it when the scan is done.',
  find: {
    en: ['brain scan', 'scanner', 'mind upload', 'neural lattice', 'neuron scan', 'digitise', 'mind copy', 'hologram scan', 'medical scan'],
    zh: ['脑部扫描', '扫描', '意识上传', '神经网络', '神经元', '全息扫描'],
  },
  events: ['debuff.sleep', 'ui.target'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.5,
  extent: BASE + 0.1,
  extentMax: BASE * 1.6 * 1.3 + 0.1,
  params: {
    layers: { default: 3, min: 2, max: 4, about: 'Layers of the head, each with its own ring and its own dimmer copy behind it. Rounded to a whole number.' },
    density: { default: 5.5, min: 3, max: 9, about: 'Neurons across the width of the head: 3 a coarse net, 9 a fine one.' },
    sweep: { default: 1, min: 1, max: 3, about: 'Times the rings cross the head every 4 s. Rounded to a whole number.' },
    gap: { default: 0.2, min: 0.1, max: 0.3, about: 'How far each ring trails the one before it, as a share of a crossing.' },
    echo: { default: 0.7, min: 0.4, max: 0.95, about: 'How long the dim copy lasts behind its ring, as a share of a crossing: 0.4 fades soon, 0.95 holds nearly all the way round.' },
    headSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the whole scan: the head, its layers and the rings.' },
    ringSize: { default: 1, min: 0.7, max: 1.4, about: 'Size of the rings, as a share of the usual: 0.7 hug the head, 1.4 stand well clear of it.' },
    ringWidth: { default: 1, min: 0.5, max: 2.5, about: 'Thickness of the ring bands: 0.5 a fine wire, 2.5 a heavy hoop.' },
    jitter: { default: 0.8, min: 0, max: 1, about: 'How far neurons stray from a neat grid; 0 lays them out in a regular mesh.' },
    nodes: { default: 1, min: 0.5, max: 2.5, about: 'Size of the neuron dots at the joins of the lattice.' },
    neurons: { default: 8, min: 0, max: 24, about: 'Neurons that flash inside the head every second; 0 for none.' },
  },
  variants: {
    cold: {
      about: 'An icy blue scan with a fine, regular mesh, for a clinical or sterile lab.',
      colors: ['#58c8ff', '#2a62ff', '#9ef0ff', '#f0fbff'], params: { density: 8, jitter: 0.1, ringWidth: 0.6 },
    },
    deep: {
      about: 'Four heavy layers that linger a long time, each trail holding nearly to the next crossing, for a deep dive.',
      colors: ['#b86bff', '#5b2bd6', '#ff7ad9', '#fff0ff'], params: { layers: 4, echo: 0.95, gap: 0.14, ringWidth: 1.5 },
    },
    quick: {
      about: 'A fast, sparse sweep that crosses three times per cycle, with large neurons, for a rapid pass.',
      colors: ['#7dff7a', '#1fa84a', '#e6ff6a', '#f4fff0'], params: { sweep: 3, density: 4, nodes: 2, echo: 0.5 }, speed: 1.2,
    },
    tiny: {
      about: 'A small, tight scan with two layers and no flashing neurons, for a head far off or a quick readout.',
      params: { headSize: 0.6, density: 4, neurons: 0, layers: 2 }, volume: 0.6,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
