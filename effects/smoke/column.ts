import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Particle, Rgb, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

type Params = 'height' | 'wind' | 'density' | 'width' | 'topSpread' | 'curls' | 'baseGlow' | 'embers';

const UP = Math.PI / 2;
/** Three-second seamless loop: 45 frames at 15 fps (toon) and 36 frames at 12 fps (pixel). */
const PERIOD = 3;
/** Release over 1.55 s: source stops emitting immediately and the standing column drifts upward and clears away. */
const RELEASE = 1.55;
/** Drag shaping the rise so puffs launch briskly from the base and visibly slow down as they climb. */
const DRAG = 1.35;
/** Buoyancy/drag displacement integral at life = 1.5 s: (1.5 - (1 - e^(-1.35 * 1.5)) / 1.35) / 1.35. */
const G_AT_TOP = 0.6355;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Shared builder for normal and reduced-motion (`calm`) versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.height;
  const wind = fx.p.wind;
  const dens = fx.p.density;
  const W = fx.p.width;
  const spread = fx.p.topSpread;
  const curlAmt = fx.p.curls;
  const baseStr = fx.p.baseGlow;
  const emberRate = fx.p.embers;
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const isPixel = fx.look.theme.pixel > 0;
  // Soft themes feather puff edges without the flat-theme chunk boost, so enlarge soft puffs for a dense landmark silhouette.
  const pScale = W * (soft ? 1.48 : 1.0);

  // Pick 'core' when lighter than 'primary'; on light backdrops where neon turns core deep blue, keep 'primary'.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.primary) ? 'core' : 'primary';

  // Physics for rising smoke: brisk launch at the base + steady upward buoyancy so puffs slow as they climb to ~H,
  // while curving sideways smoothly under the wind parameter. Passing [gx, gy] as Vec2 gravity keeps both wind lean
  // and buoyancy responsive to Styling.gravity and Styling.wind.
  const launch = 0.88 * H;
  const buoy = 0.56 * H;
  const windAccel = wind * H * 0.42;
  const topX = (windAccel * fx.look.gravity + fx.look.wind) * G_AT_TOP;

  // Shape the rising plume so puffs flatten horizontally as they approach the ~H canopy (without writing p.x/p.y).
  const shapePlume = (p: Particle): void => {
    const cap = ease.smooth(clamp01((p.u - 0.5) / 0.44));
    if (cap > 0) {
      p.aspect *= 1 + 0.85 * spread * cap;
    }
  };

  // On stop, the source shuts off immediately while puffs already in the column keep drifting upward and dissolve cleanly.
  const driftClose = { size: keys([0, 1], [0.68, 0.92], [0.95, 0]) };
  const baseClose = { size: keys([0, 1], [0.24, 0]), alpha: keys([0, 1], [0.24, 0]) };

  // ---- 1. Dense main smoke column rising from the base, growing, slowing, and flattening at the top

  // Life max 1.5 s divides PERIOD = 3 s cleanly so the loop has zero seam.
  // Lower/mid plume shades from fire-lit 'secondary' into cool 'dark' soot as it climbs, keeping a bold dark landmark
  // look in default themes while still recolouring smoothly under Styling.colors.
  const plumeRate = (15 + 15 * dens) * (isPixel ? 0.78 : 1) * n;
  fx.sprites({
    name: 'plume',
    sprite: 'puff',
    rate: plumeRate,
    life: [1.2, 1.5],
    from: { shape: 'box', w: 0.76 * W, h: 0.35, at: [0, 0.2] },
    dir: UP,
    spread: 0.34,
    speed: [launch * 0.84, launch * 1.04],
    gravity: [windAccel, buoy],
    drag: DRAG,
    size: [0.34 * pScale, 0.54 * pScale],
    sizeOver: keys([0, 0.36], [0.22, 0.66], [0.66, 1.12], [0.9, 1.28], [1, 0]),
    rot: [-0.22, 0.22],
    spin: calm ? 0 : [-0.45, 0.45],
    alpha: isPixel ? 0.92 : soft ? clamp01(0.58 + 0.2 * dens) : clamp01(0.86 + 0.1 * dens),
    alphaOver: isPixel ? fade(0.08, 0.14) : fade(0.08, 0.24),
    wobble: calm ? undefined : { amp: 0.18 * W, freq: 1.3 },
    color: fx.recoloured('plume') ? ['primary', 'secondary', 'accent'] : ['secondary', 'dark'],
    glow: soft ? 0.08 : 0,
    each: shapePlume,
    close: driftClose,
  });

  // Secondary billowing layer inside the column for rich volume and recolour responsiveness across the shaft.
  fx.sprites({
    name: 'plume',
    sprite: 'puff',
    rate: plumeRate * 0.45,
    life: [1.1, 1.5],
    from: { shape: 'box', w: 0.56 * W, h: 0.32, at: [0, 0.28] },
    dir: UP,
    spread: 0.24,
    speed: [launch * 0.8, launch * 0.98],
    gravity: [windAccel, buoy * 0.96],
    drag: DRAG,
    size: [0.26 * pScale, 0.42 * pScale],
    sizeOver: keys([0, 0.38], [0.24, 0.72], [0.74, 1.1], [1, 0]),
    rot: [0, TAU],
    spin: calm ? 0 : [-0.6, 0.6],
    alpha: isPixel ? 0.92 : soft ? clamp01(0.52 + 0.18 * dens) : 0.88,
    alphaOver: isPixel ? fade(0.08, 0.15) : fade(0.08, 0.28),
    wobble: calm ? undefined : { amp: 0.12 * W, freq: 1.5 },
    color: fx.recoloured('plume') ? ['accent', 'secondary', 'primary'] : ['secondary', 'secondary', 'dark'],
    glow: soft ? 0.1 : 0,
    each: shapePlume,
    close: driftClose,
  });

  // ---- 2. Wide, flattened top canopy spreading at ~height units (starts at 0.9 s once the rising shaft arrives)

  const canopyRate = (6 + 7 * dens) * (0.55 + 0.45 * spread) * (isPixel ? 0.78 : 1) * n;
  // Underside of the spreading canopy catches faint underlight from the shaft below while cooling to dark smoke.
  fx.sprites({
    name: 'canopy',
    sprite: 'puff',
    at: 0.85,
    rate: canopyRate * 0.45,
    life: [1.15, 1.5],
    from: { shape: 'box', w: 1.8 * W * spread, h: 0.55, at: [topX, H * 0.78] },
    dir: UP,
    spread: 2.0,
    speed: [0.38 * spread, 0.95 * spread],
    gravity: [windAccel * 0.72, 0.12 * H],
    drag: 1.3,
    size: [0.4 * pScale, 0.6 * pScale],
    aspect: [1.5 * (0.75 + 0.25 * spread), 2.1 * (0.75 + 0.25 * spread)],
    rot: [-0.12, 0.12],
    sizeOver: keys([0, 0.42], [0.25, 0.96], [0.78, 1.14], [1, 0]),
    alpha: isPixel ? 0.92 : soft ? clamp01(0.54 + 0.2 * dens) : 0.88,
    alphaOver: isPixel ? fade(0.1, 0.14) : fade(0.14, 0.34),
    wobble: calm ? undefined : { amp: 0.16, freq: 1.0 },
    color: fx.recoloured('canopy') ? ['secondary', 'primary', 'accent'] : ['secondary', 'dark'],
    glow: soft ? 0.12 : 0,
    close: driftClose,
  });
  // Cool dark crown of the wide flattened anvil top.
  fx.sprites({
    name: 'canopy',
    sprite: 'puff',
    at: 0.92,
    rate: canopyRate * 0.55,
    life: [1.15, 1.5],
    from: { shape: 'box', w: 2.05 * W * spread, h: 0.65, at: [topX, H * 0.88] },
    dir: UP,
    spread: 2.1,
    speed: [0.42 * spread, 1.05 * spread],
    gravity: [windAccel * 0.72, 0.12 * H],
    drag: 1.3,
    size: [0.44 * pScale, 0.68 * pScale],
    aspect: [1.55 * (0.75 + 0.25 * spread), 2.2 * (0.75 + 0.25 * spread)],
    rot: [-0.12, 0.12],
    sizeOver: keys([0, 0.42], [0.25, 0.98], [0.78, 1.16], [1, 0]),
    alpha: isPixel ? 0.92 : soft ? clamp01(0.56 + 0.2 * dens) : 0.88,
    alphaOver: isPixel ? fade(0.1, 0.14) : fade(0.14, 0.34),
    wobble: calm ? undefined : { amp: 0.16, freq: 1.0 },
    color: fx.recoloured('canopy') ? ['accent', 'secondary', 'primary'] : soft ? ['secondary', 'dark'] : ['dark', 'dark'],
    glow: soft ? 0.1 : 0,
    close: driftClose,
  });

  // ---- 3. Curling & breaking-off smoke wisps peeling away from the column edges

  if (curlAmt > 0) {
    const curlRate = 15 * curlAmt * (0.55 + 0.45 * dens) * (isPixel ? 0.75 : 1) * n;
    fx.sprites({
      name: 'curls',
      sprite: 'puff',
      at: 0.8,
      rate: curlRate,
      life: [0.8, 1.0],
      from: { shape: 'box', w: 1.15 * W, h: H * 0.56, at: [topX * 0.42, H * 0.44] },
      dir: UP,
      spread: 1.5,
      speed: [0.55 * W, 1.25 * W],
      gravity: [windAccel * 1.15, 0.32 * H],
      drag: 1.5,
      size: [0.18 * pScale, 0.3 * pScale],
      sizeOver: keys([0, 0.35], [0.25, 1.0], [0.75, 0.88], [1, 0]),
      rot: [0, TAU],
      spin: calm ? 0 : [-3.4, 3.4],
      alpha: isPixel ? 0.9 : soft ? clamp01(0.42 + 0.16 * dens) : 0.84,
      alphaOver: isPixel ? fade(0.08, 0.14) : fade(0.12, 0.36),
      wobble: calm ? undefined : { amp: 0.24, freq: 2.1 },
      color: fx.recoloured('curls') ? ['primary', 'accent', 'secondary'] : ['secondary', 'dark'],
      glow: soft ? 0.08 : 0,
      close: { size: keys([0, 1], [0.55, 0]) },
    });
  }

  // ---- 4. Warm under-glow lighting the bottom of the column from below

  if (baseStr > 0) {
    if (soft) {
      fx.shape(glow, {
        name: 'baseGlow',
        pos: [0, 0.48],
        size: [1.35 * W * (0.75 + 0.25 * baseStr), 1.05 * (0.75 + 0.25 * baseStr)],
        color: 'primary',
        color2: hot,
        glow: 0.95,
        alpha: (u) => clamp01((0.68 * baseStr) * (0.86 + 0.14 * (calm ? 0 : Math.sin(u * TAU * 4)))),
        p: { power: 1.65 },
        close: baseClose,
      });
    }
    // Warm-lit lower billows right at the base so toon & pixel also clearly show smoke lit from below.
    fx.sprites({
      name: 'baseGlow',
      sprite: 'puff',
      rate: 15 * baseStr * n,
      life: [0.36, 0.5],
      from: { shape: 'box', w: 0.86 * W, h: 0.26, at: [0, 0.22] },
      dir: UP,
      spread: 0.45,
      speed: [launch * 0.44, launch * 0.65],
      gravity: [windAccel * 0.4, buoy * 0.5],
      drag: 1.6,
      size: [0.24 * pScale, 0.36 * pScale],
      sizeOver: keys([0, 0.48], [0.22, 1.0], [0.75, 0.78], [1, 0]),
      rot: [0, TAU],
      spin: calm ? 0 : [-1.2, 1.2],
      alpha: isPixel ? 0.92 : soft ? clamp01(0.55 + 0.18 * baseStr) : 0.92,
      alphaOver: isPixel ? fade(0.06, 0.12) : fade(0.08, 0.36),
      color: [hot, 'primary', 'secondary'],
      glow: soft ? 0.85 : 0.16,
      close: { size: keys([0, 1], [0.22, 0]) },
    });
  }

  // Opening base puff burst (loop: false) so frame 0 ignites cleanly in every theme.
  fx.sprites({
    name: 'plume',
    loop: false,
    sprite: 'puff',
    count: Math.max(6, Math.round(8 * dens)) * n,
    emit: 0.08,
    life: [0.45, 0.72],
    from: { shape: 'box', w: 0.76 * W, h: 0.32, at: [0, 0.24] },
    dir: UP,
    spread: 0.42,
    speed: [launch * 0.55, launch * 0.9],
    gravity: [windAccel * 0.6, buoy * 0.7],
    drag: DRAG,
    size: [0.28 * pScale, 0.44 * pScale],
    sizeOver: keys([0, 0.55], [0.22, 1], [0.8, 0.9], [1, 0]),
    rot: [0, TAU],
    alpha: isPixel ? 0.92 : soft ? 0.65 : 0.9,
    alphaOver: isPixel ? fade(0.06, 0.12) : fade(0.05, 0.32),
    color: ['primary', 'secondary', fx.recoloured('plume') ? 'accent' : 'dark'],
    glow: soft ? 0.25 : 0,
  });

  // ---- 5. Subtle hot embers lifting into the lower smoke column

  if (emberRate > 0) {
    fx.sprites({
      name: 'embers',
      sprite: 'spark',
      rate: emberRate * n,
      life: [0.65, 1.0],
      from: { shape: 'box', w: 0.82 * W, h: 0.28, at: [0, 0.18] },
      dir: UP,
      spread: 0.42,
      speed: [launch * 0.45, launch * 0.75],
      gravity: [windAccel * 0.85, buoy * 0.68],
      drag: 1.1,
      size: [0.056 * (soft ? 1.3 : 1), 0.09 * (soft ? 1.3 : 1)],
      aspect: [1.3, 2.1],
      sizeOver: keys([0, 0.35], [0.18, 1], [0.78, 0.85], [1, 0]),
      alphaOver: fade(0.08, 0.25),
      wobble: calm ? undefined : { amp: 0.18, freq: 2.5 },
      color: [hot, 'primary', 'secondary'],
      glow: soft ? 0.95 : 0.22,
      close: { size: keys([0, 1], [0.38, 0]) },
    });
  }

  // ---- 6. Warm base light

  fx.light({
    name: 'light',
    pos: [0, 0.5],
    color: 'primary',
    intensity: (u) => (0.45 + 0.35 * baseStr) * (0.9 + 0.1 * (calm ? 0 : Math.sin(u * TAU * 3))),
    radius: 2.6 * W + 1.4,
    close: { alpha: keys([0, 1], [0.28, 0]) },
  });

  // ---- Sound (steady low rumble/wind hiss while burning, soft dissipation when source ends)

  fx.sound('whoosh', { volume: 0.45, pitch: 0.62 });
  fx.sound('rain', { loop: true, volume: 0.3, pitch: 0.58 });
  fx.sound('whoosh', { when: 'stop', volume: 0.35, pitch: 0.78 });
}

export default defineEffect({
  id: 'smoke.column',
  title: 'Smoke column',
  category: 'smoke',
  use: 'A tall standing plume of dark smoke rises from a fire, a chimney or a wreck, visible from afar. Play it at the base and stop it when the source goes out so the column drifts away.',
  find: {
    en: ['smoke column', 'smoke plume', 'chimney smoke', 'fire smoke', 'pillar of smoke', 'wreck smoke', 'rising smoke', 'landmark smoke', 'billowing smoke'],
    zh: ['烟柱', '浓烟', '狼烟', '烟囱烟', '黑烟', '火场浓烟', '升腾烟雾'],
  },
  events: ['fire.burn'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.22,
  extent: 4.8,
  center: [0, 3.2],
  // The wide downwind crown reaches ten units at maximum height, spread
  // and lean, plus the half-width of the stretched outer billows.
  extentMax: 15,
  params: {
    height: { default: 6, min: 3, max: 9, about: 'Height of the rising smoke column in units; 6 reaches high as a landmark.' },
    wind: { default: 0.35, min: -1.4, max: 1.4, about: 'How strongly the column leans and drifts sideways; negative blows to the left.' },
    density: { default: 1, min: 0.35, max: 2.2, about: 'How thick and dense the billowing smoke puffs are.' },
    width: { default: 1, min: 0.55, max: 1.8, about: 'Breadth of the rising smoke shaft and puff size.' },
    topSpread: { default: 1, min: 0.3, max: 2.0, about: 'How wide the flattened smoke cap spreads at the top of the column.' },
    curls: { default: 1, min: 0, max: 2.2, about: 'How many curling smoke wisps peel and break off the column edges; 0 leaves a clean shaft.' },
    baseGlow: { default: 1, min: 0, max: 2.0, about: 'Strength of the warm fire glow lighting the bottom of the column; 0 leaves cold unlit smoke.' },
    embers: { default: 8, min: 0, max: 24, about: 'Hot embers lifting into the lower smoke column per second; 0 for none.' },
  },
  variants: {
    wreck: {
      about: 'A heavy burning wreckage plume: tall, dense fire-lit smoke leaning in the wind with a wide anvil top and embers.',
      colors: ['#ff7824', '#522214', '#ffd080'],
      params: { height: 7.5, density: 1.6, width: 1.35, topSpread: 1.5, baseGlow: 1.6, embers: 18 },
    },
    chimney: {
      about: 'Cosy cold chimney smoke: slim, pale blue-grey puffs curling steadily upward with no fire glow or embers.',
      colors: ['#b8c9d9', '#5a6b7d', '#eef5fc'],
      params: { height: 4.5, width: 0.65, density: 0.75, wind: 0.2, baseGlow: 0, embers: 0 },
      parts: { baseGlow: { off: true }, embers: { off: true } },
      speed: 0.85,
    },
    signal: {
      about: 'A tall narrow signal column: slender upright pale smoke climbing high with tight top spread, visible from afar.',
      colors: ['#e8d8c0', '#6e6456', '#fff7eb'],
      params: { height: 8.5, wind: 0.05, width: 0.6, topSpread: 0.45, curls: 0.5, baseGlow: 0.5, embers: 4 },
    },
    toxic: {
      about: 'A chemical factory plume: dense acid-green smog billowing into a wide flat cap with heavy curling wisps and no embers.',
      colors: ['#8dff3a', '#265c14', '#e0ff80'],
      params: { density: 1.5, topSpread: 1.8, curls: 1.8, wind: 0.85, baseGlow: 1.3, embers: 0 },
      parts: { embers: { off: true } },
    },
    gale: {
      about: 'Wind-whipped wildfire smoke: bent sharply sideways by a strong gale with heavy breaking curls and flying embers.',
      colors: ['#ff5e1a', '#4a1b14', '#ffb84d'],
      params: { wind: 1.35, density: 1.3, curls: 2.0, topSpread: 1.4, embers: 22 },
      speed: 1.25,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
