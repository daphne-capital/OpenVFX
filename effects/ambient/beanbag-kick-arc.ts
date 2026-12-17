import { bump, clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { beanbagCanvasPanels, beanbagCutOutline, beanbagTailorShears } from '../../shapes/ambient-beanbag-kick-arc.ts';

type Params =
  | 'panelCount'
  | 'seamAllowance'
  | 'patternRadius'
  | 'panelCurve'
  | 'dashDensity'
  | 'scissorScale'
  | 'threadSnips'
  | 'chalkDust';

const UP = Math.PI / 2;
const DURATION = 1.45;
// Outer radius of the radial panel rosette inside the -1..1 shape quad.
const ROSETTE_R = 0.78;

/** Exact point and tangent along panel idx's curved vesica edge at perimeter fraction t in 0..1 (in quad uv units). */
function panelEdgePoint(panels: number, curve: number, u: number): { x: number; y: number; ang: number } {
  const n = Math.max(3, Math.round(panels));
  const cellA = TAU / n;
  const scaled = clamp01(u) * n;
  const idx = Math.min(n - 1, Math.floor(scaled));
  const t = scaled - idx;
  const ca = (idx + 0.5) * cellA;
  const midR = 0.49;
  const halfL = 0.28;
  const sectorRoom = midR * Math.sin(cellA * 0.5);
  const halfW = Math.min(0.21, sectorRoom * (0.48 + 0.40 * clamp01(curve)));
  // Smooth closed curve tracing the curved perimeter of panel `idx`.
  const phi = t * TAU;
  const lx = midR + halfL * Math.cos(phi);
  const ly = halfW * Math.sin(phi);
  const dlx = -halfL * Math.sin(phi);
  const dly = halfW * Math.cos(phi);
  const cosC = Math.cos(ca);
  const sinC = Math.sin(ca);
  return {
    x: cosC * lx - sinC * ly,
    y: sinC * lx + cosC * ly,
    ang: Math.atan2(sinC * dlx + cosC * dly, cosC * dlx - sinC * dly),
  };
}

/** Shared builder for both normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const panels = Math.round(fx.p.panelCount);
  const seam = fx.p.seamAllowance;
  const R = fx.p.patternRadius;
  const curve = fx.p.panelCurve;
  const dashes = Math.round(fx.p.dashDensity);
  const sScale = fx.p.scissorScale;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const quad = R / ROSETTE_R;

  // Timeline: 0..0.09 s panels settle flat; 0.04..0.84 s scissors cut all panels; 0.72..1.35 s panels lift sequentially & outline fades.
  const activeDur = 1.36;
  const cutProg = keys([0, 0], [0.04, 0], [0.60, 1], [1, 1]);
  const liftProg = keys([0, 0], [0.52, 0], [0.97, 1], [1, 1]);
  const openEnv = keys([0, 0.58], [0.08, 1], [1, 1]);

  // ---- 1. Stiff woven canvas panels laid flat on the table, lifting away sequentially after cutting.
  fx.shape(beanbagCanvasPanels, {
    name: 'panels', dur: activeDur, space: 'ground', size: quad,
    color: 'secondary', color2: 'primary', color3: 'accent',
    glow: soft ? 0.16 : 0,
    alpha: flat ? 1 : keys([0, 0.3], [0.08, 1], [0.92, 1], [1, 0]),
    p: { panels, seam, curve, cutProg, liftProg, open: openEnv },
  });

  // ---- 2. Glowing dotted cut outline & inner seam-allowance stitch guide lingering briefly and fading as panels lift.
  const outlineFade = keys([0, 0.5], [0.08, 1], [0.84, 0.90], [0.99, 0]);
  fx.shape(beanbagCutOutline, {
    name: 'cutOutline', dur: activeDur, space: 'ground', size: quad,
    color: 'accent', color2: 'core', color3: 'primary',
    glow: soft ? 0.88 : 0.2,
    alpha: flat ? 1 : keys([0, 0.6], [0.1, 1], [0.86, 0.85], [1, 0]),
    p: { panels, seam, curve, cutProg, liftProg, dashes, outlineFade },
  });

  // ---- 3. Bold tailor's scissors running smoothly around each curved panel edge (0.04 .. 0.86 s).
  const scissorDur = 0.82;
  const scissorQuad = 0.58 * sScale * (0.72 + 0.28 * (R / 1.55));
  const scissorSize = (u: number): number => {
    if (u < 0.08) return scissorQuad * (0.35 + 0.65 * ease.outCubic(u / 0.08));
    if (u < 0.90) return scissorQuad;
    const s = 1 - ease.inCubic((u - 0.90) / 0.10);
    return flat && s < 0.28 ? 0 : scissorQuad * s;
  };
  fx.shape(beanbagTailorShears, {
    name: 'scissors', at: 0.04, dur: scissorDur, space: 'ground',
    pos: (u) => {
      const pt = panelEdgePoint(panels, curve, clamp01(u / 0.94));
      return [pt.x * quad, pt.y * quad];
    },
    rot: (u) => panelEdgePoint(panels, curve, clamp01(u / 0.94)).ang,
    size: scissorSize,
    color: 'primary', color2: 'core', color3: 'accent',
    glow: soft ? 0.55 : 0.12,
    alpha: flat ? 1 : keys([0, 0.3], [0.08, 1], [0.88, 1], [1, 0]),
    p: {
      snip: (u) => (calm ? 0.35 : 0.5 + 0.5 * Math.sin(u * panels * TAU * 2.0)),
      tipGlow: keys([0, 0.4], [0.1, 1], [0.88, 1], [1, 0]),
    },
  });

  // ---- 4. Loose snipped canvas threads & corner trimmings flicked off and falling under real downward gravity.
  if (fx.p.threadSnips >= 1) {
    const snipSize = (soft ? 0.07 : 0.058) * (0.75 + 0.25 * (R / 1.55));
    fx.sprites({
      name: 'threadSnips', at: 0.08, sprite: 'spark', count: Math.round(fx.p.threadSnips * k), emit: 0.70,
      life: [0.30, 0.46], from: { shape: 'ring', r: R * 0.68 },
      dir: UP, spread: 2.4, speed: [calm ? 0.45 : 0.95, calm ? 0.95 : 1.85],
      gravity: calm ? 1.8 : 3.6, drag: 1.5,
      size: [snipSize * 0.75, snipSize * 1.2], aspect: pix ? [1.3, 1.8] : [2.0, 3.2],
      sizeOver: flat ? keys([0, 0.5], [0.18, 1], [0.76, 0.7], [0.86, 0]) : keys([0, 0.4], [0.2, 1], [0.8, 0.65], [1, 0]),
      alphaOver: flat ? undefined : fade(0.06, 0.3),
      color: ['core', 'primary', 'secondary'], glow: soft ? 0.75 : 0.15,
    });
  }

  // ---- 5. Fine tailor's chalk dust lifting buoyantly off the dotted cut outlines (finishes with the last lifting panel).
  if (fx.p.chalkDust >= 1) {
    const dustSize = (soft ? 0.105 : pix ? 0.075 : 0.09) * (0.75 + 0.25 * (R / 1.55));
    fx.sprites({
      name: 'chalkDust', at: 0.10, sprite: 'mote', count: Math.round(fx.p.chalkDust * k), emit: 0.68,
      life: [0.28, 0.42], from: { shape: 'disc', r: R * 0.82 },
      dir: UP, spread: 1.1, speed: [calm ? 0.35 : 0.7, calm ? 0.75 : 1.35],
      gravity: calm ? -0.6 : -1.5, drag: 1.4,
      size: [dustSize * 0.7, dustSize * 1.25],
      sizeOver: flat ? keys([0, 0.4], [0.22, 1], [0.74, 0.65], [0.84, 0]) : bump(0.3),
      alphaOver: flat ? undefined : fade(0.1, 0.35),
      color: ['core', 'accent', 'accent'], glow: soft ? 0.9 : 0.2,
    });
  }

  fx.light({
    name: 'cutOutline', dur: activeDur, pos: [0, 0.2], color: 'accent',
    intensity: keys([0, 0.2], [0.25, 0.95], [0.74, 0.75], [1, 0]),
    radius: 2.2 * R + 0.8,
  });

  fx.sound('slash', { at: 0.06, volume: 0.42, pitch: 1.45 });
  fx.sound('slash', { at: 0.42, volume: 0.36, pitch: 1.58 });
  fx.sound('whoosh', { at: 0.82, volume: 0.38, pitch: 1.15 });
}

export default defineEffect({
  id: 'ambient.beanbag-kick-arc',
  title: 'Beanbag canvas panel cut',
  category: 'ambient',
  kind: 'trace',
  objects: ['panels', 'scissors'],
  source: 'beanbag-kick-arc/beanbag-canvas-panel-cut',
  use: 'Curved stiff canvas beanbag panels lie flat on a table while tailor scissors run around each edge, leaving a glowing dotted cut line that fades as each cut panel lifts away. Place flat on a craft table or workbench.',
  find: {
    en: ['beanbag', 'canvas panels', 'panel cut', 'scissors', 'tailor chalk', 'dotted outline', 'seam allowance', 'sewing pattern', 'cloth cut'],
    zh: ['沙包裁片', '帆布剪裁', '剪刀裁切', '虚线轮廓', '缝份边距', '手工纸样'],
  },
  events: ['ui.select', 'item.drop', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [0, 0.05],
  // At patternRadius 2.3 (quad 2.95) and scissorScale 1.5 (quad 1.0), shears reach ~3.6 units at outer tips.
  extentMax: 3.7,
  elemental: true,
  params: {
    panelCount: { default: 6, min: 4, max: 8, about: 'Number of curved canvas beanbag panels arranged on the table; rounded to a whole number.' },
    seamAllowance: { default: 0.11, min: 0.04, max: 0.20, about: 'Width of the seam-allowance margin inset inside each curved cut edge.' },
    patternRadius: { default: 1.55, min: 0.9, max: 2.3, about: 'Outer radius of the radial layout of canvas panels in units.' },
    panelCurve: { default: 0.55, min: 0.30, max: 0.82, about: 'Fullness of each curved canvas panel: 0.30 gives narrow leaves, 0.82 broad plump petals.' },
    dashDensity: { default: 12, min: 6, max: 18, about: 'Number of glowing dotted cut dashes spaced around each panel edge; rounded to a whole number.' },
    scissorScale: { default: 1.0, min: 0.6, max: 1.5, about: 'Size of the tailor scissors running around each curved panel edge.' },
    threadSnips: { default: 16, min: 0, max: 32, about: 'Loose canvas thread snips flicked off as the scissors cut; 0 for none.' },
    chalkDust: { default: 12, min: 0, max: 28, about: 'Fine tailor chalk motes lifting from the glowing dotted cut lines; 0 for none.' },
  },
  variants: {
    luminousStitches: {
      about: 'Glowing gold stitches trace the edges of four midnight blue canvas panels before the fabric lifts away.',
      colors: ['#4f82ca', '#18315d', '#ffb533'],
      parts: { scissors: { off: true } },
      params: { panelCount: 4, panelCurve: 0.8, patternRadius: 2.2, dashDensity: 11, seamAllowance: 0.04, threadSnips: 0, chalkDust: 0 },
      glow: 2,
      speed: 0.75,
      volume: 0,
    },
    sailcloth: {
      about: 'Heavy cream-and-ochre sailcloth cut into six wide panels with a broad seam allowance and generous chalk dust.',
      colors: ['#f0c97a', '#6e5236', '#fff2b8'],
      params: { panelCount: 6, panelCurve: 0.74, seamAllowance: 0.16, chalkDust: 20 },
    },
    indigoDenim: {
      about: 'Deep indigo denim cut into eight narrow leaf panels with crisp cyan tailor chalk and brisk thread snips.',
      colors: ['#5cb8ff', '#1e3266', '#9cf2ff'],
      params: { panelCount: 8, panelCurve: 0.42, dashDensity: 16, threadSnips: 26 },
    },
    patchworkFour: {
      about: 'Four broad crimson-and-gold felt panels snipped with oversized shears and bold dotted cut lines.',
      colors: ['#ff5a4d', '#6e2438', '#ffe159'],
      params: { panelCount: 4, panelCurve: 0.78, scissorScale: 1.35, dashDensity: 10 },
    },
    chalkOnly: {
      about: 'A clean tailor pattern trace with glowing dotted lines and lifted panels, leaving out loose snips and chalk dust.',
      params: { threadSnips: 0, chalkDust: 0, seamAllowance: 0.14 },
      volume: 0.65,
    },
    quickTrim: {
      about: 'A compact, brisk cut for a small four-panel pocket pouch with narrow seam margins and light snips.',
      speed: 1.35,
      params: { patternRadius: 1.05, panelCount: 4, seamAllowance: 0.06, threadSnips: 8, chalkDust: 6 },
      volume: 0.75,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
