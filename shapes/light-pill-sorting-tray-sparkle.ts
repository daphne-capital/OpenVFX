// Shapes for light.pill-sorting-tray-sparkle: a seven-compartment daily plastic organiser tray,
// the warming Monday (or chosen weekday) compartment with creeping inner lid-rim light, and its
// frosted-plastic lid bloom.
//
// All constructs are strictly WGSL-portable (no discard, while, break, isnan, isinf, or loops > 8 steps).
import { defineShape } from '../core/define.ts';

const OVER_GLSL = `
vec4 trayOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}`;

/** Seven-compartment horizontal translucent plastic organiser tray with hinged tabs and dim weekday wells. */
export const pillTray = defineShape({
  name: 'pill-tray',
  about:
    'A seven-compartment plastic daily organiser strip: c0 frosted tray casing and dim wells, c1 diffused bleed ' +
    'from the lit compartment, c2 glossy lid rims, dividers and thumb latches.',
  params: {
    /** Active compartment index 0..6 (0 = Monday on far left .. 6 = Sunday on far right). */
    slot: 0,
    /** Current warm-up level of the active compartment (0..1.85). */
    glow: 1.0,
    /** How far diffused light bleeds across the adjacent divider into the tray (0.45..1.85). */
    spread: 1.0,
    /** Ambient brightness of the six dim compartments (0.15..0.85). */
    dim: 0.45,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${OVER_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float slot = clamp(floor(p_slot + 0.5), 0.0, 6.0);
  float g = clamp(p_glow, 0.0, 2.0);
  float sp = clamp(p_spread, 0.35, 2.0);
  float dim = clamp(p_dim, 0.12, 0.95);

  // Quad aspect is 1.85:1; work in aspect-corrected units so rounded corners, latches, and beads stay clean.
  vec2 p = vec2(uv.x * 1.85, uv.y);
  vec2 trayHalf = vec2(1.68, 0.68);

  // Main rounded plastic tray body + shallow lower base rim for subtle 3D depth.
  float dBase = sdRoundBox(p - vec2(0.0, -0.10), trayHalf, 0.15);
  float dTop = sdRoundBox(p, trayHalf, 0.15);
  // Seven hinged thumb-latch tabs protruding along the front (bottom) edge of each compartment.
  float cellW = (trayHalf.x * 2.0 - 0.16) / 7.0;
  float xLeft = -trayHalf.x + 0.08;
  float idx = clamp(floor((p.x - xLeft) / cellW), 0.0, 6.0);
  float cellCx = xLeft + (idx + 0.5) * cellW;
  float dTab = sdRoundBox(p - vec2(cellCx, -trayHalf.y - 0.055), vec2(cellW * 0.28, 0.095), 0.035);
  float dOuter = min(min(dTop, dBase), dTab);

  float outerA = fillw(dOuter * 0.5, 0.36);
  if (outerA < 0.002) return vec4(0.0);

  // Active compartment centre for diffused light bleed inside the plastic casing.
  float litCx = xLeft + (slot + 0.5) * cellW;
  float nearLit = 1.0 - smoothstep(cellW * 0.35, cellW * (1.05 + 0.85 * sp), length((p - vec2(litCx, 0.0)) * vec2(1.0, 1.35)));

  // Lower skirt & front latch tabs: c2 crisp frosted latches + c0 moulded plastic skirt.
  float topMask = fillw(dTop * 0.5, 0.28);
  float tabMask = fillw(dTab * 0.5, 0.24) * (1.0 - topMask);
  vec3 baseCol = mix(c0 * (0.54 + 0.24 * dim), c2 * 0.88, clamp(0.28 * (1.0 - topMask) + tabMask * 0.72, 0.0, 0.95));
  baseCol = mix(baseCol, c1, clamp(nearLit * g * 0.45, 0.0, 0.68));
  vec4 outCol = vec4(inked(baseCol, dOuter * 0.52), outerA);

  // Upper frosted plastic deck of the organiser tray (c0 body + glossy c2 outer rim & top hinge bar).
  float rimLine = 1.0 - smoothstep(0.0, 0.11, abs(dTop));
  float topBar = smoothstep(0.46, 0.56, p.y);
  float sheen = 0.5 + 0.5 * sin(p.x * 1.4 + p.y * 2.2 + 0.5);
  vec3 deckCol = mix(c0 * (0.62 + 0.26 * dim), c2, clamp(0.26 + 0.22 * sheen + rimLine * 0.58 + topBar * 0.48, 0.0, 0.95));
  deckCol = mix(deckCol, c1, clamp(nearLit * g * 0.52, 0.0, 0.78));
  outCol = trayOver(vec4(inked(deckCol, dTop * 0.52), topMask), outCol);

  // Seven recessed weekday compartment wells (0..6) separated by crisp translucent divider walls.
  vec2 local = vec2(p.x - cellCx, p.y);
  vec2 wellHalf = vec2(cellW * 0.41, 0.46);
  float dWell = sdRoundBox(local, wellHalf, 0.08);
  float wellA = fillw(dWell * 0.5, 0.22) * topMask;

  // Dim weekday compartments stay clearly darker than the lit Monday well, while showing a recessed
  // glossy inner lip and a quiet rounded bead-token resting inside each slot.
  float isLit = 1.0 - step(0.5, abs(idx - slot));
  float wellShade = smoothstep(-0.42, 0.42, local.y);
  vec3 wellCol = mix(c0 * (0.44 + 0.26 * dim), c0 * (0.62 + 0.26 * dim), wellShade);
  // Subtle diffused bleed into the neighbouring compartment wall.
  float bleed = (1.0 - isLit) * nearLit * g * 0.45;
  wellCol = mix(wellCol, c1, clamp(bleed, 0.0, 0.62));

  // Crisp inner lid-lip bevel on every compartment (c2 glossy highlight along the top hinge edge).
  float hingeLine = 1.0 - smoothstep(0.0, 0.075, abs(local.y - wellHalf.y + 0.055));
  wellCol = mix(wellCol, c2 * (0.68 + 0.28 * dim), hingeLine * 0.75);

  // Small quiet rounded bead-token sitting inside each compartment well so the organiser reads immediately.
  float dBead = length((local - vec2(0.0, -0.06)) * vec2(1.0, 1.12)) - 0.135;
  float beadA = fillw(dBead * 0.52, 0.20) * wellA;
  float beadSpec = 1.0 - smoothstep(0.02, 0.09, length(local - vec2(-0.04, 0.0)));
  vec3 beadCol = mix(c0 * (0.55 + 0.30 * dim), c2 * (0.78 + 0.22 * dim), 0.50 + 0.45 * beadSpec);
  wellCol = mix(wellCol, beadCol, beadA * (1.0 - 0.5 * isLit));

  // Crisp top-hinge pin clasp above each compartment in c2.
  float dHinge = sdRoundBox(local - vec2(0.0, 0.55), vec2(cellW * 0.30, 0.045), 0.018);
  float hingeA = fillw(dHinge * 0.52, 0.20) * topMask;

  outCol = trayOver(vec4(wellCol, wellA), outCol);
  outCol = trayOver(vec4(mix(c0 * 0.55, c2, 0.82), hingeA), outCol);

  // Subtle plastic specular reflection streak running softly along the top rim of the closed lids.
  float glassBar = 1.0 - smoothstep(0.0, 0.065 + 0.018 * S, abs(p.y - 0.38));
  float glassSpan = 1.0 - smoothstep(1.42, 1.62, abs(p.x));
  float glassA = glassBar * glassSpan * topMask * mix(0.28, 0.48, S);
  outCol = trayOver(vec4(c2, glassA), outCol);

  return outCol;
}`,
});

/** Warming Monday (or chosen weekday) compartment light and creeping inner lid-rim glow. */
export const compartmentGlow = defineShape({
  name: 'compartment-glow',
  about:
    'The lit weekday compartment warming from dark to bright c0/c1 light, with a luminous c2/c1 band creeping ' +
    'around the inner rim of its lid before holding steady.',
  params: {
    /** Active compartment index 0..6 (0 = Monday on far left). */
    slot: 0,
    /** Warm-up fill progress of the compartment well (0..1). */
    warm: 1.0,
    /** Progress of the glow creeping around the inner rim of the lid (0..1). */
    creep: 1.0,
    /** Overall compartment glow intensity (0.45..1.85). */
    bright: 1.0,
    /** Width multiplier for the creeping inner rim band (0.5..1.85). */
    rimW: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** 1 for reduced motion (no subtle shimmer). */
    calm: 0,
  },
  thin: '',
  glsl: `${OVER_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float warm = clamp(p_warm, 0.0, 1.0);
  float creep = clamp(p_creep, 0.0, 1.0);
  if (warm < 0.01 && creep < 0.01) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float slot = clamp(floor(p_slot + 0.5), 0.0, 6.0);
  float br = clamp(p_bright, 0.35, 2.0);
  float rw = clamp(p_rimW, 0.4, 2.0);
  float calm = clamp(p_calm, 0.0, 1.0);

  vec2 p = vec2(uv.x * 1.85, uv.y);
  vec2 trayHalf = vec2(1.68, 0.68);
  float cellW = (trayHalf.x * 2.0 - 0.16) / 7.0;
  float xLeft = -trayHalf.x + 0.08;
  float litCx = xLeft + (slot + 0.5) * cellW;

  vec2 local = vec2(p.x - litCx, p.y);
  vec2 wellHalf = vec2(cellW * 0.41, 0.46);
  float dWell = sdRoundBox(local, wellHalf, 0.08);
  float inWell = fillw(dWell * 0.5, 0.22);

  // Subtle steady breath once held.
  float breath = 1.0 + (1.0 - calm) * 0.05 * sin(U * TURN * 2.0);

  // 1. Compartment interior warming from dark to luminous pale light (c0 body + c1 bright heart).
  // Expands smoothly from the bottom-centre of the well as warm rises 0..1 while keeping colour richness.
  float wellR = length(local / max(wellHalf, vec2(1e-4)));
  float fillFront = smoothstep(0.0, 0.85, warm * 1.45 - wellR * 0.65);
  float coreZone = 1.0 - smoothstep(0.08, 0.72 * clamp(0.72 + 0.22 * br, 0.5, 1.25), wellR);
  vec3 wellCol = mix(c0, c1, clamp(coreZone * (0.36 + 0.22 * br) * breath, 0.0, 0.78));
  // Illuminated bead token glowing crisply inside the active compartment.
  float dBead = length((local - vec2(0.0, -0.06)) * vec2(1.0, 1.12)) - 0.135;
  float beadA = fillw(dBead * 0.52, 0.18);
  float beadRim = 1.0 - smoothstep(0.0, 0.055, abs(dBead));
  wellCol = mix(wellCol, mix(c0 * 0.85, c1, 0.55), beadA * 0.62);
  wellCol = mix(wellCol, c2, beadRim * 0.55);

  float wellAlpha = inWell * fillFront * mix(clamp(0.80 + 0.18 * br, 0.58, 1.0), 1.0, S);
  vec4 outCol = vec4(wellCol, wellAlpha);

  // 2. Luminous rim trace creeping clockwise around the inner rim of the lid (starting top-left hinge).
  float ang = atan(-local.y, local.x);
  float perim = fract((ang + 2.3561945) / TURN);
  float rimBandW = (0.056 + 0.026 * S) * rw;
  float dRim = abs(dWell + rimBandW * 0.65) - rimBandW * 0.65;
  float rimMask = max(fillw(dRim * 0.5, 0.20), (1.0 - S) * EDGE * 0.60 * halo(max(dRim, 0.0), 0.11 * rw));
  float reached = creep >= 0.99 ? 1.0 : (1.0 - smoothstep(creep - 0.08, creep + 0.02, perim));
  float leadHead = (1.0 - smoothstep(0.0, 0.16, abs(perim - creep))) * (1.0 - smoothstep(0.88, 1.0, creep));
  vec3 rimCol = mix(c2, c1, clamp(0.32 + 0.60 * leadHead + 0.14 * br, 0.0, 1.0));
  float rimA = rimMask * reached * step(0.01, creep);

  outCol = trayOver(vec4(rimCol, rimA), outCol);
  return outCol;
}`,
});

/** Frosted-plastic lid bloom spreading outward from the lit compartment. */
export const lidBloom = defineShape({
  name: 'lid-bloom',
  about:
    'Frosted-plastic light scatter spreading outward from the active weekday compartment: soft additive glow ' +
    'on soft themes, crisp luminous outer halo frame on flat and pixel themes.',
  params: {
    /** Spread scale of the bloom (0.45..1.85). */
    spread: 1.0,
    /** Glow strength (0.45..1.85). */
    bright: 1.0,
    /** Envelope 0..1. */
    env: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${OVER_GLSL}
vec4 shape(vec2 uv) {
  float env = clamp(p_env, 0.0, 1.0);
  if (env < 0.02) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);
  float sp = clamp(p_spread, 0.35, 2.0);
  float br = clamp(p_bright, 0.35, 2.0);

  // Soft themes: smooth elliptical frosted-plastic glow bloom spilling across the lid and neighbouring divider.
  float r = length(uv * vec2(1.0, 0.92));
  float softR = clamp((0.52 + 0.28 * sp) * env, 0.15, 0.98);
  float softA = (1.0 - S) * halo(r, softR) * clamp(0.55 * br, 0.26, 0.88) * env;
  vec3 softCol = mix(c0, c1, clamp(1.0 - r / max(softR, 1e-4), 0.0, 1.0) * 0.62);

  // Flat & pixel themes: crisp luminous rounded outer halo frame hugging the lit compartment lid
  // (zero grey wash or checkerboard!).
  vec2 boxHalf = vec2(0.34, 0.48) * (0.72 + 0.28 * sp) * env;
  float dBox = sdRoundBox(uv, boxHalf, 0.12 * env);
  float ringW = max(0.036 + 0.020 * br, 0.80 * PIXEL);
  float flatA = S * stroke(dBox, ringW);
  vec3 flatCol = mix(c2, c0, 0.35);

  float a = max(softA, flatA);
  vec3 col = mix(softCol, flatCol, S);
  return vec4(col, a);
}`,
});
