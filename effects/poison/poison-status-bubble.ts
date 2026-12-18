import { clamp01, defineEffect, ease, fade, keys, lerp, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { miasmaHaloRing, statusBubbleOrb } from '../../shapes/poison-poison-status-bubble.ts';

type Params =
  | 'bubbleCount'
  | 'riseSpeed'
  | 'bubbleTint'
  | 'bubbleSize'
  | 'ringRadius'
  | 'wobble'
  | 'mintSpecks'
  | 'drips';

// Two seconds: an exact whole number of frames at both 15 fps (toon) and 12 fps (pixel) so the loop never stutters.
const PERIOD = 2;
const RELEASE = 0.55;
const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;

/** Closing shrink curve over the release: bubbles swell a beat then pop shut cleanly well before release ends. */
function closePop(flat: boolean): (e: number) => number {
  return (e) => {
    const v = e < 0.14
      ? 1 + 0.1 * ease.out(e / 0.14)
      : 1.1 * (1 - ease.in(clamp01((e - 0.14) / 0.48)));
    return flat && v < 0.22 ? 0 : v;
  };
}

/** Shared builder for standard and reduced-motion loops so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.bubbleCount);
  const riseSpeed = fx.p.riseSpeed;
  const tint = fx.p.bubbleTint;
  const bSize = fx.p.bubbleSize;
  const ringR = fx.p.ringRadius;
  const wobbleAmt = fx.p.wobble * (calm ? 0.3 : 1);
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';

  const basePhase = fx.rand.next();
  // Whole bubble rise cycles per 2 s period keep the loop 100% seamless while riseSpeed also scales climb height & particle pace.
  const cycles = calm ? 1 : Math.max(1, Math.min(2, Math.round(riseSpeed)));
  const riseH = 0.72 + 0.56 * riseSpeed;
  const baseY = -0.22;
  const topY = baseY + riseH;
  const haloY = baseY + riseH * 0.62;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const closeOrb = closePop(flat);
  const closeRing = {
    size: (e: number): number => {
      const v = 1 - ease.in(clamp01(e / 0.55));
      return flat && v < 0.22 ? 0 : v;
    },
  };
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };

  // ---- 1. Slow-turning toxic halo ring hovering above the head where the rising bubbles orbit and pop.
  const haloQuad = ringR * 1.42;
  fx.shape(miasmaHaloRing, {
    name: 'haloRing',
    pos: [0, haloY],
    size: [haloQuad, haloQuad * 0.68],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? (lightBg ? 0.22 : 0.68) : 0.1,
    p: {
      radius: 0.78,
      width: flat ? 0.13 : 0.105,
      spin: calm ? 0 : 1,
      tint,
      phase: basePhase,
    },
    close: closeRing,
  });

  // ---- 2. Hero wobbling poison bubbles bobbing up from shoulder height, turning paler, and popping in a ring at the top.
  const orbitTurns = calm ? 0 : 1;
  const popStart = 0.84;
  const popEnd = 0.96;
  const quadPerBubble = bSize / 0.72;

  for (let i = 0; i < count; i += 1) {
    const phi = (i / count + basePhase) % 1;
    // Slight deterministic per-bubble radius variety so the ring looks hand-animated rather than identical clones.
    const sizeScale = 0.86 + 0.26 * (((i * 0.6180339) + basePhase) % 1);
    const radialScale = 0.92 + 0.16 * (((i * 0.381966) + basePhase * 0.7) % 1);

    const bubblePhase = (u: number): number => (u * cycles + phi) % 1;

    fx.shape(statusBubbleOrb, {
      name: 'bubbles',
      pos: (u) => {
        const t = bubblePhase(u);
        const raw = clamp01(t / popStart);
        // Steady bobbing climb keeps staggered bubbles cleanly separated vertically from shoulder to halo crown.
        const climb = lerp(raw, ease.inOut(raw), 0.45);
        const ang = (phi + u * orbitTurns) * TAU;
        const sway = calm ? 0 : Math.sin(t * TAU * 2 + i * 1.7) * 0.085 * wobbleAmt;
        const x = Math.cos(ang) * ringR * radialScale + sway;
        const depthBob = Math.sin(ang) * ringR * 0.24;
        const y = lerp(baseY, topY, climb) + depthBob;
        return [x, y];
      },
      size: (u) => {
        const t = bubblePhase(u);
        if (t >= popEnd) return 0;
        const base = quadPerBubble * sizeScale;
        if (t < 0.14) return base * (0.18 + 0.82 * ease.outBack(t / 0.14));
        if (t < popStart) {
          const swell = 1 + 0.12 * ease.in((t - 0.14) / (popStart - 0.14));
          return base * swell;
        }
        // Slight expansion during the snappy pop-ring burst.
        const popU = (t - popStart) / (popEnd - popStart);
        return base * (1.12 + 0.22 * popU);
      },
      color: 'primary',
      color2: 'secondary',
      color3: hot('bubbles'),
      glow: soft ? (lightBg ? 0.22 : 0.65) : 0.1,
      p: {
        radius: 0.72,
        wobble: 0.065 * wobbleAmt,
        wobblePhase: (u) => (u * cycles * 2 + phi) * TAU,
        pale: (u) => {
          const t = bubblePhase(u);
          return ease.in(clamp01(t / popStart)) * clamp01(0.45 + 0.55 * tint);
        },
        tint,
        pop: (u) => {
          const t = bubblePhase(u);
          if (t < popStart) return 0;
          return clamp01((t - popStart) / (popEnd - popStart));
        },
      },
      close: { size: closeOrb },
    });
  }

  // ---- 3. Tiny buoyant micro-bubbles rising steadily from the shoulder up into the halo ring.
  const miniRate = (5 + 3.5 * count) * (0.7 + 0.3 * riseSpeed) * fx.intensity;
  const spriteSize = pix ? keys([0, 0.45], [0.16, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.3], [0.16, 1], [0.78, 0.72], [1, 0]);
  fx.sprites({
    name: 'miniBubbles',
    sprite: 'mote',
    rate: miniRate,
    // Longest life 1 divides PERIOD (2) cleanly.
    life: [0.5, 1],
    from: { shape: 'ring', r: ringR * 0.85, at: [0, baseY + 0.12] },
    dir: UP,
    spread: calm ? 0.22 : 0.55,
    speed: [0.45 * riseSpeed, 0.95 * riseSpeed],
    // Real buoyant negative gravity so game gravity & wind options steer the rising bubbles.
    gravity: -1.3 * (0.65 + 0.35 * riseSpeed),
    drag: 1.4,
    size: [0.055, 0.105],
    sizeOver: spriteSize,
    alphaOver: pix ? undefined : fade(0.12, 0.36),
    wobble: calm ? undefined : { amp: 0.12 * wobbleAmt, freq: 2.1 },
    color: own('miniBubbles') ? ['primary', 'secondary'] : ['primary', 'secondary'],
    glow: soft ? (lightBg ? 0.24 : 0.72) : 0.1,
    close: shrinkOut,
  });

  // ---- 4. Tiny sprays of bright mint specks popping outward around the top of the halo.
  const speckRate = fx.p.mintSpecks * (0.7 + 0.3 * riseSpeed) * fx.intensity;
  if (speckRate > 0) {
    fx.sprites({
      name: 'mintSpecks',
      sprite: 'spark',
      rate: speckRate,
      // Longest life 0.5 divides PERIOD (2) cleanly.
      life: [0.25, 0.5],
      from: { shape: 'ring', r: ringR * 0.92, at: [0, topY - 0.08] },
      dir: UP,
      spread: 2.4,
      speed: [0.75 * riseSpeed, 1.65 * riseSpeed],
      gravity: -0.9,
      drag: 2.6,
      size: pix ? [0.055, 0.09] : [0.06, 0.105],
      aspect: pix ? 1 : [1.15, 1.85],
      sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.72, 0.78], [1, 0]) : keys([0, 0.35], [0.15, 1], [0.75, 0.65], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.42),
      color: own('mintSpecks') ? ['primary', 'secondary'] : ['accent', 'accent', hot('mintSpecks')],
      glow: soft ? (lightBg ? 0.25 : 0.95) : 0.2,
      close: shrinkOut,
    });
    // Playful final burst of mint specks when the status ends and all bubbles pop.
    fx.sprites({
      name: 'mintSpecks',
      when: 'stop',
      sprite: 'spark',
      count: Math.max(4, Math.round(fx.p.mintSpecks * 0.45 * k)),
      emit: 0.08,
      life: [0.18, 0.30],
      from: { shape: 'ring', r: ringR * 0.88, at: [0, haloY + 0.15] },
      spread: TAU,
      speed: [0.9, 2.0],
      gravity: -0.7,
      drag: 3.0,
      size: pix ? [0.05, 0.08] : [0.045, 0.085],
      aspect: pix ? 1 : [1.2, 2.0],
      sizeOver: keys([0, 1], [0.68, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.35),
      color: own('mintSpecks') ? ['primary', 'secondary'] : [hot('mintSpecks'), 'accent', 'primary'],
      glow: soft ? (lightBg ? 0.24 : 0.9) : 0.18,
    });
  }

  // ---- 5. Occasional venomous droplets condensing off the lower halo and falling under real downward gravity.
  const dripRate = fx.p.drips * fx.intensity;
  if (dripRate > 0) {
    fx.sprites({
      name: 'toxicDrips',
      sprite: 'drop',
      rate: dripRate,
      // Longest life 0.5 divides PERIOD (2) cleanly and keeps drips close below the halo even under heavy elements.
      life: [0.3, 0.5],
      from: { shape: 'ring', r: ringR * 0.85, at: [0, baseY + 0.25] },
      dir: DOWN,
      spread: 0.35,
      speed: [0.12, 0.35],
      // Positive downward gravity so gravity: 0 and floor options visibly control the falling drips.
      gravity: 2.4,
      drag: 0.75,
      size: [0.07, 0.11],
      rot: 'velocity',
      sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.4], [0.15, 1], [0.78, 0.72], [1, 0]),
      alphaOver: pix ? undefined : fade(0.1, 0.35),
      color: own('toxicDrips') ? ['primary', 'secondary'] : ['accent', 'secondary'],
      glow: soft && !lightBg ? 0.38 : 0,
      close: shrinkOut,
    });
  }

  // ---- 6. Soft toxic glow hovering at the bubble halo.
  const glowPulse = pulse(cycles);
  fx.light({
    name: 'light',
    pos: [0, haloY],
    color: 'accent',
    intensity: (u) => 0.5 + 0.35 * glowPulse(u),
    radius: ringR * 2.6 + 0.8,
    close: { alpha: keys([0, 1], [0.65, 0]) },
  });

  // ---- 7. Gentle fizzing loop + soft bubble pop beats + crisp stop pop.
  fx.sound('rain', { loop: true, volume: 0.15, pitch: 1.55 });
  fx.sound('pop', { at: 0.55, volume: 0.38, pitch: 1.15 });
  fx.sound('pop', { when: 'stop', volume: 0.46, pitch: 1.28 });
}

export default defineEffect({
  id: 'poison.poison-status-bubble',
  title: 'Poison Status Bubble',
  category: 'poison',
  kind: 'bubbles',
  objects: [],
  use: 'Small glossy bubbles bob up from a character\'s shoulder into a slow orbiting halo above the head, wobble, turn paler, and pop into tiny sprays of mint specks. Play it on a poisoned or debuffed character and stop it when cured.',
  find: {
    en: ['poison bubble', 'status bubble', 'bubble halo', 'poison debuff', 'toxic bubbles', 'venom status', 'tadpole halo', 'mint pop'],
    zh: ['中毒气泡', '毒雾光环', '状态泡泡', '毒素减益', '冒泡状态', '毒泡破裂'],
  },
  events: ['debuff.poison', 'debuff.curse', 'debuff.confuse'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.0,
  center: [0, 0.55],
  // At ringRadius 1.35, bubbleSize 0.52 and riseSpeed 2 together, rising bubbles & pop specks reach ~3.1 units from center.
  extentMax: 3.3,
  elemental: true,
  params: {
    bubbleCount: { default: 3, min: 2, max: 6, about: 'Number of main wobbling bubbles rising in the halo ring; rounded to a whole number.' },
    riseSpeed: { default: 1, min: 0.5, max: 2, about: 'How briskly and high the bubbles bob up from the shoulder to pop at the top.' },
    bubbleTint: { default: 0.7, min: 0.15, max: 1.4, about: 'Strength of the secondary toxic tint and pale sheen shift as each bubble rises.' },
    bubbleSize: { default: 0.34, min: 0.18, max: 0.52, about: 'Radius of each main status bubble in units.' },
    ringRadius: { default: 0.86, min: 0.45, max: 1.35, about: 'Horizontal radius of the orbiting bubble halo above the head, in units.' },
    wobble: { default: 1, min: 0.2, max: 2, about: 'How deeply each rising bubble squishes and sways as it floats upward.' },
    mintSpecks: { default: 22, min: 0, max: 48, about: 'Tiny bright pop specks spraying off the top of the halo per second; 0 for none.' },
    drips: { default: 10, min: 0, max: 24, about: 'Small venomous droplets falling from the lower ring per second; 0 for none.' },
  },
  variants: {
    toxicBrew: {
      about: 'A bubbling lime-emerald venom halo: five chunky wobbling bubbles with heavy mint pop sprays and thick drips.',
      colors: ['#63f244', '#1d7a36', '#c8ff4d', '#f0ffd6'],
      params: { bubbleCount: 5, bubbleSize: 0.42, wobble: 1.6, mintSpecks: 36, drips: 18 },
    },
    mintFizz: {
      about: 'A light, effervescent mint status halo: rapid small bubbles fizzing into bright mint specks with no heavy drips.',
      colors: ['#54f0b8', '#22877a', '#a8ffe2', '#ffffff'],
      params: { bubbleCount: 4, bubbleSize: 0.24, riseSpeed: 1.75, mintSpecks: 38, drips: 0 },
      parts: { toxicDrips: { off: true } },
    },
    bogVenom: {
      about: 'A heavy, sluggish purple-slime hex: wide slow-bobbing violet bubbles over a thick oozing ring.',
      colors: ['#b04aff', '#481b78', '#8cff3b', '#e8d6ff'],
      speed: 0.72,
      params: { bubbleCount: 3, bubbleSize: 0.48, ringRadius: 1.1, riseSpeed: 0.65, bubbleTint: 1.3 },
    },
    dimmingGold: {
      about: 'Golden bubbles rise and dim to deep amber before they pop.',
      colors: ['#ffdc42', '#b86608', '#ffbd21', '#542905'],
      speed: 0.8,
      glow: 0.55,
      params: { bubbleCount: 3, bubbleSize: 0.35, ringRadius: 0.92, riseSpeed: 1.45, bubbleTint: 1, wobble: 0.35, mintSpecks: 0, drips: 0 },
      parts: { haloRing: { off: true }, miniBubbles: { off: true }, light: { off: true } },
    },
    drowsyMist: {
      about: 'A dreamy pastel sleep-bubble crown: two slow-drifting sky-blue bubbles with no pop specks or drips.',
      colors: ['#74c7ff', '#3a629e', '#d6b3ff', '#f2f9ff'],
      params: { bubbleCount: 2, bubbleSize: 0.38, wobble: 0.6, mintSpecks: 0, drips: 0 },
      parts: { mintSpecks: { off: true }, toxicDrips: { off: true } },
    },
  },
  source: 'poison-status-bubble/tadpole-bubble-halo',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
