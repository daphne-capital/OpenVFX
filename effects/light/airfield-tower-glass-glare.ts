import { bump, clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  towerAnamorphicFlare,
  towerCabFrame,
  towerRidgeGlow,
  towerSunStreak,
} from '../../shapes/light-airfield-tower-glass-glare.ts';

type Params =
  | 'flareStrength'
  | 'bloomSpread'
  | 'cabWidth'
  | 'paneCount'
  | 'sweepSpeed'
  | 'ridgeHeight'
  | 'moteCount'
  | 'glintCount';

/**
 * Shared builder for normal and reduced-motion (`calm`) plays.
 * Late sun strikes the slanted front panes of a small civil airfield tower cab: a bright streak runs across
 * the glass, widens into a soft bloom, and slides off the frame edge as the sun drops below the ridge.
 */
function buildTowerGlare(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const cabW = fx.p.cabWidth * k;
  const quad = (cabW * 0.5) / 0.72;
  const panes = Math.round(fx.p.paneCount);
  const flare = fx.p.flareStrength;
  const spread = fx.p.bloomSpread;
  const ridgeH = fx.p.ridgeHeight;

  const frameDur = 1.46;
  const sweepStart = 0.08;
  const sweepDur = Math.max(0.78, Math.min(1.26, 1.20 / fx.p.sweepSpeed));
  const sweepEnd = Math.min(1.38, sweepStart + sweepDur);

  // Normalised progress across the sun flare sweep [0..1].
  const sweepF = (t: number): number => clamp01((t - sweepStart) / Math.max(0.15, sweepEnd - sweepStart));

  // Horizontal position of the sun streak across the slanted glass bay (in cab uv units):
  // starts on the left slanted pane (-0.64), glides across the front panes, and slides off the right edge (+1.02).
  const streakXAt = (t: number): number => {
    const f = ease.inOut(sweepF(t));
    return calm ? -0.15 + 0.30 * f : -0.64 + 1.66 * f;
  };

  // Streak widens smoothly from a sharp initial line (0.14) into a soft golden bloom as it nears the right edge.
  const bloomWAt = (t: number): number => {
    const f = sweepF(t);
    return (0.14 + 0.42 * ease.outCubic(f)) * spread;
  };

  // Smooth open and clean shrink-out for the civil tower cab (zero ghosts in flat themes).
  const cabReveal = (u: number): number => {
    if (u < 0.09) return ease.outCubic(u / 0.09);
    if (u > 0.86) return 1 - ease.in((u - 0.86) / 0.14);
    return 1;
  };

  // ---- 1. Low late-afternoon sunset ridge glow behind the tower cab dropping below the ridge.
  const ridgePeakW = (flat ? 0.115 : 0.14) * Math.sqrt(chunk);
  fx.shape(towerRidgeGlow, {
    name: 'ridgeGlow',
    at: 0,
    dur: frameDur,
    size: quad * 1.12,
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0], [0.10, 0.92], [0.68, 0.78], [0.92, 0.28], [1, 0]),
    glow: 0.48,
    p: {
      height: ridgeH,
      drop: (u) => ease.inOut(sweepF(u * frameDur)),
      width: (u) => {
        const rev = cabReveal(u);
        const setFade = 1 - 0.55 * ease.smooth(clamp01((u - 0.52) / 0.48));
        return ridgePeakW * rev * (flat ? (u > 0.84 ? 1 - ease.inOut(clamp01((u - 0.84) / 0.14)) : setFade) : 1);
      },
      reveal: cabReveal,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Small civil airfield control tower cab with overhanging roof, beacon mast and outward-slanted panes.
  fx.shape(towerCabFrame, {
    name: 'towerCab',
    at: 0,
    dur: frameDur,
    size: quad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.09, 1], [0.85, 1], [1, 0]),
    glow: 0.16,
    p: {
      panes,
      flareX: (u) => streakXAt(u * frameDur),
      bloomW: (u) => bloomWAt(u * frameDur),
      reveal: cabReveal,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Bright sun streak striking the slanted glass and widening into a soft bloom sliding off the frame edge.
  const streakDur = Math.max(0.55, sweepEnd - sweepStart);
  const streakPeakW = (flat ? 0.17 : 0.16) * Math.sqrt(chunk) * (0.68 + 0.34 * flare);
  fx.shape(towerSunStreak, {
    name: 'sunStreak',
    at: sweepStart,
    dur: streakDur,
    size: quad,
    color: 'accent',
    color2: 'primary',
    color3: fx.recoloured('sunStreak', true) ? 'primary' : 'core',
    alpha: flat ? 1 : keys([0, 0], [0.14, 0.94], [0.72, 0.86], [1, 0]),
    glow: 0.72,
    p: {
      posX: (u) => streakXAt(sweepStart + u * streakDur),
      spread: (u) => bloomWAt(sweepStart + u * streakDur),
      width: (u) => {
        if (u < 0.14) return streakPeakW * ease.outCubic(u / 0.14);
        if (u > 0.74) return streakPeakW * (1 - ease.inOut(clamp01((u - 0.74) / (flat ? 0.22 : 0.26))));
        return streakPeakW;
      },
      reveal: (u) => cabReveal((sweepStart + u * streakDur) / frameDur),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Riding anamorphic horizontal lens-flare streak and starburst sliding off the edge as the sun drops.
  const flareQuad = (0.58 * (0.62 + 0.42 * flare) * k) / 0.82;
  const flarePeakW = (flat ? 0.115 : 0.11) * Math.sqrt(chunk);
  fx.shape(towerAnamorphicFlare, {
    name: 'flareCrest',
    at: sweepStart + 0.02,
    dur: Math.max(0.50, streakDur - 0.04),
    pos: (u) => {
      const t = sweepStart + 0.02 + u * Math.max(0.50, streakDur - 0.04);
      const xUv = Math.max(-0.62, Math.min(0.76, streakXAt(t)));
      // Drops gently down the slanted pane as the sun dips toward the ridge.
      const yUv = 0.16 - 0.22 * ease.inOut(sweepF(t));
      return [xUv * quad, yUv * quad];
    },
    size: (u) => flareQuad * (0.72 + 0.36 * bump(0.45)(u)),
    color: 'accent',
    color2: 'primary',
    color3: fx.recoloured('flareCrest', true) ? 'primary' : 'core',
    alpha: flat ? 1 : keys([0, 0], [0.16, 0.94], [0.70, 0.86], [1, 0]),
    glow: 0.88,
    p: {
      reach: (u) => Math.min(0.88, (0.52 + 0.32 * flare) * (0.65 + 0.40 * bump(0.45)(u))),
      width: (u) => {
        if (u < 0.18) return flarePeakW * ease.outCubic(u / 0.18);
        if (u > 0.72) return flarePeakW * (1 - ease.inOut(clamp01((u - 0.72) / (flat ? 0.24 : 0.28))));
        return flarePeakW;
      },
      bloom: spread,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Warm sunlit airfield dust motes drifting softly past the cab glass under real gravity.
  if (fx.p.moteCount >= 1) {
    fx.sprites({
      name: 'sunMotes',
      at: 0.10,
      emit: 0.56,
      sprite: 'mote',
      count: fx.p.moteCount * fx.intensity,
      life: [0.38, 0.62],
      from: { shape: 'box', w: cabW * 0.92, h: quad * 0.75, at: [0, quad * 0.14] },
      dir: -Math.PI * 0.5,
      spread: 1.5,
      speed: calm ? [0.06, 0.16] : [0.12, 0.34],
      gravity: 1.45,
      drag: 1.7,
      wobble: calm ? undefined : { amp: 0.11, freq: 2.2 },
      size: flat ? (pixel ? [0.052, 0.072] : [0.044, 0.064]) : [0.05, 0.088],
      sizeOver: bump(0.35),
      ...(flat ? {} : { alphaOver: bump(0.35) }),
      color: fx.recoloured('sunMotes', true) ? ['primary', 'accent'] : ['core', 'accent', 'primary'],
      glow: 0.82,
    });
  }

  // ---- 6. Specular star glints catching the slanted window mullions and roof eaves as the flare sweeps across.
  if (fx.p.glintCount >= 1) {
    fx.sprites({
      name: 'paneGlints',
      at: sweepStart + 0.06,
      emit: Math.min(0.68, streakDur * 0.82),
      sprite: 'flare',
      count: fx.p.glintCount * fx.intensity,
      life: [0.22, 0.38],
      from: { shape: 'box', w: cabW * 0.78, h: quad * 0.42, at: [0, quad * 0.08] },
      speed: calm ? [0.04, 0.10] : [0.10, 0.28],
      drag: 3.0,
      gravity: 0.55,
      size: flat ? [0.064, 0.105] : [0.072, 0.135],
      sizeOver: bump(0.30),
      ...(flat ? {} : { alphaOver: bump(0.30) }),
      rot: [0, TAU],
      spin: calm ? 0 : [-2.4, 2.4],
      color: fx.recoloured('paneGlints', true) ? ['primary', 'secondary'] : ['core', 'accent', 'secondary'],
      glow: 0.95,
    });
  }

  // ---- 7. Warm dynamic sunset light, subtle golden-hour camera feel, and gentle airfield audio.
  fx.light({
    name: 'flareCrest',
    at: sweepStart,
    dur: streakDur,
    color: 'accent',
    radius: cabW * (1.2 + 0.65 * bloomWAt(sweepStart + streakDur * 0.5)),
    intensity: (u) => (1.0 + 0.75 * flare) * fx.intensity * bump(0.45)(u),
  });

  if (!calm) {
    fx.feel({ at: sweepStart + streakDur * 0.42, zoom: 0.02 });
  }
  fx.sound('sweep', { at: sweepStart, pitch: 0.96, volume: 0.38 });
  fx.sound('sparkle', { at: sweepStart + streakDur * 0.38, pitch: 1.28, volume: 0.46 });
}

export default defineEffect({
  id: 'light.airfield-tower-glass-glare',
  title: 'Airfield Tower Glass Glare',
  category: 'light',
  kind: 'sweep',
  objects: ['towerCab'],
  use: 'Play for a late-sun airfield cue, tower panorama or sunset horizon reveal: a bright sun streak strikes slanted control-tower panes, widens into a soft bloom and slides off the frame.',
  find: {
    en: ['airfield tower', 'control tower', 'glass glare', 'sun flare', 'slanted panes', 'sunset bloom', 'cab glass', 'ridge'],
    zh: ['机场塔台', '玻璃眩光', '夕阳耀斑', '斜窗反光', '晚霞光晕'],
  },
  events: ['level.start', 'checkpoint'],
  timing: 'once',
  duration: 1.5,
  center: [0, 0],
  extent: 1.52,
  // At max cabWidth (2.55), flareStrength (1.85) and bloomSpread (1.8), ridgeGlow and flareCrest stay inside 2.45.
  extentMax: 2.45,
  source: 'airfield-tower-glass-glare/hollin-cab-glass-sun-flare',
  params: {
    flareStrength: {
      default: 1.0,
      min: 0.4,
      max: 1.85,
      about: 'Brightness and reach of the late sun streak and anamorphic starburst sweeping across the slanted cab glass.',
    },
    bloomSpread: {
      default: 1.0,
      min: 0.45,
      max: 1.8,
      about: 'How widely the bright streak blooms into a soft sunlit wash across the front panes before sliding off.',
    },
    cabWidth: {
      default: 1.85,
      min: 1.2,
      max: 2.55,
      about: 'Horizontal width of the small civil airfield control tower cab roof and glass bay in units.',
    },
    paneCount: {
      default: 4,
      min: 3,
      max: 6,
      about: 'Number of slanted front window panes separated by angled mullions across the cab; rounded to a whole number.',
    },
    sweepSpeed: {
      default: 1.0,
      min: 0.6,
      max: 1.7,
      about: 'How briskly the late sun streak sweeps across the slanted panes and drops off the right edge.',
    },
    ridgeHeight: {
      default: 0.55,
      min: 0.25,
      max: 0.95,
      about: 'Height and prominence of the warm sunset horizon glow behind the tower cab.',
    },
    moteCount: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Fine sunlit dust motes drifting across the tower cab glass; 0 for none.',
    },
    glintCount: {
      default: 9,
      min: 0,
      max: 22,
      about: 'Crisp specular glints sparking off the angled window mullions as the sun streak passes; 0 for none.',
    },
  },
  variants: {
    clearingSky: {
      about: 'A broad sky-blue reflection slides off the right edge of the glass, leaving the dark panes clear.',
      colors: ['#26577e', '#476586', '#81d2ff', '#f2faff'],
      params: {
        cabWidth: 2.22, paneCount: 3, flareStrength: 0.75, bloomSpread: 1.72,
        sweepSpeed: 1.34, moteCount: 0, glintCount: 0,
      },
      parts: { ridgeGlow: { off: true }, flareCrest: { off: true }, sunStreak: { colors: ['#cbf3ff', '#53adff'] } },
      speed: 0.85,
    },
    goldenRidge: {
      about: 'A deep amber-and-crimson late sunset flare widening across a concrete tower cab over a glowing ridge.',
      colors: ['#ffe09c', '#5e4954', '#ff7b3b', '#fffaf0'],
      params: { flareStrength: 1.55, bloomSpread: 1.5, ridgeHeight: 0.85, moteCount: 22 },
      speed: 0.88,
    },
    coastalNoon: {
      about: 'A sharp silver-cyan glare slicing briskly across a wide six-pane coastal tower cab with crisp mullion glints.',
      colors: ['#b8f0ff', '#2b5578', '#ffd966', '#ffffff'],
      params: { cabWidth: 2.35, paneCount: 6, sweepSpeed: 1.5, flareStrength: 1.45, glintCount: 18, moteCount: 0 },
      parts: { sunMotes: { off: true } },
      speed: 1.15,
    },
    duskHaze: {
      about: 'A soft rose-violet dusk bloom lingering gently over a compact three-pane rural airfield cab.',
      colors: ['#ffc2de', '#46386b', '#ff9468', '#fff4fa'],
      params: { paneCount: 3, bloomSpread: 1.7, flareStrength: 0.75, sweepSpeed: 0.72, glintCount: 5 },
      pitch: 0.88,
    },
    regionalMini: {
      about: 'A compact civil strip tower scaled down for subtle map or interface cues with a slim flare.',
      scale: 0.74,
      params: { cabWidth: 1.35, flareStrength: 0.85, bloomSpread: 0.75, moteCount: 6, glintCount: 5 },
      volume: 0.65,
      pitch: 1.2,
    },
  },
  build(fx) {
    buildTowerGlare(fx, false);
  },
  reduced(fx) {
    buildTowerGlare(fx, true);
  },
});
