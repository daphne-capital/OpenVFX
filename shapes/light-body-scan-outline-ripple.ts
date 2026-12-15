// Shapes for light.body-scan-outline-ripple: a serene abstract standing glass figure whose edge is traced
// from the crown around its silhouette, then softens into a steady luminous outline with a gentle ripple.
import { defineShape } from '../core/define.ts';

/** Translucent frosted-glass standing figure interior with steady luminous outline once the trace closes. */
export const glassFigureBody = defineShape({
  name: 'glass-figure-body',
  about: 'An abstract standing glass silhouette with frosted interior depth and a calm steady edge outline.',
  params: {
    stroke: 0.045,
    outlineOn: 0.0,
    glow: 1.0,
    widthScale: 1.0,
  },
  glsl: `
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdBoxR(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + vec2(r);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

float sdFigure(vec2 p, float ws) {
  vec2 q = vec2(p.x / max(ws, 0.5), p.y);
  float dHead = length(q - vec2(0.0, 0.58)) - 0.21;
  float ty = clamp((q.y + 0.78) / 1.08, 0.0, 1.0);
  float halfW = mix(0.25, 0.37, smoothstep(0.0, 0.80, ty)) * (1.0 - 0.10 * smoothstep(0.84, 1.0, ty));
  float dTorso = sdBoxR(q - vec2(0.0, -0.22), vec2(halfW, 0.58), 0.14);
  return smin(dHead, dTorso, 0.12) * min(ws, 1.0);
}

vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float ws = clamp(p_widthScale, 0.65, 1.40);
  float d = sdFigure(p, ws);

  float bodyMask = fillw(d, 0.34);
  float outOn = clamp(p_outlineOn, 0.0, 1.0);
  float sw = clamp(p_stroke, 0.018, 0.12);
  float gl = clamp(p_glow, 0.25, 1.85);

  // Frosted glass internal fresnel shading: brighter near the inner bevel rim, serene translucent core inside.
  float innerRim = smoothstep(-0.24, -0.02, d) * bodyMask;
  float verticalGrad = clamp(0.50 + 0.45 * p.y, 0.0, 1.0);
  float sideSheen = clamp(0.55 - 0.45 * p.x, 0.0, 1.0);

  // Steady softened outline around the entire figure edge (brightens cleanly as the trace completes at the crown).
  float dEdge = abs(d) - sw * 0.5;
  float edgeLine = fillw(dEdge, 0.28) * (0.28 + 0.72 * outOn);

  // Subtle glass interior in vivid c1 (secondary), steady edge in c0 (primary), silver rim glint in c2 (core).
  vec3 glassCol = mix(c1 * (0.64 + 0.30 * verticalGrad), mix(c1, c0, 0.48), innerRim * (0.48 + 0.35 * sideSheen));
  glassCol = mix(glassCol, c2, pow(innerRim, 2.2) * sideSheen * (0.28 + 0.34 * outOn));

  vec3 outlineCol = mix(c0, c2, 0.42 + 0.25 * verticalGrad);
  float fillAlpha = EDGE < 0.2 ? (bodyMask * 0.92) : (bodyMask * (0.48 + 0.22 * innerRim + 0.14 * outOn));

  float haloA = EDGE * 0.30 * gl * (0.30 + 0.70 * outOn) * halo(max(dEdge, 0.0), sw * 2.2 + 0.04)
    * (1.0 - smoothstep(0.84, 0.99, abs(uv.x)))
    * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));

  float a = max(fillAlpha, max(edgeLine * 0.96, haloA));
  vec3 col = mix(glassCol, outlineCol, clamp(edgeLine / max(a, 1e-4), 0.0, 1.0));
  if (EDGE < 0.2) {
    col = mix(glassCol, outlineCol, step(0.35, edgeLine));
    col = inked(col, min(d, dEdge));
    a = max(bodyMask, edgeLine);
  }
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});

/** Expanding calm outline echo ripple that peels softly outward from the standing figure once the trace locks. */
export const glassFigureRipple = defineShape({
  name: 'glass-figure-ripple',
  about: 'A serene concentric outline ripple expanding gently around the standing figure when the trace completes.',
  params: {
    expand: 0.08,
    width: 0.045,
    fade: 1.0,
    glow: 1.0,
    widthScale: 1.0,
  },
  glsl: `
float sminR(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdBoxRR(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + vec2(r);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

float sdFigureR(vec2 p, float ws) {
  vec2 q = vec2(p.x / max(ws, 0.5), p.y);
  float dHead = length(q - vec2(0.0, 0.58)) - 0.21;
  float ty = clamp((q.y + 0.78) / 1.08, 0.0, 1.0);
  float halfW = mix(0.25, 0.37, smoothstep(0.0, 0.80, ty)) * (1.0 - 0.10 * smoothstep(0.84, 1.0, ty));
  float dTorso = sdBoxRR(q - vec2(0.0, -0.22), vec2(halfW, 0.58), 0.14);
  return sminR(dHead, dTorso, 0.12) * min(ws, 1.0);
}

vec4 shape(vec2 uv) {
  float fd = clamp(p_fade, 0.0, 1.0);
  if (fd <= 0.01) return vec4(0.0);

  // Quad is 1.38x larger than the figure quad so expanding ripples never clip at top/bottom quad edges.
  vec2 p = vec2(uv.x * ASPECT, uv.y) * 1.38;
  float ws = clamp(p_widthScale, 0.65, 1.40);
  float d = sdFigureR(p, ws);

  // Two gentle staggered outline ripples expanding outward from the figure contour.
  float minW = EDGE < 0.2 ? max(0.024, PIXEL * 1.5) : 0.014;
  float w = max(minW, clamp(p_width, 0.015, 0.11) * (EDGE < 0.2 ? (0.45 + 0.55 * fd) : 1.0));
  if (EDGE < 0.2 && fd < 0.26) return vec4(0.0);
  float dRip1 = abs(d - p_expand) - w * 0.5;
  float dRip2 = abs(d - p_expand * 0.52) - w * 0.42;
  float dMin = min(dRip1, dRip2);

  float r1 = fillw(dRip1, 0.26);
  float r2 = fillw(dRip2, 0.26) * 0.78;
  float edgeMask = max(r1, r2);

  float gl = clamp(p_glow, 0.25, 1.85);
  float quadFade = (1.0 - smoothstep(0.84, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));
  float haloA = EDGE * 0.42 * gl * halo(max(dMin, 0.0), w * 2.4 + 0.04) * quadFade;

  // Vivid c0 (accent) on outer ripple, c1 (primary) on inner ripple, c2 (core) bright sheen.
  vec3 col = mix(c1, c0, smoothstep(0.0, max(p_expand, 0.05), d));
  col = mix(col, c2, 0.30 * fd);

  float a = max(edgeMask * quadFade, haloA) * (EDGE < 0.2 ? 1.0 : fd);
  if (EDGE < 0.2) {
    col = mix(c1, c0, step(p_expand * 0.72, d));
  }
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});

/** Crisp luminous bead/star gliding at the leading tip of the outline trace and blooming at crown closure. */
export const scanCrownTip = defineShape({
  name: 'scan-crown-tip',
  about: 'A luminous silver pinpoint star riding the leading tip of the contour trace and blooming at the crown.',
  params: {
    flare: 0.0,
    glow: 1.0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float r = length(uv);
  if (r > 0.98) return vec4(0.0);

  float fl = clamp(p_flare, 0.0, 1.0);
  float gl = clamp(p_glow, 0.25, 1.85);

  // Pinpoint orb core plus delicate four-ray cross flare that swells when the trace locks back at the crown.
  float dOrb = r - mix(0.28, 0.24, fl);
  float rayScale = mix(0.45, 0.90, fl);
  float dStar = min(
    length(vec2(uv.x / max(rayScale, 0.1), uv.y * 5.2)) - 0.22,
    length(vec2(uv.x * 5.2, uv.y / max(rayScale, 0.1))) - 0.22
  );
  float dAll = min(dOrb, dStar);
  float body = fillw(dAll, 0.24);

  float haloA = EDGE * 0.55 * gl * halo(max(dAll, 0.0), 0.20)
    * (1.0 - smoothstep(0.84, 0.99, abs(uv.x)))
    * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));

  vec3 col = mix(c0, mix(c1, c2, smoothstep(0.25, 0.80, r)), smoothstep(0.14, 0.65, r));
  if (EDGE < 0.2) {
    col = mix(c0, c1, step(0.26, r));
    col = inked(col, dAll);
  }
  return vec4(col, clamp(max(body, haloA), 0.0, 1.0));
}`,
});

/** Quiet glass-floor reflection pad beneath the standing figure's heels. */
export const scanFloorPad = defineShape({
  name: 'scan-floor-pad',
  about: 'A calm concentric light ring resting on the floor beneath the standing figure.',
  params: {
    ring: 0.72,
    glow: 1.0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float r = length(uv);
  float outer = clamp(p_ring, 0.35, 0.88);
  float dDisc = r - outer;
  float dRing = abs(r - outer * 0.88) - 0.055;
  float discMask = fillw(dDisc, 0.38);
  float ringMask = fillw(dRing, 0.28);

  float gl = clamp(p_glow, 0.25, 1.85);
  float grad = 1.0 - clamp(r / max(outer, 0.1), 0.0, 1.0);
  vec3 col = mix(c0 * 0.76, c1, smoothstep(0.20, 0.85, grad));
  col = mix(col, c2, ringMask * 0.65);

  float haloA = EDGE * 0.30 * gl * halo(max(dRing, 0.0), 0.12)
    * (1.0 - smoothstep(0.84, 0.99, abs(uv.x)))
    * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));

  float baseA = EDGE < 0.2 ? max(discMask * 0.85, ringMask) : max(discMask * (0.28 + 0.24 * grad), max(ringMask * 0.88, haloA));
  if (EDGE < 0.2) {
    col = inked(col, dDisc);
  }
  return vec4(col, clamp(baseA, 0.0, 1.0));
}`,
});
