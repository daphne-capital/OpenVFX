import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { darkFlames, darkPool, darkPulseRing } from '../../shapes/dark-aura.ts';

type Params =
  | 'height'
  | 'wispRate'
  | 'darkness'
  | 'radius'
  | 'rim'
  | 'tongues'
  | 'motes'
  | 'pulse';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
// Two seconds: exact whole number of frames at 15 fps (toon) and 12 fps (pixel) so the loop never stutters.
const PERIOD = 2;
const RELEASE = 0.65;

/** Pool shrinks smoothly shut on stop, finishing well before the last 12 fps pixel step. */
const CLOSE_POOL = keys([0, 1], [0.16, 1.03], [0.68, 0]);
/** Flame tongues sink steadily back down into the ground pool before vanishing cleanly. */
const SINK_FLAMES = keys([0, 1], [0.64, 0]);
const CUT_AFTER_SINK = keys([0, 1], [0.64, 1], [0.68, 0]);
const SHRINK_FAST = { size: keys([0, 1], [0.3, 0]) };

/** Shared builder for normal and reduced-motion versions so timing, parts and palette stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.height;
  const R = fx.p.radius;
  const darkness = fx.p.darkness;
  const rim = fx.p.rim;
  const tongues = Math.round(fx.p.tongues);
  const pulseAmt = calm ? fx.p.pulse * 0.35 : fx.p.pulse;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const hScale = H / 2.2;

  // ---- 1. Ground shadow pool: darkens the floor beneath the character with a soft eerie rim.
  fx.shape(darkPool, {
    name: 'pool',
    space: 'ground',
    size: R * 1.28 * k,
    color: 'bad',
    color2: fx.recoloured('pool') ? 'secondary' : 'dark',
    color3: fx.recoloured('pool') ? 'accent' : 'secondary',
    glow: 0,
    alpha: 1,
    p: {
      radius: 0.74,
      tint: fx.recoloured('pool') ? 1 : 0,
      darkness,
      rim,
      pulse: pulseAmt,
      motion: calm ? 0 : 1,
    },
    close: soft
      ? { size: CLOSE_POOL, alpha: keys([0, 1], [0.78, 0]) }
      : { size: CLOSE_POOL },
  });

  // ---- 2. Periodic dull throb pulsing outward through the pool once per 2 s cycle (clean un-inked ring).
  if (pulseAmt > 0) {
    fx.shape(darkPulseRing, {
      name: 'pulse',
      space: 'ground',
      size: R * 1.38 * k,
      color: 'bad',
      color2: 'secondary',
      glow: soft ? 0.58 : 0.2,
      alpha: soft
        ? keys([0, 0], [0.16, 0], [0.32, Math.min(0.64, 0.36 * pulseAmt)], [0.82, 0], [1, 0])
        : keys([0, 0], [0.18, 0], [0.22, 0.9], [0.74, 0.9], [0.78, 0], [1, 0]),
      p: {
        radius: (u) => 0.22 + 0.62 * ease.out(Math.max(0, Math.min(1, (u - 0.16) / 0.66))),
        width: (u) => (soft ? 0.075 : 0.085) * (1 - 0.7 * Math.max(0, Math.min(1, (u - 0.16) / 0.66))),
        bloom: soft ? 0.65 : 0,
      },
      close: { size: keys([0, 1], [0.36, 0]) },
    });
  }

  // ---- 3. Rising smoky flame-shaped dark tongues rimmed with a thin `bad` edge, like a reversed flame.
  // Positioned from the feet (y = 0) up to height H; on stop(), `close.p.rise` sinks them smoothly back into the pool.
  const flameW = R * 0.98 * k;
  const flameH = H * 0.58 * k;
  fx.shape(darkFlames, {
    name: 'flames',
    pos: [0, flameH * 0.84],
    size: [flameW, flameH],
    color: 'bad',
    color2: fx.recoloured('flames') ? 'accent' : 'dark',
    color3: 'secondary',
    glow: soft ? 0.18 : 0,
    alpha: 1,
    p: {
      tongues,
      tint: fx.recoloured('flames') ? 1 : 0,
      darkness,
      rim,
      rise: 1,
      pulse: pulseAmt,
      motion: calm ? 0 : 1,
    },
    close: soft
      ? { p: { rise: SINK_FLAMES }, size: CUT_AFTER_SINK, alpha: keys([0, 1], [0.68, 0]) }
      : { p: { rise: SINK_FLAMES }, size: CUT_AFTER_SINK },
  });

  // ---- 4. Rising smoky wisps & shadow-rimmed flame embers drifting slowly up and away from the flame tips.
  // Longest life (1.0 s) divides PERIOD (2.0 s) evenly so the stream closes seamlessly with zero jump.
  const wispRate = fx.p.wispRate * (calm ? 0.55 : 1) * fx.intensity;

  // Smoky dark puffs detaching and drifting lazily upward on negative buoyant gravity (responds to gravity & wind).
  fx.sprites({
    name: 'wisps',
    sprite: 'puff',
    rate: wispRate * 0.52,
    life: [0.7, 1],
    from: { shape: 'box', w: R * 1.45, h: 0.55, at: [0, H * 0.32] },
    dir: UP,
    spread: 0.38,
    speed: calm ? [0.55 * hScale, 0.95 * hScale] : [1.05 * hScale, 1.85 * hScale],
    gravity: -1.65 * hScale,
    drag: 0.42,
    size: soft ? [0.16, 0.28] : [0.11, 0.2],
    sizeOver: keys([0, 0.35], [0.22, 1], [0.76, 0.82], [0.98, 0]),
    alpha: soft ? 0.72 * darkness : 0.9,
    alphaOver: fade(0.14, 0.38),
    wobble: { amp: calm ? 0.05 : 0.18, freq: 1.4 },
    color: fx.recoloured('wisps') ? ['primary', 'secondary', 'accent'] : ['bad', 'dark', 'dark', 'dark'],
    glow: 0,
    close: SHRINK_FAST,
  });

  // Thin eerie `bad`-coloured rim wisps licking up and away alongside the dark smoke so silhouettes pop on dark skies.
  fx.sprites({
    name: 'wisps',
    sprite: 'spark',
    rate: wispRate * 0.48,
    life: [0.55, 1],
    from: { shape: 'box', w: R * 1.35, h: 0.55, at: [0, H * 0.38] },
    dir: UP,
    spread: 0.32,
    speed: calm ? [0.65 * hScale, 1.1 * hScale] : [1.2 * hScale, 2.1 * hScale],
    gravity: -1.75 * hScale,
    drag: 0.35,
    size: [0.048 * Math.sqrt(rim), 0.085 * Math.sqrt(rim)],
    aspect: [2.2, 3.8],
    sizeOver: keys([0, 0.25], [0.18, 1], [0.75, 0.65], [0.98, 0]),
    alphaOver: fade(0.12, 0.35),
    wobble: { amp: calm ? 0.04 : 0.16, freq: 1.7 },
    color: ['bad', 'secondary'],
    glow: soft ? 0.85 : 0.28,
    close: SHRINK_FAST,
  });

  // ---- 5. Small motes drawn DOWN into the ground pool, as if light is being drained.
  if (fx.p.motes > 0) {
    const moteRate = fx.p.motes * (calm ? 0.55 : 1) * fx.intensity;
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: moteRate,
      life: [0.65, 1],
      from: { shape: 'box', w: R * 2.2, h: H * 0.6, at: [0, H * 0.82] },
      dir: DOWN,
      spread: 0.45,
      speed: [0.38, 0.88],
      // Real downward gravity plus pull toward the pool centre at (0, 0) so motes drain smoothly into the darkness.
      gravity: 1.85 * hScale,
      drag: 0.38,
      pull: { to: [0, 0], over: (u) => u ** 1.5 },
      size: [0.052, 0.095],
      sizeOver: keys([0, 0.22], [0.16, 1], [0.78, 0.72], [0.98, 0]),
      alphaOver: fade(0.1, 0.3),
      wobble: { amp: calm ? 0.03 : 0.1, freq: 1.3 },
      color: ['core', 'bad', 'secondary'],
      glow: soft ? 0.92 : 0.35,
      close: SHRINK_FAST,
    });
  }

  // ---- 6. Stop ending: wisps sink back down into the ground pool before it fades out.
  const sinkCount = Math.max(8, Math.round(fx.p.wispRate * 0.75)) * fx.intensity;
  const sinkShrink = keys([0, 0.85], [0.68, 0.75], [0.96, 0]);
  fx.sprites({
    name: 'wisps',
    when: 'stop',
    sprite: 'puff',
    count: sinkCount * 0.65,
    emit: 0.12,
    life: [0.28, 0.42],
    from: { shape: 'box', w: R * 1.25, h: H * 0.65, at: [0, H * 0.5] },
    dir: DOWN,
    spread: 0.3,
    speed: [1.4 * hScale, 2.4 * hScale],
    gravity: 3.2 * hScale,
    pull: { to: [0, 0], over: ease.in },
    size: soft ? [0.14, 0.24] : [0.1, 0.17],
    sizeOver: sinkShrink,
    alpha: soft ? 0.75 * darkness : 0.9,
    alphaOver: fade(0.05, 0),
    color: fx.recoloured('wisps') ? ['accent', 'secondary', 'primary'] : ['dark', 'dark', 'bad'],
    glow: 0,
  });
  fx.sprites({
    name: 'wisps',
    when: 'stop',
    sprite: 'mote',
    count: sinkCount * 0.35,
    emit: 0.1,
    life: [0.24, 0.38],
    from: { shape: 'box', w: R * 1.2, h: H * 0.6, at: [0, H * 0.48] },
    dir: DOWN,
    spread: 0.3,
    speed: [1.5 * hScale, 2.5 * hScale],
    gravity: 3.4 * hScale,
    pull: { to: [0, 0], over: ease.in },
    size: [0.055 * Math.sqrt(chunk), 0.09 * Math.sqrt(chunk)],
    sizeOver: sinkShrink,
    alphaOver: fade(0.05, 0),
    color: ['bad', 'secondary'],
    glow: soft ? 0.85 : 0.25,
  });

  // Opening swell on the floor as the dark aura ignites (starts slightly after t=0 so it rises with the pool).
  fx.shape(darkPulseRing, {
    name: 'pulse',
    loop: false,
    space: 'ground',
    at: 0.06,
    dur: 0.4,
    size: R * 1.32 * k,
    color: 'bad',
    color2: 'secondary',
    glow: soft ? 0.7 : 0.2,
    alpha: soft ? keys([0, 0], [0.2, 0.65], [1, 0]) : keys([0, 1], [0.72, 1], [0.94, 0]),
    p: {
      radius: ramp(0.2, 0.8, ease.outCubic),
      width: ramp(0.12, 0.015, ease.out),
      bloom: soft ? 0.6 : 0,
    },
  });

  // ---- 7. Light: dull sinister glow pulsing subtly over the pool.
  fx.light({
    name: 'light',
    pos: [0, H * 0.35],
    color: 'bad',
    intensity: (u) => 0.45 + 0.3 * pulseAmt * (0.5 - 0.5 * Math.cos(u * TAU)),
    radius: R * 2.6 + 0.8,
    close: { alpha: keys([0, 1], [0.75, 0]) },
  });

  // Low resonant dark hum while active; soft sinking whoosh when stopped.
  fx.sound('portal', { loop: true, volume: 0.42, pitch: 0.62 });
  fx.sound('whoosh', { when: 'stop', volume: 0.45, pitch: 0.65 });
}

export default defineEffect({
  id: 'shadow.dark-aura',
  title: 'Dark aura',
  category: 'shadow',
  use: 'Dark power rises off a character like a reversed smoky flame rimmed with sinister light, over a darkening ground pool that drains motes downward. Play at the character\'s feet and call stop() when the buff ends.',
  find: {
    en: ['dark aura', 'shadow aura', 'dark power', 'evil aura', 'void aura', 'reversed flame', 'corrupt buff', 'berserk'],
    zh: ['暗黑光环', '暗影气场', '黑暗力量', '邪气', '黑炎气场'],
  },
  events: ['buff.attack'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  center: [0, 0.9],
  extent: 2.7,
  // At max height (3.6), radius (2.0) and wispRate (38), rising wisps and wide ground pool stay inside 5.2 units of center.
  extentMax: 5.2,
  elemental: true,
  params: {
    height: { default: 2.2, min: 1.1, max: 3.6, about: 'How high the smoky dark flames rise above the feet, in units.' },
    wispRate: { default: 16, min: 4, max: 38, about: 'Smoky dark wisps and rim sparks rising from the body per second.' },
    darkness: { default: 0.85, min: 0.35, max: 1, about: 'Depth of the smoky shadow interior and ground pool: 0.35 is a faint haze, 1 pitch dark.' },
    radius: { default: 1.15, min: 0.6, max: 2, about: 'Radius of the darkening shadow pool on the ground, in units.' },
    rim: { default: 1, min: 0.35, max: 2.2, about: 'Thickness and brightness of the eerie coloured rim along each dark flame edge.' },
    tongues: { default: 5, min: 3, max: 8, about: 'Number of undulating dark flame tongues rising around the body; rounded to a whole number.' },
    motes: { default: 14, min: 0, max: 36, about: 'Small motes drawn downward into the dark pool per second; 0 leaves none.' },
    pulse: { default: 1, min: 0, max: 2, about: 'Strength of the dull periodic throb pulsing through the pool and flames; 0 holds steady.' },
  },
  variants: {
    abyss: {
      about: 'A deep violet void aura: tall, pitch-dark shadow flames with a wide pool and bright violet-rimmed wisps.',
      colors: ['#9b3dff', '#2c0b59', '#e2b8ff', '#f5e6ff'],
      params: { height: 3.1, radius: 1.6, darkness: 1, rim: 1.5, wispRate: 28, motes: 26 },
    },
    bloodlust: {
      about: 'A fierce crimson berserk aura: jagged blood-red flame rims surging with a heavy dull pulse.',
      colors: ['#ff2442', '#6b0014', '#ff99a8', '#ffe6ea'],
      params: { tongues: 7, rim: 1.8, pulse: 1.9, wispRate: 32, height: 2.6 },
    },
    necrotic: {
      about: 'A sickly toxic shadow: eerie green-rimmed darkness rising slowly from a murky pool with few falling motes.',
      colors: ['#63e639', '#194d12', '#c8ff9e', '#f0ffe6'],
      params: { darkness: 0.92, rim: 1.2, motes: 6, pulse: 0.6, height: 2.0 },
    },
    dread: {
      about: 'A quiet creeping dread: a low, wide, heavily darkened ground pool with slow wisps and no pulse ring.',
      speed: 0.75,
      params: { height: 1.35, radius: 1.8, darkness: 1, wispRate: 10, pulse: 0 },
      parts: { pulse: { off: true } },
    },
    eclipse: {
      about: 'A pale lunar-shadow corona: tall obsidian flames edged in ghostly blue draining a dense shower of motes.',
      colors: ['#75baff', '#1d3266', '#d6ecff', '#ffffff'],
      params: { height: 3.2, tongues: 4, rim: 1.35, motes: 34, darkness: 0.95 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
