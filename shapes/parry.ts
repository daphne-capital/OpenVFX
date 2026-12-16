// Shapes for crisp martial deflection effects: crossed blade-clash lines and a four-point star glint.
import { defineShape } from '../core/define.ts';

// Exact signed distance to a sharp symmetric diamond (blade) of half-length L along x and half-width W along y.
const BLADE_GLSL = `
float sdBlade(vec2 p, float L, float W) {
  vec2 q = abs(p);
  vec2 a = vec2(L, 0.0);
  vec2 b = vec2(0.0, W);
  vec2 ba = b - a;
  float h = clamp(dot(q - a, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  float d = length(q - a - ba * h);
  float s = sign(q.x * W + q.y * L - W * L);
  return d * s;
}`;

/**
 * Two thin bright blades crossing in an X at the contact point. Leaves cleanly by thinning `width` to 0 so flat
 * themes never show a faint grey ghost or dithered checkerboard.
 */
export const parryCross = defineShape({
  name: 'parry-cross',
  about: 'Two thin bright tapered lines crossing in an X at the contact point: c1 at the hot crossing, c0 along the blades.',
  params: { length: 0.92, width: 0.045, angle: 0.72, bloom: 1 },
  glsl: `${BLADE_GLSL}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float L = max(p_length, 1e-4);
  float W = max(p_width, 0.0);
  float shown = step(0.45 * px, W) * step(1e-4, p_length);
  float effW = max(W, 0.7 * PIXEL);
  float d1 = sdBlade(rot2(p_angle) * uv, L, effW);
  float d2 = sdBlade(rot2(-p_angle) * uv, L, effW);
  float d = min(d1, d2);
  float r = length(uv);
  float body = fillw(d, max(effW * 2.4, 0.045));
  float glowA = EDGE * p_bloom * 0.62 * halo(max(d, 0.0), effW * 2.2 + 0.032) * (1.0 - smoothstep(0.88, 1.0, r));
  float a = max(body, glowA) * shown;
  // Scale ink distance on thin blades so cartoon outlines stay crisp instead of swallowing the colour.
  float inkD = d * max(1.0, 0.11 / max(effW, 1e-4));
  vec3 col = inked(mix(c1, c0, smoothstep(0.0, L * 0.42, r)), inkD);
  return vec4(col, a);
}`,
});

/**
 * A crisp four-point star glint with a bright diamond core and slender concave needle rays. Thin `width` and
 * `radius` down to 0 to close cleanly in flat themes.
 */
export const parryGlint = defineShape({
  name: 'parry-glint',
  about: 'A sharp four-point star glint with a hot diamond core: c1 at the core, c0 along the four needle rays.',
  params: { radius: 0.92, width: 0.06, core: 0.18, vert: 0.84, minor: 0.28, bloom: 1 },
  glsl: `${BLADE_GLSL}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float L = max(p_radius, 1e-4);
  float W = max(p_width, 0.0);
  float shown = step(0.45 * px, W) * step(0.6 * px, p_radius);
  float effW = max(W, 0.75 * PIXEL);
  float dH = sdBlade(uv, L, effW);
  float dV = sdBlade(uv.yx, max(L * p_vert, 1e-4), effW * 0.92);
  vec2 diag = rot2(0.78539816) * uv;
  float C = max(L * p_core, effW * 1.2);
  float dCore = sdBlade(diag, C, C);
  float d = min(min(dH, dV), dCore);
  float mL = L * p_minor;
  float mW = max(effW * 0.52, 0.6 * PIXEL);
  float dMinor = min(sdBlade(diag, max(mL, 1e-4), mW), sdBlade(diag.yx, max(mL, 1e-4), mW));
  d = mix(d, min(d, dMinor), step(0.04, p_minor));
  float r = length(uv);
  float body = fillw(d, max(effW * 2.5, 0.06));
  float glowA = EDGE * p_bloom * 0.72 * halo(max(d, 0.0), effW * 2.6 + 0.04) * (1.0 - smoothstep(0.88, 1.0, r));
  float a = max(body, glowA) * shown;
  float inkD = d * max(1.0, 0.12 / max(effW, 1e-4));
  vec3 col = inked(mix(c1, c0, smoothstep(C * 0.25, L * 0.42, r)), inkD);
  return vec4(col, a);
}`,
});
