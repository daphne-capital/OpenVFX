import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { cartridgeBody } from '../../shapes/smoke-cartridge-dust-blow.ts';

type Param =
  | 'puffCount'
  | 'liftHeight'
  | 'greyTone'
  | 'blowSpeed'
  | 'cartridgeSize'
  | 'curlSpread'
  | 'flecks'
  | 'pinGlints';

/** Total play duration in seconds (clean timing for rising dust curl and gentle settle). */
const DURATION = 1.5;
/** Emission slices across the cartridge slot mouth so puffs lift in wave order as the breath crosses. */
const SLICES = 4;

/**
 * Cartridge dust blow: a breath sweeps across the bottom pin slot of a retro game cartridge, lifting a thin grey
 * dust fleck into a curling puff that rises over the front label and thins out in still air while the clean pins glint.
 * `calm` is the reduced-motion version: a slower gentle lift with calm mist and no camera nudge or flying specks.
 */
function buildCartridgeBlow(fx: Fx<Param>, calm: boolean): void {
  const { puffCount, liftHeight, greyTone, blowSpeed, cartridgeSize, curlSpread, flecks, pinGlints } = fx.p;
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  const chunk = Math.sqrt(fx.look.chunk);

  // Ground the cartridge slightly lower-left so the breath sweeps in from the left and the curling dust plume
  // billows boldly across the front label and up into the open air above the cartridge.
  const cartCenterX = -0.22 * cartridgeSize;
  const cartCenterY = -0.44 * cartridgeSize;
  const quadHalfW = 1.32 * cartridgeSize;
  const quadHalfH = 1.32 * cartridgeSize;
  const slotHalfW = 0.54 * quadHalfW;
  const slotY = cartCenterY - 0.57 * quadHalfH;

  // Breath sweep and dust clear timeline inside DURATION = 1.5 s.
  const bodyDur = 1.36;
  const blowStart = 0.10;
  const blowDur = Math.min(0.54, Math.max(0.22, (calm ? 0.42 : 0.34) / blowSpeed));
  const blowEnd = blowStart + blowDur;

  const clearAt = (u: number): number => {
    const t = u * bodyDur;
    const f = clamp01((t - blowStart) / Math.max(blowDur, 0.06));
    return calm ? ease.smooth(f) : ease.outCubic(f);
  };

  const visAt = (u: number): number => {
    const t = u * bodyDur;
    if (t < 0.07) return ease.outCubic(clamp01(t / 0.07));
    const exitStart = Math.max(blowEnd + 0.40, 0.94);
    if (t <= exitStart) return 1;
    return 1 - ease.smooth(clamp01((t - exitStart) / (bodyDur - 0.04 - exitStart)));
  };

  const sheenAt = (u: number): number => {
    const t = u * bodyDur;
    const start = blowStart + blowDur * 0.50;
    return ease.smooth(clamp01((t - start) / 0.38));
  };

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // 1. Retro game cartridge shell with label window, pin slot, and initial dust strip cleared by the breath.
  fx.shape(cartridgeBody, {
    name: 'cartridgeShell',
    dur: bodyDur,
    pos: [cartCenterX, cartCenterY],
    size: [quadHalfW, quadHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.16 : 0,
    p: {
      clear: clearAt,
      dustTone: greyTone,
      vis: visAt,
      sheen: sheenAt,
      solid: flat ? 1 : 0,
      line: chunk,
    },
  });

  // 2. Twin smooth J-curving breath streamlines sweeping from the left across the slot opening and curling up over the label.
  const breathW = (0.058 + 0.036 * curlSpread) * (flat ? chunk : 1);
  const breathDur = blowDur + 0.18;
  for (let b = 0; b < 2; b += 1) {
    const sign = b === 0 ? 1 : -1;
    const yOff = sign * 0.095 * cartridgeSize;
    fx.ribbon({
      name: 'breathStream',
      at: blowStart + b * 0.03,
      dur: breathDur,
      path: (s, u) => {
        // Smooth continuous bezier-like J-hook: enters from the left, sweeps across the slot, curves organically up & back.
        const t = s;
        const xStart = cartCenterX - slotHalfW * 1.85;
        const xApex = cartCenterX + slotHalfW * (1.25 + 0.30 * curlSpread);
        const xEnd = cartCenterX + (0.15 + 0.35 * curlSpread) * cartridgeSize;
        const yApex = slotY + yOff + (0.35 + 0.25 * liftHeight) * cartridgeSize;
        const yEnd = slotY + yOff + (1.35 + 0.85 * liftHeight) * cartridgeSize;
        const inv = 1 - t;
        const x = inv * inv * xStart + 2 * inv * t * xApex + t * t * xEnd;
        const y = inv * inv * (slotY + yOff) + 2 * inv * t * yApex + t * t * yEnd + u * 0.16 * liftHeight * t * cartridgeSize;
        return [x, y];
      },
      head: (u) => ease.outCubic(clamp01(u / 0.66)),
      tail: (u) => ease.in(clamp01((u - 0.22) / 0.72)),
      width: keys([0, breathW * 0.45], [0.22, breathW], [0.75, breathW * 0.72], [0.95, 0]),
      taper: (s) => 0.4 + 0.6 * Math.sin(s * Math.PI),
      color: own('breathStream') ? ['primary', 'secondary'] : ['accent', hot('breathStream'), 'primary'],
      alpha: flat ? 1 : fall(0.76),
      glow: soft ? 0.62 : 0.1,
      segments: 20,
    });
  }

  // Soft breath/clean highlight light shared under breathStream.
  fx.light({
    name: 'breathStream',
    at: blowStart,
    dur: blowDur + 0.35,
    pos: [cartCenterX + 0.15 * cartridgeSize, slotY + 0.35 * cartridgeSize],
    color: 'accent',
    intensity: keys([0, 0], [0.28, 0.9], [0.75, 0.55], [1, 0]),
    radius: 2.0 * cartridgeSize,
  });

  // 3. Sculpted curling dust wisp rising boldly out of the slot mouth, arching over the front label into open air.
  const curlW = (0.095 + 0.085 * greyTone) * (0.78 + 0.24 * curlSpread) * (flat ? chunk : 1);
  const curlAt = blowStart + 0.05;
  const curlDur = Math.min(1.02, DURATION - curlAt - 0.14);
  fx.ribbon({
    name: 'dustCurl',
    at: curlAt,
    dur: curlDur,
    path: (s, u) => {
      const lift = (1.15 + 1.05 * liftHeight) * cartridgeSize;
      const rise = Math.pow(s, 0.92) * lift * (0.50 + 0.58 * ease.outCubic(u));
      const archX =
        cartCenterX +
        Math.sin(s * Math.PI * 1.28 - 0.25) * 0.62 * curlSpread * cartridgeSize +
        lerp(-0.15, 0.72 * curlSpread, s) * cartridgeSize;
      const sway = Math.sin(u * 4.0 + s * 3.4) * 0.08 * curlSpread * (calm ? 0.25 : 1);
      return [archX + sway, slotY + 0.08 * cartridgeSize + rise];
    },
    head: (u) => ease.outCubic(clamp01(u / 0.50)),
    tail: (u) => ease.smooth(clamp01((u - 0.34) / 0.62)),
    width: keys([0, curlW * 0.35], [0.26, curlW], [0.70, curlW * 0.80], [0.95, 0]),
    taper: (s) => 0.42 + 0.58 * Math.sin(s * Math.PI),
    color: ['accent', 'primary', 'secondary'],
    alpha: flat ? 1 : fade(0.16, 0.48),
    glow: soft ? 0.24 : 0,
    segments: 22,
  });

  // Helper to split counts cleanly across the slot mouth without `continue`.
  const share = (total: number, i: number): number =>
    Math.round((total * (i + 1)) / SLICES) - Math.round((total * i) / SLICES);

  // 4. Billowing dust puffs lifting boldly out of the slot mouth, curling over the label into the open air above.
  const puffTotal = calm ? Math.round(puffCount * 0.45) : Math.round(puffCount);
  if (puffTotal >= 1) {
    const puffLifeMax = calm ? 0.68 : 0.86;
    const puffScale = (0.82 + 0.52 * greyTone) / Math.sqrt(fx.look.chunk);
    for (let i = 0; i < SLICES; i += 1) {
      const count = share(puffTotal, i);
      if (count > 0) {
        const s0 = i / SLICES;
        const s1 = (i + 1) / SLICES;
        const at = blowStart + blowDur * s0 * 0.85;
        const emit = Math.max(0.03, blowDur * (s1 - s0));
        const maxLife = Math.max(0.26, Math.min(puffLifeMax, DURATION - at - emit - 0.14));
        const x0 = cartCenterX + lerp(-slotHalfW * 0.88, slotHalfW * 0.88, s0);
        const x1 = cartCenterX + lerp(-slotHalfW * 0.88, slotHalfW * 0.88, s1);
        fx.sprites({
          name: 'dustPuffs',
          sprite: 'puff',
          count: count * n,
          at,
          emit,
          life: [maxLife * 0.62, maxLife],
          from: { shape: 'line', from: [x0, slotY], to: [x1, slotY + 0.05] },
          dir: Math.PI * 0.30,
          spread: 0.78 * (0.72 + 0.28 * curlSpread),
          speed: calm ? [0.65, 1.25] : [1.25 * (0.7 + 0.3 * liftHeight), 2.35 * (0.7 + 0.3 * liftHeight)],
          drag: 1.15,
          gravity: -(2.5 + 2.5 * liftHeight) * (calm ? 0.55 : 1),
          size: pix
            ? [0.17 * puffScale * cartridgeSize, 0.27 * puffScale * cartridgeSize]
            : [0.23 * puffScale * cartridgeSize, 0.40 * puffScale * cartridgeSize],
          sizeOver: pix ? keys([0, 0.4], [0.28, 1], [0.76, 0.75], [1, 0]) : keys([0, 0.38], [0.34, 1.32], [1, 0]),
          rot: [0, 6.28],
          spin: [-1.4, 1.4],
          color: ['primary', 'accent', 'secondary'],
          alpha: flat ? 0.94 : 0.68 + 0.24 * greyTone,
          alphaOver: pix ? undefined : fade(0.15, 0.45),
          glow: soft ? 0.20 : 0,
        });
      }
    }
  }

  // 5. Fine loose lint specks kicked out of the slot by the breath and drifting back down with real gravity.
  const fleckTotal = calm ? Math.round(flecks * 0.35) : Math.round(flecks);
  if (fleckTotal >= 1) {
    const fleckLifeMax = calm ? 0.42 : 0.60;
    for (let i = 0; i < SLICES; i += 1) {
      const count = share(fleckTotal, i);
      if (count > 0) {
        const s0 = i / SLICES;
        const s1 = (i + 1) / SLICES;
        const at = blowStart + blowDur * s0 * 0.85;
        const emit = Math.max(0.03, blowDur * (s1 - s0));
        const maxLife = Math.max(0.18, Math.min(fleckLifeMax, DURATION - at - emit - 0.14));
        const x0 = cartCenterX + lerp(-slotHalfW * 0.88, slotHalfW * 0.88, s0);
        const x1 = cartCenterX + lerp(-slotHalfW * 0.88, slotHalfW * 0.88, s1);
        fx.sprites({
          name: 'dustFlecks',
          sprite: 'shard',
          count: count * n,
          at,
          emit,
          life: [maxLife * 0.58, maxLife],
          from: { shape: 'line', from: [x0, slotY], to: [x1, slotY] },
          dir: Math.PI * 0.24,
          spread: 1.05,
          speed: calm ? [0.75, 1.4] : [1.65, 3.15],
          drag: 1.4,
          gravity: calm ? 2.2 : 4.8,
          size: pix ? [0.055, 0.085] : [0.06, 0.10],
          aspect: pix ? [1, 1.15] : [1.1, 1.9],
          sizeOver: keys([0, 0.55], [0.18, 1], [0.76, 0.8], [1, 0]),
          rot: [0, 6.28],
          spin: [-5, 5],
          color: ['accent', 'primary', 'secondary'],
          alphaOver: pix ? undefined : fall(0.65),
          glow: soft ? 0.30 : 0,
        });
      }
    }
  }

  // 6. Clean contact-pin glints flashing across the exposed slot once the dust puff clears the pins.
  const glintTotal = calm ? Math.round(pinGlints * 0.5) : Math.round(pinGlints);
  if (glintTotal >= 1) {
    const glintAt = blowStart + blowDur * 0.55;
    const glintLife = Math.max(0.18, Math.min(0.36, bodyDur - glintAt - 0.14));
    const gs = (0.86 + 0.28 * cartridgeSize) * (soft ? 1.28 : 1);
    fx.sprites({
      name: 'pinGlints',
      sprite: 'flare',
      count: glintTotal * n,
      at: glintAt,
      emit: 0.22,
      life: [glintLife * 0.58, glintLife],
      from: { shape: 'line', from: [cartCenterX - slotHalfW * 0.88, slotY], to: [cartCenterX + slotHalfW * 0.88, slotY] },
      dir: Math.PI * 0.5,
      spread: 0.9,
      speed: [0.12, 0.35],
      drag: 2.5,
      gravity: -0.7,
      size: [0.065 * gs, 0.11 * gs],
      sizeOver: keys([0, 0.22], [0.28, 1], [0.72, 0.76], [1, 0]),
      color: own('pinGlints') ? ['primary', 'secondary'] : [hot('pinGlints'), 'accent'],
      alphaOver: pix ? undefined : bump(0.35),
      glow: soft ? 0.85 : 0.2,
    });
  }

  if (!calm) {
    fx.feel({ at: blowStart + 0.04, shake: 0.06 });
  }
  fx.sound('whoosh', { at: blowStart, pitch: 1.02 + 0.26 * blowSpeed, volume: 0.72 });
  fx.sound('sparkle', { at: Math.min(0.85, blowStart + blowDur * 0.65), pitch: 1.18, volume: 0.58 });
}

export default defineEffect({
  id: 'smoke.cartridge-dust-blow',
  title: 'Cartridge dust blow',
  category: 'smoke',
  kind: 'vapour',
  objects: ['cartridgeShell'],
  use: 'Play on an old cartridge, slot or retro prop when a breath crosses the bottom opening, lifting a curling puff of grey dust over the label and leaving the pins glinting clean.',
  find: {
    en: [
      'cartridge dust', 'blow cartridge', 'dust puff', 'retro cartridge', 'slot dust',
      'contact pins', 'breath puff', 'dust curl', 'lint blow', 'clean slot',
    ],
    zh: ['卡带吹灰', '吹卡带', '卡槽灰尘', '灰尘卷起', '金手指清洁', '复古卡带'],
  },
  events: ['ui.ready', 'spawn', 'debuff.clear'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  // Measured reach at max params is ~2.6 units; 3.2 gives clean margin without excess empty border.
  extentMax: 3.2,
  elemental: true,
  params: {
    puffCount: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Number of billowing dust puffs rising out of the cartridge slot mouth; 0 for none.',
    },
    liftHeight: {
      default: 1,
      min: 0.45,
      max: 1.75,
      about: 'How high the blown dust puffs and curling wisp rise over the front label.',
    },
    greyTone: {
      default: 0.55,
      min: 0.15,
      max: 1,
      about: 'Muted grey dustiness and fullness of the slot clump, puffs and curling plume: 0.15 crisp light mist, 1.0 dense dusty slate.',
    },
    blowSpeed: {
      default: 1,
      min: 0.55,
      max: 1.8,
      about: 'How swiftly the breath sweeps across the cartridge slot opening.',
    },
    cartridgeSize: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Overall size of the retro game cartridge shell, label window and pin slot.',
    },
    curlSpread: {
      default: 1,
      min: 0.35,
      max: 1.75,
      about: 'How wide the sweeping breath streamlines and curling dust wisp arc across the label.',
    },
    flecks: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Loose dust flecks kicked out of the slot mouth and falling with gravity; 0 for none.',
    },
    pinGlints: {
      default: 8,
      min: 0,
      max: 20,
      about: 'Clean contact-pin glints flashing across the bottom slot once the dust clears; 0 for none.',
    },
  },
  variants: {
    atticCart: {
      about: 'A dusty grey retro cartridge from an attic shelf blown with tall curling slate puffs and dense lint flecks.',
      colors: ['#b8c0cc', '#5b6370', '#f0cf70', '#ffffff'],
      params: { puffCount: 34, greyTone: 0.92, liftHeight: 1.45, flecks: 30 },
    },
    goldEdition: {
      about: 'A prized collector gold cartridge cleared by a crisp brisk breath with bright pin glints and light mist.',
      colors: ['#f5cc4c', '#8f5e18', '#fff5a8', '#ffffff'],
      params: { blowSpeed: 1.55, greyTone: 0.25, pinGlints: 18, puffCount: 12 },
    },
    midnightClear: {
      about: 'A cool indigo-cyan handheld cartridge swept by a broad curling breath and wide shimmering plumes.',
      colors: ['#63d2ff', '#2a3d73', '#d4f6ff', '#f0ffff'],
      params: { curlSpread: 1.55, liftHeight: 1.35, cartridgeSize: 1.15 },
    },
    cardDustWipe: {
      about: 'A sweep across the lower edge of a card lifts a cloud of warm gray dust and scatters loose grains to the right.',
      colors: ['#b4aca1', '#696563', '#dad0be', '#fff6dd'],
      speed: 1.15,
      glow: 0,
      params: {
        puffCount: 38, liftHeight: 0.5, greyTone: 0.54, blowSpeed: 0.64,
        cartridgeSize: 1.4, curlSpread: 1.65, flecks: 32, pinGlints: 7,
      },
      parts: {
        cartridgeShell: { off: true }, breathStream: { off: true }, dustCurl: { off: true },
        dustPuffs: { size: 0.83 }, dustFlecks: { size: 1.6 },
      },
    },
    quickPuff: {
      about: 'A compact, quick slot blow with slim crisp breath lines and no lingering dust puffs or flecks.',
      colors: ['#e06c9f', '#4e3c6e', '#ffe07d'],
      speed: 1.25,
      params: { cartridgeSize: 0.8, blowSpeed: 1.65, puffCount: 0, flecks: 0 },
      parts: { dustPuffs: { off: true }, dustFlecks: { off: true } },
    },
  },
  source: 'cartridge-dust-blow/slot-mouth-grey-puff-lift',
  build(fx) {
    buildCartridgeBlow(fx, false);
  },
  reduced(fx) {
    buildCartridgeBlow(fx, true);
  },
});
