import { defineEffect, ease, fade, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { acidPuddle } from '../../shapes/acid-pool.ts';
import { glow } from '../../shapes/basic.ts';

type Param = 'radius' | 'bubbleRate' | 'rim' | 'creep' | 'spit' | 'vapour' | 'vapourRise' | 'fizz';

const UP = Math.PI / 2;
/** Two seconds: a whole number of drawings at both 15 fps (toon: 30) and 12 fps (pixel: 24), so the loop never stutters. */
const PERIOD = 2;
/** Opening spread before the steady loop takes over. */
const OPEN = 0.25;
/** Seconds the shrink-and-fade ending takes after stop(). */
const RELEASE = 0.65;
/** Mean puddle radius inside its quad; leaves margin for uneven lobes, creeping edge and soft glow. */
const DISC = 0.72;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Pool shrinks cleanly to zero well before the release ends, staying solid so toon and pixel never show a fading ghost. */
function closePool(e: number): number {
  if (e < 0.1) return 1 + 0.04 * ease.out(e / 0.1);
  return 1.04 * (1 - ease.in(Math.min(1, (e - 0.1) / 0.66)));
}

/**
 * Shared builder for both normal and reduced-motion (`calm`) plays.
 * Calm mode keeps the uneven acid pool, gentle surface bubbles and faint rising vapour while holding the creeping
 * edge still and omitting fast spitting droplets and crackling fizz.
 */
function buildPool(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const quad = R / DISC;
  const solid = fx.look.solid > 0 ? 1 : 0;
  const soft = fx.look.edge > 0.2;
  const chunkRoot = Math.sqrt(fx.look.chunk);

  // Keep classic toxic green/gold acid when un-recoloured; when recoloured (whole effect or part), map all three
  // customisable roles (primary, secondary, accent) across the liquid body, deep churn, glowing rim and particles.
  const hotPlain: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.good) ? 'core' : 'gold';
  const poolRec = fx.recoloured('pool');
  const poolMain: Role = poolRec ? 'primary' : 'good';
  const poolSub: Role = poolRec ? 'secondary' : 'good';
  const poolBright: Role = poolRec ? 'accent' : 'gold';
  const bubRec = fx.recoloured('bubbles');
  const dropRec = fx.recoloured('droplets');
  const fizzRec = fx.recoloured('fizz');
  const vapRec = fx.recoloured('vapour');
  const lightRole: Role = fx.recoloured('light') ? 'primary' : 'good';
  const phase = fx.rand.next();
  const creep = calm ? 0 : fx.p.creep;
  const rimW = 0.07 * fx.p.rim * (solid > 0 ? Math.min(1.35, chunkRoot) : 1);
  // Map bubbleRate (0..32) to 0..6 shader surface domes cleanly.
  const shaderBubbles = fx.p.bubbleRate <= 0.1 ? 0 : Math.min(6, Math.max(1, Math.round(fx.p.bubbleRate / 5)));

  const puddleParams = {
    radius: DISC,
    rim: rimW,
    creep,
    bubbles: shaderBubbles,
    phase,
    solid,
    flow: calm ? 0 : 1,
    deep: poolRec ? 0 : 1,
  };
  const shrinkFast = { size: keys([0, 1], [0.35, 0]) };

  // ---- 1. Soft floor acid glow beneath the pool (soft-light themes only).
  if (soft) {
    fx.shape(glow, {
      name: 'pool', space: 'ground', size: quad * 1.05,
      color: poolRec ? 'secondary' : 'good', color2: poolBright, glow: 1,
      alpha: (u) => 0.28 + 0.08 * pulse(1)(u),
      p: { power: 1.85 },
      close: { size: closePool, alpha: keys([0, 1], [0.85, 0]) },
    });
  }

  // ---- 2. The acid pool on the floor: spreads open over OPEN, then loops seamlessly every 2 s and shrinks on stop().
  fx.shape(acidPuddle, {
    name: 'pool', loop: false, space: 'ground', dur: OPEN,
    size: (u) => quad * (0.14 + 0.86 * ease.outBack(u)),
    color: poolMain, color2: poolSub, color3: poolBright, glow: 0.65,
    p: { ...puddleParams, flow: 0 },
  });
  fx.shape(acidPuddle, {
    name: 'pool', space: 'ground', at: OPEN, size: quad,
    color: poolMain, color2: poolSub, color3: poolBright, glow: 0.65,
    p: puddleParams,
    close: { size: closePool },
  });

  // ---- 3. Surface bubbles swelling and popping with small rings on the pool (max life 0.5 s divides PERIOD 2 s).
  if (fx.p.bubbleRate >= 0.5) {
    // Swelling bubble domes popping across the floor surface.
    fx.sprites({
      name: 'bubbles', space: 'ground', sprite: 'mote', rate: fx.p.bubbleRate * 0.55 * n, life: [0.28, 0.5],
      from: { shape: 'disc', r: R * 0.72 }, speed: 0,
      size: [0.09 / chunkRoot, 0.16 / chunkRoot],
      sizeOver: keys([0, 0.2], [0.72, 1.05], [0.85, 1.25], [1, 0]),
      alphaOver: keys([0, 0.2], [0.2, 1], [0.78, 0.9], [1, 0]),
      color: bubRec ? ['accent', 'secondary', 'primary'] : ['good', 'gold', hotPlain], glow: 0.85,
      close: shrinkFast,
    });
    // Small expanding pop rings on the acid surface.
    if (fx.look.outline <= 0.08) {
      fx.sprites({
        name: 'bubbles', space: 'ground', sprite: 'ring', rate: fx.p.bubbleRate * 0.5 * n, life: [0.25, 0.5],
        from: { shape: 'disc', r: R * 0.76 }, speed: 0,
        size: [0.12 / chunkRoot, 0.22 / chunkRoot],
        sizeOver: ramp(0.25, 1.25, ease.outCubic),
        alphaOver: fade(0.1, 0.45),
        color: bubRec ? ['accent', 'primary', 'secondary'] : [hotPlain, 'gold', 'good'], glow: 0.9,
        close: shrinkFast,
      });
    }

    // ---- 4. Spat acid droplets arcing up from popping bubbles and falling under real positive gravity (max life 0.5 s).
    if (!calm) {
      const spit = fx.p.spit;
      fx.sprites({
        name: 'droplets', sprite: 'drop', rate: fx.p.bubbleRate * 0.75 * n, life: [0.3, 0.5],
        from: { shape: 'disc', r: R * 0.76, at: [0, 0.08] },
        dir: UP, spread: 1.45,
        speed: [2.7 * spit, 4.9 * spit],
        drag: 0.7, gravity: 10.8,
        size: [0.068 / chunkRoot, 0.11 / chunkRoot], aspect: [1.3, 1.9], rot: 'velocity',
        sizeOver: keys([0, 0.55], [0.18, 1], [0.8, 0.85], [1, 0]),
        alphaOver: fade(0.06, 0.24),
        color: dropRec ? ['accent', 'primary', 'secondary'] : [hotPlain, 'gold', 'good'], glow: 0.95,
        close: shrinkFast,
      });
    }
  }

  // ---- 5. Effervescent fizz sparks sizzling on the pool surface and where droplets land (max life 0.4 s divides 2 s).
  if (fx.p.fizz >= 0.5 && !calm) {
    fx.sprites({
      name: 'fizz', space: 'ground', sprite: 'spark', rate: fx.p.fizz * n, life: [0.22, 0.4],
      from: { shape: 'disc', r: R * 0.98 }, speed: [0.35, 0.95], drag: 2.8,
      size: [0.05 / chunkRoot, 0.082 / chunkRoot], aspect: [1.5, 2.6],
      sizeOver: fall(0.35), alphaOver: fade(0.08, 0.38),
      color: fizzRec ? ['accent', 'secondary', 'primary'] : [hotPlain, 'gold', 'good'], glow: 1,
      close: shrinkFast,
    });
  }

  // ---- 6. Thin wisps of toxic vapour rising off the pool (buoyant negative gravity, max life 1 s divides 2 s).
  if (fx.p.vapour >= 0.5) {
    const vRise = fx.p.vapourRise;
    const puffScale = Math.min(1.2, Math.max(0.65, R / 1.4)) / chunkRoot;
    fx.sprites({
      name: 'vapour', sprite: soft ? 'puff' : 'mote', rate: fx.p.vapour * 0.5 * n, life: [0.65, 1],
      from: { shape: 'box', w: R * 1.35, h: R * 0.4, at: [0, 0.42] },
      dir: UP, spread: calm ? 0.16 : 0.32,
      speed: calm ? [0.45 * vRise, 0.78 * vRise] : [0.8 * vRise, 1.35 * vRise],
      drag: 0.65, gravity: (calm ? -1.1 : -1.95) * vRise,
      wobble: { amp: calm ? 0.04 : 0.12, freq: 1.3 },
      size: soft ? [0.14 * puffScale, 0.24 * puffScale] : [0.075 * puffScale, 0.12 * puffScale],
      aspect: soft ? [1.5, 2.2] : [1.15, 1.6], rot: UP,
      sizeOver: keys([0, 0.25], [0.22, 0.95], [0.78, 1.2], [1, 0]),
      color: vapRec ? ['secondary', 'primary', 'secondary'] : ['gold', 'good', 'good'],
      alpha: soft ? 0.58 : 0.85, alphaOver: fade(0.16, 0.4), glow: 0.7,
      close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.55, 0]) },
    });
    // Fine luminous vapour threads drifting up above the pool.
    fx.sprites({
      name: 'vapour', sprite: 'mote', rate: fx.p.vapour * 0.6 * n, life: [0.6, 1],
      from: { shape: 'box', w: R * 1.35, h: R * 0.4, at: [0, 0.38] },
      dir: UP, spread: calm ? 0.16 : 0.34,
      speed: calm ? [0.55 * vRise, 0.9 * vRise] : [0.9 * vRise, 1.5 * vRise],
      drag: 0.6, gravity: (calm ? -1.2 : -2.1) * vRise,
      wobble: { amp: calm ? 0.035 : 0.09, freq: 1.5 },
      size: [0.052 / chunkRoot, 0.088 / chunkRoot], aspect: [1.5, 2.3], rot: UP,
      sizeOver: keys([0, 0.25], [0.18, 1], [0.74, 0.75], [1, 0]),
      alphaOver: fade(0.14, 0.38),
      color: vapRec ? ['accent', 'secondary', 'primary'] : [hotPlain, 'gold', 'good'], glow: 0.95,
      close: { size: keys([0, 1], [0.45, 0]), alpha: keys([0, 1], [0.5, 0]) },
    });
  }

  // ---- 7. Floor glow light and looping acid hiss/fizz sound.
  fx.light({
    name: 'light', pos: [0, 0.15], color: lightRole,
    intensity: (u) => (0.75 + 0.2 * pulse(1)(u)) * k,
    radius: R * 2.6 + 0.8,
    close: { alpha: keys([0, 1], [0.85, 0]) },
  });

  fx.sound('pop', { loop: false, pitch: 0.9, volume: 0.42 });
  fx.sound('rain', { loop: true, pitch: 1.45, volume: 0.32 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.85, volume: 0.4 });
}

export default defineEffect({
  id: 'poison.acid-pool',
  title: 'Acid pool',
  category: 'poison',
  kind: 'liquid',
  objects: [],
  use: 'A bubbling pool of acid or toxic waste lies on the floor, spitting fizzing droplets and thin vapour until stopped. Play it on the ground hazard spot.',
  find: {
    en: ['acid pool', 'toxic pool', 'poison puddle', 'acid spill', 'ooze hazard', 'bubbling acid', 'toxic waste', 'slime pool'],
    zh: ['酸液池', '毒液池', '剧毒水洼', '腐蚀地面', '毒潭'],
  },
  events: ['debuff.poison'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  // The pool lies on the ground at (0, 0); spat droplets and vapour wisps rise above it.
  extent: 2.5,
  center: [0, 0.35],
  // At radius 2.6 the pool quad reaches 3.61 units from (0, 0), or 3.96 from center [0, 0.35].
  extentMax: 4.3,
  params: {
    radius: { default: 1.4, min: 0.65, max: 2.6, about: 'Radius of the acid pool on the floor in units; 1.4 is a hazard wider than a character.' },
    bubbleRate: { default: 12, min: 0, max: 32, about: 'Bubbles swelling, popping and spitting droplets across the pool per second (0 for none).' },
    rim: { default: 1, min: 0.4, max: 2.2, about: 'Width and brightness of the uneven glowing acid rim around the pool.' },
    creep: { default: 1, min: 0, max: 2.2, about: 'How much the pool edge creeps out and back each 2 s loop; 0 holds the edge still.' },
    spit: { default: 1, min: 0.4, max: 1.8, about: 'How high spat acid droplets leap when surface bubbles pop.' },
    vapour: { default: 10, min: 0, max: 26, about: 'Thin wisps of toxic vapour rising off the pool per second (0 for none).' },
    vapourRise: { default: 1, min: 0.45, max: 1.7, about: 'How high the rising vapour wisps drift above the floor, as a share of the usual height.' },
    fizz: { default: 14, min: 0, max: 34, about: 'Tiny sizzling fizz sparks popping on the pool surface and around its edge per second (0 for none).' },
  },
  variants: {
    radioactive: {
      about: 'Blinding nuclear sludge: bright chartreuse-yellow waste with a thick glowing rim and furious bubbling.',
      colors: ['#baff29', '#3d9900', '#f7ff9e'],
      params: { rim: 1.9, bubbleRate: 28, fizz: 28, vapour: 18 },
    },
    sludge: {
      about: 'Thick dark sewage ooze: slow heavy olive muck creeping widely with sparse bubbles and dense low vapour.',
      colors: ['#7a9e2b', '#2b3d12', '#c8e06c'],
      speed: 0.6,
      params: { creep: 1.8, bubbleRate: 5, fizz: 4, vapour: 22, vapourRise: 0.6 },
    },
    corrosive: {
      about: 'Violet alchemical acid: volatile purple chemical spill spitting high droplets and crackling fizz with no vapour.',
      colors: ['#c44dff', '#521099', '#f2ccff'],
      params: { bubbleRate: 24, spit: 1.65, fizz: 30, vapour: 0 },
      parts: { vapour: { off: true } },
    },
    puddle: {
      about: 'A small dripping acid puddle: compact splash footprint with gentle bubbling and faint wisps.',
      params: { radius: 0.75, bubbleRate: 6, vapour: 5, fizz: 6, rim: 0.7 },
    },
    boiling: {
      about: 'A wide violently boiling acid pit: huge crimson-orange chemical vat spitting tall arcs and heavy fumes.',
      colors: ['#ff5e2b', '#8f1400', '#ffd266'],
      params: { radius: 2.3, bubbleRate: 30, spit: 1.6, vapour: 24, vapourRise: 1.5, fizz: 26 },
    },
  },
  build(fx) {
    buildPool(fx, false);
  },
  reduced(fx) {
    buildPool(fx, true);
  },
});
