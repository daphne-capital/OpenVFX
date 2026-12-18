import { defineShape } from '../core/define.ts';

// Project the terminator as an ellipse, not a second offset circle. The missing
// portion of a moon is transparent so it works over moving scenery too.
export const lunarPhase = defineShape({
  name: 'lunar-phase-arc',
  about: 'A lunar phase with a luminous limb and a fine rim along the night side.',
  params: { phase: 0, rim: 0.035 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float edge = r - 0.76;
  float chord = sqrt(max(0.0, 0.76 * 0.76 - uv.y * uv.y));
  float cut = -cos(p_phase) * chord + uv.x * sign(sin(p_phase));
  float face = max(edge, cut);
  float line = abs(edge) - p_rim;
  float d = PIXEL > 0.0 ? face : min(face, line);
  float limb = smoothstep(0.48, 0.77, r);
  vec3 body = mix(c0, c1, clamp(0.28 + 0.66 * uv.y + 0.34 * limb, 0.0, 1.0));
  vec3 col = mix(body, c2, smoothstep(-0.02, 0.045, cut));
  float a = max(fillw(d, 0.28), EDGE * 0.42 * halo(max(0.0, d), 0.12));
  return vec4(inked(col, d * 2.5), a);
}`,
});
