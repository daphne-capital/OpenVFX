import { bump, clamp01, defineEffect, ease, fade, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'length'
  | 'thickness'
  | 'curlTurns'
  | 'rise'
  | 'snapPoint'
  | 'strands'
  | 'shards'
  | 'frostMist';

const DURATION = 1.05;
const STRAND_DUR = 0.94;
const QUAD_STEPS = 12;

interface FilamentSeed {
  yOff: number;
  breakShift: number;
  curlMul: number;
  riseMul: number;
  widthMul: number;
  arch: number;
  phase: number;
  delay: number;
}

/** Integrate a constant-arc-length upward-curling clothoid spiral for one snapped half-strand. */
function evalHalfStrand(
  side: -1 | 1,
  s: number,
  u: number,
  uBreak: number,
  halfL: number,
  breakX: number,
  yAnchor: number,
  yBreak: number,
  arch: number,
  curlTurns: number,
  rise: number,
  phase: number,
  calm: boolean,
): Vec2 {
  const xAnchor = side * halfL;
  const dirIn = -side; // +1 for left half heading right, -1 for right half heading left
  const span = Math.abs(breakX - xAnchor);

  if (u <= uBreak) {
    const p = clamp01(u / Math.max(0.001, uBreak));
    const vibAmp = (calm ? 0.014 : 0.055) * (0.35 + 0.65 * p);
    const vib = vibAmp * Math.sin(p * TAU * 2.5 + phase) * Math.sin(Math.PI * s);
    const sag = arch * Math.sin(Math.PI * s);
    return [lerp(xAnchor, breakX, s), lerp(yAnchor, yBreak, s) + sag + vib];
  }

  const w = clamp01((u - uBreak) / Math.max(0.001, 1 - uBreak));
  const recoil = ease.outCubic(clamp01(w / 0.72));
  const settleTighten = 0.15 * ease.inOut(w);
  const twang = calm ? 0 : 0.08 * Math.sin(w * TAU * 1.85 + phase) * Math.exp(-3.6 * w);
  const prog = clamp01(recoil * 0.88 + settleTighten + twang);

  const phiMax = (calm ? 0.68 : 1) * curlTurns * TAU * prog;
  const ds = s / QUAD_STEPS;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < QUAD_STEPS; i += 1) {
    const t = (i + 0.5) * ds;
    // Lower curvature near anchor, tightening into a sculptural upward scroll toward the snapped tip.
    const bend = phiMax * (0.14 * t + 0.86 * (t ** 2.05));
    dx += Math.cos(bend) * ds;
    dy += Math.sin(bend) * ds;
  }

  // Gently draw anchors slightly inward as the broken halves coil upward so the curls stay heroic and centered.
  const pullIn = -side * 0.1 * span * prog;
  const liftY = rise * ease.out(w) * (0.2 + 0.8 * s);
  const archResidual = arch * Math.sin(Math.PI * s) * (1 - prog * 0.65);
  const whip = calm ? 0 : 0.045 * Math.sin(s * 5.0 - w * 10.5 + phase) * Math.exp(-3.6 * w) * s;

  const x = xAnchor + pullIn + dirIn * dx * span;
  const y = yAnchor + dy * span + liftY + archResidual + whip;
  return [x, y];
}

function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const L = fx.p.length;
  const halfL = L * 0.5;
  const thick = fx.p.thickness * (1 + 0.14 * (k - 1));
  const curlTurns = fx.p.curlTurns;
  const rise = fx.p.rise;
  const snapFrac = fx.p.snapPoint;
  const strandCount = Math.max(1, Math.min(3, Math.round(fx.p.strands)));
  const shardCount = fx.p.shards;
  const mistCount = fx.p.frostMist;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const breakX = snapFrac * halfL + fx.rand.range(-0.04, 0.04) * L;
  const baseBreakY = fx.rand.range(-0.03, 0.03);

  // Build seeded braided filaments (1..3) that fray and curl to distinct heights as they snap.
  const filaments: FilamentSeed[] = [];
  for (let f = 0; f < strandCount; f += 1) {
    const slot = strandCount === 1 ? 0 : f === 0 ? 0 : f === 1 ? 1 : -1;
    filaments.push({
      yOff: slot * (0.07 + thick * 0.38),
      breakShift: slot * 0.05 * halfL + fx.rand.range(-0.03, 0.03),
      curlMul: f === 0 ? 1 : f === 1 ? 0.76 + 0.1 * fx.rand.next() : 1.18 + 0.12 * fx.rand.next(),
      riseMul: f === 0 ? 1 : f === 1 ? 1.2 + 0.14 * fx.rand.next() : 0.76 + 0.12 * fx.rand.next(),
      widthMul: f === 0 ? 1 : f === 1 ? 0.68 : 0.62,
      arch: (f === 0 ? 0.025 : -slot * 0.06) + fx.rand.range(-0.02, 0.02),
      phase: fx.rand.angle(),
      delay: f * 0.022,
    });
  }

  // ---- 1 & 2. Outer frosted rime sheath + inner crisp crystalline frost strands, snapping and curling upward.
  const ribbonBoost = pixel ? 1.32 : flat ? 1.2 : 1.0;
  const taperBody = (s: number): number => {
    const root = s < 0.08 ? 0.38 + 0.62 * (s / 0.08) : 1;
    const tip = Math.max(0.28, 1 - 0.52 * (s ** 1.35));
    return root * tip;
  };
  const taperSheath = (s: number): number => {
    const root = s < 0.1 ? 0.34 + 0.66 * (s / 0.1) : 1;
    const tip = Math.max(0.32, 1 - 0.44 * (s ** 1.25));
    const crystal = 0.9 + 0.1 * Math.sin(s * 17.0);
    return root * tip * crystal;
  };

  for (let f = 0; f < filaments.length; f += 1) {
    const fil = filaments[f];
    if (fil) {
      const dur = STRAND_DUR - fil.delay;
      const uBreak = 0.13 + f * 0.016;
      const fxBreakX = breakX + fil.breakShift;
      const yAnchor = fil.yOff;
      const yBreak = baseBreakY + fil.yOff * 0.4;
      const myCurl = curlTurns * fil.curlMul;
      const myRise = rise * fil.riseMul;
      const sheathW = thick * 1.46 * fil.widthMul * ribbonBoost;
      const coreW = thick * 0.86 * fil.widthMul * ribbonBoost;

      const sides: readonly (-1 | 1)[] = [-1, 1];
      for (let si = 0; si < sides.length; si += 1) {
        const side = sides[si];
        if (side) {
          const sideCurl = myCurl * (side < 0 ? 0.93 : 1.07);
          const sideRise = myRise * (side < 0 ? 1.06 : 0.94);
          const sidePhase = fil.phase + (side < 0 ? 0 : 1.7);

          const strandPath = (s: number, u: number): Vec2 =>
            evalHalfStrand(
              side, s, u, uBreak, halfL, fxBreakX, yAnchor, yBreak,
              fil.arch, sideCurl, sideRise, sidePhase, calm,
            );

          // Roll the outer tail smoothly up into the curling spiral as the frost strand sublimates.
          const tailRoll = (u: number): number => {
            if (u <= 0.48) return 0;
            if (u >= 0.92) return 1;
            return ease.inOut((u - 0.48) / 0.44);
          };

          const sheathWidth = (u: number): number => {
            if (u < 0.06) return sheathW * (0.48 + 0.52 * ease.out(u / 0.06));
            if (u < 0.66) return sheathW * (1 - 0.1 * Math.max(0, (u - uBreak) / (0.66 - uBreak)));
            if (u >= 0.92) return 0;
            return sheathW * 0.9 * (1 - 0.58 * ease.in((u - 0.66) / 0.26));
          };

          const coreWidth = (u: number): number => {
            if (u < 0.05) return coreW * (0.52 + 0.48 * ease.out(u / 0.05));
            if (u < 0.68) return coreW * (1 - 0.08 * Math.max(0, (u - uBreak) / (0.68 - uBreak)));
            if (u >= 0.92) return 0;
            return coreW * 0.92 * (1 - 0.55 * ease.in((u - 0.68) / 0.24));
          };

          // Outer frosted rime sheath (secondary -> accent) behind the inner ice core.
          fx.ribbon({
            name: 'frostSheath',
            at: fil.delay,
            dur,
            segments: 28,
            path: strandPath,
            tail: tailRoll,
            width: sheathWidth,
            taper: taperSheath,
            color: ['secondary', 'secondary', 'accent'],
            alpha: flat ? 1 : keys([0, 0.9], [0.74, 0.9], [0.93, 0], [1, 0]),
            glow: soft ? 0.48 : 0,
          });

          // Crisp inner crystalline frost strand (primary -> core -> accent at curling tip).
          fx.ribbon({
            name: 'strands',
            at: fil.delay,
            dur,
            segments: 28,
            path: strandPath,
            tail: tailRoll,
            width: coreWidth,
            taper: taperBody,
            color: ['primary', hot('strands'), 'accent'],
            alpha: flat ? 1 : keys([0, 0.98], [0.76, 0.98], [0.93, 0], [1, 0]),
            glow: soft ? 0.92 : 0,
          });
        }
      }
    }
  }

  // ---- 3. Crystalline snap fracture star, tight shock ring, and brief cold light right at the break point.
  const burstR = (0.36 + thick * 1.8) * k;
  const ringR = (0.34 + L * 0.1) * k;

  fx.shape(burst, {
    name: 'snapBurst',
    at: 0.09,
    dur: 0.22,
    pos: [breakX, baseBreakY + 0.04],
    rot: fx.rand.angle(),
    size: (u) => {
      if (flat && u >= 0.84) return 0;
      if (u >= 0.94) return 0;
      if (u < 0.18) return burstR * (0.32 + 0.68 * ease.outCubic(u / 0.18));
      return burstR * (1 - ease.in((u - 0.18) / (flat ? 0.66 : 0.76)));
    },
    color: 'primary',
    color2: hot('snapBurst'),
    alpha: flat ? 1 : keys([0, 0.5], [0.16, 1], [0.58, 0.8], [1, 0]),
    glow: soft ? 0.95 : 0,
    p: { radius: 0.92, spikes: 6, sharp: 2.75, inner: 0.12, jitter: 0.28 },
  });

  if (flat) {
    fx.shape(solidRing, {
      name: 'snapBurst',
      at: 0.1,
      dur: 0.22,
      pos: [breakX, baseBreakY + 0.04],
      size: ringR,
      color: 'accent',
      color2: 'secondary',
      glow: 0,
      p: {
        radius: ramp(0.2, 0.86, ease.outCubic),
        width: keys([0, 0.15], [0.22, pixel ? 0.24 : 0.2], [0.72, 0.11], [0.76, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'snapBurst',
      at: 0.1,
      dur: 0.26,
      pos: [breakX, baseBreakY + 0.04],
      size: ringR * 1.15,
      color: 'accent',
      color2: 'secondary',
      alpha: keys([0, 0], [0.14, 0.88], [0.58, 0.6], [1, 0]),
      glow: 0.84,
      p: {
        radius: ramp(0.16, 0.82, ease.outCubic),
        width: keys([0, 0.14], [0.25, 0.1], [1, 0.01]),
        bloom: 0.72,
      },
    });
  }

  fx.light({
    name: 'snapBurst',
    at: 0.08,
    dur: 0.26,
    pos: [breakX, baseBreakY + 0.08],
    color: 'primary',
    radius: L * 0.8 + 1.0,
    intensity: keys([0, 0.3], [0.18, 1.15 * fx.intensity], [0.6, 0.45 * fx.intensity], [1, 0]),
  });

  // ---- 4. Crisp ice shards splintering off the snap point and falling under real downward gravity.
  if (shardCount > 0) {
    const shardSize: readonly [number, number] = pixel ? [0.055, 0.085] : flat ? [0.06, 0.095] : [0.072, 0.125];
    const shardSizeOver = flat
      ? keys([0, 0.58], [0.15, 1], [0.72, 0.56], [0.8, 0], [1, 0])
      : keys([0, 0.4], [0.14, 1], [0.72, 0.72], [1, 0]);
    fx.sprites({
      name: 'shards',
      sprite: 'shard',
      at: 0.11,
      count: shardCount * fx.intensity,
      emit: 0.12,
      life: [0.28, 0.5],
      from: {
        shape: 'line',
        from: [Math.max(-halfL * 0.75, breakX - L * 0.2), baseBreakY - 0.02],
        to: [Math.min(halfL * 0.75, breakX + L * 0.2), baseBreakY + 0.08],
      },
      dir: Math.PI * 0.5,
      spread: 2.6,
      speed: calm ? [0.5, 1.2] : [1.05, 2.55],
      gravity: 3.6,
      drag: 1.5,
      size: shardSize,
      aspect: [1.5, 2.5],
      rot: 'velocity',
      spin: calm ? 0 : [-6.5, 6.5],
      sizeOver: shardSizeOver,
      alphaOver: flat ? 1 : fade(0.06, 0.32),
      color: ['accent', 'primary', 'secondary'],
      glow: soft ? 0.82 : 0,
    });
  }

  // ---- 5. Airy cold rime frost mist puffs lifting around the curling spirals.
  if (mistCount > 0) {
    const mistSize: readonly [number, number] = pixel ? [0.105, 0.155] : flat ? [0.115, 0.185] : [0.19, 0.32];
    const mistSizeOver = flat
      ? keys([0, 0.48], [0.22, 1], [0.7, 0.52], [0.78, 0], [1, 0])
      : bump(0.28);
    fx.sprites({
      name: 'frostMist',
      sprite: 'puff',
      at: 0.13,
      count: mistCount * fx.intensity,
      emit: 0.28,
      life: [0.26, 0.44],
      from: {
        shape: 'box',
        w: L * 0.78,
        h: 0.36 + rise * 0.56,
        at: [breakX * 0.25, 0.4 + rise * 0.46],
      },
      dir: Math.PI * 0.5,
      spread: 1.55,
      speed: calm ? [0.16, 0.42] : [0.28, 0.82],
      gravity: -0.75,
      drag: 2.3,
      wobble: { amp: 0.08, freq: 2.0 },
      size: mistSize,
      sizeOver: mistSizeOver,
      rot: [0, TAU],
      spin: calm ? 0 : [-1.8, 1.8],
      alpha: soft ? 0.54 : 1,
      alphaOver: flat ? 1 : fade(0.14, 0.42),
      color: ['secondary', 'accent', 'primary'],
      glow: soft ? 0.24 : 0,
    });
  }

  // ---- 6. Crisp icy glints twinkling along the breaking strand and curling upward tips.
  const glintCount = Math.max(4, Math.round((7 + strandCount * 2.5) * fx.intensity));
  const glintSize: readonly [number, number] = pixel ? [0.055, 0.082] : [0.07, 0.115];
  const glintSizeOver = flat
    ? keys([0, 0.5], [0.22, 1], [0.7, 0.52], [0.78, 0], [1, 0])
    : bump(0.32);
  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    at: 0.06,
    count: glintCount,
    emit: 0.44,
    life: [0.22, 0.4],
    from: {
      shape: 'box',
      w: L * 0.8,
      h: 0.34 + rise * 0.7,
      at: [breakX * 0.25, 0.32 + rise * 0.46],
    },
    dir: Math.PI * 0.5,
    spread: 1.8,
    speed: calm ? [0.1, 0.28] : [0.18, 0.55],
    gravity: -0.35,
    drag: 2.0,
    size: glintSize,
    sizeOver: glintSizeOver,
    rot: pixel ? 0 : [0, TAU],
    spin: calm || pixel ? 0 : [-2.6, 2.6],
    alphaOver: flat ? 1 : bump(0.32),
    color: [hot('glints'), 'accent', 'primary'],
    glow: soft ? 0.92 : 0,
  });

  // ---- Sound and crisp tactile snap feel.
  if (!calm) {
    fx.feel({ at: 0.11, shake: 0.14 * k, zoom: 0.02 });
  }
  fx.sound('hit', { at: 0.1, pitch: 1.65, volume: 0.62 });
  fx.sound('sparkle', { at: 0.14, pitch: 1.38, volume: 0.55 });
  fx.sound('whoosh', { at: 0.18, pitch: 1.45, volume: 0.42 });
}

export default defineEffect({
  id: 'ice.breaking-frost-strand',
  title: 'Breaking frost strand',
  category: 'ice',
  use: 'A taut frost strand snaps in two and its broken ends recoil and curl upward into icy spirals, shedding crystalline shards and cold rime mist; place it where a frozen tether, ice seal or frost bond breaks.',
  find: {
    en: [
      'breaking frost strand curling up',
      'frost strand snap',
      'ice strand break',
      'frozen thread curl',
      'ice tether snap',
      'curling frost tendril',
      'frost filament coil',
      'snapping ice cord',
    ],
    zh: ['冰霜丝断裂卷起', '霜丝崩断', '寒冰细丝卷曲', '冰线断裂', '霜纹卷起'],
  },
  events: ['break.glass', 'shield.break', 'debuff.clear'],
  timing: 'once',
  duration: DURATION,
  extent: 1.85,
  center: [0, 0.25],
  // At length 4.0, rise 1.15, snapPoint +-0.32, and thickness 0.26, curling arcs and mist stay inside 2.55 units from center.
  extentMax: 2.55,
  kind: 'cord',
  objects: [],
  elemental: true,
  params: {
    length: {
      default: 2.8,
      min: 1.5,
      max: 4.0,
      about: 'Total span of the taut frost strand before it breaks, in units.',
    },
    thickness: {
      default: 0.155,
      min: 0.075,
      max: 0.26,
      about: 'Thickness of the frost strand and its crystalline rime sheath, in units.',
    },
    curlTurns: {
      default: 1.12,
      min: 0.5,
      max: 2.0,
      about: 'How many spiral turns each snapped frost end curls upward into.',
    },
    rise: {
      default: 0.55,
      min: 0.15,
      max: 1.15,
      about: 'How high the curling frost ends lift upward as they recoil, in units.',
    },
    snapPoint: {
      default: 0,
      min: -0.32,
      max: 0.32,
      about: 'Where along the strand the break happens, from left (-0.32) to right (0.32).',
    },
    strands: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Number of braided frost filaments snapping and curling together; rounded to a whole number.',
    },
    shards: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Crisp ice shards splintering off the break and tumbling downward; 0 for none.',
    },
    frostMist: {
      default: 10,
      min: 0,
      max: 28,
      about: 'Cold rime vapour puffs lifting from the breaking strand and curling coils; 0 for none.',
    },
  },
  variants: {
    glacier: {
      about: 'A heavy arctic ice break: three thick sapphire-and-cyan braided strands curling with dense shards and mist.',
      colors: ['#5ce1ff', '#1652a8', '#d4f7ff'],
      params: { length: 3.4, thickness: 0.22, strands: 3, shards: 26, frostMist: 22, curlTurns: 1.45 },
      shake: 1.4,
    },
    hoarfrost: {
      about: 'A delicate pale silver-mint frost filament curling into tight upward coils with soft mist and no sharp burst.',
      colors: ['#b8f5ec', '#5ea8b5', '#eefcff'],
      params: { length: 2.3, thickness: 0.09, strands: 1, curlTurns: 2.0, rise: 0.9, shards: 6, frostMist: 18 },
      parts: { snapBurst: { off: true } },
      speed: 0.85,
    },
    shatter: {
      about: 'A violent brittle ice snap: a wide taut strand breaking swiftly in a shower of sharp shards and strong recoil.',
      colors: ['#7cf0ff', '#1b73c9', '#fff6b8'],
      params: { length: 3.6, thickness: 0.16, curlTurns: 0.85, shards: 30, frostMist: 10 },
      speed: 1.3,
      shake: 1.6,
    },
    arcaneIce: {
      about: 'An enchanted violet-cyan frost tether snapping off-center into glowing spiral coils with diamond shards.',
      colors: ['#63e6ff', '#6a38d9', '#ff7cf5'],
      shapes: { shard: 'diamond' },
      glow: 1.35,
      params: { snapPoint: 0.24, curlTurns: 1.65, rise: 0.85, strands: 2, shards: 18 },
    },
    emberThread: {
      about: 'A heated golden-crimson filament snapping and curling sharply upward in glowing ash and warm vapour.',
      colors: ['#ff9429', '#b81d18', '#fff078'],
      params: { thickness: 0.15, curlTurns: 1.8, rise: 0.92, shards: 18, frostMist: 22 },
    },
    twineSnap: {
      about: 'A taut length of tan twine snaps and its loose fibres spring apart on both sides.',
      colors: ['#d39b56', '#653c22', '#bc8045'],
      params: { length: 3.4, thickness: 0.125, strands: 3, snapPoint: -0.16, curlTurns: 0.5, rise: 0.18, shards: 0, frostMist: 0 },
      parts: { snapBurst: { off: true }, glints: { off: true } },
      glow: 0,
      speed: 1.45,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
