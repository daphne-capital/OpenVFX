import { defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { strobePose, takeoffStamp } from '../../shapes/jump-stroboscopic-jump-sequence.ts';

type Param =
  | 'copyGap'
  | 'arcHeight'
  | 'fadeSlowness'
  | 'copies'
  | 'copySize'
  | 'trailWidth'
  | 'sandPuffs'
  | 'ticks'
  | 'sparks';

const DURATION = 0.9;
// All layers finish by this share of DURATION so stepped themes (12 fps pixel, 15 fps toon) end completely clean.
const END_SHARE = 0.86;

/** Parabolic long-jump trajectory point at progress `t` in 0..1. Starts at takeoff (0, 0.3), peaks near t = 0.7. */
function jumpPos(t: number, span: number, height: number): [number, number] {
  const s = t * 0.72;
  return [span * t, 0.3 + height * (4 * s * (1 - s))];
}

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function buildJump(fx: Fx<Param>, calm: boolean): void {
  const { copyGap, arcHeight, fadeSlowness, copySize, trailWidth } = fx.p;
  const count = Math.round(fx.p.copies);
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const px = fx.look.theme.pixel;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const span = Math.max(0.85, (count - 1) * copyGap);
  const endTime = DURATION * END_SHARE;
  // Stamp copies rapidly enough that the full stroboscopic chain overlaps visibly in midair before fading front-to-back.
  const chainBirth = Math.min(0.36, 0.08 + (count - 1) * 0.055);
  const stepTime = count > 1 ? chainBirth / (count - 1) : 0;

  // 1. Ground takeoff plank & launch chevron ring sitting cleanly under the launch foot at the origin.
  const takeoffDur = Math.min(0.44, 0.32 * fadeSlowness);
  fx.shape(takeoffStamp, {
    name: 'takeoff',
    space: 'ground',
    pos: [0, -0.06],
    dur: takeoffDur,
    size: 0.86 * (0.88 + 0.12 * k),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.65 : 0.1,
    alpha: flat ? 1 : keys([0, 1], [0.5, 0.85], [0.92, 0]),
    p: {
      radius: ramp(0.18, 0.72, ease.outCubic),
      width: (u) => {
        const w = 0.11 * (flat ? Math.min(1.4, fx.look.chunk) : 1) * (1 - ease.in(Math.min(1, u / 0.88)));
        return flat && w < 0.022 ? 0 : Math.max(0, w);
      },
      shrink: (u) => {
        const s = 1 - ease.in(Math.min(1, Math.max(0, (u - 0.35) / 0.55)));
        return flat && s < 0.32 ? 0 : Math.max(0, s);
      },
      px,
    },
  });

  // 2. Luminous stroboscopic trajectory arc ribbon sweeping just beneath the rising jumper copies.
  const arcDur = Math.min(endTime - 0.02, Math.max(0.48, chainBirth + 0.4 * fadeSlowness));
  const arcHead = calm ? 1 : ramp(0.05, 1, ease.outCubic);
  const arcTail = calm ? 0 : keys([0, 0], [0.42, 0], [0.9, 1]);
  const arcW = trailWidth * (0.86 + 0.14 * k);
  fx.ribbon({
    name: 'arcTrail',
    dur: arcDur,
    path: (s) => {
      const [pxPos, pyPos] = jumpPos(s, span, arcHeight);
      return [pxPos, pyPos - 0.16];
    },
    head: arcHead,
    tail: arcTail,
    width: keys([0, arcW * 0.9], [0.22, arcW], [0.64, arcW * 0.72], [0.88, 0]),
    taper: (s) => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI) ** 0.55,
    color: own('arcTrail') ? ['secondary', 'primary', 'primary'] : soft ? ['secondary', 'accent', 'primary'] : 'accent',
    alpha: flat ? 1 : fall(0.7),
    glow: soft ? 0.78 : 0.12,
    segments: 26,
  });

  // 3. Stroboscopic chain of bold frozen jumper copies overlapping along the rising parabolic arc.
  const baseCopyLife = 0.56 * fadeSlowness;
  const quadSize = copySize * (0.88 + 0.12 * k);
  for (let i = 0; i < count; i += 1) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const [x, y] = jumpPos(t, span, arcHeight);
    const at = calm ? t * 0.1 : i * stepTime;
    const maxAvail = Math.max(0.24, endTime - at);
    const dur = Math.min(maxAvail, Math.max(0.28, baseCopyLife));
    // Athletic upright pitch: leans slightly forward on push-off, levels smoothly at the apex.
    const lean = lerp(0.22, -0.04, t) + fx.rand.range(-0.035, 0.035);
    const isLatest = i === count - 1;
    const alt = i % 2 === 1;
    const bodyRole: Role = own('copies') ? (alt ? 'secondary' : 'primary') : alt ? 'secondary' : 'primary';
    const rimRole: Role = isLatest && !own('copies') ? hot('copies') : 'accent';
    const stripeRole: Role = alt ? 'primary' : 'secondary';
    fx.shape(strobePose, {
      name: 'copies',
      at,
      dur,
      pos: [x, y],
      size: (u) => {
        const pop = calm ? 1 : u < 0.12 ? 0.82 + 0.18 * ease.outBack(u / 0.12) : 1;
        return quadSize * pop;
      },
      color: bodyRole,
      color2: rimRole,
      color3: stripeRole,
      glow: soft ? (isLatest ? 0.88 : 0.65) : 0.1,
      alpha: flat ? 1 : keys([0, 0.96], [0.22, 1], [0.6, 0.82], [0.92, 0]),
      p: {
        phase: t,
        lean,
        shrink: (u) => {
          if (!flat) return 1 - 0.14 * ease.in(u);
          const s = u < 0.72 ? 1 : 1 - ease.in(Math.min(1, (u - 0.72) / 0.22));
          return s < 0.52 ? 0 : s;
        },
        hollow: calm ? 0.18 : ramp(0, 0.72, ease.out),
        px,
      },
    });
  }

  // 4. Takeoff sand/dust puffs kicked backward off the launch plank and settling under real gravity.
  if (fx.p.sandPuffs >= 1) {
    fx.sprites({
      name: 'sandKick',
      sprite: 'puff',
      at: 0,
      count: fx.p.sandPuffs * n,
      emit: 0.06,
      life: [0.24, 0.48],
      from: { shape: 'box', w: 0.42, h: 0.14, at: [0, 0.08] },
      dir: 2.35,
      spread: 1.05,
      speed: [1.6 * k, 4.2 * k],
      drag: 2.8,
      gravity: 6.5,
      size: [0.15, 0.26],
      sizeOver: pix ? keys([0, 0.55], [0.2, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.45], [0.25, 1], [0.78, 0.75], [1, 0.15]),
      alphaOver: pix ? undefined : fall(0.45),
      color: own('sandKick') ? ['primary', 'secondary'] : ['secondary', 'primary'],
      glow: soft ? 0.35 : 0,
    });
  }

  // 5. Stroboscopic shutter glints popping along the rising arc as copies form.
  if (fx.p.ticks >= 1) {
    fx.sprites({
      name: 'strobeTicks',
      sprite: 'flare',
      at: 0.02,
      count: fx.p.ticks * n,
      emit: Math.min(0.36, chainBirth),
      life: [0.18, 0.34],
      from: { shape: 'line', from: [0, 0.3], to: [span, 0.25 + arcHeight * 0.85] },
      spread: 6.28,
      speed: [0.5 * k, 1.5 * k],
      drag: 2.6,
      gravity: -1.4,
      size: [0.1, 0.18],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.72, 0.8], [1, 0]) : keys([0, 0.25], [0.22, 1], [0.7, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fall(0.5),
      color: own('strobeTicks') ? ['primary', 'accent'] : soft ? ['core', 'accent'] : ['accent', 'primary'],
      glow: soft ? 0.92 : 0.15,
    });
  }

  // 6. Kinetic motion sparks streaking forward and upward from takeoff under real gravity.
  if (fx.p.sparks >= 1) {
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: 0.01,
      count: fx.p.sparks * n,
      emit: 0.08,
      life: [0.2, 0.42],
      from: { shape: 'disc', r: 0.22, at: [0.1, 0.2] },
      dir: Math.atan2(arcHeight, span * 0.65),
      spread: 0.9,
      speed: [3 * k, 6.6 * k],
      drag: 3.4,
      gravity: 8.5,
      size: pix ? [0.065, 0.105] : [0.072, 0.115],
      aspect: pix ? [1, 1.2] : [2.5, 4.5],
      sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.72, 0.78], [1, 0]) : fall(0.3),
      alphaOver: pix ? undefined : fall(0.45),
      color: own('sparks') ? ['primary', 'secondary', 'accent'] : ['accent', 'primary', 'secondary'],
      glow: 1,
    });
  }

  // 7. Launch pulse light at the takeoff plank fading out as the chain completes.
  fx.light({
    name: 'light',
    dur: Math.min(0.68, endTime - 0.08),
    pos: [span * 0.35, arcHeight * 0.45],
    color: 'primary',
    intensity: keys([0, 1.8 * k], [0.3, 1.1 * k], [0.75, 0.4 * k], [1, 0]),
    radius: Math.max(3.5, span * 1.4),
  });

  if (!calm) {
    fx.feel({ at: 0, shake: 0.1, zoom: 0.02 });
  }
  fx.sound('whoosh', { at: 0, pitch: 1.1, volume: 0.8 });
  fx.sound('pop', { at: Math.min(0.35, stepTime * 1.5), pitch: 1.35, volume: 0.45 });
  fx.sound('sparkle', { at: Math.min(0.55, stepTime * 3), pitch: 1.2, volume: 0.4 });
}

export default defineEffect({
  id: 'jump.stroboscopic-jump-sequence',
  title: 'Stroboscopic Jump Sequence',
  category: 'jump',
  kind: 'echo',
  objects: [],
  use: 'Accentuate a long jump, double jump or acrobatic leap: place at the takeoff spot for a rising parabolic chain of frozen afterimage copies.',
  find: {
    en: ['stroboscopic jump', 'afterimage', 'jump sequence', 'motion trail', 'chronophotography', 'leap echoes', 'dash jump'],
    zh: ['频闪跳跃', '残影连跳', '跳跃残影', '动作残影', '起跳轨迹'],
  },
  events: ['jump', 'dash'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  extentMax: 5.1,
  center: [1.45, 0.95],
  elemental: true,
  params: {
    copyGap: {
      default: 0.72,
      min: 0.4,
      max: 0.92,
      about: 'Horizontal spacing between consecutive stroboscopic jump copies, in units.',
    },
    arcHeight: {
      default: 1.45,
      min: 0.65,
      max: 2.3,
      about: 'Peak height of the rising parabolic jump arc above the takeoff point, in units.',
    },
    fadeSlowness: {
      default: 1,
      min: 0.55,
      max: 1.45,
      about: 'How long each frozen copy lingers before fading away: 0.55 snaps off quickly, 1.45 holds a long overlapping chain.',
    },
    copies: {
      default: 5,
      min: 3,
      max: 7,
      about: 'Number of frozen jumper copies stamped along the rising arc; rounded to a whole number.',
    },
    copySize: {
      default: 0.92,
      min: 0.55,
      max: 1.3,
      about: 'Size of each stroboscopic jumper silhouette along the arc, in units.',
    },
    trailWidth: {
      default: 0.24,
      min: 0.08,
      max: 0.46,
      about: 'Thickness of the luminous trajectory arc ribbon linking the copies, in units.',
    },
    sandPuffs: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Dust and sand puffs kicked backward off the takeoff plank; 0 for none.',
    },
    ticks: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Stroboscopic shutter glints popping along the arc as copies form; 0 for none.',
    },
    sparks: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Kinetic takeoff sparks streaking along the launch arc; 0 for none.',
    },
  },
  variants: {
    sandpitLeap: {
      about: 'A warm track-and-field long jump: golden-amber chronophotography echoes with a tall arc and rich kicked-up sand puffs.',
      colors: ['#ffc247', '#b85c1a', '#fff0a8'],
      params: { arcHeight: 1.9, copyGap: 0.82, sandPuffs: 24, fadeSlowness: 1.3 },
    },
    phantomDash: {
      about: 'A rapid spectral air-dash chain: seven tight violet-cyan copies snapping quickly along a low, flat trajectory with no sand puffs.',
      colors: ['#8f5cff', '#2d1878', '#4ef0ff'],
      speed: 1.3,
      params: { copies: 7, copyGap: 0.56, arcHeight: 0.8, fadeSlowness: 0.72, sandPuffs: 0 },
      parts: { sandKick: { off: true } },
    },
    doubleJump: {
      about: 'A high vertical double-jump burst: compact horizontal spacing climbing sharply into the air with bright shutter glints.',
      colors: ['#3df2ff', '#1b5eff', '#ffffff'],
      params: { copyGap: 0.45, arcHeight: 2.2, copies: 4, ticks: 20, sparks: 24 },
    },
    chronograph: {
      about: 'A clean scientific motion study: crisp emerald-teal copies lingering slowly along a wide arc with sparks and sand switched off.',
      colors: ['#34e89e', '#0f5c4d', '#d2ffeb'],
      speed: 0.85,
      params: { copies: 6, copyGap: 0.78, fadeSlowness: 1.4, sparks: 0, sandPuffs: 0 },
      parts: { sparks: { off: true }, sandKick: { off: true } },
    },
    crimsonVault: {
      about: 'An aggressive acrobatic vault: bold oversized crimson-gold afterimages with a broad ribbon trail and heavy spark spray.',
      colors: ['#ff3355', '#7a0d2a', '#ffd04a'],
      params: { copySize: 1.2, trailWidth: 0.4, sparks: 28, arcHeight: 1.75 },
    },
    arcingLightTrail: {
      about: 'A cyan light trail sweeps up from a few launch sparks and tapers over the crest of a jump.',
      colors: ['#47efff', '#3157f5', '#00bfea'],
      glow: 1.4,
      params: { copies: 6, copyGap: 0.74, arcHeight: 1.95, trailWidth: 0.31, sandPuffs: 0, ticks: 0, sparks: 4 },
      parts: { copies: { off: true }, takeoff: { off: true } },
    },
  },
  source: 'stroboscopic-jump-sequence/sandpit-takeoff-copy-chain',
  build(fx) {
    buildJump(fx, false);
  },
  reduced(fx) {
    buildJump(fx, true);
  },
});
