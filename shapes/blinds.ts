// Screen shapes for transition.blinds: parallel Venetian-blind slats, their moving highlight edges, and a
// travelling louver sheen, split into three shapes so a game can restyle or switch off each part on its own.
// uv is -1..1 across the screen; uv * vec2(ASPECT, 1.0) gives true geometric angles at every aspect ratio.
import { defineShape } from '../core/define.ts';

/**
 * Shared slat projection and staggered closing/opening width calculation.
 * Returns vec4(d, fillAmt, local, pitch):
 * - d: signed distance to the slat's edge in screen-height units (< 0 inside slat, > 0 outside)
 * - fillAmt: 0 (open) to 1 (fully closed against neighbours)
 * - local: -0.5..+0.5 across the slat cell
 * - pitch: one slat's full width in screen-height units
 */
const SLAT_MATH = `float blindEase(float x, float p) {
  if (x <= 0.0) return 0.0;
  if (x >= 1.0) return 1.0;
  if (x < 0.5) return 0.5 * pow(2.0 * x, p);
  return 1.0 - 0.5 * pow(2.0 * (1.0 - x), p);
}

float blindIndex(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 n = vec2(cos(p_angle), -sin(p_angle));
  float span = abs(n.x) * ASPECT + abs(n.y);
  float proj = clamp((dot(q, n) / max(span, 0.0001)) * 0.5 + 0.5, 0.0, 0.99999);
  float count = max(floor(p_slats + 0.5), 2.0);
  return clamp(floor(proj * count), 0.0, count - 1.0);
}

vec4 blindEval(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 n = vec2(cos(p_angle), -sin(p_angle));
  float span = abs(n.x) * ASPECT + abs(n.y);
  float proj = clamp((dot(q, n) / max(span, 0.0001)) * 0.5 + 0.5, 0.0, 0.99999);
  float count = max(floor(p_slats + 0.5), 2.0);
  float scaled = proj * count;
  float bandIdx = clamp(floor(scaled), 0.0, count - 1.0);
  float bandPos = count > 1.0 ? bandIdx / (count - 1.0) : 0.0;
  float local = fract(scaled) - 0.5;

  float stg = clamp(p_stagger, 0.0, 0.85);
  float win = max(1.0 - stg, 0.05);
  float c = clamp((p_close - stg * bandPos) / win, 0.0, 1.0);
  float o = clamp((p_open - stg * bandPos) / win, 0.0, 1.0);
  float fillAmt = blindEase(c, p_snap) * (1.0 - blindEase(o, p_snap));

  float pitch = (2.0 * span) / count;
  float d = abs(local) * pitch - 0.5 * fillAmt * pitch;
  return vec4(d, fillAmt, local, pitch);
}
`;

/**
 * The closing/opening blind slats. Paint with color 'gold', color2 'primary', color3 'secondary':
 * - In the theme's own colours (gold != primary), slats are dark ink tinted toward c2 (secondary) with subtle
 *   per-slat louver shading.
 * - When recoloured (gold == primary), slats adopt c1 (primary) shaded toward c2 (secondary) across each louver
 *   face so both the first and second colours of a list read clearly across the whole screen.
 */
export const blindsSlats = defineShape({
  name: 'blinds-slats',
  about: 'Parallel closing and opening window-blind slats with subtle louver shading across each band.',
  params: {
    close: 0,
    open: 0,
    slats: 12,
    angle: 0.7854,
    stagger: 0.55,
    snap: 2.4,
    tint: 0.35,
    px: 0,
    solid: 0,
    /** 1 = plain full-screen cover (for reduced motion fade). */
    flat: 0,
  },
  glsl: `${SLAT_MATH}
vec4 shape(vec2 uv) {
  bool recoloured = distance(c0, c1) < 0.004;
  if (p_flat > 0.5) {
    vec3 col = recoloured ? mix(c1, c2, 0.25 * (uv.y * 0.5 + 0.5)) : mix(INK, c2, p_tint);
    return vec4(col, 1.0);
  }

  vec4 b = blindEval(uv);
  float d = b.x;
  float fillAmt = b.y;
  float local = b.z;
  float pitch = b.w;
  float halfW = 0.5 * fillAmt * pitch;
  float hard = step(0.5, p_px);
  float S = clamp(p_solid, 0.0, 1.0);
  float aa = max(length(fwidth(uv)) * 0.65, 0.002);
  // Suppress sub-pixel hairline aliasing as slats first appear or finish vanishing.
  float minHalf = hard > 0.5 ? max(PIXEL * 0.55, 0.004) : aa * mix(0.95, 1.45, S);
  if (fillAmt <= 0.008 || halfW < minHalf) return vec4(0.0);

  float bandIdx = blindIndex(uv);
  // Overlap closed seams slightly before full cover so neighbouring slats seal without hairline cracks.
  float seal = smoothstep(0.92, 1.0, fillAmt) * aa * 2.0;
  float dSealed = d - seal;
  float softCov = 1.0 - smoothstep(-aa * mix(1.4, 0.85, S), aa * mix(1.4, 0.85, S), dSealed);
  // Smoothly ramp out sub-pixel thin bars in soft themes; pixel/toon stay hard-edged.
  float thinFade = mix(smoothstep(minHalf, minHalf * 2.4, halfW), 1.0, max(hard, S));
  float cov = mix(softCov * thinFade, step(dSealed, 0.0), hard);
  if (fillAmt >= 0.996) cov = 1.0;
  if (cov <= 0.001) return vec4(0.0);

  // Louver face gradient across each slat (-0.5..+0.5 mapped inside current fill) + subtle odd/even alternation.
  float face = clamp(local / max(fillAmt, 0.05) + 0.5, 0.0, 1.0);
  float alt = mod(bandIdx, 2.0);
  float shade = clamp(0.12 + 0.52 * face + 0.14 * alt, 0.0, 1.0);

  vec3 baseCol = recoloured
    ? mix(c1, c2, 0.48 * shade)
    : mix(INK, c2, clamp(p_tint * (0.72 + 0.56 * face) + 0.08 * alt * p_tint, 0.0, 1.0));
  return vec4(baseCol, cov);
}`,
});

/**
 * Bright trim rails running just inside the moving edges of each slat as it widens and thins.
 * Paint with color 'accent', color2 'primary', color3 'secondary'. When the whole effect is recoloured (p_whole == 1
 * and c1 still matches the whole effect's main colour), the edge draws in c0 (accent) and c2 (secondary) so it
 * pops against the recoloured slats; when only the edges part is recoloured, it draws in c1 directly.
 */
export const blindsEdges = defineShape({
  name: 'blinds-edges',
  about: 'Bright trim lines hugging the inner moving borders of each closing and opening blind slat.',
  params: {
    close: 0,
    open: 0,
    slats: 12,
    angle: 0.7854,
    stagger: 0.55,
    snap: 2.4,
    rim: 0.015,
    units: 4.32,
    px: 0,
    solid: 0,
    whole: 0,
    mr: 0,
    mg: 0,
    mb: 0,
  },
  glsl: `${SLAT_MATH}
vec4 shape(vec2 uv) {
  if (p_rim <= 0.0005) return vec4(0.0);
  vec4 b = blindEval(uv);
  float d = b.x;
  float fillAmt = b.y;
  float pitch = b.w;
  if (fillAmt <= 0.04 || fillAmt >= 0.97) return vec4(0.0);

  float hard = step(0.5, p_px);
  float S = clamp(p_solid, 0.0, 1.0);
  // Ramp rail width cleanly from 0 as a slat starts and back to 0 as neighbouring slats kiss shut.
  float env = smoothstep(0.04, 0.16, fillAmt) * (1.0 - smoothstep(0.84, 0.97, fillAmt));
  float wBase = p_rim * (UNIT > 0.0 ? UNIT * p_units : 1.0);
  // Cap rim thickness so each slat keeps a clear dark body between its bright inner borders.
  float w = min(wBase * env, 0.2 * fillAmt * pitch);
  float minPx = hard > 0.5 ? max(PIXEL * 0.45, 0.004) : 0.0012;
  if (w < minPx) return vec4(0.0);

  float aa = max(length(fwidth(uv)) * 0.65, 0.0015);
  // Draw inside the slat border (-w <= d <= 0), using diagonal-safe width in pixel art so 45-degree lines stay solid.
  float wDraw = hard > 0.5 ? max(w, PIXEL * 0.85) : w;
  float edgeD = abs(d + 0.5 * wDraw) - 0.5 * wDraw;
  float lineSoft = 1.0 - smoothstep(-aa, aa, edgeD);
  float lineHard = step(edgeD, 0.0);
  float coreCov = mix(lineSoft, lineHard, hard);
  // Soft themes add a tight luminous edge bloom; flat themes stay strictly opaque with zero semi-transparent halo.
  float glowA = (1.0 - S) * EDGE * 0.55 * halo(max(edgeD, 0.0), wDraw * 2.2 + 0.01) * env;
  float a = max(coreCov, glowA);
  if (a <= 0.001) return vec4(0.0);

  bool whole = p_whole > 0.5 && distance(c1, vec3(p_mr, p_mg, p_mb)) < 0.004;
  float outerLip = clamp(1.0 + d / max(wDraw, 0.001), 0.0, 1.0);
  vec3 col = whole ? mix(c2, c0, 0.55 + 0.45 * outerLip) : mix(c1, c0, 0.45 * outerLip);
  return vec4(col, a);
}`,
});

/**
 * A travelling specular louver sheen that sweeps across each turning slat (peaking mid-turn and collapsing cleanly
 * to zero width when open or closed). Paint with color 'accent', color2 'core', color3 'primary'.
 */
export const blindsSheen = defineShape({
  name: 'blinds-sheen',
  about: 'A travelling specular highlight stripe sweeping across each turning blind slat.',
  params: {
    close: 0,
    open: 0,
    slats: 12,
    angle: 0.7854,
    stagger: 0.55,
    snap: 2.4,
    sheen: 0.28,
    px: 0,
    solid: 0,
    whole: 0,
    mr: 0,
    mg: 0,
    mb: 0,
  },
  glsl: `${SLAT_MATH}
vec4 shape(vec2 uv) {
  if (p_sheen <= 0.005) return vec4(0.0);
  vec4 b = blindEval(uv);
  float d = b.x;
  float fillAmt = b.y;
  float local = b.z;
  float pitch = b.w;
  // Appear once the slat has enough body to read cleanly, and collapse before full cover.
  if (fillAmt <= 0.12 || fillAmt >= 0.95) return vec4(0.0);

  // Specular glint peaks as the louver tilts through mid-angle and narrows to zero at open and shut.
  float tMid = clamp((fillAmt - 0.12) / 0.83, 0.0, 1.0);
  float mid = sin(3.14159265 * tMid);
  float halfBand = 0.5 * fillAmt * p_sheen * mid * pitch;
  float hard = step(0.5, p_px);
  float minHalf = hard > 0.5 ? max(PIXEL * 0.3, 0.003) : 0.0015;
  if (halfBand < minHalf) return vec4(0.0);

  // Offset slightly toward the lit upper bevel and sweep smoothly across the slat face as fillAmt advances.
  float center = (-0.1 + (tMid - 0.5) * 0.24) * fillAmt * pitch;
  float drawHalf = hard > 0.5 ? max(halfBand, PIXEL * 0.85) : halfBand;
  float dGlint = abs(local * pitch - center) - drawHalf;

  float S = clamp(p_solid, 0.0, 1.0);
  float aa = max(length(fwidth(uv)) * 0.65, 0.0018);

  // Clip strictly inside the slat with a slight margin from the rim so sheen and edges stay distinct.
  float inSlat = mix(1.0 - smoothstep(-aa, aa, d + aa * 2.0), step(d, -PIXEL * 0.35), hard);
  float stripeFlat = mix(1.0 - smoothstep(-aa, aa, dGlint), step(dGlint, 0.0), hard);
  float stripeSoft = 1.0 - smoothstep(-drawHalf * 0.3 - aa, drawHalf * 0.7 + aa, dGlint);
  float cov = mix(stripeSoft * 0.72, stripeFlat, S) * inSlat;
  if (cov <= 0.001) return vec4(0.0);

  // Use c2 (primary) outright only when this part alone was recoloured; otherwise paint with accent/core.
  bool partRecoloured = distance(c2, vec3(p_mr, p_mg, p_mb)) >= 0.004;
  float hot = clamp(1.0 - abs(local * pitch - center) / max(drawHalf, 0.001), 0.0, 1.0);
  vec3 col = partRecoloured ? mix(c2, c1, 0.22 * hot) : mix(c0, c1, 0.22 * hot);
  return vec4(col, cov);
}`,
});
