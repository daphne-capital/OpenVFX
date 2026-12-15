// Spirit wisp flame shape: a soft, flickering teardrop flame with a glowing inner core and outer mantle.
import { defineShape } from '../core/define.ts';

/**
 * A flickering spirit flame: c0 main body, c1 hot inner core, c2 outer flame mantle and tip.
 * The flame sways seamlessly over U (whole cycles per period) and stays crisp on flat and pixel themes.
 */
export const wispFlame = defineShape({
  name: 'wisp-flame',
  about: 'A soft flickering teardrop flame for spirit wisps: c0 body, c1 inner core, c2 outer mantle and tip.',
  params: { body: 1, flicker: 1, pulse: 0.5, phase: 0, bloom: 1 },
  glsl: `float wispCap(vec2 p, float r1, float r2, float h) {
  vec2 q = vec2(abs(p.x), p.y);
  float b = (r1 - r2) / max(h, 0.001);
  float a = sqrt(max(1.0 - b * b, 0.0001));
  float k = dot(q, vec2(-b, a));
  float dLo = length(q) - r1;
  float dHi = length(q - vec2(0.0, h)) - r2;
  float dMid = dot(q, vec2(a, b)) - r1;
  return k < 0.0 ? dLo : (k > a * h ? dHi : dMid);
}

vec4 shape(vec2 uv) {
  float ny = clamp((uv.y + 0.58) / 1.28, 0.0, 1.0);
  float wave = sin(6.2831853 * (U * 2.0 + p_phase) - ny * 4.4);
  float sway = p_flicker * 0.16 * ny * ny * wave;
  float pinch = 1.0 + 0.07 * p_flicker * sin(6.2831853 * (U * 3.0 + p_phase) - ny * 5.0) * ny;
  vec2 p = vec2((uv.x - sway) / pinch, uv.y + 0.24);

  float r1 = 0.44 * p_body;
  float r2 = 0.065 * p_body;
  float h = 0.78 * p_body;
  float dOuter = wispCap(p, r1, r2, h);

  // Inner body and hot core nestled lower in the belly so c2 forms a clear mantle and flame crown.
  float dBody = wispCap(p - vec2(0.0, -0.015), r1 * 0.72, r2 * 0.62, h * 0.68);
  float coreGrow = 0.84 + 0.24 * p_pulse;
  float dCore = wispCap(p - vec2(0.0, -0.04), r1 * 0.44 * coreGrow, r2 * 0.40 * coreGrow, h * 0.44 * coreGrow);

  float bodyA = fill(dOuter);
  float edgeFade = 1.0 - smoothstep(0.84, 1.0, length(uv));
  float auraA = EDGE * p_bloom * 0.68 * halo(max(dOuter, 0.0), 0.28) * edgeFade;
  float cov = max(bodyA, auraA);

  float midMix = fillw(dBody, 0.55);
  float coreMix = fillw(dCore, 0.38);
  vec3 mantle = mix(c2, c0, midMix);
  vec3 bodyCol = mix(mantle, c1, coreMix * (0.72 + 0.28 * p_pulse));
  vec3 inkedBody = inked(bodyCol, dOuter);
  vec3 haloCol = mix(c2, c0, 0.40);
  vec3 finalRgb = mix(haloCol, inkedBody, clamp(bodyA / max(cov, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, cov);
}`,
});
