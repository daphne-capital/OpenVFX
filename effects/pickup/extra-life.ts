import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { lifePulse, lifeToken } from '../../shapes/extra-life.ts';

type Params = 'floatHeight' | 'hold' | 'tokenSize' | 'ringSize' | 'ringWidth' | 'labelSize' | 'sparkles' | 'arc';

const DURATION = 1.65;
const POP_DUR = 0.22;
const ZIP_DUR = 0.32;
// Pad ring quads so neon halos fade cleanly to zero before the quad border.
const ROOM = 1.24;

/** Curved zip path from the floating position `[0, H]` into `home`, parameterised by `s` in 0..1. */
function zipPoint(s: number, H: number, arc: number, home: Vec2, calm: boolean): Vec2 {
  const travel = calm ? ease.smooth(s) : ease.in(s);
  const lift = calm ? 0 : Math.sin(s * Math.PI) * 0.24 * (1 - s);
  const sweep = calm ? 0 : Math.sin(s * Math.PI) * arc;
  return [lerp(0, home[0], travel) + sweep, lerp(H, home[1], travel) + lift];
}

/** Token centre position at time `t` (seconds): pop out of origin, float and bob at `H`, then zip along an arc into `home`. */
function tokenPosAt(
  t: number, H: number, holdEnd: number, zipDur: number, arc: number, home: Vec2, calm: boolean,
): Vec2 {
  if (t <= POP_DUR) {
    const u = clamp01(t / POP_DUR);
    const bounce = calm ? ease.outCubic(u) : ease.outBack(u);
    return [0, H * bounce];
  }
  if (t <= holdEnd) {
    const holdU = clamp01((t - POP_DUR) / Math.max(0.001, holdEnd - POP_DUR));
    const bob = calm ? 0 : Math.sin(holdU * TAU * 1.5) * 0.065;
    return [0, H + bob];
  }
  const zu = clamp01((t - holdEnd) / Math.max(0.001, zipDur));
  return zipPoint(zu, H, arc, home, calm);
}

/** Shared builder for both normal and reduced-motion (`calm`) plays so both stay in sync. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.floatHeight;
  const holdDur = fx.p.hold;
  const holdEnd = POP_DUR + holdDur;
  const zipDur = Math.min(ZIP_DUR, Math.max(0.2, DURATION - 0.22 - holdEnd));
  const zipEnd = holdEnd + zipDur;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // When the game passes a target (the player), the token zips there; otherwise it returns home to the origin.
  const home = (): Vec2 => fx.target ?? [0, 0];
  const arc = calm ? 0 : fx.p.arc;
  const tokSize = fx.p.tokenSize;
  const ringR = fx.p.ringSize;
  const ringW = fx.p.ringWidth;
  const labelCap = fx.p.labelSize;
  const sparkN = fx.p.sparkles * fx.intensity;
  const labelText = fx.label || '1UP';

  // ---- 1. Origin pop: a brief flash and a lively rising fan of motes as the token springs up.
  if (soft) {
    fx.shape(glow, {
      name: 'token', dur: 0.22, size: 0.9 * tokSize + 0.28, color: 'good', color2: 'core', glow: 1,
      alpha: ramp(0.75, 0, ease.out),
    });
  }
  if (sparkN > 0) {
    // Launch motes fan outward and rise with negative buoyancy so gravity: 0 visibly changes them.
    fx.sprites({
      name: 'sparkles', sprite: 'mote', count: Math.round(sparkN * 0.35), emit: 0.06, life: [0.3, 0.48],
      from: { shape: 'ring', r: 0.24 }, dir: Math.PI / 2, spread: 2.3, speed: [1.4, 2.8], gravity: -1.9, drag: 2.6,
      size: [0.05, 0.095], sizeOver: pix ? keys([0, 0.55], [0.2, 1], [0.75, 0.75], [1, 0]) : bump(0.22),
      alphaOver: pix ? undefined : fade(0.06, 0.35), color: ['core', 'secondary', 'good'], glow: flat ? 0 : 1,
    });
  }

  // ---- 2. Zip home ribbon trail (drawn BEFORE the token so the heart always sits cleanly on top of its comet tail).
  const trailDur = Math.min(0.42, DURATION - 0.1 - holdEnd);
  if (!calm) {
    fx.ribbon({
      name: 'trail', at: holdEnd, dur: trailDur, segments: 24,
      path: (s) => zipPoint(s, H, arc, home(), false),
      head: (u) => clamp01(u / Math.max(0.2, zipDur / trailDur) - 0.12),
      tail: (u) => clamp01((u - 0.2) / 0.76),
      width: (u) => tokSize * 0.44 * (u < 0.72 ? 1 : clamp01((1 - u) / 0.28)),
      taper: (q) => clamp01(q) ** 0.9 * (1 - 0.22 * q * q),
      color: ['secondary', 'accent', 'core'],
      alpha: flat ? 1 : keys([0, 0.94], [0.74, 0.86], [1, 0]),
      glow: flat ? 0 : 0.9,
    });
  }

  // ---- 3. The floating heart-outline token: pops up, hovers with heartbeat pulses, then zips home and snaps in.
  const tokenDur = zipEnd + 0.015;
  const p1At = POP_DUR + holdDur * 0.08;
  const p2At = POP_DUR + holdDur * 0.52;
  const heartbeat = (t: number): number => {
    if (calm) return 1;
    const b1 = t >= p1At && t < p1At + 0.18 ? Math.sin(((t - p1At) / 0.18) * Math.PI) * 0.19 : 0;
    const b2 = t >= p2At && t < p2At + 0.18 ? Math.sin(((t - p2At) / 0.18) * Math.PI) * 0.19 : 0;
    return 1 + b1 + b2;
  };
  const tokenScale = (u: number): number => {
    const t = u * tokenDur;
    if (t < POP_DUR * 0.65) {
      const pu = clamp01(t / (POP_DUR * 0.65));
      return tokSize * (0.28 + 0.72 * (calm ? ease.outCubic(pu) : ease.outBack(pu)));
    }
    if (t > holdEnd) {
      const zu = clamp01((t - holdEnd) / Math.max(0.001, zipEnd - holdEnd));
      // Hold full crisp silhouette through most of the swoop, then snap smoothly into the player on contact.
      const zipS = zu < 0.22 ? 1 + 0.1 * (zu / 0.22) : zu < 0.72 ? 1.1 - 0.18 * ((zu - 0.22) / 0.5) : 0.92 * (1 - ease.in((zu - 0.72) / 0.28));
      return tokSize * Math.max(0, zipS);
    }
    return tokSize * heartbeat(t);
  };
  const tokenShine = (u: number): number => {
    const t = u * tokenDur;
    if (t < POP_DUR) return -0.9;
    const hu = clamp01((t - POP_DUR) / Math.max(0.001, holdDur));
    return -1.1 + 2.2 * ((hu * 2) % 1);
  };

  // Soft aura behind the floating heart on glowing themes only.
  if (soft) {
    fx.shape(glow, {
      name: 'token', dur: tokenDur,
      pos: (u) => tokenPosAt(u * tokenDur, H, holdEnd, zipDur, arc, home(), calm),
      size: (u) => tokenScale(u) * 1.8,
      color: 'good', color2: 'core', glow: 0.9,
      alpha: (u) => {
        const t = u * tokenDur;
        if (t < 0.08) return 0.48 * (t / 0.08);
        if (t > holdEnd + zipDur * 0.55) return 0.48 * clamp01(1 - (t - (holdEnd + zipDur * 0.55)) / (zipDur * 0.45));
        return 0.4 + 0.15 * (heartbeat(t) - 1) * 4.5;
      },
      p: { power: 1.9 },
    });
  }

  fx.shape(lifeToken, {
    name: 'token', dur: tokenDur,
    pos: (u) => tokenPosAt(u * tokenDur, H, holdEnd, zipDur, arc, home(), calm),
    size: tokenScale,
    rot: (u) => {
      if (calm) return 0;
      const t = u * tokenDur;
      if (t <= holdEnd) return Math.sin(clamp01((t - POP_DUR) / Math.max(0.001, holdDur)) * TAU) * 0.09;
      const zu = clamp01((t - holdEnd) / Math.max(0.001, zipDur));
      return -Math.sin(zu * Math.PI) * Math.sign(arc || 1) * 0.3;
    },
    color: 'good', color2: 'core', color3: 'secondary',
    alpha: 1,
    glow: flat ? 0 : 0.72,
    p: { radius: 0.64, rim: 0.175, inner: 1, shine: tokenShine, bloom: soft ? 1 : 0 },
  });

  // ---- 3. Two pulse rings expanding out from the floating token during the hold (calm plays one gentle ring).
  const ringDur = Math.min(0.4, Math.max(0.28, holdDur * 0.5));
  const pulses = calm
    ? [{ at: p1At, c0: 'secondary' as const, c1: 'core' as const, scale: 0.92 }]
    : [
        { at: p1At, c0: 'secondary' as const, c1: 'core' as const, scale: 1.0 },
        { at: p2At, c0: 'accent' as const, c1: 'core' as const, scale: 1.08 },
      ];
  for (const pr of pulses) {
    const rQuad = ringR * pr.scale * ROOM;
    const baseW = (0.155 * ringW) / ROOM;
    if (flat) {
      fx.shape(lifePulse, {
        name: 'rings', at: pr.at, dur: ringDur, pos: [0, H], size: rQuad,
        color: pr.c0, color2: pr.c1, glow: 0, alpha: 1,
        p: {
          radius: ramp(0.22 / ROOM, 0.88 / ROOM, ease.outCubic),
          width: keys([0, baseW * 1.1], [0.22, baseW], [0.76, baseW * 0.42], [0.92, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'rings', at: pr.at, dur: ringDur, pos: [0, H], size: rQuad,
        color: pr.c0, color2: pr.c1, glow: 0.9,
        alpha: keys([0, 0], [0.1, 0.94], [0.62, 0.68], [1, 0]),
        p: {
          radius: ramp(0.22 / ROOM, 0.88 / ROOM, ease.outCubic),
          width: ramp(baseW * 1.15, baseW * 0.22, ease.out),
          bloom: 0.8,
        },
      });
    }
  }

  // ---- 4. Label beside the floating token ('1UP' by default, or the game's text).
  const labelAt = POP_DUR * 0.78;
  const labelDur = Math.max(0.32, holdEnd - labelAt + 0.12);
  // Short labels sit at the right. Centre a longer award above or below the
  // heart so neither the first letter nor the tip of the token is covered.
  let em = 0;
  for (const ch of labelText) em += /[MW@%]|[^ -~]/.test(ch) ? 1.2 : /[0-9Iil .!]/.test(ch) ? 0.65 : 0.84;
  const stroke = 2 * fx.look.theme.font.outline;
  const span = (em + stroke) / (1.7 + stroke);
  const wide = tokSize * 0.87 + labelCap * (span * 1.15 + 0.2) > 1.93;
  const cap = wide ? Math.min(labelCap, 2.74 / (1.15 * span)) : labelCap;
  const labelX = wide ? 0 : tokSize * 0.87 + cap * (span * 0.58 + 0.15);
  const gap = tokSize * 0.91 + cap * 0.75 + 0.12;
  const labelY = wide ? H + (H > 1.28 ? -gap : gap) : H + 0.04;
  const labelPop = flat
    ? keys([0, 0.62], [0.14, 1.14], [0.26, 1.0], [0.85, 1.0], [0.94, 0.56], [0.95, 0])
    : keys([0, 0.25], [0.15, 1.15], [0.28, 1.0], [0.85, 1.0], [1, 0.86]);
  fx.text({
    name: 'label', at: labelAt, dur: labelDur, text: labelText,
    pos: (u) => {
      const bob = calm ? 0 : Math.sin(u * TAU * 1.5) * 0.05;
      const liftOut = u > 0.82 ? ease.in((u - 0.82) / 0.18) * 0.22 : 0;
      return [labelX, labelY + bob + (wide && labelY < H ? -liftOut : liftOut)];
    },
    size: (u) => cap * labelPop(u),
    color: 'good',
    alpha: flat ? 1 : fade(0.1, 0.22),
  });

  // ---- 5. Floating twinkle sparkles bursting gently on each pulse (real downward gravity so gravity: 0 & floor work!).
  if (sparkN > 0) {
    const pulseCount = Math.max(2, Math.round(sparkN * 0.34));
    for (const pr of pulses) {
      fx.sprites({
        name: 'sparkles', at: pr.at, sprite: 'flare', count: pulseCount, emit: 0.08,
        life: [0.3, 0.44], from: { shape: 'ring', r: tokSize * 0.85, at: [0, H] }, speed: [0.9, 2.0],
        gravity: 2.8, drag: 1.8,
        size: [0.11, 0.19], sizeOver: pix ? keys([0, 0.55], [0.22, 1], [0.76, 0.72], [1, 0]) : bump(0.24),
        rot: [0, 1.57], spin: calm ? 0 : [-2.4, 2.4],
        alphaOver: pix ? undefined : fade(0.08, 0.35),
        color: ['core', pr.c0, 'accent'], glow: flat ? 0 : 0.95,
      });
    }
  }

  // ---- 6. Wake sparks emitted along the zip curve right as the token passes each spot.
  if (sparkN > 0) {
    const wakeSamples = calm ? [0.45] : [0.22, 0.54, 0.82];
    const perStep = Math.max(1, Math.round((sparkN * 0.45) / wakeSamples.length));
    for (const s of wakeSamples) {
      fx.sprites({
        name: 'sparkles', at: holdEnd + zipDur * s, sprite: 'spark', count: perStep, emit: 0.03,
        life: [0.14, 0.22], from: { shape: 'disc', r: tokSize * 0.25, get at() { return zipPoint(s, H, arc, home(), calm); } },
        speed: [0.7, 1.9], gravity: 3.4, drag: 3.2,
        size: [0.055, 0.09], aspect: [1.8, 3.0],
        sizeOver: pix ? keys([0, 0.6], [0.22, 1], [0.72, 0.65], [1, 0]) : fall(0.25),
        alphaOver: pix ? undefined : fade(0.05, 0.35),
        color: ['core', 'accent', 'secondary'], glow: flat ? 0 : 1,
      });
    }
  }

  // ---- 7. Arrival burst when the token snaps into the player at `home`, finishing cleanly well before DURATION.
  const arrDur = Math.min(0.24, Math.max(0.14, DURATION - 0.12 - zipEnd));
  const arrQuad = (0.74 + tokSize * 0.45) * k * ROOM;
  if (flat) {
    fx.shape(lifePulse, {
      name: 'arrival', at: zipEnd - 0.02, dur: arrDur, pos: home, size: arrQuad,
      color: 'accent', color2: 'good', glow: 0, alpha: 1,
      p: {
        radius: ramp(0.16 / ROOM, 0.84 / ROOM, ease.outCubic),
        width: keys([0, 0.19 / ROOM], [0.65, 0.09 / ROOM], [0.88, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'arrival', at: zipEnd - 0.02, dur: arrDur, pos: home, size: arrQuad,
      color: 'accent', color2: 'core', glow: 0.95,
      alpha: keys([0, 0.95], [0.55, 0.68], [1, 0]),
      p: {
        radius: ramp(0.16 / ROOM, 0.84 / ROOM, ease.outCubic),
        width: ramp(0.19 / ROOM, 0.035 / ROOM, ease.out),
        bloom: 0.85,
      },
    });
  }
  fx.sprites({
    name: 'arrival', at: zipEnd - 0.01, sprite: 'flare', count: Math.max(4, Math.round(7 * k)), emit: 0.02,
    life: [0.13, Math.max(0.15, arrDur - 0.04)], from: { shape: 'ring', r: 0.14, get at() { return home(); } },
    speed: [1.5, 3.1], gravity: 2.2, drag: 4.5,
    size: [0.1, 0.17], sizeOver: pix ? keys([0, 0.65], [0.25, 1], [0.72, 0.65], [1, 0]) : bump(0.22),
    alphaOver: pix ? undefined : fade(0.05, 0.4),
    color: ['core', 'good', 'accent'], glow: flat ? 0 : 1,
  });

  // ---- 8. Illumination: follows the floating token and brightens on arrival.
  fx.light({
    name: 'light', pos: [0, H], dur: holdEnd, color: 'good',
    intensity: keys([0, 0.5], [0.2, 1.1], [0.85, 0.9], [1, 0]), radius: ringR * 2.6,
  });
  fx.light({
    name: 'light', at: zipEnd - 0.02, dur: arrDur, get pos() { return home(); }, color: 'accent',
    intensity: ramp(1.4, 0, ease.out), radius: ringR * 2.2,
  });

  // ---- 9. Bright rising jingle + celebratory camera feel.
  if (!calm) {
    fx.feel({ at: 0, shake: 0.07, zoom: 0.03 });
    fx.feel({ at: zipEnd, shake: 0.1, zoom: 0.04, hitstop: 24 });
  }
  fx.sound('pop', { at: 0, pitch: 1.05, volume: 0.65 });
  fx.sound('coin', { at: 0.08, pitch: 1.0, volume: 0.75 });
  fx.sound('coin', { at: 0.22, pitch: 1.26, volume: 0.82 });
  fx.sound('sparkle', { at: p1At + 0.04, pitch: 1.5, volume: 0.88 });
  fx.sound('whoosh', { at: holdEnd, pitch: 1.35, volume: 0.55 });
  fx.sound('heal', { at: zipEnd - 0.01, pitch: 1.2, volume: 0.85 });
}

export default defineEffect({
  id: 'pickup.extra-life',
  title: 'Extra life',
  category: 'pickup',
  use: 'The player earns an extra life: play at the pickup spot (with optional target on the player and custom label, "1UP" by default) to bounce a heart token up, pulse twice, then zip home.',
  find: {
    en: ['extra life', '1up', 'one up', 'life pickup', 'heart token', 'bonus life', 'continue', 'reward pickup'],
    zh: ['额外生命', '加一命', '奖命', '1UP', '生命拾取', '红心代币'],
  },
  events: ['pickup.powerup', 'reward.big'],
  timing: 'once',
  duration: DURATION,
  extent: 1.8,
  center: [0.22, 0.88],
  extentMax: 3.15,
  needs: ['text'],
  params: {
    floatHeight: { default: 1.2, min: 0.6, max: 2.0, about: 'Height in units the token bounces up to and floats at before zipping home.' },
    hold: { default: 0.8, min: 0.35, max: 1.0, about: 'Seconds the token floats and pulses twice before zipping into the player.' },
    tokenSize: { default: 0.52, min: 0.3, max: 0.78, about: 'Half-size of the floating heart-outline token in units.' },
    ringSize: { default: 1.15, min: 0.6, max: 1.75, about: 'Maximum radius of the two rings pulsing out from the floating token, in units.' },
    ringWidth: { default: 1, min: 0.45, max: 1.8, about: 'Width of the pulsing rings, as a share of the usual band thickness.' },
    labelSize: { default: 0.5, min: 0.28, max: 0.72, about: 'Label height in units. Long awards move above or below the token and shrink to fit.' },
    sparkles: { default: 18, min: 0, max: 36, about: 'Celebratory sparkles popping out on launch, hold and zip; 0 for none.' },
    arc: { default: 0.55, min: -1.1, max: 1.1, about: 'Sideways sweep in units as the token zips home; negative curves the other way, 0 flies straight in.' },
  },
  variants: {
    classic: {
      about: 'Retro arcade 1-UP: bright emerald heart with golden rings, a higher bounce and a bold label.',
      colors: ['#2ee86c', '#ffd43b', '#3fd8ff'], params: { floatHeight: 1.5, tokenSize: 0.6, labelSize: 0.58, ringWidth: 1.3 }, pitch: 1.15,
    },
    royal: {
      about: 'A regal bonus life: radiant gold heart with violet and magenta pulses, wide rings and rich sparkles.',
      colors: ['#ffd43b', '#9d4edd', '#ff4fd8'], params: { ringSize: 1.55, sparkles: 30, arc: -0.85 }, volume: 1.15,
    },
    mini: {
      about: 'A brisk, compact extra-life pop: lower hover, shorter hold and tighter rings for crowded screens.',
      speed: 1.25, params: { floatHeight: 0.75, hold: 0.45, tokenSize: 0.36, ringSize: 0.75, labelSize: 0.34, sparkles: 8 }, volume: 0.75,
    },
    pure: {
      about: 'Token and pulsing rings only, with no text label, for games that show the extra life in the HUD.',
      colors: ['#42f5b3', '#29b6f6', '#ffe066'], parts: { label: { off: true } }, params: { tokenSize: 0.64, ringSize: 1.4, sparkles: 24 },
    },
    grand: {
      about: 'A theatrical celebration: tall bounce, full hold, huge pulsing rings and a sweeping sparkle trail.',
      speed: 0.85, colors: ['#58f59a', '#ff8a2b', '#ff4fd8'],
      params: { floatHeight: 1.8, hold: 0.95, tokenSize: 0.68, ringSize: 1.65, ringWidth: 1.4, sparkles: 34, arc: 0.95 }, volume: 1.25,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
