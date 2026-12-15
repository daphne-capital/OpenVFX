import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { chimeraColumn, chimeraHaze, chimeraMaw } from '../../shapes/summon-chimera-triple-breath.ts';

type Param =
  | 'columnWidth'
  | 'columnLength'
  | 'emberCount'
  | 'heatShimmer'
  | 'frostAccent'
  | 'venomAccent'
  | 'billow'
  | 'roarSpeed';

const DURATION = 1.15;

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const w = fx.p.columnWidth * (0.86 + 0.14 * k);
  const len = fx.p.columnLength;
  const emberCount = fx.p.emberCount;
  const shimmer = fx.p.heatShimmer;
  const frost = fx.p.frostAccent;
  const venom = fx.p.venomAccent;
  const billow = calm ? fx.p.billow * 0.35 : fx.p.billow;
  const speed = fx.p.roarSpeed;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // When a game recolours a single part on its own, paint its hot core with primary so one colour shows vividly.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Roar surge timing: high roarSpeed snaps forward and clears briskly; slow roarSpeed rolls heavily, always closing cleanly.
  const frontFrac = Math.min(0.42, Math.max(0.13, 0.24 / speed));
  const tailStart = Math.min(0.60, Math.max(0.32, 0.48 - (speed - 1) * 0.16));
  const colDur = Math.min(0.90, Math.max(0.60, 0.80 / (0.72 + 0.28 * speed)));

  // ---- 1. Maw: the lion head lowers and its furnace throat snaps open at the origin, rippling the court floor.
  const mawDur = Math.min(0.46, 0.38 / (0.75 + 0.25 * speed));
  const mawSize = Math.max(0.74, w * 0.84);
  fx.shape(chimeraMaw, {
    name: 'maw',
    dur: mawDur,
    pos: [-0.06, 0],
    size: [mawSize * 0.94, mawSize * 1.14],
    color: 'primary',
    color2: hot('maw'),
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.72], [0.12, 1], [0.74, 0.92], [1, 0]),
    glow: 0.92,
    p: {
      radius: keys([0, 0.56], [0.18, 0.84], [0.7, 0.78], [1, 0.30]),
      width: keys([0, 0.28], [0.18, 0.34], [0.68, 0.22], [0.94, 0]),
      fangs: calm ? 5 : 8,
      open: keys([0, 0.78], [0.20, 1], [0.74, 0.85], [1, 0]),
    },
  });

  if (soft) {
    fx.shape(glow, {
      name: 'maw',
      dur: 0.25,
      pos: [0.12, 0],
      size: [mawSize * 1.52, mawSize * 1.42],
      color: 'primary',
      color2: hot('maw'),
      alpha: keys([0, 0.35], [0.16, 0.92], [1, 0]),
      glow: 1,
      p: { power: 1.75 },
    });
  }

  // Shock collar spreading across the court floor right as the breath erupts.
  const shockSize = Math.min(len * 0.42, mawSize * 1.38);
  if (flat) {
    fx.shape(solidRing, {
      name: 'maw',
      at: 0.05,
      dur: 0.30,
      space: 'ground',
      pos: [0.35, -0.14 * w],
      size: shockSize,
      color: 'primary',
      color2: hot('maw'),
      glow: 0,
      p: { radius: ramp(0.22, 0.92, ease.outCubic), width: keys([0, 0.16], [0.28, 0.12], [0.9, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'maw',
      at: 0.05,
      dur: 0.30,
      space: 'ground',
      pos: [0.35, -0.14 * w],
      size: shockSize,
      color: 'primary',
      color2: hot('maw'),
      alpha: fall(0.2, ease.out),
      glow: 0.85,
      p: { radius: ramp(0.22, 0.92, ease.outCubic), width: ramp(0.18, 0.03, ease.out) },
    });
  }

  fx.light({
    name: 'maw',
    dur: 0.40,
    pos: [0.15, 0],
    color: 'primary',
    intensity: keys([0, 1.0], [0.14, 2.3 * k], [1, 0]),
    radius: mawSize * 3.2,
  });

  // ---- 2. Column: the roaring ember column blasting forward along +x across the court.
  const colAt = 0.05;
  fx.shape(chimeraColumn, {
    name: 'column',
    at: colAt,
    dur: colDur,
    pos: [len * 0.5, 0],
    // Quad spans slightly past [0, len] because the shape maps s = 0..1 inside uv.x = -0.76..+0.76 for clean unclipped halo.
    size: [len * 0.65, w * 1.06],
    color: 'primary',
    color2: hot('column'),
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.45], [0.1, 1], [0.82, 0.95], [1, 0]),
    glow: 0.88,
    p: {
      head: (u) => ease.outExpo(Math.min(1, u / frontFrac)),
      tail: (u) => (u <= tailStart ? 0 : ease.in(Math.min(1, (u - tailStart) / (0.93 - tailStart)))),
      width: keys([0, 0.50], [0.12, 0.92], [0.64, 0.86], [0.92, 0]),
      billow,
      flow: (calm ? 2.4 : 6.8) * (0.65 + 0.35 * speed),
      flare: 0.62 + 0.16 * Math.min(1, w / 1.6),
    },
  });

  if (soft) {
    fx.shape(glow, {
      name: 'column',
      at: colAt + 0.02,
      dur: colDur * 0.92,
      pos: (u) => [len * (0.18 + 0.46 * ease.outCubic(u)), 0],
      size: [len * 0.44, w * 1.04],
      color: 'secondary',
      color2: 'primary',
      alpha: keys([0, 0], [0.18, 0.46], [0.72, 0.30], [1, 0]),
      glow: 1,
      p: { power: 1.65 },
    });
  }

  fx.light({
    name: 'column',
    at: colAt,
    dur: colDur,
    pos: [len * 0.48, 0],
    color: 'primary',
    intensity: keys([0, 0], [0.18, 2.0 * k], [0.7, 1.3 * k], [1, 0]),
    radius: Math.max(3, len * 0.95),
  });

  // ---- 3. Frost: the goat-head frost rime stream and crystalline ice shards flanking the upper side of the column.
  if (frost > 0) {
    const fScale = Math.sqrt(frost);
    const frostDur = Math.min(0.92, colDur + 0.08);
    const frostColor: readonly Role[] = own('frost') ? ['primary', 'primary', 'secondary'] : ['accent', 'accent', 'core'];
    const frostRibbonW = Math.max(0.11, 0.25 * w * Math.min(1.4, 0.48 + 0.52 * frost));
    const phaseF = fx.rand.next() * TAU;

    fx.ribbon({
      name: 'frost',
      at: 0.07,
      dur: frostDur,
      path: (s, u) => {
        const x = s * len * 0.98;
        const arch = Math.sin(s * Math.PI);
        const ripple = (calm ? 0.08 : 0.19) * w * Math.sin(s * 9.5 - u * 7.5 * speed + phaseF);
        const y = w * (0.24 + 0.44 * arch) + ripple * arch;
        return [x, y];
      },
      head: (u) => ease.outCubic(Math.min(1, u / (frontFrac + 0.06))),
      tail: keys([0, 0], [tailStart * 0.94, 0], [0.93, 1]),
      width: keys([0, 0], [0.12, frostRibbonW], [0.68, frostRibbonW * 0.88], [0.93, 0]),
      taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
      color: frostColor,
      alpha: flat ? 1 : fall(0.75),
      glow: 0.92,
      segments: 26,
    });

    // Crystalline frost shards bursting off the upper rime arc and settling under real gravity.
    const shardCount = Math.max(3, Math.round(18 * frost * fx.intensity));
    fx.sprites({
      name: 'frost',
      sprite: 'shard',
      at: 0.1,
      emit: Math.min(0.42, colDur * 0.5),
      count: shardCount,
      life: [0.32, 0.54],
      from: { shape: 'line', from: [0.4, w * 0.38], to: [len * 0.84, w * 0.64] },
      dir: 0.42,
      spread: 0.82,
      speed: calm ? [0.85, 1.7] : [1.5 * speed, 3.1 * speed],
      drag: 2.3,
      gravity: 2.1,
      size: [0.085 * fScale, 0.145 * fScale],
      aspect: [1.35, 2.3],
      sizeOver: pix ? keys([0, 0.45], [0.15, 1], [0.74, 0.85], [1, 0]) : keys([0, 0.35], [0.15, 1], [0.76, 0.82], [1, 0.12]),
      alphaOver: pix ? undefined : fade(0.08, 0.28),
      rot: 'velocity',
      spin: [-2.2, 2.2],
      color: own('frost') ? ['primary', 'secondary'] : ['core', 'accent', 'accent'],
      glow: 0.9,
    });
  }

  // ---- 4. Venom: the serpent-head venom coil and drifting mist puffs weaving along the lower flank of the column.
  if (venom > 0) {
    const vScale = Math.sqrt(venom);
    const venomDur = Math.min(0.95, colDur + 0.11);
    const venomColor: readonly Role[] = own('venom') ? ['primary', 'primary', 'secondary'] : ['secondary', 'secondary', 'primary'];
    const venomRibbonW = Math.max(0.12, 0.27 * w * Math.min(1.4, 0.48 + 0.52 * venom));
    const phaseV = fx.rand.next() * TAU;

    fx.ribbon({
      name: 'venom',
      at: 0.08,
      dur: venomDur,
      path: (s, u) => {
        const x = s * len * 0.96;
        const arch = Math.sin(s * Math.PI);
        const coil = (calm ? 0.1 : 0.25) * w * Math.sin(s * 11.2 - u * 6.5 * speed + phaseV);
        const y = -w * (0.24 + 0.42 * arch) + coil * arch;
        return [x, y];
      },
      head: (u) => ease.outCubic(Math.min(1, u / (frontFrac + 0.1))),
      tail: keys([0, 0], [tailStart * 0.92, 0], [0.93, 1]),
      width: keys([0, 0], [0.15, venomRibbonW], [0.7, venomRibbonW * 0.88], [0.93, 0]),
      taper: (s) => 0.32 + 0.68 * Math.sin(s * Math.PI),
      color: venomColor,
      alpha: flat ? 1 : fall(0.75),
      glow: 0.68,
      segments: 26,
    });

    // Drifting serpent mist puffs rolling out along the lower edge and lifting gently.
    const puffCount = Math.max(3, Math.round(14 * venom * fx.intensity));
    const puffScale = Math.min(0.45, (0.28 * w * vScale) / Math.sqrt(chunk));
    fx.sprites({
      name: 'venom',
      sprite: 'puff',
      at: 0.11,
      emit: Math.min(0.45, colDur * 0.54),
      count: puffCount,
      life: [0.34, 0.52],
      from: { shape: 'line', from: [0.45, -w * 0.36], to: [len * 0.84, -w * 0.52] },
      dir: -0.24,
      spread: 0.92,
      speed: calm ? [0.65, 1.4] : [1.1 * speed, 2.4 * speed],
      drag: 2.0,
      gravity: -1.1,
      wobble: { amp: calm ? 0.06 : 0.16, freq: 1.9 },
      size: [Math.max(0.11, puffScale * 0.78), Math.max(0.18, puffScale * 1.30)],
      sizeOver: pix ? keys([0, 0.38], [0.22, 1], [0.75, 0.85], [1, 0]) : keys([0, 0.38], [0.24, 1], [0.75, 1.18], [1, 0.15]),
      alpha: flat ? 0.9 : 0.76,
      alphaOver: pix ? undefined : fade(0.14, 0.36),
      rot: [0, TAU],
      spin: [-1.1, 1.1],
      color: venomColor,
      glow: 0.45,
    });
  }

  // ---- 5. Embers: roaring sparks thrown across the court (falling under gravity) and buoyant dying embers.
  if (emberCount > 0) {
    const sparkCount = Math.max(3, Math.round(emberCount * 0.58 * fx.intensity));
    const moteCount = Math.max(3, Math.round(emberCount * 0.42 * fx.intensity));
    const sparkSpeed = Math.min(len * 1.95, (4.8 + len * 0.95) * (0.72 + 0.28 * speed));
    const emberColor: readonly Role[] = own('embers') ? ['primary', 'primary', 'secondary'] : ['core', 'primary', 'secondary'];

    // Fast scattering sparks fanning out across the court and arcing downward under real gravity before dying out.
    fx.sprites({
      name: 'embers',
      sprite: 'spark',
      at: 0.06,
      emit: 0.48,
      count: sparkCount,
      life: [0.34, 0.54],
      from: { shape: 'line', from: [0.15, 0], to: [len * 0.68, 0] },
      dir: 0.04,
      spread: Math.min(1.45, 0.72 + w * 0.36),
      speed: calm ? [sparkSpeed * 0.36, sparkSpeed * 0.62] : [sparkSpeed * 0.56, sparkSpeed],
      drag: 2.1,
      gravity: calm ? 2.8 : 5.6,
      size: [0.08, 0.135],
      aspect: pix ? [1.25, 1.85] : [2.6, 4.8],
      sizeOver: pix ? keys([0, 0.5], [0.14, 1], [0.74, 0.8], [1, 0]) : fall(0.32),
      alphaOver: pix ? undefined : fade(0.05, 0.32),
      rot: 'velocity',
      color: emberColor,
      glow: 1,
    });

    // Buoyant dying embers lifting high off the scorched column (negative gravity) until they burn out.
    fx.sprites({
      name: 'embers',
      sprite: 'mote',
      at: 0.12,
      emit: 0.44,
      count: moteCount,
      life: [0.38, 0.52],
      from: { shape: 'box', w: len * 0.88, h: w * 0.9, at: [len * 0.50, 0.14 * w] },
      dir: 0.48,
      spread: 1.55,
      speed: calm ? [0.55, 1.35] : [0.95, 2.45],
      drag: 1.6,
      gravity: calm ? -1.5 : -3.0,
      wobble: { amp: calm ? 0.07 : 0.2, freq: 2.4 },
      size: [0.085, 0.15],
      sizeOver: pix ? keys([0, 0.4], [0.16, 1], [0.74, 0.75], [1, 0]) : bump(0.24),
      alphaOver: pix ? undefined : fade(0.08, 0.32),
      color: own('embers') ? ['primary', 'secondary'] : ['core', 'primary', 'secondary'],
      glow: 1,
    });
  }

  // ---- 6. Shimmer: air-bending heat shimmer rising above the roaring column (scene warp + visible heat wave bands).
  if (shimmer > 0) {
    const sLift = w * 0.68 + 0.34 * shimmer;
    const sHeight = 0.72 + 0.58 * shimmer;
    const shimColor: readonly Role[] = own('shimmer') ? ['primary', 'secondary'] : ['accent', 'primary'];

    // Real scene refraction above the column when a host provides the scene image; omitted in reduced motion.
    if (!calm) {
      fx.post(chimeraHaze, {
        name: 'shimmer',
        anchored: true,
        at: 0.08,
        dur: 0.92,
        alpha: fade(0.16, 0.36),
        fallback: 'none',
        p: {
          shiftX: len * 0.46,
          lift: sLift,
          width: len * 0.54,
          height: sHeight,
          amount: 0.072 * shimmer,
          grain: 0.4,
          rise: 2.2,
        },
      });
    }

    // Rising heat-haze distortion ripples floating above the roaring column so air-bending reads in every host and style.
    const waveCount = 3;
    const baseThick = Math.max(0.065, (soft ? 0.135 : 0.095) * (0.48 + 0.52 * shimmer));
    for (let i = 0; i < waveCount; i += 1) {
      const f = i / (waveCount - 1);
      const xStart = len * (0.04 + f * 0.20);
      const xSpan = len * (0.60 - f * 0.06);
      const yBase = w * (0.58 + 0.18 * f) + 0.18 * shimmer;
      const riseAmt = (0.55 + 0.46 * shimmer) * (0.88 + 0.24 * f);
      const wPhase = fx.rand.next() * TAU + i * 2.1;

      fx.ribbon({
        name: 'shimmer',
        at: 0.09 + i * 0.09,
        dur: 0.74,
        path: (s, u) => {
          const x = xStart + s * xSpan + u * 0.42 * speed;
          const ripple = Math.sin(s * 9.0 - u * (calm ? 3.5 : 8.8) + wPhase) * (0.075 + 0.09 * shimmer) * (calm ? 0.4 : 1);
          const y = yBase + riseAmt * ease.out(u) + ripple;
          return [x, y];
        },
        head: keys([0, 0.15], [0.32, 1], [1, 1]),
        tail: keys([0, 0], [0.54, 0], [0.94, 1]),
        width: keys([0, 0], [0.2, baseThick], [0.68, baseThick * 0.8], [0.92, 0]),
        taper: (s) => Math.sin(s * Math.PI),
        color: shimColor,
        alpha: flat ? 0.92 : keys([0, 0], [0.22, 0.72], [0.72, 0.48], [1, 0]),
        glow: soft ? 0.95 : 0.2,
        segments: 18,
      });
    }
  }

  // ---- Sound & camera feel
  fx.feel(calm ? { hitstop: 40 } : { at: 0.05, shake: 0.42, hitstop: 50, zoom: 0.04 });
  fx.sound('charge', { at: 0, volume: 0.6, pitch: 0.82 });
  fx.sound('explosion', { at: 0.05, volume: 0.85, pitch: 0.78 });
  fx.sound('whoosh', { at: 0.14, volume: 0.75, pitch: 0.92 });
  fx.sound('sparkle', { at: 0.24, volume: 0.45, pitch: 1.15 });
}

export default defineEffect({
  id: 'summon.chimera-triple-breath',
  title: 'Chimera Triple Breath',
  category: 'summon',
  use: 'A mythic three-headed beast lowers its lion maw and unleashes a roaring ember column flanked by frost and venom accents. Place it at the beast\'s mouth and aim it along +x across the arena.',
  find: {
    en: [
      'chimera', 'triple breath', 'fire breath', 'ember column', 'dragon breath', 'lion maw',
      'frost venom fire', 'mythic beast', 'boss breath', 'flame beam', 'heat shimmer',
    ],
    zh: ['奇美拉', '三重吐息', '吐息', '火焰吐息', '余烬光柱', '冰毒火', '魔兽吐息', '热浪'],
  },
  events: ['spell.cast', 'attack.heavy', 'charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: 3.1,
  center: [2.15, 0.25],
  // At columnLength 6.6, columnWidth 2.1, heatShimmer 2.2 and roarSpeed 1.6, embers and the column reach ~8.4 along +x and ~4.6 up.
  extentMax: 6.6,
  elemental: true,
  needs: ['scene-image'],
  source: 'chimera-triple-breath/lion-maw-ember-column',
  params: {
    columnWidth: { default: 1.42, min: 0.65, max: 2.1, about: 'Width of the roaring ember column in units at its widest flare.' },
    columnLength: { default: 4.5, min: 2.2, max: 6.6, about: 'How far across the court the breath column reaches in units.' },
    emberCount: { default: 32, min: 0, max: 64, about: 'Number of roaring sparks and dying embers scattered across the court; 0 for none.' },
    heatShimmer: { default: 1, min: 0, max: 2.2, about: 'Strength and height of the rising heat shimmer waves bending the air above the column; 0 for none.' },
    frostAccent: { default: 1, min: 0, max: 2, about: 'Weight of the goat-head frost ribbon and ice shards flanking the upper side of the column; 0 for none.' },
    venomAccent: { default: 1, min: 0, max: 2, about: 'Weight of the serpent-head venom coil and drifting mist along the lower flank; 0 for none.' },
    billow: { default: 1, min: 0.25, max: 2, about: 'Turbulence and roaring edge waves along the ember column: 0.25 is a tight jet, 2 a wild billowing roar.' },
    roarSpeed: { default: 1, min: 0.5, max: 1.6, about: 'How rapidly the breath front surges out of the maw and clears across the court.' },
  },
  variants: {
    inferno: {
      about: 'Pure lion furnace roar: a blazing crimson-gold ember column with intense heat shimmer and heavy sparks, with frost and venom quieted.',
      colors: ['#ff6b1a', '#b81d00', '#ffe066', '#fff6d6'],
      params: { columnWidth: 1.75, columnLength: 5.6, emberCount: 54, heatShimmer: 1.8, billow: 1.6, frostAccent: 0, venomAccent: 0 },
      shake: 1.5,
    },
    frostbite: {
      about: 'A glacial goat-head blast: pale ice-blue breath with a broad frost stream, abundant crystalline shards and crisp cold shimmer.',
      colors: ['#4fd8ff', '#1b5fd6', '#d6f8ff', '#ffffff'],
      params: { columnWidth: 1.5, frostAccent: 2, venomAccent: 0.35, emberCount: 16, heatShimmer: 0.65, billow: 0.55 },
    },
    venomSpit: {
      about: 'A toxic serpent surge: emerald-violet venom coils and heavy drifting mist rolling forward at a slower pace.',
      colors: ['#69f03a', '#6d28d9', '#d8ff70', '#f4ffe0'],
      speed: 0.8,
      params: { columnWidth: 1.55, venomAccent: 2, frostAccent: 0.3, emberCount: 20, billow: 1.75 },
    },
    lance: {
      about: 'A tight, fast triple-breath lance: narrow, long-reaching and snapping quickly across the arena.',
      speed: 1.35,
      params: { columnWidth: 0.72, columnLength: 6.2, billow: 0.3, roarSpeed: 1.5, emberCount: 24 },
    },
    triad: {
      about: 'All three chimera heads roaring in unison: a massive multi-hued column with surging fire, emerald venom and ice-blue frost.',
      colors: ['#ff5e1a', '#2de068', '#52dcff', '#fff7d6'],
      params: { columnWidth: 1.95, columnLength: 5.4, emberCount: 56, frostAccent: 1.9, venomAccent: 1.9, heatShimmer: 1.7, billow: 1.5 },
      shake: 1.4,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
