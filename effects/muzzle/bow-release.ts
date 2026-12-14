import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { airPop, nockPinch } from '../../shapes/bow.ts';

type Params =
  | 'stringLength'
  | 'vibration'
  | 'twangs'
  | 'stringWidth'
  | 'ringSize'
  | 'ringTravel'
  | 'slipstream'
  | 'flecks';

/** Shared builder for full and reduced-motion bow releases. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.stringLength;
  const halfL = L * 0.5;
  const amp = fx.p.vibration * (calm ? 0.45 : 1);
  const twangs = calm ? 1 : Math.round(fx.p.twangs);
  const strW = fx.p.stringWidth;
  const ringR = fx.p.ringSize;
  const travel = fx.p.ringTravel;
  const slip = fx.p.slipstream;
  const fleckCount = fx.p.flecks;

  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const solidTheme = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  // Per-play seeded variation so repeated shots never look stamped.
  const overtonePhase = fx.rand.range(-0.4, 0.4);
  const ringTilt = fx.rand.range(-0.08, 0.08);
  const slipBend = fx.rand.range(0.86, 1.14);

  // Standing-wave bowstring curve: snaps forward across x = 0 and vibrates `twangs` times with lively damping.
  const stringPoint = (phaseSign: number, ampScale: number) => (s: number, u: number): Vec2 => {
    const y = (s - 0.5) * L;
    const mode1 = Math.sin(Math.PI * s);
    const mode3 = Math.sin(3 * Math.PI * s);
    const damp = Math.exp(-2.05 * u);
    const osc = Math.sin(u * twangs * TAU + (phaseSign > 0 ? 0.42 : Math.PI + 0.42));
    const overtone = calm ? 0 : 0.16 * Math.sin(u * twangs * TAU * 1.65 + overtonePhase) * mode3;
    const x = amp * ampScale * damp * (osc * mode1 + overtone);
    return [x, y];
  };

  // ---- Secondary quivering string echo: counter-phase standing wave in secondary colour, making the twang unmistakable.
  const vibDur = 0.26;
  const vibW = strW * (solidTheme ? 1.25 : 1.05) * k;
  fx.ribbon({
    name: 'vibration',
    dur: vibDur,
    segments: 24,
    path: stringPoint(-1, 0.85),
    width: (u) => vibW * (1 - ease.in(u)),
    taper: (s) => 0.28 + 0.72 * Math.sin(Math.PI * s),
    color: ['secondary', 'secondary', 'secondary'],
    alpha: solidTheme ? 1 : ramp(0.85, 0, ease.out),
    glow: soft ? 0.82 : 0,
  });

  // ---- Main snapping vertical bowstring: flashes bright at release and vibrates across x = 0, damping over 0.28 s.
  const mainDur = 0.28;
  const mainW = strW * (solidTheme ? 1.45 : 1.2) * k;
  fx.ribbon({
    name: 'string',
    dur: mainDur,
    segments: 28,
    path: stringPoint(1, 1),
    width: (u) => mainW * (u < 0.08 ? 0.82 + 0.42 * (u / 0.08) : 1.24 * (1 - ease.in((u - 0.08) / 0.92))),
    taper: (s) => 0.34 + 0.66 * Math.sin(Math.PI * s),
    color: ['primary', 'core', 'primary'],
    alpha: solidTheme ? 1 : fall(0.55, ease.out),
    glow: soft ? 0.95 : 0,
  });

  // ---- Sleek aerodynamic release glint right at the nock point (0, 0) — taut string snap, never a fiery muzzle blast.
  const nockH = Math.min(halfL * 0.45, 0.22 + strW * 2.1) * k;
  const nockW = Math.min(0.36, 0.1 + amp * 0.56) * k;
  fx.shape(nockPinch, {
    name: 'nock',
    dur: 0.15,
    pos: (u) => [0.025 + 0.06 * ease.outCubic(u), 0],
    size: [
      (u) => nockW * (u < 0.2 ? 0.45 + 0.55 * (u / 0.2) : 1 - ease.in((u - 0.2) / 0.8)),
      (u) => nockH * (u < 0.18 ? 0.5 + 0.5 * (u / 0.18) : 1 - ease.in((u - 0.18) / 0.82)),
    ],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: solidTheme ? 1 : fall(0.35, ease.out),
    glow: soft ? 0.9 : 0,
    p: { tall: 0.84, wide: 0.68, pinch: 0.62, bloom: soft ? 0.8 : 0 },
  });

  // ---- Small ring of displaced air popping forward along +x (foreshortened vertical oval viewed from the side).
  // Holds crisp width through mid-flight then thins cleanly to 0 so neon, toon and pixel all show a vivid air-pop ring.
  const ringDur = 0.28;
  const ringGrow = (u: number): number => 0.3 + 0.7 * ease.outCubic(u);
  const ringScale = k * (pix ? 1.15 : 1);
  fx.shape(airPop, {
    name: 'airRing',
    at: 0.015,
    dur: ringDur,
    pos: (u) => [0.1 + travel * ease.outCubic(u), 0],
    rot: ringTilt,
    size: [(u) => ringR * 0.56 * ringScale * ringGrow(u), (u) => ringR * ringScale * ringGrow(u)],
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    alpha: solidTheme ? 1 : fall(0.45, ease.out),
    glow: soft ? 0.88 : 0,
    p: {
      radius: 0.72,
      width: (u) => (pix ? 0.34 : solidTheme ? 0.3 * Math.sqrt(chunk) : 0.25) * (1 - ease.in(u)),
      bloom: soft ? 0.82 : 0,
    },
  });

  // ---- Quick air slipstream lines sweeping forward along +x just past the nock (no flame, no smoke).
  if (slip > 0) {
    const slipW = 0.044 * slip * (solidTheme ? 1.4 : 1.05) * k;
    const slipReach = 0.14 + travel * 1.15;
    const makeStream = (sign: number): void => {
      const yBase = sign * ringR * 0.38 * slipBend;
      fx.ribbon({
        name: 'slipstream',
        at: 0.015,
        dur: 0.25,
        segments: 16,
        path: (s, u) => {
          const x = 0.04 + s * slipReach;
          const flare = yBase * (0.52 + 0.55 * ease.out(s)) + sign * 0.03 * Math.sin(s * Math.PI) * u;
          return [x, flare];
        },
        head: ramp(0.2, 1, ease.outCubic),
        tail: ramp(0, 1, ease.in),
        width: (u) => slipW * (1 - ease.in(u)),
        taper: (s) => Math.sin(Math.PI * s) ** 0.65,
        color: sign > 0 ? ['accent', 'accent'] : ['secondary', 'secondary'],
        alpha: solidTheme ? 1 : fall(0.45, ease.out),
        glow: soft ? 0.8 : 0,
      });
    };
    makeStream(1);
    makeStream(-1);
  }

  // ---- Two or three tiny flecks knocked off the string/fletching, drifting gently downward under real gravity.
  if (fleckCount > 0) {
    fx.sprites({
      name: 'flecks',
      at: 0.02,
      sprite: 'shard',
      count: fleckCount * fx.intensity,
      emit: 0.035,
      life: [0.24, 0.36],
      from: { shape: 'line', from: [0, -halfL * 0.32], to: [0, halfL * 0.32] },
      dir: 0.06,
      spread: 1.3,
      speed: [0.35, 0.9],
      gravity: 2.6,
      drag: 2.0,
      wobble: { amp: 0.06, freq: 3.6 },
      size: pix ? [0.032, 0.048] : [0.042, 0.064],
      aspect: [1.3, 2.0],
      spin: [-5, 5],
      sizeOver: keys([0, 0.45], [0.14, 1], [0.74, 0.8], [1, 0]),
      alphaOver: solidTheme ? undefined : fade(0.05, 0.25),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.78 : 0,
    });
  }

  // ---- Brief subtle release glint light, snappy sound and light tactile kick.
  fx.light({
    name: 'light',
    dur: 0.16,
    color: 'primary',
    intensity: ramp(0.75, 0, ease.outCubic),
    radius: 2.2,
  });

  fx.feel({ shake: 0.05, zoom: 0.015 });
  fx.sound('shoot', { volume: 0.65, pitch: 1.35 });
  fx.sound('whoosh', { at: 0.02, volume: 0.42, pitch: 1.55 });
}

export default defineEffect({
  id: 'muzzle.bow-release',
  title: 'Bow release',
  category: 'muzzle',
  use: 'A bowstring snaps forward and lets an arrow go: place it at the bow nock pointing along the shot direction.',
  find: {
    en: ['bow release', 'bowstring', 'archery', 'twang', 'arrow shot', 'crossbow release', 'string snap', 'bow shot'],
    zh: ['拉弓放箭', '弓弦震动', '射箭', '放弦', '弓箭发射', '弦鸣'],
  },
  events: ['attack.shoot'],
  timing: 'once',
  duration: 0.44,
  extent: 1.12,
  center: [0.18, 0],
  // At stringLength 2.8, ringTravel 1.35 and ringSize 0.85, the tallest string or forward slipstream reaches ~2.05 units.
  extentMax: 2.25,
  elemental: true,
  params: {
    stringLength: { default: 1.6, min: 0.8, max: 2.8, about: 'Vertical length of the bowstring in units: 0.8 a shortbow, 2.8 a greatbow.' },
    vibration: { default: 0.28, min: 0.08, max: 0.54, about: 'How far forward and back the bowstring whips as it vibrates, in units.' },
    twangs: { default: 3, min: 1, max: 5, about: 'Number of damped oscillations the string vibrates through before settling; rounded to a whole number.' },
    stringWidth: { default: 0.068, min: 0.035, max: 0.13, about: 'Thickness of the flashing bowstring line, in units.' },
    ringSize: { default: 0.42, min: 0.2, max: 0.85, about: 'Radius of the small ring of air that pops along +x, in units.' },
    ringTravel: { default: 0.62, min: 0.25, max: 1.35, about: 'How far forward along +x the popped air ring and slipstream travel, in units.' },
    slipstream: { default: 1, min: 0, max: 2, about: 'Width of the quick air streamlines swept along +x behind the arrow; 0 for none.' },
    flecks: { default: 3, min: 0, max: 12, about: 'Tiny flecks knocked loose from the string to drift downward; 0 for none.' },
  },
  variants: {
    longbow: {
      about: 'A heavy warbow release: a tall golden bowstring with deep vibration, wide air-pop ring and extra flecks.',
      colors: ['#ffb833', '#d95b16', '#fff2b0'],
      params: { stringLength: 2.4, vibration: 0.42, ringSize: 0.6, ringTravel: 0.95, flecks: 6 },
    },
    shortbow: {
      about: 'A nimble recurve snap: a compact string vibrating quickly with a tight air ring and minimal flecks.',
      speed: 1.35,
      params: { stringLength: 1.05, vibration: 0.16, ringSize: 0.28, ringTravel: 0.45, flecks: 2 },
    },
    arcane: {
      about: 'A luminous arcane bow release: thick cyan-violet energy string with wide shock-ring and strong slipstream.',
      colors: ['#4cf2ff', '#7b4dff', '#ff6ef2'],
      glow: 1.45,
      params: { stringWidth: 0.1, ringSize: 0.62, slipstream: 1.6, twangs: 4 },
    },
    silent: {
      about: 'A hushed ambush shot: a faint teal string snap with no popped air ring and no loose flecks.',
      colors: ['#5ec4b8', '#2a5f6b', '#b8f2ea'],
      volume: 0.35,
      params: { vibration: 0.15, slipstream: 0.6, flecks: 0 },
      parts: { airRing: { off: true }, flecks: { off: true } },
    },
    heavyCrossbow: {
      about: 'A taut crossbow snap: a short, thick crimson string whipping five times with a wide air ring and strong recoil.',
      colors: ['#ff5a36', '#a82218', '#ffd866'],
      shake: 2,
      params: { stringLength: 0.95, vibration: 0.34, twangs: 5, stringWidth: 0.11, ringSize: 0.68, ringTravel: 1.1 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
