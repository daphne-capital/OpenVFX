import { defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, ShapeSpec } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { forcePushWarp, forceWaveArc } from '../../shapes/force-push.ts';

type Param = 'range' | 'coneAngle' | 'waves' | 'waveWidth' | 'warpStrength' | 'streaks' | 'dust' | 'debris';

const DURATION = 0.5;
const WAVE_GAP = 0.08;

/** Compute a quad that encloses the wavefront arc from `startR` all the way out to `maxR` with generous border margin. */
function arcBounds(startR: number, maxR: number, width: number, halfAngle: number): { cx: number; hw: number; hh: number } {
  const pad = Math.max(0.36, width * 0.8);
  const cosA = Math.cos(halfAngle);
  const sinA = Math.sin(halfAngle);
  const xMin = Math.min(startR * Math.min(1, cosA), (startR - width) * Math.max(0, cosA)) - pad;
  const xMax = maxR + width * 0.25 + pad;
  const cx = 0.5 * (xMin + xMax);
  const hw = Math.max(0.5, 0.5 * (xMax - xMin));
  const hh = Math.max(0.5, maxR * sinA + pad);
  return { cx, hw, hh };
}

/** Shared builder for normal and reduced-motion plays. `calm` drops scene warps, camera shake and rapid surges. */
function buildPush(fx: Fx<Param>, calm: boolean): void {
  const range = fx.p.range;
  const coneAngle = fx.p.coneAngle;
  const halfAngle = coneAngle * 0.5;
  const waveCount = Math.max(1, Math.round(fx.p.waves));
  const waveWidth = fx.p.waveWidth;
  const warpStrength = fx.p.warpStrength;
  const streakCount = Math.max(0, Math.round(fx.p.streaks));
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const crisp = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const glowAmt = crisp ? 0 : 1;
  // Flat themes boost small sprites by chunk (~1.5..1.7); counter-scale puffs so floor dust stays airy, not a fireball.
  const dustScale = 1 / Math.sqrt(fx.look.chunk);

  // Rim prominence tracks warpStrength so turning up warpStrength visibly strengthens both the scene warp and fallback arcs.
  const strengthNorm = (warpStrength - 0.04) / (0.28 - 0.04);
  const rimBase = (0.065 + 0.095 * strengthNorm) * (crisp ? 1.15 : 1.05);

  // ---- 1. Origin impulse: compact palm/mind shove flash right at (0, 0) (0..0.14 s).
  const impEnd = 0.14;
  const impMaxR = Math.min(0.85, range * 0.26);
  const impRadius = (u: number): number => lerp(0.14, impMaxR, ease.outExpo(u));
  const impBox = arcBounds(0.14, impMaxR, waveWidth * 0.65, Math.min(halfAngle + 0.16, 1.08));
  fx.shape(forceWaveArc, {
    name: 'impulse',
    dur: impEnd,
    pos: [impBox.cx, 0],
    size: [impBox.hw, impBox.hh],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: crisp ? 0 : 0.95,
    alpha: 1,
    p: {
      centerX: impBox.cx,
      radius: impRadius,
      width: (u) => waveWidth * 0.62 * (1 - 0.68 * u),
      rim: (u) => rimBase * 1.25 * (1 - 0.55 * u),
      halfAngle: Math.min(halfAngle + 0.14, 1.02),
      crisp: crisp ? 1 : 0,
      vis: crisp ? keys([0, 1], [0.55, 0.9], [0.95, 0], [1, 0]) : keys([0, 1], [0.45, 0.8], [1, 0]),
    },
  });
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'impulse',
      dur: 0.12,
      pos: [0.22, 0],
      size: [0.5 * k, 0.65 * k],
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: fall(0.15, ease.out),
      p: { power: 1.9 },
    });
  }

  // ---- 2. Curved wavefronts (3 fronts 0.08 s apart by default) widening along +x into the cone.
  // When waveCount > 3, tighten spacing slightly so every front finishes cleanly before 0.48 s.
  const gap = waveCount > 1 ? Math.min(WAVE_GAP, 0.22 / (waveCount - 1)) : 0;
  for (let i = 0; i < waveCount; i += 1) {
    const startAt = i * gap;
    const dur = Math.max(0.18, Math.min(0.29, DURATION - 0.03 - startAt));
    const share = waveCount > 1 ? i / (waveCount - 1) : 0;
    const frontScale = 1 - 0.14 * share;
    const maxR = range * (0.98 - 0.08 * share);
    const startR = 0.24 + 0.06 * i;
    const radCurve = calm
      ? (u: number): number => lerp(startR, maxR * 0.86, ease.out(u))
      : (u: number): number => lerp(startR, maxR, ease.outCubic(u));
    const wPeak = waveWidth * 1.22 * frontScale * (0.86 + 0.28 * strengthNorm);
    const widthCurve = (u: number): number => wPeak * lerp(0.55, 1.15, ease.out(u)) * (1 - 0.22 * u);
    const rimCurve = (u: number): number => rimBase * frontScale * lerp(1.18, 0.48, u);
    const visCurve = crisp
      ? keys([0, 0.88], [0.16, 1], [0.66, 0.85], [0.92, 0], [1, 0])
      : calm
        ? keys([0, 0], [0.12, 0.88 * frontScale], [0.6, 0.72 * frontScale], [1, 0])
        : keys([0, 0], [0.1, 0.96 * frontScale], [0.58, 0.78 * frontScale], [1, 0]);

    const box = arcBounds(startR, maxR, wPeak * 1.15, halfAngle);
    const fallbackSpec: ShapeSpec = {
      name: 'waves',
      at: startAt,
      dur,
      pos: [box.cx, 0],
      size: [box.hw, box.hh],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: crisp ? 0 : 0.95,
      alpha: 1,
      p: {
        centerX: box.cx,
        radius: radCurve,
        width: widthCurve,
        rim: rimCurve,
        halfAngle,
        crisp: crisp ? 1 : 0,
        vis: visCurve,
      },
    };

    if (calm) {
      fx.shape(forceWaveArc, fallbackSpec);
    } else {
      fx.post(forcePushWarp, {
        name: 'waves',
        anchored: true,
        at: startAt,
        dur,
        color: 'primary',
        color2: 'secondary',
        color3: 'accent',
        alpha: keys([0, 0], [0.1, 1], [0.62, 0.78], [1, 0]),
        p: {
          radius: radCurve,
          width: (u) => wPeak * lerp(0.68, 1.15, u),
          halfAngle,
          strength: warpStrength * frontScale * k,
        },
        fallback: { shape: forceWaveArc, spec: fallbackSpec },
      });
    }
  }

  // ---- 3. Air-shear streaks: sleek directional ribbons racing inside the cone along +x.
  if (streakCount > 0) {
    const ribbonCount = calm ? Math.max(1, Math.ceil(streakCount * 0.5)) : streakCount;
    for (let i = 0; i < ribbonCount; i += 1) {
      const frac = ribbonCount === 1 ? 0 : (i / (ribbonCount - 1)) * 2 - 1;
      const jitter = (fx.rand.next() - 0.5) * 0.12;
      const ang = (frac * 0.76 + jitter) * halfAngle;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const r0 = 0.28 + fx.rand.next() * 0.35;
      const r1 = range * (0.8 + fx.rand.next() * 0.16);
      const atT = 0.02 + (i % 3) * 0.055;
      const dur = Math.min(0.27, DURATION - 0.05 - atT);
      const peakW = (0.048 + 0.032 * (1 - Math.abs(frac))) * (crisp ? 1.55 : 1);
      // Alternate outer/inner roles so primary, secondary and accent all read cleanly along the cone.
      const palette = Math.abs(frac) > 0.45
        ? (['secondary', 'secondary', 'accent', 'core'] as const)
        : (['secondary', 'secondary', 'primary', 'accent'] as const);
      fx.ribbon({
        name: 'streaks',
        at: atT,
        dur,
        path: (s, u) => {
          const dist = lerp(r0, r1, s);
          const bend = Math.sin(s * Math.PI) * frac * 0.07 * range * (0.6 + 0.4 * u);
          return [cosA * dist - sinA * bend, sinA * dist + cosA * bend];
        },
        head: ramp(0.05, 1, calm ? ease.out : ease.outQuint),
        tail: keys([0, 0], [0.22, 0.04], [0.9, 1], [1, 1]),
        width: keys([0, peakW], [0.45, peakW * 0.85], [0.88, 0], [1, 0]),
        color: palette,
        alpha: crisp ? 1 : keys([0, 0.85], [0.55, 0.7], [1, 0]),
        glow: crisp ? 0 : 0.85,
        segments: 16,
      });
    }
  }

  // ---- 4. Swept floor dust: small airy dust wisps lifted from the floor band and swept along +x with the waves.
  if (fx.p.dust >= 1) {
    const floorY = -Math.min(0.75, range * Math.sin(halfAngle) * 0.36);
    const dustSpanY = Math.max(0.24, range * Math.sin(halfAngle) * 0.36);
    const dustSpeed = range * (calm ? 1.2 : 2.1);
    fx.sprites({
      name: 'dust',
      sprite: 'puff',
      at: 0.04,
      count: fx.p.dust * n,
      emit: 0.16,
      life: [0.18, 0.28],
      from: { shape: 'box', w: range * 0.52, h: dustSpanY, at: [range * 0.36, floorY] },
      dir: 0.14,
      spread: coneAngle * 0.55,
      speed: [dustSpeed * 0.5, dustSpeed],
      drag: 3.4,
      // Buoyant negative gravity lifts swept floor dust gently upward while obeying Styling.gravity and Styling.wind.
      gravity: calm ? -0.9 : -1.8,
      size: [0.095 * dustScale, 0.165 * dustScale],
      sizeOver: crisp
        ? keys([0, 0.4], [0.22, 1], [0.7, 0.78], [0.94, 0], [1, 0])
        : keys([0, 0.35], [0.22, 1], [0.75, 1.15], [1, 0.25]),
      rot: [0, 6.28],
      spin: [-2.2, 2.2],
      color: ['secondary', 'secondary', 'primary'],
      alpha: crisp ? 1 : 0.72,
      alphaOver: crisp ? keys([0, 1], [0.92, 1], [1, 0]) : fade(0.12, 0.45),
      glow: crisp ? 0 : 0.48,
    });
  }

  // ---- 5. Swept floor bits & kinetic flecks: small shards tumbling off the floor under real gravity + crisp air flecks.
  if (fx.p.debris >= 1) {
    const floorY = -Math.min(0.65, range * Math.sin(halfAngle) * 0.32);
    const debSpanY = Math.max(0.24, range * Math.sin(halfAngle) * 0.42);
    const shardSpeed = range * (calm ? 1.25 : 2.35);
    fx.sprites({
      name: 'debris',
      sprite: 'shard',
      at: 0.02,
      count: fx.p.debris * 0.6 * n,
      emit: 0.15,
      life: [0.2, 0.3],
      from: { shape: 'box', w: range * 0.48, h: debSpanY, at: [range * 0.34, floorY] },
      dir: 0.24,
      spread: coneAngle * 0.62,
      speed: [shardSpeed * 0.55, shardSpeed],
      drag: 2.8,
      // Real downward gravity arcs kicked-up pebbles back down to the floor (and bounces on Styling.floor).
      gravity: calm ? 3.4 : 6.4,
      size: [0.055, 0.105],
      aspect: [1.3, 2.2],
      spin: [-6, 6],
      sizeOver: pix ? keys([0, 0.7], [0.18, 1], [0.78, 0.75], [1, 0]) : keys([0, 0.5], [0.15, 1], [0.75, 0.82], [1, 0]),
      alphaOver: crisp ? keys([0, 1], [0.92, 1], [1, 0]) : fall(0.55),
      color: ['core', 'accent', 'accent'],
      glow: glowAmt * 0.75,
    });

    // Fast compressed-air flecks zipping along the widening cone.
    const fleckSpeed = range * (calm ? 1.35 : 2.7);
    fx.sprites({
      name: 'debris',
      sprite: 'spark',
      at: 0.01,
      count: fx.p.debris * 0.5 * n,
      emit: 0.16,
      life: [0.15, 0.26],
      from: { shape: 'arc', r: 0.3, a0: -halfAngle * 0.9, a1: halfAngle * 0.9 },
      dir: 0,
      spread: coneAngle * 0.84,
      speed: [fleckSpeed * 0.6, fleckSpeed],
      drag: 3.4,
      gravity: 1.4,
      size: [0.045, 0.08],
      aspect: [2.2, 3.8],
      sizeOver: keys([0, 0.6], [0.2, 1], [0.78, 0.65], [1, 0]),
      alphaOver: crisp ? keys([0, 1], [0.9, 1], [1, 0]) : fall(0.5),
      color: ['core', 'accent', 'primary'],
      glow: glowAmt,
    });
  }

  // ---- 6. Light, camera feel and deep whump sound.
  fx.light({
    name: 'light',
    dur: 0.36,
    pos: [range * 0.35, 0],
    color: 'primary',
    intensity: calm ? keys([0, 0], [0.22, 0.9], [1, 0]) : keys([0, 1.5], [0.25, 1.1], [1, 0]),
    radius: range * 1.5,
  });

  fx.feel(calm ? { hitstop: 25 } : { shake: 0.32, zoom: 0.04, hitstop: 30 });
  fx.sound('heavy', { at: 0, pitch: 0.62, volume: 0.95 });
  fx.sound('whoosh', { at: 0.03, pitch: 0.72, volume: 0.75 });
}

export default defineEffect({
  id: 'energy.force-push',
  title: 'Force push',
  category: 'energy',
  use: 'An unseen kinetic shove pushes targets along +x in a cone: a mind push, palm strike or gravity shove. Place it on the caster facing the target.',
  find: {
    en: ['force push', 'telekinetic shove', 'mind push', 'palm strike', 'gravity push', 'air wave', 'knockback cone', 'kinetic push'],
    zh: ['原力推击', '念力冲击', '推掌', '斥力波', '重力推击', '冲击锥'],
  },
  events: ['charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  center: [1.6, 0],
  // At range 5, coneAngle 1.9, waveWidth 0.65, all wavefronts and swept debris stay within 5.5 units of center [1.6, 0].
  extentMax: 5.5,
  elemental: true,
  needs: ['scene-image'],
  params: {
    range: { default: 3.2, min: 1.6, max: 5, about: 'How far the wavefronts and swept floor debris travel along +x, in units.' },
    coneAngle: { default: 1.15, min: 0.45, max: 1.9, about: 'Angular width of the push cone in radians: 0.45 is a tight shove, 1.9 a broad sweep.' },
    waves: { default: 3, min: 1, max: 5, about: 'Number of curved wavefronts launched 0.08 s apart; rounded to a whole number.' },
    waveWidth: { default: 0.36, min: 0.16, max: 0.65, about: 'Thickness of each curved wavefront band and its trailing air wake, in units.' },
    warpStrength: { default: 0.14, min: 0.04, max: 0.28, about: 'Strength of the air refraction warp and prominence of the leading wavefront rim.' },
    streaks: { default: 4, min: 0, max: 7, about: 'Number of directional air-shear ribbons racing along the cone; 0 for none. Rounded to a whole number.' },
    dust: { default: 14, min: 0, max: 32, about: 'Number of floor dust puffs kicked up and swept forward along the cone; 0 for none.' },
    debris: { default: 18, min: 0, max: 42, about: 'Number of small floor bits and kinetic flecks swept along the cone; 0 for none.' },
  },
  variants: {
    psychic: {
      about: 'A telekinetic mind push: five tight violet-magenta ripples with crisp air streaks and no floor dust.',
      colors: ['#c06bff', '#4b1fa8', '#ff6de8'],
      params: { waves: 5, coneAngle: 1.0, waveWidth: 0.26, dust: 0, streaks: 6 },
    },
    gravity: {
      about: 'A heavy gravity shove: slow, broad deep-indigo wavefronts sweeping thick floor dust and heavy debris.',
      colors: ['#4b7bff', '#1a277a', '#66f0ff'],
      speed: 0.78,
      params: { coneAngle: 1.75, range: 4.0, waveWidth: 0.56, dust: 28, debris: 34 },
    },
    palm: {
      about: 'A focused martial-arts palm strike: a single fast, narrow golden wavefront with fierce streaks and kicked-up bits.',
      colors: ['#ffbe42', '#b84b14', '#fff2a6'],
      speed: 1.25,
      params: { coneAngle: 0.55, range: 2.6, waves: 1, waveWidth: 0.48, streaks: 6, debris: 30 },
    },
    sonic: {
      about: 'A sharp supersonic blast: narrow pale-cyan wavefronts reaching far with dense shear lines and sparse dust.',
      colors: ['#70f0ff', '#1670b8', '#e6ffff'],
      speed: 1.2,
      params: { range: 4.5, coneAngle: 0.7, waves: 4, waveWidth: 0.22, streaks: 7, dust: 4 },
    },
    tremor: {
      about: 'A low ground-hugging heave: earthy amber push kicking up a heavy wave of dust and rubble with no origin flash.',
      colors: ['#e0a15c', '#6e4526', '#ffe08a'],
      params: { range: 3.4, coneAngle: 1.5, waves: 2, dust: 30, debris: 40, streaks: 2 },
      parts: { impulse: { off: true } },
    },
  },
  build(fx) {
    buildPush(fx, false);
  },
  reduced(fx) {
    buildPush(fx, true);
  },
});
