import { defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { boardGrindEdge, kinkedRail } from '../../shapes/trail-snowboard-rail-slide-sparks.ts';

type Params =
  | 'glowLength'
  | 'runSpeed'
  | 'sparkRate'
  | 'railKink'
  | 'ribbonWidth'
  | 'snowLift'
  | 'contactFlare'
  | 'sparkSpread';

const PERIOD = 2;
const ATTACK = 0.25;
const RELEASE = 0.65;

const RAIL_X1 = -0.52;
const RAIL_X2 = 0.36;
const RAIL_Y_BASE = -0.253;
const CONTACT_X = 0.72;

function railYAt(x: number, kink: number): number {
  if (x <= RAIL_X1) return RAIL_Y_BASE;
  if (x >= RAIL_X2) return RAIL_Y_BASE + kink;
  return RAIL_Y_BASE + kink * ((x - RAIL_X1) / (RAIL_X2 - RAIL_X1));
}

function closeOut(e: number): number {
  if (e >= 0.8) return 0;
  return 1 - ease.in(e / 0.8);
}

function closeFast(e: number): number {
  if (e >= 0.68) return 0;
  return 1 - ease.in(e / 0.68);
}

function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const glowLen = fx.p.glowLength;
  const runSpd = fx.p.runSpeed;
  const sparkRate = fx.p.sparkRate * fx.intensity;
  const kink = fx.p.railKink;
  const ribW = fx.p.ribbonWidth * (0.85 + 0.15 * k);
  const snowRate = fx.p.snowLift * fx.intensity;
  const flare = fx.p.contactFlare * (0.85 + 0.15 * k);
  const spread = fx.p.sparkSpread;

  // Integer cycle count per 2 s period keeps every looping animation 100% seamless
  const cycles = calm ? 1 : Math.max(1, Math.round(runSpd * 2));
  const spdScale = 0.68 + 0.44 * runSpd;
  const energy = Math.min(1, 0.28 + 0.42 * runSpd);
  const contactY = railYAt(CONTACT_X, kink);

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // 1. Kinked steel snow-park rail, support stanchions, park-box lips & racing speed sheen
  fx.shape(kinkedRail, {
    name: 'steelRail',
    loop: true,
    dur: PERIOD,
    pos: [-0.16, 0],
    size: [2.0, 1.15],
    color: 'secondary',
    color2: hot('steelRail'),
    color3: 'accent',
    alpha: 1,
    glow: 0.25,
    close: flat ? { size: closeOut } : { size: closeOut, alpha: closeOut },
    p: {
      kink,
      sweep: (u) => (calm ? 0.25 : (u * cycles) % 1),
      energy,
      scale: 1,
    },
  });

  // 2. Luminous cold run-up light band trailing the board along the flat & kinked rail
  const xTail = CONTACT_X - glowLen;
  const mainRibbonCols: readonly Role[] = own('runupGlow') ? ['primary', 'secondary'] : ['primary', 'primary'];
  fx.ribbon({
    name: 'runupGlow',
    loop: true,
    dur: PERIOD,
    segments: calm ? 16 : 26,
    color: mainRibbonCols,
    glow: 0.62,
    alpha: flat ? 1 : Math.min(0.88, 0.48 + 0.34 * energy),
    width: (u) => {
      const pulse = calm ? 1 : 0.9 + 0.14 * Math.sin(u * TAU * cycles);
      return ribW * (0.82 + 0.22 * runSpd) * pulse;
    },
    taper: (s) => Math.pow(s, 0.65) * (1 - 0.18 * Math.pow(s, 6)),
    close: { size: closeFast, alpha: closeFast },
    path: (s, u) => {
      const x = xTail + (CONTACT_X - xTail) * s;
      const flutter = calm ? 0 : Math.sin(s * Math.PI * 3 - u * TAU * cycles) * 0.028 * (1 - s * 0.6) * runSpd;
      return [x, railYAt(x, kink) + 0.095 + flutter];
    },
  });

  // Secondary crisp edge-wake slipstream filament hugging above the main run-up light band
  const edgeRibbonCols: readonly Role[] = own('runupGlow') ? ['primary', 'secondary'] : ['accent', 'secondary'];
  fx.ribbon({
    name: 'runupGlow',
    loop: true,
    dur: PERIOD,
    segments: calm ? 14 : 22,
    color: edgeRibbonCols,
    glow: 0.58,
    alpha: flat ? 1 : Math.min(0.82, 0.42 + 0.32 * energy),
    width: (u) => {
      const pulse = calm ? 1 : 0.86 + 0.18 * Math.cos(u * TAU * cycles);
      return ribW * 0.42 * (0.85 + 0.2 * runSpd) * pulse;
    },
    taper: (s) => Math.sin(s * Math.PI) * (0.45 + 0.55 * s),
    close: { size: closeFast, alpha: closeFast },
    path: (s, u) => {
      const x = xTail * 0.92 + (CONTACT_X - xTail * 0.92) * s;
      const arch = 0.18 + 0.09 * Math.sin(s * Math.PI);
      const wave = calm ? 0 : Math.sin(s * Math.PI * 4 - u * TAU * cycles) * 0.04 * runSpd;
      return [x, railYAt(x, kink) + arch + wave];
    },
  });

  // 3. Grinding snowboard twin-tip base, glowing bevel edge & pulsing white-hot rail contact flare
  const boardSize = (0.48 + 0.24 * flare) * (0.9 + 0.1 * k);
  fx.shape(boardGrindEdge, {
    name: 'boardEdge',
    loop: true,
    dur: PERIOD,
    pos: (u) => {
      const jitterY = calm ? 0 : Math.sin(u * TAU * cycles * 2) * 0.018;
      return [CONTACT_X, contactY + 0.13 + jitterY];
    },
    size: boardSize,
    color: 'primary',
    color2: hot('boardEdge'),
    color3: 'accent',
    alpha: 1,
    glow: 0.52,
    close: flat ? { size: closeFast } : { size: closeFast, alpha: closeFast },
    p: {
      flare,
      pulse: (u) => (calm ? 0.55 : 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(u * TAU * cycles * 2))),
      scale: 1,
    },
  });

  // 4. Continuous arcing fan of hot metallic rail-slide sparks (strong real gravity) + rail-end pop burst on stop()
  if (sparkRate > 0) {
    const sparkCols: readonly Role[] = own('railSparks') ? ['primary', 'secondary'] : ['accent', 'primary', 'core'];
    fx.sprites({
      name: 'railSparks',
      loop: true,
      dur: PERIOD,
      sprite: 'spark',
      rate: sparkRate,
      from: { shape: 'disc', r: 0.06, at: [CONTACT_X - 0.05, contactY + 0.04] },
      life: [0.28, 0.54],
      dir: Math.PI - 0.56,
      spread,
      speed: [2.8 * spdScale, 5.9 * spdScale],
      drag: 1.05,
      gravity: calm ? 4.4 : 7.8,
      rot: 'velocity',
      size: [0.055 * (0.8 + 0.22 * flare), 0.115 * (0.8 + 0.22 * flare)],
      aspect: [3.2, 6.2],
      sizeOver: keys([0, 0.78], [0.16, 1], [0.8, 0.68], [1, 0]),
      alpha: 1,
      alphaOver: flat ? 1 : fall(0.28, ease.out),
      color: sparkCols,
      glow: 0.92,
    });

    // Dismount spark pop off the steel lip when the rider leaves the rail (stop())
    fx.sprites({
      name: 'railSparks',
      when: 'stop',
      at: 0,
      sprite: 'spark',
      count: Math.max(8, Math.round(sparkRate * 0.34)),
      from: { shape: 'disc', r: 0.08, at: [CONTACT_X, contactY + 0.05] },
      life: [0.18, 0.42],
      dir: Math.PI * 0.62,
      spread: Math.min(2.1, spread + 0.8),
      speed: [2.2 * spdScale, 4.8 * spdScale],
      drag: 1.35,
      gravity: calm ? 4.4 : 7.8,
      rot: 'velocity',
      size: [0.06, 0.118],
      aspect: [2.8, 5.2],
      sizeOver: fall(0.2, ease.out),
      alpha: 1,
      alphaOver: flat ? 1 : fall(0.25, ease.out),
      color: sparkCols,
      glow: 0.92,
    });
  }

  // 5. Fine snow-powder puffs & glittering snow crystals lifted beside the run-up & rail base
  if (snowRate > 0) {
    const snowFromX = Math.max(-1.82, xTail * 0.92);
    const puffCols: readonly Role[] = own('snowLift') ? ['primary', 'secondary'] : ['secondary', 'primary'];
    fx.sprites({
      name: 'snowLift',
      loop: true,
      dur: PERIOD,
      sprite: 'puff',
      rate: Math.max(2, snowRate * 0.55),
      from: { shape: 'line', from: [snowFromX, RAIL_Y_BASE - 0.1], to: [RAIL_X1 + 0.35, RAIL_Y_BASE - 0.02] },
      life: [0.26, 0.52],
      dir: Math.PI * 0.72,
      spread: 1.15,
      speed: [0.65 * spdScale, 1.7 * spdScale],
      drag: 2.7,
      gravity: calm ? 0.9 : 1.65,
      spin: calm ? 0 : [-3, 3],
      size: [0.095, 0.195],
      sizeOver: keys([0, 0.35], [0.26, 1], [0.8, 0.75], [1, 0]),
      alpha: flat ? 1 : 0.72,
      alphaOver: flat ? 1 : fade(0.16, 0.42),
      color: puffCols,
      glow: 0.35,
    });

    const crystalCols: readonly Role[] = own('snowLift') ? ['primary', 'secondary'] : ['primary', 'core'];
    fx.sprites({
      name: 'snowLift',
      loop: true,
      dur: PERIOD,
      sprite: 'mote',
      rate: Math.max(2, snowRate * 0.45),
      from: { shape: 'line', from: [snowFromX, RAIL_Y_BASE - 0.04], to: [CONTACT_X - 0.15, contactY - 0.05] },
      life: [0.24, 0.5],
      dir: Math.PI * 0.65,
      spread: 1.4,
      speed: [0.45 * spdScale, 1.3 * spdScale],
      drag: 2.4,
      gravity: calm ? -0.35 : -0.85,
      size: [0.045, 0.092],
      sizeOver: keys([0, 0.3], [0.24, 1], [0.78, 0.6], [1, 0]),
      alpha: 1,
      alphaOver: flat ? 1 : fade(0.16, 0.42),
      color: crystalCols,
      glow: 0.85,
    });

    // Rail-end powder kick on dismount (stop())
    fx.sprites({
      name: 'snowLift',
      when: 'stop',
      at: 0,
      sprite: 'puff',
      count: Math.max(4, Math.round(snowRate * 0.32)),
      from: { shape: 'ring', r: 0.16, at: [CONTACT_X + 0.35, RAIL_Y_BASE - 0.06] },
      life: [0.18, 0.42],
      dir: Math.PI * 0.62,
      spread: 1.35,
      speed: [0.9 * spdScale, 2.2 * spdScale],
      drag: 2.8,
      gravity: 1.8,
      size: [0.1, 0.2],
      sizeOver: keys([0, 0.4], [0.22, 1], [0.8, 0.7], [1, 0]),
      alpha: flat ? 1 : 0.72,
      alphaOver: flat ? 1 : fall(0.28, ease.out),
      color: puffCols,
      glow: 0.32,
    });
  }

  // 6. Dynamic rail-contact & run-up illumination across the snow
  fx.light({
    name: 'railLight',
    loop: true,
    dur: PERIOD,
    pos: [CONTACT_X - 0.15, contactY + 0.08],
    radius: 2.1 + 0.45 * flare,
    color: 'primary',
    intensity: (u) => {
      const pulse = calm ? 0.85 : 0.75 + 0.25 * Math.sin(u * TAU * cycles * 2);
      return (0.7 + 0.45 * energy) * fx.intensity * pulse;
    },
    close: { size: closeOut, alpha: closeOut },
  });

  // Layered rail-grind foley (all sounds kept in reduced motion; camera feel suppressed in calm)
  fx.sound('whoosh', { loop: true, pitch: 0.9 + 0.22 * runSpd, volume: 0.45 });
  fx.sound('sparkle', { at: 0.06, pitch: 1.18 + 0.14 * runSpd, volume: 0.38 });
  fx.sound('pop', { when: 'stop', at: 0, pitch: 1.15, volume: 0.56 });
  if (!calm) {
    fx.feel({ at: 0.05, shake: 0.05 * fx.intensity });
    fx.feel({ when: 'stop', at: 0, shake: 0.09 * fx.intensity, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'trail.snowboard-rail-slide-sparks',
  title: 'Snowboard Rail Slide Sparks',
  category: 'trail',
  kind: 'spray',
  objects: ['steelRail', 'boardEdge'],
  source: 'snowboard-rail-slide-sparks/kinked-rail-run-up-glow',
  use: 'Play while a rider runs up to and grinds a kinked steel snow-park rail, calling stop() when they pop off.',
  find: {
    en: ['snowboard', 'rail slide', 'grind sparks', 'snow park', 'kinked rail', 'run-up glow', 'ski trail', 'ice grind'],
    zh: ['单板滑雪', '滑杆', '磨杆火花', '雪地公园', '折杆', '助滑光带', '雪道拖尾', '冰面摩擦'],
  },
  events: ['slide', 'buff.speed', 'graze'],
  timing: 'sustained',
  duration: PERIOD,
  attack: ATTACK,
  release: RELEASE,
  extent: 2.2,
  extentMax: 4.2,
  params: {
    glowLength: {
      default: 2.2,
      min: 0.9,
      max: 3.4,
      about: 'Length of the luminous run-up light band trailing behind the board along the rail.',
    },
    runSpeed: {
      default: 1.0,
      min: 0.5,
      max: 2.0,
      about: 'Approach and grind speed driving run-up glow brightness, glint pace and spark throw.',
    },
    sparkRate: {
      default: 44,
      min: 0,
      max: 90,
      about: 'Rail-slide sparks streaming per second off the steel edge; 0 for none.',
    },
    railKink: {
      default: 0.42,
      min: 0.1,
      max: 0.85,
      about: 'Vertical climb of the angled kink bend in the steel park rail.',
    },
    ribbonWidth: {
      default: 0.24,
      min: 0.1,
      max: 0.46,
      about: 'Thickness of the cold light band trailing the board along the run-up.',
    },
    snowLift: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Snow-powder puffs and frost crystals lifted per second beside the rail base; 0 for none.',
    },
    contactFlare: {
      default: 1.0,
      min: 0.35,
      max: 1.85,
      about: 'Size and brilliance of the grinding board edge and steel contact flash.',
    },
    sparkSpread: {
      default: 0.65,
      min: 0.22,
      max: 1.25,
      about: 'Angular fan width of the sparks spraying backward off the steel rail.',
    },
  },
  variants: {
    nightPark: {
      about: 'Floodlit night snow-park run-up in electric cyan, cobalt steel and hot amber rail sparks.',
      colors: ['#38bdf8', '#6366f1', '#f97316', '#f0f9ff'],
      params: { glowLength: 2.7, runSpeed: 1.35, sparkRate: 58 },
    },
    alpineGold: {
      about: 'Golden-hour sunset grind with blazing amber spark spray, rosy trail and steep kink.',
      colors: ['#f59e0b', '#ec4899', '#38bdf8', '#fffbeb'],
      params: { railKink: 0.75, sparkRate: 72, sparkSpread: 1.05, contactFlare: 1.45 },
    },
    cleanRunup: {
      about: 'Pure luminous cold run-up speed trail and billowing snow lift with steel sparks switched off.',
      colors: ['#22d3ee', '#3b82f6', '#a78bfa', '#ffffff'],
      params: { glowLength: 3.1, ribbonWidth: 0.38, sparkRate: 0, snowLift: 34 },
    },
    streetJib: {
      about: 'Compact urban handrail grind with steep kink, rapid high-intensity spark shower and no snow.',
      speed: 1.35,
      intensity: 1.25,
      params: { glowLength: 1.2, railKink: 0.72, sparkRate: 84, snowLift: 0 },
      parts: { snowLift: { off: true } },
    },
    glacialDrift: {
      about: 'Slow-motion glacier-ice rail slide with thick frosted ribbons and heavy swirling powder.',
      speed: 0.72,
      colors: ['#06b6d4', '#818cf8', '#f472b6', '#e0f2fe'],
      params: { glowLength: 2.9, ribbonWidth: 0.42, runSpeed: 0.65, snowLift: 40, contactFlare: 1.35 },
    },
    iceGlide: {
      about: 'A low blue glow skims the ice, trailing a fine spray of frost.',
      colors: ['#2590ff', '#85e8ff', '#cefaff', '#f2ffff'],
      glow: 1.7,
      intensity: 1.2,
      params: { glowLength: 2.3, ribbonWidth: 0.43, railKink: 0.1, runSpeed: 1.35, sparkRate: 0, snowLift: 32, contactFlare: 1.55 },
      parts: { steelRail: { off: true }, boardEdge: { size: 0.32 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
