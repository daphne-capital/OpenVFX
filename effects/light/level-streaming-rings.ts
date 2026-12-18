import { bump, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { lanternGroundRing, paperLantern, streamingRimArcs, villageRoof } from '../../shapes/light-level-streaming-rings.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'ringRadius'
  | 'glowWarmth'
  | 'revealSpeed'
  | 'houseCount'
  | 'roofSize'
  | 'lanternSize'
  | 'rimArcs'
  | 'motes';

const PERIOD = 2;

/** Natural radial spread inside the lantern circle so rooftops stay clear of the centre lantern and outer rim. */
const HOUSE_RADII = [0.56, 0.74, 0.61, 0.77, 0.58, 0.75, 0.64, 0.78] as const;

/** Builds both the full reactive effect and its calm reduced-motion counterpart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  const R = fx.p.ringRadius;
  const W = fx.p.glowWarmth;
  const houses = Math.max(3, Math.min(8, Math.round(fx.p.houseCount)));
  const roofQuad = Math.min(fx.p.roofSize, R * 0.32) * 1.36;
  const lanternQuad = Math.min(fx.p.lanternSize, R * 0.36) * 1.34;
  const arcCount = Math.max(2, Math.min(6, Math.round(fx.p.rimArcs)));

  // Snap streaming wave passes per 2 s period to an integer so every wave, rim tick and roof wake loops seamlessly.
  const passes = Math.max(1, Math.min(4, Math.round(fx.p.revealSpeed * 2)));
  const waveStep = PERIOD / passes;

  // Live reactive inputs: games may scale the ring radius or lantern warmth smoothly at runtime via handle.set().
  const liveR = (): number => Math.max(0.55, Math.min(1.25, fx.input('radius', 1)));
  const liveW = (): number => Math.max(0.35, Math.min(1.8, fx.input('warmth', 1)));

  // Clean release curves: outer rim arcs dissolve first while the circle holds, then roofs and ring contract inward.
  const groundClose = flat
    ? { size: keys([0, 1], [0.18, 1.02], [0.54, 0]), alpha: keys([0, 1], [0.22, 1], [0.54, 0]) }
    : { size: keys([0, 1], [0.18, 1], [0.58, 0]), alpha: keys([0, 1], [0.2, 0.9], [0.56, 0]) };
  const roofClose = { size: keys([0, 1], [0.14, 1], [0.46, 0]), alpha: keys([0, 1], [0.14, 1], [0.46, 0]) };
  const arcClose = { size: keys([0, 1], [0.2, 0]), alpha: keys([0, 1], [0.2, 0]) };
  const waveClose = { size: keys([0, 1], [0.24, 0]), alpha: keys([0, 1], [0.24, 0]) };
  const moteClose = { size: keys([0, 1], [0.36, 0]), alpha: keys([0, 1], [0.36, 0]) };

  // ---- 1. Warm packed-earth circle & notched streaming boundary (`groundRing`).
  const groundQuad = R / 0.72;
  fx.shape(lanternGroundRing, {
    name: 'groundRing',
    space: 'ground',
    dur: PERIOD,
    size: () => groundQuad * liveR(),
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.65,
    p: {
      radius: 0.72,
      warmth: () => W * liveW(),
      waves: passes,
      ticks: 12 + arcCount * 2,
      spin: calm ? 0 : 1,
      solid: flat ? 1 : 0,
    },
    close: groundClose,
  });

  // ---- 2. Concentric streaming reveal waves sweeping from the lantern to the boundary rim (`revealWave`).
  // Offset by 0.25 of waveStep so no wave starts or dies right on a 2 s loop boundary.
  const waveQuad = R / 0.64;
  if (flat) {
    fx.shape(solidRing, {
      name: 'revealWave',
      space: 'ground',
      at: waveStep * 0.25,
      dur: waveStep,
      size: (u) => (u < 0.78 ? waveQuad * liveR() : 0),
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: (u) => (u < 0.78 ? ramp(0.14, 0.64, ease.outCubic)(u / 0.78) : 0.64),
        width: (u) => (u < 0.78 ? ramp(0.1, 0, ease.out)(u / 0.78) : 0),
      },
      close: waveClose,
    });
  } else {
    fx.shape(ring, {
      name: 'revealWave',
      space: 'ground',
      at: waveStep * 0.25,
      dur: waveStep,
      size: (u) => (u < 0.82 ? waveQuad * liveR() : 0),
      color: 'core',
      color2: 'accent',
      glow: 0.9,
      alpha: (u) => (u < 0.82 ? fall(0.25, ease.out)(u / 0.82) * Math.min(1, 0.58 + 0.35 * W * liveW()) : 0),
      p: {
        radius: (u) => (u < 0.82 ? ramp(0.12, 0.64, ease.outCubic)(u / 0.82) : 0.64),
        width: (u) => (u < 0.82 ? ramp(0.11, 0.024, ease.outCubic)(u / 0.82) : 0.024),
      },
      close: waveClose,
    });
  }

  // ---- 3. Orbiting streaming boundary arcs tracing the dark outer rim (`arcs`).
  fx.shape(streamingRimArcs, {
    name: 'arcs',
    space: 'ground',
    dur: PERIOD,
    size: () => (R * 1.01 * liveR()) / 0.72,
    color: 'accent',
    color2: 'secondary',
    glow: 0.78,
    alpha: flat ? 1 : 0.9,
    p: {
      radius: 0.72,
      count: arcCount,
      span: 0.58,
      width: (flat ? 0.052 : 0.042) * (0.9 + 0.15 * (R / 2)),
      spin: calm ? 0 : 1,
      solid: flat ? 1 : 0,
    },
    close: arcClose,
  });

  // ---- 4. Village house roofs waking one at a time inside the warm circle (`roofs`).
  // Placed in ground space so every cottage stays anchored inside the streaming circle in top-down, side-view and 3D.
  for (let i = 0; i < houses; i += 1) {
    const rFrac = HOUSE_RADII[i % HOUSE_RADII.length] ?? 0.66;
    const ang = (i / houses) * TAU + 0.38;
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    // Sequential wake phase across houses so each roof lights up one at a time in clear order.
    const arrive = (0.14 + (i / houses) * 0.72) % 1;

    const wakeAt = (u: number): number => {
      const cyc = ((u * passes - arrive) % 1 + 1) % 1;
      const pulse = cyc < 0.62 ? bump(0.22)(cyc / 0.62) : 0;
      return 0.16 + 0.84 * pulse;
    };

    const houseScale = 0.88 + (i % 3) * 0.09;
    fx.shape(villageRoof, {
      name: 'roofs',
      space: 'ground',
      dur: PERIOD,
      pos: () => {
        const rr = R * rFrac * liveR();
        return [ux * rr, uy * rr];
      },
      size: (u) => {
        const w = wakeAt(u);
        return roofQuad * houseScale * (0.76 + 0.28 * w);
      },
      color: 'primary',
      color2: 'secondary',
      color3: 'core',
      glow: 0.58,
      p: {
        wake: wakeAt,
        warmth: () => W * liveW(),
        solid: flat ? 1 : 0,
      },
      close: roofClose,
    });
  }

  // ---- 5. Central lifted paper lantern & warm point light (`lantern`).
  fx.shape(paperLantern, {
    name: 'lantern',
    dur: PERIOD,
    pos: (u) => [0, 0.14 + (calm ? 0 : Math.sin(u * TAU) * 0.06)],
    size: () => lanternQuad * (0.94 + 0.08 * Math.min(1.5, liveW())),
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.82,
    p: {
      warmth: () => W * liveW(),
      sway: (u) => (calm ? 0 : Math.sin(u * TAU) * 0.08),
      flicker: calm ? 0 : 3,
      solid: flat ? 1 : 0,
    },
    close: groundClose,
  });

  fx.light({
    name: 'lantern',
    dur: PERIOD,
    pos: [0, 0.14],
    color: 'primary',
    radius: R * 1.45,
    intensity: (u) => (0.7 + 0.4 * W * liveW()) * (calm ? 1 : 0.92 + 0.08 * Math.sin(u * 3 * TAU)),
    close: { alpha: keys([0, 1], [0.5, 0]) },
  });

  // ---- 6. Drifting lantern embers (buoyant rise), roof wake glints & settling rim sparks (`motes`).
  // Emitted together after all shapes so every sprite layer batches cleanly within the draw-item budget.
  if (fx.p.motes > 0) {
    for (let i = 0; i < houses; i += 1) {
      const rFrac = HOUSE_RADII[i % HOUSE_RADII.length] ?? 0.66;
      const ang = (i / houses) * TAU + 0.38;
      const arrive = (0.14 + (i / houses) * 0.72) % 1;
      const glintAt = ((arrive * waveStep) % PERIOD + PERIOD) % PERIOD;
      const safeAt = glintAt < 0.06 || glintAt > PERIOD - 0.06 ? 0.12 : glintAt;
      const hx = Math.cos(ang) * R * rFrac * 0.85;
      const hy = Math.sin(ang) * R * rFrac * 0.52 + 0.12;
      fx.sprites({
        name: 'motes',
        at: safeAt,
        dur: waveStep,
        sprite: 'flare',
        count: Math.max(1, Math.round((fx.p.motes / 12) * k)),
        life: [0.28, Math.min(0.46, waveStep * 0.85)],
        from: { shape: 'box', w: 0.14, h: 0.06, at: [hx, hy] },
        dir: Math.PI / 2,
        spread: 0.55,
        speed: [0.3, 0.68],
        drag: 2.2,
        gravity: -1.0,
        size: [0.09, 0.145],
        sizeOver: bump(0.32),
        alphaOver: flat ? 1 : bump(0.35),
        spin: calm ? 0 : [-2.4, 2.4],
        color: ['core', 'accent'],
        glow: 0.92,
        close: moteClose,
      });
    }

    // Rising warm paper-lantern embers drifting up from the lifted centre lantern.
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: fx.p.motes * 0.7 * fx.intensity,
      life: [0.5, 1.0],
      from: { shape: 'disc', r: fx.p.lanternSize * 0.85, at: [0, 0.18] },
      dir: Math.PI / 2,
      spread: 1.45,
      speed: [0.25, 0.65],
      drag: 1.8,
      gravity: -1.2,
      size: [0.075, 0.125],
      sizeOver: bump(0.32),
      alphaOver: flat ? 1 : bump(0.35),
      color: ['core', 'accent', 'primary'],
      glow: 0.88,
      close: moteClose,
    });

    // Subtle settling earth/dew sparkles around the inner village ring under real downward gravity.
    fx.sprites({
      name: 'motes',
      sprite: 'spark',
      rate: fx.p.motes * 0.45 * fx.intensity,
      life: [0.35, 0.5],
      from: { shape: 'box', w: R * 1.15, h: R * 0.55, at: [0, 0.1] },
      dir: Math.PI / 2,
      spread: 1.7,
      speed: [0.4, 0.95],
      gravity: 3.8,
      size: [0.06, 0.095],
      aspect: pixel ? [1.2, 1.6] : [1.6, 2.5],
      sizeOver: fall(0.3),
      alphaOver: flat ? 1 : fall(0.4),
      color: ['accent', 'secondary'],
      glow: 0.78,
      close: moteClose,
    });

    // Soft closing lantern embers released when the streaming ring ends (`when: 'stop'`).
    fx.sprites({
      name: 'motes',
      when: 'stop',
      at: 0.02,
      sprite: 'flare',
      count: Math.max(4, Math.round(fx.p.motes * 0.55 * k)),
      emit: 0.05,
      life: [0.18, 0.26],
      from: { shape: 'disc', r: fx.p.lanternSize * 0.75, at: [0, 0.14] },
      dir: Math.PI / 2,
      spread: 1.8,
      speed: [0.45, 1.05],
      drag: 2.2,
      gravity: -1.4,
      size: [0.085, 0.14],
      sizeOver: bump(0.3),
      alphaOver: flat ? 1 : bump(0.35),
      spin: calm ? 0 : [-2.5, 2.5],
      color: ['core', 'accent', 'primary'],
      glow: 0.92,
    });
  }

  // ---- 7. Sound and subtle feel.
  fx.sound('portal', { loop: true, volume: 0.3, pitch: 1.25 });
  fx.sound('sparkle', { at: 0.06, volume: 0.5, pitch: 1.05 });
  fx.sound('pop', { when: 'stop', volume: 0.45, pitch: 0.9 });
  if (!calm) {
    fx.feel({ zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'light.level-streaming-rings',
  title: 'Level streaming rings',
  category: 'light',
  kind: 'rings',
  objects: ['roofs', 'lantern'],
  source: 'level-streaming-rings/lantern-ring-first-glow',
  use: 'A lifted paper lantern spreads a warm streaming circle across dark ground, waking miniature village roofs one at a time while the outer rim stays notched and alive; place centred on the traveller and drive radius or warmth live.',
  find: {
    en: ['level streaming', 'lantern ring', 'reveal ring', 'fog of war', 'world load', 'village wake', 'paper lantern', 'warm circle'],
    zh: ['场景流式加载', '灯笼光环', '区域揭示', '探索光圈', '纸灯笼', '村庄点亮'],
  },
  events: ['objective', 'ambient.fireflies'],
  timing: 'reactive',
  duration: PERIOD,
  attack: 0.24,
  release: 0.5,
  extent: 3.15,
  extentMax: 4.75,
  params: {
    ringRadius: {
      default: 2.0,
      min: 1.45,
      max: 3.0,
      about: 'Radius of the warm lantern streaming circle across the ground in units. Also responds live to handle.set("radius", n).',
    },
    glowWarmth: {
      default: 1.0,
      min: 0.35,
      max: 1.8,
      about: 'Warmth and fullness of the lantern pool, glowing windows and light aura. Also responds live to handle.set("warmth", n).',
    },
    revealSpeed: {
      default: 1.0,
      min: 0.5,
      max: 2.0,
      about: 'Streaming reveal wave pace; snaps to 1 to 4 whole wave passes per 2 s cycle so the loop stays seamless.',
    },
    houseCount: {
      default: 6,
      min: 3,
      max: 8,
      about: 'Number of village house roofs waking inside the lantern circle; rounded to a whole number.',
    },
    roofSize: {
      default: 0.48,
      min: 0.3,
      max: 0.58,
      about: 'Scale of each gabled village house roof and glowing window silhouette in units.',
    },
    lanternSize: {
      default: 0.56,
      min: 0.36,
      max: 0.66,
      about: 'Size of the lifted paper lantern hanging at the centre of the ring in units.',
    },
    rimArcs: {
      default: 4,
      min: 2,
      max: 6,
      about: 'Number of glowing streaming boundary arcs tracing the outer rim; rounded to a whole number.',
    },
    motes: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Warm lantern embers, chimney glints and boundary sparks per second; 0 for none.',
    },
  },
  variants: {
    villageDawn: {
      about: 'A warm amber-and-honey paper lantern spreading a broad hearth circle across a sleeping village.',
      colors: ['#ffb84d', '#d96b2b', '#fff1b8'],
      params: { glowWarmth: 1.35, ringRadius: 2.3, motes: 18 },
    },
    moonlitWatch: {
      about: 'A cool silver-cyan night lantern waking a tight cluster of rooftops with brisk streaming boundary arcs.',
      colors: ['#6ee7ff', '#3a66d8', '#e6fbff'],
      params: { ringRadius: 1.65, revealSpeed: 1.5, houseCount: 5, rimArcs: 6 },
    },
    festivalRing: {
      about: 'A bright vermilion-and-gold festival lantern pulsing swiftly across eight rooftops with dense rising sparks.',
      colors: ['#ff5252', '#ffaa2b', '#fff59d'],
      params: { houseCount: 8, revealSpeed: 2.0, motes: 28, lanternSize: 0.66 },
      volume: 1.2,
    },
    quietHearth: {
      about: 'A small, calm hearth circle with slow waves and no drifting embers, for subtle background streaming.',
      params: { ringRadius: 1.5, revealSpeed: 0.5, glowWarmth: 0.65, motes: 0 },
      parts: { motes: { off: true } },
      volume: 0.6,
    },
    shadowReveal: {
      about: 'A dark indigo wave expands through concentric rings to reveal the edge of a shadowed area.',
      colors: ['#393065', '#181429', '#8077bc'],
      params: { ringRadius: 2.25, revealSpeed: 0.5, glowWarmth: 0.6, motes: 0 },
      glow: 0.12,
      parts: { roofs: { off: true }, lantern: { off: true }, arcs: { off: true } },
    },
    warmRipples: {
      about: 'Rings of golden light spread outward from the centre and fade into a soft amber glow.',
      colors: ['#ffab38', '#894011', '#ffa820'],
      params: { ringRadius: 2.3, revealSpeed: 0.5, glowWarmth: 0.8, rimArcs: 2, motes: 0 },
      glow: 0.65,
      parts: { roofs: { off: true }, lantern: { off: true }, arcs: { off: true } },
    },
    warmRoofLights: {
      about: 'Warm amber windows light up one by one beneath dark slate roofs.',
      colors: ['#465470', '#29324a', '#ffb039', '#ffa637'],
      params: { ringRadius: 1.82, roofSize: 0.58, houseCount: 4, revealSpeed: 0.5, glowWarmth: 1.15, motes: 0 },
      parts: {
        groundRing: { colors: ['#26324a', '#13192b', '#435371', '#516382'] },
        revealWave: { off: true },
        arcs: { off: true },
        lantern: { off: true },
        roofs: { size: 1.75 },
      },
    },
    wideHorizon: {
      about: 'A broad high-reach streaming ring waking oversized rooftops across a wide expanse of terrain.',
      params: { ringRadius: 2.85, roofSize: 0.56, houseCount: 7, rimArcs: 5 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
