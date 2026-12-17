import { bump, clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { titleBloom, titleFlourish, titleRays } from '../../shapes/title-bloom.ts';

type Param = 'titleSize' | 'width' | 'hold' | 'bloom' | 'rays' | 'flourish' | 'motes' | 'sparkles';

const DURATION = 2.4;
// Leave trailing stillness past one 12 fps step (0.083 s) so the final held drawing is empty in every theme.
const MAX_SPAN = DURATION - 0.16;
const BASE_IN = 0.54;
const BASE_OUT = 0.66;
const UP = Math.PI / 2;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Fit the requested title inside the ornamental width, handling long numbers and wide CJK scripts cleanly. */
function fitTextSize(label: string, maxHalfW: number, requested: number, fontOutline: number): number {
  let advance = 0;
  for (const glyph of label) {
    advance += /[MW@%]|[^ -~]/.test(glyph) ? 1.2 : /[0-9Iil .!]/.test(glyph) ? 0.66 : 0.82;
  }
  const stroke = 2 * fontOutline;
  const fit = (2 * maxHalfW * (1.68 + stroke)) / Math.max(1, advance + stroke);
  return Math.min(requested, fit);
}

/**
 * Shared builder for normal and reduced-motion (`calm`) plays.
 * Normal: a golden bloom aura and fanning sunburst rays swell behind the centre as filigree rules unfurl,
 * the golden title blooms into crisp focus with luminous shimmer sweeps and rising golden motes, then
 * blooms and dissolves away cleanly into light and drifting stardust.
 * Reduced: stays calm in place with gentle radiance, static rays, no flying shimmer sweep, and minimal slow
 * motes, while preserving the full visual message and sounds.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const W = fx.p.width;
  const bloomScale = fx.p.bloom;
  const rayCount = Math.max(4, Math.round(fx.p.rays / 2) * 2);
  const flScale = fx.p.flourish;
  const moteN = Math.round(fx.p.motes * fx.intensity);
  const sparkN = Math.round(fx.p.sparkles * fx.intensity);
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const label = fx.label || 'ASCENSION';

  // Honour requested hold exactly, scaling bloom-in and fade-out only if a long hold crowds MAX_SPAN.
  const holdDur = fx.p.hold;
  const inOutScale = Math.min(1, (MAX_SPAN - holdDur) / (BASE_IN + BASE_OUT));
  const inDur = BASE_IN * inOutScale;
  const outDur = BASE_OUT * inOutScale;
  const spanDur = inDur + holdDur + outDur;
  const holdEnd = inDur + holdDur;

  const uIn = inDur / spanDur;
  const uOut = holdEnd / spanDur;

  const baseTextSize = fitTextSize(label, W * 0.88, fx.p.titleSize, fx.look.theme.font.outline);
  // Over a light backdrop some themes darken `core` toward ink; keep luminous highlights bright over light too.
  const brightCore: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';

  // Seed-varied ray orientation and shimmer timing so repeated plays feel naturally alive.
  const rayPhase = fx.rand.range(-0.35, 0.35);
  const sweepJitter = fx.rand.range(-0.06, 0.06);

  // Smooth open/hold/close envelope shared by the bloom, rays and filigree; hits 0 cleanly before spanDur.
  const auraOpen = (u: number): number => {
    if (u < uIn) return ease.outCubic(u / Math.max(1e-4, uIn));
    if (u > uOut) {
      const eu = clamp01((u - uOut) / Math.max(1e-4, 1 - uOut));
      if (flat) return eu < 0.8 ? 1 - ease.inCubic(eu / 0.8) : 0;
      return 1 - ease.inOut(eu);
    }
    return 1;
  };

  // Gentle breathing pulse during the hold, plus luminous bloom surges on entry and dissolve.
  const bloomPulse = (u: number): number => {
    if (calm) return 0.25;
    if (u < uIn) return 0.85 * bump(0.65)(u / Math.max(1e-4, uIn));
    if (u > uOut) {
      const eu = clamp01((u - uOut) / Math.max(1e-4, 1 - uOut));
      return 0.95 * bump(0.26)(eu);
    }
    const hu = (u - uIn) / Math.max(1e-4, uOut - uIn);
    return 0.24 + 0.22 * Math.sin(hu * Math.PI * 2);
  };

  // ---- 1. Wide golden bloom aura & horizontal anamorphic lens flare behind the title
  const bloomW = W * (0.9 + 0.2 * bloomScale);
  const bloomH = Math.max(1.32, baseTextSize * (1.42 + 0.45 * bloomScale));
  fx.shape(titleBloom, {
    name: 'bloom', at: 0, dur: spanDur, pos: [0, 0], size: [bloomW, bloomH],
    color: 'gold', color2: 'secondary', color3: brightCore,
    glow: flat ? 0 : 0.92,
    alpha: flat ? 1 : (u) => {
      if (u < uIn) return ease.outCubic(u / Math.max(1e-4, uIn));
      if (u > uOut) return 1 - ease.inCubic((u - uOut) / Math.max(1e-4, 1 - uOut));
      return 1;
    },
    p: {
      open: (u) => {
        const base = auraOpen(u);
        if (flat) return base;
        if (u > uOut) {
          const eu = clamp01((u - uOut) / Math.max(1e-4, 1 - uOut));
          return clamp01(base * (1 + 0.18 * Math.sin(eu * Math.PI)));
        }
        return base;
      },
      flare: (u) => {
        const base = (0.78 + 0.44 * bloomScale) * (calm ? 0.55 : 1);
        if (u < uIn) return base * (0.55 + 1.05 * bump(0.55)(u / Math.max(1e-4, uIn)));
        if (u > uOut) {
          const eu = clamp01((u - uOut) / Math.max(1e-4, 1 - uOut));
          return base * (1 - eu) * (1 + 0.65 * bump(0.24)(eu));
        }
        return base * 0.72;
      },
      aura: 0.72 + 0.4 * bloomScale,
      pulse: bloomPulse,
    },
  });

  // ---- 2. Fanning golden sunburst rays & sweeping diagonal shimmer glint
  const raysW = W * (0.86 + 0.18 * bloomScale);
  const raysH = Math.max(1.52, baseTextSize * (1.72 + 0.48 * bloomScale));
  const sweepAt1 = inDur * 0.9;
  const sweepDur1 = Math.min(0.46, Math.max(0.24, holdDur * 0.52));
  const sweepAt2 = holdEnd - Math.min(0.16, holdDur * 0.2);
  const sweepDur2 = Math.min(0.42, outDur * 0.68);
  const sweepPos = (u: number): number => {
    if (calm) return -2.2;
    const t = u * spanDur;
    const s1 = (t - sweepAt1) / Math.max(0.08, sweepDur1);
    if (s1 >= 0 && s1 <= 1) return lerp(-1.35, 1.35, ease.inOut(s1)) + sweepJitter;
    const s2 = (t - sweepAt2) / Math.max(0.08, sweepDur2);
    if (s2 >= 0 && s2 <= 1) return lerp(-1.25, 1.35, ease.outCubic(s2)) - sweepJitter;
    return -2.2;
  };
  fx.shape(titleRays, {
    name: 'rays', at: 0.02, dur: Math.max(0.2, spanDur - 0.06), pos: [0, 0], size: [raysW, raysH],
    color: 'gold', color2: 'accent', color3: brightCore,
    glow: flat ? 0 : 0.88,
    alpha: flat ? 1 : (u) => {
      if (u < uIn) return ease.outCubic(u / Math.max(1e-4, uIn));
      if (u > uOut) return 1 - ease.inCubic((u - uOut) / Math.max(1e-4, 1 - uOut));
      return 1;
    },
    p: {
      open: auraOpen,
      rays: rayCount,
      rot: calm ? rayPhase : (u) => rayPhase + u * 0.36,
      sweep: sweepPos,
      sweepW: calm ? 0 : 0.22,
      strength: 0.76 + 0.32 * bloomScale,
    },
  });

  // ---- 3. Symmetrical ornamental golden filigree rules & central diamond crest framing the title
  const flourishAt = inDur * 0.14;
  const flourishDur = Math.max(0.24, spanDur - flourishAt - 0.04);
  const flInU = clamp01((inDur * 0.88 - flourishAt) / flourishDur);
  const flOutU = clamp01((holdEnd - flourishAt) / flourishDur);
  const flourishOpen = (u: number): number => {
    if (u < flInU) return ease.outCubic(u / Math.max(1e-4, flInU));
    if (u > flOutU) {
      const eu = clamp01((u - flOutU) / Math.max(1e-4, 1 - flOutU));
      if (flat) return eu < 0.8 ? 1 - ease.inCubic(eu / 0.8) : 0;
      return 1 - ease.inCubic(eu);
    }
    return 1;
  };
  const flourishW = W * 1.04;
  const flourishH = Math.max(1.12, baseTextSize * 1.54);
  fx.shape(titleFlourish, {
    name: 'flourish', at: flourishAt, dur: flourishDur, pos: [0, 0], size: [flourishW, flourishH],
    color: 'gold', color2: 'secondary', color3: 'accent',
    glow: flat ? 0 : 0.65,
    alpha: flat ? 1 : (u) => {
      if (u < flInU * 0.5) return ease.out(u / Math.max(1e-4, flInU * 0.5));
      if (u > flOutU) return 1 - ease.in((u - flOutU) / Math.max(1e-4, 1 - flOutU));
      return 1;
    },
    p: {
      open: flourishOpen,
      span: 0.82,
      gap: 0.62,
      weight: 0.022 + 0.02 * flScale,
      crest: 0.55 + 0.54 * flScale,
    },
  });

  // ---- 4. The blooming golden title text itself (clean single crisp layer, zero double-letter ghosting)
  const textAt = inDur * 0.16;
  const textEnd = spanDur - (flat ? 0.06 : 0.12);
  const textDur = Math.max(0.28, textEnd - textAt);
  const tuIn = clamp01((inDur - textAt) / textDur);
  const tuOut = clamp01((holdEnd - textAt) / textDur);

  const textPos = (u: number): readonly [number, number] => {
    if (calm) return [0, 0];
    if (u < tuIn) {
      const t = u / Math.max(1e-4, tuIn);
      return [0, -0.14 * (1 - ease.outCubic(t))];
    }
    if (u > tuOut) {
      const t = (u - tuOut) / Math.max(1e-4, 1 - tuOut);
      return [0, 0.2 * ease.inOut(t)];
    }
    return [0, 0];
  };

  fx.text({
    name: 'title', at: textAt, dur: textDur, text: label,
    pos: textPos,
    size: (u) => {
      if (flat) {
        if (u < tuIn * 0.72) return baseTextSize * (0.28 + 0.72 * ease.outCubic(u / Math.max(1e-4, tuIn * 0.72)));
        if (u > tuOut) {
          const t = (u - tuOut) / Math.max(1e-4, 1 - tuOut);
          return t < 0.74 ? baseTextSize * (1 - 0.68 * ease.inCubic(t / 0.74)) : 0;
        }
        return baseTextSize;
      }
      if (u < tuIn) {
        const t = u / Math.max(1e-4, tuIn);
        return baseTextSize * (calm ? lerp(0.94, 1, ease.outCubic(t)) : lerp(0.84, 1, ease.outCubic(t)));
      }
      if (u > tuOut) {
        const t = (u - tuOut) / Math.max(1e-4, 1 - tuOut);
        return baseTextSize * (calm ? 1 : lerp(1, 1.07, ease.inOut(t)));
      }
      return baseTextSize;
    },
    color: 'gold',
    alpha: (u) => {
      if (flat) return 1;
      if (u < tuIn) return ease.outCubic(u / Math.max(1e-4, tuIn));
      if (u > tuOut) return clamp01(1 - ease.inCubic((u - tuOut) / Math.max(1e-4, 1 - tuOut)));
      return 1;
    },
  });

  // ---- 5. Buoyant golden motes rising gently across the bloom (real negative gravity so gravity: 0 & wind work)
  if (moteN > 0) {
    const moteAt = inDur * 0.22;
    const moteLifeMax = Math.min(0.68, Math.max(0.28, outDur * 0.84));
    const moteLifeMin = Math.max(0.22, moteLifeMax * 0.58);
    const moteEmit = Math.max(0.18, MAX_SPAN - moteAt - moteLifeMax - 0.04);
    const count = calm ? Math.max(2, Math.round(moteN * 0.45)) : moteN;
    fx.sprites({
      name: 'motes', at: moteAt, sprite: 'mote', count, emit: moteEmit,
      life: [moteLifeMin, moteLifeMax],
      from: { shape: 'box', w: W * 1.48, h: Math.max(0.85, baseTextSize * 1.4) },
      dir: UP, spread: 0.95, speed: calm ? [0.14, 0.36] : [0.28, 0.78],
      gravity: -1.65, drag: 1.7,
      size: [0.068, 0.125],
      sizeOver: pixel ? keys([0, 0.55], [0.24, 1], [0.72, 0.72], [1, 0]) : bump(0.32),
      alphaOver: pixel ? undefined : fade(0.14, 0.36),
      wobble: calm ? undefined : { amp: 0.09, freq: 2.1 },
      color: ['core', 'gold', 'secondary'],
      glow: flat ? 0 : 0.94,
    });
  }

  // ---- 6. Twinkling golden star glints on entry bloom and gentle falling stardust on dissolve
  if (sparkN > 0) {
    const inSparkCount = Math.max(1, Math.round(sparkN * (calm ? 0.35 : 0.52)));
    const outSparkCount = Math.max(1, Math.round(sparkN * (calm ? 0.3 : 0.48)));
    const sparkScale = pixel ? 0.7 : 1;

    // Entry bloom glints rising lightly around the golden letters.
    const inLifeMax = Math.min(0.54, Math.max(0.26, spanDur - inDur * 0.6 - 0.06));
    fx.sprites({
      name: 'sparkles', at: inDur * 0.22, sprite: 'flare', count: inSparkCount, emit: Math.min(0.26, inDur * 0.58),
      life: [inLifeMax * 0.58, inLifeMax],
      from: { shape: 'box', w: W * 1.5, h: Math.max(0.8, baseTextSize * 1.35) },
      dir: UP, spread: 1.25, speed: calm ? [0.12, 0.3] : [0.34, 0.9],
      gravity: -1.1, drag: 2.5,
      size: [0.135 * sparkScale, 0.25 * sparkScale],
      sizeOver: pixel ? keys([0, 0.6], [0.25, 1], [0.72, 0.68], [1, 0]) : bump(0.28),
      alphaOver: pixel ? undefined : fade(0.1, 0.38),
      rot: [0, 1.57], spin: calm ? 0 : [-1.8, 1.8],
      color: ['core', 'accent', 'accent'],
      glow: flat ? 0 : 0.96,
    });

    // Exit dissolve stardust settling gently downward as the title fades into light (exercises floor & gravity).
    const outAt = Math.max(inDur, holdEnd - 0.04);
    const outEmit = Math.min(0.22, outDur * 0.36);
    const outLifeMax = Math.min(0.52, Math.max(0.18, MAX_SPAN - outAt - outEmit - 0.03));
    fx.sprites({
      name: 'sparkles', at: outAt, sprite: 'flare', count: outSparkCount, emit: outEmit,
      life: [outLifeMax * 0.55, outLifeMax],
      from: { shape: 'box', w: W * 1.44, h: Math.max(0.7, baseTextSize * 1.15) },
      dir: 0, spread: Math.PI, speed: calm ? [0.12, 0.28] : [0.28, 0.78],
      gravity: 1.85, drag: 2.3,
      size: [0.125 * sparkScale, 0.23 * sparkScale],
      sizeOver: pixel ? keys([0, 0.6], [0.22, 1], [0.7, 0.65], [1, 0]) : bump(0.26),
      alphaOver: pixel ? undefined : fade(0.08, 0.4),
      rot: [0, 1.57], spin: calm ? 0 : [-2.2, 2.2],
      color: ['core', 'accent', 'accent'],
      glow: flat ? 0 : 0.96,
    });
  }

  // ---- 7. Ambient golden light swelling on entry and fading gently with the title
  fx.light({
    name: 'light', at: 0, dur: spanDur, color: 'gold',
    intensity: (u) => {
      const env = u < uIn ? ease.outCubic(u / Math.max(1e-4, uIn))
        : u > uOut ? 1 - ease.inOut((u - uOut) / Math.max(1e-4, 1 - uOut))
        : 1;
      const surge = !calm && u < uIn * 1.4 ? 0.4 * bump(0.55)(u / Math.max(1e-4, uIn * 1.4)) : 0;
      return (0.88 + surge) * env * k;
    },
    radius: W * 1.45 + 1.3,
  });

  // ---- 8. Gentle cinematic feel and harmonic golden chimes (identical sounds in reduced motion)
  fx.feel({ at: inDur * 0.65, zoom: 0.022 * Math.min(1.5, k) });
  fx.sound('rise', { at: 0, pitch: 1.04, volume: 0.55 });
  fx.sound('sparkle', { at: inDur * 0.58, pitch: 1.12, volume: 0.62 });
  fx.sound('sweep', { at: holdEnd, pitch: 0.94, volume: 0.44 });
}

export default defineEffect({
  id: 'text.title-bloom',
  title: 'Golden title bloom',
  category: 'text',
  kind: 'glyph',
  objects: [],
  use: 'Reveals a cinematic title across the centre of the screen (pass the title as text) as golden letters bloom out of a luminous sunburst halo with ornamental filigree and drifting stardust, hold, and dissolve back into light.',
  find: {
    en: [
      'blooming golden title text fade', 'golden title fade', 'title bloom', 'radiant title', 'cinematic title',
      'chapter title', 'victory title', 'glowing title text', 'golden text reveal', 'luminous title fade',
      'fantasy title card', 'area title fade',
    ],
    zh: ['金色标题淡入淡出', '光晕标题文字', '华丽标题浮现', '章节标题', '金色浮光标题', '胜利标题文字'],
  },
  events: ['level.start', 'level.complete', 'victory', 'achievement'],
  timing: 'once',
  duration: DURATION,
  extent: 2.85,
  extentMax: 4.35,
  needs: ['text'],
  params: {
    titleSize: { default: 1.02, min: 0.55, max: 1.38, about: 'Cap height of the blooming title letters in units.' },
    width: { default: 2.35, min: 1.55, max: 3.15, about: 'Half-width of the bloom aura and ornamental filigree framing the title, in units.' },
    hold: { default: 1.0, min: 0.35, max: 1.45, about: 'Seconds the title holds at full radiance before blooming out and fading away.' },
    bloom: { default: 1.0, min: 0.45, max: 1.65, about: 'Size and radiance of the golden bloom aura and sunburst behind the lettering.' },
    rays: { default: 10, min: 4, max: 16, about: 'Number of golden sunburst light rays fanning behind the title; rounded to an even count.' },
    flourish: { default: 1.0, min: 0.4, max: 1.5, about: 'Boldness of the ornamental filigree lines and central diamond crest framing the title.' },
    motes: { default: 28, min: 0, max: 52, about: 'Buoyant golden dust motes drifting upward around the title; 0 for none.' },
    sparkles: { default: 18, min: 0, max: 36, about: 'Twinkling star glints blooming along the title on entry and dissolve; 0 for none.' },
  },
  variants: {
    royal: {
      about: 'A regal amber-and-crimson title bloom with dense rays, bold filigree and abundant rising stardust.',
      colors: ['#ffcf40', '#8f2d56', '#ff8c42'],
      params: { bloom: 1.4, rays: 14, flourish: 1.35, motes: 44, sparkles: 30 },
      volume: 1.15,
    },
    celestial: {
      about: 'An ethereal moonlit silver-blue title fade that lingers slowly with wide soft bloom and drifting starlight.',
      colors: ['#b8e8ff', '#3a5ba0', '#f5d0ff'],
      speed: 0.76, gravity: 0.6,
      params: { bloom: 1.45, rays: 12, flourish: 0.85, hold: 1.35, motes: 42 },
      pitch: 1.14,
    },
    ember: {
      about: 'A smouldering copper-and-flame title fade with intense sunburst rays, bold lettering and blazing sparkles.',
      colors: ['#ff9436', '#7a1c1c', '#ffe066'],
      params: { titleSize: 1.24, bloom: 1.25, rays: 16, sparkles: 32, motes: 36 },
      pitch: 0.9,
    },
    minimal: {
      about: 'An understated, graceful title fade with slim filigree, gentle bloom and no rays, motes or sparkles.',
      params: { bloom: 0.65, flourish: 0.55, motes: 0, sparkles: 0, width: 1.9 },
      parts: { rays: { off: true } },
      volume: 0.72,
    },
    quick: {
      about: 'A brisk chapter-card title bloom at faster tempo with compact framing and a brief luminous hold.',
      speed: 1.5,
      params: { hold: 0.45, width: 1.9, titleSize: 0.88, bloom: 0.85 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
