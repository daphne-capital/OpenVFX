// Shapes for portal.ring-gate: the standing upright ring frame, the rippling liquid surface, and the opening +x bulge.
import { defineShape } from '../core/define.ts';

/** Exact 3-iteration Newton signed distance to an ellipse of semi-axes ab (negative inside, positive outside). */
const ELLIPSE_GLSL = `
float sdEllipse(vec2 uv, vec2 ab) {
  vec2 p = abs(uv);
  float t = atan(p.y * ab.x, p.x * ab.y);
  for (int i = 0; i < 3; i++) {
    float c = cos(t), s = sin(t);
    vec2 e = ab * vec2(c, s);
    vec2 d = vec2(-ab.x * s, ab.y * c);
    vec2 r = e - p;
    float num = dot(r, d);
    float den = dot(d, d) - dot(r, e);
    t = clamp(t - num / max(den, 1e-4), 0.0, 1.5707963);
  }
  vec2 q = ab * vec2(cos(t), sin(t));
  float dist = length(p - q);
  vec2 n = p / max(ab, vec2(1e-4));
  return dot(n, n) < 1.0 ? -dist : dist;
}`;

/**
 * The standing upright ring frame with architectural rim accents and travelling highlights.
 * c0: main ring colour (primary), c1: bright rim glint (core), c2: deeper frame shade (secondary).
 */
export const gateFrame = defineShape({
  name: 'gate-frame',
  about: 'A thin upright ring frame with subtle segment marks and glints running smoothly around the rim.',
  params: {
    radius: 0.78,
    tilt: 0.65,
    width: 0.055,
    /** Whole glint turns per period U; 0 holds still in reduced motion. */
    glint: 1,
    openTime: 0.16,
  },
  glsl: `${ELLIPSE_GLSL}
vec4 shape(vec2 uv) {
  if (p_width <= 0.002) return vec4(0.0);
  float intro = 1.0 - clamp(T / p_openTime, 0.0, 1.0);
  float radius = p_radius * (1.0 - 0.26 * intro * intro * intro);
  vec2 ab = vec2(max(0.12, radius * p_tilt), max(0.12, radius));
  float ed = sdEllipse(uv, ab);
  float hw = max(p_width * (0.5 - 0.1 * intro), PIXEL * 0.65);
  float d = abs(ed) - hw;
  float ang = atan(uv.y, uv.x / max(p_tilt, 0.2));
  float turns = floor(p_glint + 0.5);
  float phase = ang - 6.2831853 * (turns * U + PLAY);
  // Subtle architectural ring segments and crisp travelling rim glints.
  float seg = 0.84 + 0.16 * cos(ang * 8.0);
  float g1 = pow(max(0.0, 0.5 + 0.5 * cos(phase * 2.0)), 5.0);
  float g2 = pow(max(0.0, 0.5 + 0.5 * cos(phase * 3.0 + 1.9)), 7.0);
  float sheen = clamp(g1 * 0.9 + g2 * 0.6, 0.0, 1.0);

  if (EDGE > 0.2) {
    float core = fillw(d, 0.35);
    float inner = stroke(ed, hw * 0.48);
    float glow = EDGE * 0.58 * halo(max(d, 0.0), hw * 2.5 + 0.024);
    vec3 col = mix(c2, c0, 0.45 + 0.55 * seg);
    col = mix(col, c1, clamp(inner * 0.52 + sheen * 0.88, 0.0, 1.0));
    float a = clamp(max(core, glow * (0.65 + 0.35 * sheen)), 0.0, 1.0);
    return vec4(col, a);
  }

  float body = fillw(d, 0.3);
  float hi = step(0.45, sheen) * body;
  vec3 col = mix(c0 * (0.88 + 0.12 * seg), c1, clamp(hi * 0.92, 0.0, 1.0));
  return vec4(inked(col, d), body);
}`,
});

/**
 * The shimmering liquid sheet inside the standing ring frame.
 * Supports rim-inward fill over `fillTime` (1 -> 0) and organic outward concentric water ripples via `flow` cycles per period U.
 * c0: liquid body (primary), c1: shimmering specular crests (core), c2: deeper water troughs (secondary).
 */
export const gateSurface = defineShape({
  name: 'gate-surface',
  about: 'A rippling liquid-looking sheet of light inside an upright ring, catching specular highlights.',
  params: {
    radius: 0.76,
    tilt: 0.65,
    /** Inner empty hole fraction 0..1; animate 1 -> 0 to fill from the rim inward. */
    fillTime: 0.52,
    /** Ripple contrast and wave visibility, 0.15..2.2. */
    ripple: 1,
    /** Concentric ripple rings across the surface. */
    waves: 3,
    /** Whole outward ripple cycles per period U; 0 holds steady in reduced motion. */
    flow: 2,
  },
  glsl: `${ELLIPSE_GLSL}
vec4 shape(vec2 uv) {
  vec2 ab = vec2(max(0.1, p_radius * p_tilt), max(0.1, p_radius));
  float dOut = sdEllipse(uv, ab);
  float d = dOut;
  float opening = clamp(T / p_fillTime, 0.0, 1.0);
  float hole = pow(1.0 - clamp(opening / 0.54, 0.0, 1.0), 3.0);
  if (hole > 0.004) {
    float dHole = -sdEllipse(uv, ab * min(0.99, hole));
    d = max(dOut, dHole);
  }
  vec2 norm = uv / ab;
  float rn = length(norm);
  float ang = atan(norm.y, norm.x);
  float wCount = max(1.0, floor(p_waves + 0.5));
  float cycles = floor(p_flow + 0.5);
  float surge = sin(3.14159265 * clamp((opening - 0.35) / 0.65, 0.0, 1.0));
  float rip = clamp(p_ripple * (1.0 + 0.4 * surge), 0.0, 2.5);

  // Organic liquid surface wobble (exact integer cycles per U -> zero loop seam).
  float uPhase = 6.2831853 * cycles * U;
  float wobble = (0.048 * sin(ang * 3.0 + uPhase * 0.5 + PLAY * 6.2831853)
    + 0.032 * cos(ang * 5.0 - uPhase * 0.5 + PLAY * 12.56637)) * smoothstep(0.06, 0.6, rn) * min(rip, 1.4);
  float rWave = rn + wobble;

  // Outward-travelling ripples modulated by directional light-catching specular highlights (looks like liquid, not a target).
  float wavePhase = 6.2831853 * (rWave * wCount - cycles * U);
  float wave = 0.5 + 0.5 * cos(wavePhase);
  float crest = wave * wave * wave;
  float catchLight = 0.28 + 0.72 * pow(max(0.0, 0.5 + 0.5 * cos(ang * 2.0 - 1.15 + wobble * 7.0)), 1.6);
  float caustA = 0.5 + 0.5 * cos(ang * 3.0 + 6.2831853 * (rn * 1.6 - cycles * U) + PLAY * 6.2831853);
  float caustB = 0.5 + 0.5 * sin(ang * 5.0 - 6.2831853 * (rn * 2.1 - cycles * U) + PLAY * 12.56637);
  float shimmer = caustA * caustB * smoothstep(0.05, 0.85, rn);
  // Subtle depth gradient across the water mirror (slightly brighter top-right, deeper bottom-left).
  float slope = clamp(0.5 + 0.35 * norm.x + 0.28 * norm.y, 0.0, 1.0);
  // Bright meniscus along the advancing rim-inward fill edge.
  float fillEdge = hole > 0.004 ? exp(-pow(max(0.0, rn - hole) / 0.11, 2.0)) : 0.0;
  float rimMeniscus = smoothstep(0.76, 0.99, rn);

  if (EDGE > 0.2) {
    float mask = fillw(d, 0.45);
    float bodyShade = 0.28 + 0.42 * slope + 0.22 * wave * min(rip, 1.3) + 0.16 * (1.0 - rn);
    vec3 col = mix(c2, c0, clamp(bodyShade, 0.0, 1.0));
    float hi = clamp((crest * catchLight * 0.5 + shimmer * 0.62) * rip + rimMeniscus * 0.28 + fillEdge * 0.78, 0.0, 0.9);
    col = mix(col, c1, hi);
    float a = mask * clamp(0.68 + 0.2 * crest * catchLight * min(rip, 1.5) + 0.16 * rimMeniscus + 0.24 * fillEdge, 0.0, 0.94);
    return vec4(col, a);
  }

  // Flat & pixel themes: cel-shaded liquid mirror with curved highlight crescents breaking along the specular angle.
  float mask = fillw(d, 0.35);
  float arc = crest * (0.45 + 0.75 * catchLight);
  float band = step(0.78 - 0.14 * min(rip, 1.6), arc) * smoothstep(0.1, 0.9, rn);
  float glint = step(0.62, shimmer * rip) * (1.0 - rimMeniscus);
  float deep = smoothstep(0.45, 0.98, rn) * (1.0 - 0.45 * slope);
  vec3 col = mix(c0, c2, deep * 0.55);
  col = mix(col, c1, clamp(max(max(band * 0.88, glint * 0.92), fillEdge * 0.92), 0.0, 1.0));
  return vec4(col, mask);
}`,
});

/**
 * The opening liquid bulge that surges outward along +x from the ring plane and pulls smoothly back in.
 * Uses a smooth rounded teardrop/ellipsoid SDF anchored inside the ring so both nose and base stay organic.
 * c0: liquid body (primary), c1: bright surge crest (core), c2: deep side shadow (secondary).
 */
export const gateBulge = defineShape({
  name: 'gate-bulge',
  about: 'A shimmering liquid dome that surges outward along +x from the ring surface and settles back.',
  params: {
    /** Extension along +x, 0..1. */
    reach: 0,
    /** Half-height of the bulge inside the quad, 0..0.75. */
    height: 0.58,
    /** Ripple highlight strength. */
    ripple: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float reach = clamp(p_reach, 0.0, 1.0);
  if (reach <= 0.04) return vec4(0.0);
  // Ellipsoidal liquid dome centred at x = -0.66 + rx, extending smoothly rightward to -0.66 + 2*rx.
  float baseX = -0.66;
  float rx = max(0.06, 0.74 * reach);
  float ry = p_height * (0.35 + 0.65 * sqrt(reach));
  vec2 q = vec2(uv.x - (baseX + rx * 0.55), uv.y);
  // Pinch slightly toward the tip so it reads as an organic surging water plume rather than a stiff pill.
  float s = clamp((uv.x - baseX) / max(0.08, 1.48 * reach), 0.0, 1.0);
  float taper = 1.0 - 0.28 * s;
  vec2 ell = vec2(q.x / max(0.05, rx * 0.92), q.y / max(0.05, ry * taper));
  float len = length(ell);
  float d = (len - 1.0) * min(rx * 0.92, ry * taper);
  // Curve the rear cut softly with the ring contour so the bulge blends seamlessly out of the liquid plane.
  float yNorm = clamp(abs(uv.y) / max(0.08, ry), 0.0, 1.0);
  float curvedBase = baseX - 0.12 * (1.0 - yNorm * yNorm);
  float backCut = curvedBase - uv.x;
  d = max(d, backCut);

  float band = 0.5 + 0.5 * cos(6.2831853 * (s * 2.2 - U * 2.0));
  float nose = smoothstep(0.42, 0.95, s);
  float rip = clamp(p_ripple, 0.2, 2.0);
  float ridge = 1.0 - clamp(abs(uv.y) / max(0.05, ry * taper), 0.0, 1.0);

  if (EDGE > 0.2) {
    float mask = fillw(d, 0.45);
    float baseBlend = smoothstep(0.02, 0.34, s);
    vec3 col = mix(c2, c0, 0.35 + 0.65 * ridge);
    col = mix(col, c1, clamp((nose * 0.65 + band * band * 0.35 * rip) * (0.5 + 0.5 * ridge), 0.0, 0.92));
    float a = mask * baseBlend * clamp(0.35 + 0.55 * reach, 0.0, 0.88);
    return vec4(col, a);
  }

  float mask = fillw(d, 0.35) * step(0.08, reach);
  float hi = step(0.6, nose * 0.8 + band * 0.35 * ridge);
  vec3 col = mix(c0, c1, hi * 0.9);
  return vec4(inked(col, d), mask);
}`,
});
