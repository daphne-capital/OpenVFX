import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { collapseCracks } from '../../shapes/collapse.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'height' | 'width' | 'duration' | 'tiers' | 'debris' | 'debrisSize' | 'cloud' | 'cloudSpread';

const UP = Math.PI / 2;
const LEFT = Math.PI;
const RIGHT = 0;
// Ceiling duration in seconds; the `duration` parameter fits inside this span with a clean quiet margin.
const MAX_DURATION = 4.2;
// Real downward gravity for falling structural rubble (units/s^2); scaled automatically by the game's `gravity` option.
const GRAVITY = 12.0;

/**
 * Shared builder for normal and reduced-motion collapses.
 * `calm` slows the crack cascade, drops shake/zoom and base shockwave, and lets the dust settle smoothly.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const H = fx.p.height;
  const W = fx.p.width;
  const totalDur = fx.p.duration;
  const tiers = Math.round(fx.p.tiers);
  const k = fx.intensity;
  const kRoot = Math.sqrt(k);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0.3;
  // Soft themes draw feathery translucent smoke puffs that need larger radii to merge into a cohesive cloud;
  // chunky flat themes draw opaque ink-outlined clouds that read solidly at tighter radii.
  const puffScale = soft ? 1.32 : 0.90 / Math.sqrt(fx.look.chunk);

  // Two distinct phases matching the brief:
  // 1) Top-to-bottom structural fracture, crack dust spurts & falling rubble (~1.0 s at default 3.9 s).
  // 2) Massive base dust cloud rolling out in all directions along the floor & rising, hanging and thinning (~2.9-3.0 s).
  const activeEnd = totalDur * 0.975;
  const collapseDur = Math.min(activeEnd * 0.26, 1.05);
  const slamAt = collapseDur * 0.80;
  const cloudDur = Math.max(0.95, activeEnd - slamAt);
  const spread = fx.p.cloudSpread;
  const debrisScale = fx.p.debrisSize;

  // ---- 1. Progressive structural fracture lines sweeping top-to-bottom across the building silhouette ----
  const crackHw = W * 0.62 + 0.34;
  const crackHh = H * 0.58 + 0.28;
  fx.shape(collapseCracks, {
    name: 'fractures',
    at: 0,
    dur: collapseDur * 1.12,
    pos: [0, H * 0.5],
    size: [crackHw, crackHh],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.9 : 0.25,
    alpha: 1,
    p: {
      hw: crackHw,
      hh: crackHh,
      w: W,
      h: H,
      tiers,
      progress: ramp(0, 1, calm ? ease.linear : ease.inOut),
      width: (calm ? 0.068 : 0.095) * Math.sqrt(fx.look.chunk),
      jag: Math.min(0.24, 0.09 + H * 0.026),
      bloom: soft ? 1 : 0,
    },
  });

  // ---- 2. Staggered top-to-bottom crack dust spurts & falling structural chunks per floor tier ----
  const perTierDebris = Math.max(3, (fx.p.debris * 0.70) / tiers);
  const perTierSpurt = Math.max(4, (fx.p.cloud * 0.26) / tiers);

  for (let i = 0; i < tiers; i += 1) {
    const frac = tiers <= 1 ? 0.5 : i / (tiers - 1);
    const yTier = H * (0.90 - 0.72 * frac);
    const atTier = collapseDur * 0.72 * frac;
    const spurtLifeMax = Math.min(activeEnd - atTier - 0.06, Math.max(0.55, collapseDur * 0.85 + cloudDur * 0.20));
    const spurtLifeMin = spurtLifeMax * 0.65;
    const spurtSpeed = (calm ? 1.9 : 3.7) + W * 0.4;

    // Horizontal dust jets shooting out both outer walls of each collapsing floor.
    const spurtCommon = {
      name: 'spurts',
      sprite: 'puff' as const,
      at: atTier,
      emit: Math.min(0.08, collapseDur * 0.1),
      life: [spurtLifeMin, spurtLifeMax] as const,
      spread: calm ? 0.34 : 0.44,
      speed: [spurtSpeed * 0.58, spurtSpeed] as const,
      drag: calm ? 2.1 : 2.5,
      // Gentle buoyancy lifts the sideways crack jets slightly as they decelerate into curling plumes.
      gravity: -0.35,
      size: [0.34 * puffScale, 0.58 * puffScale] as const,
      aspect: [1.15, 1.55] as const,
      rot: 'velocity' as const,
      sizeOver: keys([0, 0.42], [0.16, 1.0], [0.72, 1.25], [1, 0.08]),
      color: ['core', 'primary', 'secondary', 'secondary'] as const,
      alpha: calm ? 0.82 : 0.94,
      alphaOver: keys([0, 0], [0.06, 1], [0.58, 0.78], [1, 0]),
      glow: 0.22,
    };

    // Left wall spurt jet
    fx.sprites({
      ...spurtCommon,
      count: perTierSpurt * 0.42 * k,
      from: { shape: 'box', w: W * 0.2, h: H * 0.06, at: [-W * 0.44, yTier] },
      dir: LEFT - 0.06,
    });
    // Right wall spurt jet
    fx.sprites({
      ...spurtCommon,
      count: perTierSpurt * 0.42 * k,
      from: { shape: 'box', w: W * 0.2, h: H * 0.06, at: [W * 0.44, yTier] },
      dir: RIGHT + 0.06,
    });
    // Interior facade dust curtain dropping behind each collapsing floor.
    fx.sprites({
      name: 'spurts',
      sprite: 'puff',
      at: atTier + 0.02,
      count: Math.max(2, perTierSpurt * 0.28 * k),
      emit: 0.08,
      life: [spurtLifeMin * 0.9, spurtLifeMax * 0.95],
      from: { shape: 'line', from: [-W * 0.38, yTier], to: [W * 0.38, yTier] },
      dir: UP,
      spread: 2.0,
      speed: [0.35, 1.0],
      drag: 1.8,
      gravity: 1.5,
      size: [0.38 * puffScale, 0.62 * puffScale],
      sizeOver: keys([0, 0.38], [0.22, 1.0], [0.75, 1.22], [1, 0.08]),
      rot: [0, 6.28],
      spin: [-1.0, 1.0],
      color: ['primary', 'secondary', 'secondary', 'dark'],
      alpha: 0.84,
      alphaOver: keys([0, 0], [0.1, 0.92], [0.55, 0.72], [1, 0]),
      glow: 0.14,
    });

    // Structural rubble chunks dropping past lower tiers under real gravity, timed to impact near ground y = 0.
    const fallTime = Math.sqrt((2 * Math.max(0.4, yTier)) / GRAVITY);
    const maxLife = Math.min(activeEnd - atTier - 0.06, fallTime * 1.05);
    const minLife = Math.max(0.2, maxLife * 0.78);
    fx.sprites({
      name: 'debris',
      sprite: 'shard',
      at: atTier + 0.01,
      count: perTierDebris * k,
      emit: Math.min(0.14, collapseDur * 0.2),
      life: [minLife, maxLife],
      from: { shape: 'line', from: [-W * 0.48, yTier], to: [W * 0.48, yTier] },
      dir: UP,
      spread: 2.5,
      speed: calm ? [0.4, 1.2] : [0.8, 2.5],
      gravity: calm ? GRAVITY * 0.65 : GRAVITY,
      drag: 0.14,
      size: [0.13 * debrisScale, 0.29 * debrisScale],
      aspect: [1.05, 1.85],
      sizeOver: keys([0, 0.8], [0.12, 1], [0.86, 0.9], [1, 0.12]),
      rot: [0, 6.28],
      spin: calm ? [-3, 3] : [-8.5, 8.5],
      color: ['core', 'primary', 'secondary'],
      alphaOver: fade(0.05, 0.16),
      glow: 0.22,
    });
  }

  // ---- 3. Fine falling grit & splinter streaks during the collapse drop ----
  const gritDur = Math.min(activeEnd - 0.1, collapseDur * 1.15);
  fx.sprites({
    name: 'grit',
    sprite: 'spark',
    at: 0.02,
    count: Math.max(10, fx.p.debris * 0.48) * k,
    emit: collapseDur * 0.85,
    life: [0.28, Math.min(0.72, gritDur)],
    from: { shape: 'box', w: W * 0.96, h: H * 0.8, at: [0, H * 0.52] },
    dir: UP,
    spread: 2.8,
    speed: calm ? [0.5, 1.4] : [1.3, 3.4],
    gravity: calm ? GRAVITY * 0.6 : GRAVITY * 1.05,
    drag: 0.32,
    size: [0.06, 0.105],
    aspect: [2.2, 3.8],
    sizeOver: fall(0.45),
    alphaOver: fade(0.06, 0.35),
    color: ['core', 'primary', 'secondary'],
    glow: 0.8,
  });

  // ---- 4. Ground slam: floor shockwave & base rubble kick-up ----
  const waveRx = W * 0.56 + spread * 0.58;
  const waveRy = waveRx * 0.48;
  const waveDur = Math.min(0.46, cloudDur * 0.20);
  if (!calm) {
    if (flat) {
      fx.shape(solidRing, {
        name: 'shockwave',
        space: 'ground',
        at: slamAt,
        dur: waveDur,
        size: [waveRx * 1.1, waveRy * 1.1],
        color: 'primary',
        color2: 'core',
        glow: 0.4,
        p: {
          radius: ramp(0.22, 0.88, ease.outCubic),
          width: keys([0, 0.16], [0.25, 0.12], [0.85, 0.025], [1, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'shockwave',
        space: 'ground',
        at: slamAt,
        dur: waveDur,
        size: [waveRx * 1.12, waveRy * 1.12],
        color: 'primary',
        color2: 'core',
        alpha: keys([0, 0], [0.14, 0.78], [0.7, 0.32], [1, 0]),
        glow: 0.65,
        p: {
          radius: ramp(0.2, 0.86, ease.outCubic),
          width: ramp(0.16, 0.02, ease.out),
          bloom: 0.65,
        },
      });
    }
    if (soft) {
      fx.shape(glow, {
        name: 'shockwave',
        at: slamAt,
        dur: Math.min(0.35, cloudDur * 0.18),
        pos: [0, 0.26],
        size: [W * 0.75 + 0.7, 0.95],
        color: 'primary',
        color2: 'core',
        alpha: keys([0, 0], [0.16, 0.58], [1, 0]),
        glow: 0.85,
        p: { radius: 0.9, power: 1.9 },
      });
    }
  }

  // Heavy chunks kicked upward and outward when the main structure slams into the floor.
  const kickLifeMax = Math.min(activeEnd - slamAt - 0.08, 0.95);
  fx.sprites({
    name: 'debris',
    sprite: 'shard',
    at: slamAt,
    count: Math.max(6, fx.p.debris * 0.34) * k,
    emit: 0.14,
    life: [kickLifeMax * 0.58, kickLifeMax],
    from: { shape: 'box', w: W * 0.94, h: 0.28, at: [0, 0.16] },
    dir: UP,
    spread: 2.3,
    speed: calm ? [1.5, 2.9] : [3.0, 5.8],
    gravity: calm ? GRAVITY * 0.7 : GRAVITY,
    drag: 0.52,
    size: [0.15 * debrisScale, 0.30 * debrisScale],
    aspect: [1.1, 1.85],
    sizeOver: keys([0, 0.65], [0.14, 1], [0.82, 0.85], [1, 0.1]),
    rot: [0, 6.28],
    spin: calm ? [-3, 3] : [-9, 9],
    color: ['core', 'primary', 'secondary'],
    alphaOver: fade(0.05, 0.22),
    glow: 0.22,
  });

  // ---- 5. Huge rolling base dust cloud: thick overlapping billows swallowing the floor and thinning over ~3 s ----
  const cloudEmit = Math.min(0.42, cloudDur * 0.16);
  // Keep lives long enough that the cloud hangs visibly through ~88% of duration, then thins cleanly before activeEnd.
  const cloudLifeMax = Math.max(0.85, activeEnd - slamAt - cloudEmit - 0.04);
  const cloudLifeMin = cloudLifeMax * 0.88;
  const baseCount = fx.p.cloud * k;
  const puffBase = (0.68 + W * 0.08) * puffScale;

  // Soft-theme atmospheric haze inside the rolling cloud so feathery smoke puffs merge into one thick wall.
  if (soft) {
    fx.shape(glow, {
      name: 'baseCloud',
      at: slamAt + 0.05,
      dur: Math.max(0.8, activeEnd - slamAt - 0.08),
      pos: [0, 0.75 + H * 0.12],
      size: [
        ramp(W * 0.65 + 0.6, W * 0.62 + spread * 1.18, ease.outCubic),
        ramp(0.75, 1.25 + H * 0.28, ease.outCubic),
      ],
      color: 'secondary',
      color2: 'primary',
      alpha: keys([0, 0], [0.14, 0.34], [0.68, 0.24], [0.92, 0.06], [1, 0]),
      glow: 0.18,
      p: { radius: 0.92, power: 1.7 },
    });
  }

  // 5a. Deep grounded shadow body across the entire base (drawn first so lit rolling fronts sit on top for depth).
  fx.sprites({
    name: 'baseCloud',
    sprite: 'puff',
    at: slamAt,
    count: Math.max(8, baseCount * 0.28),
    emit: cloudEmit * 0.85,
    life: [cloudLifeMin * 0.94, cloudLifeMax * 0.98],
    from: { shape: 'box', w: W * 1.2, h: 0.48, at: [0, 0.34] },
    dir: UP,
    spread: 2.5,
    speed: [spread * 0.38, spread * 1.05],
    drag: 1.55,
    gravity: -0.25,
    size: [puffBase * 1.08, puffBase * 1.56],
    sizeOver: keys([0, 0.34], [0.14, 1.0], [0.72, 1.44], [1, 0.04]),
    rot: [0, 6.28],
    spin: [-0.4, 0.4],
    wobble: { amp: 0.07, freq: 0.45 },
    color: ['secondary', 'secondary', 'dark'],
    alpha: 0.8,
    alphaOver: keys([0, 0], [0.08, 0.94], [0.68, 0.84], [0.9, 0.36], [1, 0]),
    glow: 0.06,
  });

  // 5b. Dense floor-plane surge (`space: 'ground'`) hugging the footprint tightly so 3D & 2D both see a solid floor mat.
  fx.sprites({
    name: 'baseCloud',
    sprite: 'puff',
    space: 'ground',
    at: slamAt,
    count: Math.max(12, baseCount * 0.26),
    emit: cloudEmit,
    life: [cloudLifeMin, cloudLifeMax],
    from: { shape: 'disc', r: W * 0.34, at: [0, 0] },
    speed: [spread * (calm ? 0.16 : 0.22), spread * (calm ? 0.42 : 0.62)],
    drag: 1.75,
    size: [puffBase * 0.96, puffBase * 1.42],
    sizeOver: keys([0, 0.32], [0.14, 1.0], [0.7, 1.35], [1, 0.04]),
    rot: [0, 6.28],
    spin: [-0.5, 0.5],
    wobble: { amp: 0.06, freq: 0.5 },
    color: ['primary', 'secondary', 'secondary', 'dark'],
    alpha: 0.88,
    alphaOver: keys([0, 0], [0.08, 0.95], [0.66, 0.82], [0.89, 0.35], [1, 0]),
    glow: 0.14,
  });

  // 5c. Left and right sweeping floor-roll billows that barrel outward along the ground and curl upward at the flanks.
  const rollCommon = {
    name: 'baseCloud',
    sprite: 'puff' as const,
    at: slamAt + 0.02,
    emit: cloudEmit,
    life: [cloudLifeMin, cloudLifeMax] as const,
    spread: 0.62,
    speed: [spread * (calm ? 0.72 : 1.1), spread * (calm ? 1.3 : 2.1)] as const,
    drag: 1.48,
    gravity: -0.46,
    size: [puffBase * 1.02, puffBase * 1.6] as const,
    sizeOver: keys([0, 0.28], [0.16, 1.0], [0.7, 1.46], [1, 0.04]),
    rot: [0, 6.28] as const,
    spin: [-0.6, 0.6] as const,
    wobble: { amp: 0.08, freq: 0.45 },
    color: ['core', 'primary', 'secondary', 'secondary'] as const,
    alpha: 0.95,
    alphaOver: keys([0, 0], [0.08, 0.98], [0.66, 0.86], [0.89, 0.38], [1, 0]),
    glow: 0.16,
  };
  fx.sprites({
    ...rollCommon,
    count: Math.max(9, baseCount * 0.28),
    from: { shape: 'box', w: W * 0.46, h: 0.46, at: [-W * 0.28, 0.32] },
    dir: LEFT - 0.18,
  });
  fx.sprites({
    ...rollCommon,
    count: Math.max(9, baseCount * 0.28),
    from: { shape: 'box', w: W * 0.46, h: 0.46, at: [W * 0.28, 0.32] },
    dir: RIGHT + 0.18,
  });

  // ---- 6. Towering central billowing dome / rising dust plume swallowing the fallen structure and hanging ----
  const plumeAt = slamAt + 0.08;
  const plumeEmit = Math.min(0.55, cloudDur * 0.22);
  const plumeLifeMax = Math.max(0.8, activeEnd - plumeAt - plumeEmit - 0.04);
  const plumeLifeMin = plumeLifeMax * 0.86;
  const riseSpeed = 0.95 + H * 0.32;
  fx.sprites({
    name: 'plume',
    sprite: 'puff',
    at: plumeAt,
    count: Math.max(12, baseCount * 0.42),
    emit: plumeEmit,
    life: [plumeLifeMin, plumeLifeMax],
    from: { shape: 'box', w: W * 1.1, h: 0.56, at: [0, 0.45] },
    dir: UP,
    spread: 0.95,
    speed: [riseSpeed * 0.55, riseSpeed * (calm ? 0.95 : 1.38)],
    drag: 1.25,
    gravity: -(0.46 + H * 0.10),
    size: [puffBase * 0.98, puffBase * 1.58],
    sizeOver: keys([0, 0.3], [0.18, 1.0], [0.72, 1.46], [1, 0.04]),
    rot: [0, 6.28],
    spin: [-0.45, 0.45],
    wobble: { amp: 0.1, freq: 0.45 },
    color: ['core', 'primary', 'secondary', 'secondary'],
    alpha: 0.92,
    alphaOver: keys([0, 0], [0.1, 0.95], [0.68, 0.82], [0.9, 0.34], [1, 0]),
    glow: 0.16,
  });

  // Second late-drifting veil of thinner wisps so the cloud visibly hangs and thins right to the end of `duration`.
  const veilAt = slamAt + cloudDur * 0.24;
  const veilEmit = Math.min(0.45, cloudDur * 0.20);
  const veilLifeMax = Math.max(0.5, activeEnd - veilAt - veilEmit - 0.04);
  fx.sprites({
    name: 'plume',
    sprite: 'puff',
    at: veilAt,
    count: Math.max(6, baseCount * 0.20),
    emit: veilEmit,
    life: [veilLifeMax * 0.82, veilLifeMax],
    from: { shape: 'box', w: W + spread * 1.1, h: H * 0.35 + 0.5, at: [0, H * 0.28 + 0.35] },
    dir: UP,
    spread: 1.5,
    speed: [0.3, 0.85],
    drag: 1.4,
    gravity: -0.28,
    size: [puffBase * 0.82, puffBase * 1.32],
    sizeOver: keys([0, 0.35], [0.22, 1.0], [0.75, 1.25], [1, 0.04]),
    rot: [0, 6.28],
    spin: [-0.35, 0.35],
    wobble: { amp: 0.1, freq: 0.4 },
    color: ['primary', 'secondary', 'secondary'],
    alpha: soft ? 0.68 : 0.90,
    alphaOver: keys([0, 0], [0.18, 0.85], [0.64, 0.62], [1, 0]),
    glow: 0.12,
  });

  // Hanging airborne dust motes slowly drifting and settling across the clearing cloud.
  const moteAt = slamAt + 0.18;
  const moteEmit = Math.min(0.45, cloudDur * 0.20);
  const moteLifeMax = Math.max(0.55, activeEnd - moteAt - moteEmit - 0.04);
  fx.sprites({
    name: 'grit',
    sprite: 'mote',
    at: moteAt,
    count: Math.max(8, fx.p.cloud * 0.35) * k,
    emit: moteEmit,
    life: [moteLifeMax * 0.72, moteLifeMax],
    from: { shape: 'box', w: W + spread * 1.1, h: H * 0.48 + 0.55, at: [0, H * 0.28 + 0.3] },
    dir: UP,
    spread: 2.2,
    speed: [0.2, 0.72],
    drag: 1.2,
    gravity: 0.32,
    size: [0.06, 0.12],
    sizeOver: keys([0, 0.3], [0.2, 1], [0.78, 0.8], [1, 0.08]),
    alphaOver: fade(0.15, 0.32),
    wobble: { amp: 0.08, freq: 0.8 },
    color: ['core', 'primary', 'secondary'],
    glow: 0.45,
  });

  // ---- 7. Scene light ----
  fx.light({
    name: 'light',
    at: 0,
    dur: Math.min(activeEnd, collapseDur + 0.9),
    pos: [0, H * 0.28],
    color: 'primary',
    intensity: keys([0, 0.45], [0.55, 0.95], [0.72, calm ? 1.0 : 1.75], [1, 0]),
    radius: (W + spread) * 1.4,
  });

  // ---- 8. Long, rumbling camera shake (omitted in reduced motion) ----
  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.24 * kRoot });
    fx.feel({ at: collapseDur * 0.34, shake: 0.34 * kRoot });
    fx.feel({ at: collapseDur * 0.62, shake: 0.46 * kRoot });
    fx.feel({ at: slamAt, shake: 0.84 * kRoot, hitstop: 55, zoom: 0.045 });
    fx.feel({ at: slamAt + cloudDur * 0.16, shake: 0.46 * kRoot });
    fx.feel({ at: slamAt + cloudDur * 0.36, shake: 0.24 * kRoot });
  } else {
    fx.feel({ at: slamAt, hitstop: 40 });
  }

  // ---- 9. Timed collapse audio (kept identical in reduced motion) ----
  fx.sound('heavy', { at: 0, pitch: 0.72, volume: 0.75 });
  fx.sound('hit', { at: collapseDur * 0.34, pitch: 0.62, volume: 0.68 });
  fx.sound('heavy', { at: collapseDur * 0.64, pitch: 0.56, volume: 0.82 });
  fx.sound('explosion', { at: slamAt, pitch: 0.56, volume: 1.0 });
  fx.sound('thunder', { at: slamAt + 0.12, pitch: 0.64, volume: 0.78 });
  fx.sound('whoosh', { at: slamAt + 0.28, pitch: 0.52, volume: 0.58 });
}

export default defineEffect({
  id: 'destruction.collapse',
  title: 'Building collapse',
  category: 'destruction',
  use: 'A building, tower or bridge collapses floor by floor in dust spurts and falling rubble, then a massive base dust cloud rolls out and hangs; place at the base center on the ground.',
  find: {
    en: ['building collapse', 'collapse', 'demolition', 'tower fall', 'bridge collapse', 'structure fall', 'crumble', 'rubble', 'dust billow'],
    zh: ['建筑倒塌', '倒塌', '崩塌', '爆破拆除', '废墟尘埃', '高塔倒塌'],
  },
  events: ['break.wood', 'break.stone', 'explode.large'],
  timing: 'once',
  duration: MAX_DURATION,
  extent: 4.5,
  center: [0, 1.5],
  // At max height 5.4, width 4.6, cloudSpread 3.4 and debrisSize 1.8.
  extentMax: 9.2,
  params: {
    height: { default: 3.8, min: 1.5, max: 5.4, about: 'Height of the collapsing structure in units; taller drops crack spurts and rubble from higher up.' },
    width: { default: 2.6, min: 1.0, max: 4.6, about: 'Width of the structure in units; wider broadens the cracks, debris fall and base dust cloud.' },
    duration: { default: 3.9, min: 2.0, max: 4.2, about: 'Total time in seconds from the first fracture spurt until the dust cloud finishes clearing.' },
    tiers: { default: 4, min: 2, max: 6, about: 'Number of floors or height levels that rupture in sequence from top to bottom; rounded to a whole number.' },
    debris: { default: 36, min: 8, max: 72, about: 'Total rubble chunks tumbling down from the structure and kicking up at the base.' },
    debrisSize: { default: 1.0, min: 0.5, max: 1.8, about: 'Size of the falling rubble chunks, as a share of the usual chunk size.' },
    cloud: { default: 56, min: 18, max: 88, about: 'Number of dust billows rolling out from the base and rising into the hanging plume.' },
    cloudSpread: { default: 2.1, min: 0.8, max: 3.4, about: 'How far past the structure base the rolling floor dust cloud surges outward, in units.' },
  },
  variants: {
    tower: {
      about: 'A tall, narrow stone tower pancaking floor by floor across six rapid cracks with heavy falling blocks.',
      colors: { primary: '#c7b8a3', secondary: '#7a6e5e', accent: '#fff2d6', core: '#fff8ea', dark: '#3d362e' },
      params: { height: 5.2, width: 1.3, tiers: 6, debris: 58, debrisSize: 1.3, cloudSpread: 1.7 },
      shake: 1.2,
    },
    bridge: {
      about: 'A wide, low bridge span buckling across its length and sending a broad wall of dust surging along the ground.',
      colors: { primary: '#bfa68a', secondary: '#6e5946', accent: '#f5e2c4', core: '#fff3de', dark: '#382d23' },
      params: { height: 1.7, width: 4.4, tiers: 2, cloud: 70, cloudSpread: 3.0, debris: 48 },
      stretch: [1.12, 0.92],
    },
    demolition: {
      about: 'A controlled demolition with fiery floor charges, crisp shockwave, fast drop and dense ash plume.',
      colors: { primary: '#ff7a29', secondary: '#6b4d42', accent: '#ffe885', core: '#fff5d1', dark: '#2e221e' },
      params: { duration: 2.8, tiers: 5, cloud: 74, debris: 46, cloudSpread: 2.7 },
      parts: { fractures: { colors: ['#ff9d3b', '#ff3b1f', '#fff7cc'], glow: 1.6 } },
      shake: 1.4,
    },
    wooden: {
      about: 'A timber structure splintering quickly into sharp shards with a light, fast-clearing dust veil and no shockwave.',
      colors: { primary: '#c98b4b', secondary: '#754925', accent: '#f7d8a8', core: '#ffeed1', dark: '#3b2413' },
      params: { height: 2.5, width: 2.1, duration: 2.4, tiers: 3, debris: 54, debrisSize: 0.85, cloud: 24, cloudSpread: 1.3 },
      parts: { shockwave: { off: true } },
      sounds: { explosion: 'heavy' },
    },
    ruin: {
      about: 'An ancient mossy temple crumbling slowly in oversized stone boulders with a thick lingering cloud.',
      colors: { primary: '#8fa88c', secondary: '#4d6150', accent: '#d9ebd3', core: '#ebf7e6', dark: '#263329' },
      speed: 0.78,
      params: { height: 4.0, width: 3.1, duration: 4.2, tiers: 3, debris: 38, debrisSize: 1.65, cloud: 78, cloudSpread: 2.5 },
      parts: { fractures: { opacity: 0.7 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
