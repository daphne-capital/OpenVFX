import { defineEffect, ease, fade, keys, lerp, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { capstanHead, pawlPulseRing } from '../../shapes/ambient-shanty-rope-pull-rhythm.ts';

type Params =
  | 'pawlCount'
  | 'clackPitch'
  | 'barSweep'
  | 'capstanSize'
  | 'ropeLength'
  | 'turnBeats'
  | 'sparkRate'
  | 'dustRate';

// 2 seconds: whole number of frames at both 15 fps (toon: 30) and 12 fps (pixel: 24), so the shanty loop never stutters.
const PERIOD = 2;
const GROW = 0.25;
const RELEASE = 0.55;

/** Clean shrink-shut curve over the release (0 at stop, 1 at end), snapping to 0 before thin hairline scraps form. */
function closeShut(e: number): number {
  if (e < 0.12) return 1 + 0.05 * ease.out(e / 0.12);
  if (e >= 0.74) return 0;
  const v = 1.05 * (1 - ease.in((e - 0.12) / 0.62));
  return v < 0.16 ? 0 : v;
}

/** Shared builder for full and reduced-motion versions so they stay in sync. */
function make(fx: Fx<Params>, calm: boolean): void {
  const pawls = Math.round(fx.p.pawlCount);
  const pitch = fx.p.clackPitch;
  const sweep = fx.p.barSweep;
  const capR = fx.p.capstanSize;
  const ropeLen = fx.p.ropeLength;
  const beats = calm ? 1 : Math.round(fx.p.turnBeats);
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';

  // Single-colour part overrides use primary in place of core so single-part recolours keep their exact hue.
  const hot = (part: string): Role => (fx.recoloured(part, true) ? 'primary' : 'core');

  // Position the wooden capstan drum left of centre so the four sweeping bars and taut pulsing hemp haul rope compose cleanly.
  const capPos: readonly [number, number] = [-0.52, 0.04];
  const ropeStartX = capPos[0] + capR * 0.24;
  const ropeStartY = capPos[1] - capR * 0.26;

  const introAlpha = flat ? 1 : keys([0, 0.55], [0.2, 1], [1, 1]);
  const closeAlpha = flat ? 1 : keys([0, 1], [0.52, 1], [0.74, 0], [1, 0]);
  const closeRibbonSize = keys([0, 1], [0.5, 0], [1, 0]);
  const closeRibbonAlpha = keys([0, 1], [0.4, 1], [0.52, 0], [1, 0]);
  const closeParticles = { size: keys([0, 1], [0.34, 0]) };
  const beatPulse = pulse(beats * 2);

  // ---- 1. Thin notched deck beat rings rippling outward across the planking on each brass pawl clack (drawn under the capstan!).
  const ringWidth = lerp(0.088, 0.036, (pitch - 0.65) / 0.85);
  const maxDeckRing = capR * (1.28 + 0.36 * sweep);
  for (let i = 0; i < 2; i++) {
    const offset = i * 0.5;
    fx.shape(pawlPulseRing, {
      name: 'deckRing',
      at: GROW,
      space: 'ground',
      pos: capPos,
      size: (u) => {
        const ph = (u * beats + offset) % 1;
        return capR * 0.58 + (maxDeckRing - capR * 0.58) * ease.outCubic(ph);
      },
      rot: (u) => (calm ? 0 : u * (TAU / 4) * beats * 0.5),
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: (u) => {
        const ph = (u * beats + offset) % 1;
        const a = Math.sin(ph * Math.PI);
        if (flat) return ph < 0.08 || ph > 0.88 ? 0 : 1;
        return (0.28 + 0.56 * a) * (0.75 + 0.25 * Math.min(1.2, pitch));
      },
      glow: lightBg ? 0.10 : 0.56,
      p: { pawls, width: ringWidth, pitch, bloom: soft && !lightBg ? 1 : 0 },
      close: { size: closeShut, alpha: closeAlpha },
    });
  }

  // ---- 2. Thick braided hemp haul line unspooling off the drum, lit in rhythmic shanty-pull tension waves.
  const ropeHot = hot('hempRope');
  const ropePath = (s: number, u: number, braidSign: number): readonly [number, number] => {
    const x = lerp(ropeStartX, ropeStartX + ropeLen, s);
    // Travelling haul hump + slight catenary sag that snaps taut on every shanty beat, plus opposing strand braid twist.
    const catenary = -Math.sin(s * Math.PI) * 0.055 * (1 - 0.65 * beatPulse(u));
    const pullWave = calm
      ? Math.sin(s * Math.PI) * 0.04
      : Math.sin(s * TAU * 1.25 - u * TAU * beats) * 0.095 * (0.45 + 0.55 * Math.sin(s * Math.PI));
    const braidTwist = Math.sin(s * TAU * 3.0 - u * TAU * beats) * 0.042 * braidSign;
    return [x, ropeStartY + catenary + pullWave + braidTwist];
  };

  // Smooth opening haul-in of the hemp rope during GROW so frame 0.01s already shows the line taking strain.
  fx.ribbon({
    name: 'hempRope',
    loop: false,
    dur: GROW,
    path: (s) => ropePath(s, 0, 1),
    head: (u) => 0.38 + 0.62 * ease.outCubic(u),
    tail: 0,
    width: 0.145 * Math.sqrt(capR / 1.15),
    taper: (s) => 0.78 + 0.34 * Math.sin(s * Math.PI),
    color: [ropeHot, 'accent', 'primary'],
    alpha: introAlpha,
    glow: lightBg ? 0.14 : 0.72,
    segments: 20,
  });

  const makeRopeStrand = (braidSign: number, wScale: number, colors: readonly Role[]) => {
    fx.ribbon({
      name: 'hempRope',
      at: GROW,
      path: (s, u) => ropePath(s, u, braidSign),
      head: 1,
      tail: 0,
      width: (u) => (0.155 + 0.04 * beatPulse(u)) * wScale * Math.sqrt(capR / 1.15),
      taper: (s) => 0.76 + 0.36 * Math.sin(s * Math.PI),
      color: colors,
      alpha: flat ? 1 : (u) => 0.84 + 0.14 * beatPulse(u),
      glow: lightBg ? 0.14 : 0.76,
      segments: 24,
      close: { size: closeRibbonSize, alpha: closeRibbonAlpha },
    });
  };
  makeRopeStrand(-1, 0.88, ['secondary', 'secondary', 'primary']);
  makeRopeStrand(1, 1.0, [ropeHot, 'accent', 'primary']);

  // ---- 3. Crisp iron-band clack ring flashing tightly around the brass pawl collar on every click (drawn just under the capstan bars!).
  const pawlRingHot = hot('pawlRing');
  fx.shape(pawlPulseRing, {
    name: 'pawlRing',
    at: GROW,
    space: 'ground',
    pos: capPos,
    size: (u) => capR * (0.64 + 0.15 * beatPulse(u) * (0.75 + 0.25 * pitch)),
    rot: (u) => (calm ? 0 : -u * (TAU / 4) * beats),
    color: 'accent',
    color2: 'primary',
    color3: pawlRingHot,
    alpha: flat ? 1 : (u) => 0.56 + 0.42 * beatPulse(u),
    glow: lightBg ? 0.18 : 0.96,
    p: { pawls, width: ringWidth * 0.92, pitch, bloom: soft && !lightBg ? 1 : 0 },
    close: { size: closeShut, alpha: closeAlpha },
  });

  // ---- 4. Wooden capstan head, dark iron pawl ratchet band, chunky clicking brass pawls, and four bold sweeping capstan bars (hero on top!).
  const capQuad = capR * 1.38;
  const capParams = { pawls, sweep, turns: beats, pitch, bloom: soft && !lightBg ? 1 : 0 };
  fx.shape(capstanHead, {
    name: 'capstan',
    loop: false,
    dur: GROW,
    space: 'ground',
    pos: capPos,
    size: (u) => capQuad * (0.58 + 0.42 * ease.outBack(u)),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: introAlpha,
    glow: lightBg ? 0.08 : 0.34,
    p: { ...capParams, turns: 1 },
  });
  fx.shape(capstanHead, {
    name: 'capstan',
    at: GROW,
    space: 'ground',
    pos: capPos,
    size: capQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : 0.98,
    glow: lightBg ? 0.08 : 0.34,
    p: capParams,
    close: { size: closeShut, alpha: closeAlpha },
  });

  // ---- 5. Metallic brass-clack glints popping off the iron pawl ring under real downward gravity.
  // Max life 0.5 s divides PERIOD = 2 s cleanly so the loop wraps with zero discontinuity!
  const sparkRate = fx.p.sparkRate * fx.intensity;
  const sparkSizeCurve = pix
    ? keys([0, 0.65], [0.16, 1], [0.72, 0.78], [0.94, 0], [1, 0])
    : keys([0, 0.5], [0.15, 1], [0.76, 0.85], [1, 0]);
  const partAlpha = pix ? undefined : fade(0.06, 0.32);

  if (sparkRate > 0) {
    fx.sprites({
      name: 'clackSparks',
      sprite: 'spark',
      rate: sparkRate,
      life: [0.24, 0.5],
      from: { shape: 'ring', r: capR * 0.52, at: capPos },
      spread: Math.PI,
      speed: [(1.2 + 1.1 * pitch) * (calm ? 0.55 : 1), (2.2 + 1.6 * pitch) * (calm ? 0.55 : 1)],
      gravity: 4.2,
      drag: 1.4,
      size: [0.068, 0.125],
      aspect: pix ? 1 : [1.4, 2.4],
      sizeOver: sparkSizeCurve,
      alphaOver: partAlpha,
      rot: 'velocity',
      color: [hot('clackSparks'), 'accent', 'primary'],
      glow: lightBg ? 0.18 : 1,
      close: closeParticles,
    });
  }

  // ---- 6. Pale salt and chalk puffs lifting off the sweeping bars and taut hemp rope (real buoyant gravity!).
  const dustRate = fx.p.dustRate * fx.intensity;
  if (dustRate > 0) {
    fx.sprites({
      name: 'saltDust',
      sprite: 'puff',
      rate: dustRate,
      life: [0.3, 0.5],
      from: { shape: 'box', w: ropeLen * 0.8, h: capR * 0.52, at: [capPos[0] + ropeLen * 0.42, capPos[1] - 0.08] },
      dir: Math.PI * 0.45,
      spread: 0.9,
      speed: [0.55 * (calm ? 0.5 : 1), 1.35 * (calm ? 0.5 : 1)],
      gravity: -1.1,
      drag: 1.9,
      size: [0.13, 0.24],
      sizeOver: pix
        ? keys([0, 0.55], [0.2, 1], [0.72, 0.78], [0.92, 0], [1, 0])
        : keys([0, 0.42], [0.22, 1], [0.76, 0.84], [1, 0]),
      alphaOver: flat ? undefined : fade(0.1, 0.42),
      rot: [-1, 1],
      spin: [-2.2, 2.2],
      color: ['secondary', 'primary', 'accent'],
      glow: lightBg ? 0.08 : 0.28,
      close: closeParticles,
    });

    // Final settle puff when the crew pauses the capstan on stop().
    fx.sprites({
      name: 'saltDust',
      when: 'stop',
      sprite: 'puff',
      count: Math.max(4, Math.round(fx.p.dustRate * 0.35 * k)),
      emit: 0.06,
      life: [0.16, 0.25],
      from: { shape: 'ring', r: capR * 0.56, at: capPos },
      spread: Math.PI,
      speed: [0.6, 1.5],
      gravity: -0.9,
      drag: 2.6,
      size: [0.09, 0.16],
      sizeOver: keys([0, 1], [0.65, 0.8], [0.95, 0], [1, 0]),
      alphaOver: flat ? undefined : fade(0.08, 0.35),
      color: ['secondary', 'accent'],
      glow: lightBg ? 0.08 : 0.26,
    });
  }

  // ---- 7. Rhythmic deck lantern glow pulsing in step with the clicking brass pawls, plus clack audio.
  fx.light({
    name: 'light',
    loop: false,
    dur: GROW,
    pos: capPos,
    color: 'accent',
    intensity: ramp(0.25, 0.95 * k, ease.out),
    radius: Math.max(2.4, capR * 2.8),
  });
  fx.light({
    name: 'light',
    at: GROW,
    pos: capPos,
    color: 'accent',
    intensity: (u) => (0.78 + 0.42 * beatPulse(u)) * k,
    radius: Math.max(2.4, capR * 2.8),
    close: { alpha: keys([0, 1], [0.74, 0]) },
  });

  fx.sound('pop', { loop: false, volume: 0.52, pitch });
  fx.sound('charge', { loop: true, volume: 0.26, pitch: pitch * 0.92 });
  fx.sound('whoosh', { when: 'stop', volume: 0.36, pitch: 0.85 * pitch });
}

export default defineEffect({
  id: 'ambient.shanty-rope-pull-rhythm',
  title: 'Shanty Rope Pull Rhythm',
  category: 'ambient',
  kind: 'rings',
  objects: ['capstan'],
  use: 'A wooden ship capstan turns in walking-pace rhythm: brass pawls click around its iron band sending notched light rings across the deck while a taut hemp haul line pulses in time until stopped.',
  find: {
    en: ['shanty', 'capstan', 'pawl clack', 'rope pull', 'sailor rhythm', 'deck ring', 'nautical winch', 'hemp rope'],
    zh: ['水手号子', '绞盘棘爪', '拉绳节奏', '甲板光环', '麻绳脉冲', '航海绞盘'],
  },
  events: ['ambient.dust', 'charge.gather'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: GROW,
  extent: 2.65,
  center: [0.05, 0],
  // At capstanSize 1.45, barSweep 1.45, ropeLength 2.45, clackPitch 1.5:
  // deckRing expands to radius ~2.61 around capPos (-0.52, 0.04) and clackSparks fling up to ~4.27 from center.
  extentMax: 3.6,
  elemental: true,
  source: 'shanty-rope-pull-rhythm/capstan-pawl-clack-ring',
  params: {
    pawlCount: {
      default: 8,
      min: 5,
      max: 14,
      about: 'Number of brass pawls clicking around the iron capstan band and cadence notches on each ring; rounded to a whole number.',
    },
    clackPitch: {
      default: 1,
      min: 0.65,
      max: 1.5,
      about: 'Pitch of the brass pawl clacks and sharpness, brightness and spark fling of each click ring.',
    },
    barSweep: {
      default: 1,
      min: 0.55,
      max: 1.45,
      about: 'Reach of the four sweeping wooden capstan bars and the outward spread of the deck beat rings.',
    },
    capstanSize: {
      default: 1.15,
      min: 0.65,
      max: 1.45,
      about: 'Radius in units of the wooden capstan drum head and its iron ratchet band.',
    },
    ropeLength: {
      default: 1.85,
      min: 0.9,
      max: 2.45,
      about: 'Length in units of the taut braided hemp haul line pulsing outward from the capstan.',
    },
    turnBeats: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Quarter-turn bar sweeps and pawl click beats per 2 s shanty loop; rounded to a whole number so the loop has no jump.',
    },
    sparkRate: {
      default: 22,
      min: 0,
      max: 48,
      about: 'Metallic brass-click sparks thrown off the iron pawl band per second; 0 for none.',
    },
    dustRate: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Pale salt and chalk puffs lifted off the capstan bars and hemp rope per second; 0 for none.',
    },
  },
  variants: {
    midnightWatch: {
      about: 'A quiet moonlit harbour watch: cool sea-blue and silver-cyan brass glints at a slow one-beat walk with rising salt mist.',
      colors: ['#0284c7', '#1e3a5f', '#38bdf8'],
      speed: 0.8,
      params: { turnBeats: 1, clackPitch: 0.78, barSweep: 1.25, dustRate: 24, sparkRate: 12 },
    },
    anchorHeave: {
      about: 'A heavy anchor-raising chorus: warm amber brass and deep timber tones with twelve dense pawls, rapid four-beat clacks and heavy sparks.',
      colors: ['#d97706', '#451a03', '#fbbf24'],
      speed: 1.2,
      params: { pawlCount: 12, capstanSize: 1.32, turnBeats: 4, clackPitch: 1.38, sparkRate: 44 },
    },
    stormSquall: {
      about: 'A gale-force rigging haul: deep indigo and electric teal tones with a long whipping rope, wide bars and heavy salt spray with no sparks.',
      colors: ['#4f46e5', '#1e1b4b', '#06b6d4'],
      params: { ropeLength: 2.35, barSweep: 1.38, clackPitch: 1.25, sparkRate: 0, dustRate: 30 },
    },
    phantomRigging: {
      about: 'Twin strands of ghostly sea-green rope unfurl from a ship’s capstan through drifting wisps of mist.',
      colors: ['#46f5bd', '#759aff', '#aaffdf'],
      speed: 0.46,
      glow: 1.3,
      params: { capstanSize: 0.8, ropeLength: 2.45, turnBeats: 1, barSweep: 0.74, clackPitch: 0.68, sparkRate: 0, dustRate: 22 },
      parts: {
        deckRing: { off: true },
        pawlRing: { off: true },
        capstan: { colors: ['#397e98', '#182454', '#67ead6'] },
        hempRope: { size: 0.74, delay: 0.12 },
        saltDust: { size: 1.25, colors: ['#309f99', '#385091', '#8ddecc'] },
      },
    },
    lanternDrum: {
      about: 'A crimson-and-copper capstan head beating alone on the iron band: compact bars and bright deck rings with rope and dust hidden.',
      colors: ['#dc2626', '#450a0a', '#f97316'],
      params: { pawlCount: 10, barSweep: 0.72, dustRate: 0, sparkRate: 30 },
      parts: { hempRope: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
