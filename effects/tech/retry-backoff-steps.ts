import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { heliographKnock, stairTread, timerPip } from '../../shapes/tech-retry-backoff-steps.ts';

type Params = 'knockSize' | 'rungGap' | 'steps' | 'dimRate' | 'ringReach' | 'stairWidth' | 'pips' | 'dust';

// 1.5 s total: 18 frames at 12 fps (pixel), ~22.5 at 15 fps (toon), room for the firm knock and full widening cascade.
const DURATION = 1.5;
const DOWN = -Math.PI / 2;
// Margin so ring glow never clips against its quad border.
const RING_ROOM = 1.16;

/** Both standard and reduced-motion versions share one builder; `calm` holds motion steady and softens shockwaves. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = Math.round(fx.p.steps);
  const gap = fx.p.rungGap;
  const dimRate = fx.p.dimRate;
  const k = Math.sqrt(fx.intensity);
  const knockR = fx.p.knockSize * k;
  const ringR = fx.p.ringReach * k;
  const treadW = fx.p.stairWidth * (0.85 + 0.15 * k);
  const pipCount = Math.round(fx.p.pips);
  const dustCount = fx.p.dust;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Stairwell geometry: bold descending diagonal staircase from top-left landing (step 0) to bottom-right (step n-1).
  const dy = gap * 0.82;
  const dx = gap * 0.62;
  const mid = (n - 1) * 0.5;
  const stepPos = (i: number): readonly [number, number] => [(i - mid) * dx, (mid - i) * dy];

  // Exponential backoff start times: wider rungGap stretches the backoff ratio between consecutive retries.
  const gapNorm = (gap - 0.28) / (0.72 - 0.28);
  const ratio = 1.25 + 0.72 * gapNorm;
  const stepAt: number[] = [0];
  if (n > 1) {
    let sumW = 0;
    for (let i = 0; i < n - 1; i += 1) sumW += ratio ** i;
    const cascadeSpan = 0.68;
    let acc = 0;
    for (let i = 1; i < n; i += 1) {
      acc += ratio ** (i - 1);
      stepAt.push((acc / sumW) * cascadeSpan);
    }
  }

  const top = stepPos(0);
  const bottom = stepPos(n - 1);

  // ---- 1. Backoff stairwell treads (`steps`): each rung lights at its widening interval and stays visible as the
  //         staircase builds, dimming in brightness and active width down the landings before receding into the stone.
  const baseTreadH = Math.max(0.32, Math.min(0.46, dy * 0.82));
  for (let i = 0; i < n; i += 1) {
    const pos = stepPos(i);
    const start = stepAt[i] ?? 0;
    const frac = n <= 1 ? 0 : i / (n - 1);
    const strength = dimRate ** i;
    // Top treads recede first after the lower landings have lit, so the whole staircase reads cleanly through mid-play.
    const endAt = 1.02 + frac * 0.34;
    const dur = Math.max(0.36, endAt - start);

    // Lower rungs keep narrower width and thinner height proportional to dimRate, so dimming reads in flat themes too.
    const widthScale = 0.44 + 0.56 * strength;
    const heightScale = 0.62 + 0.38 * strength;
    const halfW = treadW * 0.5 * widthScale;
    const halfH = baseTreadH * 0.5 * heightScale;

    const fillXCurve = flat
      ? (calm
        ? keys([0, 0.88], [0.82, 0.88], [1, 0])
        : keys([0, 0.65], [0.08, 0.9], [0.78, 0.84], [1, 0]))
      : (calm
        ? keys([0, 0.88], [0.8, 0.84], [1, 0.3])
        : keys([0, 0.68], [0.08, 0.9], [0.78, 0.84], [1, 0.35]));
    const fillYCurve = flat
      ? keys([0, 0.62], [0.82, 0.6], [1, 0])
      : keys([0, 0.64], [0.82, 0.6], [1, 0.24]);
    const pulseCurve = calm ? keys([0, 0.65], [0.5, 0.3], [1, 0]) : keys([0, 1], [0.22, 0.35], [1, 0]);
    const peakAlpha = 0.52 + 0.48 * strength;
    const alphaCurve = flat ? 1 : keys([0, peakAlpha * 0.75], [0.08, peakAlpha], [0.72, peakAlpha * 0.78], [1, 0]);

    fx.shape(stairTread, {
      name: 'steps',
      at: start,
      dur,
      pos,
      size: [halfW / 0.88, halfH / 0.62],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: alphaCurve,
      glow: 0.75 * strength,
      p: {
        fillX: fillXCurve,
        fillY: fillYCurve,
        lip: 0.44,
        slant: 0.18,
        pulse: pulseCurve,
        bloom: 0.9 * strength,
      },
    });
  }

  // Stairwell light follows the cascade and dims down the landings.
  fx.light({
    name: 'steps',
    at: 0.04,
    dur: 1.25,
    pos: [(top[0] + bottom[0]) * 0.5, (top[1] + bottom[1]) * 0.5],
    color: 'secondary',
    intensity: keys([0, 0.95], [0.45, 0.7 * dimRate], [0.85, 0.3 * dimRate], [1, 0]),
    radius: (treadW + n * dy) * 1.6,
  });

  // ---- 2. First knock on the top landing (`knock`): crisp, round, firm rap right from frame 1, fading into the stone.
  const knockDur = calm ? 0.44 : 0.4;
  if (soft) {
    fx.shape(glow, {
      name: 'knock',
      dur: 0.32,
      pos: top,
      size: knockR * 1.32,
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: keys([0, 0.48], [0.16, 0.7], [0.58, 0.3], [1, 0]),
      p: { radius: 1, power: 2.2 },
    });
  }
  const knockSizeCurve = calm
    ? (flat ? keys([0, 0.94], [0.72, 0.94], [1, 0]) : keys([0, 0.94], [0.72, 0.94], [1, 0.72]))
    : (flat
      ? keys([0, 0.84], [0.12, 1.06], [0.28, 0.96], [0.7, 0.88], [1, 0])
      : keys([0, 0.84], [0.12, 1.06], [0.3, 0.96], [1, 0.62]));
  fx.shape(heliographKnock, {
    name: 'knock',
    dur: knockDur,
    pos: top,
    size: (u) => (knockR / 0.72) * knockSizeCurve(u),
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.85], [0.1, 1], [0.52, 0.88], [1, 0]),
    glow: 0.95,
    p: {
      radius: 0.72,
      collar: 0.14 * Math.sqrt(chunk),
      coreFrac: flat ? 0.4 : 0.44,
      bloom: 1,
    },
  });
  fx.light({
    name: 'knock',
    dur: 0.38,
    pos: top,
    color: 'primary',
    intensity: keys([0, 1.9], [0.2, 1.4], [1, 0]),
    radius: knockR * 3.8,
  });

  // ---- 3. Knock shock ring and dimming landing echo rings (`ring`): accent waves radiating from each rap.
  const mainRingDur = calm ? 0.36 : 0.38;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring',
      at: 0.01,
      dur: mainRingDur,
      pos: top,
      size: ringR,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: calm ? ramp(0.6, 0.68, ease.out) : ramp(0.28, 0.92, ease.outCubic),
        width: ramp(0.145 * Math.sqrt(chunk), 0),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'ring',
      at: 0.01,
      dur: mainRingDur,
      pos: top,
      size: ringR * RING_ROOM,
      color: 'accent',
      color2: 'core',
      alpha: keys([0, 0.55], [0.14, 0.96], [1, 0]),
      glow: 0.9,
      p: {
        radius: (u) => (calm ? 0.6 + 0.08 * ease.out(u) : 0.28 + 0.64 * ease.outCubic(u)) / RING_ROOM,
        width: ramp(0.145 / RING_ROOM, 0.03 / RING_ROOM, ease.out),
        bloom: 0.9,
      },
    });
  }

  // Progressively smaller, dimmer echo rings centered on each lower landing as it pulses.
  for (let i = 1; i < n; i += 1) {
    const pos = stepPos(i);
    const start = stepAt[i] ?? 0;
    const strength = dimRate ** i;
    const echoR = ringR * (0.44 + 0.44 * strength);
    const echoDur = Math.min(DURATION - start - 0.14, 0.34);
    if (flat) {
      fx.shape(solidRing, {
        name: 'ring',
        at: start,
        dur: echoDur,
        pos,
        size: echoR,
        color: 'accent',
        color2: 'core',
        glow: 0,
        p: {
          radius: calm ? ramp(0.56, 0.64, ease.out) : ramp(0.22, 0.88, ease.outCubic),
          width: ramp(0.14 * Math.sqrt(chunk) * (0.62 + 0.38 * strength), 0),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'ring',
        at: start,
        dur: echoDur,
        pos,
        size: echoR * RING_ROOM,
        color: 'accent',
        color2: 'core',
        alpha: keys([0, 0.2], [0.14, 0.48 + 0.5 * strength], [1, 0]),
        glow: 0.85 * strength,
        p: {
          radius: (u) => (calm ? 0.56 + 0.08 * ease.out(u) : 0.22 + 0.66 * ease.outCubic(u)) / RING_ROOM,
          width: ramp((0.14 * (0.65 + 0.35 * strength)) / RING_ROOM, 0.026 / RING_ROOM, ease.out),
          bloom: 0.82 * strength,
        },
      });
    }
  }

  // ---- 4. Timer counter pips (`pips`): bold chamfered dots aligned along the outer stair rail ticking down the wait.
  if (pipCount >= 1) {
    const railOffsetX = -treadW * 0.54 - 0.3;
    const pipRadius = Math.max(0.11, Math.min(0.16, 0.135 * Math.sqrt(chunk))) * (0.86 + 0.14 * k);
    const stepHyp = Math.hypot(dx, dy);
    const ux = dx / stepHyp;
    const uy = -dy / stepHyp;
    const railSpan = Math.max((n - 1) * stepHyp, (pipCount - 1) * Math.max(0.24, pipRadius * 2.15));
    for (let j = 0; j < pipCount; j += 1) {
      const frac = pipCount === 1 ? 0.5 : j / (pipCount - 1);
      const offset = (frac - 0.5) * railSpan;
      const px = railOffsetX + offset * ux;
      const py = -0.04 + offset * uy;
      // Widening backoff tick-off: upper pips extinguish earlier, lowest pip holds last as a fading ember.
      const endTime = 0.36 + (frac ** 1.4) * 0.98;
      const litStrength = 1 - 0.5 * frac;
      const pipSize = flat
        ? keys([0, 0.72], [0.08, 1], [0.8, 0.95], [1, 0])
        : keys([0, 0.72], [0.08, 1], [0.82, 0.95], [1, 0.22]);
      fx.shape(timerPip, {
        name: 'pips',
        at: 0.01 + frac * 0.05,
        dur: Math.max(0.24, endTime - (0.01 + frac * 0.05)),
        pos: [px, py],
        size: (u) => (pipRadius / 0.74) * pipSize(u),
        color: 'accent',
        color2: 'secondary',
        color3: 'core',
        alpha: flat ? 1 : keys([0, 0.35], [0.08, 0.5 + 0.5 * litStrength], [0.82, 0.42 + 0.48 * litStrength], [1, 0]),
        glow: 0.88 * litStrength,
        p: {
          radius: 0.74,
          inner: 0.54,
          lit: litStrength,
          bloom: 0.9,
        },
      });
    }
  }

  // ---- 5. Knock sparks and limestone dust (`dust`): real gravity & wind so falling particles respond to world forces.
  if (dustCount >= 1) {
    const sparkCount = Math.max(2, Math.round(dustCount * 0.55 * fx.intensity));
    const moteCount = Math.max(2, Math.round(dustCount * 0.45 * fx.intensity));
    const sparkSpeed = calm ? 1.2 : 3.2;
    const moteSpeed = calm ? 0.4 : 0.95;
    const pixSize = keys([0, 0.6], [0.15, 1], [0.75, 0.85], [1, 0]);

    // Crisp sparks knocked off the top landing on impact, arcing outward and falling under gravity.
    fx.sprites({
      name: 'dust',
      at: 0.01,
      sprite: 'spark',
      count: sparkCount,
      emit: 0.05,
      life: [0.24, 0.48],
      from: { shape: 'ring', r: knockR * 0.58, at: top },
      speed: [sparkSpeed * 0.45, sparkSpeed],
      gravity: 3.8,
      drag: 2.5,
      size: [0.06, 0.095],
      aspect: calm ? [1.4, 2.0] : [2.1, 3.6],
      sizeOver: pix ? pixSize : fall(0.35),
      alphaOver: pix ? undefined : fade(0.05, 0.35),
      color: ['core', 'primary', 'secondary'],
      glow: 0.95,
    });

    // Settling limestone-and-light dust drifting downward off the stairwell treads under gravity.
    fx.sprites({
      name: 'dust',
      at: 0.06,
      sprite: 'mote',
      count: moteCount,
      emit: 0.58,
      life: [0.34, 0.62],
      from: { shape: 'line', from: top, to: bottom },
      dir: DOWN,
      spread: 1.5,
      speed: [moteSpeed * 0.3, moteSpeed],
      gravity: 2.8,
      drag: 1.4,
      size: [0.065, 0.105],
      sizeOver: pix ? pixSize : keys([0, 0.4], [0.18, 1], [0.72, 0.8], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.1, 0.4),
      wobble: calm ? undefined : { amp: 0.06, freq: 1.8 },
      color: ['accent', 'secondary'],
      glow: 0.78,
    });
  }

  // ---- 6. Tactile feel and descending retry audio ticks.
  fx.feel({ shake: 0.14, hitstop: 25, zoom: 0.02 });
  fx.sound('hit', { pitch: 1.18, volume: 0.75 });
  for (let i = 1; i < n; i += 1) {
    const start = stepAt[i] ?? 0;
    const strength = dimRate ** i;
    fx.sound('pop', { at: start, pitch: Math.max(0.55, 1.05 - i * 0.11), volume: 0.42 * strength });
  }
}

export default defineEffect({
  id: 'tech.retry-backoff-steps',
  title: 'Retry Backoff Steps',
  category: 'tech',
  kind: 'lamprow',
  objects: ['steps'],
  use: 'A system or connection retries with widening waits: a firm round knock of light flares on the top landing of a stairwell, then steps down dimming rungs with timer pips.',
  source: 'retry-backoff-steps/heliograph-stairwell-first-knock',
  find: {
    en: ['retry', 'backoff', 'reconnect', 'stairwell', 'knock', 'steps', 'timer pips', 'loading retry', 'signal retry', 'heliograph'],
    zh: ['重试退避', '断线重连', '阶梯脉冲', '倒计时点', '信号重连', '重连提示'],
  },
  events: ['ui.error', 'ui.select'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  // At max steps=6, rungGap=0.72, ringReach=2.15, top landing sits at (-1.12, +1.48) and its ring reaches ~3.97 units.
  extentMax: 4.2,
  elemental: true,
  params: {
    knockSize: { default: 0.8, min: 0.45, max: 1.2, about: 'Radius of the round first knock flare on the top landing, in units.' },
    rungGap: { default: 0.5, min: 0.28, max: 0.72, about: 'Spacing between descending stairwell treads and how widely each retry pause stretches.' },
    steps: { default: 4, min: 2, max: 6, about: 'Number of stairwell rungs that light down the backoff sequence; rounded to a whole number.' },
    dimRate: { default: 0.7, min: 0.4, max: 0.9, about: 'Brightness and active width kept by each lower rung from the one above: 0.4 dims sharply, 0.9 stays bold.' },
    ringReach: { default: 1.45, min: 0.8, max: 2.15, about: 'Outer reach of the circular knock shock ring in units.' },
    stairWidth: { default: 1.45, min: 0.85, max: 2.05, about: 'Horizontal width of the top stairwell tread in units.' },
    pips: { default: 5, min: 0, max: 8, about: 'Timer counter dots ticking along the stair rail beside the rungs; 0 for none. Rounded to a whole number.' },
    dust: { default: 16, min: 0, max: 36, about: 'Knock sparks and settling stone dust motes shed from the stairwell; 0 for none.' },
  },
  variants: {
    urgent: {
      about: 'A fast, urgent reconnect attempt: crimson-amber steps pulsing quickly with wide shock rings and heavy dust.',
      colors: ['#ff4d3d', '#8c1d18', '#ffd166'],
      speed: 1.45,
      params: { steps: 5, rungGap: 0.34, dimRate: 0.82, ringReach: 1.9, dust: 28 },
    },
    faint: {
      about: 'A quiet, fading retry: a small knock on three shallow steps that dim sharply, with no dust.',
      colors: ['#7ec8e3', '#274472', '#d4f1f4'],
      speed: 0.85,
      params: { knockSize: 0.5, steps: 3, rungGap: 0.36, dimRate: 0.45, ringReach: 0.9, pips: 3, dust: 0 },
    },
    longWait: {
      about: 'A stretched exponential backoff: six widely spaced emerald-teal rungs ticking down a full rail of eight timer pips.',
      colors: ['#2ce6a8', '#0d5c57', '#c2ff73'],
      speed: 0.75,
      params: { steps: 6, rungGap: 0.66, stairWidth: 1.7, pips: 8, dimRate: 0.72 },
    },
    knockOnly: {
      about: 'A heavy heliograph door rap alone: a broad gold-white landing knock and wide ring with timer pips switched off.',
      colors: ['#ffe066', '#9e5a16', '#ffffff'],
      params: { knockSize: 1.12, ringReach: 2.0, steps: 2, dust: 22 },
      parts: { pips: { off: true } },
    },
    gaugeTrace: {
      about: 'A segmented gauge ticks down beside a fading trace of blue bars.',
      colors: ['#419bff', '#174382', '#72ffe1'],
      speed: 0.8,
      glow: 0.55,
      params: { steps: 6, rungGap: 0.47, stairWidth: 1.12, dimRate: 0.9, pips: 6, dust: 0 },
      parts: { knock: { off: true }, ring: { off: true }, pips: { size: 1.22 } },
    },
    compact: {
      about: 'A tight UI-scale backoff indicator: narrow treads, a crisp miniature knock and quick, low-scatter sparks.',
      scale: 0.7,
      params: { knockSize: 0.58, stairWidth: 0.95, rungGap: 0.34, ringReach: 1.0, pips: 4, dust: 8 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
