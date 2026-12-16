import { bump, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { causticNet } from '../../shapes/ambient-tropical-islands.ts';

type Params = 'cells' | 'drift' | 'swing' | 'line' | 'brightness' | 'size' | 'fine' | 'glints' | 'swell';

/** One loop. 3 s is a whole number of drawings at both 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 3;
const RELEASE = 0.6;
/** Margin of the quad left clear at the rim, so the organic edge ripples stay inside the quad. */
const MARGIN = 0.22;
/** Seconds the opening takes: layers grow in once with orbits=0, then the looping layers start cleanly at U=0. */
const OPEN = 0.3;

/** Both versions share one builder; `calm` is the reduced-motion one: the net breathes gently without glints. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.size;
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const orbits = calm ? 1 : Math.max(1, Math.round(fx.p.drift));
  const swing = fx.p.swing * (calm ? 0.25 : 1);
  const g = fx.p.brightness;
  // Hard-edged themes draw chunkier lines and have no soft glow, so they get slightly fewer cells and bolder lines.
  const cells = fx.p.cells * (flat ? 0.72 : 1);
  const line = fx.p.line * (flat ? 1.05 : 1) * (chunk > 1 ? 1.08 : 1);
  const end = { size: keys([0, 1], [0.16, 0.5], [0.38, 0]), alpha: fall(0.15, ease.out) };
  const poolAlpha = flat ? 0.72 : 0.42 + 0.1 * Math.min(g, 1.8);
  const poolP = { cells: Math.max(2.6, cells * 0.7), swing, orbits, width: line, wave: fx.p.swell, gain: g, margin: MARGIN, mode: 1 };
  const poolOpenP = { ...poolP, orbits: 0 };
  const netP = { cells, swing, orbits, width: line, wave: fx.p.swell, gain: g, margin: MARGIN, mode: 0 };
  const netOpenP = { ...netP, orbits: 0 };
  const fineP = {
    cells: cells * (flat ? 1.05 : 1.85), swing, orbits, width: line * (flat ? 0.65 : 0.72), wave: fx.p.swell,
    gain: g * 0.85, margin: MARGIN + 0.04, mode: 0,
  };
  const fineOpenP = { ...fineP, orbits: 0 };
  const fineAlpha = flat ? Math.min(1, 0.45 + 0.55 * fx.p.fine) : Math.min(1, fx.p.fine);

  // ---- Opening grow-in (orbits=0 matches the looping layers at U=0 with no jump).
  // Depth order: dappled lagoon floor (pool) -> deeper cross-web (fineNet) -> main bright web (net) -> glints.
  fx.shape(causticNet, {
    name: 'pool', loop: false, dur: OPEN, space: 'ground', size: (u) => R * 1.04 * ease.out(u), rot: () => 0,
    color: 'secondary', color2: 'primary', glow: 0.45, alpha: poolAlpha, p: poolOpenP,
  });
  if (fx.p.fine > 0.02) {
    fx.shape(causticNet, {
      name: 'fineNet', loop: false, dur: OPEN, space: 'ground', size: (u) => R * (flat ? 0.94 : 1) * ease.out(u), rot: () => 0.58,
      color: 'secondary', color2: 'secondary', color3: 'accent', glow: 0.65, alpha: fineAlpha, p: fineOpenP,
    });
  }
  fx.shape(causticNet, {
    name: 'net', loop: false, dur: OPEN, space: 'ground', size: (u) => R * ease.out(u), rot: () => 0,
    color: 'core', color2: 'primary', color3: 'accent', glow: 0.85, p: netOpenP,
  });

  // ---- Sunlit dappled floor pool under the caustic filaments.
  fx.shape(causticNet, {
    name: 'pool', at: OPEN, space: 'ground', size: R * 1.04, rot: () => 0,
    color: 'secondary', color2: 'primary', glow: 0.45, alpha: poolAlpha, close: end, p: poolP,
  });

  // ---- Second finer refracted net crossing behind the main web, carrying secondary and accent light.
  if (fx.p.fine > 0.02) {
    fx.shape(causticNet, {
      name: 'fineNet', at: OPEN, space: 'ground', size: R * (flat ? 0.94 : 1), rot: () => 0.58,
      color: 'secondary', color2: 'secondary', color3: 'accent', glow: 0.65, close: end, alpha: fineAlpha, p: fineP,
    });
  }

  // ---- Main bright caustic net: hot core, coloured body and accent fringe with brighter junction cusps.
  fx.shape(causticNet, {
    name: 'net', at: OPEN, space: 'ground', size: R, rot: () => 0,
    color: 'core', color2: 'primary', color3: 'accent', glow: 0.85, close: end, p: netP,
  });

  // ---- Specular sun glints flashing where filaments cross; max life 1 s divides the 3 s period cleanly.
  fx.sprites({
    name: 'glints', space: 'ground', flat: true, sprite: 'flare', rate: calm ? 0 : fx.p.glints * fx.intensity, life: [0.5, 1],
    from: { shape: 'disc', r: R * 0.72 }, speed: 0, size: [0.08, 0.16],
    sizeOver: keys([0, 0], [0.22, 1], [0.65, 0.85], [1, 0]),
    alphaOver: flat ? keys([0, 0], [0.12, 1], [0.78, 1], [0.92, 0]) : bump(0.4),
    spin: [-1, 1], color: ['core', 'accent'], glow: 1, close: { size: keys([0, 1], [0.3, 0]) },
  });

  fx.sound('rain', { loop: true, volume: 0.2 });
}

export default defineEffect({
  id: 'ambient.tropical-islands',
  title: 'Lagoon caustics',
  category: 'ambient',
  kind: 'lightcast',
  objects: [],
  use: 'Sunlight through rippling shallow water draws a drifting bright net on a pale lagoon floor. Lay it on the ground under a pool, pier or shallows and stop it when the scene changes.',
  find: {
    en: ['caustics', 'lagoon', 'water light', 'sunlight on sand', 'light ripples', 'pool light', 'shallow water', 'underwater light net'],
    zh: ['焦散', '水光', '潟湖', '浅水', '水底光影', '热带海岛'],
  },
  events: ['ambient.fireflies', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.4,
  extentMax: 3.7,
  source: 'tropical-islands/caustic-net-dance',
  params: {
    cells: { default: 5, min: 3, max: 9, about: 'Cells of the net across its width: 3 is a few big ones, 9 a fine web.' },
    drift: { default: 1, min: 1, max: 3, about: 'Times the cells swing round their orbits in every 3 s loop; 3 is a lively shimmer. Rounded to a whole number.' },
    swing: { default: 0.12, min: 0.05, max: 0.2, about: 'How far the cells swell and shrink as they swing: 0.05 a gentle ripple, 0.2 a restless net.' },
    line: { default: 0.07, min: 0.03, max: 0.14, about: 'Thickness of the bright lines, in cells.' },
    brightness: { default: 1, min: 0.5, max: 1.6, about: 'How bright the net is: its lines, their glow and the pool under them.' },
    size: { default: 2.2, min: 1.5, max: 3.4, about: 'Half the width of the patch of floor the net covers, in units.' },
    fine: { default: 0.7, min: 0, max: 1, about: 'Strength of the finer second net laid across the first; 0 for none.' },
    glints: { default: 8, min: 0, max: 20, about: 'Glints flashing on the net every second; 0 for none.' },
    swell: { default: 1, min: 0, max: 3, about: 'How far a wave seems to cross the net: 0 swells all cells together, 3 sends several waves over it.' },
  },
  variants: {
    midday: {
      about: 'Hard noon light: a fine, fast, razor-bright web with plenty of glints.',
      colors: ['#fff6c0', '#6fe8ff', '#ffe9a0'], params: { cells: 8, line: 0.05, brightness: 1.5, drift: 2, glints: 16 },
    },
    dusk: {
      about: 'Low amber light: big slow cells in warm gold and rose.',
      colors: ['#ff9a4d', '#ff5e7a', '#ffd9a0'], params: { cells: 3.5, swing: 0.2, drift: 1, brightness: 0.8, fine: 0.3 }, speed: 0.8,
    },
    deepwater: {
      about: 'A dim, wide blue net seen through deeper water, with no glints.',
      colors: ['#2e7bff', '#1738a8', '#7fc0ff'], params: { size: 3, line: 0.11, brightness: 0.7, glints: 0, swell: 2 }, speed: 0.7,
    },
    mini: {
      about: 'A small patch for a puddle or a bowl of water, with a still, simple net.',
      params: { size: 1.5, cells: 4, fine: 0, glints: 3 }, scale: 0.8,
    },
    bare: {
      about: 'Only the bright net: no pool of light under it and no glints.',
      parts: { pool: { off: true }, glints: { off: true } }, params: { fine: 0.4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
