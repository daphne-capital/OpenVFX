import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { focusBorder, focusNeedles, focusRing, focusWedges } from '../../shapes/focus-lines.ts';

type Params = 'lines' | 'clearRadius' | 'weight' | 'jagged' | 'flicker' | 'needles' | 'border' | 'ring';

// 0.10 s inward rush + 0.40 s flickering comic hold + 0.12 s rapid outward snap = 0.62 s.
const DURATION = 0.62;
const EXTENT = 4;
// Preview framing half-height in units (extent with its 8% margin), used to scale screen line weights with UNIT.
const UNITS = EXTENT * 1.08;

/**
 * Shared builder for both normal and reduced-motion versions.
 * In normal mode, dozens of thick-to-thin wedges rush in from the screen edges in 0.10 s, flicker at fresh
 * comic-book angles over 0.40 s, then snap outward and vanish with a crisp zoom punch.
 * In reduced motion (`calm`), the same framing composition glides gently in and out with steady angles,
 * slender lines and restrained contrast so no region flashes.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const px = fx.look.theme.pixel;
  const solid = fx.look.solid;
  const flat = solid > 0;
  const onLight = fx.look.backdrop === 'light' ? 1 : 0;
  const lines = Math.round(fx.p.lines);
  const clear = fx.p.clearRadius;
  const jagged = fx.p.jagged;
  const flickerRate = calm ? 0 : fx.p.flicker;

  // Layer durations finish cleanly at least one frame before DURATION so no screen layer sits active at alpha 1 at the end.
  const WEDGE_DUR = DURATION - 0.035;
  const BORDER_DUR = DURATION - 0.07;
  const NEEDLE_AT = 0.015;
  const NEEDLE_DUR = DURATION - 0.055;
  const RING_AT = 0.06;
  const RING_DUR = DURATION - 0.11;

  // Inward rush (0..0.18, ~0.105 s), hold (0.18..0.84, ~0.39 s), rapid outward snap (0.84..0.99 -> empty before layer end).
  const prog = (u: number): number => {
    if (calm) {
      if (u < 0.28) return ease.outCubic(u / 0.28);
      if (u < 0.74) return 1;
      return Math.max(0, 1 - ease.inCubic(Math.min(1, (u - 0.74) / 0.25)));
    }
    if (u < 0.18) return ease.outCubic(u / 0.18);
    if (u < 0.84) return 1;
    return Math.max(0, 1 - ease.inCubic(Math.min(1, (u - 0.84) / 0.15)));
  };

  // Border retracts cleanly slightly before wedges so stepped themes never leave stray corner triangles.
  const borderProg = (u: number): number => {
    if (calm) return prog(u) * 0.65;
    if (u < 0.19) return ease.outCubic(u / 0.19);
    if (u < 0.82) return 1;
    return Math.max(0, 1 - ease.inCubic(Math.min(1, (u - 0.82) / 0.17)));
  };

  // Width pinch: ramps smoothly to 1 on entry and pinches cleanly to 0 right as the wedges snap off-screen.
  const pinch = calm
    ? keys([0, 0.15], [0.24, 1], [0.78, 1], [0.99, 0])
    : keys([0, 0.22], [0.12, 1], [0.84, 1], [0.99, 0]);

  // Stepped redraw counter during the hold phase: redraws rays at slightly different angles every few frames.
  const redrawStep = (u: number): number => {
    if (flickerRate <= 0 || u < 0.18) return 0;
    return Math.floor((u - 0.18) * WEDGE_DUR * flickerRate) + 1;
  };

  // Restraint in reduced motion keeps luminance swings gentle across every 10-degree field (zero flashes) while staying legible.
  const weightScale = (calm ? 0.52 : 1) * (0.82 + 0.18 * k);
  const calmAlpha = calm ? (flat ? 1 : 0.68) : 1;
  const glowAmt = flat ? 0 : calm ? 0.5 : 1;

  // 1. Outer dramatic comic perimeter border & corner framing teeth behind the wedges.
  if (fx.p.border > 0) {
    fx.post(focusBorder, {
      name: 'border',
      anchored: true,
      dur: BORDER_DUR,
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: calm ? (flat ? 1 : 0.54) : 1,
      p: {
        teeth: Math.max(12, Math.round(lines * 0.75)),
        prog: borderProg,
        strength: fx.p.border * (calm ? 0.55 : 1) * (0.85 + 0.15 * k),
        step: redrawStep,
        px,
        solid,
        units: UNITS,
      },
    });
  }

  // 2. Hero thick-to-thin concentration wedge lines converging on the origin.
  // Marked as a flash in normal motion so the run-time flash limiter caps rapid stacked replays to WCAG 2.3.1 limits.
  fx.post(focusWedges, {
    name: 'wedges',
    anchored: true,
    dur: WEDGE_DUR,
    flash: !calm,
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    alpha: calmAlpha,
    p: {
      lines,
      clear: calm ? Math.min(0.80, clear + 0.06) : clear,
      prog,
      weight: fx.p.weight * weightScale,
      jagged: calm ? jagged * 0.55 : jagged,
      step: redrawStep,
      pinch,
      px,
      solid,
      units: UNITS,
      glowAmt,
      onLight,
    },
  });

  // 3. Interleaved fine accent speed-needles stabbing slightly closer to the subject.
  if (fx.p.needles > 0) {
    fx.post(focusNeedles, {
      name: 'needles',
      anchored: true,
      at: NEEDLE_AT,
      dur: NEEDLE_DUR,
      flash: !calm,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      alpha: calmAlpha,
      p: {
        lines: Math.max(10, Math.round(lines * 0.6)),
        clear: Math.max(0.12, (calm ? clear + 0.05 : clear) * 0.89),
        prog,
        weight: fx.p.weight * fx.p.needles * weightScale,
        jagged: Math.min(0.85, (calm ? jagged * 0.55 : jagged) * 1.15),
        step: (u) => redrawStep(Math.min(1, u + 0.03)),
        pinch,
        px,
        solid,
        units: UNITS,
        glowAmt,
        onLight,
      },
    });
  }

  // 4. Broken comic focus ring hugging the clear circle around the subject as the wedges arrive.
  if (fx.p.ring > 0) {
    const ringBaseW = (calm ? 0.015 : 0.026) * fx.p.ring * (0.85 + 0.15 * k);
    fx.post(focusRing, {
      name: 'focusRing',
      anchored: true,
      at: RING_AT,
      dur: RING_DUR,
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      alpha: calm ? (flat ? 1 : 0.65) : 1,
      p: {
        radius: (u) => {
          const base = (calm ? Math.min(0.80, clear + 0.05) : clear) * 0.96;
          if (u < 0.18) return base * (1.26 - 0.26 * ease.outCubic(u / 0.18));
          if (u < 0.80) return base * (1 + (calm ? 0 : 0.016 * Math.sin(u * 25)));
          return base * (1 + 0.38 * ease.inCubic((u - 0.80) / 0.20));
        },
        width: (u) => ringBaseW * keys([0, 0], [0.14, 1.15], [0.28, 0.95], [0.78, 0.9], [0.95, 0])(u),
        dashes: Math.max(6, Math.min(18, Math.round(lines * 0.28))),
        duty: calm ? 0.48 : 0.58,
        step: redrawStep,
        px,
        solid,
        units: UNITS,
        glowAmt,
      },
    });
  }

  // Camera feel: a crisp small zoom punch as the focus lines slam in, plus a subtle impact kick.
  fx.feel({ at: 0.04, zoom: 0.065 * k, shake: 0.08 * k });

  // Sound: rapid inward whoosh, crisp lock-in impact, and outward snap sweep.
  fx.sound('whoosh', { pitch: 1.25, volume: 0.85 });
  fx.sound('heavy', { at: 0.07, pitch: 1.35, volume: 0.55 });
  fx.sound('sweep', { at: 0.48, pitch: 1.45, volume: 0.5 });
}

export default defineEffect({
  id: 'screen.focus-lines',
  title: 'Focus lines',
  category: 'screen',
  use: 'Dramatic comic-book concentration lines frame a special move, critical hit or big reveal around a subject; place at the subject.',
  find: {
    en: ['focus lines', 'concentration lines', 'manga lines', 'comic lines', 'anime impact', 'dramatic reveal', 'special move', 'action lines'],
    zh: ['集中线', '漫画集中线', '聚焦线', '特写线', '必杀技特效', '动感线条'],
  },
  events: ['hit.crit', 'charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: EXTENT,
  elemental: true,
  params: {
    lines: { default: 36, min: 18, max: 84, about: 'Number of main concentration wedge lines converging around the subject; rounded to a whole number.' },
    clearRadius: { default: 0.42, min: 0.18, max: 0.72, about: 'Radius of the clear circle kept open around the subject, as a share of half the screen height.' },
    weight: { default: 1, min: 0.45, max: 1.85, about: 'Thickness of the outer wedge bases: 0.45 for fine manga ink strokes, 1.85 for bold dramatic beams.' },
    jagged: { default: 0.42, min: 0.05, max: 0.72, about: 'How unevenly the wedge tips stab toward the centre, from an even circle to a wild jagged burst.' },
    flicker: { default: 10, min: 0, max: 18, about: 'How many times per second the lines redraw at fresh angles during the hold; 0 holds them steady.' },
    needles: { default: 1, min: 0, max: 1.8, about: 'Weight of the fine accent needles interleaved between the main wedges; 0 for none.' },
    border: { default: 1, min: 0, max: 1.8, about: 'Depth and weight of the outer framing teeth and corner vignette at the screen edges; 0 for none.' },
    ring: { default: 1, min: 0, max: 1.8, about: 'Thickness of the broken focus ring hugging the clear circle around the subject; 0 for none.' },
  },
  variants: {
    manga: {
      about: 'Classic high-density black-and-gold comic ink concentration lines with crisp fine strokes and rapid redraw flicker.',
      colors: ['#1e1b2e', '#f5b82e', '#ff3d71'],
      params: { lines: 68, weight: 0.65, jagged: 0.55, flicker: 14, needles: 1.35, ring: 0.75 },
    },
    supernova: {
      about: 'A blazing golden-crimson special move reveal with heavy wide beams, a tight focus circle and bold outer framing.',
      colors: ['#ff5e1a', '#ffd23f', '#fff4b8'],
      params: { lines: 30, clearRadius: 0.32, weight: 1.65, border: 1.55, ring: 1.5 },
    },
    stealth: {
      about: 'A cool cyan-violet lock-on with a wide clear circle, sparse steady needles and no outer border.',
      colors: ['#24f0ff', '#5d2eff', '#b8fffa'],
      params: { lines: 22, clearRadius: 0.58, weight: 0.7, flicker: 0, border: 0, needles: 1.4, ring: 1.3 },
    },
    impact: {
      about: 'A sharp, snappy critical-hit frame that rushes in faster with spiky crimson-pink wedges and no inner ring.',
      colors: ['#ff1f6d', '#8c0d4e', '#ffe066'],
      speed: 1.35,
      params: { lines: 48, clearRadius: 0.36, weight: 1.25, jagged: 0.64, ring: 0 },
    },
    closeup: {
      about: 'A dramatic tight-frame reveal with a small clear spotlight and deep framing around the edges.',
      colors: ['#6b4eff', '#261466', '#42f5d4'],
      speed: 0.8,
      params: { lines: 44, clearRadius: 0.24, weight: 1.2, border: 1.7, needles: 0.9, ring: 1.2 },
    },
  },
  source: 'buffs/speed-line-burst',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
