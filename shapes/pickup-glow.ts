// Gentle floor-column glow and sweeping highlight glint shapes for world pickup markers.
import { defineShape } from '../core/define.ts';

/**
 * A short, soft column of light rising above a pickup and fading smoothly at its top.
 * Soft themes draw a silky wide tapered glow wrapping the floor ring; flat themes draw three staggered,
 * rising shimmer wisps with crisp solid fill and zero grey smudge or checkerboard dither.
 * c0 is the main glow colour, c1 the brighter inner highlight.
 */
export const pickupColumn = defineShape({
  name: 'pickup-column',
  about: 'A short gentle column of rising light above an item, fading cleanly at its top.',
  params: {
    width: 0.72,
    strength: 0.75,
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float edgeMask = (1.0 - smoothstep(0.84, 0.97, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.97, abs(uv.y)));
  // Vertical coordinate h: 0 at the floor ring (-0.84), 1 near the top (+0.84).
  float h = clamp((uv.y + 0.84) / 1.68, 0.0, 1.0);
  float baseFade = smoothstep(0.0, 0.34, h);
  float topFade = 1.0 - smoothstep(0.18, 0.98, h);
  float vertSoft = baseFade * topFade * topFade;

  // Soft-theme silky tapered light column rising cleanly from the floor ring and fading out at its top.
  float halfW = max(p_width * mix(1.0, 0.56, h), 0.08);
  float xNorm = abs(uv.x) / halfW;
  float horiz = pow(clamp(1.0 - xNorm, 0.0, 1.0), 1.35);
  float shimmer = 0.86 + 0.14 * sin(h * 6.2831853 - p_phase * 6.2831853);
  float softA = horiz * vertSoft * shimmer * p_strength;
  vec3 softRgb = mix(c0, c1, clamp(horiz * (1.0 - h * 0.45) * 0.78, 0.0, 1.0));

  // Flat-theme staggered rising shimmer streaks: three slim tapered wisps rising cleanly above the floor ring.
  float px = max(PIXEL, 0.008);
  float s0 = fract(PLAY * 11.3) * 6.2831853;
  float wave1 = 0.5 + 0.5 * sin(p_phase * 6.2831853 + s0);
  float wave2 = 0.5 + 0.5 * sin(p_phase * 6.2831853 + s0 + 2.094);
  float wave3 = 0.5 + 0.5 * sin(p_phase * 6.2831853 + s0 + 4.188);

  float y1a = 0.14 + 0.10 * wave1;
  float y1b = 0.78 + 0.16 * wave1;
  float y2a = 0.08 + 0.12 * wave2;
  float y2b = 0.60 + 0.18 * wave2;
  float y3a = 0.18 + 0.12 * wave3;
  float y3b = 0.68 + 0.16 * wave3;

  float t1 = clamp((h - y1a) / max(y1b - y1a, 0.05), 0.0, 1.0);
  float t2 = clamp((h - y2a) / max(y2b - y2a, 0.05), 0.0, 1.0);
  float t3 = clamp((h - y3a) / max(y3b - y3a, 0.05), 0.0, 1.0);

  float w1 = max(0.052 * p_width * sin(t1 * 3.14159265), px * 0.55);
  float w2 = max(0.044 * p_width * sin(t2 * 3.14159265), px * 0.55);
  float w3 = max(0.044 * p_width * sin(t3 * 3.14159265), px * 0.55);

  float d1 = max(abs(uv.x) - w1, max(y1a - h, h - y1b));
  float d2 = max(abs(uv.x + p_width * 0.48) - w2, max(y2a - h, h - y2b));
  float d3 = max(abs(uv.x - p_width * 0.48) - w3, max(y3a - h, h - y3b));
  float dRib = min(d1, min(d2, d3));
  float flatA = fill(dRib * 2.4) * step(0.1, p_strength);
  vec3 flatRgb = mix(c0, c1, clamp((1.0 - h) * 0.95 + 0.12, 0.0, 1.0));

  float useSoft = smoothstep(0.15, 0.35, EDGE);
  float a = mix(flatA, softA, useSoft) * edgeMask;
  vec3 rgb = mix(flatRgb, softRgb, useSoft);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});

/**
 * A sleek four-point highlight glint that sweeps diagonally across an item once per loop.
 * Drive `sweep` from -1 to +1 and `scale` 0 -> 1 -> 0 so it enters and leaves cleanly with zero ghost.
 */
export const pickupGlint = defineShape({
  name: 'pickup-glint',
  about: 'A sleek four-point highlight glint that sweeps diagonally across a pickup once per loop.',
  params: {
    sweep: 0,
    scale: 1,
    bloom: 1,
  },
  glsl: `float glintArm(vec2 p, float len, float halfW) {
  float x = abs(p.x);
  float y = abs(p.y);
  float l = max(len, 1e-4);
  float w = max(halfW, 1e-4);
  vec2 e = vec2(l, -w);
  vec2 q = vec2(x, y - w);
  float t = clamp(dot(q, e) / max(dot(e, e), 1e-6), 0.0, 1.0);
  vec2 c = vec2(0.0, w) + e * t;
  float d = length(vec2(x, y) - c);
  float inside = (x / l + y / w) <= 1.0 ? -1.0 : 1.0;
  return d * inside;
}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.006);
  float edgeMask = 1.0 - smoothstep(0.84, 0.97, max(abs(uv.x), abs(uv.y)));
  float sc = max(p_scale, 0.0);
  float vis = step(0.03, sc);

  // Move the glint smoothly diagonally across the item (-0.48,-0.22) -> (+0.48,+0.28).
  vec2 center = vec2(p_sweep * 0.48, p_sweep * 0.25);
  vec2 q = uv - center;

  // Delicate, razor-sharp four-point star with pinpoint core.
  float armH = 0.54 * sc;
  float armV = 0.44 * sc;
  float armW = max(0.048 * sc, px * 0.62);
  float d = min(glintArm(q, armH, armW), glintArm(q.yx, armV, armW));
  d = min(d, length(q) - 0.065 * sc);

  float body = fill(d * 2.1) * vis * edgeMask;
  float hot = fill((d + armW * 0.28) * 2.4) * vis * edgeMask;
  float glowA = EDGE * p_bloom * 0.58 * halo(max(d, 0.0), 0.14 * sc + 0.02) * vis * edgeMask;

  float a = max(body, glowA);
  vec3 fillRgb = mix(c0, c1, clamp(hot / max(body, 1e-4), 0.0, 1.0));
  vec3 rgb = mix(c0, fillRgb, clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});
