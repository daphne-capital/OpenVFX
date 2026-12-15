// Confused status shapes: a hand-crafted question-mark glyph (that can flip upside down) and a seamless
// Archimedean dizzy spiral glyph. Every shape uses only theme colour roles (c0, c1, c2), keeps all motion periodic
// in U (0..1), tapers cleanly to 0 before the quad edge, and stays razor-solid on flat themes (EDGE <= 0.2).
import { defineShape } from '../core/define.ts';

/**
 * A bold question-mark glyph (`?`) with an open curved hook, tapered neck and round accent dot.
 * c0 is the main hook body (primary), c1 the bright core highlight (core), c2 the dot and rim glint (accent).
 * Animating `flip` from 0 to 1 tumbles the mark cleanly upside down.
 */
export const questionGlyph = defineShape({
  name: 'question-glyph',
  about: 'A bold question-mark glyph that can flip upside down, with a crisp outline on flat themes and soft glow on neon.',
  params: {
    scale: 0.85,
    thick: 0.14,
    flip: 0,
    bloom: 1,
  },
  glsl: `float qSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
float qArc(vec2 p, vec2 c, float r, float midAng, float halfAng) {
  vec2 q = rot2(midAng - 1.5707963) * (p - c);
  q.x = abs(q.x);
  vec2 sc = vec2(sin(halfAng), cos(halfAng));
  return (sc.y * q.x > sc.x * q.y) ? length(q - sc * r) : abs(length(q) - r);
}
vec4 shape(vec2 uv) {
  float sc = max(p_scale, 0.12);
  // Flip smoothly upside down (180 degrees) when p_flip moves from 0 to 1.
  vec2 q = rot2(p_flip * 3.14159265) * uv / sc;
  float px = max(PIXEL, 0.004) / sc;
  // Keep stroke thick enough for pixel art without closing up the hook opening.
  float th = clamp(max(p_thick, px * 0.95), 0.08, 0.175);

  // Open upper hook arc (left-top clockwise through top to right-lower), curving into neck and short stem.
  float dArc = qArc(q, vec2(0.0, 0.36), 0.37, 1.12, 1.52);
  float dNeck = qSeg(q, vec2(0.336, 0.205), vec2(0.02, 0.03));
  float dStem = qSeg(q, vec2(0.02, 0.03), vec2(0.0, -0.18));
  float dHook = (min(dArc, min(dNeck, dStem)) - th) * sc;
  float dDot = (length(q - vec2(0.0, -0.58)) - th * 1.16) * sc;
  float dAll = min(dHook, dDot);

  float edgeMask = 1.0 - smoothstep(0.86, 0.97, length(uv));
  float solidCov = fillw(dAll, 0.36) * edgeMask;
  float glowCov = EDGE * 0.60 * p_bloom * halo(max(dAll, 0.0), 0.15) * edgeMask;
  float cov = max(solidCov, glowCov);

  // Hook in c0 with bright c1 inner core ridge; bottom dot stands out vividly in c2 (accent).
  float isDot = smoothstep(-0.015, 0.015, dHook - dDot);
  float innerHot = smoothstep(-th * sc * 0.15, -th * sc * 0.72, dAll);
  vec3 baseCol = mix(c0, c2, isDot);
  vec3 litCol = mix(baseCol, c1, innerHot * (0.38 + 0.38 * EDGE));
  vec3 finalCol = inked(litCol, dAll * 1.65);

  float useSoft = step(0.2, EDGE);
  return vec4(finalCol, mix(solidCov, cov, useSoft));
}`,
});

/**
 * A seamless Archimedean dizzy spiral glyph (used both for orbiting swirls and the lazy overhead spiral).
 * c0 is the outer coil (primary or secondary), c1 the inner eye (accent or primary), c2 the hot centre glint (core).
 */
export const swirlGlyph = defineShape({
  name: 'swirl-glyph',
  about: 'A crisp Archimedean dizzy spiral glyph that turns seamlessly over U.',
  params: {
    scale: 0.85,
    turns: 1.75,
    thick: 0.105,
    spin: 1,
    phase: 0,
    bloom: 1,
  },
  glsl: `float sTurnDist(vec2 q, float b, float ang, float k, float thMin, float thMax) {
  float th = clamp(ang + 6.2831853 * k, thMin, thMax);
  vec2 pt = (b * th) * vec2(cos(th), sin(th));
  return length(q - pt);
}
vec4 shape(vec2 uv) {
  float sc = max(p_scale, 0.12);
  vec2 q = rot2(6.2831853 * (p_spin * U + p_phase)) * uv / sc;
  float px = max(PIXEL, 0.004) / sc;
  // Slightly open the coil count in pixel art so adjacent turns stay cleanly separated.
  float isPix = step(0.001, PIXEL);
  float turns = mix(max(1.2, p_turns), clamp(p_turns * 0.80, 1.15, 1.50), isPix);
  float th = clamp(max(p_thick, px * 0.92), 0.075, 0.155);

  float thMin = 0.42;
  float thMax = 6.2831853 * turns;
  float b = 0.82 / thMax;
  float r = length(q);
  float ang = atan(q.y, q.x);
  float maxK = ceil(turns);
  float kBase = floor((r / (6.2831853 * b) - ang / 6.2831853) + 0.5);
  float k0 = clamp(kBase, 0.0, maxK);
  float k1 = clamp(kBase - 1.0, 0.0, maxK);
  float k2 = clamp(kBase + 1.0, 0.0, maxK);

  float d0 = sTurnDist(q, b, ang, k0, thMin, thMax);
  float d1 = sTurnDist(q, b, ang, k1, thMin, thMax);
  float d2 = sTurnDist(q, b, ang, k2, thMin, thMax);
  float d = (min(d0, min(d1, d2)) - th) * sc;

  float edgeMask = 1.0 - smoothstep(0.86, 0.97, length(uv));
  float solidCov = fillw(d, 0.34) * edgeMask;
  float glowCov = EDGE * 0.55 * p_bloom * halo(max(d, 0.0), 0.14) * edgeMask;
  float cov = max(solidCov, glowCov);

  // Clean coil shading from c1 inner eye to c0 outer coil, with subtle c2 highlight.
  float radFrac = clamp(r / 0.82, 0.0, 1.0);
  float innerHot = smoothstep(-th * sc * 0.15, -th * sc * 0.65, d);
  vec3 coilCol = mix(c1, c0, smoothstep(0.22, 0.78, radFrac));
  coilCol = mix(coilCol, c2, innerHot * (0.30 + 0.36 * EDGE) * (1.0 - 0.5 * radFrac));
  vec3 finalCol = inked(coilCol, d * 1.85);

  float useSoft = step(0.2, EDGE);
  return vec4(finalCol, mix(solidCov, cov, useSoft));
}`,
});
