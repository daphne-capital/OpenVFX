import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import {
  lockerBrassToken,
  lockerClinkStar,
  lockerSlotPanel,
} from '../../shapes/ambient-left-luggage-lockers.ts';

type Params = 'panelSize' | 'coinSize' | 'dropHeight' | 'coinSpark' | 'clinkBright' | 'ringSpread' | 'glints' | 'slotGlow';

const DURATION = 1.0;
// Moment the dropping brass token strikes the narrow slot lip and triggers the metallic clink & spark spray.
const CLINK = 0.26;
const UP = Math.PI / 2;

/** Shared builder for full and reduced-motion plays. `calm` removes shake and quiets star rotation. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.panelSize;
  const k = Math.sqrt(fx.intensity);
  const scale = Math.sqrt(S / 1.2);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();

  const panelY = -0.06 * S;
  // Slot center inside lockerSlotPanel is at uv.y = -0.06; top slot lip sits at uv.y = +0.08.
  const slotY = panelY - 0.06 * S;
  const slotLipY = panelY + 0.08 * S;

  // ---- 1. Painted steel station locker panel & narrow coin slot escutcheon
  const panelDur = 0.88;
  const panelScale = (u: number): number => {
    if (!flat) return S;
    if (u < 0.07) return S * (0.76 + 0.24 * ease.outCubic(u / 0.07));
    if (u <= 0.78) return S;
    const s = 1 - ease.in(Math.min(1, (u - 0.78) / 0.16));
    return s < 0.2 ? 0 : S * s;
  };
  const clinkPulse = (u: number): number => {
    const t = u * panelDur;
    if (t < CLINK - 0.03) return 0;
    if (t < CLINK + 0.06) return ease.out((t - (CLINK - 0.03)) / 0.09);
    return Math.max(0, 1 - ease.out((t - (CLINK + 0.06)) / 0.48));
  };
  fx.shape(lockerSlotPanel, {
    name: 'lockerPanel',
    dur: panelDur,
    pos: [0, panelY],
    size: panelScale,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.82], [0.05, 1], [0.76, 1], [0.95, 0], [1, 0]),
    glow: flat ? 0.1 : 0.48,
    p: { clink: clinkPulse, slotGlow: fx.p.slotGlow, solid: flat ? 1 : 0 },
  });

  // ---- 2. Gleaming brass token dropping from overhead light cleanly into the narrow vertical slot
  const coinDur = 0.38;
  const coinQuad = 0.4 * S * fx.p.coinSize;
  const dropStartY = slotLipY + (0.74 * fx.p.dropHeight) * S;
  const dropEndY = slotY - 0.28 * S;
  const coinY = (u: number): number => dropStartY + (dropEndY - dropStartY) * ease.in(Math.min(1, u / 0.9));
  fx.shape(lockerBrassToken, {
    name: 'brassToken',
    dur: coinDur,
    pos: (u) => [0, coinY(u)],
    size: (u) => (u > 0.94 ? 0 : coinQuad),
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.85], [0.06, 1], [0.82, 1], [0.96, 0], [1, 0]),
    glow: flat ? 0.2 : 0.88,
    p: {
      radius: 0.56,
      turn: ramp(0.96, 0.42, ease.inOut),
      slash: ramp(-1.05, 1.15, ease.outCubic),
      clipY: (u) => (slotLipY - coinY(u)) / Math.max(coinQuad, 1e-4),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Metallic clink glint star snapping right at the coin slot lip on impact
  const starQuad = 0.55 * S * (0.55 + 0.45 * fx.p.clinkBright);
  fx.shape(lockerClinkStar, {
    name: 'clinkFlash',
    at: CLINK - 0.01,
    dur: 0.34,
    pos: [0, slotLipY],
    size: flat ? (u) => starQuad * bump(0.24)(u) : (u) => starQuad * (0.45 + 0.65 * ease.outCubic(u)),
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: flat ? 1 : keys([0, 0], [0.18, 0.96], [0.94, 0], [1, 0]),
    glow: flat ? 0.25 : 1,
    p: {
      reach: 0.68,
      rot: calm ? 0.35 : ramp(phase * 0.6, phase * 0.6 + 0.7, ease.out),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Short metallic acoustic ring expanding outward from the coin slot
  const ringQuad = S * 1.12 * fx.p.ringSpread;
  if (flat) {
    fx.shape(solidRing, {
      name: 'clinkRing',
      at: CLINK,
      dur: 0.46,
      pos: [0, slotY],
      size: ringQuad,
      color: 'primary',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.18, 0.88, ease.outCubic), width: ramp(0.1 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'clinkRing',
      at: CLINK,
      dur: 0.5,
      pos: [0, slotY],
      size: ringQuad,
      color: 'primary',
      color2: 'core',
      color3: 'accent',
      alpha: keys([0, 0.15], [0.15, 0.85], [0.94, 0], [1, 0]),
      glow: 0.9,
      p: { radius: ramp(0.18, 0.86, ease.outCubic), width: ramp(0.11, 0.022, ease.out), bloom: 0.85 },
    });
  }

  // ---- 5. Spray of bright metallic specks bursting up from the narrow slot lip and falling under gravity
  fx.sprites({
    name: 'coinSparks',
    at: CLINK,
    sprite: 'spark',
    count: fx.p.coinSpark * k,
    emit: 0.04,
    life: flat ? [0.24, 0.42] : [0.28, 0.5],
    from: { shape: 'line', from: [-0.08 * S, slotLipY], to: [0.08 * S, slotLipY] },
    dir: UP,
    spread: 1.85,
    speed: [(calm ? 1.0 : 1.7) * S, (calm ? 2.1 : 3.6) * S],
    drag: 4.2,
    gravity: 4.8 * S,
    size: [0.048 * scale, 0.088 * scale],
    aspect: [2.2, 4.0],
    sizeOver: fall(0.32),
    alphaOver: pix ? undefined : fade(0.05, 0.45),
    color: ['core', 'primary', 'accent'],
    glow: flat ? 0.25 : 1,
  });

  // ---- 6. Bright overhead-light glint motes twinkling around the slot and settling softly
  fx.sprites({
    name: 'glintMotes',
    at: CLINK + 0.02,
    sprite: 'flare',
    count: fx.p.glints * k,
    emit: 0.1,
    life: [0.24, 0.44],
    from: { shape: 'disc', r: 0.48 * S, at: [0, slotLipY] },
    dir: UP,
    spread: 2.2,
    speed: [0.3 * S, 0.95 * S],
    drag: 3.0,
    gravity: 1.85 * S,
    size: [0.075 * scale, 0.135 * scale],
    sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.75, 0.8], [1, 0]) : bump(0.32),
    alphaOver: pix ? undefined : bump(0.35),
    spin: calm ? 0 : [-2.6, 2.6],
    color: ['core', 'accent', 'primary'],
    glow: flat ? 0.25 : 1,
  });

  // ---- 7. Overhead metallic clink light
  fx.light({
    name: 'light',
    dur: 0.82,
    pos: [0, slotLipY],
    color: 'primary',
    intensity: keys([0, 0.18], [CLINK / 0.82, 1.35 * (0.55 + 0.45 * fx.p.clinkBright)], [0.72, 0.28], [1, 0]),
    radius: S * 2.8,
  });

  // ---- Sound & subtle feel
  fx.sound('coin', { at: CLINK, volume: 0.75, pitch: 1.05 });
  fx.sound('sparkle', { at: CLINK + 0.04, volume: 0.45, pitch: 1.2 });
  if (!calm) {
    fx.feel({ at: CLINK, shake: 0.06, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'ambient.left-luggage-lockers',
  title: 'Left Luggage Lockers',
  category: 'ambient',
  use: 'A gleaming brass token drops into a narrow slot on a painted steel station locker panel, catching overhead light with a spray of bright specks and a short metallic ring.',
  find: {
    en: ['coin slot clink', 'brass token drop', 'luggage locker', 'station locker', 'coin insert', 'metallic clink', 'vending slot'],
    zh: ['寄存柜投币', '黄铜代币', '投币口叮当', '储物柜硬币', '金属清脆声'],
  },
  events: ['pickup.coin', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  // At panelSize 1.9, coinSize 1.65, dropHeight 1.7 and ringSpread 1.75 the drop start and outer ring stay within 4.0 units.
  extentMax: 4.0,
  elemental: true,
  source: 'left-luggage-lockers/brass-token-slot-clink',
  params: {
    panelSize: { default: 1.2, min: 0.65, max: 1.9, about: 'Half-size of the painted steel locker panel in units; 1.2 frames a close-up coin lock.' },
    coinSize: { default: 1.0, min: 0.55, max: 1.65, about: 'Size of the gleaming brass token dropping into the narrow locker slot.' },
    dropHeight: { default: 1.0, min: 0.45, max: 1.7, about: 'How high above the narrow slot lip the brass token begins its drop.' },
    coinSpark: { default: 18, min: 0, max: 42, about: 'Bright metallic sparks sprayed from the slot lip on impact; 0 for none.' },
    clinkBright: { default: 1.0, min: 0.3, max: 2.0, about: 'Brilliance and reach of the overhead light glint star and metallic clink flash.' },
    ringSpread: { default: 1.0, min: 0.45, max: 1.75, about: 'How wide the short metallic acoustic ring expands from the coin slot.' },
    glints: { default: 10, min: 0, max: 26, about: 'Bright settling motes and star glints lingering after the clink; 0 for none.' },
    slotGlow: { default: 1.0, min: 0.25, max: 2.0, about: 'Strength of the warm slot lip glow and locker latch indicator lamp.' },
  },
  variants: {
    brassStation: {
      about: 'Warm vintage railway brass token dropping into a deep slate-blue steel locker with generous golden sparks.',
      colors: ['#ffd166', '#3d5a80', '#ff9f1c'],
      params: { coinSpark: 28, clinkBright: 1.5, slotGlow: 1.5 },
    },
    silverNickel: {
      about: 'Crisp pale silver coin clinking briskly into a cool steel slot with a wide metallic ringing ripple.',
      colors: ['#d8e2dc', '#4a5759', '#90e0ef'],
      speed: 1.25,
      params: { coinSize: 0.85, ringSpread: 1.55, coinSpark: 22 },
    },
    arcadeToken: {
      about: 'Chunky neon-cyan token snapping into a glowing game-parlor slot with dense magenta sparks and star glints.',
      colors: ['#38f2ff', '#5e2bff', '#ff47c2'],
      params: { coinSize: 1.4, coinSpark: 36, clinkBright: 1.8, glints: 20 },
    },
    nightCorridor: {
      about: 'Quiet after-hours single clink under dim corridor light with sparse motes and no expanding ring.',
      speed: 0.8,
      params: { clinkBright: 0.65, coinSpark: 8, glints: 6 },
      parts: { clinkRing: { off: true } },
      volume: 0.6,
    },
    pocketLocker: {
      about: 'Compact luggage box slot with a smaller steel panel, quick short drop and lighter sparks.',
      params: { panelSize: 0.85, dropHeight: 0.7, coinSpark: 12, glints: 7 },
      volume: 0.75,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
