import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { painterLinenPanel, painterWideBrush } from '../../shapes/trail-scene-painter-flats.ts';

type Param =
  | 'sweepWidth'
  | 'gessoThickness'
  | 'strokeSpeed'
  | 'panelLength'
  | 'panelHeight'
  | 'lampWarmth'
  | 'drops'
  | 'chalkMist';

/** Total play duration in seconds (exact whole frames in 15 fps toon and 12 fps pixel). */
const DURATION = 1.5;
/** Pieces along the brush stroke so wet droplets and drying chalk wisps emit right behind the bristles. */
const PIECES = 6;

/**
 * Scene painter flats: a wide theatrical priming brush drags a milky band of hide size across a stretched linen
 * panel, leaving a glossy wet trail that dulls to chalky matte and begins to hold warm studio lamplight.
 * `calm` is the reduced-motion version: smooth unhurried brush sweep with gentle drying sheen and no flicked drops.
 */
function buildPainterFlat(fx: Fx<Param>, calm: boolean): void {
  const { sweepWidth, gessoThickness, strokeSpeed, panelLength, panelHeight, lampWarmth, drops, chalkMist } = fx.p;
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  const chunk = Math.sqrt(fx.look.chunk);

  // Isotropic quad half-extents for the stretched theatre flat (panel fills 0.86 of quadHalfW, 0.72 of quadHalfH).
  const quadHalfW = panelLength / (2 * 0.86);
  const quadHalfH = panelHeight / (2 * 0.72);
  const innerHalfW = panelLength * 0.44;
  const bandHalfH = Math.min(panelHeight * 0.42, panelHeight * (0.16 + 0.16 * sweepWidth));

  // Stroke and drying timing inside active body duration (1.40 s leaves clean empty buffer before 1.50 s).
  const bodyDur = 1.40;
  const strokeDur = Math.min(0.96, Math.max(0.42, (calm ? 0.84 : 0.74) / strokeSpeed));
  const strokeFrac = clamp01(strokeDur / bodyDur);

  const progressAt = (u: number): number => {
    const f = clamp01(u / Math.max(strokeFrac, 0.06));
    return calm ? ease.smooth(f) : ease.outCubic(f);
  };

  // Glossy wet trail dulls smoothly to chalky white as the stroke approaches and passes the far edge.
  const dryAt = (u: number): number => {
    const start = Math.max(0.28, strokeFrac * 0.55);
    const end = Math.min(0.82, Math.max(start + 0.25, strokeFrac + 0.18));
    return ease.smooth(clamp01((u - start) / Math.max(0.12, end - start)));
  };

  // Panel stands ready on frame 1 so the brush starts flush on its left edge, then retracts cleanly at the end.
  const visAt = (u: number): number => {
    if (u < 0.05) return lerp(0.86, 1, ease.outCubic(clamp01(u / 0.05)));
    const exitStart = Math.max(strokeFrac + 0.12, 0.76);
    if (u <= exitStart) return 1;
    return 1 - ease.smooth(clamp01((u - exitStart) / (0.97 - exitStart)));
  };

  const brushXAt = (f: number): number => lerp(-innerHalfW, innerHalfW, calm ? ease.smooth(f) : ease.outCubic(f));

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // 1. Stretched wooden theatre flat & woven linen panel taking the milky gesso band and studio lamplight.
  fx.shape(painterLinenPanel, {
    name: 'linenFlat',
    dur: bodyDur,
    size: [quadHalfW, quadHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? Math.min(0.32, 0.16 * lampWarmth) : 0,
    p: {
      progress: progressAt,
      dry: dryAt,
      bandW: sweepWidth,
      thick: gessoThickness,
      lamp: lampWarmth,
      vis: visAt,
      solid: flat ? 1 : 0,
      line: chunk,
    },
  });

  // 2. Twin parallel glossy wet hide-size specular sheen ribbons gliding behind the bristles and thinning as the coat dries.
  const trailW = (0.078 + 0.088 * sweepWidth) * (0.68 + 0.34 * gessoThickness) * (flat ? chunk * 0.82 : 1);
  const trailDur = Math.min(bodyDur - 0.14, strokeDur + 0.28);
  for (let tIdx = 0; tIdx < 2; tIdx += 1) {
    const laneSign = tIdx === 0 ? 1 : -1;
    const laneY = laneSign * bandHalfH * 0.44;
    fx.ribbon({
      name: 'wetTrail',
      dur: trailDur,
      path: (s, u) => {
        const x = lerp(-innerHalfW, innerHalfW, s);
        const yWave = Math.sin(s * Math.PI * 2.8 + u * 2.2 + tIdx * 1.4) * 0.032 * panelHeight * (1 - 0.45 * u);
        return [x, laneY + yWave];
      },
      head: (u) => {
        const f = clamp01((u * trailDur) / Math.max(strokeDur, 0.05));
        return calm ? ease.smooth(f) : ease.outCubic(f);
      },
      tail: (u) => ease.smooth(clamp01((u - 0.26) / 0.68)),
      width: keys([0, trailW * 0.45], [0.24, trailW], [0.72, trailW * 0.65], [0.95, 0]),
      taper: (s) => 0.45 + 0.55 * Math.sin(s * Math.PI),
      color: own('wetTrail') ? ['primary', 'secondary'] : ['accent', hot('wetTrail'), 'primary'],
      alpha: flat ? 1 : fall(0.72),
      glow: soft ? Math.min(0.82, 0.46 * gessoThickness) : 0.12,
      segments: 18,
    });
  }

  // 3. Wide theatrical scene-painter priming brush dragging smoothly across the linen panel.
  const brushBoxW = 0.88 + 0.08 * panelLength;
  const brushBoxH = Math.min(panelHeight * 0.58, 0.52 + 0.28 * sweepWidth);
  const brushDur = strokeDur + 0.08;
  fx.shape(painterWideBrush, {
    name: 'sizingBrush',
    dur: brushDur,
    pos: (u) => {
      const f = clamp01((u * brushDur) / Math.max(strokeDur, 0.05));
      const liftY = u > 0.84 ? ease.in(clamp01((u - 0.84) / 0.16)) * 0.24 : 0;
      return [brushXAt(f) + brushBoxH * 0.48, liftY];
    },
    size: [brushBoxW, brushBoxH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.22 : 0,
    p: {
      scale: (u) => {
        if (u < 0.08) return lerp(0.28, 1, ease.outCubic(u / 0.08));
        if (u < 0.84) return 1;
        return 1 - ease.in(clamp01((u - 0.84) / 0.14));
      },
      brushW: sweepWidth,
      load: gessoThickness,
      solid: flat ? 1 : 0,
      line: chunk,
    },
  });

  // Warm travelling studio light shared under sizingBrush.
  fx.light({
    name: 'sizingBrush',
    dur: bodyDur * 0.92,
    color: 'accent',
    intensity: keys([0, 0], [0.22, 0.85 * lampWarmth], [0.76, 1.15 * lampWarmth], [1, 0]),
    radius: (1.8 + 0.45 * panelLength) * (0.75 + 0.25 * lampWarmth),
  });

  // Helper to split counts cleanly across the stroke slices without `continue`.
  const share = (total: number, i: number): number =>
    Math.round((total * (i + 1)) / PIECES) - Math.round((total * i) / PIECES);
  const timeAtFrac = (s: number): number => {
    const c = clamp01(s);
    const inv = calm ? c : 1 - Math.cbrt(1 - c);
    return strokeDur * inv;
  };

  // 4. Wet hide-size droplets flicked off the dragging bristles and falling with real gravity.
  const dropTotal = calm ? Math.round(drops * 0.30) : Math.round(drops);
  if (dropTotal >= 1) {
    const dropLifeMax = calm ? 0.28 : 0.46;
    for (let i = 0; i < PIECES; i += 1) {
      const count = share(dropTotal, i);
      if (count > 0) {
        const s0 = i / PIECES;
        const s1 = (i + 1) / PIECES;
        const at = timeAtFrac(s0);
        const emit = Math.max(0.02, timeAtFrac(s1) - at);
        const maxLife = Math.max(0.16, Math.min(dropLifeMax, bodyDur - at - emit - 0.06));
        fx.sprites({
          name: 'gessoDrops',
          sprite: 'shard',
          count: count * n,
          at,
          emit,
          life: [maxLife * 0.58, maxLife],
          from: {
            shape: 'line',
            from: [lerp(-innerHalfW, innerHalfW, s0), -bandHalfH * 0.75],
            to: [lerp(-innerHalfW, innerHalfW, s1), bandHalfH * 0.75],
          },
          dir: 0.22,
          spread: 1.35,
          speed: calm ? [0.45, 1.0] : [1.3, 2.8],
          drag: 1.4,
          gravity: calm ? 3.5 : 7.8,
          size: pix ? [0.05, 0.08] : [0.055, 0.095],
          aspect: pix ? [1, 1.15] : [1.2, 2.0],
          sizeOver: keys([0, 0.55], [0.18, 1], [0.76, 0.8], [1, 0]),
          rot: 'velocity',
          color: ['primary', 'accent', 'secondary'],
          alphaOver: pix ? undefined : fall(0.68),
          glow: soft ? 0.38 : 0,
        });
      }
    }
  }

  // 5. Soft chalky drying wisps lifting gently off the freshly primed coat as it dulls to matte white.
  const mistTotal = calm ? Math.round(chalkMist * 0.5) : Math.round(chalkMist);
  if (mistTotal >= 1) {
    const mistLifeMax = calm ? 0.42 : 0.54;
    const puffScale = (0.75 + 0.30 * gessoThickness) / Math.sqrt(fx.look.chunk);
    for (let i = 0; i < PIECES; i += 1) {
      const count = share(mistTotal, i);
      if (count > 0) {
        const s0 = i / PIECES;
        const s1 = (i + 1) / PIECES;
        const at = timeAtFrac(s0) + 0.10;
        const emit = Math.max(0.03, timeAtFrac(s1) - timeAtFrac(s0));
        const maxLife = Math.max(0.18, Math.min(mistLifeMax, bodyDur - at - emit - 0.06));
        fx.sprites({
          name: 'chalkMist',
          sprite: 'puff',
          count: count * n,
          at,
          emit,
          life: [maxLife * 0.6, maxLife],
          from: {
            shape: 'box',
            w: Math.max(0.25, (innerHalfW * 2) / PIECES),
            h: bandHalfH * 1.4,
            at: [lerp(-innerHalfW, innerHalfW, (s0 + s1) * 0.5), 0],
          },
          dir: Math.PI * 0.5,
          spread: 1.25,
          speed: calm ? [0.18, 0.45] : [0.32, 0.72],
          drag: 2.0,
          gravity: calm ? -0.6 : -1.2,
          size: pix ? [0.13 * puffScale, 0.21 * puffScale] : [0.17 * puffScale, 0.28 * puffScale],
          sizeOver: pix ? keys([0, 0.4], [0.26, 1], [0.76, 0.72], [1, 0]) : keys([0, 0.35], [0.30, 1.2], [1, 0]),
          rot: [0, 6.28],
          spin: [-1.1, 1.1],
          color: ['primary', 'secondary'],
          alpha: flat ? 0.88 : 0.55,
          alphaOver: pix ? undefined : fade(0.18, 0.48),
          glow: soft ? 0.22 : 0,
        });
      }
    }
  }

  // 6. Warm studio lamplight glints catching across the chalky primed flat once the stroke finishes.
  const glintCount = Math.max(4, Math.min(16, Math.round(6 + 5 * lampWarmth)));
  const glintAt = Math.min(0.76, strokeDur * 0.75);
  const glintLife = Math.max(0.18, Math.min(0.36, bodyDur - glintAt - 0.10));
  const gs = (0.76 + 0.32 * lampWarmth) * (soft ? 1.28 : 1);
  fx.sprites({
    name: 'lampGlints',
    sprite: 'flare',
    count: glintCount * n,
    at: glintAt,
    emit: 0.16,
    life: [glintLife * 0.58, glintLife],
    from: { shape: 'box', w: innerHalfW * 1.75, h: bandHalfH * 1.5, at: [0, 0] },
    speed: [0.06, 0.22],
    drag: 2.8,
    gravity: -0.6,
    size: [0.06 * gs, 0.102 * gs],
    sizeOver: keys([0, 0.22], [0.28, 1], [0.72, 0.76], [1, 0]),
    color: own('lampGlints') ? ['primary', 'secondary'] : [hot('lampGlints'), 'accent'],
    alphaOver: pix ? undefined : bump(0.35),
    glow: soft ? 0.85 : 0.2,
  });

  if (!calm) {
    fx.feel({ at: strokeDur * 0.85, shake: 0.06 });
  }
  fx.sound('sweep', { at: 0.02, pitch: 0.78 + 0.24 * strokeSpeed, volume: 0.72 });
  fx.sound('sparkle', { at: Math.min(0.95, strokeDur * 0.88), pitch: 1.08, volume: 0.55 });
}

export default defineEffect({
  id: 'trail.scene-painter-flats',
  title: 'Scene painter flats',
  category: 'trail',
  kind: 'creep',
  objects: ['linenFlat', 'sizingBrush'],
  use: 'Play across a scenery panel, canvas or craft bench when a wide priming brush drags milky hide size across stretched linen and leaves a glossy trail that dries to lamplit chalky matte.',
  find: {
    en: [
      'scene painter', 'gesso brush', 'priming flat', 'linen panel', 'brush sweep',
      'wet trail', 'theatre flat', 'chalky gesso', 'hide size', 'paint stroke',
    ],
    zh: ['布景画笔', '石膏底漆', '画布刷涂', '宽笔刷尾迹', '剧院景片', '亚麻画板'],
  },
  events: ['ui.confirm', 'spawn', 'attack.slash'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  // At panelLength 4.6 + extended brush handle & flicked drops, everything stays cleanly inside 3.9 units.
  extentMax: 3.9,
  elemental: true,
  params: {
    sweepWidth: {
      default: 1,
      min: 0.45,
      max: 1.65,
      about: 'Vertical width of the priming brush head and milky gesso band dragged across the linen flat.',
    },
    gessoThickness: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Richness of the bristle-streaked hide-size coat, wet gloss trail and chalky drying finish.',
    },
    strokeSpeed: {
      default: 1,
      min: 0.55,
      max: 1.8,
      about: 'How quickly the wide brush sweeps across the stretched linen panel from left to right.',
    },
    panelLength: {
      default: 3.6,
      min: 2.4,
      max: 4.6,
      about: 'Horizontal length of the stretched wooden scenery flat, in units.',
    },
    panelHeight: {
      default: 1.85,
      min: 1.25,
      max: 2.45,
      about: 'Vertical height of the stretched linen panel frame, in units.',
    },
    lampWarmth: {
      default: 1,
      min: 0.3,
      max: 1.85,
      about: 'Brightness of the studio lamplight catching the freshly primed matte surface.',
    },
    drops: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Wet hide-size droplets flicked off the wide brush bristles and falling with gravity; 0 for none.',
    },
    chalkMist: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Soft chalky drying wisps lifting gently off the primed coat; 0 for none.',
    },
  },
  variants: {
    milkyGesso: {
      about: 'Classic theatre-loft gesso prime: creamy white hide size over raw timber with warm studio lamplight.',
      colors: ['#f2eee6', '#7d5b3e', '#ffe49e', '#ffffff'],
      params: { sweepWidth: 1.2, gessoThickness: 1.35, lampWarmth: 1.3 },
    },
    ochreUndercoat: {
      about: 'Bold scenic ochre-and-amber base wash dragged with a broad heavy brush and dense flying droplets.',
      colors: ['#f0a843', '#6b3a1e', '#fff0a6', '#fffbe6'],
      params: { sweepWidth: 1.45, gessoThickness: 1.6, drops: 36 },
    },
    indigoBackcloth: {
      about: 'Deep night-sky cerulean sizing washed swiftly across a wide scenery flat with sparkling glints.',
      colors: ['#63b8ff', '#283d6e', '#d6f5ff', '#f5ffff'],
      params: { strokeSpeed: 1.55, panelLength: 4.3, lampWarmth: 1.5 },
    },
    chalkWhiteDab: {
      about: 'A thick dab of wet paint loses its sheen and dries chalky white on linen.',
      colors: ['#fffef9', '#24201d', '#f3f0e9', '#ffffff'],
      scale: 0.8,
      params: {
        panelLength: 2.4, panelHeight: 2.45, sweepWidth: 1.08, gessoThickness: 1.62,
        strokeSpeed: 1.8, lampWarmth: 0.3, drops: 0, chalkMist: 18,
      },
      parts: { sizingBrush: { off: true }, lampGlints: { off: true } },
    },
    dryBrushSketch: {
      about: 'Slim, brisk dry-brush priming pass on a compact panel with lean coat thickness and no droplets or mist.',
      colors: ['#d6c7ff', '#4b3b6b', '#ffe07d'],
      params: { sweepWidth: 0.55, gessoThickness: 0.45, panelLength: 2.6, drops: 0, chalkMist: 0 },
      parts: { gessoDrops: { off: true }, chalkMist: { off: true } },
    },
  },
  source: 'scene-painter-flats/gesso-sizing-brush-sweep',
  build(fx) {
    buildPainterFlat(fx, false);
  },
  reduced(fx) {
    buildPainterFlat(fx, true);
  },
});
