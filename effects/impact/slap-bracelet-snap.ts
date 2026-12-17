import { bump, clamp01, defineEffect, ease, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { slapBandCoil, slapSnapCollar } from '../../shapes/impact-slap-bracelet-snap.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'coilRadius' | 'coilTurns' | 'bandGlint' | 'windSpeed' | 'bandWidth' | 'snapReach' | 'sparks' | 'glints';

/** Total one-shot slap-bracelet snap & tightening coil duration in seconds. */
const DUR = 0.95;
/** Outer coil radius inside its quad half-size, leaving generous margin for glow and uncurled edge. */
const COIL_UV = 0.72;

/** Both standard and reduced-motion versions share one builder; `calm` holds the coil steady with gentle glint. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.coilRadius;
  const k = Math.sqrt(fx.intensity);
  const turns = fx.p.coilTurns;
  const glint = fx.p.bandGlint;
  const windSpd = fx.p.windSpeed;
  const bandW = fx.p.bandWidth;
  const reach = fx.p.snapReach;
  const scale = R / 1.15;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();

  // Paced winding progress curve so each new turn visibly slides in over the last before tightening snug.
  const windAt = (u: number): number => ease.outCubic(clamp01(u * (0.72 + 0.42 * windSpd)));

  // ---- 1. Hollow inner wrist-cuff lining & slap-contact rim flash (`snapCollar`).
  const coilQuad = R / COIL_UV;
  const bodyDur = DUR * 0.82;
  fx.shape(slapSnapCollar, {
    name: 'snapCollar', dur: bodyDur,
    size: (u) => {
      const enter = u < 0.14 ? 0.5 + 0.5 * ease.outBack(u / 0.14) : 1;
      const leave = u > 0.75 ? 1 - ease.in(Math.min(1, (u - 0.75) / 0.21)) : 1;
      const s = enter * leave;
      return coilQuad * (s < (flat ? 0.28 : 0.08) ? 0 : s);
    },
    color: 'secondary', color2: 'core', color3: 'accent', glow: 0.35,
    p: {
      radius: COIL_UV * 0.76,
      hole: COIL_UV * 0.36,
      flash: keys([0, 1], [0.22, 0.9], [0.6, 0.2], [1, 0]),
      angle: phase + 0.15,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Whipping outer steel strap snapping tangentially from a straight slap strip into the curling coil (`snapStrap`).
  const strapDur = DUR * 0.72;
  const strapW = (flat ? 0.2 : 0.24) * bandW * scale;
  const baseAng = phase * TAU;
  const anchorX = Math.cos(baseAng) * R * 0.88;
  const anchorY = Math.sin(baseAng) * R * 0.88;
  const tanX = -Math.sin(baseAng);
  const tanY = Math.cos(baseAng);
  fx.ribbon({
    name: 'snapStrap', dur: strapDur,
    path: (s, u): Vec2 => {
      const curl = calm ? 0.85 : ease.outCubic(clamp01(u * (0.85 + 0.45 * windSpd)));
      // Straight slap-bracelet strip extending tangentially off the wrist contact point before whipping around.
      const straightLen = R * (0.95 + 0.55 * reach);
      const straightX = anchorX + tanX * straightLen * s;
      const straightY = anchorY + tanY * straightLen * s;

      // Curled spiral endpoint wrapping cleanly around the outer coil perimeter.
      const arcAng = baseAng + s * TAU * Math.min(1.45, 0.7 + 0.28 * turns);
      const arcR = R * lerp(0.88, 1.12 - 0.22 * curl, s);
      const curlX = Math.cos(arcAng) * arcR;
      const curlY = Math.sin(arcAng) * arcR;

      const mixT = ease.outCubic(clamp01(curl * (1.18 - 0.38 * s)));
      return [lerp(straightX, curlX, mixT), lerp(straightY, curlY, mixT)];
    },
    head: 1,
    tail: (u) => (u > 0.42 ? ease.in(Math.min(1, (u - 0.42) / 0.52)) : 0),
    width: keys([0, strapW * 1.15], [0.35, strapW], [0.72, strapW * 0.65], [0.95, 0]),
    taper: (s) => 0.6 + 0.4 * Math.sin(s * Math.PI),
    color: soft ? ['secondary', 'primary', 'core'] : 'secondary',
    alpha: keys([0, 0.95], [0.65, soft ? 0.92 : 1], [0.96, 0]),
    glow: 0.75,
    segments: 24,
  });

  // ---- 3. Overlapping hollow metallic slap-bracelet coil curling turn over turn & tightening snug (`metalCoil`).
  fx.shape(slapBandCoil, {
    name: 'metalCoil', dur: bodyDur,
    size: (u) => {
      const enter = u < 0.1 ? 0.65 + 0.35 * ease.outCubic(u / 0.1) : 1;
      const snapPop = u > 0.52 && u < 0.68 ? 1 + 0.06 * bump(0.5)((u - 0.52) / 0.16) : 1;
      const leave = u > 0.75 ? 1 - ease.in(Math.min(1, (u - 0.75) / 0.21)) : 1;
      const s = enter * snapPop * leave;
      return coilQuad * (s < (flat ? 0.28 : 0.08) ? 0 : s);
    },
    color: 'primary', color2: 'core', color3: 'accent', glow: 0.52,
    p: {
      radius: COIL_UV,
      wrap: (u) => (calm ? 0.45 + 0.55 * ease.outCubic(clamp01(u * 1.6)) : 0.16 + 0.84 * windAt(u)),
      tighten: (u) => ease.inOut(clamp01(u * (0.65 + 0.45 * windSpd))),
      turns,
      bandW,
      glint,
      sheen: (u) => (calm ? 0.25 : u * (0.9 + 0.65 * windSpd)),
      phase,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Crisp snap-contact & coil-lock rings (`snapRing`).
  if (flat) {
    fx.shape(solidRing, {
      name: 'snapRing', at: 0.03, dur: 0.24, size: coilQuad * 1.12,
      color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.32, 0.84, ease.outCubic), width: ramp(0.12 * Math.sqrt(chunk), 0) },
    });
    fx.shape(solidRing, {
      name: 'snapRing', at: DUR * 0.5, dur: 0.2, size: coilQuad * 0.96,
      color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.76, 0.46, ease.outCubic), width: ramp(0.095 * Math.sqrt(chunk), 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'snapRing', at: 0.03, dur: 0.26, size: coilQuad * 1.12,
      color: 'primary', color2: 'core', glow: 0.95, alpha: fall(0.22, ease.out),
      p: { radius: ramp(0.32, 0.84, ease.outCubic), width: ramp(0.11, 0.02, ease.outCubic), bloom: 0.8 },
    });
    fx.shape(ring, {
      name: 'snapRing', at: DUR * 0.5, dur: 0.22, size: coilQuad * 0.96,
      color: 'accent', color2: 'core', glow: 0.9, alpha: keys([0, 0.78], [0.25, 0.88], [1, 0]),
      p: { radius: ramp(0.78, 0.46, ease.outCubic), width: ramp(0.08, 0.018, ease.outCubic), bloom: 0.72 },
    });
  }

  // ---- 5. Metallic snap sparks flung off on contact under real downward gravity (`snapSparks`).
  fx.sprites({
    name: 'snapSparks', at: 0.03, emit: 0.12, sprite: 'spark', count: fx.p.sparks * k,
    life: flat ? [0.16, 0.25] : [0.2, 0.3],
    from: { shape: 'ring', r: R * 0.85 },
    speed: [1.5 * scale, 3.1 * scale], drag: 4.5, gravity: 4.2,
    size: pix ? [0.06 * scale, 0.095 * scale] : [0.065 * scale, 0.105 * scale],
    aspect: pix ? [1, 1.4] : [2.2, 3.8],
    sizeOver: flat ? keys([0, 1], [0.7, 0.8], [1, 0]) : fall(0.35),
    ...(flat ? {} : { alphaOver: fall(0.48) }),
    color: ['core', 'primary', 'accent'], glow: 1,
  });

  // ---- 6. Specular star glints flashing along the sliding coil turns (`glintStars`).
  fx.sprites({
    name: 'glintStars', at: 0.1, emit: DUR * 0.46, sprite: 'flare', count: fx.p.glints * k,
    life: flat ? [0.15, 0.23] : [0.18, 0.27],
    from: { shape: 'ring', r: R * 0.86 },
    speed: [0.12 * scale, 0.35 * scale], drag: 2.6, gravity: -0.65 * scale,
    size: pix ? [0.085 * scale, 0.13 * scale] : [0.105 * scale, 0.18 * scale],
    sizeOver: bump(0.38), ...(pix ? {} : { alphaOver: bump(0.38) }),
    spin: calm || pix ? 0 : [-2.8, 2.8],
    color: ['core', 'accent'], glow: 1,
  });

  fx.light({
    name: 'light', dur: DUR * 0.82, color: 'primary',
    intensity: keys([0, 1.15], [0.2, 0.7], [0.58, 0.95], [1, 0]),
    radius: 2.5 * R + 0.7,
  });

  fx.sound('hit', { volume: 0.72 });
  fx.sound('sparkle', { at: DUR * 0.5, volume: 0.55 });
  if (!calm) {
    fx.feel({ shake: 0.08, zoom: 0.018 });
    fx.feel({ at: DUR * 0.5, shake: 0.04 });
  }
}

export default defineEffect({
  id: 'impact.slap-bracelet-snap',
  title: 'Slap bracelet snap',
  category: 'impact',
  kind: 'cord',
  objects: ['snapCollar', 'metalCoil'],
  use: 'A flexible spring-steel slap bracelet whips into a bright curling loop and tightens turn over turn with a sliding metallic glint until it lies snug.',
  find: {
    en: ['slap bracelet', 'snap band', 'wrist coil', 'metal coil', 'spring steel', 'cuff snap', 'curl loop', 'bracelet snap', 'coil wrap'],
    zh: ['啪啪圈', '弹力手环', '卷曲金属带', '手腕缠绕', '金属回弹', '回卷亮环'],
  },
  events: ['hit.light', 'hit.blocked'],
  timing: 'once',
  duration: DUR,
  extent: 2.2,
  // At max coilRadius 1.75 and snapReach 1.65, the tangential whipping strap, coil and sparks stay inside 3.6 units.
  extentMax: 3.6,
  elemental: true,
  params: {
    coilRadius: { default: 1.15, min: 0.6, max: 1.75, about: 'Final radius of the tightened slap bracelet coil in units.' },
    coilTurns: { default: 2.5, min: 1.2, max: 4.5, about: 'Number of overlapping metal loops that curl around the coil.' },
    bandGlint: { default: 1, min: 0.25, max: 2, about: 'Brightness and breadth of the metallic shine sliding across each turn.' },
    windSpeed: { default: 1, min: 0.5, max: 2, about: 'How rapidly the metal band snaps shut and tightens its turns.' },
    bandWidth: { default: 1, min: 0.5, max: 1.8, about: 'Thickness of the curling metal bracelet strip.' },
    snapReach: { default: 1, min: 0.4, max: 1.65, about: 'How far outward the uncurled strap extends before whipping into the coil.' },
    sparks: { default: 14, min: 0, max: 32, about: 'Metallic snap sparks flung off when the bracelet slaps shut; 0 for none.' },
    glints: { default: 8, min: 0, max: 22, about: 'Specular star glints flashing along the tightening coil turns; 0 for none.' },
  },
  variants: {
    chromeSteel: {
      about: 'Bare brushed spring-steel coil in gleaming silver-blue with blazing specular shine and crisp sparks.',
      colors: ['#8fd8ff', '#2b4770', '#e8f7ff'],
      params: { bandGlint: 1.85, coilTurns: 3.4, sparks: 24 },
    },
    neon90s: {
      about: 'Loud retro hot-magenta, deep purple and electric-yellow striped slap bracelet with wide strap and bold snap reach.',
      colors: ['#ff2e93', '#521499', '#ffe838'],
      params: { bandWidth: 1.55, snapReach: 1.45, glints: 18 },
    },
    copperRibbon: {
      about: 'Warm burnished copper coil winding slowly through four tight gleaming turns with soft metallic glints.',
      colors: ['#ff9248', '#6b2812', '#ffd98a'],
      params: { coilTurns: 4.2, windSpeed: 0.65, bandGlint: 1.5 },
    },
    quickSnap: {
      about: 'A brisk compact single-turn wrist snap with short reach and no extra star glints.',
      speed: 1.35,
      params: { coilRadius: 0.72, coilTurns: 1.4, snapReach: 0.5 },
      parts: { glintStars: { off: true } },
    },
    rollCinch: {
      about: 'Steel bands wind tight around the hollow end of a kraft paper roll.',
      colors: ['#8498a8', '#3a4855', '#dceaf2'],
      speed: 0.72, glow: 0.18, shake: 0,
      params: { coilRadius: 1.4, coilTurns: 2.9, bandWidth: 0.72, windSpeed: 1.12, bandGlint: 1.05, sparks: 0, glints: 0 },
      parts: {
        snapCollar: { colors: ['#bc884d', '#b97f45', '#f1ca89'], size: 1.04 },
        snapStrap: { off: true }, snapRing: { off: true }, light: { off: true },
      },
    },
    heavyCuff: {
      about: 'An oversized thick steel cuff slamming shut through nearly four wide turns with extra camera shake.',
      params: { coilRadius: 1.55, coilTurns: 3.8, bandWidth: 1.7, sparks: 28 },
      shake: 1.8,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
