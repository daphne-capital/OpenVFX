// Shapes for Journal Ink Bloom:
// 1. journalPageRule: ruled journal baseline, margin ticks, and soft wet-paper bloom halo.
// 2. fountainNibBody: sculpted steel fountain-pen nib with beveled tines, scroll flutes, breather hole & ferrule.
// 3. nibCapillarySlit: narrow central slit & breather reservoir showing wet ink climbing by capillary pull.
// 4. nibTipBead: plump glossy ink bead gathering at the nib point before feeding the unbroken thread.
import { defineShape } from '../core/define.ts';

// Shared local coordinate frame for the fountain nib inside its quad (-1..1).
// The nib tip sits at local (0, -0.58) pointing straight down along -Y in nib space;
// the whole nib quad is rotated by ~0.68 rad so the tip meets the page down-right cleanly!
const NIB_SDF = `
// Symmetric steel fountain-pen nib profile in nib-local coords (tip at y = -0.62, collar at y = +0.66).
float jibNibHalfW(float y) {
  // Smooth calligraphic nib silhouette: sharp tip (-0.62) -> flared shoulders (-0.05) -> tapered shank (+0.52).
  float t = clamp((y + 0.62) / 1.18, 0.0, 1.0);
  float flare = smoothstep(0.0, 0.46, t);
  float waist = 1.0 - 0.34 * smoothstep(0.46, 0.92, t);
  return 0.025 + 0.32 * flare * waist;
}

float jibNibBodyD(vec2 p) {
  float hw = jibNibHalfW(p.y);
  float dSide = abs(p.x) - hw;
  float dEnds = max(-0.62 - p.y, p.y - 0.56);
  // Soft corner rounding at the shoulders and crisp point at the tip.
  float d = max(dSide, dEnds);
  // Subtract circular breather hole at y = -0.02 so capillary reservoir reads clearly.
  float dHole = 0.068 - length(p - vec2(0.0, -0.02));
  return max(d, dHole);
}

vec4 jibOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

/** Ruled journal lines and subtle wet-ink paper bloom beneath the writing path. */
export const journalPageRule = defineShape({
  name: 'journal-page-rule',
  about: 'Ruled notebook guide lines, margin bar and soft ink-bloom halo under the writing stroke.',
  params: {
    progress: 0.5,
    bloom: 1,
    open: 1,
    solid: 0,
  },
  glsl: `
vec4 jibPageOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.02) return vec4(c0, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Soft wet-ink bloom halo spreading gently beneath the freshly inked baseline (soft themes only).
  float tipX = mix(-0.62, 0.62, clamp(p_progress, 0.0, 1.0));
  vec2 bloomP = (uv - vec2(tipX * 0.45, -0.22)) / vec2(0.76, 0.34);
  float bloomA = (1.0 - smoothstep(0.15, 1.0, length(bloomP))) * 0.24 * clamp(p_bloom, 0.4, 1.6) * (1.0 - S) * op;
  vec4 col = vec4(mix(c0, c2, 0.42), clamp(bloomA, 0.0, 0.38));

  // Two crisp horizontal journal rule lines and a short left margin vertical tick.
  float spanX = 0.76 * op;
  float lw = max(mix(0.013, 0.018, S) * op, 0.75 * PIXEL * S);
  float on = step(max(0.005, 0.65 * px * S), lw);

  float dMain = length(uv - vec2(clamp(uv.x, -spanX, spanX), -0.34));
  float dSub = length(uv - vec2(clamp(uv.x, -spanX, spanX), -0.58));
  float dMargin = length(uv - vec2(-0.64 * op, clamp(uv.y, -0.66 * op, -0.14 * op)));
  float ruleA = max(stroke(dMain, lw), stroke(dSub, lw * 0.82) * mix(0.65, 1.0, S)) * mix(0.68, 1.0, S) * on;
  float marginA = stroke(dMargin, lw * 1.05) * mix(0.75, 1.0, S) * on;

  // Travelling warm catch-light along the main ruled baseline beneath the gliding nib.
  float lit = 1.0 - smoothstep(0.0, 0.38, abs(uv.x - tipX));
  vec3 ruleC = mix(c0, c1, clamp(0.22 + 0.68 * lit, 0.0, 1.0));
  col = jibPageOver(vec4(ruleC, clamp(ruleA, 0.0, 1.0)), col);
  col = jibPageOver(vec4(c1, clamp(marginA, 0.0, 1.0)), col);
  return col;
}`,
});

/** Sculpted steel fountain-pen nib with beveled tines, engraved side flutes, and grip collar. */
export const fountainNibBody = defineShape({
  name: 'fountain-nib-body',
  about: 'A steel fountain-pen nib with flared shoulders, central breather hole, trim scroll and grip ferrule.',
  params: {
    open: 1,
    sheen: 1,
    solid: 0,
  },
  glsl: `${NIB_SDF}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.04) return vec4(c0, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Scale slightly around the nib tip (-0.62) on open/close so it stays anchored to the ink thread!
  vec2 anchor = vec2(0.0, -0.62);
  vec2 p = (uv - anchor) / max(op, 0.08) + anchor;

  float dBody = jibNibBodyD(p);
  // Cylindrical pen ferrule / collar band gripping the top of the nib shank (+0.48..+0.78).
  float dCollar = max(abs(p.x) - 0.25, max(0.46 - p.y, p.y - 0.76));
  float dAll = min(dBody, dCollar);
  float on = step(mix(1e-4, 0.7 * px, S), 0.25 * op);
  float a = max(fillw(dAll, 0.22), (1.0 - S) * EDGE * 0.28 * halo(max(dAll, 0.0), 0.07)) * on;
  if (a < 0.002) return vec4(c0, 0.0);

  // Metallic cylindrical bevel shading across the steel tines (brighter on left facet, deeper on right).
  float hw = max(jibNibHalfW(p.y), 0.05);
  float facet = clamp(p.x / hw, -1.0, 1.0);
  float ridge = smoothstep(-0.75, 0.55, -facet);
  vec3 steelC = mix(mix(c0, c2, 0.28), mix(c0, c1, 0.34 * clamp(p_sheen, 0.5, 1.5)), ridge);

  // Engraved ornamental trim lines along the nib shoulders & collar band in c1 (accent).
  float edgeDist = abs(abs(p.x) - hw * 0.68);
  float scrollMask = step(-0.34, p.y) * step(p.y, 0.36);
  float scrollLine = stroke(edgeDist, max(0.022, 0.75 * PIXEL * S)) * scrollMask;
  float ringBand = fillw(max(abs(p.x) - 0.25, abs(p.y - 0.54) - 0.055), 0.16);
  float collarMask = fillw(dCollar, 0.16);
  vec3 col = mix(steelC, mix(c0, c2, 0.38), collarMask * 0.65);
  col = mix(col, c1, clamp(max(scrollLine * 0.9, ringBand * 0.95), 0.0, 1.0));

  // Fine un-inked dark groove hint along the central tine split before ink climbs it.
  float splitMask = step(-0.61, p.y) * step(p.y, -0.02);
  float dSplit = abs(p.x) - max(0.015, 0.65 * PIXEL * S);
  float splitShade = fillw(dSplit, 0.12) * splitMask;
  col = mix(col, c2, splitShade * 0.45);

  float inkD = dAll * max(1.0, 0.14 / max(0.22 * op, 1e-4));
  return vec4(inked(col, inkD), clamp(a, 0.0, 1.0));
}`,
});

/** Narrow capillary split and breather hole reservoir where wet ink climbs from breather to nib tip. */
export const nibCapillarySlit = defineShape({
  name: 'nib-capillary-slit',
  about: 'The narrow nib split and breather hole filling progressively with bright wet capillary ink.',
  params: {
    climb: 1,
    drain: 1,
    open: 1,
    solid: 0,
  },
  glsl: `
vec4 jibSlitOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  float cl = clamp(p_climb, 0.0, 1.0);
  float dr = clamp(p_drain, 0.0, 1.0);
  if (op < 0.04 || cl < 0.01 || dr < 0.02) return vec4(c0, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  vec2 anchor = vec2(0.0, -0.62);
  vec2 p = (uv - anchor) / max(op, 0.08) + anchor;

  // Breather hole ink reservoir at (0, -0.02), filling first as capillary tension pulls ink down the split.
  float holeR = 0.082 * clamp(cl * 2.2, 0.3, 1.0) * mix(1.0, dr, S);
  float dHole = length(p - vec2(0.0, -0.02)) - max(holeR, 0.95 * PIXEL * S);
  float holeA = max(fillw(dHole, 0.18), (1.0 - S) * EDGE * 0.6 * halo(max(dHole, 0.0), 0.085));

  // Capillary ink channel running from breather hole (y = -0.02) down to the leading front toward the tip (y = -0.62).
  float frontY = mix(-0.02, -0.62, cl);
  float slitW = mix(0.036, 0.048, S) * mix(1.0, dr, S);
  float slitDraw = max(slitW, 0.95 * PIXEL * S);
  float dSlit = max(abs(p.x) - slitDraw, max(frontY - p.y, p.y + 0.02));
  float slitA = max(fillw(dSlit, 0.18), (1.0 - S) * EDGE * 0.72 * halo(max(dSlit, 0.0), 0.08));

  // Crisp bright wet meniscus highlight down the center of the filled slit and at the climbing front (only while filling!).
  float dSpine = max(abs(p.x) - max(slitDraw * 0.42, 0.75 * PIXEL * S), max(frontY - p.y, p.y + 0.02));
  float spineA = fillw(dSpine, 0.14) * 0.72;
  float climbing = smoothstep(0.02, 0.15, cl) * (1.0 - smoothstep(0.92, 1.0, cl)) * dr;
  float dMeniscus = length(p - vec2(0.0, frontY)) - max(slitDraw * 1.4, 1.0 * PIXEL * S);
  float menA = max(fillw(dMeniscus, 0.16), (1.0 - S) * EDGE * 0.85 * halo(max(dMeniscus, 0.0), 0.095)) * climbing;

  float on = step(mix(1e-4, 0.65 * px, S), slitW * op);
  float fadeM = mix(dr, 1.0, S);
  vec3 slitC = mix(c0, c2, 0.28);
  vec4 col = vec4(slitC, clamp(max(holeA, slitA) * fadeM, 0.0, 1.0) * on);
  col = jibSlitOver(vec4(mix(c0, c1, 0.72), clamp(spineA * fadeM, 0.0, 1.0) * on), col);
  col = jibSlitOver(vec4(mix(c0, c1, 0.85), clamp(menA, 0.0, 1.0) * on), col);
  return col;
}`,
});

/** Glossy wet ink bead gathering at the tip of the steel nib before the stroke draws out. */
export const nibTipBead = defineShape({
  name: 'nib-tip-bead',
  about: 'A plump glistening teardrop bead of ink gathering at the nib point with a bright liquid specular crescent.',
  params: {
    swell: 1,
    solid: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float sw = clamp(p_swell, 0.0, 1.0);
  if (sw < 0.02) return vec4(c0, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Teardrop-shaped ink bead hanging right from the nib tip (slightly elongated downward).
  float rBase = 0.56 * sw;
  float rDraw = max(rBase, 1.1 * PIXEL * S);
  float on = step(mix(1e-4, 0.75 * px, S), rBase);
  vec2 q = uv;
  // Taper the top slightly into a teardrop neck meeting the nib tines.
  float pinch = 1.0 + 0.26 * clamp(q.y / max(rDraw, 1e-4), -0.5, 1.0);
  float d = (length(vec2(q.x * pinch, q.y * 0.88)) - rDraw) * 0.9;

  float bodyA = max(fillw(d, 0.22), (1.0 - S) * EDGE * 0.62 * halo(max(d, 0.0), 0.28 * sw + 0.04)) * on;
  if (bodyA < 0.002) return vec4(c0, 0.0);

  // Rich glossy ink shading: deeper c2 bottom -> vivid c0 body -> crisp c1 specular crescent upper-left!
  float shade = smoothstep(-rDraw, rDraw, q.y * 0.7 - q.x * 0.5);
  vec3 col = mix(c2, c0, 0.45 + 0.55 * shade);
  float dSpec = length(q - vec2(-rDraw * 0.3, rDraw * 0.28)) - max(rDraw * 0.24, 0.75 * PIXEL * S);
  float spec = fillw(dSpec, 0.16);
  col = mix(col, c1, spec * 0.92);

  float inkD = d * max(1.0, 0.14 / max(rDraw, 1e-4));
  return vec4(inked(col, inkD), clamp(bodyA, 0.0, 1.0));
}`,
});
