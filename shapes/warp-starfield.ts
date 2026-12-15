// Shapes for cosmic.warp-starfield: the edge tunnel tint (fx.post) and the vanishing-point glow (fx.shape).
import { defineShape } from '../core/define.ts';

/**
 * Faint radial hyperspace tunnel tint gathering around the view edges as warp speed approaches 1.
 * Drawn with fx.post (anchored: true) so it stays smooth in every theme, including pixel art.
 * c0: deep edge tint (secondary), c1: luminous inner band and sheen (primary).
 */
export const warpTunnel = defineShape({
  name: 'warp-tunnel',
  about: 'A faint radial hyperspace tunnel tint around the view edges, centred on the vanishing point.',
  params: {
    cx: 0,
    cy: 0,
    span: 5.5,
    strength: 0.75,
    warp: 0.85,
    calm: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float uScale = max(UNIT, 1e-4);
  vec2 vp = vec2(p_cx, p_cy) * uScale;
  vec2 d = (uv - ANCHOR) * vec2(ASPECT, 1.0) - vp;
  float fieldR = length(d) / max(p_span * uScale, 0.2);
  float screenR = length(d);
  float r = mix(screenR, fieldR, 0.5);
  float speedMask = smoothstep(0.28, 1.0, p_warp);
  float inner = mix(0.76, 0.62, EDGE);
  float rim = smoothstep(inner, 1.4, r);
  float ang = atan(d.y, d.x);
  float bandA = 0.5 + 0.5 * sin(ang * 12.0 + PLAY * 6.2831853);
  float bandB = 0.5 + 0.5 * sin(ang * 23.0 - PLAY * 12.56637);
  float pulse = 1.0 + 0.04 * (1.0 - p_calm) * cos(6.2831853 * U);
  float sheen = mix(1.0, 0.84 + 0.28 * bandA * bandB, EDGE * (1.0 - p_calm) * speedMask);
  vec3 col = mix(c0, c1, mix(0.55, smoothstep(0.65, 1.35, r) * (0.45 + 0.35 * bandA), EDGE));
  float weight = mix(0.16, 0.42, EDGE);
  float a = clamp(rim * sheen * pulse * p_strength * speedMask * weight, 0.0, 0.46);
  return vec4(col, a);
}`,
});

/**
 * Soft vanishing-point glow at the warp centre: a luminous bloom with faint starlight rays on soft themes,
 * and a crisp inked 4-point star beacon on flat and pixel themes. Fades cleanly to 0 before the quad border.
 * c0: outer halo (secondary), c1: main glow/body (primary), c2: hot centre (core).
 */
export const warpCore = defineShape({
  name: 'warp-core',
  about: 'A soft glowing vanishing point on glowing themes, or a crisp 4-point focal star on flat themes.',
  params: {
    warp: 0.85,
    calm: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float speedMask = smoothstep(0.05, 1.0, p_warp);
  if (EDGE > 0.2) {
    float breathe = 1.0 + 0.05 * (1.0 - p_calm) * cos(6.2831853 * U);
    float outer = clamp(1.0 - r / 0.88, 0.0, 1.0);
    outer = outer * outer * outer;
    float mid = clamp(1.0 - r / (0.54 * breathe), 0.0, 1.0);
    mid = mid * mid * (3.0 - 2.0 * mid);
    float hot = clamp(1.0 - r / 0.2, 0.0, 1.0);
    hot = hot * hot;
    float spoke = abs(cos(ang * 2.0 + PLAY * 3.14159265));
    float ray = spoke * spoke * spoke * spoke * clamp(1.0 - r / 0.84, 0.0, 1.0);
    ray = ray * ray;
    vec3 col = mix(c0, c1, clamp(mid * 0.85 + outer * 0.35, 0.0, 1.0));
    col = mix(col, c2, clamp(hot * 0.82 + ray * 0.3, 0.0, 1.0));
    float a = clamp((outer * 0.46 + mid * 0.46 + hot * 0.32 + ray * 0.22 * speedMask) * (0.28 + 0.72 * speedMask), 0.0, 0.9);
    return vec4(col, a);
  }
  vec2 q = abs(uv);
  float sr = 0.68 * (0.62 + 0.38 * speedMask);
  float e = sqrt(q.x) + sqrt(q.y);
  float sd = (e * e - sr) * 0.5;
  float body = fillw(sd, 0.6);
  float hotD = r - sr * 0.34;
  float hot = fillw(hotD, 0.35);
  vec3 col = mix(inked(c1, sd), c2, hot);
  return vec4(col, body);
}`,
});
