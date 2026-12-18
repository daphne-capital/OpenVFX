import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { crustBloom, terminalPost } from '../../shapes/tech-battery-post-crust-fizz.ts';

type Params =
  | 'bloomSpread'
  | 'crustThickness'
  | 'postSize'
  | 'fingers'
  | 'fizzRate'
  | 'bubbleRise'
  | 'foamAmount'
  | 'flakeBurst';

const UP = Math.PI / 2;
// Two seconds: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel), so the loop closes cleanly.
const PERIOD = 2;
// Opening bloom duration in seconds. Looping layers begin here, matching the opening shapes' final state.
const OPEN = 0.35;
// Release duration after stop(): the crust clears, a bright metal sheen sweeps the post, and flakes fall off.
const RELEASE = 0.6;
// Extra quad margin for soft-theme rings so their halo never clips against the quad border.
const ROOM = 1.25;

/** Crust closing scale over the release (0 at stop, 1 at end): brief reactive swell, then rapid collapse to 0. */
function crustCloseSize(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.1) return 1 + 0.07 * ease.out(e / 0.1);
    if (e >= 0.54) return 0;
    const s = 1.07 * (1 - ease.in((e - 0.1) / 0.44));
    return flat && s < 0.22 ? 0 : s;
  };
}

/** Terminal post closing scale: holds steady during the bright metal reveal sweep, then cleanly retracts. */
function postCloseSize(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.42) return 1;
    if (e >= 0.76) return 0;
    const s = 1 - ease.in((e - 0.42) / 0.34);
    return flat && s < 0.24 ? 0 : s;
  };
}

/** Shared builder for normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const spread = fx.p.bloomSpread;
  const thick = fx.p.crustThickness;
  const postR = fx.p.postSize;
  const fingers = Math.round(fx.p.fingers);
  const rise = fx.p.bubbleRise;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const phase = fx.rand.next();
  // Keep crust outer radius comfortably outside the post so both parts read clearly at every parameter mix.
  const crustOuterUnits = Math.max(postR + 0.36, spread * (0.94 + 0.14 * thick));
  const crustQuad = crustOuterUnits / 0.84;
  const crustInnerUv = Math.min(0.46, Math.max(0.18, (postR * 0.72) / crustQuad));
  const crustOuterUv = Math.min(0.84, Math.max(crustInnerUv + 0.24, (crustOuterUnits * 0.88) / crustQuad));
  const postQuad = postR / 0.74;

  const crustParams = {
    inner: crustInnerUv,
    outer: crustOuterUv,
    thick,
    fingers,
    fizz: calm ? 0 : 1,
    phase,
  };
  const postParams = {
    radius: 0.74,
    cap: 0.49,
    bevel: 0.08 * Math.sqrt(chunk),
    shimmer: calm ? 0 : 1,
    phase: (phase + 0.25) % 1,
  };

  const closeCrust = crustCloseSize(flat);
  const closePost = postCloseSize(flat);
  const calmMotion = calm ? 0.55 : 1;
  // Soft themes draw soft-edged marks whose bright core is narrower than flat themes' chunk-enlarged marks,
  // so boost soft-theme bubble and foam sizes to keep the rising fizz plume legible everywhere.
  const softBubble = soft ? 1.55 : 1;
  const softFoam = soft ? 1.35 : 1;

  // In-flight particles shrink swiftly away on stop so flat/pixel themes never leave lingering specks.
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };
  const bubbleSizeCurve = pix
    ? keys([0, 0.4], [0.14, 1], [0.76, 0.85], [1, 0])
    : keys([0, 0.32], [0.14, 1], [0.78, 0.82], [1, 0.15]);
  const bubbleAlphaCurve = pix ? undefined : fade(0.08, 0.28);
  const foamSizeCurve = pix
    ? keys([0, 0.35], [0.22, 1], [0.72, 0.85], [1, 0])
    : keys([0, 0.28], [0.22, 1], [0.75, 0.88], [1, 0.18]);
  const foamAlphaCurve = pix ? undefined : fade(0.1, 0.34);

  // ---- Opening (0 .. OPEN): post settles in, chalky crust blooms outward from the collar, fizz ignites.
  fx.shape(crustBloom, {
    name: 'crust',
    loop: false,
    dur: OPEN,
    size: (u) => crustQuad * (0.45 + 0.55 * ease.outBack(u)),
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: 0.35,
    p: { ...crustParams, grow: ramp(0.14, 1, ease.outCubic) },
  });
  fx.shape(terminalPost, {
    name: 'post',
    loop: false,
    dur: OPEN,
    size: (u) => postQuad * (0.55 + 0.45 * ease.outCubic(u)),
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: 0.15,
    p: { ...postParams, gleam: 0 },
  });

  if (flat) {
    fx.shape(solidRing, {
      name: 'fizz',
      loop: false,
      dur: 0.36,
      size: crustOuterUnits * 1.25,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.28, 0.94, ease.outCubic), width: ramp(0.14 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'fizz',
      loop: false,
      dur: 0.38,
      size: crustOuterUnits * 1.2 * ROOM,
      color: 'accent',
      color2: 'core',
      glow: 0.85,
      alpha: keys([0, 0.2], [0.2, 0.9], [1, 0]),
      p: { radius: ramp(0.25 / ROOM, 0.9 / ROOM, ease.outCubic), width: ramp(0.14 / ROOM, 0.035 / ROOM, ease.out) },
    });
    fx.shape(glow, {
      name: 'fizz',
      loop: false,
      dur: 0.26,
      size: crustOuterUnits * 1.1,
      color: 'accent',
      color2: 'core',
      glow: 1,
      alpha: ramp(0.42, 0, ease.out),
      p: { power: 1.7 },
    });
  }

  // Initial fizz pop droplets flying off the freshly blooming crust.
  if (fx.p.flakeBurst > 0) {
    fx.sprites({
      name: 'flakes',
      loop: false,
      at: 0.06,
      sprite: 'spark',
      count: fx.p.flakeBurst * 0.65 * k,
      emit: 0.1,
      life: [0.22, 0.38],
      from: { shape: 'ring', r: crustOuterUnits * 0.68 },
      dir: UP,
      spread: 2.2,
      speed: [1.3 * calmMotion, 2.6 * calmMotion],
      gravity: 2.4,
      drag: 2.8,
      size: [0.06, 0.095],
      aspect: [1.6, 2.8],
      sizeOver: fall(0.3),
      alphaOver: pix ? undefined : fall(0.45),
      color: ['core', 'accent', 'primary'],
      glow: 0.9,
    });
  }

  // ---- Standing hold (at: OPEN, seamless PERIOD loop): crust throbs gently, foam swells, micro-bubbles rise.
  fx.shape(crustBloom, {
    name: 'crust',
    at: OPEN,
    size: crustQuad,
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: 0.35,
    p: { ...crustParams, grow: 1 },
    close: {
      size: closeCrust,
      p: { grow: keys([0, 1], [0.1, 1], [0.5, 0]) },
    },
  });
  fx.shape(terminalPost, {
    name: 'post',
    at: OPEN,
    size: postQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: 0.15,
    p: { ...postParams, gleam: 0 },
    close: {
      size: closePost,
      p: { gleam: keys([0, 0], [0.06, 0.12], [0.46, 1], [1, 1]) },
    },
  });

  // Periodic chemical fizz ripple expanding across the crust edge once per period (skipped in reduced motion).
  if (!calm) {
    if (flat) {
      fx.shape(solidRing, {
        name: 'fizz',
        at: OPEN,
        size: crustOuterUnits * 1.18,
        color: 'accent',
        color2: 'core',
        glow: 0,
        p: {
          radius: (u) => 0.32 + 0.62 * ease.out(Math.max(0, (u - 0.15) / 0.7)),
          width: keys([0, 0], [0.15, 0], [0.22, 0.075 * chunk], [0.82, 0], [1, 0]),
        },
        close: { size: closeCrust },
      });
    } else {
      fx.shape(ring, {
        name: 'fizz',
        at: OPEN,
        size: crustOuterUnits * 1.15 * ROOM,
        color: 'accent',
        color2: 'core',
        glow: 0.75,
        alpha: keys([0, 0], [0.15, 0], [0.3, 0.55], [0.88, 0], [1, 0]),
        p: {
          radius: (u) => (0.3 + 0.62 * ease.out(Math.max(0, (u - 0.15) / 0.75))) / ROOM,
          width: ramp(0.08 / ROOM, 0.025 / ROOM),
          bloom: 0.65,
        },
        close: { size: closeCrust },
      });
    }
  }

  // Reactive bubbling foam collar swelling around the crust rim (max life 1.0 divides PERIOD = 2).
  if (fx.p.foamAmount > 0) {
    const foamScale = (0.78 + 0.24 * thick) * softFoam;
    fx.sprites({
      name: 'foam',
      sprite: 'puff',
      rate: fx.p.foamAmount * n,
      life: [0.55, 1],
      from: { shape: 'ring', r: Math.max(postR * 0.98, crustOuterUnits * 0.78), at: [0, 0.08] },
      dir: UP,
      spread: 1.45,
      speed: [0.28 * rise * calmMotion, 0.68 * rise * calmMotion],
      gravity: -1.3 * rise * calmMotion,
      drag: 1.2,
      size: [0.13 * foamScale, 0.23 * foamScale],
      sizeOver: foamSizeCurve,
      alphaOver: foamAlphaCurve,
      wobble: calm ? undefined : { amp: 0.06, freq: 1.9 },
      color: ['core', 'primary', 'accent'],
      glow: soft ? 0.72 : 0.1,
      close: shrinkOut,
    });
  }

  // Fine buoyant micro-bubbles fizzing continuously upward from the crust (negative gravity = buoyancy).
  fx.sprites({
    name: 'bubbles',
    sprite: 'mote',
    rate: fx.p.fizzRate * 0.65 * n,
    life: [0.55, 1],
    from: { shape: 'disc', r: crustOuterUnits * 0.84, at: [0, 0.12] },
    dir: UP,
    spread: 0.45,
    speed: [0.72 * rise * calmMotion, 1.35 * rise * calmMotion],
    gravity: -2.75 * rise * calmMotion,
    drag: 0.55,
    size: [0.078 * softBubble, 0.135 * softBubble],
    sizeOver: bubbleSizeCurve,
    alphaOver: bubbleAlphaCurve,
    wobble: calm ? undefined : { amp: 0.12, freq: 3.4 },
    color: ['core', 'accent', 'primary'],
    glow: 0.95,
    close: shrinkOut,
  });
  // Finer upper micro-fizz specks dancing higher in the effervescent plume.
  fx.sprites({
    name: 'bubbles',
    sprite: 'mote',
    rate: fx.p.fizzRate * 0.35 * n,
    life: [0.45, 1],
    from: { shape: 'disc', r: crustOuterUnits * 0.68, at: [0, 0.24] },
    dir: UP,
    spread: 0.55,
    speed: [0.9 * rise * calmMotion, 1.55 * rise * calmMotion],
    gravity: -2.9 * rise * calmMotion,
    drag: 0.65,
    size: [0.056 * softBubble, 0.09 * softBubble],
    sizeOver: bubbleSizeCurve,
    alphaOver: bubbleAlphaCurve,
    wobble: calm ? undefined : { amp: 0.14, freq: 4.2 },
    color: ['core', 'primary', 'accent'],
    glow: 1,
    close: shrinkOut,
  });

  // Intermittent reactive fizz sparks popping up and arcing back down under gravity.
  if (fx.p.flakeBurst > 0) {
    fx.sprites({
      name: 'flakes',
      sprite: 'spark',
      rate: fx.p.flakeBurst * 0.45 * n,
      life: [0.28, 0.5],
      from: { shape: 'ring', r: crustOuterUnits * 0.74 },
      dir: UP,
      spread: 1.8,
      speed: [1.1 * calmMotion, 2.2 * calmMotion],
      gravity: 2.6,
      drag: 1.6,
      size: [0.055, 0.088],
      aspect: [1.5, 2.5],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [1, 0]) : fall(0.35),
      alphaOver: pix ? undefined : fade(0.08, 0.4),
      color: ['core', 'accent', 'secondary'],
      glow: 0.85,
      close: shrinkOut,
    });
  }

  // Soft pulsing chemical workbench light.
  const breathe = pulse(2);
  fx.light({
    name: 'light',
    at: OPEN,
    pos: [0, 0.3],
    color: 'accent',
    intensity: (u) => 0.65 + (calm ? 0 : 0.25 * breathe(u)),
    radius: crustOuterUnits * 3.2,
    close: { alpha: keys([0, 1], [0.2, 1.3], [0.76, 0]) },
  });

  // ---- Clearing ending (when: 'stop'): bright metal reveal sweep, chalky shards crumble off, final fizz lift.
  if (flat) {
    fx.shape(solidRing, {
      name: 'fizz',
      when: 'stop',
      dur: 0.28,
      size: crustOuterUnits * 1.25,
      color: 'core',
      color2: 'accent',
      glow: 0,
      p: { radius: ramp(0.24, 0.95, ease.outCubic), width: ramp(0.12 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'fizz',
      when: 'stop',
      dur: 0.3,
      size: crustOuterUnits * 1.2 * ROOM,
      color: 'core',
      color2: 'accent',
      glow: 1,
      alpha: keys([0, 0.85], [0.25, 1], [1, 0]),
      p: { radius: ramp(0.22 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp(0.12 / ROOM, 0.035 / ROOM, ease.out) },
    });
    fx.shape(glow, {
      name: 'fizz',
      when: 'stop',
      at: 0.06,
      dur: 0.28,
      size: postR * 1.75,
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: (u) => 0.78 * bump(0.3)(u),
      p: { power: 1.4 },
    });
  }

  // Crust breaks apart into falling chalky flakes as the terminal is cleared.
  if (fx.p.flakeBurst > 0) {
    fx.sprites({
      name: 'flakes',
      when: 'stop',
      at: 0.03,
      sprite: 'shard',
      count: fx.p.flakeBurst * k,
      emit: 0.08,
      life: [0.2, 0.34],
      from: { shape: 'ring', r: crustOuterUnits * 0.68 },
      speed: [1.5 * calmMotion, 2.9 * calmMotion],
      gravity: 3.2,
      drag: 2.4,
      size: [0.08, 0.135],
      aspect: pix ? [1, 1.4] : [1.2, 2.1],
      rot: pix ? 0 : [0, TAU],
      spin: calm || pix ? 0 : [-7, 7],
      sizeOver: keys([0, 1], [0.55, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fall(0.45),
      color: ['primary', 'accent', 'secondary'],
      glow: 0.35,
    });
  }

  // Final quick lift of clearing micro-bubbles before the release finishes.
  fx.sprites({
    name: 'bubbles',
    when: 'stop',
    sprite: 'mote',
    count: Math.max(5, fx.p.fizzRate * 0.45) * k,
    emit: 0.08,
    life: [0.18, 0.3],
    from: { shape: 'disc', r: crustOuterUnits * 0.68 },
    dir: UP,
    spread: 0.55,
    speed: [1.1 * rise * calmMotion, 2.1 * rise * calmMotion],
    gravity: -2.6 * rise * calmMotion,
    drag: 0.9,
    size: [0.065, 0.11],
    sizeOver: keys([0, 1], [0.6, 0.8], [1, 0]),
    alphaOver: pix ? undefined : fade(0.05, 0.35),
    color: ['core', 'accent', 'primary'],
    glow: 0.95,
  });

  // Sounds and subtle tactile feel.
  fx.sound('sparkle', { volume: 0.45, pitch: 1.15 });
  fx.sound('rain', { loop: true, volume: 0.42, pitch: 1.45 });
  fx.sound('pop', { when: 'stop', volume: 0.65 });
  fx.sound('sweep', { when: 'stop', at: 0.05, volume: 0.4, pitch: 1.25 });
  if (!calm) {
    fx.feel({ shake: 0.04 });
    fx.feel({ when: 'stop', shake: 0.07, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'tech.battery-post-crust-fizz',
  title: 'Battery Post Crust Fizz',
  category: 'tech',
  kind: 'creep',
  objects: ['post'],
  source: 'battery-post-crust-fizz/chalky-post-crust-bloom',
  use: 'Corrosive chalky crust blooms around a metal battery terminal post and fizzes with rising micro-bubbles and reactive foam until stopped and cleared. Place on a corroded terminal, battery or acid-damaged machine.',
  find: {
    en: [
      'battery post crust fizz',
      'battery corrosion',
      'terminal crust',
      'corrosive bloom',
      'acid fizz',
      'chalky crust',
      'reactive foam',
      'micro bubbles',
      'electronics corrosion',
    ],
    zh: ['电池极柱腐蚀', '极柱结壳起泡', '酸液腐蚀泡沫', '腐蚀结晶', '电子元件锈蚀', '泡沫沸腾'],
  },
  events: ['debuff.poison', 'debuff.curse'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.75,
  center: [0, 0.6],
  extentMax: 5.4,
  elemental: true,
  params: {
    bloomSpread: {
      default: 1.1,
      min: 0.6,
      max: 1.75,
      about: 'Outer reach of the frosted corrosive crust bloom around the terminal post, in units.',
    },
    crustThickness: {
      default: 1,
      min: 0.45,
      max: 1.8,
      about: 'Thickness and lumpiness of the chalky crust collar, creeping fingers and foam puffs.',
    },
    postSize: {
      default: 0.5,
      min: 0.3,
      max: 0.75,
      about: 'Radius of the central machined metal terminal post and hex clamp collar, in units.',
    },
    fingers: {
      default: 7,
      min: 4,
      max: 12,
      about: 'Number of frosted crust fingers creeping outward from the post; rounded to a whole number.',
    },
    fizzRate: {
      default: 24,
      min: 4,
      max: 52,
      about: 'Fine micro-bubbles fizzing upward from the crust per second.',
    },
    bubbleRise: {
      default: 1,
      min: 0.5,
      max: 1.65,
      about: 'How high and briskly the buoyant micro-bubbles climb above the terminal post.',
    },
    foamAmount: {
      default: 16,
      min: 0,
      max: 32,
      about: 'Reactive foam puffs bubbling around the crust collar per second; 0 for none.',
    },
    flakeBurst: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Popping fizz droplets during the hold and chalky crust flakes shed on clear; 0 for none.',
    },
  },
  variants: {
    acidic: {
      about: 'A vivid acid-green corrosive boil with thick lumpy crust fingers and rapid fizzing bubbles.',
      colors: ['#7dff3a', '#1b5e20', '#e6ff6b'],
      params: { crustThickness: 1.6, fingers: 10, fizzRate: 44, bubbleRise: 1.45, foamAmount: 26 },
    },
    copperSulfate: {
      about: 'Crystalline cyan-teal mineral bloom with wide frosted fingers and calm rising bubbles, for aged copper posts.',
      colors: ['#38d9ff', '#0f4c75', '#d9faff'],
      params: { bloomSpread: 1.45, fingers: 11, crustThickness: 1.25, fizzRate: 14, foamAmount: 8 },
      speed: 0.75,
    },
    dryChalk: {
      about: 'Heavy pale dry-powder crust with no wet foam and minimal slow fizz, crumbling into flakes when cleared.',
      colors: ['#d8e2e8', '#60707c', '#ffffff'],
      params: { crustThickness: 1.7, bloomSpread: 1.2, fizzRate: 6, bubbleRise: 0.6, foamAmount: 0, flakeBurst: 28 },
      parts: { foam: { off: true } },
      pitch: 1.2,
    },
    scrubFoam: {
      about: 'An energetic cleaning boil with overflowing bright froth, fast high bubbles and a larger clean terminal post.',
      colors: ['#6cf2ff', '#2c68ff', '#fff480'],
      params: { postSize: 0.62, bloomSpread: 0.85, fizzRate: 48, bubbleRise: 1.5, foamAmount: 30, flakeBurst: 24 },
      speed: 1.25,
    },
    whiteFoamRing: {
      about: 'A ring of white foam bubbles gently around a dark metal post.',
      colors: ['#e4f2f7', '#283c49', '#ffffff'],
      params: {
        postSize: 0.72, bloomSpread: 1.12, crustThickness: 0.85, fingers: 12,
        foamAmount: 32, bubbleRise: 0.5, fizzRate: 8, flakeBurst: 0,
      },
      parts: { crust: { size: 0.87 }, foam: { size: 1.85 }, light: { off: true } },
      density: 1.75,
      glow: 0.22,
      speed: 0.82,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
