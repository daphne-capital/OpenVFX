import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { basaltHexWall, courtyardHexGrid } from '../../shapes/shield-firewall-lattice-flare.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'cellCount'
  | 'riseSpeed'
  | 'cellGlow'
  | 'wallWidth'
  | 'wallHeight'
  | 'seamWidth'
  | 'sparks'
  | 'motes';

const UP = Math.PI / 2;
const DURATION = 2.0;
// Quad safety margin around the lock wave ring so soft halos never clip into square edges.
const RING_ROOM = 1.18;

/** Shared builder for full and reduced-motion versions (`calm` reduces stagger, jitter and camera punch). */
function make(fx: Fx<Params>, calm: boolean): void {
  const cells = Math.round(fx.p.cellCount);
  const riseSpeed = fx.p.riseSpeed;
  const cellGlow = fx.p.cellGlow;
  const W = fx.p.wallWidth;
  const H = fx.p.wallHeight;
  const seamW = fx.p.seamWidth;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Rise timing: faster riseSpeed completes the basalt wave sooner, holding the locked wall longer before shutdown.
  const riseSpan = 0.56 / riseSpeed;
  const wallStart = 0.04;
  // Moment the central and flanking columns finish locking together across the courtyard.
  const lockAt = Math.min(1.02, wallStart + riseSpan * 0.78);
  const wallDur = 1.84;

  // Quad framing: courtyard floor sits at y = 0, columns push upward to y ≈ H with room for caps and glow.
  const wallPosY = H * 0.44;
  const wallHalfW = W * 1.14;
  const wallHalfH = H * 0.72 + 0.34;

  // ---- 1. Courtyard flat hexagonal grid: wakes up first on the floor, pulses outward, then retracts cleanly.
  const gridDur = 1.78;
  const gridReveal = (u: number): number => {
    const t = u * gridDur;
    const revDur = Math.min(0.45, riseSpan * 0.65);
    return 1.25 * ease.outCubic(Math.min(1, t / Math.max(revDur, 0.12)));
  };
  const gridRetract = (u: number): number => {
    const t = u * gridDur;
    if (t < 1.36) return 0;
    return ease.in(Math.min(1, (t - 1.36) / (gridDur - 1.36)));
  };
  const gridWave = (u: number): number => {
    const t = u * gridDur;
    return (t / Math.max(riseSpan * 1.15, 0.35)) * 1.35;
  };
  fx.shape(courtyardHexGrid, {
    name: 'grid',
    space: 'ground',
    at: 0,
    dur: gridDur,
    pos: [0, 0],
    size: [W * 1.16, W * 0.80],
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? Math.min(1, 0.52 * cellGlow) : 0.25,
    alpha: flat ? 1 : keys([0, 0], [0.06, 0.92], [0.76, 0.88], [0.96, 0.28], [1, 0]),
    p: {
      cells: Math.max(4, cells + 1),
      reveal: gridReveal,
      retract: gridRetract,
      wave: gridWave,
      line: chunk * (pix ? 1.15 : 1) * (0.75 + 0.35 * seamW),
      glow: cellGlow,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Courtyard lock-in wave ring (`flare`, ground layer drawn under the columns so the wall rises out of it).
  const flareDur = 0.44;
  if (flat) {
    fx.shape(solidRing, {
      name: 'flare',
      space: 'ground',
      at: lockAt,
      dur: flareDur,
      pos: [0, 0],
      size: [W * 1.22, W * 0.84],
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0,
      p: {
        radius: ramp(0.42, 0.98, ease.outCubic),
        width: ramp(0.088 * chunk * (0.7 + 0.35 * cellGlow), 0, ease.out),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'flare',
      space: 'ground',
      at: lockAt,
      dur: flareDur,
      pos: [0, 0],
      size: [W * 1.20 * RING_ROOM, W * 0.82 * RING_ROOM],
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.9,
      alpha: keys([0, 0], [0.12, Math.min(0.85, 0.62 * cellGlow)], [0.55, 0.32], [1, 0]),
      p: {
        radius: ramp(0.28 / RING_ROOM, 0.95 / RING_ROOM, ease.outCubic),
        width: ramp(0.10 / RING_ROOM, 0.025 / RING_ROOM, ease.out),
        bloom: Math.min(1.4, 0.78 * cellGlow),
      },
    });
  }

  // ---- 3 & 4. Rising basalt hexagonal columns (`columns`) + occluded bright interlocking seams (`seams`).
  // Columns retract from 1.38s to 1.72s; seams stay brightly lit a beat longer (retracting 1.45s to 1.79s)
  // so the lit seams are the last signature of the standing wall before clearing cleanly before duration ends.
  const wallAge = (u: number): number => u * wallDur;
  const colRetract = (u: number): number => {
    const t = wallStart + u * wallDur;
    if (t < 1.38) return 0;
    return Math.min(1, (t - 1.38) / 0.34);
  };
  const seamRetract = (u: number): number => {
    const t = wallStart + u * wallDur;
    if (t < 1.45) return 0;
    return Math.min(1, (t - 1.45) / 0.34);
  };
  // Standing seam shimmer sweeps left-to-right once the wall stands (disabled in reduced motion).
  const seamSweep = (u: number): number => {
    if (calm) return -2;
    const t = wallStart + u * wallDur;
    const sStart = lockAt + 0.08;
    const sDur = 0.52;
    if (t < sStart || t > sStart + sDur) return -2;
    return -1.0 + 2.0 * ease.inOut((t - sStart) / sDur);
  };

  const sharedWall = {
    cells,
    age: wallAge,
    riseSpan,
    retract: colRetract,
    seamRetract,
    seam: seamW,
    glow: cellGlow,
    sweep: seamSweep,
    solid: flat ? 1 : 0,
    chunk,
    calm: calm ? 1 : 0,
  };

  fx.shape(basaltHexWall, {
    name: 'columns',
    at: wallStart,
    dur: wallDur,
    pos: [0, wallPosY],
    size: [wallHalfW, wallHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? Math.min(0.45, 0.18 * cellGlow) : 0.08,
    alpha: 1,
    p: { ...sharedWall, mode: 0 },
  });

  fx.shape(basaltHexWall, {
    name: 'seams',
    at: wallStart,
    dur: wallDur,
    pos: [0, wallPosY],
    size: [wallHalfW, wallHalfH],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? Math.min(0.95, 0.72 * cellGlow) : 0.35,
    alpha: 1,
    p: { ...sharedWall, mode: 1 },
  });

  // Soft themes also receive a restrained crest bloom right as the barrier locks.
  if (soft) {
    fx.shape(glow, {
      name: 'flare',
      at: lockAt - 0.02,
      dur: 0.44,
      pos: [0, H * 0.64],
      size: [W * 1.10, H * 0.52],
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: 0.9,
      alpha: keys([0, 0], [0.16, Math.min(0.42, 0.24 * cellGlow)], [0.65, 0.10], [1, 0]),
      p: { radius: 1, power: 2.3 },
    });
  }

  // ---- 5. Seam-lock sparks: bright sparks snapping off the locking hexagonal joints, arching out and falling
  // under real downward gravity so a game's gravity, wind and floor options all move and bounce them.
  const sparkAt = Math.min(0.76, wallStart + riseSpan * 0.42);
  const sparkEmit = Math.min(0.44, riseSpan * 0.72);
  fx.sprites({
    name: 'sparks',
    sprite: 'spark',
    at: sparkAt,
    count: fx.p.sparks * k,
    emit: sparkEmit,
    life: [0.34, 0.58],
    from: { shape: 'box', w: W * 1.5, h: H * 0.58, at: [0, H * 0.56] },
    dir: UP,
    spread: calm ? 0.95 : 2.15,
    speed: calm ? [1.1, 2.0] : [2.1, 4.1],
    gravity: 5.8,
    drag: 1.85,
    size: [0.068, 0.115],
    aspect: pix ? [1.25, 2.0] : [2.2, 4.0],
    rot: 'velocity',
    sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.75, 0.7], [1, 0]) : fall(0.35),
    alphaOver: pix ? undefined : fade(0.05, 0.38),
    color: ['core', 'accent', 'primary'],
    glow: soft ? 1 : 0.45,
  });

  // ---- 6. Rising courtyard motes: pale hexagonal-grid motes lifting upward with buoyant negative gravity.
  fx.sprites({
    name: 'motes',
    sprite: 'mote',
    at: 0.05,
    count: fx.p.motes * k,
    emit: Math.min(0.68, riseSpan * 0.98),
    life: [0.52, 0.90],
    from: { shape: 'box', w: W * 1.58, h: 0.30, at: [0, 0.08] },
    dir: UP,
    spread: calm ? 0.18 : 0.42,
    speed: calm ? [0.55, 1.05] : [0.80, 1.65],
    gravity: -1.65,
    drag: 0.6,
    size: [0.072, 0.12],
    sizeOver: pix ? keys([0, 0.3], [0.15, 1], [0.72, 0.75], [1, 0]) : bump(0.28),
    alphaOver: pix ? undefined : fade(0.12, 0.38),
    wobble: calm ? undefined : { amp: 0.08, freq: 1.4 },
    color: ['core', 'primary', 'secondary'],
    glow: soft ? 0.95 : 0.35,
  });

  // ---- 7. Dynamic courtyard light illuminating the floor and barrier as it rises, locks and cools.
  fx.light({
    name: 'light',
    at: 0,
    dur: 1.88,
    pos: [0, H * 0.45],
    color: 'primary',
    intensity: keys(
      [0, 0],
      [0.08, 0.75 * cellGlow],
      [Math.min(0.62, lockAt / 1.88), 1.45 * cellGlow],
      [0.74, 0.9 * cellGlow],
      [1, 0],
    ),
    radius: W * 2.2 + 1.5,
  });

  // ---- Sound & camera feel.
  fx.sound('rise', { at: 0.02, pitch: 0.86 + 0.16 * riseSpeed, volume: 0.72 });
  fx.sound('shield', { at: lockAt, pitch: 1.04, volume: 0.9 });
  fx.sound('sparkle', { at: lockAt + 0.04, pitch: 1.18, volume: 0.45 });
  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.07 });
    fx.feel({ at: lockAt, shake: 0.14, zoom: 0.02 });
  }
}

export default defineEffect({
  id: 'shield.firewall-lattice-flare',
  title: 'Firewall Lattice Flare',
  category: 'shield',
  kind: 'wave',
  objects: ['columns', 'grid'],
  source: 'firewall-lattice-flare/basalt-column-hexwall-assembly',
  use: 'A hexagonal basalt firewall rises cell by cell from a flat courtyard grid, locks together with bright glowing seams, holds briefly and powers down.',
  find: {
    en: [
      'firewall',
      'hex wall',
      'basalt barrier',
      'lattice shield',
      'cyber barrier',
      'hexagonal wall',
      'energy barricade',
      'firewall lattice flare',
    ],
    zh: ['防火墙', '六边形护盾', '能量壁垒', '晶格屏障', '玄武岩护墙'],
  },
  events: ['shield.hit', 'hit.blocked', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.9,
  center: [0, 0.7],
  // At wallWidth 3.4 and wallHeight 3.0 together, the courtyard lock ring reaches ~4.75 units horizontally and columns ~3.85 vertically.
  extentMax: 4.9,
  elemental: true,
  params: {
    cellCount: {
      default: 7,
      min: 4,
      max: 11,
      about: 'Number of hexagonal basalt columns across the middle row of the barrier; rounded to a whole number.',
    },
    riseSpeed: {
      default: 1,
      min: 0.6,
      max: 1.8,
      about: 'How fast the hexagonal cells push up from the courtyard grid and lock into their neighbours.',
    },
    cellGlow: {
      default: 1,
      min: 0.35,
      max: 1.9,
      about: 'Brightness and bloom of the lit hex faces, courtyard pulse and glowing interlock seams.',
    },
    wallWidth: {
      default: 2.2,
      min: 1.2,
      max: 3.4,
      about: 'Half-width of the hexagonal barrier across the courtyard, in units.',
    },
    wallHeight: {
      default: 1.9,
      min: 1.0,
      max: 3.0,
      about: 'Height the tallest central basalt columns reach above the grid, in units.',
    },
    seamWidth: {
      default: 1,
      min: 0.5,
      max: 2.0,
      about: 'Thickness of the bright interlocking seams between neighbouring hexagonal cells.',
    },
    sparks: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Sparks snapping off the seams as adjacent columns lock together; 0 for none.',
    },
    motes: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Light motes rising from the flat courtyard grid beneath the wall; 0 for none.',
    },
  },
  variants: {
    obsidian: {
      about: 'Dark volcanic basalt columns with molten amber seams and heavy sparks, for a magma or earth barricade.',
      colors: ['#5a4566', '#2b1e36', '#ff8c2b', '#fff0b8'],
      params: { cellCount: 5, wallHeight: 2.35, seamWidth: 1.5, cellGlow: 1.35, sparks: 32 },
      pitch: 0.78,
      shake: 1.4,
    },
    cyberIce: {
      about: 'A wide, dense cyan-white lattice that snaps up rapidly with razor-thin glowing seams and brisk motes.',
      colors: ['#63eaff', '#1d7db8', '#d6fbff', '#ffffff'],
      params: { cellCount: 10, wallWidth: 2.85, riseSpeed: 1.6, seamWidth: 0.7, cellGlow: 1.5, motes: 24 },
      pitch: 1.25,
    },
    aegis: {
      about: 'A towering golden sanctuary bastion with broad radiant seams and gentle rising motes.',
      colors: ['#ffcf4a', '#b86d14', '#ffe98a', '#fffbe6'],
      params: { wallHeight: 2.7, cellCount: 6, seamWidth: 1.65, sparks: 8, motes: 28 },
      speed: 0.85,
    },
    holoWire: {
      about: 'A holographic wireframe firewall showing only the courtyard grid and glowing hex seams, with solid columns hidden.',
      colors: ['#38f2c8', '#0e8585', '#a6fff0'],
      params: { cellCount: 9, seamWidth: 1.35, sparks: 12 },
      parts: { columns: { off: true } },
      volume: 0.75,
      shake: 0.4,
    },
    compact: {
      about: 'A low, narrow tactical hex cover sized for a single doorway or character, with light sparks.',
      params: { wallWidth: 1.3, wallHeight: 1.15, cellCount: 5, sparks: 6, motes: 6 },
      volume: 0.7,
      shake: 0.5,
    },
    cityGrid: {
      about: 'A tall, dense cluster of dark architectural towers rising steadily from a glowing blueprint lattice grid with lit edges and gentle motes.',
      colors: ['#1e3f66', '#0c1d38', '#5ce4ff', '#ffe494'],
      params: {
        cellCount: 11,
        wallWidth: 2.65,
        wallHeight: 2.9,
        riseSpeed: 0.72,
        seamWidth: 0.85,
        cellGlow: 1.25,
        sparks: 0,
        motes: 22,
      },
      parts: {
        flare: { off: true },
        grid: { colors: ['#184e77', '#48e5ff', '#d6faff'] },
      },
      volume: 0.65,
      shake: 0.35,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
