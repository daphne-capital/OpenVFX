import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { flamePillar } from '../../shapes/fire-pillar.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'radius' | 'height' | 'warn' | 'hold' | 'twist' | 'licks' | 'shockwave' | 'embers' | 'smoke';

const UP = Math.PI / 2;
/** Total length of the one-shot eruption in seconds (warning + burst + hold + collapse into smoke). */
const DURATION = 1.95;
/** Seconds the flame column takes to shoot straight up from the floor to full height. */
const RISE = 0.15;
/** Extra margin around expanding floor rings so their soft glow never clips against the quad border. */
const ROOM = 1.24;

/** Hot puffs glow while they leave the dying flames, then cool quickly into solid dark smoke. */
const cooling = (p: Particle): void => {
  p.glow *= (1 - p.u) * (1 - p.u);
};

/** Shared builder for normal and reduced motion (`calm`: steady flame column, no shake/zoom, softer sparks). */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const H = fx.p.height;
  const warn = fx.p.warn;
  const hold = fx.p.hold;
  const twist = fx.p.twist;
  const licks = fx.p.licks * (calm ? 0.45 : 1);
  const waveMul = fx.p.shockwave;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  // Puffs are large marks; keep only part of the theme's small-mark chunk so flat smoke matches neon's scale.
  const puffScale = R / Math.sqrt(fx.look.chunk);

  // Timeline: warning [0..warn], eruption [warn..warn+RISE], hold [..collapseAt], collapse downward into smoke.
  const collapseAt = warn + RISE + hold;
  const collapseDur = Math.max(0.16, Math.min(0.28, DURATION - collapseAt - 0.08));
  const colDur = RISE + hold + collapseDur;
  const uRise = RISE / colDur;
  const uHoldEnd = (RISE + hold) / colDur;

  // Pillar quad framing: generous horizontal & top/bottom margins keep flame licks and soft bloom inside the quad.
  const hw = R * 2.15;
  const yBot = -0.35 * R;
  const yTop = H + 0.55 * R + 0.35;
  const hh = (yTop - yBot) * 0.5;
  const midY = (yTop + yBot) * 0.5;
  const baseUv = -1 + (0 - yBot) / hh;
  const topUv = -1 + (H - yBot) / hh;
  const colW = R / hw;

  // ====================================================================
  // ACT 1: WARNING RING ON FLOOR + RISING HEAT SHIMMER (0 .. warn)
  // ====================================================================
  const warnQuad = R * 1.45 * ROOM;
  const warnPulse = pulse(2);
  if (flat) {
    fx.shape(solidRing, {
      name: 'warning', space: 'ground', dur: warn, size: warnQuad, color: 'primary', color2: 'core', glow: 0,
      p: {
        radius: (u) => (0.76 - 0.08 * ease.in(u)) / ROOM,
        // Wide enough for pixel art from frame 1 (> 1.5 art pixels) so the warning ring stays an unbroken circle until ignition.
        width: (u) => (u > 0.94 ? 0 : (0.19 + 0.05 * ease.in(u) + (calm ? 0 : 0.025 * warnPulse(u))) / ROOM),
      },
    });
    // Subtle inner warning ring that tightens right before ignition, then vanishes on eruption.
    fx.shape(disc, {
      name: 'warning', space: 'ground', dur: warn,
      size: (u) => (u > 0.94 ? 0 : R * (0.28 + 0.44 * ease.in(u))),
      color: 'secondary', color2: 'primary', glow: 0, alpha: 1,
      p: { radius: 0.72, hole: 0.46, bloom: 0 },
    });
  } else {
    fx.shape(ring, {
      name: 'warning', space: 'ground', dur: warn, size: warnQuad, color: 'primary', color2: 'core', glow: 0.95,
      alpha: keys([0, 0.25], [0.18, 0.9], [0.85, 1], [1, 0]),
      p: {
        radius: (u) => (0.76 - 0.1 * ease.in(u)) / ROOM,
        width: (u) => (0.08 + 0.065 * ease.in(u) + (calm ? 0 : 0.028 * warnPulse(u))) / ROOM,
        bloom: 0.95,
      },
    });
    fx.shape(glow, {
      name: 'warning', space: 'ground', dur: warn + 0.08, size: R * 1.4, color: 'secondary', color2: 'primary',
      glow: 1, alpha: keys([0, 0], [0.22, 0.48], [0.88, 0.78], [1, 0]), p: { power: 1.55 },
    });
  }

  // Heat shimmer drifting up over the warning circle before the blast.
  fx.sprites({
    name: 'shimmer', sprite: 'mote', count: (calm ? 7 : 15) * k, emit: Math.max(0.05, warn * 0.74),
    life: [Math.min(0.24, warn * 0.65), Math.min(0.42, warn * 0.95)],
    from: { shape: 'disc', r: R * 0.85 }, dir: UP, spread: 0.35,
    speed: [0.85, 1.85], gravity: -2.1, drag: 0.75,
    size: [0.065, 0.11], aspect: soft ? [1.5, 2.5] : 1,
    sizeOver: bump(0.35), alphaOver: fade(0.16, 0.42),
    wobble: calm ? undefined : { amp: 0.09, freq: 7.5 },
    color: ['core', 'primary', 'secondary'], glow: soft ? 1 : 0,
  });

  // ====================================================================
  // ACT 2: FLOOR RING OF FIRE RACING OUTWARD + BASE HEAT POOL (at warn)
  // ====================================================================
  const waveR = R * waveMul;
  const waveDur = Math.min(0.4, DURATION - warn - 0.12);
  if (flat) {
    fx.shape(solidRing, {
      name: 'shockwave', space: 'ground', at: warn, dur: waveDur, size: waveR * ROOM,
      color: 'primary', color2: 'core', glow: 0,
      p: {
        radius: ramp(0.22 / ROOM, 0.95 / ROOM, ease.outCubic),
        width: keys([0, 0.17 / ROOM], [0.45, 0.09 / ROOM], [0.85, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'shockwave', space: 'ground', at: warn, dur: waveDur, size: waveR * ROOM,
      color: 'primary', color2: 'core', glow: 0.95, alpha: fall(0.25, ease.out),
      p: {
        radius: ramp(0.2 / ROOM, 0.94 / ROOM, ease.outCubic),
        width: ramp(0.18 / ROOM, 0.025 / ROOM, ease.out),
        bloom: 1,
      },
    });
    // Warm base pool under the roaring pillar, fading as the column collapses.
    fx.shape(glow, {
      name: 'shockwave', space: 'ground', at: warn, dur: colDur, size: R * 2.1,
      color: 'secondary', color2: 'primary', glow: 1,
      alpha: keys([0, 0.85], [uRise, 0.72], [uHoldEnd, 0.62], [0.95, 0]),
      p: { power: 1.5 },
    });
  }

  // ====================================================================
  // ACT 2 & 3: THE TWISTING, SPIRALLING FLAME COLUMN (bursts up, holds, collapses down)
  // ====================================================================
  const reachCurve = (u: number): number => {
    if (u < uRise) return ease.outCubic(u / Math.max(uRise, 1e-4));
    if (u < uHoldEnd) return 1;
    const c = (u - uHoldEnd) / Math.max(1 - uHoldEnd, 1e-4);
    return Math.max(0, 1 - ease.in(c));
  };
  const coolCurve = (u: number): number => (u < uHoldEnd ? 0 : ease.out((u - uHoldEnd) / Math.max(1 - uHoldEnd, 1e-4)));

  fx.shape(flamePillar, {
    name: 'column', at: warn, dur: colDur, pos: [0, midY],
    size: flat ? [(u) => (u > 0.96 ? 0 : hw), (u) => (u > 0.96 ? 0 : hh)] : [hw, hh],
    color: 'primary', color2: 'secondary', color3: 'core',
    glow: soft ? 0.92 : 0,
    alpha: flat ? 1 : keys([0, 0.4], [uRise * 0.5, 1], [uHoldEnd, 1], [0.96, 0.25], [1, 0]),
    p: {
      base: baseUv,
      top: topUv,
      colW,
      reach: reachCurve,
      twist,
      scroll: calm ? 1.4 : 7.5,
      licks,
      cool: coolCurve,
      flat: flat ? 1 : 0,
    },
  });

  // Two spiralling 3D-tilted helical flame ribbons corkscrewing organically around the pillar.
  // Width goes cleanly to 0 as the column collapses (keeping alpha at 1 in flat themes so no grey streaks appear).
  const helixPhase = fx.rand.angle();
  const helixSpin = calm ? 1.2 : 9.5;
  for (let hi = 0; hi < 2; hi += 1) {
    const offset = helixPhase + hi * Math.PI;
    fx.ribbon({
      name: 'column', at: warn, dur: colDur, segments: 40,
      path: (s, u) => {
        const curH = H * reachCurve(u);
        const ang = offset + s * twist * Math.PI * 2 - u * helixSpin;
        const wave = 1 + 0.1 * Math.sin(s * 9 - u * 12 + hi * 2.1);
        const rad = R * (1.08 - 0.34 * s * s) * (0.86 + 0.14 * Math.sin(s * Math.PI)) * wave;
        // Slight vertical helix foreshortening makes the flame ribbon read as wrapping in 3D around the cylinder.
        const y = Math.max(0, s * curH + Math.sin(ang) * R * 0.14 * Math.sin(s * Math.PI));
        return [Math.cos(ang) * rad, y];
      },
      head: (u) => Math.min(1, reachCurve(u) * 1.1),
      tail: 0,
      width: (u) => {
        const env = u < uRise ? ease.out(u / Math.max(uRise, 1e-4))
          : u < uHoldEnd ? 1
          : Math.max(0, 1 - ease.in((u - uHoldEnd) / Math.max(1 - uHoldEnd, 1e-4)));
        return (soft ? 0.3 : 0.17) * R * env * (0.75 + 0.25 * licks);
      },
      taper: (s) => Math.sin(Math.PI * s) ** 0.7,
      color: ['core', 'primary', 'secondary'],
      alpha: flat ? 1 : keys([0, 0.45], [uRise, 0.72], [uHoldEnd, 0.68], [0.94, 0]),
      glow: soft ? 0.92 : 0,
    });
  }

  // Spiralling outer flame wisps racing up the sides of the column during hold.
  const wispWindow = Math.min(hold + RISE * 0.6, DURATION - warn - 0.35);
  if (wispWindow > 0.08) {
    fx.sprites({
      name: 'column', sprite: 'flare', at: warn + 0.03, count: (calm ? 6 : 14) * k, emit: wispWindow * 0.85,
      life: [0.22, Math.min(0.36, DURATION - (warn + 0.03 + wispWindow * 0.85) - 0.08)],
      from: { shape: 'box', w: R * 1.55, h: 0.4, at: [0, 0.3] }, dir: UP, spread: 0.24,
      speed: [H * 1.2, H * 1.85], gravity: -1.8, drag: 1.4,
      size: [0.09 * R + 0.04, 0.15 * R + 0.05], aspect: soft ? [1.6, 2.6] : 1,
      sizeOver: bump(0.28), alphaOver: fade(0.12, 0.4),
      wobble: calm ? undefined : { amp: R * 0.36, freq: 9 + twist * 2 },
      spin: calm ? 0 : [-4, 4],
      color: ['core', 'primary', 'secondary'], glow: soft ? 1 : 0,
    });
  }

  // ====================================================================
  // ACT 3: EMBERS & SPARKS SHOOTING PAST THE TOP OF THE PILLAR
  // ====================================================================
  if (fx.p.embers >= 1) {
    const emberCount = fx.p.embers * n;
    const emberEmit = Math.max(0.08, Math.min(hold * 0.75, DURATION - warn - 0.54));
    const maxEmberLife = Math.max(0.24, Math.min(0.46, DURATION - (warn + 0.04 + emberEmit) - 0.09));
    // Buoyant glowing embers soaring clearly above the flame crown.
    fx.sprites({
      name: 'embers', sprite: 'mote', at: warn + 0.04, count: emberCount * 0.65, emit: emberEmit,
      life: [maxEmberLife * 0.65, maxEmberLife],
      from: { shape: 'box', w: R * 1.25, h: H * 0.25, at: [0, H * 0.84] }, dir: UP, spread: 0.62,
      speed: [H * 0.92, H * 1.55], gravity: -2.0, drag: 1.0,
      size: [0.085, 0.14], sizeOver: bump(0.25), alphaOver: fade(0.1, 0.42),
      wobble: calm ? undefined : { amp: 0.18, freq: 5.5 },
      color: ['core', 'primary', 'secondary'], glow: soft ? 1 : 0,
    });
    // Heavy bright sparks jetting past the top and arcing outward under real gravity.
    const sparkEmit = Math.max(0.06, Math.min(hold * 0.52, DURATION - warn - 0.5));
    const maxSparkLife = Math.max(0.24, Math.min(0.46, DURATION - (warn + 0.05 + sparkEmit) - 0.09));
    fx.sprites({
      name: 'embers', sprite: 'spark', at: warn + 0.05, count: emberCount * 0.65, emit: sparkEmit,
      life: [maxSparkLife * 0.65, maxSparkLife],
      from: { shape: 'box', w: R * 0.95, h: 0.3, at: [0, H * 0.94] }, dir: UP, spread: 1.05,
      speed: calm ? [H * 0.55, H * 0.95] : [H * 1.05, H * 1.72], gravity: 6.2, drag: 1.0,
      size: [0.072, 0.11], aspect: soft ? [2.6, 4.4] : pixel ? 1 : [1.8, 2.8],
      sizeOver: fall(0.35), alphaOver: fall(0.45),
      color: ['core', 'primary', 'secondary'], glow: soft ? 1 : 0,
    });
  }

  // ====================================================================
  // ACT 4: COLLAPSE DOWNWARD INTO BILLOWING SMOKE
  // ====================================================================
  if (fx.p.smoke >= 1) {
    const smokeAt = collapseAt - 0.04;
    const avail = Math.max(0.22, DURATION - smokeAt - 0.14);
    const smokeEmit = Math.min(0.15, avail * 0.3);
    const maxSmokeLife = Math.max(0.16, avail - smokeEmit);
    fx.sprites({
      name: 'smoke', sprite: 'puff', at: smokeAt, count: fx.p.smoke * n, emit: smokeEmit,
      life: [maxSmokeLife * 0.68, maxSmokeLife],
      from: { shape: 'box', w: R * 1.5, h: H * 0.42, at: [0, H * 0.28] }, dir: UP, spread: 0.72,
      speed: [0.95, 2.05], gravity: -1.45, drag: 1.45,
      size: [0.42 * puffScale + 0.12, 0.72 * puffScale + 0.16],
      sizeOver: keys([0, 0.55], [0.25, 1.08], [0.82, 1.28], [1, flat ? 0.1 : 1.38]),
      rot: [0, 6.28], spin: calm ? 0 : [-0.8, 0.8],
      wobble: calm ? undefined : { amp: 0.12, freq: 1.8 },
      color: ['primary', 'secondary', 'dark', 'dark'],
      alpha: flat ? 0.95 : 0.78,
      alphaOver: keys([0, 0], [0.18, 1], [0.65, 0.82], [1, 0]),
      glow: 0.35, each: cooling,
    });
  }

  // ====================================================================
  // LIGHT, CAMERA FEEL & SOUND
  // ====================================================================
  fx.light({
    name: 'light', dur: Math.min(DURATION - 0.06, collapseAt + collapseDur), pos: [0, H * 0.45],
    color: 'primary', radius: 4.5 * R + H * 0.6,
    intensity: (u) => {
      const t = u * Math.min(DURATION - 0.06, collapseAt + collapseDur);
      if (t < warn) return 0.3 + 0.55 * ease.in(t / Math.max(warn, 0.01));
      if (t < warn + RISE) return 0.85 + 1.85 * ease.outCubic((t - warn) / RISE);
      if (t < collapseAt) return 2.4 + (calm ? 0 : 0.2 * Math.sin(t * 18));
      return 2.4 * (1 - ease.out(Math.min(1, (t - collapseAt) / Math.max(collapseDur, 0.01))));
    },
  });

  fx.feel(calm ? { at: warn, hitstop: 25 } : { at: warn, shake: 0.32, zoom: 0.025, hitstop: 35 });

  fx.sound('charge', { volume: 0.45, pitch: 0.9 });
  fx.sound('explosion', { at: warn, volume: 0.85, pitch: 1.05 });
  fx.sound('whoosh', { at: warn + 0.06, volume: 0.6, pitch: 0.92 });
  fx.sound('sweep', { at: collapseAt, volume: 0.4, pitch: 0.72 });
}

export default defineEffect({
  id: 'fire.pillar',
  title: 'Flame pillar',
  category: 'fire',
  use: 'A twisting column of fire erupts straight up from a warning ring on the floor, holds briefly while shooting embers past its top, then collapses downward into smoke. Play it at the impact spot on the ground.',
  find: {
    en: ['flame pillar', 'fire pillar', 'fire column', 'pillar of fire', 'eruption', 'flame strike', 'ground fire spell', 'flame geyser'],
    zh: ['火柱', '烈焰柱', '火焰喷发', '地面火柱', '烈火法术'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 3.8,
  center: [0, 1.4],
  // At radius 1.5, shockwave 3.8, height 5 the floor shockwave ring reaches 8.4 units from center [0, 1.4].
  extentMax: 8.6,
  elemental: true,
  params: {
    radius: { default: 0.78, min: 0.4, max: 1.5, about: 'Radius of the floor warning ring and erupting flame column in units.' },
    height: { default: 3, min: 1.6, max: 5, about: 'Full height of the flame pillar in units.' },
    warn: { default: 0.4, min: 0.1, max: 0.7, about: 'Seconds the floor ring warns and shimmers before the fire erupts.' },
    hold: { default: 0.6, min: 0.25, max: 0.75, about: 'Seconds the column holds at full height before collapsing into smoke.' },
    twist: { default: 1.8, min: 0.4, max: 3.6, about: 'How tightly the flame bands spiral as they rise up the column.' },
    licks: { default: 1, min: 0.25, max: 2, about: 'Wildness of the flame tongues licking off the sides and crown.' },
    shockwave: { default: 2.4, min: 1.2, max: 3.8, about: 'How far the floor ring of fire races outward, as a multiple of radius.' },
    embers: { default: 22, min: 0, max: 50, about: 'Hot embers and sparks shooting past the top of the pillar.' },
    smoke: { default: 12, min: 0, max: 28, about: 'Puffs of dark smoke billowing up as the pillar collapses.' },
  },
  variants: {
    inferno: {
      about: 'A towering hellfire eruption: tall, wide roaring column with wild tongues, dense embers and heavy shake.',
      colors: ['#ff5a14', '#9e1100', '#ffe36e'],
      params: { height: 4.4, radius: 1.2, licks: 1.7, embers: 44, shockwave: 3.2 },
      shake: 1.6,
    },
    quick: {
      about: 'A sudden floor trap: brief warning, short hold and compact jet that collapses quickly into light smoke.',
      params: { warn: 0.12, hold: 0.28, height: 2.3, radius: 0.6, smoke: 6 },
      speed: 1.25,
    },
    arcane: {
      about: 'A mystic violet spell pillar: tightly spiralling plasma column with crisp stars and no dark smoke.',
      colors: ['#b562ff', '#4b16a8', '#f2d9ff'],
      shapes: { spark: 'star', mote: 'diamond' },
      params: { twist: 3.2, licks: 0.65, embers: 30 },
      parts: { smoke: { off: true } },
    },
    smoulder: {
      about: 'A heavy volcanic vent: broad, lower eruption that collapses into a thick billowing plume of dark smoke.',
      colors: ['#ff7b24', '#6b1800', '#ffd06b'],
      params: { radius: 1.25, height: 2.2, smoke: 26, embers: 14, hold: 0.45 },
      pitch: 0.8,
    },
    mini: {
      about: 'A small brazier jet: narrow, short burst of flame with a tight floor ring and gentle shake.',
      params: { radius: 0.45, height: 1.8, shockwave: 1.6, embers: 10, smoke: 5 },
      shake: 0.4,
      volume: 0.65,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
