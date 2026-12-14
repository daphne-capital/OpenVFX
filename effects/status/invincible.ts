import { bump, defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { invincibleOutline, invincibleShimmer } from '../../shapes/invincible.ts';

type Param = 'starRate' | 'cycleSpeed' | 'size' | 'outlineWidth' | 'shimmer' | 'starSize' | 'drift';

const LEFT = Math.PI;
// 2 s period: 3 full cycles = 0.667 s per cycle, and a whole number of drawings in toon (15 fps) & pixel (12 fps).
const PERIOD = 2;
const RELEASE = 0.55;
const OPEN = 0.2;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// Clean solid close curves: outline thins out while cycling slows, leaving zero flat-theme ghost.
const closeSize = keys([0, 1], [0.82, 1.04], [0.9, 0]);
const closeThin = keys([0, 1], [0.16, 1.06], [0.76, 0]);
const closeParticles = { size: keys([0, 1], [0.35, 0]) };

/**
 * Shared builder for normal and reduced-motion invincibility.
 * `calm` slows the colour cycle gently, holds the outline ripple and shimmer steady and softens star drift
 * while keeping the unmistakable cycling outline, shedding stars, closing pop and sounds.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const S = fx.p.size;
  const k = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0.3;
  const chunk = fx.look.chunk;

  // Whole number of full 4-role cycles per 2 s period so u = 0 and u = 1 match identically (0% loop seam).
  const cycles = calm ? 1 : Math.max(1, Math.round(fx.p.cycleSpeed));
  const phase = fx.rand.next();
  const outW = fx.p.outlineWidth;
  const drift = fx.p.drift;
  // Soft themes feather star points, so enlarge stars slightly there to match the crisp visual weight of toon/pixel.
  const starS = fx.p.starSize * (soft ? 1.38 : 1.0);

  // Scale quad margin with outlineWidth so a wide glowing outline never clips at its quad border.
  const room = 1.0 + 0.16 * Math.max(0, outW - 1);
  const quadW = 1.48 * S * room;
  const quadH = 1.66 * S * room;
  const capRad = 0.35 / room;
  const capHalfH = 0.25 / room;
  const rimWidth = (0.088 * outW * Math.sqrt(chunk)) / room;

  // Use 'core' for shimmer highlights when lighter than 'gold'; on light neon backdrops 'core' turns deep ink,
  // so keep 'gold' as the bright highlight there.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';
  const starGrad: readonly Role[] = [hot, 'gold', 'accent', 'primary', 'good'];

  // On stop(), smoothly decelerate the colour cycle without a jump: at e = 0 value is 1 (exact match to loop's
  // `slow: 1`, since fract(x + 1) == fract(x)) with zero slope, then bends backward to cancel ~70% of loop speed.
  const slowDown = (e: number): number => 1 - cycles * (RELEASE / PERIOD) * (0.72 * e * e);

  const outlineBase = {
    rad: capRad,
    halfH: capHalfH,
    width: rimWidth,
    cycles,
    slow: 1,
    phase,
    ripple: calm ? 0 : 1,
    bloom: soft ? 1 : 0,
  };

  // ---- 1. Opening snap-on (flat themes grow in solid over OPEN so they are never half-transparent during attack) ----
  if (flat) {
    const introPhase = (u: number): number => phase + cycles * (u - 1) * (OPEN / PERIOD);
    const introSizeW = (u: number): number => quadW * (0.25 + 0.75 * ease.outBack(u));
    const introSizeH = (u: number): number => quadH * (0.25 + 0.75 * ease.outBack(u));
    fx.shape(invincibleOutline, {
      name: 'outline',
      loop: false,
      dur: OPEN,
      size: [introSizeW, introSizeH],
      color: 'gold',
      color2: 'accent',
      color3: 'primary',
      glow: 0.35,
      p: { ...outlineBase, cycles: 0, slow: 0, phase: introPhase, half: 0 },
      close: { size: closeSize, p: { width: closeThin } },
    });
    fx.shape(invincibleOutline, {
      name: 'outline',
      loop: false,
      dur: OPEN,
      size: [introSizeW, introSizeH],
      color: 'primary',
      color2: 'good',
      color3: 'gold',
      glow: 0.35,
      p: { ...outlineBase, cycles: 0, slow: 0, phase: introPhase, half: 1 },
      close: { size: closeSize, p: { width: closeThin } },
    });
  }

  // Opening star-grab sparkle pop around the body.
  fx.sprites({
    name: 'burst',
    loop: false,
    sprite: 'star',
    count: Math.max(5, (calm ? 6 : 10) * k),
    emit: 0.04,
    life: [0.24, 0.42],
    from: { shape: 'box', w: 0.9 * S, h: 1.45 * S },
    speed: calm ? [0.8 * S, 1.6 * S] : [1.5 * S, 3.0 * S],
    drag: 3.4,
    gravity: -0.6 * S,
    size: [0.14 * starS * Math.sqrt(S), 0.24 * starS * Math.sqrt(S)],
    sizeOver: bump(0.28),
    rot: [0, 6.28],
    spin: calm ? 0 : [-4.5, 4.5],
    alphaOver: fade(0.06, 0.38),
    color: starGrad,
    glow: 0.95,
  });

  // ---- 2. Standing colour-cycling body outline: gold -> accent -> primary -> good -> gold every 0.66 s ----
  const standAt = flat ? OPEN : 0;
  const outlineClose = {
    size: closeSize,
    p: { width: closeThin, slow: slowDown },
    ...(soft ? { alpha: keys([0, 1], [0.25, 0.85], [0.82, 0]) } : {}),
  };
  fx.shape(invincibleOutline, {
    name: 'outline',
    at: standAt,
    size: [quadW, quadH],
    color: 'gold',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.85 : 0.3,
    p: { ...outlineBase, half: 0 },
    close: outlineClose,
  });
  fx.shape(invincibleOutline, {
    name: 'outline',
    at: standAt,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'good',
    color3: 'gold',
    glow: soft ? 0.85 : 0.3,
    p: { ...outlineBase, half: 1 },
    close: outlineClose,
  });

  // ---- 3. Travelling shimmer running along the outline (never brightens the whole screen) ----
  if (fx.p.shimmer > 0.02) {
    fx.shape(invincibleShimmer, {
      name: 'shimmer',
      at: standAt,
      size: [quadW, quadH],
      color: hot,
      color2: 'gold',
      glow: soft ? 0.95 : 0.35,
      p: {
        rad: capRad,
        halfH: capHalfH,
        width: rimWidth * 0.98,
        cycles: calm ? 0 : cycles,
        slow: 1,
        phase,
        ripple: calm ? 0 : 1,
        strength: fx.p.shimmer * (calm ? 0.65 : 1),
        bloom: soft ? 1 : 0,
      },
      close: {
        size: closeSize,
        p: { strength: keys([0, 1], [0.58, 0]), slow: slowDown },
      },
    });
  }

  // ---- 4. Small stars shedding from the body, drifting back and fading ----
  // Longest life 1.0 s divides the 2 s period evenly so the loop closes seamlessly with 0% seam.
  if (fx.p.starRate > 0) {
    fx.sprites({
      name: 'stars',
      sprite: 'star',
      rate: fx.p.starRate * k,
      life: [0.55, 1.0],
      from: { shape: 'box', w: 0.9 * S, h: 1.5 * S, at: [-0.22 * S, 0] },
      dir: LEFT,
      spread: 1.3,
      speed: [1.55 * drift * S, 2.85 * drift * S],
      drag: 1.2,
      // Gentle buoyancy responds honestly to the game's gravity and wind options.
      gravity: -0.55 * S,
      size: [0.14 * starS * Math.sqrt(S), 0.25 * starS * Math.sqrt(S)],
      sizeOver: keys([0, 0.22], [0.16, 1], [0.72, 0.84], [1, 0]),
      rot: [0, 6.28],
      spin: calm ? [-1, 1] : [-5, 5],
      wobble: { amp: 0.08 * S, freq: 2.0 },
      alphaOver: fade(0.08, 0.34),
      color: starGrad,
      glow: 0.95,
      close: closeParticles,
    });

    // Crisp glints twinkling right around the body and drifting softly back.
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      rate: Math.max(3, fx.p.starRate * 0.42) * k,
      life: [0.45, 1.0],
      from: { shape: 'box', w: 1.05 * S, h: 1.62 * S },
      dir: LEFT,
      spread: 1.9,
      speed: [0.55 * drift * S, 1.25 * drift * S],
      drag: 1.8,
      gravity: -0.35 * S,
      size: [0.115 * starS * Math.sqrt(S), 0.2 * starS * Math.sqrt(S)],
      sizeOver: bump(0.35),
      rot: 0,
      alphaOver: fade(0.1, 0.32),
      color: [hot, 'gold', 'accent', 'primary'],
      glow: 1,
      close: closeParticles,
    });
  }

  // ---- 5. On stop: the last stars pop cleanly outward as the cycling outline slows and fades ----
  const popCount = Math.max(8, Math.round((fx.p.starRate * 0.72 + 5) * k));
  fx.sprites({
    name: 'burst',
    when: 'stop',
    at: 0.02,
    sprite: 'star',
    count: popCount,
    emit: 0.1,
    life: [0.22, 0.36],
    from: { shape: 'box', w: 0.95 * S, h: 1.54 * S },
    speed: calm ? [1.2 * S, 2.2 * S] : [1.9 * S, 3.6 * S],
    drag: 3.1,
    gravity: 2.4 * S,
    size: [0.15 * starS * Math.sqrt(S), 0.26 * starS * Math.sqrt(S)],
    sizeOver: keys([0, 0.35], [0.22, 1.15], [0.72, 0.65], [1, 0]),
    rot: [0, 6.28],
    spin: calm ? 0 : [-6.5, 6.5],
    alphaOver: fade(0.06, 0.32),
    color: starGrad,
    glow: 0.95,
  });

  // ---- 6. Local light, subtle feel & timed audio ----
  fx.light({
    name: 'light',
    color: 'gold',
    intensity: (u) => 0.75 + 0.18 * Math.sin(u * cycles * Math.PI * 2),
    radius: 2.4 * S + 0.8,
    close: { alpha: fall(0, ease.out) },
  });

  if (!calm) {
    fx.feel({ zoom: 0.02 });
  }

  fx.sound('sparkle', { pitch: 1.25, volume: 0.72 });
  fx.sound('shield', { loop: true, pitch: 1.35, volume: 0.34 });
  fx.sound('pop', { when: 'stop', pitch: 1.18, volume: 0.58 });
}

export default defineEffect({
  id: 'status.invincible',
  title: 'Invincible',
  category: 'status',
  use: 'A character cannot be hurt for a while, as after taking a hit or grabbing a star; play centred on the character and stop it when the invincibility ends.',
  find: {
    en: ['invincible', 'invulnerable', 'star power', 'immune', 'mercy frames', 'i-frames', 'rainbow outline', 'untouchable'],
    zh: ['无敌', '无敌状态', '星星无敌', '免疫伤害', '彩色描边', '闪避无敌'],
  },
  events: ['invincible'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.18,
  extent: 2.05,
  center: [-0.4, 0],
  // At size 2.0, outlineWidth 2.2, drift 2.2 and starSize 2.0.
  extentMax: 4.6,
  params: {
    starRate: { default: 14, min: 0, max: 36, about: 'Small stars and glints shedding from the body per second while invincible; 0 for none.' },
    cycleSpeed: {
      default: 3, min: 1, max: 6,
      about: 'Full colour cycles every 2 s (3 is one cycle every 0.66 s); rounded to a whole number so the loop never jumps.',
    },
    size: { default: 1.0, min: 0.5, max: 2.0, about: 'Size of the body-hugging outline and shedding stars; 1 fits a character one unit wide.' },
    outlineWidth: { default: 1.0, min: 0.45, max: 2.2, about: 'Thickness of the bright colour-cycling outline hugging the body.' },
    shimmer: { default: 1.0, min: 0.0, max: 2.0, about: 'Brightness of the shimmer crest travelling along the outline; 0 holds it even.' },
    starSize: { default: 1.0, min: 0.5, max: 2.0, about: 'Size of the small stars shedding from the body and popping at the end.' },
    drift: { default: 1.0, min: 0.3, max: 2.2, about: 'How fast and far the shed stars drift back away from the body.' },
  },
  variants: {
    starman: {
      about: 'Classic frantic star power: rapid colour cycling, a dense wake of bold stars and a vivid travelling shimmer.',
      params: { cycleSpeed: 6, starRate: 30, starSize: 1.45, shimmer: 1.8, drift: 1.6 },
    },
    postHit: {
      about: 'Brief mercy invulnerability after taking a hit: a slim silver-white outline with gentle cycling and sparse tiny sparks.',
      colors: ['#e8f4ff', '#8ebeff', '#ffffff'],
      params: { cycleSpeed: 2, outlineWidth: 0.65, starRate: 4, starSize: 0.65, shimmer: 0.45 },
      parts: { glints: { off: true } },
    },
    divine: {
      about: 'Golden angelic immunity: a warm gold-and-ivory halo hugging the body slowly with big floating stars.',
      colors: ['#ffd54a', '#ff9d2e', '#fff9db'],
      params: { cycleSpeed: 1, size: 1.2, outlineWidth: 1.45, starRate: 18, starSize: 1.55, drift: 0.7 },
    },
    prismatic: {
      about: 'An oversized crystal-bright aura with a broad pulsing outline, fast trailing drift and lively sparkle glints.',
      params: { size: 1.4, outlineWidth: 1.8, cycleSpeed: 4, starRate: 24, drift: 1.9, shimmer: 1.6 },
    },
    ghost: {
      about: 'A quiet phased-out cyan shimmer for dodging or phasing through foes, with no shedding stars.',
      colors: ['#5ef2ff', '#3b7cff', '#d9fcff'],
      params: { cycleSpeed: 2, starRate: 0, outlineWidth: 0.85, shimmer: 1.35 },
      parts: { stars: { off: true }, glints: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
