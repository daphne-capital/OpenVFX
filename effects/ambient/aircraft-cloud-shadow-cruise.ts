import { bump, clamp01, defineEffect, ease, fade, fall, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  cloudDeckShadow,
  cruiseAirframe,
  cumulusCloudDeck,
} from '../../shapes/ambient-aircraft-cloud-shadow-cruise.ts';

type CruiseParams =
  | 'airframeSize'
  | 'glideSpeed'
  | 'shadowDarkness'
  | 'deckSpan'
  | 'towerHeight'
  | 'noseDip'
  | 'wakeWidth'
  | 'mistRate';

/** 3 s period is an exact whole number of steps at both 15 fps (toon) and 12 fps (pixel). */
const PERIOD = 3;
const ATTACK = 0.18;
const RELEASE = 0.55;

/** Clean solid close over release: brief hold, then brisk shrink to 0 by e = 0.58 so flat & soft themes never ghost. */
function closeScale(e: number): number {
  if (e < 0.1) return 1 + 0.03 * ease.out(e / 0.1);
  if (e >= 0.58) return 0;
  return 1.03 * (1 - ease.in((e - 0.1) / 0.48));
}

function buildCruise(fx: Fx<CruiseParams>, calm: boolean): void {
  const { airframeSize, shadowDarkness, deckSpan, towerHeight, noseDip, wakeWidth, mistRate } = fx.p;
  // Whole number of passes per 3 s period so U = 0 and U = 1 align seamlessly.
  const passes = Math.max(1, Math.min(4, Math.round(fx.p.glideSpeed)));
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const k = Math.sqrt(fx.intensity);
  const deckW = deckSpan * 1.32 * k;
  const deckH = (1.35 + 0.32 * towerHeight) * (deckSpan / 1.75) * k;
  const travelSpan = deckSpan * 0.86;
  // Subtle seeded flight-line elevation keeps every seed visually distinct while gliding right over the bright cloud tops.
  const cruiseOffsetY = (fx.rand.next() - 0.5) * 0.14;
  const phaseShift = fx.rand.next();

  // Compute the airframe's steady horizontal glide + gentle nose dip over each rounded cumulus tower.
  const passProgress = (u: number): number => {
    const raw = (u * passes + phaseShift) % 1;
    return raw < 0 ? raw + 1 : raw;
  };
  const planeX = (u: number): number => {
    const t = calm ? 0.5 + 0.22 * Math.sin(u * TAU) : passProgress(u);
    return (t * 2 - 1) * travelSpan;
  };
  // Smooth rounded cumulus skyline altitude along x, causing a gentle nose dip as each tower passes.
  const towerWave = (x: number): number => Math.sin((x / Math.max(deckSpan, 0.5)) * Math.PI * 2.2);
  const planeY = (u: number): number => {
    const x = planeX(u);
    // Glides directly across the bright sunlit upper crowns of the cumulus towers!
    const baseAlt = (0.04 + 0.2 * towerHeight) * (deckSpan / 1.75) + cruiseOffsetY;
    const dip = (calm ? 0.025 : 0.095 * noseDip) * towerWave(x);
    return baseAlt + dip;
  };
  // Nose dips downward (negative rotation along +x) as the airframe clears each rounded tower crest.
  const planePitch = (u: number): number => {
    if (calm) return -0.04;
    const x = planeX(u);
    return -0.17 * noseDip * Math.cos((x / Math.max(deckSpan, 0.5)) * Math.PI * 2.2);
  };
  // Smoothly enters at the left edge and leaves at the right edge of the cloud frame without popping.
  const edgePresence = (u: number): number => {
    if (calm) return 1;
    const t = passProgress(u);
    const enter = smooth01(t / 0.11);
    const leave = smooth01((1 - t) / 0.11);
    return Math.min(enter, leave);
  };

  const deckClose = {
    size: (e: number) => (closeScale(e) < 0.24 ? 0 : closeScale(e)),
    alpha: soft ? keys([0, 1], [0.4, 1], [0.56, 0]) : 1,
    p: { scale: keys([0, 1], [0.46, 0.95], [0.56, 0]) },
  };
  const craftClose = {
    size: (e: number) => (closeScale(e) < 0.24 ? 0 : closeScale(e)),
    alpha: soft ? keys([0, 1], [0.38, 1], [0.54, 0]) : 1,
    p: { scale: keys([0, 1], [0.44, 0.95], [0.54, 0]) },
  };
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  const deckParams = {
    scale: 1,
    towerHeight,
    scrollCycles: passes,
    calm: calm ? 1 : 0,
    glow: soft ? 0.5 : 0,
  };
  const craftQuad = 0.98 * airframeSize * Math.sqrt(deckSpan / 1.75) * k;
  const shadowQuad = 0.86 * airframeSize * Math.sqrt(deckSpan / 1.75) * k;
  const shadowDropY = (0.38 + 0.08 * towerHeight) * (deckSpan / 1.75);

  // ---- Flat-theme solid opening (grows smoothly so attack never draws a half-faded grey slab)
  if (flat) {
    const grow = (u: number): number => 0.32 + 0.68 * ease.outBack(u);
    fx.shape(cumulusCloudDeck, {
      name: 'cumulusDeck',
      loop: false,
      dur: ATTACK,
      pos: [0, -0.06],
      size: [(u) => deckW * grow(u), (u) => deckH * grow(u)],
      color: 'primary',
      color2: 'secondary',
      color3: own('cumulusDeck') ? 'primary' : 'accent',
      glow: 0.1,
      p: { ...deckParams, calm: 1 },
      close: deckClose,
    });
  }

  const loopAt = flat ? ATTACK : 0;

  // 1. Bright rounded cumulus cloud deck rolling steadily beneath the cruising flight path.
  fx.shape(cumulusCloudDeck, {
    name: 'cumulusDeck',
    at: loopAt,
    pos: [0, -0.06],
    size: [deckW, deckH],
    color: 'primary',
    color2: 'secondary',
    color3: own('cumulusDeck') ? 'primary' : 'accent',
    glow: soft ? 0.52 : 0.1,
    p: deckParams,
    close: deckClose,
  });

  // 2. Aircraft cast shadow and subtle atmospheric glory halo gliding along the rounded cumulus tops below.
  fx.shape(cloudDeckShadow, {
    name: 'cloudShadow',
    at: loopAt,
    pos: (u) => [planeX(u) - 0.12 * airframeSize, planeY(u) - shadowDropY + 0.05 * towerWave(planeX(u))],
    size: (u) => shadowQuad * edgePresence(u),
    rot: (u) => planePitch(u) * 0.45,
    color: 'secondary',
    color2: 'accent',
    color3: hot('cloudShadow'),
    // Zero additive glow so the cast shadow truly darkens/occludes the bright cloud tops in every theme.
    glow: 0,
    p: {
      scale: 1,
      darkness: shadowDarkness,
      glow: soft ? 0.55 : 0,
    },
    close: craftClose,
  });

  // 3. Twin contrail wake ribbons streaming cleanly behind the swept wings across the cumulus deck.
  const wakeW = 0.082 * wakeWidth * Math.sqrt(airframeSize) * k;
  const wakeLen = 1.1 * Math.min(1.3, deckSpan / 1.5);
  const contrailCount = calm ? 1 : 2;
  for (let i = 0; i < contrailCount; i += 1) {
    const wingYOff = (i === 0 ? -0.22 : 0.18) * craftQuad;
    const wingXOff = -0.18 * craftQuad;
    fx.ribbon({
      name: 'contrails',
      at: loopAt,
      width: (u) => wakeW * edgePresence(u),
      taper: (s) => Math.sin(s * Math.PI * 0.88) * (0.25 + 0.75 * s),
      color: own('contrails') ? ['secondary', 'primary'] : soft ? ['accent', 'core', 'primary'] : ['accent', 'primary'],
      alpha: (u) => edgePresence(u),
      glow: soft ? 0.7 : 0.12,
      segments: 18,
      close: { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.35, 0]) },
      path: (s, u) => {
        // s = 1 sits right at the wingtip; s = 0 trails behind along -x with gentle turbulence drift.
        const headX = planeX(u) + wingXOff;
        const headY = planeY(u) + wingYOff;
        const behind = (1 - s) * wakeLen;
        const x = Math.max(-travelSpan * 1.08, headX - behind);
        const ripple = (calm ? 0.01 : 0.035) * Math.sin(s * TAU * 1.5 + u * TAU * passes + i * 2.1);
        return [x, headY + ripple];
      },
    });
  }

  // 4. Dark swept-wing airframe silhouette sliding across the bright cumulus tops and dipping its nose over each tower.
  fx.shape(cruiseAirframe, {
    name: 'airframe',
    at: loopAt,
    pos: (u) => [planeX(u), planeY(u)],
    size: (u) => craftQuad * edgePresence(u),
    rot: (u) => planePitch(u),
    color: 'secondary',
    color2: 'accent',
    color3: hot('airframe'),
    // Normal occlusion (glow 0) keeps the flat dark silhouette razor-crisp against bright clouds even in neon.
    glow: 0,
    p: {
      scale: 1,
      darkness: shadowDarkness,
      glow: soft ? 0.35 : 0,
    },
    close: craftClose,
  });

  // 5. Sunlit cloud mist puffs drifting along the cumulus ridge (life 1.0 divides 3.0 s cleanly).
  const puffRate = mistRate * (calm ? 0.45 : 1) * fx.intensity;
  const puffSizeOver = pixel ? keys([0, 0.3], [0.22, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.3], [0.22, 1], [0.75, 0.8], [1, 0.15]);
  fx.sprites({
    name: 'cloudMist',
    sprite: 'puff',
    rate: puffRate,
    life: [0.65, 1],
    from: { shape: 'box', w: deckSpan * 1.6, h: 0.45 * towerHeight, at: [0, -0.18] },
    dir: Math.PI,
    spread: 0.65,
    speed: [0.35 * (0.65 + 0.35 * passes), 0.9 * (0.65 + 0.35 * passes)],
    drag: 0.9,
    // Gentle convective cloud lift (real negative gravity: gravity: 0 visibly halts the upward billow).
    gravity: -0.65,
    wobble: calm ? undefined : { amp: 0.07, freq: 1.4 },
    size: pixel ? [0.065, 0.11] : [0.085, 0.16],
    sizeOver: puffSizeOver,
    alphaOver: pixel ? undefined : fade(0.18, 0.38),
    color: own('cloudMist') ? ['primary', 'secondary'] : soft ? ['accent', 'primary', 'secondary'] : ['accent', 'primary'],
    glow: soft ? 0.55 : 0.1,
    close: shrinkOut,
  });

  // 6. Crisp high-altitude sunlit glints sparkling along the cloud ridge and wing flight line (life 0.5 divides 3.0 s cleanly).
  const glintRate = (5 + 3.5 * passes) * (calm ? 0.4 : 1) * fx.intensity;
  fx.sprites({
    name: 'wingGlints',
    sprite: 'flare',
    rate: glintRate,
    life: [0.32, 0.5],
    from: { shape: 'box', w: deckSpan * 1.5, h: 0.45, at: [0, 0.16 + cruiseOffsetY] },
    dir: Math.PI,
    spread: 0.7,
    speed: [0.25, 0.75],
    drag: 1.8,
    gravity: -0.25,
    spin: calm || pixel ? 0 : [-2, 2],
    size: pixel ? [0.07, 0.1] : [0.085, 0.14],
    sizeOver: bump(0.35),
    alphaOver: pixel ? undefined : bump(0.35),
    color: own('wingGlints') ? ['primary', 'secondary'] : soft ? ['core', 'accent', 'primary'] : ['accent', 'primary'],
    glow: soft ? 0.88 : 0.15,
    close: shrinkOut,
  });

  // Bright high-altitude sunlight pool breathing gently across the cloud tops.
  fx.light({
    name: 'light',
    at: loopAt,
    pos: [0, 0.2],
    color: 'primary',
    intensity: (u) => 0.48 + 0.24 * pulse(passes)(u),
    radius: deckSpan * 1.9,
    close: { alpha: fall(0) },
  });

  // Soft dissipation puff on stop() finishing cleanly well before RELEASE ends.
  const stopMist = Math.max(4, Math.round(mistRate * 0.4 * (calm ? 0.5 : 1) * fx.intensity));
  fx.sprites({
    name: 'cloudMist',
    when: 'stop',
    sprite: 'puff',
    count: stopMist,
    emit: 0.08,
    life: [0.18, 0.28],
    from: { shape: 'box', w: deckSpan * 1.3, h: 0.4 },
    dir: Math.PI,
    spread: 1.1,
    speed: [0.55, 1.35],
    drag: 2.2,
    gravity: -0.6,
    size: pixel ? [0.065, 0.1] : [0.08, 0.14],
    sizeOver: keys([0, 0.7], [0.4, 1], [1, 0]),
    alphaOver: pixel ? undefined : fade(0.08, 0.35),
    color: own('cloudMist') ? ['primary', 'secondary'] : ['core', 'primary'],
    glow: soft ? 0.55 : 0.1,
  });

  if (!calm) {
    fx.feel({ at: 0.02, shake: 0.025, zoom: 0.01 });
  }

  // Quiet high-altitude cruise audio: slipstream entry, low steady cabin/engine hum until stop, and soft exit sweep.
  fx.sound('whoosh', { at: 0.02, pitch: 0.88, volume: 0.4 });
  fx.sound('charge', { at: 0.1, loop: true, pitch: 0.55 + 0.12 * passes, volume: 0.22 });
  fx.sound('sweep', { when: 'stop', pitch: 0.92, volume: 0.36 });
}

function smooth01(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

export default defineEffect({
  id: 'ambient.aircraft-cloud-shadow-cruise',
  title: 'Aircraft Cloud Shadow Cruise',
  category: 'ambient',
  kind: 'shadow',
  objects: ['airframe'],
  use: 'A dark swept-wing airframe glides across sunlit cumulus cloud tops, dipping its nose over each rounded tower with a cast shadow and contrail wake; place over sky vistas, travel maps or aerial scenes.',
  find: {
    en: ['aircraft shadow', 'cloud cruise', 'cumulus deck', 'plane silhouette', 'contrail', 'aerial sky', 'airframe', 'flying'],
    zh: ['飞机云影巡航', '积云机影', '飞机剪影', '云海巡航', '尾迹云', '高空飞行'],
  },
  events: ['weather.fog', 'ambient.dust', 'slide'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.5,
  extentMax: 4.3,
  elemental: true,
  source: 'aircraft-cloud-shadow-cruise/dark-airframe-glide-over-cumulus',
  params: {
    airframeSize: {
      default: 1,
      min: 0.55,
      max: 1.55,
      about: 'Size of the cruising dark airframe silhouette and its cast shadow on the cumulus tops.',
    },
    glideSpeed: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Cruising passes the airframe completes across the cloud deck every 3 s; rounded to a whole number.',
    },
    shadowDarkness: {
      default: 0.82,
      min: 0.25,
      max: 1,
      about: 'How dark and stark the flat airframe outline and cast cloud shadow appear against the bright cumulus.',
    },
    deckSpan: {
      default: 1.75,
      min: 1.15,
      max: 2.35,
      about: 'Half-width of the cumulus cloud deck and cruising flight path in units.',
    },
    towerHeight: {
      default: 1,
      min: 0.45,
      max: 1.65,
      about: 'Height and rounded billow of the cumulus towers rising beneath the cruising silhouette.',
    },
    noseDip: {
      default: 1,
      min: 0.2,
      max: 2,
      about: 'How clearly the airframe nose dips and levels out as it passes over each rounded cloud tower.',
    },
    wakeWidth: {
      default: 1,
      min: 0.35,
      max: 2,
      about: 'Thickness of the twin contrail wake ribbons streaming behind the swept wings.',
    },
    mistRate: {
      default: 16,
      min: 4,
      max: 36,
      about: 'Sunlit cloud mist puffs drifting off the cumulus deck each second.',
    },
  },
  variants: {
    gildedTops: {
      about: 'A bank of tall violet clouds rolls past with gold sunlight tracing the crests.',
      colors: ['#92607e', '#423959', '#ffdc56', '#fff2ad'],
      speed: 0.65,
      params: { towerHeight: 1.1, deckSpan: 2, glideSpeed: 1 },
      parts: {
        cloudMist: { off: true },
        airframe: { off: true },
        cloudShadow: { off: true },
        contrails: { off: true },
        wingGlints: { off: true },
        light: { off: true },
      },
    },
    highNoon: {
      about: 'Stark midday cruise: bright silver-white cumulus towers under a jet-dark airframe with crisp contrails.',
      colors: ['#e8f4ff', '#2c3d59', '#66c7ff', '#ffffff'],
      params: { shadowDarkness: 0.94, towerHeight: 1.25, wakeWidth: 0.85, mistRate: 22 },
    },
    sunsetCruise: {
      about: 'Golden-hour crossing over warm amber cumulus tops with a deep plum airframe and broad glowing wake ribbons.',
      colors: ['#ffb870', '#4a2b4d', '#ff6e7a', '#fff4d9'],
      params: { airframeSize: 1.25, shadowDarkness: 0.82, wakeWidth: 1.65, noseDip: 1.4 },
    },
    fastRecon: {
      about: 'Swift high-altitude jet pass: compact sleek silhouette darting quickly over low clouds with no shadow halo.',
      colors: ['#a8d8ff', '#1f2b42', '#ff824d', '#f0faff'],
      speed: 1.25,
      params: { airframeSize: 0.75, glideSpeed: 4, towerHeight: 0.6, wakeWidth: 1.4, mistRate: 8 },
      parts: { cloudShadow: { off: true } },
    },
    moonlitDeck: {
      about: 'Quiet midnight flight over silver-indigo cloud towers with one slow pass and no contrail ribbons.',
      colors: ['#8cb4e8', '#1a2340', '#c7b8ff', '#edf4ff'],
      speed: 0.8,
      params: { glideSpeed: 1, airframeSize: 1.15, shadowDarkness: 0.88, towerHeight: 1.35, mistRate: 28 },
      parts: { contrails: { off: true } },
    },
    stormSkim: {
      about: 'Heavy airframe skimming tall thunderhead towers with pronounced nose dips, dense cloud mist and no wing glints.',
      colors: ['#7aa2c4', '#222b3d', '#ffd452', '#e0ecff'],
      params: { airframeSize: 1.45, towerHeight: 1.55, noseDip: 1.85, mistRate: 32, wakeWidth: 1.3 },
      parts: { wingGlints: { off: true } },
    },
  },
  build(fx) {
    buildCruise(fx, false);
  },
  reduced(fx) {
    buildCruise(fx, true);
  },
});
