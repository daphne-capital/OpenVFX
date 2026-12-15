import { bump, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { scuteCarapace, seamBed, seamSocket } from '../../shapes/shield-tortoise-shell-plate-rise.ts';

type Params =
  | 'plateCount'
  | 'liftHeight'
  | 'liftSpeed'
  | 'plateSize'
  | 'seamSpread'
  | 'rimGlow'
  | 'grit'
  | 'glints';

// Pointy-top hex inradius inside each scute plate's local coordinates.
const HEX_R = 0.56;
// Oblique 3/4 dome perspective squash so vertical lift clearly reads as rising up off a back.
const SQUASH = 0.84;
// Total effect duration in seconds.
const DURATION = 1.6;
const SQRT3 = 1.7320508;

/** Both full and reduced-motion versions share one builder. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const k = Math.sqrt(fx.intensity);

  const count = Math.max(3, Math.min(11, Math.round(fx.p.plateCount)));
  const pSize = fx.p.plateSize;
  const liftH = calm ? fx.p.liftHeight * 0.48 : fx.p.liftHeight;
  const speed = fx.p.liftSpeed;
  const spread = calm ? fx.p.seamSpread * 0.45 : fx.p.seamSpread;
  const rimGlow = fx.p.rimGlow;

  // World inradius of one hex plate; adjacent centers sit at 2 * rWorld.
  const rWorld = HEX_R * pSize;
  const pitchX = rWorld * 1.03;
  const pitchY = rWorld * 1.03 * SQUASH;

  // Anchor the rest carapace slightly below center so lifted scutes float centered in frame.
  const baseY = -liftH * 0.38;
  // Center of the single carapace quad in world Y.
  const quadCenterY = baseY + liftH * 0.42;
  const shiftY = baseY - quadCenterY;

  // Exact bounding reach of the active scute cluster so the single quad never clips any edge.
  const maxGx = count <= 7 ? 2 : 3;
  const maxGy = count <= 3 ? 0 : SQRT3;
  const maxSlideX = maxGx === 3 ? 0.92 : 0.95;
  const maxRankX = maxGx === 3 ? 3 : 1;
  const reachX = maxGx * pitchX + spread * (0.7 + 0.24 * maxRankX) * maxSlideX + pSize * 0.84;
  const topReach = shiftY + maxGy * pitchY + spread * 1.18 * 0.78 * 0.62 + liftH * 1.15 + pSize * 0.84;
  const botReach = -shiftY + maxGy * pitchY + spread * 1.18 * 0.78 * 0.62 + pSize * 0.84;
  const quadHalf = Math.max(reachX, topReach, botReach) / 0.78;

  // Timing scaled by liftSpeed: plates open spine-outward, hold together, settle evenly, then close
  // cleanly from the outer rim inward so the shell never leaves a hollow ring at the end.
  const maxRank = count <= 3 ? 1 : count <= 7 ? 2 : 3;
  const stagger = (calm ? 0.032 : 0.062) / speed;
  const totalEnd = Math.min(DURATION - 0.1, 1.38 / Math.pow(speed, 0.55));
  const closeStep = (calm ? 0.022 : 0.042) / speed;
  const waveSpan = maxRank * stagger;
  const peakAt = waveSpan * 0.5 + (totalEnd - waveSpan) * 0.28;
  const settleAt = totalEnd * 0.72;

  // Approximate carapace half-width for the grounding dusk aura and expanding hex ward ripple.
  const shellSpan = (count <= 3 ? 1.52 : count <= 7 ? 1.92 : 2.42) * pSize;

  // ---- 1. Grounded dusk under-glow beneath the carapace dome.
  if (flat) {
    fx.shape(seamSocket, {
      name: 'duskAura',
      at: 0,
      dur: totalEnd * 0.92,
      pos: [0, baseY - 0.04],
      size: shellSpan * 1.08,
      color: 'secondary',
      color2: 'accent',
      color3: 'secondary',
      glow: 0,
      p: {
        size: keys([0, 0.26], [0.16, 0.56], [0.76, 0.56], [0.92, 0.3], [1, 0]),
        width: keys([0, 0.06 * chunk], [0.18, 0.12 * chunk], [0.76, 0.11 * chunk], [0.88, 0.045 * chunk], [0.93, 0], [1, 0]),
        cavity: keys([0, 0.45], [0.2, 0.78], [0.78, 0.55], [0.9, 0], [1, 0]),
        squash: SQUASH * 0.9,
        hot: 0.35,
      },
    });
  } else {
    fx.shape(glow, {
      name: 'duskAura',
      at: 0,
      dur: totalEnd * 0.98,
      pos: [0, baseY + 0.05],
      size: [shellSpan * 1.56, shellSpan * 1.3],
      color: 'secondary',
      color2: 'accent',
      glow: 0.76,
      alpha: keys([0, 0], [0.18, 0.48], [0.6, 0.42], [0.86, 0.14], [1, 0]),
      p: { power: 1.55 },
    });
  }

  // ---- 2. Expanding hexagonal ward ripple as the spine opens, plus a quiet lock ring on settle.
  const wardOpenDur = Math.min(0.58, 0.48 / Math.pow(speed, 0.65));
  fx.shape(seamSocket, {
    name: 'wardRing',
    at: 0.03,
    dur: wardOpenDur,
    pos: [0, baseY + 0.04],
    size: shellSpan * 1.44,
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.88,
    alpha: flat ? 1 : keys([0, 0.18], [0.18, 0.92], [0.68, 0.42], [1, 0]),
    p: {
      size: ramp(0.28, 0.76, ease.outCubic),
      width: flat
        ? keys([0, 0.12 * chunk], [0.35, 0.095 * chunk], [0.76, 0.055 * chunk], [0.84, 0], [1, 0])
        : ramp(0.105, 0.02, ease.outCubic),
      cavity: flat ? 0 : ramp(0.24, 0, ease.out),
      squash: SQUASH * 0.9,
      hot: ramp(0.95, 0.32),
    },
  });

  const lockAt = Math.min(DURATION - 0.38, Math.max(0.05 + wardOpenDur, settleAt));
  const lockDur = Math.min(DURATION - 0.06 - lockAt, 0.36 / Math.pow(speed, 0.5));
  if (lockDur > 0.14) {
    fx.shape(seamSocket, {
      name: 'wardRing',
      at: lockAt,
      dur: lockDur,
      pos: [0, baseY + 0.02],
      size: shellSpan * 1.24,
      color: 'accent',
      color2: 'core',
      color3: 'secondary',
      glow: flat ? 0 : 0.8,
      alpha: flat ? 1 : keys([0, 0], [0.24, 0.74], [0.68, 0.3], [1, 0]),
      p: {
        size: ramp(0.72, 0.42, ease.outCubic),
        width: flat
          ? keys([0, 0.055 * chunk], [0.25, 0.095 * chunk], [0.72, 0.052 * chunk], [0.8, 0], [1, 0])
          : keys([0, 0.03], [0.25, 0.08], [1, 0.015]),
        cavity: 0,
        squash: SQUASH * 0.9,
        hot: keys([0, 0.38], [0.3, 0.95], [1, 0.2]),
      },
    });
  }

  // ---- 3. Luminous hexagonal seam sockets revealed underneath all lifted scute plates (2 batches back-to-front).
  for (const startIdx of [0, 6]) {
    fx.shape(seamBed, {
      name: 'seamSockets',
      at: 0,
      dur: totalEnd,
      pos: [0, quadCenterY],
      size: quadHalf,
      color: 'accent',
      color2: 'core',
      color3: 'secondary',
      glow: flat ? 0 : 0.84,
      alpha: 1,
      p: {
        count,
        quad: quadHalf,
        pSize,
        spread,
        rim: rimGlow,
        stagger: stagger / totalEnd,
        closeStep: closeStep / totalEnd,
        squash: SQUASH,
        shiftY,
        chunk,
        startIdx,
      },
    });
  }

  // ---- 4. Beveled hexagonal tortoise scute plates rising from the spine and settling back (2 batches back-to-front).
  for (const startIdx of [0, 6]) {
    fx.shape(scuteCarapace, {
      name: 'scutes',
      at: 0,
      dur: totalEnd,
      pos: [0, quadCenterY],
      size: quadHalf,
      color: 'primary',
      color2: 'core',
      color3: 'secondary',
      glow: flat ? 0 : 0.66,
      alpha: 1,
      p: {
        count,
        quad: quadHalf,
        pSize,
        liftH,
        spread,
        rim: rimGlow,
        stagger: stagger / totalEnd,
        closeStep: closeStep / totalEnd,
        calm: calm ? 1 : 0,
        squash: SQUASH,
        shiftY,
        startIdx,
      },
    });
  }

  // ---- 5. Amber dusk grit puffing out of the opening seams and settling down under real gravity.
  const gritCount = fx.p.grit * k;
  const gritEmit = Math.min(0.42, waveSpan + 0.22 / speed);
  const gritAt = 0.06;
  const gritLifeMax = Math.max(0.44, Math.min(0.84, DURATION - 0.12 - gritAt - gritEmit));
  const gritLifeMin = gritLifeMax * 0.56;
  const gritSizeScale = (pixel ? 0.85 : 1.12) * (0.78 + 0.45 * pSize);

  fx.sprites({
    name: 'grit',
    at: gritAt,
    emit: gritEmit,
    sprite: 'mote',
    count: gritCount * 0.58,
    life: [gritLifeMin, gritLifeMax],
    from: { shape: 'ring', r: shellSpan * 0.72, at: [0, baseY] },
    dir: Math.PI * 0.5,
    spread: Math.PI * 1.15,
    speed: calm ? [0.55, 1.1] : [1.3, 2.55],
    drag: 1.85,
    gravity: 3.4,
    size: [0.055 * gritSizeScale, 0.115 * gritSizeScale],
    sizeOver: keys([0, 0.3], [0.18, 1], [0.72, 0.75], [1, 0]),
    ...(flat ? {} : { alphaOver: fall(0.55) }),
    color: ['core', 'accent'],
    glow: flat ? 0 : 0.9,
  });

  fx.sprites({
    name: 'grit',
    at: gritAt + 0.05,
    emit: gritEmit * 0.9,
    sprite: 'shard',
    count: gritCount * 0.42,
    life: [gritLifeMin * 0.9, gritLifeMax * 0.92],
    from: { shape: 'ring', r: shellSpan * 0.74, at: [0, baseY] },
    dir: Math.PI * 0.5,
    spread: Math.PI * 1.2,
    speed: calm ? [0.5, 1.0] : [1.2, 2.35],
    drag: 2.0,
    gravity: 3.9,
    size: [0.05 * gritSizeScale, 0.105 * gritSizeScale],
    aspect: pixel ? [1, 1.3] : [1.25, 1.9],
    rot: pixel ? 0 : [0, TAU],
    spin: calm || pixel ? 0 : [-6, 6],
    sizeOver: fall(0.35),
    ...(flat ? {} : { alphaOver: fall(0.5) }),
    color: ['primary', 'secondary'],
    glow: flat ? 0 : 0.72,
  });

  // ---- 6. Crisp dusk glints flashing along the raised bevel ridges and settling seams.
  const glintCount = fx.p.glints * k;
  const glintAt = Math.min(0.42, Math.max(0.12, peakAt * 0.72));
  const glintEmit = Math.min(0.4, totalEnd * 0.35);
  const glintLifeMax = Math.max(0.3, Math.min(0.58, DURATION - 0.12 - glintAt - glintEmit));
  fx.sprites({
    name: 'glints',
    at: glintAt,
    emit: glintEmit,
    sprite: 'flare',
    count: glintCount,
    life: [glintLifeMax * 0.55, glintLifeMax],
    from: { shape: 'disc', r: shellSpan * 0.76, at: [0, baseY + liftH * 0.45] },
    dir: Math.PI * 0.5,
    spread: Math.PI * 0.65,
    speed: calm ? [0.05, 0.18] : [0.16, 0.48],
    drag: 3.2,
    gravity: -0.25,
    size: [0.12 * gritSizeScale, 0.23 * gritSizeScale],
    sizeOver: bump(0.38),
    ...(flat ? {} : { alphaOver: bump(0.38) }),
    spin: calm ? 0 : [-2.4, 2.4],
    color: ['core', 'primary'],
    glow: flat ? 0 : 0.96,
  });

  // ---- 7. Warm point light swelling as the seams open and subsiding cleanly into dusk.
  fx.light({
    name: 'light',
    at: 0,
    dur: Math.min(DURATION - 0.04, totalEnd * 0.98),
    pos: [0, baseY + 0.12 + liftH * 0.45],
    color: 'core',
    radius: shellSpan * 2.1,
    intensity: keys([0, 0], [0.22, 1.05 * rimGlow], [0.6, 0.85 * rimGlow], [0.88, 0.25], [1, 0]),
  });

  // ---- Audio & camera feel.
  fx.sound('shield', { at: 0.02, volume: 0.78, pitch: 0.92 + 0.12 * speed });
  fx.sound('rise', { at: Math.min(0.55, peakAt * 0.65), volume: 0.42, pitch: 0.88 });
  fx.sound('heavy', { at: Math.min(1.15, lockAt), volume: 0.48, pitch: 0.86 });
  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.07, zoom: 0.014 });
    fx.feel({ at: Math.min(1.15, lockAt), shake: 0.05 });
  }
}

export default defineEffect({
  id: 'shield.tortoise-shell-plate-rise',
  title: 'Tortoise Shell Plate Rise',
  source: 'tortoise-shell-plate-rise/scute-hexagon-lift-dusk',
  category: 'shield',
  use:
    'A defensive carapace brace or transformation guard: beveled hexagonal tortoise scutes slide apart from the spine, ' +
    'lift on glowing seams of dusk light, puff fine grit and settle smoothly back into a locked shell.',
  find: {
    en: [
      'tortoise shell', 'scute', 'hexagon plates', 'carapace shield', 'shell guard',
      'plate rise', 'armor lift', 'parry', 'block', 'defensive brace', 'shapeshifter shell',
    ],
    zh: ['龟壳护盾', '六边形甲片', '甲壳升起', '防御格挡', '龟甲护体', '盾片展开'],
  },
  events: ['hit.blocked', 'shield.hit'],
  timing: 'once',
  duration: DURATION,
  attack: 0.22,
  extent: 2.0,
  extentMax: 3.1,
  params: {
    plateCount: {
      default: 7, min: 3, max: 11,
      about: 'Number of hexagonal carapace plates lifting in sequence from the spine outward; rounded to a whole number.',
    },
    liftHeight: {
      default: 0.46, min: 0.18, max: 0.85,
      about: 'How high each hexagonal plate rises above its glowing seam bed at peak lift, in units.',
    },
    liftSpeed: {
      default: 1.0, min: 0.65, max: 1.65,
      about: 'Speed of the lifting wave opening from the spine and settling back into dusk.',
    },
    plateSize: {
      default: 0.56, min: 0.36, max: 0.72,
      about: 'Size of each hexagonal tortoise scute plate, in units.',
    },
    seamSpread: {
      default: 0.24, min: 0.08, max: 0.48,
      about: 'How far the hexagon plates slide apart from the spine while lifted, in units.',
    },
    rimGlow: {
      default: 1.0, min: 0.3, max: 1.8,
      about: 'Brightness and thickness of the glowing underside rim and hexagonal seam light.',
    },
    grit: {
      default: 22, min: 0, max: 48,
      about: 'Amber dusk grit specks puffing out of the opening seams and drifting down; 0 for none.',
    },
    glints: {
      default: 10, min: 0, max: 24,
      about: 'Edge glints flashing along the raised plate bevels as they peak and settle; 0 for none.',
    },
  },
  variants: {
    amberDusk: {
      about: 'Warm dusk carapace: burnished amber scutes lifting over glowing honey-gold seams with drifting sunset grit.',
      colors: ['#c97b28', '#8a4c1d', '#ffb347', '#fff2c2'],
      params: { liftHeight: 0.52, rimGlow: 1.25, grit: 28 },
    },
    mossGrove: {
      about: 'Ancient forest tortoise shell: deep jade and moss plates parting slowly over emerald seam light.',
      colors: ['#3ea85c', '#246b47', '#9be858', '#ebffd0'],
      params: { liftSpeed: 0.75, seamSpread: 0.3, rimGlow: 1.1 },
    },
    stormBrace: {
      about: 'Sudden defensive burst: eleven wide iron-blue plates snapping high on electric seams with heavy grit and glints.',
      colors: ['#4b8fe8', '#2a4d8f', '#66f0ff', '#e8fbff'],
      params: { plateCount: 11, liftHeight: 0.72, liftSpeed: 1.5, seamSpread: 0.38, grit: 42, glints: 20 },
      shake: 1.6, pitch: 0.85,
    },
    compactSpine: {
      about: 'A tight three-plate spine ridge lift for a quick light parry or small creature.',
      params: { plateCount: 3, plateSize: 0.46, liftHeight: 0.34, liftSpeed: 1.35, grit: 10, glints: 6 },
      volume: 0.75, shake: 0.5, pitch: 1.25,
    },
    stoneSilent: {
      about: 'Clean carved carapace plates rising on quiet seams with ward ripples, grit and glints switched off.',
      params: { grit: 0, glints: 0, rimGlow: 0.85 },
      parts: { wardRing: { off: true } },
      volume: 0.6, shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
