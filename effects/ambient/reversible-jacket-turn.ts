import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { reversibleFold } from '../../shapes/ambient-reversible-jacket-turn.ts';

type Params =
  | 'spinArc'
  | 'liningRevealSpeed'
  | 'foldDepth'
  | 'cloakSize'
  | 'hemWidth'
  | 'pivotRadius'
  | 'lint'
  | 'glints';

const DURATION = 1.0;
const ROOM = 1.18;

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const spinArc = (calm ? 0.45 : 1) * fx.p.spinArc;
  const revSpeed = fx.p.liningRevealSpeed;
  const foldDepth = fx.p.foldDepth;
  const cloakR = fx.p.cloakSize;
  const hemWScale = fx.p.hemWidth;
  const pivotR = fx.p.pivotRadius;
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const onLight = fx.look.backdrop === 'light';

  // ---- 1. Ground Foot-Pivot Swirl Ring as the wearer turns on one heel ----
  if (flat) {
    fx.shape(solidRing, {
      name: 'seamRing',
      at: 0.06,
      dur: 0.58,
      space: 'ground',
      pos: [0, -0.58 * (cloakR / 1.25)],
      size: pivotR * 1.04,
      color: 'accent',
      color2: 'secondary',
      glow: 0,
      p: {
        radius: ramp(0.22, 0.9, ease.outCubic),
        width: (u) => {
          if (u > 0.78) return 0;
          const w = (0.14 * Math.max(0.85, Math.sqrt(chunk))) * (1 - 0.62 * ease.out(u / 0.78));
          return w < 0.044 ? 0 : w;
        },
      },
    });
  } else {
    fx.shape(ring, {
      name: 'seamRing',
      at: 0.06,
      dur: 0.64,
      space: 'ground',
      pos: [0, -0.58 * (cloakR / 1.25)],
      size: pivotR * ROOM,
      color: 'accent',
      color2: 'secondary',
      glow: 0.75,
      alpha: keys([0, 0], [0.14, 0.78], [0.64, 0.5], [0.95, 0]),
      p: {
        radius: ramp(0.2 / ROOM, 0.9 / ROOM, ease.outCubic),
        width: ramp(0.14 / ROOM, 0.025 / ROOM, ease.out),
        bloom: 0.72,
      },
    });
  }

  // ---- 2. The Draped Hood-and-Shoulder Jacket Folding Inside-Out Like a Page ----
  // Outer woven cloth (secondary) rolls away as the curved crease sweeps left-to-right, settling the bright dyed lining (primary).
  const turnDur = Math.min(0.72, Math.max(0.32, 0.56 / revSpeed));
  const cloakDur = 0.92;
  fx.shape(reversibleFold, {
    name: 'cloth',
    at: 0,
    dur: cloakDur,
    pos: [0, 0.06],
    size: cloakR,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.28 : 0,
    alpha: flat ? (u) => (u > 0.86 ? 0 : 1) : keys([0, 0], [0.1, 0.98], [0.74, 0.92], [0.96, 0]),
    p: {
      turn: (u) => {
        const t = Math.min(1, Math.max(0, (u - 0.08) / (turnDur / cloakDur)));
        return -1.15 + 2.3 * ease.inOut(t);
      },
      fold: foldDepth,
      scale: (u) => {
        if (u < 0.14) return 0.35 + 0.65 * ease.outBack(u / 0.14);
        if (u > 0.72) {
          const s = 1 - ease.in((u - 0.72) / 0.18);
          return flat && s < 0.28 ? 0 : Math.max(0, s);
        }
        return 1;
      },
      solid: flat ? 1 : 0,
      phase,
    },
  });

  // ---- 3. Twin Sweeping Cloth-Hem Turn Ribbons whipping around the hood and shoulders ----
  const hemW = (pix ? 0.16 : 0.13) * hemWScale * Math.max(0.85, Math.sqrt(chunk));
  const addHem = (
    at: number,
    dur: number,
    rX: number,
    rY: number,
    yBase: number,
    aStart: number,
    aSweep: number,
    colors: readonly Role[],
  ): void => {
    const path = (s: number): Vec2 => {
      const ang = aStart + aSweep * s;
      return [Math.cos(ang) * rX, yBase + Math.sin(ang) * rY];
    };
    fx.ribbon({
      name: 'hemArcs',
      at,
      dur,
      path,
      head: ramp(0.05, 1, ease.outCubic),
      tail: (u) => (u < 0.24 ? 0 : ease.inCubic((u - 0.24) / 0.7)),
      width: flat
        ? (u) => (u > 0.84 ? 0 : hemW * (1 - 0.72 * ease.in(u / 0.84)))
        : keys([0, hemW * 1.15], [0.35, hemW], [0.92, 0]),
      taper: (s) => Math.sin(Math.PI * s) ** 0.55,
      color: colors,
      alpha: flat ? (u) => (u > 0.84 ? 0 : 1) : keys([0, 0.94], [0.55, 0.76], [0.92, 0]),
      glow: soft ? 0.62 : 0,
      segments: 20,
    });
  };
  // Upper hood-edge sweep arching over the crown.
  const sweepRad = (0.75 + 0.55 * spinArc) * Math.PI * 0.65;
  addHem(0.04, 0.58, cloakR * (0.76 + 0.18 * spinArc), cloakR * 0.56, 0.24, Math.PI * 0.85, -sweepRad, [
    'secondary',
    'accent',
    'primary',
  ]);
  // Lower coat-hem flourish swinging across the front shoulders.
  if (!calm) {
    addHem(0.1, 0.62, cloakR * (0.86 + 0.22 * spinArc), cloakR * 0.42, -0.24, -Math.PI * 0.82, sweepRad * 1.05, [
      'primary',
      'accent',
      'secondary',
    ]);
  }

  // ---- 4. Loose Cloth Lint & Weave Dust shaken free from the turning hood ----
  // Real downward gravity (2.1) with gentle flutter wobble so Styling.gravity & wind carry them naturally.
  const lintCount = Math.round(fx.p.lint * k);
  const lintPaint: readonly Role[] = onLight
    ? ['accent', 'primary', 'secondary']
    : ['core', 'accent', 'primary', 'secondary'];
  const lintSizeOver = pix
    ? keys([0, 0.4], [0.16, 1], [0.72, 0.8], [0.88, 0])
    : flat
      ? keys([0, 0.35], [0.16, 1], [0.72, 0.6], [0.86, 0])
      : bump(0.22);

  if (lintCount > 0) {
    fx.sprites({
      name: 'lint',
      at: 0.06,
      sprite: 'mote',
      count: lintCount,
      emit: 0.24,
      life: [0.42, 0.68],
      from: { shape: 'disc', r: cloakR * 0.58, at: [0, 0.08] },
      speed: [0.65 * spinArc, 1.55 * spinArc],
      gravity: 2.1,
      drag: 1.9,
      wobble: { amp: calm ? 0.01 : 0.11, freq: 1.8 },
      size: [0.055, 0.095],
      sizeOver: lintSizeOver,
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.38),
      color: lintPaint,
      glow: 0.85,
    });
  }

  // ---- 5. Seam-Crease & Brass Toggle Glints sparkling along the turning fold ----
  const glintCount = Math.round(fx.p.glints * k);
  const glintPaint: readonly Role[] = onLight ? ['accent', 'primary'] : ['core', 'accent'];
  if (glintCount > 0) {
    fx.sprites({
      name: 'glints',
      at: 0.14,
      sprite: 'flare',
      count: glintCount,
      emit: Math.min(0.42, turnDur * 0.7),
      life: [0.24, 0.42],
      from: { shape: 'line', from: [-cloakR * 0.48, -0.35], to: [cloakR * 0.48, 0.45] },
      speed: [0.15, 0.55],
      gravity: 0.6,
      drag: 2.2,
      rot: pix ? 0 : [-0.3, 0.3],
      size: [0.14, 0.24],
      sizeOver: flat
        ? keys([0, 0.35], [0.25, 1], [0.7, 0.55], [0.85, 0])
        : bump(0.3),
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.35),
      color: glintPaint,
      glow: 0.95,
    });
  }

  // ---- 6. Warm Lining-Reveal Glow Light ----
  fx.light({
    name: 'light',
    at: 0.08,
    dur: 0.75,
    pos: [0, 0.06],
    color: 'primary',
    intensity: keys([0, 0], [0.25, 1.15], [0.65, 0.6], [0.95, 0]),
    radius: cloakR * 2.4,
  });

  // Subtle tactile cloth-snap focus pull and fabric-whip audio.
  fx.feel({ at: 0.18, zoom: 0.022 });
  fx.sound('whoosh', { at: 0.02, volume: 0.68, pitch: 0.92 });
  fx.sound('sweep', { at: 0.22, volume: 0.46, pitch: 1.14 });
}

export default defineEffect({
  id: 'ambient.reversible-jacket-turn',
  title: 'Reversible Jacket Turn',
  category: 'ambient',
  kind: 'peel',
  objects: ['cloth'],
  source: 'reversible-jacket-turn/hemp-hood-half-turn',
  use: 'A draped hood-and-shoulder garment turns inside out in one sweeping motion, rolling its outer cloth away along a curved fold crease to reveal a fresh dyed lining; play on a character during a quick disguise or stance flip.',
  find: {
    en: [
      'reversible jacket', 'cloak turn', 'disguise flip', 'hood turn', 'cloth fold',
      'lining reveal', 'cape swirl', 'outfit change', 'garment flip', 'fabric turn',
    ],
    zh: ['双面外套翻转', '斗篷翻面', '换装伪装', '兜帽翻转', '布料折叠', '内衬显露', '披风旋转'],
  },
  events: ['dash', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.2,
  extentMax: 3.7,
  elemental: true,
  params: {
    spinArc: {
      default: 1, min: 0.4, max: 1.8,
      about: 'Angular sweep and outward reach of the whipping cloth-hem ribbons during the turn.',
    },
    liningRevealSpeed: {
      default: 1, min: 0.55, max: 1.75,
      about: 'How swiftly the curved page-turn crease rolls the outer cloth away to reveal the dyed lining.',
    },
    foldDepth: {
      default: 1, min: 0.4, max: 1.8,
      about: 'Curl width, shadow tuck and prominence of the moving fold crease across the fabric.',
    },
    cloakSize: {
      default: 1.25, min: 0.75, max: 1.9,
      about: 'Overall size of the draped hood-and-shoulder garment silhouette, in units.',
    },
    hemWidth: {
      default: 1, min: 0.5, max: 1.8,
      about: 'Thickness of the sweeping cloth-hem ribbons arcing around the turn.',
    },
    pivotRadius: {
      default: 1.25, min: 0.65, max: 2,
      about: 'Reach of the ground foot-pivot swirl ring beneath the cloak, in units.',
    },
    lint: {
      default: 18, min: 0, max: 44,
      about: 'Loose cloth lint and dust motes shaken out of the folding weave; 0 for none.',
    },
    glints: {
      default: 8, min: 0, max: 22,
      about: 'Small seam-crease and brass-toggle glints flashing as the lining settles; 0 for none.',
    },
  },
  variants: {
    hempCrimson: {
      about: 'A classic fantasy-town disguise: earthy hemp-brown outer cloak rolling back into a bold crimson lining with warm gold glints.',
      colors: ['#d93848', '#8c6946', '#ffd166'],
      params: { foldDepth: 1.25, lint: 24, glints: 12 },
    },
    verdigrisSilk: {
      about: 'A swift noble-cloak flip: slate-indigo exterior whipping briskly into luminous sea-green silk with broad ribbons.',
      colors: ['#3ad9b4', '#38466e', '#a8ffea'],
      params: { spinArc: 1.55, liningRevealSpeed: 1.45, hemWidth: 1.45, lint: 10 },
    },
    quietHood: {
      about: 'A hushed stealth cowl turn: compact cloak, deep shadowed fold, gentle pace and no ground pivot ring.',
      colors: ['#7c5cff', '#2b2845', '#d0bfff'],
      speed: 0.78,
      params: { cloakSize: 0.9, foldDepth: 1.55, spinArc: 0.65, lint: 6 },
      parts: { seamRing: { off: true } },
    },
    grandCape: {
      about: 'A dramatic stage-cloak flourish: oversized mantle, wide whipping hems, bright golden-ochre lining and lively glints.',
      colors: ['#f0a830', '#3d4f73', '#fff08a'],
      params: { cloakSize: 1.65, spinArc: 1.6, pivotRadius: 1.75, glints: 18 },
    },
    knitColorShift: {
      about: 'A soft knitted garment shifting color from sage-teal yarn to warm berry-rose with gentle wool lint and no ground ring or whipping ribbons.',
      colors: ['#d95f76', '#4fa39a', '#f2dfc4'],
      glow: 0.35,
      speed: 0.85,
      params: { liningRevealSpeed: 0.6, foldDepth: 0.5, cloakSize: 1.45, lint: 22, glints: 0 },
      parts: { seamRing: { off: true }, hemArcs: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
