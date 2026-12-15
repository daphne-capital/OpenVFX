// Shapes for ui.milestone-badge-stars: a horizontal milestone rail, scalloped rosette star badges with a
// sweeping settle shine, and crisp per-badge pop flashes.
import { defineShape } from '../core/define.ts';

const BADGE_HELPERS = `
vec4 overBadge(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
// Exact signed distance to a crisp five-point star centred at origin, radius r, inner ratio rf.
float star5Sdf(vec2 p, float r, float rf) {
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-k1.x, k1.y);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / max(dot(ba, ba), 1e-4), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
`;

export const badgeRail = defineShape({
  name: 'badge-rail',
  about:
    'A sleek horizontal milestone rail with chamfered end caps and a left-to-right fill track: c0 rail body, c1 lit progress track, c2 end finials.',
  params: {
    fillFrac: 0.5,
    shine: 1,
    solid: 0,
  },
  thin: '',
  glsl: `${BADGE_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float edgeGuard = 1.0 - smoothstep(0.90, 0.99, max(abs(uv.x), abs(uv.y)));

  // Horizontal rail bar framed comfortably inside the quad.
  vec2 barQ = abs(uv) - vec2(0.84, 0.24);
  float dBar = length(max(barQ, 0.0)) + min(max(barQ.x, barQ.y), 0.0) - 0.06;

  // Decorative diamond end finials at both ends of the rail.
  vec2 capP = vec2(abs(uv.x) - 0.86, uv.y);
  float dCap = (abs(capP.x) * 1.4 + abs(capP.y) * 0.72) - 0.22;

  // Inner recessed progress groove running from left (-0.82) to right (+0.82).
  vec2 trkQ = abs(uv) - vec2(0.78, 0.09);
  float dTrk = length(max(trkQ, 0.0)) + min(max(trkQ.x, trkQ.y), 0.0) - 0.025;
  float xNorm = clamp((uv.x + 0.80) / 1.60, 0.0, 1.0);
  float litMask = 1.0 - smoothstep(p_fillFrac - 0.06, p_fillFrac + 0.02, xNorm);

  float barA = max(fill(dBar), (1.0 - S) * EDGE * 0.35 * halo(max(dBar, 0.0), 0.09)) * edgeGuard;
  float capA = fill(dCap) * edgeGuard;
  float trkA = fill(dTrk) * edgeGuard;

  // Base rail body in c0 (secondary) with bevel shading.
  float bevel = smoothstep(-0.24, 0.22, uv.y);
  vec3 barCol = mix(c0, c1, bevel * 0.22);
  vec4 col = vec4(inked(barCol, dBar), clamp(barA * mix(0.88, 1.0, S), 0.0, 1.0));

  // Lit progress track in c1 (primary) + bright crest toward c2 (accent).
  vec3 trkCol = mix(c0, mix(c1, c2, 0.32 * clamp(p_shine, 0.3, 1.8)), litMask);
  col = overBadge(vec4(trkCol, clamp(trkA * (0.45 + 0.55 * litMask), 0.0, 1.0)), col);

  // Chamfered end-cap finials in c2 (accent) so the rail reads as a crafted UI bar.
  vec3 capCol = mix(c2, c1, 0.28 * bevel);
  col = overBadge(vec4(inked(capCol, dCap), capA), col);

  // Keep a crisp minimum pixel thickness.
  float keep = step(0.0, px);
  return vec4(col.rgb, clamp(col.a * keep, 0.0, 1.0));
}`,
});

export const badgeTailsRow = defineShape({
  name: 'badge-tails-row',
  about:
    'A horizontal row of 3 to 7 pairs of V-notched award ribbon tails hanging beneath the milestone rosette badges: c0 tail body, c1 centre stripe, c2 trim edge.',
  params: {
    count: 5,
    progress: 1,
    scale: 1,
    solid: 0,
    fadeOut: 1,
  },
  thin: '',
  glsl: `${BADGE_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float edgeGuard = 1.0 - smoothstep(0.92, 0.99, max(abs(uv.x), abs(uv.y)));
  float n = clamp(floor(p_count + 0.5), 3.0, 7.0);
  float shrink = clamp(p_fadeOut, 0.0, 1.0);
  float sc = clamp(p_scale, 0.4, 1.8) * mix(0.25, 1.0, shrink);
  float show = mix(shrink, step(0.22, shrink), S);

  vec4 col = vec4(0.0);
  // Fixed 7-slot loop (within the 8-step GLSL rule) draws all badge ribbon tails in a single draw item.
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float on = step(fi, n - 0.5);
    float frac = fi / max(n - 1.0, 1.0);
    float cx = mix(-0.78, 0.78, frac);
    float popped = smoothstep(fi - 0.15, fi + 0.35, p_progress * max(n - 1.0, 1.0) + 0.35);
    float s = max(0.001, popped * sc);

    // Local badge coordinates scaled isotropically inside the wide row quad (aspect ~ 3.2 : 1).
    vec2 lp = vec2((uv.x - cx) * 3.1 / s, (uv.y + 0.12) / s);
    vec2 tl = rot2(-0.26) * (lp - vec2(-0.22, -0.30));
    vec2 tr = rot2(0.26) * (lp - vec2(0.22, -0.30));
    float dTailL = max(max(abs(tl.x) - 0.17, abs(tl.y) - 0.38), (-0.22 - tl.y) - abs(tl.x) * 0.95);
    float dTailR = max(max(abs(tr.x) - 0.17, abs(tr.y) - 0.38), (-0.22 - tr.y) - abs(tr.x) * 0.95);
    float dTails = min(dTailL, dTailR);

    float tailsA = max(fill(dTails), (1.0 - S) * EDGE * 0.28 * halo(max(dTails, 0.0), 0.08)) * on * step(0.08, popped) * edgeGuard;
    float stripeL = step(abs(tl.x), 0.04);
    float stripeR = step(abs(tr.x), 0.04);
    vec3 tailCol = mix(c0, c1, clamp(max(stripeL, stripeR) * 0.42, 0.0, 0.48));
    col = overBadge(vec4(inked(tailCol, dTails), clamp(tailsA * mix(0.94, 1.0, S) * show, 0.0, 1.0)), col);
  }
  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});

export const rosetteStarBadge = defineShape({
  name: 'rosette-star-badge',
  about:
    'A scalloped award rosette medallion holding a sculpted five-point star and sweeping settle shine: c0 star gold, c1 cream inner star and glint, c2 rosette pleats.',
  params: {
    rosette: 1,
    shineAt: -1,
    shineStrength: 1,
    solid: 0,
    flash: 0,
  },
  thin: '',
  glsl: `${BADGE_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float edgeGuard = 1.0 - smoothstep(0.90, 0.99, max(abs(uv.x), abs(uv.y)));

  // Medallion sits slightly above centre so twin award ribbon tails hang gracefully beneath it.
  vec2 cp = uv - vec2(0.0, 0.14);

  // Scalloped 10-pleat rosette medallion behind the star.
  float r = length(cp);
  float ang = atan(cp.y, cp.x);
  float rosR = clamp(0.46 + 0.15 * p_rosette, 0.44, 0.66);
  float pleat = 0.042 * cos(ang * 10.0);
  float dRos = r - (rosR + pleat);
  float dInnerRing = abs(r - rosR * 0.78) - max(0.032, 0.85 * px);

  // Bold, razor-crisp upright five-point star centred inside the rosette.
  vec2 sp = vec2(cp.x, -cp.y);
  float starR = 0.54;
  float dStar = star5Sdf(sp, starR, 0.41);
  float dCore = star5Sdf(sp, starR * 0.44, 0.41);

  // Diagonal settle shine band sweeping smoothly across the badge face.
  float diag = (cp.x * 0.72 + cp.y * 0.69);
  float band = 1.0 - smoothstep(0.0, 0.24, abs(diag - p_shineAt));
  float glint = band * clamp(p_shineStrength, 0.0, 1.8) * step(-0.9, p_shineAt) * step(p_shineAt, 1.2);

  float rosA = max(fill(dRos), (1.0 - S) * EDGE * 0.38 * halo(max(dRos, 0.0), 0.09)) * edgeGuard;
  float ringA = fill(dInnerRing) * edgeGuard;
  float starA = max(fill(dStar), (1.0 - S) * EDGE * 0.48 * halo(max(dStar, 0.0), 0.08)) * edgeGuard;
  float coreA = fill(dCore) * edgeGuard;

  // Layer 1: scalloped rosette pleats in c2 (accent) with radial pleat contrast.
  float pleatShade = 0.5 + 0.5 * cos(ang * 10.0);
  vec3 rosCol = mix(c2, c0, pleatShade * 0.24 + ringA * 0.5);
  vec4 col = vec4(inked(rosCol, dRos), clamp(rosA * mix(0.94, 1.0, S), 0.0, 1.0));

  // Layer 2: sculpted five-point star in c0 (primary) with radial facet sheen.
  float facet = smoothstep(-0.32, 0.42, cp.y - cp.x * 0.35);
  vec3 starCol = mix(c0, c1, facet * 0.28 + clamp(p_flash, 0.0, 1.0) * 0.72);
  col = overBadge(vec4(inked(starCol, dStar), clamp(starA, 0.0, 1.0)), col);

  // Layer 3: crisp cream inner star facet in c1 (core) + sweeping settle shine highlight.
  vec3 coreCol = mix(c0, c1, 0.8);
  col = overBadge(vec4(coreCol, clamp(coreA * mix(0.9, 1.0, S), 0.0, 1.0)), col);

  // Sweeping glint over the rosette & star.
  float glintA = glint * max(rosA, starA) * mix(0.74, 0.88, S);
  col = overBadge(vec4(c1, clamp(glintA, 0.0, 1.0)), col);

  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});

export const starPopFlash = defineShape({
  name: 'star-pop-flash',
  about:
    'A crisp arrival flash combining an expanding ring and four-point starburst rays: c0 ring, c1 hot centre, c2 outer rays.',
  params: {
    radius: 0.45,
    width: 0.14,
    ray: 0.65,
    solid: 0,
  },
  thin: 'width',
  glsl: `${BADGE_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = max(p_width, mix(1e-4, 0.9 * px, S));
  float on = step(mix(0.002, max(0.028, 0.9 * px), S), p_width);
  float edgeGuard = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));

  float r = length(uv);
  float dRing = abs(r - p_radius) - w * 0.5;
  float ringA = max(fill(dRing), (1.0 - S) * EDGE * 0.65 * halo(max(dRing, 0.0), w * 1.8 + 0.025)) * on * edgeGuard;

  // Four-point crisp starburst rays bursting out as the star snaps in.
  vec2 aq = abs(uv);
  float crossD = min(max(aq.x - p_ray * 0.9, aq.y - w * 0.42), max(aq.y - p_ray * 0.9, aq.x - w * 0.42));
  float rayA = max(fill(crossD), (1.0 - S) * EDGE * 0.55 * halo(max(crossD, 0.0), w * 1.5 + 0.02)) * on * step(0.06, p_ray) * edgeGuard;

  vec4 col = vec4(mix(c0, c1, 0.45), clamp(ringA, 0.0, 1.0));
  col = overBadge(vec4(mix(c2, c1, 0.65), clamp(rayA * mix(0.9, 1.0, S), 0.0, 1.0)), col);
  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});
