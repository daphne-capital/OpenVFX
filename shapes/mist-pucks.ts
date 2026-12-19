import { defineShape } from '../core/define.ts';

/** The hull is an ellipse swept vertically. The front seam follows the lower lip. */
export const hoverPuck = defineShape({
  name: 'hover-puck',
  about: 'A short cylindrical puck with a recessed top and a band of running light.',
  params: { depth: 0.19, glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y - clamp(uv.y, -p_depth, p_depth)) * 2.55);
  float d = length(q) - 0.91;
  vec2 lid = vec2(uv.x, (uv.y - p_depth) * 2.55);
  float r = length(lid);
  float arc = sqrt(max(0.0, 0.91 * 0.91 - uv.x * uv.x)) / 2.55;
  float seam = uv.y + arc;
  float shine = 1.0 - smoothstep(0.02, 0.38, abs(uv.x - p_glint));
  vec3 wall = mix(c1, c0, 0.12 + 0.35 * shine);
  wall *= 0.58 + 0.42 * smoothstep(-p_depth, p_depth, seam);
  float stripe = stroke(seam + 0.12 * p_depth, 0.48 * p_depth);
  wall = mix(wall, mix(c2, c0, shine), stripe);
  vec3 cap = mix(c0, c2, clamp(0.32 - lid.x * 0.32 + lid.y * 0.2, 0.0, 0.8));
  cap = mix(cap, c1, 0.72 * stroke(r - 0.59, 0.065));
  cap = mix(cap, c2, 0.85 * stroke(r - 0.82, 0.09));
  cap *= 0.86 + 0.14 * smoothstep(-0.4, 0.3, lid.y) + 0.24 * shine;
  vec3 paint = mix(wall, cap, fillw(r - 0.91, 0.3));
  return vec4(inked(paint, d), fillw(d, 0.5));
}`,
});

/** Two circulating noise samples keep the vapour continuous at the loop seam. */
export const puckMist = defineShape({
  name: 'puck-mist',
  about: 'Rolling vapour in a shallow bank, torn into wisps at its edges.',
  params: { phase: 0, curl: 0.25 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 turn = vec2(cos(p_phase), sin(p_phase));
  vec2 q = uv;
  q.y += p_curl * sin(4.0 * q.x + p_phase) * (1.0 - q.x * q.x);
  vec2 field = vec2(3.8, 1.65) * q + PLAY * 7.0;
  float rolls = fbm(field + turn * 0.8);
  float detail = vnoise(field * 2.2 - turn.yx);
  float d = length(q * vec2(0.95, 1.23)) - 0.58 - 0.56 * (rolls - 0.5) - 0.17 * (detail - 0.5);
  vec3 fog = mix(c0, c1, smoothstep(-0.6, 0.6, q.y + rolls - 0.5));
  fog = mix(fog, c2, 0.58 * smoothstep(0.43, 0.8, rolls));
  if (EDGE < 0.2) {
    float bank = d + 0.1 - 0.065 * sin(13.0 * q.x + p_phase);
    vec3 edge = mix(c0, c1, 0.44 + 0.35 * q.y);
    vec3 crest = mix(c1, c2, smoothstep(-0.38, 0.34, q.y + detail - 0.5));
    return vec4(mix(edge, crest, fillw(bank + 0.13, 0.2)), fillw(bank, 0.4));
  }
  float a = (1.0 - smoothstep(-0.48, 0.17, d)) * (0.35 + 0.65 * rolls);
  return vec4(fog, a * (1.0 - smoothstep(0.82, 0.98, length(uv))));
}`,
});
