import { defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { leakCistern, leakPuddle, pinholeBeads } from '../../shapes/tech-memory-leak-drip.ts';

type Params =
  | 'dropRate'
  | 'beadGlow'
  | 'pinholeCount'
  | 'tankScale'
  | 'puddleSize'
  | 'fillLevel'
  | 'weepWidth'
  | 'splashRate';

// Two seconds: whole frame counts in both 15 fps (toon: 30) and 12 fps (pixel: 24), so loops close cleanly.
const PERIOD = 2;
const OPEN = 0.26;
const RELEASE = 0.5;
const UP = Math.PI / 2;

/** Both normal and reduced-motion versions share one builder; `calm` steadies ripple flashing and spray jitter. */
function make(fx: Fx<Params>, calm: boolean): void {
  const rate = Math.round(fx.p.dropRate);
  const bGlow = fx.p.beadGlow;
  const holes = Math.round(fx.p.pinholeCount);
  const S = fx.p.tankScale;
  const pR = fx.p.puddleSize;
  const fill = fx.p.fillLevel;
  const weepW = fx.p.weepWidth;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const phase = fx.rand.next();

  // Layout in effect units (y up): broad riveted cistern above, swelling pinhole beads on its lower face, puddle on floor.
  const tankPos: Vec2 = [0, 0.84 * S];
  const tankSize: readonly [number, number] = [1.10 * S, 0.94 * S];
  const beadPos: Vec2 = [0, 0.26 * S];
  const beadSize: readonly [number, number] = [1.10 * S, 0.44 * S];
  const puddleY = -1.04 * S;
  const puddlePos: Vec2 = [0, puddleY];
  const puddleSize: readonly [number, number] = [pR * 1.22, pR * 0.48];

  // Solid closing curves over release: beads and weeps thin away first, then tank and puddle collapse cleanly before e = 0.65.
  const closeTank = {
    p: { open: keys([0, 1], [0.10, 1.04], [0.56, 0]) },
    size: keys([0, 1], [0.56, 1], [0.68, 0]),
  };
  const closeBeads = {
    p: { open: keys([0, 1], [0.08, 1.06], [0.42, 0]) },
    size: keys([0, 1], [0.42, 1], [0.54, 0]),
  };
  const closePuddle = {
    p: { open: keys([0, 1], [0.12, 1.05], [0.60, 0]) },
    size: keys([0, 1], [0.60, 1], [0.72, 0]),
  };
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };

  const tankParams = {
    holes,
    rate,
    glow: bGlow,
    fill,
    phase,
    solid: flat ? 1 : 0,
  };
  const beadParams = {
    holes,
    rate,
    glow: bGlow,
    phase,
    solid: flat ? 1 : 0,
  };
  const puddleParams = {
    rate,
    holes,
    glow: bGlow,
    phase,
    solid: flat ? 1 : 0,
    calm: calm ? 1 : 0,
  };

  // ---- Soft-theme ambient puddle glow pool behind the puddle and falling drops.
  if (soft) {
    fx.shape(glow, {
      name: 'puddle',
      at: OPEN * 0.5,
      pos: [0, puddleY + 0.08],
      size: [pR * 1.28, pR * 0.65],
      color: 'primary',
      color2: 'core',
      glow: 0.9,
      alpha: (u) => Math.min(0.68, (0.26 + 0.16 * bGlow) * (0.76 + 0.24 * pulse(rate)(u))),
      p: { power: 1.7 },
      close: { alpha: keys([0, 1], [0.48, 0]), size: keys([0, 1], [0.48, 0.8]) },
    });
  }

  // ---- Glowing floor puddle: opens solidly, flashes and ripples on every drop cycle, closes cleanly.
  fx.shape(leakPuddle, {
    name: 'puddle',
    loop: false,
    dur: OPEN,
    pos: puddlePos,
    size: puddleSize,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.85 : 0.12,
    p: { ...puddleParams, open: ramp(0.24, 1, ease.outBack) },
    close: closePuddle,
  });
  fx.shape(leakPuddle, {
    name: 'puddle',
    at: OPEN,
    pos: puddlePos,
    size: puddleSize,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.85 : 0.12,
    p: { ...puddleParams, open: 1 },
    close: closePuddle,
  });

  // ---- Riveted memory cistern tank above with sight-glass gauge and hairline pinhole leaks.
  fx.shape(leakCistern, {
    name: 'cistern',
    loop: false,
    dur: OPEN,
    pos: tankPos,
    size: tankSize,
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.45 : 0.08,
    p: { ...tankParams, open: ramp(0.24, 1, ease.outBack) },
    close: closeTank,
  });
  fx.shape(leakCistern, {
    name: 'cistern',
    at: OPEN,
    pos: tankPos,
    size: tankSize,
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.45 : 0.08,
    p: { ...tankParams, open: 1 },
    close: closeTank,
  });

  // ---- Glowing weep trickles running down the rusted cistern wall from each pinhole to its lower lip.
  // Ends right at the tank bottom bevel and closes early so ribbons never dangle below the shrinking cistern.
  const ribW = weepW * (flat ? Math.max(1.05, chunk * 0.8) : 1);
  const tankBotLip = (0.84 - 0.68 * 0.94) * S;
  for (let i = 0; i < holes; i += 1) {
    const fracX = holes > 1 ? (i / (holes - 1) - 0.5) * 0.96 : 0;
    const xBase = fracX * 1.10 * S;
    const yStart = (0.84 - 0.44 * 0.94 + 0.14 * 0.94 * Math.sin(i * 2.4 + 0.9)) * S;
    const yEnd = tankBotLip;
    const offPhase = (i / holes + phase) % 1;
    fx.ribbon({
      name: 'weeps',
      at: OPEN * 0.6,
      path: (s, u) => {
        const wave = calm ? 0 : 0.018 * S * Math.sin(s * TAU * 1.5 - u * rate * TAU + offPhase * TAU);
        return [xBase + wave, yStart + (yEnd - yStart) * s];
      },
      width: (u) => ribW * (0.76 + 0.24 * Math.sin((u * rate + offPhase) * TAU)),
      taper: (s) => Math.sin(s * Math.PI) ** 0.5,
      color: ['core', 'primary', 'accent'],
      alpha: flat ? 1 : 0.92,
      glow: soft ? 0.88 : 0.1,
      segments: 14,
      close: { size: keys([0, 1], [0.24, 0]), alpha: keys([0, 1], [0.24, 1], [0.30, 0]) },
    });
  }

  // ---- Swelling glowing beads clinging cleanly to each pinhole mouth before releasing.
  fx.shape(pinholeBeads, {
    name: 'beads',
    loop: false,
    dur: OPEN,
    pos: beadPos,
    size: beadSize,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.95 : 0.18,
    p: { ...beadParams, open: ramp(0.25, 1, ease.out) },
    close: closeBeads,
  });
  fx.shape(pinholeBeads, {
    name: 'beads',
    at: OPEN,
    pos: beadPos,
    size: beadSize,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.95 : 0.18,
    p: { ...beadParams, open: 1 },
    close: closeBeads,
  });

  // ---- Falling glowing memory droplets: well-spaced cadence falling with real downward gravity into the puddle.
  // Max life 0.5 s divides PERIOD (2 s) cleanly so the looping stream closes seamlessly.
  const dropSpanW = holes > 1 ? 0.96 * 1.10 * S : 0.14 * S;
  const dropScale = (flat && !pix ? 0.72 : 1) * (0.78 + 0.22 * bGlow);
  const dropSize: readonly [number, number] = [0.062 * dropScale, 0.095 * dropScale];
  fx.sprites({
    name: 'drops',
    sprite: 'mote',
    rate: (3.2 + 2.6 * rate) * (0.55 + 0.42 * holes) * fx.intensity,
    life: [0.40, 0.5],
    from: { shape: 'box', w: dropSpanW, h: 0.16 * S, at: [0, 0.06 * S] },
    dir: -UP,
    spread: 0.10,
    speed: [0.82 * S, 1.32 * S],
    gravity: 4.8 * S,
    drag: 0.15,
    size: dropSize,
    aspect: pix ? [1, 1.5] : [1.45, 2.25],
    rot: 'velocity',
    sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.85, 0.9], [1, 0]) : keys([0, 0.4], [0.15, 1], [0.85, 0.85], [1, 0.2]),
    alphaOver: pix ? undefined : fade(0.08, 0.2),
    color: ['core', 'primary'],
    glow: soft ? 0.95 : 0.2,
    close: shrinkOut,
  });

  // ---- Bright splash droplets bouncing up from the glowing puddle on impact and falling back with real gravity.
  const splashSize: readonly [number, number] = pix ? [0.055, 0.09] : [0.055, 0.095];
  fx.sprites({
    name: 'splashes',
    sprite: 'spark',
    rate: fx.p.splashRate * (0.55 + 0.25 * rate) * fx.intensity,
    life: [0.22, 0.5],
    from: { shape: 'box', w: pR * 1.12, h: 0.14, at: [0, puddleY + 0.04] },
    dir: UP,
    spread: calm ? 0.55 : 1.25,
    speed: [1.05, 1.95],
    gravity: 5.8,
    drag: 0.9,
    size: splashSize,
    aspect: pix ? [1, 1.4] : [1.4, 2.2],
    sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.8, 0.75], [1, 0]) : fall(0.35),
    alphaOver: pix ? undefined : fade(0.08, 0.35),
    color: ['core', 'accent', 'primary'],
    glow: soft ? 0.9 : 0.15,
    close: shrinkOut,
  });

  // Quick closing splash burst when stopped (finishes cleanly well before release ends).
  if (fx.p.splashRate > 0) {
    fx.sprites({
      name: 'splashes',
      when: 'stop',
      at: 0.02,
      sprite: 'spark',
      count: Math.max(4, fx.p.splashRate * 0.45) * k,
      emit: 0.06,
      life: [0.14, 0.22],
      from: { shape: 'box', w: pR * 1.0, h: 0.12, at: [0, puddleY + 0.04] },
      dir: UP,
      spread: 1.35,
      speed: [1.0, 1.8],
      gravity: 5.8,
      drag: 1.1,
      size: splashSize,
      aspect: pix ? [1, 1.4] : [1.3, 2.0],
      sizeOver: fall(0.3),
      ...(flat ? {} : { alphaOver: fall(0.45) }),
      color: ['core', 'accent'],
      glow: soft ? 0.85 : 0.15,
    });
  }

  // ---- Pulsing puddle impact light for lighting-enabled hosts.
  fx.light({
    name: 'light',
    at: OPEN * 0.5,
    pos: [0, puddleY + 0.15],
    color: 'primary',
    intensity: (u) => (0.55 + 0.45 * bGlow) * (0.75 + 0.25 * pulse(rate)(u)),
    radius: pR * 2.4,
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // ---- Ambient drip audio & gentle start/stop feedback.
  fx.sound('rain', { loop: true, pitch: 1.05, volume: 0.26 });
  fx.sound('pop', { at: 0.2, pitch: 1.15, volume: 0.42 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.9, volume: 0.4 });
  if (!calm) {
    fx.feel({ shake: 0.02, zoom: 0.008 });
  }
}

export default defineEffect({
  id: 'tech.memory-leak-drip',
  title: 'Memory leak drip',
  category: 'tech',
  kind: 'drops',
  objects: ['cistern'],
  source: 'memory-leak-drip/rust-cistern-pinhole-bead',
  use: 'A leaking riveted cistern sheds glowing memory droplets from hairline pinholes into a flashing puddle below; place where a draining resource, system leak or corroding tank runs until cleared.',
  find: {
    en: [
      'memory leak',
      'drip',
      'leaking tank',
      'cistern',
      'pinhole leak',
      'glowing droplet',
      'puddle ripple',
      'fluid leak',
      'resource drain',
    ],
    zh: ['内存泄漏', '滴漏', '漏水储罐', '针孔滴液', '发光液滴', '水洼涟漪', '资源流失'],
  },
  events: ['debuff.poison', 'ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.05,
  center: [0, 0.04],
  extentMax: 3.0,
  elemental: true,
  params: {
    dropRate: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Drip and puddle-flash cycles per 2 s loop for each pinhole; rounded to a whole number.',
    },
    beadGlow: {
      default: 1.0,
      min: 0.35,
      max: 1.8,
      about: 'Brightness and fullness of the glowing beads gathering at the pinholes and the puddle flashes.',
    },
    pinholeCount: {
      default: 3,
      min: 1,
      max: 4,
      about: 'Number of leaking pinholes along the lower cistern face; rounded to a whole number.',
    },
    tankScale: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Overall size of the riveted cistern tank and droplet fall distance, in units.',
    },
    puddleSize: {
      default: 1.15,
      min: 0.65,
      max: 1.8,
      about: 'Horizontal radius of the glowing floor puddle beneath the cistern, in units.',
    },
    fillLevel: {
      default: 0.68,
      min: 0.2,
      max: 0.95,
      about: 'Glowing fluid height inside the cistern sight-glass gauge (0.2 low, 0.95 near overflow).',
    },
    weepWidth: {
      default: 0.08,
      min: 0.04,
      max: 0.16,
      about: 'Thickness of the thin glowing weep trickles clinging down the tank wall.',
    },
    splashRate: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Bright splash droplets kicking up from the glowing puddle per second; 0 for none.',
    },
  },
  variants: {
    amberRust: {
      about: 'Corroded amber cistern weeping warm glowing droplets from three rust-copper pinholes into a pale gold puddle.',
      colors: ['#ffaa2b', '#8c4427', '#ffe28a'],
      params: { dropRate: 2, beadGlow: 1.25, pinholeCount: 3, fillLevel: 0.72 },
    },
    overflow: {
      about: 'Critical near-capacity leak pouring rapidly from four crimson-orange pinholes into a wide flashing pool with brisk splashes.',
      colors: ['#ff3b30', '#5a2338', '#ffd15c'],
      params: { dropRate: 4, beadGlow: 1.6, pinholeCount: 4, fillLevel: 0.94, puddleSize: 1.6, splashRate: 26 },
    },
    coolant: {
      about: 'Electric mint-cyan server coolant seeping slowly down a dark slate tank in broad glowing trickles.',
      colors: ['#24f0c8', '#254a68', '#9aff6b'],
      params: { dropRate: 1, beadGlow: 1.35, pinholeCount: 2, fillLevel: 0.55, weepWidth: 0.13 },
    },
    microLeak: {
      about: 'A compact low-level tank dripping quietly from a single pinhole into a small puddle with no splash spray.',
      params: { tankScale: 0.72, pinholeCount: 1, dropRate: 1, puddleSize: 0.75, fillLevel: 0.35, splashRate: 0 },
      volume: 0.6,
    },
    heavyCistern: {
      about: 'A large industrial reservoir weeping thickly from four luminous pinholes into a broad splashing pool.',
      params: { tankScale: 1.35, pinholeCount: 4, puddleSize: 1.65, beadGlow: 1.5, weepWidth: 0.14, splashRate: 22 },
      pitch: 0.8,
    },
    darkLiquid: {
      about: 'Heavy drops of dark liquid fall into a small inky pool with faint slate ripples.',
      colors: { primary: '#212537', secondary: '#080911', accent: '#414859', core: '#737e91' },
      glow: 0,
      speed: 0.82,
      scale: 1.12,
      intensity: 0.72,
      params: { pinholeCount: 1, dropRate: 2, tankScale: 1.16, beadGlow: 0.4, puddleSize: 0.72, splashRate: 3 },
      parts: {
        puddle: { colors: { primary: '#121521', core: '#4c5366', accent: '#34394a' } },
        cistern: { off: true },
        weeps: { off: true },
        light: { off: true },
        beads: { off: true },
        drops: { size: 3 },
      },
    },
    mistPool: {
      about: 'A slow veil of glowing turquoise mist spills into a rippling pool.',
      colors: { primary: '#168d91', secondary: '#20608a', accent: '#4887be', core: '#94e9e7' },
      speed: 0.42,
      density: 3,
      intensity: 1.4,
      glow: 1.08,
      params: { pinholeCount: 4, dropRate: 4, tankScale: 0.95, beadGlow: 1.4, puddleSize: 1.3, splashRate: 0 },
      parts: {
        cistern: { off: true },
        weeps: { off: true },
        beads: { off: true },
        drops: { size: 5, colors: { primary: '#104755', core: '#0b3040' } },
      },
    },
    waterDrip: {
      about: 'Pale blue water drops fall one by one into a small rippling puddle.',
      colors: { primary: '#459ad8', secondary: '#1f648a', accent: '#90dfff', core: '#d5f4ff' },
      glow: 0,
      intensity: 0.5,
      params: { pinholeCount: 1, dropRate: 1, beadGlow: 0.5, puddleSize: 0.68, splashRate: 5 },
      parts: {
        cistern: { off: true },
        weeps: { off: true },
        light: { off: true },
        beads: { off: true },
        drops: { size: 2 },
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
