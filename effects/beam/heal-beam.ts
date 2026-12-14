import { bump, defineEffect, ease, fade, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Rgb, Role, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { healTether } from '../../shapes/heal-beam.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'length' | 'width' | 'waviness' | 'waves' | 'flow' | 'crossSize' | 'ringSize' | 'sparkles' | 'sag';

/**
 * Three seconds: a whole number of drawings at both 12 fps (pixel: 36) and 15 fps (toon: 45), AND five exact
 * 0.6 s healing pulses, so the tether and periodic ally sparkles loop with zero seam or stutter.
 */
const PERIOD = 3;
/** Seconds the tether takes to reach from healer to ally on start. */
const OPEN = 0.24;
/** Seconds the tether takes to slacken, sag and fade after stop(). */
const RELEASE = 0.65;
/** Seconds between each soft healing sparkle popping at the ally's end. */
const PULSE = 0.6;
/** First healing sparkle lands right after the tether reaches the ally, placing period boundaries between pulses. */
const FIRST_PULSE = 0.26;
/** Extra quad room around rings so their soft glow never clips against the quad border. */
const RING_ROOM = 1.38;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const chroma = (c: Rgb): number => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);

/** Shared builder: `calm` is the reduced-motion version, holding a gentle steady arch with calm pulses. */
function make(fx: Fx<Params>, calm: boolean): void {
  const defaultLen = fx.p.length;
  const width = fx.p.width;
  const waviness = fx.p.waviness;
  const waves = fx.p.waves;
  const flow = fx.p.flow;
  const crossSize = fx.p.crossSize;
  const ringR = fx.p.ringSize;
  const sparkles = fx.p.sparkles;
  const sagDepth = fx.p.sag;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  // Use core for the hot inner highlight when it is pale and lighter than the healing green; over light backdrops
  // some themes turn core into a dark ink or vivid amber, where good itself stays fresh and cohesive.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.good) && chroma(fx.look.rgb.core) < 0.45 ? 'core' : 'good';
  const healGrad: readonly Role[] = [hot, 'good', 'good'];

  // Live endpoint resolution: follows handle.aim() when the game passes a target, else reaches +x by `length`.
  const targetVec = (): readonly [number, number, number, number, number, number] => {
    const t = fx.target;
    let tx = t ? t[0] : defaultLen;
    let ty = t ? t[1] : 0;
    let len = Math.hypot(tx, ty);
    if (len < 0.05) {
      tx = 0.05;
      ty = 0;
      len = 0.05;
    }
    const ux = tx / len;
    const uy = ty / len;
    return [tx, ty, len, ux, uy, Math.atan2(ty, tx)];
  };
  const allyPos = (): Vec2 => {
    const [tx, ty] = targetVec();
    return [tx, ty];
  };

  // Wave and flow phases chosen once per play so different seeds sway from different starts.
  const basePhase = fx.rand.next();
  const swayCycles = calm ? 0 : 2;
  const flowCycles = calm ? 0 : PERIOD / PULSE; // 5 crests per 3 s -> 1 crest arrives every 0.6 s
  // Align crest arrival at the ally (s = 1) with FIRST_PULSE (0.26 s, then 0.86, 1.46, 2.06, 2.66 s).
  const flowOff = -((FIRST_PULSE - OPEN) / PERIOD) * flowCycles;
  const openRatio = OPEN / PERIOD;

  // Quad vertical room holds full sway, full sag on stop, half-width and soft halo with generous margin.
  const bandHalfH = Math.max(0.85, waviness + sagDepth + width * 1.15 + 0.38);
  const padX = Math.max(0.45, width * 0.9 + 0.25);

  const beamCenter = (): Vec2 => {
    const [tx, ty] = targetVec();
    return [tx * 0.5, ty * 0.5];
  };
  const beamHalfW = (): number => targetVec()[2] * 0.5 + padX;
  const beamRot = (): number => targetVec()[5];
  const beamLen = (): number => targetVec()[2];

  // Centerline y offset matching the healTether shader, used by the weaving strand and flowing marks.
  const tetherOffset = (s: number, uCycle: number): number => {
    const pin = Math.sin(s * Math.PI);
    const tp = uCycle * swayCycles + basePhase;
    const a1 = s * TAU * waves - tp * TAU;
    const a2 = s * Math.PI + tp * Math.PI + 1.3;
    return pin * waviness * (0.72 * Math.sin(a1) + 0.28 * Math.sin(a2)) - pin * sagDepth * 0.1;
  };

  // ---- 1. Soft wavy healing ribbon (part: 'ribbon')
  // Opening copy extends smoothly from healer to ally and meets the standing copy's exact wave phase and speed.
  fx.shape(healTether, {
    name: 'ribbon', loop: false, dur: OPEN, pos: beamCenter, size: [beamHalfW, bandHalfH], rot: beamRot,
    color: 'good', color2: hot, color3: hot, glow: 0.72,
    p: {
      len: beamLen, width: width * chunk ** 0.25, wave: waviness, waves,
      sway: swayCycles * openRatio, phase: basePhase - swayCycles * openRatio,
      flow: flowCycles * openRatio, flowOff: flowOff - flowCycles * openRatio,
      sag: 1, sagDepth, reach: ramp(0.06, 1, ease.outCubic), bloom: 1,
    },
  });
  // Standing tether: sways gently while held; on stop, slackens (wave drops), sags downward early enough to read
  // clearly while still having body (sag 1 -> 2 over first 70%), then thins smoothly to nothing before release ends.
  fx.shape(healTether, {
    name: 'ribbon', at: OPEN, size: [beamHalfW, bandHalfH], pos: beamCenter, rot: beamRot,
    color: 'good', color2: hot, color3: hot, glow: 0.72,
    p: {
      len: beamLen, width: width * chunk ** 0.25, wave: waviness, waves,
      sway: swayCycles, phase: basePhase, flow: flowCycles, flowOff,
      sag: 1, sagDepth, reach: 1, bloom: 1,
    },
    close: {
      size: keys([0, 1], [0.86, 1], [0.87, 0]),
      alpha: flat ? 1 : keys([0, 1], [0.48, 0.85], [0.86, 0]),
      p: {
        sag: keys([0, 1], [0.68, 2], [1, 2.08]),
        wave: keys([0, 1], [0.55, 0.2], [1, 0.1]),
        width: keys([0, 1], [0.28, 0.86], [0.86, 0]),
        bloom: keys([0, 1], [0.42, 0.7], [0.84, 0]),
      },
    },
  });

  // ---- 2. Secondary luminous weaving strand (part: 'strand')
  // A delicate inner silk thread braiding softly around the main ribbon for depth and organic flow.
  const strandPath = (uScale: number, uShift: number) => (s: number, u: number): Vec2 => {
    const [, , len, ux, uy] = targetVec();
    const nx = -uy;
    const ny = ux;
    const uCycle = u * uScale + uShift;
    const pin = Math.sin(s * Math.PI);
    const braid = pin * (width * 0.34 + waviness * 0.14) * Math.sin(s * TAU * (waves * 0.85 + 0.5) - (uCycle * (calm ? 0 : 3) + basePhase) * TAU);
    const off = tetherOffset(s, uCycle) + braid;
    const along = s * len;
    return [ux * along + nx * off, uy * along + ny * off];
  };
  const strandW = Math.max(0.05, width * 0.22);
  fx.ribbon({
    name: 'strand', loop: false, dur: OPEN, path: strandPath(openRatio, -openRatio),
    head: ramp(0.05, 1, ease.outCubic), tail: 0, width: strandW,
    taper: (s) => 0.35 + 0.65 * Math.sin(Math.PI * s) ** 0.7,
    color: ['good', 'good', hot], alpha: soft ? 0.55 : 0.85, glow: 0.75, segments: 28,
  });
  fx.ribbon({
    name: 'strand', at: OPEN, path: strandPath(1, 0),
    width: strandW, taper: (s) => 0.35 + 0.65 * Math.sin(Math.PI * s) ** 0.7,
    color: ['good', 'good', hot], alpha: soft ? 0.55 : 0.85, glow: 0.75, segments: 28,
    close: { size: keys([0, 1], [0.38, 0]), alpha: keys([0, 1], [0.38, 1], [0.42, 0]) },
  });

  // ---- 3. Soft end glow pools on glowing themes (part: 'glow')
  if (soft) {
    const glowClose = { alpha: keys([0, 1], [0.62, 0]) };
    fx.shape(glow, {
      name: 'glow', pos: [0, 0], size: ringR * 1.45, color: 'good', color2: hot, glow: 1,
      alpha: (u) => 0.26 + 0.08 * Math.sin(u * TAU * 2), p: { power: 1.75 }, close: glowClose,
    });
    fx.shape(glow, {
      name: 'glow', at: OPEN * 0.5, pos: allyPos, size: ringR * 1.95, color: 'good', color2: hot, glow: 1,
      alpha: (u) => 0.34 + 0.22 * (0.5 + 0.5 * Math.cos((u * 5 + flowOff) * TAU)), p: { power: 1.55 }, close: glowClose,
    });
  }

  // ---- 4. Glowing rings at healer and ally ends (part: 'rings')
  // Use `ring` in every theme with a bold width scaled by chunk so toon gets crisp inked rings and pixel gets
  // chunky readable pixel rings; close by shrinking size to 0 so flat themes never leave a ghost or checkerboard.
  const healerQuad = ringR * 0.9 * RING_ROOM;
  const allyQuad = ringR * 1.15 * RING_ROOM;
  const ringRadius = 1 / RING_ROOM;
  const ringW = Math.min(0.32, (flat ? 0.16 * chunk : 0.13) / RING_ROOM);
  const ringClose = { size: keys([0, 1], [0.16, 1.08], [0.72, 0]) };
  const ringGlow = flat ? 0.15 : 0.9;

  // Healer ring (origin): opens immediately, breathes gently while held.
  fx.shape(ring, {
    name: 'rings', loop: false, dur: OPEN, pos: [0, 0], size: (u) => healerQuad * (0.25 + 0.75 * ease.outBack(u)),
    color: 'good', color2: hot, glow: ringGlow,
    p: { radius: ringRadius, width: ringW * 1.15, bloom: 0.85 },
  });
  fx.shape(ring, {
    name: 'rings', at: OPEN, pos: [0, 0], size: healerQuad, color: 'good', color2: hot, glow: ringGlow,
    p: {
      radius: (u) => ringRadius * (0.94 + 0.06 * Math.sin(u * TAU * 2)),
      width: ringW,
      bloom: 0.85,
    },
    close: ringClose,
  });

  // Ally ring (target): opens as the tether connects, pulses softly every 0.6 s as health lands.
  fx.shape(ring, {
    name: 'rings', loop: false, at: OPEN * 0.5, dur: OPEN * 0.5, pos: allyPos,
    size: (u) => allyQuad * (0.2 + 0.8 * ease.outBack(u)),
    color: 'good', color2: hot, glow: ringGlow,
    p: { radius: ringRadius, width: ringW * 1.2, bloom: 1 },
  });
  fx.shape(ring, {
    name: 'rings', at: OPEN, pos: allyPos, size: allyQuad, color: 'good', color2: hot, glow: ringGlow,
    p: {
      radius: (u) => ringRadius * (0.92 + 0.1 * (0.5 + 0.5 * Math.cos((u * 5 + flowOff) * TAU))),
      width: (u) => ringW * (0.95 + 0.25 * (0.5 + 0.5 * Math.cos((u * 5 + flowOff) * TAU))),
      bloom: 1,
    },
    close: ringClose,
  });

  // ---- 5 & 6. Plus signs ('crosses') and motes ('motes') flowing along the tether, speeding up near the ally
  // Each flowing mark travels along s(u) = 0.04 + 0.92 * (0.38 * u + 0.62 * u^2.3), gentle out of the healer and
  // visibly accelerating into the ally's end.
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };
  const alongBeam = (bandSpread: number, edgeBias: number) => (p: Particle): void => {
    const [, , len, ux, uy] = targetVec();
    const nx = -uy;
    const ny = ux;
    const u = p.u;
    const s = 0.04 + 0.92 * (0.38 * u + 0.62 * u ** 2.3);
    const pin = Math.sin(s * Math.PI);
    const wavePhase = s * TAU * waves + (p.r[0] - 0.5) * 1.4 + basePhase * TAU;
    const sway = calm ? 0 : pin * waviness * 0.68 * Math.sin(wavePhase);
    // Offset slightly above or below the bright ribbon core when edgeBias > 0 so plus signs read cleanly.
    const side = p.r[1] < 0.5 ? -1 : 1;
    const dist = edgeBias + Math.abs(p.r[1] * 2 - 1) * (1 - edgeBias);
    const lane = side * dist * (width * bandSpread + 0.16) * (0.45 + 0.55 * pin);
    const droop = -pin * sagDepth * 0.1;
    const off = sway + lane + droop;
    const along = s * len;
    p.x = ux * along + nx * off;
    p.y = uy * along + ny * off;
  };

  // Plus signs stay upright and bold enough to read clearly at game scale and 96 px thumbnails.
  const plusScale = (1 + 0.35 * fx.look.edge) * crossSize;
  fx.sprites({
    name: 'crosses', at: OPEN * 0.4, sprite: 'cross', rate: flow * 0.45 * n, life: [0.75, 1],
    speed: 0, size: [0.145 * plusScale, 0.21 * plusScale],
    sizeOver: keys([0, 0.25], [0.14, 1], [0.82, 0.95], [1, 0.15]),
    alphaOver: fade(0.08, 0.18), rot: [-0.12, 0.12],
    color: healGrad, glow: 0.95, each: alongBeam(0.75, 0.42), close: shrinkOut,
  });

  // Flowing motes stream along the tether alongside the plus signs.
  fx.sprites({
    name: 'motes', at: OPEN * 0.25, sprite: 'mote', rate: flow * 0.58 * n, life: [0.6, 1],
    speed: 0, size: [0.06, 0.105],
    sizeOver: keys([0, 0.2], [0.15, 1], [0.85, 0.8], [1, 0.15]),
    alphaOver: fade(0.08, 0.22),
    color: healGrad, glow: 1, each: alongBeam(0.95, 0.1), close: shrinkOut,
  });

  // Gentle buoyant motes drifting upward off the tether under real negative gravity (so gravity: 0 and wind work).
  fx.sprites({
    name: 'motes', at: OPEN, sprite: 'mote', rate: Math.max(2, flow * 0.25) * n, life: [0.6, 1],
    from: { shape: 'line', from: [0.25, 0], to: [Math.max(0.4, defaultLen - 0.25), 0] },
    dir: Math.PI / 2, spread: 0.6, speed: [0.15, 0.45], gravity: -0.95, drag: 0.6,
    size: [0.055, 0.09], sizeOver: bump(0.28), alphaOver: fade(0.12, 0.35),
    wobble: calm ? undefined : { amp: 0.07, freq: 1.4 },
    color: healGrad, glow: 0.9, close: shrinkOut,
    each: fx.target ? (p) => {
      const [, , len, ux, uy] = targetVec();
      const s = p.r[0];
      const dx = p.x - lerp(0.25, Math.max(0.4, defaultLen - 0.25), s);
      p.x = ux * (s * len) + dx;
      p.y = uy * (s * len) + p.y;
    } : undefined,
  });

  // ---- 7. Soft sparkle popping at the ally's end every 0.6 s as health lands (part: 'sparkles')
  // Expanding halo ring on the ally every 0.6 s; flat themes use solidRing so thinning never turns all-ink in toon
  // or breaks into stray dots in pixel.
  const popPulseRing = flat ? solidRing : ring;
  fx.shape(popPulseRing, {
    name: 'sparkles', at: FIRST_PULSE, dur: PULSE, loop: true, pos: allyPos,
    size: (u) => ringR * (1.65 + 0.028 * sparkles) * RING_ROOM * (u < 0.7 ? 1 : 0),
    color: 'good', color2: hot, glow: flat ? 0.15 : 1,
    alpha: flat ? 1 : keys([0, 0], [0.08, 0.9], [0.66, 0], [1, 0]),
    p: {
      radius: (u) => (0.3 + 0.66 * ease.outCubic(Math.min(1, u / 0.68))) / RING_ROOM,
      width: (u) => (u < 0.68 ? ((flat ? 0.2 : 0.13) * (1 - ease.out(u / 0.68))) / RING_ROOM : 0),
      ...(flat ? {} : { bloom: 1 }),
    },
    close: { size: keys([0, 1], [0.35, 0]) },
  });

  // Sparkle flares and buoyant healing motes popping at the ally's end every 0.6 s (real negative gravity).
  const shiftToAlly = (p: Particle): void => {
    const [tx, ty] = targetVec();
    p.x += tx;
    p.y += ty;
  };
  fx.sprites({
    name: 'sparkles', at: FIRST_PULSE, dur: PULSE, loop: true, sprite: 'flare',
    count: Math.max(2, Math.round(sparkles * 0.6)) * k, emit: 0.05, life: [0.28, 0.48],
    from: { shape: 'ring', r: ringR * 0.92 }, spread: 0.45,
    speed: calm ? [0.3, 0.6] : [0.75, 1.65], drag: 3.0, gravity: -0.8,
    size: [0.11, 0.185], sizeOver: keys([0, 0.2], [0.18, 1], [0.76, 0.72], [1, 0]),
    alphaOver: fade(0.06, 0.28), spin: calm ? 0 : [-2.5, 2.5],
    color: healGrad, glow: 1, each: shiftToAlly, close: shrinkOut,
  });
  fx.sprites({
    name: 'sparkles', at: FIRST_PULSE + 0.02, dur: PULSE, loop: true, sprite: 'mote',
    count: Math.max(2, Math.round(sparkles * 0.45)) * k, emit: 0.06, life: [0.28, 0.48],
    from: { shape: 'disc', r: ringR * 0.72 }, dir: Math.PI / 2, spread: 1.5,
    speed: calm ? [0.25, 0.55] : [0.6, 1.35], drag: 2.2, gravity: -1.15,
    size: [0.06, 0.1], sizeOver: bump(0.25), alphaOver: fade(0.08, 0.32),
    color: healGrad, glow: 1, each: shiftToAlly, close: shrinkOut,
  });

  // ---- 8. Lights at healer and ally ends (part: 'light')
  const [initTx, initTy] = targetVec();
  const lightClose = { alpha: keys([0, 1], [0.8, 0]) };
  fx.light({
    name: 'light', pos: [0, 0], color: 'good',
    intensity: (u) => 0.55 + 0.15 * Math.sin(u * TAU * 2), radius: ringR * 4 + 1, close: lightClose,
  });
  fx.light({
    name: 'light', at: OPEN * 0.5, pos: [initTx, initTy], color: 'good',
    intensity: (u) => 0.65 + 0.3 * (0.5 + 0.5 * Math.cos((u * 5 + flowOff) * TAU)), radius: ringR * 4.5 + 1.2, close: lightClose,
  });

  // ---- Sound & gentle camera feel
  fx.sound('heal', { volume: 0.75 });
  fx.sound('sparkle', { at: FIRST_PULSE, volume: 0.45, pitch: 1.15 });
  fx.sound('whoosh', { when: 'stop', volume: 0.4, pitch: 0.85 });
  if (!calm) {
    fx.feel({ at: OPEN, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'beam.heal-beam',
  title: 'Healing beam',
  category: 'beam',
  use: 'A healer links to an ally with a soft, wavy tether that streams plus signs and motes into them. Place it on the healer, pass the ally as target (or rotate toward them), and stop it when the channel ends.',
  find: {
    en: ['healing beam', 'heal tether', 'medic beam', 'heal link', 'support tether', 'restore beam', 'mending stream', 'life tether'],
    zh: ['治疗光束', '治疗连线', '回血射线', '治愈光束', '奶线', '生命链接'],
  },
  events: ['heal', 'buff.regen'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.5,
  center: [1.6, 0],
  // At length 5.5, ringSize 0.85, sparkles 20 and sag 0.9 together, the far ally ring and sparkles reach ~5.5 from center [1.6, 0].
  extentMax: 5.7,
  params: {
    length: { default: 3.2, min: 1.5, max: 5.5, about: 'Reach of the tether in units when the game passes no target.' },
    width: { default: 0.36, min: 0.14, max: 0.72, about: 'Thickness of the soft healing ribbon in units.' },
    waviness: { default: 0.24, min: 0.04, max: 0.55, about: 'How far the ribbon sways side to side, in units.' },
    waves: { default: 1.5, min: 0.5, max: 3, about: 'Number of gentle bends along the tether.' },
    flow: { default: 14, min: 4, max: 32, about: 'Plus signs and motes flowing along the tether per second.' },
    crossSize: { default: 1, min: 0.5, max: 2, about: 'Size of the plus signs flowing along the tether.' },
    ringSize: { default: 0.42, min: 0.2, max: 0.85, about: 'Radius of the glowing rings sitting at the healer and ally ends, in units.' },
    sparkles: { default: 8, min: 2, max: 20, about: 'Sparkles and motes popping at the ally\'s end every 0.6 s as health lands.' },
    sag: { default: 0.45, min: 0.1, max: 0.9, about: 'How far the ribbon droops downward as it slackens and fades on stop, in units.' },
  },
  variants: {
    holy: {
      about: 'A golden divine tether: a broad, softly arching beam of warm gold with big plus signs and bright landing sparkles.',
      colors: ['#ffd54a', '#ff9b26', '#fff6cc'],
      params: { width: 0.54, waves: 0.75, crossSize: 1.5, sparkles: 16, ringSize: 0.58 },
    },
    mana: {
      about: 'A mana channel: a slender blue rippling tether streaming diamonds with no plus signs.',
      colors: ['#42a5ff', '#1e4dff', '#d6f0ff'],
      shapes: { mote: 'diamond' },
      particleSize: 1.5,
      params: { width: 0.22, waviness: 0.34, waves: 2.5, flow: 24, sparkles: 12 },
      parts: { crosses: { off: true } },
    },
    revive: {
      about: 'A heavy emergency mend: a fast, thick emerald surge packed with plus signs, wide end rings and lively landing pops.',
      speed: 1.35,
      params: { width: 0.66, flow: 28, crossSize: 1.4, ringSize: 0.72, sparkles: 18, waviness: 0.14 },
    },
    whisper: {
      about: 'A quiet passive link: a thin, slow-swaying thread with no secondary strand or glow pools, for background healing.',
      speed: 0.7,
      volume: 0.5,
      params: { width: 0.16, flow: 6, crossSize: 0.7, ringSize: 0.24, sparkles: 3, waviness: 0.16 },
      parts: { strand: { off: true }, glow: { off: true } },
    },
    nature: {
      about: 'A forest mend: a deeply swaying chartreuse and teal vine-like ribbon drifting petals and warm motes toward the ally.',
      colors: ['#8ee639', '#1e8f5a', '#fff08a'],
      shapes: { mote: 'petal' },
      particleSize: 1.4,
      params: { waviness: 0.48, waves: 2, sag: 0.75, flow: 20, crossSize: 0.85 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
