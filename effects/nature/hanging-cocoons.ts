import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { canopyThreads, clusterHalo, cocoonPulse, silkCocoon } from '../../shapes/nature-hanging-cocoons.ts';

type Params = 'count' | 'span' | 'hang' | 'podSize' | 'pulses' | 'cascade' | 'sway' | 'spores';

/** Three seconds: 45 frames at 15 fps (toon) and 36 frames at 12 fps (pixel) for a stutter-free loop. */
const PERIOD = 3;
/** Seconds after stop() for the hanging cocoons to dim and retract cleanly with zero ghosts. */
const RELEASE = 0.6;
const DOWN = -Math.PI / 2;

interface PodSpec {
  anchorX: number;
  dropMul: number;
  scaleMul: number;
  swayPhase: number;
  pulseOffset: number;
  tintRole: Role;
}

/** Smooth closing scale over release: swift collapse to 0 before the release ends so flat themes leave no ghosts. */
function closeScale(flat: boolean): (e: number) => number {
  return (e) => {
    if (e >= 0.56) return 0;
    const s = 1 - ease.in(e / 0.56);
    return flat && s < 0.24 ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion versions so both stay in sync. */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.count);
  const span = fx.p.span;
  const hang = fx.p.hang;
  const podSize = fx.p.podSize;
  const pulses = calm ? 1 : Math.round(fx.p.pulses);
  const cascade = fx.p.cascade;
  const swayAmt = calm ? 0 : fx.p.sway;
  const sporeRate = fx.p.spores;

  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const seed01 = fx.rand.next();
  const sAng = seed01 * TAU;

  // Canopy anchor centered vertically so the long hanging silk threads and staggered pods fill the frame cleanly.
  const topY = 0.55 * hang + 0.72;
  const canopyHalf = span * 0.5 + podSize * 0.62;
  const canopyYAt = (x: number): number => {
    const t = x / Math.max(canopyHalf, 0.25);
    return topY - 0.09 * (1 - t * t) + 0.05 * Math.sin(t * 3.1 + sAng);
  };

  // Shared deterministic pod layout matching canopyThreads & clusterHalo exactly (no CPU/GPU drift).
  const pods: PodSpec[] = [];
  for (let i = 0; i < count; i += 1) {
    const frac = count === 1 ? 0.5 : i / (count - 1);
    const jx = Math.sin(i * 2.3 + sAng) * 0.5 * (span / Math.max(count, 2)) * 0.24;
    const anchorX = (frac - 0.5) * span + jx;
    const isOdd = i % 2;
    const dropMul = (isOdd === 0 ? 0.64 : 1.12) + 0.14 * Math.sin(i * 1.7 + sAng * 1.3);
    const scaleMul = 0.98 + 0.14 * Math.cos(i * 2.9 + sAng * 0.7);
    const swayPhase = (0.37 * i + seed01) % 1;
    const pulseOffset = frac * cascade;
    const tintRole: Role = isOdd === 0 ? 'primary' : 'accent';
    pods.push({ anchorX, dropMul, scaleMul, swayPhase, pulseOffset, tintRole });
  }

  const shrink = closeScale(flat);
  const haloAlphaClose = { alpha: keys([0, 1], [0.52, 0]) };
  const sporeClose = { size: keys([0, 1], [0.3, 0]) };
  const clusterMidY = topY - hang * 0.86;

  // 1. Overhead canopy silk strand + all vertical hanging suspension threads in one draw item (object layer).
  const threadMaxY = topY + 0.28;
  const threadMinY = topY - hang * 1.28;
  const threadCy = (threadMaxY + threadMinY) * 0.5;
  const threadHalfH = Math.max(0.55, (threadMaxY - threadMinY) * 0.5);
  const threadHalfW = canopyHalf + swayAmt + 0.22;
  fx.shape(canopyThreads, {
    name: 'threads',
    pos: [0, threadCy],
    size: [threadHalfW, threadHalfH],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.28 : 0,
    p: {
      count,
      span,
      hang,
      podSize,
      sway: swayAmt,
      seed: seed01,
      topY,
      cy: threadCy,
      halfW: threadHalfW,
      halfH: threadHalfH,
      solid: flat ? 1 : 0,
    },
    close: { size: shrink },
  });

  // 2. Per-pod bioluminescent halo pools (soft) or crisp aura rings (flat) behind all pods in one draw item.
  const maxQuadR = (podSize * 1.12) / 0.56;
  const haloMaxY = topY - hang * 0.45 + maxQuadR * 1.35;
  const haloMinY = topY - hang * 1.28 - maxQuadR * 1.35;
  const haloCy = (haloMaxY + haloMinY) * 0.5;
  const haloHalfH = Math.max(0.9, (haloMaxY - haloMinY) * 0.5);
  const haloHalfW = span * 0.5 + swayAmt + maxQuadR * 1.25;
  fx.shape(clusterHalo, {
    name: 'halo',
    pos: [0, haloCy],
    size: [haloHalfW, haloHalfH],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.85 : 0,
    p: {
      count,
      span,
      hang,
      podSize,
      pulses,
      cascade,
      sway: swayAmt,
      seed: seed01,
      topY,
      cy: haloCy,
      halfW: haloHalfW,
      halfH: haloHalfH,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
    close: soft ? haloAlphaClose : { size: shrink },
  });

  // 3 & 4. Build each hanging silk cocoon pod (object) and its elongated pale-light pulse wave (effect).
  for (let i = 0; i < pods.length; i += 1) {
    const pod = pods[i]!;
    const pSize = podSize * pod.scaleMul;
    const drop = hang * pod.dropMul;
    const topAnchorY = canopyYAt(pod.anchorX);
    const restY = topAnchorY - drop;
    const quadR = pSize / 0.56;

    const podPos = (u: number): Vec2 => {
      const dx = swayAmt * Math.sin(TAU * (u + pod.swayPhase));
      const dy = 0.05 * swayAmt * Math.cos(TAU * (u + pod.swayPhase));
      return [pod.anchorX + dx, restY + dy];
    };
    const podRot = (u: number): number => -swayAmt * 0.5 * Math.sin(TAU * (u + pod.swayPhase));

    // High-contrast bioluminescent pulse: dim at rest (~0.08), vivid pale surge (~1.26) at crest.
    const pulseWavePhase = (u: number): number => ((u * pulses - pod.pulseOffset) % 1 + 1) % 1;
    const pulseLevel = (u: number): number => {
      const ph = pulseWavePhase(u);
      const breath = 0.5 - 0.5 * Math.cos(TAU * ph);
      return calm ? 0.35 + 0.45 * breath : 0.08 + 1.18 * (breath * breath);
    };

    // 3. The hanging silk cocoon pod itself (object layer: switches off cleanly under objects: false).
    fx.shape(silkCocoon, {
      name: 'cocoons',
      pos: podPos,
      rot: podRot,
      size: quadR,
      color: pod.tintRole,
      color2: 'secondary',
      color3: 'core',
      glow: soft ? 0.24 : 0,
      p: {
        rx: 0.29,
        ry: 0.64,
        pulse: pulseLevel,
        solid: flat ? 1 : 0,
      },
      close: { size: shrink },
    });

    // 4. Breathing pale light pulse wave & luminous inner heart (effect layer: stays visible when objects: false).
    fx.shape(cocoonPulse, {
      name: 'pulse',
      pos: podPos,
      rot: podRot,
      size: quadR * 1.06,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: soft ? 0.72 : 0,
      p: {
        wave: calm ? 0.22 : pulseWavePhase,
        swell: pulseLevel,
        solid: flat ? 1 : 0,
      },
      close: { size: shrink },
    });
  }

  // 5. Drifting bioluminescent pale spore motes settling gently from the cocoons (real gravity so gravity: 0 responds).
  if (sporeRate >= 0.5) {
    fx.sprites({
      name: 'spores',
      sprite: 'mote',
      rate: sporeRate * n,
      life: [0.75, 1.5],
      from: { shape: 'box', w: span * 0.88, h: hang * 0.72, at: [0, clusterMidY - 0.15] },
      dir: DOWN,
      spread: 2.0,
      speed: [0.14, 0.42],
      gravity: 0.46,
      drag: 1.1,
      size: [0.06, 0.115],
      sizeOver: keys([0, 0.35], [0.22, 1], [0.75, 0.8], [1, 0]),
      alphaOver: flat ? undefined : fade(0.18, 0.38),
      wobble: calm ? undefined : { amp: 0.14, freq: 1.15 },
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.85 : 0,
      close: sporeClose,
    });
  }

  // 6. Breathing scene light synced to the cluster's pale glow.
  fx.light({
    name: 'light',
    pos: [0, clusterMidY],
    color: 'primary',
    radius: span * 1.1 + podSize * 2.5,
    intensity: (u) => 0.35 + 0.55 * (0.5 + 0.5 * Math.cos(TAU * pulses * u)),
    close: { alpha: keys([0, 1], [0.58, 0]) },
  });

  fx.sound('sparkle', { volume: 0.24 });
}

export default defineEffect({
  id: 'nature.hanging-cocoons',
  title: 'Hanging cocoons',
  category: 'nature',
  use: 'A cluster of silk cocoons hangs from overhead threads, pulsing softly with pale bioluminescent light and drifting spores. Place it in a cavern canopy, enchanted grove or dark hollow and stop it when disturbed.',
  find: {
    en: [
      'hanging cocoons',
      'pulsing cocoons',
      'glowing cocoons',
      'pale light cocoons',
      'bioluminescent pods',
      'hanging silk pods',
      'cave cocoons',
      'chrysalis glow',
      'pulsing pale light',
      'glowing chrysalis',
    ],
    zh: ['悬挂虫茧', '发光虫茧', '微光蚕茧', '脉冲光茧', '荧光虫茧', '洞穴虫茧', '淡光虫茧'],
  },
  events: ['ambient.fireflies', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.35,
  extent: 2.65,
  extentMax: 4.5,
  center: [0, 0],
  elemental: true,
  kind: 'glow',
  objects: ['threads', 'cocoons'],
  params: {
    count: { default: 4, min: 2, max: 6, about: 'Number of hanging silk cocoons in the cluster, rounded to a whole number.' },
    span: { default: 2.6, min: 1.4, max: 3.8, about: 'Horizontal width across which the hanging cocoons are spaced, in units.' },
    hang: { default: 1.75, min: 0.9, max: 2.4, about: 'Average length of the hanging silk threads below the canopy line, in units.' },
    podSize: { default: 0.62, min: 0.36, max: 0.82, about: 'Size of each silk cocoon pod, in units.' },
    pulses: { default: 2, min: 1, max: 3, about: 'Whole pale-light pulses each cocoon completes every three seconds, rounded to a whole number.' },
    cascade: { default: 0.45, min: 0, max: 1, about: 'Phase stagger across the cluster: 0 pulses all cocoons in unison, 1 sends a travelling wave across them.' },
    sway: { default: 0.14, min: 0, max: 0.34, about: 'How far the cocoons swing on their silk threads; 0 holds them still.' },
    spores: { default: 10, min: 0, max: 24, about: 'Bioluminescent spore motes drifting per second from the cocoons; 0 for none.' },
  },
  variants: {
    brood: {
      about: 'A crowded cluster of six small seafoam-lit cocoons pulsing rapidly in a wave with thick drifting spores.',
      colors: ['#3ab89c', '#1e5c55', '#7ae8cc'],
      params: { count: 6, span: 3.4, podSize: 0.4, hang: 1.9, pulses: 3, cascade: 0.85, spores: 22 },
    },
    amber: {
      about: 'Two large warm amber elder cocoons pulsing slowly in unison with sparse golden spores.',
      colors: ['#d98d2b', '#7a3b10', '#f5c256'],
      params: { count: 2, span: 1.8, podSize: 0.78, hang: 1.3, pulses: 1, cascade: 0, sway: 0.08, spores: 7 },
    },
    blight: {
      about: 'Venomous emerald-acid cocoons swinging briskly and throbbing fast with heavy toxic spores.',
      colors: ['#36bd58', '#155c32', '#9ee637'],
      params: { count: 5, span: 3.0, podSize: 0.5, hang: 1.7, pulses: 3, cascade: 0.65, sway: 0.28, spores: 20 },
    },
    dormant: {
      about: 'Quiet pale ice-blue cocoons hanging nearly still with slow dim breathing and no drifting spores.',
      colors: ['#4f88c9', '#254878', '#8ec0f2'],
      params: { count: 3, span: 2.1, podSize: 0.64, hang: 1.1, pulses: 1, cascade: 0.2, sway: 0.02, spores: 0 },
      parts: { spores: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
