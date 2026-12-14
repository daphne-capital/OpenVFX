import { defineEffect, ease, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { updraftColumn, updraftRing } from '../../shapes/updraft.ts';

type Params = 'height' | 'width' | 'lift' | 'streaks' | 'twist' | 'leaves' | 'motes' | 'breath';

const UP = Math.PI / 2;
/** Two seconds: a whole number of drawings in toon (30 at 15 fps) and pixel (24 at 12 fps), so the loop never stutters. */
const PERIOD = 2;
/** Seconds the ending takes after stop(): streaks thin out, ring shuts, and motes/leaves drift gently down. */
const RELEASE = 0.75;

/** Solid shrink-shut curve for the floor ring over the release: breathes out slightly, then collapses cleanly to zero. */
function closeRing(e: number): number {
  if (e < 0.12) return 1 + 0.06 * ease.out(e / 0.12);
  if (e >= 0.62) return 0;
  return 1.06 * (1 - ease.inCubic((e - 0.12) / 0.5));
}

/** Shared builder for the normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.height;
  const W = fx.p.width;
  const lift = fx.p.lift;
  const breath = calm ? fx.p.breath * 0.35 : fx.p.breath;
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const outlined = fx.look.outline > 0;
  const breathe = pulse(1);

  // ---- 1. Floor ring: breathes smoothly on the ground with slowly turning inner wind-vane arcs.
  // Wide enough in outlined themes so the bright primary rim reads clearly inside its ink edge.
  const ringQuad = W * 1.18;
  const rimBase = outlined ? 0.115 : 0.072 * Math.sqrt(chunk);
  const arcBase = outlined ? 0.068 : 0.06 * Math.sqrt(chunk);
  fx.shape(updraftRing, {
    name: 'ring',
    space: 'ground',
    size: ringQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.55 : 0.12,
    alpha: 1,
    p: {
      radius: (u) => 0.74 + 0.055 * breath * breathe(u),
      width: (u) => rimBase + 0.024 * breath * breathe(u),
      inner: (u) => 0.45 + 0.032 * breath * breathe(u),
      arcW: arcBase,
      vanes: 3,
      turn: calm ? 0 : 1,
      bloom: soft ? 0.9 : 0,
    },
    close: { size: closeRing },
  });

  // ---- 2. Soft column sheen (soft-light themes only; flat themes stay crisp without translucent curtains).
  if (soft) {
    fx.shape(updraftColumn, {
      name: 'sheen',
      pos: [0, H * 0.5],
      size: [W * 1.14, H * 0.53],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: 0.62,
      alpha: (u) => 0.24 + 0.11 * breath * breathe(u),
      p: {
        cycles: calm ? 1 : lift >= 1.25 ? 2 : 1,
        sway: calm ? 0.15 : 0.35 + 0.4 * fx.p.twist,
        sheen: 1,
      },
      close: { alpha: keys([0, 1], [0.66, 0]) },
    });
  }

  // ---- 3. Faint spiral wind streaks rising slowly up the column, fading/tapering near the top.
  // Each ribbon wraps v = (u + phase) % 1 where width is 0 at both v = 0 and v = 1, so the 2 s loop is seamless
  // at every lift speed and never draws a pop or jump line. On stop, close.size thins them cleanly to nothing.
  const rawStreaks = Math.round(fx.p.streaks);
  const streakCount = calm ? Math.max(2, Math.round(rawStreaks * 0.55)) : rawStreaks;
  const twistTurns = calm ? fx.p.twist * 0.25 : fx.p.twist;
  const climbExp = 0.55 + 0.6 * lift;
  const segLen = Math.min(0.54, 0.34 + 0.11 * lift);
  const baseWidth = (soft ? 0.165 : 0.14) * Math.sqrt(Math.max(0.6, W));
  // Thin solidly to width 0 over 0..0.6 of the release (no flat-theme ghosts), then drop alpha to 0 once already invisible
  // so no zero-width vertices remain on the final frame.
  const thinClose = { size: keys([0, 1], [0.6, 0]), alpha: keys([0, 1], [0.6, 1], [0.62, 0]) };
  const streakAlpha = soft ? 0.74 : 1;

  for (let i = 0; i < streakCount; i += 1) {
    const phase = i / streakCount;
    const baseAngle = (i / streakCount) * TAU + fx.rand.next() * 0.5;
    const radialScale = 0.74 + (i % 3) * 0.14;
    // Alternate analogous primary/secondary streaks and pure accent streaks so all three roles read clearly
    // with zero complementary mud on light or flat themes.
    const streakColor: readonly Role[] = i % 2 === 0 ? ['secondary', 'primary', 'core'] : ['accent', 'accent'];

    fx.ribbon({
      name: 'streaks',
      segments: 24,
      color: streakColor,
      alpha: streakAlpha,
      glow: soft ? 0.78 : 0.12,
      taper: (s) => Math.sin(s * Math.PI) ** 0.7,
      width: (u) => {
        const v = (u + phase) % 1;
        if (v <= 0.02 || v >= 0.98) return 0;
        const env = v < 0.15
          ? ease.out((v - 0.02) / 0.13)
          : v > 0.7
            ? 1 - ease.in((v - 0.7) / 0.28)
            : 1;
        return baseWidth * env;
      },
      path: (s, u) => {
        const v = (u + phase) % 1;
        // Position along the rising arc from tail (s=0) to head (s=1), clamped smoothly inside [0, 1].
        const t = Math.max(0, Math.min(1, v - (1 - s) * segLen));
        const climb = 1 - (1 - t) ** climbExp;
        const yBase = 0.04 * H + 0.96 * H * climb;
        // Slight outward flare near the top so the air column opens gently as it dissipates.
        const r = W * radialScale * (0.86 + 0.3 * climb * climb);
        const ang = baseAngle + twistTurns * TAU * climb;
        const x = Math.cos(ang) * r;
        // Subtle vertical ellipse tilt matches the ground ring's perspective.
        const y = yBase + Math.sin(ang) * r * 0.15;
        return [x, y];
      },
      close: thinClose,
    });
  }

  // ---- Physics for buoyant rising leaves and motes.
  // Real negative gravity (buoyancy) drives most of the lift so Styling.gravity and Styling.wind act authentically.
  const drag = 0.35 + 0.65 * lift;
  const buoy = 0.66 * H * lift;
  const launchMin = 0.14 * H * lift;
  const launchMax = 0.23 * H * lift;
  const shrinkOut = { size: keys([0, 1], [0.28, 0]) };
  const riseSize = keys([0, 0.22], [0.14, 1], [0.76, 0.85], [1, 0.12]);
  const riseAlpha = fade(0.1, 0.3);

  // ---- 4. Light leaves / feathers floating up inside the column, turning, and drifting out at the top.
  const leafRate = fx.p.leaves * n;
  if (leafRate > 0) {
    fx.sprites({
      name: 'leaves',
      sprite: 'petal',
      rate: leafRate * 0.7,
      life: [1.3, PERIOD],
      from: { shape: 'box', w: W * 1.35, h: 0.35, at: [0, 0.2] },
      dir: UP,
      spread: 0.44,
      speed: [launchMin, launchMax],
      gravity: -buoy,
      drag,
      wobble: { amp: (calm ? 0.1 : 0.24) * W, freq: calm ? 0.6 : 1.05 },
      size: [0.09, 0.145],
      aspect: [1.5, 2.0],
      sizeOver: riseSize,
      rot: [0, TAU],
      spin: calm ? [-0.5, 0.5] : [-2.6, 2.6],
      color: ['accent', 'accent'],
      alpha: soft ? 0.94 : 1,
      alphaOver: riseAlpha,
      glow: soft ? 0.58 : 0.1,
      close: shrinkOut,
    });

    // Leaves drifting gently outward at the top of the column as the updraft disperses.
    fx.sprites({
      name: 'leaves',
      sprite: 'petal',
      rate: leafRate * 0.3,
      life: [0.65, 1],
      from: { shape: 'ring', r: W * 0.72, at: [0, H * 0.78] },
      dir: UP,
      spread: 1.55,
      speed: [0.42 * lift, 0.9 * lift],
      gravity: -0.32 * lift,
      drag: 1.35,
      wobble: { amp: (calm ? 0.08 : 0.18) * W, freq: calm ? 0.7 : 1.25 },
      size: [0.082, 0.13],
      aspect: [1.45, 1.9],
      sizeOver: keys([0, 0.35], [0.18, 1], [0.72, 0.8], [1, 0.1]),
      rot: [0, TAU],
      spin: calm ? [-0.5, 0.5] : [-3, 3],
      color: ['accent', 'accent'],
      alpha: soft ? 0.9 : 1,
      alphaOver: fade(0.14, 0.38),
      glow: soft ? 0.52 : 0.1,
      close: shrinkOut,
    });

    // On stop: suspended leaves lose their upward lift and flutter gently downward, ending cleanly before release.
    fx.sprites({
      name: 'leaves',
      when: 'stop',
      sprite: 'petal',
      count: Math.max(4, Math.round(leafRate * 0.75)),
      emit: 0.06,
      life: [0.36, RELEASE * 0.72],
      from: { shape: 'box', w: W * 1.55, h: H * 0.72, at: [0, H * 0.52] },
      dir: -UP,
      spread: 1.35,
      speed: [0.18, 0.55],
      gravity: 2.0,
      drag: 1.5,
      wobble: { amp: (calm ? 0.08 : 0.2) * W, freq: calm ? 0.7 : 1.5 },
      size: [0.085, 0.135],
      aspect: [1.45, 1.9],
      sizeOver: keys([0, 0.5], [0.16, 1], [0.62, 0.78], [0.92, 0], [1, 0]),
      rot: [0, TAU],
      spin: calm ? [-0.5, 0.5] : [-2.4, 2.4],
      color: ['accent', 'accent'],
      alpha: soft ? 0.92 : 1,
      alphaOver: fade(0.06, 0.26),
      glow: soft ? 0.52 : 0.1,
    });
  }

  // ---- 5. Buoyant air motes floating up inside the column and drifting out at the top.
  const moteRate = fx.p.motes * n;
  fx.sprites({
    name: 'motes',
    sprite: 'mote',
    rate: moteRate * 0.78,
    life: [1.2, PERIOD],
    from: { shape: 'box', w: W * 1.48, h: 0.4, at: [0, 0.18] },
    dir: UP,
    spread: 0.5,
    speed: [launchMin * 0.95, launchMax * 1.05],
    gravity: -buoy * 0.96,
    drag,
    wobble: { amp: (calm ? 0.08 : 0.2) * W, freq: calm ? 0.7 : 1.2 },
    size: [0.07, 0.12],
    sizeOver: riseSize,
    color: ['core', 'primary', 'secondary'],
    alpha: soft ? 0.92 : 1,
    alphaOver: riseAlpha,
    glow: soft ? 0.9 : 0.15,
    close: shrinkOut,
  });

  // Top-of-column motes drifting outward as the rising air spills out.
  fx.sprites({
    name: 'motes',
    sprite: 'mote',
    rate: moteRate * 0.22,
    life: [0.6, 1],
    from: { shape: 'ring', r: W * 0.78, at: [0, H * 0.82] },
    dir: UP,
    spread: 1.65,
    speed: [0.45 * lift, 0.95 * lift],
    gravity: -0.25 * lift,
    drag: 1.4,
    wobble: { amp: (calm ? 0.06 : 0.14) * W, freq: calm ? 0.7 : 1.3 },
    size: [0.06, 0.1],
    sizeOver: keys([0, 0.35], [0.2, 1], [0.75, 0.8], [1, 0.1]),
    color: ['primary', 'secondary'],
    alpha: soft ? 0.88 : 1,
    alphaOver: fade(0.12, 0.36),
    glow: soft ? 0.85 : 0.15,
    close: shrinkOut,
  });

  // On stop: suspended motes drift gently down as the rising air dies out, clearing cleanly before release ends.
  fx.sprites({
    name: 'motes',
    when: 'stop',
    sprite: 'mote',
    count: Math.max(6, Math.round(moteRate * 0.8)),
    emit: 0.06,
    life: [0.34, RELEASE * 0.72],
    from: { shape: 'box', w: W * 1.65, h: H * 0.75, at: [0, H * 0.5] },
    dir: -UP,
    spread: 1.3,
    speed: [0.2, 0.58],
    gravity: 2.2,
    drag: 1.45,
    wobble: { amp: (calm ? 0.07 : 0.16) * W, freq: calm ? 0.7 : 1.4 },
    size: [0.065, 0.105],
    sizeOver: keys([0, 0.45], [0.16, 1], [0.62, 0.78], [0.92, 0], [1, 0]),
    color: ['core', 'primary', 'secondary'],
    alpha: soft ? 0.9 : 1,
    alphaOver: fade(0.06, 0.26),
    glow: soft ? 0.85 : 0.15,
  });

  // ---- 6. Ambient light near the lower column, breathing with the floor ring.
  fx.light({
    name: 'light',
    pos: [0, H * 0.22],
    color: 'primary',
    intensity: (u) => 0.45 + 0.28 * breath * breathe(u),
    radius: W * 2.4 + 1.4,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // ---- Sound: steady rushing air while active, soft settling exhale on stop.
  fx.sound('whoosh', {
    loop: true,
    volume: Math.min(1, 0.38 + 0.24 * lift),
    pitch: 0.78 + 0.18 * lift,
  });
  fx.sound('sweep', {
    when: 'stop',
    volume: 0.3,
    pitch: 0.65,
  });
}

export default defineEffect({
  id: 'wind.updraft',
  title: 'Updraft',
  category: 'wind',
  use: 'A steady column of rising air that lifts characters, gliders or light objects: place it on the floor at the base of a jump vent, thermal or wind spell and stop it when the draft ends.',
  find: {
    en: ['updraft', 'wind column', 'air current', 'thermal', 'jump vent', 'wind lift', 'rising wind', 'breeze', 'levitate'],
    zh: ['上升气流', '风柱', '热气流', '风口', '升力风', '御风', '浮空风'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.03,
  extent: 3.5,
  center: [0, 1.95],
  extentMax: 6.2,
  elemental: true,
  params: {
    height: { default: 4, min: 2.2, max: 6, about: 'Height of the rising air column in units; 4 lifts a character well above the floor.' },
    width: { default: 1.15, min: 0.6, max: 2.1, about: 'Radius of the floor ring and rising column in units.' },
    lift: { default: 1, min: 0.55, max: 1.65, about: 'How briskly the spiral streaks, leaves and motes rise through the column.' },
    streaks: { default: 5, min: 2, max: 8, about: 'Number of spiral air streaks climbing around the column; rounded to a whole number.' },
    twist: { default: 0.75, min: 0.15, max: 1.35, about: 'How far each air streak winds around the column as it rises, in turns.' },
    leaves: { default: 9, min: 0, max: 24, about: 'Light leaves or feathers floating up and drifting out at the top per second; 0 for none.' },
    motes: { default: 12, min: 2, max: 30, about: 'Buoyant air motes rising inside the column per second.' },
    breath: { default: 1, min: 0, max: 2.2, about: 'How deeply the floor ring and column sheen breathe over each 2 s loop; 0 holds them steady.' },
  },
  variants: {
    thermal: {
      about: 'A warm desert thermal: golden-orange air currents rising tall and slow with sparse leaves and a deeply breathing ring.',
      colors: ['#ffb347', '#e85d1a', '#fff1a8'],
      speed: 0.85,
      params: { height: 5.2, lift: 0.75, twist: 0.45, leaves: 4, breath: 1.8 },
    },
    gale: {
      about: 'A brisk magic gale: many tightly coiled cyan streaks whipping up fast with a lively flurry of leaves and motes.',
      colors: ['#4af2ff', '#1e88e5', '#c4ff61'],
      volume: 1.25,
      params: { lift: 1.5, streaks: 7, twist: 1.2, leaves: 20, motes: 24 },
    },
    blossom: {
      about: 'A springtime breeze: rose-pink petals drifting leisurely up a wide column with gentle streaks and no floor sheen.',
      colors: ['#ff8fb8', '#c8508c', '#ffe3ef'],
      params: { width: 1.65, lift: 0.72, streaks: 3, twist: 0.5, leaves: 22, motes: 6 },
      parts: { sheen: { off: true } },
    },
    vent: {
      about: 'A compact steam-vent updraft: a tight, straight-rising column of pale air with brisk lift and no floating leaves.',
      colors: ['#d6f0ff', '#6c9ec4', '#ffffff'],
      params: { height: 3.2, width: 0.72, lift: 1.4, twist: 0.2, leaves: 0, motes: 22 },
    },
    arcane: {
      about: 'A mystical levitation shaft: violet and gold currents with a wide glowing floor ring and dense rising motes.',
      colors: ['#9b6bff', '#4a23b8', '#ffd859'],
      glow: 1.35,
      params: { height: 4.8, width: 1.35, streaks: 5, twist: 0.95, breath: 1.5, motes: 20 },
      parts: { ring: { size: 1.15 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
