import { defineShape } from '../core/define.ts';

export const puddleLight = defineShape({
  name: 'puddle-light',
  about: 'A shallow wave with an uneven trough and broken streaks of reflected light.',
  params: { phase: 0, chop: 0.5, width: 0.08, radius: 0.6, erosion: 0, glints: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(p_phase, 0.0);
  float ripple = vnoise(q * vec2(6.0, 15.0));
  float facets = vnoise(q * vec2(9.0, 32.0));
  float d = length(uv) - p_radius + p_chop * (0.067 * (ripple - 0.5) + 0.022 * (facets - 0.5));
  float facing = abs(uv.y) / max(0.04, length(uv));
  float shine = 0.58 * facets + 0.42 * facing;
  float w = p_width * smoothstep(p_erosion, p_erosion + 0.23, 0.29 + ripple * 0.7);
  if (p_glints > 0.5) {
    float glint = smoothstep(0.44, 0.79, shine);
    float line = abs(d - w * 0.7) - w * glint * 0.47;
    float a = fillw(line, 0.022) * smoothstep(0.0, 0.008, w * glint);
    return vec4(mix(c1, c0, glint), a);
  }
  float edge = abs(d) - w * (0.43 + shine * 0.57);
  float side = d / max(w, 0.001);
  vec3 col = mix(c1, c0, smoothstep(-0.34, 0.05, side));
  col = mix(col, c2, smoothstep(0.04, 0.36, side));
  float a = fillw(edge, 0.045);
  if (EDGE > 0.2) a = max(a, 0.34 * halo(max(edge, 0.0), w + 0.015));
  return vec4(col, a * smoothstep(0.0, 0.009, w));
}`,
});
