import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { clayAccountingToken, clayClickRim, clayCounterPlinth } from '../../shapes/earth-clay-accounting-tokens.ts';

type Params =
  | 'stackHeight'
  | 'dropGap'
  | 'dustCount'
  | 'discRadius'
  | 'discThickness'
  | 'stackWobble'
  | 'stampGlow'
  | 'motes';

const UP = Math.PI / 2;
const DURATION = 2.6;
// Counter surface sits slightly below centre so the growing column of clay discs climbs cleanly into the middle.
const BASE_Y = -0.62;

/** Shared builder for standard and reduced-motion versions so parts, timings and sounds stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.stackHeight);
  const gap = fx.p.dropGap;
  const discR = fx.p.discRadius;
  const discT = fx.p.discThickness;
  const wobble = fx.p.stackWobble;
  const glowAmt = fx.p.stampGlow;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Landing schedule: first disc drops cleanly at 0.14 s, each subsequent disc lands `gap` seconds later.
  const firstLand = 0.14;
  const fallDur = calm ? 0.10 : 0.16;
  const dropH = calm ? 0.22 : 0.62;
  const settleEnd = DURATION * 0.94;
  const exitStart = DURATION * 0.80;

  // Unified clean exit curve for counter & stacked tokens (flat themes shrink smoothly with zero ghost crumbs).
  const exitScaleAt = (tSec: number): number => {
    if (tSec <= exitStart) return 1;
    const x = clamp01((tSec - exitStart) / Math.max(0.1, settleEnd - exitStart));
    if (flat) {
      const s = 1 - ease.in(x);
      return s < 0.24 ? 0 : s;
    }
    return 1 - 0.08 * ease.in(x);
  };
  const exitAlphaAt = (tSec: number): number => {
    if (flat) return 1;
    if (tSec <= exitStart) return 1;
    return 1 - ease.in(clamp01((tSec - exitStart) / Math.max(0.1, settleEnd - exitStart)));
  };

  // Pre-compute deterministic slight hand-stacked x-offsets per disc so every token rests naturally on the one below.
  const offsets: number[] = [];
  let runX = 0;
  for (let i = 0; i < count; i += 1) {
    const stepOff = i === 0 ? 0 : (fx.rand.next() - 0.5) * 2 * wobble * discR;
    // Gently pull back toward centre so tall stacks look organically hand-balanced rather than drifting off-frame.
    runX = runX * 0.55 + stepOff;
    offsets.push(runX);
  }

  // ---- 1. Merchant's stone counting counter plinth & cast column shadow (drawn in 3/4 elliptical perspective
  // matching the clay discs' 0.46 foreshortening so it lies flat as a counter top in every view).
  const plinthW = discR * 2.15;
  const plinthH = plinthW * 0.48;
  fx.shape(clayCounterPlinth, {
    name: 'counter',
    dur: settleEnd,
    pos: [0, BASE_Y - discT * 0.42],
    size: [
      (u) => {
        const t = u * settleEnd;
        const intro = t < 0.12 ? 0.45 + 0.55 * ease.outCubic(t / 0.12) : 1;
        return plinthW * intro * exitScaleAt(t);
      },
      (u) => {
        const t = u * settleEnd;
        const intro = t < 0.12 ? 0.45 + 0.55 * ease.outCubic(t / 0.12) : 1;
        return plinthH * intro * exitScaleAt(t);
      },
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.14 : 0,
    alpha: (u) => {
      const t = u * settleEnd;
      const intro = flat ? 1 : t < 0.1 ? 0.35 + 0.65 * (t / 0.1) : 1;
      return intro * exitAlphaAt(t);
    },
    p: {
      radius: 0.78,
      shadow: (u) => {
        const t = u * settleEnd;
        const landed = clamp01((t - firstLand) / Math.max(0.1, (count - 1) * gap + 0.1));
        return 0.28 + 0.24 * landed;
      },
      lamp: glowAmt,
    },
  });

  // ---- 2. Stacked hand-molded clay accounting tokens dropping one by one from bottom to top.
  const tokenQuad = discR * 1.48;
  const thickUv = Math.min(0.42, (discT / tokenQuad) * 1.05);
  const ringW = discR * 2.15;
  const ringH = ringW * 0.48;
  const clickW = (0.048 + 0.024 * glowAmt) * (flat ? Math.sqrt(chunk) * 0.92 : 1.0);
  const dustPerDisc = fx.p.dustCount > 0 ? Math.max(2, Math.round((fx.p.dustCount * k) / count)) : 0;

  for (let i = 0; i < count; i += 1) {
    const landAt = firstLand + i * gap;
    const appearAt = Math.max(0, landAt - fallDur);
    const tokenDur = Math.max(0.25, settleEnd - appearAt);
    const slotX = offsets[i] ?? 0;
    const slotY = BASE_Y + i * discT;
    const fallFrac = (landAt - appearAt) / tokenDur;

    fx.shape(clayAccountingToken, {
      name: 'tokens',
      at: appearAt,
      dur: tokenDur,
      pos: (u) => {
        const t = appearAt + u * tokenDur;
        const sc = exitScaleAt(t);
        const curY = BASE_Y + i * discT * sc;
        const curX = slotX * sc;
        if (t < landAt) {
          const f = clamp01((t - appearAt) / Math.max(0.02, landAt - appearAt));
          return [curX, curY + dropH * (1 - ease.in(f))];
        }
        // Subtle settled micro-bounce right after landing.
        const since = t - landAt;
        const bounce = !calm && since < 0.12 ? Math.sin((since / 0.12) * Math.PI) * 0.045 * discT : 0;
        return [curX, curY + bounce];
      },
      size: (u) => {
        const t = appearAt + u * tokenDur;
        const pop = u < fallFrac * 0.5 ? 0.65 + 0.35 * ease.out(u / Math.max(0.01, fallFrac * 0.5)) : 1;
        return tokenQuad * pop * exitScaleAt(t);
      },
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: soft ? 0.14 : 0,
      alpha: (u) => {
        const t = appearAt + u * tokenDur;
        const enter = flat ? 1 : clamp01((t - appearAt) / 0.05);
        return enter * exitAlphaAt(t);
      },
      p: {
        radius: 0.72,
        thick: thickUv,
        squash: (u) => {
          const since = appearAt + u * tokenDur - landAt;
          if (calm || since < 0 || since > 0.14) return 0;
          return 0.16 * Math.sin((since / 0.14) * Math.PI);
        },
        tokenId: i + 1,
        stampGlow: glowAmt,
      },
    });

    // ---- 4. Faint puffs of clay dust lifting from each disc rim and settling back down with real gravity.
    // Short crisp dust puffs (max 0.36 s) keep simultaneous draw items well within the 16-item budget even at 8 discs.
    if (dustPerDisc > 0) {
      fx.sprites({
        name: 'rimDust',
        sprite: 'puff',
        at: landAt,
        emit: 0.03,
        count: dustPerDisc,
        life: [0.24, 0.36],
        from: { shape: 'box', w: discR * 1.95, h: discT * 0.45, at: [slotX, slotY - discT * 0.25] },
        dir: UP,
        spread: calm ? 0.8 : 1.95,
        speed: calm ? [0.45, 0.85] : [0.90, 1.65],
        gravity: 2.0,
        drag: 2.2,
        size: [0.088, 0.145],
        sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.35], [0.24, 1], [0.78, 0.82], [1, 0.12]),
        alphaOver: pix ? undefined : fade(0.08, 0.35),
        color: ['primary', 'secondary', 'accent'],
        glow: soft ? 0.24 : 0,
      });
    }

    // ---- Tactile click feel & timed ceramic token sounds per landing.
    fx.feel({ at: landAt, shake: 0.05 + 0.015 * i, zoom: i === count - 1 ? 0.015 : 0 });
    fx.sound('pop', { at: landAt, pitch: 0.92 + 0.07 * i, volume: 0.42 });
  }

  // ---- 3. Soft ceramic click ring expanding horizontally around whichever clay disc most recently landed.
  // Reusing one shape layer keeps total draw items well below the 16-item budget at every stackHeight and dropGap.
  const ringSpan = Math.min(gap * 0.96, 0.40);
  const ringLayerDur = Math.max(0.42, (count - 1) * gap + ringSpan);
  const ringActive = (u: number): { idx: number; local: number } => {
    const t = firstLand + u * ringLayerDur;
    const raw = Math.floor((t - firstLand) / Math.max(0.01, gap));
    const idx = Math.max(0, Math.min(count - 1, raw));
    const dt = t - (firstLand + idx * gap);
    return { idx, local: dt >= 0 && dt <= ringSpan ? dt / ringSpan : -1 };
  };
  fx.shape(clayClickRim, {
    name: 'clickRings',
    at: firstLand,
    dur: ringLayerDur,
    pos: (u) => {
      const { idx } = ringActive(u);
      return [offsets[idx] ?? 0, BASE_Y + idx * discT - discT * 0.38];
    },
    size: [ringW, ringH],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.88 : 0.14,
    alpha: flat
      ? 1
      : (u) => {
          const { local } = ringActive(u);
          if (local < 0) return 0;
          const a = local < 0.14 ? ease.out(local / 0.14) : 1 - (local - 0.14) / 0.86;
          return clamp01(a * 0.90 * Math.min(1.15, glowAmt));
        },
    p: {
      radius: (u) => {
        const { local } = ringActive(u);
        if (local < 0) return 0.34;
        return 0.34 + 0.42 * ease.outCubic(local);
      },
      width: (u) => {
        const { local } = ringActive(u);
        if (local < 0) return 0;
        if (flat) {
          if (local < 0.10) return clickW * ease.out(local / 0.10);
          if (local > 0.86) return 0;
          return clickW * (1 - 0.62 * ((local - 0.10) / 0.76));
        }
        return clickW * (1 - 0.92 * ease.out(local));
      },
    },
  });

  // Warm merchant counter-lamp light pool pulsing subtly as the stack climbs (grouped with clickRings).
  fx.light({
    name: 'clickRings',
    at: firstLand * 0.5,
    dur: settleEnd - firstLand * 0.5,
    pos: [0, BASE_Y + count * discT * 0.5],
    color: 'accent',
    intensity: (u) => {
      const base = (0.55 + 0.45 * glowAmt) * (u < 0.12 ? ease.out(u / 0.12) : 1);
      return u > 0.78 ? base * (1 - ease.in((u - 0.78) / 0.22)) : base;
    },
    radius: discR * 4.2,
  });

  // ---- 5. Dusty counter-lamp motes lifting gently upward beside the growing clay column (real buoyant gravity).
  const moteCount = Math.round(fx.p.motes * k);
  const stackTopY = BASE_Y + (count - 1) * discT;
  fx.sprites({
    name: 'motes',
    sprite: 'mote',
    at: firstLand,
    emit: Math.max(0.4, (count - 1) * gap + 0.35),
    count: moteCount,
    life: [0.55, 0.92],
    from: { shape: 'box', w: discR * 2.1, h: Math.max(0.35, stackTopY - BASE_Y + 0.3), at: [0, (BASE_Y + stackTopY) * 0.5] },
    dir: UP,
    spread: calm ? 0.35 : 0.75,
    speed: calm ? [0.18, 0.36] : [0.28, 0.60],
    gravity: -0.62,
    drag: 0.85,
    wobble: calm ? { amp: 0.03, freq: 0.6 } : { amp: 0.08, freq: 1.2 },
    size: [0.05, 0.084],
    sizeOver: pix ? keys([0, 0.4], [0.18, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.78, 0.8], [1, 0.15]),
    alphaOver: pix ? undefined : fade(0.14, 0.35),
    color: ['core', 'accent', 'primary'],
    glow: soft ? 0.88 : 0.1,
  });

  // Gentle final settle shimmer once the top clay token completes the count.
  fx.sound('sparkle', {
    at: Math.min(DURATION - 0.35, firstLand + (count - 1) * gap + 0.14),
    pitch: 0.95,
    volume: 0.24 * Math.min(1.2, glowAmt),
  });
}

export default defineEffect({
  id: 'earth.clay-accounting-tokens',
  title: 'Clay Accounting Tokens',
  category: 'earth',
  kind: 'debris',
  objects: ['counter', 'tokens'],
  source: 'clay-accounting-tokens/counting-disc-stack-climb',
  use: 'A merchant stacks hand-molded clay counting discs one atop another on a dusty counter, each token clicking into place with incised tally marks and a faint puff of rim dust.',
  find: {
    en: ['clay tokens', 'counting discs', 'coin stack', 'terracotta counter', 'merchant tally', 'pottery discs', 'ancient trade'],
    zh: ['陶土筹码', '计数圆片', '堆叠陶片', '商贩计数', '陶土灰尘'],
  },
  events: ['pickup.item', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  center: [0, 0.55],
  extent: 2.15,
  // At stackHeight 8, discThickness 0.36, discRadius 0.92: top falling disc reaches y ~3.32 (2.77 from center.y=0.55),
  // counter plinth reaches y ~-1.85 (2.40 from center.y=0.55), buoyant motes & dust stay within ~3.5.
  extentMax: 3.65,
  elemental: false,
  params: {
    stackHeight: {
      default: 6,
      min: 2,
      max: 8,
      about: 'Number of clay accounting discs stacked onto the counter; rounded to a whole number.',
    },
    dropGap: {
      default: 0.22,
      min: 0.14,
      max: 0.26,
      about: 'Seconds between each clay disc landing on the growing stack.',
    },
    dustCount: {
      default: 20,
      min: 0,
      max: 36,
      about: 'Total fine clay dust puffs lifting from the disc rims as they settle; 0 for none.',
    },
    discRadius: { default: 0.62, min: 0.38, max: 0.92, about: 'Radius of each hand-molded clay counting disc in units.' },
    discThickness: { default: 0.24, min: 0.16, max: 0.36, about: 'Vertical thickness of each stacked clay disc in units.' },
    stackWobble: {
      default: 0.14,
      min: 0,
      max: 0.32,
      about: 'Natural sideways hand-stacked offset between discs: 0 is a neat straight column, 0.32 is loosely piled.',
    },
    stampGlow: { default: 0.9, min: 0.25, max: 1.6, about: 'Highlight contrast on the incised tally marks, rims and click rings.' },
    motes: { default: 12, min: 0, max: 28, about: 'Dusty counter-lamp motes drifting upward beside the stack; 0 for none.' },
  },
  variants: {
    terracottaTally: {
      about: 'Warm sun-baked Mesopotamian terracotta tokens with incised ochre tally marks and dusty rim puffs.',
      colors: ['#d96b38', '#6b2f18', '#f5c782'],
      params: { stackHeight: 6, discThickness: 0.26, dustCount: 24, stampGlow: 1.2 },
    },
    limestoneTall: {
      about: 'Towering eight-token column of pale chalky limestone discs stacked hastily with loose wobble and heavy dust.',
      colors: ['#d8cfc0', '#6e6558', '#fff5de'],
      params: { stackHeight: 8, dropGap: 0.15, stackWobble: 0.30, dustCount: 34, discThickness: 0.28 },
      speed: 1.15,
    },
    obsidianLedger: {
      about: 'Wide dark volcanic-clay sealing discs with bright gilded tally notches stacked cleanly without motes.',
      colors: ['#565264', '#221e2b', '#ffd466'],
      params: { discRadius: 0.84, stackWobble: 0, stackHeight: 4, stampGlow: 1.55, motes: 0 },
    },
    wetMudPair: {
      about: 'Three thick freshly molded river-clay discs set down slowly with no dust puffs or ceramic click rings.',
      colors: ['#8c6e54', '#423022', '#c9b398'],
      params: { stackHeight: 3, discThickness: 0.34, dropGap: 0.26, dustCount: 0, motes: 4 },
      parts: { clickRings: { off: true } },
      speed: 0.8,
    },
    coinDropFlash: {
      about: 'Two thin gold coins drop one at a time, each flashing a bright rim as it lands.',
      colors: ['#efa51c', '#803604', '#fff3a0'],
      glow: 0.45,
      params: {
        stackHeight: 2, dropGap: 0.26, discRadius: 0.86, discThickness: 0.16,
        stackWobble: 0, dustCount: 0, motes: 0, stampGlow: 1.5,
      },
      parts: { counter: { off: true }, clickRings: { size: 0.77 } },
      speed: 0.85,
    },
    coinStackFlash: {
      about: 'Bright rings flash up a stack of eight gold coins as each coin lands.',
      colors: ['#ee9c12', '#702a04', '#fffbd4'],
      speed: 1.55,
      glow: 0.37,
      params: {
        stackHeight: 8, dropGap: 0.2, discRadius: 0.74, discThickness: 0.2,
        stackWobble: 0, dustCount: 0, motes: 10, stampGlow: 1.6,
      },
      parts: { counter: { off: true }, clickRings: { size: 0.9 } },
    },
    jadeMerchant: {
      about: 'Compact carved jade-green market counters clicking briskly into a neat five-disc stack under warm lamplight.',
      colors: ['#4da885', '#1d4d3e', '#d6ffea'],
      params: { discRadius: 0.44, stackHeight: 5, dropGap: 0.14, stackWobble: 0.05, dustCount: 12, stampGlow: 1.35 },
      speed: 1.2,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
