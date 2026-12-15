// Shapes for light.tatami-mat-grid-glow: a woven tatami mat floor illuminated by a low floor lantern,
// its glowing mat seams and fine rush grid fading softly toward the far wall, the low wooden and paper
// andon floor lantern, and its warm floor light pool.
//
// All periodic terms read U (0..1 per period) with integer cycles so sustained loops have no seam.
// Every construct is strictly WGSL-portable (no discard, while, break, isnan, isinf, or loops > 8 steps).
import { defineShape } from '../core/define.ts';

const SHARED_GLSL = `
vec4 tatamiOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// Shared perspective tatami floor mask & coordinates inside a padded quad (margin >= 20% at all edges).
// Returns vec4(px, py, floorDist, lanternFalloff).
vec4 tatamiCoords(vec2 uv, float falloff) {
  vec2 q = uv / 0.78;
  // Perspective trapezoid floor receding gently toward the far wall (top).
  float y = q.y;
  float taper = mix(1.06, 0.78, clamp((y + 0.85) / 1.70, 0.0, 1.0));
  vec2 fp = vec2(q.x / max(taper, 0.3), y);
  float dBox = sdRoundBox(fp, vec2(0.96, 0.78), 0.08);
  // Distance from the low lantern sitting beside the left edge of the tatami floor.
  vec2 lampPos = vec2(-0.96, -0.02);
  float dist = length((fp - lampPos) * vec2(0.68, 1.05));
  float reach = clamp(0.88 + 0.82 * falloff, 0.65, 2.5);
  float light = clamp(1.0 - smoothstep(0.06, reach, dist), 0.0, 1.0);
  light = light * light * (3.0 - 2.0 * light);
  return vec4(fp.x, fp.y, dBox * 0.78, light);
}`;

/** Woven tatami mat floor with dark cloth border tape and warm directional lantern wash. */
export const tatamiFloor = defineShape({
  name: 'tatami-floor',
  about:
    'A perspective tatami mat floor: c0 woven rush straw mats and cloth border tape, c1 warm directional ' +
    'lantern wash strongest on the left, c2 subtle woven rush sheen.',
  params: {
    /** Warmth/strength of the lantern light wash across the mats (0.45..1.8). */
    warmth: 1.0,
    /** How far the lantern light reaches toward the far wall (0.5..1.75). */
    falloff: 1.0,
    /** Fineness of the woven rush grain and mat divisions (0.55..1.75). */
    density: 1.0,
    /** Breathing amplitude of the lantern flame (0..2.0). */
    breath: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Open/close envelope (0..1). */
    open: 1.0,
  },
  thin: '',
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.02) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);
  float warm = clamp(p_warmth, 0.3, 2.0);
  float dens = clamp(p_density, 0.45, 2.0);
  float br = 1.0 + 0.06 * clamp(p_breath, 0.0, 2.0) * cos(TURN * U);

  // Unfold outward from the low lantern's edge on open and draw cleanly back into the lantern on close.
  vec2 pivot = vec2(-0.64, 0.0);
  vec2 suv = pivot + (uv - pivot) / max(op, 1e-4);
  vec4 tc = tatamiCoords(suv, p_falloff);
  float mask = fillw(tc.z, 0.28);
  if (mask < 0.002) return vec4(0.0);

  vec2 fp = tc.xy;
  float light = tc.w * br;

  // Traditional staggered tatami mat layout (2 rows x alternating wide/narrow mats).
  float cols = 2.0 + floor(dens * 1.4 + 0.5);
  float rows = 2.0 + floor(dens * 0.8 + 0.5);
  vec2 g = vec2((fp.x + 0.96) * cols * 0.52, (fp.y + 0.78) * rows * 0.64);
  float rowId = floor(g.y);
  float shift = 0.5 * mod(rowId, 2.0);
  vec2 cell = fract(vec2(g.x + shift, g.y));
  float colId = floor(g.x + shift);
  float matTone = 0.86 + 0.18 * mod(colId + rowId, 2.0);

  // Fine woven rush grain running orthogonally on alternating mats.
  float grainAxis = mod(colId + rowId, 2.0) > 0.5 ? cell.x : cell.y;
  float weave = 0.5 + 0.5 * sin(grainAxis * (18.0 + 10.0 * dens) * 3.1415926);

  // Dark woven cloth border tape (heri) along each mat's horizontal seams and outer edges.
  float seamY = min(cell.y, 1.0 - cell.y);
  float seamX = min(cell.x, 1.0 - cell.x);
  float heri = max(1.0 - smoothstep(0.04, 0.09, seamY), 1.0 - smoothstep(0.03, 0.065, seamX));

  // Rich c0 tatami rush base (keeps strong secondary share even in shadow toward the far wall).
  vec3 rush = c0 * (0.54 + 0.24 * light) * matTone;
  rush *= 0.92 + 0.14 * weave * (1.0 - S * 0.4);
  // Cloth border tape darkened cleanly from c0.
  rush = mix(rush, c0 * (0.28 + 0.12 * light), heri * 0.82);

  // Warm lantern light pool washing across the closest mats (c1) and subtle woven rush sheen (c2).
  rush = mix(rush, c1, clamp(light * warm * 0.56, 0.0, 0.76));
  rush = mix(rush, c2, clamp(light * weave * warm * 0.22, 0.0, 0.36));

  float a = mix(mask * clamp(0.84 + 0.14 * light, 0.75, 0.98), mask, S);
  return vec4(inked(rush, tc.z * 1.1), a);
}`,
});

/** Glowing grid lines along the tatami mat seams and fine woven rush, strongest nearest the lantern. */
export const tatamiSeamGrid = defineShape({
  name: 'tatami-seam-grid',
  about:
    'Luminous woven grid lines along each tatami mat seam: c0 golden seam lines, c1 incandescent near-lantern ' +
    'intersections, c2 soft warm seam falloff toward the far wall.',
  params: {
    /** Brightness and breadth of the seam glow lines (0.4..1.85). */
    seamGlow: 1.0,
    /** Warmth boost from the floor lantern (0.45..1.8). */
    warmth: 1.0,
    /** Density of the mat grid and woven sub-lines (0.55..1.75). */
    density: 1.0,
    /** Distance falloff reach toward the far wall (0.5..1.75). */
    falloff: 1.0,
    /** Breathing amplitude (0..2.0). */
    breath: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Open/close envelope (0..1). */
    open: 1.0,
  },
  thin: '',
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.02) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);
  float sg = clamp(p_seamGlow, 0.3, 2.0);
  float warm = clamp(p_warmth, 0.3, 2.0);
  float dens = clamp(p_density, 0.45, 2.0);
  float br = 1.0 + 0.08 * clamp(p_breath, 0.0, 2.0) * cos(TURN * U);

  // Unfold outward from the low lantern's edge on open and draw cleanly back into the lantern on close.
  vec2 pivot = vec2(-0.64, 0.0);
  vec2 suv = pivot + (uv - pivot) / max(op, 1e-4);
  vec4 tc = tatamiCoords(suv, p_falloff);
  float inFloor = fillw(tc.z + 0.01, 0.25);
  if (inFloor < 0.002) return vec4(0.0);

  vec2 fp = tc.xy;
  // Soft falloff from the low lantern on the left toward the far wall on the right.
  float light = tc.w * br;
  float visFalloff = clamp(0.14 + 0.86 * light, 0.0, 1.0);

  // Match the exact mat seam coordinates of tatamiFloor.
  float cols = 2.0 + floor(dens * 1.4 + 0.5);
  float rows = 2.0 + floor(dens * 0.8 + 0.5);
  vec2 g = vec2((fp.x + 0.96) * cols * 0.52, (fp.y + 0.78) * rows * 0.64);
  float rowId = floor(g.y);
  float shift = 0.5 * mod(rowId, 2.0);
  vec2 cell = fract(vec2(g.x + shift, g.y));

  float dSeamX = min(cell.x, 1.0 - cell.x) / max(cols * 0.52, 0.5);
  float dSeamY = min(cell.y, 1.0 - cell.y) / max(rows * 0.64, 0.5);
  float dMainSeam = min(dSeamX, dSeamY);
  // Also light the outer floor border rim so the mat grid frames cleanly.
  float dOuterRim = abs(tc.z) / 0.78;
  dMainSeam = min(dMainSeam, dOuterRim);

  // Secondary finer woven rush cross-grid picked out near the lantern on smooth/toon themes
  // (skipped on pixel art so dense sub-lines never collapse into a noisy checkerboard).
  float subN = 2.0 + floor(dens * 1.2 + 0.5);
  vec2 subC = fract(cell * subN);
  float dSubX = min(subC.x, 1.0 - subC.x) / max(cols * subN * 0.52, 1.0);
  float dSubY = min(subC.y, 1.0 - subC.y) / max(rows * subN * 0.64, 1.0);
  float dSub = min(dSubX, dSubY);

  // Line thickness tapers gently with distance from the lantern so flat/pixel themes show a clean falloff too.
  float wMain = (0.026 + 0.020 * sg) * (0.46 + 0.64 * visFalloff);
  float mainLine = max(
    stroke(dMainSeam * 0.78, max(wMain * 0.78, 0.70 * PIXEL)),
    (1.0 - S) * EDGE * 0.78 * halo(dMainSeam * 0.78, wMain * 2.8)
  );
  float wSub = (0.011 + 0.008 * sg) * light;
  float subAllow = PIXEL > 0.0 ? 0.0 : 1.0;
  float subLine = subAllow * stroke(dSub * 0.78, wSub * 0.78) * smoothstep(0.22, 0.80, light) * (0.58 - 0.14 * S);

  float gridA = max(mainLine * mix(visFalloff, step(0.18, visFalloff), S), subLine);
  gridA = clamp(gridA * clamp(0.70 + 0.35 * sg, 0.48, 1.25), 0.0, 1.0) * inFloor;
  if (gridA < 0.002) return vec4(0.0);

  // Intersection nodes nearest the lantern flare warmly toward c1 (core).
  float node = 1.0 - smoothstep(0.01, 0.085, length(vec2(dSeamX, dSeamY)));
  vec3 col = mix(c2, c0, clamp(0.45 + 0.55 * visFalloff, 0.0, 1.0));
  col = mix(col, c1, clamp((node * 0.65 + light * 0.35) * warm * 0.78, 0.0, 0.92));

  return vec4(col, gridA);
}`,
});

/** Low wooden and translucent paper floor andon lantern sitting beside the tatami mat edge. */
export const floorLantern = defineShape({
  name: 'floor-lantern',
  about:
    'A low traditional wooden and shoji-paper floor lantern: c0 wooden frame and base plinth, c1 warm glowing ' +
    'paper panels, c2 incandescent inner candle core and frame rim highlights.',
  params: {
    /** Lantern warmth and paper glow intensity (0.45..1.8). */
    warmth: 1.0,
    /** Candle-wick breath depth (0..2.0). */
    breath: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Open/close envelope (0..1). */
    open: 1.0,
  },
  thin: '',
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.02) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);
  float warm = clamp(p_warmth, 0.35, 2.0);
  float br = 1.0 + 0.07 * clamp(p_breath, 0.0, 2.0) * cos(TURN * U);

  // Generous 24% border padding inside the quad so glow halo never clips.
  vec2 q = uv / max(0.76 * op, 1e-4);

  // Wooden base plinth, rectangular shoji paper lantern body, and top overhanging wooden cap + handle hoop.
  float dBody = sdRoundBox(q, vec2(0.44, 0.58), 0.06);
  float dBase = sdRoundBox(q - vec2(0.0, -0.56), vec2(0.54, 0.11), 0.04);
  float dCap = sdRoundBox(q - vec2(0.0, 0.56), vec2(0.52, 0.10), 0.04);
  float dHoop = abs(length((q - vec2(0.0, 0.66)) * vec2(1.0, 1.25)) - 0.22) - 0.042;
  dHoop = max(dHoop, -q.y + 0.62);
  float dOuter = min(min(dBody, dBase), min(dCap, dHoop));

  // Soft warm paper radiance spilling around the lantern on soft themes.
  float haloA = (1.0 - S) * EDGE * clamp(0.38 * warm * br, 0.14, 0.68) * halo(max(dBody, 0.0), 0.34);
  vec4 outCol = vec4(c1, haloA);

  float outerA = fillw(dOuter * 0.76, 0.28);
  if (outerA < 0.002 && haloA < 0.002) return vec4(0.0);

  // Translucent shoji paper window recessed inside the wooden corner posts and horizontal crossbars.
  float dPaper = sdRoundBox(q, vec2(0.35, 0.46), 0.03);
  float paperA = fillw(dPaper * 0.76, 0.22);

  // Wooden frame: dark lacquered wood (c0 darkened) catching warm c2 edge highlights.
  vec3 woodCol = mix(c0 * 0.34, c0 * 0.56, smoothstep(-0.6, 0.6, q.y));
  float woodRim = 1.0 - smoothstep(0.0, 0.08, abs(dPaper));
  woodCol = mix(woodCol, c2 * 0.85, woodRim * 0.55);
  outCol = tatamiOver(vec4(inked(woodCol, dOuter * 0.85), outerA), outCol);

  // Glowing paper panels lit from inside by a low warm candle wick.
  float wickR = length((q - vec2(0.0, -0.06)) * vec2(1.15, 0.88));
  float wickGlow = 1.0 - smoothstep(0.06, 0.44 * clamp(0.75 + 0.25 * warm, 0.5, 1.3), wickR);
  vec3 paperCol = mix(c1 * clamp(0.78 + 0.20 * warm * br, 0.55, 1.12), c2, clamp(wickGlow * (0.65 + 0.28 * warm * br), 0.0, 0.96));
  // Crisp thin shoji wooden lattice muntins crossing the glowing paper (one vertical, two horizontal).
  float dLatV = abs(q.x) - 0.028;
  float dLatH = min(abs(q.y - 0.15), abs(q.y + 0.16)) - 0.026;
  float latA = fillw(min(dLatV, dLatH) * 0.76, 0.18) * paperA;
  paperCol = mix(paperCol, c0 * 0.38, latA * 0.90);

  outCol = tatamiOver(vec4(paperCol, paperA), outCol);
  return outCol;
}`,
});

/** Warm floor light pool cast beside the low lantern onto the nearest tatami edge. */
export const lanternPool = defineShape({
  name: 'lantern-pool',
  about:
    'A warm pool of floor light hugging the low lantern: soft radial glow on soft themes, crisp concentric ' +
    'warm rings on flat and pixel themes.',
  params: {
    /** Lantern warmth multiplier (0.45..1.8). */
    warmth: 1.0,
    /** Breath amplitude (0..2.0). */
    breath: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Open/close envelope (0..1). */
    open: 1.0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.02) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);
  float warm = clamp(p_warmth, 0.35, 2.0);
  float br = 1.0 + 0.08 * clamp(p_breath, 0.0, 2.0) * cos(TURN * U);

  vec2 q = uv / max(0.80 * op, 1e-4);
  float r = length(q);

  // Soft themes: lush warm light pool radiating from under the lantern.
  float softR = clamp(0.65 + 0.22 * warm, 0.55, 0.96);
  float softA = (1.0 - S) * halo(r, softR) * clamp(0.44 * warm * br, 0.18, 0.78);
  vec3 softCol = mix(c0, c1, clamp(1.0 - r / max(softR, 1e-4), 0.0, 1.0) * 0.58);

  // Flat & pixel themes: one clean warm lantern-base glow ring hugging the plinth without cluttering the mats.
  float r1 = 0.52 + 0.12 * warm * br;
  float w1 = max(0.036, 0.75 * PIXEL);
  float flatA = S * stroke(r - r1, w1);
  vec3 flatCol = mix(c2, c0, 0.45);

  float a = max(softA, flatA);
  vec3 col = mix(softCol, flatCol, S);
  return vec4(col, a);
}`,
});
