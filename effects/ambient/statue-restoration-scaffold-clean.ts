import { defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { scaffoldFrame, scaffoldTarp } from '../../shapes/ambient-statue-restoration-scaffold-clean.ts';

type Param =
  | 'tarpSlack'
  | 'gustStrength'
  | 'poleSway'
  | 'scaffoldSize'
  | 'gustCycles'
  | 'dustFlakes'
  | 'mistDensity'
  | 'lampGlow';

/** One seamless harbour-gust loop (5/3 s is an exact whole number of frames at both 12 fps pixel and 15 fps toon). */
const PERIOD = 5 / 3;
/** Seconds the scaffold and tarp take to appear into the sustained state. */
const GROW = 0.25;
/** Seconds the ending takes after stop(). */
const RELEASE = 0.52;

/** Clean scale-down close curve over release e in 0..1 so flat themes leave zero grey ghosts. */
function closeIn(e: number): number {
  const s = 1 - ease.in(Math.min(1, e / 0.78));
  return s < 0.08 ? 0 : s;
}

/** Build the swaying timber restoration scaffold, billowing tarp, harbour wind ribbons, loose tie ropes and flaking grit. */
function buildScaffoldClean(fx: Fx<Param>, calm: boolean): void {
  const slack = fx.p.tarpSlack;
  const gust = fx.p.gustStrength;
  const sway = fx.p.poleSway;
  const scafS = fx.p.scaffoldSize;
  const cycles = Math.max(1, Math.round(fx.p.gustCycles));
  const lamp = fx.p.lampGlow;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Per-part recolour helper so single-part recolours clearly show the requested colour.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const quadW = 1.24 * scafS * k;
  const quadH = 1.48 * scafS * k;
  const cx = -0.08 * k;
  const cy = 0.02 * k;

  // Seamless periodic sway and gust phase helpers (exact match at u=0 and u=1).
  const swayAmt = calm ? sway * 0.25 : sway;
  const gustAmt = calm ? gust * 0.45 : gust;
  const swayAt = (u: number): number => Math.sin(u * cycles * Math.PI * 2) * swayAmt * (0.45 + 0.35 * gustAmt);
  const phaseAt = (u: number): number => u * cycles;

  const closeRibbonSize = (e: number): number => {
    const s = 1 - ease.in(Math.min(1, e / 0.62));
    return s < 0.08 ? 0 : s;
  };
  const closeRibbonAlpha = flat ? keys([0, 1], [0.58, 1], [0.62, 0]) : keys([0, 1], [0.62, 0]);
  const shrinkOut = { size: keys([0, 1], [0.42, 0]) };

  // ---- 1. Swaying timber restoration scaffold tower with exposed lower X-bracing, rope lashings and hanging work lamp.
  const scafC2: Role = own('scaffold') ? 'primary' : 'accent';
  const scafC3: Role = own('scaffold') ? 'secondary' : 'primary';
  fx.shape(scaffoldFrame, {
    name: 'scaffold',
    loop: false,
    dur: GROW,
    pos: [cx, cy],
    size: [(u) => quadW * (0.38 + 0.62 * ease.outCubic(u)), (u) => quadH * (0.38 + 0.62 * ease.outCubic(u))],
    color: 'secondary',
    color2: scafC2,
    color3: scafC3,
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.4 + 0.6 * ease.out(u)) : 0),
    glow: 0.48 * Math.min(1.4, 0.55 + 0.45 * lamp),
    p: { sway: 0, lamp, bloom: soft ? 0.68 : 0 },
  });
  fx.shape(scaffoldFrame, {
    name: 'scaffold',
    at: GROW,
    pos: [cx, cy],
    size: [quadW, quadH],
    color: 'secondary',
    color2: scafC2,
    color3: scafC3,
    alpha: 1,
    glow: 0.48 * Math.min(1.4, 0.55 + 0.45 * lamp),
    p: {
      sway: swayAt,
      lamp: (u) => lamp * (0.85 + 0.15 * Math.sin(u * cycles * Math.PI * 2)),
      bloom: soft ? 0.68 : 0,
    },
    close: flat ? { size: closeIn } : { size: closeIn, alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- 2. Loose hanging restoration tarp draped across the upper scaffold bay, bellying freely over the exposed lower bracing.
  const tarpC2: Role = hot('tarp');
  const tarpC3: Role = own('tarp') ? 'secondary' : 'accent';
  fx.shape(scaffoldTarp, {
    name: 'tarp',
    loop: false,
    dur: GROW,
    pos: [cx, cy],
    size: [(u) => quadW * (0.38 + 0.62 * ease.outCubic(u)), (u) => quadH * (0.38 + 0.62 * ease.outCubic(u))],
    color: 'primary',
    color2: tarpC2,
    color3: tarpC3,
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.4 + 0.6 * ease.out(u)) : 0),
    glow: 0.42 * Math.min(1.4, 0.5 + 0.45 * lamp),
    p: { phase: 0, slack, gust: gustAmt, sway: 0, bloom: soft ? 0.55 : 0 },
  });
  fx.shape(scaffoldTarp, {
    name: 'tarp',
    at: GROW,
    pos: [cx, cy],
    size: [quadW, quadH],
    color: 'primary',
    color2: tarpC2,
    color3: tarpC3,
    alpha: 1,
    glow: 0.42 * Math.min(1.4, 0.5 + 0.45 * lamp),
    p: {
      phase: phaseAt,
      slack,
      gust: gustAmt,
      sway: swayAt,
      bloom: soft ? 0.55 : 0,
    },
    close: flat ? { size: closeIn } : { size: closeIn, alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- 3. Loose lashing rope tails hanging off the left & right lower tarp corners, whipping in the breeze.
  const ropeW = (flat ? 0.062 : 0.048) * scafS * k;
  const ropeTaper = (s: number): number => Math.max(0.32, 1 - 0.62 * s);
  const ropePaint: readonly Role[] = own('tieRopes') ? ['primary', 'secondary', 'primary'] : ['accent', 'secondary', 'primary'];

  [-1, 1].forEach((side) => {
    const anchorX = cx + side * 0.45 * quadW;
    const anchorY = cy - 0.14 * quadH;
    const ropePath = (s: number, u: number): Vec2 => {
      const ang = u * cycles * Math.PI * 2;
      const swayOff = swayAt(u) * 0.54 * 0.1 * quadW;
      const whip = (0.1 + 0.2 * gustAmt) * slack * Math.sin(ang - s * 2.6 + (side > 0 ? 0.7 : 0));
      const x = anchorX + swayOff + (0.06 + 0.18 * gustAmt * s + whip * s) * quadW;
      const y = anchorY - (0.28 + 0.08 * slack) * s * quadH + 0.04 * Math.sin(ang * 2 - s * 3) * s * quadH;
      return [x, y];
    };
    fx.ribbon({
      name: 'tieRopes',
      at: GROW,
      path: ropePath,
      head: 1,
      tail: 0,
      width: ropeW,
      taper: ropeTaper,
      color: ropePaint,
      alpha: 1,
      glow: 0.52,
      segments: 12,
      close: { size: closeRibbonSize, alpha: closeRibbonAlpha },
    });
  });

  // ---- 4. Harbour breeze gust ribbons sweeping across the billowing tarp hem each gust cycle.
  const windW = (flat ? 0.082 : 0.066) * (0.55 + 0.42 * gustAmt) * scafS * k;
  const windTaper = (s: number): number => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI) ** 0.55;
  const windSpecs: readonly { yFrac: number; phaseOff: number; span: number; paint: readonly Role[] }[] = [
    { yFrac: 0.34, phaseOff: 0, span: 1.05, paint: ['accent', 'primary', hot('windRibbons')] },
    { yFrac: 0.02, phaseOff: 0.32, span: 1.18, paint: ['secondary', 'accent', hot('windRibbons')] },
    { yFrac: -0.34, phaseOff: 0.64, span: 0.96, paint: ['accent', 'accent', hot('windRibbons')] },
  ];

  windSpecs.forEach((spec) => {
    const paint: readonly Role[] = own('windRibbons') ? ['primary', 'secondary', 'primary'] : spec.paint;
    const localU = (u: number): number => (u * cycles + spec.phaseOff) % 1;
    const windPath = (s: number, u: number): Vec2 => {
      const lu = localU(u);
      const xStart = cx - (0.76 + 0.22 * gustAmt) * spec.span * quadW;
      const xSpan = (1.65 + 0.56 * gustAmt) * spec.span * quadW;
      const x = xStart + xSpan * s;
      const lift = (0.08 + 0.14 * gustAmt) * Math.sin(s * Math.PI * 1.4 - lu * Math.PI * 2) * quadH;
      const belly = 0.07 * slack * Math.sin(s * Math.PI) * quadH;
      const y = cy + spec.yFrac * quadH + lift + belly;
      return [x, y];
    };
    const headCurve = (u: number): number => ease.outCubic(Math.min(1, localU(u) / 0.72));
    const tailCurve = (u: number): number => ease.in(Math.max(0, (localU(u) - 0.22) / 0.72));
    const widthCurve = (u: number): number => {
      const lu = localU(u);
      const env = Math.sin(Math.min(1, lu / 0.94) * Math.PI);
      return env < 0.06 ? 0 : windW * env;
    };
    fx.ribbon({
      name: 'windRibbons',
      at: GROW,
      path: windPath,
      head: headCurve,
      tail: tailCurve,
      width: widthCurve,
      taper: windTaper,
      color: paint,
      alpha: flat ? 1 : (u) => Math.sin(Math.min(1, localU(u) / 0.94) * Math.PI),
      glow: 0.82 * Math.min(1.4, 0.55 + 0.45 * gustAmt),
      segments: 18,
      close: { size: closeRibbonSize, alpha: closeRibbonAlpha },
    });
  });

  // ---- 5. Old paint flakes & weathered stone grit shaken loose from the creaking timber joints (real positive gravity).
  fx.sprites({
    name: 'paintFlakes',
    sprite: 'shard',
    rate: fx.p.dustFlakes * n,
    life: [0.42, 0.82],
    from: { shape: 'box', w: 1.0 * quadW, h: 0.85 * quadH, at: [cx, cy + 0.14 * quadH] },
    dir: -Math.PI * 0.42,
    spread: 0.9,
    speed: calm ? [0.22, 0.58] : [0.42 * gustAmt, 1.05 * gustAmt],
    gravity: 3.1,
    drag: 2.0,
    size: pix ? [0.048, 0.084] : [0.056, 0.104],
    aspect: pix ? [1, 1.2] : [1.25, 2.0],
    rot: [0, Math.PI * 2],
    spin: calm ? [-1.5, 1.5] : [-5.2, 5.2],
    sizeOver: keys([0, 0.45], [0.16, 1], [0.76, 0.82], [1, 0]),
    alphaOver: pix ? undefined : fade(0.08, 0.28),
    color: own('paintFlakes') ? ['primary', 'secondary'] : ['secondary', 'primary'],
    glow: 0.42,
    close: shrinkOut,
  });

  // ---- 6. Fine restoration cleaning mist & courtyard dust drifting off the downwind edge of the scaffold.
  if (fx.p.mistDensity >= 0.5) {
    const puffBoost = soft ? 1.35 : 0.78;
    fx.sprites({
      name: 'cleanMist',
      sprite: 'puff',
      rate: fx.p.mistDensity * n,
      life: [0.48, 0.92],
      from: { shape: 'line', from: [cx + 0.16 * quadW, cy - 0.42 * quadH], to: [cx + 0.44 * quadW, cy + 0.18 * quadH] },
      dir: 0.16,
      spread: 0.48,
      speed: calm ? [0.42, 0.85] : [0.7 * (0.6 + 0.42 * gustAmt), 1.42 * (0.6 + 0.42 * gustAmt)],
      gravity: -0.5,
      drag: 1.9,
      size: [0.11 * puffBoost, 0.2 * puffBoost],
      sizeOver: keys([0, 0.3], [0.22, 1], [0.72, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.12, 0.34),
      spin: [-1.4, 1.4],
      wobble: { amp: calm ? 0.04 : 0.14, freq: 1.8 },
      color: own('cleanMist') ? ['primary', 'secondary'] : ['accent', 'primary'],
      glow: 0.5,
      close: shrinkOut,
    });
  }

  // ---- 7. Swinging restoration work-lamp light, subtle wind rumble, and rope-creak audio.
  const lampPulse = pulse(cycles);
  fx.light({
    name: 'light',
    at: GROW,
    pos: [cx + 0.58 * quadW, cy + 0.44 * quadH],
    color: 'accent',
    intensity: (u) => (0.45 + 0.44 * lampPulse(u)) * lamp,
    radius: (1.7 + quadH * 1.35) * k,
  });

  fx.sound('whoosh', { at: 0.06, pitch: 0.78 + 0.16 * gust, volume: 0.46, loop: true });
  fx.feel({ at: 0.04, shake: 0.04 });
}

export default defineEffect({
  id: 'ambient.statue-restoration-scaffold-clean',
  title: 'Statue Restoration Scaffold Clean',
  category: 'ambient',
  kind: 'strips',
  objects: ['scaffold', 'tarp'],
  source: 'statue-restoration-scaffold-clean/orvane-scaffold-tarp-ripple',
  use: 'A loose restoration tarp hangs across a swaying timber scaffold with X-bracing, bellying outward and snapping back in harbour gusts while paint flakes and mist drift past.',
  find: {
    en: ['scaffold tarp', 'statue restoration', 'wind tarp', 'timber scaffold', 'cloth ripple', 'harbour breeze', 'cleaning scaffold', 'work lamp'],
    zh: ['修复脚手架', '脚手架防水布', '雕像修复', '风吹篷布', '木质脚手架', '海风吹拂'],
  },
  events: ['ambient.dust', 'weather.fog', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  attack: GROW,
  release: RELEASE,
  extent: 2.35,
  // At max params (scaffoldSize 1.7, gustStrength 1.9, tarpSlack 1.5), timber frame, billowing wind ribbons and drifting
  // cleaning mist stay within 4.1 units of center [0.1, 0.04].
  extentMax: 4.1,
  center: [0.1, 0.04],
  elemental: true,
  params: {
    tarpSlack: { default: 0.75, min: 0.2, max: 1.5, about: 'How loosely the hanging restoration tarp sags and bellies between its timber ties.' },
    gustStrength: { default: 1, min: 0.25, max: 1.9, about: 'Strength of the harbour breeze bellying the tarp outward and driving the wind ribbons.' },
    poleSway: { default: 0.85, min: 0.15, max: 1.8, about: 'How far the timber scaffold poles lean and creak against their diagonal bracing.' },
    scaffoldSize: { default: 1.15, min: 0.65, max: 1.7, about: 'Overall scale of the timber restoration scaffold tower and hanging tarp, in units.' },
    gustCycles: { default: 1, min: 1, max: 3, about: 'Harbour breeze billows rolling across the tarp per loop cycle; rounded to a whole number so the loop has no jump.' },
    dustFlakes: { default: 12, min: 4, max: 28, about: 'Old paint flakes and stone grit shaken loose from the creaking scaffold joints per second.' },
    mistDensity: { default: 10, min: 0, max: 26, about: 'Fine restoration cleaning mist and dust drifting across the scaffold per second; 0 for none.' },
    lampGlow: { default: 0.9, min: 0.2, max: 1.7, about: 'Warmth and reach of the swinging restoration work lamp and tarp highlight sheen.' },
  },
  variants: {
    harbourGale: {
      about: 'A fierce salt-spray gale off the harbour: cobalt tarp whipping wildly with strong pole sway, double gusts and dense spray.',
      colors: ['#3b9eff', '#4a5568', '#8af2ff', '#f0fbff'],
      params: { tarpSlack: 1.4, gustStrength: 1.8, poleSway: 1.65, gustCycles: 2, mistDensity: 24 },
    },
    sunlitLimestone: {
      about: 'A dry midday courtyard restoration: pale sandstone dust sheet over warm oak timber in a gentle breeze with zero mist.',
      colors: ['#e8d4a2', '#7a5230', '#ff8c42', '#fffbf0'],
      params: { tarpSlack: 0.42, gustStrength: 0.45, poleSway: 0.3, mistDensity: 0, lampGlow: 1.45 },
    },
    nightWorkLamp: {
      about: 'A late-shift lamp-lit cleaning tower: tall emerald-teal tarp lit by a bright amber work lamp with heavy flaking grit.',
      colors: ['#34bfa3', '#3b3240', '#ffb838', '#fff4d4'],
      speed: 0.82,
      params: { scaffoldSize: 1.48, lampGlow: 1.65, dustFlakes: 24 },
    },
    bareScaffold: {
      about: 'An unwrapped timber restoration frame with the hanging tarp removed: raw cedar poles swaying briskly in the breeze.',
      colors: ['#d98c4a', '#5c3c24', '#ffe066', '#fffbe6'],
      speed: 1.25,
      params: { gustStrength: 1.45, poleSway: 1.35, dustFlakes: 22 },
      parts: { tarp: { off: true } },
    },
    coastalDryingFrame: {
      about: 'A weathered driftwood drying frame swaying in steady coastal wind, with sun-bleached linen billowing between hemp lashings and sea-spray gusts sweeping past.',
      colors: ['#d4ccb4', '#6d5843', '#9e825a', '#f5f8f5'],
      speed: 1.12,
      stretch: [1.18, 0.88],
      params: { tarpSlack: 1.24, gustStrength: 1.48, poleSway: 1.72, scaffoldSize: 1.1, mistDensity: 12, lampGlow: 0.2 },
      parts: {
        paintFlakes: { off: true },
        light: { off: true },
        windRibbons: { colors: ['#5cc8d4', '#b8f0f5'] },
        cleanMist: { colors: ['#9ee3eb', '#e8f9fb'] },
      },
    },
  },
  build(fx) {
    buildScaffoldClean(fx, false);
  },
  reduced(fx) {
    buildScaffoldClean(fx, true);
  },
});
