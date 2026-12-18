import { bump, clamp01, defineEffect, fall, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { cartIceBlock, sawdustBlanketFlap } from '../../shapes/ice-ice-block-cart-melt.ts';

type Params =
  | 'coverLift'
  | 'dustDrift'
  | 'blockGloss'
  | 'gustRate'
  | 'cartScale'
  | 'weaveGrain'
  | 'breezeWidth'
  | 'chillMist';

/** Seamless 2 s reactive period (exact integer frame count in 15 fps toon and 12 fps pixel). */
const PERIOD = 2;

/** Shared builder for normal and reduced-motion (`calm = true`) versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const scale = fx.p.cartScale * k;
  const liftParam = fx.p.coverLift;
  const gloss = fx.p.blockGloss;
  const gusts = Math.round(fx.p.gustRate);
  const weave = fx.p.weaveGrain;
  const breezeW = fx.p.breezeWidth;
  const seedPhase = fx.rand.next();

  // Shared quad half-dimensions centred at [0, 0] so wooden cart, wet ice block & sawdust blanket stay 100% locked together!
  const quadW = Math.max(1.25, 1.62 * scale);
  const quadH = Math.max(1.05, 1.32 * scale);

  /** Smooth passing-breeze corner lift 0..1 (reads live reactive input 'breeze' with default 1). */
  const liftAt = (u: number): number => {
    const live = clamp01(fx.input('breeze', 1) * 0.5) * 2; // default 1 -> 1.0; live 0..2 scales lift smoothly
    if (calm) return clamp01(0.55 * liftParam * live);
    const ph = (u * gusts + seedPhase * 0.25) * TAU;
    // Asymmetric breeze gust: lifts briskly, hovers catching lantern light, then falls softly back onto the ice!
    const wave = (0.5 - 0.5 * Math.cos(ph)) ** 1.45;
    return clamp01((0.12 + 0.72 * wave) * liftParam * live);
  };

  // Sequenced release closing: overlays (breezeRibbons, sawdustCover) close cleanly first/with cart,
  // with both shader p.close and quad size reaching 0 ahead of release end -> zero pop, zero flat-theme ghost!
  const cartClose = flat
    ? { size: keys([0, 1], [0.58, 1], [0.72, 0]), p: { close: keys([0, 1], [0.58, 0]) } }
    : { size: keys([0, 1], [0.64, 0.2], [0.76, 0]), alpha: keys([0, 1], [0.56, 0]), p: { close: keys([0, 1], [0.64, 0]) } };
  const coverClose = flat
    ? { size: keys([0, 1], [0.46, 1], [0.6, 0]), p: { close: keys([0, 1], [0.46, 0]) } }
    : { size: keys([0, 1], [0.54, 0.2], [0.66, 0]), alpha: keys([0, 1], [0.5, 0]), p: { close: keys([0, 1], [0.54, 0]) } };
  const ribbonClose = {
    size: keys([0, 1], [0.44, 0]),
    alpha: keys([0, 1], [0.48, 0]),
  };
  const spriteClose = flat
    ? { size: keys([0, 1], [0.34, 0]) }
    : { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.46, 0]) };

  // ---- 1. Slatted wooden cart bed & glossy wet crystal ice block underneath ----
  fx.shape(cartIceBlock, {
    name: 'cartIceBlock',
    pos: [0, 0],
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.42,
    close: cartClose,
    p: {
      gloss,
      exposed: liftAt,
      close: 1,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Burlap & sawdust blanket with curling upper-right corner flap ----
  fx.shape(sawdustBlanketFlap, {
    name: 'sawdustCover',
    pos: [0, 0],
    size: [quadW, quadH],
    color: 'accent',
    color2: 'secondary',
    color3: hot('sawdustCover'),
    glow: 0.28,
    close: coverClose,
    p: {
      lift: liftAt,
      weave,
      close: 1,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Expressive passing-breeze streamlines curling past the lifted blanket corner ----
  const ribW = Math.max(0.052, 0.078 * scale * breezeW);
  for (let i = 0; i < 2; i += 1) {
    const yOff = (0.2 + i * 0.24) * quadH;
    const xStart = (-0.2 + i * 0.12) * quadW;
    const xEnd = (0.88 + i * 0.08) * quadW;
    fx.ribbon({
      name: 'breezeRibbons',
      path: (s, u) => {
        const g = liftAt(u);
        const x = lerp(xStart, xEnd, s);
        const curlY = Math.sin(s * Math.PI * 1.6 - u * gusts * TAU * (calm ? 0 : 1)) * 0.14 * quadH * g;
        const liftY = s * 0.16 * quadH * g;
        return [x, yOff + curlY + liftY];
      },
      head: (u) => {
        if (calm) return 0.92;
        const c = (u * gusts + seedPhase * 0.25) % 1;
        return clamp01(0.15 + c * 1.45);
      },
      tail: (u) => {
        if (calm) return 0.08;
        const c = (u * gusts + seedPhase * 0.25) % 1;
        return clamp01((c - 0.35) * 1.45);
      },
      width: (u) => ribW * (0.35 + 0.85 * liftAt(u)),
      taper: (s) => Math.sin(s * Math.PI),
      color: own('breezeRibbons') ? ['primary', 'secondary'] : flat ? 'primary' : ['primary', hot('breezeRibbons'), 'accent'],
      alpha: flat ? 1 : 0.82,
      glow: 0.78,
      segments: 16,
      close: ribbonClose,
    });
  }

  // ---- 4. Pale sawdust grains sliding off the lifted blanket corner into the wooden cart bed ----
  // Max life 1.0 s divides the 2 s period exactly so the stream closes seamlessly.
  if (fx.p.dustDrift >= 0.5) {
    fx.sprites({
      name: 'sawdustGrains',
      sprite: 'shard',
      rate: fx.p.dustDrift * fx.intensity,
      life: [0.5, 1.0],
      from: { shape: 'line', from: [0.05 * quadW, 0.34 * quadH], to: [0.56 * quadW, -0.02 * quadH] },
      dir: -0.65,
      spread: 1.5,
      speed: calm ? [0.22, 0.5] : [0.55, 1.35],
      drag: 2.8,
      gravity: 3.4,
      size: pixel ? [0.052, 0.08] : [0.048, 0.082],
      aspect: pixel ? [1, 1.3] : [1.3, 2.0],
      rot: pixel ? 0 : [0, TAU],
      spin: calm || pixel ? 0 : [-4, 4],
      sizeOver: fall(0.38),
      ...(flat ? {} : { alphaOver: fall(0.45) }),
      color: own('sawdustGrains') ? ['primary', 'secondary'] : [hot('sawdustGrains'), 'accent', 'secondary'],
      glow: 0.45,
      close: spriteClose,
    });
  }

  // ---- 5. Cool lantern-lit condensation glints & icy mist rising from the exposed wet ice face ----
  // Max life 1.0 s divides the 2 s period exactly so the stream closes seamlessly.
  if (fx.p.chillMist >= 0.5) {
    fx.sprites({
      name: 'chillMist',
      sprite: 'flare',
      rate: fx.p.chillMist * fx.intensity,
      life: [0.5, 1.0],
      from: { shape: 'box', w: 0.55 * quadW, h: 0.42 * quadH, at: [0.26 * quadW, 0.16 * quadH] },
      speed: calm ? [0.08, 0.2] : [0.16, 0.48],
      drag: 2.2,
      gravity: -1.15,
      size: [0.075, 0.135],
      sizeOver: bump(0.38),
      ...(flat ? {} : { alphaOver: bump(0.4) }),
      spin: calm || pixel ? 0 : [-2.0, 2.0],
      color: own('chillMist') ? ['primary', 'secondary'] : [hot('chillMist'), 'primary'],
      glow: 0.9,
      close: spriteClose,
    });
  }

  // ---- 6. Warm lantern light gleaming off the exposed wet ice face ----
  fx.light({
    name: 'light',
    pos: [0.25 * quadW, 0.18 * quadH],
    color: 'primary',
    intensity: (u) => 0.42 + 0.65 * liftAt(u) * Math.min(gloss, 1.4),
    radius: Math.max(2.4, quadW * 1.65),
    close: { alpha: keys([0, 1], [0.58, 0]) },
  });

  // ---- Subtle breeze rustle & ice-glint sounds ----
  fx.sound('whoosh', { loop: true, pitch: 0.82 + 0.1 * gusts, volume: 0.42 });
  for (let i = 0; i < gusts; i += 1) {
    const t = ((i + 0.45) / gusts) * PERIOD;
    fx.sound('sparkle', { at: t, pitch: 1.18 + 0.06 * i, volume: 0.36 });
  }
}

export default defineEffect({
  id: 'ice.ice-block-cart-melt',
  title: 'Ice Block Cart Melt',
  category: 'ice',
  kind: 'peel',
  objects: ['cartIceBlock', 'sawdustCover'],
  use: 'A passing breeze lifts a corner of the sawdust burlap blanket on an ice seller cart, spilling pale sawdust grains and revealing a wet glossy ice face catching lantern light.',
  find: {
    en: ['ice cart', 'ice block', 'sawdust blanket', 'burlap cover', 'lifted corner', 'wet ice gloss', 'market cart', 'melting ice'],
    zh: ['冰块推车', '木屑毯掀角', '冰面反光', '集市冰车', '融冰微光'],
  },
  events: ['weather.fog', 'ambient.dust', 'debuff.freeze'],
  timing: 'reactive',
  duration: PERIOD,
  release: 0.5,
  attack: 0.2,
  extent: 2.1,
  extentMax: 3.1,
  elemental: true,
  source: 'ice-block-cart-melt/sawdust-blanket-lifted-corner',
  params: {
    coverLift: {
      default: 1.0,
      min: 0.35,
      max: 1.7,
      about: 'How far the passing breeze peels back the corner of the sawdust blanket; live input "breeze" scales it too.',
    },
    dustDrift: {
      default: 22,
      min: 0,
      max: 42,
      about: 'Pale sawdust grains sliding off the lifted blanket corner into the cart bed per second; 0 for none.',
    },
    blockGloss: {
      default: 1.0,
      min: 0.3,
      max: 1.85,
      about: 'Brightness and sweep width of the wet lantern-light sheen gleaming across the exposed ice face.',
    },
    gustRate: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Number of passing breeze gusts lifting and dropping the corner per 2 s period; rounded to a whole number.',
    },
    cartScale: {
      default: 1.0,
      min: 0.65,
      max: 1.4,
      about: 'Overall size of the wooden ice cart bed, wet ice block and draped sawdust blanket, in units.',
    },
    weaveGrain: {
      default: 1.0,
      min: 0.35,
      max: 1.8,
      about: 'Prominence of the coarse burlap cross-hatch weave and speckled sawdust texture across the cover.',
    },
    breezeWidth: {
      default: 1.0,
      min: 0.4,
      max: 1.8,
      about: 'Thickness of the passing breeze air-stream ribbons curling over the lifted blanket corner.',
    },
    chillMist: {
      default: 12,
      min: 0,
      max: 24,
      about: 'Cool lantern-lit ice glints and chill motes rising from the exposed wet ice face per second; 0 for none.',
    },
  },
  variants: {
    lanternMarket: {
      about: 'Warm evening street-market cart: clear pale-blue ice catching amber lantern gloss under a tan sawdust burlap flap.',
      colors: ['#79d8ff', '#5c3c24', '#e0b068', '#fff5d6'],
      params: { coverLift: 1.15, blockGloss: 1.5, dustDrift: 26, chillMist: 16 },
    },
    morningFrost: {
      about: 'Crisp pale-cyan dawn haul with deep frozen slate planks, high ice gloss, brisk double gusts and extra chill glints.',
      colors: ['#9bf2ff', '#1c3b66', '#d9e8ff'],
      params: { gustRate: 2, blockGloss: 1.75, chillMist: 22, dustDrift: 14 },
    },
    dawnGlare: {
      about: 'Morning glare softens to a pale gold sheen across a bare blue block of ice.',
      colors: ['#93d7ef', '#365875', '#ffebbf', '#fff6dc'],
      speed: 0.55,
      glow: 1.05,
      params: { cartScale: 1.25, coverLift: 1.35, blockGloss: 1.48, dustDrift: 0, chillMist: 5 },
      parts: {
        sawdustCover: { off: true },
        breezeRibbons: { off: true },
        light: { colors: ['#ffdaa1'] },
        chillMist: { colors: ['#fff2c9', '#ffdfae'] },
      },
    },
    heavyGust: {
      about: 'Strong market wind peeling back a wide corner of a large cart block with bold breeze ribbons and heavy sawdust drift.',
      speed: 1.25,
      params: { cartScale: 1.3, coverLift: 1.65, dustDrift: 40, breezeWidth: 1.65, gustRate: 2 },
    },
    burlapDusk: {
      about: 'Muted warm-ochre and copper twilight cart with coarse textured weave, gentle single lift and soft mist.',
      colors: ['#ffbe73', '#522918', '#c9783e'],
      speed: 0.8,
      params: { weaveGrain: 1.7, coverLift: 0.75, blockGloss: 0.75, dustDrift: 12 },
    },
    stillCart: {
      about: 'Compact calm cart at rest with minimal corner flutter, slender ribbons, no falling sawdust and no rising mist.',
      params: { cartScale: 0.75, coverLift: 0.4, breezeWidth: 0.5, dustDrift: 0, chillMist: 0 },
      volume: 0.45,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
