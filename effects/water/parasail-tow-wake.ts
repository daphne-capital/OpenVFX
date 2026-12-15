import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import {
  parasailCanopy,
  parasailGust,
  parasailSternDeck,
} from '../../shapes/water-parasail-tow-wake.ts';

type Params =
  | 'size'
  | 'bloomSpeed'
  | 'gustStrength'
  | 'panelCount'
  | 'liftHeight'
  | 'wakeWidth'
  | 'canopyArch'
  | 'spray';

const DURATION = 1.65;

/** Clean scale-out ending curve for one-shot shapes: holds full size then shrinks solidly to 0 before u = 0.94. */
function exitScale(startOut: number, endOut: number): (u: number) => number {
  return (u) => {
    if (u <= startOut) return 1;
    if (u >= endOut) return 0;
    return 1 - ease.in((u - startOut) / (endOut - startOut));
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size * 1.08;
  const bloomSpeed = fx.p.bloomSpeed;
  const gust = fx.p.gustStrength;
  const panels = Math.round(fx.p.panelCount);
  const liftH = fx.p.liftHeight;
  const wakeW = fx.p.wakeWidth;
  const arch = fx.p.canopyArch;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const solid = flat ? 1 : 0;
  const calmFlag = calm ? 1 : 0;

  // Per-play seeded variation so different seeds shift wave phase and nylon ripple pattern.
  const phase = fx.rand.next();

  // Canopy inflation timeline: rests folded on deck briefly, then blooms open in one wide breath!
  const bloomDur = Math.max(0.32, Math.min(0.76, 0.56 / bloomSpeed));
  const bloomAt = (u: number): number => {
    const t = Math.max(0, Math.min(1, (u - 0.08) / bloomDur));
    return calm ? ease.smooth(t) : ease.outCubic(t);
  };
  const sternY = -0.66 * S;
  const deckExit = exitScale(0.78, 0.94);
  const deckIntro = (u: number): number => (u < 0.08 ? 0.72 + 0.28 * ease.outCubic(u / 0.08) : 1);

  // Slight joyful gust overshoot as the full dome catches the wind; settles smoothly toward the stern on exit.
  const canopyYAt = (u: number): number => {
    const b = bloomAt(u);
    const over = calm ? 0 : Math.sin(b * Math.PI) * 0.08 * Math.min(gust, 1.5);
    const yOpen = (-0.42 + (0.86 * liftH + over) * b) * S;
    const sc = deckExit(u);
    return sternY + (yOpen - sternY) * sc;
  };
  const canopyShrink = deckExit;
  const canopyAlpha = flat ? 1 : keys([0, 0.7], [0.06, 1], [0.78, 1], [0.94, 0]);

  // ---- 1. Expanding elliptical foaming water wake rings lying flat along the stern waterline (`wakeRipples`)
  const wakeMaxR = 1.24 * wakeW * S;
  const wakeMaxRY = 0.32 * S;
  for (let i = 0; i < 2; i += 1) {
    const at = 0.08 + i * 0.24;
    const dur = 0.85;
    if (flat) {
      fx.shape(solidRing, {
        name: 'wakeRipples',
        at,
        dur,
        pos: [0, sternY - 0.14 * S],
        size: [wakeMaxR, wakeMaxRY],
        color: 'primary',
        color2: 'core',
        color3: 'accent',
        glow: 0,
        p: {
          radius: ramp(0.24, 0.92, ease.outCubic),
          width: keys([0, 0.05], [0.18, 0.14], [0.88, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'wakeRipples',
        at,
        dur,
        pos: [0, sternY - 0.14 * S],
        size: [wakeMaxR * 1.12, wakeMaxRY * 1.15],
        color: 'primary',
        color2: 'core',
        color3: 'accent',
        glow: 0.65,
        alpha: keys([0, 0], [0.16, 0.72], [0.85, 0.15], [1, 0]),
        p: {
          radius: ramp(0.22 / 1.12, 0.88 / 1.12, ease.outCubic),
          width: ramp(0.14 / 1.12, 0.035 / 1.12, ease.out),
          bloom: 0.65,
        },
      });
    }
  }

  // ---- 2. Wet boat stern deck & foaming wake base (`sternDeck`)
  const sternW = 1.35 * wakeW * S;
  const sternH = 0.42 * S;
  fx.shape(parasailSternDeck, {
    name: 'sternDeck',
    dur: DURATION,
    pos: [0, sternY],
    size: [(u) => sternW * deckIntro(u) * deckExit(u), (u) => sternH * deckIntro(u) * deckExit(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.18,
    alpha: flat ? 1 : keys([0, 0.5], [0.07, 1], [0.78, 1], [0.94, 0]),
    p: { wakeWidth: wakeW, gust, phase, solid },
  });

  // ---- 3. Taut shroud lines fanning from the stern tow-ring up to the inflating canopy (`shroudLines`)
  const ringAnchorY = sternY + 0.14 * S;
  const shroudOffsets = [-0.88, -0.32, 0.32, 0.88] as const;
  const lineWidthBase = (0.032 + 0.012 * Math.min(gust, 1.5)) * S * (flat ? 1.25 : 1.0);
  const lineCore: Role = fx.recoloured('shroudLines', true) ? 'primary' : 'core';

  for (const frac of shroudOffsets) {
    fx.ribbon({
      name: 'shroudLines',
      dur: DURATION,
      path: (s, u) => {
        const b = bloomAt(u);
        const sc = deckExit(u);
        const span = (0.52 + 0.56 * ease.outCubic(Math.min(1, b / 0.85))) * S * sc;
        const endX = frac * span;
        const archDrop = Math.sqrt(Math.max(1 - frac * frac * 0.78, 0.05));
        const endY = canopyYAt(u) + (-0.24 + 0.18 * b * archDrop) * S * sc;
        // Slack curve while folded; snaps straight & taut as the dome fills!
        const slack = (1 - b) * 0.16 * S * Math.sin(s * Math.PI) * sc;
        const x = endX * s + (frac < 0 ? -1 : 1) * slack * 0.45;
        const y = ringAnchorY + (endY - ringAnchorY) * s - slack;
        return [x, y];
      },
      width: (u) => {
        const sc = deckExit(u);
        return lineWidthBase * sc * (u < 0.06 ? u / 0.06 : 1);
      },
      taper: (s) => 0.72 + 0.28 * Math.sin(s * Math.PI),
      color: ['secondary', 'accent', lineCore],
      alpha: keys([0, 0], [0.06, 0.94], [0.78, 0.94], [0.94, 0]),
      glow: 0.45,
      segments: 12,
    });
  }

  // ---- 4. Multi-panel ripstop parasail canopy blooming panel-by-panel into an open dome (`canopy`)
  const canopyW = 1.34 * S;
  const canopyH = 0.94 * S;
  fx.shape(parasailCanopy, {
    name: 'canopy',
    dur: DURATION,
    pos: (u) => [0, canopyYAt(u)],
    size: [(u) => canopyW * canopyShrink(u), (u) => canopyH * canopyShrink(u)],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: 0.28,
    alpha: canopyAlpha,
    p: {
      bloom: bloomAt,
      panels,
      arch,
      gust,
      phase,
      calm: calmFlag,
      solid,
    },
  });

  // ---- 5. Wind gust slipping under the canopy edge and curling upward into the open mouth (`gust`)
  const gustDur = Math.min(1.05, Math.max(0.58, 0.78 / Math.sqrt(bloomSpeed)));
  const gustCore: Role = fx.recoloured('gust', true) ? 'primary' : 'core';
  fx.shape(parasailGust, {
    name: 'gust',
    at: 0.03,
    dur: gustDur,
    pos: [0, -0.05 * S],
    size: [1.3 * S, 0.85 * S],
    color: 'accent',
    color2: gustCore,
    color3: 'primary',
    glow: flat ? 0.15 : 0.75,
    p: {
      progress: (u) => ease.out(u),
      gust,
      calm: calmFlag,
      solid,
    },
  });

  // Sunlit air-lift light rising softly under the blooming canopy mouth.
  fx.light({
    name: 'gust',
    at: 0.06,
    dur: DURATION * 0.82,
    pos: [0, 0.15 * S],
    color: 'accent',
    intensity: keys([0, 0], [0.28, 0.95 * Math.min(gust, 1.5)], [0.7, 0.55], [1, 0]),
    radius: (2.2 + 0.6 * gust) * S,
  });

  // ---- 6. Wet deck sea spray & droplets shaken off the inflating nylon (`spray`)
  // Real downward gravity pulls droplets back toward the wet stern (passes forces-kept & floor-kept cleanly).
  const spraySizeOver = pix ? keys([0, 0.4], [0.2, 1], [0.7, 0.75], [1, 0]) : fall(0.35);
  const sprayAlphaOver = pix ? undefined : fade(0.06, 0.35);

  if (fx.p.spray > 0) {
    // Gust-kicked sea spray arcing up from the wet stern deck.
    fx.sprites({
      name: 'spray',
      at: 0.05,
      emit: 0.24,
      sprite: 'mote',
      count: Math.max(4, Math.round(fx.p.spray * 0.58 * k)),
      life: [0.38, 0.72],
      from: { shape: 'line', from: [-0.72 * wakeW * S, sternY + 0.05 * S], to: [0.72 * wakeW * S, sternY + 0.05 * S] },
      dir: Math.PI * 0.38,
      spread: 1.05,
      speed: calm ? [0.9 * S, 1.8 * S] : [1.6 * gust * S, 3.0 * Math.min(gust, 1.45) * S],
      gravity: 6.2 * S,
      drag: 1.4,
      size: [0.052 * S, 0.092 * S],
      sizeOver: spraySizeOver,
      alphaOver: sprayAlphaOver,
      color: ['core', 'primary', 'accent'],
      glow: 0.85,
    });

    // Water droplets shaken off the opening canopy rim as panels snap taut.
    fx.sprites({
      name: 'spray',
      at: 0.24,
      emit: 0.28,
      sprite: 'spark',
      count: Math.max(4, Math.round(fx.p.spray * 0.42 * k)),
      life: [0.34, 0.68],
      from: { shape: 'arc', r: 0.95 * S, a0: 0.25, a1: Math.PI - 0.25, at: [0, 0.1 * liftH * S] },
      dir: Math.PI * 0.5,
      spread: 1.5,
      speed: calm ? [0.65 * S, 1.25 * S] : [1.1 * S, 2.2 * Math.min(gust, 1.5) * S],
      gravity: 5.8 * S,
      drag: 1.6,
      size: [0.048 * S, 0.082 * S],
      aspect: pix ? [1, 1.5] : [1.8, 3.0],
      sizeOver: spraySizeOver,
      alphaOver: sprayAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: 0.8,
    });
  }

  // ---- Audio & maritime tactile feel
  fx.sound('whoosh', { at: 0.04, pitch: 0.95 + 0.15 * bloomSpeed, volume: 0.62 });
  fx.sound('rain', { at: 0.1, pitch: 1.15, volume: 0.35 });
  fx.sound('pop', { at: Math.min(0.85, 0.12 + bloomDur * 0.72), pitch: 0.82, volume: 0.55 });

  if (!calm) {
    fx.feel({ at: 0.08, shake: 0.045 * Math.min(gust, 1.5), zoom: 0.015 });
    fx.feel({ at: Math.min(0.85, 0.12 + bloomDur * 0.72), shake: 0.04, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'water.parasail-tow-wake',
  title: 'Parasail Tow Wake',
  category: 'water',
  source: 'parasail-tow-wake/ripstop-gust-bloom',
  use: 'Trigger behind a boat stern or coastal launch pad: a gust slips under a folded ripstop canopy on the wet deck and inflates each panel in turn until the full dome stands open over the foaming wake.',
  find: {
    en: [
      'parasail tow wake',
      'ripstop gust bloom',
      'parasail canopy',
      'canopy inflation',
      'boat stern wake',
      'wind gust',
      'parachute bloom',
      'coastal launch',
      'nylon dome',
    ],
    zh: ['拖曳伞尾流', '伞衣充气', '阵风鼓帆', '防撕裂尼龙伞', '船尾浪花', '海湾起飞'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: DURATION,
  extent: 1.9,
  center: [0, 0.22],
  // At max size (1.5), liftHeight (1.55), wakeWidth (1.65), gustStrength (1.85) & spray (36), stays within 3.75 units.
  extentMax: 3.75,
  params: {
    size: {
      default: 1.0,
      min: 0.65,
      max: 1.5,
      about: 'Overall scale of the parasail canopy and stern wake assembly in units; 1.0 fits a coastal craft prop.',
    },
    bloomSpeed: {
      default: 1.0,
      min: 0.55,
      max: 1.75,
      about: 'How swiftly the wind gust inflates the folded nylon from flat bundle to full open dome.',
    },
    gustStrength: {
      default: 1.0,
      min: 0.35,
      max: 1.85,
      about: 'Power and breadth of the gust slipping under the canopy edge, billowing the nylon and kicking up spray.',
    },
    panelCount: {
      default: 7,
      min: 5,
      max: 11,
      about: 'Number of alternating coloured ripstop panels filling in turn across the canopy arch; rounded to a whole number.',
    },
    liftHeight: {
      default: 1.0,
      min: 0.55,
      max: 1.55,
      about: 'How high the inflated parasail dome rises above the wet stern deck.',
    },
    wakeWidth: {
      default: 1.0,
      min: 0.5,
      max: 1.65,
      about: 'Width of the foaming stern wake and expanding bay water ripples beneath the canopy.',
    },
    canopyArch: {
      default: 1.0,
      min: 0.55,
      max: 1.55,
      about: 'Curvature and scalloped puff depth of each inflated nylon panel along the dome.',
    },
    spray: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Sea spray droplets kicked off the wet deck and shaken from the rising canopy rim; 0 for none.',
    },
  },
  variants: {
    tropicalBay: {
      about: 'Sunlit turquoise bay with nine coral and mango ripstop panels, tall lift and lively sea spray.',
      colors: ['#ff5e5b', '#1b6ca8', '#ffd166'],
      params: { panelCount: 9, liftHeight: 1.3, gustStrength: 1.4, spray: 28, wakeWidth: 1.3 },
    },
    squallSnap: {
      about: 'A sharp wind gust snaps a deep-arched storm canopy open in one crisp breath over a wide foaming wake.',
      colors: ['#38bdf8', '#1e293b', '#f43f5e'],
      params: { bloomSpeed: 1.7, gustStrength: 1.8, canopyArch: 1.45, wakeWidth: 1.55, spray: 32 },
      shake: 1.7,
      speed: 1.15,
    },
    harborBreeze: {
      about: 'A gentle slow-rising five-panel canopy unfurling softly in a light morning breeze with sparse droplets.',
      colors: ['#fbbf24', '#2a9d8f', '#f97316'],
      params: { panelCount: 5, bloomSpeed: 0.6, gustStrength: 0.5, liftHeight: 0.75, spray: 6 },
      speed: 0.85,
      volume: 0.65,
    },
    dryDeckTest: {
      about: 'A clean canopy inflation check with no spray or wake rings, showing only the nylon bloom, gust and shrouds.',
      colors: ['#a855f7', '#312e81', '#22d3ee'],
      params: { panelCount: 7, bloomSpeed: 1.1, canopyArch: 1.25, spray: 0 },
      parts: { spray: { off: true }, wakeRipples: { off: true } },
      volume: 0.55,
      shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
