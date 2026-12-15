import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { frostPane, podRim, sleeperFace } from '../../shapes/tech-frost.ts';

type Params =
  | 'depth' | 'clarity' | 'crystalSize' | 'thickness' | 'fans' | 'reach' | 'radius' | 'growTime' | 'veil'
  | 'glints' | 'rime' | 'drips' | 'chill';

// The window's radius inside its quad; the frame sits on it and the spill of cold light goes past it.
const SPH = 0.8;

/** Both versions share one builder; `calm` is the reduced-motion one: no falling flakes, no twinkling glints. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const quad = R / SPH;
  const k = Math.sqrt(fx.intensity);
  const by = (a: number, b: number, s: number): [number, number] => [a * s, b * s];
  const big = R / 1.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const G = fx.p.growTime;
  const depth = fx.p.depth;
  const haze = 1 - 0.72 * fx.p.clarity;
  const veil = fx.p.veil;
  const ink = fx.p.thickness;

  // How the standing parts leave over the release (e: 0 at the stop, 1 at the end). Soft themes fade the whole
  // window out at the end, flat ones shrink it shut, because a flat theme has no see-through paint to hide behind.
  const leave = flat ? { size: keys([0, 1], [0.6, 1], [0.8, 0]) } : { alpha: keys([0, 1], [0.7, 1], [1, 0]) };

  const frostShape = (loopless: boolean) => {
    const common = { name: 'frost', size: quad, glow: 0, color: 'core' as const, color2: 'primary' as const, color3: 'secondary' as const };
    const fixed = { radius: SPH * 0.97, fans: fx.p.fans, reach: fx.p.reach, cell: 0.07 * fx.p.crystalSize, haze: flat ? 1 : haze * 0.6 };
    // It thaws from the middle out: the haze pulls back first, the fans shorten and thin after it, all of it gone
    // by e = 0.62, then the size or the fade goes.
    const close = {
      ...leave,
      p: { cover: keys([0, 1], [0.5, 0]), grow: keys([0, 1], [0.35, 0.9], [0.62, 0]), thick: keys([0, 1], [0.6, 0.3]) },
    };
    if (loopless) {
      // Fans nucleate on the rim, run inward and branch; the haze creeps in behind them, then the crystals thicken.
      fx.shape(frostPane, {
        ...common, loop: false, dur: G,
        p: {
          ...fixed,
          cover: (u) => depth * ease.inOut(Math.min(1, u * 1.05)),
          grow: (u) => ease.outCubic(Math.min(1, u * 1.25)),
          thick: ramp(0.35, ink, ease.inOut),
        },
      });
    } else {
      fx.shape(frostPane, { ...common, at: G, close, p: { ...fixed, cover: depth, grow: 1, thick: ink } });
    }
  };

  // ---- The window: a dark glass disc and, over it, the sleeper. The face blurs as the frost thickens.
  fx.shape(disc, {
    name: 'glass', size: quad, color: 'secondary', color2: 'secondary', glow: 0, alpha: flat ? 1 : 0.6, close: leave,
    p: { radius: SPH, bloom: 0 },
  });
  fx.shape(sleeperFace, {
    name: 'sleeper', loop: false, dur: G, size: quad * 0.95, glow: 0, color: 'core', color2: 'secondary', color3: 'accent',
    p: { blur: (u) => veil * ease.inOut(Math.min(1, Math.max(0, (u - 0.1) / 0.9))), tilt: 0.1 },
  });
  fx.shape(sleeperFace, {
    name: 'sleeper', at: G, size: quad * 0.95, glow: 0, color: 'core', color2: 'secondary', color3: 'accent',
    close: { ...leave, p: { blur: keys([0, 1], [0.55, 0]) } }, p: { blur: veil, tilt: 0.1 },
  });

  frostShape(true);
  frostShape(false);

  // ---- The frame of the pod window, over the frost's rim.
  if (flat) {
    fx.shape(solidRing, {
      name: 'frame', size: quad, color: 'secondary', color2: 'accent', glow: 0, close: leave,
      p: { radius: SPH + 0.03, width: 0.1 * fx.look.chunk * 0.8 },
    });
  } else {
    fx.shape(podRim, {
      name: 'frame', size: quad * 1.1, color: 'accent', color2: 'secondary', glow: 0.5, close: leave,
      p: { radius: (SPH + 0.03) / 1.1, width: 0.09 / 1.1, halo: 1 },
    });
  }

  // ---- Cold light leaking out past the frame. Soft themes get a pool of light, flat ones a solid halo band.
  if (fx.p.chill > 0) {
    if (flat) {
      fx.shape(solidRing, {
        name: 'spill', size: quad * 1.25, color: 'primary', color2: 'primary', glow: 0, close: leave,
        p: { radius: (SPH + 0.16) / 1.25, width: 0.07 * fx.p.chill },
      });
    } else {
      fx.shape(ring, {
        name: 'spill', size: quad * 1.3, color: 'primary', color2: 'core', glow: 0.6, alpha: 0.5 * Math.min(1, fx.p.chill),
        close: leave, p: { radius: (SPH + 0.1) / 1.3, width: 0.1, bloom: 1.2 * fx.p.chill },
      });
    }
    fx.light({ name: 'spill', color: 'primary', intensity: 0.5 * fx.p.chill, radius: R * 2.2 });
  }

  // ---- Glints on the crystals and flakes shed from the glass.
  fx.sprites({
    name: 'glints', at: G * 0.4, sprite: 'flare', rate: fx.p.glints * k, life: [0.7, 1.5], from: { shape: 'disc', r: R * 0.82 }, speed: 0,
    size: by(0.07, 0.14, big), sizeOver: bump(0.45), alphaOver: bump(0.45), spin: calm ? 0 : [-1.5, 1.5],
    color: ['core', 'accent'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
  });
  if (!calm) {
    fx.sprites({
      name: 'rime', at: G * 0.25, sprite: 'mote', rate: fx.p.rime * k, life: [0.8, 1.5],
      from: { shape: 'arc', r: R * 0.9, a0: 0.3, a1: Math.PI - 0.3 }, speed: by(0.05, 0.25, big), gravity: 1.4 * big,
      size: by(0.025, 0.055, big), sizeOver: fall(0.3), alphaOver: fall(0.6), color: ['core', 'primary'], glow: 0.7,
      close: { size: keys([0, 1], [0.3, 0]) },
    });
    // The thaw: beads of water let go along the lower rim and run down.
    fx.sprites({
      name: 'drips', when: 'stop', at: 0.1, emit: 0.35, sprite: 'mote', count: fx.p.drips * k, life: [0.35, 0.7],
      from: { shape: 'arc', r: R * 0.9, a0: Math.PI + 0.3, a1: 2 * Math.PI - 0.3 }, speed: by(0, 0.4, big), gravity: 3 * big,
      size: by(0.04, 0.075, pixel ? 0.7 * big : big), sizeOver: fall(0.35), color: ['primary', 'core'], glow: 0.8,
    });
  }

  fx.sound('sparkle', { volume: 0.4, pitch: 1.3 });
  fx.sound('sweep', { at: 0.15, volume: 0.3, pitch: 1.2 });
  fx.sound('rise', { when: 'stop', volume: 0.35, pitch: 0.7 });
  if (!calm) fx.feel({ when: 'stop', shake: 0.03 });
}

export default defineEffect({
  id: 'tech.generation-ships',
  title: 'Sleeper pod frost',
  category: 'tech',
  use: 'Frost grows in feathered fans across the window of a cryo sleeper pod until the sleeper behind it is a pale blur; stop it and the glass thaws clear. Place it on the pod window.',
  find: {
    en: ['frost', 'frosted glass', 'sleeper pod', 'cryo pod', 'cryosleep', 'frozen window', 'ice crystals', 'generation ship', 'freezing', 'cold sleep', 'hibernation'],
    zh: ['结霜', '冰霜', '休眠舱', '冷冻舱', '冬眠', '世代飞船', '冰晶', '冻结的玻璃'],
  },
  events: ['debuff.freeze', 'debuff.sleep'],
  timing: 'sustained',
  duration: 3,
  release: 1,
  attack: 0.1,
  extent: 1.7,
  // A radius of 2.2 puts the frame at 0.83 x 2.2 / 0.8 and the spill's glow at 1.3 x 2.2 / 0.8.
  extentMax: 3.7,
  source: 'generation-ships/glass-under-frost',
  params: {
    depth: { default: 0.8, min: 0.3, max: 1, about: 'How far the frost reaches in from the rim: 1 leaves the whole window milky, 0.3 only a band at the edge.' },
    clarity: { default: 0.45, min: 0, max: 1, about: 'How clear the ice is: 1 is a thin glassy film you see through, 0 a thick white milk.' },
    crystalSize: { default: 1, min: 0.5, max: 2, about: 'Size of the crystals: 2 draws coarse feathers with wide gaps, 0.5 fine close lace.' },
    thickness: { default: 1, min: 0.5, max: 2, about: 'How heavy the crystals grow by the end: thicker spines and branches.' },
    fans: { default: 9, min: 4, max: 16, about: 'Number of frost fans growing in from the rim.' },
    reach: { default: 1, min: 0.6, max: 1.4, about: 'Length of each fan as a share of the window radius.' },
    radius: { default: 1.2, min: 0.6, max: 2.2, about: 'Radius of the pod window in units; 1.2 fits a head and shoulders.' },
    growTime: { default: 2.2, min: 1.2, max: 2.7, about: 'Seconds the frost takes to grow before it holds.' },
    veil: { default: 1, min: 0.3, max: 1, about: 'How blurred the sleeper is once the frost is thick: 1 a pale oval, 0.3 the face still half seen.' },
    glints: { default: 7, min: 0, max: 20, about: 'Glints per second twinkling on the crystals; 0 for none.' },
    rime: { default: 6, min: 0, max: 24, about: 'Flakes of rime per second that drift off the top of the glass; 0 for none.' },
    drips: { default: 14, min: 0, max: 36, about: 'Beads of water that run off the glass as it thaws; 0 for none.' },
    chill: { default: 1, min: 0, max: 2, about: 'Strength of the cold light spilling out round the window; 0 for none.' },
  },
  variants: {
    deepFreeze: {
      about: 'A hard white frost that fills the whole window with thick crystals, hiding the sleeper.',
      params: { depth: 1, clarity: 0, thickness: 1.8, fans: 14, crystalSize: 0.7 }, colors: ['#e8f6ff', '#a5d4ff', '#5a8fe0'],
    },
    clearIce: {
      about: 'A thin glassy ice with coarse feathers, the sleeper still faintly visible.',
      params: { depth: 0.55, clarity: 1, crystalSize: 1.7, veil: 0.4, fans: 6, thickness: 0.6 },
    },
    amber: {
      about: 'A warm amber haze with slow crystals, for a pod waking up or a failing heater.',
      colors: ['#ffb347', '#ff7a2f', '#fff1c4'], params: { growTime: 2.7, chill: 0.5, rime: 2, glints: 3 }, speed: 0.8,
    },
    porthole: {
      about: 'A small porthole with fast, sparse frost and nothing falling off it.',
      params: { radius: 0.7, fans: 5, growTime: 1.4, rime: 0, drips: 4 }, volume: 0.7,
    },
    emergency: {
      about: 'A red-lit pod in alarm: dense frost, hot sparks and a strong spill of light round the window.',
      colors: ['#ff4d4d', '#ff9a3c', '#fff0e0'], params: { chill: 1.8, glints: 16, depth: 0.95, clarity: 0.3 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
