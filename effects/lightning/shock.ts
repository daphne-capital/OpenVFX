import { clamp01, defineEffect, ease, fade, fall, hash01, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { shockBody } from '../../shapes/shock.ts';

type Param = 'duration' | 'arcs' | 'bodyHeight' | 'bodyWidth' | 'jag' | 'groundArcs' | 'sparks' | 'smoke';

/** Total effect length: holds up to 0.65 s of active shock plus a crisp trailing puff of smoke from the top. */
const TOTAL_DUR = 0.9;

/** Point on the target's upright capsule outline at angle `a`, centred vertically at `midY`. */
function outlinePoint(a: number, w: number, h: number, midY: number): Vec2 {
  const halfH = h * 0.46;
  return [Math.cos(a) * w, midY + Math.sin(a) * halfH];
}

/** Piecewise-linear sharp angular zigzag in -1..1 for genuine jagged lightning kinks. */
function zigzag(s: number, kinks: number, seed: number): number {
  const x = s * kinks;
  const i = Math.floor(x);
  const f = x - i;
  const a = hash01(i, seed) * 2 - 1;
  const b = hash01(i + 1, seed) * 2 - 1;
  return a + (b - a) * f;
}

/**
 * Shared builder for normal and reduced-motion (`calm`) versions so both stay in sync.
 * In `calm`, the body lights with one steady swell (no flicker), arcs hold smooth shapes with no mid-arc jump,
 * and camera shake/zoom are omitted.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const shockDur = fx.p.duration;
  const H = fx.p.bodyHeight;
  const W = fx.p.bodyWidth;
  const midY = H * 0.52;
  const jag = fx.p.jag * (calm ? 0.3 : 1);
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();

  // ---- 1. Electrified body silhouette: broken crackling outline lighting the target with at most two smooth surges
  // (well under the 3 Hz flash limit), thinning cleanly to zero at the end of `shockDur`.
  const bodyPulse = calm
    ? keys([0, 0.3], [0.22, 0.85], [0.76, 0.7], [1, 0])
    : keys([0, 0.5], [0.14, 1.0], [0.45, 0.38], [0.74, 0.95], [0.88, 0.42], [1, 0]);
  // Fit the capsule to the same half-axes as the arcs. The segment changes the curvature
  // of the ends, never the height of the silhouette.
  const capSeg = Math.max(0.04, Math.min(0.26, 0.36 - 0.46 * W / H));
  const capRad = 0.62 - capSeg;
  const quadW = 0.88 * W / capRad;
  const quadH = 0.46 * H / (capRad + capSeg);

  fx.shape(shockBody, {
    name: 'bodyGlow', dur: shockDur, pos: [0, midY], size: [quadW, quadH],
    color: 'primary', color2: fx.recoloured('bodyGlow') ? 'accent' : 'core', color3: 'secondary',
    glow: soft ? 0.85 : 0.15,
    alpha: flat ? 1 : fall(0.84),
    p: {
      rad: capRad,
      seg: capSeg,
      pulse: bodyPulse,
      jag: calm ? 0.15 : Math.min(1, 0.3 + fx.p.jag * 1.6),
      solid: flat ? 1 : 0,
      phase,
    },
  });

  // ---- 2. Crawling body arcs: razor-jagged lightning lines crawling and jumping around the target's outline.
  // First arcs fire right at t = 0 so the impact frame already crackles with electricity.
  const arcTotal = Math.max(2, Math.round(fx.p.arcs));
  const jumps = calm ? 1 : 2;
  const ribbonW = (0.068 + 0.036 * k) * Math.pow(chunk, 0.42) * (soft ? 1.15 : 1);
  const arcWidthCurve = (u: number): number => {
    const env = u < 0.15 ? 0.5 + 0.5 * (u / 0.15) : u < 0.72 ? 1 : 1 - ease.in((u - 0.72) / 0.28);
    return ribbonW * env;
  };

  for (let i = 0; i < arcTotal; i += 1) {
    for (let j = 0; j < jumps; j += 1) {
      const dur = Math.min(shockDur * 0.48, Math.max(0.12, shockDur * fx.rand.range(0.3, 0.44)));
      // First 2 arcs begin at t = 0; remaining arcs stagger smoothly across the full shock window.
      const idx = j * arcTotal + i;
      const totalSlots = arcTotal * jumps;
      const rawAt = idx < 2 ? 0 : ((idx - 1) / Math.max(1, totalSlots - 1)) * Math.max(0.01, shockDur - dur);
      const at = Math.max(0, Math.min(shockDur - dur, rawAt + (idx < 2 ? 0 : fx.rand.range(-0.02, 0.02))));

      const a0 = fx.rand.angle();
      const span = fx.rand.sign() * fx.rand.range(1.2, 2.8);
      const a1 = a0 + span;
      const cross = fx.rand.next() < 0.48;
      const arcSeed = fx.rand.int(10000);
      const p0 = outlinePoint(a0, W * fx.rand.range(0.86, 1.08), H, midY);
      const p1 = outlinePoint(a1, W * fx.rand.range(0.86, 1.08), H, midY);

      const instant = idx < 2;
      fx.ribbon({
        name: 'arcs', at, dur, segments: 12,
        head: (u) => (instant ? 0.55 + 0.45 * ease.outExpo(clamp01(u / 0.18)) : ease.outExpo(clamp01(u / 0.22))),
        tail: (u) => (u < 0.66 ? 0 : ease.in((u - 0.66) / 0.34)),
        width: arcWidthCurve,
        taper: (s) => 0.32 + 0.68 * Math.sin(s * Math.PI),
        color: fx.recoloured('arcs') ? ['accent', 'secondary', 'accent']
          : j === 0 ? ['core', 'primary', 'core'] : ['primary', 'core', 'accent'],
        alpha: flat ? 1 : fall(0.75),
        glow: soft ? 1 : 0.25,
        path: (s, u) => {
          let bx: number;
          let by: number;
          if (cross) {
            bx = p0[0] + (p1[0] - p0[0]) * s;
            by = p0[1] + (p1[1] - p0[1]) * s;
          } else {
            const ang = a0 + span * s;
            const out = outlinePoint(ang, W * (0.94 + 0.14 * Math.sin(s * Math.PI)), H, midY);
            bx = out[0];
            by = out[1];
          }
          const dx = p1[0] - p0[0];
          const dy = p1[1] - p0[1];
          const len = Math.max(0.15, Math.hypot(dx, dy));
          const nx = -dy / len;
          const ny = dx / len;
          const jumpStep = calm ? 0 : Math.floor(u * 2.2) * 37;
          const kink = zigzag(s, 7, arcSeed + jumpStep) * jag * Math.sin(s * Math.PI);
          return [bx + nx * kink, by + ny * kink];
        },
      });
    }
  }

  // ---- 3. Ground arcs: jagged bolts jumping down from the lower body to the floor with crisp floor spark bursts.
  const gCount = fx.p.groundArcs > 0 ? Math.max(1, Math.round(fx.p.groundArcs)) : 0;
  for (let i = 0; i < gCount; i += 1) {
    const gDur = Math.min(shockDur * 0.45, Math.max(0.12, shockDur * 0.34));
    const gAt = ((i + 0.25) / (gCount + 0.5)) * Math.max(0.02, shockDur - gDur * 0.7);
    const side = i % 2 === 0 ? 1 : -1;
    const startX = side * W * fx.rand.range(0.35, 0.85);
    const startY = H * fx.rand.range(0.26, 0.56);
    const endX = side * (W * 0.72 + fx.rand.range(0.25, 0.75) * Math.sqrt(H));
    const endY = 0.02;
    const gSeed = fx.rand.int(10000);

    fx.ribbon({
      name: 'groundArcs', at: gAt, dur: gDur, segments: 10,
      head: (u) => ease.outExpo(clamp01(u / 0.22)),
      tail: (u) => (u < 0.62 ? 0 : ease.in((u - 0.62) / 0.38)),
      width: (u) => ribbonW * 0.94 * (u < 0.7 ? 1 : 1 - ease.in((u - 0.7) / 0.3)),
      taper: (s) => 0.38 + 0.62 * (1 - s * 0.4),
      color: fx.recoloured('groundArcs') ? ['secondary', 'accent', 'primary'] : ['core', 'primary', 'core'],
      alpha: flat ? 1 : fall(0.72),
      glow: soft ? 1 : 0.25,
      path: (s, u) => {
        const bx = startX + (endX - startX) * s;
        const by = startY + (endY - startY) * s;
        const jumpStep = calm ? 0 : Math.floor(u * 2) * 29;
        const kink = zigzag(s, 6, gSeed + jumpStep) * (jag * 0.95) * Math.sin(s * Math.PI);
        return [bx + kink, by + Math.abs(kink) * 0.22];
      },
    });

    // Crisp contact star on the floor where the grounding bolt hits (shrinks cleanly to 0).
    const popSize = (0.2 + 0.14 * k) * Math.sqrt(W);
    fx.shape(burst, {
      name: 'groundArcs', at: gAt + gDur * 0.14, dur: Math.min(0.13, gDur * 0.9),
      pos: [endX, 0.04], rot: fx.rand.angle(),
      size: (u) => popSize * (u < 0.28 ? 0.35 + 0.65 * ease.outExpo(u / 0.28) : 1 - ease.in((u - 0.28) / 0.72)),
      color: 'primary', color2: 'core', glow: soft ? 1 : 0.3,
      alpha: flat ? 1 : fall(0.45),
      p: { spikes: 6, sharp: 2.3, inner: ramp(0.28, 0.08), jitter: 0.5 },
    });

    // Spark burst kicking upward off the floor contact point under real gravity.
    if (fx.p.sparks >= 4) {
      fx.sprites({
        name: 'sparks', at: gAt + gDur * 0.14, sprite: 'spark',
        count: Math.max(3, Math.round(fx.p.sparks * 0.28)) * n, emit: 0.02, life: [0.16, 0.3],
        from: { shape: 'point', at: [endX, 0.04] },
        dir: Math.PI / 2, spread: 2.2, speed: calm ? [1.0, 2.2] : [2.0, 4.6],
        drag: 2.6, gravity: 11.5,
        size: [0.05, 0.085], aspect: pixel ? [1.25, 2.0] : [2.2, 4.2],
        sizeOver: fall(0.35, ease.out), alphaOver: flat ? 1 : fall(0.48),
        color: ['core', 'primary', 'accent'], glow: soft ? 1 : 0.2,
      });
    }
  }

  // ---- 4. Small falling sparks shed around the shocked body over `shockDur`.
  fx.sprites({
    name: 'sparks', at: 0.02, sprite: 'spark',
    count: fx.p.sparks * n, emit: shockDur * 0.85, life: [0.2, 0.36],
    from: { shape: 'box', w: W * 1.45, h: H * 0.88, at: [0, midY] },
    dir: Math.PI / 2, spread: 3.6, speed: calm ? [0.45, 1.3] : [1.0, 2.6],
    drag: 1.8, gravity: 11.0,
    size: [0.05, 0.09], aspect: pixel ? [1.25, 1.9] : [2.2, 4.0],
    sizeOver: keys([0, 0.8], [0.18, 1], [0.68, 0.85], [1, 0]),
    alphaOver: flat ? 1 : fall(0.5),
    color: ['core', 'primary', 'accent'], glow: soft ? 1 : 0.2,
  });

  // ---- 5. Puff of smoke rising from the top of the target as the shock ends (real buoyant negative gravity).
  if (fx.p.smoke > 0) {
    const smokeAt = shockDur * 0.8;
    const smokeEmit = 0.08;
    const maxSmokeLife = Math.max(0.18, Math.min(0.36, TOTAL_DUR - smokeAt - smokeEmit - 0.04));
    const minSmokeLife = Math.max(0.14, maxSmokeLife * 0.68);
    const smokeScale = (0.24 + 0.1 * Math.sqrt(H)) * (soft ? 1.38 : pixel ? 0.68 : 0.8) / Math.pow(chunk, 0.55);
    fx.sprites({
      name: 'smoke', at: smokeAt, sprite: 'puff',
      count: fx.p.smoke * n, emit: smokeEmit, life: [minSmokeLife, maxSmokeLife],
      from: { shape: 'disc', r: W * 0.36, at: [0, H * 0.96] },
      dir: Math.PI / 2, spread: 0.95, speed: calm ? [0.45, 0.95] : [0.75, 1.5],
      drag: 1.9, gravity: -2.6, wobble: { amp: 0.07, freq: 2.2 },
      size: [0.68 * smokeScale, 1.2 * smokeScale],
      sizeOver: keys([0, 0.3], [0.24, 1.08], [0.68, 0.95], [1, 0]),
      rot: [0, TAU], spin: [-1.4, 1.4],
      alpha: soft ? 0.72 : 0.92,
      alphaOver: flat ? 1 : fade(0.14, 0.48),
      color: ['primary', 'secondary', fx.recoloured('smoke') ? 'secondary' : 'dark'], glow: 0,
    });
  }

  // ---- 6. Flickering electric light, camera feel and crisp zap sounds.
  fx.light({
    name: 'light', dur: shockDur, pos: [0, midY], color: 'primary',
    intensity: (u) => 2.2 * k * bodyPulse(u),
    radius: H * 1.8 + 1.5,
  });

  fx.feel(calm ? { at: 0, hitstop: 30 } : { at: 0, shake: 0.25, hitstop: 40, zoom: 0.015 });
  fx.sound('zap', { at: 0, pitch: 1.15, volume: 0.9 });
  if (!calm && shockDur >= 0.3) {
    fx.sound('zap', { at: shockDur * 0.56, pitch: 1.38, volume: 0.65 });
  }
  fx.sound('sparkle', { at: shockDur * 0.24, pitch: 1.65, volume: 0.45 });
}

export default defineEffect({
  id: 'lightning.shock',
  title: 'Electric shock',
  category: 'lightning',
  use: 'A character or object is zapped: bright jagged arcs crawl and jump over the target outline, a few bolts ground to the floor with spark bursts, small sparks fall, and a puff of smoke rises from the top. Place it at the target\'s feet.',
  find: {
    en: ['electric shock', 'shock', 'zap', 'electrocuted', 'taser', 'stun shock', 'lightning hit', 'static shock', 'jolt'],
    zh: ['电击', '触电', '电弧', '麻痹', '电流', '电击受击'],
  },
  events: ['hit.light', 'strike.lightning'],
  timing: 'once',
  duration: TOTAL_DUR,
  extent: 1.75,
  // Origin sits at the target's feet on the floor; body and trailing top smoke rise above it.
  center: [0, 0.92],
  // With bodyHeight 2.6, bodyWidth 1.3, jag 0.45, groundArcs 6 and smoke 18 all at max.
  extentMax: 3.3,
  elemental: true,
  params: {
    duration: {
      default: 0.5, min: 0.2, max: 0.65,
      about: 'Seconds the electric arcs crawl over the body before the smoke rises; 0.5 is a crisp zap.',
    },
    arcs: {
      default: 6, min: 2, max: 12,
      about: 'How many jagged electric arcs crawl and jump around the target outline; rounded to a whole number.',
    },
    bodyHeight: {
      default: 1.5, min: 0.7, max: 2.6,
      about: 'Height of the shocked target from feet to head in units; 1.5 suits a standing character.',
    },
    bodyWidth: {
      default: 0.65, min: 0.3, max: 1.3,
      about: 'Half-width of the target outline the arcs wrap around, in units.',
    },
    jag: {
      default: 0.22, min: 0.06, max: 0.45,
      about: 'How sharply the crawling lightning lines zig and zag: 0.06 smooth arcs, 0.45 wild forked bolts.',
    },
    groundArcs: {
      default: 3, min: 0, max: 6,
      about: 'How many arcs jump down from the body to the floor with spark bursts; 0 keeps the shock on the body.',
    },
    sparks: {
      default: 20, min: 4, max: 44,
      about: 'How many small electric sparks shed off the body and floor strikes.',
    },
    smoke: {
      default: 8, min: 0, max: 18,
      about: 'Size and density of the puff of smoke rising from the top as the shock ends; 0 skips smoke.',
    },
  },
  variants: {
    taser: {
      about: 'A quick stun jolt: tight blue-white arcs hugging a compact body with rapid sparks and minimal smoke.',
      colors: ['#7ce8ff', '#2a5cff', '#ffffff'],
      params: { duration: 0.3, arcs: 5, bodyHeight: 1.25, groundArcs: 1, smoke: 3 },
      pitch: 1.35, shake: 0.7,
    },
    highVoltage: {
      about: 'A lethal high-voltage surge: blinding gold arcs, six heavy floor discharges and a thick billow of smoke.',
      colors: ['#ffe84a', '#ff8c1a', '#fffbe0'],
      params: { duration: 0.62, arcs: 11, jag: 0.38, groundArcs: 6, sparks: 40, smoke: 15 },
      shake: 1.7, pitch: 0.82,
    },
    arcPlasma: {
      about: 'A magenta-violet plasma shock: wildly jagged energy filaments crackling over a large target with no smoke.',
      colors: ['#ff4fd8', '#6b2cff', '#d4f8ff'],
      params: { bodyHeight: 2.1, bodyWidth: 1.0, arcs: 9, jag: 0.4, smoke: 0 },
      parts: { smoke: { off: true } },
    },
    overload: {
      about: 'A machine short-circuit: cyan-orange sparks pouring off a broad frame with heavy grounding bolts and thick smoke.',
      colors: ['#3cf0ff', '#ff7a29', '#fff3a8'],
      params: { bodyWidth: 1.1, bodyHeight: 1.35, groundArcs: 5, sparks: 38, smoke: 16 },
      pitch: 0.9,
    },
    staticJolt: {
      about: 'A tiny static shock: a brief, calm flicker with three thin arcs, no ground bolts and no camera shake.',
      params: { duration: 0.25, arcs: 3, jag: 0.12, groundArcs: 0, sparks: 8, smoke: 2 },
      parts: { groundArcs: { off: true } }, shake: 0, hitstop: 0, volume: 0.55,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
