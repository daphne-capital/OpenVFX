import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { telemarkDipBank, telemarkSkiBlade } from '../../shapes/ice-telemark-turn-ribbons.ts';

type Params =
  | 'arcRadius'
  | 'dipDepth'
  | 'trackFade'
  | 'ribbonWidth'
  | 'carveSpeed'
  | 'bankSize'
  | 'powderSpray'
  | 'snowDrift';

const DURATION = 1.28;

/** Shared builder for standard and reduced-motion versions so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const arcR = fx.p.arcRadius;
  const dip = fx.p.dipDepth;
  const holdFrac = fx.p.trackFade;
  const ribW = fx.p.ribbonWidth;
  const cSpeed = fx.p.carveSpeed;
  const bankR = fx.p.bankSize;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';

  const phase = fx.rand.next();
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Carve sweep timing: fast carve finishes in ~0.30 s, slow graceful carve in ~0.68 s, always leaving room to hold & fade.
  const carveDur = Math.min(0.68, Math.max(0.3, 0.48 / cSpeed));
  const dipTime = carveDur * 0.46;

  // Track hold + snow-drift fade window:
  // trackFade (0.2..0.95) moves track finish smoothly from ~0.82 s (quick fade) up to 1.25 s (lingering track).
  // At default 0.62, track carves 0..0.48 s, holds crisp to ~0.86 s, then softens & fades cleanly through 1.20 s.
  const trackEnd = Math.min(DURATION - 0.03, Math.max(carveDur + 0.2, 0.72 + holdFrac * 0.58));
  const trackHoldEnd = Math.min(trackEnd - 0.24, carveDur + (trackEnd - carveDur) * 0.48);

  // Sweeping telemark knee-dip curve across the alpine slope:
  // Enters high-left, drops boldly into the knee-dip apex near bottom-center, and swings smoothly out toward mid-right.
  const arcPoint = (s: number, yOff = 0): [number, number] => {
    const t = clamp01(s);
    const x = -arcR * 1.02 + arcR * 2.04 * t;
    const slopeTilt = 0.34 * arcR * (1 - t) - 0.04 * arcR;
    const kneeDip = Math.sin(t * Math.PI) ** 1.32 * dip;
    const y = slopeTilt - kneeDip + yOff;
    return [x, y];
  };

  const arcAngle = (s: number): number => {
    const t = clamp01(s);
    const eps = 0.015;
    const p0 = arcPoint(Math.max(0, t - eps));
    const p1 = arcPoint(Math.min(1, t + eps));
    return Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
  };

  const apexPos = arcPoint(0.48);

  // ---- 1. Sweeping crescent snow berm & cool shadow hugging the outer underside of the knee-dip apex.
  const bankStart = Math.max(0.1, dipTime - 0.05);
  const bankDur = Math.max(0.48, trackEnd - bankStart);
  const bankQuad = bankR / 0.84;
  fx.shape(telemarkDipBank, {
    name: 'dipBank',
    at: bankStart,
    dur: bankDur,
    space: 'ground',
    pos: [apexPos[0], apexPos[1] - ribW * 0.34],
    size: [
      (u) => {
        const open = ease.outBack(clamp01(u / 0.18));
        const close = 1 - 0.36 * ease.in(clamp01((u - 0.56) / 0.44));
        const v = open * close;
        return flat && u > 0.88 ? 0 : bankQuad * 1.72 * v;
      },
      (u) => {
        const open = ease.outBack(clamp01(u / 0.18));
        const close = 1 - 0.36 * ease.in(clamp01((u - 0.56) / 0.44));
        const v = open * close;
        return flat && u > 0.88 ? 0 : bankQuad * 0.72 * v;
      },
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: (u) => {
      if (u >= 0.98) return 0;
      const a = 1 - ease.in(clamp01((u - 0.56) / 0.42));
      return flat ? (a > 0.14 ? 1 : 0) : a;
    },
    glow: soft && !lightBg ? 0.24 : 0,
    p: {
      radius: 0.84,
      drift: (u) => ease.in(clamp01((u - 0.42) / 0.56)),
      glint: (u) => Math.sin(clamp01(u / 0.48) * Math.PI) * (calm ? 0.65 : 1),
      phase,
    },
  });

  // ---- 2. Shared carve unroll & snow-drift softening curves for the single ribbon-like track.
  const trackAlpha = (u: number): number => {
    const t = u * trackEnd;
    if (t >= trackEnd - 0.01) return 0;
    if (t <= trackHoldEnd) return flat ? 1 : 0.92;
    const f = clamp01((t - trackHoldEnd) / Math.max(0.08, trackEnd - trackHoldEnd));
    const a = 1 - ease.inOut(f);
    return flat ? (a > 0.16 ? 1 : 0) : a * 0.92;
  };
  const trackWidthFade = (u: number): number => {
    const t = u * trackEnd;
    if (t <= trackHoldEnd) return 1;
    const f = clamp01((t - trackHoldEnd) / Math.max(0.08, trackEnd - trackHoldEnd));
    return 1 - (flat ? 0.95 : 0.64) * ease.in(f);
  };
  const headCurve = (u: number): number => ease.inOut(clamp01((u * trackEnd) / carveDur));
  // Fresh snow softens and covers the oldest entry edge of the track first.
  const tailSoften = (u: number): number => {
    const t = u * trackEnd;
    if (t <= trackHoldEnd) return 0;
    const f = clamp01((t - trackHoldEnd) / Math.max(0.08, trackEnd - trackHoldEnd));
    return (flat ? 0.98 : 0.45) * ease.in(f);
  };

  // Cool-blue carved shadow trough lying just under the ribbon track on the slope.
  fx.ribbon({
    name: 'shadowTrough',
    at: 0,
    dur: trackEnd,
    path: (s) => arcPoint(s, -ribW * 0.24),
    head: headCurve,
    tail: tailSoften,
    width: (u) => ribW * 1.42 * trackWidthFade(u),
    taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.5 * (0.55 + 0.68 * Math.sin(clamp01(s) * Math.PI)),
    color: own('shadowTrough') ? ['secondary', 'primary'] : ['secondary', 'secondary', 'primary'],
    alpha: (u) => trackAlpha(u) * (flat ? 1 : 0.8),
    glow: soft && !lightBg ? 0.2 : 0,
    segments: 36,
  });

  // ---- 3. Main single ribbon-like telemark track curving across the slope, widest at the knee-dip apex.
  fx.ribbon({
    name: 'carveTrack',
    at: 0,
    dur: trackEnd,
    path: (s) => arcPoint(s, 0),
    head: headCurve,
    tail: tailSoften,
    width: (u) => ribW * trackWidthFade(u),
    taper: (s) => {
      const t = clamp01(s);
      const apexPress = 0.66 + 0.56 * Math.sin(t * Math.PI) ** 1.35;
      return Math.sin(t * Math.PI) ** 0.46 * apexPress;
    },
    color: own('carveTrack') ? ['primary', 'secondary', 'primary'] : ['primary', 'accent', 'primary'],
    alpha: trackAlpha,
    glow: soft && !lightBg ? 0.36 : 0,
    segments: 36,
  });

  // Luminous steel-edge cut line along the outside curve of the ribbon track.
  fx.ribbon({
    name: 'edgeLine',
    at: 0,
    dur: trackEnd,
    path: (s) => arcPoint(s, -ribW * 0.16),
    head: headCurve,
    tail: tailSoften,
    width: (u) => ribW * 0.34 * trackWidthFade(u),
    taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.58,
    color: own('edgeLine') ? ['primary', 'secondary'] : ['accent', hot('edgeLine'), 'accent'],
    alpha: (u) => trackAlpha(u) * (flat ? 1 : 0.96),
    glow: soft ? (lightBg ? 0.25 : 0.76) : 0.15,
    segments: 36,
  });

  // ---- 4. Sculptural free-heel telemark ski blade carving smoothly through the turn.
  const skiSize = Math.max(0.75, Math.min(1.35, 0.72 + ribW * 1.15));
  fx.shape(telemarkSkiBlade, {
    name: 'carveSki',
    at: 0,
    dur: carveDur + 0.08,
    pos: (u) => {
      const s = ease.inOut(clamp01(u / (carveDur / (carveDur + 0.08))));
      return arcPoint(s, 0.04);
    },
    rot: (u) => {
      const s = ease.inOut(clamp01(u / (carveDur / (carveDur + 0.08))));
      return arcAngle(s);
    },
    size: (u) => {
      const open = ease.out(clamp01(u / 0.12));
      const close = 1 - ease.in(clamp01((u - 0.82) / 0.18));
      const v = open * close;
      return flat && v < 0.2 ? 0 : skiSize * v;
    },
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: (u) => (u >= 0.98 ? 0 : flat ? 1 : 1 - ease.in(clamp01((u - 0.84) / 0.16))),
    glow: soft && !lightBg ? 0.34 : 0,
    p: {
      length: 0.88,
      width: 0.17,
      glint: (u) => 0.55 + 0.45 * Math.sin(clamp01(u) * Math.PI),
    },
  });

  // ---- 5. Billowing outside-edge powder puffs & crisp snow chips fanned off the carving ski.
  const sprayCount = Math.round(fx.p.powderSpray * k);
  if (sprayCount > 0) {
    fx.sprites({
      name: 'powderSpray',
      at: 0.04,
      emit: Math.max(0.24, carveDur * 0.85),
      count: sprayCount,
      sprite: 'puff',
      life: [0.3, 0.52],
      from: {
        shape: 'line',
        from: arcPoint(0.14, -0.06),
        to: arcPoint(0.82, -0.08),
      },
      // Fan powder outward & slightly upward off the biting ski edge, then arc back onto the snow under real gravity.
      dir: -0.75,
      spread: calm ? 0.75 : 1.25,
      speed: [0.65, 1.55],
      gravity: 2.3,
      drag: 2.2,
      size: [0.12 + ribW * 0.28, 0.24 + ribW * 0.48],
      rot: [-1.5, 1.5],
      spin: calm ? 0 : [-2.6, 2.6],
      sizeOver: pix ? keys([0, 0.5], [0.18, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.35], [0.18, 1], [0.76, 0.74], [1, 0]),
      alphaOver: pix ? undefined : fade(0.1, 0.4),
      color: own('powderSpray') ? ['primary', 'secondary'] : ['primary', 'accent', 'secondary'],
      glow: soft && !lightBg ? 0.28 : 0,
    });
  }

  // ---- 6. Fresh snow drifting across the track edges as it softens and fades + alpine crystal glints.
  const driftCount = Math.round(fx.p.snowDrift * k);
  if (driftCount > 0) {
    // Crisp crystalline edge flecks lifted right along the biting ski edge.
    fx.sprites({
      name: 'snowDrift',
      at: dipTime * 0.65,
      emit: Math.max(0.22, carveDur * 0.72),
      count: Math.max(4, Math.round(driftCount * 0.38)),
      sprite: 'spark',
      life: [0.24, 0.44],
      from: { shape: 'line', from: arcPoint(0.22, 0), to: arcPoint(0.76, 0) },
      dir: 1.05,
      spread: 1.45,
      speed: [0.75, 1.65],
      gravity: 2.9,
      drag: 1.8,
      size: [0.068, 0.125],
      rot: 'velocity',
      sizeOver: keys([0, 0.42], [0.18, 1], [0.76, 0.68], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.38),
      color: own('snowDrift') ? ['primary', 'secondary'] : [hot('snowDrift'), 'accent', 'primary'],
      glow: soft ? (lightBg ? 0.26 : 0.88) : 0.16,
    });
    // Fresh snowflakes drifting organically across the whole slope and track edges during the hold and fade.
    const driftStart = Math.min(DURATION - 0.58, Math.max(0.28, dipTime + 0.1));
    const driftEmit = Math.max(0.2, Math.min(0.42, trackEnd - driftStart - 0.3));
    const driftMaxLife = Math.max(0.22, Math.min(0.4, DURATION - 0.04 - (driftStart + driftEmit)));
    fx.sprites({
      name: 'snowDrift',
      at: driftStart,
      emit: driftEmit,
      count: Math.max(6, Math.round(driftCount * 0.75)),
      sprite: 'star',
      life: [driftMaxLife * 0.56, driftMaxLife],
      from: {
        shape: 'box',
        w: arcR * 1.72,
        h: Math.max(0.7, dip * 1.05),
        at: [0, 0.04],
      },
      dir: -0.45,
      spread: 0.78,
      speed: [0.45, 1.05],
      gravity: 1.75,
      drag: 1.5,
      size: [0.072, 0.135],
      rot: [-1.5, 1.5],
      spin: calm ? 0 : [-2.2, 2.2],
      sizeOver: pix ? keys([0, 0.55], [0.2, 1], [0.76, 0.82], [1, 0]) : keys([0, 0.32], [0.22, 1], [0.76, 0.72], [1, 0]),
      alphaOver: pix ? undefined : fade(0.14, 0.38),
      color: own('snowDrift') ? ['primary', 'secondary'] : [hot('snowDrift'), 'primary', 'accent'],
      glow: soft ? (lightBg ? 0.22 : 0.68) : 0.14,
    });
    // Soft wind-blown spindrift wisps sweeping across the fading track edges.
    fx.sprites({
      name: 'snowDrift',
      at: driftStart + 0.08,
      emit: Math.max(0.16, driftEmit * 0.8),
      count: Math.max(4, Math.round(driftCount * 0.34)),
      sprite: 'puff',
      life: [driftMaxLife * 0.52, driftMaxLife * 0.88],
      from: {
        shape: 'line',
        from: arcPoint(0.12, 0.12),
        to: arcPoint(0.84, 0.08),
      },
      dir: -0.25,
      spread: 0.5,
      speed: [0.5, 1.05],
      gravity: 0.8,
      drag: 2.0,
      size: [0.14, 0.26],
      sizeOver: keys([0, 0.3], [0.28, 1], [0.72, 0.8], [1, 0]),
      alphaOver: pix ? undefined : (u) => fade(0.2, 0.45)(u) * 0.65,
      color: own('snowDrift') ? ['primary', 'secondary'] : ['primary', 'accent'],
      glow: soft && !lightBg ? 0.24 : 0,
    });
  }

  // ---- 7. Crisp alpine frost light tracing the knee-dip carve and softening as snow settles.
  fx.light({
    name: 'light',
    at: 0,
    dur: trackEnd,
    pos: [apexPos[0], apexPos[1] + 0.15],
    color: 'accent',
    intensity: (u) => {
      const rise = ease.out(clamp01(u / 0.22));
      const fall = 1 - ease.in(clamp01((u - 0.52) / 0.48));
      return 0.78 * rise * fall;
    },
    radius: arcR * 1.45 + dip,
  });

  // ---- 8. Crisp ski edge carve whoosh, crystalline snow spray sparkle, soft snow drift breeze, and subtle dip feel.
  fx.sound('whoosh', { at: 0.03, volume: 0.42, pitch: 1.04 + 0.12 * cSpeed });
  fx.sound('sparkle', { at: dipTime, volume: 0.34, pitch: 1.24 });
  fx.sound('whoosh', { at: Math.min(DURATION - 0.4, dipTime + 0.22), volume: 0.24, pitch: 0.72 });
  fx.feel({ at: dipTime, shake: 0.14, zoom: 0.03 });
}

export default defineEffect({
  id: 'ice.telemark-turn-ribbons',
  title: 'Telemark Turn Ribbons',
  category: 'ice',
  kind: 'trail',
  objects: ['carveSki'],
  use: 'A free-heel ski dips deeply into an alpine slope and carves a single wide ribbon-like snow track that holds briefly, then softens and fades under drifting snow.',
  find: {
    en: ['telemark turn', 'ski track', 'snow ribbon', 'alpine carve', 'ski arc', 'powder spray', 'knee dip', 'snow drift', 'winter trail'],
    zh: ['屈膝回转', '雪道丝带', '滑雪弧线', '粉雪飞扬', '雪痕消散', '冰晶雪道'],
  },
  events: ['dash', 'footstep', 'hit.miss'],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  center: [0.0, -0.12],
  // At arcRadius 2.15, dipDepth 1.4, ribbonWidth 0.5 and bankSize 1.35 together, the track, snow berm and spray reach ~3.3 units from center.
  extentMax: 3.6,
  elemental: true,
  params: {
    arcRadius: { default: 1.68, min: 0.95, max: 2.15, about: 'Horizontal reach of the sweeping telemark carve arc across the slope, in units.' },
    dipDepth: { default: 0.9, min: 0.28, max: 1.4, about: 'How deeply the skier dips one knee into the carve apex, curving the track downward, in units.' },
    trackFade: { default: 0.65, min: 0.2, max: 0.95, about: 'How long the carved ribbon track holds its crisp shape before softening and fading.' },
    ribbonWidth: { default: 0.32, min: 0.14, max: 0.5, about: 'Width of the carved ribbon-like snow track left behind the ski, in units.' },
    carveSpeed: { default: 1, min: 0.6, max: 1.6, about: 'How briskly the free-heel ski sweeps across the turn before the snow settles.' },
    bankSize: { default: 0.92, min: 0.48, max: 1.35, about: 'Size of the pushed crescent snow berm and shadow hollow at the knee-dip apex, in units.' },
    powderSpray: { default: 28, min: 0, max: 56, about: 'Powder snow puffs fanned off the outside ski edge during the turn; 0 for none.' },
    snowDrift: { default: 34, min: 0, max: 60, about: 'Fresh snowflakes, spindrift wisps and glinting crystals drifting over the track edges as it fades; 0 for none.' },
  },
  variants: {
    powderCarve: {
      about: 'A deep alpine powder turn: wide dipping arc, thick pale-cyan track ribbon and a billowing outside-edge powder plume.',
      colors: ['#dff6ff', '#285a8a', '#70e2ff', '#ffffff'],
      params: { dipDepth: 1.28, ribbonWidth: 0.42, powderSpray: 48, snowDrift: 44 },
    },
    blueHourArc: {
      about: 'A lingering blue-shadow hour glide: wide slow arc leaving a deep sapphire track kissed by pale alpenglow crystals.',
      colors: ['#6b95e8', '#1e2c5c', '#f5a9c8', '#fff4e0'],
      speed: 0.8,
      params: { arcRadius: 1.92, trackFade: 0.92, carveSpeed: 0.72, powderSpray: 14 },
    },
    springCorn: {
      about: 'A brisk sunlit spring-corn snap turn: compact shallow curve, slender fast-fading slush track and bright golden spray.',
      colors: ['#ffd97d', '#587185', '#73e8ff', '#ffffff'],
      params: { arcRadius: 1.15, dipDepth: 0.46, trackFade: 0.28, carveSpeed: 1.5, ribbonWidth: 0.2 },
    },
    frostRibbon: {
      about: 'A clean silver-violet frost ribbon with zero powder clouds, leaving only the glowing ski edge, snow berm and drifting flakes.',
      colors: ['#a8d4ff', '#3a2c6b', '#d9a6ff', '#ffffff'],
      params: { powderSpray: 0, ribbonWidth: 0.26, dipDepth: 1.12, snowDrift: 46 },
      parts: { powderSpray: { off: true } },
    },
    iceDash: {
      about: 'A glowing cyan ice track sweeps out in a quick shallow arc and fades in a scatter of frost crystals.',
      colors: ['#24d8ff', '#124ab9', '#77f1ff', '#f6ffff'],
      speed: 1.5,
      glow: 1.65,
      params: { arcRadius: 2.04, dipDepth: 0.42, carveSpeed: 1.6, trackFade: 0.54, ribbonWidth: 0.32, powderSpray: 0, snowDrift: 32 },
      parts: { carveSki: { off: true }, dipBank: { off: true } },
    },
  },
  source: 'telemark-turn-ribbons/telemark-knee-dip-arc',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
