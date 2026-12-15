import { clamp01, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { sneakerHeelSole, sneakerPulseRing, sneakerTileFloor } from '../../shapes/light-light-up-sneakers-sole-flash.ts';

type Params =
  | 'glowRadius'
  | 'pulseSoftness'
  | 'cascadeDelay'
  | 'soleSize'
  | 'tileGrid'
  | 'ledPips'
  | 'sparkles'
  | 'motes';

const UP = Math.PI / 2;
// Two seconds per step cycle: exact whole drawings in both stepped themes (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
const OPEN = 0.12;
const RELEASE = 0.55;
const GONE = 0.80;

/** Clean scale close over release: brief last soft glow swell, then shrinks cleanly to zero before release ends. */
function closeScale(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.14) return 1 + 0.06 * ease.out(e / 0.14);
    const x = clamp01((e - 0.14) / (GONE - 0.14));
    const s = 1.06 * (1 - ease.in(x));
    return flat && s < 0.24 ? 0 : s;
  };
}

/** Shared builder for standard and reduced-motion versions so parts, timings and sounds stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const glowR = fx.p.glowRadius;
  const softness = fx.p.pulseSoftness;
  const delaySec = fx.p.cascadeDelay;
  const soleR = fx.p.soleSize;
  const tiles = fx.p.tileGrid;
  const pips = Math.round(fx.p.ledPips);
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Live reactive input: a game can modulate each step's pulse strength via handle.set('step', n).
  const liveStep = (): number => Math.max(0.25, Math.min(1.8, fx.input('step', 1)));

  // Natural step angle fixed per play; heel sits slightly back along -stepAngle so rings radiate from the heel!
  const stepAng = (fx.rand.next() - 0.5) * 0.55 + 0.18;
  const heelOffset = -0.36 * soleR;
  const heelPos: readonly [number, number] = [Math.cos(stepAng) * heelOffset, Math.sin(stepAng) * heelOffset];

  // Generous quad room so soft pastel halos never clip their quad border.
  const floorQuad = glowR * 1.24;
  const ringQuad = glowR * 1.28;
  const soleQuad = soleR * 1.22;
  const closeOut = closeScale(flat);

  // Each step cycle runs 0..1 over PERIOD = 2 s:
  // Heel strikes right at u = 0, ignites bright pastel pink (0..0.10), spreads outward (0.04..0.72),
  // and fades gently before the next step lands (0.78..0.96).
  const heelIgnite = (u: number): number => {
    const s = liveStep();
    if (u < 0.08) return (0.35 + 0.65 * ease.outCubic(u / 0.08)) * s;
    if (u < 0.45) return (1 - 0.30 * ease.inOut((u - 0.08) / 0.37)) * s;
    return (0.70 - 0.42 * ease.inOut(clamp01((u - 0.45) / 0.55))) * s;
  };

  // Ring envelope helper: starts at `startU` and ends cleanly at `startU + spanU` (< 0.96 so it fades before next step!).
  const ringWave = (u: number, startU: number, spanU: number): number => {
    if (u < startU || u > startU + spanU) return -1;
    return (u - startU) / spanU;
  };

  const mainStart = 0.02;
  const mainSpan = 0.72;
  const delayU = clamp01(delaySec / PERIOD);
  const echo1Start = mainStart + delayU;
  const echo1Span = Math.min(0.64, 0.94 - echo1Start);
  const echo2Start = mainStart + delayU * 2;
  const echo2Span = Math.min(0.56, 0.96 - echo2Start);

  // ---- 1. Waxed tiled hallway floor pool illuminated by the heel tap.
  fx.shape(sneakerTileFloor, {
    name: 'tileFloor',
    space: 'ground',
    at: 0,
    size: floorQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.38 : 0,
    p: {
      radius: (u) => {
        const s = 0.46 + 0.30 * (u < 0.14 ? ease.outCubic(u / 0.14) : 1 - 0.32 * ease.inOut((u - 0.14) / 0.86));
        return s * (0.86 + 0.16 * softness);
      },
      tiles,
      softness,
      glow: (u) => {
        const pulse = u < 0.10 ? 0.45 + 0.55 * ease.out(u / 0.10) : 1 - 0.58 * ease.inOut((u - 0.10) / 0.90);
        return pulse * liveStep();
      },
      angle: stepAng * 0.6,
    },
    close: { size: closeOut },
  });

  // ---- 2. Main slow pastel ring spreading outward from the sneaker heel and fading before the next step.
  const baseRingW = (0.056 + 0.095 * softness) * (flat ? Math.sqrt(chunk) * 0.92 : 1.06);
  fx.shape(sneakerPulseRing, {
    name: 'ringMain',
    space: 'ground',
    pos: heelPos,
    size: ringQuad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.92 : 0.14,
    alpha: flat
      ? 1
      : (u) => {
          const w = ringWave(u, mainStart, mainSpan);
          if (w < 0) return 0;
          const a = w < 0.10 ? ease.out(w / 0.10) : Math.pow(1 - (w - 0.10) / 0.90, 1.15);
          return clamp01(a * (0.82 + 0.24 * softness) * liveStep());
        },
    p: {
      radius: (u) => {
        const w = ringWave(u, mainStart, mainSpan);
        if (w < 0) return 0.12;
        return 0.14 + 0.58 * ease.outCubic(w);
      },
      width: (u) => {
        const w = ringWave(u, mainStart, mainSpan);
        if (w < 0) return 0;
        if (flat) {
          if (w < 0.08) return baseRingW * ease.out(w / 0.08);
          return baseRingW * Math.max(0, 1 - ease.out((w - 0.08) / 0.92));
        }
        return baseRingW * (1.0 - 0.42 * ease.out(w));
      },
      softness,
    },
    close: { size: closeOut, p: { width: keys([0, 1], [0.55, 0]) } },
  });

  // Synced floor light pool under ringMain so 3D hosts light the hallway around each step.
  fx.light({
    name: 'ringMain',
    pos: [heelPos[0], 0.35],
    color: 'primary',
    intensity: (u) => (0.65 + 0.45 * softness) * heelIgnite(u),
    radius: glowR * 2.6,
    close: { alpha: keys([0, 1], [GONE, 0]) },
  });

  // ---- 3. Cascading pastel echo rings launched at `cascadeDelay` and `2 * cascadeDelay` after each heel strike.
  // Echo 1 carries `secondary` and Echo 2 carries `accent` so multi-colour sneaker palettes cascade through all roles!
  const addEchoRing = (
    startU: number,
    spanU: number,
    scaleW: number,
    maxRad: number,
    color: 'secondary' | 'accent',
    color3: 'primary' | 'secondary' | 'accent',
  ): void => {
    fx.shape(sneakerPulseRing, {
      name: 'ringEcho',
      space: 'ground',
      pos: heelPos,
      size: ringQuad,
      color,
      color2: 'core',
      color3,
      glow: soft ? 0.86 : 0.12,
      alpha: flat
        ? 1
        : (u) => {
            const w = ringWave(u, startU, spanU);
            if (w < 0) return 0;
            const a = w < 0.14 ? ease.out(w / 0.14) : Math.pow(1 - (w - 0.14) / 0.86, 1.35);
            return clamp01(a * scaleW * (0.82 + 0.24 * softness) * liveStep());
          },
      p: {
        radius: (u) => {
          const w = ringWave(u, startU, spanU);
          if (w < 0) return 0.10;
          return 0.12 + maxRad * ease.outCubic(w);
        },
        width: (u) => {
          const w = ringWave(u, startU, spanU);
          if (w < 0) return 0;
          const rw = baseRingW * scaleW;
          if (flat) {
            if (w < 0.12) return rw * ease.out(w / 0.12);
            return rw * Math.max(0, 1 - ease.out((w - 0.12) / 0.88));
          }
          return rw * (1.0 - 0.48 * ease.out(w));
        },
        softness,
      },
      close: { size: closeOut, p: { width: keys([0, 1], [0.50, 0]) } },
    });
  };
  addEchoRing(echo1Start, echo1Span, 0.82, 0.54, 'secondary', 'accent');
  if (!calm) {
    addEchoRing(echo2Start, echo2Span, 0.72, 0.47, 'accent', 'secondary');
  }

  // ---- 4. Chunky translucent light-up sneaker sole footprint with heel LED pod and side rim pips.
  fx.shape(sneakerHeelSole, {
    name: 'sole',
    space: 'ground',
    size: (u) => {
      // Subtle spring cushion compression right on heel touch-down (calm version stays still).
      const press = !calm && u < 0.10 ? 1 + 0.06 * Math.sin((u / 0.10) * Math.PI) : 1;
      return soleQuad * press;
    },
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.55 : 0.08,
    p: {
      scale: 0.74,
      ignite: heelIgnite,
      cascade: (u) => clamp01(u / 0.55) * 1.15,
      pips,
      angle: stepAng,
    },
    close: { size: closeOut },
  });

  // Soft pastel bloom directly over the heel LED chamber on soft themes (kept gentle so the sole silhouette reads sharply).
  if (soft) {
    fx.shape(glow, {
      name: 'sole',
      space: 'ground',
      pos: heelPos,
      size: soleR * (0.58 + 0.34 * softness),
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: (u) => clamp01((0.26 + 0.30 * softness) * heelIgnite(u)),
      p: { power: 2.1 },
      close: { size: closeOut, alpha: keys([0, 1], [GONE, 0]) },
    });
  }

  // ---- 5. Playful heel-tap sparkle pops arcing off the sneaker heel and falling back with real positive gravity.
  // Repeating once per PERIOD = 2 s (max life 0.5 s divides PERIOD cleanly).
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const sparkCount = Math.round(fx.p.sparkles * k);
  fx.sprites({
    name: 'heelPips',
    sprite: 'flare',
    at: 0.03,
    emit: calm ? 0.18 : 0.24,
    count: sparkCount,
    life: [0.30, 0.50],
    from: { shape: 'ring', r: soleR * 0.36, at: heelPos },
    dir: UP,
    spread: calm ? 0.7 : 1.55,
    speed: calm ? [0.65, 1.15] : [1.15, 2.25],
    gravity: 2.8,
    drag: 1.8,
    size: [0.065, 0.105],
    sizeOver: pix ? keys([0, 0.4], [0.18, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.35], [0.18, 1], [0.78, 0.8], [1, 0.1]),
    alphaOver: pix ? undefined : fade(0.08, 0.3),
    color: ['core', 'primary', 'accent'],
    glow: soft ? 0.95 : 0.1,
    close: shrinkOut,
  });

  // ---- 6. Soft pastel hallway motes lifting off the lit tiles into the air (real buoyant negative gravity).
  // Max life 1 s divides PERIOD = 2 s so the stream loops seamlessly!
  const moteRate = fx.p.motes * k;
  fx.sprites({
    name: 'glowMotes',
    sprite: 'mote',
    rate: moteRate,
    life: [0.60, 1.0],
    from: { shape: 'disc', r: glowR * 0.65 },
    dir: UP,
    spread: calm ? 0.35 : 0.80,
    speed: calm ? [0.22, 0.44] : [0.35, 0.75],
    gravity: -0.68,
    drag: 0.75,
    wobble: calm ? { amp: 0.03, freq: 0.6 } : { amp: 0.10, freq: 1.2 },
    size: [0.052, 0.088],
    sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.78, 0.8], [1, 0.15]),
    alphaOver: pix ? undefined : fade(0.14, 0.32),
    color: ['core', 'accent', 'secondary'],
    glow: soft ? 0.9 : 0.1,
    close: shrinkOut,
  });

  // ---- Ending on stop(): one gentle final pastel lift-off ring & sparkle pop before everything goes dark.
  fx.shape(sneakerPulseRing, {
    name: 'ringMain',
    when: 'stop',
    space: 'ground',
    dur: RELEASE * 0.75,
    pos: heelPos,
    size: ringQuad * 0.95,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.9 : 0.1,
    alpha: flat ? 1 : keys([0, 0.85], [0.55, 0.55], [1, 0]),
    p: {
      radius: ramp(0.18, 0.68, ease.outCubic),
      width: ramp(baseRingW * 0.95, 0, ease.out),
      softness,
    },
  });
  if (fx.p.sparkles > 0) {
    fx.sprites({
      name: 'heelPips',
      when: 'stop',
      sprite: 'flare',
      count: Math.max(4, Math.round(fx.p.sparkles * 0.5 * k)),
      emit: 0.06,
      life: [0.18, 0.28],
      from: { shape: 'ring', r: soleR * 0.32, at: heelPos },
      dir: UP,
      spread: 1.6,
      speed: [1.3, 2.4],
      gravity: 2.8,
      drag: 2.2,
      size: [0.06, 0.095],
      sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.35),
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.95 : 0.1,
    });
  }

  // ---- Feel & timed sounds.
  fx.feel({ at: 0.02, shake: 0.09, zoom: 0.012 });
  fx.sound('pop', { at: 0.02, pitch: 1.15, volume: 0.45 });
  fx.sound('sparkle', { at: 0.02 + delaySec, pitch: 1.35, volume: 0.32 });
  fx.sound('whoosh', { when: 'stop', pitch: 1.4, volume: 0.28 });
}

export default defineEffect({
  id: 'light.light-up-sneakers-sole-flash',
  title: 'Light-Up Sneakers Sole Flash',
  category: 'light',
  source: 'light-up-sneakers-sole-flash/heel-tap-pulse-cascade',
  use: 'A nostalgic light-up sneaker touches down on a tiled hallway floor, igniting its translucent heel LEDs into soft cascading pastel rings that fade before the next step.',
  find: {
    en: ['light up sneakers', 'sole flash', 'heel tap', 'pastel pulse', 'glowing shoes', 'hallway tile glow', 'footstep light'],
    zh: ['发光运动鞋', '鞋底闪光', '鞋跟脉冲', '柔和光环', '走廊地砖光'],
  },
  events: ['slide', 'buff.speed'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.25,
  // At glowRadius 2.5, soleSize 1.45: ringQuad reaches 3.20, floorQuad 3.10, particles stay inside ~3.4.
  extentMax: 3.55,
  elemental: true,
  params: {
    glowRadius: {
      default: 1.55,
      min: 0.85,
      max: 2.5,
      about: 'How far the pastel heel glow ring spreads across the hallway floor, in units.',
    },
    pulseSoftness: {
      default: 0.65,
      min: 0.15,
      max: 1.0,
      about: 'Softness and width of the expanding heel glow ring and tile reflection: 0.15 is crisp, 1 is pillowy soft.',
    },
    cascadeDelay: {
      default: 0.14,
      min: 0.05,
      max: 0.24,
      about: 'Seconds between the main heel pulse ring and each trailing cascade echo ring.',
    },
    soleSize: { default: 1.12, min: 0.65, max: 1.55, about: 'Size of the glowing translucent sneaker sole footprint in units.' },
    tileGrid: { default: 4, min: 2, max: 7, about: 'Number of hallway floor tiles spanning across the lit pool beneath the sneaker.' },
    ledPips: { default: 3, min: 1, max: 5, about: 'Glowing LED bulbs embedded around the translucent sneaker heel rim; rounded to a whole number.' },
    sparkles: { default: 12, min: 0, max: 28, about: 'Playful heel-tap sparkle pops arcing off the sneaker each step; 0 for none.' },
    motes: { default: 14, min: 0, max: 32, about: 'Soft pastel motes lifting off the lit hallway tiles per second; 0 for none.' },
  },
  variants: {
    pastelPink: {
      about: 'Nineties bubblegum-pink heel flash with wide pillowy rings and dreamy hallway tile shimmer.',
      colors: ['#ff88c8', '#b84a8e', '#ffd6ee'],
      params: { pulseSoftness: 0.9, glowRadius: 1.85, cascadeDelay: 0.16 },
    },
    mintSherbet: {
      about: 'Cool mint-and-aqua translucent sole pulsing crisp tight rings across fine hallway tiles.',
      colors: ['#5cf0c8', '#1b7a72', '#d4fff2'],
      params: { pulseSoftness: 0.25, tileGrid: 6, cascadeDelay: 0.08, ledPips: 5 },
    },
    arcadeStomp: {
      about: 'Electric violet and gold sneaker stomp with wide fast rings, five bright heel bulbs and dense sparkles.',
      colors: ['#a64dff', '#3f167a', '#ffdd55'],
      params: { glowRadius: 2.2, soleSize: 1.25, sparkles: 26, motes: 28, ledPips: 4 },
      speed: 1.25,
    },
    quietCorridor: {
      about: 'Soft peach dusk glow in an empty school hallway with gentle sole flash and no sparkles or echo rings.',
      colors: ['#ffaa7a', '#8c3f2b', '#ffe6c7'],
      params: { pulseSoftness: 0.95, sparkles: 0, motes: 6, glowRadius: 1.2 },
      parts: { ringEcho: { off: true } },
      speed: 0.75,
    },
    miniTiptoe: {
      about: 'Compact toddler sneaker tap with a single bright heel bulb and quick tight pastel rings.',
      colors: ['#7bc8ff', '#2c5da8', '#fff099'],
      params: { soleSize: 0.70, glowRadius: 0.95, ledPips: 1, cascadeDelay: 0.07, sparkles: 6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
