import { bump, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { shieldBadge } from '../../shapes/shield-badge.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'height' | 'rim' | 'emblem' | 'shine' | 'ringReach' | 'glints' | 'bob';

// Two seconds: exact whole frames in both stepped themes (30 at 15 fps, 24 at 12 fps), matching the brief's 2 s shine cycle.
const PERIOD = 2;
// Seconds the badge takes to pop open; standing layers start here, past `attack` (0.2 s), so there is no hand-off seam.
const OPEN = 0.24;
// Seconds the crack-and-fall ending takes after stop().
const RELEASE = 0.65;
// Margin around the expanding pulse ring so soft glow never clips against its quad border.
const ROOM = 1.24;
// Scale of the shield SDF inside the shieldBadge quad.
const BADGE_SCALE = 0.82;

/** Sample a point resting on the heraldic shield's outer rim contour (normalised to badge scale). */
function shieldRimPoint(t: number): readonly [number, number] {
  const s = ((t % 1) + 1) % 1;
  // Distribute glints around the crown, upper corners, vertical shoulders, sweeping lower cheeks and bottom tip.
  if (s < 0.24) {
    const k = (s / 0.24) * 2 - 1;
    return [k * 0.54, 0.63 - 0.17 * k * k];
  }
  const side = s < 0.62 ? 1 : -1;
  const f = s < 0.62 ? (s - 0.24) / 0.38 : (s - 0.62) / 0.38;
  if (f < 0.34) {
    const k = f / 0.34;
    return [side * 0.56, 0.56 - k * 0.34];
  }
  const k = (f - 0.34) / 0.66;
  const ang = -k * 1.12;
  return [side * (Math.cos(ang) * 1.03 - 0.46), 0.22 + Math.sin(ang) * 1.03];
}

/** Shared builder for full and reduced motion (`calm`: holds completely still, softer glints, no shake). */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size;
  const H = fx.p.height;
  const rim = 0.11 * fx.p.rim;
  const emblem = Math.round(fx.p.emblem);
  const shineAmp = fx.p.shine;
  const ringReach = fx.p.ringReach;
  const glintRate = fx.p.glints;
  const bobAmp = calm ? 0 : 0.045 * fx.p.bob;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;

  const badgeQuad = S / BADGE_SCALE;
  const badgePos = (u: number): Vec2 => [0, H + bobAmp * Math.sin(u * TAU)];
  // Diagonal shine sweeps cleanly across the shield face once every 2 s (u in 0.16..0.46), off-face at period boundaries.
  const shinePos = (u: number): number => {
    if (u < 0.14) return -1.6;
    if (u > 0.48) return 1.6;
    return -1.5 + 3.0 * ease.inOut((u - 0.14) / 0.34);
  };
  const crackSeed = fx.rand.next();
  const baseBadge = {
    scale: BADGE_SCALE,
    rim,
    emblem,
    shineAmp,
    side: 0,
    crack: 0,
    flash: 0,
    bloom: soft ? 1 : 0,
    flat: flat ? 1 : 0,
    crackSeed,
  };

  // On stop the standing whole badge yields immediately to the cracking halves at the exact same spot.
  const swapOut = {
    size: keys([0, 1], [0.02, 0]),
    alpha: keys([0, 1], [0.02, 0]),
  };

  // ====================================================================
  // SOFT AMBIENT HALO BEHIND THE BADGE (soft themes only)
  // ====================================================================
  if (soft) {
    fx.shape(glow, {
      name: 'glow', loop: false, dur: OPEN, pos: [0, H], size: (u) => S * (0.4 + 1.15 * ease.outCubic(u)),
      color: 'secondary', color2: 'primary', glow: 1, alpha: (u) => 0.42 * ease.out(u), p: { power: 1.7 },
      close: { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.35, 0]) },
    });
    fx.shape(glow, {
      name: 'glow', at: OPEN, pos: badgePos,
      size: (u) => S * (1.52 + 0.16 * (u > 0.14 && u < 0.56 ? Math.sin(((u - 0.14) / 0.42) * Math.PI) : 0)),
      color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => 0.38 + 0.14 * (u > 0.14 && u < 0.56 ? Math.sin(((u - 0.14) / 0.42) * Math.PI) : 0),
      p: { power: 1.7 },
      close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 0]) },
    });
  }

  // ====================================================================
  // THIN PULSE RING PUSHED OUT FROM THE RIM EVERY 2 S
  // ====================================================================
  const ringQuad = S * ringReach * ROOM;
  const ringStart = 0.22;
  const ringEnd = 0.72;
  const ringLocal = (u: number): number => Math.max(0, Math.min(1, (u - ringStart) / (ringEnd - ringStart)));
  const ringClose = {
    size: keys([0, 1], [0.22, 0]),
    alpha: flat ? 1 : keys([0, 1], [0.22, 0]),
  };
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', at: OPEN, pos: badgePos,
      size: (u) => (u > ringStart && u < ringEnd ? ringQuad : 0),
      color: 'primary', color2: 'core', glow: 0,
      p: {
        radius: (u) => (0.45 / ringReach + (0.94 - 0.45 / ringReach) * ease.outCubic(ringLocal(u))) / ROOM,
        // Wide enough for pixel art (> 1.5 art pixels), thinning smoothly to 0 before ringEnd.
        width: (u) => {
          const kR = ringLocal(u);
          if (u <= ringStart || u >= ringEnd || kR > 0.85) return 0;
          return (pixel ? 0.16 : 0.1) * (1 - kR / 0.85) / ROOM;
        },
      },
      close: ringClose,
    });
  } else {
    fx.shape(ring, {
      name: 'ring', at: OPEN, pos: badgePos, size: ringQuad, color: 'core', color2: 'primary', glow: 0.9,
      alpha: (u) => {
        if (u <= ringStart || u >= ringEnd) return 0;
        const kR = ringLocal(u);
        return (kR < 0.14 ? kR / 0.14 : 1 - ease.out((kR - 0.14) / 0.86)) * 0.88;
      },
      p: {
        radius: (u) => (0.45 / ringReach + (0.94 - 0.45 / ringReach) * ease.outCubic(ringLocal(u))) / ROOM,
        width: (u) => (0.052 - 0.034 * ease.out(ringLocal(u))) / ROOM,
        bloom: 0.85,
      },
      close: ringClose,
    });
  }

  // ====================================================================
  // FLOATING SHIELD BADGE (opening pop + standing 2 s diagonal shine loop)
  // ====================================================================
  fx.shape(shieldBadge, {
    name: 'badge', loop: false, dur: OPEN, pos: [0, H],
    size: (u) => badgeQuad * (0.2 + 0.8 * ease.outBack(u)),
    color: 'primary', color2: 'secondary', color3: 'core', glow: soft ? 0.55 : 0,
    p: { ...baseBadge, shinePos: -1.6 },
    close: swapOut,
  });
  fx.shape(shieldBadge, {
    name: 'badge', at: OPEN, pos: badgePos, size: badgeQuad,
    color: 'primary', color2: 'secondary', color3: 'core', glow: soft ? 0.55 : 0,
    p: { ...baseBadge, shinePos },
    close: swapOut,
  });

  // ====================================================================
  // EDGE GLINTS RESTING ALONG THE SHIELD'S BRIGHT RIM
  // ====================================================================
  if (glintRate > 0) {
    // Max life 1.0 divides PERIOD = 2.0 exactly so the stream closes seamlessly with 0% boundary jump.
    fx.sprites({
      name: 'glints', at: OPEN * 0.5, sprite: 'flare', rate: glintRate * 1.15 * fx.intensity, life: [0.55, 1.0],
      speed: 0, size: [0.13 * (S / 0.68), 0.21 * (S / 0.68)],
      sizeOver: bump(0.45), alphaOver: flat ? 1 : bump(0.45),
      spin: calm ? 0 : [-1.8, 1.8], color: ['core', 'core', 'primary'], glow: soft ? 1 : 0,
      close: { size: keys([0, 1], [0.2, 0]) },
      each: (p: Particle) => {
        const [rx, ry] = shieldRimPoint(p.r[0]);
        p.x = rx * S;
        p.y = H + ry * S;
      },
    });
  }

  // ====================================================================
  // ON STOP: THE BADGE CRACKS DOWN THE MIDDLE AND THE HALVES FALL APART
  // ====================================================================
  const splitDur = RELEASE * 0.8;
  const crackPhase = 0.22;
  const grav = fx.look.gravity;
  const wind = fx.look.wind;

  for (const side of [-1, 1] as const) {
    fx.shape(shieldBadge, {
      name: 'badge', when: 'stop', dur: splitDur,
      pos: (u) => {
        if (u <= crackPhase) {
          // Tiny tremor as the glowing crack rips down the centre seam.
          const jit = calm ? 0 : side * 0.015 * S * Math.sin(u * 90);
          return [jit, H];
        }
        const ft = (u - crackPhase) / (1 - crackPhase);
        const sec = ft * splitDur * (1 - crackPhase);
        const x = side * S * (0.04 + 0.82 * ease.out(ft)) + 0.5 * wind * sec * sec;
        // Real gravity fall (scaled by fx.look.gravity so top-down gravity: 0 drifts horizontally apart).
        const y = H + 0.35 * S * sec - 0.5 * 4.4 * grav * sec * sec;
        return [x, y];
      },
      rot: (u) => (u <= crackPhase ? 0 : -side * 0.78 * ease.out((u - crackPhase) / (1 - crackPhase))),
      size: (u) => {
        if (u < 0.52) return badgeQuad;
        if (u > 0.92) return 0;
        return badgeQuad * Math.max(0, 1 - ease.in((u - 0.52) / 0.4));
      },
      color: 'primary', color2: 'secondary', color3: 'core', glow: soft ? 0.65 : 0,
      alpha: flat ? 1 : keys([0, 1], [0.55, 0.95], [0.94, 0]),
      p: {
        ...baseBadge,
        side,
        shinePos: -1.6,
        crack: keys([0, 0.25], [crackPhase, 1], [0.55, 0.5], [1, 0]),
        flash: keys([0, 0.1], [crackPhase * 0.8, 0.85], [crackPhase * 1.5, 0]),
      },
    });
  }

  // Crisp crack fragments popping out of the centre split and falling under real gravity.
  fx.sprites({
    name: 'shards', when: 'stop', at: splitDur * crackPhase * 0.7, sprite: 'shard',
    count: (calm ? 4 : 8) * k, emit: 0.04, life: [0.26, 0.42],
    from: { shape: 'line', from: [0, H - S * 0.45], to: [0, H + S * 0.45] },
    speed: calm ? [0.6, 1.4] : [1.4, 3.0], drag: 3.2, gravity: 6.5,
    size: [0.065 * (S / 0.68), 0.11 * (S / 0.68)], aspect: pixel ? 1 : [1.3, 2.2],
    rot: [0, TAU], spin: calm ? 0 : [-8, 8],
    sizeOver: fall(0.35), alphaOver: flat ? 1 : fall(0.45),
    color: ['core', 'primary', 'secondary'], glow: soft ? 0.8 : 0,
  });

  // ====================================================================
  // LIGHT, SOUND & CAMERA FEEL
  // ====================================================================
  fx.light({
    name: 'light', pos: [0, H], color: 'primary', radius: S * 3.6 + 0.8,
    intensity: (u) => 0.45 + 0.35 * (u > 0.14 && u < 0.56 ? Math.sin(((u - 0.14) / 0.42) * Math.PI) : 0),
    close: { alpha: keys([0, 1], [0.15, 1.3], [0.7, 0]) },
  });

  fx.sound('shield', { volume: 0.55, pitch: 1.1 });
  fx.sound('sparkle', { at: OPEN + 0.35, volume: 0.35, pitch: 1.25 });
  fx.sound('pop', { when: 'stop', at: splitDur * crackPhase * 0.7, volume: 0.65, pitch: 0.92 });
  if (!calm) {
    fx.feel({ when: 'stop', at: splitDur * crackPhase * 0.7, shake: 0.08 });
  }
}

export default defineEffect({
  id: 'status.shield-icon',
  title: 'Shield icon',
  category: 'status',
  use: 'A small heraldic shield badge floats above a protected character\'s head, sweeping with a diagonal shine and thin rim pulse every 2 s until stopped, when it cracks down the middle and falls apart.',
  find: {
    en: ['shield icon', 'shield badge', 'protected status', 'defense icon', 'armor icon', 'guard status', 'overhead shield', 'buff icon'],
    zh: ['护盾图标', '防御图标', '保护状态', '护盾标记', '头顶护盾'],
  },
  events: ['shield.on', 'buff.defense'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 1.7,
  center: [0, 1.25],
  // At size 1.25, height 2.2, ringReach 2.8 the expanding pulse ring fits cleanly inside extentMax.
  extentMax: 4.5,
  elemental: true,
  params: {
    size: { default: 0.68, min: 0.35, max: 1.25, about: 'Half-size of the floating shield badge in units; 0.68 reads clearly above a character.' },
    height: { default: 1.25, min: 0.4, max: 2.2, about: 'How high above the origin the shield badge floats, in units.' },
    rim: { default: 1, min: 0.45, max: 2, about: 'Thickness of the bright metallic rim framing the shield.' },
    emblem: { default: 1, min: 0, max: 2, about: 'Face emblem on the shield: 0 is a smooth bevelled face, 1 a vertical ridge, 2 a bold cross.' },
    shine: { default: 1, min: 0, max: 2, about: 'Brightness and width of the diagonal shine sweeping across the badge every 2 s; 0 turns it off.' },
    ringReach: { default: 1.9, min: 1.1, max: 2.8, about: 'How far the thin pulse ring expands beyond the badge every 2 s, as a multiple of size.' },
    glints: { default: 4, min: 0, max: 10, about: 'Small star glints twinkling along the shield rim per second; 0 leaves a plain edge.' },
    bob: { default: 1, min: 0, max: 2.5, about: 'How gently the floating badge bobs up and down over each 2 s loop; 0 holds it still.' },
  },
  variants: {
    holy: {
      about: 'A golden paladin ward: a wide-rimmed gold cross badge with bright sweeps and lively star glints.',
      colors: ['#ffd447', '#c47b12', '#fff9d6'],
      params: { emblem: 2, rim: 1.45, shine: 1.6, glints: 8 },
    },
    aegis: {
      about: 'A grand arcane bastion: an oversized cyan-violet crest with a broad expanding pulse ring and bold rim.',
      colors: ['#4ceeff', '#2b38c9', '#e8fbff'],
      params: { size: 1.05, rim: 1.5, ringReach: 2.5, emblem: 2 },
    },
    iron: {
      about: 'A sturdy steel guard sign: a cool silver bevelled shield with a heavy rim, subtle shine and no rim glints.',
      colors: ['#c8d8e8', '#4e6073', '#ffffff'],
      params: { emblem: 1, rim: 1.6, shine: 0.6, glints: 0 },
      parts: { glow: { off: true } },
    },
    mini: {
      about: 'A compact defense pip for crowded combat: a smaller smooth badge sitting lower with no pulse ring.',
      params: { size: 0.4, height: 0.85, emblem: 0, glints: 2 },
      parts: { ring: { off: true } },
      volume: 0.65,
    },
    ward: {
      about: 'A mystic emerald barrier sign: a smooth floating jade badge with diamond glints and deeper bob.',
      colors: ['#52ff9a', '#138252', '#e8fff2'],
      shapes: { flare: 'diamond' },
      params: { emblem: 0, bob: 2, ringReach: 2.3, glints: 6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
