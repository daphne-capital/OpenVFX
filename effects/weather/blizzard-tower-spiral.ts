import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { blizzardSwirl, frostTower } from '../../shapes/blizzard-tower.ts';

type Params = 'height' | 'radius' | 'towerWidth' | 'bands' | 'bandWidth' | 'pitch' | 'snow' | 'shards';

/** Two seconds: a whole number of drawings in every stepped theme (30 at 15 fps, 24 at 12 fps), so loops never stutter. */
const PERIOD = 2;
const ATTACK = 0.16;
/** Seconds the blizzard takes to unwind and scatter cleanly after stop(). */
const RELEASE = 0.75;
/** Vertical fraction of the tower quad occupied by the tower silhouette (leaves margin for ink and glow). */
const TOWER_FILL = 0.84;

/** Both normal and reduced-motion versions share one builder so they stay in sync. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.height;
  const hScale = H / 4.2;
  const towerW = fx.p.towerWidth;
  // Keep spiral clearance comfortably outside the tower walls even when towerWidth is large and radius is small.
  const R = Math.max(fx.p.radius, towerW * 1.48);
  const bandCount = Math.max(4, Math.round(fx.p.bands));
  const bandW = fx.p.bandWidth;
  const pitch = fx.p.pitch;
  const snowAmt = fx.p.snow;
  const shardAmt = fx.p.shards;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const phase = fx.rand.next();
  const cycles = calm ? 1 : 2;

  // Radius profile of the spiral envelope from base (h = 0) to spire tip (h = 1):
  // broad howling skirt at the bottom, sweeping wide past the battlements, tightening gracefully toward the spire.
  const spiralR = (h: number): number => {
    const hc = clamp01(h);
    const envelope = 1.16 - 0.08 * hc - 0.34 * hc * hc;
    return Math.max(towerW * 1.32, R * envelope);
  };

  const closeRibbon = { size: keys([0, 1], [0.58, 0]), alpha: keys([0, 1], [0.59, 1], [0.62, 0]) };
  const closeSprite = { size: keys([0, 1], [0.32, 0]) };
  const closeTower = {
    p: { scale: keys([0, 1], [0.28, 0.85], [0.56, 0]) },
    alpha: keys([0.54, 1], [0.56, 0]),
  };

  const backPaints: readonly (readonly Role[])[] = [
    ['secondary', 'primary', 'secondary'],
    ['secondary', 'primary', 'accent'],
  ];
  const frontPaints: readonly (readonly Role[])[] = [
    ['primary', 'core', 'accent'],
    ['accent', 'core', 'primary'],
    ['primary', 'accent', 'core'],
  ];

  // Helper to emit one helical blizzard ribbon sweeping behind (front = false) or across the front (front = true) of the tower.
  const addRibbon = (idx: number, front: boolean): void => {
    const halfCount = Math.max(2, Math.ceil(bandCount / 2));
    const slot = Math.floor(idx / 2);
    const frac = (slot + (front ? 0.35 : 0.1)) / halfCount;
    const hBase = 0.04 + frac * Math.max(0.18, 0.84 - pitch * 0.7);
    const offset = (idx * 0.31 + (front ? 0.5 : 0) + phase) % 1;
    const rMult = 0.92 + ((idx * 19) % 5) * 0.055;
    const thick = bandW * (front ? 1.06 : 0.88) * (0.85 + 0.3 * (1 - frac));
    const paint = front
      ? (frontPaints[slot % frontPaints.length] ?? frontPaints[0]!)
      : (backPaints[slot % backPaints.length] ?? backPaints[0]!);

    fx.ribbon({
      name: 'spiralBands',
      segments: 20,
      path: (s, u) => {
        const v = (u * cycles + offset) % 1;
        // Generous sweeping arc so multiple broad snow curtains wrap visibly around the tower at every moment.
        const wHead = ease.out(Math.min(1, v / 0.54));
        const wTail = ease.in(Math.max(0, (v - 0.46) / 0.54));
        const tArc = wTail + (wHead - wTail) * s;
        // Back arc sweeps right -> behind -> left (+pi/2 .. 3pi/2); front arc sweeps left -> front -> right (-pi/2 .. +pi/2).
        const ang = (front ? -Math.PI * 0.56 : Math.PI * 0.44) + tArc * Math.PI * 1.12;
        const hy = clamp01(hBase + tArc * pitch);
        const r = spiralR(hy) * rMult;
        return [r * Math.sin(ang), hy * H - r * 0.26 * Math.cos(ang)];
      },
      width: (u) => {
        const v = (u * cycles + offset) % 1;
        const env = Math.sin(v * Math.PI);
        return env < 0.02 ? 0 : thick * (env ** 0.58);
      },
      taper: (s) => Math.sin(s * Math.PI) ** 0.72,
      color: paint,
      alpha: flat ? 1 : (front ? 0.95 : 0.8),
      glow: front ? 0.84 : 0.48,
      close: closeRibbon,
    });
  };

  // ---- 1. Ground snowdrift swirl wrapping the tower's foot
  const baseQuadX = (R * 1.18) / 0.80;
  const baseQuadY = baseQuadX * 0.34;
  fx.shape(blizzardSwirl, {
    name: 'baseDrift',
    pos: [0, 0.06],
    size: [baseQuadX, baseQuadY],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.45,
    alpha: 1,
    p: { radius: 0.80, inner: Math.min(0.26, (towerW * 0.52) / Math.max(0.4, baseQuadX)), phase, calm: calm ? 1 : 0 },
    close: { size: keys([0, 1], [0.14, 1.08], [0.54, 0]) },
  });

  // ---- 2. Back helical blizzard bands passing behind the tower
  for (let i = 0; i < bandCount; i += 2) {
    addRibbon(i, false);
  }

  // ---- 3. Central frost-dusted watchtower (declared in objects so games can hide it with objects: false)
  const towerQuadHH = (H * 0.5) / TOWER_FILL;
  const towerQuadHW = towerW / 0.46;
  const tower = {
    name: 'tower',
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.35,
    close: closeTower,
  } as const;
  const masonry = { halfW: 0.46, phase, calm: calm ? 1 : 0 };
  // Start the repeating layer at full height. Offset its shimmer to keep the same clock as the storm.
  fx.shape(frostTower, {
    ...tower,
    at: ATTACK,
    pos: [0, H * 0.5],
    size: [towerQuadHW, towerQuadHH],
    p: { ...masonry, phase: phase + ATTACK / PERIOD },
  });
  // A one-time rise lets the centre follow the growing shaft, even on the first stepped drawing.
  const grow = (u: number) => Math.sqrt(ease.smooth(u));
  fx.shape(frostTower, {
    ...tower,
    loop: false,
    dur: ATTACK,
    pos: u => [0, H * 0.5 * grow(u)],
    size: [u => towerQuadHW * grow(u), u => towerQuadHH * grow(u)],
    alpha: u => u < 1 ? 1 : 0,
    p: { ...masonry, phase: u => phase + u * (ATTACK / PERIOD - 1) },
  });

  // ---- 4. Front helical blizzard bands sweeping across the front of the tower
  for (let i = 1; i < bandCount; i += 2) {
    addRibbon(i, true);
  }

  // ---- 5. Ground drift snow puffs kicked radially outward from the tower base (real downward gravity)
  const driftWeight = 0.55 + 0.45 * snowAmt;
  const kickSize = [0.14 * (0.75 + 0.25 * R), 0.24 * (0.75 + 0.25 * R)] as const;
  const kickOver = keys([0, 0.3], [0.22, 1], [0.74, 0.85], [1, 0]);
  fx.sprites({
    name: 'baseDrift',
    sprite: 'puff',
    rate: (calm ? 5 : 10) * driftWeight * fx.intensity,
    life: [0.45, 1.0],
    from: { shape: 'box', w: Math.max(0.35, towerW * 1.2), h: 0.16, at: [towerW * 0.9, 0.14] },
    dir: 0.34,
    spread: 0.42,
    speed: [1.3 * (0.7 + 0.3 * R), 2.5 * (0.7 + 0.3 * R)],
    gravity: 4.4,
    drag: 2.3,
    size: kickSize,
    sizeOver: kickOver,
    alphaOver: fade(0.08, 0.3),
    color: ['core', 'primary', 'secondary'],
    glow: 0.35,
    close: closeSprite,
  });
  fx.sprites({
    name: 'baseDrift',
    sprite: 'puff',
    rate: (calm ? 5 : 10) * driftWeight * fx.intensity,
    life: [0.45, 1.0],
    from: { shape: 'box', w: Math.max(0.35, towerW * 1.2), h: 0.16, at: [-towerW * 0.9, 0.14] },
    dir: Math.PI - 0.34,
    spread: 0.42,
    speed: [1.3 * (0.7 + 0.3 * R), 2.5 * (0.7 + 0.3 * R)],
    gravity: 4.4,
    drag: 2.3,
    size: kickSize,
    sizeOver: kickOver,
    alphaOver: fade(0.08, 0.3),
    color: ['core', 'primary', 'secondary'],
    glow: 0.35,
    close: closeSprite,
  });

  // ---- 6. Swirling driven snowfall orbiting and climbing around the tower
  if (snowAmt > 0) {
    const flakeOver = keys([0, 0.22], [0.2, 1], [0.78, 0.88], [1, 0]);
    fx.sprites({
      name: 'snowfall',
      sprite: 'mote',
      rate: (calm ? 16 : 36) * snowAmt * fx.intensity,
      life: [0.5, 1.0],
      from: { shape: 'line', from: [-R * 1.08, 0.2], to: [-R * 0.78, H * 0.86] },
      dir: 0.26,
      spread: 0.32,
      speed: [2.4 * (0.65 + 0.35 * R), 4.0 * (0.65 + 0.35 * R)],
      gravity: -1.45 * hScale,
      drag: 1.05,
      wobble: { amp: (calm ? 0.12 : 0.34) * R, freq: calm ? 0.6 : 2.3 },
      size: [0.075, 0.14],
      sizeOver: flakeOver,
      alphaOver: fade(0.08, 0.26),
      color: ['core', 'primary', 'accent'],
      glow: 0.88,
      close: closeSprite,
    });

    fx.sprites({
      name: 'snowfall',
      sprite: 'puff',
      rate: (calm ? 7 : 16) * snowAmt * fx.intensity,
      life: [0.5, 1.0],
      from: { shape: 'line', from: [R * 1.06, 0.3], to: [R * 0.78, H * 0.88] },
      dir: Math.PI + 0.22,
      spread: 0.32,
      speed: [2.0 * (0.65 + 0.35 * R), 3.4 * (0.65 + 0.35 * R)],
      gravity: 2.1 * hScale,
      drag: 1.45,
      wobble: { amp: (calm ? 0.08 : 0.26) * R, freq: calm ? 0.5 : 1.9 },
      size: [0.095, 0.165],
      sizeOver: flakeOver,
      alphaOver: fade(0.08, 0.28),
      color: ['primary', 'secondary', 'core'],
      glow: 0.45,
      close: closeSprite,
    });

    // Settling flurry flung outward when stop() is called.
    const flingOver = keys([0, 0.6], [0.14, 1], [0.76, 0.78], [1, 0]);
    fx.sprites({
      name: 'snowfall',
      when: 'stop',
      sprite: 'mote',
      count: Math.round((calm ? 12 : 24) * snowAmt * k),
      emit: 0.08,
      life: [0.28, 0.46],
      from: { shape: 'box', w: R * 1.6, h: H * 0.68, at: [0, H * 0.48] },
      speed: [1.8, 3.6],
      gravity: 4.8,
      drag: 1.7,
      size: [0.08, 0.145],
      sizeOver: flingOver,
      alphaOver: fade(0.04, 0.16),
      color: ['core', 'primary', 'accent'],
      glow: 0.8,
    });
  }

  // ---- 7. Glinting ice shards slashing through the gale around the tower
  if (shardAmt > 0) {
    const shardOver = keys([0, 0.24], [0.18, 1], [0.76, 0.86], [1, 0]);
    fx.sprites({
      name: 'iceShards',
      sprite: 'shard',
      rate: (calm ? 6 : 15) * shardAmt * fx.intensity,
      life: [0.45, 1.0],
      from: { shape: 'line', from: [-R * 0.88, 0.35], to: [-R * 0.62, H * 0.86] },
      dir: 0.28,
      spread: 0.28,
      speed: [2.4 * (0.65 + 0.35 * R), 4.0 * (0.65 + 0.35 * R)],
      gravity: -1.2 * hScale,
      drag: 1.15,
      wobble: { amp: (calm ? 0.08 : 0.22) * R, freq: calm ? 0.6 : 2.4 },
      rot: [0, TAU],
      spin: calm ? [1, 2.5] : [6, 12],
      size: [0.085, 0.145],
      aspect: [1.35, 2.0],
      sizeOver: shardOver,
      alphaOver: fade(0.08, 0.24),
      color: ['accent', 'core', 'primary'],
      glow: 0.78,
      close: closeSprite,
    });

    fx.sprites({
      name: 'iceShards',
      sprite: 'flare',
      rate: (calm ? 5 : 11) * shardAmt * fx.intensity,
      life: [0.35, 0.5],
      from: { shape: 'box', w: R * 1.55, h: H * 0.72, at: [0, H * 0.48] },
      dir: 0.2,
      spread: 0.6,
      speed: [1.0, 2.2],
      gravity: 1.4 * hScale,
      drag: 1.8,
      spin: calm ? [-1.5, 1.5] : [-5, 5],
      size: [0.075, 0.13],
      sizeOver: shardOver,
      alphaOver: fade(0.1, 0.28),
      color: ['core', 'accent', 'primary'],
      glow: 0.95,
      close: closeSprite,
    });

    fx.sprites({
      name: 'iceShards',
      when: 'stop',
      sprite: 'shard',
      count: Math.round((calm ? 7 : 14) * shardAmt * k),
      emit: 0.1,
      life: [0.28, 0.48],
      from: { shape: 'ring', r: R * 0.72, at: [0, H * 0.5] },
      speed: [2.0, 3.8],
      gravity: 5.8,
      drag: 1.5,
      rot: [0, TAU],
      spin: calm ? [-2.5, 2.5] : [-10, 10],
      size: [0.085, 0.145],
      aspect: [1.3, 1.9],
      sizeOver: keys([0, 0.5], [0.15, 1], [0.7, 0.85], [1, 0]),
      alphaOver: fade(0.04, 0.16),
      color: ['accent', 'core', 'primary'],
      glow: 0.75,
    });
  }

  // ---- 8. Swirling snow-squall wreath sweeping around the upper parapet and spire eaves (leaving the spire tip crisp)
  fx.sprites({
    name: 'snowCrown',
    sprite: 'puff',
    rate: (calm ? 6 : 12) * fx.intensity,
    life: [0.5, 1.0],
    from: { shape: 'ring', r: R * 0.82, at: [0, H * 0.74] },
    dir: 0.35,
    spread: 1.2,
    speed: [0.7, 1.55],
    gravity: -0.65 * hScale,
    drag: 2.0,
    wobble: { amp: (calm ? 0.08 : 0.26) * R, freq: calm ? 0.5 : 1.8 },
    size: [0.13 * (0.75 + 0.25 * R), 0.23 * (0.75 + 0.25 * R)],
    sizeOver: keys([0, 0.22], [0.24, 1], [0.74, 0.84], [1, 0]),
    alphaOver: fade(0.1, 0.3),
    color: ['secondary', 'primary', 'core'],
    glow: 0.44,
    close: { size: keys([0, 1], [0.45, 0]) },
  });

  // ---- 9. Cold atmospheric light, subtle gale shake and howling storm sound
  fx.light({
    name: 'light',
    pos: [0, H * 0.48],
    color: 'accent',
    intensity: (u) => (0.72 + 0.22 * Math.cos(u * TAU * 2)) * Math.min(1.5, fx.intensity),
    radius: Math.max(3, H * 0.85 + R * 1.8),
    close: { alpha: keys([0, 1], [0.72, 0]) },
  });

  if (!calm) {
    fx.feel({ at: 0.05, shake: 0.14 * Math.min(1.5, fx.intensity), zoom: 0.015 });
  }
  fx.sound('whoosh', { at: 0, pitch: 0.88, volume: 0.62 });
  fx.sound('rain', { loop: true, pitch: 0.72, volume: 0.58 });
  fx.sound('sweep', { when: 'stop', pitch: 1.18, volume: 0.52 });
}

export default defineEffect({
  id: 'weather.blizzard-tower-spiral',
  title: 'Blizzard tower spiral',
  category: 'weather',
  use: 'A howling blizzard spirals around a frost-dusted watchtower with whipping snow ribbons, driven snowflakes and glinting ice shards; place at the tower base or pass objects: false to wrap your own tower.',
  find: {
    en: ['blizzard spiral around tower', 'blizzard tower', 'snow vortex tower', 'frost spire storm', 'winter cyclone', 'ice spiral', 'whirling blizzard', 'snowstorm vortex', 'tower tempest'],
    zh: ['高塔暴风雪螺旋', '暴风雪盘旋', '冰塔风暴', '雪暴漩涡', '寒风卷塔', '暴雪旋风'],
  },
  events: ['weather.snow', 'weather.storm'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 3.3,
  center: [0, 2.2],
  extentMax: 5.8,
  elemental: true,
  kind: 'vortex',
  objects: ['tower'],
  params: {
    height: { default: 4.2, min: 2.6, max: 5.8, about: 'Height of the watchtower and the spiralling blizzard column in units.' },
    radius: { default: 1.65, min: 0.95, max: 2.35, about: 'Outer radius of the blizzard spiral wrapping around the tower in units.' },
    towerWidth: { default: 0.56, min: 0.34, max: 0.85, about: 'Half-width of the central watchtower shaft in units.' },
    bands: { default: 10, min: 4, max: 14, about: 'Number of helical wind-and-snow ribbons wrapping behind and in front of the tower; rounded to a whole number.' },
    bandWidth: { default: 0.28, min: 0.12, max: 0.4, about: 'Thickness of the spiralling blizzard ribbons in units.' },
    pitch: { default: 0.22, min: 0.08, max: 0.4, about: 'Vertical climb of each spiral ribbon across a half-turn around the tower, as a share of height.' },
    snow: { default: 1, min: 0, max: 2, about: 'Density of driven snowflakes swirling around the tower; 0 for none.' },
    shards: { default: 1, min: 0, max: 2, about: 'Density of glinting ice shards slicing through the gale; 0 for none.' },
  },
  variants: {
    whiteout: {
      about: 'A roaring polar whiteout: wide, pale cyan snow curtains, thick whipping snowfall and a towering icy gale.',
      colors: ['#b8f2ff', '#4b86b8', '#ffffff'],
      params: { height: 5.1, radius: 1.85, bands: 12, bandWidth: 0.34, snow: 1.85, shards: 1.5 },
    },
    obsidianSpire: {
      about: 'A dark arcane frost siege: violet-indigo spire encircled by glowing cyan-magenta ice ribbons at brisk speed.',
      colors: ['#5ce1ff', '#3c2480', '#ff6ef7'],
      speed: 1.2,
      params: { towerWidth: 0.68, bands: 10, pitch: 0.32, shards: 1.6, snow: 0.7 },
    },
    sunlitFrost: {
      about: 'A crisp alpine spindrift around a slender spire with glacier-blue bands, golden glints and no heavy snow crown.',
      colors: ['#4cd3ff', '#1e5aa8', '#ffe47a'],
      params: { towerWidth: 0.4, radius: 1.25, bandWidth: 0.15, pitch: 0.14, snow: 0.6, shards: 1.4 },
      parts: { snowCrown: { off: true } },
    },
    emberSiege: {
      about: 'A blazing cinder cyclone wrapping a scorched keep in glowing amber ribbons and soaring ash sparks.',
      colors: ['#ff7a24', '#8f1d08', '#ffe066'],
      glow: 1.35,
      params: { bands: 10, bandWidth: 0.28, pitch: 0.3, snow: 1.3, shards: 1.6 },
    },
    watchtowerSquall: {
      about: 'A compact, brisk winter squall around a stout shorter watchtower with steep snow ribbons and no ice shards.',
      speed: 1.25,
      params: { height: 3.1, radius: 1.15, towerWidth: 0.72, bands: 6, pitch: 0.36, snow: 1.2, shards: 0 },
      parts: { iceShards: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
