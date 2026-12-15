import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { coilHum, manticoreTail } from '../../shapes/summon-manticore-tail-spike-volley.ts';

type Params =
  | 'coilTightness'
  | 'chargeGlow'
  | 'humDepth'
  | 'coilSize'
  | 'segments'
  | 'motes'
  | 'spikes'
  | 'volleyReach';

const UP = Math.PI / 2;
/** Two seconds: exact whole frames at both 15 fps (30) and 12 fps (24), so stepped themes loop cleanly. */
const PERIOD = 2;
/** Opening coil-in duration so flat themes hand off solidly without a translucent fade-in. */
const OPEN = 0.24;
/** Release duration after stop(): the coiled tail snaps open and flicks its spike volley. */
const RELEASE = 0.6;

/** Matches tailPoint() in shapes/summon-manticore-tail-spike-volley.ts so tip layers lock onto the stinger. */
function tailPoint(s: number, tight: number): [number, number] {
  const a1 = 1.62 - (tight - 0.55) * 0.55;
  const sweep = 2.75 + tight * 1.65;
  const a = a1 + (1 - s) * sweep;
  const r = 0.76 + (0.3 - tight * 0.08 - 0.76) * s ** 0.88;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

/** Solid uncoil/collapse curve over the release: snaps slightly wider then shuts to zero by 0.62 of release. */
function closeCoil(e: number): number {
  if (e < 0.12) return 1 + 0.08 * ease.out(e / 0.12);
  if (e >= 0.62) return 0;
  return 1.08 * (1 - ease.in((e - 0.12) / 0.5));
}

/** Shared builder for both standard and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const tight = fx.p.coilTightness;
  const charge = fx.p.chargeGlow;
  const hum = fx.p.humDepth;
  const R = fx.p.coilSize;
  const segments = Math.round(fx.p.segments);
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const coilQuad = R * 1.15;
  // Exact stinger barb tip coordinates and forward firing angle matching the tail shader.
  const base = tailPoint(0.92, tight);
  const prev = tailPoint(0.8, tight);
  const tdx = base[0] - prev[0];
  const tdy = base[1] - prev[1];
  const tlen = Math.max(1e-4, Math.hypot(tdx, tdy));
  const tx = tdx / tlen;
  const ty = tdy / tlen;
  const tipUvX = base[0] + tx * 0.34 + ty * 0.12;
  const tipUvY = base[1] + ty * 0.34 - tx * 0.12;
  const tipPos: [number, number] = [tipUvX * coilQuad, tipUvY * coilQuad];
  const tipAngle = Math.atan2(ty * 0.88 - tx * 0.12, tx * 0.88 + ty * 0.12);

  // Smooth breathing hum pulse (0 at both u = 0 and u = 1 so every loop boundary is seamless).
  const breathe = pulse(1);
  const shrinkParticle = { size: keys([0, 1], [0.36, 0]) };
  const tailThick = Math.max(0.96, pix ? 1.08 : 1) * (0.86 + 0.14 * Math.sqrt(chunk));

  // ---- 1. Low resonant hum rings inside the coil (`humField`) ----
  const humQuad = R * (0.88 + 0.12 * Math.min(1.6, hum));
  const humWBase = Math.max(0.074 * (0.65 + 0.35 * hum) * (flat ? Math.sqrt(chunk) : 1), pix ? 0.11 : 0);
  const humAlpha = (u: number): number => {
    if (flat) return 1;
    return Math.min(0.92, keys([0, 0], [0.14, 0.85], [0.65, 0.62], [0.9, 0], [1, 0])(u) * (0.65 + 0.35 * hum));
  };
  const humWidth = (u: number): number => {
    if (flat) return humWBase * keys([0, 0], [0.12, 1.1], [0.55, 0.85], [0.86, 0], [1, 0])(u);
    return humWBase * keys([0, 0.5], [0.16, 1.05], [0.75, 0.45], [0.92, 0.1], [1, 0])(u);
  };
  const humRadius = (u: number): number => 0.22 + 0.64 * ease.outCubic(Math.min(1, u / 0.88));
  const humWobble = calm ? 0 : 0.018 * Math.min(2, hum);

  // Two staggered 1 s hum waves keep a resonant ring breathing inside the coil continuously, wrapping cleanly at 2 s.
  fx.shape(coilHum, {
    name: 'humField', at: 0, dur: PERIOD / 2, size: humQuad,
    color: 'accent', color2: 'primary', color3: 'core', glow: soft ? 0.78 : 0,
    alpha: humAlpha,
    p: { radius: humRadius, width: humWidth, depth: hum * 0.65, rings: hum >= 0.7 ? 2 : 1, wobble: humWobble, bloom: flat ? 0 : 0.8 },
    close: flat
      ? { size: keys([0, 1], [0.52, 1], [0.56, 0]), p: { width: keys([0, 1], [0.52, 0]) } }
      : { alpha: keys([0, 1], [0.6, 0]), p: { width: keys([0, 1], [0.6, 0.15]) } },
  });
  fx.shape(coilHum, {
    name: 'humField', at: PERIOD / 4, dur: PERIOD / 2, size: humQuad * 0.94,
    color: 'primary', color2: 'accent', color3: 'core', glow: soft ? 0.65 : 0,
    alpha: (u) => (flat ? 1 : humAlpha(u) * 0.82),
    p: { radius: humRadius, width: (u) => humWidth(u) * 0.85, depth: hum * 0.55, rings: 1, wobble: humWobble * 0.75, bloom: flat ? 0 : 0.68 },
    close: flat
      ? { size: keys([0, 1], [0.48, 1], [0.52, 0]), p: { width: keys([0, 1], [0.48, 0]) } }
      : { alpha: keys([0, 1], [0.56, 0]) },
  });

  // ---- 2. Coiled segmented scorpion tail (`tailCoil`) ----
  // Opening copy folds the tail rapidly into its spiral and hands off cleanly to the standing coil at OPEN.
  fx.shape(manticoreTail, {
    name: 'tailCoil', loop: false, dur: OPEN, size: coilQuad,
    color: 'secondary', color2: 'primary', color3: 'core', glow: soft ? 0.72 : 0,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? 0.4 + 0.6 * ease.out(u) : 0),
    p: {
      tight: (u) => tight * (0.35 + 0.65 * ease.outBack(u)),
      segments,
      wave: (u) => 0.35 * u,
      glow: (u) => charge * (0.45 + 0.55 * ease.out(u)),
      thick: tailThick,
      open: (u) => 0.3 + 0.7 * ease.outCubic(u),
    },
  });
  fx.shape(manticoreTail, {
    name: 'tailCoil', at: OPEN, size: coilQuad,
    color: 'secondary', color2: 'primary', color3: 'core', glow: soft ? 0.78 : 0,
    alpha: 1,
    p: {
      // Subtle tightening tremor as the charge hum builds each cycle.
      tight: (u) => Math.min(1, tight + (calm ? 0 : 0.06 * breathe(u))),
      segments,
      // Charge sweeps twice per 2 s cycle from tail base to stinger tip, wrapping identically at u = 0 and u = 1.
      wave: (u) => (calm ? 0.85 : (u * 2) % 1),
      glow: (u) => charge * (0.72 + 0.35 * breathe(u)),
      thick: tailThick,
      open: 1,
    },
    close: flat
      ? { size: (e) => (closeCoil(e) < 0.28 ? 0 : closeCoil(e)), p: { thick: (e) => Math.max(0.65, closeCoil(e)) } }
      : { size: closeCoil, alpha: keys([0, 1], [0.62, 0]), p: { thick: keys([0, 1], [0.62, 0.45]) } },
  });

  // Warm coil charge light shares the `tailCoil` part name.
  fx.light({
    name: 'tailCoil', pos: tipPos, color: 'primary', radius: R * 2.8,
    intensity: (u) => (0.65 + 0.5 * breathe(u)) * (0.65 + 0.35 * charge),
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });

  // ---- 3. Incandescent wire-hot stinger tip (`stingerGlow`) ----
  const tipSize = R * (0.3 + 0.16 * charge);
  if (soft) {
    fx.shape(glow, {
      name: 'stingerGlow', at: OPEN, pos: tipPos, size: tipSize * 1.45,
      color: 'accent', color2: 'core', glow: 1,
      alpha: (u) => Math.min(1, (0.48 + 0.42 * breathe(u)) * (0.65 + 0.35 * charge)),
      p: { power: 1.7 },
      close: { size: closeCoil, alpha: keys([0, 1], [0.58, 0]) },
    });
  }
  // Sharp spiky charge star flaring right on the glowing wire-hot stinger tip.
  fx.shape(burst, {
    name: 'stingerGlow', at: OPEN, pos: tipPos,
    size: (u) => tipSize * (0.72 + 0.28 * breathe(u)),
    rot: (u) => (calm ? 0.3 : u * 6.2831853),
    color: 'accent', color2: 'core', glow: soft ? 0.95 : 0,
    alpha: flat ? 1 : (u) => Math.min(1, 0.65 + 0.35 * breathe(u)),
    p: { radius: 0.85, spikes: 6, sharp: 2.1, inner: 0.26, jitter: 0.28 },
    close: flat
      ? { size: (e) => (closeCoil(e) < 0.25 ? 0 : closeCoil(e)) }
      : { size: closeCoil, alpha: keys([0, 1], [0.58, 0]) },
  });
  // Tight metronome pulse ring around the stinger tip.
  if (flat) {
    fx.shape(solidRing, {
      name: 'stingerGlow', at: 0, dur: PERIOD / 2, pos: tipPos, size: tipSize * 1.35,
      color: 'accent', color2: 'core', glow: 0,
      p: {
        radius: (u) => 0.24 + 0.66 * ease.outCubic(Math.min(1, u / 0.84)),
        width: keys([0, 0], [0.1, 0.14 * Math.sqrt(chunk)], [0.8, 0], [1, 0]),
      },
      close: { size: keys([0, 1], [0.46, 1], [0.5, 0]), p: { width: keys([0, 1], [0.46, 0]) } },
    });
  } else {
    fx.shape(ring, {
      name: 'stingerGlow', at: 0, dur: PERIOD / 2, pos: tipPos, size: tipSize * 1.45,
      color: 'accent', color2: 'core', glow: 0.95,
      alpha: keys([0, 0], [0.12, 0.9], [0.84, 0], [1, 0]),
      p: {
        radius: (u) => 0.22 + 0.68 * ease.outCubic(Math.min(1, u / 0.86)),
        width: keys([0, 0.08], [0.14, 0.13], [0.86, 0.02], [1, 0]),
        bloom: 0.85,
      },
      close: { alpha: keys([0, 1], [0.55, 0]) },
    });
  }

  // ---- 4. Heated charge embers rising buoyantly off the coil (`chargeMotes`) ----
  // Negative buoyancy gravity rises upward naturally and responds to game gravity/wind options.
  const moteRate = fx.p.motes * fx.intensity * (0.75 + 0.25 * charge);
  const moteSizeOver = pix ? keys([0, 0.5], [0.15, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.3], [0.15, 1], [0.8, 0.8], [1, 0.2]);
  const moteAlpha = pix ? undefined : fade(0.12, 0.32);

  fx.sprites({
    name: 'chargeMotes', sprite: 'mote', rate: moteRate, life: [0.5, 1],
    from: { shape: 'ring', r: R * 0.55 }, dir: UP, spread: calm ? 0.3 : 0.65,
    speed: calm ? [0.22, 0.5] : [0.35, 0.85], gravity: -1.65, drag: 0.75,
    size: [0.072, 0.125], sizeOver: moteSizeOver, alphaOver: moteAlpha,
    wobble: calm ? undefined : { amp: 0.08, freq: 2.0 },
    color: ['core', 'accent', 'primary'], glow: soft ? 0.92 : 0, close: shrinkParticle,
  });

  // ---- 5. Bristling quills while charging + spike volley fan burst on stop() (`spikes`) ----
  // While held: small glowing barbed sparks/quills pop off the heated stinger tip under real gravity.
  const spikeHoldRate = fx.p.spikes * 0.55 * fx.intensity;
  const spikeSizeOver = pix ? keys([0, 0.6], [0.15, 1], [0.74, 0.8], [1, 0]) : fall(0.45);
  const spikeAlpha = pix ? undefined : fade(0.06, 0.35);

  fx.sprites({
    name: 'spikes', sprite: 'spark', rate: spikeHoldRate, life: [0.4, 0.8],
    from: { shape: 'disc', r: R * 0.16, at: tipPos },
    dir: tipAngle, spread: calm ? 0.45 : 0.85,
    speed: calm ? [0.55, 1.1] : [0.85, 1.75], gravity: 1.5, drag: 1.6,
    size: pix ? [0.06, 0.095] : [0.06, 0.1], aspect: pix ? [1.2, 1.7] : [2.4, 4.0],
    rot: 'velocity', sizeOver: spikeSizeOver, alphaOver: spikeAlpha,
    color: ['core', 'primary', 'secondary'], glow: soft ? 0.9 : 0, close: shrinkParticle,
  });

  // On stop(): the coiled tail flicks open and launches a fan volley of glowing barbed spikes forward along +x!
  const reachScale = fx.p.volleyReach;
  fx.sprites({
    name: 'spikes', when: 'stop', sprite: 'spark', count: Math.round(fx.p.spikes * 1.45 * k), emit: 0.05,
    life: [0.18, 0.3], from: { shape: 'disc', r: R * 0.14, at: tipPos },
    dir: tipAngle, spread: calm ? 0.45 : 0.85,
    speed: calm ? [1.8 * reachScale, 3.0 * reachScale] : [3.2 * reachScale, 5.2 * reachScale],
    gravity: 2.0, drag: 2.3,
    size: pix ? [0.075, 0.115] : [0.075, 0.12], aspect: pix ? [1.3, 2.0] : [2.8, 4.6],
    rot: 'velocity', sizeOver: pix ? keys([0, 0.85], [0.15, 1], [0.75, 0.72], [1, 0]) : fall(0.35),
    alphaOver: pix ? undefined : fall(0.4),
    color: ['core', 'accent', 'primary'], glow: soft ? 1 : 0,
  });
  // Snap-release flash ring at the stinger tip as the volley launches.
  if (flat) {
    fx.shape(solidRing, {
      name: 'stingerGlow', when: 'stop', dur: RELEASE * 0.52, pos: tipPos,
      size: (u) => R * (u >= 0.95 ? 0 : 0.92),
      color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.22, 0.86, ease.outCubic), width: ramp(0.14 * Math.sqrt(chunk), 0, ease.out) },
    });
  } else {
    fx.shape(ring, {
      name: 'stingerGlow', when: 'stop', dur: RELEASE * 0.58, pos: tipPos, size: R * 0.98,
      color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0.92], [0.35, 0.55], [1, 0]),
      p: { radius: ramp(0.18, 0.9, ease.outCubic), width: ramp(0.16, 0.02, ease.out), bloom: 0.9 },
    });
  }

  // ---- Audio and camera feel ----
  const humVol = Math.min(1, 0.45 + 0.25 * hum);
  fx.sound('charge', { loop: true, pitch: 0.58, volume: humVol * 0.7 });
  fx.sound('whoosh', { when: 'stop', pitch: 1.15, volume: 0.75 });
  fx.sound('shoot', { when: 'stop', at: 0.03, pitch: 1.1, volume: 0.7 });

  if (!calm) {
    fx.feel({ shake: Math.min(0.2, 0.06 * hum), zoom: 0.01 });
    fx.feel({ when: 'stop', shake: Math.min(0.32, 0.14 * charge), zoom: 0.022 });
  }
}

export default defineEffect({
  id: 'summon.manticore-tail-spike-volley',
  title: 'Manticore Tail Spike Volley',
  category: 'summon',
  use: 'A manticore coils its segmented scorpion tail into a humming, wire-hot spiral charge, then snaps open to flick a volley of glowing spikes on stop.',
  find: {
    en: ['manticore tail', 'scorpion tail', 'tail coil', 'spike volley', 'stinger charge', 'tail windup', 'venom coil', 'barb volley'],
    zh: ['蝎尾狮甩尾', '蝎尾蓄力', '毒刺齐射', '卷尾蓄能', '尾刺喷发'],
  },
  events: ['charge.gather', 'buff.attack'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.1,
  // At max coilSize (2.1) and volleyReach (2.4), the stop spike volley reaches ~4.0 units from centre.
  extentMax: 4.2,
  elemental: true,
  source: 'manticore-tail-spike-volley/manticore-tail-coil-hum',
  params: {
    coilTightness: {
      default: 0.55, min: 0.1, max: 1,
      about: 'How tightly the scorpion tail coils back over the shoulder: 0.1 is a loose arch, 1 a tight inward spiral.',
    },
    chargeGlow: {
      default: 1, min: 0.35, max: 2,
      about: 'Intensity and size of the incandescent charge sweeping along the tail segments into the wire-hot stinger tip.',
    },
    humDepth: {
      default: 1, min: 0.3, max: 2,
      about: 'Depth, band weight and acoustic vibration of the resonant hum rings pulsing inside the coil.',
    },
    coilSize: {
      default: 1.3, min: 0.7, max: 2.1,
      about: 'Radius of the coiled scorpion tail in units; 1.3 frames a creature body.',
    },
    segments: {
      default: 6, min: 4, max: 7,
      about: 'Number of armoured chitin segments along the coiled tail; rounded to a whole number.',
    },
    motes: {
      default: 14, min: 0, max: 36,
      about: 'Heated energy embers lifting buoyantly off the coiled tail per second; 0 for none.',
    },
    spikes: {
      default: 12, min: 0, max: 30,
      about: 'Barbed spikes flicked in the release fan volley and bristling sparks at the stinger; 0 for none.',
    },
    volleyReach: {
      default: 1.4, min: 0.7, max: 2.4,
      about: 'Launch speed and flight reach of the glowing spikes when the coiled tail snaps open.',
    },
  },
  variants: {
    crimson: {
      about: 'Overheated ember coil: a tight seven-segment scarlet spiral blazing like red-hot wire with a dense spike volley.',
      colors: ['#ff4d2e', '#6e1414', '#ffe066'],
      params: { coilTightness: 0.9, chargeGlow: 1.8, humDepth: 1.5, segments: 7, spikes: 26, volleyReach: 1.9 },
      shake: 1.5,
    },
    venom: {
      about: 'Venomous acid coil: toxic emerald carapace plates humming deeply with rising acid embers and a sharp barb burst.',
      colors: ['#7dff3a', '#165a28', '#d9ff80'],
      params: { coilTightness: 0.75, humDepth: 1.7, motes: 28, spikes: 18, volleyReach: 1.6 },
      speed: 0.85, pitch: 0.8,
    },
    frost: {
      about: 'Mountain manticore rime coil: pale icy armour plates with a tight crystalline stinger flare and fast needle volley.',
      colors: ['#7fe7ff', '#28527a', '#e8fbff'],
      params: { coilTightness: 0.85, chargeGlow: 1.45, segments: 7, motes: 20, spikes: 22, volleyReach: 2.0 },
      speed: 1.2,
    },
    loose: {
      about: 'A wide, poised four-segment tail arch swaying calmly with a quiet hum and a light spike flick.',
      params: { coilTightness: 0.15, coilSize: 1.55, segments: 4, humDepth: 0.45, chargeGlow: 0.7, motes: 6, spikes: 8 },
      speed: 0.75, volume: 0.65,
    },
    bareCoil: {
      about: 'Only the coiled charging scorpion tail and its wire-hot stinger tip, with no hum rings or embers.',
      params: { coilTightness: 0.7, chargeGlow: 1.4, motes: 0, spikes: 14 },
      parts: { humField: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
