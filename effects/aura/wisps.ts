import { bump, defineEffect, ease, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { wispFlame } from '../../shapes/wisp.ts';

type Params = 'count' | 'radius' | 'height' | 'wispSize' | 'tailLength' | 'tailWave' | 'pulse' | 'embers';

// Three seconds: a whole number of drawings in both stepped themes (45 at 15 fps toon, 36 at 12 fps pixel) and
// unhurried enough for lazy, drifting spirit loops.
const PERIOD = 3;
// Opening materialisation, slightly longer than attack (0.2 s) so looping shapes hand off at full rise = 1 with no
// half-alpha fade in flat themes.
const OPEN = 0.26;
// Release after stop(): wisps rise upward and fade away cleanly before the release finishes.
const RELEASE = 0.8;

interface WispTrack {
  dir: number;
  p0: number;
  p1: number;
  p2: number;
  p3: number;
  sway: number;
  harmR: number;
  harmY: number;
  yFrac: number;
  yAmp: number;
  rScale: number;
  sizeScale: number;
  pulseFreq: number;
  pulsePhase: number;
  calmX: number;
  calmY: number;
  stopX: number;
  stopY: number;
  stopRise: number;
  stopSway: number;
}

/** Build deterministic per-wisp trajectories seeded by fx.rand, staggered around the character at varied heights. */
function makeTracks(fx: Fx<Params>, count: number): WispTrack[] {
  const tracks: WispTrack[] = [];
  const baseAngle = fx.rand.next();
  for (let i = 0; i < count; i += 1) {
    const slot = (i + 0.5) / count;
    const p0 = (baseAngle + i / count + fx.rand.range(-0.07, 0.07)) % 1;
    // Alternate drift directions slightly so wisps cross and weave around the body instead of marching in lockstep.
    const dir = i % 3 === 1 ? -1 : 1;
    // Spread base heights across the body so each wisp occupies a distinct tier.
    const yFrac = Math.min(0.95, Math.max(0.08, slot + fx.rand.range(-0.1, 0.1)));
    const stopAng = (p0 + 0.17 * i) * TAU;
    const stopRad = fx.rand.range(0.45, 0.95);
    tracks.push({
      dir,
      p0,
      p1: fx.rand.next(),
      p2: fx.rand.next(),
      p3: fx.rand.next(),
      sway: fx.rand.range(0.4, 0.65),
      harmR: i % 2 === 0 ? 1 : 2,
      harmY: i % 2 === 0 ? 2 : 1,
      yFrac,
      yAmp: fx.rand.range(0.15, 0.24),
      rScale: fx.rand.range(0.84, 1.06),
      sizeScale: fx.rand.range(0.86, 1.16),
      pulseFreq: i % 2 === 0 ? 2 : 3,
      pulsePhase: fx.rand.next(),
      calmX: Math.cos(p0 * TAU) * fx.rand.range(0.55, 0.95),
      calmY: yFrac,
      stopX: Math.cos(stopAng) * stopRad,
      stopY: yFrac,
      stopRise: fx.rand.range(0.65, 0.95),
      stopSway: fx.rand.range(-0.2, 0.2),
    });
  }
  return tracks;
}

/** Position of wisp `t` at normalised loop time `tau` (periodic mod 1). Lazy, speeding up and slowing down, dipping inward. */
function trackPos(t: WispTrack, tau: number, radius: number, height: number, calm: boolean): Vec2 {
  const yBase = 0.42 + t.yFrac * height * 0.88;
  if (calm) {
    const bob = 0.08 * Math.sin(TAU * (tau + t.p1));
    const drift = 0.07 * Math.cos(TAU * (tau + t.p2));
    return [t.calmX * radius + drift, yBase + bob];
  }
  // Phase modulation creates lazy surges and slow lingering pauses around the loop.
  const angle = TAU * (t.dir * tau + t.p0) + t.sway * Math.sin(TAU * (tau + t.p1));
  // Radial modulation pulls wisps inward through the body (down to ~0.22 R) and sweeps them back out.
  const radial = radius * t.rScale * (0.62 + 0.4 * Math.cos(TAU * (t.harmR * tau + t.p2)));
  const x = Math.cos(angle) * radial + 0.14 * radius * Math.sin(TAU * (2 * tau + t.p3));
  const y = yBase + t.yAmp * height * Math.sin(TAU * (t.harmY * tau + t.p2)) + 0.12 * radius * Math.sin(angle);
  return [x, y];
}

/** Tail point at `s` (0 tip .. 1 head) for loop time `tau`, trailing the wisp's own trajectory with a ghostly wave. */
function tailPoint(
  t: WispTrack, s: number, tau: number, radius: number, height: number, tailSpan: number, waveAmp: number, calm: boolean,
): Vec2 {
  const lag = 1 - s;
  const headOffset = 0.04;
  if (calm) {
    const head = trackPos(t, tau, radius, height, true);
    const wave = waveAmp * 0.07 * lag * Math.sin(TAU * (2 * tau + t.p3) + lag * 3.5);
    return [head[0] + wave, Math.max(0.08, head[1] - headOffset - (0.38 + 0.42 * tailSpan) * lag)];
  }
  const pastTau = tau - tailSpan * lag;
  const pt = trackPos(t, pastTau, radius, height, false);
  // Smooth world-space spectral undulation avoids kinks whenever a wisp slows or turns tightly.
  const wavePhase = TAU * (2 * tau + t.p3) + lag * 4.8;
  const amp = waveAmp * (lag ** 1.15);
  const wx = amp * 0.13 * Math.sin(wavePhase);
  const wy = amp * 0.08 * Math.cos(wavePhase * 0.9 + 1.2);
  return [pt[0] + wx, Math.max(0.08, pt[1] - headOffset * (1 - lag) + wy)];
}

/** Shared builder for normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.max(2, Math.min(6, Math.round(fx.p.count)));
  const R = fx.p.radius;
  const H = fx.p.height;
  const k = Math.sqrt(fx.intensity);
  const wispBase = 0.33 * fx.p.wispSize * (1 + 0.08 * (fx.look.chunk - 1));
  const tailSpan = (calm ? 0.16 : 0.30) * fx.p.tailLength;
  const waveAmp = calm ? fx.p.tailWave * 0.35 : fx.p.tailWave;
  const pulseAmp = calm ? fx.p.pulse * 0.4 : fx.p.pulse;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const tracks = makeTracks(fx, count);

  const openFrac = OPEN / PERIOD;
  // Standing wisps and tails close cleanly by e = 0.06 (0.048 s), right before the rising stop wisps start at 0.05 s,
  // avoiding any simultaneous double-draw overlap and keeping draw items well within budget even at count = 6.
  const closeHead = flat
    ? { size: keys([0, 1], [0.055, 0.85], [0.06, 0]) }
    : { size: keys([0, 1], [0.055, 0.85], [0.06, 0]), alpha: keys([0, 1], [0.055, 0.9], [0.06, 0]) };
  const closeTail = flat
    ? { size: keys([0, 1], [0.055, 0.8], [0.06, 0]), alpha: keys([0, 1], [0.06, 1], [0.062, 0]) }
    : { size: keys([0, 1], [0.055, 0.8], [0.06, 0]), alpha: keys([0, 1], [0.055, 0.85], [0.06, 0]) };
  const closeSprites = { size: keys([0, 1], [0.22, 0]) };

  const pulseAt = (t: WispTrack, tau: number): number =>
    0.5 + 0.5 * Math.sin(TAU * (t.pulseFreq * tau + t.pulsePhase));

  // ---- Subtle ghostly body halo (soft-light themes only; flat themes stay crisp without translucent washes).
  if (soft) {
    const breathe = pulse(1);
    fx.shape(glow, {
      name: 'halo', loop: false, dur: OPEN, pos: [0, 0.35 + 0.5 * H], size: [0.85 * R + 0.25, 0.72 * H + 0.3],
      color: 'secondary', color2: 'primary', glow: 0.9, alpha: (u) => 0.18 * ease.out(u), p: { power: 1.7 },
    });
    fx.shape(glow, {
      name: 'halo', at: OPEN, pos: [0, 0.35 + 0.5 * H], size: [0.85 * R + 0.25, 0.72 * H + 0.3],
      color: 'secondary', color2: 'primary', glow: 0.9,
      alpha: (u) => 0.16 + 0.08 * pulseAmp * breathe(u), p: { power: 1.7 },
      close: { alpha: keys([0, 1], [0.55, 0]) },
    });
  }

  // ---- Tails: long, wavering, tail-heavy ribbons behind every wisp. Emitted together so they batch cleanly.
  const ribbonTaper = (s: number): number => (s ** 0.72) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, s * 0.94)));
  const tailWidth = 0.24 * fx.p.wispSize * (flat ? 1.08 : 1.02);
  // Opening tails grow smoothly out to meet the standing loop at OPEN.
  for (let i = 0; i < count; i += 1) {
    const tr = tracks[i]!;
    const widthScale = tailWidth * tr.sizeScale;
    fx.ribbon({
      name: 'tails', loop: false, dur: OPEN, segments: 14,
      path: (s, u) => tailPoint(tr, s, u * openFrac, R, H, tailSpan * ease.out(u), waveAmp, calm),
      width: (u) => widthScale * ease.out(u),
      taper: ribbonTaper,
      color: ['secondary', 'secondary', 'primary', 'core'],
      alpha: flat ? 1 : (u) => 0.88 * ease.out(u),
      glow: 0.75,
    });
  }
  // Standing looping tails: continuous, lazy, tail-heavy spectral bands.
  for (let i = 0; i < count; i += 1) {
    const tr = tracks[i]!;
    const widthScale = tailWidth * tr.sizeScale;
    fx.ribbon({
      name: 'tails', at: OPEN, segments: 24,
      path: (s, u) => tailPoint(tr, s, openFrac + u, R, H, tailSpan, waveAmp, calm),
      width: (u) => widthScale * (1 + 0.14 * pulseAmp * (pulseAt(tr, openFrac + u) - 0.5)),
      taper: ribbonTaper,
      color: ['secondary', 'secondary', 'primary', 'core'],
      alpha: flat ? 1 : 0.88,
      glow: 0.75,
      close: closeTail,
    });
  }

  // ---- Wisp heads: soft flickering flame shapes positioned at the leading end of each tail.
  for (let i = 0; i < count; i += 1) {
    const tr = tracks[i]!;
    const headBase = wispBase * tr.sizeScale;
    fx.shape(wispFlame, {
      name: 'wisps', loop: false, dur: OPEN,
      pos: (u) => trackPos(tr, u * openFrac, R, H, calm),
      size: (u) => headBase * (0.15 + 0.85 * ease.outBack(u)),
      color: 'primary', color2: 'core', color3: 'accent', glow: 0.8,
      alpha: flat ? 1 : fade(0.15, 0),
      p: { body: 1, flicker: calm ? 0.35 : 1, pulse: 0.5, phase: tr.pulsePhase, bloom: 1 },
    });
    fx.shape(wispFlame, {
      name: 'wisps', at: OPEN,
      pos: (u) => trackPos(tr, openFrac + u, R, H, calm),
      size: (u) => headBase * (1 + 0.16 * pulseAmp * (pulseAt(tr, openFrac + u) - 0.5)),
      color: 'primary', color2: 'core', color3: 'accent', glow: 0.8,
      p: {
        body: 1,
        flicker: calm ? 0.35 : 1,
        pulse: (u) => Math.max(0.05, Math.min(1, 0.45 + 0.5 * pulseAmp * (pulseAt(tr, openFrac + u) - 0.5))),
        phase: tr.pulsePhase,
        bloom: 1,
      },
      close: closeHead,
    });
  }

  // ---- Buoyant spirit embers & accent sparkles drifting lazily upward (real negative gravity & wind).
  const emberRate = fx.p.embers * fx.intensity;
  const riseY = 0.72 * Math.sqrt(H);
  fx.sprites({
    name: 'embers', sprite: 'mote', rate: emberRate * 0.62, life: [0.9, 1.5],
    from: { shape: 'box', w: R * 1.55, h: H * 0.9, at: [0, 0.32 + 0.45 * H] },
    dir: Math.PI / 2, spread: 0.85, speed: [0.15, 0.38],
    gravity: -0.72 * riseY, drag: 0.45,
    wobble: { amp: calm ? 0.05 : 0.16, freq: 1.1 },
    size: [0.04, 0.068],
    sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.78, 0.85], [1, 0]) : keys([0, 0.25], [0.18, 1], [0.8, 0.7], [1, 0.15]),
    alphaOver: pix ? 1 : fade(0.12, 0.32),
    color: ['core', 'primary', 'secondary'], glow: 0.9,
    close: closeSprites,
  });
  fx.sprites({
    name: 'sparkles', sprite: 'flare', rate: emberRate * 0.38, life: [0.75, 1.5],
    from: { shape: 'box', w: R * 1.45, h: H * 0.85, at: [0, 0.36 + 0.45 * H] },
    dir: Math.PI / 2, spread: 0.65, speed: [0.1, 0.3],
    gravity: -0.52 * riseY, drag: 0.5,
    wobble: { amp: calm ? 0.04 : 0.13, freq: 0.9 },
    size: [0.05, 0.09],
    sizeOver: pix ? keys([0, 0.5], [0.22, 1], [0.75, 0.85], [1, 0]) : bump(0.35),
    alphaOver: pix ? 1 : bump(0.35),
    spin: calm ? 0 : [-2.2, 2.2],
    color: 'accent', glow: 1,
    close: closeSprites,
  });

  // ---- Softly pulsing light cast around the character.
  const lightPulse = pulse(2);
  fx.light({
    name: 'light', pos: [0, 0.35 + 0.5 * H], color: 'primary',
    intensity: (u) => 0.55 + 0.25 * pulseAmp * lightPulse(u), radius: 2.8 * R + 1.2,
    close: { alpha: keys([0, 1], [0.65, 0]) },
  });

  // ---- On stop: the wisps lift off upward with trailing tails and rising embers, fading cleanly before release ends.
  const stopAt = 0.05;
  const stopDur = RELEASE * 0.76 - stopAt;
  const stopHeadPos = (tr: WispTrack, u: number): Vec2 => {
    const startY = 0.42 + tr.stopY * H * 0.88;
    const climb = tr.stopRise * (0.6 + 0.3 * H) * ease.outCubic(u);
    const sway = (calm ? 0.25 : 1) * tr.stopSway * Math.sin(u * Math.PI * 1.8 + tr.p1 * TAU);
    return [tr.stopX * R + sway, startY + climb];
  };
  for (let i = 0; i < count; i += 1) {
    const tr = tracks[i]!;
    const widthScale = tailWidth * tr.sizeScale * 0.92;
    fx.ribbon({
      name: 'tails', when: 'stop', at: stopAt, dur: stopDur, segments: 12,
      path: (s, u) => {
        const uLag = Math.max(0, u - 0.34 * fx.p.tailLength * (1 - s));
        const pt = stopHeadPos(tr, uLag);
        const wv = waveAmp * 0.08 * (1 - s) * Math.sin(u * TAU * 1.5 + (1 - s) * 4 + tr.p3 * TAU);
        return [pt[0] + wv, Math.max(0.12, pt[1] - 0.22 * (1 - s) * (1 - u * 0.7))];
      },
      tail: keys([0, 0], [0.7, 0], [0.92, 1]),
      width: (u) => widthScale * keys([0, 0.75], [0.14, 1], [0.58, 0.72], [0.9, 0])(u),
      taper: ribbonTaper,
      color: ['secondary', 'secondary', 'primary', 'core'],
      alpha: flat ? 1 : keys([0, 0.85], [0.14, 0.92], [0.55, 0.65], [0.92, 0]),
      glow: 0.75,
    });
  }
  for (let i = 0; i < count; i += 1) {
    const tr = tracks[i]!;
    const headBase = wispBase * tr.sizeScale;
    fx.shape(wispFlame, {
      name: 'wisps', when: 'stop', at: stopAt, dur: stopDur,
      pos: (u) => stopHeadPos(tr, u),
      size: (u) => headBase * keys([0, 0.85], [0.14, 1.04], [0.55, 0.78], [0.9, 0])(u),
      color: 'primary', color2: 'core', color3: 'accent', glow: 0.85,
      alpha: flat ? 1 : keys([0, 0.88], [0.14, 1], [0.55, 0.78], [0.92, 0]),
      p: { body: 1, flicker: calm ? 0.3 : 1.15, pulse: 0.65, phase: tr.pulsePhase, bloom: 1 },
    });
  }
  fx.sprites({
    name: 'embers', when: 'stop', sprite: 'mote', count: Math.round((4 + fx.p.embers * 0.5) * k), emit: 0.14,
    life: [0.3, 0.46],
    from: { shape: 'box', w: R * 1.35, h: H * 0.72, at: [0, 0.35 + 0.45 * H] },
    dir: Math.PI / 2, spread: 0.55, speed: [0.7, 1.4], gravity: -2.0, drag: 0.6,
    wobble: { amp: calm ? 0.04 : 0.12, freq: 1.4 },
    size: [0.042, 0.072],
    sizeOver: keys([0, 0.5], [0.15, 1], [0.72, 0.8], [1, 0]),
    alphaOver: pix ? 1 : fade(0.08, 0.3),
    color: ['core', 'primary', 'secondary'], glow: 1,
  });

  // ---- Sound & subtle feel.
  fx.sound('sparkle', { volume: 0.42, pitch: 0.82 });
  fx.sound('portal', { loop: true, volume: 0.25, pitch: 1.3 });
  fx.sound('rise', { when: 'stop', volume: 0.5, pitch: 1.12 });
  if (!calm) {
    fx.feel({ shake: 0.02, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'aura.wisps',
  title: 'Spirit wisps',
  category: 'aura',
  use: 'Ghostly flame-shaped wisps with long wavering tails drift around a character for a spirit bond, haunted item or necromancer escort; play at their feet and stop when the bond ends.',
  find: {
    en: ['spirit wisps', 'wisps', 'ghost wisps', 'will o wisp', 'soulfire', 'haunted aura', 'necromancer aura', 'spirit bond', 'floating flames'],
    zh: ['幽灵鬼火', '鬼火', '灵火', '魂火', '亡灵光环', '灵魂羁绊', '灵体微光'],
  },
  events: ['debuff.curse', 'buff.luck'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.1,
  center: [0, 1.12],
  extentMax: 3.4,
  elemental: true,
  params: {
    count: { default: 4, min: 2, max: 6, about: 'Number of spirit wisps drifting around the character; rounded to a whole number.' },
    radius: { default: 1.05, min: 0.5, max: 1.8, about: 'Wander radius around the character in units; larger lets the wisps roam farther out.' },
    height: { default: 1.15, min: 0.5, max: 1.7, about: 'Vertical span of heights the wisps drift across, in units.' },
    wispSize: { default: 1.0, min: 0.55, max: 1.55, about: 'Size of the flame-shaped wisp heads, as a share of the default size.' },
    tailLength: { default: 1.0, min: 0.35, max: 1.65, about: 'Length of the wavering tails trailing each wisp, as a share of the default tail.' },
    tailWave: { default: 1.0, min: 0, max: 2.0, about: 'How strongly the tails waver from side to side; 0 for smooth trails.' },
    pulse: { default: 1.0, min: 0, max: 2.0, about: 'Depth of each wisp\'s pulsing glow and breathing size; 0 holds them steady.' },
    embers: { default: 8, min: 0, max: 24, about: 'Buoyant spirit embers and sparkles drifting off the wisps per second; 0 for none.' },
  },
  variants: {
    necromancer: {
      about: 'Sickly soulfire green wisps with long, heavily wavering tails and thick rising embers, for a necromancer escort.',
      colors: ['#63ff8c', '#1c7a4c', '#d8ff66'],
      params: { count: 5, tailLength: 1.5, tailWave: 1.7, embers: 22 },
    },
    haunted: {
      about: 'Deep violet spectral flames drifting slowly in a wide, lazy haunt with dim embers and no ambient halo.',
      colors: ['#9b59ff', '#3a1a78', '#e5b8ff'],
      speed: 0.7,
      params: { radius: 1.45, height: 1.4, pulse: 1.6, embers: 6 },
      parts: { halo: { off: true } },
    },
    willOWisp: {
      about: 'Two bright cyan-blue marsh flames with compact tails and lively sparkles, hovering close around an item.',
      colors: ['#3ef2ff', '#1666c4', '#fff299'],
      params: { count: 2, radius: 0.7, wispSize: 1.35, tailLength: 0.65, embers: 16 },
    },
    soulfire: {
      about: 'Six fierce amber-crimson ember spirits circling high and tight with intense pulsing cores.',
      colors: ['#ff7a29', '#a61c24', '#ffe26a'],
      speed: 1.3,
      params: { count: 6, radius: 0.85, height: 1.5, pulse: 1.9, embers: 24 },
    },
    quiet: {
      about: 'Three small, calm wisps with short smooth tails and no embers or sparkles, for a subtle passive spirit bond.',
      params: { count: 3, radius: 0.75, wispSize: 0.75, tailLength: 0.55, tailWave: 0.25, embers: 0 },
      parts: { halo: { off: true } },
      volume: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
